// The Illini Suit on screen: a small crosshair, a marker on the roof edge a point launch would take you to, the "Perfect!"
// pop on a well-timed release, a controls card the first times you put the suit on, short hints when something
// isn't working (nothing to swing from), and on phones a big Swing button (hold) with Launch and Dive beside it.
import * as THREE from 'three';
import { isTouch } from '../config.js';

const CARD = isTouch
  ? [['Swing', 'Hold to swing, let go at the top of the arc for a boost · nothing in reach: glide'], ['Jump', 'Jump · in the air: zip forward'], ['Launch', 'Zip to the marked roof edge · tap Jump as you arrive to fly'], ['▼ Dive', 'Dive head first'], ['Walls', 'Run into a wall to run up it']]
  : [['Shift / Right mouse', 'Hold to swing · let go at the top of the arc for a boost · nothing in reach: glide'], ['Space', 'Super jump · in the air: zip forward'], ['Left click', 'Point launch to the marked edge · Space as you arrive to fly'], ['C', 'Dive'], ['Run into a wall', 'Run up it · Space jumps off'], ['R', 'Boosted mode · again: suit off']];

export class GadgetUI {
  constructor(H) {
    this.H = H; this.g = H.g; this.t = 0;
    try { this.learned = new Set(JSON.parse(localStorage.getItem('uiuc.web.learned') || '[]')); } catch { this.learned = new Set(); }
    try { this.hints = JSON.parse(localStorage.getItem('uiuc.web.hints') || '{}') || {}; } catch { this.hints = {}; }
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'web-ui';
    el.innerHTML = `<div class="wu-ret"><i></i></div><div class="wu-tg"><div class="wu-dia"></div><div class="wu-lbl">${isTouch ? 'Launch' : 'Launch <kbd>Click</kbd>'}</div></div>
      <div class="wu-pop"></div><div class="wu-hint"></div><div class="wu-cue"></div>
      <div class="wu-card"><div class="wu-kick">Illini Suit</div><div class="wu-h">You're suited up</div><ul>${CARD.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('')}</ul></div>`;
    document.body.appendChild(el);
    this.ret = el.querySelector('.wu-ret'); this.tg = el.querySelector('.wu-tg'); this.pop = el.querySelector('.wu-pop'); this.hintEl = el.querySelector('.wu-hint'); this.cue = el.querySelector('.wu-cue'); this.cueTxt = ''; this.card = el.querySelector('.wu-card');
    this.v = new THREE.Vector3();
    // phones: Swing (hold), Launch, and Dive
    const tr = this.g.input.touchRoot;
    this.touch = { swing: false, launch: false };
    if (tr) {
      const b = this.tb = document.createElement('div'); b.id = 'tweb';
      b.innerHTML = `<button class="tw-launch" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M19 5h-7M19 5v7"/></svg><span>Launch</span></button>
        <button class="tw-swing"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 3 9.5 13.5"/><circle cx="8" cy="16" r="3.2"/><path d="M18 3l1.2 2.6M18 3l-2.7.9M18 3l.4 2.9"/></svg><span>Swing</span></button>`;
      tr.appendChild(b);
      const sw = b.querySelector('.tw-swing'), la = b.querySelector('.tw-launch');
      const down = (e) => { e.preventDefault(); e.stopPropagation(); sw.setPointerCapture && sw.setPointerCapture(e.pointerId); this.touch.swing = true; sw.classList.add('on'); };
      const up = () => { this.touch.swing = false; sw.classList.remove('on'); };
      sw.addEventListener('pointerdown', down); sw.addEventListener('pointerup', up); sw.addEventListener('pointercancel', up); sw.addEventListener('lostpointercapture', up);
      la.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.touch.launch = true; });
      this.swBtn = sw; this.laBtn = la;
    }
  }
  // the suit's touch buttons and relabelled Jump / Throw (while suited, on foot)
  setTouch(on) {
    if (!this.tb || this.touchOn === on) return; this.touchOn = on;
    this.tb.classList.toggle('on', on);
    const tr = this.g.input.touchRoot, f = tr.querySelector('[data-role="throw"]');
    if (f && !this.g.player.boarding) { f.dataset.k = on ? 'KeyC' : 'KeyF'; f.textContent = on ? '▼ Dive' : 'Throw'; }
    if (!on) this.touch.swing = false;
  }
  learn(k) {
    if (this.learned.has(k)) return; this.learned.add(k);
    try { localStorage.setItem('uiuc.web.learned', JSON.stringify([...this.learned])); } catch {}
  }
  hint(id) {
    const T = { noanchor: 'Nothing to swing from here. Get closer to buildings or big trees.', roof: 'You can walk on roofs. Jump off the edge to get down.', phone: 'Jump, then hold Swing. Let go at the top of the arc for a boost.' }[id];
    if (!T || (this.hints[id] || 0) >= 3 || this.hintT > 0 || (this.g.cardinals && this.g.cardinals.active)) return;
    this.hints[id] = (this.hints[id] || 0) + 1; try { localStorage.setItem('uiuc.web.hints', JSON.stringify(this.hints)); } catch {}
    this.hintEl.textContent = T; this.hintEl.classList.add('on'); this.hintT = id === 'phone' ? 6 : 3.2;
  }
  perfect(txt = 'Perfect!') {
    if (this.g.cardinals && this.g.cardinals.active) return;   // (it would cover the bird you follow: the gold line and the note say it)
    this.pop.textContent = txt; this.pop.classList.remove('go'); void this.pop.offsetWidth; this.pop.classList.add('go');
  }
  showCard() {
    const R = this.g.fun && this.g.fun.races; if (R && (R.run || R.prep)) return;   // (a race has its own line of keys)
    if (this.g.guide && this.g.guide.run) return;   // (Orientation teaches it one thing at a time; the whole list comes the next time you suit up)
    const n = +(localStorage.getItem('uiuc.web.cards') || 0); if (n >= 3) return;
    try { localStorage.setItem('uiuc.web.cards', n + 1); } catch {}
    if (isTouch) { this.hintT = 0; this.hint('phone'); return; }   // phones: one line by the buttons (the screen's full)
    this.card.classList.add('on'); this.cardT = 9;
  }
  update(dt) {
    const g = this.g, H = this.H, suitOn = H.suit.on && g.state === 'play' && !H.cannon.busy && !g.player.boarding && !g.player.riding && !(g.interiors && g.interiors.inside);
    this.t += dt;
    this.ret.classList.toggle('on', suitOn && !isTouch && !!document.pointerLockElement);
    this.setTouch(suitOn);
    // the launch marker, projected onto the screen
    const tgt = suitOn ? H.target : null;
    if (tgt) {
      const v = this.v.copy(tgt.edge).project(g.camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      this.tg.classList.toggle('on', vis);
      if (vis) {
        const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
        this.tg.style.transform = `translate(${x}px, ${y}px)`;
        this.tg.classList.toggle('bare', !g.hud.layout.free(x - 50, y + 16, x + 50, y + 38));   // (its word only where nothing else is)
      }
    } else this.tg.classList.remove('on');
    this.ret.classList.toggle('hot', !!tgt);
    if (this.laBtn) this.laBtn.disabled = !tgt;
    // out of a cannon: what Space (Jump) does right now
    const A = H.air, m = g.state === 'play' && !H.cannon.busy ? A.mode : null, K = isTouch ? '<b>Jump</b>' : '<kbd>Space</kbd>';
    let cue = '';
    if (m === 'ball' && A.mt > 0.3) cue = `${K} open the glider`;
    else if (m === 'air' && A.chute && !H.suit.on && A.vel.y < 4) cue = `${K} open the glider`;
    else if (m === 'para') cue = isTouch ? `Steer with the stick · ${K} let go` : `<kbd>WASD</kbd> steer · <kbd>C</kbd> speed bar · ${K} let go`;
    if (cue !== this.cueTxt) { this.cueTxt = cue; if (cue) this.cue.innerHTML = cue; this.cue.classList.toggle('on', !!cue); }
    const L = g.hud.layout;
    if (this.hintT > 0) { this.hintT = L.tick(this.hintEl, this.hintT, dt); if (this.hintT <= 0 || !H.suit.on) { this.hintT = 0; this.hintEl.classList.remove('on'); } }
    if (this.cardT > 0) { this.cardT = L.tick(this.card, this.cardT, dt); if (this.cardT <= 0 || !H.suit.on) { this.cardT = 0; this.card.classList.remove('on'); } }
  }
}

const CSS = `
#web-ui { position: fixed; inset: 0; pointer-events: none; z-index: 12; font-family: var(--ui); color: #f4ead8; }
#web-ui .wu-ret { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px; opacity: 0; transition: opacity .2s, transform .15s; }
#web-ui .wu-ret.on { opacity: .75; }
#web-ui .wu-ret i { position: absolute; inset: 7px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 4px rgba(0,0,0,.6); }
#web-ui .wu-ret.hot { transform: scale(1.25); }
#web-ui .wu-ret.hot i { border-color: #ffd28a; }
#web-ui .wu-tg { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .15s; }
#web-ui .wu-tg.on { opacity: 1; }
#web-ui .wu-dia { position: absolute; left: -11px; top: -11px; width: 22px; height: 22px; border: 3px solid #ffd28a; transform: rotate(45deg); box-shadow: 0 0 12px rgba(255,200,120,.8), inset 0 0 8px rgba(255,200,120,.5); animation: wuPulse 1s ease-in-out infinite; }
#web-ui .wu-lbl { position: absolute; left: 0; top: 18px; transform: translateX(-50%); white-space: nowrap; font: 800 calc(12.5px * var(--s)) var(--ui); letter-spacing: .06em; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
#web-ui .wu-lbl kbd { font-size: .8em !important; } #web-ui .wu-tg.bare .wu-lbl { visibility: hidden; }
@keyframes wuPulse { 50% { transform: rotate(45deg) scale(1.18); } }
#web-ui .wu-pop { position: absolute; left: 0; right: 0; top: 30%; text-align: center; font: 900 italic calc(30px * var(--s)) var(--ui); letter-spacing: .04em; color: #ffd28a; text-shadow: 0 2px 0 #7a3d00, 0 0 18px rgba(255,170,60,.7); opacity: 0; }
#web-ui .wu-pop.go { animation: wuPop .9s cubic-bezier(.2,1.4,.4,1) forwards; }
@keyframes wuPop { 0% { opacity: 0; transform: translateY(10px) scale(.6); } 20% { opacity: 1; transform: scale(1.08); } 70% { opacity: 1; transform: translateY(-3px); } 100% { opacity: 0; transform: translateY(-7px) scale(.96); } }
#web-ui .wu-hint { position: absolute; left: 50%; top: calc(96px + var(--sat)); transform: translate(-50%, -8px); max-width: 88vw; padding: 9px 16px; border-radius: 12px; background: rgba(12,22,40,.88); border: 1px solid rgba(201,163,92,.7); font-size: calc(14.5px * var(--s)); font-weight: 600; opacity: 0; transition: opacity .3s, transform .3s; text-align: center; }
#web-ui .wu-hint.on { opacity: 1; transform: translate(-50%, 0); }
#web-ui .wu-cue { position: absolute; left: 50%; bottom: calc(132px + var(--sab)); transform: translate(-50%, 8px); padding: 8px 16px; border-radius: 999px; background: rgba(12,22,40,.8); border: 1px solid rgba(201,163,92,.6); font: 700 calc(14px * var(--s)) var(--ui); white-space: nowrap; opacity: 0; transition: opacity .25s, transform .25s; }
#web-ui .wu-cue.on { opacity: 1; transform: translate(-50%, 0); }
#web-ui .wu-cue b { color: #ffd28a; }
#web-ui .wu-cue kbd { font-size: .85em !important; }
#web-ui .wu-card { position: absolute; left: calc(18px + var(--sal, 0px)); top: 50%; transform: translate(-16px, -50%); width: min(340px, 86vw); padding: 14px 18px 12px; border-radius: 16px; background: rgba(12,22,40,.88); border: 1px solid rgba(201,163,92,.7); box-shadow: 0 14px 40px rgba(0,0,0,.45); opacity: 0; transition: opacity .35s, transform .35s; }
#web-ui .wu-card.on { opacity: 1; transform: translate(0, -50%); }
#web-ui .wu-kick { font: 800 calc(11px * var(--s)) var(--ui); letter-spacing: .3em; text-transform: uppercase; color: #ff9a52; }
#web-ui .wu-h { font: 400 calc(22px * var(--s)) var(--font); margin: 3px 0 8px; }
#web-ui .wu-card ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
#web-ui .wu-card li { display: grid; grid-template-columns: minmax(84px, auto) 1fr; gap: 10px; font-size: calc(13px * var(--s)); line-height: 1.3; }
#web-ui .wu-card li b { color: #ffd28a; font-weight: 800; }
#web-ui .wu-card li span { opacity: .85; }
@media (max-width: 700px), (pointer: coarse) { #web-ui .wu-hint { top: calc(208px + var(--sat)); } #web-ui .wu-cue { bottom: auto; top: calc(206px + var(--sat)); font-size: 13px; padding: 6px 14px; } }   /* below the minimap and goal, above the toasts */
@media (max-width: 700px) { #web-ui .wu-card { top: calc(80px + var(--sat)); left: auto; right: 50%; transform: translate(50%, -10px); } #web-ui .wu-card.on { transform: translate(50%, 0); } }
/* (what makes way for what, and the places on a phone: hudlayout.js)
   desktops and tablets: centred on the left edge, but never down over the minimap below it (#mini, hud.js: 16px from the
   bottom, about 280px tall with its labels) on a shorter window */
@media (min-width: 701px) and (min-height: 501px) { #web-ui .wu-card { top: auto; bottom: max(calc(50% - 135px), calc(312px + var(--sab, 0px))); transform: translate(-16px, 0); } #web-ui .wu-card.on { transform: none; } }
#tweb { position: fixed; right: calc(92px + var(--sar)); bottom: calc(236px + var(--sab));   /* (one column in: the edge column holds Join / Chat / Snow) */ display: none; align-items: flex-end; gap: 10px; z-index: 17; }
#tweb.on { display: flex; }
@media (pointer: coarse) and (max-height: 500px) and (orientation: landscape) { #tweb { right: calc(14px + var(--sar)); } }   /* (over the travel switch) */
#tweb button { border-radius: 50%; border: 1px solid rgba(201,163,92,.75); background: rgba(12,22,40,.62); color: #f4ead8; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font: 800 11.5px var(--ui); letter-spacing: .04em; pointer-events: auto; padding: 0; touch-action: none; }
/* a suit race is one button: Swing, big, under the thumb */
body.swing-race #tweb { right: calc(16px + var(--sar)) !important; bottom: calc(16px + var(--sab)) !important; } body.swing-race #tweb .tw-swing { width: 112px !important; height: 112px !important; }
body.swing-race #tweb .tw-launch, body.swing-race #tbtns { display: none !important; }
#tweb button svg { width: 24px; height: 24px; }
#tweb .tw-swing { width: 92px; height: 92px; font-size: 13px; border-width: 2px; border-color: #ffd28a; background: radial-gradient(circle at 50% 35%, rgba(255,140,60,.55), rgba(12,22,40,.75) 70%); box-shadow: 0 0 16px rgba(255,150,70,.35); }
#tweb .tw-swing svg { width: 30px; height: 30px; }
#tweb .tw-swing.on { background: radial-gradient(circle at 50% 35%, rgba(255,190,110,.9), rgba(255,110,30,.75) 70%); color: #0d1a30; transform: scale(.95); }
#tweb .tw-launch { width: 64px; height: 64px; }
#tweb .tw-launch:disabled { opacity: .35; }
#tweb .tw-launch:not(:disabled) { border-color: #ffd28a; box-shadow: 0 0 12px rgba(255,210,138,.55); }
`;
