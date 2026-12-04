/*
 * The Polyeths — KHỞI ĐỘNG TRÌNH DUYỆT: bàn phím, vòng lặp, HUD, menu
 */
(function () {
  'use strict';
  const PE = window.PE;
  const CFG = PE.CONFIG;
  const { Engine, Render, Audio } = PE;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    hud: $('hud'), zone: $('hud-zone'), time: $('hud-time'), d1: $('hud-d1'), d2: $('hud-d2'),
    t1: $('hud-t1'), t2: $('hud-t2'),
    objectives: $('hud-objectives'), messages: $('hud-messages'), sign: $('hud-sign'),
    menu: $('menu'), menuSubtitle: $('menu-subtitle'), mapSelect: $('map-select'), help: $('help-content'),
    win: $('win'), winStats: $('win-stats'), winTitle: $('win-title'), winSubtitle: $('win-subtitle'), winText: $('win-text'),
    btnStart: $('btn-start'), btnResume: $('btn-resume'), btnRestart: $('btn-restart'), btnAgain: $('btn-again'),
    btnNext: $('btn-next'), btnMenu: $('btn-menu'),
  };
  const MAPS = PE.MAPS;

  // ---------------------------------------------------------------- map progression
  // Thắng map i thì mở khoá map i+1. Thêm ?unlock vào URL để mở hết (thử nghiệm).
  const STORE_KEY = 'polyeths.unlocked';
  function loadUnlocked() {
    if (/[?&]unlock\b/.test(location.search)) return MAPS.length - 1;
    try { return Math.max(0, Math.min(MAPS.length - 1, parseInt(localStorage.getItem(STORE_KEY), 10) || 0)); }
    catch (e) { return 0; }
  }
  let unlocked = loadUnlocked();
  let mapIndex = unlocked;
  function saveUnlocked(i) {
    if (i <= unlocked) return;
    unlocked = Math.min(MAPS.length - 1, i);
    try { localStorage.setItem(STORE_KEY, String(unlocked)); } catch (e) { /* bỏ qua */ }
  }

  // Màn 2 (Chakra Quiz) nằm sau Map 3: mở khoá khi thắng Map 3. Trong menu nó là mục cuối (chỉ số QUIZ).
  const QUIZ = MAPS.length;
  const QUIZ_KEY = 'polyeths.quiz';
  let quizUnlocked = /[?&]unlock\b/.test(location.search);
  try { quizUnlocked = quizUnlocked || localStorage.getItem(QUIZ_KEY) === '1'; } catch (e) { /* bỏ qua */ }
  function unlockQuiz() {
    quizUnlocked = true;
    try { localStorage.setItem(QUIZ_KEY, '1'); } catch (e) { /* bỏ qua */ }
  }
  const isQuiz = () => mapIndex === QUIZ;

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const touchNote = (html) => (document.body.classList.contains('touch') ? `<div class="card touch-note">${html}</div>` : '');

  function helpHTML(m) {
    const cards = m.cards.map((c, i) => {
      const cu = PE.CHAR_UI[c.kind];
      return `<div class="card char" style="--c:${cu.color}"><h3>P${i + 1} — ${c.kind} ${cu.symbol}</h3>` +
        `<p class="keys">${c.keys}</p><ul>${c.bullets.map((b) => `<li>${b}</li>`).join('')}</ul></div>`;
    }).join('');
    return touchNote('<b>Điều khiển cảm ứng:</b> P1 nửa trái, P2 nửa phải màn hình. Chạm và kéo <b>joystick</b>: trái/phải để chạy, <b>gạt lên để nhảy</b> (luôn nhảy cao nhất), kéo xuống để xuống. Nút ⏸ ở trên cùng để tạm dừng.') +
      `<div class="cols">${cards}</div>` +
      `<div class="card"><h3>Mục tiêu</h3><ol>${m.goals.map((g) => `<li>${g}</li>`).join('')}</ol>` +
      `<p class="small">Hỏng thì hồi sinh ở đèn checkpoint gần nhất (đèn xanh). Hai nhân vật không thể tách nhau quá xa. ` +
      `Đứng cạnh biển <b>!</b> để đọc gợi ý.</p></div>` +
      `<details class="card"><summary>Lưu ý khoa học</summary><ul class="small">` +
      `${m.science.map((x) => `<li>${x}</li>`).join('')}</ul></details>`;
  }

  function quizHelpHTML() {
    const Q = CFG.QUIZ;
    const kb = (slot) => Q.keys[slot].map((k, i) => `<kbd>${k.replace(/^Digit/, '')}</kbd> ${'ABCD'[i]}`).join(' · ');
    const card = (slot, i) => `<div class="card char" style="--c:${i ? '#ffb27a' : '#7fd6ff'}"><h3>P${i + 1} — ` +
      `${Q.teams[slot].map((k) => `${k} ${PE.CHAR_UI[k].symbol}`).join(' · ')}</h3><p class="keys">${kb(slot)}</p></div>`;
    return touchNote('<b>Cảm ứng:</b> P1 chạm đáp án ở nửa trái, P2 ở nửa phải. Final Round: mỗi người chạm ô <b>P1</b> / <b>P2</b> của mình trong đáp án muốn chọn.') +
      `<div class="cols">${card('p1', 0)}${card('p2', 1)}</div>` +
      `<div class="card"><h3>Round 2 — tích luỹ Chakra</h3><ul>` +
      `<li>Màn hình chia đôi, mỗi người một câu hỏi ngẫu nhiên riêng (bộ 40 câu về nhựa RIC 1–7, không lặp lại). Trả lời đồng thời, <b>không giới hạn thời gian</b>.</li>` +
      `<li>Mỗi người bắt đầu với <b>${Q.start}</b> Chakra · đúng <b class="naoh">+${Q.correct}</b> · sai <b style="color:#ff6b6b">${Q.wrong}</b>.</li>` +
      `<li>Chakra của <b>bất kỳ ai</b> xuống dưới 0 → <b>cả hai cùng thua</b> (GAME OVER).</li>` +
      `<li>Ai đạt <b>${Q.target}</b> thì dừng nhận câu, chờ đồng đội. Cả hai đạt ${Q.target} → mở <b>Final Round</b>.</li></ul></div>` +
      `<div class="card"><h3>Final Round — The Ultimate Challenge</h3><ul>` +
      `<li>Cả hai cùng giải <b>một câu hỏi cực khó</b> về bản chất polymer trong <b>${Math.round(Q.finalTime / 60)} phút</b>.</li>` +
      `<li>Phải chọn <b>cùng một đáp án</b> thì mới chốt — hãy bàn bạc! Đúng → <b>VICTORY</b>; sai hoặc hết giờ → GAME OVER.</li></ul></div>` +
      `<details class="card"><summary>Lưu ý khoa học</summary><ul class="small">` +
      `<li>Các khoảng nhiệt độ và khối lượng riêng trong câu hỏi là giá trị điển hình tham khảo, có thể thay đổi theo cấp nhựa và điều kiện đo.</li>` +
      `<li>Mã RIC không tự nó chứng nhận an toàn thực phẩm hoặc bảo đảm sản phẩm được tái chế tại địa phương.</li></ul></details>`;
  }

  function renderMenu() {
    if (isQuiz()) {
      ui.menuSubtitle.textContent = 'Màn 2 — Chakra Quiz Battle: thử thách kiến thức nhựa RIC 1–7';
    } else {
      ui.menuSubtitle.textContent = `${MAPS[mapIndex].subtitle} — game đi cảnh giải đố hợp tác 2 người`;
    }
    ui.mapSelect.innerHTML = MAPS.map((mm, i) => {
      const locked = i > unlocked;
      return `<button data-map="${i}" class="${i === mapIndex ? 'active' : ''}" ${locked ? 'disabled' : ''}>` +
        `${locked ? '🔒 ' : ''}${i + 1} · ${esc(mm.title)}<small>${locked ? 'Thắng map trước để mở' : esc(mm.subtitle.replace(/^Map \d+ — /, ''))}</small></button>`;
    }).join('') +
      `<button data-map="${QUIZ}" class="quiz-btn ${isQuiz() ? 'active' : ''}" ${quizUnlocked ? '' : 'disabled'}>` +
      `${quizUnlocked ? '' : '🔒 '}${QUIZ + 1} · Màn 2: Chakra Quiz<small>${quizUnlocked ? 'Thử thách kiến thức' : 'Thắng Map 3 để mở'}</small></button>`;
    ui.help.innerHTML = isQuiz() ? quizHelpHTML() : helpHTML(MAPS[mapIndex]);
  }

  function selectMap(i) {
    if (mode !== 'menu') return;
    if (i === QUIZ) {
      if (!quizUnlocked) return;
      mapIndex = QUIZ;
      quizCtl.reset();
      renderMenu();
      return;
    }
    if (i < 0 || i >= MAPS.length || i > unlocked) return;
    mapIndex = i;
    newGame();
    renderMenu();
  }
  ui.mapSelect.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-map]');
    if (b) selectMap(+b.dataset.map);
  });

  // ---------------------------------------------------------------- input
  const down = new Set();
  const ALL_GAME_KEYS = new Set();
  for (const slot of ['p1', 'p2'])
    for (const k of Object.keys(CFG.CONTROLS[slot])) CFG.CONTROLS[slot][k].forEach((c) => ALL_GAME_KEYS.add(c));

  function readInput(slot) {
    const map = CFG.CONTROLS[slot];
    const any = (codes) => codes.some((c) => down.has(c));
    const t = (a) => touchDown.has(slot + ':' + a);
    return {
      left: any(map.left) || t('left'), right: any(map.right) || t('right'),
      jump: any(map.jump) || jumpLatch[slot] > 0, down: any(map.down) || t('down'),
    };
  }

  // ---------------------------------------------------------------- cảm ứng (điện thoại / máy tính bảng)
  // Mỗi người một joystick nổi: chạm vào đâu trong vùng của mình thì gốc joystick đặt ở đó.
  //   kéo trái/phải = di chuyển · kéo xuống = xuống · gạt lên = nhảy (luôn nhảy cao nhất).
  const touchDown = new Set();   // 'p1:left', 'p1:down', ...
  // Gạt lên: giữ lệnh nhảy tới đỉnh cú nhảy (game cắt bớt độ cao nếu thả nhảy sớm) → luôn nhảy cao nhất
  const jumpLatch = { p1: 0, p2: 0 }; // thời gian còn giữ (s)
  const JUMP_LATCH_MAX = 0.8;
  const touchUI = document.getElementById('touch');
  const touchBar = document.getElementById('touch-bar');
  let isTouch = false;
  const IN_APP = /PolyethsApp/.test(navigator.userAgent); // chạy trong ứng dụng Android (android/)
  const STICK = { move: 0.3, down: 0.55, jump: 0.5 }; // ngưỡng (tỉ lệ bán kính)
  const sticks = {};
  touchUI.querySelectorAll('.pad').forEach((pad) => {
    sticks[pad.dataset.slot] = {
      zone: pad.querySelector('.stick-zone'), el: pad.querySelector('.stick'), knob: pad.querySelector('.knob'),
      pid: null, cx: 0, cy: 0, r: 1, nx: 0, ny: 0,
    };
  });

  // Hướng từ độ lệch joystick (nx, ny trong [-1, 1], y dương là xuống)
  function stickDirs(nx, ny) {
    return {
      left: nx < -STICK.move, right: nx > STICK.move,
      down: ny > STICK.down && ny > Math.abs(nx),
      jump: -ny > STICK.jump && -ny > Math.abs(nx) * 0.58, // trong khoảng ±60° quanh hướng lên
    };
  }
  function refreshTouch() {
    touchDown.clear();
    for (const [slot, st] of Object.entries(sticks)) {
      const d = st.pid === null ? {} : stickDirs(st.nx, st.ny);
      for (const k in d) if (d[k] && k !== 'jump') touchDown.add(slot + ':' + k);
      if (d.jump && !st.up) jumpLatch[slot] = JUMP_LATCH_MAX; // vừa gạt lên → nhảy
      st.up = !!d.jump;
    }
  }
  // Gọi sau mỗi bước mô phỏng: nhả lệnh nhảy khi nhân vật đã qua đỉnh (hoặc không nhảy được)
  function tickJumpLatch(dt) {
    for (const slot of ['p1', 'p2']) {
      if (jumpLatch[slot] <= 0) continue;
      jumpLatch[slot] -= dt;
      const p = state.players.find((q) => q.slot === slot);
      if (!p || (JUMP_LATCH_MAX - jumpLatch[slot] > 0.15 && p.vy >= 0)) jumpLatch[slot] = 0;
    }
  }
  function resetStick(st) {
    st.pid = null; st.nx = st.ny = 0; st.up = false;
    st.el.classList.remove('active');
    st.el.style.left = st.el.style.right = st.el.style.top = st.el.style.bottom = '';
    st.knob.style.transform = '';
  }
  function clearTouch() {
    jumpLatch.p1 = jumpLatch.p2 = 0;
    Object.values(sticks).forEach(resetStick);
    refreshTouch();
  }
  function moveStick(st, x, y) {
    let dx = x - st.cx, dy = y - st.cy;
    const len = Math.hypot(dx, dy);
    if (len > st.r) { dx *= st.r / len; dy *= st.r / len; }
    st.nx = dx / st.r; st.ny = dy / st.r;
    st.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  touchUI.addEventListener('pointerdown', (e) => {
    const zone = e.target.closest('.stick-zone');
    if (!zone) return;
    e.preventDefault();
    Audio.unlock();
    const st = sticks[zone.parentNode.dataset.slot];
    if (st.pid !== null) return; // joystick này đã có ngón khác giữ
    try { zone.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
    // Đặt gốc joystick ngay dưới ngón tay
    const zr = zone.getBoundingClientRect();
    st.r = st.el.offsetWidth / 2;
    st.pid = e.pointerId; st.cx = e.clientX; st.cy = e.clientY;
    st.el.style.right = st.el.style.bottom = 'auto';
    st.el.style.left = `${e.clientX - zr.left - st.r}px`;
    st.el.style.top = `${e.clientY - zr.top - st.r}px`;
    st.el.classList.add('active');
    moveStick(st, e.clientX, e.clientY);
    refreshTouch();
  });
  window.addEventListener('pointermove', (e) => {
    for (const st of Object.values(sticks)) {
      if (st.pid === e.pointerId) { moveStick(st, e.clientX, e.clientY); refreshTouch(); }
    }
  });
  const liftFinger = (e) => {
    let changed = false;
    for (const st of Object.values(sticks)) if (st.pid === e.pointerId) { resetStick(st); changed = true; }
    if (changed) refreshTouch();
  };
  window.addEventListener('pointerup', liftFinger);
  window.addEventListener('pointercancel', liftFinger);
  touchUI.addEventListener('contextmenu', (e) => e.preventDefault());

  function enableTouch() {
    if (isTouch) return;
    isTouch = true;
    document.body.classList.add('touch');
    touchBar.classList.remove('hidden');
    const de = document.documentElement;
    // Ứng dụng Android (WebView) đã tự chạy toàn màn hình → ẩn nút ⛶
    touchBar.classList.toggle('no-fs', IN_APP || !(de.requestFullscreen || de.webkitRequestFullscreen));
    updateTouchUI();
    if (ui.help && mode === 'menu') renderMenu();
  }
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) setTimeout(enableTouch);
  window.addEventListener('touchstart', enableTouch, { passive: true, once: true });

  function updateTouchUI() {
    if (!isTouch) return;
    touchUI.classList.toggle('hidden', mode !== 'playing');
    touchBar.classList.toggle('ingame', mode === 'playing' || mode === 'quiz');
    $('btn-mute').textContent = Audio.muted ? '🔇' : '🔊';
  }

  // Điện thoại: vào toàn màn hình và khoá xoay ngang khi bắt đầu (trình duyệt hỗ trợ thì dùng, không thì thôi)
  function goFullscreen() {
    const de = document.documentElement;
    const req = de.requestFullscreen || de.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement) return lockLandscape();
    try {
      const r = req.call(de, { navigationUI: 'hide' });
      if (r && r.then) r.then(lockLandscape, () => {});
    } catch (err) { /* bỏ qua */ }
  }
  function lockLandscape() {
    try {
      const o = screen.orientation;
      if (o && o.lock) o.lock('landscape').catch(() => {});
    } catch (err) { /* bỏ qua */ }
  }

  // ---------------------------------------------------------------- game state
  let state = null;
  let camera = null;
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'won' | 'quiz'
  let pausedFrom = 'playing'; // tạm dừng từ đi cảnh hay từ quiz
  const quizCtl = PE.QuizUI.create({ onExit: () => toMenu() });
  let lastMsgKey = '';
  let lastObjKey = '';
  let lastSign = null;

  function newGame() {
    if (isQuiz()) return;
    state = Engine.createGame(MAPS[mapIndex].build(CFG.TILE), CFG);
    document.title = `The Polyeths — ${MAPS[mapIndex].title}`;
    const tag = (el, p) => {
      const cu = PE.CHAR_UI[p.kind];
      el.textContent = `${p.slot.toUpperCase()} ${p.kind}`;
      el.style.background = cu.color; el.style.color = cu.ink;
    };
    tag(ui.t1, state.players[0]);
    tag(ui.t2, state.players[1]);
    camera = Render.createCamera(CFG);
    lastMsgKey = lastObjKey = '';
    lastSign = null;
    window.__polyeths.state = state;
  }

  function setMode(m) {
    mode = m;
    ui.menu.classList.toggle('hidden', !(m === 'menu' || m === 'paused'));
    ui.win.classList.toggle('hidden', m !== 'won');
    ui.hud.classList.toggle('hidden', m === 'menu' || m === 'quiz' || (m === 'paused' && pausedFrom === 'quiz'));
    document.getElementById('quiz').classList.toggle('hidden', !(m === 'quiz' || (m === 'paused' && pausedFrom === 'quiz')) || quizCtl.busy);
    ui.btnStart.classList.toggle('hidden', m !== 'menu');
    ui.btnResume.classList.toggle('hidden', m !== 'paused');
    ui.btnRestart.classList.toggle('hidden', m !== 'paused');
    ui.mapSelect.classList.toggle('hidden', m !== 'menu');
    if (m === 'menu' || m === 'paused') renderMenu();
    down.clear();
    clearTouch();
    updateTouchUI();
  }

  function start() {
    Audio.unlock();
    if (isTouch && !IN_APP) goFullscreen();
    if (isQuiz()) { pausedFrom = 'quiz'; setMode('quiz'); quizCtl.start(); return; }
    pausedFrom = 'playing';
    newGame(); setMode('playing');
  }
  function nextMap() {
    if (mapIndex < MAPS.length - 1) mapIndex++;
    else mapIndex = QUIZ; // thắng Map 3 → Màn 2
    start();
  }
  function toMenu() {
    quizCtl.stop();
    if (isQuiz()) quizCtl.reset();
    newGame(); setMode('menu');
  }
  function togglePause() {
    if (mode === 'playing' || (mode === 'quiz' && !quizCtl.busy && !quizCtl.ended)) { pausedFrom = mode; setMode('paused'); }
    else if (mode === 'paused') setMode(pausedFrom);
  }

  // ---------------------------------------------------------------- keyboard
  window.addEventListener('keydown', (e) => {
    if (ALL_GAME_KEYS.has(e.code)) e.preventDefault();
    Audio.unlock();
    if (e.repeat) { if (mode === 'playing') down.add(e.code); return; }
    if (mode === 'quiz') {
      if (/^Digit\d$/.test(e.code)) e.preventDefault();
      if (quizCtl.handleKey(e.code)) return;
      if (quizCtl.ended && e.code === 'Escape') { toMenu(); return; }
    }
    switch (e.code) {
      case 'Enter':
      case 'NumpadEnter':
        if (mode === 'menu') start();
        else if (mode === 'won') nextMap();
        else if (mode === 'paused') togglePause();
        return;
      case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4':
      case 'Numpad1': case 'Numpad2': case 'Numpad3': case 'Numpad4':
        if (mode === 'menu') selectMap(+e.code.slice(-1) - 1);
        return;
      case 'Escape':
        if (mode === 'won') { toMenu(); return; }
        togglePause(); return;
      case 'KeyP':
        togglePause(); return;
      case 'KeyH':
        if (mode === 'playing' || mode === 'paused' || mode === 'quiz') togglePause();
        return;
      case 'KeyR':
        if (mode === 'quiz' && (quizCtl.busy || quizCtl.ended)) return;
        if (mode === 'playing' || mode === 'paused' || mode === 'won' || mode === 'quiz') start();
        return;
      case 'KeyM':
        Audio.toggleMute(); updateTouchUI(); return;
    }
    if (mode === 'playing') down.add(e.code);
  });
  window.addEventListener('keyup', (e) => { down.delete(e.code); });
  window.addEventListener('blur', () => { down.clear(); clearTouch(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (mode === 'playing' || mode === 'quiz')) togglePause();
  });

  $('btn-pause').addEventListener('click', () => { Audio.unlock(); togglePause(); });
  $('btn-mute').addEventListener('click', () => { Audio.unlock(); Audio.toggleMute(); updateTouchUI(); });
  $('btn-fs').addEventListener('click', () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else goFullscreen();
  });

  ui.btnStart.addEventListener('click', start);
  ui.btnAgain.addEventListener('click', start);
  ui.btnNext.addEventListener('click', nextMap);
  ui.btnMenu.addEventListener('click', toMenu);
  ui.btnRestart.addEventListener('click', start);
  ui.btnResume.addEventListener('click', togglePause);

  // ---------------------------------------------------------------- HUD
  const fmtTime = (t) => {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  function updateHUD() {
    const [pet, hdpe] = state.players;
    const mid = (pet.x + hdpe.x) / 2;
    ui.zone.textContent = Engine.currentZone(state, mid).name;
    ui.time.textContent = '⏱ ' + fmtTime(state.won ? state.wonTime : state.time);
    ui.d1.textContent = pet.deaths;
    ui.d2.textContent = hdpe.deaths;

    const objs = Engine.objectives(state);
    const objKey = objs.map((o) => +o.done).join('');
    if (objKey !== lastObjKey) {
      lastObjKey = objKey;
      ui.objectives.innerHTML = objs.map((o) => `<li class="${o.done ? 'done' : ''}">${esc(o.text)}</li>`).join('');
    }
    const msgKey = state.messages.map((m) => m.time + m.text).join('|');
    if (msgKey !== lastMsgKey) {
      lastMsgKey = msgKey;
      ui.messages.innerHTML = state.messages.slice(-4)
        .map((m) => `<div style="color:${m.color}">${esc(m.text)}</div>`).join('');
    }
    const sign = Engine.activeSign(state);
    if (sign !== lastSign) {
      lastSign = sign;
      ui.sign.classList.toggle('hidden', !sign);
      if (sign) ui.sign.textContent = sign.text;
    }
  }

  function showWin() {
    const [a, b] = state.players;
    const m = MAPS[mapIndex];
    const last = mapIndex === MAPS.length - 1;
    saveUnlocked(mapIndex + 1);
    if (last) unlockQuiz();
    ui.winTitle.textContent = last ? 'HOÀN THÀNH CẢ 3 MAP!' : `HOÀN THÀNH MAP ${mapIndex + 1}!`;
    ui.winSubtitle.textContent = `${a.kind} và ${b.kind} đã cùng nhau thoát khỏi nhà máy.`;
    ui.winText.textContent = m.winText;
    ui.winStats.innerHTML =
      `Thời gian: <b>${fmtTime(state.wonTime)}</b><br>` +
      `${a.kind} hỏng: <b>${a.deaths}</b> lần · ${b.kind} hỏng: <b>${b.deaths}</b> lần`;
    ui.btnNext.textContent = last ? 'Vào Màn 2: Chakra Quiz (Enter)' : `Map tiếp theo: ${MAPS[mapIndex + 1].title} (Enter)`;
    setMode('won');
  }

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'playing') {
      acc += dt;
      let steps = 0;
      while (acc >= CFG.FIXED_DT && steps < 6) {
        Engine.update(state, { p1: readInput('p1'), p2: readInput('p2') }, CFG.FIXED_DT);
        tickJumpLatch(CFG.FIXED_DT);
        acc -= CFG.FIXED_DT;
        steps++;
      }
      if (steps === 6) acc = 0;
      Audio.play(state.events);
      state.events.length = 0;
      if (state.won) showWin();
    } else {
      acc = 0;
    }
    if (isQuiz()) {
      quizCtl.frame(ctx, now / 1000, dt, mode === 'quiz');
    } else if (state) {
      Render.updateCamera(camera, state, dt);
      Render.draw(ctx, state, camera, now / 1000);
      if (mode !== 'menu') updateHUD();
    }
    requestAnimationFrame(frame);
  }

  // Cho phép kiểm tra / gỡ lỗi từ console: window.__polyeths.state
  window.__polyeths = {
    Engine, Render, CFG, start, setMode, keys: down, selectMap, quiz: quizCtl,
    get mapIndex() { return mapIndex; },
    get unlocked() { return unlocked; },
    get mode() { return mode; },
    get camera() { return camera; },
    // Gỡ lỗi: chạy n bước mô phỏng ngay lập tức rồi vẽ lại (camera bám tức thì)
    step(n, inputs) {
      for (let i = 0; i < (n || 1); i++) Engine.update(state, inputs || {}, CFG.FIXED_DT);
      state.events.length = 0;
      camera.init = false;
      Render.updateCamera(camera, state, 0);
      Render.draw(ctx, state, camera, performance.now() / 1000);
      updateHUD();
    },
  };
  newGame();             // vẽ sẵn màn chơi phía sau menu
  setMode('menu');
  requestAnimationFrame(frame);
})();
