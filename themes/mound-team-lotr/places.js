// places.js: everything that stands still, painted once in setup().
import { rng, lerp } from '../../engine/helpers.js';
import { shape, oval, poly, line, INK, MOON } from './cast.js';
export function layer(draw, w = 1280, h = 720, k = 2) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const x = c.getContext('2d'); x.scale(k, k); draw(x); return c;
}
export const glow = (rgb) => layer((c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.3, `rgba(${rgb},0.42)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}, 128, 128, 1);
const vgrad = (c, y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
function range(c, seed, base, peak, step, top, bottom, snow) {
  const r = rng(seed), p = [];
  for (let x = -40; x <= 1340; x += step) p.push([x, base - (p.length % 2 ? peak * (0.55 + r() * 0.45) : peak * r() * 0.35)]);
  c.beginPath(); c.moveTo(-40, 720); for (const q of p) c.lineTo(q[0], q[1]); c.lineTo(1340, 720); c.closePath(); c.fillStyle = vgrad(c, base - peak, base + 60, top, bottom); c.fill();
  for (let i = 1; i < p.length - 1; i += 2) {
    const [x, y] = p[i], [nx, ny] = p[i + 1], [bx, by] = p[i - 1];
    c.fillStyle = 'rgba(8,14,34,0.28)'; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.lineTo(lerp(x, nx, 0.3), ny + 30); c.lineTo(x - 6, y + (ny - y) * 0.55); c.closePath(); c.fill();
    if (!snow) continue;
    c.fillStyle = snow; c.beginPath(); c.moveTo(x, y);
    const L = 0.42; c.lineTo(lerp(x, nx, L), lerp(y, ny, L)); c.lineTo(x + step * 0.12, y + (ny - y) * 0.26); c.lineTo(x + 2, y + (ny - y) * 0.5); c.lineTo(x - step * 0.13, y + (by - y) * 0.28); c.lineTo(lerp(x, bx, L), lerp(y, by, L)); c.closePath(); c.fill();
  }
}
export const MOONAT = [330, 170];
export function night(c) {
  c.fillStyle = vgrad(c, 0, 600, '#081029', '#173a63', '#5d8fa8'); c.fillRect(0, 0, 1280, 720);
  const r = rng(3); for (let i = 0; i < 170; i++) { c.globalAlpha = 0.25 + r() * 0.7; c.fillStyle = '#eaf4ff'; const z = r() < 0.12 ? 2.6 : 1.4; c.fillRect(r() * 1280, r() * 380, z, z); } c.globalAlpha = 1;
  const [mx, my] = MOONAT, g = c.createRadialGradient(mx, my, 50, mx, my, 330); g.addColorStop(0, 'rgba(210,232,255,0.6)'); g.addColorStop(0.3, 'rgba(150,195,235,0.2)'); g.addColorStop(1, 'rgba(120,170,220,0)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 600);
  shape(c, '#eef5ff', oval(mx, my, 66), 0); c.fillStyle = 'rgba(150,178,208,0.45)'; for (const [x, y, q] of [[-22, -18, 15], [16, 6, 19], [-14, 26, 10], [28, -28, 8], [-38, 8, 7]]) { c.beginPath(); c.arc(mx + x, my + y, q, 0, 7); c.fill(); }
  range(c, 11, 480, 270, 105, '#5f86a8', '#7fa9bb', '#dcecf8'); range(c, 25, 540, 190, 84, '#32587c', '#5d8ba3', 'rgba(200,222,240,0.75)');
  range(c, 8, 590, 110, 58, '#17324f', '#34607a');
  for (let i = 0; i < 70; i++) { const x = r() * 700, h = 26 + r() * 44; c.fillStyle = '#0f2439'; c.beginPath(); c.moveTo(x, 598 - h); c.lineTo(x + h * 0.24, 604); c.lineTo(x - h * 0.24, 604); c.fill(); }
  // The lake shore path.
  c.fillStyle = vgrad(c, 600, 720, '#33485a', '#13202f'); c.fillRect(0, 600, 1280, 120); c.fillStyle = 'rgba(190,220,240,0.55)'; c.fillRect(0, 600, 1280, 2);
  for (let i = 0; i < 120; i++) { const x = r() * 1280, y = 606 + r() * 30; shape(c, ['#4a6072', '#2a3c4d', '#5c7384'][i % 3], oval(x, y, 4 + r() * 10, 2 + r() * 3), 0); }
}
// The silver lines on the doors: arch, pillars, two trees, crown, stars, hammer and anvil. 0..110 x 0..180.
export function ithildin(c, col = '#d6f3ff') {
  c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.5; c.lineCap = 'round';
  const s = (f) => { c.beginPath(); f(); c.stroke(); };
  const star = (x, y, r) => { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? r * 0.36 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  for (const m of [0, 1]) {
    c.save(); if (m) { c.translate(110, 0); c.scale(-1, 1); }
    s(() => { c.moveTo(5, 176); c.lineTo(5, 44); c.moveTo(12, 176); c.lineTo(12, 44); c.moveTo(2, 176); c.lineTo(15, 176); c.moveTo(2, 44); c.lineTo(15, 44); });
    s(() => { c.moveTo(5, 40); c.quadraticCurveTo(14, 8, 54, 4); c.moveTo(12, 40); c.quadraticCurveTo(20, 16, 54, 12); });
    for (let i = 0; i < 8; i++) { const a = i / 8, x = lerp(9, 50, a * a * 0.5 + a * 0.5), y = 38 - Math.sin(a * 1.57) * 30; s(() => { c.arc(x, y, 2, i, i + 4); c.lineTo(x + 2, y - 4); }); }
    s(() => { c.moveTo(29, 176); c.bezierCurveTo(24, 140, 36, 120, 29, 74); c.moveTo(34, 176); c.bezierCurveTo(30, 140, 41, 120, 33, 74); });
    for (const [x, y, d] of [[30, 118, -1], [35, 106, 1], [30, 94, -1], [34, 86, 1], [31, 76, -1], [33, 74, 1]]) { s(() => { c.moveTo(x, y); c.quadraticCurveTo(x + d * 10, y - 4, x + d * 11, y - 15); c.arc(x + d * 7.5, y - 15, 3.5, d > 0 ? 0 : Math.PI, d > 0 ? 4 : Math.PI - 4, d < 0); }); c.beginPath(); c.arc(x + d * 14, y - 8, 1.6, 0, 7); c.fill(); }
    c.restore();
  }
  star(55, 92, 11); for (let i = 0; i < 7; i++) star(28 + i * 9, 40 - Math.sin((i / 6) * Math.PI) * 13, 3.6);
  s(() => { c.moveTo(43, 64); c.lineTo(43, 52); c.lineTo(49, 58); c.lineTo(55, 49); c.lineTo(61, 58); c.lineTo(67, 52); c.lineTo(67, 64); c.closePath(); });
  s(() => { c.moveTo(44, 142); c.lineTo(66, 142); c.quadraticCurveTo(64, 148, 59, 149); c.lineTo(60, 158); c.lineTo(50, 158); c.lineTo(51, 149); c.quadraticCurveTo(46, 148, 44, 142); c.moveTo(55, 138); c.lineTo(55, 120); c.rect(48, 114, 14, 7); });
}
export function slab(c, w, h) {
  c.fillStyle = vgrad(c, 0, h, '#5a6b7a', '#35434f'); c.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? 'rgba(15,22,32,0.15)' : 'rgba(170,195,215,0.09)'; c.fillRect(r() * w, r() * h, 4 + r() * 20, 1 + r() * 3); }
  c.strokeStyle = 'rgba(8,12,20,0.8)'; c.lineWidth = 1.5; c.strokeRect(0.7, 0.7, w - 1.4, h - 1.4); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
}
export function cliff(c) {
  const edge = [[1300, -20], [650, -20], [672, 60], [628, 120], [640, 200], [592, 270], [604, 350], [566, 430], [574, 520], [532, 604], [1300, 604]];
  c.save(); c.beginPath(); poly(...edge)(c); c.fillStyle = vgrad(c, 0, 600, '#1b2b41', '#33485c', '#3d5264'); c.fill(); c.clip();
  const r = rng(17); // broken rock: lit from the left, dark on the right
  for (let i = 0; i < 230; i++) {
    const x = 520 + r() * 780, y = r() * 610, w = 14 + r() * 46, h = 24 + r() * 80;
    c.fillStyle = `rgba(150,185,212,${0.03 + r() * 0.09})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.5, y - h * 0.2); c.lineTo(x + w * 0.4, y + h); c.lineTo(x - w * 0.2, y + h * 0.7); c.fill();
    c.fillStyle = `rgba(6,12,24,${0.1 + r() * 0.16})`; c.beginPath(); c.moveTo(x + w * 0.5, y - h * 0.2); c.lineTo(x + w, y + h * 0.2); c.lineTo(x + w * 0.8, y + h * 0.9); c.lineTo(x + w * 0.4, y + h); c.fill();
  }
  c.restore(); line(c, 'rgba(190,220,242,0.75)', 3, ...edge.slice(1, 10));
  // Smooth dressed stone round the doors.
  shape(c, vgrad(c, 330, 600, '#46596b', '#3a4c5d'), (q) => { q.moveTo(818, 602); q.lineTo(818, 432); q.quadraticCurveTo(826, 350, 915, 338); q.quadraticCurveTo(1004, 350, 1012, 432); q.lineTo(1012, 602); q.closePath(); }, 2);
  c.fillStyle = '#05080f'; c.fillRect(860, 420, 110, 180);
  for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(80,120,150,${0.34 - i * 0.05})`; c.fillRect(866 + i * 6, 592 - i * 11, 98 - i * 12, 4); } // stairs going up into the dark
  // Holly trees standing guard.
  for (const [x, m] of [[778, 1], [1056, -1]]) {
    shape(c, vgrad(c, 300, 600, '#1a2230', '#2b3038'), (q) => { q.moveTo(x - 25, 602); q.quadraticCurveTo(x - 9, 560, x - 13, 470); q.quadraticCurveTo(x - 12, 400, x - 30 - 4 * m, 320); q.lineTo(x + 30 - 4 * m, 316); q.quadraticCurveTo(x + 14, 420, x + 12, 480); q.quadraticCurveTo(x + 10, 560, x + 30, 602); q.closePath(); }, 1.5);
    for (let i = 0; i < 4; i++) line(c, 'rgba(120,150,175,0.35)', 1.5, [x - 7 + i * 4, 580], [x - 6 + i * 3, 480 - i * 12]);
    for (let i = 0; i < 210; i++) { const a = r() * 6.28, d = Math.sqrt(r()), px = x - 4 * m + Math.cos(a) * d * 86, py = 292 + Math.sin(a) * d * 70, up = (292 - py + (x - px) * 0.6) / 110; shape(c, up > 0.35 ? '#5d8c86' : up > -0.1 ? '#2f5a57' : '#16302f', oval(px, py, 11, 6, r() * 3), 0); }
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = Math.sqrt(r()); shape(c, '#c23b3b', oval(x + Math.cos(a) * d * 74, 292 + Math.sin(a) * d * 58, 2.6), 0); }
  }
}
export function archLines(c) { // moon-letters over the doors, drawn in world coordinates
  c.strokeStyle = '#d6f3ff'; c.lineWidth = 1.8; c.lineCap = 'round';
  for (const k of [0, 16]) { c.beginPath(); c.moveTo(828 + k, 598); c.lineTo(828 + k, 434); c.quadraticCurveTo(836 + k * 0.9, 360 + k, 915, 348 + k); c.quadraticCurveTo(994 - k * 0.9, 360 + k, 1002 - k, 434); c.lineTo(1002 - k, 598); c.stroke(); }
  const r = rng(6); for (let i = 0; i < 25; i++) { const a = Math.PI * (1.06 + i * 0.88 / 24), x = 915 + Math.cos(a) * 79, y = 432 + Math.sin(a) * 77; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.beginPath(); c.arc(0, 0, 2.6, r() * 3, 3 + r() * 3); c.lineTo(2.5, r() < 0.5 ? -6 : 6); c.stroke(); c.restore(); }
}
export function hall(c) { // the great hall under the mountain
  c.fillStyle = vgrad(c, 0, 470, '#0a1220', '#1c3148', '#345064'); c.fillRect(0, 0, 1280, 470);
  // Rows of pillars marching away into the dark.
  for (const [n, w, top, a] of [[13, 24, '#2b465e', 0.55], [8, 44, '#213a51', 0.85]]) for (let i = 0; i <= n; i++) {
    const x = (i + 0.5) * 1280 / n; c.globalAlpha = a; c.fillStyle = vgrad(c, 0, 470, '#101d2f', top); c.beginPath(); c.moveTo(x - w * 1.9, 0); c.quadraticCurveTo(x - w * 0.55, 40, x - w * 0.5, 130); c.lineTo(x - w * 0.5, 440); c.lineTo(x - w * 0.8, 470); c.lineTo(x + w * 0.8, 470); c.lineTo(x + w * 0.5, 440); c.lineTo(x + w * 0.5, 130); c.quadraticCurveTo(x + w * 0.55, 40, x + w * 1.9, 0); c.fill();
    c.fillStyle = 'rgba(160,200,226,0.16)'; c.fillRect(x - w * 0.5, 130, w * 0.16, 310);
  } c.globalAlpha = 1;
  // Floor of worn flagstones.
  c.fillStyle = vgrad(c, 470, 720, '#2c4153', '#121c2a'); c.fillRect(0, 470, 1280, 250); c.strokeStyle = 'rgba(8,14,24,0.6)'; c.lineWidth = 2; c.beginPath(); for (let i = -13; i <= 13; i++) { c.moveTo(640 + i * 62, 470); c.lineTo(640 + i * 150, 720); } for (const y of [488, 514, 552, 604, 668]) { c.moveTo(0, y); c.lineTo(1280, y); } c.stroke();
  c.fillStyle = 'rgba(170,205,228,0.25)'; c.fillRect(0, 470, 1280, 2);
  // Great pillars, angular dwarf-work.
  for (const x of [286, 994]) {
    shape(c, (() => { const g = c.createLinearGradient(x - 32, 0, x + 32, 0); g.addColorStop(0, '#6e8ba0'); g.addColorStop(0.35, '#4a6478'); g.addColorStop(1, '#1d2e40'); return g; })(), poly([x - 62, -4], [x - 30, 52], [x - 30, 430], [x - 46, 474], [x + 46, 474], [x + 30, 430], [x + 30, 52], [x + 62, -4]), 2);
    for (const y of [84, 236, 388]) { line(c, 'rgba(8,14,24,0.7)', 3, [x - 28, y], [x, y - 22], [x + 28, y]); line(c, 'rgba(8,14,24,0.7)', 3, [x - 28, y + 12], [x, y + 34], [x + 28, y + 12]); shape(c, '#23374a', poly([x, y - 9], [x + 13, y + 6], [x, y + 21], [x - 13, y + 6]), 1.6); }
  }
  // The stone the screen is set in.
  shape(c, vgrad(c, 40, 370, '#566f82', '#2d4154'), poly([372, 58], [392, 38], [888, 38], [908, 58], [908, 352], [888, 372], [392, 372], [372, 352]), 2.5);
  shape(c, '#17222f', (q) => q.rect(394, 64, 492, 282), 2); c.strokeStyle = '#8fa9bb'; c.lineWidth = 2; const r = rng(21);
  const rune = (x, y) => { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y + 6); for (let k = 0; k < 2; k++) { const d = r() < 0.5 ? -4 : 4, q = -6 + r() * 8; c.moveTo(x, y + q); c.lineTo(x + d, y + q + 4); } c.stroke(); };
  for (let x = 404; x < 884; x += 17) { rune(x, 51); rune(x, 359); }
  // The door's surround.
  shape(c, vgrad(c, 330, 620, '#566f82', '#2d4154'), poly([38, 622], [38, 372], [70, 340], [160, 340], [192, 372], [192, 622]), 2.5); c.fillStyle = '#05080f'; c.fillRect(60, 380, 110, 240); shape(c, '#d6e6f0', poly([115, 348], [121, 360], [115, 372], [109, 360]), 1);
}
export function table(c) { shape(c, '#3d2c22', (q) => { q.rect(10, 12, 12, 58); q.rect(118, 12, 12, 58); }); shape(c, '#6d4e37', (q) => q.roundRect(1, 1, 138, 14, 3)); for (const y of [5, 9]) line(c, 'rgba(30,18,12,0.5)', 1, [6, y], [134, y]); }
export function vignette(c) { const g = c.createRadialGradient(640, 350, 320, 640, 350, 800); g.addColorStop(0, 'rgba(2,5,14,0)'); g.addColorStop(1, 'rgba(2,5,14,0.72)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); }
