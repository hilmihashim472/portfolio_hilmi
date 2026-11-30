import './style.css';
import avatarUrl from '../assets/img/avatar.png';
import {
  T, FW, FH, G, ROOFS, ICONS, makeCanvas, makeCharacter, makeTree, makeBush, makeRock, makeProps,
  makeBuilding, makeFountain, paintGround, makeCloud, ellipse, mulberry32,
} from '../shared/art.js';
import { buildWorld, NPCS, SIGNS, SPAWN, W, H } from '../shared/world.js';
import * as C from '../shared/content.js';

/* ================================================================== */
/* Setup                                                               */
/* ================================================================== */
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const rnd = mulberry32(99);

const world = buildWorld();
const props = makeProps();
const groundFrames = [0, 1, 2].map((f) => paintGround(world, f));
const fountainFrames = [0, 1, 2, 3].map(makeFountain);
const bushes = [0, 1, 2, 3, 4, 5].map((s) => makeBush(s, [null, '#e2524a', null, '#8a6ad8', null, '#f2c94c'][s]));
const rocks = [0, 1, 2, 3, 4, 5].map(makeRock);
const clouds = [1, 2, 3].map(makeCloud);
const treeCache = new Map();
const getTree = (kind, seed) => {
  const k = kind + seed;
  if (!treeCache.has(k)) treeCache.set(k, makeTree(kind, seed + (kind === 'pine' ? 50 : 0)));
  return treeCache.get(k);
};

const shadowCache = new Map();
const getShadow = (w, h) => {
  const k = w + 'x' + h;
  if (!shadowCache.has(k)) {
    const c = makeCanvas(w * 2 + 1, h * 2 + 1);
    ellipse(c.getContext('2d'), 'rgba(18,32,22,0.26)', w, h, w, h);
    shadowCache.set(k, c);
  }
  return shadowCache.get(k);
};

const buildings = world.buildings.map((b) => {
  const art = makeBuilding(b);
  return {
    ...b,
    img: art.img,
    px: b.x * T,
    py: b.y * T,
    base: (b.y + b.h) * T,
    chimney: art.chimney && { x: b.x * T + art.chimney.x, y: b.y * T + art.chimney.y },
    smokeT: rnd(),
  };
});
const byId = Object.fromEntries(buildings.map((b) => [b.id, b]));

const DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const ROW = { down: 0, left: 1, right: 2, up: 3 };

const player = {
  x: SPAWN.x, y: SPAWN.y, dir: 'up', anim: 0, moving: false, running: false,
  sheet: makeCharacter({ hair: '#3d3b40', skin: '#efc08e', top: '#a9b8c6', inner: '#1d1c22', pants: '#2c3550', shoes: '#1a1820' }),
  path: null, pi: 0, action: null, stuck: 0, dust: 0,
};
const npcs = NPCS.map((n) => ({
  ...n,
  x: n.tx * T + 8, y: n.ty * T + 9, hx: n.tx * T + 8, hy: n.ty * T + 9,
  sheet: makeCharacter(n.pal), anim: 0, moving: false, timer: 1 + rnd() * 3, moveT: 0, mdir: n.dir, talking: false,
}));
const actors = [player, ...npcs];

/* ================================================================== */
/* State                                                               */
/* ================================================================== */
const STORE_KEY = 'hilmi-village-visited';
let visited = new Set();
try {
  visited = new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]'));
} catch { /* storage unavailable (e.g. private mode): keep defaults */ }
const saveVisited = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...visited]));
  } catch { /* storage unavailable (e.g. private mode): keep defaults */ }
};

let state = 'title';
let time = 0;
let dpr = 1;
let scale = 3;
let viewW = 0;
let viewH = 0;
const cam = { x: 0, y: 0 };
const particles = [];
const butterflies = [];
let marker = null;
let hoverTarget = null;
let currentTarget = null;
let celebrated = visited.size >= buildings.length;

/* ================================================================== */
/* Collision and movement                                              */
/* ================================================================== */
const solidTile = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || world.solid[ty * W + tx] === 1;

function blocked(x, y, self) {
  const x0 = Math.floor((x - 5) / T);
  const x1 = Math.floor((x + 4.99) / T);
  const y0 = Math.floor((y - 3) / T);
  const y1 = Math.floor((y + 2.99) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidTile(tx, ty)) return true;
  for (const a of actors) {
    if (a === self) continue;
    if (Math.abs(a.x - x) < 10 && Math.abs(a.y - y) < 6) return true;
  }
  return false;
}

function moveActor(a, dx, dy) {
  let moved = false;
  if (dx) {
    if (!blocked(a.x + dx, a.y, a)) {
      a.x += dx;
      moved = true;
    } else if (!dy) moved = nudge(a, 'y', dx) || moved;
  }
  if (dy) {
    if (!blocked(a.x, a.y + dy, a)) {
      a.y += dy;
      moved = true;
    } else if (!dx) moved = nudge(a, 'x', dy) || moved;
  }
  return moved;
}

// Corner assist: if blocked head-on, slide around a corner that is only a few pixels off.
// axis is the perpendicular axis to adjust; d is the attempted step on the main axis.
function nudge(a, axis, d) {
  for (let off = 1; off <= 7; off++) {
    for (const s of [1, -1]) {
      const px = axis === 'x' ? a.x + off * s : a.x + d;
      const py = axis === 'y' ? a.y + off * s : a.y + d;
      if (blocked(px, py, a)) continue;
      const sx = axis === 'x' ? s * 0.75 : 0;
      const sy = axis === 'y' ? s * 0.75 : 0;
      if (!blocked(a.x + sx, a.y + sy, a)) {
        a.x += sx;
        a.y += sy;
        return true;
      }
    }
  }
  return false;
}

/* ================================================================== */
/* Pathfinding (A* on the tile grid)                                   */
/* ================================================================== */
function findPath(sx, sy, gx, gy) {
  if (solidTile(gx, gy)) return null;
  const N = W * H;
  const gScore = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = [];
  const push = (i, f) => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = k * 2 + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const start = sy * W + sx;
  const goal = gy * W + gx;
  gScore[start] = 0;
  push(start, Math.abs(gx - sx) + Math.abs(gy - sy));
  while (heap.length) {
    const [, cur] = pop();
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % W;
    const cy = (cur / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (solidTile(nx, ny)) continue;
      const ni = ny * W + nx;
      const g = gScore[cur] + 1;
      if (g < gScore[ni]) {
        gScore[ni] = g;
        came[ni] = cur;
        push(ni, g + Math.abs(gx - nx) + Math.abs(gy - ny));
      }
    }
  }
  if (came[goal] === -1 && goal !== start) return null;
  const path = [];
  for (let i = goal; i !== -1 && i !== start; i = came[i]) path.push({ x: (i % W) * T + 8, y: ((i / W) | 0) * T + 9 });
  return path.reverse();
}

function nearestOpen(tx, ty) {
  if (!solidTile(tx, ty)) return { tx, ty };
  for (let r = 1; r < 6; r++) {
    let best = null;
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || solidTile(tx + i, ty + j)) continue;
        const d = i * i + j * j;
        if (!best || d < best.d) best = { tx: tx + i, ty: ty + j, d };
      }
    }
    if (best) return best;
  }
  return null;
}

function walkTo(tx, ty, action) {
  const ptx = Math.floor(player.x / T);
  const pty = Math.floor(player.y / T);
  if (ptx === tx && pty === ty) {
    player.path = [{ x: tx * T + 8, y: ty * T + 9 }];
  } else {
    const path = findPath(ptx, pty, tx, ty);
    if (!path) {
      toast("Can't find a way there.");
      return;
    }
    player.path = path;
  }
  player.pi = 0;
  player.action = action || null;
  player.stuck = 0;
  marker = { x: tx * T + 8, y: ty * T + 9, t: 0 };
}

/* ================================================================== */
/* Interaction                                                         */
/* ================================================================== */
function doorSpot(b) {
  return { x: b.doorX * T + 8, y: (b.doorY + 1) * T + 6 };
}

function nearbyTarget() {
  const [dx, dy] = DIRS[player.dir];
  const fx = player.x + dx * 12;
  const fy = player.y + dy * 10;
  let best = null;
  const consider = (t, d) => {
    if (!best || d < best.d) best = { ...t, d };
  };
  for (const b of buildings) {
    const s = doorSpot(b);
    if (Math.abs(player.x - s.x) < 13 && player.y - s.y < 14 && player.y - s.y > -8) consider({ type: 'building', ref: b, x: s.x, y: b.py + b.h * T - 26 }, 0);
  }
  for (const n of npcs) {
    const d = Math.hypot(n.x - fx, n.y - fy);
    if (d < 15) consider({ type: 'npc', ref: n, x: n.x, y: n.y - 24 }, d);
  }
  for (const s of SIGNS) {
    const d = Math.hypot(s.x - fx, s.y - fy);
    if (d < 16) consider({ type: 'sign', ref: s, x: s.x, y: s.y - 24 }, d);
  }
  return best;
}

function interact(t) {
  if (!t) return;
  if (t.type === 'building') {
    player.dir = 'up';
    openPanel(t.ref.id);
  } else if (t.type === 'npc') {
    const n = t.ref;
    const dx = player.x - n.x;
    const dy = player.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    n.moving = false;
    n.moveT = 0;
    n.talking = true;
    openDialog(n.name, n.lines, () => {
      n.talking = false;
      n.timer = 2;
    });
  } else if (t.type === 'sign') {
    openDialog(t.ref.title, t.ref.lines);
  }
}

/* ================================================================== */
/* Input                                                               */
/* ================================================================== */
const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
};
const joy = { active: false, x: 0, y: 0, id: null };

window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  const k = KEYMAP[e.code];
  if (k) {
    keys.add(k);
    if (state === 'play') e.preventDefault();
  }
  if (e.repeat) return;
  const action = e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter';
  if (state === 'title') {
    if (action && !e.target.closest('a, button')) {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (e.code === 'Escape') {
    if (closeTopModal()) e.preventDefault();
    return;
  }
  if (dialog.open) {
    if (action) {
      e.preventDefault();
      advanceDialog();
    }
    return;
  }
  if (openModal) {
    if (e.code === 'KeyM' && openModal === 'mapview') closeModal();
    if (e.code === 'KeyE' && openModal === 'panel') closeModal();
    return;
  }
  if (action) {
    e.preventDefault();
    interact(nearbyTarget());
  } else if (e.code === 'KeyM') openMap();
  else if (e.code === 'KeyH' || e.code === 'Slash') openModalById('help');
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.code];
  if (k) keys.delete(k);
});
window.addEventListener('blur', () => keys.clear());

function screenToWorld(clientX, clientY) {
  return { x: cam.x + (clientX * dpr) / scale, y: cam.y + (clientY * dpr) / scale };
}

function targetAt(wx, wy) {
  for (const n of npcs) if (Math.abs(n.x - wx) < 9 && wy > n.y - 22 && wy < n.y + 4) return { type: 'npc', ref: n };
  for (const s of SIGNS) if (Math.abs(s.x - wx) < 10 && wy > s.y - 22 && wy < s.y + 3) return { type: 'sign', ref: s };
  for (const b of buildings) if (wx >= b.px && wx < b.px + b.w * T && wy >= b.py && wy < b.base) return { type: 'building', ref: b };
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  if (state !== 'play' || e.pointerType !== 'mouse') return;
  const p = screenToWorld(e.clientX, e.clientY);
  hoverTarget = targetAt(p.x, p.y);
  canvas.style.cursor = hoverTarget ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'play' || dialog.open || openModal) return;
  const p = screenToWorld(e.clientX, e.clientY);
  const t = targetAt(p.x, p.y);
  if (t?.type === 'building') {
    walkTo(t.ref.doorX, t.ref.doorY + 1, t);
  } else if (t) {
    const tx = Math.floor(t.ref.x / T);
    const ty = Math.floor(t.ref.y / T);
    const opts = [[0, 1], [-1, 0], [1, 0], [0, -1]].map(([i, j]) => ({ tx: tx + i, ty: ty + j })).filter((o) => !solidTile(o.tx, o.ty));
    opts.sort((a, b) => Math.hypot(a.tx * T - player.x, a.ty * T - player.y) - Math.hypot(b.tx * T - player.x, b.ty * T - player.y));
    if (opts[0]) walkTo(opts[0].tx, opts[0].ty, t);
  } else {
    const o = nearestOpen(Math.floor(p.x / T), Math.floor(p.y / T));
    if (o) walkTo(o.tx, o.ty, null);
  }
});

// Touch joystick
const stick = $('stick');
const knob = $('knob');
stick.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joy.active = true;
  joy.id = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  updateJoy(e);
});
stick.addEventListener('pointermove', (e) => joy.active && e.pointerId === joy.id && updateJoy(e));
const endJoy = (e) => {
  if (e.pointerId !== joy.id) return;
  joy.active = false;
  joy.x = joy.y = 0;
  knob.style.transform = '';
};
stick.addEventListener('pointerup', endJoy);
stick.addEventListener('pointercancel', endJoy);
function updateJoy(e) {
  const r = stick.getBoundingClientRect();
  const max = r.width / 2;
  let dx = e.clientX - (r.left + max);
  let dy = e.clientY - (r.top + max);
  const d = Math.hypot(dx, dy);
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
  }
  joy.x = dx / max;
  joy.y = dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
$('abtn').addEventListener('click', () => {
  if (state !== 'play') return;
  if (dialog.open) advanceDialog();
  else if (!openModal) interact(nearbyTarget());
});
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('is-touch');
window.addEventListener('touchstart', () => document.body.classList.add('is-touch'), { once: true, passive: true });

/* ================================================================== */
/* Update                                                              */
/* ================================================================== */
function updatePlayer(dt) {
  let vx = 0;
  let vy = 0;
  if (keys.has('left')) vx -= 1;
  if (keys.has('right')) vx += 1;
  if (keys.has('up')) vy -= 1;
  if (keys.has('down')) vy += 1;
  if (joy.active && Math.hypot(joy.x, joy.y) > 0.2) {
    vx = joy.x;
    vy = joy.y;
  }
  const manual = vx || vy;
  if (manual) {
    player.path = null;
    player.action = null;
    marker = null;
  } else if (player.path) {
    const wp = player.path[player.pi];
    const dx = wp.x - player.x;
    const dy = wp.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 1.2) {
      player.pi++;
      if (player.pi >= player.path.length) {
        player.path = null;
        marker = null;
        const a = player.action;
        player.action = null;
        if (a) {
          if (a.type === 'building') player.dir = 'up';
          else {
            const ddx = a.ref.x - player.x;
            const ddy = a.ref.y - player.y;
            player.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : ddy > 0 ? 'down' : 'up';
          }
          interact(a);
        }
      }
    } else {
      vx = dx / d;
      vy = dy / d;
    }
  }

  const mag = Math.hypot(vx, vy);
  player.running = keys.has('run') || (joy.active && mag > 0.92) || (!!player.path && player.path.length - player.pi > 6);
  player.moving = mag > 0;
  if (player.moving) {
    if (mag > 1) {
      vx /= mag;
      vy /= mag;
    }
    const spd = (player.running ? 118 : 72) * dt;
    if (Math.abs(vx) > Math.abs(vy) + 0.01) player.dir = vx > 0 ? 'right' : 'left';
    else if (Math.abs(vy) > 0.01) player.dir = vy > 0 ? 'down' : 'up';
    const steps = Math.ceil(spd / 2);
    let moved = false;
    for (let i = 0; i < steps; i++) moved = moveActor(player, (vx * spd) / steps, (vy * spd) / steps) || moved;
    if (player.path) {
      player.stuck = moved ? 0 : player.stuck + dt;
      if (player.stuck > 0.5) {
        player.path = null;
        player.action = null;
        marker = null;
      }
    }
    player.anim += dt * (player.running ? 11 : 7.5);
    if (player.running) {
      player.dust -= dt;
      if (player.dust <= 0) {
        player.dust = 0.12;
        particles.push({ kind: 'dust', x: player.x + (rnd() - 0.5) * 6, y: player.y + 2, vx: -vx * 8, vy: -4, life: 0.4, max: 0.4 });
      }
    }
  } else player.anim = 0;
}

function updateNPCs(dt) {
  for (const n of npcs) {
    if (n.talking) {
      n.moving = false;
      continue;
    }
    if (n.moveT > 0) {
      n.moveT -= dt;
      const [dx, dy] = DIRS[n.mdir];
      const nx = n.x + dx * 26 * dt;
      const ny = n.y + dy * 26 * dt;
      const away = Math.hypot(nx - n.hx, ny - n.hy) > n.wander * T;
      if (away || !moveActor(n, dx * 26 * dt, dy * 26 * dt)) n.moveT = 0;
      n.moving = n.moveT > 0;
      n.dir = n.mdir;
      n.anim += dt * 6;
    } else {
      n.moving = false;
      n.anim = 0;
      n.timer -= dt;
      if (n.timer <= 0) {
        n.timer = 1.6 + rnd() * 3.2;
        const dirs = Object.keys(DIRS);
        const d = dirs[Math.floor(rnd() * 4)];
        if (n.wander > 0 && rnd() < 0.65) {
          n.mdir = d;
          n.moveT = 0.4 + rnd() * 0.9;
        } else if (n.wander > 0 || rnd() < 0.3) n.dir = d;
      }
    }
  }
}

function spawnAmbient(dt) {
  for (const b of buildings) {
    if (!b.chimney) continue;
    b.smokeT -= dt;
    if (b.smokeT <= 0) {
      b.smokeT = b.id === 'skills' ? 0.18 : 0.4;
      particles.push({ kind: 'smoke', x: b.chimney.x + (rnd() - 0.5) * 3, y: b.chimney.y, vx: 5 + rnd() * 4, vy: -9 - rnd() * 4, life: 2.6, max: 2.6, dark: b.id === 'skills' });
    }
  }
  if (rnd() < dt * 22) {
    particles.push({ kind: 'drop', x: 29 * T + (rnd() - 0.5) * 3, y: 23 * T - 6, vx: (rnd() - 0.5) * 26, vy: -18 - rnd() * 14, life: 1.2, max: 1.2, floor: 23 * T + 10 + rnd() * 14 });
  }
  if (butterflies.length < 7) {
    const tx = 6 + Math.floor(rnd() * (W - 12));
    const ty = 6 + Math.floor(rnd() * (H - 12));
    if (world.deco[ty * W + tx] === 1 || world.deco[ty * W + tx] === 2)
      butterflies.push({ x: tx * T + 8, y: ty * T + 4, hx: tx * T + 8, hy: ty * T + 4, t: rnd() * 10, c: ['#f4f0e6', '#f2c94c', '#e57db2', '#8ac6f2'][Math.floor(rnd() * 4)] });
  }
}

function updateParticles(dt) {
  spawnAmbient(dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.kind === 'drop') {
      p.vy += 70 * dt;
      if (p.y > p.floor && p.vy > 0) p.life = 0;
    }
    if (p.kind === 'confetti') p.vy += 40 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (const b of butterflies) {
    b.t += dt;
    b.x = b.hx + Math.sin(b.t * 0.9) * 18 + Math.sin(b.t * 2.3) * 4;
    b.y = b.hy + Math.cos(b.t * 1.3) * 10 - 6;
  }
  if (marker) marker.t += dt;
}

function updateCamera(dt, snap) {
  let tx;
  let ty;
  if (state === 'title') {
    tx = W * T * 0.5 + Math.sin(time * 0.07) * W * T * 0.3 - viewW / 2;
    ty = H * T * 0.5 + Math.sin(time * 0.11) * H * T * 0.22 - viewH / 2;
  } else {
    tx = player.x - viewW / 2;
    ty = player.y - 10 - viewH / 2;
  }
  const k = snap ? 1 : Math.min(1, dt * (state === 'title' ? 1 : 7));
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  const mw = W * T;
  const mh = H * T;
  cam.x = viewW >= mw ? (mw - viewW) / 2 : Math.max(0, Math.min(mw - viewW, cam.x));
  cam.y = viewH >= mh ? (mh - viewH) / 2 : Math.max(0, Math.min(mh - viewH, cam.y));
}

/* ================================================================== */
/* Render                                                              */
/* ================================================================== */
function drawActor(a) {
  const shadow = getShadow(6, 2);
  ctx.drawImage(shadow, Math.round(a.x - 6), Math.round(a.y + 1));
  const frame = a.moving ? Math.floor(a.anim) % 4 : 0;
  ctx.drawImage(a.sheet, frame * FW, ROW[a.dir] * FH, FW, FH, Math.round(a.x - FW / 2), Math.round(a.y - 20), FW, FH);
}

function render() {
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1d3a28';
  ctx.fillRect(0, 0, cw, ch);

  const ox = Math.round(cam.x * scale);
  const oy = Math.round(cam.y * scale);
  ctx.setTransform(scale, 0, 0, scale, -ox, -oy);
  const vx0 = Math.max(0, Math.floor(cam.x) - 1);
  const vy0 = Math.max(0, Math.floor(cam.y) - 1);
  const vw = Math.min(W * T - vx0, Math.ceil(viewW) + 3);
  const vh = Math.min(H * T - vy0, Math.ceil(viewH) + 3);
  const wf = Math.floor(time * 2.5) % 3;
  ctx.drawImage(groundFrames[wf], vx0, vy0, vw, vh, vx0, vy0, vw, vh);

  const inView = (x, y, m = 48) => x > cam.x - m && x < cam.x + viewW + m && y > cam.y - m && y < cam.y + viewH + m + 40;

  // Flat props (drawn under everything)
  for (const o of world.objects) {
    if (!o.flat || !inView(o.x, o.y)) continue;
    const img = props[o.name];
    const bob = o.name === 'boat' ? Math.round(Math.sin(time * 1.6)) : 0;
    ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height + 1 + bob));
  }

  // Click marker
  if (marker) {
    const r = 3 + (Math.sin(marker.t * 8) + 1) * 1.5;
    ctx.globalAlpha = 0.8;
    ctx.drawImage(getShadow(Math.round(r + 2), Math.round((r + 2) / 2)), Math.round(marker.x - r - 2), Math.round(marker.y - (r + 2) / 2));
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f1d08b';
    ctx.fillRect(Math.round(marker.x - 1), Math.round(marker.y - 6 - Math.abs(Math.sin(marker.t * 5)) * 3), 2, 3);
  }

  // Y-sorted drawables
  const list = [];
  for (const o of world.objects) {
    if (o.flat || !inView(o.x, o.y)) continue;
    list.push({ y: o.type === 'fountain' ? o.base : o.y, o });
  }
  for (const b of buildings) if (inView(b.px + b.w * 8, b.py + b.h * 8, b.w * 10)) list.push({ y: b.base - 1, b });
  for (const a of actors) if (inView(a.x, a.y)) list.push({ y: a.y, a });
  list.sort((p, q) => p.y - q.y);

  for (const it of list) {
    if (it.a) drawActor(it.a);
    else if (it.b) ctx.drawImage(it.b.img, it.b.px - 1, it.b.py - 1);
    else {
      const o = it.o;
      if (o.type === 'tree') {
        const img = getTree(o.kind, o.seed);
        const sh = getShadow(10, 3);
        ctx.drawImage(sh, Math.round(o.x - 10), Math.round(o.y - 3));
        ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height + 3));
      } else if (o.type === 'fountain') {
        ctx.drawImage(fountainFrames[Math.floor(time * 5) % 4], o.x - 1, o.y - 1);
      } else {
        const img = o.name === 'bush' ? bushes[o.seed % 6] : o.name === 'rock' ? rocks[o.seed % 6] : props[o.name];
        if (o.name === 'lamp') ctx.drawImage(getShadow(4, 1), o.x - 4, o.y - 1);
        ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height + 1));
      }
    }
  }

  // Particles
  for (const p of particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'smoke') {
      const s = Math.round(2 + (1 - a) * 4);
      ctx.fillStyle = p.dark ? `rgba(90,90,100,${a * 0.55})` : `rgba(245,245,245,${a * 0.6})`;
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    } else if (p.kind === 'drop') {
      ctx.fillStyle = 'rgba(200,236,255,0.9)';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(214,190,150,${a * 0.7})`;
      ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
  }
  for (const b of butterflies) {
    if (!inView(b.x, b.y)) continue;
    const open = Math.floor(b.t * 10) % 2;
    ctx.fillStyle = b.c;
    ctx.fillRect(Math.round(b.x) - (open ? 2 : 1), Math.round(b.y), open ? 2 : 1, 2);
    ctx.fillRect(Math.round(b.x) + 1, Math.round(b.y), open ? 2 : 1, 2);
    ctx.fillStyle = '#2a2230';
    ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 2);
  }

  // Drifting cloud shadows
  ctx.globalAlpha = 0.07;
  clouds.forEach((c, i) => {
    const span = W * T + 500;
    const x = ((time * (7 + i * 2) + i * 400) % span) - 250;
    const y = 80 + i * 260;
    ctx.drawImage(c, Math.round(x), y, c.width * 1.6, c.height * 1.6);
  });
  ctx.globalAlpha = 1;

  // Screen space: labels, indicator
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'play') {
    drawLabels();
    drawIndicator();
  }
}

function toScreen(x, y) {
  return { x: x * scale - Math.round(cam.x * scale), y: y * scale - Math.round(cam.y * scale) };
}

function pill(text, sx, sy, opts = {}) {
  const fs = Math.round(11 * dpr * (opts.big ? 1.15 : 1));
  ctx.font = `600 ${fs}px "Pixelify Sans", monospace`;
  const tw = ctx.measureText(text).width;
  const pad = 8 * dpr;
  const check = opts.check ? 14 * dpr : 0;
  const w = tw + pad * 2 + check;
  const h = fs + 10 * dpr;
  const x = Math.round(sx - w / 2);
  const y = Math.round(sy - h);
  ctx.fillStyle = 'rgba(11,16,32,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = opts.check ? '#e3b65a' : 'rgba(227,182,90,0.55)';
  ctx.fillRect(x, y + h - 2 * dpr, w, 2 * dpr);
  if (opts.check) {
    const cx = x + pad;
    const cy = y + h / 2 - 1 * dpr;
    const u = dpr;
    ctx.fillStyle = '#e3b65a';
    ctx.fillRect(cx, cy, 2 * u, 2 * u);
    ctx.fillRect(cx + 2 * u, cy + 2 * u, 2 * u, 2 * u);
    ctx.fillRect(cx + 4 * u, cy, 2 * u, 2 * u);
    ctx.fillRect(cx + 6 * u, cy - 2 * u, 2 * u, 2 * u);
    ctx.fillRect(cx + 8 * u, cy - 4 * u, 2 * u, 2 * u);
  }
  ctx.fillStyle = '#f6ead0';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + pad + check, y + h / 2 - 1 * dpr);
}

function drawLabels() {
  for (const b of buildings) {
    const s = toScreen(b.px + (b.w * T) / 2, b.py - 3);
    if (s.x < -200 || s.x > canvas.width + 200 || s.y < -40 || s.y > canvas.height + 300) continue;
    const hl = hoverTarget?.ref === b || currentTarget?.ref === b;
    pill(b.name, s.x, s.y, { check: visited.has(b.id), big: hl });
  }
}

function drawIndicator() {
  const left = buildings.filter((b) => !visited.has(b.id));
  if (!left.length) return;
  let best = null;
  for (const b of left) {
    const s = doorSpot(b);
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (!best || d < best.d) best = { b, d, s };
  }
  const sp = toScreen(best.s.x, best.s.y - 20);
  const m = 46 * dpr;
  if (sp.x > m && sp.x < canvas.width - m && sp.y > m && sp.y < canvas.height - m) return;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const ang = Math.atan2(sp.y - cy, sp.x - cx);
  const hw = canvas.width / 2 - m;
  const hh = canvas.height / 2 - m;
  const t = Math.min(hw / Math.abs(Math.cos(ang) || 1e-6), hh / Math.abs(Math.sin(ang) || 1e-6));
  const x = cx + Math.cos(ang) * t;
  const y = cy + Math.sin(ang) * t;
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(pulse, pulse);
  const u = 3 * dpr;
  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.moveTo(6 * u, 0);
  ctx.lineTo(-3 * u, -5 * u);
  ctx.lineTo(-1 * u, 0);
  ctx.lineTo(-3 * u, 5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e3b65a';
  ctx.beginPath();
  ctx.moveTo(4.5 * u, 0);
  ctx.lineTo(-2 * u, -3.6 * u);
  ctx.lineTo(-0.4 * u, 0);
  ctx.lineTo(-2 * u, 3.6 * u);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const lx = x - Math.cos(ang) * 30 * dpr;
  const ly = y - Math.sin(ang) * 30 * dpr + 8 * dpr;
  pill(best.b.name, lx, ly);
}

/* ================================================================== */
/* HUD, prompt, dialog                                                 */
/* ================================================================== */
const promptEl = $('prompt');
const promptText = $('prompt-text');
function updatePrompt() {
  const t = state === 'play' && !dialog.open && !openModal && !player.path ? nearbyTarget() : null;
  currentTarget = t;
  if (!t) {
    promptEl.hidden = true;
    return;
  }
  const label = t.type === 'building' ? `Enter ${t.ref.name}` : t.type === 'npc' ? `Talk to ${t.ref.name}` : `Read ${t.ref.title}`;
  if (promptText.textContent !== label) promptText.textContent = label;
  const s = toScreen(t.x, t.y);
  promptEl.hidden = false;
  promptEl.style.transform = `translate(${Math.round(s.x / dpr)}px, ${Math.round(s.y / dpr)}px) translate(-50%, -100%)`;
}

const dialog = { open: false, lines: [], i: 0, shown: 0, onClose: null };
const dialogEl = $('dialog');
const dialogText = $('dialog-text');
function openDialog(name, lines, onClose) {
  Object.assign(dialog, { open: true, lines, i: 0, shown: 0, onClose });
  $('dialog-name').textContent = name;
  dialogText.textContent = '';
  dialogEl.hidden = false;
  dialogEl.classList.remove('is-done');
}
function advanceDialog() {
  const line = dialog.lines[dialog.i];
  if (dialog.shown < line.length) {
    dialog.shown = line.length;
    return;
  }
  dialog.i++;
  dialog.shown = 0;
  if (dialog.i >= dialog.lines.length) {
    dialog.open = false;
    dialogEl.hidden = true;
    const cb = dialog.onClose;
    dialog.onClose = null;
    cb && cb();
  }
}
function updateDialog(dt) {
  if (!dialog.open) return;
  const line = dialog.lines[dialog.i];
  if (dialog.shown < line.length) dialog.shown = Math.min(line.length, dialog.shown + dt * 60);
  const txt = line.slice(0, Math.floor(dialog.shown));
  if (dialogText.textContent !== txt) dialogText.textContent = txt;
  dialogEl.classList.toggle('is-done', dialog.shown >= line.length);
  $('dialog-more').textContent = dialog.i < dialog.lines.length - 1 ? 'Next' : 'Close';
}
dialogEl.addEventListener('click', advanceDialog);

let toastTimer = 0;
function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

function iconURL(name, color = '#e3b65a', px = 4) {
  const rows = ICONS[name];
  const c = makeCanvas(rows[0].length * px, rows.length * px);
  const g = c.getContext('2d');
  g.fillStyle = color;
  rows.forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && g.fillRect(i * px, j * px, px, px)));
  return c.toDataURL();
}

function renderQuest() {
  $('quest-count').textContent = `${visited.size} / ${buildings.length}`;
  $('quest-bar').style.width = `${(visited.size / buildings.length) * 100}%`;
  $('quest-list').innerHTML = buildings
    .map(
      (b) => `<li class="${visited.has(b.id) ? 'is-done' : ''}"><img src="${iconURL(b.icon, visited.has(b.id) ? '#e3b65a' : '#6c7893', 2)}" alt="" width="14" height="14"/><span>${b.name}</span><em>${SECTION[b.id].kicker}</em></li>`,
    )
    .join('');
  $('quest').classList.toggle('is-complete', visited.size >= buildings.length);
}
$('quest-toggle').addEventListener('click', () => {
  const q = $('quest');
  q.classList.toggle('is-collapsed');
  $('quest-toggle').setAttribute('aria-expanded', String(!q.classList.contains('is-collapsed')));
});

/* ================================================================== */
/* Panels (building interiors)                                         */
/* ================================================================== */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const chips = (list) => `<div class="chips">${list.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`;
const P = C.profile;

const SECTION = {
  about: {
    kicker: 'About',
    anchor: 'about',
    body: () => `
      <div class="about">
        <img class="about__avatar" src="${avatarUrl}" alt="Pixel portrait of Hilmi" width="96" height="96" />
        <div>
          <h3>${esc(P.name)}</h3>
          <p class="muted">${esc(P.role)}</p>
          <div class="links">
            <a href="${esc(P.github)}" target="_blank" rel="noopener">GitHub</a>
            <a href="${esc(P.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>
            <a href="mailto:${esc(P.email)}">Email</a>
          </div>
        </div>
      </div>
      ${P.about.map((p) => `<p>${esc(p)}</p>`).join('')}
      <div class="stats">${C.stats.map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div>`,
  },
  experience: {
    kicker: 'Experience',
    anchor: 'experience',
    body: () =>
      C.experience
        .map(
          (j) => `
      <article class="entry">
        <p class="entry__meta">${esc(j.period)}</p>
        <h3>${esc(j.role)}</h3>
        <p class="muted">${esc(j.company)}</p>
        <ul>${j.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        ${chips(j.tags)}
      </article>`,
        )
        .join(''),
  },
  education: {
    kicker: 'Education',
    anchor: 'education',
    body: () =>
      C.education
        .map(
          (e) => `
      <article class="entry">
        <p class="entry__meta">${esc(e.period)}${e.grade ? ` <span class="badge">${esc(e.grade)}</span>` : ''}</p>
        <h3>${esc(e.degree)}</h3>
        <p class="muted">${esc(e.school)}</p>
        <p class="label">Relevant coursework</p>
        ${chips(e.coursework)}
      </article>`,
        )
        .join(''),
  },
  skills: {
    kicker: 'Skills',
    anchor: 'skills',
    body: () => `<div class="skillgrid">${C.skills.map((g) => `<section><p class="label">${esc(g.group)}</p>${chips(g.items)}</section>`).join('')}</div>`,
  },
  projects: {
    kicker: 'Projects',
    anchor: 'projects',
    body: () =>
      C.projects
        .map((p, i) => {
          const here = i === 0;
          const link = here
            ? '<span class="here">You are here</span>'
            : p.link
              ? `<a class="cta" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a>`
              : '';
          return `
      <article class="entry">
        <p class="entry__meta">${esc(p.kind)}</p>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.desc)}</p>
        ${chips(p.tags)}
        ${link}
      </article>`;
        })
        .join(''),
  },
  achievements: {
    kicker: 'Achievements',
    anchor: 'achievements',
    body: () =>
      C.achievements
        .map(
          (a) => `
      <article class="trophy">
        <img src="${iconURL('trophy', '#1b1405', 4)}" alt="" width="28" height="28" />
        <div>
          <h3>${esc(a.title)}</h3>
          <p class="entry__meta">${esc(a.meta)}</p>
          <p>${esc(a.desc)}</p>
        </div>
      </article>`,
        )
        .join('') + `<div class="stats">${C.stats.map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div>`,
  },
  contact: {
    kicker: 'Contact',
    anchor: 'contact',
    body: () => `
      <p class="lead">Have a project in mind, or just want to say hi? Hilmi is open to new roles, freelance work and collaborations.</p>
      <div class="contact">
        <a class="cta cta--gold" href="mailto:${esc(P.email)}?subject=${encodeURIComponent('Hello from Hilmi Village')}">Write a letter</a>
        <button class="cta" type="button" data-copy="${esc(P.email)}">Copy email address</button>
      </div>
      <p class="muted mono">${esc(P.email)}</p>
      <div class="links">
        <a href="${esc(P.github)}" target="_blank" rel="noopener">GitHub</a>
        <a href="${esc(P.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="../index.html">Professional site</a>
      </div>`,
  },
};

let openModal = null;
let lastFocus = null;
function openModalById(id) {
  lastFocus = document.activeElement;
  openModal = id;
  $(id).hidden = false;
  requestAnimationFrame(() => $(id).classList.add('is-open'));
  $(id).querySelector('.window__close')?.focus({ preventScroll: true });
  keys.clear();
}
function closeModal() {
  if (!openModal) return false;
  const el = $(openModal);
  el.classList.remove('is-open');
  el.hidden = true;
  const was = openModal;
  openModal = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  if (was === 'panel') afterPanelClosed();
  return true;
}
function closeTopModal() {
  if (dialog.open) {
    dialog.shown = Infinity;
    dialog.i = dialog.lines.length - 1;
    advanceDialog();
    return true;
  }
  return closeModal();
}
document.querySelectorAll('.modal').forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('.window__close')) closeModal();
  });
});

let pendingComplete = false;
function openPanel(id) {
  const b = byId[id];
  const s = SECTION[id];
  $('panel-icon').src = iconURL(b.icon, '#1b1405', 4);
  $('panel-icon').style.background = ROOFS[b.roof].light;
  $('panel-kicker').textContent = s.kicker;
  $('panel-title').textContent = b.name;
  $('panel-body').innerHTML = s.body();
  $('panel-body').scrollTop = 0;
  $('panel-link').href = `../index.html#${s.anchor}`;
  openModalById('panel');
  if (!visited.has(id)) {
    visited.add(id);
    saveVisited();
    renderQuest();
    if (visited.size >= buildings.length && !celebrated) pendingComplete = true;
    else toast(`Discovered ${b.name}  (${visited.size} / ${buildings.length})`);
  }
}
$('panel-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = btn.dataset.copy;
  }
});
function afterPanelClosed() {
  if (!pendingComplete) return;
  pendingComplete = false;
  celebrated = true;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const v = 30 + rnd() * 50;
    particles.push({ kind: 'confetti', x: player.x, y: player.y - 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1.6 + rnd(), max: 2.6, c: ['#e3b65a', '#f6ead0', '#e2524a', '#62b3a8', '#9a74c2'][i % 5] });
  }
  openDialog('Village complete', [
    'You have discovered all seven places in Hilmi Village. Thank you for exploring.',
    'If you would like to work with Hilmi, the Post Office is always open. You can also return to the professional site with the Exit button.',
  ]);
}

/* ================================================================== */
/* Map                                                                 */
/* ================================================================== */
const TILE_COL = { [G.GRASS]: '#76b153', [G.FOREST]: '#3f7538', [G.PATH]: '#d6b47b', [G.STONE]: '#c3bba9', [G.WATER]: '#4a9bd1', [G.BRIDGE]: '#a87444' };
const mapBase = (() => {
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    g.fillStyle = TILE_COL[world.ground[y * W + x]];
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(30,70,40,0.6)';
  for (const o of world.objects) if (o.type === 'tree') g.fillRect(Math.floor(o.x / T), Math.floor(o.y / T), 1, 1);
  g.fillStyle = '#4f9bd0';
  g.fillRect(28, 24, 2, 2);
  return c;
})();

function drawMap() {
  const mc = $('map-canvas');
  const k = 8;
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  mc.width = W * k * pr;
  mc.height = H * k * pr;
  const g = mc.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.setTransform(pr, 0, 0, pr, 0, 0);
  g.drawImage(mapBase, 0, 0, W * k, H * k);
  for (const b of buildings) {
    const pal = ROOFS[b.roof];
    g.fillStyle = '#1d1828';
    g.fillRect(b.x * k - 1, b.y * k - 1, b.w * k + 2, b.h * k + 2);
    g.fillStyle = pal.base;
    g.fillRect(b.x * k, b.y * k, b.w * k, b.h * k);
    g.fillStyle = pal.light;
    g.fillRect(b.x * k, b.y * k, b.w * k, 4);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 12px "Pixelify Sans", monospace';
  for (const b of buildings) {
    const cx = (b.x + b.w / 2) * k;
    const cy = (b.y + b.h / 2) * k;
    const label = b.name;
    const tw = g.measureText(label).width + (visited.has(b.id) ? 14 : 0);
    g.fillStyle = 'rgba(11,16,32,0.85)';
    g.fillRect(cx - tw / 2 - 6, cy - 9, tw + 12, 18);
    g.fillStyle = visited.has(b.id) ? '#e3b65a' : '#f6ead0';
    g.fillText((visited.has(b.id) ? '✓ ' : '') + label, cx, cy + 1);
  }
  const px = (player.x / T) * k;
  const py = (player.y / T) * k;
  g.fillStyle = 'rgba(227,182,90,0.3)';
  g.beginPath();
  g.arc(px, py, 10, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#0b1020';
  g.fillRect(px - 5, py - 5, 10, 10);
  g.fillStyle = '#e3b65a';
  g.fillRect(px - 3, py - 3, 6, 6);
}

function openMap() {
  drawMap();
  $('map-list').innerHTML = buildings
    .map(
      (b) => `<li><button type="button" data-travel="${b.id}" class="${visited.has(b.id) ? 'is-done' : ''}">
        <img src="${iconURL(b.icon, visited.has(b.id) ? '#e3b65a' : '#9ba7bf', 2)}" alt="" width="14" height="14"/>
        <span>${b.name}</span><em>${SECTION[b.id].kicker}</em></button></li>`,
    )
    .join('');
  openModalById('mapview');
}
$('map-list').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-travel]');
  if (!btn) return;
  const b = byId[btn.dataset.travel];
  closeModal();
  player.x = b.doorX * T + 8;
  player.y = (b.doorY + 1) * T + 9;
  for (const n of npcs) if (Math.abs(n.x - player.x) < 10 && Math.abs(n.y - player.y) < 8) n.y += 14;
  player.dir = 'up';
  player.path = null;
  marker = null;
  updateCamera(0, true);
  toast(`Travelled to ${b.name}`);
});
$('btn-map').addEventListener('click', () => state === 'play' && !dialog.open && openMap());
$('btn-help').addEventListener('click', () => state === 'play' && openModalById('help'));

/* ================================================================== */
/* Lifecycle                                                           */
/* ================================================================== */
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
  const tilesShort = Math.min(cw, ch) < 600 ? 13.5 : 17;
  const target = Math.min(cw, ch) / (T * tilesShort);
  scale = Math.max(2, Math.round(target * dpr - 0.2));
  viewW = canvas.width / scale;
  viewH = canvas.height / scale;
  updateCamera(0, true);
}
window.addEventListener('resize', resize);

function startGame() {
  if (state === 'play') return;
  state = 'play';
  $('title').classList.add('is-hidden');
  setTimeout(() => ($('title').hidden = true), 600);
  $('hud').hidden = false;
  $('touch').hidden = false;
  canvas.focus({ preventScroll: true });
  updateCamera(0, true);
  if (visited.size === 0) setTimeout(() => interact({ type: 'npc', ref: npcs[0] }), 450);
  else toast(`Welcome back. ${visited.size} of ${buildings.length} places discovered.`, 3200);
}
$('start').addEventListener('click', startGame);
$('help-start')?.addEventListener('click', closeModal);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  time += dt;
  if (state === 'play' && !dialog.open && !openModal) updatePlayer(dt);
  else {
    player.moving = false;
    player.anim = 0;
  }
  updateNPCs(dt);
  updateParticles(dt);
  updateCamera(dt);
  updateDialog(dt);
  render();
  updatePrompt();
  requestAnimationFrame(frame);
}

renderQuest();
if (window.innerWidth < 1200 || window.innerHeight < 760) {
  $('quest').classList.add('is-collapsed');
  $('quest-toggle').setAttribute('aria-expanded', 'false');
}
resize();
if (visited.size) $('start').textContent = 'Continue exploring';
document.fonts?.ready.then(() => {
  $('loading').hidden = true;
  $('start').disabled = false;
});
setTimeout(() => {
  $('loading').hidden = true;
  $('start').disabled = false;
}, 1500);
requestAnimationFrame(frame);

// Debug hook for automated screenshots
window.__village = {
  player, cam, startGame, openPanel, openMap, visited,
  get scale() { return scale; },
  zoom(s) {
    scale = s;
    viewW = canvas.width / scale;
    viewH = canvas.height / scale;
    updateCamera(0, true);
  },
};
