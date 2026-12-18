// Your squirrel feeder. Befriend a squirrel and you can hang a little wooden feeder on campus; while you are away (real
// time) squirrels come by, eat, and leave you a gift each: acorns mostly, sometimes a trinket for your collection, rarely
// a present from the Shop. Coming back you find them hopping round the feeder, and open their gifts one at a time.
// The rules of the visits (real time, seeded, clock-proof) and every table are in sill-data.js; this file is the feeder
// in the world, the squirrels at it (squirrels.js addGuest), the cards, the title card and picker spot (title.js asks
// titleInfo / spot / play), the two passport pages and the compass. Bus: sill { phase: 'place' | 'refill' | 'visits' |
// 'collect', n }. Dev clock (?debug or a dev build): ?sillnow=<ISO date | ms | +6h | +3d>, setNow(ms), advance(hours).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from './env.js';
import { bus } from './bus.js';
import { isTouch, params } from './config.js';
import { Collision } from './collision.js';
import { ACORN } from './fun/ui.js';
import * as D from './sill-data.js';

const DEV = typeof __DEV__ === 'undefined' || __DEV__ || params.has('debug');
const TRAY = 1.08;                       // top of the tray (m), where visitors sit
const SHOW = 240;                        // the feeder is drawn this close
const GUESTS_IN = 110, GUESTS_OUT = 150; // visitors appear at the feeder when you come this close, go home past this
const MAX_GUESTS = 4;
const OFFERS = 3;                        // "hang a feeder?" is offered at most this often (once a day)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;

// ------------------------------------------------------------------ pictures
// a visitor's portrait, tinted by its coat (flying squirrels: big night eyes and the gliding fold; Pinto Bean: patches)
export function face(coat) {
  const C = D.COATS[coat] || D.COATS.fox, fly = coat === 'flying', pin = coat === 'pinto';
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M21 41C8 42 3 33 5 23 6 14 12 6 21 6c6 0 8.5 5 5.5 8-3 3-8 0-9 3.5-1.5 4.5 2.5 8.5 2.5 13.5 0 4.5-1.5 7.5 1 10z" fill="${C.tail}"/>
<path d="M18.5 42.5c-2.5-8 1-15.5 7-19-2.2-3-2-8 1.5-11 3.6-3 9.5-1.8 10.8 2.2.4 1.3 2.4 2.1 2.9 3.4.5 1.6-.8 2.9-3.2 2.9.4 2 1.6 3.8 2.3 5.7 1.8 4.8 1 12-3.6 15.8z" fill="${C.back}"/>
<path d="M28.5 13.4 29 6.8l4.2 5.4z" fill="${C.back}"/><path d="M29.4 12.2l.3-3.4 2 2.7z" fill="${C.belly}" opacity=".7"/>
<path d="M29 42.5c-1.4-5.4.2-11.6 4.6-15.4 3.6 3.4 4.4 10 2.6 15.4z" fill="${C.belly}"/>
${pin ? `<path d="M19.5 35c1.5-4.5 6.5-4.6 7.6-.6-1.2 3.6-6.2 4.6-7.6.6zM25 21.5c2.6-1.6 4.6.8 3.4 3.6-2.6 1.4-4.4-.8-3.4-3.6zM31.5 9.2c2-1.2 4.4.2 4.6 2.6-1.6 1.6-4.4 1-4.6-2.6zM9 21c2-3 6-2.4 6.6.6-1.6 2.8-5.6 2.4-6.6-.6z" fill="${C.patch}" opacity=".9"/>` : ''}${fly ? `<path d="M21 31c3 1 8 1 11-1" stroke="${C.belly}" stroke-width="1.4" fill="none" opacity=".8"/>` : ''}
<circle cx="34" cy="15.6" r="${fly ? 2.3 : 1.55}" fill="#120c08"/><circle cx="${fly ? 34.7 : 34.4}" cy="${fly ? 14.9 : 15.1}" r="${fly ? 0.6 : 0.45}" fill="#fff"/>
<ellipse cx="39.6" cy="25.5" rx="2.2" ry="2.8" fill="#6b4423"/><path d="M37.4 26.5c1-1 2.6-1 3.6.4" stroke="${C.belly}" stroke-width="1.6" fill="none" stroke-linecap="round"/><ellipse cx="25" cy="43" rx="6" ry="1.5" fill="${C.back}"/></svg>`;
}
// the gift: a parcel wrapped in an autumn leaf, tied with twine
const PARCEL = `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="57" rx="18" ry="3" fill="#000" opacity=".28"/>
<path d="M14 26c0-4 2-6 6-6.5 8-1 16-1 24 0 4 .5 6 2.5 6 6.5v20c0 5-3 8-8 8.5-6.5.7-13.5.7-20 0-5-.5-8-3.5-8-8.5z" fill="#d9772f"/>
<path d="M14 30c5 2 10 2.5 14 .5M50 30c-5 2-10 2.5-14 .5M14 44c5-1.5 10-1.5 14 .5M50 44c-5-1.5-10-1.5-14 .5" stroke="#a5501c" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/>
<path d="M18 20.5c3 3 4 8 3 13M46 20.5c-3 3-4 8-3 13" stroke="#a5501c" stroke-width="1.2" fill="none" opacity=".5"/>
<path d="M32 19.5v35M14.5 37h35" stroke="#e9d6a8" stroke-width="3" fill="none"/><path d="M32 19.5v35M14.5 37h35" stroke="#b99a62" stroke-width="1" fill="none" stroke-dasharray="1.5 2"/>
<path d="M32 19c-5-6-12-6-12-2s7 4 12 2zM32 19c5-6 12-6 12-2s-7 4-12 2z" fill="#e9d6a8" stroke="#b99a62" stroke-width="1"/><circle cx="32" cy="19" r="2.4" fill="#e9d6a8" stroke="#b99a62" stroke-width="1"/>
<path d="M44 21c3-5 8-6 10-4-1 4-5 6-10 4z" fill="#7fa83a"/><path d="M44 21l7-3.2" stroke="#3d5a1e" stroke-width=".9"/></svg>`;
const SV = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const FEEDER_ICON = SV('<path d="M3.5 9.5 12 3.8l8.5 5.7"/><path d="M6 9.2v5M18 9.2v5M4.5 14.2h15"/><path d="M12 14.2v6.6M9 20.8h6"/><circle cx="10" cy="12.4" r=".5"/><circle cx="13.6" cy="12.6" r=".5"/>');
const TRINKET_ICON = SV('<path d="M7 4.5h10l3 4.8-8 10.7-8-10.7z"/><path d="M4 9.3h16M9.6 4.5 8 9.3l4 10.7 4-10.7-1.6-4.8"/>');
// on the passport's cream paper a pale trinket (the pawn, the crane) is drawn in a warm grey instead
// (sRGB lightness straight from the hex: the white and cream ones, the ivory pawn; the golds still read)
const ink = (hex) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) * 0.3 + (v >> 8 & 255) * 0.59 + (v & 255) * 0.11) / 255 > 0.86 ? '#8f7d5e' : hex; };
const trinketSvg = (t, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.svg}</svg>`;

const CSS = `
.sill-card { width: min(calc(410px * var(--s)), 92vw); padding: 18px 22px 18px; max-height: calc(100vh - 24px - var(--sat) - var(--sab)); overflow: auto; overscroll-behavior: contain; }
.sill-card .k { letter-spacing: .24em; }
.sill-card h2 { font-size: calc(27px * var(--s)); margin: 4px 0 2px; }
.sill-card .sc-who { display: flex; align-items: center; gap: 12px; text-align: left; margin: 12px 0 0; }
.sill-card .sc-face { width: calc(58px * var(--s)); height: calc(58px * var(--s)); border-radius: 50%; background: #f4ead8; flex: none; overflow: hidden; box-shadow: 0 0 0 2px rgba(201,163,92,.75), 0 6px 16px rgba(0,0,0,.3); }
.sill-card .sc-face svg, .sc-faces i svg, .tm-feed i svg { width: 100%; height: 100%; display: block; }
.sill-card .sc-who b { display: block; font-family: var(--font); font-weight: 400; font-size: calc(24px * var(--s)); line-height: 1.1; }
.sill-card .sc-who span { display: block; font-size: calc(13px * var(--s)); opacity: .78; margin-top: 2px; line-height: 1.3; }
.sill-card .sc-who .sc-badge { display: inline-block; margin-top: 5px; padding: 3px 9px; border-radius: 999px; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .12em; text-transform: uppercase; background: rgba(125,255,168,.16); color: #7dffa8; }
.sill-card .sc-who .sc-badge.rare { background: rgba(255,210,120,.18); color: #ffd28a; box-shadow: 0 0 14px rgba(255,210,120,.25); }
.sill-card .sc-stage { position: relative; min-height: calc(176px * var(--s)); display: grid; place-items: center; margin: 6px 0 0; }
.sill-card .sc-gift { width: calc(132px * var(--s)); height: calc(132px * var(--s)); padding: 0; border: 0; background: none; cursor: pointer; animation: scWiggle 1.8s ease-in-out .3s infinite; transform-origin: 50% 85%; }
.sill-card .sc-gift svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
@keyframes scWiggle { 0%, 55%, 100% { transform: none; } 62% { transform: rotate(-8deg) scale(1.03); } 69% { transform: rotate(7deg); } 76% { transform: rotate(-4deg); } 83% { transform: rotate(2deg); } }
.sill-card .sc-gift.open { animation: scPop .32s ease-in forwards; pointer-events: none; }
@keyframes scPop { 0% { transform: scale(1); } 45% { transform: scale(1.18, .86); } 100% { transform: scale(.3) translateY(-30px); opacity: 0; } }
.sill-card .sc-prize { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.sill-card .sc-prize > * { animation: scIn .55s cubic-bezier(.2,1.5,.4,1) both; }
.sill-card .sc-prize .nm { animation-delay: .08s; } .sill-card .sc-prize .ln, .sill-card .sc-prize .nb2 { animation-delay: .16s; }
@keyframes scIn { from { opacity: 0; transform: translateY(12px) scale(.6); } to { opacity: 1; transform: none; } }
.sill-card .sc-ic { position: relative; width: calc(92px * var(--s)); height: calc(92px * var(--s)); border-radius: 50%; display: grid; place-items: center; color: var(--c, #ffd28a);
  background: radial-gradient(circle at 50% 40%, rgba(255,255,255,.16), rgba(255,255,255,.04) 60%); box-shadow: inset 0 0 0 2px rgba(255,255,255,.14), 0 0 34px color-mix(in srgb, var(--c, #ffd28a) 40%, transparent); }
.sill-card .sc-ic::before { content: ''; position: absolute; inset: -34px; border-radius: 50%; z-index: -1; background: repeating-conic-gradient(rgba(255,214,140,.16) 0 9deg, transparent 9deg 30deg);
  -webkit-mask: radial-gradient(circle, #000 35%, transparent 70%); mask: radial-gradient(circle, #000 35%, transparent 70%); animation: scSpin 9s linear infinite; }
@keyframes scSpin { to { transform: rotate(360deg); } }
.sill-card .sc-ic svg { width: 64%; height: 64%; }
.sill-card .sc-ic svg.acorn { width: 58%; height: 58%; }
.sill-card .sc-prize .nm { font-family: var(--font); font-size: calc(23px * var(--s)); margin-top: 10px; line-height: 1.15; }
.sill-card .sc-prize .nm.big { font-family: var(--ui); font-weight: 800; font-size: calc(34px * var(--s)); color: #ffd28a; font-variant-numeric: tabular-nums; }
.sill-card .sc-prize .ln { font-size: calc(13.5px * var(--s)); opacity: .82; max-width: 32ch; margin: 3px auto 0; line-height: 1.4; }
.sill-card .sc-prize .nb2 { margin-top: 6px; font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #7dffa8; }
.sill-card .sc-faces { display: flex; justify-content: center; gap: 6px; margin: 12px 0 2px; flex-wrap: wrap; }
.sill-card .sc-faces i, .tm-feed i { width: calc(40px * var(--s)); height: calc(40px * var(--s)); border-radius: 50%; overflow: hidden; background: #f4ead8; box-shadow: 0 0 0 2px rgba(201,163,92,.6); display: block; }
.sill-card .sc-tot { margin-top: 8px; font-weight: 800; color: #ffd28a; font-size: calc(16px * var(--s)); display: inline-flex; align-items: center; gap: 6px; }
.sill-card .sc-tot .acorn { width: 1.25em; height: 1.25em; }
.sill-card .sc-p { font-size: calc(14px * var(--s)); line-height: 1.45; opacity: .85; margin: 6px auto 0; max-width: 34ch; }
.sill-card .sc-food { margin: 16px 0 4px; text-align: left; }
.sill-card .sc-food .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: calc(13.5px * var(--s)); }
.sill-card .sc-food .row b { font-weight: 800; } .sill-card .sc-food .row span { opacity: .75; font-size: calc(12.5px * var(--s)); }
.sill-card .sc-bar { height: 9px; margin-top: 6px; border-radius: 99px; background: rgba(244,234,216,.12); overflow: hidden; }
.sill-card .sc-bar i { display: block; height: 100%; border-radius: 99px; background: var(--c); transition: width .6s cubic-bezier(.2,1.2,.4,1); }
.sill-card .sc-menu { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.sill-card .sc-menu button { display: flex; align-items: center; gap: 9px; padding: 8px 10px; border-radius: 12px; border: 1px solid rgba(244,234,216,.18); background: rgba(244,234,216,.06); text-align: left; min-height: 52px; color: #f4ead8; font-family: var(--ui); }
.sill-card .sc-menu button:not(:disabled):hover, .sill-card .sc-menu button:focus-visible { background: rgba(244,234,216,.13); outline: none; border-color: rgba(201,163,92,.8); }
.sill-card .sc-menu button i { width: 16px; height: 16px; border-radius: 50%; background: var(--c); flex: none; box-shadow: inset 0 -3px 0 rgba(0,0,0,.25); }
.sill-card .sc-menu button b { display: block; font-size: calc(13px * var(--s)); font-weight: 700; line-height: 1.2; }
.sill-card .sc-menu button span { display: inline-flex; align-items: center; gap: 3px; font-size: calc(12px * var(--s)); opacity: .8; margin-top: 2px; }
.sill-card .sc-menu button span .acorn { width: 1.1em; height: 1.1em; }
.sill-card .sc-menu button.cur { border-color: rgba(201,163,92,.85); }
.sill-card .sc-menu button:disabled { opacity: .42; cursor: default; }
.sill-card .sc-note { margin-top: 8px; font-size: calc(12.5px * var(--s)); opacity: .75; line-height: 1.4; }
.sill-card .btns { margin-top: 14px; }
.sill-card .btns button.ghost { background: none; border-color: transparent; opacity: .75; }
@media (max-width: 420px) { .sill-card { padding: 16px 16px 14px; } .sill-card .sc-menu { gap: 6px; } .sill-card .sc-menu button { padding: 7px 8px; } }
@media (max-height: 560px) { .sill-card .sc-stage { min-height: 132px; } .sill-card .sc-gift { width: 96px; height: 96px; } .sill-card .sc-ic { width: 70px; height: 70px; } }
body.sill-open #prompt { visibility: hidden; }   /* (the card is the interaction now) */
.pp .sl-tr { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(74px * var(--s)), 1fr)); gap: 12px 8px; margin-top: 12px; }
.pp .sl-tr div { text-align: center; font-size: calc(11px * var(--s)); line-height: 1.2; color: rgba(19,41,75,.6); }
.pp .sl-tr i { display: grid; place-items: center; width: calc(54px * var(--s)); height: calc(54px * var(--s)); margin: 0 auto 5px; border-radius: 50%; border: 2px dashed rgba(19,41,75,.24); font-style: normal; font-weight: 800; font-size: calc(18px * var(--s)); }
.pp .sl-tr .on { color: var(--paperInk); font-weight: 700; }
.pp .sl-tr .on i { border: 2px solid var(--pi); background: rgba(255,255,255,.4); color: var(--c); }
.pp .sl-tr .on i svg { width: 64%; height: 64%; filter: drop-shadow(0 1px 0 rgba(19,41,75,.55)); }
.pp .sl-tr small { display: block; font-weight: 800; color: var(--pi); font-size: calc(10px * var(--s)); margin-top: 1px; letter-spacing: .06em; }
`;

// ------------------------------------------------------------------ the feeder model (one merged mesh, vertex colours)
function colored(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const box = (w, h, d, x, y, z, hex, rx = 0, rz = 0) => colored(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
function feederGeo() {
  const POST = '#5d4129', WOOD = '#a8743f', RIM = '#86592f', ROOF = '#bf5a2c', RIDGE = '#8f3f1d', a = 0.5, L = 0.3;
  const top = TRAY + 0.42, ry = top + Math.sin(a) * L / 2 + 0.012, rz = Math.cos(a) * L / 2;
  return mergeGeometries([
    box(0.085, TRAY - 0.04, 0.085, 0, (TRAY - 0.04) / 2, 0, POST),                         // post
    box(0.17, 0.08, 0.17, 0, 0.04, 0, POST),                                                // its collar at the ground
    box(0.045, 0.3, 0.045, 0.1, TRAY - 0.15, 0, POST, 0, -0.78), box(0.045, 0.3, 0.045, -0.1, TRAY - 0.15, 0, POST, 0, 0.78),   // braces
    box(0.58, 0.045, 0.42, 0, TRAY - 0.0225, 0, WOOD),                                     // tray
    box(0.58, 0.04, 0.025, 0, TRAY + 0.018, 0.2, RIM), box(0.58, 0.04, 0.025, 0, TRAY + 0.018, -0.2, RIM),
    box(0.025, 0.04, 0.42, 0.28, TRAY + 0.018, 0, RIM), box(0.025, 0.04, 0.42, -0.28, TRAY + 0.018, 0, RIM),
    ...[[0.265, 0.185], [-0.265, 0.185], [0.265, -0.185], [-0.265, -0.185]].map(([x, z]) => box(0.028, 0.42, 0.028, x, TRAY + 0.21, z, POST)),   // corner posts
    box(0.7, 0.026, L, 0, ry, rz, ROOF, a), box(0.7, 0.026, L, 0, ry, -rz, ROOF, -a),      // gabled roof
    box(0.72, 0.045, 0.06, 0, top + Math.sin(a) * L + 0.012, 0, RIDGE),
  ]);
}
// a parcel on the grass for each gift waiting
function parcelGeo() {
  return mergeGeometries([box(0.17, 0.12, 0.15, 0, 0.06, 0, '#d0702c'), box(0.175, 0.125, 0.025, 0, 0.061, 0, '#efe0b6'), box(0.025, 0.125, 0.155, 0, 0.061, 0, '#efe0b6'),
    box(0.05, 0.03, 0.05, 0, 0.13, 0, '#efe0b6'), box(0.07, 0.012, 0.035, 0.045, 0.126, 0.03, '#6f9a34', 0, 0.2)]);
}
// where the food sits on the tray: a little heap (local x, y above the tray, z)
const HEAP = [[-0.06, 0.02, -0.04], [0.04, 0.02, -0.05], [0.0, 0.02, 0.02], [-0.08, 0.02, 0.04], [0.08, 0.02, 0.03], [0.1, 0.02, -0.08], [-0.11, 0.02, -0.09], [-0.02, 0.05, -0.02], [0.05, 0.05, 0.0], [0.0, 0.08, -0.01]];
// where to look for a spot to hang it, best first: just in front, then a little to the sides, then further
const SEARCH = [];
for (const r of [1.3, 1.8, 2.4, 3.1, 3.8]) for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3, 3.14]) SEARCH.push([r, off, r + Math.abs(off) * 0.8]);
SEARCH.sort((a, b) => a[2] - b[2]);
const FOOD_COL = { pecan: ['#8a5530', '#a8693a'], peanut: ['#d9b37c', '#c9a065'], corn: ['#f0bf2e', '#e2a91c'], walnut: ['#6e3c24', '#b3263a'] };

export class Sill {
  constructor(game) {
    this.g = game;
    this.skew = 0; this.clockFrozen = null;
    if (DEV) { try { const q = params.get('sillnow'); if (q) this.setNow(q); } catch { /* bad value */ } }
    this.s = D.load();
    this.simT = 0; this.guestT = 0; this.carryT = 0; this.sparkT = 0; this.pop = 1; this.gl = []; this.F = null;
    this.cand = { id: 'sill', d: 0, label: '', onInteract: () => this.interact() };
    this.hangCand = { id: 'sill-hang', d: 0.4, label: 'Hang your feeder here', onInteract: () => this.hangHere() };
    this.card = null; this.carry = false; this.spot0 = null; this._ctx = null;
    try { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); } catch { /* no DOM */ }
    try { this.tick(true); } catch (e) { console.warn('sill', e); }
    try { this.build(); } catch (e) { console.warn('sill: feeder model', e); }
    if (this.s.f) this.mount();
    // E at the feeder (and "hang it here" while you carry it)
    try { game.activities.extra.push((P) => this.prompt(P)); } catch (e) { console.warn('sill', e); }
    // befriending a squirrel: the offer to hang one
    bus.on('feed', (d) => this.maybeOffer(d));
    bus.on('play', () => { this.playT = 0; });
    // the compass: only when asked to (Track), like the daily challenge
    try {
      const T = game.tracker;
      if (T && T.defs) T.defs.unshift(['sill', () => this.trackLabel(), () => (T.sel === 'sill' && this.s.f && !this.carry ? [this.s.f.x, this.s.f.z] : null)]);
    } catch { /* no tracker */ }
    try { this.passport(); } catch (e) { console.warn('sill: passport', e); }
    try { addEventListener('pagehide', () => D.store(this.s)); } catch { /* no window */ }
    this.playT = 0;
  }

  // ------------------------------------------------------------------ time (movable only in dev builds and ?debug)
  now() { return this.clockFrozen !== null ? this.clockFrozen : Date.now() + this.skew; }
  setNow(v) {
    if (!DEV) return;
    let ms = null;
    if (typeof v === 'number') ms = v;
    else if (/^[+-]\d+(\.\d+)?[hdm]$/.test(v)) { const n = parseFloat(v), u = v.slice(-1); ms = Date.now() + this.skew + n * (u === 'd' ? 864e5 : u === 'h' ? 36e5 : 6e4); }
    else if (/^\d{10,}$/.test(v)) ms = +v;
    else { const t = Date.parse(v); if (Number.isFinite(t)) ms = t; }
    if (ms === null) return;
    this.skew = ms - Date.now(); this.simT = 0;
  }
  advance(hours) { if (DEV) { this.skew += hours * 36e5; this.simT = 0; } }

  // ------------------------------------------------------------------ the visits
  sq() { const A = this.g.activities; return A && A.squirrels; }
  ctx() {
    if (!this._ctx) {
      const S = this.sq(), g = this.g;
      this._ctx = { roster: S ? S.list.map(q => ({ name: q.name, zone: q.zone ? q.zone.name : '', x: q.zone ? q.zone.cx : q.x, z: q.zone ? q.zone.cz : q.z })) : [],
        pinto: false, owned: (id) => { try { return g.fun.shop.owned(id); } catch { return true; } } };
    }
    try { this._ctx.pinto = (this.g.activities.state.fed || []).includes('pinto'); } catch { this._ctx.pinto = false; }
    return this._ctx;
  }
  tick(first) {
    const s = this.s, k = s.k, n = s.wait.length;
    const add = D.simulate(s, this.now(), this.ctx());
    if (add.length || s.k !== k || s.wait.length !== n) D.store(s);
    if (add.length && !first) this.arrivals(add);
    if (add.length) this.parcels();
  }
  // visitors who came while you are playing: one hops in if you are close by
  arrivals(add) {
    const g = this.g, f = this.s.f; if (!f || g.state !== 'play') return;
    const d = Math.hypot(g.player.pos.x - f.x, g.player.pos.z - f.z), v = add[add.length - 1];
    if (d > 100 || (g.interiors && g.interiors.inside)) return;
    const S = this.sq();
    if (S && S.inited && this.F && this.gl.length < MAX_GUESTS + 2 && !this.gl.some(q => q.name === v.name && q.guest)) {
      try { const a = Math.random() * Math.PI * 2; this.gl.push(S.addGuest({ name: v.name, coat: v.coat, feeder: this.F, at: [f.x + Math.sin(a) * 7, f.z + Math.cos(a) * 7], nap: v.coat === 'flying' && !this.night() })); } catch (e) { console.warn('sill', e); }
    }
    g.hud.toast('Your feeder', `${esc(v.name)} just stopped by and left you something.`, 4200, { ambient: true });
  }
  night() { try { return this.g.env.hour < 6 || this.g.env.hour > 20; } catch { return false; } }

  // ------------------------------------------------------------------ the feeder in the world
  build() {
    const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }));
    this.group = new THREE.Group(); this.group.name = 'sill'; this.group.visible = false;
    this.body = new THREE.Mesh(feederGeo(), mat); this.body.castShadow = true; this.body.receiveShadow = true;
    const nut = new THREE.IcosahedronGeometry(0.034, 0).scale(1, 0.75, 1.35); nut.deleteAttribute('uv');
    this.nuts = new THREE.InstancedMesh(nut, fogify(new THREE.MeshStandardMaterial({ roughness: 0.7 })), HEAP.length);
    this.nuts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HEAP.length * 3), 3);
    this.gifts = new THREE.InstancedMesh(parcelGeo(), mat, D.MAX_WAIT); this.gifts.castShadow = true; this.gifts.count = 0;
    for (const m of [this.nuts, this.gifts]) m.frustumCulled = false;
    this.group.add(this.body, this.nuts, this.gifts);
    this.g.scene.add(this.group);
    const o = new THREE.Object3D(), c = new THREE.Color();
    HEAP.forEach(([x, y, z], i) => { o.position.set(x, TRAY + y, z); o.rotation.set(Math.random() * 0.6, i * 2.4, Math.random() * 0.6); o.updateMatrix(); this.nuts.setMatrixAt(i, o.matrix); });
    this._o = o; this._c = c;
  }
  // put the model (and its collision post) where the save says
  mount() {
    const f = this.s.f; if (!f) return;
    const g = this.g;
    if (this.colId != null) { try { g.collision.remove(this.colId); } catch { /* gone */ } this.colId = null; }
    try { this.colId = g.collision.addCircle(f.x, f.z, 0.2, TRAY + 0.5, 8); } catch { /* no collision */ }
    if (this.group) { this.group.position.set(f.x, 0, f.z); this.group.rotation.y = f.yaw; this.group.updateMatrixWorld(true); }
    // the visitors' view of it: the tray's height, two seats on it, and its zone (squirrels.js addGuest)
    const sn = Math.sin(f.yaw), cs = Math.cos(f.yaw), at = (x, z) => ({ x: f.x + x * cs + z * sn, z: f.z - x * sn + z * cs, by: null });
    this.F = { x: f.x, z: f.z, yaw: f.yaw, y: TRAY, seats: [at(-0.17, 0.06), at(0.17, 0.06)], ring: null };
    this.spot0 = null;
    this.food(); this.parcels();
  }
  unmount() {
    this.releaseGuests();
    if (this.colId != null) { try { this.g.collision.remove(this.colId); } catch { /* gone */ } this.colId = null; }
    if (this.group) this.group.visible = false;
  }
  // the heap on the tray shows how much food is left
  food() {
    if (!this.nuts) return;
    const s = this.s, F = D.FOOD[s.food.id], n = s.f ? Math.ceil(HEAP.length * s.food.left / F.visits) : 0, pal = FOOD_COL[s.food.id] || FOOD_COL.pecan, c = this._c;
    for (let i = 0; i < HEAP.length; i++) { c.set(pal[i % 2]); this.nuts.setColorAt(i, c); }
    this.nuts.instanceColor.needsUpdate = true; this.nuts.count = n;
  }
  parcels() {
    if (!this.gifts) return;
    const n = this.s.f ? this.s.wait.length : 0, o = this._o;
    for (let i = 0; i < n; i++) {   // round the foot of the post, mostly towards the front
      const a = (i - (n - 1) / 2) * 0.95 + (i % 2 ? 0.2 : -0.1), r = 0.42 + (i % 3) * 0.09;
      o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); o.rotation.set(0, a * 1.7 + i, 0); o.scale.setScalar(0.9 + (i % 2) * 0.2); o.updateMatrix();
      this.gifts.setMatrixAt(i, o.matrix);
    }
    o.scale.setScalar(1);
    this.gifts.count = n; this.gifts.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------------ hanging it
  // a free spot for a feeder at (x, z): outdoors on open ground, off roads and paths, clear of walls, water and the plots
  okAt(x, z) {
    const g = this.g;
    try {
      if (!g.spawns.ok(x, z)) return false;
      if (g.surface && g.surface.road(x, z, -0.3) >= 0) return false;
      const corn = g.activities.corn; if (corn && corn.poly && Collision.pip(x, z, corn.poly)) return false;
      return true;
    } catch { return false; }
  }
  // can the player hang one right now, and where: the best free spot just in front of them (lawn first)
  findSpot() {
    const g = this.g, P = g.player, I = g.interiors;
    if (g.state !== 'play' || g.indoors || (I && I.inside) || P.pos.y > 0.5 || P.riding || P.boarding) return null;
    try { const G = g.gadgets; if (G && ((G.suit && G.suit.on) || (G.air && G.air.mode))) return null; } catch { /* no gadgets */ }
    const fx = Math.sin(P.facing), fz = -Math.cos(P.facing), base = Math.atan2(fx, fz);
    let paved = null;   // (the nearest free spot in front, on grass if there is any; else on a paved plaza)
    for (const [r, off] of SEARCH) {
      const a = base + off, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r;
      if (!this.okAt(x, z)) continue;
      const p = { x, z, yaw: Math.atan2(P.pos.x - x, P.pos.z - z) };
      if (!g.surface || !g.surface.lawn || g.surface.lawn(x, z)) return p;
      paved = paved || p;
    }
    return paved;
  }
  hangHere() {
    const p = this.findSpot();
    if (!p) { this.g.hud.toast('Not here', 'Find a patch of open ground, off the paths and away from walls and water.', 3600); try { this.g.fun.sfx.wrong(); } catch { /* quiet */ } return false; }
    this.hang(p);
    return true;
  }
  hang(p) {
    const g = this.g, s = this.s, first = !s.f, now = this.now();
    this.releaseGuests();
    const zone = this.zoneAt(p.x, p.z);
    let place = ''; try { place = g.share ? g.share.near(p.x, p.z) : ''; } catch { /* no names */ }
    D.hang(s, { x: p.x, z: p.z, yaw: p.yaw, place, zone, at: now }, now);
    D.store(s);
    this.carry = false; this.mount(); this.pop = 0; if (this.group) this.group.scale.set(1, 1, 1);
    try { const F = g.fun; F.sfx.thunk(); setTimeout(() => { try { F.sfx.sparkle(); } catch { /* quiet */ } }, 260); F.fx.burst('leaf', p.x, 1.2, p.z, 14, { speed: 2.2, up: 1 }); } catch { /* no fun layer */ }
    try { g.activities.audio.chirp(); } catch { /* quiet */ }
    bus.emit('sill', { phase: 'place', n: 1 });
    if (first) g.hud.toast('Feeder hung!', 'Squirrels will drop by while you are away and leave you gifts. Pecans are on the house; fancier food brings rarer visitors.', 7500);
    else g.hud.toast('Feeder moved', `It hangs ${place ? 'near ' + esc(place) : 'here'} now. Your visitors will find it.`, 3600);
  }
  zoneAt(x, z) {
    const S = this.sq(); if (!S || !S.zones) return '';
    const inZ = S.zones.find(q => q.poly && Collision.pip(x, z, q.poly)); if (inZ) return inZ.name;
    let best = '', bd = 400; for (const q of S.zones) { const d = Math.hypot(q.cx - x, q.cz - z); if (d < bd) { bd = d; best = q.name; } }
    return best;
  }
  startCarry() {
    this.carry = true; this.unmount(); this.carryOk = null; this.carryT = 0;
    if (this.gifts) this.gifts.count = 0;   // (the gifts stay with the feeder; they come back when it's hung)
    this.g.hud.toast('Moving your feeder', `Find a good spot and ${isTouch ? 'tap E' : 'press E'} to hang it.`, 4200);
  }
  // after befriending a squirrel: once a day at most, a few times in all, never in the middle of something
  maybeOffer(d) {
    const s = this.s, g = this.g;
    if (s.f || this.carry || s.offers >= OFFERS || this.offerPending) return;
    const today = this.today(); if (s.offerDay === today) return;
    this.offerPending = true;
    setTimeout(() => {
      this.offerPending = false;
      try {
        if (s.f || g.state !== 'play' || (g.guide && g.guide.run) || (g.fun && g.fun.busy()) || g.hud.modalOpen || g.indoors) return;
        if (!this.findSpot()) return;
        const ok = g.social && g.social.card({ id: 'sill-offer', kicker: 'Squirrel feeder', title: 'Want them to visit you?',
          text: 'Hang a little feeder here and squirrels will drop by while you are away, with gifts.', yes: 'Hang it here', no: 'Not now', ttl: 16,
          onYes: () => { if (!this.hangHere()) this.startCarry(); } });
        if (ok) { s.offers++; s.offerDay = today; D.store(s); }
      } catch (e) { console.warn('sill', e); }
    }, d && d.first ? 3200 : 2200);
  }
  today() { try { return this.g.daily ? this.g.daily.today() : D.chi(this.now()).day; } catch { return D.chi(this.now()).day; } }

  // ------------------------------------------------------------------ the E prompt
  prompt(P) {
    if (this.card) return null;
    if (this.carry) return this.carryOk ? this.hangCand : null;
    const f = this.s.f; if (!f) return null;
    const d = Math.hypot(f.x - P.x, f.z - P.z); if (d > 3.2) return null;
    if (this.g.fun && this.g.fun.busy()) return null;
    const n = this.s.wait.length, C = this.cand;
    C.d = n ? d - 4 : d - 1;   // gifts waiting: this comes first, even with a visitor at your feet; else a squirrel close by may win
    C.label = n ? `Collect ${n === 1 ? 'a gift' : n + ' gifts'} at your feeder` : this.s.food.left ? 'Check your feeder' : 'Refill your feeder';
    return C;
  }
  interact() { if (this.s.wait.length) this.openCard('gift'); else this.openCard('sum'); }

  // ------------------------------------------------------------------ the card: one gift at a time, then the food
  openCard(mode) {
    const g = this.g; if (this.card) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const el = document.createElement('div'); el.className = 'fun-card panel sill-card'; el.setAttribute('role', 'dialog');
    document.body.appendChild(el);
    this.card = { el, mode, got: [], acorns: 0, trinkets: 0, items: 0, opened: false, modal: !g.hud.modalOpen };
    if (this.card.modal) g.hud.modalOpen = true;
    try { g.input.showTouch(false); } catch { /* no touch */ }
    document.body.classList.add('sill-open');
    this.keys = (e) => this.onKey(e);
    setTimeout(() => this.card && addEventListener('keydown', this.keys, true), 200);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { e.stopPropagation(); this.act(b.dataset.a, b); } });
    if (mode === 'gift') this.showGift(); else this.showSum();
  }
  onKey(e) {
    const c = this.card; if (!c) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.closeCard(); return; }
    if (['KeyE', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      const b = c.el.querySelector('.btns button.gold'); if (b && !b.disabled) this.act(b.dataset.a, b);
    }
  }
  act(a, b) {
    if (a === 'open') this.openGift();
    else if (a === 'next') { if (this.s.wait.length) this.showGift(); else this.showSum(); }
    else if (a === 'close') this.closeCard();
    else if (a === 'move') { this.closeCard(); this.startCarry(); }
    else if (a.startsWith('food:')) this.buyFood(a.slice(5));
  }
  // a visitor, and its parcel
  showGift() {
    const c = this.card, w = this.s.wait[0]; if (!c || !w) return this.showSum();
    const i = c.got.length + 1, N = c.got.length + this.s.wait.length, C = D.COATS[w.coat], seen = this.s.seen[w.name];
    const S = this.sq(), q = S && S.list.find(x => x.name === w.name), hz = q && ((q.home && q.home.zone) || q.zone), home = hz && hz.name !== 'feeder' ? hz.name : '';
    const badge = w.coat === 'pinto' ? '<span class="sc-badge rare">Legendary</span>' : C.rare ? `<span class="sc-badge rare">${seen ? 'Rare' : 'Rare · new'}</span>` : !seen ? '<span class="sc-badge">New visitor</span>' : '';
    const desc = w.coat === 'pinto' ? 'The piebald squirrel herself' : `${C.label}${home && !C.night ? ' from ' + (/^(Main|South|Beckman|Bardeen)/.test(home) ? 'the ' : '') + home : ''}`;
    const times = seen ? ` · visit ${seen.n + 1}` : '';
    c.opened = false;
    c.el.innerHTML = `<div class="k">A gift from a visitor${N > 1 ? ` · ${i} of ${N}` : ''}</div>
      <div class="sc-who"><div class="sc-face">${face(w.coat)}</div><div><b>${esc(w.name)}</b><span>${esc(desc)}${times} · ${esc(this.ago(w.t))}</span>${badge}</div></div>
      <div class="sc-stage"><button class="sc-gift" data-a="open" aria-label="Open the gift">${PARCEL}</button></div>
      <div class="btns"><button class="gold" data-a="open">Open it${isTouch ? '' : ' <kbd>E</kbd>'}</button></div>`;
    try { const F = this.g.fun; F.sfx.tok(); } catch { /* quiet */ }
    if (C.rare && !seen) { try { this.g.music && this.g.music.stinger(w.coat === 'pinto' ? 'rare' : 'discover'); } catch { /* quiet */ } }
  }
  ago(t) {
    const m = (this.now() - t) / 6e4, c = D.chi(t);
    if (!(m > 1)) return 'just now';
    if (D.isNight(c.h) && m > 60 && m < 20 * 60) return c.h >= 20 ? 'last evening' : 'in the night';
    if (m < 60) return `${Math.round(m)} min ago`;
    if (m < 24 * 60) return `${plural(Math.round(m / 60), 'hour')} ago`;
    return `${plural(Math.round(m / 1440), 'day')} ago`;
  }
  openGift() {
    const c = this.card; if (!c || c.opened) return;
    const g = this.g, F = g.fun, f = this.s.f, now = this.now();
    const w = D.take(this.s, 0, now); if (!w) return this.showSum();
    c.opened = true; c.got.push(w);
    let gift = w.gift, html = '';
    if (gift.k === 'i' && F && F.shop && F.shop.owned(gift.id)) gift = { k: 'a', n: 40 };   // (bought it meanwhile: acorns instead)
    D.store(this.s); this.parcels(); this.food();
    const stage = c.el.querySelector('.sc-stage'), btn = c.el.querySelector('.btns button');
    stage.querySelector('.sc-gift').classList.add('open');
    if (gift.k === 'a') {
      c.acorns += gift.n;
      html = `<div class="sc-ic" style="--c:#ffd28a">${ACORN}</div><div class="nm big">+${gift.n}</div><div class="ln">${gift.n >= 20 ? 'A whole stash of acorns!' : 'Acorns, for you. Squirrel currency.'}</div>`;
      setTimeout(() => { try { F.award(gift.n, `from ${w.name}`, { noFx: true }); } catch { /* no fun layer */ } }, 260);
    } else if (gift.k === 't') {
      const t = D.TRINKET[gift.id], n = this.s.tr[t.id] || 1, tot = D.TRINKETS.filter(x => x.tier || this.s.tr[x.id]).length, have = D.TRINKETS.filter(x => this.s.tr[x.id]).length;
      c.trinkets++;
      html = `<div class="sc-ic" style="--c:${t.c}">${trinketSvg(t)}</div><div class="nm">${esc(t.name)}</div><div class="ln">${esc(t.line)}</div>
        <div class="nb2">${n === 1 ? `New trinket · ${have} of ${tot}` : `You have ${n} of these now`}</div>`;
      setTimeout(() => { try { n === 1 ? F.sfx.itemGet() : F.sfx.pickup(); } catch { /* quiet */ } }, 220);
    } else {
      const it = D.SPECIAL[gift.id];
      c.items++;
      try { F.shop.unlock(it.id, true); } catch { /* no shop */ }
      html = `<div class="sc-ic" style="--c:#ffb27a">${TRINKET_ICON}</div><div class="nm">${esc(it.name)}</div><div class="ln">${esc(it.line)}</div><div class="nb2">Unlocked in the Shop</div>`;
      setTimeout(() => { try { F.sfx.fanfare('gold'); } catch { /* quiet */ } }, 220);
    }
    try { F.sfx.sparkle(); } catch { /* quiet */ }
    try { if (f) F.fx.burst(gift.k === 'a' ? 'leaf' : 'spark', f.x, 0.4, f.z, gift.k === 'a' ? 8 : 16, { speed: 1.8, up: 1 }); } catch { /* no fx */ }
    setTimeout(() => {
      if (this.card !== c) return;
      const p = document.createElement('div'); p.className = 'sc-prize'; p.innerHTML = html; stage.appendChild(p);
    }, 230);
    const more = this.s.wait.length;
    btn.dataset.a = 'next'; btn.innerHTML = `${more ? 'Next gift' : 'All done'}${isTouch ? '' : ' <kbd>E</kbd>'}`;
    if (!more) this.collected();
  }
  // all opened (or the card closed with some opened): one 'collect' for them
  collected() {
    const c = this.card; if (!c || c.reported || !c.got.length) return;
    c.reported = true;
    bus.emit('sill', { phase: 'collect', n: c.got.length });
  }
  // the feeder itself: who came, what you got, the food and what you can fill it with
  showSum() {
    const c = this.card; if (!c) return;
    const s = this.s, F = D.FOOD[s.food.id], left = s.food.left, fun = this.g.fun, pts = fun ? fun.s.pts : 0, got = c.got;
    const faces = got.length ? `<div class="sc-faces">${got.slice(0, 8).map(w => `<i title="${esc(w.name)}">${face(w.coat)}</i>`).join('')}</div>` : '';
    const tot = [c.acorns && `${ACORN}+${c.acorns}`, c.trinkets && plural(c.trinkets, 'trinket'), c.items && plural(c.items, 'Shop present')].filter(Boolean).join(' · ');
    const head = got.length ? `<div class="k">Your feeder</div><h2>${got.length === 1 ? 'Gift collected' : 'All collected'}</h2>${faces}${tot ? `<div class="sc-tot">${tot}</div>` : ''}`
      : `<div class="k">Your feeder${s.f && s.f.place ? ' · near ' + esc(s.f.place) : ''}</div><h2>${left ? 'Waiting for visitors' : 'The tray is empty'}</h2>
         <div class="sc-p">${left ? 'Squirrels drop by about once an hour while there is food, and leave a gift each. Come back later and see who came.' : 'Fill it up and the squirrels will be back.'}</div>`;
    const recent = !got.length ? Object.keys(s.seen).length : 0;
    const menu = D.FOODS.map(x => {
      const same = x.id === s.food.id, full = same && left >= x.visits, cost = this.cost(x), poor = cost > pts;
      const what = full ? 'Full' : cost ? `${ACORN}${cost}${same ? ' · top up' : ''}` : same ? 'Free · top up' : 'Free';
      return `<button data-a="food:${x.id}" class="${same ? 'cur' : ''}" style="--c:${x.col}" ${full || poor ? 'disabled' : ''} title="${esc(x.line)}"><i></i><div><b>${esc(x.name)}</b><span>${what}</span></div></button>`;
    }).join('');
    c.el.innerHTML = `${head}
      <div class="sc-food"><div class="row"><b>${esc(F.name)}</b><span>${left ? `enough for ${plural(left, 'visit')}` : 'empty'}</span></div>
        <div class="sc-bar" style="--c:${F.col}"><i style="width:${(left / F.visits * 100).toFixed(0)}%"></i></div></div>
      <div class="sc-menu">${menu}</div>
      <div class="sc-note">${c.note || (recent && !got.length ? `${plural(recent, 'squirrel')} have visited so far. They are in your Passport.` : 'Better food brings rarer visitors and better gifts.')}</div>
      <div class="btns"><button class="ghost" data-a="move">Move it</button><button class="gold" data-a="close">Done${isTouch ? '' : ' <kbd>E</kbd>'}</button></div>`;
    this.collected();
  }
  // a fill costs the whole price for a new kind of food, the missing part for a top-up
  cost(x) { const s = this.s; return x.id === s.food.id ? Math.ceil(x.price * (x.visits - s.food.left) / x.visits) : x.price; }
  buyFood(id) {
    const c = this.card, x = D.FOOD[id], g = this.g, F = g.fun; if (!c || !x) return;
    const cost = this.cost(x);
    if (cost && !(F && F.spend(cost))) { try { F.sfx.wrong(); } catch { /* quiet */ } return; }
    D.refill(this.s, id, this.now()); D.store(this.s); this.food();
    c.note = `Filled with ${x.name.toLowerCase()}${x.price ? '' : ', on the house'}. ${x.line}`;
    try { F.sfx.pickup(); setTimeout(() => { try { F.sfx.sparkle(); } catch { /* quiet */ } }, 180); const f = this.s.f; if (f) F.fx.burst('leaf', f.x, TRAY + 0.3, f.z, 6, { speed: 1.2, up: 0.6 }); } catch { /* quiet */ }
    bus.emit('sill', { phase: 'refill', n: x.visits });
    this.showSum();
  }
  closeCard() {
    const c = this.card; if (!c) return;
    const g = this.g;
    this.collected();
    removeEventListener('keydown', this.keys, true);
    c.el.remove(); this.card = null; document.body.classList.remove('sill-open');
    if (c.modal) g.hud.modalOpen = false;
    try { if (g.state === 'play') g.input.showTouch(true); } catch { /* no touch */ }
  }

  // ------------------------------------------------------------------ the squirrels at the feeder
  guests() {
    const g = this.g, S = this.sq(), f = this.s.f;
    if (!S || !S.inited || !f || this.carry || !this.F) { if (this.gl.length) this.releaseGuests(); return; }
    const P = g.player.pos, cam = g.camera.position, d = Math.min(Math.hypot(P.x - f.x, P.z - f.z), Math.hypot(cam.x - f.x, cam.z - f.z));
    if (d > GUESTS_OUT || (g.interiors && g.interiors.inside)) { if (this.gl.length || this.looked) this.releaseGuests(); return; }
    if (d > GUESTS_IN || this.looked) return;
    this.looked = true;   // (once per approach: walk away past GUESTS_OUT and back for a new look)
    // the visitors whose gifts are waiting (latest first), else a couple of regulars having a snack while there's food
    const out = [], names = new Set();
    for (let i = this.s.wait.length - 1; i >= 0 && out.length < MAX_GUESTS; i--) { const w = this.s.wait[i]; if (!names.has(w.name)) { names.add(w.name); out.push(w); } }
    if (!out.length && this.s.food.left && (S.out || 0) > 0.3) {
      const reg = Object.entries(this.s.seen).filter(([n, v]) => v.coat !== 'flying' && v.coat !== 'pinto').sort((a, b) => b[1].n - a[1].n).slice(0, 2);
      for (const [name, v] of reg) out.push({ name, coat: v.coat });
    }
    const nap = !this.night();
    for (const w of out) { try { this.gl.push(S.addGuest({ name: w.name, coat: w.coat, feeder: this.F, nap: w.coat === 'flying' && nap })); } catch (e) { console.warn('sill: guest', e); } }
  }
  releaseGuests() { const S = this.sq(); try { if (S && S.releaseGuests) S.releaseGuests(); } catch (e) { console.warn('sill', e); } this.gl.length = 0; this.looked = false; if (this.F) for (const q of this.F.seats) q.by = null; }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    const g = this.g;
    if (!this.told) {   // once a page load, if anyone came while you were away
      this.told = true;
      if (this.s.f && this.s.wait.length) bus.emit('sill', { phase: 'visits', n: this.s.wait.length });
    }
    if ((this.simT -= dt) <= 0) { this.simT = 10; try { this.tick(); } catch (e) { console.warn('sill', e); } }
    if (g.state === 'play') this.playT = (this.playT || 0) + dt;
    if (this.carry) {   // carrying it: it shows where it would go, bobbing gently
      if ((this.carryT -= dt) <= 0) {
        this.carryT = 0.3; const p = this.findSpot(); this.carryOk = !!p;
        if (this.group) { this.group.visible = !!p; if (p) { this.group.position.set(p.x, 0, p.z); this.group.rotation.y = p.yaw; } }
      }
      if (this.group && this.group.visible) { const k = 0.96 + Math.sin(g.t * 5) * 0.03; this.group.scale.set(k, k, k); }
      return;
    }
    const f = this.s.f; if (!f || !this.group) return;
    const P = g.player.pos, d = Math.hypot(P.x - f.x, P.z - f.z);
    this.group.visible = d < SHOW;
    if (this.pop < 1) {   // springing up out of the grass when hung
      this.pop = Math.min(1, this.pop + dt * 2.2); const u = this.pop, k = 1 + Math.sin(u * Math.PI) * 0.25 * (1 - u);
      this.group.scale.set(k, u < 1 ? Math.min(1, u * 1.6) * k : 1, k); this.group.updateMatrixWorld(true);
    }
    if ((this.guestT -= dt) <= 0) { this.guestT = 0.5; this.guests(); }
    // a glint now and then over gifts waiting, when you are close enough to notice
    if (this.s.wait.length && d < 30 && !this.card && (this.sparkT -= dt) <= 0) {
      this.sparkT = 2.6;
      try { this.g.fun.fx.burst('spark', f.x, 0.35, f.z, 3, { speed: 0.5, up: 0.6, size: 0.25 }); } catch { /* no fx */ }
    }
    this.returnCard();
    if (this.card && d > 8) this.closeCard();   // (walked off)
  }
  // came back without the title's card (Continue, a link, a reload in play): a quiet heads-up, once
  returnCard() {
    const g = this.g, s = this.s;
    if (this.returned || this.titleShown || g.state !== 'play' || this.playT < 12 || !s.f) return;
    if (s.wait.length < 2) return;
    if ((g.guide && g.guide.run) || (g.fun && g.fun.busy()) || g.hud.modalOpen || this.card) return;
    const f = s.f; if (Math.hypot(g.player.pos.x - f.x, g.player.pos.z - f.z) < 60) { this.returned = true; return; }
    this.returned = true;
    try {
      g.social && g.social.card({ id: 'sill-back', kicker: 'Your feeder', title: `${plural(s.wait.length, 'visitor')} left gifts`, text: `Your feeder ${f.place ? 'near ' + esc(f.place) + ' ' : ''}has had company. Collect whenever you like.`,
        yes: 'Track it', no: 'Later', ttl: 12, onYes: () => this.track() });
    } catch { /* no social */ }
  }
  track() {
    const T = this.g.tracker; if (!T || !this.s.f) return;
    T.sel = 'sill'; T.t = 0;
    this.g.hud.toast('Tracking', 'Follow the compass to your feeder.', 2600);
  }
  trackLabel() { const n = this.s.wait.length; return this.s.f ? `Your feeder${n ? ` (${plural(n, 'gift')})` : ''}` : ''; }

  // ------------------------------------------------------------------ the title screen and the start picker (title.js)
  // where to stand: a few steps in front of the feeder, looking just past it (so it stands beside you, not behind you)
  spot() {
    const f = this.s.f; if (!f) return null;
    if (this.spot0) return this.spot0;
    const g = this.g; let at = null;
    for (const off of [true, false]) for (const da of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.14]) {   // off the paths first (no bikes)
      if (at) break;
      const a = f.yaw + da, x = f.x + Math.sin(a) * 2.9, z = f.z + Math.cos(a) * 2.9;
      let ok = true; try { ok = g.spawns.ok(x, z) && (!off || !g.surface || g.surface.road(x, z, -0.3) < 0); } catch { /* assume fine */ }
      if (ok) at = [x, z];
    }
    if (!at) { try { at = g.share ? g.share.stand(f.x + Math.sin(f.yaw) * 2.9, f.z + Math.cos(f.yaw) * 2.9) : null; } catch { at = null; } }
    if (!at) at = [f.x + Math.sin(f.yaw) * 2.9, f.z + Math.cos(f.yaw) * 2.9];
    const dx = f.x - at[0], dz = f.z - at[1];
    this.spot0 = { x: at[0], z: at[1], yaw: Math.atan2(dx, -dz) + 0.32, name: f.place || 'Your feeder', fx: f.x, fz: f.z };
    return this.spot0;
  }
  // the title card: only when someone left a gift
  titleInfo() {
    const s = this.s; if (!s.f || !s.wait.length) return null;
    this.titleShown = true;
    const n = s.wait.length, rare = s.wait.some(w => D.COATS[w.coat].rare), seen = new Set();
    const faces = s.wait.filter(w => !seen.has(w.name) && seen.add(w.name)).slice(0, 6).map(w => `<i>${face(w.coat)}</i>`).join('');
    return { kick: `Your feeder${s.f.place ? ' · near ' + s.f.place : ''}`, text: `${n === 1 ? 'A visitor' : n + ' visitors'} left you ${n === 1 ? 'a gift' : 'gifts'}.${rare ? ' Someone rare came by!' : ''}`,
      faces, play: 'Collect', sub: 'Start right by your feeder' };
  }
  // the picker's row
  pickInfo() {
    const s = this.s; if (!s.f) return null;
    const n = s.wait.length;
    return { name: s.f.place ? `Near ${s.f.place}` : 'On campus', line: n ? `${plural(n, 'gift')} waiting` : s.food.left ? 'Waiting for visitors' : 'The tray is empty',
      desc: n ? `${n === 1 ? 'A visitor' : n + ' visitors'} left you ${n === 1 ? 'a gift' : 'gifts'}. Start right by your feeder.` : 'Start right by your feeder and see who comes.' };
  }
  play() { const sp = this.spot(); if (!sp) { this.g.hud.startPlay(); return; } this.g.hud.startPlay(sp); this.arrived(); }
  arrived() { this.titleShown = true; this.returned = true; this.arrivedAt = performance.now(); }
  // the player came to collect (the title's Collect): other cards (the daily's) wait until the gifts are open, 25 s at most
  busy() { return !!this.card || !!this.carry || (this.arrivedAt != null && this.s.wait.length > 0 && performance.now() - this.arrivedAt < 25e3); }
  // the daily challenge's "Go there"
  spawn() { return this.spot(); }
  dailyHint() {
    const s = this.s; if (!s.f || s.wait.length) return '';
    if (!s.food.left) return 'Your feeder is empty: filling it counts.';
    return s.food.left >= D.FOOD[s.food.id].visits ? 'Nobody has come by yet today. Check back in an hour, or try a new food.' : '';
  }

  // ------------------------------------------------------------------ the passport
  passport() {
    const pp = this.g.passport; if (!pp || !pp.add) return;
    const self = this, sp = () => document.body.classList.contains('playing') && !(this.g.interiors && this.g.interiors.inside);   // (in the game, outdoors: the menu pauses it)
    const hangAct = (label) => ({ label, gold: !self.s.f, run: (pp) => { pp.g.hud.menu.close(); setTimeout(() => self.hangHere(), 60); } });
    pp.add({ id: 'feeder', title: 'Feeder visitors', short: 'Feeder', icon: FEEDER_ICON, ink: '#8a5a2b', count: false,
      total: () => { const S = self.sq(); return (S ? S.list.length : 0) + D.FLYERS.length + (self.s.seen['Pinto Bean'] ? 1 : 0); },
      done: () => Object.keys(self.s.seen).length,
      view(pp) {
        const s = self.s, f = s.f, F = D.FOOD[s.food.id];
        const items = Object.entries(s.seen).sort((a, b) => (b[1].d > a[1].d ? 1 : b[1].d < a[1].d ? -1 : 0)).map(([name, v]) => {
          const C = D.COATS[v.coat]; return { done: true, label: name, sub: `${C.label.replace('eastern ', '').replace('southern ', '')}${v.n > 1 ? ` · ${v.n} visits` : ''}`, ink: C.ink || '', date: v.d };
        });
        const coats = new Set(Object.values(s.seen).map(v => v.coat));
        if (!coats.has('black')) items.push({ done: false, label: 'Black squirrel', sub: 'loves dried corn' });
        if (!coats.has('flying')) items.push({ done: false, label: 'Night visitor', sub: 'comes only after dark' });
        const lead = `<div class="pp-notes" style="margin-bottom:14px"><div class="pp-note ${f ? 'on' : ''}">${f
          ? `<b>Your feeder${f.place ? ' · near ' + esc(f.place) : ''}</b>${s.wait.length ? `${plural(s.wait.length, 'gift')} waiting for you. ` : ''}${s.food.left ? `${esc(F.name)}, enough for ${plural(s.food.left, 'visit')}.` : 'The tray is empty: fill it at the feeder.'}<small>${s.stats.visits} visits · ${s.stats.acorns.toLocaleString()} acorns given</small>`
          : '<b>No feeder yet</b>Befriend a squirrel and hang a feeder on open ground. While you are away, squirrels come by and leave you gifts.'}</div></div>`;
        return { items, lead, actions: f ? [{ label: 'Track your feeder', gold: true, run: () => { pp.g.hud.menu.close(); self.track(); } }, sp(pp) && hangAct('Move it here')]
          : [sp(pp) && hangAct('Hang a feeder here')] };
      } });
    pp.add({ id: 'trinkets', title: 'Trinkets', short: 'Trinkets', icon: TRINKET_ICON, ink: '#9c6b1f', count: false,
      total: () => D.TRINKETS.filter(t => t.tier || self.s.tr[t.id]).length,
      done: () => D.TRINKETS.filter(t => self.s.tr[t.id]).length,
      view() {
        // the ones you have, then one slot per kind still to find ("9 more common"): the whole album, kept short
        const s = self.s, got = D.TRINKETS.filter(t => s.tr[t.id]), tier = ['secret', 'common', 'uncommon', 'rare'];
        const left = [1, 2, 3].map(k => [k, D.TRINKETS.filter(t => t.tier === k && !s.tr[t.id]).length]).filter(([, n]) => n);
        const html = `<div class="sl-tr">${got.map(t => `<div class="on" title="${esc(t.line)}"><i style="--c:${ink(t.c)}">${trinketSvg(t)}</i>${esc(t.name)}${s.tr[t.id] > 1 ? `<small>×${s.tr[t.id]}</small>` : ''}</div>`).join('')}${left.map(([k, n]) => `<div><i>?</i>${n} more ${tier[k]}</div>`).join('')}</div>`;
        return { html, extra: `<div class="pp-p">${s.f ? 'Your feeder\'s visitors bring them. Better food, rarer finds.' : 'Squirrels that visit your feeder bring these back from all over campus.'}</div>` };
      } });
  }
}
