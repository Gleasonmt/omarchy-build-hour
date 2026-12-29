// cast.js: the skater. Her whole 15 seconds is one list of painted drawings,
// keyed from green-screen clips and packed into sheets (img/cast-N.webp).
// cast.json says when each drawing starts, where it sits in its sheet, and
// where its ground point, wheels and jacket owl are, in world pixels.
//
// This file finds the right drawing for a moment, lights it, and draws it with
// its reflection and wheel light. street.js and hall.js decide what light.

import { lerp, clamp, progress, rng } from '../../engine/helpers.js';

const PAD = 8, CW = 560, CH = 480, RH = 300, SWAY = 12;
let D, sheets, lit, litG, rims2, refl, reflG;
let dark;
// A soft shadow on the ground, w wide and h deep, centred on x, y.
export function shadow(ctx, x, y, w, h, a) { ctx.globalAlpha = a; ctx.drawImage(dark, x - w / 2, y - h / 2, w, h); }
export const glow = {}; // soft round lights: m(agenta), c(yan), w(hite)
export let rays; // a burst of light rays
let bloomHalf, bloomA, bloomB;
const finish = []; // vignette and film grain, a few versions to flip between

// solid: for pictures with nothing see-through, which are quicker to draw.
export function canvas(w, h, solid = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { alpha: !solid });
  g.imageSmoothingQuality = 'high';
  return [c, g];
}
// Browsers unpack a picture the first time it's drawn, which is a visible hitch
// for big ones. Copying it to a canvas while loading gets that over with.
export function unpack(img) {
  const [c, g] = canvas(img.naturalWidth, img.naturalHeight, /\.jpe?g$/.test(img.src));
  g.drawImage(img, 0, 0);
  return c;
}
// For big soft things (glows, mist): skips the smoothing you wouldn't see
// anyway. It's several times quicker on a computer without a graphics card.
export function soft(ctx, ...args) {
  const ready = args.length === 5 && sized.get(args[0]);
  if (ready) {
    const [, x, y, w, h] = args, m = ctx.getTransform(), q = ready.find((e) => e.w === w && e.h === h && Math.abs(e.z - m.a) < 1e-6);
    if (q) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(q.c, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f)); ctx.setTransform(m); return; }
  }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(...args); ctx.imageSmoothingEnabled = true;
}
// Quicker still: copies made while loading, at the exact size they'll be on
// screen at one camera zoom. soft() uses them whenever they fit.
const sized = new Map();
export function presize(img, zoom, ...sizes) {
  sized.set(img, sizes.map(([w, h]) => { const [c, g] = canvas(Math.round(w * zoom) - 1, Math.round(h * zoom) - 1); g.drawImage(img, 0, 0, c.width, c.height); return { w, h, z: zoom, c }; }));
}
export function hash(n) { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }
export function flicker(t, seed, rate = 18, chance = 0.08) {
  const h = hash(Math.floor(t * rate) + seed * 101.7);
  return h < chance ? 0.35 + h * 3 : 1;
}
// 0 to 1 to 0: up between a and b, down between c and d.
export const pulse = (t, a, b, c, d) => progress(t, a, b) * (1 - progress(t, c, d));

export function light(rgb, size = 256) {
  const [c, g] = canvas(size, size), m = size / 2;
  const r = g.createRadialGradient(m, m, 0, m, m, m);
  for (const [p, a] of [[0, 1], [0.15, 0.62], [0.35, 0.26], [0.6, 0.08], [1, 0]]) r.addColorStop(p, `rgba(${rgb},${a})`);
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  return c;
}

export async function setupCast({ loadImage, loadJSON }) {
  const info = await loadJSON('img/cast.json');
  D = info.d;
  sheets = await Promise.all(Array.from({ length: info.sheets }, (_, i) => loadImage(`img/cast-${i}.webp`).then(unpack)));
  [lit, litG] = canvas(CW, CH); litG.imageSmoothingQuality = 'low'; rims2 = [0, 1].map(() => ({ key: '', c: canvas(CW, CH) })); [refl, reflG] = canvas(CW + SWAY * 2, RH);
  glow.m = light('255,60,215'); glow.c = light('70,235,255'); glow.w = light('235,250,255');
  { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 0.95], [0.4, 0.7], [0.75, 0.2], [1, 0]]) q.addColorStop(p, `rgba(3,1,10,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); dark = c; }
  glow.s = light('225,245,255', 28); glow.t = light('255,60,215', 28); // and the tiny ones
  glow.M = light('255,60,215', 720); glow.C = light('70,235,255', 480); // for the very big ones

  let g;
  [rays, g] = canvas(768, 768);
  const r = rng(41);
  g.translate(384, 384); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const a = r() * Math.PI * 2, w = 0.008 + r() * r() * 0.07, len = 200 + r() * 184, al = 0.05 + r() * 0.15;
    const q = g.createRadialGradient(0, 0, 0, 0, 0, len);
    q.addColorStop(0, `rgba(190,250,255,${al})`); q.addColorStop(0.45, `rgba(120,235,255,${al * 0.5})`); q.addColorStop(1, 'rgba(90,200,255,0)');
    g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, a - w, a + w); g.fill();
  }

  [bloomHalf] = canvas(640, 360); [bloomA] = canvas(320, 180); [bloomB] = canvas(160, 90);
  const [vignette, vg] = canvas(1280, 720); g = vg;
  const v = g.createRadialGradient(660, 400, 240, 640, 360, 820);
  v.addColorStop(0, 'rgba(6,0,16,0)'); v.addColorStop(0.6, 'rgba(6,0,16,0.22)'); v.addColorStop(1, 'rgba(6,0,16,0.78)');
  g.fillStyle = v; g.fillRect(0, 0, 1280, 720);
  const [grain, gg] = canvas(1536, 976); g = gg;
  const id = g.createImageData(1536, 976), q = rng(5); // black and white specks, barely there
  for (let i = 0; i < id.data.length; i += 4) { const n = q() - 0.5; id.data[i] = id.data[i + 1] = id.data[i + 2] = n > 0 ? 255 : 0; id.data[i + 3] = Math.abs(n) * (n > 0 ? 18 : 34); }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 6; i++) { const [c, f] = canvas(1280, 720); f.drawImage(vignette, 0, 0); f.drawImage(grain, -Math.floor(hash(i) * 256), -Math.floor(hash(i + 9) * 256)); finish.push(c); }
}

function indexAt(t) {
  let a = 0, b = D.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (D[m].t <= t + 1e-6) a = m; else b = m - 1; }
  return a;
}
export const drawingAt = (t) => D[indexAt(t)];

// Where wheel q (0 left, 1 right) is at any moment, as a smooth curve through
// the drawings. Relative to her ground point.
export function wheelAt(t, q) {
  const i = indexAt(t), n = D.length - 1, P = (k) => D[clamp(k, 0, n)], t0 = P(i).t, t1 = P(i + 1).t, m = t1 > t0 ? clamp((t - t0) / (t1 - t0)) : 0;
  return [0, 1].map((k) => {
    const [a, b, d, e] = [P(i - 1).w[q][k], P(i).w[q][k], P(i + 1).w[q][k], P(i + 2).w[q][k]];
    return b + 0.5 * m * (d - a + m * (2 * a - 5 * b + 4 * d - e + m * (3 * (b - d) + e - a)));
  });
}

// Draws her. o: x, ground, lift (feet off the ground), size and feetY (when she
// is further away), fade, dark, tints [[x0,y0,x1,y1,'r,g,b',alpha]] as light
// falling across her from one side, rims [[dx,dy,colour,alpha]] as edge light,
// haze [sprite, alpha], mirror (reflection strength), shade (a long shadow
// towards us when the light is in front of her), behind() drawn between
// her reflection and her.
export function drawSkater(ctx, t, o) {
  const d = drawingAt(t), [s, sx, sy, SW, SH] = d.r, [bx, by, bw, bh] = d.b;
  const { x, ground, lift = 0, size = 1, feetY = ground, fade = 1, dark = 0, tints = [], rims = [], mirror = 0.6, shade = 0 } = o;
  const need = ctx.getTransform().a * size * bw / SW, z = need < 0.5 ? 0.62 : need < 0.66 ? 0.8 : 1, // light her at the size she's shown
    sw = Math.round(SW * z), sh = Math.round(SH * z), k = bw / sw, cw = sw + PAD * 2, ch = sh + PAD * 2, X = x + bx - PAD * k, Y = ground + by - lift - PAD * k, W = cw * k, H = ch * k;
  // Everything below only touches the part of each canvas she fills.

  const g = litG;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
  g.drawImage(sheets[s], sx, sy, SW, SH, PAD, PAD, sw, sh);
  g.globalCompositeOperation = 'source-atop';
  if (dark > 0) { g.fillStyle = `rgba(8,4,22,${dark})`; g.fillRect(0, 0, cw, ch); }
  for (const [x0, y0, x1, y1, col, a] of tints) {
    if (a < 0.035) continue;
    const q = g.createLinearGradient(PAD + x0 * sw, PAD + y0 * sh, PAD + x1 * sw, PAD + y1 * sh);
    q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, cw, ch);
  }

  ctx.save();
  if (size !== 1 || feetY !== ground) { ctx.translate(x, feetY); ctx.scale(size, size); ctx.translate(-x, -ground); }

  if (o.haze) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * o.haze[1]; ctx.drawImage(o.haze[0], x - 120, ground - 190, 240, 230); ctx.globalCompositeOperation = 'source-over'; }

  // Contact shadow, then her reflection (mirrored and rippled on its own canvas
  // first, so no seams show).
  const [fl, fr] = d.f, up = clamp(1 - lift / 60);
  shadow(ctx, x + (fl + fr) / 2, ground + 2, fr - fl + 46, 15, 0.5 * fade * up);
  for (const [wx, wy] of d.w) shadow(ctx, x + wx, ground + 0.5, 44, 7, 0.75 * fade * clamp(1 - (lift - wy - 8) / 26)); // darkest right under a skate that's down
  if (mirror > 0 || shade > 0) {
    const R = reflG, base = PAD - by / k; // her ground line, in canvas pixels
    const rw = (cw >> 1) + SWAY, len = RH * z / 2, rh = Math.min(Math.round(len), Math.ceil((base + 8) / 2)), RW = rw * 2 * k, RX = X - SWAY * k, kk = k * 2; // half size: it's rippled and soft anyway
    R.globalCompositeOperation = 'source-over'; R.clearRect(0, 0, rw, rh);
    for (let i = 0; i < rh; i += 2) {
      const q = i / len, j = i * 2 / z, sway = (Math.sin(t * 5.2 + j * 0.085) * (0.6 + q * 7) + Math.sin(t * 8.3 + j * 0.21) * q * 2.6) * z, yy = base + 8 - i * 2;
      if (yy > 0 && yy < ch - 4) R.drawImage(lit, 0, yy, cw, 4, (SWAY + sway) / 2, i, cw / 2, 2);
    }
    R.globalCompositeOperation = 'destination-out'; // fades away from her feet
    const f = R.createLinearGradient(0, 0, 0, len); for (let i = 0; i <= 10; i++) f.addColorStop(i / 10, `rgba(0,0,0,${1 - Math.pow(1 - i / 10, 1.25)})`);
    R.fillStyle = f; R.fillRect(0, 0, rw, rh);
    const ry = ground + 4 - 8 * k + lift * 0.8;
    ctx.globalAlpha = fade * mirror; ctx.drawImage(refl, 0, 0, rw, rh, RX, ry, RW, rh * kk);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * mirror * 0.65; ctx.drawImage(refl, 0, 0, rw, rh, RX, ry, RW, rh * kk);
    ctx.globalCompositeOperation = 'source-over';
    if (shade > 0) { // her shadow, thrown towards us by the light in front of her
      R.globalCompositeOperation = 'source-atop'; R.fillStyle = '#04020c'; R.fillRect(0, 0, rw, rh);
      ctx.globalAlpha = fade * shade; ctx.drawImage(refl, 0, 0, rw, rh, x + (RX - x) * 1.12, ry, RW * 1.12, rh * kk * 1.5);
    }
  }
  if (o.behind) { ctx.globalAlpha = 1; o.behind(d); ctx.globalCompositeOperation = 'source-over'; }

  // Her. The motion blur is already in the drawings.
  ctx.globalAlpha = fade; ctx.drawImage(lit, 0, 0, cw, ch, X, Y, W, H);
  ctx.globalCompositeOperation = 'lighter';
  if (o.lift2) { ctx.globalAlpha = fade * o.lift2; ctx.drawImage(lit, 0, 0, cw, ch, X, Y, W, H); } // a little brighter, for wide shots
  rims.forEach(([dx, dy, col, a], i) => {
    if (a < 0.01) return;
    const R = rims2[i], [c, q] = R.c, key = [d.t, dx, dy, col, z].join(), ex = Math.round(dx * z), ey = Math.round(dy * z); // the outline only changes when the drawing does
    if (R.key !== key) {
      R.key = key; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, cw, ch); q.drawImage(lit, 0, 0, cw, ch, 0, 0, cw, ch);
      q.globalCompositeOperation = 'destination-out'; q.drawImage(lit, 0, 0, cw, ch, ex, ey, cw, ch); q.drawImage(lit, 0, 0, cw, ch, Math.round(ex * 0.6), Math.round(ey * 0.6), cw, ch);
      q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.fillRect(0, 0, cw, ch);
    }
    ctx.globalAlpha = fade * a; ctx.drawImage(c, 0, 0, cw, ch, X, Y, W, H);
  });
  // Her wheels and the owl on her jacket really glow.
  for (const [wx, wy] of d.w) {
    ctx.globalAlpha = 0.8 * fade; ctx.drawImage(glow.m, x + wx - 27, ground + wy - lift - 20, 54, 40);
    ctx.globalAlpha = 0.3 * fade; ctx.drawImage(glow.w, x + wx - 13, ground + wy - lift - 8, 26, 16);
  }
  if (d.o) { const p = (o.owl ?? 0.4); ctx.globalAlpha = fade * p; const r = 38 + 26 * p; ctx.drawImage(glow.m, x + d.o[0] - r, ground + d.o[1] - lift - r, r * 2, r * 2); }
  ctx.restore();
}

// Where a wheel was, averaged over a moment so the trails flow.
function steady(t, q, w) {
  let x = 0, y = 0; for (const [d, k] of [[-w, 0.25], [0, 0.5], [w, 0.25]]) { const p = wheelAt(t + d, q); x += p[0] * k; y += p[1] * k; }
  return [x, y];
}

// Trails of light behind her wheels. pos(t) is her ground point, lift(t) her
// height off it, from is the moment her path starts.
export function wheelTrails(ctx, t, pos, ground, lift, from, fade = 1, span = 0.46) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt';
  const now = drawingAt(t);
  const at = (tt, q) => { const past = t - tt, [a, b] = past < 1e-6 ? now.w[q] : steady(tt, q, Math.min(0.034, past)); return [pos(tt) + a, ground + 2 + b - lift(tt)]; };
  for (const q of [0, 1]) {
    const steps = 16, [wx, wy] = at(t, q);
    let p1 = [wx, wy], m1 = p1; // each piece bends from one halfway point to the next
    for (let i = 0; i < steps; i++) {
      const t0 = t - (i + 1) / steps * span; if (t0 < from) break;
      const p0 = at(t0, q), len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), f = 1 - i / steps;
      if (len > 46) break;
      const m0 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      for (const [lw, al] of [[9, 0.07], [3.4, 0.3], [1.3, 0.75]]) {
        if (al * f * f < 0.015) continue; // too faint to see
        ctx.globalAlpha = fade * al * f * f * clamp(len / 1.6);
        ctx.strokeStyle = lw < 2 ? '#ffc4f3' : '#ff45d4'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...m1); ctx.quadraticCurveTo(...p1, ...m0); ctx.stroke();
      }
      p1 = p0; m1 = m0;
    }
    const up = clamp((ground - 2 - wy) / 46); // a pool of wheel light on the ground
    ctx.globalAlpha = fade * 0.95 * (1 - up * 0.75); ctx.drawImage(glow.m, wx - 50, ground - 8, 100, 26);
    ctx.globalAlpha = fade * 0.4 * (1 - up * 0.6); ctx.drawImage(glow.m, wx - 34, ground - 24, 68, 130);
  }
  ctx.restore();
}

// The neon owl beating its wings. The picture is cut into slices that are
// slanted to meet each other, so the wings bend smoothly. lift(k) is how far a
// wing has moved at k, from 0 (the body) to 0.84 (the tip).
const N = 5, body = 0.16, spans = new Map();
// Call once while loading: finds the rows of each slice that have anything in
// them (the picture is light on black), so no time goes on drawing nothing.
export function measureWings(img) {
  const { width: w, height: h } = img, px = img.getContext('2d').getImageData(0, 0, w, h).data;
  const span = (x0, x1) => { let a = h, b = 0; for (let y = 0; y < h; y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x1); x++) if (Math.max(px[(y * w + x) * 4], px[(y * w + x) * 4 + 1], px[(y * w + x) * 4 + 2]) > 9) { a = Math.min(a, y); b = y + 1; break; } return a < b ? [a, b - a] : [0, 1]; };
  const R = []; for (let i = 0; i < N; i++) { const u0 = (body + i / N * (1 - body)) / 2, u1 = u0 + (1 - body) / N / 2; R.push({ 1: span(w * (0.5 + u0), w * (0.5 + u1)), '-1': span(w * (0.5 - u1), w * (0.5 - u0)) }); }
  spans.set(img, R);
}
export function flap(ctx, img, cx, cy, W, lift) {
  const H = W * img.height / img.width, pw = img.width, ph = img.height, Y = cy - H / 2, z = W / pw, R = spans.get(img);
  ctx.drawImage(img, pw * (0.5 - body / 2), 0, pw * body, ph, cx - W * body / 2, Y, W * body, H);
  for (let i = 0; i < N; i++) {
    const a = i / N * (1 - body), b = (i + 1) / N * (1 - body), la = lift(a), lb = lift(b), w = (b - a) / 2 * W, u = (body + a) / 2, sw = (b - a) / 2 * pw;
    for (const side of [1, -1]) {
      ctx.save(); const x = side > 0 ? cx + u * W : cx - u * W - w;
      ctx.transform(1, side * (lb - la) / w, 0, 1, x, Y + (side > 0 ? la : lb));
      const [y, h] = R[i][side]; ctx.drawImage(img, side > 0 ? pw * (0.5 + u) : pw * (0.5 - u) - sw, y, sw, h, 0, y * z, w, h * z); ctx.restore();
    }
  }
}

// A ring of light racing out across the floor.
export function ring(ctx, x, y, p, reach, col = '#9ff4ff', a = 0.8) {
  if (p <= 0 || p >= 1) return;
  const q = 1 - Math.pow(1 - p, 2.4), r = 16 + reach * q;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col;
  for (const [lw, al, k] of [[12, 0.1, 1], [3.5, 0.35, 1], [1.2, 0.9, 1], [1, 0.3, 0.78]]) { ctx.globalAlpha = a * al * (1 - p) * (1 - p); ctx.lineWidth = lw * (1 - p * 0.5); ctx.beginPath(); ctx.ellipse(x, y, r * k, r * k * 0.15, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

// Screen-space finish for both sets: bloom from the frame itself, vignette, film grain.
export function lens(ctx, t, k = 1) {
  if (k <= 0) return;
  const src = ctx.canvas, h = bloomHalf.getContext('2d'), a = bloomA.getContext('2d'), b = bloomB.getContext('2d');
  h.imageSmoothingQuality = a.imageSmoothingQuality = b.imageSmoothingQuality = 'low'; // halving in steps is as smooth, and quick
  h.globalCompositeOperation = 'copy'; h.drawImage(src, 0, 0, 640, 360);
  a.globalCompositeOperation = 'copy'; a.drawImage(bloomHalf, 0, 0, 320, 180);
  a.globalCompositeOperation = 'multiply'; a.drawImage(a.canvas, 0, 0); a.drawImage(a.canvas, 0, 0); // keep only the bright parts
  b.globalCompositeOperation = 'copy'; b.drawImage(bloomA, 0, 0, 160, 90);
  a.globalCompositeOperation = 'lighter'; a.globalAlpha = 0.9; a.drawImage(bloomB, -4, -2, 328, 184); a.globalAlpha = 1; // a wide glow and a tight one
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.24 * k;
  h.drawImage(bloomA, 0, 0, 640, 360); soft(ctx, bloomHalf, 0, 0, 1280, 720);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
  soft(ctx, finish[Math.floor(t * 24) * 5 % 6 ^ (Math.floor(t * 4) & 1)], 0, 0, 1280, 720);
  ctx.globalAlpha = 1;
}
