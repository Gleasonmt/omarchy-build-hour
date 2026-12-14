// themes/_example/theme.js: a working placeholder theme. COPY THIS FOLDER.
//
//   cp -r themes/_example themes/<your-team>
//   open index.html?theme=<your-team>
//
// Every function below is called by the engine every frame as fn(ctx, s):
//
//   ctx  a CanvasRenderingContext2D, already moved/zoomed by the camera. Draw
//        in WORLD coordinates: the 1280x720 set described in engine/layout.js.
//   s    the state at this moment (from engine/timeline.js):
//          s.t              seconds since start, 0..15
//          s.scene          'exterior' (0 to 6.5s) or 'classroom' (6.5 to 15s)
//          s.beat           { name: 'outside'|'door'|'seat'|'reveal', index, p }
//          s.char           { x, y, pose, p, distance, speed, facing }: (x, y) is the
//                           character's FEET, centre-bottom. Draw upwards from it.
//                           pose: run, stop, open, enter, stand, walk, sit, seated
//          s.door.open      0..1, the exterior door opening
//          s.classroomDoor.open  0..1
//          s.projector      { on, time, p }: on from exactly 10.5s
//          s.camera         { x, y, zoom } (already applied for you)
//          s.layout         everything in engine/layout.js
//
// Rules: draw only, never move the character or change timing. Keep the door,
// seat and projector screen where layout.js puts them. The engine draws the
// credit tag from theme.json; don't draw your own.

import { lerp, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';

// A tiny palette. Change these and the whole theme changes.
const C = {
  skyTop: '#1a1b26',
  skyBottom: '#414868',
  ground: '#24283b',
  building: '#565f89',
  window: '#e0af68',
  door: '#9d7cd8',
  wall: '#2f334d',
  floor: '#1f2335',
  desk: '#7aa2f7',
  classmate: '#3b4261',
  character: '#f7768e',
  screenOff: '#16161e',
  screenOn: '#c0caf5',
  logo: '#1a1b26',
};

// Optional: load images/fonts before playback starts. The engine waits for it.
//   let sky;
//   export async function setup({ loadImage, loadFont }) {
//     sky = await loadImage('img/sky.png');          // themes/<team>/img/sky.png
//     await loadFont('Pixel', 'fonts/pixel.woff2');   // then ctx.font = '24px Pixel'
//   }
export async function setup() {}

// EXTERIOR (0s to 6.5s)

// Sky and street. Fill the whole 1280x720 set.
export function drawBackground(ctx, s) {
  const { groundY } = s.layout.exterior;
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(1, C.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, groundY);

  // Stars: seeded random, so they're in the same place every frame.
  const r = rng(7);
  ctx.fillStyle = '#c0caf5';
  for (let i = 0; i < 60; i++) ctx.fillRect(r() * 1280, r() * 300, 2, 2);

  ctx.fillStyle = C.ground;
  ctx.fillRect(0, groundY, 1280, 720 - groundY);
}

// The building the door belongs to.
export function drawBuilding(ctx, s) {
  const b = s.layout.exterior.building;
  ctx.fillStyle = C.building;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = C.window;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) ctx.fillRect(b.x + 50 + col * 145, b.y + 40 + row * 90, 90, 55);
  }
}

// The front door. MUST fill s.layout.exterior.door. s.door.open goes 0 to 1.
export function drawDoor(ctx, s) {
  const d = s.layout.exterior.door;
  ctx.fillStyle = '#000';
  ctx.fillRect(d.x, d.y, d.w, d.h); // the dark inside
  const w = d.w * (1 - 0.85 * s.door.open); // swing towards the hinge
  ctx.fillStyle = C.door;
  ctx.fillRect(d.x, d.y, w, d.h);
}

// CLASSROOM (6.5s to 15s)

// Walls, floor, classroom door, desks and classmates.
export function drawClassroom(ctx, s) {
  const c = s.layout.classroom;
  ctx.fillStyle = C.wall;
  ctx.fillRect(0, 0, 1280, c.wallBottomY);
  ctx.fillStyle = C.floor;
  ctx.fillRect(0, c.wallBottomY, 1280, 720 - c.wallBottomY);

  const d = c.door; // MUST stay at this rectangle
  ctx.fillStyle = '#000';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = C.door;
  ctx.fillRect(d.x, d.y, d.w * (1 - 0.85 * s.classroomDoor.open), d.h);

  for (const desk of c.desks) {
    ctx.fillStyle = C.desk;
    ctx.fillRect(desk.x - 70, desk.y - 70, 140, 12);
    ctx.fillRect(desk.x - 62, desk.y - 58, 8, 58);
    ctx.fillRect(desk.x + 54, desk.y - 58, 8, 58);
    // Classmates sit at every desk except the character's seat.
    if (!desk.isSeat) {
      ctx.save();
      drawPlaceholder(ctx, desk.x, desk.y, 150, { pose: 'seated', p: 1, facing: 'away' }, C.classmate);
      ctx.restore();
    }
  }
}

// The projector screen. MUST fill s.layout.classroom.screen, and the Omarchy
// logo MUST appear on it once s.projector.on is true (from 10.5s).
// From 13.7s the engine shows the next scene on the screen and flies the camera
// into it (the loop). You don't need to draw anything for that.
export function drawProjector(ctx, s) {
  const sc = s.layout.classroom.screen;
  if (!s.projector.on) {
    ctx.fillStyle = C.screenOff;
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    return;
  }
  // Flick on with a quick flicker in the first quarter second.
  const tt = s.projector.time;
  ctx.globalAlpha = tt < 0.25 && Math.floor(tt * 24) % 2 ? 0.3 : 1;
  ctx.fillStyle = C.screenOn;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  const size = sc.w * lerp(0.6, 0.75, easeInOut(Math.min(1, tt / 1.5)));
  drawOmarchyLogo(ctx, sc.x + sc.w / 2, sc.y + sc.h / 2, size, C.logo);
}

// BOTH SETS

// The character. Draw it standing on (s.char.x, s.char.y). Never change x/y.
export function drawCharacter(ctx, s) {
  const h = s.scene === 'exterior' ? s.layout.exterior.characterHeight : s.layout.classroom.characterHeight;
  drawPlaceholder(ctx, s.char.x, s.char.y, h, s.char, C.character);
}

// Optional: things in front of the character (lamp posts, chair backs, rain).
// export function drawForeground(ctx, s) {}

// Optional: screen-space effects after everything else (vignette, colour grade).
// The camera is NOT applied here: (0,0) is the top-left of the screen.
export function drawOverlay(ctx, s) {
  const v = ctx.createRadialGradient(640, 360, 300, 640, 360, 800);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1280, 720);
}

// PLACEHOLDER: a wooden peg that slides along. Replace it with your own
// character. Decide who they are and how they get around BEFORE you draw them:
// see "The character" in AGENTS.md. This only shows what each pose is for.
function drawPlaceholder(ctx, x, y, h, c, color) {
  ctx.translate(x, y); // the anchor: the ground under the character
  if (c.pose === 'enter') ctx.globalAlpha = 1 - c.p; // gone by the end of the pose
  const sit = c.pose === 'seated' ? 1 : c.pose === 'sit' ? easeInOut(c.p) : 0;
  const tall = h * lerp(1, 0.75, sit);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-h * 0.14, -tall, h * 0.28, tall, h * 0.14);
  ctx.fill();
  if (c.facing === 'right') {
    ctx.fillStyle = '#000';
    ctx.fillRect(h * 0.03, -tall + h * 0.12, h * 0.04, h * 0.06); // an eye, to show which way it faces
  }
}
