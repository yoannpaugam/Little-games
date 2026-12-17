// Ice-block : règles, glissement, passage et solveur. Sans DOM (testé par tests/ice-block.test.js).
//
// Une salle : { n, in: [côté, k], out: [côté, k], p: [[type, ligne, colonne, 'h' | 'v'], …], min, name }
//   côté : 't' (haut), 'b' (bas), 'l' (gauche), 'r' (droite) ; k : rang de la case le long de ce mur.
//   Le personnage se tient dans la case devant l'entrée : il ne bouge pas et bloque les meubles.
//   La salle est réussie quand un chemin de cases libres relie la case du personnage à la case devant la sortie.
// Une position : Uint8Array des cases d'ancrage (ligne × n + colonne) des meubles mobiles, dans l'ordre de `p`.

export const LEVELS = [
  { id: 8, label: 'Facile', size: 8, min: [4, 7] },
  { id: 10, label: 'Difficile', size: 10, min: [7, 10] },
];
export const levelById = (id) => LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];

// Meubles : longueur (en cases), fixe ou non, nom
export const TYPES = {
  classeur: { len: 1, label: 'Classeur' },
  ordi: { len: 1, label: 'Ordinateur' },
  fauteuil: { len: 1, label: 'Fauteuil' },
  plante: { len: 1, label: 'Plante' },
  bureau: { len: 2, label: 'Bureau' },
  meuble: { len: 2, label: 'Petite étagère' },
  etagere: { len: 3, label: 'Grande étagère' },
  coffre: { len: 1, fixed: true, label: 'Coffre (fixe)' },
  baie: { len: 2, fixed: true, label: 'Baie de serveurs (fixe)' },
};

export const ROOM_NAMES = ['Les archives', 'L’open space', 'La salle des serveurs', 'La bibliothèque', 'L’accueil', 'La cafétéria',
  'La salle de réunion', 'Le bureau du directeur', 'La comptabilité', 'Le service courrier', 'La salle de pause', 'Le service juridique'];

export const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
export const DIR_KEYS = ['up', 'down', 'left', 'right'];
const DR = [-1, 1, 0, 0], DC = [0, 0, -1, 1];

// Score : 1000 − 25 par indice − 5 par poussée au-delà du minimum, au moins 200
export const SCORE_MAX = 1000, HINT_COST = 25, EXTRA_COST = 5, SCORE_MIN = 200;
export function scoreOf(pushes, min, hints) {
  return Math.max(SCORE_MIN, SCORE_MAX - HINT_COST * hints - EXTRA_COST * Math.max(0, pushes - min));
}
/** Étoiles : 3 au minimum sans indice ; 2 jusqu'au minimum + 3, ou au minimum avec des indices ; 1 au-delà. */
export function starsOf(pushes, min, hints) {
  if (pushes <= min && !hints) return 3;
  if (pushes <= min + 3) return 2;
  return 1;
}

/** Case du personnage (devant l'entrée) ou case devant la sortie. */
export function doorCell(n, [side, k]) {
  if (side === 't') return [0, k];
  if (side === 'b') return [n - 1, k];
  if (side === 'l') return [k, 0];
  return [k, n - 1];
}

/**
 * Prépare une salle pour le jeu et le solveur :
 * { n, pieces: [{ i, type, len, o, fixed, r, c }], mobile: [indices], start: [r, c], exit: [r, c], base: Int16Array (obstacles fixes) }
 */
export function prepare(room) {
  const n = room.n;
  const pieces = room.p.map(([type, r, c, o], i) => ({ i, type, len: TYPES[type]?.len || 1, o: o === 'v' ? 'v' : 'h', fixed: !!TYPES[type]?.fixed, r, c }));
  const mobile = pieces.filter((p) => !p.fixed).map((p) => p.i);
  const start = doorCell(n, room.in), exit = doorCell(n, room.out);
  const base = new Int16Array(n * n); // -1 : élément fixe ou personnage
  for (const p of pieces) if (p.fixed) for (const [r, c] of cellsOf(p, p.r, p.c)) base[r * n + c] = -1;
  base[start[0] * n + start[1]] = -1;
  return { n, room, pieces, mobile, start, exit, base };
}

/** Cases couvertes par un meuble posé en (r, c). */
export function cellsOf(p, r, c) {
  const out = [];
  for (let k = 0; k < p.len; k++) out.push(p.o === 'h' ? [r, c + k] : [r + k, c]);
  return out;
}

/** Position de départ (Uint8Array des ancrages des meubles mobiles). */
export function initialState(P) {
  return Uint8Array.from(P.mobile.map((i) => P.pieces[i].r * P.n + P.pieces[i].c));
}

/** Grille d'occupation : 0 libre, -1 fixe ou personnage, k + 1 pour le k-ième meuble mobile. */
export function occupancy(P, s) {
  const g = Int16Array.from(P.base);
  const n = P.n;
  for (let k = 0; k < s.length; k++) {
    const p = P.pieces[P.mobile[k]];
    const r = (s[k] / n) | 0, c = s[k] % n;
    if (p.o === 'h') for (let d = 0; d < p.len; d++) g[r * n + c + d] = k + 1;
    else for (let d = 0; d < p.len; d++) g[(r + d) * n + c] = k + 1;
  }
  return g;
}

/**
 * Distance parcourue par le meuble mobile k poussé dans la direction d (0 haut, 1 bas, 2 gauche, 3 droite).
 * 0 : il est bloqué.
 */
export function slideDistance(P, g, s, k, d) {
  const n = P.n, p = P.pieces[P.mobile[k]];
  const r = (s[k] / n) | 0, c = s[k] % n;
  const h = p.o === 'h', len = p.len;
  const dr = DR[d], dc = DC[d];
  let dist = 0;
  for (;;) {
    const step = dist + 1;
    let free = true;
    if (dr) {
      const rr = dr < 0 ? r - step : r + (h ? 0 : len - 1) + step;
      if (rr < 0 || rr >= n) break;
      if (h) { for (let q = 0; q < len; q++) if (g[rr * n + c + q]) { free = false; break; } }
      else if (g[rr * n + c]) free = false;
    } else {
      const cc = dc < 0 ? c - step : c + (h ? len - 1 : 0) + step;
      if (cc < 0 || cc >= n) break;
      if (h) { if (g[r * n + cc]) free = false; }
      else for (let q = 0; q < len; q++) if (g[(r + q) * n + cc]) { free = false; break; }
    }
    if (!free) break;
    dist = step;
  }
  return dist;
}

/** Pousse le meuble mobile k dans la direction d : nouvelle position, ou null s'il est bloqué. */
export function push(P, s, k, d) {
  if (typeof d === 'string') d = DIR_KEYS.indexOf(d);
  const g = occupancy(P, s);
  const dist = slideDistance(P, g, s, k, d);
  if (!dist) return null;
  const t = Uint8Array.from(s);
  t[k] = s[k] + (DR[d] * P.n + DC[d]) * dist;
  return t;
}

/** Plus court chemin de cases libres du personnage à la sortie ([[r, c], …]), ou null. */
export function openPath(P, s, g = occupancy(P, s)) {
  const n = P.n;
  const from = P.start[0] * n + P.start[1], to = P.exit[0] * n + P.exit[1];
  if (g[to] && to !== from) return null;
  const prev = new Int16Array(n * n).fill(-2);
  prev[from] = -1;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const v = q[h];
    if (v === to) {
      const out = [];
      for (let u = v; u !== -1; u = prev[u]) out.push([(u / n) | 0, u % n]);
      return out.reverse();
    }
    const r = (v / n) | 0, c = v % n;
    for (let d = 0; d < 4; d++) {
      const rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const u = rr * n + cc;
      if (prev[u] !== -2 || g[u]) continue;
      prev[u] = v;
      q.push(u);
    }
  }
  return null;
}
export const isOpen = (P, s) => !!openPath(P, s);

/** Cases atteignables depuis le personnage (1 = atteignable). */
function reachable(P, g) {
  const n = P.n, inR = new Uint8Array(n * n);
  const from = P.start[0] * n + P.start[1];
  const q = [from];
  inR[from] = 1;
  for (let h = 0; h < q.length; h++) {
    const v = q[h], r = (v / n) | 0, c = v % n;
    for (let d = 0; d < 4; d++) {
      const rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const u = rr * n + cc;
      if (inR[u] || g[u]) continue;
      inR[u] = 1; q.push(u);
    }
  }
  return inR;
}
/** Une case libérée par la poussée touche-t-elle la zone atteignable ? Sinon le passage ne peut pas s'ouvrir. */
function touches(P, inR, k, from, to) {
  const n = P.n, p = P.pieces[P.mobile[k]], v = p.o === 'v';
  const fr = (from / n) | 0, fc = from % n, tr = (to / n) | 0, tc = to % n;
  for (let d = 0; d < p.len; d++) {
    const r = fr + (v ? d : 0), c = fc + (v ? 0 : d);
    const dr = r - tr, dc = c - tc;
    if (v ? dc === 0 && dr >= 0 && dr < p.len : dr === 0 && dc >= 0 && dc < p.len) continue; // toujours couverte
    for (let e = 0; e < 4; e++) {
      const ar = r + DR[e], ac = c + DC[e];
      if (ar >= 0 && ar < n && ac >= 0 && ac < n && inR[ar * n + ac]) return true;
    }
  }
  return false;
}

const keyOf = (s) => String.fromCharCode.apply(null, s);

/**
 * Recherche en largeur du plus court enchaînement de poussées.
 * → { moves: [[k, d], …] } (vide si le passage est déjà ouvert), { moves: null } si c'est une impasse prouvée,
 *   { moves: undefined, aborted: true } si la limite de positions est atteinte.
 */
export function solve(P, s0, { limit = 1500000, maxDepth = 40 } = {}) {
  if (isOpen(P, s0)) return { moves: [], visited: 1 };
  const m = s0.length;
  const seen = new Map([[keyOf(s0), -1]]);
  const states = [s0], parent = [-1], via = [0], depth = [0];
  for (let h = 0; h < states.length; h++) {
    const s = states[h];
    if (depth[h] >= maxDepth) continue;
    const g = occupancy(P, s);
    const inR = reachable(P, g);
    for (let k = 0; k < m; k++) {
      for (let d = 0; d < 4; d++) {
        const dist = slideDistance(P, g, s, k, d);
        if (!dist) continue;
        const t = Uint8Array.from(s);
        t[k] = s[k] + (DR[d] * P.n + DC[d]) * dist;
        const key = keyOf(t);
        if (seen.has(key)) continue;
        seen.set(key, states.length);
        states.push(t); parent.push(h); via.push(k * 4 + d); depth.push(depth[h] + 1);
        if (touches(P, inR, k, s[k], t[k]) && isOpen(P, t)) {
          const moves = [];
          for (let u = states.length - 1; u > 0; u = parent[u]) moves.push([via[u] >> 2, via[u] & 3]);
          return { moves: moves.reverse(), visited: states.length };
        }
        if (states.length >= limit) return { moves: undefined, aborted: true, visited: states.length };
      }
    }
  }
  return { moves: null, visited: states.length };
}

/** Rejoue une liste de poussées [[k, d], …] depuis le départ ; null si une poussée est impossible. */
export function replay(P, moves) {
  let s = initialState(P);
  for (const [k, d] of moves) {
    const t = push(P, s, k, d);
    if (!t) return null;
    s = t;
  }
  return s;
}

/** Solution enregistrée (« 4.23.20 ») → [[k, d], …]. */
export function decodeMoves(str) {
  return String(str || '').split('.').filter(Boolean).map(Number).map((x) => [x >> 2, x & 3]);
}
export const encodeMoves = (moves) => moves.map(([k, d]) => k * 4 + d).join('.');
export const stateKey = (s) => Array.from(s).join(',');

/** Clés des positions successives de la solution enregistrée (départ compris). */
export function trajectory(P, moves) {
  let s = initialState(P);
  const keys = [stateKey(s)];
  for (const [k, d] of moves) {
    s = push(P, s, k, d);
    if (!s) break;
    keys.push(stateKey(s));
  }
  return keys;
}
