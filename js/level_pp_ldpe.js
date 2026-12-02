/*
 * The Polyeths — MAP 2: PP (#5) & LDPE (#4)
 * ---------------------------------------------------------------
 * Theo tài liệu Concept_Game_PP_LDPE.docx.
 *
 * Ký hiệu ô (ngoài '.', '#', '-' như map 1):
 *   'A' bể axit loãng giả lập   'K' bể kiềm giả lập      → cả PP và LDPE lội qua được (không được dừng)
 *   'X' bể chất thải oxy hoá    'S' bể dung môi nguy hiểm → cả hai phải nhảy qua
 *   'H' sàn nóng: PP đi được trong thời gian giới hạn (CONFIG.HEAT), LDPE chạm là hỏng
 *
 *  KHU A  |  KHU B (4 bể)  |  KHU C (Phòng sàn nóng / Phòng ống)  |  KHU D (Nhà máy thoát hiểm)  |  KHU E
 *  0..24  |  25..69        |  70..118                             |  119..157                    |  158..171
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  function buildLevelPPLDPE(T) {
    T = T || 32;
    const W = 172;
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

    // ---------- KHU B: 4 bể hoá chất giả lập ----------
    pool(30, 7, 'A');                   // axit loãng (7 ô): không ai nhảy tới → lội qua
    pool(42, 3, 'X');                   // chất thải oxy hoá: nhảy qua
    pool(50, 7, 'K');                   // kiềm (7 ô): lội qua
    pool(62, 4, 'S');                   // dung môi nguy hiểm: nhảy qua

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
    // Phòng A — sàn nóng (PP), có hai thùng để đứng nghỉ
    rect(74, 7, 14, 1, 'H');
    rect(78, 6, 1, 1, '#');
    rect(83, 6, 1, 1, '#');
    // Phòng B — đường ống thấp (chỉ LDPE uốn mình chui qua), có 2 lỗ nhỏ giọt dung dịch
    rect(100, 1, 14, 5, '#');
    rect(104, 2, 1, 4, '.');
    rect(109, 2, 1, 4, '.');

    // ---------- KHU D: Nhà máy thoát hiểm ----------
    rect(121, 11, 3, 1, '-');           // bậc lên miệng ống
    rect(121, 8, 2, 1, '-');
    rect(123, 8, 1, 1, '#');           // ô đặc ở miệng ống: LDPE đứng đây giữ ↓ để uốn mình
    // Đường ống 1 (hàng 7), trên bể dung môi
    rect(124, 1, 14, 6, '#');
    rect(124, 8, 14, 1, '#');
    rect(128, 2, 1, 5, '.');
    rect(133, 2, 1, 5, '.');
    // Bệ chốt
    rect(138, 1, 4, 2, '#');
    rect(138, 8, 4, 1, '#');
    // Đường ống 2 → khu thoát
    rect(142, 1, 16, 6, '#');
    rect(142, 8, 16, 1, '#');
    rect(147, 2, 1, 5, '.');
    rect(152, 2, 1, 5, '.');
    rect(158, 0, 1, 7, '#');            // khung cửa thoát
    // Tầng dưới: bể dung môi (cầu hạ khi mở chốt) + hành lang nóng
    pool(125, 9, 'S');
    rect(138, 13, 17, 1, 'H');

    const floorY = px(FLOOR);
    const roomFloorY = px(7);

    const drip = (c, y0, y1, phase) => ({
      type: 'drip', x: px(c) + T / 2, y0: px(y0) + 8, y1: px(y1) - 9, r: 9, speed: 260, period: 1.8, phase,
    });

    const level = {
      id: 'pp-ldpe',
      characters: ['PP', 'LDPE'],
      theme: { bgTop: '#221812', bgBottom: '#0e0906' },
      T, W, H, FLOOR,
      grid,
      widthPx: W * T,
      heightPx: H * T,
      spawns: {
        PP: { x: px(3), y: floorY },
        LDPE: { x: px(5), y: floorY },
      },
      zones: [
        { id: 'A', name: 'Khu A — Cổng vào', x0: 0, x1: px(25) },
        { id: 'B', name: 'Khu B — Bốn bể hoá chất', x0: px(25), x1: px(70) },
        { id: 'C', name: 'Khu C — Phòng nhiệt & phòng ống', x0: px(70), x1: px(119) },
        { id: 'D', name: 'Khu D — Nhà máy thoát hiểm', x0: px(119), x1: px(158) },
        { id: 'E', name: 'Khu E — Cửa thoát hiểm', x0: px(158), x1: W * T },
      ],
      checkpoints: [
        { x: px(4), y: floorY },
        { x: px(27), y: floorY },
        { x: px(39), y: floorY },
        { x: px(47), y: floorY },
        { x: px(59), y: floorY },
        { x: px(68), y: floorY },
        { x: px(86), y: floorY },
        { x: px(120), y: floorY },
        { x: px(135), y: floorY },
        { x: px(139), y: px(8) },
        { x: px(156), y: floorY },
      ],
      signs: [
        { x: px(4), text: 'Map 2 — PP & LDPE. P1 = PP (W A S D), P2 = LDPE (← ↑ → ↓). PP chịu nhiệt tương đối tốt; LDPE mềm dẻo, uốn mình chui được khe hẹp.' },
        { x: px(12), text: 'LDPE: giữ ↓ khi đứng trên sàn để uốn mình — chui được ống thấp (bò chậm hơn). Thả ↓ ở chỗ thoáng để đứng dậy.' },
        { x: px(27), text: 'Bể axit loãng & bể kiềm (giả lập): theo luật game cả PP và LDPE lội qua được — nhưng KHÔNG được dừng và có giới hạn thời gian.' },
        { x: px(40), text: 'Bể chất thải oxy hoá (tím) và bể dung môi nguy hiểm (cam): cả hai đều phải NHẢY qua.' },
        { x: px(68), text: 'Leo sàn lưới: Phòng A (trái) có sàn nóng — việc của PP. Phòng B (phải) là đường ống thấp — việc của LDPE.' },
        { x: px(89), y: roomFloorY, text: 'Phòng A — Sàn nóng: PP đi được nhưng thanh nhiệt sẽ đầy dần; đứng lên thùng hoặc sàn thường để hạ nhiệt. LDPE chạm sàn nóng là hỏng!' },
        { x: px(97), y: roomFloorY, text: 'Phòng B — Đường ống: chỉ LDPE uốn mình (giữ ↓) chui qua được. Canh lúc giọt dung dịch vừa rơi xong rồi bò qua lỗ.' },
        { x: px(115), text: 'Cửa nhà máy: cần Vật phẩm A (PP lấy ở phòng sàn nóng) và Vật phẩm B (LDPE lấy ở phòng ống).' },
        { x: px(120), text: 'Thử thách cuối: LDPE leo lên, chui ống tới CHỐT để hạ cầu qua bể dung môi. Sau đó PP qua cầu, vượt hành lang nóng (nhảy qua khối cầu dung dịch) và bật CÔNG TẮC.' },
        { x: px(140), y: px(8), text: 'Bệ chốt: LDPE chạm chốt để hạ cầu cho PP. Sau đó chui tiếp đường ống tới cửa thoát và chờ PP bật công tắc.' },
        { x: px(162), text: 'Cửa thoát hiểm — cả hai cùng vào EXIT để hoàn thành!' },
      ],
      labels: [
        { x: px(73), y: 2 * T - 6, text: 'PHÒNG A — SÀN NÓNG', color: 'rgba(255,140,60,0.3)' },
        { x: px(99), y: 2 * T - 6, text: 'PHÒNG B — ĐƯỜNG ỐNG', color: 'rgba(184,240,192,0.3)' },
        { x: px(139), y: px(4) - 6, text: 'CHỐT', color: 'rgba(184,240,192,0.4)' },
        { x: px(139), y: px(10), text: 'HÀNH LANG NÓNG', color: 'rgba(255,140,60,0.35)' },
      ],
      // lòng ống (chỉ để vẽ): các đoạn ống thấp 1 ô mà LDPE phải uốn mình chui qua
      pipes: [
        { x: px(100), y: px(6), w: px(14), h: T },
        { x: px(124), y: px(7), w: px(14), h: T },
        { x: px(142), y: px(7), w: px(16), h: T },
      ],
      orbs: [
        drip(104, 2, 7, 0),
        drip(109, 2, 7, 0.9),
        drip(128, 2, 8, 0.3),
        drip(133, 2, 8, 1.2),
        drip(147, 2, 8, 0.6),
        drip(152, 2, 8, 1.5),
        // khối cầu lăn trên hành lang nóng, ngược chiều PP
        { type: 'roll', x0: px(155) - 14, x1: px(138) + 10, y: floorY - 10, r: 10, speed: 110, phase: 0 },
        { type: 'roll', x0: px(155) - 14, x1: px(138) + 10, y: floorY - 10, r: 10, speed: 110, phase: 0.5 },
      ],
      items: [
        {
          id: 'A', owner: 'PP', name: 'Vật phẩm A — Van chịu nhiệt',
          x: px(72) + 6, y: roomFloorY - 26, w: 20, h: 20,
          note: 'PP chịu nhiệt tương đối tốt so với nhiều loại nhựa thông dụng — nhưng vẫn có giới hạn và tuỳ điều kiện sử dụng.',
        },
        {
          id: 'B', owner: 'LDPE', name: 'Vật phẩm B — Gioăng mềm dẻo',
          x: px(115) + 6, y: roomFloorY - 26, w: 20, h: 20,
          note: 'LDPE mềm dẻo, dễ uốn — nhưng không có nghĩa là uốn qua được mọi khe.',
        },
      ],
      gate: { x: px(118), y: px(8), w: T, h: px(FLOOR) - px(8), requires: ['A', 'B'] },
      gateMsg: 'Đủ Vật phẩm A và B — cửa Nhà máy thoát hiểm đã mở!',
      triggers: [
        {
          id: 'latch', owner: 'LDPE', kind: 'latch', label: 'CHỐT',
          x: px(140), y: px(8) - 40, w: T, h: 40,
          msg: 'LDPE mở chốt — cây cầu hạ xuống bắc qua bể dung môi! PP, qua cầu rồi vượt hành lang nóng.',
        },
        {
          id: 'switch', owner: 'PP', kind: 'switch', label: 'CÔNG TẮC',
          x: px(156), y: floorY - 40, w: T, h: 40,
          msg: 'PP bật công tắc!',
          hint: 'Công tắc ở cuối hành lang nóng — chỉ PP tới và bật được.',
        },
      ],
      bridges: [{ x: px(125), y: floorY, w: px(9), h: 10, when: 'latch', thin: true }],
      exitRequires: ['latch', 'switch'],
      exitMsg: 'Cửa thoát hiểm đã mở! Cả PP và LDPE cùng vào EXIT.',
      exitDoor: { x: px(158), y: px(7), w: T, h: floorY - px(7) },
      exitZone: { x: px(160), y: px(7), w: px(10), h: floorY - px(7) },
      objectives(s) {
        return [
          { text: 'PP lấy Vật phẩm A (Phòng sàn nóng)', done: !!s.items.A },
          { text: 'LDPE lấy Vật phẩm B (Phòng ống)', done: !!s.items.B },
          { text: 'Mở cửa nhà máy thoát hiểm', done: s.gateOpen },
          { text: 'LDPE chui ống, mở chốt hạ cầu', done: !!s.flags.latch },
          { text: 'PP vượt hành lang nóng, bật công tắc', done: !!s.flags.switch },
          { text: 'Cả hai cùng vào cửa thoát', done: s.won },
        ];
      },
    };
    return level;
  }

  PE.buildLevelPPLDPE = buildLevelPPLDPE;
  if (typeof module !== 'undefined' && module.exports) module.exports = buildLevelPPLDPE;
})(typeof window !== 'undefined' ? window : globalThis);
