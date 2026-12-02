// Map 2 (PP–LDPE) và Map 3 (PVC–PS): bản đồ hợp lệ + từng cơ chế riêng
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { PE, T, FLOOR_Y, ROOM_Y, col, newMap, P, place, run } = require('./helpers');
require('../js/render.js');

const SOLID = '#HE';

function checks(id) {
  const s = newMap(id);
  const L = s.level;
  const tile = (x, y) => L.grid[Math.floor(y / T)][Math.floor(x / T)];
  const rectFree = (r) => {
    for (let y = r.y; y < r.y + r.h; y += 4)
      for (let x = r.x; x < r.x + r.w; x += 4) if (SOLID.includes(tile(x, y))) return false;
    return true;
  };
  return { s, L, tile, rectFree };
}

// ------------------------------------------------------------------ bản đồ hợp lệ
for (const id of ['pp-ldpe', 'pvc-ps']) {
  test(`[${id}] lưới hợp lệ, bao kín, các khu A–E liền nhau`, () => {
    const { L } = checks(id);
    assert.equal(L.grid.length, L.H);
    for (const row of L.grid) {
      assert.equal(row.length, L.W);
      for (const t of row) assert.ok('.#-XAKSWHE'.includes(t), `ký hiệu lạ: ${t}`);
    }
    for (let c = 0; c < L.W; c++) assert.equal(L.grid[0][c], '#');
    for (let r = 0; r < L.H; r++) { assert.equal(L.grid[r][0], '#'); assert.equal(L.grid[r][L.W - 1], '#'); }
    assert.deepEqual(L.zones.map((z) => z.id), ['A', 'B', 'C', 'D', 'E']);
    for (let i = 1; i < L.zones.length; i++) assert.equal(L.zones[i].x0, L.zones[i - 1].x1);
    assert.equal(L.zones[L.zones.length - 1].x1, L.widthPx);
  });

  test(`[${id}] điểm xuất phát / checkpoint nằm trên sàn và có chỗ trống`, () => {
    const { L, tile, rectFree } = checks(id);
    for (const kind of L.characters) {
      const sp = L.spawns[kind];
      assert.equal(tile(sp.x, sp.y + 1), '#');
      assert.ok(rectFree({ x: sp.x - 14, y: sp.y - 34, w: 28, h: 34 }));
    }
    let prev = -1;
    for (const cp of L.checkpoints) {
      assert.ok(cp.x > prev, 'checkpoint tăng dần');
      prev = cp.x;
      for (const off of [-18, 18]) {
        assert.ok(SOLID.includes(tile(cp.x + off, cp.y + 1)), `checkpoint x=${cp.x / T} có sàn`);
        assert.notEqual(tile(cp.x + off, cp.y + 1), 'H', 'không đặt checkpoint trên sàn nóng');
        assert.ok(rectFree({ x: cp.x + off - 14, y: cp.y - 34, w: 28, h: 34 }), `checkpoint x=${cp.x / T} trống`);
      }
    }
  });

  test(`[${id}] Khu B có đủ 4 bể: axit, kiềm/bazơ, oxy hoá, dung môi (sâu 2 ô)`, () => {
    const { L } = checks(id);
    const row = L.grid[L.FLOOR].join('').slice(25, 70);
    for (const t of 'AKXS') assert.match(row, new RegExp(`${t}{3,}`), `có bể ${t}`);
    for (let c = 25; c < 70; c++) if (L.grid[L.FLOOR][c] !== '#') assert.equal(L.grid[L.FLOOR + 1][c], L.grid[L.FLOOR][c]);
  });

  test(`[${id}] vật phẩm, công tắc, cửa, khu thoát nằm trong vùng trống; vật phẩm đúng phòng`, () => {
    const { L, rectFree } = checks(id);
    for (const it of L.items) assert.ok(rectFree(it), `vật phẩm ${it.id}`);
    for (const tr of L.triggers) assert.ok(rectFree(tr), `trigger ${tr.id}`);
    assert.ok(rectFree(L.exitZone));
    assert.ok(rectFree(L.gate));
    const A = L.items.find((i) => i.id === 'A'), B = L.items.find((i) => i.id === 'B');
    assert.equal(A.owner, L.characters[0]);
    assert.equal(B.owner, L.characters[1]);
    assert.ok(A.x < 93 * T && A.y < 7 * T, 'A ở phòng trái');
    assert.ok(B.x > 93 * T && B.y < 7 * T, 'B ở phòng phải');
  });

  test(`[${id}] render vẽ được mọi khu không lỗi`, () => {
    const { s } = checks(id);
    const cam = PE.Render.createCamera(s.cfg);
    const calls = { n: 0 };
    const ctx = new Proxy({}, {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
        return (...args) => {
          calls.n++;
          for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${String(prop)} nhận NaN`);
        };
      },
      set(target, prop, v) { target[prop] = v; return true; },
    });
    for (const c of [4, 40, 80, 100, 130, 150, 165]) {
      for (const p of s.players) { p.x = col(c) + (p.slot === 'p1' ? -20 : 20); p.y = FLOOR_Y - p.h; }
      s.players[1].heat = 1; s.players[0].naoh.exposure = 0.5;
      run(s, 2, {});
      PE.Render.updateCamera(cam, s, 1 / 60);
      PE.Render.draw(ctx, s, cam, c);
    }
    for (const k of Object.keys(s.flags)) s.flags[k] = true;
    s.gateOpen = true; s.exitOpen = true; s.complete = true;
    PE.Engine._internal.kill(s, s.players[0], 'test');
    PE.Render.draw(ctx, s, cam, 1);
    assert.ok(calls.n > 500);
  });
}

// ------------------------------------------------------------------ MAP 2: PP & LDPE
const ppGame = () => newMap('pp-ldpe');

test('[PP–LDPE] cả PP và LDPE lội qua bể axit / kiềm nếu chạy liên tục', () => {
  for (const kind of ['PP', 'LDPE']) {
    for (const start of [28, 48]) {
      const s = ppGame();
      const other = kind === 'PP' ? 'LDPE' : 'PP';
      const p = place(s, kind, col(start));
      place(s, other, col(start - 2));
      const slot = p.slot;
      run(s, 150, (st) => ({ [slot]: { right: p.x < col(start + 10) } }));
      assert.equal(p.deaths, 0, `${kind} sống sau khi lội bể`);
      assert.ok(p.x > col(start + 10), `${kind} đã qua bể`);
    }
  }
});

test('[PP–LDPE] dừng lại trong bể axit thì hỏng', () => {
  const s = ppGame();
  const p = place(s, 'LDPE', col(28));
  place(s, 'PP', col(26));
  run(s, 25, { p2: { right: true } });
  run(s, 40, {});
  assert.equal(p.dead, true);
  assert.match(p.deathReason, /dừng lại/);
});

test('[PP–LDPE] bể oxy hoá và bể dung môi nguy hiểm với cả hai', () => {
  for (const kind of ['PP', 'LDPE']) {
    for (const c of [43, 63]) {
      const s = ppGame();
      const p = place(s, kind, col(c));
      place(s, kind === 'PP' ? 'LDPE' : 'PP', col(c - 3));
      run(s, 20, {});
      assert.equal(p.dead, true, `${kind} hỏng ở cột ${c}`);
      assert.match(p.deathReason, /oxy hoá|dung môi/);
    }
  }
});

test('[PP–LDPE] sàn nóng: LDPE chạm là hỏng; PP chịu được có giới hạn rồi hạ nhiệt', () => {
  let s = ppGame();
  const l = place(s, 'LDPE', col(80), ROOM_Y);
  place(s, 'PP', col(90), ROOM_Y);
  run(s, 3, {});
  assert.equal(l.dead, true);
  assert.match(l.deathReason, /sàn nóng/);

  s = ppGame();
  const p = place(s, 'PP', col(80), ROOM_Y);
  place(s, 'LDPE', col(90), ROOM_Y);
  run(s, 60, {});
  assert.equal(p.dead, false, 'đứng 1 giây vẫn ổn');
  assert.ok(p.heat > 0.9);
  // đi sang sàn thường để hạ nhiệt
  run(s, 200, (st) => ({ p1: { left: P(st, 'PP').x > col(72) - 13 } }));
  assert.equal(p.dead, false);
  assert.equal(p.heat, 0, 'đã hạ nhiệt hoàn toàn');
  // quay lại đứng yên quá lâu
  place(s, 'PP', col(80), ROOM_Y);
  run(s, Math.ceil(s.cfg.HEAT.max * 60) + 10, {});
  assert.equal(p.dead, true);
  assert.match(p.deathReason, /quá lâu/);
});

test('[PP–LDPE] chỉ LDPE uốn mình chui được ống thấp; PP và LDPE đứng thẳng bị chặn', () => {
  // PP bị chặn
  let s = ppGame();
  let p = place(s, 'PP', col(99), ROOM_Y);
  place(s, 'LDPE', col(96), ROOM_Y);
  run(s, 60, { p1: { right: true, down: true } });
  assert.ok(p.x + p.w <= col(100) - T / 2 + 0.01, 'PP không vào được ống');

  // LDPE không uốn mình cũng bị chặn
  s = ppGame();
  p = place(s, 'LDPE', col(99), ROOM_Y);
  place(s, 'PP', col(96), ROOM_Y);
  run(s, 60, { p2: { right: true } });
  assert.ok(p.x + p.w <= col(100) - T / 2 + 0.01, 'LDPE đứng thẳng không vào được');

  // giữ ↓: uốn mình, chui vào
  run(s, 50, { p2: { right: true, down: true } });
  assert.equal(p.crouch, true);
  assert.equal(p.h, s.cfg.CHARACTERS.LDPE.crouchH);
  assert.ok(p.x > col(101), 'LDPE đã chui vào ống');
  assert.equal(p.dead, false);
  // thả ↓ trong ống: không đứng dậy được
  run(s, 5, {});
  assert.equal(p.crouch, true, 'vẫn phải uốn mình trong ống');
  // bò lùi ra ngoài thì đứng dậy
  run(s, 60, { p2: { left: true } });
  assert.equal(p.crouch, false);
  assert.equal(p.h, s.cfg.CHARACTERS.LDPE.h);
});

test('[PP–LDPE] giọt dung dịch rơi trúng thì hỏng', () => {
  const s = ppGame();
  const p = place(s, 'LDPE', col(104), ROOM_Y);
  place(s, 'PP', col(96), ROOM_Y);
  p.crouch = true; p.h = p.def.crouchH; p.y = ROOM_Y - p.h;
  run(s, 60 * 2, () => ({ p2: { down: true } }));
  assert.equal(p.deaths, 1);
  assert.match(p.deathReason, /khối cầu/);
});

test('[PP–LDPE] khối cầu lăn trên hành lang nóng: đứng yên là trúng', () => {
  const s = newMap('pp-ldpe', (cfg) => { cfg.HEAT.max = 99; });
  s.gateOpen = true;
  const p = place(s, 'PP', col(146));
  place(s, 'LDPE', col(139), 8 * T);
  let hit = false;
  for (let i = 0; i < 60 * 3 && !hit; i++) { run(s, 1, {}); if (p.dead && /khối cầu/.test(p.deathReason)) hit = true; }
  assert.ok(hit);
});

test('[PP–LDPE] chốt: chỉ LDPE mở được; cầu bắc qua bể dung môi; cửa thoát cần chốt + công tắc của PP', () => {
  const s = ppGame();
  s.gateOpen = true;
  const L = s.level;
  const latch = L.triggers.find((t) => t.id === 'latch');
  const sw = L.triggers.find((t) => t.id === 'switch');
  // PP chạm chốt: không có tác dụng
  const pp = place(s, 'PP', latch.x + latch.w / 2, latch.y + latch.h);
  const ld = place(s, 'LDPE', col(122));
  run(s, 2, {});
  assert.equal(s.flags.latch, false);
  // không có cầu: PP rơi xuống bể dung môi
  place(s, 'PP', col(124));
  run(s, 40, { p1: { right: true } });
  assert.equal(pp.dead, true);
  assert.match(pp.deathReason, /dung môi/);
  run(s, 80, {});
  // LDPE mở chốt
  place(s, 'LDPE', latch.x + latch.w / 2, latch.y + latch.h);
  run(s, 2, {});
  assert.equal(s.flags.latch, true);
  assert.equal(s.exitOpen, false, 'chưa bật công tắc thì cửa thoát vẫn đóng');
  // PP qua cầu an toàn
  place(s, 'PP', col(123));
  run(s, 150, () => ({ p1: { right: pp.x < col(135) } }));
  assert.equal(pp.dead, false);
  assert.ok(pp.x > col(134));
  // LDPE chạm công tắc: không tác dụng; PP bật công tắc thì cửa mở
  place(s, 'LDPE', sw.x + sw.w / 2);
  run(s, 2, {});
  assert.equal(s.flags.switch, false);
  place(s, 'LDPE', col(139), 8 * T);
  place(s, 'PP', sw.x + sw.w / 2);
  run(s, 2, {});
  assert.equal(s.flags.switch, true);
  assert.equal(s.exitOpen, true);
  void ld;
});

test('[PP–LDPE] bể dung môi khu D quá rộng để nhảy (phải dùng cầu)', () => {
  const s = ppGame();
  const b = s.level.bridges[0];
  const cfg = s.cfg;
  for (const k of ['PP', 'LDPE']) {
    const d = cfg.CHARACTERS[k];
    assert.ok((2 * d.jump / cfg.GRAVITY + cfg.COYOTE_TIME) * d.speed < b.w - d.w, `${k} không nhảy qua được`);
  }
});

// ------------------------------------------------------------------ MAP 3: PVC & PS
const pvGame = () => newMap('pvc-ps');

test('[PVC–PS] bể axit: PVC lội được, PS hỏng; bể bazơ: PS lội được, PVC hỏng', () => {
  const cases = [
    { kind: 'PVC', start: 28, ok: true }, { kind: 'PS', start: 28, ok: false },
    { kind: 'PS', start: 47, ok: true }, { kind: 'PVC', start: 47, ok: false },
  ];
  for (const c of cases) {
    const s = pvGame();
    const p = place(s, c.kind, col(c.start));
    place(s, c.kind === 'PVC' ? 'PS' : 'PVC', col(c.start - 2));
    run(s, 80, { [p.slot]: { right: true } });
    assert.equal(p.deaths > 0, !c.ok, `${c.kind} ở bể cột ${c.start}`);
    if (!c.ok) assert.match(p.deathReason, /axit|bazơ|kiềm/);
  }
});

test('[PVC–PS] sàn điện: PVC đi được, PS chạm là hỏng', () => {
  let s = pvGame();
  const v = place(s, 'PVC', col(80), ROOM_Y);
  place(s, 'PS', col(90), ROOM_Y);
  run(s, 180, {});
  assert.equal(v.dead, false);
  s = pvGame();
  const p = place(s, 'PS', col(80), ROOM_Y);
  place(s, 'PVC', col(90), ROOM_Y);
  run(s, 3, {});
  assert.equal(p.dead, true);
  assert.match(p.deathReason, /sàn điện/);
});

test('[PVC–PS] bè xốp: PS đứng lên và đẩy bè trôi; PVC rơi xuyên bè xuống nước', () => {
  let s = pvGame();
  const f = s.floats[0];
  const ps = place(s, 'PS', col(101), ROOM_Y);
  place(s, 'PVC', col(97), ROOM_Y);
  run(s, 5, {});
  assert.equal(ps.groundType, 'float');
  run(s, 40, { p2: { right: true } });
  assert.ok(f.x > f.home + 60, 'bè đã trôi sang phải');
  assert.equal(ps.dead, false);
  assert.ok(ps.x + ps.w / 2 > f.x && ps.x + ps.w / 2 < f.x + f.w, 'PS vẫn ở trên bè');
  run(s, 200, { p2: { right: true } });
  assert.equal(f.x, f.maxX - f.w, 'bè dừng ở bờ bên kia');
  assert.equal(ps.dead, false);

  s = pvGame();
  const v = place(s, 'PVC', col(101), ROOM_Y);
  place(s, 'PS', col(97), ROOM_Y);
  run(s, 30, {});
  assert.equal(v.dead, true);
  assert.match(v.deathReason, /nước sâu/);
});

test('[PVC–PS] PS hỏng thì bè trôi về chỗ cũ (không bị kẹt)', () => {
  const s = pvGame();
  const f = s.floats[1];
  f.x = f.maxX - f.w;
  const ps = place(s, 'PS', col(128));
  place(s, 'PVC', col(122));
  run(s, 3, {});
  assert.equal(ps.dead, true);
  run(s, 80, {});
  assert.equal(ps.dead, false);
  assert.equal(f.x, f.home);
});

test('[PVC–PS] cửa chắn chặn PVC tới khi PS gạt cần; công tắc chỉ PVC bật; cầu thoát hiểm', () => {
  const s = pvGame();
  s.gateOpen = true;
  const L = s.level;
  const lever = L.triggers.find((t) => t.id === 'lever');
  const power = L.triggers.find((t) => t.id === 'power');
  const door = L.doors[0];
  const v = place(s, 'PVC', col(134), 8 * T);
  const ps = place(s, 'PS', col(122));
  run(s, 90, { p1: { right: true } });
  assert.ok(v.x + v.w <= door.x + 0.01, 'cửa chắn chặn PVC');
  // PVC chạm cần gạt (từ dưới hồ thì không tới được — thử trực tiếp): không tác dụng
  place(s, 'PVC', lever.x + lever.w / 2, lever.y + lever.h);
  run(s, 2, {});
  assert.equal(s.flags.lever, false);
  place(s, 'PVC', col(134), 8 * T);
  place(s, 'PS', lever.x + lever.w / 2, lever.y + lever.h);
  run(s, 2, {});
  assert.equal(s.flags.lever, true);
  run(s, 90, { p1: { right: true } });
  assert.ok(v.x > door.x + door.w, 'PVC qua cửa chắn');
  // PS chạm công tắc: không tác dụng
  place(s, 'PS', power.x + power.w / 2, power.y + power.h);
  run(s, 1, {});
  assert.equal(s.flags.power, false);
  assert.equal(ps.dead, true, 'PS đứng trên sàn điện thì hỏng');
  run(s, 80, {});
  place(s, 'PVC', power.x + power.w / 2, power.y + power.h);
  run(s, 2, {});
  assert.equal(s.flags.power, true);
  assert.equal(s.exitOpen, true);
  // cầu: PS đi qua kênh cuối
  place(s, 'PS', col(155));
  place(s, 'PVC', col(153));
  run(s, 120, { p2: { right: true } });
  assert.equal(ps.dead, false);
  assert.ok(ps.x > col(166));
});

test('[PVC–PS] các kênh nước quá rộng để nhảy (PS phải đi bè, cuối cùng phải có cầu)', () => {
  const s = pvGame();
  const cfg = s.cfg;
  const d = cfg.CHARACTERS.PS;
  const reach = (2 * d.jump / cfg.GRAVITY + cfg.COYOTE_TIME) * d.speed;
  for (const f of s.floats) assert.ok(reach < f.maxX - f.minX - d.w, `kênh tại x=${f.minX / T}`);
  const b = s.level.bridges[0];
  for (const k of ['PVC', 'PS']) {
    const c = cfg.CHARACTERS[k];
    assert.ok((2 * c.jump / cfg.GRAVITY + cfg.COYOTE_TIME) * c.speed < b.w - c.w, `${k} không nhảy qua kênh cuối`);
  }
});
