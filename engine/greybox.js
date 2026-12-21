// greybox.js: the placeholder scene, the blueprint every theme is built on.
//
// READ-ONLY FOR TEAMS. It has the same draw functions as a theme. The engine
// uses it for any function your theme doesn't provide, and plays it on its own
// at index.html?theme=greybox. drawGuides() is the wireframe overlay you get
// with &guides=1 for checking that your art lines up.

import * as L from './layout.js';
import { clamp, lerp, progress, easeInOut } from './timeline.js';
import { gait, joint } from './helpers.js';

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

// Mix two #rrggbb colours: p = 0 gives a, p = 1 gives b.
function lerpColor(a, b, p) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], p))).join(',')})`;
}

function label(ctx, text, x, y, color = G.text, size = 14) {
  ctx.save();
  ctx.font = `600 ${size}px ui-monospace, "JetBrains Mono", monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Where the front door's handle is right now (it moves as the door swings).
function doorHandle(open) {
  const d = L.exterior.door;
  return { x: d.x + d.w * (1 - 0.85 * open) - 14, y: d.y + d.h / 2 };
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
  label(ctx, 'BUILDING', b.x + b.w / 2, b.y + 28, G.text, 20); // above the windows, clear of the door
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
  const handle = doorHandle(s.door.open);
  ctx.fillRect(handle.x, handle.y, 6, 6);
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

  // Desks and stools, with classmates (seen from behind) at every desk except
  // the seat.
  for (const desk of c.desks) {
    ctx.fillStyle = G.light;
    ctx.fillRect(desk.x - 70, desk.y - 70, 140, 12); // desk top
    ctx.fillStyle = G.mid;
    ctx.fillRect(desk.x - 62, desk.y - 58, 8, 58);
    ctx.fillRect(desk.x + 54, desk.y - 58, 8, 58);
    const stoolY = desk.y - c.characterHeight * SEATED_HIP + 4;
    ctx.fillRect(desk.x - 24, stoolY, 48, 7);
    ctx.fillRect(desk.x - 19, stoolY, 5, desk.y - stoolY);
    ctx.fillRect(desk.x + 14, stoolY, 5, desk.y - stoolY);
    if (!desk.isSeat) drawFigure(ctx, desk.x, desk.y, c.characterHeight, { pose: 'seated', p: 1, facing: 'away' }, G.light);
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
    label(ctx, 'SCREEN', sc.x + sc.w / 2, sc.y + sc.h / 2 + 8, G.light, 24);
    return;
  }
  // Flick on: a couple of quick flickers, then steady. The screen stays blank:
  // just projector light. What goes on it is up to each theme, and at the end
  // the engine shows the next scene on it (the loop).
  const tt = s.projector.time;
  const flicker = tt < 0.25 ? (Math.floor(tt * 24) % 2 ? 0.35 : 1) : 1;
  const warm = easeInOut(clamp(tt / 0.6)); // lamp warming up
  const pr = L.classroom.projector;
  const cx = sc.x + sc.w / 2;
  const cy = sc.y + sc.h / 2;
  ctx.save();
  ctx.globalAlpha = flicker;

  // Glow spilling onto the wall around the screen.
  const glow = ctx.createRadialGradient(cx, cy, sc.h * 0.3, cx, cy, sc.w * 0.95);
  glow.addColorStop(0, `rgba(225,230,240,${0.22 * warm})`);
  glow.addColorStop(1, 'rgba(225,230,240,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sc.x - sc.w, sc.y - sc.h, sc.w * 3, sc.h * 3);

  // Light beam from the projector to the screen: brighter near the lens.
  const beam = ctx.createLinearGradient(pr.x, pr.y, cx, sc.y + sc.h);
  beam.addColorStop(0, `rgba(240,242,246,${0.28 * warm})`);
  beam.addColorStop(1, `rgba(240,242,246,${0.06 * warm})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(pr.x - 10, pr.y);
  ctx.lineTo(sc.x, sc.y + sc.h);
  ctx.lineTo(sc.x + sc.w, sc.y + sc.h);
  ctx.lineTo(pr.x + 10, pr.y);
  ctx.fill();

  // The lit screen: blank, with a soft hotspot in the middle like a real
  // projector, fading a little towards the corners.
  ctx.fillStyle = lerpColor('#26272b', '#d8dbe0', warm);
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  const hot = ctx.createRadialGradient(cx, cy, 0, cx, cy, sc.w * 0.6);
  hot.addColorStop(0, `rgba(255,255,255,${0.55 * warm})`);
  hot.addColorStop(1, `rgba(120,125,135,${0.25 * warm})`);
  ctx.fillStyle = hot;
  ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
  ctx.restore();
}

// Character (shared by both sets)

export function drawCharacter(ctx, s) {
  const h = s.scene === 'exterior' ? L.exterior.characterHeight : L.classroom.characterHeight;
  const c = { ...s.char };
  if (c.pose === 'stop' || c.pose === 'open') {
    // Reach for the door handle, pull it, and let go once the door is open.
    const handle = doorHandle(s.door.open);
    c.hold = { x: handle.x + 3 - c.x, y: handle.y + 3 - c.y };
    c.grip = c.pose === 'stop' ? easeInOut(progress(c.p, 0.3, 1)) : 1 - easeInOut(progress(c.p, 0.5, 0.85));
  }
  drawFigure(ctx, c.x, c.y, h, c, G.text);
}

// Stick figure proportions, as parts of its height.
const HEAD_R = 0.095;
const SPINE = 0.34;
const LEG = 0.235; // thigh, and shin
const ARM = 0.17; // upper arm, and forearm
const STANDING_HIP = 0.465;
const SEATED_HIP = 0.25;

const mix = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) });

// A stick figure standing on (x, y). It is only a stand-in that shows what has
// to happen when. Your theme's character should be someone else entirely, with
// their own way of moving (see "The character" in AGENTS.md).
export function drawFigure(ctx, x, y, h, c, color) {
  // 0 = standing still, 1 = at full speed. The legs, arms and lean all follow
  // it, so the figure settles as it brakes instead of stopping mid-step.
  const go = clamp((c.speed || 0) / (h * 1.2));
  const inside = c.pose === 'walk';
  const stride = h * (inside ? 1.03 : 1.15);
  const duty = 0.35;
  const away = c.facing === 'away';
  const sit = c.pose === 'sit' ? easeInOut(c.p) : c.pose === 'seated' ? 1 : 0;
  // 0 = side-on, 1 = back to the camera.
  const turn = !away ? 0 : c.pose === 'enter' ? progress(c.p, 0, 0.2) : c.pose === 'sit' ? progress(c.p, 0, 0.4) : 1;

  // Hips: a small bounce at each push-off, down onto the stool when sitting.
  const u = (c.distance || 0) / stride;
  const bounce = Math.cos(4 * Math.PI * (u - (duty + 0.5) / 2)) * 0.015 * go;
  const crouch = (inside ? 0.02 : 0.03) * go;
  const hip = { x: 0, y: -h * (lerp(STANDING_HIP, SEATED_HIP, sit) - crouch + bounce) };

  // Spine
  const lean = c.pose === 'run' ? 0.2 * go : inside ? 0.09 * go : c.pose === 'open' ? -0.1 * Math.sin(Math.PI * c.p) : 0;
  const up = (d) => ({ x: hip.x + Math.sin(lean) * d * h, y: hip.y - Math.cos(lean) * d * h });
  // The spine stops short of the head by half the line width, so the line and
  // the head never overlap (that would show as a darker spot when it fades).
  const neck = up(SPINE - 0.025);
  const shoulder = up(SPINE - 0.045);
  const head = up(SPINE + HEAD_R);

  const steps = gait(c.distance || 0, stride, { lift: inside ? 0.1 : 0.2, duty });
  const reach = (stride * duty) / 2;

  // One leg and one arm. side: 1 = near (right, from behind), -1 = far (left).
  const limbs = [-1, 1].map((side) => {
    const step = steps[side === 1 ? 0 : 1];
    const other = steps[side === 1 ? 1 : 0];

    // Foot: planted when standing, on the gait when moving, lifting in turn
    // when seen walking away.
    let foot = mix({ x: side * h * lerp(0.05, 0.09, sit), y: 0 }, step, go);
    if (c.pose === 'enter') foot = { x: foot.x, y: -Math.max(0, Math.sin(c.phase * Math.PI * 2) * side) * h * 0.07 };
    // Knees bend forwards side-on, outwards from behind.
    const thigh = h * lerp(LEG, 0.14, sit);
    const shin = h * lerp(LEG, 0.2, sit);
    const knee = mix(joint(hip.x, hip.y, foot.x, foot.y, thigh, shin, 1), joint(hip.x, hip.y, foot.x, foot.y, thigh, shin, side), turn);

    // Arm: swings against the leg on its own side, hangs when still.
    const swing = clamp(other.x / reach, -1, 1) * go;
    const a = 0.08 * side + swing * (inside ? 0.6 : 0.9);
    const bend = lerp(0.2, inside ? 0.8 : 1.4, go);
    let elbow = { x: shoulder.x + Math.sin(a) * ARM * h, y: shoulder.y + Math.cos(a) * ARM * h };
    let hand = { x: elbow.x + Math.sin(a + bend) * ARM * h, y: elbow.y + Math.cos(a + bend) * ARM * h };
    // From behind the arms hang either side, then rest on the desk.
    if (turn > 0) {
      const hang = [{ x: side * h * 0.09, y: shoulder.y + h * 0.145 }, { x: side * h * 0.12, y: shoulder.y + h * 0.31 }];
      const desk = [{ x: side * h * 0.1, y: shoulder.y + h * 0.1 }, { x: side * h * 0.19, y: -h * 0.44 }];
      elbow = mix(elbow, mix(hang[0], desk[0], sit), turn);
      hand = mix(hand, mix(hang[1], desk[1], sit), turn);
    }
    // The near hand on the door handle.
    if (side === 1 && c.grip > 0) {
      const dx = c.hold.x - shoulder.x;
      const dy = c.hold.y - shoulder.y;
      const k = Math.min(1, (ARM * 2 * h) / Math.hypot(dx, dy));
      const grab = { x: shoulder.x + dx * k, y: shoulder.y + dy * k };
      hand = mix(hand, grab, c.grip);
      // The elbow stays low on both sides of the body.
      const at = (dir) => joint(shoulder.x, shoulder.y, hand.x, hand.y, ARM * h, ARM * h, dir);
      elbow = mix(at(-1), at(1), progress(hand.x, h * 0.08, -h * 0.08));
    }
    return { leg: [hip, knee, foot], arm: [shoulder, elbow, hand] };
  });

  ctx.save();
  ctx.translate(x, y);
  if (c.pose === 'enter') {
    // Into the dark doorway: shrink and fade.
    ctx.globalAlpha *= 1 - easeInOut(c.p);
    ctx.scale(lerp(1, 0.82, c.p), lerp(1, 0.82, c.p));
  }
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = h * 0.05;
  // One path for the whole figure, so it fades evenly where the lines cross.
  ctx.beginPath();
  for (const points of [...limbs.flatMap((l) => [l.leg, l.arm]), [hip, neck]]) {
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(head.x, head.y, HEAD_R * h, 0, Math.PI * 2);
  ctx.fill();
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
