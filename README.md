# The Polyeths

Game đi cảnh 2D, giải đố, **hợp tác 2 người chơi trên cùng một bàn phím**, chạy ngay trên trình duyệt.
Gồm **3 map chơi theo thứ tự**, mỗi map dựng theo một tài liệu concept và có một cặp nhân vật nhựa riêng:

| Map | Nhân vật (P1 / P2) | Tài liệu concept |
|---|---|---|
| 1 — Nhà máy thử nghiệm vật liệu | PET (#1) / HDPE (#2) | `Concept_Game_PET_HDPE.docx` |
| 2 — Nhà máy thoát hiểm | PP (#5) / LDPE (#4) | `Concept_Game_PP_LDPE.docx` |
| 3 — Cây cầu thoát hiểm | PVC (#3) / PS (#6) | `Concept_Game_PVC_PS.docx` |

Mỗi map là một bản đồ liên tục (Khu A → E) với lối chơi giống nhau: vượt hành lang hoá chất, mỗi nhân vật vào
một phòng riêng lấy vật phẩm, rồi phối hợp ở thử thách cuối. Thắng map trước thì map sau được mở khoá.

Thắng Map 3 thì mở **Màn 2 — Chakra Quiz Battle** (`Concept_Game_Man_2_Chakra_Quiz_Battle.docx`): thử thách kiến thức
về phân loại nhựa RIC 1–7 với bộ 40 câu hỏi (`40_cau_hoi_trac_nghiem_nhua_RIC_man_2.docx`) và câu hỏi Final Round.

- **Stack:** HTML + CSS + JavaScript thuần (Canvas 2D). Không framework, không bước build, không cần cài thư viện.
- **Đồ hoạ & âm thanh:** vẽ bằng code và tổng hợp bằng WebAudio, không dùng file ảnh hay âm thanh ngoài.
- **Test:** dùng trình chạy test có sẵn của Node (`node --test`). Hiện có 91 test, gồm bài cho bot chơi hết cả 3 map.

---

## 1. Chạy game

**Cách 1 (nhanh nhất):** mở file `index.html` bằng Chrome, Edge hoặc Firefox (nhấp đúp là được).

**Cách 2 (qua máy chủ cục bộ, cần Node ≥ 18):**

```powershell
npm start
```

Sau đó mở <http://localhost:8080>. Máy chủ nằm ở `tools/serve.js`, không phụ thuộc gói nào.

Bấm **Enter** hoặc nút **Bắt đầu** để vào game. Ở menu, bấm `1` `2` `3` (hoặc nhấp nút) để chọn map đã mở khoá,
`4` để chọn Màn 2 (Chakra Quiz).

**Mở khoá:** thắng map 1 thì mở map 2, thắng map 2 thì mở map 3, thắng map 3 thì mở Màn 2 (lưu trong `localStorage` của trình duyệt).
Muốn thử ngay mọi map, mở `index.html?unlock` (hoặc <http://localhost:8080/?unlock>).

## 2. Điều khiển

| | P1 (PET / PP / PVC) | P2 (HDPE / LDPE / PS) |
|---|---|---|
| Di chuyển | `A` / `D` | `←` / `→` |
| Nhảy (giữ lâu để nhảy cao hơn) | `W` hoặc `Space` | `↑` |
| Thả xuống qua sàn lưới | `S` | `↓` |
| Uốn mình chui ống (chỉ LDPE, giữ khi đứng trên sàn) | | `↓` |

| Phím chung | Tác dụng |
|---|---|
| `Enter` | Bắt đầu / sang map tiếp theo sau khi thắng |
| `1` `2` `3` | Chọn map (ở menu) |
| `P` hoặc `Esc` | Tạm dừng / tiếp tục (`Esc` ở màn thắng: về menu chọn map) |
| `H` | Mở bảng hướng dẫn (tạm dừng game) |
| `R` | Chơi lại từ đầu |
| `M` | Bật / tắt âm thanh |

### Trên điện thoại / máy tính bảng

- Chơi ở **màn hình ngang**: nếu cầm dọc, game hiện lời nhắc xoay ngang. Khi bấm *Bắt đầu*, trình duyệt hỗ trợ (Android Chrome…) sẽ vào toàn màn hình và khoá hướng ngang.
- Mỗi người một **joystick**: **P1 nửa trái**, **P2 nửa phải** màn hình. Chạm vào đâu trong vùng của mình thì joystick đặt ngay ở đó. Kéo trái/phải để chạy, **gạt lên để nhảy** (luôn nhảy cao nhất, gạt chéo để vừa chạy vừa nhảy), kéo xuống để xuống / chui ống.
- Thanh nút trên cùng: ⏸ tạm dừng · 🔊 âm thanh · ⛶ toàn màn hình. Game tự tạm dừng khi chuyển sang ứng dụng khác.
- Màn 2: chạm đáp án ở nửa của mình; Final Round chạm ô **P1** / **P2** trong đáp án muốn chọn.

Muốn đổi phím thì sửa `CONTROLS` trong `js/config.js` (dùng mã `KeyboardEvent.code`, ví dụ `KeyJ`, `Numpad0`).

## 3. Cách chơi

### Map 1 — PET & HDPE

#### Hai nhân vật

| | PET (#1) | HDPE (#2) |
|---|---|---|
| Đặc tính | Trong suốt: ánh sáng truyền qua | Dai, chịu va đập; đục |
| Tia sáng | Đi xuyên qua, tín hiệu không bị gián đoạn | **Bị chặn lại** (che mất tia) |
| Bể NaOH (xanh lục) | **Phải nhảy qua**, chạm vào là hỏng | **Chạy qua được**, nhưng không được dừng (quá 0,3 s) và tổng thời gian trong bể tối đa 1,6 s |
| Bể chất thải oxy hoá giả lập (tím) | Phải nhảy qua | Phải nhảy qua |
| Máy dập / máy ép | Bị dập là hỏng | **Chặn được**: máy tì lên đầu và dừng lại |
| Nhảy | Cao và xa hơn | Thấp hơn: không nhảy qua được bể NaOH 6 ô |

#### Bản đồ

1. **Khu A — Cổng vào:** làm quen với di chuyển, nhảy và sàn lưới.
2. **Khu B — Hành lang hoá chất:** gồm bể NaOH 5 ô, bể oxy hoá 3 ô, bể NaOH 6 ô và bể oxy hoá 4 ô.
3. **Khu C — Trung tâm thử nghiệm:** hành lang trung tâm ở dưới, hai phòng nằm cạnh nhau ở trên, lên bằng các sàn lưới.
   - **Phòng A (bên trái):** có ba rèm tia sáng. PET đi qua để lấy **Vật phẩm A** (thấu kính quang học).
   - **Phòng B (bên phải):** có dãy 5 máy dập đặt sát nhau và lệch pha. HDPE đi qua để lấy **Vật phẩm B** (khớp nối chịu lực).
   - Vật phẩm chỉ đúng chủ mới nhặt được. Có đủ A và B thì cửa sang Khu D mở; hai đèn khoá trên cửa cho biết đã có vật phẩm nào.
4. **Khu D — Phòng phối hợp cuối:**
   1. PET leo vào hốc trên cao, có rèm tia sáng chặn HDPE, rồi đứng lên **tấm cảm biến**.
   2. Tín hiệu bật **cầu ánh sáng** bắc qua hố oxy hoá rộng 9 ô, nhưng đồng thời **máy ép** bắt đầu hạ xuống chặn lối.
   3. HDPE chạy qua cầu và **đứng dưới máy ép** để chặn nó.
   4. Giữ đồng thời cả hai điều kiện trong 3 giây để thanh đồng bộ đầy.
   5. Thanh đầy thì cửa thoát mở, cầu được khoá cố định và máy ép nâng lên.
   - Nếu PET rời tấm cảm biến, cầu tắt ngay; ai đang đứng trên cầu sẽ rơi xuống. Nếu máy ép đã đóng kín, PET rời tấm để máy nâng lên rồi thử lại.
5. **Khu E — Cửa thoát:** cả hai cùng vào vùng EXIT là hoàn thành màn.

### Map 2 — PP & LDPE (Nhà máy thoát hiểm)

| | PP (#5) | LDPE (#4) |
|---|---|---|
| Đặc tính | Chịu nhiệt tương đối tốt | Mềm dẻo, dễ uốn |
| Sàn nóng (đỏ cam) | Đi được, nhưng **thanh nhiệt** đầy dần (tối đa `HEAT.max` giây); chỉ hạ nhiệt khi đứng trên sàn mát | Chạm là hỏng |
| Ống thấp (cao 1 ô) | Quá cao, không vào được | Giữ `↓` để **uốn mình** bò qua (chậm hơn); trong ống không đứng dậy được |
| Bể axit loãng (vàng), bể kiềm (xanh dương) | Lội qua (không được dừng) | Lội qua (không được dừng) |
| Bể oxy hoá (tím), bể dung môi (cam) | Phải nhảy qua | Phải nhảy qua |
| Khối cầu dung dịch (xanh vàng, rơi hoặc lăn) | Chạm là hỏng | Chạm là hỏng |

1. **Khu B:** axit 7 ô, oxy hoá 3 ô, kiềm 7 ô, dung môi 4 ô.
2. **Khu C:** PP qua **phòng sàn nóng** (có hai thùng để đứng) lấy Vật phẩm A; LDPE uốn mình chui **đường ống**,
   canh giọt dung dịch rơi qua lỗ, lấy Vật phẩm B.
3. **Khu D — Nhà máy thoát hiểm:** LDPE leo lên, chui ống (né giọt rơi) tới **chốt** → cầu hạ qua bể dung môi rộng 9 ô.
   PP qua cầu, vượt **hành lang nóng**, nhảy qua các **khối cầu lăn** và bật **công tắc** → cửa thoát mở.
   LDPE chui tiếp ống thứ hai tới cửa thoát.
4. **Khu E:** cả hai vào EXIT.

### Map 3 — PVC & PS (Cây cầu thoát hiểm)

| | PVC (#3) | PS (#6) |
|---|---|---|
| Đặc tính | Cách điện (ống, vỏ dây cáp) | Xốp EPS nhẹ, nổi |
| Sàn điện giả lập (vạch vàng, tia lửa) | Đi được, bật được công tắc | Chạm là hỏng |
| Bể nước sâu | Rơi xuống là hỏng; **bè xốp không đỡ được PVC** | Đứng trên **bè xốp EPS**, giữ hướng để đẩy bè trôi |
| Bể axit (vàng) | Lội qua | Phải nhảy qua |
| Bể bazơ (xanh dương) | Phải nhảy qua | Lội qua (hoặc nhảy) |
| Bể oxy hoá, bể dung môi | Phải nhảy qua | Phải nhảy qua |

1. **Khu B:** axit 5 ô (PVC không nhảy tới nên phải lội), oxy hoá 3 ô, bazơ 4 ô, dung môi 4 ô.
2. **Khu C:** PVC vượt **phòng điều khiển điện** lấy Vật phẩm A; PS đi bè qua **hồ xốp nổi** lấy Vật phẩm B rồi đi bè về.
3. **Khu D — Cây cầu thoát hiểm:** tầng trên là hành lang điện (PVC), tầng dưới là hồ nước sâu 3 kênh (PS đi 3 bè).
   PS gạt **cần gạt** trên đảo 1 → **cửa chắn** trên hành lang điện mở. PVC đi tiếp tới **công tắc** → **cầu thoát hiểm**
   hạ qua kênh cuối. Nếu PS hỏng, các bè trôi về chỗ cũ để chơi lại đoạn hồ.
4. **Khu E:** cả hai qua cầu vào EXIT.

### Màn 2 — Chakra Quiz Battle

Thắng Map 3 → màn hình đen, chữ **ROUND 2** hiện giữa màn → giao diện câu hỏi. Màn hình chia đôi: P1 (đội PET · PVC · PP)
bên trái, P2 (đội HDPE · LDPE · PS) bên phải; mỗi bên một câu hỏi ngẫu nhiên riêng, 4 phương án và thanh Chakra.

| | P1 | P2 |
|---|---|---|
| Chọn A / B / C / D | `1` `2` `3` `4` | `7` `8` `9` `0` |

**Round 2** (không giới hạn thời gian, trả lời đồng thời):

| Hành động | Chakra |
|---|---|
| Bắt đầu | 20 |
| Trả lời đúng | +10 |
| Trả lời sai | −20 |
| Chakra của bất kỳ ai xuống dưới 0 | Cả hai thua → **GAME OVER** |
| Cả hai đạt ít nhất 100 | Mở **Final Round** |

- Sau mỗi câu hiện kết quả và lời giải thích, tự sang câu mới sau `QUIZ.feedbackTime` giây (hoặc bấm phím của mình để sang luôn).
- Câu hỏi không lặp lại trong một lượt chơi (dùng hết 40 câu thì mới xáo lại). Ai đạt 100 thì dừng nhận câu, chờ đồng đội.

**Final Round — The Ultimate Challenge:** màn đen hiện *FINAL ROUND / THE ULTIMATE CHALLENGE*, hai đội tiến vào giữa sân.
Cả hai cùng giải một câu khó về HDPE/LDPE trong **2 phút**. Mỗi người chọn bằng phím của mình; chỉ khi **hai người chọn
cùng một đáp án** thì mới chốt (chọn khác nhau thì được báo và chọn lại). Đúng → **VICTORY** (phá đảo game);
sai hoặc hết giờ → **GAME OVER**. Kết thúc thì bấm `Enter` để về menu.

`Esc`/`P` tạm dừng, `R` chơi lại Màn 2, `M` bật/tắt âm thanh. Đổi phím, điểm Chakra, thời gian Final Round, nhân vật
mỗi đội: sửa `QUIZ` trong `js/config.js`. Câu hỏi nằm ở `js/quiz_data.js`.

### Chung cho mọi map

**Hồi sinh:** khi hỏng, nhân vật hồi sinh ở đèn checkpoint gần nhất mà nó đã đi qua (đèn chuyển xanh). Số lần hỏng
hiện trên HUD.
**Dây nối:** hai nhân vật không được cách nhau quá `LEASH` px (mặc định 1400), và camera tự thu nhỏ để thấy cả hai.
**Biển `!`:** đứng cạnh biển thì gợi ý hiện ở cuối màn hình.

## 4. Cấu trúc mã nguồn

```
index.html          Trang game, HUD, menu hướng dẫn, màn chiến thắng
css/style.css       Giao diện HUD / menu
js/config.js        ★ Mọi thông số: 6 nhân vật (tốc độ, nhảy, luật bể), giới hạn lội bể, sàn nóng, bè, máy dập, phím...
js/level.js         ★ Map 1 (PET–HDPE): dựng bằng hàm rect()/pool(), cộng với danh sách thực thể
js/level_pp_ldpe.js ★ Map 2 (PP–LDPE)
js/level_pvc_ps.js  ★ Map 3 (PVC–PS)
js/maps.js          Danh sách map theo thứ tự + nội dung bảng hướng dẫn của từng map
js/engine.js        Logic thuần dùng chung cho mọi map (vật lý, va chạm, luật chơi), không dùng DOM nên test được bằng Node
js/render.js        Vẽ Canvas: nhân vật, máy móc, chất lỏng, camera
js/audio.js         Hiệu ứng âm thanh WebAudio
js/quiz_data.js     ★ Màn 2: 40 câu hỏi RIC 1–7 + câu Final Round
js/quiz.js          Màn 2: logic thuần (Chakra, phát câu không lặp, Final Round), test được bằng Node
js/quiz_render.js   Màn 2: vẽ sân khấu canvas (6 nhân vật, hào quang Chakra, hiệu ứng đúng/sai, pháo giấy)
js/quiz_ui.js       Màn 2: giao diện DOM chia đôi màn hình, chuyển cảnh màn đen, điều phối các pha
js/main.js          Bàn phím, vòng lặp bước cố định 60 Hz, HUD, menu
tools/serve.js      Máy chủ tĩnh cho `npm start`
tests/              Test (node:test)
```

Các script nạp theo thứ tự `config → level* → maps → engine → render → audio → quiz* → main` và dùng chung biến toàn cục `PE`.

**Thêm một map mới:** tạo `js/level_xxx.js` (khai báo `characters`, lưới ô và các thực thể như `triggers`, `doors`,
`bridges`, `orbs`, `floats`, `exitRequires`), thêm nhân vật vào `CHARACTERS` trong `config.js` nếu cần, rồi thêm
một mục vào `PE.MAPS` trong `js/maps.js` và một thẻ `<script>` trong `index.html`.
Nhờ vậy chỉ cần mở file là chạy, không cần bundler.

## 5. Điều chỉnh game

| Muốn… | Sửa ở đâu |
|---|---|
| PET/HDPE chạy nhanh hơn, nhảy cao hơn | `CHARACTERS.PET/HDPE.speed`, `.jump` trong `js/config.js` |
| Nới giới hạn lội bể (NaOH, axit, kiềm…) | `NAOH.maxExposure`, `NAOH.maxStill` |
| Nhân vật nào lội được bể nào | `CHARACTERS.<tên>.liquids` (ví dụ `{ A: 'run' }`) |
| PP chịu sàn nóng lâu hơn | `HEAT.max`, `HEAT.recover` |
| Bè xốp trôi nhanh hơn / LDPE bò nhanh hơn | `RAFT.speed`, `CROUCH_SPEED` |
| Máy dập nhanh hoặc chậm hơn | `STAMPER` (thời gian hạ, chờ, nâng) |
| Máy ép hạ chậm hơn (dễ hơn) | `PRESS.closeSpeed` |
| Thời gian giữ đồng bộ ở phòng cuối | `SYNC_TIME` |
| Cho hai người đi xa nhau hơn | `LEASH`, `MIN_ZOOM` |
| Dời, nới rộng bể hoặc phòng | `pool(cột, độ rộng, ký hiệu)`, `rect(...)` trong `js/level*.js` |
| Đổi lời gợi ý | `signs` trong `js/level.js` |
| Đổi màu | `COLORS` trong `js/render.js` |

Sau khi sửa, tải lại trang là thấy thay đổi. Nên chạy `npm test` để chắc màn chơi vẫn qua được, vì bài test chơi
trọn màn sẽ báo lỗi nếu, chẳng hạn, một bể bị nới rộng quá sức nhảy.

Gỡ lỗi trong console của trình duyệt: `__polyeths.state` là toàn bộ trạng thái game, còn
`__polyeths.step(60, {p1:{right:true}})` chạy ngay 60 bước mô phỏng.

## 6. Kiểm thử

```powershell
npm test
```

| File | Nội dung chính |
|---|---|
| `tests/level.test.js` | Bản đồ hợp lệ: kín tường; các khu A–E liền nhau; điểm xuất phát và checkpoint nằm trên sàn; vật phẩm đúng phòng; hố phòng cuối không ai nhảy qua được |
| `tests/physics.test.js` | Trọng lực, tường, tốc độ; PET nhảy cao hơn HDPE; nhảy ngắn khi thả phím; không nhảy hai lần; nhảy ngay khi vừa rời mép (coyote) và bấm nhảy sớm vẫn tính (jump buffer); sàn lưới (nhảy xuyên, thả xuống); dây nối |
| `tests/hazards.test.js` | PET chạm NaOH thì hỏng nhưng nhảy qua được; HDPE chạy qua an toàn, hỏng nếu dừng lại hoặc ở trong bể quá lâu, không nhảy qua được bể 6 ô; bể oxy hoá nguy hiểm cho cả hai; hồi sinh tại checkpoint |
| `tests/rooms.test.js` | PET đi xuyên tia sáng còn HDPE bị chặn (kể cả khi nhảy); vật phẩm chỉ đúng chủ nhặt được; HDPE chặn máy dập; PET không qua được dãy máy dập ở **mọi thời điểm xuất phát** và trong **300 lần đi/dừng ngẫu nhiên**; cửa cần đủ A và B |
| `tests/finale.test.js` | Chỉ PET bật được tấm cảm biến; cầu bật/tắt và rơi khi cầu tắt; máy ép tự đóng; HDPE chặn máy ép; thanh đồng bộ đầy hoặc tụt; cửa thoát mở; điều kiện thắng; không ai qua hố một mình |
| `tests/render.test.js` | Vẽ mọi khu bằng canvas giả không lỗi; camera thu nhỏ và không lộ ra ngoài biên |
| `tests/playthrough.test.js` | **Hai bot chỉ dùng phím ảo, chơi trọn map 1 từ Khu A tới Khu E mà không hỏng lần nào** |
| `tests/maps.test.js` | Map 2 & 3: bản đồ hợp lệ, đủ 4 bể; lội axit/kiềm theo đúng nhân vật; sàn nóng (LDPE hỏng, PP có giới hạn rồi hạ nhiệt); chỉ LDPE uốn mình chui ống, không đứng dậy trong ống; giọt/khối cầu dung dịch; chốt, công tắc, cửa chắn, cầu chỉ đúng nhân vật kích hoạt; sàn điện; bè xốp (PS đẩy được, PVC chìm, bè trôi về khi PS hỏng); các hố/kênh quá rộng để nhảy; render không lỗi |
| `tests/playthrough_maps.test.js` | **Bot chơi trọn map 2 và map 3 không hỏng lần nào** |
| `tests/quiz.test.js` | Màn 2: 40 câu hợp lệ và khớp bảng đáp án; đúng +10 / sai −20; dưới 0 thì cả hai thua; đạt 100 thì dừng chờ; không lặp câu; Final Round phải thống nhất đáp án, đúng thắng, sai/hết giờ thua; vẽ canvas không lỗi |

## 7. Lưu ý khoa học

- PET thường trong suốt hơn HDPE, nhưng mức truyền sáng còn phụ thuộc cấu tạo, độ dày và loại vật liệu.
- HDPE thường dai và chịu va đập tốt, nhưng không có nghĩa là chịu được mọi lực hay mọi điều kiện.
- Tính kháng hoá chất không chỉ phụ thuộc tên polymer mà còn vào nồng độ, nhiệt độ, thời gian tiếp xúc và phụ gia.
- Các luật như "PET phải nhảy qua NaOH" hay "HDPE phải chạy nhanh" là cơ chế game đã đơn giản hoá, **không phải
  hướng dẫn thí nghiệm**. Bể oxy hoá là yếu tố giả lập, không đại diện cho hoá chất thật nào.
- **Không** thử nghiệm với NaOH hay chất oxy hoá thật để kiểm chứng game.
- Khả năng chịu nhiệt của PP phụ thuộc điều kiện sử dụng; LDPE mềm dẻo không có nghĩa là uốn qua được mọi khe.
- PVC cách điện trong game **không** có nghĩa là an toàn khi tiếp xúc điện thật. Khả năng nổi gắn với dạng xốp EPS,
  không phải mọi sản phẩm polystyrene.
- Bốn bể axit, kiềm/bazơ, chất thải oxy hoá và dung môi ở map 2–3 đều là chướng ngại **giả lập**, không phải
  khẳng định về khả năng kháng hoá chất ngoài đời thực.
