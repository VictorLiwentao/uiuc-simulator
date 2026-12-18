// Credit hours: everything you do on campus counts toward a degree. Lifetime acorns (fun.s.earned) become credit hours,
// 15 a semester: eight semesters to graduation (semester 9, walked on the Main Quad in front of Foellinger), then grad
// school and campus honors. SEMESTERS is the whole ladder in one table: where each semester starts (lifetime acorns), its
// name, the class standing it gives and what it unlocks (shop item ids: the shop shows them as "Earned in semester N",
// not for sale, and they are yours from that semester on). The bar under the acorn counter, the semester-up moment, the
// Passport's transcript, the shop and the bus 'semester' event all read it, so tuning is this table alone.
//
// Saved in localStorage 'uiuc.progress' (only what nothing else keeps): the highest semester already celebrated (an old
// save starts at the semester it already has, quietly: no flood of moments or events), the day each was reached, and
// the diploma. Spending acorns never costs credit hours, and a title never goes down: every old rank's threshold
// (Sophomore 600, Junior 1800, Senior 3600, Grad Student 6000, Professor Emeritus 9000, Campus Legend 13000) is at or
// above the semester that now gives it.
import { bus } from './bus.js';
import { esc } from './fun/ui.js';
import { isTouch } from './config.js';

const KEY = 'uiuc.progress';
export const PER = 15;     // credit hours a semester (eight make the 120 of a bachelor's degree)
export const GRAD = 9;     // the semester that is graduation

// at: lifetime acorns where it starts. Front-loaded (the guided start alone nearly reaches semester 2), then each step a
// little longer: graduation (4,400) is a few hours of real play. short: the HUD label when the full name has no room.
export const SEMESTERS = [
  { at: 0, name: 'Freshman Fall', short: 'Fr Fall', title: 'Freshman' },
  { at: 200, name: 'Freshman Spring', short: 'Fr Spring', title: 'Freshman', unlock: ['prairie'], line: 'One semester down. Campus is starting to feel like yours.' },
  { at: 500, name: 'Sophomore Fall', short: 'So Fall', title: 'Sophomore', unlock: ['leaves'], line: 'Sophomore year. You know every shortcut across the Quad.' },
  { at: 900, name: 'Sophomore Spring', short: 'So Spring', title: 'Sophomore', unlock: ['flowers'], line: 'Halfway through year two, and the Quad is in bloom.' },
  { at: 1400, name: 'Junior Fall', short: 'Jr Fall', title: 'Junior', unlock: ['lamplight'], line: 'Junior year: upper-level courses and late walks home under the Quad lamps.' },
  { at: 2000, name: 'Junior Spring', short: 'Jr Spring', title: 'Junior', unlock: ['crabapple'], line: 'The crabapples are out on the Quad.' },
  { at: 2700, name: 'Senior Fall', short: 'Sr Fall', title: 'Senior', unlock: ['homecoming'], line: 'Senior year. Homecoming weekend, and the stands are loud.' },
  { at: 3500, name: 'Senior Spring', short: 'Sr Spring', title: 'Senior', unlock: ['brickivy'], line: 'Your last semester of undergrad. Go see the places you haven\'t yet.' },
  { at: 4400, name: 'Graduate', short: 'Graduate', title: 'Graduate', unlock: ['laude', 'streamers'] },
  { at: 5400, name: 'Grad Student', short: 'Grad Student', title: 'Grad Student', unlock: ['midnightoil'], line: 'Grad school. Your office has no windows and excellent coffee.' },
  { at: 6500, name: 'PhD Candidate', short: 'PhD Cand.', title: 'PhD Candidate', unlock: ['chalk'], line: 'You passed your qualifying exams.' },
  { at: 7700, name: 'Professor', short: 'Professor', title: 'Professor', unlock: ['tenure'], line: 'You defended your dissertation, and the department hired you on the spot.' },
  { at: 9000, name: 'Professor Emeritus', short: 'Emeritus', title: 'Professor Emeritus', unlock: ['ivory'], line: 'Decades of office hours later, campus thanks you.' },
  { at: 10300, name: 'Campus Icon', short: 'Icon', title: 'Campus Icon', unlock: ['spotlight'], line: 'Tour guides point you out to the freshmen.' },
  { at: 11650, name: 'Living Landmark', short: 'Landmark', title: 'Living Landmark', unlock: ['bronze'], line: 'There is talk of a statue.' },
  { at: 13000, name: 'Campus Legend', short: 'Legend', title: 'Campus Legend', unlock: ['legend'], line: 'The squirrels tell stories about you. This is the top of the ladder.' },
];
const L = SEMESTERS.length;

export function semesterOf(e) { for (let i = L - 1; i > 0; i--) if (e >= SEMESTERS[i].at) return i + 1; return 1; }
// credit hours (not rounded): PER per semester, spread evenly over its acorns; past the top, one per 100 acorns
export function creditHours(e) {
  const i = semesterOf(e) - 1, a = SEMESTERS[i].at, b = i + 1 < L ? SEMESTERS[i + 1].at : a + PER * 100;
  return PER * i + PER * Math.max(0, e - a) / (b - a);
}
const grp = (n) => (n <= GRAD ? 'under' : n <= 12 ? 'grad' : 'honors');
const an = (w) => (/^[AEIOU]/.test(w) ? 'an' : 'a');
// how the shop says where an item comes from: "in semester 5, Junior Fall", "at graduation", "as a Grad Student"
export function semLabel(n) { const S = SEMESTERS[n - 1]; if (!S) return ''; return n < GRAD ? `in semester ${n}, ${S.name}` : n === GRAD ? 'at graduation' : `as ${an(S.title)} ${S.title}`; }

// commencement: on the Main Quad lawn, far enough back from Foellinger Auditorium (facing it, +z) to see the dome and
// the fireworks over it
const SPOT = { x: -0.5, z: 84, yaw: Math.PI, name: 'Main Quad' }, STAGE = { x: -1.6, z: 145 }, NEAR = 32;
const TOUCH = '#touch button, #soc-tb button, #ttravel';   // phones' touch controls (a moment never covers them)
// what sits at the top of a phone screen (a moment goes below it): goal line, compass, minimap, the guided start's card,
// the Illini Suit's hints, a live event's panel
const TOPS = '#goal, #compass, #mini, #guide.vis .gc, #web-ui .wu-hint, #web-ui .wu-card, #soc-panel, #soc-card.on';
const FW_AT = [0.2, 0.6, 1.1, 1.6, 2.1, 2.7, 3.2, 3.8, 4.4, 5.0, 5.6, 6.1, 6.6, 7.0];   // seconds into the ceremony, a shell each
const FW = ['#ffb000', '#ff4a1c', '#3d7bff', '#ff3d9a', '#3ddc7a', '#b45cff'];   // firework colours (saturated: it may be daylight)

// ------------------------------------------------------------------ look
const LAUREL = (() => {   // the medal's wreath: two branches of paired leaves, open at the top
  let p = '';
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
    const a = Math.PI / 2 + s * (0.42 + k * 0.3), x = 60 + Math.cos(a) * 46, y = 60 + Math.sin(a) * 46, tx = -Math.sin(a) * s, ty = Math.cos(a) * s, len = 12 - k * 0.55;
    for (const o of [-0.62, 0.62]) {
      const r = Math.atan2(ty, tx) + o, ex = x + Math.cos(r) * len * 0.55, ey = y + Math.sin(r) * len * 0.55;
      p += `<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="${(len * 0.55).toFixed(1)}" ry="${(len * 0.21).toFixed(1)}" transform="rotate(${(r * 180 / Math.PI).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)})"/>`;
    }
  }
  return p;
})();
const ACORN_P = '<path d="M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4z"/><path d="M3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z" opacity=".85"/><path d="M12 4.4c0-1.5.6-2.6 1.8-3.1" stroke-width="1.7" fill="none" stroke-linecap="round"/>';
// a gold medal in a laurel wreath; inner: what sits in the middle (svg markup), id: a unique gradient id
const medal = (id, inner = '') => `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7ad"/><stop offset=".45" stop-color="#c9a35c"/><stop offset=".72" stop-color="#f2d48a"/><stop offset="1" stop-color="#8d6a2f"/></linearGradient></defs>
  <g fill="url(#${id})">${LAUREL}</g><circle cx="60" cy="60" r="33" fill="#13294b" stroke="url(#${id})" stroke-width="3"/><circle cx="60" cy="60" r="28" fill="none" stroke="url(#${id})" stroke-width=".9" opacity=".8"/>${inner}</svg>`;
const SCROLL = (id) => `<g transform="translate(37 44)" fill="url(#${id})" stroke="url(#${id})"><rect x="4" y="4" width="38" height="24" rx="2" fill="#f4ead8" stroke-width="2"/><path d="M9 11h28M9 16h28M9 21h18" stroke="#9a7420" stroke-width="1.6" fill="none"/><circle cx="35" cy="25" r="6"/><path d="M31 29l-2 7 6-3 6 3-2-7" stroke="none"/></g>`;

const CSS = `
#fun-pts.has-cr { padding-top: 3px; padding-bottom: 3px; }
#fun-pts.has-cr .pr { line-height: .85; }
#fun-pts .cr { align-self: stretch; margin-top: 2px; cursor: pointer; }
#fun-pts .cr b { display: block; font: 800 calc(10px * var(--s))/.9 var(--ui); letter-spacing: .13em; text-transform: uppercase; color: #ffd28a; white-space: nowrap; text-shadow: 0 1px 4px rgba(0,0,0,.65); }
#fun-pts .cr b:empty { display: none; }
#fun-pts .cr i { display: block; position: relative; height: 2px; margin-top: 2px; border-radius: 2px; background: rgba(244,234,216,.2); overflow: hidden; }
#fun-pts .cr u { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(90deg, #c9a35c, #ffd28a); border-radius: inherit; }
#fun-pts .cr.fill u { background: linear-gradient(90deg, #e0b866, #fff1c4); box-shadow: 0 0 6px rgba(255,210,138,.9); }
#fun-pts .cr.up b { animation: crUp 1.4s ease; }
@keyframes crUp { 0% { color: #fff; text-shadow: 0 0 14px #ffd28a; } 100% { color: #ffd28a; } }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) { #fun-pts.has-cr { gap: 6px; padding-right: 10px; } #fun-pts .cr b { font-size: calc(9px * var(--s)); letter-spacing: .07em; } }
#fun-pts.gain .dl { max-width: min(260px, var(--room, 260px)); text-overflow: ellipsis; }
#fun-pts.narrow .dl small { display: none; }
/* no room beside the number at all (large text on a laptop): the "+25" takes the semester's line for its moment */
#fun-pts.nogain .pr { position: relative; }
#fun-pts.nogain .dl { position: absolute; left: 0; top: 100%; margin: 0; font-size: calc(10.5px * var(--s)); line-height: 1.25; letter-spacing: .04em; }
#fun-pts.nogain.gain .dl { max-width: 160px; }
#fun-pts.nogain.gain .cr b { opacity: 0; }
#fun-pts.tight { font-size: calc(13px * var(--s)); } #fun-pts.tight .cr b { font-size: calc(8px * var(--s)); letter-spacing: .05em; }

#sem-up { position: absolute; left: 0; right: 0; top: 14%; display: flex; justify-content: center; pointer-events: none; z-index: 27; opacity: 0; visibility: hidden; }
#sem-up.on { visibility: visible; animation: suIn var(--d, 5s) ease both; }
#sem-up .su { position: relative; text-align: center; padding: 10px 80px 22px; max-width: 96vw; box-sizing: border-box; background: radial-gradient(ellipse at center, rgba(8,14,28,.86) 32%, rgba(8,14,28,0) 72%); }
#sem-up .su-m { position: relative; width: calc(104px * var(--s)); height: calc(104px * var(--s)); margin: 0 auto; filter: drop-shadow(0 0 18px rgba(255,200,110,.5)); }
#sem-up.on .su-m { animation: suMedal 1.1s cubic-bezier(.2,1.5,.4,1) both; }
#sem-up .su-m svg { width: 100%; height: 100%; display: block; }
#sem-up .su-m b { position: absolute; inset: 0; display: grid; place-items: center; font: 400 calc(36px * var(--s)) var(--font); color: #ffe6a8; text-shadow: 0 2px 0 rgba(0,0,0,.35); padding-bottom: 2px; }
#sem-up .su-k { font: 800 calc(13px * var(--s)) var(--ui); letter-spacing: .3em; text-transform: uppercase; color: #ffd28a; text-shadow: 0 0 16px rgba(255,190,90,.6); margin-top: 4px; }
#sem-up .su-t { font-family: var(--font); font-size: clamp(34px, 4.6vw, 60px); line-height: 1.08; color: #f4ead8; margin-top: 4px; text-shadow: 0 2px 20px rgba(0,0,0,.6); }
#sem-up .su-r { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 10px auto 8px; width: min(300px, 62vw); }
#sem-up .su-r i { flex: 1; height: 1px; background: linear-gradient(90deg, rgba(201,163,92,0), var(--gold)); }
#sem-up .su-r i:last-child { background: linear-gradient(270deg, rgba(201,163,92,0), var(--gold)); }
#sem-up .su-r em { width: 7px; height: 7px; background: var(--gold); transform: rotate(45deg); }
#sem-up .su-s { font: 500 calc(16px * var(--s))/1.4 var(--ui); color: #f4ead8; max-width: 32em; margin: 0 auto; text-shadow: 0 1px 8px rgba(0,0,0,.75); }
#sem-up .su-u { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
#sem-up .su-c { --rc: #9fb3c8; pointer-events: auto; display: flex; align-items: center; gap: 10px; padding: 7px 16px 7px 8px; min-height: 44px; border-radius: 14px; background: rgba(13,26,48,.9);
  border: 1.5px solid var(--rc); box-shadow: 0 0 22px -6px var(--rc); color: #f4ead8; font-family: var(--ui); text-align: left; cursor: pointer; }
#sem-up.on .su-c { animation: suChip .7s cubic-bezier(.2,1.4,.4,1) both; }
#sem-up .su-c.r-rare { --rc: #3d9bff; } #sem-up .su-c.r-epic { --rc: #b45cff; } #sem-up .su-c.r-legendary { --rc: #ffae1a; }
#sem-up .su-c i { flex: none; width: calc(32px * var(--s)); height: calc(32px * var(--s)); border-radius: 10px; display: grid; place-items: center; color: var(--rc); background: rgba(255,255,255,.07); }
#sem-up .su-c i svg { width: 72%; height: 72%; }
#sem-up .su-c i:not(:has(svg)) { font: 800 calc(14px * var(--s)) var(--ui); color: #ffd28a; }
#sem-up .su-c small { display: block; font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #ffd28a; }
#sem-up .su-c b { display: block; font-size: calc(16px * var(--s)); font-weight: 700; line-height: 1.2; }
#sem-up.grad { top: 33%; }
#sem-up.grad .su-m { width: calc(96px * var(--s)); height: calc(96px * var(--s)); }
#sem-up.grad .su-t { white-space: pre-line; font-size: clamp(32px, 4vw, 52px); }
#sem-up.grad .su-t { background: linear-gradient(100deg, #f8e3a8 20%, #fff8e0 40%, #e0b866 55%, #f8e3a8 75%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none; filter: drop-shadow(0 2px 14px rgba(0,0,0,.6)); }
#sem-up.grad.on .su-t { animation: suFoil 3.2s ease-in-out .6s both; }
#sem-up.on.out { animation: suOut .35s ease both; }
body:has(#sem-up.grad.on) #prompt { opacity: 0; }   /* (the ceremony sits low: the "E" hint waits under it; E still works) */
@keyframes suOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes suIn { 0% { opacity: 0; transform: translateY(-12px); } 7% { opacity: 1; transform: none; } 90% { opacity: 1; } 100% { opacity: 0; } }
@keyframes suMedal { 0% { transform: scale(.2) rotate(-50deg); opacity: 0; } 55% { opacity: 1; } 100% { transform: none; } }
@keyframes suChip { from { opacity: 0; transform: translateY(14px) scale(.9); } to { opacity: 1; transform: none; } }
@keyframes suFoil { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (max-width: 700px) {
  #sem-up { top: 25%; } #sem-up .su { padding: 8px 14px 14px; }
  #sem-up .su-m { width: calc(78px * var(--s)); height: calc(78px * var(--s)); } #sem-up .su-m b { font-size: calc(27px * var(--s)); }
  #sem-up.grad { top: 38%; } #sem-up.grad .su-m { width: calc(84px * var(--s)); height: calc(84px * var(--s)); }
  #sem-up .su-k { font-size: calc(11px * var(--s)); letter-spacing: .2em; } #sem-up .su-t { font-size: calc(32px * var(--s)); }
  #sem-up .su-s { font-size: calc(14px * var(--s)); } #sem-up .su-c b { font-size: calc(15px * var(--s)); }
  #sem-up.grad .su-t { font-size: calc(30px * var(--s)); }
  #sem-up.tight .su-m, #sem-up.tight.grad .su-m { width: calc(52px * var(--s)); height: calc(52px * var(--s)); } #sem-up.tight .su-m b { font-size: calc(18px * var(--s)); }
  #sem-up.tight .su-r, #sem-up.tight .su-s { display: none; } #sem-up.tight .su-t { font-size: calc(27px * var(--s)); } #sem-up.tight .su-u { margin-top: 8px; }
  #sem-up.tight .su-c { min-height: 40px; padding: 4px 12px 4px 6px; } #sem-up.bare .su-m { display: none; } #sem-up.bare .su-k { margin-top: 0; } #sem-up.tight .su-k span { display: none; }
}
@media (pointer: coarse) and (max-height: 500px) {   /* landscape phones: compact, below the compass, between the minimap and the controls */
  #sem-up, #sem-up.grad { top: calc(88px + var(--sat)); left: calc(130px + var(--sal)); right: auto; width: calc(100vw - 450px - var(--sal)); }
  #sem-up .su { padding: 2px 10px 8px; }
  #sem-up .su-m, #sem-up.grad .su-m { width: calc(46px * var(--s)); height: calc(46px * var(--s)); } #sem-up .su-m b { font-size: calc(16px * var(--s)); }
  #sem-up .su-k { font-size: calc(10.5px * var(--s)); letter-spacing: .18em; }
  #sem-up .su-t, #sem-up.grad .su-t { font-size: calc(26px * var(--s)); }
  #sem-up .su-r, #sem-up .su-s { display: none; }
  #sem-up .su-u { margin-top: 6px; } #sem-up .su-c { min-height: 38px; padding: 3px 10px 3px 5px; }
}
/* touch screens: the chips are only a label (under them are the move and look areas: a tap must not open the shop) */
@media (pointer: coarse) { #sem-up .su-c { pointer-events: none; } }

.tr-now { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px 14px; flex-wrap: wrap; }
.tr-now small, .tr-ch small { display: block; font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .62; }
.tr-now b { display: block; font-family: var(--font); font-weight: 400; font-size: calc(28px * var(--s)); line-height: 1.1; margin-top: 2px; }
.tr-now span { display: block; font-size: calc(13.5px * var(--s)); opacity: .8; margin-top: 2px; }
.tr-ch { text-align: right; margin-left: auto; } .tr-ch b { display: block; font-weight: 800; font-size: calc(26px * var(--s)); font-variant-numeric: tabular-nums; line-height: 1.05; }
.tr-ch b em { font-style: normal; font-size: .58em; opacity: .55; font-weight: 700; }
.tr-bar { height: 8px; border-radius: 8px; background: rgba(19,41,75,.12); margin: 12px 0 9px; overflow: hidden; }
.tr-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #b8862c, #e8c26a); }
.tr-next { font-size: calc(14px * var(--s)); line-height: 1.5; }
.tr-it { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; white-space: nowrap; }
.tr-it svg, .tr-lad .un svg { width: 1.15em; height: 1.15em; flex: none; color: var(--pi); }
.tr-it.have { color: #2e7d4f; } .tr-it.have svg { color: #2e7d4f; }
.tr-lad { list-style: none; margin: 14px 0 0; padding: 0; }
.tr-lad li { position: relative; display: grid; grid-template-columns: calc(22px * var(--s)) 1fr auto; column-gap: 10px; align-items: center; padding: 5px 0; }
.tr-lad li:not(.grp)::before { content: ''; position: absolute; left: calc(11px * var(--s) - 1px); top: 0; bottom: 0; width: 2px; background: rgba(19,41,75,.14); }
.tr-lad li.done::before { background: var(--pi); }
.tr-lad li.first::before { top: 50%; } .tr-lad li.last::before { bottom: 50%; }
.tr-lad .nd { position: relative; z-index: 1; justify-self: center; width: calc(14px * var(--s)); height: calc(14px * var(--s)); border-radius: 50%; border: 2px solid rgba(19,41,75,.3); background: #f6ecd6; box-sizing: border-box; }
.tr-lad li.done .nd { background: var(--pi); border-color: var(--pi); }
.tr-lad li.cur .nd { border-color: var(--pi); box-shadow: 0 0 0 4px rgba(154,116,32,.22); background: #fff8e8; }
.tr-lad .nm { font-weight: 700; font-size: calc(14.5px * var(--s)); }
.tr-lad li:not(.done):not(.cur) .nm { opacity: .66; }
.tr-lad li.cur .nm { color: var(--pi); }
.tr-lad .un { grid-column: 2 / 4; display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: calc(12.5px * var(--s)); opacity: .82; }
.tr-lad .un span { display: inline-flex; align-items: center; gap: 4px; }
.tr-lad .hr { font-size: calc(12px * var(--s)); font-variant-numeric: tabular-nums; opacity: .62; text-align: right; white-space: nowrap; }
.tr-lad li.grp { display: block; padding: 12px 0 2px; font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .18em; text-transform: uppercase; opacity: .55; }
.tr-dip { position: relative; margin: 14px 0 4px; padding: 16px 18px 16px; text-align: center; border-radius: 6px; color: #13294b;
  background: radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.7), rgba(255,255,255,0) 70%), linear-gradient(180deg, #fffaf0, #f6ead0);
  box-shadow: inset 0 0 0 2px #c9a35c, inset 0 0 0 5px #fffaf0, inset 0 0 0 6px rgba(201,163,92,.7), 0 6px 18px rgba(90,60,15,.18); }
.tr-dip .seal { width: calc(64px * var(--s)); height: calc(64px * var(--s)); margin: 0 auto 4px; }
.tr-dip .seal svg { width: 100%; height: 100%; display: block; }
.tr-dip small { display: block; font-size: calc(10.5px * var(--s)); font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: #9a7420; }
.tr-dip h4 { margin: 4px 0 2px; font-family: var(--font); font-weight: 400; font-size: calc(25px * var(--s)); line-height: 1.15; }
.tr-dip p { margin: 3px auto 0; max-width: 30em; font-size: calc(13px * var(--s)); line-height: 1.45; font-style: italic; opacity: .85; }
.tr-dip p b { font-style: normal; font-family: var(--font); font-weight: 400; font-size: 1.3em; }
.tr-dip .yr { margin-top: 8px; font-size: calc(12px * var(--s)); font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #9a7420; }
.tr-dip .pp-btn { margin-top: 10px; }
`;

// phones: the compass strip starts under the Menu button (on wide screens it sits beside the acorn counter)
const under = (cmp, mb) => !!(cmp && mb && cmp.top > mb.top + 10);
// on screen: displayed, visible and not faded out (it and what it sits in)
function shown(e) { for (let x = e; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; } return true; }
const fmtD = (d) => { if (!d) return ''; const p = d.split('-'); return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] || ''} ${+p[2]}, ${p[0]}`; };

export class Progress {
  constructor(game) {
    this.g = game; this.q = null; this.cool = 0; this.fitT = 0; this.pollT = 0; this.nearT = 0; this.fw = null; this.mode = 0; this.ladderAll = false;
    this.lastF = -1; this.lastN = 0; this.lastCH = -1; this.key = ''; this.playT = 0; this.endAt = 0; this.retryT = 0; this.ovT = 0;
    const F = game.fun; if (!F || !F.s) { this.off = true; return; }
    try { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); } catch { /* no styles */ }
    const e = F.s.earned || 0;
    this.s = this.load(e);
    this.de = e; this.lastE = e;
    try { this.mount(); } catch (err) { console.warn('progress hud', err); }
    // the compass: Commencement, until you have walked
    const T = game.tracker;
    if (T && T.defs) T.defs.unshift(['commence', 'Walk at Commencement on the Main Quad', () => (this.s.grad && !this.s.grad.walked ? [SPOT.x, SPOT.z + 10] : null)]);
  }
  // ------------------------------------------------------------------ save
  day() { try { const P = this.g.passport; if (P && P.day) return P.day(); } catch { /* below */ } return new Date().toISOString().slice(0, 10); }
  load(e) {
    const now = semesterOf(e);
    let s = null;
    try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r && r.v === 1 && Number.isInteger(r.seen) && r.seen >= 1 && r.seen <= L) s = r; } catch { /* corrupt: start over below */ }
    if (s) {
      s.days = s.days && typeof s.days === 'object' ? s.days : {};
      if (s.grad && typeof s.grad !== 'object') s.grad = null;
      if (s.seen > now) s.seen = now;   // (the acorn save was reset: the ladder follows it)
      return s;
    }
    // first run of this version: everything you already have, quietly (no moments, no events), and one note about it
    s = { v: 1, seen: now, days: {}, grad: null, told: now <= 1 };
    if (now >= GRAD) s.grad = { day: this.day(), year: new Date().getFullYear(), walked: '' };
    this.s = s; this.save();
    return s;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }

  // ------------------------------------------------------------------ the bar under the acorn counter
  mount() {
    const F = this.g.fun, pill = this.pill = F.ui.pts;
    let cr = pill.querySelector('.cr');
    if (!cr) { cr = document.createElement('div'); cr.className = 'cr'; pill.appendChild(cr); }
    cr.innerHTML = '<b></b><i><u></u></i>';
    this.cr = cr; this.lab = cr.firstChild; this.fill = cr.querySelector('u');
    pill.classList.add('has-cr');
    this.paint(this.de, true);
    // the moment: medal, kicker, name, rule, line, what it unlocks
    const el = this.el = document.createElement('div'); el.id = 'sem-up';
    el.innerHTML = '<div class="su"><div class="su-m"></div><div class="su-k"></div><div class="su-t"></div><div class="su-r"><i></i><em></em><i></i></div><div class="su-s"></div><div class="su-u"></div></div>';
    this.g.hud.root.appendChild(el);
    el.addEventListener('click', (ev) => { const b = ev.target.closest('.su-c'); if (b) { ev.stopPropagation(); this.showItem(b.dataset.id); } });
  }
  label(n) { const S = SEMESTERS[n - 1]; return this.mode === 0 ? S.name : this.mode === 1 ? S.short : ''; }
  // the fill for a displayed amount (eased toward the real one, so the bar runs up as acorns arrive and rolls over into
  // a new semester); DOM writes only when something visible changes
  paint(e, force) {
    const n = semesterOf(e), i = n - 1, a = SEMESTERS[i].at, b = i + 1 < L ? SEMESTERS[i + 1].at : 0;
    const f = b ? Math.min(1, Math.max(0, (e - a) / (b - a))) : 1;
    if (n !== this.lastN || force) {
      const up = !force && n > this.lastN && this.lastN > 0;
      this.lastN = n; this.lab.textContent = this.label(n);
      if (up) { this.cr.classList.remove('up'); void this.cr.offsetWidth; this.cr.classList.add('up'); this.fitT = 0.1; }
    }
    if (Math.abs(f - this.lastF) > 0.002 || force) { this.lastF = f; this.fill.style.transform = `scaleX(${f.toFixed(3)})`; }
    const ch = Math.floor(creditHours(e));
    if (ch !== this.lastCH || force) {
      this.lastCH = ch;
      const S = SEMESTERS[i], nx = SEMESTERS[i + 1];
      this.cr.title = `${S.name} · ${ch} credit hours${nx ? ` (${PER * (i + 1)} for ${nx.name})` : ''}. ${isTouch ? 'Tap' : 'Click'} for your transcript`;
    }
  }
  // the label in full, short, or not at all: whatever keeps the counter clear of the minimap, and no lower than the
  // Menu button beside it (phones: the compass strip starts just below; both sit on its empty top edge, not its marks)
  fit() {
    const pill = this.pill; if (!pill || pill.classList.contains('gain')) { this.fitT = 0.5; return; }
    const box = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? r : null; };
    const mini = box('#mini canvas'), cmp = box('#compass'), mb = box('#menubtn');
    const hits = () => {
      const r = pill.getBoundingClientRect();
      const ov = (o, bottom) => o && r.left < o.right - 2 && r.right > o.left + 2 && r.top < o.bottom - 2 && r.bottom > bottom;
      // (the minimap's frame is drawn 4 px outside its canvas; on phones the compass starts under the Menu button, whose
      // bottom edge the counter may reach, while on wide screens it sits beside the counter)
      return (mini && r.left < mini.right + 7 && r.top < mini.bottom + 4) || ov(cmp, under(cmp, mb) ? Math.max(cmp.top + 2, mb.bottom + 1) : cmp && cmp.top + 2) || r.left < 4;
    };
    // full name, short name, short name in a slightly smaller counter, no name (the bar always stays)
    const steps = [[0, false], [1, false], [1, true], [2, true]];
    for (const [m, tight] of steps) {
      this.mode = m; pill.classList.toggle('tight', tight); this.lab.textContent = this.label(this.lastN);
      if (!hits()) break;
    }
    // wide screens: the "+25 Quest" beside the number widens the counter to the left; cap it at the room there is
    const r = pill.getBoundingClientRect(), side = cmp && !under(cmp, mb) && r.top < cmp.bottom ? cmp.right + 8 : 8, room = Math.round(r.left - side);
    pill.style.setProperty('--room', Math.max(0, room) + 'px');
    pill.classList.toggle('narrow', room < 130); pill.classList.toggle('nogain', room < 48);   // (130: "+25 Quest"; 48: "+25")
  }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    if (this.off) return;
    const g = this.g, F = g.fun, e = F.s.earned || 0;
    if (e !== this.lastE) { this.lastE = e; this.reach(e); }
    if (this.de !== e) {   // the bar catches up over about a second, a semester at a time
      const d = e - this.de;
      this.de = d < 0 ? e : Math.min(e, this.de + Math.max(d * Math.min(1, dt * 2.2), dt * 40));
      this.cr.classList.toggle('fill', this.de !== e);
      this.paint(this.de);
    }
    if (this.fw) this.fireworks(dt);
    if (this.cer && (this.cer.t -= dt) <= 0) { const o = this.cer.o; this.cer = null; this.show(o); }
    if (this.endAt && performance.now() > this.endAt) this.endMoment();
    else if (this.endAt && innerWidth <= 700 && (this.ovT -= dt) <= 0) { this.ovT = 0.25; this.clash(); }
    if (g.state !== 'play') return;
    this.playT += dt;
    // layout: when the window, the text size or the semester changes (and once the HUD has shown)
    if ((this.pollT -= dt) <= 0) {
      this.pollT = 0.5;
      const k = innerWidth + 'x' + innerHeight + ':' + document.documentElement.style.getPropertyValue('--s');
      if (k !== this.key) { this.key = k; try { F.ui.placeCounter(); } catch { /* older counter */ } this.fitT = 0.2; }
    }
    if (this.fitT > 0 && (this.fitT -= dt) <= 0) { try { this.fit(); } catch (err) { console.warn('progress fit', err); } }
    if (this.cool > 0) { this.cool -= dt; return; }
    if (this.showing) return;
    // a moment waiting: once the screen is free (never during a race, a song or a results card)
    if (this.q) {
      const q = this.q; q.w += dt;
      if ((this.retryT -= dt) <= 0 && this.playT > 2 && q.w > 0.9 && this.free(q.w)) { this.q = null; if (!this.moment(q.from, q.to, q.w)) { this.q = q; this.retryT = 0.5; } }
      return;
    }
    if (!this.s.told && this.playT > 6 && this.free(0)) this.tell();
    // Commencement: walk onto the Quad in front of Foellinger
    const G = this.s.grad;
    if (G && !G.walked && !g.indoors && (this.nearT -= dt) <= 0) {
      this.nearT = 0.3;
      const P = g.player.pos, C = g.gadgets && g.gadgets.cannon;
      // (on the ground: not while a cannon shot is still gliding you in)
      if (Math.hypot(P.x - SPOT.x, P.z - (SPOT.z + 12)) < NEAR && g.player.onGround && !(C && C.busy) && performance.now() > (this.arriveAt || 0) && this.free(0)) this.commence();
    }
  }
  // the screen is free for a moment: nothing timed or modal running, no splash; a place banner gets 6 s at most
  free(w) {
    const g = this.g, F = g.fun, A = g.activities, ui = F.ui;
    if (g.hud.root.classList.contains('hidden') || g.hud.modalOpen || document.querySelector('.fun-card') || A.chimeUI || A.pp) return false;
    if (F.busy() || (F.dlg && F.dlg.on)) return false;
    // phones: after the guided start and an invite or event card (both sit mid-screen there), not beside them
    const gd = g.guide; if (innerWidth <= 700 && w < 25 && ((gd && gd.run) || document.querySelector('#soc-card.on'))) return false;
    if (performance.now() < (ui.splashUntil || 0)) return false;
    return !(g.hud.bannerTimer > 0) || w > 6;
  }
  // a new semester (or several at once): one bus event each, the day noted, one moment for them all
  reach(e) {
    const n = semesterOf(e), from = this.s.seen;
    if (n <= from) return;
    const day = this.day();
    for (let k = from + 1; k <= n; k++) { this.s.days[k] = day; bus.emit('semester', { n: k, name: SEMESTERS[k - 1].name }); }
    if (n >= GRAD && !this.s.grad) this.s.grad = { day, year: new Date().getFullYear(), walked: '' };
    this.s.seen = n; this.save();
    // the new things show as NEW in the shop
    const shop = this.g.fun.shop;
    if (shop) for (let k = from + 1; k <= n; k++) for (const id of SEMESTERS[k - 1].unlock || []) { try { shop.unlock(id, true); } catch { /* not in this shop */ } }
    if (this.q) this.q.to = n; else this.q = { from, to: n, w: 0 };
  }
  // an old save's first visit with credit hours: one note about where it stands
  tell() {
    this.s.told = true; this.save();
    const n = this.s.seen, S = SEMESTERS[n - 1], ch = Math.floor(creditHours(this.g.fun.s.earned)), k = SEMESTERS.slice(1, n).reduce((a, x) => a + (x.unlock ? x.unlock.length : 0), 0);
    const how = isTouch ? 'Tap your acorns' : 'Open the Passport (J)';
    const text = n >= GRAD
      ? `Your acorns so far are ${ch} credit hours: you have graduated, and you're ${an(S.title)} ${S.title}. ${k} rewards are yours in the Shop. Walk at Commencement on the Main Quad whenever you like.`
      : `Your acorns so far are ${ch} credit hours: you're in ${S.name}. ${k} reward${k > 1 ? 's are' : ' is'} yours in the Shop. ${how} for your transcript.`;
    this.g.hud.toast('Credit hours', text, 9000, { ambient: true });
  }

  // ------------------------------------------------------------------ the semester-up moment
  // false: no room on screen yet (it waits)
  moment(from, to, w) {
    if (from < GRAD && to >= GRAD) return this.graduate(from, to, w);
    const S = SEMESTERS[to - 1], items = [];
    for (let k = from + 1; k <= to; k++) for (const id of SEMESTERS[k - 1].unlock || []) items.push(id);
    const ch = PER * (to - 1), G = grp(to);
    const kick = G === 'under' ? [`Semester ${to} of 8`, `${ch} credit hours`] : G === 'grad' ? ['Graduate school', `${ch} credit hours`] : ['Campus honors'];
    const changed = SEMESTERS[from - 1].title !== S.title && G === 'under';
    if (!this.show({ cls: '', medal: medal('suF' + to, ''), num: G === 'honors' ? '★' : String(to), kick, title: S.name, line: (changed ? `You're ${an(S.title)} ${S.title} now. ` : '') + (S.line || ''), items, dur: 5.2 }, w)) return false;
    this.chime(false);
    const P = this.g.player.pos, fx = this.g.fun.fx, fall = to % 2 === 1;
    // fall semesters bring leaves, spring ones blossom-pink confetti, grad school and honors gold stars
    if (G !== 'under') fx.burst('star', P.x, P.y + 2.2, P.z, 30, { speed: 3.5, up: 0.8 });
    else if (fall) fx.burst('leaf', P.x, P.y + 2.6, P.z, 34, { speed: 3, up: 1, spread: 1.2 });
    else fx.burst('confetti', P.x, P.y + 2.4, P.z, 40, { speed: 3.4, up: 1.1, colors: ['#ffc2d6', '#ffd8e6', '#fff0f5', '#ff9cc0', '#ffffff'] });
    fx.burst('spark', P.x, P.y + 1.6, P.z, 18, { speed: 3, up: 0.9 });
    return true;
  }
  // eight semesters: the degree is done; the ceremony is on the Main Quad, in front of Foellinger
  graduate(from, to, w) {
    // (graduation's own gifts come at the ceremony; anything else crossed on the way is here)
    const items = []; for (let k = from + 1; k <= to; k++) if (k !== GRAD) for (const id of SEMESTERS[k - 1].unlock || []) items.push(id);
    if (!this.show({ cls: '', medal: medal('suFg', SCROLL('suFg')), num: '', kick: ['Eight semesters', `${PER * (GRAD - 1)} credit hours`], title: 'Degree complete', line: 'Commencement is on the Main Quad, in front of Foellinger Auditorium. Your diploma is waiting.', items, dur: 5.4 }, w)) return false;
    this.chime(true); this.g.fun.sfx.fanfare('gold');
    const P = this.g.player.pos; this.g.fun.fx.confetti(P.x, P.y + 2, P.z, 90);
    const T = this.g.tracker; if (T) { T.sel = 'commence'; T.t = 0; }
    this.after = () => {   // once it fades: walk there, or go now
      const S = this.g.social, P2 = this.g.player.pos;
      if (Math.hypot(P2.x - SPOT.x, P2.z - (SPOT.z + 12)) < NEAR) return;
      const card = { id: 'commence', kicker: 'Commencement', title: 'Walk at Commencement', text: 'Your class is lining up on the Main Quad, in front of Foellinger. The compass knows the way.', yes: 'Go now', no: 'Later', onYes: () => this.goCommence(), ttl: 22, prio: 2 };
      let shown = false; try { shown = !!(S && S.card && S.card(card)); } catch { /* no cards */ }
      if (!shown) this.g.hud.toast('Commencement', 'Your class is lining up on the Main Quad, in front of Foellinger. Follow the compass.', 6000);
    };
    return true;
  }
  goCommence() {
    const sp = this.g.spawns; if (!sp || !sp.travel) return;
    this.arriveAt = performance.now() + 1400;   // (the fade, and a breath to look around)
    sp.travel(SPOT);
  }
  // the ceremony: fireworks over Foellinger, confetti, the bells and the crowd, the diploma and the graduation gifts
  commence() {
    const g = this.g, G = this.s.grad, F = g.fun;
    G.walked = this.day(); this.save();
    const T = g.tracker; if (T && T.sel === 'commence') { T.sel = null; T.t = 0; }
    let name = ''; try { name = (localStorage.getItem('uiuc.name') || '').trim(); } catch { /* none */ }
    // the bells and the first fireworks, then the degree (lower than other moments: the sky is the show)
    this.cer = { t: 1.6, o: { cls: 'grad', medal: medal('suFc', SCROLL('suFc')), num: '', kick: ['Commencement', `Class of ${G.year || new Date().getFullYear()}`], title: 'Bachelor of\nCampus Exploration',
      line: `Conferred on ${name || 'you'}, with all the rights, privileges and squirrels pertaining thereto.`, items: SEMESTERS[GRAD - 1].unlock, dur: 8.5 } };
    this.showing = true; F.ui.splashUntil = performance.now() + 10200;
    this.chime(true);
    try { F.sfx.crowd(6); } catch { /* quiet */ }
    // with the degree: the fanfare and the confetti (the timers only make sound and particles)
    setTimeout(() => { try { F.sfx.fanfare('gold'); if (g.music && g.music.stinger) g.music.stinger('rare'); } catch { /* quiet */ } const Q = g.player.pos; F.fx.burst('confetti', Q.x, Q.y + 2.6, Q.z, 100, { speed: 5, up: 1.2, spread: 0.8 }); F.fx.burst('spark', Q.x, Q.y + 2, Q.z, 24, { speed: 4, up: 0.8 }); }, 1600);
    setTimeout(() => { const Q = g.player.pos; F.fx.burst('confetti', Q.x, Q.y + 2.8, Q.z, 70, { speed: 4.5, up: 1.2, spread: 0.8 }); }, 3800);
    const P = g.player.pos;
    this.fw = { t: 0, i: 0 };
    // the camera turns to Foellinger and tilts up for the fireworks, then settles back
    const rig = g.rig;
    if (rig && typeof rig.yaw === 'number') this.turn = { to: Math.atan2(STAGE.x - P.x, -(STAGE.z - P.z)), pitch: -0.28, back: rig.pitch, t: 0 };
  }
  fireworks(dt) {
    const fw = this.fw, F = this.g.fun, at = FW_AT;
    fw.t += dt;
    const T = this.turn;
    if (T) {   // (for the first 1.5 s; the last second eases the tilt back toward where it was)
      const r = this.g.rig, k = Math.min(1, dt * 3), d = Math.atan2(Math.sin(T.to - r.yaw), Math.cos(T.to - r.yaw));
      T.t += dt;
      if (T.t < 1.5) { r.yaw += d * k; r.pitch += (T.pitch - r.pitch) * k; }
      else if (fw.t > 7) { r.pitch += (Math.min(T.back, 0.12) - r.pitch) * k; if (fw.t > 8) this.turn = null; }
    }
    while (fw.i < at.length && fw.t >= at[fw.i]) {   // over Foellinger's dome, close enough together to fit a phone held upright
      const i = fw.i++, x = STAGE.x + (((i * 7) % 5) - 2) * 4.5, y = 30 + ((i * 5) % 4) * 4, z = STAGE.z + 10 + ((i * 3) % 3) * 6;
      const c1 = FW[i % FW.length], c2 = FW[(i + 2) % FW.length];
      F.fx.burst('star', x, y, z, 40, { speed: 13, up: 0, spread: 3.2, grav: 2.6, drag: 1.1, life: 1.5, size: 1.2, colors: [c1, c1, c1, c2] });
      F.fx.burst('spark', x, y, z, 16, { speed: 7, up: 0, spread: 3.2, grav: 1.5, life: 1.1, size: 1.1, colors: [c1, '#fff4d6'] });
      const d = Math.hypot(x - this.g.player.pos.x, z - this.g.player.pos.z), late = Math.min(0.4, d / 340);   // (sound arrives after the light)
      try { F.sfx.noise(late, 0.5, 260, 90, 0.16, 'lowpass'); F.sfx.noise(late + 0.12, 0.7, 5200, 2400, 0.035, 'highpass'); } catch { /* quiet */ }
    }
    if (fw.i >= at.length && fw.t > 8) this.fw = null;
  }
  // the bells: the closing phrase of the Westminster Quarters (the Altgeld chimes' tune), then a warm chord;
  // graduation rings the two last phrases
  chime(big) {
    const S = this.g.fun.sfx; if (!S) return;
    try {
      const B = 493.9, E = 659.3, Fs = 740, Gs = 830.6, phrases = big ? [[Gs, E, Fs, B], [B, Fs, Gs, E]] : [[B, Fs, Gs, E]];
      let t = 0;
      for (const ph of phrases) { for (const f of ph) { S.bell(f, 0.16, t); t += 0.3; } t += 0.25; }
      for (const f of [E, Gs, B * 2]) S.tone(f, t - 0.2, 1.8, 'triangle', 0.045, 0.05);
      S.sparkle();
    } catch { /* quiet */ }
  }
  // the moment on screen; w: how long it has waited (false: no room on this phone screen yet; after 45 s of that, a
  // toast says it instead)
  show(o, w = 99) {
    const el = this.el, shop = this.g.fun.shop, ui = this.g.fun.ui; if (!el) return true;
    el.className = o.cls;
    el.querySelector('.su-m').innerHTML = o.medal + (o.num ? `<b>${o.num}</b>` : '');
    el.querySelector('.su-k').innerHTML = `${esc(o.kick[0])}${o.kick[1] ? `<span> · ${esc(o.kick[1])}</span>` : ''}`;   // (compact: the first half only)
    el.querySelector('.su-t').textContent = o.title;
    el.querySelector('.su-s').textContent = o.line || '';
    // what it unlocks, a chip each (three at most: several semesters at once end in "+N more", all in the Shop)
    const ids = (o.items || []).filter(id => shop && shop.item(id)), cut = ids.length > 3 ? 2 : 3, delay = (k) => `animation-delay:${(0.7 + k * 0.18).toFixed(2)}s`;
    let chips = ids.slice(0, cut).map((id, k) => { const it = shop.item(id);
      return `<button class="su-c r-${it.r}" data-id="${id}" style="${delay(k)}"><i>${shop.catIcon(it.cat)}</i><span><small>New ${shop.catName(it.cat)}</small><b>${esc(it.name)}</b></span></button>`; }).join('');
    if (ids.length > cut) chips += `<button class="su-c" data-id="${ids[cut]}" style="${delay(cut)}"><i>+${ids.length - cut}</i><span><small>And more</small><b>In the Shop</b></span></button>`;
    el.querySelector('.su-u').innerHTML = chips;
    el.style.setProperty('--d', o.dur + 's');
    el.style.top = '';
    if (innerWidth <= 700 && !this.placePhone(o.cls === 'grad')) {
      el.className = ''; if (w < 45) return false;
      const names = (o.items || []).map(id => shop && shop.item(id) && shop.item(id).name).filter(Boolean);
      this.g.hud.toast(o.title.replace('\n', ' '), `${o.kick.join(' · ')}.${names.length ? ` New: ${names.join(' and ')}.` : ''} Tap your acorns for your transcript.`, 7000);
      this.showing = true; this.endAt = performance.now() + 50;   // (so what follows a moment, like the Commencement card, still comes)
      return true;
    }
    void el.offsetWidth; el.classList.add('on');
    this.showing = true; this.endAt = performance.now() + o.dur * 1000;
    ui.splashUntil = this.endAt;   // (news toasts and place banners wait for it, like the fun layer's own splashes)
    // toasts already up step aside and come back after it, as they do for those splashes (on phones they sit mid-screen)
    const box = this.g.hud.$('#toasts');
    if (box) for (const t of [...box.children]) {
      const tt = t.querySelector('.tt'), tx = t.children[1], fading = t.style.opacity === '0';
      t.remove(); if (tt && tx && !fading) this.g.hud.toast(tt.innerHTML, tx.innerHTML, 5200, { ambient: true });
    }
    return true;
  }
  // phones held upright: in the band between what sits at the top (goal line, minimap, the guided start's card) and
  // the touch controls, compact (no flavour line, a smaller medal) when that band is short; false if it still won't fit
  placePhone(grad) {
    const el = this.el, su = el.firstChild, H = innerHeight;
    let top = 0;
    for (const e of document.querySelectorAll(TOPS)) { const r = e.getBoundingClientRect(); if (r.height && r.top < H * 0.5 && r.bottom > top && shown(e)) top = r.bottom; }
    top += 6;
    let lim = H;
    for (const e of document.querySelectorAll(TOUCH)) { const r = e.getBoundingClientRect(); if (r.height && r.bottom > top + 80) lim = Math.min(lim, r.top); }
    const room = lim - 6 - top;
    if (su.offsetHeight > room) el.classList.add('tight');
    if (su.offsetHeight > room) el.classList.add('bare');   // (large text on a small phone: no medal either)
    const h = su.offsetHeight;
    if (grad && h < room) top = Math.min(Math.max(top, H * 0.34), lim - 6 - h);   // (the ceremony: lower, under the fireworks)
    el.style.top = Math.round(top) + 'px';
    return h <= room;
  }
  // phones: an invite or event card that arrives on top of the moment (they sit mid-screen there) ends it early
  clash() {
    const c = document.querySelector('#soc-card.on'), el = this.el; if (!c || el.classList.contains('out')) return;
    const a = c.getBoundingClientRect(), b = el.firstChild.getBoundingClientRect();
    if (a.bottom > b.top && a.top < b.bottom) { el.classList.add('out'); this.endAt = Math.min(this.endAt, performance.now() + 380); }
  }
  endMoment() {
    this.endAt = 0; this.showing = false; this.cool = 1.2;
    if (this.el) this.el.classList.remove('on', 'out');
    const f = this.after; this.after = null; if (f) { try { f(); } catch (err) { console.warn('progress after', err); } }
  }
  // an unlock chip: the shop, on that item
  showItem(id) {
    const g = this.g, shop = g.fun.shop, it = shop && shop.item(id); if (!it) return;
    if (this.showing) { this.endAt = performance.now(); }
    shop.cat = it.cat; shop.sel[it.cat] = id;
    g.hud.menu.open('shop');
  }

  // ------------------------------------------------------------------ the Passport's transcript
  openTranscript() {
    const m = this.g.hud.menu; if (!m) return;
    m.open('journal');
    const page = document.querySelector('#pp-rank');
    if (page) { page.scrollIntoView({ block: 'start' }); page.animate([{ boxShadow: '0 0 0 3px #e0b866, 0 10px 28px rgba(0,0,0,.35)' }, { boxShadow: '0 10px 28px rgba(0,0,0,.35)' }], { duration: 1400, easing: 'ease-out' }); }
  }
  // the cover's Class field
  classLine() {
    const n = semesterOf(this.g.fun.s.earned), S = SEMESTERS[n - 1], G = this.s && this.s.grad;
    return n >= GRAD && G && G.year ? `${S.title} · Class of ${G.year}` : S.name;
  }
  // the page: where you are, how far to the next semester and what it brings, the diploma, the ladder
  page(pp, act) {
    const F = this.g.fun, shop = F.shop, e = F.s.earned, n = semesterOf(e), S = SEMESTERS[n - 1], nx = SEMESTERS[n], ch = creditHours(e);
    const icon = (id) => { const it = shop && shop.item(id); return it ? `<span class="tr-it ${shop.owned(id) ? 'have' : ''}">${shop.catIcon(it.cat)}${esc(it.name)}</span>` : ''; };
    const G = grp(n), where = n === GRAD ? 'Degree complete' : G === 'under' ? `Semester ${n} of 8` : G === 'grad' ? 'Graduate school' : 'Campus honors';
    const f = nx ? Math.min(1, (e - S.at) / (nx.at - S.at)) : 1;
    const chT = n <= GRAD ? `${Math.min(120, Math.floor(ch))}<em> / 120</em>` : `${Math.floor(ch)}`;
    let next = 'The top of the ladder. Every acorn from here is a victory lap.';
    if (nx) {
      const left = nx.at - e, hrs = Math.max(1, Math.ceil(PER * n - ch));
      next = `<b>${hrs} credit hour${hrs > 1 ? 's' : ''}</b> to ${n + 1 === GRAD ? 'graduation' : esc(nx.name)} · about ${left.toLocaleString()} acorns.${nx.unlock ? ` Next: ${nx.unlock.map(icon).join(' and ')}` : ''}`;
    }
    // the diploma, once you have the degree
    let dip = '';
    const D = this.s.grad;
    if (n >= GRAD && D) {
      let name = ''; try { name = (localStorage.getItem('uiuc.name') || '').trim(); } catch { /* none */ }
      dip = `<div class="tr-dip"><div class="seal">${medal('trF', `<g transform="translate(43 43) scale(1.42)" fill="url(#trF)" stroke="url(#trF)">${ACORN_P}</g>`)}</div><small>Urbana-Champaign</small>
        <h4>Bachelor of Campus Exploration</h4><p>conferred on <b>${esc(name || 'you')}</b>, with all the rights, privileges and squirrels pertaining thereto</p>
        <div class="yr">Class of ${D.year || ''}${D.walked ? ` · Walked ${fmtD(D.walked)}` : ''}</div>
        ${D.walked ? '' : `<button class="pp-btn sm gold" data-act="${act(() => { this.g.hud.menu.close(); const T = this.g.tracker; if (T) { T.sel = 'commence'; T.t = 0; } this.goCommence(); })}">Walk at Commencement</button>`}</div>`;
    }
    // the ladder (undergrad and the next few; the rest on Show)
    const lim = this.ladderAll ? L : Math.min(L, Math.max(GRAD, n + 2));
    let rows = '', grpWas = '';
    for (let k = 1; k <= lim; k++) {
      const R = SEMESTERS[k - 1], gk = grp(k), done = k < n, cur = k === n;
      if (gk !== grpWas) { grpWas = gk; rows += `<li class="grp">${gk === 'under' ? 'Undergraduate' : gk === 'grad' ? 'Graduate school' : 'Campus honors'}</li>`; }
      const first = k === 1 || grp(k - 1) !== gk, last = k === lim || grp(k + 1) !== gk;
      const day = this.s.days[k] ? ` · ${fmtD(this.s.days[k]).replace(/, \d+$/, '')}` : '';
      rows += `<li class="${done ? 'done' : ''} ${cur ? 'cur' : ''} ${first ? 'first' : ''} ${last ? 'last' : ''}"><i class="nd"></i><span class="nm">${k === GRAD ? 'Graduation' : esc(R.name)}</span><span class="hr">${PER * (k - 1)} h${day}</span>
        ${R.unlock ? `<span></span><span class="un">${R.unlock.map(icon).join('')}</span>` : ''}</li>`;
    }
    const more = lim < L || this.ladderAll ? `<button class="pp-more" data-act="${act(() => { this.ladderAll = !this.ladderAll; pp.repage('rank'); })}">${this.ladderAll ? 'Show less' : 'Grad school and beyond'}</button>` : '';
    const st = (k) => (F.s.stats && F.s.stats[k]) || 0;
    return { html: `<div class="tr-now"><div><small>${where}</small><b>${esc(n === GRAD ? 'Graduate' : S.name)}</b><span>Class standing: ${esc(S.title)}</span></div><div class="tr-ch"><small>Credit hours</small><b>${chT}</b></div></div>
      <div class="tr-bar"><i style="width:${(f * 100).toFixed(1)}%"></i></div><div class="tr-next">${next}</div>${dip}
      <ol class="tr-lad">${rows}</ol>${more ? `<div style="margin-top:4px">${more}</div>` : ''}
      <div class="pp-stats"><div class="pp-stat"><b>${F.s.pts.toLocaleString()}</b><span>Acorns in your pocket</span></div><div class="pp-stat"><b>${e.toLocaleString()}</b><span>Earned</span></div><div class="pp-stat"><b>${st('golden')}</b><span>Golden acorns</span></div></div>
      <div class="pp-p">Every acorn you earn counts toward your degree, and spending them never costs credit hours.</div>`,
    actions: [{ label: 'Shop', gold: true, run: (q) => q.menuTab('shop') }] };
  }
}
