// Ice-block : le plateau (banquise en images, gestes, glissements animés, ligne du passage).
// Deux modes : « Passage » (des blocs à pousser pour ouvrir un chemin) et « Glissade » (un seul cube à faire sortir,
// des trous dans la glace). Partagé par le jeu (index.js) et par le défi de Compète de zinzin.
// Les images viennent de planches générées avec Gemini (dossier img/), posées par styles.css.
//
// createBoard(room, opts) → { el, kind, P | G, fit(), select(k), flash(k), shake(k, d), dirName(d), destroy(),
//   Passage : render(s), slide(k, from, to), drawPath(cells, ms), hidePath()
//   Glissade : renderCube(pos), moveCube(from, res) }
//   opts.onIntent(k, d) : le joueur veut pousser le bloc k (0 pour le cube) dans la direction d (0 haut, 1 bas, 2 gauche, 3 droite)
//   opts.interactive : gestes actifs ; opts.haptics() : vibrations autorisées ? ; opts.onSelect(k)

import { h } from '../../js/core/dom.js?v=1.63.0';
import { TYPES, prepare, initialState, prepareGlide } from './logic.js?v=1.63.0';

const DIR_NAMES = ['le haut', 'le bas', 'la gauche', 'la droite'];
const NS = 'http://www.w3.org/2000/svg';
const ROT_IN = { r: 0, l: 180, t: -90, b: 90 };   // l'image de la flèche d'entrée pointe vers la gauche
const ROT_OUT = { b: 0, t: 180, l: 90, r: -90 };  // l'image de la flèche de sortie pointe vers le bas
const ROCK1 = ['rock1a', 'rock1b', 'rock1c', 'rock1d'];
const HOLES = ['hole1', 'hole2', 'hole3', 'hole4'];
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Image (classe CSS) d'un bloc de glace ou d'un rocher. */
function spriteOf(type, len, o, i) {
  if (TYPES[type]?.fixed) {
    if (len === 1) return ROCK1[i % 4];
    return o === 'v' ? (i % 2 ? 'rock2v' : 'rock2v2') : (i % 2 ? 'rock2h' : 'rock2h2');
  }
  if (len === 1) return i % 2 ? 'ice1a' : 'ice1b';
  return `ice${len}${o}`;
}

export function createBoard(room, opts = {}) {
  ensureBoardStyles();
  const kind = room.kind === 'glide' ? 'glide' : 'passage';
  const P = kind === 'passage' ? prepare(room) : null;
  const G = kind === 'glide' ? prepareGlide(room) : null;
  const n = room.n, S = n + 2;
  let cell = 30, selected = null;
  let state = P ? initialState(P) : null;
  let cubePos = G ? G.start : null;

  // ---------------------------------------------------------------- éléments
  const doorTile = ([side, k]) => (side === 't' ? [0, k + 1] : side === 'b' ? [n + 1, k + 1] : side === 'l' ? [k + 1, 0] : [k + 1, n + 1]);
  const tiles = [];
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) {
    const top = r === 0, bot = r === S - 1, lef = c === 0, rig = c === S - 1;
    let cls = 'floor';
    if (top && lef) cls = 'corner-tl'; else if (top && rig) cls = 'corner-tr'; else if (bot && lef) cls = 'corner-bl'; else if (bot && rig) cls = 'corner-br';
    else if (top) cls = 'edge-t'; else if (bot) cls = 'edge-b'; else if (lef) cls = 'edge-l'; else if (rig) cls = 'edge-r';
    for (const d of [room.in, room.out]) {
      const [dr, dc] = doorTile(d);
      if (dr === r && dc === c) cls = d[0] === 'r' ? 'gap-r' : d[0] === 'l' ? 'gap-r is-mx' : d[0] === 'b' ? 'gap-b' : 'gap-b is-my';
    }
    tiles.push({ r, c, el: h('div.ib-tile.t-' + cls.split(' ').join('.')) });
  }
  const grid = h('div.ib-grid');
  grid.style.setProperty('--n', n);

  let fixedList = [], fixedEls = [], mobileEls = [], holeEls = [], cube = null;
  if (P) {
    fixedList = P.pieces.filter((p) => p.fixed);
    fixedEls = fixedList.map((p) => h('div.ib-piece.ib-rock.s-' + spriteOf(p.type, p.len, p.o, p.i), { 'aria-hidden': 'true' }));
    mobileEls = P.mobile.map((i, k) => {
      const p = P.pieces[i];
      const el = h('div.ib-piece.ib-mobile.ib-ice.s-' + spriteOf(p.type, p.len, p.o, p.i), { role: 'button', tabindex: opts.interactive ? '0' : '-1' });
      el.dataset.k = k;
      return el;
    });
  } else {
    fixedList = room.rocks.map(([r, c], i) => ({ r, c, len: 1, o: 'h', i }));
    fixedEls = fixedList.map((p) => h('div.ib-piece.ib-rock.s-' + ROCK1[p.i % 4], { 'aria-hidden': 'true' }));
    holeEls = room.holes.map((_, i) => h('div.ib-hole.s-' + HOLES[i % 4], { 'aria-hidden': 'true' }));
    cube = h('div.ib-piece.ib-cube', { role: 'img', 'aria-label': 'Le cube de glace' });
  }
  const arrowIn = h('div.ib-arrow.a-in', { role: 'img', 'aria-label': 'Entrée' });
  const arrowOut = h('div.ib-arrow.a-out', { role: 'img', 'aria-label': 'Sortie' });
  const pathSvg = document.createElementNS(NS, 'svg');
  pathSvg.setAttribute('class', 'ib-path');
  pathSvg.setAttribute('aria-hidden', 'true');
  const pathLine = document.createElementNS(NS, 'polyline');
  pathSvg.append(pathLine);
  const stage = h('div.ib-stage', {
    role: 'application', tabindex: G && opts.interactive ? '0' : '-1',
    'aria-label': G ? `Banquise de ${n} × ${n} : les flèches du clavier font glisser le cube` : `Banquise de ${n} × ${n}`,
  }, tiles.map((t) => t.el), grid, holeEls, fixedEls, mobileEls, cube, arrowIn, arrowOut, pathSvg);
  const el = h('div.ib-board', stage);

  // ---------------------------------------------------------------- géométrie (en cases ; la couronne de bord compte pour 1)
  const xy = (r, c) => [(c + 1) * cell, (r + 1) * cell];
  function place(elm, r, c, w, hh, pad = 0) {
    const [x, y] = xy(r, c);
    Object.assign(elm.style, { width: w * cell - 2 * pad + 'px', height: hh * cell - 2 * pad + 'px', transform: `translate(${x + pad}px, ${y + pad}px)` });
  }
  const anchorOf = (k, s = state) => [(s[k] / n) | 0, s[k] % n];
  const pieceSize = (p) => [p.o === 'h' ? p.len : 1, p.o === 'v' ? p.len : 1];
  /** Centre de la flèche, posée sur la case de bord dans la brèche. */
  function arrowCenter(door) {
    const [r, c] = doorTile(door);
    return [(c + 0.5) * cell, (r + 0.5) * cell];
  }
  function placeArrow(elm, door, rot) {
    const [cx, cy] = arrowCenter(door), s = cell * 0.78;
    Object.assign(elm.style, { width: s + 'px', height: s + 'px', transform: `translate(${cx - s / 2}px, ${cy - s / 2}px) rotate(${rot}deg)` });
  }
  const pad = () => Math.max(1, cell * 0.03);

  function layout() {
    const w = S * cell;
    stage.style.width = stage.style.height = w + 'px';
    stage.style.setProperty('--cell', cell + 'px');
    for (const t of tiles) Object.assign(t.el.style, { width: cell + 1 + 'px', height: cell + 1 + 'px', left: t.c * cell + 'px', top: t.r * cell + 'px' });
    Object.assign(grid.style, { left: cell + 'px', top: cell + 'px', width: n * cell + 'px', height: n * cell + 'px' });
    fixedList.forEach((p, j) => { const [ww, hh] = pieceSize(p); place(fixedEls[j], p.r, p.c, ww, hh, pad()); });
    room.holes?.forEach(([r, c], j) => {
      const [x, y] = xy(r, c), s = cell * 1.08;
      Object.assign(holeEls[j].style, { width: s + 'px', height: s + 'px', transform: `translate(${x - cell * 0.04}px, ${y - cell * 0.04}px)` });
    });
    if (P) renderPieces(); else renderCube(cubePos);
    placeArrow(arrowIn, room.in, ROT_IN[room.in[0]]);
    placeArrow(arrowOut, room.out, ROT_OUT[room.out[0]]);
    pathSvg.setAttribute('viewBox', `0 0 ${w} ${w}`);
    pathSvg.style.width = pathSvg.style.height = w + 'px';
    if (lastPath) setPathPoints(lastPath);
  }
  function renderPieces() {
    P.mobile.forEach((i, k) => {
      const p = P.pieces[i];
      const [r, c] = anchorOf(k), [ww, hh] = pieceSize(p);
      place(mobileEls[k], r, c, ww, hh, pad());
      mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r + 1}, colonne ${c + 1}`);
    });
  }
  function renderCube(pos) {
    cubePos = pos;
    const r = (pos / n) | 0, c = pos % n;
    place(cube, r, c, 1, 1, cell * 0.05);
    cube.style.opacity = '';
    cube.setAttribute('aria-label', `Le cube de glace, ligne ${r + 1}, colonne ${c + 1}`);
  }

  /** Taille des cases : la plus grande qui fait tenir la banquise dans la boîte parente. */
  function fit() {
    const box = el.parentElement || el;
    const w = box.clientWidth, hh = box.clientHeight;
    if (!w || !hh) return;
    cell = Math.max(12, Math.floor(Math.min(w, hh) / S));
    layout();
  }

  // ---------------------------------------------------------------- animations
  function buzz(ms) { try { if (opts.haptics?.() && navigator.vibrate) navigator.vibrate(ms); } catch { /* sans vibreur */ } }
  /** Glisse un élément d'une position (px) à une autre, avec un petit dépassement à l'arrivée. */
  function glideEl(elm, [x0, y0], [x1, y1], cells, { over = true } = {}) {
    const ms = Math.min(380, 90 + 50 * cells);
    elm.style.transform = `translate(${x1}px, ${y1}px)`;
    if (!elm.animate || reduced()) { buzz(12); return Promise.resolve(); }
    const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0), o = over ? Math.min(4, cell * 0.12) : 0;
    const a = elm.animate([
      { transform: `translate(${x0}px, ${y0}px)` },
      { transform: `translate(${x1 + ux * o}px, ${y1 + uy * o}px)`, offset: 0.82, easing: 'ease-out' },
      { transform: `translate(${x1}px, ${y1}px)` },
    ], { duration: ms, easing: 'cubic-bezier(.45,0,.6,1)' });
    setTimeout(() => buzz(12), ms * 0.8);
    return new Promise((res) => { a.onfinish = res; a.oncancel = res; });
  }
  function slide(k, from, to) {
    const p = P.pieces[P.mobile[k]];
    const [r0, c0] = anchorOf(k, from), [r1, c1] = anchorOf(k, to);
    state = to;
    const q = pad(), [ww, hh] = pieceSize(p);
    place(mobileEls[k], r1, c1, ww, hh, q);
    mobileEls[k].setAttribute('aria-label', `${TYPES[p.type].label}, ligne ${r1 + 1}, colonne ${c1 + 1}`);
    const [x0, y0] = xy(r0, c0), [x1, y1] = xy(r1, c1);
    return glideEl(mobileEls[k], [x0 + q, y0 + q], [x1 + q, y1 + q], Math.abs(r1 - r0) + Math.abs(c1 - c0));
  }

  /** Glissade : anime le cube depuis `from` selon le résultat de glide() (chute, sortie ou arrêt). */
  async function moveCube(from, res) {
    const q = cell * 0.05;
    const r0 = (from / n) | 0, c0 = from % n, r1 = (res.to / n) | 0, c1 = res.to % n;
    const [x0, y0] = xy(r0, c0);
    let [x1, y1] = xy(r1, c1);
    if (res.win) { // il continue tout droit et quitte la banquise par la brèche
      const dx = Math.sign(c1 - c0) || (G.outDir === 2 ? -1 : G.outDir === 3 ? 1 : 0);
      const dy = Math.sign(r1 - r0) || (G.outDir === 0 ? -1 : G.outDir === 1 ? 1 : 0);
      x1 += dx * cell * 1.6; y1 += dy * cell * 1.6;
    }
    await glideEl(cube, [x0 + q, y0 + q], [x1 + q, y1 + q], res.cells.length + (res.win ? 2 : 0), { over: !res.fall && !res.win });
    if (res.win) {
      if (cube.animate && !reduced()) await new Promise((ok) => { const a = cube.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); a.onfinish = ok; a.oncancel = ok; });
      cube.style.opacity = '0';
      return;
    }
    if (!res.fall) { cubePos = res.to; renderCube(res.to); return; }
    // chute : le cube coule dans le trou (images de la planche), puis revient à sa place
    const j = room.holes.findIndex(([r, c]) => r * n + c === res.to);
    const hole = holeEls[j], base = 's-' + HOLES[j % 4];
    cube.style.opacity = '0';
    try { if (opts.haptics?.() && navigator.vibrate) navigator.vibrate([20, 40, 60]); } catch { /* sans vibreur */ }
    const frames = reduced() ? ['s-sink2'] : ['s-sink1', 's-sink2', 's-sink3', 's-ripple'];
    for (const f of frames) { hole.classList.remove(base, 's-sink1', 's-sink2', 's-sink3', 's-ripple'); hole.classList.add(f); await wait(170); }
    hole.classList.remove('s-sink1', 's-sink2', 's-sink3', 's-ripple');
    hole.classList.add(base);
    renderCube(from);
    if (cube.animate && !reduced()) cube.animate([{ opacity: 0, transform: cube.style.transform + ' scale(.6)' }, { opacity: 1, transform: cube.style.transform }], { duration: 220 });
  }

  /** Bloc (ou cube) bloqué : une petite secousse dans la direction voulue. */
  function shake(k, d) {
    const e = G ? cube : mobileEls[k];
    if (!e?.animate) return;
    const base = e.style.transform;
    const dx = [0, 0, -1, 1][d] * 3, dy = [-1, 1, 0, 0][d] * 3;
    e.animate([{ transform: base }, { transform: `${base} translate(${dx}px, ${dy}px)` }, { transform: base }], { duration: 160 });
  }
  function flash(k) {
    const e = G ? cube : mobileEls[k];
    if (!e) return;
    e.classList.remove('is-flash'); void e.offsetWidth; e.classList.add('is-flash');
  }

  // ---------------------------------------------------------------- ligne du passage (mode Passage)
  let lastPath = null;
  function setPathPoints(cells) {
    const pts = [arrowCenter(room.in), ...cells.map(([r, c]) => xy(r, c).map((v) => v + cell / 2)), arrowCenter(room.out)];
    pathLine.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
    pathLine.style.strokeWidth = Math.max(3, cell * 0.16) + 'px';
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
    if (!pathLine.animate || !dur || reduced()) { pathLine.style.strokeDashoffset = '0'; return Promise.resolve(); }
    return new Promise((resolve) => {
      const a = pathLine.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => { pathLine.style.strokeDashoffset = '0'; resolve(); };
      a.oncancel = () => resolve();
    });
  }
  function hidePath() { lastPath = null; pathSvg.classList.remove('is-on'); pathLine.getAnimations?.().forEach((a) => a.cancel()); }

  // ---------------------------------------------------------------- choix du bloc et gestes
  function select(k) {
    if (G) return;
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
      if (Math.hypot(dx, dy) < Math.max(20, cell * 0.35)) { // simple toucher : choisir (ou lâcher) le bloc
        if (P) select(s0.k != null && selected !== s0.k ? s0.k : null);
        return;
      }
      const d = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 0 : 1);
      if (G) { opts.onIntent?.(0, d); return; } // Glissade : on glisse n'importe où, c'est toujours le cube qui part
      const k = s0.k ?? selected;
      if (s0.k != null) select(s0.k);
      opts.onIntent?.(k, d);
    };
    on(stage, 'pointerup', end);
    on(stage, 'pointercancel', end);
    on(stage, 'contextmenu', (e) => e.preventDefault());
    on(stage, 'keydown', (e) => {
      const d = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 }[e.key];
      if (d == null) return;
      if (G) { e.preventDefault(); opts.onIntent?.(0, d); return; }
      const pe = e.target.closest?.('.ib-mobile');
      if (!pe) return;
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
    el, kind, P, G,
    get cell() { return cell; },
    get selected() { return selected; },
    render(s) { state = s; renderPieces(); },
    renderCube, moveCube, slide, shake, flash, drawPath, hidePath, select, fit,
    dirName: (d) => DIR_NAMES[d],
    destroy() { offs.forEach((f) => f()); ro?.disconnect(); },
  };
}

// Images des planches (img/<nom>.webp) : les règles sont écrites ici pour que chaque URL porte ?v=<version>.
const SPRITES = [
  'floor', 'edge-t', 'edge-b', 'edge-l', 'edge-r', 'corner-tl', 'corner-tr', 'corner-bl', 'corner-br', 'gap-r', 'gap-b',
  'arrow-in', 'arrow-out', 'ice1a', 'ice1b', 'ice2h', 'ice2v', 'ice3h', 'ice3v',
  'rock1a', 'rock1b', 'rock1c', 'rock1d', 'rock2h', 'rock2h2', 'rock2v', 'rock2v2',
  'hole1', 'hole2', 'hole3', 'hole4', 'sink1', 'sink2', 'sink3', 'ripple', 'cube1',
];
const BUTTONS = ['annuler', 'recommencer', 'indice'];
let spritesSheet = null;

/** Feuilles de styles du plateau (aussi utilisées par le défi de Compète de zinzin), images et police Fredoka. */
export function ensureBoardStyles() {
  const v = new URL(import.meta.url).search;
  const href = new URL('./styles.css' + v, import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.append(h('link', { rel: 'stylesheet', href }));
  if (!spritesSheet) {
    const url = (name) => `url("${new URL(`./img/${name}.webp${v}`, import.meta.url).href}")`;
    const css = [
      ...SPRITES.map((s) => `.s-${s}, .t-${s} { background-image: ${url(s)}; }`),
      `.ib-cube, .ib-cube-art { background-image: ${url('ice1a')}; }`,
      `.ib-arrow.a-in { background-image: ${url('arrow-in')}; } .ib-arrow.a-out { background-image: ${url('arrow-out')}; }`,
      `.ib { background-image: ${url('sea')}; }`,
      ...BUTTONS.map((b) => `.ib-imgbtn.b-${b} { background-image: ${url('btn-' + b)}; }
.ib-imgbtn.b-${b}:active:not(:disabled) { background-image: ${url('btn-' + b + '-on')}; }
.ib-imgbtn.b-${b}:disabled { background-image: ${url('btn-' + b + '-off')}; }`),
    ].join('\n');
    // Feuille construite en JavaScript : la CSP (style-src 'self') refuse les balises <style>, pas le CSSOM.
    spritesSheet = new CSSStyleSheet();
    spritesSheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, spritesSheet];
  }
  const font = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap';
  if (!document.querySelector(`link[href="${font}"]`)) document.head.append(h('link', { rel: 'stylesheet', href: font }));
}
