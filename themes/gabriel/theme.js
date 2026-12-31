// "The Contortionist": Egon Schiele line and gouache, Aeon Flux acrobatics,
// vaporwave light. ink.js is the hand, figure.js the character, this the world.
import { lerp, clamp, progress, easeInOut, easeOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
import { P, layer, shape, line, blob, wash, clipTo, sun, palm, eye } from './ink.js';
import { drawFigure } from './figure.js';

let street, house, palmA, room, tunnel, sunset, glow, films;
const boil = (s, n = 4) => Math.floor(s.t * 8) % n;
const quad = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

function gridFloor(ctx, y0, y1, vx, vy, color, seed, lw = 1.6) {
  for (let i = -16; i <= 16; i++) {
    const k = (y0 - vy) / (y1 - vy);
    line(ctx, [[vx + i * 150 * k, y0], [vx + i * 150, y1]], color, seed + i + 20, lw, 1.5);
  }
  for (let i = 0; i < 7; i++) { const y = y0 + (y1 - y0) * Math.pow(i / 7, 1.7); line(ctx, [[0, y], [1280, y]], color, seed + 60 + i, lw, 2); }
}

export async function setup() {
  street = layer(1280, 720, 1.5, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 600);
    [[0, '#5b3a86'], [0.3, '#b9578f'], [0.58, '#f39a8f'], [0.85, '#f1d3a4'], [1, P.paper]].forEach(([a, c]) => g.addColorStop(a, c));
    x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
    wash(x, -60, 0, 1300, 190, ['#7a4aa0', '#3f2a72', '#d0609a', '#2bb3ad'], 330, 1, { len: 170, lw: 15, alpha: 0.13 });
    wash(x, -60, 170, 1300, 300, ['#f7b79a', '#ff7fa8', '#fbe3b8', '#8fe3d6'], 420, 2, { len: 190, lw: 13, alpha: 0.15 });
    sun(x, 345, 265, 178, 5);
    // The old town, leaning on itself.
    const r = rng(12), tones = ['#e3bd84', '#d99a7a', '#c97a6e', '#ddc9a0', '#a9b8a0', '#cf8f9c'];
    for (let row = 0; row < 2; row++) {
      let hx = -30;
      while (hx < 1290) {
        const w = 58 + r() * 50, h = (row ? 105 : 175) + r() * 65, top = 600 - h, sk = (r() - 0.5) * 14, peak = 26 + r() * 34;
        const body = [[hx, 602], [hx + sk, top], [hx + w + sk, top + 6], [hx + w + 3, 602]];
        const tone = tones[Math.floor(r() * tones.length)];
        shape(x, body, tone, 100 + hx, { lw: 1.8 });
        clipTo(x, body, () => wash(x, hx - 20, top, w + 30, h, [P.chalk, P.ochre, P.rose, P.teal], 26, hx + 200, { len: 60, lw: 9, alpha: 0.2, angle: 1.4 }));
        shape(x, [[hx + sk - 6, top + 4], [hx + w * 0.45 + sk, top - peak], [hx + w + sk + 7, top + 9]], [P.ox, P.plum, P.rust, '#37626b'][Math.floor(r() * 4)], 300 + hx, { lw: 2 });
        for (let wy = top + 18; wy < 575; wy += 30) for (let wx = hx + 11; wx < hx + w - 14; wx += 22)
          if (r() > 0.22) shape(x, quad(wx + sk * 0.5, wy + r() * 5, 10, 15), r() > 0.7 ? '#ffd27a' : r() > 0.5 ? P.teal : P.night, wx + wy, { lw: 1.2, amt: 1.6, twice: false });
        hx += w - 4;
      }
    }
    // The street: wet plum with a trembling pink grid.
    x.fillStyle = '#4a2a68'; x.fillRect(0, 600, 1280, 120);
    wash(x, -40, 604, 1300, 116, ['#2bb3ad', '#7a3f8e', '#ff7fa8', '#2a1545'], 260, 8, { len: 200, lw: 9, alpha: 0.2, angle: 0 });
    gridFloor(x, 601, 740, 640, 560, '#ff8fc0', 40);
    line(x, [[0, 600], [1280, 600]], P.ink, 5, 3.5, 2.5);
  });

  house = layer(1280, 720, 1.5, (x) => {
    x.drawImage(street, 0, 0, 1280, 720);
    const wall = [[534, 602], [545, 420], [528, 208], [640, 196], [1010, 182], [1128, 200], [1118, 400], [1136, 602]];
    shape(x, wall, '#ead2a6', 3, { lw: 3.5, amt: 4 });
    clipTo(x, wall, () => {
      wash(x, 500, 180, 640, 430, [P.chalk, P.ochre, P.rose, '#d98d7a', P.aqua], 520, 9, { len: 90, lw: 17, alpha: 0.22, angle: 1.35 });
      wash(x, 500, 500, 640, 110, [P.ox, P.plum, P.teal], 90, 10, { len: 70, lw: 12, alpha: 0.18, angle: 1.4 });
      const r = rng(4);
      for (let i = 0; i < 26; i++) { const a = 540 + r() * 580, b = 210 + r() * 380; line(x, [[a, b], [a + 20 * r(), b + 14], [a + 34 * r(), b + 12]], 'rgba(28,16,36,.4)', i, 1.2, 3); }
    });
    shape(x, [[506, 216], [580, 104], [704, 122], [770, 62], [866, 116], [1010, 88], [1156, 208], [1000, 190], [760, 204]], P.ox, 11, { lw: 3.5, amt: 4 });
    clipTo(x, [[512, 212], [580, 108], [704, 126], [770, 66], [866, 120], [1010, 92], [1150, 204], [1000, 190], [760, 204]], () => {
      wash(x, 500, 60, 650, 150, [P.plum, P.pink, P.rust, P.ink], 170, 12, { len: 60, lw: 9, alpha: 0.28, angle: 1.2 });
    });
    for (const [cx, cy] of [[632, 78], [932, 66]]) { shape(x, quad(cx, cy, 26, 46), P.rust, cx, { lw: 2.5 }); shape(x, quad(cx - 4, cy - 7, 34, 9), P.teal, cx + 1, { lw: 2 }); }
    // Windows: no two agree. Someone is home in a few.
    const W = [[566, 244, 54, 64], [650, 236, 44, 74], [728, 246, 66, 58], [1040, 238, 52, 72], [560, 352, 48, 72], [640, 346, 70, 62], [742, 350, 46, 78], [1032, 352, 58, 66], [566, 470, 60, 78], [660, 462, 50, 82], [742, 474, 64, 70], [1026, 470, 66, 76]];
    W.forEach(([a, b, w, h], i) => {
      const lit = [P.teal, '#ff9a8a', P.night, '#ffd27a', P.pink][(i * 3) % 5];
      shape(x, quad(a - 5, b - 5, w + 10, h + 10), P.chalk, i + 30, { lw: 2, amt: 4 });
      shape(x, quad(a, b, w, h), lit, i + 50, { lw: 2, amt: 3 });
      clipTo(x, quad(a, b, w, h), () => {
        wash(x, a, b, w, h, [P.chalk, P.plum, lit], 14, i, { len: 40, lw: 8, alpha: 0.25, angle: 0.9 });
        if (i % 4 === 1) { shape(x, blob(a + w * 0.5, b + h, 17, 26, 12), P.ink, i, { lw: 0 }); shape(x, blob(a + w * 0.45, b + h - 32, 8, 11, 10), P.ink, i, { lw: 0 }); }
      });
      line(x, [[a + w * 0.5, b], [a + w * 0.52, b + h]], P.ink, i + 9, 2.2, 2);
      line(x, [[a, b + h * 0.45], [a + w, b + h * 0.42]], P.ink, i + 19, 2, 2);
    });
    // Stone surround for the door-eye and its transom.
    shape(x, [[842, 602], [848, 408], [838, 330], [992, 326], [984, 408], [990, 602]], '#c9b6c4', 71, { lw: 3, amt: 3 });
    clipTo(x, [[842, 602], [848, 408], [838, 330], [992, 326], [984, 408], [990, 602]], () => wash(x, 830, 320, 170, 290, [P.plum, P.teal, P.chalk, P.rose], 90, 72, { len: 50, lw: 10, alpha: 0.25, angle: 1.4 }));
    shape(x, quad(852, 412, 126, 189), P.ink, 73, { lw: 2 });
  });
  street = null; // now part of the house layer
  palmA = layer(300, 460, 1.25, (x) => palm(x, 130, 455, 330, 21));

  tunnel = layer(110, 240, 3, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, '#5a2b8c'); g.addColorStop(0.5, '#ff6fa8'); g.addColorStop(0.62, '#ffd9a0'); g.addColorStop(0.63, '#2b8f96'); g.addColorStop(1, '#2a1545');
    x.fillStyle = g; x.fillRect(0, 0, 110, 240);
    wash(x, 0, 0, 110, 150, ['#ffd27a', '#ff5fa2', '#8fe3d6'], 60, 1, { len: 50, lw: 5, alpha: 0.2 });
    sun(x, 55, 118, 30, 3);
    x.save(); x.beginPath(); x.rect(0, 151, 110, 90); x.clip();
    for (let i = -8; i <= 8; i++) line(x, [[55 + i * 5, 151], [55 + i * 26, 240]], '#8ff0e4', i + 9, 1, 0.8);
    for (let i = 0; i < 7; i++) line(x, [[0, 151 + i * i * 2.3], [110, 151 + i * i * 2.3]], '#8ff0e4', i, 1, 0.8);
    x.restore();
  });

  const bare = layer(1280, 720, 1.25, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 470);
    g.addColorStop(0, '#c78aa8'); g.addColorStop(0.55, '#ecc0a8'); g.addColorStop(1, '#ecdcbc');
    x.fillStyle = g; x.fillRect(0, 0, 1280, 470);
    wash(x, -60, 0, 1340, 470, [P.chalk, P.rose, '#d98aa8', P.aqua, P.ochre], 700, 31, { len: 130, lw: 22, alpha: 0.13, angle: 1.2 });
    // Checkerboard floor in perspective.
    x.fillStyle = '#f0cdbd'; x.fillRect(0, 470, 1280, 250);
    const vy = 300, X = (i, y) => 640 + i * 116 * ((y - vy) / 420), Y = (j) => 470 + 250 * Math.pow(j / 6, 1.35);
    for (let j = 0; j < 6; j++) for (let i = -16; i < 16; i++) if ((i + j) & 1)
      shape(x, [[X(i, Y(j)), Y(j)], [X(i + 1, Y(j)), Y(j)], [X(i + 1, Y(j + 1)), Y(j + 1)], [X(i, Y(j + 1)), Y(j + 1)]], j % 2 ? '#58aca9' : '#6a9fae', i * 7 + j + 200, { lw: 1.2, amt: 2.5, twice: false });
    wash(x, -40, 474, 1300, 246, [P.chalk, P.plum, P.pink, P.teal], 240, 32, { len: 180, lw: 13, alpha: 0.12, angle: 0 });
    shape(x, quad(-10, 455, 1300, 16), P.ox, 33, { lw: 2.5 });
    // Window onto the same sunset.
    shape(x, quad(208, 118, 150, 236), P.chalk, 34, { lw: 3, amt: 4 });
    clipTo(x, quad(218, 128, 130, 216), () => {
      const w = x.createLinearGradient(0, 128, 0, 344);
      w.addColorStop(0, '#6b4099'); w.addColorStop(0.6, '#ff8fa0'); w.addColorStop(1, '#ffe0a8');
      x.fillStyle = w; x.fillRect(218, 128, 130, 216);
      wash(x, 200, 128, 150, 216, ['#ffd27a', '#ff5fa2', '#7a4aa0'], 60, 35, { len: 70, lw: 9, alpha: 0.2 });
      sun(x, 290, 262, 44, 36);
      palm(x, 250, 356, 150, 37);
    });
    shape(x, quad(218, 128, 130, 216), null, 38, { lw: 2.5 });
    line(x, [[283, 128], [284, 344]], P.ink, 39, 4); line(x, [[218, 226], [348, 224]], P.ink, 40, 4);
    // Posters.
    const poster = (a, b, w, h, bg, sd, fn) => {
      shape(x, [[a, b], [a + w, b + 4], [a + w - 3, b + h], [a + 4, b + h - 3]], bg, sd, { lw: 2.5 });
      clipTo(x, quad(a + 3, b + 5, w - 8, h - 10), () => { wash(x, a, b, w, h, [P.chalk, bg, P.rose], 30, sd, { len: 60, lw: 10, alpha: 0.2 }); fn(a + w / 2, b); });
    };
    poster(926, 92, 136, 200, '#efd9a7', 41, (cx, b) => {
      eye(x, cx, b + 74, 96, 1, -0.4, 42, P.pink);
      x.fillStyle = P.ox; x.textAlign = 'center'; x.font = '900 19px Impact, "Arial Black", sans-serif';
      x.fillText('OMARCHY', cx, b + 142); x.fillText('SECESSION', cx, b + 168);
      x.fillStyle = P.teal; x.fillRect(cx - 50, b + 177, 100, 5);
    });
    poster(1096, 128, 118, 168, '#2f7f86', 43, (cx, b) => {
      sun(x, cx, b + 66, 38, 44);
      // A hand, Schiele style: two fingers, a gap, two fingers.
      for (const [dx, l] of [[-22, 60], [-11, 72], [9, 70], [21, 56]]) { line(x, [[cx + dx * 0.6, b + 134], [cx + dx, b + 118 - l * 0.4], [cx + dx * 1.35, b + 118 - l]], P.ink, l, 11, 1.5); line(x, [[cx + dx * 0.6, b + 134], [cx + dx, b + 118 - l * 0.4], [cx + dx * 1.35, b + 118 - l]], P.skin, l, 7, 1.5); }
      shape(x, blob(cx, b + 144, 25, 28), P.skin, 45, { lw: 2 });
    });
    // Column and a potted palm in the corner.
    shape(x, quad(1200, 344, 44, 180), P.chalk, 46, { lw: 2.5 });
    for (let i = 1; i < 5; i++) line(x, [[1200 + i * 9, 352], [1200 + i * 9, 518]], '#a98fb0', i, 1.8);
    shape(x, quad(1190, 330, 64, 16), P.rose, 47, { lw: 2.5 }); shape(x, quad(1190, 518, 64, 16), P.rose, 48, { lw: 2.5 });
    palm(x, 1222, 332, 96, 49);
  });
  room = layer(1280, 720, 1.25, (x) => {
    x.drawImage(bare, 0, 0, 1280, 720);
    [340, 520, 700, 880, 1060].forEach((d, i) => {
      for (const o of [-60, 54]) shape(x, [[d + o, 562], [d + o + 8, 562], [d + o + 6 + (i % 2) * 3, 612], [d + o + 1, 612]], P.rust, i + o + 90, { lw: 1.8 });
      shape(x, [[d - 68, 546], [d + 66, 549], [d + 71, 563], [d - 72, 561]], i % 2 ? P.ochre : '#d98d5a', i + 60, { lw: 2.4 });
      wash(x, d - 60, 550, 90, 9, [P.chalk, P.ox], 9, i, { len: 34, lw: 4, alpha: 0.3 });
      if (i === 1) shape(x, [[d + 34, 547], [d + 36, 526], [d + 50, 527], [d + 50, 547]], P.teal, 61, { lw: 1.8 });
      if (i === 3) shape(x, [[d - 60, 547], [d - 56, 532], [d - 20, 535], [d - 22, 548]], P.pink, 62, { lw: 1.8 });
    });
  });

  sunset = layer(480, 270, 3, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 270);
    g.addColorStop(0, '#241048'); g.addColorStop(0.45, '#7b2f86'); g.addColorStop(0.68, '#ff6f9f'); g.addColorStop(0.7, '#1f1440'); g.addColorStop(1, '#3a1b5c');
    x.fillStyle = g; x.fillRect(0, 0, 480, 270);
    wash(x, -20, 0, 500, 180, ['#ff5fa2', '#2bb3ad', '#5b3a86', '#ffb08a'], 170, 51, { len: 90, lw: 7, alpha: 0.13 });
    x.save(); x.beginPath(); x.rect(0, 0, 480, 187); x.clip(); sun(x, 240, 160, 92, 52); x.restore();
    for (let i = -14; i <= 14; i++) line(x, [[240 + i * 18, 188], [240 + i * 62, 272]], '#48d8cf', i + 90, 1.1, 0.9);
  });
  glow = layer(256, 256, 1, (x) => {
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,120,180,.75)'); g.addColorStop(0.5, 'rgba(255,110,170,.28)'); g.addColorStop(1, 'rgba(255,110,170,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const grain = layer(1400, 840, 1, (x) => {
    const r = rng(77);
    for (let i = 0; i < 15000; i++) {
      x.fillStyle = r() > 0.5 ? 'rgba(28,16,36,.17)' : 'rgba(255,246,226,.2)';
      x.fillRect(r() * 1400, r() * 840, 1 + r() * 2.5, 1);
    }
  });
  const vignette = layer(1280, 720, 0.5, (x) => {
    const g = x.createRadialGradient(640, 350, 340, 640, 360, 800);
    g.addColorStop(0, 'rgba(42,16,60,0)'); g.addColorStop(1, 'rgba(42,16,60,.62)');
    x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
  });
  films = [0, 1, 2].map((i) => layer(1280, 720, 1, (x) => {
    x.drawImage(vignette, 0, 0, 1280, 720);
    x.drawImage(grain, -i * 47, -i * 53);
  }));
}

const stamp = (ctx, img, x, y, w, h) => ctx.drawImage(img, x, y, w, h);

// EXTERIOR
export function drawBackground(ctx, s) {
  stamp(ctx, house, 0, 0, 1280, 720); // sky, town, street and building in one
}

export function drawBuilding(ctx, s) {
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [x, y, k, ph] of [[60, 606, 0.95, 0], [1150, 606, 1.05, 2]]) {
    ctx.save();
    ctx.translate(x + 70, y); ctx.rotate(Math.sin(s.t * 1.1 + ph) * 0.018); ctx.scale(k, k);
    stamp(ctx, palmA, -130, -455, 300, 460);
    ctx.restore();
  }
  // Washing on the line, as in every Schiele town.
  const y = (p) => 330 + Math.sin(p * Math.PI) * 34, x = (p) => 190 + p * 350;
  line(ctx, Array.from({ length: 9 }, (_, i) => [x(i / 8), y(i / 8)]), P.ink, 5, 1.8, 0.6);
  [P.chalk, P.pink, P.teal, P.ochre, P.ox, P.aqua].forEach((c, i) => {
    const p = 0.12 + i * 0.145, a = x(p), b = y(p), w = 30 + (i % 3) * 5, h = 36 + (i % 2) * 18, k = Math.sin(s.t * 3 + i) * 6;
    shape(ctx, [[a, b], [a + w, b + 1], [a + w + k, b + h], [a + w / 2 + k * 0.6, b + h - 4], [a + k, b + h + 2]], c, 20 + i, { lw: 1.7, amt: 1.6 });
  });
  // The transom eye watches them all the way in, and blinks once.
  const blink = 1 - Math.max(0, 1 - Math.abs(s.t - 2.1) * 9);
  const wide = 0.75 + 0.35 * s.door.open;
  eye(ctx, 915, 374, 92, clamp(blink * wide, 0.02, 1.1), clamp((s.char.x - 915) / 420, -1, 0) + 0.15 * Math.sin(s.t * 2), 80 + boil(s));
}

// A door that is an eye on its side: two painted lids part along lashes.
function lidDoor(ctx, d, open, seed, a, b) {
  stamp(ctx, tunnel, d.x, d.y, d.w, d.h);
  const cx = d.x + d.w / 2, N = 12;
  ctx.save();
  ctx.beginPath(); ctx.rect(d.x, d.y, d.w, d.h); ctx.clip();
  for (const side of [-1, 1]) {
    const edge = [];
    for (let i = 0; i <= N; i++) {
      const p = i / N, curve = Math.pow(Math.sin(Math.PI * p), 0.55);
      edge.push([cx + side * (d.w / 2 - 5) * open * curve + Math.sin(p * 7) * 3 * (1 - open), d.y + d.h * p]);
    }
    const out = side < 0 ? d.x - 4 : d.x + d.w + 4;
    shape(ctx, [[out, d.y - 4], ...edge, [out, d.y + d.h + 4]], side < 0 ? a : b, seed + side, { lw: 2.4, amt: 1.4 });
    for (let j = 1; j < 5; j++) // folds in the lid
      line(ctx, edge.map(([ex, ey]) => [lerp(ex, out, j / 5), ey]), j % 2 ? 'rgba(251,243,226,.5)' : 'rgba(28,16,36,.45)', seed + j, 2, 2);
    for (let i = 1; i < N; i++) {
      const [ex, ey] = edge[i], up = (i - N / 2) * 0.13;
      line(ctx, [[ex, ey], [ex - side * 13 * (1 - open * 0.3), ey + up * 13]], P.ink, seed + i, 1.9, 0.7);
    }
  }
  ctx.restore();
  shape(ctx, quad(d.x, d.y, d.w, d.h), null, seed + 9, { lw: 3, amt: 1.5 });
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  ctx.lineJoin = ctx.lineCap = 'round';
  lidDoor(ctx, d, s.door.open, 90 + boil(s), P.teal, P.ox);
  if (s.door.open > 0.02) {
    ctx.globalAlpha = s.door.open * 0.55;
    ctx.globalCompositeOperation = 'lighter';
    stamp(ctx, glow, d.x - 90, d.y - 50, d.w + 180, d.h + 110);
  }
}

// CLASSROOM
const reactAt = [0.16, 0.05, 0, 0.1, 0.2];
function classmate(ctx, s, i, x, y) {
  const t = s.projector.time - reactAt[i], hop = s.projector.on ? Math.max(0, Math.sin(clamp(t / 0.35) * Math.PI)) * 13 : 0;
  const up = s.projector.on ? easeOut(clamp(t / 0.35)) * (1 - easeInOut(progress(t, 1.5, 2.3))) : 0;
  const sd = 400 + i * 50 + boil(s, 3), lean = Math.sin(s.t * 1.3 + i * 2) * 3;
  // They peek at whoever is scuttling past.
  const near = s.scene === 'classroom' && s.char.pose === 'walk' ? Math.max(0, 1 - Math.abs(s.char.x - x) / 130) : 0;
  ctx.save();
  ctx.translate(x, y - hop);
  const coat = [P.rust, P.moss, '', P.ox, '#37626b'][i], hx = lean + near * 5, hy = -128 - near * 9;
  for (const o of [-1, 1]) { // legs
    line(ctx, [[o * 14, -50], [o * 24, -26], [o * 20, hop]], P.ink, sd + o, 9, 1.2);
    line(ctx, [[o * 14, -50], [o * 24, -26], [o * 20, hop]], i % 2 ? P.pink : P.aqua, sd + o, 5, 1.2);
  }
  for (const o of [-1, 1]) { // arms, flung up at the reveal
    const el = [o * lerp(38, 42, up), lerp(-76, -118, up)], ha = [o * lerp(30, 34, up), lerp(-70, -158, up)];
    line(ctx, [[o * 17, -104], el, ha], P.ink, sd + 4 + o, 11, 1.2);
    line(ctx, [[o * 17, -104], el, ha], coat, sd + 4 + o, 7.5, 1.2);
    if (up > 0.1) for (let f = -1.5; f < 2; f++) line(ctx, [ha, [ha[0] + f * 6, ha[1] - 13 * up]], P.ink, sd + f * 2 + 9, 2.6, 0.8);
  }
  shape(ctx, [[-20, -106], [-7, -113], [8, -113], [21, -105], [23, -72], [17, -46], [-18, -46], [-24, -74]], coat, sd, { lw: 2.3 });
  for (let j = 0; j < 4; j++) line(ctx, [[-15 + j * 9, -100], [-17 + j * 11, -54]], j % 2 ? 'rgba(251,243,226,.45)' : 'rgba(28,16,36,.4)', sd + j, 3, 3);
  line(ctx, [[0, -110], [hx, hy + 10]], P.skin, sd, 10, 1);
  if (i === 0) { // a plaster bust, late for the museum
    shape(ctx, blob(hx, hy - 4, 17, 21), P.chalk, sd, { lw: 2.3 });
    for (let j = 0; j < 11; j++) shape(ctx, blob(hx - 13 + (j % 4) * 8.6, hy - 19 + Math.floor(j / 4) * 10, 5.5, 5, 8), '#e6d3dc', sd + j, { lw: 1.3, amt: 1.2, twice: false });
  } else if (i === 1) { // a blaze of red hair
    shape(ctx, blob(hx, hy - 3, 16, 19), '#d9562b', sd, { lw: 2 });
    for (let j = 0; j < 18; j++) { const a = Math.PI * 0.9 + (j / 17) * Math.PI * 1.2; line(ctx, [[hx + Math.cos(a) * 10, hy + Math.sin(a) * 12], [hx + Math.cos(a) * 27, hy - 4 + Math.sin(a) * 28]], j % 3 ? '#e8703f' : P.ink, sd + j, 2.6, 3); }
  } else if (i === 3) { // the fly on the lash
    const w = Math.sin(s.t * 40) * 3 * (up + near);
    for (const o of [-1, 1]) {
      shape(ctx, [[o * 6, -104], [o * 26, -92 + w], [o * 24, -44 + w], [o * 9, -52]], 'rgba(143,227,214,.62)', sd + o, { lw: 1.5, twice: false });
      shape(ctx, blob(hx + o * 14, hy - 5, 12, 15), P.pink, sd + o, { lw: 2 });
      line(ctx, [[hx + o * 4, hy - 18], [hx + o * 9, hy - 33 - up * 7]], P.ink, sd + o, 2.4, 1);
    }
    shape(ctx, blob(hx, hy - 3, 8, 16), P.night, sd, { lw: 1.8 });
  } else { // a television that dreams of sunsets
    shape(ctx, [[hx - 23, hy - 22], [hx + 22, hy - 24], [hx + 24, hy + 13], [hx - 21, hy + 14]], '#d9a3b8', sd, { lw: 2.4 });
    for (let j = 0; j < 4; j++) line(ctx, [[hx - 13, hy - 14 + j * 7], [hx + 14, hy - 15 + j * 7]], P.plum, sd + j, 2.2, 1);
    line(ctx, [[hx - 15, hy - 42 - up * 6], [hx, hy - 23], [hx + 17, hy - 44 - up * 6]], P.ink, sd, 2.4, 1);
  }
  ctx.restore();
}

function chairBack(ctx, x, y, seed) {
  for (const o of [-1, 1]) shape(ctx, [[x + o * 25, y - 72], [x + o * 30, y - 72], [x + o * 31, y + 1], [x + o * 26, y + 1]], P.ochre, seed + o, { lw: 1.8, amt: 1.4 });
  shape(ctx, [[x - 30, y - 72], [x + 30, y - 74], [x + 30, y - 62], [x - 30, y - 60]], '#d98d5a', seed + 3, { lw: 2, amt: 1.6 });
  shape(ctx, [[x - 30, y - 46], [x + 31, y - 45], [x + 31, y - 37], [x - 30, y - 38]], '#d98d5a', seed + 4, { lw: 2, amt: 1.6 });
}

export function drawClassroom(ctx, s) {
  const c = s.layout.classroom;
  ctx.lineJoin = ctx.lineCap = 'round';
  stamp(ctx, room, 0, 0, 1280, 720);
  lidDoor(ctx, c.door, s.classroomDoor.open, 190 + boil(s), P.plum, P.rust);
  c.desks.forEach((d, i) => {
    if (d.isSeat) return;
    classmate(ctx, s, i, d.x, d.y);
    chairBack(ctx, d.x, d.y, 500 + i * 9);
  });
}

// The screen is a sleeping eye. At 10.5s it wakes up and dreams in Omarchy.
export function drawProjector(ctx, s) {
  const c = s.layout.classroom, sc = c.screen, cx = sc.x + sc.w / 2, cy = sc.y + sc.h / 2;
  const tt = s.projector.time, on = s.projector.on;
  ctx.lineJoin = ctx.lineCap = 'round';
  const flick = on ? (tt < 0.3 && Math.floor(tt * 24) % 2 ? 0.45 : 1) : 0;
  if (on) { // dim the room, throw the light
    ctx.fillStyle = `rgba(42,16,74,${0.4 * easeOut(clamp(tt / 0.5))})`;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7 * flick;
    stamp(ctx, glow, sc.x - 230, sc.y - 170, sc.w + 460, sc.h + 380);
    const g = ctx.createLinearGradient(0, sc.y + sc.h, 0, 700);
    g.addColorStop(0, 'rgba(255,150,200,.13)'); g.addColorStop(1, 'rgba(143,227,214,.34)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(c.projector.x - 5, 700); ctx.lineTo(sc.x, sc.y + sc.h); ctx.lineTo(sc.x + sc.w, sc.y + sc.h); ctx.lineTo(c.projector.x + 5, 700); ctx.fill();
    ctx.restore();
  }
  shape(ctx, quad(sc.x - 11, sc.y - 11, sc.w + 22, sc.h + 22), P.ox, 601, { lw: 3, amt: 3 });
  ctx.save();
  ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
  if (on) {
    stamp(ctx, sunset, sc.x, sc.y, sc.w, sc.h);
    for (let i = 0; i < 7; i++) { // the grid rolls towards us
      const p = (i + (s.t * 0.9) % 1) / 7, y = sc.y + 188 + 82 * p * p;
      ctx.strokeStyle = '#48d8cf'; ctx.globalAlpha = 0.3 + 0.7 * p; ctx.lineWidth = 0.7 + p;
      ctx.beginPath(); ctx.moveTo(sc.x, y); ctx.lineTo(sc.x + sc.w, y); ctx.stroke();
    }
    ctx.globalAlpha = flick;
    // Off-register print: teal, pink, then chalk over an ink bed.
    const w = 400 * lerp(0.94, 1, easeOut(clamp(tt / 0.8))), b = boil(s, 3) - 1;
    const slip = 3.5 + 12 * Math.max(0, 1 - tt / 0.45);
    ctx.fillStyle = 'rgba(28,16,60,.38)';
    ctx.fillRect(sc.x, cy - 66, sc.w, 132);
    drawOmarchyLogo(ctx, cx - slip, cy + 2 + b * 0.5, w, P.teal);
    drawOmarchyLogo(ctx, cx + slip, cy + 3 - b * 0.5, w, P.pink);
    drawOmarchyLogo(ctx, cx, cy, w, P.chalk);
    ctx.globalAlpha = 1;
  }
  const open = on ? easeOut(clamp(tt / 0.4)) : 0;
  if (open < 1) for (const side of [-1, 1]) { // the lids
    const edge = Array.from({ length: 17 }, (_, i) => {
      const p = i / 16, k = Math.sin(Math.PI * p);
      return [sc.x + sc.w * p, lerp(cy + 34 * k, side < 0 ? sc.y - 30 - 50 * k : sc.y + sc.h + 30 + 50 * k, open)];
    });
    const out = side < 0 ? sc.y - 90 : sc.y + sc.h + 90;
    shape(ctx, [[sc.x - 8, out], ...edge, [sc.x + sc.w + 8, out]], side < 0 ? '#5a2f72' : '#472560', 610 + side, { lw: 3, amt: 2 });
    for (let j = 1; j < 5; j++) line(ctx, edge.map(([x, y]) => [x, y + side * j * 26]), j % 2 ? 'rgba(255,95,162,.4)' : 'rgba(43,179,173,.4)', 620 + j, 3, 4);
    if (side > 0) edge.forEach(([x, y], i) => { if (i && i < 16) line(ctx, [[x, y], [x + (i - 8) * 3, y + 30]], P.ink, 630 + i, 4, 1.5); });
  }
  ctx.restore();
}

// BOTH
export function drawCharacter(ctx, s) { drawFigure(ctx, s); }

export function drawForeground(ctx, s) {
  ctx.lineJoin = ctx.lineCap = 'round';
  if (s.scene === 'classroom') {
    chairBack(ctx, s.layout.classroom.seat.x, s.layout.classroom.seat.y, 545);
    return;
  }
  // A fly that never quite lands on the lashes.
  const a = s.t * 2.3, x = 915 + Math.cos(a) * 62 + Math.sin(a * 3.1) * 12, y = 346 + Math.sin(a * 1.7) * 20;
  for (const o of [-1, 1]) shape(ctx, blob(x + o * 4, y - 3 - (Math.floor(s.t * 24) % 2) * 2, 4.5, 2.4, 8), P.aqua, 7, { lw: 0.9, amt: 0.6, twice: false });
  shape(ctx, blob(x, y, 2.6, 4, 8), P.ink, 8, { lw: 1, amt: 0.6, twice: false });
}

export function drawOverlay(ctx, s) {
  const k = 1 - s.handoff; // leave the next scene clean
  if (k <= 0) return;
  ctx.globalAlpha = k;
  ctx.drawImage(films[boil(s, 3)], 0, 0);
}
