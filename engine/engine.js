// engine.js: loads a theme and draws frames. READ-ONLY FOR TEAMS.
//
// How a frame is drawn (all of this is automatic):
//
//   1. getState(t) works out where everything is at time t (timeline.js).
//   2. The camera transform is applied, so themes draw in WORLD coordinates
//      (the 1280x720 set from layout.js) and the engine handles push-ins/zooms.
//   3. The theme's draw functions are called in this order:
//        exterior  (0s to 6.5s):  drawBackground, drawBuilding, drawDoor, drawCharacter, drawForeground*
//        classroom (6.5s to 15s): drawClassroom, drawProjector, drawCharacter, drawForeground*
//      Each one is called as fn(ctx, s), where s is the state object from
//      timeline.js. Any required function the theme leaves out falls back to
//      the grey-box version. (* = optional)
//   4. The camera transform is removed and drawOverlay*(ctx, s) is called in
//      SCREEN coordinates (good for colour grading, vignettes, film grain).
//   5. The engine draws the fade-to-black between sets, then the credit tag
//      from theme.json in the bottom-right corner. Themes never draw credits.
//   6. The loop (13.5s to 15s): the camera flies into the projector screen and
//      the engine shows the NEXT scene's opening shot on it, so at 15s the
//      screen fills the frame and the montage cuts seamlessly to the next
//      team. Themes don't draw this; it's automatic.
//
// Every draw call is wrapped in ctx.save()/ctx.restore(), so a theme can't
// leak transforms or styles into the next call.

import * as layout from './layout.js';
import { getState, T } from './timeline.js';
import * as greybox from './greybox.js';

export const SCENE_ORDER = {
  exterior: ['drawBackground', 'drawBuilding', 'drawDoor', 'drawCharacter', 'drawForeground'],
  classroom: ['drawClassroom', 'drawProjector', 'drawCharacter', 'drawForeground'],
};
const OPTIONAL = new Set(['drawForeground', 'drawOverlay']);

// Where the themes folder is, relative to this file.
const THEMES_URL = new URL('../themes/', import.meta.url);

// Load a theme by folder name: imports theme.js, reads theme.json and runs the
// theme's optional setup() (where it loads images, fonts, etc.) before
// resolving. 'greybox' loads the placeholder scene with no theme folder.
export async function loadTheme(name) {
  if (name === 'greybox') {
    return { name, module: greybox, meta: { team: 'Grey-box blueprint', members: [] }, errors: [] };
  }
  if (!/^[a-z0-9_][a-z0-9_-]*$/.test(name)) {
    throw new Error(`Theme folder names must be lowercase letters, numbers, - or _ (got "${name}")`);
  }
  const base = new URL(`${name}/`, THEMES_URL);
  const [module, meta] = await Promise.all([
    import(new URL('theme.js', base).href),
    fetch(new URL('theme.json', base)).then((r) => {
      if (!r.ok) throw new Error(`themes/${name}/theme.json not found`);
      return r.json();
    }),
  ]);
  if (typeof meta.team !== 'string' || !meta.team.trim()) {
    throw new Error(`themes/${name}/theme.json needs a "team" name`);
  }
  if (!Array.isArray(meta.members) || meta.members.length === 0) {
    throw new Error(`themes/${name}/theme.json needs a "members" list`);
  }
  const theme = { name, module, meta, base, errors: [] };
  if (typeof module.setup === 'function') {
    await module.setup({
      // Resolve a path inside your theme folder, e.g. url('img/sky.png').
      url: (path) => new URL(path, base).href,
      // Load an image from your theme folder; resolves when it's decoded.
      loadImage: (path) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`themes/${name}/${path} failed to load`));
          img.src = new URL(path, base).href;
        }),
      // Load a font from your theme folder and register it under `family`.
      loadFont: async (family, path, descriptors) => {
        const face = new FontFace(family, `url(${new URL(path, base).href})`, descriptors);
        await face.load();
        document.fonts.add(face);
        return face;
      },
      // Load a JSON file from your theme folder.
      loadJSON: (path) => fetch(new URL(path, base)).then((r) => r.json()),
      layout,
    });
  }
  return theme;
}

// Call one theme function safely. If it throws, log it once and draw the
// grey-box version instead so the scene keeps playing.
function call(ctx, theme, fnName, s) {
  const fn = theme.module[fnName];
  const fallback = OPTIONAL.has(fnName) ? null : greybox[fnName];
  const run = (f) => {
    ctx.save();
    try {
      f(ctx, s);
    } finally {
      ctx.restore();
    }
  };
  if (typeof fn !== 'function') {
    if (fallback) run(fallback);
    return;
  }
  try {
    run(fn);
  } catch (err) {
    const key = `${fnName}: ${err.message}`;
    if (!theme.errors.includes(key)) {
      theme.errors.push(key);
      console.error(`[theme ${theme.name}] ${fnName} threw:`, err);
    }
    if (fallback) run(fallback);
  }
}

// The opening shot (t = 0, no credit tag) of a theme, drawn once per scale
// and cached. This is what appears on the projector screen of the scene
// before it. (The montage's title card sets theme.openings itself.)
export function openingShot(theme, scale = 1) {
  theme.openings ||= {};
  if (!theme.openings[scale]) {
    const c = document.createElement('canvas');
    c.width = Math.round(layout.WIDTH * scale);
    c.height = Math.round(layout.HEIGHT * scale);
    renderFrame(c.getContext('2d'), theme, 0, { credit: false, scale });
    theme.openings[scale] = c;
  }
  return theme.openings[scale];
}

// Draw the credit tag. Same style for every theme.
export function drawCredit(ctx, meta, alpha = 1, scale = 1) {
  if (alpha <= 0) return;
  const team = meta.team;
  let members = (meta.members || []).join(' · ');
  // Someone building alone may put their own name in both fields: show it once.
  const same = (a, b) => a.trim().replace(/^@/, '').toLowerCase() === b.trim().replace(/^@/, '').toLowerCase();
  if (members && same(members, team)) members = '';
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.font = '700 18px ui-monospace, "JetBrains Mono", monospace';
  const teamW = ctx.measureText(team).width;
  ctx.font = '400 14px ui-monospace, "JetBrains Mono", monospace';
  const memW = members ? ctx.measureText(members).width : 0;
  const w = Math.max(teamW, memW) + 32;
  const h = members ? 58 : 38;
  const x = layout.WIDTH - w - 20;
  const y = layout.HEIGHT - h - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 18px ui-monospace, "JetBrains Mono", monospace';
  ctx.fillText(team, x + w - 16, y + 26);
  if (members) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '400 14px ui-monospace, "JetBrains Mono", monospace';
    ctx.fillText(members, x + w - 16, y + 47);
  }
  ctx.restore();
}

// Draw the whole scene for `theme` at time `t` (seconds, 0..15).
// `next` is the theme that plays after this one (for the loop). It defaults to
// this same theme, so a single scene loops into itself. `scale` draws onto a
// bigger canvas (2 = 2560x1440, for video exports); themes still draw in
// 1280x720 coordinates and never see the difference.
export function renderFrame(ctx, theme, t, { guides = false, credit = true, next = theme, scale = 1 } = {}) {
  const s = getState(t);
  s.layout = layout;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, layout.WIDTH, layout.HEIGHT);

  // Camera: centre the view on (camera.x, camera.y) at camera.zoom.
  const cam = s.camera;
  ctx.translate(layout.WIDTH / 2, layout.HEIGHT / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  const sc = layout.classroom.screen;
  for (const fnName of SCENE_ORDER[s.scene]) {
    call(ctx, theme, fnName, s);
    // The loop, part 1: the next scene appears on the projector screen, in
    // front of the theme's screen content but behind the character.
    if (fnName === 'drawProjector' && s.handoff > 0 && next) {
      ctx.save();
      ctx.globalAlpha = s.handoff;
      ctx.drawImage(openingShot(next, scale), sc.x, sc.y, sc.w, sc.h);
      ctx.restore();
    }
  }
  if (guides) greybox.drawGuides(ctx, s);

  // Screen space from here on.
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  call(ctx, theme, 'drawOverlay', s);
  if (s.fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${s.fade})`;
    ctx.fillRect(0, 0, layout.WIDTH, layout.HEIGHT);
  }
  // The loop, part 2: over the last 0.3s, lay the next opening shot over the
  // whole frame, so the final frame matches the next scene's first frame
  // exactly even if the theme drew something in front of the screen.
  const lock = Math.max(0, (t - (T.end - 0.3)) / 0.3);
  if (lock > 0 && next) {
    ctx.globalAlpha = Math.min(1, lock);
    ctx.drawImage(openingShot(next, scale), 0, 0, layout.WIDTH, layout.HEIGHT);
    ctx.globalAlpha = 1;
  }
  if (credit) drawCredit(ctx, theme.meta, s.creditAlpha, scale);
  ctx.restore();
  return s;
}
