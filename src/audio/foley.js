// The sounds of what is really happening: reads the player and the campus every frame (read) and turns them into
// levels, rates and single sounds (play). The two halves are apart so that tools/sound-check.mjs can play scenes from
// a script. All levels are LUFS with the effects slider where it starts (mixer.js); recordings come from bank.js, and
// where one is not here yet the old synthesised sound in acts/audio.js or gadgets/audio.js is heard instead.
import { bus } from '../bus.js';
import { DIP, STEPS, ONE } from './mixer.js';
import { Loop } from './bank.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, u) => a + (b - a) * clamp(u, 0, 1), rnd = Math.random;
const HARD = { street: 1, path: 1, paved: 1, hall: 1, wood: 1, tunnel: 1 };
const WHEEL = 2 * Math.PI * 0.34, PAWLS = 18;        // metres a turn, clicks a turn of the rear hub
const TICKS = Array.from({ length: 13 }, (_, i) => 5 * Math.pow(1.32, i));   // clicks a second in each prepared loop: close enough that a click hardly changes pitch
const STEP = { paved: 'paved', path: 'paved', tunnel: 'paved', street: 'street', grass: 'grass', snow: 'snow', wood: 'wood', hall: 'hall', gravel: 'gravel' };
export const GROUND = { grass: 'grass', brick: 'paved', stone: 'hall', plastic: 'wood' };   // what the little planets are made of
const LIGHT = 3.2;                                   // m/s: a drop of half a metre
const CARS = 3, HEAR = 60;                           // cars heard at once, metres

export const blank = () => ({ on: true, mode: 'foot', v: 0, vy: 0, pedal: false, ground: true, gy: 0, surf: 'path', inside: false, under: false, rain: 0, snow: 0, wind: 0, day: 1,
  air: 0, airMode: '', belly: false, scrape: false, x: 0, y: 0, z: 0, yaw: 0, people: 0, crowd: 0, fountain: 1e9, fpan: 0, cars: [] });

export class Foley {
  constructor(audio) {
    this.a = audio; this.S = blank(); this.t = 0; this.next = 0; this.L = null; this.slowT = 0; this.v0 = 0; this.vMax = 0; this.gy0 = 0; this.joint = 3; this.tickB = {}; this.slots = [];
    this.landed = -9; this.dueLand = 0; this.foot = 0; this.wasAir = 0; this.wantWet = false; this.brakeT = -9; this.bumpT = -9; this.vyMin = 0; this.offs = [];
    this.offs.push(bus.on('move', (e) => this.move(e)), bus.on('interior', () => this.door()));
  }
  get bank() { return this.a.bank; }
  // ------------------------------------------------------------------ reading the game
  read(game, dt) {
    const S = this.S, P = game.player, H = game.gadgets, W = (game.weather && game.weather.cur) || {}, acts = game.activities;
    S.on = game.state === 'play' && !game.arriving; S.x = P.pos.x; S.y = P.pos.y; S.z = P.pos.z;
    const A = H && H.air, fly = A && A.mode && A.mode !== 'hidden' && A.mode !== 'puppet';
    S.mode = fly ? 'air' : P.boarding ? 'board' : P.riding ? 'bike' : 'foot'; S.airMode = fly ? A.mode : ''; S.air = fly && A.vel ? A.vel.length() : 0;
    S.v = P.speed || 0; S.vy = P.vy || 0; S.ground = !!P.onGround; S.gy = P.gy || 0;
    const ax = game.input ? game.input.axis() : [0, 0]; S.pedal = Math.hypot(ax[0], ax[1]) > 0.05;
    const ik = game.indoors && game.indoors.ik; S.inside = !!ik; S.under = !!(ik && ik.underground);
    S.rain = W.rain || 0; S.snow = W.snow || 0; S.wind = W.wind || 0; S.day = game.env && game.env.state ? clamp((game.env.state.el + 4) / 8, 0, 1) : 1;
    const M = P.foot && P.foot.m; S.scrape = !!(M && M.sliding); S.belly = !!(M && M.mode === 'slide');
    S.yaw = game.rig ? game.rig.yaw : P.facing;
    if ((this.slowT -= dt) > 0) return;
    this.slowT = 0.25;                       // a few times a second: who and what is near
    S.surf = ik ? ik.stepKind || 'hall' : game.surface ? game.surface.kind(S.x, S.z) : 'path';
    const K = acts && acts.traffic && acts.traffic.kinds; let n = 0; S.cars.length = 0;
    if (K && !ik) {
      for (const a of K.ped.agents) if (Math.abs(a.x - S.x) < 26 && Math.abs(a.z - S.z) < 26) n++;
      for (const k of ['car', 'bus', 'bike']) for (const a of K[k].agents) if (!a.parked && a.x != null && Math.abs(a.x - S.x) < HEAR && Math.abs(a.z - S.z) < HEAR) S.cars.push(a);
      S.cars.sort((a, b) => this.dist(a) - this.dist(b)); if (S.cars.length > CARS) S.cars.length = CARS;
    }
    S.people = n + (acts && acts.pp ? 14 : 0);
    const E = game.social && game.social.events; S.crowd = E && E.inside() && /rally|mob/.test(E.cur().k) ? 0.7 : 0;   // a live event with a crowd
    const F = (game.world && game.world.props && game.world.props.fountain) || []; let best = 1e9, bx = 0, bz = 0;
    if (!ik) for (const p of F) { const d = Math.hypot(p[0] / 10 - S.x, p[1] / 10 - S.z, S.y); if (d < best) { best = d; bx = p[0] / 10; bz = p[1] / 10; } }
    S.fountain = best; S.fpan = best < 60 ? this.pan(bx, bz) : 0;
  }
  dist(a) { const S = this.S; return Math.hypot(a.x - S.x, a.z - S.z, S.y); }
  pan(x, z) { const S = this.S, dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz) || 1; return 0.8 * ((dx * Math.cos(S.yaw) + dz * Math.sin(S.yaw)) / d) * clamp(d / 6, 0, 1); }

  // ------------------------------------------------------------------ playing it
  update(dt) {
    const a = this.a, c = a.ctx, S = this.S; if (!c || !a.mix || c.state !== 'running') return;
    this.t += dt; const M = a.mix, B = this.bank, now = this.t;
    if (!this.L) this.make();
    // things that happen in one frame
    if (this.dueLand) { const h = this.dueLand; this.dueLand = 0; if (now - this.landed > 0.15) this.land(h, S.surf, 0); }
    this.vyMin = S.ground ? 0 : Math.min(this.vyMin, S.vy);
    if (S.on && S.mode === 'bike') this.bikeHits(dt);
    this.gy0 += (S.gy - this.gy0) * Math.min(1, dt * 30);
    if ((this.next -= dt) > 0) return;
    const step = 0.05 - this.next; this.next = 0.05;                     // the rest: twenty times a second
    const L = this.L, on = S.on, bike = on && S.mode === 'bike' && S.ground, k = S.v / 11, hard = !!HARD[S.surf];
    const dv = (S.v - this.v0) / Math.max(step, 1e-3); this.v0 = S.v;
    this.vMax = Math.max(S.v, this.vMax - step * 3);
    // the bike: tyres by speed and surface, the chain while pedalling, the hub's clicks while rolling free
    const roll = bike && S.v > 0.4, tyre = -31.8 + 6.8 * Math.pow(clamp(k, 0, 1.4), 0.7);
    L.tyre.set(roll && hard ? tyre + (S.surf === 'street' ? 1 : 0) : null, 0.72 + 0.34 * k, 1400 + 5200 * k);
    L.soft.set(roll && !hard ? tyre + 1 : on && S.belly ? -27.5 + clamp(S.v, 0, 14) * 0.45 : null, 0.7 + 0.35 * k, 1200 + 4200 * k);
    L.chain.set(roll && S.pedal ? -28 - 0.5 * k : null, 0.78 + 0.3 * k, 7000);
    this.freewheel(roll && !S.pedal ? S.v / WHEEL * PAWLS : 0, -27.5 + 2 * k);
    if (bike && dv < -4 && !S.pedal && this.vMax > 6 && S.v < this.vMax * 0.62 && S.v > 1.5 && now - this.brakeT > 2) { this.brakeT = now; B.hit('brake', M.move, hard ? -29 : -34, { rate: 0.9 + 0.2 * k, dur: S.v / 6 }); }
    // the wind of your own speed, over the bike, the board, a run, a fall
    const wv = !on || S.inside ? 0 : S.mode === 'bike' ? S.v : S.mode === 'board' ? S.v * 0.8 : S.mode === 'air' ? 0 : S.ground ? S.v * 0.5 : Math.abs(S.vy);
    const windy = on && !S.inside ? Math.max(S.wind > 0.25 ? S.wind : 0, this.gust || 0) : 0;
    L.wind.set(wv > 4 || windy > 0.3 ? Math.max(wv > 4 ? -47 + 19 * Math.pow(clamp(wv / 22, 0, 1.3), 0.6) : -99, windy > 0.3 ? -44 + 12 * windy : -99) : null, 0.8 + clamp(wv / 40, 0, 0.6), 500 + wv * 160 + windy * 700);
    const fly = on && S.mode === 'air' ? clamp(S.air / 50, 0, 1.2) : 0;     // (the suit's own wind comes from gadgets/audio.js; this is its cloth)
    L.cloth.set(fly > 0.15 ? -41 + 14 * fly : on && S.belly ? -30 : on && S.scrape ? -29 : null, 0.9 + fly * 0.5, 4000);
    this.traffic(step, on);
    // the campus around you: indoors only through the walls
    const out = !S.inside && !S.under, far = S.inside ? 900 : 0, high = clamp(1 - S.y / 60, 0, 1);
    L.people.set(on && S.people > 1 && out ? Math.min(-33, -47 + 4.2 * Math.log2(S.people)) - (1 - high) * 14 : S.crowd ? -30 : null, 1, far, 0, 0.8);
    L.leaves.set(on && out && S.snow < 0.3 ? -49 + 13 * S.wind - (1 - high) * 6 : null, 0.9 + 0.25 * S.wind, 0, 0, 0.8);
    L.fountain.set(on && out && S.fountain < 45 ? -27 - 18 * Math.log10(Math.max(1, S.fountain / 3)) : null, 1, 9000 - 120 * Math.min(45, S.fountain), S.fpan, 0.3);
    L.cheer.set(on && S.crowd ? -34 + 6 * S.crowd : null, 1, out ? 0 : 1200, 0, 0.8);
    L.room.set(on && S.inside ? S.under ? -44 : -50 : null, 0.6, 420, 0, 0.8);
    // and the score makes room for what you are doing
    M.focus(!on ? 0 : S.mode === 'bike' ? lerp(DIP.still, DIP.bike, S.v / 5) : S.mode === 'board' ? lerp(DIP.walk, DIP.board, S.v / 8) : S.mode === 'air' ? lerp(DIP.walk, DIP.air, S.air / 14)
      : S.belly || S.scrape ? DIP.belly : S.v > 4.5 ? DIP.run : S.v > 0.6 ? DIP.walk + (S.inside ? 1 : 0) : S.inside ? DIP.inside : DIP.still);
  }
  make() {
    const M = this.a.mix, B = this.bank, L = (n, b, o) => new Loop(B, n, M[b], o);
    this.L = { tyre: L('tyre', 'move'), soft: L('tyreSoft', 'move'), chain: L('chain', 'move'), wind: L('air', 'move'), cloth: L('cloth', 'move'),
      people: L('people', 'world'), leaves: L('leaves', 'world'), fountain: L('fountain', 'world'), cheer: L('cheer', 'world'), room: L('air', 'world') };
    this.wheel = TICKS.map((d) => L('', 'move', { make: () => this.ticks(d) }));
    for (let i = 0; i < CARS; i++) this.slots.push({ who: null, car: L('car', 'world'), bus: L('bus', 'world'), bike: L('tyre', 'world'), d: 0, vr: 0, stop: false });
  }
  // the hub at d clicks a second: single recorded clicks set in a row, each a little different, in a loop with no seam
  ticks(d) {
    const B = this.bank; if (this.tickB[d]) return this.tickB[d]; if (!B.has('move')) return null;
    const c = B.c, sr = B.get('tick0').buf.sampleRate, n = Math.max(8, Math.round(d * 0.8)), len = Math.floor(sr * n / d), b = c.createBuffer(1, len, sr), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const s = B.take('tick').buf.getChannelData(0), at = Math.floor((i + (rnd() - 0.5) * 0.06 + 1) * sr / d), g = 0.75 + rnd() * 0.25; for (let k = 0; k < s.length; k++) x[(at + k) % len] += s[k] * g; }
    let e = 0; for (let k = 0; k < len; k++) e += x[k] * x[k];
    return (this.tickB[d] = { buf: b, ls: 0, le: len / sr, lufs: 3.3 + 10 * Math.log10(2 * e / len + 1e-9) });   // (so bright a sound weighs 4 dB more)
  }
  freewheel(rate, lufs) {
    let i = 0; while (i < TICKS.length - 1 && rate > Math.sqrt(TICKS[i] * TICKS[i + 1])) i++;
    this.wheel.forEach((L, k) => L.set(rate > 2 && k === i ? lufs : null, clamp(rate / TICKS[k], 0.5, 2), 11000, 0, 0.03));
  }
  // kerbs, and the joints between the slabs of a walk
  bikeHits(dt) {
    const S = this.S, B = this.bank, M = this.a.mix, d = Math.abs(S.gy - this.gy0);
    if (d > 0.045 && S.v > 1.5 && this.t - this.bumpT > 0.16) { this.bumpT = this.t; const k = clamp(d / 0.12, 0.3, 1) * clamp(S.v / 9, 0.35, 1.2); B.hit('bump', M.move, -34 + 11 * k, { rate: 0.95 + 0.15 * k }); }
    if (S.ground && S.v > 2 && (S.surf === 'path' || S.surf === 'paved') && (this.joint -= S.v * dt) < 0) { this.joint = 4.5 + rnd() * 3; B.hit('bump', M.move, -40 + 4 * S.v / 11, { rate: 1.25, lp: 900 }); }
  }
  traffic(dt, on) {
    const S = this.S, cars = on && !S.inside ? S.cars : [];
    for (const s of this.slots) if (s.who && !cars.includes(s.who)) s.who = null;
    for (const a of cars) if (!this.slots.some(s => s.who === a)) { const s = this.slots.find(s => !s.who); if (s) { s.who = a; s.d = this.dist(a); s.vr = 0; s.stop = a.stop > 0; } }
    for (const s of this.slots) {
      const a = s.who; if (!a) { s.car.set(null, 1, 0, 0, 0.25); s.bus.set(null, 1, 0, 0, 0.25); s.bike.set(null, 1, 0, 0, 0.25); continue; }
      const d = Math.max(2.5, this.dist(a)), vr = clamp((d - s.d) / dt, -40, 40); s.d = d; s.vr += (vr - s.vr) * 0.35;   // coming nearer: higher; going away: lower
      const dop = 343 / (343 + s.vr * 1.4), stop = a.stop > 0, v = stop ? 0 : a.v || 0, fall = -20 * Math.log10(d / 4), lp = 9000 / (1 + d / 14), pan = this.pan(a.x, a.z), wet = S.rain * 3;
      s.car.set(a.kind === 'bike' ? null : v > 0.5 ? -26 + fall + 16 * Math.log10(v / 10) + wet + (a.kind === 'bus' ? 2 : 0) : null, (0.8 + v / 50) * dop, lp, pan, 0.1);
      s.bus.set(a.kind === 'bus' ? -26 + fall : null, (0.8 + v / 24) * dop, lp, pan, 0.2);
      s.bike.set(a.kind === 'bike' && v > 0.5 ? -35 + fall : null, 0.95 * dop, lp, pan, 0.1);
      if (a.kind === 'bus' && stop && !s.stop && d < 40) this.bank.hit('hiss', this.a.mix.world, -26 + fall * 0.8, { pan, lp });
      s.stop = stop;
    }
  }
  // ------------------------------------------------------------------ steps, landings, moves
  // a step on this kind of ground; false: no recording yet
  step(kind, gain = 1, soft = 0) {
    const n = STEP[kind] || 'paved', M = this.a.mix; if (!this.bank) return false; this.foot ^= 1;
    const run = gain > 1.1, G = run ? STEPS.run : STEPS.walk; if (n === 'snow' && !this.bank.has('wet')) { this.wantWet = true; return false; }
    return this.bank.hit(n, M.move, G.lufs + 6 * Math.log2(clamp(gain, 0.3, 1.6) / (run ? 1.3 : 0.9)) + soft, { rate: G.rate, lp: G.lp, att: G.att, dur: n === 'snow' ? 0 : ONE, rel: 0.014, pan: this.foot ? 0.08 : -0.08, vary: 0.12, soft: 3, verb: kind === 'tunnel' ? [this.a.verb, 0.5] : null });
  }
  // main.js says "landed" the frame it happens; a move of its own (bus 'move') may say so too, with the speed
  // (off a kerb or a stair is a step, not a landing: LIGHT m/s and less make no sound of their own)
  touch() { const h = -this.vyMin || 0; if (h > LIGHT) this.dueLand = h; }
  land(h, surf, soft = 0) {
    this.landed = this.t; const B = this.bank, M = this.a.mix, k = clamp((h - 2) / 24, 0, 1), n = STEP[surf] || 'paved';
    if (!B.hit(n === 'snow' && !B.has('wet') ? 'grass' : n, M.move, -30 + 10 * k + soft, { rate: 0.9, lp: 3500 + 6000 * k })) { this.a.oldLand(); return; }
    B.hit(n === 'snow' && !B.has('wet') ? 'grass' : n, M.move, -33 + 10 * k + soft, { rate: 0.84, when: 0.035, lp: 3500 + 6000 * k });
    B.hit('land', M.move, -33 + 14 * k + soft, { rate: 1 - 0.3 * k, lp: 1600 + 3000 * k });
    if (k > 0.25) B.hit('flap', M.move, -33 + 6 * k + soft, { when: 0.02 });
  }
  door() { if (this.bank && this.a.ctx.state === 'running') this.bank.hit('door', this.a.mix.world, -29, { vary: 0.12 }); }
  // the moves on foot, on the campus and on the small planets (planet: softer and drier)
  move({ k, hard = 0, planet, ground } = {}) {
    const B = this.bank, M = this.a.mix, c = this.a.ctx; if (!B || !M || !c || c.state !== 'running') return;
    const q = planet ? -3.5 : 0, lp = planet ? 5000 : 0, surf = planet ? GROUND[ground] || 'grass' : this.S.surf, scuff = (l, rate = 1, when = 0) => B.hit(STEP[surf] === 'snow' && !B.has('wet') ? 'grass' : STEP[surf] || 'paved', M.move, l + q, { rate, when, lp });
    const h = (n, l, o = {}) => B.hit(n, M.move, l + q, { lp, ...o });
    if (k === 'land') { this.dueLand = 0; if (this.t - this.landed > 0.15) this.land(hard || 5, surf, q); return; }
    if (!B.has('move')) { if (k === 'stompland') this.a.oldLand(); else if (k === 'jump3' || k === 'stomp' || k === 'leap') this.a.whoosh(); return; }
    const J = { jump1: [1, -33], jump2: [1.18, -31], jump3: [1.4, -29] }[k];
    if (J) { scuff(-28, 1.05 * J[0]); h('flap', J[1], { rate: J[0] }); if (k !== 'jump1') h('whoosh', J[1] - 1, { rate: 0.9 * J[0], when: 0.03 }); if (k === 'jump3') { h('whoosh', -30, { rate: 1.5, when: 0.24 }); h('whoosh', -31, { rate: 1.7, when: 0.46 }); } }
    else if (k === 'leap') { scuff(-26, 0.95); h('whoosh', -28, { rate: 0.8 }); h('flap', -30, { when: 0.08 }); }
    else if (k === 'flip') { scuff(-28, 1.1); h('whoosh', -29, { rate: 1.1 }); h('flap', -31, { rate: 1.2, when: 0.16 }); h('whoosh', -31, { rate: 1.35, when: 0.3 }); }
    else if (k === 'dive') { h('flap', -29, { rate: 1.1 }); h('whoosh', -28, { rate: 1 }); }
    else if (k === 'slide') { scuff(-26, 0.8); h('land', -31, { rate: 1.15, lp: 2500 }); }
    else if (k === 'roll') { scuff(-29, 0.85); h('flap', -30); scuff(-30, 0.95, 0.14); h('flap', -33, { rate: 0.85, when: 0.2 }); }
    else if (k === 'stomp') { for (let i = 0; i < 3; i++) h('whoosh', -30 + i, { rate: 1.2 + i * 0.22, when: i * 0.11 }); h('flap', -31); }
    else if (k === 'stompland') { this.dueLand = 0; this.landed = this.t; h('land', -20, { rate: 0.62, lp: 0 }); h('bump', -25, { rate: 0.6 }); scuff(-23, 0.75); scuff(-28, 1.1, 0.09); if (!planet) this.a.thump(); }
    else if (k === 'stompjump') { scuff(-26, 1.1); h('whoosh', -26, { rate: 0.85 }); h('flap', -29, { rate: 1.25, when: 0.05 }); }
    else if (k === 'wall') { h('paved', -25 , { rate: 0.9 }); h('whoosh', -30, { rate: 1.15, when: 0.03 }); h('flap', -32, { rate: 1.1 }); }
    else if (k === 'ledge') { h('flap', -30, { rate: 0.85 }); h('paved', -31, { rate: 0.85, when: 0.12 }); h('paved', -30, { rate: 1, when: 0.3 }); }
    else if (k === 'bonk') { h('land', -23, { rate: 1.15, lp: 2400 }); h('flap', -31, { when: 0.03 }); }
  }
  dispose() { for (const f of this.offs) if (typeof f === 'function') f(); }
}
