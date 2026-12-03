/*
 * The Polyeths — MÀN 2: VẼ CANVAS (nền, 6 nhân vật, hào quang Chakra, hiệu ứng đúng/sai)
 * ---------------------------------------------------------------
 * Phần chữ (câu hỏi, đáp án, thanh Chakra) là DOM trong quiz_ui.js; file này chỉ vẽ sân khấu phía sau.
 * Dùng lại drawPlayer() của render.js để nhân vật giống hệt lúc đi cảnh.
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  const W = 960, H = 544;
  const FLOOR = 474;          // mặt sàn nơi nhân vật đứng
  const SCALE = 1.6;          // phóng to nhân vật
  const SPACING = 74;
  const SIDE = { p1: { x: 240, dir: 1, color: '#7fd6ff' }, p2: { x: 720, dir: -1, color: '#ffb27a' } };
  const GOLD = '#ffd75e';

  function makeActor(cfg, kind, slot, dir) {
    const def = cfg.CHARACTERS[kind];
    return {
      kind, slot, def, w: def.w, h: def.h, x: 0, y: 0, vx: 0, facing: dir,
      crouch: false, bracing: false, heat: 0, naoh: { exposure: 0, inside: false },
      beamBlocked: 0, onGround: true, dead: false, hideLabel: true,
      // hiệu ứng
      hopY: 0, hopV: 0, hopDelay: -1,
    };
  }

  function createFx(cfg) {
    const teams = {};
    for (const slot of ['p1', 'p2']) {
      teams[slot] = {
        actors: cfg.QUIZ.teams[slot].map((k) => makeActor(cfg, k, slot, SIDE[slot].dir)),
        shake: 0, flash: 0, flashColor: '#ff6b6b', aura: cfg.QUIZ.start, sparks: [],
      };
    }
    return {
      cfg, teams, floaters: [], confetti: [], shards: [],
      merge: 0,       // 0 = hai đội ở hai bên, 1 = đứng gần nhau giữa sân (Final Round)
      dim: 0,         // làm tối khi thua
      celebrate: false,
      fakeState: { cfg, level: null },
    };
  }

  function hop(team, power) {
    team.actors.forEach((a, i) => { a.hopDelay = i * 0.08; a.hopPower = power || 360; });
  }

  function teamX(fx, slot, i) {
    const s = SIDE[slot];
    const base = s.x + (i - 1) * SPACING;
    const target = slot === 'p1' ? 300 + (i - 1) * 62 : 660 + (i - 1) * 62;
    return base + (target - base) * fx.merge;
  }

  // Nhận sự kiện từ logic quiz để kích hoạt hiệu ứng
  function handleEvents(fx, events) {
    for (const e of events) {
      const team = e.slot && fx.teams[e.slot];
      const cx = e.slot ? SIDE[e.slot].x + (e.slot === 'p1' ? -170 : 170) : W / 2;
      if (e.type === 'quizRight') {
        hop(team);
        team.flash = 1; team.flashColor = '#9be564';
        fx.floaters.push({ x: cx, y: FLOOR - 30, text: `+${e.delta}`, color: '#9be564', t: 0 });
      } else if (e.type === 'quizWrong') {
        team.shake = 0.5; team.flash = 1; team.flashColor = '#ff6b6b';
        fx.floaters.push({ x: cx, y: FLOOR - 30, text: `${e.delta}`, color: '#ff6b6b', t: 0 });
      } else if (e.type === 'quizReady') {
        hop(team, 460);
        fx.floaters.push({ x: cx, y: FLOOR - 40, text: 'ĐỦ CHAKRA!', color: GOLD, t: 0 });
      } else if (e.type === 'quizDisagree') {
        for (const t of Object.values(fx.teams)) t.shake = 0.3;
      } else if (e.type === 'quizAgree') {
        for (const t of Object.values(fx.teams)) hop(t, 240);
      } else if (e.type === 'quizWin') {
        fx.celebrate = true;
        for (let i = 0; i < 140; i++) fx.confetti.push(confettiPiece(i));
      } else if (e.type === 'quizLose') {
        // cả hai thua: mọi nhân vật vỡ vụn
        for (const slot of ['p1', 'p2']) {
          fx.teams[slot].actors.forEach((a, i) => {
            a.dead = true;
            const x = teamX(fx, slot, i), y = FLOOR - a.h * SCALE / 2;
            for (let k = 0; k < 14; k++) {
              const ang = (k / 14) * Math.PI * 2 + i;
              const sp = 90 + ((k * 37) % 120);
              fx.shards.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 160, color: a.def.color, life: 1.6 });
            }
          });
        }
      }
    }
  }

  function confettiPiece(i) {
    const colors = ['#7fd6ff', '#ffb27a', '#9be564', GOLD, '#c58aff', '#f2f2ea'];
    return {
      x: (i * 97) % W, y: -20 - ((i * 53) % 300), vy: 80 + ((i * 31) % 120), vx: ((i * 17) % 60) - 30,
      rot: i, vr: ((i % 7) - 3) * 2, color: colors[i % colors.length], size: 4 + (i % 4),
    };
  }

  function step(fx, quiz, dt) {
    for (const slot of ['p1', 'p2']) {
      const team = fx.teams[slot];
      const p = quiz.players.find((o) => o.slot === slot);
      team.aura += (p.chakra - team.aura) * Math.min(1, dt * 4);
      team.shake = Math.max(0, team.shake - dt);
      team.flash = Math.max(0, team.flash - dt * 1.8);
      for (const a of team.actors) {
        if (a.hopDelay >= 0) {
          a.hopDelay -= dt;
          if (a.hopDelay < 0) { a.hopV = -(a.hopPower || 360); a.hopDelay = -1; }
        }
        if (a.hopV !== 0 || a.hopY < 0) {
          a.hopV += 1500 * dt;
          a.hopY += a.hopV * dt;
          if (a.hopY >= 0) { a.hopY = 0; a.hopV = 0; }
        }
        if (fx.celebrate && a.hopY === 0 && a.hopDelay < 0 && Math.random() < dt * 1.5) { a.hopDelay = 0; a.hopPower = 300 + Math.random() * 200; }
      }
      // tia Chakra bay lên theo mức Chakra
      const k = Math.max(0, Math.min(1, team.aura / quiz.cfg.target));
      if (quiz.phase !== 'lost' && Math.random() < dt * (4 + 26 * k)) {
        const cx = (teamX(fx, slot, 0) + teamX(fx, slot, 2)) / 2;
        team.sparks.push({ x: cx + (Math.random() - 0.5) * 220, y: FLOOR - 4, vy: -(40 + Math.random() * 90 * (0.5 + k)), life: 1.2 + Math.random(), age: 0 });
      }
      for (const s of team.sparks) { s.age += dt; s.y += s.vy * dt; }
      team.sparks = team.sparks.filter((s) => s.age < s.life);
    }
    const wantMerge = quiz.phase === 'final' || quiz.phase === 'won' || (quiz.phase === 'lost' && quiz.final) ? 1 : 0;
    fx.merge += (wantMerge - fx.merge) * Math.min(1, dt * 2.5);
    fx.dim = Math.min(1, fx.dim + (quiz.phase === 'lost' ? dt * 0.8 : -dt));
    for (const f of fx.floaters) { f.t += dt; f.y -= 22 * dt; }
    fx.floaters = fx.floaters.filter((f) => f.t < 1.4);
    for (const c of fx.confetti) {
      c.y += c.vy * dt; c.x += c.vx * dt + Math.sin(c.y / 30) * 0.6; c.rot += c.vr * dt;
      if (c.y > H + 10) { c.y = -10; c.x = Math.random() * W; }
    }
    for (const s of fx.shards) { s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.y > FLOOR) { s.y = FLOOR; s.vy *= -0.3; s.vx *= 0.7; } }
    fx.shards = fx.shards.filter((s) => s.life > 0);
  }

  function drawBackground(ctx, quiz, t) {
    const C = PE.Render.COLORS;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bgTop); g.addColorStop(1, C.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // lưới lục giác mờ (gợi cấu trúc polymer)
    ctx.strokeStyle = 'rgba(127,214,255,0.05)';
    ctx.lineWidth = 1;
    const r = 22, hx = r * Math.sqrt(3);
    for (let row = 0; row * r * 1.5 < FLOOR + r; row++) {
      for (let c = -1; c * hx < W + hx; c++) {
        const cx = c * hx + (row % 2 ? hx / 2 : 0), cy = row * r * 1.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    // hai nửa sân: ánh màu P1 / P2
    for (const slot of ['p1', 'p2']) {
      const s = SIDE[slot];
      const rg = ctx.createRadialGradient(s.x, FLOOR, 10, s.x, FLOOR, 420);
      rg.addColorStop(0, hexA(s.color, 0.12)); rg.addColorStop(1, hexA(s.color, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(slot === 'p1' ? 0 : W / 2, 0, W / 2, H);
    }
    // vạch chia giữa (mờ dần khi vào Final Round)
    if (quiz.phase === 'round2' || quiz.phase === 'round2-clear') {
      const pulse = 0.25 + 0.15 * Math.sin(t * 2);
      const lg = ctx.createLinearGradient(0, 0, 0, FLOOR);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, `rgba(255,255,255,${pulse})`);
      ctx.fillStyle = lg;
      ctx.fillRect(W / 2 - 1, 0, 2, FLOOR);
    }
    // sàn: cùng kiểu khối tường của game đi cảnh
    ctx.fillStyle = C.wall; ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.fillStyle = C.wallEdge; ctx.fillRect(0, FLOOR, W, 4);
    ctx.fillStyle = C.wallDark;
    for (let x = 0; x < W; x += 32) ctx.fillRect(x, FLOOR + 4, 1, H - FLOOR);
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function drawAura(ctx, fx, quiz, slot, t) {
    const team = fx.teams[slot];
    const p = quiz.players.find((o) => o.slot === slot);
    const k = Math.max(0, Math.min(1, team.aura / quiz.cfg.target));
    const full = p.done || quiz.phase === 'final' || quiz.phase === 'won';
    const color = full ? GOLD : SIDE[slot].color;
    const x0 = teamX(fx, slot, 0), x2 = teamX(fx, slot, 2), cx = (x0 + x2) / 2;
    // vầng sáng dưới chân
    ctx.save();
    ctx.globalAlpha = quiz.phase === 'lost' ? 0.15 : 0.25 + 0.55 * k;
    const rg = ctx.createRadialGradient(cx, FLOOR, 4, cx, FLOOR, 150 + 60 * k);
    rg.addColorStop(0, hexA(color, 0.9)); rg.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(cx, FLOOR, 160 + 60 * k, 26 + 10 * k, 0, 0, Math.PI * 2); ctx.fill();
    // cột sáng khi đủ Chakra
    if (full && quiz.phase !== 'lost') {
      const lg = ctx.createLinearGradient(0, FLOOR - 220, 0, FLOOR);
      lg.addColorStop(0, hexA(GOLD, 0)); lg.addColorStop(1, hexA(GOLD, 0.22 + 0.08 * Math.sin(t * 4)));
      ctx.fillStyle = lg;
      ctx.fillRect(cx - 120, FLOOR - 220, 240, 220);
    }
    ctx.restore();
    // tia Chakra
    for (const s of team.sparks) {
      const a = Math.max(0, 1 - s.age / s.life);
      ctx.fillStyle = hexA(color, a * 0.9);
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    }
  }

  function drawTeam(ctx, fx, quiz, slot, t) {
    const team = fx.teams[slot];
    const shake = team.shake > 0 ? Math.sin(t * 70) * 7 * (team.shake / 0.5) : 0;
    team.actors.forEach((a, i) => {
      if (a.dead) return;
      const x = teamX(fx, slot, i) + shake;
      const bob = a.hopY === 0 ? Math.sin(t * 2.4 + i * 1.3 + (slot === 'p2' ? 1 : 0)) * 1.5 : 0;
      ctx.save();
      ctx.translate(x, FLOOR + a.hopY + bob);
      ctx.scale(SCALE, SCALE);
      // nhìn vào giữa sân; ăn mừng thì quay qua lại
      a.facing = fx.celebrate ? (Math.sin(t * 3 + i) > 0 ? 1 : -1) : SIDE[slot].dir;
      a.x = -a.w / 2; a.y = -a.h;
      PE.Render.drawPlayer(ctx, fx.fakeState, a, t);
      if (team.flash > 0) {
        ctx.globalAlpha = team.flash * 0.45;
        ctx.fillStyle = team.flashColor;
        PE.Render.roundRect(ctx, a.x - 2, a.y + 2, a.w + 4, a.h - 2, 6); ctx.fill();
      }
      ctx.restore();
      // tên nhân vật trên sàn
      ctx.fillStyle = PE.CHAR_UI ? PE.CHAR_UI[a.kind].color : a.def.color;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.kind, x, FLOOR + 22);
    });
  }

  function draw(ctx, quiz, fx, t, dt) {
    if (dt) step(fx, quiz, dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(ctx, quiz, t);
    for (const slot of ['p1', 'p2']) drawAura(ctx, fx, quiz, slot, t);
    for (const slot of ['p1', 'p2']) drawTeam(ctx, fx, quiz, slot, t);
    for (const s of fx.shards) {
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life));
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui, sans-serif';
    for (const f of fx.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      ctx.fillStyle = '#05070b';
      ctx.fillText(f.text, f.x + 2, f.y + 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    for (const c of fx.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
    if (fx.dim > 0) {
      ctx.fillStyle = `rgba(0,0,0,${fx.dim * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  PE.QuizRender = { createFx, handleEvents, draw, FLOOR };
  if (typeof module !== 'undefined' && module.exports) module.exports = PE.QuizRender;
})(typeof window !== 'undefined' ? window : globalThis);
