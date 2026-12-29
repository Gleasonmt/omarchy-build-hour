// themes/neon-owls-heavy: a painted cyberpunk short, built like a film shot.
//
//   cast.js    the skater: finding, lighting and drawing the right drawing
//   street.js  the exterior, 0 to 6.5s
//   homes.js   the people living in the tower
//   rain.js    the downpour and the stream along the kerb
//   hall.js    the classroom and the projector, 6.5 to 15s
//
// The pictures were made with AI tools (see CREDITS.md). The light, water, rain,
// reflections and the owl that turns into the logo are drawn here in code.

import { setupCast } from './cast.js';
import { setupHomes } from './homes.js';
import { setupRain } from './rain.js';
import * as street from './street.js';
import * as hall from './hall.js';

export async function setup(tools) {
  await Promise.all([setupCast(tools), street.setupStreet(tools), setupHomes(tools), setupRain(tools), hall.setupHall(tools)]);
  street.presizeLights();
}

export const drawBackground = street.drawBackground;
export const drawBuilding = street.drawBuilding;
export const drawDoor = street.drawDoor;
export const drawClassroom = hall.drawClassroom;
export const drawProjector = hall.drawProjector;

const outside = (s) => s.scene === 'exterior';
export function drawCharacter(ctx, s) { if (outside(s)) street.drawStreetSkater(ctx, s); else hall.drawHallSkater(ctx, s); }
export function drawForeground(ctx, s) { if (outside(s)) street.drawStreetFront(ctx, s); else hall.drawHallFront(ctx, s); }
export function drawOverlay(ctx, s) { if (outside(s)) street.drawStreetLens(ctx, s); else hall.drawHallLens(ctx, s); }
