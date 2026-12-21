// themes/round-table/theme.js: a moonlit medieval castle and a great hall of
// knights. Everything is drawn in code; static stonework is pre-rendered once
// in setup() into off-screen canvases.

import { lerp, clamp, easeInOut, easeOut, rng, stride, drawOmarchyLogo, gait, joint } from '../../engine/helpers.js';

const C = {
  skyTop: '#0b0d26',
  skyMid: '#262457',
  skyLow: '#6b4a6e',
  moon: '#f4ecd0',
  hills: '#14142c',
  hillsFar: '#1e1d3d',
  stone: '#6d6a72',
  stoneDark: '#4a4752',
  stoneLight: '#8a8690',
  mortar: '#2c2a33',
  roof: '#7a2630',
  roofDark: '#55161f',
  wood: '#6b4226',
  woodDark: '#43281a',
  iron: '#2a2a30',
  gold: '#e9b949',
  banner: '#23407a',
  bannerDark: '#182c55',
  fire: '#ffb347',
  hallWall: '#57504f',
  floor: '#3a2a20',
  parchment: '#efe0b9',
  ink: '#3b2414',
  skin: '#e2b48c',
  hose: '#3d3326',
  boot: '#2a1d14',
  mail: '#9a9ca6',
  steel: '#c3c7cf',
  tabard: '#1f4fa0',
  cape: '#a3242f',
};

let extBg, castle, hall;

function canvas(w = 1280, h = 720) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export async function setup() {
  extBg = renderExteriorBg();
  castle = renderCastle();
  hall = renderHall();
}

// ---------------------------------------------------------------- stonework

function bricks(ctx, x, y, w, h, seed, bw = 34, bh = 17, base = C.stone) {
  const r = rng(seed);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = C.mortar;
  ctx.fillRect(x, y, w, h);
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let xx = x + off; xx < x + w; xx += bw) {
      const v = (r() - 0.5) * 26;
      ctx.fillStyle = shade(base, v);
      ctx.fillRect(xx + 1, yy + 1, bw - 2, bh - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(xx + 1, yy + 1, bw - 2, 2);
      if (r() < 0.12) { ctx.fillStyle = 'rgba(60,90,50,0.35)'; ctx.fillRect(xx + 2, yy + bh - 5, bw * r(), 3); }
    }
  }
  ctx.restore();
}

function shade(hex, d) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => clamp(Math.round(v + d), 0, 255);
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function crenels(ctx, x, y, w, seed, base = C.stone) {
  for (let xx = x; xx < x + w - 10; xx += 36) {
    bricks(ctx, xx, y - 24, 22, 24, seed + xx, 22, 12, base);
  }
}

function arrowSlit(ctx, x, y, lit) {
  ctx.fillStyle = lit ? '#f1a94a' : '#141220';
  ctx.beginPath();
  ctx.roundRect(x - 4, y, 8, 34, [4, 4, 0, 0]);
  ctx.fill();
  ctx.fillRect(x - 10, y + 14, 20, 5);
}

function gothicWindow(ctx, x, y, w, h, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w * 0.6);
  ctx.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15);
  ctx.quadraticCurveTo(x + w, y, x + w, y + w * 0.6);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function bannerShape(ctx, x, y, w, h, wave = 0) {
  ctx.fillStyle = C.iron;
  ctx.fillRect(x - 6, y - 4, w + 12, 5);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.quadraticCurveTo(x + w + wave, y + h * 0.5, x + w, y + h);
  ctx.lineTo(x + w / 2, y + h - w * 0.35);
  ctx.lineTo(x, y + h);
  ctx.quadraticCurveTo(x + wave, y + h * 0.5, x, y);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, C.bannerDark); g.addColorStop(0.5, C.banner); g.addColorStop(1, C.bannerDark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
  // The round table: a gold ring with a cross.
  const cx = x + w / 2, cy = y + h * 0.42, rr = w * 0.26;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - rr, cy); ctx.lineTo(cx + rr, cy); ctx.moveTo(cx, cy - rr); ctx.lineTo(cx, cy + rr); ctx.stroke();
}

// ---------------------------------------------------------------- exterior

function renderExteriorBg() {
  const [c, ctx] = canvas();
  const g = ctx.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, C.skyTop); g.addColorStop(0.55, C.skyMid); g.addColorStop(1, C.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 600);

  const r = rng(11);
  for (let i = 0; i < 140; i++) {
    const x = r() * 1280, y = r() * 380, s = r() < 0.15 ? 2.2 : 1.2;
    ctx.fillStyle = `rgba(240,235,255,${0.4 + r() * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  // Moon with halo.
  const halo = ctx.createRadialGradient(210, 140, 30, 210, 140, 180);
  halo.addColorStop(0, 'rgba(244,236,208,0.45)'); halo.addColorStop(1, 'rgba(244,236,208,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, 500, 400);
  ctx.fillStyle = C.moon;
  ctx.beginPath(); ctx.arc(210, 140, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,170,150,0.35)';
  for (const [dx, dy, rr] of [[-14, -8, 9], [12, 10, 7], [6, -18, 5], [-6, 18, 6]]) {
    ctx.beginPath(); ctx.arc(210 + dx, 140 + dy, rr, 0, Math.PI * 2); ctx.fill();
  }

  // Far hills and a distant castle silhouette.
  ctx.fillStyle = C.hillsFar;
  ctx.beginPath(); ctx.moveTo(0, 470);
  for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, 440 + Math.sin(x * 0.007) * 30 + Math.sin(x * 0.019) * 12);
  ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.fill();
  ctx.fillRect(300, 380, 16, 70); ctx.fillRect(330, 400, 40, 50); ctx.fillRect(380, 370, 14, 80);
  ctx.beginPath(); ctx.moveTo(296, 380); ctx.lineTo(308, 352); ctx.lineTo(320, 380); ctx.fill();
  ctx.beginPath(); ctx.moveTo(376, 370); ctx.lineTo(387, 345); ctx.lineTo(398, 370); ctx.fill();
  ctx.fillStyle = '#e8a44c'; ctx.fillRect(346, 415, 3, 6); ctx.fillRect(385, 395, 3, 6);

  ctx.fillStyle = C.hills;
  ctx.beginPath(); ctx.moveTo(0, 520);
  for (let x = 0; x <= 1280; x += 30) ctx.lineTo(x, 515 + Math.sin(x * 0.011 + 2) * 25);
  ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.fill();
  // Pine trees on the near hill.
  const t = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = t() * 520, base = 520 + Math.sin(x * 0.011 + 2) * 25 + 4, hh = 30 + t() * 40;
    ctx.fillStyle = '#0d1a1c';
    ctx.beginPath(); ctx.moveTo(x - hh * 0.22, base); ctx.lineTo(x, base - hh); ctx.lineTo(x + hh * 0.22, base); ctx.fill();
  }

  // Ground: grass on the left, cobbled road to the gate.
  const gg = ctx.createLinearGradient(0, 600, 0, 720);
  gg.addColorStop(0, '#2c3a24'); gg.addColorStop(1, '#151c12');
  ctx.fillStyle = gg; ctx.fillRect(0, 600, 1280, 120);
  const cr = rng(21);
  for (let row = 0; row < 7; row++) {
    const y = 602 + row * 17, sz = 14 + row * 3;
    for (let x = -20 + (row % 2) * sz * 0.5; x < 1300; x += sz + 4) {
      ctx.fillStyle = shade('#5b5560', (cr() - 0.5) * 30 - row * 4);
      ctx.beginPath(); ctx.ellipse(x, y + 7, sz / 2, 6 + row * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 600, 1280, 4);
  return c;
}

function renderCastle() {
  const [c, ctx] = canvas();
  // Curtain wall.
  bricks(ctx, 560, 250, 520, 350, 3);
  crenels(ctx, 560, 250, 520, 30);
  // Towers.
  for (const [tx, seed] of [[490, 7], [1060, 9]]) {
    bricks(ctx, tx, 170, 130, 430, seed, 30, 16, C.stoneDark);
    crenels(ctx, tx - 6, 170, 146, seed * 3, C.stoneDark);
    // Conical roof.
    ctx.fillStyle = C.roof;
    ctx.beginPath(); ctx.moveTo(tx - 12, 146); ctx.lineTo(tx + 65, 28); ctx.lineTo(tx + 142, 146); ctx.fill();
    ctx.fillStyle = C.roofDark;
    ctx.beginPath(); ctx.moveTo(tx + 65, 28); ctx.lineTo(tx + 142, 146); ctx.lineTo(tx + 80, 146); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = 28 + i * 20, half = (y - 28) * (77 / 118);
      ctx.beginPath(); ctx.moveTo(tx + 65 - half, y); ctx.lineTo(tx + 65 + half, y); ctx.stroke();
    }
    ctx.fillStyle = C.iron; ctx.fillRect(tx + 63, 0, 3, 30);
    arrowSlit(ctx, tx + 65, 230, true);
    arrowSlit(ctx, tx + 65, 360, false);
    arrowSlit(ctx, tx + 65, 470, true);
  }
  // Keep windows.
  for (const x of [640, 1000]) {
    ctx.fillStyle = C.stoneLight; gothicWindow(ctx, x - 6, 296, 52, 84, C.stoneLight);
    const wg = ctx.createLinearGradient(0, 300, 0, 380);
    wg.addColorStop(0, '#ffd27a'); wg.addColorStop(1, '#d9772c');
    gothicWindow(ctx, x, 302, 40, 72, wg);
    ctx.fillStyle = C.iron; ctx.fillRect(x + 19, 296, 2, 80); ctx.fillRect(x, 336, 40, 2);
  }
  arrowSlit(ctx, 760, 300, true);
  // Gate arch around the fixed door (860,420,110,180).
  ctx.fillStyle = C.stoneLight;
  ctx.beginPath(); ctx.moveTo(840, 600); ctx.lineTo(840, 420); ctx.arc(915, 420, 75, Math.PI, 0); ctx.lineTo(990, 600); ctx.fill();
  ctx.strokeStyle = C.mortar; ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    ctx.beginPath(); ctx.moveTo(915 + Math.cos(a) * 55, 420 + Math.sin(a) * 55); ctx.lineTo(915 + Math.cos(a) * 75, 420 + Math.sin(a) * 75); ctx.stroke();
  }
  for (let y = 440; y < 600; y += 26) { ctx.beginPath(); ctx.moveTo(840, y); ctx.lineTo(860, y); ctx.moveTo(970, y); ctx.lineTo(990, y); ctx.stroke(); }
  // Tympanum above the door (inside the arch).
  ctx.fillStyle = C.woodDark;
  ctx.beginPath(); ctx.moveTo(860, 420); ctx.arc(915, 420, 55, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(915, 400, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(901, 400); ctx.lineTo(929, 400); ctx.moveTo(915, 386); ctx.lineTo(915, 414); ctx.stroke();
  // Banners either side of the gate.
  bannerShape(ctx, 700, 410, 60, 140);
  return c;
}

function torch(ctx, x, y, t, seed, size = 1) {
  ctx.fillStyle = C.iron;
  ctx.fillRect(x - 3, y, 6, 22 * size);
  ctx.fillRect(x - 8, y - 2, 16, 6);
  const f = 0.85 + 0.15 * Math.sin(t * 17 + seed) * Math.sin(t * 7.3 + seed * 2);
  const glow = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 90 * size * f);
  glow.addColorStop(0, 'rgba(255,170,70,0.55)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 100 * size, y - 110 * size, 200 * size, 200 * size);
  flame(ctx, x, y - 2, 11 * size, 28 * size * f, t, seed);
}

function flame(ctx, x, y, w, h, t, seed) {
  const sway = Math.sin(t * 9 + seed) * w * 0.35;
  for (const [k, col] of [[1, '#ff7a1a'], [0.65, C.fire], [0.35, '#fff2b0']]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - w * k, y);
    ctx.quadraticCurveTo(x - w * k, y - h * k * 0.6, x + sway * k, y - h * k);
    ctx.quadraticCurveTo(x + w * k, y - h * k * 0.6, x + w * k, y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawBackground(ctx, s) {
  ctx.drawImage(extBg, 0, 0);
  // Drifting clouds across the moon (from s.t only).
  ctx.fillStyle = 'rgba(60,55,100,0.55)';
  for (let i = 0; i < 3; i++) {
    const x = ((i * 470 + s.t * 14) % 1600) - 200, y = 90 + i * 55;
    ctx.beginPath(); ctx.ellipse(x, y, 120, 14, 0, 0, Math.PI * 2); ctx.ellipse(x + 60, y - 8, 70, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBuilding(ctx, s) {
  ctx.drawImage(castle, 0, 0);
  // Pennants waving on the tower spires.
  pennant(ctx, 556, 0, s.t, 0);
  pennant(ctx, 1126, 0, s.t, 1.7);
  // Two torches beside the gate.
  torch(ctx, 822, 470, s.t, 1);
  torch(ctx, 1008, 470, s.t, 4);
}

function pennant(ctx, x, y, t, seed) {
  ctx.fillStyle = C.cape;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  for (let i = 0; i <= 10; i++) ctx.lineTo(x + i * 5, y + 2 + i * 0.9 + Math.sin(t * 6 - i * 0.6 + seed) * 2.5);
  for (let i = 10; i >= 0; i--) ctx.lineTo(x + i * 5, y + 20 - i * 0.9 + Math.sin(t * 6 - i * 0.6 + seed) * 2.5);
  ctx.fill();
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  const o = easeInOut(s.door.open);
  // Inside: warm firelight hall.
  const ig = ctx.createLinearGradient(0, d.y, 0, d.y + d.h);
  ig.addColorStop(0, '#2a1308'); ig.addColorStop(1, '#a5521e');
  ctx.fillStyle = ig; ctx.fillRect(d.x, d.y, d.w, d.h);
  if (o > 0) {
    const glow = ctx.createRadialGradient(d.x + d.w / 2, d.y + d.h, 10, d.x + d.w / 2, d.y + d.h, 200);
    glow.addColorStop(0, `rgba(255,170,80,${0.5 * o})`); glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(d.x - 150, d.y - 50, d.w + 300, d.h + 120);
  }
  // Two-leaf oak door swinging inward.
  const half = d.w / 2;
  for (const side of [0, 1]) {
    const w = half * (1 - 0.82 * o);
    const x = side === 0 ? d.x : d.x + d.w - w;
    ctx.fillStyle = C.wood; ctx.fillRect(x, d.y, w, d.h);
    ctx.fillStyle = C.woodDark;
    const planks = 3;
    for (let i = 1; i < planks; i++) ctx.fillRect(x + (w * i) / planks - 1, d.y, 2, d.h);
    ctx.fillStyle = C.iron;
    for (const yy of [d.y + 25, d.y + d.h / 2 - 4, d.y + d.h - 32]) {
      ctx.fillRect(x, yy, w, 8);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + ((k + 0.5) / 3) * w, yy + 4, 2, 0, Math.PI * 2); ctx.fillStyle = '#55555e'; ctx.fill(); ctx.fillStyle = C.iron; }
    }
    // Ring handle.
    const hx = side === 0 ? x + w - 10 : x + 10;
    ctx.strokeStyle = '#b08a3c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hx, d.y + 108, 7, 0, Math.PI * 2); ctx.stroke();
    if (o > 0) { ctx.fillStyle = `rgba(0,0,0,${0.35 * o})`; ctx.fillRect(x, d.y, w, d.h); }
  }
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 3; ctx.strokeRect(d.x + 1.5, d.y + 1.5, d.w - 3, d.h - 3);
}

// ---------------------------------------------------------------- great hall

function renderHall() {
  const [c, ctx] = canvas();
  const L = { wallBottomY: 470 };
  bricks(ctx, 0, 0, 1280, L.wallBottomY, 41, 40, 20, C.hallWall);
  // Darker top (vaulted ceiling shadow).
  const sg = ctx.createLinearGradient(0, 0, 0, 200);
  sg.addColorStop(0, 'rgba(10,6,12,0.75)'); sg.addColorStop(1, 'rgba(10,6,12,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 1280, 200);
  // Pillars.
  for (const x of [230, 1050]) {
    bricks(ctx, x - 26, 0, 52, L.wallBottomY, x, 26, 22, C.stoneLight);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 18, 0, 8, L.wallBottomY);
  }
  // Moonlit gothic windows.
  for (const x of [292, 948]) {
    gothicWindow(ctx, x - 6, 120, 52, 150, C.stoneLight);
    const wg = ctx.createLinearGradient(0, 120, 0, 270);
    wg.addColorStop(0, '#9fb3e6'); wg.addColorStop(1, '#3b4a86');
    gothicWindow(ctx, x, 126, 40, 138, wg);
    ctx.fillStyle = C.iron; ctx.fillRect(x + 19, 118, 2, 150);
    for (let y = 150; y < 264; y += 28) ctx.fillRect(x, y, 40, 2);
  }
  // Banners on the far ends.
  bannerShape(ctx, 1130, 60, 70, 190);
  bannerShape(ctx, 1210, 90, 50, 140);
  // Shields on the wall.
  for (const [x, y, col] of [[1135, 330, '#a3242f'], [1210, 300, '#1f4fa0']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.lineTo(x + 22, y + 26); ctx.quadraticCurveTo(x + 22, y + 46, x, y + 56); ctx.quadraticCurveTo(x - 22, y + 46, x - 22, y + 26); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke();
  }
  // Floor: flagstones in perspective.
  const fg = ctx.createLinearGradient(0, L.wallBottomY, 0, 720);
  fg.addColorStop(0, '#2e241e'); fg.addColorStop(1, '#4b3a2c');
  ctx.fillStyle = fg; ctx.fillRect(0, L.wallBottomY, 1280, 720 - L.wallBottomY);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  for (let y = L.wallBottomY, k = 0; y < 720; k++, y += 14 + k * 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  for (let x = -1400; x < 2700; x += 110) { ctx.beginPath(); ctx.moveTo(640 + (x - 640) * 0.45, L.wallBottomY); ctx.lineTo(x, 720); ctx.stroke(); }
  // A red runner down the middle towards the dais.
  ctx.fillStyle = 'rgba(120,25,32,0.55)';
  ctx.beginPath(); ctx.moveTo(590, L.wallBottomY); ctx.lineTo(690, L.wallBottomY); ctx.lineTo(790, 720); ctx.lineTo(490, 720); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, L.wallBottomY, 1280, 4);
  // Classroom door frame (door itself is drawn per frame).
  ctx.fillStyle = C.stoneLight;
  ctx.beginPath(); ctx.moveTo(44, 620); ctx.lineTo(44, 380); ctx.arc(115, 380, 71, Math.PI, 0); ctx.lineTo(186, 620); ctx.fill();
  ctx.fillStyle = C.woodDark;
  ctx.beginPath(); ctx.moveTo(60, 380); ctx.arc(115, 380, 55, Math.PI, 0); ctx.fill();
  return c;
}

function hallDoor(ctx, s) {
  const d = s.layout.classroom.door;
  const o = s.classroomDoor.open;
  ctx.fillStyle = '#120a06'; ctx.fillRect(d.x, d.y, d.w, d.h);
  const w = d.w * (1 - 0.85 * o);
  ctx.fillStyle = C.wood; ctx.fillRect(d.x, d.y, w, d.h);
  ctx.fillStyle = C.woodDark;
  for (let i = 1; i < 4; i++) ctx.fillRect(d.x + (w * i) / 4 - 1, d.y, 2, d.h);
  ctx.fillStyle = C.iron;
  for (const yy of [d.y + 30, d.y + d.h / 2, d.y + d.h - 40]) ctx.fillRect(d.x, yy, w, 9);
  ctx.strokeStyle = '#b08a3c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(d.x + w - 14, d.y + 130, 8, 0, Math.PI * 2); ctx.stroke();
}

export function drawClassroom(ctx, s) {
  const c = s.layout.classroom;
  ctx.drawImage(hall, 0, 0);
  hallDoor(ctx, s);
  // Wall torches.
  torch(ctx, 230, 300, s.t, 2, 0.9);
  torch(ctx, 1050, 300, s.t, 5, 0.9);
  // Hanging iron chandeliers in the corners (clear of the screen).
  for (const [x, seed] of [[150, 3], [1160, 8]]) {
    ctx.strokeStyle = C.iron; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 60); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, 66, 44, 8, 0, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.stroke();
    for (const dx of [-36, -12, 12, 36]) {
      ctx.fillStyle = '#efe6cf'; ctx.fillRect(x + dx - 2, 50, 4, 14);
      flame(ctx, x + dx, 50, 3, 9, s.t, seed + dx);
    }
  }
  const lit = s.projector.on ? 0.4 : 1;
  for (const desk of c.desks) {
    // Oak writing desk.
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(desk.x - 62, desk.y - 70, 10, 70);
    ctx.fillRect(desk.x + 52, desk.y - 70, 10, 70);
    ctx.fillStyle = C.wood;
    ctx.beginPath(); ctx.moveTo(desk.x - 74, desk.y - 70); ctx.lineTo(desk.x + 74, desk.y - 70); ctx.lineTo(desk.x + 70, desk.y - 82); ctx.lineTo(desk.x - 70, desk.y - 82); ctx.fill();
    ctx.fillStyle = '#563520'; ctx.fillRect(desk.x - 74, desk.y - 70, 148, 6);
    // A book and a candle on each.
    ctx.fillStyle = '#7a1e26'; ctx.fillRect(desk.x - 52, desk.y - 90, 30, 9);
    ctx.fillStyle = C.parchment; ctx.fillRect(desk.x - 50, desk.y - 92, 26, 3);
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(desk.x + 42, desk.y - 104, 6, 22);
    ctx.save(); ctx.globalAlpha = lit;
    flame(ctx, desk.x + 45, desk.y - 104, 3.5, 11, s.t, desk.x);
    ctx.restore();
    // Stool.
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(desk.x - 24, desk.y - 36, 48, 7);
    ctx.fillRect(desk.x - 20, desk.y - 30, 5, 30);
    ctx.fillRect(desk.x + 15, desk.y - 30, 5, 30);
    if (!desk.isSeat) {
      const r = rng(desk.x);
      const capes = ['#2f6b3a', '#6b2f6b', '#8a6a1e', '#2f4f8a'];
      drawKnight(ctx, desk.x, desk.y, 150, { pose: 'seated', p: 1, phase: 0, facing: 'away' }, {
        cape: capes[Math.floor(r() * capes.length)],
        plume: r() < 0.5,
        bob: Math.sin(s.t * 1.3 + desk.x) * 1.2,
      });
    }
  }
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen;
  const on = s.projector.on;
  const tt = s.projector.time || 0;
  // Carved wooden frame around the fixed screen.
  ctx.fillStyle = C.woodDark; ctx.fillRect(sc.x - 16, sc.y - 16, sc.w + 32, sc.h + 32);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.strokeRect(sc.x - 9, sc.y - 9, sc.w + 18, sc.h + 18);
  ctx.fillStyle = C.iron; ctx.fillRect(sc.x - 30, sc.y - 22, sc.w + 60, 8);
  for (const x of [sc.x - 30, sc.x + sc.w + 30]) { ctx.beginPath(); ctx.arc(x, sc.y - 18, 8, 0, Math.PI * 2); ctx.fill(); }

  // The "projector": a crystal orb on a stand, where the light comes from.
  const p = s.layout.classroom.projector;
  const flick = on ? (tt < 0.3 && Math.floor(tt * 30) % 2 ? 0.35 : 1) : 0;
  const ox = p.x, oy = p.y - 40;

  if (!on) {
    // Plain canvas cloth, waiting in the dark.
    const g = ctx.createLinearGradient(0, sc.y, 0, sc.y + sc.h);
    g.addColorStop(0, '#3e3528'); g.addColorStop(1, '#2a241b');
    ctx.fillStyle = g; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  } else {
    ctx.save();
    ctx.globalAlpha = flick;
    drawManuscript(ctx, sc, tt);
    // Beam of light from the orb to the screen.
    const bg = ctx.createLinearGradient(0, oy, 0, sc.y + sc.h);
    bg.addColorStop(0, 'rgba(255,230,160,0.45)'); bg.addColorStop(1, 'rgba(255,230,160,0.06)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(ox - 6, oy); ctx.lineTo(sc.x + 10, sc.y + sc.h); ctx.lineTo(sc.x + sc.w - 10, sc.y + sc.h); ctx.lineTo(ox + 6, oy); ctx.fill();
    // Dust motes in the beam.
    const r = rng(77);
    ctx.fillStyle = 'rgba(255,240,200,0.7)';
    for (let i = 0; i < 40; i++) {
      const k = r(), side = r() - 0.5;
      const y = lerp(oy, sc.y + sc.h, (k + tt * 0.05 * (0.5 + r())) % 1);
      const span = lerp(6, sc.w - 20, (y - oy) / (sc.y + sc.h - oy));
      ctx.fillRect(ox + side * span + Math.sin(tt * 2 + i) * 4, y, 2, 2);
    }
    ctx.restore();
  }
  // Orb on its pedestal.
  ctx.fillStyle = C.woodDark; ctx.fillRect(ox - 16, oy + 18, 32, 40);
  ctx.fillStyle = C.gold; ctx.fillRect(ox - 20, oy + 14, 40, 6);
  const og = ctx.createRadialGradient(ox - 5, oy - 5, 2, ox, oy, 22);
  og.addColorStop(0, on ? '#fffbe8' : '#8fa0c8'); og.addColorStop(1, on ? 'rgba(255,200,90,0.9)' : 'rgba(40,50,90,0.9)');
  ctx.fillStyle = og;
  ctx.save();
  if (on) { ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 40 * flick; }
  ctx.beginPath(); ctx.arc(ox, oy, 20, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawManuscript(ctx, sc, tt) {
  // Illuminated-manuscript parchment.
  const g = ctx.createRadialGradient(sc.x + sc.w / 2, sc.y + sc.h / 2, 40, sc.x + sc.w / 2, sc.y + sc.h / 2, sc.w * 0.65);
  g.addColorStop(0, '#f8ecc8'); g.addColorStop(1, '#c9a86c');
  ctx.fillStyle = g; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  // Double border in red and blue with gold corner knots.
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8c1d25'; ctx.strokeRect(sc.x + 12, sc.y + 12, sc.w - 24, sc.h - 24);
  ctx.strokeStyle = '#1f4fa0'; ctx.lineWidth = 2; ctx.strokeRect(sc.x + 18, sc.y + 18, sc.w - 36, sc.h - 36);
  // Vine along the border, revealed as the "ink" spreads.
  const grow = easeOut(clamp(tt / 1.6, 0, 1));
  ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  const per = 2 * (sc.w - 36) + 2 * (sc.h - 36);
  for (let d = 0; d < per * grow; d += 4) {
    const [x, y, nx, ny] = borderPoint(sc, d);
    const wv = Math.sin(d * 0.12) * 4;
    d === 0 ? ctx.moveTo(x + nx * wv, y + ny * wv) : ctx.lineTo(x + nx * wv, y + ny * wv);
  }
  ctx.stroke();
  ctx.fillStyle = '#a3242f';
  for (let d = 20; d < per * grow; d += 40) {
    const [x, y, nx, ny] = borderPoint(sc, d);
    ctx.beginPath(); ctx.arc(x + nx * 6, y + ny * 6, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const [x, y] of [[sc.x + 15, sc.y + 15], [sc.x + sc.w - 15, sc.y + 15], [sc.x + 15, sc.y + sc.h - 15], [sc.x + sc.w - 15, sc.y + sc.h - 15]]) {
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8c1d25'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Gold-leaf logo with a shimmer sweeping across it.
  const cx = sc.x + sc.w / 2, cy = sc.y + sc.h / 2 - 6;
  const size = sc.w * lerp(0.66, 0.74, easeInOut(clamp(tt / 2, 0, 1)));
  const sweep = ((tt * 0.45) % 1.4) - 0.2;
  const lg = ctx.createLinearGradient(cx - size / 2, cy - 40, cx + size / 2, cy + 40);
  lg.addColorStop(0, '#8a5a12');
  lg.addColorStop(clamp(sweep - 0.12, 0, 1), '#c9922a');
  lg.addColorStop(clamp(sweep, 0, 1), '#fff4c2');
  lg.addColorStop(clamp(sweep + 0.12, 0, 1), '#d9a03a');
  lg.addColorStop(1, '#8a5a12');
  ctx.save();
  ctx.shadowColor = 'rgba(70,35,10,0.6)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 2;
  drawOmarchyLogo(ctx, cx, cy, size, lg);
  ctx.restore();
  // A short scribe's line under it.
  ctx.fillStyle = C.ink; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.globalAlpha *= clamp((tt - 0.6) / 0.8, 0, 1);
  ctx.fillText('~ anno domini MMXXVI ~', cx, sc.y + sc.h - 34);
}

function borderPoint(sc, d) {
  const x0 = sc.x + 18, y0 = sc.y + 18, w = sc.w - 36, h = sc.h - 36;
  if (d < w) return [x0 + d, y0, 0, 1];
  d -= w; if (d < h) return [x0 + w, y0 + d, -1, 0];
  d -= h; if (d < w) return [x0 + w - d, y0 + h, 0, -1];
  d -= w; return [x0, y0 + h - d, 1, 0];
}

// ---------------------------------------------------------------- characters

export function drawCharacter(ctx, s) {
  const c = s.char;
  if (s.scene === 'exterior') return drawArrival(ctx, s);
  if (c.pose === 'walk' || c.pose === 'stand') return drawStomp(ctx, s);
  // Sitting down: drops like an anvil, then the armour settles.
  const h = s.layout.classroom.characterHeight;
  if (c.pose !== 'sit') return drawKnight(ctx, c.x, c.y, h, c, { plume: true, t: s.t });
  const fall = clamp((c.p - 0.45) / 0.15, 0, 1);
  const after = clamp((c.p - 0.6) / 0.4, 0, 1);
  const rattle = after > 0 ? Math.sin(after * 40) * 4 * (1 - after) : 0;
  const rise = Math.sin(Math.PI * clamp(c.p / 0.45, 0, 1)) * 10; // a big breath first
  ctx.save();
  ctx.translate(rattle, -rise);
  drawKnight(ctx, c.x, c.y, h, { ...c, pose: fall >= 1 ? 'seated' : 'sit', p: fall * fall }, { plume: true, t: s.t, bob: after > 0 ? Math.sin(after * 22) * 5 * (1 - after) : 0 });
  ctx.restore();
  if (after > 0 && after < 1) dust(ctx, c.x, c.y, after, 60);
}

function dust(ctx, x, y, p, spread) {
  ctx.save();
  ctx.fillStyle = '#b9a98c';
  ctx.globalAlpha = 0.5 * (1 - p);
  for (const d of [-1, -0.6, 0.6, 1]) {
    ctx.beginPath(); ctx.arc(x + d * spread * (0.4 + p * 0.6), y - 6 - p * 14 * Math.abs(d), 5 + p * 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const HORSE = { coat: '#e9e2d3', far: '#b5ac9a', mane: '#6d5a44', hoof: '#3a2c20' };

// Legs of the horse. gather: 0 spread out, 1 bunched up under the body.
function horseLeg(ctx, hx, hy, fx, fy, bend, col) {
  const k = joint(hx, hy, fx, fy, 31, 33, bend);
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(k.x, k.y); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(fx, fy - 4); ctx.stroke();
  ctx.fillStyle = HORSE.hoof; ctx.fillRect(fx - 5, fy - 7, 11, 7);
}

// A galloping horse, feet at y = 0, middle of its body at x = 0.
function drawHorse(ctx, { distance = 0, amount = 0, t = 0, rider = null }) {
  const G = 230; // pixels per gallop: three beats and a moment in the air
  const u = (distance / G) % 1;
  const air = Math.max(0, Math.sin(u * Math.PI * 2 - 0.6)) * 20 * amount;
  const rock = Math.sin(u * Math.PI * 2 + 0.7) * 0.13 * amount;
  const foot = (off, base) => {
    if (!amount) return { x: base, y: 0 };
    const [f] = gait(distance + off * G, G, { lift: 0.17, duty: 0.3 });
    return { x: base + f.x * amount, y: f.y * amount };
  };
  const top = -74;
  const at = (x, y) => [x * Math.cos(rock) - y * Math.sin(rock), top - air + x * Math.sin(rock) + y * Math.cos(rock)];
  const hind = at(-40, 10), fore = at(40, 10);
  const feet = [foot(0.12, -46), foot(0, -38), foot(0.55, 38), foot(0.43, 46)];
  horseLeg(ctx, hind[0], hind[1], feet[0].x, feet[0].y, -1, HORSE.far);
  horseLeg(ctx, fore[0], fore[1], feet[2].x, feet[2].y, 1, HORSE.far);

  ctx.save();
  ctx.translate(0, top - air);
  ctx.rotate(rock);
  // Tail streams out behind.
  ctx.strokeStyle = HORSE.mane; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-50, -8);
  ctx.quadraticCurveTo(-70, -14 - 8 * amount, -72 - 26 * amount, lerp(34, -2, amount) + Math.sin(t * 13) * 6 * amount + Math.sin(t * 3) * 3); ctx.stroke();
  // Neck reaches forward as it gallops.
  const nod = amount ? Math.sin(u * Math.PI * 2 + 2.2) * 8 * amount : Math.sin(t * 2.2) * 2;
  const hx = 78 + 10 * amount, hy = -44 + 12 * amount + nod;
  ctx.strokeStyle = HORSE.coat; ctx.lineWidth = 25;
  ctx.beginPath(); ctx.moveTo(40, -2); ctx.lineTo(hx - 12, hy + 4); ctx.stroke();
  ctx.fillStyle = HORSE.coat;
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-38, -2, 22, 0, Math.PI * 2); ctx.fill();
  // Head, ears, eye.
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.55 - 0.25 * amount);
  ctx.beginPath(); ctx.ellipse(8, 2, 22, 10.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-8, -21); ctx.lineTo(0, -8); ctx.fill();
  ctx.fillStyle = '#1b140d'; ctx.beginPath(); ctx.arc(6, -3, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(24, 1, 3, 2);
  ctx.strokeStyle = '#7a2b1d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(14, -7); ctx.lineTo(14, 11); ctx.stroke();
  ctx.restore();
  // Mane whips back.
  ctx.strokeStyle = HORSE.mane; ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    const q = i / 4, mx = lerp(34, hx - 12, q), my = lerp(-16, hy - 8, q);
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - 9 - 13 * amount, my - 2 + 12 * (1 - amount) + Math.sin(t * 15 + i) * 4 * amount); ctx.stroke();
  }
  // A blue and gold caparison over its back.
  ctx.fillStyle = C.tabard; ctx.beginPath(); ctx.moveTo(-30, -21); ctx.lineTo(24, -21); ctx.lineTo(28, 15); ctx.lineTo(-34, 15); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(-34, 13, 62, 4);
  if (rider) rider(u);
  ctx.restore();

  horseLeg(ctx, hind[0], hind[1], feet[1].x, feet[1].y, -1, HORSE.coat);
  horseLeg(ctx, fore[0], fore[1], feet[3].x, feet[3].y, 1, HORSE.coat);
}

// The knight in the saddle: crouched over the neck, lance up, cape flying.
function drawRider(ctx, t, amount, u) {
  const post = Math.max(0, Math.sin(u * Math.PI * 2 + 0.4)) * 9 * amount; // rises out of the saddle
  ctx.save();
  ctx.translate(-6, -20 - post);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Cape, a long flag of cloth.
  ctx.fillStyle = C.cape; ctx.beginPath(); ctx.moveTo(-4, -42);
  for (let i = 1; i <= 6; i++) ctx.lineTo(-4 - i * (5 + 8 * amount), -42 + i * 6 * (1 - 0.8 * amount) + Math.sin(t * 13 - i * 0.9) * i * 1.3 * amount);
  for (let i = 6; i >= 1; i--) ctx.lineTo(-4 - i * (4 + 7 * amount), -16 + i * 5 * (1 - 0.8 * amount) + Math.sin(t * 13 - i * 0.9) * i * 1.3 * amount);
  ctx.lineTo(-6, -10); ctx.fill();
  ctx.rotate(0.12 + 0.28 * amount);
  ctx.fillStyle = C.mail; ctx.beginPath(); ctx.roundRect(-11, -44, 22, 46, 7); ctx.fill();
  ctx.fillStyle = C.tabard; ctx.fillRect(-9, -42, 19, 40);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1, -25, 5, 0, Math.PI * 2); ctx.stroke();
  // Lance with a pennant.
  ctx.save(); ctx.translate(12, -22); ctx.rotate(-1.15 - 0.08 * Math.sin(u * Math.PI * 2));
  ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(92, 0); ctx.stroke();
  ctx.fillStyle = C.steel; ctx.beginPath(); ctx.moveTo(92, -5); ctx.lineTo(108, 0); ctx.lineTo(92, 5); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(84, 0); ctx.lineTo(84, 20); ctx.lineTo(50 - 8 * amount, 12 + Math.sin(t * 16) * 4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C.mail; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(6, -20); ctx.lineTo(18, -22); ctx.stroke();
  helm(ctx, 3, -56, t, amount, 0);
  ctx.restore();
  // Leg down the horse's side.
  ctx.strokeStyle = C.steel; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -20); ctx.lineTo(12, -2); ctx.lineTo(4, 20); ctx.stroke();
  ctx.fillStyle = C.boot; ctx.beginPath(); ctx.roundRect(0, 17, 18, 8, 3); ctx.fill();
}

// A closed helm whose visor can flap open. open: 0..1
function helm(ctx, x, y, t, amount, open) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = C.cape; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-1, -14); ctx.quadraticCurveTo(-13, -28, -26 - 12 * amount, -16 + Math.sin(t * 12) * 4 * amount); ctx.stroke();
  ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(1, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a'; ctx.fillRect(5, -3, 3, 4);
  ctx.fillStyle = C.steel; ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI * 0.6, Math.PI * 1.95); ctx.lineTo(2, 0); ctx.fill();
  ctx.rotate(-1.1 * open);
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(17, -4); ctx.lineTo(19, 3); ctx.lineTo(10, 12); ctx.lineTo(0, 11); ctx.fill();
  ctx.fillStyle = '#14141a'; ctx.fillRect(6, -2, 11, 3);
  ctx.restore();
}

// Outside: gallops in, jumps down, booms on the door with the sword hilt, and
// strides in. The horse waits by the door.
function drawArrival(ctx, s) {
  const c = s.char;
  const full = 950 / 4;
  const amount = c.pose === 'run' ? clamp(c.speed / full, 0, 1) : 0;
  if (c.pose === 'run') {
    ctx.save(); ctx.translate(c.x, c.y);
    // Clods of earth thrown up behind.
    ctx.fillStyle = '#6b5b48';
    for (let i = 0; i < 9; i++) {
      const p = (c.distance / 115 + i / 9) % 1;
      ctx.globalAlpha = 0.75 * (1 - p) * amount;
      ctx.beginPath(); ctx.arc(-45 - p * 80 - (i % 3) * 8, -Math.sin(Math.PI * p) * (14 + (i % 4) * 7), 3 + (i % 3) * 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Rears back as it brakes.
    const brake = clamp((c.p - 0.86) / 0.14, 0, 1);
    ctx.translate(-40, 0); ctx.rotate(-0.2 * Math.sin(Math.PI * brake)); ctx.translate(40, 0);
    drawHorse(ctx, { distance: c.distance, amount, t: s.t, rider: (u) => drawRider(ctx, s.t, amount, u) });
    ctx.restore();
    return;
  }
  // The horse shuffles back to wait beside the door.
  const back = c.pose === 'stop' ? easeInOut(c.p) : 1;
  ctx.save(); ctx.translate(lerp(c.x, c.x - 138, back), c.y);
  drawHorse(ctx, { t: s.t });
  ctx.restore();

  const h = s.layout.exterior.characterHeight;
  ctx.save();
  ctx.translate(c.x, c.y); ctx.scale(h / 130, h / 130);
  if (c.pose === 'stop') {
    // Leaps out of the saddle.
    ctx.translate(0, -70 * (1 - c.p) - Math.sin(Math.PI * c.p) * 34);
    ctx.rotate(-0.5 * Math.sin(Math.PI * c.p));
    armoured(ctx, s, { near: { x: 14, y: -14 }, far: { x: -12, y: -6 }, drop: 0, arm: -2.4, visor: 0 });
  } else if (c.pose === 'open') {
    // Boom, boom on the door, then it swings open and the visor flies up.
    const knock = c.p < 0.55 ? Math.abs(Math.sin((c.p / 0.55) * Math.PI * 2)) : 0;
    armoured(ctx, s, { near: { x: 15, y: 0 }, far: { x: -15, y: 0 }, drop: 4 + knock * 4, lean: 0.16 * knock, arm: -1.5 - 0.7 * (1 - knock), sword: true, visor: clamp((c.p - 0.6) / 0.2, 0, 1) });
  } else {
    ctx.restore(); ctx.save();
    // Through the door, swinging from side to side with the weight of it.
    const sway = Math.sin(c.p * Math.PI * 5);
    ctx.translate(c.x, c.y); ctx.rotate(sway * 0.09 * (1 - c.p)); ctx.translate(-c.x, -c.y - Math.abs(sway) * 5);
    drawKnight(ctx, c.x, c.y, h, c, { plume: true, t: s.t });
  }
  ctx.restore();
}

// Indoors, without the horse: every step in full armour is hard work.
function drawStomp(ctx, s) {
  const c = s.char, h = s.layout.classroom.characterHeight;
  const STRIDE = 118;
  const [near, far] = c.pose === 'walk' ? gait(c.distance, STRIDE, { lift: 0.3, duty: 0.56 }) : [{ x: 12, y: 0 }, { x: -12, y: 0 }];
  const half = c.pose === 'walk' ? (c.distance / (STRIDE / 2)) % 1 : 1;
  const thud = Math.max(0, 1 - half / 0.35); // just after a foot lands
  ctx.save();
  ctx.translate(c.x, c.y);
  if (c.pose === 'walk' && thud > 0) dust(ctx, near.down && near.p < 0.4 ? near.x : far.x, 0, 1 - thud, 22);
  ctx.scale(h / 130, h / 130);
  armoured(ctx, s, {
    near, far, drop: 3 + thud * 9, lean: -0.12 + thud * 0.16, arm: 0.5 + Math.sin((c.distance / STRIDE) * Math.PI * 2) * 0.35,
    visor: c.pose === 'walk' ? thud * 0.7 : 0.9 * (1 - c.p), drag: true,
  });
  ctx.restore();
}

// The knight side-on in bulky plate. near and far are the feet.
function armoured(ctx, s, o) {
  const t = s.t, hipY = -58 + (o.drop || 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const legTo = (f, col) => {
    const k = joint(0, hipY, f.x, f.y - 6, 27, 26, 1);
    ctx.strokeStyle = col; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(k.x, k.y); ctx.stroke();
    ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(f.x, f.y - 8); ctx.stroke();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(k.x, k.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(f.x - 9, f.y - 10, 26, 10, 4); ctx.fill();
  };
  legTo(o.far, shade(C.steel, -55));
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(o.lean || 0);
  // A sword far too long for them, dragging along behind.
  if (o.drag) {
    ctx.strokeStyle = C.steel; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-66, 53 - (o.drop || 0)); ctx.stroke();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, -5); ctx.lineTo(-9, 10); ctx.stroke();
  }
  ctx.fillStyle = C.cape; ctx.beginPath(); ctx.moveTo(-8, -48); ctx.quadraticCurveTo(-30, -20, -28 + Math.sin(t * 5) * 3, 30); ctx.lineTo(-6, 22); ctx.fill();
  ctx.fillStyle = C.steel; ctx.beginPath(); ctx.roundRect(-18, -50, 37, 52, 13); ctx.fill();
  ctx.fillStyle = C.tabard; ctx.beginPath(); ctx.roundRect(-13, -42, 30, 52, 4); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(3, -23, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-17, -5, 35, 5);
  helm(ctx, 3, -62 + (o.drop || 0) * 0.4, t, 0.2, o.visor || 0);
  // Near arm with a big shoulder plate.
  const a = o.arm || 0, ex = 2 - Math.sin(a) * 20, ey = -40 + Math.cos(a) * 20, hx = ex + 12 - Math.sin(a) * 12, hy = ey + Math.cos(a) * 12;
  ctx.strokeStyle = shade(C.steel, -20); ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(2, -40); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  if (o.sword) { ctx.strokeStyle = C.gold; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx + 2, hy); ctx.lineTo(hx + 12, hy); ctx.stroke(); ctx.strokeStyle = C.steel; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 46, hy - 18); ctx.stroke(); }
  ctx.fillStyle = C.steel; ctx.beginPath(); ctx.arc(1, -42, 12, Math.PI, 0); ctx.lineTo(13, -36); ctx.lineTo(-11, -36); ctx.fill();
  ctx.restore();
  legTo(o.near, C.steel);
}

// A young knight. Local units: 130 tall, feet at (0,0), facing +x.
function drawKnight(ctx, x, y, h, c, opt = {}) {
  const cape = opt.cape || C.cape;
  const t = opt.t || 0;
  let alpha = 1, scale = 1, lean = 0, amp = 0, sit = 0, breathe = 0;
  if (c.pose === 'run') { lean = 0.22 * (1 - 0.6 * clamp((c.p - 0.85) / 0.15, 0, 1)); amp = 0.75; }
  if (c.pose === 'walk') { lean = 0.04; amp = 0.4; }
  if (c.pose === 'stop') { lean = 0.25 * (1 - easeOut(c.p)); breathe = Math.sin(t * 14) * 1.5; }
  if (c.pose === 'enter') { scale = lerp(1, 0.85, c.p); alpha = 1 - clamp((c.p - 0.55) / 0.45, 0, 1); amp = 0.3; }
  if (c.pose === 'sit') sit = easeInOut(c.p);
  if (c.pose === 'seated') sit = 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale((h / 130) * scale, (h / 130) * scale);
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  if (c.facing === 'away') drawBack(ctx, c, { cape, sit, amp, plume: opt.plume, bob: opt.bob || 0, t });
  else drawSide(ctx, c, { cape, lean, amp, breathe, plume: opt.plume, t });

  ctx.restore();
}

function leg(ctx, a, bend, col, bootCol) {
  // Returns nothing; draws a leg from the current origin (hip) downwards.
  const kx = Math.sin(a) * 28, ky = Math.cos(a) * 28;
  const sa = a - bend;
  const fx = kx + Math.sin(sa) * 27, fy = ky + Math.cos(sa) * 27;
  ctx.strokeStyle = col; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(kx, ky); ctx.stroke();
  ctx.strokeStyle = bootCol; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
  ctx.fillStyle = bootCol;
  ctx.beginPath(); ctx.roundRect(fx - 4, fy - 4, 14, 7, 3); ctx.fill();
}

function legGeom(a, bend) {
  const sa = a - bend;
  return Math.cos(a) * 28 + Math.cos(sa) * 27;
}

function drawSide(ctx, c, o) {
  const sw = stride(c.phase) * o.amp;
  const legsDef = [-1, 1].map((dir) => {
    const a = sw * dir;
    const bend = a < 0 ? -a * 0.6 + 0.1 : 0.1;
    return { a, bend };
  });
  const hipY = -Math.max(...legsDef.map((l) => legGeom(l.a, l.bend)));
  const t = o.t;

  ctx.save();
  ctx.translate(0, hipY + o.breathe * 0.3);
  // Back leg, darker.
  leg(ctx, legsDef[0].a, legsDef[0].bend, shade(C.hose, -18), '#1b120c');
  ctx.save();
  ctx.rotate(o.lean);
  // Cape streaming behind.
  const flow = o.amp * 14 + 4;
  ctx.fillStyle = shade(o.cape, -25);
  ctx.beginPath();
  ctx.moveTo(-6, -46);
  ctx.quadraticCurveTo(-14 - flow, -22, -12 - flow * 1.4 + Math.sin(t * 14) * 3 * o.amp, 4);
  ctx.lineTo(-2, -6);
  ctx.lineTo(4, -44);
  ctx.fill();
  // Back arm.
  arm(ctx, -sw * 0.9, shade(C.mail, -25));
  // Torso: mail under a blue tabard.
  ctx.fillStyle = C.mail;
  ctx.beginPath(); ctx.roundRect(-11, -48, 22, 46, 6); ctx.fill();
  ctx.fillStyle = C.tabard;
  ctx.beginPath(); ctx.moveTo(-9, -46); ctx.lineTo(9, -46); ctx.lineTo(12, 8); ctx.lineTo(-10, 8); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(1, -28, 5.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-11, -12, 23, 4);
  ctx.fillStyle = C.gold; ctx.fillRect(4, -12, 4, 4);
  // Head: face and a steel nasal helm with plume.
  ctx.save();
  ctx.translate(2, -60 + o.breathe);
  ctx.fillStyle = C.skin;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a'; ctx.fillRect(5, -2, 2, 3);
  ctx.fillStyle = C.steel;
  ctx.beginPath(); ctx.arc(0, -1, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-12.5, -2, 25, 4);
  ctx.fillRect(7, -2, 3, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-4, -11, 6, 2);
  if (o.plume) {
    ctx.strokeStyle = C.cape; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(-10, -22, -22 - o.amp * 6, -14 + Math.sin(t * 12) * 2 * o.amp); ctx.stroke();
  }
  ctx.restore();
  // Front arm (reaches for the door during 'open').
  if (c.pose === 'open') {
    const reach = Math.sin(Math.PI * Math.min(1, c.p * 1.3));
    arm(ctx, -1.2 * reach - 0.2, C.mail, 0.3 * reach);
  } else arm(ctx, sw * 0.9, C.mail);
  ctx.restore();
  // Front leg.
  leg(ctx, legsDef[1].a, legsDef[1].bend, C.hose, C.boot);
  ctx.restore();
}

function arm(ctx, a, col, elbow = 0.4) {
  const sx = 0, sy = -42;
  const ex = sx - Math.sin(a) * 20, ey = sy + Math.cos(a) * 20;
  const fa = a - elbow;
  const hx = ex - Math.sin(fa) * 18, hy = ey + Math.cos(fa) * 18;
  ctx.strokeStyle = col; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#4a3520';
  ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
}

function drawBack(ctx, c, o) {
  // Hip lowers from standing (55) to stool height (34).
  const hip = lerp(55, 34, o.sit);
  const bob = o.bob;
  // Legs: straight, stepping alternately while entering.
  for (const dir of [-1, 1]) {
    const lift = o.amp ? Math.max(0, stride(c.phase) * dir) * 6 : 0;
    ctx.fillStyle = C.hose;
    ctx.fillRect(dir * 7 - 4, -hip, 9, hip - 8 - lift);
    ctx.fillStyle = C.boot;
    ctx.fillRect(dir * 7 - 5, -12 - lift, 11, 12);
  }
  ctx.translate(0, -hip + bob);
  // Torso under the cape.
  ctx.fillStyle = C.mail;
  ctx.beginPath(); ctx.roundRect(-15, -48, 30, 46, 6); ctx.fill();
  // Head (back of helm) with mail coif.
  ctx.fillStyle = shade(C.mail, -15);
  ctx.beginPath(); ctx.arc(0, -58, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.steel;
  ctx.beginPath(); ctx.arc(0, -60, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-12.5, -61, 25, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-6, -70, 5, 2);
  if (o.plume) {
    ctx.strokeStyle = o.cape === C.cape ? C.cape : C.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -72); ctx.quadraticCurveTo(4, -84, 2, -92); ctx.stroke();
  }
  // Cape covering the back, hanging over the stool when seated.
  const g = ctx.createLinearGradient(-20, 0, 20, 0);
  g.addColorStop(0, shade(o.cape, -30)); g.addColorStop(0.5, o.cape); g.addColorStop(1, shade(o.cape, -30));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-15, -48);
  ctx.quadraticCurveTo(0, -52, 15, -48);
  ctx.lineTo(20, 6 + (1 - o.sit) * 10);
  ctx.quadraticCurveTo(0, 10 + (1 - o.sit) * 10, -20, 6 + (1 - o.sit) * 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
  for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx * 0.7, -44); ctx.lineTo(dx * 1.2, 6); ctx.stroke(); }
  // Gold clasp line at the shoulders.
  ctx.fillStyle = C.gold; ctx.fillRect(-15, -49, 30, 3);
}

// ---------------------------------------------------------------- overlay

export function drawOverlay(ctx, s) {
  const k = 1 - (s.handoff || 0);
  if (k <= 0) return;
  ctx.globalAlpha = k;
  const v = ctx.createRadialGradient(640, 360, 280, 640, 360, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, s.scene === 'exterior' ? 'rgba(5,5,25,0.55)' : 'rgba(25,10,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);
}
