// Mound Team: The Lord of the Rings. Gollum gallops after the Ring, through the
// Doors of Durin and into a classroom under the mountain.
import { lerp, clamp, progress, easeIn, easeOut, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
import { shape, oval, poly, line, eyes, theRing, gollum, gollumBack, wizard, dwarf, elf, hobbits, INK } from './cast.js';
import * as P from './places.js';

let A = {};
export async function setup({ loadFont }) {
  await loadFont('Mound Serif', 'fonts/NotoSerif-BoldItalic.ttf');
  A = {
    night: P.layer(P.night, 1280, 720, 1.5), cliff: P.layer((c) => { c.translate(-520, 0); P.cliff(c); }, 760, 610), hall: P.layer(P.hall, 1280, 720, 1.5), vig: P.layer(P.vignette, 1280, 720, 1), arch: P.layer((c) => { c.translate(-815, -335); P.archLines(c); }, 200, 270),
    slab: P.layer((c) => P.slab(c, 110, 180), 110, 180, 4), slab2: P.layer((c) => P.slab(c, 110, 240), 110, 240, 3), runes: P.layer((c) => P.ithildin(c), 110, 180, 6), table: P.layer(P.table, 140, 72),
    moon: P.glow('150,215,255'), fire: P.glow('255,120,30'), hot: P.glow('255,225,150'), mist: P.glow('150,190,215'),
    basalt: P.layer((c) => { const g = c.createRadialGradient(240, 135, 20, 240, 135, 290); g.addColorStop(0, '#4d1407'); g.addColorStop(0.55, '#220906'); g.addColorStop(1, '#0a0406'); c.fillStyle = g; c.fillRect(0, 0, 480, 270); }, 480, 270, 3),
  };
}
const stamp = (ctx, img, x, y, rx, a = 1, ry = rx) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2); ctx.restore(); };

// ---------- OUTSIDE ----------
export function drawBackground(ctx, s) {
  const t = s.t; ctx.drawImage(A.night, 0, 0, 1280, 720);
  // The dark tower, far away, and its restless eye.
  shape(ctx, '#10203a', poly([92, 560], [100, 440], [96, 408], [103, 418], [107, 408], [111, 418], [118, 408], [114, 440], [124, 560]), 0);
  const look = Math.sin(t * 0.9) * 0.35; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(107, 404); ctx.rotate(look - 0.12);
  const g = ctx.createLinearGradient(0, 0, 430, 0); g.addColorStop(0, 'rgba(255,120,40,0.34)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -34); ctx.lineTo(430, 34); ctx.fill(); ctx.restore();
  stamp(ctx, A.fire, 107, 404, 34, 0.9); shape(ctx, '#ffb347', oval(107, 404, 8, 5), 0); shape(ctx, '#200', oval(107, 404, 1.4, 4.6), 0);
  // A winged rider crosses the moon.
  const f = Math.sin(t * 5), x = 120 + t * 92, y = 200 - t * 11 + f * 4; ctx.save(); ctx.translate(x, y);
  shape(ctx, '#0a1020', (c) => { c.moveTo(40, -6); c.quadraticCurveTo(24, -10, 8, -5); c.quadraticCurveTo(-4, -34 * f - 12, -34, -40 * f - 6); c.quadraticCurveTo(-26, -14 * f, -30, -8 * f + 4); c.quadraticCurveTo(-18, -8 * f, -12, 3); c.quadraticCurveTo(-34, 6, -52, 0); c.quadraticCurveTo(-30, 12, 0, 8); c.quadraticCurveTo(22, 6, 30, -1); c.closePath(); }, 0);
  shape(ctx, '#0a1020', poly([-2, -4], [3, -20], [9, -17], [10, -4]), 0); ctx.restore();
  for (let i = 0; i < 6; i++) stamp(ctx, A.mist, ((i * 260 + t * 16) % 1560) - 140, 560 + (i % 3) * 14, 230, 0.2, 40);
}
export function drawBuilding(ctx, s) {
  ctx.drawImage(A.cliff, 520, 0, 760, 610);
  const gl = 0.12 + 0.88 * easeInOut(progress(s.t, 2.6, 4.3)); ctx.globalAlpha = gl * (0.88 + 0.12 * Math.sin(s.t * 5)); ctx.drawImage(A.arch, 815, 335, 200, 270);
  ctx.globalAlpha = 1; stamp(ctx, A.moon, 915, 460, 190, gl * 0.3);
}
function leaves(ctx, d, img, open, overlay, a) { // two stone leaves swinging inwards
  const w = d.w / 2, e = w * (1 - 0.84 * easeInOut(open)), hw = img.width / 2;
  for (const m of [0, 1]) {
    const x = m ? d.x + d.w - e : d.x; ctx.globalAlpha = 1; ctx.drawImage(img, m * hw, 0, hw, img.height, x, d.y, e, d.h);
    if (overlay) { ctx.globalAlpha = a; ctx.drawImage(overlay, m * overlay.width / 2, 0, overlay.width / 2, overlay.height, x, d.y, e, d.h); }
    ctx.globalAlpha = open * 0.45; ctx.fillStyle = '#04070d'; ctx.fillRect(x, d.y, e, d.h);
  } ctx.globalAlpha = 1;
}
export function drawDoor(ctx, s) { leaves(ctx, s.layout.exterior.door, A.slab, s.door.open, A.runes, 0.14 + 0.86 * easeInOut(progress(s.t, 2.8, 4.3))); }

// ---------- UNDER THE MOUNTAIN ----------
const heatOf = (s) => (s.projector.on ? easeOut(progress(s.projector.time, 0.1, 0.7)) * (0.9 + 0.1 * Math.sin(s.t * 17) * Math.sin(s.t * 7)) : 0);
export function drawClassroom(ctx, s) {
  const c = s.layout.classroom, t = s.t, heat = heatOf(s), q = s.projector.on ? s.projector.time : 0;
  ctx.drawImage(A.hall, 0, 0, 1280, 720);
  // Moonlight down a shaft, until the fire takes over.
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - heat * 0.7; const g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(150,200,235,0.26)'); g.addColorStop(1, 'rgba(150,200,235,0.03)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(180, 0); ctx.lineTo(250, 0); ctx.lineTo(560, 650); ctx.lineTo(330, 650); ctx.fill(); ctx.restore();
  // Something wakes at the far end of the hall. Nobody notices.
  const up = easeInOut(progress(q, 0.9, 2.2)); if (up > 0) {
    stamp(ctx, A.fire, 1140, 400, 190, up * 0.75); ctx.save(); ctx.beginPath(); ctx.rect(1027, 0, 260, 470); ctx.clip(); ctx.translate(1140, 480 + (1 - up) * 240); const w = Math.sin(t * 2) * 8;
    shape(ctx, '#0b0607', (k) => { k.moveTo(-44, 0); k.quadraticCurveTo(-52, -90, -30, -124); k.quadraticCurveTo(-90, -190 - w, -112, -250 - w); k.quadraticCurveTo(-118, -120, -70, -60); k.lineTo(-44, 0); k.lineTo(44, 0); k.lineTo(70, -60); k.quadraticCurveTo(118, -120, 112, -250 - w); k.quadraticCurveTo(90, -190 - w, 30, -124); k.quadraticCurveTo(52, -90, 44, 0); k.moveTo(-34, 0); k.lineTo(34, 0); k.lineTo(32, -126); k.lineTo(-32, -126); }, 0);
    shape(ctx, '#0b0607', (k) => { k.moveTo(-20, -118); k.quadraticCurveTo(-26, -150, -18, -158); k.quadraticCurveTo(-46, -160, -44, -192); k.quadraticCurveTo(-32, -174, -10, -172); k.lineTo(10, -172); k.quadraticCurveTo(32, -174, 44, -192); k.quadraticCurveTo(46, -160, 18, -158); k.quadraticCurveTo(26, -150, 20, -118); k.closePath(); }, 0);
    for (const m of [-1, 1]) { stamp(ctx, A.fire, m * 9, -150, 14); shape(ctx, '#ffd36b', poly([m * 4, -147], [m * 15, -154], [m * 13, -147]), 0); } stamp(ctx, A.fire, 0, -132, 20, 0.8 + 0.2 * Math.sin(t * 12)); ctx.restore();
  }
  leaves(ctx, c.door, A.slab2, s.classroomDoor.open);
  const excite = q ? progress(q, 0.2, 0.5) * (1 - progress(q, 1.6, 3) * 0.75) : 0, mates = [wizard, dwarf, null, elf, hobbits];
  c.desks.forEach((d, i) => {
    if (d.isSeat) { shape(ctx, '#33475a', (k) => { k.moveTo(d.x - 42, 622); k.lineTo(d.x - 34, 572); k.lineTo(d.x + 34, 572); k.lineTo(d.x + 42, 622); k.closePath(); }, 2); shape(ctx, '#5b7589', oval(d.x, 572, 37, 8), 2); return; }
    ctx.drawImage(A.table, d.x - 70, d.y - 72, 140, 72);
    if (i === 4) for (const m of [-1, 1]) { const x = d.x + m * 62; shape(ctx, '#c9a25a', (k) => k.roundRect(x - 7, 530, 14, 18, 2)); shape(ctx, '#fff6df', oval(x, 530, 8, 4), 1); } // ale
    if (i === 1) { shape(ctx, '#e8d9b0', (k) => k.rect(d.x + 38, 543, 28, 5), 1); }
    ctx.save(); ctx.translate(d.x, d.y + 14); ctx.fillStyle = 'rgba(2,6,14,0.5)'; ctx.beginPath(); ctx.ellipse(0, 4, 62, 8, 0, 0, 7); ctx.fill(); ctx.scale(1.14, 1.14);
    mates[i](ctx, { t: t + i * 0.7, hop: i === 4 ? excite : Math.abs(Math.sin(q * 6 + i)) * excite, lit: heat }); ctx.restore();
    if (i === 0) stamp(ctx, A.moon, d.x + 59, d.y - 152 - heat * 23, 46 + heat * 30, 0.5 + heat * 0.4);
  });
}
function squiggles(ctx, cx, cy, rx, ry, turn, a) { // fiery letters running round the Ring
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#ffd884'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); const r = rng(9);
  for (let i = 0; i < 54; i++) { const k = turn + i * Math.PI / 27, x = cx + Math.cos(k) * rx, y = cy + Math.sin(k) * ry, h = 5 + r() * 5, d = r() < 0.5 ? -1 : 1; ctx.moveTo(x, y + d * h); ctx.lineTo(x, y); ctx.quadraticCurveTo(x + 5, y - d * 5, x + 6, y + d * 2); } ctx.stroke(); ctx.restore();
}
export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen, cx = sc.x + sc.w / 2, cy = sc.y + sc.h / 2, t = s.t;
  if (!s.projector.on) {
    const g = ctx.createLinearGradient(sc.x, sc.y, sc.x + sc.w, sc.y + sc.h); g.addColorStop(0, '#26384a'); g.addColorStop(0.45 + Math.sin(t) * 0.04, '#3a5166'); g.addColorStop(1, '#1a2836'); ctx.fillStyle = g; ctx.fillRect(sc.x, sc.y, sc.w, sc.h); return;
  }
  const q = s.projector.time, heat = heatOf(s), burn = easeInOut(progress(q, 0.24, 0.48));
  ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip(); ctx.drawImage(A.basalt, sc.x, sc.y, sc.w, sc.h);
  stamp(ctx, A.fire, cx, cy, 300, 0.3 + 0.12 * heat + 0.04 * Math.sin(t * 13), 170);
  const eye = easeOut(progress(q, 0, 0.16)) * (1 - burn); // the Eye opens...
  if (eye > 0) { ctx.save(); ctx.globalAlpha = 1 - burn; ctx.translate(cx, cy); stamp(ctx, A.fire, 0, 0, 260, 0.9, 150 * eye + 1);
    shape(ctx, '#ff7a1a', (c) => { c.moveTo(-200, 0); c.quadraticCurveTo(0, -150 * eye, 200, 0); c.quadraticCurveTo(0, 150 * eye, -200, 0); }, 0); shape(ctx, '#ffd15c', oval(0, 0, 66, 68 * eye), 0); shape(ctx, '#150303', oval(0, 0, 11, 66 * eye), 0); ctx.restore(); }
  if (burn > 0) { // ...and becomes the Ring, with the logo burning inside it
    const rx = 222, ry = 112, w = sc.w * lerp(0.7, 0.76, easeInOut(progress(q, 0.3, 3)));
    ctx.globalAlpha = burn; for (const [lw, col] of [[25, '#5b2f07'], [21, '#c98516'], [13, '#eeb435'], [3, '#fff0ae']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy - (lw === 3 ? 6 : 0), rx, ry, 0, 0, 7); ctx.stroke(); }
    squiggles(ctx, cx, cy, rx, ry, q * 0.25, 1); ctx.globalAlpha = burn;
    drawOmarchyLogo(ctx, cx + 2, cy + 3, w, '#1a0503');
    const g = ctx.createLinearGradient(0, cy - 42, 0, cy + 42); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd257'); g.addColorStop(1, '#ff7b22'); ctx.shadowColor = '#ff4a0a'; ctx.shadowBlur = 18 + Math.sin(t * 12) * 5; drawOmarchyLogo(ctx, cx, cy, w, g); ctx.shadowBlur = 0;
  }
  stamp(ctx, A.hot, cx, cy, 330, Math.sin(Math.PI * progress(q, 0.22, 0.62)) * 0.8, 190);
  const r = rng(41); for (let i = 0; i < 44; i++) { const x = r() * 480, b = r(), u = (b + q * (0.2 + r() * 0.25)) % 1; ctx.globalAlpha = heat * Math.sin(Math.PI * u); ctx.fillStyle = i % 3 ? '#ff8a2a' : '#ffe08a'; ctx.fillRect(sc.x + x + Math.sin(q * 3 + i) * 10, sc.y + sc.h * (1 - u), 2.4, 2.4); }
  ctx.restore();
  stamp(ctx, A.fire, cx, sc.y + sc.h + 60, 520, heat * 0.4, 230); // firelight on the hall
  const beam = heat * (1 - easeInOut(progress(q, 2.3, 2.7))); if (beam <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, 410, 0, 340); g.addColorStop(0, `rgba(255,190,90,${0.4 * beam})`); g.addColorStop(1, `rgba(255,140,50,${0.06 * beam})`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(698, 405); ctx.lineTo(sc.x, sc.y + sc.h); ctx.lineTo(sc.x + sc.w, sc.y + sc.h); ctx.lineTo(702, 405); ctx.fill(); ctx.restore();
}

// ---------- GOLLUM ----------
const R = 11; // the Ring's radius
export function drawCharacter(ctx, s) {
  const c = s.char, t = s.t, out = s.scene === 'exterior', k = (out ? 1.14 : 1.3), end = (out ? 975 : 585) / k;
  ctx.translate(c.x, c.y);
  const shadow = (a = 0.5) => { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#02060e'; ctx.beginPath(); ctx.ellipse(4, 2, 68, 6, 0, 0, 7); ctx.fill(); ctx.restore(); };
  const him = (z, o) => { ctx.save(); ctx.scale(k * z, k * z); gollum(ctx, { t, ...o }); ctx.restore(); };
  const ring = (x, y, z = 1, spin = 0, face = 1) => { stamp(ctx, A.fire, x, y, 34 * z, 0.75); theRing(ctx, x, y, R * k * z, spin, 0.6, face); };
  const AHEAD = 92 * k, rr = R * k * 1.26;

  if (c.pose === 'run' || c.pose === 'walk') {
    const d = c.distance, go = Math.min(easeOut(clamp(d / 70, 0, 1)) || 0, 1), full = out ? 1 : go;
    shadow();
    for (let i = 1; i < 9; i++) stamp(ctx, A.fire, AHEAD * (out ? 1 : lerp(0.5, 1, go)) - i * 9 * Math.min(1, c.speed / 240), -rr, 15 - i, 0.5 - i * 0.05); // its trail
    ring(AHEAD * (out ? 1 : lerp(0.5, 1, go)), -rr - Math.abs(Math.sin(d / 62)) * 13 * Math.min(1, c.speed / 200), 1, d / (R * k));
    const p = (d % (172 * k)) / 90; if (d > 60 && p < 1) for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.6 * (1 - p); shape(ctx, out ? '#9db8c8' : '#6d8799', oval(-36 - p * 40 - i * 5, -4 - easeOut(p) * (4 + (i % 4) * 8), 3 + p * 4), 0); } ctx.globalAlpha = 1;
    return him(1, { d: d / k, go: full * (0.45 + 0.55 * Math.min(1, c.speed / 150)), look: -0.05 });
  }
  if (c.pose === 'stop') { shadow(); const p = easeInOut(c.p); ring(lerp(AHEAD, 66, p), -rr, 1, end / R - p * 4, Math.cos(p * 3)); return him(1, { d: end, go: 0.45 * (1 - p), rear: p * 0.4 }); }
  if (c.pose === 'open') { // he remembers the word
    const word = progress(c.p, 0.05, 0.3), out2 = progress(c.p, 0.6, 1);
    shadow(); ring(66, -rr, 1, 0.4, Math.cos(3 + c.p * 16)); him(1, { rear: 0.4 + 0.6 * easeOut(progress(c.p, 0, 0.25)) - 0.8 * easeInOut(progress(c.p, 0.75, 1)), reach: Math.sin(Math.PI * progress(c.p, 0.05, 0.9)), talk: Math.abs(Math.sin(c.p * 14)) * (1 - out2), look: -0.15 });
    ctx.globalAlpha = word * (1 - out2); ctx.font = "26px 'Mound Serif'"; ctx.textAlign = 'center'; ctx.shadowColor = '#7fd4ff'; ctx.shadowBlur = 12; ctx.fillStyle = '#e6f8ff'; ctx.fillText('“mellon…”', 4, -152 - c.p * 24); return;
  }
  if (c.pose === 'enter') { // the Ring rolls in, and he dives after it
    const p = c.p, roll = easeIn(progress(p, 0, 0.36)), dive = progress(p, 0.3, 0.66);
    if (roll < 1) { ctx.save(); ctx.globalAlpha = 1 - progress(roll, 0.75, 1); ring(lerp(66, 2, easeOut(roll)), -rr * (1 - roll * 0.4) - roll * 46, 1 - roll * 0.55, -roll * 9, lerp(-0.9, 0.4, roll)); ctx.restore(); }
    if (dive < 1) { ctx.save(); const wig = Math.sin(p * 90) * 3 * (1 - progress(p, 0.22, 0.3)) * progress(p, 0.05, 0.12); shadow(0.5 * (1 - dive)); ctx.translate(wig, -Math.sin(Math.PI * dive * 0.8) * 52 - dive * 14); ctx.rotate(Math.sin(dive * Math.PI) * -0.25 + dive * 0.5); ctx.globalAlpha = 1 - progress(dive, 0.6, 1); him(lerp(1, 0.36, easeIn(dive)), { rear: 0.2 * (1 - p * 3 > 0 ? 1 - p * 3 : 0), reach: progress(dive, 0, 0.3), look: 0.1 }); ctx.restore(); }
    const e = progress(p, 0.68, 0.72) * (1 - progress(p, 0.93, 0.97)), blink = Math.abs(p - 0.82) < 0.02 ? 0.08 : 1; if (e > 0) eyes(ctx, 2, -78, 9, 5.5, e * blink); return;
  }
  if (c.pose === 'stand') { // eyes in the dark, then out he creeps
    const p = easeOut(progress(c.p, 0.4, 0.85)), e = 1 - progress(c.p, 0.4, 0.5);
    ring(lerp(0, AHEAD * 0.5, easeOut(progress(c.p, 0.25, 0.8))), -rr, 1, c.p * 5); if (p <= 0) { eyes(ctx, 0, -74, 11, 6.5, e); return; }
    shadow(p * 0.5); ctx.globalAlpha = progress(p, 0, 0.35); return him(lerp(0.62, 1, p), { rear: 0.3 * Math.sin(Math.PI * p), look: Math.sin(c.p * 9) * 0.12 });
  }
  // Up onto the stool in one hop, landing with his back to us.
  const p = c.pose === 'sit' ? c.p : 1, SEAT = -50, q = s.projector.on ? s.projector.time : 0;
  const jump = progress(p, 0.2, 0.66), turn = progress(jump, 0.25, 0.8), y = SEAT * easeInOut(jump) - Math.sin(Math.PI * jump) * 74, sq = Math.sin(Math.PI * progress(p, 0.66, 0.84)) * 0.2;
  const catchIt = easeInOut(progress(p, 0.08, 0.6));
  if (catchIt < 1) ring(lerp(AHEAD, 0, catchIt), lerp(-rr, -120, catchIt) - Math.sin(Math.PI * catchIt) * 70, 1, 585 / (R * k) + catchIt * 8, Math.cos(catchIt * 12));
  if (jump <= 0) shadow();
  ctx.translate(0, y);
  if (turn < 0.5) { ctx.scale(Math.max(0.08, Math.cos(turn * Math.PI)), 1); return him(1, { d: end, go: 0.45 * (1 - progress(p, 0, 0.2)), rear: easeInOut(progress(p, 0.05, 0.4)) * 0.9, reach: jump }); }
  const raise = q ? easeOut(progress(q, 0.02, 0.26)) * (1 - easeInOut(progress(q, 2.3, 2.8))) : 0, hop = q ? Math.abs(Math.sin(q * 7)) * 5 * progress(q, 0.5, 0.7) * (1 - progress(q, 1.6, 2.2)) : 0;
  ctx.translate(0, -hop); ctx.scale(k * Math.max(0.08, -Math.cos(turn * Math.PI)) * (1 + sq), k * (1 - sq)); gollumBack(ctx, { t, raise, heat: heatOf(s), fire: heatOf(s) });
  if (raise > 0.3) stamp(ctx, A.fire, 0, lerp(-28, -127, raise), 52, raise * 0.9);
}
export function drawForeground(ctx, s) {
  const t = s.t; if (s.scene !== 'exterior') return;
  // The lake, the moon in it, and what lives there.
  const top = (x) => 642 + Math.sin(x * 0.02 + t * 1.4) * 2.5 + easeIn(progress(x, 620, 860)) * 90, g = ctx.createLinearGradient(0, 640, 0, 720); g.addColorStop(0, '#2b5872'); g.addColorStop(1, '#0a1a2b');
  for (const [bx, at, h] of [[250, 1.3, 70], [430, 2.0, 96], [600, 2.7, 80]]) {
    const u = Math.sin(Math.PI * progress(t, at, at + 2.4)); if (u <= 0) continue; ctx.save(); ctx.translate(bx, 655); const w = Math.sin(t * 3 + bx) * 16;
    for (const [e, col] of [[4, '#07131d'], [0, '#3f6f6c']]) for (let i = 0; i < 16; i++) { const a = i / 16, b = (i + 1) / 16, X = (v) => Math.sin(v * 3.2) * 22 + w * v * v + v * v * 26, Y = (v) => 20 - v * (h + 20) * u + v ** 5 * 26 * u; line(ctx, col, lerp(19, 5, a) + e, [X(a), Y(a)], [X(b), Y(b)]); }
    ctx.restore();
  }
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-20, 730); for (let x = -20; x <= 860; x += 20) ctx.lineTo(x, top(x)); ctx.lineTo(860, 730); ctx.fill();
  ctx.strokeStyle = 'rgba(190,226,245,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = -20; x <= 840; x += 20) ctx.lineTo(x, top(x)); ctx.stroke();
  for (let i = 0; i < 12; i++) { const w = 46 - i * 1.5 + Math.sin(t * 3 + i * 2) * 14; ctx.fillStyle = `rgba(222,240,255,${0.5 - i * 0.03})`; ctx.fillRect(P.MOONAT[0] - w / 2 + Math.sin(t * 2 + i) * 7, 650 + i * 6, w, 2.2); }
  const r = rng(13); ctx.fillStyle = '#eaf5ff'; for (let i = 0; i < 80; i++) { const x = (r() * 1340 + t * (12 + r() * 22)) % 1340 - 30, y = (r() * 740 + t * (28 + r() * 36)) % 740 - 10; ctx.globalAlpha = 0.3 + r() * 0.5; const z = 1.4 + r() * 1.8; ctx.fillRect(x + Math.sin(t + i) * 8, y, z, z); }
}
export function drawOverlay(ctx, s) {
  ctx.drawImage(A.vig, 0, 0); const h = s.scene === 'classroom' ? heatOf(s) : 0;
  if (h > 0) { ctx.fillStyle = `rgba(255,110,30,${0.09 * h})`; ctx.fillRect(0, 0, 1280, 720); }
}
