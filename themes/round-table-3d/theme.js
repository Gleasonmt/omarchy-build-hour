// themes/round-table-3d/theme.js: a storybook castle, modelled, lit and animated in Blender.
//
// Sir Rollo gets around by log-rolling on top of the Round Table. He overshoots, opens the
// castle door with his helmet, carries the table in on his back, rolls it to his seat, and it
// lands as his desk. A baby dragon is the projector.
//
// Everything you see is a Blender render (scripts in blender/). This file picks the right frame
// for the moment s.t and adds the light that moves: glows, dust, embers and the dragon's fire.

import { lerp, clamp, progress, easeOut, easeInOut, rng } from '../../engine/helpers.js';

const TAU = Math.PI * 2;
const img = {};
let sheets, frames, glow, dustPuff, vignette, puffs;

export async function setup({ loadImage, loadJSON }) {
  const names = ['ext_scene', 'clouds', 'sky', 'hall_0', 'hall_1', 'screen_off', 'screen_on', 'screen_hot'];
  const atlas = await loadJSON('img/atlas.json');
  frames = atlas.frames;
  // Keep them as bitmaps: a plain <img> can be thrown away and decoded again in the middle of the scene.
  const load = async (path) => createImageBitmap(await loadImage(path));
  const [pics, pages] = await Promise.all([
    Promise.all(names.map((n) => load(`img/${n}.webp`))),
    Promise.all(atlas.sheets.map((n) => load(`img/${n}`))),
  ]);
  names.forEach((n, i) => (img[n] = pics[i]));
  sheets = pages;

  glow = disc(128, [[0, 'rgba(255,190,90,1)'], [0.25, 'rgba(255,130,40,0.5)'], [0.6, 'rgba(255,90,20,0.12)'], [1, 'rgba(255,80,10,0)']]);
  dustPuff = disc(64, [[0, 'rgba(226,190,150,0.8)'], [0.5, 'rgba(200,160,130,0.4)'], [1, 'rgba(180,140,120,0)']]);
  vignette = canvas(640, 360);
  const v = vignette.getContext('2d');
  const g = v.createRadialGradient(320, 175, 170, 320, 180, 390);
  g.addColorStop(0, 'rgba(12,4,20,0)');
  g.addColorStop(1, 'rgba(12,4,20,0.62)');
  v.fillStyle = g;
  v.fillRect(0, 0, 640, 360);

  // Dust kicked up by the rim: one puff every 26 px, stamped with the moment the wheel gets there.
  const r = rng(12);
  puffs = [];
  let next = 40;
  for (let t = 0; t < 4; t += 1 / 240) {
    const d = runDistance(t);
    if (d < next) continue;
    puffs.push({ x: -60 + d - 30, t, vx: -20 - r() * 30, up: 14 + r() * 26, size: 16 + r() * 18 });
    next += 26;
  }
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function disc(size, stops) {
  const c = canvas(size, size);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

// The same run as engine/timeline.js: steady, then braking over the last 15%.
function runDistance(t) {
  const p = t / 4;
  const v = 1 / 0.925;
  const k = Math.max(0, p - 0.85);
  return 975 * (v * p - (v * k * k) / 0.3);
}

// Draw a packed frame. (x, y) is where the original frame's (ax, ay) pixel lands; scale is world px per frame px.
function sprite(ctx, name, x, y, ax, ay, scale) {
  const f = frames[name];
  if (!f) throw new Error(`no frame called ${name}`);
  const [sheet, sx, sy, w, h, ox, oy] = f;
  ctx.drawImage(sheets[sheet], sx, sy, w, h, x + (ox - ax) * scale, y + (oy - ay) * scale, w * scale, h * scale);
}

function light(ctx, x, y, r, a) {
  if (a <= 0) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glow, x - r, y - r, r * 2, r * 2);
}

function shadow(ctx, x, y, w, a) {
  ctx.fillStyle = '#0b0510';
  for (const k of [1, 0.72, 0.45]) {
    ctx.globalAlpha = a * 0.34;
    ctx.beginPath();
    ctx.ellipse(x, y, w * k, w * k * 0.13, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const pad = (n, w = 2) => String(n).padStart(w, '0');
const loop = (t, fps, n) => pad(((Math.floor(t * fps) % n) + n) % n);
const flicker = (t, k) => 0.82 + 0.1 * Math.sin(t * 13 + k) + 0.08 * Math.sin(t * 29 + k * 3);

function torch(ctx, x, y, size, t, k) {
  sprite(ctx, `flame${loop(t + k * 0.23, 16, 16)}`, x, y, 50, 138, size);
  ctx.globalCompositeOperation = 'lighter';
  light(ctx, x, y - 24, 95, 0.42 * flicker(t, k));
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// EXTERIOR

const SPIRES = [[549, 180, 0.4], [690, 58, 0.24], [741, 80, 0.26], [1008, 87, 0.24], [1068, 78, 0.26], [1226, 157, 0.4]];

export function drawBackground(ctx, s) {
  ctx.drawImage(img.sky, 0, 0, 1280, 720);
  ctx.drawImage(img.clouds, s.t * 7 - 6, 0, 1280, 720);
  SPIRES.forEach(([x, y, k], i) => sprite(ctx, `flag${loop(s.t + i * 0.31, 14, 16)}`, x, y + 3, 16, 156, k));
}

export function drawBuilding(ctx, s) {
  ctx.drawImage(img.ext_scene, 0, 0, 1280, 720);
  // Windmill
  ctx.save();
  ctx.translate(177.5, 440);
  ctx.rotate(0.3 + s.t * 0.7);
  sprite(ctx, 'sails', 0, 0, 105, 105, 0.58);
  ctx.restore();
}

export function drawDoor(ctx, s) {
  const open = s.door.open;
  if (open > 0) {
    // Blend neighbouring frames so the swing is smooth in the push-in.
    const f = open * 15;
    const a = Math.floor(f);
    sprite(ctx, `door${pad(a)}`, 780, 380, 0, 0, 0.5);
    if (f > a) {
      ctx.globalAlpha = f - a;
      sprite(ctx, `door${pad(a + 1)}`, 780, 380, 0, 0, 0.5);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'lighter';
    light(ctx, 915, 560, 190, 0.14 * open * flicker(s.t, 2));
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  torch(ctx, 836, 457, 0.36, s.t, 0);
  torch(ctx, 1002, 457, 0.36, s.t, 1.7);
}

// CLASSROOM

const reveal = (t) => progress(t, 10.5, 10.62); // the hall's light changes with the first burst of fire

export function drawClassroom(ctx, s) {
  const on = reveal(s.t);
  if (on < 1) ctx.drawImage(img.hall_0, 0, 0, 1280, 720);
  if (on > 0) {
    ctx.globalAlpha = on;
    ctx.drawImage(img.hall_1, 0, 0, 1280, 720);
    ctx.globalAlpha = 1;
  }
  const open = s.classroomDoor.open;
  if (open > 0.01) sprite(ctx, `hdoor${pad(Math.round(open * 11))}`, 30, 360, 0, 0, 1 / 1.5);

  torch(ctx, 191, 422, 0.36, s.t, 0.6);
  ctx.globalCompositeOperation = 'lighter';
  [[288, 62, 110], [990, 62, 110], [345, 88, 60], [935, 88, 60]].forEach(([x, y, r], i) => light(ctx, x, y, r, 0.24 * flicker(s.t, i * 2)));
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  drawMates(ctx, s.t);
}

// A viking, a wizard, a king and a jester. They sway, then leap up for the reveal.
function drawMates(ctx, t) {
  [340, 520, 880, 1060].forEach((x, k) => {
    shadow(ctx, x, 597, 40, 0.75);
    let f = Math.floor((t - 10.5) * 24 + 1e-4);
    if (f > 35) f = 12 + ((f - 12) % 24);
    sprite(ctx, `m${k}_${t < 10.5 ? 'idle_' + loop(t + k * 0.4, 12, 24) : 'cheer_' + pad(f)}`, 225, 395, 0, 0, 1 / 1.5);
  });
}

const JAG = (() => {
  const r = rng(77);
  return Array.from({ length: 72 }, () => 0.86 + r() * 0.28);
})();

function burnPath(ctx, cx, cy, r) {
  ctx.beginPath();
  JAG.forEach((j, i) => {
    const a = (i / JAG.length) * TAU;
    ctx.lineTo(cx + Math.cos(a) * r * j * 1.25, cy + Math.sin(a) * r * j);
  });
  ctx.closePath();
}

const EMBERS = (() => {
  const r = rng(31);
  return Array.from({ length: 70 }, () => ({ a: r() * TAU, v: 40 + r() * 150, born: r() * 0.5, life: 0.7 + r() * 1.5, size: 3 + r() * 7, w: r() * TAU }));
})();

// The tapestry. Dragon fire burns the wordmark on to it, white hot, and it cools to gold.
export function drawProjector(ctx, s) {
  const { x, y, w, h } = s.layout.classroom.screen;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const tt = s.projector.time;
  const burn = s.projector.on ? lerp(42, 330, easeOut(clamp(tt / 0.75))) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (burn < 320) ctx.drawImage(img.screen_off, x, y, w, h);
  if (s.projector.on) {
    ctx.save();
    if (burn < 320) {
      burnPath(ctx, cx, cy, burn);
      ctx.clip();
    }
    ctx.drawImage(img.screen_on, x, y, w, h);
    ctx.globalCompositeOperation = 'lighter';
    light(ctx, cx, cy, 300, (0.75 * (1 - progress(tt, 0.1, 1.3)) + 0.10 * flicker(s.t, 1)) * (1 - s.handoff));
    // White-hot letters, cooling
    const hot = 1 - easeInOut(progress(tt, 0.25, 1.35));
    if (hot > 0) {
      ctx.globalAlpha = hot;
      ctx.drawImage(img.screen_hot, x, y, w, h);
    }
    // A glint sweeps across the gold
    for (const start of [1.45, 2.35]) {
      const p = progress(tt, start, start + 0.65);
      if (p <= 0 || p >= 1) continue;
      const gx = lerp(x - 60, x + w + 60, p);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(gx - 6, y);
      ctx.lineTo(gx + 30, y);
      ctx.lineTo(gx - 30, y + h);
      ctx.lineTo(gx - 66, y + h);
      ctx.clip();
      ctx.globalAlpha = 0.6;
      ctx.drawImage(img.screen_hot, x, y, w, h);
      ctx.restore();
    }
    ctx.restore();
    if (burn < 320) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      for (const [lw, col] of [[22, 'rgba(255,70,10,0.25)'], [9, 'rgba(255,130,30,0.6)'], [3, 'rgba(255,235,170,1)']]) {
        burnPath(ctx, cx, cy, burn);
        ctx.lineWidth = lw;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  if (!s.projector.on) return;
  // The dragon's beam, and embers drifting off the cloth
  ctx.globalCompositeOperation = 'lighter';
  const away = 1 - progress(s.t, 13.3, 13.7);
  const mouth = [561, 622];
  const g = ctx.createLinearGradient(mouth[0], mouth[1], cx, y + h);
  g.addColorStop(0, 'rgba(255,170,70,0.5)');
  g.addColorStop(0.4, 'rgba(255,130,40,0.1)');
  g.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.globalAlpha = (0.16 + 0.6 * (1 - progress(tt, 0.2, 0.9))) * flicker(s.t, 5) * away;
  ctx.fillStyle = g;
  for (let i = 1; i <= 6; i++) { // nested cones, so the beam has soft edges
    const half = (w / 2) * (i / 6);
    ctx.beginPath();
    ctx.moveTo(mouth[0] - 4, mouth[1]);
    ctx.lineTo(cx - half, y + h);
    ctx.lineTo(cx + half, y + h);
    ctx.lineTo(mouth[0] + 4, mouth[1]);
    ctx.fill();
  }
  for (const e of EMBERS) {
    const age = tt - e.born;
    if (age <= 0 || age >= e.life) continue;
    const q = age / e.life;
    const far = 60 + e.v * easeOut(q) * 1.3;
    light(ctx, cx + Math.cos(e.a) * far * 1.6 + Math.sin(age * 5 + e.w) * 8, cy + Math.sin(e.a) * far * 0.8 - 40 * q * q, e.size, (1 - q) * 1.2);
  }
}

// SIR ROLLO

const STRIDE = (TAU * 0.42) / 3; // units rolled per stride: see blender/knight.py

export function drawCharacter(ctx, s) {
  const { x, y, pose, p, distance } = s.char;
  const t = s.t;
  const e = 1e-4;
  if (s.scene === 'exterior') {
    drawDust(ctx, t);
    let name;
    if (t < 3.4) {
      const u = (distance / 100 / STRIDE) % 1;
      name = `run_${pad(Math.floor(u * 20) % 20, 3)}`;
    } else {
      name = `ext_${pad(clamp(Math.floor((t - 3.4) * 30 + e), 0, 92), 3)}`;
    }
    const gone = pose === 'enter' ? progress(p, 0.6, 0.95) : 0;
    if (t < 4.14) shadow(ctx, x, y + 2, 46, 0.9);
    else {
      const tx = 66 * (easeInOut(progress(t, 4.12, 4.55)) - easeInOut(progress(t, 4.68, 5.05)));
      shadow(ctx, x + tx, y + 3, 44, 0.9 * (1 - gone));
      if (t < 5.1) shadow(ctx, x, y + 4, 34, 0.7 * progress(t, 4.3, 4.6));
    }
    ctx.globalAlpha = 1 - gone;
    sprite(ctx, name, x, y, 270, 521, 0.5);
    ctx.globalAlpha = 1;
    drawBonk(ctx, x, t);
    return;
  }

  // The stool waits for him, then becomes part of his frames.
  const seat = s.layout.classroom.seat;
  shadow(ctx, seat.x, seat.y + 1, 36, 0.8);
  if (t < 9.4) sprite(ctx, 'stool', seat.x, seat.y, 225, 495, 1 / 1.5);
  // The classmates sit further back, so he rolls past in front of them (see drawMates).
  let name;
  if (t < 7.566) name = `in_${pad(clamp(Math.floor((t - 6.5) * 30 + e), 0, 32), 3)}`;
  else if (t < 9) {
    const u = (distance / 123 / STRIDE) % 1;
    name = `walk_${pad(Math.floor(u * 20) % 20, 3)}`;
  } else if (t < 10.5) name = `sit_${pad(clamp(Math.floor((t - 9) * 30 + e), 0, 45), 3)}`;
  else {
    let f = Math.floor((t - 10.5) * 30 + e);
    if (f > 59) f = 30 + ((f - 30) % 30);
    name = `cheer_${pad(f, 3)}`;
  }
  if (t < 9.5) shadow(ctx, x, y + 2, 56, 0.9);
  else shadow(ctx, x, lerp(y, 594, progress(t, 9.5, 9.9)), 62, 0.7);
  sprite(ctx, name, x, y, 225, 495, 1 / 1.5);
  // The table landing
  const thud = progress(t, 9.9, 10.35);
  if (thud > 0 && thud < 1) {
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      const far = 40 + (18 + i * 5) * easeOut(thud);
      ctx.globalAlpha = 0.5 * (1 - thud);
      const r = 12 + 16 * thud;
      ctx.drawImage(dustPuff, x + side * far - r, 592 - 14 * thud * (i % 3) - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawDust(ctx, t) {
  for (const q of puffs) {
    const age = t - q.t;
    if (age <= 0 || age > 0.9) continue;
    const k = age / 0.9;
    const r = q.size * (0.5 + k);
    ctx.globalAlpha = 0.55 * (1 - k) * Math.min(1, age * 14);
    ctx.drawImage(dustPuff, q.x + q.vx * k - r, 598 - q.up * easeOut(k) - r * 0.6, r * 2, r * 1.5);
  }
  ctx.globalAlpha = 1;
}

// Helmet meets door: a burst of dust and splinters.
const CHIPS = (() => {
  const r = rng(5);
  return Array.from({ length: 22 }, () => ({ a: -Math.PI * r(), v: 60 + r() * 130, s: 2 + r() * 5, spin: r() * 12, c: r() < 0.5 ? '#8a4a1c' : '#c98a3c' }));
})();

function drawBonk(ctx, x, t) {
  const k = progress(t, 4.44, 5.05);
  if (k <= 0 || k >= 1) return;
  const age = k * 0.61;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const r = 14 + 26 * easeOut(k);
    ctx.globalAlpha = 0.6 * (1 - k);
    ctx.drawImage(dustPuff, x + Math.cos(a) * 62 * easeOut(k) - r, 520 + Math.sin(a) * 40 * easeOut(k) - r, r * 2, r * 2);
  }
  for (const c of CHIPS) {
    const px = x + Math.cos(c.a) * c.v * age;
    const py = 515 + Math.sin(c.a) * c.v * age + 330 * age * age;
    if (py > 602) continue;
    ctx.save();
    ctx.globalAlpha = 1 - k * k;
    ctx.translate(px, py);
    ctx.rotate(c.spin * age * 3);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s, -c.s / 4, c.s * 2, c.s / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// IN FRONT

const MOTES = (() => {
  const r = rng(8);
  return Array.from({ length: 34 }, () => ({ x: r() * 1280, y: r() * 560 + 60, s: 1.6 + r() * 2.6, v: 5 + r() * 12, w: r() * TAU }));
})();

export function drawForeground(ctx, s) {
  const t = s.t;
  if (s.scene === 'exterior') {
    // A jousting snail, straight out of a manuscript margin. He hops when the wheel thunders by.
    const near = progress(t, 1.75, 2.15);
    const hop = near > 0 && near < 1 ? Math.sin(Math.PI * near) * 16 : 0;
    const sx = 470 + t * 5;
    shadow(ctx, sx - 8, 645, 44, 0.7);
    sprite(ctx, 'snail', sx, 645 - hop, 240, 180, 0.3333);
    return;
  }
  // Candle-lit dust in the air
  ctx.globalCompositeOperation = 'lighter';
  for (const m of MOTES) {
    const y = ((((m.y - t * m.v) % 640) + 640) % 640);
    const overScreen = m.x > 380 && m.x < 900 && y < 350;
    if (!overScreen) light(ctx, m.x + Math.sin(t * 0.7 + m.w) * 14, y, m.s * 2, 0.35 + 0.3 * Math.sin(t * 2 + m.w));
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // The projector: a baby dragon on a cushion
  const on = s.projector.on ? 1 : 0;
  sprite(ctx, `dragon${on}_${loop(t, 14, 16)}`, 480, 590, 0, 0, 1 / 1.5);
  if (!on) return;
  // The first great breath rolls up the hall
  const tt = s.projector.time;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const p = (tt - i * 0.022) / 0.34;
    if (p <= 0 || p >= 1) continue;
    const r = lerp(12, 78, p);
    light(ctx, lerp(561, 640, p) + Math.sin(i * 2.4) * 34 * p, lerp(618, 215, p) + Math.cos(i * 3.1) * 24 * p, r, 0.75 * (1 - p * p));
  }
  light(ctx, 561, 620, 40, 0.8 * flicker(t, 3) * (1 - progress(t, 13.3, 13.7)));
}

export function drawOverlay(ctx, s) {
  ctx.drawImage(vignette, 0, 0, 1280, 720);
  const flash = s.projector.on ? 1 - progress(s.projector.time, 0, 0.22) : 0;
  if (flash > 0) {
    ctx.globalAlpha = 0.4 * flash;
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(0, 0, 1280, 720);
  }
}
