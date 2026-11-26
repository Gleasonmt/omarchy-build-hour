// helpers.js: small utilities themes are welcome to import.
//
//   import { lerp, easeInOut, rng, drawOmarchyLogo } from '../../engine/helpers.js';
//
// READ-ONLY FOR TEAMS (import it, don't edit it).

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

// Leg swing for walk/run cycles: returns -1..1 from the character's phase.
export const stride = (phase) => Math.sin(phase * Math.PI * 2);
