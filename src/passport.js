// The campus passport: everything you have done, in one place (the Passport tab, J), and the daily challenge
// (daily.js) at the top of it. Each part of campus life is one entry in a registry of sections (SECTIONS below, or
// game.passport.add({...}) from another module): its count, its page of stamps and what Track does.
//
// It reads progress where it already lives (the fun layer's save, the journal, Block I tokens, the doors you have
// opened) and saves only what nothing else does, in localStorage 'uiuc.passport.book': the places you have
// discovered (hud.seen lasts one session) and the day each stamp was first earned. ('uiuc.passport' itself is the
// list of doors you have walked through, kept by src/interiors.)
import { bus } from './bus.js';
import { Daily, dayParts, streakBonus, addDays } from './daily.js';
import { RANKS } from './fun/index.js';
import { COURSES, MODES, modeOf } from './fun/races.js';
import { SONGS } from './fun/chimehero.js';
import { HOLES, PAR } from './fun/discgolf.js';
import { SECRETS } from './fun/secrets.js';
import { ACORN, fmtTime, esc } from './fun/ui.js';
import { shortName } from './spawns.js';
import { isTouch } from './config.js';

const BOOK = 'uiuc.passport.book';
const DOORS = 'uiuc.passport';

// ------------------------------------------------------------------ look
const I = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  today: I('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 12.4l1.2 2.3 2.5.4-1.8 1.7.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.8-1.7 2.5-.4z" fill="currentColor" stroke="none"/>'),
  pin: I('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  book: I('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>'),
  blocki: I('<path d="M6.5 4h11v3.6h-3.4v8.8h3.4V20h-11v-3.6h3.4V7.6H6.5z"/>'),
  race: I('<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>'),
  quest: I('<path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z"/><path d="M12 7.6v4.2M12 14.3v.2"/>'),
  secret: I('<path d="M12 2.8l2.1 7.1 7.1 2.1-7.1 2.1-2.1 7.1-2.1-7.1L2.8 12l7.1-2.1z"/>'),
  paw: I('<ellipse cx="12" cy="16" rx="4.4" ry="3.7"/><circle cx="6.3" cy="10.6" r="1.8"/><circle cx="9.6" cy="6.8" r="1.8"/><circle cx="14.4" cy="6.8" r="1.8"/><circle cx="17.7" cy="10.6" r="1.8"/>'),
  bell: I('<path d="M6 16.5c1-1.2 1.5-3 1.5-6a4.5 4.5 0 0 1 9 0c0 3 .5 4.8 1.5 6z"/><path d="M4.5 16.5h15M10 19.5a2 2 0 0 0 4 0M12 3.5V6"/>'),
  disc: I('<path d="M6 6h12M12 6v14M8.5 20h7"/><path d="M6.5 10.5c1.5 2 3.4 3 5.5 3s4-1 5.5-3"/><path d="M8.2 6.5l1.9 6.4M15.8 6.5l-1.9 6.4"/>'),
  door: I('<path d="M3 9.5L12 4l9 5.5M4.5 9.5h15M4 20h16"/><path d="M6.5 11.5v6.5M10 11.5v6.5M14 11.5v6.5M17.5 11.5v6.5"/>'),
  cap: I('<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4.2c1.6 1.4 3.4 2 5.5 2s3.9-.6 5.5-2v-4.2M21.5 9.5v5"/>'),
  flame: I('<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5 3.4-8.4 2.2 1.4 2.9 3.4 2.6 5.2 1-.6 1.6-1.6 1.8-3 2.3 1.8 4.2 3.9 4.2 6.4 0 3-2.4 5.4-6 5.4z"/>'),
  check: I('<path d="M5 12.5l4.2 4.2L19 7"/>'),
};
// the passport's seal, in gold foil: an original rosette round an acorn
const SEAL = (() => {
  const pet = Array.from({ length: 24 }, (_, i) => `<ellipse cx="60" cy="33.5" rx="2.1" ry="5.2" transform="rotate(${i * 15} 60 60)"/>`).join('');
  return `<svg class="pp-seal" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ppFoil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2a6"/><stop offset=".45" stop-color="#c9a35c"/><stop offset=".75" stop-color="#e8c983"/><stop offset="1" stop-color="#8d6a2f"/></linearGradient>
    <path id="ppArc" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs>
    <g fill="none" stroke="url(#ppFoil)"><circle cx="60" cy="60" r="57" stroke-width="2.4"/><circle cx="60" cy="60" r="52.5" stroke-width=".9"/><circle cx="60" cy="60" r="38" stroke-width="1.3"/></g>
    <g fill="url(#ppFoil)" opacity=".55">${pet}</g>
    <text fill="url(#ppFoil)" font-size="8.6" font-weight="800" letter-spacing="1.4" font-family="-apple-system, 'Segoe UI', Roboto, Arial, sans-serif"><textPath href="#ppArc" textLength="276" lengthAdjust="spacing">CAMPUS PASSPORT · URBANA-CHAMPAIGN ·</textPath></text>
    <g transform="translate(46 44) scale(1.18)" fill="url(#ppFoil)"><path d="M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4z"/><path d="M3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z" opacity=".85"/><path d="M12 4.4c0-1.5.6-2.6 1.8-3.1" stroke="url(#ppFoil)" stroke-width="1.7" fill="none" stroke-linecap="round"/></g></svg>`;
})();
// ink speckle for the stamps (a stamp never prints perfectly)
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.95'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>").replace(/%2523/g, '%23')}")`;
const MEDAL_INK = { gold: '#9c7410', silver: '#566473', bronze: '#93501f' };

const CSS = `
.pp { display: flex; flex-direction: column; gap: 16px; --paperInk: #13294b; }
.pp-cover { position: relative; display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: "seal id ring" "seal meta ring"; column-gap: 22px; align-items: center; padding: 20px 24px; border-radius: 16px; overflow: hidden;
  background: radial-gradient(ellipse at 18% -10%, rgba(44,78,132,.95), rgba(13,26,48,.97) 68%); border: 1px solid rgba(201,163,92,.55);
  box-shadow: inset 0 0 0 6px rgba(10,20,38,.85), inset 0 0 0 7px rgba(201,163,92,.32), 0 14px 40px rgba(0,0,0,.35); }
.pp-cover::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(115deg, rgba(255,255,255,.02) 0 2px, transparent 2px 5px); }
.pp-seal { grid-area: seal; width: calc(108px * var(--s)); height: auto; filter: drop-shadow(0 2px 8px rgba(0,0,0,.55)); }
.pp-id { grid-area: id; min-width: 0; align-self: end; }
.pp-kick { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .28em; text-transform: uppercase; color: var(--gold); }
.pp-name { font-family: var(--font); font-size: calc(34px * var(--s)); line-height: 1.1; margin: 4px 0 8px; overflow-wrap: anywhere; }
.pp-meta { grid-area: meta; display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: calc(14.5px * var(--s)); align-self: start; }
.pp-meta span { display: flex; flex-direction: column; }
.pp-meta small { font-size: calc(10.5px * var(--s)); font-weight: 700; letter-spacing: .18em; text-transform: uppercase; opacity: .62; }
.pp-meta b { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pp-meta .live { color: #ffb27a; }
.pp-ring { grid-area: ring; position: relative; width: calc(116px * var(--s)); }
.pp-ring svg { width: 100%; display: block; transform: rotate(-90deg); }
.pp-ring div { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.pp-ring b { font-size: calc(27px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
.pp-ring small { font-size: calc(10px * var(--s)); font-weight: 700; letter-spacing: .14em; text-transform: uppercase; opacity: .72; margin-top: 4px; line-height: 1.2; max-width: 74%; }

.pp-visa { position: relative; display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: "date head btn" "date body btn"; column-gap: 18px; align-items: center; padding: 18px 22px; border-radius: 14px; color: var(--paperInk); overflow: hidden;
  background: repeating-linear-gradient(-35deg, rgba(255,95,5,.055) 0 1px, transparent 1px 7px), linear-gradient(135deg, #fff8ea, #ffe4bf);
  border: 1px solid rgba(255,138,61,.55); box-shadow: 0 10px 30px rgba(0,0,0,.32); }
.pp-visa::after { content: 'DAILY'; position: absolute; right: -6px; bottom: -18px; font-family: var(--font); font-size: 96px; letter-spacing: .08em; color: rgba(194,87,26,.07); pointer-events: none; }
.pp-vdate { grid-area: date; width: calc(76px * var(--s)); text-align: center; background: #13294b; color: #f4ead8; border-radius: 10px; padding: 8px 0 10px; box-shadow: inset 0 0 0 2px rgba(201,163,92,.65); }
.pp-vdate span { display: block; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .2em; text-transform: uppercase; color: var(--gold); }
.pp-vdate b { display: block; font-family: var(--font); font-size: calc(36px * var(--s)); line-height: 1.05; font-weight: 400; }
.pp-vhead { grid-area: head; align-self: end; } .pp-vbody { grid-area: body; align-self: start; }
.pp-vk { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .22em; text-transform: uppercase; color: #b44c12; }
.pp-vt { font-family: var(--font); font-size: calc(28px * var(--s)); line-height: 1.12; margin: 3px 0 5px; }
.pp-vx { font-size: calc(15px * var(--s)); line-height: 1.42; opacity: .88; max-width: 60em; }
.pp-vh { margin-top: 9px; font-size: calc(14px * var(--s)); color: #8a3b0d; font-weight: 650; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pp-vrow { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; margin-top: 11px; font-size: calc(13.5px * var(--s)); font-weight: 700; }
.pp-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; background: rgba(19,41,75,.08); white-space: nowrap; }
.pp-pill .acorn { width: 1.25em; height: 1.25em; }
.pp-pill svg { width: 1.15em; height: 1.15em; fill: none; stroke: #c2571a; stroke-width: 2; stroke-linejoin: round; }
.pp-steps { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.pp-steps span { padding: 3px 10px; border-radius: 999px; border: 1.5px dashed rgba(19,41,75,.35); font-weight: 700; }
.pp-steps span.on { border: 1.5px solid #2e7d4f; color: #2e7d4f; background: rgba(46,125,79,.08); }
.pp-week { display: inline-flex; gap: 4px; align-items: center; }
.pp-week i { width: calc(18px * var(--s)); height: calc(18px * var(--s)); border-radius: 50%; border: 1.5px solid rgba(19,41,75,.3); display: grid; place-items: center; font-style: normal; font-size: calc(9px * var(--s)); font-weight: 800; color: rgba(19,41,75,.55); }
.pp-week i.on { background: #c2571a; border-color: #c2571a; color: #fff7e8; }
.pp-week i.now { box-shadow: 0 0 0 2px rgba(194,87,26,.35); }
.pp-vbtn { grid-area: btn; display: flex; flex-direction: column; gap: 8px; z-index: 1; }
.pp-btn { font-family: var(--ui); font-weight: 800; font-size: calc(13px * var(--s)); letter-spacing: .1em; text-transform: uppercase; padding: 9px 16px; min-height: 40px; border-radius: 999px; white-space: nowrap;
  border: 1.5px solid rgba(19,41,75,.35); color: #13294b; background: rgba(255,255,255,.4); transition: background .15s, border-color .15s; }
.pp-btn:hover { border-color: #13294b; background: rgba(255,255,255,.7); }
.pp-btn.gold { background: #13294b; color: #f4ead8; border-color: #13294b; box-shadow: inset 0 0 0 1.5px rgba(201,163,92,.6); }
.pp-btn.gold:hover { background: #1c3765; }
.pp-btn.sm { padding: 6px 12px; min-height: 34px; font-size: calc(11.5px * var(--s)); }
.pp-btn kbd { font-family: var(--ui); font-weight: 700; font-size: .85em; border: 1px solid currentColor; border-radius: 5px; padding: 0 5px; margin-left: 6px; opacity: .8; }
.pp-done { position: absolute; right: 26px; top: 50%; transform: translateY(-50%) rotate(-11deg); color: #b3261e; border: 3px solid currentColor; border-radius: 10px; padding: 8px 16px 6px; text-align: center;
  mix-blend-mode: multiply; -webkit-mask-image: ${GRAIN}; mask-image: ${GRAIN}; -webkit-mask-size: 160px; mask-size: 160px; pointer-events: none; }
.pp-done::before { content: ''; position: absolute; inset: 3px; border: 1.2px solid currentColor; border-radius: 7px; }
.pp-done b { display: block; font-size: calc(22px * var(--s)); font-weight: 900; letter-spacing: .14em; }
.pp-done small { display: block; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .12em; margin-top: 2px; }
.pp-visa.done .pp-vhead, .pp-visa.done .pp-vbody { padding-right: calc(190px * var(--s)); }

.pp-idx { display: flex; gap: 8px; flex-wrap: wrap; }
.pp-idx button { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 7px; border-radius: 999px; border: 1px solid rgba(244,234,216,.18); background: rgba(244,234,216,.05); color: #f4ead8;
  font-size: calc(13px * var(--s)); font-weight: 700; white-space: nowrap; transition: border-color .15s, background .15s; }
.pp-idx button:hover { border-color: rgba(201,163,92,.85); background: rgba(201,163,92,.1); }
.pp-idx button i { width: calc(22px * var(--s)); height: calc(22px * var(--s)); border-radius: 50%; display: grid; place-items: center; background: var(--pi); color: #f7efdd; box-shadow: 0 0 0 1px rgba(244,234,216,.35); }
.pp-idx button i svg { width: 64%; height: 64%; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
.pp-idx em { font-style: normal; opacity: .62; font-variant-numeric: tabular-nums; }
.pp-idx button.full { border-color: rgba(201,163,92,.75); } .pp-idx button.full em { color: var(--gold); opacity: 1; }

.pp-pages { display: flex; gap: 16px; align-items: flex-start; }
.pp-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.pp-page { position: relative; color: var(--paperInk); border-radius: 5px 14px 14px 5px; padding: 16px 18px 16px 22px; overflow: hidden; scroll-margin-top: 12px;
  background: radial-gradient(circle at 100% 0%, rgba(201,163,92,.2), transparent 42%), repeating-radial-gradient(circle at 0 100%, rgba(31,78,156,.045) 0 1px, transparent 1px 8px),
    repeating-radial-gradient(circle at 100% 100%, rgba(201,163,92,.075) 0 1px, transparent 1px 10px), linear-gradient(180deg, #f8f0de, #efe3c6);
  box-shadow: 0 10px 28px rgba(0,0,0,.35), inset 9px 0 12px -9px rgba(90,60,15,.45); }
.pp-page::before { content: ''; position: absolute; left: 7px; top: 0; bottom: 0; width: 1px; background: repeating-linear-gradient(180deg, rgba(90,60,15,.3) 0 6px, transparent 6px 11px); }
.pp-page header { display: flex; align-items: center; gap: 10px; }
.pp-ic { flex: none; width: calc(36px * var(--s)); height: calc(36px * var(--s)); border-radius: 50%; display: grid; place-items: center; color: var(--pi); border: 2px solid var(--pi); }
.pp-ic svg, .pp-btn svg { width: 60%; height: 60%; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.pp-page h3 { flex: 1; min-width: 0; margin: 0; font-family: var(--font); font-weight: 400; font-size: calc(21px * var(--s)); line-height: 1.15; }
.pp-n { font-weight: 800; font-size: calc(18px * var(--s)); font-variant-numeric: tabular-nums; white-space: nowrap; }
.pp-n small { font-size: .68em; opacity: .55; font-weight: 700; }
.pp-bar { height: 4px; border-radius: 4px; background: rgba(19,41,75,.12); margin: 11px 0 15px; overflow: hidden; }
.pp-bar i { display: block; height: 100%; background: var(--pi); border-radius: 4px; }
.pp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(96px * var(--s)), 1fr)); gap: 14px 10px; justify-items: center; }
.pp-st, .pp-slot { position: relative; width: 100%; max-width: calc(124px * var(--s)); aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; text-align: center; padding: 11%; box-sizing: border-box; }
.pp-st { color: var(--pi); border: 2.5px solid currentColor; transform: rotate(var(--r)); mix-blend-mode: multiply; opacity: .92;
  -webkit-mask-image: ${GRAIN}; mask-image: ${GRAIN}; -webkit-mask-size: 160px; mask-size: 160px; }
.pp-st::before { content: ''; position: absolute; inset: 4px; border: 1.2px solid currentColor; border-radius: inherit; }
.pp-st.sq, .pp-slot.sq { border-radius: 12px; aspect-ratio: 1.08; padding: 9%; } .pp-st.sq::before { border-radius: 8px; }
.pp-st.ov, .pp-slot.ov { border-radius: 50% / 44%; aspect-ratio: 1.22; padding: 9% 12%; }
.pp-st b, .pp-slot b { display: block; font-size: calc(11.5px * var(--s)); font-weight: 900; text-transform: uppercase; letter-spacing: .02em; line-height: 1.1; overflow-wrap: break-word; hyphens: auto; -webkit-hyphens: auto; }
.pp-st.long b, .pp-slot.long b { font-size: calc(10px * var(--s)); } .pp-st.xl b { font-size: calc(9px * var(--s)); letter-spacing: 0; }
.pp-st:not(.sq):not(.ov) { padding: 15%; }   /* (a round stamp's corners are not there: keep the words inside the ring) */
.pp-st i { display: block; font-style: normal; font-size: calc(10.5px * var(--s)); font-weight: 700; margin-top: 3px; line-height: 1.15; }
.pp-st small { display: block; font-size: calc(9.5px * var(--s)); font-weight: 800; letter-spacing: .04em; margin-top: 3px; padding-top: 3px; border-top: 1px solid currentColor; white-space: nowrap; }
.pp-st .big { display: block; font-family: var(--font); font-size: calc(23px * var(--s)); line-height: 1; font-weight: 700; text-transform: none; margin-bottom: 1px; }
.pp-slot { border: 2px dashed rgba(19,41,75,.26); color: rgba(19,41,75,.6); }
.pp-slot b { font-weight: 700; letter-spacing: .01em; text-transform: none; font-size: calc(12px * var(--s)); }
.pp-slot.long b, .pp-slot.xl b { font-size: calc(11px * var(--s)); }
.pp-slot i { display: block; font-style: normal; font-size: calc(10.5px * var(--s)); margin-top: 3px; opacity: .85; line-height: 1.15; }
.pp-notes { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(200px * var(--s)), 1fr)); gap: 10px; }
.pp-note { border-radius: 10px; padding: 10px 12px; border: 1.5px dashed rgba(19,41,75,.26); font-size: calc(13.5px * var(--s)); line-height: 1.4; color: rgba(19,41,75,.82); }
.pp-note b { display: block; font-size: calc(14.5px * var(--s)); color: var(--paperInk); margin-bottom: 2px; }
.pp-note.on { border: 2px solid var(--pi); color: var(--paperInk); background: rgba(255,255,255,.3); }
.pp-note.on b { color: var(--pi); text-transform: uppercase; letter-spacing: .04em; }
.pp-note small { display: block; margin-top: 4px; font-weight: 800; letter-spacing: .08em; color: var(--pi); font-size: calc(10.5px * var(--s)); }
.pp-list { list-style: none; margin: 0; padding: 0; }
.pp-list li { display: flex; gap: 12px; align-items: center; padding: 9px 2px; border-bottom: 1px dashed rgba(19,41,75,.18); font-size: calc(15px * var(--s)); line-height: 1.35; }
.pp-list li > i { flex: none; width: calc(26px * var(--s)); height: calc(26px * var(--s)); border-radius: 50%; border: 2px dashed rgba(19,41,75,.3); display: grid; place-items: center; color: var(--pi); }
.pp-list li.done > i { border: 2px solid var(--pi); transform: rotate(-10deg); }
.pp-list li > i svg { width: 68%; height: 68%; fill: none; stroke: currentColor; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
.pp-list li span { opacity: .82; } .pp-list li.done span { opacity: 1; }
.pp-foot { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 15px; align-items: center; }
.pp-more { font-family: var(--ui); font-weight: 800; font-size: calc(12.5px * var(--s)); letter-spacing: .08em; text-transform: uppercase; color: var(--pi); padding: 8px 4px; min-height: 36px; margin-right: auto; }
.pp-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.pp-chip { font-size: calc(12.5px * var(--s)); font-weight: 600; padding: 3px 10px; border-radius: 999px; border: 1px solid rgba(19,41,75,.25); color: rgba(19,41,75,.78); }
.pp-chip.on { border: 1.5px solid var(--pi); color: var(--pi); font-weight: 800; background: rgba(255,255,255,.35); }
.pp-p { font-size: calc(13.5px * var(--s)); line-height: 1.45; margin-top: 12px; color: rgba(19,41,75,.85); }
.pp-stats { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.pp-stat { border: 1px solid rgba(19,41,75,.2); border-radius: 10px; padding: 6px 12px; min-width: calc(80px * var(--s)); background: rgba(255,255,255,.25); }
.pp-stat b { display: block; font-size: calc(19px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
.pp-stat span { font-size: calc(10.5px * var(--s)); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; opacity: .7; }
.pp-stat .acorn { width: 1em; height: 1em; vertical-align: -2px; }
.pp-ranks { display: flex; align-items: center; margin: 6px 0 4px; }
.pp-ranks i { flex: 1; height: 3px; background: rgba(19,41,75,.18); } .pp-ranks i.on { background: var(--pi); }
.pp-ranks b { flex: none; width: calc(16px * var(--s)); height: calc(16px * var(--s)); border-radius: 50%; border: 2px solid rgba(19,41,75,.3); background: #f8f0de; }
.pp-ranks b.on { background: var(--pi); border-color: var(--pi); } .pp-ranks b.cur { box-shadow: 0 0 0 4px rgba(154,116,32,.25); }
.pp-rk { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-top: 10px; }
.pp-rk b { font-family: var(--font); font-weight: 400; font-size: calc(26px * var(--s)); }
.pp-rk span { font-size: calc(13.5px * var(--s)); opacity: .8; text-align: right; }
.pp-goal { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 14px; padding: 10px 12px; border-radius: 10px; background: rgba(19,41,75,.06); font-size: calc(14px * var(--s)); }
.pp-goal span { flex: 1; min-width: 12em; } .pp-goal small { display: block; font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .6; }
@media (max-width: 760px) {
  .pp { gap: 12px; }
  .pp-cover { grid-template-areas: "seal id ring" "meta meta meta"; column-gap: 12px; row-gap: 12px; padding: 14px 14px 16px; }
  .pp-seal { width: calc(62px * var(--s)); }
  .pp-name { font-size: calc(24px * var(--s)); margin-bottom: 0; }
  .pp-kick { font-size: calc(10px * var(--s)); letter-spacing: .2em; }
  .pp-ring { width: calc(78px * var(--s)); } .pp-ring b { font-size: calc(19px * var(--s)); } .pp-ring small { font-size: calc(8.5px * var(--s)); letter-spacing: .08em; }
  .pp-meta { gap: 6px 16px; font-size: calc(13.5px * var(--s)); }
  .pp-visa { grid-template-columns: auto 1fr; grid-template-areas: "date head" "body body" "btn btn"; gap: 12px 14px; padding: 14px; }
  .pp-vhead { align-self: center; } .pp-vk .wide { display: none; }
  .pp-vdate { width: calc(58px * var(--s)); padding: 6px 0 8px; } .pp-vdate b { font-size: calc(28px * var(--s)); }
  .pp-vt { font-size: calc(22px * var(--s)); } .pp-vx { font-size: calc(14px * var(--s)); }
  .pp-vbtn { flex-direction: row; flex-wrap: wrap; } .pp-vbtn .pp-btn { flex: 1; }
  .pp-visa.done .pp-vhead, .pp-visa.done .pp-vbody { padding-right: 0; }
  .pp-done { grid-area: btn; position: relative; right: auto; top: auto; transform: rotate(-6deg); justify-self: center; margin: 2px 0 4px; }
  .pp-visa::after { font-size: 64px; }
  .pp-idx { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 -12px; padding: 0 12px 2px; } .pp-idx::-webkit-scrollbar { display: none; }
  .pp-page { padding: 14px 14px 14px 18px; }
  .pp-grid { grid-template-columns: repeat(auto-fill, minmax(calc(92px * var(--s)), 1fr)); gap: 12px 8px; }
}
`;

// ------------------------------------------------------------------ helpers
const strHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const SHORT = { 'Electrical and Computer Engineering Building': 'ECE Building', 'Activities and Recreation Center': 'ARC', 'Campus Recreation Center East': 'CRCE',
  'Grainger Engineering Library': 'Grainger Library', 'Henry Administration Building': 'Henry Admin', 'University of Illinois Ice Arena': 'Ice Arena',
  'Business Instructional Facility': 'BIF', 'Campus Instructional Facility': 'CIF', 'University of Illinois Arboretum': 'Arboretum',
  'Krannert Center for the Performing Arts': 'Krannert Center', 'Carl R. Woese Institute for Genomic Biology': 'Woese Institute',
  'Holonyak Micro and Nanotechnology Lab': 'Holonyak Lab', 'Sidney Lu Mechanical Engineering Building': 'Sidney Lu Building',
  'Literatures, Cultures & Linguistics Building': 'Lit, Cultures & Linguistics', 'Materials Science and Engineering Building': 'Materials Science Building',
  'Krannert Art Museum': 'Krannert Art Museum' };
const sname = (n) => SHORT[n] || shortName(n);   // (the Siebel Center for Computer Science keeps its whole name, wrapped)
const fmtDay = (day) => { if (!day) return ''; const p = dayParts(day); return `${p.d} ${p.mo.toUpperCase()} ${p.y}`; };
const fmtIn = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} m` : `${m} min`; };
const near = (P, list) => { let best = null, bd = 1e9; for (const t of list) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < bd) { bd = d; best = t; } } return best; };

// ------------------------------------------------------------------ the sections
// { id, title, short (the index), icon, ink, shape ('', 'sq', 'ov'), count (default true: in the campus %),
//   done(pp), total(pp), view(pp, act) -> { items, layout ('stamps' | 'list' | 'notes'), lead, extra, html, actions } }
//   items: [{ done, label, sub, date, ink, shape, big }] (done first); actions: [{ label, gold, run(pp) }];
//   act(fn) gives a data-act value for a button of your own in lead / extra / html
export const SECTIONS = [
  { id: 'places', title: 'Places discovered', short: 'Places', icon: ICON.pin, ink: '#1f4e9c', shape: 'ov',
    total: (pp) => pp.g.hud.places.length, done: (pp) => pp.g.hud.places.filter(p => pp.book.places[p.name]).length,
    view(pp) {
      const B = pp.book.places, all = pp.g.hud.places.slice().sort((a, b) => a.rank - b.rank);
      const got = all.filter(p => B[p.name]).sort((a, b) => (B[b.name] < B[a.name] ? -1 : B[b.name] > B[a.name] ? 1 : a.rank - b.rank));
      const want = all.filter(p => !B[p.name] && p.rank <= 30), more = all.filter(p => !B[p.name] && p.rank > 30).length;
      return { items: [...got.map(p => ({ done: true, label: sname(p.name), date: B[p.name] })), ...want.map(p => ({ done: false, label: sname(p.name) }))],
        extra: more ? `<div class="pp-p">${got.length ? '' : 'Walk into a named place to stamp it. '}${more} more places to find off the beaten path.</div>` : '',
        actions: [want.length && { label: 'Track nearest landmark', gold: true, run: () => { const t = near(pp.g.player.pos, want); pp.trackTo(sname(t.name), t.x, t.z); } }] };
    } },
  { id: 'journal', title: 'Journal goals', short: 'Journal', icon: ICON.book, ink: '#2e7d4f',
    total: (pp) => pp.journal().length, done: (pp) => pp.journal().filter(i => i.done).length,
    view(pp, act) {
      const g = pp.g, A = g.activities, items = pp.journal(), goal = g.tracker && g.tracker.cur;
      const best = A.state.ppBest ? `${Math.floor(A.state.ppBest / 60)}:${String(Math.floor(A.state.ppBest % 60)).padStart(2, '0')} to spare` : '–';
      return { layout: 'list', items: [...items.filter(i => !i.done), ...items.filter(i => i.done)].map(i => ({ done: i.done, label: i.text })),
        lead: goal ? `<div class="pp-goal" style="margin:0 0 12px"><span><small>On the compass</small>${esc(goal.label)}</span><button class="pp-btn sm" data-act="${act(() => { g.tracker.cycle(); pp.refresh(); })}">Next goal${isTouch ? '' : '<kbd>T</kbd>'}</button></div>` : '',
        extra: `<div class="pp-stats"><div class="pp-stat"><b>${Math.min(20, A.state.heard || 0)}<small style="opacity:.55;font-size:.65em"> / 20</small></b><span>Overheard</span></div><div class="pp-stat"><b>${best}</b><span>Best passing period</span></div></div>`,
        actions: [] };
    } },
  { id: 'blocki', title: 'Block I tokens', short: 'Block I', icon: ICON.blocki, ink: '#c2571a', shape: 'sq',
    total: (pp) => (pp.g.collect ? pp.g.collect.total : 16), done: (pp) => (pp.g.collect ? pp.g.collect.count() : 0),
    view(pp) {
      const C = pp.g.collect; if (!C) return { items: [] };
      const it = C.items.map(i => ({ done: C.got.has(i.id), label: sname(i.id), big: 'I', date: pp.book.d['blocki:' + i.id] }));
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)],
        actions: [C.nearest() && { label: 'Track nearest', gold: true, run: () => { const n = C.nearest(); pp.trackTo(`Block I by ${sname(n.id)}`, n.x, n.z); } }] };
    } },
  { id: 'races', title: 'Race medals', short: 'Races', icon: ICON.race, ink: '#9c7410',
    total: () => COURSES.length, done: (pp) => COURSES.filter(c => (pp.fun().s.races[c.id] || {}).medal).length,
    view(pp) {
      const S = pp.fun().s, it = COURSES.map(c => { const R = S.races[c.id] || {}, M = MODES[modeOf(c)].name;
        return R.medal ? { done: true, label: c.name, sub: `${R.medal[0].toUpperCase() + R.medal.slice(1)} · ${fmtTime(R.best)}`, ink: MEDAL_INK[R.medal], date: pp.book.d['race:' + c.id] }
          : { done: false, label: c.name, sub: R.best ? `Best ${fmtTime(R.best)} · no medal` : M }; });
      const open = COURSES.filter(c => !(S.races[c.id] || {}).medal).map(c => ({ x: c.pad[0], z: c.pad[1], c }));
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)],
        actions: [open.length && { label: 'Track nearest pad', gold: true, run: () => { const t = near(pp.g.player.pos, open); pp.trackTo(`${t.c.name} start pad`, t.x, t.z); } }, { label: 'Games', run: () => pp.menuTab('games') }] };
    } },
  { id: 'quests', title: 'Quests', short: 'Quests', icon: ICON.quest, ink: '#6a3d9a', shape: 'sq',
    total: (pp) => pp.fun().quests.total(), done: (pp) => pp.fun().quests.doneCount(),
    view(pp) {
      const Q = pp.fun().quests, it = Q.defs.filter(d => !d.hidden || Q.isDone(d.id)).map(d => { const n = Q.npcs[d.giver];
        return Q.isDone(d.id) ? { done: true, label: d.title, sub: n ? `for ${n.name}` : '', date: pp.book.d['quest:' + d.id] } : { done: false, label: d.title, sub: d.where }; });
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)], actions: [{ label: 'Quests', gold: true, run: () => pp.menuTab('quests') }] };
    } },
  { id: 'secrets', title: 'Secrets', short: 'Secrets', icon: ICON.secret, ink: '#0f6b6b',
    total: () => SECRETS.length, done: (pp) => pp.fun().secrets.count(),
    view(pp) {
      const S = pp.fun().s.secrets, it = SECRETS.map(s => (S[s.id] ? { done: true, label: s.name, sub: s.text, date: pp.book.d['secret:' + s.id] } : { done: false, label: '???', sub: s.hint }));
      return { layout: 'notes', items: [...it.filter(i => i.done), ...it.filter(i => !i.done)] };
    } },
  { id: 'squirrels', title: 'Squirrel friends', short: 'Squirrels', icon: ICON.paw, ink: '#7a4a21',
    total: (pp) => { const S = pp.g.activities.squirrels; return S ? S.list.length : 0; }, done: (pp) => (pp.g.activities.state.fed || []).filter(k => k !== 'pinto').length,
    view(pp) {
      const A = pp.g.activities, S = A.squirrels, fed = A.state.fed || [], byKey = new Map((S ? S.list : []).map(s => ['sq' + s.id, s]));
      const items = fed.filter(k => k !== 'pinto').reverse().map(k => { const s = byKey.get(k); return s ? { done: true, label: s.name, sub: s.type.label.replace(' (rare!)', ''), ink: s.type.key === 'black' ? '#2b2522' : '', date: pp.book.d['sq:' + k] } : null; }).filter(Boolean);
      const pinto = fed.includes('pinto'), rare = items.filter(i => /black/.test(i.sub)).length;
      const lead = `<div class="pp-notes" style="margin-bottom:14px"><div class="pp-note ${pinto ? 'on' : ''}" style="--pi:#9c7410">${pinto
        ? `<b>Pinto Bean</b>The legendary piebald squirrel took a pecan from your hand.<small>${fmtDay(pp.book.d['sq:pinto'])}</small>`
        : '<b>A rare friend: ???</b>One squirrel on the Main Quad is unlike the others. She only shows up for people the squirrels already trust, or who are feeling lucky.'}</div></div>`;
      return { items, lead, extra: items.length ? (rare ? `<div class="pp-p">Rare coats: ${rare} black squirrel${rare > 1 ? 's' : ''} befriended.</div>` : '') : '<div class="pp-p">Walk up to a squirrel slowly, stand still and offer a pecan. Every one has a name.</div>',
        actions: [{ label: 'Track the Main Quad', gold: true, run: () => { const p = pp.g.hud.places.find(q => q.name === 'Main Quad'); if (p) pp.trackTo('Main Quad squirrels', p.x, p.z); } }] };
    } },
  { id: 'songs', title: 'Chime Hero songs', short: 'Songs', icon: ICON.bell, ink: '#13294b',
    total: () => SONGS.length, done: (pp) => SONGS.filter(s => (pp.fun().s.songs[s.id] || {}).pass).length,
    view(pp) {
      const F = pp.fun(), it = SONGS.map((s, i) => { const r = F.s.songs[s.id] || {}, open = F.chime.unlocked(i);
        return r.pass ? { done: true, label: s.name, big: r.grade, date: pp.book.d['song:' + s.id] } : { done: false, label: s.name, sub: open ? (r.grade ? `Grade ${r.grade}: not yet` : 'Not played') : 'Locked' }; });
      const ch = F.chime;
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)],
        actions: [ch && { label: 'Track the songbook', gold: true, run: () => pp.trackTo('the Chime Hero songbook', ch.door.x + 2.6, ch.door.z - 3.2) }] };
    } },
  { id: 'golf', title: 'Disc golf', short: 'Disc golf', icon: ICON.disc, ink: '#3c7a2a',
    total: () => HOLES.length, done: (pp) => HOLES.filter((h, i) => { const b = pp.fun().s.golf.holes[i + 1]; return b != null && b <= h.par; }).length,
    view(pp) {
      const G = pp.fun().s.golf, NM = { '-2': 'Eagle', '-1': 'Birdie', 0: 'Par' };
      const it = HOLES.map((h, i) => { const b = G.holes[i + 1];
        return b != null && b <= h.par ? { done: true, label: `Hole ${i + 1}`, sub: `${b === 1 ? 'Ace' : NM[b - h.par] || 'Under par'} · ${b}`, date: pp.book.d['hole:' + (i + 1)] } : { done: false, label: `Hole ${i + 1}`, sub: b != null ? `Best ${b} · par ${h.par}` : h.name }; });
      const open = HOLES.map((h, i) => ({ h, i, x: h.tee[0], z: h.tee[1] })).filter(o => { const b = G.holes[o.i + 1]; return !(b != null && b <= o.h.par); });
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)],
        extra: `<div class="pp-stats"><div class="pp-stat"><b>${G.best ?? '–'}</b><span>Course record · par ${PAR}</span></div><div class="pp-stat"><b>${G.rounds || 0}</b><span>Rounds</span></div></div>`,
        actions: [open.length && { label: 'Track next hole', gold: true, run: () => { const t = open[0]; pp.trackTo(`Hole ${t.i + 1} tee`, t.x, t.z); } }] };
    } },
  { id: 'inside', title: 'Buildings entered', short: 'Inside', icon: ICON.door, ink: '#b3261e', shape: 'sq',
    total: (pp) => pp.heroes().length, done: (pp) => { const D = pp.doors(); return pp.heroes().filter(h => D.has(h.id)).length; },
    view(pp) {
      const D = pp.doors(), H = pp.heroes(), cnt = { hall: 0, shop: 0, home: 0 }, tot = { hall: 0, shop: 0, home: 0 };
      for (const k of D) { const m = /^(hall|shop|home):/.exec(k); if (m) cnt[m[1]]++; }
      const I = pp.g.interiors; if (I) for (const d of I.doors) if (d.kind in tot) tot[d.kind]++;
      // (the steam tunnels are a secret: their slot stays a question until you find the way down)
      const it = H.map(h => (D.has(h.id) ? { done: true, label: sname(h.name), date: pp.book.d['in:' + h.id] } : { done: false, label: h.secret ? '???' : sname(h.name) }));
      const open = I ? I.doors.filter(d => d.kind === 'hero' && d.door === 0 && !D.has(d.key) && d.key !== 'tunnels') : [];
      return { items: [...it.filter(i => i.done), ...it.filter(i => !i.done)],
        extra: `<div class="pp-chips">${[['hall', 'Campus halls'], ['shop', 'Shops and cafes'], ['home', 'Homes']].map(([k, l]) => `<span class="pp-chip ${cnt[k] ? 'on' : ''}">${l} ${cnt[k].toLocaleString()}${tot[k] ? ` / ${tot[k].toLocaleString()}` : ''}</span>`).join('')}</div>`,
        actions: [open.length && { label: 'Track nearest door', gold: true, run: () => { const t = near(pp.g.player.pos, open); pp.trackTo(`the door of ${sname(t.name)}`, t.x + t.nx * 2, t.z + t.nz * 2); } }] };
    } },
  { id: 'rank', title: 'Acorns and rank', short: 'Rank', icon: ICON.cap, ink: '#9a7420',
    total: () => RANKS.length - 1, done: (pp) => RANKS.findIndex(r => r === pp.fun().rank()),
    view(pp) {
      const F = pp.fun(), S = F.s, cur = F.rank(), i = RANKS.indexOf(cur), nx = F.nextRank();
      const steps = RANKS.map((r, k) => `${k ? `<i class="${k <= i ? 'on' : ''}"></i>` : ''}<b class="${k <= i ? 'on' : ''} ${k === i ? 'cur' : ''}" title="${r[1]}"></b>`).join('');
      const st = (k) => S.stats[k] || 0;
      return { html: `<div class="pp-ranks">${steps}</div><div class="pp-rk"><b>${cur[1]}</b><span>${nx ? `${(nx[0] - S.earned).toLocaleString()} acorns to ${nx[1]}` : 'The top of the ladder'}</span></div>
        <div class="pp-stats"><div class="pp-stat"><b>${ACORN} ${S.pts.toLocaleString()}</b><span>In your pocket</span></div><div class="pp-stat"><b>${S.earned.toLocaleString()}</b><span>Earned</span></div><div class="pp-stat"><b>${st('golden')}</b><span>Golden acorns</span></div><div class="pp-stat"><b>${st('rings')}</b><span>Rings flown</span></div></div>`,
        actions: [{ label: 'Shop', gold: true, run: () => pp.menuTab('shop') }] };
    } },
];

export class Passport {
  constructor(game) {
    this.g = game; this.sections = SECTIONS.slice(); this.open = new Set(); this.tgt = null;
    this.book = this.load();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.daily = new Daily(game, this);
    game.daily = this.daily;
    // stamps: the places you discover (nothing else saves them) and the day each stamp was first earned
    const A = game.activities;
    bus.on('place', (d) => { if (d.name && !this.book.places[d.name]) { this.book.places[d.name] = this.day(); this.save(); } });
    bus.on('collect', (d) => this.mark('blocki:' + d.id));
    bus.on('race', (d) => d.phase === 'finish' && d.medal && this.mark('race:' + d.id));
    bus.on('quest', (d) => d.phase === 'complete' && this.mark('quest:' + d.id));
    bus.on('secret', (d) => this.mark('secret:' + d.id));
    bus.on('chime', (d) => { const r = game.fun && game.fun.s.songs[d.song]; if (r && r.pass) this.mark('song:' + d.song); });
    bus.on('interior', (d) => d.on && d.key && !/^(shop|home|hall|preview)/.test(d.key) && this.mark('in:' + d.key));
    bus.on('feed', (d) => { if (d.first) { const f = A.state.fed || []; if (f.length) this.mark('sq:' + f[f.length - 1]); } });
    try { game.fun.on('golf-hole', (d) => d.strokes <= d.par && this.mark('hole:' + d.hole)); } catch { /* no fun layer */ }
    // Track on a page: one compass goal that follows whatever the passport last pointed you at
    const T = game.tracker;
    if (T && T.defs) T.defs.unshift(['passport', () => (this.tgt ? this.tgt.label : ''), () => (this.tgt ? [this.tgt.x, this.tgt.z] : null)]);
    this.t = 0;
  }
  // a new section from anywhere: game.passport.add({ id, title, short, icon, ink, done, total, view })
  add(sec) { if (sec && sec.id && !this.sections.some(s => s.id === sec.id)) this.sections.push(sec); }
  load() {
    const d = { v: 1, since: '', places: {}, d: {} };
    try { const s = JSON.parse(localStorage.getItem(BOOK) || '{}'); return { ...d, ...s, places: { ...(s.places || {}) }, d: { ...(s.d || {}) } }; } catch { return d; }
  }
  save() { if (!this.book.since) this.book.since = this.day(); try { localStorage.setItem(BOOK, JSON.stringify(this.book)); } catch { /* private mode / full */ } }
  day() { return this.daily ? this.daily.today() : new Date().toISOString().slice(0, 10); }
  mark(key) { if (!this.book.d[key]) { this.book.d[key] = this.day(); this.save(); } }
  fun() { return this.g.fun; }
  // the doors you have walked through (kept by the interiors), and the hero buildings that have them
  doors() { try { return new Set(JSON.parse(localStorage.getItem(DOORS) || '[]')); } catch { return new Set(); } }
  heroes() { const I = this.g.interiors; return I && I.heroMeta ? I.heroMeta.map(m => ({ id: m.id, name: m.name, secret: !!m.world })) : []; }
  // the journal's goals, as the journal itself lists them
  journal() {
    const tmp = document.createElement('div'); tmp.innerHTML = this.g.activities.journalHTML();
    return [...tmp.querySelectorAll('li')].map(li => ({ done: li.classList.contains('done'), text: li.textContent }));
  }
  frac(sec) { try { const N = sec.total(this); return N > 0 ? Math.max(0, Math.min(1, sec.done(this) / N)) : null; } catch { return null; } }
  // campus completion: every section counts the same, however many stamps it holds
  percent() { const f = this.sections.filter(s => s.count !== false).map(s => this.frac(s)).filter(x => x !== null); return f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0; }
  trackTo(label, x, z) {
    const g = this.g, T = g.tracker; this.tgt = { label, x, z };
    if (T) { T.sel = 'passport'; T.t = 0; }
    g.hud.menu.close(); g.hud.toast('Tracking', `Follow the compass to ${label}.`, 2600);
  }
  menuTab(t) { const m = this.g.hud.menu; if (m.tabs().includes(t)) m.show(t); }
  // draw the tab again where you are reading it (menu.show starts at the top)
  refresh() { const m = this.g.hud.menu; if (!m.isOpen || m.tab !== 'journal') return; const b = m.$('.gm-body'), y = b ? b.scrollTop : 0; m.show('journal'); if (b) b.scrollTop = y; }
  update(dt) {
    const g = this.g;
    try { this.daily.update(dt); } catch (e) { console.warn('daily', e); }
    if ((this.t -= dt) > 0) return; this.t = 0.5;
    // a tracked spot you reached is done; the countdown on an open passport ticks
    if (this.tgt && g.state === 'play' && Math.hypot(g.player.pos.x - this.tgt.x, g.player.pos.z - this.tgt.z) < 12) { this.tgt = null; }
    const cd = this.root && this.root.isConnected && this.root.querySelector('[data-next]');
    if (cd) cd.textContent = fmtIn(this.daily.nextIn());
  }

  // ------------------------------------------------------------------ the tab
  render(root, menu) {
    this.root = root; this.menu = menu;
    const acts = [];   // [fn] by index: data-act="<n>"
    const act = (fn) => { acts.push(fn); return acts.length - 1; };
    const views = this.sections.map(sec => { try { return { sec, n: sec.done(this), N: sec.total(this) }; } catch (e) { console.warn('passport section', sec.id, e); return null; } }).filter(Boolean);
    root.innerHTML = `<div class="pp" lang="en">${this.cover()}${this.today(act)}
      <nav class="pp-idx">${views.map(({ sec, n, N }) => `<button data-go="${sec.id}" class="${N && n >= N ? 'full' : ''}" style="--pi:${sec.ink}"><i>${sec.icon}</i>${esc(sec.short || sec.title)} <em>${n}/${N}</em></button>`).join('')}</nav>
      <div class="pp-pages">${views.map(v => this.page(v, act)).join('')}</div></div>`;
    root.querySelectorAll('[data-act]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const f = acts[+b.dataset.act]; if (f) f(); });
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const p = root.querySelector('#pp-' + b.dataset.go); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    root.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { const id = b.dataset.more; if (this.open.has(id)) this.open.delete(id); else this.open.add(id); this.repage(id); });
    this.pack();
    if (!this.onResize) addEventListener('resize', this.onResize = () => { if (this.root && this.root.isConnected) this.pack(); });
  }
  // pages of any height, packed like a scrapbook: as many columns as fit, each page into the shortest one, in order
  pack() {
    const wrap = this.root && this.root.querySelector('.pp-pages'); if (!wrap) return;
    const pages = [...wrap.querySelectorAll('.pp-page')], s = parseFloat(getComputedStyle(wrap).getPropertyValue('--s')) || 1;
    const n = Math.max(1, Math.min(3, Math.floor((wrap.clientWidth + 16) / (340 * s + 16))));
    if (wrap.dataset.n === String(n) && wrap.children.length === n) return;
    wrap.dataset.n = n; wrap.replaceChildren();
    const cols = Array.from({ length: n }, () => wrap.appendChild(Object.assign(document.createElement('div'), { className: 'pp-col' })));
    for (const p of pages) cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a)).appendChild(p);
  }
  // one page again (Show all), without moving the scroll
  repage(id) {
    const root = this.root, el = root && root.querySelector('#pp-' + id), sec = this.sections.find(s => s.id === id); if (!el || !sec) return;
    const acts = [], act = (fn) => { acts.push(fn); return acts.length - 1; };
    const tmp = document.createElement('div'); tmp.innerHTML = this.page({ sec, n: sec.done(this), N: sec.total(this) }, act);
    const nu = tmp.firstElementChild; el.replaceWith(nu);
    nu.querySelectorAll('[data-act]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const f = acts[+b.dataset.act]; if (f) f(); });
    nu.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { if (this.open.has(id)) this.open.delete(id); else this.open.add(id); this.repage(id); });
  }
  cover() {
    const g = this.g, F = this.fun(), D = this.daily, pct = Math.round(this.percent() * 100), sk = D.streak(), st = g.stats && g.stats.data;
    let name = ''; try { name = (localStorage.getItem('uiuc.name') || '').trim(); } catch { /* none */ }
    const r = 48, C = 2 * Math.PI * r;
    return `<div class="pp-cover">${SEAL}
      <div class="pp-id"><div class="pp-kick">Campus passport</div><div class="pp-name">${esc(name || 'Visitor')}</div></div>
      <div class="pp-meta"><span><small>Class</small><b>${esc(F.rank()[1])}</b></span><span><small>Acorns</small><b>${F.s.pts.toLocaleString()}</b></span>
        <span><small>Daily streak</small><b>${sk ? `${sk} day${sk > 1 ? 's' : ''}` : D.s.best > 1 ? 'None' : '–'}${D.s.best > 1 ? ` <span style="opacity:.6;font-weight:600;display:inline">· best ${D.s.best}</span>` : ''}</b></span>
        <span><small>Issued</small><b>${this.book.since ? fmtDay(this.book.since).toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : 'Today'}</b></span>
        ${st && st.online ? `<span><small>On campus now</small><b class="live">● ${st.online} playing</b></span>` : ''}</div>
      <div class="pp-ring"><svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(244,234,216,.14)" stroke-width="8"/>
        ${pct ? `<circle cx="56" cy="56" r="${r}" fill="none" stroke="url(#ppFoil)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}"/>` : ''}</svg>
        <div><b>${pct}%</b><small>of campus done</small></div></div></div>`;
  }
  today(act) {
    const D = this.daily, c = D.cur; if (!c) return '';
    const day = D.today(), p = dayParts(day), done = D.done(), n = D.n(), sk = D.streak(), hint = D.hint();
    const steps = c.steps ? c.steps(D.s.prog) : c.need > 1 ? Array.from({ length: c.need }, (_, i) => ({ label: `${i + 1}`, done: i < n })) : null;
    // this week's days, the ones you finished filled in
    const H = new Set((D.s.hist || []).map(h => h.day)), week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
    const wk = `<span class="pp-week" title="This week">${week.map(d => `<i class="${H.has(d) ? 'on' : ''} ${d === day ? 'now' : ''}">${dayParts(d).wd[0]}</i>`).join('')}</span>`;
    const bonus = streakBonus(done ? sk : sk + 1), fix = !done && hint && c.fix ? c.fix() : null;
    return `<div class="pp-visa ${done ? 'done' : ''}" id="pp-today">
      <div class="pp-vdate"><span>${p.wd}</span><b>${p.d}</b><span>${p.mo}</span></div>
      <div class="pp-vhead"><div class="pp-vk"><span class="wide">Today's challenge · </span>${esc(c.kick)}</div><div class="pp-vt">${esc(c.title)}</div></div>
      <div class="pp-vbody"><div class="pp-vx">${esc(c.text)}</div>
        ${hint ? `<div class="pp-vh">${esc(hint)}${fix ? `<button class="pp-btn sm" data-act="${act(() => { fix.run(); this.refresh(); })}">${esc(fix.label)}</button>` : ''}</div>` : ''}
        <div class="pp-vrow">${steps ? `<span class="pp-steps">${steps.map(s => `<span class="${s.done ? 'on' : ''}">${s.done ? '✓ ' : ''}${esc(s.label)}</span>`).join('')}</span>` : ''}
          <span class="pp-pill">${ACORN}${done ? `+${(D.s.paid || c.reward).toLocaleString()} earned` : `+${c.reward}${bonus ? ` · +${bonus} streak` : ''}`}</span>
          <span class="pp-pill">${ICON.flame}${sk ? `${sk}-day streak` : 'Start a streak'}</span>${wk}
          <span class="pp-pill" style="background:none;padding-left:0">${done ? 'Next challenge in' : 'Ends in'} <b data-next>${fmtIn(D.nextIn())}</b></span></div></div>
      ${done ? `<div class="pp-done"><b>Completed</b><small>${fmtDay(day)}</small></div>` : `<div class="pp-vbtn"><button class="pp-btn gold" data-act="${act(() => { this.menu.close(); D.track(); })}">Track</button><button class="pp-btn" data-act="${act(() => { this.menu.close(); D.go(); })}">Go there</button></div>`}
    </div>`;
  }
  page({ sec, n, N }, act) {
    let v; try { v = sec.view(this, act) || {}; } catch (e) { console.warn('passport page', sec.id, e); v = { html: '<div class="pp-p">Not available right now.</div>' }; }
    const items = v.items || [], phone = innerWidth <= 760, lim = v.layout === 'list' ? 8 : v.layout === 'notes' ? 4 : phone ? 6 : 9;
    const all = this.open.has(sec.id) || items.length <= lim + 1, shown = all ? items : items.slice(0, lim);
    const body = v.html || (v.layout === 'list'
      ? `<ul class="pp-list">${shown.map(i => `<li class="${i.done ? 'done' : ''}"><i>${i.done ? ICON.check : ''}</i><span>${esc(i.label)}</span></li>`).join('')}</ul>`
      : v.layout === 'notes'
        ? `<div class="pp-notes">${shown.map(i => `<div class="pp-note ${i.done ? 'on' : ''}"><b>${esc(i.label)}</b>${esc(i.sub || '')}${i.done && i.date ? `<small>${fmtDay(i.date)}</small>` : ''}</div>`).join('')}</div>`
        : `<div class="pp-grid">${shown.map(i => this.stamp(i, sec)).join('')}</div>`);
    const acts = (v.actions || []).filter(Boolean);
    const more = !all || this.open.has(sec.id) && items.length > lim + 1 ? `<button class="pp-more" data-more="${sec.id}">${this.open.has(sec.id) ? 'Show fewer' : `Show all ${items.length}`}</button>` : '';
    const f = N > 0 ? Math.min(1, n / N) : 0;
    return `<section class="pp-page" id="pp-${sec.id}" style="--pi:${sec.ink}"><header><i class="pp-ic">${sec.icon}</i><h3>${esc(sec.title)}</h3><span class="pp-n">${n}<small> / ${N}</small></span></header>
      <div class="pp-bar"><i style="width:${(f * 100).toFixed(1)}%"></i></div>${v.lead || ''}${body}${v.extra || ''}
      ${acts.length || more ? `<div class="pp-foot">${more || '<span style="margin-right:auto"></span>'}${acts.map(a => `<button class="pp-btn sm ${a.gold ? 'gold' : ''}" data-act="${act(a.run.bind(null, this))}">${esc(a.label)}</button>`).join('')}</div>` : ''}</section>`;
  }
  stamp(i, sec) {
    // long names get smaller type; a long single word (WESTMINSTER) smaller still, so it never meets the ring
    const L = i.label || '', lw = Math.max(0, ...L.split(/\s+/).map(w => w.length)), shape = i.shape || sec.shape || '';
    const long = lw > 10 ? 'xl' : lw > 8 || L.length > 20 ? 'long' : '';
    if (!i.done) return `<div class="pp-slot ${shape} ${long}"><div><b>${esc(i.label)}</b>${i.sub ? `<i>${esc(i.sub)}</i>` : ''}</div></div>`;
    const r = ((strHash(sec.id + i.label) % 19) - 9) * 1.1;   // each stamp lands at its own slight angle
    return `<div class="pp-st ${shape} ${long}" style="--r:${r.toFixed(1)}deg${i.ink ? `;--pi:${i.ink}` : ''}"><div>${i.big ? `<span class="big">${esc(i.big)}</span>` : ''}<b>${esc(i.label)}</b>${i.sub ? `<i>${esc(i.sub)}</i>` : ''}${i.date ? `<small>${fmtDay(i.date)}</small>` : ''}</div></div>`;
  }
}
