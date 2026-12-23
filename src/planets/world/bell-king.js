// The King of the Clockwork World lives under the great bell of the carillon, and he fights in time. A round is four bars:
//   bar 1  the call: he beats out what is coming (a wood block: a nut; a low bell: the whole floor will shake)
//   bar 2  the answer: the same, for real. Nuts land on their beat; when the floor shakes, be in the air
//   bar 3  he aims, four ticks, and a line on the floor shows where. On the last tick he stops turning
//   bar 4  on the one he charges. Straight through, unless the great bell stands in his way: BONG, stars, stomp on him
// Three times. Then he hides under his bell, and the bell has the last word. Rules only (and his few extra things to draw).
import * as THREE from 'three';
import { King } from './king.js';
import { V } from './land.js';
import { mod, off } from './bell-beat.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180;
// what he beats, round by round: [beat, 'n'ut or 'q'uake]
export const SCORE = [[[0, 'n'], [1, 'n'], [2, 'n']], [[0, 'q'], [2, 'q']], [[0, 'n'], [1, 'q'], [2, 'n'], [3, 'q']]];
export const BELL = { lip: 2.75, r: 1.95, lo: 0.7, h: 4.5 };
export class ClockKing extends King {
  constructor(w, o) {
    super(w, { hits: 3, scale: 9.5, ...o }); const s = this.site, y = this.y; this.sq = 0; this.ring = 0; this.ringA = 0; this.flash = 0;
    // the great bell: its lip, and the crown you can land on. It comes down on him at the end
    const drop = (q, a, b) => { q.move = () => { q.h = s.y0 + y + b - this.down * 0.65; q.lo = s.y0 + y + a - this.down * 0.68; }; }; this.down = 0; this.lip = s.cyl(0, 0, BELL.lip, y + 1.7, { lo: y + BELL.lo, slick: true, range: 1, nosafe: true, move: () => {}, see: true }); drop(this.lip, BELL.lo, 1.7); this.crown = s.cyl(0, 0, BELL.r, y + BELL.h, { lo: y + 1.6, slick: true, range: 1, nosafe: true, see: true, move: () => {}, onland: (W, q, stomp) => { if (this.state === 'under') this.knock(W, stomp); else { this.bong(W, 0.4); } } }); drop(this.crown, 1.6, BELL.h);
    // four pistons in the floor, for getting up there. They come out when he hides
    this.lifts = [45, 135, 225, 315].map(a => s.cyl(Math.sin(a * D) * 5.2, Math.cos(a * D) * 5.2, 1.0, y + 0.12, { lo: y - 0.5, look: 'none', own: true, crew: 'pad', off: true, bounce: 14.6, range: 0.5 })); this.b0 = 0;
  }
  // the seat: on the roof, on the far side of the bell from you
  seat(out = V()) { const p = this.w.body.pos, v = this.t2.subVectors(p, this.mid); v.addScaledVector(this.site.n, -v.dot(this.site.n)); if (v.lengthSq() < 0.1) v.copy(this.site.e2); v.normalize(); return out.copy(this.mid).addScaledVector(v, -6.6).setLength(this.R); }
  reset(w) { super.reset(w); this.away = null; this.from2 = null; this.onSeat = null; this.sent = 0; this.aim = 0; this.stopped = -1; this.down = 0; this.call = null; this.bonk = 0; for (const l of this.lifts || []) l.off = true; }
  begin(w) { this.state = 'round'; this.b0 = Math.ceil(w.land.T.beat / 4) * 4; if (this.b0 - w.land.T.beat < 1) this.b0 += 4; this.done = -1; this.left = this.left || this.hits; this.fake = null; w.emit('music', { level: 3, boss: true }); w.sfx('kingLaugh'); w.emit('boss', this); if (!this.told) { this.told = true; w.tip('Listen: he beats it first, then he does it', null, 5); } }
  bong(w, k = 1) { this.bonk = 1; this.bonkT = w.t; w.sfx('bell', w.key() - 12); w.sfx('bell', w.key()); w.shake(0.25 + 0.4 * k); w.fx('burst', this.mid.clone().addScaledVector(this.site.n, 2.5), { n: 20 + 40 * k | 0, c: ['#ffe58a', '#ffffff', '#ffb52e'], sp: 6 + 6 * k }); }
  step(dt, w) {
    const b = w.body, d = this.t1, B = w.land.T.beat; this.t += dt; this.squash = Math.max(0, this.squash - dt * 2); this.flash = Math.max(0, this.flash - dt * 2.5); this.nutsGo(dt, w); if (this.ringA > 0) { this.ring += dt * 34; this.ringA -= dt * 2.2; }
    if (this.state === 'gone') { this.hop3(dt, w); return; } d.subVectors(b.pos, this.pos); const dist = d.length();
    if (this.state === 'wait' || (this.state === 'leap' && this.at < this.run.length)) { this.t -= dt; this.squash += 0; super.step(dt, w); return; }
    if (this.state === 'leap') { if (!this.onSeat) { this.onSeat = this.seat(); this.to = this.onSeat.clone(); } const u = Math.min(1, this.t / this.T), l = this.from.length() + (this.R - this.from.length()) * u + 16 * u * (1 - u); this.speed = 7; this.put(this.t2.copy(this.from).lerp(this.to, u).setLength(l).clone()); this.face(d.subVectors(this.to, this.from), 1); if (u >= 1) { this.state = 'sit'; this.onSeat = null; this.speed = 0; } return; }
    if (this.state === 'sit') { this.speed = 0; if (this.pos.distanceTo(this.mid) < 4) this.put(this.seat()); this.face(d, dt * 6); if (this.onRoof && b.h > this.R - w.land.R - 0.5 && !b.m.airborne) this.begin(w); return; }
    if (!this.onRoof) { if ((this.lost += dt) > 4) { this.state = 'sit'; this.dizzy = 0; this.down = 0; for (const l of this.lifts) l.off = true; this.put(this.seat()); w.emit('music', { level: 2, boss: false }); return; } } else this.lost = 0;
    if (this.state === 'under') { this.hide(dt, w); return; }
    const phase = Math.min(2, this.hits - this.left), S0 = this.score = SCORE[phase], x = B - this.b0, i = Math.floor(x), fresh = i !== this.done; if (fresh) this.done = i; this.speed = 0;
    // stomped on: up into the air and to another place, where the next round begins on the bar
    if (this.state === 'hit') { if (this.t < 0.9) return; if (!this.from2) { this.from2 = this.pos.clone(); this.to2 = this.seat(); this.t = 0.9; } const u = Math.min(1, (this.t - 0.9) / 0.8); this.speed = 7; this.put(this.t2.copy(this.from2).lerp(this.to2, u).setLength(this.R + 12 * u * (1 - u)).clone()); if (u >= 1) { this.from2 = null; if (this.left <= 0) { this.dive(w); return; } this.state = 'round'; this.b0 = Math.ceil((B + 0.6) / 4) * 4; this.done = -1; w.shake(0.2); w.sfx('kingLaugh'); } return; }
    if (this.state === 'dizzy') { this.dizzy = 1; this.fwd.applyAxisAngle(this.up, Math.sin(this.t * 5) * dt * 1.6); const m = b.m, over = this.t2.subVectors(b.pos, this.pos), hh = over.dot(this.up), lat = Math.sqrt(Math.max(0, over.lengthSq() - hh * hh)); if ((lat < 2.1 && hh > 0.5 && hh < 2.9 && m.airborne && m.vy < 0) || (dist < 1.9 && (m.mode === 'dive' || m.mode === 'slide'))) { this.ouch(w); return; } if (B > this.wake) { this.dizzy = 0; this.state = 'round'; this.b0 = Math.ceil(B / 4) * 4; this.done = -1; w.sfx('kingLaugh'); } return; }
    if (x < 0) { this.face(d, dt * 5); return; }
    // ---- bars 1 and 2
    if (x < 8) {
      const S = S0; this.face(d, dt * 6); for (const [at, k] of S) { if (fresh && i === at) { this.hop = 0.35; this.call = { k, t: 0 }; if (k === 'n') { w.sfx('tick', true); w.fx('burst', this.pos.clone().addScaledVector(this.up, 2.4), { n: 6, c: ['#e0a062', '#fff'], sp: 3 }); } else { w.sfx('bell', w.key() - 12); this.flash = 0.45; this.kind = 'q'; } this.kick = 1; }
        if (k === 'n' && x >= at + 2 && !(this.sent & (1 << at)) && x < at + 3) { this.sent |= 1 << at; this.throwNut(w, (this.b0 + 4 + at - B) / 2); this.kick = 1; }
        if (k === 'q' && x > at + 3) this.up2 = Math.max(0, 1 - Math.abs(x - at - 3.5) * 2); if (k === 'q' && fresh && i === at + 4) this.quake(w); }
      if (x >= 4) { const q = S.find(s => s[1] === 'q' && x > s[0] + 3 && x < s[0] + 4); this.lift0 = q ? Math.sin((x - q[0] - 3) * Math.PI) * 1.6 : 0; this.pos.setLength(this.R + this.lift0); } if (x > 7.9) { this.sent = 0; this.lift0 = 0; this.pos.setLength(this.R); } this.touch(w, dist); return; }
    // ---- bar 3: he aims
    if (x < 12) { this.sent = 0; this.aim = clamp((x - 8) / 3.4, 0, 1); if (fresh) { w.sfx('tick', i === 11); if (i === 8 && !this.said1) { this.said1 = true; w.tip('Get the bell between him and you', null, 4); } } if (x < 11.3) { this.face(d, dt * 7); if (phase > 1) { this.t2.crossVectors(this.up, this.fwd).multiplyScalar(dt * 2.6); this.put(this.pos.clone().add(this.t2).sub(this.mid).setLength(6.6).add(this.mid).setLength(this.R)); this.speed = 3; } } this.touch(w, dist); return; }
    // ---- bar 4: he goes
    if (x < 16) { this.aim = 0; if (this.stopped !== this.b0) { this.speed = 15 + 2 * phase; if (fresh && i === 12) { w.sfx('whoosh', true); w.fx('puff', this.pos, { n: 10, k: 1.5 }); } this.t2.copy(this.pos).addScaledVector(this.fwd, this.speed * dt).setLength(this.R); this.put(this.t2.clone()); const c = this.t2.subVectors(this.pos, this.mid), l = c.length(), to = this.fwd.dot(c) < 0; if (l < BELL.lip + 0.75 && to) { this.stopped = this.b0; this.state = 'dizzy'; this.t = 0; this.wake = Math.ceil(B / 4) * 4 + (phase ? 4 : 8); this.speed = 0; this.bong(w); w.sfx('kingHit', 1); if (!this.taught) { this.taught = true; w.tip('Now! Jump on him', null, 3); } return; } if (l > this.r - 0.8 && !to) { this.stopped = this.b0; w.sfx('denied'); w.fx('puff', this.pos, { n: 8, k: 1.2 }); this.squash = 0.4; if (!this.said2) { this.said2 = true; w.tip('He has to run into the bell', null, 3); } } } else this.face(d, dt * 5); this.touch(w, dist); return; }
    this.b0 += 16; this.done = -1;
  }
  touch(w, dist) { const b = w.body; if (dist > 1.9) return; const hh = this.t2.subVectors(b.pos, this.pos).dot(this.up); if (hh > 0.9 && b.m.airborne && b.m.vy < 0) { b.throwUp(9.5, 0); this.squash = 0.5; w.sfx('bounce', 0.4); return; } if (w.hurt(this.pos, 1.1)) w.sfx('kingLaugh'); }
  // a nut that lands on its beat, T seconds from now
  throwNut(w, T) { const n = this.nuts.find(q => !q.on); if (!n) return; T = Math.max(0.6, T); const b = w.body, at = this.t2.copy(b.pos).addScaledVector(b.velocity(V()), 0.35); at.sub(this.mid); at.addScaledVector(this.site.n, -at.dot(this.site.n)); if (at.length() > this.r - 0.5) at.setLength(this.r - 0.5); if (at.length() < 3.4) at.setLength(3.4); at.add(this.mid).setLength(this.R); n.mark.copy(at); n.p.copy(this.pos).addScaledVector(this.up, 2.2); n.v.subVectors(at, n.p).multiplyScalar(1 / T).addScaledVector(this.up, 0.5 * 18 * T); n.up = this.up.clone(); n.t = 0; n.on = true; n.T = T; this.hop = 0.35; w.sfx('whoosh', false); }
  quake(w) { const b = w.body; this.ring = 1; this.ringA = 1; this.flash = 1; this.squash = 0.6; w.shake(0.35); w.sfx('plate', 0, 9); w.sfx('bell', w.key() - 12); w.fx('puff', this.pos, { n: 12, k: 1.8 }); if (this.onRoof && !b.m.airborne && !b.ride && b.h < this.R - w.land.R + 0.4) w.hurt(this.pos, 0.8); }
  ouch(w) { this.left--; this.squash = 1; this.dizzy = 0; w.body.throwUp(12.5, 2); w.shake(0.4); w.sfx('kingHit', this.hits - this.left); w.fx('burst', this.pos.clone().addScaledVector(this.up, 1.5), { n: 50, c: ['#ffe58a', '#fff', '#ff8a3c'], sp: 9 }); this.t = 0; this.state = 'hit'; this.from2 = null; }
  // ---- the end: under the bell
  dive(w) { this.state = 'under'; this.t = 0; this.from = this.pos.clone(); this.speed = 0; w.sfx('whoosh', true); }
  hide(dt, w) { if (this.t < 0.7) { const u = this.t / 0.7; this.put(this.t2.copy(this.from).lerp(this.mid, u).setLength(this.R + 8 * u * (1 - u)).clone()); this.hidden = u > 0.75; return; } this.hidden = true; if (this.down < 1) { const was = this.down; this.down = Math.min(1, this.down + dt * 5); if (was < 1 && this.down >= 1) { this.bong(w, 0.3); w.tip('Is he hiding? Ring for him: up on a drum, down on the bell', null, 6); for (const l of this.lifts) l.off = false; w.fx('puff', this.mid, { n: 16, k: 2 }); } }
    if (Math.floor(w.land.T.beat) !== this.done) { this.done = Math.floor(w.land.T.beat); if (mod(this.done, 4) === 1) { w.sfx('kingLaugh'); this.bonk = 0.25; this.bonkT = w.t; } } }
  knock(w) { this.state = 'gone'; this.fled = false; this.t = 0; for (const l of this.lifts) l.off = true; this.bong(w, 1.4); for (const [i, k] of [0, 4, 7, 12, 16].entries()) { void i; w.sfx('bell', w.key() + k); } w.body.throwUp(15, 2); w.sfx('kingDown'); w.emit('music', { level: 1, boss: false }); this.hidden = false; this.away = 0; this.put(this.mid); w.shake(0.8); }
  // out from under it, and away to the stars
  hop3(dt, w) { if (this.away === undefined || this.away === null) return; this.away += dt; const u = this.away; this.down = Math.max(0, this.down - dt * 3); if (u < 0.5) { this.hidden = true; return; } if (u < 2.6) { this.hidden = false; const q = u - 0.5; this.pos.copy(this.mid).addScaledVector(this.site.e1, 4 + q * 9).setLength(this.R + 1 + 34 * q); this.fwd.applyAxisAngle(this.up, dt * 14); this.level(this.fwd); this.speed = 7; w.fx('burst', this.pos, { n: 2, c: ['#ffe58a', '#fff'], sp: 2 }); if (!this.shown && u > 1.2) { this.shown = true; w.show(this.goal, this.mid.clone().addScaledVector(this.site.e1, 5.5).addScaledVector(this.site.n, 1.5)); } return; } if (!this.hidden) w.fx('burst', this.pos, { n: 40, c: ['#fff', '#ffe58a', '#9fecff'], sp: 12 }); this.hidden = true; this.away = null; this.shown = false; }
  build(view) {
    super.build(view); const gm = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o }); this.lineM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), gm({ color: '#ff5a2a', opacity: 0.6 })); this.lineM.renderOrder = 4; this.lineM.visible = false; view.add(this.lineM);
    this.floorM = new THREE.Mesh(new THREE.CircleGeometry(this.r + 0.2, 64).rotateX(-Math.PI / 2), gm({ color: '#6fb4ff', opacity: 0 })); this.floorM.renderOrder = 3; this.floorM.visible = false; view.add(this.floorM); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), this.site.n); this.floorM.position.copy(this.mid).addScaledVector(this.site.n, 0.05); this.floorM.quaternion.copy(q); this.m4 = new THREE.Matrix4();
  }
  draw(view, dt, t) {
    this.wave = this.ringA > 0 ? { r: Math.min(this.ring, this.r) } : null; super.draw(view, dt, t); const L = this.lineM, on = this.state === 'round' && this.aim > 0 && !this.hidden; L.visible = on; if (on) { const n = this.site.n, f = this.t1.copy(this.fwd).addScaledVector(n, -this.fwd.dot(n)).normalize(), x = this.t2.crossVectors(n, f); this.m4.makeBasis(x, n, f); L.quaternion.setFromRotationMatrix(this.m4); L.position.copy(this.pos).addScaledVector(n, 0.07 - this.pos.dot(n) + this.mid.dot(n)); L.scale.set(0.5 + 1.3 * this.aim, 1, 15 * this.aim); L.material.opacity = 0.3 + 0.4 * this.aim; }
    const F = this.floorM; F.visible = this.flash > 0.01; F.material.opacity = 0.42 * this.flash;
  }
}
void off;
