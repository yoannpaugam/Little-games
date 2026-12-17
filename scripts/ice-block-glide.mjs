// Ice-block : génère les banquises du mode Glissade (un seul cube, des rochers et des trous).
// Chaque banquise est tirée au hasard, puis gardée si le solveur trouve une sortie, avec un minimum de poussées
// dans la fourchette voulue. On garde un nombre égal de banquises pour chaque minimum, pour une progression régulière.
// Usage : node scripts/ice-block-glide.mjs [nombre] [graine]   → écrit la clé "glissade" de games/ice-block/data/rooms.json

import { readFileSync, writeFileSync } from 'node:fs';
import { ROOM_NAMES, prepareGlide, solveGlide } from '../games/ice-block/logic.js';

const OUT = new URL('../games/ice-block/data/rooms.json', import.meta.url);
const COUNT = Number(process.argv[2]) || 100;
const SEED = Number(process.argv[3]) || 9;
const N = 9, MIN = 6, MAX = 15;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = rng(SEED);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const door = (side, k) => (side === 't' ? [0, k] : side === 'b' ? [N - 1, k] : side === 'l' ? [k, 0] : [k, N - 1]);

const buckets = new Map();
const perBucket = Math.ceil(COUNT / (MAX - MIN + 1));
let tries = 0;
const t0 = Date.now();
while ([...buckets.values()].reduce((s, b) => s + b.length, 0) < COUNT && tries < 3e6) {
  tries++;
  const sides = ['t', 'b', 'l', 'r'];
  const si = sides[int(0, 3)];
  let so; do so = sides[int(0, 3)]; while (so === si);
  const inn = [si, int(1, N - 2)], out = [so, int(1, N - 2)];
  const [sr, sc] = door(...inn), [er, ec] = door(...out);
  const cells = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!(r === sr && c === sc) && !(r === er && c === ec)) cells.push([r, c]);
  for (let i = cells.length - 1; i > 0; i--) { const j = int(0, i); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const nr = int(9, 16), nh = int(6, 12);
  const room = { kind: 'glide', n: N, in: inn, out, rocks: cells.slice(0, nr), holes: cells.slice(nr, nr + nh) };
  const sol = solveGlide(prepareGlide(room));
  if (!sol || sol.length < MIN || sol.length > MAX) continue;
  const b = buckets.get(sol.length) || [];
  if (b.length >= perBucket) continue;
  room.min = sol.length;
  room.sol = sol.join('.');
  b.push(room);
  buckets.set(sol.length, b);
}
const rooms = [...buckets.keys()].sort((a, b) => a - b).flatMap((k) => buckets.get(k)).slice(0, COUNT);
rooms.forEach((r, i) => { r.id = `g-${i + 1}`; r.name = ROOM_NAMES[Math.floor(rnd() * ROOM_NAMES.length)]; });
const ordered = rooms.map(({ id, name, ...r }) => ({ id, name, kind: r.kind, n: r.n, in: r.in, out: r.out, min: r.min, sol: r.sol, rocks: r.rocks, holes: r.holes }));
const data = JSON.parse(readFileSync(OUT, 'utf8'));
data.glissade = ordered;
const lines = Object.keys(data).map((k) => `  ${JSON.stringify(k)}: [\n${data[k].map((r) => '    ' + JSON.stringify(r)).join(',\n')}\n  ]`);
writeFileSync(OUT, `{\n${lines.join(',\n')}\n}\n`);
const dist = {};
ordered.forEach((r) => { dist[r.min] = (dist[r.min] || 0) + 1; });
console.log(`${ordered.length} banquises Glissade en ${((Date.now() - t0) / 1000).toFixed(1)} s (${tries} tirages) :`, dist);
