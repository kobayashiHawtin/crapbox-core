(() => {
  'use strict';
  const M = Math, D = document, W = window, P = performance;
  const $ = (q) => D.querySelector(q), $$ = (q) => D.querySelectorAll(q);

  if (W.__crapboxCoreToyLoaded) return;
  W.__crapboxCoreToyLoaded = true;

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
  const reduceMotion = W.matchMedia('(prefers-reduced-motion: reduce)');
  const root = D.documentElement;
  const emptyMaps = () => ({ kasure: false, yore: false, foldback: false, ott: false, bouncy: false, gate: false, selfFall: false });

  const state = {
    theme: 'manila', yore: false, kasure: false, foldback: false, ott: false, bouncy: false, echo: false, gate: false,
    bypass: false, open: false, jumping: false,
    f: { source: 'carrier', rise: 0.55, fall: 0.5, mode: 'ff', fb: 0.35, maps: emptyMaps() },
  };
  const ef = {
    v: 0, s: 0, c: 0, ty: 0, px: 0,
    h: new Array(44).fill(0), tr: new Array(44).fill(0),
    r: 0, run: false, lt: 0, lbp: -1, lka: null, lys: null,
    lft: -1, lgt: -1, loa: null,
    erms: 0, efms: 0, ks: 0, ea: 0,
  };
  const metrics = { kasureTotal: 0, kasureMarked: 0, kasureRate: 0, foldTotal: 0, foldMarked: 0, foldRate: 0, gateTotal: 0, gateMarked: 0 };
  const typing = { lk: [], tr: 0 };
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

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function el(tag, props, ...kids) {
    const node = D.createElement(tag);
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
      node.appendChild(typeof kid === ST ? D.createTextNode(kid) : kid);
    }
    return node;
  }
  const btn = (props, ...kids) => el('button', { type: 'button', ...props }, ...kids);
  const sp = (c, p, ...k) => el(SPN, { class: c, ...p }, ...k);
  const dv = (c, p, ...k) => el(DIV, { class: c, ...p }, ...k);
  const tx = (t) => ({ [AL]: t, title: t });
  const AL = 'aria-label', AP = 'aria-pressed', AH = 'aria-hidden', TR = 'true', FA = 'false', SPN = 'span', DIV = 'div', RGB = 'rgba(', ST = 'string', FN = 'function';
  const EA = { [AH]: TR };
  const on = (t, e, f, o) => t.addEventListener(e, f, o);
  const EF_RANGE_KEYS = ['rise', 'fall', 'fb'];

  function setAttr(node, name, value) {
    if (!node) return;
    if (value == null || value === false) { if (node.hasAttribute(name)) node.removeAttribute(name); return; }
    const v = value === true ? '' : String(value);
    if (node.getAttribute(name) !== v) node.setAttribute(name, v);
  }
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  const setWidth = (node, pct) => { if (node && node.style.width !== pct + '%') node.style.width = pct + '%'; };

  const readStore = (s, k) => { try { return W[s].getItem(k); } catch {} return null; };
  const writeStore = (s, k, v) => { try { W[s].setItem(k, v); } catch {} };
  const loadPref = (key) => readStore('localStorage', key);
  const savePref = (key, value) => writeStore('localStorage', key, value);
  const loadSession = (key) => readStore('sessionStorage', key);
  const saveSession = (key, value) => writeStore('sessionStorage', key, value);
  const loadJsonSession = (k) => { try { const r = readStore('sessionStorage', k); return r ? JSON.parse(r) : null; } catch {} return null; };
  const saveJsonSession = (key, value) => saveSession(key, JSON.stringify(value));

  function hashStr(text) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = M.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16;
    h = M.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13;
    h = M.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  const cleanText = (node) => (node.textContent || '').replace(/\s+/g, ' ').trim();

  function detectProject() {
    try {
      if (W.scrapbox && W.scrapbox.Project && typeof W.scrapbox.Project.name === ST) return W.scrapbox.Project.name;
    } catch {}
    const f = W.location.pathname.split('/').filter(Boolean)[0];
    return f ? decodeURIComponent(f) : 'crapbox';
  }

  function detectTitle() {
    try {
      if (W.scrapbox && W.scrapbox.Page && typeof W.scrapbox.Page.title === ST) return W.scrapbox.Page.title;
    } catch {}
    const seg = W.location.pathname.split('/').filter(Boolean)[1];
    if (!seg) return '';
    try { return decodeURIComponent(seg).replace(/_/g, ' '); } catch { return seg; }
  }

  const encodeTitle = (title) => Array.from(title).map((ch) => (ch === ' ' ? '_' : encodeURIComponent(ch))).join('');

  function parseArticlePath(pathname) {
    try {
      const s = pathname.split('/').filter(Boolean);
      if (s.length < 2 || s[1] === 'search') return null;
      const project = decodeURIComponent(s[0]);
      const title = decodeURIComponent(s.slice(1).join('/')).replace(/_/g, ' ').trim();
      return project && title ? { project, title } : null;
    } catch { return null; }
  }

  const CURSOR_FIX_CSS = 'html:root{--cursor-color:#151515!important}html:root .cursor svg rect{fill:#151515!important}html:root .editor .text-input,html:root .editor .text-input.convert-mode{color:var(--cb-ink,#151515)!important;caret-color:var(--cb-ink,#151515)!important}html:root .editor .text-input.convert-mode{background-color:var(--cb-paper,#F6F3EA)!important}html:root .editor .selections .selection{background-color:var(--cb-mint,#3BC093)!important;opacity:.45}html:root .navbar .search-form .form-group input{caret-color:var(--cb-ink,#151515)!important}';

  function injectCursorFix() {
    const head = D.head || root;
    if (!head) return;
    let style = D.getElementById('crapbox-core-cursor-fix');
    if (!style) style = el('style', { id: 'crapbox-core-cursor-fix', text: CURSOR_FIX_CSS });
    if (head.lastElementChild !== style) head.appendChild(style);
  }

  const FILTER_SVG = '<svg id="crapbox-yore-svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs><filter id="crapbox-yore-filter" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="2" seed="7" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';

  function injectFilter() {
    if (!D.getElementById('crapbox-yore-filter')) D.body.appendChild(el(DIV, { html: FILTER_SVG }).firstElementChild);
    yoreDisp = $('#crapbox-yore-filter feDisplacementMap');
    if (yoreDisp) {
      const s = parseFloat(yoreDisp.getAttribute('scale') || '9');
      ef.lys = Number.isFinite(s) ? M.round(s * 100) / 100 : 9;
    }
  }

  function setYoreScale(v) {
    if (!yoreDisp) return;
    const r = M.round(clamp(v, 1.2, 9) * 100) / 100;
    if (ef.lys === r) return;
    ef.lys = r;
    yoreDisp.setAttribute('scale', String(r));
  }

  function setKasureAmt(v) {
    const r = M.round(clamp01(v) * 100) / 100;
    if (ef.lka !== null && M.abs(r - ef.lka) < 0.008) return;
    ef.lka = r;
    root.style.setProperty('--cb-kasure-amt', r.toFixed(2));
  }

  function clearKasureAmt() {
    if (ef.lka === null) return;
    ef.lka = null;
    root.style.removeProperty('--cb-kasure-amt');
  }

  function setOttAmt(v) {
    const s = clamp01(v).toFixed(2);
    if (ef.loa === s) return;
    ef.loa = s;
    root.style.setProperty('--cb-ott-amt', s);
  }

  function clearOttAmt() {
    if (ef.loa === null) return;
    ef.loa = null;
    root.style.removeProperty('--cb-ott-amt');
  }

  const anyMapOn = () => ALL_MAP_KEYS.some((k) => state.f.maps[k]);
  const clearAttr = (attr) => $$('[' + attr + ']').forEach((node) => node.removeAttribute(attr));

  const HERO_TAU = M.PI * 2;
  const HERO_BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const HERO_PALETTES = {
    paper: { pa: '#F6F3EA', i: '#151515', ir: '21,21,21', ac: '#1F8F6C', ar: '31,143,108' },
    fors: { pa: '#F4F4F5', i: '#141418', ir: '20,20,24', ac: '#6E5699', ar: '110,86,153' },
  };
  const HERO_PRESET = { contourMinor: 0.36, contourMajor: 0.72, dither: 0.60, rain: 0.22, wind: 0.18, mist: 0.16, marker: 1.00 };
  const HERO_MS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [0, 2], [0, 1, 2, 3], [1, 2], [3, 1], [0, 1], [3, 0], []];
  const HERO_LEVELS = new Array(16);
  for (let hi = 0; hi < 16; hi++) HERO_LEVELS[hi] = 0.08 + hi * 0.0445;
  const HERO_FRAME_MS = 1000 / 30;
  const HERO_RAIN_ALPHAS = [0.18, 0.32, 0.46, 0.64];
  const HERO_HL_RADII = [90, 58, 30];
  const HERO_HL_ALPHAS = [0.16, 0.28, 0.52];
  const heroMarker = { s: 0, sf: 0.18, ta: 0, tb: 0, rd: false };
  const heroFolds = [];
  const heroPointer = { ac: false, x: 0, y: 0, vx: 0, vy: 0, st: 0, lt: 0 };
  const heroWindInk = [];
  const heroWindAcc = [];
  const heroRainPaths = [[], [], [], [], [], [], [], []];
  let heroW = 0;
  let heroH = 0;
  let heroDPR = 1;
  let heroGrid = null;
  let heroGeo = null;
  let heroPaths = null;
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
  let walkerSizeOk = false;
  let walkerRect = null;
  let heroPX = 0;
  let heroPY = 0;
  let heroEX = 0;
  let heroEY = 0;

  const heroPalette = () => (state.theme === 'fors' ? HERO_PALETTES.fors : HERO_PALETTES.paper);
  const heroEf = () => clamp01(ef.v);
  const heroClamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
  const heroSmooth = (t) => { t = heroClamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const heroCanvas = () => D.createElement('canvas');

  function heroBump(u, v, cx, cy, sx, sy, amp) {
    const dx = (u - cx) / sx;
    const dy = (v - cy) / sy;
    return amp * M.exp(-(dx * dx + dy * dy) * 1.6);
  }

  function heroHeightAt(u, v) {
    let h = 0.20 + 0.035 * M.sin(u * 7.2 + 0.6) + 0.02 * M.cos(v * 6.4 + u * 3.1);
    h += heroBump(u, v, 0.18, 0.54, 0.10, 0.30, 0.58);
    h += heroBump(u, v, 0.34, 0.40, 0.085, 0.26, 0.42);
    h += heroBump(u, v, 0.55, 0.62, 0.12, 0.26, 0.40);
    h += heroBump(u, v, 0.82, 0.44, 0.10, 0.28, 0.46);
    h -= heroBump(u, v, 0.47, 0.90, 0.08, 0.22, 0.20);
    const warp = 0.016 * M.sin(u * 23 + v * 4.0 + 0.4) + 0.008 * M.sin(v * 6.5 - u * 9 + 1.3);
    h += warp * (0.35 + h);
    h += 0.006 * M.sin(u * 45 + v * 5.2) * M.sin(v * 9.1 - u * 13 + 0.5);
    return h;
  }

  function heroEdge(e, x, y, a, b, c, d, L, cell) {
    if (e === 0) { heroEX = x + (L - a) / (b - a) * cell; heroEY = y; }
    else if (e === 1) { heroEX = x + cell; heroEY = y + (L - b) / (c - b) * cell; }
    else if (e === 2) { heroEX = x + (L - d) / (c - d) * cell; heroEY = y + cell; }
    else { heroEX = x; heroEY = y + (L - a) / (d - a) * cell; }
  }

  function heroCut(v) {
    let lo = 0, hi = 16;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (v > HERO_LEVELS[mid]) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  function heroBuildGrid() {
    const cell = M.max(1.6, heroW / 760);
    const cols = M.ceil(heroW / cell) + 1;
    const rows = M.ceil(heroH / cell) + 1;
    const h = new Float32Array(cols * rows);
    const gx = new Float32Array(cols * rows);
    const gy = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) {
      const v = M.min(1, j * cell / heroH);
      for (let i = 0; i < cols; i++) h[j * cols + i] = heroHeightAt(M.min(1, i * cell / heroW), v);
    }
    let idx, il, ir, jt, jb;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        idx = j * cols + i;
        il = i > 0 ? i - 1 : i;
        ir = i < cols - 1 ? i + 1 : i;
        jt = j > 0 ? j - 1 : j;
        jb = j < rows - 1 ? j + 1 : j;
        gx[idx] = (h[j * cols + ir] - h[j * cols + il]) / ((ir - il) * cell || 1);
        gy[idx] = (h[jb * cols + i] - h[jt * cols + i]) / ((jb - jt) * cell || 1);
      }
    }
    heroGrid = { cell, cols, rows, h, gx, gy };
  }

  const heroKeyOf = (x, y) => M.round(x * 100) * 2097152 + M.round(y * 100);

  function heroChainSegments(seg) {
    const n = seg.length >> 2, map = new Map(), used = new Uint8Array(n), lines = [];
    for (let i = 0; i < n; i++) {
      const o = i << 2;
      for (let e = 0; e < 2; e++) {
        const key = heroKeyOf(seg[o + e * 2], seg[o + e * 2 + 1]);
        const list = map.get(key);
        if (list) list.push(i << 1 | e); else map.set(key, [i << 1 | e]);
      }
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const o = i << 2, pts = [seg[o], seg[o + 1], seg[o + 2], seg[o + 3]], back = [];
      for (let dir = 0; dir < 2; dir++) {
        let key = dir ? heroKeyOf(pts[0], pts[1]) : heroKeyOf(seg[o + 2], seg[o + 3]);
        for (let guard = 0; guard < n + 4; guard++) {
          const list = map.get(key);
          let moved = false;
          if (list) {
            for (let m = 0; m < list.length; m++) {
              const e = list[m], si = e >> 1;
              if (used[si]) continue;
              used[si] = 1;
              const so = si << 2;
              const px = (e & 1) ? seg[so] : seg[so + 2], py = (e & 1) ? seg[so + 1] : seg[so + 3];
              (dir ? back : pts).push(px, py);
              key = heroKeyOf(px, py);
              moved = true;
              break;
            }
          }
          if (!moved) break;
        }
      }
      const full = [];
      for (let b = back.length - 2; b >= 0; b -= 2) full.push(back[b], back[b + 1]);
      for (let q = 0; q < pts.length; q++) full.push(pts[q]);
      lines.push({ pts: full, closed: full.length > 6 && M.hypot(full[0] - full[full.length - 2], full[1] - full[full.length - 1]) < 0.6 });
    }
    return lines;
  }

  function heroPerimeterOf(pts) {
    let total = 0;
    for (let i = 2; i < pts.length; i += 2) total += M.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    return total;
  }

  function heroResampleLoop(pts) {
    const src = pts.slice();
    const fx = src[0], fy = src[1], lx = src[src.length - 2], ly = src[src.length - 1];
    if (M.hypot(fx - lx, fy - ly) > 0.01) src.push(fx, fy);
    const count = src.length >> 1;
    const cum = [0];
    for (let i = 1; i < count; i++) cum.push(cum[i - 1] + M.hypot(src[i * 2] - src[i * 2 - 2], src[i * 2 + 1] - src[i * 2 - 1]));
    const total = cum[cum.length - 1];
    if (total < 60) return null;
    const n = M.max(24, M.round(total / 2.5));
    const step = total / n;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    let seg = 0;
    for (let i = 0; i < n; i++) {
      const target = i * step;
      while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
      const span = cum[seg + 1] - cum[seg] || 1e-6;
      const t = (target - cum[seg]) / span;
      const s0 = seg * 2, s1 = s0 + 2;
      xs[i] = src[s0] + (src[s1] - src[s0]) * t;
      ys[i] = src[s0 + 1] + (src[s1 + 1] - src[s0 + 1]) * t;
    }
    return { xs, ys, n, length: total, step, closed: true };
  }

  function heroFallbackLoop(level) {
    const pts = [];
    const cx = heroW * 0.30, cy = heroH * 0.54, rx = heroW * 0.16, ry = heroH * 0.28;
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * HERO_TAU;
      pts.push(cx + M.cos(a) * rx, cy + M.sin(a) * ry);
    }
    const r = heroResampleLoop(pts);
    if (r) r.level = level;
    return r;
  }

  function heroDrawTicks(c, hair) {
    const pal = heroPalette();
    c.save();
    c.strokeStyle = RGB + pal.ir + ',0.42)';
    c.lineWidth = hair;
    c.beginPath();
    for (let x = 44; x < heroW - 16; x += 64) {
      const l = ((x - 44) / 64) % 4 === 0 ? 5 : 2.5, hx = x + 0.5 / heroDPR;
      c.moveTo(hx, 2); c.lineTo(hx, 2 + l);
      if (x < heroW - 110) { c.moveTo(hx, heroH - 2); c.lineTo(hx, heroH - 2 - l); }
    }
    for (let y = 18; y < heroH - 10; y += 20) {
      const hy = y + 0.5 / heroDPR;
      c.moveTo(2, hy); c.lineTo(5, hy);
      c.moveTo(heroW - 2, hy); c.lineTo(heroW - 5, hy);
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
      [M.round(heroW * 0.40), 6, '43°03′N'],
      [M.round(heroW * 0.64), 6, '141°27′E'],
    ];
    if (heroH > 100) labels.push([M.round(heroW * 0.24), heroH - 13, 'MOERENUMA / 43.06N']);
    c.fillStyle = pal.pa;
    for (const lb of labels) if (lb[0] <= heroW - 120) c.fillRect(lb[0] - 2, lb[1] - 1, c.measureText(lb[2]).width + 4, 11);
    c.fillStyle = RGB + pal.ir + ',0.62)';
    for (const lb of labels) if (lb[0] <= heroW - 120) c.fillText(lb[2], lb[0], lb[1]);
    c.restore();
  }

  function heroBuildGeometry() {
    heroBuildGrid();
    const g = heroGrid, cell = g.cell, cols = g.cols, rows = g.rows, h = g.h;
    const paths = [], segs = [];
    for (let k = 0; k < 16; k++) { paths.push(new Path2D()); segs.push(k >= 3 && k <= 12 ? [] : null); }
    for (let j = 0; j < rows - 1; j++) {
      const y = j * cell;
      for (let i = 0; i < cols - 1; i++) {
        const idx = j * cols + i;
        const a = h[idx], b = h[idx + 1], d = h[idx + cols], c = h[idx + cols + 1];
        const c0 = heroCut(a), c1 = heroCut(b), c2 = heroCut(c), c3 = heroCut(d);
        const lo = M.min(c0, c1, c2, c3), hi = M.max(c0, c1, c2, c3);
        if (lo >= hi) continue;
        const x = i * cell;
        for (let k = lo; k < hi; k++) {
          const mask = (k < c0 ? 1 : 0) | (k < c1 ? 2 : 0) | (k < c2 ? 4 : 0) | (k < c3 ? 8 : 0);
          if (!mask || mask === 15) continue;
          const L = HERO_LEVELS[k], pairs = HERO_MS[mask], path = paths[k], seg = segs[k];
          for (let p = 0; p < pairs.length; p += 2) {
            heroEdge(pairs[p], x, y, a, b, c, d, L, cell);
            const x1 = heroEX, y1 = heroEY;
            heroEdge(pairs[p + 1], x, y, a, b, c, d, L, cell);
            path.moveTo(x1, y1);
            path.lineTo(heroEX, heroEY);
            if (seg) seg.push(x1, y1, heroEX, heroEY);
          }
        }
      }
    }
    const minorPaths = [], majorPaths = [];
    let best = null;
    for (let k = 0; k < 16; k++) {
      if (k % 4 === 1) majorPaths.push(paths[k]); else minorPaths.push(paths[k]);
      if (!segs[k]) continue;
      const lines = heroChainSegments(segs[k]);
      for (let li = 0; li < lines.length; li++) {
        if (!lines[li].closed) continue;
        const per = heroPerimeterOf(lines[li].pts);
        if (!best || per > best.per) best = { per, pts: lines[li].pts, level: HERO_LEVELS[k] };
      }
    }
    heroPaths = { minor: minorPaths, major: majorPaths };
    let geo = null;
    if (best) {
      geo = heroResampleLoop(best.pts);
      if (geo) geo.level = best.level;
    }
    if (!geo) geo = heroFallbackLoop(0.3);
    heroGeo = geo;
  }

  function heroBuildTerrain() {
    heroBuildGeometry();
    const pal = heroPalette();
    if (!heroContour) heroContour = heroCanvas();
    heroContour.width = walkerCanvas.width;
    heroContour.height = walkerCanvas.height;
    const oc = heroContour.getContext('2d');
    oc.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);
    if (!heroHighlight) heroHighlight = heroCanvas();
    heroHighlight.width = walkerCanvas.width;
    heroHighlight.height = walkerCanvas.height;
    const hc = heroHighlight.getContext('2d');
    hc.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);
    const dw = walkerCanvas.width, dh = walkerCanvas.height;
    const img = oc.createImageData(dw, dh);
    const data = img.data;
    const ink = pal.ir.split(',').map(Number);
    const g = heroGrid;
    const cell = g.cell, cols = g.cols, rows = g.rows, gh = g.h, ggx = g.gx, ggy = g.gy;
    const maxD = 0.36 * HERO_PRESET.dither;
    const shade = 0.34, r01 = 0.81 - shade;
    const colI = new Int32Array(dw), colTx = new Float64Array(dw);
    for (let px = 0; px < dw; px++) {
      const fx = ((px + 0.5) / heroDPR) / cell;
      let i = M.floor(fx);
      if (i < 0) i = 0; else if (i > cols - 2) i = cols - 2;
      colI[px] = i;
      const tx = heroClamp(fx - i, 0, 1);
      colTx[px] = tx;
    }
    for (let py = 0; py < dh; py++) {
      const fy = ((py + 0.5) / heroDPR) / cell;
      let j = M.floor(fy);
      if (j < 0) j = 0; else if (j > rows - 2) j = rows - 2;
      const ty = heroClamp(fy - j, 0, 1), om = 1 - ty;
      const rowBase = j * cols, brow = (py & 3) << 2, outRow = py * dw;
      for (let px = 0; px < dw; px++) {
        const i = colI[px], tx = colTx[px], omx = 1 - tx;
        const idx = rowBase + i;
        const w00 = omx * om, w10 = tx * om, w01 = omx * ty, w11 = tx * ty;
        const hVal = gh[idx] * w00 + gh[idx + 1] * w10 + gh[idx + cols] * w01 + gh[idx + cols + 1] * w11;
        if (hVal < shade) continue;
        let t = (hVal - shade) / r01;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const elev = t * t * (3 - 2 * t);
        const gxVal = ggx[idx] * w00 + ggx[idx + 1] * w10 + ggx[idx + cols] * w01 + ggx[idx + cols + 1] * w11;
        const gyVal = ggy[idx] * w00 + ggy[idx + 1] * w10 + ggy[idx + cols] * w01 + ggy[idx + cols + 1] * w11;
        const nx = -gxVal * 26, ny = -gyVal * 26;
        const inv = 1 / M.sqrt(nx * nx + ny * ny + 1);
        const lam = M.max(0, (nx * -0.48 + ny * -0.52 + 0.706) * inv);
        const dens = maxD * elev * (0.30 + 0.90 * lam);
        if (dens <= (HERO_BAYER4[brow + (px & 3)] + 0.5) / 16) continue;
        const o = (outRow + px) * 4;
        data[o] = ink[0]; data[o + 1] = ink[1]; data[o + 2] = ink[2]; data[o + 3] = 225;
      }
    }
    oc.putImageData(img, 0, 0);
    const minorPaths = heroPaths.minor, majorPaths = heroPaths.major;
    const hair = M.max(0.75, 1 / heroDPR);
    oc.lineCap = 'round';
    oc.lineJoin = 'round';
    oc.strokeStyle = RGB + pal.ir + ',' + HERO_PRESET.contourMinor + ')';
    oc.lineWidth = hair;
    for (let k = 0; k < minorPaths.length; k++) oc.stroke(minorPaths[k]);
    oc.strokeStyle = RGB + pal.ir + ',' + HERO_PRESET.contourMajor + ')';
    oc.lineWidth = hair * 1.55;
    for (let k = 0; k < majorPaths.length; k++) oc.stroke(majorPaths[k]);
    heroDrawTicks(oc, hair);
    hc.lineCap = 'round';
    hc.lineJoin = 'round';
    hc.strokeStyle = RGB + pal.ar + ',0.55)';
    hc.lineWidth = hair * 1.15;
    for (let k = 0; k < minorPaths.length; k++) hc.stroke(minorPaths[k]);
    hc.strokeStyle = RGB + pal.ar + ',0.95)';
    hc.lineWidth = hair * 1.9;
    for (let k = 0; k < majorPaths.length; k++) hc.stroke(majorPaths[k]);
  }

  function heroBuildMistTile(tileCssW, base, phase) {
    const pal = heroPalette();
    const tw = M.max(48, M.round(tileCssW * heroDPR));
    const th = walkerCanvas.height;
    const c = heroCanvas();
    c.width = tw;
    c.height = th;
    const cc = c.getContext('2d');
    const img = cc.createImageData(tw, th);
    const d = img.data;
    const ink = pal.ir.split(',').map(Number);
    for (let py = 0; py < th; py++) {
      const v = py / th;
      const brow = (py & 3) << 2;
      for (let px = 0; px < tw; px++) {
        const ax = px / tw * HERO_TAU;
        const band = 0.5 + 0.5 * M.sin(v * HERO_TAU * 1.35 + M.sin(ax * 2 + phase) * 0.85 + phase);
        const band2 = 0.5 + 0.5 * M.sin(v * HERO_TAU * 2.7 + ax * 3 + 1.7);
        const dens = base * (0.28 + 0.52 * band + 0.20 * band2);
        if (dens > (HERO_BAYER4[brow + (px & 3)] + 0.5) / 16) {
          const o = (py * tw + px) * 4;
          d[o] = ink[0]; d[o + 1] = ink[1]; d[o + 2] = ink[2]; d[o + 3] = 255;
        }
      }
    }
    cc.putImageData(img, 0, 0);
    return c;
  }

  function heroMakePools() {
    const maxRain = M.max(90, M.min(620, M.round(heroW * 0.5)));
    const maxWind = M.max(24, M.min(190, M.round(heroW * 0.17)));
    heroRainPool = [];
    for (let i = 0; i < maxRain; i++) heroRainPool.push({ on: false, x: 0, y: 0, depth: 0, t: 0 });
    heroWindPool = [];
    for (let i = 0; i < maxWind; i++) heroWindPool.push({ on: false, x: 0, y: 0, l: 0, p: 0, sp: 0, t: 0 });
  }

  function heroInitRain(r) {
    r.depth = M.random();
    r.t = M.random() < 0.22 ? 1 : 0;
    r.x = M.random() * (heroW + 120) - 60;
    r.y = M.random() * (heroH + 40) - 20;
  }

  function heroInitWind(p) {
    p.x = M.random() * (heroW + 60) - 30;
    p.y = 6 + M.random() * M.max(1, heroH - 12);
    p.l = 0.4 + M.random() * 0.6;
    p.p = M.random() * HERO_TAU;
    p.sp = M.random();
    p.t = M.random() < 0.25 ? 1 : 0;
  }

  function heroPrimeWeather() {
    const curEf = heroEf();
    heroRainCount = heroRainPool.length * HERO_PRESET.rain * (0.14 + 0.86 * curEf);
    heroWindCount = heroWindPool.length * HERO_PRESET.wind * (0.25 + 0.75 * curEf);
    const nR = M.max(0, M.min(heroRainPool.length, M.round(heroRainCount)));
    for (let i = 0; i < heroRainPool.length; i++) {
      const r = heroRainPool[i];
      if (i < nR) { heroInitRain(r); r.on = true; } else r.on = false;
    }
    const nW = M.max(0, M.min(heroWindPool.length, M.round(heroWindCount)));
    for (let i = 0; i < heroWindPool.length; i++) {
      const w = heroWindPool[i];
      if (i < nW) { heroInitWind(w); w.on = true; } else w.on = false;
    }
  }

  function heroBuildAll() {
    const prevFrac = heroMarker.rd ? heroMarker.sf : -1;
    heroBuildTerrain();
    heroMistFar = heroBuildMistTile(171, 0.075, 0.4);
    heroMistNear = heroBuildMistTile(137, 0.105, 2.1);
    heroMakePools();
    if (heroGeo) {
      if (prevFrac >= 0) heroMarker.sf = prevFrac;
      else {
        const targetX = heroW * 0.22, targetY = heroH * 0.5;
        let bestI = 0, bestD = Infinity;
        for (let i = 0; i < heroGeo.n; i++) {
          const dx = heroGeo.xs[i] - targetX, dy = heroGeo.ys[i] - targetY;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; bestI = i; }
        }
        heroMarker.sf = bestI / heroGeo.n;
      }
      heroMarker.s = heroMarker.sf * heroGeo.length;
      const seed = M.min(170, heroGeo.length * 0.22);
      heroMarker.ta = heroMarker.s - seed;
      heroMarker.tb = heroMarker.s;
      heroMarker.rd = true;
    }
    heroPrimeWeather();
    heroMistFarOff = 0;
    heroMistNearOff = 0;
  }

  function heroPointAt(s) {
    if (!heroGeo) { heroPX = heroW * 0.5; heroPY = heroH * 0.5; return; }
    const g = heroGeo, L = g.length;
    let m = s % L;
    if (m < 0) m += L;
    const idx = m / g.step, fl = M.floor(idx), i0 = fl % g.n, f = idx - fl, i1 = (i0 + 1) % g.n;
    heroPX = g.xs[i0] + (g.xs[i1] - g.xs[i0]) * f;
    heroPY = g.ys[i0] + (g.ys[i1] - g.ys[i0]) * f;
  }

  function heroUpdateSim(dt) {
    const curEf = heroEf();
    const acc = (heroDirection - heroDirValue) * 54 - heroDirVel * 10.4;
    heroDirVel += acc * dt;
    heroDirValue += heroDirVel * dt;
    const hp = heroPointer;
    hp.st += ((hp.ac ? 1 : 0) - hp.st) * (1 - M.exp(-dt * 9));
    hp.vx *= M.exp(-dt * 6.5);
    hp.vy *= M.exp(-dt * 6.5);
    if (hp.st < 0.002) hp.st = 0;
    heroSimTime += dt;
    if (heroGeo) {
      const speed = 46 * HERO_PRESET.marker * (0.35 + 1.15 * curEf) * (0.55 + 0.45 * (heroH / 136));
      const ds = speed * heroDirValue * dt;
      heroMarker.s += ds;
      if (heroMarker.s > heroMarker.tb) heroMarker.tb = heroMarker.s;
      if (heroMarker.s < heroMarker.ta) heroMarker.ta = heroMarker.s;
      const trailMax = M.min(heroGeo.length * 0.72, M.max(180, heroW * 0.36));
      if (heroMarker.tb - heroMarker.ta > trailMax) {
        if (ds >= 0) heroMarker.ta = heroMarker.tb - trailMax;
        else heroMarker.tb = heroMarker.ta + trailMax;
      }
      heroMarker.sf = ((heroMarker.s % heroGeo.length) + heroGeo.length) % heroGeo.length / heroGeo.length;
    }
    const mistSpeed = (10 + 34 * curEf) * (0.4 + 0.6 * M.min(1, HERO_PRESET.mist + 0.1)) * heroDPR;
    heroMistFarOff += heroDirValue * mistSpeed * 0.55 * dt;
    heroMistNearOff += heroDirValue * mistSpeed * 1.0 * dt;
  }

  function heroDrawHighlight(ctx) {
    if (!heroGeo || heroPointer.st < 0.01 || !heroHighlight) return;
    for (let i = 0; i < HERO_HL_RADII.length; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(heroPointer.x, heroPointer.y, HERO_HL_RADII[i], 0, HERO_TAU);
      ctx.clip();
      ctx.globalAlpha = heroPointer.st * HERO_HL_ALPHAS[i];
      ctx.drawImage(heroHighlight, 0, 0, heroW, heroH);
      ctx.restore();
    }
  }

  function heroBlitTiles(ctx, tile, offset, dw) {
    const tw = tile.width;
    const start = -(((offset % tw) + tw) % tw);
    for (let x = start; x < dw; x += tw) ctx.drawImage(tile, M.round(x), 0);
  }

  function heroDrawMist(ctx) {
    if (!heroMistFar || !heroMistNear) return;
    const curEf = heroEf();
    const aBase = heroClamp(HERO_PRESET.mist * (0.35 + 0.65 * curEf), 0, 1);
    const dw = walkerCanvas.width;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = aBase * 0.44;
    heroBlitTiles(ctx, heroMistFar, heroMistFarOff, dw);
    ctx.globalAlpha = aBase * 0.62;
    heroBlitTiles(ctx, heroMistNear, heroMistNearOff, dw);
    ctx.restore();
  }

  function heroStrokePts(ctx, buf) {
    if (!buf.length) return;
    ctx.beginPath();
    for (let i = 0; i < buf.length; i += 4) {
      ctx.moveTo(buf[i], buf[i + 1]);
      ctx.lineTo(buf[i + 2], buf[i + 3]);
    }
    ctx.stroke();
  }

  function heroDrawWind(ctx, simulate, dt) {
    if (!heroWindPool.length) return;
    const curEf = heroEf();
    const pal = heroPalette();
    const target = heroWindPool.length * HERO_PRESET.wind * (0.25 + 0.75 * curEf);
    if (simulate) heroWindCount += (target - heroWindCount) * (1 - M.exp(-dt * 3.2));
    const nActive = M.max(0, M.min(heroWindPool.length, M.round(simulate ? heroWindCount : target)));
    const speedBase = 60 + 250 * curEf;
    const inkBuf = heroWindInk, accBuf = heroWindAcc;
    inkBuf.length = 0;
    accBuf.length = 0;
    const hp = heroPointer;
    for (let i = 0; i < heroWindPool.length; i++) {
      const p = heroWindPool[i];
      if (simulate) {
        if (i < nActive) {
          if (!p.on) { heroInitWind(p); p.on = true; }
          const ws = speedBase * (0.6 + 0.8 * p.sp);
          let vx = ws * heroDirValue;
          let vy = M.sin(heroSimTime * 1.1 + p.p + p.x * 0.012) * 12;
          if (hp.st > 0.02) {
            const dx = p.x - hp.x, dy = p.y - hp.y;
            if (dx * dx + dy * dy < 14641) {
              const dist = M.sqrt(dx * dx + dy * dy) || 1;
              let fall = 1 - dist / 121;
              fall *= fall;
              vx += (hp.vx * 0.75 + (dx / dist) * M.abs(hp.vx) * 0.35) * fall * hp.st;
              vy += (hp.vy * 0.55 + (dy / dist) * M.abs(hp.vx) * 0.25) * fall * hp.st;
            }
          }
          p.x += vx * dt;
          p.y += vy * dt;
          if (p.x > heroW + 30) p.x -= heroW + 60;
          else if (p.x < -30) p.x += heroW + 60;
          if (p.y < 4) p.y = 4; else if (p.y > heroH - 4) p.y = heroH - 4;
        } else if (p.on) p.on = false;
      }
      if (!p.on || M.abs(heroDirValue) < 0.05) continue;
      const len = (4 + 12 * p.l) * heroDirValue;
      (p.t ? accBuf : inkBuf).push(p.x - len, p.y + M.sin(heroSimTime * 0.9 + p.p) * 0.6, p.x, p.y);
    }
    const op = heroClamp(0.18 + 0.5 * M.min(1.5, HERO_PRESET.wind), 0.12, 0.72);
    ctx.save();
    ctx.lineWidth = M.max(0.75, 1 / heroDPR);
    ctx.lineCap = 'round';
    ctx.strokeStyle = RGB + pal.ir + ',' + op + ')';
    heroStrokePts(ctx, inkBuf);
    ctx.strokeStyle = RGB + pal.ar + ',' + (op * 1.25) + ')';
    heroStrokePts(ctx, accBuf);
    ctx.restore();
  }

  function heroDrawRain(ctx, simulate, dt) {
    if (!heroRainPool.length) return;
    const curEf = heroEf();
    const pal = heroPalette();
    const target = heroRainPool.length * HERO_PRESET.rain * (0.14 + 0.86 * curEf);
    if (simulate) heroRainCount += (target - heroRainCount) * (1 - M.exp(-dt * 3.2));
    const nActive = M.max(0, M.min(heroRainPool.length, M.round(simulate ? heroRainCount : target)));
    const fallBase = 95 + 250 * curEf;
    const windBase = (55 + 230 * curEf) * (0.35 + 0.65 * M.min(1, HERO_PRESET.wind));
    const tailT = 0.024 + 0.014 * curEf + 0.012 * heroClamp(HERO_PRESET.rain - 0.6, 0, 0.8);
    for (let b = 0; b < 8; b++) heroRainPaths[b].length = 0;
    const hp = heroPointer;
    for (let i = 0; i < heroRainPool.length; i++) {
      const r = heroRainPool[i];
      const vyBase = fallBase * (0.55 + 0.75 * r.depth);
      const vxBase = windBase * (0.65 + 0.55 * r.depth) * heroDirValue;
      if (simulate) {
        if (i < nActive) {
          if (!r.on) { heroInitRain(r); r.on = true; }
          let vy = vyBase, vx = vxBase;
          if (hp.st > 0.02) {
            const dx = r.x - hp.x, dy = r.y - hp.y;
            if (dx * dx + dy * dy < 16900) {
              const dist = M.sqrt(dx * dx + dy * dy) || 1;
              let fall = 1 - dist / 130;
              fall *= fall;
              vx += (hp.vx * 0.7 + (-dy / dist) * M.abs(hp.vx) * 0.35) * fall * hp.st;
              vy += (hp.vy * 0.3 + (dx / dist) * M.abs(hp.vx) * 0.2) * fall * hp.st;
            }
          }
          r.x += vx * dt;
          r.y += vy * dt;
          if (r.y > heroH + 16) {
            r.y = -14 - M.random() * 28;
            r.x = M.random() * (heroW + 120) - 60;
          }
          if (r.x > heroW + 24) r.x -= heroW + 48;
          else if (r.x < -24) r.x += heroW + 48;
        } else if (r.on) r.on = false;
      }
      if (!r.on) continue;
      const ab = r.depth < 0.3 ? 0 : (r.depth < 0.55 ? 1 : (r.depth < 0.8 ? 2 : 3));
      heroRainPaths[r.t * 4 + ab].push(r.x - vxBase * tailT, r.y - vyBase * tailT, r.x, r.y);
    }
    const rainOp = heroClamp(0.45 + 0.75 * HERO_PRESET.rain + 0.2 * curEf, 0.2, 1.3);
    ctx.save();
    ctx.lineWidth = M.max(0.75, 1 / heroDPR);
    ctx.lineCap = 'round';
    for (let tint = 0; tint < 2; tint++) {
      ctx.strokeStyle = RGB + (tint ? pal.ar : pal.ir) + ',1)';
      for (let b = 0; b < 4; b++) {
        const buf = heroRainPaths[tint * 4 + b];
        if (!buf.length) continue;
        ctx.globalAlpha = heroClamp(HERO_RAIN_ALPHAS[b] * rainOp * (tint ? 0.95 : 1), 0, 1);
        heroStrokePts(ctx, buf);
      }
    }
    ctx.restore();
  }

  function heroDrawTrail(ctx) {
    if (!heroGeo) return;
    if (heroMarker.tb - heroMarker.ta < 2) return;
    const pal = heroPalette();
    ctx.save();
    ctx.fillStyle = RGB + pal.ir + ',0.86)';
    let count = 0;
    for (let s = heroMarker.ta + 3; s < heroMarker.tb - 1; s += 6) {
      heroPointAt(s);
      ctx.beginPath();
      ctx.arc(heroPX, heroPY, count % 4 === 0 ? 1.45 : 1.0, 0, HERO_TAU);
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

  function heroFoldMark(ctx, x, y, pop) {
    heroDiamondPath(ctx, x, y, 4.6 * pop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 11 * pop);
    ctx.lineTo(x, y - 5.5 * pop);
    ctx.moveTo(x, y + 5.5 * pop);
    ctx.lineTo(x, y + 8.5 * pop);
    ctx.stroke();
  }

  function heroDrawFolds(ctx) {
    if (!heroFolds.length) return;
    const pal = heroPalette();
    for (let i = 0; i < heroFolds.length; i++) {
      const f = heroFolds[i];
      let x = f.u * heroW, y = f.v * heroH;
      if (x < 14 || x > heroW - 14 || y < 14 || y > heroH - 14) {
        if (y < 12) y = 12; else if (y > heroH - 12) y = heroH - 12;
        if (x < 12) x = 12; else if (x > heroW - 12) x = heroW - 12;
      }
      const age = heroSimTime - f.t;
      const pop = age < 0.32 ? (0.55 + 0.45 * heroSmooth(age / 0.32)) : 1;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.pa;
      ctx.lineWidth = 3.2;
      heroFoldMark(ctx, x, y, pop);
      ctx.strokeStyle = pal.i;
      ctx.lineWidth = M.max(1, 1.25 / heroDPR);
      heroFoldMark(ctx, x, y, pop);
      ctx.fillStyle = pal.ac;
      ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      if (age < 0.6) {
        const k = age / 0.6;
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.strokeStyle = pal.ac;
        ctx.lineWidth = M.max(0.75, 1 / heroDPR);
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
    heroPointAt(heroMarker.s);
    const x = heroPX, y = heroPY;
    const pulse = (heroSimTime % 2.4) / 2.4;
    const pulse2 = ((heroSimTime + 1.2) % 2.4) / 2.4;
    ctx.save();
    ctx.lineWidth = M.max(0.75, 1 / heroDPR);
    ctx.strokeStyle = RGB + pal.ir + ',' + (0.26 * (1 - pulse)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 8 + 18 * pulse, 0, HERO_TAU); ctx.stroke();
    ctx.strokeStyle = RGB + pal.ir + ',' + (0.20 * (1 - pulse2)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 8 + 18 * pulse2, 0, HERO_TAU); ctx.stroke();
    ctx.strokeStyle = RGB + pal.ir + ',0.72)';
    ctx.beginPath();
    ctx.moveTo(x - 10.5, y); ctx.lineTo(x - 6.5, y);
    ctx.moveTo(x + 6.5, y); ctx.lineTo(x + 10.5, y);
    ctx.moveTo(x, y - 10.5); ctx.lineTo(x, y - 6.5);
    ctx.moveTo(x, y + 6.5); ctx.lineTo(x, y + 10.5);
    ctx.stroke();
    ctx.fillStyle = RGB + pal.ir + ',0.06)';
    ctx.beginPath(); ctx.arc(x, y, 5.4, 0, HERO_TAU); ctx.fill();
    ctx.strokeStyle = pal.pa;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(x, y, 5.4, 0, HERO_TAU); ctx.stroke();
    ctx.strokeStyle = pal.i;
    ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.arc(x, y, 5.4, 0, HERO_TAU); ctx.stroke();
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.arc(x, y, 2.8, 0, HERO_TAU); ctx.stroke();
    ctx.fillStyle = pal.ac;
    ctx.fillRect(x - 1.35, y - 1.35, 2.7, 2.7);
    ctx.restore();
  }

  function heroDrawReticle(ctx) {
    if (heroPointer.st < 0.02) return;
    const pal = heroPalette(), s = heroPointer.st, x = heroPointer.x, y = heroPointer.y;
    ctx.save();
    ctx.strokeStyle = RGB + pal.ir + ',' + (0.34 * s) + ')';
    ctx.lineWidth = M.max(0.75, 1 / heroDPR);
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, HERO_TAU);
    ctx.moveTo(x - 15, y); ctx.lineTo(x - 11, y);
    ctx.moveTo(x + 11, y); ctx.lineTo(x + 15, y);
    ctx.moveTo(x, y - 15); ctx.lineTo(x, y - 11);
    ctx.moveTo(x, y + 11); ctx.lineTo(x, y + 15);
    ctx.stroke();
    ctx.fillStyle = RGB + pal.ar + ',' + (0.8 * s) + ')';
    ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.restore();
  }

  function drawHeroScene(dt, simulate) {
    if (!heroW || !heroH || !heroContour || !walkerCtx) return;
    const pal = heroPalette(), ctx = walkerCtx;
    ctx.setTransform(heroDPR, 0, 0, heroDPR, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.pa;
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
    setAttr(walkerStage, AL, right ? '等高線の地形：いま右へ進んでいます。クリックで向きを反転' : '等高線の地形：いま左へ進んでいます。クリックで向きを反転');
  }

  function resizeWalkerCanvas() {
    if (!walkerCanvas || !walkerEl) return;
    const rect = walkerCanvas.getBoundingClientRect();
    walkerSizeOk = rect.width > 4;
    const cssW = rect.width > 20 ? rect.width : (walkerEl.getBoundingClientRect().width || 280);
    const cssH = rect.height > 12 ? rect.height : (walkerEl.getBoundingClientRect().height || 140);
    if (cssW < 20 || cssH < 10) return;
    const dpr = M.min(W.devicePixelRatio || 1, 2.5);
    walkerRect = null;
    if (cssW === heroW && cssH === heroH && dpr === heroDPR && heroContour) { drawHeroScene(0, false); return; }
    heroW = cssW;
    heroH = cssH;
    heroDPR = dpr;
    walkerCanvas.width = M.round(heroW * heroDPR);
    walkerCanvas.height = M.round(heroH * heroDPR);
    heroBuildAll();
    drawHeroScene(0, false);
  }

  const walkerCanAnimate = () => !!walkerEl && walkerEl.isConnected && !!walkerCanvas &&
    walkerSizeOk && !D.hidden && walkerInView && !reduceMotion.matches;

  function updateWalkerLoop() {
    if (walkerCanAnimate()) {
      if (!walkerRaf) {
        heroLastTs = 0;
        walkerRaf = W.requestAnimationFrame(walkerRafTick);
      }
    } else {
      if (walkerRaf) { W.cancelAnimationFrame(walkerRaf); walkerRaf = 0; }
      if (heroW && heroH && heroContour) drawHeroScene(0, false);
    }
  }

  function walkerRafTick(ts) {
    walkerRaf = 0;
    if (!walkerCanAnimate()) { updateWalkerLoop(); return; }
    if (!heroLastTs) {
      heroLastTs = ts;
      walkerRaf = W.requestAnimationFrame(walkerRafTick);
      return;
    }
    let elapsed = ts - heroLastTs;
    heroLastTs = ts;
    if (elapsed > 250) elapsed = HERO_FRAME_MS;
    heroFrameAcc += elapsed;
    if (heroFrameAcc >= HERO_FRAME_MS - 0.5) {
      const stepMs = heroFrameAcc;
      heroFrameAcc = M.max(0, heroFrameAcc - HERO_FRAME_MS);
      const dt = clamp(stepMs / 1000, 0.001, 0.05);
      drawHeroScene(dt, true);
    }
    if (walkerCanAnimate() && !walkerRaf) walkerRaf = W.requestAnimationFrame(walkerRafTick);
  }

  function triggerHeroFold() {
    if (!heroGeo || !heroW || !heroH) return;
    heroPointAt(heroMarker.s);
    heroFolds.push({ u: heroPX / heroW, v: heroPY / heroH, t: heroSimTime });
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
    const pg = $('.container .page') || $('.page');
    if (pg && pg.parentElement) return { parent: pg.parentElement, before: pg, context: 'article' };
    const ql = $('.container > .quick-launch') || $('.quick-launch');
    if (ql && ql.parentElement) return { parent: ql.parentElement, before: ql, context: 'list' };
    const pl = $('.page-list');
    if (pl && pl.parentElement) return { parent: pl.parentElement, before: pl, context: 'list' };
    return null;
  }

  function syncWalkerPlacement() {
    if (!walkerEl) return;
    walkerRect = null;
    const target = heroTarget();
    if (!target) return;
    const curContext = walkerEl.getAttribute('data-context');
    const placed = walkerEl.parentNode === target.parent && walkerEl.nextElementSibling === target.before;
    if (curContext !== target.context || !placed) {
      if (curContext !== target.context) walkerEl.setAttribute('data-context', target.context);
      target.parent.insertBefore(walkerEl, target.before);
      resizeWalkerCanvas();
    }
    placeEchoStack($('.page'));
  }

  function scheduleWalkerPlacement() {
    if (placementTimer) return;
    placementTimer = W.setTimeout(() => { placementTimer = 0; syncWalkerPlacement(); }, 80);
  }

  function heroSetPointer(ev) {
    if (!walkerCanvas) return;
    const rect = walkerRect || (walkerRect = walkerCanvas.getBoundingClientRect());
    const x = heroClamp(ev.clientX - rect.left, 0, rect.width);
    const y = heroClamp(ev.clientY - rect.top, 0, rect.height);
    const now = ev.timeStamp || P.now();
    const hp = heroPointer;
    if (hp.lt) {
      const dts = M.max(0.004, (now - hp.lt) / 1000);
      const ivx = heroClamp((x - hp.x) / dts, -1600, 1600);
      const ivy = heroClamp((y - hp.y) / dts, -1600, 1600);
      hp.vx = hp.vx * 0.55 + ivx * 0.45;
      hp.vy = hp.vy * 0.55 + ivy * 0.45;
    }
    hp.x = x;
    hp.y = y;
    hp.lt = now;
    hp.ac = true;
  }

  function mountWalker() {
    if (D.getElementById('crapbox-concept-walker')) return;
    walkerCanvas = el('canvas', { class: 'cb-walker-canvas', width: 280, height: 30, [AH]: TR });
    walkerStage = btn({
      class: 'cb-walker-stage', [AL]: '等高線の地形：クリックで向きを反転', title: 'クリックで折り返し印を刻んで逆再生（ページは移動しません）',
      on: { click: (ev) => { ev.preventDefault(); reverseWalkerFromClick(); } },
    }, walkerCanvas);
    jumpBtn = btn({
      class: 'cb-walker-jump', text: '引き返す', [AL]: '引き返す：ランダムなページへ移動', title: '引き返す：ランダムなページへ移動',
      on: { click: () => jump() },
    });
    walkerEl = el(DIV, {
      id: 'crapbox-concept-walker', 'data-mode': 'flow', 'data-context': 'list', 'data-dir': 'right', 'data-preset': 'terrain',
      role: 'region', [AL]: '等高線の地形ステージ',
    }, walkerStage, jumpBtn);
    walkerCtx = walkerCanvas.getContext('2d', { alpha: false });
    D.body.appendChild(walkerEl);
    root.setAttribute('data-crapbox-walker', 'ready');
    const clearPtr = () => { heroPointer.ac = false; heroPointer.lt = 0; };
    on(walkerStage, 'pointerenter', (ev) => { if (ev.pointerType === 'mouse') heroSetPointer(ev); });
    on(walkerStage, 'pointermove', heroSetPointer);
    on(walkerStage, 'pointerdown', heroSetPointer);
    on(walkerStage, 'pointerleave', (ev) => { if (ev.pointerType === 'mouse' || !ev.pointerType) clearPtr(); });
    on(walkerStage, 'pointerup', (ev) => { if (ev.pointerType === 'touch') clearPtr(); });
    on(walkerStage, 'pointercancel', clearPtr);
    if (typeof IntersectionObserver === FN) {
      new IntersectionObserver((es) => {
        const l = es[es.length - 1];
        walkerInView = !!(l && l.isIntersecting);
        updateWalkerLoop();
      }, { threshold: 0 }).observe(walkerEl);
    }
    if (typeof ResizeObserver === FN) {
      new ResizeObserver((es) => {
        const l = es[es.length - 1];
        if (!l) return;
        walkerSizeOk = l.contentRect.width > 4;
        walkerRect = null;
        if (l.contentRect.width <= 0 || l.contentRect.height <= 0) { updateWalkerLoop(); return; }
        resizeWalkerCanvas();
        updateWalkerLoop();
      }).observe(walkerCanvas);
    }
    syncWalkerPlacement();
    updateWalkerDirUi();
    if (!heroContour) resizeWalkerCanvas();
    updateWalkerLoop();
    W.requestAnimationFrame(() => { resizeWalkerCanvas(); updateWalkerLoop(); });
  }

  let scopeCanvas = null;
  let scopeCtx = null;
  let scopeEf = null;
  let scopeBg = null;

  function readPalette() {
    const cs = W.getComputedStyle(root);
    const p = (k, f) => (cs.getPropertyValue(k) || '').trim() || f;
    palette = { paper: p('--cb-paper', '#F6F3EA'), ink: p('--cb-ink', '#151515'), mint: p('--cb-mint', '#3BC093') };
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
    return (scopeBg = { key, canvas }).canvas;
  }

  function drawScope() {
    if (!scopeCtx || !scopeCanvas) return;
    const SW = 288, ground = 35, { paper, ink, mint } = palette, n = ef.h.length, step = (SW - 8) / n, ctx = scopeCtx;
    ctx.drawImage(scopeBackground(paper, ink), 0, 0);
    ctx.fillStyle = ink;
    for (let i = 0; i < ef.tr.length; i++) {
      const tv = ef.tr[i];
      if (tv < 0.03) continue;
      const bh = M.max(1, M.round(clamp01(tv) * 14));
      ctx.fillRect(M.round(4 + i * step), ground - bh, 3, bh);
    }
    ctx.fillStyle = mint;
    let prevY = null;
    for (let i = 0; i < n; i++) {
      const x0 = M.round(4 + i * step), x1 = M.round(4 + (i + 1) * step), y = ground - M.round(clamp01(ef.h[i]) * 28);
      ctx.fillRect(x0, y, M.max(1, x1 - x0), 2);
      if (prevY !== null && prevY !== y) ctx.fillRect(x0, M.min(prevY, y), 2, M.abs(prevY - y) + 2);
      prevY = y;
    }
    const headY = ground - M.round(clamp01(ef.v) * 28);
    ctx.fillStyle = ink;
    ctx.fillRect(SW - 9, headY - 2, 5, 5);
    ctx.fillStyle = mint;
    ctx.fillRect(SW - 7, headY, 2, 2);
  }

  function getDepth(line) {
    const pads = line.querySelectorAll('.indent-mark .pad');
    if (pads.length) return pads.length;
    const im = line.querySelector('.indent-mark');
    if (im) {
      const w = parseFloat(im.style.width || '0');
      if (w > 0) return M.round(w / 1.5);
    }
    const m = (line.textContent || '').match(/^\t+/);
    return m ? m[0].length : 0;
  }

  function computeLineMeta(line) {
    const text = cleanText(line), depth = getDepth(line), links = line.querySelectorAll('a.page-link, a.link').length;
    return { v: metaVersion, d: depth, l: text.length, k: links, w: (M.min(text.length, 110) / 110) * 0.62 + M.min(links, 3) * 0.1 + M.min(depth, 4) * 0.09 };
  }

  function lineMetaOf(line) {
    let meta = lineMeta.get(line);
    if (!meta || meta.v !== metaVersion) { meta = computeLineMeta(line); lineMeta.set(line, meta); }
    return meta;
  }

  const refreshLineMeta = () => { metaVersion += 1; };

  const isProtectedLine = (line) =>
    !line || line.matches('.line-title, .cursor-line, .quote, .code-block, .table-block, .gyazo') ||
    !!line.closest('.cursor-line') ||
    !!line.querySelector('.code-block, .table-block, .gyazo, img, .quote, .line-title, .cursor-line, .cursor, pre, table, code');

  function applyDepthAttrs() {
    if (!state.ott) {
      $$('.lines .line[' + DEPTH_ATTR + ']').forEach((line) => line.removeAttribute(DEPTH_ATTR));
      return;
    }
    $$('.lines .line').forEach((line) => setAttr(line, DEPTH_ATTR, isProtectedLine(line) ? null : M.min(lineMetaOf(line).d, 4)));
  }

  const KASURE_SEL = FX_ATTR.kasure;

  function applyKasure() {
    if (!state.kasure) {
      $$('.page-list-item .description[' + KASURE_SEL + '], .lines .line[' + KASURE_SEL + ']').forEach((node) => node.removeAttribute(KASURE_SEL));
      metrics.kasureTotal = metrics.kasureMarked = metrics.kasureRate = 0;
      return;
    }
    let total = 0, marked = 0;
    $$('.page-list-item .description').forEach((desc) => {
      const text = cleanText(desc);
      if (desc.querySelector('.code-block, .table-block, .gyazo, img, .quote') || text.length < 6) { setAttr(desc, KASURE_SEL, null); return; }
      const host = desc.closest('.page-list-item');
      const title = host ? host.getAttribute('data-page-title') || cleanText(host.querySelector('.title') || host).slice(0, 60) : '';
      total++;
      const hit = hashStr('desc|' + title + '|' + text.slice(0, 120)) % 100 < 46;
      setAttr(desc, KASURE_SEL, hit ? '1' : null);
      if (hit) marked++;
    });
    $$('.lines .line').forEach((line) => {
      if (isProtectedLine(line)) { setAttr(line, KASURE_SEL, null); return; }
      const text = cleanText(line);
      if (text.length < 4) { setAttr(line, KASURE_SEL, null); return; }
      total++;
      const hit = hashStr('kasure|' + (line.id || '') + '|' + text.slice(0, 120)) % 100 < 42;
      setAttr(line, KASURE_SEL, hit ? '1' : null);
      if (hit) marked++;
    });
    metrics.kasureTotal = total;
    metrics.kasureMarked = marked;
    metrics.kasureRate = total ? marked / total : 0;
  }

  const foldScore = (meta) => (M.min(meta.l, 70) / 70) * 0.68 + M.min(meta.d, 4) * 0.22 + M.min(meta.k, 2) * 0.04;
  const clearFoldMetrics = () => { metrics.foldTotal = 0; metrics.foldMarked = 0; metrics.foldRate = 0; ef.lft = -1; };
  const clearGateMetrics = () => { metrics.gateTotal = 0; metrics.gateMarked = 0; ef.lgt = -1; };

  function applyFoldback(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : FOLD_BASE;
    let total = 0, marked = 0;
    $$('.lines .line').forEach((line) => {
      if (isProtectedLine(line) || cleanText(line).length < 2) { setAttr(line, FOLD_ATTR, null); return; }
      total++;
      const hit = !!state.foldback && foldScore(lineMetaOf(line)) >= thr;
      setAttr(line, FOLD_ATTR, hit ? '1' : null);
      if (hit) marked++;
    });
    metrics.foldTotal = total;
    metrics.foldMarked = marked;
    metrics.foldRate = total ? marked / total : 0;
    ef.lft = thr;
  }

  function gateScore(item) {
    const title = item.getAttribute('data-page-title') || cleanText(item.querySelector('.title') || item).slice(0, 80) ||
      (item.querySelector('a') ? item.querySelector('a').getAttribute('href') || '' : '');
    return (hashStr('gate|' + title) % 1000) / 1000;
  }

  function applyGate(threshold) {
    const thr = typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : 0.3;
    const scored = Array.from($$('.related-page-list .page-list-item:not(.pin)')).map((node) => ({ el: node, s: gateScore(node) }));
    const chosen = new Set();
    if (thr > 0) {
      scored.forEach((x) => { if (x.s < thr) chosen.add(x.el); });
      if (!chosen.size && scored.length >= 2) {
        let min = scored[0];
        for (const x of scored) if (x.s < min.s) min = x;
        chosen.add(min.el);
      }
      if (scored.length >= 2 && chosen.size === scored.length) {
        let max = scored[0];
        for (const x of scored) if (x.s > max.s) max = x;
        chosen.delete(max.el);
      }
    }
    $$('[' + GATED_ATTR + ']').forEach((node) => { if (!chosen.has(node)) node.removeAttribute(GATED_ATTR); });
    scored.forEach((x) => { if (chosen.has(x.el)) setAttr(x.el, GATED_ATTR, '1'); });
    metrics.gateTotal = scored.length;
    metrics.gateMarked = chosen.size;
    ef.lgt = thr;
  }

  function applyAllDom() {
    refreshLineMeta();
    applyDepthAttrs();
    applyKasure();
    if (state.foldback) applyFoldback(ef.lft >= 0 ? ef.lft : FOLD_BASE);
    else { clearAttr(FOLD_ATTR); clearFoldMetrics(); }
    if (state.gate) applyGate(ef.lgt >= 0 ? ef.lgt : 0.3);
    else { clearAttr(GATED_ATTR); clearGateMetrics(); }
    if (state.ott && state.f.maps.ott) applyEfMaps();
  }

  function scheduleApply() {
    if (applyTimer) return;
    applyTimer = W.setTimeout(() => { applyTimer = 0; applyAllDom(); }, 110);
  }

  function computeCarrier() {
    const lines = $$('.lines .line');
    if (!lines.length) return 0;
    const vh = W.innerHeight || 900, sy = W.scrollY || 0, viewTop = sy + 44, viewBottom = sy + vh;
    let sum = 0, visible = 0;
    for (const line of lines) {
      const meta = lineMetaOf(line);
      let rect = meta.rect;
      if (!rect || rect.v !== layoutVersion) {
        const r = line.getBoundingClientRect();
        rect = meta.rect = { v: layoutVersion, top: r.top + sy, bottom: r.bottom + sy, height: r.height };
      }
      if (rect.bottom <= viewTop || rect.top >= viewBottom || rect.height <= 0) continue;
      sum += meta.w * (M.max(0, M.min(rect.bottom, viewBottom) - M.max(rect.top, viewTop)) / rect.height);
      visible++;
    }
    return visible ? clamp01(M.tanh((sum / visible) * 1.35 + sum / 36)) : 0;
  }

  function decayTyping(now, dt) {
    while (typing.lk.length && now - typing.lk[0] > 1100) typing.lk.shift();
    typing.tr *= M.exp(-dt / 420);
    if (typing.tr < 0.001) typing.tr = 0;
  }

  const computeTyping = () => clamp01(M.tanh((typing.lk.length / 7) * 0.9 + typing.tr * 1.3));

  function computePostFx() {
    const kas = state.kasure ? metrics.kasureRate : 0;
    const fold = state.foldback ? metrics.foldRate : 0;
    const yore = state.yore ? (state.f.maps.yore ? ef.v : 0.7) : 0;
    const echo = state.echo ? clamp01(ef.ea) : 0;
    return clamp01(M.tanh(kas * 1.1 + fold * 1.4 + yore * 0.9 + echo));
  }

  function applyEfMaps() {
    const m = state.f.maps;
    if (state.kasure && m.kasure) setKasureAmt(0.16 + ef.v * 0.84); else clearKasureAmt();
    if (state.yore && m.yore) setYoreScale(1.2 + ef.v * 7.3); else setYoreScale(9);
    if (state.foldback) {
      const thr = m.foldback ? clamp(FOLD_BASE - M.max(0, ef.v - 0.35) * 0.42, 0.92, FOLD_BASE) : FOLD_BASE;
      if (ef.lft < 0 || M.abs(thr - ef.lft) > 0.025) applyFoldback(thr);
    }
    if (state.ott && m.ott) setOttAmt(0.15 + ef.v * 0.85); else clearOttAmt();
    if (state.gate) {
      const thr = 0.3 + (anyMapOn() ? ef.v * 0.36 : 0);
      if (ef.lgt < 0 || M.abs(thr - ef.lgt) > 0.03) applyGate(thr);
    }
  }

  function updateEfReadout() {
    if (scopeEf) setText(scopeEf, 'OUT ' + ef.v.toFixed(2));
    const pct = M.round(ef.v * 20) * 5;
    if (efMiniFill && pct !== ef.lbp) { ef.lbp = pct; setWidth(efMiniFill, pct); }
    CV_KEYS.forEach((key) => {
      const meter = pedalMeters[key];
      if (!meter) return;
      const w = state[key] && state.f.maps[key] ? pct : 0;
      if (meterState[key] === w) return;
      meterState[key] = w;
      setWidth(meter.fill, w);
    });
  }

  function stepEf(dt, now) {
    decayTyping(now, dt);
    const carrier = computeCarrier(), typingVal = computeTyping(), postfx = computePostFx(), e = state.f;
    let src = carrier;
    if (e.source === 'typing') src = typingVal;
    else if (e.source === 'postfx') src = postfx;
    let target = src;
    if (e.mode === 'fb') target = clamp01(M.tanh(src + e.fb * ef.v * (0.35 + 0.65 * postfx)));
    const riseMs = 40 + (1 - e.rise) * 720;
    let fallMs = 60 + e.fall * 1200;
    if (e.maps.selfFall) fallMs *= 1 + ef.v * 3.5;
    const tau = M.max(20, target > ef.v ? riseMs : fallMs);
    ef.v = clamp01(ef.v + (target - ef.v) * (1 - M.exp(-dt / tau)));
    ef.s = src;
    ef.c = carrier;
    ef.ty = typingVal;
    ef.px = postfx;
    ef.erms = riseMs;
    ef.efms = fallMs;
    ef.h.push(ef.v);
    ef.h.shift();
    ef.tr.push(clamp01(M.max(typing.tr * 0.9, ef.ks)));
    ef.tr.shift();
    ef.ks *= M.exp(-dt / 140);
    if (ef.ks < 0.002) ef.ks = 0;
    if (ef.ea > 0.001) ef.ea *= M.exp(-dt / 1100);
    else ef.ea = 0;
    applyEfMaps();
    updateEfReadout();
    if (state.open) drawScope();
  }

  const shouldRun = () => state.open || FX_ORDER.some((k) => !!state[k]);

  function tick(now) {
    ef.r = 0;
    if (!shouldRun() || D.hidden) { ef.run = false; return; }
    if (now - ef.lt >= EF_TICK_MS) {
      const dt = M.min(240, M.max(16, now - ef.lt));
      ef.lt = now;
      stepEf(dt, now);
    }
    ef.r = W.requestAnimationFrame(tick);
    ef.run = true;
  }

  function startLoop() {
    if (ef.r) return;
    ef.lt = P.now();
    ef.run = true;
    ef.r = W.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (ef.r) W.cancelAnimationFrame(ef.r);
    ef.r = 0;
    ef.run = false;
  }

  function updateLoop() {
    if (shouldRun() && !D.hidden) startLoop();
    else stopLoop();
  }

  let lastScrollY = W.scrollY || 0;
  let lastMoveAt = 0;
  let lastMouseX = 0;
  let lastMouseY = 0;

  function isCosenseSuggestionOpen() {
    for (const node of $$('scrapbox-select-suggestion, .quick-search, .popup-menu, .dropdown-menu.open, .dropdown-menu.show')) {
      const r = node.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const cs = W.getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      return true;
    }
    return false;
  }

  const isEditable = (n) => !!n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.isContentEditable);
  function handleKeydown(ev) {
    const now = P.now();
    if (shouldRun()) {
      typing.lk.push(now);
      if (typing.lk.length > 40) typing.lk.shift();
      typing.tr = M.min(1.4, typing.tr + 0.38);
      ef.ks = 1;
    }
    const t = ev.target, a = D.activeElement;
    const inDock = !!(t && t.closest && t.closest('#crapbox-toy-dock'));
    const aInDock = !!(a && a.closest && a.closest('#crapbox-toy-dock'));
    const inEditor = (!inDock && t && ((t.closest && !!t.closest('.editor')) || isEditable(t))) ||
      (!aInDock && a && (a.id === 'text-input' || isEditable(a) || (a.closest && !!a.closest('.editor'))));
    if (ev.key === 'Escape') {
      hideBouncy();
      if (state.open && !inEditor && !isCosenseSuggestionOpen()) { setOpen(false); if (toggleBtn) toggleBtn.focus(); }
    }
    if (inEditor && state.ott) {
      const cl = $('.editor .lines .line.cursor-line') || $('.lines .line.cursor-line');
      if (cl) {
        cl.setAttribute(KEYFLASH_ATTR, '1');
        W.clearTimeout(keyflashTimer);
        keyflashTimer = W.setTimeout(() => { $$('[' + KEYFLASH_ATTR + ']').forEach((n) => n.removeAttribute(KEYFLASH_ATTR)); }, 130);
      }
      if (dock) {
        dock.setAttribute('data-keyflash', '1');
        W.clearTimeout(dockFlashTimer);
        dockFlashTimer = W.setTimeout(() => { if (dock) dock.removeAttribute('data-keyflash'); }, 90);
      }
    }
  }

  function handleScroll() {
    walkerRect = null;
    const y = W.scrollY || 0;
    const dy = M.abs(y - lastScrollY);
    lastScrollY = y;
    if (dy > 0 && shouldRun()) {
      typing.tr = M.min(1.4, typing.tr + M.min(0.5, dy / 260));
      ef.ks = M.max(ef.ks, M.min(1, dy / 300));
    }
    if (bouncyActive || (bouncyTip && !bouncyTip.hidden)) hideBouncy();
  }

  function handleMouseMove(ev) {
    if (!shouldRun()) { lastMouseX = ev.clientX; lastMouseY = ev.clientY; return; }
    const now = P.now();
    if (now - lastMoveAt < 40) return;
    const dx = ev.clientX - lastMouseX, dy = ev.clientY - lastMouseY;
    lastMoveAt = now;
    lastMouseX = ev.clientX;
    lastMouseY = ev.clientY;
    const dist = M.sqrt(dx * dx + dy * dy);
    if (dist < 4) return;
    typing.tr = M.min(1.4, typing.tr + M.min(0.16, dist * 0.0022));
  }

  function handlePointerDown() {
    if (bouncyActive || (bouncyTip && !bouncyTip.hidden)) hideBouncy();
    if (!shouldRun()) return;
    typing.tr = M.min(1.4, typing.tr + 0.15);
  }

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
    bouncyLinesEl = el(DIV);
    bouncyTip = el(DIV, { id: 'crapbox-bouncy-tip', hidden: true, [AH]: TR },
      el(DIV, { class: 'cb-bouncy-bar' }, el(SPN, { text: 'BOUNCY 1-HOP' }), el(SPN, { text: 'GET' })),
      el(DIV, { class: 'cb-bouncy-body' }, bouncyTitleEl, bouncyLinesEl));
    D.body.appendChild(bouncyTip);
    return bouncyTip;
  }

  function linkInfo(link) {
    if (!link || link.classList.contains('icon') || link.closest('.icon') || link.querySelector('img') || link.hasAttribute('download')) return null;
    const href = link.getAttribute('href') || '';
    if (!href || href[0] === '#' || /^(javascript|mailto|tel):/i.test(href)) return null;
    let u;
    try { u = new URL(link.href, W.location.href); } catch { return null; }
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.origin !== W.location.origin) return null;
    const info = parseArticlePath(u.pathname);
    if (!info) return null;
    const dp = link.getAttribute('data-page-title');
    const title = dp && dp.trim() ? dp.trim() : info.title;
    if (info.project !== detectProject() || u.pathname === W.location.pathname || title === detectTitle().trim()) return null;
    return { project: info.project, title };
  }

  function parseExcerpt(json, title) {
    const raw = Array.isArray(json.lines)
      ? json.lines.map((l) => (l && typeof l.text === ST ? l.text : ''))
      : Array.isArray(json.descriptions) ? json.descriptions : [];
    const out = [];
    for (let i = 0; i < raw.length && out.length < 3; i++) {
      let text = String(raw[i] || '').replace(/^\s+/, '');
      if (!text || (out.length === 0 && i === 0 && (text === title || text === json.title))) continue;
      text = text.replace(/\[([^\]]+)\.icon\]/g, '').replace(/\[([^\]]+)\]/g, '$1').replace(/\s+/g, ' ').trim();
      if (!text || (out.length === 0 && (text === title || text === json.title))) continue;
      out.push(text.length > 64 ? text.slice(0, 63) + '…' : text);
    }
    return out;
  }

  async function fetchExcerpt(project, title) {
    const key = project + '|' + title;
    const missAt = bouncyMiss.get(key);
    if (missAt) {
      if (Date.now() - missAt < BOUNCY_MISS_MS) return { title, lines: [] };
      bouncyMiss.delete(key);
    }
    const hit = bouncyCache.get(key);
    if (hit) { bouncyCache.delete(key); bouncyCache.set(key, hit); return hit; }
    if (bouncyInflight.has(key)) return bouncyInflight.get(key);
    const p = (async () => {
      try {
        const res = await W.fetch('/api/pages/v2/' + encodeURIComponent(project) + '/' + encodeURIComponent(title) + '?followRename=true',
          { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (!res.ok) { const err = new Error('HTTP ' + res.status); if (res.status === 404) err.status = 404; throw err; }
        const json = await res.json();
        const lines = parseExcerpt(json || {}, title);
        const data = { title: (json && json.title) || title, lines };
        if (lines.length) {
          bouncyMiss.delete(key);
          bouncyCache.set(key, data);
          if (bouncyCache.size > BOUNCY_CACHE_MAX) bouncyCache.delete(bouncyCache.keys().next().value);
        } else {
          bouncyMiss.set(key, Date.now());
          bouncyCache.delete(key);
        }
        return data;
      } catch (err) {
        if (err && err.status === 404) {
          bouncyMiss.set(key, Date.now());
          if (bouncyMiss.size > BOUNCY_CACHE_MAX) bouncyMiss.delete(bouncyMiss.keys().next().value);
        }
        throw err;
      } finally { bouncyInflight.delete(key); }
    })();
    bouncyInflight.set(key, p);
    return p;
  }

  const bouncyDelay = () => (state.f.maps.bouncy ? clamp(300 - ef.v * 140, 160, 300) : 180);

  function shouldShowBouncy() {
    return !state.f.maps.bouncy || (bouncyHoverCount - 1) % 4 < M.round((0.72 + clamp01(ef.v) * 0.28) * 4);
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
    tip.style.maxWidth = M.max(120, M.min(244, W.innerWidth - 16)) + 'px';
    tip.hidden = false;
    tip.classList.remove('is-pop');
    void tip.offsetWidth;
    if (!reduceMotion.matches) tip.classList.add('is-pop');
    const r = link.getBoundingClientRect();
    const vw = W.innerWidth || D.documentElement.clientWidth, vh = W.innerHeight || D.documentElement.clientHeight;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    const left = clamp(r.left + M.min(r.width / 2, 120) - tw / 2, 8, M.max(8, vw - tw - 8));
    let top = r.bottom + 8;
    if (top + th > vh - 8) {
      const above = r.top - th - 8;
      top = above >= 48 ? above : r.top > vh / 2 ? above : top;
    }
    top = clamp(top, 8, M.max(8, vh - th - 8));
    tip.style.left = M.round(left) + 'px';
    tip.style.top = M.round(top) + 'px';
  }

  function scheduleBouncy(link, info) {
    W.clearTimeout(bouncyTimer);
    const req = ++bouncyReq;
    const data = info || linkInfo(link);
    if (!data) return;
    bouncyHoverCount++;
    if (!shouldShowBouncy()) return;
    const delay = reduceMotion.matches ? M.min(180, bouncyDelay()) : bouncyDelay();
    bouncyTimer = W.setTimeout(() => {
      if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
      fetchExcerpt(data.project, data.title).then((res) => {
        if (req !== bouncyReq || bouncyActive !== link || !state.bouncy) return;
        if (!res || !Array.isArray(res.lines) || !res.lines.length) { hideBouncy(); return; }
        showBouncyTip(link, res);
      }).catch(() => { if (req === bouncyReq && bouncyActive === link) hideBouncy(); });
    }, delay);
  }

  function hideBouncy() {
    bouncyReq++;
    W.clearTimeout(bouncyTimer);
    bouncyTimer = 0;
    bouncyActive = null;
    hideBouncyTipOnly();
  }

  function handleBouncyOver(ev) {
    if (!state.bouncy) return;
    const link = ev.target && ev.target.closest ? ev.target.closest('.lines a.page-link, .editor a.page-link') : null;
    if (!link || link === bouncyActive || (ev.relatedTarget && link.contains(ev.relatedTarget))) return;
    const info = linkInfo(link);
    if (!info) { if (bouncyActive) hideBouncy(); return; }
    W.clearTimeout(bouncyTimer);
    bouncyReq++;
    hideBouncyTipOnly();
    bouncyActive = link;
    scheduleBouncy(link, info);
  }

  function handleBouncyOut(ev) {
    const link = bouncyActive;
    if (!link || (ev.target !== link && !link.contains(ev.target)) || (ev.relatedTarget && link.contains(ev.relatedTarget))) return;
    hideBouncy();
  }

  let echoStack = null;
  let echoHist = [];

  function isArticleUrl(url) {
    if (typeof url !== ST || url[0] !== '/' || url[1] === '/') return false;
    try {
      const u = new URL(url, W.location.origin);
      return u.origin === W.location.origin && !!parseArticlePath(u.pathname);
    } catch { return false; }
  }

  function isArticleRoute() {
    const segs = W.location.pathname.split('/').filter(Boolean);
    return segs.length >= 2 && segs[1] !== 'search' && !!detectTitle().trim();
  }

  function normalizeEchoItem(item) {
    if (!item || typeof item !== 'object' || typeof item.url !== ST || typeof item.title !== ST) return null;
    const title = item.title.trim();
    return !title || !isArticleUrl(item.url) ? null : { title: title.slice(0, 120), line: typeof item.line === ST ? item.line.slice(0, 100) : '', url: item.url };
  }

  function currentPageSnapshot() {
    if (!isArticleRoute()) return null;
    const title = detectTitle().trim();
    if (!title) return null;
    let line = '';
    for (const l of $$('.lines .line:not(.line-title)')) {
      const t = cleanText(l);
      if (t.length >= 2 && !/^from\s+\d{4}\/\d{2}\/\d{2}$/.test(t)) { line = t; break; }
    }
    return { title: title.slice(0, 120), line: line.slice(0, 100), url: W.location.pathname };
  }

  function ensureEchoStack() {
    if (echoStack) return echoStack;
    echoStack = el(DIV, { id: 'crapbox-echo-stack', [AL]: 'ECHO：直前に見たページ', hidden: true });
    D.body.appendChild(echoStack);
    return echoStack;
  }

  function placeEchoStack(pg) {
    if (!echoStack) return;
    const anchor = pg || $('.page') || $('.page-list');
    const r = anchor ? anchor.getBoundingClientRect() : null;
    if (r && M.floor(r.left) >= 120) {
      const gap = M.floor(r.left);
      Object.assign(echoStack.style, { left: '10px', right: 'auto', top: '54px', bottom: 'auto', maxWidth: M.min(200, gap - 20) + 'px' });
    } else Object.assign(echoStack.style, { left: 'auto', right: '12px', top: 'auto', bottom: '56px', maxWidth: 'min(200px, calc(100vw - 24px))' });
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
      const n = idx + 1, detail = item.title + (item.line ? ' — ' + item.line : '');
      stack.appendChild(el('a', {
        class: 'cb-echo-item', href: item.url, 'data-cb-echo': '-' + n, title: detail,
        [AL]: 'ECHO -' + n + '：' + item.title + ' へ戻る',
      }, el(SPN, { class: 'cb-echo-tag', text: 'ECHO -' + n }), el(SPN, { class: 'cb-echo-text', text: detail })));
    });
    placeEchoStack();
  }

  function initEchoRoute() {
    const cur = currentPageSnapshot();
    const raw = loadJsonSession(ECHO_HIST_KEY);
    let hist = Array.isArray(raw) ? raw.map(normalizeEchoItem).filter(Boolean) : [];
    const last = normalizeEchoItem(loadJsonSession(ECHO_LAST_KEY));
    if (!cur) { echoHist = uniqByUrl(hist).slice(0, 3); renderEcho(); return; }
    if (last && last.url !== cur.url && last.title) {
      hist = [last, ...hist.filter((item) => item.url !== last.url && item.url !== cur.url)];
      ef.ea = 1;
    }
    hist = uniqByUrl(hist, [cur.url]).slice(0, 3);
    saveJsonSession(ECHO_HIST_KEY, hist);
    saveJsonSession(ECHO_LAST_KEY, cur);
    echoHist = hist;
    renderEcho();
  }

  const saveEf = () => savePref(STORE.ef, JSON.stringify(state.f));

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
    if (state[key]) { state.bypass = false; setAttr(root, FX_ATTR[key], 'on'); } else setAttr(root, FX_ATTR[key], null);
    if (!state[key] && key in state.f.maps && state.f.maps[key]) { state.f.maps[key] = false; saveEf(); }
    if (persist) savePref(STORE[key], state[key] ? 'on' : 'off');
    if (key === 'kasure') { clearKasureAmt(); applyKasure(); if (state.kasure) applyEfMaps(); }
    else if (key === 'foldback') { if (state.foldback) { applyFoldback(FOLD_BASE); applyEfMaps(); } else { clearAttr(FOLD_ATTR); clearFoldMetrics(); } }
    else if (key === 'ott') { applyDepthAttrs(); if (!state.ott) { clearAttr(DEPTH_ATTR); clearOttAmt(); root.removeAttribute(KEYFLASH_ATTR); } else applyEfMaps(); }
    else if (key === 'gate') { if (state.gate) applyGate(0.3); else { clearAttr(GATED_ATTR); clearGateMetrics(); } }
    else if (key === 'yore') { if (state.yore) applyEfMaps(); else setYoreScale(9); }
    else if (key === 'bouncy') { if (!state.bouncy) hideBouncy(); }
    else if (key === 'echo') renderEcho();
    updateLoop();
    syncUi();
  }

  function handleMapChange(key) {
    const m = state.f.maps;
    if (key === 'kasure' && !m.kasure) clearKasureAmt();
    if (key === 'yore' && !m.yore) setYoreScale(9);
    if (key === 'foldback' && !m.foldback && state.foldback) applyFoldback(FOLD_BASE);
    if (key === 'ott' && !m.ott) clearOttAmt();
    if (key === 'bouncy' && !m.bouncy) hideBouncy();
    if (m[key]) applyEfMaps();
    updateLoop();
    syncUi();
  }

  function flashScreen() {
    if (reduceMotion.matches) return;
    root.setAttribute('data-crapbox-flash', '1');
    W.setTimeout(() => { if (root.hasAttribute('data-crapbox-flash')) root.removeAttribute('data-crapbox-flash'); }, 120);
  }

  const randomSkip = (count) => M.floor(M.random() * (M.max(0, count - JUMP_LIMIT) + 1));

  async function fetchPageSlice(project, skip) {
    const res = await W.fetch('/api/pages/' + encodeURIComponent(project) + '?limit=' + JUMP_LIMIT + '&skip=' + skip,
      { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function chooseJumpTarget() {
    const project = detectProject(), current = detectTitle();
    let count = knownCount || Number(loadSession('crapbox-core:count:' + project)) || 0;
    let slice;
    if (count) slice = await fetchPageSlice(project, randomSkip(count));
    else {
      slice = await fetchPageSlice(project, 0);
      count = Number(slice.count) || (Array.isArray(slice.pages) ? slice.pages.length : 0);
      if (count > 0) { knownCount = count; saveSession('crapbox-core:count:' + project, String(count)); }
      if (count > JUMP_LIMIT) slice = await fetchPageSlice(project, randomSkip(count));
    }
    const pages = (Array.isArray(slice.pages) ? slice.pages : []).filter((p) => p && typeof p.title === ST && p.title.length > 0);
    if (!pages.length) throw new Error('No pages returned');
    const pool = pages.filter((p) => p.title !== current);
    const source = pool.length ? pool : pages;
    const pick = source[M.floor(M.random() * source.length)];
    return { title: pick.title, url: '/' + encodeURIComponent(project) + '/' + encodeTitle(pick.title), count, skip: slice.skip, project };
  }

  function findSpaLink(url) {
    let target;
    try { target = new URL(url, W.location.origin); } catch { return null; }
    for (const a of $$('.page-list-item a[href], a.page-link[href], .related-page-list a[href], .grid a[href]')) {
      if (a.closest('#crapbox-concept-walker, #crapbox-toy-dock, #crapbox-echo-stack')) continue;
      let u;
      try { u = new URL(a.href, W.location.href); } catch { continue; }
      if (u.origin === target.origin && u.pathname === target.pathname) return a;
    }
    return null;
  }

  function spaNavigate(url) {
    const existing = findSpaLink(url);
    if (existing) { existing.click(); return true; }
    const host = $('.app') || D.getElementById('app-container') || D.body;
    if (!host) return false;
    const a = D.createElement('a');
    a.href = url;
    a.tabIndex = -1;
    a.setAttribute(AH, TR);
    a.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;';
    host.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  function finishJumping() {
    state.jumping = false;
    W.clearTimeout(jumpingTimer);
    jumpingTimer = 0;
    syncUi();
  }

  async function jump() {
    if (state.jumping) return;
    state.jumping = true;
    jumpingStartedAt = P.now();
    setMessage('');
    syncUi();
    flashScreen();
    nudgeWalkerDash();
    let target;
    try { target = await chooseJumpTarget(); } catch {
      finishJumping();
      setMessage('ページを取得できませんでした（再試行）');
      return;
    }
    lastJump = target;
    const remain = reduceMotion.matches ? 0 : M.max(0, 120 - (P.now() - jumpingStartedAt));
    W.clearTimeout(jumpingTimer);
    jumpingTimer = W.setTimeout(() => {
      const before = W.location.pathname;
      if (!spaNavigate(target.url)) {
        finishJumping();
        W.location.assign(target.url);
        return;
      }
      let tries = 0;
      const watch = () => {
        if (W.location.pathname !== before) {
          finishJumping();
          checkRoute();
          syncWalkerPlacement();
          return;
        }
        if (++tries >= 25) {
          finishJumping();
          W.location.assign(target.url);
          return;
        }
        jumpingTimer = W.setTimeout(watch, 100);
      };
      jumpingTimer = W.setTimeout(watch, 80);
    }, remain);
  }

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

  const cvDestNames = () => CV_DEST_ORDER.filter((k) => state.f.maps[k]).map((k) => CV_NAME[k]);

  function activePresetId() {
    const maps = state.f.maps;
    for (const p of PRESETS) {
      if (state.f.source === p.source && state.f.mode === p.mode &&
        !FX_ORDER.some((k) => !!state[k] !== p.fx.includes(k)) &&
        !ALL_MAP_KEYS.some((k) => !!maps[k] !== p.maps.includes(k))) return p.id;
    }
    return '';
  }

  function applyPreset(id) {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    state.bypass = false;
    ALL_MAP_KEYS.forEach((k) => { state.f.maps[k] = false; });
    FX_ORDER.forEach((k) => setFx(k, preset.fx.includes(k), true));
    preset.maps.forEach((k) => { state.f.maps[k] = true; });
    state.f.source = preset.source;
    state.f.mode = preset.mode;
    if (typeof preset.fb === 'number') state.f.fb = preset.fb;
    if (!state.f.maps.bouncy) hideBouncy();
    saveEf();
    applyEfMaps();
    updateLoop();
    syncUi();
  }

  function allOff() {
    state.bypass = false;
    FX_ORDER.forEach((k) => setFx(k, false, true));
    ALL_MAP_KEYS.forEach((k) => { state.f.maps[k] = false; });
    state.f.mode = 'ff';
    saveEf();
    applyEfMaps();
    updateLoop();
    syncUi();
  }

  function setBypass(on) {
    if (!on) { state.bypass = false; syncUi(); return; }
    state.bypass = true;
    FX_ORDER.forEach((k) => setFx(k, false, true));
    ALL_MAP_KEYS.forEach((k) => { state.f.maps[k] = false; });
    state.f.mode = 'ff';
    hideBouncy();
    saveEf();
    applyEfMaps();
    updateLoop();
    syncUi();
  }

  function setMap(key, on) {
    if (!(key in state.f.maps)) return;
    state.f.maps[key] = !!on;
    if (state.f.maps[key]) { state.bypass = false; if (key !== 'selfFall' && !state[key]) setFx(key, true, true); }
    saveEf();
    handleMapChange(key);
  }

  function toggleCvJack(key) {
    if (!(key in state.f.maps)) return;
    if (state.f.maps[key]) { setMap(key, false); return; }
    state.bypass = false;
    state.f.maps[key] = true;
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
    const b = (v) => (v ? TR : FA);
    const maps = state.f.maps;
    setAttr(controls.theme.btn, AP, b(state.theme === 'fors'));
    FX_ORDER.forEach((key) => {
      const c = controls[key];
      if (!c) return;
      const on = !!state[key];
      setAttr(c.btn, AP, b(on));
      const pm = pedalMeters[key];
      if (pm) {
        const active = on && !!maps[key];
        setAttr(pm.row, 'data-cv-active', active ? '1' : '0');
        if (!active && meterState[key] !== 0) { meterState[key] = 0; setWidth(pm.fill, 0); }
      }
    });
    CV_KEYS.forEach((k) => setAttr(cvBtns[k], AP, b(maps[k])));
    setAttr(selfBtn, AP, b(maps.selfFall));
    const dests = cvDestNames();
    const destTxt = dests.length ? dests.join(' · ') : 'UNPATCHED';
    if (cvOutEl) {
      setText(cvOutEl, destTxt);
      setAttr(cvOutEl, 'title', destTxt);
      setAttr(cvOutEl, 'data-empty', dests.length ? '0' : '1');
    }
    const ap = activePresetId();
    for (const id in presetBtns) setAttr(presetBtns[id], AP, b(id === ap));
    for (const k in sourceBtns) setAttr(sourceBtns[k], AP, b(state.f.source === k));
    const fbOn = state.f.mode === 'fb';
    setAttr(modeBtn, AP, b(fbOn));
    setAttr(modeBtn, 'data-mode', fbOn ? 'fb' : 'ff');
    EF_RANGE_KEYS.forEach((key) => {
      const v = String(M.round(state.f[key] * 100));
      if (rangeInputs[key] && rangeInputs[key].value !== v) rangeInputs[key].value = v;
      setText(rangeOuts[key], v);
    });
    setAttr(fbRow, 'data-disabled', b(!fbOn));
    if (fbInput) fbInput.disabled = !fbOn;
    setAttr(bypassBtn, AP, b(state.bypass));
    const anyOn = FX_ORDER.some((k) => state[k]) || !!maps.selfFall;
    if (toggleLed) toggleLed.classList.toggle('is-on', anyOn);
    setAttr(toggleBtn, 'data-any-on', anyOn ? '1' : '0');
    setAttr(toggleBtn, 'aria-expanded', b(state.open));
    setAttr(toggleBtn, AL, state.open ? 'FX RACK を閉じる' : 'FX RACK を開く');
    setText(caretEl, state.open ? '−' : '+');
    if (panelEl) panelEl.hidden = !state.open;
    if (jumpBtn) {
      jumpBtn.disabled = state.jumping;
      setAttr(jumpBtn, 'aria-busy', b(state.jumping));
    }
    setAttr(walkerEl, 'data-jumping', state.jumping ? '1' : '0');
    updateEfReadout();
  }

  function setOpen(open) {
    state.open = !!open;
    if (state.open) {
      readPalette();
      drawWalkerPlate();
      drawScope();
      updateEfReadout();
    } else hideBouncy();
    updateLoop();
    syncUi();
  }

  function makeFader(key, label, value, topExtra) {
    const out = el(SPN, { class: 'cb-fader-val', text: String(M.round(value * 100)) });
    const input = el('input', {
      class: 'cb-range', type: 'range', min: '0', max: '100', step: '1', 'data-cb-range': key,
      [AL]: label + ' エンベロープ', title: label + ' エンベロープ', value: String(M.round(value * 100)),
    });
    rangeInputs[key] = input;
    rangeOuts[key] = out;
    return el(DIV, { class: 'cb-fader', 'data-range-row': key },
      el(DIV, { class: 'cb-fader-top' }, el(SPN, { class: 'cb-fader-label', text: label }), topExtra, out), input);
  }

  function mountDock() {
    if (D.getElementById('crapbox-toy-dock')) return;
    toggleLed = sp('cb-dock-led', EA);
    efMiniFill = sp('cb-dock-ef-fill');
    clockEl = sp('cb-dock-clock', { text: '--:--', [AL]: '現在時刻' });
    caretEl = sp('cb-dock-caret', { text: '+', ...EA });
    toggleBtn = btn({
      class: 'cb-dock-toggle', 'aria-controls': 'crapbox-toy-panel', 'aria-expanded': FA,
      on: { click: () => setOpen(!state.open) },
    }, toggleLed, sp('cb-dock-title', { text: 'FX RACK' }), sp('cb-dock-ef', EA, efMiniFill), clockEl, caretEl);
    const themeBtn = btn({
      class: 'cb-tgl cb-fors', 'data-cb-switch': 'theme', [AP]: FA, [AL]: 'FORS 盤へ切替', title: 'FORS 盤（マスタード盤 ⇄ アルミ灰盤）',
      on: { click: () => setTheme(state.theme === 'fors' ? 'manila' : 'fors', true) },
    }, sp('cb-tgl-led', EA), 'FORS');
    controls.theme = { btn: themeBtn };
    bypassBtn = btn({
      class: 'cb-bypass', 'data-cb-bypass': '1', [AP]: FA, text: 'BYPASS',
      ...tx('BYPASS：全 FX・CV パッチ・FB を一括バイパス'),
      on: { click: () => setBypass(!state.bypass) },
    });
    const patch = el('section', { class: 'cb-patch', [AL]: 'PATCH' },
      dv('cb-row-head', null, sp('cb-row-title', { text: 'PATCH' }), sp('cb-row-sub', { text: 'BANK 01–04' })),
      dv('cb-banks', { role: 'group', [AL]: 'PATCH プリセット' },
        PRESETS.map((p) => {
          const b = btn({
            class: 'cb-bank', 'data-cb-preset': p.id, [AP]: FA, text: p.label, [AL]: p.label + ' パッチ',
            title: p.label + '：' + SOURCE_LABEL[p.source] + ' → ' + p.fx.map((k) => k.toUpperCase()).join(' + '),
            on: { click: () => applyPreset(p.id) },
          });
          presetBtns[p.id] = b;
          return b;
        })));
    scopeCanvas = el('canvas', {
      class: 'cb-scope-canvas', id: 'crapbox-ef-scope', width: 288, height: 38, role: 'img', [AL]: 'CV OUT の 1-bit オシロスコープ',
    });
    scopeEf = sp('cb-mod-out', { text: 'OUT 0.00' });
    const srcSeg = dv('cb-seg', { role: 'group', [AL]: 'SRC' },
      SOURCES.map(([key, label, title]) => {
        const b = btn({
          class: 'cb-seg-btn', text: label, 'data-cb-source': key, [AP]: FA, ...tx(title),
          on: { click: () => { state.f.source = key; saveEf(); syncUi(); } },
        });
        sourceBtns[key] = b;
        return b;
      }));
    modeBtn = btn({
      class: 'cb-mode-btn', text: 'FF/FB', 'data-cb-mode': '1', [AP]: FA,
      ...tx('FF / FB トグル：FB で OUT を FALL へ再帰'),
      on: { click: () => { state.f.mode = state.f.mode === 'fb' ? 'ff' : 'fb'; saveEf(); updateLoop(); syncUi(); } },
    });
    fbRow = dv('cb-fader', { 'data-range-row': 'fb' },
      dv('cb-fader-top', null,
        sp('cb-fader-label', { text: 'FB' }),
        modeBtn,
        rangeOuts.fb = sp('cb-fader-val', { text: String(M.round(state.f.fb * 100)) })),
      fbInput = el('input', {
        class: 'cb-range', type: 'range', min: '0', max: '100', step: '1', 'data-cb-range': 'fb',
        [AL]: 'FB フィードバック量', title: 'FB フィードバック量', value: String(M.round(state.f.fb * 100)),
      }));
    rangeInputs.fb = fbInput;
    const faders = dv('cb-faders', { role: 'group', [AL]: 'ENV' },
      makeFader('rise', 'RISE', state.f.rise), makeFader('fall', 'FALL', state.f.fall), fbRow);
    cvOutEl = sp('cb-cv-dest', { text: 'UNPATCHED', 'data-empty': '1' });
    selfBtn = btn({
      class: 'cb-self-btn', 'data-cb-self': '1', [AP]: FA,
      ...tx('SELF：OUT を自身の FALL へ再帰パッチ'),
      on: { click: () => setMap('selfFall', !state.f.maps.selfFall) },
    }, sp('cb-led', EA), el(SPN, { text: '◎ SELF' }));
    const mod = el('section', { class: 'cb-mod', [AL]: 'MOD // ENV FOLLOWER' },
      dv('cb-mod-head', null, sp('cb-mod-title', { text: 'MOD // ENV FOLLOWER' }), scopeEf),
      scopeCanvas,
      dv('cb-src-row', null, sp('cb-mini-label', { text: 'SRC' }), srcSeg),
      faders,
      dv('cb-cv-row', null,
        dv('cb-cv-out', null, sp('cb-cv-label', { text: 'CV OUT ──▶' }), cvOutEl),
        selfBtn));
    const chain = el('section', { class: 'cb-chain', [AL]: 'FX CHAIN' },
      dv('cb-chain-head', null, sp('cb-chain-title', { text: 'FX CHAIN' }), sp('cb-chain-path', { text: 'MIDI → AUDIO' })));
    PEDALS.forEach(([label, defs]) => {
      const group = dv('cb-chain-group', null,
        defs.map(([key, name, tag, hasCv]) => {
          const fill = sp('cb-pedal-meter-fill');
          const sw = btn({
            class: 'cb-pedal-sw', 'data-cb-switch': key, [AP]: FA,
            [AL]: name + ' / ' + tag + ' ペダル ON/OFF', title: name + ' / ' + tag,
            on: { click: () => { state.bypass = false; setFx(key, !state[key], true); } },
          },
            sp('cb-pedal-led', EA),
            sp('cb-pedal-name', { text: name }),
            sp('cb-pedal-tag', { text: tag }),
            sp('cb-pedal-meter', EA, fill));
          let cvSlot;
          if (hasCv) {
            cvBtns[key] = btn({
              class: 'cb-jack', 'data-cb-cv': key, [AP]: FA,
              [AL]: name + ' CV IN ジャック', title: 'CV IN ── ' + name + '（クリックでパッチ／解除）',
              on: { click: () => toggleCvJack(key) },
            }, sp('cb-jack-glyph', { text: '◎', ...EA }), sp('cb-jack-txt', { text: 'CV' }));
            cvSlot = cvBtns[key];
          } else cvSlot = sp('cb-tap', { text: '3-TAP', ...EA });
          const row = dv('cb-pedal', { 'data-cb-pedal': key }, sw, cvSlot);
          pedalMeters[key] = { row, fill };
          controls[key] = { btn: sw };
          return row;
        }));
      chain.appendChild(dv('cb-chain-sec', { text: label }));
      chain.appendChild(group);
    });
    messageEl = el('p', { class: 'cb-dock-msg', role: 'status', 'aria-live': 'polite', text: '', hidden: true });
    const skiff = dv('cb-skiff', null,
      ['tl', 'tr', 'bl', 'br'].map((pos) => sp('cb-screw cb-screw-' + pos, { text: '⊕', ...EA })),
      dv('cb-skiff-top', null, sp('cb-skiff-title', { text: 'FX SKIFF' }), themeBtn, bypassBtn),
      patch, mod, chain, messageEl);
    panelEl = dv('cb-dock-panel', { id: 'crapbox-toy-panel', hidden: true }, skiff);
    EF_RANGE_KEYS.forEach((key) => {
      const input = rangeInputs[key];
      input.addEventListener('input', () => {
        const v = Number(input.value);
        if (!Number.isFinite(v)) return;
        state.f[key] = clamp01(v / 100);
        setText(rangeOuts[key], String(M.round(state.f[key] * 100)));
        saveEf();
      });
      input.addEventListener('change', () => saveEf());
    });
    dock = dv(null, { id: 'crapbox-toy-dock', role: 'region', [AL]: 'FX RACK' }, toggleBtn, panelEl);
    dock.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && state.open) { setOpen(false); toggleBtn.focus(); }
    });
    D.body.appendChild(dock);
    scopeCtx = scopeCanvas.getContext('2d');
    scopeCtx.imageSmoothingEnabled = false;
    updateClock();
    if (!clockTimer) clockTimer = W.setInterval(updateClock, 1000);
  }

  function checkRoute() {
    const key = W.location.pathname + '|' + detectTitle();
    if (key === routeKey) return;
    routeKey = key;
    layoutVersion++;
    hideBouncy();
    initEchoRoute();
    refreshLineMeta();
    applyAllDom();
    injectCursorFix();
    syncWalkerPlacement();
    if (state.jumping) finishJumping();
    if (state.open) drawScope();
  }

  const OWN_UI = '#crapbox-toy-dock, #crapbox-concept-walker, #crapbox-echo-stack, #crapbox-bouncy-tip, #crapbox-core-cursor-fix, #crapbox-yore-svg, .scroll-bar-overlay';

  function startObserver() {
    if (observer || !D.body) return;
    observer = new MutationObserver((records) => {
      if (!records.some((rec) => { const n = rec.target.nodeType === 1 ? rec.target : rec.target.parentElement; return !n || !n.closest || !n.closest(OWN_UI); })) return;
      layoutVersion++;
      checkRoute();
      if (walkerEl && !walkerEl.isConnected) syncWalkerPlacement();
      else scheduleWalkerPlacement();
      if (state.kasure || state.foldback || state.ott || state.gate) scheduleApply();
    });
    observer.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function loadState() {
    state.theme = loadPref(STORE.theme) === 'fors' ? 'fors' : 'manila';
    ['yore', 'kasure', 'foldback', 'ott', 'bouncy', 'echo', 'gate'].forEach((k) => { state[k] = loadPref(STORE[k]) === 'on'; });
    const next = { source: 'carrier', rise: 0.55, fall: 0.5, mode: 'ff', fb: 0.35, maps: emptyMaps() };
    let saved = null;
    try { saved = JSON.parse(loadPref(STORE.ef) || 'null'); } catch {}
    if (saved && typeof saved === 'object') {
      if (['carrier', 'typing', 'postfx'].includes(saved.source)) next.source = saved.source;
      EF_RANGE_KEYS.forEach((k) => { if (typeof saved[k] === 'number' && Number.isFinite(saved[k])) next[k] = clamp01(saved[k]); });
      if (saved.mode === 'fb') next.mode = 'fb';
      if (saved.maps && typeof saved.maps === 'object') ALL_MAP_KEYS.forEach((k) => { next.maps[k] = !!saved.maps[k]; });
    }
    state.f = next;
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
    mountDock();
    mountWalker();
    D.addEventListener('keydown', handleKeydown, { passive: true, capture: true });
    W.addEventListener('scroll', handleScroll, { passive: true });
    D.addEventListener('mousemove', handleMouseMove, { passive: true });
    D.addEventListener('pointerdown', handlePointerDown, { passive: true });
    D.addEventListener('mouseover', handleBouncyOver, true);
    D.addEventListener('mouseout', handleBouncyOut, true);
    W.addEventListener('popstate', checkRoute);
    D.addEventListener('visibilitychange', () => { updateLoop(); updateWalkerLoop(); });
    let rt = 0;
    W.addEventListener('resize', () => {
      layoutVersion++;
      hideBouncy();
      W.clearTimeout(rt);
      rt = W.setTimeout(() => { syncWalkerPlacement(); resizeWalkerCanvas(); updateWalkerLoop(); placeEchoStack(); }, 80);
    });
    D.addEventListener('load', () => { layoutVersion++; }, true);
    if (D.fonts && D.fonts.addEventListener) D.fonts.addEventListener('loadingdone', () => { layoutVersion++; });
    const onMotionChange = () => { updateWalkerLoop(); if (state.open) drawScope(); };
    if (typeof reduceMotion.addEventListener === FN) reduceMotion.addEventListener('change', onMotionChange);
    else if (typeof reduceMotion.addListener === FN) reduceMotion.addListener(onMotionChange);
    startObserver();
    routeKey = W.location.pathname + '|' + detectTitle();
    initEchoRoute();
    refreshLineMeta();
    applyAllDom();
    syncUi();
    updateLoop();
    updateEfReadout();
  }

  W.__crapboxCoreToy = {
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
      return 'OUT ' + ef.v.toFixed(2) + ' → ' + (dests.length ? dests.join(' · ') : 'UNPATCHED');
    },
    getState: () => ({
      theme: state.theme, yore: state.yore, kasure: state.kasure, foldback: state.foldback, ott: state.ott,
      bouncy: state.bouncy, echo: state.echo, gate: state.gate, bypass: state.bypass, open: state.open,
      jumping: state.jumping, maps: Object.assign({}, state.f.maps),
    }),
    getEf: () => ({
      value: M.round(ef.v * 1000) / 1000, src: M.round(ef.s * 1000) / 1000, carrier: M.round(ef.c * 1000) / 1000,
      typing: M.round(ef.ty * 1000) / 1000, postfx: M.round(ef.px * 1000) / 1000,
      source: state.f.source, mode: state.f.mode, rise: state.f.rise, fall: state.f.fall, fb: state.f.fb,
      maps: Object.assign({}, state.f.maps), running: ef.run, raf: ef.r,
      effectiveRiseMs: ef.erms, effectiveFallMs: ef.efms,
      kasureAmt: ef.lka, yoreScale: ef.lys, foldThreshold: ef.lft, gateThreshold: ef.lgt,
      metrics: Object.assign({}, metrics), bouncyHoverCount, echoHist: echoHist.slice(),
    }),
    getLastJump: () => lastJump,
    getWalker: () => {
      const hasGeo = !!heroGeo;
      if (hasGeo) heroPointAt(heroMarker.s);
      const pt = hasGeo ? { x: heroPX, y: heroPY } : { x: 0, y: 0 };
      let rCount = 0, wCount = 0;
      for (let i = 0; i < heroRainPool.length; i++) if (heroRainPool[i].on) rCount++;
      for (let j = 0; j < heroWindPool.length; j++) if (heroWindPool[j].on) wCount++;
      return {
        mode: walkerEl ? walkerEl.getAttribute('data-mode') : '',
        context: walkerEl ? walkerEl.getAttribute('data-context') : '',
        dir: heroDirection, rev: heroFolds.length,
        progress: M.round(heroMarker.sf * 1000) / 1000,
        trailEnd: heroGeo ? M.round(((heroMarker.tb / heroGeo.length) % 1 + 1) % 1 * 1000) / 1000 : 0,
        pos: M.round(heroMarker.sf * 100), prints: heroFolds.length,
        running: !!walkerRaf, inView: walkerInView, preset: 'terrain',
        ef: M.round(heroEf() * 1000) / 1000, dirValue: M.round(heroDirValue * 1000) / 1000,
        folds: heroFolds.length,
        canvasWidth: walkerCanvas ? walkerCanvas.width : 0,
        canvasHeight: walkerCanvas ? walkerCanvas.height : 0,
        cssWidth: heroW, cssHeight: heroH, dpr: heroDPR,
        pathLength: heroGeo ? M.round(heroGeo.length * 10) / 10 : 0,
        pathClosed: heroGeo ? heroGeo.closed : false,
        contourLevel: heroGeo && heroGeo.level ? heroGeo.level : 0,
        trailLength: M.round((heroMarker.tb - heroMarker.ta) * 10) / 10,
        markerX: M.round(pt.x * 10) / 10, markerY: M.round(pt.y * 10) / 10,
        rainActive: rCount, windActive: wCount,
      };
    },
  };

  injectCursorFix();
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
