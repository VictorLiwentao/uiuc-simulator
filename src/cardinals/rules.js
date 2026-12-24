// The cardinals, as plain rules: a red bird (the state bird of Illinois) waits somewhere on campus; come near in the
// Illini Suit and it takes off, along a way the suit can really fly (routes.js, flown by tools/cardinals/route.mjs), and
// drops glowing feathers on it. It never gets away: it keeps a little ahead of you, waits when you fall behind, and sits
// down on a landmark's roof at the end. Reach it there and it joins your flock. No clock, no way to lose.
// No three.js, no DOM: the game (index.js) and the robots of `npm run cardinals` run this same class.
export const RULE = {
  wake: 15,                          // m: this near (in the suit) it takes off
  lead: 15, leadV: 0.42, near: 7,    // m: how far ahead it keeps, more the faster you are; never nearer than this
  min: 5, max: 44, pull: 1.7,        // m/s: its slowest, its fastest; how hard it goes for its place ahead
  first: 13, gap: 11,                // m: the first feather along the way, and from one to the next
  reach: 9,                          // m: this near a feather comes flying to you (nobody swings twice the same)
  wait: 46, go: 34,                  // m ahead: it turns round and waits; it goes on
  stray: 60,                         // m off its way: you have gone another way (it waits)
  home: 150, patience: 25,           // that far off for that many seconds: it flies back to where it was
  roost: 7.5,                        // m: near enough to it on its roof
};
export const PAY = { one: 40, whole: 20, all: 200 };   // acorns: a cardinal; every feather of its way; the whole flock
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// a way: its points (dm, as saved) in metres with the length up to each
export function track(p) {
  const n = p.length / 3, P = Float32Array.from(p, v => v / 10), S = new Float32Array(n);
  for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]);
  return { n, P, S, len: S[n - 1] };
}
// the point s metres along it (a smooth curve through its points)
export function along(T, s, out) {
  const { n, P, S } = T; s = clamp(s, 0, T.len); let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; }
  const u = (s - S[a]) / Math.max(1e-6, S[b] - S[a]), z = Math.max(0, a - 1), d = Math.min(n - 1, b + 1), u2 = u * u, u3 = u2 * u;
  for (let k = 0; k < 3; k++) { const p0 = P[z * 3 + k], p1 = P[a * 3 + k], p2 = P[b * 3 + k], p3 = P[d * 3 + k]; out[k] = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3); }
  out[1] = Math.max(out[1], Math.min(P[a * 3 + 1], P[b * 3 + 1]) - 0.4);   // (a sharp dip does not swing the curve into the ground)
  return out;
}
export const feathersOf = (T) => { const o = []; for (let s = RULE.first; s < T.len - 3; s += RULE.gap) o.push(s); return o; };
// the note of the k-th feather in a row: up a major pentatonic scale, and round again an octave down when it gets shrill
const PENTA = [0, 2, 4, 7, 9];
export const note = (k) => { const i = k < 13 ? k : 8 + (k - 13) % 5; return 67 + 12 * Math.floor(i / 5) + PENTA[i % 5]; };

// One chase. state: sit (where it lives) · fly · wait (it circles and calls) · roost (on its roof) · caught
export class Chase {
  constructor(route) {
    this.r = route; this.T = track(route.p); this.F = feathersOf(this.T); this.pos = [0, 0, 0]; this.q = [0, 0, 0]; this.roost = route.roost.map(v => v / 10);
    this.reset();
  }
  reset() { this.state = 'sit'; this.s = 0; this.at = 0; this.v = 0; this.off = 0; this.far = 0; this.t = 0; this.got = 0; this.row = 0; this.left = 0; this.fx = this.F.map(() => 0); this.last = null; along(this.T, 0, this.pos); }   // fx: 0 not dropped yet, 1 there, 2 taken
  // you at x, y, z (your middle), in the suit or not, after dt seconds. Returns what happened: '' | wake | feather | wait
  // | on | roost | caught | home
  update(dt, x, y, z, suit) {
    const R = RULE, T = this.T, q = this.q; let ev = ''; this.t += dt;
    if (this.state === 'caught') return '';
    if (this.state === 'sit') {
      const p = this.pos; if (suit && (p[0] - x) ** 2 + (p[1] - y) ** 2 * 0.5 + (p[2] - z) ** 2 < R.wake * R.wake) { this.state = 'fly'; this.v = 12; this.last = [x, y, z]; this.t = 0; return 'wake'; }
      return '';
    }
    // how far along its way you are: the nearest point of it, a little back and well on from where you were
    let best = 1e9, at = this.at; for (let s = Math.max(0, this.at - 8), e = Math.min(T.len, this.at + 70); s <= e; s += 2) { along(T, s, q); const d = (q[0] - x) ** 2 + (q[2] - z) ** 2 + ((q[1] - y) * 0.35) ** 2 + (s - this.at) * 0.6; if (d < best) { best = d; at = s; } }
    along(T, at, q); this.off = Math.hypot(q[0] - x, q[2] - z); if (this.off < R.stray && at > this.at) { this.pv = (at - this.at) / Math.max(dt, 1e-3); this.at = at; } else this.pv = 0;
    this.pace = (this.pace || 0) + ((this.pv || 0) - (this.pace || 0)) * Math.min(1, dt * 2.5);
    const [bx, by, bz] = this.pos, ahead = Math.hypot(bx - x, bz - z);
    if (this.state === 'fly' || this.state === 'wait') {
      if (this.state === 'fly' && (this.s - this.at > R.wait || this.off > R.stray)) { this.state = 'wait'; ev = 'wait'; }
      else if (this.state === 'wait' && this.off < R.stray && (this.s - this.at < R.go || ahead < 14)) { this.state = 'fly'; ev = 'on'; }
      if (this.state === 'wait') this.v *= Math.exp(-dt * 4);
      else {
        const want = clamp(this.pace, 0, 40) + R.pull * (R.lead + R.leadV * Math.min(40, this.pace) - (this.s - this.at));
        this.v += (clamp(ahead < R.near ? Math.max(want, 22) : want, R.min, R.max) - this.v) * Math.min(1, dt * 5);
      }
      const s0 = this.s; this.s = Math.min(T.len, this.s + this.v * dt);
      for (let i = 0; i < this.F.length; i++) if (!this.fx[i] && this.F[i] > s0 - 1e-6 && this.F[i] <= this.s) this.fx[i] = 1;
      along(T, this.s, this.pos); if (this.s >= T.len) { this.state = 'roost'; ev = 'roost'; this.pos[0] = this.roost[0]; this.pos[1] = this.roost[1]; this.pos[2] = this.roost[2]; }
    }
    // feathers: anywhere on the short way you came this frame
    const L = this.last, vx = x - L[0], vy = y - L[1], vz = z - L[2], vv = vx * vx + vy * vy + vz * vz; this.hit = -1;
    for (let i = 0; i < this.F.length; i++) {
      if (this.fx[i] !== 1) continue; along(T, this.F[i], q); const u = vv > 1e-6 && vv < 400 ? clamp(((q[0] - L[0]) * vx + (q[1] - L[1]) * vy + (q[2] - L[2]) * vz) / vv, 0, 1) : 1;
      if ((L[0] + vx * u - q[0]) ** 2 + (L[1] + vy * u - q[1]) ** 2 + (L[2] + vz * u - q[2]) ** 2 < R.reach * R.reach) { this.fx[i] = 2; this.got++; this.row = i === this.left + 1 || this.got === 1 ? this.row + 1 : 1; this.left = i; this.hit = i; ev = ev || 'feather'; }
    }
    L[0] = x; L[1] = y; L[2] = z;
    if (this.state === 'roost' && suit && (this.pos[0] - x) ** 2 + (this.pos[1] + 0.5 - y) ** 2 + (this.pos[2] - z) ** 2 < R.roost * R.roost) { this.state = 'caught'; return 'caught'; }
    // gone for good: it flies home
    this.far = ahead > R.home ? this.far + dt : 0; if (this.far > R.patience) { this.reset(); return 'home'; }
    return ev;
  }
  get whole() { return this.got >= this.F.length; }
}
