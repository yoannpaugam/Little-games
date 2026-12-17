// Ice-block : dessins SVG des meubles, du personnage et des portes (chaînes SVG, sans DOM).
// Un meuble de longueur L se dessine dans un viewBox de L × 100 sur 100 (horizontal) ou 100 sur L × 100 (vertical).

const BOOKS = ['#c0392b', '#2e6da4', '#2f8f4e', '#d4a72c', '#7d4fa0', '#e8e2d0', '#c8692b', '#1f6f6a'];

/** Petit générateur reproductible pour les couleurs des livres. */
function seeded(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}

const corners = (w, h) => { // équerres dorées des éléments fixes
  const k = 9, s = 'stroke="#c9a24a" stroke-width="4" fill="none" stroke-linecap="square"';
  return `<path ${s} d="M3 ${3 + k}V3H${3 + k}M${w - 3 - k} 3H${w - 3}V${3 + k}M${w - 3} ${h - 3 - k}V${h - 3}H${w - 3 - k}M${3 + k} ${h - 3}H3V${h - 3 - k}"/>`;
};

function shelf(w, h, vertical, seed) {
  const rnd = seeded(seed + 7);
  let out = `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="4" fill="#4a2f1f"/><rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="2" fill="#20140e"/>`;
  const long = vertical ? h : w, cells = Math.round(long / 100);
  for (let k = 1; k < cells; k++) out += vertical ? `<rect x="6" y="${k * 100 - 2}" width="${w - 12}" height="4" fill="#4a2f1f"/>` : `<rect x="${k * 100 - 2}" y="6" width="4" height="${h - 12}" fill="#4a2f1f"/>`;
  // livres
  let pos = 12;
  while (pos < long - 14) {
    const thick = 6 + Math.floor(rnd() * 7);
    if (pos + thick > long - 12) break;
    const size = 0.55 + rnd() * 0.33;
    const col = BOOKS[Math.floor(rnd() * BOOKS.length)];
    if (vertical) out += `<rect x="12" y="${pos}" width="${(w - 24) * size}" height="${thick - 1.5}" fill="${col}"/>`;
    else out += `<rect x="${pos}" y="${h - 12 - (h - 24) * size}" width="${thick - 1.5}" height="${(h - 24) * size}" fill="${col}"/>`;
    pos += thick + (rnd() < 0.12 ? 5 : 0);
  }
  return out;
}

function desk(w, h, vertical) {
  const g = vertical ? 'rotate(90 0 0) translate(0 -100)' : '';
  // dessin horizontal (200 × 100), tourné pour la version verticale
  const body = `<rect x="4" y="6" width="192" height="88" rx="5" fill="#8a5a33"/>
    <path d="M14 30c20-4 40 4 60 0s40-4 60 0 40 4 50 0M14 60c20-4 40 4 60 0s40-4 60 0 40 4 50 0" stroke="#7a4d2a" stroke-width="3" fill="none"/>
    <rect x="16" y="26" width="34" height="44" rx="2" fill="#f2efe6" transform="rotate(-8 33 48)"/><path d="M24 40h18M24 48h16" stroke="#8fb3b0" stroke-width="3" transform="rotate(-8 33 48)"/>
    <rect x="66" y="16" width="70" height="12" rx="3" fill="#1d1d22"/><rect x="96" y="28" width="10" height="8" fill="#1d1d22"/>
    <rect x="62" y="52" width="66" height="20" rx="3" fill="#e4e4e8"/><path d="M68 58h54M68 64h54" stroke="#b5b5bd" stroke-width="2" stroke-dasharray="3 2"/>
    <ellipse cx="146" cy="62" rx="6" ry="9" fill="#e4e4e8"/><circle cx="172" cy="30" r="8" fill="none" stroke="#e8e2d0" stroke-width="4"/>`;
  return vertical ? `<g transform="${g}">${body}</g>` : body;
}

const DRAW = {
  classeur: () => `<rect x="8" y="8" width="84" height="84" rx="6" fill="#9aa0a8"/><rect x="12" y="12" width="76" height="76" rx="4" fill="#b9bec6"/>
    ${[0, 1, 2].map((k) => `<rect x="16" y="${16 + k * 24}" width="68" height="20" rx="2" fill="#c9cdd3" stroke="#8d939b" stroke-width="2"/><rect x="40" y="${24 + k * 24}" width="20" height="4" rx="2" fill="#34383e"/>`).join('')}`,
  ordi: () => `<rect x="8" y="10" width="84" height="80" rx="7" fill="#e9e9ec"/><rect x="16" y="18" width="54" height="44" rx="3" fill="#596068"/><rect x="20" y="22" width="46" height="36" rx="2" fill="#6d757e"/>
    <rect x="76" y="18" width="10" height="44" rx="3" fill="#2a2d33"/><circle cx="81" cy="27" r="3" fill="#5fd08a"/><circle cx="81" cy="37" r="3" fill="#e8b04a"/><circle cx="81" cy="47" r="3" fill="#ff6b6b"/>
    <rect x="16" y="70" width="70" height="12" rx="2" fill="#fafafa"/>`,
  fauteuil: () => `<rect x="10" y="10" width="80" height="80" rx="16" fill="#1d2b47"/><rect x="18" y="16" width="64" height="70" rx="12" fill="#263a5e"/><rect x="26" y="30" width="48" height="50" rx="8" fill="#30476f"/>`,
  plante: () => {
    let out = '';
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const x = 50 + Math.cos(a) * 24, y = 50 + Math.sin(a) * 24;
      out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="20" ry="9" fill="${k % 2 ? '#3f9c4f' : '#4fb35f'}" transform="rotate(${(k * 45).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
    return out + '<circle cx="50" cy="50" r="8" fill="#5fc56d"/>';
  },
  coffre: () => `<rect x="5" y="5" width="90" height="90" rx="3" fill="#8f9399"/>
    <rect x="5" y="5" width="90" height="90" rx="3" fill="none" stroke="url(#ib-hz)" stroke-width="9"/>
    <rect x="16" y="16" width="68" height="68" rx="2" fill="#a7abb1"/><circle cx="36" cy="44" r="3" fill="#6b6f75"/><circle cx="62" cy="66" r="4" fill="#6b6f75"/><circle cx="70" cy="34" r="2" fill="#6b6f75"/>${corners(100, 100)}`,
};

/** Dessin d'un meuble : chaîne SVG complète. */
export function pieceSVG(type, o, len, seed = 0) {
  const vertical = o === 'v' && len > 1;
  const w = vertical ? 100 : 100 * len, h = vertical ? 100 * len : 100;
  let body;
  if (type === 'bureau') body = desk(w, h, vertical);
  else if (type === 'meuble' || type === 'etagere') body = shelf(w, h, vertical, seed);
  else if (type === 'baie') body = rack(w, h, vertical, seed);
  else body = (DRAW[type] || DRAW.classeur)();
  const defs = type === 'coffre' ? '<defs><pattern id="ib-hz" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="#e2b93b"/><rect x="6" width="6" height="12" fill="#2b2b2b"/></pattern></defs>' : '';
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${defs}${body}</svg>`;
}

function rack(w, h, vertical, seed) {
  const rnd = seeded(seed + 3);
  const cols = ['#5fd08a', '#4fb3d9', '#e8b04a', '#5fd08a', '#3a8fd9'];
  let out = `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="4" fill="#101318" stroke="#2c323b" stroke-width="3"/>`;
  const nx = vertical ? 5 : 12, ny = vertical ? 12 : 5;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = 18 + (i * (w - 36)) / (nx - 1), y = 18 + (j * (h - 36)) / (ny - 1);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${cols[Math.floor(rnd() * cols.length)]}"/>`;
  }
  return out + corners(w, h);
}

/** Le personnage, vu de dessus (viewBox 100 × 100). */
export function personSVG() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="56" rx="38" ry="30" fill="#14161b"/><ellipse cx="50" cy="56" rx="30" ry="22" fill="#23262d"/>
    <circle cx="18" cy="30" r="7" fill="#e7b48f"/><circle cx="82" cy="30" r="7" fill="#e7b48f"/>
    <circle cx="50" cy="50" r="17" fill="#3a2a20"/><path d="M38 44c6-6 18-6 24 0" stroke="#5a4232" stroke-width="4" fill="none"/>
    <path d="M40 37h20" stroke="#f3efe8" stroke-width="3"/><circle cx="50" cy="60" r="5" fill="#e7b48f"/></svg>`;
}
