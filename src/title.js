// The front door and the place picker.
//
//  · Title menu (over the live flyover, built into #curtain): one obvious primary action. Returning players get
//    "Continue" with where and how long ago (spawns.last(); back inside the building if that's where they were), new
//    players get "Play" (at the Alma Mater). Then "Choose where to start", and Dress for class / Settings. With a
//    keyboard (computers, touch-screen laptops too) the primary is focused and Enter or Space plays; arrows move; after a
//    few seconds with nothing pressed the primary gently glows.
//    The old #menu buttons stay in the DOM, hidden (hud.js binds them by id); this module binds its own buttons and
//    starts play through game.hud.startPlay(spawn).
//  · Picker (start from the title, or Menu > Travel in game): places grouped the way students think of campus
//    (spawns.js PLACES / GROUPS), search, group chips, "Where you left off" and "Surprise me". Selecting a place flies
//    the live 3D camera there behind the menu (like a spawn select), with its name, one line, a small campus map with
//    pins, and a big "Start here"; the ten hero buildings also offer "Start inside" (game.interiors.enter(door)).
//    You can choose to arrive on foot, on the bike or on the hoverboard (player.setBike / setBoard).
//    Desktop: list on the left, card bottom-right, map top-right. Phone: a bottom sheet with the card in thumb reach;
//    the camera's view is offset so the place sits in the open part of the screen.
//    Keys: ↑↓ choose, ←→ group, type to search, Enter start, Shift+Enter start inside, Esc back.
//  · A shared link (share.js): the title opens with its card (a friend's race time to beat, or a spot) and a Play button
//    that goes straight there; the picker lists a shared spot first.
//  · Your squirrel feeder (sill.js): with gifts waiting, the title opens with its card the same way; the picker always
//    lists "Your feeder" once you have one.
//  Hooks: game.title.openPicker({ onPick, back }) (spawns.openPicker and the menu's Travel tab use it);
//    game.title.camera(dt) drives the camera while the picker is open (main.js), returns false otherwise.
import * as THREE from 'three';
import { PLACES, GROUPS, ago, shortName } from './spawns.js';
import { isTouch } from './config.js';
import { phoneRules } from './quality.js';
import { FEEDER_ICON } from './sill.js';

const esc = (s) => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const GL = Object.fromEntries(GROUPS);
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
const DOOR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21"/><circle cx="14.5" cy="12.5" r="1" fill="currentColor"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
const DICE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/></svg>';
const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>';
const ARRIVE = [['foot', 'Walk'], ['bike', 'Bike'], ['board', 'Board']];
// a keyboard to hand: a computer, and a laptop with a touch screen too (it has a trackpad; quality.js tells it from a
// tablet). The title then shows its keys and has its primary button focused; phones and tablets get neither.
const keysHere = () => !isTouch || (matchMedia('(any-pointer: fine)').matches && !phoneRules());
// the title's one obvious action gently glows after this long with nothing pressed (a game's "press start")
const NUDGE_S = 4.5;

const CSS = `
#tmenu .tm-share { padding: 16px 18px 18px 20px; border-radius: 18px; background: rgba(10,18,34,0.74); border: 1px solid rgba(201,163,92,0.8); box-shadow: 0 14px 36px rgba(0,0,0,0.35);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); animation: tmShare 0.6s cubic-bezier(.2,1.2,.3,1) 0.15s both; }
@keyframes tmShare { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: none; } }
#tmenu .tm-share .tm-sk { font-size: calc(12.5px * var(--s)); font-weight: 800; letter-spacing: 0.22em; text-transform: uppercase; color: #ffb27a; text-shadow: none; }
#tmenu .tm-share .tm-st { font: 400 calc(23px * var(--s)) / 1.25 var(--font); margin: 6px 0 14px; text-wrap: balance; }
#tmenu .tm-share .tm-primary { width: 100%; }
#tmenu .tm-share + .tm-second { margin-top: 4px; }
#tmenu .tm-share ~ .tm-keys { display: none; }   /* (room for the card; Enter plays it) */
#tmenu .tm-feed { display: flex; gap: 6px; margin: -6px 0 14px; }   /* (the feeder's visitors: sill.js draws them) */
#tmenu .tm-primary { position: relative; }
#tmenu .tm-primary::after { content: ''; position: absolute; inset: -5px; border-radius: 21px; pointer-events: none; opacity: 0;
  box-shadow: 0 0 0 2px rgba(255,206,150,0.8), 0 0 30px 6px rgba(255,112,24,0.5); }
#tmenu .tm-primary.nudge::after { animation: tmNudge 2.4s ease-in-out infinite; }
@keyframes tmNudge { 0%, 100% { opacity: 0; transform: scale(0.985); } 50% { opacity: 1; transform: scale(1.005); } }
#tmenu:has(button:not(.tm-primary):focus) .tm-primary.nudge::after { animation: none; }   /* (keys moved on to another item) */
@media (prefers-reduced-motion: reduce) { #tmenu .tm-primary.nudge::after { animation: none; } }
@media (max-width: 700px) { #tmenu .tm-share { padding: 14px 14px 14px 16px; } #tmenu .tm-share .tm-st { font-size: calc(20px * var(--s)); margin-bottom: 12px; } }
@media (max-height: 520px) and (orientation: landscape) { #tmenu .tm-share { padding: 10px 14px; } #tmenu .tm-share .tm-st { font-size: 17px; margin: 3px 0 8px; } }
#picker { position: fixed; inset: 0; z-index: 44; font-family: var(--ui); color: var(--ink); pointer-events: none; opacity: 0; transition: opacity 0.28s ease; }
#picker.on { opacity: 1; }
#picker .pk-shade { position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, rgba(8,14,28,0.93) 0, rgba(8,14,28,0.8) 400px, rgba(8,14,28,0.25) 560px, rgba(8,14,28,0) 720px), linear-gradient(0deg, rgba(8,14,28,0.5), rgba(8,14,28,0) 32%); }
#picker.still .pk-shade { background: radial-gradient(ellipse at 60% 30%, rgba(25,52,92,0.9), rgba(8,14,28,0.97) 70%); }
#picker button { font-family: var(--ui); color: inherit; }
#picker kbd { font: 700 12.5px var(--ui); padding: 1px 7px; border-radius: 6px; border: 1px solid currentColor; border-bottom-width: 2px; opacity: 0.75; }
.pk-panel { position: absolute; left: 0; top: 0; bottom: 0; width: min(440px, 40vw); display: flex; flex-direction: column; pointer-events: auto;
  padding: calc(22px + var(--sat)) 16px calc(36px + var(--sab)) calc(26px + var(--sal)); }
.pk-head { display: flex; align-items: center; gap: 14px; }
.pk-head h2 { margin: 0; font: 400 calc(32px * var(--s)) var(--font); letter-spacing: 0.01em; white-space: nowrap; }
.pk-back { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px 8px 10px; border-radius: 999px; background: rgba(244,234,216,0.1); border: 1px solid rgba(244,234,216,0.22);
  font: 700 14px var(--ui) !important; letter-spacing: 0.08em; text-transform: uppercase; transition: background 0.15s; }
.pk-back:hover, .pk-back:focus-visible { background: rgba(244,234,216,0.2); outline: none; }
.pk-back svg { width: 18px; height: 18px; transform: scaleX(-1); }
.pk-sub { font-size: calc(14.5px * var(--s)); opacity: 0.75; margin: 8px 0 14px; }
.pk-find { position: relative; }
.pk-find svg { position: absolute; left: 12px; top: 50%; width: 18px; height: 18px; transform: translateY(-50%); opacity: 0.6; pointer-events: none; }
.pk-find input { width: 100%; font: 500 16px var(--ui); color: var(--ink); padding: 11px 14px 11px 40px; border-radius: 12px; background: rgba(244,234,216,0.08); border: 1px solid rgba(244,234,216,0.2);
  outline: none; -webkit-user-select: text; user-select: text; -webkit-appearance: none; appearance: none; }
.pk-find input::placeholder { color: rgba(244,234,216,0.55); }
.pk-find input:focus { border-color: rgba(201,163,92,0.9); background: rgba(244,234,216,0.12); }
.pk-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 0 10px; flex: none; }
.pk-chips::-webkit-scrollbar { display: none; }
.pk-chips button { flex: none; font-size: calc(14px * var(--s)); font-weight: 600; padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(244,234,216,0.22); background: rgba(244,234,216,0.05); color: rgba(244,234,216,0.88); white-space: nowrap; transition: background 0.15s, border-color 0.15s; }
.pk-chips button:hover { border-color: rgba(201,163,92,0.85); }
#picker .pk-chips button.on { background: var(--gold); border-color: var(--gold); color: #0d1a30; font-weight: 800; }
.pk-chips.q button { opacity: 0.55; }   /* searching spans every group */
.pk-chips button svg { width: 15px; height: 15px; vertical-align: -3px; margin-right: 4px; }
.pk-list { flex: 1; min-height: 0; overflow-y: auto; margin: 0 -10px; padding: 4px 10px 12px; touch-action: pan-y; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(244,234,216,0.25) transparent;
  -webkit-mask-image: linear-gradient(transparent, #000 10px, #000 calc(100% - 18px), transparent); mask-image: linear-gradient(transparent, #000 10px, #000 calc(100% - 18px), transparent); }
.pk-gh { font-size: 13px; font-weight: 800; letter-spacing: 0.22em; text-transform: uppercase; color: #ffb27a; margin: 16px 6px 6px; }
.pk-gh:first-child { margin-top: 4px; }
.pk-row { display: grid; grid-template-columns: auto 1fr auto; align-items: center; column-gap: 12px; width: 100%; text-align: left; padding: 9px 12px; border-radius: 12px; border: 1px solid transparent; transition: background 0.12s, border-color 0.12s; }
.pk-row:hover { background: rgba(244,234,216,0.07); }
.pk-row.on { background: linear-gradient(90deg, rgba(201,163,92,0.3), rgba(201,163,92,0.12)); border-color: rgba(201,163,92,0.8); }
.pk-row .ic { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: rgba(244,234,216,0.08); color: rgba(244,234,216,0.85); }
.pk-row .ic svg { width: 19px; height: 19px; }
.pk-row.on .ic { background: var(--gold); color: #0d1a30; }
.pk-row.last .ic { background: var(--orange); color: #fff; }
.pk-row .tx { min-width: 0; }
.pk-row b { font: 400 calc(19px * var(--s)) var(--font); line-height: 1.2; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; text-wrap: balance; }
.pk-row .d { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: calc(13.5px * var(--s)); line-height: 1.3; opacity: 0.72; margin-top: 2px; }
.pk-row .in { font-size: 13px; font-weight: 700; color: #ffd28a; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.pk-row .in svg { width: 16px; height: 16px; }
.pk-row .km { font-size: 13px; opacity: 0.6; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pk-none { padding: 22px 8px; opacity: 0.7; font-size: 15px; }
.pk-keys { flex: none; font-size: 13px; opacity: 0.6; padding: 10px 4px 0; display: flex; flex-wrap: wrap; gap: 4px 14px; }
.pk-card { display: grid; grid-template-columns: minmax(0, 1fr); position: fixed; right: calc(4vw + var(--sar)); bottom: calc(46px + var(--sab)); width: min(450px, 36vw); padding: 22px 24px 22px; border-radius: 18px; pointer-events: auto;
  background: rgba(10,18,34,0.84); border: 1px solid rgba(244,234,216,0.16); box-shadow: 0 18px 50px rgba(0,0,0,0.45); -webkit-backdrop-filter: blur(12px) saturate(1.1); backdrop-filter: blur(12px) saturate(1.1); }
.pk-card.pop { animation: pkPop 0.38s cubic-bezier(.2,.9,.25,1); }
@keyframes pkPop { from { opacity: 0.4; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.pk-kick { font-size: 13px; font-weight: 800; letter-spacing: 0.22em; text-transform: uppercase; color: #ffb27a; }
.pk-name { margin: 6px 0 0; font: 400 clamp(30px, 2.9vw, 42px) var(--font); line-height: 1.05; letter-spacing: 0.005em; }
.pk-full { font-size: 13.5px; font-weight: 600; opacity: 0.68; margin-top: 4px; }
.pk-desc { font-size: calc(16px * var(--s)); line-height: 1.4; opacity: 0.92; margin: 8px 0 0; }
.pk-arrive { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 13.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.pk-arrive > span { opacity: 0.7; }
.pk-seg { display: inline-flex; padding: 3px; border-radius: 999px; background: rgba(244,234,216,0.08); border: 1px solid rgba(244,234,216,0.16); }
.pk-seg button { font-size: 14px; font-weight: 700; letter-spacing: 0.02em; text-transform: none; padding: 6px 14px; border-radius: 999px; opacity: 0.75; }
#picker .pk-seg button.on { background: rgba(244,234,216,0.92); color: #0d1a30; opacity: 1; }
.pk-arrive.off { opacity: 0.4; pointer-events: none; }
.pk-acts { display: flex; gap: 10px; margin-top: 16px; }
.pk-go, .pk-in { flex: 1 1 0; min-width: 0; min-height: 54px; display: inline-flex; align-items: center; justify-content: center; gap: 9px; border-radius: 14px; font-size: calc(16px * var(--s)) !important; font-weight: 800 !important; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; padding: 0 16px; transition: transform 0.14s, filter 0.14s, background 0.14s; }
.pk-go { color: #fff !important; background: linear-gradient(100deg, #ff6a12, #e2560b); box-shadow: 0 10px 26px rgba(255,95,5,0.32), inset 0 1px 0 rgba(255,255,255,0.28); }
.pk-go:hover, .pk-go:focus-visible { filter: brightness(1.08); transform: translateY(-1px); outline: none; }
.pk-go svg { width: 20px; height: 20px; }
.pk-in { background: rgba(244,234,216,0.1); border: 1px solid rgba(201,163,92,0.85); color: #ffe2b0 !important; }
.pk-in:hover, .pk-in:focus-visible { background: rgba(201,163,92,0.24); outline: none; }
.pk-in svg { width: 19px; height: 19px; }
.pk-in[disabled] { opacity: 0.45; }
.pk-go kbd, .pk-in kbd { font-size: 11.5px; }
.pk-map { position: fixed; top: calc(22px + var(--sat)); right: calc(4vw + var(--sar)); width: 220px; height: 220px; border-radius: 20px; overflow: hidden; pointer-events: auto; cursor: pointer;
  border: 2px solid rgba(244,234,216,0.55); outline: 1px solid rgba(201,163,92,0.5); outline-offset: 3px; box-shadow: 0 12px 34px rgba(0,0,0,0.45); background: #c9c2a8; }
.pk-map canvas { width: 100%; height: 100%; display: block; }
#pk-fade { position: fixed; inset: 0; z-index: 47; background: #07080a; opacity: 0; pointer-events: none; transition: opacity 0.45s ease; display: flex; align-items: center; justify-content: center;
  font: 600 16px var(--ui); letter-spacing: 0.04em; color: #e8e0d0; }
#pk-fade.on { opacity: 1; transition: none; }
body.picking #hud, body.picking #touch { visibility: hidden; }
@media (max-height: 700px) and (min-width: 701px) { .pk-map { display: none; } .pk-sub { display: none; } }
/* phones (portrait): a bottom sheet; the card sits at its foot, in thumb reach, above the credit lines */
@media (max-width: 700px) {
  #picker .pk-shade { background: linear-gradient(180deg, rgba(8,14,28,0.55) 0, rgba(8,14,28,0) 16%); }
  .pk-panel { top: auto; left: 0; right: 0; bottom: 0; width: auto; height: 68%; padding: 8px 14px 0; border-radius: 22px 22px 0 0;
    background: rgba(10,18,34,0.96); border-top: 1px solid rgba(244,234,216,0.18); box-shadow: 0 -14px 40px rgba(0,0,0,0.45); }
  .pk-panel::before { content: ''; display: block; width: 40px; height: 5px; border-radius: 3px; background: rgba(244,234,216,0.3); margin: 0 auto 8px; flex: none; }
  .pk-head h2 { font-size: 24px; }
  .pk-back { position: fixed; left: calc(12px + var(--sal)); top: calc(12px + var(--sat)); background: rgba(10,18,34,0.78); padding: 10px 16px 10px 12px; }
  .pk-back kbd, .pk-sub, .pk-keys { display: none; }
  .pk-head { justify-content: space-between; }
  .pk-head .pk-count { font-size: 13.5px; opacity: 0.7; }
  .pk-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; touch-action: pan-x; padding: 10px 14px 8px; margin: 0 -14px; }
  .pk-chips::-webkit-scrollbar { display: none; }
  .pk-list { margin: 0 -14px; padding: 2px 8px 10px; }
  .pk-row { padding: 8px 10px; min-height: 54px; }
  .pk-row b { font-size: calc(17.5px * var(--s)); }
  .pk-gh { margin: 12px 8px 4px; }
  .pk-card { position: static; flex: none; width: auto; margin: 0 -14px; padding: 12px 16px calc(44px + var(--sab)); border-radius: 0; border-width: 1px 0 0; border-color: rgba(244,234,216,0.14);
    background: rgba(13,24,44,1); box-shadow: 0 -8px 20px rgba(0,0,0,0.3); -webkit-backdrop-filter: none; backdrop-filter: none; }
  .pk-card { grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; }
  .pk-card > * { grid-column: 1 / -1; }
  .pk-card > .pk-kick { grid-column: 1; grid-row: 1; align-self: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pk-card > .pk-arrive { grid-column: 2; grid-row: 1; margin: 0; }
  .pk-arrive > span:first-child { display: none; }
  .pk-seg button { padding: 5px 11px; }
  .pk-name { font-size: 26px; margin-top: 3px; }
  .pk-full { display: none; }
  .pk-desc { font-size: 14.5px; margin-top: 4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pk-acts { margin-top: 10px; }
  .pk-go, .pk-in { min-height: 52px; font-size: 15px !important; letter-spacing: 0.08em; padding: 0 10px; gap: 8px; }
  .pk-go kbd, .pk-in kbd { display: none; }
  .pk-map { top: calc(12px + var(--sat)); right: calc(12px + var(--sar)); width: 104px; height: 104px; border-radius: 16px; outline-offset: 2px; }
}
@media (min-width: 701px) { .pk-head .pk-count { display: none; } }
/* phones on their side: list left, card right, no map */
@media (max-height: 520px) and (orientation: landscape) {
  .pk-panel { width: min(330px, 44vw); padding: calc(10px + var(--sat)) 10px calc(30px + var(--sab)) calc(14px + var(--sal)); }
  .pk-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; touch-action: pan-x; padding: 8px 0 6px; }
  .pk-chips::-webkit-scrollbar { display: none; }
  .pk-head h2 { font-size: 22px; } .pk-sub, .pk-keys, .pk-map, .pk-back kbd { display: none; }
  .pk-card { width: min(380px, 48vw); padding: 12px 16px; bottom: calc(26px + var(--sab)); right: calc(12px + var(--sar)); }
  .pk-name { font-size: 24px; } .pk-full { display: none; } .pk-desc { font-size: 14px; } .pk-arrive { margin-top: 8px; } .pk-acts { margin-top: 10px; }
  .pk-go, .pk-in { min-height: 46px; } .pk-go kbd, .pk-in kbd { display: none; }
}
`;

export class Title {
  constructor(game) {
    this.g = game; this.isOpen = false; this.t = 0; this.views = new Map();
    // (a view is worked out around the buildings standing then: again once landmarks there are built)
    if (game.landmarks && game.landmarks.onBuilt) game.landmarks.onBuilt(() => this.views.clear());
    this.arrive = localStorage.getItem('uiuc.arrive') || 'foot';
    if (!ARRIVE.some(a => a[0] === this.arrive)) this.arrive = 'foot';
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.fade = document.createElement('div'); this.fade.id = 'pk-fade'; document.body.appendChild(this.fade);
    // only places the map knows (a renamed OSM place drops out instead of starting you at the Alma Mater)
    const known = new Set(game.hud.places.map(p => p.name));
    this.places = PLACES.filter(p => known.has(p.n));
    this.camP = new THREE.Vector3(); this.camT = new THREE.Vector3(); this.tmp = new THREE.Vector3();
    addEventListener('keydown', (e) => this.onKey(e), true);
    addEventListener('resize', () => { if (this.isOpen) this.layout(); });
    // hero doors register once their modules load
    if (game.interiors && game.interiors.ready) game.interiors.ready.then(() => { if (this.isOpen) this.renderCard(false); });
  }

  // ================================================================== title menu
  show() {
    const c = document.getElementById('curtain'); if (!c) return;
    let m = document.getElementById('tmenu');
    if (!m) { m = document.createElement('div'); m.id = 'tmenu'; c.insertBefore(m, document.getElementById('menu')); }
    const last = this.g.spawns.last(), n = this.places.length, nIn = this.places.filter(p => p.inside).length;
    const where = last ? `${last.inside ? 'Inside' : 'Near'} ${esc(shortName(last.name) || 'your last spot')}` : '';
    const when = last && last.t ? ` · ${ago(last.t)}` : '';
    const keys = keysHere(), go = `<span class="tm-go">${keys ? '<kbd>Enter</kbd>' : ''}${ARROW}</span>`;
    // opened from a shared link: its card comes first, and its Play is the one obvious action
    const sh0 = this.g.share && this.g.share.titleInfo();
    let fd = null; if (!sh0) { try { fd = this.g.sill && this.g.sill.titleInfo(); } catch { fd = null; } }   // gifts at your feeder (sill.js)
    const sh = sh0 || fd;
    const card = sh ? `<div class="tm-share"><div class="tm-sk">${esc(sh.kick)}</div><div class="tm-st">${esc(sh.text)}</div>${sh.faces ? `<div class="tm-feed">${sh.faces}</div>` : ''}
      <button class="tm-primary" data-a="${sh0 ? 'share' : 'sill'}"><span class="tm-k">${esc(sh.play)}</span>${go}<span class="tm-s">${esc(sh.sub)}</span></button></div>` : '';
    m.innerHTML = card + (last
      ? `<button class="tm-primary" data-a="continue"><span class="tm-k">Continue</span>${go}<span class="tm-s">${where}${when}</span></button>
         <button class="tm-second" data-a="where"><span class="tm-k">Start somewhere else</span><span class="tm-s">${n} places · or walk into ${nIn} buildings</span></button>`
      : `<button class="tm-primary" data-a="play"><span class="tm-k">Play</span>${go}<span class="tm-s">Start at the Alma Mater, by the Illini Union</span></button>
         <button class="tm-second" data-a="where"><span class="tm-k">Choose where to start</span><span class="tm-s">Your dorm, Grainger, the Main Library… ${n} places</span></button>`)
      + `<div class="tm-row"><button class="tm-small" data-a="custom">Dress for class</button><button class="tm-small" data-a="settings">Settings</button></div>
         ${keys ? '<div class="tm-keys"><kbd>Enter</kbd> or <kbd>Space</kbd> play · <kbd>↑</kbd><kbd>↓</kbd> choose</div>' : ''}`;
    if (sh) { const p = m.querySelector('.tm-share ~ .tm-primary'); if (p) { p.className = 'tm-second'; p.querySelector('.tm-go')?.remove(); } }
    m.querySelectorAll('button').forEach(b => b.onclick = () => this.menuAction(b.dataset.a));
    if (keys) m.querySelector('.tm-primary').focus({ preventScroll: true });
    clearTimeout(this.nudgeT);
    this.nudgeT = setTimeout(() => { const p = document.querySelector('#tmenu .tm-primary'); if (p && this.g.state === 'title') p.classList.add('nudge'); }, NUDGE_S * 1000);
  }
  menuAction(a) {
    const g = this.g, hud = g.hud;
    // back from Dress for class or Settings, Enter or Space plays: the button that opened them lets go of focus (the
    // title's keys then take the primary action)
    if (a === 'custom' || a === 'settings') { const f = document.activeElement; if (f && f.blur) f.blur(); }
    if (a === 'play') hud.startPlay();
    else if (a === 'continue') this.resume(g.spawns.last());
    else if (a === 'where') this.openPicker({});
    else if (a === 'custom') hud.openCustomize();
    else if (a === 'settings') hud.menu.open('settings');
    else if (a === 'share') g.share.play();
    else if (a === 'sill') g.sill.play();
  }
  // the saved spot; back through the door if you were inside
  resume(L) {
    if (!L) { this.g.hud.startPlay(); return; }
    const s = { x: L.x, z: L.z, yaw: L.yaw, name: L.name };
    if (L.inside) this.startInside(s, L.inside, L.door || 0, L.name);
    else this.g.hud.startPlay(s);
  }
  titleBusy() { const h = this.g.hud; return this.g.state !== 'title' || h.modalOpen || (h._menu && h._menu.isOpen) || !document.getElementById('tmenu') || document.getElementById('curtain').classList.contains('gone'); }

  // ================================================================== picker
  // opts: { onPick(spawn) (legacy callers), back() (where Esc returns to; default: the title, or back to play) }
  openPicker(opts = {}) {
    const g = this.g;
    if (this.isOpen) return;
    this.mode = g.state === 'title' || g.state === 'custom' ? 'start' : 'travel';
    this.onPick = opts.onPick || null; this.backFn = opts.back || null;
    this.last = this.mode === 'start' ? g.spawns.last() : null;   // in game, where you left off is where you are
    this.shared = this.mode === 'start' && g.share ? g.share.spot() : null;   // a spot from a shared link (share.js)
    try { this.feeder = g.sill ? g.sill.spot() : null; } catch { this.feeder = null; }   // your squirrel feeder (sill.js)
    this.live = !(g.interiors && g.interiors.inside);   // indoors the campus scene isn't drawn: a plain backdrop instead
    this.prevState = g.state;
    this.saved = { p: g.camera.position.clone(), q: g.camera.quaternion.clone(), fov: g.camera.fov };
    if (document.pointerLockElement) document.exitPointerLock();
    if (this.mode === 'travel') { if (this.live) g.state = 'pick'; else if (g.state === 'play') g.state = 'paused'; g.input.showTouch(false); }
    g.hud.modalOpen = true; this.isOpen = true; this.t = 0;
    document.body.classList.add('picking');
    // where the camera starts from: wherever it is now, looking ahead
    g.camera.getWorldDirection(this.tmp);
    this.camP.copy(g.camera.position); this.camT.copy(g.camera.position).addScaledVector(this.tmp, 120);
    this.fly = null; this.view = null;
    this.group = 'all'; this.query = '';
    this.build();
    // first selection: where you left off, else the Alma Mater (title) / the nearest place (travel)
    const first = this.shared ? this.entries.find(e => e.kind === 'shared') : this.last ? this.entries.find(e => e.kind === 'last') : this.mode === 'travel' ? this.nearestEntry() : this.entries.find(e => e.p && e.p.n === 'Alma Mater');
    this.select(first || this.entries.find(e => e.p), { scroll: true, center: true });
    requestAnimationFrame(() => this.el && this.el.classList.add('on'));
    if (!isTouch) setTimeout(() => this.el && this.el.querySelector('.pk-go').focus({ preventScroll: true }), 30);
  }
  build() {
    const g = this.g, start = this.mode === 'start';
    const el = this.el = document.createElement('div'); el.id = 'picker'; el.className = this.live ? 'live' : 'still';
    const chips = [['all', 'All'], ...GROUPS, ['in', `${DOOR}Walk in`]];
    el.innerHTML = `<div class="pk-shade"></div>
      <aside class="pk-panel">
        <div class="pk-head"><button class="pk-back" aria-label="Back">${ARROW}<span>Back</span><kbd>Esc</kbd></button><h2>${start ? 'Where to start' : 'Travel'}</h2><span class="pk-count"></span></div>
        <div class="pk-sub">${start ? 'Pick a place on campus. The camera takes you there.' : 'Pick a place. The camera shows you where you\'re going.'}</div>
        <label class="pk-find">${SEARCH}<input type="search" placeholder="Search places, buildings, dorms" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Search places"></label>
        <div class="pk-chips" role="tablist">${chips.map(([k, l]) => `<button data-g="${k}" role="tab">${l}</button>`).join('')}</div>
        <div class="pk-list" role="listbox"></div>
        <div class="pk-keys"><span><kbd>↑</kbd><kbd>↓</kbd> choose</span><span><kbd>←</kbd><kbd>→</kbd> group</span><span><kbd>⇧</kbd><kbd>Enter</kbd> inside</span><span>type to search</span></div>
        <section class="pk-card" aria-live="polite"></section>
      </aside>
      ${this.live ? '<div class="pk-map" title="Campus map: tap a pin"><canvas></canvas></div>' : ''}`;
    document.body.appendChild(el);
    this.$ = (s) => el.querySelector(s);
    this.$('.pk-back').onclick = () => this.back();
    const inp = this.input = this.$('.pk-find input');
    inp.addEventListener('input', () => { this.query = inp.value.trim(); this.$('.pk-chips').classList.toggle('q', !!this.query); this.renderList(true); });
    el.querySelectorAll('.pk-chips button').forEach(b => b.onclick = () => { if (this.query) { inp.value = ''; this.query = ''; this.$('.pk-chips').classList.remove('q'); } this.setGroup(b.dataset.g); });
    const mapEl = this.$('.pk-map');
    if (mapEl) { this.mapCv = mapEl.querySelector('canvas'); mapEl.addEventListener('pointerdown', (e) => this.mapClick(e)); }
    this.setGroup('all', true);
    this.layout();
  }
  // ------------------------------------------------------------------ list
  setGroup(k, quiet) {
    this.group = k;
    this.el.querySelectorAll('.pk-chips button').forEach(b => { const on = b.dataset.g === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on && !quiet) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    this.renderList(!quiet);
  }
  filtered() {
    const q = this.query.toLowerCase(), P = this.places;
    if (q) {
      const words = q.split(/\s+/).filter(Boolean);
      const score = (p) => {
        const name = p.n.toLowerCase(), s = p.s.toLowerCase(), hay = `${name} ${s} ${p.d.toLowerCase()} ${p.k} ${p.g.map(x => GL[x].toLowerCase()).join(' ')}${p.inside ? ' inside walk in' : ''}`;
        if (!words.every(w => hay.includes(w))) return -1;
        return (s.startsWith(q) || name.startsWith(q) ? 0 : name.split(/[\s-]+/).some(w => w.startsWith(words[0])) || s.split(/\s+/).some(w => w.startsWith(words[0])) ? 1 : 2);
      };
      return P.map(p => [p, score(p)]).filter(a => a[1] >= 0).sort((a, b) => a[1] - b[1]).map(a => ({ kind: 'place', p: a[0] }));
    }
    if (this.group === 'in') return P.filter(p => p.inside).map(p => ({ kind: 'place', p }));
    if (this.group !== 'all') return P.filter(p => p.g.includes(this.group)).map(p => ({ kind: 'place', p }));
    return P.map(p => ({ kind: 'place', p, head: null }));
  }
  renderList(keepSel) {
    const list = this.$('.pk-list'), q = this.query;
    let E = this.filtered();
    const extra = [];
    if (!q && this.group === 'all') {
      if (this.shared) extra.push({ kind: 'shared' });
      if (this.last) extra.push({ kind: 'last' });
      if (this.feeder) extra.push({ kind: 'feeder' });
      extra.push({ kind: 'rand' });
    }
    if (!q && this.group === 'all') {   // group headers, each place once (under its first group)
      const by = GROUPS.map(([k, l]) => [l, E.filter(e => e.p.g[0] === k)]);
      E = []; for (const [l, a] of by) if (a.length) { a[0].head = l; E.push(...a); }
    }
    this.entries = [...extra, ...E];
    const tv = this.mode === 'travel', P = this.g.player.pos;
    const km = (x, z) => { const d = Math.hypot(x - P.x, z - P.z); return d > 950 ? `${(d / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(d / 10) * 10)} m`; };
    const L = this.last, SH = this.shared;
    list.innerHTML = this.entries.length ? this.entries.map((e, i) => {
      if (e.kind === 'shared') return `<div class="pk-gh">From a friend</div><button class="pk-row last" data-i="${i}" role="option"><span class="ic">${PIN}</span><span class="tx"><b>Shared spot</b><span class="d">${SH.name ? 'Near ' + esc(SH.name) + ' · ' : ''}from a link</span></span></button>`;
      if (e.kind === 'last') return `<div class="pk-gh">Pick up</div><button class="pk-row last" data-i="${i}" role="option"><span class="ic">${PIN}</span><span class="tx"><b>Where you left off</b><span class="d">${L.inside ? 'Inside' : 'Near'} ${esc(shortName(L.name) || 'your last spot')}${L.t ? ' · ' + ago(L.t) : ''}</span></span></button>`;
      if (e.kind === 'feeder') { const I = this.g.sill.pickInfo() || {}; return `${this.last ? '' : '<div class="pk-gh">Your spots</div>'}<button class="pk-row last" data-i="${i}" role="option"><span class="ic">${FEEDER_ICON}</span><span class="tx"><b>Your feeder</b><span class="d">${esc(I.name || '')} · ${esc(I.line || '')}</span></span>${tv ? `<span class="km">${km(this.feeder.x, this.feeder.z)}</span>` : ''}</button>`; }
      if (e.kind === 'rand') return `${this.last || this.feeder ? '' : '<div class="pk-gh">Feeling lucky</div>'}<button class="pk-row" data-i="${i}" role="option"><span class="ic">${DICE}</span><span class="tx"><b>Surprise me</b><span class="d">Somewhere on campus, chosen for you</span></span></button>`;
      const p = e.p;
      return `${e.head ? `<div class="pk-gh">${e.head}</div>` : ''}<button class="pk-row" data-i="${i}" role="option"><span class="ic">${p.inside ? DOOR : PIN}</span><span class="tx"><b>${esc(p.s)}</b><span class="d">${esc(p.d)}</span></span>${p.inside ? '<span class="in">Walk in</span>' : tv ? `<span class="km">${km(this.placeXZ(p)[0], this.placeXZ(p)[1])}</span>` : ''}</button>`;
    }).join('') : `<div class="pk-none">No place matches “${esc(q)}”. Try a building, a street or “dorm”.</div>`;
    list.querySelectorAll('.pk-row').forEach(b => b.onclick = () => {
      const e = this.entries[+b.dataset.i];
      if (e === this.selEntry && e.kind !== 'rand' && isTouch) return;   // a second tap on a phone does nothing surprising
      if (e === this.selEntry && e.kind !== 'rand') { this.start(false); return; }   // double-click starts (desktop)
      this.select(e, { scroll: false });
    });
    const c = this.$('.pk-count'); if (c) c.textContent = `${E.length} place${E.length === 1 ? '' : 's'}`;
    if (keepSel) {
      // keep the selection if it's still listed, else take the first result
      const se = this.selEntry, cur = se && this.entries.find(e => e.kind === se.kind && (e.kind !== 'place' || e.p === se.p));   // (one 'last', one 'shared')
      const pick = cur || this.entries.find(e => e.kind === 'place') || this.entries[0];
      if (pick) this.select(pick, { scroll: true, keepRand: !!cur }); else this.drawMap();
    }
  }
  placeXZ(p) { const P = this.g.hud.places.find(q => q.name === p.n); return P ? [P.x, P.z] : [0, 0]; }
  nearestEntry() {
    const P = this.g.player.pos; let best = null, bd = 1e9;
    for (const e of this.entries) if (e.kind === 'place') { const [x, z] = this.placeXZ(e.p), d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  // ------------------------------------------------------------------ selection
  select(e, o = {}) {
    if (!e) return;
    const prev = this.sel;
    if (e.kind === 'rand') {
      const keep = o.keepRand && prev && prev.rand;
      if (!keep) { const pool = this.places.filter(p => p.n !== 'Alma Mater' && (!prev || prev.p !== p)); this.sel = { kind: 'place', p: pool[Math.floor(Math.random() * pool.length)], rand: true }; }
    } else this.sel = e.kind === 'last' || e.kind === 'shared' || e.kind === 'feeder' ? { kind: e.kind } : { kind: 'place', p: e.p };
    this.selEntry = e;
    let row = null;
    this.el.querySelectorAll('.pk-row').forEach(b => { const on = this.entries[+b.dataset.i] === e; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) row = b; });
    this.renderCard(true);   // first: the card's height sets how much list there is
    if (row && o.scroll !== false) row.scrollIntoView({ block: o.center ? 'center' : 'nearest' });
    this.drawMap();
    if (this.live) this.flyTo(this.viewFor(this.sel));
    // the landmarks still to build there come next (streaming.js), so a pick is ready, or nearly, when you go
    const v = this.views.get(this.sel.kind === 'place' ? this.sel.p.n : this.sel.kind);
    if (this.g.streaming && v) this.g.streaming.wantAt = { x: v.x, z: v.z };
  }
  move(d) {
    const E = this.entries; if (!E.length) return;
    let i = E.indexOf(this.selEntry); i = i < 0 ? 0 : Math.max(0, Math.min(E.length - 1, i + d));
    this.select(E[i], { scroll: true });
  }
  heroDoor(key, i = 0) { const I = this.g.interiors; return I && I.doors.find(d => d.kind === 'hero' && d.key === key && d.door === i); }
  renderCard(pop) {
    const card = this.$('.pk-card'), s = this.sel; if (!card || !s) return;
    const start = this.mode === 'start', L = this.last, tv = this.mode === 'travel';
    let kick, name, full = '', desc, inside = null, door = null;
    if (s.kind === 'shared') {
      const S = this.shared;
      kick = 'From a friend'; name = 'Shared spot'; desc = `${S.name ? 'Near ' + esc(S.name) + '. ' : ''}Start right where your friend was.`;
    } else if (s.kind === 'feeder') {
      const I = this.g.sill.pickInfo() || {};
      kick = 'Your feeder'; name = esc(I.name || 'Your feeder'); desc = esc(I.desc || '');
      if (tv) { const P = this.g.player.pos, dd = Math.hypot(this.feeder.x - P.x, this.feeder.z - P.z); kick += ` · ${dd > 950 ? (dd / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(dd / 10) * 10) + ' m'} away`; }
    } else if (s.kind === 'last') {
      kick = 'Pick up where you left off'; name = L.name ? esc(shortName(L.name)) : 'Your last spot';
      desc = `${L.inside ? 'You were inside' : 'You were here'}${L.t ? ' ' + ago(L.t) : ''}. Carry on from the same spot.`;
    } else {
      const p = s.p;
      kick = (s.rand ? 'Surprise · ' : '') + GL[p.g[0]];
      if (tv) { const [x, z] = this.placeXZ(p), P = this.g.player.pos, dd = Math.hypot(x - P.x, z - P.z); kick += ` · ${dd > 950 ? (dd / 1000).toFixed(1) + ' km' : Math.round(dd / 10) * 10 + ' m'} away`; }
      name = esc(p.s); full = p.s !== p.n ? esc(p.n) : ''; desc = esc(p.d);
      if (p.inside) { inside = p.inside; door = this.heroDoor(p.inside); }
    }
    const goLabel = s.kind === 'last' ? (L.inside ? 'Continue inside' : 'Continue') : start ? 'Start here' : 'Go here';
    const showArrive = !(s.kind === 'last' && L.inside);   // (a shared spot can be reached on foot, bike or board)
    const two = !!(inside || s.rand);
    card.innerHTML = `<div class="pk-kick">${kick}</div>
      <h3 class="pk-name">${name}</h3>${full ? `<div class="pk-full">${full}</div>` : ''}<p class="pk-desc">${desc}</p>
      ${showArrive ? `<div class="pk-arrive"><span>Arrive</span><span class="pk-seg">${ARRIVE.map(([k, l]) => `<button data-m="${k}" class="${this.arrive === k ? 'on' : ''}">${l}</button>`).join('')}</span></div>` : ''}
      <div class="pk-acts"><button class="pk-go">${goLabel}${isTouch || two ? '' : ' <kbd>Enter</kbd>'}${ARROW}</button>
      ${inside ? `<button class="pk-in"${door ? '' : ' disabled'}>${DOOR}${start ? 'Start inside' : 'Go inside'}</button>` : s.rand ? `<button class="pk-in pk-again">${DICE}Roll again</button>` : ''}</div>`;
    card.querySelector('.pk-go').onclick = () => this.start(false);
    const bi = card.querySelector('.pk-in'); if (bi) bi.onclick = () => bi.classList.contains('pk-again') ? this.select(this.selEntry) : this.start(true);
    card.querySelectorAll('.pk-seg button').forEach(b => b.onclick = () => { this.arrive = b.dataset.m; try { localStorage.setItem('uiuc.arrive', this.arrive); } catch {} card.querySelectorAll('.pk-seg button').forEach(x => x.classList.toggle('on', x === b)); });
    if (pop) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
    this.layout();
  }
  // ------------------------------------------------------------------ start / back
  start(inside) {
    const s = this.sel, g = this.g; if (!s || g.interiors && g.interiors.busy) return;
    if (s.kind === 'shared') { const S = this.shared, a = this.arrive; this.close(true); this.dispatch({ ...S }, null, a); g.share.arrived(S); return; }
    if (s.kind === 'feeder') { const S = this.feeder, a = this.arrive; this.close(true); this.dispatch({ x: S.x, z: S.z, yaw: S.yaw, name: S.name }, null, a); try { g.sill.arrived(); } catch { /* no feeder */ } return; }
    if (s.kind === 'last') { const L = this.last; this.close(true); this.dispatch({ x: L.x, z: L.z, yaw: L.yaw, name: L.name }, L.inside ? { key: L.inside, i: L.door || 0, name: shortName(L.name) } : null, L.inside ? null : this.arrive); return; }
    const p = s.p;
    if (inside && p.inside) { const d = this.heroDoor(p.inside); if (!d) return; this.close(true); this.dispatch(this.doorSpawn(d, p.n), { key: p.inside, i: 0, name: p.s }, null); return; }
    const hd = p.inside && this.heroDoor(p.inside), sp = hd ? g.spawns.atDoor(hd, p.n) : g.spawns.find(p.n);   // hero buildings: at the main entrance, facing it
    this.close(true); this.dispatch({ ...sp, name: p.n }, null, this.arrive);
  }
  doorSpawn(d, name) { return { x: d.x + d.nx * 1.6, z: d.z + d.nz * 1.6, yaw: Math.atan2(-d.nx, d.nz), name }; }
  dispatch(spawn, inside, arrive) {
    const g = this.g;
    if (this.onPick && !inside) { const f = this.onPick; this.onPick = null; f(spawn); return; }
    if (this.mode === 'start') {
      if (inside) { this.startInside(spawn, inside.key, inside.i, inside.name); return; }
      g.hud.startPlay(spawn); this.applyArrive(arrive);
      return;
    }
    // in game
    g.state = 'play'; g.input.showTouch(true);
    if (g.interiors && g.interiors.inside) g.interiors.exit({ instant: true, keepPos: true });
    if (inside) {
      this.cover(`Walking into ${inside.name}…`);
      g.sim.tp(spawn.x, spawn.z, spawn.yaw); g.player.setBike(false); if (g.player.boarding) g.player.dismount(true); g.player.speed = 0;
      g.hud.curPlace = null; g.hud.placeTimer = 0;
      this.enterDoor(inside.key, inside.i);
    } else g.spawns.travel(spawn, () => this.applyArrive(arrive));
    this.lock();
  }
  // from the title, straight into a building: start just outside its door, then walk in under a dark cover
  startInside(spawn, key, i, name) {
    this.cover(`Walking into ${name}…`);
    this.g.hud.startPlay(spawn);
    this.enterDoor(key, i);
  }
  async enterDoor(key, i) {
    const I = this.g.interiors;
    try {
      if (I.ready) await I.ready;
      const d = /^(shop|home|hall):/.test(key) ? I.doors.find(x => x.key === key) : (this.heroDoor(key, i) || this.heroDoor(key, 0));
      if (d) await I.enter(d);
    } catch (e) { console.error(e); }
    this.uncover();
  }
  applyArrive(m) {
    const P = this.g.player; if (!m) return;
    if (m === 'bike') P.setBike(true);
    else if (m === 'board') P.setBoard(true);
    else { if (P.boarding) P.dismount(true); if (P.riding) P.setBike(false); }
  }
  lock() { if (!isTouch && !document.pointerLockElement) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); } }
  cover(msg) { this.fade.textContent = msg || ''; this.fade.classList.add('on'); }
  uncover() { setTimeout(() => { this.fade.classList.remove('on'); this.fade.textContent = ''; }, 120); }
  back() {
    const fn = this.backFn, g = this.g;
    if (this.mode === 'start' && !fn) {   // a short dip so the flyover cut isn't a jolt
      this.cover(''); setTimeout(() => this.uncover(), 160);
    }
    this.close(false);
    if (fn) fn();
    else if (this.mode === 'start') { const b = document.querySelector('#tmenu [data-a="where"]'); if (b && !isTouch) b.focus({ preventScroll: true }); }
  }
  close(started) {
    if (!this.isOpen) return;
    const g = this.g, c = g.camera, el = this.el;
    this.isOpen = false; this.fly = null; g.hud.modalOpen = false;
    if (g.streaming) g.streaming.wantAt = null;
    document.body.classList.remove('picking');
    if (c.view && c.view.enabled) { c.clearViewOffset(); }
    c.updateProjectionMatrix();
    el.classList.remove('on'); setTimeout(() => el.remove(), 300); this.el = null;
    if (this.mode === 'travel') {
      if (g.state === 'pick' || (g.state === 'paused' && this.prevState === 'play')) g.state = 'play';
      g.input.showTouch(true);
      if (!started) {   // back to where you were: the camera too (the menu you return to shows it)
        c.position.copy(this.saved.p); c.quaternion.copy(this.saved.q); c.fov = this.saved.fov; c.updateProjectionMatrix();
        g.trees.update(g.player.pos, true);
      }
    }
  }
  // ------------------------------------------------------------------ keys
  onKey(e) {
    if (!this.isOpen) {
      // title menu: arrows move, Enter takes the focused item (or the primary one)
      if (this.titleBusy()) return;
      const items = [...document.querySelectorAll('#tmenu button')]; if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      if (/^Arrow(Down|Up|Left|Right)$/.test(e.code)) {
        e.preventDefault(); e.stopImmediatePropagation();
        const d = e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1;
        items[i < 0 ? 0 : (i + d + items.length) % items.length].focus();
      } else if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && i < 0) { e.preventDefault(); e.stopImmediatePropagation(); items[0].click(); }
      return;
    }
    if (this.g.hud._menu && this.g.hud._menu.isOpen) return;
    const typing = e.target === this.input, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.code === 'Escape') { stop(); if (this.input.value) { this.input.value = ''; this.query = ''; this.$('.pk-chips').classList.remove('q'); this.renderList(true); } else this.back(); }
    else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { stop(); this.move(e.code === 'ArrowDown' ? 1 : -1); }
    else if (e.code === 'PageDown' || e.code === 'PageUp') { stop(); this.move(e.code === 'PageDown' ? 6 : -6); }
    else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !(typing && this.input.value)) {
      stop(); const K = ['all', ...GROUPS.map(g => g[0]), 'in'], i = K.indexOf(this.group);
      if (this.query) { this.input.value = ''; this.query = ''; this.$('.pk-chips').classList.remove('q'); }
      this.setGroup(K[(i + (e.code === 'ArrowRight' ? 1 : K.length - 1)) % K.length]);
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (!typing && document.activeElement && document.activeElement.closest && document.activeElement.closest('#picker button') && !document.activeElement.classList.contains('pk-go')) return;   // a focused chip / button takes its own Enter
      stop(); this.start(e.shiftKey);
    } else if (!typing && e.key && e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      this.input.focus({ preventScroll: true });   // type to search: the key lands in the box
    } else if (e.code === 'Tab' || e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyM' || e.code === 'KeyJ') e.stopImmediatePropagation();
  }

  // ================================================================== camera
  layout() {
    const W = innerWidth, H = innerHeight, phone = W <= 700, side = !phone && H > 0;
    if (!this.el) return;
    const panel = this.$('.pk-panel').getBoundingClientRect(), card = this.$('.pk-card').getBoundingClientRect();
    if (phone) this.focus = { x: W / 2, y: Math.max(80, panel.top / 2 + 14), k: 1.25 };
    else if (side) this.focus = { x: (panel.right + W) / 2, y: Math.min(H * 0.5, (card.top) * 0.55 + 10), k: 1 };
  }
  // a pleasing three-quarter view of a place, from the side you'd arrive on, clear of buildings in between
  viewFor(s) {
    const g = this.g, key = s.kind === 'last' || s.kind === 'shared' || s.kind === 'feeder' ? s.kind : s.p.n;
    if (this.views.has(key)) return this.views.get(key);
    let v;
    if (s.kind === 'shared') {   // from behind where your friend stood, looking the way they were
      const S = this.shared;
      v = this.clearView(S.x, S.z, 1.5, 30, 24, Math.atan2(-Math.sin(S.yaw), Math.cos(S.yaw)));
    } else if (s.kind === 'feeder') {   // over your shoulder, the feeder in front
      const S = this.feeder;
      v = this.clearView(S.fx, S.fz, 1.1, 11, 5.5, Math.atan2(S.x - S.fx, S.z - S.fz));
    } else if (s.kind === 'last') {
      const L = this.last, fx = Math.sin(L.yaw), fz = -Math.cos(L.yaw);
      v = this.clearView(L.x, L.z, 1.5, 30, 24, Math.atan2(-fx, -fz));
    } else {
      const P = g.hud.places.find(q => q.name === s.p.n), cx = P.x, cz = P.z;
      const fo = (g.landmarks.flyover || []).find(f => Math.hypot(f.x - cx, f.z - cz) < 90);
      if (fo) v = { x: fo.x, z: fo.z, y: fo.y ?? 8, r: fo.r, h: fo.h, a: (fo.a0 ?? 0) + 0.45 };
      else {
        // size: the place's own area, or the building it stands in
        let size = 0, top = 12;
        if (P.poly) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } size = Math.hypot(x1 - x0, z1 - z0) / 2; top = 6; }
        else if (P.r > 30) { size = P.r * 0.8; top = 10; }
        else g.collision.near(cx, cz, (q) => { if (q.removed || q.water || cx < q.minx || cx > q.maxx || cz < q.minz || cz > q.maxz) return; const sz = Math.hypot(q.maxx - q.minx, q.maxz - q.minz) / 2; if (sz > size && sz < 260) { size = sz; top = q.h || 12; } });
        if (!size) size = 30;
        const r = Math.max(55, Math.min(260, size * 1.5 + top * 0.8 + 22)), h = Math.max(20, Math.min(120, r * 0.4 + top * 0.35));
        const sp = s.p.n === 'Alma Mater' || s.p.n === 'Main Quad' ? null : g.spawns.find(s.p.n);
        const a = sp ? Math.atan2(sp.x - cx, sp.z - cz) : 0;
        v = this.clearView(cx, cz, Math.min(14, top * 0.4 + 2), r, h, a);
      }
    }
    this.views.set(key, v); return v;
  }
  // try angles around a until the line from the camera to the place doesn't pass through a taller building
  clearView(x, z, y, r, h, a) {
    const col = this.g.collision;
    const blocked = (px, py, pz) => { let hit = false; col.near(px, pz, (q) => { if (hit || q.removed || q.water || (q.h || 0) < py || px < q.minx || px > q.maxx || pz < q.minz || pz > q.maxz) return; if (col.constructor.pip(px, pz, q.outer)) hit = true; }); return hit; };
    let best = null, bs = 1e9;
    for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2.2, -2.2, 3.14]) {
      const A = a + da, cx = x + Math.sin(A) * r, cz = z + Math.cos(A) * r;
      let s = 0;
      for (let k = 0; k <= 10; k++) { const u = k / 12; if (blocked(cx + (x - cx) * u, h + (y - h) * u, cz + (z - cz) * u)) s += k === 0 ? 4 : 1; }
      if (s < bs) { bs = s; best = A; } if (s === 0) break;
    }
    return { x, z, y, r, h, a: best };
  }
  pose(v, t, out) {
    const k = this.focus ? this.focus.k : 1, a = v.a + Math.sin(t * 0.09) * 0.16;
    out.p.set(v.x + Math.sin(a) * v.r * k, v.h * k, v.z + Math.cos(a) * v.r * k); out.t.set(v.x, v.y, v.z);
    return out;
  }
  flyTo(v) {
    if (!v) return;
    const from = { p: this.camP.clone(), t: this.camT.clone() };
    const to = this.pose(v, this.t, { p: new THREE.Vector3(), t: new THREE.Vector3() });
    const dist = from.p.distanceTo(to.p);
    this.view = v;
    this.fly = { from, u: 0, dur: Math.max(0.9, Math.min(2.3, 0.8 + dist / 900)), lift: dist > 160 ? Math.min(240, dist * 0.22) : 0 };
  }
  // called every frame from main.js while on the title or picking; true when the picker is driving the camera
  camera(dt) {
    if (!this.isOpen || !this.live || !this.view) return false;
    const g = this.g, c = g.camera;
    this.t += dt;
    const to = this.pose(this.view, this.t, this._to || (this._to = { p: new THREE.Vector3(), t: new THREE.Vector3() }));
    const F = this.fly;
    if (F) {
      F.u = Math.min(1, F.u + dt / F.dur);
      const u = F.u, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.camP.lerpVectors(F.from.p, to.p, e); this.camP.y += Math.sin(Math.PI * e) * F.lift;
      this.camT.lerpVectors(F.from.t, to.t, Math.min(1, e * 1.15));
      if (u >= 1) this.fly = null;
    } else { this.camP.copy(to.p); this.camT.copy(to.t); }
    c.position.copy(this.camP); c.lookAt(this.camT);
    const fov = 50;
    // keep the place in the open part of the screen (right of the list on desktop, above the sheet on phones)
    const W = innerWidth, H = innerHeight, f = this.focus;
    if (f) { const ox = W / 2 - f.x, oy = H / 2 - f.y; if (!c.view || !c.view.enabled || Math.abs(c.view.offsetX - ox) > 0.5 || Math.abs(c.view.offsetY - oy) > 0.5 || c.view.fullWidth !== W || c.view.fullHeight !== H || c.fov !== fov) { c.fov = fov; c.setViewOffset(W, H, ox, oy, W, H); } }
    else if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
    return true;
  }

  // ================================================================== mini map
  drawMap() {
    const cv = this.mapCv; if (!cv || !this.sel) return;
    const M = this.g.hud.map, dpr = Math.min(2, devicePixelRatio || 1), cw = cv.clientWidth || 220, W = Math.round(cw * dpr);
    if (cv.width !== W) { cv.width = cv.height = W; }
    const ctx = cv.getContext('2d');
    const pins = this.entries.filter(e => e.kind === 'place').map(e => [e.p, ...this.placeXZ(e.p)]);
    const L = this.last;
    let sx, sz;
    if (this.sel.kind === 'shared') { sx = this.shared.x; sz = this.shared.z; } else if (this.sel.kind === 'feeder') { sx = this.feeder.fx; sz = this.feeder.fz; } else if (this.sel.kind === 'last') { sx = L.x; sz = L.z; } else [sx, sz] = this.placeXZ(this.sel.p);
    // frame: centred on the selection, wide enough to show the neighbouring pins of this list
    let span = 700;
    if (this.group !== 'all' || this.query) { let m = 0; for (const [, x, z] of pins) m = Math.max(m, Math.abs(x - sx), Math.abs(z - sz)); span = Math.max(500, Math.min(3600, m * 2 + 160)); }
    const x0 = sx - span / 2, z0 = sz - span / 2, k = W / span;
    ctx.fillStyle = '#c9c2a8'; ctx.fillRect(0, 0, W, W);
    ctx.drawImage(M.cv, (x0 - M.x0) * M.sx, (z0 - M.z0) * M.sz, span * M.sx, span * M.sz, 0, 0, W, W);
    ctx.fillStyle = 'rgba(13,26,48,0.12)'; ctx.fillRect(0, 0, W, W);
    this.mapFrame = { x0, z0, k, dpr, pins };
    const dot = (x, z, r, fill, stroke, lw) => { ctx.beginPath(); ctx.arc((x - x0) * k, (z - z0) * k, r * dpr, 0, 6.3); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw * dpr; ctx.strokeStyle = stroke; ctx.stroke(); } };
    for (const [p, x, z] of pins) if (this.sel.p !== p) dot(x, z, cw < 150 ? 2.6 : 3.6, p.inside ? '#c9a35c' : '#13294b', 'rgba(246,241,228,0.95)', 1.4);
    if (this.mode === 'travel') { const P = this.g.player.pos; dot(P.x, P.z, 4.5, '#ffffff', '#13294b', 2); }
    // the selection: an orange pin with a soft halo
    const X = (sx - x0) * k, Y = (sz - z0) * k;
    ctx.beginPath(); ctx.arc(X, Y, 13 * dpr, 0, 6.3); ctx.fillStyle = 'rgba(255,95,5,0.22)'; ctx.fill();
    dot(sx, sz, cw < 150 ? 5.5 : 6.5, '#ff5f05', '#ffffff', 2.2);
    // north
    ctx.fillStyle = 'rgba(19,41,75,0.9)'; ctx.beginPath(); ctx.arc(W - 15 * dpr, 15 * dpr, 10 * dpr, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#f4ead8'; ctx.font = `700 ${11 * dpr}px -apple-system, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', W - 15 * dpr, 15.5 * dpr);
  }
  mapClick(e) {
    const F = this.mapFrame; if (!F) return;
    const r = this.mapCv.getBoundingClientRect(), mx = (e.clientX - r.left) * F.dpr, my = (e.clientY - r.top) * F.dpr;
    let best = null, bd = 22 * F.dpr;
    for (const [p, x, z] of F.pins) { const d = Math.hypot((x - F.x0) * F.k - mx, (z - F.z0) * F.k - my); if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    const en = this.entries.find(en => en.kind === 'place' && en.p === best);
    if (en) this.select(en, { scroll: true });
  }
}
