// Ice-block : glissement, passage, glissade, score et catalogue des banquises.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  MODES, TYPES, prepare, initialState, push, openPath, isOpen, solve, replay, scoreOf, starsOf,
  decodeMoves, encodeMoves, trajectory, doorCell, cellsOf, prepareGlide, glide, solveGlide, replayGlide,
} from '../games/ice-block/logic.js';

const data = JSON.parse(await readFile(new URL('../games/ice-block/data/rooms.json', import.meta.url), 'utf8'));

// Petite banquise 5 × 5 : entrée en bas (colonne 2), sortie en haut (colonne 2).
//   . . . . R      G : glaçon (mobile) ; R : rocher (fixe)
//   . . G . .      E : grand bloc horizontal (mobile), colonnes 0 à 2
//   . . . . .
//   E E E . .
//   . . . . .      la case d'entrée (4, 2) est libre
const ROOM = { n: 5, in: ['b', 2], out: ['t', 2], p: [['glace1', 1, 2, 'h'], ['glace3', 3, 0, 'h'], ['rocher1', 0, 4, 'h']] };

test('un bloc glisse jusqu’au premier obstacle et ne s’arrête pas avant', () => {
  const P = prepare(ROOM);
  const s = initialState(P);
  assert.equal(push(P, s, 0, 'right')[0], 1 * 5 + 4, 'jusqu’au bord');
  assert.equal(push(P, s, 0, 'up')[0], 0 * 5 + 2, 'jusqu’au bord du haut');
  assert.equal(push(P, s, 0, 'down')[0], 2 * 5 + 2, 'bute sur le grand bloc');
  assert.equal(push(P, s, 1, 'left'), null, 'déjà contre le bord : la poussée ne compte pas');
  assert.equal(push(P, s, 1, 'right')[1], 3 * 5 + 2, 'le grand bloc file jusqu’au bord droit');
  assert.equal(push(P, s, 1, 'up')[1], 2 * 5 + 0, 'en travers : bloqué par le glaçon en colonne 2');
  assert.equal(push(P, s, 1, 'down')[1], 4 * 5 + 0, 'plus de personnage : il peut aller sur la case d’entrée');
});

test('un rocher arrête les blocs et ne bouge jamais', () => {
  const P = prepare(ROOM);
  const s = push(P, initialState(P), 0, 'up');
  assert.equal(push(P, s, 0, 'right')[0], 0 * 5 + 3);
  assert.equal(P.mobile.length, 2);
});

test('passage : chemin de cases libres de l’entrée à la sortie, toutes deux libres', () => {
  // Rangée 3 fermée par un grand bloc (colonnes 0 à 2) et un bloc de 2 (colonnes 3 et 4)
  const room = { n: 5, in: ['b', 2], out: ['t', 2], p: [['glace3', 3, 0, 'h'], ['glace2', 3, 3, 'h']] };
  const P = prepare(room);
  const s = initialState(P);
  assert.equal(openPath(P, s), null, 'les blocs ferment la banquise');
  assert.equal(openPath(P, push(P, s, 0, 'up')), null, 'le grand bloc monte jusqu’au bord et bouche la sortie');
  assert.equal(openPath(P, push(P, s, 0, 'down')), null, 'le grand bloc descend sur la case d’entrée');
  const t = push(P, s, 1, 'up');
  const way = openPath(P, t);
  assert.ok(way, 'le passage est ouvert');
  assert.deepEqual(way[0], doorCell(5, room.in));
  assert.deepEqual(way.at(-1), doorCell(5, room.out));
  for (let i = 1; i < way.length; i++) assert.equal(Math.abs(way[i][0] - way[i - 1][0]) + Math.abs(way[i][1] - way[i - 1][1]), 1);
  assert.equal(solve(P, s).moves.length, 1);
});

test('une case d’entrée occupée ferme le passage', () => {
  // Un glaçon posé sur la case d'entrée (3, 1), entre deux rochers ; la sortie est en haut, colonne 2
  const room = { n: 4, in: ['b', 1], out: ['t', 2], p: [['glace1', 3, 1, 'h'], ['rocher1', 3, 0, 'h'], ['rocher1', 3, 2, 'h']] };
  const P = prepare(room);
  const s = initialState(P);
  assert.equal(openPath(P, s), null, 'le glaçon bouche l’entrée');
  assert.deepEqual(solve(P, s).moves, [[0, 0]], 'il suffit de le pousser vers le haut pour dégager l’entrée');
});

test('impasse prouvée par le solveur', () => {
  // L'entrée est entourée de rochers et un glaçon y est coincé
  const room = { n: 4, in: ['b', 1], out: ['t', 1], p: [['rocher1', 2, 1, 'h'], ['rocher1', 3, 0, 'h'], ['rocher1', 3, 2, 'h'], ['glace1', 3, 1, 'h']] };
  const P = prepare(room);
  assert.equal(solve(P, initialState(P)).moves, null);
});

test('score et étoiles', () => {
  assert.equal(scoreOf(5, 5, 0), 1000);
  assert.equal(scoreOf(7, 5, 1), 1000 - 25 - 10);
  assert.equal(scoreOf(500, 5, 40), 200, 'plancher à 200');
  assert.equal(starsOf(5, 5, 0), 3);
  assert.equal(starsOf(5, 5, 1), 2);
  assert.equal(starsOf(8, 5, 0), 2);
  assert.equal(starsOf(9, 5, 0), 1);
});

test('codage des poussées', () => {
  const moves = [[0, 3], [12, 0], [4, 2]];
  assert.deepEqual(decodeMoves(encodeMoves(moves)), moves);
  assert.deepEqual(decodeMoves(''), []);
});

test('chaque banquise : bien formée, fermée au départ, solution enregistrée valable et de la bonne longueur', () => {
  const ranges = { passage: MODES[0].min, zinzin: [3, 4] };
  for (const k of ['passage', 'zinzin']) {
    const rooms = data[k];
    for (const room of rooms) {
      const where = `${k} ${room.id}`;
      assert.notEqual(room.in[0], room.out[0], `${where} : entrée et sortie sur le même mur`);
      const used = new Set();
      for (const p of prepare(room).pieces) for (const [r, c] of cellsOf(p, p.r, p.c)) {
        assert.ok(r >= 0 && c >= 0 && r < room.n && c < room.n, `${where} : meuble hors de la salle`);
        assert.ok(!used.has(`${r},${c}`), `${where} : meubles superposés`);
        used.add(`${r},${c}`);
      }
      const P = prepare(room);
      assert.ok(!isOpen(P, initialState(P)), `${where} : déjà ouverte`);
      const moves = decodeMoves(room.sol);
      assert.equal(moves.length, room.min, `${where} : longueur de la solution`);
      const end = replay(P, moves);
      assert.ok(end && isOpen(P, end), `${where} : la solution n’ouvre pas le passage`);
      assert.ok(room.min >= ranges[k][0] && room.min <= ranges[k][1], `${where} : minimum hors de la fourchette`);
      assert.equal(trajectory(P, moves).length, moves.length + 1);
    }
  }
});

test('le minimum enregistré est bien le minimum (salles des défis et début du mode Passage)', () => {
  // Au-delà, le solveur JS atteint sa limite sur certaines banquises 9 × 9 ; leur minimum est prouvé par le générateur en C.
  for (const room of [...data.zinzin, ...data.passage.slice(0, 2)]) {
    const P = prepare(room);
    const res = solve(P, initialState(P), { limit: 400000 });
    assert.equal(res.moves?.length, room.min, `${room.id}`);
  }
});

test('les types de meubles ont une longueur de 1 à 3', () => {
  for (const t of Object.values(TYPES)) assert.ok(t.len >= 1 && t.len <= 3);
});

// ---------------------------------------------------------------- Glissade
// Banquise 5 × 5 : le cube part de l'entrée (en bas, colonne 0) et doit sortir en haut, colonne 4.
//   . . . . .      R : rocher ; O : trou
//   . . . . .
//   R . . . .
//   . . O . .
//   . . . . .
const GLIDE = { kind: 'glide', n: 5, in: ['b', 0], out: ['t', 4], rocks: [[2, 0]], holes: [[3, 2]] };

test('glissade : le cube file jusqu’au premier rocher ou au bord', () => {
  const G = prepareGlide(GLIDE);
  assert.equal(G.start, 4 * 5 + 0, 'départ sur la case d’entrée');
  const up = glide(G, G.start, 0);
  assert.equal(up.to, 3 * 5 + 0, 'arrêté par le rocher');
  assert.ok(!up.fall && !up.win);
  assert.equal(glide(G, G.start, 2), null, 'contre le bord : rien ne bouge');
  assert.equal(glide(G, G.start, 3).to, 4 * 5 + 4, 'jusqu’au bord droit');
});

test('glissade : un trou fait tomber le cube, qui revient à sa place', () => {
  const G = prepareGlide(GLIDE);
  const res = glide(G, 3 * 5 + 4, 2); // rangée du trou, depuis la droite
  assert.ok(res.fall, 'il passe sur le trou');
  assert.equal(res.to, 3 * 5 + 2);
  assert.deepEqual(replayGlide(G, [0, 3]), { pos: 3 * 5 + 0, won: false }, 'la chute ne change pas la position');
});

test('glissade : on gagne en sortant par la brèche, et le solveur trouve le plus court chemin', () => {
  const G = prepareGlide(GLIDE);
  assert.equal(glide(G, G.start, 3).win, false);
  const top = glide(G, 4 * 5 + 4, 0);
  assert.ok(top.win, 'le cube file vers le haut depuis la colonne de sortie et sort');
  assert.deepEqual(solveGlide(G), [3, 0]);
  assert.equal(replayGlide(G, [3, 0]).won, true);
});

test('chaque banquise de Glissade : bien formée, solution enregistrée valable et minimale', () => {
  const [lo, hi] = MODES[1].min;
  for (const room of data.glissade) {
    const where = `glissade ${room.id}`;
    const G = prepareGlide(room);
    const cells = [...room.rocks, ...room.holes].map(([r, c]) => r * room.n + c);
    assert.equal(new Set(cells).size, cells.length, `${where} : rochers et trous superposés`);
    assert.ok(!cells.includes(G.start) && !cells.includes(G.exit), `${where} : entrée ou sortie occupée`);
    const sol = room.sol.split('.').map(Number);
    assert.equal(sol.length, room.min, `${where} : longueur de la solution`);
    assert.equal(replayGlide(G, sol).won, true, `${where} : la solution ne sort pas le cube`);
    for (let pos = G.start, i = 0; i < sol.length; i++) {
      const res = glide(G, pos, sol[i]);
      assert.ok(res && !res.fall, `${where} : la solution fait tomber le cube`);
      pos = res.to;
    }
    assert.equal(solveGlide(G).length, room.min, `${where} : minimum`);
    assert.ok(room.min >= lo && room.min <= hi, `${where} : minimum hors de la fourchette`);
  }
});
