// Ice-block : le plateau (banquise, gestes, glissement animé, ligne du passage).
// Partagé par le jeu (index.js) et par le défi de Compète de zinzin. Il n'importe que js/core et les modules du jeu.
//
// createBoard(room, opts) → { el, P, render(s), slide(k, from, to), shake(k, d), drawPath(cells, ms), hidePath(), select(k), flash(k), fit(), destroy() }
//   opts.onIntent(k, d) : le joueur veut pousser le bloc mobile k dans la direction d (0 haut, 1 bas, 2 gauche, 3 droite)
//   opts.interactive    : gestes actifs (false pour un spectateur)
//   opts.haptics()      : vibrations autorisées ?
//   opts.onSelect(k)    : un bloc a été choisi (ou null)

import { h } from '../../js/core/dom.js?v=1.62.0';
import { TYPES, prepare, initialState } from './logic.js?v=1.62.0';
import { floeOutline, pointsAttr, cracks, arrowSVG } from './art.js?v=1.62.0';

const RIM = 0.55;   // bord de la banquise autour de la grille, en cases
const SEA = 0.25;   // eau visible autour de la banquise
const ARROW = 0.9;  // place des flèches, du côté de l'entrée et de la sortie
const DIR_NAMES = ['le haut', 'le bas', 'la gauche', 'la droite'];
const NS = 'http://www.w3.org/2000/svg';
const ROT_IN = { r: 180, l: 0, t: 90, b: -90 };   // la flèche d'entrée pointe vers la banquise
const ROT_OUT = { r: 0, l: 180, t: -90, b: 90 };  // la flèche de sortie pointe vers le large

export function svgNode(str, cls) {
  const doc = new DOMParser().parseFromString(str.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  const el = document.importNode(doc.documentElement, true);
  if (cls) el.setAttribute('class', cls);
  return el;
}
const svgEl = (tag, attrs = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};
const hash = (str) => { let x = 7; for (const ch of String(str)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };

export function createBoard(room, opts = {}) {
  ensureBoardStyles();
  const P = prepare(room);
  const n = P.n;
  const seed = hash(room.id || JSON.stringify(room.p));
  const m = { t: RIM + SEA, b: RIM + SEA, l: RIM + SEA, r: RIM + SEA };
  m[room.in[0]] += ARROW; m[room.out[0]] += ARROW;
  const W = n + m.l + m.r, H = n + m.t + m.b;
  let cell = 30;
  let selected = null;
  let state = initialState(P);

  // ---------------------------------------------------------------- éléments
  const back = svgEl('svg', { class: 'ib-back', 'aria-hidden': 'true' });
  const shade = svgEl('polygon', { class: 'ib-floe-shade' });
  const floe = svgEl('polygon', { class: 'ib-floe' });
  back.append(shade, floe);
  const floor = h('div.ib-floor');
  const crackSvg = svgEl('svg', { class: 'ib-cracks', 'aria-hidden': 'true', viewBox: '0 0 100 100', preserveAspectRatio: 'none' });
  crackSvg.append(svgEl('path', { d: cracks(100, seed) }));
  const gapIn = h('div.ib-gap'), gapOut = h('div.ib-gap');
  const fixedList = P.pieces.filter((p) => p.fixed);
  const fixedEls = fixedList.map((p) => h('div.ib-piece.ib-rock' + (p.len > 1 ? '.is-long' : ''), { 'aria-hidden': 'true' }));
  const mobileEls = P.mobile.map((i, k) => {
    const el = h('div.ib-piece.ib-mobile.ib-ice', { role: 'button', tabindex: opts.interactive ? '0' : '-1' });
    el.dataset.k = k;
    return el;
  });
  const arrowIn = h('div.ib-arrow', { role: 'img', 'aria-label': 'Entrée' }, svgNode(arrowSVG('in')));
  const arrowOut = h('div.ib-arrow.is-out', { role: 'img', 'aria-label': 'Sortie' }, svgNode(arrowSVG('out')));
  const pathSvg = svgEl('svg', { class: 'ib-path', 'aria-hidden': 'true' });
  const pathLine = svgEl('polyline');
  pathSvg.append(pathLine);
  const stage = h('div.ib-stage', { role: 'application', 'aria-label': `Banquise de ${n} × ${n}` },
    back, floor, crackSvg, gapIn, gapOut, fixedEls, mobileEls, arrowIn, arrowOut, pathSvg);
  const el = h('div.ib-board', stage);

  // ---------------------------------------------------------------- géométrie
  const ox = () => m.l * cell, oy = () => m.t * cell;
  const cellXY = (r, c) => [ox() + c * cell, oy() + r * cell];
  function place(elm, r, c, len, o, pad = 0) {
    const [x, y] = cellXY(r, c);
    elm.style.width = (o === 'h' ? len : 1) * cell - 2 * pad + 'px';
    elm.style.height = (o === 'v' ? len : 1) * cell - 2 * pad + 'px';
    elm.style.transform = `translate(${x + pad}px, ${y + pad}px)`;
  }
  const anchorOf = (k, s = state) => [(s[k] / n) | 0, s[k] % n];
  /** Centre de la flèche d'entrée ou de sortie, dans l'eau, en face de sa case. */
  function arrowPoint([side, k]) {
    const off = (RIM + ARROW * 0.5) * cell;
    if (side === 't') return [ox() + (k + 0.5) * cell, oy() - off];
    if (side === 'b') return [ox() + (k + 0.5) * cell, oy() + n * cell + off];
    if (side === 'l') return [ox() - off, oy() + (k + 0.5) * cell];
    return [ox() + n * cell + off, oy() + (k + 0.5) * cell];
  }
  /** Brèche dans le bord de la banquise, devant une flèche. */
  function placeGap(elm, [side, k]) {
    const rim = RIM * cell + 3, w = cell - 4;
    let x, y, gw, gh;
    if (side === 't') { x = ox() + k * cell + 2; y = oy() - rim; gw = w; gh = rim; }
    else if (side === 'b') { x = ox() + k * cell + 2; y = oy() + n * cell; gw = w; gh = rim; }
    else if (side === 'l') { x = ox() - rim; y = oy() + k * cell + 2; gw = rim; gh = w; }
    else { x = ox() + n * cell; y = oy() + k * cell + 2; gw = rim; gh = w; }
    Object.assign(elm.style, { width: gw + 'px', height: gh + 'px', transform: `translate(${x}px, ${y}px)` });
  }
  function placeArrow(elm, door, rot) {
    const [cx, cy] = arrowPoint(door), s = cell * 0.8;
    Object.assign(elm.style, { width: s + 'px', height: s + 'px', transform: `translate(${cx - s / 2}px, ${cy - s / 2}px) rotate(${rot}deg)` });
  }

  function layout() {
    const w = W * cell, hh = H * cell;
    stage.style.width = w + 'px';
    stage.style.height = hh + 'px';
    stage.style.setProperty('--cell', cell + 'px');
    back.setAttribute('viewBox', `0 0 ${w} ${hh}`);
    back.setAttribute('width', w); back.setAttribute('height', hh);
    const rim = RIM * cell;
    const pts = floeOutline(ox() - rim, oy() - rim, ox() + n * cell + rim, oy() + n * cell + rim, Math.max(2, cell * 0.13), seed);
    floe.setAttribute('points', pointsAttr(pts));
    shade.setAttribute('points', pointsAttr(pts, Math.max(4, cell * 0.28)));
    Object.assign(floor.style, { width: n * cell + 'px', height: n * cell + 'px', transform: `translate(${ox()}px, ${oy()}px)`, backgroundSize: `${cell}px ${cell}px` });
    Object.assign(crackSvg.style, { width: n * cell + 'px', height: n * cell + 'px', transform: `translate(${ox()}px, ${oy()}px)` });
    placeGap(gapIn, room.in);
    placeGap(gapOut, room.out);
    fixedList.forEach((p, j) => place(fixedEls[j], p.r, p.c, p.len, p.o, Math.max(1, cell * 0.04)));
    renderPieces();
    placeArrow(arrowIn, room.in, ROT_IN[room.in[0]]);
    placeArrow(arrowOut, room.out, ROT_OUT[room.out[0]]);
    pathSvg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
    pathSvg.style.width = w + 'px';
    pathSvg.style.height = hh + 'px';
    if (lastPath) setPathPoints(lastPath);
  }
  const pad = () => Math.max(1.5, cell * 0.06);
  function renderPieces() {
    P.mobile.forEach((i, k) => {
      const p = P.pieces[i];
      const [r, c] = anchorOf(k);
      place(mobileEls[k], r, c, p.len, p.o, pad());
      mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r + 1}, colonne ${c + 1}`);
    });
  }

  /** Taille des cases : la plus grande qui fait tenir la banquise dans la boîte parente. */
  function fit() {
    const box = el.parentElement || el;
    const w = box.clientWidth, hh = box.clientHeight;
    if (!w || !hh) return;
    cell = Math.max(14, Math.floor(Math.min(w / W, hh / H)));
    layout();
  }

  // ---------------------------------------------------------------- animations
  function slide(k, from, to) {
    const p = P.pieces[P.mobile[k]];
    const [r0, c0] = anchorOf(k, from), [r1, c1] = anchorOf(k, to);
    state = to;
    const q = pad();
    const [x0, y0] = cellXY(r0, c0), [x1, y1] = cellXY(r1, c1);
    const dist = Math.abs(r1 - r0) + Math.abs(c1 - c0);
    const ms = Math.min(360, 90 + 50 * dist);
    const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0);
    const over = Math.min(4, cell * 0.12);
    place(mobileEls[k], r1, c1, p.len, p.o, q);
    mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r1 + 1}, colonne ${c1 + 1}`);
    return new Promise((resolve) => {
      if (!mobileEls[k].animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { buzz(12); resolve(); return; }
      const a = mobileEls[k].animate([
        { transform: `translate(${x0 + q}px, ${y0 + q}px)` },
        { transform: `translate(${x1 + q + ux * over}px, ${y1 + q + uy * over}px)`, offset: 0.82, easing: 'ease-out' },
        { transform: `translate(${x1 + q}px, ${y1 + q}px)` },
      ], { duration: ms, easing: 'cubic-bezier(.45,0,.6,1)' });
      setTimeout(() => buzz(12), ms * 0.8);
      a.onfinish = () => resolve();
      a.oncancel = () => resolve();
    });
  }
  function buzz(ms) { try { if (opts.haptics?.() && navigator.vibrate) navigator.vibrate(ms); } catch { /* sans vibreur */ } }
  /** Bloc bloqué : une petite secousse dans la direction voulue. */
  function shake(k, d) {
    const e = mobileEls[k];
    if (!e.animate) return;
    const [r, c] = anchorOf(k), [x, y] = cellXY(r, c), q = pad();
    const dx = [0, 0, -1, 1][d] * 3, dy = [-1, 1, 0, 0][d] * 3;
    e.animate([{ transform: `translate(${x + q}px, ${y + q}px)` }, { transform: `translate(${x + q + dx}px, ${y + q + dy}px)` }, { transform: `translate(${x + q}px, ${y + q}px)` }], { duration: 160 });
  }
  function flash(k) {
    const e = mobileEls[k];
    if (!e) return;
    e.classList.remove('is-flash'); void e.offsetWidth; e.classList.add('is-flash');
  }

  // ---------------------------------------------------------------- ligne du passage
  let lastPath = null;
  function setPathPoints(cells) {
    const pts = [arrowPoint(room.in), ...cells.map(([r, c]) => cellXY(r, c).map((v) => v + cell / 2)), arrowPoint(room.out)];
    pathLine.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
    pathLine.style.strokeWidth = Math.max(3, cell * 0.15) + 'px';
    return pts;
  }
  /** Trace la ligne de l'entrée à la sortie en suivant le chemin, en `ms` millisecondes au plus. */
  function drawPath(cells, ms = 2000) {
    lastPath = cells;
    const pts = setPathPoints(cells);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    pathSvg.classList.add('is-on');
    const dur = Math.min(ms, 120 + cells.length * 80);
    pathLine.style.strokeDasharray = `${len} ${len}`;
    if (!pathLine.animate || !dur) { pathLine.style.strokeDashoffset = '0'; return Promise.resolve(); }
    return new Promise((resolve) => {
      const a = pathLine.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => { pathLine.style.strokeDashoffset = '0'; resolve(); };
      a.oncancel = () => resolve();
    });
  }
  function hidePath() { lastPath = null; pathSvg.classList.remove('is-on'); pathLine.getAnimations?.().forEach((a) => a.cancel()); }

  // ---------------------------------------------------------------- choix du bloc et gestes
  function select(k) {
    selected = k;
    mobileEls.forEach((e, j) => e.classList.toggle('is-sel', j === k));
    opts.onSelect?.(k);
  }
  const offs = [];
  const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };
  let start = null;
  if (opts.interactive) {
    on(stage, 'pointerdown', (e) => {
      if (start) return;
      const pe = e.target.closest?.('.ib-mobile');
      start = { id: e.pointerId, x: e.clientX, y: e.clientY, k: pe ? Number(pe.dataset.k) : null };
      try { stage.setPointerCapture(e.pointerId); } catch { /* ancien navigateur */ }
      if (e.pointerType !== 'mouse') e.preventDefault();
    });
    const end = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const s0 = start; start = null;
      if (e.type === 'pointercancel') return;
      const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
      const min = Math.max(20, cell * 0.35);
      if (Math.hypot(dx, dy) < min) { // simple toucher : choisir (ou lâcher) le bloc
        if (s0.k != null) select(selected === s0.k ? null : s0.k);
        else select(null);
        return;
      }
      const d = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 0 : 1);
      const k = s0.k ?? selected;
      if (s0.k != null) select(s0.k);
      opts.onIntent?.(k, d);
    };
    on(stage, 'pointerup', end);
    on(stage, 'pointercancel', end);
    on(stage, 'contextmenu', (e) => e.preventDefault());
    // Clavier : Tab pour choisir un bloc, flèches pour le pousser
    on(stage, 'keydown', (e) => {
      const pe = e.target.closest?.('.ib-mobile');
      const d = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 }[e.key];
      if (!pe || d == null) return;
      e.preventDefault();
      select(Number(pe.dataset.k));
      opts.onIntent?.(Number(pe.dataset.k), d);
    });
    on(stage, 'focusin', (e) => { const pe = e.target.closest?.('.ib-mobile'); if (pe) select(Number(pe.dataset.k)); });
  }
  let ro = null;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => fit());
    queueMicrotask(() => { if (el.parentElement) ro.observe(el.parentElement); });
  } else on(window, 'resize', fit);

  return {
    el, P,
    get cell() { return cell; },
    get selected() { return selected; },
    render(s) { state = s; renderPieces(); },
    slide, shake, flash, drawPath, hidePath, select, fit,
    dirName: (d) => DIR_NAMES[d],
    destroy() { offs.forEach((f) => f()); ro?.disconnect(); },
  };
}

/** Feuilles de styles du plateau (aussi utilisées par le défi de Compète de zinzin), et la police Fredoka. */
export function ensureBoardStyles() {
  const href = new URL('./styles.css' + new URL(import.meta.url).search, import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.append(h('link', { rel: 'stylesheet', href }));
  const font = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap';
  if (!document.querySelector(`link[href="${font}"]`)) document.head.append(h('link', { rel: 'stylesheet', href: font }));
}
