// Procedural pixel art. Every sprite in the game is drawn here at load time.

export const T = 16;
export const OUTLINE = '#1d1828';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').imageSmoothingEnabled = false;
  return c;
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(hex, amt) {
  const [r, g, b] = rgb(hex);
  const t = amt < 0 ? 0 : 255;
  const k = Math.abs(amt);
  const m = (v) => Math.round(v + (t - v) * k);
  return '#' + ((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1);
}

export const R = (g, c, x, y, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

export function ellipse(g, c, cx, cy, rx, ry = rx) {
  g.fillStyle = c;
  for (let y = -ry; y <= ry; y++) {
    const t = y / (ry + 0.5);
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
  }
}

export function outline(c, color = OUTLINE) {
  const g = c.getContext('2d');
  const { width: w, height: h } = c;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const [r, gg, b] = rgb(color);
  const marks = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 0) continue;
      if (
        (x > 0 && d[i - 1] > 0) ||
        (x < w - 1 && d[i + 7] > 0) ||
        (y > 0 && d[i - w * 4 + 3] > 0) ||
        (y < h - 1 && d[i + w * 4 + 3] > 0)
      )
        marks.push(i);
    }
  }
  for (const i of marks) {
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Draws into a canvas padded by 1px on every side, then outlines it.
// Place the result at (x - 1, y - 1) to line up with the unpadded coordinates.
export function sprite(w, h, draw, oc = OUTLINE) {
  const c = makeCanvas(w + 2, h + 2);
  const g = c.getContext('2d');
  g.translate(1, 1);
  draw(g, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (oc) outline(c, oc);
  return c;
}

/* ------------------------------------------------------------------ */
/* Icons (7x7)                                                         */
/* ------------------------------------------------------------------ */
export const ICONS = {
  house: ['...#...', '..###..', '.#####.', '#######', '.#...#.', '.#.#.#.', '.#.#.#.'],
  cap: ['...#...', '.#####.', '#######', '.#####.', '..###.#', '..###.#', '......#'],
  case: ['..###..', '..#.#..', '#######', '#######', '###.###', '#######', '#######'],
  hammer: ['.#####.', '.#####.', '...#...', '...#...', '...#...', '...#...', '...#...'],
  frame: ['#######', '#.....#', '#....##', '#.#.###', '#######', '#######', '.......'],
  trophy: ['#######', '#.###.#', '.#####.', '..###..', '...#...', '..###..', '.#####.'],
  mail: ['.......', '#######', '##...##', '#.#.#.#', '#..#..#', '#######', '.......'],
};
export function drawIcon(g, name, x, y, color) {
  const rows = ICONS[name];
  g.fillStyle = color;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1);
  });
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */
const EYE = '#241d2e';
export const FW = 18;
export const FH = 24;

function drawChar(g, p, dir, f) {
  const oy = f % 2 ? 1 : 0;
  const step = f === 1 ? 1 : f === 3 ? -1 : 0;
  const top = p.top;
  const topD = shade(top, -0.22);
  const topL = shade(top, 0.18);
  const hc = p.hair;
  const hl = shade(p.hair, 0.22);
  const pantsD = shade(p.pants, -0.25);

  // Legs
  if (dir === 'side') {
    if (step === 0) {
      R(g, p.pants, 6, 17, 4, 3);
      R(g, p.shoes, 6, 20, 5, 1);
    } else {
      const lift = step === -1 ? 1 : 0;
      R(g, pantsD, 4, 17, 3, 3 - lift);
      R(g, p.shoes, 3, 20 - lift, 3, 1);
      R(g, p.pants, 8, 17, 3, 3);
      R(g, p.shoes, 8, 20, 4, 1);
    }
  } else {
    const lL = step === -1 ? 1 : 0;
    const rL = step === 1 ? 1 : 0;
    R(g, p.pants, 5, 17, 3, 3 - lL);
    R(g, p.shoes, 5, 20 - lL, 3, 1);
    R(g, p.pants, 8, 17, 3, 3 - rL);
    R(g, p.shoes, 8, 20 - rL, 3, 1);
    R(g, pantsD, 7, 17, 1, 2);
  }

  g.save();
  g.translate(0, oy);

  // Torso and arms
  if (dir === 'side') {
    R(g, top, 5, 11, 6, 6);
    R(g, topD, 5, 11, 1, 6);
    R(g, topD, 5, 16, 6, 1);
    R(g, p.inner, 10, 12, 1, 4);
    if (step === 0) {
      R(g, topD, 7, 12, 2, 4);
      R(g, p.skin, 7, 16, 2, 1);
    } else if (step === 1) {
      R(g, topD, 8, 12, 2, 3);
      R(g, p.skin, 9, 15, 2, 1);
    } else {
      R(g, topD, 5, 12, 2, 3);
      R(g, p.skin, 4, 15, 2, 1);
    }
  } else {
    R(g, top, 4, 11, 8, 6);
    R(g, topL, 5, 11, 6, 1);
    R(g, topD, 4, 16, 8, 1);
    if (dir === 'down') {
      R(g, p.inner, 7, 12, 2, 4);
      R(g, topL, 6, 12, 1, 2);
      R(g, topL, 9, 12, 1, 2);
    } else {
      R(g, topD, 7, 12, 1, 4);
    }
    const aL = step === 1 ? 3 : 4;
    const aR = step === -1 ? 3 : 4;
    R(g, topD, 3, 12, 1, aL);
    R(g, p.skin, 3, 12 + aL, 1, 1);
    R(g, topD, 12, 12, 1, aR);
    R(g, p.skin, 12, 12 + aR, 1, 1);
  }

  // Head
  const sc = p.scarf;
  if (dir === 'down') {
    R(g, p.skin, 4, 4, 8, 6);
    R(g, p.skin, 5, 10, 6, 1);
    R(g, p.skin, 7, 11, 2, 1);
    if (sc) {
      const scD = shade(sc, -0.2);
      R(g, sc, 5, 0, 6, 1);
      R(g, sc, 4, 1, 8, 1);
      R(g, sc, 3, 2, 10, 3);
      R(g, sc, 3, 5, 2, 6);
      R(g, sc, 11, 5, 2, 6);
      R(g, sc, 4, 10, 8, 3);
      R(g, scD, 5, 11, 6, 1);
      R(g, shade(sc, 0.2), 5, 1, 3, 1);
    } else {
      R(g, hc, 5, 0, 6, 1);
      R(g, hc, 4, 1, 8, 1);
      R(g, hc, 3, 2, 10, 3);
      R(g, hc, 3, 5, 3, 1);
      R(g, hc, 9, 5, 4, 1);
      R(g, hc, 3, 6, 2, 1);
      R(g, hc, 11, 6, 2, 1);
      R(g, hc, 3, 7, 1, 2);
      R(g, hc, 12, 7, 1, 2);
      R(g, hl, 6, 1, 3, 1);
      R(g, hl, 5, 2, 2, 1);
    }
    R(g, EYE, 6, 7, 1, 2);
    R(g, EYE, 9, 7, 1, 2);
    R(g, shade(p.skin, -0.12), 5, 9, 1, 1);
    R(g, shade(p.skin, -0.12), 10, 9, 1, 1);
    R(g, shade(p.skin, -0.35), 7, 9, 2, 1);
  } else if (dir === 'up') {
    const c = sc || hc;
    R(g, p.skin, 7, 11, 2, 1);
    R(g, c, 5, 0, 6, 1);
    R(g, c, 4, 1, 8, 1);
    R(g, c, 3, 2, 10, 8);
    R(g, c, 4, 10, 8, 1);
    R(g, shade(c, 0.2), 5, 1, 4, 1);
    R(g, shade(c, -0.15), 4, 9, 8, 1);
    if (sc) R(g, sc, 4, 11, 8, 2);
    else {
      R(g, p.skin, 3, 6, 1, 2);
      R(g, p.skin, 12, 6, 1, 2);
    }
  } else {
    R(g, p.skin, 6, 4, 6, 6);
    R(g, p.skin, 7, 10, 4, 1);
    R(g, p.skin, 12, 7, 1, 1);
    R(g, p.skin, 7, 11, 2, 1);
    if (sc) {
      R(g, sc, 5, 0, 6, 1);
      R(g, sc, 4, 1, 8, 1);
      R(g, sc, 3, 2, 10, 3);
      R(g, sc, 3, 5, 5, 6);
      R(g, sc, 4, 10, 7, 3);
      R(g, shade(sc, 0.2), 5, 1, 3, 1);
    } else {
      R(g, hc, 5, 0, 6, 1);
      R(g, hc, 4, 1, 8, 1);
      R(g, hc, 3, 2, 10, 3);
      R(g, hc, 3, 5, 4, 4);
      R(g, hc, 4, 9, 3, 1);
      R(g, hc, 7, 5, 3, 1);
      R(g, hl, 6, 1, 3, 1);
      R(g, p.skin, 6, 6, 1, 2);
    }
    R(g, EYE, 10, 7, 1, 2);
    R(g, shade(p.skin, -0.12), 9, 9, 1, 1);
  }

  if (p.hat) {
    const hD = shade(p.hat, -0.25);
    R(g, p.hat, 4, -1, 8, 4);
    R(g, hD, 4, 2, 8, 1);
    R(g, p.hat, dir === 'side' ? 2 : 1, 3, dir === 'side' ? 13 : 14, 1);
  }
  g.restore();
}

export function makeCharacter(p) {
  const img = makeCanvas(FW * 4, FH * 4);
  const g = img.getContext('2d');
  const rows = ['down', 'left', 'right', 'up'];
  rows.forEach((d, row) => {
    for (let f = 0; f < 4; f++) {
      const fr = sprite(16, 22, (fg) => {
        fg.translate(0, 1);
        drawChar(fg, p, d === 'left' || d === 'right' ? 'side' : d, f);
      });
      if (d === 'left') {
        g.save();
        g.translate(f * FW + FW, row * FH);
        g.scale(-1, 1);
        g.drawImage(fr, 0, 0);
        g.restore();
      } else g.drawImage(fr, f * FW, row * FH);
    }
  });
  return img;
}

/* ------------------------------------------------------------------ */
/* Trees and nature                                                    */
/* ------------------------------------------------------------------ */
const TREE_PALS = {
  green: { d: '#2e6b3c', m: '#3e8a47', l: '#58a752', h: '#8fcc6c' },
  deep: { d: '#24573a', m: '#317548', l: '#469259', h: '#76bb6e' },
  autumn: { d: '#9a4a24', m: '#c56a2e', l: '#e3913f', h: '#f5c463' },
  blossom: { d: '#a8577a', m: '#d27b9a', l: '#eea5bd', h: '#ffd6e2' },
};

export function makeTree(kind, seed) {
  const rnd = mulberry32(seed);
  const pal = TREE_PALS[kind] || TREE_PALS.green;
  if (kind === 'pine') return makePine(seed);
  return sprite(30, 38, (g) => {
    R(g, '#7a4f2e', 13, 25, 4, 11);
    R(g, '#5d3a21', 13, 25, 1, 11);
    R(g, '#94643b', 15, 27, 1, 6);
    R(g, '#7a4f2e', 11, 34, 8, 2);
    ellipse(g, pal.d, 15, 16, 14, 11);
    ellipse(g, pal.m, 14, 14, 12, 9);
    ellipse(g, pal.m, 8, 18, 6, 5);
    ellipse(g, pal.m, 22, 17, 6, 5);
    ellipse(g, pal.l, 11, 10, 7, 5);
    ellipse(g, pal.l, 19, 9, 4, 3);
    ellipse(g, pal.h, 10, 8, 3, 2);
    for (let i = 0; i < 14; i++) {
      const x = 3 + Math.floor(rnd() * 24);
      const y = 6 + Math.floor(rnd() * 18);
      R(g, rnd() < 0.5 ? pal.d : pal.l, x, y, 1, 1);
    }
    if (kind === 'green' && rnd() < 0.35) {
      for (let i = 0; i < 4; i++) R(g, '#e2524a', 6 + Math.floor(rnd() * 18), 10 + Math.floor(rnd() * 12), 2, 2);
    }
  });
}

function makePine(seed) {
  const rnd = mulberry32(seed);
  const d = '#1f5340';
  const m = '#2b6e50';
  const l = '#3f8a5f';
  return sprite(26, 40, (g) => {
    R(g, '#6b4429', 11, 32, 4, 6);
    R(g, '#53331e', 11, 32, 1, 6);
    const tiers = [
      [2, 12, 7],
      [10, 22, 10],
      [19, 33, 12],
    ];
    tiers.forEach(([y0, y1, hw]) => {
      for (let y = y0; y <= y1; y++) {
        const w = Math.max(1, Math.round(((y - y0 + 2) / (y1 - y0 + 2)) * hw));
        R(g, m, 13 - w, y, w * 2, 1);
        R(g, d, 13 - w, y, 2, 1);
        R(g, l, 13 - Math.floor(w / 2), y, Math.max(1, Math.floor(w / 2)), 1);
      }
      R(g, d, 13 - hw, y1, hw * 2, 1);
    });
    R(g, '#5aa877', 12, 1, 2, 2);
    for (let i = 0; i < 6; i++) R(g, '#5aa877', 8 + Math.floor(rnd() * 8), 8 + Math.floor(rnd() * 22), 1, 1);
  });
}

export function makeBush(seed, berries) {
  const rnd = mulberry32(seed);
  return sprite(18, 13, (g) => {
    ellipse(g, '#2f6e3b', 9, 7, 8, 5);
    ellipse(g, '#3f8a47', 8, 6, 7, 4);
    ellipse(g, '#5aa752', 6, 4, 3, 2);
    ellipse(g, '#5aa752', 12, 5, 2, 1);
    if (berries) for (let i = 0; i < 5; i++) R(g, berries, 3 + Math.floor(rnd() * 12), 4 + Math.floor(rnd() * 6), 1, 1);
  });
}

export function makeRock(seed) {
  const rnd = mulberry32(seed);
  const big = rnd() < 0.5;
  return sprite(big ? 14 : 10, big ? 10 : 7, (g, w, h) => {
    ellipse(g, '#7d7f88', Math.floor(w / 2), Math.floor(h / 2) + 1, Math.floor(w / 2) - 1, Math.floor(h / 2) - 1);
    ellipse(g, '#9a9ca6', Math.floor(w / 2) - 1, Math.floor(h / 2), Math.floor(w / 2) - 3, Math.floor(h / 2) - 2);
    R(g, '#c3c5cc', Math.floor(w / 2) - 2, 2, 2, 1);
    R(g, '#5f616b', 2, h - 2, w - 4, 1);
  });
}

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */
export function makeProps() {
  const wood = '#9a6a3d';
  const woodD = '#6e4527';
  const woodL = '#bd8a52';
  return {
    lamp: sprite(8, 30, (g) => {
      R(g, '#3a3644', 3, 10, 2, 18);
      R(g, '#55505f', 3, 10, 1, 18);
      R(g, '#3a3644', 1, 27, 6, 2);
      R(g, '#3a3644', 1, 2, 6, 1);
      R(g, '#3a3644', 0, 3, 8, 1);
      R(g, '#ffe8a3', 1, 4, 6, 5);
      R(g, '#fff6d6', 2, 5, 2, 2);
      R(g, '#3a3644', 1, 9, 6, 1);
      R(g, '#3a3644', 3, 0, 2, 2);
    }),
    sign: sprite(16, 19, (g) => {
      R(g, woodD, 7, 8, 2, 11);
      R(g, wood, 0, 1, 16, 9);
      R(g, woodL, 1, 2, 14, 1);
      R(g, woodD, 0, 9, 16, 1);
      R(g, '#5a3a22', 3, 4, 10, 1);
      R(g, '#5a3a22', 3, 6, 7, 1);
    }),
    board: sprite(22, 22, (g) => {
      R(g, woodD, 2, 8, 2, 14);
      R(g, woodD, 18, 8, 2, 14);
      R(g, wood, 0, 0, 22, 14);
      R(g, woodL, 1, 1, 20, 1);
      R(g, '#efe4c8', 3, 3, 7, 8);
      R(g, '#f4ecd6', 12, 4, 7, 6);
      R(g, '#b9ad92', 4, 5, 5, 1);
      R(g, '#b9ad92', 4, 7, 4, 1);
      R(g, '#b9ad92', 13, 6, 5, 1);
      R(g, '#d9524a', 6, 3, 1, 1);
      R(g, '#3d7bd9', 15, 4, 1, 1);
    }),
    bench: sprite(24, 12, (g) => {
      R(g, woodD, 2, 6, 2, 6);
      R(g, woodD, 20, 6, 2, 6);
      R(g, wood, 0, 0, 24, 3);
      R(g, woodL, 0, 0, 24, 1);
      R(g, wood, 0, 5, 24, 3);
      R(g, woodL, 0, 5, 24, 1);
      R(g, woodD, 0, 7, 24, 1);
    }),
    barrel: sprite(11, 13, (g) => {
      R(g, '#8b5a32', 0, 1, 11, 11);
      R(g, '#a36c3d', 2, 1, 4, 11);
      R(g, '#5c3b22', 0, 3, 11, 1);
      R(g, '#5c3b22', 0, 9, 11, 1);
      R(g, '#6b4428', 1, 0, 9, 1);
      R(g, '#6b4428', 1, 12, 9, 1);
    }),
    crate: sprite(12, 12, (g) => {
      R(g, '#b88a52', 0, 0, 12, 12);
      R(g, '#8c6236', 0, 0, 12, 1);
      R(g, '#8c6236', 0, 11, 12, 1);
      R(g, '#8c6236', 0, 0, 1, 12);
      R(g, '#8c6236', 11, 0, 1, 12);
      for (let i = 1; i < 11; i++) R(g, '#8c6236', i, i, 1, 1);
      R(g, '#d3a86c', 1, 1, 10, 1);
    }),
    mailbox: sprite(10, 18, (g) => {
      R(g, '#3a3644', 4, 8, 2, 10);
      R(g, '#c9433a', 0, 0, 10, 8);
      R(g, '#e0645a', 1, 0, 8, 1);
      R(g, '#8c2a24', 0, 7, 10, 1);
      R(g, '#2a2230', 2, 3, 6, 1);
      R(g, '#f2c94c', 9, 2, 1, 3);
    }),
    anvil: sprite(16, 10, (g) => {
      R(g, '#4b4f5c', 0, 0, 14, 3);
      R(g, '#4b4f5c', 14, 1, 2, 1);
      R(g, '#6f7584', 1, 0, 12, 1);
      R(g, '#3a3d48', 4, 3, 7, 3);
      R(g, '#4b4f5c', 2, 6, 11, 4);
    }),
    pot: sprite(10, 12, (g) => {
      R(g, '#b5603f', 1, 6, 8, 6);
      R(g, '#cf7a55', 0, 5, 10, 2);
      ellipse(g, '#3f8a47', 5, 3, 4, 3);
      R(g, '#e8b33c', 3, 2, 1, 1);
      R(g, '#e8b33c', 6, 1, 1, 1);
      R(g, '#e8b33c', 5, 4, 1, 1);
    }),
    fenceH: sprite(16, 10, (g) => {
      R(g, woodD, 1, 0, 3, 10);
      R(g, woodD, 12, 0, 3, 10);
      R(g, wood, 0, 2, 16, 2);
      R(g, wood, 0, 6, 16, 2);
      R(g, woodL, 0, 2, 16, 1);
      R(g, woodL, 0, 6, 16, 1);
      R(g, woodL, 1, 0, 1, 10);
      R(g, woodL, 12, 0, 1, 10);
    }),
    fenceV: sprite(4, 16, (g) => {
      R(g, woodD, 0, 0, 4, 16);
      R(g, woodL, 1, 0, 1, 16);
    }),
    lily: sprite(8, 5, (g) => {
      ellipse(g, '#4f9a47', 4, 2, 3, 2);
      R(g, '#3a7a3a', 4, 2, 3, 1);
    }, null),
    boat: sprite(26, 11, (g) => {
      R(g, '#7a4f2e', 2, 3, 22, 6);
      R(g, '#7a4f2e', 0, 3, 2, 3);
      R(g, '#7a4f2e', 24, 3, 2, 3);
      R(g, '#a36c3d', 3, 3, 20, 2);
      R(g, '#5c3b22', 4, 5, 18, 2);
      R(g, '#a36c3d', 11, 4, 4, 3);
      R(g, '#5c3b22', 4, 8, 18, 1);
    }),
    dock: sprite(16, 32, (g) => {
      for (let y = 0; y < 32; y += 4) {
        R(g, y % 8 ? '#a87444' : '#9a6a3d', 0, y, 16, 4);
        R(g, '#6e4a2a', 0, y + 3, 16, 1);
      }
      R(g, '#5c3b22', 0, 0, 2, 32);
      R(g, '#5c3b22', 14, 0, 2, 32);
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */
export const ROOFS = {
  teal: { base: '#3f8f8a', dark: '#2a6662', light: '#62b3a8' },
  navy: { base: '#3d5ca6', dark: '#2a4280', light: '#5d7ec6' },
  crimson: { base: '#b84a3c', dark: '#8a3229', light: '#d86c54' },
  slate: { base: '#5a6474', dark: '#3f4756', light: '#7d8898' },
  terracotta: { base: '#cf6d3a', dark: '#9e4f28', light: '#e99257' },
  purple: { base: '#7a52a3', dark: '#573a7d', light: '#9a74c2' },
  gold: { base: '#d39b2d', dark: '#a2731c', light: '#ecc25a' },
};

function wall(g, style, x, y, w, h, rnd) {
  if (style === 'wood') {
    for (let r = 0; r < h; r += 4) {
      R(g, r % 8 ? '#b47a48' : '#c08552', x, y + r, w, 4);
      R(g, '#8a5634', x, y + r + 3, w, 1);
      const j = x + 4 + Math.floor(rnd() * (w - 8));
      R(g, '#8a5634', j, y + r, 1, 3);
    }
    R(g, '#6e4527', x, y, 2, h);
    R(g, '#6e4527', x + w - 2, y, 2, h);
  } else if (style === 'stone' || style === 'marble') {
    const base = style === 'marble' ? '#e2dccd' : '#b9b2a6';
    const mortar = style === 'marble' ? '#bdb5a3' : '#948d82';
    R(g, base, x, y, w, h);
    for (let r = 0, row = 0; r < h; r += 5, row++) {
      R(g, mortar, x, y + r + 4, w, 1);
      for (let c = row % 2 ? 4 : 0; c < w; c += 9) {
        R(g, mortar, x + c, y + r, 1, 4);
        const v = rnd();
        if (v < 0.25) R(g, shade(base, 0.12), x + c + 1, y + r, 7, 4);
        else if (v > 0.85) R(g, shade(base, -0.07), x + c + 1, y + r, 7, 4);
      }
    }
  } else {
    // plaster with timber frame
    R(g, '#efe3c6', x, y, w, h);
    R(g, '#f7eedb', x + 2, y + 2, w - 4, 1);
    R(g, '#7a5236', x, y, 2, h);
    R(g, '#7a5236', x + w - 2, y, 2, h);
    R(g, '#7a5236', x, y, w, 2);
  }
}

function windowAt(g, x, y, roof, warm) {
  R(g, '#4a3426', x, y, 12, 12);
  R(g, warm ? '#ffd98a' : '#9fd6ef', x + 1, y + 1, 10, 10);
  R(g, warm ? '#f4b95c' : '#73b5db', x + 1, y + 6, 10, 5);
  R(g, '#4a3426', x + 6, y + 1, 1, 10);
  R(g, '#4a3426', x + 1, y + 6, 10, 1);
  R(g, '#ffffff', x + 2, y + 2, 2, 1);
  R(g, roof.dark, x - 1, y + 12, 14, 3);
  R(g, roof.base, x - 1, y + 12, 14, 1);
  const f = ['#e2524a', '#f0d04c', '#f3f0e8', '#e57db2'];
  for (let i = 0; i < 6; i++) R(g, f[i % f.length], x + i * 2 + 1, y + 11, 1, 1);
}

function roof(g, pal, W, RH, rnd) {
  for (let y = 0; y < RH; y++) {
    const inset = y < 3 ? 3 - y : 0;
    R(g, pal.base, inset, y, W - inset * 2, 1);
  }
  for (let y = 5, row = 0; y < RH - 4; y += 5, row++) {
    R(g, pal.dark, 0, y + 4, W, 1);
    for (let x = (row % 2) * 5; x < W; x += 10) {
      R(g, pal.dark, x, y, 1, 4);
      R(g, pal.light, x + 1, y, 4, 1);
    }
    if (rnd() < 0.5) R(g, pal.light, 4 + Math.floor(rnd() * (W - 10)), y + 1, 3, 1);
  }
  R(g, pal.light, 3, 0, W - 6, 2);
  R(g, pal.dark, 1, 3, W - 2, 1);
  R(g, pal.dark, 0, RH - 3, W, 3);
  R(g, shade(pal.dark, -0.3), 0, RH - 1, W, 1);
}

export function makeBuilding(def) {
  const rnd = mulberry32(def.w * 31 + def.h * 7 + def.icon.length);
  const W = def.w * T;
  const H = def.h * T;
  const pal = ROOFS[def.roof];
  const RH = Math.round(H * 0.5);
  const doorW = 14;
  const doorH = 20;
  const doorX = Math.round(W / 2 - doorW / 2);
  const doorY = H - doorH;
  const info = { chimney: null };

  const c = sprite(W, H, (g) => {
    const wx = 3;
    const ww = W - 6;
    wall(g, def.wall, wx, RH - 2, ww, H - RH + 2, rnd);
    // Foundation
    R(g, '#86807a', wx - 1, H - 4, ww + 2, 4);
    R(g, '#a39d95', wx - 1, H - 4, ww + 2, 1);
    for (let x = wx + 3; x < wx + ww; x += 7) R(g, '#6b665f', x, H - 3, 1, 3);
    // Eave shadow
    g.fillStyle = 'rgba(25,16,35,0.28)';
    g.fillRect(wx, RH, ww, 3);

    // Windows either side of the door
    const winY = RH + Math.max(4, Math.round((H - RH - 26) / 2));
    const spaceL = doorX - wx - 4;
    const n = Math.max(1, Math.floor(spaceL / 22));
    for (let i = 0; i < n; i++) {
      const cx = wx + Math.round(((i + 0.5) * spaceL) / n) + 2;
      windowAt(g, cx - 6, winY, pal, def.warm);
      windowAt(g, W - cx - 6, winY, pal, def.warm);
    }

    // Door
    R(g, '#3d281a', doorX - 1, doorY - 1, doorW + 2, doorH + 1);
    R(g, '#8a5a34', doorX, doorY, doorW, doorH);
    R(g, '#3d281a', doorX - 1, doorY - 1, 3, 2);
    R(g, '#3d281a', doorX + doorW - 2, doorY - 1, 3, 2);
    for (let x = doorX + 3; x < doorX + doorW; x += 4) R(g, '#6e4527', x, doorY + 1, 1, doorH - 1);
    R(g, '#a8744a', doorX + 1, doorY + 1, doorW - 2, 1);
    R(g, '#f0c550', doorX + doorW - 4, doorY + 10, 2, 2);
    R(g, '#c9c2b6', doorX - 2, H - 2, doorW + 4, 2);

    // Sign plaque with icon
    const sx = Math.round(W / 2 - 8);
    const sy = Math.max(RH + 2, doorY - 13);
    R(g, '#3d281a', sx - 1, sy - 1, 18, 13);
    R(g, '#e3c48a', sx, sy, 16, 11);
    R(g, '#f2dcae', sx, sy, 16, 1);
    drawIcon(g, def.icon, sx + 4, sy + 2, '#4a2f1c');

    // Roof
    roof(g, pal, W, RH, rnd);

    if (def.gable) {
      const gw = 18;
      const apex = 2;
      const base = RH - 3;
      const cx = Math.round(W / 2);
      for (let y = apex; y < base; y++) {
        const hw = Math.round(((y - apex + 1) / (base - apex)) * gw);
        R(g, pal.dark, cx - hw - 2, y, hw * 2 + 4, 1);
        R(g, def.wall === 'wood' ? '#c08552' : '#efe3c6', cx - hw, y, hw * 2, 1);
      }
      R(g, pal.light, cx - 1, apex - 1, 2, 1);
      const wy = Math.round((apex + base) / 2) + 2;
      ellipse(g, '#4a3426', cx, wy, 4, 4);
      ellipse(g, def.warm ? '#ffd98a' : '#9fd6ef', cx, wy, 3, 3);
      R(g, '#4a3426', cx, wy - 3, 1, 7);
      R(g, '#4a3426', cx - 3, wy, 7, 1);
    }

    if (def.chimney) {
      const cx = W - 26;
      R(g, '#7d4a3a', cx, -1, 9, 13);
      R(g, '#9a5d48', cx + 1, -1, 3, 13);
      R(g, '#5c3328', cx - 1, -1, 11, 2);
      for (let y = 3; y < 12; y += 3) R(g, '#5c3328', cx, y, 9, 1);
      info.chimney = { x: cx + 5, y: -1 };
    }
  });
  return { img: c, ...info };
}

/* ------------------------------------------------------------------ */
/* Fountain (4x4 tiles, 3 animation frames)                            */
/* ------------------------------------------------------------------ */
export function makeFountain(frame) {
  return sprite(64, 60, (g) => {
    ellipse(g, '#8f887c', 32, 38, 31, 20);
    ellipse(g, '#b7b0a2', 32, 36, 30, 19);
    ellipse(g, '#d2ccbf', 32, 35, 29, 17);
    ellipse(g, '#3f87bd', 32, 36, 25, 14);
    ellipse(g, '#4f9bd0', 32, 35, 24, 13);
    for (let i = 0; i < 3; i++) {
      const r = 6 + ((frame * 4 + i * 7) % 20);
      g.fillStyle = 'rgba(210,240,255,0.55)';
      const ry = Math.round(r * 0.55);
      for (let a = 0; a < 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        g.fillRect(Math.round(32 + Math.cos(t) * r), Math.round(33 + Math.sin(t) * ry), 1, 1);
      }
    }
    R(g, '#9e978a', 28, 14, 8, 22);
    R(g, '#c9c2b4', 29, 14, 3, 22);
    ellipse(g, '#b7b0a2', 32, 14, 9, 4);
    ellipse(g, '#4f9bd0', 32, 13, 7, 2);
    R(g, '#a9e0fb', 30 + frame, 6, 2, 7);
    R(g, '#d8f3ff', 31, 4, 2, 4);
    R(g, '#8f887c', 1, 38, 1, 4);
    R(g, '#8f887c', 62, 38, 1, 4);
  });
}

/* ------------------------------------------------------------------ */
/* Ground                                                              */
/* ------------------------------------------------------------------ */
export const G = { GRASS: 0, PATH: 1, STONE: 2, WATER: 3, BRIDGE: 4, FOREST: 5 };
const GRASS_TONES = ['#77b354', '#75b152', '#79b556'];
const GRASS_D = '#5e9a45';
const GRASS_L = '#93cb6a';

function grassTile(g, px, py, x, y, forest) {
  const base = forest ? '#4f8a43' : GRASS_TONES[Math.floor(hash(x >> 1, y >> 1, 1) * 3)];
  R(g, base, px, py, T, T);
  const dark = forest ? '#3f7538' : GRASS_D;
  for (let i = 0; i < 3; i++) {
    if (hash(x, y, i + 20) < 0.55) {
      const hx = 1 + Math.floor(hash(x, y, i) * 13);
      const hy = 2 + Math.floor(hash(x, y, i + 9) * 12);
      R(g, dark, px + hx, py + hy, 1, 2);
      R(g, dark, px + hx + 2, py + hy, 1, 2);
      R(g, dark, px + hx + 1, py + hy + 1, 1, 1);
    }
  }
  if (hash(x, y, 40) < 0.4) R(g, forest ? '#5f9a50' : GRASS_L, px + Math.floor(hash(x, y, 41) * 15), py + Math.floor(hash(x, y, 42) * 15), 1, 1);
}

function deco(g, px, py, x, y, kind) {
  if (kind === 1 || kind === 2) {
    const cols = kind === 1 ? ['#e8524a', '#f4f0e6', '#f2c94c'] : ['#e57db2', '#9b7be0', '#f4f0e6'];
    for (let i = 0; i < 4; i++) {
      const fx = px + 2 + Math.floor(hash(x, y, 60 + i) * 11);
      const fy = py + 2 + Math.floor(hash(x, y, 70 + i) * 11);
      const c = cols[Math.floor(hash(x, y, 80 + i) * 3)];
      R(g, '#4f8a3c', fx + 1, fy + 2, 1, 2);
      R(g, c, fx, fy + 1, 3, 1);
      R(g, c, fx + 1, fy, 1, 3);
      R(g, '#f6d65a', fx + 1, fy + 1, 1, 1);
    }
  } else if (kind === 3) {
    for (let i = 0; i < 3; i++) {
      const fx = px + 2 + Math.floor(hash(x, y, 90 + i) * 10);
      const fy = py + 4 + Math.floor(hash(x, y, 95 + i) * 8);
      R(g, '#4f8a3c', fx, fy, 1, 4);
      R(g, '#5e9a45', fx + 2, fy - 1, 1, 5);
      R(g, '#6eaa4e', fx + 4, fy + 1, 1, 3);
    }
  } else if (kind === 4) {
    for (let i = 0; i < 3; i++) {
      const fx = px + 2 + Math.floor(hash(x, y, 100 + i) * 12);
      const fy = py + 2 + Math.floor(hash(x, y, 105 + i) * 12);
      R(g, '#a9a49a', fx, fy, 2, 1);
      R(g, '#8a857c', fx, fy + 1, 2, 1);
    }
  }
}

export function paintGround(world, frame) {
  const { W, H, ground, deco: decoMap } = world;
  const c = makeCanvas(W * T, H * T);
  const g = c.getContext('2d');
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? G.FOREST : ground[y * W + x]);
  const walkable = (t) => t === G.PATH || t === G.STONE || t === G.BRIDGE;
  const landish = (t) => t !== G.WATER && t !== G.BRIDGE;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = at(x, y);
      const px = x * T;
      const py = y * T;
      if (t === G.GRASS || t === G.FOREST) {
        grassTile(g, px, py, x, y, t === G.FOREST);
        if (decoMap[y * W + x]) deco(g, px, py, x, y, decoMap[y * W + x]);
        // Banks next to water
        if (at(x, y + 1) === G.WATER) {
          R(g, '#8a6a44', px, py + 13, T, 3);
          R(g, '#6e5233', px, py + 15, T, 1);
          R(g, '#a5845a', px, py + 13, T, 1);
        }
        if (at(x, y - 1) === G.WATER) R(g, '#e3cf94', px, py, T, 2);
        if (at(x - 1, y) === G.WATER) R(g, '#e3cf94', px, py, 2, T);
        if (at(x + 1, y) === G.WATER) R(g, '#e3cf94', px + 14, py, 2, T);
      } else if (t === G.PATH || t === G.STONE) {
        const stone = t === G.STONE;
        const base = stone ? '#c3bba9' : '#d6b47b';
        R(g, base, px, py, T, T);
        if (stone) {
          for (let r = 0; r < 4; r++) {
            R(g, '#a59d8c', px, py + r * 4 + 3, T, 1);
            const off = (y * 4 + r) % 2 ? 4 : 0;
            for (let vx = off; vx < T; vx += 8) {
              R(g, '#a59d8c', px + vx, py + r * 4, 1, 3);
              const v = hash(x * 4 + vx, y * 4 + r, 7);
              if (v < 0.22) R(g, '#d3ccbc', px + vx + 1, py + r * 4, 7, 3);
              else if (v > 0.88) R(g, '#b5ad9b', px + vx + 1, py + r * 4, 7, 3);
            }
          }
        } else {
          for (let i = 0; i < 7; i++) {
            const sx = Math.floor(hash(x, y, i + 3) * 16);
            const sy = Math.floor(hash(x, y, i + 13) * 16);
            R(g, i % 3 ? '#c39d63' : '#e4c891', px + sx, py + sy, i % 2 ? 2 : 1, 1);
          }
        }
        const edgeC = stone ? '#8f8776' : '#ad8a55';
        const grassC = GRASS_TONES[0];
        const nN = !walkable(at(x, y - 1)) && landish(at(x, y - 1));
        const nS = !walkable(at(x, y + 1)) && landish(at(x, y + 1));
        const nW = !walkable(at(x - 1, y)) && landish(at(x - 1, y));
        const nE = !walkable(at(x + 1, y)) && landish(at(x + 1, y));
        for (let i = 0; i < T; i++) {
          const d1 = 1 + (hash(px + i, py, 3) > 0.6 ? 1 : 0);
          const d2 = 1 + (hash(px + i, py + 15, 3) > 0.6 ? 1 : 0);
          if (nN) {
            R(g, grassC, px + i, py, 1, d1);
            R(g, edgeC, px + i, py + d1, 1, 1);
          }
          if (nS) {
            R(g, grassC, px + i, py + T - d2, 1, d2);
            R(g, edgeC, px + i, py + T - d2 - 1, 1, 1);
          }
          if (nW) {
            R(g, grassC, px, py + i, d1, 1);
            R(g, edgeC, px + d1, py + i, 1, 1);
          }
          if (nE) {
            R(g, grassC, px + T - d2, py + i, d2, 1);
            R(g, edgeC, px + T - d2 - 1, py + i, 1, 1);
          }
        }
        const corner = (cx, cy, sx, sy) => {
          for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) R(g, grassC, cx + sx * k, cy + sy * j, 1, 1);
        };
        if (nN && nW) corner(px, py, 1, 1);
        if (nN && nE) corner(px + 15, py, -1, 1);
        if (nS && nW) corner(px, py + 15, 1, -1);
        if (nS && nE) corner(px + 15, py + 15, -1, -1);
      } else if (t === G.WATER) {
        R(g, '#4a9bd1', px, py, T, T);
        if (hash(x >> 1, y >> 1, 5) < 0.5) R(g, '#4594cb', px, py, T, T);
        const land = (t2) => t2 !== G.WATER && t2 !== G.BRIDGE;
        if (land(at(x, y - 1))) {
          R(g, '#2f6f9e', px, py, T, 3);
          R(g, '#3c84b8', px, py + 3, T, 1);
        }
        const foam = '#d4f0fb';
        const wc = (cx, cy, sx, sy) => {
          for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) R(g, '#e3cf94', cx + sx * k, cy + sy * j, 1, 1);
        };
        const lN = land(at(x, y - 1));
        const lS = land(at(x, y + 1));
        const lW = land(at(x - 1, y));
        const lE = land(at(x + 1, y));
        if (land(at(x, y + 1))) for (let i = 0; i < T; i += 3) R(g, foam, px + ((i + frame) % T), py + 14, 2, 1);
        if (land(at(x - 1, y))) for (let i = 0; i < T; i += 4) R(g, foam, px + 1, py + ((i + frame * 2) % T), 1, 2);
        if (land(at(x + 1, y))) for (let i = 0; i < T; i += 4) R(g, foam, px + 14, py + ((i + frame * 2 + 2) % T), 1, 2);
        if (lN && lW) wc(px, py, 1, 1);
        if (lN && lE) wc(px + 15, py, -1, 1);
        if (lS && lW) wc(px, py + 15, 1, -1);
        if (lS && lE) wc(px + 15, py + 15, -1, -1);
        for (let i = 0; i < 2; i++) {
          if (hash(x, y, 30 + i) < 0.5) {
            const hx = Math.floor(hash(x, y, 33 + i) * 12);
            const hy = 4 + Math.floor(hash(x, y, 36 + i) * 9);
            R(g, '#a6dcf5', px + ((hx + frame * 2) % 13), py + hy, 3, 1);
          }
        }
      } else if (t === G.BRIDGE) {
        R(g, '#3c86bd', px, py, T, T);
        for (let i = 0; i < T; i += 4) {
          R(g, (x * 4 + i) % 8 ? '#a87444' : '#b98250', px + i, py, 4, T);
          R(g, '#6e4a2a', px + i + 3, py, 1, T);
        }
        R(g, '#d3a46c', px, py + 1, T, 1);
        if (at(x, y - 1) !== G.BRIDGE) {
          R(g, '#6b4429', px, py, T, 3);
          R(g, '#9a6a3d', px, py, T, 1);
          R(g, '#4a2e1b', px + 1, py - 4, 2, 6);
        }
        if (at(x, y + 1) !== G.BRIDGE) {
          R(g, '#6b4429', px, py + 13, T, 3);
          R(g, '#9a6a3d', px, py + 13, T, 1);
          R(g, '#4a2e1b', px, py + 16, T, 1);
        }
      }
    }
  }
  return c;
}

/* Soft cloud shadow, used as a drifting overlay */
export function makeCloud(seed) {
  const rnd = mulberry32(seed);
  const c = makeCanvas(220, 120);
  const g = c.getContext('2d');
  g.fillStyle = '#0a1a10';
  for (let i = 0; i < 7; i++) {
    const cx = 50 + rnd() * 120;
    const cy = 45 + rnd() * 30;
    const r = 22 + rnd() * 26;
    g.beginPath();
    g.ellipse(cx, cy, r * 1.3, r * 0.8, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}
