import { lerp, clamp, progress, easeIn, easeOut, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';

let imgExt, imgClass, imgRun, imgPoses;
let vignetteCanvas, inkLogoCanvas;
const LEAVES = [];
const MOTES = [];

export async function setup({ loadImage }) {
  [imgExt, imgClass, imgRun, imgPoses] = await Promise.all([
    loadImage('img/exterior.webp'),
    loadImage('img/classroom.webp'),
    loadImage('img/run.webp'),
    loadImage('img/poses.webp'),
  ]);

  // Pre-rendered pine-soot sumi ink OMARCHY wordmark with slight warm dry-brush halo
  inkLogoCanvas = document.createElement('canvas');
  inkLogoCanvas.width = 520;
  inkLogoCanvas.height = 160;
  const lg = inkLogoCanvas.getContext('2d');
  lg.save();
  lg.shadowColor = 'rgba(24, 26, 30, 0.22)';
  lg.shadowBlur = 5;
  const inkGrad = lg.createLinearGradient(0, 30, 0, 130);
  inkGrad.addColorStop(0, '#1C1E22');
  inkGrad.addColorStop(0.55, '#111316');
  inkGrad.addColorStop(1, '#262930');
  drawOmarchyLogo(lg, 260, 80, 345, inkGrad);
  lg.restore();

  // Warm paper-edge vignette
  vignetteCanvas = document.createElement('canvas');
  vignetteCanvas.width = 1280;
  vignetteCanvas.height = 720;
  const vg = vignetteCanvas.getContext('2d');
  const v = vg.createRadialGradient(640, 360, 380, 640, 360, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(34,24,14,0.28)');
  vg.fillStyle = v;
  vg.fillRect(0, 0, 1280, 720);

  LEAVES.length = 0;
  const rl = rng(77);
  for (let i = 0; i < 20; i++) {
    LEAVES.push({
      x: rl() * 1280,
      y: rl() * 640,
      vx: -26 - rl() * 34,
      vy: 18 + rl() * 24,
      sz: 5 + rl() * 5,
      ph: rl() * 6.28,
      rotSp: (rl() - 0.5) * 3.5,
      col: rl() > 0.35 ? '#C93B22' : '#DF6628',
    });
  }

  MOTES.length = 0;
  const rm = rng(19);
  for (let i = 0; i < 26; i++) {
    MOTES.push({ x: rm() * 1280, y: rm() * 620, r: 1.2 + rm() * 1.8, vx: 4 + rm() * 8, vy: -5 - rm() * 10, ph: rm() * 6.28 });
  }
}

export function drawBackground(ctx, s) {
  ctx.drawImage(imgExt, 0, 0, 1280, 720);
}

export function drawBuilding(ctx, s) {
  // Soft warm glow pulsing around the two painted hanging vermilion lanterns
  const pulse = 0.5 + 0.5 * Math.sin(s.t * 2.6);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const lx of [756, 1004]) {
    const g = ctx.createRadialGradient(lx, 442, 6, lx, 442, 72);
    g.addColorStop(0, `rgba(255, 130, 60, ${0.24 + pulse * 0.08})`);
    g.addColorStop(0.5, `rgba(255, 185, 95, ${0.1 + pulse * 0.04})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 75, 365, 150, 150);
  }
  ctx.restore();
}

function drawShojiPanel(ctx, x, y, w, h) {
  if (w < 2) return;
  ctx.fillStyle = '#EFE3C8';
  ctx.fillRect(x, y, w, h);
  // Warm paper gradient
  const pg = ctx.createLinearGradient(x, y, x, y + h);
  pg.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
  pg.addColorStop(1, 'rgba(190, 155, 105, 0.25)');
  ctx.fillStyle = pg;
  ctx.fillRect(x, y, w, h);

  // Cedar wood frame & lattice
  ctx.strokeStyle = '#543A26';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), h - 4);

  ctx.fillStyle = '#5C402B';
  ctx.fillRect(x + 2, y + h * 0.72, Math.max(0, w - 4), h * 0.28 - 2);

  ctx.strokeStyle = '#6B4C34';
  ctx.lineWidth = 1.6;
  const cols = 3;
  const rows = 5;
  for (let c = 1; c < cols; c++) {
    const gx = x + (w * c) / cols;
    ctx.beginPath();
    ctx.moveTo(gx, y + 4);
    ctx.lineTo(gx, y + h * 0.72);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const gy = y + ((h * 0.72) * r) / rows;
    ctx.beginPath();
    ctx.moveTo(x + 4, gy);
    ctx.lineTo(x + w - 4, gy);
    ctx.stroke();
  }
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  const open = s.door.open;

  ctx.save();
  ctx.beginPath();
  ctx.rect(d.x, d.y, d.w, d.h);
  ctx.clip();

  // Warm lantern-lit pavilion interior visible behind sliding shoji
  const ig = ctx.createRadialGradient(d.x + d.w * 0.5, d.y + d.h * 0.45, 6, d.x + d.w * 0.5, d.y + d.h * 0.55, d.h * 0.85);
  ig.addColorStop(0, '#FFF4D2');
  ig.addColorStop(0.45, '#E9B15E');
  ig.addColorStop(1, '#5A3A22');
  ctx.fillStyle = ig;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  // Sliding cedar-and-washi shoji screen sliding neatly to the right
  const slideX = d.x + d.w * open * 0.92;
  drawShojiPanel(ctx, slideX, d.y, d.w, d.h);
  ctx.restore();

  // Warm golden lantern spill onto the stepping stones
  if (open > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const spill = ctx.createLinearGradient(d.x + d.w * 0.5, d.y + d.h, d.x + d.w * 0.5, 720);
    spill.addColorStop(0, `rgba(255, 224, 150, ${0.42 * open})`);
    spill.addColorStop(0.6, `rgba(235, 165, 80, ${0.15 * open})`);
    spill.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(d.x + 6, d.y + d.h);
    ctx.lineTo(d.x + d.w - 6, d.y + d.h);
    ctx.lineTo(d.x + d.w + 120 * open, 720);
    ctx.lineTo(d.x - 120 * open, 720);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawClassroom(ctx, s) {
  ctx.drawImage(imgClass, 0, 0, 1280, 720);

  // Sliding shoji classroom door on left closing smoothly
  const d = s.layout.classroom.door;
  const open = s.classroomDoor.open;
  ctx.save();
  ctx.beginPath();
  ctx.rect(d.x, d.y, d.w, d.h);
  ctx.clip();
  const slideX = d.x - d.w * open * 0.9;
  drawShojiPanel(ctx, slideX, d.y, d.w, d.h);
  ctx.restore();

  // Warm sunlit paper-lantern bloom across the hall when the scroll awakens at 10.5s
  if (s.projector.on) {
    const onP = easeOut(Math.min(1, s.projector.time / 0.6)) * (1 - s.handoff);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const wash = ctx.createRadialGradient(640, 220, 40, 640, 420, 560);
    wash.addColorStop(0, `rgba(255, 228, 165, ${0.24 * onP})`);
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.restore();
  }
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen;
  if (!s.projector.on) return;

  const tt = s.projector.time;
  const uiFade = 1 - s.handoff;
  if (uiFade <= 0.01) return;

  // Inset cleanly inside the painted indigo-gold silk brocade border of the hanging scroll
  const ix = sc.x + 24;
  const iy = sc.y + 38;
  const iw = sc.w - 48;
  const ih = sc.h - 72;
  const cx = ix + iw * 0.5;
  const cy = iy + ih * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  // Subtle warm golden backlight glowing through the cream silk
  const glowP = easeOut(Math.min(1, tt / 0.45)) * uiFade;
  const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, iw * 0.62);
  bg.addColorStop(0, `rgba(255, 245, 212, ${0.55 * glowP})`);
  bg.addColorStop(0.7, `rgba(244, 224, 178, ${0.25 * glowP})`);
  bg.addColorStop(1, 'rgba(240, 215, 165, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(ix, iy, iw, ih);

  // Subtle red-gold horizontal ink accent rule sweeping across behind the wordmark
  const brushP = easeInOut(progress(tt, 0.05, 1.35));
  if (brushP > 0.01) {
    ctx.strokeStyle = `rgba(212, 50, 28, ${0.22 * uiFade})`;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ix + 24, cy + 38);
    ctx.lineTo(lerp(ix + 24, ix + iw - 24, brushP), cy + 38);
    ctx.stroke();
  }

  // Calligraphic left-to-right ink brush unveil of OMARCHY wordmark
  const lw = 370;
  const lh = (160 / 520) * lw;
  const lx = cx - lw * 0.5 - 10;
  const ly = cy - lh * 0.5 - 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(lx, ly, lw * brushP, lh);
  ctx.clip();
  ctx.globalAlpha = uiFade;
  ctx.drawImage(inkLogoCanvas, lx, ly, lw, lh);
  ctx.restore();

  // Soft glistening ink-brush tip sweep gliding across during unveil (10.55–11.85s)
  if (brushP > 0.02 && brushP < 0.99) {
    const tipX = lx + lw * brushP;
    const tipY = cy + Math.sin(brushP * 18) * 14;
    ctx.fillStyle = `rgba(24, 26, 30, ${0.75 * (1 - brushP * 0.5) * uiFade})`;
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, 7, 16, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Traditional Vermilion Hanko Seal slamming down at 12.0s (tt = 1.5s)
  if (tt >= 1.42) {
    const sp = progress(tt, 1.42, 1.62);
    const stampScale = sp < 0.7 ? lerp(1.6, 0.94, easeIn(sp / 0.7)) : lerp(0.94, 1.0, easeOut((sp - 0.7) / 0.3));
    const sx = ix + iw - 44;
    const sy = cy + 20;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(stampScale, stampScale);
    ctx.rotate(-0.06);
    ctx.globalAlpha = Math.min(1, sp * 2.5) * uiFade;
    ctx.fillStyle = '#C9301C';
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 32, 4);
    ctx.fill();
    ctx.strokeStyle = '#F6EBCE';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-12, -12, 24, 24);
    // Clean geometric chop glyph inside seal (inspired by Omarchy O)
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#F6EBCE';
    ctx.fillRect(-2, -11, 4, 22);
    ctx.restore();
  }

  // Drifting mineral-gold leaf motes on the awakened silk
  for (let i = 0; i < 12; i++) {
    const rm = rng(300 + i * 7);
    const mx = ix + ((rm() * iw + tt * (10 + rm() * 14)) % iw);
    const my = iy + ((rm() * ih - tt * (6 + rm() * 10)) % ih + ih) % ih;
    ctx.fillStyle = `rgba(218, 168, 62, ${0.45 * glowP})`;
    ctx.fillRect(mx, my, 2.5, 2.5);
  }
  ctx.restore();
}

function selectSprite(s) {
  const c = s.char;
  if (c.pose === 'run') {
    if (c.p > 0.87) return { img: imgPoses, frame: 0, bob: 0 };
    const f = Math.floor(c.distance / 44) % 6;
    const bob = -Math.abs(Math.sin((c.distance / 88) * Math.PI)) * 12;
    return { img: imgRun, frame: f, bob };
  }
  if (c.pose === 'stop') return { img: imgPoses, frame: 0, bob: 0 };
  if (c.pose === 'open') return { img: imgPoses, frame: 1, bob: 0 };
  if (c.pose === 'enter') {
    const bob = -Math.abs(Math.sin(c.phase * Math.PI * 2)) * 4;
    return { img: imgPoses, frame: 2, bob };
  }
  if (c.pose === 'stand') return { img: imgPoses, frame: 0, bob: 0 };
  if (c.pose === 'walk') {
    const f = Math.floor(c.distance / 54) % 6;
    const bob = -Math.abs(Math.sin((c.distance / 108) * Math.PI)) * 6;
    return { img: imgRun, frame: f, bob };
  }
  if (c.pose === 'sit') {
    return { img: imgPoses, frame: c.p < 0.35 ? 2 : 3, bob: -Math.sin(c.p * Math.PI) * 14 };
  }
  return { img: imgPoses, frame: 3, bob: 0 };
}

export function drawCharacter(ctx, s) {
  const c = s.char;
  const isExt = s.scene === 'exterior';
  const ground = isExt ? s.layout.exterior.groundY : s.layout.classroom.floorY;
  const { img, frame, bob } = selectSprite(s);

  let drawH = isExt ? 156 : 162;
  let yOff = bob;
  let alpha = 1;

  if (c.pose === 'enter') {
    const sc = lerp(1, 0.78, easeInOut(c.p));
    drawH *= sc;
    yOff -= c.p * 12;
    alpha = 1 - easeIn(c.p);
  } else if (c.pose === 'sit') {
    drawH = lerp(162, 134, easeInOut(c.p));
    yOff += lerp(0, 6, easeInOut(c.p));
  } else if (c.pose === 'seated') {
    drawH = 134;
    yOff = 6;
  }

  const drawW = drawH;
  const sx = frame * 280;

  // Soft sumi-wash ground contact shadow
  ctx.save();
  ctx.globalAlpha = 0.28 * alpha;
  ctx.fillStyle = '#241B14';
  const shScale = clamp(1 - Math.abs(bob) / 40, 0.55, 1);
  ctx.beginPath();
  ctx.ellipse(c.x, ground + 2, drawW * 0.28 * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main painted Sumi-Kitsune sprite
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, sx, 0, 280, 280, c.x - drawW * 0.5, ground - drawH + yOff, drawW, drawH);
  ctx.restore();

  // Tiny crimson maple leaves kicked up ONLY during final playful brake skid (p > 0.87)
  if (c.pose === 'run' && c.p > 0.87) {
    const bp = (c.p - 0.87) / 0.13;
    const rb = rng(511);
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const age = (bp + rb() * 0.35) % 1;
      const px = c.x + 20 - (18 + rb() * 48) * age;
      const py = ground - 4 - (24 + rb() * 24) * Math.sin(age * Math.PI);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(age * 5 + i);
      ctx.fillStyle = `rgba(201, 59, 34, ${(1 - age) * 0.85})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawForeground(ctx, s) {
  if (s.scene === 'exterior') {
    // Lazy drifting autumn maple leaves in the breeze
    for (const lf of LEAVES) {
      const x = ((lf.x + s.t * lf.vx + Math.sin(s.t * 1.8 + lf.ph) * 18) % 1280 + 1280) % 1280;
      const y = ((lf.y + s.t * lf.vy) % 660 + 660) % 660;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.t * lf.rotSp + lf.ph);
      ctx.fillStyle = lf.col;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(0, -lf.sz);
      ctx.lineTo(lf.sz * 0.65, 0);
      ctx.lineTo(0, lf.sz * 0.85);
      ctx.lineTo(-lf.sz * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Soft sunlit dust motes floating in the classroom (kept clear of scroll during reveal)
    const uiFade = 1 - s.handoff;
    if (uiFade < 0.05) return;
    ctx.save();
    for (const m of MOTES) {
      const x = ((m.x + s.t * m.vx) % 1280 + 1280) % 1280;
      const y = ((m.y + s.t * m.vy) % 640 + 640) % 640;
      if (x > 390 && x < 890 && y > 60 && y < 350) continue;
      ctx.fillStyle = `rgba(255, 240, 200, ${(0.22 + 0.18 * Math.sin(s.t * 2 + m.ph)) * uiFade})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawOverlay(ctx, s) {
  ctx.drawImage(vignetteCanvas, 0, 0);
}
