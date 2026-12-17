// Ice-block : génère le catalogue des salles (games/ice-block/data/rooms.json).
// La recherche se fait en C (scripts/ice-block-gen.c, compilé ici avec gcc) : en JavaScript, elle serait trop lente.
// Chaque salle est tirée au hasard puis modifiée petit à petit tant que son minimum de poussées augmente,
// jusqu'à entrer dans la fourchette de son niveau. Le minimum et une solution optimale sont enregistrés.
//
// Usage : node scripts/ice-block-rooms.mjs [niveau…]   (niveaux : 8, 10, zinzin ; tous par défaut)
// Les autres niveaux du fichier existant sont gardés.

import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join } from 'node:path';
import { ROOM_NAMES, prepare, initialState, replay, isOpen } from '../games/ice-block/logic.js';

const OUT = new URL('../games/ice-block/data/rooms.json', import.meta.url);
const SRC = new URL('./ice-block-gen.c', import.meta.url).pathname;

// n, minimum [de, à], nombre de salles, meubles mobiles [de, à], éléments fixes [de, à], limite de positions
export const PLANS = {
  8: { n: 8, min: [4, 7], count: 150, mobile: [8, 11], fixed: [5, 8], limit: 400000, seed: 81 },
  10: { n: 10, min: [7, 10], count: 80, mobile: [9, 12], fixed: [9, 13], limit: 400000, seed: 101 },
  zinzin: { n: 8, min: [3, 4], count: 40, mobile: [7, 10], fixed: [5, 7], limit: 200000, seed: 7 },
};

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

function run(bin, plan, count, seed) {
  return new Promise((resolve, reject) => {
    const args = [plan.n, plan.min[0], plan.min[1], count, seed, ...plan.mobile, ...plan.fixed, plan.limit].map(String);
    const p = spawn(bin, args);
    let out = '';
    p.stdout.on('data', (d) => { out += d; process.stdout.write('.'); });
    p.on('error', reject);
    p.on('close', (code) => (code ? reject(new Error('générateur : code ' + code)) : resolve(out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))));
  });
}

async function build(key, bin) {
  const plan = PLANS[key];
  const workers = Math.max(1, Math.min(4, cpus().length));
  const share = Math.ceil(plan.count / workers);
  console.log(`\n${key} : ${plan.count} salles ${plan.n}×${plan.n}, minimum de ${plan.min[0]} à ${plan.min[1]} (${workers} processus)`);
  const parts = await Promise.all(Array.from({ length: workers }, (_, w) => run(bin, plan, share, plan.seed * 100 + w)));
  const rooms = parts.flat().slice(0, plan.count);
  // Vérification : la solution enregistrée ouvre bien le passage (son optimalité est garantie par le générateur)
  for (const r of rooms) {
    const P = prepare(r);
    const moves = r.sol.split('.').map(Number).map((x) => [x >> 2, x & 3]);
    if (isOpen(P, initialState(P))) throw new Error('salle déjà ouverte');
    const end = replay(P, moves);
    if (!end || !isOpen(P, end) || moves.length !== r.min) throw new Error('solution invalide');
  }
  // Progression : les salles les plus courtes d'abord, avec un peu de mélange
  const rnd = rng(plan.seed);
  return rooms.map((r) => [r.min + rnd() * 2.5, r]).sort((a, b) => a[0] - b[0])
    .map(([, r], i) => ({ id: `${key}-${i + 1}`, name: ROOM_NAMES[Math.floor(rnd() * ROOM_NAMES.length)], ...r }));
}

const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PLANS);
const bin = join(tmpdir(), 'ice-block-gen');
execFileSync('gcc', ['-O3', '-o', bin, SRC]);
const data = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
for (const k of keys) data[k] = await build(k, bin);
const order = Object.keys(PLANS).filter((k) => data[k]);
const lines = order.map((k) => `  ${JSON.stringify(k)}: [\n${data[k].map((r) => '    ' + JSON.stringify(r)).join(',\n')}\n  ]`);
writeFileSync(OUT, `{\n${lines.join(',\n')}\n}\n`);
console.log('\nÉcrit :', OUT.pathname);
