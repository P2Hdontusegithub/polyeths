/*
 * The Polyeths — MÀN 2: GIAO DIỆN DOM + ĐIỀU PHỐI (chỉ chạy trong trình duyệt)
 * ---------------------------------------------------------------
 * Màn hình chia đôi (P1 trái, P2 phải), mỗi bên: câu hỏi, 4 đáp án, thanh Chakra.
 * Chuyển cảnh: màn đen + chữ lớn (ROUND 2 / FINAL ROUND / GAME OVER / VICTORY).
 */
(function () {
  'use strict';
  const PE = window.PE;
  const CFG = PE.CONFIG;
  const { Quiz, QuizRender, Audio } = PE;
  const $ = (id) => document.getElementById(id);
  const LETTERS = ['A', 'B', 'C', 'D'];
  const keyLabel = (code) => code.replace(/^Digit|^Key|^Numpad/, '');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtTime = (t) => {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function create({ onExit }) {
    const Q = CFG.QUIZ;
    const root = $('quiz');
    const cine = $('cine');
    let quiz = null, fx = null;
    let busy = false;     // đang chuyển cảnh: khoá phím
    let ended = false;    // đã GAME OVER / VICTORY: chỉ còn Enter về menu
    let gen = 0;          // tăng mỗi lần bắt đầu lại → huỷ các chuỗi chuyển cảnh cũ
    const last = { p1: '', p2: '', final: '', phase: '' };

    // ------------------------------------------------------------ dựng DOM
    function panelHTML(slot, i) {
      const cu = PE.CHAR_UI[Q.teams[slot][0]];
      const keys = Q.keys[slot];
      return `<section class="qp" id="qp-${slot}" style="--c:${i ? '#ffb27a' : '#7fd6ff'}">
        <header><span class="tag" style="background:${i ? '#ffb27a' : '#7fd6ff'};color:${cu.ink}">P${i + 1}</span>
          <span class="qp-team">${Q.teams[slot].map((k) => `<b style="color:${PE.CHAR_UI[k].color}">${k}</b>`).join(' · ')}</span>
          <span class="qp-num"></span></header>
        <div class="qp-body">
          <div class="qp-q"></div>
          <ol class="qp-opts">${LETTERS.map((L, j) => `<li data-slot="${slot}" data-i="${j}"><kbd>${keyLabel(keys[j])}</kbd><b>${L}.</b> <span></span></li>`).join('')}</ol>
          <div class="qp-feedback"></div>
        </div>
        <div class="qp-wait hidden"><div class="big">✦ ĐỦ ${Q.target} CHAKRA ✦</div><div>Chờ đồng đội…</div></div>
        <div class="chakra"><div class="chakra-fill"></div><div class="chakra-goal"></div>
          <span class="chakra-val"><b>${Q.start}</b> / ${Q.target} Chakra</span></div>
      </section>`;
    }
    root.innerHTML = `
      <div class="quiz-top">
        <div class="hud-box"><b>MÀN 2 · <span id="quiz-round">ROUND 2</span></b> — Chakra Quiz Battle</div>
        <div class="hud-box quiz-goal" id="quiz-goal">Cả hai đạt ${Q.target} Chakra để mở Final Round</div>
      </div>
      <div class="quiz-cols" id="quiz-cols">${panelHTML('p1', 0)}${panelHTML('p2', 1)}</div>
      <section id="qfinal" class="hidden">
        <div class="qf-head"><span class="qf-title">FINAL ROUND</span>
          <span class="qf-timer" id="qf-timer">02:00</span></div>
        <div class="qf-timebar"><div id="qf-timefill"></div></div>
        <div class="qf-intro" id="qf-intro"></div>
        <div class="qf-q" id="qf-q"></div>
        <div class="qf-opts">${LETTERS.map((L, j) => `<div class="qf-opt" data-i="${j}">
            <div class="qf-letter">${L}</div><div class="qf-text"></div>
            <div class="qf-picks"><span class="pick p1">P1</span><span class="pick p2">P2</span></div>
            <div class="qf-keys"><kbd>${keyLabel(Q.keys.p1[j])}</kbd> / <kbd>${keyLabel(Q.keys.p2[j])}</kbd></div></div>`).join('')}</div>
        <div class="qf-status" id="qf-status"></div>
      </section>
      <div class="hud-hint">P1: ${Q.keys.p1.map((k) => `<kbd>${keyLabel(k)}</kbd>`).join('')} · P2: ${Q.keys.p2.map((k) => `<kbd>${keyLabel(k)}</kbd>`).join('')} = A B C D · Esc: tạm dừng · M: âm thanh</div>`;

    const el = {};
    for (const slot of ['p1', 'p2']) {
      const s = $(`qp-${slot}`);
      el[slot] = {
        root: s, num: s.querySelector('.qp-num'), q: s.querySelector('.qp-q'), body: s.querySelector('.qp-body'),
        opts: [...s.querySelectorAll('.qp-opts li')], feedback: s.querySelector('.qp-feedback'),
        wait: s.querySelector('.qp-wait'), fill: s.querySelector('.chakra-fill'), val: s.querySelector('.chakra-val b'),
        goal: s.querySelector('.chakra-goal'),
      };
    }
    const fin = {
      root: $('qfinal'), timer: $('qf-timer'), fill: $('qf-timefill'), intro: $('qf-intro'), q: $('qf-q'),
      opts: [...root.querySelectorAll('.qf-opt')], status: $('qf-status'),
    };
    const cols = $('quiz-cols');

    // Chuột: nhấp đáp án cũng được (bên nào thì tính cho người bên đó)
    root.addEventListener('click', (e) => {
      if (busy || ended || !quiz) return;
      const li = e.target.closest('.qp-opts li');
      if (li) { Quiz.press(quiz, li.dataset.slot, +li.dataset.i); return; }
      // Final Round: chạm ô P1 / P2 trong đáp án để người đó chọn đáp án ấy
      const pick = e.target.closest('.qf-opt .pick');
      if (pick) { Quiz.press(quiz, pick.classList.contains('p1') ? 'p1' : 'p2', +pick.closest('.qf-opt').dataset.i); }
    });

    // ------------------------------------------------------------ chuyển cảnh
    // Màn đen + chữ lớn. stay=true: giữ màn đen (GAME OVER / VICTORY).
    async function cinematic(title, sub, cls, holdMs, stay) {
      const my = gen;
      cine.className = `cine ${cls || ''}`;
      cine.innerHTML = `<div class="cine-title">${esc(title)}</div>${sub ? `<div class="cine-sub">${esc(sub)}</div>` : ''}<div class="cine-end hidden"></div>`;
      void cine.offsetWidth; // khởi động lại animation
      cine.classList.add('in');
      Audio.play([{ type: 'cine', cls }]);
      await wait(holdMs || 2200);
      if (my !== gen) return false;
      if (!stay) {
        cine.classList.add('out');
        await wait(500);
        if (my !== gen) return false;
        cine.className = 'cine hidden';
      }
      return true;
    }

    function showEnd(won) {
      ended = true;
      const [a, b] = quiz.players;
      const reason = won ? 'Hai người chơi đã cùng trả lời đúng câu hỏi cuối — phá đảo game!'
        : quiz.lostReason === 'chakra' ? `Chakra của P${quiz.loser === 'p1' ? 1 : 2} xuống dưới 0 — cả hai cùng thua.`
          : quiz.lostReason === 'timeout' ? 'Hết 2 phút mà chưa chốt được đáp án.'
            : 'Đáp án đã chọn chưa chính xác.';
      let html = `<p class="cine-reason">${esc(reason)}</p>
        <div class="card cine-stats">
          <span class="tag" style="background:#7fd6ff;color:#0b2236">P1</span> đúng <b>${a.right}</b> · sai <b>${a.wrong}</b> · Chakra <b>${a.chakra}</b>
          &nbsp;&nbsp;
          <span class="tag" style="background:#ffb27a;color:#3a1a00">P2</span> đúng <b>${b.right}</b> · sai <b>${b.wrong}</b> · Chakra <b>${b.chakra}</b>
          ${quiz.final && won ? `<br>Final Round: <b>${fmtTime(quiz.cfg.finalTime - quiz.final.timeLeft)}</b>` : ''}
        </div>`;
      if (quiz.final) {
        const f = quiz.final;
        html += `<div class="card cine-explain"><b>Đáp án đúng: ${LETTERS[f.q.answer]}.</b> ${esc(f.q.explain)}</div>`;
      }
      html += `<div class="actions"><button class="primary" id="btn-quiz-menu">Về menu (Enter)</button></div>`;
      const end = cine.querySelector('.cine-end');
      end.innerHTML = html;
      end.classList.remove('hidden');
      $('btn-quiz-menu').addEventListener('click', () => onExit());
    }

    // ------------------------------------------------------------ vòng đời
    function reset() {
      gen++;
      quiz = Quiz.createQuiz(CFG);
      fx = QuizRender.createFx(CFG);
      busy = false; ended = false;
      last.p1 = last.p2 = last.final = last.phase = '';
      cine.className = 'cine hidden';
      render(true);
    }

    async function start() {
      reset();
      const my = gen;
      busy = true;
      root.classList.add('hidden');
      await cinematic('ROUND 2', 'CHAKRA QUIZ BATTLE', 'round', 2200);
      if (my !== gen) return;
      root.classList.remove('hidden');
      root.classList.add('enter');
      setTimeout(() => root.classList.remove('enter'), 700);
      busy = false;
    }

    function stop() { gen++; busy = false; root.classList.add('hidden'); cine.className = 'cine hidden'; }

    async function onEvents(events) {
      Audio.play(events);
      QuizRender.handleEvents(fx, events);
      for (const e of events) {
        const my = gen;
        if (e.type === 'roundClear') {
          busy = true;
          await wait(1500);
          if (my !== gen) return;
          root.classList.add('hidden');
          await cinematic('FINAL ROUND', 'THE ULTIMATE CHALLENGE', 'final', 2600);
          if (my !== gen) return;
          Quiz.startFinal(quiz);
          render(true);
          root.classList.remove('hidden');
          root.classList.add('enter');
          setTimeout(() => root.classList.remove('enter'), 700);
          busy = false;
        } else if (e.type === 'quizLose') {
          busy = true;
          await wait(1900);
          if (my !== gen) return;
          root.classList.add('hidden');
          if (await cinematic('GAME OVER', null, 'over', 1600, true)) showEnd(false);
        } else if (e.type === 'quizWin') {
          busy = true;
          await wait(2200);
          if (my !== gen) return;
          root.classList.add('hidden');
          if (await cinematic('VICTORY', 'PHÁ ĐẢO THE POLYETHS!', 'victory', 1800, true)) showEnd(true);
        }
      }
    }

    // ------------------------------------------------------------ cập nhật DOM
    function renderPanel(p, force) {
      const e = el[p.slot];
      const key = [p.q && p.q.id, p.result, p.done, quiz.phase].join('|');
      // thanh Chakra luôn cập nhật
      const k = Math.max(0, Math.min(1, p.chakra / Q.target));
      e.fill.style.width = `${k * 100}%`;
      e.val.textContent = p.chakra;
      e.root.classList.toggle('low', p.chakra <= 0);
      e.root.classList.toggle('full', p.done);
      if (key === last[p.slot] && !force) return;
      const changedQ = !last[p.slot] || last[p.slot].split('|')[0] !== String(p.q && p.q.id);
      last[p.slot] = key;
      e.wait.classList.toggle('hidden', !p.done);
      e.body.classList.toggle('hidden', p.done);
      if (!p.q) return;
      e.num.textContent = `Câu hỏi #${p.seen.length}`;
      e.q.textContent = p.q.q;
      e.opts.forEach((li, j) => {
        li.querySelector('span').textContent = p.q.options[j];
        li.className = '';
        if (p.result) {
          if (j === p.q.answer) li.className = 'correct';
          else if (j === p.choice) li.className = 'wrong';
          else li.className = 'dim';
        }
      });
      if (changedQ) { e.body.classList.remove('swap'); void e.body.offsetWidth; e.body.classList.add('swap'); }
      if (p.result) {
        const ok = p.result === 'right';
        e.feedback.className = `qp-feedback show ${ok ? 'ok' : 'bad'}`;
        e.feedback.innerHTML = `<div class="fb-title">${ok ? `✔ Chính xác! +${Q.correct} Chakra` : `✘ Chưa đúng! ${Q.wrong} Chakra · Đáp án: ${LETTERS[p.q.answer]}`}</div>` +
          `<div class="fb-explain">${esc(p.q.explain)}</div>` +
          `<div class="fb-next" style="animation-duration:${Q.feedbackTime}s"></div>`;
        e.root.classList.remove('hit-ok', 'hit-bad'); void e.root.offsetWidth;
        e.root.classList.add(ok ? 'hit-ok' : 'hit-bad');
      } else {
        e.feedback.className = 'qp-feedback';
        e.feedback.innerHTML = '';
      }
    }

    function renderFinal(force) {
      const f = quiz.final;
      fin.timer.textContent = fmtTime(Math.ceil(f.timeLeft));
      fin.fill.style.width = `${(f.timeLeft / Q.finalTime) * 100}%`;
      fin.root.classList.toggle('hurry', f.timeLeft <= 20 && f.agreed === null);
      const key = [f.choices.join(','), f.agreed, f.result].join('|');
      if (key === last.final && !force) return;
      last.final = key;
      fin.intro.innerHTML = f.q.intro.map((l) => `<p>${esc(l)}</p>`).join('');
      fin.q.textContent = f.q.q;
      fin.opts.forEach((o, j) => {
        o.querySelector('.qf-text').textContent = f.q.options[j];
        o.querySelector('.pick.p1').classList.toggle('on', f.choices[0] === j);
        o.querySelector('.pick.p2').classList.toggle('on', f.choices[1] === j);
        o.classList.toggle('agreed', f.agreed === j && !f.result);
        o.classList.toggle('correct', !!f.result && j === f.q.answer);
        o.classList.toggle('wrong', f.result === 'wrong' && j === f.agreed);
      });
      let st;
      if (f.result === 'right') st = '<span class="ok">✔ CHÍNH XÁC!</span>';
      else if (f.result === 'wrong') st = `<span class="bad">✘ Chưa chính xác — đáp án đúng là ${LETTERS[f.q.answer]}</span>`;
      else if (f.agreed !== null) st = `<span class="gold">Đã thống nhất đáp án ${LETTERS[f.agreed]}… đang kiểm tra</span>`;
      else if (f.disagree) st = `<span class="bad">⚠ Chưa thống nhất! P1 chọn ${LETTERS[f.choices[0]]}, P2 chọn ${LETTERS[f.choices[1]]} — hãy bàn bạc rồi chọn lại.</span>`;
      else if (f.choices[0] !== null || f.choices[1] !== null) st = `Đã có ${f.choices[0] !== null ? 'P1' : 'P2'} chọn — chờ ${f.choices[0] !== null ? 'P2' : 'P1'}…`;
      else st = 'Cả hai phải chọn <b>cùng một đáp án</b> thì mới được chốt. Đổi ý thì bấm lại phím khác.';
      fin.status.innerHTML = st;
    }

    function render(force) {
      if (!quiz) return;
      const phase = quiz.phase;
      const inFinal = !!quiz.final;
      if (phase !== last.phase || force) {
        last.phase = phase;
        cols.classList.toggle('hidden', inFinal);
        fin.root.classList.toggle('hidden', !inFinal);
        $('quiz-round').textContent = inFinal ? 'FINAL ROUND' : 'ROUND 2';
        $('quiz-goal').innerHTML = inFinal ? 'Cùng giải một câu · <b>2 phút</b> · phải thống nhất đáp án'
          : `Cả hai đạt <b>${Q.target}</b> Chakra để mở Final Round · đúng <b>+${Q.correct}</b> · sai <b>${Q.wrong}</b>`;
      }
      if (inFinal) renderFinal(force);
      else for (const p of quiz.players) renderPanel(p, force);
    }

    // ------------------------------------------------------------ mỗi khung hình
    function frame(ctx, t, dt, running) {
      if (!quiz) reset();
      if (running && !busy) {
        Quiz.update(quiz, dt);
      }
      if (quiz.events.length) {
        const evs = quiz.events.splice(0);
        onEvents(evs);
      }
      QuizRender.draw(ctx, quiz, fx, t, running ? dt : 0);
      render(false);
    }

    function handleKey(code) {
      if (ended) {
        if (code === 'Enter' || code === 'NumpadEnter') { onExit(); return true; }
        return false;
      }
      if (busy || !quiz) return false;
      for (const slot of ['p1', 'p2']) {
        const i = Q.keys[slot].indexOf(code);
        if (i >= 0) { Quiz.press(quiz, slot, i); return true; }
      }
      return false;
    }

    return {
      start, stop, reset, frame, handleKey,
      get busy() { return busy; },
      get ended() { return ended; },
      get quiz() { return quiz; },
      get fx() { return fx; },
    };
  }

  PE.QuizUI = { create };
})();
