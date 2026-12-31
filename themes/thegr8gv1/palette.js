// palette.js: Minecraft-inspired block colors, pixel texture helpers, and
// pre-rendered glow sprites for fast canvas rendering.

import { rng } from '../../engine/helpers.js';

export const P = {
  // Golden-hour Overworld sky
  skyTop: '#243c7a',
  skyMidTop: '#4c6fb8',
  skyMid: '#9291c9',
  skyWarm: '#e6a073',
  skyHorizon: '#f8d28d',

  // Sun & clouds
  sunOuter: '#ffbe4f',
  sunInner: '#fff4c2',
  cloudTop: '#fff4e0',
  cloudSide: '#e0b89e',

  // Hills & foliage
  hillFar: '#4c618a',
  hillMid: '#3d6346',
  hillNear: '#4d7c3f',
  grassTop: '#7cbd3b',
  grassLight: '#97d44e',
  grassEdge: '#5b942b',
  grassDark: '#3f6d20',
  leafLight: '#6eab30',
  leafMid: '#4e8a23',
  leafDark: '#316117',

  // Earth & stone
  dirtBase: '#866043',
  dirtDark: '#6b4931',
  dirtLight: '#9c7150',
  stoneLight: '#a0a0a0',
  stoneMid: '#7d7d7d',
  stoneDark: '#595959',
  stoneDeep: '#3d3d3d',
  cobbleBorder: '#474747',

  // Wood
  oakLight: '#c89b60',
  oakMid: '#a97d47',
  oakDark: '#875f33',
  oakEdge: '#664623',
  spruceLight: '#7b5a3a',
  spruceMid: '#5e4229',
  spruceDark: '#422c1a',
  spruceDeep: '#2b1c10',
  logBark: '#634c33',
  logBarkDark: '#453320',
  logBarkLight: '#7d6243',
  logRing: '#b89262',

  // Building accents
  glassFrame: '#6a4829',
  glassGlow: '#ffdd88',
  glassWarm: '#ffaa44',
  glassDeep: '#4a3520',
  windowSky: '#8cc4e8',
  ironLight: '#c6cdd6',
  ironMid: '#8a94a0',
  ironDark: '#495059',
  lanternCore: '#fff2a6',
  lanternGlow: '#ffaa33',
  redstoneOff: '#4f1b18',
  redstoneOn: '#ff3b24',
  redstoneCore: '#ffcf91',

  // Classroom
  wallOakLight: '#b98d56',
  wallOakMid: '#9a7040',
  wallOakDark: '#78542c',
  bookshelfBg: '#261a12',
  goldLight: '#ffe066',
  goldMid: '#d9a426',
  goldDark: '#8c6212',
  obsidianDark: '#120d1f',
  obsidianMid: '#241838',
  obsidianLight: '#3c2a59',
  emeraldLight: '#5effa0',
  emeraldMid: '#22c55e',
  emeraldDark: '#157a3a',
  diamondLight: '#9ff8ff',
  diamondMid: '#3ad4e8',
  diamondDark: '#18889e',

  // Character (Minecraft builder / adventurer)
  skinLight: '#d89c78',
  skinMid: '#c4835f',
  skinDark: '#9e6243',
  hairDark: '#3d2516',
  hairLight: '#573620',
  shirtLight: '#2bb7c4',
  shirtMid: '#1d94a3',
  shirtDark: '#126b78',
  pantsLight: '#4e42a6',
  pantsMid: '#3a3185',
  pantsDark: '#26205c',
  bootDark: '#524943',
  bootLight: '#6e645c',
  capeLight: '#2fd474',
  capeMid: '#1ba352',
  capeDark: '#116b35',
  capeTrim: '#ffe066',
};

// Create an offscreen canvas of the given dimensions.
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Draw a radial glow sprite once so we can stamp it cheaply every frame.
export function makeGlowSprite(size, innerColor, midColor, outerColor = 'rgba(0,0,0,0)') {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, r * 0.04, r, r, r);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, outerColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

// Stamp a pre-rendered glow sprite centered at (x, y) using normal alpha
// blending (much faster than globalCompositeOperation = 'lighter' in software
// Canvas2D while still looking warm and luminous!).
export function stampGlow(ctx, sprite, x, y, radius, alpha = 1) {
  if (alpha <= 0.005) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prev;
}

// Draw a pixelated rectangle block snapped cleanly to integer pixels.
export function pRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Draw a single Minecraft-style textured block (beveled 8x8 pixel grid).
export function drawGrassTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  // Dirt base
  ctx.fillStyle = P.dirtBase;
  ctx.fillRect(x, y, s, s);
  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      const v = r();
      if (v < 0.25) ctx.fillStyle = P.dirtDark;
      else if (v < 0.45) ctx.fillStyle = P.dirtLight;
      else if (v < 0.5) ctx.fillStyle = P.stoneMid; // occasional pebble
      else continue;
      ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
    }
  }
  // Grass cap with overhanging pixel fringe
  const fringe = [2, 3, 2, 4, 2, 3, 3, 2];
  for (let px = 0; px < 8; px++) {
    const f = fringe[px] + (r() > 0.65 ? 1 : 0);
    for (let py = 0; py < f; py++) {
      if (py === 0) ctx.fillStyle = r() > 0.45 ? P.grassLight : P.grassTop;
      else if (py === f - 1) ctx.fillStyle = P.grassDark;
      else ctx.fillStyle = r() > 0.5 ? P.grassTop : P.grassEdge;
      ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
    }
  }
}

export function drawDirtTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  ctx.fillStyle = P.dirtBase;
  ctx.fillRect(x, y, s, s);
  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      const v = r();
      if (v < 0.28) ctx.fillStyle = P.dirtDark;
      else if (v < 0.52) ctx.fillStyle = P.dirtLight;
      else if (v < 0.57) ctx.fillStyle = P.stoneDark;
      else continue;
      ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
    }
  }
}

export function drawStoneBrickTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  ctx.fillStyle = P.stoneMid;
  ctx.fillRect(x, y, s, s);
  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      const v = r();
      if (v < 0.22) ctx.fillStyle = P.stoneLight;
      else if (v < 0.44) ctx.fillStyle = P.stoneDark;
      else continue;
      ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
    }
  }
  // Brick mortar lines
  ctx.fillStyle = P.stoneDeep;
  ctx.fillRect(x, y + 3 * u, s, Math.max(1, u * 0.7));
  ctx.fillRect(x, y + 7 * u, s, Math.max(1, u * 0.7));
  ctx.fillRect(x + 3 * u, y, Math.max(1, u * 0.7), 3.5 * u);
  ctx.fillRect(x + 7 * u, y + 3.5 * u, Math.max(1, u * 0.7), 4 * u);
  // Top highlight lip
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, s, Math.max(1, u * 0.6));
  ctx.fillRect(x, y + 3.7 * u, s, Math.max(1, u * 0.6));
}

export function drawCobbleTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  ctx.fillStyle = P.cobbleBorder;
  ctx.fillRect(x, y, s, s);
  const stones = [
    [0.05, 0.05, 0.42, 0.28],
    [0.52, 0.05, 0.43, 0.3],
    [0.05, 0.38, 0.28, 0.28],
    [0.38, 0.4, 0.57, 0.25],
    [0.05, 0.71, 0.48, 0.24],
    [0.58, 0.7, 0.37, 0.25],
  ];
  for (const [sx, sy, sw, sh] of stones) {
    const shade = r();
    const col = shade < 0.33 ? P.stoneLight : shade < 0.72 ? P.stoneMid : P.stoneDark;
    ctx.fillStyle = col;
    ctx.fillRect(x + sx * s, y + sy * s, sw * s, sh * s);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + sx * s, y + sy * s, sw * s, Math.max(1, s * 0.04));
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + sx * s, y + (sy + sh) * s - Math.max(1, s * 0.04), sw * s, Math.max(1, s * 0.04));
  }
}

export function drawPlankTile(ctx, x, y, s, seed = 1, palette = 'oak') {
  const r = rng(seed);
  const light = palette === 'spruce' ? P.spruceLight : P.oakLight;
  const mid = palette === 'spruce' ? P.spruceMid : P.oakMid;
  const dark = palette === 'spruce' ? P.spruceDark : P.oakDark;
  const edge = palette === 'spruce' ? P.spruceDeep : P.oakEdge;
  const u = s / 8;
  ctx.fillStyle = mid;
  ctx.fillRect(x, y, s, s);
  for (let row = 0; row < 4; row++) {
    const ry = y + row * 2 * u;
    for (let px = 0; px < 8; px++) {
      const v = r();
      if (v < 0.24) ctx.fillStyle = light;
      else if (v < 0.45) ctx.fillStyle = dark;
      else continue;
      ctx.fillRect(x + px * u, ry, Math.ceil(u), Math.ceil(u * 2));
    }
    // Horizontal groove
    ctx.fillStyle = edge;
    ctx.fillRect(x, ry + 2 * u - Math.max(1, u * 0.45), s, Math.max(1, u * 0.45));
    // Vertical seam staggered per row
    const seamX = x + ((row * 3 + 2) % 8) * u;
    ctx.fillRect(seamX, ry, Math.max(1, u * 0.45), 2 * u);
    // Subtle top highlight
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, ry, s, Math.max(1, u * 0.35));
  }
}

export function drawLogTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  ctx.fillStyle = P.logBark;
  ctx.fillRect(x, y, s, s);
  for (let px = 0; px < 8; px++) {
    const col = px % 2 === 0 ? P.logBarkDark : px === 3 || px === 5 ? P.logBarkLight : P.logBark;
    ctx.fillStyle = col;
    ctx.fillRect(x + px * u, y, Math.ceil(u), s);
    for (let py = 0; py < 8; py++) {
      if (r() < 0.22) {
        ctx.fillStyle = r() < 0.5 ? P.logBarkDark : P.logBarkLight;
        ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
      }
    }
  }
}

export function drawLeafTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  ctx.fillStyle = P.leafMid;
  ctx.fillRect(x, y, s, s);
  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      const v = r();
      if (v < 0.28) ctx.fillStyle = P.leafLight;
      else if (v < 0.58) ctx.fillStyle = P.leafDark;
      else if (v < 0.64) continue;
      else continue;
      ctx.fillRect(x + px * u, y + py * u, Math.ceil(u), Math.ceil(u));
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x, y + s - Math.max(1, u), s, Math.max(1, u));
}

export function drawBookshelfTile(ctx, x, y, s, seed = 1) {
  const r = rng(seed);
  const u = s / 8;
  // Wooden frame
  ctx.fillStyle = P.oakMid;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = P.oakEdge;
  ctx.fillRect(x, y, s, u * 0.5);
  ctx.fillRect(x, y + 3.8 * u, s, u * 0.6);
  ctx.fillRect(x, y + s - u * 0.5, s, u * 0.5);
  // Two recessed shelves
  const bookColors = ['#b83b3b', '#3b7db8', '#4fa357', '#d9a426', '#8d53a8', '#c96f32', '#e0d2b4'];
  for (const sy of [y + u * 0.6, y + 4.4 * u]) {
    const sh = 3.1 * u;
    ctx.fillStyle = P.bookshelfBg;
    ctx.fillRect(x + u * 0.4, sy, s - u * 0.8, sh);
    let bx = x + u * 0.55;
    while (bx < x + s - u * 0.9) {
      const bw = Math.max(u * 0.8, Math.min(u * (0.9 + r() * 0.7), x + s - u * 0.6 - bx));
      const bh = sh * (0.72 + r() * 0.28);
      ctx.fillStyle = bookColors[Math.floor(r() * bookColors.length)];
      ctx.fillRect(bx, sy + sh - bh, bw - 0.8, bh);
      // Spine highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx + 0.5, sy + sh - bh + 2, Math.max(1, bw - 2), 2);
      bx += bw;
    }
  }
}

// Draw a flickering Minecraft wall torch (stick + flame pixels + glow).
export function drawTorch(ctx, x, y, t, scale = 1, glowSprite = null, seed = 1) {
  const flicker = Math.sin(t * 14 + seed * 3.7) * 0.5 + Math.sin(t * 23 + seed * 1.3) * 0.5;
  const u = 4 * scale;
  // Stick
  pRect(ctx, x - u * 0.5, y - u * 2.5, u, u * 4.5, P.oakDark);
  pRect(ctx, x - u * 0.5, y - u * 2.5, u * 0.45, u * 4.5, P.oakLight);
  // Coal tip
  pRect(ctx, x - u * 0.6, y - u * 3.2, u * 1.2, u * 1.1, '#3b2414');
  // Flame (crisp pixel flame with slightly brighter core)
  const fh = u * (1.55 + 0.25 * flicker);
  pRect(ctx, x - u * 0.85, y - u * 3.1 - fh, u * 1.7, fh + u * 0.4, '#ff7b1c');
  pRect(ctx, x - u * 0.55, y - u * 3.1 - fh * 0.78, u * 1.1, fh * 0.78, '#ffdf6b');
  pRect(ctx, x - u * 0.3, y - u * 3.1 - fh * 0.48, u * 0.6, fh * 0.48, '#fffbe6');
  if (glowSprite) {
    stampGlow(ctx, glowSprite, x, y - u * 3.8, (46 + flicker * 4) * scale, 0.42 + flicker * 0.06);
  }
}

// Draw a hanging iron lantern with swaying chain.
export function drawLantern(ctx, x, y, t, scale = 1, glowSprite = null, seed = 1) {
  const sway = Math.sin(t * 1.6 + seed * 2.1) * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  const u = 3 * scale;
  // Chain
  ctx.fillStyle = P.ironDark;
  ctx.fillRect(-u * 0.3, 0, u * 0.6, u * 4);
  ctx.fillStyle = P.ironLight;
  ctx.fillRect(-u * 0.15, u * 0.8, u * 0.3, u * 1.2);
  // Cap
  pRect(ctx, -u * 1.6, u * 4, u * 3.2, u * 0.8, P.ironDark);
  pRect(ctx, -u * 2.2, u * 4.8, u * 4.4, u * 0.9, P.ironMid);
  // Glowing glass core
  pRect(ctx, -u * 1.7, u * 5.7, u * 3.4, u * 3.6, P.lanternGlow);
  pRect(ctx, -u * 1.0, u * 6.3, u * 2.0, u * 2.4, P.lanternCore);
  // Iron ribs
  ctx.fillStyle = P.ironDark;
  ctx.fillRect(-u * 1.9, u * 5.7, u * 0.55, u * 3.6);
  ctx.fillRect(u * 1.35, u * 5.7, u * 0.55, u * 3.6);
  // Base
  pRect(ctx, -u * 2.1, u * 9.3, u * 4.2, u * 0.9, P.ironDark);
  ctx.restore();
  if (glowSprite) {
    const f = Math.sin(t * 9 + seed * 5.3) * 0.06;
    stampGlow(ctx, glowSprite, x + Math.sin(sway) * u * 7, y + u * 7.5, 72 * scale, 0.56 + f);
  }
}

// Draw a classic Minecraft oak door filling rect (x, y, w, h) with perspective swing.
export function drawOakDoor(ctx, d, open, isExterior = true, t = 0) {
  // Interior void behind the door
  if (isExterior) {
    // Warm torchlit hallway inside when the front door opens
    const g = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
    g.addColorStop(0, '#2b180e');
    g.addColorStop(0.55, '#593318');
    g.addColorStop(1, '#3b210f');
    ctx.fillStyle = g;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    if (open > 0.02) {
      // Warm amber spill on the dark interior floor
      ctx.fillStyle = `rgba(255, 185, 75, ${0.28 * open})`;
      ctx.fillRect(d.x + 8, d.y + 18, d.w - 16, d.h - 24);
      // Faint silhouette of bookshelf inside
      ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
      ctx.fillRect(d.x + d.w * 0.55, d.y + 30, d.w * 0.35, d.h * 0.65);
    }
  } else {
    // Golden-hour sunlit sky visible outside when classroom door opens
    const g = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
    g.addColorStop(0, '#5a82c9');
    g.addColorStop(0.55, '#e8a878');
    g.addColorStop(0.75, '#6da836');
    g.addColorStop(1, '#75533a');
    ctx.fillStyle = g;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    if (open > 0.05) {
      // Subtle sun rays peeking in
      ctx.fillStyle = `rgba(255, 224, 150, ${0.22 * open * (0.92 + 0.08 * Math.sin(t * 2))})`;
      ctx.fillRect(d.x, d.y, d.w, d.h);
    }
  }

  // Swinging oak door leaf anchored on left hinge (d.x)
  const w = d.w * (1 - 0.84 * open);
  const edgeW = Math.max(0, 10 * open);
  ctx.save();
  // Door thickness edge visible as it swings open
  if (edgeW > 0.5) {
    ctx.fillStyle = P.oakEdge;
    ctx.fillRect(d.x + w, d.y, edgeW, d.h);
  }
  // Oak door face
  ctx.fillStyle = P.oakMid;
  ctx.fillRect(d.x, d.y, w, d.h);
  // Outer bevel
  ctx.fillStyle = P.oakEdge;
  const b = Math.max(2, w * 0.08);
  ctx.fillRect(d.x, d.y, w, 6);
  ctx.fillRect(d.x, d.y + d.h - 8, w, 8);
  ctx.fillRect(d.x, d.y, b, d.h);
  ctx.fillRect(d.x + w - b, d.y, b, d.h);

  // Vertical planks
  ctx.fillStyle = P.oakDark;
  for (let i = 1; i < 4; i++) {
    ctx.fillRect(d.x + (w * i) / 4, d.y + 6, Math.max(1, w * 0.025), d.h - 14);
  }
  // Upper window panes (2x2 Minecraft oak door style!)
  if (w > 18) {
    const padX = w * 0.14;
    const gapX = w * 0.08;
    const pw = (w - padX * 2 - gapX) / 2;
    const py1 = d.y + d.h * 0.1;
    const ph = d.h * 0.14;
    const py2 = py1 + ph + d.h * 0.05;
    const paneFill = isExterior ? `rgba(255, 214, 120, ${0.88 - 0.3 * open})` : `rgba(240, 198, 130, 0.72)`;
    for (const py of [py1, py2]) {
      for (const px of [d.x + padX, d.x + padX + pw + gapX]) {
        ctx.fillStyle = P.oakEdge;
        ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
        ctx.fillStyle = paneFill;
        ctx.fillRect(px, py, pw, ph);
        // Pixel glass glint
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(px + 2, py + 2, Math.max(2, pw * 0.35), Math.max(2, ph * 0.25));
      }
    }
    // Lower recessed oak panels
    const panelY = d.y + d.h * 0.54;
    const panelH = d.h * 0.36;
    for (const px of [d.x + padX, d.x + padX + pw + gapX]) {
      ctx.fillStyle = P.oakDark;
      ctx.fillRect(px, panelY, pw, panelH);
      ctx.fillStyle = P.oakLight;
      ctx.fillRect(px + 2, panelY + 2, pw - 4, panelH - 6);
      ctx.fillStyle = P.oakMid;
      ctx.fillRect(px + 4, panelY + 4, pw - 8, panelH - 10);
    }
    // Iron handle & hinges
    ctx.fillStyle = P.ironDark;
    ctx.fillRect(d.x + w - b - pw * 0.32, d.y + d.h * 0.45, Math.max(4, w * 0.11), 9);
    ctx.fillStyle = P.ironLight;
    ctx.fillRect(d.x + w - b - pw * 0.28, d.y + d.h * 0.45 + 2, Math.max(2, w * 0.07), 3);
    // Hinges on left edge
    ctx.fillStyle = P.ironMid;
    ctx.fillRect(d.x + 1, d.y + d.h * 0.2, Math.max(4, w * 0.08), 10);
    ctx.fillRect(d.x + 1, d.y + d.h * 0.72, Math.max(4, w * 0.08), 10);
  }
  ctx.restore();
}
