// hall.js: the classroom half of the scene (6.5 to 15s). She glides in past her
// classmates, leaps, spins and drops onto her stool. Then the projector wakes
// up, the neon owl flies out of it and bursts into the Omarchy logo.
//
// Everything is worked out from s, so any moment can be drawn in any order.

import { lerp, clamp, progress, easeInOut, easeOut, easeIn, rng, drawOmarchyLogo } from '../../engine/helpers.js';
import { canvas, unpack, soft, hash, flicker, pulse, glow, rays, drawSkater, drawingAt, wheelTrails, ring, lens, flap, measureWings, shadow } from './cast.js';
import { getMist, getCorridor } from './street.js';

const FLOOR = 620, SEAT = 700, DOOR = { x: 60, y: 380, w: 110, h: 240 };
const SPIN = 9.2, LAND = 9.86, ON = 10.5; // she takes off, she lands, the projector starts
const MATES = [340, 520, 880, 1060], MW = 232, MH = 380, MPAD = 8;
const BOOT = 0.06, BURST = 0.4, SET = 0.8; // seconds after ON: owl appears, bursts, logo complete
let room, roomStill, show, showNear, full, half, litKey, owl, city, mates, mateSheets, mc, mg, mrims, desk, stool, props, bits, scr, small, tiny, floor, feather, wash, backdrop, logo, logoGlow, shine, shineG;

export async function setupHall({ loadImage, loadJSON }) {
  let info;
  [room, owl, city, desk, stool, props, info, bits] = await Promise.all([loadImage('img/hall-room.jpg').then(unpack), loadImage('img/owl-sign.jpg').then(unpack), loadImage('img/city.jpg').then(unpack), loadImage('img/desk.webp').then(unpack), loadImage('img/stool.webp').then(unpack), loadJSON('img/props.json'), loadJSON('img/mates.json'), loadJSON('img/owl-bits.json')]);
  mates = info.d;
  let rg; [roomStill, rg] = canvas(1280, 720, true); rg.imageSmoothingQuality = 'low'; rg.drawImage(room, 0, 0, 1280, 720);
  mateSheets = await Promise.all(Array.from({ length: info.sheets }, (_, i) => loadImage(`img/mates-${i}.webp`).then(unpack)));
  [mc, mg] = canvas(MW * 4, MH); // the four classmates side by side, at the size they were painted
  mrims = [0, 1].map(() => ({ key: -1, c: canvas(MW * 4, MH) }));
  scr = canvas(1280, 720, true); small = canvas(640, 360, true); small[1].imageSmoothingQuality = 'low'; // what the projector shows: full size for the dive, half before it
  tiny = canvas(320, 180); // the same again, for the reflection on the floor

  let g;
  floor = canvas(400, 123); // that reflection, rippled, two world pixels to one
  [feather, g] = canvas(400, 123); // what to rub out so it has no edges
  for (const [x0, x1] of [[0, 90], [400, 310]]) { const f = g.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, '#000'); f.addColorStop(0.35, 'rgba(0,0,0,0.75)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 400, 123); }
  { const f = g.createLinearGradient(0, 0, 0, 123); f.addColorStop(0, '#000'); f.addColorStop(0.12, 'rgba(0,0,0,0.1)'); f.addColorStop(0.4, 'rgba(0,0,0,0.2)'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, 400, 123); }
  [wash, g] = canvas(1240, 840); g.scale(2, 2); // the screen's light on the room
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(glow.m, 50, 30, 520, 360); g.globalAlpha = 0.4; g.drawImage(glow.c, 0, 10, 620, 400); g.globalAlpha = 0.5; g.drawImage(rays, 60, -40, 500, 500);
  // The room as it looks during the show: lights down, lit by the screen. Ready
  // made, so it's one picture to draw. The big one is for the dive.
  [showNear, show] = [2560, 1600].map((w) => {
    const [c, o] = canvas(w, w * 9 / 16, true); o.scale(w / 1280, w / 1280); o.drawImage(room, 0, 0, 1280, 720);
    o.globalAlpha = SHOW; o.fillStyle = '#070314'; o.fillRect(0, 0, 1280, 720);
    o.globalCompositeOperation = 'lighter'; o.globalAlpha = 0.4; o.drawImage(wash, 640 - 620, 205 - 420, 1240, 840); return c;
  });
  [backdrop, g] = canvas(1280, 720, true);
  g.fillStyle = '#060310'; g.fillRect(0, 0, 1280, 720);
  const [blurry, tg] = canvas(96, 54); tg.drawImage(city, 0, 0, 96, 54); // out-of-focus city
  g.globalAlpha = 0.5; g.drawImage(blurry, 0, 0, 1280, 560); g.globalAlpha = 1;
  let q = g.createLinearGradient(0, 250, 0, 560); q.addColorStop(0, 'rgba(6,3,16,0)'); q.addColorStop(1, 'rgba(6,3,16,1)'); g.fillStyle = q; g.fillRect(0, 0, 1280, 720);
  q = g.createRadialGradient(640, 360, 40, 640, 360, 620); q.addColorStop(0, 'rgba(190,40,200,0.42)'); q.addColorStop(0.5, 'rgba(60,40,170,0.22)'); q.addColorStop(1, 'rgba(6,3,16,0)'); g.fillStyle = q; g.fillRect(0, 0, 1280, 720);

  [logo, g] = canvas(1280, 360);
  q = g.createLinearGradient(0, 70, 0, 290); q.addColorStop(0, '#d6fcff'); q.addColorStop(0.42, '#f6dcff'); q.addColorStop(0.7, '#ff9df0'); q.addColorStop(1, '#ff5fdc');
  drawOmarchyLogo(g, 640, 180, 960, q);
  [logoGlow, g] = canvas(1280, 360);
  for (const [b, c] of [[70, '#ff2fd0'], [34, '#ff4fdc'], [14, '#ff9bee'], [5, '#7df6ff']]) { g.shadowBlur = b; g.shadowColor = c; drawOmarchyLogo(g, 640, 180, 960, c); }
  [shine, shineG] = canvas(1280, 360);
  // The parts of the projector's picture, and the same at half size for the
  // half-size screen: copying a picture at its own size is far quicker.
  full = { owl, backdrop, logo, logoGlow }; half = {};
  for (const k in full) { const [c, o] = canvas(full[k].width >> 1, full[k].height >> 1, k === 'backdrop'); o.drawImage(full[k], 0, 0, c.width, c.height); half[k] = c; }
  measureWings(full.owl); measureWings(half.owl);
}

// How bright the projector makes the room, 0 to 1.
const power = (t) => { const a = t - ON; if (a < 0) return 0; return a < 0.22 ? (Math.floor(a * 36) % 3 === 1 ? 0.2 : 0.85) : 1; };
const burst = (t) => Math.max(0, pulse(t, ON + BURST - 0.03, ON + BURST + 0.03, ON + BURST + 0.05, ON + BURST + 0.6));
const thump = (t) => progress(t, LAND - 0.01, LAND + 0.02) * Math.pow(1 - progress(t, LAND, LAND + 0.7), 2);
const SHOW = 0.42, dusk = (t) => SHOW * progress(t, 10.05, 10.45); // the lights go down for the show

export function drawClassroom(ctx, s) {
  const t = s.t, o = s.classroomDoor.open, P = power(t), D = dusk(t);
  const zoom = ctx.getTransform().a, ready = P === 1, dim = ready ? 1 - D : 1; // ready: the show's picture is already dark, so what's added to it is dimmed here
  ctx.drawImage(ready ? zoom > 1.4 ? showNear : show : zoom === 1 ? roomStill : room, 0, 0, 1280, 720); // at its exact size while the camera holds still

  // Rain on the windows.
  ctx.save(); ctx.beginPath(); ctx.rect(274, 50, 120, 162); ctx.rect(888, 50, 122, 162); ctx.clip();
  const r = rng(31); ctx.strokeStyle = `rgba(210,225,255,${0.3 * dim})`; ctx.lineWidth = 0.8; ctx.beginPath();
  for (let i = 0; i < 70; i++) { const x = (i % 2 ? 888 : 274) + r() * 124, y = 40 + (r() * 190 + t * (260 + r() * 260)) % 190, l = 8 + r() * 14; ctx.moveTo(x, y); ctx.lineTo(x - 1.5, y + l); }
  ctx.stroke(); ctx.restore();

  // The neon breathes, and jumps when she lands.
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, w, h, c, k] of [[168, 196, 150, 90, 'm', 1], [40, 150, 190, 110, 'c', 2], [350, 237, 260, 60, 'c', 3], [350, 405, 260, 60, 'c', 4], [936, 405, 260, 60, 'c', 5], [1160, 332, 70, 230, 'm', 6], [1250, 165, 150, 90, 'c', 7], [640, 24, 320, 70, 'm', 8], [526, 407, 110, 50, 'm', 9], [760, 407, 110, 50, 'm', 10]]) {
    ctx.globalAlpha = clamp((0.2 * flicker(t, k, 13, 0.04) + 0.5 * thump(t)) * (1 - D) * dim); ctx.drawImage(glow[c], x - w / 2, y - h / 2, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (D > 0 && !ready) { ctx.globalAlpha = D; ctx.fillStyle = '#070314'; ctx.fillRect(0, 0, 1280, 720); }
  ctx.globalAlpha = 1;

  // The door: its painted halves slide apart on a bright corridor.
  if (o > 0) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(59, 383); ctx.lineTo(168, 389); ctx.lineTo(168, 599); ctx.lineTo(59, 625); ctx.clip();
    ctx.drawImage(getCorridor(), DOOR.x - 14, DOOR.y - 10, DOOR.w + 28, DOOR.h + 20);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * o; ctx.drawImage(glow.c, 115 - 110, 490 - 150, 220, 300); ctx.globalAlpha = 0.6 * o; ctx.drawImage(glow.w, 115 - 60, 490 - 90, 120, 180); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const sl = 54 * easeInOut(o);
    ctx.drawImage(room, 116, 752, 114, 504, 58 - sl, 376, 57, 252); ctx.drawImage(room, 230, 752, 112, 504, 115 + sl, 376, 56, 252);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * o; ctx.drawImage(glow.c, 115 - 190, 610 - 60, 380, 150); ctx.globalAlpha = 0.3 * o; ctx.drawImage(glow.c, 115 - 150, 490 - 190, 300, 380);
    ctx.globalAlpha = 0.5 * o; ctx.save(); ctx.translate(115, 500); ctx.rotate(t * 0.12); ctx.drawImage(rays, -190, -190, 380, 380); ctx.restore();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // Projector light on the wall and the floor, and the picture mirrored in the floor.
  if (P > 0) {
    const sc = s.layout.classroom.screen, cx = sc.x + sc.w / 2;
    ctx.globalCompositeOperation = 'lighter';
    const w = clamp(((ready ? 0 : P) + 1.4 * burst(t)) / 2.5); ctx.globalAlpha = w; if (w > 0.005) soft(ctx, wash, cx - 620, 205 - 420, 1240, 840); // light and rays from the screen
    if (s.handoff < 1) { // after that the next scene covers the screen
      drawScreen(t - ON, screenFor(ctx));
      tiny[1].globalCompositeOperation = 'copy'; tiny[1].drawImage(screenFor(ctx)[0], 0, 0, 320, 180);
      const f = floor[1]; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, 400, 123);
      for (let y = 0; y < 123; y++) {
        const q = y / 123, w = 290 * (1 + q * 0.3);
        f.drawImage(tiny[0], 0, 178 - q * 170, 320, 1.5, 200 - w / 2 + (Math.sin(t * 2.2 + y * 0.22) + Math.sin(t * 3.7 + y * 0.61) * 0.5) * (0.4 + q * 2), y, w, 1);
      }
      f.globalCompositeOperation = 'destination-out'; f.drawImage(feather, 0, 0);
      ctx.globalAlpha = 0.75 * P * (1 - s.handoff); ctx.drawImage(floor[0], cx - 400, 474, 800, 246);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  classmates(ctx, t, P, D);
  // Her desk.
  const [dx, dy, dw, dh] = props.desk, jump = -3 * Math.sin(Math.PI * progress(t, LAND, LAND + 0.16));
  ctx.drawImage(desk, SEAT + dx, FLOOR + dy + jump, dw, dh);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * flicker(t, 21, 20, 0.05) + 0.4 * thump(t); ctx.drawImage(glow.c, SEAT - 37 - 60, FLOOR - 86 - 50, 120, 100);
}

function mateRow(t) { let a = 0, b = mates.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (mates[m].t <= t) a = m; else b = m - 1; } return mates[a].m; }
function classmates(ctx, t, P, D) {
  const row = mateRow(t), K = 1.1; // drawn a touch bigger than they were baked
  const dark = clamp(D * 1.3 - 0.06 * P), lit = [mates.findIndex((m) => m.m === row), dark, P, burst(t)].join();
  if (lit !== litKey) { // only when they or the light have changed
    litKey = lit;
    mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.clearRect(0, 0, MW * 4, MH);
    row.forEach((m, i) => { const [q, x, y, w, h] = m.r; mg.drawImage(mateSheets[q], x, y, w, h, i * MW + MPAD, MPAD, w, h); });
    mg.globalCompositeOperation = 'source-atop';
    if (dark > 0) { mg.fillStyle = `rgba(8,4,24,${dark})`; mg.fillRect(0, 0, MW * 4, MH); }
    if (P > 0) { const g = mg.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, `rgba(255,120,230,${0.1 * P + 0.12 * burst(t)})`); g.addColorStop(1, 'rgba(120,220,255,0)'); mg.fillStyle = g; mg.fillRect(0, 0, MW * 4, MH); }
  }
  // Draws one of the side-by-side canvases into the room, each in their seat.
  const place = (src, up = 1) => row.forEach((m, i) => {
    const [, , , w, h] = m.r, [bx, by, bw, bh] = m.b, k = bw / w * K, late = LAND + Math.abs(MATES[i] - SEAT) / 2600, hop = -2.6 * Math.sin(Math.PI * progress(t, late, late + 0.17));
    if (up > 0) ctx.drawImage(src, i * MW, 0, w + MPAD * 2, h + MPAD * 2, MATES[i] + bx * K - MPAD * k, FLOOR + by * K + hop - MPAD * k, (w + MPAD * 2) * k, (h + MPAD * 2) * k);
    else ctx.drawImage(src, i * MW, h * 0.45, w + MPAD * 2, h * 0.55 + MPAD, MATES[i] + bx * K - MPAD * k, FLOOR + (by + bh * 0.45) * K - MPAD * k, (w + MPAD * 2) * k, (h * 0.55 + MPAD) * k);
  });
  // Shadows and a soft reflection on the wet floor.
  for (const x of MATES) { shadow(ctx, x, FLOOR - 1, 168, 26, 0.75); shadow(ctx, x, FLOOR - 1, 110, 10, 0.6); }
  ctx.save(); ctx.globalAlpha = 0.26; ctx.translate(0, FLOOR * 2 + 2); ctx.scale(1, -1); place(mc, 0); ctx.restore();
  if (P > 0) { // light from the screen in front of them
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 * P + 0.2 * burst(t);
    for (const x of MATES) ctx.drawImage(x < 640 ? glow.m : glow.c, x - 90, FLOOR - 190, 180, 190);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1; place(mc);
  ctx.globalCompositeOperation = 'lighter';
  if (D < 0.3) { ctx.globalAlpha = 0.28 * (1 - D * 3); if (ctx.globalAlpha > 0.01) place(mc); } // a little brighter before the show
  if (D > 0) [[-2, 2, '#ff8fea'], [2, 2, '#7de9ff']].forEach(([dx, dy, col], i) => {
    const R = mrims[i], [c, q] = R.c, key = mates.findIndex((m) => m.m === row); // outlines only change when the drawing does
    if (R.key !== key) {
      R.key = key; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, MW * 4, MH); q.drawImage(mc, 0, 0);
      q.globalCompositeOperation = 'destination-out'; q.drawImage(mc, dx, dy);
      q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.fillRect(0, 0, MW * 4, MH);
    }
    ctx.globalAlpha = clamp(0.2 * D + 0.42 * P + 0.25 * burst(t)); place(c);
  });
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// THE SCREEN. Drawn once per frame on its own canvas; the floor mirrors it.

function drawOwl(g, img, cx, cy, W, beat, alpha) {
  g.globalAlpha = alpha; flap(g, img, cx, cy, W, (k) => (-beat * 0.2 * k * k - 0.03 * k) * W);
}

// Half size is sharp enough until the camera dives in.
const screenFor = (ctx) => (ctx.getTransform().a * 480 > 700 ? scr : small);

function drawScreen(tt, [c, g]) {
  const { owl, backdrop, logo, logoGlow } = c.width < 1280 ? half : full;
  g.save(); g.scale(c.width / 1280, c.width / 1280);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(backdrop, 0, 0, 1280, 720);
  g.globalCompositeOperation = 'lighter';
  // A floor of light rushing towards us.
  const speed = tt * 0.9 + 1.4 * easeOut(clamp(tt / 1)), hz = 520; g.strokeStyle = '#ff4fdc'; g.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) { const z = ((i / 12 + speed * 0.28) % 1), y = hz + 200 * z * z * z + 6 * z; g.globalAlpha = 0.5 * z; g.beginPath(); g.moveTo(0, y); g.lineTo(1280, y); g.stroke(); }
  g.strokeStyle = '#46dcff'; g.globalAlpha = 0.2; g.beginPath(); for (let i = -14; i <= 14; i++) { g.moveTo(640 + i * 34, hz); g.lineTo(640 + i * 190, 720); } g.stroke();

  const logoIn = progress(tt, SET - 0.08, SET + 0.12), boom = pulse(tt, BURST - 0.02, BURST + 0.03, BURST + 0.04, BURST + 0.5);
  // Behind the logo the owl stays as a huge ghost, wings beating slowly.
  const ghost = progress(tt, SET, SET + 0.6); if (ghost > 0) drawOwl(g, owl, 640, 350, 1240, Math.sin(tt * 2.1), 0.42 * ghost);
  // It comes flying at us out of the dark.
  if (tt > BOOT && tt < BURST + 0.06) {
    const p = progress(tt, BOOT, BURST), W = lerp(150, 1280, easeIn(p) * 0.75 + p * 0.25);
    g.globalAlpha = 0.5 * p; g.drawImage(glow.m, 640 - W * 0.6, 360 - W * 0.4, W * 1.2, W * 0.8);
    drawOwl(g, owl, 640, lerp(300, 360, p), W, Math.sin(tt * 19), clamp(p * 4) * (1 - progress(tt, BURST, BURST + 0.06)));
  }
  // The neon tubes of the logo, still off, then lit.
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.16 * progress(tt, 0.05, 0.2) * (1 - logoIn); g.drawImage(logo, 0, 180, 1280, 360); g.globalCompositeOperation = 'lighter';
  if (tt > BURST && tt < SET + 0.14) { // the owl breaks into blocks of light, and they build the logo
    const cols = ['#5cecff', '#ff5fe0', '#ffffff'];
    for (let c = 0; c < 3; c++) {
      g.fillStyle = cols[c];
      for (let i = 0, n = 0; i < bits.length; i += 5, n++) {
        if (bits[i + 2] !== c) continue;
        const late = hash(n * 1.31) * 0.12, p = progress(tt, BURST + late, SET - 0.12 + late), e = easeInOut(p), [ox, oy, lx, ly] = [bits[i], bits[i + 1], bits[i + 3], bits[i + 4]];
        const dx = ox - 640, dy = oy - 360, k = Math.sin(Math.PI * Math.pow(p, 0.6)) * (0.5 + hash(n * 3.7) * 0.9), sw = (hash(n * 5.3) - 0.5) * 120 * Math.sin(Math.PI * p);
        const x = lerp(ox, lx, e) + dx * k * 0.6 - dy * k * 0.25 + sw, y = lerp(oy, ly, e) + dy * k * 0.7 + dx * k * 0.12 - sw * 0.4, z = lerp(5, 11.85, e) * (1 + 0.5 * k);
        g.globalAlpha = (0.55 + 0.45 * e) * (1 - logoIn); g.fillRect(x - z / 2, y - z / 2, z, z);
      }
    }
  }
  if (logoIn > 0) {
    const hum = tt < SET + 0.45 ? flicker(tt, 9, 30, 0.2) : 0.95 + 0.05 * Math.sin(tt * 5.1);
    g.globalAlpha = clamp((0.55 + 0.6 * boom) * logoIn * hum); g.drawImage(logoGlow, 0, 180, 1280, 360);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = logoIn; g.drawImage(logo, 0, 180, 1280, 360);
    // A glint running across the letters.
    const p = ((tt - SET - 0.25) / 1.5) % 1; if (tt > SET + 0.25) {
      const x = lerp(0, 1500, p), x0 = clamp(Math.floor(x) - 300, 0, 1279), x1 = clamp(Math.ceil(x) + 30, 1, 1280); // only the part it crosses
      shineG.globalCompositeOperation = 'source-over'; shineG.clearRect(0, 0, 1280, 360); shineG.drawImage(full.logo, x0, 30, x1 - x0, 300, x0, 30, x1 - x0, 300);
      const q = shineG.createLinearGradient(x - 130, 0, x, 60); q.addColorStop(0, 'rgba(90,240,255,0)'); q.addColorStop(0.6, 'rgba(90,240,255,0.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); shineG.globalCompositeOperation = 'source-in'; shineG.fillStyle = q; shineG.save(); shineG.beginPath(); shineG.rect(x0, 30, x1 - x0, 300); shineG.clip(); shineG.fillRect(x0, 30, x1 - x0, 300); shineG.restore();
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.9; g.drawImage(shine, x0, 30, x1 - x0, 300, x0, 210, x1 - x0, 300);
    }
    // And its reflection on the floor of light.
    g.globalCompositeOperation = 'lighter'; g.save(); g.translate(0, 1010); g.scale(1, -0.75); g.globalAlpha = 0.2 * logoIn; g.drawImage(logoGlow, 0, 180, 1280, 360); g.restore();
  }
  if (boom > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = boom; g.drawImage(glow.w, 640 - 460, 360 - 330, 920, 660); g.globalAlpha = 0.9 * boom; g.drawImage(rays, 640 - 760, 360 - 760, 1520, 1520); }
  // Switching on: a line of light that opens up.
  const open = easeOut(clamp(tt / 0.16));
  if (open < 1) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#020106'; const h = 360 * (1 - open); g.fillRect(0, 0, 1280, h); g.fillRect(0, 720 - h, 1280, h); g.fillStyle = `rgba(220,250,255,${1 - open})`; g.fillRect(0, h - 4, 1280, 720 - h * 2 + 8); }
  g.restore();
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen, t = s.t, P = power(t);
  if (!s.projector.on) { // switched off: a dark sheet that catches a little of the room
    const g = ctx.createLinearGradient(sc.x, sc.y, sc.x + sc.w, sc.y + sc.h); g.addColorStop(0, '#12101f'); g.addColorStop(0.5, '#08060f'); g.addColorStop(1, '#170d22');
    ctx.fillStyle = g; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    ctx.fillStyle = Math.floor(t * 1.5) % 2 ? '#ff3355' : '#551122'; ctx.fillRect(sc.x + sc.w - 12, sc.y + sc.h - 9, 3, 3);
    return;
  }
  ctx.globalAlpha = 1; ctx.fillStyle = '#020106'; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  if (s.handoff >= 1) return;
  ctx.globalAlpha = P; ctx.drawImage(screenFor(ctx)[0], sc.x, sc.y, sc.w, sc.h);
  // The projector sits in the housing above and throws its light down the sheet.
  ctx.globalCompositeOperation = 'lighter'; const out = 1 - s.handoff;
  ctx.globalAlpha = 0.5 * P * out; ctx.drawImage(glow.w, 640 - 120, 60 - 22, 240, 44);
  if (burst(t) > 0) { ctx.globalAlpha = 0.55 * burst(t) * out; ctx.save(); ctx.translate(640, 205); ctx.rotate(t * 0.05); ctx.drawImage(rays, -420, -420, 840, 840); ctx.restore(); }
}

// HER

const pathX = (t) => lerp(DOOR.x + DOOR.w / 2, SEAT, easeInOut(progress(t, 7.2, 9.4)));
const leap = (t) => 34 * Math.sin(Math.PI * Math.pow(progress(t, SPIN, LAND), 0.9));

export function drawHallSkater(ctx, s) {
  const t = s.t, x = s.char.x, P = power(t), D = dusk(t), o = s.classroomDoor.open, inDoor = 1 - progress(x, 115, 300), seated = t >= LAND - 0.03, spin = pulse(t, SPIN, SPIN + 0.12, LAND - 0.14, LAND + 0.12);
  const stoolUp = -2 * Math.sin(Math.PI * progress(t, LAND, LAND + 0.14)), putStool = () => { const [a, b, w, h] = props.stool; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(stool, SEAT + a, FLOOR + b + 1 - stoolUp * 0.4, w, h); };
  if (!seated) { shadow(ctx, SEAT, FLOOR, 84, 13, 0.8); putStool(); }
  if (spin > 0) helix(ctx, t, x, spin, false);
  const A = thump(t), neon = Math.exp(-Math.pow((x - 240) / 110, 2)), sky = Math.exp(-Math.pow((x - 420) / 120, 2));
  drawSkater(ctx, t, {
    x, ground: FLOOR, lift: leap(t), fade: 1,
    dark: 0.02 + 0.3 * inDoor * o + D * 0.95,
    tints: [[0, 0.3, 0.7, 0.4, '90,240,255', 0.34 * inDoor * o], [0.2, 0, 0.6, 0.8, '255,70,200', 0.16 * neon], [0.5, 0, 0.5, 0.8, '90,215,255', 0.14 * sky], [0.5, 0, 0.5, 0.7, '255,130,235', 0.07 * P + 0.14 * burst(t)]],
    haze: [P ? glow.m : glow.c, 0.22 - 0.04 * P + 0.4 * A], mirror: 0.55, shade: 0.5 * P,
    lift2: 0.26 * (1 - D), owl: 0.2 + 0.32 * A + 0.08 * P + 0.12 * burst(t),
    rims: [[-3.2, 1.3, '#7df3ff', 0.55 + 0.4 * P], [3, P ? 1.3 : 2.4, inDoor > 0.5 ? '#7df3ff' : P ? '#ffc2f6' : '#ff6be0', 0.5 + 0.4 * P]],
    behind: () => { if (t < LAND + 0.4) wheelTrails(ctx, t, pathX, FLOOR, leap, 7.2, 1 - progress(t, LAND, LAND + 0.4)); ring(ctx, SEAT, FLOOR + 3, progress(t, LAND, LAND + 0.7), 420, '#ff9bee'); ring(ctx, SEAT, FLOOR + 3, progress(t, LAND + 0.09, LAND + 0.85), 300); },
  });
  if (seated) putStool();
  if (spin > 0) helix(ctx, t, x, spin, true);
  if (A > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * A; ctx.drawImage(glow.m, SEAT - 170, FLOOR - 60, 340, 110); } // dust off the floor
}

// The light of her wheels winds around her as she spins.
function helix(ctx, t, x, a, front) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt';
  for (const q of [0, 1]) {
    const pt = (tt) => { const w = (tt - SPIN) * 19 + q * Math.PI, u = progress(tt, SPIN, LAND), r = 34 + 24 * Math.sin(Math.PI * u); return [x + Math.cos(w) * r, FLOOR - 8 - leap(tt) - 150 * Math.sin(Math.PI * 0.5 * Math.min(1, u * 1.1)) + Math.sin(w) * r * 0.32, Math.sin(w)]; }; // it climbs from her wheels to her head
    let p = pt(t), m = p; // each piece bends from one halfway point to the next
    for (let i = 1; i <= 44; i++) {
      const n = pt(Math.max(SPIN, t - i * 0.011)), f = 1 - i / 45, h = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2];
      if ((n[2] > 0) === front) for (const [lw, al] of [[8, 0.1], [3, 0.35], [1.2, 0.8]]) { ctx.globalAlpha = a * al * f * f * Math.min(1, i / 9); ctx.strokeStyle = lw < 2 ? '#ffe0fa' : q ? '#4fe6ff' : '#ff45d4'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(m[0], m[1]); ctx.quadraticCurveTo(p[0], p[1], h[0], h[1]); ctx.stroke(); }
      p = n; m = h;
    }
  }
  ctx.restore();
}

export function drawHallFront(ctx, s) {
  const t = s.t, P = power(t), mist = getMist(), out = 1 - progress(t, 13.3, 14.2);
  ctx.globalCompositeOperation = 'screen'; // haze low over the floor
  for (const [v, y, a, h] of [[10, 540, 0.45, 120], [-16, 590, 0.5, 150]]) { const off = ((t * v) % 1024 + 1024) % 1024; ctx.globalAlpha = a * out; for (let x = -off; x < 1280; x += 1024) soft(ctx, mist, x, y, 1025, h); }
  ctx.globalCompositeOperation = 'lighter'; // dust, lit by the windows and then by the screen
  const r = rng(99);
  for (let i = 0; i < 70; i++) {
    const x = 200 + r() * 880 + Math.sin(t * 0.6 + i) * 14, y = 350 + (r() * 320 + 900 - t * (6 + r() * 14)) % 320, z = 0.8 + r() * 1.6, near = 1 - Math.abs(x - 640) / 560;
    ctx.globalAlpha = out * clamp(0.12 + 0.5 * P * near) * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.9)); ctx.drawImage(i % 2 ? glow.s : glow.t, x - z * 2, y - z * 2, z * 4, z * 4);
  }
}

// Screen-space finish, faded out during the dive so the next scene arrives clean.
export function drawHallLens(ctx, s) {
  lens(ctx, s.t, 1 - progress(s.t, 13.5, 14.3));
  const b = burst(s.t); if (b > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.07 * b; ctx.fillStyle = '#ffb8f4'; ctx.fillRect(0, 0, 1280, 720); }
}
