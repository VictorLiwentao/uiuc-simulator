// The Sky Streak meter (skystreak.js keeps the score): a small card that is there only while a streak is, with the
// points, the multiplier, a bar for the time left and the last move's name popping in. It flashes gold when a streak
// banks and dims gently when one is dropped; a note under it teaches (the first chain, the first drops). Touches the
// DOM only when something changed; the bar's steps are made once (no strings per frame).
//
// Where it sits: desktops and tablets on the right, a little above the middle (the goal line and the guided start's
// card are above it, the key hints below). Phones: under the minimap's place name, in the left column, and slimmer (no
// title row: what happened goes on the move line). What makes way for what, there and here: hudlayout.js.
const CSS = `
#sky-streak { position: fixed; z-index: 12; right: calc(24px + var(--sar)); top: max(calc(42% - 70px), calc(292px + var(--sat))); width: calc(212px * var(--s));
  font-family: var(--ui); color: #f4ead8; pointer-events: none; opacity: 0; transform: translateX(14px); transition: opacity .25s, transform .25s; }
#sky-streak.on { opacity: 1; transform: none; }
#sky-streak.fade { opacity: 0; }
#sky-streak.fade { transition: opacity .6s; }
#sky-streak .ss-card { position: relative; padding: 9px 14px 10px; border-radius: 14px; overflow: hidden;
  background: linear-gradient(160deg, rgba(22,40,70,.92), rgba(12,22,40,.88)); border: 1px solid rgba(201,163,92,.7); box-shadow: 0 10px 28px rgba(0,0,0,.42); transition: border-color .3s, box-shadow .3s, background .3s; }
#sky-streak .ss-card::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #ff5f05, #ffb27a 55%, var(--gold)); }
#sky-streak .ss-head { display: flex; align-items: baseline; gap: 8px; }
#sky-streak .ss-k { font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: #ff9a52; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#sky-streak .ss-tag { margin-left: auto; font-size: calc(9.5px * var(--s)); font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #ffb27a; opacity: .85; }
#sky-streak .ss-tag { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; font-variant-numeric: tabular-nums; }
#sky-streak.past .ss-tag { color: #3a2200; background: #ffd28a; opacity: 1; padding: 1px 7px; border-radius: 999px; animation: ssShine 1.1s ease-in-out infinite; }
#sky-streak .ss-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 1px; }
#sky-streak .ss-sc { display: inline-block; transform-origin: left center; font-size: calc(27px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.08; letter-spacing: .01em; }
#sky-streak .ss-x { display: inline-block; font-size: calc(27px * var(--s)); font-weight: 900; font-style: italic; line-height: 1; color: var(--heat, #f4ead8); text-shadow: 0 2px 0 rgba(0,0,0,.35), 0 0 14px var(--glow, transparent); transition: color .3s; }
#sky-streak .ss-x small { font-size: .62em; margin-right: 1px; font-style: normal; opacity: .9; }
#sky-streak .ss-bar { height: 4px; border-radius: 4px; background: rgba(244,234,216,.16); margin-top: 7px; overflow: hidden; }
#sky-streak .ss-bar i { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #ff7a1a, #ffd28a); transform-origin: left center; }
#sky-streak .ss-mv { display: flex; gap: 6px; align-items: center; margin-top: 6px; min-height: 1.35em; font-size: calc(13px * var(--s)); font-weight: 700; white-space: nowrap; }
#sky-streak .ss-mn { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
#sky-streak .ss-mp { margin-left: auto; color: #ffd28a; font-variant-numeric: tabular-nums; }
#sky-streak .ss-mv .acorn { width: 1.15em; height: 1.15em; vertical-align: -3px; margin-right: 3px; }
#sky-streak .ss-note { margin-top: 6px; padding: 6px 10px; border-radius: 10px; background: rgba(12,22,40,.86); border: 1px solid rgba(201,163,92,.55); font-size: calc(12.5px * var(--s)); font-weight: 600; line-height: 1.3; display: none; }
#sky-streak .ss-note b { color: #ffd28a; } #sky-streak.say .ss-note b { display: block; }
#sky-streak.note:not(.slim) .ss-note { display: block; }   /* (slim: hudlayout.js) */
/* heat: the multiplier warms from cream to gold to orange */
#sky-streak.h2 { --heat: #ffe2a8; } #sky-streak.h3 { --heat: #ffd28a; --glow: rgba(255,200,110,.35); }
#sky-streak.h4 { --heat: #ffb27a; --glow: rgba(255,160,80,.5); } #sky-streak.h5 { --heat: #ff8a3d; --glow: rgba(255,120,40,.7); }
#sky-streak.h5 .ss-card { border-color: rgba(255,150,70,.85); box-shadow: 0 10px 28px rgba(0,0,0,.42), 0 0 18px rgba(255,120,40,.35); }
/* on the roof: banking */
#sky-streak.roof .ss-bar i { background: linear-gradient(90deg, #ffd28a, #fff2c8); }
#sky-streak.roof .ss-k, #sky-streak.roof .ss-mn { color: #ffd28a; }
/* banked */
#sky-streak.won .ss-card { border-color: #ffd28a; background: linear-gradient(160deg, rgba(92,64,18,.94), rgba(30,26,22,.92)); box-shadow: 0 10px 30px rgba(0,0,0,.45), 0 0 26px rgba(255,200,110,.55); }
#sky-streak.won .ss-k, #sky-streak.won .ss-mn { color: #ffd28a; }
#sky-streak.won .ss-k { letter-spacing: .1em; }
#sky-streak.won .ss-bar i { background: #ffd28a; }
#sky-streak .ss-ac { display: none; align-items: center; gap: 3px; color: #ffd28a; font-size: calc(19px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
#sky-streak .ss-ac .acorn { width: 1em; height: 1em; }
#sky-streak.won .ss-ac { display: inline-flex; } #sky-streak.won .ss-x { display: none; } #sky-streak.won .ss-best { order: -1; }
#sky-streak .ss-best { display: none; padding: 1px 8px; border-radius: 999px; background: #ffd28a; color: #3a2200; font-size: calc(9.5px * var(--s)); font-weight: 900; letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; }
#sky-streak.won.best .ss-best { display: inline-block; animation: ssShine 1.1s ease-in-out infinite; }
@keyframes ssShine { 50% { box-shadow: 0 0 12px rgba(255,220,150,.95); } }
/* dropped: dimmed, no drama */
#sky-streak.lost .ss-card { border-color: rgba(244,234,216,.3); }
#sky-streak.lost .ss-card::before { opacity: .35; }
#sky-streak.lost .ss-sc, #sky-streak.lost .ss-x { opacity: .5; }
#sky-streak.lost .ss-k, #sky-streak.lost .ss-mn { color: rgba(244,234,216,.75); }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #sky-streak { width: calc(150px * var(--s)); transform: translateX(-12px); }
  #sky-streak .ss-card { padding: 6px 10px 7px; border-radius: 12px; }
  #sky-streak .ss-head { display: none; }
  #sky-streak .ss-row { margin-top: 0; }
  #sky-streak .ss-sc, #sky-streak .ss-x { font-size: calc(21px * var(--s)); }
  #sky-streak .ss-mv { font-size: calc(11.5px * var(--s)); margin-top: 3px; gap: 4px; }
  #sky-streak .ss-best { font-size: calc(8.5px * var(--s)); padding: 1px 6px; letter-spacing: .04em; }
  #sky-streak .ss-row { gap: 4px; } #sky-streak .ss-ac { font-size: calc(14px * var(--s)); gap: 2px; } #sky-streak.won .ss-sc { font-size: calc(19px * var(--s)); }
  #sky-streak .ss-bar { margin-top: 4px; }
  #sky-streak .ss-note { width: min(calc(260px * var(--s)), calc(100vw - 20px - var(--sal) - var(--sar))); box-sizing: border-box; font-size: calc(11.5px * var(--s)); padding: 5px 9px; }
}
`;
const ACORN = '<svg class="acorn" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4z" fill="#c98a3c"/><path d="M3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z" fill="#7a4a21"/><path d="M12 4.4c0-1.5.6-2.6 1.8-3.1" stroke="#7a4a21" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>';
const CNT = 0.55;   // seconds the banked score counts up
const STEPS = 50, BAR = Array.from({ length: STEPS + 1 }, (_, i) => `scaleX(${(i / STEPS).toFixed(2)})`);
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const PHONE = '(max-width: 700px), (pointer: coarse) and (max-height: 500px)';

// the pops (made once)
const KF_MOVE = [{ transform: 'translateY(6px) scale(.92)', opacity: 0 }, { transform: 'translateY(0) scale(1.04)', opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }];
const KF_SCORE = [{ transform: 'scale(1.12)' }, { transform: 'none' }];
const KF_MULT = [{ transform: 'scale(1.6) rotate(-8deg)' }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'none' }];
const KF_BANK = [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.3 }, { transform: 'scale(1)' }];
const T_MOVE = { duration: 260, easing: 'ease-out' }, T_SCORE = { duration: 220, easing: 'ease-out' }, T_POP = { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)' }, T_BANK = { duration: 480, easing: 'cubic-bezier(.2,1.4,.4,1)' };
export const NOTES = {
  first: '<b>Combo!</b> Keep doing different tricks. Stop to bank it.',
  x1: 'Bank at <b>×2</b> or more to earn acorns.',
};

export class Meter {
  constructor(S) {
    this.S = S; this.g = S.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'sky-streak'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="ss-card"><div class="ss-head"><span class="ss-k">Combo</span><span class="ss-tag"></span></div>
      <div class="ss-row"><b class="ss-sc">0</b><i class="ss-x"><small>×</small>1</i><span class="ss-ac"></span></div><div class="ss-bar"><i></i></div>
      <div class="ss-mv"><span class="ss-mn"></span><span class="ss-best"></span><span class="ss-mp"></span></div></div><div class="ss-note"></div>`;
    document.body.appendChild(el);
    const q = (s) => el.querySelector(s);
    this.kEl = q('.ss-k'); this.tagEl = q('.ss-tag'); this.bestEl = q('.ss-best'); this.scEl = q('.ss-sc'); this.xEl = q('.ss-x'); this.barEl = q('.ss-bar i');
    this.mnEl = q('.ss-mn'); this.mpEl = q('.ss-mp'); this.mvEl = q('.ss-mv'); this.card = q('.ss-card'); this.noteEl = q('.ss-note'); this.acEl = q('.ss-ac');
    this.mq = null; try { this.mq = matchMedia(PHONE); } catch { /* old browser: the desktop spot */ }
    this.phone = !!(this.mq && this.mq.matches);
    this.vis = false; this.cnt0 = 0; this.cnt1 = 0; this.cntT = 9; this.mode = ''; this.heat = 0; this.bar = -1; this.endT = 0; this.noteT = 0; this.noteK = ''; this.k = '';
    this.scored = 0;   // scored moves this streak (the pitch of the tick)
  }
  get sfx() { const f = this.g.fun; return f && f.sfx; }
  // ------------------------------------------------------------------ what the streak says
  move(name, pts, up, fresh) {
    const S = this.S;
    if (S.n < 2) return;   // one move isn't a streak yet (and the last streak's result stays up meanwhile)
    if (!this.vis || S.n === 2 || this.mode === 'won' || this.mode === 'lost') this.show();
    this.setMode('');
    this.setText(this.scEl, fmt(S.base)); this.setMult(S.mult);
    this.setText(this.mnEl, name); this.setText(this.mpEl, `+${fmt(pts)}`);
    this.setBar(1);
    try {
      this.mvEl.animate(KF_MOVE, T_MOVE); this.scEl.animate(KF_SCORE, T_SCORE);
      if (up) this.xEl.animate(KF_MULT, T_POP);
    } catch { /* no Web Animations: still correct, just still */ }
    // a soft pluck up the scale with each scored move; a brighter chime when the multiplier goes up
    const sx = this.sfx; if (!sx) return;
    try {
      if (up) { const m = 76 + PENTA[Math.min(PENTA.length - 1, S.mult)]; sx.tone(hz(m), 0, 0.22, 'triangle', 0.07); sx.tone(hz(m + 7), 0.06, 0.28, 'sine', 0.04); sx.tone(hz(m + 12), 0.1, 0.3, 'sine', 0.025); }
      else if (fresh || pts >= 50) { this.scored++; sx.tone(hz(72 + PENTA[this.scored % PENTA.length]), 0, 0.1, 'triangle', 0.03); }
    } catch { /* no sound */ }
  }
  landed() {
    if (!this.vis) return;
    this.setMode('roof'); this.setText(this.kEl, 'Landed'); this.setBar(0);
    if (this.phone) { this.setText(this.mnEl, 'Landed'); this.setText(this.mpEl, ''); }
  }
  banking(f) { if (this.vis && this.mode === 'roof') this.setBar(f); }
  clock(f) { if (this.vis && this.mode === '') this.setBar(f); }
  // banked: the points times the multiplier count up to the total, the acorns where the multiplier was, and the move
  // line says at what multiplier and where (a best gets a pill in front)
  banked(score, mult, acorns, tag, roof, teach, how) {
    if (!this.vis) this.show();
    const from = this.S.base;
    this.goal('', false); this.setMode('won'); this.el.classList.toggle('best', !!tag && acorns > 0);
    this.setText(this.kEl, how === 'crash' ? 'Half saved' : 'Banked');
    this.setText(this.bestEl, tag === 'first' ? (this.phone ? 'First' : 'First combo') : tag === 'best' ? 'New best' : '');
    this.setMult(mult); this.setBar(1);
    this.cnt0 = from > 0 && from < score ? from : score; this.cnt1 = score; this.cntT = 0; this.setText(this.scEl, fmt(this.cnt0));
    this.acEl.innerHTML = acorns > 0 ? `${ACORN}+${fmt(acorns)}` : '';
    const pill = !!tag && acorns > 0;   // (then the multiplier alone: the pill needs the room)
    this.setText(this.mnEl, `${this.phone || pill ? '' : how === 'crash' ? 'Crash! Half saved at ' : how === 'roof' ? 'Roof bonus ' : 'Banked '}×${mult}${roof && !this.phone && !pill ? ` · ${roof}` : ''}`); this.setText(this.mpEl, '');
    this.endT = tag ? 3.2 : 2.4; this.note(!acorns && teach ? 'x1' : '', 3.2);
    try { this.card.animate(KF_BANK, T_BANK); } catch { /* still */ }
    const sx = this.sfx; if (!sx) return;
    try {
      [72, 76, 79, 84].forEach((m, i) => { sx.tone(hz(m), i * 0.07, 0.2, 'triangle', 0.075); sx.tone(hz(m + 12), i * 0.07, 0.16, 'sine', 0.025); });
      for (const m of [84, 88, 91]) sx.tone(hz(m), 0.3, 0.9, 'triangle', 0.045, 0.02);
      if (tag) { sx.bell(hz(96), 0.1, 0.42); sx.bell(hz(91), 0.07, 0.5); }
    } catch { /* no sound */ }
  }
  hide() { if (!this.vis) return; this.vis = false; this.el.classList.remove('on', 'note', 'fade'); this.endT = 0; this.noteT = 0; this.noteK = ''; }
  // the corner of the card: what there is to beat here (play/turf.js), warm once the combo is past it
  goal(t, hot) { this.setText(this.tagEl, t); if (this.hot !== hot) { this.hot = hot; this.el.classList.toggle('past', hot); } }
  say(html, sec) { NOTES.say = html; this.noteK = ''; this.note('say', sec); }
  // a line under the card for a few seconds (NOTES), or none
  note(k, sec) {
    if (k === this.noteK && (!k || this.noteT > 0)) return;
    this.noteK = k; this.noteT = k ? sec : 0;
    if (k) this.noteEl.innerHTML = NOTES[k];
    this.el.classList.toggle('note', !!k); this.el.classList.toggle('say', k === 'say');
  }
  // ------------------------------------------------------------------ the card itself
  show() {
    const S = this.S, H = S.H, el = this.el;
    this.vis = true; this.scored = 0; this.endT = 0;
    el.classList.remove('fade', 'won', 'lost', 'roof', 'best'); this.mode = '';
    this.setText(this.kEl, 'Combo'); this.setText(this.tagEl, S.boosted ? 'Boosted' : ''); this.setText(this.bestEl, '');
    this.phone = !!(this.mq && this.mq.matches);
    el.classList.add('on');
    // the first chain ever: what a streak is and how to keep it (once; the suit's learned list remembers)
    const L = H && H.ui;
    if (L && L.learned && !L.learned.has('streak')) { L.learn('streak'); this.note('first', 7); } else if (this.noteK !== 'first') this.note('', 0);
  }
  setMode(m) {
    if (this.mode === m) return;
    const el = this.el; if (this.mode) el.classList.remove(this.mode); if (m) el.classList.add(m);
    if (m !== 'won') el.classList.remove('best');
    if (this.mode === 'roof' || this.mode === 'won' || this.mode === 'lost') this.setText(this.kEl, 'Combo');
    this.mode = m;
  }
  setText(e, t) { if (e.textContent !== t) e.textContent = t; }
  setMult(m) {
    if (this.k !== m) { this.k = m; this.xEl.lastChild.nodeValue = String(m); }
    const h = m >= 7 ? 5 : m >= 5 ? 4 : m >= 3 ? 3 : m >= 2 ? 2 : 1;
    if (h !== this.heat) { if (this.heat) this.el.classList.remove('h' + this.heat); this.heat = h; this.el.classList.add('h' + h); }
  }
  setBar(f) {
    const i = Math.max(0, Math.min(STEPS, Math.round(f * STEPS)));
    if (i !== this.bar) { this.bar = i; this.barEl.style.transform = BAR[i]; }
  }
  update(dt) {
    if (!this.vis) return;
    const g = this.g, el = this.el;
    // out of play (a menu, a card): out of sight too
    const on = g.state === 'play';
    if (on !== el.classList.contains('on')) el.classList.toggle('on', on);
    if (g.hud.layout.waiting(el)) return;   // (no room for it right now: what it says keeps)
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.note('', 0);
    if (this.cntT < CNT && this.mode === 'won') {   // the bank's count-up
      this.cntT = Math.min(CNT, this.cntT + dt); const u = this.cntT / CNT, e = 1 - (1 - u) * (1 - u) * (1 - u);
      this.setText(this.scEl, fmt(this.cnt0 + (this.cnt1 - this.cnt0) * e));
    }
    if (this.endT > 0 && (this.endT -= dt) <= 0) {
      el.classList.add('fade');
      setTimeout(() => { if (this.S.st === 'off' && el.classList.contains('fade')) this.hide(); }, 650);
    }
  }
}
