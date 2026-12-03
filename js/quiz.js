/*
 * The Polyeths — MÀN 2: CHAKRA QUIZ BATTLE (logic thuần, không dùng DOM → test được bằng Node)
 * ---------------------------------------------------------------
 * Pha chơi (state.phase):
 *   'round2'       hai người trả lời đồng thời, mỗi người một câu ngẫu nhiên riêng
 *   'round2-clear' cả hai đạt mục tiêu Chakra → chờ chuyển cảnh FINAL ROUND (gọi startFinal)
 *   'final'        cả hai cùng giải một câu, phải chọn CÙNG một đáp án trong thời gian giới hạn
 *   'won' | 'lost' kết thúc (lostReason: 'chakra' | 'wrong' | 'timeout')
 *
 * Luật Chakra (CONFIG.QUIZ): bắt đầu 20, đúng +10, sai −20. Một người xuống dưới 0 → cả hai thua.
 * Người đã đạt 100 thì dừng nhận câu hỏi, chờ người còn lại.
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createQuiz(cfg, opts) {
    opts = opts || {};
    const Q = cfg.QUIZ;
    const questions = opts.questions || PE.QUIZ_QUESTIONS;
    const s = {
      cfg: Q,
      questions,
      finalQ: opts.final || PE.QUIZ_FINAL,
      rng: opts.rng || Math.random,
      phase: 'round2',
      time: 0,
      deck: [],
      asked: 0, // tổng số câu đã phát
      players: ['p1', 'p2'].map((slot, index) => ({
        slot, index, team: Q.teams[slot],
        chakra: Q.start,
        q: null, choice: null, result: null, feedback: 0,
        done: false, right: 0, wrong: 0,
        seen: [], // id các câu đã nhận
      })),
      final: null,
      lostReason: null,
      loser: null,
      events: [],
    };
    for (const p of s.players) deal(s, p);
    return s;
  }

  // Phát câu mới cho người chơi p, không lặp lại câu đã ra trong lượt chơi.
  // Nếu bộ câu đã hết thì xáo lại (trừ câu người kia đang cầm).
  function deal(s, p) {
    if (!s.deck.length) {
      const holding = new Set(s.players.filter((o) => o !== p && o.q).map((o) => o.q.id));
      s.deck = shuffle(s.questions.map((_, i) => i).filter((i) => !holding.has(s.questions[i].id)), s.rng);
    }
    p.q = s.questions[s.deck.pop()];
    p.seen.push(p.q.id);
    p.choice = null; p.result = null; p.feedback = 0;
    s.asked++;
  }

  function nextQuestion(s, p) {
    if (p.chakra >= s.cfg.target) {
      p.done = true; p.q = null; p.choice = null; p.result = null;
      s.events.push({ type: 'quizReady', slot: p.slot });
      if (s.players.every((o) => o.done)) {
        s.phase = 'round2-clear';
        s.events.push({ type: 'roundClear' });
      }
      return;
    }
    deal(s, p);
  }

  function answer(s, p, idx) {
    const Q = s.cfg;
    p.choice = idx;
    const ok = idx === p.q.answer;
    p.result = ok ? 'right' : 'wrong';
    p.feedback = 0;
    if (ok) { p.chakra += Q.correct; p.right++; } else { p.chakra += Q.wrong; p.wrong++; }
    s.events.push({ type: ok ? 'quizRight' : 'quizWrong', slot: p.slot, delta: ok ? Q.correct : Q.wrong });
    if (p.chakra < 0) {
      s.phase = 'lost'; s.lostReason = 'chakra'; s.loser = p.slot;
      s.events.push({ type: 'quizLose', reason: 'chakra', slot: p.slot });
    }
  }

  // Người chơi `slot` bấm phương án idx (0–3)
  function press(s, slot, idx) {
    const p = s.players.find((o) => o.slot === slot);
    if (!p || idx < 0 || idx > 3) return;
    if (s.phase === 'round2') {
      if (p.done) return;
      if (p.result) { // đang xem kết quả: bấm phím để sang câu luôn
        if (p.feedback >= s.cfg.skipAfter) nextQuestion(s, p);
        return;
      }
      answer(s, p, idx);
    } else if (s.phase === 'final') {
      const f = s.final;
      if (f.agreed !== null) return;
      f.choices[p.index] = idx;
      s.events.push({ type: 'quizPick', slot });
      const [a, b] = f.choices;
      f.disagree = a !== null && b !== null && a !== b;
      if (a !== null && a === b) {
        f.agreed = a; f.lock = 0;
        s.events.push({ type: 'quizAgree' });
      } else if (f.disagree) {
        s.events.push({ type: 'quizDisagree' });
      }
    }
  }

  function startFinal(s) {
    s.phase = 'final';
    s.final = {
      q: s.finalQ, choices: [null, null], disagree: false,
      agreed: null, lock: 0, revealTime: 1.4,
      timeLeft: s.cfg.finalTime, result: null,
    };
  }

  function update(s, dt) {
    s.time += dt;
    if (s.phase === 'round2') {
      for (const p of s.players) {
        if (!p.result || p.done) continue;
        p.feedback += dt;
        if (p.feedback >= s.cfg.feedbackTime) nextQuestion(s, p);
        if (s.phase !== 'round2') break;
      }
    } else if (s.phase === 'final') {
      const f = s.final;
      if (f.agreed === null) {
        const before = Math.ceil(f.timeLeft);
        f.timeLeft = Math.max(0, f.timeLeft - dt);
        if (Math.ceil(f.timeLeft) < before && f.timeLeft <= 10 && f.timeLeft > 0) s.events.push({ type: 'quizTick' });
        if (f.timeLeft <= 0) {
          s.phase = 'lost'; s.lostReason = 'timeout';
          s.events.push({ type: 'quizLose', reason: 'timeout' });
        }
      } else {
        f.lock += dt; // hồi hộp một chút trước khi lộ kết quả
        if (f.lock >= f.revealTime) {
          const ok = f.agreed === f.q.answer;
          f.result = ok ? 'right' : 'wrong';
          if (ok) { s.phase = 'won'; s.events.push({ type: 'quizWin' }); }
          else { s.phase = 'lost'; s.lostReason = 'wrong'; s.events.push({ type: 'quizLose', reason: 'wrong' }); }
        }
      }
    }
  }

  PE.Quiz = { createQuiz, press, update, startFinal, _internal: { shuffle, deal } };
  if (typeof module !== 'undefined' && module.exports) module.exports = PE.Quiz;
})(typeof window !== 'undefined' ? window : globalThis);
