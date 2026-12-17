// Ice-block : générateur de salles en C (la recherche en largeur est trop lente en JavaScript pour le 10 × 10).
// Compilé et lancé par scripts/ice-block-rooms.mjs. Mêmes règles que games/ice-block/logic.js :
// un meuble poussé glisse jusqu'à un obstacle ; la salle est réussie quand un chemin de cases libres
// relie la case du personnage (devant l'entrée) à la case devant la sortie.
//
// Usage : ice-block-gen n minLo minHi count seed mobLo mobHi fixLo fixHi limit
// Sortie : une salle JSON par ligne { "n", "in", "out", "min", "sol", "p" } (sans nom ni id).

#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>

#define MAXP 40
#define MAXN 12
enum { CLASSEUR, ORDI, FAUTEUIL, PLANTE, BUREAU, MEUBLE, ETAGERE, COFFRE, BAIE, NTYPES };
static const char *TNAME[NTYPES] = { "classeur", "ordi", "fauteuil", "plante", "bureau", "meuble", "etagere", "coffre", "baie" };
static const int TLEN[NTYPES] = { 1, 1, 1, 1, 2, 2, 3, 1, 2 };
static const int TFIX[NTYPES] = { 0, 0, 0, 0, 0, 0, 0, 1, 1 };
static const int DR[4] = { -1, 1, 0, 0 }, DC[4] = { 0, 0, -1, 1 };
static const char SIDES[4] = { 't', 'b', 'l', 'r' };

typedef struct { int t, r, c, v; } Piece; // v : 1 si vertical
typedef struct { int n, inS, inK, outS, outK, np; Piece p[MAXP]; } Room;

// ---------------------------------------------------------------- hasard (xorshift)
static uint64_t S = 88172645463325252ULL;
static uint64_t rnd64(void) { S ^= S << 13; S ^= S >> 7; S ^= S << 17; return S; }
static double rnd(void) { return (rnd64() >> 11) * (1.0 / 9007199254740992.0); }
static int irand(int a, int b) { return a + (int)(rnd() * (b - a + 1)); }

// ---------------------------------------------------------------- salle préparée
typedef struct {
  int n, m;                 // taille, nombre de meubles mobiles
  int mob[MAXP];            // indice dans p des meubles mobiles
  int len[MAXP], vert[MAXP];
  int start, exit;
  int8_t base[MAXN * MAXN]; // -1 : fixe ou personnage
} Prep;

static void door(int n, int s, int k, int *r, int *c) {
  if (s == 0) { *r = 0; *c = k; } else if (s == 1) { *r = n - 1; *c = k; } else if (s == 2) { *r = k; *c = 0; } else { *r = k; *c = n - 1; }
}

static void prepare(const Room *R, Prep *P, uint8_t *s0) {
  int n = R->n;
  P->n = n; P->m = 0;
  memset(P->base, 0, sizeof P->base);
  for (int i = 0; i < R->np; i++) {
    const Piece *q = &R->p[i];
    if (TFIX[q->t]) { for (int k = 0; k < TLEN[q->t]; k++) P->base[(q->r + (q->v ? k : 0)) * n + q->c + (q->v ? 0 : k)] = -1; }
    else { P->mob[P->m] = i; P->len[P->m] = TLEN[q->t]; P->vert[P->m] = q->v; s0[P->m] = (uint8_t)(q->r * n + q->c); P->m++; }
  }
  int r, c;
  door(n, R->inS, R->inK, &r, &c); P->start = r * n + c; P->base[P->start] = -1;
  door(n, R->outS, R->outK, &r, &c); P->exit = r * n + c;
}

static void occ(const Prep *P, const uint8_t *s, int8_t *g) {
  int n = P->n;
  memcpy(g, P->base, n * n);
  for (int k = 0; k < P->m; k++) {
    int r = s[k] / n, c = s[k] % n;
    for (int d = 0; d < P->len[k]; d++) g[P->vert[k] ? (r + d) * n + c : r * n + c + d] = (int8_t)(k + 1);
  }
}

static int slide(const Prep *P, const int8_t *g, const uint8_t *s, int k, int d) {
  int n = P->n, r = s[k] / n, c = s[k] % n, len = P->len[k], h = !P->vert[k];
  int dist = 0;
  for (;;) {
    int step = dist + 1, ok = 1;
    if (DR[d]) {
      int rr = DR[d] < 0 ? r - step : r + (h ? 0 : len - 1) + step;
      if (rr < 0 || rr >= n) break;
      if (h) { for (int q = 0; q < len; q++) if (g[rr * n + c + q]) { ok = 0; break; } }
      else if (g[rr * n + c]) ok = 0;
    } else {
      int cc = DC[d] < 0 ? c - step : c + (h ? len - 1 : 0) + step;
      if (cc < 0 || cc >= n) break;
      if (h) { if (g[r * n + cc]) ok = 0; }
      else for (int q = 0; q < len; q++) if (g[(r + q) * n + cc]) { ok = 0; break; }
    }
    if (!ok) break;
    dist = step;
  }
  return dist;
}

static int isOpen(const Prep *P, const int8_t *g) {
  int n = P->n, q[MAXN * MAXN], seen[MAXN * MAXN] = { 0 };
  if (g[P->exit] && P->exit != P->start) return 0;
  int head = 0, tail = 0;
  q[tail++] = P->start; seen[P->start] = 1;
  while (head < tail) {
    int v = q[head++];
    if (v == P->exit) return 1;
    int r = v / n, c = v % n;
    for (int d = 0; d < 4; d++) {
      int rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      int u = rr * n + cc;
      if (seen[u] || g[u]) continue;
      seen[u] = 1; q[tail++] = u;
    }
  }
  return 0;
}

// Cases atteignables depuis le personnage (pour ne tester le passage que quand une case libérée les touche)
static void reach(const Prep *P, const int8_t *g, uint8_t *in) {
  int n = P->n, q[MAXN * MAXN], head = 0, tail = 0;
  memset(in, 0, n * n);
  q[tail++] = P->start; in[P->start] = 1;
  while (head < tail) {
    int v = q[head++], r = v / n, c = v % n;
    for (int d = 0; d < 4; d++) {
      int rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      int u = rr * n + cc;
      if (in[u] || g[u]) continue;
      in[u] = 1; q[tail++] = u;
    }
  }
}
static int touches(const Prep *P, const uint8_t *in, int k, int from, int to) {
  int n = P->n, len = P->len[k], v = P->vert[k];
  int fr = from / n, fc = from % n, tr = to / n, tc = to % n;
  for (int d = 0; d < len; d++) {
    int r = fr + (v ? d : 0), c = fc + (v ? 0 : d);
    // case libérée : plus couverte par la nouvelle place du meuble
    int rr = r - tr, cc = c - tc;
    if ((v ? (cc == 0 && rr >= 0 && rr < len) : (rr == 0 && cc >= 0 && cc < len))) continue;
    for (int e = 0; e < 4; e++) {
      int ar = r + DR[e], ac = c + DC[e];
      if (ar >= 0 && ar < n && ac >= 0 && ac < n && in[ar * n + ac]) return 1;
    }
  }
  return 0;
}

// ---------------------------------------------------------------- recherche en largeur
static int LIMIT = 3000000;
#define HBITS 23
static uint8_t *ST; static int32_t *PAR; static uint8_t *VIA, *DEP; static uint64_t *HS; static int32_t *TAB; static uint32_t *STAMP; static uint32_t CUR = 0;
static uint64_t Z[MAXP][MAXN * MAXN];

// → longueur minimale (et moves remplis), -1 impasse, -2 limite atteinte
static int solve(const Prep *P, const uint8_t *s0, int maxDepth, int *moves) {
  int m = P->m, n = P->n;
  int8_t g[MAXN * MAXN];
  occ(P, s0, g);
  if (isOpen(P, g)) return 0;
  CUR++;
  const uint32_t mask = (1u << HBITS) - 1;
  int cnt = 0;
  uint64_t h0 = 0;
  for (int k = 0; k < m; k++) h0 ^= Z[k][s0[k]];
  memcpy(ST, s0, m); PAR[0] = -1; VIA[0] = 0; DEP[0] = 0; HS[0] = h0; cnt = 1;
  TAB[h0 & mask] = 0; STAMP[h0 & mask] = CUR;
  for (int i = 0; i < cnt; i++) {
    const uint8_t *s = ST + (size_t)i * m;
    if (DEP[i] >= maxDepth) continue;
    occ(P, s, g);
    uint8_t rin[MAXN * MAXN];
    reach(P, g, rin);
    for (int k = 0; k < m; k++) for (int d = 0; d < 4; d++) {
      int dist = slide(P, g, s, k, d);
      if (!dist) continue;
      int to = s[k] + (DR[d] * n + DC[d]) * dist;
      uint64_t hh = HS[i] ^ Z[k][s[k]] ^ Z[k][to];
      uint32_t slot = hh & mask;
      int dup = 0;
      while (STAMP[slot] == CUR) { if (HS[TAB[slot]] == hh) { dup = 1; break; } slot = (slot + 1) & mask; }
      if (dup) continue;
      if (cnt >= LIMIT) return -2;
      uint8_t *t = ST + (size_t)cnt * m;
      memcpy(t, s, m); t[k] = (uint8_t)to;
      PAR[cnt] = i; VIA[cnt] = (uint8_t)(k * 4 + d); DEP[cnt] = DEP[i] + 1; HS[cnt] = hh; TAB[slot] = cnt; STAMP[slot] = CUR;
      int8_t g2[MAXN * MAXN];
      if (touches(P, rin, k, s[k], to) && (occ(P, t, g2), isOpen(P, g2))) {
        int L = DEP[cnt];
        for (int u = cnt, j = L - 1; u > 0; u = PAR[u], j--) moves[j] = VIA[u];
        return L;
      }
      cnt++;
    }
  }
  return -1;
}

// ---------------------------------------------------------------- tirage et escalade
static int valid(const Room *R) {
  int n = R->n, used[MAXN * MAXN] = { 0 }, r, c;
  if (R->inS == R->outS) return 0;
  door(n, R->inS, R->inK, &r, &c); used[r * n + c] = 1;
  for (int i = 0; i < R->np; i++) {
    const Piece *q = &R->p[i];
    for (int k = 0; k < TLEN[q->t]; k++) {
      int rr = q->r + (q->v ? k : 0), cc = q->c + (q->v ? 0 : k);
      if (rr < 0 || cc < 0 || rr >= n || cc >= n || used[rr * n + cc]) return 0;
      used[rr * n + cc] = 1;
    }
  }
  return 1;
}

static int randomMobileType(void) {
  double x = rnd();
  return x < 0.5 ? irand(0, 3) : x < 0.65 ? BUREAU : x < 0.8 ? MEUBLE : ETAGERE;
}

static int placeRandom(Room *R, int t) {
  for (int tries = 0; tries < 80; tries++) {
    Piece q = { t, 0, 0, TLEN[t] > 1 && rnd() < 0.5 };
    q.r = irand(0, R->n - (q.v ? TLEN[t] : 1)); q.c = irand(0, R->n - (q.v ? 1 : TLEN[t]));
    R->p[R->np++] = q;
    if (valid(R)) return 1;
    R->np--;
  }
  return 0;
}

static void drawRoom(Room *R, int n, int mobLo, int mobHi, int fixLo, int fixHi) {
  do {
    R->n = n; R->np = 0;
    R->inS = irand(0, 3); do R->outS = irand(0, 3); while (R->outS == R->inS);
    R->inK = irand(1, n - 2); R->outK = irand(1, n - 2);
  } while (!valid(R));
  int nf = irand(fixLo, fixHi), nm = irand(mobLo, mobHi);
  for (int k = 0; k < nf; k++) placeRandom(R, rnd() < 0.5 ? COFFRE : BAIE);
  for (int k = 0; k < nm; k++) placeRandom(R, randomMobileType());
}

static int countMobile(const Room *R) { int k = 0; for (int i = 0; i < R->np; i++) k += !TFIX[R->p[i].t]; return k; }
static int pickMobile(const Room *R) { for (;;) { int i = irand(0, R->np - 1); if (!TFIX[R->p[i].t]) return i; } }

static int mutate(Room *R, int mobLo, int mobHi) {
  double x = rnd();
  int n = R->n;
  if (x < 0.08) { if (rnd() < 0.5) R->inK = irand(1, n - 2); else R->outK = irand(1, n - 2); }
  else if (x < 0.2 && countMobile(R) > mobLo) { int i = pickMobile(R); R->p[i] = R->p[--R->np]; }
  else if (x < 0.35 && countMobile(R) < mobHi) { if (!placeRandom(R, randomMobileType())) return 0; }
  else if (x < 0.45) { int i = pickMobile(R); R->p[i].t = randomMobileType(); R->p[i].v = rnd() < 0.5; }
  else { int i = pickMobile(R); R->p[i].r = irand(0, n - 1); R->p[i].c = irand(0, n - 1); }
  return valid(R);
}

static int evaluate(const Room *R, int maxDepth, int *moves, int *m) {
  Prep P; uint8_t s0[MAXP];
  prepare(R, &P, s0);
  *m = P.m;
  return solve(&P, s0, maxDepth, moves);
}

int main(int argc, char **argv) {
  if (argc < 11) { fprintf(stderr, "usage: n minLo minHi count seed mobLo mobHi fixLo fixHi limit\n"); return 1; }
  int n = atoi(argv[1]), lo = atoi(argv[2]), hi = atoi(argv[3]), count = atoi(argv[4]);
  S ^= (uint64_t)atoll(argv[5]) * 0x9E3779B97F4A7C15ULL; for (int i = 0; i < 20; i++) rnd64();
  int mobLo = atoi(argv[6]), mobHi = atoi(argv[7]), fixLo = atoi(argv[8]), fixHi = atoi(argv[9]);
  LIMIT = atoi(argv[10]);
  for (int k = 0; k < MAXP; k++) for (int c = 0; c < MAXN * MAXN; c++) Z[k][c] = rnd64();
  ST = malloc((size_t)LIMIT * MAXP); PAR = malloc(sizeof(int32_t) * LIMIT); VIA = malloc(LIMIT); DEP = malloc(LIMIT);
  HS = malloc(sizeof(uint64_t) * LIMIT); TAB = malloc(sizeof(int32_t) << HBITS); STAMP = calloc((size_t)1 << HBITS, sizeof(uint32_t));
  int made = 0, moves[64], best[64], m;
  while (made < count) {
    Room R, T;
    drawRoom(&R, n, mobLo, mobHi, fixLo, fixHi);
    int score = evaluate(&R, hi + 2, moves, &m);
    if (score < 0) continue;
    memcpy(best, moves, sizeof moves);
    for (int it = 0, stall = 0; it < 1500 && stall < 250; it++) {
      T = R;
      if (!mutate(&T, mobLo, mobHi)) continue;
      int s2 = evaluate(&T, hi + 2, moves, &m);
      if (s2 < 0 || s2 < score) { stall++; continue; }
      stall = s2 > score ? 0 : stall + 1;
      R = T; score = s2; memcpy(best, moves, sizeof moves);
      if (score >= lo && score <= hi && rnd() < 0.3 + 0.7 * (score - lo) / (double)(hi > lo ? hi - lo : 1)) break;
      if (score > hi) break;
    }
    if (score < lo || score > hi) continue;
    // au moins 3 meubles différents dans la solution
    int usedK[MAXP] = { 0 }, used = 0;
    for (int j = 0; j < score; j++) if (!usedK[best[j] >> 2]++) used++;
    if (used < 3) continue;
    // sortie
    printf("{\"n\":%d,\"in\":[\"%c\",%d],\"out\":[\"%c\",%d],\"min\":%d,\"sol\":\"", n, SIDES[R.inS], R.inK, SIDES[R.outS], R.outK, score);
    for (int j = 0; j < score; j++) printf(j ? ".%d" : "%d", best[j]);
    printf("\",\"p\":[");
    for (int i = 0; i < R.np; i++) printf("%s[\"%s\",%d,%d,\"%c\"]", i ? "," : "", TNAME[R.p[i].t], R.p[i].r, R.p[i].c, R.p[i].v ? 'v' : 'h');
    printf("]}\n");
    fflush(stdout);
    made++;
  }
  return 0;
}
