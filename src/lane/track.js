// The Long Lane: where it runs. One maple lane from the roof of the Illini Union down the Main Quad, round a loop, off a ramp
// over Foellinger's dome and along the South Quad to the foot of the bell tower. No pictures here (npm run lane rolls down
// it without a browser): points every half metre, each with the way on (t), the way up (n) and the way right (r).
//   at(s, u, h, out): s metres along, u across (right is +), h above the boards      air(s): between the ramp and the landing
export const HALF = 3.6, GUT = 1.05, EDGE = HALF + GUT, STEP = 0.5;                     // half the boards, a gutter, and both
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// a smooth line through points (centripetal, so it never overshoots a tight bend)
function smooth(P, out) {
  const Q = [add(P[0], sub(P[0], P[1])), ...P, add(P[P.length - 1], sub(P[P.length - 1], P[P.length - 2]))];
  for (let i = 1; i < Q.length - 2; i++) {
    const [a, b, c, d] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]], k = (p, q) => Math.max(1e-3, Math.sqrt(len(sub(p, q)))), t0 = 0, t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d), n = Math.ceil(len(sub(b, c)) / 0.25);
    const L = (p, q, x, y, t) => [0, 1, 2].map(j => (p[j] * (y - t) + q[j] * (t - x)) / (y - x));
    for (let m = 0; m < n; m++) { const t = t1 + (t2 - t1) * m / n, A = L(a, b, t0, t1, t), B = L(b, c, t1, t2, t), C = L(c, d, t2, t3, t), D = L(A, B, t0, t2, t), E = L(B, C, t1, t3, t); out.push({ p: L(D, E, t1, t2, t) }); }
  }
}
const LOOP = { x0: -6.2, x1: 6.2, z: 14, y: 3.4, r: 13.5 };
function build() {
  const raw = [];
  // off the Union, down the front of it, and a bend to either side between the elms
  smooth([[0, 27, -174], [0, 27, -164], [0, 25.6, -154], [0, 20, -143], [0, 11.5, -131], [0, 5.6, -118], [0, 3.3, -104], [0, 3, -88], [5, 3, -72], [8.6, 3, -56], [6, 3, -40], [-1, 3, -25], [-6, 3.2, -10], [LOOP.x0, LOOP.y, 4], [LOOP.x0, LOOP.y, LOOP.z]], raw);
  // the loop: as it goes round it moves over by its own width
  for (let i = 0, n = 340; i < n; i++) { const a = i / n * Math.PI * 2, k = i / n, e = k * k * (3 - 2 * k); raw.push({ p: [LOOP.x0 + (LOOP.x1 - LOOP.x0) * e, LOOP.y + LOOP.r * (1 - Math.cos(a)), LOOP.z + LOOP.r * Math.sin(a)], in: 1 }); }
  smooth([[LOOP.x1, LOOP.y, LOOP.z], [LOOP.x1, LOOP.y, 26], [5, 3.4, 42], [1, 3.6, 56], [-0.5, 5.6, 71], [-0.5, 11, 86], [-0.5, 19, 101], [-0.5, 28.4, 117]], raw);
  // over the dome: a throw's own curve
  const A = [-0.5, 28.4, 117], B = [-0.5, 24, 199], up = 14; for (let i = 0; i < 360; i++) { const k = i / 360; raw.push({ p: [A[0], A[1] + (B[1] - A[1]) * k + up * 4 * k * (1 - k), A[2] + (B[2] - A[2]) * k], air: 1 }); }
  smooth([B, [-0.5, 15, 211], [-0.5, 8.6, 224], [-0.3, 5, 240], [5, 4, 262], [9, 4, 282], [4, 4, 304], [-6, 4, 326], [-9, 4, 346], [-4, 3.6, 368], [0.8, 3, 388], [0.8, 2.2, 408], [0.8, 2.2, 470]], raw);
  // even steps
  const P = [raw[0]]; let rest = STEP; for (let i = 1; i < raw.length; i++) { let a = raw[i - 1].p; const b = raw[i].p; let d = len(sub(b, a)); while (d >= rest) { a = add(a, norm(sub(b, a)), rest); d -= rest; rest = STEP; P.push({ ...raw[i], p: a }); } rest -= d; }
  const n = P.length; P.forEach((q, i) => { q.t = norm(sub(P[Math.min(n - 1, i + 1)].p, P[Math.max(0, i - 1)].p)); });
  // up: into the middle of the loop there; elsewhere the sky, leaning into a bend
  const mid = (q) => [q.p[0], LOOP.y + LOOP.r, LOOP.z], bend = P.map((q, i) => { const a = P[Math.max(0, i - 12)].t, b = P[Math.min(n - 1, i + 12)].t; return cross(a, b)[1] / 12; });
  let N = P.map((q, i) => { const w = q.in ? norm(sub(mid(q), q.p)) : [0, 1, 0], r = norm(cross(q.t, w)); return q.in ? w : norm(add(w, r, -bend[i] * 9 * (Math.abs(q.t[1]) > 0.8 ? 0 : 1))); });
  for (let k = 0; k < 2; k++) N = N.map((_, i) => { let v = [0, 0, 0]; for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) v = add(v, N[j]); return norm(v); });
  P.forEach((q, i) => { q.r = norm(cross(q.t, N[i])); q.n = cross(q.r, q.t); });
  return P;
}
export const PATH = build(), LEN = (PATH.length - 1) * STEP;
// how far along a place is: the first point where f(point) holds
export const find = (f) => { const i = PATH.findIndex(f); return i < 0 ? 0 : i * STEP; };
export const RAMP = find(q => q.air), LAND = (PATH.length - 1 - [...PATH].reverse().findIndex(q => q.air)) * STEP, IN = find(q => q.in);
export const air = (s) => s >= RAMP && s <= LAND;
// boards are wide open round the last rack
export const wide = (s) => { const k = Math.max(0, Math.min(1, (s - (LEN - 74)) / 26)); return HALF + 7 * k * k * (3 - 2 * k); };
const A = { p: [0, 0, 0], t: [0, 0, 0], n: [0, 0, 0], r: [0, 0, 0] };
export function frame(s, o = A) {
  const x = Math.max(0, Math.min(PATH.length - 1.001, s / STEP)), i = Math.floor(x), k = x - i, a = PATH[i], b = PATH[i + 1];
  for (const m of ['p', 't', 'n', 'r']) for (let j = 0; j < 3; j++) o[m][j] = a[m][j] + (b[m][j] - a[m][j]) * k; return o;
}
// does something h tall that stands at (x, z) come up through the lane, or brush it (m: how much room it is given)?
const BOX = PATH.reduce((b, q) => [Math.min(b[0], q.p[0] - 13), Math.max(b[1], q.p[0] + 13), Math.min(b[2], q.p[2] - 13), Math.max(b[3], q.p[2] + 13)], [1e9, -1e9, 1e9, -1e9]);
export function pokes(x, z, h, m = 0.6) {
  if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return false;
  for (let i = 0; i < PATH.length; i++) { const q = PATH[i]; if (q.air || q.p[1] - 0.7 > h) continue; const w = wide(i * STEP) + GUT + m, dx = x - q.p[0], dz = z - q.p[2]; if (dx * dx + dz * dz < w * w) return true; }
  return false;
}
const F = { p: [0, 0, 0], t: [0, 0, 0], n: [0, 0, 0], r: [0, 0, 0] };
export function at(s, u, h, out) { frame(s, F); for (let j = 0; j < 3; j++) out[j] = F.p[j] + F.r[j] * u + F.n[j] * h; return out; }
