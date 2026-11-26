// greybox.js: the placeholder scene, the blueprint every theme is built on.
//
// READ-ONLY FOR TEAMS. It has the same draw functions as a theme. The engine
// uses it for any function your theme doesn't provide, and plays it on its own
// at index.html?theme=greybox. drawGuides() is the wireframe overlay you get
// with &guides=1 for checking that your art lines up.

import * as L from './layout.js';
import { clamp, lerp, easeInOut } from './timeline.js';
import { drawOmarchyLogo } from './omarchy-logo.js';

const G = {
  sky: '#2b2d31',
  ground: '#3a3c41',
  wall: '#4a4d53',
  dark: '#1e1f22',
  mid: '#6b6f76',
  light: '#9ea3ab',
  line: '#c9cdd3',
  text: '#e6e8eb',
};

function label(ctx, text, x, y, color = G.text) {
  ctx.save();
  ctx.font = '600 14px ui-monospace, "JetBrains Mono", monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Exterior

export function drawBackground(ctx, s) {
  ctx.fillStyle = G.sky;
  ctx.fillRect(0, 0, L.WIDTH, L.HEIGHT);
  ctx.fillStyle = G.ground;
  ctx.fillRect(0, L.exterior.groundY, L.WIDTH, L.HEIGHT - L.exterior.groundY);
  // Kerb line so the run reads as movement.
  ctx.fillStyle = G.mid;
  for (let x = 0; x < L.WIDTH; x += 80) ctx.fillRect(x, L.exterior.groundY + 40, 40, 4);
}

export function drawBuilding(ctx, s) {
  const b = L.exterior.building;
  ctx.fillStyle = G.wall;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  // Windows
  ctx.fillStyle = G.dark;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(b.x + 50 + col * 145, b.y + 40 + row * 90, 90, 55);
    }
  }
  label(ctx, 'BUILDING', b.x + b.w / 2, b.y + 330);
}

export function drawDoor(ctx, s) {
  const d = L.exterior.door;
  // Dark doorway behind the door
  ctx.fillStyle = G.dark;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  // The door swings open by shrinking towards its hinge (left edge).
  const w = d.w * (1 - 0.85 * s.door.open);
  ctx.fillStyle = G.mid;
  ctx.fillRect(d.x, d.y, w, d.h);
  ctx.fillStyle = G.line;
  ctx.fillRect(d.x + w - 14, d.y + d.h / 2, 6, 6); // handle
  label(ctx, 'DOOR', d.x + d.w / 2, d.y - 10);
}

// Classroom

export function drawClassroom(ctx, s) {
  const c = L.classroom;
  ctx.fillStyle = G.wall;
  ctx.fillRect(0, 0, L.WIDTH, c.wallBottomY);
  ctx.fillStyle = G.ground;
  ctx.fillRect(0, c.wallBottomY, L.WIDTH, L.HEIGHT - c.wallBottomY);

  // Door on the left wall
  const d = c.door;
  ctx.fillStyle = G.dark;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = G.mid;
  ctx.fillRect(d.x, d.y, d.w * (1 - 0.85 * s.classroomDoor.open), d.h);

  // Desks, with classmates (seen from behind) at every desk except the seat.
  for (const desk of c.desks) {
    ctx.fillStyle = G.light;
    ctx.fillRect(desk.x - 70, desk.y - 70, 140, 12); // desk top
    ctx.fillStyle = G.mid;
    ctx.fillRect(desk.x - 62, desk.y - 58, 8, 58);
    ctx.fillRect(desk.x + 54, desk.y - 58, 8, 58);
    if (!desk.isSeat) drawFigure(ctx, desk.x, desk.y, c.characterHeight * 0.96, { pose: 'seated', p: 1, phase: 0, facing: 'away' }, G.mid);
  }
  label(ctx, 'SEAT', c.seat.x, c.seat.y + 30);
}

export function drawProjector(ctx, s) {
  const sc = L.classroom.screen;
  ctx.fillStyle = G.dark;
  ctx.fillRect(sc.x - 8, sc.y - 8, sc.w + 16, sc.h + 16);
  if (!s.projector.on) {
    ctx.fillStyle = '#26272b';
    ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    label(ctx, 'SCREEN', sc.x + sc.w / 2, sc.y + sc.h / 2 + 5, G.mid);
    return;
  }
  // Flick on: a couple of quick flickers, then steady.
  const tt = s.projector.time;
  const flicker = tt < 0.25 ? (Math.floor(tt * 24) % 2 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = flicker;
  // Light beam from the projector to the screen
  const pr = L.classroom.projector;
  ctx.fillStyle = 'rgba(230,232,235,0.08)';
  ctx.beginPath();
  ctx.moveTo(pr.x - 10, pr.y);
  ctx.lineTo(sc.x, sc.y + sc.h);
  ctx.lineTo(sc.x + sc.w, sc.y + sc.h);
  ctx.lineTo(pr.x + 10, pr.y);
  ctx.fill();
  ctx.fillStyle = '#d8dbe0';
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  const grow = 0.85 + 0.15 * easeInOut(clamp(tt / 0.8));
  drawOmarchyLogo(ctx, sc.x + sc.w / 2, sc.y + sc.h / 2, sc.w * 0.7 * grow, G.dark);
  ctx.restore();
}

// Character (shared by both sets)

export function drawCharacter(ctx, s) {
  const h = s.scene === 'exterior' ? L.exterior.characterHeight : L.classroom.characterHeight;
  drawFigure(ctx, s.char.x, s.char.y, h, s.char, G.line);
}

// A simple blocky person standing on (x, y). Exported so the example theme
// can show how poses work; your theme should draw its own character.
export function drawFigure(ctx, x, y, h, c, color) {
  const headR = h * 0.11;
  const legLen = h * 0.42;
  const bodyH = h * 0.36;
  const swing = Math.sin(c.phase * Math.PI * 2);
  let scale = 1;
  let alpha = 1;
  let lean = 0;
  let hipDrop = 0; // how far the hips have dropped towards the chair
  let armReach = 0; // 0..1 reaching for the door handle
  let legSwing = 0; // radians

  switch (c.pose) {
    case 'run':
      lean = 0.18;
      legSwing = swing * 0.7;
      break;
    case 'walk':
      lean = 0.05;
      legSwing = swing * 0.4;
      break;
    case 'stop':
      lean = 0.18 * (1 - c.p);
      break;
    case 'open':
      armReach = Math.sin(Math.PI * c.p);
      break;
    case 'enter':
      // Walk into the dark doorway: shrink and fade.
      scale = lerp(1, 0.82, c.p);
      alpha = 1 - easeInOut(c.p);
      legSwing = swing * 0.3;
      break;
    case 'sit':
      hipDrop = easeInOut(c.p);
      break;
    case 'seated':
      hipDrop = 1;
      break;
  }

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.07;

  const hipY = -legLen + hipDrop * legLen * 0.45;
  // Legs (hidden behind the chair when seated and facing away)
  if (hipDrop < 1 || c.facing !== 'away') {
    for (const dir of [1, -1]) {
      const a = legSwing * dir;
      const kneeX = hipDrop * h * 0.12 * (c.facing === 'away' ? 0 : 1);
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(Math.sin(a) * legLen * 0.5 + kneeX, hipY + Math.cos(a) * legLen * 0.5 * (1 - hipDrop * 0.4));
      ctx.lineTo(Math.sin(a) * legLen * 0.9 + kneeX * 0.6, 0);
      ctx.stroke();
    }
  }
  // Body
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean);
  ctx.fillRect(-h * 0.09, -bodyH, h * 0.18, bodyH);
  // Arm reaching for the door
  if (armReach > 0) {
    ctx.beginPath();
    ctx.moveTo(0, -bodyH * 0.8);
    ctx.lineTo(h * 0.3 * armReach, -bodyH * 0.55);
    ctx.stroke();
  }
  // Head
  ctx.beginPath();
  ctx.arc(0, -bodyH - headR * 1.2, headR, 0, Math.PI * 2);
  ctx.fill();
  // A nose dot shows which way the character faces.
  if (c.facing === 'right') {
    ctx.fillStyle = G.dark;
    ctx.fillRect(headR * 0.4, -bodyH - headR * 1.4, headR * 0.4, headR * 0.3);
  }
  ctx.restore();
  ctx.restore();
}

// Guides overlay (&guides=1): wireframes of the fixed positions plus the
// character anchor, drawn on top of your theme to check alignment.

export function drawGuides(ctx, s) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#ff3b8b';
  ctx.fillStyle = '#ff3b8b';
  ctx.font = '600 13px ui-monospace, monospace';
  const box = (r, name) => {
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillText(name, r.x + 4, r.y - 6);
  };
  if (s.scene === 'exterior') {
    box(L.exterior.door, 'door');
    ctx.beginPath();
    ctx.moveTo(0, L.exterior.groundY);
    ctx.lineTo(L.WIDTH, L.exterior.groundY);
    ctx.stroke();
  } else {
    box(L.classroom.door, 'classroom door');
    box(L.classroom.screen, 'screen');
    ctx.beginPath();
    ctx.moveTo(0, L.classroom.floorY);
    ctx.lineTo(L.WIDTH, L.classroom.floorY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L.classroom.seat.x, L.classroom.seat.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillText('seat', L.classroom.seat.x + 14, L.classroom.seat.y + 18);
  }
  // Character anchor
  ctx.setLineDash([]);
  ctx.strokeStyle = '#3bd1ff';
  const { x, y } = s.char;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + 12, y);
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y + 4);
  ctx.stroke();
  ctx.restore();
}
