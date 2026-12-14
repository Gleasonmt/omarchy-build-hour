// helpers.js: small utilities themes are welcome to import.
//
//   import { lerp, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
//
// READ-ONLY FOR TEAMS (import it, don't edit it).

import { clamp, lerp, easeInOut } from './timeline.js';
export { clamp, lerp, progress, easeIn, easeOut, easeInOut } from './timeline.js';
export { drawOmarchyLogo, LOGO_WIDTH, LOGO_HEIGHT } from './omarchy-logo.js';

// Seeded random numbers. Use this instead of Math.random() for anything you
// place in the scene (stars, raindrops, crowd colours) so it looks the same on
// every frame and every playback:
//   const r = rng(42); const x = r() * 1280;
export function rng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where two feet are, for a character that walks or runs. A foot that is down
// stays planted on the ground while the body moves over it, so it never slides.
//   const [near, far] = gait(s.char.distance, 120);
//   distance      s.char.distance
//   strideLength  pixels covered by one full cycle (both feet). Short = quick
//                 little steps, long = bounding or lumbering
//   lift          how high a foot comes up, as a fraction of the stride
//   duty          how long each foot stays down: 0.6 walk, 0.35 run, 0.2 bound
// Each foot is { x, y, down, p }: x, y relative to the anchor (y is 0 or less),
// p is 0..1 through that step.
export function gait(distance, strideLength, { lift = 0.15, duty = 0.5 } = {}) {
  const reach = (strideLength * duty) / 2;
  return [0, 0.5].map((offset) => {
    const u = (((distance / strideLength + offset) % 1) + 1) % 1;
    if (u < duty) return { x: lerp(reach, -reach, u / duty), y: 0, down: true, p: u / duty };
    const p = (u - duty) / (1 - duty);
    return { x: lerp(-reach, reach, easeInOut(p)), y: -Math.sin(Math.PI * p) * strideLength * lift, down: false, p };
  });
}

// The knee or elbow between two points, for limbs of length a (upper) and b
// (lower). bend 1 = knee forwards for a character facing right, -1 = backwards
// (an elbow, or a bird's leg).
//   const knee = joint(hip.x, hip.y, foot.x, foot.y, 30, 30);
export function joint(x0, y0, x1, y1, a, b, bend = 1) {
  const d = clamp(Math.hypot(x1 - x0, y1 - y0), Math.abs(a - b) + 0.01, a + b - 0.01);
  const turn = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const angle = Math.atan2(y1 - y0, x1 - x0) - turn * bend;
  return { x: x0 + Math.cos(angle) * a, y: y0 + Math.sin(angle) * a };
}

// A plain -1..1 swing from a phase, for things that sway.
export const stride = (phase) => Math.sin(phase * Math.PI * 2);
