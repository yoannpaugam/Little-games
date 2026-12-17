// Jeu « Ice-block » : deux modes de puzzle sur une banquise 9 × 9.
//   Passage  : pousser les blocs de glace pour ouvrir un chemin de la flèche d'entrée à la flèche de sortie ;
//   Glissade : faire sortir un cube unique, qui glisse jusqu'au premier rocher et tombe dans les trous.
// Contrat de module : export mount(container, ctx) → { update(path), destroy() }
//   ctx.path     : sous-chemin de l'URL ([] | ['reglages'])
//   ctx.navigate : (...path) => change l'URL du jeu
//   ctx.home     : () => retour à l'accueil

import { h, icon } from '../../js/core/dom.js?v=1.63.0';
import { createStore } from '../../js/core/storage.js?v=1.63.0';
import {
  MODES, TYPES, prepare, push, openPath, replay, solve, scoreOf, starsOf, initialState,
  decodeMoves, encodeMoves, stateKey, trajectory, glide, solveGlide, replayGlide,
  HINT_COST, EXTRA_COST, SCORE_MAX, SCORE_MIN,
} from './logic.js?v=1.63.0';
import { createBoard, ensureBoardStyles } from './board.js?v=1.63.0';

// Format 3 (1.63.0) : deux modes (Passage et Glissade) sur des banquises 9 × 9, nouveau catalogue.
// Les parties et les résultats des catalogues précédents ne correspondent plus : on les efface. Les réglages restent.
const store = createStore('ice-block', {
  version: 3,
  migrate(from, s) {
    s.keys().filter((k) => k.startsWith('game:') || k === 'best' || k === 'stats').forEach((k) => s.remove(k));
    const set = s.get('settings', null);
    if (set && !set.mode) s.set('settings', { mode: 'passage', haptics: set.haptics !== false });
  },
});
const V = new URL(import.meta.url).search;
const IMG = (name) => new URL(`./img/${name}.webp${V}`, import.meta.url).href;
const IMPASSE_LIMIT = 150000; // positions examinées après chaque poussée pour prouver une impasse (Passage)
const HINT_LIMIT = 300000;    // positions examinées pour un indice hors de la solution enregistrée (Passage)

let catalog = null;
async function loadRooms() {
  if (catalog) return catalog;
  const res = await fetch(new URL('./data/rooms.json' + V, import.meta.url));
  if (!res.ok) throw new Error('rooms.json : ' + res.status);
  catalog = await res.json();
  return catalog;
}

// ---------------------------------------------------------------- solveur du mode Passage dans un Web Worker
let worker = null, reqId = 0;
const pending = new Map();
function ask(room, moves, limit) {
  return new Promise((resolve) => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./worker.js' + V, import.meta.url), { type: 'module' });
        worker.onmessage = (e) => { const f = pending.get(e.data?.id); if (f) { pending.delete(e.data.id); f(e.data); } };
        worker.onerror = () => { pending.forEach((f) => f({ error: 'worker' })); pending.clear(); worker = null; };
      }
      const id = ++reqId;
      pending.set(id, resolve);
      worker.postMessage({ id, room, moves, limit });
    } catch {
      resolve(localSolve(room, moves, Math.min(limit, 60000))); // sans Web Worker : une recherche courte, sur place
    }
  });
}
function localSolve(room, moves, limit) {
  try {
    const P = prepare(room);
    const res = solve(P, replay(P, moves), { limit });
    return { moves: res.moves, aborted: !!res.aborted };
  } catch (e) { return { error: String(e) }; }
}

/** Bouton dessiné (planche Gemini) : l'image porte le texte, le bouton garde un nom lisible. */
const imgBtn = (name, label, onclick) => h('button.ib-imgbtn.b-' + name, { type: 'button', 'aria-label': label, title: label, onclick });

export function mount(container, ctx) {
  ensureStyles();
  container.classList.add('ib');

  // ---------------------------------------------------------------- état
  const settings = { mode: 'passage', haptics: true, ...store.get('settings', {}) };
  if (!MODES.some((m) => m.id === settings.mode)) settings.mode = 'passage';
  let stats = store.get('stats', {});     // { mode: { solved, points, three } }
  let best = store.get('best', {});       // { idBanquise: { pushes, hints, stars, score } }
  let cleanup = [];
  let board = null;
  let destroyed = false;
  let path = ctx.path || [];

  const mq = window.matchMedia ? window.matchMedia('(max-height: 520px) and (orientation: landscape) and (min-width: 600px)') : null;
  const saveSettings = () => store.set('settings', settings);
  const rooms = (mode) => catalog?.[mode] || [];

  // Partie d'un mode : { idx, moves, hints, done } ; moves = [[k, d]…] (Passage) ou [d…] (Glissade)
  function loadGame(mode) {
    const g = store.get('game:' + mode, null);
    const list = rooms(mode);
    if (g && Number.isInteger(g.idx) && g.idx >= 0 && g.idx < list.length) {
      const moves = mode === 'glissade' ? String(g.moves || '').split('.').filter(Boolean).map(Number) : decodeMoves(g.moves);
      return { idx: g.idx, moves, hints: g.hints || 0, done: !!g.done };
    }
    return { idx: 0, moves: [], hints: 0, done: false };
  }
  function persist(mode, g) {
    const moves = mode === 'glissade' ? g.moves.join('.') : encodeMoves(g.moves);
    store.set('game:' + mode, { idx: g.idx, moves, hints: g.hints, done: g.done });
  }

  function resetView() {
    cleanup.forEach((fn) => fn());
    cleanup = [];
    board?.destroy();
    board = null;
  }
  function listen(target, type, fn, o) { target.addEventListener(type, fn, o); cleanup.push(() => target.removeEventListener(type, fn, o)); }

  function topBar({ title, back, extra } = {}) {
    return h('header.ib-bar',
      h('button.ib-icon-btn', { type: 'button', title: 'Retour', 'aria-label': 'Retour', onclick: back || ctx.home }, icon('back')),
      h('h1.ib-title', title || h('img.ib-logo', { src: IMG('logo'), alt: 'Ice-block', width: 520, height: 114 })),
      h('div.ib-bar-right', extra || null,
        h('button.ib-icon-btn', { type: 'button', title: 'Réglages', 'aria-label': 'Réglages', onclick: () => ctx.navigate('reglages') }, icon('settings')))
    );
  }
  function decor() {
    return h('div.ib-decor', { 'aria-hidden': 'true' },
      h('img.d1', { src: IMG('floe1'), alt: '' }), h('img.d2', { src: IMG('floe2'), alt: '' }),
      h('img.d3', { src: IMG('chunk1'), alt: '' }), h('img.d4', { src: IMG('floe4'), alt: '' }), h('img.d5', { src: IMG('cube1'), alt: '' }));
  }

  // ---------------------------------------------------------------- vue : partie
  function renderPlay() {
    resetView();
    container.classList.add('is-play');
    container.classList.remove('is-done', 'is-impasse');
    const mode = settings.mode, glideMode = mode === 'glissade';
    const list = rooms(mode);
    const g = loadGame(mode);
    const room = list[g.idx];

    board = createBoard(room, { interactive: true, haptics: () => settings.haptics, onIntent: (k, d) => tryPush(k, d) });
    const P = board.P, G = board.G;
    let busy = false, impasse = false;

    // --- position courante
    let state = null, pos = null;
    let solMoves = [], traj = [];
    if (glideMode) {
      const r = replayGlide(G, g.moves);
      if (r.won && !g.done) g.done = true;
      pos = r.pos;
    } else {
      solMoves = decodeMoves(room.sol);
      traj = trajectory(P, solMoves);
      state = replay(P, g.moves);
      if (!state) { g.moves = []; g.done = false; state = initialState(P); }
    }

    // --- haut de l'écran
    let armT = null;
    const dice = h('button.ib-icon-btn', { type: 'button', title: 'Nouvelle banquise', 'aria-label': 'Nouvelle banquise', onclick: () => {
      if (g.moves.length && !g.done && !armT) {
        dice.classList.add('armed');
        say('Touche encore le dé pour changer de banquise.');
        armT = setTimeout(() => { armT = null; dice.classList.remove('armed'); say(''); }, 3000);
        return;
      }
      clearTimeout(armT); armT = null;
      const fresh = list.map((r, i) => i).filter((i) => i !== g.idx && !best[list[i].id]);
      const pool = fresh.length ? fresh : list.map((r, i) => i).filter((i) => i !== g.idx);
      goTo(pool[Math.floor(Math.random() * pool.length)]);
    } }, icon('dice'));
    cleanup.push(() => clearTimeout(armT));

    // Modes : en haut en portrait, dans la colonne de droite en paysage
    const modePicker = (cls) => h('div.ib-modes' + cls, { role: 'radiogroup', 'aria-label': 'Mode de jeu' },
      MODES.map((m) => h('button.ib-mode' + (m.id === mode ? '.on' : ''), {
        type: 'button', role: 'radio', 'aria-checked': String(m.id === mode),
        onclick: () => { if (m.id === settings.mode) return; settings.mode = m.id; saveSettings(); renderPlay(); },
      }, m.label)));
    const counter = h('span.ib-count', { 'aria-live': 'polite' });
    const info = h('div.ib-info', h('span.ib-room', `${room.name} · n° ${g.idx + 1}`), counter);
    const boardBox = h('div.ib-boardbox', board.el);
    const msg = h('p.ib-msg', { 'aria-live': 'polite' });
    const hintBadge = h('b.ib-badge');
    const undoBtn = imgBtn('annuler', 'Annuler', () => undo());
    const restartBtn = imgBtn('recommencer', 'Recommencer', () => restart());
    const hintBtn = imgBtn('indice', 'Indice', () => hint());
    hintBtn.append(hintBadge);
    const tools = h('div.ib-tools', undoBtn, restartBtn, hintBtn);
    const panel = h('div.ib-panel', { hidden: true });
    const side = h('div.ib-side', modePicker('.ib-modes-side'), info, msg, tools, panel);

    container.replaceChildren(
      decor(),
      topBar({ extra: dice }),
      h('section.ib-play', modePicker('.ib-modes-top'), h('div.ib-main', boardBox, side))
    );

    // --- affichage
    function say(text, kind = '') { msg.textContent = text; msg.className = 'ib-msg' + (kind ? ' is-' + kind : ''); }
    function sync() {
      counter.replaceChildren('Poussées ', h('b', String(g.moves.length)), ` / ${room.min}`);
      counter.classList.toggle('is-over', g.moves.length > room.min);
      hintBadge.textContent = g.hints ? String(g.hints) : '';
      undoBtn.disabled = !g.moves.length || g.done || busy;
      restartBtn.disabled = (!g.moves.length && !g.done) || busy;
      hintBtn.disabled = g.done || busy;
      tools.hidden = g.done;
      container.classList.toggle('is-done', g.done);
    }
    const onTraj = () => { const i = traj.indexOf(stateKey(state)); return i >= 0 && i < traj.length - 1 ? i : -1; };

    // --- poussées
    async function tryPush(k, d, fromHint = false) {
      if (g.done || busy) return;
      if (glideMode) return tryGlide(d, fromHint);
      if (k == null) { say('Touche d’abord un bloc de glace, puis fais-le glisser.'); return; }
      const t = push(P, state, k, d);
      if (!t) { board.shake(k, d); if (!fromHint) say('Ce bloc est bloqué de ce côté.'); return; }
      busy = true;
      const from = state;
      state = t;
      g.moves.push([k, d]);
      clearImpasse();
      if (!fromHint) say('');
      sync();
      await board.slide(k, from, t);
      busy = false;
      if (destroyed) return;
      const way = openPath(P, state);
      if (way) { win(way); return; }
      persist(mode, g);
      sync();
      checkImpasse();
    }
    async function tryGlide(d, fromHint) {
      const res = glide(G, pos, d);
      if (!res) { board.shake(0, d); if (!fromHint) say('Le cube est bloqué de ce côté.'); return; }
      busy = true;
      g.moves.push(d);
      clearImpasse();
      if (!fromHint) say('');
      sync();
      const from = pos;
      await board.moveCube(from, res);
      busy = false;
      if (destroyed) return;
      if (res.win) { win(null); return; }
      if (res.fall) say('Plouf ! Le cube est tombé dans un trou. Il revient là où il était (la poussée compte).', 'err');
      else pos = res.to;
      persist(mode, g);
      sync();
      if (!solveGlide(G, pos)) showImpasse();
    }
    function undo() {
      if (!g.moves.length || g.done || busy) return;
      g.moves.pop();
      if (glideMode) { pos = replayGlide(G, g.moves).pos; board.renderCube(pos); }
      else { state = replay(P, g.moves); board.render(state); }
      clearImpasse();
      say('');
      persist(mode, g);
      sync();
    }
    function restart() {
      if (busy) return;
      if (g.done) { g.hints = 0; g.done = false; panel.hidden = true; board.hidePath?.(); }
      g.moves = [];
      if (glideMode) { pos = G.start; board.renderCube(pos); }
      else { state = initialState(P); board.render(state); }
      clearImpasse();
      say('');
      persist(mode, g);
      sync();
    }
    function goTo(idx) {
      persist(mode, { idx, moves: [], hints: 0, done: false });
      renderPlay();
    }

    // --- impasse
    function showImpasse() {
      impasse = true;
      container.classList.remove('is-impasse'); void container.offsetWidth; container.classList.add('is-impasse');
      showPanel([
        h('h2.ib-panel-title', h('img', { src: IMG('title-impasse'), alt: 'Impasse', width: 420, height: 121 })),
        h('p.ib-panel-text', glideMode ? 'Le cube ne peut plus atteindre la sortie d’ici.' : 'Le passage ne peut plus s’ouvrir.'),
        h('div.ib-panel-row', imgBtn('annuler', 'Annuler', () => undo()), imgBtn('recommencer', 'Recommencer', () => restart())),
      ]);
    }
    function clearImpasse() { if (impasse) { impasse = false; panel.hidden = true; container.classList.remove('is-impasse'); } }
    async function checkImpasse() {
      if (onTraj() >= 0) return;
      const at = g.moves.length, key = stateKey(state);
      const res = await ask(room, g.moves, IMPASSE_LIMIT);
      if (destroyed || g.done || g.moves.length !== at || stateKey(state) !== key) return;
      if (res.moves === null) showImpasse();
    }

    // --- indice : le prochain coup optimal, joué tout seul
    async function hint() {
      if (g.done || busy) return;
      if (!store.get('hintConfirmed', false)) {
        showPanel([
          h('p.ib-panel-title.is-text', 'Prendre un indice ?'),
          h('p.ib-panel-text', `Le jeu joue pour toi le meilleur coup suivant. Chaque indice retire ${HINT_COST} points au score de la banquise.`),
          h('div.ib-panel-row',
            h('button.ib-btn', { type: 'button', onclick: () => { panel.hidden = true; } }, 'Annuler'),
            h('button.ib-btn.ib-btn-primary', { type: 'button', onclick: () => { store.set('hintConfirmed', true); panel.hidden = true; hint(); } }, 'Prendre l’indice')),
        ]);
        return;
      }
      if (impasse) { say('Impasse : annule une poussée ou recommence pour avoir un indice.', 'err'); return; }
      if (glideMode) {
        const sol = solveGlide(G, pos);
        if (!sol) { showImpasse(); return; }
        g.hints++;
        board.flash(0);
        say(`Indice : fais glisser le cube vers ${board.dirName(sol[0])}.`, 'hint');
        sync();
        await wait(420);
        if (!destroyed) await tryPush(0, sol[0], true);
        return;
      }
      busy = true; sync();
      let move = null;
      const i = onTraj();
      if (i >= 0) move = solMoves[i];
      else {
        say('Recherche du meilleur coup…');
        const res = await ask(room, g.moves, HINT_LIMIT);
        if (destroyed) return;
        if (res.moves?.length) move = res.moves[0];
        else if (res.moves === null) { busy = false; sync(); showImpasse(); return; }
        else {
          // trop de possibilités : retour à la dernière position qui suivait la solution connue
          let j = g.moves.length;
          while (j > 0 && !traj.includes(stateKey(replay(P, g.moves.slice(0, j))))) j--;
          g.moves = g.moves.slice(0, j);
          state = replay(P, g.moves);
          board.render(state);
          g.hints++;
          busy = false;
          persist(mode, g); sync();
          say('Indice : retour à la dernière position qui menait à la solution.', 'hint');
          return;
        }
      }
      g.hints++;
      busy = false;
      board.select(move[0]);
      board.flash(move[0]);
      say(`Indice : ${TYPES[P.pieces[P.mobile[move[0]]].type].label.toLowerCase()} vers ${board.dirName(move[1])}.`, 'hint');
      await wait(420);
      if (destroyed) return;
      await tryPush(move[0], move[1], true);
    }

    // --- victoire
    async function win(way) {
      g.done = true;
      busy = true;
      const pushes = g.moves.length;
      const score = scoreOf(pushes, room.min, g.hints), stars = starsOf(pushes, room.min, g.hints);
      const prev = best[room.id];
      const st = { solved: 0, points: 0, three: 0, ...(stats[mode] || {}) };
      if (!prev) { st.solved++; st.points += score; if (stars === 3) st.three++; }
      else if (score > prev.score) { st.points += score - prev.score; if (stars === 3 && prev.stars < 3) st.three++; }
      stats = { ...stats, [mode]: st };
      store.set('stats', stats);
      if (!prev || score > prev.score) { best = { ...best, [room.id]: { pushes, hints: g.hints, stars, score } }; store.set('best', best); }
      persist(mode, g);
      sync();
      say('');
      try { if (settings.haptics && navigator.vibrate) navigator.vibrate([30, 50, 30]); } catch { /* sans vibreur */ }
      if (way) await board.drawPath(way, 2000);
      busy = false;
      if (destroyed) return;
      showWin(pushes, score, stars, prev && score > prev.score);
      sync();
    }
    function showWin(pushes, score, stars, record) {
      const plural = (x, w) => `${x} ${w}${x > 1 ? 's' : ''}`;
      showPanel([
        h('h2.ib-panel-title', h('img', { src: IMG('title-win'), alt: 'Niveau réussi !', width: 640, height: 98 })),
        h('p.ib-stars', { role: 'img', 'aria-label': `${stars} étoile${stars > 1 ? 's' : ''} sur 3` }, [1, 2, 3].map((k) => h('span' + (k <= stars ? '.on' : ''), '★'))),
        h('p.ib-panel-text', `${plural(pushes, 'poussée')} pour un minimum de ${room.min}${g.hints ? ` · ${plural(g.hints, 'indice')}` : ''}`),
        h('p.ib-score', h('b', String(score)), ' points', record ? h('span.ib-record', ' · meilleur score !') : null),
        h('div.ib-panel-row',
          h('button.ib-btn', { type: 'button', onclick: () => restart() }, icon('replay'), h('span', 'Rejouer')),
          h('button.ib-btn.ib-btn-primary', { type: 'button', onclick: () => goTo((g.idx + 1) % list.length) }, h('span', 'Banquise suivante'), icon('next'))),
      ]);
      setTimeout(() => panel.querySelector('.ib-btn-primary')?.focus({ preventScroll: true }), 50);
    }
    function showPanel(children) { panel.replaceChildren(...children); panel.hidden = false; }

    // --- écran
    listen(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') persist(mode, g); });
    listen(window, 'keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } });
    if (mq) {
      const onMq = () => container.classList.toggle('is-landscape', mq.matches);
      onMq();
      if (mq.addEventListener) { mq.addEventListener('change', onMq); cleanup.push(() => mq.removeEventListener('change', onMq)); }
    }
    if (glideMode) board.renderCube(pos); else board.render(state);
    board.fit();
    requestAnimationFrame(() => board?.fit());
    sync();
    if (g.done) {
      if (!glideMode) { const way = openPath(P, state); if (way) board.drawPath(way, 0); }
      else board.moveCube(pos, { to: pos, cells: [], win: true, fall: false });
      showWin(g.moves.length, scoreOf(g.moves.length, room.min, g.hints), starsOf(g.moves.length, room.min, g.hints), false);
    } else if (!g.moves.length && g.idx === 0 && !stats[mode]?.solved) {
      say(glideMode
        ? 'Fais glisser le cube : il file jusqu’au premier rocher ou au bord. Attention aux trous !'
        : 'Fais glisser un bloc : il file sur la glace jusqu’au premier rocher, bloc ou bord.');
    }
  }

  // ---------------------------------------------------------------- vue : réglages
  function renderSettings() {
    resetView();
    container.classList.remove('is-play', 'is-done', 'is-landscape', 'is-impasse');
    let armed = false;
    const resetBtn = h('button.ib-btn.ib-btn-danger', { type: 'button', onclick: () => {
      if (!armed) { armed = true; resetBtn.textContent = 'Confirmer : tout effacer'; return; }
      stats = {}; best = {};
      ['stats', 'best', 'hintConfirmed', ...MODES.map((m) => 'game:' + m.id)].forEach((k) => store.remove(k));
      resetBtn.textContent = '✓ Statistiques effacées';
      resetBtn.disabled = true;
    } }, 'Effacer mes statistiques');
    const haptic = h('input', { type: 'checkbox', checked: settings.haptics, onchange: () => { settings.haptics = haptic.checked; saveSettings(); } });
    const sprite = (cls, w, label) => h('li.ib-legend-item', h('span.ib-legend-art.' + cls, { 'aria-hidden': 'true', style: `width: ${w * 30}px` }), h('span', label));
    container.replaceChildren(
      decor(),
      topBar({ title: h('img.ib-logo.is-settings', { src: IMG('title-reglages'), alt: 'Réglages', width: 420, height: 121 }), back: () => ctx.navigate() }),
      h('section.ib-settings',
        h('fieldset', h('legend', 'Passage'),
          h('p.ib-hint', 'Ouvre un passage de cases libres entre la flèche blanche (l’entrée) et la flèche orange (la sortie). Fais glisser un bloc de glace : il file en ligne droite jusqu’à heurter un autre bloc, un rocher ou le bord, sans pouvoir s’arrêter avant. Les cases devant les flèches doivent être libres.')),
        h('fieldset', h('legend', 'Glissade'),
          h('p.ib-hint', 'Un seul cube, qui part de la flèche blanche. Fais-le glisser n’importe où sur la banquise : il file jusqu’au premier rocher ou au bord. S’il passe sur un trou, il tombe et revient à sa place (la poussée compte). Pour gagner, fais-le sortir par la brèche de la flèche orange.')),
        h('fieldset', h('legend', 'Éléments'),
          h('ul.ib-legend', sprite('s-ice1a', 1, 'Glaçon'), sprite('s-ice2h', 2, 'Bloc de glace'), sprite('s-ice3h', 3, 'Grand bloc'),
            sprite('s-rock1a', 1, 'Rocher (fixe)'), sprite('s-rock2h', 2, 'Grand rocher'), sprite('s-hole1', 1, 'Trou (Glissade)'), sprite('ib-cube-art', 1, 'Cube (Glissade)'))),
        h('fieldset', h('legend', 'Score'),
          h('p.ib-hint', `Chaque banquise a un minimum de poussées, calculé par un solveur. Score : ${SCORE_MAX} points, moins ${EXTRA_COST} par poussée au-delà du minimum et ${HINT_COST} par indice, jamais moins de ${SCORE_MIN}.`),
          h('p.ib-hint', '★★★ au minimum sans indice · ★★ jusqu’au minimum + 3 (ou au minimum avec des indices) · ★ au-delà. Annuler ne coûte rien : seule la solution finale compte.')),
        h('fieldset', h('legend', 'Vibrations'),
          h('label.ib-check', haptic, h('span', 'Vibrer légèrement quand un bloc s’arrête'))),
        h('fieldset', h('legend', 'Statistiques'),
          MODES.map((m) => {
            const s = stats[m.id];
            return h('p.ib-hint', h('b', `${m.label} : `),
              s?.solved ? `${s.solved} banquise${s.solved > 1 ? 's' : ''} réussie${s.solved > 1 ? 's' : ''} sur ${rooms(m.id).length}, score moyen ${Math.round(s.points / s.solved)}, ${s.three} à 3 étoiles` : 'aucune banquise réussie');
          }),
          resetBtn),
        h('button.ib-btn.ib-btn-primary.ib-wide', { type: 'button', onclick: () => ctx.navigate() }, 'Retour au jeu'),
        h('p.ib-version', `Little Games · version ${ctx.version || '?'} · images générées avec Gemini`)
      )
    );
  }

  // ---------------------------------------------------------------- routage interne
  function render() {
    if (destroyed) return;
    const [view] = path || [];
    if (view === 'reglages') renderSettings();
    else renderPlay();
    window.scrollTo(0, 0);
  }
  function update(p) {
    path = p || [];
    if (catalog) render();
  }
  container.replaceChildren(topBar(), h('p.ib-loading', 'Chargement des banquises…'));
  loadRooms().then(render, (e) => {
    console.error(e);
    if (destroyed) return;
    container.replaceChildren(topBar(), h('p.ib-loading', 'Impossible de charger les banquises. ',
      h('button.ib-btn', { type: 'button', onclick: () => { catalog = null; loadRooms().then(render); } }, 'Réessayer')));
  });

  return {
    update,
    destroy() {
      destroyed = true;
      resetView();
      container.classList.remove('ib', 'is-play', 'is-done', 'is-landscape', 'is-impasse');
    },
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Styles, images des planches et police (partagés avec le plateau)
const ensureStyles = ensureBoardStyles;
