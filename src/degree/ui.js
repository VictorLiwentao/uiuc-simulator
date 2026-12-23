// What you see of the degree: the slip that says a class is passed, and the Degree tab (where you stand, the adviser's three,
// the whole catalogue). What counts and what comes next is decided in index.js and classes.js.
//   · #class-up: the slip. It waits until the screen is free (never over a race or a results card), several at once share
//     one, and a new semester's big moment (progress.js) comes after it, not with it.
//   · the Degree tab: menu.open('degree').
import { bus } from '../bus.js';
import { CLASSES, KINDS, BY, frac } from './classes.js';
import { GRAD, LADDER } from './ladder.js';
import { drawBadge } from '../fun/games.js';
import { esc } from '../fun/ui.js';
import { isTouch } from '../config.js';

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6l4.4 4.4L19 7.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
// a class that is not a game has its chapter's mark instead of a badge
const MARK = {
  start: svg('<path d="M12 4l9 4.5-9 4.5-9-4.5z"/><path d="M7 11v4.6c1.4 1.3 3.1 2 5 2s3.6-.7 5-2V11"/>'),
  folk: svg('<circle cx="12" cy="8" r="3.6"/><path d="M5 19.5c.8-3.9 3.5-6 7-6s6.200 2.1 7 6"/>'),
  find: svg('<path d="M6.4 10.5h11.200c0 5-2.5 8.700-5.6 10-3.1-1.300-5.6-5-5.6-10z"/><path d="M4.800 10.300c0-3 3.200-4.6 7.200-4.6s7.200 1.6 7.200 4.6z"/><path d="M12 5.6c0-1.4.5-2.300 1.6-2.700"/>'),
  explore: svg('<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  world: svg('<path d="M4 15l11-7 2.5 4-11.5 6z"/><path d="M15 8l3-2 3 4.6-3.5 1.4M10 16.5L8 21M12 15.5l2 5.5"/>'),
};
const fmtD = (d) => (d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m');
const hrs = (n) => `${n} hour${n === 1 ? '' : 's'}`;

const CSS = `
#class-up { position: absolute; left: 0; right: 0; margin: 0 auto; top: 15%; width: min(calc(430px * var(--s)), calc(100vw - 28px)); box-sizing: border-box; pointer-events: none; z-index: 26; opacity: 0; visibility: hidden;
  display: grid; grid-template-columns: auto 1fr; column-gap: 15px; align-items: center; padding: 13px 18px 13px 14px; border-radius: 6px; color: #13294b; font-family: var(--ui);
  background: linear-gradient(180deg, #fbf4e4, #f1e5cb); box-shadow: 0 14px 40px rgba(0,0,0,.42), inset 0 0 0 1px rgba(154,116,32,.35), inset 0 0 0 4px #fbf4e4, inset 0 0 0 5px rgba(154,116,32,.28); }
#class-up.on { visibility: visible; animation: cuIn var(--d, 4.4s) cubic-bezier(.2,.9,.25,1) both; }
/* (transform only: hudlayout.js moves it with translate) */
@keyframes cuIn { 0% { opacity: 0; transform: translateY(-26px); } 7% { opacity: 1; transform: translateY(4px); } 10%, 90% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-14px); } }
#class-up .h { grid-row: 1 / 3; width: calc(58px * var(--s)); height: calc(58px * var(--s)); border-radius: 50%; display: grid; place-content: center; text-align: center; color: #fff8e6; background: radial-gradient(circle at 35% 28%, #f6d892, #c9973a 58%, #93681d); box-shadow: 0 2px 6px rgba(90,60,10,.45), inset 0 0 0 2px rgba(255,248,224,.55); animation: cuStamp .5s .28s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes cuStamp { 0% { scale: 2.1; opacity: 0; rotate: -16deg; } 100% { scale: 1; opacity: 1; rotate: -6deg; } }
#class-up .h b { font-size: calc(23px * var(--s)); font-weight: 900; line-height: .95; text-shadow: 0 1px 2px rgba(80,50,0,.6); } #class-up .h small { font-size: calc(9px * var(--s)); font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
#class-up .k { font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .17em; text-transform: uppercase; color: #9a7420; }
#class-up .n { font-family: var(--font); font-size: calc(22px * var(--s)); line-height: 1.12; margin-top: 1px; }
#class-up .b { margin-top: 7px; display: flex; align-items: center; gap: 10px; font-size: calc(12px * var(--s)); font-weight: 700; font-variant-numeric: tabular-nums; }
#class-up .b i { flex: 1; height: 7px; border-radius: 7px; background: rgba(19,41,75,.14); overflow: hidden; } #class-up .b u { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #ff5f05, #ffb13d); transition: width 1.1s .75s cubic-bezier(.3,.8,.3,1); }
#class-up.slim .b { display: none; } #class-up.slim { padding-top: 9px; padding-bottom: 9px; } #class-up.slim .n { font-size: calc(18px * var(--s)); } #class-up.slim .h { width: calc(46px * var(--s)); height: calc(46px * var(--s)); }

@media (max-width: 700px) { #class-up { top: 25%; } }

.dg-top { display: flex; align-items: center; gap: 12px 26px; flex-wrap: wrap; margin-bottom: 18px; }
.dg-top .w { flex: 1; min-width: min(100%, 300px); }
.dg-top h2 { margin: 0; font-family: var(--font); font-weight: 400; font-size: calc(34px * var(--s)); line-height: 1.1; }
.dg-top .to { font-size: calc(15px * var(--s)); opacity: .82; margin-top: 4px; }
.dg-hr { text-align: right; font-variant-numeric: tabular-nums; } .dg-hr b { font-size: calc(44px * var(--s)); font-weight: 800; line-height: 1; } .dg-hr em { font-style: normal; font-size: calc(20px * var(--s)); opacity: .6; font-weight: 700; } .dg-hr small { display: block; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .65; margin-top: 3px; }
.dg-bar { display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; margin-top: 11px; } .dg-bar i { height: 9px; border-radius: 3px; background: rgba(244,234,216,.13); overflow: hidden; } .dg-bar u { display: block; height: 100%; background: linear-gradient(90deg, #ff5f05, #ffb13d); } .dg-bar i.full u { background: #e0b866; }
.dg-h { display: flex; align-items: baseline; gap: 12px; margin: 22px 0 10px; } .dg-h h3 { margin: 0; font-size: calc(12.5px * var(--s)); font-weight: 800; letter-spacing: .2em; text-transform: uppercase; color: #ffb27a; } .dg-h span { font-size: calc(13.5px * var(--s)); opacity: .7; flex: 1; } .dg-h button { font-size: calc(13px * var(--s)); font-weight: 700; color: #ffd28a; min-height: 40px; padding: 0 4px; }
.dg-next { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.dg-n { position: relative; display: flex; flex-direction: column; background: linear-gradient(180deg, #fbf4e4, #efe2c6); color: #13294b; border-radius: 8px; padding: 15px 17px 15px; box-shadow: 0 10px 26px rgba(0,0,0,.32); }
.dg-n .top { display: flex; gap: 12px; align-items: center; } .dg-n .top > div { min-width: 0; }
.dg-n h4 { margin: 0; font-family: var(--font); font-weight: 400; font-size: calc(21px * var(--s)); line-height: 1.12; }
.dg-n .c { font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #9a7420; }
.dg-n p { margin: 9px 0 12px; font-size: calc(14.5px * var(--s)); line-height: 1.4; flex: 1; } .dg-n p span { opacity: .68; white-space: nowrap; }
.dg-n .go { display: flex; gap: 8px; } .dg-n .go button { flex: 1; min-height: 44px; border-radius: 99px; font-weight: 800; font-size: calc(13px * var(--s)); letter-spacing: .06em; border: 1.5px solid rgba(19,41,75,.3); color: #13294b; } .dg-n .go button.a { background: #13294b; border-color: #13294b; color: #fff3da; }
.dg-ic { flex: none; width: calc(46px * var(--s)); height: calc(46px * var(--s)); } canvas.dg-ic { display: block; } .dg-mk { border-radius: 50%; display: grid; place-items: center; color: #fff3da; background: #13294b; } .dg-mk svg { width: 62%; height: 62%; }
.dg-ch { margin-bottom: 10px; border-radius: 12px; background: rgba(244,234,216,.05); border: 1px solid rgba(244,234,216,.12); }
.dg-ch > button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 16px; min-height: 52px; text-align: left; } .dg-ch > button b { font-size: calc(17px * var(--s)); } .dg-ch > button span { flex: 1; font-size: calc(13px * var(--s)); opacity: .66; } .dg-ch > button em { font-style: normal; font-weight: 800; font-size: calc(13.5px * var(--s)); font-variant-numeric: tabular-nums; white-space: nowrap; color: #ffd28a; }
.dg-ch > button::after { content: ''; flex: none; width: 8px; height: 8px; border: solid currentColor; border-width: 0 2.5px 2.5px 0; transform: rotate(45deg) translate(-2px, -2px); opacity: .6; } .dg-ch.open > button::after { transform: rotate(-135deg) translate(-2px, -2px); }
.dg-ls { display: none; grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr)); gap: 0 26px; padding: 0 16px 10px; } .dg-ch.open .dg-ls { display: grid; }
.dg-c { display: grid; grid-template-columns: calc(24px * var(--s)) 1fr auto; gap: 0 11px; align-items: center; padding: 9px 0; border-top: 1px solid rgba(244,234,216,.09); min-height: 48px; }
.dg-c .t { width: calc(22px * var(--s)); height: calc(22px * var(--s)); border-radius: 50%; border: 2px solid rgba(244,234,216,.3); box-sizing: border-box; display: grid; place-items: center; } .dg-c .t svg { width: 78%; } .dg-c.done .t { background: #e0b866; border-color: #e0b866; color: #13294b; }
.dg-c b { font-size: calc(15px * var(--s)); line-height: 1.25; display: block; } .dg-c small { font-size: calc(12.5px * var(--s)); opacity: .72; line-height: 1.35; display: block; } .dg-c .cd { font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .1em; opacity: .6; } .dg-c .pg { height: 4px; border-radius: 4px; background: rgba(244,234,216,.14); margin-top: 5px; max-width: 200px; overflow: hidden; } .dg-c .pg i { display: block; height: 100%; background: #ffb13d; }
.dg-c .r { text-align: right; font-size: calc(12.5px * var(--s)); font-weight: 800; white-space: nowrap; color: #ffd28a; } .dg-c .r button { display: block; margin: 3px 0 0 auto; padding: 7px 13px; min-height: 36px; border-radius: 99px; border: 1px solid rgba(244,234,216,.32); color: var(--ink); font-weight: 700; font-size: calc(12.5px * var(--s)); }
.dg-c.lock { opacity: .55; }
.dg-cr { font-size: calc(12.5px * var(--s)); font-weight: 700; color: #ffd28a; line-height: 1.35; margin-top: 2px; } .dg-cr.ok { display: flex; align-items: center; gap: 5px; color: #a9dcb4; } .dg-cr svg { width: 1.15em; height: 1.15em; flex: none; }
@media (max-width: 760px) { .dg-next { grid-template-columns: 1fr; } .dg-ch > button span { display: none; } .dg-ch > button b { flex: 1; } .dg-hr { text-align: left; } }
`;

export class DegreeUI {
  constructor(game, D) {
    this.g = game; this.D = D; this.q = []; this.wait = 0; this.openCh = new Set();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'class-up'; game.hud.root.appendChild(el);
    bus.on('class', (d) => { this.q.push(d); this.wait = 0; });
    game.hud.menu.addTab('degree', 'Degree', (root) => this.tab(root), { after: 'map' });
  }
  // how a game or a person stands with your degree: one short line for the other tabs
  credit(...ids) {
    const D = this.D, L = ids.map(i => BY[i]).filter(Boolean), c = L.find(c => !D.has(c.id)); if (!L.length) return '';
    return c ? `<div class="dg-cr">${hrs(c.hours)} of credit${c.kind === 'master' ? ` for honors: ${esc(c.how)}` : ''}</div>` : `<div class="dg-cr ok">${TICK} ${hrs(L.reduce((a, c) => a + c.hours, 0))} of credit</div>`;
  }
  // something still to be said (the semester's moment waits for it)
  get pending() { return !!(this.q.length || this.on); }
  update(dt) {
    const g = this.g;
    if (this.on) { this.end = g.hud.layout.until(this.el, this.end); if (performance.now() > this.end) { this.on = false; this.el.classList.remove('on'); this.gap = 0.5; } return; }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (!this.q.length || g.state !== 'play') return;
    this.wait += dt; const P = g.progress;
    if (this.wait > 0.7 && P && !P.off && !P.showing && P.free(this.wait)) this.slip(this.q.splice(0));
  }
  slip(L) {
    const g = this.g, D = this.D, n = L.reduce((a, c) => a + c.hours, 0), S = D.stand(), el = this.el, first = L[0], many = L.length > 1;
    const base = S.S.h, room = S.next ? S.next.h - base : 1, k1 = Math.min(1, (D.h - base) / room), k0 = Math.max(0, Math.min(1, (D.h - n - base) / room));
    el.innerHTML = `<div class="h"><b>+${n}</b><small>${n === 1 ? 'hour' : 'hours'}</small></div><div><div class="k">${many ? `${L.length} classes passed` : `${esc(first.code)} · passed`}</div><div class="n">${many ? L.slice(0, 2).map(c => esc(c.name)).join(', ') + (L.length > 2 ? ` and ${L.length - 2} more` : '') : esc(first.name)}</div>
      <div class="b"><i><u style="width:${(k0 * 100).toFixed(1)}%"></u></i>${S.next ? `${Math.floor(D.h)} / ${S.next.h} h` : `${Math.floor(D.h)} h`}</div></div>`;
    el.style.setProperty('--d', '4.6s'); void el.offsetWidth; el.classList.add('on'); el.querySelector('u').style.width = (k1 * 100).toFixed(1) + '%';
    this.on = true; this.end = performance.now() + 4600;
    try { const s = g.fun.sfx; s.thunk(); s.pickup(); s.sparkle(); } catch { /* quiet */ }
  }

  // ------------------------------------------------------------------ the Degree tab
  icon(c) { return c.at && c.at.game ? `<canvas class="dg-ic" width="96" height="96" data-ic="${c.at.game}"></canvas>` : `<div class="dg-ic dg-mk">${MARK[c.kind] || MARK.explore}</div>`; }
  how(c) { if (c.how) return c.how; const Q = this.g.fun.quests, d = Q.byId[c.at.quest], q = d && Q.npcs[d.giver]; return q ? `Help ${q.name} at ${q.def.place}` : 'Somebody needs a hand'; }
  tab(root) {
    const g = this.g, D = this.D, P = g.player.pos, x = D.x(), S = D.stand(), h = Math.floor(D.h), L = D.next(), grad = S.n >= GRAD;
    const bar = Array.from({ length: 8 }, (_, i) => { const k = Math.max(0, Math.min(1, (D.h - i * 15) / 15)); return `<i class="${k === 1 ? 'full' : ''}" title="${esc(LADDER[i].name)}"><u style="width:${(k * 100).toFixed(0)}%"></u></i>`; }).join('');
    const left = S.next ? Math.ceil(S.left) : 0, C = g.progress && g.progress.s && g.progress.s.grad, due = C && !C.walked;
    root.innerHTML = `<div class="dg-top"><div class="w"><h2>${esc(S.S.name)}</h2><div class="to">${due ? 'Your degree is done. Commencement is waiting on the Main Quad.' : S.next ? `${hrs(left)} to ${S.n + 1 === GRAD ? 'graduation' : esc(S.next.name)}${!grad && S.n + 1 < GRAD ? `, ${120 - h} to graduation` : ''}. Take any classes you like, in any order.` : 'You have done it all. The squirrels tell stories about you.'}</div></div>
      <div class="dg-hr"><b>${h}</b><em>${grad ? '' : ' / 120'}</em><small>Credit hours</small></div></div><div class="dg-bar" style="margin-top:-6px">${bar}</div>
      ${due ? '<div style="margin-top:14px"><button class="gm-btn gold" data-walk>Walk at Commencement</button></div>' : ''}
      ${L.length ? `<div class="dg-h"><h3>Your adviser suggests</h3><span></span><button data-other>Something else</button></div>
      <div class="dg-next">${L.map(({ c, spot }, i) => { const d = spot && Math.hypot(spot.x - P.x, spot.z - P.z); return `<div class="dg-n"><div class="top">${this.icon(c)}<div><div class="c">${esc(c.code)} · ${hrs(c.hours)}</div><h4>${esc(c.name)}</h4></div></div><p>${esc(this.how(c))}${this.prog(c, x)}${d != null ? ` <span>· ${fmtD(d)}</span>` : ''}</p><div class="go">${spot ? `<button data-track="${i}">Show the way</button>` : ''}<button class="a" data-go="${c.id}">Go now</button></div></div>`; }).join('')}</div>` : ''}
      <div class="dg-h"><h3>The catalogue</h3><span>About half of it graduates you.</span><button data-tr>Transcript</button></div>
      ${KINDS.map(k => this.chapter(k, x)).join('')}${D.s.xfer ? `<div class="gm-note">Your transcript also has ${hrs(D.s.xfer)} of transfer credit, for everything you did before there were classes.</div>` : ''}`;
    root.querySelectorAll('canvas[data-ic]').forEach(cv => { const e = g.fun.games.get(cv.dataset.ic); if (e) drawBadge(cv.getContext('2d'), e.icon, 48, 48, 3.05, e.color); });
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => D.go(b.dataset.go));
    root.querySelectorAll('[data-track]').forEach(b => b.onclick = () => this.track(L[+b.dataset.track]));
    root.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { const id = b.dataset.ch, on = !this.openCh.has(id); if (on) this.openCh.add(id); else this.openCh.delete(id); b.parentElement.classList.toggle('open', on); b.setAttribute('aria-expanded', on); });
    const on = (s, f) => { const b = root.querySelector(s); if (b) b.onclick = f; };
    on('[data-other]', () => { D.other(); this.tab(root); }); on('[data-tr]', () => g.progress.openTranscript()); on('[data-walk]', () => { g.hud.menu.close(); g.progress.goCommence(); });
  }
  prog(c, x) { if (!c.prog) return ''; try { const [a, b] = c.prog(x); return a > 0 && a < b ? ` (${a} of ${b} so far)` : ''; } catch { return ''; } }
  chapter(k, x) {
    const D = this.D, L = CLASSES.filter(c => c.kind === k.id), done = L.filter(c => D.has(c.id)).length; if (!L.length) return '';
    return `<div class="dg-ch ${this.openCh.has(k.id) ? 'open' : ''}"><button data-ch="${k.id}" aria-expanded="${this.openCh.has(k.id)}"><b>${esc(k.name)}</b><span>${esc(k.line)}</span><em>${done} of ${L.length}</em></button><div class="dg-ls">${L.map(c => {
      const ok = D.has(c.id), f = ok ? 0 : frac(c, x), can = !ok && c.kind !== 'start' && D.open(c) && D.spot(c);
      return `<div class="dg-c ${ok ? 'done' : ''} ${!ok && c.need && !D.open(c) ? 'lock' : ''}"><i class="t">${ok ? TICK : ''}</i><div><span class="cd">${esc(c.code)}</span><b>${esc(c.name)}</b><small>${esc(this.how(c))}${this.prog(c, x)}</small>${f > 0 ? `<div class="pg"><i style="width:${(f * 100).toFixed(0)}%"></i></div>` : ''}</div><div class="r">${c.hours} h${can ? `<button data-go="${c.id}">Go</button>` : ''}</div></div>`; }).join('')}</div></div>`;
  }
  // put one of the adviser's three on the compass
  track(o) { const g = this.g, T = g.tracker; if (!o || !o.spot) return; g.hud.menu.close(); this.D.keep(o.c.id); if (T) { T.sel = 'class'; T.t = 0; } g.hud.toast(o.c.code, `${this.how(o.c)}. The compass shows the way${isTouch ? '' : ' (T for another)'}.`, 3200); }
}
