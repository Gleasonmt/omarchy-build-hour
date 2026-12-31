// ink.js: the hand. Wobbly contour lines, gouache washes, pre-rendered layers.
import { rng } from '../../engine/helpers.js';

export const P = {
  ink: '#1c1024', paper: '#ecdcbc', chalk: '#fbf3e2', ochre: '#cf9444', rust: '#b4502f',
  ox: '#8a2741', pink: '#ff5fa2', rose: '#f2a0a0', teal: '#2bb3ad', aqua: '#8fe3d6',
  plum: '#4b2466', night: '#2a1545', moss: '#7d8250', skin: '#eec29a',
};

export function layer(w, h, scale, fn) {
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const x = c.getContext('2d');
  x.scale(scale, scale);
  x.lineJoin = x.lineCap = 'round';
  fn(x);
  return c;
}

// Trace a polygon whose edges tremble. Longer edges get more kinks.
function trace(ctx, pts, r, amt, closed) {
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + (r() - 0.5) * amt, pts[0][1] + (r() - 0.5) * amt);
  for (let i = 1; i < n + (closed ? 1 : 0); i++) {
    const a = pts[i - 1], b = pts[i % n];
    const k = Math.min(9, 1 + Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32));
    for (let j = 1; j <= k; j++) {
      const p = j / k;
      ctx.lineTo(a[0] + (b[0] - a[0]) * p + (r() - 0.5) * amt, a[1] + (b[1] - a[1]) * p + (r() - 0.5) * amt);
    }
  }
}

// Fill that misses its own outline a little, then a nervous contour, twice.
export function shape(ctx, pts, fill, seed, { lw = 2, amt = 2.5, line = P.ink, twice = true, closed = true } = {}) {
  const r = rng(seed);
  if (fill) { trace(ctx, pts, r, amt, true); ctx.fillStyle = fill; ctx.fill(); }
  if (!lw) return;
  ctx.strokeStyle = line;
  ctx.lineWidth = lw;
  trace(ctx, pts, r, amt, closed); ctx.stroke();
  if (twice) { ctx.lineWidth = lw * 0.45; trace(ctx, pts, r, amt * 1.9, closed); ctx.stroke(); }
}
export const line = (ctx, pts, color, seed, lw = 2, amt = 2) =>
  shape(ctx, pts, null, seed, { lw, amt, line: color, twice: false, closed: false });

export const blob = (x, y, rx, ry, n = 14, a0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });

// Dry brush: translucent strokes over a rectangle (clip first for shapes).
export function wash(ctx, x, y, w, h, colors, n, seed, { len = 90, lw = 12, alpha = 0.16, angle = 0.1 } = {}) {
  const r = rng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * (0.4 + r());
    ctx.strokeStyle = colors[Math.floor(r() * colors.length)];
    ctx.lineWidth = lw * (0.2 + r());
    const px = x + r() * w, py = y + r() * h, a = angle + (r() - 0.5) * 0.7, l = len * (0.3 + r());
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 14, px + Math.cos(a) * l, py + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

export function clipTo(ctx, pts, fn) {
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  fn();
  ctx.restore();
}

// The sliced sun, in gouache.
export function sun(ctx, x, y, rad, seed) {
  const g = ctx.createLinearGradient(0, y - rad, 0, y + rad);
  g.addColorStop(0, '#ffd27a'); g.addColorStop(0.45, '#ff8a6b'); g.addColorStop(1, '#f0418f');
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - rad * 1.2, y - rad * 1.2, rad * 2.4, rad * 1.25);
  for (let i = 0; i < 7; i++) {
    const yy = y + rad * (0.12 + i * 0.13);
    ctx.rect(x - rad * 1.2, yy, rad * 2.4, rad * (0.1 - i * 0.011));
  }
  ctx.clip();
  shape(ctx, blob(x, y, rad, rad, 40), g, seed, { lw: 0 });
  clipTo(ctx, blob(x, y, rad, rad, 40), () =>
    wash(ctx, x - rad, y - rad, rad * 2, rad * 2, ['#ffe2a0', '#ff5fa2', '#e8703f'], 150, seed, { len: rad * 0.6, lw: rad * 0.05, alpha: 0.2 }));
  shape(ctx, blob(x, y, rad, rad, 40), null, seed + 1, { lw: 2.5, line: P.ox });
  ctx.restore();
}

// A gaunt palm: Schiele's autumn tree on holiday. Rooted at (x, y).
export function palm(ctx, x, y, h, seed) {
  const r = rng(seed), pts = [];
  let px = x;
  for (let i = 0; i <= 9; i++) { pts.push([px, y - (h * i) / 9]); px += (r() - 0.42) * h * 0.07; }
  const [tx, ty] = pts[9];
  for (let i = 0; i < 9; i++) line(ctx, [pts[i], pts[i + 1]], P.ink, seed + i, 9 - i * 0.6, 1);
  for (let i = 0; i < 9; i++) line(ctx, [pts[i], pts[i + 1]], P.rust, seed + i, 5 - i * 0.4, 1);
  for (let i = 1; i < 9; i++) line(ctx, [[pts[i][0] - 6, pts[i][1] + 3], [pts[i][0] + 5, pts[i][1] - 2]], P.ink, i, 1.4, 1);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI + (r() - 0.5) * 0.3, l = h * (0.26 + r() * 0.14);
    const q = (p) => [tx + Math.cos(a) * l * p, ty + Math.sin(a) * l * 0.65 * p + l * 0.75 * p * p];
    line(ctx, [0, 0.25, 0.5, 0.75, 1].map(q), P.ink, seed + i, 2.4, 1.5);
    for (let j = 2; j < 11; j++) {
      const [ax, ay] = q(j / 10), s = l * 0.2 * (1.1 - j / 12);
      line(ctx, [[ax, ay], [ax + (r() - 0.5) * 8, ay + s + r() * 5]], [P.teal, P.moss, P.pink, P.ink][Math.floor(r() * 4)], j, 2.6, 1);
    }
  }
}

// An eye. open 0..1, look -1..1.
export function eye(ctx, x, y, w, open, look, seed, iris = P.teal) {
  const h = w * 0.36 * open + 0.6, top = [], bot = [];
  for (let i = 0; i <= 10; i++) {
    const p = i / 10, k = Math.sin(Math.PI * p);
    top.push([x - w / 2 + w * p, y - h * k]);
    bot.unshift([x - w / 2 + w * p, y + h * 0.75 * k]);
  }
  const ring = [...top, ...bot];
  shape(ctx, ring, P.chalk, seed, { lw: 0, amt: 0.6 });
  if (open > 0.12) clipTo(ctx, ring, () => {
    const ix = x + look * w * 0.2;
    shape(ctx, blob(ix, y, w * 0.17, w * 0.17, 12), iris, seed, { lw: w * 0.022, amt: w * 0.015 });
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(ix, y, w * 0.075, 0, 7); ctx.fill();
    ctx.fillStyle = P.pink;
    ctx.fillRect(ix + w * 0.03, y - w * 0.09, w * 0.045, w * 0.045);
  });
  shape(ctx, ring, null, seed + 2, { lw: Math.max(1.2, w * 0.03), amt: w * 0.02 });
  for (let i = 1; i < 10; i++) {
    const [lx, ly] = top[i], a = -Math.PI / 2 + (i - 5) * 0.17;
    line(ctx, [[lx, ly], [lx + Math.cos(a) * w * 0.16, ly + Math.sin(a) * w * 0.16 * (0.3 + 0.7 * open)]], P.ink, seed + i, Math.max(1, w * 0.022), 0.8);
  }
}
