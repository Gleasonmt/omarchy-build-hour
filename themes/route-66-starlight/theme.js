// Route 66 Starlight — @maxwest (High-Fidelity Oil-and-Gouache Edition)
// Mid-century golden-hour Americana in Norman Rockwell / Edward Hopper oil-and-gouache style:
// a 1950s paper-route kid pedals a turquoise-and-chrome cruiser bicycle down the Route 66
// sidewalk to Starlight Diner & Hall, dismounts, switches off the headlight, leans the bike
// against the brick storefront, steps through the single wooden door into the cozy wood-paneled
// screening hall, takes an old-school carved-walnut theater seat among four neighbors, and
// watches the house lights dim as a warm diagonal booth beam reveals OMARCHY on the 16:9 screen.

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

// Warm mid-century oil-and-gouache palette with refined soft umber brushwork contours
const C = {
  ink: '#422416',
  inkDeep: '#30190f',
  inkSoft: '#593420',
  turquoise: '#3f918b',
  turquoiseLight: '#76bfb7',
  turquoiseDark: '#265c59',
  creamTrim: '#f2e0be',
  lobbyWarm: '#ffbe63',
  lobbyDeep: '#8c3b16',

  // Old-school carved walnut & tufted burgundy velvet cinema seats (matching Storyboard #4)
  woodBackTop: '#a4683a',
  woodBackMid: '#784523',
  woodBackDark: '#4d2913',
  woodRim: '#3a1e0e',
  cushionRed: '#84262b',
  cushionDark: '#4d1418',
  ironDark: '#332925',
  ironLight: '#5e514b',

  // Paper-route kid & turquoise cruiser
  skin: '#efba92',
  skinLit: '#f8cda8',
  skinShade: '#c68860',
  hair: '#4c2a18',
  hairLit: '#754629',
  capRed: '#c6362c',
  capLit: '#de5243',
  capDark: '#872019',
  jacket: '#e8d4ae',
  jacketLit: '#f3e5c7',
  jacketShade: '#bda37a',
  shirt: '#cf4a36',
  jeans: '#365a7a',
  jeansLit: '#4c7599',
  jeansDark: '#223c54',
  sneaker: '#302724',
  satchel: '#d6be93',
  satchelDark: '#b3976b',
  satchelStrap: '#7c4e2d',
  paperWhite: '#f4ede0',
  bikeFrame: '#31968f',
  bikeHighlight: '#85d6ce',
  bikeDark: '#1c5a57',
  chrome: '#e6ebee',
  chromeShade: '#96a4ac',
  tire: '#2c2725',
  whitewall: '#ece4d2',
};

let extBaked = null;
let roomBaked = null;
let roomLitBaked = null;
let roomDarkShadowsSprite = null;
let screenCardBaked = null;
let extSignageCrop = null;
let exitOffSprite = null;
let exitGlowFaceSprite = null;
let vignetteSprite = null;
let sconceGlowSprite = null;
let exitGlowSprite = null;
let boothBeamSprite = null;
let chairSprites = { left: null, center: null, right: null };
let bulbChaseFrames = [];

// Exact x-coordinates of the 25 painted incandescent bulbs along BOTH top (y=298) & bottom (y=358) marquee rims
const MARQUEE_BULB_X = [
  571, 595, 617, 638, 659, 680, 701, 721, 742, 763, 785, 807, 829, 852, 871, 893, 915, 936, 957,
  977, 999, 1020, 1042, 1065, 1087,
];

// Exact 1-point perspective coordinates measured directly from Frame-2-matched v6 classroom.jpg (VP = (640, 221))
const ROOM_VP_Y = 221;
const DOOR_QUAD = {
  tl: { x: 48, y: 179 }, // near-jamb top
  tr: { x: 152, y: 187 }, // far-jamb top
  br: { x: 152, y: 569 }, // far-jamb floor
  bl: { x: 48, y: 640 }, // near-jamb floor
};

// Exact 4 corners of the red EXIT glass face in strict 1-point perspective
const EXIT_QUAD = {
  tl: { x: 78, y: 89 },
  tr: { x: 132, y: 103 },
  br: { x: 132, y: 137 },
  bl: { x: 78, y: 127 },
};

// Exact centers of all 4 50%-larger painted brass milk-glass sconces — strictly on the SAME physical level!
const SIDE_SCONCES = [
  { x: 20, y: 196, scale: 1.40 },
  { x: 190, y: 207, scale: 1.18 },
  { x: 1091, y: 206, scale: 1.18 },
  { x: 1258, y: 196, scale: 1.40 },
];

// Cozy Frame-2 proportions: chairs sit at SEAT_ROW_Y = 578 — just past (in our direction)
// the furthest door frame pillar (y = 569), while remaining well deeper than the near door pillar (y = 640)!
// All 5 seats sit comfortably inside the side walls (fixed center seat x = 700) and all heads clear y = 340!
const SEAT_ROW_Y = 578;
const SEAT_POSITIONS = [348, 524, 700, 876, 1052];
const CLASSROOM_CHAIR_SCALE = 1.28;
const CLASSROOM_CHAR_H_AT_ROW = 240; // exact standing height at y=578 (scales smoothly by 1-point perspective!)
const STAND_ENTRY_DIST = 92;

function perspectiveCharHeight(floorY) {
  return CLASSROOM_CHAR_H_AT_ROW * ((floorY - ROOM_VP_Y) / (SEAT_ROW_Y - ROOM_VP_Y));
}

// Unified 3D depth-accurate indoor trajectory shared by drawClassroom, drawCharacter & drawForeground:
// 1. Steps out of foreground doorway (y ~ 614..626) into rear aisle BEHIND the row (y > 578).
// 2. Walks right behind Chairs 1 & 2 (x = 115..604, y = 626..618) on the camera side of the row.
// 3. Reaches the wide open aisle gap between Chair 2 (x=524) and Chair 3 (x=700), turns 3/4 away,
//    and VISIBLY steps deeper into the room (y = 618 -> 564) crossing SEAT_ROW_Y cleanly inside the gap!
// 4. Steps sideways-right in front of Seat 3 (x = 648..700, y = 564..572, screen-side of Chair 3's backrest),
//    now legitimately occluded by Chair 3, then smoothly sets down satchel & sits!
function getClassroomKidState(s) {
  const c = s.char;
  if (c.pose === 'seated') {
    return {
      x: 700,
      y: SEAT_ROW_Y,
      h: CLASSROOM_CHAR_H_AT_ROW,
      behindChair3: true,
      mode: 'seated',
    };
  }
  if (c.pose === 'stand') {
    const enterP = easeOut(c.p);
    const x = lerp(60, c.x, enterP);
    const y = lerp(614, 626, enterP);
    return {
      x,
      y,
      h: perspectiveCharHeight(y),
      behindChair3: false,
      mode: 'enterDoor',
      dist: enterP * STAND_ENTRY_DIST,
      speed: 145,
    };
  }
  if (c.pose === 'walk') {
    const gapStartX = 604;
    const gapTurnEndX = 652;
    if (c.x <= gapStartX) {
      const aisleP = progress(c.x, 115, gapStartX);
      const y = lerp(626, 618, aisleP);
      return {
        x: c.x,
        y,
        h: perspectiveCharHeight(y),
        behindChair3: false,
        mode: 'sideWalk',
        dist: STAND_ENTRY_DIST + c.distance,
        speed: Math.max(c.speed, 35),
      };
    }
    if (c.x <= gapTurnEndX) {
      const turnP = easeInOut(progress(c.x, gapStartX, gapTurnEndX));
      const x = lerp(gapStartX, 648, turnP);
      const y = lerp(618, 564, turnP);
      return {
        x,
        y,
        h: perspectiveCharHeight(y),
        behindChair3: y < SEAT_ROW_Y,
        mode: 'turnIntoRow',
        turnP,
        phase: c.phase * 1.45,
      };
    }
    const slideP = easeOut(progress(c.x, gapTurnEndX, 700));
    const x = lerp(648, 700, slideP);
    const y = lerp(564, 572, slideP);
    return {
      x,
      y,
      h: perspectiveCharHeight(y),
      behindChair3: true,
      mode: 'slideToSeat',
      slideP,
      phase: c.phase * 1.25,
    };
  }
  // pose === 'sit' (9.4s -> 10.5s): already standing squarely on the screen side of Seat 3!
  const sitP = easeInOut(c.p);
  const y = lerp(572, SEAT_ROW_Y, sitP);
  return {
    x: 700,
    y,
    h: perspectiveCharHeight(y),
    behindChair3: true,
    mode: 'sit',
    sitP,
    rawP: c.p,
  };
}

let dustSeeds = [];
let starSeeds = [];
let beamDustSeeds = [];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Smooth cinema room darkness curve (0 before 10.5s -> 1 during feature)
function getHouseDim(s) {
  if (s.scene !== 'classroom' || !s.projector.on) return 0;
  return easeInOut(clamp(s.projector.time / 0.55)) * (1 - s.handoff);
}

// Side-wall milk-glass sconces: ONLY light source before 10.5s -> switch COMPLETELY OFF (0) when feature starts!
function getSideLampsOn(s) {
  if (s.scene !== 'classroom' || !s.projector.on) return 1;
  return (1 - easeOut(clamp(s.projector.time / 0.36))) * (1 - s.handoff);
}

// Project a flat rectangular offscreen canvas cleanly onto a vertical-edge 1-point perspective trapezoid!
function drawPerspectiveWallQuad(ctx, src, tl, tr, br, bl, slices = 36) {
  const sw = src.width;
  const sh = src.height;
  const q0 = bl.y - tl.y;
  const q1 = br.y - tr.y;

  for (let i = 0; i < slices; i++) {
    const t0 = i / slices;
    const t1 = (i + 1) / slices;
    const u0 = (t0 * q1) / (q0 * (1 - t0) + q1 * t0);
    const u1 = (t1 * q1) / (q0 * (1 - t1) + q1 * t1);

    const x0 = lerp(tl.x, tr.x, t0);
    const x1 = lerp(tl.x, tr.x, t1);
    const yt0 = lerp(tl.y, tr.y, t0);
    const yt1 = lerp(tl.y, tr.y, t1);
    const yb0 = lerp(bl.y, br.y, t0);
    const yb1 = lerp(bl.y, br.y, t1);

    const dw = Math.max(0.75, x1 - x0);
    const dh = Math.max(1, (yb0 + yb1) * 0.5 - (yt0 + yt1) * 0.5);
    const skewY = (yt1 - yt0) / Math.max(0.5, x1 - x0);

    const sx = clamp(u0 * sw, 0, sw - 1);
    const sSliceW = Math.max(0.8, (u1 - u0) * sw);

    ctx.save();
    ctx.transform(1, skewY, 0, 1, x0, yt0);
    ctx.drawImage(src, sx, 0, Math.min(sSliceW, sw - sx), sh, 0, 0, dw + 0.55, dh);
    ctx.restore();
  }
}

export async function setup({ loadImage }) {
  const [eImg, rImg, sImg] = await Promise.all([
    loadImage('img/exterior.jpg'),
    loadImage('img/classroom.jpg'),
    loadImage('img/screen-card.jpg'),
  ]);

  const rStar = rng(6601);
  starSeeds = Array.from({ length: 28 }, () => ({
    x: rStar() * 1280,
    y: 12 + rStar() * 150,
    r: 0.8 + rStar() * 1.2,
    phase: rStar() * Math.PI * 2,
  }));

  const rDust = rng(6602);
  dustSeeds = Array.from({ length: 30 }, () => ({
    x: rDust() * 1280,
    y: 160 + rDust() * 440,
    r: 1.0 + rDust() * 1.8,
    vx: 10 + rDust() * 18,
    phase: rDust() * Math.PI * 2,
  }));

  // Floating sunlit dust motes drifting lazily down the diagonal Frame-3 projection booth beam!
  const rBeam = rng(6603);
  beamDustSeeds = Array.from({ length: 54 }, () => ({
    u: rBeam(),
    v: rBeam(),
    r: 0.9 + rBeam() * 1.8,
    speed: 0.03 + rBeam() * 0.06,
    wobble: rBeam() * Math.PI * 2,
    bright: 0.45 + rBeam() * 0.55,
  }));

  // 1. Pre-composite exterior painting + roadside Route 66 sign at native 1280x720
  extBaked = makeCanvas(1280, 720);
  const eb = extBaked.getContext('2d');
  eb.drawImage(eImg, 0, 0, 1280, 720);
  drawRoute66Sign(eb, 310, 592);

  // 2. Pre-render storefront marquee & window posters at 2x for crisp 2x door push-in!
  extSignageCrop = makeCanvas(1160, 560);
  const esc = extSignageCrop.getContext('2d');
  esc.scale(2, 2);
  esc.translate(-550, -290);
  renderStorefrontSignage(esc);

  // 3. Pre-composite cozy Frame-2 classroom painting + true perspective side-wall pennant lettering
  //    + subtle aged-varnish patina glaze strictly inside DHH's portrait canvas so it feels gently faded!
  roomBaked = makeCanvas(1280, 720);
  const rb = roomBaked.getContext('2d');
  rb.drawImage(rImg, 0, 0, 1280, 720);
  renderPerspectivePennantsText(rb);
  applyPortraitAgedPatina(rb);

  // 4. Pre-render perspective-mapped EXIT glass sign sprites (normal & glowing red in darkened room!)
  exitOffSprite = buildPerspectiveExitSprite(false);
  exitGlowFaceSprite = buildPerspectiveExitSprite(true);

  // 5. Pre-scale Technicolor velvet title card cleanly to 640x360 (crisp during reveal zoom, fast blit)
  screenCardBaked = makeCanvas(640, 360);
  screenCardBaked.getContext('2d').drawImage(sImg, 0, 0, 640, 360);

  // 6. Pre-render soft warm amber wall-sconce glow sprite
  sconceGlowSprite = makeCanvas(160, 160);
  const sg = sconceGlowSprite.getContext('2d');
  const sGrad = sg.createRadialGradient(80, 80, 3, 80, 80, 78);
  sGrad.addColorStop(0, 'rgba(255, 224, 142, 0.72)');
  sGrad.addColorStop(0.38, 'rgba(255, 176, 82, 0.30)');
  sGrad.addColorStop(1, 'rgba(255, 150, 50, 0)');
  sg.fillStyle = sGrad;
  sg.fillRect(0, 0, 160, 160);

  // 7. Pre-render lush crimson EXIT sign glow sprite for darkened theater
  exitGlowSprite = makeCanvas(280, 280);
  const eg = exitGlowSprite.getContext('2d');
  const eGrad = eg.createRadialGradient(140, 140, 8, 140, 140, 136);
  eGrad.addColorStop(0, 'rgba(255, 56, 36, 0.75)');
  eGrad.addColorStop(0.34, 'rgba(232, 34, 22, 0.35)');
  eGrad.addColorStop(1, 'rgba(195, 18, 14, 0)');
  eg.fillStyle = eGrad;
  eg.fillRect(0, 0, 280, 280);

  // 7b. Pre-render dreamy Frame-3 diagonal volumetric upper-right booth projector shaft!
  //     Uses one-time setup Gaussian blur + vertical destination-in fade mask so the golden sunbeam
  //     has silky oil-glazed soft edges, subtle internal rays, and dissolves cleanly onto the 16:9 screen
  //     (strictly above y=336 — NEVER showing a hard bottom edge or crossing any viewer's hat!).
  boothBeamSprite = makeCanvas(640, 360);
  const bbc = boothBeamSprite.getContext('2d');
  const rawBeam = makeCanvas(640, 360);
  const rbc = rawBeam.getContext('2d');
  rbc.save();
  rbc.scale(0.5, 0.5);
  rbc.filter = 'blur(14px)';

  // Broad atmospheric tungsten veil streaming diagonally down-left from the upper-right booth
  const outerG = rbc.createLinearGradient(890, -10, 560, 330);
  outerG.addColorStop(0, 'rgba(255, 240, 184, 0.50)');
  outerG.addColorStop(0.45, 'rgba(255, 222, 146, 0.28)');
  outerG.addColorStop(0.85, 'rgba(255, 204, 118, 0.10)');
  outerG.addColorStop(1, 'rgba(255, 196, 108, 0)');
  rbc.fillStyle = outerG;
  rbc.beginPath();
  rbc.moveTo(765, -24);
  rbc.lineTo(985, -24);
  rbc.lineTo(875, 338);
  rbc.lineTo(435, 332);
  rbc.closePath();
  rbc.fill();

  // Warm mid-shaft matching Storyboard #4 Frame 3 diagonal projection angle
  const midG = rbc.createLinearGradient(885, -10, 625, 310);
  midG.addColorStop(0, 'rgba(255, 246, 204, 0.58)');
  midG.addColorStop(0.55, 'rgba(255, 226, 152, 0.26)');
  midG.addColorStop(1, 'rgba(255, 212, 130, 0)');
  rbc.fillStyle = midG;
  rbc.beginPath();
  rbc.moveTo(805, -20);
  rbc.lineTo(945, -20);
  rbc.lineTo(820, 326);
  rbc.lineTo(505, 314);
  rbc.closePath();
  rbc.fill();

  // Luminous subtle sunbeam filaments streaming from the booth glass
  const raySpecs = [
    [820, 862, 650, 565, 0.38],
    [868, 912, 745, 670, 0.46],
    [912, 948, 825, 765, 0.30],
  ];
  for (const [tx0, tx1, bx1, bx0, alpha] of raySpecs) {
    const rg = rbc.createLinearGradient((tx0 + tx1) * 0.5, 0, (bx0 + bx1) * 0.5, 300);
    rg.addColorStop(0, `rgba(255, 252, 226, ${alpha})`);
    rg.addColorStop(0.6, `rgba(255, 236, 174, ${alpha * 0.35})`);
    rg.addColorStop(1, 'rgba(255, 226, 150, 0)');
    rbc.fillStyle = rg;
    rbc.beginPath();
    rbc.moveTo(tx0, -16);
    rbc.lineTo(tx1, -16);
    rbc.lineTo(bx1, 310);
    rbc.lineTo(bx0, 300);
    rbc.closePath();
    rbc.fill();
  }
  rbc.restore();

  // Composite blurred beam and softly dissolve bottom edge strictly before y=338 (screen bottom is y=340)
  bbc.drawImage(rawBeam, 0, 0);
  bbc.globalCompositeOperation = 'destination-in';
  const fadeMask = bbc.createLinearGradient(0, 0, 0, 170);
  fadeMask.addColorStop(0, 'rgba(255,255,255,1)');
  fadeMask.addColorStop(0.64, 'rgba(255,255,255,1)');
  fadeMask.addColorStop(0.92, 'rgba(255,255,255,0.35)');
  fadeMask.addColorStop(1, 'rgba(255,255,255,0)');
  bbc.fillStyle = fadeMask;
  bbc.fillRect(0, 0, 640, 170);
  bbc.globalCompositeOperation = 'source-over';

  // 8. Pre-render the 3 chasing marquee bulb frames (50 bulbs -> 1 single blit per frame!)
  const singleBulb = makeCanvas(20, 20);
  const bg = singleBulb.getContext('2d');
  const bGrad = bg.createRadialGradient(10, 10, 1, 10, 10, 9.5);
  bGrad.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
  bGrad.addColorStop(0.38, 'rgba(255, 226, 136, 0.50)');
  bGrad.addColorStop(1, 'rgba(255, 192, 90, 0)');
  bg.fillStyle = bGrad;
  bg.fillRect(0, 0, 20, 20);

  bulbChaseFrames = [0, 1, 2].map((step) => {
    const fc = makeCanvas(545, 84);
    const fctx = fc.getContext('2d');
    for (let i = 0; i < MARQUEE_BULB_X.length; i++) {
      const bx = MARQUEE_BULB_X[i] - 558;
      for (const [rowIdx, by] of [
        [0, 298 - 286],
        [1, 358 - 286],
      ]) {
        const lit = (i + rowIdx + step) % 3 !== 0;
        if (lit) {
          fctx.drawImage(singleBulb, bx - 10, by - 10);
        } else {
          fctx.fillStyle = 'rgba(62, 38, 22, 0.50)';
          fctx.beginPath();
          fctx.arc(bx, by, 4.2, 0, Math.PI * 2);
          fctx.fill();
        }
      }
    }
    return fc;
  });

  // 9. Pre-render 3 carved-walnut theater chair sprites ONCE at 1.28x scale with subtle clipped
  //    side-lamp directional wood shading (left-lit for Chairs 1-2, centered for Chair 3, right-lit for Chairs 4-5!)
  //    — zero floating box over background wall, zero per-frame gradient cost!
  chairSprites = {
    left: buildChairSprite(-1),
    center: buildChairSprite(0),
    right: buildChairSprite(1),
  };

  // 9b. Pre-bake roomLitBaked (1280x720) ONCE: roomBaked + silky continuous 4-sconce lighting falloff
  //     (no overhead ceiling light, ZERO circular cutout rings or horizontal seams across the blank screen!)
  //     + all 5 pre-feature directional side-lamp floor shadows!
  roomLitBaked = makeCanvas(1280, 720);
  const rlb = roomLitBaked.getContext('2d');
  rlb.drawImage(roomBaked, 0, 0);

  // Smooth continuous horizontal falloff from left sconces & right sconces toward cozy dimmer center
  const hFall = rlb.createLinearGradient(0, 0, 1280, 0);
  hFall.addColorStop(0.0, 'rgba(20, 9, 4, 0.00)');
  hFall.addColorStop(0.18, 'rgba(20, 9, 4, 0.04)');
  hFall.addColorStop(0.38, 'rgba(20, 9, 4, 0.20)');
  hFall.addColorStop(0.50, 'rgba(20, 9, 4, 0.26)');
  hFall.addColorStop(0.62, 'rgba(20, 9, 4, 0.20)');
  hFall.addColorStop(0.82, 'rgba(20, 9, 4, 0.04)');
  hFall.addColorStop(1.0, 'rgba(20, 9, 4, 0.00)');
  rlb.fillStyle = hFall;
  rlb.fillRect(0, 0, 1280, 720);

  // Silky soft unlit-ceiling shade dipping gently from top center (smooth radial falloff over full canvas — zero edge!)
  const cFall = rlb.createRadialGradient(640, -20, 40, 640, 20, 520);
  cFall.addColorStop(0.0, 'rgba(18, 8, 4, 0.30)');
  cFall.addColorStop(0.55, 'rgba(18, 8, 4, 0.12)');
  cFall.addColorStop(1.0, 'rgba(18, 8, 4, 0.00)');
  rlb.fillStyle = cFall;
  rlb.fillRect(0, 0, 1280, 720);

  // Warm amber wall-wash glow strictly along the left & right side walls around the 4 brass sconces
  for (const sc of SIDE_SCONCES) {
    const wRad = 185 * sc.scale;
    const wg = rlb.createRadialGradient(sc.x, sc.y, 10, sc.x, sc.y + 10, wRad);
    wg.addColorStop(0, 'rgba(255, 218, 138, 0.28)');
    wg.addColorStop(0.45, 'rgba(255, 182, 88, 0.10)');
    wg.addColorStop(1, 'rgba(255, 160, 60, 0)');
    rlb.fillStyle = wg;
    rlb.beginPath();
    rlb.arc(sc.x, sc.y + 10, wRad, 0, Math.PI * 2);
    rlb.fill();
  }

  // Pre-bake all 5 chairs' directional side-lamp floor shadows right onto roomLitBaked (fast 0 ms per frame!)
  for (let i = 0; i < SEAT_POSITIONS.length; i++) {
    drawSeatSideLampFloorShadow(rlb, SEAT_POSITIONS[i], SEAT_ROW_Y, i);
  }

  // 9c. Pre-bake the 5 screen-backlit rearward floor shadows (for t >= 10.5s when side lamps switch OFF
  //     and the glowing OMARCHY screen casts soft long shadows backward toward the camera!)
  roomDarkShadowsSprite = makeCanvas(1280, 180);
  const rds = roomDarkShadowsSprite.getContext('2d');
  rds.translate(0, -540);
  for (let i = 0; i < SEAT_POSITIONS.length; i++) {
    drawSeatScreenBacklitShadow(rds, SEAT_POSITIONS[i], SEAT_ROW_Y);
  }

  // 10. Pre-render soft vintage vignette mask (fast blit)
  vignetteSprite = makeCanvas(640, 360);
  const vg = vignetteSprite.getContext('2d');
  const vGrad = vg.createRadialGradient(320, 170, 140, 320, 180, 410);
  vGrad.addColorStop(0, 'rgba(22, 10, 6, 0)');
  vGrad.addColorStop(1, 'rgba(22, 10, 6, 1)');
  vg.fillStyle = vGrad;
  vg.fillRect(0, 0, 640, 360);
}

// ============================================================================
// PRE-RENDERED CRISP SIGNAGE OVERLAYS (TRUE PERSPECTIVE LOCKED TO PAINTINGS)
// ============================================================================

function renderStorefrontSignage(ctx) {
  ctx.save();
  ctx.fillStyle = '#7d201a';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★   STARLIGHT DINER & HALL   ★', 830, 329, 488);
  ctx.restore();

  // All three poster cards share IDENTICAL 59x101 dimensions centered inside three identical 102x161 frames!
  drawWindowPosterText(ctx, 609, 433, 59, 101, {
    kicker: 'DINER',
    lines: ['HOT PIE', '& MALTS'],
    footer: '25¢',
    accent: '#8f2c22',
  });
  drawWindowPosterText(ctx, 749, 433, 59, 101, {
    kicker: 'TONIGHT',
    lines: ['8:00 PM', 'FEATURE'],
    footer: '★ 35MM ★',
    accent: '#1f5a59',
  });
  drawWindowPosterText(ctx, 1006, 433, 59, 101, {
    kicker: 'FOUNTAIN',
    lines: ['ICE COLD', 'SODA POP'],
    footer: 'OPEN',
    accent: '#a62c22',
    openBadge: true,
  });
}

function drawWindowPosterText(ctx, x, y, w, h, spec) {
  ctx.save();
  const cx = x + w / 2;
  const maxW = w - 10;

  ctx.strokeStyle = 'rgba(130, 52, 36, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

  ctx.fillStyle = spec.accent;
  ctx.fillRect(x + 5, y + 6, w - 10, 14);
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 7.8px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.kicker, cx, y + 13.5, maxW - 4);

  ctx.fillStyle = '#472016';
  ctx.font = 'bold 9.8px Georgia, serif';
  spec.lines.forEach((line, idx) => {
    ctx.fillText(line, cx, y + 38 + idx * 15.5, maxW);
  });

  ctx.strokeStyle = 'rgba(115, 58, 38, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + h - 24);
  ctx.lineTo(x + w - 9, y + h - 24);
  ctx.stroke();

  if (spec.openBadge) {
    ctx.fillStyle = '#b82d23';
    ctx.beginPath();
    ctx.roundRect(cx - 21, y + h - 19, 42, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 7.8px sans-serif';
    ctx.fillText(spec.footer, cx, y + h - 12.5, 36);
  } else {
    ctx.fillStyle = spec.accent;
    ctx.font = 'bold 9.2px Georgia, serif';
    ctx.fillText(spec.footer, cx, y + h - 12.5, maxW);
  }
  ctx.restore();
}

// Authentic 1950s MUTCD U.S. Highway 66 porcelain-enamel shield on a weathered galvanized U-channel steel post
function traceUSShieldPath(ctx, inset) {
  const s = (22 - inset) / 22;
  ctx.beginPath();
  // Classic 1948-1961 scalloped top crown: center crest -> concave shoulder notches -> flared upper ears
  ctx.moveTo(0, -23.5 * s);
  ctx.quadraticCurveTo(7.5 * s, -23.5 * s, 12.2 * s, -19.2 * s);
  ctx.quadraticCurveTo(15.2 * s, -16.8 * s, 19.6 * s, -18.0 * s);
  ctx.lineTo(22.2 * s, -13.6 * s);
  ctx.quadraticCurveTo(21.4 * s, -8.5 * s, 21.8 * s, -1.8 * s);
  // Sweeping heraldic shield sides converging cleanly to lower point
  ctx.bezierCurveTo(22.2 * s, 10.5 * s, 12.8 * s, 17.8 * s, 0, 23.2 * s);
  ctx.bezierCurveTo(-12.8 * s, 17.8 * s, -22.2 * s, 10.5 * s, -21.8 * s, -1.8 * s);
  ctx.quadraticCurveTo(-21.4 * s, -8.5 * s, -22.2 * s, -13.6 * s);
  ctx.lineTo(-19.6 * s, -18.0 * s);
  ctx.quadraticCurveTo(-15.2 * s, -16.8 * s, -12.2 * s, -19.2 * s);
  ctx.quadraticCurveTo(-7.5 * s, -23.5 * s, 0, -23.5 * s);
  ctx.closePath();
}

// Authentic FHWA Highway Gothic (Series D) numeral '6' — crisp rounded stroke matching 1950s U.S. Route shields
function drawHighwaySix(ctx, cx, cy, w, h) {
  const lw = w * 0.255;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#1b1714';
  ctx.lineWidth = lw;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const rx = w * 0.40;
  const topY = -h * 0.43;
  const midY = -h * 0.03;
  const botY = h * 0.43;

  // Sweeping top arch & left backbone down into the lower rounded bowl
  ctx.beginPath();
  ctx.moveTo(rx * 0.88, topY + h * 0.14);
  ctx.bezierCurveTo(rx * 0.72, topY - h * 0.04, -rx * 0.88, topY - h * 0.03, -rx, midY - h * 0.05);
  ctx.bezierCurveTo(-rx * 1.06, botY + h * 0.02, rx * 1.06, botY + h * 0.02, rx, midY + h * 0.18);
  ctx.bezierCurveTo(rx * 0.96, midY - h * 0.12, -rx * 0.65, midY - h * 0.13, -rx * 0.94, midY + h * 0.09);
  ctx.stroke();
  ctx.restore();
}

function drawRoute66Sign(ctx, x, groundY) {
  ctx.save();
  // Warm golden-hour cast shadow on the desert shoulder
  ctx.fillStyle = 'rgba(42, 20, 12, 0.30)';
  ctx.beginPath();
  ctx.ellipse(x + 12, groundY + 1.5, 22, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Weathered galvanized steel U-channel highway sign post with central channel flute & bolt holes
  const postTop = groundY - 94;
  const postH = 94;
  ctx.fillStyle = '#5c5851';
  ctx.fillRect(x - 3.6, postTop, 7.2, postH);
  // Sunlit left flange & recessed central steel U-channel groove
  ctx.fillStyle = '#aba69a';
  ctx.fillRect(x - 3.6, postTop, 2.2, postH);
  ctx.fillStyle = '#3c3833';
  ctx.fillRect(x - 1.1, postTop, 2.2, postH);
  ctx.fillStyle = '#7e7970';
  ctx.fillRect(x + 1.3, postTop, 1.8, postH);
  // Subtle punched U-channel post holes
  ctx.fillStyle = '#2d2925';
  for (let py = groundY - 48; py < groundY - 8; py += 9) {
    ctx.beginPath();
    ctx.arc(x, py, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shield plaque mounted cleanly near top of U-channel post
  ctx.translate(x, groundY - 77);

  // Subtle drop shadow of stamped steel plaque against post
  ctx.save();
  ctx.translate(1.5, 1.8);
  traceUSShieldPath(ctx, 0);
  ctx.fillStyle = 'rgba(34, 16, 10, 0.34)';
  ctx.fill();
  ctx.restore();

  // Warm sun-baked cream-white porcelain enamel base
  const sg = ctx.createLinearGradient(-20, -22, 20, 22);
  sg.addColorStop(0, '#f8f0dc');
  sg.addColorStop(0.55, '#ede1c5');
  sg.addColorStop(1, '#d8c5a2');
  traceUSShieldPath(ctx, 0);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = '#30241c';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Iconic double embossed black U.S. Highway shield inner border
  traceUSShieldPath(ctx, 2.6);
  ctx.strokeStyle = '#1b1714';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Authentic horizontal header divider bar inside the inner border
  ctx.fillStyle = '#1b1714';
  ctx.fillRect(-19.2, -8.2, 38.4, 1.9);

  // Crisp bold sans-serif "U S" in upper crown
  ctx.fillStyle = '#1b1714';
  ctx.font = '800 8.5px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('U  S', 0, -13.6);

  // Iconic Highway Gothic "66" numerals centered in lower shield field
  drawHighwaySix(ctx, -7.2, 6.2, 11.4, 19.2);
  drawHighwaySix(ctx, 7.2, 6.2, 11.4, 19.2);

  // Twin galvanized hex mounting bolts + delicate authentic aged-enamel rust fleck
  for (const by of [-19.4, 18.6]) {
    ctx.fillStyle = '#736e65';
    ctx.strokeStyle = '#2d2620';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, by, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Whisper-subtle vintage rust patina near lower bolt & rim edge
  ctx.fillStyle = 'rgba(138, 66, 30, 0.24)';
  ctx.beginPath();
  ctx.arc(1.2, 19.0, 2.4, 0, Math.PI * 2);
  ctx.arc(-16.5, -14.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Render all 4 felt pennants' lettering with TRUE 1-point projective foreshortening
// positioned cleanly inside the wider readable belly of each pennant (away from the pinched tip)!
function renderPerspectivePennantsText(ctx) {
  const pennants = [
    // Left top (weathered burgundy)
    {
      label: 'ROUTE 66',
      align: 'left',
      tl: { x: 223, y: 112 },
      tr: { x: 260, y: 129 },
      br: { x: 260, y: 141 },
      bl: { x: 223, y: 148 },
    },
    // Left bottom (dusty slate-teal)
    {
      label: 'WINSLOW',
      align: 'left',
      tl: { x: 223, y: 233 },
      tr: { x: 260, y: 240 },
      br: { x: 260, y: 253 },
      bl: { x: 223, y: 268 },
    },
    // Right top (muted vintage forest green)
    {
      label: 'SANTA FE',
      align: 'right',
      tl: { x: 1019, y: 129 },
      tr: { x: 1057, y: 112 },
      br: { x: 1057, y: 148 },
      bl: { x: 1019, y: 141 },
    },
    // Right bottom (warm aged ochre-gold)
    {
      label: 'STARLIGHT',
      align: 'right',
      tl: { x: 1016, y: 240 },
      tr: { x: 1057, y: 233 },
      br: { x: 1057, y: 268 },
      bl: { x: 1016, y: 253 },
    },
  ];

  for (const p of pennants) {
    const labelCanvas = makeCanvas(220, 64);
    const lctx = labelCanvas.getContext('2d');
    lctx.fillStyle = 'rgba(244, 231, 200, 0.88)';
    lctx.font = 'bold 28px Georgia, serif';
    lctx.textAlign = p.align;
    lctx.textBaseline = 'middle';
    const tx = p.align === 'left' ? 6 : 214;
    lctx.fillText(p.label, tx, 33, 204);
    drawPerspectiveWallQuad(ctx, labelCanvas, p.tl, p.tr, p.br, p.bl, 34);
  }
}

// Delicate aged-varnish sepia patina glaze strictly inside DHH's oil portrait canvas quad
// so it looks authentically sun-faded & decades old on the vintage Route 66 cedar wall!
function applyPortraitAgedPatina(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1145, 214);
  ctx.lineTo(1198, 212);
  ctx.lineTo(1198, 396);
  ctx.lineTo(1145, 377);
  ctx.closePath();
  ctx.clip();

  // Soft warm parchment-amber fade lowering stark highlight contrast (like 40-year sun-aged oil varnish)
  ctx.fillStyle = 'rgba(148, 108, 66, 0.24)';
  ctx.fillRect(1140, 210, 65, 190);

  // Subtle warm-sepia edge aging inside the frame rabbet
  const pg = ctx.createRadialGradient(1172, 298, 12, 1172, 302, 84);
  pg.addColorStop(0, 'rgba(160, 122, 78, 0.04)');
  pg.addColorStop(1, 'rgba(54, 30, 14, 0.26)');
  ctx.fillStyle = pg;
  ctx.fillRect(1140, 210, 65, 190);
  ctx.restore();
}

function buildPerspectiveExitSprite(glowing) {
  const flat = makeCanvas(180, 96);
  const fctx = flat.getContext('2d');

  const grad = fctx.createRadialGradient(90, 48, 6, 90, 48, 86);
  if (glowing) {
    grad.addColorStop(0, '#ff684a');
    grad.addColorStop(0.55, '#f22e1d');
    grad.addColorStop(1, '#ba1b12');
  } else {
    grad.addColorStop(0, '#df4834');
    grad.addColorStop(0.65, '#b82a20');
    grad.addColorStop(1, '#8c1c16');
  }
  fctx.fillStyle = grad;
  fctx.fillRect(0, 0, 180, 96);

  fctx.fillStyle = glowing ? '#ffffff' : '#ffecd2';
  fctx.font = 'bold 54px sans-serif';
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.fillText('EXIT', 90, 52, 150);

  // Warp onto a localized 100x96 sprite anchored at (72, 70)
  const out = makeCanvas(100, 96);
  const octx = out.getContext('2d');
  octx.translate(-72, -70);
  drawPerspectiveWallQuad(
    octx,
    flat,
    EXIT_QUAD.tl,
    EXIT_QUAD.tr,
    EXIT_QUAD.br,
    EXIT_QUAD.bl,
    30
  );
  return out;
}

// ============================================================================
// EXTERIOR DRAW FUNCTIONS (0s - 6.5s)
// ============================================================================

export function drawBackground(ctx, s) {
  if (extBaked) {
    ctx.drawImage(extBaked, 0, 0);
  }

  for (const st of starSeeds) {
    const tw = 0.3 + 0.5 * Math.sin(s.t * 2.5 + st.phase);
    ctx.fillStyle = `rgba(255, 245, 215, ${tw * 0.65})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBuilding(ctx, s) {
  if (extSignageCrop) {
    ctx.drawImage(extSignageCrop, 550, 290, 580, 280);
  }

  if (bulbChaseFrames.length === 3) {
    const step = Math.floor(s.t * 7.0) % 3;
    ctx.drawImage(bulbChaseFrames[step], 558, 286);
  }
}

export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door; // { x: 860, y: 420, w: 110, h: 180 }
  const open = s.door.open;

  // Warm inviting golden lobby glow pouring out behind the double doors
  const lobby = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
  lobby.addColorStop(0, '#4a1d10');
  lobby.addColorStop(0.32, C.lobbyDeep);
  lobby.addColorStop(1, C.lobbyWarm);
  ctx.fillStyle = lobby;
  ctx.fillRect(d.x, d.y, d.w, d.h);

  // Warm light pool spilling out across the concrete sidewalk as doors open
  if (open > 0.02) {
    ctx.fillStyle = `rgba(255, 206, 118, ${0.42 * open})`;
    ctx.beginPath();
    ctx.moveTo(d.x + 5, d.y + d.h);
    ctx.lineTo(d.x + d.w - 5, d.y + d.h);
    ctx.lineTo(d.x + d.w + 46 * open, d.y + d.h + 28);
    ctx.lineTo(d.x - 46 * open, d.y + d.h + 28);
    ctx.closePath();
    ctx.fill();
  }

  // Painterly weathered turquoise-patina & warm-amber glass double cinema doors swinging inward
  const halfW = d.w / 2;
  const leafW = Math.max(5, halfW * (1 - 0.84 * open));

  for (const side of [0, 1]) {
    const lx = side === 0 ? d.x : d.x + d.w - leafW;
    const dg = ctx.createLinearGradient(lx, d.y, lx, d.y + d.h);
    dg.addColorStop(0, '#4c9992');
    dg.addColorStop(0.55, C.turquoise);
    dg.addColorStop(1, C.turquoiseDark);
    ctx.fillStyle = dg;
    ctx.fillRect(lx, d.y, leafW, d.h);
    // Subtle aged patina warmth along bottom sill
    ctx.fillStyle = 'rgba(130, 82, 48, 0.22)';
    ctx.fillRect(lx, d.y + d.h - 22, leafW, 22);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(lx + 0.5, d.y + 0.5, leafW - 1, d.h - 1);

    if (leafW > 13) {
      const gx = lx + 6;
      const gw = leafW - 12;
      const glass = ctx.createLinearGradient(gx, d.y + 12, gx, d.y + 120);
      glass.addColorStop(0, '#f2be72');
      glass.addColorStop(0.55, '#bd6732');
      glass.addColorStop(1, '#7a3519');
      ctx.fillStyle = glass;
      ctx.fillRect(gx, d.y + 12, gw, 108);
      ctx.strokeStyle = C.inkSoft;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(gx, d.y + 12, gw, 108);

      // Soft warm sunset reflection across the glass pane
      ctx.fillStyle = 'rgba(255, 240, 206, 0.24)';
      ctx.beginPath();
      ctx.moveTo(gx, d.y + 12);
      ctx.lineTo(gx + gw * 0.72, d.y + 12);
      ctx.lineTo(gx, d.y + 66);
      ctx.closePath();
      ctx.fill();

      // Brushed aged-brass cinema push-bar
      ctx.fillStyle = '#cca052';
      ctx.fillRect(gx - 2, d.y + 92, gw + 4, 5.5);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 0.9;
      ctx.strokeRect(gx - 2, d.y + 92, gw + 4, 5.5);

      // Recessed lower paneled wood-and-teal kickplate
      ctx.fillStyle = '#25504d';
      ctx.fillRect(gx, d.y + d.h - 46, gw, 35);
      ctx.strokeStyle = 'rgba(130, 198, 190, 0.25)';
      ctx.strokeRect(gx + 1, d.y + d.h - 45, gw - 2, 33);
    }
  }
}

// ============================================================================
// CLASSROOM / COZY FRAME-2 WOOD-PANELED SCREENING HALL (6.5s - 15s)
// ============================================================================

export function drawClassroom(ctx, s) {
  const houseDim = getHouseDim(s);
  const lampsOn = getSideLampsOn(s);
  const screenLight = s.projector.on ? easeOut(clamp(s.projector.time / 0.45)) * (1 - s.handoff) : 0;

  // 1. Fast pre-baked room base:
  //    - Before 10.5s (lampsOn ~ 1): single blit of roomLitBaked (4-sconce side-wall lighting falloff + directional floor shadows!)
  //    - Once side lamps switch OFF (t >= 10.5s): clean roomBaked + pre-baked rearward screen-backlit chair shadows!
  if (lampsOn > 0.99 && roomLitBaked) {
    ctx.drawImage(roomLitBaked, 0, 0);
  } else if (roomBaked) {
    ctx.drawImage(roomBaked, 0, 0);
    if (lampsOn > 0.01 && roomLitBaked) {
      ctx.save();
      ctx.globalAlpha = lampsOn;
      ctx.drawImage(roomLitBaked, 0, 0);
      ctx.restore();
    }
    if (screenLight > 0.01 && roomDarkShadowsSprite) {
      ctx.save();
      ctx.globalAlpha = screenLight;
      ctx.drawImage(roomDarkShadowsSprite, 0, 540);
      ctx.restore();
    }
  }

  // 2. Dynamic warm hallway light spill on oak floor (ONLY while door is open -> ZERO light once closed!)
  //    plus SINGLE solid two-panel walnut door swinging smoothly shut!
  const doorOpen = s.classroomDoor.open;
  if (doorOpen > 0.005) {
    drawOpenDoorFloorLight(ctx, doorOpen);
  }
  drawSingleSwingingDoor(ctx, 1 - doorOpen);

  // 3. Old-school carved-walnut cinema seats & painterly Norman Rockwell neighbors!
  //    Chairs sit at SEAT_ROW_Y = 578 — just past the furthest door pillar (y = 569) toward us!
  const kidState = getClassroomKidState(s);
  const isSeated = s.char.pose === 'seated';
  for (let i = 0; i < SEAT_POSITIONS.length; i++) {
    const sx = SEAT_POSITIONS[i];
    const isCenterSeat = i === 2;
    const chairLightKey = lampsOn > 0.25 ? (i < 2 ? 'left' : i > 2 ? 'right' : 'center') : 'center';
    drawOldSchoolDeskArmAndProps(ctx, sx, SEAT_ROW_Y, i);
    if (!isCenterSeat) {
      drawClassmate(ctx, sx, SEAT_ROW_Y, i, s);
      drawCompleteOldSchoolChair(ctx, sx, SEAT_ROW_Y, chairLightKey);
    } else if (!kidState.behindChair3) {
      drawCompleteOldSchoolChair(ctx, sx, SEAT_ROW_Y, chairLightKey);
    } else if (isSeated) {
      const react = s.projector.on ? easeOut(clamp(s.projector.time / 0.55)) : 0;
      const bob = s.projector.on ? Math.sin(s.projector.time * 3.0) * 1.1 * (1 - s.handoff) : 0;
      ctx.save();
      ctx.translate(sx, SEAT_ROW_Y);
      drawSatchelOnFloor(ctx, 62, 0);
      ctx.translate(0, -react * 2.0 + bob);
      drawKidBackView(ctx, CLASSROOM_CHAR_H_AT_ROW, {
        walkPhase: 0,
        seated: 1,
        satchelOnShoulder: false,
      });
      ctx.restore();
      drawCompleteOldSchoolChair(ctx, sx, SEAT_ROW_Y, 'center');
    }
  }

  // 4. Feature starts -> all 4 side lamps switch OFF, room drops into deep cinema darkness!
  //    Applies 100% identically to ALL FIVE seated viewers, ALL FIVE chairs, and the entire room!
  if (houseDim > 0.005) {
    ctx.fillStyle = `rgba(8, 4, 3, ${0.87 * houseDim})`;
    ctx.fillRect(0, 0, 1280, 720);
  }

  // 4b. IDENTICAL subtle warm screen-reflected wood sheen across all 5 walnut chair crests (no head halos!)
  if (isSeated && houseDim > 0.02) {
    drawUniformScreenBounceRim(ctx, SEAT_POSITIONS, SEAT_ROW_Y, houseDim);
  }

  // 5. All FOUR side-wall sconces: glowing warmly ONLY while lampsOn > 0, then switching COMPLETELY OFF
  //    (unlit dark glass shade, zero amber halo!) once the feature starts!
  for (const sc of SIDE_SCONCES) {
    drawSideWallSconceState(ctx, sc.x, sc.y, sc.scale, lampsOn);
  }

  // 6. True perspective-mapped red EXIT sign above doorway glows vividly when the lights switch off!
  drawExitSign(ctx, houseDim);
}

// Soft golden hallway light shaft spilling onto the bare oak floor strictly while the single door is open!
// Completely disappears (alpha = 0) the instant the door clicks shut!
function drawOpenDoorFloorLight(ctx, open) {
  const a = easeOut(open);
  const { br, bl } = DOOR_QUAD;
  ctx.save();
  const spill = ctx.createLinearGradient(bl.x, bl.y, bl.x + 250 * a, bl.y + 15);
  spill.addColorStop(0, `rgba(255, 206, 114, ${0.40 * a})`);
  spill.addColorStop(0.55, `rgba(255, 192, 96, ${0.16 * a})`);
  spill.addColorStop(1, 'rgba(255, 180, 82, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(lerp(bl.x, br.x, a), lerp(bl.y, br.y, a));
  ctx.lineTo(br.x + 210 * a, br.y + 22 * a);
  ctx.lineTo(bl.x + 165 * a, bl.y + 62 * a);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Single solid two-panel walnut theater door swinging shut in true 1-point perspective (VP = (640, 240))!
function drawSingleSwingingDoor(ctx, closeP) {
  if (closeP <= 0.005) return;

  const { tl, tr, br, bl } = DOOR_QUAD;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.clip();

  const theta = (1 - closeP) * (Math.PI * 0.465);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const depthScale = 1 / (1 + 0.24 * sinT);
  const latchX = lerp(tl.x, tr.x, cosT);
  const closedTopY = lerp(tl.y, tr.y, cosT);
  const closedBotY = lerp(bl.y, br.y, cosT);
  const latchTopY = lerp(ROOM_VP_Y, closedTopY, depthScale);
  const latchBotY = lerp(ROOM_VP_Y, closedBotY, depthScale);

  const pt = (u, v) => {
    const x = lerp(tl.x, latchX, u);
    const yT = lerp(tl.y, latchTopY, u);
    const yB = lerp(bl.y, latchBotY, u);
    return { x, y: lerp(yT, yB, v) };
  };

  if (closeP > 0.72) {
    const gapA = progress(closeP, 0.72, 1.0) * 0.55;
    ctx.fillStyle = `rgba(38, 18, 8, ${gapA})`;
    ctx.fillRect(tl.x, tl.y - 5, tr.x - tl.x + 4, bl.y - tl.y + 10);
  }

  // Visible 3D wood edge thickness on latch side while swinging
  const edgeThick = 5.5 * sinT;
  if (edgeThick > 0.4) {
    const eTR = pt(1, 0);
    const eBR = pt(1, 1);
    ctx.fillStyle = '#a86b3a';
    ctx.beginPath();
    ctx.moveTo(eTR.x, eTR.y);
    ctx.lineTo(eTR.x + edgeThick, eTR.y + 1);
    ctx.lineTo(eBR.x + edgeThick, eBR.y - 1);
    ctx.lineTo(eBR.x, eBR.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const faceShade = lerp(0.76, 1.0, cosT);
  const dg = ctx.createLinearGradient(tl.x, 0, Math.max(tl.x + 4, latchX), 0);
  dg.addColorStop(0, `rgb(${Math.round(136 * faceShade)},${Math.round(79 * faceShade)},${Math.round(41 * faceShade)})`);
  dg.addColorStop(1, `rgb(${Math.round(98 * faceShade)},${Math.round(54 * faceShade)},${Math.round(26 * faceShade)})`);
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(latchX, latchTopY);
  ctx.lineTo(latchX, latchBotY);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (latchX - tl.x > 16) {
    const drawInsetPanel = (u0, u1, v0, v1) => {
      const p0 = pt(u0, v0);
      const p1 = pt(u1, v0);
      const p2 = pt(u1, v1);
      const p3 = pt(u0, v1);
      ctx.fillStyle = 'rgba(42, 18, 8, 0.22)';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3c1e0e';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 152, 92, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p3.x, p3.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    };
    drawInsetPanel(0.16, 0.84, 0.08, 0.48);
    drawInsetPanel(0.16, 0.84, 0.56, 0.90);

    const plate = pt(0.87, 0.52);
    ctx.fillStyle = '#996f2d';
    ctx.beginPath();
    ctx.ellipse(plate.x, plate.y, 2.8, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecc268';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(plate.x - 1, plate.y, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSideWallSconceState(ctx, x, y, scale, lampsOn) {
  // While side lamps are ON (before 10.5s), emit warm amber wall-sconce glow halos
  if (sconceGlowSprite && lampsOn > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.85 * lampsOn;
    const sz = Math.round(160 * scale);
    ctx.drawImage(sconceGlowSprite, x - sz / 2, y - sz / 2, sz, sz);
    ctx.restore();
  }
  // Once side lamps switch COMPLETELY OFF (t >= 10.5s), darken the painted cream-yellow glass shades
  // so they genuinely look switched OFF (unlit dark milk glass, zero halo!)
  const offAmt = 1 - lampsOn;
  if (offAmt > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(16, 10, 8, ${0.78 * offAmt})`;
    ctx.beginPath();
    ctx.ellipse(x, y - 1 * scale, 14.5 * scale, 19.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ============================================================================
// PHYSICAL ROOM SHADOWS (PRE-BAKED AT SETUP + DYNAMIC WALKING KID SHADOW!)
// ============================================================================

// Pre-feature directional floor shadow cast ONLY by the 4 side-wall sconces (no ceiling light!):
// Chair 1 casts strongly right (+64px), Chair 2 moderately right (+34px), Chair 3 balanced twin penumbra,
// Chair 4 moderately left (-34px), Chair 5 strongly left (-64px)!
function drawSeatSideLampFloorShadow(ctx, x, y, index) {
  const sc = CLASSROOM_CHAIR_SCALE;
  ctx.save();

  // Crisp contact shadows directly under the two cast-iron chair feet & shoes
  ctx.fillStyle = 'rgba(20, 9, 4, 0.56)';
  ctx.beginPath();
  ctx.ellipse(x - 34 * sc, y + 1.5, 13 * sc, 4.0 * sc, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 34 * sc, y + 1.5, 13 * sc, 4.0 * sc, 0, 0, Math.PI * 2);
  ctx.ellipse(x, y + 1, 28 * sc, 4.8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  const castShadow = (dir, len, alpha) => {
    const startX = x - dir * 16 * sc;
    const endX = x + dir * (34 * sc + len);
    const g = ctx.createLinearGradient(startX, y, endX, y + 18);
    g.addColorStop(0, `rgba(22, 10, 5, ${alpha})`);
    g.addColorStop(0.55, `rgba(22, 10, 5, ${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(22, 10, 5, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - dir * 24 * sc, y - 5);
    ctx.lineTo(endX, y + 4);
    ctx.lineTo(endX - dir * 10, y + 24);
    ctx.lineTo(x - dir * 26 * sc, y + 8);
    ctx.closePath();
    ctx.fill();
  };

  if (index === 0) {
    // Chair 1 (closest to left wall sconces): long distinct shadow stretching RIGHT toward Chair 2!
    castShadow(1, 66, 0.44);
    castShadow(-1, 6, 0.10);
  } else if (index === 1) {
    // Chair 2 (mid-left): medium shadow stretching RIGHT + faint opposing penumbra
    castShadow(1, 38, 0.34);
    castShadow(-1, 14, 0.15);
  } else if (index === 2) {
    // Chair 3 (center): balanced twin-lobe penumbra fanning softly both left & right
    castShadow(1, 24, 0.24);
    castShadow(-1, 24, 0.24);
  } else if (index === 3) {
    // Chair 4 (mid-right): medium shadow stretching LEFT + faint opposing penumbra
    castShadow(-1, 38, 0.34);
    castShadow(1, 14, 0.15);
  } else {
    // Chair 5 (closest to right wall sconces): long distinct shadow stretching LEFT toward Chair 4!
    castShadow(-1, 66, 0.44);
    castShadow(1, 6, 0.10);
  }

  ctx.restore();
}

// During feature (side lamps OFF, OMARCHY screen ON): soft long shadows projecting BACKWARD toward camera!
function drawSeatScreenBacklitShadow(ctx, x, y) {
  const sc = CLASSROOM_CHAIR_SCALE;
  const fanX = (x - 640) * 0.20;
  const backLen = 96;
  ctx.save();
  // Contact occlusion under chair feet
  ctx.fillStyle = 'rgba(8, 3, 2, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 36 * sc, 6 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  // Radial rearward shadow cast from the glowing OMARCHY screen
  const sg = ctx.createLinearGradient(x, y, x + fanX, y + backLen);
  sg.addColorStop(0, 'rgba(6, 3, 2, 0.58)');
  sg.addColorStop(0.55, 'rgba(6, 3, 2, 0.28)');
  sg.addColorStop(1, 'rgba(6, 3, 2, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(x - 38 * sc, y - 2);
  ctx.lineTo(x + 38 * sc, y - 2);
  ctx.lineTo(x + 48 * sc + fanX, y + backLen);
  ctx.lineTo(x - 48 * sc + fanX, y + backLen);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Physically-tracked directional floor shadow under our walking kid as he moves away from the left wall sconces
// across the rear aisle toward room center!
function drawKidPhysicalShadow(ctx, x, y, h, doorOpen) {
  const sc = h / 240;
  const distL = Math.max(85, x - 48);
  const distR = Math.max(180, 1230 - x);
  const wL = clamp(260 / distL, 0.22, 1.75) + doorOpen * 0.35;
  const wR = clamp(220 / distR, 0.12, 0.95);

  ctx.save();
  // Crisp foot contact shadow
  ctx.fillStyle = 'rgba(18, 8, 4, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 23 * sc, 5.0 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  // Primary rightward cast shadow from left-wall sconces (+ open doorway!) — longest & boldest near left wall!
  const rLen = (20 + 52 * wL) * sc;
  const rAlpha = clamp(0.16 + 0.24 * wL, 0.14, 0.44);
  const rg = ctx.createLinearGradient(x, y, x + rLen, y + 16 * sc);
  rg.addColorStop(0, `rgba(20, 9, 4, ${rAlpha})`);
  rg.addColorStop(0.6, `rgba(20, 9, 4, ${rAlpha * 0.42})`);
  rg.addColorStop(1, 'rgba(20, 9, 4, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(x - 10 * sc, y - 3 * sc);
  ctx.lineTo(x + rLen, y + 5 * sc);
  ctx.lineTo(x + rLen * 0.92, y + 20 * sc);
  ctx.lineTo(x - 12 * sc, y + 6 * sc);
  ctx.closePath();
  ctx.fill();

  // Softer opposing leftward shadow emerging gently as he approaches the center of the room
  const lLen = (10 + 36 * wR) * sc;
  const lAlpha = clamp(0.06 + 0.18 * wR, 0.06, 0.24);
  const lg = ctx.createLinearGradient(x, y, x - lLen, y + 14 * sc);
  lg.addColorStop(0, `rgba(20, 9, 4, ${lAlpha})`);
  lg.addColorStop(1, 'rgba(20, 9, 4, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(x + 10 * sc, y - 3 * sc);
  ctx.lineTo(x - lLen, y + 4 * sc);
  ctx.lineTo(x - lLen * 0.9, y + 16 * sc);
  ctx.lineTo(x + 12 * sc, y + 6 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawExitSign(ctx, glowAmount) {
  const cx = 105;
  const cy = 114;

  if (exitGlowSprite && glowAmount > 0.01) {
    ctx.save();
    ctx.globalAlpha = glowAmount;
    ctx.drawImage(exitGlowSprite, cx - 140, cy - 140);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = `rgba(255, 76, 48, ${0.44 * glowAmount})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(42, 160);
    ctx.lineTo(160, 174);
    ctx.stroke();
    ctx.restore();
  }

  if (exitOffSprite) {
    ctx.drawImage(exitOffSprite, 72, 70);
  }
  if (exitGlowFaceSprite && glowAmount > 0.01) {
    ctx.save();
    ctx.globalAlpha = glowAmount;
    ctx.drawImage(exitGlowFaceSprite, 72, 70);
    ctx.restore();
  }
}

// ============================================================================
// UNIFORM SCREEN-BOUNCE RIM LIGHTING (100% IDENTICAL ACROSS ALL 5 SEATS — FRAME 3!)
// ============================================================================

function drawUniformScreenBounceRim(ctx, seatXs, rowY, houseDim) {
  // Subtle identical warm wood-varnish reflection on the top crest of all 5 curved walnut chair backs
  // (NO fuzzy air-halos around heads — all 5 viewers stay naturally and identically dimmed!)
  ctx.save();
  ctx.strokeStyle = `rgba(255, 212, 138, ${0.18 * houseDim})`;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  for (let i = 0; i < seatXs.length; i++) {
    const cx = seatXs[i];
    const cy = rowY - 109.8 * CLASSROOM_CHAIR_SCALE;
    ctx.beginPath();
    ctx.moveTo(cx - 23 * CLASSROOM_CHAIR_SCALE, cy);
    ctx.quadraticCurveTo(cx, cy - 2.4, cx + 23 * CLASSROOM_CHAIR_SCALE, cy);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// PAINTERLY OLD-SCHOOL CARVED-WALNUT FOLDING THEATER SEATS (STORYBOARD #4)
// ============================================================================

function drawOldSchoolDeskArmAndProps(ctx, x, y, index) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CLASSROOM_CHAIR_SCALE, CLASSROOM_CHAIR_SCALE);

  if (index === 0 || index === 1) {
    drawTabletShelf(ctx, 34, -74, 24, 1);
    drawGlassColaBottle(ctx, 47, -75);
  } else if (index === 3 || index === 4) {
    drawTabletShelf(ctx, -58, -74, 24, -1);
    drawPopcornBox(ctx, -53, -75);
  }

  ctx.restore();
}

function drawTabletShelf(ctx, sx, sy, sw, sideDir) {
  const mountX = sideDir > 0 ? sx + 2 : sx + sw - 2;
  const tipX = sideDir > 0 ? sx + sw - 7 : sx + 7;
  ctx.strokeStyle = C.ironDark;
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mountX, sy + 34);
  ctx.quadraticCurveTo(mountX + sideDir * 12, sy + 14, tipX, sy + 7);
  ctx.stroke();
  ctx.strokeStyle = C.ironLight;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const tg = ctx.createLinearGradient(sx, sy, sx, sy + 9);
  tg.addColorStop(0, '#9c6236');
  tg.addColorStop(1, '#66381a');
  ctx.fillStyle = tg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, 8.2, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 224, 168, 0.24)';
  ctx.fillRect(sx + 3, sy + 1.5, sw - 6, 1.6);
}

function buildChairSprite(lightDir) {
  const c = makeCanvas(128, 166);
  renderOldSchoolChairGeometry(c.getContext('2d'), 64, 158, lightDir);
  return c;
}

// Fast blitted carved-walnut & burgundy-velvet theater seat (pre-rendered once in setup!)
function drawCompleteOldSchoolChair(ctx, x, y, lightKey = 'center') {
  const spr = chairSprites[lightKey] || chairSprites.center;
  if (spr) {
    ctx.drawImage(spr, Math.round(x - 64), Math.round(y - 158));
  } else {
    renderOldSchoolChairGeometry(ctx, x, y, 0);
  }
}

function renderOldSchoolChairGeometry(ctx, x, y, lightDir = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CLASSROOM_CHAIR_SCALE, CLASSROOM_CHAIR_SCALE);

  // 1. Sleek antique cast-iron side stanchions curving gently toward floor feet
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    const lx = side * 34;
    ctx.fillStyle = '#3b2d26';
    ctx.beginPath();
    ctx.moveTo(lx - side * 2.5, -72);
    ctx.lineTo(lx + side * 3.5, -72);
    ctx.lineTo(lx + side * 5.2, -3);
    ctx.lineTo(lx - side * 1.5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floor flange foot
    ctx.fillStyle = '#2d221d';
    ctx.beginPath();
    ctx.roundRect(lx - 5.5 + side * 1.5, -4.5, 11, 4.8, 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted varnished walnut armrest cap
    const ag = ctx.createLinearGradient(lx - 6, -77, lx - 6, -69);
    ag.addColorStop(0, '#9e6236');
    ag.addColorStop(1, '#5c3216');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.roundRect(lx - 5.5, -77, 11, 7.5, 3.2);
    ctx.fill();
    ctx.stroke();
  }
  // Recessed cross-brace rod
  ctx.fillStyle = '#4e3e36';
  ctx.fillRect(-31, -21, 62, 3.2);

  // 2. Plush curved burgundy velvet folding seat cushion
  ctx.fillStyle = C.cushionDark;
  ctx.beginPath();
  ctx.roundRect(-31, -49, 62, 13.5, [3, 3, 7, 7]);
  ctx.fill();
  const cg = ctx.createLinearGradient(0, -53, 0, -40);
  cg.addColorStop(0, '#993036');
  cg.addColorStop(0.65, '#782227');
  cg.addColorStop(1, C.cushionDark);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.roundRect(-30, -52.5, 60, 11.5, [4, 4, 6, 6]);
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 3. Molded curved-walnut theater backrest — subtly wider at top shoulders like Storyboard #4!
  //    Light gradient shifts naturally toward left sconces (lightDir=-1) or right sconces (lightDir=+1)!
  const wg = ctx.createLinearGradient(lightDir === 1 ? 30 : lightDir === -1 ? -30 : -14, -108, lightDir === 1 ? -28 : lightDir === -1 ? 28 : 14, -48);
  wg.addColorStop(0, '#b37544');
  wg.addColorStop(0.45, '#824b26');
  wg.addColorStop(1, '#492511');

  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(-31, -52);
  ctx.quadraticCurveTo(-36, -80, -35.5, -100);
  ctx.quadraticCurveTo(-34.5, -111, -20, -112);
  ctx.quadraticCurveTo(0, -113.5, 20, -112);
  ctx.quadraticCurveTo(34.5, -111, 35.5, -100);
  ctx.quadraticCurveTo(36, -80, 31, -52);
  ctx.quadraticCurveTo(0, -46.5, -31, -52);
  ctx.closePath();
  ctx.fill();

  // Soft warm oil-painted center glow & sculpted wood depth shading
  const sheen = ctx.createRadialGradient(-4, -92, 6, 0, -82, 38);
  sheen.addColorStop(0, 'rgba(232, 174, 112, 0.20)');
  sheen.addColorStop(1, 'rgba(34, 14, 6, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fill();

  // Subtle inset carved border following the curved silhouette
  ctx.strokeStyle = 'rgba(42, 18, 8, 0.34)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-25, -59);
  ctx.quadraticCurveTo(-29, -81, -28.5, -97);
  ctx.quadraticCurveTo(-27.5, -104.5, -16, -105.2);
  ctx.quadraticCurveTo(0, -106.5, 16, -105.2);
  ctx.quadraticCurveTo(27.5, -104.5, 28.5, -97);
  ctx.quadraticCurveTo(29, -81, 25, -59);
  ctx.quadraticCurveTo(0, -55.5, -25, -59);
  ctx.closePath();
  ctx.stroke();

  // Soft dark-walnut oil contour
  ctx.strokeStyle = C.woodRim;
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  ctx.moveTo(-31, -52);
  ctx.quadraticCurveTo(-36, -80, -35.5, -100);
  ctx.quadraticCurveTo(-34.5, -111, -20, -112);
  ctx.quadraticCurveTo(0, -113.5, 20, -112);
  ctx.quadraticCurveTo(34.5, -111, 35.5, -100);
  ctx.quadraticCurveTo(36, -80, 31, -52);
  ctx.quadraticCurveTo(0, -46.5, -31, -52);
  ctx.closePath();
  ctx.stroke();

  // Delicate warm oil-varnish top crest highlight
  ctx.strokeStyle = 'rgba(255, 224, 168, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-23, -109.8);
  ctx.quadraticCurveTo(0, -111.8, 23, -109.8);
  ctx.stroke();

  ctx.restore();
}

function drawGlassColaBottle(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#572416';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(-5, -14);
  ctx.quadraticCurveTo(-5, -20, -2.5, -24);
  ctx.lineTo(-2.5, -30);
  ctx.lineTo(2.5, -30);
  ctx.lineTo(2.5, -24);
  ctx.quadraticCurveTo(5, -20, 5, -14);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c4352a';
  ctx.fillRect(-4.5, -15, 9, 6);
  ctx.fillStyle = '#e8d4ad';
  ctx.fillRect(-2.5, -32, 5, 2.5);
  ctx.fillStyle = 'rgba(255, 240, 205, 0.44)';
  ctx.fillRect(-3, -18, 1.4, 14);
  ctx.restore();
}

function drawPopcornBox(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#efe2c6';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-3, -24);
  ctx.lineTo(21, -24);
  ctx.lineTo(18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bd352c';
  ctx.fillRect(0, -23, 3.8, 22);
  ctx.fillRect(7.5, -23, 3.8, 22);
  ctx.fillRect(14.5, -23, 3.5, 22);
  ctx.fillStyle = '#fce8ab';
  ctx.strokeStyle = '#7a4e26';
  ctx.lineWidth = 0.85;
  for (const [px, py, pr] of [
    [2, -25, 4.9],
    [9, -28, 5.6],
    [15.5, -25, 4.7],
    [6, -24, 4.1],
    [12.5, -24, 4.1],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// PAINTERLY NORMAN ROCKWELL CLASSMATES (ORGANIC SLOPED SHOULDERS & 3/4 TURNS!)
// ============================================================================

function drawClassmate(ctx, x, y, index, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CLASSROOM_CHAIR_SCALE, CLASSROOM_CHAIR_SCALE);

  const react = s.projector.on ? easeOut(clamp(s.projector.time / 0.6)) : 0;
  const idleBob = Math.sin(s.t * 1.8 + index * 1.7) * 0.85;
  const perk = -react * (index % 2 === 0 ? 2.0 : 1.5);

  // Seated legs & vintage shoes tucked cleanly beneath chair cushion
  ctx.fillStyle = index === 1 ? '#d4ab87' : '#29323d';
  ctx.fillRect(-18, -46, 11.5, 41);
  ctx.fillRect(6.5, -46, 11.5, 41);
  ctx.fillStyle = '#2d1c15';
  ctx.beginPath();
  ctx.roundRect(-20, -6.5, 14.5, 6.8, 3);
  ctx.roundRect(5.5, -6.5, 14.5, 6.8, 3);
  ctx.fill();

  // Tuck seated torsos slightly deeper into the curved walnut backrests like Storyboard #4!
  ctx.translate(0, 6 + perk + idleBob);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';

  if (index === 0) {
    // 1. Varsity letterman teen (organic sloped raglan shoulders, leather sleeves, golden patch, 3/4 head!)
    // Unified organic coat-and-arm silhouette (NO stiff rectangular sleeve pegs!)
    const slG = ctx.createLinearGradient(-37, -134, 37, -72);
    slG.addColorStop(0, '#eee0c1');
    slG.addColorStop(0.5, '#e2cfa8');
    slG.addColorStop(1, '#c5b089');
    ctx.fillStyle = slG;
    ctx.beginPath();
    ctx.moveTo(-36, -68);
    ctx.bezierCurveTo(-39, -98, -36, -124, -22, -132);
    ctx.quadraticCurveTo(-12, -137, 0, -137);
    ctx.quadraticCurveTo(12, -137, 22, -132);
    ctx.bezierCurveTo(36, -124, 39, -98, 36, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rich leather-brown varsity body inset with smooth raglan shoulder seams
    const jg = ctx.createLinearGradient(-22, -136, 22, -68);
    jg.addColorStop(0, '#96542b');
    jg.addColorStop(0.6, '#753e1d');
    jg.addColorStop(1, '#552b14');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.moveTo(-25, -68);
    ctx.bezierCurveTo(-26, -96, -24, -120, -12, -136);
    ctx.lineTo(12, -136);
    ctx.bezierCurveTo(24, -120, 26, -96, 25, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle varsity yellow patch peeking on right shoulder sleeve (just like Storyboard #4 Frame 3!)
    ctx.fillStyle = '#d9b55c';
    ctx.beginPath();
    ctx.ellipse(29, -110, 4.2, 6.2, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(66, 36, 22, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Soft shoulder fold shading & knit striped varsity rib collar
    ctx.strokeStyle = 'rgba(54, 26, 12, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.lineTo(0, -82);
    ctx.stroke();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.2;
    ctx.fillStyle = '#eae0c8';
    ctx.beginPath();
    ctx.roundRect(-13, -139, 26, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b2b23';
    ctx.fillRect(-11.5, -136.5, 23, 2);

    // Sculpted 3/4 back-right head glancing gently toward the screen
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(-5.5, -147, 11.5, 9.5);
    // Integrated right cheek & ear peeking naturally beneath swept hair
    ctx.fillStyle = C.skin;
    ctx.beginPath();
    ctx.ellipse(7.5, -155.5, 9.5, 11.5, 0.08, -Math.PI * 0.45, Math.PI * 0.55);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-14.5, -154.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hg = ctx.createRadialGradient(-4, -163, 3, -1, -156, 22);
    hg.addColorStop(0, '#7c4e2d');
    hg.addColorStop(0.62, '#4e2c18');
    hg.addColorStop(1, '#30190d');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-15.5, -149);
    ctx.bezierCurveTo(-20, -162, -14, -176, 1, -176.5);
    ctx.bezierCurveTo(13, -177, 18.5, -169, 16, -162);
    ctx.quadraticCurveTo(11, -163, 9.5, -156);
    ctx.quadraticCurveTo(8, -147, -1, -145);
    ctx.quadraticCurveTo(-11, -144, -15.5, -149);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (index === 1) {
    // 2. 1950s diner waitress (graceful sloped uniform shoulders, collar trim, auburn chignon & diner cap!)
    const ug = ctx.createLinearGradient(-32, -133, 32, -68);
    ug.addColorStop(0, '#f5eedc');
    ug.addColorStop(0.6, '#e3d6bc');
    ug.addColorStop(1, '#c4b498');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.moveTo(-33, -68);
    ctx.bezierCurveTo(-35, -96, -32, -121, -20, -129);
    ctx.quadraticCurveTo(-10, -134, 0, -134);
    ctx.quadraticCurveTo(10, -134, 20, -129);
    ctx.bezierCurveTo(32, -121, 35, -96, 33, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft curved diner uniform yoke & burgundy piping
    ctx.strokeStyle = '#a43429';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-25, -122);
    ctx.quadraticCurveTo(0, -118, 25, -122);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(116, 86, 60, 0.28)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -120);
    ctx.lineTo(0, -84);
    ctx.stroke();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.25;

    // Slender neck, softly contoured auburn chignon & curved pleated waitress cap
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(-5, -142, 10, 10);
    const hg = ctx.createRadialGradient(-4, -156, 2, 0, -152, 20);
    hg.addColorStop(0, '#854e2e');
    hg.addColorStop(0.65, '#542d18');
    hg.addColorStop(1, '#381d0f');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, -153, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -143, 10.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gently curved pleated white waitress cap sitting naturally on the crown
    ctx.save();
    ctx.translate(0, -162);
    ctx.rotate(-0.04);
    const capG = ctx.createLinearGradient(0, -14, 0, 3);
    capG.addColorStop(0, '#fcf6ea');
    capG.addColorStop(1, '#d9ccb2');
    ctx.fillStyle = capG;
    ctx.beginPath();
    ctx.moveTo(-15.5, 2);
    ctx.quadraticCurveTo(-15, -7, -11.5, -13.5);
    ctx.quadraticCurveTo(0, -15.5, 11.5, -13.5);
    ctx.quadraticCurveTo(15, -7, 15.5, 2);
    ctx.quadraticCurveTo(0, 4.5, -15.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9e2f26';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, -2.5);
    ctx.quadraticCurveTo(0, -0.5, 14, -2.5);
    ctx.stroke();
    ctx.restore();
  } else if (index === 3) {
    // 3. Small-town old-timer (natural sloped tweed shoulders over oatmeal shirt sleeves, flat cap!)
    const slG = ctx.createLinearGradient(-37, -132, 37, -68);
    slG.addColorStop(0, '#e3d7be');
    slG.addColorStop(1, '#bfb194');
    ctx.fillStyle = slG;
    ctx.beginPath();
    ctx.moveTo(-36, -68);
    ctx.bezierCurveTo(-39, -96, -36, -122, -23, -130);
    ctx.quadraticCurveTo(-12, -135, 0, -135);
    ctx.quadraticCurveTo(12, -135, 23, -130);
    ctx.bezierCurveTo(36, -122, 39, -96, 36, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tailored olive-moss wool vest curving naturally over the shoulder blades
    const vg = ctx.createLinearGradient(-28, -134, 28, -68);
    vg.addColorStop(0, '#786e4a');
    vg.addColorStop(0.6, '#5c5437');
    vg.addColorStop(1, '#443e28');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(-27, -68);
    ctx.bezierCurveTo(-29, -96, -26, -122, -15, -134);
    ctx.lineTo(15, -134);
    ctx.bezierCurveTo(26, -122, 29, -96, 27, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shirt collar band
    ctx.fillStyle = '#e8dec9';
    ctx.beginPath();
    ctx.roundRect(-11, -137, 22, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Ears, silver hair & softly draped tweed flat cap
    ctx.fillStyle = C.skinShade;
    ctx.beginPath();
    ctx.arc(-16.5, -151, 3.2, 0, Math.PI * 2);
    ctx.arc(16.5, -151, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const sg = ctx.createRadialGradient(-3, -156, 2, 0, -152, 19);
    sg.addColorStop(0, '#ded8cf');
    sg.addColorStop(1, '#a39b91');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, -151.5, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const fg = ctx.createLinearGradient(0, -173, 0, -158);
    fg.addColorStop(0, '#898376');
    fg.addColorStop(1, '#545047');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-21, -159);
    ctx.bezierCurveTo(-23, -170, -11, -174, 0, -174);
    ctx.bezierCurveTo(11, -174, 23, -170, 21, -159);
    ctx.quadraticCurveTo(0, -156, -21, -159);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42, 36, 30, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-19, -161);
    ctx.quadraticCurveTo(0, -158.5, 19, -161);
    ctx.stroke();
  } else if (index === 4) {
    // 4. Bookish townsman (organic sloped ochre cardigan, crisp collar, 3/4 head with glasses temple!)
    const cg = ctx.createLinearGradient(-34, -133, 34, -68);
    cg.addColorStop(0, '#b08442');
    cg.addColorStop(0.55, '#8c642c');
    cg.addColorStop(1, '#68471d');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-34, -68);
    ctx.bezierCurveTo(-36, -96, -34, -121, -21, -129.5);
    ctx.quadraticCurveTo(-11, -134, 0, -134);
    ctx.quadraticCurveTo(11, -134, 21, -129.5);
    ctx.bezierCurveTo(34, -121, 36, -96, 34, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle sweater knit shoulder seam & crisp shirt collar
    ctx.strokeStyle = 'rgba(58, 34, 14, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-22, -126);
    ctx.quadraticCurveTo(-24, -104, -23, -84);
    ctx.moveTo(22, -126);
    ctx.quadraticCurveTo(24, -104, 23, -84);
    ctx.stroke();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.25;
    ctx.fillStyle = '#efe5cf';
    ctx.beginPath();
    ctx.roundRect(-10.5, -137, 21, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Integrated 3/4 back-left head mirroring Seat 1
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(-5.5, -145, 11, 9.5);
    ctx.fillStyle = C.skin;
    ctx.beginPath();
    ctx.ellipse(-7, -153.5, 9, 11, -0.08, Math.PI * 0.45, Math.PI * 1.45);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14.5, -153, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hg = ctx.createRadialGradient(4, -160, 2, 1, -154, 20);
    hg.addColorStop(0, '#54392a');
    hg.addColorStop(1, '#261812');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(15.5, -148);
    ctx.bezierCurveTo(19, -161, 14, -173, -1, -173.5);
    ctx.bezierCurveTo(-12, -174, -17, -167, -15, -160);
    ctx.quadraticCurveTo(-10, -160, -9, -153);
    ctx.quadraticCurveTo(-7, -145, 2, -144);
    ctx.quadraticCurveTo(11, -143, 15.5, -148);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate tortoiseshell glasses temple arm
    ctx.strokeStyle = '#1b1410';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-17.5, -154);
    ctx.lineTo(-9, -154.5);
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// FRAME-3 DIAGONAL UPPER-RIGHT BOOTH BEAM & 16:9 OMARCHY REVEAL (10.5s - 15s)
// ============================================================================

export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen; // EXACT 16:9: { x: 400, y: 70, w: 480, h: 270 }

  if (!s.projector.on) {
    // Subtle recessed shadow border inside the exact 16:9 screen opening
    ctx.strokeStyle = 'rgba(32, 16, 8, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(sc.x + 1.5, sc.y + 1.5, sc.w - 3, sc.h - 3);
    return;
  }

  const tt = s.projector.time;
  const dim = 1 - s.handoff;
  const lampWarm = easeOut(clamp(tt / 0.24));
  const lampHum = 0.97 + 0.03 * Math.sin(s.t * 48);

  // 1. High-fidelity painted Technicolor 16:9 title card clipped strictly to fixed screen rect!
  ctx.save();
  ctx.beginPath();
  ctx.rect(sc.x, sc.y, sc.w, sc.h);
  ctx.clip();

  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;

  ctx.fillStyle = '#d4c6aa';
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);

  // Neat vintage cinema iris-open aperture (0.0s .. 0.34s) expanding smoothly from center
  const irisP = easeOut(clamp(tt / 0.34));
  ctx.save();
  if (irisP < 0.999) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, sc.w * 0.72 * irisP, sc.h * 0.82 * irisP, 0, 0, Math.PI * 2);
    ctx.clip();
  }

  if (screenCardBaked) {
    ctx.drawImage(screenCardBaked, sc.x, sc.y, sc.w, sc.h);
  } else {
    ctx.fillStyle = '#5c181b';
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  }

  const pulse1 = 0.45 + 0.55 * Math.sin(s.t * 4.2 + 0.5);
  const pulse2 = 0.45 + 0.55 * Math.sin(s.t * 4.2 + 2.4);
  drawSparkle4(ctx, sc.x + 74, sc.y + 62, 11 * pulse1 * irisP, 'rgba(255, 246, 204, 0.75)');
  drawSparkle4(ctx, sc.x + sc.w - 75, sc.y + sc.h - 68, 12 * pulse2 * irisP, 'rgba(255, 246, 204, 0.75)');

  // Pure "OMARCHY" wordmark ONLY — crisp, centered, warm cream-to-gold Technicolor finish!
  const logoIn = easeOut(clamp((tt - 0.1) / 0.4));
  const logoW = sc.w * lerp(0.66, 0.78, easeInOut(clamp(tt / 1.6)));
  if (logoIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.78 * logoIn;
    drawOmarchyLogo(ctx, cx + 4, cy + 5, logoW, '#220709');
    ctx.restore();

    const logoGrad = ctx.createLinearGradient(cx, cy - 48, cx, cy + 48);
    logoGrad.addColorStop(0, '#fffaf0');
    logoGrad.addColorStop(0.52, '#ffe29c');
    logoGrad.addColorStop(1, '#e39e3e');
    ctx.save();
    ctx.globalAlpha = logoIn * lampHum;
    drawOmarchyLogo(ctx, cx, cy, logoW, logoGrad);
    ctx.restore();

    const sheenP = progress(tt, 0.34, 1.04);
    if (sheenP > 0 && sheenP < 1) {
      const sx = lerp(sc.x - 100, sc.x + sc.w + 100, easeInOut(sheenP));
      const sg = ctx.createLinearGradient(sx - 68, cy - 84, sx + 68, cy + 84);
      sg.addColorStop(0, 'rgba(255, 250, 224, 0)');
      sg.addColorStop(0.5, 'rgba(255, 250, 224, 0.28)');
      sg.addColorStop(1, 'rgba(255, 250, 224, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    }
  }

  if (tt < 0.32) {
    const rimA = (1 - tt / 0.32) * 0.45;
    ctx.strokeStyle = `rgba(255, 240, 190, ${rimA})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, sc.w * 0.72 * irisP, sc.h * 0.82 * irisP, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore(); // end iris clip

  // Subtle deterministic 35mm film scratch flicker
  const fStep = Math.floor(s.t * 16);
  const rScratch = rng(9000 + fStep);
  if (rScratch() < 0.42 && dim > 0.1) {
    const sx = sc.x + 40 + rScratch() * (sc.w - 80);
    ctx.strokeStyle = `rgba(255, 245, 220, ${0.13 * dim})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sc.y);
    ctx.lineTo(sx + (rScratch() - 0.5) * 3, sc.y + sc.h);
    ctx.stroke();
  }

  ctx.restore();

  // 2. DREAMY FRAME-3 DIAGONAL UPPER-RIGHT BOOTH BEAM + FLOATING GOLDEN DUST MOTES!
  //    Streams diagonally from off-screen upper-right ceiling booth onto the 16:9 screen
  //    with silky oil-glazed soft falloff (strictly above y=338 — zero hard edges, never touching hats!)
  if (dim > 0.01 && boothBeamSprite) {
    ctx.save();
    ctx.globalAlpha = lampWarm * lampHum * dim;
    ctx.drawImage(boothBeamSprite, 0, 0, 1280, 720);

    // Floating sunlit golden dust motes drifting lazily down-left inside the diagonal shaft
    for (const m of beamDustSeeds) {
      const tPos = (m.v + s.t * m.speed) % 1;
      const my = lerp(10, 305, tPos);
      const centerAtY = lerp(875, 675, tPos);
      const halfSpan = lerp(58, 150, tPos);
      const mx = centerAtY + (m.u - 0.5) * 2 * halfSpan + Math.sin(s.t * 1.3 + m.wobble) * 7;
      const fadeEnd = Math.sin(tPos * Math.PI);
      ctx.fillStyle = `rgba(255, 246, 206, ${0.65 * m.bright * fadeEnd * lampWarm * dim})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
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
// THE CHARACTER: PAINTERLY NORMAN ROCKWELL PAPER-ROUTE KID & TURQUOISE CRUISER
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
  const laneY = 24;
  const stopX = d.x - 44; // 816
  const wallParkX = d.x - 56; // 804
  const wallParkY = gy + 2; // 602

  if (c.pose === 'open' || c.pose === 'enter') {
    ctx.save();
    ctx.translate(wallParkX, wallParkY);
    drawWallLeanedBikeShadow(ctx);
    drawCruiserBike(ctx, 0.25, 0, { lightOn: false, wallLean: 1 });
    ctx.restore();
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.pose === 'run') {
    const wheelR = 25;
    const brakeP = progress(c.p, 0.84, 1.0);
    const leanBack = brakeP * 0.14;
    const parkRoll = easeInOut(progress(c.p, 0.78, 1.0));
    const bikeOffsetX = lerp(0, stopX - s.layout.doorX, parkRoll);
    const bikeTravel = c.distance + bikeOffsetX;
    const wheelAngle = bikeTravel / wheelR;
    const crankAngle = bikeTravel / 30;

    ctx.save();
    ctx.translate(bikeOffsetX, laneY);

    ctx.fillStyle = 'rgba(42, 22, 16, 0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 54, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (brakeP > 0.05) {
      drawBrakeDust(ctx, -42, -4, brakeP);
    } else if (c.speed > 40) {
      drawRollingRoadDust(ctx, -46, -2, s.t, clamp(c.speed / 210, 0.25, 1));
    }

    ctx.save();
    ctx.rotate(-leanBack * 0.35);
    drawKidOnBikeFarSide(ctx, crankAngle, brakeP);
    drawCruiserBike(ctx, wheelAngle, crankAngle, { lightOn: true, wallLean: 0 });
    drawKidOnBikeNearSide(ctx, crankAngle, c.speed, brakeP, s.t);
    ctx.restore();
    ctx.restore();
  } else if (c.pose === 'stop') {
    const p = c.p;
    const pushP = easeInOut(progress(p, 0.06, 0.52));
    const leanP = easeOut(progress(p, 0.42, 0.68));
    const lightOn = p < 0.36;

    const curBikeX = lerp(stopX - c.x, wallParkX - c.x, pushP);
    const curBikeY = lerp(laneY, wallParkY - gy, pushP);
    const wheelRoll = 0.25 + (1 - pushP) * 0.55;

    ctx.save();
    ctx.translate(curBikeX, curBikeY);
    if (leanP > 0.3) {
      drawWallLeanedBikeShadow(ctx);
    } else {
      ctx.fillStyle = 'rgba(42, 22, 16, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 52, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCruiserBike(ctx, wheelRoll, 0, { lightOn, wallLean: leanP });
    ctx.restore();

    const walkToDoorP = easeInOut(progress(p, 0.5, 1.0));
    const kidX = p < 0.5 ? curBikeX + 18 : lerp(wallParkX - c.x + 18, 0, walkToDoorP);
    const kidY = p < 0.5 ? curBikeY + 6 : lerp(wallParkY - gy + 6, 0, walkToDoorP);
    const kidDist = p < 0.5 ? pushP * 32 : 32 + walkToDoorP * 86;
    const kidSpeed = (p > 0.06 && p < 0.48) || (p > 0.52 && p < 0.96) ? 145 : 0;

    ctx.save();
    ctx.translate(kidX, kidY);
    drawKidStandingOrWalking(ctx, 130, {
      distance: kidDist,
      speed: kidSpeed,
      armReach: p < 0.48 ? 0.35 : progress(p, 0.78, 1.0) * 0.3,
      bounce: (1 - pushP) * Math.sin(Math.PI * clamp(p / 0.16)) * 6,
      t: s.t,
    });
    ctx.restore();
  } else if (c.pose === 'open') {
    const push = Math.sin(Math.PI * clamp(c.p * 1.15));
    drawKidStandingOrWalking(ctx, 130, {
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
    });
  }

  ctx.restore();
}

function drawClassroomCharacter(ctx, s, c) {
  // Once seated (t >= 10.5s), rendered inside drawClassroom() right alongside all 4 neighbors
  // under the exact same dimming pass!
  if (c.pose === 'seated') return;

  const k = getClassroomKidState(s);
  const doorOpen = s.classroomDoor.open;

  if (k.mode === 'enterDoor') {
    // Actively step THROUGH the foreground open doorway (clipped cleanly by near jamb x=48)
    ctx.save();
    ctx.beginPath();
    ctx.rect(DOOR_QUAD.tl.x, 0, 1280 - DOOR_QUAD.tl.x, 720);
    ctx.clip();

    drawKidPhysicalShadow(ctx, k.x, k.y, k.h, doorOpen);
    ctx.translate(k.x, k.y);
    drawKidStandingOrWalking(ctx, k.h, {
      distance: k.dist,
      speed: k.speed,
      armReach: 0,
      bounce: 0,
      t: s.t,
      skipShadow: true,
    });
    ctx.restore();
    return;
  }

  if (k.mode === 'sideWalk' || k.mode === 'turnIntoRow' || k.mode === 'slideToSeat') {
    drawKidPhysicalShadow(ctx, k.x, k.y, k.h, doorOpen);
  }

  ctx.save();
  ctx.translate(k.x, k.y);

  if (k.mode === 'sideWalk') {
    // Walking right along the rear aisle BEHIND Chairs 1 & 2 (camera-side of the row!)
    drawKidStandingOrWalking(ctx, k.h, {
      distance: k.dist,
      speed: k.speed,
      armReach: 0,
      bounce: 0,
      t: s.t,
      skipShadow: true,
    });
  } else if (k.mode === 'turnIntoRow') {
    // VISIBLY turning away & stepping DEEPER INTO THE ROOM through the open gap between Chair 2 & Chair 3!
    ctx.rotate(lerp(0.06, 0.02, k.turnP));
    drawKidBackView(ctx, k.h, {
      walkPhase: k.phase,
      seated: 0,
      satchelOnShoulder: true,
      turnHint: lerp(0.55, 0.18, k.turnP),
    });
  } else if (k.mode === 'slideToSeat') {
    // Now genuinely on the SCREEN SIDE of Seat 3 (behind Chair 3's backrest), stepping into place!
    drawKidBackView(ctx, k.h, {
      walkPhase: k.phase,
      seated: 0,
      satchelOnShoulder: true,
      turnHint: lerp(0.18, 0.0, k.slideP),
    });
  } else if (k.mode === 'sit') {
    // Already standing squarely in front of Seat 3 — sets satchel down beside Seat 3 and smoothly sits!
    drawSatchelOnFloor(ctx, 62, -lerp(24, 0, clamp(k.rawP * 1.6)));
    drawKidBackView(ctx, k.h, {
      walkPhase: 0,
      seated: k.sitP,
      satchelOnShoulder: false,
      turnHint: 0,
    });
  }

  ctx.restore();
}

function drawWallLeanedBikeShadow(ctx) {
  ctx.save();
  // Soft directional sunset shadow cast upward-right onto the red brick storefront behind the leaned bike
  ctx.fillStyle = 'rgba(30, 12, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-34, -27, 24, 24, -0.08, 0, Math.PI * 2);
  ctx.ellipse(34, -27, 24, 24, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(32, 14, 10, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-2, -40, 44, 22, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(26, 12, 8, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 52, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCruiserBike(ctx, wheelAngle, crankAngle, { lightOn = true, wallLean = 0 } = {}) {
  const wheelR = 25;
  const rearX = -34;
  const frontX = 36;
  const axleY = -wheelR;

  ctx.save();
  if (wallLean > 0.001) {
    ctx.transform(1, 0, -0.06 * wallLean, 1 - 0.08 * wallLean, 0, -2 * wallLean);
  }

  for (const wx of [rearX, frontX]) {
    ctx.save();
    ctx.translate(wx, axleY);
    ctx.strokeStyle = C.tire;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = C.whitewall;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = C.chrome;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(wheelAngle);
    ctx.strokeStyle = 'rgba(232, 237, 240, 0.78)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (wheelR - 9), Math.sin(a) * (wheelR - 9));
      ctx.stroke();
    }
    ctx.fillStyle = C.chrome;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6.4;
  ctx.beginPath();
  ctx.arc(rearX, axleY, wheelR + 2, Math.PI * 1.05, Math.PI * 1.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(frontX, axleY, wheelR + 2, Math.PI * 1.15, Math.PI * 1.92);
  ctx.stroke();

  ctx.strokeStyle = C.bikeDark;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(rearX, axleY, wheelR + 2, Math.PI * 1.05, Math.PI * 1.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(frontX, axleY, wheelR + 2, Math.PI * 1.15, Math.PI * 1.92);
  ctx.stroke();

  ctx.strokeStyle = C.bikeHighlight;
  ctx.lineWidth = 1.6;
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

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokeFrame = (col, lw) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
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
  };
  strokeFrame(C.ink, 6.4);
  strokeFrame(C.bikeFrame, 4.4);

  ctx.fillStyle = C.creamTrim;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, -55);
  ctx.quadraticCurveTo(5, -61, 20, -56);
  ctx.lineTo(14, -46);
  ctx.lineTo(-10, -47);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.bikeDark;
  ctx.beginPath();
  ctx.roundRect(rearX + 2, bbY - 6, 32, 11, 5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(headX, headY);
  ctx.lineTo(headX - 2, headY - 14);
  ctx.quadraticCurveTo(headX - 8, headY - 18, headX - 18, headY - 12);
  ctx.stroke();
  ctx.strokeStyle = C.chrome;
  ctx.lineWidth = 3.4;
  ctx.stroke();

  ctx.fillStyle = C.chrome;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(frontX + 6, -54, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lightOn ? '#fff5bd' : '#9aa8b0';
  ctx.beginPath();
  ctx.arc(frontX + 13, -54, 3.5, 0, Math.PI * 2);
  ctx.fill();

  if (lightOn) {
    const hGlow = ctx.createRadialGradient(frontX + 16, -54, 2, frontX + 38, -50, 42);
    hGlow.addColorStop(0, 'rgba(255, 240, 175, 0.44)');
    hGlow.addColorStop(1, 'rgba(255, 240, 175, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.moveTo(frontX + 13, -56);
    ctx.lineTo(frontX + 76, -70);
    ctx.lineTo(frontX + 76, -34);
    ctx.lineTo(frontX + 13, -52);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#633720';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(seatPostX - 3, seatPostY - 5, 13, 5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.chrome;
  ctx.beginPath();
  ctx.arc(bbX, bbY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = C.chromeShade;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(bbX + Math.cos(crankAngle) * 12, bbY + Math.sin(crankAngle) * 12);
  ctx.stroke();
  ctx.restore();
}

function drawKidOnBikeFarSide(ctx, crankAngle, brakeP) {
  const hipX = -16;
  const hipY = -66;
  const bbX = -4;
  const bbY = -24;
  const crankR = 11;

  const farPedX = bbX + Math.cos(crankAngle + Math.PI) * crankR;
  const farPedY = bbY + Math.sin(crankAngle + Math.PI) * crankR;
  ctx.strokeStyle = '#6b777d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(farPedX, farPedY);
  ctx.stroke();

  const farKnee = joint(hipX, hipY, farPedX, farPedY, 24, 24, 1);
  drawBikeLeg(ctx, hipX, hipY, farKnee.x, farKnee.y, farPedX, farPedY, C.jeansDark);

  const torsoLean = lerp(0.26, -0.05, brakeP);
  const shX = hipX + Math.sin(torsoLean) * 34;
  const shY = hipY - Math.cos(torsoLean) * 34;
  const farGripX = 12;
  const farGripY = -75;
  const farElb = joint(shX + 2, shY + 4, farGripX, farGripY, 17, 17, -1);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shX + 2, shY + 4);
  ctx.lineTo(farElb.x, farElb.y);
  ctx.stroke();
  ctx.strokeStyle = C.jacketShade;
  ctx.lineWidth = 6.8;
  ctx.stroke();

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(farElb.x, farElb.y);
  ctx.lineTo(farGripX, farGripY);
  ctx.stroke();
  ctx.strokeStyle = C.skinShade;
  ctx.lineWidth = 5.4;
  ctx.stroke();
}

function drawKidOnBikeNearSide(ctx, crankAngle, speed, brakeP, t) {
  const hipX = -16;
  const hipY = -66;
  const bbX = -4;
  const bbY = -24;
  const crankR = 11;

  const torsoLean = lerp(0.26, -0.05, brakeP);
  const shX = hipX + Math.sin(torsoLean) * 34;
  const shY = hipY - Math.cos(torsoLean) * 34;

  const wind = clamp(speed / 220, 0.15, 1);
  const wave1 = Math.sin(t * 14) * 5 * wind;
  const wave2 = Math.cos(t * 12) * 7 * wind;
  ctx.fillStyle = '#99462d';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(shX - 2, shY + 2);
  ctx.quadraticCurveTo(shX - 20 * wind, shY + 2 + wave1, shX - 36 * wind, shY + 6 + wave2);
  ctx.lineTo(shX - 32 * wind, shY + 13 + wave2);
  ctx.quadraticCurveTo(shX - 18 * wind, shY + 9 + wave1, shX - 4, shY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(torsoLean);
  const jg = ctx.createLinearGradient(-11, -38, 11, 2);
  jg.addColorStop(0, C.jacketLit);
  jg.addColorStop(0.65, C.jacket);
  jg.addColorStop(1, C.jacketShade);
  ctx.fillStyle = jg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(-11, -38, 22, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.shirt;
  ctx.fillRect(4, -36, 6, 34);
  // Subtle golden-hour sunset rim along back/left edge of jacket (matching left-horizon sunset!)
  ctx.strokeStyle = 'rgba(255, 220, 152, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(-10, -4);
  ctx.stroke();
  ctx.restore();

  drawNewspaperSatchel(ctx, hipX - 11, hipY - 12, -0.22 + Math.sin(t * 8) * 0.04 * wind);

  const nearPedX = bbX + Math.cos(crankAngle) * crankR;
  const nearPedY = bbY + Math.sin(crankAngle) * crankR;
  const nearKnee = joint(hipX, hipY, nearPedX, nearPedY, 24, 24, 1);
  drawBikeLeg(ctx, hipX, hipY, nearKnee.x, nearKnee.y, nearPedX, nearPedY, C.jeans);

  const gripX = 8;
  const gripY = -74;
  const elbow = joint(shX, shY + 4, gripX, gripY, 17, 17, -1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 9.2;
  ctx.beginPath();
  ctx.moveTo(shX, shY + 4);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.stroke();
  ctx.strokeStyle = C.jacket;
  ctx.lineWidth = 7.2;
  ctx.stroke();

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7.8;
  ctx.beginPath();
  ctx.moveTo(elbow.x, elbow.y);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 5.8;
  ctx.stroke();

  drawKidHeadProfile(ctx, shX + 3, shY - 15, 1.0);
}

function drawBikeLeg(ctx, hx, hy, kx, ky, px, py, jeansCol) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 11.2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.strokeStyle = jeansCol;
  ctx.lineWidth = 8.8;
  ctx.stroke();
  ctx.fillStyle = C.sneaker;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(px - 5, py - 4, 15, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(px - 4, py + 1, 13, 2);
}

function drawKidStandingOrWalking(ctx, h, opts) {
  const sc = h / 140;
  ctx.save();
  ctx.scale(sc, sc);

  const isWalking = opts.speed > 5;
  const localDist = opts.distance / sc;
  const [near, far] = isWalking
    ? gait(localDist, 94, { lift: 0.052, duty: 0.58 })
    : [
        { x: 6, y: 0 },
        { x: -6, y: 0 },
      ];

  const strideBob = isWalking ? Math.abs(Math.sin((localDist / 47) * Math.PI)) * 3.0 : 0;
  const hipY = -67 - strideBob - (opts.bounce || 0);
  const lean = (opts.lean || 0) + (isWalking ? 0.065 : 0);

  if (!opts.skipShadow) {
    ctx.fillStyle = 'rgba(28, 12, 6, 0.34)';
    ctx.beginPath();
    ctx.ellipse(4, 2, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const farKnee = joint(0, hipY, far.x, far.y - 5, 32.5, 32.5, 1);
  drawWalkLeg(ctx, 0, hipY, farKnee.x, farKnee.y, far.x, far.y, C.jeansDark);

  const shX = Math.sin(lean) * 40;
  const shY = hipY - Math.cos(lean) * 40;

  const swing = isWalking ? Math.sin((localDist / 47) * Math.PI) * 13 : 0;
  const farHandX = shX + (opts.armReach ? 30 * opts.armReach : -swing);
  const farHandY = shY + (opts.armReach ? 4 : 30);
  drawWalkArm(ctx, shX, shY + 5, farHandX, farHandY, C.jacketShade);

  const tailWave = Math.sin(opts.t * 9) * (isWalking ? 4 : 1.2);
  ctx.fillStyle = '#99462d';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(shX - 4, shY + 2);
  ctx.quadraticCurveTo(shX - 18, shY + 10 + tailWave, shX - 24, shY + 18 + tailWave);
  ctx.lineTo(shX - 17, shY + 21 + tailWave);
  ctx.lineTo(shX - 5, shY + 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean);
  const jg = ctx.createLinearGradient(-13, -44, 13, 2);
  jg.addColorStop(0, C.jacketLit);
  jg.addColorStop(0.6, C.jacket);
  jg.addColorStop(1, C.jacketShade);
  ctx.fillStyle = jg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(-13, -44, 26, 46, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.shirt;
  ctx.fillRect(5, -42, 7, 40);
  // Subtle jacket lapel & fold shading
  ctx.strokeStyle = 'rgba(110, 78, 48, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, -36);
  ctx.lineTo(-7, -8);
  ctx.stroke();
  ctx.strokeStyle = C.satchelStrap;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(8, -42);
  ctx.lineTo(-10, -4);
  ctx.stroke();
  ctx.restore();

  drawNewspaperSatchel(ctx, -15, hipY - 6 + strideBob * 0.4, -0.15);

  const nearKnee = joint(0, hipY, near.x, near.y - 5, 32.5, 32.5, 1);
  drawWalkLeg(ctx, 0, hipY, nearKnee.x, nearKnee.y, near.x, near.y, C.jeans);

  const nearHandX = shX + (opts.armReach ? 34 * opts.armReach : swing);
  const nearHandY = shY + (opts.armReach ? 2 : 30);
  drawWalkArm(ctx, shX, shY + 5, nearHandX, nearHandY, C.jacket);

  drawKidHeadProfile(ctx, shX + 2, shY - 17, 1.05);
  ctx.restore();
}

function drawWalkLeg(ctx, hx, hy, kx, ky, fx, fy, jeansCol) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 12.6;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(fx, fy - 6);
  ctx.stroke();
  ctx.strokeStyle = jeansCol;
  ctx.lineWidth = 10.4;
  ctx.stroke();
  // Subtle rolled denim cuff
  ctx.fillStyle = '#d9cfb8';
  ctx.fillRect(fx - 5, fy - 10, 10, 3.8);
  ctx.fillStyle = C.sneaker;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(fx - 6, fy - 7, 19, 7, [3, 5, 2, 2]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(fx - 6, fy - 2, 19, 2.3);
}

function drawWalkArm(ctx, sx, sy, hx, hy, sleeveCol) {
  const elb = joint(sx, sy, hx, hy, 18, 17, -1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 9.8;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(elb.x, elb.y);
  ctx.stroke();
  ctx.strokeStyle = sleeveCol;
  ctx.lineWidth = 7.8;
  ctx.stroke();

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8.2;
  ctx.beginPath();
  ctx.moveTo(elb.x, elb.y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 6.2;
  ctx.stroke();
}

function drawKidHeadProfile(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = C.skinShade;
  ctx.fillRect(-5, 9, 9, 10);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-4, 10);
  ctx.lineTo(-4, 17);
  ctx.moveTo(4, 10);
  ctx.lineTo(4, 16);
  ctx.stroke();

  // Warm painterly Norman Rockwell profile
  const fg = ctx.createRadialGradient(4, -3, 2, -2, 0, 17);
  fg.addColorStop(0, C.skinLit);
  fg.addColorStop(0.7, C.skin);
  fg.addColorStop(1, C.skinShade);
  ctx.fillStyle = fg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.quadraticCurveTo(-13, 10, -2, 13.5);
  ctx.quadraticCurveTo(6, 14.5, 11.5, 9.5);
  ctx.quadraticCurveTo(13.5, 6, 13, 2.5);
  ctx.lineTo(16.2, 0.5);
  ctx.quadraticCurveTo(14.5, -2.5, 13, -5.5);
  ctx.quadraticCurveTo(12, -12, 0, -13);
  ctx.quadraticCurveTo(-12, -12, -12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(218, 102, 78, 0.30)';
  ctx.beginPath();
  ctx.ellipse(6.5, 3, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = C.skin;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.arc(-5, 1.5, 3.6, Math.PI * 0.4, Math.PI * 1.65);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#24140d';
  ctx.beginPath();
  ctx.ellipse(8.2, -2.6, 1.7, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.arc(8.8, -3.4, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5.6, -6.5);
  ctx.quadraticCurveTo(8.5, -7.8, 11.2, -6.2);
  ctx.stroke();

  ctx.strokeStyle = '#733522';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(6.2, 6.2);
  ctx.quadraticCurveTo(9.8, 7.6, 12.2, 5.2);
  ctx.stroke();

  const hg = ctx.createLinearGradient(-12, -10, 12, 4);
  hg.addColorStop(0, C.hairLit);
  hg.addColorStop(1, '#381d10');
  ctx.fillStyle = hg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-13, -4);
  ctx.quadraticCurveTo(-15, 5, -9, 9);
  ctx.quadraticCurveTo(-5, 5, -5.5, -1);
  ctx.quadraticCurveTo(-3, -6, 3, -7);
  ctx.quadraticCurveTo(10, -10, 14.8, -6.5);
  ctx.quadraticCurveTo(11, -13, 0, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const cg = ctx.createLinearGradient(-14, -18, 14, -4);
  cg.addColorStop(0, C.capLit);
  cg.addColorStop(0.55, C.capRed);
  cg.addColorStop(1, C.capDark);
  ctx.fillStyle = cg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, -5, 14.5, Math.PI * 0.96, Math.PI * 2.04);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(72, 16, 12, 0.32)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.quadraticCurveTo(4, -12, 3, -5);
  ctx.stroke();
  ctx.fillStyle = C.capDark;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12.5, -6);
  ctx.quadraticCurveTo(-24, -6.5, -26.5, -2);
  ctx.quadraticCurveTo(-20.5, 0.5, -11.5, -1.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e0be';
  ctx.beginPath();
  ctx.arc(0, -19.2, 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawKidBackView(ctx, h, opts) {
  // Smooth continuous perspective scale (matches CLASSROOM_CHAIR_SCALE = 1.22 cleanly at h = 225!)
  const sc = h > 165 ? (h / CLASSROOM_CHAR_H_AT_ROW) * CLASSROOM_CHAIR_SCALE : h / 160;
  ctx.save();
  ctx.scale(sc, sc);

  const sit = opts.seated || 0;
  const turn = opts.turnHint || 0; // 0 = pure back view, >0 = gentle 3/4 back-right view while rounding into the row!
  const walkSway = opts.walkPhase ? Math.sin(opts.walkPhase * Math.PI * 2) : 0;
  const walkBob = opts.walkPhase ? Math.abs(Math.sin(opts.walkPhase * Math.PI * 2)) * 2.8 * (1 - sit) : 0;
  // Match seated classmates' cozy depth inside the walnut chair backrest!
  const hipY = lerp(-76, -61, sit) - walkBob;
  const torsoTop = hipY - lerp(62, 62, sit);

  // Natural alternating back-view walking stride when stepping into door / rounding into row
  const leftLift = Math.max(0, walkSway) * 8 * (1 - sit);
  const rightLift = Math.max(0, -walkSway) * 8 * (1 - sit);
  const legSpread = lerp(15, 18, sit);
  const legTop = lerp(hipY, -46, sit);

  ctx.fillStyle = leftLift > 1 ? C.jeansDark : sit > 0.5 ? C.jeansDark : C.jeans;
  ctx.fillRect(-legSpread, legTop, 11.5, -legTop - 4 - leftLift);
  ctx.fillStyle = rightLift > 1 ? C.jeansDark : sit > 0.5 ? C.jeansDark : C.jeans;
  ctx.fillRect(legSpread - 11.5, legTop, 11.5, -legTop - 4 - rightLift);

  ctx.fillStyle = C.sneaker;
  ctx.beginPath();
  ctx.roundRect(-legSpread - 1, -6.5 - leftLift, 14, 6.5, 2.5);
  ctx.roundRect(legSpread - 13, -6.5 - rightLift, 14, 6.5, 2.5);
  ctx.fill();

  ctx.save();
  ctx.rotate(walkSway * 0.025 * (1 - sit));
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';

  // Unified organic sloped tan chore-jacket silhouette (matching all 4 neighbors — NO pill arms!)
  const jg = ctx.createLinearGradient(-34, torsoTop, 34, torsoTop + 66);
  jg.addColorStop(0, C.jacketLit);
  jg.addColorStop(0.55, C.jacket);
  jg.addColorStop(1, C.jacketShade);
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(-34, torsoTop + 62);
  ctx.bezierCurveTo(-36, torsoTop + 34, -34, torsoTop + 10, -21, torsoTop + 2);
  ctx.quadraticCurveTo(-11, torsoTop - 2, 0, torsoTop - 2);
  ctx.quadraticCurveTo(11, torsoTop - 2, 21, torsoTop + 2);
  ctx.bezierCurveTo(34, torsoTop + 10, 36, torsoTop + 34, 34, torsoTop + 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Natural tailored sleeve creases, curved back yoke & soft collar fold
  ctx.strokeStyle = 'rgba(116, 82, 52, 0.36)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-23, torsoTop + 13);
  ctx.quadraticCurveTo(0, torsoTop + 19, 23, torsoTop + 13);
  ctx.moveTo(turn * 5, torsoTop + 16);
  ctx.lineTo(turn * 5, torsoTop + 58);
  ctx.moveTo(-22, torsoTop + 12);
  ctx.quadraticCurveTo(-24, torsoTop + 34, -23, torsoTop + 56);
  ctx.moveTo(22, torsoTop + 12);
  ctx.quadraticCurveTo(24, torsoTop + 34, 23, torsoTop + 56);
  ctx.stroke();

  // Turned jacket collar & leather satchel strap across back when carrying satchel
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.fillStyle = '#d9c096';
  ctx.beginPath();
  ctx.roundRect(-12, torsoTop - 5, 24, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  if (opts.satchelOnShoulder) {
    ctx.strokeStyle = C.satchelStrap;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-14, torsoTop + 1);
    ctx.lineTo(22, torsoTop + 52);
    ctx.stroke();
    drawNewspaperSatchel(ctx, 24 - turn * 8, hipY - 8, 0.14 - turn * 0.12);
  }

  // Head & turned-back red baseball cap seen from behind (with subtle 3/4 cheek/brim turn when stepping into row!)
  const headY = torsoTop - 21;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.25;
  ctx.fillStyle = C.skinShade;
  ctx.fillRect(-5, torsoTop - 10, 10, 9.5);
  if (turn > 0.08) {
    // Subtle sunlit right cheek peeking cleanly as he turns 3/4 back-right toward Seat 3
    ctx.fillStyle = C.skin;
    ctx.beginPath();
    ctx.ellipse(9 * turn, headY + 3, 9, 10.5, 0.08, -Math.PI * 0.45, Math.PI * 0.55);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(-16, headY + 2, 3.2, 0, Math.PI * 2);
  if (turn < 0.35) ctx.arc(16, headY + 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const hg = ctx.createRadialGradient(-3, headY - 2, 2, 0, headY + 2, 17.5);
  hg.addColorStop(0, C.hairLit);
  hg.addColorStop(1, C.hair);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(-turn * 2, headY + 2, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const cg = ctx.createLinearGradient(0, headY - 21, 0, headY);
  cg.addColorStop(0, C.capLit);
  cg.addColorStop(0.6, C.capRed);
  cg.addColorStop(1, C.capDark);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, headY - 2.5, 17.2, Math.PI * 0.96, Math.PI * 2.04);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Turned-back cap visor rotates subtly left as he angles 3/4 right into the row!
  ctx.fillStyle = C.capDark;
  ctx.beginPath();
  ctx.ellipse(-turn * 9, headY - 0.5, 15.8 - turn * 2, 5.8, -turn * 0.12, 0, Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e0be';
  ctx.beginPath();
  ctx.arc(0, headY - 19.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.9;
    ctx.fillRect(-3.5, -10, 7, 16);
    ctx.strokeRect(-3.5, -10, 7, 16);
    ctx.fillStyle = '#80776b';
    ctx.fillRect(-2.5, -7, 5, 1.3);
    ctx.fillRect(-2.5, -4, 5, 1.3);
    ctx.restore();
  }

  ctx.fillStyle = C.satchel;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.satchelDark;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 9, [5, 5, 3, 3]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSatchelOnFloor(ctx, x, yOffset) {
  ctx.save();
  ctx.translate(x, -14 + yOffset);
  ctx.scale(1.18, 1.18);
  ctx.fillStyle = 'rgba(26, 12, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(1, 12, 18, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  drawNewspaperSatchel(ctx, 0, 0, 0.11);
  ctx.restore();
}

function drawRollingRoadDust(ctx, x, y, t, strength) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const k = ((t * 1.45 + i * 0.21) % 1);
    const dx = x - k * 54 - i * 4;
    const dy = y - Math.sin(k * Math.PI) * 9 - (i % 2) * 2;
    const r = 3.5 + k * 8.5;
    ctx.fillStyle = `rgba(232, 186, 134, ${(1 - k) * 0.30 * strength})`;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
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
    // Draw Chair 3 in foreground ONLY after the kid has visibly stepped through the gap between Chair 2 & Chair 3
    // onto the screen side of Chair 3 (and before seated at t >= 10.5s, when both render inside drawClassroom()
    // underneath the exact same room-dimming pass!).
    const kidState = getClassroomKidState(s);
    if (kidState.behindChair3 && s.char.pose !== 'seated') {
      drawCompleteOldSchoolChair(ctx, SEAT_POSITIONS[2], SEAT_ROW_Y);
    }
  }
}

export function drawOverlay(ctx, s) {
  const roomDarken =
    s.scene === 'classroom' && s.projector.on
      ? easeOut(clamp(s.projector.time / 0.8)) * (1 - s.handoff) * 0.2
      : 0;
  const edgeAlpha = (s.scene === 'exterior' ? 0.28 : 0.36 + roomDarken) * (1 - s.handoff * 0.85);

  if (vignetteSprite && edgeAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha = edgeAlpha;
    ctx.drawImage(vignetteSprite, 0, 0, 1280, 720);
    ctx.restore();
  }

  if (s.scene === 'exterior') {
    ctx.fillStyle = 'rgba(255, 180, 102, 0.04)';
    ctx.fillRect(0, 0, 1280, 720);
  }
}
