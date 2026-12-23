// Somebody on a small round world: down is towards the middle of whichever ball is nearest, walking goes round it, and a
// jump high enough lets go of one ball and lands on the next. The moves themselves are moves.js, the same as on campus.
// Rules only (three.js for its vectors): tools/planet-check.mjs plays whole levels with them.
//
// A ball: { c, R, solids }. A solid stands on the ball at direction d: 'cyl' (r, h), 'box' (t: which way its length points,
// w and l: half sizes, h), both with flat tops, or 'cap' (r measured over the ground, h), whose top is round like the ball.
// A slab: { slab: true, c, up, r }: a flat round thing to stand on in between; it may move (its c is set by the level).
import * as THREE from 'three';
import { Moves } from '../moves.js';

const V = () => new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), RAD = 0.35, TALL = 1.7;
export const TUNE = { g: 15, gCut: 34, gFall: 19, maxFall: 22, leapSpeed: 12.5, stompUp: 9.8 };

export function solid(s) { const d = s.d.clone().normalize(), t = (s.t || new THREE.Vector3(0.13, 1, 0.37)).clone(); t.addScaledVector(d, -t.dot(d)).normalize(); return { ...s, d, e1: V().crossVectors(t, d).normalize(), e2: t }; }

export class Body {
  constructor(balls) {
    this.balls = balls; this.m = new Moves(TUNE); this.r = RAD; this.pos = V(); this.up = V().set(0, 1, 0); this.fwd = V().set(0, 0, -1); this.speed = 0; this.ball = balls[0]; this.h = 0; this.airT = 0; this.safe = { ball: null, dir: V(), fwd: V() };
    this.wall = null; this.a = V(); this.b = V(); this.q = V(); this.vel = V(); this.n = V(); this.moved = 0; this.last = null; this.hit = null;
    for (const b of balls) { b.solids = (b.solids || []).map(solid); b.was = b.c.clone(); }
  }
  place(ball, dir, fwd, h = 0) { this.ball = ball; if (ball.slab) { this.up.copy(ball.up); this.pos.copy(ball.c).addScaledVector(ball.up, h); } else { this.up.copy(dir).normalize(); this.pos.copy(ball.c).addScaledVector(this.up, ball.R + h); } this.fwd.copy(fwd); this.flat(this.fwd); this.speed = 0; this.m.reset(); this.h = h; this.airT = 0; this.wall = null; if (h > 0.05) { this.m.mode = 'fall'; this.m.air = 1; } }
  flat(v) { v.addScaledVector(this.up, -v.dot(this.up)); if (v.lengthSq() < 1e-8) v.set(this.up.y, this.up.z, this.up.x).addScaledVector(this.up, -(this.up.x * this.up.y + this.up.y * this.up.z + this.up.z * this.up.x)); return v.normalize(); }
  height(b, p) { return b.slab ? this.q.subVectors(p, b.c).dot(b.up) : p.distanceTo(b.c) - b.R; }
  // where p is in a solid's own axes: out[0], out[1] across its foot, out[2] along it up from the ground
  local(b, s, p, o) { const q = this.q.subVectors(p, b.c); if (s.k === 'cap') { const L = q.length() || 1, a = Math.acos(clamp(q.dot(s.d) / L, -1, 1)), x = q.dot(s.e1), y = q.dot(s.e2), l = Math.hypot(x, y) || 1; o[0] = x / l * a * b.R; o[1] = y / l * a * b.R; o[2] = L - b.R; } else { o[0] = q.dot(s.e1); o[1] = q.dot(s.e2); o[2] = q.dot(s.d) - b.R; } return o; }
  over(s, o, g = 0) { return s.k === 'box' ? Math.abs(o[0]) < s.w + g && Math.abs(o[1]) < s.l + g : Math.hypot(o[0], o[1]) < s.r + g; }
  // the ground under p on ball b that feet at height h (plus up) are above
  floor(b, p, h, up = 0.2) {
    if (b.slab) return h > -0.25 && Math.hypot(...this.flatOn(b, p)) < b.r ? 0 : -1e9;
    let top = 0; const o = this._o || (this._o = [0, 0, 0]); this.on = null;
    for (const s of b.solids) { if (s.off || s.thin) continue; this.local(b, s, p, o); if (o[2] < -b.R * 0.6 || !this.over(s, o)) continue; let t = s.h; if (s.k !== 'cap') { const L = this.q.length(), c = this.q.dot(s.d) / L; t = (b.R + s.h) / c - b.R; } if (t > top && t <= h + up) { top = t; this.on = s; } }
    return top;
  }
  flatOn(b, p) { const q = this.q.subVectors(p, b.c), k = q.dot(b.up); return [Math.sqrt(Math.max(0, q.lengthSq() - k * k)), 0]; }
  blocked(b, p, h) { const o = [0, 0, 0]; if (b.slab) return false; for (const s of b.solids) { if (s.off) continue; this.local(b, s, p, o); if (o[2] > -b.R * 0.6 && this.over(s, o) && h < s.h - 0.05) return true; } return false; }
  // out of whatever stands in the way at feet height h; the way out goes to this.n, true if there was something
  resolve(b, p, h) {
    if (b.slab) return false; let hit = false; const o = [0, 0, 0]; this.hit = null;
    for (const s of b.solids) {
      if (s.off || h > s.h - 0.2) continue; this.local(b, s, p, o); if (o[2] < -b.R * 0.6 || !this.over(s, o, RAD)) continue;
      let dx = 0, dy = 0; if (s.k === 'box') { const ex = s.w + RAD - Math.abs(o[0]), ey = s.l + RAD - Math.abs(o[1]); if (ex < ey) dx = ex * Math.sign(o[0] || 1); else dy = ey * Math.sign(o[1] || 1); } else { const d = Math.hypot(o[0], o[1]) || 1e-6, k = s.r + RAD - d; dx = o[0] / d * k; dy = o[1] / d * k; }
      const L = Math.hypot(dx, dy); if (L < 1e-6) continue; hit = true; this.hit = s;
      if (s.k === 'cap') { this.n.copy(p).sub(b.c).normalize(); this.n.addScaledVector(s.d, -this.n.dot(s.d)).negate(); this.a.copy(p).sub(b.c).normalize(); this.n.copy(s.d).addScaledVector(this.a, -s.d.dot(this.a)).normalize().negate(); } else this.n.copy(s.e1).multiplyScalar(dx / L).addScaledVector(s.e2, dy / L);
      p.addScaledVector(this.n, Math.min(L, 0.5));
    }
    return hit;
  }
  velocity(out = this.vel) { return out.copy(this.fwd).multiplyScalar(this.speed).addScaledVector(this.up, this.m.vy); }
  // the nearest ball holds you; the one you are on a little longer. A slab only from above
  nearest() {
    let best = null, bd = 1e9; const p = this.pos;
    for (const b of this.balls) { if (b.off) continue; let d; if (b.slab) { const h = this.height(b, p), [l] = this.flatOn(b, p); if (l > b.r + 0.2 || h < -0.3 || h > 6 || (this.ball !== b && this.vel.copy(this.fwd).multiplyScalar(this.speed).addScaledVector(this.up, this.m.vy).dot(b.up) > 1)) continue; d = h - 3; } else d = this.height(b, p); if (b === this.ball) d -= 0.6; if (d < bd) { bd = d; best = b; } }
    return best || this.ball;
  }
  // inp { dir: which way (a vector) or null, mag, press, held, duckPress, duck, sprint }
  step(dt, inp) {
    const m = this.m, p = this.pos; for (const b of this.balls) if (b.slab) { if (b === this.ball && !b.off) p.add(this.a.subVectors(b.c, b.was)); b.was.copy(b.c); }
    if (m.mode !== 'ledge') { const b = this.nearest(); if (b !== this.ball) { this.velocity(); const from = this.ball; this.ball = b; if (b.slab) this.up.copy(b.up); else this.up.copy(p).sub(b.c).normalize(); const vy = this.vel.dot(this.up); this.vel.addScaledVector(this.up, -vy); const hs = this.vel.length(); m.vy = Math.max(vy, -9); if (hs > 0.5) { this.fwd.copy(this.vel).normalize(); this.speed = Math.min(hs, 9); } else this.flat(this.fwd); if (!m.airborne) { m.mode = 'fall'; m.air = 1; } if (m.mode === 'leap' || m.mode === 'flip') m.mode = 'fall'; this.wall = null; if (this.onBall) this.onBall(b, from); } }
    const B = this.ball; if (B.slab) this.up.copy(B.up); else this.up.copy(p).sub(B.c).normalize(); this.flat(this.fwd); let h = this.height(B, p); const mag = inp.dir ? inp.mag : 0, w = this.b; if (mag) { w.copy(inp.dir); this.flat(w); }
    const turn = m.turning; if (mag && turn) { const c = clamp(this.fwd.dot(w), -1, 1), s = this.a.crossVectors(this.fwd, w).dot(this.up), d = Math.atan2(s, c); this.fwd.applyAxisAngle(this.up, Math.abs(d) > 2.4 && !m.airborne && this.speed < 1.5 ? d : d * Math.min(1, dt * turn)); }
    // hands
    let wall = null, ledge = null; const W = this.wall;
    if (W && m.airborne) {
      this.n.copy(W.n); this.flat(this.n); const to = mag ? -w.dot(this.n) * mag : 0; wall = { n: W, toward: Math.max(to, m.mode === 'leap' ? -this.fwd.dot(this.n) : 0) };
      if (to > 0.3 || m.mode === 'leap' || m.mode === 'dive') { this.a.copy(p).addScaledVector(this.n, -(RAD + 0.45)); const top = this.floor(B, this.a, h, m.k.ledgeHi), up = top - h; if (up > m.k.ledgeLo && up < m.k.ledgeHi && !this.blocked(B, this.a, top + 0.2)) { ledge = { up, top, at: this.a.clone() }; } }
      if (h > W.s.h - 0.9) wall = null;
    }
    const f0 = this.floor(B, p, h, 0.35), on = m.airborne ? h <= f0 + 0.002 && m.vy <= 0 : h - f0 < 0.42; const pw = this.wall;
    m.on.any = (k, d) => { if (k === 'wall') { this.fwd.copy(pw.n); this.flat(this.fwd); this.wall = null; } if (k === 'ledge') this.from = { p: p.clone(), h }; this.last = k; if (this.onMove) this.onMove(k, d); };
    this.speed = m.step(dt, { press: inp.press, held: inp.held, duckPress: inp.duckPress, duck: inp.duck, mag, sprint: inp.sprint }, { ground: on, speed: this.speed, wall, ledge }); this.moved = 0;
    if (m.mode === 'ledge') { const L = m.ledge, u = Math.min(1, m.t / m.k.ledgeT), sm = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)); this.a.lerpVectors(this.from.p, L.at, sm((u - 0.5) / 0.5)).sub(B.c).normalize(); this.h = this.from.h + (L.top - this.from.h) * sm(u / 0.72); p.copy(B.c).addScaledVector(this.a, B.R + this.h); this.wall = null; this.up.copy(this.a); return; }
    // along the ground (round the ball: the height stays), then up or down
    const st = Math.max(1, Math.ceil(Math.abs(this.speed) * dt / 0.25)); let hit = false; const p0 = this.a.copy(p); p0.x = p.x; const x0 = p.x, y0 = p.y, z0 = p.z;
    for (let i = 0; i < st; i++) { p.addScaledVector(this.fwd, this.speed * dt / st); if (this.resolve(B, p, h)) { hit = true; this.wn = (this.wn || V()).copy(this.n); this.ws = this.hit; } if (!B.slab) { this.up.copy(p).sub(B.c).normalize(); p.copy(B.c).addScaledVector(this.up, B.R + h); this.flat(this.fwd); } }
    this.moved = Math.hypot(p.x - x0, p.y - y0, p.z - z0); if (hit) { this.wall = { n: this.wn.clone(), s: this.ws }; this.wallAt = 0; } else if (this.wall && (this.wallAt += dt) > 0.08) this.wall = null;
    if (hit && m.mode === 'dive' && -this.fwd.dot(this.flat(this.wn)) > 0.7) { this.speed = 0; m.mode = 'fall'; m.stage = 0; m.vy = Math.min(m.vy, 1); if (this.onMove) this.onMove('bonk', { hard: 0 }); }
    const h0 = h; if (m.airborne) { h += m.vy * dt; const f = this.floor(B, p, Math.max(h, h0), 0.2); if (h <= f && m.vy <= 0 && f > -1e8) h = f; } else { const f = this.floor(B, p, h, 0.35); if (h - f < 0.42) h = f; }
    if (B.slab) p.addScaledVector(B.up, h - this.height(B, p)); else p.copy(B.c).addScaledVector(this.up, B.R + h); this.h = h;
    this.airT = m.airborne ? this.airT + dt : 0; if (!m.airborne && !B.slab) { this.safe.ball = B; this.safe.dir.copy(this.up); this.safe.fwd.copy(this.fwd); }
  }
  knock(from) { const m = this.m; if (m.mode === 'ledge' || m.mode === 'stomp') return false; this.a.subVectors(this.pos, from); this.flat(this.a); this.fwd.copy(this.a); this.speed = 7; m.mode = 'fall'; m.t = 1; m.vy = 6.5; m.air = 1; m.stage = 0; return true; }
}
