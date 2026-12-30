// montage.js: plays every theme back to back in montage.html. READ-ONLY FOR TEAMS.
//
// It reads themes.json (written by engine/list-themes.py, which montage.sh and
// the GitHub Pages deploy run), loads every theme before playback so big
// themes don't stutter, then plays a title card and each team's 15 seconds.
// Each scene flies into its projector screen, which shows the next scene's
// opening shot (see "the loop" in engine.js), so the cuts are seamless. After
// the last team it flies back into the title card and starts again.
//
// URL options:
//   ?only=a,b,c   play just these theme folders, in this order (no themes.json needed)
//   &shuffle=1    random order
//   &title=0      no title card
//   &blueprint=0  don't open with the grey-box blueprint (also off with ?only=)
//   &autostart=1  start straight away (no "press Space" screen)
//   &hud=1        show the scene, time and draw time
//   &scale=2      draw at 2560x1440 (for video exports; heavier to play live)
//   &export=1     don't play; engine/export.py renders the frames into a video
//
// Keys: Space start/pause, ← → previous/next scene, F fullscreen, H hud, R restart.
//
// Music: if music/montage.mp3 (or .ogg) exists it plays, looped, from the
// start of the montage. See music/README.md.

import { loadTheme, renderFrame } from './engine.js';
import { WIDTH, HEIGHT, DURATION } from './layout.js';
import { drawOmarchyLogo } from './omarchy-logo.js';
import { progress, easeInOut, lerp } from './timeline.js';
import { rng } from './helpers.js';

const EVENT = 'DFW Omarchy Meetup';
// 7.5 s is three bars at 96 BPM, so a 96 BPM track stays on the beat at
// every cut (each scene is 15 s, six bars).
const TITLE_SECONDS = 7.5;
const TITLE_FADE = 1.0; // the title card dissolves into the first scene
const LOAD_TIMEOUT = 90; // seconds per theme before it is skipped

const params = new URLSearchParams(location.search);
const exportMode = params.get('export') === '1';
const withTitle = params.get('title') !== '0';
const withBlueprint = params.get('blueprint') !== '0' && !params.get('only');
let hud = params.get('hud') === '1';
const SCALE = Math.min(4, Math.max(1, Number(params.get('scale')) || 1));

const canvas = document.getElementById('stage');
canvas.width = Math.round(WIDTH * SCALE);
canvas.height = Math.round(HEIGHT * SCALE);
const ctx = canvas.getContext('2d');
const status = (window.buildHour = { status: 'loading', loaded: 0, total: 0, skipped: [], errors: [] });
const FONT = 'ui-monospace, "JetBrains Mono", monospace';

function showError(msg) {
  status.status = 'error';
  status.errors.push(msg);
  const el = document.getElementById('error');
  el.textContent = msg;
  el.hidden = false;
}

// ---------------------------------------------------------------- the list

async function themeList() {
  if (params.get('only')) {
    return params.get('only').split(',').map((n) => n.trim()).filter(Boolean);
  }
  let list;
  try {
    const r = await fetch(new URL('../themes.json', import.meta.url));
    if (!r.ok) throw new Error();
    list = (await r.json()).themes.map((t) => t.name);
  } catch {
    throw new Error('themes.json is missing. Start the montage with ./montage.sh, which writes it.');
  }
  if (params.get('shuffle') === '1') {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  return list;
}

function withTimeout(promise, seconds, what) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${what} took over ${seconds} s to load`)), seconds * 1000)),
  ]);
}

// ---------------------------------------------------------------- screens

function drawLoading(text, p, sub = '') {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = '#0b0b0f';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawOmarchyLogo(ctx, WIDTH / 2, 250, 420, '#ffffff');
  ctx.fillStyle = '#d6d6de';
  ctx.font = `500 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(text, WIDTH / 2, 410);
  if (p !== null) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(WIDTH / 2 - 220, 440, 440, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(WIDTH / 2 - 220, 440, 440 * p, 6);
  }
  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `400 16px ${FONT}`;
    sub.split('\n').forEach((line, i) => ctx.fillText(line, WIDTH / 2, 490 + i * 24));
  }
}

// ---------------------------------------------------------------- title card
//
// The title card opens the montage and closes it: the last scene flies into
// its projector screen, which shows the card's first frame (titleCard). So
// drawTitle(g, 0) is exactly that still, and everything that moves starts
// from there: a tilted wall of stills from every scene drifting behind a lit
// projector screen with the title, a beam with dust in it, and the names of
// everyone who built one. The layers are drawn once; each frame only stacks
// them, so the card costs a couple of milliseconds.

const ACCENT = '#bb9af7'; // purple and cyan, like the meetup slides
const ACCENT2 = '#7dcfff';
const TILE_W = 288;
const TILE_H = 162;
const TILE_GAP = 16;
const WALL_TILT = -0.12; // radians
const PANEL = { x: 190, y: 84, w: 900, h: 370 };
const BEAM = { bottom: 800, top: PANEL.y + PANEL.h, bottomHalf: 40, topHalf: PANEL.w / 2 - 70 };
let title; // the layers, made once by makeTitle()

function layer(w = WIDTH, h = HEIGHT) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * SCALE);
  c.height = Math.round(h * SCALE);
  const g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  return [c, g];
}

function spaced(g, px) {
  if ('letterSpacing' in g) g.letterSpacing = `${px}px`;
}

// A few stills from every scene, shrunk to tiles for the wall.
function sceneStills(themes) {
  const per = Math.max(1, Math.min(4, Math.floor(40 / themes.length)));
  const moments = [11.8, 2.0, 8.6, 5.0].slice(0, per); // logo, run, walk, door
  const [frame] = layer();
  const f = frame.getContext('2d');
  const stills = [];
  for (const m of moments) {
    for (const theme of themes) {
      renderFrame(f, theme, m, { credit: false, next: theme, scale: SCALE });
      const [c, g] = layer(TILE_W, TILE_H);
      g.imageSmoothingQuality = 'high';
      g.drawImage(frame, 0, 0, TILE_W, TILE_H);
      stills.push(c);
    }
  }
  return stills;
}

// Six rows of tiles. Each row is one long strip that repeats, so it can
// drift forever.
function makeWall(stills) {
  const perRow = 6;
  const period = perRow * (TILE_W + TILE_GAP);
  const rows = [];
  for (let r = 0; r < 6; r++) {
    const [c, g] = layer(period, TILE_H);
    for (let k = 0; k < perRow; k++) {
      const x = k * (TILE_W + TILE_GAP) + TILE_GAP / 2;
      g.save();
      g.beginPath();
      g.roundRect(x, 0, TILE_W, TILE_H, 10);
      g.clip();
      g.drawImage(stills[(k + r * 3) % stills.length], x, 0, TILE_W, TILE_H);
      g.restore();
      g.beginPath();
      g.roundRect(x + 0.5, 0.5, TILE_W - 1, TILE_H - 1, 10);
      g.strokeStyle = 'rgba(255,255,255,0.16)';
      g.lineWidth = 1;
      g.stroke();
    }
    rows.push(c);
  }
  return { rows, period };
}

function drawWall(g, t) {
  const { rows, period } = title.wall;
  const pitch = TILE_H + TILE_GAP;
  const half = 780; // half the width the tilted wall has to cover
  g.save();
  g.translate(WIDTH / 2, HEIGHT / 2);
  g.rotate(WALL_TILT);
  rows.forEach((row, r) => {
    const y = (r - rows.length / 2) * pitch + TILE_GAP / 2;
    const speed = (r % 2 ? -1 : 1) * (16 + 7 * (r % 3)); // neighbouring rows drift opposite ways
    const shift = (((r * 137 + speed * t) % period) + period) % period;
    for (let x = -half - shift; x < half; x += period) g.drawImage(row, x, y, period, TILE_H);
  });
  g.restore();
}

// Darkens and tints the wall, deepest behind the title, with a vignette.
function makeShade() {
  const [c, g] = layer();
  g.fillStyle = 'rgba(7,7,13,0.58)';
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const tint = g.createLinearGradient(0, 0, WIDTH, HEIGHT);
  tint.addColorStop(0, 'rgba(187,154,247,0.18)');
  tint.addColorStop(1, 'rgba(125,207,255,0.12)');
  g.fillStyle = tint;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const pool = g.createRadialGradient(WIDTH / 2, 330, 160, WIDTH / 2, 340, 700);
  pool.addColorStop(0, 'rgba(5,5,10,0.72)');
  pool.addColorStop(1, 'rgba(5,5,10,0)');
  g.fillStyle = pool;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const vig = g.createRadialGradient(WIDTH / 2, HEIGHT / 2, 320, WIDTH / 2, HEIGHT / 2, 840);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.85)');
  g.fillStyle = vig;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  return c;
}

// The projector beam, from below the frame up to the screen.
function makeBeam() {
  const [c, g] = layer();
  const cx = WIDTH / 2;
  const grad = g.createLinearGradient(0, BEAM.bottom, 0, BEAM.top);
  grad.addColorStop(0, 'rgba(205,214,255,0.17)');
  grad.addColorStop(1, 'rgba(205,214,255,0.03)');
  g.fillStyle = grad;
  // Five narrowing layers, so the edges fade instead of cutting off.
  g.globalAlpha = 0.34;
  for (let k = 0; k < 5; k++) {
    const s = 1 - k * 0.07;
    g.beginPath();
    g.moveTo(cx - BEAM.bottomHalf * s, BEAM.bottom);
    g.lineTo(cx - BEAM.topHalf * s, BEAM.top);
    g.lineTo(cx + BEAM.topHalf * s, BEAM.top);
    g.lineTo(cx + BEAM.bottomHalf * s, BEAM.bottom);
    g.closePath();
    g.fill();
  }
  g.globalAlpha = 1;
  const lens = g.createRadialGradient(cx, HEIGHT + 20, 0, cx, HEIGHT + 20, 170);
  lens.addColorStop(0, 'rgba(215,222,255,0.35)');
  lens.addColorStop(1, 'rgba(215,222,255,0)');
  g.fillStyle = lens;
  g.fillRect(0, HEIGHT - 170, WIDTH, 170);
  return c;
}

function makeMote() {
  const [c, g] = layer(16, 16);
  const grad = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(235,240,255,1)');
  grad.addColorStop(1, 'rgba(235,240,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 16);
  return c;
}

const MOTES = (() => {
  const r = rng(2026);
  return Array.from({ length: 48 }, () => ({
    u: r() * 2 - 1, y0: r(), v: 0.03 + r() * 0.07, size: 3 + r() * 6, ph: r() * 6.283, tw: 1 + r() * 2.5,
  }));
})();

function drawDust(g, t) {
  for (const m of MOTES) {
    const p = (m.y0 + t * m.v) % 1;
    const y = BEAM.bottom - p * (BEAM.bottom - BEAM.top);
    if (y > HEIGHT + 8) continue;
    const half = lerp(BEAM.bottomHalf, BEAM.topHalf, p) * 0.9;
    const x = WIDTH / 2 + m.u * half + Math.sin(t * 0.7 + m.ph) * 6;
    g.globalAlpha = (0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * m.tw + m.ph))) * Math.sin(Math.PI * p);
    g.drawImage(title.mote, x - m.size / 2, y - m.size / 2, m.size, m.size);
  }
  g.globalAlpha = 1;
}

// The names, as numbered pills in playing order (the blueprint is 00).
// Shrinks to fit, and past that ends with "+N more".
function drawNames(g, names, top, bottom) {
  const maxRow = WIDTH - 140;
  const sizes = [[19, 40, 12], [16, 34, 10], [14, 30, 8]];
  let plan;
  for (const [size, h, gap] of sizes) {
    plan = pillRows(g, names, size, h, gap, maxRow);
    if (plan.rows.length * (h + gap) - gap <= bottom - top) break;
  }
  let { rows, size, h, gap } = plan;
  const fit = Math.max(1, Math.floor((bottom - top + gap) / (h + gap)));
  if (rows.length > fit) {
    // Too many to show: drop names until a "+N more" pill fits.
    for (let n = names.length - 1; n > 0; n--) {
      const more = { num: '', text: `+${names.length - n} more` };
      plan = pillRows(g, [...names.slice(0, n), more], size, h, gap, maxRow);
      if (plan.rows.length <= fit) break;
    }
    rows = plan.rows;
  }
  rows.forEach((row, ri) => {
    const width = row.reduce((a, p) => a + p.w, 0) + gap * (row.length - 1);
    let x = WIDTH / 2 - width / 2;
    const y = top + ri * (h + gap);
    for (const p of row) {
      g.beginPath();
      g.roundRect(x, y, p.w, h, h / 2);
      g.fillStyle = 'rgba(14,14,24,0.85)';
      g.fill();
      g.strokeStyle = p.dim ? 'rgba(255,255,255,0.35)' : 'rgba(187,154,247,0.5)';
      g.lineWidth = 1.5;
      g.setLineDash(p.dim ? [5, 5] : []);
      g.stroke();
      g.setLineDash([]);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      let tx = x + h * 0.45;
      if (p.num) {
        g.font = `700 ${size}px ${FONT}`;
        g.fillStyle = p.dim ? 'rgba(255,255,255,0.55)' : ACCENT2;
        g.fillText(p.num, tx, y + h / 2 + 1);
        tx += p.numW + size * 0.6;
      }
      g.font = `500 ${size}px ${FONT}`;
      g.fillStyle = p.num && !p.dim ? '#e6e9ff' : 'rgba(230,233,255,0.7)';
      g.fillText(p.text, tx, y + h / 2 + 1);
      x += p.w + gap;
    }
  });
  g.textBaseline = 'alphabetic';
}

function pillRows(g, names, size, h, gap, maxRow) {
  const pills = names.map(({ num, text: name, dim }) => {
    g.font = `700 ${size}px ${FONT}`;
    const numW = num ? g.measureText(num).width : 0;
    g.font = `500 ${size}px ${FONT}`;
    let text = name;
    while (g.measureText(text).width > 320 && text.length > 3) text = text.slice(0, -2) + '…';
    const w = h * 0.9 + (num ? numW + size * 0.6 : 0) + g.measureText(text).width;
    return { num, numW, text, w, dim };
  });
  const rows = [[]];
  let used = 0;
  for (const p of pills) {
    const row = rows[rows.length - 1];
    if (row.length && used + gap + p.w > maxRow) {
      rows.push([p]);
      used = p.w;
    } else {
      used += (row.length ? gap : 0) + p.w;
      row.push(p);
    }
  }
  return { rows, size, h, gap };
}

// The screen, the title and the names: everything that holds still.
function makeForeground(themes) {
  const [c, g] = layer();
  const takes = themes.filter((th) => !th.blueprint).length;
  const { x, y, w, h } = PANEL;
  const cx = WIDTH / 2;

  // The screen: dark glass lit from the beam, with a glowing edge.
  g.beginPath();
  g.roundRect(x, y, w, h, 16);
  g.fillStyle = 'rgba(9,9,17,0.8)';
  g.fill();
  const light = g.createRadialGradient(cx, y + h * 0.55, 30, cx, y + h * 0.55, 560);
  light.addColorStop(0, 'rgba(170,180,255,0.13)');
  light.addColorStop(1, 'rgba(170,180,255,0)');
  g.fillStyle = light;
  g.fill();
  const edge = g.createLinearGradient(x, 0, x + w, 0);
  edge.addColorStop(0, ACCENT);
  edge.addColorStop(1, ACCENT2);
  g.save();
  g.shadowColor = 'rgba(187,154,247,0.55)';
  g.shadowBlur = 36;
  g.strokeStyle = edge;
  g.lineWidth = 2;
  g.globalAlpha = 0.85;
  g.stroke();
  g.restore();
  // Corner brackets, like a viewfinder.
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  const o = 10;
  const L = 30;
  for (const [px, py, dx, dy] of [[x - o, y - o, 1, 1], [x + w + o, y - o, -1, 1], [x - o, y + h + o, 1, -1], [x + w + o, y + h + o, -1, -1]]) {
    g.beginPath();
    g.moveTo(px + dx * L, py);
    g.lineTo(px, py);
    g.lineTo(px, py + dy * L);
    g.stroke();
  }

  // The kicker, between two short rules.
  g.textAlign = 'center';
  g.font = `600 17px ${FONT}`;
  spaced(g, 6);
  const kicker = EVENT.toUpperCase();
  const kw = g.measureText(kicker).width;
  g.fillStyle = ACCENT2;
  g.fillText(kicker, cx + 3, y + 52);
  spaced(g, 0);
  g.strokeStyle = 'rgba(125,207,255,0.55)';
  g.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * (kw / 2 + 22), y + 46);
    g.lineTo(cx + s * (kw / 2 + 82), y + 46);
    g.stroke();
  }

  // The logo, with a split of colour behind it and a soft glow.
  const ly = y + 152;
  const lw = 620;
  g.globalAlpha = 0.6;
  drawOmarchyLogo(g, cx - 4, ly, lw, ACCENT2);
  drawOmarchyLogo(g, cx + 4, ly, lw, '#f7768e');
  g.globalAlpha = 1;
  g.save();
  g.shadowColor = 'rgba(187,154,247,0.9)';
  g.shadowBlur = 34;
  drawOmarchyLogo(g, cx, ly, lw, '#ffffff');
  g.restore();
  drawOmarchyLogo(g, cx, ly, lw, '#ffffff');

  // BUILD HOUR, in the accent gradient.
  g.font = `800 56px ${FONT}`;
  spaced(g, 14);
  const bw = g.measureText('BUILD HOUR').width;
  const grad = g.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
  grad.addColorStop(0, ACCENT);
  grad.addColorStop(1, ACCENT2);
  g.save();
  g.shadowColor = 'rgba(125,207,255,0.45)';
  g.shadowBlur = 20;
  g.fillStyle = grad;
  g.fillText('BUILD HOUR', cx + 7, y + 292);
  g.restore();
  spaced(g, 0);
  g.font = `400 23px ${FONT}`;
  g.fillStyle = 'rgba(192,202,245,0.9)';
  g.fillText(`The Classroom Challenge · ${takes} take${takes === 1 ? '' : 's'} on one scene`, cx, y + 336);

  // NOW SHOWING, and every team or solo builder in playing order.
  let n = 0;
  const names = themes.map((th) =>
    th.blueprint ? { num: '00', text: 'The blueprint', dim: true } : { num: String(++n).padStart(2, '0'), text: th.meta.team });
  if (names.length) {
    g.font = `700 14px ${FONT}`;
    spaced(g, 6);
    const nw = g.measureText('NOW SHOWING').width;
    g.fillStyle = 'rgba(187,154,247,0.95)';
    g.fillText('NOW SHOWING', cx + 3 + 9, y + h + 32);
    spaced(g, 0);
    g.fillStyle = '#f7768e';
    g.beginPath();
    g.arc(cx - nw / 2 - 6, y + h + 27, 5, 0, Math.PI * 2);
    g.fill();
    drawNames(g, names, y + h + 46, HEIGHT - 70);
  }
  return c;
}

function makeCredits() {
  const [c, g] = layer(WIDTH, 40);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `400 14px ${FONT}`;
  g.fillText('Format inspired by Clinton Jones (Pwnisher)  ·  Omarchy by David Heinemeier Hansson (DHH)', WIDTH / 2, 26);
  return c;
}

// Builds the layers and returns the card's first frame, the still the last
// scene flies into.
function makeTitle(themes) {
  title = {
    wall: makeWall(sceneStills(themes.some((th) => !th.blueprint) ? themes.filter((th) => !th.blueprint) : themes)),
    shade: makeShade(),
    beam: makeBeam(),
    mote: makeMote(),
    fg: makeForeground(themes),
    credits: makeCredits(),
  };
  const [c, g] = layer();
  drawTitle(g, 0);
  return c;
}

// The card at time t. `idle` drives the dust and the light sweep, so the
// "press Space" screen can stay alive while the wall holds still.
function drawTitle(g, t, { idle = t, credits = true } = {}) {
  g.save();
  const z = 1 + 0.035 * easeInOut(progress(t, 0, TITLE_SECONDS));
  g.translate(WIDTH / 2, HEIGHT / 2);
  g.scale(z, z);
  g.translate(-WIDTH / 2, -HEIGHT / 2);
  g.fillStyle = '#07070d';
  g.fillRect(0, 0, WIDTH, HEIGHT);
  drawWall(g, t);
  g.drawImage(title.shade, 0, 0, WIDTH, HEIGHT);
  g.globalAlpha = 0.88 + 0.12 * Math.sin(idle * 7.3) * Math.sin(idle * 3.1);
  g.drawImage(title.beam, 0, 0, WIDTH, HEIGHT);
  g.globalAlpha = 1;
  drawDust(g, idle);
  g.drawImage(title.fg, 0, 0, WIDTH, HEIGHT);
  // A slow band of light down the screen, twice a card.
  const p = (idle % (TITLE_SECONDS / 2)) / (TITLE_SECONDS / 2);
  const by = PANEL.y - 80 + p * (PANEL.h + 160);
  g.save();
  g.beginPath();
  g.roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  g.clip();
  const band = g.createLinearGradient(0, by - 50, 0, by + 50);
  band.addColorStop(0, 'rgba(200,210,255,0)');
  band.addColorStop(0.5, 'rgba(200,210,255,0.07)');
  band.addColorStop(1, 'rgba(200,210,255,0)');
  g.fillStyle = band;
  g.fillRect(PANEL.x, by - 50, PANEL.w, 100);
  g.restore();
  if (credits) g.drawImage(title.credits, 0, HEIGHT - 40, WIDTH, 40);
  g.restore();
}

// ---------------------------------------------------------------- loading

let themes = [];
let segments = []; // { kind: 'title' | 'theme', start, duration, theme? }
let total = 0;
let titleCard;

async function load() {
  const names = await themeList();
  if (!names.length) throw new Error('No themes yet. Copy themes/_example to themes/<team> and build one.');
  // Open with the blueprint, so everyone sees what each take starts from.
  if (withBlueprint) names.unshift('greybox');
  status.total = names.length;
  drawLoading(`Loading ${names.length} theme${names.length === 1 ? '' : 's'}…`, 0);

  // Load them all at once; the slowest decides how long this takes.
  const results = await Promise.all(
    names.map((name) =>
      withTimeout(loadTheme(name), LOAD_TIMEOUT, name)
        .then((theme) => {
          status.loaded++;
          if (name === 'greybox') {
            theme.blueprint = true;
            theme.meta = { team: 'The blueprint', members: ['every scene starts here'] };
          }
          drawLoading(`Loading themes: ${status.loaded} of ${names.length}`, status.loaded / names.length);
          return theme;
        })
        .catch((err) => {
          console.error(`[montage] skipping ${name}:`, err);
          status.skipped.push(`${name}: ${err.message}`);
          return null;
        }),
    ),
  );
  themes = results.filter(Boolean);
  if (!themes.length) throw new Error(`No theme could be loaded:\n${status.skipped.join('\n')}`);

  titleCard = makeTitle(themes);
  const titleShot = { openings: { [SCALE]: titleCard } }; // what the last scene flies into

  let t = 0;
  if (withTitle) {
    segments.push({ kind: 'title', start: t, duration: TITLE_SECONDS });
    t += TITLE_SECONDS;
  }
  themes.forEach((theme, i) => {
    const following = themes[i + 1] || (withTitle ? titleShot : themes[0]);
    segments.push({ kind: 'theme', start: t, duration: DURATION, theme, next: following });
    t += DURATION;
  });
  total = t;

  // Draw every opening shot now (the frame each scene flies into), so the
  // first pass through the montage doesn't hitch. Off screen, so the last
  // one doesn't flash up before the start screen.
  for (const theme of themes) renderFrame(fadeCtx, theme, 0, { credit: false, next: theme, scale: SCALE });
  status.duration = total;
  status.themes = themes.map((th) => th.name);
}

// ---------------------------------------------------------------- playback

function segmentAt(T) {
  T = ((T % total) + total) % total;
  let seg = segments[segments.length - 1];
  for (const s of segments) {
    if (T < s.start + s.duration) {
      seg = s;
      break;
    }
  }
  return { seg, t: T - seg.start };
}

// renderFrame paints the whole canvas, so a dissolve needs its own layer.
const fadeLayer = document.createElement('canvas');
fadeLayer.width = canvas.width;
fadeLayer.height = canvas.height;
const fadeCtx = fadeLayer.getContext('2d');
function renderTitleFade(t, seg) {
  const fade = progress(t, seg.duration - TITLE_FADE, seg.duration);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.globalAlpha = 1;
  drawTitle(ctx, t);
  if (fade > 0) {
    const first = segments.find((s) => s.kind === 'theme');
    renderFrame(fadeCtx, first.theme, 0, { credit: false, scale: SCALE });
    ctx.globalAlpha = fade;
    ctx.drawImage(fadeLayer, 0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  }
}

function draw(T) {
  const { seg, t } = segmentAt(T);
  if (seg.kind === 'title') renderTitleFade(t, seg);
  else renderFrame(ctx, seg.theme, t, { next: seg.next, scale: SCALE });
  return { seg, t };
}

const drawTimes = [];
function drawHud(seg, t, T) {
  const ms = drawTimes.reduce((a, b) => a + b, 0) / Math.max(1, drawTimes.length);
  const i = segments.indexOf(seg);
  ctx.save();
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(12, 12, 400, 74);
  ctx.fillStyle = '#fff';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  const name = seg.kind === 'title' ? 'title card' : `${seg.theme.meta.team} (${seg.theme.name})`;
  ctx.fillText(`${i + 1}/${segments.length}  ${name}`, 22, 34);
  ctx.fillText(`t=${t.toFixed(2)}s  montage ${T.toFixed(1)} / ${total.toFixed(1)}s`, 22, 54);
  ctx.fillStyle = ms > 12 ? '#ff6b6b' : ms > 8 ? '#ffd166' : '#8ce99a';
  ctx.fillText(`draw ${ms.toFixed(1)} ms per frame`, 22, 74);
  ctx.restore();
}

// Music, if the organiser has added a track.
async function findMusic() {
  for (const file of ['montage.mp3', 'montage.ogg', 'montage.m4a', 'montage.opus']) {
    const audio = new Audio(new URL(`../music/${file}`, import.meta.url).href);
    audio.loop = true;
    audio.preload = 'auto';
    const ok = await new Promise((resolve) => {
      audio.addEventListener('canplaythrough', () => resolve(true), { once: true });
      audio.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(false), 5000);
    });
    if (ok) return audio;
  }
  return null;
}

let started = false;
let paused = false;
let startAt = 0; // performance.now() when montage time was 0
let pausedAt = 0;
let music = null;
let musicChecked = false;

function now() {
  return paused ? pausedAt : (performance.now() - startAt) / 1000;
}

function seek(T) {
  T = ((T % total) + total) % total;
  startAt = performance.now() - T * 1000;
  pausedAt = T;
  if (music) music.currentTime = T % (music.duration || Infinity);
}

function start() {
  started = true;
  document.body.classList.add('playing');
  seek(0);
  if (music) music.play().catch(() => {});
  status.status = 'playing';
  requestAnimationFrame(frame);
}

function frame() {
  const T = now();
  const t0 = performance.now();
  const { seg, t } = draw(T % total);
  drawTimes.push(performance.now() - t0);
  if (drawTimes.length > 30) drawTimes.shift();
  if (hud) drawHud(seg, t, T % total);
  status.T = T % total;
  requestAnimationFrame(frame);
}

// Before playback: the title card, alive but holding still, with a prompt
// where the credits go. Starting picks up from exactly this frame.
function readyScreen() {
  const n = themes.filter((th) => !th.blueprint).length;
  const loop = `${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}`;
  const blueprint = themes.some((th) => th.blueprint) ? ' + blueprint' : '';
  const info = `${n} scene${n === 1 ? '' : 's'}${blueprint} · ${loop} loop · F for fullscreen`;
  const skipped = status.skipped.length ? `Skipped (failed to load): ${status.skipped.map((s) => s.split(':')[0]).join(', ')}` : '';
  const t0 = performance.now();
  const tick = () => {
    if (started) return;
    const idle = (performance.now() - t0) / 1000;
    // The music may still be loading; say so only once we know it's missing.
    const notes = [musicChecked && !music ? 'No music: see music/README.md' : '', skipped].filter(Boolean).join('  ·  ');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    drawTitle(ctx, 0, { idle, credits: false });
    drawPrompt(ctx, idle, info, notes);
    requestAnimationFrame(tick);
  };
  tick();
}

function drawPrompt(g, idle, info, notes) {
  const label = 'Press Space or click to start';
  g.font = `700 17px ${FONT}`;
  const w1 = g.measureText(label).width;
  g.font = `400 15px ${FONT}`;
  const w2 = g.measureText(info).width;
  const h = 40;
  const w = 22 + 16 + 12 + w1 + 30 + w2 + 22;
  const x = WIDTH / 2 - w / 2;
  const y = HEIGHT - 62;
  const pulse = 0.5 + 0.5 * Math.sin(idle * 3);
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, h / 2);
  g.fillStyle = 'rgba(12,12,22,0.92)';
  g.shadowColor = ACCENT;
  g.shadowBlur = 8 + 14 * pulse;
  g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = `rgba(187,154,247,${0.45 + 0.5 * pulse})`;
  g.lineWidth = 2;
  g.stroke();
  // A play triangle, then the label and the details.
  const px = x + 22;
  const py = y + h / 2;
  g.fillStyle = ACCENT2;
  g.beginPath();
  g.moveTo(px, py - 8);
  g.lineTo(px + 14, py);
  g.lineTo(px, py + 8);
  g.closePath();
  g.fill();
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = `700 17px ${FONT}`;
  g.fillStyle = '#ffffff';
  g.fillText(label, px + 16 + 12, py + 1);
  g.font = `400 15px ${FONT}`;
  g.fillStyle = 'rgba(192,202,245,0.75)';
  g.fillText(info, px + 16 + 12 + w1 + 30, py + 1);
  g.fillText('·', px + 16 + 12 + w1 + 11, py + 1);
  if (notes) {
    g.textAlign = 'center';
    g.font = `400 12px ${FONT}`;
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fillText(notes, WIDTH / 2, HEIGHT - 9);
  }
  g.restore();
}

// ---------------------------------------------------------------- go

try {
  await load();
  if (exportMode) {
    // engine/export.py calls these. Frame k of a video is time k / fps.
    window.buildHourExport = {
      duration: total,
      frame(T, type = 'image/jpeg', quality = 0.95) {
        draw(T);
        return canvas.toDataURL(type, quality);
      },
    };
    status.status = 'ready';
  } else {
    if (params.get('autostart') === '1') {
      music = await findMusic();
      musicChecked = true;
      start();
    } else {
      // Show the start screen straight away and find the music meanwhile.
      // If someone starts before it arrives, it joins in at the right spot.
      status.status = 'ready';
      readyScreen();
      findMusic().then((found) => {
        music = found;
        musicChecked = true;
        if (music && started && !paused) {
          music.currentTime = now() % (music.duration || Infinity);
          music.play().catch(() => {});
        }
      });
    }
  }
} catch (err) {
  console.error(err);
  showError(err.message);
}

addEventListener('click', () => {
  if (!started && status.status === 'ready' && !exportMode) start();
});

addEventListener('keydown', (e) => {
  if (exportMode || status.status === 'error' || status.status === 'loading') return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'f') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  } else if (key === ' ') {
    if (!started) start();
    else if (paused) {
      paused = false;
      startAt = performance.now() - pausedAt * 1000;
      if (music) music.play().catch(() => {});
    } else {
      pausedAt = now();
      paused = true;
      if (music) music.pause();
    }
  } else if (!started) {
    return;
  } else if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const { seg } = segmentAt(now());
    const i = segments.indexOf(seg);
    const target = segments[(i + (key === 'ArrowRight' ? 1 : -1) + segments.length) % segments.length];
    seek(target.start);
  } else if (key === 'r') {
    seek(0);
  } else if (key === 'h') {
    hud = !hud;
  } else return;
  e.preventDefault();
});
