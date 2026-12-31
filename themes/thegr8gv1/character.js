// character.js: Our blocky Minecraft sprint-jumping adventurer with a flowing
// emerald cape, diamond pickaxe, shoulder parrot, and pixel dust particles —
// plus the four iconic mob/player classmates sitting in the classroom.

import { lerp, clamp, easeInOut, easeOut, rng } from '../../engine/helpers.js';
import { P, pRect } from './palette.js';

// Draw a crisp pixel-art diamond pickaxe anchored at the grip (0, 0).
function drawDiamondPickaxe(ctx, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);
  // Diagonal oak handle (pixel steps going up-right)
  for (let i = 0; i < 6; i++) {
    pRect(ctx, i * 3.5 - 2, -i * 3.5 - 2, 4, 4, i % 2 === 0 ? P.oakDark : P.oakMid);
    pRect(ctx, i * 3.5 - 1.5, -i * 3.5 - 2, 2, 2, P.oakLight);
  }
  // Curved diamond pickaxe head at tip (around 18, -18)
  const head = [
    [12, -26, P.diamondDark], [16, -26, P.diamondMid], [20, -26, P.diamondLight],
    [8, -22, P.diamondMid], [12, -22, P.diamondLight], [16, -22, P.diamondLight], [20, -22, P.diamondDark], [24, -22, P.diamondMid],
    [20, -18, P.diamondDark], [24, -18, P.diamondLight],
    [24, -14, P.diamondMid], [28, -14, P.diamondDark],
    [24, -10, P.diamondDark],
  ];
  for (const [hx, hy, col] of head) {
    pRect(ctx, hx - 2, hy - 2, 4.4, 4.4, col);
  }
  // Crisp highlight glint
  pRect(ctx, 18, -26, 3, 3, '#e8ffff');
  ctx.restore();
}

// Draw the tiny blocky shoulder parrot (Minecraft scarlet/cyan parrot!).
function drawShoulderParrot(ctx, x, y, u, t, facingRight, flapBoost = 0) {
  const bob = Math.sin(t * 7.5) * u * 0.25;
  const wingFlap = Math.abs(Math.sin(t * (12 + flapBoost * 16))) * (0.25 + flapBoost * 0.9);
  ctx.save();
  ctx.translate(x, y + bob);
  if (facingRight) {
    // Tail feathers trailing left
    pRect(ctx, -u * 1.4, u * 0.4, u * 0.9, u * 0.35, '#2b6cb0');
    pRect(ctx, -u * 1.7, u * 0.65, u * 0.8, u * 0.3, '#e53e3e');
    // Body
    pRect(ctx, -u * 0.7, -u * 0.5, u * 1.3, u * 1.5, '#e53e3e');
    // Crest
    pRect(ctx, -u * 0.2, -u * 1.0, u * 0.5, u * 0.55, '#c53030');
    pRect(ctx, u * 0.25, -u * 0.85, u * 0.35, u * 0.35, '#3b82f6');
    // Head & eye
    pRect(ctx, -u * 0.45, -u * 0.65, u * 1.15, u * 0.85, '#ef4444');
    pRect(ctx, u * 0.3, -u * 0.45, u * 0.28, u * 0.28, '#111');
    // Beak
    pRect(ctx, u * 0.65, -u * 0.3, u * 0.45, u * 0.35, '#f6e05e');
    // Flapping cyan wing
    ctx.save();
    ctx.translate(-u * 0.1, -u * 0.1);
    ctx.rotate(-wingFlap * 1.15);
    pRect(ctx, -u * 0.5, 0, u * 0.75, u * 1.05, '#22d3ee');
    pRect(ctx, -u * 0.45, u * 0.6, u * 0.65, u * 0.45, '#facc15');
    ctx.restore();
  } else {
    // Seen from behind (classroom)
    pRect(ctx, -u * 0.65, -u * 0.5, u * 1.3, u * 1.5, '#dc2626');
    pRect(ctx, -u * 0.25, -u * 1.05, u * 0.5, u * 0.6, '#b91c1c');
    pRect(ctx, -u * 0.35, u * 0.75, u * 0.7, u * 0.7, '#2563eb');
    // Left wing
    ctx.save();
    ctx.translate(-u * 0.65, -u * 0.1);
    ctx.rotate(wingFlap * 1.1);
    pRect(ctx, -u * 0.45, 0, u * 0.48, u * 1.05, '#22d3ee');
    ctx.restore();
    // Right wing
    ctx.save();
    ctx.translate(u * 0.65, -u * 0.1);
    ctx.rotate(-wingFlap * 1.1);
    pRect(ctx, 0, 0, u * 0.48, u * 1.05, '#22d3ee');
    ctx.restore();
  }
  ctx.restore();
}

// Draw chunky Minecraft sprint-jump dust cubes deterministically behind the feet.
function drawDustTrail(ctx, char, h, t, isExterior) {
  if (char.pose !== 'run' && char.pose !== 'walk') return;
  const strideLen = char.pose === 'run' ? 148 : 112;
  const cycle = Math.floor(char.distance / strideLen);
  const hopP = ((char.distance % strideLen) + strideLen) % strideLen / strideLen;
  if (hopP > 0.55) return; // burst fades shortly after each landing

  const age = hopP / 0.55;
  const r = rng(cycle * 97 + (isExterior ? 13 : 53));
  const count = char.pose === 'run' ? 7 : 4;
  for (let i = 0; i < count; i++) {
    const spread = 0.5 + r() * 0.8;
    const vx = -(18 + r() * 52) * spread * (char.pose === 'run' ? 1 : 0.65);
    const vy = -(10 + r() * 28) * spread * (char.pose === 'run' ? 1 : 0.55);
    const px = vx * age;
    const py = vy * age + 18 * age * age - 4;
    const sz = (1 - age) * (char.pose === 'run' ? 11 : 8) * (0.65 + r() * 0.65);
    if (sz < 1.5) continue;
    ctx.save();
    ctx.globalAlpha = (1 - age) * 0.78;
    const col = isExterior
      ? (i % 3 === 0 ? P.grassLight : i % 2 === 0 ? '#e6dec8' : '#b8a98a')
      : (i % 2 === 0 ? '#e6dac3' : '#b89f78');
    pRect(ctx, px - sz / 2, py - sz / 2, sz, sz, col);
    ctx.restore();
  }
  // Subtle speed-lines on fast outdoor sprint
  if (isExterior && char.speed > 140) {
    const alpha = clamp((char.speed - 140) / 140, 0, 1) * 0.35;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 3; i++) {
      const ly = -h * (0.28 + i * 0.24) + Math.sin(t * 20 + i * 2) * 4;
      const lx = -h * (0.45 + ((t * 6 + i * 0.37) % 0.6));
      pRect(ctx, lx, ly, h * 0.24, 3, '#fff7dc');
    }
    ctx.restore();
  }
}

// Draw blocky pixel wood-chip sparks during the door-open punch!
function drawOpenSparks(ctx, h, p) {
  if (p < 0.08 || p > 0.92) return;
  const r = rng(404);
  const impactP = (p - 0.15) / 0.7;
  if (impactP < 0 || impactP > 1) return;
  for (let i = 0; i < 9; i++) {
    const ang = -1.1 + r() * 2.2;
    const spd = 28 + r() * 58;
    const px = h * 0.28 + Math.cos(ang) * spd * impactP;
    const py = -h * 0.56 + Math.sin(ang) * spd * impactP + 40 * impactP * impactP;
    const sz = (1 - impactP) * (7 + r() * 5);
    ctx.save();
    ctx.globalAlpha = 1 - impactP;
    pRect(ctx, px, py, sz, sz, i % 3 === 0 ? '#ffe566' : i % 2 === 0 ? P.oakLight : P.diamondLight);
    ctx.restore();
  }
}

// Articulated emerald-gold cape trailing behind the character (side view).
function drawSideCape(ctx, sx, sy, u, speedRatio, hopVel, t) {
  const segs = 4;
  const segLen = u * 2.25;
  // Base trail angle sweeps further back with speed and flaps on hop
  const baseAngle = 0.24 + speedRatio * 0.72 + clamp(-hopVel * 0.012, -0.25, 0.35);
  let cx = sx;
  let cy = sy;
  for (let i = 0; i < segs; i++) {
    const flutter = Math.sin(t * 14 - i * 0.9) * (0.04 + speedRatio * 0.1) * (i + 1);
    const ang = baseAngle + flutter + i * 0.03;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    // Slightly overlapping wider cape slab so segments join seamlessly
    pRect(ctx, -u * 1.15, -u * 0.35, u * 1.45, segLen + u * 0.75, i === 0 ? P.capeLight : i % 2 === 0 ? P.capeMid : P.capeDark);
    // Gold emblem & bottom trim
    if (i === 1) pRect(ctx, -u * 1.15, segLen * 0.2, u * 0.5, segLen * 0.65, P.capeTrim);
    if (i === segs - 1) pRect(ctx, -u * 1.15, segLen - u * 0.45, u * 1.45, u * 0.65, P.capeTrim);
    ctx.restore();
    cx -= Math.sin(ang) * segLen;
    cy += Math.cos(ang) * segLen;
  }
}

// Main character draw function.
export function drawHero(ctx, s) {
  const c = s.char;
  const isExt = s.scene === 'exterior';
  const h = isExt ? s.layout.exterior.characterHeight : s.layout.classroom.characterHeight;
  const u = h / 32; // classic Minecraft 32-pixel-tall model! (8 head + 12 body + 12 legs)

  ctx.save();
  ctx.translate(c.x, c.y);

  // Subtle ground shadow directly under the anchor (stays planted while hopping!)
  const strideLen = c.pose === 'run' ? 148 : 112;
  const hopU = ((c.distance % strideLen) + strideLen) % strideLen / strideLen;
  const isMoving = c.pose === 'run' || c.pose === 'walk';
  const hopAmp = c.pose === 'run' ? h * 0.26 : c.pose === 'walk' ? h * 0.075 : 0;
  const hopY = isMoving ? -Math.sin(Math.PI * hopU) * hopAmp : 0;
  const hopVel = isMoving ? -Math.cos(Math.PI * hopU) * Math.PI * hopAmp : 0;

  // Landing squash & launch stretch
  let scaleX = 1;
  let scaleY = 1;
  if (isMoving) {
    if (hopU < 0.14) {
      const sq = Math.sin((hopU / 0.14) * Math.PI) * 0.14;
      scaleX = 1 + sq;
      scaleY = 1 - sq * 0.85;
    } else if (hopU > 0.22 && hopU < 0.78) {
      scaleX = 0.95;
      scaleY = 1.05;
    }
  }

  // Contact shadow shrinks as the player jumps higher
  const shadowScale = clamp(1 + hopY / (h * 0.8), 0.55, 1) * (c.pose === 'enter' ? 1 - c.p : 1);
  ctx.save();
  ctx.globalAlpha = 0.34 * shadowScale;
  ctx.fillStyle = '#000';
  ctx.fillRect(-u * 5.2 * shadowScale, -u * 1.1, u * 10.4 * shadowScale, u * 2.2);
  ctx.restore();

  // Dust trail at ground level
  drawDustTrail(ctx, c, h, s.t, isExt);

  // Enter doorway: fade and subtly recede inside
  if (c.pose === 'enter') {
    const ep = easeInOut(c.p);
    ctx.globalAlpha = clamp(1 - ep * 1.08, 0, 1);
    const shrink = lerp(1, 0.74, ep);
    ctx.scale(shrink, shrink);
    ctx.translate(0, -ep * u * 1.2);
  }

  // Warm torch bounce light on the hero in the classroom
  const speedRatio = clamp(c.speed / 260, 0, 1);

  if (c.facing === 'right') {
    drawSideHero(ctx, u, c, s.t, hopY, hopVel, hopU, speedRatio, scaleX, scaleY, h);
    if (c.pose === 'open') drawOpenSparks(ctx, h, c.p);
  } else {
    drawBackHero(ctx, u, c, s.t, s.projector.on, s.projector.time, h);
  }

  ctx.restore();
}

function drawSideHero(ctx, u, c, t, hopY, hopVel, hopU, speedRatio, scaleX, scaleY, h) {
  let bodyLean = 0;
  let legSwing = 0;
  let armSwing = 0;
  let punchSwing = 0;
  let extraY = 0;
  let headBob = 0;

  if (c.pose === 'run') {
    bodyLean = 0.16 * clamp(speedRatio + 0.25, 0, 1);
    legSwing = Math.sin(hopU * Math.PI * 2) * 0.92;
    armSwing = -legSwing * 0.98;
    headBob = Math.cos(hopU * Math.PI * 2) * 0.08;
  } else if (c.pose === 'walk') {
    bodyLean = 0.07;
    legSwing = Math.sin(hopU * Math.PI * 2) * 0.6;
    armSwing = -legSwing * 0.65;
    headBob = Math.sin(hopU * Math.PI * 2) * 0.04;
  } else if (c.pose === 'stop') {
    // Little arrival bounce & look up at the door
    const bp = Math.sin(c.p * Math.PI);
    extraY = bp * u * 0.8;
    bodyLean = lerp(0.14, 0, easeOut(c.p));
    headBob = -0.1 * bp;
  } else if (c.pose === 'open') {
    // Crisp forward Minecraft right-click swing aimed at the door handle height
    punchSwing = -1.18 + Math.sin(c.p * Math.PI * 2.5) * 0.48;
    bodyLean = 0.1 * Math.sin(c.p * Math.PI);
    extraY = Math.sin(c.p * Math.PI * 2) * u * 0.4;
  } else if (c.pose === 'enter') {
    // Quick hop through the open oak door
    const ep = c.p;
    extraY = -Math.sin(ep * Math.PI) * u * 3.5;
    legSwing = Math.sin(ep * Math.PI * 3) * 0.65;
    armSwing = -legSwing * 0.55;
    bodyLean = 0.1;
  } else if (c.pose === 'stand') {
    // Idle breathing inside the classroom door
    extraY = Math.sin(t * 3.2) * u * 0.22;
    headBob = Math.sin(t * 2.2) * 0.05;
  }

  ctx.save();
  ctx.translate(0, hopY + extraY);
  ctx.scale(scaleX, scaleY);
  ctx.rotate(bodyLean);

  // Dimensions anchored at feet (y = 0)
  const hipY = -u * 12;
  const shoulderY = -u * 23.2;

  // Emerald cape streaming behind (drawn behind body)
  drawSideCape(ctx, -u * 2.2, shoulderY + u * 0.2, u, speedRatio, hopVel, t);

  // FAR ARM (left arm behind torso)
  ctx.save();
  ctx.translate(0, shoulderY + u * 1.5);
  ctx.rotate(-armSwing * 0.95);
  pRect(ctx, -u * 1.9, -u * 0.5, u * 3.8, u * 5.0, P.shirtDark);
  pRect(ctx, -u * 1.9, u * 4.5, u * 3.8, u * 7.2, P.skinDark);
  ctx.restore();

  // FAR LEG
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(-legSwing);
  pRect(ctx, -u * 2.0, 0, u * 4.0, u * 9.8, P.pantsDark);
  pRect(ctx, -u * 2.0, u * 9.8, u * 4.0, u * 2.2, P.bootDark);
  ctx.restore();

  // NEAR LEG
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(legSwing);
  pRect(ctx, -u * 2.0, 0, u * 4.0, u * 9.8, P.pantsMid);
  pRect(ctx, -u * 0.4, 0, u * 2.4, u * 9.8, P.pantsLight);
  pRect(ctx, -u * 2.0, u * 9.8, u * 4.0, u * 2.2, P.bootLight);
  pRect(ctx, -u * 2.0, u * 11.2, u * 4.0, u * 0.8, P.bootDark);
  ctx.restore();

  // TORSO (teal builder tunic with belt & shading)
  pRect(ctx, -u * 2.3, shoulderY, u * 4.6, u * 11.5, P.shirtMid);
  pRect(ctx, -u * 2.3, shoulderY, u * 1.6, u * 11.5, P.shirtDark);
  pRect(ctx, u * 0.6, shoulderY, u * 1.7, u * 11.5, P.shirtLight);
  // Subtle leather belt
  pRect(ctx, -u * 2.3, hipY - u * 1.8, u * 4.6, u * 1.8, '#4a321f');
  pRect(ctx, u * 0.2, hipY - u * 1.6, u * 1.4, u * 1.4, P.goldLight);

  // HEAD (classic 8x8 Minecraft cube)
  ctx.save();
  ctx.translate(0, shoulderY);
  ctx.rotate(headBob);
  // Skin base
  pRect(ctx, -u * 4.0, -u * 8.0, u * 8.0, u * 8.0, P.skinMid);
  pRect(ctx, -u * 4.0, -u * 8.0, u * 2.4, u * 8.0, P.skinDark);
  pRect(ctx, u * 1.6, -u * 8.0, u * 2.4, u * 8.0, P.skinLight);
  // Hair cap & sideburn
  pRect(ctx, -u * 4.0, -u * 8.0, u * 8.0, u * 2.8, P.hairDark);
  pRect(ctx, -u * 4.0, -u * 5.2, u * 3.0, u * 4.2, P.hairDark);
  pRect(ctx, -u * 4.0, -u * 8.0, u * 5.0, u * 1.1, P.hairLight);
  // Pixel eye facing right (classic crisp white + indigo pupil)
  pRect(ctx, u * 1.6, -u * 4.2, u * 2.1, u * 1.2, '#f8fafc');
  pRect(ctx, u * 2.6, -u * 4.2, u * 1.1, u * 1.2, '#3b2f8f');
  // Smile/beard shadow pixel
  pRect(ctx, u * 1.8, -u * 2.1, u * 2.2, u * 0.85, P.skinDark);
  ctx.restore();

  // SHOULDER PARROT perched on back shoulder!
  const flapBoost = c.pose === 'run' ? 0.8 : c.pose === 'open' ? 0.9 : 0.1;
  drawShoulderParrot(ctx, -u * 2.4, shoulderY - u * 1.1, u * 1.25, t, true, flapBoost);

  // NEAR ARM + DIAMOND PICKAXE
  ctx.save();
  ctx.translate(0, shoulderY + u * 1.5);
  const nearRot = c.pose === 'open' ? punchSwing : armSwing - (c.pose === 'run' ? 0.18 : 0);
  ctx.rotate(nearRot);
  // Sleeve
  pRect(ctx, -u * 1.9, -u * 0.5, u * 3.8, u * 5.0, P.shirtMid);
  pRect(ctx, u * 0.2, -u * 0.5, u * 1.7, u * 5.0, P.shirtLight);
  // Forearm
  pRect(ctx, -u * 1.9, u * 4.5, u * 3.8, u * 7.2, P.skinMid);
  pRect(ctx, u * 0.4, u * 4.5, u * 1.5, u * 7.2, P.skinLight);
  // Diamond Pickaxe held firmly in hand!
  ctx.save();
  ctx.translate(u * 0.6, u * 9.8);
  ctx.rotate(c.pose === 'open' ? 0.35 : 0.12);
  drawDiamondPickaxe(ctx, u * 0.38);
  ctx.restore();
  ctx.restore();

  ctx.restore();
}

// Back-facing character in the classroom (sit & seated).
function drawBackHero(ctx, u, c, t, projOn, projTime, h) {
  let sit = 0;
  let hopOffset = 0;
  let headTurn = 0;
  let armRaise = 0;

  if (c.pose === 'sit') {
    const p = clamp(c.p, 0, 1);
    sit = easeInOut(p);
    // Cute Minecraft sneak/crouch hop onto the oak stair chair!
    if (p < 0.45) {
      hopOffset = -Math.sin((p / 0.45) * Math.PI) * u * 4.5;
    } else {
      hopOffset = Math.sin(((p - 0.45) / 0.55) * Math.PI) * u * 0.9;
    }
    headTurn = Math.sin(p * Math.PI) * 0.1;
  } else if (c.pose === 'seated') {
    sit = 1;
    // Excited little bounce when projector flicks on at 10.5s!
    if (projOn && projTime < 0.65) {
      const rp = projTime / 0.65;
      hopOffset = -Math.sin(rp * Math.PI) * u * 2.4 * (1 - rp * 0.4);
      armRaise = Math.sin(rp * Math.PI) * 0.55;
    } else {
      hopOffset = Math.sin(t * 2.6) * u * 0.25;
      headTurn = projOn ? 0 : Math.sin(t * 1.4) * 0.08;
    }
  }

  const hipY = lerp(-u * 12, -u * 7.8, sit);
  const shoulderY = hipY - u * 11.4;

  ctx.save();
  ctx.translate(0, hopOffset);

  // Subtle legs tucked on chair floor
  pRect(ctx, -u * 4.0, hipY, u * 3.8, lerp(u * 12, u * 7.8, sit), P.pantsDark);
  pRect(ctx, u * 0.2, hipY, u * 3.8, lerp(u * 12, u * 7.8, sit), P.pantsMid);
  pRect(ctx, -u * 4.0, -u * 2.2, u * 3.8, u * 2.2, P.bootDark);
  pRect(ctx, u * 0.2, -u * 2.2, u * 3.8, u * 2.2, P.bootLight);

  // Left arm (with brief excited raise on reveal!)
  ctx.save();
  ctx.translate(-u * 5.6, shoulderY + u * 1.5);
  ctx.rotate(armRaise);
  pRect(ctx, -u * 1.9, -u * 0.5, u * 3.8, u * 4.8, P.shirtMid);
  pRect(ctx, -u * 1.9, u * 4.3, u * 3.8, u * 6.5, P.skinMid);
  ctx.restore();

  // Right arm (still holding diamond pickaxe peeking out)
  ctx.save();
  ctx.translate(u * 5.6, shoulderY + u * 1.5);
  ctx.rotate(-armRaise);
  pRect(ctx, -u * 1.9, -u * 0.5, u * 3.8, u * 4.8, P.shirtLight);
  pRect(ctx, -u * 1.9, u * 4.3, u * 3.8, u * 6.5, P.skinLight);
  ctx.save();
  ctx.translate(u * 0.8, u * 6.2);
  ctx.rotate(-0.25);
  drawDiamondPickaxe(ctx, u * 0.3);
  ctx.restore();
  ctx.restore();

  // Torso (broad teal back)
  pRect(ctx, -u * 4.2, shoulderY, u * 8.4, u * 11.6, P.shirtMid);
  pRect(ctx, -u * 4.2, shoulderY, u * 1.5, u * 11.6, P.shirtDark);
  pRect(ctx, u * 2.7, shoulderY, u * 1.5, u * 11.6, P.shirtLight);

  // Iconic EMERALD & GOLD CAPE draped neatly down the back!
  const capeSway = Math.sin(t * 2.8) * u * 0.35 + (projOn && projTime < 0.5 ? u * 0.5 : 0);
  const capeLen = lerp(u * 15, u * 12.5, sit);
  pRect(ctx, -u * 3.6, shoulderY + u * 0.2, u * 7.2, capeLen, P.capeMid);
  pRect(ctx, -u * 3.6, shoulderY + u * 0.2, u * 1.1, capeLen, P.capeDark);
  pRect(ctx, u * 2.5, shoulderY + u * 0.2, u * 1.1, capeLen, P.capeLight);
  // Gold diamond crest centered on the cape!
  pRect(ctx, -u * 1.1, shoulderY + u * 3.2, u * 2.2, u * 2.2, P.capeTrim);
  pRect(ctx, -u * 1.8, shoulderY + u * 4.2, u * 3.6, u * 1.4, P.capeTrim);
  pRect(ctx, -u * 0.6, shoulderY + u * 3.8, u * 1.2, u * 1.2, P.diamondLight);
  // Bottom gold border fluttering slightly
  pRect(ctx, -u * 3.6 + capeSway * 0.25, shoulderY + capeLen - u * 1.2, u * 7.2, u * 1.2, P.capeTrim);

  // Head from behind (rich dark hair cube + subtle cyan rim light during reveal!)
  ctx.save();
  ctx.translate(headTurn * u * 6, shoulderY);
  pRect(ctx, -u * 4.1, -u * 8.1, u * 8.2, u * 8.1, P.hairDark);
  pRect(ctx, -u * 2.5, -u * 7.6, u * 5.0, u * 3.5, P.hairLight);
  // Tiny strip of neck/skin at base
  pRect(ctx, -u * 3.8, -u * 1.2, u * 7.6, u * 1.2, P.skinDark);
  // Rim highlight when projector illuminates the room
  if (projOn) {
    ctx.globalAlpha = 0.45 * clamp(projTime / 0.4, 0, 1);
    pRect(ctx, -u * 4.1, -u * 8.1, u * 8.2, u * 1.0, P.diamondLight);
  }
  ctx.restore();

  // Shoulder parrot on left shoulder, perched cleanly above arm raise!
  const parrotBoost = projOn && projTime < 1.2 ? 1.0 : 0.08;
  drawShoulderParrot(ctx, -u * 4.9, shoulderY - u * 1.6, u * 1.15, t, false, parrotBoost);

  ctx.restore();
}

// Draw one of four iconic Minecraft classmates (seated, facing away from camera).
export function drawClassmate(ctx, x, y, kind, t, projOn, projTime) {
  const h = 152;
  const u = h / 32;
  const reactP = projOn ? clamp(projTime / 0.55, 0, 1) : 0;
  const hop = projOn && projTime < 0.55
    ? -Math.sin(reactP * Math.PI) * u * (kind === 'creeper' ? 2.8 : 1.6)
    : Math.sin(t * 2.2 + x * 0.02) * u * 0.3;

  ctx.save();
  ctx.translate(x, y + hop);

  const hipY = -u * 8.0;
  const shoulderY = hipY - u * 11.2;

  if (kind === 'alex') {
    // Green tunic & orange ponytail
    pRect(ctx, -u * 3.8, hipY, u * 3.6, u * 8.0, '#4d3b2b');
    pRect(ctx, u * 0.2, hipY, u * 3.6, u * 8.0, '#5c4633');
    pRect(ctx, -u * 6.8, shoulderY + u * 1.2, u * 3.0, u * 9.5, '#5b9e38');
    pRect(ctx, u * 3.8, shoulderY + u * 1.2, u * 3.0, u * 9.5, '#72bd48');
    pRect(ctx, -u * 4.0, shoulderY, u * 8.0, u * 11.4, '#67ab41');
    pRect(ctx, -u * 4.0, shoulderY + u * 8.8, u * 8.0, u * 1.8, '#6e4c2e');
    // Head
    pRect(ctx, -u * 4.1, shoulderY - u * 8.1, u * 8.2, u * 8.1, '#d97a2b');
    pRect(ctx, -u * 2.6, shoulderY - u * 7.8, u * 5.2, u * 3.2, '#f0943e');
    // Side ponytail resting over left shoulder!
    pRect(ctx, -u * 3.9, shoulderY - u * 1.8, u * 2.4, u * 7.2, '#c4641e');
    pRect(ctx, -u * 3.4, shoulderY - u * 1.8, u * 1.2, u * 6.0, '#eb8c34');
  } else if (kind === 'creeper') {
    // Classic speckled green Creeper peeking attentively over the desk!
    pRect(ctx, -u * 4.0, hipY, u * 3.8, u * 8.0, '#3e8e38');
    pRect(ctx, u * 0.2, hipY, u * 3.8, u * 8.0, '#4ea845');
    pRect(ctx, -u * 4.2, shoulderY + u * 0.5, u * 8.4, u * 11.0, '#4ca344');
    // Speckled pixel moss texture
    const r = rng(101);
    for (let i = 0; i < 18; i++) {
      const col = r() > 0.5 ? '#75d468' : '#2d6e28';
      pRect(ctx, -u * 4.0 + r() * u * 6.5, shoulderY + r() * u * 9.5, u * 1.4, u * 1.4, col);
    }
    // Head
    pRect(ctx, -u * 4.3, shoulderY - u * 8.3, u * 8.6, u * 8.3, '#52b847');
    for (let i = 0; i < 16; i++) {
      const col = r() > 0.45 ? '#88e079' : '#35802e';
      pRect(ctx, -u * 4.1 + r() * u * 6.8, shoulderY - u * 8.0 + r() * u * 6.8, u * 1.4, u * 1.4, col);
    }
    // Nervous white puff when projector flicks on!
    if (projOn && projTime < 1.1) {
      ctx.save();
      ctx.globalAlpha = (1 - projTime / 1.1) * 0.8;
      pRect(ctx, u * 4.8, shoulderY - u * 9.5 - projTime * 22, u * 2.1, u * 2.1, '#f8fafc');
      pRect(ctx, -u * 6.4, shoulderY - u * 8.0 - projTime * 16, u * 1.6, u * 1.6, '#e2e8f0');
      ctx.restore();
    }
  } else if (kind === 'villager') {
    // Classic brown-robed Villager with tall head
    pRect(ctx, -u * 4.8, hipY - u * 0.5, u * 9.6, u * 8.5, '#5e3c24');
    pRect(ctx, -u * 4.8, shoulderY, u * 9.6, u * 11.4, '#73492c');
    pRect(ctx, -u * 4.8, shoulderY, u * 1.6, u * 11.4, '#54341e');
    // Folded robe sash
    pRect(ctx, -u * 4.8, shoulderY + u * 6.0, u * 9.6, u * 2.0, '#452815');
    // Tall bald Villager head
    pRect(ctx, -u * 4.2, shoulderY - u * 10.2, u * 8.4, u * 10.2, '#b88360');
    pRect(ctx, -u * 4.2, shoulderY - u * 10.2, u * 1.8, u * 10.2, '#996a4a');
    pRect(ctx, u * 2.4, shoulderY - u * 10.2, u * 1.8, u * 10.2, '#cc9874');
  } else {
    // Diamond-Armor Knight player!
    pRect(ctx, -u * 3.9, hipY, u * 3.7, u * 8.0, P.diamondDark);
    pRect(ctx, u * 0.2, hipY, u * 3.7, u * 8.0, P.diamondMid);
    pRect(ctx, -u * 7.2, shoulderY + u * 1.0, u * 3.1, u * 4.6, P.diamondLight);
    pRect(ctx, u * 4.1, shoulderY + u * 1.0, u * 3.1, u * 4.6, P.diamondLight);
    pRect(ctx, -u * 7.2, shoulderY + u * 5.6, u * 3.1, u * 5.5, P.skinMid);
    pRect(ctx, u * 4.1, shoulderY + u * 5.6, u * 3.1, u * 5.5, P.skinLight);
    pRect(ctx, -u * 4.3, shoulderY - u * 0.3, u * 8.6, u * 11.8, P.diamondMid);
    pRect(ctx, -u * 4.3, shoulderY - u * 0.3, u * 8.6, u * 2.2, P.diamondLight);
    pRect(ctx, -u * 1.5, shoulderY + u * 3.0, u * 3.0, u * 4.2, '#e0ffff');
    // Diamond helmet
    pRect(ctx, -u * 4.5, shoulderY - u * 8.6, u * 9.0, u * 8.6, P.diamondMid);
    pRect(ctx, -u * 4.5, shoulderY - u * 8.6, u * 9.0, u * 2.0, P.diamondLight);
    pRect(ctx, -u * 4.5, shoulderY - u * 1.8, u * 9.0, u * 1.8, P.diamondDark);
    pRect(ctx, u * 1.6, shoulderY - u * 6.5, u * 1.8, u * 2.0, '#e8ffff');
  }

  // Rim highlight from projector screen on all classmates once turned on!
  if (projOn) {
    ctx.save();
    ctx.globalAlpha = 0.42 * clamp(projTime / 0.35, 0, 1);
    const topY = kind === 'villager' ? shoulderY - u * 10.2 : shoulderY - u * 8.3;
    pRect(ctx, -u * 4.2, topY, u * 8.4, u * 1.0, P.diamondLight);
    ctx.restore();
  }

  // Cute surprised floating yellow sparkle/! cube on projector flick-on
  if (projOn && projTime < 0.9) {
    const ep = projTime / 0.9;
    ctx.save();
    ctx.globalAlpha = 1 - ep;
    const ey = shoulderY - u * 12.5 - ep * 20;
    const ex = kind === 'creeper' ? -u * 5.2 : u * 5.0;
    pRect(ctx, ex, ey, u * 1.4, u * 1.4, P.goldLight);
    pRect(ctx, ex + u * 0.4, ey - u * 2.6, u * 0.7, u * 1.9, P.goldLight);
    ctx.restore();
  }

  ctx.restore();
}
