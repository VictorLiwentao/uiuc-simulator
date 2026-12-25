// Something to do wherever you go on campus: heaps of leaves to burst, bike racks and walls to slide along, slacklines to
// bounce on, tricks on the hoverboard (a tap on Space), and people who join in (people.js). What each is worth and how it
// is caught: rules.js; it all counts towards one combo (src/skystreak.js).
//   player.js and onfoot.js ask: slide.on / ride(dt, input) while on a rail, over(y0, input) in the air on foot,
//   tap(dt, input, ax, ay) / popped(dt, hoverY) / flips(player) on the board
import { Slide, Cells, catchRail, onSlack, rails, slacks, G, S, B, TAP, TRICKS, TRICK_KIND, trickOf } from './rules.js';
import { Leaves } from './leaves.js';
import { Slacks } from './slack.js';
import { People } from './people.js';
import { Disc } from './disc.js';
import { Meets } from './meets.js';
import { PlaySound } from './sound.js';
import { Turf } from './turf.js';
import { Sky } from './sky.js';
import { flipPose, flipEnd } from './flips.js';
import { poseBoard, resetBoardPose, BOARD } from '../player.js';
import { bus } from '../bus.js';

const EDGE = { speed: 0.2, size: 0.26, life: 0.42, rise: 0.3, color: '#ffe39a' }, BAND = { speed: 0.3, size: 0.46, life: 0.6, rise: 0.5, color: '#ffd05a' };   // the glint along an edge to slide on, and along a slackline (its band gives a twang too)
const PENTA = [0, 2, 4, 7, 9], note = (i) => 72 + PENTA[i % 5] + 12 * Math.floor(i / 5), hz = (m) => 440 * Math.pow(2, (m - 69) / 12), TAU = Math.PI * 2, ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export class Toys {
  constructor(game) {
    this.g = game; const P = this.P = game.player; P.toys = this; this.slide = new Slide(); this.rails = new Cells(rails, true); this.lines = new Cells(slacks, true);
    this.leaves = new Leaves(game, game.quality && game.quality.key === 'low'); this.slack = new Slacks(game); this.people = new People(game, this); this.disc = new Disc(game, this); this.turf = new Turf(this); this.sky = new Sky(game, this); this.meets = new Meets(game, this);
    this.held = -1; this.trick = null; this.nth = 0; this.pop = 0; this.bounce = 0; this.bounceT = 0; this.x = P.pos.x; this.z = P.pos.z; this.y = 0; this.spark = 0; this.carveT = 0; this.high = 0; this.highT = 0; this.wetT = 0; this.tilt = 0; this.hintT = 2; this.words = {}; this.wordT = 12; try { this.slid = +localStorage.getItem('uiuc.slides') || 0; this.sprung = +localStorage.getItem('uiuc.springs') || 0; } catch { this.slid = this.sprung = 0; }
    bus.on('move', (e) => { if (!e.planet && e.k === 'stompland') this.stomped = 0.2; });
  }
  get sfx() { const f = this.g.fun; return f && f.sfx; }
  get snd() { return this._snd || (this.sfx ? (this._snd = new PlaySound(this.sfx)) : null); }
  get fx() { const H = this.g.gadgets; return H && H.fx; }
  get mid() { const s = this.g.streak; return !!(this.meets.on || this.sky.on || (s && s.st !== 'off' && s.n > 1)); }   // in the middle of something
  // (nothing here while something timed runs, or indoors; the board's tricks go on in a free roam only, too)
  get open() { const g = this.g, f = g.fun; return g.state === 'play' && !g.indoors && !(g.interiors && g.interiors.inside) && !(f && f.busy && f.busy()) && !(g.gadgets && g.gadgets.cannon.busy); }
  get busy() { return !!this.slide.on || !!this.trick; }
  add(k, name, pts) { const s = this.g.streak; if (s && s.open()) s.add(k, name, pts); }
  // ---------------------------------------------------------------- along a rail
  // on foot, in the air: is there an edge to land on, or a slackline?
  over(y0, input) {
    const P = this.P, m = P.foot.m; if (this.slide.cool > 0 || !this.open || (this.g.gadgets && this.g.gadgets.suit.on && this.g.gadgets.air.mode)) return;
    if (m.vy < 0) { const s = onSlack(this.lines, P.pos.x, y0, P.pos.y, P.pos.z); if (s) return this.spring(s, input); }
    if (m.mode === 'stomp' || m.mode === 'flip' || m.t < 0.08) return;
    const v = Math.max(0, P.speed), c = catchRail(this.rails, P.pos.x, P.pos.y, P.pos.z, Math.sin(P.facing) * v, m.vy, -Math.cos(P.facing) * v, { air: true }); if (c) this.getOn(c, v, G.foot);
  }
  getOn(c, v, k) {
    const P = this.P, r = c.r; this.slide.start(c, v, k); this.tilt = 0; this.tick = -1; this.stage = 0; this.from = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; this.trickEnd();
    this.add('slide', r.rack ? 'Rack Slide' : 'Wall Slide'); this.slid++; try { localStorage.setItem('uiuc.slides', this.slid); } catch { /* private mode */ } const s = this.snd; if (s) s.rail(!!r.rack);
  }
  // one frame on it: true while it lasts
  ride(dt, input) {
    const P = this.P, D = this.slide, o = D.on, r = o.r, k = D.k, board = P.boarding, on = D.step(dt), press = input.wasPressed('Space'), stun = P.stun > 0, [ax] = input.axis();
    const e = ease(D.t / 0.09), F = this.from, lift = board ? 0.16 : 0.02, f = D.facing;
    P.pos.set(F.x + (D.x - F.x) * e, F.y + (r.y + lift - F.y) * e, F.z + (D.z - F.z) * e); P.facing += Math.atan2(Math.sin(f - P.facing), Math.cos(f - P.facing)) * Math.min(1, dt * 18); P.speed = D.v; P.vy = 0; P.onGround = false; P.sitting = false;
    // the look: side on, knees bent, arms out, wobbling
    P.obj.position.copy(P.pos); P.obj.rotation.y = Math.PI - P.facing; P.leanG.rotation.set(0, 0, 0); P.leanG.position.set(0, 0, 0);
    this.tilt += (Math.sin(D.t * 7.3) * 0.09 + ax * 0.16 - this.tilt) * Math.min(1, dt * 8); P.leanG.rotation.z = this.tilt; if (board) { P.leanG.rotation.y = 1.2 * e; if (P._emit) P.obj.updateMatrixWorld(true); }
    poseBoard(P.char, { t: P.t * 2.2, crouch: 0.62 + 0.12 * Math.sin(D.t * 9), lean: this.tilt * 1.6, accel: 0, boost: 0 }); P.camY = P.pos.y; if (board) { P.floorY = 0; P.alt = P.pos.y; P.trail.update(dt, P._emit, 0); }
    // what it does: sparks, a note a hoop up the scale, points by the metre
    const X = this.fx, s = this.snd; if (X && (this.spark -= dt) <= 0) { this.spark = 0.022; for (let i = 0; i < 2; i++) X.puff('spark', D.x - Math.sin(f) * 0.2, r.y + 0.03, D.z + Math.cos(f) * 0.2, { vx: -Math.sin(f) * (2 + Math.random() * 3), vy: 1 + Math.random() * 2, vz: Math.cos(f) * (2 + Math.random() * 3), speed: 1.4, size: 0.13, life: 0.32, color: r.rack ? (Math.random() < 0.5 ? '#ffd890' : '#fff3cf') : '#ffb45c' }); }
    const t = Math.floor(D.len / 0.9); if (s && t !== this.tick) { this.tick = t; s.along(t, !!r.rack); }
    if (D.len > [6, 12, 20, 1e9][this.stage]) { this.add('slide', `${['Long', 'Longer', 'Endless'][this.stage]} Slide`, [60, 120, 200][this.stage]); this.stage++; }
    if (on && !press && !stun) return true;
    // off it: a hop, higher with Jump; the stick says which way
    const V = Math.min(D.v, k.max), up = press ? k.hop : k.off; D.stop(); P.speed = V; P.facing += ax * 0.5; P.leanG.rotation.set(0, 0, 0); P.vy = up; if (s) s.off(); if (X) X.burst('spark', P.pos.x, P.pos.y + 0.1, P.pos.z, 8, { speed: 3, size: 0.16, color: '#ffe2a0' });
    if (board) { P.bvel.set(Math.sin(P.facing) * V, 0, -Math.cos(P.facing) * V); this.pop = 1; if (press) this.start(input); }
    else { resetBoardPose(P.char); const m = P.foot.m; m.reset(); m.launch(up, press ? 2 : 1); P.foot.pose.reset(); P.foot.grounded = false; P.foot.wall = null; }
    return false;
  }
  // a slackline throws you up, higher each time in a row
  spring(s, input) {
    const P = this.P, m = P.foot.m, hold = input.keys.has('Space'); this.bounce = this.bounceT > 0 ? Math.min(2, this.bounce + 1) : 0; this.bounceT = 1.9; P.pos.y = s.y; const v = S.v[this.bounce] * (hold ? S.hold : 1); m.launch(v, this.bounce === 2 ? 2 : 1); P.onGround = false; P.foot.pose.jumped('jump2');
    if (!this.sprung) { this.sprung = 1; try { localStorage.setItem('uiuc.springs', 1); } catch { /* private mode */ } }
    this.slack.press(s.r.i, s.s, 4 + v * 0.35); this.add('slack', ['Slackline', 'Double Bounce', 'Slackline Flip'][this.bounce], [100, 140, 190][this.bounce]);
    const f = this.snd; if (f) f.spring(this.bounce);
    if (this.fx) this.fx.burst('spark', P.pos.x, P.pos.y, P.pos.z, 8, { speed: 2.4, size: 0.16, color: '#ffb066' });
  }
  // ---------------------------------------------------------------- the board
  // Space on the board: true while it means "climb". Let go of it sooner than TAP and it was a trick
  tap(dt, input, ax, ay) {
    const down = input.keys.has('Space'); if (input.wasPressed('Space')) this.held = 0;
    if (this.held >= 0) { this.held += dt; if (!down) { if (this.held <= TAP && this.open) this.start(input, ax, ay); this.held = -1; } }
    // coming along an edge, low
    const P = this.P; if (!this.slide.on && this.slide.cool <= 0 && this.open && !down) { const v = Math.hypot(P.bvel.x, P.bvel.z); if (v > 3.5) { const c = catchRail(this.rails, P.pos.x, P.pos.y - 0.25, P.pos.z, P.bvel.x, Math.min(P.vy, 3), P.bvel.z, { air: !!this.trick || this.pop > 0 }); if (c) this.getOn(c, v, G.board); } }
    return down;
  }
  start(input, ax, ay) {
    if (ax === undefined) [ax, ay] = input.axis(); const P = this.P, id = trickOf(ax, ay, input.isSprint(), this.nth++), T = TRICKS[id]; if (this.trick) this.trickEnd(true);
    this.trick = { id, T, t: 0 }; const low = P.alt === undefined || P.alt < BOARD.ge; P.vy = Math.max(P.vy, low ? B.pop : B.high); this.pop = 1; this.low = low; if (P.landTo) P.landTo = null;
    const s = this.snd; if (s) s.pop(T.dur);
    if (low && this.fx) this.fx.dust(P.pos.x, P.floorY || 0, P.pos.z, 0.12);
  }
  // thrown up by a trick: true while the throw has the say over height
  popped(dt, hoverY) {
    if (!this.pop) return false; const P = this.P; P.vy -= B.g * dt; const down = P.vy < 0 && (this.low ? P.pos.y + P.vy * dt < hoverY + 0.25 : P.vy < -1.5); if (!down) return true;
    this.pop = 0; if (this.low) { const s = this.snd; if (s) s.land(); if (this.fx) { this.fx.dust(P.pos.x, P.floorY || 0, P.pos.z, 0.2); this.fx.ring(P.pos.x, (P.floorY || 0) + 0.08, P.pos.z, 1.8, 0.35, '#9fe8ff'); } P.speed = Math.min(BOARD.boost, P.speed + 3); }
    return false;
  }
  trickEnd() { const T = this.trick; if (!T) return; this.trick = null; flipEnd(this.P); }
  flips(P) { flipPose(this.trick, P); }   // (how the board and the body turn, after the pose is set)
  // ---------------------------------------------------------------- every frame
  update(dt) {
    const g = this.g, P = this.P, x = P.pos.x, z = P.pos.z, y = P.pos.y; if (g.state !== 'play' || g.indoors) { if (g.indoors) this.leaves.hide(); if (g.indoors || g.state === 'chimes') { this.meets.update(dt, false); if (this.sky.on) this.sky.end(); } this.x = x; this.z = z; if (this.slide.on) this.slide.stop(); return; }
    this.slide.cool = Math.max(0, this.slide.cool - dt); this.bounceT = Math.max(0, this.bounceT - dt); this.stomped = Math.max(0, (this.stomped || 0) - dt);
    if (this.slide.on && Math.hypot(x - this.slide.x, z - this.slide.z) > 6) { this.slide.stop(); P.leanG.rotation.set(0, 0, 0); if (!P.boarding) resetBoardPose(P.char); }
    if (!P.boarding && (this.trick || this.pop)) { this.trickEnd(); this.pop = 0; }
    const T = this.trick; if (T) { T.t += dt; if (T.t >= T.T.dur) { this.trickEnd(); this.add(TRICK_KIND[T.id], T.T.name, T.T.pts); if (this.fx) this.fx.burst('spark', x, y + 0.1, z, 10, { speed: 3, size: 0.18, color: '#9fe8ff' }); } }
    this.leaves.update(dt, x, z); this.slack.update(dt); const open = this.open, dx = x - this.x, dz = z - this.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3), far = v > 90;
    if (open && !far) {
      const feet = P.boarding ? y - 0.45 : y; if (v > 1.2 || this.stomped > 0) { const o = this.leaves.hit(this.x, this.z, x, z, feet); if (o) this.leaf(o, dx / Math.max(dt, 1e-3), dz / Math.max(dt, 1e-3), v); }
      if (P.boarding) this.board(dt, v, x, y, z); else { this.high = 0; this.carveT = 0; }
    }
    if ((this.slid < 6 || !this.sprung) && open && !this.slide.on && y < 3) this.shine(dt, x, z);
    this.people.update(dt, open && !far); this.meets.update(dt, open && !far); this.turf.update(dt); this.disc.update(dt); if (!far) this.sky.update(dt, dx / Math.max(dt, 1e-3), dz / Math.max(dt, 1e-3)); if (g.streak && !g.streak.onBank) g.streak.onBank = (b) => { this.people.bank(b); b.place = this.turf.bank(b); if (this.banked) this.banked(b); }; this.x = x; this.z = z;
  }
  // the word for a toy as it glints beside you: until you have done it once, twice a visit at the most, a while apart
  word(k, title, text, o) { const n = this.words[k] || 0; if (n > 1 || this.wordT > 0) return; this.words[k] = n + 1; this.wordT = 45; const P = this.P.pos; this.g.hud.toast(title, text, 3800, { ambient: true, here: () => Math.hypot(P.x - o.x0, P.z - o.z0) < 16 + o.l }); }
  // until you have slid a few times (and been thrown up once): a glint runs along the edge, or the band, nearest to you, now and then
  shine(dt, x, z) {
    this.wordT -= dt; if (!this.glint) { if ((this.hintT -= dt) > 0) return; this.hintT = 1.6; let best = null, bd = 15, band = false; const look = (r) => { const s = Math.max(0, Math.min(r.l, (x - r.x0) * r.dx + (z - r.z0) * r.dz)), d = Math.hypot(r.x0 + r.dx * s - x, r.z0 + r.dz * s - z); if (d < bd) { bd = d; best = r; return true; } return false; }; if (this.slid < 6) this.rails.near(x, z, 15, look); if (!this.sprung) this.lines.near(x, z, 15, (r) => { if (look(r)) band = true; }); if (!best) return; this.glint = { r: best, s: 0, band }; if (band) this.slack.press(best.i, best.l * 0.5, 2.6);
      if (bd < 9 && !this.P.riding && !this.P.boarding) { if (band) this.word('slack', 'A slackline', 'Jump on it, and keep bouncing.', best); else if (!this.slid) this.word('rail', 'See that edge shine?', 'Run and jump onto it. You slide along.', best); } return; }
    const G1 = this.glint, r = G1.r, a = G1.s; G1.s += dt * Math.max(9, r.l * 1.1); const X = this.fx; if (X) for (let s = Math.ceil(a / 0.35) * 0.35; s < Math.min(G1.s, r.l); s += 0.35) X.puff('spark', r.x0 + r.dx * s, r.y + 0.05, r.z0 + r.dz * s, G1.band ? BAND : EDGE); if (G1.s > r.l) this.glint = null;
  }
  leaf(o, vx, vz, v) {
    const P = this.P, m = P.foot.m, big = this.stomped > 0 || (!P.boarding && !P.riding && (m.mode === 'dive' || m.mode === 'slide' || m.mode === 'leap')) || v > 12, k = Math.min(1.9, 0.45 + v * 0.085) * (big ? 1.25 : 1), l = Math.hypot(vx, vz) || 1; this.leaves.burst(o, vx / l * k, vz / l * k); const snow = this.leaves.g.weather && this.g.surface.kind(o.x, o.z) === 'snow';
    this.add('leaf', big ? 'Leaf Cannonball' : 'Leaf Burst', big ? 120 : 70);
    const s = this.snd; if (s) s.leaves(big);
    if (this.fx && (big || snow)) this.fx.dust(o.x, this.leaves.y(o), o.z, big ? 0.35 : 0.15, snow ? '#eef3fb' : '#a08a5a'); if (g0(this.g)) this.g.activities.squirrels.scare(o.x, o.z, 7);
  }
  board(dt, v, x, y, z) {
    const P = this.P, alt = P.alt || 0; // a long lean at speed; a dive from up high, caught low; skimming the water
    if (Math.abs(P.leaner.a) > 0.3 && v > 10 && alt < 4) { this.carveT += dt; if (this.carveT > 0.75) { this.carveT = -0.6; this.add('carve'); } } else this.carveT = Math.max(0, this.carveT - dt * 2);
    this.highT += dt; if (y > this.high || this.highT > 5) { this.high = y; this.highT = 0; } if (alt < 1.4 && this.high - y > 12 && v > 4) { this.high = y; this.add('drop'); if (this.fx) this.fx.ring(x, P.floorY + 0.1, z, 7, 0.5, '#9fe8ff'); if (this.sfx) this.sfx.whoosh(); }
    if (alt < 1.5 && v > 9 && this.wet(x, z)) { this.wetT += dt; if (this.fx && Math.random() < dt * 60) this.fx.puff('dust', x, 0.15, z, { speed: 2.4, up: 0.9, size: 0.5, life: 0.5, alpha: 0.6, color: '#e6f3ff', rise: -5 }); if (this.wetT > 0.35) { this.wetT = -9; this.add('skim'); if (this.sfx) this.sfx.noise(0, 0.6, 1800, 4200, 0.09, 'bandpass', 0.8); } } else if (this.wetT > 0 || v < 4) this.wetT = 0; else this.wetT = Math.min(0, this.wetT + dt);
  }
  wet(x, z) { let w = false; this.g.collision.near(x, z, (p) => { if (p.water && x > p.minx && x < p.maxx && z > p.minz && z < p.maxz && this.g.collision.constructor.pip(x, z, p.outer)) w = true; }); return w; }
}
const g0 = (g) => g.activities && g.activities.squirrels && g.activities.squirrels.scare;
