// Every screen is a function that returns markup; actions live in app.js.
import * as S from './store.js';
import { DRINKS, WARDROBE, WARDROBE_TABS, THEMES, PLANS } from './data.js';
import { img, esc, comma, spaced, fmtDay, monthName, dotDate, cta, nav, tabs, sectionLabel, drinkIcon, lumi, lumiTile } from './ui.js';
import { glassHtml, geometry } from './glass.js';

const { state } = S;
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const chevron = '<span class="chev">›</span>';

/** Transient view state: not saved between launches. */
export const view = {
  goal: 2000, callouts: false, lumi: 'idle', bubble: '', added: null,
  query: '', period: 'day', day: null, allHistory: false,
  tab: 'hat', look: null, savedLook: false, plan: 'year', pay: 'apple', from: 'settings', unlocking: false,
};

/* ---------- onboarding ---------- */
const dots = (i) => `<div class="dots" aria-hidden="true">${[0, 1, 2, 3].map((n) => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</div>`;
const skip = '<button class="skip" data-act="finishOnboarding">Not now</button>';
const fit = (html, h = 625, b = 112) => `<div class="fit" data-h="${h}" data-b="${b}">${html}</div>`;

const splash = () => `<div class="splash">${fit(`${img('lumi-hero', 'hero')}<h1>Water Tracker</h1><p>with LUMI</p>`)}
  <div class="loader" role="progressbar" aria-label="Loading"><i></i><i></i><i></i></div></div>`;

const hello = () => `<div class="hello">${fit(`<h1>Hey,<small>My name is LUMI</small></h1>${img('lumi-celebrate', 'hero')}
  <p class="soft-pill">Your little water companion</p>`)}${dots(0)}${cta('Hi, LUMI!', 'go', { cls: 'narrow', arg: 'how' })}</div>`;

const how = () => `<div class="how">${skip}${fit(`<h1 class="big">Every sip is<br>a new layer</h1>
  ${img('glass-shadow', 'intro-shadow')}${img('glass-intro', 'intro-glass')}
  <ul class="chips">${['Water', 'Tea', 'Coffee'].map((n) => `<li>${img(`chip-${n.toLowerCase()}`)}${n}</li>`).join('')}</ul>
  <p class="body">Pick a drink in the carousel below and tap it. Water, coffee or tea — each one settles into your glass in its own colour.</p>`)}
  ${dots(1)}${cta('Next', 'go', { arg: 'pickGoal' })}</div>`;

export function goalWheel(goal) {
  const near = [-2, -1, 0, 1, 2].map((i) => {
    const v = goal + i * 100;
    return v < 500 || v > 5000 ? `<span class="w${Math.abs(i)}"></span>`
      : `<span class="w${Math.abs(i)}" data-act="setWheel" data-arg="${v}">${spaced(v)} ml</span>`;
  }).join('');
  return `<div class="wheel" id="wheel" role="slider" tabindex="0" aria-label="Daily goal" aria-valuemin="500" aria-valuemax="5000" aria-valuenow="${goal}" aria-valuetext="${goal} ml">${near}</div>`;
}

const pickGoal = () => `<div class="pick-goal">${skip}${fit(`<h1 class="big">How much do you<br>want to drink?</h1>${goalWheel(view.goal)}
  <p class="body">Pick your daily goal. It’s a personal guide, not medical advice.</p>`)}${dots(2)}${cta('Next', 'goalChosen')}</div>`;

const every = () => tabs([1, 2, 3].map((n) => [n, `Every ${n} h`]), state.reminders.every, 'every');
const timeInput = (key, label) => `<input type="time" data-time="${key}" value="${state.reminders[key]}" aria-label="${label}" required>`;

const onboardReminders = () => `<div class="ob-reminders">${skip}${fit(`<h1 class="big">Need reminders?</h1>
  <p class="body">I’ll gently remind you when it’s time for a sip. Quiet at night.</p>${lumi({ wear: false, cls: 'hero' })}
  <div class="freq">${every()}</div>
  <div class="quiet"><span class="badge">${img('ic-moon')}</span><span class="quiet-text">Quiet hours<b>${state.reminders.from} – ${state.reminders.to}</b></span>${chevron}
    ${timeInput('from', 'Quiet hours from')}${timeInput('to', 'Quiet hours to')}</div>`, 650)}
  ${dots(3)}${cta('Turn on reminders', 'askNotify')}</div>`;

/* ---------- home ---------- */
/** The three drinks of the carousel; `selected` is always in the middle. */
export function carousel() {
  const base = ['tea', 'water', 'coffee'];
  const list = base.includes(state.selected) ? base : ['water', state.selected, 'coffee'];
  const i = list.indexOf(state.selected);
  return { i, prev: list[(i + 2) % 3], next: list[(i + 1) % 3] };
}
const BIG = { water: 32.64, matcha: 32.64, coffee: 44.21, tea: 44.21 };

export function sheet() {
  const d = S.drink(state.selected), { i, prev, next } = carousel();
  const side = (id) => {
    const s = S.drink(id);
    return `<button class="side" data-act="select" data-arg="${id}">${['water', 'tea', 'coffee'].includes(id) ? `<span class="drink-ic">${img(`${id}-sm`)}</span>` : drinkIcon(s)}<span>${esc(s.name)}</span></button>`;
  };
  const big = BIG[d.id]
    ? `<span class="drink-ic">${img(`${d.id}-lg`, '', `inset:-${BIG[d.id]}%;width:${100 + BIG[d.id] * 2}%;height:${100 + BIG[d.id] * 2}%`)}</span>`
    : `<span class="drink-ic glow" style="--c:${d.color}">${drinkIcon(d)}</span>`;
  return `<h2>Add a drink</h2><button class="see-all" data-act="go" data-arg="drinks">See All</button>
    <div class="carousel" id="carousel">
      <div class="ring">${side(prev)}<i style="background:${d.color}"></i>
        <button class="main" data-act="add" aria-label="Add ${esc(d.name)}, ${state.portion} ml">${big}<span>${esc(d.name)}</span></button>
        <i style="background:${d.color}"></i>${side(next)}</div>
      <div class="slider"><i style="left:${[0, 37.8, 75.6][i]}px;background:${d.color}"></i></div>
    </div>
    <div class="stepper"><button data-act="portion" data-arg="-50" aria-label="Less">−</button><output>${state.portion} ml</output><button data-act="portion" data-arg="50" aria-label="More">+</button></div>
    ${cta(`Add ${esc(d.name.toLowerCase())}`, 'add', { cls: d.name.length > 8 ? 'small' : '' })}`;
}

export function stage(entriesLayers = S.layers(S.today())) {
  const g = geometry(entriesLayers, state.goal);
  let extra = '';
  if (view.added) extra += `<span class="added" style="top:${g.level}px;color:${view.added.drink.label || view.added.drink.color}">+${view.added.ml} ml</span>`;
  if (state.premium) {
    const top = { idle: 0, watch: Math.min(200, g.level + 7), happy: Math.max(-6, g.level - 110) }[view.lumi];
    extra += `<button class="fly ${view.lumi}" style="top:${top}px" data-act="pokeLumi" aria-label="LUMI">${lumi({ mood: view.lumi === 'happy' ? 'happy' : 'calm' })}</button>`;
    if (view.bubble) extra += `<span class="speech ${view.lumi}" style="top:${view.lumi === 'happy' ? Math.max(-36, top - 44) : top - 10}px">${esc(view.bubble)}</span>`;
  }
  return glassHtml(entriesLayers, state.goal, view.callouts) + extra;
}

const home = () => `<div class="home">
  <h1>Today</h1><p class="date">${fmtDay(S.now())}</p>
  <div class="head-actions">
    <button class="round" data-act="go" data-arg="calendar" aria-label="Calendar">${img('ic-calendar')}</button>
    <button class="round" data-act="go" data-arg="achievements" aria-label="Achievements">${img('ic-stats')}</button>
    <button class="round" data-act="go" data-arg="settings" aria-label="Settings">${img('ic-gear')}</button></div>
  <div class="stage fit" id="stage" data-h="387" data-b="393">${stage()}</div>
  <section class="sheet" id="sheet">${sheet()}</section>
  ${state.coached ? '' : `<button class="coach" data-act="coached">${img('coach-bubble')}<span><b>Tap a drink</b>and add your first sip — it will settle into the glass as a layer.</span></button>`}</div>`;

/* ---------- drinks ---------- */
const grid = (list, strong) => `<div class="grid">${list.map((d, i) => `<button class="grid-item ${strong && !i ? 'strong' : ''}" style="--c:${d.color}" data-act="pickDrink" data-arg="${d.id}">${drinkIcon(d)}<span>${esc(d.name)}</span></button>`).join('')}</div>`;

export function drinksBody() {
  const q = view.query.trim().toLowerCase();
  if (!q) return `${sectionLabel('RECENT')}${grid(S.recentDrinks())}${sectionLabel('ALL DRINKS')}${grid([...DRINKS, ...state.custom])}`;
  const found = S.allDrinks().filter((d) => d.name.toLowerCase().includes(q));
  const hint = `<button class="hint-box" data-act="addCustom">Nothing similar? Type your own name — LUMI will remember the new drink.</button>`;
  return `${found.length ? sectionLabel('FOUND') + grid(found, true) : ''}${hint}`;
}
const drinks = () => `${nav('Drinks')}<div class="page drinks">
  <form class="search" id="search">${img('ic-search')}<input id="q" type="search" placeholder="What are you drinking?" aria-label="What are you drinking?" maxlength="24" autocomplete="off" value="${esc(view.query)}">
  <button type="submit" id="q-btn" aria-label="Add your own drink">${img('ic-plus')}</button></form><div id="drinks-body">${drinksBody()}</div></div>`;

/* ---------- calendar ---------- */
const periodSwitch = (label, canNext) => `<div class="period"><button data-act="shift" data-arg="-1" aria-label="Earlier">‹</button><b>${label}</b><button data-act="shift" data-arg="1" aria-label="Later" ${canNext ? '' : 'disabled'}>›</button></div>`;
const row = (dot, title, value, act = '') => `<${act ? `button ${act}` : 'div'} class="row slim">${dot ? `<i class="dot" style="background:${dot.color};border-color:${dot.ring}"></i>` : ''}<span>${title}</span><em>${value}</em></${act ? 'button' : 'div'}>`;

export const weekStart = (key) => S.shiftDay(key, -((S.fromKey(key).getDay() + 6) % 7));

function dayView() {
  const k = view.day, list = S.entriesOf(k), sum = S.total(k), goal = S.goalOf(k), left = Math.max(0, goal - sum), pct = Math.round((sum / goal) * 100);
  const shown = view.allHistory ? list : list.slice(-3);
  const more = list.length > 3 ? `<button class="link" data-act="allHistory">${view.allHistory ? 'Show less' : 'See all ›'}</button>` : '';
  return `${periodSwitch(fmtDay(S.fromKey(k)), k < S.today())}
    <section class="day-card"><b>${comma(sum)} ml</b><p>of ${comma(goal)} ml</p>${lumi({ mood: left ? 'calm' : 'happy' })}
      <div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div><div class="between"><span>${left ? `${comma(left)} ml left` : 'Goal reached'}</span><span>${pct}%</span></div></section>
    ${list.length ? `${sectionLabel('DRINKS')}<div class="card">${S.byDrink(list).map((r) => row(r.drink, esc(r.drink.name), `${spaced(r.ml)} ml`)).join('')}</div>
    ${sectionLabel('HISTORY', more)}<div class="card">${shown.map((e) => row(S.drink(e.drink), `${e.time} · ${esc(S.drink(e.drink).name)}`, `${spaced(e.ml)} ml`, `data-act="askRemove" data-arg="${state.entries.indexOf(e)}"`)).join('')}</div>`
    : '<p class="empty">No drinks on this day yet.</p>'}`;
}

function weekView() {
  const start = weekStart(view.day), days = WEEK.map((_, i) => S.shiftDay(start, i)), end = days[6];
  const totals = days.map(S.total), max = Math.max(2400, ...days.map((d) => S.goalOf(d) * 1.2), ...totals), h = 144 / max;
  const a = S.fromKey(start), b = S.fromKey(end), sameMonth = a.getMonth() === b.getMonth();
  const label = sameMonth ? `${a.getDate()} – ${b.getDate()} ${monthName(b)}` : `${a.getDate()} ${monthName(a).slice(0, 3)} – ${b.getDate()} ${monthName(b).slice(0, 3)}`;
  const strong = days.includes(S.today()) ? days.indexOf(S.today()) : totals.indexOf(Math.max(...totals));
  const active = totals.filter(Boolean), used = S.byDrink(days.flatMap(S.entriesOf));
  return `${periodSwitch(label, end < S.today())}
    <section class="week">${days.map((d, i) => `<button data-act="openDay" data-arg="${d}" ${d > S.today() ? 'disabled' : ''} class="${i === strong ? 'strong' : ''}" aria-label="${fmtDay(S.fromKey(d))}: ${totals[i]} ml">
      <span class="track">${S.byDrink(S.entriesOf(d)).sort((x, y) => (y.drink.id === 'water') - (x.drink.id === 'water')).map((r) => `<i style="height:${r.ml * h}px;background:${r.drink.color}"></i>`).join('')}</span>${WEEK[i]}</button>`).join('')}</section>
    ${used.length ? `<ul class="legend">${used.map((r) => `<li><i style="background:${r.drink.color}"></i>${esc(r.drink.name)}</li>`).join('')}</ul>` : ''}
    <div class="card">${row(null, 'Average per day', `${spaced(active.length ? Math.round(active.reduce((x, y) => x + y, 0) / active.length) : 0)} ml`)}
    ${row(null, 'Goal reached', `${days.filter(S.reached).length} of 7 days`)}</div>`;
}

function monthView() {
  const ref = S.fromKey(view.day), y = ref.getFullYear(), m = ref.getMonth(), len = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, streak = S.streakDays(), t = S.today();
  let hit = 0;
  const cells = Array.from({ length: len }, (_, i) => {
    const k = S.dayKey(new Date(y, m, i + 1)), sum = S.total(k), ok = sum && S.reached(k), isToday = k === t, inStreak = streak.includes(k) && !isToday;
    if (ok) hit++;
    const dot = !sum ? '' : inStreak ? img('dot-goal-streak', 'st') : `<i class="st ${ok ? 'ok' : ''}"></i>`;
    return `<button class="${isToday ? 'today' : ''}" ${i ? '' : `style="grid-column:${lead + 1}"`} data-act="openDay" data-arg="${k}" ${k > t ? 'disabled' : ''} aria-label="${fmtDay(S.fromKey(k))}: ${sum ? `${sum} ml${ok ? ', goal reached' : ''}` : 'no drinks'}">
      ${img(isToday ? 'day-today' : inStreak ? 'day-streak' : 'day', 'bub')}<b>${i + 1}</b>${dot}</button>`;
  }).join('');
  const best = S.record(), n = streak.length;
  return `${periodSwitch(`${monthName(ref)} ${y}`, S.dayKey(new Date(y, m + 1, 1)) <= t)}
    <div class="weekdays" aria-hidden="true">${WEEK.map((w) => `<span>${w}</span>`).join('')}</div><div class="month">${cells}</div>
    <button class="month-sum" data-act="period" data-arg="week">${img('ic-month')}<span>This month</span><b>${hit} / ${len} days</b>${chevron}</button>
    <button class="streak-card" data-act="go" data-arg="achievements"><i>${n}</i><span><b>Streak: ${n} ${n === 1 ? 'day' : 'days'} in a row</b>Record — ${best} ${best === 1 ? 'day' : 'days'} · achievement</span>${chevron}</button>`;
}

const calendar = () => `${nav('Calendar')}<div class="page calendar">${tabs([['day', 'Day'], ['week', 'Week'], ['month', 'Month']], view.period, 'period')}
  ${{ day: dayView, week: weekView, month: monthView }[view.period]()}</div>`;

const achievements = () => {
  const list = S.achievements(), n = S.streakDays().length, t = S.today();
  const week = Array.from({ length: 7 }, (_, i) => S.shiftDay(t, i - 6));
  return `${nav('Achievements')}<div class="page achievements"><section class="streak-hero"><b>${n}</b><p>${n === 1 ? 'day' : 'days'} in a row reaching your goal</p>
    <ul>${week.map((k) => `<li>${img(S.reached(k) ? 'streak-on' : 'streak-off')}${WEEK[(S.fromKey(k).getDay() + 6) % 7]}</li>`).join('')}</ul><strong>Record: ${S.record()} days</strong></section>
    ${sectionLabel('ACHIEVEMENTS', `<b class="count">${list.filter((a) => a.done).length} of ${list.length}</b>`)}
    <div class="badges">${list.map((a, i) => `<button class="${a.done ? 'done' : ''}" data-act="hint" data-arg="${i}">${img(a.done ? 'badge-on' : 'badge-off')}<b>${a.name}</b><span>${a.sub}</span></button>`).join('')}</div></div>`;
};

/* ---------- settings ---------- */
const setRow = (icon, color, title, value, act, arg = '') => `<button class="row" data-act="${act}" data-arg="${arg}">${icon ? `<span class="tile" style="background:${color}">${img(icon)}</span>` : lumiTile()}<span>${title}</span>${value ? `<em>${value}</em>` : ''}${chevron}</button>`;

const settings = () => `${nav('Settings')}<div class="page top122">
  ${sectionLabel('GENERAL')}<div class="card">${setRow('gl-drop', '#40bcff', 'Daily goal', `${spaced(state.goal)} ml`, 'go', 'goal')}${setRow('gl-bell', '#7c5ce6', 'Reminders', state.reminders.on ? `Every ${state.reminders.every} h` : 'Off', 'go', 'reminders')}</div>
  ${sectionLabel('SUBSCRIPTION')}<div class="card">${setRow('gl-crown', '#ff7614', 'Premium', state.premium ? 'Active' : 'Unlock all', 'openPremium')}</div>
  ${sectionLabel('OTHER')}<div class="card">${setRow('gl-sun', '#f2c230', 'Theme', THEMES.find(([id]) => id === state.theme)[1], 'theme')}${setRow('', '', 'LUMI', 'Look', 'go', 'wardrobe')}${setRow('gl-info', '#7fa7d6', 'About the app', '', 'about')}</div></div>`;

const goal = () => `${nav('Daily goal', 'Settings')}<div class="goal-page">${fit(`<h1 class="big">How much do you<br>want to drink?</h1>${goalWheel(view.goal)}
  <p class="body">Scroll to change your daily goal. The glass and progress update right away.</p>`, 625, 90)}${cta('Save', 'saveGoal')}</div>`;

const reminders = () => {
  const r = state.reminders;
  const tile = (key, name, icon) => `<label class="time-tile ${key}"><span><i class="badge">${img(icon)}</i>${name}</span><b>${r[key]}${chevron}</b>${timeInput(key, `Quiet hours ${name.toLowerCase()}`)}</label>`;
  return `${nav('Reminders')}<div class="page top122">
    <div class="card"><button class="row tall" role="switch" aria-checked="${r.on}" data-act="toggleReminders"><span class="tile" style="background:#7c5ce6">${img('gl-bell')}</span><span>Reminders<small>Gentle reminders to drink water</small></span>${r.on ? img('toggle-on', 'toggle') : '<i class="toggle off"></i>'}</button></div>
    ${r.on ? `${sectionLabel('FREQUENCY')}${every()}${sectionLabel('QUIET HOURS')}<div class="times">${tile('from', 'From', 'ic-moon-sm')}${tile('to', 'To', 'ic-sun')}</div>
      <p class="note">LUMI stays quiet at night and wakes up with you</p>${sectionLabel('PREVIEW')}
      <button class="notice" data-act="go" data-arg="lock">${lumiTile('n38')}<span><span class="between"><b>LUMI</b><small>now</small></span>A sip of water? Your glass is waiting</span></button>`
    : '<section class="off-card"><b>Reminders are off</b>You can turn them on anytime here in settings.</section>'}</div>`;
};

const lock = () => `<div class="lock ${view.unlocking ? 'unlocking' : ''}">${img('lumi-wardrobe', 'wall')}
  <div class="lock-icon">${view.unlocking ? img('faceid') : img('ic-lock')}</div><p>${fmtDay(S.now(), 'long')}</p><time>${S.hhmm(S.now())}</time>
  <button class="push" data-act="openPush">${lumiTile('n40')}<span><span class="between"><b>LUMI · Water tracker</b><small>now</small></span><strong>Time for a sip — I’m right here, no rush.</strong>Already ${spaced(S.total(S.today()))} of ${spaced(state.goal)} ml today</span></button>
  <i class="quick l">${img('ic-torch')}</i><i class="quick r">${img('ic-camera')}</i></div>`;

/* ---------- premium ---------- */
const close = '<button class="close" data-act="back" aria-label="Close">✕</button>';
const planCard = (id) => {
  const p = PLANS[id], on = view.plan === id;
  return `<button class="plan ${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-act="plan" data-arg="${id}"><span><b>${p.name}</b><i>${on ? '✓' : ''}</i></span>${p.price} / ${p.per}${id === 'year' ? '<em>Save 44%</em>' : ''}</button>`;
};
const premium = () => `<div class="paywall">${close}${fit(`${lumi({ wear: false, cls: 'pw' })}<h1>Premium</h1><p>Let LUMI live with you on the home screen</p>
  <ul>${['Full LUMI wardrobe', 'LUMI flies on the home screen <em>New</em>', 'App themes', 'Extended history &amp; stats'].map((t) => `<li><i>✓</i>${t}</li>`).join('')}</ul>
  <div class="plans" role="radiogroup" aria-label="Plan">${planCard('month')}${planCard('year')}</div>`, 635, 130)}${cta('Continue', 'go', { cls: 'up', arg: 'payment' })}<button class="under" data-act="restore">Restore purchases</button></div>`;

const payment = () => {
  const p = PLANS[view.plan];
  const radio = (id) => (view.pay === id ? img('radio-on', 'radio') : '<i class="radio"></i>');
  const pay = (id, mark, cls, title, sub) => `<button class="row pay" role="radio" aria-checked="${view.pay === id}" data-act="pay" data-arg="${id}"><span class="mark ${cls}">${mark}</span><span>${title}<small>${sub}</small></span>${radio(id)}</button>`;
  return `${nav('Payment')}<div class="page top122 has-cta"><div class="card"><div class="row summary">${lumiTile('n44')}<span><b>Premium · ${p.name}</b><small>${p.price} / ${p.per}</small></span></div></div>
    ${sectionLabel('PAYMENT METHOD')}<div class="card" role="radiogroup" aria-label="Payment method">${pay('apple', 'Pay', '', 'Apple Pay', 'Fast, with Face ID')}${pay('card', 'VISA', 'visa', 'Card •••• 4417', 'Saved card')}
    <button class="row pay" data-act="newCard"><span class="tile" style="background:#7fa7d6">${img('gl-plus')}</span><span>New card<small>Number, expiry, CVV</small></span>${chevron}</button></div></div>
    ${cta(`Pay ${p.price}`, 'confirmPay', { cls: 'up' })}<p class="under">You can cancel your subscription anytime</p>`;
};

const activated = () => `<div class="activated">${close}${fit(`<span class="big-check">${img('gl-check')}</span><h1>Premium activated</h1>${lumi({ mood: 'happy', wear: false, cls: 'hero' })}
  <p>The full LUMI wardrobe is unlocked. Time for a new look!</p>`, 625, 92)}${cta('To LUMI’s wardrobe', 'go', { arg: 'wardrobe' })}</div>`;

const subscription = () => `${nav('Subscription')}<div class="page top122"><section class="status-card"><em>ACTIVE</em><b>Premium · ${PLANS[state.premium.plan].adj}</b><span>Renews on ${dotDate(state.premium.renews)}</span></section>
  <div class="card">${setRow('gl-swap', '#40bcff', 'Change plan', PLANS[state.premium.plan].name, 'changePlan')}${setRow('gl-appstore', '#7fa7d6', 'Manage in App Store', '', 'manage')}${setRow('gl-restore', '#6fae4b', 'Restore purchases', '', 'restore')}</div></div>`;

/* ---------- wardrobe ---------- */
const item = (it) => {
  const on = view.look[view.tab] === it.id, open = S.unlocked(it), prem = it.lock?.premium;
  return `<button class="item ${on ? 'on' : ''} ${open ? '' : 'locked'} ${view.tab}" aria-pressed="${on}" data-act="wear" data-arg="${it.id ?? ''}"><span class="item-ic">${img(it.img)}</span>${it.name}
    ${on ? '<i class="check">✓</i>' : open ? '' : `<em class="${prem ? 'prem' : ''}">${img(prem ? 'lock-orange' : 'lock-blue')}${prem ? 'Premium' : `${it.lock.days} days`}</em>`}</button>`;
};
const wardrobe = () => {
  const items = WARDROBE[view.tab], happy = view.savedLook;
  return `${nav('LUMI')}<div class="page wardrobe has-cta"><section class="preview">${lumi({ mood: happy ? 'happy' : 'calm', look: view.look })}<b>LUMI</b><p>${happy ? 'Playful · loves the new look' : 'Calm · your water companion'}</p></section>
    <div class="tab-pills" role="tablist">${WARDROBE_TABS.map(([id, t]) => `<button role="tab" aria-selected="${id === view.tab}" data-act="wardrobeTab" data-arg="${id}">${t}</button>`).join('')}</div>
    ${items.length ? `<div class="items">${items.map(item).join('')}</div>` : '<p class="empty">LUMI is still sewing something nice.<br>Clothes are coming soon.</p>'}</div>${cta('Save look', 'saveLook')}`;
};

export const screens = {
  splash, hello, how, pickGoal, onboardReminders, home, drinks, calendar, achievements,
  settings, goal, reminders, lock, premium, payment, activated, subscription, wardrobe,
};
