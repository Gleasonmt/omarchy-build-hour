// pix.js: crisp pixel-art primitives. Everything is drawn on a 512x288 grid
// (one art pixel = 2.5 world units), so the fixed positions land on whole pixels.
export const PX = 2.5, W = 512, H = 288;
let g = null;
export const R = Math.round;
export function canvas(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
// Point the primitives at a canvas while fn runs.
export function on(c, fn, clear = true) {
  const old = g;
  g = c.getContext('2d');
  if (clear) g.clearRect(0, 0, c.width, c.height);
  g.save();
  fn(g);
  g.restore();
  g = old;
  return c;
}
export function blit(ctx, c, x = 0, y = 0, k = PX) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x, y, c.width * k, c.height * k);
}
export function rect(x, y, w, h, c) {
  g.fillStyle = c;
  const a = R(x), b = R(y);
  g.fillRect(a, b, Math.max(1, R(x + w) - a), Math.max(1, R(y + h) - b));
}
export function disc(cx, cy, rx, ry, c) {
  g.fillStyle = c;
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const u = (y - cy) / (ry + 0.01), half = rx * Math.sqrt(Math.max(0, 1 - u * u));
    const a = R(cx - half), b = R(cx + half);
    g.fillRect(a, y, Math.max(1, b - a), 1);
  }
}
export function ring(cx, cy, rx, ry, th, c) {
  g.fillStyle = c;
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const u = (y - cy) / (ry + 0.01), o = rx * Math.sqrt(Math.max(0, 1 - u * u));
    const v = (y - cy) / Math.max(0.5, ry - th);
    const i = Math.abs(v) < 1 ? (rx - th) * Math.sqrt(1 - v * v) : 0;
    const a = R(cx - o), b = R(cx + o);
    if (i <= 0) g.fillRect(a, y, Math.max(1, b - a), 1);
    else {
      const p = R(cx - i), q = R(cx + i);
      g.fillRect(a, y, Math.max(1, p - a), 1);
      g.fillRect(q, y, Math.max(1, b - q), 1);
    }
  }
}
export function poly(pts, c) {
  g.fillStyle = c;
  let lo = 1e9, hi = -1e9;
  for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let y = Math.floor(lo); y < Math.ceil(hi); y++) {
    const m = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + ((m - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = R(xs[i]);
      g.fillRect(a, y, Math.max(1, R(xs[i + 1]) - a), 1);
    }
  }
}
export function line(x0, y0, x1, y1, w, c) {
  g.fillStyle = c;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const s = Math.max(1, R(w));
  for (let i = 0; i <= n; i++) {
    g.fillRect(R(x0 + ((x1 - x0) * i) / n - s / 2), R(y0 + ((y1 - y0) * i) / n - s / 2), s, s);
  }
}
// A sky of flat colour bands with dithered joins.
export function sky(x, y, w, h, cols) {
  const bh = h / cols.length;
  cols.forEach((c, i) => {
    rect(x, y + i * bh, w, bh + 1, c);
    if (!i) return;
    const top = R(y + i * bh);
    for (let r = 1; r <= 5; r++) {
      const step = r < 3 ? 2 : 4;
      for (let q = (r % 2) * (step / 2); q < w; q += step) rect(x + q, top - r, 1, 1, c);
    }
  });
}
const F = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', N: '65555', O: '25552', P: '65644', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', X: '55255', Y: '55222', Z: '71247' };
// M and W need five columns to be readable.
const WIDE = { M: [17, 27, 21, 17, 17], W: [17, 17, 21, 27, 17] };
export function text(str, x, y, k, c) {
  g.fillStyle = c;
  for (const ch of str) {
    const wide = WIDE[ch];
    if (wide) {
      for (let r = 0; r < 5; r++) for (let b = 0; b < 5; b++) if (wide[r] & (16 >> b)) g.fillRect(R(x) + b * k, R(y) + r * k, k, k);
      x += 6 * k;
      continue;
    }
    const f = F[ch];
    if (f) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (+f[r] & (4 >> b)) g.fillRect(R(x) + b * k, R(y) + r * k, k, k);
    x += 4 * k;
  }
}
export const textW = (s, k) => ([...s].reduce((n, ch) => n + (WIDE[ch] ? 6 : 4), 0) - 1) * k;
