/*
 * The Polyeths — MAP 3: PVC (#3) & PS (#6)
 * ---------------------------------------------------------------
 * Theo tài liệu Concept_Game_PVC_PS.docx.
 *
 * Ký hiệu ô (ngoài '.', '#', '-' như map 1):
 *   'A' bể axit giả lập: PVC lội qua được, PS phải nhảy qua
 *   'K' bể bazơ giả lập: PS lội qua được, PVC phải nhảy qua
 *   'X' bể chất thải oxy hoá, 'S' bể dung môi nguy hiểm: cả hai phải nhảy qua
 *   'E' sàn điện giả lập: chỉ PVC (cách điện) đi được
 *   'W' bể nước sâu: rơi xuống là hỏng — PS vượt bằng bè xốp EPS (floats)
 *
 *  KHU A  |  KHU B (4 bể)  |  KHU C (Phòng điện / Hồ xốp)  |  KHU D (Cây cầu thoát hiểm)  |  KHU E
 *  0..24  |  25..69        |  70..118                      |  119..156                    |  157..179
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  function buildLevelPVCPS(T) {
    T = T || 32;
    const W = 180;
    const H = 17;
    const FLOOR = 13;
    const grid = [];
    for (let r = 0; r < H; r++) grid.push(new Array(W).fill('.'));
    const rect = (c, r, w, h, t) => {
      for (let y = r; y < r + h; y++)
        for (let x = c; x < c + w; x++)
          if (y >= 0 && y < H && x >= 0 && x < W) grid[y][x] = t;
    };
    const pool = (c, w, t) => rect(c, FLOOR, w, 2, t);
    const px = (c) => c * T;

    // ---------- Khung ----------
    rect(0, 0, W, 1, '#');
    rect(0, FLOOR, W, H - FLOOR, '#');
    rect(0, 0, 1, H, '#');
    rect(W - 1, 0, 1, H, '#');

    // ---------- KHU A ----------
    rect(14, 11, 2, 2, '#');
    rect(18, 10, 3, 1, '-');

    // ---------- KHU B: 4 bể ----------
    pool(30, 5, 'A');                   // axit (5 ô): PVC không nhảy tới → lội qua; PS nhảy qua
    pool(41, 3, 'X');                   // oxy hoá
    pool(49, 4, 'K');                   // bazơ: PS lội (hoặc nhảy), PVC nhảy qua
    pool(59, 4, 'S');                   // dung môi

    // ---------- KHU C ----------
    rect(71, 7, 47, 1, '#');
    rect(71, 0, 1, 8, '#');
    rect(93, 0, 1, 8, '#');
    rect(117, 0, 2, 8, '#');
    rect(88, 7, 5, 1, '-');
    rect(89, 9, 3, 1, '-');
    rect(89, 11, 3, 1, '-');
    rect(94, 7, 5, 1, '-');
    rect(95, 9, 3, 1, '-');
    rect(95, 11, 3, 1, '-');
    // Phòng A — điều khiển điện (PVC)
    rect(74, 7, 14, 1, 'E');
    rect(78, 6, 1, 1, '#');
    rect(83, 5, 1, 2, '#');
    // Phòng B — hồ xốp nổi (PS): sàn dày 3 ô để chứa hồ sâu
    rect(99, 7, 19, 3, '#');
    rect(100, 7, 12, 2, 'W');

    // ---------- KHU D: Cây cầu thoát hiểm ----------
    rect(120, 11, 3, 1, '-');           // bậc lên hành lang điện
    rect(120, 8, 3, 1, '-');
    rect(123, 1, 30, 3, '#');           // trần hành lang điện
    rect(123, 8, 1, 1, '#');
    rect(124, 8, 28, 1, 'E');           // sàn điện (tầng trên) — việc của PVC
    // Hồ nước sâu (tầng dưới) — việc của PS: 3 kênh rộng 8 ô (không nhảy qua được), 2 đảo nhỏ
    pool(124, 28, 'W');
    rect(132, FLOOR, 2, 2, '#');        // đảo 1 (cần gạt)
    rect(142, FLOOR, 2, 2, '#');        // đảo 2
    // Kênh cuối trước cửa thoát — chỉ qua được khi có cầu
    pool(157, 9, 'W');

    const floorY = px(FLOOR);
    const roomFloorY = px(7);
    const raft = (c, cMax, y) => ({ x: px(c), y, w: 2 * T, h: 12, minX: px(c), maxX: px(cMax) });

    const level = {
      id: 'pvc-ps',
      characters: ['PVC', 'PS'],
      theme: { bgTop: '#0f1b27', bgBottom: '#060c14' },
      T, W, H, FLOOR,
      grid,
      widthPx: W * T,
      heightPx: H * T,
      spawns: {
        PVC: { x: px(3), y: floorY },
        PS: { x: px(5), y: floorY },
      },
      zones: [
        { id: 'A', name: 'Khu A — Cổng vào', x0: 0, x1: px(25) },
        { id: 'B', name: 'Khu B — Bốn bể hoá chất', x0: px(25), x1: px(70) },
        { id: 'C', name: 'Khu C — Phòng điện & hồ xốp', x0: px(70), x1: px(119) },
        { id: 'D', name: 'Khu D — Cây cầu thoát hiểm', x0: px(119), x1: px(157) },
        { id: 'E', name: 'Khu E — Cửa thoát', x0: px(157), x1: W * T },
      ],
      checkpoints: [
        { x: px(4), y: floorY },
        { x: px(27), y: floorY },
        { x: px(38), y: floorY },
        { x: px(46), y: floorY },
        { x: px(56), y: floorY },
        { x: px(67), y: floorY },
        { x: px(86), y: floorY },
        { x: px(120), y: floorY },
        { x: px(125), y: px(8) },
        { x: px(133), y: floorY },
        { x: px(139), y: px(8) },
        { x: px(143), y: floorY },
        { x: px(153), y: floorY },
      ],
      signs: [
        { x: px(4), text: 'Map 3 — PVC & PS. P1 = PVC (W A S D), P2 = PS (← ↑ → ↓). PVC cách điện; PS dạng xốp EPS nhẹ, đứng được trên bè xốp nổi.' },
        { x: px(27), text: 'Bể axit (vàng): PVC lội qua được (không được dừng), PS phải NHẢY qua. Bể bazơ (xanh dương): ngược lại — PS lội được, PVC phải nhảy.' },
        { x: px(39), text: 'Bể chất thải oxy hoá (tím) và bể dung môi nguy hiểm (cam): cả hai đều phải nhảy qua.' },
        { x: px(68), text: 'Leo sàn lưới: Phòng A (trái) là phòng điều khiển điện — việc của PVC. Phòng B (phải) là hồ xốp nổi — việc của PS.' },
        { x: px(89), y: roomFloorY, text: 'Phòng điều khiển điện: sàn điện giả lập — chỉ PVC (cách điện) đi qua được. PS chạm vào là hỏng!' },
        { x: px(97), y: roomFloorY, text: 'Hồ xốp nổi: PS bước lên bè xốp EPS rồi giữ hướng để đẩy bè trôi qua hồ. Bè chỉ đỡ được PS nhẹ — PVC sẽ chìm.' },
        { x: px(115), text: 'Cửa khu cuối: cần Vật phẩm A (PVC lấy ở phòng điện) và Vật phẩm B (PS lấy ở hồ xốp).' },
        { x: px(121), text: 'Cây cầu thoát hiểm: PVC lên hành lang điện phía trên, PS đi bè qua hồ phía dưới. PS gạt CẦN GẠT trên đảo để mở cửa chắn cho PVC; PVC bật CÔNG TẮC để hạ cầu thoát hiểm.' },
        { x: px(154), text: 'Cầu thoát hiểm hạ xuống khi PVC bật công tắc — cả hai cùng qua cầu vào EXIT!' },
      ],
      labels: [
        { x: px(73), y: 2 * T - 6, text: 'PHÒNG A — ĐIỀU KHIỂN ĐIỆN', color: 'rgba(255,230,90,0.3)' },
        { x: px(99), y: 2 * T - 6, text: 'PHÒNG B — HỒ XỐP NỔI', color: 'rgba(120,180,255,0.3)' },
        { x: px(125), y: px(5), text: 'HÀNH LANG ĐIỆN', color: 'rgba(255,230,90,0.3)' },
        { x: px(125), y: px(10), text: 'HỒ NƯỚC SÂU', color: 'rgba(120,180,255,0.35)' },
      ],
      floats: [
        raft(100, 112, roomFloorY),
        raft(124, 132, floorY),
        raft(134, 142, floorY),
        raft(144, 152, floorY),
      ],
      items: [
        {
          id: 'A', owner: 'PVC', name: 'Vật phẩm A — Cầu dao cách điện',
          x: px(72) + 6, y: roomFloorY - 26, w: 20, h: 20,
          note: 'PVC dùng làm vỏ cách điện cho dây cáp — nhưng cách điện trong game KHÔNG có nghĩa là an toàn khi chạm điện thật.',
        },
        {
          id: 'B', owner: 'PS', name: 'Vật phẩm B — Phao xốp EPS',
          x: px(114) + 6, y: roomFloorY - 26, w: 20, h: 20,
          note: 'Khả năng nổi gắn với dạng xốp EPS (polystyrene nở) nhẹ — không phải mọi sản phẩm PS đều nổi.',
        },
      ],
      gate: { x: px(118), y: px(8), w: T, h: px(FLOOR) - px(8), requires: ['A', 'B'] },
      gateMsg: 'Đủ Vật phẩm A và B — cửa khu Cây cầu thoát hiểm đã mở!',
      triggers: [
        {
          id: 'lever', owner: 'PS', kind: 'latch', label: 'CẦN GẠT',
          x: px(132) + 16, y: floorY - 40, w: T, h: 40,
          msg: 'PS gạt cần — cửa chắn trên hành lang điện đã mở cho PVC!',
        },
        {
          id: 'power', owner: 'PVC', kind: 'switch', label: 'CÔNG TẮC',
          x: px(149), y: px(8) - 40, w: T, h: 40,
          msg: 'PVC bật công tắc — Cây cầu thoát hiểm đang hạ xuống!',
        },
      ],
      doors: [
        { id: 'shutter', x: px(137), y: px(4), w: T, h: px(8) - px(4), opensWhen: 'lever', label: 'CỬA CHẮN' },
      ],
      bridges: [{ x: px(157), y: floorY, w: px(9), h: 10, when: 'power', thin: true }],
      exitRequires: ['power'],
      exitMsg: 'Cầu thoát hiểm đã sẵn sàng — cả PVC và PS cùng qua cầu vào EXIT!',
      exitZone: { x: px(167), y: px(4), w: px(11), h: floorY - px(4) },
      objectives(s) {
        return [
          { text: 'PVC lấy Vật phẩm A (Phòng điện)', done: !!s.items.A },
          { text: 'PS lấy Vật phẩm B (Hồ xốp nổi)', done: !!s.items.B },
          { text: 'Mở cửa khu cây cầu thoát hiểm', done: s.gateOpen },
          { text: 'PS đi bè, gạt cần mở cửa chắn', done: !!s.flags.lever },
          { text: 'PVC vượt sàn điện, bật công tắc', done: !!s.flags.power },
          { text: 'Cả hai qua cầu vào cửa thoát', done: s.won },
        ];
      },
    };
    return level;
  }

  PE.buildLevelPVCPS = buildLevelPVCPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = buildLevelPVCPS;
})(typeof window !== 'undefined' ? window : globalThis);
