// The people and the bikes on the paths: how many there are, where they start out, and how they keep out of each other's
// way. traffic.js draws them. (No three.js in here: the crowd can be tried out without a browser.)

// ------------------------------------------------------------------ the rule
// How many. The crowd is spread along the path there is around you. A metre of path counts by how far off it is (REACH: a
// little extra right by you, less and less past CLOSE); FULL such metres hold everyone the hour and the graphics setting
// ask for, and a place with less path gets its share of them. So at class change there is about one walker to 8 m of the
// path you stand on, one to 4 m along Green Street or across the Quad (High; Low: 17 and 9), and where there is little
// path there are few people, not a pile of them.
const FULL = { ped: 1500, bike: 1100 }, CLOSE = 75;
const ramp = (...P) => (r) => { let i = 0; while (i < P.length && r > P[i][0]) i++; if (!i) return P[0][1]; const [r0, w0] = P[i - 1]; if (i === P.length) return w0; const [r1, w1] = P[i]; return w0 + (w1 - w0) * (r - r0) / (r1 - r0); };
const REACH = {   // [metres off, what a metre of path there counts]
  ped: ramp([35, 1.6], [CLOSE, 1], [150, 0.14]),
  bike: ramp([CLOSE, 1], [150, 0.3]),
  high: ramp([0, 0.45]),          // (from up in the air you see it all: evenly spread)
};
// Where. Nobody starts out nearer than this to somebody else (metres; friends walk side by side), nor where KNOT people
// are within KNOT_R already; a walker takes the one with most room round it of a few such places.
const START = { pedped: 2.2, pedbike: 3.5, bikeped: 3.5, bikebike: 9 }, KNOT = 4, KNOT_R = 7;
// Out of sight: behind you, beyond UNSEEN metres (a person there is a few pixels), or anywhere at all just as you arrive
// somewhere (you moved more than JUMP metres at once: the picture is faded out). While the people themselves are still
// loading, new ones may turn up in the picture too, LOADING metres off.
const BEHIND = 14, UNSEEN = 140, LOADING = 60, ARRIVE = 5, JUMP = 45;
// Friends: this share of walkers have someone beside them (ABREAST metres to the side), a few a third one behind
const FRIENDS = 0.3, THIRD = 0.06, ABREAST = 0.68;
// How near two of them may pass, middle to middle, in front and behind (along) and to the side: a walker is about 0.5 m
// across the shoulders and a bike 1.8 m long
const ALONG = 0.95, SIDE = { ped: [0.64, 0.74, 0.78], bike: [0.74, 0.8, 0.9] }, HALF_BIKE = 0.85;   // (SIDE: from a walker, a bike, you)
const LOOK = 2.4;            // seconds ahead they look
// When that is not enough: friends who can't get by side by side go one behind the other for FILE seconds, someone who has
// stood stuck for WAIT seconds turns back, and a walker still within BUBBLE metres of you (you ran at them) is pushed aside,
// so nobody walks through you.
const FILE = 5, WAIT = 2.5, BUBBLE = 0.6;
const SIDESTEP = { ped: 0.7, bike: 1.5 }, SPEED_UP = { ped: 1.6, bike: 1.8 }, SLOW_DOWN = { ped: 4, bike: 5 };
const KINDS = ['ped', 'bike'], SHIFTS = { ped: [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05, -1.4], bike: [0, -0.5, 0.35, -0.85, 0.7, -1.2, -1.6] };

const TAU = Math.PI * 2, { sqrt, abs, min, max, random, floor } = Math;
const dist = (x, z) => sqrt(x * x + z * z);
const near = (d, m) => (d > m ? m : d < -m ? -m : d);   // d, or as much of it as m allows
const wrap = (a) => (a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a);

// One of them. Every field is here from the start, so all of them have one shape and the loops below stay quick.
class Agent {
  constructor(kind) {
    this.kind = kind; this.bike = kind === 'bike'; this.x = this.z = this.yaw = 0.5; this.av = null; this.ci = 0;
    // on line li, s metres along, going dir (1 with the points, -1 against), on segment i: its unit vector g, their heading f
    this.li = this.i = 0; this.s = 0.5; this.dir = 1; this.gx = this.gz = this.fx = this.fz = 0.5;
    // lane: which part of their side they keep to (0-1); y: metres right of the middle now, yt where they want to be; e: what a corner left to make up
    this.lane = this.y = this.yt = this.ex = this.ez = 0.5;
    // v: how fast they like to go, sp more in the rain, u now, ut want to, go: how fast they really moved; tt: until they look around again
    this.v = this.u = this.ut = this.go = 0.5; this.sp = 1.5; this.tt = 0.5;
    // g: whose group; mate: the friend they go along with, row their place (1 beside, 2 behind), y and back how far to the
    // right of them and behind; wide: has someone beside, and which way the two are turned (way)
    this.g = 0; this.mate = null; this.row = 0; this.back = 0.5; this.wide = false; this.way = 0.5; this.done = this.gone = false; this.j = 0;
    this.file = this.wait = 0.5;   // seconds left one behind the other; seconds they have stood stuck
    // the way they will take at point pv of their line (-1: not decided yet): on to line pl from its point pw, going pd,
    // at pc metres a second at most; pe: their path ends there
    this.pv = -1; this.pl = this.pw = 0; this.pd = 1; this.pc = 0.5; this.pe = false;
    // what traffic.js draws them by: stride, idle, height, umbrella; the bike's paint and cranks
    this.five = this.up = this.upT = this.halt = 0; this.joy = false; this.face = 0.5;   // (a hand in the air, and whether they stand for it)
    this.stop = 0; this.parked = false; this.style = null; this.cyc = this.it = this.mv = this.h = this.ur = this.uo = this.hk = this.cr = 0.5; this.uc = this.col = null; this.phase = 0;
  }
}

export class Walkers {
  // kinds: traffic.js's { ped, bike }, each with its agents. cast: ids of the people there are to be (it grows as they load).
  // dress(a): a new one's looks and stride. sees(x, z): is someone standing there in the picture?
  constructor(net, kinds, { cast, dress, sees }) {
    this.net = net; this.kinds = kinds; this.cast = cast; this.dress = dress; this.sees = sees;
    const M = 5000, S = () => ({ n: 0, sum: 0, close: 0, li: new Int32Array(M), s: new Float32Array(M), len: new Float32Array(M), cum: new Float32Array(M) });
    this.path = { ped: S(), bike: S() }; this.want = { ped: 0, bike: 0 }; this.known = cast.length; this.loading = 0;
    this.lx = this.lz = 1e9; this.px = this.pz = 1e9; this.high = false; this.dropT = 0; this.moveT = 0; this.turn = 0; this.groups = 0;
    this.mine = -1;   // which of the cast is dressed like you (traffic.js; -1: nobody)
    // where everyone is, for looking around: place, speed, heading, bike or not, whose group (last: you)
    const n = kinds.ped.cap + kinds.bike.cap + 1, F = () => new Float32Array(n);
    this.X = F(); this.Z = F(); this.VX = F(); this.VZ = F(); this.FX = F(); this.FZ = F(); this.BK = new Uint8Array(n); this.GR = new Int32Array(n);
    const Q = () => new Float32Array(12); this.Q = { f: Q(), l: Q(), vf: Q(), vl: Q(), a: Q(), b: Q(), k: Q() };
    this.D = new Float32Array(64);
  }
  // ask(kind): how many the hour and the settings ask for. you: { x, y, z }. title: the title's fly-over, with nobody
  // standing at you. hurry(a): how much faster than usual a walker goes (rain).
  update(dt, you, ask, { title = false, hurry = null } = {}) {
    dt = max(dt, 1e-3);   // (two frames at the same instant)
    const jump = dist(you.x - this.px, you.z - this.pz) > JUMP, vx = jump ? 0 : (you.x - this.px) / dt, vz = jump ? 0 : (you.z - this.pz) / dt;
    this.px = you.x; this.pz = you.z;
    if (jump) for (const k of KINDS) this.kinds[k].agents.length = 0;   // (somewhere else: everyone anew)
    if (this.cast.length !== this.known) { this.known = this.cast.length; this.loading = 3; } else this.loading -= dt;
    const high = you.y > (this.high ? 9 : 12);
    if (high !== this.high || abs(you.x - this.lx) + abs(you.z - this.lz) > (high ? 60 : 20)) {
      this.high = high; this.lx = you.x; this.lz = you.z;
      for (const k of KINDS) this.net.stretches(k, you.x, you.z, this.kinds[k].radius, CLOSE, high ? REACH.high : REACH[k], this.path[k]);
    }
    this.dropT += dt; const drops = floor(this.dropT / 0.15); this.dropT -= drops * 0.15;
    for (const k of KINDS) this.keep(k, you, min(this.kinds[k].cap, Math.round(ask(k) * min(1, this.path[k].sum / FULL[k]))), jump, drops, title);
    this.moveT -= dt; if (this.moveT <= 0) { this.moveT = 0.3; this.freshen(you); }
    // everyone's place and speed as they stand, then each a step on, a few of them looking around first
    const { X, Z, VX, VZ, FX, FZ, BK, GR } = this; let n = 0;
    for (const k of KINDS) for (const a of this.kinds[k].agents) {
      X[n] = a.x; Z[n] = a.z; VX[n] = a.fx * a.u; VZ[n] = a.fz * a.u; FX[n] = a.fx; FZ[n] = a.fz; BK[n] = k === 'bike' ? 1 : 0; GR[n] = a.g; a.j = n++;
    }
    const here = abs(you.y) < 1.5 && !title, shove = min(6, max(2, 1.2 * dist(vx, vz))) * dt;
    if (here) { X[n] = you.x; Z[n] = you.z; VX[n] = vx; VZ[n] = vz; FX[n] = FZ[n] = 0; BK[n] = 2; GR[n] = -1; n++; }
    for (const k of KINDS) for (const a of this.kinds[k].agents) {
      if (!a.mate && (a.tt -= dt) <= 0) {
        const d = abs(a.x - you.x) + abs(a.z - you.z);
        a.tt = d < 55 ? 0.1 : d < 110 ? 0.22 : 0.5; if (hurry) a.sp = hurry(a);
        this.look(a, n);
      }
      this.step(a, dt);
      if (here && !a.bike) { const dx = a.x - you.x, dz = a.z - you.z; if (dx * dx + dz * dz < BUBBLE * BUBBLE) this.aside(a, dx, dz, shove); }
    }
  }
  // ------------------------------------------------------------------ how many, and where
  keep(kind, you, want, jump, drops, title) {
    const K = this.kinds[kind], A = K.agents; this.want[kind] = want;
    // when fewer should be out, the extras leave only where nobody sees it (out of frame, or far off), a few a second
    // (a little slack, so a count on the edge doesn't churn)
    let n = 0, extra = A.length - want - (want > 8 ? 1 : 0), gone = false;
    for (let i = 0; i < A.length; i++) {
      const a = A[i], d = dist(a.x - you.x, a.z - you.z);
      if (d >= K.radius * 1.25 || a.done || extra > 0 && drops > 0 && (d > 170 || !this.sees(a.x, a.z)) && drops-- > 0) { extra--; a.gone = gone = true; if (a.row === 1) a.mate.wide = false; continue; }
      A[n++] = a;
    }
    A.length = n;
    if (gone) for (const a of A) if (a.mate && a.mate.gone) this.alone(a);
    // (while the people themselves are still loading, no more than a few of each)
    let now = min(want, this.cast.length * 7); if (kind === 'bike') now = min(now, this.kinds.ped.agents.length + 2);
    for (let t = jump || title ? now * 2 : 2; t > 0 && A.length < now; t--) this.add(kind, you, jump ? 0 : title ? 40 : this.loading > 0 ? LOADING : UNSEEN, now - A.length);
  }
  // Someone new, or a few friends: at one of the places with room on the path near you, not within `sight` metres in the
  // picture. false: no such place just now.
  add(kind, you, sight, most) {
    const S = this.path[kind]; if (!S.n || !this.cast.length) return false;
    const a = this.person(kind); let room = 0, li = 0, at = 0, dir = 1;
    for (let t = 0, ok = 0; t < 8 && ok < (kind === 'bike' ? 1 : 3); t++) {
      // a random metre of it, by how much each stretch holds
      const r = random() * S.sum; let lo = 0, hi = S.n - 1; while (lo < hi) { const m = lo + hi >> 1; if (S.cum[m] < r) lo = m + 1; else hi = m; }
      a.li = S.li[lo]; a.s = S.s[lo] + random() * S.len[lo]; a.dir = random() < 0.5 ? 1 : -1; this.stand(a);
      const d = dist(a.x - you.x, a.z - you.z);
      if (d < (sight ? BEHIND : ARRIVE) || d < sight && this.sees(a.x, a.z)) continue;
      // (room next to how thinly they are meant to be spread at that distance)
      const c = this.room(kind, a.x, a.z) * sqrt((this.high ? REACH.high : REACH[kind])(d)); if (!c) continue;
      ok++; if (c > room) { room = c; li = a.li; at = a.s; dir = a.dir; }
    }
    if (!room) return false;
    a.li = li; a.s = at; a.dir = dir; this.stand(a); this.enter(a, kind);
    if (kind === 'ped' && this.cast.length >= 6) {
      const r = random(), more = min(most - 1, r < THIRD ? 2 : r < FRIENDS / 2 ? 1 : 0);
      if (more > 0) a.v = min(a.v, 1.1 + random() * 0.2);   // (friends stroll)
      for (let i = 1; i <= more; i++) {
        if (i === 1) { a.wide = true; this.stand(a); a.way = a.yaw; }
        const b = this.person(kind); b.mate = a; b.g = a.g; b.v = a.v; b.row = i;
        b.y = i === 1 ? ABREAST : ABREAST / 2; b.back = i === 1 ? 0.12 : 1.15; this.enter(b, kind);
        b.cyc = (a.cyc + 0.17 + random() * 0.2 + (random() < 0.5 ? 0.45 : 0)) % 1; b.h = 0.97 + 0.06 * ((a.h - 0.97) / 0.06 + 0.35 + random() * 0.3) % 1;   // (never in step)
        b.ur = 1; b.uo = 0;   // (one umbrella between them)
      }
    }
    return true;
  }
  person(kind) { const a = new Agent(kind); a.lane = random(); a.y = a.ex = a.ez = a.back = a.file = a.wait = 0; a.sp = 1; this.dress(a); return a; }
  enter(a, kind) {
    a.u = a.ut = a.mate ? a.v : this.pace(a); a.tt = random() * 0.2; a.yaw = a.mate ? a.mate.yaw : Math.atan2(a.fx, a.fz); a.ex = a.ez = 0;
    if (a.mate) this.beside(a, 0); else a.g = ++this.groups;
    a.ci = this.who(a.x, a.z); a.av = this.cast[a.ci];   // (once they are standing where they start)
    this.kinds[kind].agents.push(a);
  }
  // how far off the nearest person or bike is (to 30 m); 0 where someone is too near to start, or a knot of people is
  room(kind, x, z) {
    let q = 900, knot = 0;
    for (const k of KINDS) {
      const m = START[kind + k] ** 2;
      for (const a of this.kinds[k].agents) {
        const dx = a.x - x, dz = a.z - z, d = dx * dx + dz * dz; if (d < m) return 0;
        if (d < q) q = d; if (d < KNOT_R * KNOT_R && ++knot >= KNOT) return 0;
      }
    }
    return sqrt(q);
  }
  // Which of the cast someone at (x, z) is: the one whose double is furthest off (so friends are never the same person
  // twice, and you seldom see two of anyone, or meet yourself)
  who(x, z, not = null) {
    const D = this.D, n = this.cast.length; D.fill(1e12, 0, n);
    for (const k of KINDS) for (const a of this.kinds[k].agents) if (a !== not) { const dx = a.x - x, dz = a.z - z, d = dx * dx + dz * dz; if (d < D[a.ci]) D[a.ci] = d; }
    if (this.mine >= 0) D[this.mine] = min(D[this.mine], (this.px - x) ** 2 + (this.pz - z) ** 2);
    let best = 0, r = floor(random() * n); for (let i = 0; i < n; i++) { const j = (i + r) % n; if (!i || D[j] > D[best]) best = j; }
    return best;
  }
  // Now and then, out of sight: someone far off comes to where there are too few near you, and one whose double has come near
  // turns into somebody else.
  freshen(you) {
    for (const k of KINDS) {
      const A = this.kinds[k].agents, S = this.path[k]; if (!S.sum || this.high || A.length < this.want[k] * 0.8) continue;
      let near = 0, far = null, fd = 110;
      for (const a of A) { const d = dist(a.x - you.x, a.z - you.z); if (d < CLOSE) near++; else if (d > fd && !a.mate && !a.wide && !this.sees(a.x, a.z)) { fd = d; far = a; } }
      if (far && near < this.want[k] * S.close / S.sum * 0.85 && this.add(k, you, UNSEEN, 1)) far.done = true;
    }
    const A = this.kinds.ped.agents; if (!A.length) return;
    for (let i = 0; i < 6; i++) {
      const a = A[this.turn = (this.turn + 1) % A.length]; let q = a.ci === this.mine ? (a.x - you.x) ** 2 + (a.z - you.z) ** 2 : 144;
      for (const k of KINDS) for (const b of this.kinds[k].agents) if (b !== a && b.ci === a.ci) q = min(q, (a.x - b.x) ** 2 + (a.z - b.z) ** 2);
      if (q < 144 && !this.sees(a.x, a.z)) { a.ci = this.who(a.x, a.z, a); a.av = this.cast[a.ci]; }
    }
  }
  // (the friend they were with has gone: on by themselves, from where they are)
  alone(a) { const x = a.x, z = a.z; a.mate = null; a.back = a.row = 0; a.g = ++this.groups; a.tt = 0; this.stand(a); a.ex = x - a.x; a.ez = z - a.z; a.x = x; a.z = z; }
  // ------------------------------------------------------------------ along the path
  // (a, on line li at s metres, going dir: which segment that is and which way it goes) → its place, no smoothing
  stand(a) {
    const L = this.net.lines[a.li]; let i = 1; while (i < L.L.length - 1 && L.L[i] < a.s) i++; a.i = i;
    this.head(a, L); a.yt = a.y = this.lane(a, L); const k = a.s - L.L[i - 1];
    a.x = L.p[i - 1][0] + a.gx * k - a.fz * a.y; a.z = L.p[i - 1][1] + a.gz * k + a.fx * a.y;
  }
  head(a, L) {
    const p = L.p[a.i - 1], q = L.p[a.i], d = L.L[a.i] - L.L[a.i - 1] || 1e-6;
    a.gx = (q[0] - p[0]) / d; a.gz = (q[1] - p[1]) / d; a.fx = a.gx * a.dir; a.fz = a.gz * a.dir;
  }
  // How far right of the middle of the path they keep: everyone on their own right-hand side, so people coming the other
  // way pass (two friends: one near the middle, the other at the edge); bikes at the kerb of a street.
  lane(a, L) {
    const h = L.w / 2;
    if (a.bike) return L.cls === 1 ? h - 0.5 - 0.2 * a.lane : min(h * 0.5, 0.45 + (h - 0.9) * 0.3);
    const lo = min(0.42, h * 0.45), hi = max(lo, h - 0.45);
    return a.wide ? min(lo, 0.34) + max(0, hi - lo - ABREAST) * a.lane : lo + (hi - lo) * a.lane;
  }
  pace(a) { const c = this.net.lines[a.li].cls; return a.v * (a.sp || 1) * (a.bike && (c === 3 || c === 4) ? 0.7 : 1); }
  // One step on. What a corner, a turn round or a change of line would do all at once (their right-hand side is somewhere
  // else now) is made up over the next few steps (ex, ez), so nobody jumps; they face the way they really go.
  step(a, dt) {
    if (a.mate) return this.beside(a, dt);
    const N = this.net.lines; let L = N[a.li], turned = false; if (a.file > 0) a.file -= dt;
    let ut = a.halt ? 0 : a.ut;   // (halt: standing with a hand up, src/play/people.js)
    if (a.bike) {   // (a rider knows where they are going, and slows down for the corner)
      const v = a.dir > 0 ? a.i : a.i - 1, off = abs(L.L[v] - a.s); if (off < 9) { if (a.pv !== v) this.plan(a, L, v); ut = min(ut, sqrt(a.pc * a.pc + 5 * max(0, off - 0.4))); }
    }
    const du = ut - a.u; a.u += du > 0 ? min(du, SPEED_UP[a.kind] * dt) : max(du, -SLOW_DOWN[a.kind] * dt);
    a.s += a.u * dt * a.dir;
    // (past the end of this segment, or several: the way on from each point they pass)
    for (let k = 0; k < 8 && (a.dir > 0 ? a.s > L.L[a.i] : a.s < L.L[a.i - 1]); k++) { this.on(a, L, a.dir > 0 ? a.i : a.i - 1); L = N[a.li]; turned = true; }
    if (turned) { this.head(a, L); a.yt = this.lane(a, L); a.tt = min(a.tt, 0.03); }
    a.y += near(a.yt - a.y, SIDESTEP[a.kind] * dt);
    const p = L.p[a.i - 1], k = a.s - L.L[a.i - 1]; let x = p[0] + a.gx * k - a.fz * a.y, z = p[1] + a.gz * k + a.fx * a.y;
    if (turned) { a.ex = a.x - x; a.ez = a.z - z; }
    if (a.ex || a.ez) {
      const e = dist(a.ex, a.ez), cut = min(e, dt * min(max(e / 0.45, 0.2), a.bike ? 4 : 1.5)), f = 1 - cut / e;
      a.ex *= f; a.ez *= f; if (e < 0.004) a.ex = a.ez = 0;
      x += a.ex; z += a.ez;
    }
    const vx = (x - a.x) / dt, vz = (z - a.z) / dt; a.x = x; a.z = z; a.go = dist(vx, vz);
    const b = max(0, 0.8 - a.u), t = wrap((a.halt && a.face !== undefined && a.u < 0.3 ? a.face : Math.atan2(vx + a.fx * b, vz + a.fz * b)) - a.yaw); a.yaw = wrap(a.yaw + t * min(1, dt * 8));
    if (a.wide) a.way = wrap(a.way + near(wrap(Math.atan2(a.fx, a.fz) - a.way), 1.8 * dt));
  }
  // Along with a friend: beside them (behind, where the path is narrow or as the third), and round a corner with them as
  // two people go, the one on the outside swinging round
  beside(a, dt) {
    const m = a.mate, tight = m.file > 0 || this.net.lines[m.li].w < 1.5; a.li = m.li; a.i = m.i; a.s = m.s; a.dir = m.dir; a.gx = m.gx; a.gz = m.gz; a.fx = m.fx; a.fz = m.fz; a.u = m.u;
    a.y += near((tight ? 0 : a.row === 1 ? ABREAST : ABREAST / 2) - a.y, 0.7 * dt); a.back += near((tight ? a.row * 1.1 : a.row === 1 ? 0.12 : 1.15) - a.back, 0.7 * dt);
    const s = Math.sin(m.way), c = Math.cos(m.way), x = m.x - c * a.y - s * a.back, z = m.z + s * a.y - c * a.back;
    if (dt > 0) a.go = dist(x - a.x, z - a.z) / dt; a.x = x; a.z = z; a.yaw = wrap(a.yaw + wrap(m.yaw - a.yaw) * min(1, dt * 6));
  }
  // (dx, dz from you, much too near: up to m metres off to the side; the way back to their lane is made up like a corner)
  aside(a, dx, dz, m) {
    const s = (dz * a.fx - dx * a.fz < 0 ? -1 : 1) * min(m, BUBBLE - dist(dx, dz)); a.x -= a.fz * s; a.z += a.fx * s;
    if (a.mate) a.y += s; else { a.ex -= a.fz * s; a.ez += a.fx * s; }
  }
  // At point v of line L, which they have just passed: on along the way they take there
  on(a, L, v) {
    if (a.pv !== v) this.plan(a, L, v);
    const M = this.net.lines[a.pl], over = abs(a.s - L.L[v]); if (a.pe && !a.bike && this.atBuilding(L.p[v])) a.done = true;
    a.li = a.pl; a.dir = a.pd; a.i = a.pd > 0 ? a.pw + 1 : a.pw; a.s = max(0, min(M.len, M.L[a.pw] + over * a.pd)); a.pv = -1;
  }
  // Which way they take at point v of line L. Straight on sooner than round a corner, hardly ever back the way they came,
  // and not into a dead end when there is another way. A walker whose path ends at a building has arrived: in through the
  // door. At any other dead end they turn round.
  plan(a, L, v) {
    const N = this.net, last = L.p.length - 1, end = a.dir > 0 ? v === last : v === 0, forks = N.forksOf(a.li)[v] & (a.bike ? 2 : 1);
    const p = L.p[v]; let sum = 0, to = -1, tv = 0, td = 1; a.pe = false;
    if (!end) { const q = L.p[v + a.dir]; sum = this.keen(p, q, a); to = a.li; tv = v; td = a.dir; }
    if (forks) for (const [i, w] of N.exitsAt(a.kind, p, a.li)) {
      const M = N.lines[i], e = M.p.length - 1;
      for (let d = -1; d <= 1; d += 2) {
        const q = M.p[w + d]; if (!q) continue;
        let k = this.keen(M.p[w], q, a); const f = d > 0 ? e : 0;
        if ((d > 0 ? M.len - M.L[w] : M.L[w]) < 60 && !(N.forksOf(i)[f] & (a.bike ? 2 : 1))) k *= !a.bike && this.atBuilding(M.p[f]) ? 0.2 : 0.02;
        if (a.bike) k *= M.cls === 5 ? 1 : M.cls === 4 && M.w < 2 ? 0.15 : 0.5;
        sum += k; if (random() * sum < k) { to = i; tv = w; td = d; }
      }
    }
    if (to < 0) { a.pe = true; to = a.li; tv = v; td = -a.dir; }
    a.pv = v; a.pl = to; a.pw = tv; a.pd = td;
    const o = N.lines[to].p[tv], q = N.lines[to].p[tv + td], x = q[0] - o[0], z = q[1] - o[1], c = (x * a.fx + z * a.fz) / (dist(x, z) || 1);
    a.pc = c > 0.94 ? 99 : c > 0 ? 2 + 2.5 * c : 2 + 0.8 * c;   // (a right angle at 2 m/s, right round at 1.2)
  }
  // how much they fancy going from o towards q, by how far it is from straight on
  keen(o, q, a) { const x = q[0] - o[0], z = q[1] - o[1], c = (x * a.fx + z * a.fz) / (dist(x, z) || 1); return 0.03 + max(0, (c + 0.6) / 1.6) ** 2; }
  atBuilding(p) { const I = this.net.insideB; return I(p[0] + 2, p[1]) || I(p[0] - 2, p[1]) || I(p[0], p[1] + 2) || I(p[0], p[1] - 2); }
  // ------------------------------------------------------------------ round each other
  // Look around: who will be in the way in the next LOOK seconds (you are someone too), and of a few ways on (a step to
  // either side, slower, a stop) take the one that keeps clear of them with the least fuss. Sets where on the path they
  // want to be (yt) and how fast (ut); the steps follow.
  look(a, n) {
    const L = this.net.lines[a.li], v0 = this.pace(a), y0 = this.lane(a, L), bike = a.bike, fx = a.fx, fz = a.fz, far = 3 + v0 * LOOK;
    const { X, Z, VX, VZ, FX, FZ, BK, GR } = this, Q = this.Q, side = SIDE[a.kind], half = a.wide && a.file <= 0 ? ABREAST / 2 : 0, tail = bike ? HALF_BIKE : 0; let m = 0;
    for (let j = 0; j < n; j++) {
      const dx = X[j] - a.x, dz = Z[j] - a.z; if (dx > far || dx < -far || dz > far || dz < -far || GR[j] === a.g) continue;
      const f = dx * fx + dz * fz, l = dz * fx - dx * fz; if (f < -1.4 - tail || l > 5 || l < -5) continue;
      // (someone right behind: theirs to mind)
      if (f < -0.3 - tail && l < 0.5 && l > -0.5) continue;
      const c = abs(FX[j] * fx + FZ[j] * fz), b = BK[j];
      Q.f[m] = f; Q.l[m] = l - half; Q.vf[m] = VX[j] * fx + VZ[j] * fz; Q.vl[m] = VZ[j] * fx - VX[j] * fz;
      Q.a[m] = ALONG + tail + (b === 1 ? HALF_BIKE * c : 0); Q.b[m] = side[b] + (b === 1 ? HALF_BIKE * (1 - c) : 0) + half;
      // of two who would each be in the other's way, one minds more than the other, so they don't both dither
      Q.k[m] = b === 2 || j < a.j ? 5 : 3.4;
      if (++m === 12) break;
    }
    if (!m) { a.yt = y0; a.ut = v0; a.wait = 0; return; }
    let lead = v0; for (let j = 0; j < m; j++) if (Q.f[j] > 0 && abs(Q.l[j]) < Q.b[j] && Q.vf[j] < lead) lead = max(0, Q.vf[j]);
    const h = L.w / 2, rate = SIDESTEP[a.kind], shifts = SHIFTS[a.kind]; let best = 1e9;
    for (let s = 0; s < shifts.length; s++) {
      const y = y0 + shifts[s], over = abs(y + half) + half - h;
      if (over > 0.55 || over > 0.12 && s && this.net.insideB(a.x + fx - fz * (y - a.y) * 1.3, a.z + fz + fx * (y - a.y) * 1.3)) continue;
      const D = y - a.y, sg = D > 0 ? rate : D < 0 ? -rate : 0, T1 = abs(D) / rate, aside = 0.24 * abs(y - y0) + 0.12 * abs(y - a.yt) + (over > 0 ? over * 0.7 : 0);
      // (someone standing in that lane: no use waiting there)
      let shut = 0; for (let j = 0; j < m; j++) if (Q.f[j] > 0 && abs(Q.vf[j]) < 0.4 && abs(Q.l[j] - D) < Q.b[j] * 0.97) shut = 0.5;
      for (let q = 0; q < 4; q++) {
        const u = q === 0 ? v0 : q === 1 ? lead : q === 2 ? v0 * 0.5 : 0; if (q === 1 && lead === v0) continue;
        let cost = aside + (u < v0 ? shut + 0.9 * (1 - u / v0) : 0);
        for (let j = 0; j < m && cost < best; j++) {
          // closest they come, in lengths of APART: while stepping aside, then going on
          const ka = 1 / Q.a[j], kb = 1 / Q.b[j], px = Q.f[j] * ka, py = Q.l[j] * kb, wx = (Q.vf[j] - u) * ka, w1 = (Q.vl[j] - sg) * kb, w2 = Q.vl[j] * kb;
          let t = max(0, min(T1, LOOK, -(px * wx + py * w1) / (wx * wx + w1 * w1 + 1e-6))), qx = px + wx * t, qy = py + w1 * t, d = qx * qx + qy * qy;
          if (T1 < LOOK) {
            const ox = px + wx * T1, oy = py + w1 * T1, t2 = max(0, min(LOOK - T1, -(ox * wx + oy * w2) / (wx * wx + w2 * w2 + 1e-6)));
            qx = ox + wx * t2; qy = oy + w2 * t2; const e = qx * qx + qy * qy; if (e < d) { d = e; t = T1 + t2; }
          }
          if (d >= 1) continue;
          d = sqrt(d); cost += Q.k[j] * (0.3 + (1 - d) * (1.25 - 0.35 * t));
          // too near already: whichever way gets them apart
          const now = px * px + py * py; if (now < 1) { const r = min(0.6, T1), ex = px + wx * 0.6, ey = py + w1 * r + w2 * (0.6 - r); cost += 4 * max(0, 1 - sqrt(ex * ex + ey * ey)); }
        }
        if (cost < best) { best = cost; a.yt = y; a.ut = u; }
      }
    }
    if (a.wide && a.ut < v0 * 0.6) a.file = FILE;
    if (a.u > 0.15 || a.ut > 0.15 || a.halt) a.wait = 0; else if ((a.wait += a.tt) > WAIT) { a.wait = 0; a.dir = -a.dir; a.y = -a.y; a.pv = -1; this.head(a, L); a.yt = this.lane(a, L); a.ut = v0; }
  }
}
