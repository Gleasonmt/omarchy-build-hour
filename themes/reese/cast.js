// cast.js: Pella the pelican cartwright, and the heroes of four invented games.
import { clamp, lerp, easeInOut, easeOut, progress } from '../../engine/helpers.js';
import { canvas, on, rect, disc, ring, poly, line, blit, PX, R } from './pix.js';

const INK = '#1c1230';
const P = { body: '#5b6fc4', lit: '#8ea6ec', dark: '#3b4590', wing: '#4654a8', bill: '#ff9a3d', billLit: '#ffc46b', pouch: '#e8643c', leg: '#e8643c', apron: '#e9c04f', apronDk: '#b88a2c', scarf: '#e23d6d', scarfDk: '#a3234f' };
const WOOD = '#b06a35', WOODLIT = '#dc9a55', WOODDK = '#6e3b22', IRON = '#59617e';

export function cart(x, y, k, label = '#4fd6c0') {
  rect(x - 5 * k, y - 5 * k, 10 * k, 10 * k, '#d9cfe6');
  rect(x - 5 * k, y + 3 * k, 10 * k, 2 * k, '#8b7ba6');
  rect(x - 3 * k, y - 3 * k, 6 * k, 5 * k, label);
  rect(x - 3 * k, y + 4 * k, 6 * k, 1.5 * k, '#f3c74a');
}

function wheel(cx, cy, r, ang, sq = 1) {
  const ry = Math.max(2, r * sq);
  for (let i = 0; i < 4; i++) {
    const a = ang + (i * Math.PI) / 4, x = Math.cos(a) * (r - 2), y = Math.sin(a) * (ry - 1);
    line(cx - x, cy - y, cx + x, cy + y, 2, i ? WOOD : WOODLIT);
  }
  ring(cx, cy, r, ry, 4, WOODDK);
  ring(cx, cy, r - 1, Math.max(1, ry - 1), 2, WOOD);
  ring(cx, cy, r, ry, 1, IRON);
  for (let i = 0; i < 8; i++) {
    const a = ang + 0.3 + (i * Math.PI) / 4;
    rect(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (ry - 2), 1, 1, '#ffd9a0');
  }
  disc(cx, cy, 3, Math.max(1, 3 * sq), WOODLIT);
  rect(cx - 1, cy - 1, 2, 2, IRON);
}

// Side-on, facing right, feet at (x, y).
function side(x, y, k, o) {
  const { step = 0, lean = 0, flap = 0, t = 0, blow = 0, gape = 0, full = 1, squash = 0 } = o;
  const X = (a, b) => x + (a + lean * (-b / 26)) * k, Y = (b) => y + b * k * (1 - squash);
  const at = (a, b) => [X(a, b), Y(b)];
  // Paddling feet.
  for (const d of [0, 1]) {
    const q = Math.sin(step + d * Math.PI), up = Math.max(0, Math.cos(step + d * Math.PI)) * 3;
    line(X(-1 + d * 2, -7), Y(-7), x + q * 5 * k, y - (1 + up) * k, 2, P.leg);
    rect(x + (q * 5 - 1) * k, y - (1.5 + up) * k, 5 * k, 2 * k, P.bill);
  }
  // Scarf, each piece a beat behind the one before.
  let sx = X(5, -20), sy = Y(-19);
  for (let i = 1; i < 8; i++) {
    const nx = sx - (1 + 2.4 * blow) * k, ny = sy + (2.4 * (1 - blow) + Math.sin(t * 13 - i * 0.9) * blow * 1.7) * k;
    line(sx, sy, nx, ny, (4.5 - i * 0.25) * k, i % 3 === 0 ? P.scarfDk : P.scarf);
    sx = nx; sy = ny;
  }
  poly([at(-7, -14), at(-16, -17), at(-15, -13), at(-17, -10), at(-7, -8)], P.dark);
  disc(X(-1, -12), Y(-12), 10 * k, 7 * k, P.body);
  disc(X(0, -14), Y(-14), 8 * k, 4 * k, P.lit);
  disc(X(0, -11), Y(-11), 9 * k, 5 * k, P.body);
  poly([at(3, -18), at(9, -15), at(8, -6), at(1, -5)], P.apron);
  poly([at(3, -10), at(7, -10), at(6, -7), at(3, -7)], P.apronDk);
  // Neck and head.
  line(X(6, -14), Y(-14), X(5, -21), Y(-21), 5 * k, P.body);
  line(X(5, -21), Y(-21), X(8, -27), Y(-27), 4 * k, P.lit);
  rect(X(3, -20), Y(-20), 7 * k, 3 * k, P.scarf);
  // The bill, with a pouch full of cartridges.
  poly([at(9, -26 + gape), at(28, -21 + gape * 3), at(22, -17 + gape * 2 + full), at(15, -14 + gape + full * 2), at(9, -20)], P.pouch);
  if (full > 0.5) { rect(X(14, -19), Y(-20 + gape), 5 * k, 4 * k, '#ffb08a'); rect(X(15, -19), Y(-19 + gape), 3 * k, 2 * k, P.pouch); }
  poly([at(9, -29), at(28, -24 - gape * 2), at(29, -21 - gape * 2), at(9, -25)], P.bill);
  line(X(11, -28), Y(-28), X(26, -24), Y(-24 - gape * 2), 1, P.billLit);
  disc(X(8, -28), Y(-28), 4.5 * k, 4 * k, P.lit);
  poly([at(4, -30), at(1, -34), at(6, -32)], P.body);
  poly([at(4, -28), at(-1, -31), at(5, -31)], P.dark);
  // Brass goggles.
  disc(X(9, -28), Y(-28), 3 * k, 3 * k, '#d59a32');
  disc(X(9, -28), Y(-28), 2 * k, 2 * k, '#fff6da');
  rect(X(9.5, -29), Y(-29), 1.6 * k, 2 * k, INK);
  // Wing: folded along the body, or thrown up.
  const wy = lerp(-7, -29, flap), wx = lerp(-13, -11, flap);
  poly([at(3, -15), at(wx + 3, wy - 3), at(wx - 2, wy), at(wx + 1, wy + 3), at(1, -9)], P.wing);
  line(X(1, -13), Y(-13), X(wx, wy), Y(wy), 1, P.lit);
}

// From behind. Origin is the bottom of the body.
function back(x, y, k, o) {
  const { flap = 0, sway = 0, legs = 0, look = 0, squash = 0 } = o;
  const Y = (b) => y + b * k * (1 - squash), X = (a, b = 0) => x + (a + sway * (-b / 26)) * k;
  if (legs) for (const d of [-1, 1]) {
    const up = Math.max(0, d * legs) * 3;
    line(X(d * 4), Y(-4), X(d * 4), Y(3 - up), 2 * k, P.leg);
    rect(X(d * 4 - 2), Y(3 - up), 5 * k, 2 * k, P.bill);
  }
  const wing = (d) => {
    const wx = lerp(9, 21, flap) * d, wy = lerp(-2, -30, flap);
    // Raised, the wing opens into a fan of four broad feathers.
    for (let i = 3; i >= 0; i--) {
      const fx = wx + d * i * 2.2 * flap, fy = wy + i * 6.5 * flap;
      poly([[X(d * 3), Y(-18)], [X(d * 8), Y(-17)], [X(fx + d * 2), Y(fy - 1)], [X(fx + d * 2), Y(fy + 4)], [X(d * 4), Y(-5)]], i % 2 ? P.dark : P.wing);
    }
    line(X(d * 6), Y(-16), X(wx), Y(wy), 1, P.lit);
  };
  disc(X(0, -10), Y(-10), 10 * (1 + squash) * k, 9 * k, P.body);
  disc(X(0, -14), Y(-14), 7 * k, 4 * k, P.lit);
  disc(X(0, -10), Y(-10), 7 * k, 6 * k, P.body);
  wing(-1); wing(1);
  poly([[X(-4), Y(-6)], [X(4), Y(-6)], [X(6), Y(1)], [X(0), Y(3)], [X(-6), Y(1)]], P.dark);
  line(X(-6, -17), Y(-17), X(6, -8), Y(-8), 1.5 * k, P.apron);
  line(X(6, -17), Y(-17), X(-6, -8), Y(-8), 1.5 * k, P.apron);
  line(X(0, -17), Y(-17), X(0, -26), Y(-26), 4.5 * k, P.body);
  // Bill peeks out to the side she's looking.
  const b = look >= 0 ? 1 : -1, n = 6 + 9 * Math.abs(look);
  poly([[X(b * 2, -31), Y(-31)], [X(b * n, -28), Y(-28)], [X(b * (n - 2), -24), Y(-24)], [X(b * 2, -25), Y(-25)]], P.pouch);
  poly([[X(b * 2, -32), Y(-32)], [X(b * n, -29), Y(-29)], [X(b * n, -28), Y(-28)], [X(b * 2, -29), Y(-29)]], P.bill);
  disc(X(0, -29), Y(-29), 4.8 * k, 4.6 * k, P.lit);
  rect(X(-5, -30), Y(-30), 10 * k, 2 * k, '#8a5a22');
  poly([[X(-2, -33), Y(-33)], [X(-3, -38), Y(-38)], [X(0, -35), Y(-35)], [X(3, -38), Y(-38)], [X(2, -33), Y(-33)]], P.dark);
  rect(X(-5, -23), Y(-23), 10 * k, 3.5 * k, P.scarf);
  poly([[X(-3, -20), Y(-20)], [X(2, -20), Y(-20)], [X(1 + sway, -10), Y(-9)], [X(-4 + sway, -10), Y(-10)]], P.scarfDk);
}

// The wheel laid flat on fold-out legs: her stool.
function stool(x, y, r, h, p) {
  for (const d of [-1, 0, 1]) line(x + d * r * 0.4, y - h, x + d * r * 0.75 * p, y - h + (h - 1) * p, 2, WOODDK);
  disc(x, y - h, r, 3, WOODDK);
  disc(x, y - h - 1, r - 1, 2, WOODLIT);
}

const SW = 190, SH = 150, OX = 95, OY = 128;
let ink, art, shade;
export function setupCast() { art = canvas(SW, SH); ink = canvas(SW, SH); shade = canvas(SW, SH); }

// Paint fn into a sprite, give it a one-pixel ink outline, stamp it in the world.
function outlined(ctx, x, y, fn, light) {
  on(art, fn);
  on(ink, (g) => {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(art, a, b);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = INK; g.fillRect(0, 0, SW, SH);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(art, 0, 0);
  });
  if (light) on(shade, (g) => {
    // Rim light: the part of the sprite not covered by itself one pixel lower.
    g.drawImage(art, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.drawImage(art, 0, 2);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = light; g.fillRect(0, 0, SW, SH);
  });
  const px = R(x / PX) * PX - OX * PX, py = R(y / PX) * PX - OY * PX;
  blit(ctx, ink, px, py);
  if (light) blit(ctx, shade, px, py);
}

export const SLOT = { x: 403, y: 203 }; // the cartridge slot by the front door

export function drawPella(ctx, s) {
  const c = s.char, t = s.t, inside = s.scene === 'classroom';
  const k = inside ? 1.2 : 1, r = R(13 * k), x = OX, y = OY;
  const top = y - 2 * r;
  const light = inside ? (s.projector.on ? '#ffb3e6' : '#ffd9a0') : null;
  if (c.pose === 'enter') {
    // Wheel slung on her back, she waddles into the light.
    const p = c.p, kk = lerp(1, 0.55, easeInOut(p));
    ctx.globalAlpha = 1 - progress(p, 0.62, 0.95);
    const hop = Math.abs(Math.sin(p * Math.PI * 5)) * 2;
    outlined(ctx, c.x, c.y - p * 22, () => {
      const drop = easeOut(progress(p, 0, 0.2));
      const yy = lerp(top, y - 5 * kk, drop) - hop;
      back(x, yy, kk, { legs: Math.sin(p * Math.PI * 5) || 0.01, sway: Math.sin(p * Math.PI * 5) * 2, look: 0.7 });
      wheel(x, lerp(y - r, yy - 10 * kk, drop), 11 * kk + 2 * (1 - drop), p * 2);
    });
    return;
  }
  if (c.pose === 'sit' || c.pose === 'seated') {
    const p = c.pose === 'sit' ? c.p : 1, h = 17;
    const tip = easeInOut(progress(p, 0.05, 0.55)), air = progress(p, 0, 0.72);
    const land = progress(p, 0.72, 1), squash = p < 0.72 ? 0 : Math.sin(land * Math.PI) * 0.22;
    const seatY = lerp(top, y - h - 2, easeInOut(air)) - Math.sin(Math.PI * air) * 26;
    // The reveal: a start, then a happy flap in time with the crowd.
    const q = s.projector.time, wow = s.projector.on ? progress(q, 0.12, 0.4) * (1 - progress(q, 1.9, 2.3)) : 0;
    const beat = Math.abs(Math.sin(q * 9));
    const flap = p < 1 ? Math.sin(Math.PI * air) * (0.6 + 0.4 * Math.sin(t * 34)) : wow * (0.55 + 0.45 * beat);
    outlined(ctx, c.x, c.y, () => {
      if (tip < 0.98) wheel(x, lerp(y - r, y - h, tip), r, c.x / 32.5, 1 - 0.85 * tip);
      if (tip > 0.6) stool(x, y, r, h, progress(tip, 0.6, 1));
      back(x, seatY - wow * beat * 5, k, { flap: clamp(flap), squash, look: Math.sin(t * 1.3) * 0.6 + 0.3, sway: Math.sin(t * 2.1) * 0.8 });
    }, light);
    return;
  }
  const fast = clamp(c.speed / 260), ang = c.distance / (r * PX);
  let lean = 3.5 * fast, flap = 0, gape = 0, full = 1, blow = 0.25 + 0.75 * fast, off = 0, spin = ang;
  if (c.pose === 'run') {
    const brake = progress(t, 3.35, 4);
    lean = lerp(3.5, -6, Math.sin((brake * Math.PI) / 2));
    flap = brake * (0.55 + 0.45 * Math.sin(t * 30));
  } else if (c.pose === 'stop') {
    // Wobble to a halt, gulp, then spit a cartridge at the slot.
    lean = -6 * Math.cos(c.p * 7) * (1 - c.p); flap = (1 - c.p) * 0.6;
    spin = 975 / (r * PX);
    gape = c.p > 0.45 ? 3 * (1 - progress(c.p, 0.75, 1)) : 0; full = c.p > 0.5 ? 0 : 1.6;
    if (c.p > 0.45) lean += 4;
  } else if (c.pose === 'open') {
    full = 0; spin = 975 / (r * PX);
    flap = Math.sin(Math.PI * progress(c.p, 0.15, 0.7)); // ta-da
    lean = -2 * flap;
  } else if (c.pose === 'stand') {
    full = 0; flap = 0.7 * Math.sin(Math.PI * progress(c.p, 0.3, 1)); lean = Math.sin(t * 6);
  } else { full = 0; lean = 4 * fast; }
  const bob = Math.abs(Math.sin(ang * 2)) * 1.5 * fast;
  outlined(ctx, c.x, c.y, () => {
    wheel(x, y - r, r, spin);
    side(x + off, top - bob, k, { step: -ang * 2.2, lean, flap: clamp(flap), t, blow, gape, full });
  }, light);
}

// The cartridge in flight, 4.2s to 4.45s.
export function drawShot(s) {
  const p = progress(s.t, 4.2, 4.45);
  if (p <= 0 || p >= 1) return;
  for (let i = 3; i >= 0; i--) {
    const q = clamp(p - i * 0.09), x = lerp(392, SLOT.x, q), y = lerp(193, SLOT.y, q) - Math.sin(Math.PI * q) * 16;
    if (i) rect(x, y, 2, 2, '#ffe9a8'); else cart(x, y, 0.8);
  }
}

// The heroes of four games that never existed. (x, y) is the bottom of the body.
export const HEROES = [
  { name: 'TIDEGEAR', col: '#2fb7b0' },
  { name: 'MOTH MARSHAL', col: '#b98cff' },
  { name: 'CACTUS DUEL', col: '#ff9a4a' },
  { name: 'NANA VOLT', col: '#ffe05a' },
];
export function hero(i, x, y, o = {}) {
  const { behind = false, up = 0, t = 0 } = o;
  const arm = (d, x0, y0, len, c, w = 3) => line(x + d * x0, y - y0, x + d * (x0 + len * (0.55 + 0.3 * up)), y - y0 + lerp(9, -13, up), w, c);
  if (i === 0) { // a deep-sea clock repairer in a bell helmet
    arm(-1, 8, 14, 7, '#d8693f', 4); arm(1, 8, 14, 7, '#d8693f', 4);
    disc(x, y - 9, 10, 9, '#ec8a4f'); rect(x - 10, y - 5, 20, 3, '#7a3a34');
    if (behind) { rect(x - 7, y - 17, 6, 13, '#2fb7b0'); rect(x + 1, y - 17, 6, 13, '#2fb7b0'); rect(x - 6, y - 16, 1, 10, '#a9f5e6'); rect(x + 2, y - 16, 1, 10, '#a9f5e6'); }
    disc(x, y - 25, 10, 9, '#b98a3a'); disc(x - 2, y - 27, 7, 5, '#e8c066');
    rect(x - 8, y - 18, 16, 3, '#7d5a26'); rect(x - 2, y - 38, 4, 5, '#7d5a26'); rect(x - 5, y - 38, 10, 2, '#e8c066');
    if (!behind) { disc(x, y - 25, 6, 6, '#123f58'); rect(x - 3, y - 27, 2, 3, '#fff'); rect(x + 2, y - 27, 2, 3, '#fff'); }
    else { disc(x, y - 25, 3, 3, '#7d5a26'); rect(x - 1, y - 26, 2, 2, '#f7dc92'); }
  } else if (i === 1) { // a moth sheriff
    const f = Math.sin(t * (3 + up * 14)) * (1 + up * 3), h = 10 * up;
    for (const d of [-1, 1]) {
      poly([[x + d * 3, y - 17], [x + d * (19 + f), y - 27 - h], [x + d * (21 + f), y - 15 - h], [x + d * 12, y - 10], [x + d * 16, y - 1], [x + d * 5, y - 3]], '#b98cff');
      poly([[x + d * 6, y - 17], [x + d * (16 + f), y - 23 - h], [x + d * (17 + f), y - 16 - h], [x + d * 9, y - 12]], '#e9d2ff');
      disc(x + d * (14 + f), y - 19 - h, 2, 2, '#5b3a9a');
    }
    disc(x, y - 9, 7, 9, '#efe3c8'); for (const q of [3, 8, 13]) rect(x - 6, y - q, 12, 2, '#c9ab7f');
    disc(x, y - 23, 7, 6, '#fff3dc');
    for (const d of [-1, 1]) { line(x + d * 3, y - 28, x + d * 9, y - 37, 1, '#fff3dc'); for (let q = 0; q < 4; q++) rect(x + d * (5 + q * 1.4) - 2, y - 31 - q * 2, 4, 1, '#c9ab7f'); }
    if (!behind) { rect(x - 5, y - 25, 3, 4, INK); rect(x + 2, y - 25, 3, 4, INK); rect(x - 2, y - 13, 4, 4, '#ffd34a'); }
    else rect(x - 6, y - 18, 12, 3, '#3c8f6a');
  } else if (i === 2) { // a cactus duellist in a striped poncho
    for (const d of [-1, 1]) { const a = lerp(0, 9, up); line(x + d * 6, y - 14, x + d * 13, y - 14, 4, '#3f9a5a'); line(x + d * 13, y - 14, x + d * 13, y - 21 - a, 4, '#57ba6c'); rect(x + d * 13 - 1, y - 25 - a, 2, 2, '#ff7fae'); }
    rect(x - 6, y - 30, 12, 28, '#3f9a5a'); rect(x - 4, y - 32, 8, 3, '#57ba6c'); for (const q of [-3, 1]) rect(x + q, y - 30, 1, 26, '#7fdc86');
    poly([[x - 6, y - 19], [x + 6, y - 19], [x + 12, y - 2], [x - 12, y - 2]], '#c43a4b');
    poly([[x - 9, y - 11], [x + 9, y - 11], [x + 10, y - 8], [x - 10, y - 8]], '#ffd98a'); poly([[x - 11, y - 5], [x + 11, y - 5], [x + 12, y - 3], [x - 12, y - 3]], '#3b8fb0');
    const hy = y - 32 - up * 5; disc(x, hy, 15, 2.5, '#8a5228'); poly([[x - 7, hy], [x - 5, hy - 9], [x + 5, hy - 9], [x + 7, hy]], '#b87438'); rect(x - 7, hy - 3, 14, 2, '#ffd98a');
    if (!behind) { rect(x - 4, y - 27, 2, 3, INK); rect(x + 2, y - 27, 2, 3, INK); rect(x - 5, y - 23, 10, 2, '#24603a'); }
  } else { // a storm-knitting grandmother
    arm(-1, 8, 15, 8, '#58c0e8'); arm(1, 8, 15, 8, '#58c0e8');
    const hx = 8 + 8 * (0.55 + 0.3 * up), hy = y - 15 + lerp(9, -13, up);
    for (const d of [-1, 1]) line(x + d * hx, hy + 3, x + d * (hx - 3), hy - 13, 1, '#e8edff');
    if (up > 0.3) { let a = x - hx + 3, b = hy - 13; for (let q = 1; q < 7; q++) { const n = x - hx + 3 + ((hx - 3) * 2 * q) / 6, m = hy - 13 + (q === 6 ? 0 : Math.sin(q * 9 + Math.floor(t * 14) * 2.3) * 4); line(a, b, n, m, 1, '#ffe05a'); a = n; b = m; } }
    poly([[x - 6, y - 19], [x + 6, y - 19], [x + 11, y], [x - 11, y]], '#58c0e8');
    for (let q = 0; q < 3; q++) poly([[x - 7 - q, y - 15 + q * 5], [x, y - 12 + q * 5], [x + 7 + q, y - 15 + q * 5], [x + 7 + q, y - 13 + q * 5], [x, y - 10 + q * 5], [x - 7 - q, y - 13 + q * 5]], '#fff');
    disc(x, y - 24, 7, 7, behind ? '#d9d4ee' : '#f0b48f'); disc(x, y - 28, 7, 4, '#d9d4ee'); disc(x, y - 34, 5, 4, '#f3efff'); rect(x - 5, y - 32, 10, 1, '#ff6fa5');
    if (!behind) { ring(x - 3, y - 24, 3, 3, 1, '#7a4fd0'); ring(x + 4, y - 24, 3, 3, 1, '#7a4fd0'); rect(x - 1, y - 19, 3, 1, '#a3435a'); }
  }
}
export function drawHero(ctx, i, x, y, o) {
  outlined(ctx, x, y, () => {
    rect(OX - 11, OY - 17, 22, 4, '#7a4a7a'); rect(OX - 9, OY - 13, 3, 13, '#4e2c56'); rect(OX + 6, OY - 13, 3, 13, '#4e2c56');
    hero(i, OX, OY - 17 - (o.jump || 0), o);
  }, o.light);
}
