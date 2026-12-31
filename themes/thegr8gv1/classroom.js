// classroom.js: Cozy torchlit Minecraft library/classroom with bookshelves,
// oak-plank floor, pixel paintings, crafting table, furnace, desks with props,
// four iconic mob classmates, and a glowing obsidian-framed projector screen
// featuring a crisp 3D-extruded Minecraft-style Omarchy logo!

import { lerp, clamp, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
import {
  P, makeCanvas, pRect, stampGlow,
  drawPlankTile, drawStoneBrickTile, drawBookshelfTile, drawLogTile,
  drawCobbleTile, drawTorch, drawLantern, drawOakDoor,
} from './palette.js';
import { drawClassmate } from './character.js';

let roomCanvas = null;

// Pre-render a classic Minecraft Crafting Table block.
function drawCraftingTable(ctx, x, y, s) {
  pRect(ctx, x, y, s, s, P.oakMid);
  // Top grid face
  pRect(ctx, x, y, s, s * 0.24, P.oakDark);
  pRect(ctx, x + 4, y + 3, s - 8, s * 0.16, P.oakLight);
  // Grid lines
  for (let i = 1; i < 3; i++) {
    pRect(ctx, x + (s * i) / 3, y + 3, 2, s * 0.16, P.spruceDeep);
  }
  // Front tool silhouettes
  pRect(ctx, x + 6, y + s * 0.34, s - 12, s * 0.56, P.oakDark);
  pRect(ctx, x + 12, y + s * 0.42, 8, 22, P.ironLight); // saw/pliers
  pRect(ctx, x + s - 22, y + s * 0.42, 8, 22, P.ironMid);
  pRect(ctx, x + 22, y + s * 0.34, 4, s * 0.56, P.spruceDeep);
  pRect(ctx, x, y + s - 6, s, 6, P.spruceDark);
}

// Pre-render a classic Minecraft Furnace block (glowing fire animated in drawClassroom).
function drawFurnaceBase(ctx, x, y, s) {
  drawCobbleTile(ctx, x, y, s, 8401);
  // Top dark opening & lower firebox recess
  pRect(ctx, x + 8, y + s * 0.22, s - 16, s * 0.18, '#1f1f1f');
  pRect(ctx, x + 8, y + s * 0.54, s - 16, s * 0.32, '#1f1f1f');
  pRect(ctx, x + 6, y + s * 0.42, s - 12, 4, P.stoneLight);
}

// Pre-render a pixel-art framed Minecraft painting on the classroom wall.
function drawPainting(ctx, x, y, w, h, kind) {
  pRect(ctx, x - 6, y - 6, w + 12, h + 12, P.oakDark);
  pRect(ctx, x - 3, y - 3, w + 6, h + 6, P.oakLight);
  if (kind === 'sunset') {
    pRect(ctx, x, y, w, h * 0.45, '#4b6eb5');
    pRect(ctx, x, y + h * 0.45, w, h * 0.3, '#e89d6b');
    pRect(ctx, x + w * 0.62, y + h * 0.25, 16, 16, '#fff099');
    pRect(ctx, x, y + h * 0.72, w, h * 0.28, '#3f7d38');
    pRect(ctx, x + w * 0.15, y + h * 0.55, w * 0.3, h * 0.2, '#4c618a');
  } else {
    // Mini Creeper landscape portrait!
    pRect(ctx, x, y, w, h, '#2c5e36');
    pRect(ctx, x + w * 0.22, y + h * 0.18, w * 0.56, h * 0.66, '#58bd4d');
    pRect(ctx, x + w * 0.3, y + h * 0.3, 12, 12, '#142414');
    pRect(ctx, x + w * 0.56, y + h * 0.3, 12, 12, '#142414');
    pRect(ctx, x + w * 0.43, y + h * 0.45, 12, 14, '#142414');
    pRect(ctx, x + w * 0.35, y + h * 0.54, 8, 18, '#142414');
    pRect(ctx, x + w * 0.55, y + h * 0.54, 8, 18, '#142414');
  }
}

// Draw a miniature Minecraft desk prop.
function drawDeskProp(ctx, x, topY, index) {
  if (index === 0) {
    // Enchanted book + feather quill
    pRect(ctx, x - 48, topY - 8, 30, 8, '#7c2d12');
    pRect(ctx, x - 46, topY - 6, 26, 4, '#f8fafc');
    pRect(ctx, x - 44, topY - 12, 12, 4, '#a855f7');
    pRect(ctx, x + 30, topY - 18, 6, 18, '#e2e8f0');
  } else if (index === 1) {
    // Potted red poppy
    pRect(ctx, x + 32, topY - 14, 16, 14, '#9a5232');
    pRect(ctx, x + 38, topY - 26, 4, 12, P.grassDark);
    pRect(ctx, x + 33, topY - 34, 14, 10, '#e53e3e');
  } else if (index === 2) {
    // Our hero's desk: gleaming diamond apple / emerald + notebook!
    pRect(ctx, x - 50, topY - 8, 34, 8, P.emeraldDark);
    pRect(ctx, x - 48, topY - 11, 14, 4, P.diamondLight);
    pRect(ctx, x + 34, topY - 14, 14, 14, '#dc2626');
    pRect(ctx, x + 40, topY - 19, 3, 6, P.oakDark);
  } else if (index === 3) {
    // Glowing cyan potion bottle
    pRect(ctx, x - 46, topY - 18, 16, 18, '#e2e8f0');
    pRect(ctx, x - 44, topY - 12, 12, 10, '#38bdf8');
    pRect(ctx, x - 42, topY - 24, 8, 6, P.oakDark);
  } else {
    // Golden emerald stack
    pRect(ctx, x + 28, topY - 10, 22, 10, P.goldMid);
    pRect(ctx, x + 32, topY - 18, 14, 8, P.goldLight);
  }
}

export function initClassroom(layout) {
  const c = layout.classroom;
  roomCanvas = makeCanvas(1280, 720);
  const rctx = roomCanvas.getContext('2d');
  const T = 50;

  // Back wall: warm stone bricks at top, rich oak planks below
  for (let y = 0; y < c.wallBottomY; y += T) {
    for (let x = 0; x < 1280; x += T) {
      if (y < 100) {
        drawStoneBrickTile(rctx, x, y, T, 9000 + y * 3 + x);
      } else {
        drawPlankTile(rctx, x, y, T, 9500 + y * 3 + x, 'oak');
      }
    }
  }

  // Dark spruce ceiling beam & wainscot trim
  for (let x = 0; x < 1280; x += 64) {
    drawPlankTile(rctx, x, 0, 64, 9800 + x, 'spruce');
  }
  pRect(rctx, 0, c.wallBottomY - 18, 1280, 18, P.spruceDark);
  pRect(rctx, 0, c.wallBottomY - 18, 1280, 4, P.spruceLight);

  // Subtle recessed dark-spruce side pillars for architectural rhythm
  for (const px of [210, 1020]) {
    for (let y = 40; y < c.wallBottomY; y += 52) {
      drawLogTile(rctx, px, y, 44, 10100 + px + y);
    }
  }

  // Tall library BOOKSHELVES flanking both sides of the projector wall!
  for (let row = 0; row < 4; row++) {
    const by = c.wallBottomY - 18 - (row + 1) * 52;
    drawBookshelfTile(rctx, 254, by, 52, 11000 + row * 17);
    drawBookshelfTile(rctx, 306, by, 52, 11100 + row * 19);
    drawBookshelfTile(rctx, 916, by, 52, 11200 + row * 23);
    drawBookshelfTile(rctx, 968, by, 52, 11300 + row * 29);
  }
  // Bookshelf along the far right wall
  for (let row = 0; row < 3; row++) {
    const by = c.wallBottomY - 18 - (row + 1) * 52;
    drawBookshelfTile(rctx, 1168, by, 52, 11400 + row * 31);
  }

  // Classic Minecraft framed paintings above the bookshelves
  drawPainting(rctx, 268, 148, 84, 62, 'sunset');
  drawPainting(rctx, 926, 148, 84, 62, 'creeper');

  // Crafting Table & Furnace tucked neatly against the back wall
  drawCraftingTable(rctx, 1094, c.wallBottomY - 58, 58);
  drawFurnaceBase(rctx, 1168, c.wallBottomY - 58, 58);

  // Dark oak floor receding from wallBottomY (470) down to 720
  const floorGrad = rctx.createLinearGradient(0, c.wallBottomY, 0, 720);
  floorGrad.addColorStop(0, '#5a3d24');
  floorGrad.addColorStop(0.5, '#704d2f');
  floorGrad.addColorStop(1, '#4c321d');
  rctx.fillStyle = floorGrad;
  rctx.fillRect(0, c.wallBottomY, 1280, 720 - c.wallBottomY);

  // Crisp perspective plank grid across the floor
  const rPlank = rng(1234);
  for (let row = 0; row < 6; row++) {
    const y0 = c.wallBottomY + Math.pow(row / 6, 1.32) * (720 - c.wallBottomY);
    const y1 = c.wallBottomY + Math.pow((row + 1) / 6, 1.32) * (720 - c.wallBottomY);
    rctx.fillStyle = 'rgba(0,0,0,0.22)';
    rctx.fillRect(0, y0, 1280, 2);
    const cols = 10;
    for (let col = 0; col < cols; col++) {
      const shade = rPlank();
      if (shade < 0.25) rctx.fillStyle = 'rgba(255,220,170,0.06)';
      else if (shade < 0.5) rctx.fillStyle = 'rgba(0,0,0,0.08)';
      else continue;
      const sx = (col * 1280) / cols + (row % 2) * 54 - 27;
      rctx.fillRect(sx, y0 + 2, 1280 / cols, y1 - y0 - 2);
    }
    rctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let col = 0; col <= cols; col++) {
      const sx = (col * 1280) / cols + (row % 2) * 54;
      rctx.fillRect(sx, y0, 2, y1 - y0);
    }
  }

  // Soft wall-floor ambient occlusion
  const ao = rctx.createLinearGradient(0, c.wallBottomY, 0, c.wallBottomY + 46);
  ao.addColorStop(0, 'rgba(0,0,0,0.4)');
  ao.addColorStop(1, 'rgba(0,0,0,0)');
  rctx.fillStyle = ao;
  rctx.fillRect(0, c.wallBottomY, 1280, 46);

  // Subtle cozy red woven carpet strip under the middle walkway!
  pRect(rctx, 185, c.wallBottomY + 112, 910, 46, '#7f1d1d');
  pRect(rctx, 185, c.wallBottomY + 116, 910, 38, '#991b1b');
  pRect(rctx, 185, c.wallBottomY + 116, 910, 4, P.goldMid);
  pRect(rctx, 185, c.wallBottomY + 150, 910, 4, P.goldMid);

  // Oak door trim around the fixed classroom door
  const d = c.door;
  pRect(rctx, d.x - 10, d.y - 10, d.w + 20, d.h + 10, P.spruceDeep);
}

export function drawClassroomScene(ctx, s, glowAmber, glowCyan) {
  const c = s.layout.classroom;
  ctx.drawImage(roomCanvas, 0, 0);

  // Animated furnace firebox glow on the back right
  const furnX = 1168;
  const furnY = c.wallBottomY - 58;
  const fFlick = 0.7 + 0.3 * Math.sin(s.t * 11.5);
  pRect(ctx, furnX + 12, furnY + 34, 34, 15, '#ff6b1a');
  pRect(ctx, furnX + 16, furnY + 37, 26, 10, '#ffe066');
  stampGlow(ctx, glowAmber, furnX + 29, furnY + 41, 48, 0.34 * fFlick);

  // Hanging lanterns & wall torches lighting the library
  drawTorch(ctx, 232, 340, s.t, 1.0, glowAmber, 31);
  drawTorch(ctx, 1042, 340, s.t, 1.0, glowAmber, 41);
  drawLantern(ctx, 185, 52, s.t, 1.05, glowAmber, 7);
  drawLantern(ctx, 1095, 52, s.t, 1.05, glowAmber, 8);

  // Fixed classroom door on the left wall
  drawOakDoor(ctx, c.door, s.classroomDoor.open, false, s.t);
  if (s.classroomDoor.open > 0.04) {
    stampGlow(ctx, glowAmber, c.door.x + c.door.w * 0.5, c.door.y + c.door.h * 0.5, 130, 0.24 * s.classroomDoor.open);
  }

  // Dim room slightly when the projector turns on so the Omarchy screen shines!
  if (s.projector.on) {
    const dim = clamp(s.projector.time / 0.45, 0, 1) * 0.26;
    ctx.fillStyle = `rgba(8, 12, 28, ${dim})`;
    ctx.fillRect(0, 0, 1280, 720);
  }

  // Draw the five wooden desks + four iconic Minecraft classmates!
  const kinds = ['alex', 'creeper', null, 'villager', 'knight'];
  c.desks.forEach((desk, i) => {
    const dx = desk.x;
    const dy = desk.y;

    // Ground contact shadow under desk
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(dx - 76, dy - 6, 152, 14);

    // Desk back-facing oak slab & fence-post legs
    pRect(ctx, dx - 66, dy - 66, 12, 66, P.spruceDark);
    pRect(ctx, dx + 54, dy - 66, 12, 66, P.spruceDark);
    pRect(ctx, dx - 74, dy - 76, 148, 16, P.oakDark);
    pRect(ctx, dx - 74, dy - 76, 148, 5, P.oakLight);
    pRect(ctx, dx - 60, dy - 60, 120, 26, P.spruceMid);

    // Desk props on top!
    drawDeskProp(ctx, dx, dy - 76, i);

    // Wooden oak stair chair frame (behind hero / classmate)
    pRect(ctx, dx - 32, dy - 42, 64, 12, P.spruceMid);
    pRect(ctx, dx - 28, dy - 30, 8, 30, P.spruceDeep);
    pRect(ctx, dx + 20, dy - 30, 8, 30, P.spruceDeep);

    // Classmate seated at every desk except the middle seat!
    if (!desk.isSeat && kinds[i]) {
      drawClassmate(ctx, dx, dy, kinds[i], s.t, s.projector.on, s.projector.time);
    }
  });

  // Subtle cyan wash from projector (normal alpha, smaller radius = super fast!)
  if (s.projector.on) {
    stampGlow(ctx, glowCyan, 640, 265, 290, 0.14 * clamp(s.projector.time / 0.4, 0, 1));
  }
}

export function drawProjectorScreen(ctx, s, glowCyan, glowRed) {
  const sc = s.layout.classroom.screen;
  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;

  // Heavy obsidian & gold-trimmed map-wall frame around exact screen rect
  pRect(ctx, sc.x - 16, sc.y - 16, sc.w + 32, sc.h + 32, P.obsidianDark);
  pRect(ctx, sc.x - 12, sc.y - 12, sc.w + 24, sc.h + 24, P.obsidianMid);
  pRect(ctx, sc.x - 6, sc.y - 6, sc.w + 12, sc.h + 12, P.goldDark);
  pRect(ctx, sc.x - 4, sc.y - 4, sc.w + 8, sc.h + 8, P.goldMid);

  // Corner mounting blocks (redstone indicator lamps!)
  const lampOn = s.projector.on;
  const corners = [
    [sc.x - 16, sc.y - 16],
    [sc.x + sc.w - 4, sc.y - 16],
    [sc.x - 16, sc.y + sc.h - 4],
    [sc.x + sc.w - 4, sc.y + sc.h - 4],
  ];
  for (const [kx, ky] of corners) {
    pRect(ctx, kx, ky, 20, 20, P.spruceDeep);
    pRect(ctx, kx + 4, ky + 4, 12, 12, lampOn ? P.emeraldLight : P.redstoneOff);
  }

  if (!s.projector.on) {
    // Sleek dark obsidian screen when off
    pRect(ctx, sc.x, sc.y, sc.w, sc.h, '#0f101a');
    // Subtle dark pixel grid texture
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = sc.x; x < sc.x + sc.w; x += 24) {
      ctx.fillRect(x, sc.y, 1, sc.h);
    }
    for (let y = sc.y; y < sc.y + sc.h; y += 24) {
      ctx.fillRect(sc.x, y, sc.w, 1);
    }
    // Faint diagonal sheen
    ctx.save();
    ctx.beginPath();
    ctx.rect(sc.x, sc.y, sc.w, sc.h);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.beginPath();
    ctx.moveTo(sc.x + 80, sc.y);
    ctx.lineTo(sc.x + 150, sc.y);
    ctx.lineTo(sc.x + 50, sc.y + sc.h);
    ctx.lineTo(sc.x - 20, sc.y + sc.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // ON STATE (10.5s to 15s): Redstone power-up flicker + epic Minecraft Omarchy screen!
  const tt = s.projector.time;
  const flicker = tt < 0.24 && Math.floor(tt * 28) % 2 === 1;
  const reveal = easeInOut(clamp(tt / 0.55, 0, 1));

  // Translucent projector light beam rising from classroom.projector
  if (!flicker) {
    const proj = s.layout.classroom.projector;
    ctx.save();
    const beamGrad = ctx.createLinearGradient(proj.x, proj.y, cx, sc.y + sc.h);
    beamGrad.addColorStop(0, 'rgba(94, 255, 160, 0.24)');
    beamGrad.addColorStop(1, 'rgba(58, 212, 232, 0.04)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(proj.x - 16, proj.y);
    ctx.lineTo(proj.x + 16, proj.y);
    ctx.lineTo(sc.x + sc.w, sc.y + sc.h);
    ctx.lineTo(sc.x, sc.y + sc.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Screen interior clipped tightly to exact 480x270 rect
  ctx.save();
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();

  // Deep vibrant night-sky / Ender-Overworld backdrop
  const bg = ctx.createLinearGradient(sc.x, sc.y, sc.x, sc.y + sc.h);
  bg.addColorStop(0, '#0c1633');
  bg.addColorStop(0.58, '#13314c');
  bg.addColorStop(1, '#103b30');
  ctx.fillStyle = bg;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

  // Subtle scrolling pixel grid across the screen
  const gridOff = (tt * 14) % 24;
  ctx.fillStyle = 'rgba(110, 240, 255, 0.07)';
  for (let x = sc.x - 24 + gridOff; x < sc.x + sc.w + 24; x += 24) {
    ctx.fillRect(x, sc.y, 1, sc.h);
  }
  for (let y = sc.y; y < sc.y + sc.h; y += 24) {
    ctx.fillRect(sc.x, y, sc.w, 1);
  }

  // Bottom Minecraft grass & emerald horizon stripe inside the screen!
  const horY = sc.y + sc.h - 26;
  pRect(ctx, sc.x, horY + 8, sc.w, 20, P.dirtDark);
  pRect(ctx, sc.x, horY, sc.w, 10, P.grassTop);
  pRect(ctx, sc.x, horY, sc.w, 4, P.grassLight);
  // Floating glowing XP orbs drifting upward around the logo
  const rOrb = rng(777);
  for (let i = 0; i < 16; i++) {
    const ox = sc.x + 24 + rOrb() * (sc.w - 48);
    const speed = 18 + rOrb() * 24;
    const oy = sc.y + sc.h - ((rOrb() * sc.h + tt * speed) % (sc.h + 20));
    const sz = rOrb() > 0.5 ? 6 : 4;
    ctx.fillStyle = i % 3 === 0 ? P.diamondLight : P.emeraldLight;
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(tt * 8 + i * 2);
    ctx.fillRect(Math.round(ox), Math.round(oy), sz, sz);
  }
  ctx.globalAlpha = flicker ? 0.32 : 1;

  // Center radial glow behind the Omarchy wordmark
  stampGlow(ctx, glowCyan, cx, cy - 8, 175, 0.34 * reveal);

  // CRISP 3D-EXTRUDED MINECRAFT-STYLE OMARCHY LOGO!
  const logoSize = sc.w * lerp(0.7, 0.82, easeInOut(clamp(tt / 1.4, 0, 1)));
  // Deep shadow bevel (blocky extruded 3D look!)
  drawOmarchyLogo(ctx, cx + 5, cy + 1, logoSize, '#061322');
  drawOmarchyLogo(ctx, cx + 3, cy - 1, logoSize, '#0b3c4d');
  // Vibrant diamond-cyan to emerald gradient face
  const lg = ctx.createLinearGradient(cx, cy - 48, cx, cy + 40);
  lg.addColorStop(0, '#f0ffff');
  lg.addColorStop(0.38, '#7af5ff');
  lg.addColorStop(0.72, '#34e89e');
  lg.addColorStop(1, '#10b981');
  drawOmarchyLogo(ctx, cx, cy - 4, logoSize, lg);

  // Quick thin emerald scanline pulse in first 0.35s of turn-on (cleared before t=11s!)
  if (tt < 0.35) {
    const sy = sc.y + (tt / 0.35) * sc.h;
    ctx.fillStyle = 'rgba(180, 255, 250, 0.35)';
    ctx.fillRect(sc.x, sy - 3, sc.w, 6);
  }

  // Initial white power-on flash fading smoothly
  if (tt < 0.16) {
    ctx.fillStyle = `rgba(220, 255, 255, ${1 - tt / 0.16})`;
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  }

  ctx.restore();
}

export function drawClassroomForeground(ctx, s) {
  // Subtle projector hardware box resting at classroom.projector (640, 700)
  const p = s.layout.classroom.projector;
  pRect(ctx, p.x - 28, p.y - 26, 56, 28, P.ironDark);
  pRect(ctx, p.x - 24, p.y - 22, 48, 20, P.ironMid);
  // Glowing lens facing the screen
  pRect(ctx, p.x - 10, p.y - 26, 20, 8, s.projector.on ? P.diamondLight : '#1e293b');
  if (s.projector.on) {
    pRect(ctx, p.x - 6, p.y - 25, 12, 4, '#ffffff');
  }
}
