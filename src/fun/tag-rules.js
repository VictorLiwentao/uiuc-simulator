// Quad Tag, the rules and the computer students' heads: no drawing, no imports, so tools/games-check.mjs can play whole rounds in
// node. Player 0 is you: the game moves you and tells step() where you are; the others run here.
//   world = { trees: [[x, z], ...], solid(x, z): something stands there }
export const ARENA = { x: 1, z: -28, r: 37 };   // on the open lawn, with a row of elms down either side to dodge round
export const ROUND = 75, LAST = 15;             // s; the last seconds count double
export const REACH = 1.4, SAFE = 3, DAZED = 1.1; // m to tag; s nobody can tag you back; s a new IT stands still
const RUN = 6.5, FLEE = 7.25, TIRED = 5.8, CHASE = 8, WIND = 0.24, DASH = 0.4, DASH_V = 13, MISS = 0.75;
const TREE = 0.8, EDGE = 1.2, WAYS = 16;
const hyp = Math.hypot;
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class TagRound {
  // skill 0..1: how quick the computer students are to turn, lunge and run
  constructor({ n = 4, seed = 1, skill = 0.3, world }) {
    this.w = world; this.rand = rng(seed); this.skill = skill; this.t = 0; this.left = ROUND; this.it = 1 + Math.floor(this.rand() * (n - 1)); this.from = -1; this.since = 0; this.events = []; this.over = false;
    this.p = Array.from({ length: n }, (_, i) => {
      const a = Math.PI * (0.5 + i / n * 2), [x, z] = this.open(ARENA.x + Math.cos(a) * 11, ARENA.z + Math.sin(a) * 11);
      return { i, x, z, vx: 0, vz: 0, f: Math.atan2(ARENA.x - x, -(ARENA.z - z)), itT: 0, tags: 0, safe: 0, stun: 0, zoom: 0, breath: 1, think: 0, wx: 0, wz: 0, want: 0, prey: -1, preyT: 0, dash: 0, wind: 0, rest: 0, cool: 1 + i * 0.3, taunt: 0, dodge: 0, close: 0, side: i % 2 ? 1 : -1 };
    });
    this.p[this.it].stun = 1.5;   // (a head start for everyone else)
    this.acorns = Array.from({ length: 3 }, () => ({ x: 0, z: 0, up: 0 })); for (const a of this.acorns) this.drop(a);
  }
  blocked(x, z, r = TREE) { if (this.w.solid && this.w.solid(x, z)) return true; for (const t of this.w.trees) if (Math.abs(t[0] - x) < r && Math.abs(t[1] - z) < r && hyp(t[0] - x, t[1] - z) < r) return true; return false; }
  inside(x, z, m = EDGE) { return hyp(x - ARENA.x, z - ARENA.z) < ARENA.r - m; }
  // the nearest clear spot to (x, z)
  open(x, z) { for (let r = 0; r < 14; r += 0.7) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.inside(X, Z, 2) && !this.blocked(X, Z, 1.3)) return [X, Z]; } return [ARENA.x, ARENA.z]; }
  drop(a) { const an = this.rand() * 6.283, r = Math.sqrt(this.rand()) * (ARENA.r - 6);[a.x, a.z] = this.open(ARENA.x + Math.cos(an) * r, ARENA.z + Math.sin(an) * r); a.up = 1; }
  say(k, o = {}) { this.events.push({ k, ...o }); }

  tag(by, who) {
    const A = this.p[by], B = this.p[who]; this.it = who; this.from = by; this.since = 0; A.tags++; A.safe = SAFE; B.stun = DAZED; B.dash = B.wind = B.rest = 0; B.cool = 1.2; B.prey = -1; A.dash = A.wind = A.rest = 0; A.taunt = 0; this.say('tag', { by, who });
  }
  // one frame. me: { x, z, vx, vz }; returns what happened since the last call (cleared by the next)
  step(dt, me) {
    this.events.length = 0; if (this.over) return this.events;
    const P = this.p, y = P[0]; this.t += dt; this.since += dt; const was = this.left; this.left = Math.max(0, this.left - dt);
    if (me) { y.x = me.x; y.z = me.z; y.vx = me.vx; y.vz = me.vz; }
    if (was > LAST && this.left <= LAST) this.say('last');
    P[this.it].itT += dt * (this.left < LAST ? 2 : 1);
    if (me && !this.inside(y.x, y.z, -1.5) && this.it !== 0) y.itT += dt;   // (off the lawn counts as being IT)
    for (const p of P) { p.safe -= dt; p.stun -= dt; p.zoom -= dt; p.cool -= dt; p.taunt -= dt; p.dodge -= dt; p.close -= dt; if (p.i || !me) this.mind(p, dt); }
    for (const a of this.acorns) { if (a.up <= 0) { a.up += dt / 4; if (a.up > 0) this.drop(a); continue; } for (const p of P) if (hyp(p.x - a.x, p.z - a.z) < 1.1) { a.up = -1; p.zoom = 2.2; p.breath = 1; this.say('acorn', { who: p.i, x: a.x, z: a.z }); break; } }
    // tags
    const I = P[this.it]; if (I.stun <= 0) for (const p of P) {
      if (p === I || p.safe > 0) continue; const d = hyp(p.x - I.x, p.z - I.z), r = REACH + (I.i === 0 ? 0.25 : 0);
      if (d < r) { this.tag(I.i, p.i); break; }
      // a lunge that went by
      if (I.dash > 0 && d < 2.5) p.close = 0.35;
    }
    if (this.left <= 0) { this.over = true; this.say('end'); }
    return this.events;
  }
  // ---- what a computer student does
  mind(p, dt) {
    const it = this.it === p.i;
    if (p.stun > 0) { this.move(p, dt, 0, 0, 0, 30); return; }
    if (it) this.hunt(p, dt); else this.flee(p, dt);
  }
  hunt(p, dt) {
    const P = this.p;
    if (p.rest > 0) { p.rest -= dt; this.move(p, dt, p.vx, p.vz, 2.2, 26); return; }
    if (p.dash > 0) {
      p.dash -= dt; this.move(p, dt, p.wx, p.wz, DASH_V, 200);
      if (p.dash <= 0) { p.rest = MISS * 0.85; p.cool = 1.1 - this.skill * 0.6; const v = P[p.prey]; if (v && this.it === p.i && v.close > 0) this.say('dodge', { by: p.i, who: v.i }); } return;
    }
    // whom to go for: whoever is near, and you a little more than the others; it takes a while to change its mind
    p.preyT -= dt; let v = P[p.prey];
    if (!v || p.preyT <= 0 || v.safe > 0.5) {
      let b = 1e9; v = null; for (const q of P) { if (q === p || q.safe > 1) continue; const d = hyp(q.x - p.x, q.z - p.z) * (q.i === 0 ? 0.8 : 1) * (q.i === p.prey ? 1.25 : 1) + this.rand() * (this.since > 9 ? 0 : 5) + (q.i === this.from ? 9 : 0); if (d < b) { b = d; v = q; } }
      if (!v) { this.move(p, dt, 0, 0, 0, 20); return; } p.prey = v.i; p.preyT = 4 + this.rand() * 3;
    }
    const dx = v.x - p.x, dz = v.z - p.z, d = hyp(dx, dz) || 1, lead = Math.min(0.7, d / 13);
    if (p.wind > 0) {   // winding up: it shows where the lunge will go, and it goes there whatever you do
      p.wind -= dt; this.move(p, dt, p.wx, p.wz, 6.4, 30); if (p.wind <= 0) { p.dash = DASH; this.say('lunge', { by: p.i, who: v.i }); } return;
    }
    if (d < 3.4 && d > 1.2 && p.cool <= 0 && v.safe <= 0) { p.wind = WIND + (1 - this.skill) * 0.08; const m = p.wind + 0.16, X = v.x + v.vx * m - p.x, Z = v.z + v.vz * m - p.z, l = hyp(X, Z) || 1; p.wx = X / l; p.wz = Z / l; return; }
    this.steer(p, dt, v.x + v.vx * lead, v.z + v.vz * lead, CHASE + this.skill * 0.35 + (p.zoom > 0 ? 1.6 : 0) + Math.min(1.8, Math.max(0, this.since - 7) * 0.2), null);
  }
  flee(p, dt) {
    const I = this.p[this.it], dx = p.x - I.x, dz = p.z - I.z, d = hyp(dx, dz) || 1, hot = d < 7.5 && I.stun <= 0.2;
    p.breath = Math.max(0, Math.min(1, p.breath + dt * (hot ? -0.42 : 0.22)));
    const top = (hot ? (p.breath > 0.05 ? FLEE : TIRED) : RUN) + this.skill * 0.2 + (p.zoom > 0 ? 1.6 : 0) - (hot ? Math.min(1.5, Math.max(0, this.since - 7) * 0.15) : 0);   // (nobody is IT for ever: the longer, the slower the others)
    // a lunge is coming: a sharp step to the side
    if (I.wind > 0 && I.prey === p.i && p.dodge <= 0) { p.dodge = 1.6; p.side = this.rand() < 0.5 ? -1 : 1; p.duck = this.rand() < (0.3 + this.skill * 0.3) * (this.since > 10 ? 0.3 : 1) ? 0.55 : 0; }
    if (p.duck > 0) { p.duck -= dt; this.move(p, dt, -dz / d * p.side + dx / d * 0.35, dx / d * p.side + dz / d * 0.35, top + 0.4, 34); return; }
    // plenty of room: stop, turn round and wave
    if (d > 15 && p.taunt < -7 && this.t > 4 && this.rand() < dt * 0.35) { p.taunt = 1.8; this.say('taunt', { who: p.i }); }
    if (p.taunt > 0 && d > 9) { this.move(p, dt, 0, 0, 0, 16); const want = Math.atan2(-dx, dz); p.f += Math.atan2(Math.sin(want - p.f), Math.cos(want - p.f)) * Math.min(1, dt * 8); return; }
    if (p.taunt > 0) p.taunt = 0;
    // an acorn that is nearer to me than IT is to it
    let goal = null; if (!hot || p.breath < 0.3) for (const a of this.acorns) if (a.up > 0) { const m = hyp(a.x - p.x, a.z - p.z); if (m < 15 && m + 3 < hyp(a.x - I.x, a.z - I.z) && (!goal || m < goal.m)) goal = { x: a.x, z: a.z, m }; }
    if (goal) { this.steer(p, dt, goal.x, goal.z, top, I); return; }
    this.steer(p, dt, null, null, d > 13 ? 3.2 : top, I);
  }
  // of sixteen ways to go, the best: towards (gx, gz), or away from `from`; round trees and people, never over the edge
  steer(p, dt, gx, gz, v, from) {
    p.think -= dt;
    if (p.think <= 0) {
      p.think = 0.12 + this.rand() * 0.1; let best = -1e9; const fx = from ? from.x + from.vx * 0.4 : 0, fz = from ? from.z + from.vz * 0.4 : 0, d0 = from ? hyp(p.x - fx, p.z - fz) : 0;
      for (let k = 0; k < WAYS; k++) {
        const a = k / WAYS * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); let s = 0;
        if (gx !== null) { const g = hyp(gx - p.x, gz - p.z) || 1; s += (x * (gx - p.x) + z * (gz - p.z)) / g * 3; }
        if (from) s += (hyp(p.x + x * 3 - fx, p.z + z * 3 - fz) - d0) * (d0 < 6 ? 1.1 : gx !== null ? 0.4 : 0.7);
        for (const m of [1.2, 2.4, 4]) { const X = p.x + x * m, Z = p.z + z * m; if (this.blocked(X, Z, 1.15)) s -= 7 / m; if (!this.inside(X, Z, EDGE + 0.6)) s -= m > 3 ? 1.6 : 6; }
        // not into a corner: some of the lawn's middle in every choice
        s -= hyp(p.x + x * 4 - ARENA.x, p.z + z * 4 - ARENA.z) / ARENA.r * (from ? 1.5 : 0.2);
        for (const q of this.p) if (q !== p && q !== from && gx === null) { const X = q.x - p.x - x * 1.5, Z = q.z - p.z - z * 1.5; if (X * X + Z * Z < 2.2) s -= 1.2; }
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
    const sp = hyp(p.vx, p.vz); if (sp > 0.6) { const w = Math.atan2(p.vx, -p.vz); p.f += Math.atan2(Math.sin(w - p.f), Math.cos(w - p.f)) * Math.min(1, dt * 12); }
  }
  // least time as IT first
  table() { return this.p.map(p => ({ i: p.i, t: p.itT, tags: p.tags })).sort((a, b) => a.t - b.t || a.i - b.i); }
}
