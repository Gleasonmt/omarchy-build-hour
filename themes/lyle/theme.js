// themes/lyle/theme.js — Medieval Cathedral with Stained Glass (Blender 4.3 Cycles + Canvas 2D)
//
// Character: "Brother Vespers", a 3D Cycles-rendered hooded winged gargoyle-monk in a
// crimson-and-gold monastic cowl carrying a glowing brass censer-lantern.
//   - Outside: wing-assisted bounding leaps through moonlit rain & cobblestone splashes.
//   - At the door: flares both Gothic wings and raises the lantern to summon the portal open.
//   - Inside: solemn cloaked stride across the cathedral nave, hops onto the oak pew,
//     and watches in awe as the stained-glass Omarchy altar ignites in full Cycles lighting.

import {
  lerp, clamp, easeOut, easeInOut, rng, drawOmarchyLogo,
} from '../../engine/helpers.js';

let imgExterior, imgExtDoor, imgClassDark, imgClassLit, imgClassDoor, imgScreenGlass, imgVespers;
let glowAmber, glowRuby, glowCobalt, glowGold, vignetteSprite, logoSprite;

// Pre-seeded deterministic atmosphere particles (rain streaks, cobblestone splashes, embers, dust motes)
const RAIN = [];
const SPLASHES = [];
const EMBERS = [];
const MOTES = [];
{
  const r = rng(1337);
  for (let i = 0; i < 95; i++) {
    RAIN.push({ x: r() * 1400, y: r() * 720, len: 14 + r() * 18, speed: 540 + r() * 240 });
  }
  for (let i = 0; i < 28; i++) {
    SPLASHES.push({ x: 30 + r() * 1220, y: 602 + r() * 88, phase: r() * 6, period: 0.45 + r() * 0.55 });
  }
  for (let i = 0; i < 32; i++) {
    EMBERS.push({
      side: i % 2 === 0 ? 824 : 1006,
      ox: (r() - 0.5) * 32,
      phase: r() * 10,
      size: 1.4 + r() * 2.1,
      sway: 6 + r() * 10,
    });
  }
  for (let i = 0; i < 58; i++) {
    MOTES.push({
      x: 220 + r() * 840,
      y: 90 + r() * 510,
      r: 1.2 + r() * 2.2,
      phase: r() * Math.PI * 2,
      speed: 0.4 + r() * 0.9,
      hue: i % 3,
    });
  }
}

function makeGlowSprite(size, innerColor, midColor) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export async function setup({ loadImage }) {
  [
    imgExterior, imgExtDoor, imgClassDark, imgClassLit,
    imgClassDoor, imgScreenGlass, imgVespers,
  ] = await Promise.all([
    loadImage('img/exterior.webp'),
    loadImage('img/exterior_door.png'),
    loadImage('img/classroom_dark.webp'),
    loadImage('img/classroom_lit.webp'),
    loadImage('img/classroom_door.png'),
    loadImage('img/screen_stained_glass.webp'),
    loadImage('img/vespers_sheet.png'),
  ]);

  glowAmber = makeGlowSprite(128, 'rgba(255,215,120,0.85)', 'rgba(255,125,25,0.28)');
  glowGold = makeGlowSprite(160, 'rgba(255,235,150,0.9)', 'rgba(245,165,35,0.26)');
  glowRuby = makeGlowSprite(160, 'rgba(255,60,85,0.72)', 'rgba(205,18,40,0.22)');
  glowCobalt = makeGlowSprite(160, 'rgba(75,150,255,0.72)', 'rgba(25,75,230,0.22)');

  // Pre-rendered cinematic vignette (zero per-frame gradient allocation)
  vignetteSprite = document.createElement('canvas');
  vignetteSprite.width = 320;
  vignetteSprite.height = 180;
  const vg = vignetteSprite.getContext('2d');
  const rad = vg.createRadialGradient(160, 90, 74, 160, 90, 208);
  rad.addColorStop(0, 'rgba(0,0,0,0)');
  rad.addColorStop(0.7, 'rgba(5,4,12,0.34)');
  rad.addColorStop(1, 'rgba(3,2,8,1)');
  vg.fillStyle = rad;
  vg.fillRect(0, 0, 320, 180);

  // Pre-rendered molten-gold glowing Omarchy wordmark (zero per-frame shadowBlur)
  logoSprite = document.createElement('canvas');
  logoSprite.width = 960;
  logoSprite.height = 280;
  const lg = logoSprite.getContext('2d');
  drawOmarchyLogo(lg, 483, 144, 820, 'rgba(8, 6, 14, 0.96)');
  const goldGrad = lg.createLinearGradient(480, 50, 480, 230);
  goldGrad.addColorStop(0, '#fff8d6');
  goldGrad.addColorStop(0.45, '#ffd45c');
  goldGrad.addColorStop(0.85, '#e88a18');
  goldGrad.addColorStop(1, '#fff0a8');
  lg.shadowColor = 'rgba(255, 190, 50, 0.92)';
  lg.shadowBlur = 24;
  drawOmarchyLogo(lg, 480, 140, 820, goldGrad);
}

// =====================================================================
// EXTERIOR (0s to 6.5s)
// =====================================================================

export function drawBackground(ctx, s) {
  ctx.drawImage(imgExterior, 0, 0, 1280, 720);

  // Soft moonlight atmospheric halo in upper-left sky
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.24 + 0.03 * Math.sin(s.t * 1.4);
  ctx.drawImage(glowCobalt, 95, -25, 290, 290);
  ctx.restore();
}

export function drawBuilding(ctx, s) {
  const f1 = 0.85 + 0.15 * Math.sin(s.t * 13.7) * Math.cos(s.t * 5.3);
  const f2 = 0.85 + 0.15 * Math.sin(s.t * 11.3 + 1.9) * Math.cos(s.t * 6.1);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Street lamp warm halos
  ctx.globalAlpha = 0.44 * f1;
  ctx.drawImage(glowAmber, 135 - 65, 348 - 65, 130, 130);
  ctx.globalAlpha = 0.44 * f2;
  ctx.drawImage(glowAmber, 375 - 65, 348 - 65, 130, 130);

  // Portal flanking wall torches
  ctx.globalAlpha = 0.68 * f1;
  ctx.drawImage(glowAmber, 824 - 58, 434 - 58, 116, 116);
  ctx.globalAlpha = 0.68 * f2;
  ctx.drawImage(glowAmber, 1006 - 58, 434 - 58, 116, 116);

  // Gentle jewel pulse on the grand Rose Window above the portal
  const pulse = 0.14 + 0.05 * Math.sin(s.t * 2.2);
  ctx.globalAlpha = pulse;
  ctx.drawImage(glowRuby, 915 - 125, 208 - 125, 250, 250);
  ctx.globalAlpha = pulse * 0.75;
  ctx.drawImage(glowGold, 915 - 95, 208 - 95, 190, 190);
  ctx.restore();
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door; // { x: 860, y: 420, w: 110, h: 180 }
  const open = easeInOut(clamp(s.door.open, 0, 1));

  // Warm candlelit sanctuary interior inside the doorway
  const interior = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
  interior.addColorStop(0, '#160b05');
  interior.addColorStop(0.55, '#4c2409');
  interior.addColorStop(1, '#944e14');
  ctx.fillStyle = interior;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  // Warm golden sanctuary spill fanning onto the wet cobblestones as the door opens
  if (open > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = open * 0.45;
    const spill = ctx.createLinearGradient(d.x + d.w * 0.5, d.y + d.h, d.x + d.w * 0.5, d.y + d.h + 90);
    spill.addColorStop(0, 'rgba(255, 175, 65, 0.88)');
    spill.addColorStop(1, 'rgba(255, 115, 20, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(d.x + d.w * (1 - open) * 0.3, d.y + d.h);
    ctx.lineTo(d.x + d.w, d.y + d.h);
    ctx.lineTo(d.x + d.w + 75 * open, d.y + d.h + 90);
    ctx.lineTo(d.x - 55 * open, d.y + d.h + 90);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3D Blender carved oak & iron cathedral door swinging open on its left hinge
  const w = Math.max(8, d.w * (1 - 0.84 * open));
  ctx.drawImage(imgExtDoor, d.x, d.y, w, d.h);
  if (open > 0.05) {
    ctx.fillStyle = '#201007';
    ctx.fillRect(d.x + w - 4, d.y, 4, d.h);
  }
}

// =====================================================================
// CLASSROOM / CATHEDRAL NAVE (6.5s to 15s)
// =====================================================================

export function drawClassroom(ctx, s) {
  ctx.drawImage(imgClassDark, 0, 0, 1280, 720);

  // Real 3D Cycles illuminated nave cross-fade when the stained-glass altar ignites!
  if (s.projector.on) {
    const lit = easeOut(clamp(s.projector.time / 0.55, 0, 1)) * (1 - 0.35 * s.handoff);
    if (lit > 0.01) {
      ctx.save();
      ctx.globalAlpha = lit;
      ctx.drawImage(imgClassLit, 0, 0, 1280, 720);
      ctx.restore();
    }
  }

  // Flickering candelabra flame halos flanking the altar
  const fL = 0.84 + 0.16 * Math.sin(s.t * 12.1);
  const fR = 0.84 + 0.16 * Math.sin(s.t * 10.7 + 2.1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.48 * fL;
  ctx.drawImage(glowAmber, 332 - 55, 330 - 55, 110, 110);
  ctx.globalAlpha = 0.48 * fR;
  ctx.drawImage(glowAmber, 948 - 55, 330 - 55, 110, 110);
  ctx.restore();

  // Classroom side door at exact layout.classroom.door { x: 60, y: 380, w: 110, h: 240 }
  const d = s.layout.classroom.door;
  const open = easeInOut(clamp(s.classroomDoor.open, 0, 1));
  ctx.fillStyle = '#070912';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  if (open > 0.02) {
    ctx.save();
    ctx.globalAlpha = open * 0.36;
    const moon = ctx.createLinearGradient(d.x, d.y, d.x + d.w, d.y + d.h);
    moon.addColorStop(0, '#4f78d8');
    moon.addColorStop(1, '#090c18');
    ctx.fillStyle = moon;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.restore();
  }
  const dw = Math.max(8, d.w * (1 - 0.84 * open));
  ctx.drawImage(imgClassDoor, d.x, d.y, dw, d.h);
}

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen; // { x: 400, y: 70, w: 480, h: 270 }

  if (!s.projector.on) {
    ctx.fillStyle = '#090a12';
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.drawImage(imgScreenGlass, sc.x, sc.y, sc.w, sc.h);
    ctx.restore();
    return;
  }

  const tt = s.projector.time;
  const flicker = tt < 0.22 && Math.floor(tt * 28) % 2 === 1 ? 0.45 : 1.0;
  const ramp = easeOut(clamp(tt / 0.45, 0, 1));
  const fadeForHandoff = 1 - clamp(s.handoff, 0, 1);

  // Volumetric stained-glass god rays streaming diagonally from the altar window
  if (fadeForHandoff > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = ramp * flicker * fadeForHandoff * 0.22;
    const beams = [
      { sx: sc.x + 70, ex: 180, wTop: 95, wBot: 220, col: 'rgba(235, 35, 65, 0.75)' },
      { sx: sc.x + 240, ex: 640, wTop: 150, wBot: 310, col: 'rgba(255, 195, 65, 0.85)' },
      { sx: sc.x + 410, ex: 1100, wTop: 95, wBot: 220, col: 'rgba(45, 120, 255, 0.75)' },
    ];
    for (const b of beams) {
      const grad = ctx.createLinearGradient(b.sx, sc.y + sc.h, b.ex, 690);
      grad.addColorStop(0, b.col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.sx - b.wTop / 2, sc.y + sc.h);
      ctx.lineTo(b.sx + b.wTop / 2, sc.y + sc.h);
      ctx.lineTo(b.ex + b.wBot / 2, 690);
      ctx.lineTo(b.ex - b.wBot / 2, 690);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Backlit 3D Cycles Voronoi stained-glass altar panel inside exact screen rect
  ctx.save();
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();

  ctx.fillStyle = '#070810';
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  ctx.globalAlpha = ramp * flicker;
  ctx.drawImage(imgScreenGlass, sc.x, sc.y, sc.w, sc.h);

  // Subtle warm golden backlight bloom behind Omarchy
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = ramp * flicker * 0.44;
  ctx.drawImage(glowGold, sc.x + sc.w * 0.5 - 210, sc.y + sc.h * 0.5 - 95, 420, 190);

  // Sweeping light glint across the leaded glass
  const sweepP = clamp((tt - 0.15) / 1.4, 0, 1);
  if (sweepP > 0 && sweepP < 1) {
    const sx = lerp(sc.x - 120, sc.x + sc.w + 120, easeInOut(sweepP));
    const sheen = ctx.createLinearGradient(sx - 55, sc.y, sx + 55, sc.y + sc.h);
    sheen.addColorStop(0, 'rgba(255,245,200,0)');
    sheen.addColorStop(0.5, 'rgba(255,245,200,0.30)');
    sheen.addColorStop(1, 'rgba(255,245,200,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = sheen;
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  }
  ctx.restore();

  // Pre-rendered molten-gold Omarchy wordmark cleanly centered in the midnight-sapphire cartouche
  ctx.save();
  ctx.globalAlpha = ramp * flicker;
  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;
  const logoW = sc.w * lerp(0.66, 0.74, easeOut(clamp(tt / 1.2, 0, 1)));
  const logoH = logoW * (logoSprite.height / logoSprite.width);
  ctx.drawImage(logoSprite, cx - logoW / 2, cy - logoH / 2, logoW, logoH);
  ctx.restore();
}

// =====================================================================
// CHARACTER: 3D Cycles-Rendered "Brother Vespers" Sprite Sheet (4x4)
// =====================================================================

function pickVespersFrame(s) {
  const c = s.char;
  switch (c.pose) {
    case 'run': {
      // Distance-driven 4-frame wing-assisted bounding cycle (zero foot-sliding!)
      const idx = Math.floor((c.distance / 54) % 4);
      return idx; // 0..3
    }
    case 'stop':
      return 4;
    case 'open':
      return c.p < 0.35 ? 5 : 6;
    case 'enter':
      return 7; // 3/4 rear-side step smoothly into the doorway
    case 'stand':
      return 8;
    case 'walk': {
      const idx = Math.floor((c.distance / 36) % 4);
      return 8 + idx; // 8..11
    }
    case 'sit':
      if (c.p < 0.35) return 12;
      if (c.p < 0.72) return 13;
      return 14;
    case 'seated':
      return (s.projector.on && s.projector.time > 0.12) ? 15 : 14;
    default:
      return 8;
  }
}

export function drawCharacter(ctx, s) {
  const c = s.char;
  const isExt = s.scene === 'exterior';
  const targetH = isExt ? s.layout.exterior.characterHeight : s.layout.classroom.characterHeight;
  const frameIdx = pickVespersFrame(s);
  const col = frameIdx % 4;
  const row = Math.floor(frameIdx / 4);

  // Sprite cell is 256x256 with character occupying ~68% height, feet at ~88% down
  const drawSize = targetH * 1.48;
  const footAnchorY = drawSize * 0.875;

  // Subtle continuous vertical bob/hop between keyframes for buttery 60fps feel
  let extraLift = 0;
  if (c.pose === 'run') {
    const hop = (c.distance / 160) % 1;
    extraLift = Math.sin(Math.PI * hop) * 14 * clamp(c.speed / 220, 0, 1);
  } else if (c.pose === 'walk') {
    extraLift = Math.abs(Math.sin(c.distance / 28)) * 3.5;
  } else if (c.pose === 'sit' && c.p > 0.3 && c.p < 0.8) {
    extraLift = Math.sin(Math.PI * ((c.p - 0.3) / 0.5)) * 12;
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  // Smooth fade & shrink as Brother Vespers steps inside the cathedral doorway
  if (c.pose === 'enter') {
    const ep = easeInOut(c.p);
    ctx.globalAlpha = clamp(1 - ep * 1.05, 0, 1);
    const shrink = lerp(1, 0.82, ep);
    ctx.scale(shrink, shrink);
  }

  // Ground contact shadow (shrinks softly during airborne bounds)
  const shScale = clamp(1 - extraLift / 48, 0.55, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 32 * shScale, 7.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm brass censer-lantern light pool on the wet cobblestones / stone nave floor
  const flick = 0.86 + 0.14 * Math.sin(s.t * 15.2);
  const lxOff = (c.facing === 'away' || c.pose === 'seated') ? 16 : 26;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.36 * flick;
  ctx.drawImage(glowAmber, lxOff - 55, -24, 110, 52);
  ctx.restore();

  // Draw the 3D Cycles-rendered Brother Vespers sprite!
  ctx.drawImage(
    imgVespers,
    col * 256, row * 256, 256, 256,
    -drawSize * 0.5, -footAnchorY - extraLift, drawSize, drawSize
  );

  // Soft bloom halo around the glowing lantern core + golden door-summoning spell ring during 'open'
  if (c.pose !== 'seated' && c.pose !== 'enter') {
    const lyOff = c.pose === 'open' ? -targetH * 0.72 : -targetH * 0.44;
    const lxHalo = c.pose === 'open' ? 38 : 30;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (c.pose === 'open' ? 0.65 : 0.38) * flick;
    ctx.drawImage(glowAmber, lxHalo - 34, lyOff - extraLift - 34, 68, 68);
    if (c.pose === 'open' && c.p > 0.2) {
      const pulse = clamp((c.p - 0.2) / 0.75, 0, 1);
      ctx.strokeStyle = `rgba(255, 210, 95, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lxHalo, lyOff, 14 + pulse * 62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

// =====================================================================
// FOREGROUND ATMOSPHERE (rain + wet cobblestone splashes + embers / incense motes)
// =====================================================================

export function drawForeground(ctx, s) {
  if (s.scene === 'exterior') {
    // Diagonal moonlit rain streaks
    ctx.save();
    ctx.strokeStyle = 'rgba(170, 205, 255, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const drop of RAIN) {
      const y = (drop.y + s.t * drop.speed) % 640;
      const x = ((drop.x - s.t * drop.speed * 0.18) % 1340 + 1340) % 1340 - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - drop.len * 0.18, y + drop.len);
    }
    ctx.stroke();

    // Wet cobblestone raindrop splash rings
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.28)';
    ctx.lineWidth = 1;
    for (const sp of SPLASHES) {
      const p = ((s.t + sp.phase) % sp.period) / sp.period;
      if (p < 0.65) {
        const u = p / 0.65;
        ctx.globalAlpha = (1 - u) * 0.45;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, 2 + u * 10, 0.8 + u * 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Rising warm golden torch embers beside the portal
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    for (const e of EMBERS) {
      const life = (s.t * 0.55 + e.phase) % 1;
      const ex = e.side + e.ox + Math.sin(s.t * 3.5 + e.phase * 6) * e.sway;
      const ey = 432 - life * 115;
      ctx.fillStyle = `rgba(255, 175, 65, ${(1 - life) * 0.78})`;
      ctx.beginPath();
      ctx.arc(ex, ey, e.size * (1 - life * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Classroom: floating stained-glass dust motes (keep clear of screen during loop dive)
  const fade = 1 - clamp(s.handoff * 1.4, 0, 1);
  if (fade <= 0.01) return;

  const boost = s.projector.on ? lerp(0.28, 0.88, easeOut(clamp(s.projector.time / 0.8, 0, 1))) : 0.24;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const m of MOTES) {
    const mx = m.x + Math.sin(s.t * m.speed + m.phase) * 18;
    const my = m.y - ((s.t * 9 * m.speed) % 90);
    if (s.t > 13.0 && mx > 390 && mx < 890 && my > 60 && my < 350) continue;
    const alpha = (0.35 + 0.65 * Math.sin(s.t * 2.2 + m.phase) ** 2) * boost * fade;
    ctx.fillStyle = m.hue === 0
      ? `rgba(255, 215, 110, ${alpha})`
      : m.hue === 1
        ? `rgba(255, 95, 115, ${alpha})`
        : `rgba(110, 170, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawOverlay(ctx, s) {
  ctx.save();
  ctx.globalAlpha = lerp(0.50, 0.16, clamp(s.handoff, 0, 1));
  ctx.drawImage(vignetteSprite, 0, 0, 1280, 720);
  ctx.restore();
}
