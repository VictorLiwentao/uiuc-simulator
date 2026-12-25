// The rules of a race that aren't about drawing: the racing line, how the computer racers run it, and flow (what flying well
// is worth). No imports: tools/games-check.mjs runs them in node.

// ---- the racing line: a smooth curve from the pad through the middle of every ring, as points a metre or so apart
// { n, x, y, z (Float32Array), s: how far along each point is, L: the whole length, at: [index of each ring's point] }
export function racingLine(pad, rings, y0 = 1) {
  const P = [[pad[0], y0, pad[1]], ...rings.map(r => [r[0], r[1], r[2]])], X = [], Y = [], Z = [], S = [0], at = [];
  const tan = (i) => {   // (the way through a point: along its neighbours, no longer than the shorter side, so it never swings wide)
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)], l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1, k = 0.9 * Math.min(l1 || l2, l2 || l1) / l; return [d[0] * k, d[1] * k, d[2] * k];
  };
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], ta = tan(i), tb = tan(i + 1), n = Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.2));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
      X.push(h0 * a[0] + h1 * ta[0] + h2 * b[0] + h3 * tb[0]); Y.push(h0 * a[1] + h1 * ta[1] + h2 * b[1] + h3 * tb[1]); Z.push(h0 * a[2] + h1 * ta[2] + h2 * b[2] + h3 * tb[2]);
    }
    at.push(X.length - 1);
  }
  const L = { n: X.length, x: new Float32Array(X), y: new Float32Array(Y), z: new Float32Array(Z), s: new Float32Array(X.length), L: 0, at };
  measure(L); return L;
}
export function measure(L) { let s = 0; for (let i = 1; i < L.n; i++) { s += Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1], L.z[i] - L.z[i - 1]); L.s[i] = s; } L.L = s; return L; }
// over whatever is in the way: where a point is in a wall, up over its top (top(x, z, y): how high what stands there is, 0 for
// nothing), and the rise and fall spread out so nobody jumps
export function clearLine(L, top) {
  const lift = new Float32Array(L.n); let any = false;
  for (let i = 0; i < L.n; i++) for (let k = 0; k < 6; k++) { const h = top(L.x[i], L.z[i], L.y[i] + lift[i]); if (!h) break; lift[i] = Math.max(lift[i] + 0.5, h + 1.4 - L.y[i]); any = true; }
  if (!any) return 0;
  const slope = 0.45;   // m up for each m along
  for (let i = 1; i < L.n; i++) lift[i] = Math.max(lift[i], lift[i - 1] - slope * (L.s[i] - L.s[i - 1]));
  for (let i = L.n - 2; i >= 0; i--) lift[i] = Math.max(lift[i], lift[i + 1] - slope * (L.s[i + 1] - L.s[i]));
  let m = 0; for (let i = 0; i < L.n; i++) { L.y[i] += lift[i]; m = Math.max(m, lift[i]); } measure(L); return m;
}
// round whatever stands on it (a bike has no way over): push(x, z) gives the nearest free place, and the bend is spread out along
// the line. The middle of each ring stays where it is
export function bendLine(L, push) {
  const fixed = new Uint8Array(L.n); for (const i of L.at) fixed[i] = 1; fixed[0] = 1; let most = 0;
  for (let k = 0; k < 14; k++) {
    let any = false; for (let i = 1; i < L.n - 1; i++) { if (fixed[i]) continue; const q = push(L.x[i], L.z[i]), d = Math.hypot(q[0] - L.x[i], q[1] - L.z[i]); if (d > 0.02) { any = true; most = Math.max(most, d); L.x[i] = q[0]; L.z[i] = q[1]; } }
    if (!any) break;
    for (let j = 0; j < 3; j++) for (let i = 1; i < L.n - 1; i++) if (!fixed[i]) { L.x[i] += ((L.x[i - 1] + L.x[i + 1]) / 2 - L.x[i]) * 0.5; L.z[i] += ((L.z[i - 1] + L.z[i + 1]) / 2 - L.z[i]) * 0.5; }
  }
  if (most) { for (let i = 1; i < L.n - 1; i++) if (!fixed[i]) { const q = push(L.x[i], L.z[i]); L.x[i] = q[0]; L.z[i] = q[1]; } measure(L); } return most;
}
// where s metres along is (out: { x, y, z, i, dx, dz, dy } with the way it goes)
export function onLine(L, s, out) {
  s = Math.max(0, Math.min(L.L - 0.01, s)); let i = out.i || 0; if (L.s[i] > s) i = 0; while (i < L.n - 2 && L.s[i + 1] <= s) i++;
  const f = (s - L.s[i]) / (L.s[i + 1] - L.s[i] || 1), j = Math.min(L.n - 1, i + 3), k = Math.max(0, i - 2);
  out.i = i; out.x = L.x[i] + (L.x[i + 1] - L.x[i]) * f; out.y = L.y[i] + (L.y[i + 1] - L.y[i]) * f; out.z = L.z[i] + (L.z[i + 1] - L.z[i]) * f;
  const l = Math.hypot(L.x[j] - L.x[k], L.z[j] - L.z[k]) || 1; out.dx = (L.x[j] - L.x[k]) / l; out.dz = (L.z[j] - L.z[k]) / l; out.dy = (L.y[j] - L.y[k]) / l; return out;
}
// how far along you are, between the ring you last passed and the one you are going for
export function progress(L, next, x, y, z) {
  const a = next ? L.at[next - 1] : 0, b = L.at[Math.min(next, L.at.length - 1)]; let best = 1e9, bi = a;
  for (let i = a; i <= b; i++) { const d = (L.x[i] - x) ** 2 + (L.y[i] - y) ** 2 + (L.z[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
  return L.s[bi];
}

// ---- reading the course for you. bends: how sharply the line turns at each of its points, 1/m. heat: how much of what holds you
// (HOLD, m/s² sideways, with room to spare) a bend takes at v m/s: over 1 you run wide
export const HOLD = { board: 27, bike: 12.5 };
export function bends(L, w = 7) {
  const k = new Float32Array(L.n), y = (i) => Math.atan2(L.x[Math.min(L.n - 1, i + 1)] - L.x[Math.max(0, i - 1)], -(L.z[Math.min(L.n - 1, i + 1)] - L.z[Math.max(0, i - 1)])); let a = 0, b = 0;
  for (let i = 0; i < L.n; i++) { while (a < i && L.s[i] - L.s[a] > w) a++; while (b < L.n - 1 && L.s[b] - L.s[i] < w) b++; const d = y(b) - y(a), l = L.s[b] - L.s[a]; k[i] = l > 1 ? Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / l : 0; }
  return L.k = k;
}
export const heat = (mode, v, k) => v * v * k / (HOLD[mode] || 99);
// speed stars: where two rings lie far apart, one or two to pick up between them, a little to one side of the line and then the
// other, so a long way across is something to fly. free(x, y, z): is there room?
export const STARS = { gap: 85, each: 60, side: 6.5, reach: 3.4 };
export function stars(L, free) {
  const out = [], o = {}; let side = 1;
  for (let i = 0; i < L.at.length; i++) {
    const s0 = i ? L.s[L.at[i - 1]] : 0, s1 = L.s[L.at[i]], n = s1 - s0 < STARS.gap ? 0 : Math.min(3, Math.floor((s1 - s0) / STARS.each));
    for (let j = 1; j <= n; j++) { const p = onLine(L, s0 + (s1 - s0) * j / (n + 1), o); side = -side; for (const d of [side, -side, 0]) { const x = p.x - p.dz * d * STARS.side, z = p.z + p.dx * d * STARS.side; if (free(x, p.y, z)) { out.push([x, p.y, z]); break; } } }
  }
  return out;
}

// ---- rings: which way each faces, going through them, and going past one. A ring you fly past costs you MISS.cost seconds and the
// race goes on: nobody is ever sent back. (The ghost server knows this rule too: workers/stats/src/ghosts.js)
export const MISS = { cost: 2, past: 0.35, side: 46, ahead: 2 };   // s on the clock; s beyond a ring before it counts as missed; m to its side that still count as past it; how many rings on you may pick the course up again
// each ring faces mostly the way you arrive, a little toward where you go next (so hairpins stay threadable)
export function ringNormals(from, rings) {
  const P = [from, ...rings], unit = (a, b) => { const x = b[0] - a[0], y = (b[1] - a[1]) * 0.6, z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  return rings.map((r, i) => { const a = unit(P[i], r); if (i === rings.length - 1) return a; const b = unit(r, rings[i + 1]), x = a[0] * 2 + b[0], y = a[1] * 2 + b[1], z = a[2] * 2 + b[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });
}
// what going past ring i costs: never less than flying to it would have (v: m/s of a gold run), so nobody skips one to be faster
export function missCosts(from, rings, v) {
  const P = [from, ...rings], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return rings.map((r, i) => i === rings.length - 1 ? 0 : Math.round(Math.max(MISS.cost, 1 + (d(P[i], r) + d(r, rings[i + 1]) - d(P[i], rings[i + 1])) / v) * 2) / 2);
}
// how far to the side of a ring's middle you went through it, of its radius (under MIDDLE: perfect). n: the way it faces
export function aside(q, n, R, x, y, z, flat = false) { const dx = x - q[0], dy = flat ? 0 : y - q[1], dz = z - q[2], a = dx * n[0] + dy * n[1] + dz * n[2]; return Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - a * a)) / R; }
export class GateRun {
  // flat: arches over a road (only how far across counts)
  // alt: { i: [x, y, z, R] }, a second place to go through instead of ring i (a short cut)
  constructor(rings, normals, R0, flat = false, alt = null, altN = null) { this.alt = alt; this.altN = altN; this.took = -1; this.r = rings; this.n = normals; this.R0 = R0; this.flat = flat; this.next = 0; this.lost = 0; this.seen = false; this.missed = []; this.ev = []; }
  get done() { return this.next >= this.r.length; }
  // from a to b, through ring i? -> how far off its middle, of its radius (or -1)
  through(i, a, b) {
    if (this.alt && this.alt[i]) { const h = this.pierce(this.alt[i], this.altN ? this.altN[i] : this.n[i], a, b); if (h >= 0) { this.took = i; return h; } } return this.pierce(this.r[i], this.n[i], a, b);
  }
  pierce(q, n, a, b) {
    const R = q[3] || this.R0, f = this.flat, d0 = (a.x - q[0]) * n[0] + (f ? 0 : (a.y - q[1]) * n[1]) + (a.z - q[2]) * n[2], d1 = (b.x - q[0]) * n[0] + (f ? 0 : (b.y - q[1]) * n[1]) + (b.z - q[2]) * n[2];
    this.d1 = d1;
    if ((d0 < 0 && d1 >= 0) || (d0 > 0 && d1 <= 0)) { const u = d0 / (d0 - d1), h = Math.hypot(a.x + (b.x - a.x) * u - q[0], f ? 0 : a.y + (b.y - a.y) * u - q[1], a.z + (b.z - a.z) * u - q[2]); if (h < R * (f ? 1.2 : 1.3)) return h / R; }
    const h = Math.hypot(b.x - q[0], f ? 0 : b.y - q[1], b.z - q[2]); return h < R * (f ? 0.9 : 0.95) ? h / R : -1;
  }
  // you have picked the race up again further on (hanging from the balloon over ring i): what lies before it is missed
  skipTo(i) { const E = this.ev; E.length = 0; while (this.next < i && this.next < this.r.length - 1) this.miss(E); return E; }
  // one frame: what happened, in order: { k: 'miss' | 'pass', i, off }
  step(dt, a, b) {
    const E = this.ev; E.length = 0; if (this.done) return E; const N = this.r.length;
    for (let j = this.next; j < N && j <= this.next + MISS.ahead; j++) {
      const off = this.through(j, a, b), d1 = this.d1;
      if (off >= 0) { if (j === N - 1 && j > this.next + 1) continue; while (this.next < j) this.miss(E); E.push({ k: 'pass', i: j, off }); this.next = j + 1; this.seen = false; this.lost = 0; return E; }
      if (j === this.next) {   // gone past it? (never the last one: that is the finish)
        const q = this.r[j], R = q[3] || this.R0; if (d1 < 0) { this.seen = true; this.lost = 0; } else if (this.seen && d1 > Math.max(R * 1.3, 9) && Math.hypot(b.x - q[0], b.z - q[2]) < MISS.side + d1) this.lost += dt;
      }
    }
    if (this.lost > MISS.past && this.next < N - 1) this.miss(E);
    return E;
  }
  miss(E) { E.push({ k: 'miss', i: this.next }); this.missed.push(this.next); this.next++; this.seen = false; this.lost = 0; }
}

// ---- the computer racers. Each has a time in mind and holds it; near you they push a little harder or ease off a little (never
// more than PUSH), so there is a race, and a good run still wins it
export const PUSH = 0.07, EASE = 0.12, LEARN = 0.22;   // (LEARN: both ways on a course you have no time on yet: they find your pace)
// the times to beat: before you have one, just inside silver, inside bronze and outside it (a first gold leaves everybody behind, and a
// first bronze somebody); after that just ahead of your own best, near it, and behind it
export function paces(medals, best) {
  const [g, s, b] = medals; if (!best) return [s * 0.97, b * 0.92, b * 1.06];
  const t = Math.max(best, g * 0.72); return [t * 0.985, t * 1.05, t * 1.13];
}
// how far along a racer with time T is after t seconds: off the line in RAMP seconds, then an even speed
const RAMP = 1.5;
export function along(len, T, t) { const v = len / (T - RAMP / 2); return t <= 0 ? 0 : t < RAMP ? v * t * t / (2 * RAMP) : v * (t - RAMP / 2); }
// a racer's clock for this frame: gap = metres they are ahead of you
export function racerClock(dt, gap, learn = false) { const k = gap > 0 ? -(learn ? LEARN : EASE) * Math.min(1, Math.max(0, gap - 8) / 30) : (learn ? LEARN : PUSH) * Math.min(1, Math.max(0, -gap - 5) / 22); return dt * (1 + k); }

// ---- flow, 0..1: rings through the middle, slipstreams and near misses fill it, time and walls empty it. It makes you
// faster (up to FAST), so a clean line is quicker than a wild one. kick: a moment's push on top
export const FAST = 0.1, KICK = 0.1, MIDDLE = 0.42;   // MIDDLE: how near a ring's centre counts, of its radius
export const FLOW = { perfect: [0.17, 0.7], ring: [0.03, 0.25], slip: [0.2, 1.4], close: [0.12, 0.5], start: [0.2, 0] };   // what each is worth: [flow, seconds of kick]
export const newFlow = () => ({ v: 0, kick: 0, chain: 0 });
export function flowOn(f, what) { const [a, k] = FLOW[what]; f.v = Math.min(1, f.v + a); f.kick = Math.max(f.kick, k); if (what === 'perfect') f.chain++; else if (what === 'ring') f.chain = 0; return f; }
export function flowHit(f) { f.v *= 0.35; f.kick = 0; f.chain = 0; }
export function flowTick(f, dt) { f.v = Math.max(0, f.v - 0.022 * dt); f.kick = Math.max(0, f.kick - dt); return 1 + FAST * f.v + (f.kick > 0 ? KICK * Math.min(1, f.kick * 3) : 0); }
