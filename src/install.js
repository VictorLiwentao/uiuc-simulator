// The Home Screen app: the game kept on a phone's Home Screen, opening full screen from its icon, quicker to start and
// working offline. Three parts:
//   · The offline cache: pwa/sw.js, which tools/build.mjs writes into dist/ with the build's file list. It is
//     registered here once the game has loaded (never in the way of the first boot), on the live site only, or with
//     ?sw to test a build locally; ?nosw takes it and its copies away again. The manifest and icons are pwa/ too.
//   · The card that offers it. Chrome (Android, and desktop) hands over its own install prompt, which the card calls
//     from the player's tap; iPhone and iPad Safari have none, so there the card shows the steps. Any other browser
//     can't install a web app: no card, no Settings entry. It comes right after a high moment (MOMENTS) once the
//     screen is quiet, never mid-play, at most every few days, and stops after two "Not now"s (RULES). Menu ›
//     Settings has it any time.
//   · Move my campus. On iPhone and iPad a Home Screen app keeps its own storage, apart from Safari's (WebKit bug
//     181849): the icon would open on an empty campus. So the save moves by hand, through the clipboard and never the
//     internet: "Copy my campus" (the first of the iPhone steps, and Menu › Settings) puts every uiuc.* key on it as
//     one code, the Home Screen copy's first title offers "Paste my campus", and Settings can paste one any time
//     (a new phone, another browser). A pasted campus waits in sessionStorage over a reload; index.html's first
//     script puts it in place before anything reads the save.
//   · Stats: bus 'install' "offer" (the card shown), "yes" (the browser says it was added: Chrome only, Safari never
//     tells) and "launch" (opened from the icon), once per page load. (Moving a campus sends nothing.)
// Saved in localStorage 'uiuc.install': { v, play: seconds played (all visits), at: the last offer (ms), no: offers
// declined, how: times an iPhone player read the steps, yes: added }.
import { bus } from './bus.js';
import { isTouch } from './config.js';

const KEY = 'uiuc.install';
const DEV = typeof __DEV__ === 'undefined' || __DEV__ || /[?&]debug\b/.test(location.search);
const LIVE = /(^|\.)illinoissimulator\.com$|\.github\.io$/.test(location.hostname);
const RULES = {
  minPlay: 180,            // seconds of play, all visits together, before the first offer
  gap: 3 * 864e5,          // at most one offer every three days
  maxNo: 2,                // two "Not now"s and it stops offering (an iPhone player who read the steps counts too)
  quiet: 2.5,              // seconds of nothing else on screen after the moment
  stale: 120,              // a moment the screen never went quiet after is let go
};
// The high moments: bus event -> the card's kicker (the moment it follows), or nothing
const MOMENTS = {
  guide: (d) => d.phase === 'finish' && 'Guided start complete',
  race: (d) => d.phase === 'finish' && (d.medal === 'gold' || d.medal === 'silver') && (d.medal === 'gold' ? 'Gold medal' : 'Silver medal'),
  daily: (d) => d.phase === 'done' && 'Daily challenge done',
  semester: (d) => (d.n | 0) >= 2 && ((d.n | 0) === 9 ? 'You graduated' : 'New semester'),
  sill: (d) => d.phase === 'collect' && 'Feeder gifts collected',
};

// ------------------------------------------------------------------ this browser
const UA = navigator.userAgent || '';
const IPAD = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);   // (iPads say they're Macs)
// Safari itself: other iOS browsers and apps' built-in browsers can't add to the Home Screen, and say who they are
const SAFARI = (IPAD || /iPhone|iPod/.test(UA)) && /Version\/\d+[\d.]* .*Safari\//.test(UA)
  && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|YaBrowser|DuckDuckGo|FBAN|FBAV|Instagram|Line\/|Snapchat|Twitter|LinkedInApp|Pinterest/.test(UA);
const SAFARI_V = +((/Version\/(\d+)/.exec(UA) || [])[1] || 0);   // Safari 26 tucks Share into the ⋯ menu
const IOS = IPAD || /iPhone|iPod/.test(UA);   // (a Home Screen app's own UA doesn't say Safari)
export const standalone = () => {
  try { return navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)').matches; } catch { return false; }
};

// Chrome's prompt comes whenever it likes, maybe before the game is built: hold it (and keep Chrome's own banner
// away) for the player's tap
let deferred = null, live = null, addedEarly = false;
try {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  addEventListener('appinstalled', () => { deferred = null; if (live) live.added(); else addedEarly = true; });
  // the open card has the keys first (before the menu's own Esc), and keeps them from the game behind it
  addEventListener('keydown', (e) => { if (live && live.el) live.key(e); }, true);
} catch { /* no window events: no card */ }

// ------------------------------------------------------------------ the offline cache
// (a moment after the title is up: never in the way of this boot) on the live site, or with ?sw to test a build;
// ?nosw takes the worker and its copies away at once
function serviceWorker() {
  const SW = navigator.serviceWorker; if (!SW) return;
  const q = new URLSearchParams(location.search);
  if (q.has('nosw')) {
    if (SW.controller) SW.controller.postMessage({ off: true });   // (it stops keeping copies for this page too)
    SW.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))).catch(() => {})
      .then(() => self.caches && caches.keys()).then(ks => (ks || []).forEach(k => { if (k.startsWith('uiuc-')) caches.delete(k); })).catch(() => {});
    return;
  }
  if (LIVE || q.has('sw')) setTimeout(() => register(SW), 4000);
}
function register(SW) {
  // what this visit downloaded before the worker was there (or before a new deploy's worker took over): it keeps
  // copies too, from the browser's own cache, so the very next visit starts from them
  const warm = (w) => {
    if (!w) return;
    const mine = location.origin + '/';
    w.postMessage({ warm: performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(mine)) });
  };
  SW.addEventListener('controllerchange', () => warm(SW.controller));
  const had = !!SW.controller;
  // (with a worker already here, ask for a new deploy's now, not whenever the browser next gets round to it)
  SW.register('./sw.js').then((reg) => { if (had) reg.update().catch(() => {}); return SW.ready; })
    .then((reg) => warm(reg.active)).catch((e) => console.warn('offline cache unavailable', e));
}

// ------------------------------------------------------------------ Move my campus: the code
// "UIUCSIM1:" + base64 of the UTF-8 JSON { key: value } of every uiuc.* key. A pasted one is read strictly: that
// prefix and version only, string values under uiuc.* keys only, MOVE_MAX characters at most.
const CODE = 'UIUCSIM1:', STAGE = 'uiuc.move', MOVE_MAX = 1 << 20;
export function campusCode() {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('uiuc.') && k !== STAGE) o[k] = localStorage.getItem(k); }
  const b = new TextEncoder().encode(JSON.stringify(o));
  let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return CODE + btoa(bin);
}
// -> { keys, n } or { err: 'none' | 'newer' | 'broken' | 'big' | 'empty' }
export function readCode(text) {
  const t = String(text || '').slice(0, MOVE_MAX * 1.5).replace(/\s+/g, '');   // (a messages app may wrap it, or add words)
  const m = /UIUCSIM(\d+):([A-Za-z0-9+/=]*)/.exec(t);
  if (!m) return { err: 'none' };
  if (m[1] !== '1') return { err: +m[1] > 1 ? 'newer' : 'broken' };
  let o;
  try {
    const bin = atob(m[2]), b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b));
  } catch { return { err: 'broken' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { err: 'broken' };
  const keys = {}; let n = 0, size = 0;
  for (const [k, v] of Object.entries(o)) {
    if (typeof v !== 'string' || !k.startsWith('uiuc.') || k.length > 120 || k === STAGE) continue;
    if ((size += k.length + v.length) > MOVE_MAX) return { err: 'big' };
    keys[k] = v; n++;
  }
  return n ? { keys, n } : { err: 'empty' };
}
const MOVE_ERR = {
  none: 'No campus code there. Where your campus is, tap Menu › Settings › Copy my campus, then paste here.',
  newer: 'That code comes from a newer version of the game. Reload and try again.',
  broken: 'That code is cut short or changed. Copy it again and paste the whole thing.',
  big: 'That campus is too big to bring over (more than 1 MB).',
  empty: 'That campus code has nothing in it.',
};
// put a campus in place now (when sessionStorage can't carry it over the reload): everything or nothing
function applyNow(keys) {
  const L = localStorage, old = {};
  for (let i = 0; i < L.length; i++) { const k = L.key(i); if (k && k.startsWith('uiuc.')) old[k] = L.getItem(k); }
  try { for (const k in old) L.removeItem(k); for (const k in keys) L.setItem(k, keys[k]); return true; }
  catch { for (const k in keys) L.removeItem(k); for (const k in old) try { L.setItem(k, old[k]); } catch { /* as much as fits */ } return false; }
}

// ------------------------------------------------------------------ save
function load() {
  const s = { v: 1, play: 0, at: 0, no: 0, how: 0, yes: false };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && o.v === 1) {
      for (const k of ['play', 'at', 'no', 'how']) if (Number.isFinite(o[k]) && o[k] >= 0) s[k] = o[k];
      s.yes = o.yes === true;
    }
  } catch { /* a fresh start */ }
  return s;
}

// ------------------------------------------------------------------ look
const I = (p, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const GLYPH = {
  full: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  window: I('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18"/><circle cx="6.3" cy="6.8" r=".4"/><circle cx="8.6" cy="6.8" r=".4"/>'),
  fast: I('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>'),
  offline: I('<path d="M2 8.6a15 15 0 0 1 20 0M5.2 12a10 10 0 0 1 13.6 0M8.6 15.4a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r=".6"/>'),
  share: I('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M8.5 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1.5"/>', 2.2),
  add: I('<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>', 2.2),
  more: I('<circle cx="12" cy="12" r="9"/><circle cx="7.8" cy="12" r=".5"/><circle cx="12" cy="12" r=".5"/><circle cx="16.2" cy="12" r=".5"/>', 2.2),
  back: I('<path d="M14.5 5.5 8 12l6.5 6.5"/>', 2.4),
  fwd: I('<path d="M9.5 5.5 16 12l-6.5 6.5"/>', 2.4),
  book: I('<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>', 2),
  tabs: I('<rect x="4" y="7" width="12" height="13" rx="2.5"/><path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5V16"/>', 2),
  copy: I('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16"/>', 2),
  paste: I('<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7M9 11h6M9 15h4"/>', 2),
  check: I('<path d="M5 12.5 10 17.5 19 7"/>', 2.6),
};
const ICON = './pwa/icon-180.png';

const CSS = `
#inst { position: fixed; inset: 0; z-index: 56; display: flex; align-items: center; justify-content: center; font-family: var(--ui); color: var(--ink);
  padding: calc(12px + var(--sat)) calc(12px + var(--sar)) calc(12px + var(--sab)) calc(12px + var(--sal));
  background: radial-gradient(ellipse at 50% 45%, rgba(8,14,28,.3), rgba(8,14,28,.7)); opacity: 0; transition: opacity .25s ease; }
#inst.on { opacity: 1; }
#inst .ic-card { position: relative; width: min(calc(440px * var(--s)), 100%); max-height: 100%; overflow: auto; overscroll-behavior: contain; padding: 22px 24px 18px; border-radius: 18px;
  background: radial-gradient(ellipse at 18% -20%, #2c4e84, #0d1a30 70%); border: 1px solid rgba(201,163,92,.6);
  box-shadow: 0 24px 70px rgba(0,0,0,.55), inset 0 0 0 5px rgba(10,20,38,.6), inset 0 0 0 6px rgba(201,163,92,.22);
  transform: translateY(16px) scale(.96); transition: transform .4s cubic-bezier(.2,1.3,.4,1); }
#inst.on .ic-card { transform: none; }
#inst .ic-top { display: flex; gap: 15px; align-items: center; }
#inst .ic-top img { flex: none; width: calc(64px * var(--s)); height: calc(64px * var(--s)); border-radius: 22.5%; box-shadow: 0 8px 20px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.1); }
#inst.on .ic-top img { animation: icPop .7s cubic-bezier(.2,1.6,.4,1) .1s both; }
@keyframes icPop { from { transform: scale(.4) rotate(-14deg); opacity: 0; } to { transform: none; opacity: 1; } }
#inst .ic-k { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: #ffb27a; }
#inst h2 { font-family: var(--font); font-weight: 400; font-size: calc(25px * var(--s)); line-height: 1.12; margin: 4px 0 0; }
#inst .ic-d { font-size: calc(15px * var(--s)); line-height: 1.45; opacity: .9; margin: 14px 0 0; }
#inst .ic-perks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
#inst .ic-perks span { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px 9px; border-radius: 12px; background: rgba(244,234,216,.06); border: 1px solid rgba(244,234,216,.13);
  font-size: calc(12.5px * var(--s)); font-weight: 700; text-align: center; line-height: 1.2; }
#inst .ic-perks svg { width: 22px; height: 22px; color: var(--gold); flex: none; }
#inst .ic-steps { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr); gap: 10px; margin-top: 16px; }
#inst .ic-step { display: flex; flex-direction: column; align-items: center; gap: 7px; text-align: center; font-size: calc(12.5px * var(--s)); font-weight: 700; line-height: 1.25; }
#inst .ic-step i { font-style: normal; display: inline-grid; place-items: center; width: 1.5em; height: 1.5em; border-radius: 50%; background: var(--gold); color: #0d1a30; font-size: .9em; font-weight: 900; margin-right: 5px; vertical-align: 1px; }
#inst .ic-step svg { width: 1.15em; height: 1.15em; vertical-align: -3px; color: #ffd28a; }
/* the three little screens: Safari's toolbar, its share sheet, a Home Screen */
#inst .ic-scr { position: relative; width: 100%; height: calc(88px * var(--s)); border-radius: 12px; overflow: hidden; background: linear-gradient(180deg, #1f3358, #0f1c33); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
#inst .ic-bar { position: absolute; left: 6%; right: 6%; bottom: 8%; height: 24%; border-radius: 9px; background: rgba(246,246,250,.96); display: flex; align-items: center; justify-content: space-around; color: #0a7cff; padding: 0 4%; }
#inst .ic-bar.top { top: 8%; bottom: auto; }
#inst .ic-bar > svg { width: 11px; height: 11px; flex: none; }
#inst .ic-bar .url { flex: 1; height: 58%; margin: 0 6%; border-radius: 6px; background: rgba(0,0,0,.07); }
#inst .ic-hot { position: relative; flex: none; width: 14px; height: 14px; margin: 0 3px; color: #0a7cff; display: grid; place-items: center; }
#inst .ic-hot svg { width: 14px; height: 14px; }
#inst .ic-hot::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid #ff7a1f; box-shadow: 0 0 10px rgba(255,122,31,.8); animation: icRing 1.4s ease-in-out infinite; }
@keyframes icRing { 0%, 100% { transform: scale(.85); opacity: 1; } 50% { transform: scale(1.12); opacity: .55; } }
#inst .ic-page { position: absolute; left: 6%; right: 6%; top: 8%; height: 52%; border-radius: 7px; background: linear-gradient(160deg, #3f6aa8, #18294a 70%); opacity: .7; }
#inst .ic-bar.top + .ic-page { top: auto; bottom: 8%; }
#inst .ic-sheet { position: absolute; left: 5%; right: 5%; bottom: 0; top: 14%; border-radius: 10px 10px 0 0; background: rgba(246,246,250,.97); padding: 7% 5%; display: flex; flex-direction: column; gap: 8%; }
#inst .ic-row { display: flex; align-items: center; gap: 4px; height: 26%; padding: 0 5px; border-radius: 6px; background: #fff; color: #1c1c1e; font-size: 7.5px; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; }
#inst .ic-row svg { width: 11px; height: 11px; flex: none; color: #3a3a3c; }
#inst .ic-row.dim { opacity: .45; }
#inst .ic-row.hot { position: relative; box-shadow: 0 0 0 2px #ff7a1f, 0 0 12px rgba(255,122,31,.7); animation: icRow 1.4s ease-in-out infinite; }
@keyframes icRow { 50% { box-shadow: 0 0 0 2px #ff7a1f, 0 0 4px rgba(255,122,31,.3); } }
#inst .ic-home { background: linear-gradient(150deg, #5a7fc7, #8a6bb8 55%, #c77d8e); display: grid; grid-template-columns: repeat(3, 22px); justify-content: center; gap: 9px 10px; padding-top: 12px; align-content: start; }
#inst .ic-home b { width: 22px; height: 22px; border-radius: 24%; background: rgba(255,255,255,.28); }
#inst .ic-home .me { position: relative; display: block; width: 22px; height: 22px; }
#inst .ic-home .me img { width: 100%; height: 100%; border-radius: 24%; display: block; box-shadow: 0 0 0 2px #ffd28a, 0 0 14px rgba(255,210,138,.9); animation: icPop .8s cubic-bezier(.2,1.6,.4,1) .5s both; }
#inst .ic-home .me span { position: absolute; left: 50%; top: 104%; transform: translateX(-50%); font-size: 7.5px; font-weight: 700; color: #fff; white-space: nowrap; text-shadow: 0 1px 2px rgba(0,0,0,.6); }
#inst .ic-note { margin-top: 12px; font-size: calc(13px * var(--s)); line-height: 1.4; opacity: .75; }
#inst .ic-note svg { width: 1.1em; height: 1.1em; vertical-align: -3px; }
#inst .ic-btns { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap-reverse; }
#inst .ic-btns button { flex: 1 1 auto; font-weight: 800; font-size: calc(14px * var(--s)); letter-spacing: .08em; text-transform: uppercase; padding: 12px 18px; min-height: 46px; border-radius: 999px;
  border: 1px solid rgba(244,234,216,.28); background: rgba(244,234,216,.07); color: var(--ink); transition: filter .15s, border-color .15s; }
#inst .ic-btns button:hover, #inst .ic-btns button:focus-visible { border-color: rgba(201,163,92,.9); outline: none; }
#inst .ic-btns .gold { background: var(--gold); border-color: var(--gold); color: #0d1a30; box-shadow: 0 8px 22px rgba(201,163,92,.28); }
#inst .ic-btns .gold:hover, #inst .ic-btns .gold:focus-visible { filter: brightness(1.08); }
#inst kbd { font: 700 .8em var(--ui); padding: 0 6px; margin-left: 6px; border-radius: 6px; border: 1px solid currentColor; border-bottom-width: 2px; opacity: .7; letter-spacing: 0; }
/* Move my campus: the copy step, the paste box, a line for what went wrong */
#inst .ic-move { display: grid; grid-template-columns: minmax(0, 1fr); gap: 7px; margin-top: 16px; padding: 12px 14px 14px; border-radius: 14px; background: rgba(201,163,92,.09); border: 1px solid rgba(201,163,92,.38); }
#inst .ic-mh { font-size: calc(13.5px * var(--s)); font-weight: 800; }
#inst .ic-mh i { font-style: normal; display: inline-grid; place-items: center; width: 1.5em; height: 1.5em; border-radius: 50%; background: var(--gold); color: #0d1a30; font-size: .85em; font-weight: 900; margin-right: 7px; vertical-align: 1px; }
#inst .ic-mt { font-size: calc(13px * var(--s)); line-height: 1.4; opacity: .85; }
#inst .ic-copy { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; margin-top: 3px; border-radius: 999px; border: 1px solid var(--gold); background: rgba(201,163,92,.16); color: var(--ink);
  font-weight: 800; font-size: calc(13.5px * var(--s)); letter-spacing: .08em; text-transform: uppercase; transition: background .2s, border-color .2s, color .2s; }
#inst .ic-copy svg { width: 17px; height: 17px; flex: none; }
#inst .ic-copy.ok, .gm-btn.mv-ok { border-color: #7fd49a; background: rgba(127,212,154,.15); color: #c9f2d5; }
#inst .ic-code, .mv-code { display: block; width: 100%; box-sizing: border-box; height: 64px; resize: none; border-radius: 10px; border: 1px solid rgba(244,234,216,.25); background: rgba(5,10,22,.6); color: var(--ink);
  font: 12px/1.35 ui-monospace, Menlo, monospace; padding: 8px 10px; word-break: break-all; -webkit-user-select: text; user-select: text; }
.mv-code { margin-top: 10px; }
#inst .ic-paste { margin-top: 14px; display: grid; gap: 8px; }
#inst .ic-paste.hidden { display: none; }
#inst .ic-paste button { justify-self: end; font-weight: 800; font-size: calc(13px * var(--s)); letter-spacing: .08em; text-transform: uppercase; padding: 10px 18px; min-height: 42px; border-radius: 999px; border: 1px solid var(--gold); background: rgba(201,163,92,.16); color: var(--ink); }
#inst .ic-err { margin-top: 10px; font-size: calc(13.5px * var(--s)); line-height: 1.4; color: #ffb27a; }
#inst .ic-err:empty { display: none; }
#inst .ic-btns button svg { width: 1.2em; height: 1.2em; vertical-align: -3px; margin-right: 7px; }
.mv-btns { display: flex; flex-wrap: wrap; gap: 8px; } .mv-btns .gm-btn { flex: 1 1 auto; }
#inst .ic-code:focus, .mv-code:focus { outline: none; border-color: var(--gold); box-shadow: 0 0 0 3px rgba(201,163,92,.25); }
@media (max-width: 420px) { #inst .ic-card { padding: 18px 16px 14px; } #inst h2 { font-size: calc(22px * var(--s)); } #inst .ic-steps { gap: 7px; } #inst .ic-step { font-size: calc(11.5px * var(--s)); } }
@media (max-height: 520px) {
  #inst .ic-card { width: min(calc(600px * var(--s)), 100%); padding: 14px 18px 12px; }
  #inst .ic-top img { width: 48px; height: 48px; } #inst h2 { font-size: calc(21px * var(--s)); }
  #inst .ic-d { margin-top: 8px; font-size: calc(14px * var(--s)); } #inst .ic-perks { margin-top: 8px; }
  #inst .ic-perks { margin-top: 10px; } #inst .ic-perks span { flex-direction: row; justify-content: center; padding: 7px 4px; } #inst .ic-perks svg { width: 18px; height: 18px; }
  #inst .ic-steps { margin-top: 10px; } #inst .ic-scr { height: 64px; } #inst .ic-btns { margin-top: 12px; }
  #inst .ic-sheet { justify-content: center; top: 12%; } #inst .ic-row.dim { display: none; } #inst .ic-row { height: 42%; }
  #inst .ic-home { padding-top: 7px; gap: 6px 10px; } #inst .ic-home .me span { display: none; }
  #inst .ic-move { grid-template-columns: minmax(0, 1fr) auto; margin-top: 10px; padding: 9px 12px; gap: 3px 14px; }
  #inst .ic-move .ic-copy { grid-column: 2; grid-row: 1 / span 2; margin: 0; padding: 0 16px; }
  /* (the iPhone steps on a phone held sideways: the steps say it all, so no perks and no footnote) */
  #inst .ic-card:has(.ic-move) .ic-perks, #inst .ic-card:has(.ic-move) .ic-note { display: none; }
  #inst .ic-card:has(.ic-move) .ic-scr { height: 58px; }
  #inst .ic-card:has(.ic-move) .ic-step { gap: 4px; }
}
`;

export class Install {
  constructor(game) {
    this.g = game; live = this;
    this.s = load();
    this.skew = 0;              // (tests move the clock: setNow)
    this.want = null;           // a high moment waiting for a quiet screen: { kicker, t }
    this.quietT = 0; this.checkT = 0; this.saveT = 20; this.el = null; this.told = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    // opened from the icon: once per page load. (start_url carries ?from=icon; it's tidied out of the address)
    // (cut out by hand: the rest of the address stays exactly as it was, flags like ?debug included)
    const fromIcon = /[?&]from=icon(?=&|$)/.test(location.search);
    if (fromIcon) try { history.replaceState(history.state, '', location.pathname + location.search.replace(/[?&]from=icon(?=&|$)/, '').replace(/^&/, '?') + location.hash); } catch { /* the address keeps it */ }
    if (standalone() || fromIcon) { bus.emit('install', { phase: 'launch' }); if (!this.s.yes) { this.s.yes = true; this.save(); } }
    // over the title, once it's up: how a pasted campus went (index.html put it in place), or, on an iPhone's Home
    // Screen copy opening with no save at all, the offer to bring the campus over from Safari
    this.titleCard = window.__moved === 1 ? 'moved' : window.__moved === -1 ? 'unmoved'
      : IOS && standalone() && window.__saveKeys === 0 ? 'bring' : null;
    if (addedEarly) this.added();
    for (const [ev, f] of Object.entries(MOMENTS)) bus.on(ev, (d) => { let k = null; try { k = f(d || {}); } catch { /* not this one */ } if (k) this.moment(k); });
    addEventListener('pagehide', () => this.save());
    addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    try { serviceWorker(); } catch (e) { console.warn('offline cache', e); }
  }
  save() { if (!this.moving) try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode: no memory of it */ } }
  now() { return Date.now() + this.skew; }
  setNow(ms) { if (DEV) this.skew = ms - Date.now(); }

  // how this browser puts the game on the Home Screen: 'prompt' (Chrome's), 'ios' (Safari's steps), or null
  how() { return standalone() ? null : deferred ? 'prompt' : SAFARI ? 'ios' : null; }
  // may a high moment offer the card now?
  eligible() {
    const s = this.s, how = this.how();
    if (!how || s.yes || this.el || s.play < RULES.minPlay || this.now() - s.at < RULES.gap) return false;
    return s.no + (how === 'ios' ? s.how : 0) < RULES.maxNo;
  }
  moment(kicker) { if (this.eligible()) { this.want = { kicker, t: 0 }; this.quietT = 0; } }

  // nothing else on screen or going on: playing, standing still, no race, menu, interior, dialogue, guided start step,
  // splash, banner or card (and nothing anyone else put in the middle of the screen)
  quiet() {
    const g = this.g, h = g.hud, f = g.fun, G = g.gadgets, A = g.activities, P = g.player;
    if (g.state !== 'play' || !h || h.modalOpen || (h._menu && h._menu.isOpen) || (g.title && g.title.isOpen) || h.root.classList.contains('hidden')) return false;
    if (g.indoors || (g.interiors && g.interiors.inside) || (g.guide && g.guide.run)) return false;
    if (f && (f.busy() || (f.dlg && f.dlg.on) || performance.now() < ((f.ui && f.ui.splashUntil) || 0))) return false;
    if ((A && (A.chimeUI || A.pp)) || (G && ((G.cannon && G.cannon.busy) || (G.air && G.air.active && G.air.mode !== 'roof')))) return false;
    if (h.bannerTimer > 0 || (g.daily && g.daily.splash)) return false;
    if (P && ((!P.onGround && !P.boarding) || Math.abs(P.speed || 0) > 0.8)) return false;   // (a pause in play: standing still)
    if (document.querySelector('.fun-card, #soc-card.on, #soc-res.on, .modal')) return false;
    // a card of any kind showing in the middle of the screen (something painted there that takes taps; the touch
    // look area is see-through), down to the 3D view
    for (const e of document.elementsFromPoint(innerWidth / 2, innerHeight / 2)) {
      if (e === g.renderer.domElement) break;
      const cs = getComputedStyle(e), bg = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor), a = bg ? +(bg[1].split(',')[3] ?? 1) : 0;
      if (a < 0.1 && cs.backgroundImage === 'none') continue;
      if (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : +cs.opacity > 0.05) return false;
    }
    return true;
  }
  update(dt) {
    const g = this.g;
    if (g.state === 'play') { this.s.play += dt; if ((this.saveT -= dt) <= 0) { this.saveT = 20; this.save(); } }
    // (the title menu up, nothing over it: no picker, menu or dialog; a moment after it appears)
    const atTitle = this.titleCard && !this.el && window.__ready && g.state === 'title' && !g.hud.modalOpen && !(g.hud._menu && g.hud._menu.isOpen)
      && !(g.title && g.title.isOpen) && document.getElementById('tmenu') && !document.getElementById('curtain').classList.contains('gone');
    this.titleT = atTitle ? (this.titleT || 0) + dt : 0;
    if (this.titleT > 1.2) {
      const c = this.titleCard; this.titleCard = null;
      try { if (c === 'bring') this.bring('title'); else this.moved(c === 'moved'); } catch (e) { console.warn('move my campus', e); }
    }
    const w = this.want; if (!w) return;
    if ((w.t += dt) > RULES.stale) { this.want = null; return; }
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 0.25;
    let q = false; try { q = this.quiet(); } catch (e) { q = false; }
    this.quietT = q ? this.quietT + 0.25 : 0;
    if (this.quietT >= RULES.quiet) { this.want = null; if (this.eligible()) this.open(w.kicker, 'moment'); }
  }

  // ------------------------------------------------------------------ the cards
  // One dialog at a time (#inst): html for the card, and act(what, button) for its buttons (data-a); Esc and a tap
  // outside the card are act('no'), Enter is act('yes'). from 'moment' (the offer after a high moment) or 'title'
  // hold the game while it's up; from 'settings' the menu already does.
  sheet(html, from, mode, act) {
    const g = this.g;
    const el = this.el = document.createElement('div'); el.id = 'inst';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'inst-t');
    el.innerHTML = `<div class="ic-card">${html}</div>`;
    this.from = from; this.mode = mode; this.act = act;
    this.bindBtns();
    el.addEventListener('pointerdown', (e) => { if (e.target === el) this.act('no'); });   // (a tap outside the card)
    el.addEventListener('touchmove', (e) => { if (!e.target.closest('.ic-card')) e.preventDefault(); }, { passive: false });
    document.body.appendChild(el);
    if (document.pointerLockElement) document.exitPointerLock();
    if (from !== 'settings') {
      this.paused = g.state === 'play'; if (this.paused) g.state = 'paused';
      g.hud.modalOpen = true;
    }
    requestAnimationFrame(() => { el.classList.add('on'); this.focus(); });
  }
  bindBtns() { for (const b of this.el.querySelectorAll('[data-a]')) b.onclick = () => this.act(b.dataset.a, b); }
  focus() { const b = !isTouch && this.el && this.el.querySelector('.ic-btns .gold'); if (b) b.focus({ preventScroll: true }); }
  // a new face for the open card (a step of the paste): same dialog, new buttons
  swap(html) { if (!this.el) return; this.el.querySelector('.ic-card').innerHTML = html; this.bindBtns(); this.focus(); }
  btns(no, yes, glyph = '') {
    return `<div class="ic-btns">${no ? `<button data-a="no">${no}${isTouch ? '' : '<kbd>Esc</kbd>'}</button>` : ''}<button class="gold" data-a="yes">${glyph}${yes}${isTouch ? '' : '<kbd>Enter</kbd>'}</button></div>`;
  }
  top(kicker, title) { return `<div class="ic-top"><img src="${ICON}" alt=""><div><div class="ic-k">${kicker}</div><h2 id="inst-t">${title}</h2></div></div>`; }

  // The offer: from 'moment' or 'settings'
  open(kicker, from = 'settings') {
    const how = this.how();
    if (!how || this.el) return false;
    const touch = isTouch || IPAD, desk = how === 'prompt' && !touch;
    const perks = [[desk ? GLYPH.window : GLYPH.full, desk ? 'Its own window' : 'Full screen'], [GLYPH.fast, 'Starts faster'], [GLYPH.offline, 'Works offline']];
    this.sheet(`${this.top(kicker || 'Home Screen', desk ? 'Keep campus one click away' : 'Keep campus on your Home Screen')}
      <div class="ic-perks">${perks.map(([i, t]) => `<span>${i}${t}</span>`).join('')}</div>
      ${how === 'ios' ? this.steps() : `<div class="ic-d">${desk ? 'Install it as an app and campus is one click away, with a new daily challenge every day.' : 'One tap and you’re back on the Quad, with a new daily challenge every day.'}</div>`}
      ${this.btns('Not now', how === 'ios' ? 'Got it' : desk ? 'Install' : 'Add to Home Screen')}`,
    from, how, (a, b) => (a === 'copy' ? this.copy(b) : this.answer(a === 'yes')));
    if (from === 'moment') { this.s.at = this.now(); this.save(); }
    bus.emit('install', { phase: 'offer' });
    return true;
  }
  // the iPhone / iPad steps: copy the campus (the Home Screen copy starts with an empty one), then three little screens
  steps() {
    const tuck = SAFARI_V >= 26 && !IPAD;   // Safari 26's compact bar: Share is in the ⋯ menu beside the address
    const bar = tuck ? `<div class="ic-bar">${GLYPH.back}<span class="url"></span><span class="ic-hot">${GLYPH.more}</span></div>`
      : `<div class="ic-bar${IPAD ? ' top' : ''}">${GLYPH.back}${GLYPH.fwd}<span class="ic-hot">${GLYPH.share}</span>${GLYPH.book}${GLYPH.tabs}</div>`;
    const two = tuck ? `Tap ${GLYPH.more} then Share` : `Tap ${GLYPH.share} Share${IPAD ? ' at the top' : ''}`;
    return `<div class="ic-move"><div class="ic-mh"><i>1</i>Bring your campus along</div>
        <div class="ic-mt mv-note">The Home Screen copy starts empty on ${IPAD ? 'iPad' : 'iPhone'}. Copy yours now and paste it when the icon opens.</div>
        <button class="ic-copy" data-a="copy">${GLYPH.copy}Copy my campus</button></div>
      <div class="ic-steps">
      <div class="ic-step"><div class="ic-scr">${bar}<div class="ic-page"></div></div><span><i>2</i>${two}</span></div>
      <div class="ic-step"><div class="ic-scr"><div class="ic-sheet"><div class="ic-row dim">${GLYPH.copy}Copy</div><div class="ic-row hot">${GLYPH.add}Add to Home Screen</div><div class="ic-row dim">${GLYPH.book}Add Bookmark</div></div></div><span><i>3</i>Add to Home Screen</span></div>
      <div class="ic-step"><div class="ic-scr ic-home"><b></b><b></b><b></b><b></b><span class="me"><img src="${ICON}" alt=""><span>UIUC Sim</span></span><b></b></div><span><i>4</i>Tap Add</span></div></div>
      <div class="ic-note">${tuck ? `No ${GLYPH.more}? Then Share ${GLYPH.share} is right in Safari’s toolbar.` : `Scroll down the share sheet if Add to Home Screen isn’t in sight.`}</div>`;
  }
  answer(yes) {
    const how = this.mode, from = this.from;
    if (yes && how === 'prompt' && deferred) {
      const p = deferred; deferred = null;
      this.close();
      // Chrome's own dialog takes it from here (prompt() has to come straight from the tap)
      try {
        p.prompt();
        Promise.resolve(p.userChoice).then((c) => { if (c && c.outcome === 'accepted') this.added(); else if (from === 'moment') { this.s.no++; this.save(); } }).catch(() => {});
      } catch (e) { console.warn('install prompt', e); }
      return;
    }
    if (from === 'moment') { if (yes) this.s.how++; else this.s.no++; this.save(); }   // ("Got it" on an iPhone: they know how now)
    this.close();
  }
  close() {
    const el = this.el, g = this.g; if (!el) return;
    this.el = null; el.classList.remove('on'); setTimeout(() => el.remove(), 260);
    if (this.from !== 'settings') { g.hud.modalOpen = false; if (this.paused && g.state === 'paused') g.state = 'play'; this.paused = false; }
  }
  key(e) {
    e.stopImmediatePropagation();   // (the game and the menu behind don't hear keys while it's up)
    const t = e.target, onBtn = !!(t && t.closest && t.closest('#inst button')), typing = !!(t && t.closest && t.closest('#inst textarea'));
    if (e.code === 'Tab' || (onBtn && /^(Enter|NumpadEnter|Space)$/.test(e.code)) || (typing && e.code !== 'Escape')) return;   // (buttons and the paste box work as such)
    e.preventDefault();
    if (e.code === 'Escape') this.act('no');
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') this.act('yes');
  }

  // ------------------------------------------------------------------ Move my campus
  // Copy: the code onto the clipboard, straight from the tap. Where the clipboard says no, the code is shown to copy by
  // hand. note: where to say how it went.
  copy(btn, note = btn && btn.parentElement && btn.parentElement.querySelector('.mv-note')) {
    let code = null;
    try { this.save(); code = campusCode(); } catch (e) { console.warn('copy my campus', e); }
    const done = (ok) => {
      if (!btn || !btn.isConnected) return;
      if (ok) {
        btn.classList.add(btn.classList.contains('gm-btn') ? 'mv-ok' : 'ok'); btn.innerHTML = (btn.classList.contains('gm-btn') ? '' : GLYPH.check) + 'Copied';
        if (note) note.textContent = this.mode === 'ios' && this.el ? 'Copied. Paste it when the icon opens: it asks.' : 'Copied. Open the game where you want it, then Menu › Settings › Paste a campus.';
        return;
      }
      if (note) note.textContent = code ? 'Your phone didn’t let the game copy it. Press and hold the code below, then Copy.' : 'Couldn’t read the campus on this device.';
      if (code && note && !note.parentElement.querySelector('.mv-code, .ic-code')) {
        const ta = document.createElement('textarea'); ta.className = note.closest('#inst') ? 'ic-code' : 'mv-code'; ta.readOnly = true; ta.value = code;
        note.after(ta); ta.focus(); ta.select();
      }
    };
    if (!code) { done(false); return; }
    try { navigator.clipboard.writeText(code).then(() => done(true), () => done(false)); } catch { done(false); }
  }
  // Paste: from 'title' (the Home Screen copy's first launch) or 'settings'
  bring(from) {
    if (this.el) return;
    const first = from === 'title';
    this.sheet(`${this.top(first ? 'Welcome' : 'Move my campus', first ? 'Bring your campus from Safari' : 'Paste a campus')}
      <div class="ic-d">${first ? 'Your acorns, passport and progress are still in Safari. Copied them there? Paste them in here.'
        : 'Copied your campus somewhere else (Menu › Settings › Copy my campus)? Paste it here and it takes the place of this one.'}</div>
      <div class="ic-paste hidden"><textarea class="ic-code" placeholder="Paste the code here" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea><button data-a="go">Bring it over</button></div>
      <div class="ic-err" aria-live="polite"></div>
      ${this.btns(first ? 'Start fresh' : 'Cancel', 'Paste my campus', GLYPH.paste)}`,
    from, 'bring', (a) => {
      if (a === 'no') this.close();
      else if (a === 'go') this.take(this.el.querySelector('.ic-code').value);
      else if (a === 'yes') this.paste();
    });
  }
  // the clipboard, read only from that tap (iPhone shows its own Paste button first); else a box to paste into
  paste() {
    const C = navigator.clipboard, box = () => this.byHand();
    if (!C || !C.readText) { box(); return; }
    try { C.readText().then((t) => { if (this.el && this.mode === 'bring') this.take(t); }, box); } catch { box(); }
  }
  byHand(err) {
    if (!this.el) return;
    const p = this.el.querySelector('.ic-paste'); if (!p) return;
    p.classList.remove('hidden');
    if (err) this.el.querySelector('.ic-err').textContent = err;
    else if (!this.el.querySelector('.ic-err').textContent) this.el.querySelector('.ic-err').textContent = 'Paste the code into the box: press and hold, then Paste.';
    const ta = p.querySelector('textarea'); ta.focus({ preventScroll: true });
  }
  take(text) {
    if (!this.el) return;
    const r = readCode(text);
    if (r.err) { this.byHand(MOVE_ERR[r.err]); return; }
    // a device that has a campus of its own asks first
    if (window.__saveKeys !== 0 || this.s.play > 60) {
      this.mode = 'confirm';
      this.swap(`${this.top('Move my campus', 'Replace the campus here?')}
        <div class="ic-d">The acorns and progress on this ${IOS ? (IPAD ? 'iPad' : 'iPhone') : 'device'} give way to the campus you pasted. There’s no going back.</div>
        ${this.btns('Keep this one', 'Replace')}`);
      this.act = (a) => (a === 'yes' ? this.move(r.keys) : this.close());
      return;
    }
    this.move(r.keys);
  }
  // the pasted campus takes over: it waits over a reload, and index.html puts it in place first thing
  move(keys) {
    this.moving = true;   // (this page saves nothing more of its own)
    let staged = false;
    try { sessionStorage.setItem(STAGE, JSON.stringify(keys)); staged = true; } catch { /* no session storage: in place now */ }
    if (!staged && !applyNow(keys)) { this.moving = false; this.byHand('This device is out of room for that campus. Nothing changed.'); return; }
    this.act = () => {};
    this.swap(`${this.top('Move my campus', 'Bringing your campus over…')}<div class="ic-d">Campus reopens in a moment.</div>`);
    setTimeout(() => location.reload(), 500);
  }
  // after the reload
  moved(ok) {
    this.sheet(`${this.top('Move my campus', ok ? 'Your campus is here' : 'That campus didn’t fit')}
      <div class="ic-d">${ok ? 'Acorns, passport and progress came over with it. Welcome back.' : 'This device ran out of room for it, so nothing changed.'}</div>
      ${this.btns(null, ok ? 'Let’s go' : 'OK')}`, 'title', 'moved', () => this.close());
  }

  // the browser says it's on the Home Screen now (Chrome only; Safari never tells)
  added() {
    if (this.told) return; this.told = true;
    this.s.yes = true; this.save();
    if (this.el) this.close();
    bus.emit('install', { phase: 'yes' });
    if (this.g.state === 'play') this.g.hud.toast('Home Screen', 'UIUC Sim is on your Home Screen now. See you on the Quad.', 4200);
  }

  // ------------------------------------------------------------------ Menu › Settings
  // The Home Screen entry (when this browser can add it, or it's added), and Move my campus (always)
  settingsCard() { return this.homeCard() + this.moveCard(); }
  homeCard() {
    const how = this.how(), desk = how === 'prompt' && !(isTouch || IPAD);
    if (standalone()) return `<div class="gm-card"><h3>Home Screen</h3><div class="gm-note" style="margin:0">${isTouch || IPAD ? 'You’re playing from your Home Screen: full screen' : 'You’re playing in the app: its own window'}, quicker to start, and it works offline.</div></div>`;
    if (how) return `<div class="gm-card"><h3>Home Screen</h3><div class="gm-note" style="margin:0 0 12px">${desk ? 'Install campus as an app: its own window, quicker to start, and it works offline.' : 'Keep campus on your Home Screen: it opens full screen, starts faster and works offline.'}</div><button class="gm-btn gold" id="s-install">${desk ? 'Install as an app' : 'Add to Home Screen'}</button></div>`;
    if (this.s.yes) return `<div class="gm-card"><h3>Home Screen</h3><div class="gm-note" style="margin:0">Campus is on your ${isTouch ? 'Home Screen' : 'computer'} as an app. Open it from there for ${isTouch ? 'full screen' : 'its own window'}.</div></div>`;
    return '';
  }
  moveCard() {
    return `<div class="gm-card"><h3>Move my campus</h3><div class="gm-note mv-note" style="margin:0 0 12px">${IOS ? 'Going to the Home Screen app, another browser or a new phone?' : 'Going to another browser, another computer or your phone?'} Copy your campus here, then paste it there. It goes by your clipboard, never the internet.</div>
      <div class="mv-btns"><button class="gm-btn" id="s-mv-copy">Copy my campus</button><button class="gm-btn" id="s-mv-paste">Paste a campus</button></div></div>`;
  }
  bindSettings(root) {
    const b = root.querySelector('#s-install'); if (b) b.onclick = () => this.open('Home Screen', 'settings');
    const c = root.querySelector('#s-mv-copy'); if (c) c.onclick = () => this.copy(c, c.closest('.gm-card').querySelector('.mv-note'));
    const v = root.querySelector('#s-mv-paste'); if (v) v.onclick = () => this.bring('settings');
  }
}
