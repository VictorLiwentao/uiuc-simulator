// How you get around, as its own piece of the HUD:
//   · the travel dock (bottom centre on desktop; above the buttons on phones, where it shows only the way you are going
//     now and a tap opens Walk / Bike / Board / Suit / Cannon): which mode you're in, the key for each, click or tap to
//     switch. Altitude shows while you fly. On phones the dots beside it open the buttons you rarely need.
//   · the control line above the dock: the keys for the mode you're in (Space climb, C descend, Shift boost, V land on
//     the board; pedal, sprint, bell on the bike). It lights up when you switch, then settles.
//   · coaching: short tips that appear only when someone hasn't found a control yet (high up on the board and never
//     pressed C: "Hold C to fly down"), with the key pulsing. Each tip stops for good once you've used that control, and
//     shows at most three times. What you've learned is remembered on this device.
import { isTouch } from './config.js';
import { say } from './input.js';

const ICON = {
  foot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.2" cy="4.2" r="2.1"/><path d="M12.6 7.4 11 13.4M11 13.4 8.6 21M11 13.4l3 3.2.9 4.4M12.3 8.8 8.6 11.6M12.3 8.8l3.8 2.6"/></svg>',
  bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16" r="3.6"/><circle cx="18.5" cy="16" r="3.6"/><path d="M5.5 16 9.6 9h6.2M12 16 9.6 9M12 16l3.8-7 2.7 7M8 7h3.4M14.6 6.4h2.6"/></svg>',
  board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 10.6c0-1 .9-1.6 2-1.6h13.6c1.1 0 2 .6 2 1.6s-.9 1.6-2 1.6H5.2c-1.1 0-2-.6-2-1.6z"/><path d="M7 15.4h10M9.4 18.8h5.2" opacity=".55"/></svg>',
  suit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 2.5 12.2 11"/><circle cx="10" cy="13.6" r="2.2"/><path d="M10 15.8v3.4M10 17.2l-2.6 3.2M10 17.2l2.6 3.2M7.4 14.6 5 12.4M12.6 14.6l2.2-2.4"/></svg>',
  cannon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.4 15.6 15.9 7a1.7 1.7 0 0 1 2.4.1l1.1 1.2a1.7 1.7 0 0 1-.2 2.4L9 18.4"/><circle cx="7.9" cy="17.3" r="2.3"/><path d="M3 21.2h10.4M20.4 3.6l1.3-1.3M21.6 6.6l1.6-.1M17.4 2.4l.1-1.6"/></svg>',
};
const MODES = ['foot', 'bike', 'board', 'suit', 'cannon'];
const LABEL = { foot: 'On foot', bike: 'Bike', board: 'Hoverboard', suit: 'Illini Suit', cannon: 'Cannon' };
const KEY = { foot: '', bike: 'B', board: 'V', suit: 'R', cannon: 'K' };
// the control line for each mode (desktop)
const CTX = {
  foot: [['W A S D', 'Move', 'move'], ['Shift', 'Run', 'run'], ['Space', 'Jump', 'jump'], ['C', 'Leap · dive', 'leap'], ['F', 'Throw', 'throw']],
  bike: [['W', 'Pedal', 'move'], ['Shift', 'Sprint', 'boost'], ['Space', 'Hop · skid', 'hop'], ['H', 'Bell', 'bell'], ['C', 'View', 'view'], ['B', 'Get off', 'off']],
  board: [['Space', 'Tap: trick · hold: climb ▲', 'climb'], ['C', 'Descend ▼', 'descend'], ['Shift', 'Boost', 'boost'], ['V', 'Land', 'land']],
  suit: [['Shift', 'Swing', 'swing'], ['Space', 'Jump · zip', 'jump'], ['Click', 'Launch', 'launch'], ['C', 'Dive', 'dive'], ['R', 'Boosted', 'off']],
  cannon: [['Mouse', 'Aim', 'aim'], ['W S', 'Power', 'power'], ['Space', 'Fire', 'fire'], ['K', 'Pack up', 'off']],
};
// tips: id -> [text with keys, text by hand, control to pulse, phone button to pulse] (words-check: say)
const TIP = {
  descend: ['Hold <kbd>C</kbd> to fly down', 'Hold <b>▼ Down</b> to fly down', 'descend', 'throw'],
  climb: ['Hold <kbd>Space</kbd> to fly higher', 'Hold <b>▲ Up</b> to fly higher', 'climb', 'jump'],
  boost: ['Hold <kbd>Shift</kbd> to boost', 'Push the stick all the way out to boost', 'boost', null],
  land: ['Press <kbd>V</kbd> to land and step off', 'Tap <b>Walk</b> to land and step off', 'land', 'walk'],
  bike: ['<kbd>Space</kbd> hops · hold it in a turn to skid · <kbd>B</kbd> to get off', 'Tap <b>Hop</b> to hop, hold it in a turn to skid · tap <b>Walk</b> to get off', 'hop', 'jump'],
  view: ['<kbd>C</kbd> to see over your handlebars', 'Spread two fingers to zoom in and see over your handlebars', 'view', null],
  travel: ['Going far? <kbd>B</kbd> for your bike, <kbd>V</kbd> for the hoverboard', 'Going far? Tap <b>Bike</b> or <b>Board</b> to ride', null, 'travel'],
  light: ['It\'s dark out, so your light came on. <kbd>L</kbd> turns it off and on', 'It\'s dark out, so your light came on. Tap <b>Light</b> to turn it off and on', 'light', 'light'],
  boardIntro: ['Tap <kbd>Space</kbd> for a trick, hold it to climb, <kbd>C</kbd> to descend', 'Tap <b>▲ Up</b> for a trick, hold it to climb, <b>▼ Down</b> to descend', 'climb', 'jump'],
};

export const TRAVEL_CSS = `
#travel { position: absolute; left: 50%; bottom: calc(16px + var(--sab)); transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 9px; pointer-events: none; font-family: var(--ui); color: #f4ead8; transition: opacity .3s; }
#travel.away { opacity: 0; } #travel.away * { pointer-events: none !important; }   /* (not there, not pressed) */
#travel .dock { display: flex; gap: 3px; padding: 4px; border-radius: 999px; background: rgba(12,22,40,.88); border: 1px solid rgba(244,234,216,.2); box-shadow: 0 8px 26px rgba(0,0,0,.4); pointer-events: auto; }
#travel .md { display: flex; align-items: center; gap: 8px; padding: 6px 14px 6px 10px; border-radius: 999px; border: 0; background: transparent; color: inherit; font: 700 calc(14px * var(--s)) var(--ui); letter-spacing: .02em; cursor: pointer; opacity: .72; transition: background .2s, color .2s, opacity .2s, transform .2s; }
#travel .md:hover { opacity: 1; background: rgba(244,234,216,.08); }
#travel .md svg { width: calc(22px * var(--s)); height: calc(22px * var(--s)); flex: none; }
#travel .md kbd { font-size: .78em !important; }
#travel .md.on { background: var(--gold); color: #0d1a30; opacity: 1; }
#travel .md:not(.on) .lb { display: none; }     /* only the mode you're in is spelled out; the others are icon + key */
#travel .md:not(.on) { padding: 6px 12px 6px 11px; }
#travel .md.on kbd { background: rgba(13,26,48,.14) !important; border-color: rgba(13,26,48,.3) !important; color: #0d1a30; }
#travel .md.pop { animation: trPop .45s cubic-bezier(.2,1.6,.4,1); }
#travel .md.call { animation: trCall 1.1s ease-in-out 3; }
@keyframes trPop { from { transform: scale(.82); } to { transform: none; } }
@keyframes trCall { 50% { box-shadow: 0 0 0 4px rgba(255,210,138,.55); opacity: 1; } }
#travel .alt { font-variant-numeric: tabular-nums; font-weight: 800; font-size: .86em; padding-left: 2px; }
#travel .ctx { display: flex; gap: 16px; align-items: center; font-size: calc(13.5px * var(--s)); font-weight: 600; text-shadow: 0 1px 6px rgba(0,0,0,.9); opacity: .55; transition: opacity .6s, transform .4s; white-space: nowrap; }
#travel .ctx.known:not(.hot) { opacity: 0; }
#travel .ctx.hot { opacity: 1; transform: scale(1.06); }
#travel .ctx .k { display: inline-flex; gap: 6px; align-items: center; }
#travel .ctx .k.lit kbd { background: #ffe4b0 !important; color: #0d1a30; border-color: #ffe4b0 !important; box-shadow: 0 0 10px rgba(255,214,140,.55); }
#travel .ctx kbd.pulse, #travel .coach kbd { background: var(--gold) !important; color: #0d1a30; border-color: var(--gold) !important; }
#travel .ctx kbd.pulse { animation: trKey 1s ease-in-out infinite; }
@keyframes trKey { 50% { transform: scale(1.18); box-shadow: 0 0 14px rgba(255,210,138,.9); } }
#travel .coach { display: flex; align-items: center; gap: 10px; padding: 9px 18px 9px 12px; border-radius: 14px; background: rgba(12,22,40,.9); border: 1px solid rgba(201,163,92,.85); box-shadow: 0 10px 30px rgba(0,0,0,.45); font-size: calc(15px * var(--s)); font-weight: 600; opacity: 0; transform: translateY(8px); transition: opacity .3s, transform .3s; max-width: 92vw; white-space: normal; text-align: left; }
#travel .coach.on { opacity: 1; transform: none; }
#travel .coach .ic { width: 26px; height: 26px; border-radius: 50%; background: var(--gold); color: #0d1a30; display: flex; align-items: center; justify-content: center; font-weight: 900; flex: none; font-size: 15px; }
#travel .coach.done .ic { background: #8fe388; }
#travel .coach b { color: #ffd28a; }
/* phones: a Walk / Bike / Board switch above the action buttons */
#ttravel { position: fixed; right: calc(14px + var(--sar)); bottom: calc(168px + var(--sab)); display: flex; padding: 4px; gap: 2px; border-radius: 999px; background: rgba(12,22,40,.72); border: 1px solid rgba(201,163,92,.6); z-index: 17; pointer-events: auto; }
#ttravel button { width: 54px; height: 50px; border-radius: 999px; border: 0; background: none; color: #f4ead8; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; font: 700 11px var(--ui); letter-spacing: .03em; padding: 0; }
#ttravel button svg { width: 22px; height: 22px; }
#ttravel button.on { background: var(--gold); color: #0d1a30; }
#ttravel button.on.boosted, #travel .md.on.boosted { background: linear-gradient(180deg, #ffb45a, #ff6a10); color: #1a0d00; box-shadow: 0 0 14px rgba(255,120,30,.65); }
/* only the way you get about now, until it is tapped (or a tip is about it): then all five; and beside it the button for the rest */
#ttravel button:not(.on):not(.more) { display: none; }
#ttravel:is(.open, .call) button:not(.more), body.guide-p-suit #ttravel button:not(.more) { display: flex; }
#ttravel:is(.open, .call) .more, body.guide-p-suit #ttravel .more { display: none; }
#ttravel button.more { width: 46px; } #ttravel .more svg { width: 24px; height: 24px; transition: transform .25s; } body.tb-more #ttravel .more { background: rgba(244,234,216,.2); } body.tb-more #ttravel .more svg { transform: rotate(90deg); }
#ttravel.call, #tbtns .tb.call { animation: trCallT 1s ease-in-out infinite; }
@keyframes trCallT { 50% { box-shadow: 0 0 0 5px rgba(255,210,138,.6), 0 0 18px rgba(255,210,138,.8); } }
#travel.hand .dock, #travel.hand .ctx { display: none; }   /* (a tablet has the switch above its buttons, and no keys) */
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #travel { transform: none; align-items: flex-start; z-index: 18; }   /* (where: hudlayout.js) */
  #travel .dock, #travel .ctx { display: none; }
  #travel .coach { font-size: calc(14px * var(--s)); margin-right: 0; }
  #travel .coach.narrow { width: min(calc(186px * var(--s)), calc(100vw - 184px)); padding: 8px 12px 8px 9px; gap: 8px; font-size: calc(13.5px * var(--s)); line-height: 1.32; }
}
`;

export class Travel {
  constructor(game) {
    this.g = game; this.cur = null; this.t = 0; this.modeT = 0; this.hotT = 0; this.tipT = 30; this.tip = null; this.tipLeft = 0;
    this.vertT = 0; this.held = { climb: 0, descend: 0 }; this.walked = 0; this.boardN = 0;
    try { this.learned = new Set(JSON.parse(localStorage.getItem('uiuc.learned') || '[]')); } catch { this.learned = new Set(); }
    this.saidAt = {}; this.want = null; try { this.shown = JSON.parse(localStorage.getItem('uiuc.tips') || '{}') || {}; } catch { this.shown = {}; }
    const st = document.createElement('style'); st.textContent = TRAVEL_CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'travel';
    el.innerHTML = `<div class="coach"><span class="ic">!</span><span class="tx"></span></div><div class="ctx"></div>
      <div class="dock">${MODES.map(m => `<button class="md" data-m="${m}" title="${LABEL[m]}">${ICON[m]}<span class="lb">${LABEL[m]}</span>${KEY[m] ? `<kbd>${KEY[m]}</kbd>` : ''}</button>`).join('')}</div>`;
    game.hud.root.appendChild(el);
    this.coachEl = el.querySelector('.coach'); this.ctxEl = el.querySelector('.ctx');
    el.querySelectorAll('.md').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.go(b.dataset.m); }));
    // phones: the switch lives with the other touch buttons (shown and hidden with them)
    const tr = game.input.touchRoot;
    if (tr) {
      el.classList.add('hand'); const t = this.tEl = document.createElement('div'); t.id = 'ttravel';
      t.innerHTML = `<button class="more" aria-label="More buttons" aria-expanded="false"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></button>${MODES.map(m => `<button data-m="${m}">${ICON[m]}<span>${({ foot: 'Walk', bike: 'Bike', board: 'Board', suit: 'Suit', cannon: 'Cannon' })[m]}</span></button>`).join('')}`;
      tr.appendChild(t);
      // (the way you get about now, shut: a tap opens the five. Map, Wave, Throw and Light are behind the dots)
      t.querySelectorAll('button[data-m]').forEach(b => b.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault(); const shut = b.dataset.m === this.mode() && !t.matches('.open, .call') && !document.body.classList.contains('guide-p-suit');
        if (shut) this.pick(true); else { this.pick(false); this.go(b.dataset.m); }
      }));
      this.moreBtn = t.querySelector('.more'); this.moreBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.more(!this.moreT); });
      tr.querySelectorAll('#tbtns .tb').forEach(b => b.addEventListener('pointerdown', () => { if (this.moreT) this.more(b.dataset.k === 'KeyM' ? 0 : 6); }));
      for (const z of ['#stick-zone', '#look-zone']) tr.querySelector(z).addEventListener('pointerdown', () => { this.pick(false); if (this.moreT) this.more(false); });
    }
  }
  // phones: all five ways, or the rest of the buttons, for a few seconds
  pick(on, sec = 5) { if (!this.tEl) return; this.pickT = on ? sec : 0; this.tEl.classList.toggle('open', !!on); if (on && this.moreT) this.more(false); }
  more(on) { if (!this.tEl) return; this.moreT = on === true ? 7 : +on || 0; document.body.classList.toggle('tb-more', this.moreT > 0); this.moreBtn.setAttribute('aria-expanded', this.moreT > 0); }
  mode() { const P = this.g.player, G = this.g.gadgets, cs = G && G.cannon.st; return cs && cs.kind === 'aim' && cs.c.port ? 'cannon' : P.boarding ? 'board' : P.riding ? 'bike' : G && G.suit.on ? 'suit' : 'foot'; }
  // switch by pressing the key the rest of the game already understands
  go(m) {
    const cur = this.mode(), I = this.g.input;
    if (m === 'cannon' || cur === 'cannon') { I.pressed.add('KeyK'); return; }   // the pocket cannon: out, or (in it) pack it up
    if (m === cur) { if (m === 'suit') I.pressed.add('KeyR'); else if (m === 'board' && !isTouch) this.coach('land', true); return; }   // (the suit's button again: Boosted, then off)
    const G = this.g.gadgets, suited = G && G.suit.on;
    if (m === 'suit') { if (suited) I.pressed.add(cur === 'board' ? 'KeyV' : 'KeyB'); else I.pressed.add('KeyR'); }   // putting it on steps off the bike or board
    // Walk takes the suit straight off (its key cycles suit, Boosted, off, so pressing it would only boost)
    else if (m === 'foot') { if (cur === 'suit') G.setSuit(false); else { I.pressed.add(cur === 'board' ? 'KeyV' : 'KeyB'); if (cur === 'board') this.learn('land'); if (suited) G.setSuit(false); } }
    else I.pressed.add(m === 'bike' ? 'KeyB' : 'KeyV');
    if (!isTouch && this.g.state === 'play' && !document.pointerLockElement) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
  }
  learn(k) {
    if (this.learned.has(k)) return;
    this.learned.add(k); try { localStorage.setItem('uiuc.learned', JSON.stringify([...this.learned])); } catch {}
    // the tip on screen was about this: tick it off
    const tip = this.tip, L = this.learned;
    if (tip && (tip === 'boardIntro' ? L.has('climb') && L.has('descend') : TIP[tip][2] === k)) this.done();
  }
  // ------------------------------------------------------------------ coaching
  coach(id, force) {
    if (!force && ((this.shown[id] || 0) >= 3 || (this.g.guide && this.g.guide.quiet))) return false;   // (a first visit's first minutes: June does the talking)
    // (its turn: nothing else being said, no combo going; the same one again after a while at the soonest)
    const now = performance.now(); if (!force && (!this.g.hud.turn('tip') || now - (this.saidAt[id] || -1e9) < 60000)) return false; this.saidAt[id] = now;
    this.tip = id; this.tipLeft = id === 'boardIntro' || id === 'bike' ? 7 : 6; this.tipT = 0; this.want = null;
    this.shown[id] = (this.shown[id] || 0) + 1; try { localStorage.setItem('uiuc.tips', JSON.stringify(this.shown)); } catch {}
    const T = TIP[id];
    this.coachEl.querySelector('.tx').innerHTML = say(T[0], T[1]);
    this.coachEl.querySelector('.ic').textContent = '!';
    this.coachEl.classList.remove('done'); this.coachEl.classList.add('on');
    this.pulse(T[2], T[3]);
    this.hotT = Math.max(this.hotT, 6);
    return true;
  }
  done() {
    if (!this.tip) return;
    this.coachEl.classList.add('done'); this.coachEl.querySelector('.ic').textContent = '✓';
    this.tipLeft = Math.min(this.tipLeft, 1.4); this.pulse(null, null);
    const a = this.g.activities && this.g.activities.audio; if (a) { a.blip(988, 0.09, 'triangle', 0.08); setTimeout(() => a.blip(1319, 0.14, 'triangle', 0.08), 90); }
  }
  hideTip() { this.tip = null; this.coachEl.classList.remove('on'); this.pulse(null, null); }
  pulse(ctl, btn) {
    this.pulseCtl = ctl; this.renderCtx(true);
    if (this.tEl) {
      const tr = this.g.input.touchRoot;
      tr.querySelectorAll('.call').forEach(e => e.classList.remove('call'));
      if (btn === 'travel' || btn === 'walk') this.tEl.classList.add('call');
      else if (btn) { const b = tr.querySelector(`[data-role="${btn}"]`); if (b) b.classList.add('call'); }
    }
    this.el.querySelectorAll('.md.call').forEach(e => e.classList.remove('call'));
    if (!isTouch && ctl === null && this.tip === 'travel') this.el.querySelectorAll('.md[data-m="bike"], .md[data-m="board"]').forEach(e => e.classList.add('call'));
  }
  renderCtx(force) {
    const NL = this.g.nightLight, lk = NL && NL.showKey() ? (NL.on ? 2 : 1) : 0;   // after dark: the light's key and state
    const G = this.g.gadgets, B = !!(G && G.suit.on && G.suit.boosted);
    const m = this.cur || 'foot', key = m + '|' + B + '|' + this.pulseCtl + '|' + (this.g.player.landTo ? 1 : 0) + '|' + lk;
    if (!force && key === this.ctxKey) return; this.ctxKey = key;
    let rows = this.g.player.landTo ? [['', 'Landing…', 'x'], ['Space', 'Stay up', 'climb']] : CTX[m];
    if (m === 'suit' && B) rows = rows.map(r => r[2] === 'off' ? ['R', 'Suit off', 'off'] : r);   // R: Illini Suit -> Boosted -> off
    if (lk) rows = [...rows, ['L', lk === 2 ? 'Light on' : 'Light off', 'light']];
    this.ctxEl.innerHTML = rows.map(([k, v, id]) => `<span class="k${id === 'light' && lk === 2 ? ' lit' : ''}">${k ? k.split(' ').map(x => `<kbd class="${id === this.pulseCtl ? 'pulse' : ''}">${x}</kbd>`).join('') : ''} ${v}</span>`).join('');
  }
  // phones: which of the round buttons are any use right now (the CSS is in hudlayout.js). Jump always; the hand when there
  // is something to do; Down and Dive on the board and in the suit; Throw in a game of catch; and in a room, a game or a
  // song the hand stays, since they are played with it
  useful(m) {
    const g = this.g, f = g.fun, A = g.activities, J = g.social && g.social.jobs, C = document.body.classList;
    const two = m === 'board' || m === 'suit' || !!(J && J.game), hand = !!g.indoors || !!(g.interiors && g.interiors.inside) || !!(f && (f.busy() || f.hands())) || !!(A && (A.chimeUI || A.pp));
    if (two !== this.two) { this.two = two; C.toggle('tb-two', two); }
    if (hand !== this.hand) { this.hand = hand; C.toggle('tb-hand', hand); }
  }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    const g = this.g, P = g.player, I = g.input, play = g.state === 'play';
    // out of the way during dialogues and mini-games
    const away = !play || !!document.querySelector('#fun-dlg.on') || !!g.activities.chimeUI;
    if (away !== this.away) { this.away = away; this.el.classList.toggle('away', away); }
    if (!play) return;
    this.t += dt;
    if (this.pickT > 0 && (this.pickT -= dt) <= 0) this.pick(false);
    if (this.moreT > 0 && (this.moreT = Math.max(0, this.moreT - dt)) === 0) this.more(false);
    const m = this.mode();
    if (this.tEl) this.useful(m);
    if (m !== this.cur) {
      const first = this.cur === null; this.cur = m; this.modeT = 0;
      this.el.querySelectorAll('.md').forEach(b => { const on = b.dataset.m === m; b.classList.toggle('on', on); if (on && !first) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } });
      if (this.tEl) this.tEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
      if (!first) this.hotT = 6;
      if (this.tip && !first) this.hideTip(); this.want = null;
      if (m === 'board') { this.boardN++; this.learn('board'); if (!(this.learned.has('climb') && this.learned.has('descend'))) this.want = ['boardIntro', 12]; }
      if (m === 'bike') { this.learn('bike'); if (!this.learned.has('bikeTips')) this.want = ['bike', 12]; }
      this.renderCtx(true);
    }
    this.modeT += dt;
    // (what to say about the way you just picked, as soon as it can be said)
    if (this.want && !this.tip) { const w = this.want; if (this.coach(w[0])) { if (w[0] === 'bike') this.learn('bikeTips'); } else if ((w[1] -= dt) <= 0) this.want = null; }
    // the suit's button names the mode you're in
    const G = g.gadgets, bz = !!(G && G.suit.on && G.suit.boosted);
    if (bz !== this.boostShown) {
      this.boostShown = bz;
      const lb = this.el.querySelector('.md[data-m="suit"] .lb'); if (lb) lb.textContent = bz ? 'Boosted' : LABEL.suit;
      const sb = this.el.querySelector('.md[data-m="suit"]'); if (sb) sb.classList.toggle('boosted', bz);
      if (this.tEl) { const t = this.tEl.querySelector('[data-m="suit"]'); if (t) { t.querySelector('span').textContent = bz ? 'Boost' : 'Suit'; t.classList.toggle('boosted', bz); } }
      this.renderCtx(true);
    }
    // walk label reads "Land" while flying (phones)
    if (this.tEl) {
      const fly = m === 'board', w = this.tEl.querySelector('[data-m="foot"] span');
      if (w && w.textContent !== (fly ? 'Land' : 'Walk')) w.textContent = fly ? 'Land' : 'Walk';
      const bl = this.tEl.querySelector('[data-m="board"] span'), bs = fly && P.alt > 3 ? `▲ ${Math.round(P.alt)} m` : 'Board';
      if (bl && bl.textContent !== bs) bl.textContent = bs;
    }
    // altitude next to the board tile (desktop)
    if (!isTouch) {
      const lb = this.el.querySelector('.md[data-m="board"] .lb'), s = m === 'board' && P.alt > 3 ? `Hoverboard <span class="alt">▲ ${Math.round(P.alt)} m</span>` : 'Hoverboard';
      if (lb && lb._s !== s) { lb._s = s; lb.innerHTML = s; }
    }
    // what the player has worked out
    const space = I.keys.has('Space'), down = I.keys.has('KeyC') || I.keys.has('ControlLeft') || I.keys.has('ControlRight');
    if (m === 'board') {
      this.held.climb = space ? this.held.climb + dt : 0; this.held.descend = down ? this.held.descend + dt : 0;
      if (this.held.climb > 0.35) this.learn('climb');
      if (this.held.descend > 0.35) this.learn('descend');
      if (I.isSprint() && P.speed > 18) this.learn('boost');
      if (I.wasPressed('KeyV') && this.modeT > 0.3) this.learn('land');   // not the press that got you on
      this.vertT = space || down ? 0 : this.vertT + dt;
    } else if (m === 'bike') {
      if (I.isSprint() && P.speed > 12) this.learn('boost');
      // (the view over the handlebars, handlebar.js: said once, when they are rolling and nothing else is being said)
      if (!this.tip && !this.shown.view && !this.learned.has('view') && this.modeT > 2.5 && P.speed > 4) this.coach('view');
    } else this.walked += (P.vNow || 0) * dt;
    // tips: one at a time, a breather between them
    const busy = !!(this.g.fun && this.g.fun.taken(true)); if (this.tip === 'travel' && busy) this.hideTip();   // (a tip from before you started a game is no help in it)
    if (this.tip) { if ((this.tipLeft = g.hud.layout.tick(this.coachEl, this.tipLeft, dt)) <= 0) this.hideTip(); }
    else {
      this.tipT += dt;
      if (this.tipT > 6) {
        const L = this.learned;
        if (m === 'board') {
          if (!L.has('descend') && P.alt > 7 && this.vertT > 3) this.coach('descend');
          else if (!L.has('climb') && this.modeT > 7 && P.alt < 3) this.coach('climb');
          else if (!L.has('boost') && this.modeT > 14 && P.speed > 10) this.coach('boost');
          else if (!L.has('land') && this.modeT > 45) this.coach('land');
        } else if (m === 'foot' && !L.has('bike') && !L.has('board') && this.walked > 160 && this.t > 40 && !busy) this.coach('travel');
      }
    }
    // the control line lights up after a switch or a tip, then settles
    // ... and once you have gone about that way for a while you know its keys: the line is there only while it is lit
    if (!isTouch && P.speed > 0.5) { const k = 'keys-' + m; if (!this.learned.has(k) && (this.kept = (this.keptFor === m ? this.kept : 0) + dt) > 30) this.learn(k); this.keptFor = m; }
    const known = this.learned.has('keys-' + m) && !this.pulseCtl && !P.landTo; if (known !== this.known) { this.known = known; this.ctxEl.classList.toggle('known', known); }
    this.hotT -= dt; const hot = this.hotT > 0;
    if (hot !== this.hot) { this.hot = hot; this.ctxEl.classList.toggle('hot', hot); }
    this.renderCtx(false);
  }
}
