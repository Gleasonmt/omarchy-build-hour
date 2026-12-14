// player.js: runs one theme in index.html. READ-ONLY FOR TEAMS.
//
// URL options:
//   ?theme=<folder>   which theme to play (default: _example; "greybox" = blueprint only)
//   &guides=1         draw the fixed positions on top of your art
//   &hud=1            show time, beat, pose and draw time in the corner
//   &t=5.2            freeze on one moment (handy for screenshots)
//   &once=1           play once and hold the last frame (default: loop seamlessly)
//   &check=1          don't play; wait for check.sh to call window.buildHourCheck()
//
// Keys while previewing: Space pause, ← → step 0.1s, R restart, G guides, H hud.
//
// For automated checks, window.buildHour reports
// { status: 'loading' | 'playing' | 'done' | 'error', t, errors }, also
// mirrored as <html data-status="..." data-errors="N">.

import { loadTheme, renderFrame, SCENE_ORDER } from './engine.js';
import { DURATION } from './layout.js';

const params = new URLSearchParams(location.search);
const themeName = params.get('theme') || '_example';
const frozenT = params.has('t') ? Number(params.get('t')) : null;
const once = params.get('once') === '1';
let guides = params.get('guides') === '1';
let hud = params.get('hud') === '1';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const status = (window.buildHour = { theme: themeName, status: 'loading', t: 0, errors: [] });

function showError(msg) {
  status.status = 'error';
  status.errors.push(msg);
  const el = document.getElementById('error');
  el.textContent = msg;
  el.hidden = false;
}

let theme;
const loadStart = performance.now();
try {
  theme = await loadTheme(themeName);
  document.title = `${theme.meta.team} · Omarchy Build Hour`;
} catch (err) {
  console.error(err);
  showError(`Could not load theme "${themeName}": ${err.message}`);
  theme = await loadTheme('greybox');
}
status.loadSeconds = Math.round((performance.now() - loadStart) / 100) / 10;

// Looping is seamless: the last frame of the scene is its own first frame
// (see "the loop" in engine.js), so it wraps straight round with no pause.
let start = performance.now();
let paused = frozenT !== null;
let pausedAt = frozenT ?? 0;

function currentTime(now) {
  if (paused) return pausedAt;
  const elapsed = (now - start) / 1000;
  if (once) return Math.min(elapsed, DURATION);
  if (elapsed >= DURATION) {
    start += Math.floor(elapsed / DURATION) * DURATION * 1000;
    return (now - start) / 1000;
  }
  return elapsed;
}

// How long the theme takes to draw a frame, averaged over the last 30 frames.
// Under ~8 ms here leaves room for slower laptops to keep 60 fps.
const drawTimes = [];
function drawMs() {
  return drawTimes.reduce((a, b) => a + b, 0) / Math.max(1, drawTimes.length);
}

function drawHud(s) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(12, 12, 330, 74);
  ctx.fillStyle = '#fff';
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillText(`t=${s.t.toFixed(2)}s  beat=${s.beat.name} (${s.beat.p.toFixed(2)})  ${s.scene}`, 22, 34);
  ctx.fillText(`char ${s.char.pose} p=${s.char.p.toFixed(2)} x=${s.char.x.toFixed(0)} y=${s.char.y}`, 22, 54);
  const ms = drawMs();
  ctx.fillStyle = ms > 12 ? '#ff6b6b' : ms > 8 ? '#ffd166' : '#8ce99a';
  // A headless screenshot freezes the clock, so the time reads 0 there.
  ctx.fillText(ms > 0 ? `draw ${ms.toFixed(1)} ms per frame (aim for under 8)` : 'draw time: not measured here (use ./check.sh)', 22, 74);
  ctx.restore();
}

function frame(now) {
  const t = currentTime(now);
  const t0 = performance.now();
  const s = renderFrame(ctx, theme, t, { guides });
  drawTimes.push(performance.now() - t0);
  if (drawTimes.length > 30) drawTimes.shift();
  if (hud) drawHud(s);
  status.t = t;
  status.errors = [...new Set([...status.errors, ...theme.errors])];
  if (status.status !== 'error') status.status = t >= DURATION ? 'done' : 'playing';
  // Mirrored on <html data-status> so headless checks can read it from the DOM.
  document.documentElement.dataset.status = status.status;
  document.documentElement.dataset.errors = status.errors.length;
  requestAnimationFrame(frame);
}
if (params.get('check') === '1') {
  // check.sh mode: no playback. check.py waits for status 'ready', then calls
  // window.buildHourCheck(), which does everything with the real clock, after
  // the theme (and all its images) have finished loading.
  window.buildHourCheck = (times) => runCheck(times);
  if (status.status !== 'error') status.status = 'ready';
  document.documentElement.dataset.status = status.status;
} else {
  requestAnimationFrame(frame);
}

// Pixels of the canvas, for comparing frames.
function pixels() {
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

// How many pixels differ noticeably between two frames.
function countDiff(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) n++;
  }
  return n;
}

// True if a frame is (almost) one flat colour: nothing was drawn.
function looksBlank(px) {
  let sum = 0;
  let sq = 0;
  let n = 0;
  for (let i = 0; i < px.length; i += 4 * 37) {
    const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
    sum += l;
    sq += l * l;
    n++;
  }
  const mean = sum / n;
  return Math.sqrt(Math.max(0, sq / n - mean * mean)) < 3;
}

// Close-ups of the character: three rows that show how it moves.
const CHARACTER_TIMES = [
  [1.0, 1.08, 1.16, 1.24, 1.32, 1.4], // running, one moment after another
  [3.8, 4.2, 4.7, 5.1, 5.6, 5.9], // stopping, opening the door, going in
  [7.8, 7.95, 8.1, 8.25, 9.8, 10.4], // walking to the seat, sitting down
];
function characterSheet() {
  const size = 280;
  const sheet = document.createElement('canvas');
  sheet.width = size * 6;
  sheet.height = size * 3;
  const c = sheet.getContext('2d');
  c.font = '16px monospace';
  CHARACTER_TIMES.forEach((row, j) => row.forEach((t, i) => {
    const s = renderFrame(ctx, theme, t, { credit: false });
    const h = s.scene === 'exterior' ? 130 : 160;
    const view = h * 1.7 * s.camera.zoom;
    const cx = (s.char.x - s.camera.x) * s.camera.zoom + canvas.width / 2;
    const cy = (s.char.y - h * 0.6 - s.camera.y) * s.camera.zoom + canvas.height / 2;
    c.drawImage(canvas, cx - view / 2, cy - view / 2, view, view, i * size, j * size, size - 4, size - 4);
    c.fillStyle = '#000';
    c.fillRect(i * size, j * size, 120, 22);
    c.fillStyle = '#fff';
    c.fillText(`${t}s ${s.char.pose}`, i * size + 5, j * size + 16);
  }));
  return sheet.toDataURL('image/png');
}

function runCheck(times) {
  const result = { loadSeconds: status.loadSeconds, errors: [], blank: [], unstable: [], missing: [], shots: {} };

  // Draw functions the theme leaves out (the grey-box is drawn instead).
  if (themeName !== 'greybox') {
    const required = new Set([...SCENE_ORDER.exterior, ...SCENE_ORDER.classroom]);
    required.delete('drawForeground');
    for (const fn of required) if (typeof theme.module[fn] !== 'function') result.missing.push(fn);
  }

  // Speed: 150 frames spread over the scene, real clock.
  const times150 = [];
  for (let i = 0; i < 150; i++) {
    const t0 = performance.now();
    renderFrame(ctx, theme, (i * 0.1) % 15);
    ctx.getImageData(0, 0, 1, 1); // wait for the drawing to really finish
    times150.push(performance.now() - t0);
  }
  const sorted = [...times150].sort((a, b) => a - b);
  result.speed = { median: sorted[75], p95: sorted[142], max: sorted[149] };
  for (const k in result.speed) result.speed[k] = Math.round(result.speed[k] * 10) / 10;
  drawTimes.splice(0, drawTimes.length, ...times150.slice(-30));

  // The same moment must look the same every time it's drawn, even with other
  // moments drawn in between (the montage and the loop depend on it).
  for (const t of [2, 5, 8.5, 12]) {
    renderFrame(ctx, theme, t);
    const a = pixels();
    renderFrame(ctx, theme, t + 1.3);
    renderFrame(ctx, theme, t);
    if (countDiff(a, pixels()) > canvas.width * canvas.height * 0.002) result.unstable.push(t);
  }

  // Screenshots, with the HUD on top so they show the time and pose.
  for (const t of times) {
    renderFrame(ctx, theme, t, { credit: false }); // the credit tag isn't the theme's
    if (looksBlank(pixels())) result.blank.push(t);
    const s = renderFrame(ctx, theme, t);
    drawHud(s);
    result.shots[t] = canvas.toDataURL('image/png');
  }
  result.character = characterSheet();
  result.errors = [...new Set([...status.errors, ...theme.errors])];
  return result;
}

addEventListener('keydown', (e) => {
  const now = performance.now();
  if (e.key === ' ') {
    if (paused) start = now - pausedAt * 1000;
    else pausedAt = currentTime(now);
    paused = !paused;
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    pausedAt = Math.max(0, Math.min(DURATION, (paused ? pausedAt : currentTime(now)) + (e.key === 'ArrowRight' ? 0.1 : -0.1)));
    paused = true;
  } else if (e.key === 'r' || e.key === 'R') {
    start = now;
    paused = false;
  } else if (e.key === 'g' || e.key === 'G') {
    guides = !guides;
  } else if (e.key === 'h' || e.key === 'H') {
    hud = !hud;
  } else return;
  e.preventDefault();
});
