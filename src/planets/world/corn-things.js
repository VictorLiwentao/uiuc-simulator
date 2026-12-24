// Everything on Harvest World that has a mind (or at least a motor) of its own. Rules only; corn-draw.js has how they look.
import { V, noise } from './land.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180, QY = V();

// ---- something that drives or walks over the round ground: a place, a way ahead, and no feet to stumble with
export class Rover {
  constructor(land, d, fwd) { this.land = land; this.n = d.clone().normalize(); this.fwd = fwd.clone(); this.level(); this.home = { n: this.n.clone(), fwd: this.fwd.clone() }; this.pos = V(); this.r = V(); this.v = V(); this.speed = 0; this.put(); }
  reset() { this.n.copy(this.home.n); this.fwd.copy(this.home.fwd); this.speed = 0; this.put(); }
  level() { this.fwd.addScaledVector(this.n, -this.fwd.dot(this.n)); if (this.fwd.lengthSq() < 1e-6) this.fwd.set(this.n.y, this.n.z, this.n.x).addScaledVector(this.n, -(this.n.x * this.n.y + this.n.y * this.n.z + this.n.z * this.n.x)); this.fwd.normalize(); }
  put() { this.h = this.land.gd(this.n); this.pos.copy(this.n).multiplyScalar(this.land.R + this.h); this.up = this.n; this.r.crossVectors(this.fwd, this.n).normalize(); }
  go(d) { if (d) { this.n.addScaledVector(this.fwd, d / this.land.R).normalize(); this.level(); } this.put(); }
  // the way to p over the ground: its length is the distance
  to(p, out = this.v) { out.copy(p).sub(this.pos); return out.addScaledVector(this.n, -out.dot(this.n)); }
  // turns towards w, a radians a step at most; how far off it still is
  steer(w, most) { QY.copy(w).addScaledVector(this.n, -w.dot(this.n)); if (QY.lengthSq() < 1e-8) return 0; QY.normalize(); const c = cl(this.fwd.dot(QY), -1, 1), a = Math.acos(c), s = this.r.dot(QY) > 0 ? -1 : 1, k = Math.min(a, most); this.fwd.applyAxisAngle(this.n, s * k).normalize(); this.level(); this.r.crossVectors(this.fwd, this.n).normalize(); return a - k; }
  // p in its own axes: right, ahead, up
  local(p, o) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z; o[0] = x * this.r.x + y * this.r.y + z * this.r.z; o[1] = x * this.fwd.x + y * this.fwd.y + z * this.fwd.z; o[2] = x * this.n.x + y * this.n.y + z * this.n.z; return o; }
  // a solid that is part of it goes where it goes. (h, lo: over the ground there)
  carry(s, ox, oz, h, lo) { s.n.copy(this.n); s.e2.copy(this.fwd); s.e1.copy(this.r); s.ox = ox; s.oz = oz; s.y0 = this.h; s.h = this.h + h; s.lo = this.h + lo; }
}

// ---------------------------------------------------------------- the harvester. It mows its field in rounds; when you come in it comes
// for you. What lies in its way it swallows, and a kernel in a hot engine does what a kernel does. After three it has had enough
export class Harvester {
  constructor(w, o) {
    Object.assign(this, { full: 3, ...o }); this.w = w; const c = this.c = o.site, L = w.land; this.rv = new Rover(L, c.d(0, this.r * 0.55), c.e1.clone().negate()); w.thing(this); this.o = [0, 0, 0]; this.p = V(); const mk = (sw, sl, h, lo) => c.box(0, 0, sw, sl, h, { lo, y00set: true, nosafe: true, truck: this, move: () => {} });
    this.head = mk(6.8, 1.5, 1.25, 0.1); this.box = mk(3.0, 5.6, 3.7, 0.5); this.cab = mk(2.3, 1.7, 5.0, 3.7); this.step0 = mk(2.6, 1.2, 1.9, 0.5); this.place(); this.reset(w);
  }
  reset() { this.rv.reset(); this.state = 'mow'; this.t = 0; this.eaten = 0; this.puff = 0; this.lost = 0; this.slow = 0; this.jolt = 0; this.ang = 0; this.place(); }
  place() { const q = this.rv; q.carry(this.head, 0, 4.3, 1.25, 0.1); q.carry(this.box, 0, -0.2, 3.7, 0.5); q.carry(this.cab, 0, 1.55, 5.0, 3.6); q.carry(this.step0, 0, -3.5, 1.9, 0.5); }
  get awake() { return this.state === 'hunt' || this.state === 'mow' || this.state === 'wake'; }
  step(dt, w) {
    const b = w.body, q = this.rv, L = w.land, R = L.R, o = this.o; this.t += dt; this.slow = Math.max(0, this.slow - dt); this.jolt = Math.max(0, this.jolt - dt * 1.3); const out = q.pos.distanceTo(this.c.p(0, 0, 0)), you = b.pos.distanceTo(this.c.p(0, 0, 0)), near = you < this.r && b.h < 12 && !b.ride; if (out > 95 || you > 110) return; void R;
    if (this.state === 'mow') { // in rounds, a little in and out
      this.ang += dt; const a = this.ang * 3.4 / (this.r * 0.62), rr = this.r * (0.6 + 0.16 * Math.sin(this.ang * 0.11)); this.go(dt, this.c.d(Math.sin(a) * rr, Math.cos(a) * rr).multiplyScalar(R + this.c.y0), 3.4, 0.9); if (near && w.stun <= 0) { this.state = 'wake'; this.t = 0; w.sfx('horn', 1); } }
    else if (this.state === 'wake') { q.speed = Math.max(0, q.speed - dt * 6); q.steer(q.to(b.pos), dt * 1.4); this.jolt = 0.5; if (this.t > 0.9) { this.state = 'hunt'; this.t = 0; } }
    else if (this.state === 'hunt') {
      this.lost = near ? 0 : this.lost + dt; if (this.lost > 2.5) { this.state = 'mow'; this.t = 0; this.ang = Math.atan2(...this.c0()) * (this.r * 0.62) / 3.4; }
      const on = b.on && b.on.truck === this, tgt = on ? this.p.copy(q.pos).addScaledVector(q.fwd, 5).addScaledVector(q.r, 4 * Math.sin(this.t * 1.3)) : this.p.copy(b.pos); if (out > this.r - 4 && !(q.to(tgt).dot(this.c.p(0, 0, 0).sub(q.pos)) > 0)) tgt.copy(this.c.p(0, 0, 0)); this.go(dt, tgt, (on ? 4.6 : 5.7 + 0.35 * this.eaten) * (this.slow > 0 ? 0.35 : 1), 1.25);
      q.local(b.pos, o); if (Math.abs(o[0]) < 3.6 && o[1] > 3.6 && o[1] < 5.5 && o[2] < 1.35 && o[2] > -1 && !b.ride) if (w.hurt(this.p.copy(q.pos), 1.25)) { this.slow = 1.6; w.sfx('horn', 0.6); w.fx('burst', w.mid.clone(), { n: 24, c: ['#e9c25a', '#c79a3a', '#fff0b8'], sp: 6 }); }
    } else if (this.state === 'choke') { q.speed = Math.max(0, q.speed - dt * 5); q.go(q.speed * dt); this.jolt = 1; if (this.t > 1.5) this.burst(w); }
    else if (this.state === 'dead') { q.speed = 0; if (this.t > 34 && !(b.on && b.on.truck === this)) { this.state = 'mow'; this.t = 0; this.eaten = 0; this.ang = Math.atan2(...this.c0()) * (this.r * 0.62) / 3.4; } }
    // what is in front of it
    if (this.state === 'hunt' || this.state === 'choke') for (const k of w.kernels.list) if (k.food === this && k.st === 'raw' && k.t > 0.4) { q.local(w.kernels.mid(k, this.p), o); if (Math.abs(o[0]) < 3.5 && o[1] > 3.2 && o[1] < 5.4) this.eat(k, w); }
    this.puff -= dt; this.place();
  }
  c0() { const v = this.rv.pos.clone().sub(this.c.p(0, 0, 0)); return [v.dot(this.c.e1), v.dot(this.c.e2)]; }
  go(dt, p, v, turn) { const q = this.rv, off = q.steer(q.to(p), dt * turn), want = v * (off > 1.1 ? 0.6 : 1); q.speed += cl(want - q.speed, -dt * 9, dt * 5); q.go(q.speed * dt); }
  eat(k, w) { k.st = 'gone'; k.t = 0; k.s.off = true; if (w.body.on === k.s) w.body.throwUp(9, 0); this.jolt = 1; w.sfx('pop', 4, 2, false); if (this.state === 'choke') return; this.eaten++; this.ate = w.t; w.emit('plate', this.head, Math.min(this.eaten, this.full), this.full, null); w.tip(['', 'It swallowed one. What does a kernel do in a hot engine?', 'Two! It does not look well'][this.eaten] || 'Stand back!', null, 3); if (this.eaten >= this.full) { this.state = 'choke'; this.t = 0; } }
  burst(w) { const q = this.rv, top = q.pos.clone().addScaledVector(q.n, 5); this.state = 'dead'; this.t = 0; q.speed = 0; this.blown = w.t; for (let i = 0; i < 5; i++) w.fx('burst', top, { n: 34, c: ['#fff6dc', '#ffe08a', '#ffffff'], sp: 6 + i * 2 }); w.sfx('pop', 0, 3, true); w.shake(0.5); w.show(this.goal, q.pos.clone().addScaledVector(q.n, 6.5).addScaledVector(q.fwd, 1.55)); w.tip('It is full. Climb on from behind', null, 5); }
}

// ---------------------------------------------------------------- a hog in the maze: up and down its lane it goes, and all you see of it is the
// corn that shakes. On a straight look it charges; jump, and it goes under you
export class Hog {
  constructor(w, o) { Object.assign(this, { v: 2.1, fast: 9.2, a0: 0, a1: 360, ...o }); this.w = w; w.thing(this); this.rv = new Rover(w.land, o.site.d(0, o.rad), o.site.e1); this.o = [0, 0]; this.reset(); }
  reset() { this.a = (this.a0 + this.a1) / 2; this.dir = 1; this.state = 'trot'; this.t = 0; this.hop = 0; this.hit = 0; this.at(); }
  at() { const s = this.site, a = this.a * D, d = s.d(Math.sin(a) * this.rad, Math.cos(a) * this.rad); this.rv.n.copy(d); const e = s.d(Math.sin(a + 0.02) * this.rad, Math.cos(a + 0.02) * this.rad); this.rv.fwd.subVectors(e, d).multiplyScalar(this.dir); this.rv.level(); this.rv.put(); this.pos = this.rv.pos; }
  step(dt, w) {
    const b = w.body, s = this.site; this.t += dt; this.hit -= dt; const v = b.pos.clone().sub(s.p(0, 0, 0)), x = v.dot(s.e1), z = v.dot(s.e2), rr = Math.hypot(x, z); if (rr > 34) return; const pa = (Math.atan2(x, z) / D + 360) % 360, da = ((pa - this.a + 540) % 360) - 180, same = Math.abs(rr - this.rad) < 1.7 && b.h < s.y0 + 2.6, arc = Math.abs(da) * D * this.rad;
    const move = (sp) => { this.a += this.dir * sp * dt / this.rad / D; if (this.a1 - this.a0 < 359) { if (this.a > this.a1) { this.a = this.a1; this.dir = -1; return true; } if (this.a < this.a0) { this.a = this.a0; this.dir = 1; return true; } } else this.a = (this.a + 360) % 360; return false; };
    if (this.state === 'trot') { this.rv.speed = this.v; move(this.v); if (same && arc < 13 && w.stun <= 0) { this.state = 'look'; this.t = 0; this.dir = da > 0 ? 1 : -1; w.sfx('oink', 1); } }
    else if (this.state === 'look') { this.rv.speed = 0; if (this.t > 0.55) { this.state = 'run'; this.t = 0; } }
    else if (this.state === 'run') { this.rv.speed = this.fast; if (move(this.fast)) { this.state = 'dizzy'; this.t = 0; w.fx('puff', this.pos, { n: 10, k: 1.4 }); } if (this.t > 2.1) { this.state = 'trot'; this.t = 0; } }
    else { this.rv.speed = 0; if (this.t > 2) { this.state = 'trot'; this.t = 0; } }
    this.at(); if (this.state === 'up') return; const d = b.pos.distanceTo(this.pos), up = b.pos.clone().sub(this.pos).dot(this.rv.n); if (d < 1.7 && this.hit <= 0) { if (up > 0.7 && b.m.vy < 0) { this.hit = 0.6; b.throwUp(10, 0); this.state = 'dizzy'; this.t = 0; w.sfx('oink', 2); w.wallet++; w.emit('hop', this); } else if (up < 1.1 && this.state === 'run') { this.hit = 1.2; w.hurt(this.pos, 1.1); w.sfx('oink', 0); } }
    for (const k of w.kernels.list) if (k.maze && k.st === 'raw' && this.state === 'run' && w.kernels.mid(k, this.rv.v).distanceTo(this.pos) < 1.6) { w.kernels.pop(k, 'hog'); this.state = 'dizzy'; this.t = -1; }
  }
}

// ---------------------------------------------------------------- bowling by night: dive into a pumpkin and off it goes. Six cobs, three pumpkins
export class Bowling {
  constructor(w, o) { Object.assign(this, o); this.w = w; w.thing(this); const s = this.site; this.o = [0, 0, 0];
    this.balls = [-3.2, 0, 3.2].map((x) => { const q = new Rover(w.land, s.at(x, 0).n, s.e2); q.rad = 1.05; q.v = V(); q.vel = V(); q.x0 = x; q.spin = 0; q.solid = s.ball(x, 0, 1.05, 0.95, { y00set: true, nosafe: true, move: (a) => { a.n.copy(q.n); a.e2.copy(q.fwd); a.e1.copy(q.r); a.ox = a.oz = 0; a.y0 = q.h; a.y = q.h + 0.95; } }); return q; });
    this.pins = this.spots.map(([x, z], i) => { const at = s.at(x, z), p = { at, i, down: 0, dir: V(), n: at.n, foot: at.p(0, 0, 0) }; p.solid = at.cyl(0, 0, 0.5, 2.3, { thin: true, pin: p, move: (a) => { a.off = p.down > 0; } }); return p; }); this.reset(); }
  reset() { this.used = 0; this.wait = 0; this.won = 0; for (const q of this.balls) this.home(q); for (const p of this.pins) p.down = 0; }
  home(q) { q.reset(); q.vel.set(0, 0, 0); q.rolled = 0; q.out = false; q.roll = 0; q.in = 0; }
  get left() { return this.pins.filter(p => !p.down).length; }
  step(dt, w) {
    const b = w.body, s = this.site, m = b.m; if (b.pos.distanceTo(s.p(0, 0, 12)) > 60) return; const o = this.o; let moving = false;
    for (const q of this.balls) {
      if (q.out) { q.in += dt; continue; } const v = q.vel, d = b.pos.distanceTo(q.pos), up = b.pos.clone().sub(q.pos).dot(q.n);
      if (d < q.rad + 0.75 && up < 1.5 && up > -1 && !b.ride) { const way = q.to(b.pos, QY).negate().normalize(), hard = m.mode === 'dive' || m.mode === 'slide' || m.mode === 'leap', sp = Math.max(0, b.fwd.dot(way)) * b.speed, k = hard ? 15.5 : sp * 1.05; if (k > 1.5 && v.dot(way) < k) { const f = hard ? b.fwd.clone().addScaledVector(way, 0.5).normalize() : way; v.copy(f).multiplyScalar(k); if (hard) { b.speed = 1.5; b.m.mode = 'fall'; b.m.vy = 3; b.m.air = 1; b.m.stage = 0; w.sfx('plate', 0, 1); w.shake(0.15); } if (!q.rolled && k > 6) { q.rolled = w.t; this.used++; } } }
      const sp = v.length(); if (sp > 0.15) { moving = moving || sp > 1; v.addScaledVector(q.n, -v.dot(q.n)); const u = Math.max(0, sp - dt * (0.9 + 0.05 * sp)); v.setLength(Math.max(u, 1e-3)); q.fwd.copy(v).normalize(); q.go(u * dt); v.copy(q.fwd).multiplyScalar(u); q.roll += u * dt / q.rad; q.speed = u;
        s.at(0, 0); const c = q.pos.clone().sub(s.p(0, 0, 0)), x = c.dot(s.e1), W = this.wide - 1; o[0] = x; if (Math.abs(x) > W) { const side = s.e1.clone().multiplyScalar(-Math.sign(x)); const k = v.dot(side); if (k < 0) { v.addScaledVector(side, -1.75 * k); if (sp > 3) w.sfx('plate', 0, 1); } q.n.addScaledVector(side, (Math.abs(x) - W) / w.land.R).normalize(); q.put(); }
        for (const p of this.pins) if (!p.down && q.pos.distanceTo(p.foot) < q.rad + 0.55) this.fall(p, q.pos.clone().sub(p.foot).negate(), sp);
        if (c.dot(s.e2) > this.long || c.dot(s.e2) < -9) { q.out = true; q.in = 0; w.fx('puff', q.pos, { n: 12, k: 1.6, c: '#e8a04a' }); }
      } else { v.set(0, 0, 0); q.speed = 0; if (q.rolled && w.t - q.rolled > 2.5) q.out = true; }
    }
    for (const p of this.pins) if (p.down) { const was = p.down; p.down = Math.min(1, p.down + dt * 2.6); if (was < 0.62 && p.down >= 0.62) for (const r of this.pins) if (!r.down) { const v = r.foot.clone().sub(p.foot), l = v.length(); if (l < 3.1 && v.dot(p.dir) > 0.62 * l) this.fall(r, v.multiplyScalar(0.6).add(p.dir), 5); } }
    if (this.won) { this.won += dt; return; } if (!this.left) { this.won = 0.01; w.show(this.goal, this.pins[4].at.p(0, 1.6, 0)); w.sfx('pop', 0, 3, false); for (const p of this.pins) w.fx('burst', p.at.p(0, 1.4, 0), { n: 16, c: ['#fff6dc', '#ffe08a', '#ffffff'], sp: 7 }); w.tip(this.used === 1 ? 'Strike!' : 'All down', null, 3); return; }
    if (this.used >= this.balls.length && !moving && this.balls.every(q => q.out || q.speed < 0.2)) { if ((this.wait += dt) > 1.6) { w.tip(`${this.left} still standing. Again`, null, 3); w.sfx('denied'); this.reset(); } } else this.wait = 0;
  }
  fall(p, way, sp) { p.down = 0.01; p.dir.copy(way).addScaledVector(p.n, -way.dot(p.n)).normalize(); this.w.sfx('plate', this.pins.length - this.left, this.pins.length); this.w.fx('burst', p.at.p(0, 1.2, 0), { n: 8, c: ['#ffe08a', '#fff'], sp: 3 + sp * 0.2 }); }
}

// ---------------------------------------------------------------- scarecrows that only walk when you do not look. Each wants to stand on a stone
export class Scarecrows {
  constructor(w, o) { Object.assign(this, o); this.w = w; w.thing(this); this.men = this.from.map(([x, z], i) => { const at = this.site.at(x, z), r = new Rover(w.land, at.n, this.site.p(0, 0, 0).sub(at.p(0, 0, 0))); r.i = i; r.done = null; r.stir = 0; r.solid = at.cyl(0, 0, 0.55, 2.5, { thin: true, y00set: true, nosafe: true, move: (a) => { a.n.copy(r.n); a.e2.copy(r.fwd); a.e1.copy(r.r); a.ox = a.oz = 0; a.y0 = r.h; a.h = r.h + 2.5; a.lo = r.h - 0.3; } }); return r; }); this.eye = V(); this.q = V(); this.reset(); }
  reset() { for (const r of this.men) { r.reset(); r.done = null; r.stir = 0; } for (const s of this.stones) { s.lit = 0; s.man = null; } this.won = false; this.out = 0; }
  // do you look at p? (the camera's eye, or your own nose where there is no camera)
  seen(p) { const w = this.w, b = w.body, v = this.q; if (w.eye) { v.copy(p).sub(w.eye.p); const l = v.length(), c = v.dot(w.eye.d) / l; return c > (w.eye.c || 0.72); } v.copy(p).sub(b.pos); return v.dot(b.fwd) > 0.35 * v.length(); }
  step(dt, w) {
    const b = w.body, C = this.site.p(0, 0, 0), d = b.pos.distanceTo(C); if (this.won || d > 40) return; const inside = d < this.r + 2; if (!inside) { if ((this.out += dt) > 9) { this.out = 0; for (const r of this.men) if (!r.done) r.reset(); } return; } this.out = 0; this.met = true;
    for (const r of this.men) {
      if (r.done) { r.speed = 0; continue; } const eye = this.seen(this.eye.copy(r.pos).addScaledVector(r.n, 1.6)), D0 = r.to(b.pos).length(); if (eye || w.stun > 0) { r.speed = 0; r.stir = Math.max(0, r.stir - dt * 3); continue; }
      r.steer(r.to(b.pos), dt * 5); r.speed = Math.min(4.3, r.speed + dt * 12); let v = r.speed; if (D0 < 0.9) v = 0; r.stir = 1; const n0 = r.n.clone(), c0 = r.pos.distanceTo(C); r.go(v * dt); for (const q of this.men) if (q !== r && q.pos.distanceTo(r.pos) < 1.5) { const a = this.q.copy(r.pos).sub(q.pos).addScaledVector(r.r, 0.4); r.n.addScaledVector(a.normalize(), dt * 5 / w.land.R).normalize(); r.level(); r.put(); }
      { const c1 = r.pos.distanceTo(C); if (c1 > this.r + 1.5 && c1 > c0) { r.n.copy(n0); r.go(0); } }
      for (const s of this.stones) if (!s.man) { const p = s.site.p(0, 0, 0), l = r.pos.distanceTo(p); if (l < 1.25) { s.man = r; r.done = s; s.lit = 1; r.n.copy(s.site.n); r.put(); r.speed = 0; const n = this.stones.filter(q => q.man).length; w.emit('plate', s, n, this.stones.length, { }); if (n === this.stones.length) { this.won = true; w.show(this.goal, C.clone().addScaledVector(this.site.n, 1.6)); } break; } }
      if (!r.done && D0 < 1.25 && Math.abs(b.h - r.h) < 1.6) { w.hurt(r.pos, 1.1); w.sfx('boo'); }
    }
  }
}

// ---------------------------------------------------------------- crows on the wires. Come near and they move over one post. From below, though...
export class Crows {
  constructor(w, o) { Object.assign(this, { r: 3.4, ...o }); this.w = w; w.thing(this); this.birds = this.sit.map(i => ({ i0: i, i, p: V(), up: V(), f: V(), a: V(), t: 1, T: 0, out: 0, st: 'sit' })); w.kernels.ears.push((k) => { if (k.post === undefined) return; for (const c of this.birds) if (c.st !== 'gone' && c.i === k.post && c.t >= 1) this.off(c, w); }); this.reset(); }
  reset() { for (const c of this.birds) { c.i = c.i0; c.t = 1; c.st = 'sit'; c.out = 0; c.near = 0; this.on(c); } }
  on(c) { c.p.copy(this.posts[c.i].top); c.up.copy(c.p).normalize(); }
  off(c, w) { c.st = 'gone'; c.out = 0; w.sfx('caw', 2); w.fx('burst', c.p, { n: 22, c: ['#22252e', '#4a5068', '#ffe08a'], sp: 6 }); w.wallet += 3; w.emit('hop', c); const n = this.birds.filter(q => q.st === 'gone').length; w.emit('plate', this.posts[c.i].k.s, n, this.birds.length, {}); if (n === this.birds.length) w.show(this.goal, this.at); }
  step(dt, w) {
    const b = w.body; if (b.pos.distanceTo(this.at) > 60) return;
    for (const c of this.birds) {
      if (c.st === 'gone') { c.out += dt; c.p.addScaledVector(c.up, dt * 9).addScaledVector(this.posts[c.i].site.e1, dt * 7); continue; }
      if (c.t < 1) { c.t = Math.min(1, c.t + dt / c.T); const e = c.t * c.t * (3 - 2 * c.t), la = c.a.length(), lb = this.posts[c.i].top.length(); c.p.copy(c.a).lerp(this.posts[c.i].top, e).setLength(la + (lb - la) * e + 2.4 * Math.sin(Math.PI * e)); c.up.copy(c.p).normalize(); c.f.subVectors(this.posts[c.i].top, c.a); continue; }
      const f = this.posts[c.i].site.p(0, 0, 0), d = f.distanceTo(b.pos); c.near = d < this.r && b.h < 7 + this.posts[c.i].site.y0 ? c.near + dt : Math.max(0, c.near - dt); if (c.near > 2.6) { const free = this.posts.map((q, i) => i).filter(i => !this.birds.some(q => q.st !== 'gone' && q.i === i)); if (free.length) { free.sort((x, y) => Math.abs(x - c.i) - Math.abs(y - c.i)); c.i = free[0]; c.a.copy(c.p); c.t = 0; c.T = 1.1; c.near = 0; w.sfx('caw', 1); } }
      if (c.p.distanceTo(w.mid) < 1.3) this.off(c, w);
    }
  }
}

// ---------------------------------------------------------------- the silo: stomp the stone inside, and it fills, with you on top
export class Silo {
  constructor(w, o) {
    Object.assign(this, { up: 1.5, top: 17.5, ...o }); this.w = w; w.thing(this); const s = this.site; this.y = 0.15; this.floor = s.cyl(0, 0, this.rad, 0.15, { look: 'grain', lo: -2, nosafe: true, surf: 'corn', move: (q) => { q.h = s.y0 + this.y; } }); this.arm = s.box(0, this.rad / 2 + 0.55, 0.5, this.rad - 1.7, 0.9, { look: 'auger', lo: 0.35, y00set: false, nosafe: true, move: (q, T) => { q.h = s.y0 + this.y + 0.78; q.lo = s.y0 + this.y + 0.2; const a = this.turn; q.base = q.base || { e1: q.e1.clone(), e2: q.e2.clone() }; const c = Math.cos(a), k = Math.sin(a); q.e1.copy(q.base.e1).multiplyScalar(c).addScaledVector(q.base.e2, -k); q.e2.copy(q.base.e2).multiplyScalar(c).addScaledVector(q.base.e1, k); void T; } }); this.reset();
  }
  reset() { this.state = 'empty'; this.t = 0; this.y = 0.15; this.turn = 2.6; this.pour = 0; }
  start(w) { if (this.state !== 'empty') return; this.state = 'fill'; this.t = 0; w.shake(0.3); w.sfx('open'); w.tip('It fills up. Mind the planks', null, 4); }
  step(dt, w) {
    const b = w.body, s = this.site, v = b.pos.clone().sub(s.p(0, 0, 0)), x = v.dot(s.e1), z = v.dot(s.e2), up = v.dot(s.n), here = Math.hypot(x, z) < this.rad + 0.4 && up > -1 && up < 32; this.t += dt; this.pour += ((this.state === 'fill' ? 1 : 0) - this.pour) * Math.min(1, dt * 4);
    if (this.state === 'fill') { this.turn += dt * 0.85; if (this.y < this.top) { this.y = Math.min(this.top, this.y + this.up * dt * (this.stuck ? 0 : 1)); } if (here) { this.away = 0; const c = w.land.ceil(b.pos, b.h); const st = !b.m.airborne && c - b.h < 1.75; if (st && !this.stuck) { w.tip('Mind your head. Step to where the hole is', null, 3); w.sfx('denied'); } this.stuck = st; } else if ((this.stuck = false, this.away = (this.away || 0) + dt) > 14) this.state = 'drain'; }
    else if (this.state === 'drain') { this.y = Math.max(0.15, this.y - dt * 6.5); if (this.y <= 0.15) { this.state = 'empty'; this.t = 0; for (const p of this.plates || []) p.lit = 0; } }
    void noise;
  }
}

// ---------------------------------------------------------------- the long fuse: two rows of kernels that go off behind you, and a very big one at the end
export class Fuse {
  constructor(w, o) { Object.assign(this, { v: 6.3, lead: 1.1, ...o }); this.w = w; w.thing(this); this.reset(); }
  reset() { this.run = 0; this.at = 0; this.cool = 0; this.plate.lit = 0; }
  start(w) { if (this.run || this.cool > 0) return; this.run = 1; this.at = -this.lead * this.v; w.emit('trail', { run: Math.ceil(this.line.len / this.v) }, 'start'); w.tip('RUN', null, 1.6); }
  step(dt, w) {
    if (this.cool > 0 && (this.cool -= dt) <= 0) this.plate.lit = 0; if (!this.run) return; const K = w.kernels, was = this.at, len = this.line.len; { const d = this.dn || (this.dn = V()), you = this.line.near(d.copy(w.body.pos).normalize())[1] * len, gap = you - this.at; this.at += cl(this.v + (gap - 3.6) * 0.9, 5.2, 7.6) * dt; }   // (always just behind you, so that you see it: a little faster when you are fast, a little kinder when you are not) for (const k of this.rows) if (k.along > was && k.along <= this.at) { const near = K.beside(k) < 2.1 && Math.abs(w.body.h - k.base) < 2; k.dud = true; K.pop(k, 'wave'); if (near && !w.body.ride && w.hurt(K.mid(k).clone(), 0.8)) w.sfx('denied'); }
    if (this.at > len - 1.2) this.last.heat = 1; if (this.at >= len + 1.6) { this.run = 0; this.cool = 6; const on = K.beside(this.last) < this.last.r + 0.7; K.pop(this.last, 'wave'); if (!on) w.tip('The last one is your seat', null, 3); }
  }
}

// ---------------------------------------------------------------- the well: in at the top of the world, out at the bottom of it
export class Well {
  constructor(w, o) { Object.assign(this, { r: 3.1, time: 4.6, ...o }); this.w = w; w.thing(this); const n = this.site.n; this.side = this.site.e2.clone(); this.x = this.site.e1.clone(); this.mouths = [this.site, this.end]; void n; this.k = 0; this.H = [this.site.y0, this.end.y0]; }
  reset() { this.no = 0; this.falling = false; }
  // the way through: u 0..1 from the first mouth to the second. It bends round the hot middle of the world
  axis(u, out) { const R = this.w.land.R, a = R + this.H[0], b = R + this.H[1], z = a - u * (a + b); return out.copy(this.site.n).multiplyScalar(z).addScaledVector(this.side, 9 * Math.exp(-((z / 17) ** 2))); }
  step(dt, w) { const b = w.body; if (this.falling && !(b.ride && b.ride.o === this)) { this.falling = false; w.emit('fall', false); } if (b.ride) return; this.mouths.forEach((s, i) => { const v = b.pos.clone().sub(s.p(0, 0, 0)), h = v.dot(s.n), l = Math.sqrt(Math.max(0, v.lengthSq() - h * h)); if (l < 1.5 && h < 0.9 && h > -1.5 && (this.no || 0) < w.t) this.enter(i, b, w); }); }
  enter(i, b, w) { const W = this, off = V(), vel = V(), ax = V(), ay = V(); this.falling = true; w.sfx('whoosh', true); w.emit('fall', true); b.emit('fly', { len: 120, time: this.time }); b.on = null; b.m.launch(1, 2); let t = 0, spun = 0;
    b.ride = { k: 'well', o: this, from: i, off, u: 0, step(q, dt, inp) { t += dt; const T = W.time, k = cl(t / T, 0, 1), e = k < 0.25 ? k * k * 2 : k > 1 ? 1 : 0.125 + (k - 0.25) * (0.875 / 0.75); this.u = e; const u = i ? 1 - e : e; W.axis(u, ax); ay.copy(q.pos);
      if (inp.dir) { const s = q.up.dot(W.site.n) >= 0 ? 1 : -1, x = inp.dir.dot(W.x) * (i ? 1 : 1), y = inp.dir.dot(W.side); vel.x += (x * 7.5 * inp.mag - vel.x) * Math.min(1, dt * 6); vel.y += (y * 7.5 * inp.mag - vel.y) * Math.min(1, dt * 6); void s; } else { vel.x *= Math.exp(-dt * 4); vel.y *= Math.exp(-dt * 4); }
      off.x += vel.x * dt; off.y += vel.y * dt; const l = Math.hypot(off.x, off.y), m = W.r - 0.5, w1 = Math.min(1, Math.min(e, 1 - e) * 14); if (l > m) { off.x *= m / l; off.y *= m / l; } q.pos.copy(ax).addScaledVector(W.x, off.x * w1).addScaledVector(W.side, off.y * w1); q.speed = 20; q.m.mode = 'fall'; q.m.vy = -9; q.m.t = t; spun += dt; if (k >= 1) { const s = i ? W.site : W.end; q.pos.copy(s.p(0, 0.4, 0)); W.no = w.t + 1.2; q.up.copy(s.n); q.free(s.n.clone().multiplyScalar(0.001).addScaledVector(s.e2, 3.2), 0); q.throwUp(17, 2); W.falling = false; w.emit('fall', false); w.sfx('pop', 0, 3, true); w.shake(0.3); w.fx('burst', q.pos.clone(), { n: 40, c: ['#fff6dc', '#ffe08a', '#bfe0ff'], sp: 8 }); return false; } return true; } };
  }
}
