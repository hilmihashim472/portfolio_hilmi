// Village layout. Everything is placed by hand on a 64x48 tile grid, with
// seeded randomness only for natural scatter (trees, flowers, rocks).
import { G, T, mulberry32, hash } from './art.js';

export const W = 64;
export const H = 48;

export const BUILDINGS = [
  { id: 'about', name: "Hilmi's House", x: 6, y: 16, w: 7, h: 6, roof: 'teal', wall: 'plaster', icon: 'house', chimney: true, gable: true, warm: true },
  { id: 'education', name: 'The Academy', x: 13, y: 5, w: 11, h: 7, roof: 'navy', wall: 'stone', icon: 'cap', gable: true },
  { id: 'experience', name: 'Guild Hall', x: 32, y: 5, w: 9, h: 7, roof: 'crimson', wall: 'wood', icon: 'case', chimney: true, warm: true },
  { id: 'skills', name: 'The Forge', x: 32, y: 30, w: 7, h: 6, roof: 'slate', wall: 'stone', icon: 'hammer', chimney: true, warm: true },
  { id: 'contact', name: 'Post Office', x: 16, y: 30, w: 7, h: 6, roof: 'terracotta', wall: 'plaster', icon: 'mail' },
  { id: 'projects', name: 'Gallery', x: 53, y: 15, w: 7, h: 6, roof: 'purple', wall: 'plaster', icon: 'frame', gable: true },
  { id: 'achievements', name: 'Trophy Hall', x: 53, y: 29, w: 7, h: 6, roof: 'gold', wall: 'marble', icon: 'trophy' },
];
for (const b of BUILDINGS) {
  b.doorX = b.x + Math.floor(b.w / 2);
  b.doorY = b.y + b.h - 1;
}

export const SPAWN = { x: 29 * T + 8, y: 29 * T + 12 };

export const NPCS = [
  {
    id: 'guide',
    name: 'Mak Long',
    tx: 31, ty: 29, dir: 'left', wander: 0,
    pal: { hair: '#3a2a20', scarf: '#2f8a76', skin: '#d9a173', top: '#e0b25a', inner: '#7a4f2e', pants: '#4c3a5e', shoes: '#2a2230' },
    lines: [
      'Welcome to Hilmi Village, traveller. Every building here holds a piece of Hilmi\'s story.',
      'Walk with WASD or the arrow keys, or just click where you want to go. Press E or Space to talk and to enter doors.',
      'Seven places to discover. Press M for the map, and you can fast travel from there if you are in a hurry.',
    ],
  },
  {
    id: 'scholar',
    name: 'Professor Lim',
    tx: 25, ty: 12, dir: 'down', wander: 2,
    pal: { hair: '#d8d2c4', skin: '#efc497', top: '#3f5ea8', inner: '#f0ead8', pants: '#2b3045', shoes: '#1d1a22' },
    lines: [
      'Hilmi studied right here. A Bachelor of Information Technology with honours, and the Dean\'s List three times over.',
      'Before that he trained as a civil engineer. That is why his code has such good foundations.',
    ],
  },
  {
    id: 'smith',
    name: 'Rahman the Smith',
    tx: 40, ty: 34, dir: 'left', wander: 1,
    pal: { hair: '#1f1d22', skin: '#b97a4f', top: '#6b4a32', inner: '#d9d2c4', pants: '#3a3540', shoes: '#1d1a22' },
    lines: [
      'Every tool Hilmi works with is forged inside. JavaScript, Python, SQL, C# and more.',
      'He even built an automation out of n8n and OpenAI that cut support work by forty percent. Fine craftsmanship.',
    ],
  },
  {
    id: 'fisher',
    name: 'Old Pak Din',
    tx: 11, ty: 40, dir: 'left', wander: 0,
    pal: { hair: '#8a8a8a', hat: '#d9b45f', skin: '#c98d5e', top: '#4f7d5a', inner: '#e8e2d0', pants: '#3d4a5c', shoes: '#2a2230' },
    lines: [
      'Shh. The fish are almost biting.',
      'If you want to reach Hilmi, the Post Office is just north of here. Much faster than waiting on these fish.',
    ],
  },
  {
    id: 'curator',
    name: 'Curator Aisyah',
    tx: 50, ty: 21, dir: 'down', wander: 2,
    pal: { hair: '#3a2a20', scarf: '#8a5bb5', skin: '#e8b98d', top: '#efe7d4', inner: '#8a5bb5', pants: '#3b3150', shoes: '#2a2230' },
    lines: [
      'The Gallery holds Hilmi\'s projects, including the very village you are standing in.',
      'It was built from scratch in plain JavaScript. No game engine, every pixel drawn in code.',
    ],
  },
  {
    id: 'kid',
    name: 'Adik',
    tx: 24, ty: 28, dir: 'down', wander: 4,
    pal: { hair: '#2a2024', skin: '#d9a173', top: '#e0604a', inner: '#f2c94c', pants: '#3b5ca8', shoes: '#f2f2f2' },
    lines: [
      'Race you to the fountain! ... Okay, you win.',
      'My big brother says the Trophy Hall is across the river. You have to take the bridge though, I tried swimming.',
    ],
  },
  {
    id: 'postie',
    name: 'Postmaster Wei',
    tx: 24, ty: 34, dir: 'down', wander: 1,
    pal: { hair: '#2b2b30', hat: '#c9433a', skin: '#efc497', top: '#2f5fa0', inner: '#f2c94c', pants: '#2b3045', shoes: '#1d1a22' },
    lines: ['Letters for Hilmi go through here. He reads every one, and he is quick to reply.'],
  },
];

export const SIGNS = [
  {
    tx: 25, ty: 27, kind: 'sign',
    title: 'Crossroads',
    lines: ['North: The Academy and Guild Hall.  West: Hilmi\'s House.  South: The Forge and Post Office.  East, across the river: Gallery and Trophy Hall.'],
  },
  {
    tx: 49, ty: 23, kind: 'sign',
    title: 'East Bank',
    lines: ['East Bank. Gallery to the north, Trophy Hall to the south.'],
  },
  {
    tx: 25, ty: 9, kind: 'board',
    title: 'Notice Board',
    lines: ['NOTICE: Hilmi Hashim is open to new roles and collaborations. Enquire at the Post Office, south of the fountain.'],
  },
];

export function buildWorld() {
  const ground = new Uint8Array(W * H);
  const solid = new Uint8Array(W * H);
  const reserved = new Uint8Array(W * H);
  const decoMap = new Uint8Array(W * H);
  const rnd = mulberry32(1234);
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, t) => inb(x, y) && (ground[y * W + x] = t);
  const get = (x, y) => (inb(x, y) ? ground[y * W + x] : G.FOREST);
  const rect = (x, y, w, h, t) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t);
  };

  // Forest border with an irregular inner edge
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const e = Math.min(x, y, W - 1 - x, H - 1 - y);
      const thick = 2 + Math.floor(hash(x >> 1, y >> 1, 77) * 2.2);
      if (e < thick) set(x, y, G.FOREST);
    }
  }

  // River
  const rx = (y) => 45 + Math.round(1.6 * Math.sin(y * 0.22) + 0.8 * Math.sin(y * 0.53 + 1));
  // Keep the river straight where the bridges cross it
  const riverX = (y) => (y >= 12 && y <= 15 ? rx(13) : y >= 23 && y <= 26 ? rx(24) : rx(y));
  for (let y = 0; y < H; y++) {
    const cx = riverX(y);
    for (let x = cx - 1; x <= cx + 1; x++) set(x, y, G.WATER);
  }

  // Pond
  const blobs = [[8, 40, 3.6, 2.6], [5.5, 38.6, 2.4, 1.8], [9.8, 42.2, 2.6, 1.6], [6, 42, 2, 1.5]];
  for (let y = 35; y < 46; y++) {
    for (let x = 2; x < 14; x++) {
      const inside = blobs.some(([cx, cy, ax, ay]) => ((x + 0.5 - cx) / ax) ** 2 + ((y + 0.5 - cy) / ay) ** 2 <= 1);
      if (inside) set(x, y, G.WATER);
    }
  }

  // Roads
  const road = (x, y, w, h) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) set(i, j, get(i, j) === G.WATER ? G.BRIDGE : G.PATH);
  };
  road(4, 24, 55, 2); // main west-east
  road(28, 13, 2, 26); // main north-south
  road(12, 13, 41, 2); // north avenue
  road(13, 37, 28, 2); // south avenue
  road(51, 13, 2, 26); // east lane
  road(51, 37, 7, 2); // east avenue

  // Plaza
  for (let y = 18; y < 32; y++) {
    for (let x = 22; x < 37; x++) {
      const dx = x + 0.5 - 29;
      const dy = y + 0.5 - 25;
      if (dx * dx + dy * dy <= 5.4 * 5.4) set(x, y, G.STONE);
    }
  }

  // Buildings: footprint is solid, door path leads to the nearest road
  for (const b of BUILDINGS) {
    rect(b.x, b.y, b.w, b.h, G.GRASS);
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) solid[j * W + i] = 1;
    for (let j = b.y - 1; j <= b.y + b.h + 1; j++) for (let i = b.x - 1; i <= b.x + b.w; i++) inb(i, j) && (reserved[j * W + i] = 1);
    let y = b.doorY + 1;
    while (inb(b.doorX, y) && get(b.doorX, y) !== G.PATH && y < b.doorY + 6) set(b.doorX, y++, G.PATH);
  }

  // Solids from terrain, and reserve space around anything walkable
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = get(x, y);
      if (t === G.WATER) solid[y * W + x] = 1;
      if (t !== G.GRASS && t !== G.FOREST) {
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) inb(x + i, y + j) && (reserved[(y + j) * W + x + i] = 1);
      }
    }
  }

  const objects = [];
  const occupy = (x, y, isSolid = true) => {
    reserved[y * W + x] = 1;
    if (isSolid) solid[y * W + x] = 1;
  };
  const prop = (name, tx, ty, opts = {}) => {
    objects.push({ type: 'prop', name, x: tx * T + (opts.ox ?? 8), y: ty * T + (opts.oy ?? 14), flat: !!opts.flat });
    if (!opts.flat) occupy(tx, ty, opts.solid !== false);
  };

  // Fountain
  objects.push({ type: 'fountain', x: 27 * T, y: 23 * T - 12, base: 27 * T });
  for (let j = 24; j <= 26; j++) for (let i = 27; i <= 30; i++) solid[j * W + i] = 1;

  // Interactive signs
  for (const s of SIGNS) {
    prop(s.kind, s.tx, s.ty);
    s.x = s.tx * T + 8;
    s.y = s.ty * T + 14;
  }

  // Plaza furniture
  prop('bench', 24, 21, { ox: 4 });
  prop('bench', 33, 21, { ox: 12 });
  prop('lamp', 23, 23);
  prop('lamp', 34, 23);
  prop('lamp', 23, 27);
  prop('lamp', 34, 27);

  // Street lamps
  [
    [11, 12], [27, 12], [30, 12], [42, 12], [11, 23], [17, 23], [41, 23],
    [27, 35], [30, 36], [14, 36], [50, 26], [53, 23], [50, 36], [26, 18], [31, 18],
  ].forEach(([x, y]) => get(x, y) === G.GRASS && !solid[y * W + x] && prop('lamp', x, y));

  // Building dressing
  prop('pot', 8, 22);
  prop('pot', 11, 22);
  prop('barrel', 31, 33);
  prop('barrel', 31, 34);
  prop('crate', 39, 32);
  prop('anvil', 39, 35);
  prop('mailbox', 23, 32);
  prop('pot', 52, 20);
  prop('pot', 60, 20);
  prop('pot', 55, 35, { ox: 3 });
  prop('pot', 57, 35, { ox: 13 });
  prop('bench', 15, 15, { ox: 12 });
  prop('crate', 41, 9);
  prop('barrel', 41, 10);

  // Garden beside the house
  for (let x = 13; x <= 16; x++) {
    prop('fenceH', x, 17, { oy: 9 });
    prop('fenceH', x, 22, { oy: 9 });
  }
  for (let y = 18; y <= 21; y++) for (let x = 13; x <= 16; x++) {
    occupy(x, y, false);
    decoMap[y * W + x] = (x + y) % 2 ? 1 : 2;
  }
  for (let y = 18; y <= 21; y++) {
    occupy(16, y);
    objects.push({ type: 'prop', name: 'fenceV', x: 16 * T + 14, y: y * T + 16 });
  }
  objects.push({ type: 'tree', kind: 'blossom', seed: 5, x: 14 * T + 8, y: 20 * T + 12 });
  occupy(14, 20);

  // Pond dressing
  prop('dock', 11, 39, { flat: true, ox: 8, oy: 32 });
  solid[39 * W + 11] = 0;
  solid[40 * W + 11] = 0;
  prop('boat', 8, 41, { flat: true, ox: 8, oy: 12 });
  [[5, 39], [9, 38], [6, 42], [10, 43]].forEach(([x, y]) => objects.push({ type: 'prop', name: 'lily', x: x * T + 8, y: y * T + 8, flat: true }));

  for (const n of NPCS) reserved[n.ty * W + n.tx] = 1;

  // Forest trees
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (get(x, y) !== G.FOREST || reserved[y * W + x]) continue;
      if (hash(x, y, 5) < 0.12) continue;
      const pine = hash(x, y, 6) < 0.45;
      objects.push({
        type: 'tree',
        kind: pine ? 'pine' : hash(x, y, 8) < 0.5 ? 'deep' : 'green',
        seed: (x * 31 + y * 17) % 12,
        x: x * T + 8 + Math.round((hash(x, y, 9) - 0.5) * 6),
        y: y * T + 13 + Math.round((hash(x, y, 10) - 0.5) * 4),
      });
      solid[y * W + x] = 1;
    }
  }

  // Scatter: trees, bushes, rocks, flowers
  for (let y = 3; y < H - 3; y++) {
    for (let x = 3; x < W - 3; x++) {
      const i = y * W + x;
      if (get(x, y) !== G.GRASS || reserved[i] || solid[i]) continue;
      const r = rnd();
      if (r < 0.085) {
        const kind = rnd() < 0.08 ? 'autumn' : rnd() < 0.3 ? 'pine' : 'green';
        objects.push({ type: 'tree', kind, seed: Math.floor(rnd() * 12), x: x * T + 8, y: y * T + 13 });
        occupy(x, y);
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) reserved[(y + j) * W + x + k] = 1;
      } else if (r < 0.11) {
        prop('bush', x, y, { oy: 13 });
        objects[objects.length - 1].seed = Math.floor(rnd() * 6);
      } else if (r < 0.122) {
        prop('rock', x, y, { oy: 12 });
        objects[objects.length - 1].seed = Math.floor(rnd() * 6);
      } else if (r < 0.2) {
        decoMap[i] = rnd() < 0.5 ? 1 : 2;
      } else if (r < 0.3) {
        decoMap[i] = 3;
      } else if (r < 0.33) {
        decoMap[i] = 4;
      }
    }
  }
  // A few flowers along the roadside even where reserved
  for (let y = 4; y < H - 4; y++) {
    for (let x = 4; x < W - 4; x++) {
      const i = y * W + x;
      if (get(x, y) === G.GRASS && !solid[i] && !decoMap[i] && hash(x, y, 300) < 0.06) decoMap[i] = hash(x, y, 301) < 0.5 ? 1 : 2;
    }
  }

  return { W, H, ground, solid, deco: decoMap, objects, buildings: BUILDINGS, riverX };
}
