// Micro-helpers DOM partagés.

/** h('div.card#id', { onclick, attrs... }, ...children) */
export function h(tag, props, ...children) {
  const [, name = 'div', rest = ''] = tag.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(name || 'div');
  rest.replace(/([.#])([^.#]+)/g, (_, t, v) => {
    if (t === '.') el.classList.add(v);
    else el.id = v;
  });
  if (props != null && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
    children.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function icon(name) {
  const paths = {
    back: 'M15 18l-6-6 6-6',
    prev: 'M15 18l-6-6 6-6',
    next: 'M9 18l6-6-6-6',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
    check: 'M20 6L9 17l-5-5',
    info: 'M12 22a10 10 0 110-20 10 10 0 010 20zM12 16v-4M12 8h.01',
    // Icônes plates des jeux et de l'interface (traits, couleur héritée de currentColor)
    film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
    book: 'M2 5h6a4 4 0 014 4v12a3 3 0 00-3-3H2zM22 5h-6a4 4 0 00-4 4v12a3 3 0 013-3h7z',
    globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18',
    nonogram: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18M5.5 5.5l1 1M11.5 11.5l1 1M17.5 5.5l1 1M5.5 17.5l1 1',
    route: 'M6 21a2 2 0 100-4 2 2 0 000 4zM18 7a2 2 0 100-4 2 2 0 000 4zM8 19h8.5a3.5 3.5 0 000-7h-9a3.5 3.5 0 010-7H16',
    dice: 'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
    sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
    trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3',
    volume: 'M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13',
    mute: 'M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6',
    home: 'M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    close: 'M18 6L6 18M6 6l12 12',
    // Compète de zinzin
    pawn: 'M12 3a3 3 0 100 6 3 3 0 000-6zM10 9.5L8.5 16h7L14 9.5M6 20.5h12M7.5 16h9l1 4.5h-11z',
    phone: 'M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zM11 18h2',
    phones: 'M4 5h7a1.5 1.5 0 011.5 1.5v13A1.5 1.5 0 0111 21H4a1.5 1.5 0 01-1.5-1.5v-13A1.5 1.5 0 014 5zM15.5 3H20a1.5 1.5 0 011.5 1.5v13A1.5 1.5 0 0120 19h-4.5M7 18h1M17.5 16h1',
    // Chiens
    dog: 'M6.5 5.5C8 4.5 9.8 4 12 4s4 .5 5.5 1.5V13a5.5 5.5 0 01-11 0zM6.5 5.5L3 7.5l1.5 5 2-1M17.5 5.5l3.5 2-1.5 5-2-1M10 10.5h.01M14 10.5h.01M10.8 14.5h2.4L12 16z',
    // Pionnières
    venus: 'M12 15a6 6 0 100-12 6 6 0 000 12zM12 15v7M9 19h6',
    // Dans la rue
    megaphone: 'M3 10v4a1 1 0 001 1h3l8 5V4L7 9H4a1 1 0 00-1 1zM7 15l1.5 5H11l-1-4.4M18.5 9a4 4 0 010 6',
    // La taupe : une loupe
    loupe: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.2 15.2L21 21',
    // Portrait-robot : un portrait dans un cadre
    portrait: 'M4 3h16v18H4zM12 13a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM7.5 21a4.5 4.5 0 019 0M9 4.5h6',
    share: 'M4 13v6a2 2 0 002 2h12a2 2 0 002-2v-6M12 3v12M7.5 7.5L12 3l4.5 4.5',
    // Steep : une pente de montagne
    mountain: 'M2 20L9.5 7l3.5 6 2.5-4L22 20zM7.6 10.3L9.5 12l1.8-1.6M3 20h18',
    // Ice-block : un bloc de glace (cube)
    ice: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9M8 9.7l1.5.9',
    pause: 'M8 5v14M16 5v14',
    replay: 'M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8M3 3v5h5',
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', paths[name] || '');
  svg.append(p);
  return svg;
}
