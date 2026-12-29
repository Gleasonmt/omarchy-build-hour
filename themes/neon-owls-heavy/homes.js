// homes.js: the people who live in the tower. Each lit window is a small
// painted loop laid over the same window in the building picture. Some rooms
// are dark until the noise outside wakes them up.

import { clamp } from '../../engine/helpers.js';
import { unpack, light, soft, pulse } from './cast.js';

let H, sheets, lamp;

export async function setupHomes({ loadImage, loadJSON }) {
  H = await loadJSON('img/homes.json');
  sheets = await Promise.all(Array.from({ length: H.sheets }, (_, i) => loadImage(`img/homes-${i}.webp`).then(unpack)));
  // The light each room throws on the wall around it.
  lamp = Object.fromEntries(Object.entries({ c: '255,226,170', o: '255,140,50', y: '255,214,90', p: '255,130,160', v: '170,80,255', g: '150,220,110', c2: '70,235,255' }).map(([k, rgb]) => [k, light(rgb, 160)]));
}

export function drawHomes(ctx, s) {
  const t = s.t, top = s.camera.y - 360 / s.camera.zoom, left = s.camera.x - 640 / s.camera.zoom, right = s.camera.x + 640 / s.camera.zoom;
  for (const w of H.w) {
    const [x, y, ww, hh] = w.b, a = t - w.t;
    if (a < 0 || y + hh < top || x > right || x + ww < left) continue;
    const [[q, sx, sy, sw, sh], g] = w.d[Math.min(w.d.length - 1, Math.floor(a * H.fps + 1e-6))];
    const on = w.t > 0 ? clamp(a / 0.03) * (1 - 0.8 * pulse(a, 0.05, 0.07, 0.09, 0.12)) : 1; // a light being switched on
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = on; ctx.drawImage(sheets[q], sx, sy, sw, sh, x, y, ww, hh);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp((w.n === 'plants' ? 0.12 : 0.2) * (1 + (g - 1) * 4)) * on;
    soft(ctx, lamp[w.c], x - ww * 0.35, y - hh * 0.55, ww * 1.7, hh * 2.1);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
