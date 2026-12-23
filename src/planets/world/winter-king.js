// The Squirrel King in Winter World. You cannot jump on him here: he is all ice. Hit him with a snowball big enough and he sits
// in the snow up to his ears; then jump on him. He brings the snowballs himself: he throws them, and they stay lying about.
// The way up: a ramp round his tower, and what he rolls down it.
import * as THREE from 'three';
import { V, TALL } from './land.js';
import { King } from './king.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180, S = (a) => Math.sin(a * D), C = (a) => Math.cos(a * D);
export const NEED = [0.7, 0.85, 1.0];
export class IceKing extends King {
  constructor(w, Q, o) {
    const H = 22, seg = 25, da = 17, rise = (H - 0.25) / seg, rm = (i) => 8.3 + 4.1 * Math.max(0, (i - 17.5) / 7.5), at = (i, r, y = 0) => Q.p(S(i * da) * r, i * rise + y, C(i * da) * r), run = [at(8, 8.3), at(16, 8.3), at(23.5, 12)];
    super(w, { ...o, site: Q, y: H, r: 9.4, run, hits: 3, scale: 9.5, hello: ['The Squirrel King! Up the ramp, and mind what comes down it', null, 5] }); this.H = H; this.at0 = at; w.focus = () => (this.onRoof && /toss|curl|roll|pant|stuck|hit|home/.test(this.state) ? this.pos : null);
    Q.cyl(0, 0, 6.2, H - 1.2, { look: 'keep' }); this.floor = Q.cyl(0, 0, 10, H, { lo: H - 1.5, look: 'arena', surf: 'snow' }); for (let i = 0; i < seg; i++) { const a = (i + 0.5) * da, r = (rm(i) + rm(i + 1)) / 2, dr = rm(i + 1) - rm(i), l = r * da * D * 0.5 + 0.16; Q.put('ramp', S(a) * r, C(a) * r, { w: 1.95, l: Math.hypot(l, dr / 2), h0: i * rise - 0.02, h1: (i + 1) * rise + 0.02, lo: i * rise - 0.6, turn: a + 90 - Math.atan2(dr, l * 2) / D, look: 'spiral', i }); }
    for (let i = 0; i < 22; i++) { const a = i * 360 / 22; if (Math.abs(((a - seg * da % 360 + 540) % 360) - 180) < 24) continue; Q.put('box', S(a) * 9.75, C(a) * 9.75, { w: 1.2, l: 0.28, h: H + 0.75, lo: H - 0.2, turn: a, look: 'merlon', thin: true, see: true }); }
    this.stones = [0, 1].map(k => { const p = []; for (let i = seg - 0.6; i >= 0.4; i -= 1) p.push(at(i, rm(i) + (k ? 0.95 : -0.95), 0.02)); p.push(at(0.2, rm(0) + (k ? 1.5 : -0.5), -0.1), at(-1.4, 9.4 + k, -0.35)); return w.roller(p, { r: 0.85, v: 8, every: 5.2, phase: k * 2.6, look: 'snow' }); });
    // the bridge, the four corner spires
    Q.box(0, 16.2, 3, 9.4, 0.12, { lo: -0.5, look: 'bridge' }); for (const a of [55, 135, 225, 305]) { const s = Q.at(S(a) * 13.6, C(a) * 13.6, a); void s; Q.cyl(S(a) * 17.2, C(a) * 17.2, 1.5, { 55: 27, 135: 33, 225: 30, 305: 25 }[a], { lo: -5, look: 'spike', a }); }
    for (let i = 0; i < 12; i++) if (i % 4 !== 3) w.leaf(at(2 + i * 1.7, rm(2 + i * 1.7) + (i % 2 ? 1 : -1) * 0.95, 1)); this.mine = [];
  }
  reset(w) { super.reset(w); this.kept = 0; this.mine = []; this.tired = 0; this.said = 0; this.bounces = 0; this.spin = 0; this.buried = 0; }
  begin(w) { super.begin(w); this.state = 'toss'; this.t = -0.9; this.thrown = 0; if (!this.taught) w.tip('He is all ice. Roll one of his snowballs into him, a big one', null, 6); }
  nutsGo(dt, w) { for (const n of this.nuts) if (n.on) { n.t += dt; n.v.addScaledVector(n.up, -18 * dt); n.p.addScaledVector(n.v, dt); if (w.mid.distanceTo(n.p) < 1.05 && w.hurt(n.p, 0.8)) { n.on = false; continue; } if (n.t >= n.T) { n.on = false; w.fx('puff', n.mark, { n: 8, k: 1.1, c: '#f4faff' }); w.sfx('plate', 0, 1); if (w.body.pos.distanceTo(n.mark) < 1.5 && !w.body.m.airborne) w.hurt(n.mark, 0.7); this.mine = this.mine.filter(b => b.on && !b.held); if (this.mine.length >= 4) w.balls.kill(this.mine.shift()); const b = w.balls.toss(n.mark.clone(), V(), 0.55); if (b) { b.air = false; b.cap = 1.35; b.h = b.p.length() - w.land.R; this.mine.push(b); } } } }
  // a knock never throws you off his roof, and neither does the bounce off his own head
  hold(w) { const b = w.body, d = this.t1; if (this.state === 'hit') this.kept = w.t + 0.9; if (this.onRoof && (w.safeT > w.t || this.kept > w.t)) { d.subVectors(b.pos, this.mid); d.addScaledVector(this.site.n, -d.dot(this.site.n)); const out = d.length(); if (out > 8.9) { b.pos.addScaledVector(d, (8.9 - out) / out); b.up.copy(b.pos).normalize(); } } }
  step(dt, w) {
    this.hold(w);
    if (this.state === 'throw') { this.state = 'toss'; this.thrown = 0; this.t = 0; } if (!/toss|curl|roll|pant|stuck/.test(this.state)) { this.buried = 0; if (this.state === 'sit' || this.state === 'wait') for (const b of this.mine) if (b.on && b.p.distanceTo(this.mid) > 14) this.mine = this.mine.filter(q => q !== b); super.step(dt, w); if (this.state === 'throw') { this.state = 'toss'; this.thrown = 0; this.t = 0; } return; }
    const b = w.body, d = this.t1, ph = this.hits - this.left; this.t += dt; this.squash = Math.max(0, this.squash - dt * 2); this.hop = Math.max(0, this.hop - dt); this.nutsGo(dt, w); 
    d.subVectors(b.pos, this.pos); const dist = d.length();
    if (!this.onRoof) { if ((this.lost += dt) > 4) { this.state = 'sit'; this.speed = 0; this.hidden = false; this.dizzy = 0; this.put(this.mid); w.emit('music', { level: 2, boss: false }); return; } } else this.lost = 0;
    if (this.state === 'toss') { this.speed = 0; this.face(d, dt * 7); const n = 2 + ph, every = 0.7; if (this.thrown < n && this.t > 0.4 + this.thrown * every) { this.thrown++; this.toss(w, ph); this.hop = 0.35; } if (this.t > 0.4 + n * every + 2.6 - ph * 0.3) { this.state = 'curl'; this.t = 0; w.sfx('kingLaugh'); } }
    else if (this.state === 'curl') { this.speed = 0; this.face(d, dt * 6); if (this.t > 0.7) { this.state = 'roll'; this.t = 0; this.bounces = 0; this.hidden = true; this.go = this.fwd.clone(); this.speed = 3; } }
    else if (this.state === 'roll') {
      this.speed = Math.min(9.5 + ph * 1.6, this.speed + dt * 14); this.t2.copy(d).addScaledVector(this.up, -d.dot(this.up)).normalize(); this.go.addScaledVector(this.t2, dt * (0.9 + 0.35 * ph)); this.level(this.go); this.fwd.copy(this.go); this.put(this.t2.copy(this.pos).addScaledVector(this.go, this.speed * dt).setLength(this.R).clone()); this.spin += this.speed * dt / 1.5; w.sfx('snowRoll', 1, this.speed); this.t2.subVectors(this.pos, this.mid); this.t2.addScaledVector(this.site.n, -this.t2.dot(this.site.n)); const out = this.t2.length();
      if (out > this.r - 1.4 && this.go.dot(this.t2) > 0) { this.t2.multiplyScalar(1 / out); this.go.addScaledVector(this.t2, -2 * this.go.dot(this.t2)); this.level(this.go); this.speed *= 0.6; this.bounces++; w.shake(0.25); w.sfx('plate', 0, 1); w.fx('puff', this.pos, { n: 8, k: 1.4, c: '#f4faff' }); } if (this.bounces > ph && this.bounces > 0 && this.t > 1.6) { this.state = 'pant'; this.t = 0; this.hidden = false; this.speed = 0; }
    } else if (this.state === 'pant') { this.speed = 0; this.face(d, dt * 2); if (Math.random() < dt * 8) w.fx('puff', this.pos.clone().addScaledVector(this.up, 1.6).addScaledVector(this.fwd, 0.8), { n: 1, k: 0.5, c: '#fff' }); if (this.t > 2.4 - ph * 0.4) { this.state = 'toss'; this.thrown = 0; this.t = 0; } }
    else if (this.state === 'stuck') { this.speed = 0; this.dizzy = 1; this.buried = Math.min(1, this.buried + dt * 5); const m = b.m, q = this.t2.subVectors(b.pos, this.pos), hh = q.dot(this.up), lat = Math.sqrt(Math.max(0, q.lengthSq() - hh * hh)); if ((lat < 2.3 && hh > 0.4 && hh < 3 && m.airborne && m.vy < 0) || (dist < 2 && (m.mode === 'dive' || m.mode === 'slide'))) { this.buried = 0; this.dizzy = 0; w.fx('puff', this.pos, { n: 20, k: 2, c: '#f4faff' }); this.ouch(w); return; } if (this.t > 5.5 - ph * 0.6) { this.buried = 0; this.dizzy = 0; this.state = 'home'; this.from = this.pos.clone(); this.to = this.mid.clone(); this.t = 0; w.sfx('snowBreak'); w.fx('puff', this.pos, { n: 20, k: 2, c: '#f4faff' }); } }
    // a snowball in the face
    if (this.state !== 'stuck') { const need = NEED[Math.min(2, ph)]; for (const q of w.balls.list) { if (!q.on || q.held || q.p.distanceTo(this.pos) > q.r + 1.55) continue; const fast = q.v.length(), roll = this.state === 'roll'; if (q.r >= need - 0.01 && (fast > 2.2 || roll)) { if (b.ride && b.ride.o === q) b.free(this.go ? this.t2.copy(this.up).multiplyScalar(0) : V(), 9); w.balls.kill(q, true); this.state = 'stuck'; this.t = 0; this.hidden = false; this.speed = 0; w.shake(0.45); w.sfx('snowBreak'); w.fx('puff', this.pos, { n: 26, k: 2.4, c: '#f4faff' }); w.fx('burst', this.pos.clone().addScaledVector(this.up, 1.5), { n: 30, c: ['#fff', '#9fecff'], sp: 8 }); if (!this.taught) { this.taught = true; w.tip('He is stuck. Now jump on him!', null, 4); } return; } if (roll || fast > 2.2) { w.balls.kill(q); w.sfx('kingLaugh'); if (w.t - this.said > 6) { this.said = w.t; w.tip('Too small, he hardly noticed. Roll it bigger first', null, 3.5); } } } }
    if (dist < (this.state === 'roll' ? 2.0 : 1.7) && this.state !== 'stuck' && this.state !== 'pant' && w.hurt(this.pos, this.state === 'roll' ? 1.15 : 0.8)) w.sfx('kingLaugh');
  }
  ouch(w) { super.ouch(w); }
  build(view) {
    super.build(view); for (const m of this.nutM) { m.geometry = view.ballG; m.material = view.snowMat({ vertexColors: true }); } const R = this.rollM = new THREE.InstancedMesh(view.ballG, view.snowMat({ vertexColors: true }), 3); R.castShadow = true; R.frustumCulled = false; view.add(R);
    this.shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 3), view.iceMat('#9fdcff', { transparent: true, opacity: 0.86 })); this.shell.castShadow = true; view.add(this.shell); this.heap = new THREE.Mesh(view.ballG, view.snowMat({ vertexColors: true })); this.heap.castShadow = this.heap.receiveShadow = true; view.add(this.heap);
  }
  // his coat: blue-white ice with a cold edge while nothing hurts him, warm brown fur once he sits in the snow
  coat(view, dt) {
    const T = view.troupe; if (!T || !T.mesh) return; const G = T.mesh.geometry, i = (view.runners || []).length + (view.extra || []).indexOf(this); if (i >= T.list.length) return;
    if (!this.dyed) {
      this.dyed = true; this.warm = 0; const m = T.mesh.material, old = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 e = normalize(vViewPosition); float rim = pow(1.0 - clamp(dot(normalize(normal), e), 0.0, 1.0), 2.2), icy = smoothstep(0.03, 0.16, diffuseColor.b - diffuseColor.r); totalEmissiveRadiance += mix(diffuseColor.rgb * 0.38 + vec3(0.30, 0.17, 0.07) * rim, diffuseColor.rgb * vec3(0.30, 0.42, 0.55) + vec3(0.30, 0.72, 1.0) * rim * 0.85, icy); }'); }; m.customProgramCacheKey = () => key.call(m) + '-ice-king'; m.needsUpdate = true;
      const C = (c) => new THREE.Color(c); this.ice = [C('#a9d8f8'), C('#f2fbff'), C('#dff4ff')]; this.fur = [C('#a8602a'), C('#ffe6c4'), C('#e09a50')]; this.mixC = C('#fff');
    }
    const w = /stuck|hit|flee/.test(this.state) || this.hidden && this.left <= 0 ? 1 : 0; if (this.warm === w && this.dyedOnce) return; this.dyedOnce = true; this.warm += Math.sign(w - this.warm) * Math.min(Math.abs(w - this.warm), dt * 5); ['iCoatA', 'iCoatB', 'iCoatC'].forEach((k, j) => { const a = G.attributes[k], c = this.mixC.copy(this.ice[j]).lerp(this.fur[j], this.warm); a.setXYZ(i, c.r, c.g, c.b); if (j < 2) a.setW(i, 0); a.needsUpdate = true; });
  }
  draw(view, dt, t) {
    super.draw(view, dt, t); this.coat(view, dt); const M = this.rollM, m = view.m4; let n = 0; for (const o of this.stones) { if (o.k < 0.03 || o.pos.distanceTo(view.w.body.pos) > 70) continue; this.t1.crossVectors(o.up, o.tan).normalize(); view.q.setFromAxisAngle(this.t1, o.spin); m.compose(o.pos, view.q, this.t2.setScalar(o.r * o.k)); M.setMatrixAt(n++, m); } M.count = n; M.visible = n > 0; M.instanceMatrix.needsUpdate = true;
    const s = this.shell, h = this.heap; s.visible = this.state === 'roll'; if (s.visible) { s.position.copy(this.pos).addScaledVector(this.up, 1.5); this.t1.crossVectors(this.up, this.go).normalize(); s.quaternion.setFromAxisAngle(this.t1, this.spin); } h.visible = this.buried > 0.02; if (h.visible) { h.position.copy(this.pos).addScaledVector(this.up, 0.35); h.scale.set(1.9, 1.25, 1.9).multiplyScalar(this.buried); h.quaternion.setFromUnitVectors(this.t1.set(0, 1, 0), this.up); }
  }
}
void TALL; void clamp;
