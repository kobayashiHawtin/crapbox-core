(() => {
  'use strict';

  if (window.__crapboxCoreToyLoaded) return;
  window.__crapboxCoreToyLoaded = true;

  const STORE = {
    theme: 'crapbox-core:theme', yore: 'crapbox-core:yore', kasure: 'crapbox-core:kasure', foldback: 'crapbox-core:foldback',
    ott: 'crapbox-core:ott', bouncy: 'crapbox-core:bouncy', echo: 'crapbox-core:echo', gate: 'crapbox-core:gate', ef: 'crapbox-core:ef',
  };
  const FX_ATTR = {
    yore: 'data-crapbox-yore', kasure: 'data-crapbox-kasure', foldback: 'data-crapbox-foldback', ott: 'data-crapbox-ott',
    bouncy: 'data-crapbox-bouncy', echo: 'data-crapbox-echo', gate: 'data-crapbox-gate',
  };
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
  const ALL_MAP_KEYS = ['kasure', 'yore', 'foldback', 'ott', 'bouncy', 'gate', 'selfFall'];
  const CV_DEST_ORDER = ['bouncy', 'gate', 'kasure', 'yore', 'foldback', 'ott'];
  const CV_NAME = { bouncy: 'BOUNCE', kasure: 'KASURE', yore: 'EROSION', foldback: 'FOLDBACK', ott: 'OTT', gate: 'GATE' };
  const SOURCES = [
    ['carrier', 'CARRIER', 'CARRIER：視界テキストの密度'],
    ['typing', 'TRIG', 'TRIG：打鍵・スクロール'],
    ['postfx', 'POST', 'POST：FX 後の出力'],
  ];
  const SOURCE_LABEL = { carrier: 'CARRIER', typing: 'TRIG', postfx: 'POST' };
  const PEDALS = [
    ['MIDI FX (3)', [
      ['bouncy', 'BOUNCE', '1-HOP', true], ['echo', 'ECHO', 'DELAY', false], ['gate', 'GATE', 'THRESH', true],
    ]],
    ['AUDIO FX (4)', [
      ['kasure', 'KASURE', 'CRUNCH', true], ['yore', 'EROSION', 'WOBBLE', true],
      ['foldback', 'FOLDBACK', 'INVERT', true], ['ott', 'OTT', 'COMP', true],
    ]],
  ];
  const FX_ORDER = PEDALS.flatMap(([, defs]) => defs.map(([key]) => key));
  const CV_KEYS = ['bouncy', 'kasure', 'yore', 'foldback', 'ott', 'gate'];
  const PRESETS = [
    { id: 'crunch', label: '01 CRUNCH', fx: ['kasure', 'ott'], maps: ['kasure', 'ott'], source: 'typing', mode: 'ff' },
    { id: 'fold', label: '02 FOLD', fx: ['foldback', 'kasure'], maps: ['foldback', 'kasure'], source: 'carrier', mode: 'ff' },
    { id: '1hop', label: '03 1-HOP', fx: ['bouncy', 'echo', 'gate'], maps: [], source: 'carrier', mode: 'ff' },
    { id: 'self', label: '04 SELF', fx: ['yore', 'kasure'], maps: ['yore', 'kasure', 'selfFall'], source: 'postfx', mode: 'fb', fb: 0.72 },
  ];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const emptyMaps = () => ({ kasure: false, yore: false, foldback: false, ott: false, bouncy: false, gate: false, selfFall: false });

  const state = {
    theme: 'manila', yore: false, kasure: false, foldback: false, ott: false, bouncy: false, echo: false, gate: false,
    bypass: false, open: false, jumping: false,
    ef: { source: 'carrier', rise: 0.55, fall: 0.5, mode: 'ff', fb: 0.35, maps: emptyMaps() },
  };
  const ef = {
    value: 0, src: 0, carrier: 0, typing: 0, postfx: 0,
    hist: new Array(44).fill(0), trans: new Array(44).fill(0),
    raf: 0, running: false, last: 0, lastBarPct: -1, lastKasureAmt: null, lastYoreScale: null,
    lastFoldThreshold: -1, lastGateThreshold: -1, lastOttAmt: null,
    effectiveRiseMs: 0, effectiveFallMs: 0, keySpike: 0, echoActivity: 0, dirty: true,
  };
  const metrics = { kasureTotal: 0, kasureMarked: 0, kasureRate: 0, foldTotal: 0, foldMarked: 0, foldRate: 0, gateTotal: 0, gateMarked: 0 };
  const typing = { lastKeys: [], transient: 0 };
  const lineMeta = new WeakMap();
  let metaVersion = 0;
  let layoutVersion = 0;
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
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function el(tag, props, ...kids) {
    const node = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k === 'on') { for (const ev in v) node.addEventListener(ev, v[ev]); }
      else if (k === 'type' || k === 'id' || k === 'title' || k === 'href' || k === 'value' || k === 'disabled' || k === 'hidden' || k === 'width' || k === 'height') node[k] = v;
      else node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    }
    return node;
  }
  const btn = (props, ...kids) => el('button', { type: 'button', ...props }, ...kids);

  function setAttr(node, name, value) {
    if (!node) return;
    if (value == null || value === false) { if (node.hasAttribute(name)) node.removeAttribute(name); return; }
    const v = value === true ? '' : String(value);
    if (node.getAttribute(name) !== v) node.setAttribute(name, v);
  }
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  const setWidth = (node, pct) => { if (node && node.style.width !== pct + '%') node.style.width = pct + '%'; };

  const readStore = (name, key) => { try { return window[name].getItem(key); } catch (_err) { return null; } };
  const writeStore = (name, key, value) => { try { window[name].setItem(key, value); } catch (_err) { /* プライベートモード等では保存しない */ } };
  const loadPref = (key) => readStore('localStorage', key);
  const savePref = (key, value) => writeStore('localStorage', key, value);
  const loadSession = (key) => readStore('sessionStorage', key);
  const saveSession = (key, value) => writeStore('sessionStorage', key, value);
  const loadJsonSession = (key) => { try { const raw = readStore('sessionStorage', key); return raw ? JSON.parse(raw) : null; } catch (_err) { return null; } };
  const saveJsonSession = (key, value) => saveSession(key, JSON.stringify(value));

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

  const cleanText = (node) => (node.textContent || '').replace(/\s+/g, ' ').trim();

  function detectProject() {
    try {
      if (window.scrapbox && window.scrapbox.Project && typeof window.scrapbox.Project.name === 'string') return window.scrapbox.Project.name;
    } catch (_err) { /* noop */ }
    const first = window.location.pathname.split('/').filter(Boolean)[0];
    return first ? decodeURIComponent(first) : 'crapbox';
  }

  function detectTitle() {
    try {
      if (window.scrapbox && window.scrapbox.Page && typeof window.scrapbox.Page.title === 'string') return window.scrapbox.Page.title;
    } catch (_err) { /* noop */ }
    const seg = window.location.pathname.split('/').filter(Boolean)[1];
    if (!seg) return '';
    try { return decodeURIComponent(seg).replace(/_/g, ' '); } catch (_err) { return seg; }
  }

  const encodeTitle = (title) => Array.from(title).map((ch) => (ch === ' ' ? '_' : encodeURIComponent(ch))).join('');

  function parseArticlePath(pathname) {
    try {
      const segs = pathname.split('/').filter(Boolean);
      if (segs.length < 2 || segs[1] === 'search') return null;
      const project = decodeURIComponent(segs[0]);
      const title = decodeURIComponent(segs.slice(1).join('/')).replace(/_/g, ' ').trim();
      return project && title ? { project, title } : null;
    } catch (_err) { return null; }
  }

  /* ---------- カーソル墨黒固定（CSS キャッシュ・ダークテーマ後読み対策） ---------- */
  const CURSOR_FIX_CSS = `html:root { --cursor-color: #151515 !important; }
html:root .cursor svg rect { fill: #151515 !important; }
html:root .editor .text-input, html:root .editor .text-input.convert-mode { color: var(--cb-ink, #151515) !important; caret-color: var(--cb-ink, #151515) !important; }
html:root .editor .text-input.convert-mode { background-color: var(--cb-paper, #F6F3EA) !important; }
html:root .editor .selections .selection { background-color: var(--cb-mint, #3BC093) !important; opacity: 0.45; }
html:root .navbar .search-form .form-group input { caret-color: var(--cb-ink, #151515) !important; }`;

  function injectCursorFix() {
    const head = document.head || root;
    if (!head) return;
    let style = document.getElementById('crapbox-core-cursor-fix');
    if (!style) style = el('style', { id: 'crapbox-core-cursor-fix', text: CURSOR_FIX_CSS });
    if (head.lastElementChild !== style) head.appendChild(style);
  }

  /* ---------- EROSION 用 SVG フィルター（互換 ID は crapbox-yore-filter） ---------- */
  const FILTER_SVG = '<svg id="crapbox-yore-svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs><filter id="crapbox-yore-filter" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="2" seed="7" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';

  function injectFilter() {
    if (!document.getElementById('crapbox-yore-filter')) {
      document.body.appendChild(el('div', { html: FILTER_SVG }).firstElementChild);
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
    if (ef.lastKasureAmt === null) return;
    ef.lastKasureAmt = null;
    root.style.removeProperty('--cb-kasure-amt');
  }

  function setOttAmt(v) {
    const s = clamp01(v).toFixed(2);
    if (ef.lastOttAmt === s) return;
    ef.lastOttAmt = s;
    root.style.setProperty('--cb-ott-amt', s);
  }

  function clearOttAmt() {
    if (ef.lastOttAmt === null) return;
    ef.lastOttAmt = null;
    root.style.removeProperty('--cb-ott-amt');
  }

  const anyMapOn = () => ALL_MAP_KEYS.some((k) => state.ef.maps[k]);
  const clearAttr = (attr) => document.querySelectorAll('[' + attr + ']').forEach((node) => node.removeAttribute(attr));

  /* ---------- 上部ワイド風景ステージ：1-bit ディザの丘と草刈りの軌跡（FX RACK と分離して常時表示） ---------- */
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const HERO_TICK_MS = 100;
  const HERO_U0 = 0.06;
  const HERO_U1 = 0.94;
  const plateWalk = {
    progress: 0.18, trailEnd: 0.18, dir: 1, step: 0, rev: 0, pos: 18, prints: 0,
    dashUntil: 0, hopUntil: 0, flipUntil: 0, particles: [],
  };
  let walkerEl = null;
  let walkerCanvas = null;
  let walkerCtx = null;
  let walkerStage = null;
  let walkerTimer = 0;
  let walkerInView = true;
  let heroTerrain = null;
  let heroTerrainKey = '';

  function walkerDims() {
    const w = (walkerCanvas && walkerCanvas.width) || 280;
    const h = (walkerCanvas && walkerCanvas.height) || 30;
    const cssH = walkerEl ? walkerEl.getBoundingClientRect().height : 128;
    return { w, h, cssH };
  }

  function heroAccent() {
    return state.theme === 'fors' ? (palette.accent || '#6E5699') : (palette.mint || '#3BC093');
  }

  function heroNoise(x, y) {
    let h = Math.imul(x + 17, 374761393) ^ Math.imul(y + 31, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function heroSceneValue(u, v, x, y) {
    const HZ = 0.4;
    let g;
    if (v < HZ) {
      g = 0.04 + 0.26 * (v / HZ);
      if (v > 0.08 && v < 0.17) g += 0.055 * Math.sin(u * 14 + v * 30);
      const fTop = 0.29 + 0.02 * Math.sin(u * 7);
      if (u < 0.25 && v > fTop) g = 0.44 + 0.12 * ((v - fTop) / (HZ - fTop));
      const topV = 0.17;
      const uL = 0.27 - (v - topV) * (0.21 / (HZ - topV));
      const uR = 0.47 + (v - topV) * (0.31 / (HZ - topV));
      if (v >= topV && u >= uL && u <= uR) {
        g = 0.78 + 0.14 * ((v - topV) / (HZ - topV));
        if (y % 5 === 0) g -= 0.3;
      }
      const pTop = 0.16;
      if (v >= pTop) {
        const half = 0.058 * ((v - pTop) / (HZ - pTop));
        if (Math.abs(u - 0.78) <= half) g = ((x + y) % 3 === 0) ? 0.9 : 0.34;
      }
      if (v > HZ - 0.018) g = 1;
    } else {
      const t = (v - HZ) / (1 - HZ);
      g = 0.1 + 0.15 * t + 0.03 * Math.sin(u * 24 + v * 18);
      if (Math.sin(u * 5 + v * 4) > 0.86) g += 0.08;
      if (t > 0.55 && heroNoise(x, y) > 0.82) g += 0.14;
    }
    return g;
  }

  function buildHeroTerrain(W, H) {
    const key = W + 'x' + H + '|' + (palette.paper || '') + '|' + (palette.ink || '') + '|' + heroAccent();
    if (heroTerrain && heroTerrainKey === key) return heroTerrain;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const paper = palette.paper || '#F6F3EA';
    const ink = palette.ink || '#151515';
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ink;
    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) / H;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W;
        if (heroSceneValue(u, v, x, y) > BAYER4[(y & 3) * 4 + (x & 3)]) ctx.fillRect(x, y, 1, 1);
      }
    }
    heroTerrain = canvas;
    heroTerrainKey = key;
    return canvas;
  }

  function heroU() {
    return HERO_U0 + (HERO_U1 - HERO_U0) * clamp01(plateWalk.progress);
  }

  function heroTrailU() {
    return HERO_U0 + (HERO_U1 - HERO_U0) * clamp01(plateWalk.trailEnd);
  }

  function heroPathY(u, H) {
    return H * (0.67 + 0.075 * Math.sin(u * 4.4 + 0.5) - 0.04 * u);
  }

  function heroHalfBand(H) {
    return Math.max(2, Math.round(H * 0.085));
  }

  function drawHeroTrail(ctx, W, H, ink, paper, accent) {
    const endU = heroTrailU();
    if (endU <= HERO_U0) return;
    const half = heroHalfBand(H);
    const x0 = Math.max(0, Math.floor(HERO_U0 * W));
    const x1 = Math.min(W - 1, Math.floor(endU * W));
    for (let x = x0; x <= x1; x++) {
      const u = (x + 0.5) / W;
      if (u > endU) break;
      const cy = heroPathY(u, H);
      const top = Math.max(0, Math.floor(cy - half - 1));
      const bottom = Math.min(H - 1, Math.ceil(cy + half + 1));
      for (let y = top; y <= bottom; y++) {
        const dy = Math.abs(y + 0.5 - cy);
        if (dy > half + 0.35) continue;
        let color;
        if (dy > half - 0.9) color = ink;
        else if (dy < half - 1.8) color = accent;
        else color = ((x + y * 2) % 9 === 0) ? ink : paper;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawHeroMachine(ctx, W, H, ink, paper, accent) {
    const now = performance.now();
    const u = heroU();
    const dirR = plateWalk.dir >= 0;
    const x = Math.round(u * (W - 1));
    const cy = heroPathY(u, H);
    const baseY = Math.round(cy) + 1;
    let hop = 0;
    if (now < plateWalk.flipUntil) {
      const t = 1 - (plateWalk.flipUntil - now) / 260;
      hop = -Math.max(1, Math.round(Math.sin(t * Math.PI) * Math.max(1.5, H * 0.08)));
    }
    const px = (dx, w) => (dirR ? x - 4 + dx : x + 4 - dx - w);
    const put = (dx, dy, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(px(dx, w), baseY + dy + hop, w, h);
    };
    put(-2, -8, 4, 2, ink);
    put(-4, -6, 8, 3, ink);
    put(-2, -5, 4, 1, paper);
    put(-5, -5, 1, 3, ink);
    put(4, -4, 2, 2, ink);
    put(-6, -3, 2, 2, ink);
    put(5, -2, 1, 1, accent);
    put(-5, -1, 2, 2, ink);
    put(3, -1, 2, 2, ink);
    put(0, -4, 1, 1, accent);
  }

  function emitHeroParticles() {
    const d = walkerDims();
    if (d.w < 8 || d.h < 8) return;
    const u = heroU();
    const dirR = plateWalk.dir >= 0;
    const cx = Math.round(u * (d.w - 1)) + (dirR ? -5 : 5);
    const cy = Math.round(heroPathY(u, d.h)) - 2;
    const n = 1 + (plateWalk.step % 3 === 0 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      plateWalk.particles.push({
        x: cx + (Math.random() - 0.5) * 3,
        y: cy - Math.random() * 3,
        vx: (dirR ? -1 : 1) * (0.35 + Math.random() * 0.95),
        vy: -(0.25 + Math.random() * 0.8),
        life: 4 + Math.floor(Math.random() * 3),
      });
    }
    if (plateWalk.particles.length > 18) plateWalk.particles.splice(0, plateWalk.particles.length - 18);
  }

  function drawHeroParticles(ctx, ink) {
    for (let i = 0; i < plateWalk.particles.length; i++) {
      const p = plateWalk.particles[i];
      ctx.fillStyle = ink;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.life > 2 ? 2 : 1, 1);
    }
  }

  function stepHeroParticles() {
    for (let i = plateWalk.particles.length - 1; i >= 0; i--) {
      const p = plateWalk.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.life -= 1;
      if (p.life <= 0) plateWalk.particles.splice(i, 1);
    }
  }

  function drawHero() {
    if (!walkerCtx || !walkerCanvas) return;
    const W = walkerCanvas.width;
    const H = walkerCanvas.height;
    if (W < 4 || H < 4) return;
    const paper = palette.paper || '#F6F3EA';
    const ink = palette.ink || '#151515';
    const accent = heroAccent();
    const terrain = buildHeroTerrain(W, H);
    const ctx = walkerCtx;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(terrain, 0, 0);
    drawHeroTrail(ctx, W, H, ink, paper, accent);
    drawHeroParticles(ctx, ink);
    drawHeroMachine(ctx, W, H, ink, paper, accent);
  }

  function drawWalkerPlate() {
    drawHero();
  }

  function updateWalkerDirUi() {
    const right = plateWalk.dir >= 0;
    setAttr(walkerEl, 'data-dir', right ? 'right' : 'left');
    setAttr(walkerStage, 'aria-label', right ? '草刈りの風景：いま右へ進んでいます。クリックで向きを反転' : '草刈りの風景：いま左へ進んでいます。クリックで向きを反転');
  }

  function resizeWalkerCanvas() {
    if (!walkerCanvas || !walkerEl) return;
    const rect = walkerCanvas.getBoundingClientRect();
    const cssW = rect.width > 20 ? rect.width : (walkerEl.getBoundingClientRect().width || 280);
    const cssH = rect.height > 12 ? rect.height : (walkerEl.getBoundingClientRect().height || 128);
    const cell = cssH < 90 ? 3 : 4;
    const w = Math.max(16, Math.floor(cssW / cell));
    const h = Math.max(8, Math.floor(cssH / cell));
    if (walkerCanvas.width !== w || walkerCanvas.height !== h) {
      walkerCanvas.width = w;
      walkerCanvas.height = h;
    }
    drawHero();
  }

  const walkerCanAnimate = () => !!walkerEl && walkerEl.isConnected && !!walkerCanvas &&
    walkerCanvas.getBoundingClientRect().width > 4 && !document.hidden && walkerInView && !reduceMotion.matches;

  function updateWalkerLoop() {
    if (walkerCanAnimate()) {
      if (!walkerTimer) walkerTimer = window.setInterval(walkerTick, HERO_TICK_MS);
    } else {
      if (walkerTimer) { window.clearInterval(walkerTimer); walkerTimer = 0; }
      drawHero();
    }
  }

  function heroBounce() {
    if (plateWalk.progress >= 1) {
      plateWalk.progress = 1;
      if (plateWalk.dir > 0) plateWalk.dir = -1;
    } else if (plateWalk.progress <= 0) {
      plateWalk.progress = 0;
      if (plateWalk.dir < 0) plateWalk.dir = 1;
    }
  }

  function walkerTick() {
    if (!walkerCanAnimate()) { updateWalkerLoop(); return; }
    const now = performance.now();
    const dashing = now < plateWalk.dashUntil;
    const boost = state.open || shouldRun() ? clamp01(ef.value) * 0.7 : 0;
    const prevDir = plateWalk.dir;
    plateWalk.progress += plateWalk.dir * 0.005 * (dashing ? 2.1 : 1 + boost);
    plateWalk.step += 1;
    heroBounce();
    if (plateWalk.dir !== prevDir) updateWalkerDirUi();
    if (plateWalk.progress > plateWalk.trailEnd) plateWalk.trailEnd = plateWalk.progress;
    if (plateWalk.step % 2 === 0) emitHeroParticles();
    stepHeroParticles();
    plateWalk.pos = Math.round(plateWalk.progress * 100);
    plateWalk.prints = plateWalk.particles.length;
    drawHero();
  }

  function kickWalker(reverse, dashMs, useMax) {
    if (reverse) plateWalk.rev += 1;
    plateWalk.dir *= -1;
    plateWalk.step = 0;
    const now = performance.now();
    if (useMax) {
      plateWalk.dashUntil = Math.max(plateWalk.dashUntil, now + dashMs);
      plateWalk.hopUntil = Math.max(plateWalk.hopUntil, now + 300);
      plateWalk.flipUntil = Math.max(plateWalk.flipUntil, now + 260);
    } else {
      plateWalk.dashUntil = now + dashMs;
      plateWalk.hopUntil = now + 300;
      plateWalk.flipUntil = now + 260;
    }
    updateWalkerLoop();
    updateWalkerDirUi();
    drawHero();
  }
  const reverseWalkerFromClick = () => kickWalker(true, 440, false);
  const nudgeWalkerDash = () => kickWalker(false, 420, true);

  function heroTarget() {
    const pg = document.querySelector('.container .page') || document.querySelector('.page');
    if (pg && pg.parentElement) return { parent: pg.parentElement, before: pg, context: 'article' };
    const ql = document.querySelector('.container > .quick-launch') || document.querySelector('.quick-launch');
    if (ql && ql.parentElement) return { parent: ql.parentElement, before: ql, context: 'list' };
    const pl = document.querySelector('.page-list');
    if (pl && pl.parentElement) return { parent: pl.parentElement, before: pl, context: 'list' };
    return null;
  }

  function syncWalkerPlacement() {
    if (!walkerEl) return;
    const target = heroTarget();
    if (!target) return;
    const curContext = walkerEl.getAttribute('data-context');
    const placed = walkerEl.parentNode === target.parent && walkerEl.nextElementSibling === target.before;
    if (curContext !== target.context || !placed) {
      if (curContext !== target.context) walkerEl.setAttribute('data-context', target.context);
      target.parent.insertBefore(walkerEl, target.before);
      resizeWalkerCanvas();
    }
    placeEchoStack(document.querySelector('.page'));
  }

  function scheduleWalkerPlacement() {
    if (placementTimer) return;
    placementTimer = window.setTimeout(() => { placementTimer = 0; syncWalkerPlacement(); }, 80);
  }

  function mountWalker() {
    if (document.getElementById('crapbox-concept-walker')) return;
    walkerCanvas = el('canvas', { class: 'cb-walker-canvas', width: 280, height: 30, 'aria-hidden': 'true' });
    walkerStage = btn({
      class: 'cb-walker-stage', 'aria-label': '草刈りの風景：クリックで向きを反転', title: 'クリックで向きを反転（ページは移動しません）',
      on: { click: (ev) => { ev.preventDefault(); reverseWalkerFromClick(); } },
    }, walkerCanvas);
    jumpBtn = btn({
      class: 'cb-walker-jump', text: '引き返す', 'aria-label': '引き返す：ランダムなページへ移動', title: '引き返す：ランダムなページへ移動',
      on: { click: () => jump() },
    });
    walkerEl = el('div', {
      id: 'crapbox-concept-walker', 'data-mode': 'flow', 'data-context': 'list', 'data-dir': 'right',
      role: 'region', 'aria-label': '草刈りの風景ステージ',
    }, walkerStage, jumpBtn);

    walkerCtx = walkerCanvas.getContext('2d');
    document.body.appendChild(walkerEl);
    root.setAttribute('data-crapbox-walker', 'ready');

    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        walkerInView = !!(last && last.isIntersecting);
        updateWalkerLoop();
      }, { threshold: 0 }).observe(walkerEl);
    }
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver((entries) => {
        const last = entries[entries.length - 1];
        if (!last || last.contentRect.width <= 0 || last.contentRect.height <= 0) return;
        resizeWalkerCanvas();
        updateWalkerLoop();
      }).observe(walkerCanvas);
    }
    syncWalkerPlacement();
    updateWalkerDirUi();
    resizeWalkerCanvas();
    updateWalkerLoop();
    window.requestAnimationFrame(() => { resizeWalkerCanvas(); updateWalkerLoop(); });
  }

  /* ---------- 1-bit オシロスコープ ---------- */
  let scopeCanvas = null;
  let scopeCtx = null;
  let scopeEf = null;
  let scopeBg = null;

  function readPalette() {
    const cs = window.getComputedStyle(root);
    palette = {
      paper: (cs.getPropertyValue('--cb-paper') || '').trim() || '#F6F3EA',
      ink: (cs.getPropertyValue('--cb-ink') || '').trim() || '#151515',
      mint: (cs.getPropertyValue('--cb-mint') || '').trim() || '#3BC093',
      accent: (cs.getPropertyValue('--cb-accent') || '').trim() || '#151515',
      bg: (cs.getPropertyValue('--cb-bg') || '').trim() || '#E8D48C',
    };
    ef.dirty = true;
  }

  function scopeBackground(paper, ink) {
    const key = paper + '|' + ink;
    if (scopeBg && scopeBg.key === key) return scopeBg.canvas;
    const canvas = el('canvas', { width: 288, height: 38 });
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 288, 38);
    ctx.fillStyle = ink;
    for (let x = 2; x < 286; x += 8) ctx.fillRect(x, 36, 2, 1);
    ctx.fillRect(2, 35, 1, 3);
    ctx.fillRect(285, 35, 1, 3);
    scopeBg = { key, canvas };
    return canvas;
  }

  function drawScope() {
    if (!scopeCtx || !scopeCanvas) return;
    const W = 288;
    const ground = 35;
    const { paper, ink, mint } = palette;
    const n = ef.hist.length;
    const step = (W - 8) / n;
    const ctx = scopeCtx;
    ctx.drawImage(scopeBackground(paper, ink), 0, 0);

    ctx.fillStyle = ink;
    for (let i = 0; i < ef.trans.length; i++) {
      const tv = ef.trans[i];
      if (tv < 0.03) continue;
      const bh = Math.max(1, Math.round(clamp01(tv) * 14));
      ctx.fillRect(Math.round(4 + i * step), ground - bh, 3, bh);
    }

    ctx.fillStyle = mint;
    let prevY = null;
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(4 + i * step);
      const x1 = Math.round(4 + (i + 1) * step);
      const y = ground - Math.round(clamp01(ef.hist[i]) * 28);
      ctx.fillRect(x0, y, Math.max(1, x1 - x0), 2);
      if (prevY !== null && prevY !== y) ctx.fillRect(x0, Math.min(prevY, y), 2, Math.abs(prevY - y) + 2);
      prevY = y;
    }

    const headY = ground - Math.round(clamp01(ef.value) * 28);
    ctx.fillStyle = ink;
    ctx.fillRect(W - 9, headY - 2, 5, 5);
    ctx.fillStyle = mint;
    ctx.fillRect(W - 7, headY, 2, 2);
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
    const m = (line.textContent || '').match(/^\t+/);
    return m ? m[0].length : 0;
  }

  function computeLineMeta(line) {
    const text = cleanText(line);
    const depth = getDepth(line);
    const links = line.querySelectorAll('a.page-link, a.link').length;
    const weight = (Math.min(text.length, 110) / 110) * 0.62 + Math.min(links, 3) * 0.1 + Math.min(depth, 4) * 0.09;
    return { v: metaVersion, depth, len: text.length, links, weight };
  }

  function lineMetaOf(line) {
    let meta = lineMeta.get(line);
    if (!meta || meta.v !== metaVersion) {
      meta = computeLineMeta(line);
      lineMeta.set(line, meta);
    }
    return meta;
  }

  const refreshLineMeta = () => { metaVersion += 1; };

  const isProtectedLine = (line) =>
    !line || line.matches('.line-title, .cursor-line, .quote, .code-block, .table-block, .gyazo') ||
    !!line.closest('.cursor-line') ||
    !!line.querySelector('.code-block, .table-block, .gyazo, img, .quote, .line-title, .cursor-line, .cursor, pre, table, code');

  function applyDepthAttrs() {
    if (!state.ott) {
      document.querySelectorAll('.lines .line[' + DEPTH_ATTR + ']').forEach((line) => line.removeAttribute(DEPTH_ATTR));
      return;
    }
    document.querySelectorAll('.lines .line').forEach((line) => {
      setAttr(line, DEPTH_ATTR, isProtectedLine(line) ? null : Math.min(lineMetaOf(line).depth, 4));
    });
  }

  const KASURE_SEL = FX_ATTR.kasure;

  function applyKasure() {
    if (!state.kasure) {
      document.querySelectorAll(`.page-list-item .description[${KASURE_SEL}], .lines .line[${KASURE_SEL}]`).forEach((node) => node.removeAttribute(KASURE_SEL));
      metrics.kasureTotal = 0;
      metrics.kasureMarked = 0;
      metrics.kasureRate = 0;
      return;
    }
    let total = 0;
    let marked = 0;
    document.querySelectorAll('.page-list-item .description').forEach((desc) => {
      const text = cleanText(desc);
      if (desc.querySelector('.code-block, .table-block, .gyazo, img, .quote') || text.length < 6) { setAttr(desc, KASURE_SEL, null); return; }
      const host = desc.closest('.page-list-item');
      const title = host ? host.getAttribute('data-page-title') || cleanText(host.querySelector('.title') || host).slice(0, 60) : '';
      total += 1;
      const hit = hashStr('desc|' + title + '|' + text.slice(0, 120)) % 100 < 46;
      setAttr(desc, KASURE_SEL, hit ? '1' : null);
      if (hit) marked += 1;
    });
    document.querySelectorAll('.lines .line').forEach((line) => {
      if (isProtectedLine(line)) { setAttr(line, KASURE_SEL, null); return; }
      const text = cleanText(line);
      if (text.length < 4) { setAttr(line, KASURE_SEL, null); return; }
      total += 1;
      const hit = hashStr('kasure|' + (line.id || '') + '|' + text.slice(0, 120)) % 100 < 42;
      setAttr(line, KASURE_SEL, hit ? '1' : null);
      if (hit) marked += 1;
    });
    metrics.kasureTotal = total;
    metrics.kasureMarked = marked;
    metrics.kasureRate = total ? marked / total : 0;
  }

  const foldScore = (meta) => (Math.min(meta.len, 70) / 70) * 0.68 + Math.min(meta.depth, 4) * 0.22 + Math.min(meta.links, 2) * 0.04;
  const clearFoldMetrics = () => { metrics.foldTotal = 0; metrics.foldMarked = 0; metrics.foldRate = 0; ef.lastFoldThreshold = -1; };
  const clearGateMetrics = () => { metrics.gateTotal = 0; metrics.gateMarked = 0; ef.lastGateThreshold = -1; };

  function applyFoldback(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : FOLD_BASE;
    let total = 0;
    let marked = 0;
    document.querySelectorAll('.lines .line').forEach((line) => {
      if (isProtectedLine(line)) { setAttr(line, FOLD_ATTR, null); return; }
      if (cleanText(line).length < 2) { setAttr(line, FOLD_ATTR, null); return; }
      total += 1;
      const hit = !!state.foldback && foldScore(lineMetaOf(line)) >= thr;
      setAttr(line, FOLD_ATTR, hit ? '1' : null);
      if (hit) marked += 1;
    });
    metrics.foldTotal = total;
    metrics.foldMarked = marked;
    metrics.foldRate = total ? marked / total : 0;
    ef.lastFoldThreshold = thr;
  }

  function gateScore(item) {
    const title = item.getAttribute('data-page-title') || cleanText(item.querySelector('.title') || item).slice(0, 80) ||
      (item.querySelector('a') ? item.querySelector('a').getAttribute('href') || '' : '');
    return (hashStr('gate|' + title) % 1000) / 1000;
  }

  function applyGate(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : 0.3;
    const scored = Array.from(document.querySelectorAll('.related-page-list .page-list-item:not(.pin)')).map((node) => ({ el: node, score: gateScore(node) }));
    const chosen = new Set();
    if (thr > 0) {
      scored.forEach((s) => { if (s.score < thr) chosen.add(s.el); });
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
    document.querySelectorAll('[' + GATED_ATTR + ']').forEach((node) => { if (!chosen.has(node)) node.removeAttribute(GATED_ATTR); });
    scored.forEach((s) => { if (chosen.has(s.el)) setAttr(s.el, GATED_ATTR, '1'); });
    metrics.gateTotal = scored.length;
    metrics.gateMarked = chosen.size;
    ef.lastGateThreshold = thr;
  }

  function applyAllDom() {
    refreshLineMeta();
    applyDepthAttrs();
    applyKasure();
    if (state.foldback) applyFoldback(ef.lastFoldThreshold >= 0 ? ef.lastFoldThreshold : FOLD_BASE);
    else { clearAttr(FOLD_ATTR); clearFoldMetrics(); }
    if (state.gate) applyGate(ef.lastGateThreshold >= 0 ? ef.lastGateThreshold : 0.3);
    else { clearAttr(GATED_ATTR); clearGateMetrics(); }
    if (state.ott && state.ef.maps.ott) applyEfMaps();
    ef.dirty = true;
  }

  function scheduleApply() {
    if (applyTimer) return;
    applyTimer = window.setTimeout(() => { applyTimer = 0; applyAllDom(); }, 110);
  }

  /* ---------- EF エンジン（無音・テキスト制御） ---------- */
  function computeCarrier() {
    const lines = document.querySelectorAll('.lines .line');
    if (!lines.length) return 0;
    const vh = window.innerHeight || 900;
    const scrollY = window.scrollY || 0;
    const viewTop = scrollY + 44;
    const viewBottom = scrollY + vh;
    let sum = 0;
    let visible = 0;
    for (const line of lines) {
      const meta = lineMetaOf(line);
      let rect = meta.rect;
      if (!rect || rect.v !== layoutVersion) {
        const r = line.getBoundingClientRect();
        rect = { v: layoutVersion, top: r.top + scrollY, bottom: r.bottom + scrollY, height: r.height };
        meta.rect = rect;
      }
      if (rect.bottom <= viewTop || rect.top >= viewBottom || rect.height <= 0) continue;
      sum += meta.weight * (Math.max(0, Math.min(rect.bottom, viewBottom) - Math.max(rect.top, viewTop)) / rect.height);
      visible += 1;
    }
    return visible ? clamp01(Math.tanh((sum / visible) * 1.35 + sum / 36)) : 0;
  }

  function decayTyping(now, dt) {
    while (typing.lastKeys.length && now - typing.lastKeys[0] > 1100) typing.lastKeys.shift();
    typing.transient *= Math.exp(-dt / 420);
    if (typing.transient < 0.001) typing.transient = 0;
  }

  const computeTyping = () => clamp01(Math.tanh((typing.lastKeys.length / 7) * 0.9 + typing.transient * 1.3));

  function computePostFx() {
    const kas = state.kasure ? metrics.kasureRate : 0;
    const fold = state.foldback ? metrics.foldRate : 0;
    const yore = state.yore ? (state.ef.maps.yore ? ef.value : 0.7) : 0;
    const echo = state.echo ? clamp01(ef.echoActivity) : 0;
    return clamp01(Math.tanh(kas * 1.1 + fold * 1.4 + yore * 0.9 + echo));
  }

  function applyEfMaps() {
    const maps = state.ef.maps;
    if (state.kasure && maps.kasure) setKasureAmt(0.16 + ef.value * 0.84);
    else clearKasureAmt();

    if (state.yore && maps.yore) setYoreScale(1.2 + ef.value * 7.3);
    else setYoreScale(9);

    if (state.foldback) {
      const thr = maps.foldback ? clamp(FOLD_BASE - Math.max(0, ef.value - 0.35) * 0.42, 0.92, FOLD_BASE) : FOLD_BASE;
      if (ef.lastFoldThreshold < 0 || Math.abs(thr - ef.lastFoldThreshold) > 0.025) applyFoldback(thr);
    }

    if (state.ott && maps.ott) setOttAmt(0.15 + ef.value * 0.85);
    else clearOttAmt();

    if (state.gate) {
      const thr = 0.3 + (anyMapOn() ? ef.value * 0.36 : 0);
      if (ef.lastGateThreshold < 0 || Math.abs(thr - ef.lastGateThreshold) > 0.03) applyGate(thr);
    }
  }

  function updateEfReadout() {
    if (scopeEf) setText(scopeEf, 'OUT ' + ef.value.toFixed(2));
    const pct = Math.round(ef.value * 20) * 5;
    if (efMiniFill && pct !== ef.lastBarPct) { ef.lastBarPct = pct; setWidth(efMiniFill, pct); }
    CV_KEYS.forEach((key) => {
      const meter = pedalMeters[key];
      if (!meter) return;
      const w = state[key] && state.ef.maps[key] ? pct : 0;
      if (meterState[key] === w) return;
      meterState[key] = w;
      setWidth(meter.fill, w);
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
    if (state.ef.mode === 'fb') target = clamp01(Math.tanh(src + state.ef.fb * ef.value * (0.35 + 0.65 * postfx)));

    const riseMs = 40 + (1 - state.ef.rise) * 720;
    let fallMs = 60 + state.ef.fall * 1200;
    if (state.ef.maps.selfFall) fallMs *= 1 + ef.value * 3.5;
    const tau = Math.max(20, target > ef.value ? riseMs : fallMs);
    ef.value = clamp01(ef.value + (target - ef.value) * (1 - Math.exp(-dt / tau)));
    ef.src = src;
    ef.carrier = carrier;
    ef.typing = typingVal;
    ef.postfx = postfx;
    ef.effectiveRiseMs = riseMs;
    ef.effectiveFallMs = fallMs;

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
      drawScope();
      ef.dirty = false;
    }
  }

  const shouldRun = () => state.open || FX_ORDER.some((k) => !!state[k]);

  function tick(now) {
    ef.raf = 0;
    if (!shouldRun() || document.hidden) { ef.running = false; return; }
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
    for (const node of document.querySelectorAll('scrapbox-select-suggestion, .quick-search, .popup-menu, .dropdown-menu.open, .dropdown-menu.show')) {
      const r = node.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const cs = window.getComputedStyle(node);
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
    const editable = (node) => node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.isContentEditable);
    const inEditor =
      (!inDock && t && ((t.closest && !!t.closest('.editor')) || editable(t))) ||
      (!activeInDock && active && (active.id === 'text-input' || editable(active) || (active.closest && !!active.closest('.editor'))));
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
          document.querySelectorAll('[' + KEYFLASH_ATTR + ']').forEach((node) => node.removeAttribute(KEYFLASH_ATTR));
        }, 130);
      }
      if (dock) {
        dock.setAttribute('data-keyflash', '1');
        window.clearTimeout(dockFlashTimer);
        dockFlashTimer = window.setTimeout(() => { if (dock) dock.removeAttribute('data-keyflash'); }, 90);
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
    if (!shouldRun()) { lastMouseX = ev.clientX; lastMouseY = ev.clientY; return; }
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

  /* ---------- BOUNCE：1-hop 跳ね覗き ---------- */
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
    bouncyTitleEl = el('p', { class: 'cb-bouncy-title', text: '' });
    bouncyLinesEl = el('div');
    bouncyTip = el('div', { id: 'crapbox-bouncy-tip', hidden: true, 'aria-hidden': 'true' },
      el('div', { class: 'cb-bouncy-bar' }, el('span', { text: 'BOUNCY 1-HOP' }), el('span', { text: 'GET' })),
      el('div', { class: 'cb-bouncy-body' }, bouncyTitleEl, bouncyLinesEl));
    document.body.appendChild(bouncyTip);
    return bouncyTip;
  }

  function linkInfo(link) {
    if (!link || link.classList.contains('icon') || link.closest('.icon') || link.querySelector('img') || link.hasAttribute('download')) return null;
    const href = link.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(javascript|mailto|tel):/i.test(href)) return null;
    let u;
    try { u = new URL(link.href, window.location.href); } catch (_err) { return null; }
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.origin !== window.location.origin) return null;
    const info = parseArticlePath(u.pathname);
    if (!info) return null;
    const dp = link.getAttribute('data-page-title');
    const title = dp && dp.trim() ? dp.trim() : info.title;
    if (info.project !== detectProject()) return null;
    if (u.pathname === window.location.pathname) return null;
    if (title === detectTitle().trim()) return null;
    return { project: info.project, title };
  }

  function parseExcerpt(json, title) {
    const raw = Array.isArray(json.lines)
      ? json.lines.map((l) => (l && typeof l.text === 'string' ? l.text : ''))
      : Array.isArray(json.descriptions) ? json.descriptions : [];
    const out = [];
    for (let i = 0; i < raw.length && out.length < 3; i++) {
      let text = String(raw[i] || '').replace(/^\s+/, '');
      if (!text) continue;
      if (out.length === 0 && i === 0 && (text === title || text === json.title)) continue;
      text = text.replace(/\[([^\]]+)\.icon\]/g, '').replace(/\[([^\]]+)\]/g, '$1').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      if (out.length === 0 && (text === title || text === json.title)) continue;
      out.push(text.length > 64 ? text.slice(0, 63) + '…' : text);
    }
    return out;
  }

  async function fetchExcerpt(project, title) {
    const key = project + '|' + title;
    const missAt = bouncyMiss.get(key);
    if (missAt) {
      if (Date.now() - missAt < BOUNCY_MISS_MS) return { title, lines: [], missing: true };
      bouncyMiss.delete(key);
    }
    if (bouncyCache.has(key)) {
      const v = bouncyCache.get(key);
      bouncyCache.delete(key);
      bouncyCache.set(key, v);
      return v;
    }
    if (bouncyInflight.has(key)) return bouncyInflight.get(key);
    const p = (async () => {
      try {
        const res = await window.fetch('/api/pages/v2/' + encodeURIComponent(project) + '/' + encodeURIComponent(title) + '?followRename=true',
          { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (res.status === 404) { const err = new Error('HTTP 404'); err.status = 404; throw err; }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const lines = parseExcerpt(json || {}, title);
        const data = { title: (json && json.title) || title, lines };
        if (!lines.length) {
          bouncyMiss.set(key, Date.now());
          bouncyCache.delete(key);
        } else {
          bouncyMiss.delete(key);
          bouncyCache.set(key, data);
          if (bouncyCache.size > BOUNCY_CACHE_MAX) bouncyCache.delete(bouncyCache.keys().next().value);
        }
        return data;
      } catch (err) {
        if (err && err.status === 404) {
          bouncyMiss.set(key, Date.now());
          if (bouncyMiss.size > BOUNCY_CACHE_MAX) bouncyMiss.delete(bouncyMiss.keys().next().value);
        }
        throw err;
      } finally {
        bouncyInflight.delete(key);
      }
    })();
    bouncyInflight.set(key, p);
    return p;
  }

  const bouncyDelay = () => (state.ef.maps.bouncy ? clamp(300 - ef.value * 140, 160, 300) : 180);

  function shouldShowBouncy() {
    if (!state.ef.maps.bouncy) return true;
    return (bouncyHoverCount - 1) % 4 < Math.round((0.72 + clamp01(ef.value) * 0.28) * 4);
  }

  function hideBouncyTipOnly() {
    if (!bouncyTip) return;
    bouncyTip.hidden = true;
    bouncyTip.classList.remove('is-pop');
  }

  function showBouncyTip(link, data) {
    if (!data || !Array.isArray(data.lines) || !data.lines.length) { hideBouncyTipOnly(); return; }
    const tip = ensureBouncyTip();
    bouncyTitleEl.textContent = data.title;
    bouncyLinesEl.textContent = '';
    tip.classList.remove('is-empty');
    data.lines.forEach((text) => bouncyLinesEl.appendChild(el('p', { class: 'cb-bouncy-line', text })));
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
    left = clamp(left, 8, Math.max(8, vw - tw - 8));
    let top = rect.bottom + 8;
    if (top + th > vh - 8) {
      const above = rect.top - th - 8;
      if (above >= 48) top = above;
      else top = rect.top > vh / 2 ? above : top;
    }
    top = clamp(top, 8, Math.max(8, vh - th - 8));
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
          if (!res || !Array.isArray(res.lines) || !res.lines.length) { hideBouncy(); return; }
          showBouncyTip(link, res);
        })
        .catch(() => { if (req === bouncyReq && bouncyActive === link) hideBouncy(); });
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
    const link = ev.target && ev.target.closest ? ev.target.closest('.lines a.page-link, .editor a.page-link') : null;
    if (!link || link === bouncyActive) return;
    if (ev.relatedTarget && link.contains(ev.relatedTarget)) return;
    const info = linkInfo(link);
    if (!info) { if (bouncyActive) hideBouncy(); return; }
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
      return u.origin === window.location.origin && !!parseArticlePath(u.pathname);
    } catch (_err) { return false; }
  }

  function isArticleRoute() {
    const segs = window.location.pathname.split('/').filter(Boolean);
    return segs.length >= 2 && segs[1] !== 'search' && !!detectTitle().trim();
  }

  function normalizeEchoItem(item) {
    if (!item || typeof item !== 'object' || typeof item.url !== 'string' || typeof item.title !== 'string') return null;
    const title = item.title.trim();
    if (!title || !isArticleUrl(item.url)) return null;
    return { title: title.slice(0, 120), line: typeof item.line === 'string' ? item.line.slice(0, 100) : '', url: item.url };
  }

  function currentPageSnapshot() {
    if (!isArticleRoute()) return null;
    const title = detectTitle().trim();
    if (!title) return null;
    let line = '';
    for (const l of document.querySelectorAll('.lines .line:not(.line-title)')) {
      const t = cleanText(l);
      if (t.length >= 2 && !/^from\s+\d{4}\/\d{2}\/\d{2}$/.test(t)) { line = t; break; }
    }
    return { title: title.slice(0, 120), line: line.slice(0, 100), url: window.location.pathname };
  }

  function ensureEchoStack() {
    if (echoStack) return echoStack;
    echoStack = el('div', { id: 'crapbox-echo-stack', 'aria-label': 'ECHO：直前に見たページ', hidden: true });
    document.body.appendChild(echoStack);
    return echoStack;
  }

  function placeEchoStack(pg) {
    if (!echoStack) return;
    const anchor = pg || document.querySelector('.page') || document.querySelector('.page-list');
    const anchorRect = anchor ? anchor.getBoundingClientRect() : null;
    if (anchorRect && Math.floor(anchorRect.left) >= 120) {
      const leftGap = Math.floor(anchorRect.left);
      Object.assign(echoStack.style, { left: '10px', right: 'auto', top: '54px', bottom: 'auto', maxWidth: Math.min(200, leftGap - 20) + 'px' });
      return;
    }
    Object.assign(echoStack.style, { left: 'auto', right: '12px', top: 'auto', bottom: '56px', maxWidth: 'min(200px, calc(100vw - 24px))' });
  }

  const uniqByUrl = (list, initial) => {
    const seen = new Set(initial);
    return list.filter((item) => !seen.has(item.url) && seen.add(item.url));
  };

  function renderEcho() {
    const stack = ensureEchoStack();
    const show = !!state.echo && echoHist.length > 0;
    stack.textContent = '';
    stack.hidden = !show;
    if (!show) { placeEchoStack(); return; }
    echoHist.slice(0, 3).forEach((item, idx) => {
      const detail = item.title + (item.line ? ' — ' + item.line : '');
      stack.appendChild(el('a', {
        class: 'cb-echo-item', href: item.url, 'data-cb-echo': '-' + (idx + 1), title: detail,
        'aria-label': 'ECHO -' + (idx + 1) + '：' + item.title + ' へ戻る',
      },
        el('span', { class: 'cb-echo-tag', text: 'ECHO -' + (idx + 1) }),
        el('span', { class: 'cb-echo-text', text: detail })));
    });
    placeEchoStack();
  }

  function initEchoRoute() {
    const cur = currentPageSnapshot();
    const rawHist = loadJsonSession(ECHO_HIST_KEY);
    let hist = Array.isArray(rawHist) ? rawHist.map(normalizeEchoItem).filter(Boolean) : [];
    const last = normalizeEchoItem(loadJsonSession(ECHO_LAST_KEY));
    if (!cur) {
      echoHist = uniqByUrl(hist).slice(0, 3);
      renderEcho();
      return;
    }
    if (last && last.url !== cur.url && last.title) {
      hist = [last, ...hist.filter((item) => item.url !== last.url && item.url !== cur.url)];
      ef.echoActivity = 1;
    }
    hist = uniqByUrl(hist, [cur.url]).slice(0, 3);
    saveJsonSession(ECHO_HIST_KEY, hist);
    saveJsonSession(ECHO_LAST_KEY, cur);
    echoHist = hist;
    renderEcho();
  }

  /* ---------- 状態の適用 ---------- */
  const saveEf = () => savePref(STORE.ef, JSON.stringify(state.ef));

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
    if (state[key]) { state.bypass = false; setAttr(root, FX_ATTR[key], 'on'); }
    else setAttr(root, FX_ATTR[key], null);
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
      if (state.foldback) { applyFoldback(FOLD_BASE); applyEfMaps(); }
      else { clearAttr(FOLD_ATTR); clearFoldMetrics(); }
    } else if (key === 'ott') {
      applyDepthAttrs();
      if (!state.ott) { clearAttr(DEPTH_ATTR); clearOttAmt(); root.removeAttribute(KEYFLASH_ATTR); }
      else applyEfMaps();
    } else if (key === 'gate') {
      if (state.gate) applyGate(0.3);
      else { clearAttr(GATED_ATTR); clearGateMetrics(); }
    } else if (key === 'yore') {
      if (state.yore) applyEfMaps();
      else setYoreScale(9);
    } else if (key === 'bouncy') { if (!state.bouncy) hideBouncy(); }
    else if (key === 'echo') renderEcho();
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
    window.setTimeout(() => { if (root.hasAttribute('data-crapbox-flash')) root.removeAttribute('data-crapbox-flash'); }, 120);
  }

  const randomSkip = (count) => Math.floor(Math.random() * (Math.max(0, count - JUMP_LIMIT) + 1));

  async function fetchPageSlice(project, skip) {
    const res = await window.fetch('/api/pages/' + encodeURIComponent(project) + '?limit=' + JUMP_LIMIT + '&skip=' + skip,
      { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' });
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
      if (count > 0) { knownCount = count; saveSession('crapbox-core:count:' + project, String(count)); }
      if (count > JUMP_LIMIT) slice = await fetchPageSlice(project, randomSkip(count));
    } else slice = await fetchPageSlice(project, randomSkip(count));

    const pages = (Array.isArray(slice.pages) ? slice.pages : []).filter((page) => page && typeof page.title === 'string' && page.title.length > 0);
    if (!pages.length) throw new Error('No pages returned');
    const pool = pages.filter((page) => page.title !== current);
    const source = pool.length ? pool : pages;
    const pick = source[Math.floor(Math.random() * source.length)];
    return { title: pick.title, url: '/' + encodeURIComponent(project) + '/' + encodeTitle(pick.title), count, skip: slice.skip, project };
  }

  function findSpaLink(url) {
    let target;
    try { target = new URL(url, window.location.origin); } catch (_err) { return null; }
    const links = document.querySelectorAll('.page-list-item a[href], a.page-link[href], .related-page-list a[href], .grid a[href]');
    for (const a of links) {
      if (a.closest('#crapbox-concept-walker, #crapbox-toy-dock, #crapbox-echo-stack')) continue;
      let u;
      try { u = new URL(a.href, window.location.href); } catch (_err) { continue; }
      if (u.origin === target.origin && u.pathname === target.pathname) return a;
    }
    return null;
  }

  function spaNavigate(url) {
    const existing = findSpaLink(url);
    if (existing) {
      existing.click();
      return true;
    }
    const host = document.querySelector('.app') || document.getElementById('app-container') || document.body;
    if (!host) return false;
    const a = document.createElement('a');
    a.href = url;
    a.tabIndex = -1;
    a.setAttribute('aria-hidden', 'true');
    a.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;';
    host.appendChild(a);
    a.click();
    a.remove();
    return true;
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
    try { target = await chooseJumpTarget(); } catch (_err) {
      finishJumping();
      setMessage('ページを取得できませんでした（再試行）');
      return;
    }
    lastJump = target;
    const remain = reduceMotion.matches ? 0 : Math.max(0, 120 - (performance.now() - jumpingStartedAt));
    window.clearTimeout(jumpingTimer);
    jumpingTimer = window.setTimeout(() => {
      const before = window.location.pathname;
      if (!spaNavigate(target.url)) {
        finishJumping();
        window.location.assign(target.url);
        return;
      }
      let tries = 0;
      const watch = () => {
        if (window.location.pathname !== before) {
          finishJumping();
          checkRoute();
          syncWalkerPlacement();
          return;
        }
        tries += 1;
        if (tries >= 25) {
          finishJumping();
          window.location.assign(target.url);
          return;
        }
        jumpingTimer = window.setTimeout(watch, 100);
      };
      jumpingTimer = window.setTimeout(watch, 80);
    }, remain);
  }

  /* ---------- TOY FX ミニスキフ（ユーロラック／ペダルボード） ---------- */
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
    setText(messageEl, text || '');
    messageEl.hidden = !text;
  }

  const cvDestNames = () => CV_DEST_ORDER.filter((k) => state.ef.maps[k]).map((k) => CV_NAME[k]);

  function activePresetId() {
    const maps = state.ef.maps;
    for (const p of PRESETS) {
      if (state.ef.source !== p.source || state.ef.mode !== p.mode) continue;
      if (FX_ORDER.some((k) => !!state[k] !== p.fx.includes(k))) continue;
      if (ALL_MAP_KEYS.some((k) => !!maps[k] !== p.maps.includes(k))) continue;
      return p.id;
    }
    return '';
  }

  function applyPreset(id) {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    state.bypass = false;
    ALL_MAP_KEYS.forEach((k) => { state.ef.maps[k] = false; });
    FX_ORDER.forEach((k) => setFx(k, preset.fx.includes(k), true));
    preset.maps.forEach((k) => { state.ef.maps[k] = true; });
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
    FX_ORDER.forEach((k) => setFx(k, false, true));
    ALL_MAP_KEYS.forEach((k) => { state.ef.maps[k] = false; });
    state.ef.mode = 'ff';
    saveEf();
    applyEfMaps();
    ef.dirty = true;
    updateLoop();
    syncUi();
  }

  function setBypass(on) {
    if (!on) { state.bypass = false; syncUi(); return; }
    state.bypass = true;
    FX_ORDER.forEach((k) => setFx(k, false, true));
    ALL_MAP_KEYS.forEach((k) => { state.ef.maps[k] = false; });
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
      if (key !== 'selfFall' && !state[key]) setFx(key, true, true);
    }
    saveEf();
    handleMapChange(key);
  }

  function toggleCvJack(key) {
    if (!(key in state.ef.maps)) return;
    if (state.ef.maps[key]) { setMap(key, false); return; }
    state.bypass = false;
    state.ef.maps[key] = true;
    if (!state[key]) setFx(key, true, true);
    saveEf();
    handleMapChange(key);
  }

  function updateClock() {
    if (!clockEl) return;
    const d = new Date();
    setText(clockEl, String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'));
  }

  function syncUi() {
    if (!toggleBtn) return;
    setAttr(controls.theme.btn, 'aria-pressed', state.theme === 'fors' ? 'true' : 'false');

    FX_ORDER.forEach((key) => {
      const c = controls[key];
      if (!c) return;
      const on = !!state[key];
      setAttr(c.btn, 'aria-pressed', on ? 'true' : 'false');
      const pm = pedalMeters[key];
      if (pm) {
        const active = on && !!state.ef.maps[key];
        setAttr(pm.row, 'data-cv-active', active ? '1' : '0');
        if (!active && meterState[key] !== 0) { meterState[key] = 0; setWidth(pm.fill, 0); }
      }
    });

    CV_KEYS.forEach((k) => setAttr(cvBtns[k], 'aria-pressed', state.ef.maps[k] ? 'true' : 'false'));
    setAttr(selfBtn, 'aria-pressed', state.ef.maps.selfFall ? 'true' : 'false');

    const dests = cvDestNames();
    const destTxt = dests.length ? dests.join(' · ') : 'UNPATCHED';
    if (cvOutEl) {
      setText(cvOutEl, destTxt);
      setAttr(cvOutEl, 'title', destTxt);
      setAttr(cvOutEl, 'data-empty', dests.length ? '0' : '1');
    }

    const activePreset = activePresetId();
    Object.keys(presetBtns).forEach((id) => setAttr(presetBtns[id], 'aria-pressed', id === activePreset ? 'true' : 'false'));
    Object.keys(sourceBtns).forEach((k) => setAttr(sourceBtns[k], 'aria-pressed', state.ef.source === k ? 'true' : 'false'));

    const fbOn = state.ef.mode === 'fb';
    setAttr(modeBtn, 'aria-pressed', fbOn ? 'true' : 'false');
    setAttr(modeBtn, 'data-mode', fbOn ? 'fb' : 'ff');

    ['rise', 'fall', 'fb'].forEach((key) => {
      const v = String(Math.round(state.ef[key] * 100));
      if (rangeInputs[key] && rangeInputs[key].value !== v) rangeInputs[key].value = v;
      setText(rangeOuts[key], v);
    });
    setAttr(fbRow, 'data-disabled', fbOn ? 'false' : 'true');
    if (fbInput) fbInput.disabled = !fbOn;
    setAttr(bypassBtn, 'aria-pressed', state.bypass ? 'true' : 'false');

    const anyOn = FX_ORDER.some((k) => state[k]) || !!state.ef.maps.selfFall;
    if (toggleLed) toggleLed.classList.toggle('is-on', anyOn);
    setAttr(toggleBtn, 'data-any-on', anyOn ? '1' : '0');
    setAttr(toggleBtn, 'aria-expanded', state.open ? 'true' : 'false');
    setAttr(toggleBtn, 'aria-label', state.open ? 'FX RACK を閉じる' : 'FX RACK を開く');
    setText(caretEl, state.open ? '−' : '+');
    if (panelEl) panelEl.hidden = !state.open;

    if (jumpBtn) {
      jumpBtn.disabled = state.jumping;
      setAttr(jumpBtn, 'aria-busy', state.jumping ? 'true' : 'false');
    }
    setAttr(walkerEl, 'data-jumping', state.jumping ? '1' : '0');
    updateEfReadout();
  }

  function setOpen(open) {
    state.open = !!open;
    if (state.open) {
      ef.dirty = true;
      drawWalkerPlate();
      drawScope();
      updateEfReadout();
    } else hideBouncy();
    updateLoop();
    syncUi();
  }

  function makeFader(key, label, value, topExtra) {
    const out = el('span', { class: 'cb-fader-val', text: String(Math.round(value * 100)) });
    const input = el('input', {
      class: 'cb-range', type: 'range', min: '0', max: '100', step: '1', 'data-cb-range': key,
      'aria-label': label + ' エンベロープ', title: label + ' エンベロープ', value: String(Math.round(value * 100)),
    });
    rangeInputs[key] = input;
    rangeOuts[key] = out;
    return el('div', { class: 'cb-fader', 'data-range-row': key },
      el('div', { class: 'cb-fader-top' }, el('span', { class: 'cb-fader-label', text: label }), topExtra, out), input);
  }

  function mountDock() {
    if (document.getElementById('crapbox-toy-dock')) return;

    toggleLed = el('span', { class: 'cb-dock-led', 'aria-hidden': 'true' });
    efMiniFill = el('span', { class: 'cb-dock-ef-fill' });
    clockEl = el('span', { class: 'cb-dock-clock', text: '--:--', 'aria-label': '現在時刻' });
    caretEl = el('span', { class: 'cb-dock-caret', text: '+', 'aria-hidden': 'true' });
    toggleBtn = btn({
      class: 'cb-dock-toggle', 'aria-controls': 'crapbox-toy-panel', 'aria-expanded': 'false',
      on: { click: () => setOpen(!state.open) },
    }, toggleLed, el('span', { class: 'cb-dock-title', text: 'FX RACK' }), el('span', { class: 'cb-dock-ef', 'aria-hidden': 'true' }, efMiniFill), clockEl, caretEl);

    const themeBtn = btn({
      class: 'cb-tgl cb-fors', 'data-cb-switch': 'theme', 'aria-pressed': 'false', 'aria-label': 'FORS 盤へ切替', title: 'FORS 盤（マスタード盤 ⇄ アルミ灰盤）',
      on: { click: () => setTheme(state.theme === 'fors' ? 'manila' : 'fors', true) },
    }, el('span', { class: 'cb-tgl-led', 'aria-hidden': 'true' }), 'FORS');
    controls.theme = { btn: themeBtn };

    bypassBtn = btn({
      class: 'cb-bypass', 'data-cb-bypass': '1', 'aria-pressed': 'false', text: 'BYPASS',
      'aria-label': 'BYPASS：全 FX・CV パッチ・FB を一括バイパス', title: 'BYPASS：全 FX・CV パッチ・FB を一括バイパス',
      on: { click: () => setBypass(!state.bypass) },
    });

    const patch = el('section', { class: 'cb-patch', 'aria-label': 'PATCH' },
      el('div', { class: 'cb-row-head' }, el('span', { class: 'cb-row-title', text: 'PATCH' }), el('span', { class: 'cb-row-sub', text: 'BANK 01–04' })),
      el('div', { class: 'cb-banks', role: 'group', 'aria-label': 'PATCH プリセット' },
        PRESETS.map((p) => {
          const b = btn({
            class: 'cb-bank', 'data-cb-preset': p.id, 'aria-pressed': 'false', text: p.label, 'aria-label': p.label + ' パッチ',
            title: p.label + '：' + SOURCE_LABEL[p.source] + ' → ' + p.fx.map((k) => k.toUpperCase()).join(' + '),
            on: { click: () => applyPreset(p.id) },
          });
          presetBtns[p.id] = b;
          return b;
        })));

    scopeCanvas = el('canvas', {
      class: 'cb-scope-canvas', id: 'crapbox-ef-scope', width: 288, height: 38, role: 'img', 'aria-label': 'CV OUT の 1-bit オシロスコープ',
    });
    scopeEf = el('span', { class: 'cb-mod-out', text: 'OUT 0.00' });

    const srcSeg = el('div', { class: 'cb-seg', role: 'group', 'aria-label': 'SRC' },
      SOURCES.map(([key, label, title]) => {
        const b = btn({
          class: 'cb-seg-btn', text: label, 'data-cb-source': key, 'aria-pressed': 'false', 'aria-label': title, title,
          on: { click: () => { state.ef.source = key; saveEf(); ef.dirty = true; syncUi(); } },
        });
        sourceBtns[key] = b;
        return b;
      }));

    modeBtn = btn({
      class: 'cb-mode-btn', text: 'FF/FB', 'data-cb-mode': '1', 'aria-pressed': 'false',
      'aria-label': 'FF / FB トグル：FB で OUT を FALL へ再帰', title: 'FF / FB トグル：FB で OUT を FALL へ再帰',
      on: { click: () => { state.ef.mode = state.ef.mode === 'fb' ? 'ff' : 'fb'; saveEf(); ef.dirty = true; updateLoop(); syncUi(); } },
    });

    fbRow = el('div', { class: 'cb-fader', 'data-range-row': 'fb' },
      el('div', { class: 'cb-fader-top' },
        el('span', { class: 'cb-fader-label', text: 'FB' }),
        modeBtn,
        rangeOuts.fb = el('span', { class: 'cb-fader-val', text: String(Math.round(state.ef.fb * 100)) })),
      fbInput = el('input', {
        class: 'cb-range', type: 'range', min: '0', max: '100', step: '1', 'data-cb-range': 'fb',
        'aria-label': 'FB フィードバック量', title: 'FB フィードバック量', value: String(Math.round(state.ef.fb * 100)),
      }));
    rangeInputs.fb = fbInput;

    const faders = el('div', { class: 'cb-faders', role: 'group', 'aria-label': 'ENV' },
      makeFader('rise', 'RISE', state.ef.rise), makeFader('fall', 'FALL', state.ef.fall), fbRow);

    cvOutEl = el('span', { class: 'cb-cv-dest', text: 'UNPATCHED', 'data-empty': '1' });
    selfBtn = btn({
      class: 'cb-self-btn', 'data-cb-self': '1', 'aria-pressed': 'false',
      'aria-label': 'SELF：OUT を自身の FALL へ再帰パッチ', title: 'SELF：OUT を自身の FALL へ再帰パッチ',
      on: { click: () => setMap('selfFall', !state.ef.maps.selfFall) },
    }, el('span', { class: 'cb-led', 'aria-hidden': 'true' }), el('span', { text: '◎ SELF' }));

    const mod = el('section', { class: 'cb-mod', 'aria-label': 'MOD // ENV FOLLOWER' },
      el('div', { class: 'cb-mod-head' }, el('span', { class: 'cb-mod-title', text: 'MOD // ENV FOLLOWER' }), scopeEf),
      scopeCanvas,
      el('div', { class: 'cb-src-row' }, el('span', { class: 'cb-mini-label', text: 'SRC' }), srcSeg),
      faders,
      el('div', { class: 'cb-cv-row' },
        el('div', { class: 'cb-cv-out' }, el('span', { class: 'cb-cv-label', text: 'CV OUT ──▶' }), cvOutEl),
        selfBtn));

    const chain = el('section', { class: 'cb-chain', 'aria-label': 'FX CHAIN' },
      el('div', { class: 'cb-chain-head' }, el('span', { class: 'cb-chain-title', text: 'FX CHAIN' }), el('span', { class: 'cb-chain-path', text: 'MIDI → AUDIO' })));
    PEDALS.forEach(([label, defs]) => {
      const group = el('div', { class: 'cb-chain-group' },
        defs.map(([key, name, tag, hasCv]) => {
          const fill = el('span', { class: 'cb-pedal-meter-fill' });
          const sw = btn({
            class: 'cb-pedal-sw', 'data-cb-switch': key, 'aria-pressed': 'false',
            'aria-label': name + ' / ' + tag + ' ペダル ON/OFF', title: name + ' / ' + tag,
            on: { click: () => { state.bypass = false; setFx(key, !state[key], true); } },
          },
            el('span', { class: 'cb-pedal-led', 'aria-hidden': 'true' }),
            el('span', { class: 'cb-pedal-name', text: name }),
            el('span', { class: 'cb-pedal-tag', text: tag }),
            el('span', { class: 'cb-pedal-meter', 'aria-hidden': 'true' }, fill));
          let cvSlot;
          if (hasCv) {
            cvBtns[key] = btn({
              class: 'cb-jack', 'data-cb-cv': key, 'aria-pressed': 'false',
              'aria-label': name + ' CV IN ジャック', title: 'CV IN ── ' + name + '（クリックでパッチ／解除）',
              on: { click: () => toggleCvJack(key) },
            }, el('span', { class: 'cb-jack-glyph', text: '◎', 'aria-hidden': 'true' }), el('span', { class: 'cb-jack-txt', text: 'CV' }));
            cvSlot = cvBtns[key];
          } else cvSlot = el('span', { class: 'cb-tap', text: '3-TAP', 'aria-hidden': 'true' });
          const row = el('div', { class: 'cb-pedal', 'data-cb-pedal': key }, sw, cvSlot);
          pedalMeters[key] = { row, fill };
          controls[key] = { btn: sw };
          return row;
        }));
      chain.appendChild(el('div', { class: 'cb-chain-sec', text: label }));
      chain.appendChild(group);
    });

    messageEl = el('p', { class: 'cb-dock-msg', role: 'status', 'aria-live': 'polite', text: '', hidden: true });
    const skiff = el('div', { class: 'cb-skiff' },
      ['tl', 'tr', 'bl', 'br'].map((pos) => el('span', { class: 'cb-screw cb-screw-' + pos, text: '⊕', 'aria-hidden': 'true' })),
      el('div', { class: 'cb-skiff-top' }, el('span', { class: 'cb-skiff-title', text: 'FX SKIFF' }), themeBtn, bypassBtn),
      patch, mod, chain, messageEl);
    panelEl = el('div', { class: 'cb-dock-panel', id: 'crapbox-toy-panel', hidden: true }, skiff);

    ['rise', 'fall', 'fb'].forEach((key) => {
      rangeInputs[key].addEventListener('input', () => {
        const v = Number(rangeInputs[key].value);
        if (!Number.isFinite(v)) return;
        state.ef[key] = clamp01(v / 100);
        setText(rangeOuts[key], String(Math.round(state.ef[key] * 100)));
        saveEf();
        ef.dirty = true;
      });
      rangeInputs[key].addEventListener('change', () => { saveEf(); ef.dirty = true; });
    });

    dock = el('div', { id: 'crapbox-toy-dock', role: 'region', 'aria-label': 'FX RACK' }, toggleBtn, panelEl);
    dock.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && state.open) { setOpen(false); toggleBtn.focus(); }
    });
    document.body.appendChild(dock);

    scopeCtx = scopeCanvas.getContext('2d');
    scopeCtx.imageSmoothingEnabled = false;
    updateClock();
    if (!clockTimer) clockTimer = window.setInterval(updateClock, 1000);
  }

  /* ---------- ルート監視・初期化 ---------- */
  function checkRoute() {
    const key = window.location.pathname + '|' + detectTitle();
    if (key === routeKey) return;
    routeKey = key;
    layoutVersion += 1;
    hideBouncy();
    initEchoRoute();
    refreshLineMeta();
    applyAllDom();
    injectCursorFix();
    ef.dirty = true;
    syncWalkerPlacement();
    if (state.jumping) finishJumping();
    if (state.open) drawScope();
  }

  const OWN_UI = '#crapbox-toy-dock, #crapbox-concept-walker, #crapbox-echo-stack, #crapbox-bouncy-tip, #crapbox-core-cursor-fix, #crapbox-yore-svg, .scroll-bar-overlay';

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver((records) => {
      if (!records.some((rec) => { const n = rec.target.nodeType === 1 ? rec.target : rec.target.parentElement; return !n || !n.closest || !n.closest(OWN_UI); })) return;
      layoutVersion += 1;
      checkRoute();
      if (walkerEl && !walkerEl.isConnected) syncWalkerPlacement();
      else scheduleWalkerPlacement();
      if (state.kasure || state.foldback || state.ott || state.gate) scheduleApply();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function loadState() {
    state.theme = loadPref(STORE.theme) === 'fors' ? 'fors' : 'manila';
    ['yore', 'kasure', 'foldback', 'ott', 'bouncy', 'echo', 'gate'].forEach((k) => { state[k] = loadPref(STORE[k]) === 'on'; });
    const next = { source: 'carrier', rise: 0.55, fall: 0.5, mode: 'ff', fb: 0.35, maps: emptyMaps() };
    let saved = null;
    try { saved = JSON.parse(loadPref(STORE.ef) || 'null'); } catch (_err) { saved = null; }
    if (saved && typeof saved === 'object') {
      if (['carrier', 'typing', 'postfx'].includes(saved.source)) next.source = saved.source;
      ['rise', 'fall', 'fb'].forEach((k) => {
        if (typeof saved[k] === 'number' && Number.isFinite(saved[k])) next[k] = clamp01(saved[k]);
      });
      if (saved.mode === 'fb') next.mode = 'fb';
      if (saved.maps && typeof saved.maps === 'object') ALL_MAP_KEYS.forEach((k) => { next.maps[k] = !!saved.maps[k]; });
    }
    state.ef = next;
  }

  function init() {
    injectCursorFix();
    loadState();
    root.setAttribute('data-crapbox-theme', state.theme);
    Object.keys(FX_ATTR).forEach((key) => {
      if (state[key]) root.setAttribute(FX_ATTR[key], 'on');
      else if (root.hasAttribute(FX_ATTR[key])) root.removeAttribute(FX_ATTR[key]);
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
    document.addEventListener('visibilitychange', () => { updateLoop(); updateWalkerLoop(); });

    let walkerResizeTimer = 0;
    window.addEventListener('resize', () => {
      layoutVersion += 1;
      hideBouncy();
      window.clearTimeout(walkerResizeTimer);
      walkerResizeTimer = window.setTimeout(() => {
        syncWalkerPlacement();
        resizeWalkerCanvas();
        updateWalkerLoop();
        placeEchoStack();
      }, 80);
    });
    document.addEventListener('load', () => { layoutVersion += 1; }, true);
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', () => { layoutVersion += 1; });
    }

    const onMotionChange = () => {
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
    setOpen,
    setFx,
    setMap,
    getStatus: () => {
      const dests = cvDestNames();
      return 'OUT ' + ef.value.toFixed(2) + ' → ' + (dests.length ? dests.join(' · ') : 'UNPATCHED');
    },
    getState: () => ({
      theme: state.theme, yore: state.yore, kasure: state.kasure, foldback: state.foldback, ott: state.ott,
      bouncy: state.bouncy, echo: state.echo, gate: state.gate, bypass: state.bypass, open: state.open,
      jumping: state.jumping, maps: Object.assign({}, state.ef.maps),
    }),
    getEf: () => ({
      value: Math.round(ef.value * 1000) / 1000, src: Math.round(ef.src * 1000) / 1000, carrier: Math.round(ef.carrier * 1000) / 1000,
      typing: Math.round(ef.typing * 1000) / 1000, postfx: Math.round(ef.postfx * 1000) / 1000,
      source: state.ef.source, mode: state.ef.mode, rise: state.ef.rise, fall: state.ef.fall, fb: state.ef.fb,
      maps: Object.assign({}, state.ef.maps), running: ef.running, raf: ef.raf,
      effectiveRiseMs: ef.effectiveRiseMs, effectiveFallMs: ef.effectiveFallMs,
      kasureAmt: ef.lastKasureAmt, yoreScale: ef.lastYoreScale, foldThreshold: ef.lastFoldThreshold, gateThreshold: ef.lastGateThreshold,
      metrics: Object.assign({}, metrics), bouncyHoverCount, echoHist: echoHist.slice(),
    }),
    getLastJump: () => lastJump,
    getWalker: () => ({
      mode: walkerEl ? walkerEl.getAttribute('data-mode') : '',
      context: walkerEl ? walkerEl.getAttribute('data-context') : '',
      dir: plateWalk.dir, rev: plateWalk.rev, progress: Math.round(plateWalk.progress * 1000) / 1000,
      trailEnd: Math.round(plateWalk.trailEnd * 1000) / 1000,
      pos: Math.round(plateWalk.progress * 100), prints: plateWalk.particles.length,
      running: !!walkerTimer, inView: walkerInView,
    }),
  };

  injectCursorFix();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
