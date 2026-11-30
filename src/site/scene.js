// A small living pixel landscape for the hero and the footer.
// Static layers are painted once per resize; clouds, villagers, smoke, birds,
// stars and fireflies are animated on top.
import {
  T, FW, FH, G, makeCanvas, makeCharacter, makeTree, makeBush, makeBuilding, makeProps, paintGround, ellipse, mulberry32,
} from '../shared/art.js';
import { NPCS } from '../shared/world.js';

const PLAYER = { hair: '#3d3b40', skin: '#efc08e', top: '#a9b8c6', inner: '#1d1c22', pants: '#2c3550', shoes: '#1a1820' };
const pal = (id) => NPCS.find((n) => n.id === id).pal;
const SHEETS = {};
const sheet = (key, p) => (SHEETS[key] ||= makeCharacter(p));
const props = makeProps();

const SKY_DAY = ['#5fbcf2', '#6cc4f5', '#7dcdf7', '#8fd6f9', '#a3defa', '#b8e7fb', '#cdeffc'];
const SKY_NIGHT = ['#0d1330', '#121a3d', '#18224a', '#1e2b57', '#253564', '#2d3f70', '#38497a'];

function cloudSprite(seed) {
  const r = mulberry32(seed);
  const w = 44 + Math.floor(r() * 30);
  const c = makeCanvas(w + 8, 26);
  const g = c.getContext('2d');
  const n = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const cx = 10 + Math.round((i * (w - 12)) / (n - 1));
    ellipse(g, '#ffffff', cx, 15 - Math.round(r() * 5), 7 + Math.round(r() * 5), 6 + Math.round(r() * 3));
  }
  ellipse(g, '#ffffff', Math.round(w / 2) + 4, 18, Math.round(w / 2) - 2, 5);
  g.fillStyle = '#d9eefa';
  g.fillRect(6, 21, w - 4, 2);
  return c;
}

const BUILDING_SET = [
  { w: 7, h: 6, roof: 'crimson', wall: 'wood', icon: 'case', chimney: true, warm: true },
  { w: 6, h: 5, roof: 'teal', wall: 'plaster', icon: 'house', chimney: true, gable: true, warm: true },
  { w: 6, h: 5, roof: 'purple', wall: 'plaster', icon: 'frame', gable: true },
  { w: 6, h: 5, roof: 'gold', wall: 'marble', icon: 'trophy' },
  { w: 7, h: 6, roof: 'navy', wall: 'stone', icon: 'cap', gable: true },
];

export class Scene {
  constructor(canvas, cfg) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.cfg = cfg;
    this.night = false;
    this.t = 0;
    this.visible = true;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.clouds = [1, 2, 3, 4, 5].map(cloudSprite);
    this.resize();
    canvas.addEventListener('pointerdown', (e) => this.click(e));
    canvas.addEventListener('pointermove', (e) => {
      canvas.style.cursor = this.hit(e) ? 'var(--cursor-hand)' : '';
    });
    new IntersectionObserver(([en]) => (this.visible = en.isIntersecting)).observe(canvas);
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (this.visible) {
        if (!this.reduced) this.update(dt);
        this.draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  setNight(on) {
    this.night = on;
  }

  resize() {
    const r = this.c.getBoundingClientRect();
    const S = r.width < 900 ? 2 : 3;
    this.S = S;
    this.W = Math.max(60, Math.ceil(r.width / S));
    this.H = Math.max(60, Math.ceil(r.height / S));
    this.c.width = this.W;
    this.c.height = this.H;
    this.build();
  }

  build() {
    const { W, H, cfg } = this;
    const rnd = mulberry32(cfg.seed || 7);
    const rows = cfg.rows;
    this.groundTop = H - rows * T;
    const gt = this.groundTop;

    // Ground tiles using the RPG painter (with a 1 tile margin to avoid edge seams)
    const tw = Math.ceil(W / T) + 2;
    const N = rows + 2;
    const ground = new Uint8Array(tw * N).fill(G.GRASS);
    const deco = new Uint8Array(tw * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < tw; x++) {
        const i = y * tw + x;
        if (cfg.path && (y === 2 || y === 3)) ground[i] = G.PATH;
        else {
          const v = rnd();
          deco[i] = v < 0.12 ? (v < 0.06 ? 1 : 2) : v < 0.24 ? 3 : 0;
        }
      }
    }
    const tiles = paintGround({ W: tw, H: N, ground, deco }, 0);

    // Back layer: hills and distant trees
    const back = makeCanvas(W, H);
    const bg = back.getContext('2d');
    const hill = (base, amp, f1, f2, ph, col, top) => {
      for (let x = 0; x < W; x++) {
        const y = Math.round(base - amp * (0.6 + 0.4 * Math.sin(x * f1 + ph)) - amp * 0.5 * Math.sin(x * f2 + ph * 2));
        bg.fillStyle = col;
        bg.fillRect(x, y, 1, H - y);
        bg.fillStyle = top;
        bg.fillRect(x, y, 1, 1);
      }
    };
    hill(gt - 22, 18, 0.017, 0.043, 1.3, '#a6d88e', '#bfe6a6');
    hill(gt + 2, 14, 0.023, 0.061, 4.1, '#8cc870', '#a6d88e');
    for (let x = 6; x < W; x += 10 + Math.floor(rnd() * 14)) {
      const y = gt - 2 - Math.floor(rnd() * 6);
      bg.fillStyle = '#6aae5a';
      for (let k = 0; k < 9; k++) bg.fillRect(x - Math.floor(k / 2), y - 9 + k, 1 + Math.floor(k / 2) * 2, 1);
    }

    // Front layer: ground, buildings, trees, props
    const front = makeCanvas(W, H);
    const fg = front.getContext('2d');
    fg.drawImage(tiles, T, T, W, rows * T, 0, gt, W, rows * T);
    fg.fillStyle = 'rgba(29,24,40,0.18)';
    fg.fillRect(0, gt, W, 1);

    const items = [];
    this.chimneys = [];
    this.lamps = [];
    const baseY = gt + 13;
    if (cfg.buildings) {
      const minX = W * (cfg.minX(W) ?? 0.5);
      let x = W - 6;
      let k = 0;
      while (true) {
        const def = BUILDING_SET[k % BUILDING_SET.length];
        const bw = def.w * T;
        if (x - bw < minX) break;
        const b = makeBuilding(def);
        const bx = x - bw;
        const by = gt + 14 - def.h * T;
        items.push({ y: gt + 14, draw: () => fg.drawImage(b.img, bx - 1, by - 1) });
        if (b.chimney) this.chimneys.push({ x: bx + b.chimney.x, y: by + b.chimney.y, t: rnd() });
        x = bx - 10 - Math.floor(rnd() * 8);
        const tx = x + 2;
        items.push(this.treeItem(fg, rnd, tx, baseY - 1));
        x -= 18;
        k++;
      }
      // Trees, bushes and lamps on the open (left) side
      for (let tx = 10; tx < x - 8; tx += 26 + Math.floor(rnd() * 26)) {
        if (rnd() < 0.35) {
          this.lamps.push({ x: tx, y: baseY });
          items.push({ y: baseY, draw: () => fg.drawImage(props.lamp, tx - 5, baseY - props.lamp.height + 1) });
        } else items.push(this.treeItem(fg, rnd, tx, baseY));
      }
    } else {
      // Forest edge
      for (let tx = -6; tx < W + 16; tx += 13 + Math.floor(rnd() * 12)) {
        items.push(this.treeItem(fg, rnd, tx, baseY - 6 - Math.floor(rnd() * 6), rnd() < 0.5 ? 'pine' : 'deep'));
      }
      for (let tx = 4; tx < W + 16; tx += 20 + Math.floor(rnd() * 36)) {
        if (rnd() < 0.3) {
          const b = makeBush(Math.floor(rnd() * 6), rnd() < 0.5 ? '#e2524a' : null);
          const by = baseY + 2;
          items.push({ y: by, draw: () => fg.drawImage(b, tx - 9, by - 13) });
        } else items.push(this.treeItem(fg, rnd, tx, baseY + Math.floor(rnd() * 3)));
      }
      [0.2, 0.8].forEach((f) => {
        const lx = Math.round(W * f);
        this.lamps.push({ x: lx, y: gt + 27 });
        items.push({ y: gt + 27, draw: () => fg.drawImage(props.lamp, lx - 5, gt + 27 - props.lamp.height + 1) });
      });
      const bx = Math.round(W * 0.62);
      items.push({ y: gt + 26, draw: () => fg.drawImage(props.bench, bx, gt + 26 - props.bench.height + 1) });
    }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

    // Foreground row: a few bushes and fence pieces along the bottom edge
    const fore = makeCanvas(W, H);
    const fo = fore.getContext('2d');
    if (cfg.path) {
      for (let x = 4; x < W; x += 40 + Math.floor(rnd() * 50)) {
        const yb = gt + 4 * T + 2 + Math.floor(rnd() * 8);
        if (yb > H + 6) continue;
        if (rnd() < 0.5) fo.drawImage(makeBush(Math.floor(rnd() * 6), rnd() < 0.5 ? '#e2524a' : null), x, yb - 13);
        else for (let i = 0; i < 3; i++) fo.drawImage(props.fenceH, x + i * 16, yb - 11);
      }
    }

    this.layers = { back, front, fore, backN: darken(back, 0.55), frontN: darken(front, 0.5), foreN: darken(fore, 0.5) };

    // Walkers
    const laneA = gt + (cfg.path ? 2 * T + 6 : 2 * T + 4);
    const laneB = gt + (cfg.path ? 3 * T + 8 : 2 * T + 14);
    this.chars = (cfg.walkers || []).map((w, i) => ({
      sheet: sheet(w.key, w.key === 'player' ? PLAYER : pal(w.key)),
      x: (W * (0.1 + i * 0.27)) % W,
      y: i % 2 ? laneB : laneA,
      dir: w.dir,
      speed: w.speed,
      anim: rnd() * 4,
      line: w.line,
      name: w.name,
      pause: 0,
    }));
    this.chars.sort((a, b) => a.y - b.y);

    // Sky decorations
    this.stars = Array.from({ length: Math.round((W * gt) / 400) }, () => ({ x: Math.floor(rnd() * W), y: Math.floor(rnd() * gt * 0.85), p: rnd() * 6, b: rnd() < 0.15 }));
    this.cloudPos = this.clouds.map((c, i) => ({ x: rnd() * W, y: 8 + ((i * 37) % Math.max(20, gt * 0.55)), v: 2 + rnd() * 3 }));
    this.birds = [];
    this.smoke = [];
    this.flies = Array.from({ length: 14 }, () => ({ x: rnd() * W, y: gt - 10 + rnd() * rows * T * 0.8, p: rnd() * 10 }));
    this.shooting = null;
    this.draw();
  }

  treeItem(fg, rnd, x, y, kind) {
    const k = kind || (rnd() < 0.3 ? 'pine' : rnd() < 0.12 ? 'autumn' : 'green');
    const img = makeTree(k, Math.floor(rnd() * 12));
    return {
      y,
      draw: () => {
        fg.fillStyle = 'rgba(18,32,22,0.25)';
        ellipse(fg, 'rgba(18,32,22,0.22)', x, y, 9, 2);
        fg.drawImage(img, Math.round(x - img.width / 2), y - img.height + 3);
      },
    };
  }

  update(dt) {
    this.t += dt;
    const { W } = this;
    for (const c of this.cloudPos) {
      c.x += c.v * dt;
      if (c.x > W + 10) c.x = -90;
    }
    for (const ch of this.chars) {
      if (ch.pause > 0) {
        ch.pause -= dt;
        continue;
      }
      ch.x += ch.speed * dt * (ch.dir === 'right' ? 1 : -1);
      ch.anim += dt * ch.speed * 0.36;
      if (ch.x > W + 14) ch.x = -14;
      if (ch.x < -14) ch.x = W + 14;
    }
    for (const ch of this.chimneys) {
      ch.t -= dt;
      if (ch.t <= 0) {
        ch.t = 0.45;
        this.smoke.push({ x: ch.x, y: ch.y, life: 2.6 });
      }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i];
      s.life -= dt;
      s.x += 5 * dt;
      s.y -= 9 * dt;
      if (s.life <= 0) this.smoke.splice(i, 1);
    }
    if (!this.night && this.cfg.birds && this.birds.length < 3 && Math.random() < dt * 0.25) {
      this.birds.push({ x: -10, y: 14 + Math.random() * this.groundTop * 0.4, v: 16 + Math.random() * 10 });
    }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.x += b.v * dt;
      b.y += Math.sin(this.t * 2 + i) * 0.1;
      if (b.x > W + 10) this.birds.splice(i, 1);
    }
    if (this.night && !this.shooting && Math.random() < dt * 0.08) {
      this.shooting = { x: Math.random() * W * 0.7 + W * 0.2, y: 6 + Math.random() * 30, life: 0.8 };
    }
    if (this.shooting) {
      this.shooting.x -= 120 * dt;
      this.shooting.y += 50 * dt;
      this.shooting.life -= dt;
      if (this.shooting.life <= 0) this.shooting = null;
    }
  }

  draw() {
    const { g, W, H, night, t } = this;
    const gt = this.groundTop;
    g.imageSmoothingEnabled = false;
    const sky = night ? SKY_NIGHT : SKY_DAY;
    const band = Math.ceil(gt / sky.length);
    sky.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, i * band, W, band + 1);
    });
    g.fillRect(0, gt, W, H - gt);

    if (night) {
      for (const s of this.stars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + s.p));
        g.fillStyle = `rgba(255,248,220,${a})`;
        g.fillRect(s.x, s.y, 1, 1);
        if (s.b) {
          g.fillRect(s.x - 1, s.y, 3, 1);
          g.fillRect(s.x, s.y - 1, 1, 3);
        }
      }
      if (this.shooting) {
        const s = this.shooting;
        for (let i = 0; i < 10; i++) {
          g.fillStyle = `rgba(255,250,230,${(1 - i / 10) * s.life})`;
          g.fillRect(Math.round(s.x + i * 2.4), Math.round(s.y - i), 1, 1);
        }
      }
    }

    // Sun or moon
    const sx = Math.round(W * (this.cfg.sunX ?? 0.82));
    const sy = Math.round(Math.min(gt * 0.3, 46));
    if (night) {
      ellipse(g, 'rgba(255,240,200,0.08)', sx, sy, 22);
      ellipse(g, '#f3ecd2', sx, sy, 11);
      ellipse(g, SKY_NIGHT[1], sx + 6, sy - 3, 9);
    } else {
      ellipse(g, 'rgba(255,240,170,0.25)', sx, sy, 22);
      ellipse(g, 'rgba(255,236,150,0.35)', sx, sy, 17);
      ellipse(g, '#ffe07a', sx, sy, 12);
      ellipse(g, '#fff2b3', sx - 3, sy - 3, 6);
    }

    g.globalAlpha = night ? 0.35 : 1;
    this.cloudPos.forEach((c, i) => g.drawImage(this.clouds[i], Math.round(c.x), Math.round(c.y)));
    g.globalAlpha = 1;

    for (const b of this.birds) {
      const up = Math.floor(t * 6 + b.x) % 2;
      g.fillStyle = '#2c3550';
      const x = Math.round(b.x);
      const y = Math.round(b.y);
      g.fillRect(x, y, 1, 1);
      g.fillRect(x - 1, y - up, 1, 1);
      g.fillRect(x + 1, y - up, 1, 1);
      g.fillRect(x - 2, y - 1 + up, 1, 1);
      g.fillRect(x + 2, y - 1 + up, 1, 1);
    }

    const L = this.layers;
    g.drawImage(night ? L.backN : L.back, 0, 0);
    g.drawImage(night ? L.frontN : L.front, 0, 0);

    if (night) {
      for (const l of this.lamps) {
        const f = 1 + Math.sin(t * 9 + l.x) * 0.04;
        ellipse(g, 'rgba(255,214,120,0.10)', l.x, l.y - 24, Math.round(18 * f), Math.round(14 * f));
        ellipse(g, 'rgba(255,214,120,0.14)', l.x, l.y - 24, 9, 7);
        ellipse(g, 'rgba(255,214,120,0.12)', l.x, l.y + 1, 12, 3);
      }
    }

    for (const s of this.smoke) {
      const a = Math.max(0, s.life / 2.6);
      const sz = Math.round(2 + (1 - a) * 4);
      g.fillStyle = night ? `rgba(160,170,200,${a * 0.4})` : `rgba(255,255,255,${a * 0.75})`;
      g.fillRect(Math.round(s.x - sz / 2), Math.round(s.y - sz / 2), sz, sz);
    }

    for (const ch of this.chars) {
      const moving = ch.pause <= 0 && !this.reduced;
      const fr = moving ? Math.floor(ch.anim) % 4 : 0;
      const row = ch.dir === 'right' ? 2 : 1;
      ellipse(g, 'rgba(18,32,22,0.25)', Math.round(ch.x), Math.round(ch.y + 2), 5, 1);
      g.drawImage(ch.sheet, fr * FW, row * FH, FW, FH, Math.round(ch.x - FW / 2), Math.round(ch.y - 20), FW, FH);
    }

    g.drawImage(night ? L.foreN : L.fore, 0, 0);

    if (night) {
      for (const f of this.flies) {
        const a = Math.max(0, Math.sin(t * 2 + f.p));
        if (a < 0.1) continue;
        g.fillStyle = `rgba(230,255,140,${a})`;
        g.fillRect(Math.round(f.x + Math.sin(t * 0.7 + f.p) * 6), Math.round(f.y + Math.cos(t * 0.9 + f.p) * 4), 1, 1);
      }
    }
  }

  hit(e) {
    const r = this.c.getBoundingClientRect();
    const ux = ((e.clientX - r.left) / r.width) * this.W;
    const uy = ((e.clientY - r.top) / r.height) * this.H;
    return this.chars.find((c) => Math.abs(c.x - ux) < 9 && uy > c.y - 22 && uy < c.y + 3);
  }

  click(e) {
    const ch = this.hit(e);
    if (!ch || !this.cfg.onTalk) return;
    ch.pause = 3.2;
    const r = this.c.getBoundingClientRect();
    this.cfg.onTalk(ch, r.left + (ch.x / this.W) * r.width, r.top + ((ch.y - 22) / this.H) * r.height);
  }

  // Screen position of a walker (for keeping speech bubbles attached)
  screenPos(ch) {
    const r = this.c.getBoundingClientRect();
    return { x: r.left + (ch.x / this.W) * r.width, y: r.top + ((ch.y - 22) / this.H) * r.height };
  }
}

function darken(src, k) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(14,18,48,${k})`;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
