// The glass on the home screen: liquid layers, the scale on the right and the ml callouts.
// All numbers are in the 360-wide design space; y = 0 is the top of the glass.
import { img, comma, spaced, esc } from './ui.js';

const BOTTOM = 318.6;
const FULL = 267.9;              // height of the liquid at the goal
const INNER = 'M16.6 8H230.25L209.419 288.687C207.094 308.633 196.249 318.6 176.882 318.6H69.974C50.607 318.6 39.761 308.633 37.436 288.687Z';
const OUTER = 'M9.9 7.6L32.2 295.7C34.7 316.1 46.3 326.3 66.9 326.3H180.9C201.5 326.3 213.1 316.1 215.6 295.7L237.9 7.6Z';

/** Pixels per ml: the goal line keeps its place up to 2 000 ml, then rises, then the scale shrinks. */
export function scaleFor(goal, total) {
  const k = goal <= 2000 ? FULL / goal : Math.min(FULL / 2000, 295 / goal);
  return Math.min(k, 302 / Math.max(total, 1));
}

const isDark = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 115;
};

export function geometry(layers, goal) {
  const total = layers.reduce((s, l) => s + l.ml, 0);
  const k = scaleFor(goal, total);
  let ml = 0;
  const bands = layers.map((l) => {
    const bottom = BOTTOM - ml * k;
    ml += l.ml;
    return { ...l, bottom, top: BOTTOM - ml * k };
  });
  const level = BOTTOM - total * k;
  return { total, bands, level, goalY: BOTTOM - goal * k, amountY: Math.min(109, Math.max(14, level - 98)) };
}

export function liquidSvg({ bands, level }) {
  if (!bands.length) return '';
  const pure = bands.every((b) => b.drink.id === 'water');
  const half = Math.max(0, (95.15 - (level - 117.7) * 0.0716));
  const rects = [...bands].reverse().map((b) =>
    `<rect x="0" width="248" y="${b.top.toFixed(2)}" height="${(BOTTOM + 8 - b.top).toFixed(2)}" fill="${pure ? 'url(#pure)' : b.drink.color}"/>`).join('');
  return `<svg class="liquid" viewBox="0 0 247.8 333.94" aria-hidden="true">
    <defs><clipPath id="cup"><path d="${pure ? OUTER : INNER}"/></clipPath>
    <linearGradient id="pure" x1="0" x2="0" y1="${level}" y2="326.3" gradientUnits="userSpaceOnUse"><stop stop-color="#A3EDFF"/><stop offset="1" stop-color="#40BCFF"/></linearGradient></defs>
    <g clip-path="url(#cup)">${rects}<ellipse cx="123.6" cy="${level.toFixed(2)}" rx="${half.toFixed(2)}" ry="5" fill="${pure ? '#BFF5FF' : '#fff'}" fill-opacity="${pure ? 1 : 0.55}"/></g></svg>`;
}

const px = (n) => `${n.toFixed(1)}px`;

function scaleHtml({ bands, goalY, total }, goal) {
  let out = '<i class="scale-line"></i>', lastY = Infinity;
  bands.forEach((b) => {
    const name = b.drink.name, c = b.drink.id === 'water' ? '#ADE2FF' : b.drink.color;
    out += b.drink.id === 'water'
      ? `<i class="tick" style="top:${px(b.top - 1)};background:${c}"></i>`
      : `<i class="tick bracket" style="top:${px(b.top - 1)};height:${px(b.bottom - b.top + 1)};border-color:${c}"></i>`;
    if (lastY - b.top >= 17) {
      out += `<span class="tick-label ${name.length > 7 ? 'long' : ''}" style="top:${px(b.top - 20)};color:${b.drink.label || c}">${esc(name)}</span>`;
      lastY = b.top;
    }
  });
  const clash = total && Math.abs(lastY - goalY) < 15;
  return out + (clash ? '' : `<span class="goal-label" style="top:${px(goalY - 16)}">${total ? `${goal} ml` : 'Goal'}</span>`);
}

function calloutsHtml({ bands, goalY }, goal) {
  let limit = Infinity, out = '';
  bands.forEach((b) => {
    const mid = (b.top + b.bottom) / 2, y = Math.min(mid, limit);
    if (y - goalY < 44) return;
    limit = y - 31;
    const x = 206.5 - (mid - 184.7) * 0.0743;
    out += `<i class="call-line" style="left:${px(x)};width:${px(264 - x)};top:${px(mid)};--c:${b.drink.color}"></i>
      ${img('callout-dot', 'call-dot', `left:${px(x - 3.5)};top:${px(mid - 3.5)}`)}
      <span class="pill" style="top:${px(y - 14.7)};--c:${b.drink.color}">${spaced(b.ml)} ml</span>`;
  });
  return `${out}<span class="pill goal" style="top:${px(goalY - 15.3)};--c:#40BCFF">${spaced(goal)} ml</span><span class="call-goal" style="top:${px(goalY + 19)}">Goal</span>`;
}

export function glassHtml(layers, goal, callouts) {
  const g = geometry(layers, goal);
  const topDrink = g.bands[g.bands.length - 1]?.drink;
  const light = topDrink && g.level < g.amountY + 45 && isDark(topDrink.color);
  const left = Math.max(0, goal - g.total), pct = Math.round((g.total / goal) * 100);
  return `
    ${img('glass-shadow', 'glass-shadow')}
    <button class="glass" data-act="callouts" aria-label="${comma(g.total)} of ${comma(goal)} ml. Show how much of each drink">${liquidSvg(g)}${img('glass')}</button>
    ${img('goal-line', 'goal-line', `top:${px(g.goalY - 0.8)}`)}
    <div aria-hidden="true">${callouts ? calloutsHtml(g, goal) : scaleHtml(g, goal)}</div>
    <div class="amount ${light ? 'light' : ''}" style="top:${px(g.amountY)}"><b>${comma(g.total)}</b><span>of ${comma(goal)} ml</span></div>
    <p class="progress">${left ? `${pct}% · ${comma(left)} ml left` : `${pct}% · goal reached`}</p>`;
}
