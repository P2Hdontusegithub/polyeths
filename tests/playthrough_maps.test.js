// Test tích hợp map 2 và 3: hai bot chơi trọn màn chỉ bằng phím ảo, không chết lần nào
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { newMap, P, col, makeBot, runBots, FLOOR_Y, ROOM_Y, T } = require('./helpers');

// Leo chồng sàn lưới ở cột c lên phòng / thả xuống hành lang
const climbUp = (c) => [{ walk: col(c) }, { climb: 11 * T, x: col(c) }, { climb: 9 * T, x: col(c) }, { climb: ROOM_Y, x: col(c) }];
const dropDown = (c) => [{ walk: col(c) }, { drop: 9 * T }, { drop: 11 * T }, { drop: FLOOR_Y }];
// Chờ giọt dung dịch thứ i vừa rơi xong (an toàn để bò qua lỗ)
const afterDrip = (i) => ({ wait: (st) => st.orbs[i].cyc > 0.75 && st.orbs[i].cyc < 0.85 });

function noDeaths(s) {
  for (const p of s.players) assert.equal(p.deaths, 0, `${p.kind} không hỏng lần nào`);
}

test('Map 2 PP–LDPE: hai bot phối hợp hoàn thành màn không hỏng lần nào', () => {
  const s = newMap('pp-ldpe');

  // Khu A, B: 4 bể (lội axit/kiềm, nhảy oxy hoá/dung môi)
  let f = runBots(s, [makeBot('PP', [{ walk: col(68) }]), makeBot('LDPE', [{ walk: col(69) }])]);
  assert.ok(f >= 0, 'qua hết 4 bể');
  noDeaths(s);

  // Khu C: PP qua phòng sàn nóng, LDPE uốn mình chui ống
  let maxHeat = 0;
  f = runBots(s, [
    makeBot('PP', [
      ...climbUp(90), { walk: col(72) },
      { wait: (st) => P(st, 'PP').heat === 0 },
      ...dropDown(90),
    ]),
    makeBot('LDPE', [
      ...climbUp(96), { walk: col(99) },
      { walk: col(103), crouch: true }, afterDrip(0),
      { walk: col(108), crouch: true }, afterDrip(1),
      { walk: col(115), crouch: true }, { walk: col(115) },
      { walk: col(110), crouch: true }, afterDrip(1),
      { walk: col(105), crouch: true }, afterDrip(0),
      { walk: col(99), crouch: true },
      ...dropDown(96),
    ]),
  ], 60 * 120, (st) => { maxHeat = Math.max(maxHeat, P(st, 'PP').heat); return false; });
  assert.ok(f >= 0, 'hoàn thành khu C');
  assert.ok(maxHeat > 0.3, 'PP có đi trên sàn nóng');
  assert.equal(s.items.A, true);
  assert.equal(s.items.B, true);
  assert.equal(s.gateOpen, true);
  noDeaths(s);

  // Khu D: LDPE chui ống mở chốt → PP qua cầu, vượt hành lang nóng, bật công tắc → cả hai ra EXIT
  f = runBots(s, [
    makeBot('PP', [
      { walk: col(122) },
      { wait: (st) => st.flags.latch },
      { walk: col(135) },
      { wait: (st) => P(st, 'PP').heat === 0 && st.orbs[6].cx > col(153) },
      { walk: col(156), dodge: true },
      { wait: (st) => st.exitOpen },
      { walk: col(165) },
    ]),
    makeBot('LDPE', [
      { walk: col(121) }, { climb: 11 * T, x: col(121) }, { climb: 8 * T, x: col(121) },
      { walk: col(123) },
      { walk: col(127), crouch: true }, afterDrip(2),
      { walk: col(132), crouch: true }, afterDrip(3),
      { walk: col(140), crouch: true }, { walk: col(140) },
      { walk: col(146), crouch: true }, afterDrip(4),
      { walk: col(151), crouch: true }, afterDrip(5),
      { walk: col(157), crouch: true },
      { wait: (st) => st.exitOpen },
      { walk: col(166), crouch: true },
    ]),
  ], 60 * 120, (st) => st.won);
  assert.ok(f >= 0, 'kết thúc màn');
  assert.equal(s.flags.latch, true);
  assert.equal(s.flags.switch, true);
  assert.equal(s.won, true);
  noDeaths(s);
});

test('Map 3 PVC–PS: hai bot phối hợp hoàn thành màn không hỏng lần nào', () => {
  const s = newMap('pvc-ps');

  let f = runBots(s, [makeBot('PVC', [{ walk: col(68) }]), makeBot('PS', [{ walk: col(69) }])]);
  assert.ok(f >= 0, 'qua hết 4 bể');
  noDeaths(s);

  // Khu C: PVC qua phòng điện; PS đi bè qua hồ xốp và quay về
  f = runBots(s, [
    makeBot('PVC', [...climbUp(90), { walk: col(72) }, ...dropDown(90)]),
    makeBot('PS', [
      ...climbUp(96), { walk: col(100) }, { walk: col(114) },
      { walk: col(111) }, { walk: col(98) },
      ...dropDown(96),
    ]),
  ]);
  assert.ok(f >= 0, 'hoàn thành khu C');
  assert.equal(s.items.A, true);
  assert.equal(s.items.B, true);
  assert.equal(s.gateOpen, true);
  noDeaths(s);

  // Khu D: PS đi bè gạt cần → PVC qua cửa chắn, bật công tắc → cầu hạ → cả hai ra EXIT
  f = runBots(s, [
    makeBot('PVC', [
      { walk: col(121) }, { climb: 11 * T, x: col(121) }, { climb: 8 * T, x: col(121) },
      { walk: col(136) },
      { wait: (st) => st.flags.lever },
      { walk: col(149) },
      { walk: col(154) },
      { walk: col(171) },
    ]),
    makeBot('PS', [
      { walk: col(123) }, { walk: col(133) }, { walk: col(143) }, { walk: col(154) },
      { wait: (st) => st.flags.power },
      { walk: col(170) },
    ]),
  ], 60 * 120, (st) => st.won);
  assert.ok(f >= 0, 'kết thúc màn');
  assert.equal(s.flags.lever, true);
  assert.equal(s.flags.power, true);
  assert.equal(s.won, true);
  noDeaths(s);
});
