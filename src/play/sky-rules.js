// What there is to do up in the air (sky.js draws it), as plain numbers: tools/play-check.mjs flies through it.
//   a trail    bunches of balloons somebody let go of. Fly through one and the next floats up ahead, a little to one
//              side and a little higher or lower; the last of the trail is gold. Two are always in sight, so there is a way
//   a flock    a V of geese with room in the middle. Fly in and they take you along: from then on they
//              keep their V about you, wherever you go, and call out louder and louder until they peel off
// Nobody loses anything here: what you leave alone drifts away, and something else comes by.
const { hypot, sin, cos, atan2, min, max, abs, PI } = Math;
export const wrap = (a) => atan2(sin(a), cos(a)), YAW = (dx, dz) => atan2(dx, -dz), ease = (u) => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };

export const S = {
  low: 13,                    // [m] above whatever is under you: lower than this the ground has enough to do
  first: 2.5, rest: [9, 16],  // [s] in the air before the first; from the end of one thing to the next
  trail: { n: 6, ahead: 3.1, dist: [48, 105], turn: [0.16, 0.5], dy: 7, clear: 9, top: 118, reach: 6.5, tall: 8.5, late: 7 },   // ahead [s] at your speed; clear [m] over the roofs on the way; late [s] after you have passed one it is given up
  flock: { n: 7, from: [70, 95], over: 5, v: [9, 27], reach: 8, tall: 7, steps: 6, beat: 1.55, gap: 3.4, back: 3, rise: 1.05, tail: 10.5, away: 150, life: 40, out: 45 },   // v: how fast they can go; beat [s] from one step to the next; gap, back [m]: from one goose to the next, sideways and behind; rise: and each further back flies so much lower, so that from your place, tail behind the first, you see them all against the sky; out: faster than this and you have left them behind
};
// the lowest that is clear of every roof on the way from a to b (roof(x, z): what stands there, 0 for open ground)
export function over(roof, x0, z0, x1, z1, clear) { const n = max(1, Math.ceil(hypot(x1 - x0, z1 - z0) / 7)); let h = 0; for (let i = 0; i <= n; i++) h = max(h, roof(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)); return h + clear; }

// P: { x, y, z, vx, vz } of whoever flies
export class Trail {
  constructor(roof, P, rnd = Math.random) { this.roof = roof; this.rnd = rnd; this.suit = !!P.suit; this.wide = P.suit ? 1.45 : 1; this.n = 0;   // (in the Illini Suit you swing: between the roofs, not over them, and with less to steer by)
    this.t = 0; this.over = false; this.side = rnd() < 0.5 ? -1 : 1; this.list = []; this.missed = []; const a = YAW(P.vx, P.vz), v = hypot(P.vx, P.vz); this.next(P.x, P.y, P.z, a, v, 0.3); this.next(this.list[0].x, this.list[0].y, this.list[0].z, this.list[0].a, v, 1); }
  get gold() { return S.trail.n - 1; }
  next(x, y, z, a, v, turn) {
    const T = S.trail, i = this.n + this.list.length; if (i >= T.n) return; const d = max(T.dist[0], min(T.dist[1], v * T.ahead)), r = this.rnd, U = this.suit; if (r() < 0.7) this.side = -this.side;
    // (over the roofs, never so steep that you would have to stop for it; turn the other way where something tall stands)
    let best = null; for (const s of [this.side, -this.side, 0]) { const b = a + s * turn * (T.turn[0] + r() * (T.turn[1] - T.turn[0])), nx = x + sin(b) * d, nz = z - cos(b) * d, lo = U ? this.roof(nx, nz) + 4 : over(this.roof, x, z, nx, nz, T.clear), h = max(lo, U ? min(38, 13 + y * 0.45 + r() * 6) : min(T.top, y + (r() * 2 - 1) * T.dy)); if (!best || abs(h - y) < abs(best.y - y) - 4) best = { x: nx, y: h, z: nz, a: b }; if (abs(h - y) <= T.dy) break; }
    this.list.push({ ...best, i, born: this.t, gold: i === this.gold });
  }
  // one step: 'pop' (this.got is the one), 'gold' for the last, 'gone' when you have let it go
  step(dt, P) {
    this.t += dt; const T = S.trail, o = this.list[0]; if (!o) { this.over = true; return ''; } const v = hypot(P.vx, P.vz), r = this.list.find((q, k) => (k === 0 || this.n > 0) && hypot(q.x - P.x, q.z - P.z) < T.reach * this.wide && abs(q.y - P.y) < T.tall * this.wide);
    if (r) { this.got = r; while (this.list[0] !== r) { this.missed.push(this.list.shift()); this.n++; } this.list.shift(); this.n++; this.lateT = 0; if (r.gold) { this.over = true; return 'gold'; } const l = this.list[this.list.length - 1] || r; while (this.list.length < 2 && this.n + this.list.length < T.n) { const q = this.list[this.list.length - 1] || l; this.next(q.x, q.y, q.z, q === r ? YAW(P.vx, P.vz) : q.a, v, 1); } return 'pop'; }
    // gone by, or gone another way: it waits a little
    const dx = o.x - P.x, dz = o.z - P.z, d = hypot(dx, dz), closing = (dx * P.vx + dz * P.vz) / (d * max(v, 1)); this.lateT = closing < 0.25 || v < 2 ? (this.lateT || 0) + dt : max(0, (this.lateT || 0) - dt * 2);
    if (this.lateT > T.late || d > 260) { this.over = true; return 'gone'; } return '';
  }
}

export class Flock {
  constructor(roof, P, rnd = Math.random) {
    const F = S.flock, a = YAW(P.vx, P.vz), s = rnd() < 0.5 ? -1 : 1, d = F.from[0] + rnd() * (F.from[1] - F.from[0]); this.roof = roof; this.t = 0; this.st = 'fly'; this.k = 0; this.beat = 0; this.over = false; this.side = -s;
    this.yaw = a - s * 0.12; this.v = max(F.v[0], min(F.v[1], hypot(P.vx, P.vz) * 0.72)); this.x = P.x + sin(a) * d + cos(a) * s * 16; this.z = P.z - cos(a) * d + sin(a) * s * 16; this.y = max(over(roof, P.x, P.z, this.x, this.z, 10), P.y + F.over * (rnd() - 0.3)); this.up = 0; this.set();
  }
  // where goose i flies (0 leads). Your place (set) is inside the V, behind the one that leads: from there you see them all
  slot(i, out = {}) { const F = S.flock, k = Math.ceil(i / 2), s = i % 2 ? -this.side : this.side, r = i ? s * k * F.gap : 0, b = k * F.back, c = cos(this.yaw), q = sin(this.yaw); out.x = this.x + c * r - q * b; out.z = this.z + q * r + c * b; out.y = this.y - k * F.rise; return out; }
  set() { const F = S.flock, q = this.place || (this.place = {}); q.x = this.x - sin(this.yaw) * F.tail; q.z = this.z + cos(this.yaw) * F.tail; q.y = this.y - F.rise * 4.3; }
  // 'in' (you are one of them), 'step' (this.k of S.flock.steps), 'done', 'lost'
  step(dt, P) {
    const F = S.flock; this.t += dt; const v = hypot(P.vx, P.vz), a = YAW(P.vx, P.vz);
    if (this.st === 'off') { this.up += dt; this.yaw += this.side * dt * -0.25; this.y += dt * (2 + this.up * 3); this.v = min(24, this.v + dt * 4); this.go(dt); if (this.up > 6) this.over = true; return ''; }
    if (this.st === 'fly') {
      // they let you catch up, and lean over to you once you are near
      const dx = this.place.x - P.x, dz = this.place.z - P.z, dy = this.place.y - P.y, d = hypot(dx, dz), behind = dx * sin(this.yaw) - dz * cos(this.yaw), want = max(F.v[0], min(F.v[1], v * (behind > 25 ? 0.62 : behind > 0 ? 0.8 : 1.15))); this.v += (want - this.v) * min(1, dt * 1.2);
      if (d < 60) { const k = min(1, dt * (1 - d / 60) * 2.6); this.x -= dx * k * 0.6; this.z -= dz * k * 0.6; this.y -= dy * k; if (v > 3) this.yaw += wrap(a - this.yaw) * min(1, dt * 0.9); }
      this.go(dt); if (d < F.reach && abs(dy) < F.tall && v > 3) { this.st = 'in'; this.beat = 0; return 'in'; }
      if (d > F.away || this.t > F.life) { this.st = 'off'; return 'lost'; } return '';
    }
    // you are one of them: the V hangs on to you
    if (v > 3) this.yaw += wrap(a - this.yaw) * min(1, dt * 2.4); this.v = v; this.x += P.vx * dt; this.z += P.vz * dt; this.set(); const e = min(1, dt * 3.2); this.x += (P.x - this.place.x) * e; this.z += (P.z - this.place.z) * e; this.y += (P.y - this.place.y) * e; this.set();
    if (v < 3 || v > F.out || hypot(this.place.x - P.x, this.place.z - P.z) > 26) { this.slow = (this.slow || 0) + dt; if (this.slow > 2.5) { this.st = 'off'; return 'lost'; } } else this.slow = 0;
    if ((this.beat += dt) >= F.beat) { this.beat = 0; this.k++; if (this.k >= F.steps) { this.st = 'off'; return 'done'; } return 'step'; } return '';
  }
  go(dt) { this.x += sin(this.yaw) * this.v * dt; this.z -= cos(this.yaw) * this.v * dt; const lo = this.roof(this.x + sin(this.yaw) * 14, this.z - cos(this.yaw) * 14) + 9; if (this.y < lo) this.y += min(lo - this.y, dt * 9); this.set(); }
}
