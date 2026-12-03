/*
 * The Polyeths — ÂM THANH (WebAudio, tự tổng hợp — không cần file âm thanh)
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || typeof window === 'undefined') return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, slide) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    jump: (e) => tone(e.who === 'PET' ? 520 : 380, 0.12, 'square', 0.05, 1.6),
    death: () => { tone(220, 0.35, 'sawtooth', 0.08, 0.3); },
    respawn: () => tone(660, 0.12, 'triangle', 0.06, 1.3),
    pickup: () => { tone(660, 0.1, 'triangle', 0.08); setTimeout(() => tone(990, 0.15, 'triangle', 0.08), 90); },
    door: () => tone(140, 0.5, 'sawtooth', 0.06, 2),
    clank: () => tone(90, 0.12, 'square', 0.07, 0.6),
    blocked: () => tone(300, 0.08, 'square', 0.04, 0.7),
    pad: () => tone(880, 0.25, 'sine', 0.07, 1.5),
    complete: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.08), i * 110)); },
    // ---- Màn 2: Chakra Quiz
    quizRight: () => { tone(660, 0.1, 'triangle', 0.08); setTimeout(() => tone(990, 0.18, 'triangle', 0.08), 80); },
    quizWrong: () => { tone(180, 0.28, 'sawtooth', 0.07, 0.6); setTimeout(() => tone(140, 0.3, 'sawtooth', 0.06, 0.6), 120); },
    quizReady: () => { [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.07), i * 90)); },
    quizPick: () => tone(520, 0.06, 'square', 0.04),
    quizAgree: () => { tone(440, 0.15, 'triangle', 0.07); setTimeout(() => tone(660, 0.25, 'triangle', 0.07), 140); },
    quizDisagree: () => { tone(260, 0.12, 'square', 0.05); setTimeout(() => tone(220, 0.16, 'square', 0.05), 130); },
    quizTick: () => tone(1200, 0.05, 'square', 0.04),
    quizLose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.06, 0.8), i * 180)); },
    quizWin: () => SOUNDS.win(),
    cine: (e) => {
      if (e.cls === 'over') { tone(110, 1.2, 'sawtooth', 0.08, 0.4); return; }
      tone(70, 0.9, 'sine', 0.14, 0.5);                       // tiếng "bùm" trầm
      setTimeout(() => tone(e.cls === 'victory' ? 1046 : 880, 0.5, 'triangle', 0.06, 1.01), 160);
    },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.09), i * 140)); },
  };

  PE.Audio = {
    unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    play(events) { for (const e of events) if (SOUNDS[e.type]) SOUNDS[e.type](e); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
