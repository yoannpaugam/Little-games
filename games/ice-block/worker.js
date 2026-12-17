// Ice-block : le solveur tourne ici, pour ne pas figer l'écran pendant la recherche.
// Message reçu : { id, room, moves: [[k, d], …], limit } → réponse : { id, moves | null | undefined, aborted }

import { prepare, replay, solve } from './logic.js?v=1.64.0';

self.onmessage = (e) => {
  const { id, room, moves, limit } = e.data || {};
  try {
    const P = prepare(room);
    const s = replay(P, moves || []);
    if (!s) { self.postMessage({ id, error: 'position invalide' }); return; }
    const res = solve(P, s, { limit: limit || 300000 });
    self.postMessage({ id, moves: res.moves, aborted: !!res.aborted });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
