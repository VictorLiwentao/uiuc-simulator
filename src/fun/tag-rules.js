// Quad Tag, the rules and the heads of the students who run from you: no drawing, no imports, so tools/games-check.mjs can play whole
// rounds in node. You are IT, all the time. p[0] is you: the game moves you and tells step() where you are and when you dive.
//   · Dive at somebody within SURE metres and you have them. From further off they see it coming and step aside.
//   · Every tag puts seconds back on the clock, a little fewer each time; tags close together are a streak.
//   · They run faster as you catch more, and tire when you stay on them. Every seventh is the golden one: worth three.
//   world = { trees: [[x, z], ...], solid(x, z): something stands there }
export const ARENA = { x: 1, z: -28, r: 29 };                 // on the open lawn, with the elms down either side to dodge round
export const CLOCK = 30, MOST = 40;                           // s to begin with; s the clock can hold
export const SURE = 6.2, SIGHT = 13, WIDE = 1.05, TOUCH = 1.35; // m a dive can't miss from; m you can aim; rad to either side; m that count as caught
export const DIVE = { v: 19, t: 0.42, rest: 0.42 };           // m/s, s, s before the next one after a miss
export const RUN_V = 8.6, STREAK = 3;                         // m/s you run; s a streak waits for the next tag
export const MEDALS = [['gold', 18], ['silver', 12], ['bronze', 6]];
const TREE = 0.8, EDGE = 1.2, WAYS = 16, hyp = Math.hypot;
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const back = (n) => Math.max(1.15, 3.1 - n * 0.075);   // s the n-th tag gives back

export class TagRound {
  constructor({ n = 5, seed = 1, world }) {
    this.w = world; this.rand = rng(seed); this.t = 0; this.left = CLOCK; this.score = 0; this.tags = 0; this.chain = 0; this.best = 0; this.chainT = 0; this.dive = null; this.cool = 0; this.aim = null; this.events = []; this.over = false; this.gold = 0;
    this.p = Array.from({ length: n }, (_, i) => {
      const a = Math.PI * (1.5 + (i - (n) / 2) / n * 1.1), [x, z] = i ? this.open(ARENA.x + Math.cos(a) * 11, ARENA.z + 11 + Math.sin(a) * 12) : this.open(ARENA.x, ARENA.z + 12);
      return { i, x, z, vx: 0, vz: 0, f: i ? 0 : 0, safe: 0, stun: 0, breath: 1, think: 0, duck: 0, juke: 0, side: i % 2 ? 1 : -1, taunt: 0 };
    });
  }
  blocked(x, z, r = TREE) { if (this.w.solid && this.w.solid(x, z)) return true; for (const t of this.w.trees) if (Math.abs(t[0] - x) < r && Math.abs(t[1] - z) < r && hyp(t[0] - x, t[1] - z) < r) return true; return false; }
  inside(x, z, m = EDGE) { return hyp(x - ARENA.x, z - ARENA.z) < ARENA.r - m; }
  open(x, z) { for (let r = 0; r < 14; r += 0.7) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.inside(X, Z, 2) && !this.blocked(X, Z, 1.3)) return [X, Z]; } return [ARENA.x, ARENA.z]; }
  say(k, o = {}) { this.events.push({ k, ...o }); }
  // whom a dive would go for now, facing f: the nearest in front of you
  pick(f) { const y = this.p[0]; let b = null, bs = 1e9; for (const p of this.p) if (p.i && p.safe <= 0) { const dx = p.x - y.x, dz = p.z - y.z, d = hyp(dx, dz), a = Math.abs(wrap(Math.atan2(dx, -dz) - f)); if (d > SIGHT || (a > WIDE && d > 3)) continue; const s = d + a * 4 - (p.i === this.gold ? 2 : 0); if (s < bs) { bs = s; b = p; } } return b; }
  sure(p) { const y = this.p[0]; return hyp(p.x - y.x, p.z - y.z) < SURE; }

  // one frame. me: { x, z, vx, vz, f: the way you face or look, dive: you ask for one }. Returns what happened since the last call (cleared by the next)
  step(dt, me) {
    this.events.length = 0; if (this.over) return this.events;
    const P = this.p, y = P[0]; this.t += dt; const was = this.left; this.left = Math.max(0, this.left - dt); y.x = me.x; y.z = me.z; y.vx = me.vx; y.vz = me.vz; y.f = me.f;
    this.cool -= dt; if (this.chain && (this.chainT -= dt) <= 0) { this.say('cold', { n: this.chain }); this.chain = 0; }
    if (was > 5 && this.left <= 5) this.say('hurry');
    this.aim = this.dive ? P[this.dive.to] || null : this.pick(me.f);
    if (me.dive && !this.dive && this.cool <= 0) {
      const v = this.aim, sure = !!v && this.sure(v); this.dive = { t: 0, to: v ? v.i : -1, sure, f: v ? Math.atan2(v.x - y.x, -(v.z - y.z)) : me.f }; this.say('dive', { who: v ? v.i : -1, sure });
      if (v && !sure) { v.duck = 0.5; v.side = this.rand() < 0.5 ? -1 : 1; }
    }
    const D = this.dive; if (D) {
      D.t += dt; const v = P[D.to]; if (v && D.sure) D.f = Math.atan2(v.x + v.vx * 0.06 - y.x, -(v.z + v.vz * 0.06 - y.z));
      if (D.t > DIVE.t + (D.sure ? 0.12 : 0)) { this.dive = null; this.cool = DIVE.rest; this.say('miss', { who: D.to }); }
    }
    for (const p of P) { if (!p.i) continue; p.safe -= dt; p.stun -= dt; p.taunt -= dt; this.flee(p, dt); }
    for (const p of P) if (p.i && p.safe <= 0) { const d = hyp(p.x - y.x, p.z - y.z); if (d < (this.dive ? TOUCH + 0.35 : TOUCH) && !(p.duck > 0 && !this.dive)) { this.catch(p); break; } }
    if (this.left <= 0) { this.over = true; this.say('end'); }
    return this.events;
  }
  catch(p) {
    const gold = p.i === this.gold, y = this.p[0], d = hyp(p.x - y.x, p.z - y.z) || 1; this.tags++; this.chain++; this.best = Math.max(this.best, this.chain); this.chainT = STREAK; const pts = (gold ? 3 : 1) + (this.chain >= 5 ? 1 : 0); this.score += pts; this.left = Math.min(MOST, this.left + back(this.tags) + (gold ? 2 : 0));
    p.stun = 0.75; p.safe = 2.6; p.duck = 0; p.breath = 1; p.vx = (p.x - y.x) / d * 5; p.vz = (p.z - y.z) / d * 5; this.dive = null; this.cool = 0; if (gold) this.gold = 0;
    this.say('tag', { who: p.i, gold, n: this.chain, pts });
    if (this.tags % 7 === 6) { let b = null, bd = -1; for (const q of this.p) if (q.i && q !== p) { const e = hyp(q.x - y.x, q.z - y.z); if (e > bd) { bd = e; b = q; } } if (b) { this.gold = b.i; this.say('gold', { who: b.i }); } }
  }
  // how fast they are: a little faster for every one you catch, never faster than you
  top(p) { return Math.min(8.15, 6.3 + this.tags * 0.045) + (p.i === this.gold ? 0.35 : 0); }
  flee(p, dt) {
    const I = this.p[0], dx = p.x - I.x, dz = p.z - I.z, d = hyp(dx, dz) || 1, hot = d < 8;
    if (p.stun > 0) { this.move(p, dt, 0, 0, 0, 14); return; }
    p.breath = Math.max(0, Math.min(1, p.breath + dt * (hot && p.safe <= 0 ? -0.34 : 0.3)));
    const top = p.safe > 0 ? 9.4 : hot ? this.top(p) * (p.breath > 0.05 ? 1 : 0.8) : this.top(p) * 0.86;
    if (p.duck > 0) { p.duck -= dt; this.move(p, dt, -dz / d * p.side + dx / d * 0.25, dx / d * p.side + dz / d * 0.25, 9.6, 60); return; }   // (a sharp step to the side)
    // plenty of room: stop, turn round and wave
    if (d > 13 && p.taunt < -4 && this.rand() < dt * 0.5) { p.taunt = 1.5; this.say('taunt', { who: p.i }); }
    if (p.taunt > 0 && d > 8) { this.move(p, dt, 0, 0, 0, 16); p.f += wrap(Math.atan2(-dx, dz) - p.f) * Math.min(1, dt * 8); return; }
    p.taunt = Math.min(p.taunt, 0); this.steer(p, dt, d > 11 ? 2.6 : top, I);
  }
  // of sixteen ways to go, the best: away from `from`, round trees and people, never over the edge, and not all to the same corner
  steer(p, dt, v, from) {
    p.think -= dt;
    if (p.think <= 0) {
      p.think = 0.12 + this.rand() * 0.1; let best = -1e9; const fx = from.x + from.vx * 0.4, fz = from.z + from.vz * 0.4, d0 = hyp(p.x - fx, p.z - fz);
      for (let k = 0; k < WAYS; k++) {
        const a = k / WAYS * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); let s = (hyp(p.x + x * 3 - fx, p.z + z * 3 - fz) - d0) * (d0 < 6 ? 1.1 : 0.7);
        for (const m of [1.2, 2.4, 4]) { const X = p.x + x * m, Z = p.z + z * m; if (this.blocked(X, Z, 1.15)) s -= 7 / m; if (!this.inside(X, Z, EDGE + 0.6)) s -= m > 3 ? 1.6 : 6; }
        s -= hyp(p.x + x * 4 - ARENA.x, p.z + z * 4 - ARENA.z) / ARENA.r * 1.7;
        for (const q of this.p) if (q !== p && q.i) { const X = q.x - p.x - x * 1.5, Z = q.z - p.z - z * 1.5; if (X * X + Z * Z < 2.2) s -= 1.2; }
        const l = hyp(p.vx, p.vz); if (l > 1) s += (x * p.vx + z * p.vz) / l * 0.7;
        s += this.rand() * 0.35; if (s > best) { best = s; p.dx = x; p.dz = z; }
      }
    }
    this.move(p, dt, p.dx || 0, p.dz || 0, v, 24);
  }
  move(p, dt, x, z, v, acc) {
    const l = hyp(x, z) || 1, tx = x / l * v - p.vx, tz = z / l * v - p.vz, m = hyp(tx, tz), k = m > 0 ? Math.min(1, acc * dt / m) : 0; p.vx += tx * k; p.vz += tz * k;
    const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    // a wall or a trunk: along it, or stop
    if (!this.blocked(nx, nz, TREE) || this.blocked(p.x, p.z, TREE)) { p.x = nx; p.z = nz; }
    else {
      let ok = false; for (const a of [0.7, -0.7, 1.4, -1.4]) { const c = Math.cos(a), s = Math.sin(a), X = p.vx * c - p.vz * s, Z = p.vx * s + p.vz * c; if (!this.blocked(p.x + X * dt, p.z + Z * dt, TREE)) { p.vx = X; p.vz = Z; p.x += X * dt; p.z += Z * dt; ok = true; break; } }
      if (!ok) { p.vx = p.vz = 0; } p.think = 0;
    }
    const d = hyp(p.x - ARENA.x, p.z - ARENA.z), R = ARENA.r - 0.8; if (d > R) { p.x = ARENA.x + (p.x - ARENA.x) * R / d; p.z = ARENA.z + (p.z - ARENA.z) * R / d; p.think = 0; }
    const sp = hyp(p.vx, p.vz); if (sp > 0.6) p.f += wrap(Math.atan2(p.vx, -p.vz) - p.f) * Math.min(1, dt * 12);
  }
}
