(() => {
  'use strict';

  if (window.__crapboxCoreToyLoaded) return;
  window.__crapboxCoreToyLoaded = true;

  const STORE_KEYS = {
    theme: 'crapbox-core:theme',
    yore: 'crapbox-core:yore',
    opacity: 'crapbox-core:opacity',
  };
  const REDACT_ATTR = 'data-crapbox-redact';
  const JUMP_LIMIT = 100;
  const WALK_W = 48;
  const WALK_H = 28;
  const CHARM_INK = '#151515';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    theme: 'manila',
    yore: false,
    opacity: false,
    open: false,
    jumping: false,
  };

  let knownCount = 0;
  let lastJump = null;
  let jumpingTimer = 0;
  let jumpingStartedAt = 0;

  function loadPref(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function savePref(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      /* プライベートモード等では保存しない */
    }
  }

  function loadSession(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function saveSession(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (_err) {
      /* noop */
    }
  }

  function detectProject() {
    try {
      if (window.scrapbox && window.scrapbox.Project && typeof window.scrapbox.Project.name === 'string') {
        return window.scrapbox.Project.name;
      }
    } catch (_err) {
      /* noop */
    }
    const first = window.location.pathname.split('/').filter(Boolean)[0];
    return first ? decodeURIComponent(first) : 'crapbox';
  }

  function detectTitle() {
    try {
      if (window.scrapbox && window.scrapbox.Page && typeof window.scrapbox.Page.title === 'string') {
        return window.scrapbox.Page.title;
      }
    } catch (_err) {
      /* noop */
    }
    const seg = window.location.pathname.split('/').filter(Boolean)[1];
    if (!seg) return '';
    try {
      return decodeURIComponent(seg).replace(/_/g, ' ');
    } catch (_err) {
      return seg;
    }
  }

  function encodeTitle(title) {
    return Array.from(title).map((ch) => (ch === ' ' ? '_' : encodeURIComponent(ch))).join('');
  }

  /* ---------- YORE 用 SVG フィルター ---------- */
  function injectFilter() {
    if (document.getElementById('crapbox-yore-filter')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('id', 'crapbox-yore-svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.position = 'absolute';
    svg.style.width = '0';
    svg.style.height = '0';
    svg.style.overflow = 'hidden';
    svg.style.pointerEvents = 'none';

    const defs = document.createElementNS(ns, 'defs');
    const filter = document.createElementNS(ns, 'filter');
    filter.setAttribute('id', 'crapbox-yore-filter');
    filter.setAttribute('x', '-8%');
    filter.setAttribute('y', '-8%');
    filter.setAttribute('width', '116%');
    filter.setAttribute('height', '116%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const turbulence = document.createElementNS(ns, 'feTurbulence');
    turbulence.setAttribute('type', 'fractalNoise');
    turbulence.setAttribute('baseFrequency', '0.018 0.05');
    turbulence.setAttribute('numOctaves', '2');
    turbulence.setAttribute('seed', '7');
    turbulence.setAttribute('result', 'noise');

    const displacement = document.createElementNS(ns, 'feDisplacementMap');
    displacement.setAttribute('in', 'SourceGraphic');
    displacement.setAttribute('in2', 'noise');
    displacement.setAttribute('scale', '9');
    displacement.setAttribute('xChannelSelector', 'R');
    displacement.setAttribute('yChannelSelector', 'G');

    filter.appendChild(turbulence);
    filter.appendChild(displacement);
    defs.appendChild(filter);
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }

  /* ---------- 1-bit 歩く人チャーム ---------- */
  const FIGURE = ['.###.', '.###.', '..#..', '.###.', '#####', '.###.', '..#..'];
  const LEGS_A = ['..#..', '.#.#.', '#...#'];
  const LEGS_B = ['..#..', '..#.#', '.#..#'];
  const LEGS_STAND = ['..#..', '..#..', '.#.#.'];

  const walk = { pos: 9, dir: 1, step: 0, reverseUntil: 0, timer: 0 };
  let walkCanvas = null;
  let walkCtx = null;

  function drawWalker() {
    if (!walkCtx || !walkCanvas) return;
    walkCtx.clearRect(0, 0, WALK_W, WALK_H);
    walkCtx.fillStyle = CHARM_INK;

    for (let gx = 3; gx <= 44; gx++) {
      walkCtx.fillRect(gx, 24, 1, 1);
      if (gx % 6 === 0) walkCtx.fillRect(gx, 25, 1, 1);
    }
    walkCtx.fillRect(2, 23, 2, 1);
    walkCtx.fillRect(44, 23, 2, 1);

    const reversing = performance.now() < walk.reverseUntil;
    const moving = !reduceMotion.matches || reversing;
    let legs = moving && walk.step % 2 === 1 ? LEGS_B : LEGS_A;
    if (reduceMotion.matches && !reversing) legs = LEGS_STAND;

    const rows = FIGURE.concat(legs);
    const fw = 5;
    const scale = 2;
    const px = Math.round(walk.pos);
    const baseY = 24 - rows.length * scale;

    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < fw; x++) {
        if (row.charAt(x) !== '#') continue;
        const dx = walk.dir >= 0 ? x : fw - 1 - x;
        walkCtx.fillRect(px + dx * scale, baseY + y * scale, scale, scale);
      }
    }

    const tailX = walk.dir >= 0 ? px - 4 : px + fw * scale + 1;
    for (let t = 0; t < 3; t++) {
      walkCtx.fillRect(tailX + (walk.dir >= 0 ? -t * 2 : t * 2), baseY + 12 + t * 2, 1, 1);
    }
  }

  function tickWalker() {
    const now = performance.now();
    const reversing = now < walk.reverseUntil;
    const speed = reversing ? 3 : 1;
    const delta = (reversing ? -walk.dir : walk.dir) * speed;
    walk.pos += delta;
    walk.step += 1;
    if (walk.pos > 34) {
      walk.pos = 34;
      walk.dir = -1;
    }
    if (walk.pos < 4) {
      walk.pos = 4;
      walk.dir = 1;
    }
    drawWalker();
  }

  function startWalker() {
    if (walk.timer) return;
    walk.timer = window.setInterval(tickWalker, 180);
  }

  function stopWalker() {
    if (!walk.timer) return;
    window.clearInterval(walk.timer);
    walk.timer = 0;
  }

  function reverseCharm() {
    if (reduceMotion.matches) {
      walk.dir *= -1;
      drawWalker();
      return;
    }
    walk.reverseUntil = performance.now() + 900;
  }

  /* ---------- OPACITY：DOM テキストを書き換えない伏せ帯 ---------- */
  let redactTimer = 0;
  let observer = null;

  function hashStr(text) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  function shouldRedact(key) {
    return hashStr(key) % 100 < 35;
  }

  function cleanText(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function applyRedactions() {
    if (!state.opacity) {
      document.querySelectorAll('[' + REDACT_ATTR + ']').forEach((el) => el.removeAttribute(REDACT_ATTR));
      return { total: 0, marked: 0 };
    }

    let total = 0;
    let marked = 0;

    document.querySelectorAll('.page-list-item .description').forEach((desc) => {
      const text = cleanText(desc);
      const host = desc.closest('[data-page-title]');
      const title = host ? host.getAttribute('data-page-title') || '' : '';
      const hit = text.length >= 4 && shouldRedact('desc|' + title + '|' + text.slice(0, 120));
      if (text.length >= 4) total += 1;
      if (hit) {
        desc.setAttribute(REDACT_ATTR, '1');
        marked += 1;
      } else if (desc.hasAttribute(REDACT_ATTR)) {
        desc.removeAttribute(REDACT_ATTR);
      }
    });

    document.querySelectorAll('.lines .line').forEach((line) => {
      const blocked = line.classList.contains('line-title') || line.classList.contains('cursor-line') || !!line.closest('.cursor-line');
      if (blocked) {
        if (line.hasAttribute(REDACT_ATTR)) line.removeAttribute(REDACT_ATTR);
        return;
      }
      const text = cleanText(line);
      if (text.length < 2) {
        if (line.hasAttribute(REDACT_ATTR)) line.removeAttribute(REDACT_ATTR);
        return;
      }
      total += 1;
      const hit = shouldRedact('line|' + (line.id || '') + '|' + text.slice(0, 120));
      if (hit) {
        line.setAttribute(REDACT_ATTR, '1');
        marked += 1;
      } else if (line.hasAttribute(REDACT_ATTR)) {
        line.removeAttribute(REDACT_ATTR);
      }
    });

    return { total, marked };
  }

  function scheduleRedaction() {
    if (redactTimer || !state.opacity) return;
    redactTimer = window.setTimeout(() => {
      redactTimer = 0;
      if (state.opacity) applyRedactions();
    }, 120);
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => {
      if (!state.opacity) return;
      scheduleRedaction();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  /* ---------- 状態の適用 ---------- */
  function setTheme(next, persist) {
    state.theme = next === 'fors' ? 'fors' : 'manila';
    document.documentElement.setAttribute('data-crapbox-theme', state.theme);
    if (persist) savePref(STORE_KEYS.theme, state.theme);
    syncUi();
  }

  function setYore(on, persist) {
    state.yore = !!on;
    if (state.yore) document.documentElement.setAttribute('data-crapbox-yore', 'on');
    else document.documentElement.removeAttribute('data-crapbox-yore');
    if (persist) savePref(STORE_KEYS.yore, state.yore ? 'on' : 'off');
    syncUi();
  }

  function setOpacity(on, persist) {
    state.opacity = !!on;
    if (state.opacity) document.documentElement.setAttribute('data-crapbox-opacity', 'on');
    else document.documentElement.removeAttribute('data-crapbox-opacity');
    if (persist) savePref(STORE_KEYS.opacity, state.opacity ? 'on' : 'off');
    applyRedactions();
    syncUi();
  }

  /* ---------- 引き返す（ランダムジャンプ） ---------- */
  function flashScreen() {
    if (reduceMotion.matches) return;
    const root = document.documentElement;
    root.setAttribute('data-crapbox-flash', '1');
    window.setTimeout(() => root.removeAttribute('data-crapbox-flash'), 120);
  }

  function randomSkip(count) {
    const max = Math.max(0, count - JUMP_LIMIT);
    return Math.floor(Math.random() * (max + 1));
  }

  async function fetchPageSlice(project, skip) {
    const url = '/api/pages/' + encodeURIComponent(project) + '?limit=' + JUMP_LIMIT + '&skip=' + skip;
    const res = await window.fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function chooseJumpTarget() {
    const project = detectProject();
    const current = detectTitle();
    let count = knownCount || Number(loadSession('crapbox-core:count:' + project)) || 0;
    let slice;

    if (!count) {
      slice = await fetchPageSlice(project, 0);
      count = Number(slice.count) || (Array.isArray(slice.pages) ? slice.pages.length : 0);
      if (count > 0) {
        knownCount = count;
        saveSession('crapbox-core:count:' + project, String(count));
      }
      if (count > JUMP_LIMIT) {
        slice = await fetchPageSlice(project, randomSkip(count));
      }
    } else {
      slice = await fetchPageSlice(project, randomSkip(count));
    }

    const pages = (Array.isArray(slice.pages) ? slice.pages : []).filter(
      (page) => page && typeof page.title === 'string' && page.title.length > 0
    );
    if (pages.length === 0) throw new Error('No pages returned');

    const pool = pages.filter((page) => page.title !== current);
    const source = pool.length ? pool : pages;
    const pick = source[Math.floor(Math.random() * source.length)];
    const url = '/' + encodeURIComponent(project) + '/' + encodeTitle(pick.title);
    return { title: pick.title, url, count, skip: slice.skip, project };
  }

  function finishJumping() {
    state.jumping = false;
    window.clearTimeout(jumpingTimer);
    jumpingTimer = 0;
    syncUi();
  }

  async function jump() {
    if (state.jumping) return;
    state.jumping = true;
    jumpingStartedAt = performance.now();
    setMessage('');
    syncUi();
    flashScreen();
    reverseCharm();

    let target;
    try {
      target = await chooseJumpTarget();
    } catch (_err) {
      finishJumping();
      setMessage('ページを取得できませんでした。少し待って、もう一度押してください。');
      return;
    }

    lastJump = target;
    const remain = reduceMotion.matches ? 0 : Math.max(0, 120 - (performance.now() - jumpingStartedAt));
    jumpingTimer = window.setTimeout(() => {
      window.location.href = target.url;
    }, remain);
  }

  /* ---------- TOY FX ミニドック ---------- */
  let dock = null;
  let toggleBtn = null;
  let panelEl = null;
  let clockEl = null;
  let caretEl = null;
  let charmBtn = null;
  let messageEl = null;
  let jumpBtn = null;
  let clockTimer = 0;
  const controls = {};

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function makeSwitch(key, name, hint) {
    const btn = makeEl('button', 'cb-switch');
    btn.type = 'button';
    btn.setAttribute('data-cb-switch', key);
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', hint);
    btn.title = hint;
    const ind = makeEl('span', 'cb-switch-ind');
    ind.setAttribute('aria-hidden', 'true');
    const label = makeEl('span', 'cb-switch-name', name);
    const value = makeEl('span', 'cb-switch-state', 'OFF');
    btn.appendChild(ind);
    btn.appendChild(label);
    btn.appendChild(value);
    controls[key] = { btn, value };
    return btn;
  }

  function setMessage(text) {
    if (!messageEl) return;
    if (text) {
      messageEl.textContent = text;
      messageEl.hidden = false;
    } else {
      messageEl.textContent = '';
      messageEl.hidden = true;
    }
  }

  function syncUi() {
    if (!toggleBtn) return;
    const isFors = state.theme === 'fors';
    controls.theme.btn.setAttribute('aria-pressed', isFors ? 'true' : 'false');
    controls.theme.value.textContent = isFors ? 'ON' : 'OFF';
    controls.yore.btn.setAttribute('aria-pressed', state.yore ? 'true' : 'false');
    controls.yore.value.textContent = state.yore ? 'ON' : 'OFF';
    controls.opacity.btn.setAttribute('aria-pressed', state.opacity ? 'true' : 'false');
    controls.opacity.value.textContent = state.opacity ? 'ON' : 'OFF';

    toggleBtn.setAttribute('aria-expanded', state.open ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', state.open ? 'TOY FX ドックを閉じる' : 'TOY FX ドックを開く');
    caretEl.textContent = state.open ? '−' : '＋';
    if (panelEl) panelEl.hidden = !state.open;

    jumpBtn.disabled = state.jumping;
    jumpBtn.setAttribute('aria-busy', state.jumping ? 'true' : 'false');
  }

  function setOpen(open) {
    state.open = !!open;
    syncUi();
  }

  function updateClock() {
    if (!clockEl) return;
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    clockEl.textContent = hh + ':' + mm;
  }

  function mountDock() {
    if (document.getElementById('crapbox-toy-dock')) return;

    dock = makeEl('div', '');
    dock.id = 'crapbox-toy-dock';
    dock.setAttribute('role', 'region');
    dock.setAttribute('aria-label', 'TOY FX ミニドック');

    toggleBtn = makeEl('button', 'cb-dock-toggle');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-controls', 'crapbox-toy-panel');
    toggleBtn.setAttribute('aria-expanded', 'false');
    const led = makeEl('span', 'cb-dock-led');
    led.setAttribute('aria-hidden', 'true');
    const title = makeEl('span', 'cb-dock-title', 'TOY FX');
    clockEl = makeEl('span', 'cb-dock-clock', '--:--');
    clockEl.setAttribute('aria-label', '現在時刻');
    caretEl = makeEl('span', 'cb-dock-caret', '＋');
    caretEl.setAttribute('aria-hidden', 'true');
    toggleBtn.appendChild(led);
    toggleBtn.appendChild(title);
    toggleBtn.appendChild(clockEl);
    toggleBtn.appendChild(caretEl);
    toggleBtn.addEventListener('click', () => setOpen(!state.open));

    panelEl = makeEl('div', 'cb-dock-panel');
    panelEl.id = 'crapbox-toy-panel';
    panelEl.hidden = true;

    const charmRow = makeEl('div', 'cb-charm-row');
    charmBtn = makeEl('button', 'cb-charm');
    charmBtn.type = 'button';
    charmBtn.setAttribute('aria-label', '1-bit の歩く人。クリックで逆走');
    charmBtn.title = 'クリックで逆走';
    walkCanvas = document.createElement('canvas');
    walkCanvas.width = WALK_W;
    walkCanvas.height = WALK_H;
    walkCanvas.className = 'cb-charm-canvas';
    walkCanvas.setAttribute('aria-hidden', 'true');
    charmBtn.appendChild(walkCanvas);
    charmBtn.addEventListener('click', () => reverseCharm());
    const charmCap = makeEl('div', 'cb-charm-cap');
    charmCap.appendChild(makeEl('strong', '', 'CHARM'));
    charmCap.appendChild(makeEl('span', '', '歩いては引き返す'));
    charmRow.appendChild(charmBtn);
    charmRow.appendChild(charmCap);

    panelEl.appendChild(charmRow);
    panelEl.appendChild(makeSwitch('theme', 'FORS盤', 'FORS盤に切り替える（マスタード盤 ⇄ FORS盤）'));
    panelEl.appendChild(makeSwitch('yore', 'YORE', 'YORE：線のヨレ・襞化を切り替える'));
    panelEl.appendChild(makeSwitch('opacity', 'OPACITY', 'OPACITY：不透明フィルターを切り替える'));

    jumpBtn = makeEl('button', 'cb-jump');
    jumpBtn.type = 'button';
    jumpBtn.setAttribute('aria-label', '引き返す：ランダムなページへ移動');
    const jumpLabel = makeEl('span', 'cb-jump-label', '引き返す');
    const jumpArrow = makeEl('span', 'cb-jump-arrow', '↺');
    jumpArrow.setAttribute('aria-hidden', 'true');
    jumpBtn.appendChild(jumpLabel);
    jumpBtn.appendChild(jumpArrow);
    jumpBtn.addEventListener('click', () => {
      jump();
    });
    panelEl.appendChild(jumpBtn);

    messageEl = makeEl('p', 'cb-dock-msg', '');
    messageEl.setAttribute('role', 'status');
    messageEl.setAttribute('aria-live', 'polite');
    messageEl.hidden = true;
    panelEl.appendChild(messageEl);

    dock.appendChild(toggleBtn);
    dock.appendChild(panelEl);
    document.body.appendChild(dock);

    controls.theme.btn.addEventListener('click', () => setTheme(state.theme === 'fors' ? 'manila' : 'fors', true));
    controls.yore.btn.addEventListener('click', () => setYore(!state.yore, true));
    controls.opacity.btn.addEventListener('click', () => setOpacity(!state.opacity, true));

    dock.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && state.open) {
        setOpen(false);
        toggleBtn.focus();
      }
    });

    walkCtx = walkCanvas.getContext('2d');
    drawWalker();
    if (!reduceMotion.matches) startWalker();
    updateClock();
    clockTimer = window.setInterval(updateClock, 1000);

    const onMotionChange = () => {
      if (reduceMotion.matches) {
        stopWalker();
        walk.reverseUntil = 0;
        drawWalker();
      } else {
        startWalker();
      }
    };
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', onMotionChange);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(onMotionChange);
    }
  }

  /* ---------- 起動 ---------- */
  function init() {
    const savedTheme = loadPref(STORE_KEYS.theme);
    state.theme = savedTheme === 'fors' ? 'fors' : 'manila';
    state.yore = loadPref(STORE_KEYS.yore) === 'on';
    state.opacity = loadPref(STORE_KEYS.opacity) === 'on';

    document.documentElement.setAttribute('data-crapbox-theme', state.theme);
    if (state.yore) document.documentElement.setAttribute('data-crapbox-yore', 'on');
    if (state.opacity) document.documentElement.setAttribute('data-crapbox-opacity', 'on');

    injectFilter();
    mountDock();
    if (state.opacity) applyRedactions();
    startObserver();
    syncUi();
  }

  window.__crapboxCoreToy = {
    version: '1.0.0',
    jump,
    applyRedactions,
    getState: () => ({
      theme: state.theme,
      yore: state.yore,
      opacity: state.opacity,
      open: state.open,
      jumping: state.jumping,
    }),
    getLastJump: () => lastJump,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
