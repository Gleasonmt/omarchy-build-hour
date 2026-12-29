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
import { progress, easeInOut } from './timeline.js';

const EVENT = 'DFW Omarchy Meetup';
// 7.5 s is three bars at 96 BPM, so a 96 BPM track stays on the beat at
// every cut (each scene is 15 s, six bars).
const TITLE_SECONDS = 7.5;
const TITLE_FADE = 1.0; // the title card dissolves into the first scene
const LOAD_TIMEOUT = 90; // seconds per theme before it is skipped

const params = new URLSearchParams(location.search);
const exportMode = params.get('export') === '1';
const withTitle = params.get('title') !== '0';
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

// The title card, drawn once. Its still image is also what the last scene
// flies into, so the montage loops straight back round.
function makeTitleCard(themes) {
  const c = document.createElement('canvas');
  c.width = Math.round(WIDTH * SCALE);
  c.height = Math.round(HEIGHT * SCALE);
  const g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  const bg = g.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, 40, WIDTH / 2, HEIGHT / 2, WIDTH * 0.7);
  bg.addColorStop(0, '#1c1c26');
  bg.addColorStop(1, '#060609');
  g.fillStyle = bg;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  // A faint projector-screen frame, a nod to the scene.
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 2;
  g.strokeRect(160, 120, WIDTH - 320, 330);

  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.font = `500 18px ${FONT}`;
  g.fillText(EVENT.toUpperCase(), WIDTH / 2, 170);
  drawOmarchyLogo(g, WIDTH / 2, 265, 520, '#ffffff');
  g.fillStyle = '#ffffff';
  g.font = `700 44px ${FONT}`;
  g.fillText('BUILD HOUR', WIDTH / 2, 390);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = `400 24px ${FONT}`;
  g.fillText(`The Classroom Challenge · ${themes.length} take${themes.length === 1 ? '' : 's'} on one scene`, WIDTH / 2, 430);

  // Every team or solo builder, in playing order, if they fit.
  const names = themes.map((t) => t.meta.team);
  if (names.length && names.length <= 30) {
    const cols = names.length <= 6 ? names.length : names.length <= 12 ? 4 : 5;
    const rows = Math.ceil(names.length / cols);
    const cellW = Math.min(240, (WIDTH - 160) / cols);
    const size = rows > 4 ? 15 : 18;
    g.font = `500 ${size}px ${FONT}`;
    g.fillStyle = 'rgba(255,255,255,0.85)';
    names.forEach((name, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, names.length - row * cols);
      const col = i % cols;
      const x = WIDTH / 2 + (col - (inRow - 1) / 2) * cellW;
      const y = 510 + row * (size + 14);
      let text = name;
      while (g.measureText(text).width > cellW - 16 && text.length > 3) text = text.slice(0, -2) + '…';
      g.fillText(text, x, y);
    });
  }

  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `400 15px ${FONT}`;
  g.fillText('Format inspired by Clinton Jones (Pwnisher)  ·  Omarchy by David Heinemeier Hansson (DHH)', WIDTH / 2, HEIGHT - 40);
  return c;
}

// ---------------------------------------------------------------- loading

let themes = [];
let segments = []; // { kind: 'title' | 'theme', start, duration, theme? }
let total = 0;
let titleCard;

async function load() {
  const names = await themeList();
  status.total = names.length;
  if (!names.length) throw new Error('No themes yet. Copy themes/_example to themes/<team> and build one.');
  drawLoading(`Loading ${names.length} theme${names.length === 1 ? '' : 's'}…`, 0);

  // Load them all at once; the slowest decides how long this takes.
  const results = await Promise.all(
    names.map((name) =>
      withTimeout(loadTheme(name), LOAD_TIMEOUT, name)
        .then((theme) => {
          status.loaded++;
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

  titleCard = makeTitleCard(themes);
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
  // first pass through the montage doesn't hitch.
  for (const theme of themes) renderFrame(ctx, theme, 0, { credit: false, next: theme, scale: SCALE });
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
  const z = 1 + 0.035 * easeInOut(progress(t, 0, seg.duration));
  ctx.drawImage(titleCard, (WIDTH - WIDTH * z) / 2, (HEIGHT - HEIGHT * z) / 2, WIDTH * z, HEIGHT * z);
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

function readyScreen() {
  const skipped = status.skipped.length ? `\nSkipped (failed to load): ${status.skipped.map((s) => s.split(':')[0]).join(', ')}` : '';
  const mins = Math.floor(total / 60);
  const secs = Math.round(total % 60);
  drawLoading(
    `${themes.length} scene${themes.length === 1 ? '' : 's'} ready · ${mins}:${String(secs).padStart(2, '0')} per loop`,
    null,
    `Press Space or click to start · F for fullscreen${music ? '' : '\n(no music: see music/README.md)'}${skipped}`,
  );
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
    music = await findMusic();
    if (params.get('autostart') === '1') start();
    else {
      status.status = 'ready';
      readyScreen();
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
