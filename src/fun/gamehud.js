// The one panel at the top of the screen that every game outside uses while you play it: a big number, a line under it, a small
// line, and buttons that are also keys. One game at a time has it. (Its place on the screen: hudlayout.js, '#fun-race'.)
//   hud.open(me, [{ id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn }])   hud.set(big, line, small)   hud.close(me)
import { isTouch } from '../config.js';

const CSS = `
#fun-race { position: absolute; left: 50%; top: calc(66px + var(--sat)); transform: translateX(-50%); text-align: center; font-family: var(--ui); text-shadow: 0 1px 10px rgba(0,0,0,.75); pointer-events: none; display: none; }
#fun-race .t { font-size: calc(40px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: .02em; line-height: 1.15; }
#fun-race .r { font-size: calc(15px * var(--s)); font-weight: 600; opacity: .95; }
#fun-race .sp { font-weight: 800; margin-left: 6px; }
#fun-race .m { font-size: calc(12.5px * var(--s)); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; opacity: .8; margin-top: 2px; }
#fun-race .m.say { letter-spacing: .02em; text-transform: none; font-size: calc(14px * var(--s)); opacity: 1; color: #ffe2b0; }
#fun-race .m .how { letter-spacing: .02em; text-transform: none; font-size: calc(14px * var(--s)); color: #ffe2b0; }
#fun-race .m .bt { color: #ffb27a; opacity: 1; }
#fun-race .b { margin-top: 8px; display: inline-flex; gap: 8px; pointer-events: auto; }
#fun-race .b button { font-family: var(--ui); font-weight: 800; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(244,234,216,.3); background: rgba(12,22,40,.62); color: #f4ead8; min-height: 34px; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {   /* (its place on a phone: hudlayout.js) */
  #fun-race { width: max-content; max-width: 92vw; } #fun-race::before { content: ''; position: absolute; inset: -16px -34px -10px; z-index: -1; background: radial-gradient(closest-side, rgba(8,14,28,.58), rgba(8,14,28,.42) 55%, rgba(8,14,28,0)); } #fun-race .t { font-size: calc(30px * var(--s)); line-height: 1.1; } #fun-race .m { font-size: calc(11.5px * var(--s)); letter-spacing: .04em; text-wrap: balance; } #fun-race .m.say { font-size: calc(13px * var(--s)); }
}
/* The quiet screen: while a game has your hands (fun.hands() puts these classes on <body>) only that game is on it, with the menu,
   your acorns and the map. Messages fade rather than go: one that is up but can't be seen keeps its time (hudlayout.js waiting()) and is back after */
body.in-game :is(#guide, #banner, #toasts, #celebrate, #sem-up, #soc-panel, #soc-card, #soc-feed, #sky-streak, #fun-polaroid, #chatter) { opacity: 0 !important; }
body.in-game :is(#guide, #toasts, #soc-panel, #soc-card, #sky-streak), body.in-game :is(#guide, #toasts, #soc-panel, #soc-card, #sky-streak) * { pointer-events: none !important; }
body.in-game :is(#travel, #ttravel, #hint, #goal, #fun-qhud, #soc-tb),
body.g-room :is(#mini, #compass, #speedo) { display: none !important; }
/* the round buttons on a phone: the ones this game uses (tag: Leap, on the Wave button while you run, is how you get away) */
body.in-game #tbtns .tb:is(:not([data-role]), [data-role="act"], [data-role="light"]), body.in-game:not(.g-tag) #tbtns [data-role="wave"], body:is(.g-tag, .g-bike, .g-suit) #tbtns [data-role="throw"], body.g-room #tbtns [data-role="jump"] { display: none !important; }
body.in-game #tbtns { display: flex; justify-content: flex-end; } body.g-room #tbtns .tb { width: 84px; height: 84px; font-size: 16px; }
body.in-game #fun-race::before { content: ''; position: absolute; inset: -14px -48px -10px; z-index: -1; background: radial-gradient(closest-side, rgba(8,14,28,.62), rgba(8,14,28,.45) 55%, rgba(8,14,28,0)); }
@media (min-width: 701px) and (min-height: 501px) { body.in-game #fun-meter { bottom: calc(38px + var(--sab)); } body.g-room #fun-race { top: calc(18px + var(--sat)); } }
@media (max-width: 700px) and (orientation: portrait) { body.g-room #fun-race { top: calc(66px + var(--sat)) !important; } }   /* (the map is away: its place) */
@media (pointer: coarse) and (max-height: 500px) { body.g-room #fun-race { top: calc(8px + var(--sat)) !important; } }
/* with little room: no small line, but always a friend's time to beat */
#fun-race.slim .m { font-size: 0; } #fun-race.slim .m br { display: none; } #fun-race.slim .m .how { font-size: calc(12px * var(--s)); } #fun-race.slim .m .bt { font-size: calc(12px * var(--s)); } #fun-race.slim .b { margin-top: 5px; }
`;

export class GameHud {
  constructor(g) {
    this.g = g; this.owner = null; this.btns = []; this.last = ['', '', ''];
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'fun-race'; this.el.innerHTML = '<div class="t"></div><div class="r"></div><div class="m"></div><div class="b"></div>';
    this.parts = [...this.el.children]; g.hud.root.appendChild(this.el);
    this.el.addEventListener('pointerdown', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; e.stopPropagation(); e.preventDefault(); const b = this.btns.find(b => b.id === a.dataset.a); if (b) b.fn(); });
    addEventListener('keydown', (e) => {
      if (!this.owner || g.state !== 'play' || e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      const b = this.btns.find(b => b.code === e.code); if (b) { e.preventDefault(); b.fn(); }
    });
  }
  open(owner, btns) {
    this.owner = owner; this.btns = btns; this.last = ['', '', '']; for (let i = 0; i < 3; i++) this.parts[i].textContent = ''; this.parts[2].className = 'm'; this.say = false;
    this.parts[3].innerHTML = btns.map(b => `<button data-a="${b.id}">${b.label}${isTouch || !b.key ? '' : ` <kbd>${b.key}</kbd>`}</button>`).join('');
    this.el.style.display = 'block';
  }
  // (html; written only when it changes)
  set(big, line, small, say = false) {
    const a = [big, line, small]; for (let i = 0; i < 3; i++) if (a[i] != null && a[i] !== this.last[i]) { this.last[i] = a[i]; this.parts[i].innerHTML = a[i]; }
    if (this.say !== say) { this.say = say; this.parts[2].classList.toggle('say', say); }
  }
  close(owner) { if (owner && this.owner !== owner) return; this.owner = null; this.btns = []; this.el.style.display = 'none'; }
}
