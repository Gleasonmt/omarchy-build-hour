// The Cartwright: a pelican who builds game cartridges rolls through three
// invented 16-bit worlds to her workshop. All art is drawn in code.
import { lerp, clamp, progress, easeInOut, easeOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
import { canvas, on, blit, rect, disc, ring, poly, line, sky, text, textW, PX, W, H } from './pix.js';
import { setupCast, drawPella, drawShot, drawHero, hero, cart, HEROES, SLOT } from './cast.js';

const L = {}; // pre-rendered layers
let live, tv;
// Where one world tears into the next: a stepped edge around x.
const SEAMS = [98, 196];
const edge = (x, y) => x + [0, 3, 6, 3, 0, -4, -6, -2][Math.floor(y / 9) % 8];

function orchard() { // world 1: a moonlit orchard where lanterns grow
  sky(0, 0, W, 240, ['#1b1b4b', '#2b2766', '#44327f', '#6b3f94', '#9c4f9f', '#d0679c', '#f58f97']);
  const r = rng(4);
  for (let i = 0; i < 40; i++) rect(r() * 110, r() * 120, 1, 1, '#ffe9f4');
  disc(34, 62, 15, 15, '#ffe9c9'); disc(29, 58, 12, 12, '#fff8e4'); disc(38, 66, 3, 3, '#f0cba6');
  for (let i = 0; i < 9; i++) disc(i * 15, 206 + (i % 3) * 7, 15, 24, '#5a357f');
  for (let i = 0; i < 9; i++) disc(i * 17 - 4, 226 + (i % 2) * 5, 13, 20, '#3b2563');
  for (const [x, h] of [[18, 74], [72, 92]]) {
    poly([[x - 4, 240], [x - 2, 240 - h], [x + 3, 240 - h], [x + 6, 240]], '#4a2944'); rect(x - 1, 240 - h, 1, h, '#7d4a5c');
    for (const [a, b, q] of [[-12, 0, 14], [11, -3, 15], [0, -13, 16]]) disc(x + a, 240 - h + b, q, q * 0.7, '#1f6b62');
    for (const [a, b, q] of [[-13, -4, 9], [10, -8, 10], [-1, -18, 10]]) disc(x + a, 240 - h + b, q, q * 0.5, '#38a07e');
  }
  rect(0, 240, 130, 48, '#4b2a50'); rect(0, 240, 130, 5, '#38a07e'); rect(0, 240, 130, 1, '#8df0b0');
  for (let i = 0; i < 33; i++) rect(i * 4, 245, 2, 2 + (i * 7) % 4, '#1f6b62');
  for (let i = 0; i < 40; i++) rect(r() * 125, 252 + r() * 34, 4, 2, i % 2 ? '#663a62' : '#38203f');
}
function tide() { // world 2: a drowned clock tower
  sky(80, 0, 140, 240, ['#7de8d8', '#45c8c8', '#2a9dba', '#2277a2', '#1f5688', '#1c3c6c', '#1a2852']);
  for (let i = 0; i < 4; i++) poly([[100 + i * 30, 0], [110 + i * 30, 0], [94 + i * 26, 190], [74 + i * 26, 190]], ['#5cd4cf', '#37b0c2'][i % 2]);
  sky(80, 96, 140, 144, ['#2277a2', '#1f5688', '#1c3c6c', '#1a2852']);
  poly([[126, 240], [130, 112], [148, 92], [166, 112], [170, 240]], '#173a63'); disc(148, 128, 13, 13, '#2f86a6'); disc(148, 128, 10, 10, '#bff7e4');
  for (let y = 152; y < 236; y += 16) { rect(136, y, 7, 9, '#0f2547'); rect(153, y, 7, 9, '#0f2547'); }
  for (const [x, h, c] of [[108, 30, '#ff7d8f'], [118, 20, '#ffb25e'], [184, 34, '#e65fae'], [174, 18, '#ff7d8f']]) {
    line(x, 240, x, 240 - h, 4, c); line(x, 240 - h * 0.5, x - 7, 240 - h * 0.8, 3, c); line(x, 240 - h * 0.35, x + 7, 240 - h * 0.7, 3, c); disc(x, 240 - h, 3, 3, '#ffe0d0');
  }
  rect(80, 240, 140, 48, '#1d3f66'); rect(80, 240, 140, 4, '#e8d59a'); rect(80, 240, 140, 1, '#fff6cf');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { rect(80 + i * 16 + (r % 2) * 8, 246 + r * 11, 14, 9, '#2a5b85'); rect(80 + i * 16 + (r % 2) * 8, 246 + r * 11, 14, 1, '#4b8db0'); }
}
function mesa() { // world 3: a desert at high noon that never left dusk
  sky(180, 0, 332, 240, ['#3a1c5a', '#6a2468', '#a5316a', '#d94f5c', '#f47b4c', '#ffab4f', '#ffd76e']);
  disc(474, 128, 30, 30, '#ffe58a'); disc(474, 128, 25, 25, '#fff5bd');
  for (let i = 0; i < 5; i++) rect(440, 128 + i * 6, 70, 1 + i * 0.7, '#f9954e');
  poly([[180, 240], [184, 148], [206, 146], [210, 172], [222, 240]], '#8d3560');
  poly([[430, 240], [446, 172], [452, 170], [486, 170], [494, 196], [512, 200], [512, 240]], '#a5406a'); rect(452, 170, 34, 2, '#e8746a');
  poly([[180, 240], [180, 212], [240, 222], [420, 216], [512, 222], [512, 240]], '#6d2a55');
  rect(180, 240, 332, 48, '#a84a3e'); rect(180, 240, 332, 4, '#ffb45c'); rect(180, 240, 332, 1, '#ffe6a0');
  const r = rng(9);
  for (let i = 0; i < 90; i++) rect(184 + r() * 325, 248 + r() * 38, 3 + r() * 7, 2, i % 2 ? '#c65f45' : '#823440');
  for (const [x, h] of [[494, 34], [470, 20]]) { rect(x - 3, 240 - h, 6, h, '#2f6b55'); rect(x - 2, 240 - h, 1, h, '#66b57a'); rect(x - 10, 240 - h * 0.6, 7, 3, '#2f6b55'); rect(x - 10, 240 - h * 0.85, 3, h * 0.3, '#2f6b55'); }
}

function building() { // the workshop: one enormous cartridge
  poly([[208, 240], [208, 74], [218, 62], [218, 48], [446, 48], [446, 62], [456, 74], [456, 240]], '#2c1c46');
  poly([[211, 240], [211, 76], [221, 64], [221, 51], [443, 51], [443, 64], [453, 76], [453, 240]], '#6d4f9c');
  poly([[211, 240], [211, 76], [221, 64], [221, 51], [226, 51], [226, 66], [216, 78], [216, 240]], '#a184d0');
  rect(221, 51, 222, 3, '#c6aef0');
  rect(448, 78, 5, 162, '#4c3478');
  for (let i = 0; i < 11; i++) for (const x of [220, 433]) { rect(x, 82 + i * 8, 11, 4, '#4c3478'); rect(x, 86 + i * 8, 11, 1, '#a184d0'); }
  rect(238, 60, 188, 92, '#2c1c46'); rect(240, 62, 184, 88, '#ffcf5a');
  // Workshop windows.
  for (const x of [240, 292]) {
    rect(x - 2, 166, 44, 42, '#2c1c46'); rect(x, 168, 40, 38, '#ffb84d'); rect(x, 168, 40, 9, '#ffe39a');
    rect(x, 192, 40, 2, '#7a3d2e'); for (let i = 0; i < 5; i++) rect(x + 2 + i * 8, 183, 5, 9, ['#d8456f', '#3fa7b5', '#6a4fb0', '#e9e0f5', '#3f8f5a'][(i + x) % 5]);
    rect(x + 19, 168, 2, 38, '#2c1c46'); rect(x - 4, 208, 48, 4, '#a184d0');
  }
  poly([[334, 156], [398, 156], [404, 165], [328, 165]], '#e23d6d'); for (let i = 0; i < 6; i++) poly([[338 + i * 11, 156], [343 + i * 11, 156], [342 + i * 12, 165], [336 + i * 12, 165]], '#fff0d8');
  rect(340, 165, 52, 75, '#2c1c46');
  // Brass contacts along the foot.
  for (let x = 214; x < 450; x += 9) if (x < 332 || x > 392) { rect(x, 222, 6, 18, '#b27a24'); rect(x, 222, 5, 17, '#f3c74a'); rect(x + 1, 222, 1, 17, '#fff0a8'); }
  // The slot she feeds.
  rect(394, 192, 19, 24, '#2c1c46'); rect(396, 194, 15, 20, '#8b7ba6'); rect(398, 201, 11, 4, '#120a20');
}
function door() {
  rect(0, 0, 44, 72, '#8b5a34'); for (let y = 0; y < 72; y += 9) { rect(0, y, 44, 1, '#d79a5a'); rect(0, y + 8, 44, 1, '#54301f'); }
  rect(0, 0, 3, 72, '#59617e'); rect(41, 0, 3, 72, '#59617e'); ring(22, 34, 14, 14, 3, '#f3c74a');
  for (let i = 0; i < 4; i++) line(22 - Math.cos(i * 0.785) * 12, 34 - Math.sin(i * 0.785) * 12, 22 + Math.cos(i * 0.785) * 12, 34 + Math.sin(i * 0.785) * 12, 2, '#d59a32'); disc(22, 34, 4, 4, '#fff0a8');
}

function hall() {
  sky(0, 0, W, 188, ['#10162e', '#162140', '#202b4c', '#31365a']);
  for (let x = 0; x < W; x += 32) { rect(x, 0, 1, 188, '#1d102f'); rect(x + 1, 0, 1, 188, '#374269'); }
  rect(0, 148, W, 40, '#33204c'); rect(0, 148, W, 2, '#8a5ab0'); for (let x = 8; x < W; x += 32) { rect(x, 155, 18, 26, '#281739'); rect(x, 181, 18, 1, '#374269'); }
  rect(0, 0, W, 9, '#5d3524'); rect(0, 8, W, 2, '#c07a44'); for (let x = 20; x < W; x += 94) rect(x, 0, 8, 16, '#7d4a30');
  // Shelves of finished cartridges.
  const cols = ['#d8456f', '#3fa7b5', '#6a4fb0', '#e9e0f5', '#3f8f5a', '#f3a63c'];
  for (const x0 of [76, 364]) {
    rect(x0, 112, 74, 33, '#1d102f');
    for (const y of [126, 142]) { rect(x0 - 2, y, 78, 3, '#a8683c'); for (let i = 0; i < 9; i++) { const c = cols[(i * 5 + y + x0) % 6]; rect(x0 + 1 + i * 8, y - 11, 7, 11, c); rect(x0 + 2 + i * 8, y - 9, 5, 5, '#fff3dc'); } }
  }
  // Doorway, then the floor in rough perspective.
  rect(19, 146, 54, 102, '#a8683c'); rect(21, 148, 50, 100, '#5d3524');
  rect(0, 188, W, 100, '#6b3c3a');
  const ys = [188, 194, 202, 213, 227, 245, 267, 288];
  for (let i = 0; i < 7; i++) for (let j = -12; j < 12; j++) {
    const f = (y) => 0.5 + (y - 188) / 90, a = ys[i], b = ys[i + 1];
    poly([[256 + j * 40 * f(a), a], [256 + (j + 1) * 40 * f(a), a], [256 + (j + 1) * 40 * f(b), b], [256 + j * 40 * f(b), b]], (i + j) & 1 ? '#7d4742' : '#5b3138');
    line(256 + j * 40 * f(a), a, 256 + (j + 1) * 40 * f(a), a, 1, '#93584a');
  }
  rect(17, 146, 2, 102, '#3a2028');
  rect(0, 186, W, 3, '#1d102f');
  // The big screen's frame and the machine under it.
  rect(154, 22, 204, 120, '#160b26'); rect(156, 24, 200, 116, '#a8683c'); rect(158, 26, 196, 112, '#160b26');
  rect(196, 154, 120, 26, '#160b26'); rect(198, 150, 116, 28, '#d9cfe6'); rect(198, 150, 116, 3, '#fff'); rect(198, 168, 116, 10, '#8b7ba6');
  rect(236, 153, 40, 5, '#160b26'); for (const x of [206, 292]) { rect(x, 172, 12, 3, '#4c3478'); }
}

function makeLogo() {
  const w = 1000, h = 290, mk = (fill, glow) => {
    const c = canvas(w, h), g = c.getContext('2d');
    if (glow) { g.shadowColor = '#ffac44'; g.shadowBlur = 24; }
    if (typeof fill === 'function') fill(g); else drawOmarchyLogo(g, w / 2, h / 2, 900, fill);
    return c;
  };
  L.logo = mk((g) => {
    drawOmarchyLogo(g, w / 2, h / 2 + 18, 900, '#3a0f5c');
    g.shadowBlur = 0;
    for (let i = 17; i > 0; i -= 2) drawOmarchyLogo(g, w / 2, h / 2 + i, 900, i > 9 ? '#5b1a7a' : '#8c2590');
    const f = g.createLinearGradient(0, 40, 0, 250);
    [['#fffbe0', 0], ['#ffe05a', 0.25], ['#ff9a3d', 0.49], ['#f4772a', 0.5], ['#ff9834', 0.7], ['#ffe898', 1]].forEach(([c, p]) => f.addColorStop(p, c));
    drawOmarchyLogo(g, w / 2, h / 2, 900, f);
  }, true);
  L.shine = mk('#ffffff', false);
}

export async function setup() {
  setupCast();
  live = canvas(); tv = canvas(192, 108);
  const [a, b, c] = [orchard, tide, mesa].map((f) => on(canvas(), f));
  L.sky = on(canvas(), (g) => {
    for (let y = 0; y < H; y++) {
      const p = edge(SEAMS[0], y), q = edge(SEAMS[1], y);
      g.drawImage(a, 0, y, p, 1, 0, y, p, 1); g.drawImage(b, p, y, q - p, 1, p, y, q - p, 1); g.drawImage(c, q, y, W - q, 1, q, y, W - q, 1);
    }
  });
  L.building = on(canvas(), building);
  L.door = on(canvas(44, 72), door);
  L.hall = on(canvas(), hall);
  makeLogo();
  // Soft light and the CRT finish are smooth, not pixelled.
  L.glow = on(canvas(640, 360), (g) => {
    const f = g.createRadialGradient(320, 100, 60, 320, 130, 330);
    f.addColorStop(0, 'rgba(255,162,89,.23)'); f.addColorStop(0.5, 'rgba(68,94,167,.13)'); f.addColorStop(1, 'rgba(90,40,160,0)');
    g.fillStyle = f; g.fillRect(0, 0, 640, 360);
  });
  L.crt = on(canvas(1280, 720), (g) => {
    const v = g.createRadialGradient(640, 360, 380, 640, 360, 800);
    v.addColorStop(0, 'rgba(12,4,28,0)'); v.addColorStop(1, 'rgba(12,4,28,.55)');
    g.fillStyle = v; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(12,4,28,.025)'; for (let y = 0; y < 720; y += 3) g.fillRect(0, y, 1280, 1);
  });
}

const paint = (ctx, fn) => { on(live, fn); blit(ctx, live); };

export function drawBackground(ctx, s) {
  const t = s.t, cx = s.char.x / PX;
  blit(ctx, L.sky);
  paint(ctx, () => {
    // Orchard: lantern fruit, and paper kites on the wind.
    for (const [x, y, i] of [[8, 172, 0], [26, 178, 1], [61, 156, 2], [80, 160, 3], [71, 150, 4]]) {
      const q = Math.sin(t * 2 + i) * 2; line(x, y - 6, x + q, y, 1, '#7d4a5c'); disc(x + q, y + 3, 4, 4, '#ff9a3d'); disc(x + q, y + 3, 2, 2, '#fff0a8');
    }
    for (const [x, y, c] of [[58, 60, '#ff5c8a'], [84, 96, '#5fe0c8']]) {
      const a = x + Math.sin(t * 1.1 + x) * 5, b = y + Math.cos(t * 1.7 + x) * 4;
      poly([[a, b - 9], [a + 6, b], [a, b + 8], [a - 6, b]], c); line(a, b - 8, a, b + 7, 1, '#fff3dc');
      for (let i = 1; i < 7; i++) rect(a - i * 2 + Math.sin(t * 5 - i) * 2, b + 8 + i * 3, 2, 2, i % 2 ? c : '#fff3dc');
    }
    // Drowned tower: the clock runs backwards, jellyfish and bubbles rise.
    line(148, 128, 148 + Math.sin(-t * 1.5) * 8, 128 - Math.cos(-t * 1.5) * 8, 1, '#173a63'); line(148, 128, 148 + Math.sin(-t * 0.3) * 5, 128 - Math.cos(-t * 0.3) * 5, 2, '#173a63');
    for (const [x, y] of [[118, 74], [180, 100]]) {
      const b = y + Math.sin(t * 2 + x) * 5; disc(x, b, 8, 6, '#f7a8e0'); rect(x - 8, b + 1, 17, 6, '#2277a2'); disc(x - 2, b - 2, 3, 2, '#fff');
      for (let i = -2; i < 3; i++) line(x + i * 3, b + 1, x + i * 3 + Math.sin(t * 4 + i) * 2, b + 11, 1, '#f7a8e0');
    }
    const r = rng(3);
    for (let i = 0; i < 16; i++) { const x = 108 + r() * 76, v = 18 + r() * 20, y = 238 - ((t * v + r() * 230) % 230); ring(x + Math.sin(t * 3 + i) * 2, y, 2, 2, 1, '#c9fff2'); }
    // The tears between worlds flare as she rolls through.
    for (const m of SEAMS) {
      const hot = clamp(1 - Math.abs(cx - m) / 26);
      for (let y = 0; y < H; y += 3) { const on2 = ((y / 3 + Math.floor(t * 12)) % 5) < 2 + hot * 3; if (on2) rect(edge(m, y) - 1 - hot * 2, y, 2 + hot * 4, 3, hot > 0.2 ? '#ffffff' : '#ffe9a8'); }
    }
    // Tumbleweed.
    const w = 512 - ((t * 34) % 90); ring(w, 233 - Math.abs(Math.sin(t * 4)) * 7, 6, 6, 1, '#7a3d2e'); line(w - 4, 230, w + 4, 236, 1, '#7a3d2e');
  });
}

export function drawBuilding(ctx, s) {
  const t = s.t;
  blit(ctx, L.building);
  paint(ctx, (g) => {
    // The label is alive: every hero in the shop's catalogue marches past.
    g.save(); g.beginPath(); g.rect(242, 64, 180, 84); g.clip();
    sky(242, 64, 180, 84, ['#2b1a5e', '#4a2580', '#8a2f92', '#d64a86', '#ff8a6a']);
    for (let i = 0; i < 8; i++) { const x = 242 + ((i * 34 - t * 14) % 272 + 272) % 272 - 34; poly([[x, 140], [x + 18, 108 + (i % 3) * 7], [x + 38, 140]], '#5b2a78'); }
    rect(242, 137, 180, 11, '#2b1a5e'); for (let i = 0; i < 14; i++) rect(242 + ((i * 16 - t * 30) % 224 + 224) % 224 - 16, 137, 8, 3, '#5fe0c8');
    for (let i = 0; i < 4; i++) hero(i, 242 + ((i * 56 + 24 + t * 16) % 224) - 22, 137 - Math.abs(Math.sin(t * 5 + i * 1.3)) * 4, { t, up: Math.max(0, Math.sin(t * 2.5 + i * 1.6)) });
    g.restore();
    const n = 'CARTWRIGHT', x = 332 - textW(n, 4) / 2;
    rect(x - 7, 53, textW(n, 4) + 14, 30, '#2c1c46'); rect(x - 5, 55, textW(n, 4) + 10, 26, '#1a0f30');
    text(n, x + 1, 59, 4, '#8c2560'); text(n, x, 58, 4, '#ffe05a');
    // Slot lamp: red, then green and flashing once it's fed.
    const fed = t > 4.45; rect(400, 197, 7, 2, fed ? '#7dff9a' : '#ff4f5e');
    if (fed) { rect(400, 199, 7, 4, '#d9cfe6'); }
    const wave = progress(t, 4.45, 5.1);
    if (wave > 0 && wave < 1) for (let i = 0; i < 26; i++) { const bx = 214 + i * 9; if ((bx < 332 || bx > 392) && Math.abs(Math.abs(bx - 366) / 150 - wave) < 0.14) rect(bx, 221, 6, 18, '#fffbe0'); }
  });
}

export function drawDoor(ctx, s) {
  const o = s.door.open, t = s.t;
  paint(ctx, (g) => {
    g.beginPath(); g.rect(344, 168, 44, 72); g.clip();
    sky(344, 168, 44, 72, ['#ffb84d', '#ffd070', '#ffe39a', '#fff5cf']);
    for (let i = 0; i < 4; i++) ring(366, 204, ((i * 9 + t * 14) % 36) + 2, ((i * 14 + t * 22) % 56) + 2, 2, '#fff8dc');
    rect(344, 232, 44, 8, '#e08a45'); rect(344, 232, 44, 1, '#fff5cf');
    g.drawImage(L.door, 344, Math.round(168 - 66 * o));
  });
  if (o > 0) { // light spills over the step
    ctx.globalAlpha = 0.45 * o; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.moveTo(860, 600); ctx.lineTo(970, 600); ctx.lineTo(1030, 690); ctx.lineTo(800, 690); ctx.fill();
  }
}

export function drawClassroom(ctx, s) {
  const t = s.t, q = s.projector.time, on2 = s.projector.on;
  blit(ctx, L.hall);
  paint(ctx, (g) => {
    // Two portholes on worlds still being built.
    for (const [x, k] of [[113, 0], [401, 1]]) {
      disc(x, 66, 37, 37, '#160b26'); disc(x, 66, 35, 35, '#c07a44');
      g.save(); g.beginPath(); g.rect(x - 32, 34, 64, 64); g.clip();
      disc(x, 66, 31, 31, k ? '#d94f5c' : '#1f5688');
      if (!k) {
        disc(x, 48, 23, 10, '#2a9dba'); disc(x, 88, 21, 8, '#e8d59a');
        for (let i = 0; i < 4; i++) { const a = x - 24 + ((i * 17 + t * (6 + i)) % 48), b = 56 + i * 8; disc(a, b, 4, 2.5, ['#ff7d8f', '#ffe05a', '#f7a8e0', '#ffb25e'][i]); poly([[a - 4, b], [a - 8, b - 3], [a - 8, b + 3]], '#fff3dc'); }
        for (let i = 0; i < 6; i++) rect(x - 18 + i * 7, 88 - ((t * 14 + i * 19) % 46), 2, 2, '#c9fff2');
      } else {
        disc(x + 6, 62, 12, 12, '#ffe58a'); poly([[x - 28, 82], [x - 20, 62], [x - 6, 62], [x, 82]], '#8d3560'); disc(x, 88, 22, 8, '#ffb45c');
        const a = x + Math.sin(t) * 13, b = 52 + Math.sin(t * 2.3) * 4; poly([[a - 8, b], [a, b - 7], [a + 8, b], [a, b + 7]], '#5fe0c8'); line(a, b + 7, a - 5, b + 20, 1, '#fff3dc');
      }
      g.restore(); ring(x, 66, 33, 33, 2, '#5d3524'); disc(x - 13, 47, 5, 3, '#ffffff');
    }
    // Classroom door, a shutter like the one outside.
    g.save(); g.beginPath(); g.rect(24, 152, 44, 96); g.clip();
    sky(24, 152, 44, 96, ['#ffb84d', '#ffd070', '#ffe39a', '#fff5cf']);
    const dy = Math.round(-88 * s.classroomDoor.open); g.drawImage(L.door, 0, 0, 44, 72, 24, 152 + dy, 44, 72); g.drawImage(L.door, 0, 45, 44, 27, 24, 221 + dy, 44, 27);
    g.restore();
    // The next cartridge slides into the machine just before the screen wakes.
    const drop = easeInOut(progress(t, 9.9, 10.45)); g.save(); g.beginPath(); g.rect(230, 138, 52, 17); g.clip(); cart(256, lerp(134, 153, drop), 1.8, '#ff5c8a'); g.restore();
    rect(209, 159, 5, 3, on2 ? '#7dff9a' : '#ff4f5e'); for (let i = 0; i < 5; i++) rect(284 + i * 5, 160, 3, 3, on2 && Math.floor(t * 8 + i * 2) % 3 ? '#ffe05a' : '#8b7ba6');
    // Desks, each with a controller of our own devising: a crank and two keys.
    s.layout.classroom.desks.forEach((d, i) => {
      const x = d.x / PX; rect(x - 25, 207, 50, 5, '#c07a44'); rect(x - 25, 207, 50, 1, '#ffc98a'); rect(x - 25, 212, 50, 11, '#7a4530'); rect(x - 23, 223, 3, 20, '#4a2830'); rect(x + 20, 223, 3, 20, '#4a2830');
      rect(x + 12, 203, 11, 4, HEROES[i % 4].col); rect(x + 14, 201, 2, 2, '#fff'); rect(x + 20, 200, 1, 3, '#160b26');
    });
  });
  // Classmates, backs to us. Each one takes the reveal in their own time.
  [0, 1, null, 2, 3].forEach((h, i) => {
    if (h === null) return;
    const d = s.layout.classroom.desks[i], lag = 0.15 + Math.abs(i - 2) * 0.12;
    const wow = on2 ? easeOut(progress(q, lag, lag + 0.25)) * (1 - progress(q, 2.1, 2.6)) : 0;
    // They lean round to watch her pass.
    const near = s.char.pose === 'walk' ? clamp(1 - Math.abs(s.char.x - d.x) / 110) : 0;
    drawHero(ctx, h, d.x, d.y, { behind: near < 0.35, t: t + i, up: Math.max(wow * (0.6 + 0.4 * Math.sin(q * 9 + i)), near * 0.8), jump: wow * Math.abs(Math.sin(q * 9 + i)) * 6, light: on2 ? '#ffe5a8' : '#c98a7a' });
  });
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen, q = s.projector.time, t = s.t;
  if (!s.projector.on) {
    ctx.fillStyle = '#1a1230'; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    on(tv, () => { for (let i = 0; i < 9; i++) poly([[i * 30 - 40, 108], [i * 30 + 20, 0], [i * 30 + 26, 0], [i * 30 - 34, 108]], '#21183c'); if (Math.floor(t * 2) % 2) text('INSERT CART', 96 - textW('INSERT CART', 2) / 2, 49, 2, '#6d4f9c'); });
    blit(ctx, tv, sc.x, sc.y); return;
  }
  on(tv, () => {
    sky(0, 0, 192, 72, ['#140a3a', '#251058', '#242056', '#293a72', '#326493', '#55b6bf']);
    const r = rng(12); for (let i = 0; i < 40; i++) if ((i + Math.floor(t * 5)) % 7) rect(r() * 192, r() * 46, 1, 1, '#fff3dc'); else { r(); r(); }
    // Receding floor tiles, locked to the projector clock.
    rect(0,72,192,36,'#191535');
    for(let j=-10;j<=10;j++) line(96+j*6,72,96+j*26,108,1,'#53448d');
    for(let j=0;j<7;j++){
      const u=((j+q*1.6)%7)/7;
      rect(0,72+36*u*u,192,1,'#7562ac');
    }
    rect(0, 71, 192, 1, '#fff3dc');
  });
  blit(ctx, tv, sc.x, sc.y);
  // The logo falls in as ten blocks and locks together, then catches the light.
  ctx.save();
  ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  const lw = 450, lh = lw * 0.29, lx = sc.x + (sc.w - lw) / 2, ly = sc.y + 42 + Math.sin(q * 2) * 3 * progress(q, 0.6, 1.2);
  for (let i = 0; i < 10; i++) {
    const p = progress(q, 0.04 + i * 0.022, 0.24 + i * 0.022), y = p < 1 ? -190 * (1 - p * p) : -Math.sin(Math.PI * progress(q, 0.24 + i * 0.022, 0.4 + i * 0.022)) * 9;
    ctx.drawImage(L.logo, i * 100, 0, 100, 290, lx + i * 45, ly + y, 45.3, lh);
  }
  const sweep = ((q - 0.7) % 1.6) / 0.5;
  if (q > 0.7 && sweep < 1) {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 10; i++) { const x = clamp(sweep * 1150 - 80 - i * 9, 0, 960); ctx.drawImage(L.shine, x, i * 29, 40, 29, lx + x * 0.45, ly + i * 13.05, 18, 13.1); }
    ctx.globalAlpha = 1;
  }
  const flash = 1 - progress(q, 0, 0.18);
  if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = '#fffbe0'; ctx.fillRect(sc.x, sc.y, sc.w, sc.h); }
  ctx.restore();
}

export function drawCharacter(ctx, s) {
  if (s.scene === 'classroom' && s.projector.on) { // the screen lights the room, not the screen
    const sc = s.layout.classroom.screen;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1280, 720); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85 + 0.15 * Math.sin(s.t * 9);
    ctx.drawImage(L.glow, 0, 0, 1280, 720); ctx.restore();
  }
  // Ground shadow.
  if (s.char.pose !== 'enter') { ctx.fillStyle = 'rgba(20,8,36,.4)'; for (let i = 0; i < 3; i++) ctx.fillRect(s.char.x - 40 + i * 5, s.char.y - 2.5 + i * 2.5, 80 - i * 10, 2.5); }
  drawPella(ctx, s);
}

export function drawForeground(ctx, s) {
  const t = s.t;
  if (s.scene === 'exterior') paint(ctx, () => {
    // Golden wood-screws hang over the road and pop as she reaches them.
    for (let i = 0; i < 8; i++) {
      const x = 22 + i * 38, p = (s.char.x / PX - x + 6) / 34, y = 164 - (i % 2) * 8 + Math.sin(t * 4 + i) * 2;
      if (p < 0) { const w = Math.abs(Math.cos(t * 5 + i)) * 4 + 1; rect(x - w, y - 5, w * 2, 3, '#fff0a8'); rect(x - 1, y - 2, 2, 8, '#f3c74a'); rect(x - 2, y, 4, 1, '#b27a24'); rect(x - 2, y + 3, 4, 1, '#b27a24'); }
      else if (p < 1) for (let a = 0; a < 8; a++) rect(x + Math.cos(a * 0.785) * 15 * easeOut(p), y + Math.sin(a * 0.785) * 15 * easeOut(p), 2, 2, a % 2 ? '#fff' : '#ffe05a');
    }
    // Dust off the rim, coloured by the world underneath.
    if (s.char.pose === 'run') for (let i = 1; i < 10; i++) {
      const born = Math.floor(s.char.distance / 28) - i, x = (born * 28 - 60) / PX, age = (s.char.distance / 28 - born) / 10;
      if (x < 0) continue;
      const c = x < SEAMS[0] ? '#8df0b0' : x < SEAMS[1] ? '#c9fff2' : '#ffd98a'; rect(x - 6, 238 - age * (8 + (born % 3) * 4), 3 * (1 - age) + 1, 3 * (1 - age) + 1, c);
    }
    drawShot(s);
    const f = progress(t, 4.45, 4.75); if (f > 0 && f < 1) for (let a = 0; a < 10; a++) rect(SLOT.x + Math.cos(a * 0.63) * 18 * f, SLOT.y + Math.sin(a * 0.63) * 18 * f, 2, 2, a % 2 ? '#7dff9a' : '#fff');
  });
  else if (s.projector.on && s.projector.time < 2.4) paint(ctx, () => {
    // Confetti from both wings. It stays clear of the screen.
    const r = rng(21), q = s.projector.time;
    for (let i = 0; i < 70; i++) {
      const left = i % 2, x = (left ? 20 : 492) + (left ? 1 : -1) * r() * 105 * easeOut(clamp(q / 0.9)), y = 250 - (150 + r() * 90) * q + 105 * q * q, c = r();
      rect(x + Math.sin(q * 7 + i) * 3, y, 3, 2, ['#ffe05a', '#5fe0c8', '#ff5c8a', '#fff3dc'][Math.floor(c * 4)]);
    }
  });
}

export function drawOverlay(ctx) { ctx.drawImage(L.crt, 0, 0); }
