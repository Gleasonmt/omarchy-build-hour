// figure.js: the Contortionist. An ink-line agent who cartwheels to work,
// scuttles across class in a backbend, and takes a seat by way of a handstand.
//
// A pose is a set of joints in units relative to the anchor (1 unit = 1px in
// the classroom, 0.85px outside). Poses are blended joint by joint.
import { lerp, clamp, progress, easeInOut, easeOut, gait, joint } from '../../engine/helpers.js';
import { getState, T } from '../../engine/timeline.js';
import { P, shape, line, blob } from './ink.js';

const OUT = 0.85;
const THIGH = 48, SHIN = 46, ARM = 37, FORE = 37;
const scaleOf = (s) => (s.scene === 'exterior' ? OUT : 1);

// Fill in the knees and elbows that a pose doesn't spell out.
function rig(o) {
  const kb = o.kb || [1, 1], eb = o.eb || [-1, -1];
  const J = (from, to, a, b, bend) => { const j = joint(from[0], from[1], to[0], to[1], a, b, bend); return [j.x, j.y]; };
  return {
    ha: 0, fx: 1, back: 0, v: 0, ...o,
    knees: o.knees || o.feet.map((f, i) => J(o.pel, f, THIGH, SHIN, kb[i])),
    elbows: o.elbows || o.hands.map((h, i) => J(o.che, h, ARM, FORE, eb[i])),
    mid: o.mid || [(o.pel[0] + o.che[0]) / 2, (o.pel[1] + o.che[1]) / 2],
  };
}
const mixP = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
function mix(a, b, p) {
  const o = {};
  for (const k of ['pel', 'che', 'head', 'mid']) o[k] = mixP(a[k], b[k], p);
  for (const k of ['hands', 'feet', 'knees', 'elbows']) o[k] = [mixP(a[k][0], b[k][0], p), mixP(a[k][1], b[k][1], p)];
  for (const k of ['ha', 'fx', 'back', 'v']) o[k] = lerp(a[k], b[k], p);
  return o;
}
// Snap between held poses: quick move, tiny overshoot, hold.
const snap = (p) => { const e = easeOut(clamp(p)); return e + Math.sin(e * Math.PI) * 0.08; };

// Cartwheel: a four-spoked human wheel, three turns from the wings to the door.
const TURN = 325 / OUT, HUB = 90, DUTY = 0.11;
function cartwheel(distance) {
  const turn = distance / OUT / TURN, th = turn * Math.PI * 2;
  const up = [Math.sin(th), -Math.cos(th)];
  const at = (k) => [up[0] * k, -HUB + up[1] * k];
  const spoke = (phase) => {
    let u = (((turn - phase) % 1) + 1) % 1;
    if (u > 0.5) u -= 1;
    if (Math.abs(u) <= DUTY) return [-u * TURN, 0]; // planted: the body passes over it
    const edge = Math.atan2(DUTY * TURN, HUB), v = u < 0 ? u + 1 : u;
    const q = (v - DUTY) / (1 - 2 * DUTY);
    const a = lerp(Math.PI + edge, 3 * Math.PI - edge, q);
    const rad = Math.hypot(DUTY * TURN, HUB) + Math.sin(q * Math.PI) * 9;
    return [Math.sin(a) * rad, -HUB - Math.cos(a) * rad];
  };
  return rig({ pel: at(-12), che: at(33), head: at(56), ha: th, feet: [spoke(-0.1), spoke(0.1)], hands: [spoke(0.6), spoke(0.4)], kb: [-1, 1], eb: [1, -1] });
}

// The backbend scuttle: belly to the ceiling, face upside down, leading.
function scuttle(distance) {
  const h = gait(distance, 117, { lift: 0.2, duty: 0.55 });
  const f = gait(distance + 29, 117, { lift: 0.24, duty: 0.55 });
  const bob = Math.sin((distance / 117) * Math.PI * 4) * 3;
  return rig({
    pel: [-22, -72 + bob], che: [27, -66 - bob], mid: [3, -92 + bob], head: [48, -47 - bob],
    ha: Math.PI * 1.08 + bob * 0.03, fx: -1,
    hands: h.map((q) => [q.x + 52, q.y]), feet: f.map((q) => [q.x - 50, q.y]),
    kb: [-1, -1], eb: [-1, -1],
  });
}

const strike = rig({ // hip out, one elbow behind the head
  feet: [[-30, 0], [28, 0]], pel: [-9, -88], che: [7, -130], head: [17, -152], ha: 0.25,
  hands: [[-16, -86], [6, -166]], elbows: [[-42, -112], [44, -156]], knees: [[-32, -44], [24, -48]],
});
const kick = rig({ // a standing split: the toe finds the lash above the door
  feet: [[0, 0], [30, -184]], pel: [-6, -92], che: [-30, -126], head: [-42, -147], ha: -0.35,
  hands: [[-92, -146], [13, -140]], elbows: [[-62, -118], [-8, -116]], knees: [[4, -46], [16, -138]],
});
const chamber = rig({
  feet: [[0, 0], [34, -72]], pel: [-6, -90], che: [-10, -134], head: [-8, -157], ha: 0.05,
  hands: [[-58, -120], [38, -128]], elbows: [[-40, -100], [16, -108]], knees: [[4, -46], [36, -112]],
});
const tuck = rig({
  feet: [[2, 0], [18, -2]], pel: [-20, -36], che: [6, -70], mid: [-18, -62], head: [25, -66], ha: 1.0,
  hands: [[26, -16], [32, -24]], elbows: [[14, -40], [36, -46]], knees: [[24, -44], [32, -40]],
});
const handstand = rig({
  hands: [[-17, -58], [17, -58]], che: [0, -116], pel: [5, -162], head: [2, -94], ha: Math.PI, fx: -1,
  elbows: [[-20, -88], [21, -88]], feet: [[-72, -204], [66, -216]], knees: [[-36, -186], [38, -192]],
});
const pike = rig({
  hands: [[-19, -60], [21, -60]], che: [-12, -112], pel: [28, -104], mid: [12, -124], head: [-26, -118], ha: Math.PI * 1.6, fx: -1, back: 0.5,
  elbows: [[-34, -84], [18, -86]], feet: [[82, -70], [96, -112]], knees: [[62, -112], [70, -128]],
});
const seat = rig({
  pel: [0, -60], che: [-3, -116], head: [3, -141], ha: Math.PI * 2 + 0.06, back: 1,
  hands: [[-46, -74], [13, -138]], elbows: [[-38, -100], [44, -146]], feet: [[-27, 0], [30, 0]], knees: [[-25, -52], [26, -52]],
});
const salute = rig({
  ...seat, mid: null, head: [1, -145], ha: Math.PI * 2 - 0.1, hands: [[-46, -74], [40, -194]], elbows: [[-38, -100], [45, -150]], v: 1,
});

// The pose at any moment.
export function poseOf(s) {
  const { pose, p, distance } = s.char;
  if (pose === 'run') return cartwheel(distance);
  if (pose === 'stop') return mix(cartwheel(0), strike, snap(p * 1.6));
  if (pose === 'open') {
    if (p < 0.2) return mix(strike, chamber, snap(p / 0.2));
    if (p < 0.72) return mix(chamber, kick, snap((p - 0.2) / 0.18));
    return mix(kick, tuck, easeInOut(progress(p, 0.72, 1)));
  }
  if (pose === 'enter') return tuck;
  if (pose === 'stand') return p < 0.55 ? mix(tuck, strike, snap(p / 0.35)) : mix(strike, scuttle(0), easeInOut(progress(p, 0.55, 1)));
  if (pose === 'walk') return scuttle(distance);
  if (pose === 'sit') {
    if (p < 0.5) return mix(scuttle(585), handstand, snap(p / 0.36));
    if (p < 0.7) return mix(handstand, pike, easeInOut((p - 0.5) / 0.2));
    return mix(pike, seat, snap((p - 0.7) / 0.3));
  }
  return mix(seat, salute, snap((s.projector.time - 0.45) / 0.4));
}

// The ribbon follows where the neck really was a moment ago.
function ribbon(s, now) {
  const k = scaleOf(s), start = s.scene === 'exterior' ? 0 : T.cut;
  const pts = [now.che];
  let prev = now.che;
  for (let i = 1; i <= 15; i++) {
    const q = getState(Math.max(start, s.t - i * 0.028)), n = poseOf(q).che;
    const past = [(q.char.x - s.char.x) / k + n[0], (q.char.y - s.char.y) / k + n[1]];
    const wave = Math.sin(s.t * 9 - i * 0.7) * 3;
    let dx = (past[0] - prev[0]) - 1.6 + wave * 0.5, dy = (past[1] - prev[1]) + 3.4 + wave;
    const d = Math.hypot(dx, dy) || 1, l = pts[i - 1];
    pts.push([l[0] + (dx / d) * 8.5, Math.min(-2, l[1] + (dy / d) * 8.5)]);
    prev = past;
  }
  return pts;
}

function limb(ctx, a, j, b, w, fill, seed) {
  const n = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; };
  const n1 = n(a, j), n2 = n(j, b), nj = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
  const m = mixP(a, j, 0.5), c = mixP(j, b, 0.3);
  const off = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k];
  const side = (k) => [off(a, n1, w[0] * k), off(m, n1, w[0] * 0.8 * k), off(j, nj, w[1] * k), off(c, n2, w[1] * 1.05 * k), off(b, n2, w[2] * k)];
  shape(ctx, [...side(1), ...side(-1).reverse()], fill, seed, { lw: 1.9, amt: 1.6 });
}

function hand(ctx, e, h, v, seed) {
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]);
  // Fingers in pairs with a gap down the middle; the salute widens it.
  const f = [-0.55 - v * 0.1, -0.3, 0.2 + v * 0.12, 0.45 + v * 0.15, 1.15];
  const tips = f.map((o, i) => {
    const l = i === 4 ? 10 : 17 + (i % 3) * 1.5;
    const k = [h[0] + Math.cos(a + o * 0.8) * l * 0.55, h[1] + Math.sin(a + o * 0.8) * l * 0.55];
    return [h, k, [k[0] + Math.cos(a + o * 1.25) * l * 0.55, Math.min(2, k[1] + Math.sin(a + o * 1.25) * l * 0.55)]];
  });
  tips.forEach((t, i) => line(ctx, t, P.ink, seed + i, 5, 0.6));
  tips.forEach((t, i) => line(ctx, t, i % 2 ? P.skin : '#e58a6a', seed + i, 2.7, 0.6));
  shape(ctx, blob(h[0], h[1], 5, 5, 7), P.skin, seed, { lw: 1.3, amt: 1, twice: false });
}

function foot(ctx, k, f, seed) {
  const g = clamp(-f[1] / 14), a = Math.atan2(f[1] - k[1], f[0] - k[0]);
  const free = [f[0] + Math.cos(a) * 21, f[1] + Math.sin(a) * 21];
  const flat = [f[0] + 19, f[1]];
  const toe = mixP(flat, free, g);
  const nx = -(toe[1] - f[1]) / 20, ny = (toe[0] - f[0]) / 20;
  shape(ctx, [[f[0] - nx * 7, f[1] - ny * 7], toe, [f[0] + nx * 2 - ny * 4, f[1] + ny * 1 + nx * 4]], P.ink, seed, { lw: 1.6, amt: 0.8 });
}

function head(ctx, o, s, seed) {
  ctx.save();
  ctx.translate(o.head[0], o.head[1]);
  ctx.rotate(o.ha);
  const fx = Math.abs(o.fx) < 0.25 ? 0.25 * (Math.sign(o.fx) || 1) : o.fx;
  ctx.scale(fx, 1);
  // The crest: five lash-spikes that lag behind and flare at the reveal.
  const perk = s.projector.on ? Math.max(0, 1 - Math.abs(s.projector.time - 0.5) * 1.6) : 0;
  const sway = Math.sin(s.t * 7) * 0.06;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 - 0.05 - i * 0.42 + sway * (i + 1) - perk * 0.2 * (2 - i), l = 32 - Math.abs(i - 1.5) * 4 + perk * 9;
    const bx = Math.cos(a) * 9, by = Math.sin(a) * 11, w = 6;
    const tip = [Math.cos(a + 0.28) * l, Math.sin(a + 0.28) * l];
    shape(ctx, [[bx - Math.sin(a) * w, by + Math.cos(a) * w], tip, [bx + Math.sin(a) * w, by - Math.cos(a) * w]], i % 2 ? P.plum : P.ink, seed + i, { lw: 1.4, amt: 0.8, twice: false });
  }
  if (o.back > 0.5) {
    shape(ctx, blob(0, 0, 12, 15, 11), P.ink, seed, { lw: 1.8, amt: 1.4 });
    for (let i = -2; i < 3; i++) line(ctx, [[i * 3, -13], [i * 4.4, 9]], i % 2 ? P.pink : P.teal, seed + i + 9, 1, 1.2);
  } else {
    // A long, chalky, hollow-cheeked face.
    shape(ctx, [[-8, -13], [5, -15], [11, -7], [11, -1], [15, 3], [11, 5], [11, 10], [6, 17], [0, 15], [-7, 6], [-11, -3]], P.chalk, seed, { lw: 1.8, amt: 1 });
    ctx.fillStyle = 'rgba(232,85,95,.62)'; ctx.beginPath(); ctx.ellipse(2, 7, 4.5, 3, 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(43,179,173,.55)'; ctx.beginPath(); ctx.ellipse(5, -3, 6.5, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = P.chalk; ctx.beginPath(); ctx.ellipse(6, -3, 4.6, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(7.4, -3, 2, 0, 7); ctx.fill();
    line(ctx, [[0, -5], [6, -8], [13, -5]], P.ink, seed, 2, 0.5);
    line(ctx, [[8, 10], [12, 9]], P.ox, seed, 2.4, 0.4);
    shape(ctx, [[-11, -4], [-9, -13], [0, -18], [10, -13], [2, -11], [-5, -4], [-6, 5]], P.ink, seed, { lw: 1.4, amt: 1, twice: false });
  }
  ctx.restore();
}

export function drawFigure(ctx, s) {
  const o = poseOf(s), k = scaleOf(s), b = Math.floor(s.t * 8) % 4, sd = 100 + b * 37;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.translate(s.char.x, s.char.y);
  ctx.scale(k, k);
  if (s.char.pose === 'enter') {
    // Somersault away down the corridor of light.
    const p = s.char.p, q = easeInOut(progress(p, 0.05, 1)), z = lerp(1, 0.2, q);
    ctx.globalAlpha = 1 - progress(p, 0.78, 1);
    ctx.translate(0, -70 * q);
    ctx.scale(z, z);
    ctx.translate(0, -44);
    ctx.rotate(q * Math.PI * 4);
    ctx.translate(0, 44);
  }
  const rib = ribbon(s, o);

  // Schiele's white gouache halo keeps the outline readable on anything.
  ctx.strokeStyle = s.projector.on ? 'rgba(255,190,215,.6)' : 'rgba(251,243,226,.8)';
  ctx.lineWidth = 20;
  ctx.beginPath();
  for (let i = 0; i < 2; i++) {
    ctx.moveTo(...o.pel); ctx.lineTo(...o.knees[i]); ctx.lineTo(...o.feet[i]);
    ctx.moveTo(...o.che); ctx.lineTo(...o.elbows[i]); ctx.lineTo(...o.hands[i]);
  }
  ctx.moveTo(...o.pel); ctx.quadraticCurveTo(...o.mid, ...o.che); ctx.lineTo(...o.head);
  ctx.stroke();

  const ribbonShape = [];
  rib.forEach((q, i) => ribbonShape.push([q[0], q[1] - 3.5 - i * 0.25]));
  [...rib].reverse().forEach((q, i) => ribbonShape.push([q[0] + 2, q[1] + 3.5 + (15 - i) * 0.25]));
  shape(ctx, ribbonShape, P.pink, sd, { lw: 1.7, amt: 1.4, line: P.ox });

  const leg = (i) => {
    const kn = o.knees[i], f = o.feet[i];
    limb(ctx, o.pel, kn, f, [10.5, 6, 3.6], i ? P.night : '#3a1b4f', sd + i);
    // Striped stockings.
    const d = Math.hypot(f[0] - kn[0], f[1] - kn[1]) || 1, nx = -(f[1] - kn[1]) / d, ny = (f[0] - kn[0]) / d;
    for (let j = 1; j < 7; j++) {
      const c = mixP(kn, f, j / 7), w = 5.4 - j * 0.35;
      line(ctx, [[c[0] - nx * w, c[1] - ny * w], [c[0] + nx * w, c[1] + ny * w]], j % 2 ? P.teal : P.pink, sd + j, 3.3, 0.7);
    }
    shape(ctx, blob(kn[0], kn[1], 5, 5.5, 7), i ? P.ox : P.rust, sd + 5, { lw: 1.4, amt: 1.2, twice: false });
    foot(ctx, kn, f, sd + i);
  };
  const arm = (i) => {
    limb(ctx, o.che, o.elbows[i], o.hands[i], [6.5, 4.6, 3], i ? P.night : '#3a1b4f', sd + 10 + i);
    line(ctx, [o.elbows[i], mixP(o.elbows[i], o.hands[i], 0.8)], i ? P.teal : P.pink, sd + i, 1.6, 1.5);
    hand(ctx, o.elbows[i], o.hands[i], i ? o.v : 0, sd + 20 + i);
  };
  leg(0); arm(0);
  // Torso: a taut, slightly twisted wedge with a sash and visible ribs of paint.
  limb(ctx, o.pel, o.mid, o.che, [11, 9, 14], P.night, sd + 3);
  shape(ctx, blob(...o.pel, 11, 9, 9), P.night, sd + 4, { lw: 0, amt: 1 });
  for (let j = 1; j < 5; j++) {
    const c = j < 3 ? mixP(o.pel, o.mid, j / 2.5) : mixP(o.mid, o.che, (j - 2) / 2.5);
    line(ctx, [[c[0] - 6, c[1] - 2], [c[0] + 7, c[1] + 2]], [P.teal, P.ox, P.pink, P.plum][j - 1], sd + j, 2.2, 1.5);
  }
  leg(1);
  line(ctx, [o.che, o.head], P.ink, sd, 9, 0.6);
  line(ctx, [o.che, o.head], P.skin, sd, 5.5, 0.6);
  head(ctx, o, s, sd);
  shape(ctx, blob(...o.che, 10, 5.5, 9), P.pink, sd + 7, { lw: 1.6, amt: 1.3, line: P.ox });
  arm(1);
}
