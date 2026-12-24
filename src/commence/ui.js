// Commencement on screen: what is said, the one thing to do, Skip, the little bubbles over people's heads, the picture at the
// end. One layer of its own over the hidden HUD; words come through say()/touchWords so that a phone never reads a key's name.
import { byHand } from '../input.js';

const CSS = `
#cmc { position: fixed; inset: 0; z-index: 38; pointer-events: none; font-family: var(--ui); color: #f7efdf; opacity: 0; transition: opacity .3s; }
#cmc.on { opacity: 1; }
body.cmc-on #tbtns button:not([data-role="jump"]), body.cmc-on #ttravel, body.cmc-on #tweb, body.cmc-on #soc-tb, body.cmc-on #soc, body.cmc-on #travel { visibility: hidden !important; pointer-events: none !important; }
body.cmc-on #chatter { display: none !important; }
#cmc .bar { position: absolute; left: 0; right: 0; height: 9vh; background: #070c18; transition: transform .7s cubic-bezier(.3,.8,.3,1); }
#cmc .bar.t { top: 0; transform: translateY(-101%); } #cmc .bar.b { bottom: 0; transform: translateY(101%); }
#cmc.film .bar { transform: none; }
#cmc .dark { position: absolute; inset: 0; background: #070c18; opacity: 0; transition: opacity .32s; } #cmc .dark.on { opacity: 1; }
#cmc .flash { position: absolute; inset: 0; background: #fff; opacity: 0; }
#cmc .say { position: absolute; left: 50%; bottom: calc(11vh + var(--sab, 0px)); transform: translate(-50%, 12px); width: min(760px, calc(100vw - 36px)); box-sizing: border-box; padding: 14px 24px 17px; text-align: center; border-radius: 18px; opacity: 0; transition: opacity .25s, transform .3s;
  background: rgba(10,18,36,.86); border: 1px solid rgba(217,164,65,.55); box-shadow: 0 12px 34px rgba(0,0,0,.4); }
#cmc .say.on { opacity: 1; transform: translate(-50%, 0); }
#cmc .say small { display: block; font-weight: 800; font-size: calc(12px * var(--s)); letter-spacing: .14em; text-transform: uppercase; color: #ffd28a; margin-bottom: 5px; }
#cmc .say p { margin: 0; font: 500 calc(21px * var(--s))/1.36 var(--font); text-wrap: balance; } #cmc .say p i { font-style: normal; opacity: 0; } 
#cmc .big { position: absolute; left: 0; right: 0; top: 27%; text-align: center; opacity: 0; transform: scale(.94); transition: opacity .35s, transform .7s cubic-bezier(.2,1.2,.4,1); text-shadow: 0 3px 26px rgba(0,0,0,.75), 0 1px 3px rgba(0,0,0,.6); padding: 0 18px; }
#cmc .big.on { opacity: 1; transform: none; } #cmc .big.low { top: 68%; }
#cmc .big small { display: block; font-weight: 800; font-size: calc(15px * var(--s)); letter-spacing: .3em; text-transform: uppercase; color: #ffd28a; }
#cmc .big b { display: block; font: 600 clamp(38px, 8vw, 92px)/1.08 var(--font); margin: 4px 0; overflow-wrap: anywhere; } #cmc .big span { font-size: calc(17px * var(--s)); }
#cmc .skip { position: absolute; top: calc(14px + var(--sat, 0px)); right: calc(16px + var(--sar, 0px)); padding: 0 18px; height: 44px; border-radius: 999px; font: 700 calc(15px * var(--s)) var(--ui); color: #f7efdf; background: rgba(10,18,36,.72); border: 1px solid rgba(247,239,223,.4); opacity: 0; pointer-events: none; transition: opacity .3s; cursor: pointer; }
#cmc .skip.on { opacity: 1; pointer-events: auto; } #cmc .skip:hover { background: rgba(30,46,82,.9); }
#cmc .do { position: absolute; left: 50%; bottom: calc(13vh + var(--sab, 0px)); transform: translateX(-50%) scale(.9); min-height: 60px; padding: 8px 30px; border-radius: 999px; border: 0; font: 800 calc(20px * var(--s)) var(--ui); color: #0d1a30; background: linear-gradient(#ffd98c, #f0b24a); box-shadow: 0 0 0 5px rgba(255,210,138,.25), 0 14px 34px rgba(0,0,0,.45); opacity: 0; pointer-events: none; transition: opacity .2s, transform .25s cubic-bezier(.2,1.4,.4,1); touch-action: none; cursor: pointer; white-space: nowrap; -webkit-user-select: none; user-select: none; }
#cmc .do.on { opacity: 1; pointer-events: auto; transform: translateX(-50%); } #cmc .do.held { transform: translateX(-50%) scale(.95); }
#cmc .do kbd { font: 800 calc(14px * var(--s)) var(--ui); background: rgba(13,26,48,.16); border: 0; box-shadow: none; color: inherit; border-radius: 7px; padding: 3px 9px; margin-left: 10px; }
#cmc .do u { position: absolute; left: 24px; right: 24px; bottom: 7px; height: 5px; border-radius: 3px; background: rgba(13,26,48,.2); overflow: hidden; display: none; text-decoration: none; } #cmc .do.meter u { display: block; } #cmc .do.meter { padding-bottom: 16px; } #cmc .do u::after { content: ''; position: absolute; inset: 0; background: #c8430a; transform-origin: 0 50%; transform: scaleX(var(--k, 0)); }
#cmc .hint { position: absolute; left: 50%; bottom: calc(9vh + var(--sab, 0px)); transform: translateX(-50%); padding: 9px 18px; border-radius: 999px; background: rgba(10,18,36,.74); font: 600 calc(16px * var(--s)) var(--ui); opacity: 0; transition: opacity .3s; white-space: nowrap; } #cmc .hint.on { opacity: 1; }
#cmc .bub { position: absolute; left: 0; top: 0; width: max-content; max-width: min(250px, 58vw); box-sizing: border-box; padding: 8px 13px 9px; border-radius: 14px; background: #fffaf0; color: #1a2438; font: 600 calc(15.5px * var(--s))/1.28 var(--ui); box-shadow: 0 8px 20px rgba(0,0,0,.32); opacity: 0; transition: opacity .18s; will-change: transform; }
#cmc .bub.on { opacity: 1; } #cmc .bub small { display: block; font-weight: 800; font-size: calc(11.5px * var(--s)); letter-spacing: .06em; color: #c14a08; text-transform: uppercase; }
#cmc .bub::after { content: ''; position: absolute; left: var(--tip, 50%); bottom: -7px; margin-left: -8px; border: 8px solid transparent; border-top-color: #fffaf0; border-bottom: 0; }
#cmc .pic { position: absolute; inset: 0; display: none; place-items: center; pointer-events: auto; background: rgba(7,12,24,.5); } #cmc .pic.on { display: grid; }
#cmc .pic .c { width: min(560px, calc(100vw - 40px), calc((100vh - 190px) * 1.2)); background: #fbf7ee; color: #1a2438; padding: 14px 14px 16px; border-radius: 6px; box-shadow: 0 26px 70px rgba(0,0,0,.55); transform: rotate(-1.4deg); animation: cmcPic .65s cubic-bezier(.2,1.3,.4,1); }
#cmc .pic img { width: 100%; display: block; aspect-ratio: 4 / 3; object-fit: cover; background: #223; } #cmc .pic h3 { margin: 12px 4px 2px; font: 600 calc(25px * var(--s))/1.15 var(--font); overflow-wrap: anywhere; } #cmc .pic p { margin: 0 4px; font-size: calc(15px * var(--s)); color: #4b5568; }
#cmc .pic .r { display: flex; gap: 10px; margin-top: 14px; } #cmc .pic button { flex: 1; min-height: 48px; border-radius: 12px; font: 700 calc(16px * var(--s)) var(--ui); border: 1px solid #13294b; background: transparent; color: #13294b; cursor: pointer; } #cmc .pic button.g { background: #13294b; color: #fff; }
@keyframes cmcPic { from { transform: translateY(40px) rotate(4deg) scale(.86); opacity: 0; } }
@media (max-width: 700px) { #cmc .say { padding: 12px 16px 14px; bottom: calc(10.5vh + var(--sab, 0px)); } #cmc .say p { font-size: calc(18.5px * var(--s)); } #cmc .do { bottom: calc(17vh + var(--sab, 0px)); } #cmc .big { top: 22%; } }
@media (max-height: 500px) { #cmc .bar { height: 6vh; } #cmc .say { bottom: calc(7.5vh + var(--sab, 0px)); padding: 8px 18px 10px; } #cmc .say p { font-size: calc(17px * var(--s)); } #cmc .pic .c { display: flex; gap: 14px; width: min(720px, calc(100vw - 60px)); } #cmc .pic img { width: 52%; } #cmc .pic .c > div { flex: 1; } }
@media (prefers-reduced-motion: reduce) { #cmc * { animation-duration: .01s !important; } }`;

const esc = (s) => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
export class Screen {
  constructor() {
    this.st = document.createElement('style'); this.st.textContent = CSS; document.head.appendChild(this.st);
    const el = this.el = document.createElement('div'); el.id = 'cmc'; el.innerHTML = `<div class="bar t"></div><div class="bar b"></div><div class="big"><small></small><b></b><span></span></div>${'<div class="bub"><small></small><span></span></div>'.repeat(4)}
      <div class="say" aria-live="polite"><small></small><p></p></div><div class="hint"></div><button class="do"><span></span><kbd></kbd><u></u></button><div class="dark"></div><div class="flash"></div><div class="pic"></div><button class="skip">Skip</button>`; document.body.appendChild(el);
    const q = (s) => el.querySelector(s); this.sayE = q('.say'); this.bigE = q('.big'); this.skipE = q('.skip'); this.doE = q('.do'); this.hintE = q('.hint'); this.darkE = q('.dark'); this.flashE = q('.flash'); this.picE = q('.pic');
    this.bubs = [...el.querySelectorAll('.bub')].map(e => ({ e, who: null, t: 0 })); this.held = false; this.pressed = false;
    this.skipE.onclick = (e) => { e.stopPropagation(); if (this.onSkip) this.onSkip(); };
    this.doE.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.held = this.pressed = true; try { this.doE.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
    const up = () => { this.held = false; }; this.doE.addEventListener('pointerup', up); this.doE.addEventListener('pointercancel', up); this.doE.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  show(on) { this.el.classList.toggle('on', on); document.body.classList.toggle('cmc-on', on); if (!on) { this.say(); this.big(); this.act(); this.hint(); this.film(false); this.skip(false); this.picture(null); for (const b of this.bubs) this.hush(b); } }
  film(on) { this.el.classList.toggle('film', on); }
  skip(on) { if (this._sk !== on) { this._sk = on; this.skipE.classList.toggle('on', on); } }
  dark(on) { this.darkE.classList.toggle('on', on); }
  flash() { const f = this.flashE; f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .7s'; f.style.opacity = 0; }); }
  // a line, written out as it is spoken (all of it takes its room from the start, so nothing jumps): type(k) shows the first k letters
  say(who, line) { const E = this.sayE; this.line = line || ''; E.classList.toggle('on', !!line); if (!line) return; E.firstChild.textContent = who; this.p = E.lastChild; this.k = -1; this.type(0); }
  type(k) { k = Math.min(this.line.length, Math.floor(k)); if (k === this.k || !this.p) return false; const more = k > this.k; this.k = k; this.p.innerHTML = esc(this.line.slice(0, k)) + (k < this.line.length ? `<i>${esc(this.line.slice(k))}</i>` : ''); return more && /\w/.test(this.line[k - 1] || ''); }
  big(k, t, s, low) { const E = this.bigE; E.classList.toggle('on', !!t); E.classList.toggle('low', !!low); if (t) { E.children[0].textContent = k || ''; E.children[1].textContent = t; E.children[2].textContent = s || ''; } }
  // the one thing to do: its words, its key (not on a phone), and whether it fills up while held
  act(label, key, meter = false) { const E = this.doE; E.classList.toggle('on', !!label); this.pressed = false; if (!label) { this.held = false; return; } E.children[0].textContent = label; E.children[1].textContent = key || ''; E.children[1].style.display = key && !byHand() ? '' : 'none'; E.classList.toggle('meter', meter); this.power(0); }
  power(k) { this.doE.style.setProperty('--k', k.toFixed(3)); this.doE.classList.toggle('held', this.held); }
  take() { const p = this.pressed; this.pressed = false; return p; }
  hint(t) { if (this._h === t) return; this._h = t; this.hintE.classList.toggle('on', !!t); if (t) this.hintE.textContent = t; }
  // somebody calls out: who { name, at(v) puts their head's place in v }
  bubble(who, line, secs) { let b = this.bubs.find(b => !b.who) || this.bubs.reduce((a, c) => (c.t < a.t ? c : a)); b.who = who; b.t = secs; b.e.firstElementChild.textContent = who.name || ''; b.e.firstElementChild.style.display = who.name ? '' : 'none'; b.e.lastElementChild.textContent = line; b.e.classList.add('on'); b.w = 0; }
  hush(b) { b.who = null; b.t = 0; b.e.classList.remove('on'); }
  // over their heads, inside the screen, never two on top of each other (nearest first)
  bubbles(dt, cam, v) {
    const W = innerWidth, H = innerHeight, put = [];
    for (const b of this.bubs) { if (!b.who) continue; b.t -= dt; if (b.t <= 0) { this.hush(b); continue; } b.who.at(v); v.project(cam); b.off = v.z > 1; b.x = (v.x + 1) / 2 * W; b.y = (1 - v.y) / 2 * H; if (!b.w) { b.w = b.e.offsetWidth; b.h = b.e.offsetHeight; } b.d = v.z; }
    for (const b of this.bubs.filter(b => b.who).sort((a, c) => a.d - c.d)) {
      let x = Math.max(8, Math.min(W - b.w - 8, b.x - b.w / 2)), y = Math.max(66, Math.min(H * 0.72 - b.h, b.y - b.h - 12)); for (let i = 0; i < 3; i++) for (const o of put) if (x < o.x + o.w + 6 && x + b.w + 6 > o.x && y < o.y + o.h + 6 && y + b.h + 6 > o.y) y = Math.max(66, o.y - b.h - 8);
      put.push({ x, y, w: b.w, h: b.h }); b.e.style.opacity = b.off || b.x < -120 || b.x > W + 120 ? 0 : ''; b.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; b.e.style.setProperty('--tip', Math.max(16, Math.min(b.w - 16, b.x - x)).toFixed(0) + 'px');
    }
  }
  picture(o) {
    const E = this.picE; E.classList.toggle('on', !!o); if (!o) { E.innerHTML = ''; return; }
    E.innerHTML = `<div class="c"><img alt="You on the stage, caps in the air"><div><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p><div class="r"><button data-a="save">${esc(o.save)}</button><button class="g" data-a="go">Continue</button></div></div></div>`; E.querySelector('img').src = o.url;
    E.querySelector('[data-a="save"]').onclick = () => o.onSave(E.querySelector('[data-a="save"]')); E.querySelector('[data-a="go"]').onclick = () => o.onGo();
  }
  free() { this.el.remove(); this.st.remove(); document.body.classList.remove('cmc-on'); }
}
