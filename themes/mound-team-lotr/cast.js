// cast.js: Gollum, the Ring, and the class.
import { lerp, clamp, easeInOut, gait, joint } from '../../engine/helpers.js';
export const INK = '#141a26', PALE = '#c9cbab', DIM = '#7c8674', MOON = '#cfe6ff', FIRE = '#ff8a2a';
const TAU = Math.PI * 2;
export function shape(ctx, fill, draw, lw = 1.6, edge = INK) {
  ctx.beginPath(); draw(ctx); ctx.fillStyle = fill; ctx.fill();
  if (lw) { ctx.strokeStyle = edge; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
export const oval = (x, y, rx, ry = rx, a = 0) => (c) => c.ellipse(x, y, rx, ry, a, 0, TAU);
export const poly = (...p) => (c) => { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
export function line(ctx, color, w, ...p) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
}
function limb(ctx, a, j, b, w, color) { // bony: thin, with a knob at the joint
  line(ctx, INK, w + 3, [a.x, a.y], [j.x, j.y], [b.x, b.y]);
  shape(ctx, color, oval(j.x, j.y, w * 0.68), 1.5);
  line(ctx, color, w, [a.x, a.y], [j.x, j.y]); line(ctx, color, w * 0.8, [j.x, j.y], [b.x, b.y]);
}
export function eyes(ctx, x, y, gap, r, open = 1) {
  for (const m of [-1, 1]) {
    ctx.save(); ctx.translate(x + m * gap, y); ctx.scale(1, Math.max(0.05, open));
    ctx.globalAlpha *= 0.3; shape(ctx, '#9fe8ff', oval(0, 0, r * 2), 0); ctx.globalAlpha /= 0.3;
    shape(ctx, '#e4fbff', oval(0, 0, r), 0); shape(ctx, '#0d2230', oval(0, 0, r * 0.38), 0); ctx.restore();
  }
}
// The Ring. spin rolls the glint and the letters; face -1..1 turns it like a coin.
export function theRing(ctx, x, y, r, spin, heat = 0, face = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.sign(face || 1) * Math.max(0.16, Math.abs(face)), 1); ctx.rotate(spin);
  ctx.lineWidth = r * 0.52 + 2.4; ctx.strokeStyle = '#4a2708'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = r * 0.52; ctx.strokeStyle = '#f2b632'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = r * 0.2; ctx.strokeStyle = '#fff3b8'; ctx.beginPath(); ctx.arc(0, 0, r * 1.05, -0.6, 0.5); ctx.stroke();
  ctx.strokeStyle = '#a8650f'; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 2.2, 3.6); ctx.stroke();
  if (heat > 0) {
    ctx.globalAlpha *= heat; ctx.strokeStyle = '#ff3d0a'; ctx.lineWidth = r * 0.16; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.lineTo(Math.cos(a + 0.22) * r * 1.16, Math.sin(a + 0.22) * r * 1.16); } ctx.stroke();
  }
  ctx.restore();
}
const STRIDE = 172;
// Gollum side-on. o: { t, d: distance in his own units, go: 0 resting .. 1 galloping, rear: 0 all fours .. 1 up on his haunches }
export function gollum(ctx, { t, d = 0, go = 0, rear = 0, reach = 0, look = 0, talk = 0 }) {
  const cyc = (d / STRIDE) * TAU, bob = Math.sin(cyc + 0.6) * 7 * go;
  const hip = { x: -30, y: -40 - bob - go * 4 + rear * 12 };
  const ang = lerp(-0.1 + Math.sin(cyc - 0.9) * 0.2 * go, -1.02, rear);
  const sh = { x: hip.x + Math.cos(ang) * 58, y: hip.y + Math.sin(ang) * 58 };
  // A bounding gallop: hind feet almost together, then the hands.
  const foot = (off, home) => { const f = gait(d + off, STRIDE, { lift: 0.17, duty: 0.3 })[0]; return { x: home + f.x * go * 1.25, y: f.y * go - 4 }; };
  const hF = foot(24, -18), hN = foot(0, -24), up = Math.max(rear, reach);
  const paw = (off, home, i) => { const f = foot(off, home); return { x: lerp(f.x, sh.x + 30 + reach * 12, up), y: lerp(f.y, sh.y + 14 + i * 9 - reach * 16 + Math.sin(t * 9 + i * 2) * 3, up) }; };
  const aF = paw(112, 42, 1), aN = paw(90, 34, 0);
  const leg = (f, c) => { limb(ctx, hip, joint(hip.x, hip.y, f.x, f.y, 33, 32), f, 7.5, c); shape(ctx, c, (q) => { q.moveTo(f.x - 7, f.y - 3); q.quadraticCurveTo(f.x + 8, f.y - 6, f.x + 21, f.y + 1); q.lineTo(f.x + 21, f.y + 4); q.lineTo(f.x - 7, f.y + 4); q.closePath(); }, 1.5); };
  const arm = (h, c) => { const s = { x: sh.x - 2, y: sh.y + 3 }; limb(ctx, s, joint(s.x, s.y, h.x, h.y, 30, 30, -1), h, 6, c); for (const a of [-0.35, 0.05, 0.45]) { line(ctx, INK, 4.4, [h.x, h.y], [h.x + Math.cos(a) * 12, h.y + Math.sin(a) * 10 * (up > 0.5 ? 1 : 0.4)]); line(ctx, c, 2.4, [h.x, h.y], [h.x + Math.cos(a) * 12, h.y + Math.sin(a) * 10 * (up > 0.5 ? 1 : 0.4)]); } };
  leg(hF, DIM); arm(aF, DIM);
  ctx.save(); ctx.translate(hip.x, hip.y); ctx.rotate(ang);
  const arch = 27 + Math.sin(cyc + 2.4) * 8 * go;
  const g = ctx.createLinearGradient(0, -26, 0, 14); g.addColorStop(0, '#dfe3c6'); g.addColorStop(1, '#8b927a');
  shape(ctx, g, (c) => { c.moveTo(-13, 7); c.quadraticCurveTo(-19, -14, 4, -17); c.quadraticCurveTo(30, -arch - 5, 60, -13); c.quadraticCurveTo(71, -2, 57, 10); c.quadraticCurveTo(32, 1, 13, 12); c.closePath(); });
  for (let i = 0; i < 4; i++) { const x = 27 + i * 8; ctx.strokeStyle = 'rgba(50,58,50,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 3, -13); ctx.quadraticCurveTo(x + 5, -5, x, 4); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const u = i / 5, x = lerp(2, 55, u); shape(ctx, '#e9ecd2', oval(x, -16 - Math.sin(u * Math.PI) * (arch - 17) * 0.62, 2.6), 1); }
  ctx.restore();
  // A rag round the middle, flapping behind.
  const f = Math.sin(t * 13) * 4;
  shape(ctx, '#5b4632', (c) => { c.moveTo(hip.x + 14, hip.y - 10); c.lineTo(hip.x + 12, hip.y + 11); c.quadraticCurveTo(hip.x - 4, hip.y + 17, hip.x - 20 - go * 16, hip.y + 15 + f * go); c.lineTo(hip.x - 15 - go * 9, hip.y + 3); c.quadraticCurveTo(hip.x - 12, hip.y - 12, hip.x + 14, hip.y - 10); });
  leg(hN, PALE);
  // The head: too big, on a scrawny neck.
  const hx = sh.x + lerp(19, 11, rear), hy = sh.y - lerp(15, 21, rear);
  line(ctx, INK, 13, [sh.x, sh.y - 2], [hx - 5, hy + 5]); line(ctx, PALE, 10, [sh.x, sh.y - 2], [hx - 5, hy + 5]);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(look + Math.sin(cyc) * 0.1 * go);
  for (let i = 0; i < 5; i++) { const w = Math.sin(t * 11 + i) * 3; ctx.strokeStyle = '#39414a'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-6 + i * 3, -16); ctx.quadraticCurveTo(-18 - go * 10, -20 - i + w, -22 - go * 18 + i * 2, lerp(2, -12, go) + w - i * 2); ctx.stroke(); }
  shape(ctx, PALE, (c) => { c.moveTo(-17, 0); c.bezierCurveTo(-18, -23, 16, -23, 19, -5); c.quadraticCurveTo(27, 0, 23, 5); c.quadraticCurveTo(20, 12 + talk * 5, 8, 14 + talk * 5); c.quadraticCurveTo(-12, 13, -17, 0); });
  shape(ctx, '#39282a', (c) => { c.moveTo(22, 5); c.quadraticCurveTo(13, 8, 5, 6); c.quadraticCurveTo(12, 11 + talk * 9, 21, 7 + talk * 4); c.closePath(); }, 1);
  shape(ctx, '#f2edd0', (c) => { c.rect(16, 5.6, 2.4, 3); c.rect(11, 6.6, 2.2, 2.6); }, 0);
  shape(ctx, DIM, poly([-9, -3], [-24, -9], [-13, 6]), 1.5);
  eyes(ctx, 10, -4, 6.2, 5.2);
  ctx.restore();
  arm(aN, PALE);
}
// From behind, perched like a frog. (0,0) is the seat he's crouching on.
export function gollumBack(ctx, { t, raise = 0, heat = 0, fire = 0 }) {
  const br = Math.sin(t * 3) * 1.2;
  const armz = () => { for (const m of [-1, 1]) { const h = { x: m * lerp(12, 8, raise), y: lerp(-26, -117, raise) }; limb(ctx, { x: m * 15, y: -47 }, joint(m * 15, -47, h.x, h.y, 34, 37, m * (raise > 0.5 ? 1 : -1)), h, 6, PALE); } };
  if (raise < 0.5) armz();
  shape(ctx, PALE, (c) => { c.moveTo(-14, -4); c.quadraticCurveTo(-17, -26, -20, -46 + br); c.quadraticCurveTo(0, -60, 20, -46 + br); c.quadraticCurveTo(17, -26, 14, -4); c.closePath(); });
  for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(50,58,50,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(m * 4, -42 + i * 7); ctx.quadraticCurveTo(m * 12, -42 + i * 7, m * 14, -36 + i * 7); ctx.stroke(); }
  for (let i = 0; i < 6; i++) shape(ctx, '#e9ecd2', oval(0, -48 + i * 6.6, 2.7), 1);
  shape(ctx, '#5b4632', (c) => { c.moveTo(-17, -15); c.quadraticCurveTo(0, -10, 17, -15); c.quadraticCurveTo(22, 2, 12, 5); c.lineTo(3, 1); c.lineTo(-4, 6); c.lineTo(-13, 3); c.quadraticCurveTo(-21, 0, -17, -15); });
  for (const m of [-1, 1]) { limb(ctx, { x: m * 12, y: -8 }, { x: m * 35, y: -31 }, { x: m * 23, y: -3 }, 7.5, PALE); shape(ctx, PALE, oval(m * 27, -1, 11, 4), 1.5); }
  if (raise >= 0.5) armz();
  const hy = -67 + br - raise * 2;
  for (const m of [-1, 1]) shape(ctx, DIM, poly([m * 14, hy - 5], [m * 30, hy - 10], [m * 16, hy + 7]), 1.5);
  shape(ctx, PALE, oval(0, hy, 19, 17.5));
  for (let i = -3; i <= 3; i++) { ctx.strokeStyle = '#39414a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(i * 2, hy - 15); ctx.quadraticCurveTo(i * 6, hy - 12, i * 5.5 + Math.sin(t * 2 + i) * 1.5, hy + 12); ctx.stroke(); }
  if (fire > 0) { ctx.save(); ctx.globalAlpha *= fire; ctx.strokeStyle = FIRE; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, hy, 18, -2.7, -0.4); ctx.stroke(); ctx.restore(); }
  if (raise > 0.05) theRing(ctx, 0, lerp(-28, -127, raise), 10, t * 1.5, heat, 1);
}
// The class, from behind. o: { t, hop 0..1, lit 0..1 }
const rim = (ctx, lit, draw) => { if (lit <= 0) return; ctx.save(); ctx.globalAlpha *= lit * 0.9; ctx.strokeStyle = '#ffa04a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); draw(ctx); ctx.stroke(); ctx.restore(); };
export function wizard(ctx, { t, hop, lit }) {
  line(ctx, INK, 8, [58, 4], [52, -138 - lit * 20]); line(ctx, '#7a5a3a', 5, [58, 4], [52, -138 - lit * 20]);
  shape(ctx, '#7a5a3a', oval(52, -142 - lit * 20, 7, 10));
  shape(ctx, lit > 0 ? '#f3fbff' : '#8fb6d6', oval(52, -146 - lit * 20, 4 + lit * 3), 1);
  ctx.translate(0, -hop * 5);
  shape(ctx, '#737c8a', (c) => { c.moveTo(-46, 4); c.quadraticCurveTo(-42, -62, -22, -78); c.lineTo(22, -78); c.quadraticCurveTo(42, -62, 46, 4); c.closePath(); });
  line(ctx, '#58616f', 3, [-14, -66], [-22, 0]); line(ctx, '#58616f', 3, [10, -66], [16, 0]);
  shape(ctx, '#d9dde2', (c) => { c.moveTo(-17, -96); c.quadraticCurveTo(-24, -66, -12, -52); c.lineTo(0, -46); c.lineTo(12, -52); c.quadraticCurveTo(24, -66, 17, -96); c.closePath(); });
  const w = Math.sin(t * 2) * 3 + hop * 8;
  shape(ctx, '#4d586c', (c) => { c.moveTo(-20, -98); c.quadraticCurveTo(-10, -136, 2, -150); c.quadraticCurveTo(12, -160 - hop * 6, 26 + w, -150); c.quadraticCurveTo(14, -140, 20, -98); c.closePath(); });
  shape(ctx, '#4d586c', oval(0, -97, 40, 9)); rim(ctx, lit, (c) => { c.moveTo(-18, -104); c.quadraticCurveTo(-8, -138, 3, -150); c.moveTo(-38, -99); c.quadraticCurveTo(0, -110, 38, -99); });
}
export function dwarf(ctx, { t, hop, lit }) {
  ctx.translate(0, -hop * 14);
  for (const m of [-1, 1]) { ctx.save(); ctx.rotate(m * 0.5); line(ctx, INK, 7, [0, -10], [0, -112]); line(ctx, '#6b4a2c', 4, [0, -10], [0, -112]); shape(ctx, '#aeb9c4', (c) => { c.moveTo(m * 2, -108); c.quadraticCurveTo(m * 20, -122, m * 25, -116); c.quadraticCurveTo(m * 30, -98, m * 22, -82); c.quadraticCurveTo(m * 14, -88, m * 2, -90); c.closePath(); }); ctx.restore(); }
  shape(ctx, '#6e3028', (c) => { c.moveTo(-46, 4); c.quadraticCurveTo(-54, -44, -34, -62); c.lineTo(34, -62); c.quadraticCurveTo(54, -44, 46, 4); c.closePath(); });
  shape(ctx, '#3d2a22', (c) => c.rect(-47, -22, 94, 10)); shape(ctx, '#d9a441', (c) => c.rect(-8, -25, 16, 16));
  shape(ctx, '#b5562a', (c) => { c.moveTo(-24, -80); c.quadraticCurveTo(-32, -50, -18, -36); c.lineTo(18, -36); c.quadraticCurveTo(32, -50, 24, -80); c.closePath(); });
  for (const x of [-12, 0, 12]) { for (let i = 0; i < 4; i++) shape(ctx, i % 2 ? '#c96a35' : '#a84c22', oval(x, -58 + i * 9, 5, 5.5), 1); shape(ctx, '#d9a441', oval(x, -22, 4), 1); }
  shape(ctx, '#8b96a3', (c) => { c.moveTo(-27, -72); c.bezierCurveTo(-28, -112, 28, -112, 27, -72); c.closePath(); });
  shape(ctx, '#d9a441', (c) => { c.rect(-28, -78, 56, 8); c.rect(-4, -102, 8, 26); }); rim(ctx, lit, (c) => c.arc(0, -78, 26, -2.8, -0.35));
}
export function elf(ctx, { t, hop, lit }) {
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-50, -4); ctx.quadraticCurveTo(-78, -64, -34, -128); ctx.stroke(); ctx.strokeStyle = '#a9824c'; ctx.lineWidth = 4; ctx.stroke(); line(ctx, '#dfe8ee', 1, [-50, -4], [-34, -128]);
  ctx.translate(0, -hop * 3); // elves don't jump. much.
  shape(ctx, '#3f6a4e', (c) => { c.moveTo(-36, 4); c.quadraticCurveTo(-34, -60, -23, -78); c.lineTo(23, -78); c.quadraticCurveTo(34, -60, 36, 4); c.closePath(); });
  ctx.save(); ctx.translate(20, -60); ctx.rotate(0.3); for (let i = 0; i < 4; i++) { line(ctx, '#d8c9a0', 2, [-6 + i * 4, -20], [-6 + i * 4, -42]); shape(ctx, '#e9efe9', oval(-6 + i * 4, -42, 2.4, 6), 1); } shape(ctx, '#7a5230', (c) => c.roundRect(-10, -24, 20, 52, 5)); ctx.restore();
  for (const m of [-1, 1]) shape(ctx, '#ecd2ac', poly([m * 13, -100], [m * 28, -114], [m * 14, -88]), 1.5);
  const w = Math.sin(t * 2) * 2;
  shape(ctx, '#efd98c', (c) => { c.moveTo(-17, -98); c.bezierCurveTo(-18, -126, 18, -126, 17, -98); c.quadraticCurveTo(22, -60, 14 + w, -34); c.lineTo(w, -28); c.lineTo(-14 + w, -34); c.quadraticCurveTo(-22, -60, -17, -98); });
  for (const x of [-8, 0, 8]) line(ctx, '#c9a95a', 1.6, [x, -92], [x * 1.1 + w, -38]);
  shape(ctx, '#d6c07a', oval(0, -92, 4, 5), 1); rim(ctx, lit, (c) => c.arc(0, -100, 17, -2.8, -0.35));
}
export function hobbits(ctx, { t, hop, lit }) {
  const one = (x, cloak, hair, h, ph) => {
    ctx.save(); ctx.translate(x, -Math.abs(Math.sin(t * 7 + ph)) * hop * 18); ctx.scale(h, h);
    shape(ctx, cloak, (c) => { c.moveTo(-29, 4); c.quadraticCurveTo(-29, -40, -15, -54); c.lineTo(15, -54); c.quadraticCurveTo(29, -40, 29, 4); c.closePath(); });
    for (const m of [-1, 1]) shape(ctx, '#e0b48c', poly([m * 13, -70], [m * 24, -77], [m * 14, -61]), 1.4);
    shape(ctx, hair, (c) => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = [Math.cos(a) * 12, -70 + Math.sin(a) * 11]; c.moveTo(q[0] + 8, q[1]); c.arc(q[0], q[1], 8, 0, TAU); } }, 1.5);
    shape(ctx, hair, oval(0, -70, 15, 14), 0);
    for (const [a, b] of [[-7, -74], [5, -78], [0, -65], [9, -67], [-9, -64]]) { ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(a, b, 4, 0, 4); ctx.stroke(); }
    rim(ctx, lit, (c) => c.arc(0, -72, 19, -2.6, -0.5)); ctx.restore();
  };
  one(-30, '#4d6b3e', '#6b4022', 1, 0); one(30, '#8a6a2f', '#a86c32', 0.92, 1.4);
}
