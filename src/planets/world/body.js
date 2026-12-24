// Somebody on a big round world (land.js). The moves are moves.js, the same as on campus; this file gives them the ground,
// the walls and the edges, and adds the ways of getting about that only the worlds have: rails to slide on, vines to swing
// from, wind to hang in, long flights from a launcher, and ground that is slippery. Rules only, no drawing.
//
// ride: what has hold of you instead of your own feet. { k: 'rail' | 'vine' | 'fly' | anything, step(body, dt, inp) -> false when
// it is over }. A world can bring its own (a snowball, a cart). For the picture (stage.js) a ride may have: legs: they go on
// running; lean: a vector, which way is up for the person; cam: { auto, dist, fov }; pose(char, t, obj): turns their joints.
import * as THREE from 'three';
import { Moves } from '../../moves.js';
import { TALL } from './land.js';

const V = () => new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
export const RAD = 0.35, STEEP = 1.35;   // (steeper ground than this: a wall)
// Kinder than on campus: a jump clears a step as high as you are, and a press a little early or late still counts
export const TUNE = { g: 17, gCut: 34, gFall: 21, maxFall: 25, leapSpeed: 13, stompUp: 11, jump: [8.5, 9.8, 12.2], coyote: 0.18, buffer: 0.2, chain: 0.3, ledgeLo: 0.35, ledgeHi: 2.5, ledgeT: 0.3, airAcc: 24, airTurn: 6.5, wallGrace: 0.22, wallSlide: 1.9 };
// A jump that nearly lands on something, lands on it: this far outside an edge [m] you are drawn in, this fast at most [m/s]
export const AID = { reach: 1.5, speed: 4.2, far: 1.3 };

export class Body {
  constructor(land) {
    this.land = land; this.m = new Moves(TUNE); this.pos = V(); this.up = V().set(0, 1, 0); this.fwd = V().set(0, 0, -1); this.speed = 0; this.h = 0; this.airT = 0; this.wall = null; this.on = null; this.ride = null; this.lift = 0; this.gust = V(); this.push = V(); this.carry = V(); this.vh = V(); this.grip = 1; this.vel = V(); this.moved = 0;
    this.a = V(); this.b = V(); this.w = V(); this.n = V(); this.q = V(); this.rider = { p: this.pos, fwd: this.fwd, s: null }; this.safe = { p: V(), fwd: V() }; this.keep = { p: V(), fwd: V(), t: 0 }; this.no = new Map(); this.past = []; this.t = 0;
  }
  place(d, fwd, h = 0) { this.up.copy(d).normalize(); this.pos.copy(this.up).multiplyScalar(this.land.R + this.land.gd(this.up) + h); if (h <= 0.05) { const f = this.land.floor(this.pos, this.pos.length() - this.land.R, 1.2); this.pos.setLength(this.land.R + f); } this.stand(fwd, h > 0.05); }
  back(p, fwd, h = 2) { this.pos.copy(p); this.up.copy(p).normalize(); this.pos.addScaledVector(this.up, h); this.stand(fwd, h > 0.05); }
  stand(fwd, air) { if (fwd) this.fwd.copy(fwd); this.flat(this.fwd); this.speed = 0; this.m.reset(); this.h = this.pos.length() - this.land.R; this.airT = 0; this.wall = null; this.on = null; this.ride = null; this.push.set(0, 0, 0); this.vh.set(0, 0, 0); this.carry.set(0, 0, 0); this.lift = 0; if (air) { this.m.mode = 'fall'; this.m.air = 1; } else { this.safe.p.copy(this.pos); this.safe.fwd.copy(this.fwd); this.keep.p.copy(this.pos); this.keep.fwd.copy(this.fwd); this.keep.t = 0; } }
  flat(v) { v.addScaledVector(this.up, -v.dot(this.up)); if (v.lengthSq() < 1e-8) { v.set(this.up.y, this.up.z, this.up.x); v.addScaledVector(this.up, -v.dot(this.up)); } return v.normalize(); }
  drop(v) { return v.addScaledVector(this.up, -v.dot(this.up)); }
  velocity(out = this.vel) { return out.copy(this.fwd).multiplyScalar(this.speed).add(this.push).addScaledVector(this.up, this.m.vy); }
  get riding() { return this.ride ? this.ride.k : ''; }
  emit(k, d) { this.last = k; if (this.onMove) this.onMove(k, d); }
  // the world goes on, and takes you with it if you stand on something that moves
  world(dt) { const r = this.rider, on = !this.m.airborne && !this.ride; r.s = on ? this.on : null; if (r.s && r.s.move) { this.a.copy(this.pos); this.land.step(dt, [r]); this.carry.subVectors(this.pos, this.a).multiplyScalar(1 / dt); this.up.copy(this.pos).normalize(); this.flat(this.fwd); } else { this.land.step(dt); if (on) this.carry.set(0, 0, 0); } }

  // inp { dir: which way (a vector) or null, mag, press, held, duckPress, duck, sprint }
  step(dt, inp) {
    this.t += dt; const L = this.land, m = this.m, p = this.pos; this.x0 = p.x; this.y0 = p.y; this.z0 = p.z;
    if (this.ride) { const r = this.ride; if (r.step(this, dt, inp) !== false && this.ride === r) { this.up.copy(p).normalize(); this.h = p.length() - L.R; this.airT = 0; this.wall = null; this.on = null; return; } if (this.ride === r) this.ride = null; this.up.copy(p).normalize(); this.flat(this.fwd); this.no.set(r.o || r, this.t + 0.45); }
    this.up.copy(p).normalize(); this.flat(this.fwd); let h = p.length() - L.R; const mag = inp.dir ? inp.mag : 0, w = this.w, was = m.airborne; if (mag) { w.copy(inp.dir); this.flat(w); }
    const turn = m.turning * (this.grip < 1 && !was ? 0.6 : 1); if (mag && turn) { const c = clamp(this.fwd.dot(w), -1, 1), s = this.a.crossVectors(this.fwd, w).dot(this.up), d = Math.atan2(s, c); this.fwd.applyAxisAngle(this.up, Math.abs(d) > 2.4 && !was && this.speed < 1.5 ? d : d * Math.min(1, dt * turn)); }
    // ---- hands: a wall to jump off, an edge to pull up on
    let wall = null, ledge = null; const W = this.wall;
    if (W && was) {
      this.n.copy(W.n); this.flat(this.n); const to = mag ? -w.dot(this.n) * mag : 0; wall = { n: W, toward: Math.max(to, m.mode === 'leap' ? -this.fwd.dot(this.n) : 0) };
      this.a.copy(p).addScaledVector(this.n, -(RAD + (W.s ? 0.4 : 0.8))); const top = L.floor(this.a, h, m.k.ledgeHi), on = L.on, up = top - h;
      { const o = this.o3 || (this.o3 = [0, 0, 0]), tall = W.s ? (L.local(W.s, this.a, o), L.top(W.s, o)) - h : L.ground(this.a.x, this.a.y, this.a.z) - h; if (tall < 0.9) wall = null; } if ((to > 0.3 || m.mode === 'leap' || m.mode === 'dive') && up > m.k.ledgeLo && up < m.k.ledgeHi && !(on && on.slick)) { this.b.copy(this.a).setLength(L.R + top); if (!L.blocked(this.b, top + 0.1) && L.ceil(p, h) - h > up + 1 && (on || L.slope(this.b, this.q).length() < STEEP)) { ledge = { up, top, at: this.b.clone() }; if (on && on.move) { ledge.s = on; ledge.o = L.local(on, this.b, [0, 0, 0]); } } }
      if (W.s && W.s.slick) wall = null; if (W.s && W.s.thin) { wall = null; ledge = null; }   // (a lamp post is not a wall)
    }
    // ---- feet
    const f0 = L.floor(p, h, was ? 0.12 : 0.45), on0 = L.on; let grd = was ? h <= f0 + (on0 && on0.move && on0 === this.on ? 0.25 : 0.002) && m.vy <= 0 : h - f0 < 0.45;   // (what goes down under you as you touch it still catches you)
     if (grd && !on0 && L.slope(p, this.q).length() > STEEP) grd = false;
    if (grd && was) { this.on = on0; this.fellOn = on0; } const pw = this.wall;
    m.on.any = (k, d) => { if (k === 'wall') { this.fwd.copy((pw || d.n).n); this.flat(this.fwd); this.wall = null; this.push.multiplyScalar(0.2); } if (k === 'ledge') this.from = { p: p.clone(), h }; this.emit(k, d); };
    this.speed = m.step(dt, { press: inp.press, held: inp.held || this.lift > 0, duckPress: inp.duckPress, duck: inp.duck, mag, sprint: inp.sprint }, { ground: grd, speed: this.speed, wall, ledge }); if (this.ride) return;   // (landing on something may have thrown you)
    if (!was && m.airborne && this.carry.lengthSq() > 0.01) { const u = this.carry.dot(this.up); this.push.add(this.drop(this.b.copy(this.carry)).clampLength(0, 11)); if (m.vy > 0) m.vy += clamp(u, 0, 7) * 0.8; this.carry.set(0, 0, 0); }
    if (m.mode === 'ledge') { const E = m.ledge, u = Math.min(1, m.t / m.k.ledgeT); if (E.s) { const s = E.s; if (s.off) { m.mode = 'fall'; m.t = 0; m.air = 1; return; } E.at.copy(s.n).multiplyScalar(L.R + L.top(s, E.o)).addScaledVector(s.e1, s.ox + E.o[0]).addScaledVector(s.e2, s.oz + E.o[1]); E.top = E.at.length() - L.R; } this.a.copy(this.from.p).normalize().lerp(this.b.copy(E.at).normalize(), sm((u - 0.5) / 0.5)).normalize(); this.h = this.from.h + (E.top - this.from.h) * sm(u / 0.72); p.copy(this.a).multiplyScalar(L.R + this.h); this.wall = null; this.push.set(0, 0, 0); this.up.copy(this.a); this.airT = 0; return; }
    // ---- wind
    if (this.lift > 0) m.cut = false;   // (the wind carries you, whether you hold the jump or not)
    if (this.lift > 0 && m.airborne && m.mode !== 'stomp') { m.vy += (this.lift - m.vy) * Math.min(1, dt * 3.4); if (m.mode === 'dive' || m.mode === 'leap') m.mode = 'fall'; m.stage = 0; }
    // ---- over the ground: your own steps, and whatever pushes you
    const air = m.airborne, want = this.b.copy(this.fwd).multiplyScalar(this.speed), surf = air ? '' : this.on ? this.on.surf || '' : L.kind(p); this.surf = surf; const ice = surf === 'ice'; this.grip = ice ? 0.3 : 1;
    if (ice) { this.vh.lerp(want, 1 - Math.exp(-dt * (mag ? 2.1 : 0.7))); if (!this.on) { const g = L.slope(p, this.q); if (g.length() > 0.05) this.vh.addScaledVector(g, dt * 13); } this.slid = 1; } else if (this.slid > 0) { this.slid = Math.max(0, this.slid - dt * (air ? 0.35 : 3)); this.vh.lerp(want, 1 - Math.exp(-dt * (air ? 1.6 : 8))); } else this.vh.copy(want); this.vh.clampLength(0, 19);
    if (!air && this.on && this.on.belt) this.push.copy(this.on.e2).multiplyScalar(this.on.belt); else this.push.multiplyScalar(Math.exp(-dt * (air ? 0.55 : 7))); if (this.gust.lengthSq() > 0) this.push.addScaledVector(this.gust, dt);
    const vx = this.vel.copy(this.vh).add(this.push); this.drop(vx); const sp = vx.length(), st = Math.max(1, Math.ceil(sp * dt / 0.22)); let hit = false, hitS = null; const wn = this.wn || (this.wn = V());
    for (let i = 0; i < st; i++) {
      const bx = p.x, by = p.y, bz = p.z; p.addScaledVector(vx, dt / st).setLength(L.R + h);
      if (L.resolve(p, h)) { hit = true; hitS = L.hit; wn.copy(L.n); p.setLength(L.R + h); }
      const g = L.ground(p.x, p.y, p.z); if (g > h + (air ? 0.12 : 0.4)) { const s = L.slope(p, this.q), k = s.length(); if (k > STEEP * 0.8 || air) { if (k > STEEP * 0.8) { hit = true; hitS = null; wn.copy(s).multiplyScalar(1 / k); } else if (g - h < 0.6) { h = g; continue; } p.set(bx, by, bz); const o = vx.dot(wn); if (o < 0) { this.a.copy(vx).addScaledVector(wn, -o * 1.05); p.addScaledVector(this.a, dt / st).setLength(L.R + h); if (L.ground(p.x, p.y, p.z) > h + 0.12) p.set(bx, by, bz); } } }
      else if (air && L.slope(p, this.q).length() > STEEP && g > h - 0.5) { wn.copy(this.q).normalize(); hit = true; hitS = null; p.addScaledVector(wn, 0.05).setLength(L.R + h); }
    }
    // you let go of the stick: you stop at the edge, you don't slip over it
    if (!air && !mag && !ice && this.on && !this.on.belt && m.mode === 'ground' && sp > 0.05 && L.floor(p, h, 0.45) < h - 1.2) { p.set(this.x0, this.y0, this.z0); this.speed = 0; this.vh.set(0, 0, 0); }
    this.up.copy(p).normalize(); this.flat(this.fwd); this.drop(this.vh); this.drop(this.push);
    if (hit) { this.wall = { n: wn.clone(), s: hitS }; this.wallAt = 0; const o = this.push.dot(wn); if (o < 0) this.push.addScaledVector(wn, -o); const q = this.vh.dot(wn); if (this.slid && q < 0) this.vh.addScaledVector(wn, -q * 1.4); if (m.mode === 'dive' && -this.fwd.dot(this.flat(this.a.copy(wn))) > 0.7) { this.speed = 0; m.mode = 'fall'; m.stage = 0; m.vy = Math.min(m.vy, 1); this.emit('bonk', { hard: 0, s: hitS }); } } else if (this.wall && (this.wallAt += dt) > 0.08) this.wall = null;
    // ---- up and down
    const h0 = h; if (m.airborne) { h += m.vy * dt; if (m.vy > 0) { const c = L.ceil(p, h0); if (h + TALL > c) { h = Math.max(h0 - 0.02, c - TALL); m.vy = Math.min(m.vy, 0); m.cut = true; this.emit('head'); } } const f = L.floor(p, Math.max(h, h0), 0.12), o = L.on; if (h <= f && m.vy <= 0) { if (o || L.slope(p, this.q).length() < STEEP || h < f - 0.6) { h = f; this.on = o; } else if (h < f) { this.a.copy(this.q).normalize(); p.addScaledVector(this.a, (f - h) / Math.max(1, this.q.length()) + 0.02); } } if (m.airborne && h > f + 0.05) this.on = null; }
    else { const f = L.floor(p, h, 0.45); if (h - f < 0.45) { h = f; this.on = L.on; } }
    p.setLength(L.R + h); this.h = h; this.moved = Math.hypot(p.x - this.x0, p.y - this.y0, p.z - this.z0); this.airT = m.airborne ? this.airT + dt : 0;
    if (m.airborne) { this.aid(dt, mag ? w : null); this.up.copy(p).normalize(); }
    // the last firm ground, half a second old at least (so never the edge you slipped off)
    if (!m.airborne && !hit && (!this.on || (!this.on.move && !this.on.falls && !this.on.nosafe && this.on.k !== 'log' && Math.min(this.on.r || 9, this.on.w || 9, this.on.l || 9) > 0.6)) && surf !== 'ice' && L.water(this.up) < h - 0.05) { const k = this.keep; if ((k.t += dt) > 0.5) { this.safe.p.copy(k.p); this.safe.fwd.copy(k.fwd); const o = this.past; if (!o.length || o.at(-1).distanceTo(k.p) > 5) { o.push(k.p.clone()); if (o.length > 5) o.shift(); } k.p.copy(p); k.fwd.copy(this.fwd); k.t = 0; } } else this.keep.t = Math.min(this.keep.t, 0.2);
  }
  // Where will this jump come down? If that is just beside something to stand on, a gentle push so that it is on it. Never against your own stick
  aid(dt, dir) {
    const m = this.m, L = this.land; if (m.mode === 'stomp' || m.mode === 'ledge' || this.lift > 0) return; const vx = this.b.copy(this.vh).add(this.push); let vy = m.vy, h = this.h, o = this.o5 || (this.o5 = [0, 0, 0]); const q = this.a;
    for (let t = 0.08; t < AID.far; t += 0.08) {
      vy -= (vy > 0 ? m.k.g : m.k.gFall) * 0.08; const h1 = h; h += vy * 0.08; if (vy > 0) continue; q.copy(this.pos).addScaledVector(vx, t).setLength(L.R + h); if (L.ground(q.x, q.y, q.z) > h) return; let best = 1e9, bs = null, dx = 0, dy = 0, sure = false;
      L.each(q, (s) => { if (sure || s.thin || s.k === 'ramp' || s.k === 'sph') return; L.local(s, q, o); const up = L.top(s, o) - o[2]; if (up < -0.02 || up > h1 - h + 0.05) return; if (!L.over(s, o, AID.reach)) return; if (L.over(s, o, -0.15)) { sure = true; return; } if (s.h - L.ground(q.x, q.y, q.z) < 0.9 && L.water(this.up) < -50) return;
        let x = 0, y = 0; if (s.k === 'cyl') { const d = Math.hypot(o[0], o[1]) || 1e-6, k = Math.max(0, d - Math.max(0.1, s.r - 0.5)); x = -o[0] / d * k; y = -o[1] / d * k; } else { const w = Math.max(0.1, (s.k === 'log' ? s.r * 0.5 : s.w) - 0.5), l = Math.max(0.1, s.l - 0.5); x = clamp(o[0], -w, w) - o[0]; y = clamp(o[1], -l, l) - o[1]; } const d = Math.hypot(x, y); if (d < best) { best = d; bs = s; dx = x; dy = y; } });
      if (sure) return; if (bs) { const c = q.copy(bs.e1).multiplyScalar(dx).addScaledVector(bs.e2, dy); this.drop(c); const k = c.length(); if (k < 0.02) return; if (dir && c.dot(dir) < -0.45 * k) return; c.multiplyScalar(Math.min(AID.speed, k / Math.max(0.1, t - 0.04)) / k); this.pos.addScaledVector(c, dt).setLength(L.R + this.h); if (L.resolve(this.pos, this.h)) this.pos.setLength(L.R + this.h); this.aided = this.t; return; }
    }
  }
  can(o) { return !((this.no.get(o) || 0) > this.t); }
  // let go of whatever holds you, with this velocity
  free(v, up = 0, stage = 0) { this.up.copy(this.pos).normalize(); const u = v.dot(this.up); this.a.copy(v).addScaledVector(this.up, -u); const s = this.a.length(); if (s > 0.5) this.fwd.copy(this.a).normalize(); this.flat(this.fwd); this.speed = Math.min(s, 13); this.vh.copy(this.fwd).multiplyScalar(this.speed); this.push.set(0, 0, 0); this.m.launch(Math.max(u, 0) + up, stage); this.on = null; this.h = this.pos.length() - this.land.R; }
  throwUp(vy, stage = 2) { this.m.launch(vy, stage); this.on = null; }
  knock(from, k = 1) { const m = this.m; if (m.mode === 'ledge' || m.mode === 'stomp') return false; if (this.ride) { this.no.set(this.ride.o || this.ride, this.t + 1); this.ride = null; } this.a.subVectors(this.pos, from); this.flat(this.a); this.push.copy(this.a).multiplyScalar(6.5 * k); this.speed = 0; m.mode = 'fall'; m.t = 1; m.vy = 6 * Math.sqrt(k); m.air = 1; m.stage = 0; return true; }
}

// ---- a rail: a line through the air or along the ground, that carries you. pts: points in the world's axes
export class Rail {
  constructor(pts, { loop = false, speed = 13, both = false, look = 'rail', leaves = 0 } = {}) { const c = this.curve = new THREE.CatmullRomCurve3(pts, loop, 'centripetal'); this.len = c.getLength(); this.n = Math.ceil(this.len / 0.4); this.p = c.getSpacedPoints(this.n); this.loop = loop; this.speed = speed; this.both = both; this.look = look; this.leaves = leaves; this.mid = this.p.reduce((a, q) => a.add(q), V()).multiplyScalar(1 / this.p.length); this.ext = Math.max(...this.p.map(q => q.distanceTo(this.mid))) + 2; }
  at(s, out) { const x = clamp(s / this.len, 0, 1) * this.n, i = Math.min(this.n - 1, x | 0); return out.copy(this.p[i]).lerp(this.p[i + 1], x - i); }
  tan(s, out) { const i = Math.min(this.n - 1, clamp(s / this.len, 0, 1) * this.n | 0); return out.subVectors(this.p[i + 1], this.p[i]).normalize(); }
  // caught by the feet of a falling body?
  catch(b) {
    const m = b.m; if (b.ride || !m.airborne || m.vy > 2.5 || m.mode === 'ledge' || !b.can(this) || b.pos.distanceToSquared(this.mid) > this.ext * this.ext) return false; let best = 2.4, at = -1; for (let i = 0; i <= this.n; i++) { const d = b.pos.distanceToSquared(this.p[i]); if (d < best) { best = d; at = i; } } if (at < 0 || (!this.loop && at >= this.n - 1 && !this.both)) return false;
    const t = this.tan(at / this.n * this.len, V()), v = b.velocity(V()).dot(t); this.s = at / this.n * this.len; const back = this.both && v < -1; b.ride = { k: 'rail', o: this, s: this.s, v: clamp(Math.abs(v), 7, 17), d: back ? -1 : 1, t: 0, step: Rail.ride }; m.stage = 0; m.vy = 0; b.emit('rail', { r: this }); return true;
  }
  static ride(b, dt, inp) {
    const r = this.o, t = r.tan(this.s, b.a).multiplyScalar(this.d); this.t += dt; b.up.copy(b.pos).normalize(); const sl = t.dot(b.up); this.v = clamp(this.v - sl * 11 * dt + (r.speed - this.v) * dt * 0.9, 5, 21); this.s += this.v * this.d * dt; if (r.loop) this.s = (this.s + r.len) % r.len;
    const out = !r.loop && (this.s >= r.len || this.s <= 0); r.at(this.s, b.pos).addScaledVector(b.up, 0.12); b.fwd.copy(t); b.drop(b.fwd).normalize(); b.speed = this.v; b.m.mode = 'fall'; b.m.vy = 0; b.m.t = 0;
    if (inp.press) { b.free(b.b.copy(t).multiplyScalar(this.v), 8.4); b.emit('jump1'); return false; } if (out) { b.free(b.b.copy(t).multiplyScalar(this.v), 4.5); b.emit('railend'); return false; } return true;
  }
}
// ---- a vine: hangs from a point; you catch it in the air, it swings, and lets you go with all its speed
export class Vine {
  constructor(top, len, o = {}) { this.top = top; this.len = len; this.look = o.look || 'vine'; this.down = top.clone().normalize().negate(); this.end = top.clone().addScaledVector(this.down, len); this.v = V(); this.l = len; this.a = V(); }
  step(dt) { if (this.busy) { this.busy = false; return; } this.v.addScaledVector(this.down, 20 * dt).multiplyScalar(1 - 0.55 * dt); this.end.addScaledVector(this.v, dt); this.fix(this.len); }
  fix(l) { const a = this.a.subVectors(this.end, this.top), k = a.length() || 1; a.multiplyScalar(1 / k); this.end.copy(this.top).addScaledVector(a, l); const r = this.v.dot(a); this.v.addScaledVector(a, -r); }
  catch(b) {
    const m = b.m; if (b.ride || !m.airborne || m.mode === 'ledge' || !b.can(this)) return false; const h = b.q.copy(b.pos).addScaledVector(b.up, 1.35).sub(this.top), a = this.a.subVectors(this.end, this.top).normalize(), l = h.dot(a); if (l < this.len * 0.35 || l > this.len + 0.5) return false; if (h.addScaledVector(a, -l).lengthSq() > 3) return false;
    this.l = Math.min(l, this.len - 0.1); this.end.copy(this.top).addScaledVector(a, this.l); this.v.copy(b.velocity(V())).multiplyScalar(1.05); this.fix(this.l); b.ride = { k: 'vine', o: this, t: 0, step: Vine.ride }; m.stage = 0; m.vy = 0; b.emit('vine', { v: this }); return true;
  }
  static ride(b, dt, inp) {
    const v = this.o; this.t += dt; v.busy = true; const k = Math.ceil(dt / 0.01); for (let i = 0; i < k; i++) { const d = dt / k; v.v.addScaledVector(v.down, 20 * d).multiplyScalar(1 - 0.05 * d); if (inp.dir) { const along = v.v.dot(inp.dir); v.v.addScaledVector(inp.dir, (along > -0.5 ? 6.2 : 2.2) * inp.mag * d); } v.v.clampLength(0, 15); v.end.addScaledVector(v.v, d); v.fix(v.l); }
    b.pos.copy(v.end).addScaledVector(b.up, -1.35); const f = b.b.copy(v.v); b.drop(f); if (inp.dir && f.lengthSq() < 4) f.copy(inp.dir); if (f.lengthSq() > 0.5) { f.normalize(); const s = b.a.crossVectors(b.fwd, f).dot(b.up), c = clamp(b.fwd.dot(f), -1, 1), a = Math.atan2(s, c); if (Math.abs(a) < 2.2 || inp.dir) b.fwd.applyAxisAngle(b.up, a * Math.min(1, dt * 7)); } b.speed = v.v.length(); b.m.mode = 'fall'; b.m.t = 0; b.m.vy = 0;
    if (inp.press && this.t > 0.12) { b.b.copy(v.v).multiplyScalar(1.12); if (inp.dir) { const k = b.b.dot(inp.dir); if (k < 8) b.b.addScaledVector(inp.dir, 8 - k); }   // (let go at the wrong moment: you still fly where you meant to)
      b.free(b.b, 8.4); b.emit('vinejump'); return false; } if (inp.duckPress) { b.free(v.v, 0); return false; } return true;
  }
}
// ---- a long flight to a place: a launcher throws you, and you land there whatever you do
export function flight(b, to, { high = 16, T = 0, out = 6, vy = 2, o = null } = {}) {
  const a = b.pos.clone(), ua = a.clone().normalize(), ub = to.clone().normalize(), n = 9, pts = [], ang = ua.angleTo(ub), R0 = a.length(), R1 = to.length(), ax = V().crossVectors(ua, ub); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0); ax.normalize(); for (let i = 0; i <= n; i++) { const u = i / n; pts.push(ua.clone().applyAxisAngle(ax, ang * u).multiplyScalar(R0 + (R1 - R0) * u + high * 4 * u * (1 - u))); }
  const c = new THREE.CatmullRomCurve3(pts), len = c.getLength(), time = T || clamp(len / 26, 0.8, 4.2), tn = V(); b.emit('fly', { len, time }); b.on = null; b.m.launch(6, 2);
  b.ride = { k: 'fly', o, t: 0, time, c, step(q, dt) { this.t += dt; const u = Math.min(1, this.t / time), e = u < 0.12 ? u : u; c.getPointAt(e, q.pos); c.getTangentAt(e, tn); q.up.copy(q.pos).normalize(); const vu = tn.dot(q.up); q.fwd.copy(tn); q.drop(q.fwd); if (q.fwd.lengthSq() > 1e-5) q.fwd.normalize(); else q.flat(q.fwd); q.speed = len / time; q.m.mode = 'jump'; q.m.stage = 2; q.m.vy = vu * 14; q.m.t = 0.2 + this.t; if (u >= 1) { q.free(tn.multiplyScalar(out), 0); q.m.mode = 'fall'; q.m.vy = Math.min(vy, 2); return false; } return true; } };
}
