// The one panel at the top of the screen that every game outside uses while you play it: a big number, a line under it, a small
// line, and buttons that are also keys. One game at a time has it. (Its place on the screen: hudlayout.js, '#fun-race'.)
//   hud.open(me, [{ id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn }])   hud.set(big, line, small)   hud.close(me)
import { isTouch } from '../config.js';

const CSS = `
#fun-race { position: absolute; left: 50%; top: calc(66px + var(--sat)); transform: translateX(-50%); text-align: center; font-family: var(--ui); color: #fff6e2; pointer-events: none; display: none; }
#fun-race .t { font-size: calc(46px * var(--s)); font-weight: 900; font-variant-numeric: tabular-nums; letter-spacing: 0; line-height: 1.05; }
#fun-race .t:empty, #fun-race .r:empty, #fun-race .m:empty { display: none; }
#fun-race .r { font-size: calc(18px * var(--s)); font-weight: 800; }
#fun-race .r[data-goal]:not([data-goal=''])::after { content: attr(data-goal); display: block; font-size: .8em; font-weight: 700; color: #ffcf5a; margin-top: 2px; }
#fun-race .sp { font-weight: 800; margin-left: 6px; }
#fun-race .m { font-size: calc(14.5px * var(--s)); font-weight: 700; margin-top: 3px; }
/* (the one hint a game may give you: dark words on a cream card, as in the tower and on the wall) */
#fun-race .m.say, #fun-race .m .how { font-size: calc(17px * var(--s)); font-weight: 700; line-height: 1.35; color: #101d36; background: #fff6e2; border-radius: 14px; padding: 8px 18px; text-shadow: none; }
#fun-race .m.say { width: max-content; max-width: min(560px, 92vw); margin: 10px auto 0; box-sizing: border-box; } #fun-race .m .how { display: inline-block; }
#fun-race .m kbd { font-family: var(--ui); font-weight: 800; font-size: .86em; color: inherit; background: none; border: 1.5px solid currentColor; border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; margin: 0 1px; box-shadow: none; }
#fun-race .m .bt { color: #ffcf5a; }
#fun-race .b { margin-top: 10px; display: inline-flex; gap: 8px; pointer-events: auto; }
#fun-race .b button { font-family: var(--ui); font-weight: 800; font-size: calc(13.5px * var(--s)); padding: 7px 14px; border-radius: 999px; border: 1px solid rgba(255,246,226,.25); background: rgba(12,22,40,.82); color: #fff6e2; min-height: 38px; }
/* outside, with room: a solid card in the corner, so nothing hangs in the middle of what you are looking at; the hint stands low in the middle */
@media (min-width: 701px) and (min-height: 501px) {
  body.in-game:not(.g-room) #fun-race { left: calc(20px + var(--sal, 0px)); top: calc(18px + var(--sat)); transform: none; text-align: left; background: rgba(12,22,40,.82); border-radius: 18px; padding: 12px 22px 14px; min-width: 190px; box-sizing: border-box; }
  body.in-game:not(.g-room) #fun-race .b button { background: rgba(255,246,226,.1); }
  body.in-game:not(.g-room) #fun-race .m.say { display: none; } body.in-game:not(.g-room) #fun-tip.on { display: block; }
}
#fun-tip { position: absolute; left: 50%; bottom: calc(96px + var(--sab)); transform: translateX(-50%); display: none; width: max-content; max-width: min(620px, 60vw); box-sizing: border-box; pointer-events: none; font: 700 calc(18px * var(--s))/1.35 var(--ui); color: #101d36; background: #fff6e2; border-radius: 14px; padding: 9px 20px; text-align: center; }
#fun-tip kbd { font-family: var(--ui); font-weight: 800; font-size: .86em; color: inherit; background: none; border: 1.5px solid currentColor; border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; margin: 0 1px; box-shadow: none; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {   /* (its place on a phone: hudlayout.js) */
  #fun-race { width: max-content; max-width: 92vw; } #fun-race::before { content: ''; position: absolute; inset: -12px -30px -8px; z-index: -1; background: radial-gradient(closest-side, rgba(8,14,28,.58), rgba(8,14,28,.42) 55%, rgba(8,14,28,0)); } #fun-race .t { font-size: calc(34px * var(--s)); } #fun-race .r { font-size: calc(15.5px * var(--s)); } #fun-race .m { font-size: calc(13px * var(--s)); text-wrap: balance; } #fun-race .m.say, #fun-race .m .how { font-size: calc(14.5px * var(--s)); padding: 6px 14px; } #fun-race .m.say { margin-top: 6px; } #fun-race .b { margin-top: 6px; }
}
/* outside on a phone: beside the map, where the compass was, so the middle stays clear for where you are going; the hint low, over your thumbs */
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  body.in-game:not(.g-room) #fun-race { left: calc(140px + var(--sal, 0px)); top: calc(54px + var(--sat)); transform: none; text-align: left; max-width: calc(100vw - 150px); } body.in-game:not(.g-room) #fun-race::before { inset: -8px -22px -8px -16px; background: radial-gradient(farthest-side, rgba(8,14,28,.5), rgba(8,14,28,.36) 60%, rgba(8,14,28,0)); }
  body.in-game:not(.g-room) #fun-race .b { margin-top: 6px; } body.in-game:not(.g-room) #fun-race .m.say { display: none; } body.in-game:not(.g-room) #fun-tip.on { display: block; } body.in-game #speedo { display: none !important; }
  #fun-tip { bottom: calc(var(--low, 120px) + 66px); max-width: 90vw; font-size: calc(16px * var(--s)); padding: 7px 16px; text-wrap: balance; }
}
@media (max-width: 700px) and (orientation: portrait) { body.in-game:not(.g-room, .g-suit) #fun-tip { bottom: calc(160px + var(--sab)); } body.in-game:not(.g-room, .g-suit) #fun-meter { bottom: calc(118px + var(--sab)); } }   /* (one row of buttons here) */
@media (pointer: coarse) and (max-height: 500px) { body.in-game:not(.g-room) #fun-race { top: calc(8px + var(--sat)); max-width: calc(50vw - 170px); } #fun-tip { bottom: calc(60px + var(--sab)); max-width: 56vw; } }
/* The quiet screen: while a game has your hands (fun.hands() puts these classes on <body>) only that game is on it, with the menu,
   your acorns and the map. Messages fade rather than go: one that is up but can't be seen keeps its time (hudlayout.js waiting()) and is back after */
body.in-game :is(#guide, #banner, #toasts, #celebrate, #sem-up, #soc-panel, #soc-card, #soc-feed, #sky-streak, #fun-polaroid, #chatter) { opacity: 0 !important; }
body.in-game :is(#guide, #toasts, #soc-panel, #soc-card, #sky-streak), body.in-game :is(#guide, #toasts, #soc-panel, #soc-card, #sky-streak) * { pointer-events: none !important; }
body.in-game :is(#travel, #ttravel, #hint, #goal, #fun-qhud, #soc-tb), body:is(.g-golf, .g-race, .g-tag) #prompt,
body.g-room :is(#mini, #compass, #speedo), body:is(.g-golf, .g-tag) #speedo, body.in-game #compass { display: none !important; }
/* the round buttons on a phone: the ones this game uses (tag: Throw is your dive) */
body.in-game #tbtns .tb:is(:not([data-role]), [data-role="act"], [data-role="light"]), body.in-game #tbtns [data-role="wave"], body:is(.g-bike, .g-suit) #tbtns [data-role="throw"], body:is(.g-golf, .g-tag) #tbtns [data-role="jump"], body.g-room #tbtns [data-role="jump"] { display: none !important; }
body.in-game #tbtns { display: flex; justify-content: flex-end; } body.g-room #tbtns .tb { width: 84px; height: 84px; font-size: 16px; }
body.g-room #fun-race::before { content: ''; position: absolute; inset: -14px -48px -10px; z-index: -1; background: radial-gradient(closest-side, rgba(8,14,28,.62), rgba(8,14,28,.45) 55%, rgba(8,14,28,0)); }
@media (min-width: 701px) and (min-height: 501px) { body.in-game #fun-meter { bottom: calc(38px + var(--sab)); } body.g-room #fun-race { top: calc(18px + var(--sat)); } }
@media (max-width: 700px) and (orientation: portrait) { body.g-room #fun-race { top: calc(66px + var(--sat)) !important; } }   /* (the map is away: its place) */
@media (pointer: coarse) and (max-height: 500px) { body.g-room #fun-race { top: calc(8px + var(--sat)) !important; } }
/* with little room: no small line, but always a friend's time to beat */
#fun-race.slim .m:not(.say) { font-size: 0; } #fun-race.slim .m br { display: none; } #fun-race.slim .m .how { font-size: calc(12px * var(--s)); } #fun-race.slim .m .bt { font-size: calc(12.5px * var(--s)); } #fun-race.slim .b { margin-top: 5px; }
`;

export class GameHud {
  constructor(g) {
    this.g = g; this.owner = null; this.btns = []; this.last = ['', '', ''];
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'fun-race'; this.el.innerHTML = '<div class="t"></div><div class="r"></div><div class="m"></div><div class="b"></div>';
    this.parts = [...this.el.children]; g.hud.root.appendChild(this.el);
    this.tip = document.createElement('div'); this.tip.id = 'fun-tip'; g.hud.root.appendChild(this.tip);   // (the hint again, for a wide screen: gamehud's own style says which of the two shows)
    this.el.addEventListener('pointerdown', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; e.stopPropagation(); e.preventDefault(); const b = this.btns.find(b => b.id === a.dataset.a); if (b) b.fn(); });
    addEventListener('keydown', (e) => {
      if (!this.owner || g.state !== 'play' || e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      const b = this.btns.find(b => b.code === e.code); if (b) { e.preventDefault(); b.fn(); }
    });
  }
  open(owner, btns) {
    this.owner = owner; this.btns = btns; this.last = ['', '', '']; for (let i = 0; i < 3; i++) this.parts[i].textContent = ''; this.parts[2].className = 'm'; this.say = false; this.tip.classList.remove('on'); this.goal('');
    this.parts[3].innerHTML = btns.map(b => `<button data-a="${b.id}">${b.label}${isTouch || !b.key ? '' : ` <kbd>${b.key}</kbd>`}</button>`).join('');
    this.el.style.display = 'block';
  }
  // (html; written only when it changes)
  set(big, line, small, say = small == null && this.say) {
    const a = [big, line, small]; for (let i = 0; i < 3; i++) if (a[i] != null && a[i] !== this.last[i]) { this.last[i] = a[i]; this.parts[i].innerHTML = a[i]; if (i === 2) this.hint(say); }
    if (this.say !== say) { this.say = say; this.parts[2].classList.toggle('say', say); this.hint(say); }
  }
  // what comes next (a medal, your best): a small line under the rest, on a wide screen
  goal(t) { if (t === this._goal) return; this._goal = t; this.parts[1].dataset.goal = t || ''; }
  hint(say) { if (say) this.tip.innerHTML = this.last[2]; this.tip.classList.toggle('on', !!(say && this.last[2])); }
  close(owner) { if (owner && this.owner !== owner) return; this.owner = null; this.btns = []; this.el.style.display = 'none'; this.tip.classList.remove('on'); }
}
