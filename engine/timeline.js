// timeline.js: what happens at every moment of the 10 seconds.
//
// READ-ONLY FOR TEAMS. getState(t) is a pure function: the same t always gives
// the same answer, so every theme hits the same beats at the same moments.
// Themes receive the result as `s` in every draw function (see engine.js).

import * as L from './layout.js';

// Helpers (also exported for themes via helpers.js)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
// 0..1 progress of t through [a, b], clamped.
export const progress = (t, a, b) => clamp((t - a) / (b - a));
export const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
export const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const easeIn = (p) => p * p * p;

// The four beats from the plan. `beat.p` is progress through the current beat.
export const BEATS = [
  { name: 'outside', start: 0, end: 3 },
  { name: 'door', start: 3, end: 5 },
  { name: 'seat', start: 5, end: 7 },
  { name: 'reveal', start: 7, end: 10 },
];

// Key moments (seconds). Everything below is derived from these.
export const T = {
  arriveAtDoor: 3.0, // character reaches the exterior door
  doorOpenStart: 3.2, // door starts opening
  doorOpenEnd: 3.8, // door fully open
  enterEnd: 4.5, // character has gone through the door
  fadeOutStart: 4.2, // exterior fades to black
  cut: 4.5, // switch from exterior set to classroom set
  fadeInEnd: 4.9, // classroom fully visible
  walkStart: 5.0, // character starts walking to the seat
  walkEnd: 6.4, // character reaches the seat
  sitEnd: 7.0, // character is fully seated
  projectorOn: 7.0, // projector flicks on
  end: 10.0,
};

// How many strides per second while running/walking (for leg animation).
const RUN_STRIDES = 3.2;
const WALK_STRIDES = 1.8;

// Character position and pose at time t.
// x, y   = the anchor: centre-bottom of the character, i.e. between the feet.
// pose   = 'run' | 'stop' | 'open' | 'enter' | 'stand' | 'walk' | 'sit' | 'seated'
// p      = 0..1 progress through the current pose
// phase  = continuous stride counter (use Math.sin(phase * 2 * Math.PI) for legs)
// facing = 'right' (side-on, moving right) or 'away' (back to the camera,
//          looking at the projector screen)
function character(t) {
  // Exterior
  if (t < T.arriveAtDoor) {
    // Run at a steady speed, then brake smoothly over the last 15% of the run.
    const runP = t / T.arriveAtDoor;
    const brakeAt = 0.85;
    const v = 1 / (brakeAt + (1 - brakeAt) / 2);
    const k = Math.max(0, runP - brakeAt);
    const dist = v * runP - (v * k * k) / (2 * (1 - brakeAt));
    const x = lerp(L.exterior.startX, L.doorX, dist);
    return { x, y: L.exterior.groundY, pose: 'run', p: runP, phase: t * RUN_STRIDES, facing: 'right' };
  }
  if (t < T.doorOpenStart) {
    return { x: L.doorX, y: L.exterior.groundY, pose: 'stop', p: progress(t, T.arriveAtDoor, T.doorOpenStart), phase: 0, facing: 'right' };
  }
  if (t < T.doorOpenEnd) {
    return { x: L.doorX, y: L.exterior.groundY, pose: 'open', p: progress(t, T.doorOpenStart, T.doorOpenEnd), phase: 0, facing: 'right' };
  }
  if (t < T.cut) {
    // Walking into the doorway: the anchor stays at the door centre. Themes
    // should make the character shrink/darken/vanish into the doorway using p.
    const p = progress(t, T.doorOpenEnd, T.enterEnd);
    return { x: L.doorX, y: L.exterior.groundY, pose: 'enter', p, phase: (t - T.doorOpenEnd) * WALK_STRIDES, facing: 'away' };
  }

  // Classroom
  const floor = L.classroom.floorY;
  if (t < T.walkStart) {
    return { x: L.classroomDoorX, y: floor, pose: 'stand', p: progress(t, T.cut, T.walkStart), phase: 0, facing: 'right' };
  }
  if (t < T.walkEnd) {
    const p = progress(t, T.walkStart, T.walkEnd);
    const x = lerp(L.classroomDoorX, L.classroom.seat.x, easeInOut(p));
    return { x, y: floor, pose: 'walk', p, phase: (t - T.walkStart) * WALK_STRIDES, facing: 'right' };
  }
  if (t < T.sitEnd) {
    return { x: L.classroom.seat.x, y: floor, pose: 'sit', p: progress(t, T.walkEnd, T.sitEnd), phase: 0, facing: 'away' };
  }
  return { x: L.classroom.seat.x, y: floor, pose: 'seated', p: progress(t, T.sitEnd, T.end), phase: 0, facing: 'away' };
}

// Camera: the world point at the centre of the screen, and the zoom (1 = the
// whole 1280x720 set is visible). The engine applies this for you; themes just
// draw in world coordinates. Zoom never drops below 1, so the edges of your
// set are never shown.
function camera(t) {
  if (t < T.arriveAtDoor) {
    // Gentle follow: drift right with the runner at a slight zoom.
    const p = t / T.arriveAtDoor;
    return { x: lerp(560, 760, easeInOut(p)), y: 380, zoom: 1.12 };
  }
  if (t < T.cut) {
    // Push-in on the door as it opens.
    const p = easeInOut(progress(t, T.arriveAtDoor, T.cut));
    const d = L.exterior.door;
    return { x: lerp(760, L.doorX, p), y: lerp(380, d.y + d.h / 2, p), zoom: lerp(1.12, 2.0, p) };
  }
  if (t < T.projectorOn) {
    // Classroom wide shot.
    return { x: 640, y: 360, zoom: 1.0 };
  }
  // Slow zoom on the projector screen.
  const p = easeInOut(progress(t, T.projectorOn, T.end));
  const sc = L.classroom.screen;
  return { x: 640, y: lerp(360, sc.y + sc.h / 2 + 90, p), zoom: lerp(1.0, 1.3, p) };
}

// Keep the camera inside the 1280x720 set so nothing outside it is shown.
function clampCamera(cam) {
  const halfW = L.WIDTH / 2 / cam.zoom;
  const halfH = L.HEIGHT / 2 / cam.zoom;
  return {
    x: clamp(cam.x, halfW, L.WIDTH - halfW),
    y: clamp(cam.y, halfH, L.HEIGHT - halfH),
    zoom: cam.zoom,
  };
}

// Everything a theme needs to know about time t (0..10 seconds).
export function getState(t) {
  t = clamp(t, 0, L.DURATION);
  const beatIndex = BEATS.findIndex((b) => t < b.end);
  const b = BEATS[beatIndex === -1 ? BEATS.length - 1 : beatIndex];

  // Black fade between the two sets: 1 = fully black.
  let fade = 0;
  if (t >= T.fadeOutStart && t < T.cut) fade = progress(t, T.fadeOutStart, T.cut);
  else if (t >= T.cut && t < T.fadeInEnd) fade = 1 - progress(t, T.cut, T.fadeInEnd);

  return {
    t, // seconds since the start, 0..10
    scene: t < T.cut ? 'exterior' : 'classroom',
    beat: { name: b.name, index: BEATS.indexOf(b), p: progress(t, b.start, b.end) },
    char: character(t),
    door: {
      // 0 = closed, 1 = fully open (exterior door).
      open: easeInOut(progress(t, T.doorOpenStart, T.doorOpenEnd)),
    },
    classroomDoor: {
      // The classroom door is open when the character appears, then closes
      // behind them as they walk away.
      open: t < T.cut ? 0 : 1 - easeInOut(progress(t, T.walkStart + 0.2, T.walkStart + 0.8)),
    },
    projector: {
      on: t >= T.projectorOn, // true from exactly 7.0s
      // Seconds since the projector turned on (0 before 7s).
      time: Math.max(0, t - T.projectorOn),
      // 0..1 progress through the reveal (7s to 10s).
      p: progress(t, T.projectorOn, T.end),
    },
    camera: clampCamera(camera(t)),
    fade,
  };
}
