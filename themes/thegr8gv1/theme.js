// themes/thegr8gv1/theme.js: Minecraft Overworld & Classroom theme for thegr8gv1.
//
// Character: A blocky Minecraft builder sprint-jumping with rigid pixel limbs,
// a flowing emerald-and-gold cape, a diamond pickaxe, and a fluttering scarlet
// shoulder parrot. Kicks up chunky pixel dust on every hop, swings the pickaxe
// to pop open the oak door, and sneak-hops into the middle seat surrounded by
// Alex, a Creeper, a Villager, and a Diamond-Helm Knight.

import { clamp } from '../../engine/helpers.js';
import { makeCanvas, makeGlowSprite } from './palette.js';
import { drawHero } from './character.js';
import {
  initExterior,
  drawExteriorBackground,
  drawExteriorBuilding,
  drawExteriorDoor,
  drawExteriorForeground,
} from './exterior.js';
import {
  initClassroom,
  drawClassroomScene,
  drawProjectorScreen,
  drawClassroomForeground,
} from './classroom.js';

let glowAmber = null;
let glowRed = null;
let glowCyan = null;
let vignetteCanvas = null;

export async function setup({ layout }) {
  // Pre-render soft radial glow sprites so torch/lamp/projector halos are fast
  glowAmber = makeGlowSprite(128, 'rgba(255, 224, 140, 0.85)', 'rgba(255, 145, 36, 0.32)');
  glowRed = makeGlowSprite(128, 'rgba(255, 140, 100, 0.9)', 'rgba(255, 45, 25, 0.36)');
  glowCyan = makeGlowSprite(192, 'rgba(130, 255, 230, 0.85)', 'rgba(34, 197, 178, 0.28)');

  // Pre-render crisp screen-space vignette once
  vignetteCanvas = makeCanvas(1280, 720);
  const vctx = vignetteCanvas.getContext('2d');
  const v = vctx.createRadialGradient(640, 360, 340, 640, 360, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(12, 10, 24, 0.42)');
  vctx.fillStyle = v;
  vctx.fillRect(0, 0, 1280, 720);

  // Pre-render all static Minecraft pixel-art layers
  initExterior(layout, glowAmber);
  initClassroom(layout);
}

// EXTERIOR (0s to 6.5s)
export function drawBackground(ctx, s) {
  drawExteriorBackground(ctx, s, glowAmber);
}

export function drawBuilding(ctx, s) {
  drawExteriorBuilding(ctx, s, glowAmber, glowRed);
}

export function drawDoor(ctx, s) {
  drawExteriorDoor(ctx, s, glowAmber);
}

// CLASSROOM (6.5s to 15s)
export function drawClassroom(ctx, s) {
  drawClassroomScene(ctx, s, glowAmber, glowCyan);
}

export function drawProjector(ctx, s) {
  drawProjectorScreen(ctx, s, glowCyan, glowRed);
}

// BOTH SETS
export function drawCharacter(ctx, s) {
  drawHero(ctx, s);
}

export function drawForeground(ctx, s) {
  if (s.scene === 'exterior') {
    drawExteriorForeground(ctx, s);
  } else {
    drawClassroomForeground(ctx, s);
  }
}

export function drawOverlay(ctx, s) {
  // Subtle warm/cool vignette cached in setup()
  ctx.drawImage(vignetteCanvas, 0, 0);

  // Tiny cyan flash pulse the instant the projector switches on at 10.5s
  if (s.projector.on && s.projector.time < 0.25) {
    const a = (1 - clamp(s.projector.time / 0.25, 0, 1)) * 0.14;
    ctx.fillStyle = `rgba(140, 255, 240, ${a})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
