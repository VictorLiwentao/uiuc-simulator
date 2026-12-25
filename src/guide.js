// Orientation: UIUC 100, fifteen credit hours, the first ten minutes. June (orient/june.js) stands ahead of wherever you
// start and waves you over; she puts you in the Illini Suit; you swing, within half a minute of starting; you climb a roof for a golden acorn and look out over campus; you
// win one game; and then a light goes up from the Observatory, and through its telescope is a first piece of glass. That is
// the first semester done (progress.js sees to that by itself), and the adviser and the compass take over from there.
//   · Learning by doing: each step is one thing to do, with a line in this device's controls on a small card that reads
//     like a text from June, and something for the compass to point at. Doing it any other way counts too (orient/rules.js).
//   · It never blocks play. Ignore it and it waits. It steps aside (and comes back) for races, games, dialogues, menus,
//     interiors and cannon flights, and for anything that appears where it sits. June only calls when you stand still.
//   · Who sees it: a first play on this browser with nothing done yet starts it. Returning players get one toast. Skip it and
//     June stays on the Main Quad and offers it again; so does Menu › Controls. Skipping earns no hours. Progress is saved
//     ('uiuc.guide': { v, st: run | done | skip, step, f: facts, told }), so a reload goes on where you were.
//   · Stats: bus 'guide' { step: 1-5, phase: 'show' | 'done' | 'skip' }, and { step: 0, phase: 'finish' } at the end.
// The rules are in orient/rules.js (npm run guide), what June says in orient/talk.js.
import * as THREE from 'three';
import { bus } from './bus.js';
import { isTouch } from './config.js';
import { say as K } from './input.js';
import { ACORN } from './fun/ui.js';
import { shortName } from './spawns.js';
import { onBuilt } from './gadgets/built.js';
import { SPOT } from './planets/index.js';
import { STEPS, FINISH, EVENTS, FAR, STUCK, fact, stepDone, migrate, juneSpot } from './orient/rules.js';
import { June } from './orient/june.js';
import { Gift } from './orient/gift.js';
import { GoldAcorn } from './orient/acorn.js';
import { Beam } from './orient/beam.js';
import { findRoof } from './orient/roof.js';
import { COM } from './gadgets/air.js';
import { Shot } from './orient/shot.js';
import { FACE } from './orient/face.js';
import * as SAY from './orient/talk.js';

const KEY = 'uiuc.guide', READ = 6;
const kb = (...k) => k.map(x => `<kbd>${x}</kbd>`).join('');
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const fmt = (d) => d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.max(5, Math.round(d / 5) * 5) + ' m';
const NO_AUTO = /[?&](noguide|snap)\b/.test(location.search);   // (tools/snap.mjs and ?noguide: never on its own)
const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.2L18.8 7.4"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M19 5h-8M19 5v8"/></svg>',
};

// ------------------------------------------------------------------------------------------- the steps on the card
// how(G): one line with this device's controls (G.slow: they have been at it a while, so it is put another way);
// target(G): { x, z, label } for the compass; fly(G): where the button takes you when it is far; pulse: the button to press;
// intro(G): what June says as the step begins, { lines, look: a point to show, npc: said to your face }
const CARD = {
  hello: { how: () => K(`${kb('W', 'A', 'S', 'D')} walk · mouse looks`, 'Left thumb walks · drag the right side to look'), target: (G) => ({ x: G.june.x, z: G.june.z, label: 'Meet June' }) },
  suit: { pulse: 'suit', how: () => K(`Press ${kb('R')}`, 'Tap <b>Suit</b>, just above your buttons') },
  roof: { pulse: 'swing', target: (G) => (!G.swung() ? null : G.roof ? { x: G.roof.x, z: G.roof.z, label: 'Get the golden acorn' } : { ...G.quad(), label: 'Find a roof by the Main Quad' }),
    fly: (G) => { const S = G.g.spawns, R = G.roof, p = R && S.settle(R.open[0], R.open[1], 12); S.travel(p ? { x: p[0], z: p[1], yaw: Math.atan2(R.x - p[0], p[1] - R.z), name: R.name ? shortName(R.name) : 'the golden acorn' } : S.find('Main Quad')); },
    how: (G) => (!G.suitOn() ? K(`Suit up first: ${kb('R')}`, 'Suit up first: tap <b>Suit</b>')
      : !G.swung() ? K(`Jump with ${kb('Space')}, then hold ${kb('Shift')}. Let go at the top`, 'Hold <b>Swing</b>. Let go at the top')
      : G.slow ? K(`Or jump ${kb('Space')} and hold ${kb('Shift')} to swing. Click a roof to fly at it`, 'Or tap <b>Jump</b> and hold <b>Swing</b>. <b>Launch</b> flies you at a roof')
        : K(`Hold ${kb('Shift')} and run straight at the wall. You run right up it`, 'Push the stick all the way, at the wall. You run right up')),
    intro: (G) => { const R = G.roof, n = R && R.name ? shortName(R.name) : '', here = G.june.dist < 14; return { lines: here ? SAY.ROOF(n, R && R.seen) : SAY.ROOF_CALL(n), look: R && R.seen ? { x: R.x, y: R.y + 1.2, z: R.z, zoom: 0.62 } : null, here }; } },
  game: { target: (G) => { const p = G.wallSpot(); return p && { ...p, label: 'Win the wall run at Lincoln Hall' }; }, fly: (G) => { G.g.fun.games.go('wall'); },
    how: (G) => (G.near(G.wallSpot(), 14) ? K(`Stand by the wall and press ${kb('E')}`, 'Stand by the wall and tap the hand')
      : G.farOff() ? K(`Your pocket cannon will get you there. ${kb('M')} opens the map`, 'Your pocket cannon will get you there') : 'Follow the compass. Any other game counts too'),
    intro: (G) => ({ lines: (G.s.f.won ? SAY.VIEW_WON : SAY.VIEW)(G.onRoof(), G.g.signs && G.g.signs.on ? () => G.raise() : null), view: G.onRoof() }) },
  glass: { target: (G) => ({ ...G.scopeSpot(), label: 'Follow the light to the telescope' }), fly: (G) => G.flyToScope(),
    how: (G) => (G.near(G.scopeSpot(), 16) ? K(`Press ${kb('E')} at the telescope`, 'Tap the hand at the telescope')
      : G.farOff() ? 'It\'s at the Observatory, south of the Quad. The cannon knows the way' : 'South, past Foellinger. The compass points right at it'),
    intro: (G) => ({ lines: G.late ? SAY.LIGHT_WON() : SAY.LIGHT(), look: { x: SPOT.x + 14, y: 70, z: SPOT.z - 11, zoom: 0.9, lift: 24 } }) },
};

const CSS = `
/* a text from June: her face, what she says, one line on how, and the way there. (Where it sits and what makes way for what:
   hudlayout.js; on a wide screen it has the goal's corner and the goal goes under it) */
#guide { display: none; position: absolute; right: calc(18px + var(--sar)); top: calc(70px + var(--sat)); width: calc(322px * var(--s)); text-align: left; font-family: var(--ui); color: #f4ead8; text-shadow: none; pointer-events: none; }
#guide.on { display: block; }
#guide .gc { position: relative; overflow: hidden; padding: 12px 14px 13px 12px; border-radius: 20px 6px 20px 20px; background: linear-gradient(180deg, rgba(20,37,67,.94), rgba(11,20,38,.92)); border: 1px solid rgba(244,234,216,.15); box-shadow: 0 14px 36px rgba(0,0,0,.36); opacity: 0; transform: translateX(28px) scale(.96); transform-origin: 100% 0; transition: opacity .28s ease, transform .5s cubic-bezier(.2,1.35,.4,1); }
#guide.vis .gc { opacity: 1; transform: none; }
#guide .gc::after { content: ''; position: absolute; top: 0; bottom: 0; left: -60%; width: 45%; pointer-events: none; opacity: 0; background: linear-gradient(100deg, transparent, rgba(255,226,170,.28) 45%, rgba(255,255,255,.4) 50%, rgba(255,226,170,.28) 55%, transparent); }
#guide .gc.done::after { animation: gdShine .9s ease-out .08s; }
@keyframes gdShine { 0% { left: -60%; opacity: 1; } 100% { left: 120%; opacity: 1; } }
#guide .gb { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 11px; align-items: start; }
#guide .gc.in .tt, #guide .gc.in .hw { animation: gdIn .45s cubic-bezier(.2,.9,.3,1) both; } #guide .gc.in .hw { animation-delay: .08s; }
@keyframes gdIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
#guide .ph { position: relative; width: calc(52px * var(--s)); height: calc(52px * var(--s)); border-radius: 50%; background: #ff5f05; box-shadow: 0 0 0 2px #ff7a2a; display: grid; place-items: center; font-size: 22px; }
#guide .ph img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; }
#guide .ph i { position: absolute; right: -4px; bottom: -4px; width: 46%; height: 46%; border-radius: 50%; background: var(--gold); color: #0d1a30; display: grid; place-items: center; transform: scale(0); transition: transform .45s cubic-bezier(.2,1.9,.4,1); }
#guide .ph svg { width: 74%; height: 74%; } #guide .gc.done .ph i { transform: scale(1); }
#guide .gk { display: flex; align-items: center; gap: 9px; font-size: calc(13px * var(--s)); font-weight: 800; color: #ffb27a; line-height: 1; }
#guide .dots { display: flex; gap: 4px; }
#guide .dots i { width: 6px; height: 6px; border-radius: 50%; background: rgba(244,234,216,.24); transition: background .35s; }
#guide .dots i.ok { background: var(--gold); } #guide .dots i.cur { background: #f4ead8; animation: gdDot 1.6s ease-in-out infinite; } #guide .dots i.pop { animation: gdDotPop .55s cubic-bezier(.2,1.8,.4,1); }
@keyframes gdDot { 50% { box-shadow: 0 0 0 3px rgba(244,234,216,.2); } }
@keyframes gdDotPop { 40% { transform: scale(1.9); box-shadow: 0 0 10px rgba(255,210,138,.9); } }
#guide .skip { pointer-events: none; margin: -9px -9px -9px auto; padding: 9px 10px; border-radius: 999px; font: 700 calc(12px * var(--s)) var(--ui); color: rgba(244,234,216,.66); transition: background .15s, color .15s; }
#guide.vis .skip { pointer-events: auto; }   /* (only while the card can be seen: an invisible Skip would end it by accident) */
#guide .skip kbd { font-size: .82em; } #guide .skip:hover { color: #f4ead8; background: rgba(244,234,216,.1); } #guide.fin .skip { visibility: hidden; }
#guide .tt { font-size: calc(16.5px * var(--s)); font-weight: 600; line-height: 1.28; margin-top: 7px; text-wrap: pretty; } #guide .gc.done .tt { color: #ffe2b0; }
#guide .hw { font-size: calc(14px * var(--s)); line-height: 1.5; margin-top: 10px; padding-top: 9px; border-top: 1px solid rgba(244,234,216,.13); color: rgba(244,234,216,.9); } #guide .hw:empty { display: none; }
#guide .hw b { color: #ffd28a; font-weight: 700; } #guide .hw .rw { display: inline-flex; align-items: center; gap: 4px; color: #ffd28a; font-weight: 800; } #guide .hw .rw .acorn { width: 1.15em; height: 1.15em; }
#guide .to { margin-top: 4px; font-size: calc(13px * var(--s)); font-weight: 700; color: #ffb27a; } #guide .to:empty { display: none; }
#guide .acts { display: flex; } #guide .acts kbd { color: inherit; border-color: rgba(13,26,48,.45); background: rgba(13,26,48,.1); }
#guide .acts button { pointer-events: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 42px; margin-top: 11px; padding: 8px 15px; border-radius: 999px; background: var(--gold); color: #0d1a30; font: 800 calc(14px * var(--s)) var(--ui); box-shadow: 0 6px 18px rgba(201,163,92,.3); transition: filter .15s; }
#guide.vis .acts button { pointer-events: auto; } #guide .acts button svg { width: 16px; height: 16px; } #guide .acts button:hover { filter: brightness(1.1); }
/* smaller looks, when there isn't room for all of it (hudlayout.js): slim is her words and the button, mini just her words */
#guide.slim .gk, #guide.slim .to { display: none; } #guide.slim .tt { margin-top: 0; } #guide.slim .gb { align-items: center; }
#guide.mini .gk, #guide.mini .hw, #guide.mini .to, #guide.mini .acts { display: none !important; }
#guide.mini .gc { padding: 8px 12px 8px 9px; } #guide.mini .gb { align-items: center; } #guide.mini .tt { margin-top: 0; font-size: calc(14.5px * var(--s)); } #guide.mini .ph { width: calc(30px * var(--s)); height: calc(30px * var(--s)); }
/* the card takes the place of the goal line and the next-quest hint while it's up (a quest you've taken keeps both) */
body.guide-goal #goal > .gk, body.guide-goal #goal > .gt, body.guide-goal #goal > .gd, body.guide-goal #fun-qhud { display: none; }
/* a first visit's first minutes (quiet): what nobody needs yet */
:is(#hint, #travel .ctx, #mini #speedo, #mini .clock, #mini .peers, #soc-tb, #mini, #compass, #fun-pts, #travel .dock, #ttravel, #tbtns .tb) { transition: opacity .6s, background .2s, color .2s, border-color .2s; }
body.gd-quiet :is(#hint, #travel .ctx, #mini .clock, #mini .peers, #soc-tb), body.gd-alone :is(#mini, #compass, #fun-pts, #travel .dock, #ttravel, #tbtns .tb:not(.lit)) { opacity: 0 !important; pointer-events: none !important; }
/* the button the step is about */
@keyframes gdCall { 50% { box-shadow: 0 0 0 4px rgba(255,210,138,.55), 0 0 20px rgba(255,210,138,.85); } }
body.guide-p-suit #travel .md[data-m="suit"], body.guide-p-suit #ttravel button[data-m="suit"] { animation: gdCall 1.2s ease-in-out infinite; opacity: 1; }
body.guide-p-swing #tweb .tw-swing { animation: gdCall 1.2s ease-in-out infinite; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  /* a little wider than the goal column (54vw) where the phone is wide enough, reaching left to just past the place name's column (160px) */
  #guide { width: max(54vw, min(calc(100vw - 176px), 280px)); }
  #guide .gc { padding: 9px 10px 10px 9px; border-radius: 16px 5px 16px 16px; } #guide .gb { column-gap: 9px; }
  #guide .ph { width: calc(36px * var(--s)); height: calc(36px * var(--s)); }
  #guide .gk { font-size: calc(12px * var(--s)); gap: 6px; } #guide .dots { gap: 3px; } #guide .dots i { width: 5px; height: 5px; } #guide .skip { font-size: calc(11.5px * var(--s)); padding: 9px 7px; }
  #guide .tt { font-size: calc(14px * var(--s)); margin-top: 6px; } #guide .hw { font-size: calc(12.5px * var(--s)); line-height: 1.42; margin-top: 8px; padding-top: 7px; } #guide .to { font-size: calc(12px * var(--s)); } #guide .acts button { min-height: 40px; margin-top: 9px; padding: 6px 13px; }
}
@media (prefers-reduced-motion: reduce) { #guide .gc, #guide .gc.in .tt, #guide .gc.in .hw { animation: none; transition: opacity .2s; transform: none; } }
`;

export class Guide {
  constructor(game) {
    this.g = game; this.run = false; this.i = 0; this.phase = 'step'; this.vis = false; this.t = 0; this.stepT = 0; this.slow = false;
    this.s = migrate(this.load()); this.june = null; this.roof = null; this.calmT = 0; this.ways = [1e9, 1e9, 1e9, 1e9];
    this.gift = new Gift(game.fun); this.acorn = new GoldAcorn(game.fun); this.beam = new Beam(game.fun); this.shot = new Shot(game);
    try { this.build(); } catch (e) { console.warn('guide: no card', e); this.el = null; }
    bus.on('play', (d) => { try { this.onPlay(d); } catch (e) { console.warn('guide', e); } });
    for (const ev of EVENTS) bus.on(ev, (d) => { const k = fact(ev, d); if (k) this.note(k); });
    bus.on('air', (d) => { if (d && d.mode === 'roof') this.note('roof'); else if (d && d.mode === 'swing' && this.run && !this.s.f.swung) { this.note('swung'); if (this.id === 'roof') { this.stepT = 0; this.slow = false; this.tgtT = 0; } } });
    bus.on('travel', () => this.moved());
    bus.on('space', (d) => { try { this.onSpace(d); } catch (e) { console.warn('guide', e); } });
    onBuilt(game, () => { this.stale = true; });   // (roofs and walls near you may be others now)
    game.activities.extra.push((P) => this.prompt(P));
    this.hookTracker();
    const held = game.hud.holdNews; game.hud.holdNews = () => this.quiet || !!(held && held());
  }
  load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  get id() { return STEPS[this.i] ? STEPS[this.i].id : ''; }
  // the signs over the games wait for the first roof, where June shows them to you: until then there is one thing to do
  // ... and on a first visit everything else waits as well: news, place names, tips, the other markers, half the buttons
  get quiet() { return !!this.first && this.plain; }
  swung() { return !!this.s.f.swung || this.i !== 2 || this.away; }   // (away: they went off without trying it. The acorn will do)
  get plain() { return this.run && (this.i < 3 || (this.i === 3 && !this.raised)); }
  raise() { if (this.raised) return; this.raised = true; this.g.signs.reveal(); }

  // ------------------------------------------------------------------ the card
  build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'guide'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="gc"><div class="gb"><div class="ph">${FACE ? `<img alt="" src="${FACE}">` : '<b>J</b>'}<i>${ICON.check}</i></div><div class="tx"><div class="gk"><b>June</b><span class="dots">${STEPS.map(() => '<i></i>').join('')}</span><button class="skip">Skip${K(' <kbd>Backspace</kbd>', '')}</button></div>
      <div class="tt"></div></div></div><div class="hw"></div><div class="to"></div><div class="acts"></div></div>`;
    this.g.hud.root.appendChild(el);
    this.$ = (s) => el.querySelector(s); this.txt = {};
    this.$('.skip').addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    // (a tap on the card's buttons mustn't also look around or walk: the touch zones are underneath)
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.stopPropagation(); });
  }
  render() {
    if (!this.el) return; const gc = this.$('.gc'), acts = this.$('.acts'), fin = this.phase === 'finish'; acts.innerHTML = '';
    gc.classList.remove('done'); gc.classList.remove('in'); void gc.offsetWidth; gc.classList.add('in');
    const b = this.flyBtn = document.createElement('button'); b.className = 'gold'; b.style.display = 'none';
    b.innerHTML = `${ICON.go}${fin ? 'Take me there' : 'Fly there'}${K(` ${kb('Enter')}`, '')}`;
    b.addEventListener('click', (e) => { e.stopPropagation(); this.press(); }); acts.appendChild(b);
    this.txt = {}; this.dots(); this.refresh();
    this.g.hud.layout.keep(this.el, READ);   // (something new to read: all of it for a few seconds, whoever else wants the room; on a phone it is one line after that)
  }
  // write only what changed (this runs a few times a second)
  set(sel, html) { if (this.txt[sel] === html) return; this.txt[sel] = html; const e = this.$(sel); if (e) e.innerHTML = html; }
  refresh() {
    if (!this.el || !this.run) return;
    const fin = this.phase === 'finish', done = this.phase !== 'step' && !fin, C = CARD[this.id], tg = fin || done ? null : this.tgt, next = fin && this.nextUp;
    this.set('.tt', done ? SAY.CHEER[this.id] : SAY.TEXT[fin ? 'fin' : this.id](this));
    this.set('.hw', fin ? (next ? `<b>${next.c.code}</b> ${next.spot.label || next.c.how}` : '') : done ? `<span class="rw">${ACORN}+${STEPS[this.i].reward}</span>` : C.how(this));
    const at = fin && next ? next.spot : tg, P = this.g.player.pos, far = at ? Math.hypot(at.x - P.x, at.z - P.z) : 0;
    this.set('.to', at ? `${fmt(far)} away` : '');
    if (this.flyBtn) this.flyBtn.style.display = !done && far > FAR && (fin || C.fly) ? '' : 'none';
  }
  dots() { if (this.el) this.el.querySelectorAll('.dots i').forEach((d, k) => { d.classList.toggle('ok', k < this.i || this.phase !== 'step' && k === this.i || this.phase === 'finish'); d.classList.toggle('cur', k === this.i && this.phase === 'step'); }); }
  // (up on a roof there is no room for the cannon: down first, to where you last stood on open ground a few steps before the
  // wall; ways: the last two such places, ten metres apart)
  down() { const g = this.g, P = g.player.pos; if (P.y < 2.5) return; const w = this.ways, f = this.near({ x: w[0], z: w[1] }, 90) ? w : this.roof && this.near(this.roof, 45) ? this.roof.open : [P.x, P.z], p = g.spawns.settle(f[0], f[1], 40), y = g.rig.yaw, A = g.gadgets && g.gadgets.air;
    if (A && A.active) { A.com.set(p[0], COM, p[1]); A.vel.set(0, 0, 0); A.toGround(); }   // (up there the suit holds you, and would take you back)
    g.sim.tp(p[0], p[1], y); g.camera.position.set(p[0] - Math.sin(y) * 4, 2.4, p[1] + Math.cos(y) * 4); }   // (the camera too: it would come down through the building)
  // the card's buttons by key: on a laptop the mouse is looking around while you play, so there is nothing to click with
  // (Enter as on every card that asks: social/index.js asks here first; Backspace as in every game's Quit)
  enterKey() { const b = this.flyBtn; if (!this.vis || !b || b.style.display === 'none' || this.g.hud.layout.waiting(this.el)) return false; this.press(); return true; }
  press() { this.down(); if (this.phase === 'finish') { const n = this.nextUp; this.finT = 0.2; if (n) this.g.degree.go(n.c); } else if (CARD[this.id].fly) CARD[this.id].fly(this); }

  // ------------------------------------------------------------------ who sees it
  onPlay() {
    const s = this.s; if (!this.june) this.june = new June(this.g.fun); if (this.run) return;
    if (s.st === 'run') { this.begin(s.step || 0, 1.2, true, s.first); return; }   // a reload, or a replay chosen on the title
    if (s.st) return;                                                      // finished or skipped
    if (this.g.social && this.g.social.room.meet > 0) return;              // (here for a friend: they show you round. June asks another day)
    if (this.fresh() && !NO_AUTO) { this.begin(0, 0.5, false, 1); return; }          // nothing done yet on this browser
    if (!s.offered) {   // a returning player: one small offer
      s.offered = true; this.save();
      if (!NO_AUTO) setTimeout(() => { if (!this.run && this.g.state === 'play') this.g.hud.toast('New: Orientation', 'Fifteen credit hours in ten minutes. Find June on the Main Quad, or start it from Menu › Controls.', 7000, { ambient: true }); }, 7000);
    }
  }
  // nothing done on this browser yet (a cleared stats id alone doesn't make an old hand new)
  fresh() {
    const g = this.g, f = g.fun, A = g.activities;
    return !(f && f.s && (f.s.earned > 0 || Object.keys(f.s.quests || {}).length)) && !(A && A.state && A.state.done && Object.keys(A.state.done).length) && !(g.collect && g.collect.count());
  }
  begin(i, delay = 0, again = false, first = 0) {
    this.first = first; if (first) this.s.first = 1; else delete this.s.first;
    if (!this.june) this.june = new June(this.g.fun);
    if (!again) { this.s.f = {}; this.s.told = i; for (let k = 0; k < i; k++) this.s.f[['met', 'suit', 'roof', 'won', 'glass'][k]] = 1; }
    this.raised = (this.s.told ?? -1) >= 3; this.run = true; this.i = Math.max(0, Math.min(STEPS.length - 1, i | 0)); this.startT = delay; this.had = this.pieces();
    this.s.st = 'run'; this.s.step = this.i; this.save();
    if (this.el) { this.el.classList.remove('fin'); this.el.classList.add('on'); }
    this.enter(); if (stepDone(this.i, this.s.f)) { this.phase = 'done'; this.doneT = 0.2; this.shown = true; }   // (a reload just before June's goodbye)
    this.render();
  }
  // a step starts
  enter() {
    this.phase = 'step'; this.shown = false; this.tgt = null; this.tgtT = 0; this.took = false; this.stepT = 0; this.slow = false; this.away = false; this.roof = null; this.acorn.hide();
    if (this.id === 'hello') this.placed = false; else { this.june.setMark(null); this.june.calls = false; }
    if (this.id === 'roof') { this.findRoof(); this.away = !this.swingable(); }
    this.beam.set(this.id === 'glass');
  }
  // replay from Menu › Controls (or the title's Controls tab: it starts when you play), or from June herself
  replay() {
    const g = this.g, h = g.hud; if (this.run) this.stop();
    Object.assign(this.s, { st: 'run', step: 0, f: {}, told: -1, offered: true }); this.save();
    if (h._menu && h._menu.isOpen) h._menu.close();
    if (g.state === 'title') { h.startPlay(); return; }   // (the play event starts it)
    this.begin(0, 0.4);
  }
  skip() {
    if (!this.run) return;
    bus.emit('guide', { step: this.i + 1, phase: 'skip' }); this.s.st = 'skip'; this.save(); this.stop();
    this.g.fun.sfx.tick(); this.g.hud.toast('Orientation', 'Skipped. June will be on the Main Quad if you change your mind.', 4600);
  }
  stop() {
    this.run = false; this.phase = 'step'; this.tgt = null; this.flyBtn = null; this.setVis(false); if (this.el) this.el.classList.remove('on');
    this.acorn.hide(); this.beam.set(false); this.gift.gone(); if (this.june) { this.june.setMark(null); this.june.calls = false; }
    this.bodyClass(false); this.giveCompass();
  }

  // ------------------------------------------------------------------ progress
  // something was done (rules.js says what counts): kept, whichever step is up
  note(k) { if (!this.run || this.phase === 'finish' || this.s.f[k]) return; this.s.f[k] = 1; this.save(); }
  complete() {
    const S = STEPS[this.i]; if (!this.shown) this.showEvent();
    this.phase = 'done'; this.doneT = { glass: 0.3, hello: 0.8, suit: 1.2 }[this.id] || 1.9; bus.emit('guide', { step: this.i + 1, phase: 'done' });
    this.s.step = this.i + 1; this.save(); this.tgt = null; this.giveCompass();
    if (this.id === 'roof') this.acorn.take();
    this.g.fun.award(S.reward, 'Orientation'); this.chime();
    this.june.setMark(null); this.june.calls = false; this.beam.set(this.id === 'glass' && !this.s.f.glass);
    this.dots(); this.refresh(); if (this.vis) this.popDone(); else this.popLater = true;
  }
  next() {
    if (this.i + 1 >= STEPS.length) { this.phase = 'bye'; return; }
    this.i++; if (this.id === 'game') this.late = !!this.s.f.won;   // (won something on the way up: June still wants to show you the view)
    this.enter(); this.render();
  }
  finish() {
    const g = this.g, f = g.fun, P = g.player.pos;
    this.phase = 'finish'; this.finT = 14; this.tgt = null; this.beam.set(false); if (this.el) this.el.classList.add('fin');
    Object.assign(this.s, { st: 'done', step: STEPS.length }); this.save();
    f.award(FINISH, 'Orientation'); f.sfx.fanfare('gold'); if (f.fx.confetti) f.fx.confetti(P.x, P.y + 1.5, P.z, 80);
    bus.emit('guide', { step: 0, phase: 'finish' });
    // the adviser has the compass from here: his first suggestion, unless you were following something yourself
    this.giveCompass(true); try { g.degree.check(true); this.nextUp = g.degree.next().find(o => o.spot) || null; } catch { this.nextUp = null; }
    this.june.waveT = 2; this.render();
  }
  popDone() {
    this.popLater = false; if (!this.el) return; const gc = this.$('.gc'); gc.classList.remove('done'); void gc.offsetWidth; gc.classList.add('done');
    const dot = this.el.querySelectorAll('.dots i')[this.i]; if (dot) { dot.classList.remove('pop'); void dot.offsetWidth; dot.classList.add('pop'); }
  }
  showEvent() { this.shown = true; bus.emit('guide', { step: this.i + 1, phase: 'show' }); }
  // a bright three-note chime (the acorns add their clink), and a soft rising pop as a new text comes in
  chime() { const x = this.g.fun.sfx; [79, 84, 88].forEach((m, k) => x.tone(hz(m), k * 0.075, 0.3, 'triangle', 0.07)); x.tone(hz(91), 0.22, 0.6, 'sine', 0.035, 0.01); }
  ping() { const x = this.g.fun.sfx; x.tone(hz(76), 0, 0.12, 'sine', 0.04); x.tone(hz(83), 0.06, 0.16, 'sine', 0.035); }

  // ------------------------------------------------------------------ June
  // where she waits for you: ahead of you, on a walk, in plain sight (rules.js); a pace away if there is no better place
  meet() {
    const g = this.g, S = g.spawns, P = g.player.pos, yaw = g.rig.yaw; this.placed = true; this.metAt = { x: P.x, z: P.z }; this.stale = false;
    const p = juneSpot(P, yaw, { can: (x, z) => S.ok(x, z) && S.under(x, z) < 90, under: (x, z) => S.under(x, z), clear: (x, z) => S.clearLine(P.x, P.z, x, z) }) || { x: P.x + Math.sin(yaw) * 3.4, z: P.z - Math.cos(yaw) * 3.4 };
    this.june.place(p.x, p.z, Math.atan2(P.x - p.x, P.z - p.z)); this.june.setMark('!'); this.june.calls = true;
    const G = g.gadgets; if (G && !G.suit.on) G.suit.prepare(g.player.char);   // (it goes on in a few seconds)
  }
  // the player went somewhere at once (cannon, map, a door): she is there already
  moved() { if (this.run && this.id === 'hello' && this.phase === 'step') this.placed = false; else if (this.run && this.id === 'roof' && this.phase === 'step') this.stale = true; }
  who(here) { return here ? { name: 'June', role: 'Orientation leader', voice: 5, npc: this.june } : { name: 'June', role: 'on the phone', voice: 5 }; }
  hello() {
    const suited = this.suitOn(); this.june.waveT = 0; this.june.calls = false;
    this.g.fun.dlg.open(this.who(true), suited ? SAY.HELLO_SUITED() : SAY.HELLO(), () => {
      if (!this.run) return; this.note('met'); if (suited) { this.note('suit'); return; }
      this.gift.give(this.june, () => { this.g.fun.sfx.itemGet(); if (this.run && this.g.gadgets) this.g.gadgets.setSuit(true); });   // (straight on: the step after is only there for whoever is busy with something else)
    });
  }
  prompt(P) {
    const J = this.june, g = this.g; if (!J || g.state !== 'play' || g.indoors || P.y > 1.5 || J.obj.visible === false) return null;
    const d = Math.hypot(P.x - J.x, P.z - J.z); return d < 2.7 ? { d, label: 'Talk to June', onInteract: () => this.talk() } : null;
  }
  talk() {
    const D = this.g.fun.dlg, w = this.who(true);
    if (this.run && this.phase === 'step') { if (this.id === 'hello') this.hello(); else D.open(w, SAY.REMIND[this.id]()); return; }
    if (this.run) return;
    if (this.s.st === 'done') { const n = this.said = ((this.said ?? -1) + 1) % SAY.AFTER.length; D.open(w, SAY.AFTER[n]); return; }
    D.open(w, [{ text: SAY.OFFER(), choices: [{ label: 'Sign me up', fn: () => { this.replay(); this.placed = true; this.june.setMark('!'); this.startT = 0; setTimeout(() => this.run && this.hello(), 60); } }, { label: 'Maybe later', fn: () => D.open(w, SAY.LATER()) }] }]);
  }
  // what June says as a step begins, with something to look at while she says it
  intro() {
    const I = CARD[this.id].intro(this); this.s.told = this.i; this.save(); const D = this.g.fun.dlg;
    if (!I.here && !I.look && !I.view) this.ping(); this.g.hud.noBanner(); if (I.view) this.shot.view(this.wallSpot()); else if (I.look) this.shot.look(I.look);
    D.open(this.shot.on ? { ...this.who(I.here), npc: undefined } : this.who(I.here), I.lines, () => { this.shot.end(); if (this.id === 'game') this.raised = true; });
  }
  bye() {
    const J = this.june, here = Math.hypot(J.x - this.g.player.pos.x, J.z - this.g.player.pos.z) < 7;
    this.g.fun.dlg.open(this.who(here), here ? SAY.BYE() : SAY.BYE_CALL(), () => { if (this.run) this.finish(); });
  }
  // through the telescope and back: she is standing there when you take your eye off it
  onSpace(d) {
    if (!this.run) return; const g = this.g, P = g.player.pos;
    if (d.on) {
      let b = null, bs = 1e9; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = P.x + Math.sin(a) * 2.3, z = P.z - Math.cos(a) * 2.3, s = Math.abs(Math.hypot(x - SPOT.x, z - SPOT.z) - 2.6); if (s < bs && g.spawns.ok(x, z)) { bs = s; b = [x, z]; } }
      if (b) this.june.place(b[0], b[1], Math.atan2(P.x - b[0], P.z - b[1]));
      if (this.had && this.id === 'glass') this.note('glass');   // (a replay by someone who has pieces already: a look is enough)
      if (d.world === 'quad' && !this.pieces()) setTimeout(() => { const W = g.fun.planets.W; if (g.space && W && !W.guide) W.show('morning'); }, 60);   // (the easiest one, if you haven't picked another)
    } else if (this.phase === 'step' && this.id === 'glass') this.shown = true;
  }
  pieces() { const w = (this.g.fun.s.worlds || {}).quad; return Object.keys((w && w.got) || {}).length; }

  // ------------------------------------------------------------------ places
  suitOn() { const G = this.g.gadgets; return !!(G && G.suit.on); }
  onRoof() { const g = this.g, P = g.player, A = g.gadgets && g.gadgets.air; return !!(A && A.mode === 'roof') || (P.onGround && P.pos.y > 5 && !g.indoors && !(g.interiors && g.interiors.inside)); }
  // is there anything here to swing from, some way round? (By the State Farm Center there is only parking)
  swingable() {
    const g = this.g, A = g.gadgets && g.gadgets.air; if (!A || !A.sky) return false; const P = g.player.pos, c = new THREE.Vector3(P.x, P.y + 4, P.z), v = new THREE.Vector3(), f = new THREE.Vector3();
    for (let k = 0; k < 4; k++) { const a = g.rig.yaw + k * Math.PI / 2; if (g.gadgets.findAnchor(A.sky, g.trees, c, v, f.set(Math.sin(a), 0, -Math.cos(a)), null, 1, 0)) return true; }
    return false;
  }
  near(t, r) { if (!t) return false; const P = this.g.player.pos; return Math.hypot(t.x - P.x, t.z - P.z) < r; }
  farOff() { return !!this.tgt && !this.near(this.tgt, FAR); }
  wallSpot() { const d = this.g.fun.wall && this.g.fun.wall.doors[0]; return d ? { x: d.spot.x, z: d.spot.z } : null; }
  quad() { const s = this.g.spawns.find('Main Quad'); return { x: s.x, z: s.z }; }
  scopeSpot() { return { x: SPOT.x, z: SPOT.z }; }
  flyToScope() { const S = this.g.spawns, p = S.settle(SPOT.x - 7, SPOT.z - 7, 9); S.travel({ x: p[0], z: p[1], yaw: Math.atan2(SPOT.x - p[0], p[1] - SPOT.z), name: 'the Observatory' }); }
  findRoof() {
    const g = this.g, P = g.player.pos; this.stale = false; this.roofAt = { x: P.x, z: P.z };
    this.roof = findRoof(g, P, g.rig.yaw); if (this.roof) this.acorn.show(this.roof); else this.acorn.hide(); this.took = false;
  }

  // ------------------------------------------------------------------ the compass
  hookTracker() {
    const T = this.g.tracker; if (!T || !T.defs) return;
    T.defs.unshift(['guide', () => (this.tgt ? this.tgt.label : ''), () => (this.tgt ? [this.tgt.x, this.tgt.z] : null)]);
  }
  takeCompass() {
    const T = this.g.tracker, f = this.g.fun; if (!T || T.sel === 'guide' || this.took) return;
    this.took = true;   // (once per target: a T press of your own afterwards sticks)
    if (f && (f.quests.active || f.races.run || f.golf.round)) return;   // (what you're doing keeps the compass)
    this.prevSel = T.sel; T.sel = 'guide'; T.t = 0;
  }
  giveCompass(over) {
    const T = this.g.tracker, f = this.g.fun; if (!T || (T.sel !== 'guide' && !over)) return;
    T.sel = f && f.goal && f.goal() && (f.quests.active || !over) ? 'fun' : over || this.prevSel === 'guide' ? null : this.prevSel; T.t = 0;
  }

  // ------------------------------------------------------------------ per frame
  // what makes it step aside: something else owns the screen or the controls
  busy() {
    const g = this.g, h = g.hud, f = g.fun, G = g.gadgets, A = g.activities;
    if (g.state !== 'play' || h.root.classList.contains('hidden') || h.modalOpen || (h._menu && h._menu.isOpen) || (g.title && g.title.isOpen)) return true;
    if ((g.interiors && g.interiors.inside) || g.indoors || (G && G.cannon && G.cannon.busy)) return true;
    if (f.dlg.on || f.busy() || f.hands() || (this.g.share && this.g.share.bringing)) return true;   // (bringing: a friend's link is opening its game)
    return !!(A && (A.chimeUI || A.pp)) || !!document.querySelector('.fun-card');
  }
  // June talks only when it's a good moment: feet on something, nearly still (or running about up there for a while), and
  // nothing else being said
  calm(dt) {
    const g = this.g, P = g.player, A = g.gadgets && g.gadgets.air, ok = P.onGround && !P.boarding && (!A || !A.mode || A.mode === 'roof') && !(g.gadgets && g.gadgets.tf && g.gadgets.tf.busy) && !g.fun.splashing() && !this.gift.m;
    this.calmT = ok ? this.calmT + dt * (P.speed < 1.5 ? 1 : 0.12) : 0; return this.calmT > 0.55;
  }
  update(dt) {
    const g = this.g, J = this.june; if (J && g.state !== 'title' && g.state !== 'pick') this.stand(dt, J);
    const quiet = this.quiet && g.state !== 'title'; this.hush(quiet && !!J);
    if (quiet !== this._quiet) { this._quiet = quiet; document.body.classList.toggle('gd-quiet', quiet); }
    // (before you have met her there is June, her card and the menu. The map and the rest are back if you go astray)
    { const P = g.player, alone = quiet && this.id === 'hello' && this.phase === 'step' && !this.slow && (!this.placed || J.dist < 16) && !P.riding && !P.boarding && !this.suitOn() && !g.indoors; if (alone !== this._alone) { this._alone = alone; document.body.classList.toggle('gd-alone', alone); } }
    this.gift.update(dt); this.acorn.update(dt); this.beam.update(dt); this.shot.update(dt);
    if (!this.run || !this.el) return;
    { const P = g.player, D = g.fun.dlg; if (D.on && D.speaker.npc === J && J && !g.gadgets.air.mode && !P.riding && !P.boarding) { P.speed = 0; P.char.pose(0, 0, this.t); } }   // (you walked up to her: stand still while she talks, not in mid stride)
    this.t += dt; let busy = false; try { busy = this.busy(); } catch { busy = true; }
    if (this.startT > 0) { if (!busy) this.startT -= dt; busy = true; }   // (a breath after you start playing)
    if (busy !== this.wasBusy) { this.wasBusy = busy; this.el.classList.toggle('on', !busy); }
    if (!busy && this.phase === 'step') { if (this.id === 'suit' && this.suitOn()) this.note('suit'); if (this.id === 'roof' && this.onRoof()) this.note('roof'); }
    const step = this.phase === 'step';
    if ((this.tgtT -= dt) <= 0) {
      this.tgtT = 0.3; const C = CARD[this.id], P = g.player.pos, w = this.ways;
      if (this.id === 'roof' && !this.s.f.swung && !this.away && (this.stepT > 25 || !busy && this.roofAt && Math.hypot(P.x - this.roofAt.x, P.z - this.roofAt.z) > 45)) this.away = true;
      if (!busy && P.y < 1 && g.player.onGround && Math.hypot(P.x - w[2], P.z - w[3]) > 10) { w[0] = Math.abs(w[2]) < 1e4 ? w[2] : P.x; w[1] = Math.abs(w[3]) < 1e4 ? w[3] : P.z; w[2] = P.x; w[3] = P.z; }
      if (step && this.id === 'roof' && !busy && !this.onRoof() && P.y < 2 && (this.stale || !this.roof || Math.hypot(P.x - this.roofAt.x, P.z - this.roofAt.z) > 150)) this.findRoof();
      const t = this.tgt = step && C.target && (this.id !== 'hello' || this.placed) ? C.target(this) : null;
      if (t && !busy) this.takeCompass(); else if (!t) this.giveCompass();
    }
    this.setVis(!busy && this.phase !== 'bye');
    const vis = !busy && !g.hud.layout.waiting(this.el);   // (can you see it, or is it waiting for something to pass?)
    this.bodyClass(!busy);
    if (vis && this.vis && this.phase !== 'finish' && g.input.wasPressed('Backspace')) { this.skip(); return; }
    if ((this.refT = (this.refT || 0) - dt) <= 0) { this.refT = 0.2; this.refresh(); }
    if (this.phase === 'finish') { if ((this.finT -= vis ? dt : dt * 0.2) <= 0) this.end(); return; }
    if (busy) { this.calmT = 0; return; }
    const calm = this.calm(dt);
    if (this.phase === 'bye') { if (calm) this.bye(); return; }
    // done the moment you do it, seen or not
    if (step && stepDone(this.i, this.s.f) && !(this.late && this.id === 'game' && this.s.told < this.i && (this.stepT += dt) < 6)) { this.complete(); return; }
    if (step) {
      const P = g.player; if (this.id === 'hello' && this.placed && J.dist < 3.3 && P.onGround && !P.boarding && !g.fun.splashing()) { this.hello(); return; }
      // (the view is from a roof: if you have jumped off again, she gives you a moment to be up on one)
      const wait = this.id === 'game' && !this.onRoof() && this.suitOn() && (this.upT = (this.upT || 0) + dt) < 12;
      if (CARD[this.id].intro && this.s.told < this.i && calm && this.swung() && !wait) { this.intro(); return; }
      if (vis && !this.shown) { this.showEvent(); this.ping(); }
      if (vis) { this.stepT += dt; if (!this.slow && this.stepT > (this.id === 'roof' ? 25 : STUCK)) { this.slow = true; this.refresh(); g.hud.layout.keep(this.el, READ); } }
    } else if ((this.doneT -= dt) <= 0) this.next();
  }
  // June herself: at her place by the arrival spot, by the telescope, or home on the Main Quad once nobody can see her go
  stand(dt, J) {
    const g = this.g, P = g.player.pos;
    if (this.run && this.id === 'hello' && this.phase === 'step') {
      const out = !g.arriving && !g.indoors && !(g.interiors && g.interiors.inside) && P.y < 2 && g.state === 'play';
      let again = !this.placed || Math.hypot(P.x - J.x, P.z - J.z) > 130;
      if (out && !again && this.stale) { this.stale = false; again = !g.spawns.clearLine(P.x, P.z, J.x + (P.x - J.x) * 0.2, J.z + (P.z - J.z) * 0.2); }   // (a wall has been built between you)
      if (out && again) this.meet();
    } else if (!(this.run && (this.phase !== 'step' || this.id === 'glass' && this.near(this.scopeSpot(), 40))) && J.dist > 112 && !J.isHome()) J.home();
    J.frame(dt, P);
  }
  end() { this.run = false; this.setVis(false); this.bodyClass(false); setTimeout(() => { if (!this.run && this.el) this.el.classList.remove('on'); }, 400); }
  // the markers over other people and games, the race pads and the Block I tokens: out of sight while it is quiet
  hush(on) {
    const S = this.g.scene, C = this.g.collect; if (!on && !this.hid) return;
    if (!on) { for (const o of this.hid) if (o._hushed) { o._hushed = false; o.visible = true; } this.hid = null; return; }
    if (!this.hid || this.hidN !== S.children.length) { this.hidN = S.children.length; const was = this.hid || []; this.hid = S.children.filter(o => /^(fun-marker|fun-pad|blocki)$/.test(o.name) && o !== this.june.marker); if (C && C.rings) this.hid.push(C.rings); for (const o of was) if (!this.hid.includes(o)) this.hid.push(o); }
    for (const o of this.hid) if (o.visible) { o.visible = false; o._hushed = true; }
  }
  setVis(v) {
    if (v === this.vis || !this.el) return; this.vis = v; if (v) void this.el.offsetWidth;   // (it may have just been displayed: let it start from hidden, so it slides in)
    this.el.classList.toggle('vis', v); if (v && this.popLater && this.phase === 'done') setTimeout(() => this.popDone(), 250);
  }
  bodyClass(on) {
    const B = document.body.classList, f = this.g.fun, goal = on && this.run && !f.quests.active, p0 = on && this.vis && this.phase === 'step' ? (CARD[this.id] || {}).pulse : null;
    if (goal !== this._goal) { this._goal = goal; B.toggle('guide-goal', goal); }
    const p = p0 === 'swing' ? (this.suitOn() ? (this.slow ? 'swing' : null) : 'suit') : p0 || null;
    if (p !== this._pulse) { if (this._pulse) B.remove('guide-p-' + this._pulse); if (p) B.add('guide-p-' + p); this._pulse = p; }
  }
}
