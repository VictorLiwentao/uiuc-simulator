// What the body does while it jumps: the look of the moves in moves.js, on any person of the game (their own walk goes on
// underneath and is blended back in on landing). Used on campus and on the planets: it only turns joints and the body
// about its middle (char.root); where the person is and which way up is the caller's.
import { Poser } from './gadgets/pose.js';

const C0 = 0.95, TAU = Math.PI * 2;   // (C0: the hips, what a somersault turns about)
const sm = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;

export class FootPose extends Poser {
  constructor() { super(); this.rx = 0; this.low = 0; this.back = 0; this.air = false; this.side = 1; }
  // a jump: one arm thrown up, that side's knee behind, the other knee high; falling: arms out for balance
  hop(up, s, t) {
    const C = this.char; this.base(); const r = sm(up), f = sm(-up);
    this.set(C.chest, 0.06 * r + 0.12 * f, 0.12 * s * r, 0); this.set(C.head, -0.28 * r + 0.22 * f);
    for (const a of C.arms) { const u = a.s === s, w = Math.sin(t * 9 + a.s) * 0.08 * f; this.set(a.sh, u ? mix(-0.5, -2.75, r) : mix(-0.1, 0.55, r), 0, a.s * (0.16 * r + (1.3 + w) * f + 0.12)); this.set(a.el, u ? -0.25 - 0.2 * f : -0.75 + 0.35 * f); }
    for (const l of C.legs) { const u = l.s !== s; this.set(l.hip, u ? -1.35 * r - 0.42 * f : 0.28 * r - 0.12 * f, 0, l.s * 0.09); this.set(l.knee, u ? 1.6 * r + 0.75 * f : 0.5 * r + 0.55 * f + 0.1); this.set(l.foot, 0.35); }
  }
  // the second of a run: both arms up, chest open, legs trailing
  high(up, t) {
    const C = this.char; this.base(); const r = sm(up), f = sm(-up);
    this.set(C.chest, -0.14 * r + 0.1 * f); this.set(C.head, -0.3 * r + 0.2 * f);
    for (const a of C.arms) { this.set(a.sh, mix(-0.15, -2.6, r), 0, a.s * (0.42 * r + 1.45 * f + Math.sin(t * 9 + a.s) * 0.07 * f)); this.set(a.el, -0.2); }
    for (const l of C.legs) { const k = l.s > 0 ? 1 : 0.55; this.set(l.hip, 0.32 * r * k - 0.45 * f, 0, l.s * 0.08); this.set(l.knee, 0.95 * r * k + 0.75 * f); this.set(l.foot, 0.45); }
  }
  split(t, u) {   // the long leap: laid out forward, legs in a long stride, arms swept back
    const C = this.char; this.base(); const o = sm(u / 0.12), e = sm((u - 0.5) / 0.25);
    this.set(C.chest, 0.18); this.set(C.head, -0.45);
    for (const a of C.arms) { this.set(a.sh, mix(0.95, -0.7, e) + 0.05 * Math.sin(t * 16 + a.s), 0, a.s * mix(0.42, 0.8, e)); this.set(a.el, -0.18); }
    for (const l of C.legs) { const f = l.s > 0; this.set(l.hip, f ? mix(-1.25 * o, -0.95, e) : mix(0.75 * o, -0.55, e), 0, l.s * 0.05); this.set(l.knee, f ? 0.3 : mix(0.55, 0.7, e)); this.set(l.foot, f ? -0.1 : 0.6); }
  }
  prone(t, slide) {
    const C = this.char; this.base();
    this.set(C.chest, -0.16); this.set(C.head, -0.75);
    for (const a of C.arms) { this.set(a.sh, -2.85, 0, a.s * (0.2 + 0.05 * Math.sin(t * 20 + a.s) * slide)); this.set(a.el, -0.12); }
    for (const l of C.legs) { this.set(l.hip, 0.14 + slide * 0.1 * Math.sin(t * 17 + l.s * 2), 0, l.s * 0.09); this.set(l.knee, 0.16 + slide * 0.3); this.set(l.foot, 0.95); }
  }
  spike() {   // the stomp: legs straight down, arms flung up
    const C = this.char; this.base(); this.set(C.head, 0.3);
    for (const a of C.arms) { this.set(a.sh, -2.5, 0, a.s * 0.75); this.set(a.el, -0.5); }
    for (const l of C.legs) { this.set(l.hip, -0.12, 0, l.s * 0.03); this.set(l.knee, 0.12); this.set(l.foot, 0.55); }
  }
  wallHang(t) {   // sliding down a wall, facing it: hands high and flat on it, one foot braking
    const C = this.char; this.base(); this.set(C.chest, 0.08); this.set(C.head, -0.1, 0.55, 0);
    for (const a of C.arms) { this.set(a.sh, -2.2 - 0.25 * (a.s > 0 ? 1 : 0), 0, a.s * 0.3); this.set(a.el, -0.75); }
    for (const l of C.legs) { const u = l.s > 0; this.set(l.hip, u ? -1.15 : -0.35, 0, l.s * 0.16); this.set(l.knee, u ? 1.7 : 0.75 + 0.05 * Math.sin(t * 22)); this.set(l.foot, u ? -0.4 : 0.1); }
  }
  climb(u) {   // u 0..1: hands on the ledge, a pull, a push, a knee on top
    const C = this.char; this.base(); const p = sm(u / 0.65), s = sm((u - 0.6) / 0.4);
    this.set(C.chest, 0.35 * p * (1 - s) + 0.1); this.set(C.head, -0.35 * (1 - s));
    for (const a of C.arms) { this.set(a.sh, mix(mix(-2.9, -0.35, p), 0, s), 0, a.s * 0.24); this.set(a.el, mix(-0.3, -1.15, p * (1 - p) * 3)); }
    for (const l of C.legs) { const f = l.s > 0; this.set(l.hip, f ? -1.85 * p * (1 - s) - 0.2 : 0.1 * p, 0, l.s * 0.1); this.set(l.knee, f ? 2.0 * p * (1 - s) + 0.2 : 0.7 * p * (1 - s)); this.set(l.foot, 0.3); }
  }
  // m: the Moves; o { t, vy? , walk(): sets the person's own pose, low? } ; ground: standing
  update(dt, m, o) {
    const ch = this.char, md = m.mode, t = o.t, u = m.t; let rx = 0, low = 0, rate = 20, act = true;
    if (md === 'jump' || md === 'fall') {
      const up = clamp(m.vy / 4.5, -1, 1);
      if (m.last === 'roll' && u < 0.42) { this.tuck(); rx = this.rx0(u / 0.42); low = 0.32 * (1 - sm((u - 0.2) / 0.22)); rate = 30; }
      else if (md === 'jump' && m.stage === 2) { const k = clamp((u - 0.08) / 0.62, 0, 1); rx = TAU * (k < 1 ? k + Math.sin(k * TAU) * -0.045 : 1); if (k > 0.04 && k < 0.8) { this.tuck(); rate = 24; } else this.high(up, t); }
      else if (md === 'jump' && m.stage === 1) this.high(up, t);
      else this.hop(md === 'fall' && m.vy > -3 ? -0.3 : up, this.side, t);
    } else if (md === 'wall') { this.hop(clamp(m.vy / 4.5, -1, 1), this.side, t); rx = 0.18 * (1 - sm(u / 0.4)); }
    else if (md === 'leap') { this.split(t, u); rx = mix(0.55, 0.1, sm((u - 0.45) / 0.3)); }
    else if (md === 'flip') { const k = clamp(u / 0.78, 0, 1); rx = -TAU * sm(k * 0.92 + 0.04 * k); if (k >= 1) rx = -TAU; if (k > 0.1 && k < 0.72) this.tuck(); else this.high(clamp(m.vy / 4.5, -1, 1), t); rate = 24; }
    else if (md === 'dive') { this.prone(t, 0); rx = mix(0.7, 1.72, sm((u + (m.vy < 0 ? 0.2 : 0)) / 0.45)); }
    else if (md === 'slide') { this.prone(t, 1); rx = 1.52; low = 0.85; rate = 26; }
    else if (md === 'stomp') { if (u < m.k.stompWait) { this.tuck(); rx = TAU * (u / m.k.stompWait); rate = 34; } else this.spike(); }
    else if (md === 'ledge') { this.climb(clamp(u / m.k.ledgeT, 0, 1)); rate = 30; }
    else act = false;
    if (m.sliding) { this.wallHang(t); rx = 0; rate = 22; }
    if (act) {
      if (!this.air) { this.bind(ch); this.sync(); this.air = true; }
      this.back = 0.2;
      // (a whole turn is the same as none: come out of it without unwinding)
      let d = rx - this.rx; if (Math.abs(d) > Math.PI) this.rx += Math.round(d / TAU) * TAU, d = rx - this.rx;
      this.rx += d * (1 - Math.exp(-dt * (rate + 8))); this.low += (low - this.low) * (1 - Math.exp(-dt * 24));
      this.apply(dt, rate);
    } else {
      this.air = false; this.rx -= Math.round(this.rx / TAU) * TAU;
      const k = Math.exp(-dt * 17); this.rx *= k; this.low *= k;
      if (md === 'crouch') { if (this.back <= 0) { this.bind(ch); this.sync(); } this.crouch(0.85); this.apply(dt, 18); this.back = 0.2; }
      else if (this.back > 0) { this.back -= dt; this.capture(o.walk); this.apply(dt, 16 + 90 * sm(1 - this.back / 0.2)); }
      else o.walk();
    }
    const c = Math.cos(this.rx), s = Math.sin(this.rx), R = ch.root;
    if (Math.abs(this.rx) < 1e-3 && this.low < 1e-3) { R.rotation.x = 0; R.position.set(0, 0, 0); } else { R.rotation.x = this.rx; R.position.set(0, C0 - C0 * c - this.low, -C0 * s); }
    return act;
  }
  rx0(k) { return TAU * sm(clamp(k, 0, 1)); }
  jumped(k) { this.side = -this.side; void k; }
  reset() { this.rx = this.low = this.back = 0; this.air = false; if (this.char) { this.char.root.rotation.x = 0; this.char.root.position.set(0, 0, 0); } }
}
