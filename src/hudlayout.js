// What shows where on the screen, and in what order. Every message, card, prompt, banner, pin and panel goes through this
// one rule, so nothing the game puts over the picture covers anything else, or your character:
//   · SEATS lists the pieces, most important first. Each has a home: where its own CSS puts it (on phones, the seating
//     plan in STYLE below). Everything is measured, never assumed: long names, large text and notches just work.
//   · What is on screen is seated in that order. A piece whose home is taken (by a control, by your character's head and
//     shoulders, by something more important) goes to the nearest free spot; with none free it tries its smaller looks
//     (less); a card that can take less room (gives) then does; and with still no room the piece waits its turn: not
//     drawn, its clock stopped, back as soon as there is a place for it.
//   · Waiting has an end, whatever the screen's size, the text's size and the mix of messages: after PATIENCE (at once, if
//     it wouldn't fit with the screen to itself either) it needs to be clear of your head only; after twice that it may
//     stand over you, and goes before the cards that stay; then the ones behind it go ahead; and what has found no place
//     after LET_GO is let go.
//   · Nothing goes back and forth. What is up stays where it is until something more important needs the spot, or you
//     walk under it and there is a clear one; by itself it moves only to a place that nothing else has (better()).
//   · A big moment (a medal, a new semester) has the screen: news waits until it is over, and whatever is in its way
//     steps out for that long.
//   · What can't be seen takes no room, and what you opened yourself (the chat box) is a control, at its own place.
//   · New messages need nothing: a new child of #hud (as news) or a small fixed panel on <body> (as what you are doing)
//     is found and seated by itself. To rank it, or give it smaller looks or a phone home, add a line to SEATS.
//   · A message's time runs only while it can be read. Whoever shows one counts it down with tick() (a stack of lines:
//     clock(); an end on the clock: until()); CSS animations stop by themselves. Things that follow a place in the world
//     (pins, speech bubbles) step round the rest: pin(), taken().
// Cheap: a look eight times a second and whenever a piece changes, new places only when something has moved.
// tools/hud-check.mjs (npm run hud) plays a first visit at eight phone sizes and fails on any overlap, and on anything asked for that is never seen.
import * as THREE from 'three';

export const PHONE = '(max-width: 700px), (pointer: coarse) and (max-height: 500px)';
const SIDE = '(pointer: coarse) and (max-height: 500px) and (orientation: landscape)';   // a phone on its side
const SHORT = '(max-width: 700px) and (max-height: 700px), (pointer: coarse) and (max-height: 380px)';   // ... and one with the browser's bars taking their share
const MOUSE = (q) => `${q} and (min-width: 701px) and (pointer: fine), ${q} and (min-width: 701px) and (min-height: 501px)`;   // (a window on a laptop, or a tablet; not a phone on its side)
const SMALL_WINDOW = `${MOUSE('(max-width: 1000px)')}, ${MOUSE('(max-height: 560px)')}`, NARROW_WINDOW = MOUSE('(max-width: 1000px)');
const TINY = '(max-width: 700px) and (max-height: 590px) and (orientation: portrait)';

// ---------------------------------------------------------------------------------------------- the pieces
// groups, most important first
const NOW = 0;     // what you are doing this second: a dialogue, a race, a countdown, the thing to press
const CARD = 1;    // cards that teach or ask, and the big moments
const HELP = 2;    // what you are following: the goal, an event's panel, the suit's hints
const NEWS = 3;    // tips, toasts, place names, and whatever SEATS doesn't know
const EXTRA = 4;   // nice to have: a snapshot, a board, the feed
//   on     the selector it matches while it's up ('': any time it can be seen)
//   anim   a CSS animation is its whole life
//   ink    what of it is painted ('text': its words and buttons; a selector: those children)
//   out    what of it stands out of its own box (the name on a conversation)
//   must   never waits: with no room left it covers the character rather than not be there
//   stay   rather smaller at home than whole somewhere else (moving costs it three times as much)
//   still  at home or not at all
//   shy    never over you, however long it waits (it says nothing the compass doesn't)
//   aboard you are in it, so it needn't keep clear of you
//   flash  a second's effect: now or not at all
//   moment it has the screen: news waits until it is over
//   less   smaller looks, a class more each, or a function (el, level) => false when there are no more
//   toll   what a look costs, instead of LESS each
//   gives  takes a smaller look to let something else be seen
//   read   on a phone: the look it takes once there has been time to read it (keep())
//   grow   more of it comes in while it's up
//   busy   its words change every frame
const SEATS = [
  { q: '#fun-dlg', g: NOW, out: '.nm', must: true, busy: true },
  { q: '#chimes', g: NOW, on: '', must: true },
  { q: '#cannon-ui .cu-aim', g: NOW, on: '.aim > *', must: true, busy: true, aboard: true },
  { q: '#cannon-ui .cu-fly', g: NOW, on: '.fly > *', must: true, busy: true },
  { q: '#soc-res', g: NOW, must: true },
  { q: '#fun-race', g: NOW, on: '', ink: 'text', must: true, stay: true, busy: true, less: ['slim'] },
  { q: '#fun-tip', g: NOW, on: '.on', must: true, stay: true },
  { q: '#fun-count', g: NOW, anim: true, ink: 'text', must: true },
  { q: '#soc-count', g: NOW, anim: true, ink: 'text', must: true },
  { q: '#status', g: NOW, on: '', ink: 'text', must: true, busy: true },
  { q: '#fun-meter', g: NOW, must: true, busy: true },
  { q: '#soc-moves', g: NOW, must: true, busy: true },
  { q: '#web-ui .wu-cue', g: NOW, must: true },
  { q: '#prompt', g: NOW, must: true, less: ['slim', 'slimmer'], toll: (l) => [0, 50, 260][l] },   // (two lines are fine; four only if there is nowhere else)
  { q: '#fun-call', g: NOW, anim: true, ink: 'text', flash: true },
  { q: '#soc-call', g: NOW, anim: true, ink: 'text', flash: true },
  { q: '#web-ui .wu-pop', g: NOW, on: '.go', anim: true, ink: 'text', flash: true },
  { q: '#sem-up', g: CARD, anim: true, ink: '.su', stay: true, moment: true, less: ['tight', 'bare'] },
  { q: '#class-up', g: CARD, anim: true, stay: true, less: ['slim'] },
  { q: '#fun-splash', g: CARD, anim: true, ink: '.band', stay: true, moment: true, less: ['slim'] },
  { q: '#celebrate', g: CARD, anim: true, ink: '.band', stay: true, moment: true, less: ['slim'] },
  { q: '#soc-card', g: CARD, must: true, busy: true, less: ['slim', 'row'] },
  { q: '#guide', g: CARD, on: '.vis', stay: true, less: ['slim', 'mini'], gives: true, read: 2 },
  { q: '#goal', g: HELP, on: '', ink: 'text', stay: true, shy: true, less: ['slim'] },
  { q: '#web-ui .wu-hint', g: HELP },
  { q: '#web-ui .wu-card', g: HELP },
  { q: '#soc-panel', g: HELP, less: ['slim'], gives: true, busy: true },
  { q: '#sky-streak', g: HELP, ink: '.ss-card, .ss-note', busy: true, less: ['slim'] },
  { q: '#travel .coach', g: NEWS, less: ['narrow'] },
  { q: '#banner', g: NEWS, on: '.show', ink: 'text', stay: true, less: ['slim', 'mini'] },
  { q: '#toasts', g: NEWS, on: ':not(:empty)', less: stack, toll: stackToll, grow: true },
  { q: '#share-toast', g: NEWS, on: '' },
  { q: '#soc-chat', g: EXTRA, on: ':not(.open)', ink: '.ln:not(.gone)', less: ['slim'] },   // (slim: the newest line only)
  { q: '#soc-feed', g: EXTRA, on: ':not(:empty)' },
  { q: '#fun-polaroid', g: EXTRA, shy: true },
  { q: '#hc-pad', g: EXTRA },
  { q: '#lockhint', g: EXTRA, on: '' },
  { q: '#flylabel', g: EXTRA, on: '', ink: 'text' },   // (the title: the name of the place the camera is over)
  { q: '#hint', g: EXTRA, on: '', ink: 'text', still: true },
  { q: '#credit', g: EXTRA, on: '', ink: 'text', still: true },
];
// the controls and gauges: they stay put, and everything keeps clear of them (WORDS: of their words, not their boxes)
const FIXED = '#mini .mapbox, #mini #speedo, #menubtn, #fun-pts, #compass, #travel .dock, #tbtns, #ttravel, #tweb button, #soc-tb button, #soc-chat.open';
const WORDS = '#mini .loc, #mini .clock, #mini .peers, #travel .ctx';
const TITLE = ['#tmenu button', '#curtain > *:not(#tmenu), #tmenu > *, #unofficial'];   // (the same two for the title)
// not pieces: layers (their children are), full screens, sparks
const LAYERS = '#hud, #soc, #signs-ui, #travel, #web-ui, #cannon-ui, #touch, #mini, #soc-tb, #tweb, #journal, #gl, #curtain, #title, .modal, .fun-card, .fun-spark, canvas, script, style, link, noscript, template, #hl-safe';

// the toasts are a stack: all of them; set tighter; in a narrow column (there is room beside you when there is none
// above or below); the same with only two or one of them, the newer ones waiting for the ones before; and at the very last
// one in small type, whatever the text size (a long message on a very small phone)
function stack(el, l) {
  const n = el.children.length, few = n > 2 ? [n, 2, 1] : n > 1 ? [n, 1] : [n], small = l > few.length * 2, shown = small ? 1 : few[l ? (l - 1) >> 1 : 0]; if (l > few.length * 2 + 1) return false;
  el.classList.toggle('tight', l > 0); el.classList.toggle('narrow', !small && l > 0 && !(l & 1)); el.classList.toggle('small', small);
  for (let i = 0; i < n; i++) el.children[i].classList.toggle('later', i >= shown);
  return true;
}
function stackToll(l) { return l ? ((l - 1) >> 1) * 150 + (l & 1 ? 30 : 60) : 0; }   // (used in the table above, so a function: a const would not be there yet)

const GAP = 8, EDGE = 8, SKIN = 3;   // px between pieces, to the edge of the screen, and to your character
const LESS = 50;                     // px it would rather move than take the next smaller look
const LEGS = 150;                    // ... and than stand over your character's legs, when it has to leave home
const LOOK = 0.12, AGAIN = 0.5;      // s between looks; between tries for whatever waits or is away from home
const PATIENCE = 3;                  // s it waits, at most, for a place clear of all of you; then clear of your head will do (a very small screen)
const LET_GO = 20;                   // s after which a message that has found no place at all is let go (longer than any card stays)
const FADE = 0.4;                    // s a piece that is fading out keeps its place; then whatever waits for it may have it
const NEWBORN = 0.25;                // s a new message holds back, so that what comes up together is seated together
const GONE = 2;                      // s no fade takes longer than: what can be seen after that has another reason to be there
const BETTER = 0.4;                  // s a better place has to have been free before what is up moves there
const SMALL = 1.5;                   // ... and before a card that made way is whole again, so it doesn't grow and shrink between two messages
const CAN_MOVE = typeof CSS === 'undefined' || !CSS.supports || CSS.supports('translate', '1px');   // (not in a browser from before mid-2022: everything stays at home, or waits)
const OFF = 0, UP = 1, WAIT = 2;

const STYLE = `
#hl-safe { position: fixed; left: var(--sal); top: var(--sat); right: var(--sar); bottom: var(--sab); visibility: hidden; pointer-events: none; }
/* waiting its turn: not drawn and it takes no taps, but still there, so its size is known and its animations hold
   (hl-skip: they don't: a second's effect that found no room, or a message that was let go) */
.hl-wait, .hl-skip, #toasts .toast.later { clip-path: inset(50%) !important; pointer-events: none !important; }
.hl-wait *, .hl-skip * { pointer-events: none !important; }
.hl-wait, .hl-wait *, #toasts .toast.later { animation-play-state: paused !important; }
#toasts .toast.later { position: absolute; }

/* ---- the phone seating plan: where each piece sits when it has the screen to itself.
   Held upright: gauges along the top, the goal and the guided start under the compass on the right, an event under the
   map on the left, moments and place names over your head, what to press, tips and news in the gap over the travel
   switch (clear of the column of chat buttons on the right) */
/* the round buttons, on anything played by hand: only what is useful now (travel.js useful()). Jump in the corner, or over
   Down and Dive; the hand beside it; the move you could make (input.js setMove). Behind the dots: Map, Wave, Throw and,
   after dark, the light. (A game, and a world in the telescope, have rows of their own: gamehud.js, planets/index.js) */
body { --tb: 64px; --tbg: 10px; --tvg: 16px; --acts: var(--tb); } body:is(.tb-two, .tb-more) { --acts: calc(2 * var(--tb) + var(--tbg)); }   /* (one row, or two) */
body #ttravel { bottom: calc(14px + var(--acts) + var(--tvg) + var(--sab)); }
body:not(.in-game):not(.offworld) #tbtns { grid-template-columns: none; column-gap: 0; pointer-events: none; } body:not(.in-game):not(.offworld) #tbtns .tb { margin-left: var(--tbg); }
body:not(.in-game):not(.offworld):not(.tb-more) #tbtns .tb:is([data-k="KeyM"], [data-role="light"], [data-role="wave"]:not(.mv)):not(.call),
body:not(.in-game):not(.offworld):not(.tb-hand) #tbtns .tb.act:not(.lit),
body:not(.in-game):not(.offworld):not(.tb-more):not(.tb-two) #tbtns .tb[data-role="throw"]:not(.call), body #tbtns .tb[data-role="light"].day { display: none; }
body:not(.in-game):not(.offworld) #tbtns :is([data-role="jump"], [data-k="KeyM"]) { grid-area: 2 / 4; } body:not(.in-game):not(.offworld) #tbtns .act { grid-area: 2 / 3; } body:not(.in-game):not(.offworld) #tbtns [data-role="wave"] { grid-area: 2 / 2; } body:not(.in-game):not(.offworld) #tbtns [data-role="light"] { grid-area: 2 / 1; }
body.tb-more:not(.in-game):not(.offworld) #tbtns [data-k="KeyM"] { grid-area: 1 / 4; } body.tb-more:not(.in-game):not(.offworld) #tbtns [data-role="throw"] { grid-area: 1 / 3; } body.tb-more:not(.in-game):not(.offworld) #tbtns [data-role="wave"] { grid-area: 1 / 2; } body.tb-more:not(.in-game):not(.offworld) #tbtns [data-role="light"] { grid-area: 1 / 1; }
body.tb-two:not(.in-game):not(.offworld) #tbtns [data-role="jump"] { grid-area: 1 / 4; } body.tb-two:not(.in-game):not(.offworld) #tbtns .tb[data-role="throw"] { grid-area: 2 / 4; } body.tb-two.tb-more:not(.in-game):not(.offworld) #tbtns [data-k="KeyM"] { grid-area: 1 / 3; }
@media ${PHONE} {
  /* the buttons; --low: how much of the screen's foot they take. They are smaller where the screen is short */
  body { --tvh: 50px; --sw: 92px; --low: calc(24px + var(--acts) + var(--tvg) + var(--tvh) + var(--sab)); }
  body #tbtns { grid-template-columns: repeat(3, var(--tb)); gap: var(--tbg); } body #tbtns .tb { width: var(--tb); height: var(--tb); }
  body #ttravel button { height: var(--tvh); }
  body #tweb { bottom: calc(var(--low) + 8px); flex-direction: column; align-items: center; } body #tweb .tw-swing { width: var(--sw); height: var(--sw); } body #tweb .tw-launch { width: var(--tb); height: var(--tb); }
  body #soc-tb { bottom: calc(var(--low) + 22px); }
  body #compass { top: calc(52px + var(--sat)); }
  body #goal { top: calc(100px + var(--sat)); right: calc(10px + var(--sar)); max-width: calc(100vw - 212px); }
  body #guide { top: calc(138px + var(--sat)); right: calc(10px + var(--sar)); }
  body #banner, body #celebrate, body #fun-splash { top: 29%; }
  body #sem-up { top: 25%; } body #sem-up.grad { top: 36%; } body #fun-splash.hi { top: 8%; }
  body #soc-card { left: calc(10px + var(--sal)); right: calc(90px + var(--sar)); top: calc(204px + var(--sat)); bottom: auto; width: auto; }
  body #web-ui .wu-hint, body #web-ui .wu-cue, body #status, body #fun-race { top: calc(208px + var(--sat)); bottom: auto; }
  body #soc-panel, body #hc-pad, body #sky-streak { left: calc(10px + var(--sal)); right: auto; top: calc(204px + var(--sat)); }
  body #soc-chat:not(.open) { left: calc(10px + var(--sal)); bottom: auto; top: calc(232px + var(--sat)); width: min(66vw, 300px); }
  body #soc-feed { right: calc(10px + var(--sar)); top: calc(150px + var(--sat)); }
  body #fun-polaroid { right: calc(12px + var(--sar)); top: 22%; }
  body #hud #prompt { bottom: calc(var(--low) + 10px); max-width: calc(100vw - 20px); padding: 7px 18px 7px 9px; line-height: 1.2; }
  body #hud #prompt.slim { max-width: 66vw; } body #hud #prompt.slimmer { max-width: 46vw; }
  body #toasts, body #travel { left: calc(10px + var(--sal)); right: calc(92px + var(--sar)); top: auto; bottom: calc(var(--low) + 10px); }
  body #toasts { align-items: stretch; }
  body #fun-meter { bottom: calc(var(--low) + 22px); left: calc(16px + var(--sal)); transform: none; width: calc(100vw - 130px); }
  body #soc-moves { bottom: calc(var(--low) + 32px); }
  #flylabel { left: auto; right: calc(20px + var(--sar)); top: calc(18px + var(--sat)); bottom: auto; text-align: right; }
  body.playing #credit { left: calc(10px + var(--sal)); right: auto; max-width: calc(100vw - 246px); pointer-events: none; }   /* (the buttons have the other corner; it's a link, and thumbs are here) */
  body #soc-tb { flex-wrap: wrap-reverse; max-height: calc(100vh - var(--low) - 226px); }   /* (a second column beside the first on a short phone) */
}
@media ${SHORT} { body { --tb: 56px; --tbg: 8px; --tvg: 8px; --tvh: 44px; --sw: 80px; } }
@media ${TINY} { body { --tb: 50px; --tbg: 6px; --tvh: 40px; --sw: 72px; } body #tbtns .tb { font-size: 12.5px; } body #tbtns .tb svg { width: 21px; height: 21px; } }
/* On its side: the compass across the top beside the map, everything that speaks to you in one column under it (--hx,
   --hw) over your head, the goal over the travel switch, what to press at your feet */
@media ${SIDE} {
  body { --hx: calc(206px + var(--sal)); --hw: min(326px, calc(100vw - 376px - var(--sal) - var(--sar))); --hy: calc(56px + var(--sat)); }
  body #tweb { flex-direction: row; align-items: flex-end; }
  body #compass { left: calc(144px + var(--sal)); right: auto; width: clamp(180px, calc(100vw - 460px - var(--sal) - var(--sar)), 400px); top: calc(8px + var(--sat)); }
  body #goal { top: var(--hy); max-width: min(280px, calc(100vw - 226px - var(--hw) - var(--sal) - var(--sar))); }
  body #guide, body #banner, body #celebrate, body #fun-splash, body #sem-up, body #sem-up.grad, body #soc-card, body #toasts, body #travel {
    left: var(--hx); right: auto; width: var(--hw); top: var(--hy); bottom: auto; }
  body.gd-alone #guide { left: calc(12px + var(--sal)); top: calc(12px + var(--sat)); }   /* (no map yet: in its corner, so that June, straight ahead, can be seen) */
  body #web-ui .wu-hint, body #web-ui .wu-cue, body #status, body #fun-race { left: calc(var(--hx) + var(--hw) / 2); top: var(--hy); max-width: var(--hw); }
  body #soc-panel, body #hc-pad, body #soc-chat:not(.open) { top: calc(188px + var(--sat)); }
  body #sky-streak { left: calc(var(--hx) + var(--hw) / 2 - 63px * var(--s)); top: var(--hy); }   /* (not under your left thumb) */
  body #hud #prompt { bottom: calc(12px + var(--sab)); max-width: calc(100vw - 260px); }
  body #fun-meter { left: var(--hx); width: calc(100vw - 206px - 246px - var(--sal) - var(--sar)); bottom: calc(14px + var(--sab)); }
  body #soc-moves { bottom: calc(12px + var(--sab)); left: calc(50% - 80px); }
  body #soc-tb { right: calc(232px + var(--sar)); bottom: calc(14px + var(--sab)); max-height: calc(2 * var(--tb) + var(--tbg) + var(--tvg) - 8px); gap: 7px; } body #soc-tb button { width: 46px; height: 46px; }   /* (beside the other buttons, and out of the way while the switch shows all five) */
  body.guide-p-suit #soc-tb { visibility: hidden; }
  body:has(#ttravel:is(.open, .call)) #soc-tb { visibility: hidden; }
}
/* A small window on a laptop (or the page made larger, which is the same): a smaller map with the speed on top of it, the
   chat low enough to be seen; and in a narrow one the compass keeps off the acorns, and what sits in the middle of the
   screen's foot moves over, clear of the map */
@media ${SMALL_WINDOW} {
  body #mini, body #mini .mapbox, body #mini canvas { width: 150px; } body #mini .mapbox, body #mini canvas { height: 150px; } body #mini #speedo { left: 0; right: auto; bottom: calc(100% + 6px); }
  body #soc-chat { bottom: calc(250px + var(--sab)); } body #soc-chat .log, body #soc-chat.open .log { max-height: calc(100vh - 342px); }
}
@media (max-width: 340px) { #flylabel { display: none; } }   /* (the title's own lines need all of it) */
@media ${NARROW_WINDOW} {
  body #compass { left: min(50%, calc(100vw - 385px)); width: clamp(140px, calc(100vw - 600px), 460px); }
  body #soc-chat { width: calc(50vw - 102px); } body #soc-chat .box { flex-wrap: wrap; } body #soc-chat .who { order: 9; flex-basis: 100%; padding-bottom: 3px; }
  body #travel, body #fun-dlg, body #cannon-ui .cu-aim, body #cannon-ui .cu-fly { left: calc(50% + 83px); }
  body #fun-dlg, body #cannon-ui .cu-aim { width: min(calc(720px * var(--s)), calc(100vw - 206px)); } body #cannon-ui .cu-aim { max-width: 560px; }
}
`;

const range = document.createRange();
const box = (r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
const join = (b, r) => { if (r.width < 1 || r.height < 1) return b; if (!b) return box(r); b.x0 = Math.min(b.x0, r.left); b.y0 = Math.min(b.y0, r.top); b.x1 = Math.max(b.x1, r.right); b.y1 = Math.max(b.y1, r.bottom); return b; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hit = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
const far = (x, y) => Math.hypot(x * 1.15, y) + (Math.abs(x) > 1 ? 14 : 0);
const near = (a, b) => Math.abs(a.x0 - b.x0) < 0.6 && Math.abs(a.x1 - b.x1) < 0.6 && Math.abs(a.y0 - b.y0) < 0.6 && Math.abs(a.y1 - b.y1) < 0.6;
// how visible e is, with everything it sits in; soon: once whatever is fading in or out has done so. (Asked of some forty
// elements a look, most of them in the same few boxes: what was found out is kept until the next one)
const known = [new Map(), new Map()];
function seen(e, soon) {
  if (!e || e === document.body) return 1;
  const M = known[soon ? 1 : 0]; let op = M.get(e); if (op !== undefined) return op;
  const t = soon && e.getAnimations().find(a => a.transitionProperty === 'opacity');
  op = t ? +t.effect.getKeyframes().at(-1).opacity : +getComputedStyle(e).opacity;
  if (op > 0.01) op *= seen(e.parentElement, soon);
  M.set(e, op); return op;
}
// the box of the words, buttons and bars in e
function words(e) {
  let b = null; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim()) { range.selectNodeContents(n); b = join(b, range.getBoundingClientRect()); }
  for (const k of e.querySelectorAll('button, .bar, .qbar')) b = join(b, k.getBoundingClientRect());
  return b;
}

export class HudLayout {
  constructor(hud) {
    this.phone = matchMedia(PHONE);
    this.hud = hud; this.g = hud.g;
    const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
    this.safe = document.createElement('div'); this.safe.id = 'hl-safe'; document.body.appendChild(this.safe);
    this.pieces = SEATS.map((s, i) => this.piece(s, i));
    this.walls = [];     // what is taken: the controls, then each piece as it is seated
    this.claims = [];    // the pins and speech bubbles of this frame
    this.me = null;      // your character on screen, head to hips
    this.head = this.legs = null;   // ... the part above the shoulders, and the part below the hips
    this.guard = null;   // what of it the piece being seated keeps clear of
    this.on = false; this.t = 0; this.lookT = 0; this.againT = 0; this.big = false; this.fails = 0; this.failT = 0; this.sig = 0; this.dirty = true; this.found = false; this.all = null;
    this.v = new THREE.Vector3();
    this.mo = new MutationObserver((r) => this.heard(r));
    this.ro = new ResizeObserver(() => { this.dirty = true; });
    const fit = () => { this.W = innerWidth; this.H = innerHeight; this.dirty = true; for (const p of this.pieces) p.sizes.length = 0; };   // (kept: asking for them makes the browser lay the page out)
    fit(); addEventListener('resize', fit);
  }
  piece(s, rank) {
    return { on: '.on', el: null, ...s, rank, st: OFF, going: false, cut: false, to: null, box: null,
      over: 0,                                   // 0 it is clear of you; 1 of your head; 2 it isn't
      late: 0,                                   // how much of that it may do by now
      ends: !!s.anim, let: false, first: false,  // a message with an end: it can be let go; it has waited long enough to go first
      told: false, run: null,                    // ... its owner knows; the animation it was (another one: another message)
      dark: 0, wait: 0, gone: 0, freeT: 0, fresh: 0, left: 0,
      x: 0, y: 0, tx: 0, ty: 0,                  // where it is drawn and where it is going, from home
      home: null, lvl: 0, dom: 0, look: 0, sizes: [] };   // its box at home, at the look (lvl) it is measured for; the look its classes have now; the one it was given; every look measured so far
  }

  // ------------------------------------------------------------------ for the rest of the game
  of(el) { return this.pieces.find(p => p.el === el) || null; }
  // can't it be read right now, though it will be? It waits its turn, or its owner has it hidden, or something covers the
  // whole screen: "Getting ready…", a menu, a results card, photo mode (a CSS animation runs on behind those)
  waiting(el) { const p = this.of(el); return !!p && !p.let && this.fails < 3 && (p.st === WAIT || (!p.anim && (!this.on || !!this.g.arriving || p.dark >= 0.5))); }
  // the time a message has left: it runs while it can be read, and there is none left once it is let go
  tick(el, left, dt) { const p = this.of(el); if (p) p.ends = true; return p && p.let ? (p.told = true, 0) : this.waiting(el) ? left : left - dt; }
  // the same for one that ends at a time on the clock (performance.now())
  until(el, end) {
    const p = this.of(el), now = performance.now(); if (!p) return end;
    if (p.let) { p.told = true; return now - 1; }
    if (!this.waiting(el)) { p.left = 0; return end; }
    if (!p.left) p.left = Math.max(1, end - now);
    return now + p.left;
  }
  // it has just said something new: all of it for a few seconds, whoever else wants the room
  keep(el, sec = 4) { const p = this.of(el); if (p) p.fresh = this.t + sec; }
  // The clocks of a stack of lines (toasts, the players' feed): each one's time (el._left, seconds) runs only while it
  // can be seen, and is cut to three seconds when others are waiting for its place; then it fades. When the stack is let
  // go it is the oldest line that goes: the ones behind it have their own chance
  clock(el, dt) {
    const p = this.of(el), n = el.children.length; if (p) p.ends = true;
    if (!n || this.hud.root.classList.contains('hidden')) return;   // (the title is up: they wait for the game)
    if (p && p.let) { el.children[0].remove(); p.let = false; p.wait = 0; return; }
    if (this.waiting(el)) {   // (no room for the oldest, not even over you: it lets the others go ahead, once)
      const t = el.children[0]; if (p.st === WAIT && p.wait > PATIENCE * 2 + 1 && n > 1 && !t._back) { t._back = true; el.appendChild(t); }
      return;
    }
    const queue = !!el.querySelector('.later');
    for (let i = n - 1; i >= 0; i--) {
      const t = el.children[i]; if (t.classList.contains('later')) continue;
      t._up = (t._up || 0) + dt;
      if (t._out) { if (t._up > t._out) { t.remove(); if (el.children[0]) el.children[0].classList.remove('later'); } }   // (the next one takes its place at once: it needn't wait again)
      else if (t._up > t._left || (queue && t._up > 3)) { t._out = t._up + 0.6; t.style.transition = 'opacity .5s'; t.style.opacity = 0; }
    }
  }
  // a menu or a card over the whole screen: nothing under it can be read
  covered() { return this.hud.modalOpen || !!document.querySelector('.fun-card'); }
  // everything that is taken now, your character too: { x0, y0, x1, y1 } each
  taken() { return this.all || (this.all = this.me ? [...this.walls, this.me] : this.walls.slice()); }
  free(x0, y0, x1, y1, m = 3) { const b = { x0, y0, x1, y1 }; return !this.taken().some(w => hit(b, w, m)) && !this.claims.some(w => hit(b, w, m)); }
  claim(x0, y0, x1, y1) { this.claims.push({ x0, y0, x1, y1 }); }
  // how far up or down b has to step to be clear, at most reach (null: nowhere). was: how far it stood off last frame
  dodge(b, reach, was) {
    const at = (d, m) => this.free(b.x0, b.y0 + d, b.x1, b.y1 + d, m);
    if (at(0, was ? 12 : 3)) return 0;
    const s = this.safeBox || { y0: 0, y1: innerHeight }; let best = null, bc = 1e9;
    for (const list of [this.taken(), this.claims]) for (const w of list) {
      if (w.x0 > b.x1 + 3 || w.x1 < b.x0 - 3) continue;
      for (const d of [w.y0 - 4 - b.y1, w.y1 + 4 - b.y0]) {
        const c = Math.abs(d) - (was && d * was > 0 ? 40 : 0);
        if (Math.abs(d) <= reach && c < bc && b.y0 + d > s.y0 + 2 && b.y1 + d < s.y1 - 2 && at(d, 3)) { best = d; bc = c; }
      }
    }
    return best;
  }
  // A pin: a label (w × h) that follows a place in the world, its foot at x, y. It is centred there; by the side of the
  // screen its words lean in. It steps up or down round whatever is there, does without its words where there's less
  // room, and with none it isn't drawn
  pin(el, x, y, w, h) {
    const s = this.safeBox || { x0: 0, x1: innerWidth }, lean = x + w / 2 > s.x1 - 6 ? 1 : x - w / 2 < s.x0 + 6 ? -1 : 0, side = (lean + 1) / 2;
    if (lean !== el._lean) { el._lean = lean; el.classList.toggle('sr', lean > 0); el.classList.toggle('sl', lean < 0); }
    x += lean * 13;   // (the dot stays on the place)
    const b = { x0: x - w * side, y0: y - h, x1: x + w * (1 - side), y1: y };
    let d = this.dodge(b, 130, el._d), bare = false;
    if (d === null) { bare = true; b.x0 = x - lean * 13 - 13; b.x1 = b.x0 + 26; b.y0 = y - 26; d = this.dodge(b, 90, el._d); }
    if (bare !== !!el._bare) { el._bare = bare; el.classList.toggle('bare', bare); }
    if (d === null) { this.unpin(el); return; }
    const jump = el._off || Math.abs(d - (el._d || 0)) > 14;
    if (el._off !== false) { el._off = false; el.style.visibility = ''; }
    el._d = d; el.style.transform = `translate(${x.toFixed(1)}px, ${(y + d).toFixed(1)}px) translate(${side * -100}%, -100%)`;
    if (jump) this.fade(el, 160);
    el._box = [b.x0, b.y0 + d, b.x1, b.y1 + d]; this.claim(...el._box);
  }
  // a label that is fading out where it last stood: gone at once when something comes there
  fading(el) { if (el._off === false && el._box && !this.free(...el._box, 0)) this.unpin(el); }
  unpin(el) { if (el._off !== true) { el._off = true; el._d = 0; el.style.visibility = 'hidden'; } }

  // ------------------------------------------------------------------ what is there
  // the pieces come and go as their owners build them; anything new is taken in
  scan() {
    this.found = true;
    const H = this.hud.root;
    for (const p of this.pieces) if (p.q && !(p.el && p.el.isConnected)) { p.el = document.querySelector(p.q); p.sizes.length = 0; if (p.el) this.listen(p); }
    this.pieces = this.pieces.filter(p => p.q || p.el.isConnected);
    for (const root of [H, document.body]) {
      this.mo.observe(root, { childList: true });
      for (const e of root.children) {
        if (e._hl || e.matches(LAYERS) || e.matches(FIXED) || e.matches(WORDS) || SEATS.some(s => e.matches(s.q)) || this.of(e)) continue;
        const cs = getComputedStyle(e);   // (a menu, a fade or an overlay is a screen of its own, not a piece on this one)
        if (root === H ? cs.position !== 'absolute' : cs.position !== 'fixed' || +cs.zIndex >= 40) { e._hl = 1; continue; }
        const p = this.piece(root === H ? { g: NEWS, on: '', el: e } : { g: NOW, on: '', el: e, must: true, busy: true }, 90 + this.pieces.length);
        this.pieces.push(p); this.listen(p);
      }
    }
  }
  listen(p) { if (!p.busy) this.ro.observe(p.el); this.mo.observe(p.el, { attributes: true, attributeFilter: ['class', 'style'], ...(p.busy ? {} : { childList: true, characterData: true, subtree: true }) }); }
  heard(recs) {
    for (const r of recs) {
      if (r.type !== 'childList' || (r.target !== document.body && r.target !== this.hud.root)) { this.dirty = true; if (!this.found) return; continue; }
      for (const n of [...r.addedNodes, ...r.removedNodes]) if (n.nodeType === 1 && !n.classList.contains('fun-spark')) { this.found = false; this.dirty = true; return; }
    }
  }
  // is it up? (going: its owner has let go of it and it is fading out)
  look1(p, dt) {
    const e = p.el, gone = p.gone; p.going = false; p.gone = 0;
    if (!e || !e.isConnected) return false;
    let on = !p.on || e.matches(p.on);
    if (!on && (p.st === OFF || (p.q && e.matches(FIXED)))) { p.dark = 0; return false; }   // (or you opened it: a control now, not a piece)
    if (!e.getClientRects().length) return false;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden') return false;
    const op = seen(e);
    const run = p.anim && on ? e.getAnimations().find(a => a.playState !== 'finished') : null;
    if (on && p.let && (p.told || gone || (p.anim && run !== p.run))) { p.let = p.first = p.told = false; p.wait = 0; e.classList.remove('hl-skip'); e.classList.add('hl-wait'); }   // (up again: that is another message)
    if (p.anim) { p.run = run; return !!run; }
    if (!p.on) return op > 0.05;
    if (!on) { p.dark = 0; p.gone = gone + dt; return p.going = op > 0.05 && p.gone < GONE; }
    p.dark = op >= 0.05 ? 0 : p.st === WAIT ? p.dark : p.dark + dt;   // (its owner has it up, but it can't be seen: it takes no room until it can)
    return p.dark < 0.5;
  }
  // the box of what it paints, without our own shift
  measure(p) {
    const e = p.el; let b = null;
    if (p.ink === 'text') b = words(e);
    else if (p.ink) for (const k of e.querySelectorAll(p.ink)) b = join(b, k.getBoundingClientRect());
    else b = join(null, e.getBoundingClientRect());
    if (p.out && b) for (const k of e.querySelectorAll(p.out)) b = join(b, k.getBoundingClientRect());
    if (!b || (!p.q && b.x1 - b.x0 < 60)) return null;   // (nothing there, or a spark)
    if (p.anim) {   // (it scales or slides as it comes and goes: where it is at rest)
      const r = e.getBoundingClientRect(), k = r.width / (e.offsetWidth || 1) || 1, o = e.offsetParent ? e.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, X = o.left + e.offsetLeft + e.offsetWidth / 2, Y = o.top + e.offsetTop + e.offsetHeight / 2;
      return { x0: X + (b.x0 - cx) / k, y0: Y + (b.y0 - cy) / k, x1: X + (b.x1 - cx) / k, y1: Y + (b.y1 - cy) / k };
    }
    b.x0 -= p.x; b.x1 -= p.x; b.y0 -= p.y; b.y1 -= p.y;
    return b;
  }
  // your character, head to hips, as the camera sees it this frame
  readMe() {
    const g = this.g, P = g.player, C = g.camera; this.me = this.head = this.legs = null;
    if (!P || !P.obj || !P.obj.visible || !C || g.state === 'title') return;
    if (document.body.classList.contains('g-room')) return;   // (a game in a room places the camera and you for the picture: its score keeps its corner)
    const v = this.v, W = this.W, H = this.H, rx = Math.cos(g.rig.yaw) * 0.3, rz = Math.sin(g.rig.yaw) * 0.3;
    const m = this._me || (this._me = { x0: 0, y0: 0, x1: 0, y1: 0 }); m.x0 = m.y0 = 1e9; m.x1 = m.y1 = -1e9;
    C.updateMatrixWorld(); let neck = -1e9;
    for (let i = 0; i < 6; i++) {
      const s = i & 1 ? 1 : -1, y = i < 2 ? 1.45 : i < 4 ? 0.95 : 1.8, k = i < 4 ? s : s * 0.4;
      v.set(P.pos.x + rx * k, P.pos.y + y, P.pos.z + rz * k).project(C); if (v.z > 1) return;
      const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H;
      m.x0 = Math.min(m.x0, X); m.x1 = Math.max(m.x1, X); m.y0 = Math.min(m.y0, Y); m.y1 = Math.max(m.y1, Y);
      if (i < 2) neck = Math.max(neck, Y);
    }
    if (m.x1 < 0 || m.x0 > W || m.y1 < 0 || m.y0 > H) return;
    v.set(P.pos.x, P.pos.y, P.pos.z).project(C);
    this.legs = Object.assign(this._legs || (this._legs = {}), { x0: m.x0, x1: m.x1, y0: m.y1, y1: Math.max(m.y1, (1 - v.y) / 2 * H) });
    if (m.y1 - m.y0 > H * 0.4) m.y1 = m.y0 + (m.y1 - m.y0) * 0.36;   // (zoomed right in: the face, at least)
    this.me = m; this.head = { x0: m.x0, x1: m.x1, y0: m.y0, y1: Math.min(m.y1, neck) };
  }

  // ------------------------------------------------------------------ seating
  clear(b, m, mm) {
    for (const w of this.walls) if (hit(b, w, m)) return false;
    return !(this.guard && hit(b, this.guard, mm));
  }
  onMe(p) { return !!this.me && p.st === UP && !p.going && p.over < 2 && !p.aboard && !!p.box && hit(p.box, p.over ? this.head : this.me, 0); }   // (you walked under it)
  inside(b) { const s = this.safeBox; return b.x0 > s.x0 - 3 && b.x1 < s.x1 + 3 && b.y0 > s.y0 - 3 && b.y1 < s.y1 + 3; }
  at(p, x, y) { const h = p.home; return { x0: h.x0 + x, y0: h.y0 + y, x1: h.x1 + x, y1: h.y1 + y }; }
  // put the piece in its look l (0: all of it); false when it hasn't got that many
  wear(p, l) {
    const L = p.less;
    if (typeof L === 'function') { if (!L(p.el, l)) return false; }
    else { if (l > (L ? L.length : 0)) return false; if (L) for (let i = 0; i < L.length; i++) p.el.classList.toggle(L[i], i < l); }
    p.dom = l; return true;
  }
  size(p, l) {
    if (!p.sizes[l]) { if (!this.wear(p, l)) return false; p.sizes[l] = this.measure(p); }
    p.lvl = l; p.home = p.sizes[l]; return !!p.home;
  }
  // the nearest free spot at this size, home first: [x, y, how far] from home
  spot(p) {
    const h = p.home;
    if (this.inside(h) && this.clear(h, 1, 2)) return [0, 0, 0];
    if (p.still || !CAN_MOVE) return null;
    // the free corners between everything that is taken; up or down rather than across
    const s = this.safeBox, w = h.x1 - h.x0, t = h.y1 - h.y0, x0 = s.x0 + EDGE, x1 = s.x1 - EDGE - w, y0 = s.y0 + EDGE, y1 = s.y1 - EDGE - t;
    if (x1 < x0 - 6 || y1 < y0) return null;
    const X = new Set([clamp(h.x0, x0, Math.max(x0, x1)), x0, x1]), Y = new Set([clamp(h.y0, y0, y1), y0, y1]), first = clamp(h.x0, x0, Math.max(x0, x1));
    const edges = (q, m) => { X.add(q.x1 + m).add(q.x0 - m - w); Y.add(q.y1 + m).add(q.y0 - m - t); };
    for (const q of this.walls) edges(q, GAP);
    if (this.guard) edges(this.guard, SKIN);
    const legs = this.legs && !hit(h, this.legs, 0) ? this.legs : null; let best = null, bc = 1e9;
    for (const y of Y) {
      if (y < y0 - 0.5 || y > y1 + 0.5) continue;
      for (const x of X) {
        if (x !== first && (x < x0 - 0.5 || x > x1 + 0.5)) continue;
        let c = far(x - h.x0, y - h.y0); if (c >= bc) continue;
        const b = this.at(p, x - h.x0, y - h.y0); if (legs && hit(b, legs, 0)) c += LEGS;
        if (c < bc && this.clear(b, GAP - 0.6, SKIN - 0.6)) { bc = c; best = [Math.round(x - h.x0), Math.round(y - h.y0), c]; }
      }
    }
    return best;
  }
  // the best place there is for p: near home and large (a smaller look costs as much as moving LESS px)
  best(p, from) {
    let best = null;
    for (let l = from; (!best || this.toll(p, l) < best[2]) && this.size(p, l); l++) {
      const s = this.spot(p), c = s && s[2] * (p.stay ? 3 : 1) + this.toll(p, l);
      if (s && (!best || c < best[2])) best = [s[0], s[1], c, l];
    }
    return best;
  }
  toll(p, l) { return p.toll ? p.toll(l) : l * LESS; }
  // How much of you a piece may cover by now (0 nothing, 1 all but your head, 2 whatever it has to). What waits earns it:
  // the head after PATIENCE, the rest after twice that. What is up has it at once (it isn't taken away because you
  // walked under it), so nothing comes and goes with the time it has waited. Only a message with an end ever covers your head
  due(p) {
    p.most = p.must ? 2 : p.still || p.shy ? 0 : p.ends && p.g < EXTRA ? 2 : 1;
    return p.must || p.st === UP ? p.most : Math.min(p.most, p.wait > PATIENCE * 2 ? 2 : p.wait > PATIENCE ? 1 : 0);
  }
  // would it find no place with the screen to itself either? (then waiting is no use)
  hopeless(p) { const w = this.walls; this.walls = w.slice(0, this.nFixed); const b = this.best(p, 0); this.walls = w; return !b; }
  // a place and a look for p among what is seated already ([x, y] from home; null: it waits). give: the look a card that
  // makes way starts from. (Tried out several times a look: all it leaves behind is p.over, p.lvl and p.home, set anew each time)
  seat(p, give) {
    const fresh = this.t < p.fresh, from = p.gives && !fresh ? Math.min(Math.max(give, p.read && this.phone.matches ? p.read : 0), p.less.length) : 0, keep = p.st === UP && (p.grow || (p.look >= from && !(fresh && p.look)));
    const fits = (l) => { if (!this.size(p, l)) return false; const b = this.at(p, p.tx, p.ty); return this.inside(b) && this.clear(b, 1, 0); };
    for (p.over = 0; p.over <= p.late; p.over++) {
      if (!p.aboard) this.guard = p.over > 1 ? null : p.over ? this.head : this.me;
      if (keep && p.grow) { for (let l = from; this.size(p, l); l++) if (fits(l)) return [p.tx, p.ty]; }   // (it grows where it is)
      else if (keep && fits(p.look)) return [p.tx, p.ty];
      const b = this.best(p, from); if (b) { this.size(p, b[3]); return b; }
      if (!this.me || p.aboard) break;
      if (p.over === p.late && p.late < p.most && this.hopeless(p)) p.late++;
    }
    p.over = 2;
    return p.must && this.size(p, 0) ? [0, 0] : null;
  }
  // everything that is up, in order of importance. What is left without a place, by weight: something more important
  // counts for more, and most of all something that could be read until now
  seatAll(up, give) {
    const walls = this.walls; let left = 0, big = up.some(p => p.moment && p.st !== WAIT);
    walls.length = this.nFixed;
    for (const p of up) {
      this.guard = p.aboard ? null : this.me;
      if (p.going) { p.to = p.box && this.clear(p.box, 1, 0) ? [p.tx, p.ty] : null; if (p.to) walls.push(p.box); continue; }   // (fading out; cut short if something needs the place)
      p.to = null;
      if (p.let || (p.flash && p.st === WAIT)) continue;
      if (p.grow && p.st !== UP && this.t - p.born < NEWBORN) continue;   // (what came in the same breath takes its place first: no message flashes up, gives way and comes back)
      if (big && !p.moment && p.g > NOW) {   // (it stays only if it isn't in the way)
        const b = p.st === UP && p.g < NEWS && this.size(p, p.look) && this.at(p, p.tx, p.ty);
        if (b && this.clear(b, 1, 0)) p.to = [p.tx, p.ty];
      } else { p.to = this.seat(p, give); if (!p.to && !p.flash) left += (EXTRA - p.g) * (p.st === UP ? 3 : 1); }
      if (p.to) { walls.push(this.at(p, p.to[0], p.to[1])); if (p.moment) big = true; }
    }
    this.big = big;
    return left;
  }
  // Whoever had to leave home, or to take less room, goes back once a clearly better place has been free for a moment:
  // free of everything that is up, so it never sends anyone else away
  better(up) {
    const walls = this.walls;
    walls.length = this.nFixed; for (const p of up) if (p.box) walls.push(p.box);
    for (const p of up) {
      if (p.st !== UP || p.going || !(p.tx || p.ty || p.look) || this.big) { p.freeT = 0; continue; }
      const i = walls.indexOf(p.box); walls.splice(i, 1); this.guard = p.aboard ? null : this.me;
      const now = this.toll(p, p.look) + (p.tx || p.ty ? far(p.tx, p.ty) * (p.stay ? 3 : 1) : 0), b = this.best(p, 0);
      if (!b || b[2] > now - 30) p.freeT = 0; else if (!p.freeT) p.freeT = this.t; else if (this.t - p.freeT > (p.gives ? SMALL : BETTER)) { this.size(p, b[3]); p.to = b; p.over = p.freeT = 0; this.settle(p); }
      this.size(p, p.look); if (p.dom !== p.look) this.wear(p, p.look);
      walls.push(p.box);
    }
  }
  settle(p) {
    const e = p.el, was = p.st;
    if (!p.to) {
      p.box = null; p.over = 0;
      if (p.going) { if (!p.cut) { p.cut = true; e.classList.add('hl-skip'); } return; }
      if (p.lvl !== p.dom && p.sizes[p.dom]) this.size(p, p.dom);   // (it is measured as it is dressed, or it would look changed every time)
      if (was !== WAIT) { p.st = WAIT; p.tx = p.ty = 0; this.move(p, 0, 0); e.classList.add(p.flash ? 'hl-skip' : 'hl-wait'); }
      if (p.let) { e.classList.remove('hl-wait'); e.classList.add('hl-skip'); }
      return;
    }
    if (p.going) return;
    if (p.dom !== p.lvl) this.wear(p, p.lvl);
    p.look = p.lvl;
    const x = p.to[0], y = p.to[1]; p.box = this.at(p, x, y); p.st = UP;
    if (was === UP && x === p.tx && y === p.ty && !p.cut) return;
    p.tx = x; p.ty = y; p.freeT = 0;
    if (was !== UP) this.move(p, x, y);
    if (was === WAIT || p.cut) { p.cut = false; e.classList.remove('hl-wait', 'hl-skip'); this.fade(e, 200); }
    else if (was === UP && Math.hypot(x - p.x, y - p.y) > 60) { this.move(p, x, y); this.fade(e, 200); }   // (a long way: there, not across; step() glides the rest)
  }
  move(p, x, y) { p.x = x; p.y = y; p.el.style.translate = x || y ? `${Math.round(x)}px ${Math.round(y)}px` : ''; }
  fade(e, ms) { try { e.animate([{ opacity: 0, offset: 0 }], { duration: ms, easing: 'ease-out' }); } catch { /* it just appears */ } }
  drop(p) {   // gone: left as its owner made it
    if (p.st === OFF) return;
    if (p.el) { p.el.classList.remove('hl-wait', 'hl-skip'); this.move(p, 0, 0); if (p.dom) this.wear(p, 0); }
    p.st = OFF; p.box = null; p.tx = p.ty = p.freeT = p.lvl = p.dom = p.look = p.over = p.wait = p.left = 0; p.going = p.cut = p.let = p.first = p.told = false; p.sizes.length = 0; p.born = 0;   // (not p.dark: look1 knows when it can be seen again)
  }

  // ------------------------------------------------------------------ a look at the screen
  // a number for a box and what is in it: nothing has changed while the sum of them stays the same
  mark(b, k) { return Math.imul(Math.round(b.x0) * 7 + Math.round(b.y0) * 8191 + Math.round(b.x1) * 131 + Math.round(b.y1) * 524287 + k * 31, 1103515245) >> 3; }
  sum(up) { let s = this.fixSum; for (const p of up) s = (s + (p.home ? this.mark(p.home, (p.rank * 16 + p.lvl) * 8 + p.st * 2 + (p.going ? 1 : 0)) + (p.read && this.t < p.fresh ? 77 : 0) : 1)) | 0; return s; }
  look(dt) {
    known[0].clear(); known[1].clear();
    if (!this.found) this.scan();
    this.safeBox = box(this.safe.getBoundingClientRect()); this.W = innerWidth; this.H = innerHeight;
    const walls = this.walls; walls.length = 0; this.fixSum = this.W * 31 + this.H;
    const lists = this.g.state === 'title' ? TITLE : [FIXED, WORDS];
    for (const q of lists) for (const e of document.querySelectorAll(q)) {
      if (!e.getClientRects().length) continue;
      if (getComputedStyle(e).visibility === 'hidden' || seen(e, true) < 0.05) continue;
      const b = q === lists[1] ? words(e) : join(null, e.getBoundingClientRect()); if (!b) continue;
      walls.push(b); this.fixSum = (this.fixSum + this.mark(b, 1)) | 0;
    }
    this.nFixed = walls.length;
    const up = []; let restless = false, touched = false;
    for (const p of this.pieces) {
      if (!this.look1(p, dt)) { this.drop(p); continue; }
      if (!p.born) p.born = this.t;
      const h = this.measure(p);
      if (!h || (!p.q && h.x1 - h.x0 > this.W * 0.97 && h.y1 - h.y0 > this.H * 0.6)) { this.drop(p); continue; }   // (nothing painted; or a screen of its own after all)
      if (!p.going) {
        if (p.grow && p.n !== p.el.children.length) { p.n = p.el.children.length; p.sizes.length = 0; touched = true; }   // (its looks go by how many there are)
        if (!p.sizes[p.dom] || !near(p.sizes[p.dom], h)) p.sizes.length = 0;   // (it says something else now)
        p.sizes[p.dom] = p.home = h; p.lvl = p.dom; if (p.st === UP) p.box = this.at(p, p.tx, p.ty);
      }
      p.wait = p.st !== WAIT ? 0 : this.big && !p.moment ? p.wait : p.wait + dt;   // (while a big moment has the screen, nobody's patience is tried)
      if (p.ends && p.st === WAIT && !p.let) { if (p.wait > LET_GO) p.let = touched = true; else if (p.wait > PATIENCE * 2 && p.g < EXTRA) p.first = true; }
      p.late = this.due(p);
      if ((p.st === WAIT && !p.let) || p.over || p.dom || p.tx || p.ty) restless = true;
      if (p.going && p.gone >= FADE && p.gone - dt < FADE) touched = true;
      if (this.onMe(p)) touched = true;
      up.push(p);
    }
    this.againT -= dt;
    if (this.sum(up) === this.sig && !touched && !(restless && this.againT <= 0)) { for (const p of up) if (p.box) walls.push(p.box); return; }
    this.againT = AGAIN;
    const turn = (p) => (p.going ? (p.gone < FADE ? 0.5 : 9) : p.g > NOW && p.g < EXTRA && (p.must || p.first) ? (p.must ? 0.6 : 0.7) : p.g);
    up.sort((a, b) => turn(a) - turn(b) || !!b.moment - !!a.moment || (a.g > NOW && (b.st === UP) - (a.st === UP)) || a.rank - b.rank);
    // something is left without a place: the cards that can make way take less room, as far as that helps
    let most = 0, give = 0, last = 0, left = this.seatAll(up, 0); for (const p of up) if (p.gives && !p.going) most = Math.max(most, p.less.length);
    for (let k = 1; left && k <= most; k++) { const n = this.seatAll(up, last = k); if (n < left) { left = n; give = k; } }
    if (last !== give) this.seatAll(up, give);
    for (const p of up) this.settle(p);
    this.better(up);
    this.sig = this.sum(up);
  }

  // ------------------------------------------------------------------ per frame, after everything else has had its say
  // (an error here must not cost the game: the pieces go back to where their owners put them, and it tries again; after
  // the third within a minute they stay there)
  step(dt) {
    if (this.fails > 2) return;
    try { this.run(dt); } catch (e) {
      console.error('hud layout', e); this.fails = this.t - this.failT > 60 ? 1 : this.fails + 1; this.failT = this.t; this.on = false; this.walls.length = this.claims.length = 0; this.me = this.all = null; this.dirty = true;
      for (const p of this.pieces) try { this.drop(p); } catch { p.st = OFF; }
    }
  }
  run(dt) {
    const s = this.g.state;
    this.t += dt; this.all = null; this.claims.length = 0;
    this.on = (s === 'title' || (!this.hud.root.classList.contains('hidden') && (s === 'play' || s === 'paused' || s === 'chimes'))) && !this.covered();
    if (!this.on) { this.walls.length = 0; this.me = null; this.dirty = true; return; }
    const recs = this.mo.takeRecords(); if (recs.length) this.heard(recs);
    this.readMe();
    this.lookT -= dt;
    if (!this.dirty && this.me && this.pieces.some(p => this.onMe(p))) this.dirty = true;
    if (this.dirty || this.lookT <= 0) { this.look(LOOK - Math.max(0, this.lookT)); this.lookT = LOOK; this.dirty = false; }
    for (const p of this.pieces) {
      if (p.st !== UP || (p.x === p.tx && p.y === p.ty)) continue;
      const k = 1 - Math.exp(-dt * 16), x = p.x + (p.tx - p.x) * k, y = p.y + (p.ty - p.y) * k;
      if (Math.abs(p.tx - x) < 0.6 && Math.abs(p.ty - y) < 0.6) this.move(p, p.tx, p.ty); else this.move(p, x, y);
    }
    this.mo.takeRecords();   // (what we just did ourselves)
  }
}
