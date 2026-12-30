(() => {
  'use strict';

  if (window.__crapboxCoreToyLoaded) return;
  window.__crapboxCoreToyLoaded = true;

  const STORE = {
    theme: 'crapbox-core:theme',
    yore: 'crapbox-core:yore',
    kasure: 'crapbox-core:kasure',
    foldback: 'crapbox-core:foldback',
    ott: 'crapbox-core:ott',
    bouncy: 'crapbox-core:bouncy',
    echo: 'crapbox-core:echo',
    gate: 'crapbox-core:gate',
    ef: 'crapbox-core:ef',
  };
  const FX_ATTR = {
    yore: 'data-crapbox-yore',
    kasure: 'data-crapbox-kasure',
    foldback: 'data-crapbox-foldback',
    ott: 'data-crapbox-ott',
    bouncy: 'data-crapbox-bouncy',
    echo: 'data-crapbox-echo',
    gate: 'data-crapbox-gate',
  };
  const KASURE_ATTR = 'data-crapbox-kasure';
  const FOLD_ATTR = 'data-crapbox-fold';
  const GATED_ATTR = 'data-crapbox-gated';
  const DEPTH_ATTR = 'data-cb-depth';
  const KEYFLASH_ATTR = 'data-crapbox-keyflash';
  const ECHO_HIST_KEY = 'crapbox-core:echo-hist';
  const ECHO_LAST_KEY = 'crapbox-core:echo-last';
  const JUMP_LIMIT = 100;
  const BOUNCY_CACHE_MAX = 60;
  const EF_TICK_MS = 64;
  const FOLD_BASE = 1.1;
  const CV_KEYS = ['bouncy', 'kasure', 'yore', 'foldback', 'ott', 'gate'];
  const ALL_MAP_KEYS = ['kasure', 'yore', 'foldback', 'ott', 'bouncy', 'gate', 'selfFall'];
  const CV_DEST_ORDER = ['bouncy', 'gate', 'kasure', 'yore', 'foldback', 'ott'];
  const CV_NAME = {
    bouncy: 'BOUNCE',
    kasure: 'KASURE',
    yore: 'EROSION',
    foldback: 'FOLDBACK',
    ott: 'OTT',
    gate: 'GATE',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  const state = {
    theme: 'manila',
    yore: false,
    kasure: false,
    foldback: false,
    ott: false,
    bouncy: false,
    echo: false,
    gate: false,
    bypass: false,
    open: false,
    jumping: false,
    ef: {
      source: 'carrier',
      rise: 0.55,
      fall: 0.5,
      mode: 'ff',
      fb: 0.35,
      maps: { kasure: false, yore: false, foldback: false, ott: false, bouncy: false, gate: false, selfFall: false },
    },
  };

  const ef = {
    value: 0,
    src: 0,
    carrier: 0,
    typing: 0,
    postfx: 0,
    hist: new Array(44).fill(0),
    trans: new Array(44).fill(0),
    raf: 0,
    running: false,
    last: 0,
    lastValue: 0,
    lastBarPct: -1,
    lastKasureAmt: null,
    lastYoreScale: null,
    lastFoldThreshold: -1,
    lastGateThreshold: -1,
    effectiveRiseMs: 0,
    effectiveFallMs: 0,
    keySpike: 0,
    echoActivity: 0,
    dirty: true,
  };

  const metrics = {
    kasureTotal: 0,
    kasureMarked: 0,
    kasureRate: 0,
    foldTotal: 0,
    foldMarked: 0,
    foldRate: 0,
    gateTotal: 0,
    gateMarked: 0,
  };

  const typing = { lastKeys: [], transient: 0 };
  const lineMeta = new WeakMap();
  let yoreDisp = null;
  let observer = null;
  let applyTimer = 0;
  let placementTimer = 0;
  let routeKey = '';
  let knownCount = 0;
  let lastJump = null;
  let jumpingTimer = 0;
  let jumpingStartedAt = 0;
  let clockTimer = 0;
  let keyflashTimer = 0;
  let dockFlashTimer = 0;
  let palette = { paper: '#F6F3EA', ink: '#151515', mint: '#3BC093' };

  /* ---------- 汎用 ---------- */
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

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

  function loadJsonSession(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function saveJsonSession(key, value) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      /* noop */
    }
  }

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

  function cleanText(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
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

  /* ---------- カーソル墨黒固定（CSS キャッシュ・ダークテーマ後読み対策） ---------- */
  const CURSOR_FIX_CSS = [
    'html:root, html[data-project-theme] { --cursor-color: #151515 !important; }',
    'html:root .cursor svg rect, html[data-project-theme] .cursor svg rect, html .cursor svg rect, html .editor .cursor svg rect { fill: #151515 !important; }',
    'html:root .editor .text-input, html[data-project-theme] .editor .text-input, html .editor .text-input, html .editor .text-input.convert-mode { color: var(--cb-ink, #151515) !important; caret-color: var(--cb-ink, #151515) !important; }',
    'html:root .editor .text-input.convert-mode, html[data-project-theme] .editor .text-input.convert-mode, html .editor .text-input.convert-mode { background-color: var(--cb-paper, #F6F3EA) !important; }',
    'html:root .editor .selections .selection, html[data-project-theme] .editor .selections .selection, html .editor .selections .selection { background-color: var(--cb-mint, #3BC093) !important; opacity: 0.45; }',
    'html:root .navbar .search-form .form-group input, html .navbar .search-form .form-group input { caret-color: var(--cb-ink, #151515) !important; }',
  ].join('\n');

  function injectCursorFix() {
    const head = document.head || root;
    if (!head) return;
    let el = document.getElementById('crapbox-core-cursor-fix');
    if (!el) {
      el = document.createElement('style');
      el.id = 'crapbox-core-cursor-fix';
      el.textContent = CURSOR_FIX_CSS;
    }
    if (head.lastElementChild !== el) head.appendChild(el);
  }

  /* ---------- YORE 用 SVG フィルター ---------- */
  function injectFilter() {
    if (!document.getElementById('crapbox-yore-filter')) {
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
    yoreDisp = document.querySelector('#crapbox-yore-filter feDisplacementMap');
    if (yoreDisp) {
      const s = parseFloat(yoreDisp.getAttribute('scale') || '9');
      ef.lastYoreScale = Number.isFinite(s) ? Math.round(s * 100) / 100 : 9;
    }
  }

  function setYoreScale(v) {
    if (!yoreDisp) return;
    const rounded = Math.round(clamp(v, 1.2, 9) * 100) / 100;
    if (ef.lastYoreScale === rounded) return;
    ef.lastYoreScale = rounded;
    yoreDisp.setAttribute('scale', String(rounded));
  }

  function setKasureAmt(v) {
    const rounded = Math.round(clamp01(v) * 100) / 100;
    if (ef.lastKasureAmt !== null && Math.abs(rounded - ef.lastKasureAmt) < 0.008) return;
    ef.lastKasureAmt = rounded;
    root.style.setProperty('--cb-kasure-amt', rounded.toFixed(2));
  }

  function clearKasureAmt() {
    if (ef.lastKasureAmt === null && !root.style.getPropertyValue('--cb-kasure-amt')) return;
    ef.lastKasureAmt = null;
    root.style.removeProperty('--cb-kasure-amt');
  }

  function setOttAmt(v) {
    root.style.setProperty('--cb-ott-amt', clamp01(v).toFixed(2));
  }

  function clearOttAmt() {
    if (root.style.getPropertyValue('--cb-ott-amt')) root.style.removeProperty('--cb-ott-amt');
  }

  function anyMapOn() {
    const m = state.ef.maps;
    return !!(m.kasure || m.yore || m.foldback || m.ott || m.bouncy || m.gate || m.selfFall);
  }

  function clearAttr(attr) {
    document.querySelectorAll('[' + attr + ']').forEach((el) => el.removeAttribute(attr));
  }

  /* ---------- 独立コンセプトプレート：1-bit 歩く人（FX RACK と分離して常時表示） ---------- */
  const FIGURE = ['.###.', '.###.', '..#..', '.###.', '#####', '.###.', '..#..'];
  const LEGS_A = ['..#..', '.#.#.', '#...#'];
  const LEGS_B = ['..#..', '..#.#', '.#.#.'];
  const LEGS_STAND = ['..#..', '..#..', '.#.#.'];
  const WALKER_TICK_MS = 100;

  const plateWalk = { pos: 14, dir: 1, step: 0, rev: 0, dashUntil: 0, hopUntil: 0, flipUntil: 0, prints: [] };
  let walkerEl = null;
  let walkerStage = null;
  let walkerCanvas = null;
  let walkerCtx = null;
  let walkerDirEl = null;
  let walkerRevEl = null;
  let walkerTimer = 0;
  let walkerIo = null;
  let walkerInView = true;

  function walkerDims() {
    const w = (walkerCanvas && walkerCanvas.width) || 176;
    const h = (walkerCanvas && walkerCanvas.height) || 104;
    const compact = h < 90;
    return { w, h, compact, s: compact ? 4 : 6 };
  }

  function walkerBounds() {
    const d = walkerDims();
    const min = d.compact ? 6 : 10;
    const max = Math.max(min + 16, d.w - 16 - 5 * d.s);
    return { min, max };
  }

  function drawWalkerPlate() {
    if (!walkerCtx || !walkerCanvas) return;
    const d = walkerDims();
    const W = d.w;
    const H = d.h;
    const s = d.s;
    const ink = palette.ink || '#151515';
    const paper = palette.paper || '#F6F3EA';
    const ctx = walkerCtx;
    const now = performance.now();
    const groundY = d.compact ? H - 8 : H - 12;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ink;

    for (let x = 4; x <= W - 4; x += 3) ctx.fillRect(x, groundY, 1, 1);
    for (let x = 8; x <= W - 8; x += 12) ctx.fillRect(x, groundY + 1, 2, 1);
    ctx.fillRect(2, groundY - 1, 2, 2);
    ctx.fillRect(W - 4, groundY - 1, 2, 2);

    const hopT = plateWalk.hopUntil > now ? 1 - (plateWalk.hopUntil - now) / 300 : 0;
    const printHop = plateWalk.hopUntil > now ? Math.round(Math.abs(Math.sin(hopT * Math.PI * 2)) * (d.compact ? 3 : 5)) : 0;
    for (let i = 0; i < plateWalk.prints.length; i++) {
      const px = Math.round(plateWalk.prints[i]);
      ctx.fillRect(px, groundY - 8 - printHop, 2, d.compact ? 1 : 2);
      ctx.fillRect(px + 2, groundY - 10 - printHop, 1, 1);
    }

    const standing = reduceMotion.matches;
    const dashing = now < plateWalk.dashUntil;
    let legs = standing ? LEGS_STAND : plateWalk.step % 2 === 1 ? LEGS_B : LEGS_A;
    if (dashing && !standing) legs = plateWalk.step % 2 === 0 ? LEGS_B : LEGS_A;
    const rows = FIGURE.concat(legs);
    const fw = 5;
    let yOff = 0;
    if (now < plateWalk.flipUntil) {
      const ft = 1 - (plateWalk.flipUntil - now) / 260;
      yOff = -Math.round(Math.sin(ft * Math.PI) * (d.compact ? 4 : 6));
    }
    const px = Math.round(plateWalk.pos);
    const baseY = groundY - rows.length * s + yOff;
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < fw; x++) {
        if (row.charAt(x) !== '#') continue;
        const dx = plateWalk.dir >= 0 ? x : fw - 1 - x;
        ctx.fillRect(px + dx * s, baseY + y * s, s, s);
      }
    }

    const r = d.compact ? 8 : 11;
    const cx = W - r - 6;
    const cy = d.compact ? r + 3 : r + 7;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paper;
    const eye = d.compact ? 2 : 3;
    ctx.fillRect(Math.round(cx - r * 0.5 - eye / 2), Math.round(cy - r * 0.3), eye, eye);
    ctx.fillRect(Math.round(cx + r * 0.5 - eye / 2), Math.round(cy - r * 0.3), eye, eye);
    ctx.strokeStyle = paper;
    ctx.lineWidth = d.compact ? 1.6 : 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.08, r * 0.5, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }

  function updateWalkerDirUi() {
    const dirTxt = plateWalk.dir >= 0 ? '──▶' : '◀──';
    if (walkerDirEl && walkerDirEl.textContent !== dirTxt) {
      walkerDirEl.textContent = dirTxt;
      walkerDirEl.setAttribute('aria-label', plateWalk.dir >= 0 ? '現在の進行向き：右' : '現在の進行向き：左');
    }
    const revTxt = 'REV ' + String(plateWalk.rev).padStart(2, '0');
    if (walkerRevEl && walkerRevEl.textContent !== revTxt) walkerRevEl.textContent = revTxt;
    if (walkerEl) walkerEl.setAttribute('data-dir', plateWalk.dir >= 0 ? 'right' : 'left');
  }

  function resizeWalkerCanvas() {
    if (!walkerCanvas || !walkerEl) return;
    let w = 176;
    let h = 104;
    if (walkerEl.getAttribute('data-mode') === 'flow') {
      const rect = walkerCanvas.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 30) {
        w = Math.round(rect.width);
        h = Math.round(rect.height);
      } else {
        w = 200;
        h = 68;
      }
    }
    if (walkerCanvas.width !== w || walkerCanvas.height !== h) {
      walkerCanvas.width = w;
      walkerCanvas.height = h;
    }
    const b = walkerBounds();
    plateWalk.pos = clamp(plateWalk.pos, b.min, b.max);
    drawWalkerPlate();
  }

  function walkerCanAnimate() {
    return !!walkerEl && walkerEl.isConnected && !document.hidden && !reduceMotion.matches && walkerInView;
  }

  function updateWalkerLoop() {
    if (walkerCanAnimate()) {
      if (!walkerTimer) walkerTimer = window.setInterval(walkerTick, WALKER_TICK_MS);
    } else {
      if (walkerTimer) {
        window.clearInterval(walkerTimer);
        walkerTimer = 0;
      }
      drawWalkerPlate();
    }
  }

  function walkerTick() {
    if (!walkerCanAnimate()) {
      updateWalkerLoop();
      return;
    }
    resizeWalkerCanvas();
    const now = performance.now();
    const d = walkerDims();
    const b = walkerBounds();
    const dashing = now < plateWalk.dashUntil;
    const efLive = state.open || shouldRun();
    const boost = efLive ? clamp01(ef.value) * 1.1 : 0;
    const speed = dashing ? 7 : 2 + boost;
    plateWalk.pos += plateWalk.dir * speed;
    plateWalk.step += 1;
    let reversed = false;
    if (plateWalk.pos <= b.min) {
      plateWalk.pos = b.min;
      if (plateWalk.dir < 0 && !dashing) {
        plateWalk.dir = 1;
        reversed = true;
      }
    }
    if (plateWalk.pos >= b.max) {
      plateWalk.pos = b.max;
      if (plateWalk.dir > 0 && !dashing) {
        plateWalk.dir = -1;
        reversed = true;
      }
    }
    if (plateWalk.step % 2 === 0) {
      const foot = plateWalk.step % 4 === 0 ? -2 : 2;
      const cx = Math.round(plateWalk.pos + 2.5 * d.s + foot);
      plateWalk.prints.push(clamp(cx, 4, Math.max(4, d.w - 6)));
      if (plateWalk.prints.length > 12) plateWalk.prints.shift();
    }
    if (reversed) updateWalkerDirUi();
    drawWalkerPlate();
  }

  function reverseWalkerFromClick() {
    plateWalk.rev += 1;
    plateWalk.dir *= -1;
    plateWalk.step = 0;
    if (!reduceMotion.matches) {
      const now = performance.now();
      plateWalk.dashUntil = now + 440;
      plateWalk.hopUntil = now + 300;
      plateWalk.flipUntil = now + 260;
      updateWalkerLoop();
    }
    updateWalkerDirUi();
    drawWalkerPlate();
  }

  function nudgeWalkerDash() {
    plateWalk.dir *= -1;
    plateWalk.step = 0;
    if (!reduceMotion.matches) {
      const now = performance.now();
      plateWalk.dashUntil = Math.max(plateWalk.dashUntil, now + 420);
      plateWalk.hopUntil = Math.max(plateWalk.hopUntil, now + 300);
      plateWalk.flipUntil = Math.max(plateWalk.flipUntil, now + 260);
      updateWalkerLoop();
    }
    updateWalkerDirUi();
    drawWalkerPlate();
  }

  const WALKER_FIXED_W = 184;
  const WALKER_FIXED_RIGHT = 20;
  const WALKER_CLEARANCE = 8;

  function walkerDesiredMode() {
    const pg = document.querySelector('.page');
    if (pg) {
      if (window.innerWidth < 1180) return 'flow';
      const pageRect = pg.getBoundingClientRect();
      const free = window.innerWidth - pageRect.right;
      let rightEdge = pageRect.right;
      document.querySelectorAll('.tool-btn').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.left >= pageRect.right - 2 && r.right > rightEdge) {
          rightEdge = r.right;
        }
      });
      const needed = Math.max(0, rightEdge - pageRect.right) + WALKER_CLEARANCE + WALKER_FIXED_W + WALKER_FIXED_RIGHT;
      return free >= needed ? 'fixed' : 'flow';
    }
    if (document.querySelector('.page-list')) return 'flow';
    return '';
  }

  function walkerTarget(mode) {
    if (mode === 'fixed') return { parent: document.body, before: null };
    const pg = document.querySelector('.page');
    if (pg && pg.parentNode) return { parent: pg.parentNode, before: pg };
    const ql = document.querySelector('.quick-launch');
    if (ql && ql.parentNode) return { parent: ql.parentNode, before: ql };
    return null;
  }

  function syncWalkerPlacement() {
    if (!walkerEl) return;
    const mode = walkerDesiredMode();
    if (!mode) return;
    const target = walkerTarget(mode);
    if (!target) return;
    const curMode = walkerEl.getAttribute('data-mode');
    const placed = target.before
      ? walkerEl.parentNode === target.parent && walkerEl.nextElementSibling === target.before
      : walkerEl.parentNode === target.parent;
    if (curMode !== mode || !placed) {
      if (curMode !== mode) walkerEl.setAttribute('data-mode', mode);
      if (target.before) target.parent.insertBefore(walkerEl, target.before);
      else target.parent.appendChild(walkerEl);
      resizeWalkerCanvas();
    }
    placeEchoStack();
  }

  function scheduleWalkerPlacement() {
    if (placementTimer) return;
    placementTimer = window.setTimeout(() => {
      placementTimer = 0;
      syncWalkerPlacement();
    }, 80);
  }

  function mountWalker() {
    if (document.getElementById('crapbox-concept-walker')) return;

    walkerEl = makeEl('div', '');
    walkerEl.id = 'crapbox-concept-walker';
    walkerEl.setAttribute('data-mode', 'flow');
    walkerEl.setAttribute('data-dir', 'right');
    walkerEl.setAttribute('role', 'region');
    walkerEl.setAttribute('aria-label', 'HIKIKAESU：常時表示の歩く人コンセプトプレート');

    const head = makeEl('div', 'cb-walker-head');
    head.appendChild(makeEl('span', 'cb-walker-title', 'HIKIKAESU'));
    const meta = makeEl('span', 'cb-walker-meta');
    walkerDirEl = makeEl('span', 'cb-walker-dir', '──▶');
    walkerDirEl.setAttribute('aria-label', '現在の進行向き：右');
    walkerRevEl = makeEl('span', 'cb-walker-rev', 'REV 00');
    meta.appendChild(walkerDirEl);
    meta.appendChild(walkerRevEl);
    head.appendChild(meta);

    walkerStage = makeEl('button', 'cb-walker-stage');
    walkerStage.type = 'button';
    walkerStage.setAttribute('aria-label', '1-bit 歩く人：クリックで逆走');
    walkerStage.title = 'クリックで逆走（ページは移動しません）';
    walkerCanvas = document.createElement('canvas');
    walkerCanvas.className = 'cb-walker-canvas';
    walkerCanvas.width = 176;
    walkerCanvas.height = 104;
    walkerCanvas.setAttribute('aria-hidden', 'true');
    walkerStage.appendChild(walkerCanvas);
    walkerStage.addEventListener('click', (ev) => {
      ev.preventDefault();
      reverseWalkerFromClick();
    });

    const foot = makeEl('div', 'cb-walker-foot');
    jumpBtn = makeEl('button', 'cb-walker-jump', '引き返す ↺');
    jumpBtn.type = 'button';
    jumpBtn.setAttribute('aria-label', '引き返す：ランダムなページへ跳躍');
    jumpBtn.title = '引き返す：実ページからランダムに1枚へ跳躍';
    jumpBtn.addEventListener('click', () => {
      jump();
    });
    foot.appendChild(jumpBtn);

    walkerEl.appendChild(head);
    walkerEl.appendChild(walkerStage);
    walkerEl.appendChild(foot);

    walkerCtx = walkerCanvas.getContext('2d');
    document.body.appendChild(walkerEl);
    root.setAttribute('data-crapbox-walker', 'ready');

    if (typeof IntersectionObserver === 'function') {
      walkerIo = new IntersectionObserver(
        (entries) => {
          const last = entries[entries.length - 1];
          walkerInView = !!(last && last.isIntersecting);
          updateWalkerLoop();
        },
        { threshold: 0 }
      );
      walkerIo.observe(walkerEl);
    }

    syncWalkerPlacement();
    updateWalkerDirUi();
    resizeWalkerCanvas();
    updateWalkerLoop();
    window.requestAnimationFrame(() => {
      resizeWalkerCanvas();
      updateWalkerLoop();
    });
  }

  /* ---------- 1-bit オシロスコープ ---------- */
  let scopeCanvas = null;
  let scopeCtx = null;
  let scopeEf = null;

  function readPalette() {
    const cs = window.getComputedStyle(root);
    palette = {
      paper: (cs.getPropertyValue('--cb-paper') || '').trim() || '#F6F3EA',
      ink: (cs.getPropertyValue('--cb-ink') || '').trim() || '#151515',
      mint: (cs.getPropertyValue('--cb-mint') || '').trim() || '#3BC093',
    };
    ef.dirty = true;
  }

  function drawScope() {
    if (!scopeCtx || !scopeCanvas) return;
    const W = 288;
    const H = 38;
    const ground = 35;
    const paper = palette.paper;
    const ink = palette.ink;
    const mint = palette.mint;
    const n = ef.hist.length;
    const step = (W - 8) / n;
    scopeCtx.imageSmoothingEnabled = false;
    scopeCtx.fillStyle = paper;
    scopeCtx.fillRect(0, 0, W, H);

    scopeCtx.fillStyle = ink;
    for (let x = 2; x < W - 2; x += 8) scopeCtx.fillRect(x, ground + 1, 2, 1);
    scopeCtx.fillRect(2, ground, 1, 3);
    scopeCtx.fillRect(W - 3, ground, 1, 3);

    for (let i = 0; i < ef.trans.length; i++) {
      const tv = ef.trans[i];
      if (tv < 0.03) continue;
      const bh = Math.max(1, Math.round(clamp01(tv) * 14));
      const x = Math.round(4 + i * step);
      scopeCtx.fillRect(x, ground - bh, 3, bh);
    }

    scopeCtx.fillStyle = mint;
    let prevY = null;
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(4 + i * step);
      const x1 = Math.round(4 + (i + 1) * step);
      const y = ground - Math.round(clamp01(ef.hist[i]) * 28);
      scopeCtx.fillRect(x0, y, Math.max(1, x1 - x0), 2);
      if (prevY !== null && prevY !== y) {
        scopeCtx.fillRect(x0, Math.min(prevY, y), 2, Math.abs(prevY - y) + 2);
      }
      prevY = y;
    }

    const headY = ground - Math.round(clamp01(ef.value) * 28);
    scopeCtx.fillStyle = ink;
    scopeCtx.fillRect(W - 9, headY - 2, 5, 5);
    scopeCtx.fillStyle = mint;
    scopeCtx.fillRect(W - 7, headY, 2, 2);
  }

  /* ---------- 行メタ・DOM テキスト非破壊の FX 適用 ---------- */
  function getDepth(line) {
    const pads = line.querySelectorAll('.indent-mark .pad');
    if (pads.length) return pads.length;
    const im = line.querySelector('.indent-mark');
    if (im) {
      const w = parseFloat(im.style.width || '0');
      if (w > 0) return Math.round(w / 1.5);
    }
    const text = line.textContent || '';
    const m = text.match(/^\t+/);
    return m ? m[0].length : 0;
  }

  function computeLineMeta(line) {
    const text = cleanText(line);
    const depth = getDepth(line);
    const links = line.querySelectorAll('a.page-link, a.link').length;
    const weight =
      (Math.min(text.length, 110) / 110) * 0.62 + Math.min(links, 3) * 0.1 + Math.min(depth, 4) * 0.09;
    return { depth, len: text.length, links, weight };
  }

  function refreshLineMeta() {
    document.querySelectorAll('.lines .line').forEach((line) => {
      lineMeta.set(line, computeLineMeta(line));
    });
  }

  function isProtectedLine(line) {
    if (!line) return true;
    if (line.matches('.line-title, .cursor-line, .quote, .code-block, .table-block, .gyazo')) return true;
    if (line.closest('.cursor-line')) return true;
    if (line.querySelector('.code-block, .table-block, .gyazo, img, .quote, .line-title, .cursor-line, .cursor, pre, table, code')) return true;
    return false;
  }

  function applyDepthAttrs() {
    const on = !!state.ott;
    document.querySelectorAll('.lines .line').forEach((line) => {
      let meta = lineMeta.get(line);
      if (!meta) {
        meta = computeLineMeta(line);
        lineMeta.set(line, meta);
      }
      if (on && !isProtectedLine(line)) {
        const d = String(Math.min(meta.depth, 4));
        if (line.getAttribute(DEPTH_ATTR) !== d) line.setAttribute(DEPTH_ATTR, d);
      } else if (line.hasAttribute(DEPTH_ATTR)) {
        line.removeAttribute(DEPTH_ATTR);
      }
    });
  }

  function applyKasure() {
    const on = !!state.kasure;
    let total = 0;
    let marked = 0;

    document.querySelectorAll('.page-list-item .description').forEach((desc) => {
      if (!on) {
        if (desc.hasAttribute(KASURE_ATTR)) desc.removeAttribute(KASURE_ATTR);
        return;
      }
      if (desc.querySelector('.code-block, .table-block, .gyazo, img, .quote')) {
        if (desc.hasAttribute(KASURE_ATTR)) desc.removeAttribute(KASURE_ATTR);
        return;
      }
      const text = cleanText(desc);
      if (text.length < 6) {
        if (desc.hasAttribute(KASURE_ATTR)) desc.removeAttribute(KASURE_ATTR);
        return;
      }
      const host = desc.closest('.page-list-item');
      const title = host
        ? host.getAttribute('data-page-title') || cleanText(host.querySelector('.title') || host).slice(0, 60)
        : '';
      total += 1;
      const hit = hashStr('desc|' + title + '|' + text.slice(0, 120)) % 100 < 46;
      if (hit) {
        if (desc.getAttribute(KASURE_ATTR) !== '1') desc.setAttribute(KASURE_ATTR, '1');
        marked += 1;
      } else if (desc.hasAttribute(KASURE_ATTR)) {
        desc.removeAttribute(KASURE_ATTR);
      }
    });

    document.querySelectorAll('.lines .line').forEach((line) => {
      const blocked = isProtectedLine(line);
      if (!on || blocked) {
        if (line.hasAttribute(KASURE_ATTR)) line.removeAttribute(KASURE_ATTR);
        return;
      }
      const text = cleanText(line);
      if (text.length < 4) {
        if (line.hasAttribute(KASURE_ATTR)) line.removeAttribute(KASURE_ATTR);
        return;
      }
      total += 1;
      const hit = hashStr('kasure|' + (line.id || '') + '|' + text.slice(0, 120)) % 100 < 42;
      if (hit) {
        if (line.getAttribute(KASURE_ATTR) !== '1') line.setAttribute(KASURE_ATTR, '1');
        marked += 1;
      } else if (line.hasAttribute(KASURE_ATTR)) {
        line.removeAttribute(KASURE_ATTR);
      }
    });

    metrics.kasureTotal = total;
    metrics.kasureMarked = marked;
    metrics.kasureRate = total ? marked / total : 0;
  }

  function foldScore(meta) {
    const lenScore = Math.min(meta.len, 70) / 70;
    return lenScore * 0.68 + Math.min(meta.depth, 4) * 0.22 + Math.min(meta.links, 2) * 0.04;
  }

  function applyFoldback(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : FOLD_BASE;
    let total = 0;
    let marked = 0;
    document.querySelectorAll('.lines .line').forEach((line) => {
      let meta = lineMeta.get(line);
      if (!meta) {
        meta = computeLineMeta(line);
        lineMeta.set(line, meta);
      }
      const blocked = isProtectedLine(line);
      if (blocked) {
        if (line.hasAttribute(FOLD_ATTR)) line.removeAttribute(FOLD_ATTR);
        return;
      }
      const text = cleanText(line);
      if (text.length < 2) {
        if (line.hasAttribute(FOLD_ATTR)) line.removeAttribute(FOLD_ATTR);
        return;
      }
      total += 1;
      const hit = !!state.foldback && foldScore(meta) >= thr;
      if (hit) {
        if (line.getAttribute(FOLD_ATTR) !== '1') line.setAttribute(FOLD_ATTR, '1');
        marked += 1;
      } else if (line.hasAttribute(FOLD_ATTR)) {
        line.removeAttribute(FOLD_ATTR);
      }
    });
    metrics.foldTotal = total;
    metrics.foldMarked = marked;
    metrics.foldRate = total ? marked / total : 0;
    ef.lastFoldThreshold = thr;
  }

  function gateScore(item) {
    const title =
      item.getAttribute('data-page-title') ||
      cleanText(item.querySelector('.title') || item).slice(0, 80) ||
      (item.querySelector('a') ? item.querySelector('a').getAttribute('href') || '' : '');
    return (hashStr('gate|' + title) % 1000) / 1000;
  }

  function applyGate(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : 0.3;
    const items = Array.from(document.querySelectorAll('.related-page-list .page-list-item:not(.pin)')).filter(
      (el) => !el.classList.contains('pin')
    );
    const scored = items.map((el) => ({ el, score: gateScore(el) }));
    const chosen = new Set();
    if (thr > 0) {
      scored.forEach((s) => {
        if (s.score < thr) chosen.add(s.el);
      });
      if (chosen.size === 0 && scored.length >= 2) {
        let min = scored[0];
        for (const s of scored) if (s.score < min.score) min = s;
        chosen.add(min.el);
      }
      if (scored.length >= 2 && chosen.size === scored.length) {
        let max = scored[0];
        for (const s of scored) if (s.score > max.score) max = s;
        chosen.delete(max.el);
      }
    }
    document.querySelectorAll('[' + GATED_ATTR + ']').forEach((el) => {
      if (!chosen.has(el)) el.removeAttribute(GATED_ATTR);
    });
    scored.forEach((s) => {
      if (chosen.has(s.el)) {
        if (s.el.getAttribute(GATED_ATTR) !== '1') s.el.setAttribute(GATED_ATTR, '1');
      } else if (s.el.hasAttribute(GATED_ATTR)) {
        s.el.removeAttribute(GATED_ATTR);
      }
    });
    metrics.gateTotal = scored.length;
    metrics.gateMarked = chosen.size;
    ef.lastGateThreshold = thr;
  }

  function applyAllDom() {
    refreshLineMeta();
    applyDepthAttrs();
    applyKasure();
    if (state.foldback) applyFoldback(ef.lastFoldThreshold >= 0 ? ef.lastFoldThreshold : FOLD_BASE);
    else {
      clearAttr(FOLD_ATTR);
      metrics.foldMarked = 0;
      metrics.foldTotal = 0;
      metrics.foldRate = 0;
      ef.lastFoldThreshold = -1;
    }
    if (state.gate) applyGate(ef.lastGateThreshold >= 0 ? ef.lastGateThreshold : 0.3);
    else {
      clearAttr(GATED_ATTR);
      metrics.gateTotal = 0;
      metrics.gateMarked = 0;
      ef.lastGateThreshold = -1;
    }
    if (state.ott && state.ef.maps.ott) applyEfMaps();
    ef.dirty = true;
  }

  function scheduleApply() {
    if (applyTimer) return;
    applyTimer = window.setTimeout(() => {
      applyTimer = 0;
      applyAllDom();
    }, 110);
  }

  /* ---------- EF エンジン（無音・テキスト制御） ---------- */
  function computeCarrier() {
    const lines = document.querySelectorAll('.lines .line');
    if (!lines.length) return 0;
    const vh = window.innerHeight || 900;
    const topEdge = 44;
    let sum = 0;
    let visible = 0;
    for (const line of lines) {
      let meta = lineMeta.get(line);
      if (!meta) {
        meta = computeLineMeta(line);
        lineMeta.set(line, meta);
      }
      const r = line.getBoundingClientRect();
      if (r.bottom <= topEdge || r.top >= vh || r.height <= 0) continue;
      const vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, topEdge)) / r.height;
      sum += meta.weight * vis;
      visible += 1;
    }
    if (!visible) return 0;
    const avg = sum / visible;
    return clamp01(Math.tanh(avg * 1.35 + sum / 36));
  }

  function decayTyping(now, dt) {
    while (typing.lastKeys.length && now - typing.lastKeys[0] > 1100) typing.lastKeys.shift();
    typing.transient *= Math.exp(-dt / 420);
    if (typing.transient < 0.001) typing.transient = 0;
  }

  function computeTyping() {
    const rate = typing.lastKeys.length / 7;
    return clamp01(Math.tanh(rate * 0.9 + typing.transient * 1.3));
  }

  function computePostFx() {
    const kas = state.kasure ? metrics.kasureRate : 0;
    const fold = state.foldback ? metrics.foldRate : 0;
    const yore = state.yore ? (state.ef.maps.yore ? ef.value : 0.7) : 0;
    const echo = state.echo ? clamp01(ef.echoActivity) : 0;
    return clamp01(Math.tanh(kas * 1.1 + fold * 1.4 + yore * 0.9 + echo * 1.0));
  }

  function applyEfMaps() {
    const maps = state.ef.maps;

    if (state.kasure) {
      if (maps.kasure) setKasureAmt(0.16 + ef.value * 0.84);
      else clearKasureAmt();
    } else {
      clearKasureAmt();
    }

    if (state.yore) {
      if (maps.yore) setYoreScale(1.2 + ef.value * 7.3);
      else setYoreScale(9);
    } else {
      setYoreScale(9);
    }

    if (state.foldback) {
      const thr = maps.foldback
        ? clamp(FOLD_BASE - Math.max(0, ef.value - 0.35) * 0.42, 0.92, FOLD_BASE)
        : FOLD_BASE;
      if (ef.lastFoldThreshold < 0 || Math.abs(thr - ef.lastFoldThreshold) > 0.025) applyFoldback(thr);
    }

    if (state.ott) {
      if (maps.ott) setOttAmt(0.15 + ef.value * 0.85);
      else clearOttAmt();
    } else {
      clearOttAmt();
    }

    if (state.gate) {
      const thr = 0.3 + (anyMapOn() ? ef.value * 0.36 : 0);
      if (ef.lastGateThreshold < 0 || Math.abs(thr - ef.lastGateThreshold) > 0.03) applyGate(thr);
    }
  }

  function updateEfReadout() {
    if (scopeEf) {
      const txt = 'OUT ' + ef.value.toFixed(2);
      if (scopeEf.textContent !== txt) scopeEf.textContent = txt;
    }
    const pct = Math.round(ef.value * 20) * 5;
    if (efMiniFill && pct !== ef.lastBarPct) {
      ef.lastBarPct = pct;
      efMiniFill.style.width = pct + '%';
    }
    CV_KEYS.forEach((key) => {
      const meter = pedalMeters[key];
      if (!meter) return;
      const active = !!state[key] && !!state.ef.maps[key];
      const w = active ? pct : 0;
      if (meterState[key] === w) return;
      meterState[key] = w;
      meter.fill.style.width = w + '%';
    });
  }

  function stepEf(dt, now) {
    decayTyping(now, dt);
    const carrier = computeCarrier();
    const typingVal = computeTyping();
    const postfx = computePostFx();
    let src = carrier;
    if (state.ef.source === 'typing') src = typingVal;
    else if (state.ef.source === 'postfx') src = postfx;

    let target = src;
    if (state.ef.mode === 'fb') {
      target = clamp01(Math.tanh(src + state.ef.fb * ef.value * (0.35 + 0.65 * postfx)));
    }

    const rising = target > ef.value;
    const riseMs = 40 + (1 - state.ef.rise) * 720;
    let fallMs = 60 + state.ef.fall * 1200;
    if (state.ef.maps.selfFall) fallMs *= 1 + ef.value * 3.5;
    const tau = Math.max(20, rising ? riseMs : fallMs);
    const alpha = 1 - Math.exp(-dt / tau);
    ef.value = clamp01(ef.value + (target - ef.value) * alpha);
    ef.src = src;
    ef.carrier = carrier;
    ef.typing = typingVal;
    ef.postfx = postfx;
    ef.effectiveRiseMs = riseMs;
    ef.effectiveFallMs = fallMs;
    ef.lastValue = ef.value;

    ef.hist.push(ef.value);
    ef.hist.shift();
    ef.trans.push(clamp01(Math.max(typing.transient * 0.9, ef.keySpike)));
    ef.trans.shift();
    ef.keySpike *= Math.exp(-dt / 140);
    if (ef.keySpike < 0.002) ef.keySpike = 0;
    if (ef.echoActivity > 0.001) ef.echoActivity *= Math.exp(-dt / 1100);
    else ef.echoActivity = 0;

    applyEfMaps();
    updateEfReadout();

    if (state.open) {
      if (!reduceMotion.matches || ef.dirty) {
        drawScope();
        ef.dirty = false;
      }
    }
  }

  function shouldRun() {
    return (
      state.open ||
      state.yore ||
      state.kasure ||
      state.foldback ||
      state.ott ||
      state.bouncy ||
      state.echo ||
      state.gate
    );
  }

  function tick(now) {
    ef.raf = 0;
    if (!shouldRun() || document.hidden) {
      ef.running = false;
      return;
    }
    if (now - ef.last >= EF_TICK_MS) {
      const dt = Math.min(240, Math.max(16, now - ef.last));
      ef.last = now;
      stepEf(dt, now);
    }
    ef.raf = window.requestAnimationFrame(tick);
    ef.running = true;
  }

  function startLoop() {
    if (ef.raf) return;
    ef.last = performance.now();
    ef.running = true;
    ef.raf = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (ef.raf) window.cancelAnimationFrame(ef.raf);
    ef.raf = 0;
    ef.running = false;
  }

  function updateLoop() {
    if (shouldRun() && !document.hidden) startLoop();
    else stopLoop();
  }

  /* ---------- 操作トランジェント観測（passive・入力イベントを奪わない） ---------- */
  let lastScrollY = window.scrollY || 0;
  let lastMoveAt = 0;
  let lastMouseX = 0;
  let lastMouseY = 0;

  function isCosenseSuggestionOpen() {
    const nodes = document.querySelectorAll('scrapbox-select-suggestion, .quick-search, .popup-menu, .dropdown-menu.open, .dropdown-menu.show');
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      return true;
    }
    return false;
  }

  function handleKeydown(ev) {
    const now = performance.now();
    if (shouldRun()) {
      typing.lastKeys.push(now);
      if (typing.lastKeys.length > 40) typing.lastKeys.shift();
      typing.transient = Math.min(1.4, typing.transient + 0.38);
      ef.keySpike = 1;
      ef.dirty = true;
    }
    const t = ev.target;
    const active = document.activeElement;
    const inDock = !!(t && t.closest && t.closest('#crapbox-toy-dock'));
    const activeInDock = !!(active && active.closest && active.closest('#crapbox-toy-dock'));
    const inEditor =
      (!inDock && t && t.closest && !!t.closest('.editor')) ||
      (!inDock && t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) ||
      (!activeInDock &&
        active &&
        (active.id === 'text-input' ||
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable ||
          (active.closest && !!active.closest('.editor'))));
    if (ev.key === 'Escape') {
      hideBouncy();
      if (state.open && !inEditor && !isCosenseSuggestionOpen()) {
        setOpen(false);
        if (toggleBtn) toggleBtn.focus();
      }
    }
    if (inEditor && state.ott) {
      const cl = document.querySelector('.editor .lines .line.cursor-line') || document.querySelector('.lines .line.cursor-line');
      if (cl) {
        cl.setAttribute(KEYFLASH_ATTR, '1');
        window.clearTimeout(keyflashTimer);
        keyflashTimer = window.setTimeout(() => {
          document.querySelectorAll('[' + KEYFLASH_ATTR + ']').forEach((el) => el.removeAttribute(KEYFLASH_ATTR));
        }, 130);
      }
      if (dock) {
        dock.setAttribute('data-keyflash', '1');
        window.clearTimeout(dockFlashTimer);
        dockFlashTimer = window.setTimeout(() => {
          if (dock) dock.removeAttribute('data-keyflash');
        }, 90);
      }
    }
  }

  function handleScroll() {
    const y = window.scrollY || 0;
    const dy = Math.abs(y - lastScrollY);
    lastScrollY = y;
    if (dy > 0 && shouldRun()) {
      typing.transient = Math.min(1.4, typing.transient + Math.min(0.5, dy / 260));
      ef.keySpike = Math.max(ef.keySpike, Math.min(1, dy / 300));
      ef.dirty = true;
    }
    if (bouncyActive || (bouncyTip && !bouncyTip.hidden)) hideBouncy();
  }

  function handleMouseMove(ev) {
    if (!shouldRun()) {
      lastMouseX = ev.clientX;
      lastMouseY = ev.clientY;
      return;
    }
    const now = performance.now();
    if (now - lastMoveAt < 40) return;
    const dx = ev.clientX - lastMouseX;
    const dy = ev.clientY - lastMouseY;
    lastMoveAt = now;
    lastMouseX = ev.clientX;
    lastMouseY = ev.clientY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 4) return;
    typing.transient = Math.min(1.4, typing.transient + Math.min(0.16, dist * 0.0022));
    ef.dirty = true;
  }

  function handlePointerDown() {
    if (bouncyActive || (bouncyTip && !bouncyTip.hidden)) hideBouncy();
    if (!shouldRun()) return;
    typing.transient = Math.min(1.4, typing.transient + 0.15);
    ef.dirty = true;
  }

  /* ---------- BOUNCY：1-hop 跳ね覗き ---------- */
  const bouncyCache = new Map();
  const bouncyInflight = new Map();
  const bouncyMiss = new Map();
  const BOUNCY_MISS_MS = 30000;
  let bouncyTip = null;
  let bouncyTitleEl = null;
  let bouncyLinesEl = null;
  let bouncyActive = null;
  let bouncyTimer = 0;
  let bouncyReq = 0;
  let bouncyHoverCount = 0;

  function ensureBouncyTip() {
    if (bouncyTip) return bouncyTip;
    const tip = makeEl('div', '');
    tip.id = 'crapbox-bouncy-tip';
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');
    const bar = makeEl('div', 'cb-bouncy-bar');
    bar.appendChild(makeEl('span', '', 'BOUNCY 1-HOP'));
    bar.appendChild(makeEl('span', '', 'GET'));
    const body = makeEl('div', 'cb-bouncy-body');
    bouncyTitleEl = makeEl('p', 'cb-bouncy-title', '');
    bouncyLinesEl = makeEl('div', '');
    body.appendChild(bouncyTitleEl);
    body.appendChild(bouncyLinesEl);
    tip.appendChild(bar);
    tip.appendChild(body);
    document.body.appendChild(tip);
    bouncyTip = tip;
    return tip;
  }

  function linkInfo(link) {
    if (!link) return null;
    if (link.classList.contains('icon') || link.closest('.icon') || link.querySelector('img')) return null;
    if (link.hasAttribute('download')) return null;
    const href = link.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(javascript|mailto|tel):/i.test(href)) return null;
    let u;
    try {
      u = new URL(link.href, window.location.href);
    } catch (_err) {
      return null;
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.origin !== window.location.origin) return null;
    const segs = u.pathname.split('/').filter(Boolean);
    if (segs.length < 2 || segs[1] === 'search') return null;
    let project = segs[0];
    let title = '';
    try {
      project = decodeURIComponent(segs[0]);
      title = decodeURIComponent(segs.slice(1).join('/')).replace(/_/g, ' ').trim();
    } catch (_err) {
      return null;
    }
    const dp = link.getAttribute('data-page-title');
    if (dp && dp.trim()) title = dp.trim();
    if (!title || !project) return null;
    if (project !== detectProject()) return null;
    if (u.pathname === window.location.pathname) return null;
    if (title === detectTitle().trim()) return null;
    return { project, title };
  }

  function parseExcerpt(json, title) {
    const raw = Array.isArray(json.lines)
      ? json.lines.map((l) => (l && typeof l.text === 'string' ? l.text : ''))
      : Array.isArray(json.descriptions)
        ? json.descriptions
        : [];
    const out = [];
    for (let i = 0; i < raw.length && out.length < 3; i++) {
      let text = String(raw[i] || '').replace(/^\s+/, '');
      if (!text) continue;
      if (out.length === 0 && i === 0 && (text === title || text === json.title)) continue;
      text = text
        .replace(/\[([^\]]+)\.icon\]/g, '')
        .replace(/\[([^\]]+)\]/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) continue;
      if (out.length === 0 && (text === title || text === json.title)) continue;
      out.push(text.length > 64 ? text.slice(0, 63) + '…' : text);
    }
    return out;
  }

  function fetchExcerpt(project, title) {
    const key = project + '|' + title;
    const missAt = bouncyMiss.get(key);
    if (missAt) {
      if (Date.now() - missAt < BOUNCY_MISS_MS) return Promise.resolve({ title, lines: [], missing: true });
      bouncyMiss.delete(key);
    }
    if (bouncyCache.has(key)) {
      const v = bouncyCache.get(key);
      bouncyCache.delete(key);
      bouncyCache.set(key, v);
      return Promise.resolve(v);
    }
    if (bouncyInflight.has(key)) return bouncyInflight.get(key);
    const url =
      '/api/pages/v2/' +
      encodeURIComponent(project) +
      '/' +
      encodeURIComponent(title) +
      '?followRename=true';
    const p = window
      .fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then((res) => {
        if (res.status === 404) {
          const err = new Error('HTTP 404');
          err.status = 404;
          throw err;
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((json) => {
        const lines = parseExcerpt(json || {}, title);
        const data = { title: (json && json.title) || title, lines };
        if (!lines.length) {
          bouncyMiss.set(key, Date.now());
          bouncyCache.delete(key);
        } else {
          bouncyMiss.delete(key);
          bouncyCache.set(key, data);
          if (bouncyCache.size > BOUNCY_CACHE_MAX) {
            const first = bouncyCache.keys().next().value;
            bouncyCache.delete(first);
          }
        }
        bouncyInflight.delete(key);
        return data;
      })
      .catch((err) => {
        bouncyInflight.delete(key);
        if (err && err.status === 404) {
          bouncyMiss.set(key, Date.now());
          if (bouncyMiss.size > BOUNCY_CACHE_MAX) bouncyMiss.delete(bouncyMiss.keys().next().value);
        }
        throw err;
      });
    bouncyInflight.set(key, p);
    return p;
  }

  function bouncyDelay() {
    if (state.ef.maps.bouncy) return clamp(300 - ef.value * 140, 160, 300);
    return 180;
  }

  function shouldShowBouncy() {
    if (!state.ef.maps.bouncy) return true;
    const prob = 0.72 + clamp01(ef.value) * 0.28;
    return (bouncyHoverCount - 1) % 4 < Math.round(prob * 4);
  }

  function hideBouncyTipOnly() {
    if (!bouncyTip) return;
    bouncyTip.hidden = true;
    bouncyTip.classList.remove('is-pop');
  }

  function showBouncyTip(link, data) {
    if (!data || !Array.isArray(data.lines) || !data.lines.length) {
      hideBouncyTipOnly();
      return;
    }
    const tip = ensureBouncyTip();
    bouncyTitleEl.textContent = data.title;
    bouncyLinesEl.textContent = '';
    tip.classList.remove('is-empty');
    data.lines.forEach((text) => bouncyLinesEl.appendChild(makeEl('p', 'cb-bouncy-line', text)));
    tip.style.maxWidth = Math.max(120, Math.min(244, window.innerWidth - 16)) + 'px';
    tip.hidden = false;
    tip.classList.remove('is-pop');
    void tip.offsetWidth;
    if (!reduceMotion.matches) tip.classList.add('is-pop');
    const rect = link.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = rect.left + Math.min(rect.width / 2, 120) - tw / 2;
    const maxLeft = Math.max(8, vw - tw - 8);
    left = clamp(left, 8, maxLeft);
    let top = rect.bottom + 8;
    if (top + th > vh - 8) {
      const above = rect.top - th - 8;
      if (above >= 48) top = above;
      else top = rect.top > vh / 2 ? above : top;
    }
    const maxTop = Math.max(8, vh - th - 8);
    top = clamp(top, 8, maxTop);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function scheduleBouncy(link, info) {
    window.clearTimeout(bouncyTimer);
    const req = ++bouncyReq;
    const data = info || linkInfo(link);
    if (!data) return;
    bouncyHoverCount += 1;
    if (!shouldShowBouncy()) return;
    const delay = reduceMotion.matches ? Math.min(180, bouncyDelay()) : bouncyDelay();
    bouncyTimer = window.setTimeout(() => {
      if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
      fetchExcerpt(data.project, data.title)
        .then((res) => {
          if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
          if (!res || !Array.isArray(res.lines) || !res.lines.length) {
            hideBouncy();
            return;
          }
          showBouncyTip(link, res);
        })
        .catch(() => {
          if (req === bouncyReq && bouncyActive === link) hideBouncy();
        });
    }, delay);
  }

  function hideBouncy() {
    bouncyReq += 1;
    window.clearTimeout(bouncyTimer);
    bouncyTimer = 0;
    bouncyActive = null;
    hideBouncyTipOnly();
  }

  function handleBouncyOver(ev) {
    if (!state.bouncy) return;
    const t = ev.target;
    const link = t && t.closest ? t.closest('.lines a.page-link, .editor a.page-link') : null;
    if (!link) return;
    if (link === bouncyActive) return;
    if (ev.relatedTarget && link.contains(ev.relatedTarget)) return;
    const info = linkInfo(link);
    if (!info) {
      if (bouncyActive) hideBouncy();
      return;
    }
    window.clearTimeout(bouncyTimer);
    bouncyReq += 1;
    hideBouncyTipOnly();
    bouncyActive = link;
    scheduleBouncy(link, info);
  }

  function handleBouncyOut(ev) {
    const link = bouncyActive;
    if (!link) return;
    if (ev.target !== link && !link.contains(ev.target)) return;
    if (ev.relatedTarget && link.contains(ev.relatedTarget)) return;
    hideBouncy();
  }

  /* ---------- ECHO：残像ディレイ ---------- */
  let echoStack = null;
  let echoHist = [];

  function isArticleUrl(url) {
    if (typeof url !== 'string' || url.charAt(0) !== '/' || url.charAt(1) === '/') return false;
    try {
      const u = new URL(url, window.location.origin);
      if (u.origin !== window.location.origin) return false;
      const segs = u.pathname.split('/').filter(Boolean);
      if (segs.length < 2 || segs[1] === 'search') return false;
      const title = decodeURIComponent(segs.slice(1).join('/')).replace(/_/g, ' ').trim();
      return !!title;
    } catch (_err) {
      return false;
    }
  }

  function isArticleRoute() {
    const segs = window.location.pathname.split('/').filter(Boolean);
    if (segs.length < 2 || segs[1] === 'search') return false;
    return !!detectTitle().trim();
  }

  function normalizeEchoItem(item) {
    if (!item || typeof item !== 'object') return null;
    if (typeof item.url !== 'string' || typeof item.title !== 'string') return null;
    const title = item.title.trim();
    if (!title || !isArticleUrl(item.url)) return null;
    return {
      title: title.slice(0, 120),
      line: typeof item.line === 'string' ? item.line.slice(0, 100) : '',
      url: item.url,
    };
  }

  function currentPageSnapshot() {
    if (!isArticleRoute()) return null;
    const title = detectTitle().trim();
    if (!title) return null;
    let line = '';
    const lines = document.querySelectorAll('.lines .line:not(.line-title)');
    for (const l of lines) {
      const t = cleanText(l);
      if (t.length >= 2 && !/^from\s+\d{4}\/\d{2}\/\d{2}$/.test(t)) {
        line = t;
        break;
      }
    }
    return { title: title.slice(0, 120), line: line.slice(0, 100), url: window.location.pathname };
  }

  function ensureEchoStack() {
    if (echoStack) return echoStack;
    echoStack = makeEl('div', '');
    echoStack.id = 'crapbox-echo-stack';
    echoStack.setAttribute('aria-label', 'ECHO：直前に見たページ');
    echoStack.hidden = true;
    document.body.appendChild(echoStack);
    return echoStack;
  }

  function placeEchoStack() {
    if (!echoStack) return;
    const anchor = document.querySelector('.page') || document.querySelector('.page-list');
    const anchorRect = anchor ? anchor.getBoundingClientRect() : null;
    if (anchorRect) {
      const leftGap = Math.floor(anchorRect.left);
      if (leftGap >= 120) {
        echoStack.style.left = '10px';
        echoStack.style.right = 'auto';
        echoStack.style.top = '54px';
        echoStack.style.bottom = 'auto';
        echoStack.style.maxWidth = Math.min(200, leftGap - 20) + 'px';
        return;
      }
    }
    echoStack.style.left = 'auto';
    echoStack.style.right = '12px';
    echoStack.style.top = 'auto';
    echoStack.style.bottom = '56px';
    echoStack.style.maxWidth = 'min(200px, calc(100vw - 24px))';
  }

  function renderEcho() {
    const stack = ensureEchoStack();
    const show = !!state.echo && echoHist.length > 0;
    stack.textContent = '';
    stack.hidden = !show;
    if (!show) {
      placeEchoStack();
      return;
    }
    echoHist.slice(0, 3).forEach((item, idx) => {
      const a = makeEl('a', 'cb-echo-item');
      a.href = item.url;
      a.setAttribute('data-cb-echo', '-' + (idx + 1));
      a.setAttribute('aria-label', 'ECHO -' + (idx + 1) + '：' + item.title + ' へ戻る');
      const detail = item.title + (item.line ? ' — ' + item.line : '');
      a.title = detail;
      a.appendChild(makeEl('span', 'cb-echo-tag', 'ECHO -' + (idx + 1)));
      a.appendChild(makeEl('span', 'cb-echo-text', detail));
      stack.appendChild(a);
    });
    placeEchoStack();
  }

  function initEchoRoute() {
    const cur = currentPageSnapshot();
    const rawHist = loadJsonSession(ECHO_HIST_KEY);
    let hist = Array.isArray(rawHist) ? rawHist.map(normalizeEchoItem).filter(Boolean) : [];
    let last = normalizeEchoItem(loadJsonSession(ECHO_LAST_KEY));
    if (!cur) {
      const seen = new Set();
      echoHist = hist.filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      }).slice(0, 3);
      renderEcho();
      return;
    }
    if (last && last.url !== cur.url && last.title) {
      hist = [last, ...hist.filter((item) => item.url !== last.url && item.url !== cur.url)];
      ef.echoActivity = 1;
    }
    const seen = new Set([cur.url]);
    hist = hist.filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    }).slice(0, 3);
    saveJsonSession(ECHO_HIST_KEY, hist);
    saveJsonSession(ECHO_LAST_KEY, cur);
    echoHist = hist;
    renderEcho();
  }

  /* ---------- 状態の適用 ---------- */
  function saveEf() {
    savePref(STORE.ef, JSON.stringify(state.ef));
  }

  function setTheme(next, persist) {
    state.theme = next === 'fors' ? 'fors' : 'manila';
    root.setAttribute('data-crapbox-theme', state.theme);
    if (persist) savePref(STORE.theme, state.theme);
    readPalette();
    if (state.open) drawScope();
    drawWalkerPlate();
    syncUi();
  }

  function setFx(key, on, persist) {
    if (!(key in FX_ATTR)) return;
    state[key] = !!on;
    if (state[key]) {
      state.bypass = false;
      root.setAttribute(FX_ATTR[key], 'on');
    } else root.removeAttribute(FX_ATTR[key]);
    if (!state[key] && key in state.ef.maps && state.ef.maps[key]) {
      state.ef.maps[key] = false;
      saveEf();
    }
    if (persist) savePref(STORE[key], state[key] ? 'on' : 'off');

    if (key === 'kasure') {
      clearKasureAmt();
      applyKasure();
      if (state.kasure) applyEfMaps();
    } else if (key === 'foldback') {
      if (state.foldback) {
        applyFoldback(FOLD_BASE);
        applyEfMaps();
      } else {
        clearAttr(FOLD_ATTR);
        metrics.foldTotal = 0;
        metrics.foldMarked = 0;
        metrics.foldRate = 0;
        ef.lastFoldThreshold = -1;
      }
    } else if (key === 'ott') {
      applyDepthAttrs();
      if (!state.ott) {
        clearAttr(DEPTH_ATTR);
        clearOttAmt();
        root.removeAttribute(KEYFLASH_ATTR);
      } else {
        applyEfMaps();
      }
    } else if (key === 'gate') {
      if (state.gate) applyGate(0.3);
      else {
        clearAttr(GATED_ATTR);
        metrics.gateTotal = 0;
        metrics.gateMarked = 0;
        ef.lastGateThreshold = -1;
      }
    } else if (key === 'yore') {
      if (state.yore) applyEfMaps();
      else setYoreScale(9);
    } else if (key === 'bouncy') {
      if (!state.bouncy) hideBouncy();
    } else if (key === 'echo') {
      renderEcho();
    }
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  function handleMapChange(key) {
    const maps = state.ef.maps;
    if (key === 'kasure' && !maps.kasure) clearKasureAmt();
    if (key === 'yore' && !maps.yore) setYoreScale(9);
    if (key === 'foldback' && !maps.foldback && state.foldback) applyFoldback(FOLD_BASE);
    if (key === 'ott' && !maps.ott) clearOttAmt();
    if (key === 'bouncy' && !maps.bouncy) hideBouncy();
    if (maps[key]) applyEfMaps();
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  /* ---------- 引き返す（ランダムジャンプ） ---------- */
  function flashScreen() {
    if (reduceMotion.matches) return;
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
    nudgeWalkerDash();

    let target;
    try {
      target = await chooseJumpTarget();
    } catch (_err) {
      finishJumping();
      setMessage('HIKIKAESU: GET 失敗（再試行）');
      return;
    }

    lastJump = target;
    const remain = reduceMotion.matches ? 0 : Math.max(0, 120 - (performance.now() - jumpingStartedAt));
    jumpingTimer = window.setTimeout(() => {
      window.location.href = target.url;
    }, remain);
  }

  /* ---------- TOY FX ミニスキフ（ユーロラック／ペダルボード） ---------- */
  const FX_ORDER = ['bouncy', 'echo', 'gate', 'kasure', 'yore', 'foldback', 'ott'];
  const SOURCE_LABEL = { carrier: 'CARRIER', typing: 'TRIG', postfx: 'POST' };
  const PRESETS = [
    {
      id: 'crunch',
      label: '01 CRUNCH',
      fx: ['kasure', 'ott'],
      maps: ['kasure', 'ott'],
      source: 'typing',
      mode: 'ff',
    },
    {
      id: 'fold',
      label: '02 FOLD',
      fx: ['foldback', 'kasure'],
      maps: ['foldback', 'kasure'],
      source: 'carrier',
      mode: 'ff',
    },
    {
      id: '1hop',
      label: '03 1-HOP',
      fx: ['bouncy', 'echo', 'gate'],
      maps: [],
      source: 'carrier',
      mode: 'ff',
    },
    {
      id: 'self',
      label: '04 SELF',
      fx: ['yore', 'kasure'],
      maps: ['yore', 'kasure', 'selfFall'],
      source: 'postfx',
      mode: 'fb',
      fb: 0.72,
    },
  ];
  const PRESET_ALIAS = { 'kasure-ott': 'crunch', foldback: 'fold', bouncy: '1hop', chaos: 'self' };

  let dock = null;
  let toggleBtn = null;
  let toggleLed = null;
  let panelEl = null;
  let clockEl = null;
  let caretEl = null;
  let efMiniFill = null;
  let messageEl = null;
  let jumpBtn = null;
  let bypassBtn = null;
  let modeBtn = null;
  let selfBtn = null;
  let cvOutEl = null;
  let fbRow = null;
  let fbInput = null;
  const controls = {};
  const sourceBtns = {};
  const rangeInputs = {};
  const rangeOuts = {};
  const cvBtns = {};
  const presetBtns = {};
  const pedalMeters = {};
  const meterState = {};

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

  function cvDestNames() {
    return CV_DEST_ORDER.filter((k) => state.ef.maps[k]).map((k) => CV_NAME[k]);
  }

  function activePresetId() {
    for (const p of PRESETS) {
      if (state.ef.source !== p.source || state.ef.mode !== p.mode) continue;
      let match = true;
      for (const k of FX_ORDER) {
        if (!!state[k] !== p.fx.includes(k)) {
          match = false;
          break;
        }
      }
      if (match) {
        for (const k of ALL_MAP_KEYS) {
          if (!!state.ef.maps[k] !== p.maps.includes(k)) {
            match = false;
            break;
          }
        }
      }
      if (match) return p.id;
    }
    return '';
  }

  function applyPreset(id) {
    const preset = PRESETS.find((p) => p.id === (PRESET_ALIAS[id] || id));
    if (!preset) return;
    state.bypass = false;
    ALL_MAP_KEYS.forEach((k) => {
      state.ef.maps[k] = false;
    });
    FX_ORDER.forEach((k) => {
      setFx(k, preset.fx.includes(k), true);
    });
    preset.maps.forEach((k) => {
      state.ef.maps[k] = true;
    });
    state.ef.source = preset.source;
    state.ef.mode = preset.mode;
    if (typeof preset.fb === 'number') state.ef.fb = preset.fb;
    if (!state.ef.maps.bouncy) hideBouncy();
    saveEf();
    applyEfMaps();
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  function allOff() {
    state.bypass = false;
    FX_ORDER.forEach((k) => {
      setFx(k, false, true);
    });
    ALL_MAP_KEYS.forEach((k) => {
      state.ef.maps[k] = false;
    });
    state.ef.mode = 'ff';
    saveEf();
    applyEfMaps();
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  function setBypass(on) {
    if (!on) {
      state.bypass = false;
      syncUi();
      return;
    }
    state.bypass = true;
    FX_ORDER.forEach((k) => {
      setFx(k, false, true);
    });
    ALL_MAP_KEYS.forEach((k) => {
      state.ef.maps[k] = false;
    });
    state.ef.mode = 'ff';
    hideBouncy();
    saveEf();
    applyEfMaps();
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  function setMap(key, on) {
    if (!(key in state.ef.maps)) return;
    state.ef.maps[key] = !!on;
    if (state.ef.maps[key]) {
      state.bypass = false;
      if (key !== 'selfFall' && !state[key]) {
        setFx(key, true, true);
      }
    }
    saveEf();
    handleMapChange(key);
  }

  function toggleCvJack(key) {
    if (!(key in state.ef.maps)) return;
    if (state.ef.maps[key]) {
      setMap(key, false);
      return;
    }
    state.bypass = false;
    state.ef.maps[key] = true;
    if (!state[key]) {
      setFx(key, true, true);
    }
    saveEf();
    handleMapChange(key);
  }

  function makeSegButton(attr, value, label, title, store) {
    const btn = makeEl('button', 'cb-seg-btn', label);
    btn.type = 'button';
    btn.setAttribute(attr, value);
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', title);
    btn.title = title;
    store[value] = btn;
    return btn;
  }

  function makeFaderInput(key, aria, value) {
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'cb-range';
    input.min = '0';
    input.max = '100';
    input.step = '1';
    input.setAttribute('data-cb-range', key);
    input.setAttribute('aria-label', aria);
    input.title = aria;
    input.value = String(Math.round(value * 100));
    rangeInputs[key] = input;
    return input;
  }

  function makeFader(key, label, value) {
    const col = makeEl('div', 'cb-fader');
    col.setAttribute('data-range-row', key);
    const top = makeEl('div', 'cb-fader-top');
    top.appendChild(makeEl('span', 'cb-fader-label', label));
    const out = makeEl('span', 'cb-fader-val', String(Math.round(value * 100)));
    top.appendChild(out);
    col.appendChild(top);
    col.appendChild(makeFaderInput(key, label + ' エンベロープ', value));
    rangeOuts[key] = out;
    return col;
  }

  function updateClock() {
    if (!clockEl) return;
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    clockEl.textContent = hh + ':' + mm;
  }

  function syncUi() {
    if (!toggleBtn) return;
    const isFors = state.theme === 'fors';
    controls.theme.btn.setAttribute('aria-pressed', isFors ? 'true' : 'false');

    FX_ORDER.forEach((key) => {
      const c = controls[key];
      if (!c) return;
      const on = !!state[key];
      c.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const pm = pedalMeters[key];
      if (pm) {
        const active = on && !!state.ef.maps[key];
        pm.row.setAttribute('data-cv-active', active ? '1' : '0');
        if (!active && meterState[key] !== 0) {
          meterState[key] = 0;
          pm.fill.style.width = '0%';
        }
      }
    });

    CV_KEYS.forEach((k) => {
      if (cvBtns[k]) cvBtns[k].setAttribute('aria-pressed', state.ef.maps[k] ? 'true' : 'false');
    });
    if (selfBtn) selfBtn.setAttribute('aria-pressed', state.ef.maps.selfFall ? 'true' : 'false');

    const dests = cvDestNames();
    if (cvOutEl) {
      const txt = dests.length ? dests.join(' · ') : 'UNPATCHED';
      if (cvOutEl.textContent !== txt) cvOutEl.textContent = txt;
      cvOutEl.title = txt;
      cvOutEl.setAttribute('data-empty', dests.length ? '0' : '1');
    }

    const activePreset = activePresetId();
    Object.keys(presetBtns).forEach((id) => {
      presetBtns[id].setAttribute('aria-pressed', id === activePreset ? 'true' : 'false');
    });

    Object.keys(sourceBtns).forEach((k) => {
      sourceBtns[k].setAttribute('aria-pressed', state.ef.source === k ? 'true' : 'false');
    });

    const fbOn = state.ef.mode === 'fb';
    if (modeBtn) {
      modeBtn.setAttribute('aria-pressed', fbOn ? 'true' : 'false');
      modeBtn.setAttribute('data-mode', fbOn ? 'fb' : 'ff');
    }

    ['rise', 'fall', 'fb'].forEach((key) => {
      const v = Math.round(state.ef[key] * 100);
      if (rangeInputs[key]) rangeInputs[key].value = String(v);
      if (rangeOuts[key]) rangeOuts[key].textContent = String(v);
    });
    if (fbRow) fbRow.setAttribute('data-disabled', fbOn ? 'false' : 'true');
    if (fbInput) fbInput.disabled = !fbOn;

    if (bypassBtn) bypassBtn.setAttribute('aria-pressed', state.bypass ? 'true' : 'false');

    const anyOn = FX_ORDER.some((k) => state[k]) || !!state.ef.maps.selfFall;
    if (toggleLed) toggleLed.classList.toggle('is-on', anyOn);
    toggleBtn.setAttribute('data-any-on', anyOn ? '1' : '0');
    toggleBtn.setAttribute('aria-expanded', state.open ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', state.open ? 'FX RACK を閉じる' : 'FX RACK を開く');
    caretEl.textContent = state.open ? '−' : '+';
    if (panelEl) panelEl.hidden = !state.open;

    if (jumpBtn) {
      jumpBtn.disabled = state.jumping;
      jumpBtn.setAttribute('aria-busy', state.jumping ? 'true' : 'false');
    }
    if (walkerEl) walkerEl.setAttribute('data-jumping', state.jumping ? '1' : '0');
    updateEfReadout();
  }

  function setOpen(open) {
    state.open = !!open;
    if (state.open) {
      ef.dirty = true;
      drawWalkerPlate();
      drawScope();
      updateEfReadout();
    } else {
      hideBouncy();
    }
    updateLoop();
    syncUi();
  }

  function mountDock() {
    if (document.getElementById('crapbox-toy-dock')) return;

    dock = makeEl('div', '');
    dock.id = 'crapbox-toy-dock';
    dock.setAttribute('role', 'region');
    dock.setAttribute('aria-label', 'FX RACK');

    toggleBtn = makeEl('button', 'cb-dock-toggle');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-controls', 'crapbox-toy-panel');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleLed = makeEl('span', 'cb-dock-led');
    toggleLed.setAttribute('aria-hidden', 'true');
    const title = makeEl('span', 'cb-dock-title', 'FX RACK');
    const efMini = makeEl('span', 'cb-dock-ef');
    efMini.setAttribute('aria-hidden', 'true');
    efMiniFill = makeEl('span', 'cb-dock-ef-fill');
    efMini.appendChild(efMiniFill);
    clockEl = makeEl('span', 'cb-dock-clock', '--:--');
    clockEl.setAttribute('aria-label', '現在時刻');
    caretEl = makeEl('span', 'cb-dock-caret', '+');
    caretEl.setAttribute('aria-hidden', 'true');
    toggleBtn.appendChild(toggleLed);
    toggleBtn.appendChild(title);
    toggleBtn.appendChild(efMini);
    toggleBtn.appendChild(clockEl);
    toggleBtn.appendChild(caretEl);
    toggleBtn.addEventListener('click', () => setOpen(!state.open));

    panelEl = makeEl('div', 'cb-dock-panel');
    panelEl.id = 'crapbox-toy-panel';
    panelEl.hidden = true;

    const skiff = makeEl('div', 'cb-skiff');
    ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
      const screw = makeEl('span', 'cb-screw cb-screw-' + pos, '⊕');
      screw.setAttribute('aria-hidden', 'true');
      skiff.appendChild(screw);
    });

    /* スキッフトップバー：FX SKIFF ＋ FORS ＋ BYPASS（歩く人と引き返すは独立プレートへ分離） */
    const top = makeEl('div', 'cb-skiff-top');
    top.appendChild(makeEl('span', 'cb-skiff-title', 'FX SKIFF'));

    const themeBtn = makeEl('button', 'cb-tgl cb-fors');
    themeBtn.type = 'button';
    themeBtn.setAttribute('data-cb-switch', 'theme');
    themeBtn.setAttribute('aria-pressed', 'false');
    themeBtn.setAttribute('aria-label', 'FORS 盤へ切替');
    themeBtn.title = 'FORS 盤（マスタード盤 ⇄ アルミ灰盤）';
    const themeLed = makeEl('span', 'cb-tgl-led');
    themeLed.setAttribute('aria-hidden', 'true');
    themeBtn.appendChild(themeLed);
    themeBtn.appendChild(document.createTextNode('FORS'));
    controls.theme = { btn: themeBtn };
    themeBtn.addEventListener('click', () => setTheme(state.theme === 'fors' ? 'manila' : 'fors', true));

    bypassBtn = makeEl('button', 'cb-bypass', 'BYPASS');
    bypassBtn.type = 'button';
    bypassBtn.setAttribute('data-cb-bypass', '1');
    bypassBtn.setAttribute('aria-pressed', 'false');
    bypassBtn.setAttribute('aria-label', 'BYPASS：全 FX・CV パッチ・FB を一括バイパス');
    bypassBtn.title = 'BYPASS：全 FX・CV パッチ・FB を一括バイパス';
    bypassBtn.addEventListener('click', () => {
      if (state.bypass) setBypass(false);
      else setBypass(true);
    });

    top.appendChild(themeBtn);
    top.appendChild(bypassBtn);
    skiff.appendChild(top);

    /* PATCH：1クリック・プリセット4連 */
    const patch = makeEl('section', 'cb-patch');
    patch.setAttribute('aria-label', 'PATCH');
    const patchHead = makeEl('div', 'cb-row-head');
    patchHead.appendChild(makeEl('span', 'cb-row-title', 'PATCH'));
    patchHead.appendChild(makeEl('span', 'cb-row-sub', 'BANK 01–04'));
    patch.appendChild(patchHead);
    const banks = makeEl('div', 'cb-banks');
    banks.setAttribute('role', 'group');
    banks.setAttribute('aria-label', 'PATCH プリセット');
    PRESETS.forEach((p) => {
      const b = makeEl('button', 'cb-bank', p.label);
      b.type = 'button';
      b.setAttribute('data-cb-preset', p.id);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', p.label + ' パッチ');
      b.title = p.label + '：' + SOURCE_LABEL[p.source] + ' → ' + p.fx.map((k) => k.toUpperCase()).join(' + ');
      b.addEventListener('click', () => applyPreset(p.id));
      presetBtns[p.id] = b;
      banks.appendChild(b);
    });
    patch.appendChild(banks);
    skiff.appendChild(patch);

    /* MOD // ENV FOLLOWER */
    const mod = makeEl('section', 'cb-mod');
    mod.setAttribute('aria-label', 'MOD // ENV FOLLOWER');
    const modHead = makeEl('div', 'cb-mod-head');
    modHead.appendChild(makeEl('span', 'cb-mod-title', 'MOD // ENV FOLLOWER'));
    scopeEf = makeEl('span', 'cb-mod-out', 'OUT 0.00');
    modHead.appendChild(scopeEf);
    mod.appendChild(modHead);

    scopeCanvas = document.createElement('canvas');
    scopeCanvas.className = 'cb-scope-canvas';
    scopeCanvas.id = 'crapbox-ef-scope';
    scopeCanvas.width = 288;
    scopeCanvas.height = 38;
    scopeCanvas.setAttribute('role', 'img');
    scopeCanvas.setAttribute('aria-label', 'CV OUT の 1-bit オシロスコープ');
    mod.appendChild(scopeCanvas);

    const srcRow = makeEl('div', 'cb-src-row');
    srcRow.appendChild(makeEl('span', 'cb-mini-label', 'SRC'));
    const srcSeg = makeEl('div', 'cb-seg');
    srcSeg.setAttribute('role', 'group');
    srcSeg.setAttribute('aria-label', 'SRC');
    [
      ['carrier', 'CARRIER', 'CARRIER：視界テキストの密度'],
      ['typing', 'TRIG', 'TRIG：打鍵・スクロール'],
      ['postfx', 'POST', 'POST：FX 後の出力'],
    ].forEach(([key, label, title]) => {
      const b = makeSegButton('data-cb-source', key, label, title, sourceBtns);
      b.addEventListener('click', () => {
        state.ef.source = key;
        saveEf();
        ef.dirty = true;
        syncUi();
      });
      srcSeg.appendChild(b);
    });
    srcRow.appendChild(srcSeg);
    mod.appendChild(srcRow);

    const faders = makeEl('div', 'cb-faders');
    faders.setAttribute('role', 'group');
    faders.setAttribute('aria-label', 'ENV');
    faders.appendChild(makeFader('rise', 'RISE', state.ef.rise));
    faders.appendChild(makeFader('fall', 'FALL', state.ef.fall));

    fbRow = makeEl('div', 'cb-fader');
    fbRow.setAttribute('data-range-row', 'fb');
    const fbTop = makeEl('div', 'cb-fader-top');
    fbTop.appendChild(makeEl('span', 'cb-fader-label', 'FB'));
    modeBtn = makeEl('button', 'cb-mode-btn', 'FF/FB');
    modeBtn.type = 'button';
    modeBtn.setAttribute('data-cb-mode', '1');
    modeBtn.setAttribute('aria-pressed', 'false');
    modeBtn.setAttribute('aria-label', 'FF / FB トグル：FB で OUT を FALL へ再帰');
    modeBtn.title = 'FF / FB トグル：FB で OUT を FALL へ再帰';
    modeBtn.addEventListener('click', () => {
      state.ef.mode = state.ef.mode === 'fb' ? 'ff' : 'fb';
      saveEf();
      ef.dirty = true;
      updateLoop();
      syncUi();
    });
    fbTop.appendChild(modeBtn);
    const fbOut = makeEl('span', 'cb-fader-val', String(Math.round(state.ef.fb * 100)));
    fbTop.appendChild(fbOut);
    fbRow.appendChild(fbTop);
    fbInput = makeFaderInput('fb', 'FB フィードバック量', state.ef.fb);
    fbRow.appendChild(fbInput);
    rangeOuts.fb = fbOut;
    faders.appendChild(fbRow);
    mod.appendChild(faders);

    const cvRow = makeEl('div', 'cb-cv-row');
    const cvOut = makeEl('div', 'cb-cv-out');
    cvOut.appendChild(makeEl('span', 'cb-cv-label', 'CV OUT ──▶'));
    cvOutEl = makeEl('span', 'cb-cv-dest', 'UNPATCHED');
    cvOutEl.setAttribute('data-empty', '1');
    cvOut.appendChild(cvOutEl);
    selfBtn = makeEl('button', 'cb-self-btn');
    selfBtn.type = 'button';
    selfBtn.setAttribute('data-cb-self', '1');
    selfBtn.setAttribute('aria-pressed', 'false');
    selfBtn.setAttribute('aria-label', 'SELF：OUT を自身の FALL へ再帰パッチ');
    selfBtn.title = 'SELF：OUT を自身の FALL へ再帰パッチ';
    const selfLed = makeEl('span', 'cb-led');
    selfLed.setAttribute('aria-hidden', 'true');
    selfBtn.appendChild(selfLed);
    selfBtn.appendChild(makeEl('span', '', '◎ SELF'));
    selfBtn.addEventListener('click', () => {
      setMap('selfFall', !state.ef.maps.selfFall);
    });
    cvRow.appendChild(cvOut);
    cvRow.appendChild(selfBtn);
    mod.appendChild(cvRow);
    skiff.appendChild(mod);

    /* FX CHAIN：MIDI FX (3) → AUDIO FX (4) の縦列ペダルボード */
    const chain = makeEl('section', 'cb-chain');
    chain.setAttribute('aria-label', 'FX CHAIN');
    const chainHead = makeEl('div', 'cb-chain-head');
    chainHead.appendChild(makeEl('span', 'cb-chain-title', 'FX CHAIN'));
    chainHead.appendChild(makeEl('span', 'cb-chain-path', 'MIDI → AUDIO'));
    chain.appendChild(chainHead);

    const addGroup = (label, defs) => {
      chain.appendChild(makeEl('div', 'cb-chain-sec', label));
      const group = makeEl('div', 'cb-chain-group');
      defs.forEach(([key, name, tag, hasCv]) => {
        const row = makeEl('div', 'cb-pedal');
        row.setAttribute('data-cb-pedal', key);
        const sw = makeEl('button', 'cb-pedal-sw');
        sw.type = 'button';
        sw.setAttribute('data-cb-switch', key);
        sw.setAttribute('aria-pressed', 'false');
        sw.setAttribute('aria-label', name + ' / ' + tag + ' ペダル ON/OFF');
        sw.title = name + ' / ' + tag;
        const ledEl = makeEl('span', 'cb-pedal-led');
        ledEl.setAttribute('aria-hidden', 'true');
        sw.appendChild(ledEl);
        sw.appendChild(makeEl('span', 'cb-pedal-name', name));
        sw.appendChild(makeEl('span', 'cb-pedal-tag', tag));
        const meter = makeEl('span', 'cb-pedal-meter');
        meter.setAttribute('aria-hidden', 'true');
        const fill = makeEl('span', 'cb-pedal-meter-fill');
        meter.appendChild(fill);
        sw.appendChild(meter);
        sw.addEventListener('click', () => {
          state.bypass = false;
          setFx(key, !state[key], true);
        });
        row.appendChild(sw);
        if (hasCv) {
          const jack = makeEl('button', 'cb-jack');
          jack.type = 'button';
          jack.setAttribute('data-cb-cv', key);
          jack.setAttribute('aria-pressed', 'false');
          jack.setAttribute('aria-label', name + ' CV IN ジャック');
          jack.title = 'CV IN ── ' + name + '（クリックでパッチ／解除）';
          const glyph = makeEl('span', 'cb-jack-glyph', '◎');
          glyph.setAttribute('aria-hidden', 'true');
          jack.appendChild(glyph);
          jack.appendChild(makeEl('span', 'cb-jack-txt', 'CV'));
          jack.addEventListener('click', () => toggleCvJack(key));
          row.appendChild(jack);
          cvBtns[key] = jack;
        } else {
          const tap = makeEl('span', 'cb-tap', '3-TAP');
          tap.setAttribute('aria-hidden', 'true');
          row.appendChild(tap);
        }
        pedalMeters[key] = { row, fill };
        controls[key] = { btn: sw };
        group.appendChild(row);
      });
      chain.appendChild(group);
    };
    addGroup('MIDI FX (3)', [
      ['bouncy', 'BOUNCE', '1-HOP', true],
      ['echo', 'ECHO', 'DELAY', false],
      ['gate', 'GATE', 'THRESH', true],
    ]);
    addGroup('AUDIO FX (4)', [
      ['kasure', 'KASURE', 'CRUNCH', true],
      ['yore', 'EROSION', 'WOBBLE', true],
      ['foldback', 'FOLDBACK', 'INVERT', true],
      ['ott', 'OTT', 'COMP', true],
    ]);
    skiff.appendChild(chain);

    messageEl = makeEl('p', 'cb-dock-msg', '');
    messageEl.setAttribute('role', 'status');
    messageEl.setAttribute('aria-live', 'polite');
    messageEl.hidden = true;
    skiff.appendChild(messageEl);

    panelEl.appendChild(skiff);

    /* イベント（ENV フェーダー） */
    ['rise', 'fall', 'fb'].forEach((key) => {
      rangeInputs[key].addEventListener('input', () => {
        const v = Number(rangeInputs[key].value);
        if (!Number.isFinite(v)) return;
        state.ef[key] = clamp01(v / 100);
        if (rangeOuts[key]) rangeOuts[key].textContent = String(Math.round(state.ef[key] * 100));
        saveEf();
        ef.dirty = true;
      });
      rangeInputs[key].addEventListener('change', () => {
        saveEf();
        ef.dirty = true;
      });
    });

    dock.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && state.open) {
        setOpen(false);
        toggleBtn.focus();
      }
    });

    dock.appendChild(toggleBtn);
    dock.appendChild(panelEl);
    document.body.appendChild(dock);

    if (scopeCanvas) scopeCtx = scopeCanvas.getContext('2d');
    updateClock();
    if (!clockTimer) clockTimer = window.setInterval(updateClock, 1000);
  }

  /* ---------- ルート監視・初期化 ---------- */
  function checkRoute() {
    const key = window.location.pathname + '|' + detectTitle();
    if (key === routeKey) return;
    routeKey = key;
    hideBouncy();
    initEchoRoute();
    refreshLineMeta();
    applyAllDom();
    injectCursorFix();
    ef.dirty = true;
    syncWalkerPlacement();
    if (state.open) drawScope();
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => {
      checkRoute();
      scheduleWalkerPlacement();
      if (state.kasure || state.foldback || state.ott || state.gate) scheduleApply();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  function loadState() {
    state.theme = loadPref(STORE.theme) === 'fors' ? 'fors' : 'manila';
    state.yore = loadPref(STORE.yore) === 'on';
    state.kasure = loadPref(STORE.kasure) === 'on';
    state.foldback = loadPref(STORE.foldback) === 'on';
    state.ott = loadPref(STORE.ott) === 'on';
    state.bouncy = loadPref(STORE.bouncy) === 'on';
    state.echo = loadPref(STORE.echo) === 'on';
    state.gate = loadPref(STORE.gate) === 'on';

    const next = {
      source: 'carrier',
      rise: 0.55,
      fall: 0.5,
      mode: 'ff',
      fb: 0.35,
      maps: { kasure: false, yore: false, foldback: false, ott: false, bouncy: false, gate: false, selfFall: false },
    };
    let saved = null;
    try {
      saved = JSON.parse(loadPref(STORE.ef) || 'null');
    } catch (_err) {
      saved = null;
    }
    if (saved && typeof saved === 'object') {
      if (saved.source === 'carrier' || saved.source === 'typing' || saved.source === 'postfx') next.source = saved.source;
      if (typeof saved.rise === 'number' && Number.isFinite(saved.rise)) next.rise = clamp01(saved.rise);
      if (typeof saved.fall === 'number' && Number.isFinite(saved.fall)) next.fall = clamp01(saved.fall);
      if (saved.mode === 'fb') next.mode = 'fb';
      if (typeof saved.fb === 'number' && Number.isFinite(saved.fb)) next.fb = clamp01(saved.fb);
      if (saved.maps && typeof saved.maps === 'object') {
        Object.keys(next.maps).forEach((k) => {
          next.maps[k] = !!saved.maps[k];
        });
      }
    }
    state.ef = next;
  }

  function init() {
    injectCursorFix();
    loadState();

    root.setAttribute('data-crapbox-theme', state.theme);
    Object.keys(FX_ATTR).forEach((key) => {
      if (state[key]) root.setAttribute(FX_ATTR[key], 'on');
      else root.removeAttribute(FX_ATTR[key]);
    });

    injectFilter();
    readPalette();
    mountDock();
    mountWalker();

    document.addEventListener('keydown', handleKeydown, { passive: true, capture: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseover', handleBouncyOver, true);
    document.addEventListener('mouseout', handleBouncyOut, true);
    window.addEventListener('popstate', checkRoute);
    document.addEventListener('visibilitychange', () => {
      updateLoop();
      updateWalkerLoop();
    });

    let walkerResizeTimer = 0;
    window.addEventListener('resize', () => {
      hideBouncy();
      window.clearTimeout(walkerResizeTimer);
      walkerResizeTimer = window.setTimeout(() => {
        syncWalkerPlacement();
        resizeWalkerCanvas();
        updateWalkerLoop();
        placeEchoStack();
      }, 80);
    });

    const onMotionChange = () => {
      if (reduceMotion.matches) {
        plateWalk.dashUntil = 0;
        plateWalk.hopUntil = 0;
        plateWalk.flipUntil = 0;
      }
      ef.dirty = true;
      updateWalkerLoop();
      if (state.open) drawScope();
    };
    if (typeof reduceMotion.addEventListener === 'function') reduceMotion.addEventListener('change', onMotionChange);
    else if (typeof reduceMotion.addListener === 'function') reduceMotion.addListener(onMotionChange);

    startObserver();
    routeKey = window.location.pathname + '|' + detectTitle();
    initEchoRoute();
    refreshLineMeta();
    applyAllDom();
    syncUi();
    updateLoop();
    updateEfReadout();
  }

  window.__crapboxCoreToy = {
    version: '5.0.0',
    jump,
    applyAllDom,
    applyPreset,
    allOff,
    setBypass,
    setTab: () => {},
    setOpen,
    setFx,
    setMap,
    getStatus: () => {
      const dests = cvDestNames();
      return 'OUT ' + ef.value.toFixed(2) + ' → ' + (dests.length ? dests.join(' · ') : 'UNPATCHED');
    },
    getState: () => ({
      theme: state.theme,
      yore: state.yore,
      kasure: state.kasure,
      foldback: state.foldback,
      ott: state.ott,
      bouncy: state.bouncy,
      echo: state.echo,
      gate: state.gate,
      bypass: state.bypass,
      open: state.open,
      jumping: state.jumping,
      maps: Object.assign({}, state.ef.maps),
    }),
    getEf: () => ({
      value: Math.round(ef.value * 1000) / 1000,
      src: Math.round(ef.src * 1000) / 1000,
      carrier: Math.round(ef.carrier * 1000) / 1000,
      typing: Math.round(ef.typing * 1000) / 1000,
      postfx: Math.round(ef.postfx * 1000) / 1000,
      source: state.ef.source,
      mode: state.ef.mode,
      rise: state.ef.rise,
      fall: state.ef.fall,
      fb: state.ef.fb,
      maps: Object.assign({}, state.ef.maps),
      running: ef.running,
      raf: ef.raf,
      effectiveRiseMs: ef.effectiveRiseMs,
      effectiveFallMs: ef.effectiveFallMs,
      kasureAmt: ef.lastKasureAmt,
      yoreScale: ef.lastYoreScale,
      foldThreshold: ef.lastFoldThreshold,
      gateThreshold: ef.lastGateThreshold,
      metrics: Object.assign({}, metrics),
      bouncyHoverCount,
      echoHist: echoHist.slice(),
    }),
    getLastJump: () => lastJump,
    getWalker: () => ({
      mode: walkerEl ? walkerEl.getAttribute('data-mode') : '',
      dir: plateWalk.dir,
      rev: plateWalk.rev,
      pos: Math.round(plateWalk.pos),
      prints: plateWalk.prints.length,
      running: !!walkerTimer,
      inView: walkerInView,
    }),
  };

  injectCursorFix();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
