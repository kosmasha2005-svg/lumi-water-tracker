// Shared markup helpers and layers (toast, modal).
import { state } from './store.js';
import { WARDROBE } from './data.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const comma = (n) => n.toLocaleString('en-US');                 // 1,250 on the glass
export const spaced = (n) => comma(n).replace(/,/g, '\u00a0');         // 1 250 everywhere else
export const img = (name, cls = '', style = '') => `<img src="assets/${name}.${name === 'lumi-reward' ? 'png' : 'svg'}" alt="" class="${cls}" style="${style}" draggable="false">`;

const EN = 'en-GB';
export const fmtDay = (d, weekday = 'short') => `${d.toLocaleDateString(EN, { weekday })}, ${d.getDate()} ${d.toLocaleDateString(EN, { month: 'long' })}`;
export const monthName = (d) => d.toLocaleDateString(EN, { month: 'long' });
export const dotDate = (key) => key.split('-').reverse().join('.');

export const cta = (label, act, { cls = '', arg = '' } = {}) => `<button class="cta ${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
export const nav = (title, back = 'Back') => `
  <header class="nav"><button class="nav-back" data-act="back">${img('ic-back')}${back}</button><h1>${title}</h1></header>`;
export const tabs = (items, active, act) => `
  <div class="tabs" role="tablist">${items.map(([id, label]) => `
    <button role="tab" aria-selected="${id === active}" data-act="${act}" data-arg="${id}">${label}</button>`).join('')}</div>`;
export const sectionLabel = (t, right = '') => `<div class="label-row"><h2 class="label">${t}</h2>${right}</div>`;

/** Icon of a drink at any size; three base drinks carry the glyph in one asset. */
export function drinkIcon(d) {
  if (d.solid) return `<span class="drink-ic">${img(`d-${d.id}`)}</span>`;
  if (d.custom) return `<span class="drink-ic"><i style="background:${d.color};border-color:${d.ring}"></i>${img('g-latte', 'glyph')}</span>`;
  return `<span class="drink-ic">${img(`d-${d.id}`)}${img(`g-${d.id}`, 'glyph')}</span>`;
}

/** LUMI in the chosen look. */
export function lumi({ mood = 'calm', look = state.look, wear = true, cls = '' } = {}) {
  const find = (kind) => WARDROBE[kind].find((i) => i.id && i.id === look[kind]);
  const hat = wear && find('hat'), glasses = wear && find('glasses');
  return `<span class="lumi ${mood} ${cls}" data-color="${look.color}">
    ${img(mood === 'happy' ? 'lumi-celebrate' : 'lumi-wardrobe', 'face')}
    ${glasses ? img(glasses.big || glasses.img, 'glasses') : ''}${hat ? img(hat.big || hat.img, 'hat') : ''}</span>`;
}
export const lumiTile = (cls = '') => `<span class="lumi-tile ${cls}">${lumi({ wear: false })}</span>`;

/* ---------- toast ---------- */
let toastTimer;
export function toast(text, { icon = 'toast-check', y, ms = 2400 } = {}) {
  const slot = $('#toast');
  slot.style.bottom = y ? `${y}px` : '';
  slot.innerHTML = `<div class="toast">${icon ? img(icon) : ''}<span>${esc(text)}</span></div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(clearToast, ms);
}
export function clearToast() { clearTimeout(toastTimer); $('#toast').innerHTML = ''; document.body.classList.remove('has-home-toast'); }

/* ---------- modal ---------- */
let returnFocus = null;
export function modal(html, { cls = '', dismiss = 'close' } = {}) {
  const open = Boolean($('#modal').firstChild);
  if (!open) returnFocus = document.activeElement;
  $('#modal').innerHTML = `<div class="dim" ${dismiss ? `data-act="${dismiss}"` : ''}></div><div class="modal ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  $('#screen').inert = true;
  $('#modal .modal').focus({ preventScroll: true });
}
export function closeModal() {
  if (!$('#modal').firstChild) return;
  $('#modal').innerHTML = '';
  $('#screen').inert = false;
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
}
export const iosAlert = (title, text, no, yes) => modal(`
  <h2>${title}</h2><p>${text}</p>
  <div class="alert-actions"><button data-act="${no[1]}">${no[0]}</button><button data-act="${yes[1]}"><b>${yes[0]}</b></button></div>`,
  { cls: 'ios-alert', dismiss: no[1] });
