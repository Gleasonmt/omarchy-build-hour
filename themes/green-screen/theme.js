// themes/green-screen/theme.js: a retro green-phosphor terminal.
// Everything is glowing green vector lines on black, with CRT scanlines.

import { lerp, clamp, easeInOut, rng, stride, drawOmarchyLogo, easeOut } from '../../engine/helpers.js';

const G = {
  bright: '#7dff9a',
  mid: '#33ff66',
  dim: '#1a8f3a',
  faint: '#0d4a1f',
  ghost: '#072611',
  black: '#020a04',
};
const FONT = '"DejaVu Sans Mono", "Liberation Mono", monospace';

function glow(ctx, color, blur = 10) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function text(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

const blink = (t, rate = 2) => Math.floor(t * rate) % 2 === 0;

export async function setup() {}

// EXTERIOR (0s to 6.5s)

export function drawBackground(ctx, s) {
  const { groundY } = s.layout.exterior;
  ctx.fillStyle = G.black;
  ctx.fillRect(0, 0, 1280, 720);

  // Stars, some twinkling.
  const r = rng(42);
  for (let i = 0; i < 90; i++) {
    const x = r() * 1280, y = r() * 380, tw = r();
    const on = Math.sin(s.t * (2 + tw * 4) + tw * 20) > -0.6;
    ctx.fillStyle = on ? (tw > 0.8 ? G.bright : G.dim) : G.faint;
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }

  // Wireframe moon.
  ctx.save();
  glow(ctx, G.mid, 12);
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(200, 130, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = G.dim;
  ctx.lineWidth = 1;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.ellipse(200, 130, Math.abs(k) * 11 + 1, 46, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Distant skyline outline.
  const sk = rng(9);
  ctx.save();
  ctx.strokeStyle = G.faint;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  let x = 0;
  while (x < 1280) {
    const w = 40 + sk() * 70, h = 80 + sk() * 200;
    ctx.lineTo(x, groundY - h);
    ctx.lineTo(x + w, groundY - h);
    ctx.lineTo(x + w, groundY - 40);
    x += w + 6;
  }
  ctx.stroke();
  // Tiny lit windows in the skyline.
  ctx.fillStyle = G.faint;
  for (let i = 0; i < 70; i++) ctx.fillRect(sk() * 1280, groundY - 60 - sk() * 200, 4, 5);
  ctx.restore();

  // Ground: a perspective grid fading into the horizon.
  ctx.fillStyle = G.black;
  ctx.fillRect(0, groundY, 1280, 720 - groundY);
  ctx.save();
  glow(ctx, G.mid, 8);
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(1280, groundY);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = G.dim;
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const y = groundY + Math.pow(i / 7, 1.8) * 120;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }
  for (let i = -20; i <= 20; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 60, groundY);
    ctx.lineTo(640 + i * 200, 720);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBuilding(ctx, s) {
  const b = s.layout.exterior.building;
  const d = s.layout.exterior.door;
  ctx.save();
  ctx.fillStyle = G.black;
  ctx.fillRect(b.x, b.y, b.w, b.h);

  // Facade outline with a stepped roof.
  glow(ctx, G.mid, 10);
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.strokeRect(b.x + 180, b.y - 40, 260, 40);
  ctx.beginPath();
  ctx.moveTo(b.x + 310, b.y - 40);
  ctx.lineTo(b.x + 310, b.y - 90);
  ctx.stroke();
  // Antenna blinker.
  if (blink(s.t, 1.5)) {
    ctx.fillStyle = G.bright;
    ctx.fillRect(b.x + 305, b.y - 98, 10, 10);
  }

  // Sign above the door, typed out like a prompt.
  const sign = 'C:\\SCHOOL>';
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - 75, d.y - 78, d.w + 150, 52);
  text(ctx, sign, d.x + d.w / 2 - 6, d.y - 40, 28, G.bright, 'center');
  if (blink(s.t)) {
    ctx.fillStyle = G.bright;
    ctx.fillRect(d.x + d.w / 2 + 76, d.y - 62, 14, 24);
  }

  // Windows: each one is a little terminal with scrolling text.
  ctx.shadowBlur = 0;
  const wr = rng(3);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = b.x + 40 + col * 145, wy = b.y + 30 + row * 85;
      // Keep the area around the door and sign clear.
      if (wy + 55 > d.y - 90 && wx + 100 > d.x - 80 && wx < d.x + d.w + 80) continue;
      ctx.strokeStyle = G.dim;
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, 100, 55);
      const lit = wr() > 0.25;
      if (!lit) continue;
      ctx.fillStyle = G.ghost;
      ctx.fillRect(wx + 2, wy + 2, 96, 51);
      const speed = 2 + wr() * 4, seed = wr() * 100;
      ctx.fillStyle = G.dim;
      for (let l = 0; l < 5; l++) {
        const n = Math.floor(s.t * speed + seed) + l;
        const len = 20 + ((n * 37) % 60);
        ctx.fillRect(wx + 8, wy + 8 + l * 9, len, 4);
      }
    }
  }

  // Low wall and steps by the door.
  ctx.strokeStyle = G.dim;
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - 20, d.y + d.h - 8, d.w + 40, 8);
  ctx.restore();
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  const o = s.door.open;
  ctx.save();
  // Inside: dark, with a faint green glow and a cursor waiting in the dark.
  ctx.fillStyle = '#000';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  if (o > 0) {
    const g = ctx.createLinearGradient(d.x, d.y + d.h, d.x, d.y);
    g.addColorStop(0, `rgba(51,255,102,${0.25 * o})`);
    g.addColorStop(1, 'rgba(51,255,102,0)');
    ctx.fillStyle = g;
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }

  // Door frame.
  glow(ctx, G.mid, 10);
  ctx.strokeStyle = G.bright;
  ctx.lineWidth = 3;
  ctx.strokeRect(d.x, d.y, d.w, d.h);

  // The door panel swings towards the hinge on the left, drawn in perspective.
  const w = d.w * (1 - 0.88 * easeInOut(o));
  const skew = 14 * o;
  ctx.fillStyle = G.black;
  ctx.strokeStyle = G.mid;
  ctx.beginPath();
  ctx.moveTo(d.x, d.y);
  ctx.lineTo(d.x + w, d.y - skew);
  ctx.lineTo(d.x + w, d.y + d.h + skew * 0.3);
  ctx.lineTo(d.x, d.y + d.h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (w > 30) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = G.dim;
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 14 * (w / d.w), d.y + 18, w - 28 * (w / d.w), 60);
    ctx.strokeRect(d.x + 14 * (w / d.w), d.y + 96, w - 28 * (w / d.w), 64);
    // Handle.
    ctx.fillStyle = G.bright;
    ctx.fillRect(d.x + w - 18 * (w / d.w), d.y + 88, 8 * (w / d.w), 8);
  }
  ctx.restore();
}

// CLASSROOM (6.5s to 15s)

export function drawClassroom(ctx, s) {
  const c = s.layout.classroom;
  ctx.save();
  ctx.fillStyle = G.black;
  ctx.fillRect(0, 0, 1280, 720);

  // Back wall: a faint tile grid.
  ctx.strokeStyle = G.ghost;
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1280; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, c.wallBottomY); ctx.stroke(); }
  for (let y = 0; y <= c.wallBottomY; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }

  // Floor: perspective lines.
  glow(ctx, G.mid, 8);
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, c.wallBottomY); ctx.lineTo(1280, c.wallBottomY); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = G.faint;
  ctx.lineWidth = 1;
  for (let i = -16; i <= 16; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 70, c.wallBottomY);
    ctx.lineTo(640 + i * 150, 720);
    ctx.stroke();
  }
  for (let i = 1; i < 7; i++) {
    const y = c.wallBottomY + Math.pow(i / 6, 1.5) * 250;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }

  // Left poster: a sticky note of shell commands.
  ctx.strokeStyle = G.dim;
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 90, 230, 200);
  text(ctx, 'CHEAT SHEET', 185, 122, 18, G.mid, 'center');
  const cmds = ['$ ls -la', '$ cd ~/class', '$ cat notes', '$ man hypr', '$ sudo learn'];
  cmds.forEach((cmd, i) => text(ctx, cmd, 88, 158 + i * 27, 16, G.dim));

  // Right: a wall clock rendered as a seven-segment-ish readout, and a poster.
  ctx.strokeRect(960, 80, 230, 70);
  const secs = Math.floor(s.t);
  text(ctx, `09:41:${String(secs).padStart(2, '0')}`, 1075, 128, 34, G.mid, 'center');
  ctx.strokeRect(960, 180, 230, 160);
  text(ctx, 'RULES', 1075, 212, 18, G.mid, 'center');
  ['1. NO GOTO', '2. RTFM', '3. SAVE OFTEN', '4. BE NICE'].forEach((l, i) => text(ctx, l, 985, 246 + i * 24, 15, G.dim));

  // The classroom door (fixed rectangle).
  const d = c.door;
  ctx.fillStyle = '#000';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  glow(ctx, G.mid, 10);
  ctx.strokeStyle = G.bright;
  ctx.lineWidth = 3;
  ctx.strokeRect(d.x, d.y, d.w, d.h);
  const w = d.w * (1 - 0.85 * s.classroomDoor.open);
  ctx.fillStyle = G.black;
  ctx.strokeStyle = G.mid;
  ctx.fillRect(d.x, d.y, w, d.h);
  ctx.strokeRect(d.x, d.y, w, d.h);
  ctx.shadowBlur = 0;
  if (w > 40) {
    ctx.strokeStyle = G.dim;
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 16, d.y + 20, w - 32, 70);
    ctx.fillStyle = G.bright;
    ctx.fillRect(d.x + w - 22, d.y + 130, 8, 8);
  }
  text(ctx, 'EXIT', d.x + d.w / 2, d.y - 14, 18, G.mid, 'center');

  // Desks and classmates.
  const cr = rng(11);
  for (const desk of c.desks) {
    if (!desk.isSeat) {
      const tilt = (cr() - 0.5) * 0.1;
      const bob = Math.sin(s.t * (1 + cr()) + cr() * 6) * 2;
      drawPerson(ctx, desk.x, desk.y, 150, { pose: 'seated', p: 1, phase: 0, facing: 'away' }, G.dim, tilt, bob);
    } else cr(), cr(), cr();
    drawDesk(ctx, desk.x, desk.y, desk.isSeat);
  }
  ctx.restore();
}

function drawDesk(ctx, x, y, isSeat) {
  ctx.save();
  glow(ctx, G.mid, 6);
  ctx.strokeStyle = isSeat ? G.mid : G.dim;
  ctx.lineWidth = 3;
  // Desk top (in front of the seated person, a little lower than their back).
  ctx.beginPath();
  ctx.moveTo(x - 72, y - 66); ctx.lineTo(x + 72, y - 66);
  ctx.moveTo(x - 62, y - 66); ctx.lineTo(x - 62, y);
  ctx.moveTo(x + 62, y - 66); ctx.lineTo(x + 62, y);
  ctx.stroke();
  ctx.restore();
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen;
  const pj = s.layout.classroom.projector;
  ctx.save();

  // Bezel around the screen: a chunky CRT monitor frame.
  ctx.fillStyle = '#000';
  ctx.fillRect(sc.x - 18, sc.y - 18, sc.w + 36, sc.h + 36);
  glow(ctx, G.mid, 10);
  ctx.strokeStyle = G.mid;
  ctx.lineWidth = 3;
  ctx.strokeRect(sc.x - 18, sc.y - 18, sc.w + 36, sc.h + 36);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = G.dim;
  ctx.lineWidth = 1;
  ctx.strokeRect(sc.x - 2, sc.y - 2, sc.w + 4, sc.h + 4);
  text(ctx, 'OMARCHY-80', sc.x + sc.w - 4, sc.y + sc.h + 14, 11, G.dim, 'right');

  if (!s.projector.on) {
    ctx.fillStyle = '#010401';
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    text(ctx, 'NO SIGNAL', sc.x + sc.w / 2, sc.y + sc.h / 2 + 8, 22, G.ghost, 'center');
    ctx.restore();
    return;
  }

  const tt = s.projector.time;
  const fadeFx = 1 - (s.handoff || 0);

  // Beam from the projector.
  ctx.save();
  ctx.globalAlpha = 0.12 * fadeFx * (tt < 0.25 && Math.floor(tt * 24) % 2 ? 0.3 : 1);
  const bg = ctx.createLinearGradient(pj.x, pj.y, pj.x, sc.y + sc.h);
  bg.addColorStop(0, G.bright);
  bg.addColorStop(1, 'rgba(51,255,102,0.2)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(pj.x - 10, pj.y);
  ctx.lineTo(sc.x + 20, sc.y + sc.h);
  ctx.lineTo(sc.x + sc.w - 20, sc.y + sc.h);
  ctx.lineTo(pj.x + 10, pj.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Clip to the screen for the display itself.
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();

  // Turn-on: a horizontal line that expands, like an old CRT.
  const open = easeInOut(clamp(tt / 0.25, 0, 1));
  ctx.fillStyle = '#031a09';
  const hh = Math.max(2, sc.h * open);
  ctx.fillRect(sc.x, sc.y + (sc.h - hh) / 2, sc.w, hh);
  if (open < 1) {
    ctx.fillStyle = G.bright;
    ctx.fillRect(sc.x, sc.y + sc.h / 2 - 1, sc.w, 2);
  }

  // Boot text.
  const lines = [
    'OMARCHY BIOS v3.0  (C) 2026',
    'MEM CHECK ........ 640K OK',
    '$ omarchy --welcome',
  ];
  ctx.globalAlpha = open;
  const chars = Math.floor(tt * 90);
  let used = 0;
  lines.forEach((l, i) => {
    const n = clamp(chars - used, 0, l.length);
    used += l.length;
    text(ctx, l.slice(0, n), sc.x + 18, sc.y + 30 + i * 20, 15, i === 2 ? G.bright : G.dim);
  });

  // The logo, glowing phosphor green with a slight jitter at the start.
  const jitter = tt < 0.6 ? Math.sin(tt * 90) * 4 * (1 - tt / 0.6) : 0;
  const size = sc.w * lerp(0.66, 0.74, easeInOut(Math.min(1, tt / 2)));
  const cy = sc.y + sc.h / 2 + 28;
  glow(ctx, G.mid, 18);
  drawOmarchyLogo(ctx, sc.x + sc.w / 2 + jitter, cy, size, G.mid);
  ctx.shadowBlur = 0;
  // Bright core pass, slightly offset for a chromatic-ish phosphor smear.
  ctx.globalAlpha = 0.5 * open;
  drawOmarchyLogo(ctx, sc.x + sc.w / 2 + jitter - 1, cy - 1, size, G.bright);
  ctx.globalAlpha = open;

  // Prompt and blinking cursor under the logo.
  text(ctx, '$', sc.x + 18, sc.y + sc.h - 18, 16, G.mid);
  if (blink(tt, 2.5)) {
    ctx.fillStyle = G.bright;
    ctx.fillRect(sc.x + 34, sc.y + sc.h - 32, 10, 16);
  }

  // Screen scanlines and a rolling refresh bar.
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = sc.y; y < sc.y + sc.h; y += 3) ctx.fillRect(sc.x, y, sc.w, 1);
  const barY = sc.y + ((tt * 90) % (sc.h + 60)) - 30;
  const rg = ctx.createLinearGradient(0, barY - 30, 0, barY + 30);
  rg.addColorStop(0, 'rgba(125,255,154,0)');
  rg.addColorStop(0.5, 'rgba(125,255,154,0.07)');
  rg.addColorStop(1, 'rgba(125,255,154,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(sc.x, barY - 30, sc.w, 60);
  ctx.restore();
}

// BOTH SETS

// The hero is the terminal's own block cursor. It moves one character cell at
// a time and types its way to class.
const CELL = 30;
const TYPED = { run: '$ sudo run --late --to classroom ', walk: '$ cd ~/class/seat-3 ' };

export function drawCharacter(ctx, s) {
  const c = s.char;
  const ground = c.y;
  const out = s.scene === 'exterior';
  const W = out ? 50 : 60, H = out ? 96 : 116;

  // What it has typed so far stays on the ground behind it, then fades.
  const line = out ? TYPED.run : TYPED.walk;
  const startX = out ? s.layout.exterior.startX : s.layout.classroom.door.x + s.layout.classroom.door.w / 2;
  const moving = c.pose === 'run' || c.pose === 'walk';
  const total = out ? 975 : 585;
  const travelled = moving ? c.distance : (c.pose === 'stand' ? 0 : total);
  const cells = Math.floor(travelled / CELL);
  const fade = c.pose === 'enter' ? 1 - c.p : c.pose === 'sit' ? 1 - c.p : c.pose === 'seated' ? 0 : 1;
  if (fade > 0) {
    ctx.save();
    glow(ctx, G.bright, 8);
    ctx.fillStyle = G.bright;
    ctx.font = `bold ${out ? 40 : 44}px monospace`;
    ctx.textAlign = 'center';
    for (let i = Math.max(0, cells - 18); i < cells; i++) {
      const age = cells - i;
      ctx.globalAlpha = fade * clamp(1.15 - age / 18, 0, 1);
      ctx.fillText(line[i] || ' ', startX + i * CELL, ground - 10 - (age === 1 ? 8 : 0));
    }
    ctx.restore();
  }

  // The block: snaps from cell to cell, squashing on every keystroke.
  let x = moving ? startX + cells * CELL + CELL / 2 : c.x;
  let y = ground, sx = 1, sy = 1, on = 1, eyes = c.facing === 'right';
  const key = (travelled / CELL) % 1; // 0..1 through this keystroke
  if (moving) {
    const hit = 1 - clamp(key / 0.45, 0, 1);
    sy = 1 - 0.24 * hit; sx = 1 + 0.2 * hit;
    y -= Math.sin(Math.PI * key) * (out ? 12 : 8);
  }
  if (c.pose === 'stop') on = c.p < 0.35 || c.p > 0.7 ? 1 : 0.15; // blink, waiting
  if (c.pose === 'open') {
    const hit = Math.max(0, Math.sin(Math.PI * clamp((c.p - 0.35) / 0.25, 0, 1)));
    sy = 1 - 0.35 * hit; sx = 1 + 0.25 * hit;
  }
  if (c.pose === 'enter') {
    // Switches off like an old monitor: a line, then a dot, then nothing.
    const flat = easeInOut(clamp(c.p / 0.4, 0, 1));
    const dot = easeInOut(clamp((c.p - 0.45) / 0.35, 0, 1));
    sy = lerp(1, 0.04, flat); sx = lerp(1, 1.5, flat) * (1 - dot);
    y = ground - H * 0.5 * flat + (H * sy) / 2 * flat;
    on = c.p > 0.85 ? 0 : 1;
  }
  if (c.pose === 'stand') {
    const dot = easeOut(clamp(c.p / 0.3, 0, 1)), tall = easeOut(clamp((c.p - 0.3) / 0.4, 0, 1));
    sx = lerp(0, 1, dot); sy = lerp(0.04, 1, tall);
    y = ground - H * 0.5 * (1 - tall);
  }
  const seatY = ground - 52;
  if (c.pose === 'sit') {
    // One big hop up on to the stool, turning round in the air.
    const j = clamp(c.p / 0.6, 0, 1), land = clamp((c.p - 0.6) / 0.3, 0, 1);
    y = lerp(ground, seatY, j) - Math.sin(Math.PI * j) * 70;
    sx = Math.max(0.08, Math.abs(Math.cos(Math.PI * j)));
    eyes = j < 0.5;
    if (land > 0) { const q = Math.sin(Math.PI * land) * (1 - land); sy = 1 - 0.5 * q; sx = 1 + 0.4 * q; }
  }
  if (c.pose === 'seated') { y = seatY; on = Math.floor(s.t * 2) % 2 ? 1 : 0.55; }
  if (on <= 0 || sx <= 0) return;

  ctx.save();
  ctx.globalAlpha *= on;
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  glow(ctx, G.bright, 22);
  ctx.fillStyle = G.bright;
  ctx.fillRect(-W / 2, -H, W, H);
  ctx.shadowBlur = 0;
  if (eyes && sy > 0.3) {
    const look = c.pose === 'open' ? -6 : 0; // looks up at the prompt
    ctx.fillStyle = '#021a08';
    const blink = Math.floor(s.t * 5) % 9 === 0 ? 3 : 14;
    ctx.fillRect(0, -H * 0.72 + look, 7, blink);
    ctx.fillRect(14, -H * 0.72 + look, 7, blink);
  } else if (c.facing === 'away' && sy > 0.3) {
    ctx.fillStyle = 'rgba(2,26,8,0.35)'; // scanlines on its back
    for (let i = 1; i < 6; i++) ctx.fillRect(-W / 2, -H + (i * H) / 6, W, 3);
  }
  ctx.restore();

  // At the door it answers a prompt.
  if (c.pose === 'stop' || c.pose === 'open') {
    const q = 'open door? [y/n] ';
    const n = c.pose === 'stop' ? Math.floor(c.p * q.length) : q.length;
    const yes = c.pose === 'open' && c.p > 0.4 ? 'y' : '';
    ctx.save();
    glow(ctx, G.bright, 6);
    ctx.fillStyle = G.bright;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(q.slice(0, n) + yes, c.x - 150, ground - H - 40);
    ctx.restore();
  }
}

// Screen-space CRT: scanlines, vignette, faint flicker. Fades out as the next
// team's scene takes over the screen so we don't tint their opening.
export function drawOverlay(ctx, s) {
  const k = 1 - (s.handoff || 0);
  if (k <= 0) return;
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < 720; y += 3) ctx.fillRect(0, y, 1280, 1);
  const v = ctx.createRadialGradient(640, 360, 280, 640, 360, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);
  // Gentle phosphor flicker, derived from s.t only.
  const f = 0.03 + 0.02 * Math.sin(s.t * 47) * Math.sin(s.t * 13);
  ctx.fillStyle = `rgba(51,255,102,${Math.max(0, f)})`;
  ctx.fillRect(0, 0, 1280, 720);
}

// A glowing wireframe person with a square, monitor-like head.
function drawPerson(ctx, x, y, h, c, color, tilt = 0, bob = 0) {
  let scale = 1, alpha = 1, lean = 0, sit = 0, legs = 0, arms = 0, pant = 0;
  if (c.pose === 'run') { lean = 0.22 * (1 - 0.6 * clamp((c.p - 0.8) / 0.2, 0, 1)); legs = 0.75; arms = 0.9; }
  if (c.pose === 'walk') { lean = 0.05; legs = 0.4; arms = 0.4; }
  if (c.pose === 'stop') { lean = 0.25 * (1 - c.p); pant = Math.sin(c.p * Math.PI * 4) * 0.03; }
  if (c.pose === 'enter') { scale = lerp(1, 0.82, c.p); alpha = 1 - easeInOut(c.p); legs = 0.3; }
  if (c.pose === 'sit') sit = easeInOut(c.p);
  if (c.pose === 'seated') sit = 1;
  const back = c.facing === 'away';

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  glow(ctx, color, color === G.bright ? 14 : 6);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, h * 0.05);
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  const legLen = h * 0.42;
  const hipY = -legLen * (1 - 0.45 * sit);
  const sw = stride(c.phase || 0);

  // Legs with a knee bend.
  if (!(sit === 1 && back)) {
    for (const dir of [1, -1]) {
      const a = sw * legs * dir;
      const footX = Math.sin(a) * legLen;
      const kneeX = footX * 0.5 + (legs ? Math.max(0, -a) * legLen * 0.35 : 0) + (sit * legLen * 0.35);
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(kneeX, lerp(hipY, 0, 0.5));
      ctx.lineTo(footX, 0);
      ctx.stroke();
    }
  }

  ctx.translate(0, hipY);
  ctx.rotate(lean + tilt + pant);
  const torso = h * 0.34;

  // Torso.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -torso);
  ctx.stroke();

  // Arms.
  const sh = -torso * 0.9;
  const armLen = h * 0.26;
  if (c.pose === 'open') {
    const reach = Math.sin(Math.PI * clamp(c.p * 1.3, 0, 1));
    ctx.beginPath();
    ctx.moveTo(0, sh);
    ctx.lineTo(armLen * (0.4 + 0.6 * reach), sh + armLen * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, sh);
    ctx.lineTo(-armLen * 0.2, sh + armLen);
    ctx.stroke();
  } else if (back) {
    ctx.beginPath();
    ctx.moveTo(-h * 0.1, sh); ctx.lineTo(h * 0.1, sh);
    ctx.moveTo(-h * 0.1, sh); ctx.lineTo(-h * 0.12, sh + armLen * (sit ? 0.7 : 1));
    ctx.moveTo(h * 0.1, sh); ctx.lineTo(h * 0.12, sh + armLen * (sit ? 0.7 : 1));
    ctx.stroke();
  } else {
    for (const dir of [1, -1]) {
      const a = -sw * arms * dir;
      ctx.beginPath();
      ctx.moveTo(0, sh);
      const ex = Math.sin(a) * armLen * 0.55, ey = sh + Math.cos(a) * armLen * 0.55;
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + Math.sin(a + (arms ? 1.2 : 0.2)) * armLen * 0.5, ey + Math.cos(a + (arms ? 1.2 : 0.2)) * armLen * 0.5);
      ctx.stroke();
    }
  }

  // Head: a little CRT monitor.
  const hs = h * 0.2;
  const hy = -torso - h * 0.04 - hs;
  ctx.lineWidth = Math.max(2, h * 0.03);
  ctx.strokeRect(-hs / 2, hy, hs, hs);
  ctx.beginPath();
  ctx.moveTo(0, hy + hs); ctx.lineTo(0, -torso);
  ctx.stroke();
  if (!back) {
    // Face on the head-screen: eyes and a smile, looking right.
    ctx.shadowBlur = 0;
    const e = hs * 0.14;
    ctx.fillRect(hs * 0.02, hy + hs * 0.3, e, e);
    ctx.fillRect(hs * 0.26, hy + hs * 0.3, e, e);
    ctx.fillRect(hs * 0.02, hy + hs * 0.65, hs * 0.38, e * 0.7);
  } else {
    // Back of the monitor: vent lines.
    ctx.lineWidth = Math.max(1, h * 0.012);
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-hs * 0.3, hy + hs * i / 4);
      ctx.lineTo(hs * 0.3, hy + hs * i / 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}
