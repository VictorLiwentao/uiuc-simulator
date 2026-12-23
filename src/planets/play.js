// What happens on a planet: squirrels that run off with the glass, stones to stomp, drums that throw you, acorns that roll,
// a frisbee that flies. Rules only (index.js draws and sounds them through on.*, tools/planet-check.mjs plays them).
import * as THREE from 'three';
import { Body } from './body.js';
const V = () => new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (u) => u * u * (3 - 2 * u);
export const LEAF_R = 1.05, CATCH = 1.25, LOST = 5.5;

export class Play {
  constructor(L) {
    this.L = L; this.on = {}; this.body = new Body(L.balls); this.t1 = V(); this.t2 = V(); this.t3 = V(); this.mid = V();
    this.leaves = L.leaves.map(p => ({ p, got: false })); this.drums = []; for (const b of L.balls) if (!b.slab) for (const s of b.solids) if (s.drum) this.drums.push({ b, s, hit: 0 });
    this.body.onMove = (k, d) => this.moved(k, d); this.body.onBall = (b, from) => this.emit('ball', b, from); this.reset();
  }
  emit(k, ...a) { if (this.on[k]) this.on[k](...a); }
  reset() {
    const L = this.L, S = L.start; this.t = 0; this.clock = 0; this.got = 0; this.pieces = 0; this.done = false; this.fell = 0; this.stun = 0; this.seen = {};
    for (const l of this.leaves) l.got = false; for (const p of L.B.plates) p.lit = 0; for (const d of this.drums) { d.hit = 0; d.live = !d.s.needs; }
    this.thieves = L.thieves.map((h) => ({ h, ball: h.ball, d: h.d.clone().normalize(), up: h.d.clone().normalize(), fwd: V().set(0.3, 0.5, 0.8), pos: V(), run: 0, tired: 0, juke: 0, slips: h.slips || 0, free: 0, caught: false, moving: false, speed: 0, height: h.cap ? h.cap.h : 0 })); for (const s of this.thieves) this.putThief(s);
    this.rolls = L.C.rolls.map(r => ({ r, pos: V(), up: V(), a: 0, h: 0, spin: 0, hit: 0 }));
    const D = L.disc; D.u = 0; D.at = 0; D.go = 0; D.c.copy(D.home); D.was.copy(D.home); D.up.copy(D.upA); D.wait = 0; D.armed = true;
    this.body.place(S.ball, S.dir, S.fwd, S.h); this.body.safe.ball = S.ball; this.body.safe.dir.copy(S.dir); this.body.safe.fwd.copy(S.fwd); this.phase = 'start';
  }
  moved(k, d) {
    const b = this.body; if (k === 'stompland' && b.ball === this.L.B) for (const p of this.L.B.plates) if (!p.lit && b.up.angleTo(p.d) * b.ball.R < p.r + 0.35) { p.lit = 1; const n = this.L.B.plates.filter(q => q.lit).length; this.emit('plate', p, n); if (n === 4) { for (const q of this.drums) q.live = true; this.emit('drumready'); } }
    if (k === 'land' || k === 'stompland' || k === 'slide') { const s = b.floor(b.ball, b.pos, b.h, 0.3) > 0 ? b.on : null; if (s && s.drum) { const q = this.drums.find(o => o.s === s); if (q.live) this.thrown = q; else this.emit('drumdull', q); } }
    this.emit('move', k, d);
  }
  // ---- a squirrel with a piece of glass: away from you over the ground, now and then to the side; it gets tired
  putThief(s) { s.up.copy(s.d); s.pos.copy(s.ball.c).addScaledVector(s.d, s.ball.R + s.height); s.fwd.addScaledVector(s.up, -s.fwd.dot(s.up)).normalize(); }
  thief(s, dt) {
    const b = this.body, w = this.t1, h = s.h; s.juke -= dt; s.free -= dt; const near = b.ball === s.ball, dist = near ? s.pos.distanceTo(b.pos) : 99;
    if (near && dist < CATCH + (b.m.mode === 'dive' || b.m.mode === 'slide' ? 0.55 : 0)) { 
      if (s.slips > 0) { if (s.free <= 0) { s.slips--; s.free = 1.3; s.juke = 0; s.speed = 10.5; s.fwd.copy(b.fwd).addScaledVector(this.t2.crossVectors(s.up, b.fwd), s.slips % 2 ? 0.7 : -0.7); s.tired = 0; this.putThief(s); this.emit('slip', s); } } else if (s.free <= 0) { s.caught = true; this.pieces++; this.emit('piece', s, this.pieces); return; } }
    const scared = near && dist < (s.moving ? 9 : 6.5) && (!h.cap || b.h > h.cap.h - 1.6); s.moving = scared; s.run = scared ? s.run + dt : 0; s.tired = clamp(s.tired + (scared ? dt / 16 : -dt / 14), 0, 1);
    w.subVectors(s.pos, b.pos); w.addScaledVector(s.up, -w.dot(s.up)); if (w.lengthSq() > 1e-6) w.normalize();
    if (!scared) { s.speed = Math.max(0, s.speed - dt * 14); if (near && dist < 16) this.steer(s, w.negate(), dt * 5); }
    else {
      s.speed += (h.fast * (1 - 0.24 * s.tired) * (dist < 3 ? 1.06 : 1) * (s.free > 0 ? 1.5 : 1) - s.speed) * Math.min(1, dt * (s.free > 0 ? 2 : 7)); w.addScaledVector(s.fwd, 0.9);
      const flying = (b.m.mode === 'leap' || b.m.mode === 'dive') && dist < 5.5 && b.m.t > 0.18; if ((dist < 2.6 || flying) && s.juke <= 0) { s.juke = 1.5 + 0.7 * Math.sin(this.t * 7.3); s.side = Math.sin(this.t * 13.7) > 0 ? 1 : -1; } if (s.juke > 1) w.addScaledVector(this.t2.crossVectors(s.up, s.fwd), 1.3 * (s.side || 1));
      if (h.keep) { const a = s.d.angleTo(h.cap.d) * s.ball.R, o = this.t2.copy(h.cap.d).addScaledVector(s.up, -h.cap.d.dot(s.up)).normalize(), m = (h.keep[0] + h.keep[1]) / 2, k = clamp((a - m) / (h.keep[1] - m), -1.4, 1.4); w.addScaledVector(o, k * Math.abs(k) * 2.4); }
      this.steer(s, w, dt * 9);
    }
    if (s.speed > 0.01) {
      s.pos.addScaledVector(s.fwd, s.speed * dt); if (!h.cap && b.resolve(s.ball, s.pos, 0)) { const n = b.n, k = s.fwd.dot(n); if (k < 0) { s.fwd.addScaledVector(n, -k * 1.02); if (s.fwd.lengthSq() < 0.05) s.fwd.crossVectors(n, s.up); } }
      s.d.subVectors(s.pos, s.ball.c).normalize(); if (h.keep) { const a = s.d.angleTo(h.cap.d) * s.ball.R, c = clamp(a, h.keep[0], h.keep[1]); if (c !== a) { this.t2.crossVectors(h.cap.d, s.d).normalize(); s.d.copy(h.cap.d).applyAxisAngle(this.t2, c / s.ball.R); } }
      this.putThief(s);
    }
     }
  steer(s, w, k) { w.addScaledVector(s.up, -w.dot(s.up)); if (w.lengthSq() < 1e-6) return; w.normalize(); const a = Math.atan2(this.t3.crossVectors(s.fwd, w).dot(s.up), clamp(s.fwd.dot(w), -1, 1)); s.fwd.applyAxisAngle(s.up, a * Math.min(1, k)); }
  // ---- a big acorn comes down the steps: along one line from the dome to the foot, a hop at each step
  roll(o, dt) {
    const C = this.L.C, r = o.r, u = ((this.t / r.T + r.phase) % 1 + 1) % 1, caps = C.solids.filter(s => s.k === 'cap'), a0 = 2.1, a1 = 15, arc = a0 + (a1 - a0) * (0.25 * u + 0.75 * u * u), R = 0.72; o.u = u;
    let h = 0, edge = 0; for (const s of caps) if (arc < s.r) h = Math.max(h, s.h); else { const past = arc - s.r, prev = s.h; if (past < 1.6) { const below = Math.max(0, ...caps.filter(q => q.r > s.r && arc < q.r).map(q => q.h)); edge = Math.max(edge, (prev - below) * Math.max(0, 1 - (past / 1.6) ** 2) + below); } }
    h = Math.max(h, edge); const ax = this.t1.crossVectors(C.top, r.dir).normalize(); o.up.copy(C.top).applyAxisAngle(ax, arc / C.R); o.axis = (o.axis || V()).copy(ax); o.h = h; o.k = Math.min(1, u * 14, (1 - u) * 14); o.pos.copy(C.c).addScaledVector(o.up, C.R + h + R * o.k); o.spin += dt * (4 + 6 * u); o.hit -= dt;
    const b = this.body; if (b.ball === C && o.hit <= 0 && o.k > 0.7) { this.mid.copy(b.pos).addScaledVector(b.up, 0.8); if (this.mid.distanceTo(o.pos) < R + 0.42) { if (b.m.mode === 'stomp' || (b.m.vy < -1 && b.h > h + 0.7)) { b.m.launch(8.5); o.hit = 1; this.emit('bonk', o, true); } else if (b.knock(o.pos)) { o.hit = 1.2; this.stun = 0.5; this.emit('bonk', o, false); } } }
  }
  // ---- the frisbee: off it goes when you stand on it, to the other end; it comes for you if you are at the end where it is not
  frisbee(dt) {
    const D = this.L.disc, b = this.body, riding = b.ball === D, on = riding && !b.m.airborne; if (!on) D.armed = true; if (on && D.go === 0 && D.armed) { D.wait += dt; if (D.wait > 0.35) { D.go = D.at ? -1 : 1; D.wait = 0; this.emit('fly', D.go); } }
    if (D.go === 0 && !riding && ((b.ball === this.L.E && D.at === 0) || (b.ball === this.L.C && D.at === 1))) { D.wait += dt; if (D.wait > 2.5) { D.go = D.at ? -1 : 1; D.wait = 0; } } else if (D.go === 0 && !riding) D.wait = 0;
    if (D.go) { D.u = clamp(D.u + D.go * dt / D.T, 0, 1); const e = D.u < 0.5 ? 0.5 * Math.pow(2 * D.u, 1.5) : 1 - 0.5 * Math.pow(2 * (1 - D.u), 1.5); D.path.getPointAt(e, D.c); D.up.copy(D.upA).lerp(D.upB, ease(D.u)).normalize(); if (D.u === 0 || D.u === 1) { D.at = D.u; D.go = 0; D.armed = !riding; this.emit('dock', D.at); } }
  }
  say(k) { if (this.seen[k]) return; this.seen[k] = 1; this.emit('say', k); }
  tips() {
    const b = this.body, L = this.L, c = this.thieves; if (this.t > 1.6) this.say('start'); if (!c[0].caught && c[0].run > 1.2) this.say('chase'); if (c[0].caught && b.ball === L.A) this.say('up');
    if (b.ball === L.B && !b.m.airborne) this.say(L.B.plates.every(p => p.lit) ? 'drum' : 'plates'); if (b.ball === L.C && !b.m.airborne) this.say('dome'); if (b.ball === L.C && c[2].caught) this.say('fly'); if (b.ball === L.E && !b.m.airborne) this.say(this.pieces === 3 ? 'ring' : 'need');
  }
  step(dt, inp) {
    if (this.done) { this.t += dt; return; }
    this.t += dt; const b = this.body, L = this.L; if (this.t > 1.4) this.clock += dt; this.stun = Math.max(0, this.stun - dt); this.frisbee(dt);
    b.step(dt, this.stun > 0 ? { ...inp, dir: null, mag: 0, press: false, duckPress: false } : inp);
    if (this.thrown) { const q = this.thrown; this.thrown = null; q.hit = 1; b.speed *= 0.35; b.m.launch(q.s.drum, 2); this.throwT = 0.3; this.emit('drum', q); } if (this.throwT > 0) this.throwT -= dt;
    this.mid.copy(b.pos).addScaledVector(b.up, 0.85); for (const l of this.leaves) if (!l.got && l.p.distanceToSquared(this.mid) < LEAF_R * LEAF_R) { l.got = true; this.got++; this.emit('leaf', l); }
    for (const s of this.thieves) if (!s.caught) this.thief(s, dt); for (const o of this.rolls) this.roll(o, dt); for (const q of this.drums) q.hit = Math.max(0, q.hit - dt * 2.2);
    if (b.airT > LOST) { this.fell++; const s = b.safe; b.place(s.ball, s.dir, s.fwd, 2.5); this.emit('fell'); }
    if (this.pieces === 3 && b.ball === L.E && b.h > L.E.ringH - 0.9 && b.up.angleTo(L.E.ring) * (L.E.R + b.h) < 1.5) { this.done = true; this.emit('done'); return; }
    this.tips();
  }
}
