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

// ---- the computer racers. Each has a time in mind and holds it; near you they push a little harder or ease off a little (never
// more than PUSH), so there is a race, and a good run still wins it
export const PUSH = 0.07, EASE = 0.12, LEARN = 0.22;   // (LEARN: both ways on a course you have no time on yet: they find your pace)
// the times to beat: before you have one, around the medals; after that just ahead of your own best, near it, and behind it
export function paces(medals, best) {
  const [g, s, b] = medals; if (!best) return [g, s * 0.97, b * 0.92];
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
