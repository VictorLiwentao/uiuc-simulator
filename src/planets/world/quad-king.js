// The Squirrel King of Quad World: king.js's King, on a roof with four heaps of leaves. He can only fight what he can see.
//   hide in a heap      he loses you, and comes looking, a paw over his eyes. When he bends over your heap: up, from under him
//   first he looks in the right one; then in a wrong one first; and in the end he has learnt from you, and dives as well:
//   he shoots from heap to heap, and you have to meet him in the air
// (who would rather fight in the open can: he charges, runs into the edge and sees stars, as he does everywhere)
// Beaten, he flies once round the world, and lands head first in a heap of leaves.
import { V } from './land.js';
import { King } from './king.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), OUT = /^(wait|leap|sit|flee|gone|orbit|plop|sorry|show|friend)$/, REACH = 3.1;
export class QuadKing extends King {
  constructor(w, o) { super(w, { hits: 3, scale: 2.15, near: 9.5, ...o }); this.critter = 'king'; this.anim = 'idle'; this.spots = o.beds.map(s => s.n.clone().multiplyScalar(w.land.R + s.h).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz)); w.focus = () => (this.onRoof && this.fight ? this.pos : null); }
  reset(w) { super.reset(w); this.deep = 0; this.known = null; this.lookAt = null; if (w.have(this.goal)) { this.state = 'friend'; this.hidden = false; this.put(this.spots[1]); this.fwd.copy(this.site.e2); this.level(this.fwd); } }
  get fight() { if (OUT.test(this.state)) return false; const d = this.h1.subVectors(this.w.body.pos, this.mid), h = d.dot(this.site.n); return h > -1.5 && d.lengthSq() - h * h < (this.r + 3) ** 2; }
  // the heap you are in: 0..3, or -1
  heap() { const b = this.w.bed.in; return b && b.k === 'top' ? this.beds.indexOf(b.s) : -1; }
  go(k) { this.state = k; this.t = 0; }
  // walks to a point on his roof; true when he is there
  walk(p, v, dt) { const d = V().subVectors(p, this.pos); d.addScaledVector(this.site.n, -d.dot(this.site.n)); const l = d.length(); if (l < 0.25) { this.speed = 0; return true; } this.speed = v; this.face(d.clone(), dt * 8); this.put(this.roof(this.pos.clone().addScaledVector(d, Math.min(1, v * dt / l)))); return false; }
  arc(from, to, u, high) { const p = from.clone().lerp(to, u), n = this.site.n; const e = from.clone().sub(this.mid).dot(n) * (1 - u) + to.clone().sub(this.mid).dot(n) * u; this.roof(p, e + 4 * u * (1 - u) * high); this.pos.copy(p); this.up.copy(p).normalize(); this.level(this.fwd); }
  // ---- the first minute: he stands on the fountain, laughs, and is off with the glass
  intro(p, look) { this.go('show'); this.hidden = false; this.put(p); this.fwd.copy(look).sub(p); this.level(this.fwd); this.from = p.clone(); }
  step(dt, w) {
    const b = w.body, phase = this.hits - this.left, at = this.heap(), S = this.state;
    if (S === 'show') { this.t += dt; if (this.t > 1.9) { if (!this.off) { this.off = true; w.sfx('kingLaugh'); w.fx('puff', this.pos, { n: 14, k: 1.8 }); } const u = clamp((this.t - 1.9) / 2.6, 0, 1), to = this.run[0], ax = V().crossVectors(this.from, to).normalize(), a = this.from.angleTo(to) * u; this.pos.copy(this.from).applyAxisAngle(ax, a).setLength(this.from.length() + (to.length() - this.from.length()) * u + 4 * u * (1 - u) * 26); this.up.copy(this.pos).normalize(); this.fwd.crossVectors(ax, this.up); this.level(this.fwd); if (u >= 1) { this.put(to); this.go('wait'); } } return; }
    // you found another way up: he is there all the same, out of the sky
    if (S === 'wait' && this.onRoof && b.pos.distanceTo(this.mid) < this.r) { this.at = this.run.length; this.from = this.mid.clone().addScaledVector(this.site.n, 26); this.to = this.mid; this.state = 'leap'; this.t = 0; this.T = 1.1; w.sfx('kingLaugh'); return; }
    if (S === 'friend') { this.t += dt; this.speed = 0; this.face(this.t1.subVectors(b.pos, this.pos), dt * 4); return; }
    if (S === 'orbit') { this.nutsGo(dt, w); const T = 5.2, u = Math.min(1, (this.t += dt) / T), a = u * Math.PI * 2, R0 = this.from.length(), to = this.spots[1], ax = this.ax, e = u * u; this.pos.copy(this.from).applyAxisAngle(ax, a).lerp(to, e * e * e * e).setLength((R0 + (to.length() - R0) * e) + 15 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7); this.up.copy(this.pos).normalize(); this.fwd.crossVectors(ax, this.up); this.level(this.fwd); this.speed = 9; if (u >= 1) { this.put(to); this.go('plop'); this.speed = 0; w.shake(0.5); w.sfx('heap'); w.sfx('plate', 1, 1); w.emit('leafy', 'dive', { deep: 1, king: true }); w.fx('burst', this.pos, { n: 60, c: ['#ffe58a', '#ff8a3c', '#fff'], sp: 9 }); } return; }
    if (S === 'plop') { this.t += dt; if (this.t > 1.5) { this.go('sorry'); w.show(this.goal, this.mid.clone().addScaledVector(this.site.n, 1.6)); w.sfx('open'); } return; }
    if (S === 'sorry') { this.t += dt; this.face(this.t1.subVectors(b.pos, this.pos), dt * 5); if (w.have(this.goal) && this.t > 3) this.go('friend'); return; }
    // in the fight, and you are gone: where?
    if (at >= 0 && /throw|aim/.test(S) && this.t > 0.15) { this.known = at; if (phase >= 2) { this.go('jumpin'); this.from = this.pos.clone(); this.n = this.nearest(this.pos, -1); } else { this.go('lost'); this.list = phase ? [(at + 1 + (this.w.t * 7 | 0) % 3) % 4, -1] : [-1]; } w.sfx('denied'); if (!this.told) { this.told = true; w.tip('He cannot see you. Wait until he bends over you, then <b>jump</b>', null, 4); } }
    if (phase >= 2 && S === 'throw' && this.t > 0.2 && at < 0) { this.nutsGo(0, w); this.go('jumpin'); this.from = this.pos.clone(); this.n = this.nearest(this.pos, -1); }
    if (!/lost|search|peer|stamp|jumpin|under|shoot/.test(this.state)) { if (this.state === 'aim' || this.state === 'charge') this.deep = 0; super.step(dt, w); return; }
    // ---- his own part
    this.hold(w); this.t += dt; this.squash = Math.max(0, this.squash - dt * 2); this.nutsGo(dt, w); if (!this.onRoof) { if ((this.lost += dt) > 4) { this.go('sit'); this.deep = 0; this.speed = 0; this.put(this.mid); w.emit('music', { level: 2, boss: false }); return; } } else this.lost = 0; const dist = b.pos.distanceTo(this.pos), fast = 1 + 0.35 * phase;
    if (this.state === 'lost') { this.speed = 0; if (this.t > 0.9) this.go('search'); return; }
    if (this.state === 'search') { if (at < 0 && !b.m.airborne) { this.go('throw'); this.thrown = 0; return; } if (at >= 0) this.known = at; const i = this.list[0] < 0 ? this.known : this.list[0]; if (this.walk(this.spots[i], 3.6 * fast, dt)) { this.list.shift(); this.last = i; this.go('peer'); } return; }
    // he bends over a heap and listens
    if (this.state === 'peer') { this.speed = 0; if (this.t > 2.1 / fast) { if (this.last === at) { this.go('stamp'); } else if (this.list.length) this.go('search'); else { this.list = [-1]; this.go(at >= 0 ? 'search' : 'throw'); this.thrown = 0; } } return; }
    // found: out you go
    if (this.state === 'stamp') { if (this.t > 0.35) { if (at === this.last) { w.bed.in = null; w.hurt(this.pos, 1); w.sfx('kingLaugh'); w.shake(0.3); } this.list = [-1]; this.go('throw'); this.thrown = 0; this.t = -0.6; } return; }
    if (this.state === 'jumpin') { const u = Math.min(1, this.t / 0.75); this.speed = 6; this.face(this.t1.subVectors(this.spots[this.n], this.pos), dt * 9); this.arc(this.from, this.spots[this.n], u, 3.4); if (u >= 1) { this.go('under'); this.speed = 0; w.sfx('heap'); w.emit('leafy', 'dive', { deep: 0.8, king: true, p: this.pos.clone() }); if (!this.told2) { this.told2 = true; w.tip('He has learnt it from you! Meet him in the air', null, 4); } } return; }
    if (this.state === 'under') { this.deep += (1 - this.deep) * Math.min(1, dt * 12); this.put(this.pos.copy(this.spots[this.n])); this.face(this.t1.subVectors(b.pos, this.pos), dt * 6); if (dist < 1.9 && !w.bed.in && !b.m.airborne) w.hurt(this.pos, 1); if (this.t > 1.5) { this.to = at >= 0 && at !== this.n ? at : this.nearest(b.pos, this.n); this.from = this.spots[this.n].clone(); this.go('shoot'); this.deep = 0; w.sfx('burst', 2); w.emit('leafy', 'burst', { stage: 2, king: true, p: this.pos.clone() }); } return; }
    if (this.state === 'shoot') { const T = 1.75, u = Math.min(1, this.t / T); this.speed = 9; this.face(this.t1.subVectors(this.spots[this.to], this.pos), dt * 9); this.arc(this.from, this.spots[this.to], u, 6.4); if (b.m.airborne && b.m.vy > 0 && this.near2(b, 2.4, 2.6)) { this.ouch(w); return; } if (dist < 1.7 && !w.bed.in && w.hurt(this.pos, 1)) w.sfx('kingLaugh'); if (u >= 1) { this.n = this.to; w.sfx('heap'); w.emit('leafy', 'dive', { deep: 0.8, king: true, p: this.pos.clone() }); if (at === this.n) { w.bed.in = null; w.hurt(this.pos, 1); w.sfx('kingLaugh'); } this.wave = { r: 0.6 }; this.go('under'); } this.waveGo(dt, w); return; }
  }
  waveGo(dt, w) { const q = this.wave; if (!q) return; q.r += dt * 9; if (q.r > this.r) this.wave = null; void w; }
  nearest(p, not) { let k = 0, d = 1e9; this.spots.forEach((s, i) => { if (i === not) return; const e = s.distanceToSquared(p); if (e < d) { d = e; k = i; } }); return k; }
  // is he beside b, no more than r away, and h over or under?
  near2(b, r, h) { const v = this.h1.subVectors(this.pos, b.pos), y = v.dot(this.site.n) + 1; return Math.abs(y) < h && v.lengthSq() - (y - 1) ** 2 < r * r; }
  // you come up out of the leaves: is he over you?
  under(w) { if (this.fight && /search|peer|stamp/.test(this.state) && this.near2(w.body, REACH, 3)) { this.deep = 0; this.ouch(w); } }
  ouch(w) { super.ouch(w); this.deep = 0; if (this.state === 'flee') { this.go('orbit'); this.nuts.forEach(n => { n.on = false; }); this.ax = V().crossVectors(this.pos, this.f0).normalize(); } }
  // ---- how he holds himself (critter.js), and his crown
  look() { const m = this.state, up = this.t; return m === 'show' ? { anim: this.t < 1.9 ? 'taunt' : 'glide' } : m === 'friend' ? { anim: 'sit' } : m === 'orbit' ? { anim: 'ball' } : m === 'plop' ? { anim: 'dive', upside: true } : m === 'sorry' ? { anim: 'dizzy' } : m === 'wait' || m === 'sit' ? { anim: this.h1.subVectors(this.w.body.pos, this.pos).lengthSq() < 900 ? 'taunt' : 'idle' } : m === 'leap' || m === 'shoot' || m === 'jumpin' || m === 'home' ? { anim: up < 0.35 ? 'jump' : 'flip' } : m === 'throw' ? { anim: this.hop > 0 ? 'throw' : 'idle', act: 0.35 - this.hop, cross: true } : m === 'aim' ? { anim: 'aim' } : m === 'charge' ? { anim: 'run' } : m === 'dizzy' ? { anim: 'dizzy' } : m === 'hit' ? { anim: 'hurt' } : m === 'lost' ? { anim: 'search' } : m === 'search' ? { anim: 'walk' } : m === 'peer' ? { anim: 'aim' } : m === 'stamp' ? { anim: 'jump' } : m === 'under' ? { anim: 'swim', deep: 1.05 } : { anim: 'idle' }; }
  draw(view, dt, t) { super.draw(view, dt, t); if (this.state === 'orbit') { const k = 1 + 9 * Math.sin(Math.PI * clamp((this.t - 0.4) / 4.2, 0, 1)) ** 0.6; for (let i = 0; i < 4; i++) view.glow.put(this.pos, { v: this.t2.set(0, 0, 0), sp: 2 * k, life: 1.3, s: 0.8 * k * (0.5 + Math.random()), c: ['#fff6dc', '#ffd27a', '#ff9a3c', '#ffe9b0'][i], a: 0.85 }); } const c = this.body; if (!c || !this.crown.visible) return; const s = this.body.size; c.at('head', 0, 0.47, 0.0, this.crown.position); c.bones[2].getWorldQuaternion(this.crown.quaternion); this.crown.scale.setScalar(s * 0.62 * (this.small || 1)); if (this.dizzy || this.state === 'sorry') { if (Math.random() < dt * 20) view.glow.put(this.crown.position, { v: this.up, sp: 5, life: 0.6, s: 0.25, c: '#ffe58a' }); }  }
}
