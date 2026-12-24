// What happens in Winter World: each class is one idea, its rules first, then what is needed to draw it (build, draw).
// Looks of things that stand still are in winter-look.js.
import * as THREE from 'three';
import { V, dir, Line } from './land.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180, S = (a) => Math.sin(a * D), Co = (a) => Math.cos(a * D), ss = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); }, YUP = V(0, 1, 0), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), t0 = V(), t1 = V(), t2 = V(), t3 = V();
// (as in draw.js, which only a browser can load)
function frame(s, R, out) { const y = R + (s.y0 || 0), z = s.e2; out.makeBasis(s.e1, s.n, F0.set(-z.x, -z.y, -z.z)); return out.setPosition(s.n.x * y + s.e1.x * s.ox + z.x * s.oz, s.n.y * y + s.e1.y * s.ox + z.y * s.oz, s.n.z * y + s.e1.z * s.ox + z.z * s.oz); }
const F0 = V();
// many solids that look the same, in one mesh; f(s, matrix) may move one, or return false to leave it out
export class Crowd {
  constructor(view, list, look, f) { const g = view.pieces(Object.assign(Object.create(list[0]), { look })); this.list = list; this.f = f; this.R = view.R; this.m = new THREE.InstancedMesh(view.merge(g), view.mat, list.length); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.name = 'winter-' + look; view.add(this.m); }
  draw(eye, far = 80) { let n = 0; for (const s of this.list) { if (s.off && !this.f) continue; frame(s, this.R, m4); t0.setFromMatrixPosition(m4); if (t0.distanceToSquared(eye) > far * far) continue; if (this.f && this.f(s, m4) === false) continue; this.m.setMatrixAt(n++, m4); } this.m.count = n; this.m.visible = n > 0; this.m.instanceMatrix.needsUpdate = true; }
}

// ---------------------------------------------------------------- a hat, a carrot and no man
export class Snowman {
  constructor(w, site, o) { Object.assign(this, o); this.w = w; this.site = site; this.need = [1.0, 0.7, 0.42]; this.size = [1.1, 0.78, 0.55]; this.s = site.cyl(0, 0, 0.95, 1, { own: true, off: true }); w.thing(this); }
  reset(w) { this.k = w.have(this.goal) ? 3 : 0; this.rs = this.k ? this.size.slice() : []; this.fly = null; this.said = 0; this.look = V(0, 0, -1); this.body(); }
  y(i) { let y = 0; for (let j = 0; j <= i; j++) y += j ? this.rs[j - 1] * 0.76 + this.rs[j] * 0.74 : this.rs[0] * 0.9; return y; }
  body() { this.s.off = this.k === 0; if (this.k) { this.s.h = this.s.y0 + this.y(this.k - 1) + this.rs[this.k - 1] * 0.8; this.s.r = Math.max(0.7, this.rs[0] * 0.85); } }
  step(dt, w) {
    if (this.fly) { const f = this.fly; f.t += dt / 0.7; const u = ss(f.t), b = f.b; b.p.copy(f.from).lerp(this.site.p(0, this.y(this.k) - b.r, 0), u).addScaledVector(b.up, 2.6 * 4 * u * (1 - u) * 0.5); b.up.copy(b.p).normalize(); if (f.t >= 1) { w.balls.kill(b, true); this.fly = null; this.k++; this.body(); w.fx('puff', this.site.p(0, this.y(this.k - 1), 0), { n: 14, k: 1.3, c: '#f4faff' }); w.sfx('plate', this.k, 3); w.shake(0.15); if (this.k === 3) { this.s.off = false; w.show(this.goal); w.fx('burst', this.site.p(0, 4, 0), { n: 40, c: ['#ffb45a', '#fff', '#9fecff'], sp: 7 }); } else w.tip(this.k === 1 ? 'Now a middle-sized one' : 'And a small one: his head', null, 4); } return; }
    if (this.k >= 3) return; const b = w.balls.near(this.site.p(0, 0, 0), 3.2); if (!b || b.p.distanceTo(this.site.p(0, 0, 0)) > (this.k ? this.s.r + b.r + 0.35 : 1.2 + b.r * 0.8)) return; if (b.r >= this.need[this.k] - 0.01) { b.held = true; this.rs[this.k] = Math.min(b.r, [1.35, 0.95, 0.66][this.k]); b.r = this.rs[this.k]; this.fly = { b, t: 0, from: b.p.clone() }; w.sfx('whoosh', true); } else if (w.t - this.said > 5) { this.said = w.t; w.tip(this.k ? 'Bigger than that' : 'Too small to start with. Roll it through more snow', null, 4); w.sfx('denied'); }
  }
  build(view) {
    const w = view.w, sm = view.snowMat({ vertexColors: true }), g = view.ballG, hat = view.group([['cyl', 0.42, 0.42, 0.06, '#22242c', 0, 0.02, 0], ['cyl', 0.27, 0.29, 0.44, '#22242c', 0, 0.26, 0], ['cyl', 0.295, 0.3, 0.1, '#e8590c', 0, 0.1, 0]]); this.G = new THREE.Group(); this.balls = [0, 1, 2].map(() => { const m = new THREE.Mesh(g, sm); m.castShadow = m.receiveShadow = true; this.G.add(m); return m; });
    const face = this.face = new THREE.Group(), f = view.group([['ball', 0.075, '#1b1c22', -0.2, 0.14, 0.9], ['ball', 0.075, '#1b1c22', 0.2, 0.14, 0.9], ['cone', 0.09, 0.62, '#e8730c', 0, -0.02, 1.2], ...[-0.28, -0.15, 0, 0.15, 0.28].map((x) => ['ball', 0.042, '#1b1c22', x, -0.34 + x * x * 1.6, 0.9 - x * x * 0.4])]); f.castShadow = true; hat.position.y = 0.86; hat.rotation.x = -0.12; face.add(f, hat); this.G.add(face);
    this.arms = view.group([['stick', 0.6, 0.1, 0, 1.75, 0.75, 0.1], ['stick', -0.6, 0.1, 0, -1.7, 0.9, 0.15], ['stick', 1.45, 0.58, 0.07, 1.8, 0.95, 0.3], ['stick', -1.4, 0.68, 0.1, -1.75, 1.15, -0.1]]); this.scarf = view.group([['ring', 0.62, 0.13, '#e8590c'], ['box', 0.24, 0.75, 0.09, '#e8590c', 0.32, -0.36, 0.56], ['box', 0.25, 0.09, 0.1, '#f4ead6', 0.32, -0.62, 0.57]]); this.G.add(this.arms, this.scarf); const s = this.site; m4.makeBasis(s.e1, s.n, s.e2.clone().negate()); this.G.quaternion.setFromRotationMatrix(m4); this.G.position.copy(s.p(0, 0, 0)); view.add(this.G); void w;
  }
  draw(view, dt, t) {
    const b = view.w.body, far = b.pos.distanceTo(this.G.position); this.G.visible = far < 85; if (!this.G.visible) return; this.balls.forEach((m, i) => { m.visible = i < this.k; if (m.visible) { m.position.y = this.y(i); m.scale.setScalar(this.rs[i]); m.rotation.y = i * 2; } });
    const F = this.face, full = this.k === 3; this.arms.visible = this.k >= 2; this.scarf.visible = full; if (this.k >= 2) this.arms.position.y = this.y(1), this.arms.scale.setScalar(this.rs[1] * 1.1); if (full) { this.scarf.position.y = this.y(2) - this.rs[2] * 0.72; F.scale.setScalar(this.rs[2]); F.position.set(0, this.y(2), 0); t0.copy(b.pos).addScaledVector(b.up, 1).sub(t1.copy(this.G.position)).applyQuaternion(q0.copy(this.G.quaternion).invert()); const a = clamp(Math.atan2(t0.x, t0.z), -9, 9), e = this.yaw === undefined ? a : this.yaw; let d = a - e; d -= Math.round(d / 6.283) * 6.283; this.yaw = e + d * Math.min(1, dt * 3); F.rotation.set(0.05 * Math.sin(t * 2.1), this.yaw, 0.06 * Math.sin(t * 1.3)); this.arms.rotation.z = 0.06 * Math.sin(t * 3); } else { F.scale.setScalar(0.62); F.position.set(-1.7, 0.62, 0.4); F.rotation.set(-0.5, 2.6, 0.25); }
  }
}

// ---------------------------------------------------------------- ten pins
export class Pins {
  constructor(w, site, o) { Object.assign(this, o); this.w = w; this.site = site; this.pins = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const x = (i - r / 2) * 1.35, z = -2.2 + r * 1.17, s = site.cyl(x, z, 0.36, 2.1, { own: true, off: false, thin: true, ball: (b, into, n) => { this.hit(p, t0.copy(n).negate()); return true; } }), p = { s, x, z, f: 0, d: V(), t: 0, down: false, at: site.p(x, 0, z) }; s.pin = p; this.pins.push(p); } w.thing(this); }
  reset() { this.first = 0; for (const p of this.pins) { p.down = false; p.f = 0; p.t = 0; p.s.off = false; } this.done = false; }
  hit(p, d) { if (p.down) return; p.down = true; p.t = 0; p.d.copy(d); p.s.off = true; const w = this.w; if (!this.first) this.first = w.t; w.sfx('plate', this.pins.filter(q => q.down).length % 4, 4); w.fx('burst', p.at.clone().addScaledVector(this.site.n, 1.2), { n: 8, c: ['#dff4ff', '#9fdcff'], sp: 4 }); }
  step(dt, w) {
    const P = this.pins; for (const p of P) { if (!p.down) { if (p.f > 0) p.f = Math.max(0, p.f - dt * 2); continue; } p.t += dt; p.f = Math.min(1, p.t * p.t * 6); if (p.f > 0.3 && p.t < 0.5) for (const q of P) if (!q.down) { t0.subVectors(q.at, p.at); const l = t0.length(); if (l < 1.75 && t0.dot(p.d) / l > 0.42) { this.hit(q, t0.clone().multiplyScalar(1 / l)); break; } } }
    if (!this.first) return; const n = P.filter(p => p.down).length; if (n === 10 && !this.done) { this.done = true; w.show(this.goal); w.sfx('trailWin'); w.shake(0.3); } if (w.t - this.first > (this.done ? 14 : 5.5)) { if (!this.done) w.tip(`${n} of 10. ${n > 6 ? 'So close' : 'Bigger ball, or ride it down yourself'}`, null, 4); this.first = 0; this.done = false; for (const p of P) { p.down = false; p.s.off = false; } w.sfx('crumble'); }
  }
  build(view) { this.C = new Crowd(view, this.pins.map(p => p.s), 'pin', (s, m) => { const p = s.pin; if (p.f > 0) { t1.crossVectors(s.n, p.d).normalize(); q0.setFromAxisAngle(t1, p.f * 1.5); t2.setFromMatrixPosition(m).addScaledVector(s.n, 0.25 * p.f); m.setPosition(0, 0, 0); m.premultiply(M2.makeRotationFromQuaternion(q0)); m.setPosition(t2.addScaledVector(p.d, p.down ? Math.min(1.2, p.t * 1.5) : 0)); } }); }
  draw(view) { this.C.draw(view.w.body.pos); }
}
const M2 = new THREE.Matrix4();

// ---------------------------------------------------------------- the chair lift
export class Lift {
  constructor(w, { from, over }) {
    this.w = w; const L = w.land, R = L.R, A = from.n.clone(), C = over.n.clone(), ax = V().crossVectors(A, C).normalize(), len = A.angleTo(C) * R, P = (m, off, h, abs) => { const d = A.clone().applyAxisAngle(ax, m / R).addScaledVector(ax, off / R).normalize(); return d.multiplyScalar(R + (abs ? h : L.gd(d) + h)); }; this.len0 = len; const top = over.y0;
    const pts = [P(-1.5, 0, 0.45), P(3.2, 0, 0.45), P(8, 0, 2.8), P(14, 0, 4.4), P(20, 0, 5.4), P(26, 0, 7), P(len - 4.5, 0, top + 10.4, 1), P(len, 0, top + 10.9, 1), P(len + 5, 0.4, top + 8.2, 1), P(len + 9, 3.2, top + 4.4, 1), P(len + 7.4, 7.0, top + 1.2, 1), P(len + 1, 7.2, top + 0.9, 1), P(len - 6, 7, top + 1.6, 1), P(24, 6.8, 5), P(16, 6.4, 4.4), P(8, 5.6, 3.2), P(1.5, 4.6, 1.6), P(-2.6, 2.4, 0.6)];
    const c = this.curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); c.arcLengthDivisions = 600; this.len = c.getLength(); this.p = c.getSpacedPoints(400); this.v = 4.3; this.n = 10; this.chairs = []; const self = this, p = V(), q = V(); const at = (u, o) => { const x = ((u % 1) + 1) % 1 * 400, i = Math.min(399, x | 0); return o.copy(self.p[i]).lerp(self.p[i + 1], x - i); }; this.at = at; this.from = from;
    for (let i = 0; i < this.n; i++) this.chairs.push(L.add({ k: 'box', n: A.clone(), w: 1.25, l: 0.7, h: 0, lo: -0.16, y0: 0, nosafe: true, i, lift: true, move(s, T) { const u = (T.t * self.v / self.len + i / self.n) % 1; at(u, p); at(u + 0.004, q); s.u = u; s.n.copy(p).normalize(); s.h = p.length() - R; s.lo = s.h - 0.16; s.y0 = s.h; s.e2.subVectors(q, p).addScaledVector(s.n, -s.e2.dot(s.n)); s.e2.addScaledVector(s.n, -s.e2.dot(s.n)).normalize(); s.e1.crossVectors(s.e2, s.n).normalize(); } }));
    this.posts = [[6, 1], [15.5, 1], [24.5, 1]].map(([m]) => { const d = A.clone().applyAxisAngle(ax, m / R).addScaledVector(ax, 3.3 / R).normalize(), s = w.siteOn(d, P(m + 3, 3.3, 0).sub(P(m, 3.3, 0))); s.top = 9.4; s.cyl(0, 0, 0.32, s.top, { look: 'pylon', thin: true }); return s; }); for (let i = 0; i < 9; i++) { const q = at(0.085 + i * 0.036, V()); w.leaf(q.addScaledVector(t0.copy(q).normalize(), i % 2 ? 1.0 : 1.7)); } w.thing(this); this.station = from;
  }
  reset() { this.told = 0; this.t9 = this.t9 || V(); }
  near(d) { let m = 1e9; for (let i = 0; i < 400; i += 6) { const p = this.p[i], l = p.length(); m = Math.min(m, Math.hypot(p.x / l - d.x, p.y / l - d.y, p.z / l - d.z) * this.w.land.R); } return m; }
  step(dt, w) { const b = w.body;
    // stand at the start, and the next chair picks you up, as chairs do
    if (!b.on?.lift && !b.ride && !b.m.airborne) for (const c of this.chairs) if (c.u > 0.004 && c.u < 0.05) { const top = this.t9.copy(c.n).multiplyScalar(w.land.R + c.h); if (top.distanceTo(b.pos) < 1.9) { b.pos.copy(top); b.h = c.h; b.up.copy(c.n); b.speed = 0; b.push.set(0, 0, 0); b.on = c; w.sfx('bounce', 0.4); break; } }
    if (b.on && b.on.lift) { this.told += dt; if (this.told > 6 && this.told - dt <= 6) w.tip('Please remain seated until the mountain top. (Everybody does)', null, 5); } else this.told = 0; }
  build(view) {
    this.C = new Crowd(view, this.chairs, 'chair'); const up = this.p.map(p => p.clone().addScaledVector(t0.copy(p).normalize(), 3.2)), c = new THREE.CatmullRomCurve3(up.filter((_, i) => i % 5 === 0).slice(0, -1), true), m = new THREE.Mesh(new THREE.TubeGeometry(c, 260, 0.035, 5, true), new THREE.MeshStandardMaterial({ color: '#2b3140', roughness: 0.6 })); m.castShadow = true; m.name = 'winter-cable'; view.add(m);
  }
  draw(view) { this.C.draw(view.w.body.pos, 95); }
}

// ---------------------------------------------------------------- the avalanche
export class Avalanche {
  constructor(w, line, o) {
    Object.assign(this, o); this.w = w; this.line = line; const A = w.S.along, L = line.len; this.start = A(line, 0.045); this.bits = Array.from({ length: 64 }, (_, i) => ({ x: ((i * 37) % 64) / 64 * 2 - 1, z: -((i * 23) % 64) / 64 * 11, r: 0.8 + ((i * 17) % 10) / 10 * 1.3, s: i * 1.7 })); w.thing(this);
    for (const [u, x, l] of [[0.3, -1.2, 6.5], [0.42, 1.6, 6.5], [0.55, 0, 9.5], [0.69, -1.4, 6.5], [0.79, 1.4, 6.5]]) { const s = A(line, u); s.log(x, 0, 0.42, l, 0.38, { turn: 90, look: 'log' }); } w.sign(A(line, 0.045, 3).p(0, 0, 0), 'Loose snow. <b>Please whisper</b>', 'Loose snow. <b>Please whisper</b>'); for (let i = 0; i < 9; i++) { const u = 0.15 + i * 0.088, d = line.at(u); w.leaf(A(line, u).at(1.5 * Math.sin(i * 1.7), 0).p(0, [2, 4, 6].includes(i) ? 1.9 : 1, 0)); void d; } this.gate = A(line, 0.955); for (const x of [-4.1, 4.1]) this.gate.box(x, 0, 1.1, 2.4, 4.6, { look: 'gate' }); this.gate.box(0, 0, 9.4, 3, 5.3, { lo: 4.4, look: 'gatetop' }); this.L = L;
  }
  reset() { this.on = false; this.k = 0; this.f = 0; this.v = 0; this.out = 0; this.w.cam = null; }
  step(dt, w) {
    const b = w.body, L = this.L; if (this.on === false && b.pos.distanceToSquared(this.start.n.clone().multiplyScalar(w.land.R + 14)) > 90 * 90) return; const [a, u] = this.line.near(b.up), s = u * L;
    if (!this.on) { this.k = Math.max(0, this.k - dt * 0.8); if (!this.k) w.cam = null; if (a < 5 && u > 0.12 && u < 0.24 && !b.ride && b.h - w.land.gd(b.up) < 5 && this.k === 0) { this.on = true; this.f = s - 14; this.v = 5.5; this.out = 0; w.shake(0.6); w.sfx('snowBreak'); w.tip('<b>RUN</b>', '<b>RUN</b>', 2.5); w.emit('music', { level: 3 }); } return; }
    this.k = Math.min(1, this.k + dt * 2); w.cam = this.cam || (this.cam = { pitch: 0.3, dist: 2.4 }); this.v = Math.min(8.3, this.v + dt * 0.8); this.f = Math.max(this.f + this.v * dt, s - 15); if (Math.random() < dt * 8) w.shake(0.16); w.sfx('snowRoll', 1, 10); if (Math.random() < dt * 5) w.sfx('crumble'); this.out = a > 9 ? this.out + dt : 0;
    if (u > 0.965 && a < 7) { this.on = false; w.shake(0.5); w.sfx('snowBreak'); w.show(this.goal); w.emit('music', { level: 1 }); return; } if (this.out > 1.2) { this.on = false; w.emit('music', { level: 1 }); return; }
    if (this.f > s - 0.6 && a < 8 && b.h < w.land.gd(b.up) + 4) { this.on = false; w.fx('puff', b.pos, { n: 26, k: 2.4, c: '#f4faff' }); w.shake(0.5); w.sfx('snowBreak'); b.back(this.start.p(0, 0.2, 0), this.start.e2, 1.4); w.emit('back'); w.emit('music', { level: 1 }); w.tip('Snowed under. Once more: a leap is faster than a run', null, 4); }
  }
  build(view) { this.M = new THREE.InstancedMesh(view.ballG, view.snowMat({ vertexColors: true }), this.bits.length); this.M.castShadow = true; this.M.receiveShadow = true; this.M.frustumCulled = false; this.M.count = 0; view.add(this.M); }
  draw(view, dt, t) {
    const M = this.M; if (this.k <= 0) { M.count = 0; M.visible = false; return; } M.visible = true; const L = this.w.land, l = this.line; let n = 0; for (const q of this.bits) { const u = (this.f + q.z + 0.8 * Math.sin(t * 3 + q.s)) / this.L; if (u < 0.0) continue; const d = l.at(u); t1.copy(l.at(Math.min(1, u + 0.01))).sub(d).normalize(); t2.crossVectors(t1, d).normalize(); const x = q.x * 5.2; d.addScaledVector(t2, x / L.R).normalize(); const r = q.r * this.k, h = L.gd(d) + r * 0.35 + Math.abs(Math.sin(t * 5 + q.s * 2)) * (q.z > -3 ? 1.1 : 0.7); t0.copy(d).multiplyScalar(L.R + h); q0.setFromAxisAngle(t2, -(t * 9 + q.s)); m4.compose(t0, q0, t3.setScalar(r)); M.setMatrixAt(n++, m4); if (Math.random() < dt * 1.6) view.dust.put(t0.addScaledVector(d, r), { v: t3.copy(d).multiplyScalar(2.5).addScaledVector(t1, 4), sp: 4, life: 1.1, s: 1.6, c: '#eef5ff', a: 0.55, grow: 1.4, drag: 1.5 }); } M.count = n; M.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- three steam holes: a cork in two makes the third strong
export class Vents {
  constructor(w, sites, o) { Object.assign(this, o); this.w = w; this.v = sites.map(s => ({ s, wind: w.wind(s, 1.7, 0, 21.5, 7.5, { warm: true }), ball: null, h: 5, cool: 0 })); w.thing(this); }
  reset(w) { for (const v of this.v) { v.ball = null; v.h = 5; v.cool = 0; v.wind.on = true; v.wind.h1 = v.s.y0 + 5; } void w; }
  step(dt, w) {
    const B = w.balls, n = this.v.filter(v => v.ball).length; for (const v of this.v) {
      v.cool -= dt; const p = v.s.p(0, 0, 0); if (v.ball) { const b = v.ball; b.p.copy(v.s.p(0, -b.r * 0.75, 0)); b.p.addScaledVector(v.s.e1, 0.03 * Math.sin(w.t * 30) * (b.r < 0.68 ? 2 : 1)); b.up.copy(v.s.n); b.r -= dt * (n === 3 ? 0.4 : 0.0085); if (b.r < 0.6 || !b.on) { v.ball = null; v.cool = 1.5; v.wind.on = true; b.held = false; b.h = b.p.length() - w.land.R + 1; b.p.addScaledVector(b.up, 1); b.vy = 15; b.air = true; b.v.copy(v.s.e1).multiplyScalar(3); w.sfx('pop'); w.fx('burst', p, { n: 20, c: ['#fff', '#dff4ff'], sp: 7 }); } }
      else if (v.cool <= 0) { const b = B.near(p, 1.7); if (b && !b.air && b.p.distanceTo(p) < 0.9 + b.r * 0.4) { if (b.r >= 0.74) { b.held = true; v.ball = b; v.wind.on = false; b.r = Math.min(1.3, b.r); w.sfx('plate', n + 1, 3); w.shake(0.2); w.fx('puff', p, { n: 14, k: 1.5, c: '#fff' }); w.tip(n ? 'All the steam is in the last one now' : 'One corked. The others blow harder', null, 4); } else { b.vy = 12; b.air = true; b.v.multiplyScalar(0.4).addScaledVector(v.s.e2, -2.5); v.cool = 0.8; w.sfx('pop'); w.fx('puff', p, { n: 10, k: 1.2, c: '#fff' }); w.tip('Too small for a cork', null, 2.5); } } }
      const want = [5, 10.5, 21.5, 5][n]; v.h += (want - v.h) * Math.min(1, dt * 2.2); v.wind.h1 = v.s.y0 + v.h; v.wind.up = 6.5 + n * 1.6;
    }
  }
  build() { for (const v of this.v) v.H = 21.5; for (const v of this.v) if (v.wind.mesh) v.H = v.wind.mesh.material.uniforms.h.value; }
  draw(view, dt) { for (const v of this.v) { if (v.wind.mesh) v.wind.mesh.scale.y = v.h / v.H; if (v.wind.on && view.w.body.pos.distanceTo(v.s.p(0, 0, 0)) < 60 && Math.random() < dt * 20) view.dust.put(v.s.p((Math.random() - 0.5) * 1.6, 0.3 + Math.random() * v.h * 0.8, (Math.random() - 0.5) * 1.6), { v: t0.copy(v.s.n).multiplyScalar(5), sp: 1.6, life: 1.6, s: 1.1, c: '#ffffff', a: 0.28, grow: 2, drag: 0.6 }); } }
}

// ---------------------------------------------------------------- the big scale: a heavy ball in the pan, and the beam becomes a bridge
export class Balance {
  constructor(w, site, o) {
    Object.assign(this, o); this.w = w; const s = this.site = site, me = this, Y = 3.6, A = 3.5, Bq = 10.5; this.g = -0.23; this.to = -0.23; this.beam = site.ramp(3.5, 0, 1.7, 14, 0, 0, { turn: 90, lo: 0, nosafe: true, range: 0.1, move(q) { const g = me.g; q.h0 = q.y0 + Y - A * g; q.h1 = q.y0 + Y + Bq * g; q.lo = Math.min(q.h0, q.h1) - 0.5; q.lo = q.y0 + Y - 9; q.thinlo = true; } }); this.beam.see = true; this.beam.soft = true;
    this.pan = site.cyl(-3.5, 0, 1.55, 2.4, { lo: 2.2, nosafe: true, look: 'pan', range: 0.1, move(q) { q.h = q.y0 + Y - A * me.g - 2; q.lo = q.h - 0.2; } }); s.box(-6.55, 0, 2.6, 5.4, 2.4, { look: 'dock' }); s.at(-11.2, 0, 90).ramp(0, 0, 5.4, 7, 0, 2.95, { look: 'dockramp' }); s.cyl(0, 1.7, 0.45, 5.4, { look: 'post' }); s.cyl(0, -1.7, 0.45, 5.4, { look: 'post' }); const far = s.at(13, 0); far.cyl(0, 0, 1.7, 9.8, { look: 'sinter' }); this.goalP = far.p(0, 11.3, 0); w.leaves(s.p(1, 5, 0), s.p(9.6, 8.6, 0), 6); this.Y = Y; w.thing(this);
  }
  reset() { this.g = this.to = -0.23; this.ball = null; this.t = 0; this.light = 0; }
  step(dt, w) {
    const c = this.site.p(-3.5, this.pan.h - this.pan.y0, 0); if (this.ball) { const b = this.ball; this.t += dt; b.p.copy(c).addScaledVector(b.up, -0.05); b.h = b.p.length() - w.land.R; b.r = Math.max(0.6, b.r - dt * 0.006); if (this.t > 75 || !b.on) { this.ball = null; b.held = false; w.balls.kill(b); this.to = -0.23; w.tip('It melted. The scale tips back', null, 3); } } else { const b = w.balls.near(c, 1.9); if (b && !b.air && b.p.distanceTo(c) < 1.6) { if (b.r >= this.need) { if (w.body.ride && w.body.ride.o === b) { w.body.pos.copy(w.balls.top(b, V())); } b.held = true; this.ball = b; this.t = 0; this.to = 0.4; w.sfx('plate', 3, 3); w.shake(0.3); w.sfx('gear', 1); w.tip('Up the beam!', null, 3); } else if (this.light <= 0) { this.light = 4; b.v.addScaledVector(this.site.e2, -4); w.sfx('denied'); w.tip('Too light. The scale wants more snow', null, 4); } } this.light -= dt; }
    const d = this.to - this.g; this.g += clamp(d, -0.32 * dt, 0.32 * dt); if (Math.abs(d) > 0.01) w.sfx('gear', 0.8);
  }
  build(view) { const s = this.beam, m = this.m = new THREE.Mesh(view.merge(view.pieces(Object.assign(Object.create(s), { look: 'beam' }))), view.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'winter-beam'; this.M0 = frame(s, view.R, new THREE.Matrix4()); view.add(m); }
  draw() { const m = this.m; m.matrix.copy(this.M0).multiply(m4.makeTranslation(0, this.Y, 3.5)).multiply(M2.makeRotationX(Math.atan(this.g))).multiply(m4.makeTranslation(0, 0, -3.5)); m.matrixWorldNeedsUpdate = true; }
}

// ---------------------------------------------------------------- one crystal lights the next
export class Crystals {
  constructor(w, site, o) {
    Object.assign(this, o); this.w = w; this.site = site; const at = (a, r, y, h) => { const q = site.at(S(a) * r, Co(a) * r); if (h) q.cyl(0, 0, h, y, { look: 'column' }); return { p: q.p(0, y + 0.05, 0), n: q.n, k: 0 }; }; this.c = [at(0, 5.5, 0), at(-72, 8.4, 2.2, 1.7), at(-112, 9, 3.8, 1.5), at(-152, 8.8, 5.3, 1.4), at(160, 9, 3.6, 1.5), at(112, 8.6, 4.8, 1.4), at(0, 0, 5.8, 1.7)]; this.time = [9e9, 6.5, 5.5, 5.5, 6, 6, 6.5]; w.thing(this); site.at(6.3, 6.6).cyl(0, 0, 1.4, 0.4, { launch: { to: site.p(3, 11, 17), high: 7 } });
    for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * 360; site.put('box', S(a) * 9.6, Co(a) * 9.6, { w: 2.35, l: 4.6, h: 9.7, lo: 9.0, turn: a, look: 'iceroof', i }); } site.cyl(0, 5.5, 0.01, 0.01, { thin: true, off: true });
  }
  reset() { this.k = 0; this.t = 0; for (const c of this.c) c.k = 0; }
  step(dt, w) {
    const b = w.body, me = w.mid; if (this.k >= this.c.length) return; if (this.site.n.dot(b.up) < 0.96) { if (this.k) this.reset(); return; } if (this.k > 0) { const was = Math.ceil(this.t); this.t -= dt; if (Math.ceil(this.t) !== was && this.t < 4) w.sfx('tick', true); if (this.t <= 0) { this.reset(); w.sfx('trailLose'); w.tip('Dark again. Back to the first one', null, 3); return; } }
    const c = this.c[this.k]; if (t0.copy(c.p).addScaledVector(c.n, 0.9).distanceToSquared(me) < 2.4) { c.k = 1; this.k++; w.sfx('bell', 69 + [0, 2, 4, 7, 9, 12, 16][this.k - 1]); w.fx('burst', c.p.clone().addScaledVector(c.n, 1), { n: 22, c: ['#9fecff', '#c9a8ff', '#fff'], sp: 5 }); if (this.k === this.c.length) { w.show(this.goal); return; } this.t = this.time[this.k]; if (this.k === 1) w.tip('It answers from over there', null, 3); }
  }
  build(view) { const g = view.crystalGeo(), m = view.glowMat(); this.M = new THREE.InstancedMesh(g, m, this.c.length); this.M.frustumCulled = false; this.M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c.length * 3).fill(1), 3); view.add(this.M); this.col = new THREE.Color(); this.c.forEach((c, i) => { q0.setFromUnitVectors(YUP, c.n); m4.compose(c.p, q0, t0.setScalar(1)); this.M.setMatrixAt(i, m4); }); const h = new THREE.Mesh(new THREE.ConeGeometry(3.2, 11, 24, 1, true).translate(0, 5.5, 0), view.beamMat('#8fd8ff', 0.16)); h.position.copy(this.site.p(0, 0, 0)); h.quaternion.setFromUnitVectors(YUP, this.site.n); h.renderOrder = 6; view.add(h); this.beam = h; }
  draw(view, dt, t) { const far = view.w.body.pos.distanceTo(this.site.p(0, 0, 0)); this.M.visible = this.beam.visible = far < 60; if (far > 60) return; this.c.forEach((c, i) => { const on = i < this.k, next = i === this.k; if (on) this.col.setRGB(0.35, 0.9, 1.25); else if (next) { const u = i ? this.t / this.time[i] : 1, p = 0.55 + 0.45 * Math.sin(t * (4 + 9 * (1 - u))); this.col.setRGB(1.5 * p + 0.3, 0.7 * p + 0.25, 1.9 * p + 0.4); if (Math.random() < dt * 14) view.glow.put(t0.copy(c.p).addScaledVector(c.n, 0.8), { v: t1.copy(c.n).multiplyScalar(1.6), sp: 2, life: 1, s: 0.26, c: '#d9b0ff' }); } else this.col.setRGB(0.10, 0.2, 0.34); this.M.setColorAt(i, this.col); }); this.M.instanceColor.needsUpdate = true; }
}

// ---------------------------------------------------------------- a wall of ice across the way: a big enough ball goes through
export function wall(w, site, o) {
  const s = site.box(0, 0, o.w, o.l, o.h, { lo: -1.5, look: 'icewall', own: true, off: false, need: o.need, i: o.i, slick: true, ball(b, into) { if (b.r >= o.need - 0.01 && into > 0.9) { s.off = true; b.r = Math.max(0.5, b.r - 0.06); w.sfx('snowBreak'); w.shake(0.4); for (let i = 0; i < 6; i++) w.fx('burst', site.p((i - 2.5) * 1.5, 1 + (i % 3) * 1.6, 0), { n: 12, c: ['#dff4ff', '#8fd0f2', '#ffffff'], sp: 8 }); w.fx('puff', site.p(0, 1, 0), { n: 20, k: 2.2, c: '#eaf6ff' }); return true; } if ((s.said || -9) < w.t - 5) { s.said = w.t; w.tip('Knock knock. A bigger ball might get an answer', null, 3.5); } return false; } }); w.thing({ reset() { s.off = false; } }); return s;
}

// ---------------------------------------------------------------- fat snow geese: asleep they are snowballs
export class FatGeese {
  constructor(w) { this.w = w; w.thing(this); }
  build(view, w) { const L = this.list = w.geese.filter(g => g.look === 'fat'); const mk = (parts, n) => { const m = new THREE.InstancedMesh(view.merge(parts), view.mat, n); m.castShadow = true; m.frustumCulled = false; view.add(m); return m; }, E = view.part, N = L.length; this.b = new THREE.InstancedMesh(view.ballG, view.snowMat({ vertexColors: true }), N + (w.S.mounds || []).length); this.b.castShadow = this.b.receiveShadow = true; this.b.frustumCulled = false; view.add(this.b); this.h = mk([E('ball', 0.2, '#eef3fb', 0, 0.98, 0.18), E('cyl', 0.1, 0.17, 0.8, '#eef3fb', 0, 0.5, 0.08), E('cone', 0.075, 0.3, '#e8730c', 0, 0.96, 0.44), E('ball', 0.035, '#14151a', -0.12, 1.05, 0.32), E('ball', 0.035, '#14151a', 0.12, 1.05, 0.32)], N); this.f = mk([E('ball', 0.3, '#e4ecf8', 0, 0, -0.1, [0.3, 0.7, 1.5])], N * 2); this.l = mk([E('cyl', 0.035, 0.035, 0.3, '#e8730c', 0, -0.12, 0), E('box', 0.2, 0.04, 0.28, '#e8730c', 0, -0.26, 0.07)], N * 2); }
  draw(view, dt, t) {
    let n = 0, h = 0, f = 0; const eye = view.w.body.pos, base = new THREE.Matrix4(), put = (M, i, x, y, z, rx, rz, s) => { m4.compose(t0.set(x, y, z), q0.setFromEuler(E0.set(rx, 0, rz)), t1.setScalar(s)); M.setMatrixAt(i, m4.premultiply(base)); };
    for (const s of view.w.S.mounds || []) { if (s.n.dot(view.w.body.up) < 0.5) continue; base.makeBasis(s.e1, s.n, t2.copy(s.e2).negate()).setPosition(s.p(0, 0, 0)); put(this.b, n++, 0, 0.5, 0, 0, 0, 0.72); }
    for (const g of this.list) { const s = g.w; if (s.pos.distanceTo(eye) > 70 || (g.out && g.t > 0.9)) continue; g.pop = (g.pop || 0) + ((g.state === 'walk' && !g.out ? 0 : 1) - (g.pop || 0)) * Math.min(1, dt * 14); base.makeBasis(t2.crossVectors(s.up, s.fwd).normalize(), s.up, s.fwd).setPosition(t3.copy(s.pos).addScaledVector(s.up, g.out ? 1 + g.t * 8 - g.t * g.t * 4 : 0)); if (g.out) base.multiply(M2.makeRotationX(-g.t * 9)); const run = g.state === 'run' || g.out, q = Math.sin(t * (run ? 22 : 7) + g.home.x) * (s.speed > 0.2 ? 1 : 0), p = g.pop, y = 0.52 + 0.22 * p + Math.abs(q) * 0.06; put(this.b, n++, 0, y, 0, 0, q * 0.13, 0.7); put(this.h, h, 0, y + 0.35 * p - 0.45, 0.42, run ? 0.75 : g.state === 'proud' ? -0.15 + 0.2 * Math.sin(t * 18) : 0, 0, 0.2 + 0.8 * p); const fl = run ? 1 + 0.6 * Math.sin(t * 28) : 0.12; put(this.f, f, -0.62, y + 0.1, 0, 0, -fl * p, 0.25 + 0.95 * p); put(this.f, f + 1, 0.62, y + 0.1, 0, 0, fl * p, 0.25 + 0.95 * p); put(this.l, f, -0.24, 0.28, 0, q * 0.8, 0, p + 0.01); put(this.l, f + 1, 0.24, 0.28, 0, -q * 0.8, 0, p + 0.01); h++; f += 2; }
    this.b.count = n; this.h.count = h; this.f.count = this.l.count = f; for (const m of [this.b, this.h, this.f, this.l]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
const E0 = new THREE.Euler();

// ---------------------------------------------------------------- the lower creek: loose ice that breaks behind you
export class Thaw {
  constructor(w, line, from) { this.w = w; this.tiles = []; const A = w.S.along, a = from * line.len + 1.4, b = 0.925 * line.len, notes = []; let i = 0; for (let s = a; s < b; s += 2.9, i++) { const u = s / line.len, q = A(line, u); q.y0 = -0.72; const x = 1.35 * Math.sin(i * 1.05) + (i % 5 === 3 ? 0.9 : 0); this.tiles.push(q.cyl(x, 0, 1.32, 0.05 + 0.03 * (i % 2), { lo: -0.35, falls: 0.62, again: 5, surf: 'snow', nosafe: true, turn: (i * 47) % 360 })); if (i % 5 === 1 || i % 5 === 4) this.tiles.push(q.cyl(x + (x > 0 ? -2.7 : 2.7), 0.6, 1.05, 0.05, { lo: -0.35, falls: 0.5, again: 5, surf: 'snow', nosafe: true, turn: i * 31 })); if (i % 2 === 1) notes.push(q.p(x, 1.1, 0)); } this.notes = notes; const q = A(line, from - 0.028); w.goal({ id: 'thin', kind: 'trail', name: 'On Thin Ice', hint: 'Below the bend the creek is not quite frozen. Do not stop to think.', from: q.p(0, 0.04, 0), notes, time: 8 + notes.length * 1.35, p: A(line, 0.955).p(0, 1.5, 0) }); w.thing(this); }
  build(view) { this.C = new Crowd(view, this.tiles, 'floe', (s, m) => { const f = s.ft || 0; if (!f) return true; if (f < s.falls) { m.elements[12] += (Math.random() - 0.5) * 0.05; m.elements[14] += (Math.random() - 0.5) * 0.05; return true; } const k = f - s.falls; if (k > 0.9 && f < s.falls + s.again - 0.7) return false; const y = k < 1 ? -0.9 * k : -0.9 * (s.falls + s.again - f) / 0.7; m.elements[12] += s.n.x * y; m.elements[13] += s.n.y * y; m.elements[14] += s.n.z * y; return true; }); }
  draw(view) { this.C.draw(view.w.body.pos, 70); }
}

// ---------------------------------------------------------------- the houses: smoke, and the hollow one
export class Village {
  constructor(w, s, homes) {
    this.w = w; this.s = s; this.homes = homes; const e = s.e, T = e + 3.5, o = { look: 'homewall', see: true }, own = { look: 'homewall', see: true, own: true, front: true }; s.box(0, 0, 5.6, 4.6, 0.06, { lo: -0.5, look: 'floor' }); s.box(-2.85, 0, 0.3, 5, e, o); s.box(0, 2.35, 5.4, 0.3, e, { ...o, back: true }); s.box(-1.9, -2.35, 2.2, 0.3, e, own); s.box(1.9, -2.35, 2.2, 0.3, e, own); s.box(0, -2.35, 1.6, 0.3, e, { ...own, lo: 2.3 }); this.door = s.box(0, -2.35, 1.6, 0.16, 2.3, { look: 'door', own: true, off: false, see: true }); s.box(2.85, -1.65, 0.3, 1.7, e, o); s.box(2.85, 1.65, 0.3, 1.7, e, o); s.box(2.85, 0, 0.3, 1.6, e, { ...o, lo: 2.4 });
    const f = { look: 'flue', see: true }; s.box(4.05, -1.0, 2.3, 0.3, T, { ...f, own: true, front: true, off: false }); s.box(4.05, 1.0, 2.3, 0.3, T, f); s.box(5.05, 0, 0.3, 1.7, T, f); s.box(3.05, 0, 0.3, 1.7, T, { ...f, lo: 2.4 }); s.box(-1.4, 0.4, 1.3, 1.0, 0.0, { lo: -0.2, thin: true }); w.thing(this); this.shell = null;
  }
  reset() { this.in = 0; this.x = this.y = 0; }
  step(dt, w) { const s = this.s, b = w.body, L = w.land; t0.copy(b.pos).addScaledVector(s.n, -(L.R + s.y0)); const x = t0.dot(s.e1), z = t0.dot(s.e2), y = t0.dot(s.n); this.inside = y > -1 && ((y < s.e && x > -3 && x < 5 && Math.abs(z) < 2.5) || (y < s.e + 3.3 && x > 3.05 && x < 5.1 && Math.abs(z) < 0.95)); if (this.inside) { this.x = x; this.y = y; } this.door.off = this.inside; }
  build(view, w) { this.shell = w.solids.filter(q => q.home === 4 || q.front); this.smoke = this.homes.slice(0, 4).map(s => s.p(1.9, s.e + 2.8, 1.75)); }
  draw(view, dt) { this.in += ((this.inside ? 1 : 0) - this.in) * Math.min(1, dt * 8); for (const q of this.shell) if (q.mesh) q.mesh.visible = !this.inside || (q === this.door && false); const eye = view.w.body.pos; for (const p of this.smoke) if (p.distanceTo(eye) < 75 && Math.random() < dt * 4) view.dust.put(p, { v: t0.copy(p).normalize().multiplyScalar(1.5), sp: 0.5, life: 3.2, s: 0.7, c: '#d8d2e0', a: 0.4, grow: 2.6, drag: 0.15 }); }
}
void dir; void Line;
