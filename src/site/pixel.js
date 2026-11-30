// Pixel helpers for the site: icons, cursors and tiling terrain textures.
// Terrain reuses the RPG's own tile painter so the site and the game match.
import { G, T, ICONS, makeCanvas, paintGround, mulberry32, makeProps } from '../shared/art.js';

export const PIX = {
  ...ICONS,
  sun: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
  moon: ['..####...', '.###.....', '###......', '###......', '###......', '###......', '.###.....', '..####...'],
  menu: ['#######', '.......', '#######', '.......', '#######'],
  close: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
  check: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  arrow: ['....#..', '....##.', '#######', '....##.', '....#..'],
  up: ['..#..', '.###.', '#####', '..#..', '..#..', '..#..'],
  play: ['#....', '##...', '###..', '####.', '###..', '##...', '#....'],
  star: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##'],
  github: ['.#.....#.', '.##...##.', '.#######.', '#########', '##.###.##', '#########', '.#######.', '..#.#.#..'],
  linkedin: ['#########', '#.#######', '#########', '#.##..###', '#.#.##.##', '#.#.##.##', '#.#.##.##', '#########'],
  user: ['..###..', '.#####.', '.#####.', '..###..', '.......', '.#####.', '#######'],
  sword: ['......#', '.....##', '....##.', '#..##..', '.###...', '.##....', '#.#....'],
  gem: ['.#####.', '##...##', '#######', '.#####.', '..###..', '...#...'],
};

export function iconURL(name, color = '#1d1828', px = 4) {
  const rows = PIX[name];
  const w = Math.max(...rows.map((r) => r.length));
  const c = makeCanvas(w * px, rows.length * px);
  const g = c.getContext('2d');
  g.fillStyle = color;
  rows.forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && g.fillRect(i * px, j * px, px, px)));
  return c.toDataURL();
}

// Cursor bitmaps: X outline, W fill
const CURSOR = [
  'X...........', 'XX..........', 'XWX.........', 'XWWX........', 'XWWWX.......', 'XWWWWX......', 'XWWWWWX.....', 'XWWWWWWX....',
  'XWWWWWWWX...', 'XWWWWWXXXX..', 'XWWXWWX.....', 'XWX.XWWX....', 'XX..XWWX....', 'X....XWWX...', '.....XWWX...', '......XX....',
];
const HAND = [
  '....XX......', '...XWWX.....', '...XWWX.....', '...XWWX.....', '...XWWXXX...', '...XWWXWWXX.', 'XX.XWWXWWXWX', 'XWXXWWWWWXWX',
  'XWWXWWWWWWWX', '.XWWWWWWWWWX', '..XWWWWWWWWX', '..XWWWWWWWX.', '...XWWWWWWX.', '...XWWWWWX..', '....XXXXXX..',
];
function bitmapURL(rows, px = 2) {
  const c = makeCanvas(rows[0].length * px, rows.length * px);
  const g = c.getContext('2d');
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      g.fillStyle = ch === 'X' ? '#1d1828' : '#ffffff';
      g.fillRect(i * px, j * px, px, px);
    }),
  );
  return c.toDataURL();
}

function terrain(type, n, decoRate) {
  const N = n + 2;
  const ground = new Uint8Array(N * N).fill(type);
  const deco = new Uint8Array(N * N);
  const r = mulberry32(type * 97 + n);
  if (type === G.GRASS) {
    for (let i = 0; i < deco.length; i++) {
      const v = r();
      deco[i] = v < decoRate ? (v < decoRate / 2 ? 1 : 2) : v < decoRate + 0.12 ? 3 : 0;
    }
  }
  const c = paintGround({ W: N, H: N, ground, deco }, 0);
  const out = makeCanvas(n * T, n * T);
  out.getContext('2d').drawImage(c, T, T, n * T, n * T, 0, 0, n * T, n * T);
  return out.toDataURL();
}

function woodFloor() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const r = mulberry32(4);
  const tones = ['#a8703f', '#a26a3a', '#ad7543'];
  for (let y = 0; y < 128; y += 8) {
    g.fillStyle = tones[(y / 8) % 3];
    g.fillRect(0, y, 128, 8);
    g.fillStyle = '#7d5030';
    g.fillRect(0, y + 7, 128, 1);
    g.fillStyle = '#bd8550';
    g.fillRect(0, y, 128, 1);
    const off = (y / 8) % 2 ? 24 : 64;
    for (let x = off; x < 128; x += 80) {
      g.fillStyle = '#6e4527';
      g.fillRect(x, y, 1, 7);
      g.fillRect(x - 3, y + 3, 1, 1);
      g.fillRect(x + 3, y + 3, 1, 1);
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(110,69,39,0.35)';
      g.fillRect(Math.floor(r() * 120), y + 2 + Math.floor(r() * 4), 4 + Math.floor(r() * 6), 1);
    }
  }
  return c.toDataURL();
}

export function installTheme(root = document.documentElement) {
  const props = makeProps();
  const s = root.style;
  s.setProperty('--tex-grass', `url(${terrain(G.GRASS, 8, 0.08)})`);
  s.setProperty('--tex-meadow', `url(${terrain(G.GRASS, 8, 0.2)})`);
  s.setProperty('--tex-dirt', `url(${terrain(G.PATH, 8)})`);
  s.setProperty('--tex-stone', `url(${terrain(G.STONE, 8)})`);
  s.setProperty('--tex-wood', `url(${woodFloor()})`);
  s.setProperty('--fence', `url(${props.fenceH.toDataURL()})`);
  s.setProperty('--ico-check', `url(${iconURL('check', '#ffffff', 2)})`);
  s.setProperty('--cursor', `url(${bitmapURL(CURSOR)}) 0 0, auto`);
  s.setProperty('--cursor-hand', `url(${bitmapURL(HAND)}) 8 0, pointer`);
  document.querySelectorAll('img[data-pix]').forEach((img) => {
    img.src = iconURL(img.dataset.pix, img.dataset.color || '#1d1828', Number(img.dataset.px || 4));
  });
  return props;
}
