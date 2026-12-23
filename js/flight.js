// LUMI's flight over the home screen: a slow, endless trip around the glass.
import { $, lumi, esc } from './ui.js';
import { view } from './screens.js';

const SIZE = 128;           // the LUMI picture; the body itself is about 78 px wide
const ONE_WAY = 9;          // seconds from one side of the glass to the other
// Centre of LUMI in stage coordinates. The route goes down one side, under the
// amount and up the other side, so the number in the glass stays readable.
const ROUTE = [[40, 70], [42, 160], [84, 246], [172, 266], [262, 246], [304, 160], [306, 62]];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function routePoint(u) {
  const n = ROUTE.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i;
  const p = [i - 1, i, i + 1, i + 2].map((k) => ROUTE[Math.min(n, Math.max(0, k))]);
  // Catmull-Rom: a smooth curve through all the points.
  return [0, 1].map((a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t
    + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t
    + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3));
}

/** 0 → 1 → 0 … at an even pace, with soft turns and no stops at the ends. */
const thereAndBack = (t) => 0.5 - Math.asin(0.95 * Math.cos(t * Math.PI)) / Math.asin(0.95) / 2;

let time = 0, pos = null, tilt = 0, last = 0, frame = 0, shown = '';

/** Where LUMI wants to be now: on the route, or next to the drink level. */
function target() {
  if (view.poked && pos) return pos;                 // tapped: stops and says hi
  if (view.lumi !== 'idle') return [36, view.levelY[view.lumi] + SIZE / 2];
  return routePoint(calm.matches ? 0 : thereAndBack(time / ONE_WAY));
}

function place() {
  const fly = $('#fly'), say = $('#say');
  if (!fly) return;
  const bob = calm.matches ? 0 : Math.sin(performance.now() / 540) * 4;
  const x = pos[0] - SIZE / 2, y = pos[1] - SIZE / 2 + bob;
  fly.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
  if (!view.bubble) return;
  const w = say.offsetWidth, watching = view.lumi === 'watch';
  const left = watching ? x + 92 : pos[0] - w / 2, top = watching ? y - 10 : y - 24;
  say.style.transform = `translate(${Math.min(352 - w, Math.max(8, left))}px, ${Math.max(-36, top)}px)`;
}

function step(now) {
  frame = 0;
  if (!$('#fly')) return;
  const dt = Math.min(0.25, Math.max(0, now - last) / 1000);
  last = now;
  if (view.lumi === 'idle') time += dt;
  const to = target(), ease = 1 - Math.exp(-dt * 4), from = pos;
  pos = [0, 1].map((a) => from[a] + (to[a] - from[a]) * ease);
  const speed = dt ? (pos[0] - from[0]) / dt : 0;
  tilt += (Math.max(-12, Math.min(12, speed * 0.14)) - tilt) * ease;
  place();
  if (!calm.matches) frame = requestAnimationFrame(step);
}

/** Call after the home screen or LUMI's mood changes. */
export function updateFlight() {
  const fly = $('#fly');
  if (!fly) { shown = ''; return; }
  const mood = view.lumi === 'happy' ? 'happy' : 'calm', key = `${mood}|${view.bubble}`;
  if (key !== shown || !fly.firstChild) {
    fly.innerHTML = `${lumi({ mood })}<i class="hit"></i>`;
    $('#say').textContent = view.bubble;
    $('#say').className = `speech ${view.lumi}`;
    $('#say').hidden = !view.bubble;
    shown = key;
  }
  if (!pos || calm.matches) pos = target();
  place();
  if (!frame && !calm.matches) { last = performance.now(); frame = requestAnimationFrame(step); }
}
