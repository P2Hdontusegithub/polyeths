/*
 * The Polyeths — DANH SÁCH MAP (theo thứ tự chơi)
 * ---------------------------------------------------------------
 * Map 1: PET & HDPE  →  Map 2: PP & LDPE  →  Map 3: PVC & PS
 * Thắng một map thì mở khoá map kế tiếp (lưu trong localStorage).
 *
 * Mỗi map: build (hàm dựng bản đồ), tên, nội dung bảng hướng dẫn (HTML), lời chúc khi thắng.
 */
(function (root) {
  'use strict';
  const PE = root.PE || (root.PE = {});

  // Thông tin hiển thị cho từng nhân vật (màu nhãn, ký hiệu tái chế)
  const CHAR_UI = {
    PET: { symbol: '♳1', color: '#7fd6ff', ink: '#0b2236' },
    HDPE: { symbol: '♴2', color: '#ffb27a', ink: '#3a1a00' },
    PVC: { symbol: '♵3', color: '#a9bccf', ink: '#14202c' },
    LDPE: { symbol: '♶4', color: '#8fe39b', ink: '#0d2b12' },
    PP: { symbol: '♷5', color: '#ffd166', ink: '#3a2a00' },
    PS: { symbol: '♸6', color: '#f2f2ea', ink: '#2a2a2a' },
  };

  const KEYS_P1 = '<kbd>A</kbd> <kbd>D</kbd> di chuyển · <kbd>W</kbd>/<kbd>Space</kbd> nhảy · <kbd>S</kbd> thả xuống';
  const KEYS_P2 = '<kbd>←</kbd> <kbd>→</kbd> di chuyển · <kbd>↑</kbd> nhảy · <kbd>↓</kbd> thả xuống';

  const MAPS = [
    {
      id: 'pet-hdpe',
      title: 'PET & HDPE',
      subtitle: 'Map 1 — Nhà máy thử nghiệm vật liệu',
      build: (T) => PE.buildLevel(T),
      cards: [
        {
          kind: 'PET', keys: KEYS_P1, bullets: [
            '<b>Trong suốt</b>: đi xuyên tia sáng mà không làm gián đoạn tín hiệu.',
            'Nhảy cao và xa hơn.',
            'Phải <b>nhảy qua</b> bể NaOH. Không chịu được máy dập.',
          ],
        },
        {
          kind: 'HDPE', keys: KEYS_P2, bullets: [
            '<b>Dai, chịu va đập</b>: chặn được máy dập &amp; máy ép.',
            'Có thể <b>chạy qua</b> bể NaOH — không được dừng, có giới hạn thời gian.',
            'Đục: bị tia sáng chặn lại.',
          ],
        },
      ],
      goals: [
        '<b>Khu B</b> — vượt hành lang hoá chất: bể <span class="naoh">NaOH</span> và bể <span class="oxid">chất thải oxy hoá giả lập</span> (nguy hiểm cho cả hai).',
        '<b>Khu C</b> — leo sàn lưới lên hai phòng: PET lấy <b>Vật phẩm A</b> ở Phòng A (ánh sáng), HDPE lấy <b>Vật phẩm B</b> ở Phòng B (máy dập).',
        '<b>Khu D</b> — PET đứng trên <b>tấm cảm biến</b> để bật <b>cầu ánh sáng</b>; máy ép bắt đầu hạ xuống → HDPE qua cầu và <b>đứng dưới máy ép để chặn</b>. Giữ cả hai điều kiện đến khi thanh đồng bộ đầy.',
        '<b>Khu E</b> — cả hai cùng vào cửa thoát.',
      ],
      science: [
        'PET thường trong suốt hơn HDPE, nhưng mức truyền sáng phụ thuộc cấu tạo, độ dày và loại vật liệu.',
        'HDPE thường dai và chịu va đập tốt, nhưng không chịu được mọi lực hay mọi điều kiện.',
        'Tính kháng hoá chất phụ thuộc nồng độ, nhiệt độ, thời gian tiếp xúc và phụ gia — không chỉ tên polymer.',
        'Các luật như “PET phải nhảy qua NaOH”, “HDPE phải chạy nhanh” là cơ chế game đơn giản hoá, <b>không phải hướng dẫn thí nghiệm</b>. Bể oxy hoá là yếu tố giả lập.',
        'Không thử nghiệm với NaOH hay chất oxy hoá thật để kiểm chứng game.',
      ],
      winText: 'PET mở đường bằng năng lực ánh sáng, HDPE giữ lối đi bằng khả năng chịu va đập — không ai tự làm được một mình.',
    },
    {
      id: 'pp-ldpe',
      title: 'PP & LDPE',
      subtitle: 'Map 2 — Nhà máy thoát hiểm',
      build: (T) => PE.buildLevelPPLDPE(T),
      cards: [
        {
          kind: 'PP', keys: KEYS_P1, bullets: [
            '<b>Chịu nhiệt tương đối tốt</b>: đi được trên <span class="hot">sàn nóng</span> trong thời gian giới hạn (thanh nhiệt).',
            'Rời sàn nóng (đứng trên thùng, sàn thường) thì thanh nhiệt hạ dần.',
            'Cao, không chui được ống thấp.',
          ],
        },
        {
          kind: 'LDPE', keys: KEYS_P2, bullets: [
            '<b>Mềm dẻo</b>: giữ <kbd>↓</kbd> trên sàn để <b>uốn mình</b> chui ống / khe thấp (bò chậm hơn).',
            'Chạm <span class="hot">sàn nóng</span> là hỏng.',
            'Không phải khe nào cũng chui được — chỉ những ống cao 1 ô.',
          ],
        },
      ],
      goals: [
        '<b>Khu B</b> — 4 bể giả lập: <span class="acid">axit loãng</span> và <span class="base">kiềm</span> thì cả hai <b>lội qua</b> (không được dừng); <span class="oxid">chất thải oxy hoá</span> và <span class="solv">dung môi nguy hiểm</span> thì cả hai phải <b>nhảy qua</b>.',
        '<b>Khu C</b> — PP lấy <b>Vật phẩm A</b> ở phòng sàn nóng; LDPE uốn mình chui ống lấy <b>Vật phẩm B</b>, né giọt dung dịch rơi.',
        '<b>Khu D — Nhà máy thoát hiểm</b>: LDPE chui đường ống tới <b>chốt</b> → cầu hạ qua bể dung môi. PP qua cầu, vượt <b>hành lang nóng</b>, nhảy qua các <b>khối cầu dung dịch</b> và bật <b>công tắc</b>.',
        '<b>Khu E</b> — cửa thoát hiểm mở, cả hai cùng vào EXIT.',
      ],
      science: [
        'Khả năng chịu nhiệt của PP phụ thuộc điều kiện sử dụng; trong game nó được đơn giản thành “thanh nhiệt”.',
        'LDPE mềm dẻo, dễ uốn — nhưng không có nghĩa là uốn qua được mọi khe.',
        'Tính tương thích của nhựa với hoá chất phụ thuộc loại hoá chất và điều kiện tiếp xúc. Bốn bể trong game là chướng ngại <b>giả lập</b>, không phải hướng dẫn thực nghiệm.',
      ],
      winText: 'LDPE mở chốt bằng sự mềm dẻo, PP vượt hành lang nóng nhờ chịu nhiệt — phối hợp mới thoát được nhà máy.',
    },
    {
      id: 'pvc-ps',
      title: 'PVC & PS',
      subtitle: 'Map 3 — Cây cầu thoát hiểm',
      build: (T) => PE.buildLevelPVCPS(T),
      cards: [
        {
          kind: 'PVC', keys: KEYS_P1, bullets: [
            '<b>Cách điện</b>: đi được trên <span class="elec">sàn điện giả lập</span>, bật công tắc.',
            'Lội qua được bể <span class="acid">axit</span>; phải nhảy qua bể <span class="base">bazơ</span>.',
            'Nặng hơn: bè xốp không đỡ được — rơi xuống <span class="water">nước sâu</span> là hỏng.',
          ],
        },
        {
          kind: 'PS', keys: KEYS_P2, bullets: [
            '<b>Xốp EPS nhẹ</b>: đứng trên <b>bè xốp nổi</b>, giữ hướng để đẩy bè trôi qua hồ.',
            'Lội qua được bể <span class="base">bazơ</span>; phải nhảy qua bể <span class="acid">axit</span>.',
            'Chạm sàn điện là hỏng.',
          ],
        },
      ],
      goals: [
        '<b>Khu B</b> — 4 bể giả lập: <span class="acid">axit</span> (PVC lội, PS nhảy), <span class="base">bazơ</span> (PS lội, PVC nhảy), <span class="oxid">oxy hoá</span> và <span class="solv">dung môi</span> (cả hai nhảy).',
        '<b>Khu C</b> — PVC vượt <b>phòng điều khiển điện</b> lấy <b>Vật phẩm A</b>; PS đi bè qua <b>hồ xốp nổi</b> lấy <b>Vật phẩm B</b>.',
        '<b>Khu D — Cây cầu thoát hiểm</b>: PS đi bè qua hồ, gạt <b>cần gạt</b> trên đảo để mở cửa chắn cho PVC. PVC vượt hành lang điện và bật <b>công tắc</b> → cầu thoát hiểm hạ xuống.',
        '<b>Khu E</b> — cả hai qua cầu vào EXIT.',
      ],
      science: [
        'PVC được dùng làm ống nhựa và vỏ cách điện dây cáp — nhưng PVC cách điện <b>không</b> có nghĩa là an toàn khi tiếp xúc điện thật.',
        'Khả năng nổi gắn với dạng xốp EPS (polystyrene nở), không phải mọi sản phẩm polystyrene.',
        'Khả năng kháng hoá chất thực tế phụ thuộc loại vật liệu, nồng độ, nhiệt độ và thời gian tiếp xúc. Các bể trong game là luật giả lập.',
      ],
      winText: 'PS mở đường qua hồ bằng bè xốp, PVC cấp điện cho cây cầu nhờ cách điện — bạn đã hoàn thành cả ba nhà máy!',
    },
  ];

  PE.MAPS = MAPS;
  PE.CHAR_UI = CHAR_UI;
  if (typeof module !== 'undefined' && module.exports) module.exports = { MAPS, CHAR_UI };
})(typeof window !== 'undefined' ? window : globalThis);
