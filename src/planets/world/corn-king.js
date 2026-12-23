// The Squirrel King on the lid of the great popper. He throws kernels at you, and that is his mistake: they stay lying on the hot
// lid. Stomp one when he is beside it, and up he goes. Behind a cloud of popcorn you are safe: he runs his head into it.
import { V } from './land.js';
import { King } from './king.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export class CornKing extends King {
  constructor(w, o) {
    super(w, o); const K = w.kernels; this.seeds = Array.from({ length: 7 }, (_, i) => { const k = K.add(o.site, Math.sin(i) * 3, Math.cos(i) * 3, { y: o.y, r: 0.8, power: 14.5, stay: 5.5, again: 0.1, wait: () => false, range: 12 }); k.king = true; return k; });
    K.ears.push((k, by) => { if (k.king && by !== 'heat' && by !== 'chain' && this.fighting && this.state !== 'hit' && this.state !== 'home' && this.pos.distanceTo(K.mid(k)) < 3.5) this.boom(w); });
  }
  get fighting() { return !/wait|leap|sit|gone/.test(this.state); }
  reset(w) { super.reset(w); this.clear(); this.runs = 0; this.beaten = 0; }
  clear() { for (const k of this.seeds || []) { k.st = 'gone'; k.t = 0; k.s.off = true; k.fuse = -1; } }
  step(dt, w) {
    if (!this.fighting) { super.step(dt, w); if (this.state === 'throw') { this.clear(); w.tip('Stomp a kernel when he is beside it', null, 5); } return; }
    const b = w.body, d = this.t1; this.t += dt; this.squash = Math.max(0, this.squash - dt * 2); this.hop = Math.max(0, this.hop - dt); this.nutsGo(dt, w); d.subVectors(b.pos, this.pos); const dist = d.length(), phase = this.hits - this.left, rage = 1 + phase * 0.17;
    if (!this.onRoof) { if ((this.lost += dt) > 4) { this.state = 'sit'; this.speed = 0; this.dizzy = 0; this.put(this.mid); this.clear(); w.emit('music', { level: 2, boss: false }); return; } } else this.lost = 0;
    if (this.state === 'throw') { this.speed = 0; this.face(d, dt * 7); const n = 3 + phase, every = 0.6 / rage; if (this.thrown < n && this.t > 0.5 + this.thrown * every) { this.thrown++; this.toss(w, phase); this.hop = 0.35; } if (this.t > 0.5 + n * every + 1.1) { this.state = 'aim'; this.t = 0; this.runs = 2 + phase; w.sfx('kingLaugh'); } }
    else if (this.state === 'aim') { this.speed = 7; this.face(d, dt * 6); if (Math.random() < dt * 30) w.fx('puff', this.pos, { n: 1, k: 1 }); if (this.t > 0.85 / rage) { this.state = 'charge'; this.t = 0; } }
    else if (this.state === 'charge') {
      this.speed = Math.min(11 * rage, this.speed + dt * 30); this.face(d, dt * (0.5 + 0.35 * phase)); this.t2.copy(this.pos).addScaledVector(this.fwd, this.speed * dt).setLength(this.R); this.put(this.t2.clone());
      for (const k of this.seeds) if (k.st === 'cloud' && k.t > 0.2 && w.kernels.mid(k, this.t2).distanceTo(this.pos) < 2.5 + 0.3) { k.t = k.stay; this.state = 'dizzy'; this.t = 0; this.speed = 0; w.shake(0.3); w.sfx('pop', 3, 2, false); if (!this.taught) { this.taught = true; w.tip('Stuck! Jump on him', null, 3); } return; }
      const out = this.pos.distanceTo(this.mid); if (out > this.r - 0.9 && this.fwd.dot(this.t2.subVectors(this.pos, this.mid)) > 0) { this.speed = 0; w.fx('puff', this.pos, { n: 10, k: 1.3 }); this.t = 0; if (--this.runs > 0) this.state = 'aim'; else { this.state = 'home'; this.from = this.pos.clone(); this.to = this.mid.clone(); } } }
    else if (this.state === 'dizzy') { this.speed = 0; this.dizzy = 1; this.fwd.applyAxisAngle(this.up, Math.sin(this.t * 5) * dt * 1.6); const m = b.m, over = this.t2.subVectors(b.pos, this.pos), hh = over.dot(this.up), lat = Math.sqrt(Math.max(0, over.lengthSq() - hh * hh)); if ((lat < 2.1 && hh > 0.5 && hh < 2.9 && m.airborne && m.vy < 0) || (dist < 1.9 && (m.mode === 'dive' || m.mode === 'slide'))) { b.throwUp(11.5, 2); this.boom(w); return; } if (this.t > 3.2 - phase * 0.3) { this.dizzy = 0; this.t = 0; this.state = 'aim'; } }
    else if (this.state === 'hit') { const u = Math.min(1, this.t / 1.15); this.speed = 0; this.put(this.t2.copy(this.from).lerp(this.to, u).setLength(this.R + 4 * u * (1 - u) * 7.5).clone()); this.fwd.applyAxisAngle(this.up, dt * 13); if (u >= 1) { this.state = 'home'; this.t = 0; this.from = this.pos.clone(); this.to = this.mid.clone(); w.shake(0.35); w.fx('puff', this.pos, { n: 14, k: 1.8 }); } }
    else if (this.state === 'home') { const u = Math.min(1, this.t / 0.8); this.put(this.from.clone().lerp(this.to, u).setLength(this.R + 4 * u * (1 - u) * 3)); if (u >= 1) { this.state = 'throw'; this.thrown = 0; this.t = 0; w.shake(0.35); w.fx('puff', this.pos, { n: 14, k: 1.8 }); this.wave = { r: 0.6 }; w.sfx('bounce', 1); } }
    if (dist < 1.9 && !/dizzy|hit|home/.test(this.state) && w.hurt(this.pos, 1.15)) w.sfx('kingLaugh');
    if (this.wave) { const q = this.wave; q.r += dt * 8.5; const lat = b.pos.distanceTo(this.mid); if (!b.m.airborne && !(b.on && b.on.kernel) && Math.abs(lat - q.r) < 0.6 && b.h < this.R - w.land.R + 0.4) w.hurt(this.mid, 0.8); if (q.r > this.r) this.wave = null; }
  }
  // what he throws stays where it lands, and gets hot
  nutsGo(dt, w) { for (const n of this.nuts) if (n.on) { n.t += dt; n.v.addScaledVector(n.up, -18 * dt); n.p.addScaledVector(n.v, dt); if (w.mid.distanceTo(n.p) < 0.95) w.hurt(n.p, 0.9); if (n.t >= n.T) { n.on = false; this.plant(n.mark, w); } } }
  plant(p, w) {
    const b = w.body, k = this.seeds.find(q => q.st === 'gone') || this.seeds.reduce((a, q) => (q.st === 'raw' && (a.st !== 'raw' || q.t > a.t) ? q : a)), s = this.site, v = p.clone().sub(s.p(0, 0, 0)); w.fx('puff', p, { n: 7, k: 1, c: '#e8b04a' }); w.sfx('plate', 0, 1); if (b.pos.distanceTo(p) < 1.5 && !b.m.airborne) w.hurt(p, 0.8);
    let x = v.dot(s.e1), z = v.dot(s.e2); for (const q of this.seeds) if (q !== k && q.st !== 'gone' && Math.hypot(q.home.ox - x, q.home.oz - z) < 2) { const l = Math.hypot(x, z) || 1; x -= x / l * 2; z -= z / l * 2; } k.s.ox = k.home.ox = x; k.s.oz = k.home.oz = z; k.st = 'raw'; k.t = 0; k.s.off = false; k.heat = 0; k.fuse = 11 - (this.hits - this.left) * 1.2;
  }
  boom(w) {
    this.left--; this.squash = 1; this.dizzy = 0; w.shake(0.5); w.sfx('kingHit', this.hits - this.left); w.fx('burst', this.pos.clone().addScaledVector(this.up, 1.5), { n: 60, c: ['#ffe58a', '#fff', '#ff8a3c'], sp: 10 }); this.t = 0; this.speed = 0;
    if (this.left > 0) { this.state = 'hit'; this.from = this.pos.clone(); const v = this.t2.subVectors(this.pos, w.body.pos); v.addScaledVector(this.site.n, -v.dot(this.site.n)); if (v.lengthSq() < 0.01) v.copy(this.fwd); this.to = this.pos.clone().addScaledVector(v.normalize(), 5).sub(this.mid); this.to.addScaledVector(this.site.n, -this.to.dot(this.site.n)).clampLength(0, this.r - 2).add(this.mid); return; }
    this.state = 'gone'; this.fled = false; this.hidden = true; this.beaten = w.t || 1; this.clear(); this.wave = null; for (const n of this.nuts) n.on = false; w.sfx('kingDown'); w.sfx('pop', 0, 3, true); w.emit('music', { level: 1, boss: false }); w.show(this.goal, this.mid.clone().addScaledVector(this.site.n, 1.5)); if (w.corn) w.corn.erupt(10);
  }
}
void cl; void V;
