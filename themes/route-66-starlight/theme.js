// Route 66 Starlight — @maxwest
// Golden-hour mid-century Americana: a 1950s paper-route kid pedals a
// turquoise-and-chrome cruiser bicycle up to a small-town brick diner &
// screening hall, parks by the glowing marquee doors, strolls inside across
// the checkerboard diner floor past four friendly neighbors, and settles in
// for a 35mm Technicolor Omarchy reveal.

import {
  lerp,
  clamp,
  progress,
  easeIn,
  easeOut,
  easeInOut,
  rng,
  gait,
  joint,
  drawOmarchyLogo,
} from '../../engine/helpers.js';

// Palette: warm mid-century oil/gouache postcard Americana + chrome diner
const C = {
  // Sunset sky
  skyZenith: '#3b3058',
  skyUpper: '#7b4365',
  skyMid: '#cc6755',
  skyLow: '#f29c56',
  skyHorizon: '#fce09b',

  // Desert & highway
  mesaFar: '#99535c',
  mesaMid: '#b05647',
  mesaNear: '#8b3e33',
  mesaLit: '#e38853',
  asphalt: '#4a4347',
  sidewalk: '#ccb799',
  curbShade: '#8d7a62',

  // Starlight Hall exterior
  brickBase: '#a94839',
  brickDark: '#7d3025',
  brickLight: '#c45d46',
  creamTrim: '#f2e0be',
  creamShade: '#c7b08a',
  turquoise: '#3b9a94',
  turquoiseLight: '#6bc4bc',
  turquoiseDark: '#236463',
  lobbyWarm: '#ffbe63',
  lobbyDeep: '#9e471c',

  // Classroom / Starlight Diner & Screening Hall
  woodTrim: '#331b10',
  wainscot: '#542f1c',
  tileCream: '#d8c5a3',
  tileDark: '#2c2220',
  carpetRed: '#7c2429',
  carpetGold: '#c99749',
  velvetRed: '#9e262e',
  velvetDark: '#591319',
  formicaTop: '#d9d0be',
  formicaEdge: '#c8d4d9',
  screenFrame: '#29170f',

  // Character: paper-route kid & turquoise cruiser
  skin: '#f0bc94',
  skinShade: '#cc8f68',
  hair: '#4f2c1a',
  capRed: '#cf342b',
  capDark: '#911f19',
  jacket: '#ebd9b5',
  jacketShade: '#c4ae86',
  shirt: '#d94c38',
  jeans: '#385d7d',
  jeansDark: '#243f59',
  sneaker: '#2b292c',
  satchel: '#d9c298',
  satchelStrap: '#8a5d3b',
  paperWhite: '#f5efe0',
  bikeFrame: '#32a39b',
  bikeHighlight: '#83ded6',
  bikeDark: '#1c6360',
  chrome: '#e8edf0',
  chromeShade: '#9aa8b0',
  tire: '#2b292b',
  whitewall: '#ede6d6',
};

let extBgCanvas = null;
let extBldgCanvas = null;
let roomBgCanvas = null;
let dustSeeds = [];
let starSeeds = [];
let beamDustSeeds = [];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export async function setup({ layout }) {
  const rStar = rng(6601);
  starSeeds = Array.from({ length: 42 }, () => ({
    x: rStar() * 1280,
    y: 12 + rStar() * 190,
    r: 0.9 + rStar() * 1.4,
    phase: rStar() * Math.PI * 2,
  }));

  const rDust = rng(6602);
  dustSeeds = Array.from({ length: 34 }, () => ({
    x: rDust() * 1280,
    y: 160 + rDust() * 440,
    r: 1.0 + rDust() * 1.8,
    vx: 10 + rDust() * 18,
    phase: rDust() * Math.PI * 2,
  }));

  const rBeam = rng(6603);
  beamDustSeeds = Array.from({ length: 48 }, () => ({
    u: rBeam(),
    v: rBeam(),
    r: 0.9 + rBeam() * 1.7,
    speed: 0.04 + rBeam() * 0.08,
    wobble: rBeam() * Math.PI * 2,
  }));

  extBgCanvas = makeCanvas(1280, 720);
  renderExteriorBackground(extBgCanvas.getContext('2d'), layout);

  // 2x resolution for crisp zoom on the marquee door push-in
  extBldgCanvas = makeCanvas(2560, 1440);
  const bctx = extBldgCanvas.getContext('2d');
  bctx.scale(2, 2);
  renderBuildingStatic(bctx, layout);

  roomBgCanvas = makeCanvas(1280, 720);
  renderClassroomStatic(roomBgCanvas.getContext('2d'), layout);
}

// ============================================================================
// STATIC LAYER PRE-RENDERERS
// ============================================================================

function renderExteriorBackground(ctx, layout) {
  const gy = layout.exterior.groundY; // 600
  const horizonY = 478;

  // Sunset gradient sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0.0, C.skyZenith);
  sky.addColorStop(0.24, C.skyUpper);
  sky.addColorStop(0.55, C.skyMid);
  sky.addColorStop(0.82, C.skyLow);
  sky.addColorStop(1.0, C.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, horizonY + 10);

  // Setting sun glow near left-center horizon
  const sunGlow = ctx.createRadialGradient(260, horizonY - 25, 10, 260, horizonY - 25, 340);
  sunGlow.addColorStop(0, 'rgba(255, 244, 195, 0.85)');
  sunGlow.addColorStop(0.35, 'rgba(255, 195, 118, 0.42)');
  sunGlow.addColorStop(1, 'rgba(255, 150, 88, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 80, 700, 420);

  // Painterly golden-hour cloud bands
  drawCloudBand(ctx, 180, 150, 310, 24);
  drawCloudBand(ctx, 430, 115, 260, 18);
  drawCloudBand(ctx, 790, 95, 340, 20);
  drawCloudBand(ctx, 100, 240, 250, 16);
  drawCloudBand(ctx, 370, 220, 220, 14);

  // Distant desert mesa range
  ctx.fillStyle = C.mesaFar;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(0, 438);
  ctx.lineTo(75, 432);
  ctx.lineTo(105, 385);
  ctx.lineTo(185, 383);
  ctx.lineTo(212, 430);
  ctx.lineTo(320, 434);
  ctx.lineTo(355, 396);
  ctx.lineTo(420, 395);
  ctx.lineTo(455, 435);
  ctx.lineTo(540, 440);
  ctx.lineTo(1280, 445);
  ctx.lineTo(1280, horizonY);
  ctx.closePath();
  ctx.fill();

  drawMesa(ctx, 68, horizonY + 8, 168, 112, C.mesaMid, C.mesaLit);
  drawMesa(ctx, 395, horizonY + 10, 185, 92, C.mesaNear, C.mesaLit);
  drawMesa(ctx, 255, horizonY + 10, 92, 54, '#a64d3f', '#df8552');

  // Desert flats
  const desert = ctx.createLinearGradient(0, horizonY, 0, gy - 46);
  desert.addColorStop(0, '#c77c51');
  desert.addColorStop(1, '#9c6042');
  ctx.fillStyle = desert;
  ctx.fillRect(0, horizonY, 1280, gy - horizonY);

  const rScrub = rng(6610);
  for (let i = 0; i < 38; i++) {
    const sx = rScrub() * 540;
    const sy = horizonY + 14 + rScrub() * 64;
    const sw = 8 + rScrub() * 14;
    ctx.fillStyle = i % 2 ? '#614a35' : '#4f4431';
    ctx.beginPath();
    ctx.ellipse(sx, sy, sw, sw * 0.42, 0, Math.PI, 0);
    ctx.fill();
  }

  // Wooden picket fence to the right of Starlight Hall (resting behind the sidewalk)
  ctx.fillStyle = '#c8b496';
  ctx.fillRect(1140, 536, 140, 6);
  ctx.fillRect(1140, 568, 140, 6);
  for (let fx = 1152; fx < 1280; fx += 20) {
    ctx.fillStyle = '#dec9aa';
    ctx.beginPath();
    ctx.moveTo(fx, 594);
    ctx.lineTo(fx, 524);
    ctx.lineTo(fx + 6, 514);
    ctx.lineTo(fx + 12, 524);
    ctx.lineTo(fx + 12, 594);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(70,40,25,0.22)';
    ctx.fillRect(fx + 9, 524, 3, 70);
  }

  // Wooden utility poles & sagging power lines (planted on the desert shoulder behind sidewalk)
  const poles = [
    { x: 118, top: 318, bot: 576, w: 6, arm: 28 },
    { x: 288, top: 278, bot: 582, w: 8, arm: 38 },
    { x: 478, top: 215, bot: 590, w: 11, arm: 52 },
  ];
  ctx.strokeStyle = 'rgba(65, 36, 30, 0.58)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < poles.length; i++) {
    const p1 = poles[i];
    const p2 = poles[i + 1] || { x: 640, top: 225, arm: 30 };
    for (const side of [-1, 1]) {
      const x1 = p1.x + side * (p1.arm * 0.72);
      const y1 = p1.top + 14;
      const x2 = p2.x + side * (p2.arm * 0.72);
      const y2 = p2.top + 14;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 28, x2, y2);
      ctx.stroke();
    }
  }
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-20, 345);
    ctx.quadraticCurveTo(45, 366, poles[0].x + side * 20, poles[0].top + 14);
    ctx.stroke();
  }
  for (const p of poles) {
    ctx.fillStyle = '#5e3d2b';
    ctx.fillRect(p.x - p.w / 2, p.top, p.w, p.bot - p.top);
    ctx.fillStyle = '#8f5e3e';
    ctx.fillRect(p.x - p.w / 2, p.top, p.w * 0.35, p.bot - p.top);
    ctx.fillStyle = '#523424';
    ctx.fillRect(p.x - p.arm, p.top + 10, p.arm * 2, 6);
    ctx.fillStyle = '#5db8b0';
    ctx.fillRect(p.x - p.arm * 0.76, p.top + 5, 5, 6);
    ctx.fillRect(p.x + p.arm * 0.76 - 5, p.top + 5, 5, 6);
  }

  drawRoute66Sign(ctx, 215, 586);

  // Desert shoulder border right behind the sidewalk
  ctx.fillStyle = '#7d634d';
  ctx.fillRect(0, 588, 1280, 8);

  // Wide sunlit concrete sidewalk stretching IN FRONT OF the building wall (y = 594..654)
  // The building wall and door bottom sit cleanly on the back edge at groundY = 600!
  const curbY = 654;
  const walk = ctx.createLinearGradient(0, 594, 0, curbY);
  walk.addColorStop(0, '#c6b090');
  walk.addColorStop(0.2, C.sidewalk);
  walk.addColorStop(1, '#b69f80');
  ctx.fillStyle = walk;
  ctx.fillRect(0, 594, 1280, curbY - 594);

  // Perspective sidewalk expansion joints
  ctx.strokeStyle = 'rgba(92, 72, 54, 0.34)';
  ctx.lineWidth = 1.5;
  for (let x = 20; x < 1280; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 594);
    ctx.lineTo(x + (x - 640) * 0.08, curbY);
    ctx.stroke();
  }
  // Subtle sidewalk seam parallel to the wall
  ctx.strokeStyle = 'rgba(92, 72, 54, 0.2)';
  ctx.beginPath();
  ctx.moveTo(0, 624);
  ctx.lineTo(1280, 624);
  ctx.stroke();

  // Stepped concrete curb lip between sidewalk and Route 66 highway
  ctx.fillStyle = '#e0cfb3';
  ctx.fillRect(0, curbY - 2, 1280, 3);
  ctx.fillStyle = C.curbShade;
  ctx.fillRect(0, curbY + 1, 1280, 8);
  ctx.fillStyle = 'rgba(28, 16, 12, 0.35)';
  ctx.fillRect(0, curbY + 9, 1280, 3);

  // Route 66 dusk asphalt highway in foreground (curbY + 9 .. 720)
  const roadTop = curbY + 9;
  const road = ctx.createLinearGradient(0, roadTop, 0, 720);
  road.addColorStop(0, '#5a4d4c');
  road.addColorStop(0.35, C.asphalt);
  road.addColorStop(1, '#332c2f');
  ctx.fillStyle = road;
  ctx.fillRect(0, roadTop, 1280, 720 - roadTop);

  const sheen = ctx.createLinearGradient(0, roadTop, 1280, roadTop);
  sheen.addColorStop(0, 'rgba(244, 154, 88, 0.24)');
  sheen.addColorStop(0.5, 'rgba(244, 154, 88, 0.10)');
  sheen.addColorStop(1, 'rgba(255, 200, 120, 0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, roadTop, 1280, 720 - roadTop);

  // Weathered dashed yellow highway centerline
  ctx.fillStyle = 'rgba(235, 185, 86, 0.72)';
  for (let x = 24; x < 1280; x += 126) {
    ctx.fillRect(x, 690, 72, 6);
  }

  const rRoad = rng(6615);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,220,180,0.08)' : 'rgba(20,12,15,0.16)';
    ctx.fillRect(rRoad() * 1280, roadTop + 4 + rRoad() * (716 - roadTop), 2 + rRoad() * 3, 2);
  }
}

function drawCloudBand(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 156, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, h, 0, 0, Math.PI * 2);
  ctx.ellipse(x - w * 0.26, y + 4, w * 0.3, h * 0.72, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.28, y + 3, w * 0.34, h * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(176, 84, 92, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + h * 0.45, w * 0.46, h * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMesa(ctx, cx, baseY, w, h, mainColor, litColor) {
  const half = w / 2;
  ctx.save();
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.moveTo(cx - half, baseY);
  ctx.lineTo(cx - half * 0.66, baseY - h * 0.34);
  ctx.lineTo(cx - half * 0.52, baseY - h);
  ctx.lineTo(cx + half * 0.46, baseY - h);
  ctx.lineTo(cx + half * 0.58, baseY - h * 0.38);
  ctx.lineTo(cx + half, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = litColor;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(cx - half, baseY);
  ctx.lineTo(cx - half * 0.66, baseY - h * 0.34);
  ctx.lineTo(cx - half * 0.52, baseY - h);
  ctx.lineTo(cx - half * 0.28, baseY - h);
  ctx.lineTo(cx - half * 0.38, baseY - h * 0.34);
  ctx.lineTo(cx - half * 0.62, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRoute66Sign(ctx, x, groundY) {
  ctx.save();
  ctx.fillStyle = '#5c4637';
  ctx.fillRect(x - 3, groundY - 82, 6, 82);
  ctx.translate(x, groundY - 76);
  ctx.fillStyle = '#f2e6cf';
  ctx.strokeStyle = '#382c26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -21);
  ctx.lineTo(20, -21);
  ctx.lineTo(20, 2);
  ctx.quadraticCurveTo(20, 17, 0, 23);
  ctx.quadraticCurveTo(-20, 17, -20, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#382c26';
  ctx.fillRect(-16, -10, 32, 1.5);
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('US', 0, -12);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('66', 0, 11);
  ctx.restore();
}

function renderBuildingStatic(ctx, layout) {
  const d = layout.exterior.door; // { x: 860, y: 420, w: 110, h: 180 }
  const bx = 556;
  const bw = 606;
  const topY = 178;
  const botY = layout.exterior.groundY; // 600

  ctx.fillStyle = 'rgba(42, 22, 18, 0.25)';
  ctx.fillRect(bx - 10, botY - 8, bw + 20, 12);

  // Red-brick theater & diner facade
  ctx.fillStyle = C.brickBase;
  ctx.beginPath();
  ctx.moveTo(bx, botY);
  ctx.lineTo(bx, topY + 26);
  ctx.lineTo(bx + 108, topY + 26);
  ctx.lineTo(bx + 108, topY);
  ctx.lineTo(bx + 218, topY);
  ctx.quadraticCurveTo(bx + bw / 2, topY - 48, bx + bw - 218, topY);
  ctx.lineTo(bx + bw - 108, topY);
  ctx.lineTo(bx + bw - 108, topY + 26);
  ctx.lineTo(bx + bw, topY + 26);
  ctx.lineTo(bx + bw, botY);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  const rBrick = rng(6620);
  for (let row = 0; row < 40; row++) {
    const ry = topY - 44 + row * 12;
    const offset = (row % 2) * 14;
    for (let col = -1; col < 24; col++) {
      const v = rBrick();
      if (v < 0.25) ctx.fillStyle = C.brickDark;
      else if (v < 0.45) ctx.fillStyle = C.brickLight;
      else continue;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(bx + col * 28 + offset, ry, 26, 10);
    }
  }
  const wash = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  wash.addColorStop(0, 'rgba(255, 186, 108, 0.22)');
  wash.addColorStop(0.6, 'rgba(255, 186, 108, 0.0)');
  wash.addColorStop(1, 'rgba(42, 18, 22, 0.24)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = wash;
  ctx.fillRect(bx, topY - 50, bw, botY - topY + 60);
  ctx.restore();

  // Cream limestone coping trim
  ctx.strokeStyle = C.creamTrim;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 4, topY + 26);
  ctx.lineTo(bx + 108, topY + 26);
  ctx.lineTo(bx + 108, topY);
  ctx.lineTo(bx + 218, topY);
  ctx.quadraticCurveTo(bx + bw / 2, topY - 48, bx + bw - 218, topY);
  ctx.lineTo(bx + bw - 108, topY);
  ctx.lineTo(bx + bw - 108, topY + 26);
  ctx.lineTo(bx + bw + 4, topY + 26);
  ctx.stroke();

  // Roof arch star medallion
  const midX = bx + bw / 2;
  ctx.fillStyle = C.creamTrim;
  ctx.beginPath();
  ctx.arc(midX, topY + 18, 26, Math.PI, 0);
  ctx.lineTo(midX + 26, topY + 40);
  ctx.lineTo(midX - 26, topY + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.turquoiseDark;
  ctx.beginPath();
  ctx.arc(midX, topY + 20, 18, Math.PI, 0);
  ctx.lineTo(midX + 18, topY + 34);
  ctx.lineTo(midX - 18, topY + 34);
  ctx.closePath();
  ctx.fill();
  drawStar(ctx, midX, topY + 16, 5, 9, 4, '#f7d274');

  ctx.fillStyle = C.creamShade;
  ctx.fillRect(bx, botY - 22, bw, 22);

  // Storefront windows with generous padding & pure 1950s Route 66 diner/cinema copy!
  const doorLeft = d.x - 12; // 848
  const doorRight = d.x + d.w + 12; // 982

  drawStorefrontWindow(ctx, bx + 32, 405, 118, 175, {
    kicker: 'DINER',
    lines: ['HOT PIE', '& MALTS'],
    footer: '25¢',
    accent: '#9e3328',
  });
  drawStorefrontWindow(ctx, bx + 164, 405, 118, 175, {
    kicker: 'TONIGHT',
    lines: ['8:00 PM', 'FEATURE'],
    footer: '★ 35MM ★',
    accent: '#236463',
  });
  drawStorefrontWindow(ctx, doorRight + 18, 405, 134, 175, {
    kicker: 'FOUNTAIN',
    lines: ['ICE COLD', 'SODA POP'],
    footer: 'OPEN',
    accent: '#b53126',
    openBadge: true,
  });

  // Turquoise-enamel door surround
  ctx.fillStyle = C.turquoiseDark;
  ctx.fillRect(doorLeft, d.y - 16, doorRight - doorLeft, d.h + 16);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(doorLeft + 3, d.y - 13, doorRight - doorLeft - 6, d.h + 13);

  // Art-Deco vertical corner pilasters
  for (const px of [bx + 8, bx + bw - 22]) {
    ctx.fillStyle = C.creamTrim;
    ctx.fillRect(px, topY + 30, 14, botY - topY - 52);
    ctx.fillStyle = C.creamShade;
    ctx.fillRect(px + 9, topY + 30, 5, botY - topY - 52);
  }

  // Cantilevered turquoise & cream diner-theater marquee canopy
  const mqX = bx + 22;
  const mqW = bw - 44;
  const mqY = 294;
  const mqH = 74;

  ctx.fillStyle = 'rgba(40, 16, 12, 0.34)';
  ctx.fillRect(mqX + 8, mqY + mqH, mqW - 16, 14);

  ctx.strokeStyle = '#3d2c28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mqX + 52, mqY);
  ctx.lineTo(mqX + 95, topY + 42);
  ctx.moveTo(mqX + mqW - 52, mqY);
  ctx.lineTo(mqX + mqW - 95, topY + 42);
  ctx.stroke();

  ctx.fillStyle = C.turquoiseDark;
  ctx.beginPath();
  ctx.roundRect(mqX, mqY, mqW, mqH, 6);
  ctx.fill();
  ctx.fillStyle = C.turquoise;
  ctx.beginPath();
  ctx.roundRect(mqX + 4, mqY + 4, mqW - 8, mqH - 12, 4);
  ctx.fill();

  const boardGrad = ctx.createLinearGradient(0, mqY + 12, 0, mqY + mqH - 14);
  boardGrad.addColorStop(0, '#fff9df');
  boardGrad.addColorStop(1, '#f3d89b');
  ctx.fillStyle = boardGrad;
  ctx.fillRect(mqX + 22, mqY + 13, mqW - 44, mqH - 28);

  ctx.strokeStyle = 'rgba(130, 82, 46, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mqX + 24, mqY + 26);
  ctx.lineTo(mqX + mqW - 24, mqY + 26);
  ctx.moveTo(mqX + 24, mqY + 45);
  ctx.lineTo(mqX + mqW - 24, mqY + 45);
  ctx.stroke();

  ctx.fillStyle = '#8f251e';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★  STARLIGHT DINER & HALL  ★', mqX + mqW / 2, mqY + 35, mqW - 68);

  ctx.fillStyle = '#1f4d4d';
  ctx.fillRect(mqX + 10, mqY + mqH - 8, mqW - 20, 8);
}

function drawStorefrontWindow(ctx, x, y, w, h, spec) {
  // Outer turquoise enamel frame
  ctx.fillStyle = C.turquoiseDark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);

  // Lower diner stainless/turquoise wainscot panel
  ctx.fillStyle = C.turquoiseDark;
  ctx.fillRect(x + 10, y + h - 40, w - 20, 30);
  ctx.fillStyle = C.chrome;
  ctx.fillRect(x + 10, y + h - 43, w - 20, 3);

  // Warm glowing glass interior
  const wg = ctx.createLinearGradient(x, y + 10, x, y + h - 46);
  wg.addColorStop(0, '#ffe29c');
  wg.addColorStop(0.55, '#eb9f50');
  wg.addColorStop(1, '#9e4c26');
  ctx.fillStyle = wg;
  ctx.fillRect(x + 10, y + 10, w - 20, h - 54);

  // Cream vintage broadside poster card centered inside glass with generous padding
  const px = x + 16;
  const py = y + 18;
  const pw = w - 32;
  const ph = h - 70;
  ctx.fillStyle = '#f6ead0';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(px + 3, py + 3, pw - 6, ph - 6);

  const cx = px + pw / 2;
  const maxTextW = pw - 16; // strict inner margin so text never touches frame!

  // Small vintage top kicker banner
  ctx.fillStyle = spec.accent;
  ctx.fillRect(px + 7, py + 8, pw - 14, 15);
  ctx.fillStyle = '#fff7e2';
  ctx.font = 'bold 8.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.kicker, cx, py + 15.5, maxTextW - 4);

  // Two crisp centered headline lines
  ctx.fillStyle = '#4a2117';
  ctx.font = 'bold 10.5px Georgia, serif';
  spec.lines.forEach((line, idx) => {
    ctx.fillText(line, cx, py + 41 + idx * 17, maxTextW);
  });

  // Thin ornamental divider rule
  ctx.strokeStyle = 'rgba(130, 62, 42, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 12, py + ph - 26);
  ctx.lineTo(px + pw - 12, py + ph - 26);
  ctx.stroke();

  // Footer price/badge
  if (spec.openBadge) {
    ctx.fillStyle = '#c42e25';
    ctx.beginPath();
    ctx.roundRect(cx - 24, py + ph - 21, 48, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#fff6dc';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.fillText(spec.footer, cx, py + ph - 14, 42);
  } else {
    ctx.fillStyle = spec.accent;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.fillText(spec.footer, cx, py + ph - 14, maxTextW);
  }

  // Diagonal sunset glass reflection
  ctx.fillStyle = 'rgba(255, 250, 228, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 10);
  ctx.lineTo(x + 42, y + 10);
  ctx.lineTo(x + 10, y + 62);
  ctx.closePath();
  ctx.fill();
}

function renderClassroomStatic(ctx, layout) {
  const c = layout.classroom;
  const wb = c.wallBottomY; // 470
  const fy = c.floorY; // 620
  const sc = c.screen; // { x: 400, y: 70, w: 480, h: 270 }
  const d = c.door; // { x: 60, y: 380, w: 110, h: 240 }

  // Architectural 3D room bounds:
  // - Left entry vestibule wall (x = 0..186) sits flush at floorY = 620 so the
  //   classroom door (x = 60..170, y = 380..620) is embedded cleanly in the wall!
  // - Angled return side-wall connects (186, 620) back to the main wall corner (228, 470).
  // - Main back wall spans x = 228..1142, y = 0..470.
  // - Symmetrical right perspective side-wall connects (1142, 470) forward to (1280, 620).
  const vestX = 186;
  const backL = 228;
  const backR = 1142;

  // 1. Main back wood-paneled wall (x = backL..backR, y = 0..wb)
  const wallGrad = ctx.createLinearGradient(0, 0, 0, wb);
  wallGrad.addColorStop(0, '#54301c');
  wallGrad.addColorStop(0.45, '#784628');
  wallGrad.addColorStop(1, '#4c2917');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(backL, 0, backR - backL, wb);

  const rPlank = rng(6630);
  for (let x = backL; x < backR; x += 48) {
    const pw = Math.min(48, backR - x);
    ctx.fillStyle = rPlank() > 0.5 ? 'rgba(255, 210, 150, 0.045)' : 'rgba(25, 10, 4, 0.08)';
    ctx.fillRect(x, 0, pw, wb);
    ctx.fillStyle = 'rgba(30, 14, 7, 0.34)';
    ctx.fillRect(x, 0, 2, wb);
  }

  // Ceiling crown molding + chrome/turquoise trim on back wall
  ctx.fillStyle = C.woodTrim;
  ctx.fillRect(backL, 0, backR - backL, 26);
  ctx.fillStyle = '#a8b5ba';
  ctx.fillRect(backL, 24, backR - backL, 3);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(backL, 27, backR - backL, 3);

  // Back wall lower wainscoting & fluted chrome-turquoise diner rail
  ctx.fillStyle = C.wainscot;
  ctx.fillRect(backL, 368, backR - backL, wb - 368);
  ctx.fillStyle = '#cbd4d8';
  ctx.fillRect(backL, 360, backR - backL, 4);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(backL, 364, backR - backL, 5);
  ctx.fillStyle = '#8b999e';
  ctx.fillRect(backL, 369, backR - backL, 3);
  ctx.strokeStyle = 'rgba(35, 16, 8, 0.45)';
  ctx.lineWidth = 1.5;
  for (let x = backL + 16; x < backR - 95; x += 126) {
    ctx.strokeRect(x, 384, 106, 68);
  }

  // 2. Classic 1950s Diner Perspective Checkerboard Tile Floor
  //    Clipped strictly to the real room floor polygon (NEVER behind walls or door!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, fy);
  ctx.lineTo(vestX, fy);
  ctx.lineTo(backL, wb);
  ctx.lineTo(backR, wb);
  ctx.lineTo(1280, fy);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.clip();
  renderDinerCheckerFloor(ctx, wb);

  // Crimson & gold cinema runner carpet down the center aisle
  ctx.fillStyle = C.carpetRed;
  ctx.beginPath();
  ctx.moveTo(548, wb);
  ctx.lineTo(732, wb);
  ctx.lineTo(804, 720);
  ctx.lineTo(476, 720);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = C.carpetGold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(562, wb);
  ctx.lineTo(496, 720);
  ctx.moveTo(718, wb);
  ctx.lineTo(784, 720);
  ctx.stroke();
  ctx.restore();

  // Back-wall baseboard + chrome kickplate
  ctx.fillStyle = C.woodTrim;
  ctx.fillRect(backL, wb - 10, backR - backL, 12);
  ctx.fillStyle = 'rgba(210, 222, 228, 0.35)';
  ctx.fillRect(backL, wb - 2, backR - backL, 2);

  // 3. Left Entry Vestibule Wall (x = 0..vestX, y = 0..fy = 620)
  //    The door (x=60..170, y=380..620) sits 100% flush inside this wall!
  const vestGrad = ctx.createLinearGradient(0, 0, vestX, 0);
  vestGrad.addColorStop(0, '#442414');
  vestGrad.addColorStop(0.75, '#663a21');
  vestGrad.addColorStop(1, '#58311b');
  ctx.fillStyle = vestGrad;
  ctx.fillRect(0, 0, vestX, fy);

  for (let x = 0; x < vestX; x += 38) {
    ctx.fillStyle = 'rgba(28, 12, 5, 0.32)';
    ctx.fillRect(x, 0, 2, fy);
  }
  // Vestibule ceiling crown & chrome-turquoise trim
  ctx.fillStyle = C.woodTrim;
  ctx.fillRect(0, 0, vestX, 16);
  ctx.fillStyle = '#a8b5ba';
  ctx.fillRect(0, 14, vestX, 3);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(0, 17, vestX, 3);

  // Vestibule lower wainscoting & chrome-turquoise rail (y = 486..620)
  const vestRailY = 484;
  ctx.fillStyle = '#472616';
  ctx.fillRect(0, vestRailY, vestX, fy - vestRailY);
  ctx.fillStyle = '#cbd4d8';
  ctx.fillRect(0, vestRailY - 4, vestX, 4);
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(0, vestRailY, vestX, 5);
  ctx.fillStyle = '#8b999e';
  ctx.fillRect(0, vestRailY + 5, vestX, 3);

  // Vestibule baseboard sitting flush on floorY = 620
  ctx.fillStyle = C.woodTrim;
  ctx.fillRect(0, fy - 11, vestX, 12);
  ctx.fillStyle = 'rgba(210, 222, 228, 0.35)';
  ctx.fillRect(0, fy - 2, vestX, 2);

  // 4. Shaded 3D Perspective Return Wall connecting vestibule (vestX, 620) -> back wall (backL, 470)
  ctx.fillStyle = '#3d2113';
  ctx.beginPath();
  ctx.moveTo(vestX, 0);
  ctx.lineTo(backL, 0);
  ctx.lineTo(backL, wb);
  ctx.lineTo(vestX, fy);
  ctx.closePath();
  ctx.fill();

  // Perspective wainscoting panel on return wall
  ctx.fillStyle = '#2f180d';
  ctx.beginPath();
  ctx.moveTo(vestX, vestRailY);
  ctx.lineTo(backL, 368);
  ctx.lineTo(backL, wb);
  ctx.lineTo(vestX, fy);
  ctx.closePath();
  ctx.fill();

  // Perspective chrome-and-turquoise rail turning the corner into depth!
  ctx.strokeStyle = '#9aa8ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(vestX, vestRailY - 2);
  ctx.lineTo(backL, 362);
  ctx.stroke();
  ctx.strokeStyle = C.turquoiseDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(vestX, vestRailY + 2.5);
  ctx.lineTo(backL, 366.5);
  ctx.stroke();

  // Perspective ceiling trim & baseboard on return wall
  ctx.strokeStyle = C.woodTrim;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(vestX, fy - 4);
  ctx.lineTo(backL, wb - 4);
  ctx.stroke();
  ctx.fillStyle = '#2a150b';
  ctx.beginPath();
  ctx.moveTo(vestX, 0);
  ctx.lineTo(backL, 0);
  ctx.lineTo(backL, 26);
  ctx.lineTo(vestX, 16);
  ctx.closePath();
  ctx.fill();

  // Corner highlight bead at the vestibule edge x = vestX
  ctx.fillStyle = 'rgba(255, 214, 152, 0.16)';
  ctx.fillRect(vestX - 2, 0, 2, fy);

  // 5. Symmetrical Right Perspective Side Wall connecting (backR, 470) -> (1280, 620)
  ctx.fillStyle = '#472616';
  ctx.beginPath();
  ctx.moveTo(backR, 0);
  ctx.lineTo(1280, 0);
  ctx.lineTo(1280, fy);
  ctx.lineTo(backR, wb);
  ctx.closePath();
  ctx.fill();

  // Vertical perspective planks on right side wall
  ctx.strokeStyle = 'rgba(24, 10, 4, 0.32)';
  ctx.lineWidth = 1.5;
  for (const fx of [1182, 1228]) {
    const p = (fx - backR) / (1280 - backR);
    ctx.beginPath();
    ctx.moveTo(fx, lerp(26, 12, p));
    ctx.lineTo(fx, lerp(wb, fy, p));
    ctx.stroke();
  }

  // Right side wall wainscoting
  ctx.fillStyle = '#381e11';
  ctx.beginPath();
  ctx.moveTo(backR, 368);
  ctx.lineTo(1280, vestRailY);
  ctx.lineTo(1280, fy);
  ctx.lineTo(backR, wb);
  ctx.closePath();
  ctx.fill();

  // Right side wall perspective chrome-turquoise diner rail
  ctx.strokeStyle = '#adb9be';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(backR, 362);
  ctx.lineTo(1280, vestRailY - 2);
  ctx.stroke();
  ctx.strokeStyle = C.turquoise;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(backR, 366.5);
  ctx.lineTo(1280, vestRailY + 2.5);
  ctx.stroke();

  // Right side wall crown & baseboard
  ctx.fillStyle = C.woodTrim;
  ctx.beginPath();
  ctx.moveTo(backR, 0);
  ctx.lineTo(1280, 0);
  ctx.lineTo(1280, 14);
  ctx.lineTo(backR, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.woodTrim;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(backR, wb - 4);
  ctx.lineTo(1280, fy - 4);
  ctx.stroke();

  // 6. Wall Decor: Pennants, Diner Wall Clock, Menu Board, Sconces, and EXIT sign
  // Four authentic Route 66 souvenir felt pennants cleanly inside the back wall!
  drawPennant(ctx, backL + 10, 96, 114, 38, '#9e2b2b', '#f5e6c8', 'MOTHER RD', 1);
  drawPennant(ctx, backL + 14, 152, 108, 36, '#2b7d78', '#f5e6c8', 'WINSLOW', 1);
  drawPennant(ctx, backR - 10, 96, 142, 42, '#2c6b53', '#f5e6c8', 'SANTA FE', -1);
  drawPennant(ctx, backR - 14, 156, 134, 40, '#a84f2a', '#f5e6c8', 'STARLIGHT', -1);

  // Retro diner wall clock mounted cleanly on the left vestibule wall
  drawDinerClock(ctx, 94, 126, 30);

  // Classic chrome-framed diner menu board cleanly positioned on back wall
  // (fully visible even during the 1.3x reveal zoom!)
  drawDinerMenuBoard(ctx, 984, 214, 144, 98);

  // Vintage diner sconces flanking the movie screen
  for (const sx of [300, 956]) {
    drawSconce(ctx, sx, 290);
  }

  // Glowing red EXIT sign mounted flush above the vestibule door
  ctx.fillStyle = '#241510';
  ctx.fillRect(d.x + 22, d.y - 44, 66, 26);
  ctx.fillStyle = '#c42b23';
  ctx.fillRect(d.x + 26, d.y - 40, 58, 18);
  ctx.fillStyle = '#fff0d6';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', d.x + 55, d.y - 31, 48);

  // Crimson velvet curtains flanking the projector screen (outside sc rect)
  drawCurtainDrape(ctx, sc.x - 42, sc.y - 14, 34, sc.h + 28);
  drawCurtainDrape(ctx, sc.x + sc.w + 8, sc.y - 14, 34, sc.h + 28);

  // Heavy dark walnut & gold-beaded screen frame
  ctx.fillStyle = C.screenFrame;
  ctx.fillRect(sc.x - 14, sc.y - 14, sc.w + 28, sc.h + 28);
  ctx.strokeStyle = '#9c713c';
  ctx.lineWidth = 2;
  ctx.strokeRect(sc.x - 10, sc.y - 10, sc.w + 20, sc.h + 20);
}

function renderDinerCheckerFloor(ctx, wb) {
  // Subtle perspective checkerboard tile (warm cream & espresso-charcoal, glazed warm)
  const rows = 9;
  const cols = 18;
  const yStops = [];
  for (let r = 0; r <= rows; r++) {
    const p = r / rows;
    // Perspective foreshortening: closer rows taller
    yStops.push(lerp(wb, 720, p * p * 0.45 + p * 0.55));
  }

  for (let r = 0; r < rows; r++) {
    const y0 = yStops[r];
    const y1 = yStops[r + 1];
    const span0 = lerp(1280, 1760, (y0 - wb) / (720 - wb));
    const span1 = lerp(1280, 1760, (y1 - wb) / (720 - wb));
    const x0Start = 640 - span0 / 2;
    const x1Start = 640 - span1 / 2;

    for (let c = 0; c < cols; c++) {
      const lx0 = x0Start + (c / cols) * span0;
      const rx0 = x0Start + ((c + 1) / cols) * span0;
      const lx1 = x1Start + (c / cols) * span1;
      const rx1 = x1Start + ((c + 1) / cols) * span1;

      const isLight = (r + c) % 2 === 0;
      ctx.fillStyle = isLight ? '#7a5f49' : '#35221a';
      ctx.beginPath();
      ctx.moveTo(lx0, y0);
      ctx.lineTo(rx0, y0);
      ctx.lineTo(rx1, y1);
      ctx.lineTo(lx1, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Warm ambient depth glaze over floor so seats & character pop cleanly
  const glaze = ctx.createLinearGradient(0, wb, 0, 720);
  glaze.addColorStop(0, 'rgba(38, 18, 10, 0.35)');
  glaze.addColorStop(0.5, 'rgba(255, 200, 130, 0.06)');
  glaze.addColorStop(1, 'rgba(18, 8, 5, 0.52)');
  ctx.fillStyle = glaze;
  ctx.fillRect(0, wb, 1280, 720 - wb);
}

function drawPennant(ctx, x, y, len, h, fill, textCol, text, dir) {
  ctx.save();
  ctx.translate(x, y);

  // Wall shadow
  ctx.fillStyle = 'rgba(20, 8, 4, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, -h / 2 + 4);
  ctx.lineTo(dir * len, 4);
  ctx.lineTo(0, h / 2 + 4);
  ctx.closePath();
  ctx.fill();

  // Felt triangle
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.lineTo(dir * len, 0);
  ctx.lineTo(0, h / 2);
  ctx.closePath();
  ctx.fill();

  // Cream stitched spine band & tiny pennant ties
  ctx.fillStyle = textCol;
  ctx.fillRect(dir > 0 ? 0 : -11, -h / 2, 11, h);
  ctx.fillRect(dir > 0 ? -5 : 0, -h / 2 + 6, 5, 3);
  ctx.fillRect(dir > 0 ? -5 : 0, h / 2 - 9, 5, 3);

  // Anchor text right next to the wide spine band so it NEVER crowds the narrow tip!
  ctx.fillStyle = textCol;
  ctx.font = 'bold 10.5px Georgia, serif';
  ctx.textAlign = dir > 0 ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, dir * 18, 0.5, len * 0.56);
  ctx.restore();
}

function drawDinerClock(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  // Subtle chrome outer bezel
  ctx.fillStyle = '#c9d4d8';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // Turquoise inner diner rim
  ctx.fillStyle = C.turquoise;
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
  ctx.fill();
  // Cream clock face
  ctx.fillStyle = '#f8eed6';
  ctx.beginPath();
  ctx.arc(0, 0, r - 8, 0, Math.PI * 2);
  ctx.fill();
  // Hour ticks
  ctx.strokeStyle = '#3a2419';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13));
    ctx.lineTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10));
    ctx.stroke();
  }
  // Hands set right at 8:00 PM showtime!
  ctx.strokeStyle = '#2a1812';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, 6); // 8 o'clock hour hand
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -14); // 12 o'clock minute hand
  ctx.stroke();
  ctx.fillStyle = C.capRed;
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDinerMenuBoard(ctx, x, y, w, h) {
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(20, 8, 4, 0.36)';
  ctx.fillRect(x + 4, y + 4, w, h);

  // Brushed chrome outer frame
  ctx.fillStyle = '#b9c6cb';
  ctx.fillRect(x, y, w, h);
  // Black felt slotted letterboard
  ctx.fillStyle = '#1b1a1d';
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);

  // Subtle horizontal felt ridges
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let ly = y + 10; ly < y + h - 8; ly += 6) {
    ctx.beginPath();
    ctx.moveTo(x + 6, ly);
    ctx.lineTo(x + w - 6, ly);
    ctx.stroke();
  }

  // Turquoise diner header bar
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(x + 8, y + 8, w - 16, 17);
  ctx.fillStyle = '#fff9e6';
  ctx.font = 'bold 9.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ DINER SPECIALS ★', x + w / 2, y + 16.5, w - 22);

  // Crisp slotted menu items with generous left/right padding
  const rows = [
    ['CHERRY PIE', '25¢'],
    ['CHOC. MALT', '35¢'],
    ['HOT COFFEE', '10¢'],
    ['35MM SHOW', '8PM'],
  ];
  ctx.font = 'bold 9.5px ui-monospace, monospace';
  rows.forEach(([item, price], idx) => {
    const ry = y + 36 + idx * 15;
    ctx.fillStyle = idx === 3 ? '#ffd98a' : '#f2e8d2';
    ctx.textAlign = 'left';
    ctx.fillText(item, x + 12, ry, w - 54);
    ctx.textAlign = 'right';
    ctx.fillText(price, x + w - 12, ry, 34);
  });
  ctx.restore();
}

function drawSconce(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y - 4, 4, x, y - 4, 110);
  g.addColorStop(0, 'rgba(255, 226, 150, 0.58)');
  g.addColorStop(0.4, 'rgba(255, 180, 90, 0.20)');
  g.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 4, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b88940';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4a657';
  ctx.fillRect(x - 3, y, 6, 16);
  ctx.fillStyle = '#fff1c2';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 16);
  ctx.lineTo(x + 13, y - 16);
  ctx.lineTo(x + 8, y + 2);
  ctx.lineTo(x - 8, y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawCurtainDrape(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = C.velvetDark;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 3; i++) {
    const fx = x + i * (w / 3);
    const fg = ctx.createLinearGradient(fx, y, fx + w / 3, y);
    fg.addColorStop(0, C.velvetDark);
    fg.addColorStop(0.5, C.velvetRed);
    fg.addColorStop(1, C.velvetDark);
    ctx.fillStyle = fg;
    ctx.fillRect(fx, y, w / 3, h);
  }
  ctx.fillStyle = '#d6a44b';
  ctx.fillRect(x - 2, y + h * 0.62, w + 4, 5);
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkle4(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// EXTERIOR DRAW FUNCTIONS (0s - 6.5s)
// ============================================================================

export function drawBackground(ctx, s) {
  if (extBgCanvas) ctx.drawImage(extBgCanvas, 0, 0);

  for (const st of starSeeds) {
    const tw = 0.45 + 0.55 * Math.sin(s.t * 2.6 + st.phase);
    ctx.fillStyle = `rgba(255, 244, 210, ${tw * 0.85})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBuilding(ctx, s) {
  if (extBldgCanvas) ctx.drawImage(extBldgCanvas, 0, 0, 1280, 720);

  // Chasing warm marquee bulbs
  const mqX = 578;
  const mqW = 562;
  const mqY = 294;
  const mqH = 74;
  const chaseStep = Math.floor(s.t * 7);
  let bulbIndex = 0;

  const drawBulb = (bx, by) => {
    const lit = (bulbIndex + chaseStep) % 3 !== 0;
    bulbIndex++;
    if (lit) {
      ctx.fillStyle = 'rgba(255, 232, 148, 0.32)';
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
    } else {
      ctx.fillStyle = '#a8844c';
    }
    ctx.beginPath();
    ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let x = mqX + 12; x <= mqX + mqW - 12; x += 22) drawBulb(x, mqY + 7);
  for (let x = mqX + 12; x <= mqX + mqW - 12; x += 22) drawBulb(x, mqY + mqH - 12);
  for (let y = mqY + 22; y < mqY + mqH - 16; y += 18) {
    drawBulb(mqX + 10, y);
    drawBulb(mqX + mqW - 10, y);
  }
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door; // { x: 860, y: 420, w: 110, h: 180 }
  const open = s.door.open;

  const lobby = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
  lobby.addColorStop(0, '#542214');
  lobby.addColorStop(0.35, C.lobbyDeep);
  lobby.addColorStop(1, C.lobbyWarm);
  ctx.fillStyle = lobby;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  if (open > 0.02) {
    ctx.fillStyle = `rgba(255, 205, 112, ${0.42 * open})`;
    ctx.beginPath();
    ctx.moveTo(d.x + 6, d.y + d.h);
    ctx.lineTo(d.x + d.w - 6, d.y + d.h);
    ctx.lineTo(d.x + d.w + 42 * open, d.y + d.h + 26);
    ctx.lineTo(d.x - 42 * open, d.y + d.h + 26);
    ctx.closePath();
    ctx.fill();
  }

  const halfW = d.w / 2;
  const leafW = Math.max(5, halfW * (1 - 0.82 * open));

  for (const side of [0, 1]) {
    const lx = side === 0 ? d.x : d.x + d.w - leafW;
    ctx.fillStyle = C.turquoiseDark;
    ctx.fillRect(lx, d.y, leafW, d.h);
    ctx.fillStyle = C.turquoise;
    ctx.fillRect(lx + 2, d.y + 2, Math.max(1, leafW - 4), d.h - 4);

    if (leafW > 12) {
      const gx = lx + 6;
      const gw = leafW - 12;
      const glass = ctx.createLinearGradient(gx, d.y + 12, gx, d.y + 118);
      glass.addColorStop(0, '#f5c273');
      glass.addColorStop(1, '#b85c2b');
      ctx.fillStyle = glass;
      ctx.fillRect(gx, d.y + 12, gw, 102);

      ctx.fillStyle = 'rgba(255, 248, 224, 0.28)';
      ctx.beginPath();
      ctx.moveTo(gx, d.y + 12);
      ctx.lineTo(gx + gw * 0.65, d.y + 12);
      ctx.lineTo(gx, d.y + 62);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e5bc65';
      ctx.fillRect(gx - 2, d.y + 92, gw + 4, 6);
    }
  }
}

// ============================================================================
// CLASSROOM / DINER SCREENING HALL (6.5s - 15s)
// ============================================================================

export function drawClassroom(ctx, s) {
  if (roomBgCanvas) ctx.drawImage(roomBgCanvas, 0, 0);

  const c = s.layout.classroom;
  const d = c.door; // { x: 60, y: 380, w: 110, h: 240 }

  // Classroom door
  ctx.fillStyle = '#3d1c10';
  ctx.fillRect(d.x - 8, d.y - 8, d.w + 16, d.h + 8);
  const hallGlow = ctx.createLinearGradient(d.x, d.y, d.x + d.w, d.y);
  hallGlow.addColorStop(0, '#f7c572');
  hallGlow.addColorStop(1, '#9e4c21');
  ctx.fillStyle = hallGlow;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  const doorW = Math.max(8, d.w * (1 - 0.85 * s.classroomDoor.open));
  ctx.fillStyle = '#7c4524';
  ctx.fillRect(d.x, d.y, doorW, d.h);
  ctx.strokeStyle = '#3e1f0e';
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x + 1, d.y + 1, doorW - 2, d.h - 2);
  if (doorW > 22) {
    // Classic diner round porthole window on upper door!
    ctx.fillStyle = '#f5c273';
    ctx.beginPath();
    ctx.arc(d.x + doorW / 2, d.y + 62, Math.min(20, doorW * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9c6cb';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Brushed aluminum push-plate & lower kickplate
    ctx.fillStyle = '#b9c6cb';
    ctx.fillRect(d.x + doorW - 14, d.y + 112, 8, 34);
    ctx.fillRect(d.x + 3, d.y + d.h - 32, doorW - 6, 28);
  }

  // Five chrome-trimmed Formica diner counters + red-vinyl chrome booth seats!
  for (let i = 0; i < c.desks.length; i++) {
    const desk = c.desks[i];
    drawDinerSeatAndCounter(ctx, desk.x, desk.y, i);
    if (!desk.isSeat) {
      drawClassmate(ctx, desk.x, desk.y, i, s);
    }
  }
}

function drawDinerSeatAndCounter(ctx, x, y, index) {
  ctx.save();
  ctx.translate(x, y);

  // Contact shadow
  ctx.fillStyle = 'rgba(18, 8, 4, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Retro 1950s Formica diner table with ribbed chrome bumper trim!
  ctx.fillStyle = C.chromeShade;
  ctx.fillRect(-58, -76, 6, 76);
  ctx.fillRect(52, -76, 6, 76);
  // Chrome leg highlight
  ctx.fillStyle = C.chrome;
  ctx.fillRect(-57, -76, 2, 76);
  ctx.fillRect(53, -76, 2, 76);

  // Formica tabletop + double-fluted chrome edge
  ctx.fillStyle = C.formicaTop;
  ctx.fillRect(-68, -89, 136, 6);
  ctx.fillStyle = C.formicaEdge;
  ctx.fillRect(-68, -83, 136, 8);
  ctx.fillStyle = '#7f9199';
  ctx.fillRect(-68, -80, 136, 2);

  // Diner & cinema tabletop props!
  if (index === 0) {
    // Tall strawberry milkshake with whipped cream, cherry & striped straw!
    drawMilkshake(ctx, 44, -89);
    // Chrome napkin dispenser on left edge
    drawNapkinDispenser(ctx, -54, -89);
  } else if (index === 1) {
    // Classic glass cola bottle + cream coffee mug
    ctx.fillStyle = '#477a54';
    ctx.fillRect(42, -106, 10, 17);
    ctx.fillRect(45, -114, 4, 9);
    ctx.fillStyle = '#d93829';
    ctx.fillRect(42, -100, 10, 4);
    drawCoffeeMug(ctx, -50, -89);
  } else if (index === 2) {
    // Empty center seat: classic ketchup & mustard squeeze bottles waiting on the table!
    drawCondiments(ctx, -52, -89);
  } else if (index === 3) {
    // Red-and-white striped popcorn box + chrome napkin dispenser
    drawPopcornBox(ctx, -54, -89);
    drawNapkinDispenser(ctx, 42, -89);
  } else if (index === 4) {
    // Striped popcorn box + strawberry milkshake
    drawPopcornBox(ctx, -54, -89);
    drawMilkshake(ctx, 46, -89);
  }

  // Retro chrome-and-cherry-red vinyl diner chair!
  // Tubular chrome legs & footrest ring
  ctx.strokeStyle = C.chromeShade;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-30, -48);
  ctx.lineTo(-33, 0);
  ctx.moveTo(30, -48);
  ctx.lineTo(33, 0);
  ctx.stroke();
  ctx.strokeStyle = C.chrome;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-32, -16);
  ctx.lineTo(32, -16);
  ctx.stroke();

  // Cherry-red padded vinyl seat cushion with cream piping
  ctx.fillStyle = C.velvetRed;
  ctx.beginPath();
  ctx.roundRect(-36, -56, 72, 16, 7);
  ctx.fill();
  ctx.fillStyle = '#f2e4c8';
  ctx.fillRect(-34, -55, 68, 2.5);

  // Curved red-vinyl diner backrest framed in chrome tubing with twin white speed-stripes!
  ctx.fillStyle = C.velvetRed;
  ctx.beginPath();
  ctx.roundRect(-34, -104, 68, 52, [14, 14, 6, 6]);
  ctx.fill();
  ctx.strokeStyle = C.chrome;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Classic 1950s cream vinyl horizontal tuck-and-roll stripe across backrest
  ctx.fillStyle = 'rgba(245, 232, 204, 0.85)';
  ctx.fillRect(-30, -93, 60, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(-28, -101, 56, 7, 4);
  ctx.fill();

  ctx.restore();
}

function drawMilkshake(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Glass foot & fluted tulip cup
  ctx.fillStyle = '#d9e3e6';
  ctx.fillRect(-7, -3, 14, 3);
  ctx.fillStyle = '#f2a4a8';
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(-9, -24);
  ctx.lineTo(9, -24);
  ctx.lineTo(5, -3);
  ctx.closePath();
  ctx.fill();
  // Whipped cream swirl
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.arc(0, -25, 7.5, Math.PI, 0);
  ctx.fill();
  // Cherry on top
  ctx.fillStyle = '#cf2a24';
  ctx.beginPath();
  ctx.arc(0, -32, 3, 0, Math.PI * 2);
  ctx.fill();
  // Striped diner straw
  ctx.strokeStyle = '#cf2a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(3, -26);
  ctx.lineTo(9, -39);
  ctx.stroke();
  ctx.restore();
}

function drawNapkinDispenser(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#c5d1d6';
  ctx.beginPath();
  ctx.roundRect(-8, -18, 16, 18, [3, 3, 1, 1]);
  ctx.fill();
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(-5, -15, 10, 11);
  ctx.restore();
}

function drawCoffeeMug(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f2e8d2';
  ctx.fillRect(-6, -13, 12, 13);
  ctx.strokeStyle = '#f2e8d2';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(6, -7, 4, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = C.turquoise;
  ctx.fillRect(-6, -10, 12, 2.5);
  ctx.restore();
}

function drawCondiments(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Red ketchup bottle
  ctx.fillStyle = '#c92c24';
  ctx.fillRect(-9, -18, 8, 18);
  ctx.beginPath();
  ctx.moveTo(-8, -18);
  ctx.lineTo(-5, -24);
  ctx.lineTo(-2, -18);
  ctx.fill();
  // Yellow mustard bottle
  ctx.fillStyle = '#e8b638';
  ctx.fillRect(1, -18, 8, 18);
  ctx.beginPath();
  ctx.moveTo(2, -18);
  ctx.lineTo(5, -24);
  ctx.lineTo(8, -18);
  ctx.fill();
  ctx.restore();
}

function drawPopcornBox(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f2e8d0';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-3, -24);
  ctx.lineTo(19, -24);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c4322b';
  ctx.fillRect(0, -24, 4, 24);
  ctx.fillRect(8, -24, 4, 24);
  ctx.fillStyle = '#fff0b8';
  ctx.beginPath();
  ctx.arc(3, -25, 5, 0, Math.PI * 2);
  ctx.arc(9, -28, 5.5, 0, Math.PI * 2);
  ctx.arc(14, -25, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClassmate(ctx, x, y, index, s) {
  ctx.save();
  ctx.translate(x, y);

  const react = s.projector.on ? easeOut(clamp(s.projector.time / 0.6)) : 0;
  const idleBob = Math.sin(s.t * 1.8 + index * 1.7) * 1.2;
  const perk = -react * (index % 2 === 0 ? 5 : 3.5);
  const rimAlpha = s.projector.on ? 0.55 * (1 - s.handoff) : 0;

  ctx.fillStyle = '#2b2421';
  ctx.fillRect(-20, -44, 12, 42);
  ctx.fillRect(8, -44, 12, 42);

  ctx.translate(0, perk + idleBob);

  if (index === 0) {
    // Varsity letterman-jacket teen
    ctx.fillStyle = '#7d2028';
    ctx.beginPath();
    ctx.roundRect(-32, -124, 64, 72, [18, 18, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#ebdcc0';
    ctx.beginPath();
    ctx.roundRect(-38, -120, 14, 54, 7);
    ctx.roundRect(24, -120, 14, 54, 7);
    ctx.fill();
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(-7, -134, 14, 12);
    ctx.fillStyle = '#3b2416';
    ctx.beginPath();
    ctx.arc(0, -148, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, -163, 18, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (index === 1) {
    // Friendly diner waitress
    ctx.fillStyle = C.turquoise;
    ctx.beginPath();
    ctx.roundRect(-28, -120, 56, 68, [16, 16, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.ellipse(-8, -74, 10, 6, -0.3, 0, Math.PI * 2);
    ctx.ellipse(8, -74, 10, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-14, -124, 28, 7);
    ctx.fillStyle = '#5c331e';
    ctx.beginPath();
    ctx.arc(0, -144, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -135, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf5e8';
    ctx.beginPath();
    ctx.moveTo(-16, -155);
    ctx.lineTo(-12, -170);
    ctx.lineTo(12, -170);
    ctx.lineTo(16, -155);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.turquoiseDark;
    ctx.fillRect(-14, -160, 28, 3);
  } else if (index === 3) {
    // Small-town old-timer
    ctx.fillStyle = '#635c40';
    ctx.beginPath();
    ctx.roundRect(-34, -122, 68, 70, [16, 16, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#e0d2b4';
    ctx.beginPath();
    ctx.roundRect(-38, -118, 12, 48, 6);
    ctx.roundRect(26, -118, 12, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#c4beb2';
    ctx.beginPath();
    ctx.arc(0, -144, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e6a61';
    ctx.beginPath();
    ctx.ellipse(0, -156, 23, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#4a4741';
    ctx.fillRect(-22, -157, 44, 4);
  } else if (index === 4) {
    // Bookish 1950s student
    ctx.fillStyle = '#9e7232';
    ctx.beginPath();
    ctx.roundRect(-29, -120, 58, 68, [16, 16, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#f2e8d2';
    ctx.fillRect(-10, -124, 20, 6);
    ctx.fillStyle = '#2e221b';
    ctx.beginPath();
    ctx.arc(0, -144, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.skinShade;
    ctx.beginPath();
    ctx.arc(-18, -143, 4, 0, Math.PI * 2);
    ctx.arc(18, -143, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rimAlpha > 0.01) {
    ctx.strokeStyle = `rgba(255, 224, 146, ${rimAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -146, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Red vinyl & chrome diner backrest overlapping lower back
  ctx.fillStyle = C.velvetRed;
  ctx.beginPath();
  ctx.roundRect(-34, -84, 68, 34, [6, 6, 4, 4]);
  ctx.fill();
  ctx.strokeStyle = C.chrome;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(245, 232, 204, 0.8)';
  ctx.fillRect(-30, -76, 60, 3.5);

  ctx.restore();
}

// ============================================================================
// PROJECTOR & 35MM TECHNICOLOR OMARCHY REVEAL (10.5s - 15s)
// ============================================================================

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen; // { x: 400, y: 70, w: 480, h: 270 }
  const proj = s.layout.classroom.projector; // { x: 640, y: 700 }

  if (!s.projector.on) {
    const offGrad = ctx.createRadialGradient(
      sc.x + sc.w / 2,
      sc.y + sc.h / 2,
      30,
      sc.x + sc.w / 2,
      sc.y + sc.h / 2,
      320
    );
    offGrad.addColorStop(0, '#ede3ce');
    offGrad.addColorStop(1, '#c4b497');
    ctx.fillStyle = offGrad;
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

    ctx.strokeStyle = 'rgba(40, 20, 10, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(sc.x + 2, sc.y + 2, sc.w - 4, sc.h - 4);
    return;
  }

  const tt = s.projector.time;
  const dim = 1 - s.handoff;
  // Classic 35mm arc-lamp ignition (smooth warm rise, subtle cinema shutter hum)
  const lampWarm = easeOut(clamp(tt / 0.22));
  const lampHum = 0.97 + 0.03 * Math.sin(s.t * 48);

  if (dim > 0.01) {
    ctx.save();
    const beam = ctx.createLinearGradient(proj.x, proj.y, sc.x + sc.w / 2, sc.y);
    beam.addColorStop(0, `rgba(255, 232, 168, ${0.28 * lampWarm * lampHum * dim})`);
    beam.addColorStop(0.55, `rgba(255, 208, 128, ${0.14 * lampWarm * lampHum * dim})`);
    beam.addColorStop(1, `rgba(255, 218, 145, ${0.06 * lampWarm * lampHum * dim})`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(proj.x - 16, proj.y);
    ctx.lineTo(proj.x + 16, proj.y);
    ctx.lineTo(sc.x + sc.w, sc.y + sc.h);
    ctx.lineTo(sc.x + sc.w, sc.y);
    ctx.lineTo(sc.x, sc.y);
    ctx.lineTo(sc.x, sc.y + sc.h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 240, 195, ${0.55 * lampWarm * dim})`;
    for (const m of beamDustSeeds) {
      const tPos = (m.v + s.t * m.speed) % 1;
      const my = lerp(proj.y - 30, sc.y + sc.h, tPos);
      const halfSpan = lerp(24, sc.w * 0.48, tPos);
      const mx = proj.x + (m.u - 0.5) * 2 * halfSpan + Math.sin(s.t * 1.4 + m.wobble) * 8;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();

  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;

  // Base unlit cream screen visible briefly around the expanding cinema iris
  ctx.fillStyle = '#d6c8ad';
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

  // Neat vintage cinema iris-open wipe (0.0s .. 0.34s) expanding smoothly from center!
  const irisP = easeOut(clamp(tt / 0.34));
  ctx.save();
  if (irisP < 0.999) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, sc.w * 0.72 * irisP, sc.h * 0.82 * irisP, 0, 0, Math.PI * 2);
    ctx.clip();
  }

  // Rich burgundy Technicolor velvet backdrop
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 310);
  bg.addColorStop(0, '#a83428');
  bg.addColorStop(0.55, '#6b1c1f');
  bg.addColorStop(1, '#2b0d12');
  ctx.fillStyle = bg;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

  // Slowly rotating golden sunburst rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(s.t * 0.08);
  ctx.fillStyle = `rgba(255, 214, 130, ${0.095 * irisP})`;
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, -320);
    ctx.lineTo(16, -320);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Neat symmetrical Art-Deco gold double-frame drawing smoothly outward from top/bottom centers
  const frameP = easeInOut(clamp((tt - 0.08) / 0.42));
  if (frameP > 0.01) {
    const bx = sc.x + 16;
    const by = sc.y + 16;
    const bw = sc.w - 32;
    const bh = sc.h - 32;
    ctx.strokeStyle = `rgba(242, 204, 126, ${0.88 * frameP})`;
    ctx.lineWidth = 2.5;
    // Horizontal top & bottom rails expanding from center
    const halfW = (bw / 2) * frameP;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, by);
    ctx.lineTo(cx + halfW, by);
    ctx.moveTo(cx - halfW, by + bh);
    ctx.lineTo(cx + halfW, by + bh);
    // Vertical left & right rails expanding from middle
    const halfH = (bh / 2) * frameP;
    ctx.moveTo(bx, cy - halfH);
    ctx.lineTo(bx, cy + halfH);
    ctx.moveTo(bx + bw, cy - halfH);
    ctx.lineTo(bx + bw, cy + halfH);
    ctx.stroke();

    // Fine inner hairline border
    ctx.strokeStyle = `rgba(242, 204, 126, ${0.42 * frameP})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(sc.x + 22, sc.y + 22, sc.w - 44, sc.h - 44);
  }

  // Staggered twinkling retro 4-point cinema starbursts
  const sparks = [
    { x: sc.x + 68, y: sc.y + 58, r: 13, ph: 0.4, delay: 0.22 },
    { x: sc.x + sc.w - 64, y: sc.y + 62, r: 15, ph: 1.9, delay: 0.30 },
    { x: sc.x + 84, y: sc.y + sc.h - 56, r: 11, ph: 3.1, delay: 0.36 },
    { x: sc.x + sc.w - 78, y: sc.y + sc.h - 54, r: 12, ph: 4.5, delay: 0.42 },
  ];
  for (const sp of sparks) {
    const spIn = easeOut(clamp((tt - sp.delay) / 0.28));
    if (spIn > 0.01) {
      const pulse = 0.76 + 0.24 * Math.sin(s.t * 4.2 + sp.ph);
      drawSparkle4(ctx, sp.x, sp.y, sp.r * pulse * spIn, '#ffe39b');
    }
  }

  // Crisp OMARCHY wordmark reveal: clean zoom-settle + subtle golden sheen sweep!
  const logoIn = easeOut(clamp((tt - 0.1) / 0.42));
  const logoW = sc.w * lerp(0.66, 0.79, easeInOut(clamp(tt / 1.6)));
  if (logoIn > 0.01) {
    // Extruded dark burgundy cinema shadow
    ctx.save();
    ctx.globalAlpha = 0.74 * logoIn;
    drawOmarchyLogo(ctx, cx + 4, cy + 5, logoW, '#24080b');
    ctx.restore();

    // Luminous cream-to-gold gradient fill
    const logoGrad = ctx.createLinearGradient(cx, cy - 48, cx, cy + 48);
    logoGrad.addColorStop(0, '#fff9e6');
    logoGrad.addColorStop(0.55, '#ffe099');
    logoGrad.addColorStop(1, '#e8a848');
    ctx.save();
    ctx.globalAlpha = logoIn * lampHum;
    drawOmarchyLogo(ctx, cx, cy, logoW, logoGrad);
    ctx.restore();

    // Neat diagonal golden marquee sheen sweeping cleanly across logo (0.35s .. 1.05s)
    const sheenP = progress(tt, 0.35, 1.05);
    if (sheenP > 0 && sheenP < 1) {
      const sx = lerp(sc.x - 60, sc.x + sc.w + 60, easeInOut(sheenP));
      const sg = ctx.createLinearGradient(sx - 45, cy - 55, sx + 45, cy + 55);
      sg.addColorStop(0, 'rgba(255, 250, 224, 0)');
      sg.addColorStop(0.5, 'rgba(255, 250, 224, 0.38)');
      sg.addColorStop(1, 'rgba(255, 250, 224, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sc.x + 24, cy - 60, sc.w - 48, 120);
    }
  }

  // Classic small cinema subtitle fading in neatly below wordmark
  if (tt > 0.38) {
    const subA = easeOut(clamp((tt - 0.38) / 0.45)) * dim;
    ctx.fillStyle = `rgba(255, 228, 170, ${0.88 * subA})`;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★  STARLIGHT DINER & HALL  ·  ROUTE 66  ★', cx, sc.y + sc.h - 38, sc.w - 72);
  }

  // Subtle warm tungsten iris-ring halo right as the aperture opens (0.0 .. 0.32s)
  if (tt < 0.32) {
    const rimA = (1 - tt / 0.32) * 0.45;
    ctx.strokeStyle = `rgba(255, 240, 190, ${rimA})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, sc.w * 0.72 * irisP, sc.h * 0.82 * irisP, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore(); // end iris clip

  const fStep = Math.floor(s.t * 16);
  const rScratch = rng(9000 + fStep);
  if (rScratch() < 0.45 && dim > 0.1) {
    const sx = sc.x + 40 + rScratch() * (sc.w - 80);
    ctx.strokeStyle = `rgba(255, 245, 220, ${0.14 * dim})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sc.y);
    ctx.lineTo(sx + (rScratch() - 0.5) * 3, sc.y + sc.h);
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// THE CHARACTER: 1950s PAPER-ROUTE KID & TURQUOISE CRUISER BICYCLE
// ============================================================================

export function drawCharacter(ctx, s) {
  const c = s.char;
  if (s.scene === 'exterior') {
    drawExteriorCharacter(ctx, s, c);
  } else {
    drawClassroomCharacter(ctx, s, c);
  }
}

function drawExteriorCharacter(ctx, s, c) {
  const d = s.layout.exterior.door;
  const gy = s.layout.exterior.groundY;
  // Sidewalk lane & parked bike resting spot: comfortably out on the concrete
  // sidewalk (+24px forward of the building wall) so the bike never hugs the wall!
  const laneY = 24;
  const parkX = d.x - 36; // 824: cleanly beside the entrance, clear of swinging doors
  const parkY = gy + laneY; // 624: solidly out on the sunlit sidewalk

  // Parked turquoise cruiser resting on its kickstand on the sidewalk during open & enter
  if (c.pose === 'open' || c.pose === 'enter') {
    ctx.save();
    ctx.translate(parkX, parkY);
    // Subtle parked bike shadow on sidewalk
    ctx.fillStyle = 'rgba(32, 16, 14, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCruiserBike(ctx, 0.4, true, 0, true);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.pose === 'run') {
    const wheelR = 25;
    const brakeP = progress(c.p, 0.84, 1.0);
    const leanBack = brakeP * 0.14;
    // Stay cleanly out on the middle of the sidewalk (+24px away from the brick wall!)
    // As the kid brakes near the entrance, roll the bike gently to rest right at parkX
    // (staying at +24px out on the sidewalk — never veering into the wall!).
    const parkRoll = easeInOut(progress(c.p, 0.78, 1.0));
    const bikeOffsetX = lerp(0, parkX - s.layout.doorX, parkRoll); // 0 -> -91 smoothly while braking
    const bikeTravel = c.distance + bikeOffsetX;
    const wheelAngle = bikeTravel / wheelR;
    const crankAngle = bikeTravel / 30;

    ctx.save();
    ctx.translate(bikeOffsetX, laneY);

    ctx.fillStyle = 'rgba(32, 16, 14, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 54, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (brakeP > 0.05) drawBrakeDust(ctx, -42, -4, brakeP);

    ctx.save();
    ctx.rotate(-leanBack * 0.35);
    drawCruiserBike(ctx, wheelAngle, false, crankAngle, false);
    drawKidOnBike(ctx, crankAngle, c.speed, brakeP, s.t);
    ctx.restore();
    ctx.restore();
  } else if (c.pose === 'stop') {
    // Realistic 2-stage parking choreography:
    // 1) Bike stays parked right where it stopped on the sidewalk at (parkX, parkY),
    //    kickstand drops neatly onto the concrete (p = 0..0.35).
    // 2) Kid swings off the bike and walks casually across the sidewalk from the
    //    bike (parkX, parkY) up to the glowing marquee door threshold (doorX, groundY)!
    const p = c.p;
    const standDown = p > 0.22;
    const walkP = easeInOut(progress(p, 0.18, 1.0));
    const stepX = lerp(parkX - c.x + 14, 0, walkP);
    const stepY = lerp(laneY, 0, walkP);
    const stepDist = walkP * 84;
    const stepSpeed = walkP > 0.02 && walkP < 0.98 ? 160 : 0;

    // Draw the bike resting on the sidewalk at (parkX, parkY)
    ctx.save();
    ctx.translate(parkX - c.x, laneY);
    ctx.fillStyle = 'rgba(32, 16, 14, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCruiserBike(ctx, 0.4, standDown, 0, standDown);
    ctx.restore();

    // Kid stepping off & walking naturally up to the door
    ctx.save();
    ctx.translate(stepX, stepY);
    drawKidStandingOrWalking(ctx, 130, {
      facing: 'right',
      distance: stepDist,
      speed: stepSpeed,
      armReach: progress(p, 0.72, 1.0) * 0.3,
      bounce: (1 - walkP) * Math.sin(Math.PI * clamp(p / 0.25)) * 7,
      t: s.t,
    });
    ctx.restore();
  } else if (c.pose === 'open') {
    const push = Math.sin(Math.PI * clamp(c.p * 1.15));
    drawKidStandingOrWalking(ctx, 130, {
      facing: 'right',
      distance: 0,
      speed: 0,
      armReach: 0.35 + push * 0.65,
      lean: push * 0.14,
      bounce: 0,
      t: s.t,
    });
  } else if (c.pose === 'enter') {
    const p = easeIn(c.p);
    const scale = lerp(1, 0.52, p);
    ctx.globalAlpha = clamp(1 - p * 1.08, 0, 1);
    ctx.translate(0, -p * 14);
    ctx.scale(scale, scale);
    drawKidBackView(ctx, 130, {
      walkPhase: c.phase,
      seated: 0,
      satchelOnShoulder: true,
      warmBacklight: 0.75,
    });
  }

  ctx.restore();
}

function drawClassroomCharacter(ctx, s, c) {
  const h = s.layout.classroom.characterHeight; // 160

  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.pose === 'stand') {
    const settle = easeOut(c.p);
    drawKidStandingOrWalking(ctx, h, {
      facing: 'right',
      distance: 0,
      speed: 0,
      armReach: (1 - settle) * 0.2,
      bounce: Math.sin(Math.PI * settle) * 3,
      t: s.t,
    });
  } else if (c.pose === 'walk') {
    drawKidStandingOrWalking(ctx, h, {
      facing: 'right',
      distance: c.distance,
      speed: c.speed,
      armReach: 0,
      bounce: 0,
      t: s.t,
    });
  } else if (c.pose === 'sit') {
    const p = easeInOut(c.p);
    const hop = Math.sin(Math.PI * clamp(c.p * 1.25)) * 16;
    drawSatchelOnFloor(ctx, 44, -lerp(28, 0, clamp(c.p * 1.6)));
    ctx.translate(0, -hop * (1 - p * 0.5));
    drawKidBackView(ctx, h, {
      walkPhase: 0,
      seated: p,
      satchelOnShoulder: false,
      warmBacklight: 0,
    });
  } else if (c.pose === 'seated') {
    drawSatchelOnFloor(ctx, 44, 0);
    const react = s.projector.on ? easeOut(clamp(s.projector.time / 0.5)) : 0;
    const bob = s.projector.on ? Math.sin(s.projector.time * 3.2) * 1.5 * (1 - s.handoff) : 0;
    ctx.translate(0, -react * 5 + bob);
    drawKidBackView(ctx, h, {
      walkPhase: 0,
      seated: 1,
      satchelOnShoulder: false,
      warmBacklight: s.projector.on ? 0.8 * (1 - s.handoff) : 0,
    });
  }

  ctx.restore();
}

function drawCruiserBike(ctx, wheelAngle, kickstandDown, crankAngle, parked = false) {
  const wheelR = 25;
  const rearX = -34;
  const frontX = 36;
  const axleY = -wheelR;

  ctx.save();
  // Slight natural lean toward kickstand when parked
  if (parked) ctx.rotate(-0.035);

  if (kickstandDown) {
    ctx.strokeStyle = C.chromeShade;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(-18, 0);
    ctx.stroke();
  }

  for (const wx of [rearX, frontX]) {
    ctx.save();
    ctx.translate(wx, axleY);
    ctx.strokeStyle = C.tire;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = C.whitewall;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = C.chrome;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(wheelAngle);
    ctx.strokeStyle = 'rgba(232, 237, 240, 0.78)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (wheelR - 9), Math.sin(a) * (wheelR - 9));
      ctx.stroke();
    }
    ctx.fillStyle = C.chrome;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = C.bikeDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(rearX, axleY, wheelR + 2, Math.PI * 1.05, Math.PI * 1.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(frontX, axleY, wheelR + 2, Math.PI * 1.15, Math.PI * 1.92);
  ctx.stroke();

  ctx.strokeStyle = C.bikeHighlight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rearX, axleY, wheelR + 3, Math.PI * 1.1, Math.PI * 1.84);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(frontX, axleY, wheelR + 3, Math.PI * 1.2, Math.PI * 1.88);
  ctx.stroke();

  const bbX = -4;
  const bbY = -24;
  const seatPostX = -15;
  const seatPostY = -58;
  const headX = 24;
  const headY = -62;

  ctx.strokeStyle = C.bikeFrame;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(rearX, axleY);
  ctx.lineTo(bbX, bbY);
  ctx.lineTo(seatPostX, seatPostY);
  ctx.lineTo(rearX, axleY);
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(headX, headY + 10);
  ctx.moveTo(seatPostX, seatPostY + 2);
  ctx.quadraticCurveTo(5, -66, headX, headY);
  ctx.moveTo(headX, headY);
  ctx.lineTo(frontX, axleY);
  ctx.stroke();

  ctx.fillStyle = C.creamTrim;
  ctx.beginPath();
  ctx.moveTo(-12, -55);
  ctx.quadraticCurveTo(5, -61, 20, -56);
  ctx.lineTo(14, -46);
  ctx.lineTo(-10, -47);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = C.bikeDark;
  ctx.beginPath();
  ctx.roundRect(rearX + 2, bbY - 6, 32, 11, 5);
  ctx.fill();

  ctx.strokeStyle = C.chrome;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX, headY);
  ctx.lineTo(headX - 2, headY - 14);
  ctx.quadraticCurveTo(headX - 8, headY - 18, headX - 18, headY - 12);
  ctx.stroke();

  ctx.fillStyle = C.chrome;
  ctx.beginPath();
  ctx.ellipse(frontX + 6, -54, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff5bd';
  ctx.beginPath();
  ctx.arc(frontX + 13, -54, 3.5, 0, Math.PI * 2);
  ctx.fill();

  const hGlow = ctx.createRadialGradient(frontX + 16, -54, 2, frontX + 38, -50, 42);
  hGlow.addColorStop(0, 'rgba(255, 240, 175, 0.42)');
  hGlow.addColorStop(1, 'rgba(255, 240, 175, 0)');
  ctx.fillStyle = hGlow;
  ctx.beginPath();
  ctx.moveTo(frontX + 13, -56);
  ctx.lineTo(frontX + 76, -70);
  ctx.lineTo(frontX + 76, -34);
  ctx.lineTo(frontX + 13, -52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#633720';
  ctx.beginPath();
  ctx.ellipse(seatPostX - 3, seatPostY - 5, 13, 5, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = C.chrome;
  ctx.beginPath();
  ctx.arc(bbX, bbY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.chromeShade;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(bbX + Math.cos(crankAngle) * 12, bbY + Math.sin(crankAngle) * 12);
  ctx.stroke();
  ctx.restore();
}

function drawKidOnBike(ctx, crankAngle, speed, brakeP, t) {
  const hipX = -16;
  const hipY = -66;
  const bbX = -4;
  const bbY = -24;
  const crankR = 11;

  const farPedX = bbX + Math.cos(crankAngle + Math.PI) * crankR;
  const farPedY = bbY + Math.sin(crankAngle + Math.PI) * crankR;
  const farKnee = joint(hipX, hipY, farPedX, farPedY, 24, 24, 1);
  drawBikeLeg(ctx, hipX, hipY, farKnee.x, farKnee.y, farPedX, farPedY, C.jeansDark);

  const torsoLean = lerp(0.26, -0.05, brakeP);
  const shX = hipX + Math.sin(torsoLean) * 34;
  const shY = hipY - Math.cos(torsoLean) * 34;

  const wind = clamp(speed / 220, 0.15, 1);
  const wave1 = Math.sin(t * 14) * 5 * wind;
  const wave2 = Math.cos(t * 12) * 7 * wind;
  ctx.fillStyle = C.capRed;
  ctx.beginPath();
  ctx.moveTo(shX - 2, shY + 2);
  ctx.quadraticCurveTo(shX - 20 * wind, shY + 2 + wave1, shX - 36 * wind, shY + 6 + wave2);
  ctx.lineTo(shX - 32 * wind, shY + 13 + wave2);
  ctx.quadraticCurveTo(shX - 18 * wind, shY + 9 + wave1, shX - 4, shY + 8);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(torsoLean);
  ctx.fillStyle = C.jacket;
  ctx.beginPath();
  ctx.roundRect(-11, -38, 22, 40, 8);
  ctx.fill();
  ctx.fillStyle = C.shirt;
  ctx.fillRect(4, -36, 6, 34);
  ctx.restore();

  drawNewspaperSatchel(ctx, hipX - 11, hipY - 12, -0.22 + Math.sin(t * 8) * 0.04 * wind);

  const nearPedX = bbX + Math.cos(crankAngle) * crankR;
  const nearPedY = bbY + Math.sin(crankAngle) * crankR;
  const nearKnee = joint(hipX, hipY, nearPedX, nearPedY, 24, 24, 1);
  drawBikeLeg(ctx, hipX, hipY, nearKnee.x, nearKnee.y, nearPedX, nearPedY, C.jeans);

  const gripX = 8;
  const gripY = -74;
  const elbow = joint(shX, shY + 4, gripX, gripY, 17, 17, -1);
  ctx.strokeStyle = C.jacket;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shX, shY + 4);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.stroke();
  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(elbow.x, elbow.y);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();

  drawKidHeadProfile(ctx, shX + 3, shY - 15, 1.0);
}

function drawBikeLeg(ctx, hx, hy, kx, ky, px, py, jeansCol) {
  ctx.strokeStyle = jeansCol;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.fillStyle = C.sneaker;
  ctx.beginPath();
  ctx.roundRect(px - 5, py - 4, 15, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(px - 4, py + 1, 13, 2);
}

function drawKidStandingOrWalking(ctx, h, opts) {
  const sc = h / 140;
  ctx.save();
  ctx.scale(sc, sc);

  const isWalking = opts.speed > 5;
  const [near, far] = isWalking
    ? gait(opts.distance, 128, { lift: 0.22, duty: 0.52 })
    : [
        { x: 6, y: 0 },
        { x: -6, y: 0 },
      ];

  const strideBob = isWalking ? Math.abs(Math.sin((opts.distance / 64) * Math.PI)) * 6 : 0;
  const hipY = -64 - strideBob - (opts.bounce || 0);
  const lean = (opts.lean || 0) + (isWalking ? 0.08 : 0);

  ctx.fillStyle = 'rgba(20, 10, 6, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const farKnee = joint(0, hipY, far.x, far.y - 5, 30, 30, 1);
  drawWalkLeg(ctx, 0, hipY, farKnee.x, farKnee.y, far.x, far.y, C.jeansDark);

  const shX = Math.sin(lean) * 40;
  const shY = hipY - Math.cos(lean) * 40;

  const swing = isWalking ? Math.sin((opts.distance / 64) * Math.PI) * 16 : 0;
  const farHandX = shX + (opts.armReach ? 30 * opts.armReach : -swing);
  const farHandY = shY + (opts.armReach ? 4 : 30);
  drawWalkArm(ctx, shX, shY + 5, farHandX, farHandY, C.jacketShade);

  const tailWave = Math.sin(opts.t * 9) * (isWalking ? 4 : 1.2);
  ctx.fillStyle = C.capRed;
  ctx.beginPath();
  ctx.moveTo(shX - 4, shY + 2);
  ctx.quadraticCurveTo(shX - 18, shY + 10 + tailWave, shX - 24, shY + 18 + tailWave);
  ctx.lineTo(shX - 17, shY + 21 + tailWave);
  ctx.lineTo(shX - 5, shY + 9);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean);
  ctx.fillStyle = C.jacket;
  ctx.beginPath();
  ctx.roundRect(-13, -44, 26, 46, 8);
  ctx.fill();
  ctx.fillStyle = C.shirt;
  ctx.fillRect(5, -42, 7, 40);
  ctx.strokeStyle = C.satchelStrap;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -42);
  ctx.lineTo(-10, -4);
  ctx.stroke();
  ctx.restore();

  drawNewspaperSatchel(ctx, -15, hipY - 6 + strideBob * 0.4, -0.15);

  const nearKnee = joint(0, hipY, near.x, near.y - 5, 30, 30, 1);
  drawWalkLeg(ctx, 0, hipY, nearKnee.x, nearKnee.y, near.x, near.y, C.jeans);

  const nearHandX = shX + (opts.armReach ? 34 * opts.armReach : swing);
  const nearHandY = shY + (opts.armReach ? 2 : 30);
  drawWalkArm(ctx, shX, shY + 5, nearHandX, nearHandY, C.jacket);

  drawKidHeadProfile(ctx, shX + 2, shY - 17, 1.05);
  ctx.restore();
}

function drawWalkLeg(ctx, hx, hy, kx, ky, fx, fy, jeansCol) {
  ctx.strokeStyle = jeansCol;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(fx, fy - 6);
  ctx.stroke();
  ctx.fillStyle = '#d9cfb8';
  ctx.fillRect(fx - 5, fy - 10, 10, 4);
  ctx.fillStyle = C.sneaker;
  ctx.beginPath();
  ctx.roundRect(fx - 6, fy - 7, 19, 7, [3, 5, 2, 2]);
  ctx.fill();
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(fx - 6, fy - 2, 19, 2.5);
}

function drawWalkArm(ctx, sx, sy, hx, hy, sleeveCol) {
  const elb = joint(sx, sy, hx, hy, 18, 17, -1);
  ctx.strokeStyle = sleeveCol;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(elb.x, elb.y);
  ctx.stroke();
  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(elb.x, elb.y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
}

function drawKidHeadProfile(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = C.skinShade;
  ctx.fillRect(-4, 10, 8, 9);
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#291a12';
  ctx.beginPath();
  ctx.arc(7, -2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c3f28';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(6, 3, 4.5, 0.15, Math.PI * 0.72);
  ctx.stroke();

  ctx.fillStyle = C.hair;
  ctx.beginPath();
  ctx.arc(-6, -2, 9, Math.PI * 0.4, Math.PI * 1.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.quadraticCurveTo(15, -10, 14, -4);
  ctx.lineTo(7, -5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = C.capRed;
  ctx.beginPath();
  ctx.arc(0, -4, 14.5, Math.PI * 0.98, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.capDark;
  ctx.beginPath();
  ctx.moveTo(-13, -5);
  ctx.quadraticCurveTo(-25, -5, -26, -1);
  ctx.quadraticCurveTo(-20, 1, -12, -1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e0be';
  ctx.beginPath();
  ctx.arc(0, -18, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawKidBackView(ctx, h, opts) {
  const sc = h / 160;
  ctx.save();
  ctx.scale(sc, sc);

  const sit = opts.seated || 0;
  const walkSway = opts.walkPhase ? Math.sin(opts.walkPhase * Math.PI * 2) : 0;
  const hipY = lerp(-76, -54, sit);
  const torsoTop = hipY - lerp(56, 54, sit);

  if (sit < 0.7) {
    const lOff = walkSway * 5 * (1 - sit);
    ctx.fillStyle = C.jeans;
    ctx.fillRect(-16, hipY, 12, -hipY - 4 + lOff);
    ctx.fillRect(4, hipY, 12, -hipY - 4 - lOff);
    ctx.fillStyle = C.sneaker;
    ctx.fillRect(-17, -6 + lOff, 14, 6);
    ctx.fillRect(3, -6 - lOff, 14, 6);
  } else {
    ctx.fillStyle = C.jeansDark;
    ctx.fillRect(-18, -46, 12, 44);
    ctx.fillRect(6, -46, 12, 44);
  }

  ctx.fillStyle = C.jacket;
  ctx.beginPath();
  ctx.roundRect(-27, torsoTop, 54, 62, [16, 16, 6, 6]);
  ctx.fill();
  ctx.fillStyle = C.jacketShade;
  ctx.fillRect(-2, torsoTop + 6, 4, 52);

  ctx.fillStyle = C.jacket;
  ctx.beginPath();
  ctx.roundRect(-34, torsoTop + 6, 11, 42, 5);
  ctx.roundRect(23, torsoTop + 6, 11, 42, 5);
  ctx.fill();

  if (opts.satchelOnShoulder) drawNewspaperSatchel(ctx, 22, hipY - 12, 0.12);

  const headY = torsoTop - 22;
  ctx.fillStyle = C.skinShade;
  ctx.fillRect(-6, torsoTop - 9, 12, 11);
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(-18, headY + 2, 4, 0, Math.PI * 2);
  ctx.arc(18, headY + 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.hair;
  ctx.beginPath();
  ctx.arc(0, headY + 2, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.capRed;
  ctx.beginPath();
  ctx.arc(0, headY - 3, 18.5, Math.PI * 0.96, Math.PI * 2.04);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.capDark;
  ctx.beginPath();
  ctx.ellipse(0, headY - 1, 17, 6.5, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f2e0be';
  ctx.beginPath();
  ctx.arc(0, headY - 21, 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (opts.warmBacklight > 0.02) {
    ctx.strokeStyle = `rgba(255, 228, 150, ${opts.warmBacklight * 0.85})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, headY - 3, 19.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-25, torsoTop + 2);
    ctx.quadraticCurveTo(0, torsoTop - 4, 25, torsoTop + 2);
    ctx.stroke();
  }

  // Red-vinyl & chrome diner chair back overlapping lower back when seated
  if (sit > 0.35) {
    ctx.globalAlpha = clamp((sit - 0.35) / 0.65);
    ctx.fillStyle = C.velvetRed;
    ctx.beginPath();
    ctx.roundRect(-34, -84, 68, 34, [6, 6, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = C.chrome;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 232, 204, 0.8)';
    ctx.fillRect(-30, -76, 60, 3.5);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawNewspaperSatchel(ctx, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(i * 6, -12);
    ctx.rotate(i * 0.22);
    ctx.fillStyle = C.paperWhite;
    ctx.fillRect(-3.5, -10, 7, 16);
    ctx.fillStyle = '#80776b';
    ctx.fillRect(-2.5, -7, 5, 1.5);
    ctx.fillRect(-2.5, -4, 5, 1.5);
    ctx.restore();
  }

  ctx.fillStyle = C.satchel;
  ctx.strokeStyle = C.satchelStrap;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c4ab82';
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 9, [5, 5, 3, 3]);
  ctx.fill();
  ctx.restore();
}

function drawSatchelOnFloor(ctx, x, yOffset) {
  ctx.save();
  ctx.translate(x, -12 + yOffset);
  drawNewspaperSatchel(ctx, 0, 0, 0.08);
  ctx.restore();
}

function drawBrakeDust(ctx, x, y, p) {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const k = (i / 6 + p * 0.6) % 1;
    const dx = x - k * 34 - i * 4;
    const dy = y - Math.sin(k * Math.PI) * 14 - (i % 3) * 3;
    const r = 4 + k * 9;
    ctx.fillStyle = `rgba(228, 174, 122, ${(1 - k) * 0.45 * p})`;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// FOREGROUND & SCREEN-SPACE OVERLAY
// ============================================================================

export function drawForeground(ctx, s) {
  if (s.scene === 'exterior') {
    for (const d of dustSeeds) {
      const dx = (d.x + s.t * d.vx) % 1280;
      const dy = d.y + Math.sin(s.t * 1.5 + d.phase) * 12;
      const a = 0.22 + 0.25 * Math.sin(s.t * 2.4 + d.phase);
      ctx.fillStyle = `rgba(255, 224, 152, ${a})`;
      ctx.beginPath();
      ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Vintage 35mm movie projector seen from behind (turned 90° — pointing
    // straight forward toward the screen with edge-on spinning film reel!)
    const proj = s.layout.classroom.projector;
    ctx.save();
    ctx.translate(proj.x, proj.y);

    // Pedestal stand base extending down
    ctx.fillStyle = '#140c09';
    ctx.fillRect(-10, 6, 20, 22);

    // Forward lens glow peeking over top-front edge when projector is on
    if (s.projector.on && s.handoff < 0.95) {
      const a = 1 - s.handoff;
      const halo = ctx.createRadialGradient(0, -24, 2, 0, -24, 26);
      halo.addColorStop(0, `rgba(255, 244, 196, ${0.85 * a})`);
      halo.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -24, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper & lower film reels seen EDGE-ON (thin vertical metallic rims + dark film spool)
    const reelSpin = s.projector.on ? s.projector.time * 9 : 0;
    const drawEdgeReel = (rx, ry, rh) => {
      // Dark wound 35mm film pack between the two thin metal reel flanges
      ctx.fillStyle = '#1a1412';
      ctx.fillRect(rx - 4, ry - rh / 2 + 2, 8, rh - 4);
      // Left & right thin brushed-steel reel flanges (edge-on)
      ctx.fillStyle = '#6f6560';
      ctx.fillRect(rx - 6, ry - rh / 2, 2.2, rh);
      ctx.fillRect(rx + 3.8, ry - rh / 2, 2.2, rh);
      // Animated specular glint travelling along the spinning flange edge
      if (s.projector.on) {
        const glintY = ry + Math.sin(reelSpin) * (rh * 0.36);
        ctx.fillStyle = 'rgba(255, 236, 185, 0.75)';
        ctx.fillRect(rx - 6, glintY - 2, 2.2, 4);
        ctx.fillRect(rx + 3.8, glintY - 2, 2.2, 4);
      }
    };
    // Tall top feed reel rising above the projector housing (offset slightly right like a real Bell & Howell)
    drawEdgeReel(6, -38, 28);
    // Reel arm bracket
    ctx.fillStyle = '#2d211c';
    ctx.fillRect(3, -27, 6, 8);

    // Compact rear view of 35mm projector body
    ctx.fillStyle = '#211612';
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 32, 5);
    ctx.fill();
    ctx.strokeStyle = '#47362e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rear cooling louver vents on back plate
    ctx.fillStyle = '#0f0907';
    for (let vy = -15; vy <= -3; vy += 4) {
      ctx.fillRect(-13, vy, 16, 2);
    }

    // Small rear red/amber lamp-on pilot jewel light
    ctx.fillStyle = s.projector.on ? '#ff6a3d' : '#4a2018';
    ctx.beginPath();
    ctx.arc(11, -10, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Chrome carrying handle on top
    ctx.strokeStyle = '#8b979c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(-10, -26);
    ctx.lineTo(-1, -26);
    ctx.lineTo(1, -22);
    ctx.stroke();

    ctx.restore();
  }
}

export function drawOverlay(ctx, s) {
  const roomDarken =
    s.scene === 'classroom' && s.projector.on
      ? easeOut(clamp(s.projector.time / 0.8)) * (1 - s.handoff) * 0.22
      : 0;
  const edgeAlpha = (s.scene === 'exterior' ? 0.34 : 0.42 + roomDarken) * (1 - s.handoff * 0.85);

  const v = ctx.createRadialGradient(640, 340, 260, 640, 360, 820);
  v.addColorStop(0, 'rgba(255, 200, 120, 0)');
  v.addColorStop(1, `rgba(24, 11, 8, ${edgeAlpha})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);

  if (s.scene === 'exterior') {
    const sun = ctx.createLinearGradient(0, 0, 1280, 720);
    sun.addColorStop(0, 'rgba(255, 190, 110, 0.11)');
    sun.addColorStop(0.5, 'rgba(255, 150, 80, 0.03)');
    sun.addColorStop(1, 'rgba(40, 18, 28, 0.08)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
