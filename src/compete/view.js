// How the Hall Cup and the weekly race boards look: styles, and the markup the Hall Cup tab, the race results card,
// the board by a start pad, the title screen and the passport use (src/compete/index.js fills them in). Plain strings.
import { SIDES, SIDE, CUP } from './rules.js';
import { fmtTime, esc } from '../fun/ui.js';
import { isTouch } from '../config.js';

export const CUP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.8h10v4a5 5 0 0 1-10 0z"/><path d="M7 5.4H4.4v1.2a3.2 3.2 0 0 0 3.2 3.2M17 5.4h2.6v1.2a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 12.8v3.4M8.4 20.2h7.2M9.6 20.2l.7-4h3.4l.7 4"/></svg>';
const FLAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4.5c4-2 7 2 14 0v8c-7 2-10-2-14 0"/></svg>';

export const CSS = `
.hc-disc { --c: #c9a35c; flex: none; width: calc(30px * var(--s)); height: calc(30px * var(--s)); border-radius: 50%; display: inline-grid; place-items: center; background: var(--c); color: #0d1a30;
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.35), 0 1px 4px rgba(0,0,0,.35); font: 900 calc(10.5px * var(--s)) / 1 var(--ui); letter-spacing: -.01em; font-style: normal; }
.hc-disc.l4 { font-size: calc(9px * var(--s)); } .hc-disc.l5 { font-size: calc(7.6px * var(--s)); letter-spacing: -.03em; }
.hc-disc.big { width: calc(46px * var(--s)); height: calc(46px * var(--s)); font-size: calc(15px * var(--s)); } .hc-disc.big.l4 { font-size: calc(12.5px * var(--s)); } .hc-disc.big.l5 { font-size: calc(10.5px * var(--s)); }
.hc-muted { opacity: .62; }
.hc-anon { font-style: italic; opacity: .72; }
/* ---- the tab */
.hc-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
.hc-top .gm-sub { margin: 4px 0 0; }
.hc-last { display: inline-flex; align-items: center; gap: 12px; padding: 9px 16px 9px 12px; border-radius: 14px; background: linear-gradient(135deg, rgba(201,163,92,.22), rgba(201,163,92,.06)); border: 1px solid rgba(201,163,92,.6); }
.hc-last > svg { width: calc(28px * var(--s)); height: calc(28px * var(--s)); color: #ffd28a; flex: none; }
.hc-last small { display: block; font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .18em; text-transform: uppercase; color: #ffd28a; }
.hc-last b { display: block; font-size: calc(16px * var(--s)); }
.hc-grid { display: grid; grid-template-columns: minmax(340px, 1.3fr) minmax(300px, 1fr); gap: 16px; align-items: start; }
.hc-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.hc-row { display: grid; grid-template-columns: calc(30px * var(--s)) auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 9px 8px; border-radius: 10px; border-bottom: 1px solid rgba(244,234,216,.07); }
.hc-row .rk { font-weight: 800; font-size: calc(17px * var(--s)); font-variant-numeric: tabular-nums; text-align: center; opacity: .9; }
.hc-row .nm { min-width: 0; }
.hc-row .nm b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: calc(15.5px * var(--s)); line-height: 1.2; font-weight: 700; overflow: hidden; }
.hc-row .nm b.short { display: none; }
.hc-row .nm span { display: block; font-size: calc(12.5px * var(--s)); opacity: .66; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hc-row .sc { text-align: right; font-variant-numeric: tabular-nums; }
.hc-row .sc b { display: block; font-size: calc(18px * var(--s)); font-weight: 800; }
.hc-row .sc span { display: block; font-size: calc(11px * var(--s)); font-weight: 700; letter-spacing: .1em; text-transform: uppercase; opacity: .6; }
.hc-row.me { background: linear-gradient(90deg, rgba(201,163,92,.26), rgba(201,163,92,.08)); border-color: transparent; box-shadow: inset 0 0 0 1px rgba(201,163,92,.7); }
.hc-row.first .rk { color: #ffd28a; }
.hc-row.zero { opacity: .55; padding-top: 6px; padding-bottom: 6px; }
.hc-row.zero .rk { font-size: calc(13px * var(--s)); }
.hc-more { margin-top: 10px; }
.hc-you { display: flex; align-items: center; gap: 14px; margin: 8px 0 4px; }
.hc-you .nm b { display: block; font-family: var(--font); font-weight: 400; font-size: calc(22px * var(--s)); line-height: 1.15; }
.hc-you .nm span { display: block; font-size: calc(13px * var(--s)); opacity: .7; margin-top: 2px; }
.hc-stats { display: flex; gap: 10px; flex-wrap: wrap; margin: 14px 0 4px; }
.hc-stat { flex: 1; min-width: calc(96px * var(--s)); background: rgba(244,234,216,.05); border: 1px solid rgba(244,234,216,.12); border-radius: 12px; padding: 9px 12px; }
.hc-stat b { display: block; font-size: calc(22px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
.hc-stat span { font-size: calc(11px * var(--s)); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; opacity: .68; }
.hc-acts { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 14px; }
.hc-pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(205px * var(--s)), 1fr)); gap: 8px; margin-top: 12px; }
.hc-pick button { display: flex; align-items: center; gap: 10px; text-align: left; padding: 8px 10px; border-radius: 12px; border: 1px solid rgba(244,234,216,.14); background: rgba(244,234,216,.04); transition: border-color .15s, background .15s; min-height: 48px; }
.hc-pick button:hover { border-color: rgba(201,163,92,.8); }
.hc-pick button.on { border-color: var(--gold); background: rgba(201,163,92,.2); box-shadow: inset 0 0 0 1px var(--gold); }
.hc-pick button.cur { opacity: .5; pointer-events: none; }
.hc-pick button span { min-width: 0; font-size: calc(13.5px * var(--s)); line-height: 1.25; font-weight: 600; }
.hc-join { position: sticky; bottom: -18px; margin: 12px -20px -16px; padding: 14px 20px 16px; background: linear-gradient(180deg, rgba(16,27,48,0), rgb(16,27,48) 14px); display: flex; gap: 12px; align-items: center; flex-wrap: wrap; border-radius: 0 0 14px 14px; }
.hc-join .gm-btn { min-height: 44px; }
.hc-join .gm-note { flex: 1; min-width: 180px; margin: 0; }
.hc-h2 { margin-top: 30px; }
.hc-boards { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(300px * var(--s)), 1fr)); gap: 14px; }
.hc-board { background: rgba(244,234,216,.05); border: 1px solid rgba(244,234,216,.12); border-radius: 14px; padding: 14px 16px; scroll-margin-top: 16px; }
.hc-board.flash { animation: hcFlash 1.6s ease; }
@keyframes hcFlash { 0%, 40% { border-color: var(--gold); box-shadow: 0 0 0 3px rgba(201,163,92,.45); } 100% { } }
.hc-board .k { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .2em; text-transform: uppercase; color: var(--mc, #5fe0ff); }
.hc-board h4 { margin: 2px 0 8px; font-size: calc(18px * var(--s)); }
.hc-board ol { list-style: none; margin: 0; padding: 0; }
.hc-board li { display: grid; grid-template-columns: calc(26px * var(--s)) minmax(0, 1fr) auto; gap: 8px; align-items: baseline; padding: 5px 6px; border-radius: 8px; font-size: calc(14.5px * var(--s)); }
.hc-board li:nth-child(odd) { background: rgba(244,234,216,.035); }
.hc-board li .p { font-weight: 800; font-variant-numeric: tabular-nums; opacity: .75; }
.hc-board li .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hc-board li .t { font-weight: 700; font-variant-numeric: tabular-nums; }
.hc-board li.g1 .p { color: #ffd28a; opacity: 1; } .hc-board li.g2 .p { color: #dfe5ec; opacity: 1; } .hc-board li.g3 .p { color: #f0b48a; opacity: 1; }
.hc-board li.me { background: rgba(201,163,92,.22); box-shadow: inset 0 0 0 1px rgba(201,163,92,.7); }
.hc-board li.gap { background: none; justify-content: center; display: block; text-align: center; opacity: .5; padding: 0; line-height: 1; }
.hc-board .none { font-size: calc(14px * var(--s)); opacity: .7; padding: 10px 2px; }
.hc-board .lw { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(244,234,216,.08); font-size: calc(13px * var(--s)); opacity: .85; }
.hc-board .lw svg { width: 18px; height: 18px; color: #ffd28a; flex: none; }
.hc-board .gm-btn { margin-top: 12px; }
.hc-board .of { font-size: calc(12.5px * var(--s)); opacity: .62; margin: -4px 0 8px; }
.hc-name-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin: 12px 0 10px; }
.hc-name-row input { font: 600 calc(16px * var(--s)) var(--ui); color: var(--ink); padding: 9px 12px; border-radius: 10px; background: rgba(244,234,216,.08); border: 1px solid rgba(244,234,216,.22); min-width: 0; width: 16em; max-width: 100%; outline: none; -webkit-user-select: text; user-select: text; }
#hc-show { display: flex; gap: 8px; flex-wrap: wrap; }
.hc-name-row input:focus { border-color: rgba(201,163,92,.9); }
@media (max-width: 760px) {
  .hc-grid { grid-template-columns: 1fr; }
  .hc-row { gap: 10px; padding: 8px 4px; }
  .hc-row .nm b.full { display: none; } .hc-row .nm b.short { display: block; }
  .hc-row .nm span { white-space: normal; }
  .hc-row .sc span { font-size: calc(10px * var(--s)); letter-spacing: .06em; }
  .hc-join { margin: 12px -20px -16px; }
}
/* ---- the race results card */
.fun-card .hc-fin { margin-top: 14px; padding: 12px 14px; border-radius: 14px; background: rgba(201,163,92,.1); border: 1px solid rgba(201,163,92,.5); text-align: center; animation: hcIn .45s cubic-bezier(.2,1.3,.4,1) both; }
@keyframes hcIn { from { opacity: 0; transform: translateY(6px) scale(.97); } to { opacity: 1; transform: none; } }
.fun-card .hc-fin .fk { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .22em; text-transform: uppercase; color: #ffd28a; }
.fun-card .hc-fin .fr { font-size: calc(19px * var(--s)); margin-top: 3px; }
.fun-card .hc-fin .fr b { font-size: 1.25em; font-weight: 800; }
.fun-card .hc-fin.top .fr b { color: #ffd28a; }
.fun-card .hc-fin .fs { font-size: calc(13.5px * var(--s)); opacity: .75; margin-top: 2px; }
.fun-card .hc-fin button { margin-top: 10px; font-family: var(--ui); font-weight: 800; font-size: calc(12.5px * var(--s)); letter-spacing: .1em; text-transform: uppercase; padding: 8px 16px; min-height: 40px; border-radius: 999px; border: 1px solid rgba(201,163,92,.85); background: rgba(201,163,92,.14); color: #ffe2b0; }
.fun-card .hc-fin button:hover { background: rgba(201,163,92,.28); }
/* ---- the board by a start pad */
#hc-pad { position: absolute; right: calc(18px + var(--sar)); top: 50%; transform: translateY(-38%); width: calc(260px * var(--s)); padding: 12px 14px 12px; border-radius: 16px; z-index: 6;
  background: rgba(10,18,34,.8); border: 1px solid rgba(244,234,216,.16); box-shadow: 0 12px 34px rgba(0,0,0,.4); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  font-family: var(--ui); color: var(--ink); pointer-events: auto; cursor: pointer; opacity: 0; visibility: hidden; transition: opacity .25s, visibility .25s; }
#hc-pad.on { opacity: 1; visibility: visible; }
#hc-pad .k { font-size: calc(11px * var(--s)); font-weight: 800; letter-spacing: .2em; text-transform: uppercase; color: #ffd28a; display: flex; align-items: center; gap: 6px; }
#hc-pad .k svg { width: 15px; height: 15px; }
#hc-pad h4 { margin: 2px 0 6px; font-size: calc(16px * var(--s)); }
#hc-pad ol { list-style: none; margin: 0; padding: 0; }
#hc-pad li { display: grid; grid-template-columns: calc(22px * var(--s)) minmax(0, 1fr) auto; gap: 6px; padding: 3px 4px; border-radius: 6px; font-size: calc(13.5px * var(--s)); align-items: baseline; }
#hc-pad li .p { font-weight: 800; opacity: .75; } #hc-pad li.g1 .p { color: #ffd28a; opacity: 1; }
#hc-pad li .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#hc-pad li .t { font-weight: 700; font-variant-numeric: tabular-nums; }
#hc-pad li.me { background: rgba(201,163,92,.24); }
#hc-pad .f { margin-top: 7px; font-size: calc(12px * var(--s)); opacity: .66; }
#hc-pad .none { font-size: calc(13.5px * var(--s)); opacity: .8; line-height: 1.35; }
@media (max-width: 700px) {
  #hc-pad { left: calc(10px + var(--sal)); right: auto; top: calc(196px + var(--sat)); transform: none; width: min(calc(220px * var(--s)), 56vw); padding: 9px 11px; }
  #hc-pad h4 { font-size: calc(14.5px * var(--s)); } #hc-pad li { font-size: calc(12.5px * var(--s)); }
}
body:has(#soc-card.on) #hc-pad { opacity: 0; visibility: hidden; }
@media (max-width: 700px) { body:has(#toasts > .toast) #hc-pad { opacity: 0; visibility: hidden; } }   /* (a phone's toasts share its left column) */
@media (max-height: 520px) and (orientation: landscape) { #hc-pad { display: none; } }   /* (a phone on its side has no room: the Games tab has the boards) */
/* ---- the title screen */
#hc-title { position: absolute; right: calc(4vw + var(--sar)); bottom: calc(44px + var(--sab)); width: min(310px, 34vw); z-index: 2; padding: 14px 16px 12px; border-radius: 16px; text-align: left;
  background: rgba(8,14,28,.62); border: 1px solid rgba(201,163,92,.45); box-shadow: 0 14px 36px rgba(0,0,0,.35); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  font-family: var(--ui); color: var(--ink); cursor: pointer; animation: tmIn .7s cubic-bezier(.2,.8,.2,1) .3s both; transition: border-color .15s; }
#hc-title:hover, #hc-title:focus-visible { border-color: var(--gold); outline: none; }
#curtain:not(.live) #hc-title { display: none; }
#hc-title .k { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 800; letter-spacing: .22em; text-transform: uppercase; color: #ffd28a; }
#hc-title .k svg { width: 17px; height: 17px; }
#hc-title .k em { margin-left: auto; font-style: normal; letter-spacing: .06em; text-transform: none; font-weight: 600; color: rgba(244,234,216,.62); }
#hc-title .r { display: grid; grid-template-columns: 16px auto minmax(0, 1fr) auto; gap: 9px; align-items: center; margin-top: 8px; font-size: 14.5px; }
#hc-title .r .p { font-weight: 800; opacity: .7; text-align: center; } #hc-title .r:first-of-type .p { color: #ffd28a; opacity: 1; }
#hc-title .r .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
#hc-title .r .s { font-weight: 800; font-variant-numeric: tabular-nums; }
#hc-title .hc-disc { width: 24px; height: 24px; font-size: 8.5px; } #hc-title .hc-disc.l4 { font-size: 7.4px; } #hc-title .hc-disc.l5 { font-size: 6.4px; }
#hc-title .f { margin-top: 9px; padding-top: 8px; border-top: 1px solid rgba(244,234,216,.1); font-size: 13px; color: rgba(244,234,216,.78); }
#hc-title .f b { color: #ffe2b0; }
@media (max-width: 700px) {
  #hc-title { right: calc(14px + var(--sar)); left: calc(14px + var(--sal)); top: calc(14px + var(--sat)); bottom: auto; width: auto; padding: 10px 13px 9px; }
  #hc-title .r { margin-top: 5px; font-size: 13.5px; } #hc-title .r:nth-of-type(4) { display: none; }   /* (the top two on a phone) */ #hc-title .f { margin-top: 6px; padding-top: 6px; }
}
@media (max-height: 520px) and (orientation: landscape) { #hc-title { display: none; } }
/* ---- the passport's page (dark ink on paper) */
.hc-pp .pr { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.hc-pp .pr b { display: block; font-family: var(--font); font-weight: 400; font-size: calc(19px * var(--s)); line-height: 1.15; }
.hc-pp .pr span { display: block; font-size: calc(13px * var(--s)); opacity: .75; }
.hc-pp .hc-disc { box-shadow: inset 0 0 0 2px rgba(255,255,255,.4), 0 0 0 1.5px rgba(19,41,75,.35); }
.hc-pp ol { list-style: none; margin: 8px 0 0; padding: 0; }
.hc-pp li { display: grid; grid-template-columns: 20px auto minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 5px 2px; border-bottom: 1px dashed rgba(19,41,75,.18); font-size: calc(14px * var(--s)); }
.hc-pp li .p { font-weight: 800; text-align: center; } .hc-pp li .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; } .hc-pp li .s { font-weight: 800; font-variant-numeric: tabular-nums; }
.hc-pp li.me { background: rgba(201,163,92,.25); border-radius: 6px; }
.hc-pp li .hc-disc { width: 22px; height: 22px; font-size: 8px; } .hc-pp li .hc-disc.l4 { font-size: 7px; } .hc-pp li .hc-disc.l5 { font-size: 6px; }
.hc-pp .lw { display: flex; align-items: center; gap: 7px; margin-top: 10px; font-size: calc(13.5px * var(--s)); }
.hc-pp .lw svg { width: 18px; height: 18px; color: #9a7420; }
`;

// ------------------------------------------------------------------ bits
export const disc = (id, big) => { const s = SIDE[id]; if (!s) return ''; const L = s.mono.length; return `<i class="hc-disc${big ? ' big' : ''}${L >= 5 ? ' l5' : L >= 4 ? ' l4' : ''}" style="--c:${s.col}" aria-hidden="true">${esc(s.mono)}</i>`; };
export const ordinal = (n) => { const t = n % 100, u = n % 10; return n + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); };
export const who = (n) => (n ? esc(n) : '<span class="hc-anon">A visitor</span>');
export const ch1 = (v) => (Math.round((v || 0) * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const weekLabel = (w) => { const p = String(w || '').split('-'); return p.length === 3 ? `Week of ${MON[+p[1] - 1]} ${+p[2]}` : 'This week'; };
// time left before the week ends
export function left(ends) {
  const ms = (ends || 0) - Date.now(); if (!(ms > 0)) return 'Ending now';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 3600e3), m = Math.max(1, Math.round(ms / 60e3));
  return d >= 1 ? `${d} day${d > 1 ? 's' : ''} left` : h >= 1 ? `${h} hour${h > 1 ? 's' : ''} left` : `${m} min left`;
}
export const dayName = (ms) => new Date(ms).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
// ranks for a sorted list of times (equal times share one)
export const ranks = (top) => { const r = []; top.forEach((e, i) => r.push(i && e.t === top[i - 1].t ? r[i - 1] : i + 1)); return r; };
// which row of a board is you: your time at your rank (the first such row, if times are equal)
export const mineAt = (top, me) => (me ? top.findIndex(e => e.t === me.t) : -1);

// ------------------------------------------------------------------ pieces
// one course's board (the tab, and the start pad's smaller one: n rows)
export function boardRows(B, n = 10) {
  let all = (B.top || []).map(e => ({ ...e })), mi = mineAt(all, B.me);
  // a run the list doesn't have yet (just finished, not read back): in at its rank
  if (B.me && mi < 0 && B.me.rank <= all.length) { all.splice(B.me.rank - 1, 0, { n: null, t: B.me.t, you: true }); mi = B.me.rank - 1; }
  const rk = ranks(all); if (mi >= 0) rk[mi] = B.me.rank;
  const top = all.slice(0, n);
  let html = top.map((e, i) => `<li class="${rk[i] <= 3 ? 'g' + rk[i] : ''}${i === mi ? ' me' : ''}"><span class="p">${rk[i]}</span><span class="n">${e.you ? 'You' : who(e.n)}${i === mi && !e.you ? ' <span class="hc-muted">(you)</span>' : ''}</span><span class="t">${fmtTime(e.t)}</span></li>`).join('');
  if (B.me && (mi < 0 || mi >= n)) html += `${B.me.rank > n + 1 ? '<li class="gap">···</li>' : ''}<li class="me"><span class="p">${B.me.rank}</span><span class="n">You</span><span class="t">${fmtTime(B.me.t)}</span></li>`;
  return `<ol>${html}</ol>`;
}
// standings rows for the tab
export function sideRow(r, mine, rankLabel) {
  const s = SIDE[r.id];
  return `<div class="hc-row${r.id === mine ? ' me' : ''}${r.rank === 1 ? ' first' : ''}${r.n ? '' : ' zero'}" title="${esc(s.name)}"><span class="rk">${r.n ? rankLabel : '–'}</span>${disc(r.id)}
    <span class="nm"><b class="full">${esc(s.name)}</b><b class="short">${esc(s.short)}</b><span>${r.n ? `${ch1(r.pts)} credit hours · ${r.n} player${r.n > 1 ? 's' : ''}` : 'No credit hours yet this week'}</span></span>
    ${r.n ? `<span class="sc"><b>${ch1(r.score)}</b><span>per player</span></span>` : '<span></span>'}</div>`;
}
export function pickGrid(cur, sel) {
  return `<div class="hc-pick" role="radiogroup">${SIDES.map(s => `<button data-side="${s.id}" role="radio" aria-checked="${s.id === sel}" class="${s.id === sel ? 'on' : ''}${s.id === cur ? ' cur' : ''}" title="${esc(s.name)}">${disc(s.id)}<span>${esc(s.name)}</span></button>`).join('')}</div>`;
}
export const lastWeek = (L, title) => {
  const s = L && L.win && SIDE[L.win]; if (!s) return '';
  return `<div class="hc-last">${CUP_ICON}<div><small>${esc(title || 'Last week\'s cup')}</small><b>${esc(s.short)}</b></div></div>`;
};
export const nameNote = () => `Your best time this week on each course goes on a public board with your player name: the same name other players see over your head. Nothing else about you is shown. Choose to appear as "A visitor" instead, or change your name here or in Dress for class.`;
export const cupNote = () => `Credit hours you earn while playing count for your side, up to ${CUP.dayCap} a day. Sides are ranked by credit hours per player, so small colleges compete on equal terms (a side with only a few players is weighed toward the campus average until more join). A new week starts Monday at midnight, Champaign time.`;
export const padHint = () => (isTouch ? 'Tap for every board' : 'Click for every board');
export { FLAG };
