// Jeu « Ice-block » : pousser des blocs de glace qui glissent sur la banquise pour ouvrir un passage de l'entrée à la sortie.
// Contrat de module : export mount(container, ctx) → { update(path), destroy() }
//   ctx.path     : sous-chemin de l'URL ([] | ['reglages'])
//   ctx.navigate : (...path) => change l'URL du jeu
//   ctx.home     : () => retour à l'accueil

import { h, icon } from '../../js/core/dom.js?v=1.62.0';
import { createStore } from '../../js/core/storage.js?v=1.62.0';
import {
  LEVELS, TYPES, prepare, push, openPath, replay, solve, scoreOf, starsOf, initialState,
  decodeMoves, encodeMoves, stateKey, trajectory, HINT_COST, EXTRA_COST, SCORE_MAX, SCORE_MIN,
} from './logic.js?v=1.62.0';
import { createBoard } from './board.js?v=1.62.0';

// Format 2 (1.62.0) : nouvelles banquises (blocs de glace et rochers, flèches d'entrée et de sortie).
// Les parties et les résultats de l'ancien catalogue (salles de bureau) ne correspondent plus : on les efface.
const store = createStore('ice-block', {
  version: 2,
  migrate(from, s) {
    if (from < 2) s.keys().filter((k) => k.startsWith('game:') || k === 'best' || k === 'stats').forEach((k) => s.remove(k));
  },
});
const V = new URL(import.meta.url).search;
const IMPASSE_LIMIT = 150000; // positions examinées après chaque poussée pour prouver une impasse
const HINT_LIMIT = 300000;    // positions examinées pour un indice hors de la solution enregistrée

let catalog = null;
async function loadRooms() {
  if (catalog) return catalog;
  const res = await fetch(new URL('./data/rooms.json' + V, import.meta.url));
  if (!res.ok) throw new Error('rooms.json : ' + res.status);
  catalog = await res.json();
  return catalog;
}

// ---------------------------------------------------------------- solveur dans un Web Worker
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
      // Sans Web Worker : une recherche courte, sur place
      resolve(localSolve(room, moves, Math.min(limit, 60000)));
    }
  });
}
function localSolve(room, moves, limit) {
  try {
    const P = prepare(room);
    const s = replay(P, moves);
    const res = solve(P, s, { limit });
    return { moves: res.moves, aborted: !!res.aborted };
  } catch (e) { return { error: String(e) }; }
}

export function mount(container, ctx) {
  ensureStyles();
  container.classList.add('ib');

  // ---------------------------------------------------------------- état
  const settings = { level: 8, haptics: true, ...store.get('settings', {}) };
  if (!LEVELS.some((l) => l.id === settings.level)) settings.level = 8;
  let stats = store.get('stats', {});     // { niveau: { solved, points, three } }
  let best = store.get('best', {});       // { idBanquise: { pushes, hints, stars, score } }
  let cleanup = [];
  let board = null;
  let destroyed = false;
  let path = ctx.path || [];

  const mq = window.matchMedia ? window.matchMedia('(max-height: 520px) and (orientation: landscape) and (min-width: 600px)') : null;
  const saveSettings = () => store.set('settings', settings);
  const rooms = (lv) => catalog?.[lv] || [];

  // Partie d'un niveau : { idx, moves: [[k, d]…], hints, done }
  function loadGame(lv) {
    const g = store.get('game:' + lv, null);
    const list = rooms(lv);
    if (g && Number.isInteger(g.idx) && g.idx >= 0 && g.idx < list.length) {
      return { idx: g.idx, moves: decodeMoves(g.moves), hints: g.hints || 0, done: !!g.done };
    }
    return { idx: 0, moves: [], hints: 0, done: false };
  }
  function persist(lv, g) {
    store.set('game:' + lv, { idx: g.idx, moves: encodeMoves(g.moves), hints: g.hints, done: g.done });
  }

  function resetView() {
    cleanup.forEach((fn) => fn());
    cleanup = [];
    board?.destroy();
    board = null;
  }
  function listen(target, type, fn, o) { target.addEventListener(type, fn, o); cleanup.push(() => target.removeEventListener(type, fn, o)); }

  function topBar(titleText, { back, extra } = {}) {
    return h('header.ib-bar',
      h('button.ib-icon-btn', { type: 'button', title: 'Retour', 'aria-label': 'Retour', onclick: back || ctx.home }, icon('back')),
      h('h1.ib-title', titleText),
      extra || null,
      h('button.ib-icon-btn', { type: 'button', title: 'Réglages', 'aria-label': 'Réglages', onclick: () => ctx.navigate('reglages') }, icon('settings'))
    );
  }

  // ---------------------------------------------------------------- vue : partie
  function renderPlay() {
    resetView();
    container.classList.add('is-play');
    const lv = settings.level;
    const list = rooms(lv);
    const g = loadGame(lv);
    const room = list[g.idx];
    const solMoves = decodeMoves(room.sol);

    board = createBoard(room, {
      interactive: true,
      haptics: () => settings.haptics,
      onIntent: (k, d) => tryPush(k, d),
      onSelect: () => {},
    });
    const P = board.P;
    let state = replay(P, g.moves);
    if (!state) { g.moves = []; g.done = false; state = initialState(P); }
    const traj = trajectory(P, solMoves);
    let busy = false;      // animation ou indice en cours
    let impasse = false;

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

    // Niveaux : en haut en portrait, dans la colonne de droite en paysage
    const levelPicker = (cls) => h('div.ib-levels' + cls, { role: 'radiogroup', 'aria-label': 'Niveau' },
      LEVELS.map((l) => h('button.ib-level' + (l.id === lv ? '.on' : ''), {
        type: 'button', role: 'radio', 'aria-checked': String(l.id === lv),
        onclick: () => { if (l.id === settings.level) return; settings.level = l.id; saveSettings(); renderPlay(); },
      }, h('span', l.label), h('small', `${l.size} × ${l.size}`))));
    const levels = levelPicker('.ib-levels-top');
    const counter = h('span.ib-count', { 'aria-live': 'polite' });
    const info = h('div.ib-info', h('span.ib-room', `${room.name} · n° ${g.idx + 1}`), counter);
    const boardBox = h('div.ib-boardbox', board.el);
    const msg = h('p.ib-msg', { 'aria-live': 'polite' });
    const hintBadge = h('b.ib-badge');
    const undoBtn = h('button.ib-btn', { type: 'button', onclick: () => undo() }, icon('back'), h('span', 'Annuler'));
    const restartBtn = h('button.ib-btn', { type: 'button', onclick: () => restart() }, icon('replay'), h('span', 'Recommencer'));
    const hintBtn = h('button.ib-btn.ib-btn-hint', { type: 'button', onclick: () => hint() }, icon('sparkles'), h('span', 'Indice'), hintBadge);
    const tools = h('div.ib-tools', undoBtn, restartBtn, hintBtn);
    const panel = h('div.ib-panel', { hidden: true });
    const side = h('div.ib-side', levelPicker('.ib-levels-side'), info, msg, tools, panel);

    container.replaceChildren(
      topBar('Ice-block', { extra: dice }),
      h('section.ib-play', levels, h('div.ib-main', boardBox, side))
    );

    // --- affichage
    function say(text, kind = '') { msg.textContent = text; msg.className = 'ib-msg' + (kind ? ' is-' + kind : ''); }
    function sync() {
      counter.replaceChildren('Poussées ', h('b', String(g.moves.length)), ` / ${room.min}`);
      counter.classList.toggle('is-over', g.moves.length > room.min);
      hintBadge.textContent = g.hints ? String(g.hints) : '';
      undoBtn.disabled = !g.moves.length || g.done;
      restartBtn.disabled = (!g.moves.length && !g.done) || busy;
      hintBtn.disabled = g.done || busy;
      tools.hidden = g.done;
      container.classList.toggle('is-done', g.done);
    }
    const onTraj = () => { const i = traj.indexOf(stateKey(state)); return i >= 0 && i < traj.length - 1 ? i : -1; };

    // --- poussées
    async function tryPush(k, d, fromHint = false) {
      if (g.done || busy) return;
      if (k == null) { say('Touche d’abord un bloc de glace, puis fais-le glisser.'); return; }
      const t = push(P, state, k, d);
      if (!t) { board.shake(k, d); if (!fromHint) say('Ce bloc est bloqué de ce côté.'); return; }
      busy = true;
      const from = state;
      state = t;
      g.moves.push([k, d]);
      impasse = false;
      if (!fromHint) say('');
      sync();
      await board.slide(k, from, t);
      busy = false;
      if (destroyed) return;
      const way = openPath(P, state);
      if (way) { win(way); return; }
      persist(lv, g);
      sync();
      checkImpasse();
    }
    function undo() {
      if (!g.moves.length || g.done || busy) return;
      g.moves.pop();
      state = replay(P, g.moves);
      board.render(state);
      impasse = false;
      say('');
      persist(lv, g);
      sync();
    }
    function restart() {
      if (busy) return;
      if (g.done) { g.hints = 0; g.done = false; panel.hidden = true; board.hidePath(); }
      g.moves = [];
      state = initialState(P);
      board.render(state);
      impasse = false;
      say('');
      persist(lv, g);
      sync();
    }
    function goTo(idx) {
      persist(lv, { idx, moves: [], hints: 0, done: false });
      renderPlay();
    }

    // --- impasse : prouvée par le solveur, après chaque poussée
    async function checkImpasse() {
      if (onTraj() >= 0) return;
      const at = g.moves.length, key = stateKey(state);
      const res = await ask(room, g.moves, IMPASSE_LIMIT);
      if (destroyed || g.done || g.moves.length !== at || stateKey(state) !== key) return;
      if (res.moves === null) {
        impasse = true;
        say('Impasse : le passage ne peut plus s’ouvrir. Annule ou recommence.', 'err');
        container.classList.remove('is-impasse'); void container.offsetWidth; container.classList.add('is-impasse');
      }
    }

    // --- indice : le prochain coup optimal, joué tout seul
    async function hint() {
      if (g.done || busy) return;
      if (!store.get('hintConfirmed', false)) {
        showPanel([
          h('p.ib-panel-title', 'Prendre un indice ?'),
          h('p.ib-panel-text', `Le jeu joue pour toi le meilleur coup suivant. Chaque indice retire ${HINT_COST} points au score de la banquise.`),
          h('div.ib-panel-row',
            h('button.ib-btn', { type: 'button', onclick: () => { panel.hidden = true; } }, 'Annuler'),
            h('button.ib-btn.ib-btn-primary', { type: 'button', onclick: () => { store.set('hintConfirmed', true); panel.hidden = true; hint(); } }, 'Prendre l’indice')),
        ]);
        return;
      }
      if (impasse) { say('Impasse : annule une poussée ou recommence pour avoir un indice.', 'err'); return; }
      busy = true; sync();
      let move = null;
      const i = onTraj();
      if (i >= 0) move = solMoves[i];
      else {
        say('Recherche du meilleur coup…');
        const res = await ask(room, g.moves, HINT_LIMIT);
        if (destroyed) return;
        if (res.moves?.length) move = res.moves[0];
        else if (res.moves === null) { busy = false; impasse = true; sync(); say('Impasse : le passage ne peut plus s’ouvrir. Annule ou recommence.', 'err'); return; }
        else {
          // Trop de possibilités : retour à la dernière position qui suivait la solution connue
          let j = g.moves.length;
          while (j > 0 && !traj.includes(stateKey(replay(P, g.moves.slice(0, j))))) j--;
          g.moves = g.moves.slice(0, j);
          state = replay(P, g.moves);
          board.render(state);
          g.hints++;
          busy = false;
          persist(lv, g); sync();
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
      const st = { solved: 0, points: 0, three: 0, ...(stats[lv] || {}) };
      if (!prev) { st.solved++; st.points += score; if (stars === 3) st.three++; }
      else if (score > prev.score) { st.points += score - prev.score; if (stars === 3 && prev.stars < 3) st.three++; }
      stats = { ...stats, [lv]: st };
      store.set('stats', stats);
      if (!prev || score > prev.score) { best = { ...best, [room.id]: { pushes, hints: g.hints, stars, score } }; store.set('best', best); }
      persist(lv, g);
      sync();
      say('');
      try { if (settings.haptics && navigator.vibrate) navigator.vibrate([30, 50, 30]); } catch { /* sans vibreur */ }
      await board.drawPath(way, 2000);
      busy = false;
      if (destroyed) return;
      showWin(pushes, score, stars, prev && score > prev.score);
      sync();
    }
    function showWin(pushes, score, stars, record) {
      const plural = (x, w) => `${x} ${w}${x > 1 ? 's' : ''}`;
      showPanel([
        h('p.ib-panel-title', 'Passage ouvert !'),
        h('p.ib-stars', { 'aria-label': `${stars} étoile${stars > 1 ? 's' : ''} sur 3` }, [1, 2, 3].map((k) => h('span' + (k <= stars ? '.on' : ''), '★'))),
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
    listen(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') persist(lv, g); });
    listen(window, 'keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    });
    if (mq) {
      const onMq = () => container.classList.toggle('is-landscape', mq.matches);
      onMq();
      if (mq.addEventListener) { mq.addEventListener('change', onMq); cleanup.push(() => mq.removeEventListener('change', onMq)); }
    }
    board.render(state);
    board.fit();
    requestAnimationFrame(() => board?.fit());
    sync();
    if (g.done) {
      const way = openPath(P, state);
      if (way) board.drawPath(way, 0);
      showWin(g.moves.length, scoreOf(g.moves.length, room.min, g.hints), starsOf(g.moves.length, room.min, g.hints), false);
    } else if (!g.moves.length && g.idx === 0 && !stats[lv]?.solved) {
      say('Fais glisser un bloc : il file sur la glace jusqu’au premier rocher, bloc ou bord.');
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
      ['stats', 'best', 'hintConfirmed', ...LEVELS.map((l) => 'game:' + l.id)].forEach((k) => store.remove(k));
      resetBtn.textContent = '✓ Statistiques effacées';
      resetBtn.disabled = true;
    } }, 'Effacer mes statistiques');
    const haptic = h('input', { type: 'checkbox', checked: settings.haptics, onchange: () => { settings.haptics = haptic.checked; saveSettings(); } });
    const legend = Object.entries(TYPES).map(([t, ty]) => h('li.ib-legend-item',
      h('span.ib-piece' + (ty.fixed ? '.ib-rock' + (ty.len > 1 ? '.is-long' : '') : '.ib-ice'), { 'aria-hidden': 'true', style: `width: ${ty.len * 28}px; height: 28px` }),
      h('span', ty.label, ty.len > 1 ? ` (${ty.len} cases)` : '')));
    container.replaceChildren(
      topBar('Réglages', { back: () => ctx.navigate() }),
      h('section.ib-settings',
        h('fieldset', h('legend', 'Règle du jeu'),
          h('p.ib-hint', 'Il faut ouvrir un passage de cases libres entre la flèche blanche (l’entrée) et la flèche orange (la sortie). La case devant chaque flèche doit être libre.'),
          h('p.ib-hint', 'Fais glisser un bloc de glace du doigt (ou choisis-le, puis utilise les flèches du clavier) : il file en ligne droite jusqu’à heurter un autre bloc, un rocher ou le bord de la banquise. Il ne peut pas s’arrêter avant. Sers-toi des autres blocs et des rochers comme butées.'),
          h('p.ib-hint', 'Sur les petites cases, tu peux aussi toucher un bloc pour le choisir, puis glisser n’importe où sur la banquise. Les rochers ne bougent jamais.')),
        h('fieldset', h('legend', 'Blocs et rochers'), h('ul.ib-legend', legend)),
        h('fieldset', h('legend', 'Score'),
          h('p.ib-hint', `Chaque banquise a un minimum de poussées, calculé par un solveur. Score : ${SCORE_MAX} points, moins ${EXTRA_COST} par poussée au-delà du minimum et ${HINT_COST} par indice, jamais moins de ${SCORE_MIN}.`),
          h('p.ib-hint', '★★★ au minimum sans indice · ★★ jusqu’au minimum + 3 (ou au minimum avec des indices) · ★ au-delà. Annuler ne coûte rien : seule la solution finale compte.')),
        h('fieldset', h('legend', 'Vibrations'),
          h('label.ib-check', haptic, h('span', 'Vibrer légèrement quand un bloc s’arrête'))),
        h('fieldset', h('legend', 'Statistiques'),
          LEVELS.map((l) => {
            const s = stats[l.id];
            return h('p.ib-hint', h('b', `${l.label} (${l.size} × ${l.size}) : `),
              s?.solved ? `${s.solved} banquise${s.solved > 1 ? 's' : ''} réussie${s.solved > 1 ? 's' : ''} sur ${rooms(l.id).length}, score moyen ${Math.round(s.points / s.solved)}, ${s.three} à 3 étoiles` : 'aucune banquise réussie');
          }),
          resetBtn),
        h('button.ib-btn.ib-btn-primary.ib-wide', { type: 'button', onclick: () => ctx.navigate() }, 'Retour au jeu'),
        h('p.ib-version', `Little Games · version ${ctx.version || '?'}`)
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
  container.replaceChildren(topBar('Ice-block'), h('p.ib-loading', 'Chargement des banquises…'));
  loadRooms().then(render, (e) => {
    console.error(e);
    if (destroyed) return;
    container.replaceChildren(topBar('Ice-block'), h('p.ib-loading', 'Impossible de charger les banquises. ',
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

function ensureStyles() {
  const href = new URL('./styles.css' + new URL(import.meta.url).search, import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) {
    document.head.append(h('link', { rel: 'stylesheet', href }));
  }
}
