// Ice-block : le plateau (dessin, gestes, glissement animé, ligne du passage).
// Partagé par le jeu (index.js) et par le défi de Compète de zinzin. Il n'importe que js/core et les modules du jeu.
//
// createBoard(room, opts) → { el, render(s), slide(k, from, to), shake(k, d), drawPath(cells, ms), hidePath(), select(k), flash(k), fit(), destroy() }
//   opts.onIntent(k, d) : le joueur veut pousser le meuble mobile k dans la direction d (0 haut, 1 bas, 2 gauche, 3 droite)
//   opts.interactive    : gestes actifs (false pour un spectateur)
//   opts.haptics()      : vibrations autorisées ?
//   opts.onSelect(k)    : un meuble a été choisi (ou null)

import { h } from '../../js/core/dom.js?v=1.61.0';
import { TYPES, prepare, initialState } from './logic.js?v=1.61.0';
import { pieceSVG, personSVG } from './art.js?v=1.61.0';

const WALL = 0.2;   // épaisseur des murs, en cases
const LABEL = 0.5;  // place des mots ENTRÉE / SORTIE, en cases, du côté des portes
const DIR_NAMES = ['haut', 'bas', 'gauche', 'droite'];

export function svgNode(str, cls) {
  const doc = new DOMParser().parseFromString(str.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  const el = document.importNode(doc.documentElement, true);
  if (cls) el.setAttribute('class', cls);
  return el;
}

export function createBoard(room, opts = {}) {
  ensureBoardStyles();
  const P = prepare(room);
  const n = P.n;
  const margin = { t: 0, b: 0, l: 0, r: 0 };
  margin[room.in[0]] = LABEL; margin[room.out[0]] = LABEL;
  const W = n + 2 * WALL + margin.l + margin.r, H = n + 2 * WALL + margin.t + margin.b;
  let cell = 30;
  let selected = null;
  let state = initialState(P);

  // ---------------------------------------------------------------- éléments
  const floor = h('div.ib-floor');
  const frame = h('div.ib-frame', floor);
  const pathSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pathSvg.setAttribute('class', 'ib-path');
  pathSvg.setAttribute('aria-hidden', 'true');
  const pathLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  pathSvg.append(pathLine);

  const fixedEls = P.pieces.filter((p) => p.fixed).map((p) => h('div.ib-piece.ib-fixed', { 'aria-hidden': 'true' }, svgNode(pieceSVG(p.type, p.o, p.len, p.i))));
  const fixedList = P.pieces.filter((p) => p.fixed);
  const mobileEls = P.mobile.map((i, k) => {
    const p = P.pieces[i];
    const el = h('div.ib-piece.ib-mobile', { role: 'button', tabindex: opts.interactive ? '0' : '-1', 'data-k': k }, svgNode(pieceSVG(p.type, p.o, p.len, p.i)));
    el.dataset.k = k;
    return el;
  });
  const person = h('div.ib-person', { 'aria-label': 'Le personnage, devant l’entrée' }, svgNode(personSVG()));
  const doorIn = h('div.ib-door.ib-door-in', h('i'));
  const doorOut = h('div.ib-door.ib-door-out');
  const labIn = h('span.ib-door-label.ib-lab-' + room.in[0], 'Entrée');
  const labOut = h('span.ib-door-label.is-out.ib-lab-' + room.out[0], 'Sortie');
  const stage = h('div.ib-stage', { role: 'application', 'aria-label': `Salle de ${n} × ${n}` },
    frame, fixedEls, mobileEls, person, doorIn, doorOut, labIn, labOut, pathSvg);
  const el = h('div.ib-board', stage);

  // ---------------------------------------------------------------- géométrie
  const ox = () => (margin.l + WALL) * cell, oy = () => (margin.t + WALL) * cell;
  const cellXY = (r, c) => [ox() + c * cell, oy() + r * cell];
  function place(elm, r, c, len, o) {
    const [x, y] = cellXY(r, c);
    elm.style.width = (o === 'h' ? len : 1) * cell + 'px';
    elm.style.height = (o === 'v' ? len : 1) * cell + 'px';
    elm.style.transform = `translate(${x}px, ${y}px)`;
  }
  function anchorOf(k, s = state) { return [(s[k] / n) | 0, s[k] % n]; }
  // Point de la porte, au milieu du mur
  function doorPoint([side, k]) {
    const half = WALL * cell / 2;
    if (side === 't') return [ox() + (k + 0.5) * cell, oy() - half];
    if (side === 'b') return [ox() + (k + 0.5) * cell, oy() + n * cell + half];
    if (side === 'l') return [ox() - half, oy() + (k + 0.5) * cell];
    return [ox() + n * cell + half, oy() + (k + 0.5) * cell];
  }
  function placeDoor(elm, [side, k], lab) {
    const w = WALL * cell, along = cell * 0.92;
    const [cx, cy] = doorPoint([side, k]);
    const horiz = side === 't' || side === 'b';
    Object.assign(elm.style, { width: (horiz ? along : w + 2) + 'px', height: (horiz ? w + 2 : along) + 'px', transform: `translate(${cx - (horiz ? along : w + 2) / 2}px, ${cy - (horiz ? w + 2 : along) / 2}px)` });
    const off = (WALL / 2 + LABEL / 2) * cell;
    const [lx, ly] = side === 't' ? [cx, cy - off] : side === 'b' ? [cx, cy + off] : side === 'l' ? [cx - off, cy] : [cx + off, cy];
    lab.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -50%)`;
  }

  function layout() {
    stage.style.width = W * cell + 'px';
    stage.style.height = H * cell + 'px';
    stage.style.setProperty('--cell', cell + 'px');
    Object.assign(frame.style, { left: margin.l * cell + 'px', top: margin.t * cell + 'px', width: (n + 2 * WALL) * cell + 'px', height: (n + 2 * WALL) * cell + 'px', borderWidth: WALL * cell + 'px' });
    floor.style.backgroundSize = `${cell}px ${cell}px`;
    fixedList.forEach((p, j) => place(fixedEls[j], p.r, p.c, p.len, p.o));
    renderPieces();
    place(person, P.start[0], P.start[1], 1, 'h');
    placeDoor(doorIn, room.in, labIn);
    placeDoor(doorOut, room.out, labOut);
    pathSvg.setAttribute('viewBox', `0 0 ${W * cell} ${H * cell}`);
    pathSvg.style.width = W * cell + 'px';
    pathSvg.style.height = H * cell + 'px';
    if (lastPath) setPathPoints(lastPath);
  }
  function renderPieces() {
    P.mobile.forEach((i, k) => {
      const p = P.pieces[i];
      const [r, c] = anchorOf(k);
      place(mobileEls[k], r, c, p.len, p.o);
      mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r + 1}, colonne ${c + 1}`);
    });
  }

  /** Taille des cases : la plus grande qui fait tenir la salle dans la boîte parente. */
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
    const [x0, y0] = cellXY(r0, c0), [x1, y1] = cellXY(r1, c1);
    const dist = Math.abs(r1 - r0) + Math.abs(c1 - c0);
    const ms = Math.min(360, 90 + 50 * dist);
    const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0);
    const over = Math.min(4, cell * 0.12);
    place(mobileEls[k], r1, c1, p.len, p.o);
    mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r1 + 1}, colonne ${c1 + 1}`);
    return new Promise((resolve) => {
      const done = () => { buzz(12); resolve(); };
      if (!mobileEls[k].animate || matchMedia?.('(prefers-reduced-motion: reduce)').matches) { done(); return; }
      const a = mobileEls[k].animate([
        { transform: `translate(${x0}px, ${y0}px)` },
        { transform: `translate(${x1 + ux * over}px, ${y1 + uy * over}px)`, offset: 0.82, easing: 'ease-out' },
        { transform: `translate(${x1}px, ${y1}px)` },
      ], { duration: ms, easing: 'cubic-bezier(.45,0,.6,1)' });
      setTimeout(() => buzz(12), ms * 0.8);
      a.onfinish = () => resolve();
      a.oncancel = () => resolve();
    });
  }
  function buzz(ms) { try { if (opts.haptics?.() && navigator.vibrate) navigator.vibrate(ms); } catch { /* sans vibreur */ } }
  /** Meuble bloqué : une petite secousse dans la direction voulue. */
  function shake(k, d) {
    const e = mobileEls[k];
    if (!e.animate) return;
    const [r, c] = anchorOf(k), [x, y] = cellXY(r, c);
    const dx = [0, 0, -1, 1][d] * 3, dy = [-1, 1, 0, 0][d] * 3;
    e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${x + dx}px, ${y + dy}px)` }, { transform: `translate(${x}px, ${y}px)` }], { duration: 160 });
  }
  function flash(k) {
    mobileEls[k]?.classList.remove('is-flash'); void mobileEls[k]?.offsetWidth; mobileEls[k]?.classList.add('is-flash');
  }

  // ---------------------------------------------------------------- ligne du passage
  let lastPath = null;
  function setPathPoints(cells) {
    const pts = [doorPoint(room.in), ...cells.map(([r, c]) => cellXY(r, c).map((v) => v + cell / 2)), doorPoint(room.out)];
    pathLine.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
    pathLine.style.strokeWidth = Math.max(3, cell * 0.12) + 'px';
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

  // ---------------------------------------------------------------- choix du meuble et gestes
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
      if (Math.hypot(dx, dy) < min) { // simple toucher : choisir (ou lâcher) le meuble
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
    // Clavier : Tab pour choisir un meuble, flèches pour le pousser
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

/** Feuille de styles du plateau (aussi utilisée par le défi de Compète de zinzin). */
export function ensureBoardStyles() {
  const href = new URL('./styles.css' + new URL(import.meta.url).search, import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.append(h('link', { rel: 'stylesheet', href }));
}
