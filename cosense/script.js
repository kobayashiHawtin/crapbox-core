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

  /* ---------- 上部ワイド風景ステージ：等高線の地形・軌跡・折り返し印・気象（常時表示） ---------- */
  const HERO_TAU = Math.PI * 2;
  const HERO_BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  const HERO_PALETTES = {
    paper: { paper: '#F6F3EA', ink: '#151515', inkRgb: '21,21,21', accent: '#1F8F6C', accentRgb: '31,143,108' },
    fors: { paper: '#F4F4F5', ink: '#141418', inkRgb: '20,20,24', accent: '#6E5699', accentRgb: '110,86,153' },
  };
  const HERO_PRESET = { contourMinor: 0.36, contourMajor: 0.72, dither: 0.60, rain: 0.22, wind: 0.18, mist: 0.16, marker: 1.00 };
  const HERO_MS = [
    [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]],
    [[2, 3]], [[0, 2]], [[0, 1], [2, 3]], [[1, 2]], [[3, 1]], [[0, 1]], [[3, 0]], [],
  ];
  const HERO_FRAME_MS = 1000 / 30;
  const heroMarker = { s: 0, sFrac: 0.18, trailA: 0, trailB: 0, ready: false };
  const heroFolds = [];
  const heroPointer = { active: false, x: 0, y: 0, vx: 0, vy: 0, strength: 0, lastT: 0 };
  let heroW = 0;
  let heroH = 0;
  let heroDPR = 1;
  let heroGrid = null;
  let heroGeo = null;
  let heroContour = null;
  let heroHighlight = null;
  let heroMistFar = null;
  let heroMistNear = null;
  let heroDirection = 1;
  let heroDirValue = 1;
  let heroDirVel = 0;
  let heroSimTime = 0;
  let heroLastTs = 0;
  let heroFrameAcc = 0;
  let heroRainPool = [];
  let heroWindPool = [];
  let heroRainCount = 0;
  let heroWindCount = 0;
  let heroMistFarOff = 0;
  let heroMistNearOff = 0;
  let walkerEl = null;
  let walkerCanvas = null;
  let walkerCtx = null;
  let walkerStage = null;
  let walkerRaf = 0;
  let walkerInView = true;

  const heroPalette = () => (state.theme === 'fors' ? HERO_PALETTES.fors : HERO_PALETTES.paper);
  const heroEf = () => clamp01(ef.value);
  const heroClamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
  const heroSmooth = (t) => { t = heroClamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const heroBayerAt = (x, y) => (HERO_BAYER4[y & 3][x & 3] + 0.5) / 16;

  /* ---------- 地形（正規化座標の高度場） ---------- */
  function heroBump(u, v, cx, cy, sx, sy, amp) {
    const dx = (u - cx) / sx;
    const dy = (v - cy) / sy;
    return amp * Math.exp(-(dx * dx + dy * dy) * 1.6);
  }

  function heroHeightAt(u, v) {
    let h = 0.20 + 0.035 * Math.sin(u * 7.2 + 0.6) + 0.02 * Math.cos(v * 6.4 + u * 3.1);
    h += heroBump(u, v, 0.18, 0.54, 0.10, 0.30, 0.58);
    h += heroBump(u, v, 0.34, 0.40, 0.085, 0.26, 0.42);
    h += heroBump(u, v, 0.55, 0.62, 0.12, 0.26, 0.40);
    h += heroBump(u, v, 0.82, 0.44, 0.10, 0.28, 0.46);
    h -= heroBump(u, v, 0.47, 0.90, 0.08, 0.22, 0.20);
    const warp = 0.016 * Math.sin(u * 23 + v * 4.0 + 0.4) + 0.008 * Math.sin(v * 6.5 - u * 9 + 1.3);
    h += warp * (0.35 + h);
    h += 0.006 * Math.sin(u * 45 + v * 5.2) * Math.sin(v * 9.1 - u * 13 + 0.5);
    return h;
  }

  function heroEdgePoint(edge, x, y, a, b, c, d, L, cell) {
    if (edge === 0) return [x + (L - a) / (b - a) * cell, y];
    if (edge === 1) return [x + cell, y + (L - b) / (c - b) * cell];
    if (edge === 2) return [x + (L - d) / (c - d) * cell, y + cell];
    return [x, y + (L - a) / (d - a) * cell];
  }

  function heroBuildGrid() {
    const cell = Math.max(1.6, heroW / 760);
    const cols = Math.ceil(heroW / cell) + 1;
    const rows = Math.ceil(heroH / cell) + 1;
    const h = new Float32Array(cols * rows);
    const gx = new Float32Array(cols * rows);
    const gy = new Float32Array(cols * rows);
    let i, j, idx, il, ir, jt, jb;
    for (j = 0; j < rows; j++) {
      const v = Math.min(1, j * cell / heroH);
      for (i = 0; i < cols; i++) {
        const u = Math.min(1, i * cell / heroW);
        h[j * cols + i] = heroHeightAt(u, v);
      }
    }
    for (j = 0; j < rows; j++) {
      for (i = 0; i < cols; i++) {
        idx = j * cols + i;
        il = i > 0 ? i - 1 : i;
        ir = i < cols - 1 ? i + 1 : i;
        jt = j > 0 ? j - 1 : j;
        jb = j < rows - 1 ? j + 1 : j;
        gx[idx] = (h[j * cols + ir] - h[j * cols + il]) / ((ir - il) * cell || 1);
        gy[idx] = (h[jb * cols + i] - h[jt * cols + i]) / ((jb - jt) * cell || 1);
      }
    }
    heroGrid = { cell: cell, cols: cols, rows: rows, h: h, gx: gx, gy: gy };
  }

  function heroLevelSegments(level) {
    const segs = [];
    const g = heroGrid;
    const cell = g.cell, cols = g.cols, rows = g.rows, h = g.h;
    for (let j = 0; j < rows - 1; j++) {
      const y = j * cell;
      for (let i = 0; i < cols - 1; i++) {
        const idx = j * cols + i;
        const a = h[idx], b = h[idx + 1], d = h[idx + cols], c = h[idx + cols + 1];
        const k = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
        if (k === 0 || k === 15) continue;
        const x = i * cell;
        const pairs = HERO_MS[k];
        for (let p = 0; p < pairs.length; p++) {
          const p1 = heroEdgePoint(pairs[p][0], x, y, a, b, c, d, level, cell);
          const p2 = heroEdgePoint(pairs[p][1], x, y, a, b, c, d, level, cell);
          segs.push([p1[0], p1[1], p2[0], p2[1]]);
        }
      }
    }
    return segs;
  }

  const heroKeyOf = (x, y) => Math.round(x * 100) + ',' + Math.round(y * 100);

  function heroChainSegments(segs) {
    const map = new Map();
    let i;
    for (i = 0; i < segs.length; i++) {
      const s = segs[i];
      const ka = heroKeyOf(s[0], s[1]);
      const kb = heroKeyOf(s[2], s[3]);
      if (!map.has(ka)) map.set(ka, []);
      if (!map.has(kb)) map.set(kb, []);
      map.get(ka).push([i, 0]);
      map.get(kb).push([i, 1]);
    }
    const used = new Uint8Array(segs.length);
    const lines = [];
    for (i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const pts = [[segs[i][0], segs[i][1]], [segs[i][2], segs[i][3]]];
      let guard = 0;
      while (guard++ < segs.length + 4) {
        const kf = heroKeyOf(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        const list = map.get(kf) || [];
        let moved = false;
        for (let m = 0; m < list.length; m++) {
          const e = list[m];
          if (used[e[0]]) continue;
          used[e[0]] = 1;
          const sg = segs[e[0]];
          pts.push(e[1] === 0 ? [sg[2], sg[3]] : [sg[0], sg[1]]);
          moved = true;
          break;
        }
        if (!moved) break;
      }
      guard = 0;
      while (guard++ < segs.length + 4) {
        const kp = heroKeyOf(pts[0][0], pts[0][1]);
        const list2 = map.get(kp) || [];
        let moved2 = false;
        for (let n = 0; n < list2.length; n++) {
          const e2 = list2[n];
          if (used[e2[0]]) continue;
          used[e2[0]] = 1;
          const sg2 = segs[e2[0]];
          pts.unshift(e2[1] === 0 ? [sg2[2], sg2[3]] : [sg2[0], sg2[1]]);
          moved2 = true;
          break;
        }
        if (!moved2) break;
      }
      const first = pts[0], last = pts[pts.length - 1];
      const closed = pts.length > 3 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.6;
      lines.push({ pts: pts, closed: closed });
    }
    return lines;
  }

  function heroPerimeterOf(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return total;
  }

  function heroResampleLoop(pts) {
    const src = pts.slice();
    const f = src[0], l = src[src.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) > 0.01) src.push([f[0], f[1]]);
    const cum = [0];
    let i;
    for (i = 1; i < src.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]));
    }
    const total = cum[cum.length - 1];
    if (total < 60) return null;
    const n = Math.max(24, Math.round(total / 2.5));
    const step = total / n;
    const out = [];
    let seg = 0;
    for (i = 0; i < n; i++) {
      const target = i * step;
      while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
      const span = cum[seg + 1] - cum[seg] || 1e-6;
      const t = (target - cum[seg]) / span;
      out.push({
        x: src[seg][0] + (src[seg + 1][0] - src[seg][0]) * t,
        y: src[seg][1] + (src[seg + 1][1] - src[seg][1]) * t,
      });
    }
    return { path: out, n: n, length: total, step: step, closed: true };
  }

  function heroFallbackLoop(level) {
    const pts = [];
    const cx = heroW * 0.30, cy = heroH * 0.54, rx = heroW * 0.16, ry = heroH * 0.28;
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * HERO_TAU;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    const r = heroResampleLoop(pts);
    if (r) r.level = level;
    return r;
  }

  function heroDrawTicks(c, hair) {
    const pal = heroPalette();
    c.save();
    c.strokeStyle = 'rgba(' + pal.inkRgb + ',0.42)';
    c.lineWidth = hair;
    c.beginPath();
    let x, y, l;
    for (x = 44; x < heroW - 16; x += 64) {
      l = ((x - 44) / 64) % 4 === 0 ? 5 : 2.5;
      c.moveTo(x + 0.5 / heroDPR, 2); c.lineTo(x + 0.5 / heroDPR, 2 + l);
      if (x < heroW - 110) { c.moveTo(x + 0.5 / heroDPR, heroH - 2); c.lineTo(x + 0.5 / heroDPR, heroH - 2 - l); }
    }
    for (y = 18; y < heroH - 10; y += 20) {
      c.moveTo(2, y + 0.5 / heroDPR); c.lineTo(5, y + 0.5 / heroDPR);
      c.moveTo(heroW - 2, y + 0.5 / heroDPR); c.lineTo(heroW - 5, y + 0.5 / heroDPR);
    }
    c.moveTo(7, 14); c.lineTo(7, 7); c.lineTo(14, 7);
    c.moveTo(heroW - 7, 14); c.lineTo(heroW - 7, 7); c.lineTo(heroW - 14, 7);
    if (heroH > 90) {
      c.moveTo(7, heroH - 14); c.lineTo(7, heroH - 7); c.lineTo(14, heroH - 7);
      c.moveTo(heroW - 7, heroH - 14); c.lineTo(heroW - 7, heroH - 7); c.lineTo(heroW - 14, heroH - 7);
    }
    c.stroke();

    c.font = '600 9px "JetBrains Mono", "Cascadia Mono", monospace';
    c.textBaseline = 'top';
    const labels = [
      [52, 6, '141°26′E'],
      [Math.round(heroW * 0.40), 6, '43°03′N'],
      [Math.round(heroW * 0.64), 6, '141°27′E'],
    ];
    if (heroH > 100) labels.push([Math.round(heroW * 0.24), heroH - 13, 'MOERENUMA / 43.06N']);
    c.fillStyle = pal.paper;
    let i, lb, w;
    for (i = 0; i < labels.length; i++) {
      lb = labels[i];
      if (lb[0] > heroW - 120) continue;
      w = c.measureText(lb[2]).width;
      c.fillRect(lb[0] - 2, lb[1] - 1, w + 4, 11);
    }
    c.fillStyle = 'rgba(' + pal.inkRgb + ',0.62)';
    for (i = 0; i < labels.length; i++) {
      lb = labels[i];
      if (lb[0] > heroW - 120) continue;
      c.fillText(lb[2], lb[0], lb[1]);
    }
    c.restore();
  }

  function heroBuildTerrain() {
    const pal = heroPalette();
    heroBuildGrid();
    heroContour = document.createElement('canvas');
    heroContour.width = walkerCanvas.width;
    heroContour.height = walkerCanvas.height;
    const oc = heroContour.getContext('2d');
    oc.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);

    heroHighlight = document.createElement('canvas');
    heroHighlight.width = walkerCanvas.width;
    heroHighlight.height = walkerCanvas.height;
    const hc = heroHighlight.getContext('2d');
    hc.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);

    const dw = walkerCanvas.width, dh = walkerCanvas.height;
    const img = oc.createImageData(dw, dh);
    const data = img.data;
    const ink = pal.inkRgb.split(',').map((n) => parseInt(n, 10));
    const g = heroGrid;
    const cell = g.cell, cols = g.cols, rows = g.rows, gh = g.h, ggx = g.gx, ggy = g.gy;
    const maxD = 0.36 * HERO_PRESET.dither;
    const shade = 0.34;
    let k, px, py, i, j, tx, ty, idx, w00, w10, w01, w11, hVal, elev, gxVal, gyVal, nx, ny, inv, lam, dens, o;
    for (py = 0; py < dh; py++) {
      const fy = ((py + 0.5) / heroDPR) / cell;
      j = Math.floor(fy);
      if (j < 0) j = 0; else if (j > rows - 2) j = rows - 2;
      ty = heroClamp(fy - j, 0, 1);
      for (px = 0; px < dw; px++) {
        const fx = ((px + 0.5) / heroDPR) / cell;
        i = Math.floor(fx);
        if (i < 0) i = 0; else if (i > cols - 2) i = cols - 2;
        tx = heroClamp(fx - i, 0, 1);
        idx = j * cols + i;
        w00 = (1 - tx) * (1 - ty); w10 = tx * (1 - ty); w01 = (1 - tx) * ty; w11 = tx * ty;
        hVal = gh[idx] * w00 + gh[idx + 1] * w10 + gh[idx + cols] * w01 + gh[idx + cols + 1] * w11;
        if (hVal < shade) continue;
        elev = heroSmooth((hVal - shade) / (0.81 - shade));
        gxVal = ggx[idx] * w00 + ggx[idx + 1] * w10 + ggx[idx + cols] * w01 + ggx[idx + cols + 1] * w11;
        gyVal = ggy[idx] * w00 + ggy[idx + 1] * w10 + ggy[idx + cols] * w01 + ggy[idx + cols + 1] * w11;
        nx = -gxVal * 26; ny = -gyVal * 26;
        inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        lam = Math.max(0, (nx * -0.48 + ny * -0.52 + 0.706) * inv);
        dens = maxD * elev * (0.30 + 0.90 * lam);
        if (dens <= heroBayerAt(px, py)) continue;
        o = (py * dw + px) * 4;
        data[o] = ink[0]; data[o + 1] = ink[1]; data[o + 2] = ink[2]; data[o + 3] = 225;
      }
    }
    oc.putImageData(img, 0, 0);

    const levels = [];
    for (k = 0; k < 16; k++) levels.push(0.08 + k * 0.0445);
    const hair = Math.max(0.75, 1 / heroDPR);
    const minorPaths = [], majorPaths = [];
    let best = null;
    for (k = 0; k < levels.length; k++) {
      const segs = heroLevelSegments(levels[k]);
      const path = new Path2D();
      for (let s = 0; s < segs.length; s++) {
        path.moveTo(segs[s][0], segs[s][1]);
        path.lineTo(segs[s][2], segs[s][3]);
      }
      const major = (k % 4 === 1);
      if (major) majorPaths.push(path); else minorPaths.push(path);
      if (k >= 3 && k <= 12) {
        const lines = heroChainSegments(segs);
        for (let li = 0; li < lines.length; li++) {
          if (!lines[li].closed) continue;
          const per = heroPerimeterOf(lines[li].pts);
          if (!best || per > best.per) best = { per: per, pts: lines[li].pts, level: levels[k] };
        }
      }
    }

    oc.lineCap = 'round';
    oc.lineJoin = 'round';
    oc.strokeStyle = 'rgba(' + pal.inkRgb + ',' + HERO_PRESET.contourMinor + ')';
    oc.lineWidth = hair;
    for (k = 0; k < minorPaths.length; k++) oc.stroke(minorPaths[k]);
    oc.strokeStyle = 'rgba(' + pal.inkRgb + ',' + HERO_PRESET.contourMajor + ')';
    oc.lineWidth = hair * 1.55;
    for (k = 0; k < majorPaths.length; k++) oc.stroke(majorPaths[k]);

    heroDrawTicks(oc, hair);

    hc.lineCap = 'round';
    hc.lineJoin = 'round';
    hc.strokeStyle = 'rgba(' + pal.accentRgb + ',0.55)';
    hc.lineWidth = hair * 1.15;
    for (k = 0; k < minorPaths.length; k++) hc.stroke(minorPaths[k]);
    hc.strokeStyle = 'rgba(' + pal.accentRgb + ',0.95)';
    hc.lineWidth = hair * 1.9;
    for (k = 0; k < majorPaths.length; k++) hc.stroke(majorPaths[k]);

    let geo = null;
    if (best) {
      geo = heroResampleLoop(best.pts);
      if (geo) geo.level = best.level;
    }
    if (!geo) geo = heroFallbackLoop(0.3);
    heroGeo = geo;
  }

  /* ---------- 霧の 1-bit ディザタイル ---------- */
  function heroBuildMistTile(tileCssW, base, phase) {
    const pal = heroPalette();
    const tw = Math.max(48, Math.round(tileCssW * heroDPR));
    const th = walkerCanvas.height;
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const cc = c.getContext('2d');
    const img = cc.createImageData(tw, th);
    const d = img.data;
    const ink = pal.inkRgb.split(',').map((n) => parseInt(n, 10));
    for (let py = 0; py < th; py++) {
      const v = py / th;
      for (let px = 0; px < tw; px++) {
        const ax = px / tw * HERO_TAU;
        const band = 0.5 + 0.5 * Math.sin(v * HERO_TAU * 1.35 + Math.sin(ax * 2 + phase) * 0.85 + phase);
        const band2 = 0.5 + 0.5 * Math.sin(v * HERO_TAU * 2.7 + ax * 3 + 1.7);
        const dens = base * (0.28 + 0.52 * band + 0.20 * band2);
        if (dens > heroBayerAt(px, py)) {
          const o = (py * tw + px) * 4;
          d[o] = ink[0]; d[o + 1] = ink[1]; d[o + 2] = ink[2]; d[o + 3] = 255;
        }
      }
    }
    cc.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- 粒子プール ---------- */
  function heroMakePools() {
    const maxRain = Math.max(90, Math.min(620, Math.round(heroW * 0.5)));
    const maxWind = Math.max(24, Math.min(190, Math.round(heroW * 0.17)));
    heroRainPool = [];
    for (let i = 0; i < maxRain; i++) heroRainPool.push({ on: false, x: 0, y: 0, depth: 0, tint: 0 });
    heroWindPool = [];
    for (let i = 0; i < maxWind; i++) heroWindPool.push({ on: false, x: 0, y: 0, len: 0, phase: 0, sp: 0, tint: 0 });
  }

  function heroInitRain(r) {
    r.depth = Math.random();
    r.tint = Math.random() < 0.22 ? 1 : 0;
    r.x = Math.random() * (heroW + 120) - 60;
    r.y = Math.random() * (heroH + 40) - 20;
  }

  function heroInitWind(p) {
    p.x = Math.random() * (heroW + 60) - 30;
    p.y = 6 + Math.random() * Math.max(1, heroH - 12);
    p.len = 0.4 + Math.random() * 0.6;
    p.phase = Math.random() * HERO_TAU;
    p.sp = Math.random();
    p.tint = Math.random() < 0.25 ? 1 : 0;
  }

  function heroPrimeWeather() {
    const curEf = heroEf();
    heroRainCount = heroRainPool.length * HERO_PRESET.rain * (0.14 + 0.86 * curEf);
    heroWindCount = heroWindPool.length * HERO_PRESET.wind * (0.25 + 0.75 * curEf);
    const nR = Math.max(0, Math.min(heroRainPool.length, Math.round(heroRainCount)));
    let i;
    for (i = 0; i < heroRainPool.length; i++) {
      const r = heroRainPool[i];
      if (i < nR) { heroInitRain(r); r.on = true; } else r.on = false;
    }
    const nW = Math.max(0, Math.min(heroWindPool.length, Math.round(heroWindCount)));
    for (i = 0; i < heroWindPool.length; i++) {
      const w = heroWindPool[i];
      if (i < nW) { heroInitWind(w); w.on = true; } else w.on = false;
    }
  }

  /* ---------- シーン構築 ---------- */
  function heroBuildAll() {
    const prevFrac = heroMarker.ready ? heroMarker.sFrac : -1;
    heroBuildTerrain();
    heroMistFar = heroBuildMistTile(171, 0.075, 0.4);
    heroMistNear = heroBuildMistTile(137, 0.105, 2.1);
    heroMakePools();

    if (heroGeo) {
      if (prevFrac >= 0) {
        heroMarker.sFrac = prevFrac;
      } else {
        const targetX = heroW * 0.22, targetY = heroH * 0.5;
        let bestI = 0, bestD = Infinity;
        for (let i = 0; i < heroGeo.n; i++) {
          const dx = heroGeo.path[i].x - targetX, dy = heroGeo.path[i].y - targetY;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; bestI = i; }
        }
        heroMarker.sFrac = bestI / heroGeo.n;
      }
      heroMarker.s = heroMarker.sFrac * heroGeo.length;
      const seed = Math.min(170, heroGeo.length * 0.22);
      heroMarker.trailA = heroMarker.s - seed;
      heroMarker.trailB = heroMarker.s;
      heroMarker.ready = true;
    }
    heroPrimeWeather();
    heroMistFarOff = 0;
    heroMistNearOff = 0;
  }

  /* ---------- 経路ユーティリティ ---------- */
  function heroPointAt(s) {
    if (!heroGeo) return { x: heroW * 0.5, y: heroH * 0.5 };
    const L = heroGeo.length;
    let m = s % L;
    if (m < 0) m += L;
    const idx = m / heroGeo.step;
    const i0 = Math.floor(idx) % heroGeo.n;
    const f = idx - Math.floor(idx);
    const p0 = heroGeo.path[i0];
    const p1 = heroGeo.path[(i0 + 1) % heroGeo.n];
    return { x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f };
  }

  /* ---------- シミュレーション ---------- */
  function heroUpdateSim(dt) {
    const curEf = heroEf();
    const target = heroDirection;
    const acc = (target - heroDirValue) * 54 - heroDirVel * 10.4;
    heroDirVel += acc * dt;
    heroDirValue += heroDirVel * dt;

    const ps = heroPointer.active ? 1 : 0;
    heroPointer.strength += (ps - heroPointer.strength) * (1 - Math.exp(-dt * 9));
    heroPointer.vx *= Math.exp(-dt * 6.5);
    heroPointer.vy *= Math.exp(-dt * 6.5);
    if (heroPointer.strength < 0.002) heroPointer.strength = 0;

    heroSimTime += dt;

    if (heroGeo) {
      const speed = 46 * HERO_PRESET.marker * (0.35 + 1.15 * curEf) * (0.55 + 0.45 * (heroH / 136));
      const ds = speed * heroDirValue * dt;
      heroMarker.s += ds;
      if (heroMarker.s > heroMarker.trailB) heroMarker.trailB = heroMarker.s;
      if (heroMarker.s < heroMarker.trailA) heroMarker.trailA = heroMarker.s;
      const trailMax = Math.min(heroGeo.length * 0.72, Math.max(180, heroW * 0.36));
      if (heroMarker.trailB - heroMarker.trailA > trailMax) {
        if (ds >= 0) heroMarker.trailA = heroMarker.trailB - trailMax;
        else heroMarker.trailB = heroMarker.trailA + trailMax;
      }
      heroMarker.sFrac = ((heroMarker.s % heroGeo.length) + heroGeo.length) % heroGeo.length / heroGeo.length;
    }

    const mistSpeed = (10 + 34 * curEf) * (0.4 + 0.6 * Math.min(1, HERO_PRESET.mist + 0.1)) * heroDPR;
    heroMistFarOff += heroDirValue * mistSpeed * 0.55 * dt;
    heroMistNearOff += heroDirValue * mistSpeed * 1.0 * dt;
  }

  function heroDrawHighlight(ctx) {
    if (!heroGeo || heroPointer.strength < 0.01 || !heroHighlight) return;
    const radii = [90, 58, 30];
    const alphas = [0.16, 0.28, 0.52];
    for (let i = 0; i < radii.length; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(heroPointer.x, heroPointer.y, radii[i], 0, HERO_TAU);
      ctx.clip();
      ctx.globalAlpha = heroPointer.strength * alphas[i];
      ctx.drawImage(heroHighlight, 0, 0, heroW, heroH);
      ctx.restore();
    }
  }

  function heroBlitTiles(ctx, tile, offset, dw) {
    const tw = tile.width;
    const start = -(((offset % tw) + tw) % tw);
    for (let x = start; x < dw; x += tw) ctx.drawImage(tile, Math.round(x), 0);
  }

  function heroDrawMist(ctx) {
    if (!heroMistFar || !heroMistNear) return;
    const curEf = heroEf();
    const efMix = 0.35 + 0.65 * curEf;
    const aBase = heroClamp(HERO_PRESET.mist * efMix, 0, 1);
    const aFar = aBase * 0.44;
    const aNear = aBase * 0.62;
    const dw = walkerCanvas.width;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = aFar;
    heroBlitTiles(ctx, heroMistFar, heroMistFarOff, dw);
    ctx.globalAlpha = aNear;
    heroBlitTiles(ctx, heroMistNear, heroMistNearOff, dw);
    ctx.restore();
  }

  function heroDrawWind(ctx, simulate, dt) {
    if (!heroWindPool.length) return;
    const curEf = heroEf();
    const pal = heroPalette();
    const target = heroWindPool.length * HERO_PRESET.wind * (0.25 + 0.75 * curEf);
    if (simulate) heroWindCount += (target - heroWindCount) * (1 - Math.exp(-dt * 3.2));
    const nActive = Math.max(0, Math.min(heroWindPool.length, Math.round(simulate ? heroWindCount : target)));
    const speedBase = 60 + 250 * curEf;
    const inkPath = new Path2D();
    const accentPath = new Path2D();
    for (let i = 0; i < heroWindPool.length; i++) {
      const p = heroWindPool[i];
      if (simulate) {
        if (i < nActive) {
          if (!p.on) { heroInitWind(p); p.on = true; }
          const ws = speedBase * (0.6 + 0.8 * p.sp);
          let vx = ws * heroDirValue;
          let vy = Math.sin(heroSimTime * 1.1 + p.phase + p.x * 0.012) * 12;
          if (heroPointer.strength > 0.02) {
            const dx = p.x - heroPointer.x, dy = p.y - heroPointer.y;
            if (dx * dx + dy * dy < 121 * 121) {
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              let fall = 1 - dist / 121;
              fall *= fall;
              vx += (heroPointer.vx * 0.75 + (dx / dist) * Math.abs(heroPointer.vx) * 0.35) * fall * heroPointer.strength;
              vy += (heroPointer.vy * 0.55 + (dy / dist) * Math.abs(heroPointer.vx) * 0.25) * fall * heroPointer.strength;
            }
          }
          p.x += vx * dt;
          p.y += vy * dt;
          if (p.x > heroW + 30) p.x -= heroW + 60;
          else if (p.x < -30) p.x += heroW + 60;
          if (p.y < 4) p.y = 4; else if (p.y > heroH - 4) p.y = heroH - 4;
        } else if (p.on) p.on = false;
      }
      if (!p.on) continue;
      if (Math.abs(heroDirValue) < 0.05) continue;
      const len = (4 + 12 * p.len) * heroDirValue;
      const path = p.tint ? accentPath : inkPath;
      path.moveTo(p.x - len, p.y + Math.sin(heroSimTime * 0.9 + p.phase) * 0.6);
      path.lineTo(p.x, p.y);
    }
    const op = heroClamp(0.18 + 0.5 * Math.min(1.5, HERO_PRESET.wind), 0.12, 0.72);
    ctx.save();
    ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(' + pal.inkRgb + ',' + op + ')';
    ctx.stroke(inkPath);
    ctx.strokeStyle = 'rgba(' + pal.accentRgb + ',' + (op * 1.25) + ')';
    ctx.stroke(accentPath);
    ctx.restore();
  }

  function heroDrawRain(ctx, simulate, dt) {
    if (!heroRainPool.length) return;
    const curEf = heroEf();
    const pal = heroPalette();
    const target = heroRainPool.length * HERO_PRESET.rain * (0.14 + 0.86 * curEf);
    if (simulate) heroRainCount += (target - heroRainCount) * (1 - Math.exp(-dt * 3.2));
    const nActive = Math.max(0, Math.min(heroRainPool.length, Math.round(simulate ? heroRainCount : target)));
    const fallBase = 95 + 250 * curEf;
    const windBase = (55 + 230 * curEf) * (0.35 + 0.65 * Math.min(1, HERO_PRESET.wind));
    const tailT = 0.024 + 0.014 * curEf + 0.012 * heroClamp(HERO_PRESET.rain - 0.6, 0, 0.8);
    const paths = [];
    let b;
    for (b = 0; b < 8; b++) paths.push(new Path2D());
    for (let i = 0; i < heroRainPool.length; i++) {
      const r = heroRainPool[i];
      if (simulate) {
        if (i < nActive) {
          if (!r.on) { heroInitRain(r); r.on = true; }
          let vy = fallBase * (0.55 + 0.75 * r.depth);
          let vx = windBase * (0.65 + 0.55 * r.depth) * heroDirValue;
          if (heroPointer.strength > 0.02) {
            const dx = r.x - heroPointer.x, dy = r.y - heroPointer.y;
            if (dx * dx + dy * dy < 130 * 130) {
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              let fall = 1 - dist / 130;
              fall *= fall;
              vx += (heroPointer.vx * 0.7 + (-dy / dist) * Math.abs(heroPointer.vx) * 0.35) * fall * heroPointer.strength;
              vy += (heroPointer.vy * 0.3 + (dx / dist) * Math.abs(heroPointer.vx) * 0.2) * fall * heroPointer.strength;
            }
          }
          r.x += vx * dt;
          r.y += vy * dt;
          if (r.y > heroH + 16) {
            r.y = -14 - Math.random() * 28;
            r.x = Math.random() * (heroW + 120) - 60;
          }
          if (r.x > heroW + 24) r.x -= heroW + 48;
          else if (r.x < -24) r.x += heroW + 48;
        } else if (r.on) r.on = false;
      }
      if (!r.on) continue;
      const vy2 = fallBase * (0.55 + 0.75 * r.depth);
      const vx2 = windBase * (0.65 + 0.55 * r.depth) * heroDirValue;
      const ab = r.depth < 0.3 ? 0 : (r.depth < 0.55 ? 1 : (r.depth < 0.8 ? 2 : 3));
      const pth = paths[r.tint * 4 + ab];
      pth.moveTo(r.x - vx2 * tailT, r.y - vy2 * tailT);
      pth.lineTo(r.x, r.y);
    }
    const alphas = [0.18, 0.32, 0.46, 0.64];
    const rainOp = heroClamp(0.45 + 0.75 * HERO_PRESET.rain + 0.2 * curEf, 0.2, 1.3);
    ctx.save();
    ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
    ctx.lineCap = 'round';
    for (let tint = 0; tint < 2; tint++) {
      ctx.strokeStyle = tint ? ('rgba(' + pal.accentRgb + ',1)') : ('rgba(' + pal.inkRgb + ',1)');
      for (b = 0; b < 4; b++) {
        ctx.globalAlpha = heroClamp(alphas[b] * rainOp * (tint ? 0.95 : 1), 0, 1);
        ctx.stroke(paths[tint * 4 + b]);
      }
    }
    ctx.restore();
  }

  function heroDrawTrail(ctx) {
    if (!heroGeo) return;
    const pal = heroPalette();
    if (heroMarker.trailB - heroMarker.trailA < 2) return;
    ctx.save();
    ctx.fillStyle = 'rgba(' + pal.inkRgb + ',0.86)';
    const step = 6;
    let count = 0;
    for (let s = heroMarker.trailA + 3; s < heroMarker.trailB - 1; s += step) {
      const pt = heroPointAt(s);
      const rad = count % 4 === 0 ? 1.45 : 1.0;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, HERO_TAU);
      ctx.fill();
      count++;
    }
    ctx.restore();
  }

  function heroDiamondPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  }

  function heroDrawFolds(ctx) {
    if (!heroFolds.length) return;
    const pal = heroPalette();
    for (let i = 0; i < heroFolds.length; i++) {
      const f = heroFolds[i];
      let x = f.u * heroW;
      let y = f.v * heroH;
      if (x < 14 || x > heroW - 14 || y < 14 || y > heroH - 14) {
        if (y < 12) y = 12; else if (y > heroH - 12) y = heroH - 12;
        if (x < 12) x = 12; else if (x > heroW - 12) x = heroW - 12;
      }
      const age = heroSimTime - f.t;
      const pop = age < 0.32 ? (0.55 + 0.45 * heroSmooth(age / 0.32)) : 1;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.paper;
      ctx.lineWidth = 3.2;
      heroDiamondPath(ctx, x, y, 4.6 * pop);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 11 * pop);
      ctx.lineTo(x, y - 5.5 * pop);
      ctx.moveTo(x, y + 5.5 * pop);
      ctx.lineTo(x, y + 8.5 * pop);
      ctx.stroke();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = Math.max(1, 1.25 / heroDPR);
      heroDiamondPath(ctx, x, y, 4.6 * pop);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 11 * pop);
      ctx.lineTo(x, y - 5.5 * pop);
      ctx.moveTo(x, y + 5.5 * pop);
      ctx.lineTo(x, y + 8.5 * pop);
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      if (age < 0.6) {
        const k = age / 0.6;
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
        ctx.beginPath();
        ctx.arc(x, y, 6 + 16 * k, 0, HERO_TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function heroDrawMarker(ctx) {
    if (!heroGeo) return;
    const pal = heroPalette();
    const pt = heroPointAt(heroMarker.s);
    const x = pt.x, y = pt.y;
    const pulse = (heroSimTime % 2.4) / 2.4;
    ctx.save();
    ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
    ctx.strokeStyle = 'rgba(' + pal.inkRgb + ',' + (0.26 * (1 - pulse)) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 8 + 18 * pulse, 0, HERO_TAU);
    ctx.stroke();
    const pulse2 = ((heroSimTime + 1.2) % 2.4) / 2.4;
    ctx.strokeStyle = 'rgba(' + pal.inkRgb + ',' + (0.20 * (1 - pulse2)) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 8 + 18 * pulse2, 0, HERO_TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(' + pal.inkRgb + ',0.72)';
    ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
    ctx.beginPath();
    ctx.moveTo(x - 10.5, y); ctx.lineTo(x - 6.5, y);
    ctx.moveTo(x + 6.5, y); ctx.lineTo(x + 10.5, y);
    ctx.moveTo(x, y - 10.5); ctx.lineTo(x, y - 6.5);
    ctx.moveTo(x, y + 6.5); ctx.lineTo(x, y + 10.5);
    ctx.stroke();

    ctx.fillStyle = 'rgba(' + pal.inkRgb + ',0.06)';
    ctx.beginPath();
    ctx.arc(x, y, 5.4, 0, HERO_TAU);
    ctx.fill();
    ctx.strokeStyle = pal.paper;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(x, y, 5.4, 0, HERO_TAU);
    ctx.stroke();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(x, y, 5.4, 0, HERO_TAU);
    ctx.stroke();
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, HERO_TAU);
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(x - 1.35, y - 1.35, 2.7, 2.7);
    ctx.restore();
  }

  function heroDrawReticle(ctx) {
    if (heroPointer.strength < 0.02) return;
    const pal = heroPalette();
    const s = heroPointer.strength;
    ctx.save();
    ctx.strokeStyle = 'rgba(' + pal.inkRgb + ',' + (0.34 * s) + ')';
    ctx.lineWidth = Math.max(0.75, 1 / heroDPR);
    ctx.beginPath();
    ctx.arc(heroPointer.x, heroPointer.y, 11, 0, HERO_TAU);
    ctx.moveTo(heroPointer.x - 15, heroPointer.y); ctx.lineTo(heroPointer.x - 11, heroPointer.y);
    ctx.moveTo(heroPointer.x + 11, heroPointer.y); ctx.lineTo(heroPointer.x + 15, heroPointer.y);
    ctx.moveTo(heroPointer.x, heroPointer.y - 15); ctx.lineTo(heroPointer.x, heroPointer.y - 11);
    ctx.moveTo(heroPointer.x, heroPointer.y + 11); ctx.lineTo(heroPointer.x, heroPointer.y + 15);
    ctx.stroke();
    ctx.fillStyle = 'rgba(' + pal.accentRgb + ',' + (0.8 * s) + ')';
    ctx.fillRect(heroPointer.x - 1, heroPointer.y - 1, 2, 2);
    ctx.restore();
  }

  function drawHeroScene(dt, simulate) {
    if (!heroW || !heroH || !heroContour || !walkerCtx) return;
    const pal = heroPalette();
    const ctx = walkerCtx;
    ctx.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, heroW, heroH);
    if (simulate) heroUpdateSim(dt);
    ctx.drawImage(heroContour, 0, 0, heroW, heroH);
    heroDrawHighlight(ctx);
    heroDrawMist(ctx);
    heroDrawWind(ctx, simulate, dt);
    heroDrawRain(ctx, simulate, dt);
    heroDrawTrail(ctx);
    heroDrawFolds(ctx);
    heroDrawMarker(ctx);
    heroDrawReticle(ctx);
  }

  function updateWalkerDirUi() {
    const right = heroDirection >= 0;
    setAttr(walkerEl, 'data-dir', right ? 'right' : 'left');
    setAttr(walkerStage, 'aria-label', right ? '等高線の地形：いま右へ進んでいます。クリックで向きを反転' : '等高線の地形：いま左へ進んでいます。クリックで向きを反転');
  }

  function resizeWalkerCanvas() {
    if (!walkerCanvas || !walkerEl) return;
    const rect = walkerCanvas.getBoundingClientRect();
    const cssW = rect.width > 20 ? rect.width : (walkerEl.getBoundingClientRect().width || 280);
    const cssH = rect.height > 12 ? rect.height : (walkerEl.getBoundingClientRect().height || 140);
    if (cssW < 20 || cssH < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cssW === heroW && cssH === heroH && dpr === heroDPR && heroContour) {
      drawHeroScene(0, false);
      return;
    }
    heroW = cssW;
    heroH = cssH;
    heroDPR = dpr;
    walkerCanvas.width = Math.round(heroW * heroDPR);
    walkerCanvas.height = Math.round(heroH * heroDPR);
    heroBuildAll();
    drawHeroScene(0, false);
  }

  const walkerCanAnimate = () => !!walkerEl && walkerEl.isConnected && !!walkerCanvas &&
    walkerCanvas.getBoundingClientRect().width > 4 && !document.hidden && walkerInView && !reduceMotion.matches;

  function updateWalkerLoop() {
    if (walkerCanAnimate()) {
      if (!walkerRaf) {
        heroLastTs = 0;
        walkerRaf = window.requestAnimationFrame(walkerRafTick);
      }
    } else {
      if (walkerRaf) { window.cancelAnimationFrame(walkerRaf); walkerRaf = 0; }
      if (heroW && heroH && heroContour) drawHeroScene(0, false);
    }
  }

  function walkerRafTick(ts) {
    walkerRaf = 0;
    if (!walkerCanAnimate()) { updateWalkerLoop(); return; }
    if (!heroLastTs) {
      heroLastTs = ts;
      walkerRaf = window.requestAnimationFrame(walkerRafTick);
      return;
    }
    let elapsed = ts - heroLastTs;
    heroLastTs = ts;
    if (elapsed > 250) elapsed = HERO_FRAME_MS;
    heroFrameAcc += elapsed;
    if (heroFrameAcc >= HERO_FRAME_MS - 0.5) {
      const stepMs = heroFrameAcc;
      heroFrameAcc = Math.max(0, heroFrameAcc - HERO_FRAME_MS);
      const dt = clamp(stepMs / 1000, 0.001, 0.05);
      drawHeroScene(dt, true);
    }
    if (walkerCanAnimate() && !walkerRaf) walkerRaf = window.requestAnimationFrame(walkerRafTick);
  }

  function triggerHeroFold() {
    if (!heroGeo || !heroW || !heroH) return;
    const pt = heroPointAt(heroMarker.s);
    heroFolds.push({ u: pt.x / heroW, v: pt.y / heroH, t: heroSimTime });
    if (heroFolds.length > 24) heroFolds.shift();
    heroDirection = -heroDirection;
    updateWalkerDirUi();
    if (!walkerCanAnimate()) drawHeroScene(0, false);
  }

  function drawWalkerPlate() {
    if (!walkerCtx || heroW <= 0 || heroH <= 0) return;
    heroBuildAll();
    heroDirValue = heroDirection;
    heroDirVel = 0;
    drawHeroScene(0, walkerCanAnimate());
  }

  const reverseWalkerFromClick = () => triggerHeroFold();
  const nudgeWalkerDash = () => triggerHeroFold();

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

  function heroSetPointer(ev) {
    if (!walkerCanvas) return;
    const rect = walkerCanvas.getBoundingClientRect();
    const x = heroClamp(ev.clientX - rect.left, 0, rect.width);
    const y = heroClamp(ev.clientY - rect.top, 0, rect.height);
    const now = ev.timeStamp || performance.now();
    if (heroPointer.lastT) {
      const dts = Math.max(0.004, (now - heroPointer.lastT) / 1000);
      const ivx = heroClamp((x - heroPointer.x) / dts, -1600, 1600);
      const ivy = heroClamp((y - heroPointer.y) / dts, -1600, 1600);
      heroPointer.vx = heroPointer.vx * 0.55 + ivx * 0.45;
      heroPointer.vy = heroPointer.vy * 0.55 + ivy * 0.45;
    }
    heroPointer.x = x;
    heroPointer.y = y;
    heroPointer.lastT = now;
    heroPointer.active = true;
  }

  function mountWalker() {
    if (document.getElementById('crapbox-concept-walker')) return;
    walkerCanvas = el('canvas', { class: 'cb-walker-canvas', width: 280, height: 30, 'aria-hidden': 'true' });
    walkerStage = btn({
      class: 'cb-walker-stage', 'aria-label': '等高線の地形：クリックで向きを反転', title: 'クリックで折り返し印を刻んで逆再生（ページは移動しません）',
      on: { click: (ev) => { ev.preventDefault(); reverseWalkerFromClick(); } },
    }, walkerCanvas);
    jumpBtn = btn({
      class: 'cb-walker-jump', text: '引き返す', 'aria-label': '引き返す：ランダムなページへ移動', title: '引き返す：ランダムなページへ移動',
      on: { click: () => jump() },
    });
    walkerEl = el('div', {
      id: 'crapbox-concept-walker', 'data-mode': 'flow', 'data-context': 'list', 'data-dir': 'right', 'data-preset': 'terrain',
      role: 'region', 'aria-label': '等高線の地形ステージ',
    }, walkerStage, jumpBtn);

    walkerCtx = walkerCanvas.getContext('2d', { alpha: false });
    document.body.appendChild(walkerEl);
    root.setAttribute('data-crapbox-walker', 'ready');

    walkerStage.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') heroSetPointer(ev); });
    walkerStage.addEventListener('pointermove', (ev) => { heroSetPointer(ev); });
    walkerStage.addEventListener('pointerleave', (ev) => {
      if (ev.pointerType === 'mouse' || !ev.pointerType) { heroPointer.active = false; heroPointer.lastT = 0; }
    });
    walkerStage.addEventListener('pointerdown', (ev) => { heroSetPointer(ev); });
    walkerStage.addEventListener('pointerup', (ev) => {
      if (ev.pointerType === 'touch') { heroPointer.active = false; heroPointer.lastT = 0; }
    });
    walkerStage.addEventListener('pointercancel', () => { heroPointer.active = false; heroPointer.lastT = 0; });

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
    getWalker: () => {
      const pt = heroGeo ? heroPointAt(heroMarker.s) : { x: 0, y: 0 };
      let rCount = 0, wCount = 0;
      for (let i = 0; i < heroRainPool.length; i++) if (heroRainPool[i].on) rCount++;
      for (let j = 0; j < heroWindPool.length; j++) if (heroWindPool[j].on) wCount++;
      return {
        mode: walkerEl ? walkerEl.getAttribute('data-mode') : '',
        context: walkerEl ? walkerEl.getAttribute('data-context') : '',
        dir: heroDirection, rev: heroFolds.length,
        progress: Math.round(heroMarker.sFrac * 1000) / 1000,
        trailEnd: heroGeo ? Math.round(((heroMarker.trailB / heroGeo.length) % 1 + 1) % 1 * 1000) / 1000 : 0,
        pos: Math.round(heroMarker.sFrac * 100), prints: heroFolds.length,
        running: !!walkerRaf, inView: walkerInView, preset: 'terrain',
        ef: Math.round(heroEf() * 1000) / 1000, dirValue: Math.round(heroDirValue * 1000) / 1000,
        folds: heroFolds.length,
        canvasWidth: walkerCanvas ? walkerCanvas.width : 0,
        canvasHeight: walkerCanvas ? walkerCanvas.height : 0,
        cssWidth: heroW, cssHeight: heroH, dpr: heroDPR,
        pathLength: heroGeo ? Math.round(heroGeo.length * 10) / 10 : 0,
        pathClosed: heroGeo ? heroGeo.closed : false,
        contourLevel: heroGeo && heroGeo.level ? heroGeo.level : 0,
        trailLength: Math.round((heroMarker.trailB - heroMarker.trailA) * 10) / 10,
        markerX: Math.round(pt.x * 10) / 10, markerY: Math.round(pt.y * 10) / 10,
        rainActive: rCount, windActive: wCount,
      };
    },
  };

  injectCursorFix();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
