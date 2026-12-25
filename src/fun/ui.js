// Fun layer UI: the acorn counter with its pop, floating "+N" numbers, the dialogue box (typewriter, choices), the
// "item get" / "secret found" splash, the countdown, result cards and the polaroid. Navy / cream / gold like the HUD.
import { isTouch } from '../config.js';
import { touchWords } from '../input.js';
import { freeMouse } from '../mouse.js';
import { SHOT, sightOf, pickShot, swung } from '../sight.js';

// a medal on a results card: the same star on every one, its name beside the game's, and what to go for next
export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5 1.3-7.1-5.2-5 7.1-.9z" fill="rgba(40,24,0,.72)"/></svg>';
export const MEDAL_COL = { gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' };
export const medalOf = (m) => (m && m !== 'none' ? `<div class="medal" style="background:${MEDAL_COL[m]}">${STAR}</div>` : '');
export const medalName = (m) => (m && m !== 'none' ? ` · ${m} medal` : '');
export const ACORN = `<svg class="acorn" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4z" fill="#f0a640"/><path d="M8.2 12.2c.2 3.2 1.4 5.8 3.1 7.3" stroke="#ffd28a" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z" fill="#8a5a2b"/><path d="M6 8.2h12M7.5 6.4h9" stroke="#6b4423" stroke-width=".9" opacity=".7"/><path d="M12 4.4c0-1.5.6-2.6 1.8-3.1" stroke="#6b4423" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`;

const CSS = `
#fun-pts { position: absolute; top: calc(16px + var(--sat)); right: calc(150px + var(--sar)); display: flex; align-items: center; gap: 7px; padding: 6px 14px 6px 9px;
  background: rgba(12,22,40,0.62); border: 1px solid rgba(244,234,216,0.2); border-radius: 999px; font-family: var(--ui); font-weight: 800; font-size: calc(17px * var(--s));
  font-variant-numeric: tabular-nums; color: #f4ead8; text-shadow: 0 1px 6px rgba(0,0,0,0.6); pointer-events: auto; cursor: pointer; transition: opacity .3s; transform-origin: 50% 50%; }
#fun-pts .acorn { width: 1.35em; height: 1.35em; filter: drop-shadow(0 1px 3px rgba(0,0,0,.45)); }
#fun-pts .pc { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; }   /* the number, and the semester under it (progress.js) */
#fun-pts .pr { display: flex; align-items: center; }
#fun-pts .cr:empty { display: none; }
#fun-pts .dl { max-width: 0; overflow: hidden; white-space: nowrap; color: #ffd28a; font-size: .82em; transition: max-width .35s ease, opacity .35s, margin .35s; opacity: 0; }
#fun-pts .dl small { font-size: .78em; font-weight: 700; color: #f4ead8; opacity: .85; margin-left: 5px; }
#fun-pts.gain .dl { max-width: 260px; opacity: 1; margin-left: 7px; }
#fun-pts.pop { transform-origin: 100% 50%; animation: funPop .55s cubic-bezier(.2,1.6,.4,1); }
#fun-pts.pop .acorn { animation: funSpin .55s ease-out; }
@keyframes funPop { 0% { transform: scale(1); } 30% { transform: scale(1.32); box-shadow: 0 0 26px rgba(240,166,64,.85); border-color: #f0a640; } 100% { transform: scale(1); } }
@keyframes funSpin { 0% { transform: rotate(0) scale(1); } 40% { transform: rotate(-25deg) scale(1.25); } 100% { transform: rotate(0) scale(1); } }
.fun-spark { position: fixed; z-index: 26; width: 7px; height: 7px; border-radius: 50%; background: #ffd28a; box-shadow: 0 0 8px #ffb347; pointer-events: none; }

#fun-dlg { position: absolute; left: 50%; bottom: calc(26px + var(--sab)); transform: translateX(-50%); width: min(calc(720px * var(--s)), 94vw); padding: 22px 26px 18px;
  pointer-events: none; visibility: hidden; font-family: var(--ui); opacity: 0; transition: opacity .2s, transform .25s, visibility 0s .25s; transform: translate(-50%, 12px); z-index: 30; }
#fun-dlg.on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; visibility: visible; transition: opacity .2s, transform .25s; }   /* hidden, it must not catch taps (it sits over the touch E button) */
#fun-dlg .nm { position: absolute; top: -17px; left: 22px; background: linear-gradient(180deg, #e0bd72, #c9a35c); color: #0d1a30; font-weight: 800; letter-spacing: .06em;
  font-size: calc(15px * var(--s)); padding: 6px 16px; border-radius: 999px; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
#fun-dlg .nm small { font-weight: 600; opacity: .7; margin-left: 8px; letter-spacing: .02em; }
#fun-dlg .tx { font-size: calc(19px * var(--s)); line-height: 1.5; min-height: 3em; color: #f4ead8; }
#fun-dlg .tx em { color: #ffb27a; font-style: normal; font-weight: 700; }
#fun-dlg .nx { position: absolute; right: 20px; bottom: 10px; color: var(--gold); font-size: 16px; animation: funBob .8s ease-in-out infinite; opacity: 0; }
#fun-dlg.ready .nx { opacity: 1; }
#fun-dlg .ch { display: flex; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
#fun-dlg .ch button { font-family: var(--ui); font-weight: 700; font-size: calc(15.5px * var(--s)); padding: 10px 20px; border-radius: 999px; border: 1px solid rgba(244,234,216,.28);
  background: rgba(244,234,216,.07); color: #f4ead8; min-height: 44px; }
#fun-dlg .ch button.sel { background: var(--gold); color: #0d1a30; border-color: var(--gold); }
#fun-dlg .ch button kbd { margin-left: 8px; }
#fun-dlg .hint { position: absolute; right: 44px; bottom: 9px; font-size: calc(12px * var(--s)); opacity: .55; }
@keyframes funBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(4px); } }

#fun-splash { position: absolute; left: 0; right: 0; top: 40%; text-align: center; pointer-events: none; opacity: 0; z-index: 27; }
#fun-splash .band { display: inline-block; padding: 18px 80px 22px; background: radial-gradient(ellipse at center, rgba(8,14,28,.86) 30%, rgba(8,14,28,0) 72%); }
#fun-splash .k { font-family: var(--ui); font-size: calc(14px * var(--s)); font-weight: 800; letter-spacing: .5em; text-transform: uppercase; color: #ffd28a; text-shadow: 0 0 18px rgba(255,190,90,.7); }
#fun-splash .t { font-family: var(--font); font-size: clamp(30px, 4.4vw, 56px); margin-top: 6px; color: #f4ead8; text-shadow: 0 2px 20px rgba(0,0,0,.6); }
#fun-splash .s { font-family: var(--ui); font-size: calc(16px * var(--s)); opacity: .92; margin: 6px auto 0; max-width: 620px; }
#fun-splash .ic { font-size: 44px; line-height: 1; height: 50px; margin-bottom: 4px; filter: drop-shadow(0 0 16px rgba(255,200,110,.9)); }
#fun-splash .ic svg { width: 50px; height: 50px; }
#fun-splash.on { animation: funSplash 4.2s ease both; }
#fun-splash.hi { top: 12%; }
#fun-splash.slim .ic, #fun-splash.slim .s { display: none; }   /* (a small screen with little room: hudlayout.js) */
#fun-splash.on .ic { animation: funIcon 1s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes funSplash { 0% { opacity: 0; transform: scale(1.1); } 7% { opacity: 1; transform: scale(1); } 86% { opacity: 1; } 100% { opacity: 0; } }
@keyframes funIcon { 0% { transform: translateY(30px) scale(.2) rotate(-30deg); } 100% { transform: none; } }

#fun-count { position: absolute; left: 0; right: 0; top: 34%; text-align: center; font-family: var(--ui); font-weight: 900; font-size: clamp(70px, 12vw, 150px); color: #f4ead8;
  text-shadow: 0 4px 0 #7a3d00, 0 0 40px rgba(255,140,40,.8); pointer-events: none; opacity: 0; z-index: 27; }
#fun-count.go { color: #ffd28a; }
#fun-count.on { animation: funCount .9s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes funCount { 0% { opacity: 0; transform: scale(2.2); } 25% { opacity: 1; transform: scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: scale(.85); } }
#fun-call { position: absolute; left: 0; right: 0; top: 24%; text-align: center; font-family: var(--ui); font-weight: 900; font-size: calc(30px * var(--s)); letter-spacing: .04em;
  color: #f4ead8; text-shadow: 0 2px 0 rgba(0,0,0,.4), 0 0 22px rgba(0,0,0,.6); pointer-events: none; opacity: 0; z-index: 27; }
#fun-call.on { animation: funCall 1.4s ease both; }
@keyframes funCall { 0% { opacity: 0; transform: translateY(10px) scale(.8); } 15% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px); } }

.fun-card { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 46; width: min(calc(440px * var(--s)), 92vw); padding: 26px 28px 22px; text-align: center;
  font-family: var(--ui); color: #f4ead8; pointer-events: auto; animation: funCardIn .45s cubic-bezier(.2,1.3,.4,1); }
@keyframes funCardIn { from { opacity: 0; transform: translate(-50%, -44%) scale(.92); } to { opacity: 1; transform: translate(-50%, -50%); } }
/* (on a phone it lies over the news and the buttons: nothing may be read through it) */
@media (pointer: coarse) { .fun-card { background: rgba(11,20,39,.975) !important; } }
.fun-card .k { font-size: calc(12.5px * var(--s)); font-weight: 800; letter-spacing: .3em; text-transform: uppercase; color: #ffb27a; }
.fun-card h2 { font-family: var(--font); font-weight: 400; font-size: calc(32px * var(--s)); margin: 6px 0 4px; }
.fun-card .big { font-size: calc(46px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; }
.fun-card .medal svg { width: 56%; height: 56%; display: block; } .fun-card .medal { width: 86px; height: 86px; margin: 8px auto 4px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 30px; color: #0d1a30;
  box-shadow: inset 0 -6px 0 rgba(0,0,0,.18), 0 0 30px rgba(255,210,120,.5); animation: funMedal .8s cubic-bezier(.2,1.6,.4,1) .15s both; }
@keyframes funMedal { from { transform: scale(0) rotate(-200deg); } to { transform: none; } }
.fun-card .rows { margin: 14px 0 4px; text-align: left; font-size: calc(15px * var(--s)); }
.fun-card .rows div { display: flex; justify-content: space-between; padding: 6px 2px; border-bottom: 1px solid rgba(244,234,216,.08); }
.fun-card .rows b { font-variant-numeric: tabular-nums; }
.fun-card .rc-share { margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(244,234,216,.1); }
.fun-card .rc-share button { font-family: var(--ui); font-weight: 800; font-size: calc(13.5px * var(--s)); letter-spacing: .1em; text-transform: uppercase; display: inline-flex; align-items: center; gap: 9px;
  padding: 9px 18px 9px 15px; min-height: 44px; border-radius: 999px; border: 1px solid rgba(201,163,92,.85); background: rgba(201,163,92,.14); color: #ffe2b0; }
.fun-card .rc-share button:hover { background: rgba(201,163,92,.26); }
.fun-card .rc-share svg { width: 18px; height: 18px; flex: none; }
.fun-card .btns { display: flex; gap: 10px; justify-content: center; margin-top: 18px; flex-wrap: wrap; }
.fun-card .btns button { font-family: var(--ui); font-weight: 800; font-size: calc(14px * var(--s)); letter-spacing: .1em; text-transform: uppercase; padding: 11px 20px; border-radius: 999px;
  border: 1px solid rgba(244,234,216,.28); background: rgba(244,234,216,.07); color: #f4ead8; min-height: 44px; }
.fun-card .btns button.gold { background: var(--gold); border-color: var(--gold); color: #0d1a30; }
.fun-card .rew { margin-top: 12px; display: inline-flex; align-items: center; gap: 6px; font-weight: 800; color: #ffd28a; font-size: calc(18px * var(--s)); }
.fun-card .rew .acorn { width: 1.3em; height: 1.3em; }
.fun-card .nb { color: #7dffa8; font-weight: 800; letter-spacing: .14em; font-size: calc(13px * var(--s)); text-transform: uppercase; animation: funBlink 1s steps(2) infinite; }
@keyframes funBlink { 50% { opacity: .35; } }
.fun-card kbd, #fun-book kbd, #fun-ch kbd, #fun-dlg kbd, #fun-race kbd { font-family: var(--ui); font-weight: 700; font-size: .8em; display: inline-block; min-width: 1.4em; text-align: center; letter-spacing: 0;
  background: rgba(244,234,216,0.14); border: 1px solid rgba(244,234,216,0.32); border-bottom-width: 2px; border-radius: 6px; padding: 0 6px; line-height: 1.4; margin-left: 4px; text-transform: none; }
.fun-card .btns button.gold kbd { background: rgba(13,26,48,.14); border-color: rgba(13,26,48,.3); color: #0d1a30; }

#fun-polaroid { position: absolute; right: calc(22px + var(--sar)); top: 34%; width: 190px; padding: 10px 10px 34px; background: #f7f3ea; border-radius: 3px; box-shadow: 0 14px 40px rgba(0,0,0,.45);
  transform: rotate(4deg); pointer-events: none; opacity: 0; transition: opacity .5s; z-index: 26; font-family: var(--font); color: #2b2b2b; text-align: center; }
#fun-polaroid img { width: 100%; display: block; background: #222; aspect-ratio: 4 / 3; object-fit: cover; }
#fun-polaroid div { margin-top: 8px; font-size: 15px; font-style: italic; }
#fun-polaroid.on { opacity: 1; animation: funPola .7s cubic-bezier(.2,1.4,.4,1); }
@keyframes funPola { from { transform: translateY(40px) rotate(-8deg) scale(.6); } to { transform: rotate(4deg); } }

#fun-meter { position: absolute; left: 50%; bottom: calc(24vh + var(--sab)); transform: translateX(-50%); width: min(340px, 70vw); pointer-events: none; opacity: 0; transition: opacity .2s; font-family: var(--ui); text-align: center; }
#fun-meter.on { opacity: 1; }
#fun-meter .bar { height: 16px; border-radius: 999px; background: rgba(12,22,40,.75); border: 1px solid rgba(244,234,216,.3); overflow: hidden; position: relative; }
#fun-meter .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: linear-gradient(90deg, #7dd6ff, #ffd28a 60%, #ff5f05); border-radius: 999px; }
#fun-meter .bar b { position: absolute; top: -3px; bottom: -3px; width: 3px; background: #fff; left: 82%; box-shadow: 0 0 6px #fff; }
#fun-meter .lb { font-size: calc(13px * var(--s)); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 6px; text-shadow: 0 1px 6px rgba(0,0,0,.8); }

#fun-qhud { margin-top: 12px; text-align: right; font-family: var(--ui); text-shadow: 0 1px 10px rgba(0,0,0,.75); pointer-events: none; }
#fun-qhud .qk { font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .28em; text-transform: uppercase; color: #ffd28a; }
#fun-qhud .qt { font-size: calc(15px * var(--s)); font-weight: 600; margin-top: 3px; line-height: 1.35; }
#fun-qhud .qp { font-size: calc(13px * var(--s)); opacity: .9; margin-top: 2px; }
#fun-qhud .qbar { height: 5px; border-radius: 5px; background: rgba(244,234,216,.18); margin-top: 6px; overflow: hidden; margin-left: auto; width: 160px; }
#fun-qhud .qbar i { display: block; height: 100%; background: linear-gradient(90deg, #ff5f05, #ffd28a); }
#status .fun-split { font-weight: 800; font-size: calc(18px * var(--s)); }
#status .fun-btns { margin-top: 6px; display: inline-flex; gap: 8px; pointer-events: auto; }
#status .fun-btns button { font-family: var(--ui); font-weight: 800; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; padding: 6px 12px; border-radius: 999px;
  border: 1px solid rgba(244,234,216,.3); background: rgba(12,22,40,.6); color: #f4ead8; min-height: 32px; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #fun-pts { top: calc(14px + var(--sat)); right: calc(118px + var(--sar)); font-size: calc(15px * var(--s)); padding: 5px 11px 5px 7px; }
  @media (max-width: 340px) { #fun-pts { right: calc(70px + var(--sar)); } }
  #fun-dlg { bottom: calc(12px + var(--sab)); padding: 20px 18px 14px; }
  #fun-dlg .tx { font-size: calc(16.5px * var(--s)); }
  #fun-dlg .hint { display: none; }
  /* (where these sit on a phone: hudlayout.js) */
  #fun-splash .band { padding: 12px 18px; } #fun-splash .t { font-size: 28px; } #fun-splash .s { font-size: calc(14px * var(--s)); }
  #fun-polaroid { width: 140px; }
  #fun-qhud { margin-top: 8px; }
}
/* a card that would be taller than the window (fitCard below): the medal beside the words, less air, "Challenge a friend" among the
   other buttons; what is still too tall scrolls */
.fun-card.snug { padding: 14px 22px 12px; max-height: calc(100vh - 12px); max-height: calc(100dvh - 12px); overflow-y: auto; box-sizing: border-box; width: min(460px, 92vw); }
.fun-card.snug h2 { font-size: 23px; margin: 2px 0; } .fun-card.snug .big { font-size: 30px; } .fun-card.snug .rows { margin: 6px 0 2px; font-size: 13.5px; } .fun-card.snug .rows div { padding: 3px 2px; }
.fun-card.snug .medal { position: absolute; left: 20px; top: 30px; width: 58px; height: 58px; margin: 0; font-size: 22px; } .fun-card.snug .rew { margin-top: 6px; font-size: 15px; } .fun-card.snug .btns { margin-top: 8px; gap: 8px; }
.fun-card.snug .btns button, .fun-card.snug .rc-share button { font-size: 12.5px; padding: 8px 14px; letter-spacing: .06em; } .fun-card.snug .rc-share { margin-top: 8px; padding-top: 0; border-top: 0; }
.fun-card.snug.wide { width: min(620px, 94vw); } .fun-card.snug.wide .rows:has(> :nth-child(6)) { display: grid; grid-template-columns: 1fr 1fr; column-gap: 26px; }   /* (many rows on a phone held sideways: two columns, so the buttons stay in sight) */
@media (max-width: 480px) { .fun-card.snug .medal { left: 18px; top: 66px; width: 48px; height: 48px; font-size: 19px; } }   /* (beside the score: the title is as wide as the card) */
@media (pointer: coarse) and (max-height: 500px) { #fun-dlg { bottom: calc(4px + var(--sab)); } #fun-splash .band { padding: 6px 30px 10px; } #fun-splash .k { letter-spacing: .3em; } #fun-splash .t { font-size: 25px; margin-top: 2px; } #fun-splash .s { font-size: calc(13px * var(--s)); margin-top: 3px; line-height: 1.35; } }
`;

// A results card fits the window, whatever is on it: snug when it would be taller, and wide as well when that is not enough and there is
// room to the side. Measured again when something is added to it or the window changes.
function fitCard(el) {
  const over = () => el.scrollHeight > innerHeight - 14, fit = () => { if (!el.isConnected) { off(); return; } el.classList.remove('snug', 'wide'); if (over()) el.classList.add('snug'); if (over() && innerWidth > innerHeight) el.classList.add('wide'); };
  const mo = new MutationObserver(fit), off = () => { mo.disconnect(); removeEventListener('resize', fit); }; mo.observe(el, { childList: true, subtree: true }); addEventListener('resize', fit); fit();
}

export class UI {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g, hud = g.hud;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const mk = (id, cls, html = '') => { const e = document.createElement('div'); e.id = id; if (cls) e.className = cls; e.innerHTML = html; hud.root.appendChild(e); return e; };
    this.pts = mk('fun-pts', '', `${ACORN}<div class="pc"><div class="pr"><span>0</span><em class="dl"></em></div><div class="cr"></div></div>`);
    this.pts.title = 'Acorns: spend them in the Shop';
    // the semester under the number (.cr, filled by progress.js) opens the Passport's transcript, the number the Shop;
    // a tap anywhere on a touch screen opens the transcript (it has the Shop button: the two halves are too small to aim at)
    this.pts.addEventListener('click', (e) => {
      if (g.state !== 'play') return;
      hud.menu.open(isTouch || e.target.closest('.cr') ? 'degree' : 'shop');
    });
    this.ptsN = this.pts.querySelector('span');
    this.splash = mk('fun-splash', '', `<div class="band"><div class="ic"></div><div class="k"></div><div class="t"></div><div class="s"></div></div>`);
    this.count = mk('fun-count');
    this.call = mk('fun-call');
    this.pola = mk('fun-polaroid', '', '<img alt=""><div></div>');
    this.meter = mk('fun-meter', '', '<div class="lb"></div><div class="bar"><i></i><b></b></div>');
    this.qhud = mk('fun-qhud', '', '<div class="qk"></div><div class="qt"></div><div class="qp"></div>');
    const goal = hud.$('#goal'); if (goal) goal.appendChild(this.qhud); // flows under the compass goal line
    this.dlg = mk('fun-dlg', 'panel', `<div class="nm"></div><div class="tx"></div><div class="ch"></div><div class="nx">▼</div><div class="hint">${isTouch ? '' : '<kbd>E</kbd> / <kbd>Space</kbd>'}</div>`);
    this.shown = 0; this.target = 0; this.popT = 0; this.qhudKey = ''; this.splashQ = []; this.polaLeft = 0;
    this.placeCounter();
    addEventListener('resize', () => this.placeCounter());
  }
  // keep the acorn pill just left of the Menu button, whatever its width
  placeCounter() {
    const mb = this.g.hud.$('#menubtn'); if (!mb) return;
    requestAnimationFrame(() => { const w = mb.getBoundingClientRect().width; if (w > 20) this.pts.style.right = `calc(${Math.round(w + 26)}px + var(--sar))`; });
  }
  setPoints(n, animate) {
    this.target = n;
    if (!animate) { this.shown = n; this.ptsN.textContent = n.toLocaleString(); }
  }
  pop(n, why) {
    const p = this.pts;
    const r = p.getBoundingClientRect();
    if (!r.width || this.g.state === 'chimes') { this.pending = (this.pending || []).slice(-2).concat([[n, why]]); return; } // shown once the HUD is back
    p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
    // the gain shows inside the pill (it widens to the left), so nothing ever lands on the goal line below it
    const dl = p.querySelector('.dl'), wide = innerWidth > 700;
    dl.innerHTML = `+${n}${why && wide ? `<small>${esc(why)}</small>` : ''}`;
    if (wide) p.classList.add('gain'); // phones: the rolling number and the pop say it (no room beside the minimap)
    clearTimeout(this.gainT); this.gainT = setTimeout(() => p.classList.remove('gain'), 1800);
    // a little spray of sparks from the acorn, upward and sideways only
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('div'); s.className = 'fun-spark';
      const x = r.left + 14, y = r.top + r.height / 2; s.style.left = x + 'px'; s.style.top = y + 'px';
      document.body.appendChild(s);
      const a = -Math.PI * (0.05 + Math.random() * 0.9), d = 14 + Math.random() * 18;
      s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 520 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => s.remove();
    }
  }
  update(dt) {
    if (this.shown !== this.target) {
      const d = this.target - this.shown, step = Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 7)));
      this.shown += Math.sign(d) * Math.min(Math.abs(d), step);
      this.ptsN.textContent = this.shown.toLocaleString();
    }
    const play = this.g.state === 'play', L = this.g.hud.layout;
    this.pts.style.opacity = play || this.g.state === 'paused' ? 1 : 0;
    const until = this.splash.classList.contains('on') && this.splashUntil > performance.now() ? L.until(this.splash, this.splashUntil) : this.splashUntil;
    if (until !== this.splashUntil) {   // no room for it yet: its four seconds haven't begun (the name of a race that is starting is news for a moment only)
      this.splashUntil = until; if (until < performance.now()) { this.splash.classList.remove('on'); const c = this.cur; if (c && !c.now && !c.said) { c.said = true; this.g.hud.toast(c.a[1].replace(/<[^>]*>/g, ''), c.a[2] || c.a[0], 4000); } }   // (a small screen never had room for it: then a small message says it, so nothing is lost)
      if (this.cur && this.cur.now && (this.cur.t = (this.cur.t || 0) + dt) > 1.5) { this.splash.classList.remove('on'); this.splashUntil = 0; }
    }
    else if (this.splash.classList.contains('on') && performance.now() > this.splashUntil + 400) this.splash.classList.remove('on');   // (over: left on, it would play again each time the screen's parts come back from a game)
    if (this.polaLeft > 0 && (this.polaLeft = L.tick(this.pola, this.polaLeft, dt)) <= 0) this.pola.classList.remove('on');
    if (play && !this.g.hud.root.classList.contains('hidden')) {
      if (this.splashQ.length && !(this.fun.goalT > 0) && !this.fun.splashing() && !this.g.hud.holdNews()) this.showSplash(...this.splashQ.shift());
      else if (this.pending && this.pending.length && !(this.popT > 0)) { const [n, why] = this.pending.shift(); this.pop(n, why); this.popT = 0.5; }
    }
    if (this.popT > 0) this.popT -= dt;
  }
  // a Zelda-style "you got it" moment: icon, kicker, title, line. One at a time, the rest wait their turn (now: a race
  // or a hole that is starting doesn't wait; one it cuts short comes back afterwards)
  showSplash(kicker, title, text, icon = '', now = false) {
    const me = [kicker, title, text, icon];
    if (kicker === 'Quest complete') this.splashQ = this.splashQ.filter(q => q[0] !== 'Quest started' || q[1] !== title);   // (it waited so long that it is over: no news any more)
    if (this.g.hud.root.classList.contains('hidden') || (!now && (this.fun.splashing() || this.fun.goalT > 0 || this.g.hud.holdNews()))) { this.splashQ.push(me); return; }   // (one big title at a time, a goal's too)
    if (this.cur && !this.cur.now && this.splashUntil - performance.now() > 1500 && this.fun.splashing()) this.splashQ.unshift(this.cur.a);
    this.cur = { a: me, now };
    const s = this.splash;
    s.classList.toggle('hi', !!this.g.activities.chimeUI); // stay clear of the chimes panel
    s.querySelector('.ic').innerHTML = icon; s.querySelector('.ic').style.display = icon ? '' : 'none';
    s.querySelector('.k').textContent = kicker; s.querySelector('.t').innerHTML = title; s.querySelector('.s').textContent = text || '';
    s.classList.remove('on'); void s.offsetWidth; s.classList.add('on');
    this.splashUntil = performance.now() + 4000;
  }
  // a game begins: a splash about something else comes back when it is over
  clear() {
    const F = this.fun, S = this.g.progress; if (F.goalT > 1 && F.lastGoal) { F.heldGoals.unshift(F.lastGoal); F.goalT = 0; } this.g.hud.$('#celebrate').classList.remove('on'); if (S && S.again) S.again();
    if (this.cur && !this.cur.now && this.fun.splashing()) { this.splashQ.unshift(this.cur.a); this.splash.classList.remove('on'); this.splashUntil = 0; }
  }
  countdown(txt, go = false) {
    const c = this.count; c.textContent = txt; c.classList.toggle('go', go);
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  callout(txt, color = '#f4ead8') {
    const c = this.call; c.textContent = txt; c.style.color = color;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  polaroid(url, caption) {
    const p = this.pola; p.querySelector('img').src = url; p.querySelector('div').textContent = caption;
    p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
    this.polaLeft = 3.6;
  }
  // objective panel under the goal line (quests, disc golf); key avoids rewriting the DOM every frame
  setQuestHUD(kicker, title, progress, frac) {
    const key = kicker + '|' + title + '|' + progress + '|' + (frac == null ? '' : frac.toFixed(2));
    if (key === this.qhudKey) return; this.qhudKey = key;
    const q = this.qhud;
    if (!title && !kicker) { q.style.display = 'none'; return; }
    q.style.display = '';
    q.innerHTML = `<div class="qk">${kicker}</div>${title ? `<div class="qt">${title}</div>` : ''}${progress ? `<div class="qp">${progress}</div>` : ''}${frac != null ? `<div class="qbar"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>` : ''}`;
  }
  // a centred card with rows and buttons; returns { el, close }
  card(html, buttons = [], onClose) {
    freeMouse();
    const el = document.createElement('div'); el.className = 'fun-card panel';
    el.innerHTML = html + `<div class="btns">${buttons.map((b, i) => `<button class="${b.gold ? 'gold' : ''}" data-i="${i}">${b.label}${b.key && !isTouch ? ` <kbd>${b.key}</kbd>` : ''}</button>`).join('')}</div>`;
    document.body.appendChild(el); fitCard(el);
    const keys = (e) => { const b = buttons.find(b => b.code === e.code || (b.codes && b.codes.includes(e.code))); if (b) { e.preventDefault(); e.stopImmediatePropagation(); fire(b); } };
    const close = () => { el.remove(); removeEventListener('keydown', keys, true); onClose && onClose(); };
    const fire = (b) => { close(); b.fn && b.fn(); };
    el.querySelectorAll('.btns button').forEach(btn => btn.onclick = (e) => { e.stopPropagation(); fire(buttons[+btn.dataset.i]); });
    setTimeout(() => { if (el.isConnected) addEventListener('keydown', keys, true); }, 250);   // (closed before then: no keys left behind for a card that is gone)
    return { el, close };
  }
  // "Challenge a friend" on a results card, on its own row under the buttons: share(button) makes the link; the card stays up
  dare(card, share) {
    const row = document.createElement('div'); row.className = 'rc-share';
    row.innerHTML = `<button><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/></svg>Challenge a friend${isTouch ? '' : ' <kbd>C</kbd>'}</button>`;
    card.el.appendChild(row); const btn = row.firstChild, key = (e) => { if (!card.el.isConnected) { removeEventListener('keydown', key, true); return; } if (e.code === 'KeyC' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); share(btn); } };
    btn.onclick = (e) => { e.stopPropagation(); share(btn); }; setTimeout(() => { if (card.el.isConnected) addEventListener('keydown', key, true); }, 250);   // (as the card's own keys: not a key held over the line)
  }
}

// ------------------------------------------------------------------------------------------- dialogue
// lines: [{ who, text }] or strings (spoken by the default speaker). A line may carry choices: [{ label, fn }], and on():
// called as it comes up (a sound, a gesture).
export class Dialogue {
  constructor(fun) { this.fun = fun; this.g = fun.g; this.el = fun.ui.dlg; this.on = false; }
  open(speaker, lines, onDone, opts = {}) {
    const g = this.g;
    this.speaker = speaker; this.lines = lines.map(l => typeof l === 'string' ? { text: l } : l); this.i = -1; this.onDone = onDone; this.opts = opts;
    this.tuck(false); this.prevState = g.state; g.state = 'paused'; this.on = true; this.skip = 2; this.sel = 0;
    freeMouse();
    if (g.input.showTouch) g.input.showTouch(false);
    g.hud.setPrompt('');
    this.el.classList.add('on');
    this.el.onclick = (e) => { if (e.target.closest('button')) return; this.advance(); };
    // a two-shot: turn to face the speaker and swing the camera round to the side
    const n = speaker.npc, P = g.player;
    if (n) {
      n.hidden = true;
      const dx = n.x - P.pos.x, dz = n.z - P.pos.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      P.facing = Math.atan2(dx, -dz); P.obj.rotation.y = Math.PI - P.facing;
      const mx = (n.x + P.pos.x) / 2, mz = (n.z + P.pos.z) / 2, cam = g.camera.position;
      const side = Math.sign((cam.x - mx) * -uz + (cam.z - mz) * ux) || 1;
      // back off far enough that both fit across the screen (portrait phones are narrow); someone who talks to you from
      // further off (you were busy with their request) is shown alone, from the front. up: how high they stand (a plinth)
      const C = g.camera, hf = Math.atan(Math.tan(C.fov * Math.PI / 360) * C.aspect), D = Math.max(3.1, (l / 2 + 1.1) / Math.tan(hf * 0.92));
      if (!this.shot || this.shot.n !== n) this.from = cam.clone();
      const up = (n.up || 0) + (n.obj ? n.obj.position.y : 0), alone = l > 5 || opts.alone, fy = n.yaw || 0, D1 = Math.max(2.5, 0.95 / Math.tan(hf));
      const V = cam.constructor, k0 = this.shot && this.shot.n === n ? this.shot.k : 0, S = sightOf(g, mx, mz, 16);
      const set = n.shot && n.shot(D1);   // a scene of their own: [camera x, y, z, looking at x, y, z]
      // Where from: the first of these with nothing in its way (sight.js: a wall, a trunk). The shot meant for it, then round
      // to either side, nearer, and (two of you) from the other side or over your shoulder
      let look, cams;
      if (set || alone) {
        look = set ? set.slice(3) : [n.x, up + 1.3, n.z]; const c = set ? set.slice(0, 3) : [n.x + Math.sin(fy + 0.35) * D1, up + 1.6, n.z + Math.cos(fy + 0.35) * D1];
        cams = [c]; for (const k of [1, 0.7]) for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) if (a || k < 1) cams.push(swung(look, c, a, k));
      } else {
        look = [mx + ux * 0.4, 1.32 + up * 0.55 - (D - 3.1) * 0.04, mz + uz * 0.4]; const y = 1.65 + up * 0.55 + D * 0.06, at = (s, d, b) => [mx - uz * s * d - ux * b, y, mz + ux * s * d - uz * b];
        cams = [at(side, D, 1.1), at(-side, D, 1.1), at(side, D * 0.86, 2), at(-side, D * 0.86, 2)]; for (const s of [side, -side]) cams.push([P.pos.x - ux * 1.7 - uz * s * 0.75, y + 0.2, P.pos.z - uz * 1.7 + ux * s * 0.75]);
      }
      const to = cams[pickShot(S, look, cams)]; this.shot = { n, k: k0, to: new V(...to), look: new V(...look) };
      // someone shown alone: if you stand in front of the lens, or right beside it, you are out of the picture while they talk
      if (set || alone) { const vx = look[0] - to[0], vz = look[2] - to[2], L2 = vx * vx + vz * vz || 1, q = Math.max(0, Math.min(1, ((P.pos.x - to[0]) * vx + (P.pos.z - to[2]) * vz) / L2)), off = Math.hypot(P.pos.x - to[0] - vx * q, P.pos.z - to[2] - vz * q); if (off < 0.7 + 0.8 * (1 - q)) this.tuck(true); }
    } else this.shot = null;
    this.next();
  }
  tuck(on) { const o = this.g.player.obj; if (on && o.visible) { o.visible = false; this.tucked = true; } else if (!on && this.tucked) { o.visible = true; this.tucked = false; } }
  next() {
    this.i++;
    if (this.i >= this.lines.length) { this.close(); return; }
    const L = this.lines[this.i];
    const who = L.who || this.speaker.name, sub = L.who ? '' : (this.speaker.role || '');
    this.el.querySelector('.nm').innerHTML = `${who}${sub ? `<small>${sub}</small>` : ''}`;
    this.full = touchWords(L.text); this.shown = 0; this.typing = true; this.el.classList.remove('ready');
    this.el.querySelector('.tx').innerHTML = '';
    const ch = this.el.querySelector('.ch'); ch.innerHTML = '';
    this.choices = L.choices || null;
    this.blipT = 0; if (L.on) L.on();
  }
  renderChoices() {
    const ch = this.el.querySelector('.ch');
    ch.innerHTML = this.choices.map((c, i) => `<button class="${i === this.sel ? 'sel' : ''}" data-i="${i}">${c.label}${isTouch ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join('');
    ch.querySelectorAll('button').forEach(b => b.onclick = (e) => { e.stopPropagation(); this.pick(+b.dataset.i); });
  }
  pick(i) {
    const c = this.choices[i]; if (!c) return;
    this.choices = null; this.close(true);
    c.fn && c.fn();
  }
  advance() {
    if (this.typing) { this.shown = this.full.length; return; }
    if (this.choices) { this.pick(this.sel); return; }
    this.next();
  }
  close(viaChoice = false) {
    const g = this.g; this.tuck(false);
    if (this.shot && !viaChoice) { this.shot.n.hidden = false; this.shot = null; }
    this.on = false; this.el.classList.remove('on', 'ready'); this.el.onclick = null;
    if (g.state === 'paused') g.state = 'play';
    if (g.input.showTouch) g.input.showTouch(true);
    const cb = this.onDone; this.onDone = null;
    if (!viaChoice && cb) cb();
  }
  update(dt) {
    if (this.shot && !this.on) { this.shot.n.hidden = false; this.shot = null; }
    if (!this.on) return;
    const g = this.g, I = g.input;
    if (this.shot) {
      const s = this.shot; s.k = Math.min(1, s.k + dt * 2.2); const e = s.k * s.k * (3 - 2 * s.k);
      g.camera.position.copy(this.from).lerp(s.to, e); g.camera.lookAt(s.look); SHOT.value[0] = s.look.x; SHOT.value[1] = s.look.z; SHOT.value[2] = 1;   // (nobody walks through the picture)
    }
    if (this.typing) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.full.length, this.shown + dt * 52);
      const n = Math.floor(this.shown);
      if (n !== before) {
        // markup-aware reveal: count only visible characters
        this.el.querySelector('.tx').innerHTML = reveal(this.full, n);
        this.blipT -= n - before;
        if (this.blipT <= 0) { this.blipT = 3; this.fun.sfx.voice(this.speaker.voice || 1); }
      }
      if (this.shown >= this.full.length) {
        this.typing = false; this.el.querySelector('.tx').innerHTML = this.full; this.el.classList.add('ready');
        if (this.choices) { this.sel = 0; this.renderChoices(); this.el.classList.remove('ready'); }
      }
    }
    if (this.skip > 0) { this.skip--; return; }
    if (this.choices && !this.typing) {
      if (I.wasPressed('ArrowRight') || I.wasPressed('ArrowDown') || I.wasPressed('KeyD') || I.wasPressed('KeyS')) { this.sel = (this.sel + 1) % this.choices.length; this.renderChoices(); this.fun.sfx.tick(); }
      if (I.wasPressed('ArrowLeft') || I.wasPressed('ArrowUp') || I.wasPressed('KeyA') || I.wasPressed('KeyW')) { this.sel = (this.sel + this.choices.length - 1) % this.choices.length; this.renderChoices(); this.fun.sfx.tick(); }
      for (let i = 0; i < this.choices.length; i++) if (I.wasPressed('Digit' + (i + 1))) { this.pick(i); return; }
    }
    if (I.wasPressed('KeyE') || I.wasPressed('Space')) this.advance(); // (Enter is reserved for social chat)
    else if (I.wasPressed('Escape') && !this.choices) { this.i = this.lines.length; this.typing = false; this.close(); }
  }
}

// reveal the first n visible characters of a string that may contain simple <em>..</em> tags
function reveal(s, n) {
  let out = '', k = 0, open = [];
  for (let i = 0; i < s.length && k < n; i++) {
    if (s[i] === '<') { const j = s.indexOf('>', i); const tag = s.slice(i, j + 1); out += tag; if (tag[1] === '/') open.pop(); else open.push(tag); i = j; continue; }
    out += s[i]; k++;
  }
  for (let i = open.length - 1; i >= 0; i--) out += '</' + open[i].slice(1).split(/[\s>]/)[0] + '>';
  return out;
}

export const fmtTime = (t) => { if (t == null || !isFinite(t)) return '–:––'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
export const fmtDist = (d) => d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
export const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
