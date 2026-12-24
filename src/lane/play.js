// The Long Lane: the rules, with no pictures (npm run lane plays them with made-up players). You are the ball. One roll, ten
// racks, ten frames, and the score is bowling's own: a strike counts ten and what the next two frames bring, so a run of
// nothing but strikes is 300.
//  - Steer, and hop. That is all there is to do.
//  - A strike makes you bigger and faster, a rack left standing makes you a little smaller again.
//  - The gutters are slow and lead past the pins, but nothing ends your run: steer back out of them.
import { HALF, GUT, LEN, RAMP, LAND, IN, air, wide, frame } from './track.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const P = { v0: 17.5, up: 1.45, most: 31, r0: 0.86, grow: 0.075, rMost: 1.45, side: 13, hop: 8.4, g: 25, pin: 0.34, tall: 2.05, gap: 1.2 };
// REACH: how near a flying pin has to come to take another with it, WIDE: how hard the ball sends one sideways. Set so that a
// ball a little beside the first pin takes all ten, one dead on it mostly does, and one that only brushes it leaves a few
const REACH = 1.92, WIDE = 0.28;
export const DT = 1 / 120;
// ten pins in their triangle, the first one at (u, s)
const rack = (u, s, k = 1, g = P.gap * k) => { const o = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) o.push({ u: u + (i - r / 2) * g, s: s + r * g * 0.87, k }); return o; };
const K = (keys, finger) => [keys, finger], sin = Math.sin, LAST = LEN - 44;
// what waits in each frame. at: where; pins(): how they stand; move(pin, t, ball): what they do; say: a line the first time
export const FRAMES = [
  { name: 'Opening frame', at: 96, pins: (s) => rack(0.9, s), say: K('Steer with <kbd>A</kbd> <kbd>D</kbd>. Hit the first pin just beside its middle.', 'Slide your finger to steer. Hit the first pin just beside its middle.') },
  { name: 'Off to the side', at: 132, pins: (s) => rack(-1.7, s) },
  { name: 'The weave', at: 158, pins: (s) => Array.from({ length: 10 }, (_, i) => ({ u: 2.1 * sin(i * 0.66 + 0.4), s: s + i * 3.1, k: 1 })), say: K('One after the other. Follow the line.', 'One after the other. Follow the line.') },
  { name: 'Upside down', at: IN + Math.PI * 13.5 - 1, pins: (s) => rack(1.4, s) },
  { name: 'The slider', at: IN + 85 + 27, pins: (s) => rack(0, s), move: (p, t) => { p.u = p.hu + 2.1 * sin(t * 1.9); } },
  { name: 'Top of the dome', at: (RAMP + LAND) / 2 - 1, pins: (s) => rack(-1.5, s), up: true },
  { name: 'The fence', at: LAND + 44, pins: (s) => rack(1.3, s), fence: 9, say: K('<kbd>Space</kbd> hops.', 'Tap to hop.') },
  { name: 'Shy pins', at: LAND + 84, pins: (s) => rack(0, s), move: (p, t, b, dt, f) => { if (b.s > f.at - 34 && b.s < f.at - 4) { const w = clamp((f.x || 0) - Math.sign((b.u - (f.x || 0)) || 1) * dt * 2.4, -2, 2); if (p.i === 0) f.x = w; } p.u = p.hu + (f.x || 0); } },
  { name: 'On parade', at: LAND + 128, pins: (s) => Array.from({ length: 10 }, (_, i) => ({ u: 0, s: s + Math.floor(i / 2) * 2.6, k: 1, side: i % 2 ? 1 : -1, n: Math.floor(i / 2) })), move: (p, t) => { p.u = p.side * (0.62 + 0.5 * sin(t * 2.2)) + 1.5 * sin(t * 0.9 + 1); p.hop = Math.abs(sin(t * 6 + p.n)) * 0.18; } },
  { name: 'The big ten', at: LAST, pins: (s) => rack(1.8, s, 2.9) },
];
// bowling's sum for one ball a frame; the last rack is worth three balls when it all goes
export function total(R) {
  const n = (i) => (i < R.length ? R[i] : 0); let t = 0;
  for (let i = 0; i < R.length; i++) t += i === 9 ? (R[9] === 10 ? 30 : R[9]) : R[i] === 10 ? 10 + n(i + 1) + (i === 8 ? (n(9) === 10 ? 10 : 0) : n(i + 2)) : R[i];
  return t;
}
export const MEDALS = [['gold', 220], ['silver', 140], ['bronze', 75]];

export class LanePlay {
  constructor() { this.on = {}; this.reset(); }
  reset() {
    this.b = { s: 4, u: 0, h: 0, v: 0, uv: 0, hv: 0, r: P.r0, gut: 0, roll: 0 }; this.t = 0; this.x = 0; this.want = null; this.rolls = []; this.streak = 0; this.best = 0; this.over = false; this.done = 0; this.acc = 0; this.stay = 0; this.hopT = 9; this.hops = 0;
    this.frames = FRAMES.map((f, i) => ({ ...f, i, x: 0, hit: 0, end: 0, pins: f.pins(f.at).map((p, j) => ({ ...p, i: j, hu: p.u, hs: p.s, h: 0, hop: 0, us: 0, ss: 0, hs2: 0, down: false, fly: 0, ax: 0, spin: 0, tilt: 0 })) })); this.f = 0;
  }
  get score() { return total(this.rolls); }
  jump() { this.hopT = 0; }
  step(dt) { this.acc += Math.min(dt, 0.1); while (this.acc >= DT) { this.acc -= DT; this.tick(DT); } }
  tick(dt) {
    const b = this.b, F = frame(Math.min(LEN - 1, b.s)), up = air(b.s); this.t += dt; this.hopT += dt;
    // on along the lane: it wants to go as fast as your strikes have earned; a slope helps or holds a little
    const top = Math.min(P.most, P.v0 + this.streak * P.up) * (b.gut ? 0.72 : 1) - F.t[1] * 9 * (up ? 0.2 : 1); if (!this.over) b.v += (top - b.v) * Math.min(1, dt * (b.v < top ? 1.5 : 1.1));
    else b.v += (0 - b.v) * Math.min(1, dt * 1.1); b.s = Math.min(LEN - 1.5, b.s + b.v * dt); b.roll += b.v * dt / b.r;
    // across
    let x = this.x; if (this.want !== null) x = clamp((this.want - b.u) * 1.1, -1, 1); const side = P.side * (0.8 + b.v / 90);
    b.uv += (x * side - b.uv) * Math.min(1, dt * (up ? 4 : b.h > 0.02 ? 5 : Math.abs(x) > 0.05 ? 9 : 7)); b.u += b.uv * dt;
    const W = wide(b.s), low = W + GUT * 0.5;
    if (up || b.h > 0.35) b.u = clamp(b.u, -W + 0.2, W - 0.2);
    else if (!b.gut && Math.abs(b.u) > W + 0.1) { b.gut = Math.sign(b.u); this.stay = 0; this.say('gutter', b.gut); }
    if (b.gut) { b.u += (b.gut * low - b.u) * Math.min(1, dt * 12); b.uv = 0; const out = Math.sign(x) === -b.gut && Math.abs(x) > 0.3; this.stay += out ? dt : -this.stay; if (this.stay > 0.16 || (up && b.gut)) { b.u = b.gut * (W - 0.4); b.uv = -b.gut * side * 0.7; b.hv = 3; b.h = 0.02; b.gut = 0; this.say('out'); } }
    // hop
    if (this.hopT < 0.13 && b.h <= 0.01 && !up && !this.over) { b.hv = P.hop; b.h = 0.011; b.gut = 0; b.u = clamp(b.u, -W + 0.3, W - 0.3); this.hopT = 9; this.hops++; this.say('hop'); }
    if (b.h > 0.01) { b.hv -= P.g * dt; b.h += b.hv * dt; if (b.h <= 0.01) { const hard = -b.hv; b.h = 0; b.hv = 0; this.say('down', hard); } }
    if (up !== this.up) { this.up = up; this.say(up ? 'leap' : 'landed'); }
    // racks
    for (let i = this.f; i < Math.min(10, this.f + 2); i++) this.rack(this.frames[i], dt);
    const fr = this.frames[this.f]; if (fr && !this.over) {
      const far = fr.pins.reduce((m, p) => Math.max(m, p.hs), 0); if (b.s > far + (this.f === 9 ? 1 : 2.5)) { fr.end += dt; const busy = fr.pins.some(p => p.fly > 0 && p.fly < 0.5), n = fr.pins.filter(p => p.down).length; if (n === 10 || fr.end > (this.f === 9 ? 1.6 : 0.75) || (!busy && fr.end > 0.4)) this.score1(fr, n); }
    }
    if (this.over) { this.done += dt; }
  }
  rack(f, dt) {
    const b = this.b; if (f.scored > 1.6 || b.s < f.at - 90) return; if (f.scored !== undefined) f.scored += dt;
    if (f.fence && !f.jumped && b.s > f.at - f.fence - 0.4 && b.s < f.at - f.fence + 0.6) { if (b.h > 0.75) f.jumped = 1; else { f.jumped = 2; b.v *= 0.45; b.hv = 5.5; b.h = 0.02; this.say('fence'); } }
    const R = b.r + P.pin * 0.9;
    for (const p of f.pins) {
      if (!p.down) { if (f.move && !f.hit) f.move(p, this.t, b, dt, f); const k = p.k; if (Math.abs(p.s - b.s) < 6 && b.h < P.tall * k * 0.8) { const du = p.u - b.u, ds = p.s - b.s, d = Math.hypot(du, ds), q = b.r + P.pin * k * 0.9; if (d < q && !this.over) this.knock(f, p, du / (d || 1), ds / (d || 1), b.v, k, true); } }
      else {
        p.fly += dt; p.u += p.us * dt; p.s += p.ss * dt; const drag = Math.max(0, 1 - dt * (p.h > 0.05 ? 0.25 : 2.2)); p.us *= drag; p.ss *= drag; p.hs2 -= 20 * dt; p.h += p.hs2 * dt; if (p.h < 0) { p.h = 0; p.hs2 = Math.abs(p.hs2) > 2.5 ? -p.hs2 * 0.35 : 0; p.spin *= 0.6; } p.tilt += p.spin * dt;
        // a flying pin takes others with it
        if (p.fly < 0.8 && Math.hypot(p.us, p.ss) > 2) for (const o of f.pins) { if (o.down || o === p) continue; const du = o.u - p.u, ds = o.s - p.s, d = Math.hypot(du, ds); if (d < P.pin * REACH * o.k && p.h < P.tall * o.k) this.knock(f, o, du / (d || 1), ds / (d || 1), Math.hypot(p.us, p.ss) * 0.85, o.k, false); }
      }
    }
    void R;
  }
  knock(f, p, nu, ns, v, k, ball) {
    p.down = true; if (!f.hit) { f.hit = this.t; this.say('crash', f); } const e = ball ? WIDE * (0.85 + 0.45 * Math.random()) : 0.62; p.us = nu * v * e * (ball ? 1 : 0.95); p.ss = Math.max(ns * v * e, 0) + (ball ? v * 0.42 : v * 0.18); p.hs2 = (ball ? 3.5 + Math.random() * 5 : 2 + Math.random() * 3) * Math.sqrt(k); p.ax = Math.atan2(nu, ns); p.spin = (5 + Math.random() * 9) / Math.sqrt(k); p.fly = 0.0001; this.say('pin', p, ball);
  }
  score1(f, n) {
    f.scored = 0; f.n = n; this.rolls.push(n); const b = this.b;
    if (n === 10) { this.streak++; this.best = Math.max(this.best, this.streak); b.r = Math.min(P.rMost, b.r + P.grow); if (b.v < P.most) b.v += 3; } else { this.streak = Math.max(0, this.streak - 2); b.r = Math.max(P.r0, b.r - P.grow); }
    this.say('frame', f, n); this.f++; if (this.f === 10) { this.over = true; this.say('over'); }
  }
  say(k, ...a) { const f = this.on[k]; if (f) f(...a); }
}
// where to aim for all ten: a hand's breadth beside the first pin, and what is moving led by the time it takes to get there
export function aim(play, skill = 1) {
  const b = play.b, f = play.frames[play.f]; if (!f) return { u: 0, hop: false }; const d = Math.max(0, f.at - b.s), up = f.pins.find(p => !p.down && p.s > b.s - 0.2) || f.pins[0]; let u;
  if (play.f === 2) u = up.u; else if (play.f === 8) { u = 0; let n = 0; for (const p of f.pins) if (!p.down) { u += p.u; n++; } u /= n || 1; } else { u = f.pins[0].u + 0.6 * f.pins[0].k ** 0.7 * (f.pins[0].u > 0 ? -1 : 1); if (play.f === 4) u = 2.1 * Math.sin((play.t + d / Math.max(10, b.v)) * 1.9) + 0.6 * skill; }
  return { u, hop: !!f.fence && !f.jumped && b.s > f.at - f.fence - b.v * 0.19 && b.s < f.at - f.fence };
}
