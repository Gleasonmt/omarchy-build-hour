// exterior.js: Golden-hour Minecraft Overworld village, blocky oak trees,
// drifting clouds, grazing sheep, grass/dirt ground, and the cozy
// Minecraft Village Academy building with torches, lanterns, and redstone door lamp.

import { rng } from '../../engine/helpers.js';
import {
  P, makeCanvas, pRect, stampGlow,
  drawGrassTile, drawDirtTile, drawStoneBrickTile, drawCobbleTile,
  drawPlankTile, drawLogTile, drawLeafTile, drawTorch, drawLantern, drawOakDoor,
} from './palette.js';

let skyCanvas = null;
let buildingCanvas = null;
let groundCanvas = null;
let cloudsData = [];

// Pre-render a classic blocky Minecraft oak tree onto a context.
function drawOakTree(ctx, baseX, groundY, tile = 32, heightBlocks = 5, seed = 1) {
  const r = rng(seed);
  // Trunk
  for (let i = 0; i < heightBlocks; i++) {
    drawLogTile(ctx, baseX - tile / 2, groundY - (i + 1) * tile, tile, seed + i * 7);
  }
  const topY = groundY - heightBlocks * tile;
  // Classic layered leaf canopy
  const layers = [
    { dy: -1, w: 5 },
    { dy: -2, w: 5 },
    { dy: -3, w: 3 },
    { dy: -4, w: 3 },
  ];
  for (const l of layers) {
    const startX = baseX - (l.w * tile) / 2;
    for (let i = 0; i < l.w; i++) {
      // Occasionally knock off a corner leaf for organic Minecraft shape
      if (l.w === 5 && (i === 0 || i === 4) && l.dy === -2 && r() > 0.55) continue;
      if (l.w === 3 && (i === 0 || i === 2) && l.dy === -4 && r() > 0.45) continue;
      drawLeafTile(ctx, startX + i * tile, topY + (l.dy + 1) * tile, tile, seed + l.dy * 19 + i * 11);
    }
  }
}

export function initExterior(layout, glowAmber) {
  const { groundY, building: b, door: d } = layout.exterior;

  // 1. Pre-render stepped golden-hour sky + distant voxel mountains + oak trees
  skyCanvas = makeCanvas(1280, 720);
  const sctx = skyCanvas.getContext('2d');

  // Stepped pixel sky bands (authentic Minecraft sunset vibe!)
  const bands = [
    [0, 100, P.skyTop],
    [100, 195, P.skyMidTop],
    [195, 295, P.skyMid],
    [295, 405, P.skyWarm],
    [405, groundY, P.skyHorizon],
  ];
  for (const [y0, y1, col] of bands) {
    pRect(sctx, 0, y0, 1280, y1 - y0 + 1, col);
  }
  // Soft dithered transitions between sky bands
  const rSky = rng(21);
  for (let i = 0; i < bands.length - 1; i++) {
    const seamY = bands[i][1];
    for (let x = 0; x < 1280; x += 16) {
      if (rSky() > 0.45) pRect(sctx, x, seamY - 12, 16, 12, bands[i + 1][2]);
      if (rSky() > 0.55) pRect(sctx, x, seamY, 16, 10, bands[i][2]);
    }
  }

  // Subtle stars peeking into the upper twilight blue
  const rStar = rng(99);
  for (let i = 0; i < 42; i++) {
    const sx = Math.floor(rStar() * 1280 / 4) * 4;
    const sy = Math.floor(rStar() * 175 / 4) * 4;
    const a = 0.25 + rStar() * 0.65;
    sctx.fillStyle = `rgba(255, 248, 224, ${a})`;
    sctx.fillRect(sx, sy, 4, 4);
  }

  // Iconic square Minecraft sunset sun on the left sky
  const sunX = 190;
  const sunY = 235;
  pRect(sctx, sunX - 58, sunY - 58, 116, 116, 'rgba(255, 190, 80, 0.26)');
  pRect(sctx, sunX - 42, sunY - 42, 84, 84, P.sunOuter);
  pRect(sctx, sunX - 30, sunY - 30, 60, 60, P.sunInner);

  // Far blocky mountain ridge (stepped 32px terraces)
  const rMtn = rng(42);
  let hFar = 385;
  for (let x = 0; x < 1280; x += 32) {
    hFar += (rMtn() - 0.5) * 48;
    hFar = Math.max(290, Math.min(440, hFar));
    const sy = Math.round(hFar / 16) * 16;
    pRect(sctx, x, sy, 32, groundY - sy, P.hillFar);
    pRect(sctx, x, sy, 32, 8, 'rgba(255, 212, 160, 0.16)');
  }

  // Mid forested blocky hill terrace
  const rHill = rng(77);
  let hMid = 485;
  for (let x = 0; x < 1280; x += 32) {
    hMid += (rHill() - 0.5) * 32;
    hMid = Math.max(440, Math.min(525, hMid));
    const sy = Math.round(hMid / 16) * 16;
    pRect(sctx, x, sy, 32, groundY - sy, P.hillMid);
    pRect(sctx, x, sy, 32, 10, P.hillNear);
  }

  // Classic Minecraft oak trees framing the running path & building right
  drawOakTree(sctx, 130, groundY, 34, 4, 101);
  drawOakTree(sctx, 370, groundY, 30, 4, 202);
  drawOakTree(sctx, 1205, groundY, 34, 5, 303);

  // Rustic wooden village fence running between trees on the left
  for (let fx = 18; fx < 520; fx += 44) {
    pRect(sctx, fx, groundY - 44, 12, 44, P.oakDark);
    pRect(sctx, fx + 2, groundY - 44, 5, 44, P.oakLight);
    if (fx < 480) {
      pRect(sctx, fx + 12, groundY - 36, 32, 8, P.oakMid);
      pRect(sctx, fx + 12, groundY - 20, 32, 8, P.oakMid);
      pRect(sctx, fx + 12, groundY - 36, 32, 2, P.oakLight);
    }
  }

  // Wooden village fence extending briefly to the right of building
  for (let fx = b.x + b.w + 8; fx < 1280; fx += 44) {
    pRect(sctx, fx, groundY - 44, 12, 44, P.oakDark);
    pRect(sctx, fx + 2, groundY - 44, 5, 44, P.oakLight);
    pRect(sctx, fx - 32, groundY - 36, 32, 8, P.oakMid);
    pRect(sctx, fx - 32, groundY - 20, 32, 8, P.oakMid);
  }

  // Seed drifting blocky clouds
  const rCloud = rng(314);
  cloudsData = [];
  for (let i = 0; i < 6; i++) {
    cloudsData.push({
      x: rCloud() * 1400,
      y: 44 + rCloud() * 135,
      w: 120 + Math.floor(rCloud() * 3) * 44,
      h: 22 + (rCloud() > 0.5 ? 10 : 0),
      speed: 8 + rCloud() * 7,
    });
  }

  // 2. Pre-render grass & dirt ground strip (groundY to 720)
  groundCanvas = makeCanvas(1280, 720);
  const gctx = groundCanvas.getContext('2d');
  const tile = 40;
  for (let x = 0; x < 1280; x += tile) {
    drawGrassTile(gctx, x, groundY, tile, 500 + x);
    drawDirtTile(gctx, x, groundY + tile, tile, 700 + x);
    drawDirtTile(gctx, x, groundY + tile * 2, tile, 900 + x);
  }
  // Cobblestone village path leading straight into the building door!
  for (let x = 0; x < d.x + d.w + 20; x += tile) {
    drawCobbleTile(gctx, x, groundY, tile, 1200 + x);
    // Keep thin lush grass trim at front edge for vibrancy
    pRect(gctx, x, groundY, tile, 4, 'rgba(255,255,255,0.16)');
  }
  // Stone doorstep right in front of the door
  drawStoneBrickTile(gctx, d.x - 16, groundY - 6, 48, 1500);
  drawStoneBrickTile(gctx, d.x + 32, groundY - 6, 48, 1501);
  drawStoneBrickTile(gctx, d.x + 80, groundY - 6, 48, 1502);

  // Cute pixel flowers & tall grass tufts along the background edge of groundY
  const rFlora = rng(888);
  for (let x = 16; x < 515; x += 26) {
    if (rFlora() < 0.45) {
      // Short grass tuft
      pRect(gctx, x, groundY - 12, 4, 12, P.grassDark);
      pRect(gctx, x + 5, groundY - 18, 4, 18, P.grassTop);
      pRect(gctx, x + 10, groundY - 10, 4, 10, P.grassLight);
    } else if (rFlora() < 0.65) {
      // Pixel poppy or dandelion
      pRect(gctx, x + 4, groundY - 16, 4, 16, P.grassDark);
      pRect(gctx, x, groundY - 24, 12, 10, rFlora() > 0.5 ? '#e53e3e' : '#facc15');
      pRect(gctx, x + 3, groundY - 21, 6, 4, rFlora() > 0.5 ? '#feb2b2' : '#fef08a');
    }
  }

  // 3. Pre-render the cozy Minecraft Village Academy building!
  buildingCanvas = makeCanvas(1280, 720);
  const bctx = buildingCanvas.getContext('2d');
  const T = 44; // block size on building facade

  // Cast soft shadow on ground beside building
  pRect(bctx, b.x - 14, groundY - 6, 18, 12, 'rgba(0,0,0,0.22)');

  // Main wall grid: cobblestone base row, oak planks mid wall, stone bricks upper floor
  const cols = Math.ceil(b.w / T);
  const rows = Math.ceil(b.h / T);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const bx = b.x + col * T;
      const by = b.y + b.h - (row + 1) * T;
      const clipW = Math.min(T, b.x + b.w - bx);
      const clipH = Math.min(T, by + T - b.y);
      if (clipW <= 0 || clipH <= 0) continue;

      const isCorner = col === 0 || col === cols - 1;
      const isPillar = bx <= d.x - 10 && bx + T >= d.x - 10 || bx <= d.x + d.w + 10 && bx + T >= d.x + d.w + 10;

      if (isCorner) {
        drawLogTile(bctx, bx, by, T, 2000 + row * 13 + col);
      } else if (row === 0 || row === 1) {
        drawCobbleTile(bctx, bx, by, T, 3000 + row * 17 + col);
      } else if (row >= 7) {
        drawStoneBrickTile(bctx, bx, by, T, 4000 + row * 19 + col);
      } else {
        drawPlankTile(bctx, bx, by, T, 5000 + row * 23 + col, 'oak');
      }

      // Vertical oak log trim flanking the door bay
      if (isPillar && row < 6 && !isCorner) {
        // leave slight framing around door
      }
    }
  }

  // Exact oak log pillars tightly framing the building corners & doorway
  for (let y = b.y; y < b.y + b.h; y += 44) {
    drawLogTile(bctx, b.x, y, 44, 6000 + y);
    drawLogTile(bctx, b.x + b.w - 44, y, 44, 6100 + y);
  }
  for (let y = d.y - 44; y < b.y + b.h; y += 44) {
    drawLogTile(bctx, d.x - 38, y, 38, 6200 + y);
    drawLogTile(bctx, d.x + d.w, y, 38, 6300 + y);
  }
  // Horizontal spruce beam dividing 1st & 2nd floor
  for (let x = b.x; x < b.x + b.w; x += 44) {
    drawPlankTile(bctx, x, b.y + 218, Math.min(44, b.x + b.w - x), 6500 + x, 'spruce');
  }

  // Iconic stepped dark-spruce pitched Minecraft roof with overhang!
  const roofSteps = 4;
  for (let i = 0; i < roofSteps; i++) {
    const ry = b.y - i * 26;
    const rx = b.x - 36 + i * 32;
    const rw = b.w + 72 - i * 64;
    for (let x = rx; x < rx + rw; x += 40) {
      drawPlankTile(bctx, x, ry, Math.min(40, rx + rw - x), 7000 + i * 97 + x, 'spruce');
    }
    // Roof lip overhang shadow
    pRect(bctx, rx, ry + 32, rw, 8, 'rgba(0,0,0,0.3)');
    // Crisp top snow/golden highlight rim
    pRect(bctx, rx, ry, rw, 4, 'rgba(255, 224, 165, 0.25)');
  }
  // Cobblestone chimney puffing pixel smoke on the right roof!
  drawCobbleTile(bctx, b.x + b.w - 140, b.y - 124, 44, 7900);
  drawCobbleTile(bctx, b.x + b.w - 140, b.y - 80, 44, 7901);

  // Warm glowing Minecraft glass-pane windows (2 rows flanking door bay)
  const windows = [
    // Ground floor left & right
    { x: b.x + 84, y: 400, w: 120, h: 96 },
    { x: b.x + b.w - 146, y: 400, w: 84, h: 96 },
    // Upper floor across facade
    { x: b.x + 84, y: 196, w: 112, h: 92 },
    { x: b.x + 258, y: 196, w: 124, h: 92 },
    { x: b.x + 448, y: 196, w: 112, h: 92 },
  ];
  for (const w of windows) {
    // Dark spruce outer frame
    pRect(bctx, w.x - 8, w.y - 8, w.w + 16, w.h + 16, P.spruceDeep);
    // Warm sunlit interior gradient
    const wg = bctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
    wg.addColorStop(0, '#ffe89c');
    wg.addColorStop(0.65, '#ffba52');
    wg.addColorStop(1, '#c97324');
    bctx.fillStyle = wg;
    bctx.fillRect(w.x, w.y, w.w, w.h);
    // Interior shelf silhouette for depth!
    pRect(bctx, w.x + 6, w.y + w.h * 0.56, w.w * 0.42, w.h * 0.44, 'rgba(84, 44, 18, 0.48)');
    pRect(bctx, w.x + w.w * 0.62, w.y + w.h * 0.42, w.w * 0.28, w.h * 0.58, 'rgba(84, 44, 18, 0.36)');
    // Window cross mullions
    pRect(bctx, w.x + w.w / 2 - 4, w.y, 8, w.h, P.spruceMid);
    pRect(bctx, w.x, w.y + w.h / 2 - 4, w.w, 8, P.spruceMid);
    // Diagonal pixel glint
    pRect(bctx, w.x + 8, w.y + 8, 18, 8, 'rgba(255,255,255,0.55)');
    pRect(bctx, w.x + 8, w.y + 18, 8, 8, 'rgba(255,255,255,0.45)');
    // Wooden window sill flower box!
    pRect(bctx, w.x - 10, w.y + w.h + 2, w.w + 20, 12, P.spruceMid);
    pRect(bctx, w.x - 10, w.y + w.h + 2, w.w + 20, 3, P.oakLight);
  }

  // Cozy wooden awning / porch roof over the doorway
  pRect(bctx, d.x - 52, d.y - 52, d.w + 104, 24, P.spruceDark);
  pRect(bctx, d.x - 52, d.y - 52, d.w + 104, 6, P.spruceLight);
  pRect(bctx, d.x - 52, d.y - 28, d.w + 104, 6, 'rgba(0,0,0,0.35)');
  // Stone trim around exact doorway rectangle
  pRect(bctx, d.x - 8, d.y - 8, d.w + 16, d.h + 8, P.stoneDeep);

  // Bake static warm window halos directly into buildingCanvas (zero per-frame cost!)
  if (glowAmber) {
    stampGlow(bctx, glowAmber, d.x - 135, 448, 86, 0.22);
    stampGlow(bctx, glowAmber, d.x + d.w + 95, 448, 78, 0.2);
    stampGlow(bctx, glowAmber, d.x - 140, 242, 74, 0.16);
    stampGlow(bctx, glowAmber, d.x + 5, 242, 78, 0.16);
    stampGlow(bctx, glowAmber, d.x + 185, 242, 72, 0.16);
  }
}

// Cute idling blocky Minecraft Sheep near the left fence!
function drawSheep(ctx, x, y, t) {
  const bob = Math.sin(t * 2.1) * 2;
  const chew = Math.sin(t * 3.8) > 0.5 ? 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-20, -3, 44, 6);
  // Legs
  pRect(ctx, -14, -18, 8, 18, '#cbb59d');
  pRect(ctx, 8, -18, 8, 18, '#cbb59d');
  // Fluffy wool body
  pRect(ctx, -20, -40 + bob, 44, 24, '#f5f2e9');
  pRect(ctx, -18, -38 + bob, 40, 10, '#ffffff');
  pRect(ctx, -20, -22 + bob, 44, 6, '#d9d4c7');
  // Head
  pRect(ctx, 18, -42 + bob + chew, 18, 18, '#d9c5ae');
  pRect(ctx, 16, -44 + bob + chew, 18, 7, '#f5f2e9');
  pRect(ctx, 30, -35 + bob + chew, 5, 5, '#1e293b');
  pRect(ctx, 27, -30 + bob + chew, 9, 4, '#f4a9a8');
  ctx.restore();
}

export function drawExteriorBackground(ctx, s, glowAmber) {
  const { groundY } = s.layout.exterior;

  // Pre-rendered stepped sunset sky, hills, trees, fences
  ctx.drawImage(skyCanvas, 0, 0);

  // Drifting chunky Minecraft voxel clouds
  for (const c of cloudsData) {
    const cx = ((c.x + s.t * c.speed) % 1560) - 180;
    pRect(ctx, cx, c.y + 8, c.w, c.h, P.cloudSide);
    pRect(ctx, cx, c.y, c.w, c.h - 4, P.cloudTop);
    pRect(ctx, cx + 18, c.y - 6, c.w - 36, 8, P.cloudTop);
  }

  // Rising chimney smoke cubes
  const chimX = s.layout.exterior.building.x + s.layout.exterior.building.w - 118;
  const chimY = s.layout.exterior.building.y - 126;
  for (let i = 0; i < 6; i++) {
    const life = ((s.t * 0.45 + i / 6) % 1);
    const sx = chimX + life * 48 + Math.sin(s.t * 2 + i) * 8;
    const sy = chimY - life * 96;
    const sz = 12 + life * 18;
    ctx.save();
    ctx.globalAlpha = (1 - life) * 0.48;
    pRect(ctx, sx - sz / 2, sy - sz / 2, sz, sz, '#f3ece1');
    ctx.restore();
  }

  // Cute idling Minecraft sheep by the fence
  drawSheep(ctx, 286, groundY - 4, s.t);

  // Grass & dirt ground strip
  ctx.drawImage(groundCanvas, 0, 0);

  // Floating golden sunset dust motes across the overworld
  const rMote = rng(515);
  for (let i = 0; i < 18; i++) {
    const mx = (rMote() * 1280 + s.t * (10 + rMote() * 12)) % 1280;
    const my = 180 + rMote() * 400 + Math.sin(s.t * 1.6 + i) * 14;
    const a = 0.25 + 0.3 * Math.sin(s.t * 2.5 + i * 1.9);
    ctx.save();
    ctx.globalAlpha = a;
    pRect(ctx, mx, my, 4, 4, '#fff4b8');
    ctx.restore();
  }
}

export function drawExteriorBuilding(ctx, s, glowAmber, glowRed) {
  const { door: d } = s.layout.exterior;
  ctx.drawImage(buildingCanvas, 0, 0);

  // Redstone lamp mounted right above the oak door — flips ON as the door opens!
  const lampOn = s.door.open > 0.05;
  const lx = d.x + d.w / 2 - 14;
  const ly = d.y - 42;
  pRect(ctx, lx - 3, ly - 3, 34, 34, P.spruceDeep);
  pRect(ctx, lx, ly, 28, 28, lampOn ? P.redstoneOn : P.redstoneOff);
  if (lampOn) {
    pRect(ctx, lx + 5, ly + 5, 18, 18, P.redstoneCore);
    stampGlow(ctx, glowRed, lx + 14, ly + 14, 58, 0.55 * s.door.open);
  } else {
    pRect(ctx, lx + 6, ly + 6, 16, 16, '#70221d');
  }

  // Swaying iron lanterns flanking the doorway
  drawLantern(ctx, d.x - 20, d.y - 28, s.t, 1.0, glowAmber, 1);
  drawLantern(ctx, d.x + d.w + 20, d.y - 28, s.t, 1.0, glowAmber, 2);

  // Wall torches flanking the far corners
  drawTorch(ctx, s.layout.exterior.building.x + 22, 460, s.t, 1.0, glowAmber, 11);
  drawTorch(ctx, s.layout.exterior.building.x + s.layout.exterior.building.w - 22, 460, s.t, 1.0, glowAmber, 22);
}

export function drawExteriorDoor(ctx, s, glowAmber) {
  const d = s.layout.exterior.door;
  drawOakDoor(ctx, d, s.door.open, true, s.t);
  // Warm spill of interior torchlight onto the doorstep as the door swings open
  if (s.door.open > 0.05) {
    stampGlow(ctx, glowAmber, d.x + d.w / 2, d.y + d.h, 110, 0.34 * s.door.open);
  }
}

export function drawExteriorForeground(ctx, s) {
  const { groundY } = s.layout.exterior;
  // A couple subtle swaying pixel grass blades at the bottom edge for parallax depth
  const sway = Math.sin(s.t * 2.4) * 3;
  for (const gx of [90, 260, 440, 1170]) {
    pRect(ctx, gx + sway * 0.6, groundY + 62, 6, 26, P.grassDark);
    pRect(ctx, gx + 8 + sway, groundY + 54, 6, 34, P.grassTop);
    pRect(ctx, gx + 16 + sway * 0.5, groundY + 68, 6, 20, P.grassEdge);
  }
}
