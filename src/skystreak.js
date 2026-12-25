// The combo: tricks chained one after another, whatever you are doing (on foot, on the board or the bike, in the Illini
// Suit), build points and a multiplier. Stop, and it banks (acorns, personal bests, passport stamps); crash, and half of it
// is gone. In the suit a landing on a roof banks it too, for a quarter more.
//
//   the moves     the suit says what you just did (gadgets/air.js calls H.onMove(kind)); hang time, close calls past a
//                 wall and dive catches are measured here; the moves on foot come over the bus, the toys and the board's
//                 tricks from src/play (add(kind)). Each has points; doing the same thing again
//                 soon pays less (DECAY). The multiplier climbs with each move by 1 / (how many times this combo), so
//                 a move you haven't done yet is a whole step and variety is what climbs. A web catch, a vault or a
//                 flip is a link (LINK): it scores and keeps a chain alive but barely moves the multiplier
//   the clock     every move refills it (WINDOW, shorter as the multiplier climbs); when it has run out the combo banks,
//                 sooner if you stand still (STILL)
//   on a roof     land in the suit and stay a moment (BANK_HOLD). Leave the roof
//                 sooner and it was a touch and go, a move of its own. From x2 a bank pays acorns (fun.award)
//   off           during races and the other timed games, indoors and in a cannon's flight.
//                 Roof landings, Regular and Boosted, and everything else keep separate bests
//
// Saved in localStorage 'uiuc.streak'. The meter is skystreak-ui.js; the passport page is SECTION below; the daily
// challenge has a template for it (daily.js). Bus: 'streak' { phase: bank | drop | best, score, mult }.
import { bus } from './bus.js';
import { COM } from './gadgets/air.js';
import { Meter } from './skystreak-ui.js';
import { GROUND, FROM_MOVE } from './play/rules.js';

const KEY = 'uiuc.streak';

// ------------------------------------------------------------------ the rules (one table each: tune here)
// kind: { name, pts, link?, cd? (seconds before the same move counts again) }. Names are what the meter shows. Links
// and flips (which come with a perfect release, a launch and most kicks) score but barely move the multiplier
export const MOVES = {
  swing: { name: 'Swing', pts: 25, link: true },
  vault: { name: 'Vault', pts: 30, link: true, cd: 1 },
  pull: { name: 'Roof Zip', pts: 25, link: true },
  flip: { name: 'Flip', pts: 120, link: true },  // named by the flip (FLIPS)
  release: { name: 'Release', pts: 60 },
  perfect: { name: 'Perfect Release', pts: 180 },
  zip: { name: 'Web Zip', pts: 40 },
  launch: { name: 'Launch', pts: 220 },
  wall: { name: 'Wall Run', pts: 80, cd: 1 },
  kick: { name: 'Wall Kick', pts: 110, cd: 0.4 },
  hang: { name: 'Hang Time', pts: 70 },          // 2.2 s of free flight; Big Air at 4.5 s
  close: { name: 'Close Call', pts: 150 },       // past a wall within arm's reach, fast
  needle: { name: 'Thread the Needle', pts: 260 },   // ...with a wall on both sides
  dive: { name: 'Dive Catch', pts: 170 },        // a web caught out of a dive
  touch: { name: 'Touch and Go', pts: 150, cd: 1.5 },   // a roof touched and left before it banked
  hero: { name: 'Three-Point Landing', pts: 200 },
  roll: { name: 'Roll Landing', pts: 100 },
  ...GROUND,
};
const FLIPS = { x: ['Front Flip', 120], z: ['Side Flip', 130], y: ['Double Spin', 150] };
const BIG_AIR = ['Big Air', 150];
// multiplier charge: the n-th time you do a move in a streak adds 1 / n, so a new move is worth a whole step and the
// tenth of the same a tenth; a link adds LINK (twice in a row with nothing between, as when tapping Swing: nothing)
const LINK = 0.1;
const DECAY = [1, 0.75, 0.55, 0.4, 0.3, 0.25];  // points for a move you did n times in your last five
export const LEVELS = [0, 1.5, 4.5, 8.5, 13.5, 19.5, 26.5, 34.5, 43.5, 54];   // charge for x1 ... x10
const WINDOW = (m) => 7 - 0.25 * (m - 1);       // seconds a streak lives without a move (7 at x1, 5.25 at x8)
const STILL = 2.4;                              // ...and how much faster it runs out while you stand still
const ROOF = 1.25;                              // what a landing on a roof in the suit is worth
const BANK_HOLD = 0.6;                          // seconds on the roof (after the landing) that bank it
const HANG = [2.2, 4.5];                        // free flight for Hang Time, Big Air
const CLOSE = { reg: [14, 2.3], boost: [19, 2.8] };   // [min speed m/s, reach m] for a close call
// acorns for a bank, from x2: the square root of the score / 9 (a first x2 streak 2 or 3, a good x4 about 11, a long
// x6 and up the most, 20), about what a squirrel snack or a new place pays, so the streak is for the fun and the
// bests, not a farm; Boosted, whose throws make big numbers easy, pays three quarters. A new personal best adds
// BEST_BONUS, and each passport stamp pays once.
const BEST_BONUS = 15;
export const pay = (score, mult, boosted) => (mult < 2 ? 0 : Math.max(1, Math.min(20, Math.round(Math.sqrt(score) / 9 * (boosted ? 0.75 : 1)))));
// passport stamps, each paid once: { id, label, test(bank, save), acorns }
export const STAMPS = [
  { id: 'first', label: 'First bank', sub: 'Bank a ×2 streak', acorns: 25, test: (b) => b.mult >= 2 },
  { id: 'x3', label: '×3 streak', acorns: 20, test: (b) => b.mult >= 3 },
  { id: 'x4', label: '×4 streak', acorns: 30, test: (b) => b.mult >= 4 },
  { id: 'x5', label: '×5 streak', acorns: 40, test: (b) => b.mult >= 5 },
  { id: 'x6', label: '×6 streak', acorns: 60, test: (b) => b.mult >= 6 },
  { id: 'x8', label: '×8 streak', acorns: 100, test: (b) => b.mult >= 8 },
  { id: 's1k', label: '1,000 points', sub: 'In one bank', acorns: 15, test: (b) => b.score >= 1000 },
  { id: 's5k', label: '5,000 points', sub: 'In one bank', acorns: 30, test: (b) => b.score >= 5000 },
  { id: 's15k', label: '15,000 points', sub: 'In one bank', acorns: 60, test: (b) => b.score >= 15000 },
  { id: 'hero', label: 'Hero landing', sub: 'Bank with a three-point landing', acorns: 20, test: (b) => b.hero },
  { id: 'roofs', label: 'Five rooftops', sub: 'Bank on 5 named buildings', acorns: 40, test: (b, s) => Object.keys(s.roofs).length >= 5 },
  { id: 'boost', label: 'Boosted ×4', sub: 'In Boosted mode', acorns: 30, test: (b) => b.boosted && b.mult >= 4 },
  { id: 'g2', label: 'Feet on the ground', sub: 'Bank ×2 without the Illini Suit', acorns: 20, test: (b) => !b.suit && b.mult >= 2 },
  { id: 'g4', label: 'Street style', sub: 'Bank ×4 without the Illini Suit', acorns: 40, test: (b) => !b.suit && b.mult >= 4 },
  { id: 'g6', label: 'Campus legend', sub: 'Bank ×6 without the Illini Suit', acorns: 80, test: (b) => !b.suit && b.mult >= 6 },
  { id: 'k8', label: 'Eight in one', sub: '8 different tricks in one combo', acorns: 50, test: (b) => b.kinds >= 8 },
];
// building names fit to show (the curated places, and anything named like a campus building; never a business)
const CAMPUSY = /\b(Hall|Building|Library|Laborator(y|ies)|Institute|Museum|Auditorium|Armory|Church|Chapel|Observatory|Gymnasium|Bell Tower|Union)\b/;

const blank = () => ({ v: 1, best: { reg: null, boost: null, free: null }, mult: 0, banked: 0, drops: 0, total: 0, ms: {}, roofs: {} });
const num = (x, lo = 0, hi = 1e9) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo);
function rec(r) {   // a saved best, or null
  if (!r || typeof r !== 'object' || !Number.isFinite(r.s) || r.s <= 0) return null;
  return { s: Math.round(num(r.s)), m: Math.round(num(r.m, 1, 10)), roof: typeof r.roof === 'string' ? r.roof.slice(0, 80) : '', h: Math.round(num(r.h, 0, 500)), day: typeof r.day === 'string' ? r.day.slice(0, 10) : '' };
}
function load() {
  const d = blank();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || s.v !== 1) return d;
    d.best.reg = rec(s.best && s.best.reg); d.best.boost = rec(s.best && s.best.boost); d.best.free = rec(s.best && s.best.free);
    d.mult = Math.round(num(s.mult, 0, 10)); d.banked = Math.round(num(s.banked)); d.drops = Math.round(num(s.drops)); d.total = Math.round(num(s.total));
    if (s.ms && typeof s.ms === 'object') for (const k of STAMPS) if (typeof s.ms[k.id] === 'string') d.ms[k.id] = s.ms[k.id].slice(0, 10);
    if (s.roofs && typeof s.roofs === 'object') for (const [k, v] of Object.entries(s.roofs).slice(0, 400)) if (typeof k === 'string' && k.length < 80) d.roofs[k] = Math.round(num(v, 1));
  } catch { /* a broken save starts fresh */ }
  return d;
}

export class SkyStreak {
  constructor(game) {
    this.g = game; this.s = load();
    this.st = 'off';                 // off, live, roof (landed, banking), or after a bank / drop: off again
    this.n = 0; this.base = 0; this.charge = 0; this.mult = 1; this.left = 0; this.win = 7;
    this.hist = ['', '', '', '', '']; this.hi = 0;   // the last five scored kinds (a ring)
    this.boosted = false; this.roofT = 0; this.landK = '';
    this.airT = 0; this.hang = 0; this.diveT = 9; this.ccCool = 0; this.ccClear = 1; this.ccFrame = 0;
    this.lx = 0; this.lz = 0; this.lastMode = null; this.T = 0; this.lastK = '';
    this.at = {}; this.cnt = {}; for (const k in MOVES) { this.at[k] = -9; this.cnt[k] = 0; }   // when each move last counted, how often this streak
    this.ui = null;
    try { this.ui = new Meter(this); } catch (e) { console.warn('sky streak meter', e); }
    const H = game.gadgets;
    if (H) H.onMove = (k, a) => { try { this.heard(k, a); } catch (e) { console.warn('sky streak', e); } };
    bus.on('move', (e) => { if (e.planet) return; if (e.k === 'bonk' || e.k === 'crash') return this.crash(); const k = FROM_MOVE[e.k]; if (k && this.open() && !(H && H.suit.on && H.air.mode)) this.add(k); });
    try { if (game.passport && game.passport.add) game.passport.add(SECTION(this)); } catch (e) { console.warn('sky streak passport', e); }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  day() { try { return this.g.passport.day(); } catch { return new Date().toISOString().slice(0, 10); } }
  get H() { return this.g.gadgets; }
  // can a combo run right now? (out in the open, nothing timed going on)
  open() {
    const g = this.g, H = this.H, f = g.fun;
    if (!H || g.state !== 'play') return false;
    if ((g.interiors && g.interiors.inside) || g.indoors || H.cannon.busy) return false;
    if (f && f.busy && f.busy()) return false;                      // a race, disc golf, a song, a timed quest
    if (g.activities.pp || g.activities.chimeUI ) return false;
    const m = H.suit.on && H.air.mode; if (!m) return true;
    return m !== 'ball' && m !== 'guided' && m !== 'paraG' && m !== 'para' && m !== 'hidden' && m !== 'puppet' && m !== 'splat';
  }
  // ------------------------------------------------------------------ moves
  heard(kind, arg) {
    if (!this.open()) return;
    const A = this.H.air;
    if (kind === 'swing' && this.diveT < 0.5 && A.vel.y < -14) kind = 'dive';   // caught out of a dive
    if (kind === 'flip' && arg && arg.axis) { const f = FLIPS[arg.axis.x ? 'x' : arg.axis.z ? 'z' : 'y']; return this.add('flip', f[0], f[1]); }
    if (MOVES[kind]) this.add(kind);
  }
  add(kind, name, pts) {
    const M = MOVES[kind]; if (!M) return;
    if (this.st !== 'off' && ((M.link && this.lastK === kind) || (M.cd && this.T - this.at[kind] < M.cd))) return;
    if (this.st === 'off') this.begin();
    else if (this.st === 'roof') { this.st = 'live'; if (kind !== 'touch') this.add('touch'); }   // off the roof again before it banked
    if (GROUND[kind]) this.free = true;
    const H = this.hist, h = this.hi, over = M.auto && [1, 2, 3].every((i) => H[(h + 5 - i) % 5] === kind);   // (what goes on without you, a fourth time in a row, still scores a little but keeps nothing going)
    let p = pts ?? M.pts, ch = LINK, fresh = false;
    if (!M.link) {
      let rep = 0;
      for (let i = 0; i < 5; i++) if (this.hist[i] === kind) rep++;
      if (!M.own) p = Math.round(p * DECAY[Math.min(rep, DECAY.length - 1)]);
      const c = ++this.cnt[kind]; ch = 1 / c; fresh = c === 1;
      this.hist[this.hi] = kind; this.hi = (this.hi + 1) % 5;
    }
    this.n++; this.base += p; this.charge += ch; this.lastK = kind; this.at[kind] = this.T;
    const m0 = this.mult;
    while (this.mult < LEVELS.length && this.charge >= LEVELS[this.mult]) this.mult++;
    if (!over) { this.win = WINDOW(this.mult); this.left = this.win; }
    if (this.ui) this.ui.move(name || M.name, p, this.mult > m0, fresh || M.link);
  }
  begin() {
    const H = this.H;
    this.st = 'live'; this.n = 0; this.base = 0; this.charge = 0; this.mult = 1; this.win = WINDOW(1); this.left = this.win;
    for (let i = 0; i < 5; i++) this.hist[i] = ''; this.hi = 0; this.lastK = '';
    for (const k in this.cnt) this.cnt[k] = 0;
    this.boosted = !!H.suit.boosted; this.free = false; this.roofT = 0; this.landK = '';
  }
  score() { return Math.round(this.base * this.mult); }
  // ------------------------------------------------------------------ endings
  // a crash (a wall, headlong): half of it is gone, the rest banks. A single move was never a combo: that ends quietly
  crash() { if (this.st === 'off') return; this.bank('crash'); }
  // ended by something else (a race, a door, a teleport, the suit changing): no cue at all
  cancel() { this.st = 'off'; if (this.ui) this.ui.hide(); }
  bank(how = '') {
    const g = this.g, H = this.H, A = H.air, s = this.s, up = how === 'roof', suit = up && !this.free, at = H.suit.on && A.mode ? { x: A.com.x, y: A.com.y - COM, z: A.com.z } : g.player.pos;
    this.st = 'off';
    if (this.n < 2) { if (this.ui) this.ui.hide(); return; }
    if (how === 'crash') { s.drops++; this.base = Math.round(this.base / 2); } else if (up) this.base = Math.round(this.base * ROOF);
    const score = this.score(), mult = this.mult, boosted = suit && this.boosted, key = !suit ? 'free' : boosted ? 'boost' : 'reg', kinds = Object.keys(this.cnt).filter(k => this.cnt[k] > 0).length;
    // the roof: a building's own name when it's one to show, else the named place it's in
    let roof = '', h = 0;
    try {
      const [fh, b] = up ? A.floorAt(at.x, at.z, at.y + 0.5) : [0, null]; h = fh;
      const places = g.hud.places, nm = b && b.name;
      if (nm && (CAMPUSY.test(nm) || places.some(p => p.name === nm))) roof = nm;
    } catch { /* no name */ }
    const prev = s.best[key], best = !prev || score > prev.s;
    if (best) s.best[key] = { s: score, m: mult, roof, h: Math.round(h), day: this.day() };
    s.mult = Math.max(s.mult, mult); s.banked++; s.total += score;
    if (roof) s.roofs[roof] = (s.roofs[roof] || 0) + 1;
    const b = { score, mult, boosted, suit: H.suit.on, kinds, hero: up && this.landK === 'hero' };
    const stamps = STAMPS.filter(t => !s.ms[t.id] && t.test(b, s));
    for (const t of stamps) s.ms[t.id] = this.day();
    this.save();
    const acorns = pay(score, mult, boosted) + (best && prev ? BEST_BONUS : 0) + stamps.reduce((a, t) => a + t.acorns, 0);
    bus.emit('streak', { phase: 'bank', score, mult });
    if (best) bus.emit('streak', { phase: 'best', score, mult });
    if (this.ui) this.ui.banked(score, mult, acorns, best ? (prev ? 'best' : 'first') : '', roof, s.mult < 2, how);
    // a gold ring on the roof and a few sparks; the acorns land a moment later, under the meter's flash
    try {
      const { x, y, z } = at;
      H.fx.ring(x, y + 0.06, z, 4 + Math.min(6, mult), 0.55, '#ffd28a');
      for (let i = 0; i < 10 + mult * 3; i++) H.fx.puff('spark', x, y + 0.3 + Math.random() * 1.2, z, { speed: 3.2, up: 0.8, color: i % 3 ? '#ffd28a' : '#ff8a3d' });
    } catch { /* no fx */ }
    const f = g.fun;
    if (f && acorns > 0) setTimeout(() => { try { f.award(acorns, `Combo ×${mult}`, { noFx: true }); } catch { /* no acorns */ } }, 650);
    if (this.onBank) this.onBank({ score, mult, how, x: at.x, y: at.y, z: at.z });
    if (stamps.length) setTimeout(() => { try { g.hud.toast('Passport stamp', `Combos: ${stamps.map(t => t.label).join(', ')}.`, 3600, { ambient: true }); } catch { /* no hud */ } }, 1500);
  }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    const g = this.g, H = this.H; if (!H) return;
    if (this.ui) this.ui.update(dt);
    if (g.state !== 'play') return;     // (paused: the clock stops too)
    this.T += dt;
    const A = H.air, m = H.suit.on ? A.mode : null, P = g.player.pos;
    // things that end it without a word
    const jumped = Math.abs(P.x - this.lx) + Math.abs(P.z - this.lz) > 30; this.lx = P.x; this.lz = P.z;
    const open = this.open();
    if (this.st !== 'off' && (!open || jumped)) { if (m === 'splat') this.crash(); else this.cancel(); this.lastMode = m; return; }
    if (this.st !== 'off' && H.suit.boosted && m) this.boosted = true;
    if (!open && this.ui && this.ui.vis) this.ui.hide();   // (a result still showing when a race or a door takes over)
    // measured here: free flight, dives, close calls
    if (A.diving) this.diveT = 0; else this.diveT += dt;
    if (m === 'air' && open) {
      this.airT += dt;
      if (this.hang < HANG.length && this.airT >= HANG[this.hang]) { if (this.hang === 0) this.add('hang'); else this.add('hang', BIG_AIR[0], BIG_AIR[1]); this.hang++; }
    } else { this.airT = 0; this.hang = 0; }
    this.ccCool -= dt;
    if ((m === 'air' || m === 'swing' || m === 'glide') && (++this.ccFrame & 1) === 0) this.closeCall(A, dt * 2);
    if (this.st === 'off') { this.lastMode = m; return; }
    // the ground, a roof, or the clock running out
    const onRoof = m === 'roof' || (m === 'land' && A.landing && A.landing.roof);
    if (this.st === 'live' && onRoof) {
      this.roofT = 0; this.landK = m === 'land' && A.landing ? A.landing.kind : '';
      if (this.landK === 'hero' || this.landK === 'roll') this.add(this.landK);   // (the landing counts, times the multiplier)
      this.st = 'roof'; if (this.ui) this.ui.landed();
    } else if (this.st === 'roof') {
      if (m === 'roof') { this.roofT += dt; if (this.ui) this.ui.banking(this.roofT / BANK_HOLD); if (this.roofT >= BANK_HOLD) this.bank('roof'); }
      else if (!onRoof) this.add('touch');   // off again before it banked (ran or fell off the edge)
    } else if (this.st === 'live') {
      // the clock runs while you fly; slower on a wall you're climbing (that's work too), not at all mid-landing
      const Pl = g.player, still = !m && Pl.speed < 0.8 && (Pl.onGround || (Pl.boarding && Math.abs(Pl.vy) < 1)) && !(g.toys && g.toys.busy), k = m === 'wall' ? (A.vel.lengthSq() > 4 ? 0.5 : 1) : m === 'land' ? 0 : still ? STILL : 1;
      this.left -= dt * k;
      if (this.left <= 0) this.bank();
      else if (this.ui) this.ui.clock(this.left / this.win);
    }
    this.lastMode = m;
  }
  // a wall within reach to one side (or both) at speed, passing it rather than hitting it. Probes across the way
  // you're moving, at body height: never ahead, so a wall you're about to hit is not a close call
  closeCall(A, dt) {
    if (!this.open()) return;
    const v = A.vel, hs = Math.hypot(v.x, v.z), C = this.H.suit.boosted ? CLOSE.boost : CLOSE.reg, vmin = C[0], reach = C[1];
    if (hs < vmin) { this.ccClear += dt; return; }
    const S = this.H.sky, x = A.com.x, y = A.com.y, z = A.com.z, sx = -v.z / hs, sz = v.x / hs;
    const L = !!S.blockAt(x + sx * reach, z + sz * reach, y), R = !!S.blockAt(x - sx * reach, z - sz * reach, y);
    if (!L && !R) { this.ccClear += dt; return; }
    // scraping along it is not passing it
    const touch = (L && S.blockAt(x + sx * 0.75, z + sz * 0.75, y)) || (R && S.blockAt(x - sx * 0.75, z - sz * 0.75, y));
    if (!touch && this.ccClear > 0.3 && this.ccCool <= 0) { this.add(L && R ? 'needle' : 'close'); this.ccCool = 1.1; }
    this.ccClear = 0;
  }
  // (tests) what a streak looks like right now
  peek() { return { st: this.st, n: this.n, base: this.base, mult: this.mult, charge: +this.charge.toFixed(2), left: +this.left.toFixed(2), score: this.score() }; }
}

// ------------------------------------------------------------------ the passport page
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19c2.5-7 7-11.5 15-14"/><path d="M14.5 4.2 19 5l-1 4.4"/><circle cx="6.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/><path d="M9 20.5h11"/></svg>';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
function SECTION(S) {
  return {
    id: 'streak', title: 'Combos', short: 'Combos', icon: ICON, ink: '#a8325a',
    total: () => STAMPS.length, done: () => STAMPS.filter(t => S.s.ms[t.id]).length,
    view(pp) {
      const s = S.s, R = s.best.reg, B = s.best.boost, F = s.best.free;
      const items = STAMPS.map(t => (s.ms[t.id] ? { done: true, label: t.label, date: s.ms[t.id], big: /^×\d/.test(t.label) ? t.label.split(' ')[0] : '' } : { done: false, label: t.label, sub: t.sub || `+${t.acorns} acorns` }))
        .map(i => (i.big ? { ...i, label: 'combo' } : i));
      const stat = (b, l) => `<div class="pp-stat"><b>${b}</b><span>${l}</span></div>`;
      const roofs = Object.entries(s.roofs).sort((a, b) => b[1] - a[1]);
      const best = R || B, at = R ? R : B;
      const lead = s.banked ? `<div class="pp-stats" style="margin:0 0 14px">${stat(F ? fmt(F.s) : '–', 'Best combo')}${stat(R ? fmt(R.s) : '–', 'Best on a roof')}${B ? stat(fmt(B.s), 'Best Boosted') : ''}${stat(s.mult ? '×' + s.mult : '–', 'Best multiplier')}${stat(fmt(s.banked), 'Combos banked')}</div>`
        : '<div class="pp-p" style="margin:0 0 14px">Do one trick after another: jumps and dives, leaf piles, rail slides, high fives, tricks on the hoverboard, swings in the Illini Suit. Each new kind of trick raises the multiplier. Stop to bank it; crash and you lose half.</div>';
      const extra = (best ? `<div class="pp-p">Best roof: <b>${at.roof ? esc(at.roof) : 'a rooftop'}</b>${at.h ? ` (${at.h} m up)` : ''} · ${fmt(at.s)} at ×${at.m}</div>` : '')
        + (roofs.length ? `<div class="pp-chips">${roofs.slice(0, 10).map(([n, k]) => `<span class="pp-chip on">${esc(n)}${k > 1 ? ` ×${k}` : ''}</span>`).join('')}</div>` : '');
      const gs = pp.g.hud.places.find(p => p.name === 'Green Street');
      return { items: [...items.filter(i => i.done), ...items.filter(i => !i.done)], lead, extra,
        actions: [gs && { label: 'Track the Green Street towers', gold: true, run: () => pp.trackTo('the Green Street towers', gs.x, gs.z) }] };
    },
  };
}
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
