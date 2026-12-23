// App state, persistence and everything derived from the drink log.
import { DRINKS, EXTRA_DRINKS, CUSTOM_COLORS } from './data.js';

const params = new URLSearchParams(location.search);
export const DEMO = params.has('demo');
const KEY = DEMO ? 'lumi.demo' : 'lumi.v1';

/* ---------- dates ---------- */
const fixed = DEMO && params.get('date'); // ?demo&date=2026-11-30 shows the app on that day
export function now() {
  const d = new Date();
  if (fixed) {
    const [y, m, day] = fixed.split('-').map(Number);
    d.setFullYear(y, m - 1, day);
  }
  return d;
}
const p2 = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => dayKey(now());
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const shiftDay = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const hhmm = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

/* ---------- state ---------- */
const defaults = () => ({
  onboarded: false,
  coached: false,
  goal: 2000,
  portion: 250,
  selected: 'water',
  entries: [],      // { day: 'YYYY-MM-DD', time: 'HH:MM', drink, ml }
  dayGoal: {},      // goal that was in force on each day with entries
  custom: [],
  rewarded: null,   // last day the "Goal reached" card was shown
  reminders: { on: false, every: 2, from: '22:00', to: '08:00' },
  premium: null,    // { plan, renews }
  look: { color: 'ice', hat: null, glasses: null },
  theme: 'light',
});

function load() {
  if (DEMO) return demoState();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const base = defaults();
    return saved ? { ...base, ...saved, reminders: { ...base.reminders, ...saved.reminders }, look: { ...base.look, ...saved.look } } : base;
  } catch {
    return defaults();
  }
}

export const state = load();

export function save(patch = {}) {
  Object.assign(state, patch);
  if (DEMO) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep working in memory */ }
}

/* ---------- drinks ---------- */
export const allDrinks = () => [...DRINKS, ...EXTRA_DRINKS, ...state.custom];
export const drink = (id) => allDrinks().find((d) => d.id === id) || DRINKS[0];

export function addCustomDrink(name) {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!clean) return null;
  const same = allDrinks().find((d) => d.name.toLowerCase() === clean.toLowerCase());
  if (same) return same;
  const [color, ring] = CUSTOM_COLORS[state.custom.length % CUSTOM_COLORS.length];
  const made = { id: `custom-${Date.now().toString(36)}`, name: clean, color, ring, custom: true };
  save({ custom: [...state.custom, made] });
  return made;
}

export function recentDrinks() {
  const ids = [];
  for (let i = state.entries.length - 1; i >= 0 && ids.length < 4; i--) {
    const id = state.entries[i].drink;
    if (!drink(id).solid && !ids.includes(id)) ids.push(id);
  }
  for (const id of ['matcha', 'cocoa', 'kefir', 'lemonade']) if (ids.length < 4 && !ids.includes(id)) ids.push(id);
  return ids.map(drink);
}

/* ---------- log ---------- */
export function addEntry(drinkId, ml) {
  const day = today();
  state.entries.push({ day, time: hhmm(now()), drink: drinkId, ml });
  state.dayGoal[day] = state.goal;
  save();
}
export function removeEntry(entry) {
  save({ entries: state.entries.filter((e) => e !== entry) });
}
export function setGoal(goal) {
  if (total(today())) state.dayGoal[today()] = goal;
  save({ goal });
}

const sum = (list) => list.reduce((s, e) => s + e.ml, 0);
export const entriesOf = (day) => state.entries.filter((e) => e.day === day);
export const total = (day) => sum(entriesOf(day));
export const goalOf = (day) => (day === today() ? state.goal : state.dayGoal[day] || state.goal);
export const reached = (day) => total(day) >= goalOf(day);

/** Per-drink totals, in the order the drinks first appear. */
export function byDrink(entries) {
  const map = new Map();
  for (const e of entries) map.set(e.drink, (map.get(e.drink) || 0) + e.ml);
  return [...map].map(([id, ml]) => ({ drink: drink(id), ml }));
}

/** Glass layers from the bottom up; neighbours of the same drink are merged. */
export function layers(day) {
  const out = [];
  for (const e of entriesOf(day)) {
    const last = out[out.length - 1];
    if (last && last.drink.id === e.drink) last.ml += e.ml;
    else out.push({ drink: drink(e.drink), ml: e.ml });
  }
  return out;
}

/** Current goal streak. An unfinished today does not break it. */
export function streakDays() {
  const days = [];
  let k = today();
  if (reached(k)) days.push(k);
  k = shiftDay(k, -1);
  while (reached(k)) { days.push(k); k = shiftDay(k, -1); }
  return days;
}
export function record() {
  const days = [...new Set(state.entries.map((e) => e.day))].filter(reached).sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) {
    run = prev && shiftDay(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function achievements() {
  const streak = streakDays().length;
  const best = record();
  const kinds = new Set(state.entries.map((e) => e.drink)).size;
  const run = (n) => ({ done: best >= n, sub: best >= n ? `${n} days in a row` : `${Math.min(streak, n)} / ${n} days` });
  return [
    { name: 'First sip', done: state.entries.length > 0, sub: '1st entry' },
    { name: '3-day streak', ...run(3), hint: 'Unlocks the «Aqua» color for LUMI' },
    { name: 'Colorful', done: kinds >= 5, sub: kinds >= 5 ? '5 different drinks' : `${kinds} / 5 drinks` },
    { name: '7-day streak', ...run(7), hint: 'Unlocks the «Cloud» hat for LUMI' },
    { name: '30-day streak', ...run(30), hint: 'Unlocks the «Crown» hat for LUMI' },
    { name: 'Early bird', done: state.entries.some((e) => e.drink === 'water' && e.time < '09:00'), sub: 'water before 9:00' },
  ];
}

export function unlocked(item) {
  if (!item.lock || state.premium) return true;
  return item.lock.days ? record() >= item.lock.days : false;
}

/** True while `time` (HH:MM) is inside quiet hours, which may cross midnight. */
export function isQuiet(time, { from, to } = state.reminders) {
  if (from === to) return false;
  return from < to ? time >= from && time < to : time >= from || time < to;
}

/* ---------- demo data: the state shown in the Figma file ---------- */
function demoState() {
  const s = defaults();
  Object.assign(s, { onboarded: true, coached: true });
  const t = today();
  const put = (offset, ...list) => {
    const day = shiftDay(t, offset);
    s.dayGoal[day] = 2000;
    list.forEach(([time, drinkId, ml]) => s.entries.push({ day, time, drink: drinkId, ml }));
  };
  const full = ['tea', 'coffee', 'juice', 'milk'];
  for (let i = -40; i <= -1; i++) {
    const inStreak = i >= -5, inRecord = i >= -22 && i <= -11, missed = !inStreak && !inRecord && i % 3 === 0;
    const kind = full[Math.abs(i) % full.length];
    if (missed || i === -6 || i === -23 || i === -10) put(i, ['10:10', 'water', 1250], ['14:20', kind, 250]);
    else put(i, ['09:15', 'water', 1000], ['12:40', kind, 250], ['17:05', 'water', 750]);
  }
  put(0, ['08:10', 'water', 500], ['11:30', 'tea', 250], ['15:05', 'water', 500]);
  if (params.get('demo') === 'premium') {
    const renews = fromKey(t); renews.setFullYear(renews.getFullYear() + 1);
    s.premium = { plan: 'year', renews: dayKey(renews) };
  }
  return s;
}
