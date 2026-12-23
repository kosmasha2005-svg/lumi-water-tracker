// Navigation, actions, gestures and reminders.
import * as S from './store.js';
import { WARDROBE, ITEM_KIND, THEMES, PLANS } from './data.js';
import { $, img, esc, spaced, cta, modal, closeModal, iosAlert, toast, clearToast, drinkIcon } from './ui.js';
import { updateFlight } from './flight.js';
import { screens, view, sheet, stage, carousel, drinksBody, goalWheel, weekStart } from './screens.js';

const { state, save } = S;
const phone = $('#phone'), root = $('#screen');
let current = '';

/* ---------- layout ---------- */
const DESIGN_W = 360, DESIGN_H = 780;
function layout() {
  const mobile = innerWidth <= 520;
  document.body.classList.toggle('mobile', mobile);
  const zoom = mobile ? innerWidth / DESIGN_W : Math.min(1, (innerHeight - 16) / DESIGN_H);
  phone.style.zoom = zoom;
  phone.style.height = `${mobile ? innerHeight / zoom : DESIGN_H}px`;
  fit();
}
/** Shrinks the fixed-size artwork on short phones so it never runs under the bottom buttons. */
function fit() {
  root.querySelectorAll('.fit').forEach((el) => {
    const room = root.offsetHeight - Number(el.dataset.b), k = Math.min(1, room / Number(el.dataset.h));
    el.style.transform = `translateY(${el.classList.contains('stage') ? Math.max(0, (room - Number(el.dataset.h)) / 2) : 0}px) scale(${k})`;
  });
}

/* ---------- navigation ---------- */
const PARENT = {
  drinks: 'home', calendar: 'home', settings: 'home', goal: 'settings', reminders: 'settings', lock: 'reminders',
  payment: 'premium', activated: 'settings', subscription: 'settings', wardrobe: 'settings',
};
function render(animate) {
  if (current === 'subscription' && !state.premium) current = 'premium';
  root.innerHTML = screens[current]();
  root.dataset.name = current;
  if (animate) { root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); }
  document.body.dataset.theme = state.theme;
  fit(); updateFlight();
}
function prepare(name) {
  if (name === 'home') Object.assign(view, { callouts: false, lumi: 'idle', poked: false, bubble: '', added: null });
  if (name === 'drinks') view.query = '';
  if (name === 'calendar' && current === 'home') Object.assign(view, { period: 'day', day: S.today(), allHistory: false });
  if (name === 'goal' || name === 'pickGoal') view.goal = state.goal;
  if (name === 'wardrobe') Object.assign(view, { tab: 'hat', look: { ...state.look }, savedLook: false });
  if (name === 'premium' || name === 'achievements') { if (current !== 'payment') view.from = current; }
  if (name === 'lock') view.unlocking = false;
}
export function go(name, { replace = false } = {}) {
  closeModal(); clearToast(); clearTimeout(homeTimer);
  prepare(name);
  current = name;
  history[replace ? 'replaceState' : 'pushState']({ name }, '');
  render(true);
}
const back = () => go(PARENT[current] || (screens[view.from] && view.from !== current ? view.from : 'home'), { replace: true });
addEventListener('popstate', (e) => {
  const name = e.state?.name;
  if (!name || !state.onboarded) return;
  closeModal(); clearToast();
  prepare(name); current = name; render(true);
});

/* ---------- home ---------- */
let homeTimer;
const refreshStage = (layers) => { const el = $('#stage'); if (el) el.innerHTML = stage(layers); updateFlight(); };
const refreshSheet = () => { const el = $('#sheet'); if (el) el.innerHTML = sheet(); };
/** Short message in place of the progress line. */
function homeToast(text, icon) { toast(text, { icon, y: 268 }); document.body.classList.add('has-home-toast'); }

function settle(ms = 2600) {
  clearTimeout(homeTimer);
  homeTimer = setTimeout(() => {
    Object.assign(view, { lumi: 'idle', poked: false, bubble: '', added: null, callouts: false });
    if (current === 'home') refreshStage();
  }, ms);
}

function addDrink() {
  const d = S.drink(state.selected), ml = state.portion, wasReached = S.reached(S.today()), bestBefore = S.record();
  if (!state.coached) { save({ coached: true }); $('.coach')?.remove(); }
  S.addEntry(d.id, ml);
  Object.assign(view, { callouts: false, added: { drink: d, ml }, lumi: 'happy', poked: false, bubble: 'Another sip — great!' });
  pour(ml);
  if (!d.solid) homeToast(`${d.name} added · ${ml} ml`);
  if (!wasReached && S.reached(S.today()) && state.rewarded !== S.today()) {
    save({ rewarded: S.today() });
    const best = S.record();
    const won = [...WARDROBE.color, ...WARDROBE.hat].some((i) => i.lock?.days > bestBefore && i.lock.days <= best);
    setTimeout(() => current === 'home' && reward(won), 1100);
  }
  settle();
}

/** Raises the new layer from zero to its real size. */
let pouring = 0;
function pour(ml) {
  const layers = S.layers(S.today()), top = layers[layers.length - 1], full = top.ml, id = ++pouring;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return refreshStage();
  const t0 = performance.now();
  const step = (t) => {
    if (id !== pouring || current !== 'home') return;
    const p = Math.min(1, Math.max(0, t - t0) / 650), ease = 1 - (1 - p) ** 3;
    top.ml = p < 1 ? Math.max(1, Math.round(full - ml + ml * ease)) : full;
    refreshStage(layers);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const reward = (won) => modal(`<span class="reward-pic">${img('reward-ring', 'halo')}${img('lumi-reward', 'pic')}${img('reward-accent', 'accent')}${img('reward-star', 'star')}</span>
  <h2>Goal reached!</h2><p>${spaced(state.goal)} ml today. ${won ? 'LUMI got a new item for the wardrobe.' : 'LUMI is so proud of you.'}</p>
  ${cta('To LUMI\'s wardrobe', 'go', { cls: 'dark-text', arg: 'wardrobe' })}<button class="plain" data-act="close">Close</button>`, { cls: 'reward' });

function selectDrink(id) {
  save({ selected: id });
  if (current !== 'home') return go('home', { replace: true });
  refreshSheet();
  Object.assign(view, { lumi: 'watch', poked: false, bubble: 'Hiiii', added: null });
  refreshStage(); settle(2200);
}

/* ---------- reminders ---------- */
const canNotify = 'Notification' in window;
function askNotify() {
  iosAlert('“LUMI” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and badges. These can be configured in Settings.', ['Don’t Allow', 'denyNotify'], ['Allow', 'allowNotify']);
}
async function allowNotify() {
  closeModal();
  if (canNotify && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* the in-app reminder still works */ } }
  save({ reminders: { ...state.reminders, on: true } });
  afterNotify();
}
function denyNotify() { closeModal(); save({ reminders: { ...state.reminders, on: false } }); afterNotify(); }
function afterNotify() { if (state.onboarded) render(); else finishOnboarding(); }

let lastNudge = Date.now();
function checkReminder() {
  const r = state.reminders, d = S.now();
  if (!state.onboarded || !r.on || S.isQuiet(S.hhmm(d)) || S.reached(S.today())) return;
  const last = S.entriesOf(S.today()).at(-1);
  const lastSip = last ? S.fromKey(last.day).setHours(...last.time.split(':').map(Number)) : 0;
  if (Date.now() - Math.max(lastNudge, lastSip) < r.every * 3600e3) return;
  lastNudge = Date.now();
  const text = 'Time for a sip — I’m right here, no rush.';
  if (canNotify && Notification.permission === 'granted' && document.hidden) {
    try {
      const n = new Notification('LUMI · Water tracker', { body: `${text}\nAlready ${spaced(S.total(S.today()))} of ${spaced(state.goal)} ml today`, icon: 'assets/lumi-reward.png', tag: 'lumi' });
      n.onclick = () => { focus(); go('home'); homeToast('Opened from reminder', 'bell-sm'); n.close(); };
      return;
    } catch { /* Android Chrome only allows notifications from a service worker */ }
  }
  toast(text, { icon: 'bell-sm', ms: 6000 });
}

/* ---------- goal wheel ---------- */
const GOAL_MIN = 500, GOAL_MAX = 5000;
function setWheel(v) {
  const next = Math.min(GOAL_MAX, Math.max(GOAL_MIN, v));
  if (next === view.goal) return;
  view.goal = next;
  const el = $('#wheel'), focused = document.activeElement === el;
  el.outerHTML = goalWheel(next);
  if (focused) $('#wheel').focus({ preventScroll: true });
}

function finishOnboarding() {
  save({ onboarded: true });
  go('home', { replace: true });
}
function activate() {
  const d = S.now();
  if (view.plan === 'year') d.setFullYear(d.getFullYear() + 1); else d.setMonth(d.getMonth() + 1);
  save({ premium: { plan: view.plan, renews: S.dayKey(d) } });
}

/* ---------- actions ---------- */
const actions = {
  go: (name) => go(name), back, close: closeModal, finishOnboarding,
  setWheel: (v) => setWheel(Number(v)),
  goalChosen() { S.setGoal(view.goal); go('onboardReminders'); },
  saveGoal() {
    const changed = view.goal !== state.goal;
    S.setGoal(view.goal); go('home', { replace: true });
    if (changed) homeToast(`Goal updated · ${spaced(state.goal)} ml`);
  },

  add: addDrink, select: selectDrink, pickDrink: selectDrink,
  portion(n) { save({ portion: Math.min(1000, Math.max(50, state.portion + Number(n))) }); refreshSheet(); $(`[data-act=portion][data-arg="${n}"]`).focus({ preventScroll: true }); },
  coached() { save({ coached: true }); $('.coach').remove(); },
  callouts() { view.callouts = !view.callouts; view.added = null; refreshStage(); settle(4000); $('.glass').focus({ preventScroll: true }); },
  pokeLumi() { Object.assign(view, { lumi: 'happy', poked: true, bubble: 'Hiiii' }); refreshStage(); settle(1800); },

  addCustom() {
    const d = S.addCustomDrink(view.query);
    if (d) selectDrink(d.id); else $('#q').focus();
  },

  period(p) { view.period = p; render(); },
  openDay(k) { Object.assign(view, { day: k, period: 'day', allHistory: false }); render(); },
  shift(n) {
    n = Number(n);
    const d = S.fromKey(view.day), t = S.today();
    let k = view.period === 'day' ? S.shiftDay(view.day, n) : view.period === 'week' ? S.shiftDay(weekStart(view.day), n * 7) : S.dayKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
    if (k > t) k = t;
    view.day = k; view.allHistory = false; render();
  },
  allHistory() { view.allHistory = !view.allHistory; render(); },
  askRemove(i) {
    const e = state.entries[i];
    iosAlert('Delete this drink?', `${e.time} · ${esc(S.drink(e.drink).name)}, ${e.ml} ml`, ['Cancel', 'close'], ['Delete', 'remove']);
    $('#modal [data-act=remove]').dataset.arg = i;
  },
  remove(i) { S.removeEntry(state.entries[i]); closeModal(); render(); toast('Drink deleted'); },
  hint(i) {
    const a = S.achievements()[i];
    if (a.hint) toast(a.done ? a.hint.replace('Unlocks', 'Unlocked') : a.hint, { icon: a.hint.includes('Cloud') ? 'hint-cloud' : a.done ? 'toast-check' : 'lock-blue', y: 250 });
  },

  toggleReminders() { if (state.reminders.on) { save({ reminders: { ...state.reminders, on: false } }); render(); } else askNotify(); },
  askNotify, allowNotify, denyNotify,
  every(n) { save({ reminders: { ...state.reminders, every: Number(n) } }); render(); },
  openPush() {
    if (view.unlocking) return;
    view.unlocking = true; render();
    setTimeout(() => { if (current !== 'lock') return; go('home', { replace: true }); Object.assign(view, { lumi: 'watch', bubble: 'Hiiii' }); refreshStage(); settle(3000); homeToast('Opened from reminder', 'bell-sm'); }, 1100);
  },
  theme() {
    if (!state.premium) return go('premium');
    const i = THEMES.findIndex(([id]) => id === state.theme), [id, name] = THEMES[(i + 1) % THEMES.length];
    save({ theme: id }); render(); toast(`Theme · ${name}`);
  },
  about: () => modal(`<span class="info-ic">${img('gl-info-lg')}</span><h2>LUMI · Water Tracker</h2><p>Version 1.0. Your drinks are stored only on this device. The daily goal is a personal guide, not medical advice.</p>${cta('Got it', 'close', { cls: 'black' })}`, { cls: 'soft-card' }),

  openPremium: () => go(state.premium ? 'subscription' : 'premium'),
  plan(p) { view.plan = p; render(); },
  pay(p) { view.pay = p; render(); },
  newCard: () => toast('Demo: new cards can’t be added', { icon: 'lock-blue' }),
  restore: () => toast(state.premium ? 'Premium is already active' : 'No purchases found', { icon: state.premium ? 'toast-check' : 'lock-blue' }),
  confirmPay() {
    const p = PLANS[view.plan], apple = view.pay === 'apple';
    modal(`<div class="between head"><span class="mark ${apple ? '' : 'visa'}">${apple ? 'Pay' : 'VISA'}</span><button data-act="payFailed">Cancel</button></div>
      <dl><div><dt>CARD</dt><dd>Visa •••• 4417</dd></div><div><dt>AMOUNT</dt><dd>${p.price} / ${p.per}</dd></div></dl>
      <button class="face" data-act="paid">${img('faceid')}Confirm with Face ID</button><small>Demo — no real payment is made</small>`, { cls: 'pay-sheet', dismiss: 'payFailed' });
  },
  paid() {
    const btn = $('.face'); if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('scan');
    setTimeout(() => { if (current === 'payment' && btn.isConnected) { activate(); go('activated', { replace: true }); } }, 1000);
  },
  payFailed: () => modal(`<span class="info-ic">${img('gl-info-lg')}</span><h2>Payment not completed</h2><p>Nothing was charged. Try again a bit later — Premium isn’t going anywhere.</p>
    ${cta('Back to settings', 'go', { cls: 'black', arg: 'settings' })}<button class="plain" data-act="close">Try again</button>`, { cls: 'soft-card' }),
  changePlan() { const plan = state.premium.plan === 'year' ? 'month' : 'year'; view.plan = plan; activate(); render(); toast(`Plan changed · ${PLANS[plan].adj}`); },
  manage: () => iosAlert('Cancel Premium?', 'This is a demo subscription. You can turn it on again anytime.', ['Keep', 'close'], ['Cancel plan', 'cancelPremium']),
  cancelPremium() {
    save({ premium: null, theme: 'light' });
    const look = { ...state.look };
    for (const kind of Object.keys(look)) { const it = WARDROBE[kind].find((i) => i.id === look[kind]); if (it && !S.unlocked(it)) look[kind] = kind === 'color' ? 'ice' : null; }
    save({ look }); go('settings', { replace: true });
  },

  wardrobeTab(t) { view.tab = t; view.savedLook = false; render(); },
  wear(id) {
    const it = WARDROBE[view.tab].find((i) => (i.id ?? '') === id);
    if (!S.unlocked(it)) return lockedSheet(it);
    // Tapping the hat LUMI already wears takes it off.
    view.look[view.tab] = view.tab === 'hat' && view.look.hat === it.id ? null : it.id;
    view.savedLook = false; render();
  },
  saveLook() { save({ look: { ...view.look } }); view.savedLook = true; render(); toast('Look saved', { y: 126 }); },
};

function lockedSheet(it) {
  const days = it.lock.days, n = Math.min(S.streakDays().length, days || 0), box = view.tab;
  modal(`<i class="grab"></i><span class="big-item ${box}">${img(it.big || it.img)}</span><h2>${ITEM_KIND[box]} «${it.name}»</h2>
    <p>${days ? `Unlocks with an achievement: reach your daily goal ${days} days in a row.` : 'This item is part of Premium, together with the full LUMI wardrobe.'}</p>
    ${days ? `<div class="between prog"><span>Progress</span><b>${n} of ${days} days</b></div><div class="bar"><i style="width:${(n / days) * 100}%"></i></div>` : ''}
    ${cta('Unlock with Premium', 'go', { arg: 'premium' })}<button class="plain" data-act="close">Got it</button>`, { cls: 'bottom-sheet' });
}

/* ---------- events ---------- */
let swiped = false;
phone.addEventListener('click', (e) => {
  if (swiped) { swiped = false; return; }
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) actions[el.dataset.act]?.(el.dataset.arg);
  if (e.target.matches('[data-time]')) { try { e.target.showPicker(); } catch { /* older browsers open their own editor */ } }
});
phone.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  view.query = e.target.value;
  $('#drinks-body').innerHTML = drinksBody();
  $('#q-btn').innerHTML = img(view.query ? 'ic-clear' : 'ic-plus');
  $('#q-btn').setAttribute('aria-label', view.query ? 'Clear' : 'Add your own drink');
  $('#q-btn').type = view.query ? 'button' : 'submit';
  $('#q-btn').dataset.act = view.query ? 'clearQuery' : '';
});
actions.clearQuery = () => { const q = $('#q'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); q.focus(); };
phone.addEventListener('submit', (e) => { e.preventDefault(); actions.addCustom(); });
phone.addEventListener('change', (e) => {
  const key = e.target.dataset.time;
  if (!key || !e.target.value) return;
  save({ reminders: { ...state.reminders, [key]: e.target.value } });
  render();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { const dim = $('#modal .dim'); if (dim) dim.click(); else if (PARENT[current]) back(); }
  if (e.key === 'Tab' && $('#modal').firstChild) {
    const f = [...$('#modal').querySelectorAll('button:not(:disabled)')], first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey ? a === first || a.classList.contains('modal') : a === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  }
  if (document.activeElement?.id === 'wheel') {
    const d = { ArrowUp: 100, ArrowRight: 100, ArrowDown: -100, ArrowLeft: -100, PageUp: 500, PageDown: -500 }[e.key];
    if (d) { e.preventDefault(); setWheel(view.goal + d); }
  }
});

// Swipe the drink carousel; drag the goal wheel.
let drag = null;
phone.addEventListener('pointerdown', (e) => {
  swiped = false;
  const type = e.target.closest('#carousel') ? 'carousel' : e.target.closest('#wheel') ? 'wheel' : null;
  drag = type && { type, x: e.clientX, y: e.clientY, goal: view.goal };
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (drag.type === 'wheel') {
    const steps = Math.round((drag.y - e.clientY) / 34);
    if (steps) swiped = true;
    setWheel(drag.goal + steps * 100);
  } else if (Math.abs(e.clientX - drag.x) > 30) {
    const { prev, next } = carousel();
    selectDrink(e.clientX < drag.x ? next : prev);
    drag = null; swiped = true;
  }
});
const endDrag = () => { drag = null; setTimeout(() => { swiped = false; }, 0); };
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
let wheelSum = 0;
phone.addEventListener('wheel', (e) => {
  if (!e.target.closest('#wheel')) return;
  e.preventDefault();
  wheelSum += e.deltaY;
  const steps = Math.trunc(wheelSum / 40);
  if (steps) { wheelSum -= steps * 40; setWheel(view.goal + steps * 100); }
}, { passive: false });

/* ---------- start ---------- */
$('#bg').innerHTML = [1, 2, 3, 4, 5, 6].map((i) => img(`blob${i}`, `b${i}`)).join('') + img('glow', 'b7')
  + [[40, 110, 4], [92, 70, 3], [300, 96, 4], [330, 180, 3], [62, 230, 3], [318, 250, 4], [28, 560, 3], [335, 520, 4], [120, 640, 3], [260, 700, 4], [190, 96, 2], [150, 560, 2]]
    .map(([x, y, s]) => img(`speck${s}`, '', `left:${x - 4}px;top:${y - 4}px`)).join('');

let shownDay = S.today();
function tick() {
  $('#clock').textContent = S.hhmm(new Date()).replace(/^0/, '');
  if (shownDay !== S.today()) { shownDay = S.today(); if (current === 'home') render(); }
  checkReminder();
}
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
setInterval(tick, 20000);

current = 'splash';
render(); layout(); tick();
setTimeout(() => { if (current === 'splash') go(state.onboarded ? 'home' : 'hello', { replace: true }); }, state.onboarded ? 900 : 1900);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
