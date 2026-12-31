// themes/senecca-blocky/theme.js: CUBBY, a wind-up toy cube in a world of blocks.
//
// The world is pastel building blocks seen at a slant (front, top and side).
// Cubby tumbles edge over edge, a quarter-turn per body length, with three
// cubelings hopping along behind. Everything is drawn in code from `s` alone.

import { lerp, clamp, progress, easeIn, easeOut, easeInOut, rng, drawOmarchyLogo, LOGO_WIDTH, LOGO_HEIGHT } from '../../engine/helpers.js';

const NAVY = '#2a2456';
const CORAL = '#ff8f7a';
const AMBER = '#ffb45e';
const TEAL = '#3ec6b8';
const BUTTER = '#ffe07a';
const MINT = '#8fe3b0';
const LILAC = '#b9a2f5';
const PINK = '#ff9ecb';
const CREAM = '#fff4dc';
const HERO = '#ff7a2f';

let extLayer, roomLayer, cells;

// Colours: each block colour comes with a lighter top and a darker side.
const toneCache = new Map();
function tones(hex) {
  let t = toneCache.get(hex);
  if (!t) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [n >> 16, (n >> 8) & 255, n & 255];
    const f = (fn) => `rgb(${ch.map((c) => Math.round(fn(c))).join(',')})`;
    t = { base: hex, light: f((c) => c + (255 - c) * 0.4), dark: f((c) => c * 0.74), deep: f((c) => c * 0.52) };
    toneCache.set(hex, t);
  }
  return t;
}

function layer(draw) {
  const c = document.createElement('canvas');
  c.width = 2560;
  c.height = 1440;
  const g = c.getContext('2d');
  g.scale(2, 2);
  draw(g);
  return c;
}

// A block seen at a slant: x, y is the top-left of its front face.
function cube(ctx, x, y, w, h, hex, d = 12) {
  const t = tones(hex);
  ctx.fillStyle = t.light;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + d, y - d);
  ctx.lineTo(x + w + d, y - d);
  ctx.lineTo(x + w, y);
  ctx.fill();
  ctx.fillStyle = t.dark;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + d, y - d);
  ctx.lineTo(x + w + d, y + h - d);
  ctx.lineTo(x + w, y + h);
  ctx.fill();
  ctx.fillStyle = t.base;
  ctx.fillRect(x, y, w, h);
}

// A wall of blocks: one big cube with the joints drawn on.
function wall(ctx, x, y, w, h, hex, cw, chh, d = 12) {
  cube(ctx, x, y, w, h, hex, d);
  let row = 0;
  for (let yy = y; yy < y + h - 1; yy += chh, row++) {
    let col = 0;
    for (let xx = x; xx < x + w - 1; xx += cw, col++) {
      if ((row + col) % 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        ctx.fillRect(xx, yy, Math.min(cw, x + w - xx), Math.min(chh, y + h - yy));
      }
    }
  }
  ctx.fillStyle = 'rgba(42,36,86,0.12)';
  for (let yy = y + chh; yy < y + h - 1; yy += chh) ctx.fillRect(x, yy - 1, w, 2);
  for (let xx = x + cw; xx < x + w - 1; xx += cw) ctx.fillRect(xx - 1, y, 2, h);
}

// A character tile: a square toy block centred on the origin.
function tile(ctx, size, hex) {
  const t = tones(hex), h = size / 2, r = size * 0.1;
  ctx.fillStyle = t.deep;
  ctx.beginPath();
  ctx.roundRect(-h, -h, size, size, r);
  ctx.fill();
  ctx.fillStyle = t.base;
  ctx.beginPath();
  ctx.roundRect(-h + size * 0.05, -h + size * 0.05, size * 0.9, size * 0.9, r * 0.8);
  ctx.fill();
  ctx.fillStyle = t.light;
  ctx.fillRect(-h + size * 0.12, -h + size * 0.1, size * 0.5, size * 0.07);
  ctx.fillRect(-h + size * 0.1, -h + size * 0.12, size * 0.07, size * 0.3);
}

function face(ctx, size, t, mood = 0) {
  const blink = (t * 0.45) % 1 < 0.04 ? 0.15 : 1;
  for (const d of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(d * size * 0.2 - size * 0.09, -size * 0.2 + size * 0.13 * (1 - blink), size * 0.18, size * 0.26 * blink);
    ctx.fillStyle = NAVY;
    ctx.fillRect(d * size * 0.2 - size * 0.01, -size * 0.14 + size * 0.1 * (1 - blink), size * 0.09, size * 0.14 * blink);
    ctx.fillStyle = PINK;
    ctx.fillRect(d * size * 0.33 - size * 0.05, size * 0.12, size * 0.1, size * 0.07);
  }
  ctx.fillStyle = NAVY;
  ctx.fillRect(-size * 0.08, size * 0.16, size * 0.16, size * (0.05 + 0.1 * mood));
}

// Cubby's back: seams and a wind-up key that keeps turning.
function back(ctx, size, t, speed = 3) {
  ctx.fillStyle = tones(HERO).dark;
  ctx.fillRect(-size * 0.4, -size * 0.02, size * 0.8, size * 0.04);
  ctx.fillRect(-size * 0.02, -size * 0.4, size * 0.04, size * 0.8);
  const turn = Math.cos(t * speed);
  ctx.fillStyle = NAVY;
  ctx.fillRect(-size * 0.07, -size * 0.07, size * 0.14, size * 0.14);
  ctx.fillStyle = turn > 0 ? BUTTER : tones(BUTTER).dark;
  const kw = size * 0.52 * Math.max(0.12, Math.abs(turn));
  ctx.beginPath();
  ctx.roundRect(-kw / 2, -size * 0.13, kw, size * 0.26, size * 0.06);
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.fillRect(-kw * 0.08, -size * 0.13, kw * 0.16, size * 0.26);
}

function shadow(ctx, w, alpha, x = 0) {
  ctx.fillStyle = `rgba(42,36,86,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, 2, w, w * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Rolling a square along the ground without slipping: it pivots on its
// leading corner, so its centre rises and falls. The centre stays exactly
// over the anchor.
function roll(distance, side) {
  const q = distance / side;
  const n = Math.floor(q + 1e-6);
  const f = clamp(q - n);
  const th = Math.PI / 4 + Math.asin((2 * f - 1) / Math.SQRT2);
  return { rot: n * (Math.PI / 2) + th, h: (side / 2) * (Math.sin(th) + Math.cos(th)), f };
}

// A door made of blocks that pop away one by one, top corner first.
function blockDoor(ctx, d, open, cols, rows, hex) {
  const inside = ctx.createLinearGradient(0, d.y, 0, d.y + d.h);
  inside.addColorStop(0, NAVY);
  inside.addColorStop(1, '#ffcf6b');
  ctx.fillStyle = inside;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  const bw = d.w / cols, bh = d.h / rows, n = cols * rows, t = tones(hex);
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + (cols - 1 - c);
      const u = progress(open, i / (n + 2), (i + 3) / (n + 2));
      if (u >= 1) continue;
      ctx.save();
      ctx.translate(d.x + (c + 0.5) * bw, d.y + (r + 0.5) * bh - easeOut(u) * 22);
      ctx.rotate(u * 1.4);
      const sc = 1 - easeIn(u);
      ctx.scale(sc, sc);
      ctx.fillStyle = t.deep;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = (r + c) % 2 ? t.base : t.dark;
      ctx.fillRect(-bw / 2 + 2, -bh / 2 + 2, bw - 4, bh - 4);
      ctx.fillStyle = t.light;
      ctx.fillRect(-bw / 2 + 6, -bh / 2 + 6, bw - 12, 5);
      if (c === cols - 1 && r === Math.floor(rows / 2)) {
        ctx.fillStyle = BUTTER;
        ctx.fillRect(bw / 2 - 20, -6, 12, 12);
      }
      ctx.restore();
    }
  }
}

// Lettering made of little blocks.
const GLYPH = { S: '111100111001111', C: '111100100100111', H: '101101111101101', O: '111101101101111', L: '100100100100111' };
function blockText(ctx, text, cx, y, cell, color) {
  let x = cx - (text.length * 4 * cell - cell) / 2;
  ctx.fillStyle = color;
  for (const ch of text) {
    const g = GLYPH[ch];
    for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(x + (i % 3) * cell, y + Math.floor(i / 3) * cell, cell, cell);
    x += 4 * cell;
  }
}

// The static sets, painted once.

function paintExterior(g, L) {
  const { groundY, door: d } = L.exterior;
  const sky = g.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#8f7df0');
  sky.addColorStop(0.55, '#ffb3c7');
  sky.addColorStop(1, '#ffe2a8');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1280, groundY);

  g.save(); // a square sun
  g.translate(250, 230);
  g.rotate(Math.PI / 4);
  for (const [sz, col] of [[210, 'rgba(255,244,220,0.25)'], [160, 'rgba(255,244,220,0.4)'], [110, '#fff4dc']]) {
    g.fillStyle = col;
    g.fillRect(-sz / 2, -sz / 2, sz, sz);
  }
  g.restore();

  // hills of stacked blocks, two ranges
  for (const [seed, base, col, w] of [[1.3, 250, '#a99af0', 60], [4.1, 150, '#7fd6c4', 40]]) {
    for (let i = 0, x = -20; x < 1300; x += w, i++) {
      const h = Math.round((base + 70 * Math.sin(i * 0.45 + seed) + 40 * Math.sin(i * 0.21 + seed * 2)) / 20) * 20;
      wall(g, x, groundY - h, w, h, col, w, 40, 10);
    }
  }
  // block trees
  for (const [x, col] of [[90, PINK], [390, MINT], [1215, PINK]]) {
    cube(g, x - 10, groundY - 80, 20, 70, '#8a5a78', 8);
    cube(g, x - 40, groundY - 130, 80, 50, col, 12);
    cube(g, x - 24, groundY - 174, 48, 44, col, 12);
  }

  // the street: a walkable top, block fronts below
  g.fillStyle = CREAM;
  g.fillRect(0, groundY - 18, 1280, 40);
  g.fillStyle = 'rgba(42,36,86,0.1)';
  for (let x = -40; x < 1320; x += 80) {
    g.beginPath();
    g.moveTo(x, groundY + 22);
    g.lineTo(x + 40, groundY - 18);
    g.lineTo(x + 43, groundY - 18);
    g.lineTo(x + 3, groundY + 22);
    g.fill();
  }
  for (let x = 0, i = 0; x < 1280; x += 80, i++) {
    g.fillStyle = i % 2 ? '#8f86e0' : '#7f75d6';
    g.fillRect(x, groundY + 22, 80, 98);
  }
  g.fillStyle = 'rgba(42,36,86,0.16)';
  g.fillRect(0, groundY + 70, 1280, 3);
  for (let x = 80; x < 1280; x += 80) g.fillRect(x - 1, groundY + 22, 2, 98);

  // the school: three tiers of blocks
  wall(g, 520, 260, 620, 340, CORAL, 62, 68, 16);
  wall(g, 582, 192, 496, 68, AMBER, 62, 68, 16);
  wall(g, 768, 124, 124, 68, TEAL, 62, 68, 16);
  cube(g, 816, 92, 28, 32, PINK, 8); // a block on top
  g.fillStyle = CREAM; // clock
  g.fillRect(808, 136, 44, 44);
  g.fillStyle = NAVY;
  g.fillRect(828, 144, 4, 16);
  g.fillRect(828, 156, 14, 4);
  for (const row of [1, 3]) { // windows
    for (let col = 0; col < 10; col++) {
      if (col >= 5 && col <= 7) continue; // room for the door and its sign
      const x = 520 + col * 62 + 14, y = 260 + row * 68 + 10;
      g.fillStyle = tones(CORAL).deep;
      g.fillRect(x - 4, y - 4, 42, 54);
      g.fillStyle = '#fff3b0';
      g.fillRect(x, y, 34, 46);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.fillRect(x + 4, y + 4, 10, 10);
    }
  }
  cube(g, d.x - 44, d.y - 62, d.w + 88, 40, CREAM, 8); // the sign
  blockText(g, 'SCHOOL', d.x + d.w / 2, d.y - 55, 5.2, NAVY);
  g.fillStyle = tones(CORAL).deep; // door frame
  g.fillRect(d.x - 10, d.y - 10, d.w + 20, d.h + 10);
}

function paintRoom(g, L) {
  const c = L.classroom, d = c.door, sc = c.screen;
  wall(g, 0, 0, 1280, c.wallBottomY, '#9d8cf0', 80, 78.4, 0);
  g.fillStyle = 'rgba(42,36,86,0.18)';
  g.fillRect(0, 0, 1280, 40);
  // the floor: slanted tiles
  g.fillStyle = '#ffd9a0';
  g.fillRect(0, c.wallBottomY, 1280, 250);
  for (let row = 0; row < 5; row++) {
    const y = c.wallBottomY + row * 50;
    for (let i = -2; i < 18; i++) {
      if ((i + row) % 2) continue;
      const x = i * 80 - row * 26;
      g.fillStyle = '#ffc98a';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 80, y);
      g.lineTo(x + 54, y + 50);
      g.lineTo(x - 26, y + 50);
      g.fill();
    }
  }
  cube(g, 0, c.wallBottomY - 16, 1280, 16, TEAL, 0);

  // a poster of an unfolded cube
  g.fillStyle = CREAM;
  g.fillRect(200, 110, 130, 170);
  for (const [cx, cy, col] of [[1, 0, CORAL], [0, 1, AMBER], [1, 1, TEAL], [2, 1, PINK], [1, 2, MINT], [1, 3, LILAC]]) {
    g.fillStyle = col;
    g.fillRect(212 + cx * 36, 122 + cy * 37, 34, 35);
  }
  // a shelf of spare blocks
  cube(g, 930, 268, 130, 12, '#8a5a78', 10);
  cube(g, 940, 232, 36, 36, CORAL, 8);
  cube(g, 984, 244, 24, 24, MINT, 6);
  cube(g, 1014, 220, 30, 48, BUTTER, 8);
  cube(g, 946, 208, 24, 24, PINK, 6);
  // a window
  g.fillStyle = NAVY;
  g.fillRect(1094, 104, 152, 182);
  const win = g.createLinearGradient(0, 110, 0, 280);
  win.addColorStop(0, '#8f7df0');
  win.addColorStop(1, '#ffe2a8');
  g.fillStyle = win;
  g.fillRect(1100, 110, 140, 170);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.fillRect(1120, 150, 50, 22);
  g.fillRect(1140, 134, 44, 22);
  g.fillStyle = '#7fd6c4';
  g.fillRect(1100, 240, 60, 40);
  g.fillRect(1160, 220, 80, 60);
  g.fillStyle = NAVY;
  g.fillRect(1167, 110, 6, 170);

  g.fillStyle = tones(TEAL).deep; // door frame
  g.fillRect(d.x - 10, d.y - 10, d.w + 20, d.h + 10);
  cube(g, sc.x - 18, sc.y - 30, sc.w + 36, 20, CREAM, 8); // screen housing

  for (const desk of c.desks) {
    g.fillStyle = 'rgba(42,36,86,0.16)';
    g.beginPath();
    g.ellipse(desk.x + 4, desk.y + 4, 86, 10, 0, 0, Math.PI * 2);
    g.fill();
    cube(g, desk.x - 66, desk.y - 70, 14, 70, CREAM, 6);
    cube(g, desk.x + 52, desk.y - 70, 14, 70, CREAM, 6);
    cube(g, desk.x - 74, desk.y - 84, 148, 14, MINT, 10);
    cube(g, desk.x - 30, desk.y - 52, 60, 52, desk.isSeat ? BUTTER : LILAC, 10);
  }
  const p = c.projector;
  cube(g, p.x - 34, p.y - 14, 68, 34, CREAM, 10);
  g.fillStyle = TEAL;
  g.fillRect(p.x - 9, p.y - 6, 18, 18);
}

export async function setup({ layout }) {
  extLayer = layer((g) => paintExterior(g, layout));
  roomLayer = layer((g) => paintRoom(g, layout));
  // The order the logo's blocks arrive in: left to right, bottom up, shuffled.
  const cols = LOGO_WIDTH / 15, rows = LOGO_HEIGHT / 15, r = rng(8);
  cells = [];
  for (let cx = 0; cx < cols; cx++) {
    for (let cy = 0; cy < rows; cy++) cells.push({ cx, cy, at: (cx / cols) * 0.62 + (1 - cy / rows) * 0.2 + r() * 0.18 });
  }
}

// EXTERIOR

export function drawBackground(ctx, s) {
  ctx.drawImage(extLayer, 0, 0, 1280, 720);
  for (let i = 0; i < 4; i++) { // clouds made of blocks
    const x = ((i * 390 + s.t * (9 + i * 4)) % 1560) - 140, y = 60 + i * 44;
    cube(ctx, x, y, 110, 26, '#ffffff', 8);
    cube(ctx, x + 26, y - 22, 56, 24, '#ffffff', 8);
  }
}

export function drawBuilding() {
  // The school is painted into the same layer as the street.
}

export function drawDoor(ctx, s) {
  blockDoor(ctx, s.layout.exterior.door, s.door.open, 2, 3, TEAL);
}

// CLASSROOM

const CLASS = [
  { w: 74, h: 88, col: TEAL, top: 'ears' },
  { w: 60, h: 112, col: PINK, top: 'hat' },
  null,
  { w: 92, h: 70, col: '#7f9cf5', top: 'stack' },
  { w: 70, h: 96, col: MINT, top: 'aerial' },
];

function classmate(ctx, m, t, i) {
  ctx.save();
  ctx.translate(0, -m.h / 2);
  ctx.rotate(Math.sin(t * 1.7 + i * 2) * 0.03);
  ctx.save();
  ctx.scale(m.w / 80, m.h / 80);
  tile(ctx, 80, m.col);
  ctx.restore();
  ctx.fillStyle = tones(m.col).dark; // a little backpack
  ctx.fillRect(-m.w * 0.22, -m.h * 0.08, m.w * 0.44, m.h * 0.32);
  const top = -m.h / 2;
  if (m.top === 'ears') {
    for (const d of [-1, 1]) { ctx.save(); ctx.translate(d * m.w * 0.3, top - 9); tile(ctx, 20, m.col); ctx.restore(); }
  } else if (m.top === 'hat') {
    ctx.save(); ctx.translate(0, top - 8); ctx.scale(2.2, 0.7); tile(ctx, 24, BUTTER); ctx.restore();
    ctx.save(); ctx.translate(0, top - 26); tile(ctx, 26, BUTTER); ctx.restore();
  } else if (m.top === 'stack') {
    ctx.save(); ctx.translate(-14, top - 15); tile(ctx, 30, CORAL); ctx.restore();
    ctx.save(); ctx.translate(-10, top - 41); ctx.rotate(0.2); tile(ctx, 22, BUTTER); ctx.restore();
  } else {
    ctx.fillStyle = NAVY;
    ctx.fillRect(-2, top - 26, 4, 28);
    ctx.save(); ctx.translate(0, top - 30); ctx.rotate(t * 2 + i); tile(ctx, 14, CORAL); ctx.restore();
  }
  ctx.restore();
}

export function drawClassroom(ctx, s) {
  const c = s.layout.classroom;
  ctx.drawImage(roomLayer, 0, 0, 1280, 720);
  blockDoor(ctx, c.door, s.classroomDoor.open, 2, 4, TEAL);
  // Classmates hop as Cubby thumps past, and jump at the reveal.
  c.desks.forEach((desk, i) => {
    const m = CLASS[i];
    if (!m) return;
    const tt = s.projector.time - 0.12 - i * 0.07;
    const jump = s.projector.on && tt > 0 && tt < 0.5 ? Math.sin((Math.PI * tt) / 0.5) * 18 : 0;
    const thump = s.char.pose === 'walk' ? clamp(1 - Math.abs(s.char.x - desk.x) / 110) * 7 : 0;
    ctx.save();
    ctx.translate(desk.x, desk.y - 52 - jump - thump);
    classmate(ctx, m, s.t, i);
    ctx.restore();
  });
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen, P = s.projector, pr = s.layout.classroom.projector;
  const cx = sc.x + sc.w / 2, cy = sc.y + sc.h / 2, tt = P.time;
  if (P.on) {
    ctx.fillStyle = 'rgba(30,22,80,0.48)'; // lights down
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = 'rgba(255,244,220,0.1)'; // the beam
    ctx.beginPath();
    ctx.moveTo(pr.x - 8, pr.y - 4);
    ctx.lineTo(sc.x, sc.y + sc.h);
    ctx.lineTo(sc.x + sc.w, sc.y + sc.h);
    ctx.lineTo(pr.x + 8, pr.y - 4);
    ctx.fill();
  }
  ctx.fillStyle = NAVY;
  ctx.fillRect(sc.x - 7, sc.y - 7, sc.w + 14, sc.h + 14);
  ctx.fillStyle = P.on ? '#3a2f8a' : '#cfc8ee';
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  if (!P.on) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(sc.x + 20, sc.y + 20, 60, 60);
    return;
  }
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();
  ctx.globalAlpha = tt < 0.2 && Math.floor(tt * 30) % 2 ? 0.5 : 1;
  const bg = ctx.createLinearGradient(0, sc.y, 0, sc.y + sc.h);
  bg.addColorStop(0, '#4a3cb0');
  bg.addColorStop(1, '#2a2456');
  ctx.fillStyle = bg;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; // a building grid
  for (let x = sc.x; x < sc.x + sc.w; x += 24) ctx.fillRect(x, sc.y, 1, sc.h);
  for (let y = sc.y; y < sc.y + sc.h; y += 24) ctx.fillRect(sc.x, y, sc.w, 1);
  cube(ctx, sc.x + 40, sc.y + sc.h - 58, sc.w - 80, 14, TEAL, 8); // the baseplate

  // The wordmark is built block by block, then stands as a slab.
  const lw = sc.w * 0.78, k = lw / LOGO_WIDTH, cell = 15 * k;
  const lx = cx - lw / 2, ly = cy - 16 - (LOGO_HEIGHT * k) / 2;
  const built = progress(tt, 0, 1.05) * 1.02;
  const bounce = built >= 1 ? Math.sin(Math.PI * progress(tt, 1.05, 1.35)) * 5 : 0;
  ctx.save();
  if (built < 1) {
    ctx.beginPath();
    for (const c of cells) if (c.at <= built) ctx.rect(lx + c.cx * cell - 0.5, ly + c.cy * cell - 7, cell + 7.5, cell + 7.5);
    ctx.clip();
  }
  for (let i = 6; i >= 1; i--) drawOmarchyLogo(ctx, cx + i, cy - 16 - i - bounce, lw, i > 3 ? tones(CORAL).deep : CORAL);
  drawOmarchyLogo(ctx, cx, cy - 16 - bounce, lw, CREAM);
  ctx.restore();
  if (built < 1) { // the blocks on their way down
    for (const c of cells) {
      const u = (c.at - built) / 0.06;
      if (u <= 0 || u > 1) continue;
      ctx.fillStyle = [BUTTER, MINT, PINK][(c.cx + c.cy) % 3];
      ctx.fillRect(lx + c.cx * cell, ly + c.cy * cell - u * u * 70, cell, cell);
    }
  }
  const r = rng(31); // spare blocks tumble around it
  for (let i = 0; i < 10; i++) {
    const x = sc.x + 16 + r() * (sc.w - 32), y = i % 2 ? sc.y + 14 + r() * 36 : sc.y + sc.h - 34 + r() * 16;
    const sz = 7 + r() * 9, a = progress(tt, 1 + i * 0.05, 1.3 + i * 0.05);
    ctx.save();
    ctx.translate(x, y + Math.sin(tt * 2 + i) * 4);
    ctx.rotate(tt * (0.6 + r()) + i);
    ctx.scale(a, a);
    tile(ctx, sz, [BUTTER, MINT, PINK, CORAL][i % 4]);
    ctx.restore();
  }
}

// CUBBY AND THE CUBELINGS

const MINI = [{ off: 62, col: BUTTER }, { off: 98, col: MINT }, { off: 132, col: LILAC }];

function mini(ctx, x, y, size, rot, col, eyes) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  tile(ctx, size, col);
  ctx.fillStyle = NAVY;
  if (eyes) {
    ctx.fillRect(-size * 0.24, -size * 0.12, size * 0.16, size * 0.2);
    ctx.fillRect(size * 0.1, -size * 0.12, size * 0.16, size * 0.2);
  } else ctx.fillRect(-size * 0.1, -size * 0.1, size * 0.2, size * 0.2);
  ctx.restore();
}

// The cubelings hop along behind, each a little later than the last.
function minisFollow(ctx, d, total, ms, pop = () => 0) {
  MINI.forEach((m, i) => {
    const run = total - m.off;
    const stride = run / Math.round(run / 55);
    const q = Math.max(0, d - m.off) / stride;
    const n = Math.floor(q + 1e-6), f = clamp(q - n);
    const x = -Math.min(d, m.off);
    const up = Math.sin(Math.PI * f) * ms * 0.9 + pop(i);
    shadow(ctx, ms * 0.5, 0.18, x);
    mini(ctx, x, -ms / 2 - up, ms, (n + easeInOut(f)) * (Math.PI / 2), m.col, true);
  });
}

function cubby(ctx, o) {
  ctx.save();
  ctx.translate(0, -o.h);
  ctx.rotate(o.rot ?? 0);
  ctx.scale(o.sx ?? 1, o.sy ?? 1);
  tile(ctx, o.side, HERO);
  if (o.back) back(ctx, o.side, o.t, o.keySpeed);
  else face(ctx, o.side, o.t, o.mood);
  ctx.restore();
}

export function drawCharacter(ctx, s) {
  const c = s.char, t = s.t;
  const ext = s.scene === 'exterior';
  const side = ext ? 81.25 : 97.5; // 12 and 6 quarter-turns across each set
  const ms = ext ? 26 : 28;
  const total = ext ? 975 : 585;
  ctx.translate(c.x, c.y);

  if (c.pose === 'run' || c.pose === 'walk') {
    const r = roll(c.distance, side);
    minisFollow(ctx, c.distance, total, ms);
    shadow(ctx, side * 0.55, 0.22);
    if (r.f < 0.35 && c.distance > side) { // each landing kicks up a few crumbs
      const u = r.f / 0.35;
      ctx.fillStyle = `rgba(255,244,220,${1 - u})`;
      for (let i = 0; i < 4; i++) {
        const d = i % 2 ? 1 : -1;
        ctx.fillRect(d * (side * 0.45 + u * (16 + i * 9)) - 4, -4 - Math.sin(Math.PI * u) * (10 + i * 6), 8, 8);
      }
    }
    cubby(ctx, { side, t, h: r.h, rot: r.rot });
  } else if (c.pose === 'stop') {
    minisFollow(ctx, total, total, ms);
    shadow(ctx, side * 0.55, 0.22);
    cubby(ctx, { side, t, h: side / 2, rot: Math.sin(c.p * Math.PI * 3) * 0.09 * (1 - c.p) });
  } else if (c.pose === 'open') {
    // A flip, then a ground-pound that shakes the door to pieces.
    const jp = progress(c.p, 0, 0.42), q = progress(c.p, 0.42, 0.85);
    const alt = Math.sin(Math.PI * jp) * 86;
    const sq = c.p > 0.42 ? (1 - q) * (1 - q) : 0;
    minisFollow(ctx, total, total, ms, (i) => Math.sin(Math.PI * progress(c.p, 0.44 + i * 0.07, 0.8 + i * 0.07)) * (34 + i * 8));
    shadow(ctx, side * 0.55 * (1 - alt / 220), 0.22);
    if (c.p > 0.42 && q < 1) {
      ctx.fillStyle = `rgba(255,244,220,${1 - q})`;
      for (let i = 0; i < 8; i++) {
        const d = i % 2 ? 1 : -1, far = 44 + easeOut(q) * (40 + i * 16);
        ctx.fillRect(d * far - 5, -5 - Math.sin(Math.PI * q) * (14 + i * 7), 10, 10);
      }
    }
    const sy = 1 - 0.36 * sq;
    cubby(ctx, { side, t, h: (side / 2) * sy + alt, rot: easeInOut(jp) * Math.PI * 2, sx: 1 + 0.36 * sq, sy, mood: jp > 0 && q < 1 ? 1 : 0 });
  } else if (c.pose === 'enter') {
    // Turns its back, hops into the doorway, and the cubelings file in after.
    const go = easeInOut(c.p), sc = lerp(1, 0.5, go);
    MINI.forEach((m, i) => {
      const u = easeInOut(progress(c.p, 0.1 + i * 0.1, 0.62 + i * 0.1));
      ctx.globalAlpha = 1 - progress(c.p, 0.72, 0.98);
      const size = ms * lerp(1, 0.55, u);
      mini(ctx, lerp(-m.off, 0, u), -size / 2 - Math.abs(Math.sin(u * Math.PI * 3)) * 16, size, u * Math.PI * 2, m.col, u < 0.2);
    });
    ctx.globalAlpha = 1 - progress(c.p, 0.6, 0.95);
    const turn = Math.sin((Math.PI / 2) * progress(c.p, 0, 0.12));
    cubby(ctx, { side: side * sc, t, back: true, keySpeed: 8, sx: turn, h: (side * sc) / 2 + Math.abs(Math.sin(c.p * Math.PI * 3.5)) * 18 * (1 - go * 0.5) });
  } else if (c.pose === 'stand') {
    const pop = lerp(0.8, 1, easeOut(c.p)) + 0.1 * Math.sin(Math.PI * Math.min(1, c.p * 2));
    shadow(ctx, side * 0.55, 0.22);
    cubby(ctx, { side, t, h: (side / 2) * pop, sx: 2 - pop, sy: pop });
  } else if (c.pose === 'sit') {
    // Arrives upside down, somersaults onto the stool, and the cubelings stack up on top.
    const jp = progress(c.p, 0, 0.6), e = easeInOut(jp);
    const land = c.p > 0.6 ? Math.sin(Math.PI * progress(c.p, 0.6, 0.82)) : 0;
    const flip = progress(c.p, 0.12, 0.42);
    const sy = 1 - 0.16 * land;
    cubby(ctx, { side, t, back: flip > 0.5, sx: Math.abs(Math.cos(Math.PI * flip)) * (1 + 0.14 * land), sy, h: 52 * e + (side / 2) * sy + Math.sin(Math.PI * jp) * 96, rot: Math.PI + Math.PI * e });
    MINI.forEach((m, i) => {
      const w = progress(c.p, 0.4 + i * 0.14, 0.7 + i * 0.14), u = easeInOut(w);
      mini(ctx, lerp(-m.off, 0, u), lerp(-ms / 2, -(52 + side + ms * i + ms / 2), u) - Math.sin(Math.PI * w) * 44, ms, u * Math.PI * 2, m.col, w < 0.3);
    });
  } else {
    // Seated, back to the camera, a totem of cubelings on its head.
    const tt = s.projector.time;
    const hop = Math.sin(Math.PI * progress(tt, 0, 0.4)) * 14;
    cubby(ctx, { side, t, back: true, keySpeed: tt > 0 && tt < 2.5 ? 10 : 3, h: 52 + side / 2 + hop });
    MINI.forEach((m, i) => {
      const jump = hop + Math.sin(Math.PI * progress(tt, 0.12 + i * 0.09, 0.7 + i * 0.09)) * (26 + i * 20);
      const sway = Math.sin(t * 2.2 + i) * 1.2 * (i + 1);
      mini(ctx, sway, -(52 + side + ms * i + ms / 2) - jump, ms, sway * 0.02 + (jump > hop + 1 ? easeInOut(progress(tt, 0.12 + i * 0.09, 0.7 + i * 0.09)) * Math.PI * 2 : 0), m.col, false);
    });
  }
}

// A soft vignette, like a diorama box.
export function drawOverlay(ctx) {
  const v = ctx.createRadialGradient(640, 360, 340, 640, 360, 820);
  v.addColorStop(0, 'rgba(42,36,86,0)');
  v.addColorStop(1, 'rgba(42,36,86,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);
}
