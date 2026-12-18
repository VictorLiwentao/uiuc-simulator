// The guided start: a short, skippable tour that gets a first-time player to the fun in about four minutes. Five steps,
// one at a time, on a card that takes the place of the goal line (top right): look around and walk, put on the Illini
// Suit, swing, fast travel by pocket cannon (the paraglider brings you in), then pick your fun: a quest, a ring race, a
// Block I token or the squirrels. Each step is one line with this device's controls, a compass target when there is
// somewhere to go, then a check mark, a few acorns and a chime. The finish is a splash, acorns and the Passport (J).
//   · It never blocks play. Ignore it and it waits. It steps aside (and comes back) for races, quests on a timer,
//     dialogues, menus, interiors and cannon flights, and for anything that appears where it sits: a place banner, a
//     toast, the suit's own hints. The suit's controls card and the travel dock's tips keep teaching the details; the
//     guide sets the goal and points at the right button.
//   · Who sees it: a first play on this browser with nothing done yet starts it. Returning players get one toast that
//     points at Menu › Controls, where anyone can replay it. Progress is saved ('uiuc.guide'), so a reload resumes.
//   · Stats: bus 'guide' { step: 1-5, phase: 'show' | 'done' | 'skip' }, and { step: 0, phase: 'finish' } at the end.
// New steps or new kinds of fun plug into STEPS and FUN below; nothing else needs to change.
import { bus } from './bus.js';
import { isTouch } from './config.js';
import { ACORN } from './fun/ui.js';
import { COURSES, MODES, modeOf } from './fun/races.js';
import { shortName } from './spawns.js';

const KEY = 'uiuc.guide';
const K = (desk, touch) => isTouch ? touch : desk;
const kb = (...k) => k.map(x => `<kbd>${x}</kbd>`).join('');
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const fmt = (d) => d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.max(5, Math.round(d / 5) * 5) + ' m';
const NO_AUTO = /[?&](noguide|snap)\b/.test(location.search);   // (tools/snap.mjs and ?noguide: never on its own)

// the cannon step flies somewhere big: the first of these at least 400 m from where you are
const DEST = ['Memorial Stadium', 'Main Library', 'State Farm Center', 'Grainger Engineering Library'];
const ICON = {
  ring: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><ellipse cx="12" cy="12" rx="5.5" ry="8.5"/></svg>',
  nut: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4zM3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.2L18.8 7.4"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M19 5h-8M19 5v8"/></svg>',
};

// ------------------------------------------------------------------------------------------- step 5: pick your fun
// id, chip name, icon, where it is now (G => { x, z, label, fly } or null), and the events that count as doing it
const FUN = [
  { id: 'quest', name: 'Quest', icon: '!', where: (G) => G.questSpot(), ev: [['quest']] },
  { id: 'race', name: 'Race', icon: ICON.ring, where: (G) => G.raceSpot(), ev: [['race', (d) => d.phase === 'start']] },
  { id: 'blocki', name: 'Block I', icon: 'I', where: (G) => G.blockSpot(), ev: [['collect']] },
  { id: 'squirrel', name: 'Squirrels', icon: ICON.nut, where: (G) => G.squirrelSpot(), ev: [['feed']] },
];
// fun the card doesn't offer that still counts: the chimes, disc golf, a live campus event, a secret
const ALSO = [['chime'], ['golf'], ['event'], ['secret']];

// ------------------------------------------------------------------------------------------- the steps
// title / how: text or G => text; check(G): done?; on: [[bus event, (G, data) => ...]] while the step is up;
// target(G): { x, z, label } for the compass; prog(G): [n, of, text, text only?]; pulse: a body class that lights the button
// to press; act: a button on the card; tip: shown with the check mark
const STEPS = [
  { id: 'walk', reward: 10,
    title: 'Look around and take a walk',
    how: K(`${kb('W', 'A', 'S', 'D')} walk · move the mouse to look`, 'Left thumb walks · drag the right side to look'),
    prog: (G) => [Math.min(15, G.n.walked), 15, `${Math.floor(Math.min(15, G.n.walked))} of 15 m`],
    check: (G) => G.n.walked >= 15,
    tip: K(`Hold ${kb('Shift')} to run`, 'Push past the rim to run') },
  { id: 'suit', reward: 15, pulse: 'suit',
    title: 'Put on the Illini Suit',
    how: K(`Press ${kb('R')}, or click the suit on the bar below`, 'Tap <b>Suit</b>, just above your buttons'),
    check: (G) => G.suitOn(),
    tip: 'Looking sharp' },
  { id: 'swing', reward: 25, pulse: 'swing',
    title: 'Swing three times',
    how: (G) => !G.suitOn() ? K(`Suit up first: ${kb('R')}`, 'Suit up first: tap <b>Suit</b>')
      : K(`Jump ${kb('Space')}, then hold ${kb('Shift')} near a building. Let go at the top of the arc`, 'Jump, then hold <b>Swing</b> near a building. Let go at the top'),
    on: [['air', (G, d, n) => { if (d.mode === 'swing') n.swings++; else if (d.mode === 'roof') n.roof = true; }]],
    prog: (G) => [Math.min(3, G.n.swings), 3, G.n.swings ? `${Math.min(3, G.n.swings)} of 3 swings` : 'Or land on a roof', !G.n.swings],
    check: (G) => G.n.swings >= 3 || G.n.roof || G.airMode() === 'roof',
    tip: K(`${kb('R')} again for Boosted: higher, faster swings`, 'Tap <b>Suit</b> again for Boosted: higher, faster swings') },
  { id: 'cannon', reward: 25, pulse: 'travel',
    title: (G) => `Fly to ${shortName(G.dest)}`,
    how: (G) => K(`Press ${kb('M')}, then click ${shortName(G.dest)} on the map. Your pocket cannon fires you there`, 'Tap <b>Fly there</b>, then <b>Go here</b>. Your pocket cannon fires you there'),
    // (desktop: the same thing as M, so the button and the key agree; phones: Travel with the place already picked)
    act: K({ label: 'Map', key: 'M', fn: (G) => G.openMap() }, { label: 'Fly there', icon: ICON.go, fn: (G) => G.openTravel() }),
    target: (G) => G.destSpot(),
    on: [['travel', (G, d, n) => { n.arrived = true; }]],
    check: (G) => G.n.arrived || G.near(G.destSpot(), 60),
    tip: K(`${kb('K')} pulls out the pocket cannon any time`, 'Tap <b>Cannon</b> any time to aim it yourself') },
  { id: 'fun', reward: 25,
    title: 'Pick your fun',
    how: K('Do any one. The compass points the way', 'Do any one. Tap to point the compass'),
    fun: true,
    target: (G) => G.funSpot(),
    check: (G) => !!G.n.fun,
    tip: (G) => ({ quest: 'Quest on. The compass knows the way', race: 'And you\'re off', blocki: 'One down, fifteen to find', squirrel: 'A new friend' })[G.n.fun] || 'Nice one' },
];

const CSS = `
#guide { display: none; width: calc(320px * var(--s)); max-width: 100%; margin: 0 0 12px auto; text-align: left; font-family: var(--ui); color: #f4ead8; text-shadow: none; pointer-events: none; }
#guide.on { display: block; }
#guide .gc { position: relative; overflow: hidden; padding: 11px 14px 13px; border-radius: 16px; background: linear-gradient(180deg, rgba(18,33,60,.92), rgba(10,18,34,.9));
  border: 1px solid rgba(244,234,216,.16); box-shadow: 0 14px 36px rgba(0,0,0,.38); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  opacity: 0; transform: translateX(28px) scale(.96); transition: opacity .28s ease, transform .5s cubic-bezier(.2,1.35,.4,1); }
#guide.vis .gc { opacity: 1; transform: none; }
#guide.vis .skip { pointer-events: auto; }   /* (only while the card can be seen: an invisible Skip would end the guide by accident) */
#guide .gc::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #ff5f05, #ffb27a 55%, var(--gold)); }
#guide .gc::after { content: ''; position: absolute; top: 0; bottom: 0; left: -60%; width: 45%; pointer-events: none; opacity: 0;
  background: linear-gradient(100deg, transparent, rgba(255,226,170,.28) 45%, rgba(255,255,255,.4) 50%, rgba(255,226,170,.28) 55%, transparent); }
#guide .gc.done::after { animation: gdShine .9s ease-out .08s; }
@keyframes gdShine { 0% { left: -60%; opacity: 1; } 100% { left: 120%; opacity: 1; } }
#guide .gk { display: flex; align-items: center; gap: 9px; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: #ffb27a; }
#guide .dots { display: flex; gap: 5px; }
#guide .dots i { width: 7px; height: 7px; border-radius: 50%; background: rgba(244,234,216,.22); transition: background .35s, transform .35s, box-shadow .35s; }
#guide .dots i.ok { background: var(--gold); }
#guide .dots i.cur { background: #f4ead8; animation: gdDot 1.6s ease-in-out infinite; }
#guide .dots i.pop { animation: gdDotPop .55s cubic-bezier(.2,1.8,.4,1); }
@keyframes gdDot { 50% { box-shadow: 0 0 0 3px rgba(244,234,216,.2); } }
@keyframes gdDotPop { 0% { transform: scale(1); } 40% { transform: scale(1.9); box-shadow: 0 0 10px rgba(255,210,138,.9); } 100% { transform: scale(1); } }
#guide .skip { pointer-events: none; margin: -7px -8px -7px auto; padding: 7px 10px; border-radius: 999px; font: 700 calc(11.5px * var(--s)) var(--ui); letter-spacing: .1em; text-transform: uppercase; color: rgba(244,234,216,.72); transition: background .15s, color .15s; }
#guide .skip:hover { color: #f4ead8; background: rgba(244,234,216,.1); }
#guide.fin .skip { visibility: hidden; }
/* mini: just the step's title, while a live event's panel shares the column */
#guide.mini .gk, #guide.mini .hw, #guide.mini .pg, #guide.mini .to, #guide.mini .opts, #guide.mini .acts { display: none !important; }
#guide.mini .gc { padding: 8px 12px; } #guide.mini .gb { margin-top: 0; align-items: center; }
#guide.mini .tt { font-size: calc(15.5px * var(--s)); } #guide.mini .ck { width: calc(22px * var(--s)); height: calc(22px * var(--s)); font-size: calc(12px * var(--s)); margin-top: 0; }
#guide .gc.done .opt:not(.on) { opacity: .35; }
#guide .gb { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 11px; margin-top: 9px; }
#guide .gb.in { animation: gdIn .45s cubic-bezier(.2,.9,.3,1) both; }
@keyframes gdIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
#guide .ck { position: relative; width: calc(28px * var(--s)); height: calc(28px * var(--s)); border-radius: 50%; border: 2px solid rgba(255,178,122,.75); display: grid; place-items: center;
  font: 800 calc(14px * var(--s)) var(--ui); color: #ffb27a; margin-top: 1px; transition: background .25s, border-color .25s, color .25s; }
#guide .ck svg { position: absolute; inset: 18%; width: 64%; height: 64%; color: #0d1a30; stroke-dasharray: 22; stroke-dashoffset: 22; }
#guide .gc.done .ck { background: var(--gold); border-color: var(--gold); color: transparent; animation: gdCk .5s cubic-bezier(.2,1.8,.4,1); box-shadow: 0 0 16px rgba(201,163,92,.65); }
#guide .gc.done .ck svg { transition: stroke-dashoffset .35s ease .12s; stroke-dashoffset: 0; }
@keyframes gdCk { 0% { transform: scale(.6); } 60% { transform: scale(1.22); } 100% { transform: scale(1); } }
#guide .tt { font-family: var(--font); font-size: calc(20px * var(--s)); line-height: 1.18; letter-spacing: .005em; }
#guide .gc.done .tt { color: #ffe2b0; }
#guide .hw { font-size: calc(14px * var(--s)); line-height: 1.42; opacity: .92; margin-top: 4px; }
#guide .hw b { color: #ffd28a; font-weight: 700; }
#guide .hw .rw { display: inline-flex; align-items: center; gap: 3px; color: #ffd28a; font-weight: 800; margin-right: 6px; white-space: nowrap; }
#guide .hw .rw .acorn { width: 1.15em; height: 1.15em; }
#guide .pg { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: calc(12.5px * var(--s)); font-weight: 600; opacity: .85; }
#guide .pg .bar { flex: 1; height: 5px; border-radius: 5px; background: rgba(244,234,216,.15); overflow: hidden; }
#guide .pg .bar i { display: block; height: 100%; width: 0; border-radius: 5px; background: linear-gradient(90deg, #ff5f05, #ffd28a); transition: width .35s cubic-bezier(.2,.9,.3,1); }
#guide .pg.text .bar { display: none; }
#guide .to { margin-top: 7px; font-size: calc(13px * var(--s)); font-weight: 600; color: #ffb27a; }
#guide .to::before { content: '◆ '; color: #ff5f05; }
#guide .to span { color: #f4ead8; opacity: .75; font-weight: 500; }
#guide .opts { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 10px; }
#guide .opt { pointer-events: auto; display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 42px; padding: 6px 9px; border-radius: 12px; text-align: left;
  border: 1px solid rgba(244,234,216,.16); background: rgba(244,234,216,.05); color: #f4ead8; font: 700 calc(13.5px * var(--s)) var(--ui); transition: background .15s, border-color .15s, transform .15s; }
#guide .opt:hover { border-color: rgba(201,163,92,.8); }
#guide .opt.on { border-color: var(--gold); background: rgba(201,163,92,.22); box-shadow: inset 0 0 0 1px rgba(201,163,92,.4); }
#guide .opt.off { opacity: .4; }
#guide .opt .oi { flex: none; width: calc(24px * var(--s)); height: calc(24px * var(--s)); border-radius: 50%; display: grid; place-items: center; background: #0d1a30; border: 2px solid #ffcf5a; color: #ffcf5a; font: 900 calc(13px * var(--s)) var(--ui); }
#guide .opt .oi svg { width: 62%; height: 62%; }
#guide .opt[data-f="race"] .oi { border-color: #5fe0ff; color: #5fe0ff; }
#guide .opt[data-f="blocki"] .oi { border-color: #ff5f05; background: #ff5f05; color: #fff; }
#guide .opt[data-f="squirrel"] .oi { border-color: #e0a25a; color: #e0a25a; }
#guide .opt .on2 { min-width: 0; line-height: 1.15; }
#guide .opt .on2 small { display: block; font-weight: 600; font-size: .82em; opacity: .72; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#guide .acts { grid-column: 1 / -1; display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
#guide .acts:empty { display: none; }
#guide .acts button { pointer-events: auto; display: inline-flex; align-items: center; gap: 7px; min-height: 36px; padding: 7px 15px; border-radius: 999px; border: 1px solid rgba(244,234,216,.28);
  background: rgba(244,234,216,.07); color: #f4ead8; font: 800 calc(12.5px * var(--s)) var(--ui); letter-spacing: .1em; text-transform: uppercase; transition: filter .15s, transform .15s; }
#guide .acts button svg { width: 15px; height: 15px; }
#guide .acts button.gold { background: var(--gold); border-color: var(--gold); color: #0d1a30; box-shadow: 0 6px 18px rgba(201,163,92,.3); }
#guide .acts button:hover { filter: brightness(1.1); transform: translateY(-1px); }
#guide .acts button.call { animation: gdCall 1.2s ease-in-out infinite; }
#guide .acts kbd { background: rgba(13,26,48,.15) !important; border-color: rgba(13,26,48,.3) !important; color: #0d1a30; }
/* the card takes the place of the goal line and the next-quest hint while it's up (a quest you've taken keeps both) */
body.guide-goal #goal > .gk, body.guide-goal #goal > .gt, body.guide-goal #goal > .gd, body.guide-goal #fun-qhud { display: none; }
/* the button the step is about */
@keyframes gdCall { 50% { box-shadow: 0 0 0 4px rgba(255,210,138,.55), 0 0 20px rgba(255,210,138,.85); } }
body.guide-p-suit #travel .md[data-m="suit"], body.guide-p-suit #ttravel button[data-m="suit"] { animation: gdCall 1.2s ease-in-out infinite; opacity: 1; }
body.guide-p-swing #tweb .tw-swing { animation: gdCall 1.2s ease-in-out infinite; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  /* 36px: clear of the speed pill beside the minimap. A little wider than the goal column (54vw) where the phone is
     wide enough, reaching left to just past the place name's column (160px) */
  #guide { --gw: max(54vw, min(calc(100vw - 176px), 280px)); width: var(--gw); max-width: none; margin-top: 36px; margin-left: calc(54vw - var(--gw)); }
  #guide .gc { padding: 9px 11px 11px; border-radius: 14px; }
  #guide .gk { font-size: calc(9.5px * var(--s)); letter-spacing: .13em; gap: 6px; flex-wrap: wrap; row-gap: 2px; }
  #guide .gk > span:first-child { white-space: nowrap; }
  #guide .skip { font-size: calc(10.5px * var(--s)); letter-spacing: .06em; padding: 7px 9px; }
  #guide .dots { gap: 3px; } #guide .dots i { width: 5px; height: 5px; }
  #guide .gb { column-gap: 8px; margin-top: 7px; }
  #guide .ck { width: calc(22px * var(--s)); height: calc(22px * var(--s)); font-size: calc(12px * var(--s)); }
  #guide .tt { font-size: calc(16px * var(--s)); }
  #guide .hw { font-size: calc(12.5px * var(--s)); line-height: 1.38; }
  #guide .gb .tx { min-width: 0; }
  #guide .opts { gap: 5px; margin-top: 8px; }
  #guide .opt { padding: 5px 7px; gap: 6px; min-height: 40px; font-size: calc(12px * var(--s)); }
  #guide .opt .oi { width: calc(19px * var(--s)); height: calc(19px * var(--s)); font-size: calc(10.5px * var(--s)); }
  #guide .opt .on2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #guide.big .opt .oi { display: none; } #guide.big .opt { padding: 5px 9px; }
  #guide .acts { margin-top: 8px; }
  #guide .acts button { min-height: 38px; padding: 6px 13px; }
}
/* phones on their side: the right-hand third is all buttons and the compass runs along the top, so the card sits
   between the minimap and its speed pill (200px) and the buttons (310px from the right), under the compass */
@media (pointer: coarse) and (max-height: 500px) and (orientation: landscape) {
  #guide { position: fixed; left: calc(204px + var(--sal)); top: calc(84px + var(--sat)); width: min(380px, calc(100vw - 518px - var(--sal) - var(--sar))); margin: 0; }
  #guide .opt { min-height: 34px; padding: 3px 7px; }
}
`;

export class Guide {
  constructor(game) {
    this.g = game; this.run = false; this.i = 0; this.phase = 'step'; this.n = {}; this.vis = false; this.t = 0;
    this.s = this.load();
    try { this.build(); } catch (e) { console.warn('guide: no card', e); this.el = null; }
    bus.on('play', (d) => { try { this.onPlay(d); } catch (e) { console.warn('guide', e); } });
    // every event any step or option listens for, routed to whatever is up right now
    const evs = new Set([...STEPS.flatMap(s => (s.on || []).map(o => o[0])), ...FUN.flatMap(f => f.ev.map(e => e[0])), ...ALSO.map(e => e[0])]);
    for (const ev of evs) bus.on(ev, (d) => this.onEvent(ev, d));
    this.hookTracker();
  }
  load() { try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && typeof s === 'object' ? s : {}; } catch { return {}; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }

  // ------------------------------------------------------------------ the card
  build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const goal = this.g.hud.$('#goal'); if (!goal) return;
    const el = this.el = document.createElement('div'); el.id = 'guide'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="gc"><div class="gk"><span>Guided start</span><span class="dots">${STEPS.map(() => '<i></i>').join('')}</span><button class="skip">Skip</button></div><div class="gb"></div></div>`;
    goal.insertBefore(el, goal.firstChild);   // (in the goal column's flow: a quest's lines go under it, never over)
    this.$ = (s) => el.querySelector(s);
    this.$('.skip').addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    // (a tap on the card's buttons mustn't also look around or walk: the touch zones are underneath)
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.stopPropagation(); });
  }
  // the step's body: badge, title, the how line, progress, the compass target, options, a button
  render() {
    if (!this.el) return;
    const S = STEPS[this.i], fin = this.phase === 'finish';
    const gb = this.$('.gb');
    gb.innerHTML = `<div class="ck">${fin ? '★' : this.i + 1}${ICON.check}</div><div class="tx"><div class="tt"></div><div class="hw"></div>
      <div class="pg"><div class="bar"><i></i></div><span></span></div><div class="to"></div></div>
      ${S && S.fun && !fin ? `<div class="opts">${FUN.map(f => `<button class="opt" data-f="${f.id}"><span class="oi">${f.icon}</span><span class="on2">${f.name}<small></small></span></button>`).join('')}</div>` : ''}
      <div class="acts"></div>`;
    gb.classList.remove('in'); void gb.offsetWidth; gb.classList.add('in');
    this.$('.gc').classList.remove('done');
    gb.querySelectorAll('.opt').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.choose(b.dataset.f, true); }));
    const acts = gb.querySelector('.acts');
    const act = fin ? { label: 'Passport', key: 'J', fn: () => this.openJournal() } : S.act;
    if (act) {
      const b = document.createElement('button'); b.className = 'gold'; b.innerHTML = `${act.icon || ''}${act.label}${act.key && !isTouch ? ` ${kb(act.key)}` : ''}`;
      b.addEventListener('click', (e) => { e.stopPropagation(); act.fn(this); }); acts.appendChild(b);
    }
    if (S && S.fun && !fin) {   // (fly there: the chosen fun, when it's far)
      const b = this.flyBtn = document.createElement('button'); b.innerHTML = `${ICON.go}Fly there`; b.style.display = 'none';
      b.addEventListener('click', (e) => { e.stopPropagation(); this.flyToFun(); }); acts.appendChild(b);
    } else this.flyBtn = null;
    this.txt = {}; this.dots(); this.textSize();
    this.refresh();
    if (this.vis) { const c = this.$('.gc'), r = c && c.getBoundingClientRect(); if (r && r.width) this.publishBottom(r); }
  }
  // write only what changed (this runs a few times a second)
  set(sel, html, prop = 'innerHTML') {
    if (this.txt[sel] === html) return; this.txt[sel] = html;
    const e = this.$(sel); if (e) e[prop] = html;
  }
  refresh() {
    if (!this.el || !this.run) return;
    const S = STEPS[this.i], fin = this.phase === 'finish', done = this.phase === 'done';
    const val = (v) => typeof v === 'function' ? v(this) : v;
    if (fin) {
      this.set('.tt', 'There\'s lots more');
      this.set('.hw', `Quests, races, Chime Hero, disc golf and secrets are all in your Passport${isTouch ? '' : ` ${kb('J')}`}. Spend acorns in the Shop.`);
    } else {
      this.set('.tt', val(S.title));
      this.set('.hw', done ? `<span class="rw">${ACORN}+${S.reward}</span>${val(S.tip) || ''}` : val(S.how));
    }
    // progress
    const pg = this.$('.pg'), p = !fin && !done && S.prog ? S.prog(this) : null;
    if (pg) {
      pg.style.display = p ? '' : 'none';
      if (p) { const w = Math.round(Math.max(0, Math.min(1, p[0] / p[1])) * 100) + '%'; if (this.txt.bar !== w) { this.txt.bar = w; pg.querySelector('.bar i').style.width = w; } this.set('.pg span', p[2], 'textContent'); pg.classList.toggle('text', !!p[3]); }
    }
    // where to go
    const tg = !fin && !done ? this.tgt : null, P = this.g.player.pos;
    const named = tg && String(this.txt['.tt'] || '').includes(shortName(tg.label)), dist = tg ? fmt(Math.hypot(tg.x - P.x, tg.z - P.z)) : '';
    this.set('.to', !tg ? '' : named ? `${dist} away` : `${tg.label} <span>· ${dist}</span>`);   // (no need to name it twice)
    const to = this.$('.to'); if (to) to.style.display = tg ? '' : 'none';
    // the options
    if (S && S.fun && !fin) {
      for (const f of FUN) {
        const b = this.el.querySelector(`.opt[data-f="${f.id}"]`); if (!b) continue;
        const w = this.spots && this.spots[f.id];
        b.classList.toggle('on', this.pick === f.id); b.classList.toggle('off', !w);
        const sub = w ? fmt(Math.hypot(w.x - P.x, w.z - P.z)) : 'Not now';
        if (b._sub !== sub) { b._sub = sub; b.querySelector('small').textContent = sub; }
      }
      if (this.flyBtn) { const w = this.spots && this.spots[this.pick], far = !done && !!w && w.fly && Math.hypot(w.x - P.x, w.z - P.z) > 300; this.flyBtn.style.display = far ? '' : 'none'; }
    }
    const acts = this.$('.acts'); if (acts) acts.style.display = done ? 'none' : '';
  }
  // Large and Extra large text (Settings): the phone card's option chips drop their icons to keep the names whole
  textSize() {
    let s = 1; try { s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1; } catch (e) { /* default size */ }
    this.el.classList.toggle('big', s > 1.05);
  }
  dots() {
    if (!this.el) return;
    this.el.querySelectorAll('.dots i').forEach((d, k) => { d.classList.toggle('ok', k < this.i || (k === this.i && (this.phase === 'done' || this.phase === 'finish')) || this.phase === 'finish'); d.classList.toggle('cur', k === this.i && this.phase === 'step'); });
  }

  // ------------------------------------------------------------------ who sees it
  onPlay(d) {
    if (this.run) return;
    const s = this.s;
    if (s.st === 'run') { this.begin(s.step || 0, 2.2); return; }   // a reload, or a replay chosen on the title
    if (s.st) return;                                                // finished or skipped
    // nothing done yet on this browser (a first play, or someone who once only saw the title): the full guided start
    if (this.fresh() && !NO_AUTO) { this.begin(0, 2.8); return; }
    if (!s.offered) {   // a returning player: one small offer
      s.offered = true; this.save();
      if (!NO_AUTO) setTimeout(() => { if (!this.run && this.g.state === 'play') this.g.hud.toast('New: a guided start', `The Illini Suit, the pocket cannon and more in four minutes. It's in Menu › Controls.`, 7000, { ambient: true }); }, 7000);
    }
  }
  // nothing done on this browser yet (a cleared stats id alone doesn't make an old hand new)
  fresh() {
    const g = this.g, f = g.fun, A = g.activities;
    return !(f && f.s && (f.s.earned > 0 || Object.keys(f.s.quests || {}).length)) && !(A && A.state && A.state.done && Object.keys(A.state.done).length) && !(g.collect && g.collect.count());
  }
  begin(i, delay = 0) {
    this.run = true; this.i = Math.max(0, Math.min(STEPS.length - 1, i | 0)); this.phase = 'step'; this.startT = delay; if (this.el) this.el.classList.remove('fin');
    this.s.st = 'run'; this.s.step = this.i; this.save();
    this.enter();
    if (this.el) { this.el.classList.add('on'); this.render(); }
  }
  // a step starts: its counters, its destination, the compass
  enter() {
    const S = STEPS[this.i];
    this.n = { walked: 0, swings: 0 }; this.shown = false; this.pick = null; this.picked = false; this.spots = null; this.tgt = null; this.tgtT = 0; this.took = false;
    if (S.id === 'cannon') this.dest = this.pickDest();
    this.lastPos = null;
  }
  // replay from Menu › Controls (or the title's Controls tab: it starts when you play)
  replay() {
    const g = this.g, h = g.hud;
    if (this.run) this.stop();
    this.s.st = 'run'; this.s.step = 0; this.s.offered = true; this.save();
    if (h._menu && h._menu.isOpen) h._menu.close();
    if (g.state === 'title') { h.startPlay(); return; }   // (the play event starts it)
    this.begin(0, 0.6);
  }
  skip() {
    if (!this.run) return;
    bus.emit('guide', { step: this.i + 1, phase: 'skip' });
    this.s.st = 'skip'; this.save();
    this.stop();
    this.g.fun && this.g.fun.sfx.tick();
    this.g.hud.toast('Guided start', 'Skipped. Replay it any time from Menu › Controls.', 4200);
  }
  stop() {
    this.run = false; this.phase = 'step'; this.tgt = null; this.flyBtn = null;
    this.setVis(false); if (this.el) this.el.classList.remove('on');
    this.bodyClass(null, false);
    this.giveCompass();
  }

  // ------------------------------------------------------------------ progress
  onEvent(ev, d) {
    if (!this.run || this.phase === 'finish') return;
    // the step that's up, and the one after it while this one celebrates (a Block I picked up on landing counts)
    const k = this.phase === 'done' ? this.i + 1 : this.i, S = STEPS[k]; if (!S) return;
    const n = this.phase === 'done' ? (this.nNext || (this.nNext = { walked: 0, swings: 0 })) : this.n;
    for (const [e, fn] of S.on || []) if (e === ev) fn(this, d, n);
    if (S.fun) {
      const f = FUN.find(f => f.ev.some(([e, ok]) => e === ev && (!ok || ok(d)))) || (ALSO.some(([e]) => e === ev) ? { id: ev } : null);
      if (f && !n.fun) n.fun = f.id;
    }
  }
  complete() {
    const S = STEPS[this.i], g = this.g, f = g.fun;
    if (!this.shown) this.showEvent();
    this.phase = 'done'; this.doneT = 2.1;
    bus.emit('guide', { step: this.i + 1, phase: 'done' });
    this.s.step = this.i + 1; this.save();
    if (S.fun && FUN.some(o => o.id === this.n.fun)) this.pick = this.n.fun;   // (light up what you actually did)
    if (f) { f.award(S.reward, 'Guided start'); this.chime(); }
    this.dots(); this.txt = {}; this.refresh();
    if (this.vis) this.popDone(); else this.popLater = true;
  }
  next() {
    const carry = this.nNext; this.nNext = null;
    if (this.i + 1 >= STEPS.length) { this.finish(); return; }
    this.i++; this.phase = 'step'; this.enter();
    if (carry) Object.assign(this.n, carry);
    this.render();
  }
  finish() {
    const g = this.g, f = g.fun;
    this.phase = 'finish'; this.finT = 11; this.tgt = null; if (this.el) this.el.classList.add('fin');
    this.s.st = 'done'; this.s.step = STEPS.length; this.save();
    bus.emit('guide', { step: 0, phase: 'finish' });
    this.giveCompass();
    this.render();
    this.splashT = 0.6;   // (the splash waits for a clear screen: see update)
  }
  // the check mark's moment: badge, shine and the step's dot
  popDone() {
    this.popLater = false; if (!this.el) return;
    const gc = this.$('.gc'); gc.classList.remove('done'); void gc.offsetWidth; gc.classList.add('done');
    const dot = this.el.querySelectorAll('.dots i')[this.i]; if (dot) { dot.classList.remove('pop'); void dot.offsetWidth; dot.classList.add('pop'); }
  }
  showEvent() { this.shown = true; bus.emit('guide', { step: this.i + 1, phase: 'show' }); }
  // a bright three-note chime (the acorns add their clink)
  chime() {
    const x = this.g.fun && this.g.fun.sfx; if (!x) return;
    [79, 84, 88].forEach((m, k) => x.tone(hz(m), k * 0.075, 0.3, 'triangle', 0.07));
    x.tone(hz(91), 0.22, 0.6, 'sine', 0.035, 0.01);
  }
  // a soft rising pop as a new step slides in
  whoosh() { const x = this.g.fun && this.g.fun.sfx; if (x) { x.tone(hz(76), 0, 0.12, 'sine', 0.04); x.tone(hz(83), 0.06, 0.16, 'sine', 0.035); } }

  // ------------------------------------------------------------------ places
  suitOn() { const G = this.g.gadgets; return !!(G && G.suit.on); }
  airMode() { const G = this.g.gadgets; return G && G.air ? G.air.mode : null; }
  near(t, r) { if (!t) return false; const P = this.g.player.pos; return Math.hypot(t.x - P.x, t.z - P.z) < r; }
  place(name) { const p = this.g.hud.places.find(q => q.name === name); return p ? { x: p.x, z: p.z } : null; }
  pickDest() {
    const P = this.g.player.pos, keep = this.s.dest;
    if (keep && DEST.includes(keep)) { const p = this.place(keep); if (p && Math.hypot(p.x - P.x, p.z - P.z) > 150) return keep; }
    const d = DEST.find(n => { const p = this.place(n); return p && Math.hypot(p.x - P.x, p.z - P.z) > 400; }) || DEST[0];
    this.s.dest = d; this.save(); return d;
  }
  destSpot() { const s = this.g.spawns.find(this.dest); return s ? { x: s.x, z: s.z, label: shortName(this.dest) } : null; }
  // a landing spot near (x, z): the place's own arrival spot when it is close by, else just there
  flySpot(x, z, name, yaw = 0) {
    const s = name && this.g.hud.places.some(p => p.name === name) ? this.g.spawns.find(name) : null;
    return s && Math.hypot(s.x - x, s.z - z) < 120 ? s : { x, z, yaw, name: name || '' };
  }
  questSpot() {
    const f = this.g.fun, Q = f && f.quests; if (!Q) return null;
    if (Q.active) { const o = Q.goal(); return o ? { x: o.x, z: o.z, label: o.label } : null; }
    const id = Q.hint && Q.questFor(Q.hint) ? Q.hint : Q.nearestOpen(), n = id && Q.npcs[id]; if (!n) return null;
    const pl = String(n.def.place || '').replace(/^the /, ''), yaw = n.def.yaw || 0;
    return { x: n.x, z: n.z, label: `Meet ${n.name} at ${n.def.place}`, fly: this.flySpot(n.x + Math.sin(yaw) * 3, n.z - Math.cos(yaw) * 3, pl, yaw + Math.PI) };
  }
  raceSpot() {
    const f = this.g.fun; if (!f || !f.races) return null;
    const P = this.g.player.pos, easy = COURSES.filter(c => c.diff <= 1);
    let best = null, bd = 1e9; for (const c of easy.length ? easy : COURSES) { const d = Math.hypot(c.pad[0] - P.x, c.pad[1] - P.z); if (d < bd) { bd = d; best = c; } }
    if (!best) return null;
    return { x: best.pad[0], z: best.pad[1], label: `${MODES[modeOf(best)].kick}: ${best.name}`, fly: { x: best.pad[0], z: best.pad[1] + 4, yaw: 0, name: best.name } };
  }
  blockSpot() {
    const c = this.g.collect, it = c && c.nearest(); if (!it) return null;
    return { x: it.x, z: it.z, label: `Block I at ${shortName(it.id)}`, fly: this.flySpot(it.x, it.z, it.id) };
  }
  squirrelSpot() {
    const S = this.g.activities && this.g.activities.squirrels, P = this.g.player.pos; if (!S || !S.zones) return null;
    let best = null, bd = 1e9; for (const z of S.zones) { const d = Math.hypot(z.cx - P.x, z.cz - P.z) * (z.name === 'Main Quad' ? 0.7 : 1); if (d < bd) { bd = d; best = z; } }   // (the Main Quad has the most)
    if (!best) return null;
    return { x: best.cx, z: best.cz, label: `Feed a squirrel: ${shortName(best.name)}`, fly: this.flySpot(best.cx, best.cz, best.name) };
  }
  funSpot() { const w = this.spots && this.spots[this.pick]; return w || null; }
  choose(id, byHand) {
    if (!this.spots || !this.spots[id]) return;
    this.pick = id; if (byHand) { this.picked = true; this.took = false; this.g.fun && this.g.fun.sfx.tick(); }
    this.tgtT = 0;
  }
  flyToFun() {
    const w = this.spots && this.spots[this.pick]; if (!w || !w.fly) return;
    this.g.spawns.travel(w.fly);
  }
  // Travel, with the step's destination already picked (the live camera flies there)
  openTravel() {
    const T = this.g.title; if (!T || T.isOpen) return;
    T.openPicker({});
    try { const e = T.entries && T.entries.find(e => e.kind === 'place' && e.p && e.p.n === this.dest); if (e) T.select(e, { scroll: true, center: true }); } catch (e) { /* the nearest place stays picked */ }
  }
  openMap() { const h = this.g.hud; if (h && h.menu) h.menu.open('map'); }
  openJournal() { const h = this.g.hud; if (this.phase === 'finish') this.finT = Math.min(this.finT, 0.4); if (h && h.menu) h.menu.open('journal'); }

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
  giveCompass() {
    const T = this.g.tracker, f = this.g.fun; if (!T || T.sel !== 'guide') return;
    T.sel = this.prevSel && this.prevSel !== 'guide' ? this.prevSel : f && f.goal && f.goal() ? 'fun' : null;   // (new players: back to Wren)
    T.t = 0;
  }

  // ------------------------------------------------------------------ per frame
  // what makes it step aside: something else owns the screen or the controls
  busy() {
    const g = this.g, h = g.hud, f = g.fun, G = g.gadgets, A = g.activities;
    if (g.state !== 'play' || h.root.classList.contains('hidden') || h.modalOpen || (h._menu && h._menu.isOpen) || (g.title && g.title.isOpen)) return true;
    if ((g.interiors && g.interiors.inside) || g.indoors || (G && G.cannon && G.cannon.busy)) return true;
    if (f && (f.dlg.on || f.races.run || f.golf.round || f.chime.on || (f.quests.timed && f.quests.timed()))) return true;
    return !!(A && (A.chimeUI || A.pp)) || !!document.querySelector('.fun-card');
  }
  update(dt) {
    if (!this.run || !this.el) return;
    const g = this.g; this.t += dt;
    let busy = false;
    try { busy = this.busy(); } catch (e) { busy = true; }
    const S = STEPS[this.i], P = g.player.pos;
    // walking (teleports and flights don't count)
    if (g.state === 'play') {
      if (this.lastPos) { const d = Math.hypot(P.x - this.lastPos.x, P.z - this.lastPos.z); if (d < 1.5) { this.n.walked += d; if (this.nNext) this.nNext.walked += d; } }
      this.lastPos = { x: P.x, z: P.z };
    }
    if (this.startT > 0) { if (!busy) this.startT -= dt; busy = true; }   // (a breath after you start playing)
    if (busy !== this.wasBusy) { this.wasBusy = busy; this.el.classList.toggle('on', !busy); this.yieldT = 0; this.ovT = 0; }
    // targets, a few times a second (and step 5's options)
    if ((this.tgtT -= dt) <= 0) {
      this.tgtT = 0.3;
      if (S && S.fun && this.phase !== 'finish') {
        this.spots = {}; for (const f of FUN) { try { const w = f.where(this); if (w) this.spots[f.id] = w; } catch (e) { /* that one isn't on offer */ } }
        if (this.phase === 'step' && (!this.picked || !this.spots[this.pick])) {   // the nearest, until you choose
          let best = null, bd = 1e9; for (const f of FUN) { const w = this.spots[f.id]; if (!w) continue; const d = Math.hypot(w.x - P.x, w.z - P.z); if (d < bd) { bd = d; best = f.id; } }
          if (best !== this.pick) this.took = false;
          this.pick = best; this.picked = false;
        }
      }
      const t = this.phase === 'step' && S && S.target ? S.target(this) : null;
      this.tgt = t;
      if (t && !busy) this.takeCompass(); else if (!t) this.giveCompass();
    }
    // step aside for anything showing where the card is (a banner, a toast, the suit's hints)
    if (!busy && (this.ovT = (this.ovT || 0) - dt) <= 0) { this.ovT = 0.15; this.yielding = this.overlapped(); }
    this.yieldT = !busy && this.yielding ? (this.yieldT || 0) + dt : 0;
    const vis = !busy && (!this.yielding || (this.yielding < 2 && this.yieldT > HOLD));
    this.setVis(vis);
    this.bodyClass(S, !busy);
    if ((this.refT = (this.refT || 0) - dt) <= 0) { this.refT = 0.2; this.refresh(); }
    if (this.phase === 'finish') {   // the splash and acorns once the screen is clear; the card a while longer
      if (!busy && this.splashT > 0 && (this.splashT -= dt) <= 0) this.celebrate();
      if (this.splashT <= 0 && (this.finT -= vis ? dt : dt * 0.25) <= 0) this.end();
      return;
    }
    // a step you've seen is done the moment you do it (acorns and chime then); its check mark waits to be seen
    if (this.phase === 'step' && this.shown && !busy && S.check(this)) this.complete();
    if (!vis) return;   // (steps appear and move on only where you can see them)
    if (this.phase === 'step' && !this.shown) { this.showEvent(); this.whoosh(); }
    else if (this.phase === 'done' && (this.doneT -= dt) <= 0) this.next();
  }
  end() {
    this.run = false; this.setVis(false); this.bodyClass(null, false);
    setTimeout(() => { if (!this.run && this.el) this.el.classList.remove('on'); }, 400);
  }
  // the finish: once nothing else is celebrating
  celebrate() {
    const f = this.g.fun; if (!f) return;
    if ((f.ui.splashUntil || 0) > performance.now()) { this.splashT = 0.4; return; }
    f.ui.showSplash('Guided start complete', 'Campus is yours', '150 acorns · spend them in the Shop', ACORN);
    f.sfx.fanfare('gold');
    const P = this.g.player.pos; f.fx && f.fx.confetti && f.fx.confetti(P.x, P.y + 1.5, P.z, 70);
    setTimeout(() => f.award(150, 'Guided start'), 2400);   // (late enough that a promotion splash follows this one rather than cutting it short)
  }
  setVis(v) {
    if (v === this.vis || !this.el) return; this.vis = v;
    if (v) { void this.el.offsetWidth; this.textSize(); }   // (it may have just been displayed: let it start from hidden, so it slides in)
    this.el.classList.toggle('vis', v);
    if (v && this.popLater && this.phase === 'done') setTimeout(() => this.popDone(), 250);   // (once it has slid back in)
  }
  bodyClass(S, on) {
    const B = document.body.classList, f = this.g.fun;
    const goal = on && this.run && !(f && f.quests.active), pulse = on && this.vis && this.phase === 'step' && S && S.pulse;
    if (goal !== this._goal) { this._goal = goal; B.toggle('guide-goal', goal); }
    // guide-up: other panels make room (social/util.js), whenever it's running, not only while shown, since their
    // moving out of the way is what lets it show
    const up = !!(on && this.run); if (up !== this._up) { this._up = up; B.toggle('guide-up', up); }
    const p = pulse && !(S.pulse === 'swing' && !this.suitOn()) ? S.pulse : null;
    if (p !== this._pulse) { if (this._pulse) B.remove('guide-p-' + this._pulse); if (p) B.add('guide-p-' + p); this._pulse = p; }
    const ab = this.el && this.el.querySelector('.acts button.gold'); if (ab) ab.classList.toggle('call', !!(pulse && S.pulse === 'travel'));
  }
  // the card's bottom edge as --guide-b on <body>: the event panel and the players' feed (social/util.js) start below it
  publishBottom(r) {
    const gb = Math.round(r.bottom); if (gb === this._gb) return;
    this._gb = gb; document.body.style.setProperty('--guide-b', gb + 'px');
    const S = this.g.social; if (S && S.panelHTML && S.placeFeed) S.placeFeed();
  }
  // anything else on screen over the card right now? 0 no, 1 yes, 2 yes and wait it out (centred text is measured by
  // its glyphs, not its full-width box)
  overlapped() {
    const c = this.$('.gc'); if (!c) return 0;
    const r = c.getBoundingClientRect(); if (!r.width) return 0;
    this.publishBottom(r);
    const phoneUI = matchMedia(PHONE_UI).matches;
    const range = this.range || (this.range = document.createRange());
    let hit = 0, mini = false;
    for (const [sel, text, kind] of YIELD) {
      for (const e of document.querySelectorAll(sel)) {
        if (e.closest('#guide') || !showing(e)) continue;
        // a live event's panel: on a wide screen it sits below the card (social/util.js); on a phone it goes compact
        // beside it, and the card shrinks to its title only if the two still share a column
        if (kind === 'mini' && phoneUI) { const g = this.el.getBoundingClientRect(), pb = e.getBoundingClientRect(); if (pb.left < g.right + 4 && pb.right > g.left - 4) mini = true; else continue; }
        let b;
        if (text) { range.selectNodeContents(e); b = range.getBoundingClientRect(); } else b = e.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        if (b.left < r.right + 4 && b.right > r.left - 4 && b.top < r.bottom + 4 && b.bottom > r.top - 4) hit = Math.max(hit, kind ? 2 : 1);
      }
    }
    if (mini !== !!this.mini) { this.mini = mini; this.el.classList.toggle('mini', mini); this.ovT = 0.03; return this.yielding || 0; }   // (measure again at the new size)
    return hit;
  }
}
// on screen: it and everything it sits in are displayed, visible and not faded out
function showing(e) {
  for (let x = e; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; }
  return true;
}
// what the card makes way for: [selector, measure its text rather than its box, kind]. Most things pass in seconds, so
// the card waits up to HOLD seconds for them. A live event's panel can stay for minutes: while it's up the card shrinks
// to its title line ('mini'), and only waits it out if even that is in the way.
const PHONE_UI = '(max-width: 700px), (pointer: coarse) and (max-height: 500px)';
const YIELD = [['#banner .bk', true], ['#banner .bt', true], ['#banner .bs', true], ['#celebrate .band'], ['#fun-splash .band'], ['#fun-call', true], ['#fun-count', true],
  ['#web-ui .wu-hint'], ['#web-ui .wu-card'], ['#web-ui .wu-cue'], ['#soc-card'], ['#soc-panel', false, 'mini'], ['#toasts .toast'], ['#fun-polaroid'], ['#chimes']];
const HOLD = 20;   // (never hidden for good behind something that stays: a stuck toast, say)
