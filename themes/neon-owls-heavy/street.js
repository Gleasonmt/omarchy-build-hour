// street.js: the exterior half of the scene (0 to 6.5s), composited like a
// film shot: painted layers, the skater (cast.js), water, rain, light and haze.
//
// The story: she skates in, leaps, lands in a power slide that throws up a wall
// of water, and ends with her back to us, facing the door. The owl on the wall
// wakes up, its light races down the portal, she throws her arms apart, the
// door bursts open and she skates into the light.
//
// Everything is worked out from s, so any moment can be drawn in any order.

import { lerp, clamp, progress, easeInOut, easeOut, easeIn, rng } from '../../engine/helpers.js';
import { drawHomes } from './homes.js';
import { drawRain, drawSplashes, drawDrips, drawStream, drawBounce } from './rain.js';
import { canvas, unpack, soft, hash, flicker, pulse, glow, rays, drawSkater, drawingAt, wheelTrails, wheelAt, ring, lens, flap, measureWings, presize } from './cast.js';

const GROUND = 600, DOOR_X = 915;
const LEAP = 3.02, LAND = 3.36, WAKE = 3.92, BLAST = 4.43, GO = 5.35;
let city, building, owl, hall, hallMirror, doorTex, mist, splash, splashSheets;

export async function setupStreet({ loadImage, loadJSON }) {
  let door, g;
  [city, building, owl, hall, door] = await Promise.all(['city.jpg', 'building.webp', 'owl-sign.jpg', 'hall.jpg', 'door.jpg'].map((n) => loadImage(`img/${n}`).then(unpack)));
  { const [c, o] = canvas(744, 418); o.imageSmoothingQuality = 'high'; o.drawImage(owl, 0, 0, 744, 418); owl = c; } // the size it is at the closest zoom
  measureWings(owl);
  splash = await loadJSON('img/water.json');
  splashSheets = await Promise.all(Array.from({ length: splash.sheets }, (_, i) => loadImage(`img/water-${i}.jpg`).then(unpack)));
  [hallMirror, g] = canvas(440, 720); // the corridor for its reflection, fading out at the sides
  g.drawImage(hall, 0, 0, 440, 720); g.globalCompositeOperation = 'destination-in';
  { const q = g.createLinearGradient(0, 0, 440, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.28, '#000'); q.addColorStop(0.72, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 440, 720); }
  [doorTex, g] = canvas(440, 720);
  g.drawImage(door, 139, 267, 1263, 2485, 0, 0, 440, 720);

  // Low mist: a tileable strip of soft blobs.
  [mist, g] = canvas(1024, 160);
  const r = rng(77);
  for (let i = 0; i < 70; i++) {
    const x = r() * 1024, y = 60 + r() * 70, rad = 40 + r() * 80;
    for (const dx of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      gr.addColorStop(0, 'rgba(170,150,215,0.10)'); gr.addColorStop(1, 'rgba(170,150,215,0)');
      g.fillStyle = gr; g.save(); g.translate(0, y); g.scale(1, 0.4); g.translate(0, -y); g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2); g.restore();
    }
  }
}
// The camera stays at this zoom until the door opens.
const ZOOM = 1.12;
export function presizeLights() {
  presize(glow.M, ZOOM, [550, 420], [600, 150]); presize(glow.C, ZOOM, [420, 380], [320, 320]); presize(mist, ZOOM, [1025, 130], [1025, 150]);
}
export const getMist = () => mist;
export const getCorridor = () => hall;

// The sign wakes up when she lands, and stays bright while the door is open.
const surge = (t) => easeOut(progress(t, WAKE, WAKE + 0.4)) * (1 - 0.65 * progress(t, 4.9, 6.2));
const owlLight = (t) => (0.8 + 0.06 * Math.sin(t * 2.1)) * flicker(t, 3, 14, t > WAKE ? 0 : 0.05) + 0.1 * surge(t);
const blast = (t) => progress(t, BLAST, BLAST + 0.07) * Math.pow(1 - progress(t, BLAST + 0.07, BLAST + 1.1), 2);
// Lightning over the city as she lands.
const flash = (t) => Math.max(pulse(t, LAND - 0.02, LAND, LAND + 0.02, LAND + 0.12), 0.8 * pulse(t, LAND + 0.14, LAND + 0.16, LAND + 0.17, LAND + 0.5));

export function drawBackground(ctx, s) {
  // The city sits further away, so it slides against the building.
  const far = (s.camera.x - DOOR_X) * 0.085;
  const sky = () => ctx.drawImage(city, 0, 0, 1290, 1190, far, 0, 645, 595); // the building hides the rest
  sky();
  const t = s.t;
  ctx.globalCompositeOperation = 'lighter';
  for (const c of [{ y: 96, v: 120, off: 300, d: 1 }, { y: 168, v: 70, off: 80, d: -1 }, { y: 60, v: 46, off: 470, d: 1 }]) {
    const k = (t * c.v + c.off) % 640, x = c.d > 0 ? k - 40 : 600 - k;
    ctx.globalAlpha = 0.75; ctx.drawImage(c.d > 0 ? glow.s : glow.t, x - 9, c.y - 9, 18, 18);
    ctx.globalAlpha = 0.2; ctx.drawImage(c.d > 0 ? glow.c : glow.m, x - (c.d > 0 ? 74 : 6), c.y - 4, 80, 8);
  }
  if (flash(t) > 0) { ctx.globalAlpha = 0.6 * flash(t); sky(); }
  // The koi billboard breathes light into the smog.
  ctx.globalAlpha = 0.09 + 0.03 * Math.sin(t * 1.7);
  soft(ctx, glow.C, 466 + far - 160, 258 - 160, 320, 320);
}

export function drawBuilding(ctx, s) {
  const t = s.t;
  // Two pieces: the picture is empty above the street on the left, and the
  // moving water below covers the rest.
  const wall = () => { ctx.drawImage(building, 980, 0, 1580, 1142, 490, 0, 790, 571); ctx.drawImage(building, 0, 1138, 2560, 94, 0, 569, 1280, 47); };
  wall();
  if (flash(t) > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28 * flash(t); wall(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // The wet street moves: thin strips of it sway, more toward the viewer.
  for (let y = 612; y < 720; y += 3) {
    const k = (y - 612) / 108;
    ctx.drawImage(building, 0, y * 2, 2560, 7, Math.sin(t * 2.6 + y * 0.16) * (0.4 + 1.5 * k) + Math.sin(t * 4.1 + y * 0.37) * 0.5 * k, y, 1280, 3.5);
  }

  drawStream(ctx, t);
  drawHomes(ctx, s);

  const L = owlLight(t), cx = 916, cy = 232 + Math.sin(t * 1.3) * 2.5, W = 372;
  ctx.globalCompositeOperation = 'lighter';
  // Its light on the wall, the portal and the street.
  ctx.globalAlpha = 0.37 * L; soft(ctx, glow.M, cx - 275, cy - 210, 550, 420);
  ctx.globalAlpha = 0.17 * L; soft(ctx, glow.M, cx - 300, 596, 600, 150);
  // The owl, its wings slowly beating.
  const beat = Math.sin(t * 2.3) * (1 - surge(t)) + surge(t) * Math.sin((t - WAKE) * 7.5 - 1.2) * 1.7; // it beats its wings hard once awake
  ctx.globalAlpha = 0.9 * Math.min(1, L); flap(ctx, owl, cx, cy, W, (k) => -beat * 26 * k * k - 4 * k);
  // Eyes.
  const e = 0.25 + 0.12 * Math.sin(t * 3) + 0.45 * surge(t), er = 15 + 4 * surge(t);
  ctx.globalAlpha = clamp(e); for (const dx of [-13.5, 13.5]) ctx.drawImage(glow.c, cx + dx - er, cy - 28 - er, er * 2, er * 2);
  if (surge(t) > 0) { ctx.globalAlpha = 0.1 * surge(t); soft(ctx, glow.C, cx - 240, cy - 190, 480, 380); }
  // Portal light, breathing.
  ctx.globalAlpha = 0.16 + 0.03 * Math.sin(t * 2.2) + 0.25 * surge(t);
  soft(ctx, glow.C, DOOR_X - 210, 360, 420, 380);
  race(ctx, t);
}

// The owl's light drops into the portal and races down both sides of its neon.
const DROP = [[DOOR_X, 322], [DOOR_X, 414]];
const SIDE = [[0, 414], [56, 414], [59.5, 423], [92, 423], [102.6, 433], [102.6, 597]];
function along(ctx, pts, a, b) { // the part of a line between two distances
  let d = 0, on = false; ctx.beginPath();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0), u = clamp((a - d) / l), v = clamp((b - d) / l);
    if (v > u) { if (!on) { ctx.moveTo(lerp(x0, x1, u), lerp(y0, y1, u)); on = true; } ctx.lineTo(lerp(x0, x1, v), lerp(y0, y1, v)); }
    d += l;
  }
  ctx.stroke();
}
function race(ctx, t) {
  const p = progress(t, WAKE + 0.06, BLAST); if (p <= 0 || t > GO + 0.6) return;
  const hot = 1 - progress(t, BLAST + 0.3, GO + 0.6), k = easeInOut(p), drop = clamp(k / 0.28) * 92, run = clamp((k - 0.22) / 0.78) * 345;
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, al, col] of [[16, 0.12, '#58eaff'], [7, 0.35, '#8ff6ff'], [2.6, 1, '#ffffff']]) {
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.globalAlpha = al * hot;
    if (p < 1) along(ctx, DROP, Math.max(0, drop - 60 - run), drop);
    if (run > 0) for (const s of [-1, 1]) along(ctx, SIDE.map(([x, y]) => [DOOR_X + s * x, y]), 0, run);
  }
  if (p < 1 && run > 0) for (const s of [-1, 1]) { // the heads of the pulse
    let d = run, q = SIDE[0]; for (let i = 1; i < SIDE.length; i++) { const l = Math.hypot(SIDE[i][0] - SIDE[i - 1][0], SIDE[i][1] - SIDE[i - 1][1]); if (d <= l) { q = [lerp(SIDE[i - 1][0], SIDE[i][0], d / l), lerp(SIDE[i - 1][1], SIDE[i][1], d / l)]; break; } d -= l; q = SIDE[i]; }
    ctx.globalAlpha = 0.9; ctx.drawImage(glow.w, DOOR_X + s * q[0] - 22, q[1] - 22, 44, 44); ctx.globalAlpha = 0.6; ctx.drawImage(glow.c, DOOR_X + s * q[0] - 60, q[1] - 60, 120, 120);
  }
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door, o = s.door.open, t = s.t, B = blast(t);
  if (o > 0) {
    const z = 1.12 - 0.12 * o, w = 440 / z, h = 720 / z;
    ctx.drawImage(hall, (440 - w) / 2, (720 - h) / 2, w, h, d.x, d.y, d.w, d.h);
    ctx.globalCompositeOperation = 'lighter'; // the light at the end of the corridor
    ctx.save(); ctx.beginPath(); ctx.rect(d.x, d.y, d.w, d.h); ctx.clip();
    const far = 0.35 + 0.65 * B + 0.65 * easeIn(progress(t, GO, 6.4)), R = 60 + 90 * B + 120 * easeIn(progress(t, GO, 6.4));
    ctx.globalAlpha = clamp(far); ctx.drawImage(glow.c, DOOR_X - R, 498 - R, R * 2, R * 2); ctx.globalAlpha = clamp(far * 0.8); ctx.drawImage(glow.w, DOOR_X - R * 0.55, 498 - R * 0.55, R * 1.1, R * 1.1);
    ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.beginPath(); ctx.rect(d.x, d.y, d.w, d.h); ctx.clip();
  const slide = (d.w / 2) * 0.97 * o, seam = d.x + d.w / 2;
  ctx.drawImage(doorTex, 0, 0, 220, 720, d.x - slide, d.y, d.w / 2, d.h);
  ctx.drawImage(doorTex, 220, 0, 220, 720, seam + slide, d.y, d.w / 2, d.h);
  if (o > 0 && o < 1) { // dark edges on the moving halves, lit from inside
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(seam - slide - 2, d.y, 2, d.h); ctx.fillRect(seam + slide, d.y, 2, d.h);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(160,248,255,${0.9 * (1 - o)})`; ctx.fillRect(seam - slide - 1, d.y, 1.4, d.h); ctx.fillRect(seam + slide - 0.4, d.y, 1.4, d.h);
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  const u = pulse(t, BLAST - 0.14, BLAST - 0.02, BLAST + 0.05, BLAST + 0.4); // the seam lights up before the door moves
  if (u > 0) { ctx.globalAlpha = u; ctx.fillStyle = '#d8fdff'; ctx.fillRect(seam - 1 - slide, d.y, 2 + slide * 2, d.h); ctx.globalAlpha = u; ctx.drawImage(glow.c, seam - 60, d.y - 30, 120, d.h + 60); }
  if (o > 0) {
    const L = o * (0.5 + 0.5 * B);
    // Rays and haze pour out of the opening.
    ctx.globalAlpha = clamp(0.5 * L + 0.9 * B);
    for (const [a, z] of B > 0.05 ? [[t * 0.11, 1], [-t * 0.08 + 2, 0.8]] : [[t * 0.11, 1]]) { const R = (190 + 190 * B) * z * (0.5 + 0.5 * o); ctx.save(); ctx.translate(DOOR_X, 512); ctx.rotate(a); soft(ctx, rays, -R, -R, R * 2, R * 2); ctx.restore(); }
    ctx.globalAlpha = clamp(0.55 * L + 0.4 * B); soft(ctx, glow.C, DOOR_X - 170, 400, 340, 290);
    ctx.globalAlpha = 0.75 * B; ctx.drawImage(glow.w, DOOR_X - 110, 400, 220, 230);
    ctx.globalCompositeOperation = 'source-over';
    const hw = d.w * o;
    for (let y = 0; y < 112; y += 2) { // the bright corridor mirrored in the water
      ctx.globalAlpha = 0.7 * o * Math.pow(1 - y / 112, 1.5) * (0.8 + 0.2 * Math.sin(y * 0.5 + t * 3));
      const sway = Math.sin(t * 4.6 + y * 0.13) * (0.4 + y * 0.04), wide = (hw + y * 0.6) * 1.25;
      ctx.drawImage(hallMirror, 0, 712 - y * 4, 440, 8, DOOR_X - wide / 2 + sway, GROUND + 2 + y, wide, 2);
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * L; soft(ctx, glow.C, DOOR_X - 210, 590, 420, 130);
  }
  ring(ctx, DOOR_X, 604, progress(t, BLAST, BLAST + 0.75), 420);
  ring(ctx, DOOR_X, 604, progress(t, BLAST + 0.1, BLAST + 0.95), 300, '#ff8fe8', 0.6);
}

// THE SKATER

// The same path as the engine, so water and trails know where she was a moment ago.
function pathX(t) {
  const p = clamp(t / 4), v = 1 / 0.925, k = Math.max(0, p - 0.85);
  return lerp(-60, DOOR_X, v * p - (v * k * k) / 0.3);
}
// Her leap adds to the one in the drawings.
const leap = (t) => 30 * Math.sin(Math.PI * progress(t, LEAP, LAND));
function bump(x, c, w) { const d = (x - c) / w; return Math.exp(-d * d); }

export function drawStreetSkater(ctx, s) {
  drawDrips(ctx, s); // water off the roof falls behind her
  const t = s.t, c = s.char, o = s.door.open, B = blast(t);
  const pink = bump(c.x, 120, 130), koi = bump(c.x, 470, 120), ow = bump(c.x, 900, 190) * owlLight(t), door = progress(c.x, 640, 900), front = progress(t, BLAST - 0.1, BLAST + 0.1);
  // Through the door: she gets smaller towards the corridor's vanishing point,
  // and the door frame cuts her off.
  const gone = progress(t, GO, 6.5), size = 1 / (1 + 2.5 * Math.pow(gone, 1.35)), feetY = 498 + (GROUND + 3 - 498) * size;
  ctx.save();
  if (size < 0.95) { const d = s.layout.exterior.door, g = 60 * clamp((size - 0.8) / 0.15); ctx.beginPath(); ctx.rect(d.x + 2 - g, d.y - g, d.w - 4 + g * 2, d.h + 130); ctx.clip(); }
  if (gone > 0) { // her tracks of light on the floor
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const q of [-1, 1]) for (const [lw, al] of [[7, 0.12], [2, 0.6]]) {
      const g = ctx.createLinearGradient(0, 606, 0, feetY); g.addColorStop(0, 'rgba(255,80,215,0)'); g.addColorStop(1, 'rgba(255,120,225,1)');
      ctx.strokeStyle = g; ctx.globalAlpha = al * (1 - 0.6 * gone); ctx.lineWidth = lw * lerp(1, 0.5, gone); ctx.beginPath(); ctx.moveTo(DOOR_X + q * 15, 606); ctx.lineTo(DOOR_X + q * 12 * size, feetY); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  drawSkater(ctx, t, {
    x: c.x, ground: GROUND, lift: leap(t), size, feetY: gone > 0 ? feetY : GROUND + 3, fade: 1 - progress(t, 6.25, 6.5),
    dark: clamp(0.12 - 0.12 * Math.max(pink, koi, ow, door), 0, 0.12) + 0.62 * front * Math.min(1, o * 3),
    tints: [[0, 0.3, 0.7, 0.4, '255,70,200', 0.16 * pink], [0.2, 0, 0.5, 0.8, '90,215,255', 0.15 * koi], [0.5, 0, 0.5, 0.62, '225,80,255', 0.13 * Math.min(1.3, ow) * (1 - front)], [0.9, 0, 0.4, 0.8, '190,235,255', 0.5 * flash(t)]],
    haze: [koi + door > pink ? glow.c : glow.m, 0.34 + 0.08 * koi - 0.12 * door],
    mirror: 0.6 * (1 - 0.75 * gone), shade: 0.6 * o * (1 - gone),
    lift2: 0.3 * (1 - 0.6 * door) * (1 - front), owl: 0.2 + 0.28 * surge(t) + 0.4 * B,
    rims: [[-3.4, 1.3, '#7df3ff', 0.62 - 0.12 * door + 0.4 * front], [3, front ? 1.3 : 2.6, front > 0.5 ? '#7df3ff' : '#ff6be0', 0.5 - 0.1 * door + 0.4 * front]],
    behind: () => { if (t < GO) wheelTrails(ctx, t, pathX, GROUND, leap, 0, 1); water(ctx, t, false); },
  });
  ctx.restore();
  // Light from the doorway wraps around her edges.
  if (front * o > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(0.08 * o + 0.2 * B); const R = 130 + 90 * B; soft(ctx, glow.C, DOOR_X - R, 505 - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = 1; water(ctx, t, true);
}

// Water. While she rides, a low rooster tail off her wheels. In the slide, a
// sheet of it torn off the street and thrown ahead of her. Every drop is found
// from the moment it was born.
const slideAt = (t) => progress(t, LAND - 0.02, LAND + 0.06) * (1 - progress(t, LAND + 0.34, LAND + 0.62));
function water(ctx, t, front) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (t < LAND + 0.2) {
    const rate = 300, life = 0.6;
    for (let i = Math.max(0, Math.ceil((t - life) * rate)); i <= Math.floor(Math.min(t, LEAP + 0.04) * rate); i++) {
      if ((hash(i + 0.5) > 0.5) !== front) continue;
      const born = i / rate, a = t - born, L = life * (0.45 + 0.55 * hash(i * 1.7)); if (a > L) continue;
      const r1 = hash(i * 2.3), r2 = hash(i * 5.9), vx = lerp(-110, 60, r1) + 26, vy = -lerp(24, 175, r2 * r2);
      const px = pathX(born) + wheelAt(born, 0)[0] * 0.8 + r1 * 12 + vx * a, py = GROUND + 2 + vy * a + 260 * a * a; if (py > GROUND + 9) continue;
      const q = a / L; ctx.globalAlpha = (1 - q) * (front ? 0.62 : 0.4) * (0.35 + 0.65 * r1);
      ctx.strokeStyle = r1 < 0.45 ? '#ff9be9' : r1 < 0.75 ? '#bdf6ff' : '#ffffff'; ctx.lineWidth = lerp(1.05, 0.3, q) * (0.5 + r2 * 0.8);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - vx * 0.028, py - (vy + 520 * a) * 0.028); ctx.stroke();
    }
    const m = clamp((pathX(t + 0.01) - pathX(t - 0.01)) / 5.28) * (1 - progress(t, LEAP, LEAP + 0.1));
    if (!front && m > 0.02) { ctx.globalAlpha = 0.34 * m; ctx.drawImage(glow.m, pathX(t) + drawingAt(t).f[0] - 100, GROUND - 46, 160, 74); }
  }
  if (t < LAND - 0.02 || t > LAND + 1.5) return;
  // The wall of water: a painted splash on black, added as light. It erupts in
  // a quarter of a second, then falls apart. The wet street mirrors it.
  const u = t - LAND + 0.02, n = u < 0.27 ? Math.floor(u / 0.27 * splash.up) : splash.up + Math.floor((u - 0.27) * 24);
  if (n < splash.d.length) {
    const [q, sx, sy, sw, sh] = splash.d[n], W = 372, H = W * sh / sw, x = pathX(Math.min(t, LAND + 0.3)) + 44 - W * 0.09, y = GROUND + 6 - H * 0.925, a = 1 - progress(n, splash.d.length - 9, splash.d.length);
    ctx.globalCompositeOperation = 'lighter';
    if (!front) {
      ctx.globalAlpha = 0.62 * a; ctx.drawImage(splashSheets[q], sx, sy, sw, sh, x, y, W, H);
      ctx.globalAlpha = 0.34 * a; ctx.save(); ctx.translate(x + Math.sin(t * 9) * 2, GROUND + 5); ctx.scale(1, -0.6); ctx.drawImage(splashSheets[q], sx, sy, sw, sh, 0, y - GROUND - 5, W, H); ctx.restore();
    } else { ctx.globalAlpha = 0.1 * a; ctx.drawImage(splashSheets[q], sx, sy, sw, sh, x, y, W, H); }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (!front) ring(ctx, pathX(LAND) + 10, GROUND + 5, progress(t, LAND, LAND + 0.6), 260, '#ffb5f0', 0.7);
  // Drops torn off the sheet, and a smaller fan from her dragging hand.
  const rate = 900, life = 0.85;
  for (let i = Math.ceil(Math.max(LAND - 0.02, t - life) * rate); i <= Math.floor(Math.min(t, LAND + 0.6) * rate); i++) {
    if ((hash(i + 0.5) > 0.6) !== front) continue;
    const born = i / rate, a = t - born, pow = slideAt(born), L = life * (0.4 + 0.6 * hash(i * 1.7)); if (a > L || pow < 0.05) continue;
    const r1 = hash(i * 2.3), r2 = hash(i * 5.9), hand = hash(i * 9.1) < 0.14, ang = hand ? lerp(1.2, 2.5, r1) : lerp(0.06, 1.4, r1), v = (hand ? lerp(50, 190, r2) : lerp(200, 930 - 330 * r1, r2)) * (0.6 + 0.4 * pow);
    const vx = Math.cos(ang) * v, vy = -Math.sin(ang) * v, px = pathX(born) + (hand ? -62 : 48) + vx * a, py = GROUND + 3 + vy * a + 800 * a * a; if (py > GROUND + 9 + r2 * 8) continue;
    const q = a / L, len = 0.013; ctx.globalAlpha = (1 - q) * (0.35 + 0.65 * r2) * (front ? 0.85 : 0.6) * Math.min(1, pow * 1.5);
    ctx.strokeStyle = r1 < 0.3 ? '#ffb0ee' : r1 < 0.7 ? '#c9f7ff' : '#ffffff'; ctx.lineWidth = lerp(1.9, 0.5, q) * (0.4 + r2 * 0.9);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - vx * len, py - (vy + 1600 * a) * len); ctx.stroke();
  }
  const b = slideAt(t) + 0.5 * pulse(t, LAND, LAND + 0.3, LAND + 0.4, LAND + 1.4); // fine mist hanging after it
  if (b > 0) { ctx.globalAlpha = clamp((front ? 0.05 : 0.1) * b); ctx.drawImage(glow.w, pathX(t) - 10, GROUND - 120, 260, 170); ctx.globalAlpha = clamp(0.1 * b); ctx.drawImage(glow.c, pathX(t) + 10, GROUND - 170, 300, 230); }
}

export function drawStreetFront(ctx, s) {
  const t = s.t;
  // Mist rolling along the ground, in front of her skates.
  for (const [v, y, a, h] of [[14, 528, 0.75, 130], [-23, 566, 0.6, 150]]) {
    const off = ((t * v) % 1024 + 1024) % 1024; ctx.globalAlpha = a;
    for (let x = -off; x < 1280; x += 1024) soft(ctx, mist, x, y, 1025, h);
  }
  // Steam rolling out of the door.
  const o = s.door.open;
  if (o > 0) { const a = t - BLAST; ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, v = 50 + 130 * hash(i * 3.3), x = DOOR_X + side * (24 + v * (1 - Math.exp(-a * 1.7))), r = 30 + 62 * a * (0.5 + hash(i)), y = 596 + hash(i * 7) * 26 - 16 * a; ctx.globalAlpha = 0.27 * clamp(a * 6) * Math.exp(-a * 0.9); soft(ctx, i % 3 ? glow.c : glow.w, x - r, y - r * 0.45, r * 2, r * 0.9); } }
  ctx.globalCompositeOperation = 'source-over';
  // The downpour.
  drawSplashes(ctx, s);
  if (t < GO) drawBounce(ctx, t, drawingAt(t).h, s.char.x, GROUND - leap(t));
  drawRain(ctx, s, flash(t), owlLight(t) + 0.4 * surge(t), 0.9 + 0.5 * surge(t) + 0.6 * blast(t));
}

// Screen-space finish, plus the white-out when the door bursts open.
export function drawStreetLens(ctx, s) {
  lens(ctx, s.t);
  const b = Math.pow(blast(s.t), 2); if (b > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.1 * b; ctx.fillStyle = '#9ff2ff'; ctx.fillRect(0, 0, 1280, 720); }
}
