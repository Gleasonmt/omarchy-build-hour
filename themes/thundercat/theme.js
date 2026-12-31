// ThunderCat — Lion-O at the Build Hour.
//
// Who: Lion-O, lord of the ThunderCats. Red mane, tan fur, red tunic,
// blue legs, yellow boots, Claw Shield, Sword of Omens.
// How: he does not jog. Outside he pounces in long cat-bounds, sword
// lanced forward, body stretching flat at the top of each leap. Inside
// Cats' Lair he prowls, belly low and body long, cape and mane dragging.
// Rhythm: coil, spring, hang, squash. Cape and mane lag a beat behind.
// Moments: the Eye blasts the lair's mouth open; he dives through the
// fangs; he spins and drops onto the throne as the Eye wakes the screen.

import { lerp, clamp, easeInOut, easeOut, rng, gait, joint, drawOmarchyLogo } from '../../engine/helpers.js';

const INK = '#2a140e';
const C = {
  fur: '#f0a04a',
  muzzle: '#f6c48a',
  mane: '#e10600',
  maneLite: '#ff5a3c',
  tunic: '#d01218',
  cape: '#7c1020',
  blue: '#1e3a8a',
  boot: '#ffd23a',
  gold: '#e6b325',
  goldDeep: '#a36b12',
  shield: '#8fd4ea',
  blade: '#e7eef6',
  eye: '#7ef6ff',
  stone: '#f4ecdf',
  stoneShade: '#d9cdb6',
  stoneDeep: '#b7a48a',
  skyTop: '#1b0a2e',
  skyMid: '#6b2a6a',
  skyHot: '#ff8b6a',
  desert: '#c45a48',
  ground: '#b89270',
  groundDeep: '#8d6b4e',
  wall: '#f0d7b0',
  wallDeep: '#c9a67a',
  floor: '#6b422c',
  floorDeep: '#3d2418',
  banner: '#c8102e',
};

const HILT = {
  cocked: { dx: -0.18, dy: -0.02, a: -2.2 },
  ready: { dx: 0.08, dy: -0.16, a: -1.05 },
  forward: { dx: 0.26, dy: 0.02, a: -0.12 },
  low: { dx: 0.14, dy: 0.18, a: 0.95 },
  overhead: { dx: 0.02, dy: -0.3, a: -1.52 },
  // Point down across the lead knee. The prowl lean tips it further down,
  // so it reads as carried, not lunged.
  carry: { dx: 0.16, dy: 0.2, a: 0.62 },
};

const CROUCH = { rise: 0, lean: -0.18, hipDrop: 0.12, lag: 0.3, back: [-0.3, 0], front: [0.05, -0.02], sword: 'cocked', shield: 'back' };
const LAUNCH = { rise: 0.14, lean: 0.72, hipDrop: 0, lag: 0.95, back: [-0.36, -0.1], front: [0.32, -0.12], sword: 'forward', shield: 'back' };
const FLY = { rise: 0.48, lean: 1.02, hipDrop: 0, lag: 1, back: [-0.4, -0.16], front: [0.04, -0.24], sword: 'forward', shield: 'back' };
const LAND = { rise: 0, lean: 0.16, hipDrop: 0.1, lag: 0.2, back: [-0.04, 0], front: [0.26, 0], sword: 'ready', shield: 'hip' };

let bg = null;
let room = null;
let glowRed = null;
let glowCyan = null;
let glowWarm = null;

function plate(paint) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 720;
  const g = c.getContext('2d');
  g.lineJoin = 'round';
  g.lineCap = 'round';
  paint(g);
  return c;
}

function makeGlow(size, rgba) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = size / 2;
  const rad = g.createRadialGradient(r, r, 0, r, r, r);
  rad.addColorStop(0, rgba);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, size, size);
  return c;
}

function stamp(ctx, sprite, x, y, d, a) {
  if (!sprite || a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(sprite, x - d / 2, y - d / 2, d, d);
  ctx.restore();
}

function poly(ctx, pts, fill, sw = 2) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (sw) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function disk(ctx, x, y, r, fill, sw = 2) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (sw) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function oval(ctx, x, y, rx, ry, fill, sw = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (sw) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function catMark(ctx, x, y, r, color = INK) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, r * 0.15, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-r * 0.38, -r * 0.05);
  ctx.lineTo(-r * 0.55, -r * 0.85);
  ctx.lineTo(-r * 0.02, -r * 0.22);
  ctx.closePath();
  ctx.moveTo(r * 0.38, -r * 0.05);
  ctx.lineTo(r * 0.55, -r * 0.85);
  ctx.lineTo(r * 0.02, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function badge(ctx, x, y, r) {
  disk(ctx, x, y, r, C.gold, Math.max(1, r * 0.1));
  disk(ctx, x, y, r * 0.78, C.tunic, 0);
  catMark(ctx, x, y + r * 0.06, r * 0.62, '#1a0a0c');
}

function bolt(ctx, x0, y0, x1, y1, seed, color, width) {
  const rand = rng(seed);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  const n = 7;
  for (let i = 1; i < n; i++) {
    const p = i / n;
    ctx.lineTo(lerp(x0, x1, p) + (rand() - 0.5) * 26, lerp(y0, y1, p) + (rand() - 0.5) * 18);
  }
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function mod(a, n) {
  return ((a % n) + n) % n;
}

function mixKey(a, b, p) {
  const k = clamp(p);
  return {
    rise: lerp(a.rise, b.rise, k),
    lean: lerp(a.lean, b.lean, k),
    hipDrop: lerp(a.hipDrop, b.hipDrop, k),
    lag: lerp(a.lag, b.lag, k),
    back: [lerp(a.back[0], b.back[0], k), lerp(a.back[1], b.back[1], k)],
    front: [lerp(a.front[0], b.front[0], k), lerp(a.front[1], b.front[1], k)],
    sword: k < 0.5 ? a.sword : b.sword,
    shield: k < 0.5 ? a.shield : b.shield,
  };
}

function boundAt(u) {
  const keys = [0, 0.16, 0.38, 0.66, 1];
  const poses = [CROUCH, LAUNCH, FLY, LAND, CROUCH];
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1]) i++;
  const span = keys[i + 1] - keys[i] || 1;
  return mixKey(poses[i], poses[i + 1], (u - keys[i]) / span);
}

function motion(c, H) {
  const pose = c.pose;
  const p = c.p;
  const m = {
    pose,
    mode: 'side',
    rise: 0,
    lean: 0,
    hipDrop: 0,
    lag: 0.15,
    squash: 1,
    scale: 1,
    alpha: 1,
    sit: 0,
    sword: 'ready',
    swordFrom: null,
    swordMix: 1,
    twoHand: false,
    roar: 0,
    feet: null,
    energy: 1,
    phaseU: 0,
    shield: 'hip',
    sway: 0,
    maneShift: 0,
    neck: 0,
    perk: 0,
  };

  if (pose === 'run') {
    const stride = H * 0.92;
    const u = mod(c.distance || 0, stride) / stride;
    const energy = clamp((c.speed || 0) / 250);
    const b = boundAt(u);
    const plantB = { x: -0.1 * H, y: 0 };
    const plantF = { x: 0.14 * H, y: 0 };
    m.rise = b.rise * H * energy;
    m.lean = b.lean * energy;
    m.hipDrop = b.hipDrop * H * energy;
    m.lag = lerp(0.12, b.lag, energy);
    m.feet = {
      back: { x: lerp(plantB.x, b.back[0] * H, energy), y: lerp(0, b.back[1] * H, energy) },
      front: { x: lerp(plantF.x, b.front[0] * H, energy), y: lerp(0, b.front[1] * H, energy) },
    };
    m.sword = b.sword;
    m.shield = energy > 0.55 ? b.shield : 'hip';
    m.energy = energy;
    m.phaseU = u;
    m.maneShift = -b.lag * energy * 0.12 * H;
  } else if (pose === 'stop') {
    m.feet = { back: { x: -0.12 * H, y: 0 }, front: { x: 0.16 * H, y: 0 } };
    m.sword = 'ready';
    m.lag = lerp(0.6, 0.16, p);
    m.lean = lerp(0.1, 0, p);
    m.hipDrop = lerp(0.03 * H, 0, p);
    m.maneShift = lerp(-0.08 * H, 0, p);
  } else if (pose === 'open') {
    m.feet = { back: { x: -0.14 * H, y: 0 }, front: { x: 0.18 * H, y: 0 } };
    m.sword = 'overhead';
    m.swordFrom = 'ready';
    m.swordMix = easeOut(clamp(p / 0.42));
    m.twoHand = p > 0.22;
    m.roar = Math.sin(clamp((p - 0.28) / 0.45) * Math.PI);
    m.hipDrop = Math.sin(clamp(p / 0.45) * Math.PI) * 0.035 * H;
    m.lean = -0.06 * Math.sin(Math.PI * clamp(p / 0.6));
    m.lag = lerp(0.18, 0.04, p);
    m.shield = 'up';
  } else if (pose === 'enter') {
    m.sword = 'overhead';
    if (p < 0.24) {
      const u = p / 0.24;
      if (u < 0.5) {
        m.mode = 'side';
        m.squash = lerp(1, 0.12, u / 0.5);
        m.feet = { back: { x: -0.1 * H, y: 0 }, front: { x: 0.14 * H, y: 0 } };
      } else {
        m.mode = 'away';
        m.squash = lerp(0.12, 1, (u - 0.5) / 0.5);
      }
    } else {
      m.mode = 'away';
      const k = clamp((p - 0.16) / 0.5);
      m.alpha = 1 - easeInOut(k);
      m.rise = easeInOut(k) * 0.5 * H;
      m.scale = lerp(1, 0.5, k);
      m.lag = 0.85;
    }
  } else if (pose === 'stand') {
    m.feet = { back: { x: -0.06 * H, y: 0 }, front: { x: 0.1 * H, y: 0 } };
    m.sword = 'low';
    m.lag = 0.22 * (1 - p);
    m.lean = 0.04;
    m.maneShift = lerp(-0.06 * H, 0, p);
  } else if (pose === 'walk') {
    // One long step: reach, set the paw, drag the hind leg through.
    // The body stays low the whole way and gets longer as the paws split.
    const stride = H * 1.28;
    const u = mod(c.distance || 0, stride) / stride;
    const stretch = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    const energy = clamp((c.speed || 0) / 260);
    const feet = prowlFeet(c.distance || 0, stride);
    const plantB = { x: -0.18 * H, y: 0 };
    const plantF = { x: 0.22 * H, y: 0 };
    m.feet = {
      back: { x: lerp(plantB.x, feet.back.x, energy), y: lerp(0, feet.back.y, energy) },
      front: { x: lerp(plantF.x, feet.front.x, energy), y: lerp(0, feet.front.y, energy) },
    };
    m.hipDrop = lerp(0.08, 0.125 + 0.03 * stretch, energy) * H;
    m.lean = lerp(0.1, 0.26 + 0.24 * stretch, energy);
    m.lag = lerp(0.4, 1.05, energy);
    m.sword = 'carry';
    m.shield = 'back';
    m.sway = Math.sin(u * Math.PI * 2) * 0.02 * H * energy;
    m.maneShift = lerp(-0.04, -0.14 - 0.06 * stretch, energy) * H;
    m.neck = 0.06 * stretch * energy;
    m.phaseU = u;
    m.energy = energy;
  } else if (pose === 'sit') {
    if (p < 0.42) {
      const u = p / 0.42;
      if (u < 0.5) {
        m.mode = 'side';
        m.squash = lerp(1, 0.12, u / 0.5);
        m.sword = 'ready';
        m.feet = { back: { x: -0.06 * H, y: 0 }, front: { x: 0.1 * H, y: 0 } };
      } else {
        m.mode = 'away';
        m.squash = lerp(0.12, 1, (u - 0.5) / 0.5);
      }
    } else {
      m.mode = 'away';
      m.sit = easeInOut((p - 0.42) / 0.58);
    }
  } else {
    m.mode = 'away';
    m.sit = 1;
  }
  return m;
}

export async function setup({ layout }) {
  glowRed = makeGlow(128, 'rgba(255,40,48,0.85)');
  glowCyan = makeGlow(160, 'rgba(120,240,255,0.9)');
  glowWarm = makeGlow(96, 'rgba(255,180,60,0.8)');
  bg = plate((g) => paintExterior(g, layout));
  room = plate((g) => paintRoom(g, layout));
}

function paintExterior(ctx, layout) {
  const groundY = layout.exterior.groundY;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, C.skyTop);
  sky.addColorStop(0.45, C.skyMid);
  sky.addColorStop(1, C.skyHot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  const stars = rng(7);
  ctx.fillStyle = '#f6e2ff';
  for (let i = 0; i < 55; i++) {
    const x = stars() * 1280;
    const y = stars() * 280;
    ctx.globalAlpha = 0.4 + stars() * 0.6;
    ctx.fillRect(x, y, stars() > 0.85 ? 2 : 1.4, stars() > 0.85 ? 2 : 1.4);
  }
  ctx.globalAlpha = 1;

  disk(ctx, 168, 118, 74, '#f7e7b8', 0);
  disk(ctx, 150, 108, 10, '#e6d29a', 0);
  disk(ctx, 188, 132, 14, '#e6d29a', 0);
  disk(ctx, 140, 140, 7, '#ecd9a4', 0);
  disk(ctx, 300, 196, 26, '#ffe7b0', 0);

  poly(ctx, [[0, 520], [70, 430], [150, 490], [240, 390], [330, 470], [430, 410], [520, 500], [1280, 470], [1280, 620], [0, 620]], '#4a2060', 0);
  poly(ctx, [[0, 560], [90, 490], [170, 540], [260, 450], [360, 530], [470, 480], [1280, 540], [1280, 640], [0, 640]], '#2a1038', 0);

  const spires = [[80, 78], [150, 56], [230, 90], [320, 48], [400, 70]];
  for (const [x, h] of spires) {
    poly(ctx, [[x, groundY], [x + 16, groundY - h], [x + 34, groundY]], '#6a2848', 0);
  }

  ctx.fillStyle = C.ground;
  ctx.fillRect(0, groundY, 1280, 720 - groundY);
  ctx.fillStyle = '#c4a07c';
  ctx.fillRect(0, groundY, 1280, 18);
  const stones = rng(3);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = stones() > 0.5 ? '#c4a07c' : '#9a7456';
    ctx.fillRect(stones() * 1280, groundY + 16 + stones() * 90, 36 + stones() * 50, 7 + stones() * 6);
  }
  ctx.fillStyle = C.groundDeep;
  ctx.fillRect(0, 690, 1280, 30);

  const paws = rng(11);
  for (let i = 0; i < 9; i++) {
    const x = 80 + i * 86;
    const y = 638 + (i % 2) * 18;
    paw(ctx, x, y, 0.85 + paws() * 0.3);
  }

  paintLair(ctx, layout.exterior.door, groundY);
}

function paw(ctx, x, y, s) {
  ctx.fillStyle = '#7a3b32';
  ctx.beginPath();
  ctx.ellipse(x, y, 7 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [[-6, -7], [0, -9], [6, -7]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, 2.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintLair(ctx, door, groundY) {
  const cx = door.x + door.w / 2;

  ctx.fillStyle = C.stone;
  ctx.fillRect(470, 268, 300, groundY - 258);
  ctx.fillStyle = C.stoneShade;
  ctx.fillRect(640, 268, 130, groundY - 258);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = C.stone;
    ctx.fillRect(486 + i * 46, 246, 26, 28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(486 + i * 46, 246, 26, 28);
  }
  ctx.fillStyle = C.stone;
  ctx.fillRect(500, 168, 118, groundY - 158);
  ctx.fillStyle = C.stoneShade;
  ctx.fillRect(558, 168, 60, groundY - 158);
  poly(ctx, [[500, 168], [559, 112], [618, 168]], C.stone, 2);
  ctx.fillStyle = C.banner;
  ctx.fillRect(612, 128, 4, 46);
  ctx.fillRect(616, 128, 26, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(616, 128, 26, 16);
  catMark(ctx, 629, 136, 7, C.gold);

  for (const [wx, wy] of [[524, 220], [524, 300], [524, 390]]) {
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(wx, wy, 14, 36);
    ctx.fillStyle = '#ffb03a';
    ctx.fillRect(wx + 3, wy + 6, 8, 22);
  }

  const face = [
    [cx - 200, groundY + 10],
    [cx - 175, 540],
    [cx - 148, 450],
    [cx - 132, 390],
    [cx - 120, 342],
    [cx - 78, 312],
    [cx - 34, 298],
    [cx, 294],
    [cx + 34, 298],
    [cx + 78, 312],
    [cx + 120, 342],
    [cx + 132, 390],
    [cx + 148, 450],
    [cx + 175, 540],
    [cx + 200, groundY + 10],
  ];
  poly(ctx, face, C.stone, 0);
  poly(ctx, [[cx, 312], [cx + 100, 360], [cx + 145, 460], [cx + 180, groundY + 10], [cx, groundY + 10]], C.stoneShade, 0);
  poly(ctx, face, null, 3);

  // Ears sit on the skull: wider than they are tall, tips barely above the crown.
  // Tall separated triangles read as a rabbit.
  poly(ctx, [[cx - 112, 330], [cx - 128, 268], [cx - 36, 308]], C.stone, 3);
  poly(ctx, [[cx - 96, 322], [cx - 108, 292], [cx - 52, 312]], '#f0b0c0', 0);
  poly(ctx, [[cx + 36, 308], [cx + 132, 262], [cx + 116, 332]], C.stone, 3);
  poly(ctx, [[cx + 54, 312], [cx + 112, 288], [cx + 100, 324]], '#f0b0c0', 0);

  ctx.fillStyle = C.gold;
  ctx.fillRect(cx - 70, 356, 140, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 70, 356, 140, 8);

  ctx.strokeStyle = '#8d7760';
  ctx.lineWidth = 2;
  for (const y of [430, 480, 540]) {
    ctx.beginPath();
    ctx.moveTo(cx - 130, y);
    ctx.lineTo(cx + 130, y + 6);
    ctx.stroke();
  }
}

function paintRoom(ctx, layout) {
  const c = layout.classroom;
  const wall = ctx.createLinearGradient(0, 0, 0, c.wallBottomY);
  wall.addColorStop(0, '#f6e2c4');
  wall.addColorStop(1, C.wallDeep);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = C.floor;
  ctx.fillRect(0, c.wallBottomY, 1280, 720 - c.wallBottomY);
  ctx.fillStyle = C.floorDeep;
  ctx.fillRect(0, c.floorY - 8, 1280, 720 - (c.floorY - 8));

  ctx.strokeStyle = '#b08960';
  ctx.lineWidth = 2;
  for (let y = 36; y < c.wallBottomY; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y + 4);
    ctx.stroke();
  }

  ctx.strokeStyle = '#a12828';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(c.seat.x, 560, 100, 0, Math.PI * 2);
  ctx.stroke();
  catMark(ctx, c.seat.x, 560, 36, '#a12828');

  banner(ctx, 250, 0, 78, 200);
  banner(ctx, 980, 0, 78, 210);

  const sc = c.screen;
  ctx.fillStyle = '#5c4030';
  ctx.fillRect(sc.x - 28, sc.y - 28, sc.w + 56, sc.h + 56);
  ctx.fillStyle = C.gold;
  ctx.fillRect(sc.x - 16, sc.y - 16, sc.w + 32, sc.h + 32);
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(sc.x - 6, sc.y - 6, sc.w + 12, sc.h + 12);
  poly(ctx, [[sc.x - 10, sc.y - 8], [sc.x + 24, sc.y - 46], [sc.x + 46, sc.y - 8]], C.gold, 2);
  poly(ctx, [[sc.x + sc.w + 10, sc.y - 8], [sc.x + sc.w - 24, sc.y - 46], [sc.x + sc.w - 46, sc.y - 8]], C.gold, 2);

  for (const x of [150, 1130]) {
    ctx.fillStyle = '#4a3024';
    ctx.fillRect(x - 8, 250, 16, 70);
    ctx.fillStyle = '#2a1810';
    ctx.fillRect(x - 14, 246, 28, 10);
  }

  const panels = rng(5);
  for (let i = 0; i < 14; i++) {
    const x = 200 + i * 62;
    if (x > sc.x - 40 && x < sc.x + sc.w + 20) continue;
    ctx.fillStyle = panels() > 0.6 ? '#1f7a86' : '#16343c';
    ctx.fillRect(x, 400, 28, 16);
    ctx.strokeStyle = '#2a1810';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 400, 28, 16);
  }

  paintThrone(ctx, c.seat.x, c.floorY);
}

function banner(ctx, x, y, w, h) {
  poly(ctx, [[x, y], [x + w, y], [x + w, y + h - 24], [x + w / 2, y + h], [x, y + h - 24]], C.banner, 2);
  ctx.fillStyle = C.gold;
  ctx.fillRect(x + 6, y + 8, w - 12, 6);
  catMark(ctx, x + w / 2, y + h * 0.42, 18, C.gold);
}

function paintThrone(ctx, x, floor) {
  ctx.fillStyle = C.goldDeep;
  ctx.fillRect(x - 78, floor - 168, 156, 168);
  ctx.fillStyle = '#8e1420';
  ctx.fillRect(x - 64, floor - 156, 128, 120);
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 64, floor - 156, 128, 120);
  badge(ctx, x, floor - 108, 18);
  ctx.fillStyle = C.gold;
  ctx.fillRect(x - 86, floor - 52, 18, 52);
  ctx.fillRect(x + 68, floor - 52, 18, 52);
  disk(ctx, x - 77, floor - 56, 10, C.gold, 2);
  disk(ctx, x + 77, floor - 56, 10, C.gold, 2);
}

export function drawBackground(ctx, s) {
  ctx.fillStyle = C.skyTop;
  ctx.fillRect(0, 0, 1280, 720);
  if (bg) ctx.drawImage(bg, 0, 0);
  drawSkiff(ctx, s.t);
  drawEmbers(ctx, s.t);
}

function drawSkiff(ctx, t) {
  const x = mod(t * 36, 1700) - 220;
  const y = 168 + Math.sin(t * 0.8) * 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2a1030';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -12, 16, 10);
  ctx.fillStyle = '#ff3355';
  ctx.fillRect(-5, -10, 5, 3);
  ctx.restore();
}

function drawEmbers(ctx, t) {
  const rand = rng(42);
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const x0 = rand() * 1280;
    const y0 = rand() * 520;
    const sp = 12 + rand() * 22;
    const hot = rand() > 0.45;
    const x = mod(x0 + t * sp, 1280);
    const y = mod(y0 - t * sp * 0.25, 560);
    ctx.globalAlpha = 0.35 + rand() * 0.4;
    ctx.fillStyle = hot ? '#ffb45a' : '#ffe1a8';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

export function drawBuilding(ctx, s) {
  const d = s.layout.exterior.door;
  const cx = d.x + d.w / 2;
  poly(ctx, [
    [d.x - 24, d.y + 16],
    [d.x + 16, d.y - 28],
    [d.x + d.w - 16, d.y - 28],
    [d.x + d.w + 24, d.y + 16],
  ], '#e7dcc8', 2);
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 8;
  ctx.strokeRect(d.x - 6, d.y - 6, d.w + 12, d.h + 12);

  const blast = s.char.pose === 'open' ? Math.sin(clamp((s.char.p - 0.32) / 0.5) * Math.PI) : 0;
  const pulse = 0.75 + 0.25 * Math.sin(s.t * 2.4);
  for (const side of [-1, 1]) {
    const x = cx + side * 70;
    const y = d.y - 36;
    const r = 18 + blast * 8;
    stamp(ctx, glowRed, x, y, 78 + blast * 36, 0.6 * pulse + blast * 0.4);
    if (blast > 0) stamp(ctx, glowCyan, x, y, 84, blast * 0.45);
    oval(ctx, x, y, r * 1.25, r * 0.78, '#ff2438', 2);
    oval(ctx, x, y, r * 0.42, r * 0.55, '#2a0a10', 0);
    ctx.fillStyle = '#ffd0a8';
    ctx.fillRect(x - 1.6, y - r * 0.32, 3.2, r * 0.64);
  }

  whisker(ctx, d.x - 8, d.y + 18, -1);
  whisker(ctx, d.x + d.w + 8, d.y + 18, 1);
}

function whisker(ctx, x, y, dir) {
  ctx.strokeStyle = '#f4ecdf';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const dy of [-14, 0, 14]) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * 54, y + dy);
  }
  ctx.stroke();
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  const open = s.door.open;
  ctx.fillStyle = '#14080c';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = '#6a1c28';
  ctx.fillRect(d.x + 8, d.y + 6, d.w - 16, 36);
  const leaf = (d.w / 2) * (1 - 0.94 * open);
  stoneLeaf(ctx, d.x, d.y, leaf, d.h);
  stoneLeaf(ctx, d.x + d.w - leaf, d.y, leaf, d.h);
  if (s.char.pose === 'open' && s.char.p > 0.4 && s.char.p < 0.85) {
    const a = Math.sin(clamp((s.char.p - 0.4) / 0.35) * Math.PI);
    stamp(ctx, glowCyan, d.x + d.w / 2, d.y + 28, 90, a * 0.7);
  }
}

function stoneLeaf(ctx, x, y, w, h) {
  if (w < 1) return;
  ctx.fillStyle = '#d7cbb8';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  if (w > 14) {
    ctx.strokeStyle = C.goldDeep;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 4, w - 6, h - 8);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 16);
    ctx.lineTo(x + w * 0.5, y + h - 16);
    ctx.stroke();
  }
}

export function drawClassroom(ctx, s) {
  const roomLayout = s.layout.classroom;
  ctx.fillStyle = C.wall;
  ctx.fillRect(0, 0, 1280, 720);
  if (room) ctx.drawImage(room, 0, 0);

  const perk = s.projector.on ? easeOut(Math.min(1, s.projector.time / 0.4)) : 0;
  if (perk > 0) {
    ctx.save();
    ctx.globalAlpha = 0.16 * perk * (1 - s.handoff);
    ctx.fillStyle = '#bfefff';
    ctx.fillRect(roomLayout.screen.x + 20, 488, roomLayout.screen.w - 40, 26);
    ctx.restore();
  }

  drawClassDoor(ctx, roomLayout.door, s.classroomDoor.open);

  const floor = roomLayout.floorY;
  const mates = [
    { x: 340, kind: 'kit' },
    { x: 520, kind: 'tygra' },
    { x: 880, kind: 'cheetara' },
    { x: 1060, kind: 'panthro' },
  ];
  for (const mate of mates) drawMate(ctx, mate.x, floor, mate.kind, s.t, perk, false);
  for (const desk of roomLayout.desks) {
    if (!desk.isSeat) drawDesk(ctx, desk.x, floor);
  }
  drawMate(ctx, 368, floor, 'kat', s.t, perk, true);
  drawPonytail(ctx, 880, floor, 158, s.t, perk, 1);
  drawPonytail(ctx, 340, floor, 112, s.t, perk, 0.55);

  for (const [i, x] of [[0, 150], [1, 1130]]) {
    flame(ctx, x, 250, s.t, i);
  }
  drawSnarf(ctx, roomLayout.seat.x - 78, floor - 70, s.t, perk);
}

function drawClassDoor(ctx, d, open) {
  ctx.fillStyle = '#14080c';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  const w = d.w * (1 - 0.92 * open);
  stoneLeaf(ctx, d.x, d.y, w, d.h);
  if (w > 36) badge(ctx, d.x + w * 0.55, d.y + 46, 12);
}

function drawDesk(ctx, x, floor) {
  ctx.fillStyle = '#6b422c';
  ctx.fillRect(x - 66, floor - 76, 132, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 66, floor - 76, 132, 14);
  ctx.fillStyle = C.gold;
  ctx.fillRect(x - 66, floor - 78, 132, 4);
  ctx.fillStyle = '#4a2c1c';
  ctx.fillRect(x - 56, floor - 62, 10, 62);
  ctx.fillRect(x + 46, floor - 62, 10, 62);
}

function flame(ctx, x, y, t, i) {
  const k = 0.72 + 0.28 * Math.sin(t * 9 + i * 2.2);
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.ellipse(x, y - 8 * k, 6, 12 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1c4';
  ctx.beginPath();
  ctx.ellipse(x, y - 4 * k, 3, 6 * k, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMate(ctx, x, floor, kind, t, perk, perch) {
  const spec = {
    kit: { h: 112, body: '#e85a78', wide: 0.15, ears: '#e85a78' },
    kat: { h: 104, body: '#c43348', wide: 0.15, ears: '#c43348', spike: true },
    tygra: { h: 148, body: '#e36a22', wide: 0.17, ears: '#e36a22', stripe: true },
    cheetara: { h: 158, body: '#f0c14a', wide: 0.13, ears: '#f0c14a', spot: true },
    panthro: { h: 150, body: '#3e4c5e', wide: 0.26, ears: '#2c3848', bald: true, band: true },
  }[kind];
  const bob = Math.sin(t * 1.6 + x * 0.01) * 1.4;
  const shrug = perk * (kind === 'panthro' ? 5 : 2);
  ctx.save();
  ctx.translate(x, floor + bob - shrug + (perch ? -78 : 0));
  const h = spec.h;
  const hip = -h * 0.36;
  const sh = -h * 0.7;
  const head = -h * 0.86;
  const w = h * spec.wide;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(7, w * 0.5);
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, hip);
  ctx.lineTo(-w * 0.7, -8);
  ctx.moveTo(w * 0.45, hip);
  ctx.lineTo(w * 0.7, -8);
  ctx.stroke();
  ctx.lineWidth = Math.max(4, w * 0.32);
  ctx.strokeStyle = spec.body;
  ctx.stroke();
  ctx.fillStyle = spec.body;
  ctx.lineWidth = 2;
  poly(ctx, [[-w, sh], [w, sh], [w * 0.62, hip], [-w * 0.62, hip]], spec.body, 2);
  if (spec.band) {
    ctx.strokeStyle = C.banner;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-w, sh + 6);
    ctx.lineTo(w * 0.2, hip);
    ctx.moveTo(w, sh + 6);
    ctx.lineTo(-w * 0.2, hip);
    ctx.stroke();
  }
  if (spec.stripe) {
    ctx.strokeStyle = '#2a140e';
    ctx.lineWidth = 3;
    for (const yy of [sh + 10, sh + 24, sh + 38]) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.7, yy);
      ctx.lineTo(w * 0.7, yy + 4);
      ctx.stroke();
    }
  }
  if (spec.spot) {
    ctx.fillStyle = '#c48a28';
    for (const [dx, dy] of [[-0.4, 0.25], [0.35, 0.4], [0, 0.55]]) {
      disk(ctx, dx * w, sh + dy * (hip - sh), 4, '#c48a28', 0);
    }
  }
  const headR = spec.bald ? h * 0.11 : h * 0.1;
  const headColor = spec.bald ? '#4a5868' : spec.body;
  disk(ctx, 0, head, headR, headColor, 2);
  if (!spec.bald) {
    ctx.fillStyle = spec.body;
    ctx.beginPath();
    ctx.arc(0, head, headR * 1.25, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const earH = (spec.spike ? 0.16 : 0.12) * h * (1 + perk * 0.12);
  poly(ctx, [[-headR * 0.7, head - 2], [-headR * 0.9, head - earH], [-headR * 0.1, head - 4]], spec.ears, 2);
  poly(ctx, [[headR * 0.7, head - 2], [headR * 0.9, head - earH], [headR * 0.1, head - 4]], spec.ears, 2);
  if (perk > 0) {
    ctx.globalAlpha = 0.35 * perk;
    ctx.fillStyle = '#d8fbff';
    ctx.fillRect(-w, sh - 2, w * 2, 5);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawPonytail(ctx, x, floor, h, t, perk, scale) {
  const whip = Math.sin(Math.min(t > 10.5 ? t - 10.5 : 0, 1.2) * 9) * 14 * Math.exp(-(t > 10.5 ? t - 10.5 : 0) * 1.5);
  const sway = Math.sin(t * 2.3 + x) * 8 * scale + whip * scale;
  const head = floor - h * 0.86;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 4, head);
  ctx.quadraticCurveTo(x + 20 + sway, head + h * 0.25, x + sway, head + h * 0.48);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8 * scale + 4;
  ctx.stroke();
  ctx.strokeStyle = x > 600 ? '#f0c14a' : '#e85a78';
  ctx.lineWidth = 5 * scale + 2;
  ctx.stroke();
}

function drawSnarf(ctx, x, y, t, perk) {
  const bob = Math.sin(t * 3) * 3 + Math.sin(t * 8) * 3 * perk;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = '#f29a3a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.quadraticCurveTo(-20, 12, -16, -2);
  ctx.stroke();
  oval(ctx, 0, 8, 13, 10, '#f29a3a', 1.5);
  oval(ctx, 1, 10, 7, 6, '#ffe1b0', 0);
  disk(ctx, 2, -6, 9, '#f29a3a', 1.5);
  poly(ctx, [[-6, -10], [-10, -20], [-1, -12]], '#f29a3a', 1.5);
  poly(ctx, [[4, -12], [8, -22], [10, -10]], '#f29a3a', 1.5);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-2, -7, 1.3, 0, Math.PI * 2);
  ctx.arc(5, -7, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(2, -2, 4, 2.4 + perk * 3, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen;
  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;
  const housingY = sc.y - 36;
  disk(ctx, cx, housingY, 16, '#3a2418', 2);
  disk(ctx, cx, housingY, 8, s.projector.on ? C.eye : '#7a2030', 0);

  if (!s.projector.on) {
    ctx.fillStyle = '#1a100e';
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    ctx.save();
    ctx.globalAlpha = 0.28;
    drawEyeGraphic(ctx, cx, cy, 78, 1);
    ctx.restore();
    ctx.strokeStyle = C.goldDeep;
    ctx.lineWidth = 6;
    ctx.strokeRect(sc.x + 8, sc.y + 8, sc.w - 16, sc.h - 16);
    return;
  }

  const tt = s.projector.time;
  const flicker = tt < 0.22 && Math.floor(tt * 24) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = flicker ? 0.35 : 1;
  ctx.beginPath();
  ctx.moveTo(cx, housingY + 10);
  ctx.lineTo(sc.x + 10, sc.y);
  ctx.lineTo(sc.x + sc.w - 10, sc.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(140, 230, 255, 0.28)';
  ctx.fill();

  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, sc.w * 0.55);
  g.addColorStop(0, '#6a1424');
  g.addColorStop(0.55, '#2a0610');
  g.addColorStop(1, '#100208');
  ctx.fillStyle = g;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

  const open = easeOut(Math.min(1, tt / 0.45));
  stamp(ctx, glowCyan, cx, cy, sc.w * 0.7, 0.35 * open);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, lerp(0.08, 1, open));
  drawEyeGraphic(ctx, 0, 0, 108, open);
  ctx.restore();

  const logoA = easeOut(clamp((tt - 0.1) / 0.4));
  ctx.save();
  ctx.globalAlpha *= logoA;
  const size = sc.w * lerp(0.72, 0.84, logoA);
  ctx.globalAlpha *= 0.45;
  drawOmarchyLogo(ctx, cx, cy + 4, size + 10, '#9aecff');
  ctx.globalAlpha = logoA;
  drawOmarchyLogo(ctx, cx, cy + 4, size, '#f4fbff');
  ctx.restore();

  const tick = 20 + Math.floor(tt * 10);
  ctx.globalAlpha = 0.75;
  cornerBolt(ctx, sc.x + 18, sc.y + 18, 1, 1, tick);
  cornerBolt(ctx, sc.x + sc.w - 18, sc.y + 18, -1, 1, tick + 1);
  cornerBolt(ctx, sc.x + 18, sc.y + sc.h - 18, 1, -1, tick + 2);
  cornerBolt(ctx, sc.x + sc.w - 18, sc.y + sc.h - 18, -1, -1, tick + 3);
  ctx.restore();

  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(sc.x + 6, sc.y + 6, sc.w - 12, sc.h - 12);
  stamp(ctx, glowCyan, cx, housingY, 70, 0.65);
}

function drawEyeGraphic(ctx, x, y, r) {
  oval(ctx, x, y, r * 1.15, r * 0.72, C.gold, 3);
  oval(ctx, x, y, r * 0.78, r * 0.48, '#fff6df', 0);
  oval(ctx, x, y, r * 0.4, r * 0.26, '#f0d56a', 0);
  oval(ctx, x, y, r * 0.08, r * 0.42, '#1a0a0c', 0);
  disk(ctx, x - r * 0.12, y - r * 0.12, r * 0.06, '#ffffff', 0);
}

function cornerBolt(ctx, x, y, dx, dy, seed) {
  bolt(ctx, x, y, x + dx * 36, y + dy * 28, seed, '#d8fbff', 2);
}

export function drawCharacter(ctx, s) {
  const H = s.scene === 'exterior' ? s.layout.exterior.characterHeight : s.layout.classroom.characterHeight;
  const m = motion(s.char, H);
  m.perk = s.projector.on ? easeOut(Math.min(1, s.projector.time / 0.35)) : m.roar;
  const pulse = 0.7 + 0.3 * Math.sin(s.t * 6);
  const glow = s.char.pose === 'open' ? Math.max(0.45, m.roar) : s.projector.on ? 0.9 * pulse : 0.4 * pulse;
  const tick = Math.floor(s.t * 12);

  ctx.save();
  ctx.translate(s.char.x, s.char.y);
  ctx.globalAlpha = m.alpha;
  const shadowW = H * lerp(0.34, 0.16, clamp(m.rise / (H * 0.3)));
  ctx.fillStyle = 'rgba(40, 10, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -2, shadowW, H * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  if (s.char.pose === 'run' && m.energy > 0.45) {
    ctx.save();
    ctx.globalAlpha *= 0.28 * m.energy;
    ctx.strokeStyle = '#ffd8a8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yy = -0.3 * H - i * 0.14 * H;
      ctx.beginPath();
      ctx.moveTo(-0.75 * H, yy);
      ctx.lineTo(-0.38 * H, yy);
      ctx.stroke();
    }
    ctx.restore();
    if (m.phaseU > 0.72 || m.phaseU < 0.12) {
      const dust = m.phaseU > 0.72 ? 1 - (m.phaseU - 0.72) / 0.28 : 1 - m.phaseU / 0.12;
      ctx.save();
      ctx.globalAlpha *= 0.35 * dust * m.energy;
      ctx.fillStyle = '#e7c39a';
      ctx.beginPath();
      ctx.ellipse(-0.05 * H, -3, 0.2 * H, 0.04 * H, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(0, -m.rise);
  ctx.translate(0, -H * 0.45);
  ctx.scale(m.squash * m.scale, m.scale);
  ctx.translate(0, H * 0.45);
  let tip = null;
  if (m.mode === 'side') tip = drawSide(ctx, H, m, s.char, glow, tick);
  else drawAway(ctx, H, m, glow, tick);
  ctx.restore();
  ctx.restore();

  if (s.char.pose === 'open' && m.swordMix > 0.55 && tip) {
    const d = s.layout.exterior.door;
    const x0 = s.char.x + tip.x;
    const y0 = s.char.y + tip.y;
    const x1 = d.x + d.w / 2;
    const y1 = d.y + 30;
    bolt(ctx, x0, y0, x1, y1, 100 + tick, '#e8fbff', 3);
    bolt(ctx, x0, y0, x1, y1, 140 + tick, '#ffe28a', 1.4);
  }
}

function withLean(ctx, hip, lean, fn) {
  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(lean);
  ctx.translate(-hip.x, -hip.y);
  fn();
  ctx.restore();
}

function strokeLimb(ctx, pts, width, color) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 3;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawLeg(ctx, hip, foot, H) {
  const thigh = 0.27 * H;
  const shin = 0.25 * H;
  const knee = joint(hip.x, hip.y, foot.x, foot.y, thigh, shin, 1);
  strokeLimb(ctx, [hip, knee, foot], Math.max(5, H * 0.055), C.blue);
  const w = 0.13 * H;
  const h = 0.065 * H;
  ctx.fillStyle = C.boot;
  ctx.beginPath();
  ctx.roundRect(foot.x - w * 0.35, foot.y - h, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.fillRect(foot.x - w * 0.35, foot.y - h, w, h * 0.28);
}

function handPoint(name, shoulder, H) {
  const h = HILT[name];
  return { x: shoulder.x + h.dx * H, y: shoulder.y + h.dy * H, a: h.a };
}

function blendHand(m, shoulder, H) {
  const to = handPoint(m.sword, shoulder, H);
  if (!m.swordFrom) return to;
  const from = handPoint(m.swordFrom, shoulder, H);
  const k = m.swordMix;
  return {
    x: lerp(from.x, to.x, k),
    y: lerp(from.y, to.y, k),
    a: lerp(from.a, to.a, k),
  };
}

function resolveHand(m, shoulder, H) {
  let hand = blendHand(m, shoulder, H);
  if (m.pose === 'run') {
    const ready = handPoint('ready', shoulder, H);
    hand = {
      x: lerp(ready.x, hand.x, m.energy),
      y: lerp(ready.y, hand.y, m.energy),
      a: lerp(ready.a, hand.a, m.energy),
    };
  }
  return hand;
}

function drawArm(ctx, shoulder, hand, H, bend) {
  const upper = 0.18 * H;
  const lower = 0.16 * H;
  const elbow = joint(shoulder.x, shoulder.y, hand.x, hand.y, upper, lower, bend);
  strokeLimb(ctx, [shoulder, elbow, hand], Math.max(4, H * 0.042), C.fur);
  return elbow;
}

function drawShield(ctx, elbow, hand, H) {
  const mx = (elbow.x + hand.x) / 2;
  const my = (elbow.y + hand.y) / 2;
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  oval(ctx, 0, 0, 0.09 * H, 0.042 * H, C.shield, 1.5);
  ctx.fillStyle = C.gold;
  for (const i of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(0.03 * H, i * 0.02 * H);
    ctx.lineTo(0.11 * H, i * 0.034 * H);
    ctx.lineTo(0.03 * H, i * 0.02 * H + 0.012 * H);
    ctx.fill();
  }
  ctx.restore();
}

function drawSword(ctx, eye, angle, H, glow, tick) {
  const len = 0.42 * H;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const px = -uy;
  const py = ux;
  const tip = { x: eye.x + ux * len, y: eye.y + uy * len };
  const bw = Math.max(2.5, H * 0.018);
  poly(ctx, [
    [eye.x + px * bw, eye.y + py * bw],
    [tip.x, tip.y],
    [eye.x - px * bw, eye.y - py * bw],
  ], C.blade, 1.5);
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = Math.max(4, H * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(eye.x + px * 0.09 * H, eye.y + py * 0.09 * H);
  ctx.lineTo(eye.x - px * 0.09 * H, eye.y - py * 0.09 * H);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  stamp(ctx, glowCyan, eye.x, eye.y, 0.28 * H, 0.7 * glow);
  disk(ctx, eye.x, eye.y, 0.052 * H, '#9a1020', 1.2);
  disk(ctx, eye.x, eye.y, 0.034 * H, C.eye, 0);
  ctx.fillStyle = '#12383c';
  ctx.fillRect(eye.x - H * 0.006, eye.y - H * 0.02, Math.max(1.5, H * 0.012), H * 0.04);
  ctx.strokeStyle = '#8a1a18';
  ctx.lineWidth = Math.max(3, H * 0.03);
  ctx.beginPath();
  ctx.moveTo(eye.x, eye.y);
  ctx.lineTo(eye.x - ux * 0.09 * H, eye.y - uy * 0.09 * H);
  ctx.stroke();
  if (glow > 0.7) {
    bolt(ctx, tip.x, tip.y, tip.x + ux * 0.08 * H + px * 0.06 * H, tip.y + uy * 0.08 * H, 50 + tick, C.eye, 1.2);
  }
  return tip;
}

function drawSide(ctx, H, m, c, glow, tick) {
  const hip = { x: m.sway, y: -0.43 * H + m.hipDrop };
  const shoulderY = hip.y - 0.28 * H;
  const near = { x: hip.x + 0.08 * H, y: shoulderY };
  const far = { x: hip.x - 0.05 * H, y: shoulderY };
  const head = { x: hip.x + (0.07 + (m.neck || 0)) * H, y: shoulderY - 0.16 * H };
  const feet = m.feet || legsFromGait(c.distance || 0, H);
  // In the air the whole body rotates. On the ground only the torso leans,
  // so the boots stay planted.
  const airborne = m.pose === 'run' && m.rise > 4;
  const torsoLean = airborne ? 0 : m.lean;
  if (airborne) {
    ctx.save();
    ctx.translate(hip.x, hip.y);
    ctx.rotate(m.lean);
    ctx.translate(-hip.x, -hip.y);
  }

  // The prowl cape is drawn in anchor space so the lean cannot swing it
  // up into a rigid plank. It has to stay on the floor, behind the legs.
  if (m.pose === 'walk') {
    const ax = Math.cos(m.lean);
    const ay = Math.sin(m.lean);
    const dx = near.x - hip.x;
    const dy = near.y - hip.y;
    drawCape(ctx, H, {
      x: hip.x + dx * ax - dy * ay,
      y: hip.y + dx * ay + dy * ax,
    }, m);
  }
  drawLeg(ctx, hip, feet.back, H);
  withLean(ctx, hip, torsoLean, () => {
    if (m.pose !== 'walk') drawCape(ctx, H, near, m);
    const farHand = shieldHand(m, far, near, H, c.distance || 0);
    if (farHand) {
      const elbow = drawArm(ctx, far, farHand, H, -1);
      drawShield(ctx, elbow, farHand, H);
    }
  });
  drawLeg(ctx, hip, feet.front, H);

  withLean(ctx, hip, torsoLean, () => {
    traceTorso(ctx, hip, H);
    ctx.fillStyle = C.gold;
    ctx.fillRect(hip.x - 0.09 * H, hip.y - 0.03 * H, 0.18 * H, 0.045 * H);
    drawManeSide(ctx, H, head, m);
    drawHeadSide(ctx, H, head, m);
    badge(ctx, hip.x + 0.06 * H, hip.y - 0.16 * H, 0.055 * H);
  });

  let tip = null;
  withLean(ctx, hip, torsoLean, () => {
    const eye = resolveHand(m, near, H);
    // The body is already rotated. Cancel that so the blade stays lanced
    // along the leap instead of swinging down at the ground.
    if (airborne) eye.a -= m.lean;
    const fist = {
      x: eye.x - Math.cos(eye.a) * 0.07 * H,
      y: eye.y - Math.sin(eye.a) * 0.07 * H,
    };
    if (m.twoHand && m.swordMix > 0.35) {
      const grip = {
        x: eye.x - Math.cos(eye.a) * 0.12 * H,
        y: eye.y - Math.sin(eye.a) * 0.12 * H,
      };
      const elbow = drawArm(ctx, far, grip, H, -1);
      drawShield(ctx, elbow, grip, H);
      disk(ctx, grip.x, grip.y, 0.028 * H, C.fur, 1.5);
    }
    drawArm(ctx, near, fist, H, 1);
    tip = drawSword(ctx, eye, eye.a, H, glow, tick);
    disk(ctx, fist.x, fist.y, 0.03 * H, C.fur, 1.5);
  });
  if (airborne) ctx.restore();

  if (!tip) return null;
  const ax = Math.cos(m.lean);
  const ay = Math.sin(m.lean);
  const dx = tip.x - hip.x;
  const dy = tip.y - hip.y;
  return { x: hip.x + dx * ax - dy * ay, y: hip.y + dx * ay + dy * ax - m.rise };
}

function prowlFeet(distance, stride) {
  const [a, b] = gait(distance, stride, { lift: 0.04, duty: 0.7 });
  if (a.x >= b.x) return { front: a, back: b };
  return { front: b, back: a };
}

function legsFromGait(distance, H) {
  const stride = H * 1.15;
  const [a, b] = gait(distance, stride, { lift: 0.08, duty: 0.62 });
  if (a.x >= b.x) return { front: a, back: b };
  return { front: b, back: a };
}

function shieldHand(m, far, near, H, distance) {
  if (m.twoHand && m.swordMix > 0.35) return null;
  if (m.shield === 'swing') {
    const s = Math.sin((distance / (H * 1.15)) * Math.PI * 2);
    return { x: far.x - 0.14 * H, y: far.y + (0.2 + s * 0.08) * H };
  }
  if (m.shield === 'back') return { x: far.x - 0.2 * H, y: far.y + 0.05 * H };
  if (m.shield === 'up') return { x: near.x + 0.02 * H, y: near.y - 0.22 * H };
  return { x: far.x - 0.02 * H, y: far.y + 0.22 * H };
}

function drawCape(ctx, H, shoulder, m) {
  const y = shoulder.y;
  if (m.pose === 'walk') {
    const ground = -4;
    const trail = 0.78 * H;
    poly(ctx, [
      [shoulder.x - 0.02 * H, y],
      [shoulder.x - 0.22 * H, y + 0.34 * H],
      [shoulder.x - trail, ground],
      [shoulder.x - trail * 0.42, ground],
      [shoulder.x - 0.04 * H, Math.min(y + 0.28 * H, ground)],
    ], C.cape, 2);
    return;
  }
  const tail = (0.28 + m.lag * 0.55) * H;
  const drop = (0.12 + m.lag * 0.28) * H;
  const x = shoulder.x - 0.12 * H + (m.maneShift || 0);
  poly(ctx, [
    [shoulder.x - 0.02 * H, y],
    [x - tail, y + drop],
    [x - tail * 0.45, y + drop + 0.12 * H],
    [shoulder.x - 0.04 * H, y + 0.24 * H],
  ], C.cape, 2);
}

function traceTorso(ctx, hip, H) {
  const x = hip.x;
  const top = hip.y - 0.3 * H;
  const bot = hip.y;
  poly(ctx, [
    [x - 0.08 * H, top],
    [x + 0.12 * H, top + 0.02 * H],
    [x + 0.15 * H, (top + bot) / 2],
    [x + 0.07 * H, bot],
    [x - 0.09 * H, bot],
    [x - 0.11 * H, (top + bot) / 2],
  ], C.tunic, 2);
}

function drawManeSide(ctx, H, head, m) {
  const r = 0.115 * H;
  const back = m.maneShift || 0;
  const len0 = r * (1.7 + m.lag * 1.5);
  ctx.beginPath();
  ctx.moveTo(head.x + r * 0.1, head.y - r);
  const spikes = 7;
  for (let i = 0; i < spikes; i++) {
    const t = i / (spikes - 1);
    const baseY = head.y - r * 0.9 + t * r * 2.5;
    const baseX = head.x - r * 0.15;
    const len = len0 * (1 - t * 0.28);
    const tipX = baseX - len + back;
    const tipY = baseY - r * (0.95 - t * 1.25);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(baseX - r * 0.05, baseY + r * 0.32);
  }
  ctx.closePath();
  ctx.fillStyle = C.mane;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = C.maneLite;
  ctx.beginPath();
  ctx.moveTo(head.x - r * 0.2, head.y - r * 0.7);
  ctx.lineTo(head.x - r * 1.5 + back, head.y - r * 1.6);
  ctx.lineTo(head.x - r * 0.15, head.y - r * 0.1);
  ctx.fill();
}

function drawHeadSide(ctx, H, head, m) {
  const r = 0.115 * H;
  const earH = 0.15 * H * (1 + 0.1 * (m.perk || 0));
  poly(ctx, [
    [head.x - 0.01 * H, head.y - r * 0.35],
    [head.x + 0.03 * H, head.y - r - earH],
    [head.x + 0.1 * H, head.y - r * 0.15],
  ], C.fur, 2);
  poly(ctx, [
    [head.x + 0.01 * H, head.y - r * 0.4],
    [head.x + 0.035 * H, head.y - r - earH * 0.62],
    [head.x + 0.075 * H, head.y - r * 0.2],
  ], '#f2b3c0', 0);
  disk(ctx, head.x, head.y, r, C.fur, 2);
  oval(ctx, head.x + r * 0.85, head.y + r * 0.18, r * 0.55, r * 0.4, C.muzzle, 2);
  oval(ctx, head.x + r * 0.32, head.y - r * 0.12, r * 0.3, r * 0.24, '#fff', 1.5);
  disk(ctx, head.x + r * 0.4, head.y - r * 0.12, r * 0.13, '#1d4ed8', 0);
  disk(ctx, head.x + r * 0.44, head.y - r * 0.12, r * 0.06, '#0a0a0a', 0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, H * 0.016);
  ctx.beginPath();
  ctx.moveTo(head.x + r * 0.02, head.y - r * 0.48);
  ctx.lineTo(head.x + r * 0.72, head.y - r * 0.28);
  ctx.stroke();
  if (m.roar > 0.2) {
    oval(ctx, head.x + r * 0.95, head.y + r * 0.38, r * 0.26, r * 0.12 + r * 0.18 * m.roar, '#6a1530', 1.5);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(head.x + r * 0.78, head.y + r * 0.24);
    ctx.lineTo(head.x + r * 0.86, head.y + r * 0.5);
    ctx.lineTo(head.x + r * 0.98, head.y + r * 0.24);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(head.x + r * 0.55, head.y + r * 0.38);
    ctx.lineTo(head.x + r * 1.2, head.y + r * 0.32);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f8e2c4';
  ctx.lineWidth = 1;
  const wx = head.x + r;
  const wy = head.y + r * 0.12;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx + r * 0.85, wy - r * 0.2);
  ctx.moveTo(wx, wy + 2);
  ctx.lineTo(wx + r * 0.9, wy + r * 0.18);
  ctx.stroke();
  poly(ctx, [
    [head.x - r * 0.15, head.y + r * 0.85],
    [head.x + r * 0.25, head.y + r * 1.45],
    [head.x + r * 0.55, head.y + r * 0.55],
  ], C.mane, 1.5);
}

function drawAway(ctx, H, m, glow, tick) {
  const sit = m.sit;
  const hipY = -0.46 * H + sit * 0.14 * H;
  const shY = hipY - 0.28 * H;
  const headY = shY - 0.16 * H + Math.sin((m.perk || 0) * 0) ;
  const breathe = Math.sin(tick / 12 * Math.PI * 2) * 0;
  const top = headY + breathe;
  const w = 0.2 * H;

  if (m.lag > 0.4) {
    poly(ctx, [
      [-0.08 * H, shY],
      [0.08 * H, shY],
      [0.18 * H, shY + 0.35 * H],
      [0, shY + (0.4 + m.lag * 0.2) * H],
      [-0.18 * H, shY + 0.35 * H],
    ], C.cape, 2);
  }

  const knee = lerp(0.1, 0.24, sit) * H;
  const kneeY = lerp(hipY + 0.2 * H, hipY + 0.08 * H, sit);
  oval(ctx, -knee, kneeY, 0.07 * H, 0.05 * H, C.blue, 2);
  oval(ctx, knee, kneeY, 0.07 * H, 0.05 * H, C.blue, 2);
  strokeLimb(ctx, [{ x: -w * 0.4, y: hipY }, { x: -knee, y: kneeY }], H * 0.06, C.blue);
  strokeLimb(ctx, [{ x: w * 0.4, y: hipY }, { x: knee, y: kneeY }], H * 0.06, C.blue);

  poly(ctx, [
    [-w * 1.15, shY],
    [w * 1.15, shY],
    [w * 0.7, hipY],
    [-w * 0.7, hipY],
  ], C.tunic, 2);
  poly(ctx, [
    [-w * 0.35, shY + 0.04 * H],
    [w * 0.35, shY + 0.04 * H],
    [0.04 * H, hipY - 0.02 * H],
    [-0.04 * H, hipY - 0.02 * H],
  ], C.cape, 0);
  ctx.fillStyle = C.gold;
  ctx.fillRect(-0.1 * H, hipY - 0.02 * H, 0.2 * H, 0.04 * H);
  disk(ctx, -w * 1.05, shY + 0.02 * H, 0.06 * H, C.tunic, 2);
  disk(ctx, w * 1.05, shY + 0.02 * H, 0.06 * H, C.tunic, 2);

  drawManeBack(ctx, H, top, m);
  disk(ctx, 0, top, 0.09 * H, C.fur, 2);
  const ear = 0.16 * H * (1 + 0.15 * (m.perk || 0));
  poly(ctx, [[-0.05 * H, top - 0.04 * H], [-0.08 * H, top - ear], [0.01 * H, top - 0.05 * H]], C.fur, 2);
  poly(ctx, [[0.05 * H, top - 0.04 * H], [0.08 * H, top - ear], [-0.01 * H, top - 0.05 * H]], C.fur, 2);
  poly(ctx, [[-0.045 * H, top - 0.05 * H], [-0.06 * H, top - ear * 0.7], [0, top - 0.05 * H]], '#f2b3c0', 0);
  poly(ctx, [[0.045 * H, top - 0.05 * H], [0.06 * H, top - ear * 0.7], [0, top - 0.05 * H]], '#f2b3c0', 0);
  badge(ctx, 0, shY + 0.1 * H, 0.05 * H);

  if (m.perk > 0) {
    ctx.save();
    ctx.globalAlpha *= 0.35 * m.perk;
    ctx.strokeStyle = C.eye;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, top, 0.2 * H, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  const plant = m.pose === 'seated' ? 1 : m.pose === 'sit' ? clamp((m.sit - 0.15) / 0.7) : 0;
  if (m.sword === 'overhead' && plant < 0.85) {
    ctx.save();
    ctx.globalAlpha *= 1 - plant;
    const eye = { x: 0.12 * H, y: shY - 0.22 * H };
    drawSword(ctx, eye, -1.52, H, glow, tick);
    ctx.restore();
  }
  if (plant > 0) {
    ctx.save();
    ctx.globalAlpha *= plant;
    drawEyeSword(ctx, 0.32 * H, 0, H, glow);
    ctx.restore();
  }
}

function drawManeBack(ctx, H, headY, m) {
  const r = 0.2 * H * (1 + m.lag * 0.08);
  disk(ctx, 0, headY, r, C.mane, 2);
  ctx.fillStyle = C.mane;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const spread = 0.18;
    const len = r * (0.55 + (i % 2) * 0.25 + m.lag * 0.15);
    const x1 = Math.cos(a - spread) * r * 0.8;
    const y1 = headY + Math.sin(a - spread) * r * 0.8;
    const x2 = Math.cos(a + spread) * r * 0.8;
    const y2 = headY + Math.sin(a + spread) * r * 0.8;
    const tx = Math.cos(a) * (r + len);
    const ty = headY + Math.sin(a) * (r + len);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(tx, ty);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = C.maneLite;
  ctx.beginPath();
  ctx.arc(0, headY - r * 0.15, r * 0.45, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawEyeSword(ctx, x, ground, H, glow) {
  const guardY = ground - 0.62 * H;
  const top = ground - 1.02 * H;
  const bw = 0.04 * H;
  poly(ctx, [[x - bw, guardY], [x - bw * 0.28, top], [x + bw * 0.28, top], [x + bw, guardY]], C.blade, 2);
  ctx.strokeStyle = '#c5d0dc';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, guardY - 4);
  ctx.lineTo(x, top + 10);
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.moveTo(x - 0.16 * H, guardY);
  ctx.quadraticCurveTo(x - 0.08 * H, guardY - 0.08 * H, x, guardY - 0.02 * H);
  ctx.quadraticCurveTo(x + 0.08 * H, guardY - 0.08 * H, x + 0.16 * H, guardY);
  ctx.quadraticCurveTo(x + 0.05 * H, guardY + 0.045 * H, x, guardY + 0.02 * H);
  ctx.quadraticCurveTo(x - 0.05 * H, guardY + 0.045 * H, x - 0.16 * H, guardY);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  const er = 0.055 * H;
  stamp(ctx, glowCyan, x, guardY, 0.28 * H, 0.6 * glow);
  oval(ctx, x, guardY, er * 1.2, er * 0.78, '#f6d56a', 2);
  oval(ctx, x, guardY, er * 0.7, er * 0.46, '#fff8e8', 0);
  oval(ctx, x, guardY, er * 0.12, er * 0.4, '#1a0a0c', 0);
  ctx.save();
  ctx.globalAlpha *= 0.85 * glow;
  ctx.fillStyle = C.eye;
  ctx.beginPath();
  ctx.ellipse(x, guardY, er * 0.07, er * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#8d1a22';
  ctx.fillRect(x - 0.018 * H, guardY, 0.036 * H, 0.12 * H);
  disk(ctx, x, guardY + 0.14 * H, 0.032 * H, C.gold, 2);
}

export function drawForeground(ctx, s) {
  if (s.scene === 'exterior') {
    const d = s.layout.exterior.door;
    fang(ctx, d.x - 2, d.y - 4, 18, 40);
    fang(ctx, d.x + d.w - 16, d.y - 4, 18, 40);
    fang(ctx, d.x + 8, d.y + d.h - 18, 12, 18);
    fang(ctx, d.x + d.w - 20, d.y + d.h - 18, 12, 18);
    return;
  }
  if (s.char.pose === 'run') return;
}

function fang(ctx, x, y, w, h) {
  poly(ctx, [[x, y], [x + w / 2, y + h], [x + w, y]], '#f7f1e4', 2);
}

export function drawOverlay(ctx, s) {
  const dim = s.beat.name === 'reveal' ? 0.26 : 0.48;
  const v = ctx.createRadialGradient(640, 360, 200, 640, 360, 840);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(18,0,14,${dim})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);
  if (s.char.pose === 'open') {
    const flash = Math.sin(clamp((s.char.p - 0.42) / 0.32) * Math.PI);
    if (flash > 0) {
      ctx.fillStyle = `rgba(190, 245, 255, ${flash * 0.08})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }
}
