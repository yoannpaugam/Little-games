// Ice-block : dessins de la banquise (chaînes SVG et contours, sans DOM).
// Les blocs de glace et les rochers sont dessinés en CSS (styles.css : .ib-ice, .ib-rock).

/** Petit générateur reproductible (contours, fissures). */
export function seeded(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}

/**
 * Contour irrégulier de la banquise autour du rectangle [x0, y0, x1, y1] (en px) : liste de points.
 * amp : amplitude des irrégularités (px).
 */
export function floeOutline(x0, y0, x1, y1, amp, seed = 1) {
  const rnd = seeded(seed);
  const pts = [];
  const side = (ax, ay, bx, by, nx, ny) => {
    const len = Math.hypot(bx - ax, by - ay), steps = Math.max(4, Math.round(len / 26));
    for (let i = 0; i < steps; i++) {
      const t = i / steps, j = (rnd() - 0.5) * 2 * amp;
      pts.push([ax + (bx - ax) * t + nx * j, ay + (by - ay) * t + ny * j]);
    }
  };
  side(x0, y0, x1, y0, 0, 1);
  side(x1, y0, x1, y1, 1, 0);
  side(x1, y1, x0, y1, 0, 1);
  side(x0, y1, x0, y0, 1, 0);
  return pts;
}
export const pointsAttr = (pts, dy = 0) => pts.map(([x, y]) => `${x.toFixed(1)},${(y + dy).toFixed(1)}`).join(' ');

/** Fissures légères sur la banquise (chemin SVG, dans un carré de `size` px). */
export function cracks(size, seed = 1) {
  const rnd = seeded(seed + 11);
  let d = '';
  for (let k = 0; k < 5; k++) {
    let x = rnd() * size, y = rnd() * size;
    d += `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let s = 0; s < 3; s++) {
      x += (rnd() - 0.3) * size * 0.07; y += (rnd() - 0.3) * size * 0.07;
      d += `L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
  }
  return d;
}

/** Flèche (viewBox 24 × 24, pointe à droite). Entrée blanche, sortie orange. */
export function arrowSVG(kind) {
  const color = kind === 'out' ? '#ff9a3c' : '#ffffff';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
