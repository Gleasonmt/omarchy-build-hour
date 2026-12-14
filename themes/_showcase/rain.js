// rain.js: the downpour. Three depths of falling rain (the middle one also
// catches the light of the neon), splashes on everything flat, drops bouncing
// off the skater, drips, and the stream running along the kerb.
//
// Every drop is worked out from the time, so any moment can be drawn in any
// order.

import { lerp, clamp, rng } from '../../engine/helpers.js';
import { canvas, unpack, hash } from './cast.js';

const W = 1280, H = 720, SLANT = 0.13, KERB = 605.5;
let stream, splash, drop, bead, sheets, lit, drops;

// Rain lit by a neon light at x, y: a loop of 24 small pictures, brightest in the
// middle of the light and gone at its edge.
const LOOP = 24;
function litRain(seed, x, y, w, h, n, rgb, a) {
  const r = rng(seed), P = 480, streaks = Array.from({ length: n }, () => [r() * (w + 80), r() * P, 14 + 22 * r(), 0.4 + 0.6 * r()]);
  const c = Array.from({ length: LOOP }, (_, f) => {
    const [pic, g] = canvas(w, h); g.lineCap = 'round'; g.lineWidth = 1.2;
    for (const [x0, y0, l, b] of streaks) {
      const Y = (y0 + f * P / LOOP) % P - 40, X = x0 - Y * SLANT, d = Math.hypot((X - w / 2) / (w / 2), (Y + l / 2 - h / 2) / (h / 2)); if (d > 0.97) continue;
      g.strokeStyle = `rgba(${rgb},${b * Math.pow(1 - d, 0.8)})`; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - l * SLANT, Y + l); g.stroke();
    }
    return pic;
  });
  return { c, x, y, w, h, a };
}

// A picture of falling rain that repeats in both directions.
function sheet(seed, n, len, width, alpha) {
  const [c, g] = canvas(W, H), r = rng(seed); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, l = lerp(len[0], len[1], r()), a = alpha * (0.35 + 0.65 * r());
    g.lineWidth = width * (0.7 + 0.5 * r());
    for (const dx of [0, W]) for (const dy of [0, -H]) {
      if (x + dx - l * SLANT > W && dx) continue;
      const q = g.createLinearGradient(0, y + dy, 0, y + dy + l); q.addColorStop(0, `rgba(205,220,255,0)`); q.addColorStop(1, `rgba(205,220,255,${a})`); // brightest at the falling end
      g.strokeStyle = q; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - l * SLANT, y + dy + l); g.stroke();
    }
  }
  return c;
}

export async function setupRain({ loadImage }) {
  [stream, splash] = await Promise.all(['stream.jpg', 'splash.png'].map((n) => loadImage(`img/${n}`).then(unpack)));
  sheets = [sheet(1, 2400, [10, 22], 0.85, 0.42), sheet(2, 1000, [26, 54], 1.25, 0.52)];
  let g; [drop, g] = canvas(32, 160); // the nearest drops are few, so each is stamped on its own
  const q = g.createLinearGradient(0, 0, 0, 160); q.addColorStop(0, 'rgba(205,220,255,0)'); q.addColorStop(1, 'rgba(205,220,255,0.3)');
  g.strokeStyle = q; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 2); g.lineTo(26 - 154 * SLANT, 156); g.stroke();
  [bead, g] = canvas(8, 48); // soft at both ends
  g.translate(4, 24); g.scale(4, 24); const b = g.createRadialGradient(0, 0, 0, 0, 0, 1); b.addColorStop(0, 'rgba(200,240,255,0.9)'); b.addColorStop(0.35, 'rgba(190,232,255,0.5)'); b.addColorStop(1, 'rgba(190,232,255,0)'); g.fillStyle = b; g.fillRect(-1, -1, 2, 2);
  lit = [litRain(4, 916, 232, 520, 370, 420, '255,120,235', 0.75), litRain(5, 915, 500, 400, 300, 280, '120,245,255', 0.6)];
  // Where drops land: the street, and every ledge the rain can reach.
  const r = rng(8); drops = [];
  for (let i = 0; i < 170; i++) drops.push({ x: 0, w: W, y: 607 + 112 * Math.pow(r(), 1.5), per: 0.28 + 0.3 * r(), ph: r(), k: 1 });
  for (const [x, w, y, n] of [[0, 640, 594, 34], [640, 128, 594, 8], [1064, 216, 594, 12], [620, 66, 188, 7], [1114, 88, 187, 8], [1208, 72, 187, 6], [620, 64, 266, 6], [1120, 88, 265, 8], [1210, 70, 265, 6], [590, 190, 352, 12], [1070, 210, 352, 14], [806, 220, 385, 18]])
    for (let i = 0; i < n; i++) drops.push({ x, w, y, per: 0.22 + 0.26 * r(), ph: r(), k: 0 });
}

// One sheet of rain, moving. It's drawn over the screen, not the set, so it
// stays rain-sized while the camera pushes in.
function fall(ctx, src, t, speed, shift) {
  const wrap = (v, n) => Math.round(((v % n) + n) % n), y = wrap(t * speed, H), x = wrap(-t * speed * SLANT - shift, W);
  for (const dx of [0, -W]) for (const dy of [0, -H]) ctx.drawImage(src, x + dx, y + dy);
}

// Falling rain. flash brightens it when lightning strikes; owl and portal are
// how bright those lights are.
export function drawRain(ctx, s, flash, owl, portal) {
  const t = s.t, m = ctx.getTransform(), size = m.a / s.camera.zoom, cam = s.camera;
  ctx.save(); ctx.setTransform(size, 0, 0, size, 0, 0); if (size === 1) ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1; fall(ctx, sheets[0], t, 940, cam.x * 0.5); if (flash > 0.1) fall(ctx, sheets[0], t, 940, cam.x * 0.5);
  fall(ctx, sheets[1], t, 1430, cam.x);
  for (let i = 0; i < 64; i++) {
    const c = t * 2250 / 900 + hash(i * 2.9), n = Math.floor(c), y = (c - n) * 900 - 170, l = 0.6 + 0.55 * hash(i * 4.3), x = hash(i * 7.7 + n * 3.1) * (W + 180) - 40 - y * SLANT;
    ctx.globalAlpha = 0.5 + 0.5 * hash(i * 6.1 + n); ctx.drawImage(drop, x, y, 32, 160 * l);
  }
  ctx.globalAlpha = 1;
  // Rain passing through the glow of the owl and of the door frame.
  ctx.globalCompositeOperation = 'lighter';
  for (const [l, a] of [[lit[0], owl], [lit[1], portal]]) {
    const x = Math.round(640 + (l.x - cam.x) * cam.zoom - l.w / 2), y = Math.round(360 + (l.y - cam.y) * cam.zoom - l.h / 2), f = Math.floor(t * 60 + 1e-6) % LOOP;
    if (y + l.h > 0 && a > 0.05) { ctx.globalAlpha = clamp(a * l.a); ctx.drawImage(l.c[f], x, y); }
  }
  ctx.restore();
}

// One painted splash, opening up and fading. Draw with any alpha.
function crown(ctx, id, x, y, p, size, a = 1) {
  const w = size * (0.6 + 0.7 * p), h = size * 0.75 * Math.sin(Math.PI * (0.22 + 0.7 * p));
  ctx.globalAlpha = a * Math.pow(1 - p, 0.7); ctx.drawImage(splash, (id % 5) * 32, 0, 32, 24, x - w / 2, y - h * 0.62, w, h);
}

// The street's own colours, left to right, so splashes look lit by the signs.
function neon(ctx, a) {
  const g = ctx.createLinearGradient(0, 0, W, 0);
  for (const [p, c] of [[0, '255,170,240'], [0.11, '255,150,235'], [0.18, '255,205,160'], [0.3, '205,215,255'], [0.38, '185,225,255'], [0.46, '255,165,240'], [0.56, '205,220,255'], [0.64, '150,245,255'], [0.72, '230,200,255'], [0.8, '150,245,255'], [1, '215,220,255']]) g.addColorStop(p, `rgba(${c},${a})`);
  return g;
}

export function drawSplashes(ctx, s) {
  const t = s.t, x0 = s.camera.x - 640 / s.camera.zoom - 10, x1 = s.camera.x + 640 / s.camera.zoom + 10, y0 = s.camera.y - 360 / s.camera.zoom;
  const now = (d, i) => { const c = t / d.per + d.ph, n = Math.floor(c); return [c - n, d.x + d.w * hash(i * 1.37 + n * 5.11)]; };
  drops.forEach((d, i) => { const [p, x] = now(d, i); if (p < 0.45 && x > x0 && x < x1 && d.y > y0) crown(ctx, i, x, d.y, p / 0.45, d.k ? 6.5 + (d.y - 606) * 0.11 : 6, 0.9); });
  ctx.globalAlpha = 1; ctx.lineCap = 'round';
  ctx.strokeStyle = neon(ctx, 0.42); ctx.lineWidth = 0.6; ctx.beginPath(); // and the rings they leave on the water
  drops.forEach((d, i) => {
    if (!d.k || i % 2) return;
    const [p, x] = now(d, i); if (p < 0.12 || x < x0 || x > x1) return;
    const q = (1 + p * 13) * (0.4 + (d.y - 600) / 100) * (1 - 0.15 * p); if (p > 0.8) return; ctx.moveTo(x + q, d.y + 0.5); ctx.ellipse(x, d.y + 0.5, q, q * 0.24, 0, 0, Math.PI * 2);
  });
  ctx.stroke();
}

// Drops falling from the lips of the awnings, and water pouring off the roof
// over the door.
const LIPS = [[572, 688, 194, 352], [1114, 1202, 193.5, 262], [1210, 1280, 195, 262], [560, 686, 272, 350], [1122, 1208, 273, 350], [806, 914, 387, 596], [914, 1024, 387, 596]];
const POURS = [[768, 416, 597], [1063, 416, 597]];
export function drawDrips(ctx, s) {
  const t = s.t;
  LIPS.forEach(([x0, x1, y0, y1], j) => {
    for (let i = 0; i < 7; i++) {
      const id = j * 20 + i, per = 0.75 + 0.6 * hash(id * 2.7), a = ((t / per + hash(id * 8.3)) % 1) * per, y = y0 + 620 * Math.max(0, a - 0.12) ** 2, l = 4 + 1240 * Math.max(0, a - 0.12) * 0.022; // hangs a moment, then falls
      if (y + l > y1) continue;
      ctx.globalAlpha = 0.85; ctx.drawImage(bead, lerp(x0, x1, (i + hash(id * 3.9)) / 7) - 1.3, y, 2.6, l);
    }
  });
  for (const [x, y0, y1] of POURS) { // a steady pour: bright beads racing down a thin thread
    const bend = (y) => x - 2 * ((y - y0) / (y1 - y0)) ** 2 + 0.6 * Math.sin(t * 5 + x + y * 0.03);
    ctx.globalAlpha = 0.55; for (let y = y0 - 14; y < y1 - 30; y += 22) ctx.drawImage(bead, bend(y) - 3, y, 6, 46);
    for (let i = 0; i < 9; i++) { const l = 26 + 30 * hash(i * 3.7), y = y0 + (i * 20 + hash(i + x) * 14 + t * 540) % (y1 - y0 - l); ctx.globalAlpha = 0.6 + 0.4 * hash(i * 6.3); ctx.drawImage(bead, bend(y) - 2, y, 4, l); }
    for (let i = 0; i < 7; i++) { const c = t * 5.5 + i / 7, n = Math.floor(c); crown(ctx, n + i, x - 2 + (hash(n * 3.1 + i) - 0.5) * 13, y1 + hash(n + i * 7) * 3, c - n, 10); }
    ctx.globalAlpha = 1;
  }
}

// The stream along the kerb, rushing left: a dark bed, then painted glints.
export function drawStream(ctx, t) {
  const g = ctx.createLinearGradient(0, KERB, 0, KERB + 19); g.addColorStop(0, 'rgba(5,4,16,0.85)'); g.addColorStop(0.65, 'rgba(5,4,16,0.7)'); g.addColorStop(1, 'rgba(5,4,16,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, KERB, W, 19);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(stream, 0, (Math.floor(t * 30 + 1e-6) % 36) * 44 + 1, 2048, 42, 0, KERB - 1, W, 19);
  ctx.globalCompositeOperation = 'source-over';
}

// Rain bouncing off somebody: pts is their top edge, from the ground point.
export function drawBounce(ctx, t, pts, x, y) {
  if (!pts || !pts.length) return;
  ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(222,243,255,0.85)'; ctx.beginPath();
  for (let i = 0; i < 40; i++) {
    const c = t * 5 + i / 40 + hash(i) * 3, n = Math.floor(c), p = c - n, [dx, dy] = pts[Math.floor(hash(n * 2.3 + (i >> 2) * 4.7) * pts.length)]; // in fours, from the same spot
    const vx = (hash(n + i * 1.9) - 0.5) * 34, vy = -20 - 34 * hash(n * 5 + i), a = p * 0.2, z = 1.1 * (1 - p * 0.6); ctx.rect(x + dx + vx * a, y + dy + vy * a + 420 * a * a, z, z);
  }
  ctx.fill();
}
