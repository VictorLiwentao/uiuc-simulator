// Social play helpers: styles for every social HUD piece, synthesized sounds, small maths and formatting helpers.
import { escapeHTML } from '../multiplayer.js';

export const esc = escapeHTML;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const fmtD = (d) => (d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 5) * 5 + ' m');
export const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; };
export const fmtMs = (ms) => { if (!(ms >= 0)) return '—'; const s = ms / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
export const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// deterministic randomness (events and courses must look the same on every client)
export function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s >>>= 0) / 4294967296)); }
export function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// a colour per player for pings and markers
const PCOL = ['#ff7a2a', '#5ec8ff', '#ffd25a', '#8fe388', '#ff8ac0', '#b49bff', '#7fe0d4', '#ffb27a'];
export const peerColor = (id) => PCOL[hashStr(String(id || 'me')) % PCOL.length];
export function shortId() { return Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); }
export const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : null);
export const str = (v, n = 16) => (typeof v === 'string' ? v.slice(0, n) : null);

// ---------------------------------------------------------------------------------------------- sounds
// All synthesized on the game's WebAudio context, so nothing is loaded.
export class Snd {
  constructor(audio) { this.a = audio; }
  get ctx() { const c = this.a.ensure && this.a.ensure(); return c && c.state === 'running' ? c : null; }
  tone(f, t0, dur, type = 'sine', gain = 0.1, glide, attack = 0.005) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.a.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(t0, dur, f0, f1, gain = 0.2, type = 'bandpass', q = 1) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0;
    if (!this._nb) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    const s = c.createBufferSource(); s.buffer = this._nb;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.a.master); s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.05);
  }
  throw() { this.noise(0, 0.22, 700, 2600, 0.07, 'bandpass', 1.4); }
  // the satisfying one: a soft body thump, a crunchy powder burst and a little sparkle of flakes
  thwack(v = 1) {
    this.tone(190, 0, 0.16, 'sine', 0.22 * v, 55, 0.002); this.noise(0, 0.09, 2600, 900, 0.32 * v, 'bandpass', 0.8);
    this.noise(0.02, 0.32, 5200, 2400, 0.07 * v, 'highpass', 0.5); this.tone(1900, 0.05, 0.12, 'triangle', 0.02 * v, 2600);
  }
  splat(v = 1) { this.noise(0, 0.16, 1600, 500, 0.12 * v, 'bandpass', 0.7); this.tone(120, 0, 0.1, 'sine', 0.06 * v, 70); }
  ping() { this.tone(1046, 0, 0.12, 'triangle', 0.07); this.tone(1568, 0.09, 0.28, 'sine', 0.06); }
  pop() { this.tone(520, 0, 0.07, 'sine', 0.08, 900); }
  invite() { this.tone(784, 0, 0.18, 'triangle', 0.06); this.tone(1175, 0.12, 0.35, 'triangle', 0.06); }
  beep(go) { this.tone(go ? 1318 : 659, 0, go ? 0.6 : 0.2, 'square', 0.045); this.tone(go ? 659 : 330, 0, go ? 0.6 : 0.2, 'sine', 0.06); }
  cp(i) { const m = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, i)]; const f = 523.25 * Math.pow(2, m / 12); this.tone(f, 0, 0.25, 'triangle', 0.08); this.tone(f * 2, 0.03, 0.2, 'sine', 0.03); }
  tag() { this.tone(880, 0, 0.09, 'square', 0.04); this.tone(660, 0.1, 0.16, 'square', 0.04); this.noise(0, 0.08, 3000, 1500, 0.06); }
  catch() { this.tone(660, 0, 0.08, 'triangle', 0.07); this.tone(990, 0.06, 0.16, 'triangle', 0.07); }
  drop() { this.tone(300, 0, 0.25, 'triangle', 0.06, 160); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.09, 0.35, 'triangle', 0.07)); this.tone(1318, 0.38, 0.6, 'sine', 0.05); }
  hit() { this.tone(1200, 0, 0.06, 'sine', 0.06, 1800); this.tone(1800, 0.05, 0.12, 'sine', 0.05); }
  miss() { this.tone(220, 0, 0.12, 'triangle', 0.04); }
}

// ---------------------------------------------------------------------------------------------- styles
export const CSS = `
#soc { position: absolute; inset: 0; pointer-events: none; font-family: var(--ui); color: var(--ink); }
#soc .panel { pointer-events: auto; }
#soc kbd { font-family: var(--ui); font-weight: 700; font-size: 0.82em; display: inline-block; min-width: 1.5em; text-align: center; background: rgba(244,234,216,0.14); border: 1px solid rgba(244,234,216,0.32); border-bottom-width: 2px; border-radius: 6px; padding: 1px 6px; line-height: 1.35; }
/* status panel for the current game or event (top right, under the goal) */
#soc-panel { position: absolute; right: calc(18px + var(--sar)); top: calc(196px + var(--sat)); width: calc(270px * var(--s)); padding: 12px 16px 12px; opacity: 0; transform: translateX(12px); transition: opacity .25s, transform .25s; }
#soc-panel.on { opacity: 1; transform: none; }
/* a first-timer's guided start is up in the same column (guide.js publishes its card's bottom as --guide-b) */
body.guide-up #soc-panel, body.guide-up #soc-feed { top: max(calc(196px + var(--sat)), calc(var(--guide-b, 0px) + 12px)); }
#soc-panel .k { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: #ffb27a; display: flex; justify-content: space-between; gap: 8px; }
#soc-panel .k .live { color: #ff6a5a; } #soc-panel .k .live::before { content: '● '; }
#soc-panel .t { font-family: var(--font); font-size: calc(21px * var(--s)); margin: 3px 0 2px; line-height: 1.15; }
#soc-panel .big { font-size: calc(30px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; }
#soc-panel .d { font-size: calc(13.5px * var(--s)); opacity: .88; margin-top: 4px; line-height: 1.4; }
#soc-panel ol { list-style: none; margin: 8px 0 0; padding: 0; font-size: calc(14.5px * var(--s)); font-variant-numeric: tabular-nums; }
#soc-panel li { display: flex; justify-content: space-between; gap: 10px; padding: 3px 0; border-top: 1px solid rgba(244,234,216,.08); }
#soc-panel li.me { color: #ffd28a; font-weight: 700; }
#soc-panel li i { font-style: normal; opacity: .6; width: 1.6em; display: inline-block; }
#soc-panel .acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; } #soc-panel .acts:empty { display: none; }
#soc-panel .acts .soc-btn { min-height: 32px; padding: 5px 14px; }
#soc-panel .keys { font-size: calc(12.5px * var(--s)); opacity: .8; margin-top: 8px; }
/* kill feed (friendly) */
#soc-feed { position: absolute; right: calc(18px + var(--sar)); top: calc(196px + var(--sat)); display: flex; flex-direction: column; align-items: flex-end; gap: 5px; transition: top .25s; }
#soc-feed .f { font-size: calc(14px * var(--s)); font-weight: 600; padding: 5px 12px; border-radius: 999px; background: rgba(12,22,40,.72); border: 1px solid rgba(244,234,216,.14); text-shadow: 0 1px 4px rgba(0,0,0,.5); animation: socIn .3s cubic-bezier(.2,.8,.2,1); white-space: nowrap; }
#soc-feed .f b { font-weight: 800; } #soc-feed .f .me { color: #ffd28a; } #soc-feed .f .ic { margin: 0 6px; color: #bfe8ff; }
@keyframes socIn { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
/* invite / event card */
#soc-card { position: absolute; right: calc(18px + var(--sar)); bottom: calc(96px + var(--sab)); width: calc(330px * var(--s)); padding: 14px 18px 14px; border-top: 3px solid var(--gold); opacity: 0; transform: translateY(10px); transition: opacity .25s, transform .25s; pointer-events: none; }
#soc-card.on { opacity: 1; transform: none; pointer-events: auto; }
#soc-card .k { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .22em; text-transform: uppercase; color: #ffb27a; }
#soc-card .t { font-family: var(--font); font-size: calc(20px * var(--s)); margin: 4px 0 2px; line-height: 1.2; }
#soc-card .d { font-size: calc(14px * var(--s)); opacity: .88; line-height: 1.4; }
#soc-card .b { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
#soc-card .bar { height: 3px; border-radius: 3px; background: rgba(244,234,216,.15); margin-top: 12px; overflow: hidden; } #soc-card .bar i { display: block; height: 100%; background: var(--gold); }
.soc-btn { font-family: var(--ui); font-weight: 700; font-size: calc(13.5px * var(--s)); letter-spacing: .06em; padding: 8px 16px; border-radius: 999px; border: 1px solid rgba(244,234,216,.28); background: rgba(244,234,216,.07); color: #f4ead8; min-height: 38px; cursor: pointer; }
.soc-btn:hover { border-color: rgba(201,163,92,.9); } .soc-btn.gold { background: var(--gold); border-color: var(--gold); color: #0d1a30; }
.soc-btn.gold kbd { background: rgba(13,26,48,.15) !important; border-color: rgba(13,26,48,.3) !important; color: #0d1a30; }
/* big countdown */
#soc-count { position: absolute; left: 0; right: 0; top: 38%; text-align: center; font-weight: 900; font-size: clamp(80px, 13vw, 160px); color: #f4ead8; text-shadow: 0 4px 0 rgba(122,61,0,.9), 0 0 40px rgba(255,140,40,.8); opacity: 0; pointer-events: none; }
#soc-count.go { color: #ffd28a; } #soc-count.on { animation: socCount .9s cubic-bezier(.2,1.4,.4,1) both; }
#soc-count small { display: block; font-size: calc(20px * var(--s)); font-weight: 800; letter-spacing: .3em; text-transform: uppercase; text-shadow: 0 2px 12px rgba(0,0,0,.7); color: #ffb27a; }
@keyframes socCount { 0% { opacity: 0; transform: scale(2); } 25% { opacity: 1; transform: scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: scale(.85); } }
#soc-call { position: absolute; left: 0; right: 0; top: 22%; text-align: center; font-weight: 900; font-size: calc(30px * var(--s)); letter-spacing: .04em; text-shadow: 0 2px 0 rgba(0,0,0,.4), 0 0 22px rgba(0,0,0,.6); opacity: 0; pointer-events: none; }
#soc-call.on { animation: socCall 1.6s ease both; }
@keyframes socCall { 0% { opacity: 0; transform: translateY(10px) scale(.8); } 15% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px); } }
/* results */
#soc-res { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -46%) scale(.96); width: min(calc(480px * var(--s)), 92vw); padding: 22px 26px 18px; opacity: 0; pointer-events: none; transition: opacity .3s, transform .3s; border-top: 3px solid var(--gold); }
#soc-res.on { opacity: 1; transform: translate(-50%, -50%); pointer-events: auto; }
#hud #soc-res:not(.on), #hud #soc-card:not(.on), #hud #soc-panel:not(.on) { pointer-events: none; }   /* (#hud .panel turns taps on for every panel; hidden, these must not take them: tools/check.mjs looks) */
#soc-res .k { font-size: calc(12px * var(--s)); font-weight: 800; letter-spacing: .3em; text-transform: uppercase; color: var(--gold); text-align: center; }
#soc-res h2 { font-family: var(--font); font-weight: 400; font-size: calc(34px * var(--s)); text-align: center; margin: 6px 0 4px; }
#soc-res .sub { text-align: center; opacity: .85; font-size: calc(15px * var(--s)); }
#soc-res ol { list-style: none; padding: 0; margin: 14px 0 6px; font-size: calc(16px * var(--s)); font-variant-numeric: tabular-nums; }
#soc-res li { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 10px; }
#soc-res li:nth-child(odd) { background: rgba(244,234,216,.05); }
#soc-res li.me { background: rgba(201,163,92,.22); font-weight: 700; }
#soc-res li .p { width: 2.4em; font-weight: 800; color: #ffb27a; } #soc-res li .n { flex: 1; } #soc-res li .v { opacity: .9; }
#soc-res li .p.gold { color: #ffd25a; } #soc-res .b { display: flex; gap: 10px; justify-content: center; margin-top: 12px; flex-wrap: wrap; }
/* quick chat wheel */
#soc-wheel { position: fixed; inset: 0; z-index: 35; display: none; pointer-events: auto; background: radial-gradient(circle at 50% 50%, rgba(8,14,28,.55), rgba(8,14,28,.15) 60%); font-family: var(--ui); color: var(--ink); }
#soc-wheel.on { display: block; }
#soc-wheel .ring { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
#soc-wheel .it { position: absolute; width: calc(112px * var(--s)); height: calc(74px * var(--s)); margin: calc(-37px * var(--s)) 0 0 calc(-56px * var(--s)); border-radius: 16px; background: rgba(12,22,40,.88); border: 1px solid rgba(244,234,216,.2);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-weight: 700; font-size: calc(14px * var(--s)); color: #f4ead8; cursor: pointer; transition: transform .12s, background .12s, border-color .12s; animation: socPop .22s cubic-bezier(.2,1.4,.4,1) both; }
#soc-wheel .it .ic { font-size: calc(24px * var(--s)); line-height: 1; }
#soc-wheel .it kbd { position: absolute; top: 5px; left: 7px; font-size: 11px !important; opacity: .7; padding: 0 5px !important; }
#soc-wheel .it.hot, #soc-wheel .it:hover { background: var(--gold); color: #0d1a30; border-color: var(--gold); transform: scale(1.08); }
#soc-wheel .mid { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); text-align: center; width: 170px; }
#soc-wheel.grid { background: rgba(8,14,28,.62); }
#soc-wheel.grid .mid { top: calc(50% - 230px); } #soc-wheel.grid .it { width: 108px; margin-left: -54px; }
#soc-wheel .mid b { display: block; font-family: var(--font); font-weight: 400; font-size: calc(22px * var(--s)); }
#soc-wheel .mid span { font-size: calc(12.5px * var(--s)); opacity: .75; }
@keyframes socPop { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
/* screen markers: pings, the next checkpoint, events, the disc */
#soc-marks { position: absolute; inset: 0; overflow: hidden; }
.soc-mk { position: absolute; left: 0; top: 0; transform: translate(-50%, -100%); text-align: center; white-space: nowrap; font-weight: 700; font-size: calc(12.5px * var(--s)); text-shadow: 0 1px 6px rgba(0,0,0,.9); will-change: transform; }
.soc-mk .dot { width: 22px; height: 22px; margin: 0 auto 2px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 2px solid #f4ead8; box-shadow: 0 0 12px rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; }
.soc-mk .dot span { transform: rotate(45deg); font-size: 11px; color: #0d1a30; font-weight: 900; }
.soc-mk .l { background: rgba(12,22,40,.7); border-radius: 999px; padding: 1px 8px; display: inline-block; }
.soc-mk.edge .dot { border-radius: 50%; transform: none; } .soc-mk.edge .dot span { transform: none; }
.soc-mk.sr { text-align: right; } .soc-mk.sr .dot { margin-right: 2px; margin-left: auto; }
.soc-mk.sl { text-align: left; } .soc-mk.sl .dot { margin-left: 2px; margin-right: auto; }
/* aim reticle while snowballs are in hand */
#soc-ret { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; border: 2px solid rgba(244,234,216,.75); box-shadow: 0 0 0 1px rgba(0,0,0,.35); opacity: 0; transition: opacity .2s, border-color .15s, transform .15s; }
#soc-ret::after { content: ''; position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px 0 0 -2px; border-radius: 50%; background: #f4ead8; }
#soc-ret.on { opacity: .9; } #soc-ret.lock { border-color: #ff8a3d; transform: scale(1.25); }
/* snow on the screen when you get hit */
#soc-splat { position: fixed; inset: 0; pointer-events: none; z-index: 19; opacity: 0; }
#soc-splat i { position: absolute; border-radius: 50%; background: radial-gradient(circle at 40% 35%, rgba(255,255,255,.98), rgba(236,244,255,.92) 45%, rgba(220,232,250,.55) 70%, rgba(220,232,250,0) 72%); filter: blur(1px); }
/* the IT vignette in tag */
#soc-vig { position: fixed; inset: 0; pointer-events: none; z-index: 18; box-shadow: inset 0 0 120px 30px rgba(255,95,5,.55); opacity: 0; transition: opacity .4s; }
#soc-vig.on { opacity: 1; animation: socVig 1.2s ease-in-out infinite; }
@keyframes socVig { 50% { box-shadow: inset 0 0 90px 18px rgba(255,95,5,.4); } }
/* flash mob move prompt */
#soc-moves { position: absolute; left: 50%; bottom: calc(24vh + var(--sab)); transform: translateX(-50%); display: none; gap: 14px; align-items: center; }
#soc-moves.on { display: flex; }
#soc-moves .mv { position: relative; width: calc(92px * var(--s)); height: calc(92px * var(--s)); border-radius: 50%; background: rgba(12,22,40,.8); border: 2px solid rgba(244,234,216,.3); display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 800; font-size: calc(13px * var(--s)); pointer-events: auto; cursor: pointer; }
#soc-moves .mv .ic { font-size: calc(30px * var(--s)); line-height: 1.1; }
#soc-moves .mv.want { border-color: var(--gold); box-shadow: 0 0 24px rgba(201,163,92,.7); }
#soc-moves .mv .rg { position: absolute; inset: -14px; border-radius: 50%; border: 3px solid #ffd28a; opacity: 0; pointer-events: none; }
#soc-moves .mv.good { background: rgba(80,160,90,.85); } #soc-moves .mv.bad { background: rgba(150,50,40,.8); }
/* touch buttons that appear only while useful */
#soc-tb { position: fixed; right: calc(14px + var(--sar)); bottom: calc(250px + var(--sab)); display: flex; flex-direction: column; gap: 10px; z-index: 17; }
#soc-tb button { width: 64px; height: 64px; border-radius: 50%; background: rgba(12,22,40,0.6); border: 1px solid rgba(201,163,92,0.6); font-family: var(--ui); font-weight: 700; font-size: 13px; color: #f4ead8; pointer-events: auto; }
#soc-tb button.hot { border-color: #bfe8ff; box-shadow: 0 0 14px rgba(150,220,255,.6); }
/* room join prompt on the title screen */
#soc-roomnote { position: fixed; left: 50%; bottom: calc(64px + var(--sab)); transform: translateX(-50%); z-index: 46; padding: 10px 18px; font-family: var(--ui); font-size: 15px; border-radius: 999px; background: rgba(12,22,40,.84); border: 1px solid rgba(201,163,92,.7); color: #f4ead8; }
#soc-roomnote b { color: #ffd28a; letter-spacing: .12em; }
/* Online tab */
.soc-pl { display: flex; align-items: center; gap: 12px; padding: 10px 2px; border-bottom: 1px solid rgba(244,234,216,.08); }
.soc-pl .av { width: 34px; height: 34px; border-radius: 50%; flex: none; border: 2px solid rgba(244,234,216,.5); display: flex; align-items: center; justify-content: center; font-weight: 800; color: #0d1a30; }
.soc-pl .nm { flex: 1; min-width: 0; } .soc-pl .nm b { display: block; font-size: calc(16px * var(--s)); } .soc-pl .nm span { display: block; font-size: calc(13px * var(--s)); opacity: .75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.soc-code { font-family: var(--ui); font-weight: 800; font-size: calc(34px * var(--s)); letter-spacing: .3em; color: #ffd28a; }
.soc-link { font-size: calc(13px * var(--s)); opacity: .85; word-break: break-all; background: rgba(244,234,216,.06); border-radius: 8px; padding: 8px 10px; margin: 8px 0; user-select: text; -webkit-user-select: text; }
.soc-in { font: inherit; font-size: calc(18px * var(--s)); letter-spacing: .25em; text-transform: uppercase; width: 8.5em; color: #f4ead8; background: rgba(244,234,216,.08); border: 1px solid rgba(201,163,92,.6); border-radius: 8px; padding: 6px 10px; }
.soc-ev { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid rgba(244,234,216,.08); font-size: calc(15px * var(--s)); }
.soc-ev .when { font-variant-numeric: tabular-nums; opacity: .8; white-space: nowrap; }
.soc-card { min-width: 0; }
@media (max-width: 760px) { .soc-ev .when { white-space: normal; text-align: right; font-size: .9em; } .soc-pl .soc-btn { padding: 7px 12px; } } .soc-ev.live .when { color: #ff8a7a; font-weight: 700; }
.soc-opts { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0; }
.soc-empty { opacity: .8; font-size: calc(14.5px * var(--s)); line-height: 1.5; padding: 6px 0; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  /* a first-timer's guided start (guide.js) is up: the panel keeps the event's name, clock and buttons, narrow enough
     to sit left of the guide's card, and the card keeps its instructions */
  body.guide-up #soc-panel { width: calc(146px * var(--s)); padding: 9px 11px; top: calc(196px + var(--sat)); }
  body.guide-up #soc-feed { top: max(calc(150px + var(--sat)), calc(var(--guide-b, 0px) + 8px)); }
  body.guide-up #soc-panel .d, body.guide-up #soc-panel ol, body.guide-up #soc-panel .keys { display: none; }
  body.guide-up #soc-panel .k { letter-spacing: .14em; }
  #soc-panel { right: auto; left: calc(10px + var(--sal)); top: calc(196px + var(--sat)); width: min(calc(240px * var(--s)), 54vw); padding: 9px 12px; }
  #soc-panel .t { font-size: calc(17px * var(--s)); } #soc-panel .big { font-size: calc(24px * var(--s)); } #soc-panel ol { font-size: calc(13px * var(--s)); } #soc-panel .keys { display: none; }
  #soc-feed { top: calc(150px + var(--sat)); right: calc(10px + var(--sar)); } #soc-feed .f { font-size: calc(12.5px * var(--s)); padding: 4px 10px; }
  #soc-card { right: calc(90px + var(--sar)); left: 10px; width: auto; bottom: auto; top: calc(186px + var(--sat)); padding: 11px 14px; }
  #soc-card .t { font-size: calc(17px * var(--s)); } #soc-card .d { font-size: calc(13px * var(--s)); }
  #soc-wheel .it { width: 92px; height: 64px; margin: -32px 0 0 -46px; font-size: 12.5px; }
  #soc-moves { bottom: calc(260px + var(--sab)); } #soc-moves .mv { width: 74px; height: 74px; }
}
/* phones on their side: 260px up is the top of the screen (over the compass), and the right-hand third is buttons, so
   the dance moves go along the bottom, left of centre */
@media (pointer: coarse) and (max-height: 500px) and (orientation: landscape) {
  #soc-moves { bottom: calc(12px + var(--sab)); left: calc(50% - 80px); gap: 10px; } #soc-moves .mv { width: 62px; height: 62px; }
}
`;
