// Bowling at the Union's Rec Room: the lane, the ball, ten pins that knock each other over, and the scoring. No drawing, no
// imports, so tools/games-check.mjs can bowl thousands of balls in node. Lane frame: u across (+ right), s metres past the foul line.
export const LANE = { half: 0.533, gutter: 0.24, head: 18.35, row: 0.264, gap: 0.305, end: 19.5 };
export const DT = 1 / 240, BALL_R = 0.108;
export const SPEED = [5.2, 9.6];           // m/s at no power and at full
const MB = 4.4, PIN_R = 0.06, LONG = 0.36, DRY = 9.5, HOOK = 1.35;   // (masses against a pin's 1; a pin lying down is 0.36 m long; past DRY the lane grips and the ball turns)

export function pins() { const P = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) P.push({ hu: (k - r / 2) * LANE.gap, hs: LANE.head + r * LANE.row, u: 0, s: 0, vu: 0, vs: 0, tilt: 0, fall: false, gone: false, du: 0, ds: 1, w: 0, wob: 0, hit: 0 }); rack(P, true); return P; }
// all: ten new pins; otherwise the standing ones back on their spots and the fallen ones away
export function rack(P, all) { for (const p of P) { if (all) p.gone = p.fall = false; if (p.fall) { p.gone = true; continue; } p.u = p.hu; p.s = p.hs; p.vu = p.vs = p.tilt = p.w = p.wob = 0; p.du = 0; p.ds = 1; } }
export const down = (P) => P.reduce((n, p) => n + (p.fall ? 1 : 0), 0);
// a throw: from u0 across the foul line, at angle a (radians, + right), power 0..1, curve -1..1 (+ bends right)
export function roll(u0, a, power, curve, out = {}) { const v = SPEED[0] + (SPEED[1] - SPEED[0]) * power; out.u = u0; out.s = 0; out.vu = Math.sin(a) * v; out.vs = Math.cos(a) * v; out.curve = curve; out.gut = 0; out.live = true; out.t = 0; return out; }
export function stepBall(b, h) {
  b.t += h; if (!b.gut) { b.vu += b.curve * HOOK * (b.s > DRY ? 1 : 0.1) * h; }
  b.u += b.vu * h; b.s += b.vs * h;
  if (!b.gut && b.s < LANE.end - 0.2 && Math.abs(b.u) > LANE.half) { b.gut = Math.sign(b.u); b.vu = 0; b.u = b.gut * (LANE.half + LANE.gutter / 2); return 'gutter'; }
  if (b.s > LANE.end) { b.live = false; return 'end'; } return null;
}
// where the ball will go, as far as you are shown it: n points of [u, s]
export function path(b0, n, far, out) { const b = { ...b0 }; let k = 0, next = 0; while (b.live && k < n && !b.gut) { if (b.s >= next) { out[k * 2] = b.u; out[k * 2 + 1] = b.s; k++; next = k * far / (n - 1); if (next > far) break; } stepBall(b, DT); } return k; }

const pu = [0, 0, 0], ps = [0, 0, 0], qu = [0, 0, 0], qs = [0, 0, 0];
function shape(p, U, S) { if (p.tilt < 0.15) { U[0] = p.u; S[0] = p.s; return 1; } const L = LONG * Math.sin(p.tilt * Math.PI / 2); for (let i = 0; i < 3; i++) { U[i] = p.u + p.du * L * i / 2; S[i] = p.s + p.ds * L * i / 2; } return 3; }
function strike(p, v) { p.hit = Math.max(p.hit, v); if (p.fall) return; if (v < 0.32) { p.wob = Math.max(p.wob, v); return; } p.fall = true; const l = Math.hypot(p.vu, p.vs) || 1; p.du = p.vu / l; p.ds = p.vs / l; }
// one step of the pins and the ball. Returns the hardest knock in it (m/s), for the sound
export function stepPins(b, P, h) {
  let loud = 0;
  if (b && b.live && !b.gut && b.s > LANE.head - 0.4) for (const p of P) {
    if (p.gone) continue; const n = shape(p, pu, ps); for (let i = 0; i < n; i++) {
      const du = pu[i] - b.u, ds = ps[i] - b.s, rr = BALL_R + PIN_R - 0.012, d2 = du * du + ds * ds; if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), nu = du / d, ns = ds / d, vn = (b.vu - p.vu) * nu + (b.vs - p.vs) * ns, ov = rr - d; p.u += nu * ov; p.s += ns * ov; if (vn <= 0) continue;
      const j = 1.62 * vn / (1 / MB + 1); b.vu -= j / MB * nu; b.vs -= j / MB * ns; p.vu += j * nu; p.vs += j * ns; p.w += (nu * p.ds - ns * p.du) * vn * (i - 0.5) * 1.5; strike(p, vn); loud = Math.max(loud, vn);
    }
  }
  for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.gone) continue; const an = shape(a, pu, ps), am = a.vu || a.vs || a.w; for (let j = i + 1; j < P.length; j++) {
    const c = P[j]; if (c.gone || (!am && !c.vu && !c.vs && !c.w)) continue; if (Math.abs(a.u - c.u) > 0.9 || Math.abs(a.s - c.s) > 0.9) continue; const cn = shape(c, qu, qs);
    for (let x = 0; x < an; x++) for (let y = 0; y < cn; y++) {
      const du = qu[y] - pu[x], ds = qs[y] - ps[x], rr = PIN_R * 2 - 0.004, d2 = du * du + ds * ds; if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), nu = du / d, ns = ds / d, La = LONG * x / 2 * a.w, Lc = LONG * y / 2 * c.w, vn = (a.vu - a.ds * La - c.vu + c.ds * Lc) * nu + (a.vs + a.du * La - c.vs - c.du * Lc) * ns, ov = (rr - d) / 2;
      a.u -= nu * ov; a.s -= ns * ov; c.u += nu * ov; c.s += ns * ov; if (vn <= 0.01) continue;
      const J = 0.84 * vn; a.vu -= J * nu; a.vs -= J * ns; c.vu += J * nu; c.vs += J * ns; if (x) a.w -= (a.du * ns - a.ds * nu) * J * x; if (y) c.w += (c.du * ns - c.ds * nu) * J * y; strike(a, vn); strike(c, vn); loud = Math.max(loud, vn * 0.7);
    }
  } }
  const wall = LANE.half + LANE.gutter - 0.05;
  for (const p of P) {
    if (p.gone) continue; p.wob = Math.max(0, p.wob - h * 0.35);
    if (p.fall) { p.tilt = Math.min(1, p.tilt + h * (2.6 + Math.min(5, p.hit))); }
    if (!p.vu && !p.vs && !p.w) continue;
    p.u += p.vu * h; p.s += p.vs * h; const v = Math.hypot(p.vu, p.vs), f = v > 0 ? Math.max(0, 1 - (p.fall ? 2.6 : 6) * h / v - 0.5 * h) : 0; p.vu *= f; p.vs *= f;
    if (p.w) { const c = Math.cos(p.w * h), s = Math.sin(p.w * h), x = p.du * c - p.ds * s; p.ds = p.du * s + p.ds * c; p.du = x; p.w *= Math.max(0, 1 - 1.6 * h); if (Math.abs(p.w) < 0.05) p.w = 0; }
    const tip = p.u + p.du * LONG * p.tilt; if (Math.abs(p.u) > wall) { p.u = Math.sign(p.u) * wall; p.vu *= -0.42; p.vs *= 0.8; p.w += p.vu; } else if (Math.abs(tip) > wall) { p.u -= tip - Math.sign(tip) * wall; p.vu *= -0.35; p.vs *= 0.85; p.w *= -0.4; }
    if (p.s > LANE.end - 0.1) { p.gone = p.fall = true; }
  }
  return loud;
}
export const still = (P) => P.every(p => p.gone || (Math.hypot(p.vu, p.vs) < 0.05 && (!p.fall || p.tilt >= 1)));

// ---- the score sheet. rolls: pins per ball; N frames (3 or 10), and as always a strike or spare in the last one earns its extra balls
// -> { frames: [{ balls: [..], sum: number or null (not known yet) }], total, done, frame, ball, up (pins standing now) }
export function sheet(rolls, N = 10) {
  const F = []; let i = 0, sum = 0, open = false;
  for (let f = 0; f < N; f++) {
    const last = f === N - 1, a = rolls[i], b = rolls[i + 1], c = rolls[i + 2]; if (a === undefined) break;
    const mark = a === 10 || (b !== undefined && a + b === 10), balls = a === 10 && !last ? [a] : last && mark ? [a, b, c] : [a, b], need = a === 10 || mark ? [a, b, c] : [a, b];
    let s = null; if (!open && need.every(x => x !== undefined)) { sum += need.reduce((x, y) => x + y, 0); s = sum; } else open = true;
    F.push({ balls: balls.filter(x => x !== undefined), sum: s, full: balls.every(x => x !== undefined) }); i += balls.length;
  }
  const L = F[F.length - 1], fresh = !L || (L.full && F.length < N), done = F.length === N && L.full, frame = done ? N - 1 : fresh ? F.length : F.length - 1, now = fresh ? [] : L.balls; let up = 10; for (const x of now) { up -= x; if (up <= 0) up = 10; }
  return { frames: F, total: sum, done, frame, ball: now.length, up };
}
// what is written in a frame's boxes
export function marks(balls) { const m = []; let up = 10, first = true; for (const x of balls) { m.push(x === up ? (first ? 'X' : '/') : x === 0 ? '-' : String(x)); up -= x; first = false; if (up <= 0) { up = 10; first = true; } } return m; }
// the best this game can still come to
export function most(rolls, N) { const r = rolls.slice(); let S = sheet(r, N), n = 0; while (!S.done && n++ < 30) { r.push(S.up); S = sheet(r, N); } return S.total; }
