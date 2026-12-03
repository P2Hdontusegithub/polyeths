/*
 * The Polyeths — CẤU HÌNH GAME
 * ---------------------------------------------------------------
 * Mọi con số "cảm giác chơi" nằm ở đây. Sửa file này rồi tải lại trang
 * là thấy thay đổi ngay — không cần build.
 *
 * Đơn vị: pixel (px), giây (s). 1 ô (tile) = TILE px.
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  const CONFIG = {
    TILE: 32,
    VIEW_W: 960,            // kích thước khung hình (canvas)
    VIEW_H: 544,
    FIXED_DT: 1 / 60,       // bước mô phỏng cố định

    GRAVITY: 1900,
    MAX_FALL: 900,
    COYOTE_TIME: 0.09,      // vẫn nhảy được ngay sau khi rời mép
    JUMP_BUFFER: 0.12,      // bấm nhảy hơi sớm trước khi chạm đất vẫn tính
    JUMP_CUT: 0.45,         // thả phím nhảy sớm -> nhảy thấp hơn
    ACCEL_GROUND: 2400,
    ACCEL_AIR: 1500,
    FRICTION: 2600,

    // Hai nhân vật. Chỉnh speed/jump để đổi độ khó.
    CHARACTERS: {
      PET: {
        name: 'PET',
        code: 1,
        w: 24, h: 34,
        speed: 240,
        jump: 760,          // nhảy cao & xa hơn (nhẹ)
        color: '#7fd6ff',
        transparent: true,  // cho ánh sáng đi qua
        impactResistant: false,
        liquids: {},        // bể nào "lội qua được" (xem LIQUIDS); còn lại phải nhảy qua
      },
      HDPE: {
        name: 'HDPE',
        code: 2,
        w: 28, h: 34,
        speed: 215,
        jump: 640,          // nặng hơn, nhảy thấp hơn
        color: '#f4f1e6',
        transparent: false, // đục: chắn tia sáng
        impactResistant: true,
        liquids: { N: 'run' },
      },
      // ---- Map 2: PP & LDPE
      PP: {
        name: 'PP',
        code: 5,
        w: 26, h: 34,
        speed: 230,
        jump: 680,
        color: '#ffe7a3',
        heatResistant: true, // đi trên sàn nóng trong thời gian giới hạn (HEAT)
        liquids: { A: 'run', K: 'run' },
      },
      LDPE: {
        name: 'LDPE',
        code: 4,
        w: 26, h: 34,
        crouchH: 18,        // chiều cao khi uốn mình chui ống (giữ ↓)
        speed: 225,
        jump: 700,
        color: '#b8f0c0',
        flexible: true,
        liquids: { A: 'run', K: 'run' },
      },
      // ---- Map 3: PVC & PS
      PVC: {
        name: 'PVC',
        code: 3,
        w: 28, h: 34,
        speed: 220,
        jump: 660,
        color: '#a9bccf',
        insulated: true,    // đi trên sàn điện giả lập
        liquids: { A: 'run' },
      },
      PS: {
        name: 'PS',
        code: 6,
        w: 26, h: 34,
        speed: 235,
        jump: 760,
        color: '#fbfbf6',
        light: true,        // đứng được trên bè xốp EPS
        liquids: { K: 'run' },
      },
    },

    // Các loại bể (ký hiệu ô). Nhân vật nào có luật 'run' với bể đó thì lội qua được
    // (theo giới hạn NAOH bên dưới), còn lại chạm vào là hỏng.
    LIQUIDS: {
      N: { label: 'NaOH', name: 'bể NaOH' },
      X: { label: 'OXY HOÁ', name: 'bể chất thải oxy hoá (giả lập)' },
      A: { label: 'AXIT', name: 'bể axit loãng (giả lập)' },
      K: { label: 'KIỀM', name: 'bể dung dịch kiềm (giả lập)' },
      S: { label: 'DUNG MÔI', name: 'bể dung môi nguy hiểm (giả lập)' },
      W: { label: 'NƯỚC SÂU', name: 'bể nước sâu' },
    },

    // Lội bể (NaOH với HDPE, axit/kiềm ở các map sau): phải liên tục di chuyển.
    NAOH: {
      maxExposure: 1.6,     // tổng thời gian tối đa trong bể (s)
      stillSpeed: 50,       // chậm hơn mức này coi như "đứng yên"
      maxStill: 0.3,        // đứng yên quá lâu (s) -> thất bại
      recover: 1.0,         // tốc độ hồi thanh phơi nhiễm khi ra khỏi bể (s/s)
    },

    // Sàn nóng (map PP–LDPE): PP chịu được trong thời gian giới hạn, LDPE thì không
    HEAT: { max: 2.4, recover: 1.5 },
    // Bè xốp EPS (map PVC–PS): PS đứng trên bè và giữ hướng để đẩy bè trôi
    RAFT: { speed: 150 },
    CROUCH_SPEED: 0.6,      // LDPE bò chậm hơn khi uốn mình

    // Máy dập trong Phòng B
    STAMPER: { down: 0.25, waitDown: 0.5, up: 0.5, waitUp: 0.35 },

    // Máy ép phòng cuối
    PRESS: {
      closeSpeed: 42,       // px/s khi hạ xuống
      openSpeed: 160,       // px/s khi nâng lên
    },
    SYNC_TIME: 3.0,         // thời gian cần duy trì đồng thời 2 điều kiện (s)

    RESPAWN_DELAY: 0.9,
    LEASH: 1400,            // khoảng cách ngang tối đa giữa 2 nhân vật (px)
    MIN_ZOOM: 0.58,         // camera thu nhỏ tối đa để thấy cả hai
    MAX_ZOOM: 1.0,

    // Điều khiển bàn phím (KeyboardEvent.code). Có thể đổi tuỳ ý.
    CONTROLS: {
      p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW', 'Space'], down: ['KeyS'] },
      p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'] },
    },

    // ---- MÀN 2: CHAKRA QUIZ BATTLE
    QUIZ: {
      start: 20,            // Chakra ban đầu của mỗi người
      correct: 10,          // trả lời đúng
      wrong: -20,           // trả lời sai
      target: 100,          // cả hai đạt mức này -> mở Final Round
      finalTime: 120,       // thời gian Final Round (s)
      feedbackTime: 3.5,    // hiện kết quả + giải thích bao lâu rồi tự sang câu mới (s)
      skipAfter: 0.8,       // sau bao lâu thì bấm phím của mình để sang câu luôn (s)
      // Phím trả lời A / B / C / D
      keys: {
        p1: ['Digit1', 'Digit2', 'Digit3', 'Digit4'],
        p2: ['Digit7', 'Digit8', 'Digit9', 'Digit0'],
      },
      // Mỗi bên có 3 nhân vật đại diện
      teams: { p1: ['PET', 'PVC', 'PP'], p2: ['HDPE', 'LDPE', 'PS'] },
    },
  };

  PE.CONFIG = CONFIG;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
