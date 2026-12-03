// Màn 2 — Chakra Quiz Battle: dữ liệu câu hỏi, luật Chakra, không lặp câu, Final Round, vẽ canvas
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { PE } = require('./helpers');
require('../js/quiz_data.js');
const Quiz = require('../js/quiz.js');
require('../js/render.js');
const QuizRender = require('../js/quiz_render.js');

const CFG = PE.CONFIG;
const Q = CFG.QUIZ;

// RNG cố định để test lặp lại được
function seeded(seed) {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
const newQuiz = (seed = 1) => Quiz.createQuiz(CFG, { rng: seeded(seed) });
const P = (s, slot) => s.players.find((p) => p.slot === slot);
const right = (s, slot) => Quiz.press(s, slot, P(s, slot).q.answer);
const wrong = (s, slot) => Quiz.press(s, slot, (P(s, slot).q.answer + 1) % 4);
// hết thời gian xem kết quả → sang câu mới
const advance = (s) => Quiz.update(s, Q.feedbackTime + 0.01);

test('bộ 40 câu hợp lệ: 4 phương án, 1 đáp án, khớp bảng đáp án nhanh trong tài liệu', () => {
  const qs = PE.QUIZ_QUESTIONS;
  assert.equal(qs.length, 40);
  const key = qs.map((q) => 'ABCD'[q.answer]).join('');
  assert.equal(key, 'ABCABCDABCBABCACBBCABCBABBBBACCBCCBCABCB');
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.ok(q.q && q.explain, `câu ${q.id} thiếu nội dung`);
    assert.equal(new Set(q.options).size, 4, `câu ${q.id} có phương án trùng`);
  }
  assert.equal(new Set(qs.map((q) => q.id)).size, 40);
  assert.equal(PE.QUIZ_FINAL.answer, 1); // B
  assert.equal(PE.QUIZ_FINAL.options.length, 4);
});

test('bắt đầu: mỗi người 20 Chakra và một câu hỏi riêng', () => {
  const s = newQuiz();
  assert.equal(s.phase, 'round2');
  for (const p of s.players) { assert.equal(p.chakra, 20); assert.ok(p.q); }
  assert.notEqual(P(s, 'p1').q.id, P(s, 'p2').q.id);
});

test('đúng +10, sai −20; mỗi người tính riêng, trả lời đồng thời', () => {
  const s = newQuiz();
  right(s, 'p1');
  wrong(s, 'p2');
  assert.equal(P(s, 'p1').chakra, 30);
  assert.equal(P(s, 'p2').chakra, 0);
  assert.equal(s.phase, 'round2'); // 0 chưa phải dưới 0
  // đang xem kết quả: bấm thêm không tính điểm lần nữa
  right(s, 'p1');
  assert.equal(P(s, 'p1').chakra, 30);
});

test('Chakra của một người xuống dưới 0 → cả hai thua', () => {
  const s = newQuiz();
  wrong(s, 'p1'); advance(s);
  assert.equal(P(s, 'p1').chakra, 0);
  wrong(s, 'p1');
  assert.equal(P(s, 'p1').chakra, -20);
  assert.equal(s.phase, 'lost');
  assert.equal(s.lostReason, 'chakra');
  assert.equal(s.loser, 'p1');
  assert.ok(s.events.some((e) => e.type === 'quizLose'));
  // sau khi thua thì không trả lời được nữa
  const before = P(s, 'p2').chakra;
  right(s, 'p2');
  assert.equal(P(s, 'p2').chakra, before);
});

test('bấm phím của mình sau một lúc để sang câu luôn (không cần chờ hết giờ)', () => {
  const s = newQuiz();
  const first = P(s, 'p1').q.id;
  right(s, 'p1');
  Quiz.press(s, 'p1', 0); // quá sớm: bỏ qua
  assert.equal(P(s, 'p1').q.id, first);
  Quiz.update(s, Q.skipAfter + 0.01);
  Quiz.press(s, 'p1', 0);
  assert.notEqual(P(s, 'p1').q.id, first);
  assert.equal(P(s, 'p1').result, null);
  assert.equal(P(s, 'p1').chakra, 30); // phím dùng để sang câu không bị tính là trả lời
});

test('đạt 100 thì dừng nhận câu, chờ người kia; cả hai đạt → round2-clear', () => {
  const s = newQuiz();
  for (let i = 0; i < 8; i++) { right(s, 'p1'); advance(s); }
  assert.equal(P(s, 'p1').chakra, 100);
  assert.equal(P(s, 'p1').done, true);
  assert.equal(P(s, 'p1').q, null);
  assert.equal(s.phase, 'round2');
  Quiz.press(s, 'p1', 0); // không còn câu
  assert.equal(P(s, 'p1').chakra, 100);
  for (let i = 0; i < 8; i++) { right(s, 'p2'); advance(s); }
  assert.equal(s.phase, 'round2-clear');
  assert.ok(s.events.some((e) => e.type === 'roundClear'));
});

test('không lặp câu trong cùng lượt chơi (cho tới khi dùng hết 40 câu)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = newQuiz(seed);
    const seen = [];
    // xen kẽ đúng/sai để kéo dài lượt chơi mà không thua
    let n = 0;
    while (seen.length < 40 && s.phase === 'round2') {
      for (const slot of ['p1', 'p2']) {
        const p = P(s, slot);
        if (p.q && !p.result) seen.push(p.q.id);
      }
      for (const slot of ['p1', 'p2']) {
        const p = P(s, slot);
        if (!p.q || p.result) continue;
        if (p.chakra >= 40 && n % 3 === 0) wrong(s, slot); else if (p.chakra < 90) right(s, slot); else wrong(s, slot);
      }
      n++;
      advance(s);
    }
    const first40 = seen.slice(0, 40);
    assert.equal(new Set(first40).size, first40.length, `seed ${seed}: lặp câu trong 40 câu đầu`);
  }
});

test('hết 40 câu thì xáo lại, vẫn không trùng câu người kia đang cầm', () => {
  const s = newQuiz(3);
  for (let i = 0; i < 200 && s.phase === 'round2'; i++) {
    for (const slot of ['p1', 'p2']) {
      const p = P(s, slot);
      if (p.q && !p.result) { if (p.chakra >= 90) wrong(s, slot); else right(s, slot); }
    }
    advance(s);
    const [a, b] = s.players;
    if (a.q && b.q) assert.notEqual(a.q.id, b.q.id);
  }
  assert.ok(s.asked > 40);
});

test('Final Round: chỉ chốt khi hai người chọn cùng một đáp án; đúng → thắng', () => {
  const s = newQuiz();
  Quiz.startFinal(s);
  assert.equal(s.phase, 'final');
  assert.equal(s.final.timeLeft, Q.finalTime);
  Quiz.press(s, 'p1', 1);
  Quiz.press(s, 'p2', 0);
  assert.equal(s.final.agreed, null);
  assert.equal(s.final.disagree, true);
  Quiz.update(s, 5);
  assert.equal(s.phase, 'final');
  Quiz.press(s, 'p2', 1); // đổi ý cho khớp
  assert.equal(s.final.agreed, 1);
  Quiz.press(s, 'p1', 3); // đã chốt: không đổi được nữa
  assert.equal(s.final.agreed, 1);
  const t = s.final.timeLeft;
  Quiz.update(s, s.final.revealTime + 0.01);
  assert.equal(s.final.timeLeft, t); // đồng hồ dừng khi đã chốt
  assert.equal(s.phase, 'won');
});

test('Final Round: chốt sai → thua', () => {
  const s = newQuiz();
  Quiz.startFinal(s);
  Quiz.press(s, 'p1', 2); Quiz.press(s, 'p2', 2);
  Quiz.update(s, 2);
  assert.equal(s.phase, 'lost');
  assert.equal(s.lostReason, 'wrong');
});

test('Final Round: hết 2 phút chưa thống nhất → thua', () => {
  const s = newQuiz();
  Quiz.startFinal(s);
  Quiz.press(s, 'p1', 1);
  for (let i = 0; i < 119; i++) Quiz.update(s, 1);
  assert.equal(s.phase, 'final');
  assert.ok(s.events.some((e) => e.type === 'quizTick'));
  Quiz.update(s, 1.01);
  assert.equal(s.phase, 'lost');
  assert.equal(s.lostReason, 'timeout');
});

function mockCtx() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      return (...args) => {
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${String(prop)} nhận số không hợp lệ`);
      };
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}

test('vẽ sân khấu quiz ở mọi pha (đúng, sai, Final, thắng, thua) không lỗi', () => {
  const ctx = mockCtx();
  const run = (s, fx, n) => { for (let i = 0; i < n; i++) { QuizRender.handleEvents(fx, s.events.splice(0)); QuizRender.draw(ctx, s, fx, i / 60, 1 / 60); } };
  let s = newQuiz();
  let fx = QuizRender.createFx(CFG);
  run(s, fx, 5);
  right(s, 'p1'); wrong(s, 'p2'); run(s, fx, 60);
  Quiz.startFinal(s); run(s, fx, 30);
  Quiz.press(s, 'p1', 1); Quiz.press(s, 'p2', 1); Quiz.update(s, 2); run(s, fx, 60);
  assert.equal(s.phase, 'won');
  assert.ok(fx.confetti.length > 0);
  s = newQuiz(); fx = QuizRender.createFx(CFG);
  wrong(s, 'p1'); advance(s); wrong(s, 'p1'); run(s, fx, 90);
  assert.ok(fx.teams.p1.actors.every((a) => a.dead));
  assert.equal(fx.teams.p1.actors.length, 3);
  assert.deepEqual(fx.teams.p2.actors.map((a) => a.kind), ['HDPE', 'LDPE', 'PS']);
});
