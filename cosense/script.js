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
  const WALK_W = 48;
  const WALK_H = 28;
  const CHARM_INK = '#151515';
  const BOUNCY_CACHE_MAX = 60;
  const EF_TICK_MS = 64;
  const FOLD_BASE = 1.1;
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
    open: false,
    jumping: false,
    tab: 'ef',
    ef: {
      source: 'carrier',
      rise: 0.55,
      fall: 0.5,
      mode: 'ff',
      fb: 0.35,
      maps: { kasure: false, yore: false, foldback: false, ott: false, bouncy: false, selfFall: false },
      tab: 'ef',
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
    'html:root, html[data-project-theme] { --cursor-color: var(--cb-ink, #151515) !important; }',
    'html .cursor svg rect, html .editor .cursor svg rect { fill: var(--cb-ink, #151515) !important; }',
    'html .editor .text-input, html .editor .text-input.convert-mode { color: var(--cb-ink, #151515) !important; caret-color: var(--cb-ink, #151515) !important; }',
    'html .editor .text-input.convert-mode { background-color: var(--cb-paper, #F6F3EA) !important; }',
    'html .editor .selections .selection { background-color: var(--cb-mint, #3BC093) !important; }',
    'html .navbar .search-form .form-group input { caret-color: var(--cb-ink, #151515) !important; }',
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
    return !!(m.kasure || m.yore || m.foldback || m.ott || m.bouncy || m.selfFall);
  }

  function clearAttr(attr) {
    document.querySelectorAll('[' + attr + ']').forEach((el) => el.removeAttribute(attr));
  }

  /* ---------- 1-bit 歩く人チャーム（EF 値で歩速変化） ---------- */
  const FIGURE = ['.###.', '.###.', '..#..', '.###.', '#####', '.###.', '..#..'];
  const LEGS_A = ['..#..', '.#.#.', '#...#'];
  const LEGS_B = ['..#..', '..#.#', '.#..#'];
  const LEGS_STAND = ['..#..', '..#..', '.#.#.'];

  const walk = { pos: 9, dir: 1, step: 0, reverseUntil: 0, acc: 0 };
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

  function advanceWalker() {
    const now = performance.now();
    const reversing = now < walk.reverseUntil;
    const speed = reversing ? 3 : 1;
    walk.pos += (reversing ? -walk.dir : walk.dir) * speed;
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

  function drawWalkerTick(dt) {
    if (!state.open) return;
    if (reduceMotion.matches) {
      drawWalker();
      return;
    }
    const interval = 260 - 180 * clamp01(ef.value);
    walk.acc += dt;
    let guard = 0;
    while (walk.acc >= interval && guard < 4) {
      walk.acc -= interval;
      advanceWalker();
      guard += 1;
    }
    if (guard === 4) walk.acc = 0;
  }

  function reverseCharm() {
    if (reduceMotion.matches) {
      walk.dir *= -1;
      drawWalker();
      return;
    }
    walk.reverseUntil = performance.now() + 900;
  }

  /* ---------- 1-bit オシロスコープ ---------- */
  let scopeCanvas = null;
  let scopeCtx = null;
  let scopeEf = null;
  let scopeMeta = null;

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
    const W = 220;
    const H = 44;
    const paper = palette.paper;
    const ink = palette.ink;
    const mint = palette.mint;
    scopeCtx.imageSmoothingEnabled = false;
    scopeCtx.fillStyle = paper;
    scopeCtx.fillRect(0, 0, W, H);

    scopeCtx.fillStyle = ink;
    for (let x = 2; x < W; x += 6) scopeCtx.fillRect(x, 37, 2, 1);
    scopeCtx.fillRect(2, 37, 1, 5);
    scopeCtx.fillRect(W - 3, 37, 1, 5);

    for (let i = 0; i < ef.trans.length; i++) {
      const tv = ef.trans[i];
      if (tv < 0.03) continue;
      const bh = Math.max(1, Math.round(clamp01(tv) * 16));
      scopeCtx.fillRect(i * 5 + 1, 37 - bh, 3, bh);
    }

    scopeCtx.fillStyle = mint;
    for (let i = 0; i < ef.hist.length; i++) {
      const y = 37 - Math.round(clamp01(ef.hist[i]) * 33);
      scopeCtx.fillRect(i * 5, y, 5, 2);
    }

    const headY = 37 - Math.round(clamp01(ef.value) * 33);
    scopeCtx.fillStyle = ink;
    scopeCtx.fillRect(212, headY - 1, 6, 4);
    scopeCtx.fillStyle = mint;
    scopeCtx.fillRect(214, headY, 2, 2);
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

  function applyDepthAttrs() {
    const on = !!state.ott;
    document.querySelectorAll('.lines .line').forEach((line) => {
      let meta = lineMeta.get(line);
      if (!meta) {
        meta = computeLineMeta(line);
        lineMeta.set(line, meta);
      }
      if (on) {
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
      const blocked =
        line.classList.contains('line-title') ||
        line.classList.contains('cursor-line') ||
        !!line.closest('.cursor-line');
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
      const blocked =
        line.classList.contains('line-title') ||
        line.classList.contains('cursor-line') ||
        !!line.closest('.cursor-line');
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
    const items = Array.from(
      document.querySelectorAll('.related-page-list .page-list-item, .page-list .page-list-item')
    ).filter((el) => !el.classList.contains('pin'));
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
      const txt = 'EF ' + ef.value.toFixed(2);
      if (scopeEf.textContent !== txt) scopeEf.textContent = txt;
    }
    const pct = Math.round(ef.value * 20) * 5;
    if (efMiniFill && pct !== ef.lastBarPct) {
      ef.lastBarPct = pct;
      efMiniFill.style.width = pct + '%';
    }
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
      drawWalkerTick(dt);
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
    const inEditor =
      (t && t.closest && !!t.closest('.editor')) ||
      (document.activeElement && document.activeElement.id === 'text-input');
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
    if (!shouldRun()) return;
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
    if (!shouldRun()) return;
    typing.transient = Math.min(1.4, typing.transient + 0.15);
    ef.dirty = true;
  }

  /* ---------- BOUNCY：1-hop 跳ね覗き ---------- */
  const bouncyCache = new Map();
  const bouncyInflight = new Map();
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
    const href = link.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return null;
    let u;
    try {
      u = new URL(link.href, window.location.href);
    } catch (_err) {
      return null;
    }
    if (u.origin !== window.location.origin) return null;
    const segs = u.pathname.split('/').filter(Boolean);
    if (segs.length < 2) return null;
    let project = segs[0];
    let title = '';
    try {
      project = decodeURIComponent(segs[0]);
      title = decodeURIComponent(segs.slice(1).join('/')).replace(/_/g, ' ');
    } catch (_err) {
      return null;
    }
    const dp = link.getAttribute('data-page-title');
    if (dp) title = dp;
    if (!title) return null;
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
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((json) => {
        const data = { title: (json && json.title) || title, lines: parseExcerpt(json || {}, title) };
        bouncyCache.set(key, data);
        if (bouncyCache.size > BOUNCY_CACHE_MAX) {
          const first = bouncyCache.keys().next().value;
          bouncyCache.delete(first);
        }
        bouncyInflight.delete(key);
        return data;
      })
      .catch((err) => {
        bouncyInflight.delete(key);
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

  function showBouncyTip(link, data) {
    const tip = ensureBouncyTip();
    bouncyTitleEl.textContent = data.title;
    bouncyLinesEl.textContent = '';
    const lines = data.lines.length ? data.lines : ['（本文なし）'];
    tip.classList.toggle('is-empty', data.lines.length === 0);
    lines.forEach((text) => bouncyLinesEl.appendChild(makeEl('p', 'cb-bouncy-line', text)));
    tip.hidden = false;
    tip.classList.remove('is-pop');
    void tip.offsetWidth;
    if (!reduceMotion.matches) tip.classList.add('is-pop');
    const rect = link.getBoundingClientRect();
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = rect.left + Math.min(rect.width / 2, 120) - tw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
    let top = rect.bottom + 8;
    if (top + th > window.innerHeight - 8) top = Math.max(48, rect.top - th - 8);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function scheduleBouncy(link) {
    window.clearTimeout(bouncyTimer);
    const req = ++bouncyReq;
    const info = linkInfo(link);
    if (!info) return;
    bouncyHoverCount += 1;
    if (!shouldShowBouncy()) return;
    const delay = reduceMotion.matches ? Math.min(180, bouncyDelay()) : bouncyDelay();
    bouncyTimer = window.setTimeout(() => {
      if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
      fetchExcerpt(info.project, info.title)
        .then((data) => {
          if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
          showBouncyTip(link, data);
        })
        .catch(() => {
          /* 取得できないページは覗かない */
        });
    }, delay);
  }

  function hideBouncy() {
    bouncyReq += 1;
    window.clearTimeout(bouncyTimer);
    bouncyTimer = 0;
    bouncyActive = null;
    if (bouncyTip) {
      bouncyTip.hidden = true;
      bouncyTip.classList.remove('is-pop');
    }
  }

  function handleBouncyOver(ev) {
    if (!state.bouncy) return;
    const t = ev.target;
    const link = t && t.closest ? t.closest('.lines a.page-link, .editor a.page-link') : null;
    if (!link) return;
    if (link === bouncyActive) return;
    if (ev.relatedTarget && link.contains(ev.relatedTarget)) return;
    bouncyActive = link;
    scheduleBouncy(link);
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

  function currentPageSnapshot() {
    const title = detectTitle() || detectProject();
    let line = '';
    const lines = document.querySelectorAll('.lines .line:not(.line-title)');
    for (const l of lines) {
      const t = cleanText(l);
      if (t.length >= 2 && !/^from\s+\d{4}\/\d{2}\/\d{2}$/.test(t)) {
        line = t;
        break;
      }
    }
    if (!line) {
      const d = document.querySelector('.page-list-item .description');
      if (d) line = cleanText(d);
    }
    return { title, line: line.slice(0, 80), url: window.location.pathname };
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

  function renderEcho() {
    const stack = ensureEchoStack();
    const show = !!state.echo && echoHist.length > 0;
    stack.textContent = '';
    stack.hidden = !show;
    if (!show) return;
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
  }

  function initEchoRoute() {
    const cur = currentPageSnapshot();
    const last = loadJsonSession(ECHO_LAST_KEY);
    let hist = loadJsonSession(ECHO_HIST_KEY);
    if (!Array.isArray(hist)) hist = [];
    hist = hist.filter((item) => item && typeof item.url === 'string' && typeof item.title === 'string');
    if (last && last.url && last.url !== cur.url && last.title) {
      hist = [last, ...hist.filter((item) => item.url !== last.url && item.url !== cur.url)].slice(0, 3);
      ef.echoActivity = 1;
    }
    hist = hist.filter((item) => item.url !== cur.url).slice(0, 3);
    saveJsonSession(ECHO_HIST_KEY, hist);
    saveJsonSession(ECHO_LAST_KEY, cur);
    echoHist = hist;
    renderEcho();
  }

  /* ---------- 状態の適用 ---------- */
  function saveEf() {
    state.ef.tab = state.tab;
    savePref(STORE.ef, JSON.stringify(state.ef));
  }

  function setTheme(next, persist) {
    state.theme = next === 'fors' ? 'fors' : 'manila';
    root.setAttribute('data-crapbox-theme', state.theme);
    if (persist) savePref(STORE.theme, state.theme);
    readPalette();
    if (state.open) {
      drawScope();
      drawWalker();
    }
    syncUi();
  }

  function setFx(key, on, persist) {
    if (!(key in FX_ATTR)) return;
    state[key] = !!on;
    if (state[key]) root.setAttribute(FX_ATTR[key], 'on');
    else root.removeAttribute(FX_ATTR[key]);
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

  /* ---------- TOY FX ミニラック ---------- */
  let dock = null;
  let toggleBtn = null;
  let panelEl = null;
  let clockEl = null;
  let caretEl = null;
  let efMiniFill = null;
  let charmBtn = null;
  let messageEl = null;
  let jumpBtn = null;
  const controls = {};
  const sourceBtns = {};
  const modeBtns = {};
  const rangeInputs = {};
  const rangeOuts = {};
  const mapChips = {};
  const tabBtns = {};
  const tabPanels = {};
  const tabCounts = {};
  let fbRow = null;
  let fbInput = null;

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

  function makeSwitch(key, name, hintText, ariaLabel) {
    const btn = makeEl('button', 'cb-switch');
    btn.type = 'button';
    btn.setAttribute('data-cb-switch', key);
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', ariaLabel || name + '：' + hintText);
    btn.title = ariaLabel || name + '：' + hintText;
    const ind = makeEl('span', 'cb-switch-ind');
    ind.setAttribute('aria-hidden', 'true');
    const textWrap = makeEl('span', 'cb-switch-text');
    textWrap.appendChild(makeEl('span', 'cb-switch-name', name));
    if (hintText) textWrap.appendChild(makeEl('span', 'cb-switch-hint', hintText));
    const value = makeEl('span', 'cb-switch-state', 'OFF');
    btn.appendChild(ind);
    btn.appendChild(textWrap);
    btn.appendChild(value);
    controls[key] = { btn, value };
    return btn;
  }

  function makeRange(key, label, value) {
    const row = makeEl('div', 'cb-range-row');
    row.setAttribute('data-range-row', key);
    const lab = makeEl('span', '', label);
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'cb-range';
    input.min = '0';
    input.max = '100';
    input.step = '1';
    input.setAttribute('data-cb-range', key);
    input.setAttribute('aria-label', label);
    input.value = String(Math.round(value * 100));
    const out = makeEl('span', 'cb-range-value', String(Math.round(value * 100)));
    row.appendChild(lab);
    row.appendChild(input);
    row.appendChild(out);
    rangeInputs[key] = input;
    rangeOuts[key] = out;
    return row;
  }

  function makeChip(key, label, ariaLabel) {
    const btn = makeEl('button', 'cb-chip');
    btn.type = 'button';
    btn.setAttribute('data-cb-map', key);
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', ariaLabel);
    btn.title = ariaLabel;
    const mark = makeEl('span', 'cb-chip-mark');
    mark.setAttribute('aria-hidden', 'true');
    btn.appendChild(mark);
    btn.appendChild(document.createTextNode('→ ' + label));
    mapChips[key] = btn;
    return btn;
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

  function makeTab(id, label, sub) {
    const btn = makeEl('button', 'cb-tab');
    btn.type = 'button';
    btn.id = 'crapbox-tab-' + id;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('data-cb-tab', id);
    btn.setAttribute('aria-controls', 'crapbox-panel-' + id);
    btn.appendChild(document.createTextNode(label));
    if (sub) btn.appendChild(makeEl('span', 'cb-tab-sub', sub));
    const count = makeEl('span', 'cb-tab-count', '0');
    count.setAttribute('aria-hidden', 'true');
    btn.appendChild(count);
    btn.addEventListener('click', () => setTab(id));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      const order = ['ef', 'audio', 'midi'];
      let idx = order.indexOf(state.tab);
      idx = (idx + (ev.key === 'ArrowRight' ? 1 : 2)) % 3;
      setTab(order[idx]);
      const next = tabBtns[order[idx]];
      if (next) next.focus();
    });
    tabBtns[id] = btn;
    tabCounts[id] = count;
    return btn;
  }

  function updateClock() {
    if (!clockEl) return;
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    clockEl.textContent = hh + ':' + mm;
  }

  function setTab(tab, persist) {
    const next = tab === 'audio' || tab === 'midi' ? tab : 'ef';
    state.tab = next;
    state.ef.tab = next;
    if (persist !== false) saveEf();
    syncUi();
    if (state.open) {
      ef.dirty = true;
      drawScope();
    }
  }

  function sourceLabel(src) {
    if (src === 'typing') return 'TYPING';
    if (src === 'postfx') return 'POST-FX';
    return 'CARRIER';
  }

  function syncUi() {
    if (!toggleBtn) return;
    const isFors = state.theme === 'fors';
    controls.theme.btn.setAttribute('aria-pressed', isFors ? 'true' : 'false');
    controls.theme.value.textContent = isFors ? 'ON' : 'OFF';

    ['yore', 'kasure', 'foldback', 'ott', 'bouncy', 'echo', 'gate'].forEach((key) => {
      const c = controls[key];
      if (!c) return;
      c.btn.setAttribute('aria-pressed', state[key] ? 'true' : 'false');
      c.value.textContent = state[key] ? 'ON' : 'OFF';
    });

    Object.keys(sourceBtns).forEach((k) => {
      const on = state.ef.source === k;
      sourceBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Object.keys(modeBtns).forEach((k) => {
      const on = state.ef.mode === k;
      modeBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    ['rise', 'fall', 'fb'].forEach((key) => {
      const v = Math.round(state.ef[key] * 100);
      if (rangeInputs[key]) rangeInputs[key].value = String(v);
      if (rangeOuts[key]) rangeOuts[key].textContent = String(v);
    });
    const fbOff = state.ef.mode === 'ff';
    if (fbRow) fbRow.setAttribute('data-disabled', fbOff ? 'true' : 'false');
    if (fbInput) fbInput.disabled = fbOff;

    Object.keys(mapChips).forEach((k) => {
      mapChips[k].setAttribute('aria-pressed', state.ef.maps[k] ? 'true' : 'false');
    });

    const order = ['ef', 'audio', 'midi'];
    order.forEach((id) => {
      const selected = state.tab === id;
      tabBtns[id].setAttribute('aria-selected', selected ? 'true' : 'false');
      tabBtns[id].tabIndex = selected ? 0 : -1;
      tabPanels[id].hidden = !selected;
    });

    const counts = {
      ef: Object.keys(state.ef.maps).filter((k) => state.ef.maps[k]).length,
      audio: ['yore', 'kasure', 'foldback', 'ott'].filter((k) => state[k]).length,
      midi: ['bouncy', 'echo', 'gate'].filter((k) => state[k]).length,
    };
    order.forEach((id) => {
      tabCounts[id].textContent = String(counts[id]);
      tabCounts[id].classList.toggle('is-on', counts[id] > 0);
    });

    if (scopeMeta) {
      scopeMeta.textContent =
        sourceLabel(state.ef.source) + ' · ' + state.ef.mode.toUpperCase() + (state.ef.maps.selfFall ? ' · SELF' : '');
    }

    toggleBtn.setAttribute('aria-expanded', state.open ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', state.open ? 'TOY FX ドックを閉じる' : 'TOY FX ドックを開く');
    caretEl.textContent = state.open ? '−' : '＋';
    if (panelEl) panelEl.hidden = !state.open;

    jumpBtn.disabled = state.jumping;
    jumpBtn.setAttribute('aria-busy', state.jumping ? 'true' : 'false');
  }

  function setOpen(open) {
    state.open = !!open;
    if (state.open) {
      walk.acc = 0;
      ef.dirty = true;
      drawWalker();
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
    dock.setAttribute('aria-label', 'TOY FX ミニラック');

    toggleBtn = makeEl('button', 'cb-dock-toggle');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-controls', 'crapbox-toy-panel');
    toggleBtn.setAttribute('aria-expanded', 'false');
    const led = makeEl('span', 'cb-dock-led');
    led.setAttribute('aria-hidden', 'true');
    const title = makeEl('span', 'cb-dock-title', 'TOY FX');
    const efMini = makeEl('span', 'cb-dock-ef');
    efMini.setAttribute('aria-hidden', 'true');
    efMiniFill = makeEl('span', 'cb-dock-ef-fill');
    efMini.appendChild(efMiniFill);
    clockEl = makeEl('span', 'cb-dock-clock', '--:--');
    clockEl.setAttribute('aria-label', '現在時刻');
    caretEl = makeEl('span', 'cb-dock-caret', '＋');
    caretEl.setAttribute('aria-hidden', 'true');
    toggleBtn.appendChild(led);
    toggleBtn.appendChild(title);
    toggleBtn.appendChild(efMini);
    toggleBtn.appendChild(clockEl);
    toggleBtn.appendChild(caretEl);
    toggleBtn.addEventListener('click', () => setOpen(!state.open));

    panelEl = makeEl('div', 'cb-dock-panel');
    panelEl.id = 'crapbox-toy-panel';
    panelEl.hidden = true;

    /* 上部：歩く人チャーム＋FORS盤＋引き返す */
    const rackTop = makeEl('div', 'cb-rack-top');
    charmBtn = makeEl('button', 'cb-charm');
    charmBtn.type = 'button';
    charmBtn.setAttribute('aria-label', '1-bit の歩く人。EF 値で歩速が変わり、クリックで逆走');
    charmBtn.title = 'クリックで逆走（EF 値で歩速変化）';
    walkCanvas = document.createElement('canvas');
    walkCanvas.width = WALK_W;
    walkCanvas.height = WALK_H;
    walkCanvas.className = 'cb-charm-canvas';
    walkCanvas.setAttribute('aria-hidden', 'true');
    charmBtn.appendChild(walkCanvas);
    charmBtn.addEventListener('click', () => reverseCharm());

    const topBtns = makeEl('div', 'cb-rack-top-btns');
    const themeBtn = makeEl('button', 'cb-mini');
    themeBtn.type = 'button';
    themeBtn.setAttribute('data-cb-switch', 'theme');
    themeBtn.setAttribute('aria-pressed', 'false');
    themeBtn.setAttribute('aria-label', 'FORS盤に切り替える（マスタード盤 ⇄ FORS盤）');
    themeBtn.title = 'FORS盤に切り替える（マスタード盤 ⇄ FORS盤）';
    themeBtn.appendChild(document.createTextNode('FORS盤'));
    const themeState = makeEl('span', 'cb-mini-state', 'OFF');
    themeBtn.appendChild(themeState);
    controls.theme = { btn: themeBtn, value: themeState };
    themeBtn.addEventListener('click', () => setTheme(state.theme === 'fors' ? 'manila' : 'fors', true));

    jumpBtn = makeEl('button', 'cb-mini cb-jump');
    jumpBtn.type = 'button';
    jumpBtn.setAttribute('aria-label', '引き返す：ランダムなページへ移動');
    jumpBtn.title = '引き返す：ランダムなページへ移動';
    jumpBtn.appendChild(document.createTextNode('引き返す'));
    const jumpArrow = makeEl('span', 'cb-jump-arrow', '↺');
    jumpArrow.setAttribute('aria-hidden', 'true');
    jumpBtn.appendChild(jumpArrow);
    jumpBtn.addEventListener('click', () => {
      jump();
    });

    topBtns.appendChild(themeBtn);
    topBtns.appendChild(jumpBtn);
    rackTop.appendChild(charmBtn);
    rackTop.appendChild(topBtns);
    panelEl.appendChild(rackTop);

    /* オシロスコープ（常時表示） */
    const scopeBox = makeEl('div', 'cb-scope');
    const scopeHead = makeEl('div', 'cb-scope-head');
    scopeEf = makeEl('span', 'cb-scope-ef', 'EF 0.00');
    scopeMeta = makeEl('span', 'cb-scope-meta', 'CARRIER · FF');
    scopeHead.appendChild(scopeEf);
    scopeHead.appendChild(scopeMeta);
    scopeCanvas = document.createElement('canvas');
    scopeCanvas.className = 'cb-scope-canvas';
    scopeCanvas.id = 'crapbox-ef-scope';
    scopeCanvas.width = 220;
    scopeCanvas.height = 44;
    scopeCanvas.setAttribute('role', 'img');
    scopeCanvas.setAttribute('aria-label', 'EF エンベロープの 1-bit オシロスコープ');
    scopeBox.appendChild(scopeHead);
    scopeBox.appendChild(scopeCanvas);
    panelEl.appendChild(scopeBox);

    /* 3タブ */
    const tabs = makeEl('div', 'cb-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'TOY FX セクション切替');
    tabs.appendChild(makeTab('ef', 'EF・再帰'));
    tabs.appendChild(makeTab('audio', 'AUDIO', '質感'));
    tabs.appendChild(makeTab('midi', 'MIDI', '構造'));
    panelEl.appendChild(tabs);

    /* EF・再帰 パネル */
    const efPanel = makeEl('div', 'cb-tabpanel');
    efPanel.id = 'crapbox-panel-ef';
    efPanel.setAttribute('role', 'tabpanel');
    efPanel.setAttribute('data-cb-panel', 'ef');
    efPanel.appendChild(makeEl('p', 'cb-section-label', '信号ソース（3択）'));
    const srcSeg = makeEl('div', 'cb-seg');
    srcSeg.setAttribute('role', 'group');
    srcSeg.setAttribute('aria-label', 'EF 信号ソース');
    const srcDefs = [
      ['carrier', 'CARRIER', 'CARRIER：ビューポート内の文章密度・リンク密度・インデント深さ'],
      ['typing', 'TYPING', 'TYPING：打鍵頻度・スクロール速度・マウス移動の操作トランジェント'],
      ['postfx', 'POST-FX', 'POST-FX：適用中 FX の総出力を戻す純フィードバック信号'],
    ];
    srcDefs.forEach(([key, label, title]) => {
      const b = makeSegButton('data-cb-source', key, label, title, sourceBtns);
      b.addEventListener('click', () => {
        state.ef.source = key;
        saveEf();
        ef.dirty = true;
        syncUi();
      });
      srcSeg.appendChild(b);
    });
    efPanel.appendChild(srcSeg);
    efPanel.appendChild(makeRange('rise', 'RISE', state.ef.rise));
    efPanel.appendChild(makeRange('fall', 'FALL', state.ef.fall));

    efPanel.appendChild(makeEl('p', 'cb-section-label', 'フィードバック（FF / FB）'));
    const modeSeg = makeEl('div', 'cb-seg is-two');
    modeSeg.setAttribute('role', 'group');
    modeSeg.setAttribute('aria-label', 'EF フィードバックモード');
    [['ff', 'FF', 'FF：素直なフィードフォワード追従'], ['fb', 'FB', 'FB：EF 出力とポスト FX 出力を掛け合わせる再帰モード']].forEach(
      ([key, label, title]) => {
        const b = makeSegButton('data-cb-mode', key, label, title, modeBtns);
        b.addEventListener('click', () => {
          state.ef.mode = key;
          saveEf();
          ef.dirty = true;
          syncUi();
        });
        modeSeg.appendChild(b);
      }
    );
    efPanel.appendChild(modeSeg);
    fbRow = makeRange('fb', 'FB量', state.ef.fb);
    fbInput = rangeInputs.fb;
    efPanel.appendChild(fbRow);

    efPanel.appendChild(makeEl('p', 'cb-section-label', 'パッチ先（複数同時 ON 可）'));
    const chips = makeEl('div', 'cb-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'EF パッチ先');
    const mapDefs = [
      ['kasure', 'KASURE', 'KASURE へパッチ：EF 値で掠れスリット幅を変える'],
      ['yore', 'YORE', 'YORE へパッチ：EF 値で feDisplacementMap の scale を 1.2〜8.5 に変える'],
      ['foldback', 'FOLDBACK', 'FOLDBACK へパッチ：EF 値で反転閾値を下げる'],
      ['ott', 'OTT', 'OTT へパッチ：EF 値で階層圧縮の強さを変える'],
      ['bouncy', 'BOUNCY', 'BOUNCY へパッチ：EF 値で付箋の遅延と出現率を変える'],
      ['selfFall', 'SELF(FALL)', 'SELF(FALL)：EF 出力が高いほど自分の FALL ブレーキが伸びる自己再帰'],
    ];
    mapDefs.forEach(([key, label, aria]) => {
      const chip = makeChip(key, label, aria);
      chip.addEventListener('click', () => {
        state.ef.maps[key] = !state.ef.maps[key];
        saveEf();
        handleMapChange(key);
      });
      chips.appendChild(chip);
    });
    efPanel.appendChild(chips);
    efPanel.appendChild(
      makeEl(
        'p',
        'cb-tab-note',
        'CARRIER は見えている文章の密度、TYPING は打鍵・スクロール・マウス、POST-FX は FX 出力の戻し。RISE は速いほどトランジェント、FALL は長いほど余韻。SELF(FALL) は出力が高いほどブレーキが伸びます。'
      )
    );
    panelEl.appendChild(efPanel);
    tabPanels.ef = efPanel;

    /* AUDIO パネル */
    const audioPanel = makeEl('div', 'cb-tabpanel');
    audioPanel.id = 'crapbox-panel-audio';
    audioPanel.setAttribute('role', 'tabpanel');
    audioPanel.setAttribute('data-cb-panel', 'audio');
    audioPanel.appendChild(makeSwitch('yore', 'YORE', '線のヨレ・襞化', 'YORE：線のヨレ・襞化を切り替える'));
    audioPanel.appendChild(makeSwitch('kasure', 'KASURE', '2値バーコードの掠れ', 'KASURE：実線と紙色スリットの2値掠れを切り替える'));
    audioPanel.appendChild(makeSwitch('foldback', 'FOLDBACK', '濃い行を墨地へ反転', 'FOLDBACK：密度の高い行を墨地×生成り紙へ折り返し反転する'));
    audioPanel.appendChild(makeSwitch('ott', 'OTT', '階層圧縮＋打鍵応答', 'OTT：階層ダイナミクス圧縮と打鍵トランジェントを切り替える'));
    audioPanel.appendChild(
      makeEl(
        'p',
        'cb-tab-note',
        'KASURE は黒実線と紙色スリットの2値のみ（グレーなし）。編集中・ホバー行は実線へ戻る。FOLDBACK は墨地×紙色、《OTT》は階層の圧を均して打鍵に左バーでパシッと応答。'
      )
    );
    panelEl.appendChild(audioPanel);
    tabPanels.audio = audioPanel;

    /* MIDI パネル */
    const midiPanel = makeEl('div', 'cb-tabpanel');
    midiPanel.id = 'crapbox-panel-midi';
    midiPanel.setAttribute('role', 'tabpanel');
    midiPanel.setAttribute('data-cb-panel', 'midi');
    midiPanel.appendChild(makeSwitch('bouncy', 'BOUNCY', 'リンク先を1-hop覗き', 'BOUNCY：内部リンクにホバーすると1-hop先の冒頭3行を跳ね付箋で覗く'));
    midiPanel.appendChild(makeSwitch('echo', 'ECHO', '前ページの残像帯', 'ECHO：直前に見たページを最大3ステップの残像帯として残す'));
    midiPanel.appendChild(makeSwitch('gate', 'GATE', '関連カードを間引き', 'GATE：関連ページ・一覧カードを破線スリットへ閉じる（ホバーで開く）'));
    midiPanel.appendChild(
      makeEl(
        'p',
        'cb-tab-note',
        'BOUNCY は読み取り専用 GET で冒頭3行だけを覗く。ECHO の帯はクリックで戻れる。GATE の閉じたカードはホバー／フォーカスでゲートが開きます。'
      )
    );
    panelEl.appendChild(midiPanel);
    tabPanels.midi = midiPanel;

    messageEl = makeEl('p', 'cb-dock-msg', '');
    messageEl.setAttribute('role', 'status');
    messageEl.setAttribute('aria-live', 'polite');
    messageEl.hidden = true;
    panelEl.appendChild(messageEl);

    dock.appendChild(toggleBtn);
    dock.appendChild(panelEl);
    document.body.appendChild(dock);

    /* イベント */
    controls.yore.btn.addEventListener('click', () => setFx('yore', !state.yore, true));
    controls.kasure.btn.addEventListener('click', () => setFx('kasure', !state.kasure, true));
    controls.foldback.btn.addEventListener('click', () => setFx('foldback', !state.foldback, true));
    controls.ott.btn.addEventListener('click', () => setFx('ott', !state.ott, true));
    controls.bouncy.btn.addEventListener('click', () => setFx('bouncy', !state.bouncy, true));
    controls.echo.btn.addEventListener('click', () => setFx('echo', !state.echo, true));
    controls.gate.btn.addEventListener('click', () => setFx('gate', !state.gate, true));

    ['rise', 'fall', 'fb'].forEach((key) => {
      rangeInputs[key].addEventListener('input', () => {
        const v = Number(rangeInputs[key].value);
        if (!Number.isFinite(v)) return;
        state.ef[key] = clamp01(v / 100);
        if (rangeOuts[key]) rangeOuts[key].textContent = String(Math.round(state.ef[key] * 100));
        saveEf();
        ef.dirty = true;
        if (key === 'fb' && state.ef.mode === 'ff') {
          /* FF 中は値だけ保持 */
        }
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

    walkCtx = walkCanvas.getContext('2d');
    if (scopeCanvas) scopeCtx = scopeCanvas.getContext('2d');
    drawWalker();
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
    if (state.open) drawScope();
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => {
      checkRoute();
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
      maps: { kasure: false, yore: false, foldback: false, ott: false, bouncy: false, selfFall: false },
      tab: 'ef',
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
      if (saved.tab === 'ef' || saved.tab === 'audio' || saved.tab === 'midi') next.tab = saved.tab;
    }
    state.ef = next;
    state.tab = next.tab;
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

    document.addEventListener('keydown', handleKeydown, { passive: true, capture: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseover', handleBouncyOver, true);
    document.addEventListener('mouseout', handleBouncyOut, true);
    window.addEventListener('popstate', checkRoute);
    document.addEventListener('visibilitychange', updateLoop);

    const onMotionChange = () => {
      if (reduceMotion.matches) walk.reverseUntil = 0;
      ef.dirty = true;
      drawWalker();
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
    version: '2.0.0',
    jump,
    applyAllDom,
    setTab,
    setOpen,
    setFx,
    getState: () => ({
      theme: state.theme,
      yore: state.yore,
      kasure: state.kasure,
      foldback: state.foldback,
      ott: state.ott,
      bouncy: state.bouncy,
      echo: state.echo,
      gate: state.gate,
      open: state.open,
      jumping: state.jumping,
      tab: state.tab,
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
  };

  injectCursorFix();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
