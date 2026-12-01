// player.js: runs one theme in index.html. READ-ONLY FOR TEAMS.
//
// URL options:
//   ?theme=<folder>   which theme to play (default: _example; "greybox" = blueprint only)
//   &guides=1         draw the fixed positions on top of your art
//   &hud=1            show time, beat, pose and draw time in the corner
//   &t=5.2            freeze on one moment (handy for screenshots)
//   &once=1           play once and hold the last frame (default: loop seamlessly)
//   &bench=1          time how long 150 frames take to draw and log the result
//                     (check.sh uses this)
//
// Keys while previewing: Space pause, ← → step 0.1s, R restart, G guides, H hud.
//
// For automated checks, window.buildHour reports
// { status: 'loading' | 'playing' | 'done' | 'error', t, errors }, also
// mirrored as <html data-status="..." data-errors="N">.

import { loadTheme, renderFrame } from './engine.js';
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
try {
  theme = await loadTheme(themeName);
  document.title = `${theme.meta.team} · Omarchy Build Hour`;
} catch (err) {
  console.error(err);
  showError(`Could not load theme "${themeName}": ${err.message}`);
  theme = await loadTheme('greybox');
}

// Benchmark: draw 150 frames spread over the scene as fast as possible, with
// the real clock, and log the times. check.sh reads the BENCH line.
if (params.get('bench') === '1') {
  const times = [];
  for (let i = 0; i < 150; i++) {
    const t0 = performance.now();
    renderFrame(ctx, theme, (i * 0.1) % 15);
    ctx.getImageData(0, 0, 1, 1); // wait for the drawing to really finish
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const r = { median: times[75], p95: times[142], max: times[149] };
  for (const k in r) r[k] = Math.round(r[k] * 10) / 10;
  console.log(`BENCH median=${r.median} p95=${r.p95} max=${r.max}`);
  status.bench = r;
}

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
requestAnimationFrame(frame);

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
