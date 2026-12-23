// The sled run of Winter World: a half pipe of ice from the mountain top round a screw, over the canyon and through the air to
// the lake. You lie on a sled: the bends press you up the walls by themselves, you lean to go where you want, Space hops.
// Rules, then the picture.
import * as THREE from 'three';
import { V, dir } from './land.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), RHO = 2.7, EDGE = 1.18, STEP = 0.5, G = 17;

export class Sled {
  constructor(w, o) {
    this.w = w; Object.assign(this, o); const R = w.land.R, P = (la, lo, h) => dir(la, lo).multiplyScalar(R + h), C = w.siteOn(dir(24, 227), V(0, 1, 0), 0), T = (x, z, h) => C.d(x, z).multiplyScalar(R + h), top = o.top, h0 = top.y0;
    const pts = [top.p(0, 0.5, 0), top.p(3.4, 0.2, -0.6), P(43.6, 198, h0 - 3.4), P(38.5, 206, h0 - 6.4), T(-10.5, 8.5, h0 - 8.6), T(-8, 0, 15.2), T(-5.2, -6, 14.1), T(1, -8, 13.2), T(6.7, -4.6, 12.4), T(8.1, 1, 11.7), T(5, 6.6, 11), T(-1, 8.1, 10.3), T(-6.6, 4.8, 9.6), T(-8.1, -1.2, 8.9), T(-4.6, -6.8, 8.4), T(3, -9.4, 8), P(13, 246, 8), P(15.5, 255, 8.1), P(12, 265, 7.4), P(4, 272, 6.6), P(-4, 277, 5.6), P(-9, 286, 4.2), P(-10, 293.5, 4.1), P(-11, 299, 5.4), P(-12.2, 306, 6.1), P(-13.4, 313, 3.4), P(-14.6, 319, 0.9), P(-15.4, 324, 0.75)];
    const c = this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 900; this.len = c.getLength(); const n = this.n = Math.round(this.len / STEP); this.ds = this.len / n; this.p = c.getSpacedPoints(n); this.t = []; this.u = []; this.r = []; this.k = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) { const t = V().subVectors(this.p[Math.min(n, i + 1)], this.p[Math.max(0, i - 1)]).normalize(), u = this.p[i].clone().normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); this.t.push(t); this.u.push(u); this.r.push(V().crossVectors(t, u)); }
    for (let i = 1; i < n; i++) { const d = V().subVectors(this.t[i + 1], this.t[i - 1]).multiplyScalar(1 / (2 * this.ds)); this.k[i] = d.dot(this.r[i]); } for (let q = 0; q < 6; q++) { const k = this.k.slice(); for (let i = 1; i < n; i++) this.k[i] = (k[i - 1] + 2 * k[i] + k[i + 1]) / 4; }
    // the jump: no ice there
    const sAt = (p) => { let b = 0, m = 1e9; this.p.forEach((q, i) => { const d = q.distanceToSquared(p); if (d < m) { m = d; b = i; } }); return b * this.ds; }; this.air = [sAt(pts[23]) + 0.6, sAt(pts[25]) - 1.5]; const L = this.len;
    this.hoops = [[0.13, 0.1], [0.215, 0.62], [0.315, 'k'], [0.415, 'k'], [0.545, -0.7], [0.665, 0.75], [0.775, -0.2], [(this.air[0] + this.air[1]) / 2 / L, 0]].map(([u, f]) => { const s = u * L; return { s, f: f === 'k' ? this.lie(s, 14.5) : f, got: false }; });
    this.boosts = [[0.17, 0.35], [0.5, 0.1], [0.72, -0.1]].map(([u, f]) => ({ s: u * L, f })); this.stumps = [[0.57, 0.35], [0.6, -0.35], [0.69, 0.05], [0.8, 0.45]].map(([u, f]) => ({ s: u * L, f, hit: 0 })); this.runT = 0; this.end = w.siteOn(dir(-15.7, 326.5), V().subVectors(this.p[n], this.p[n - 6])); w.thing(this);
    for (let i = 4; i < 44; i++) { const s = i / 44 * L; if (s > this.air[0] - 1 && s < this.air[1] + 1) continue; if (i % 2 === 0) w.leaf(this.at(s, 0.55 * this.lie(s, 13) + 0.3 * Math.sin(i * 1.3), 0.8)); }
  }
  // where a sled lies by itself at s with speed v: the bend against the weight
  lie(s, v) { const i = clamp(Math.round(s / this.ds), 0, this.n); return clamp(-Math.atan(this.k[i] * v * v / G), -EDGE + 0.12, EDGE - 0.12); }
  i(s) { const x = clamp(s / this.ds, 0, this.n - 1e-3); return [x | 0, x - (x | 0)]; }
  axes(s) { const [i, f] = this.i(s), A = this.A || (this.A = { p: V(), t: V(), u: V(), r: V() }); A.p.copy(this.p[i]).lerp(this.p[i + 1], f); A.t.copy(this.t[i]).lerp(this.t[i + 1], f).normalize(); A.u.copy(this.u[i]).lerp(this.u[i + 1], f).normalize(); A.r.crossVectors(A.t, A.u); return A; }
  // a point in the pipe: s along, f round its bottom, y above the ice
  at(s, f, y = 0, out = V()) { const A = this.axes(s), k = RHO - y; return out.copy(A.p).addScaledVector(A.u, RHO - k * Math.cos(f)).addScaledVector(A.r, k * Math.sin(f)); }
  finish(x) { return this.end.p(x, 1.4, 1); }
  near(d) { let m = 1e9; const R = this.w.land.R; for (let i = 0; i <= this.n; i += 3) { const p = this.p[i], l = p.length(); const k = Math.hypot(p.x / l - d.x, p.y / l - d.y, p.z / l - d.z) * R; if (k < m) m = k; } return m; }
  reset() { for (const h of this.hoops) h.got = false; this.count = 0; this.cool = 0; }
  mount(b, i) {
    for (const h of this.hoops) h.got = false; this.count = 0; const A = this.axes(i * this.ds), d = V().subVectors(b.pos, A.p); this.sledOut = null; b.ride = { k: 'sled', o: this, S: this, t: 0, s: i * this.ds, f: clamp(Math.asin(clamp(d.dot(A.r) / RHO, -0.9, 0.9)), -1, 1), w: 0, y: 0, vy: 0, v: clamp(Math.max(b.speed, 6), 6, 14), lean: V(0, 1, 0), cam: { auto: 5, dist: 0.6, fov: 6 }, step: ride, pose: sit }; b.m.reset(); b.push.set(0, 0, 0); this.w.sfx('trailStart'); this.w.emit('move', 'land', { hard: 4 }); if (i < 20) this.w.tip('Lean left and right. <b>Space</b>: hop', 'Lean left and right. Jump: hop', 4);
  }
  step(dt, w) {
    const b = w.body; if (b.ride || !b.can(this) || w.stun > 0) return; if (this.cool > w.t) return; if (b.pos.distanceToSquared(this.p[2]) < 2.2 && !b.m.airborne) { this.mount(b, 3); return; } if (b.h < 1.6 || b.m.vy > 1) return;
    for (let i = 4; i < this.n - 14; i += 2) { const s = i * this.ds; if (s > this.air[0] - 2 && s < this.air[1]) continue; if (b.pos.distanceToSquared(this.p[i]) > 5) continue; const d = V().subVectors(b.pos, this.p[i]), x = d.dot(this.r[i]), y = d.dot(this.u[i]); if (Math.abs(x) < RHO * 0.92 && y < RHO - Math.sqrt(RHO * RHO - x * x) + 0.45 && y > -0.6) { this.mount(b, i); return; } }
  }
}
function ride(b, dt, inp) {
  const S = this.S, w = S.w; this.t += dt; const n = Math.ceil(dt / 0.009), h = dt / n; let steer = 0; const A0 = S.axes(this.s); if (inp.dir) steer = clamp(inp.dir.dot(A0.r) * 1.35, -1, 1) * inp.mag; if (inp.press && this.y <= 0.02) { this.vy = 5.6; this.y = 0.03; b.emit('jump1'); }
  for (let i = 0; i < n; i++) {
    const A = S.axes(this.s), air = this.s > S.air[0] && this.s < S.air[1], down = -A.t.dot(b.up.copy(A.p).normalize()), k = S.k[clamp(Math.round(this.s / S.ds), 0, S.n)]; this.v = clamp(this.v + (down * 15.5 + (this.v < 14 ? 4.2 : 0) - 0.0085 * this.v * this.v) * h, 6, 25); this.s += this.v * h * (1 + 0 * k);
    const f = this.f, c = this.y > 0.02 || air ? 0.25 : 1; this.w += ((-G * Math.sin(f) * c - k * this.v * this.v * Math.cos(f) * c + steer * 27) / RHO - this.w * 2.1) * h; this.f += this.w * h; if (Math.abs(this.f) > EDGE) { this.f = EDGE * Math.sign(this.f); if (this.w * this.f > 0) this.w *= -0.2; }
    if (this.y > 0 || this.vy > 0) { this.vy -= 17 * h; this.y += this.vy * h; if (this.y <= 0) { this.y = 0; this.vy = 0; if (!air) w.fx('puff', b.pos, { n: 5, k: 0.8, c: '#eaf6ff' }); } }
  }
  const s = this.s; for (const q of S.hoops) if (!q.got && Math.abs(q.s - s) < 0.9 && Math.abs(q.f - this.f) * RHO < 1.75 && this.y < 2) { q.got = true; S.count++; w.emit('trail', S.G || (S.G = { notes: S.hoops }), 'note', S.count, S.at(q.s, q.f, 0.9)); if (S.count === S.hoops.length) S.all = true; }
  for (const q of S.boosts) if (Math.abs(q.s - s) < 0.8 && Math.abs(q.f - this.f) < 0.42 && this.y < 0.6 && !(q.t > w.t - 0.5)) { q.t = w.t; this.v = Math.min(25, this.v + 6); w.sfx('whoosh', true); w.fx('burst', b.pos, { n: 14, c: ['#9fecff', '#fff'], sp: 5 }); }
  for (const q of S.stumps) if (Math.abs(q.s - s) < 0.7 && Math.abs(q.f - this.f) < 0.3 && this.y < 0.75 && w.t - q.hit > 1.5) { q.hit = w.t; this.v = Math.max(6, this.v * 0.5); this.w += (this.f - q.f > 0 ? 1 : -1) * 2.5; w.shake(0.35); w.sfx('snowBreak'); w.fx('puff', S.at(q.s, q.f, 0.5), { n: 16, k: 1.2, c: '#f4faff' }); }
  if (this.s >= S.len - 0.6) { const A = S.axes(S.len - 0.7); b.pos.copy(A.p).addScaledVector(b.up, 0.3); b.free(V().copy(A.t).multiplyScalar(8), 3.6); S.cool = w.t + 1; w.fx('puff', b.pos, { n: 22, k: 1.8, c: '#f4faff' }); if (S.count === S.hoops.length) { w.sfx('trailWin'); w.show(S.goal); } else if (w.find(S.goal).out || w.find(S.goal).got) { /* he has it */ } else w.tip(`${S.count} of ${S.hoops.length} hoops. The drum goes up again`, null, 4); return false; }
  const A = S.axes(s); S.at(s, this.f, this.y, b.pos); this.lean.copy(A.u).multiplyScalar(Math.cos(this.f)).addScaledVector(A.r, -Math.sin(this.f)).normalize(); b.up.copy(b.pos).normalize(); b.fwd.copy(A.t); b.fwd.addScaledVector(b.up, -b.fwd.dot(b.up)).normalize(); b.speed = this.v; b.m.mode = 'crouch'; b.m.vy = 0; b.surf = 'ice'; w.sfx('sled', this.v); return true;
}
// sitting on the sled: knees up, hands on the rope, leaning into it
function sit(ch, t, O) { const P = O.userData; void P; O.translateY(-0.52); for (const l of ch.legs) { l.hip.rotation.set(-1.32, 0, (l.s || 1) * 0.16); l.knee.rotation.x = 0.5; if (l.foot) l.foot.rotation.x = -0.25; } for (const a of ch.arms) { a.sh.rotation.set(-0.95 + 0.05 * Math.sin(t * 9), 0, (a.s || 1) * 0.14); if (a.el && a.el.rotation) a.el.rotation.x = -0.35; } if (ch.chest) ch.chest.rotation.x = -0.12; }

// ---------------------------------------------------------------- the picture. scene: joined into the ground's patches
Sled.prototype.scene = function (view) {
  const piece = view.piece, I = new THREE.Matrix4(), S = this, R = view.R, CH = 24, seg = view.low ? 10 : 14, F = 1.22, put = (parts) => { for (const g of parts) view.join([g], I); };
  const strip = (a, b, f0, f1, m, y, flip) => { const pos = [], ix = []; for (let i = a; i <= b; i++) for (let j = 0; j <= m; j++) { const f = f0 + (f1 - f0) * j / m, yy = typeof y === 'function' ? y(j / m) : y, q = S.at(i * S.ds, f, yy); pos.push(q.x, q.y, q.z); } const w = m + 1; for (let i = 0; i < b - a; i++) for (let j = 0; j < m; j++) { const p = i * w + j; if (flip) ix.push(p, p + 1, p + w, p + 1, p + w + 1, p + w); else ix.push(p, p + w, p + 1, p + 1, p + w, p + w + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  for (let a = 2; a < S.n; a += CH) {
    let b = Math.min(S.n, a + CH), a0 = a; const i0 = Math.ceil(S.air[0] / S.ds), i1 = Math.floor(S.air[1] / S.ds); if (a0 < i1 && b > i0) { if (a0 < i0) b = i0; else a0 = Math.max(a0, i1); if (a < i0 && a + CH > i1) { put(this.chunk(piece, strip, i1, a + CH, seg, F)); } } if (b <= a0) continue; put(this.chunk(piece, strip, a0, b, seg, F));
  }
  // legs under it, every so often, down to the ground
  for (let i = 14; i < S.n - 12; i += 16) { const s = i * S.ds; if (s > S.air[0] - 1 && s < S.air[1] + 1) continue; for (const x of [-1, 1]) { const a = S.at(s, x * 0.75, -0.12), d = a.clone().normalize(), g = view.w.land.gd(d), h = a.length() - R - g; if (h < 0.6 || h > 24) continue; const foot = d.clone().multiplyScalar(R + g - 0.5).addScaledVector(S.r[i], x * h * 0.10), v = a.clone().sub(foot), l = v.length(), c = new THREE.CylinderGeometry(0.13, 0.17, l, 7).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())).translate(foot.x, foot.y, foot.z); put([piece(c, '#7a5638', 8)]); if (x > 0 && h > 3) { const p = S.at(s, -0.75, -0.12), q = p.clone().normalize().multiplyScalar(R + g + h * 0.35); const e = a.clone().sub(q), m = e.length(); put([piece(new THREE.CylinderGeometry(0.07, 0.07, m, 6).translate(0, m / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), e.normalize())).translate(q.x, q.y, q.z), '#8a6242', 8)]); } } }
};
Sled.prototype.chunk = function (piece, strip, a, b, seg, F) {
  const out = [], ice = '#8fd0f2'; out.push(piece(strip(a, b, -F, F, seg, 0), ice, -6)); out.push(piece(strip(a, b, -F, F, Math.max(6, seg >> 1), -0.16, true), '#6f9fc8', -6));
  for (const x of [-1, 1]) out.push(piece(strip(a, b, x * F - 0.09, x * F + 0.09, 4, (u) => -0.16 + 0.36 * Math.sin(u * Math.PI)), '#f3f8ff', -8), piece(strip(a, b, x * F - 0.09, x * F + 0.09, 1, -0.165, true), '#dbe8f8', -8)); return out;
};
Sled.prototype.build = function (view, w) {
  const piece = view.piece, S = this, hoop = new THREE.TorusGeometry(1.75, 0.1, 8, 36), mk = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 1.3, roughness: 0.35 }), M = this.hm = [mk('#ffb45a', '#ff8a2a'), mk('#8fe6ff', '#5fd8ff')]; for (const h of this.hoops) { const m = h.mesh = new THREE.Mesh(hoop, M[0]); S.at(h.s, h.f, 0.95, m.position); m.quaternion.setFromUnitVectors(V(0, 0, 1), S.axes(h.s).t); view.add(m); }
  const chev = new THREE.Shape(); chev.moveTo(-0.9, -0.5); chev.lineTo(0, 0.35); chev.lineTo(0.9, -0.5); chev.lineTo(0.9, 0.05); chev.lineTo(0, 0.9); chev.lineTo(-0.9, 0.05); const cg = new THREE.ShapeGeometry(chev), cm = this.cm = new THREE.MeshBasicMaterial({ color: '#ffcf6a', side: THREE.DoubleSide }), bm = new THREE.InstancedMesh(cg, cm, this.boosts.length * 3), B = new THREE.Matrix4(); let n = 0; for (const q of this.boosts) for (let i = 0; i < 3; i++) { const s = q.s - 0.9 + i * 0.95, p = S.at(s, q.f, 0.06), A = S.axes(s), up = A.u.clone().multiplyScalar(Math.cos(q.f)).addScaledVector(A.r, -Math.sin(q.f)), r = V().crossVectors(A.t, up); B.makeBasis(r, A.t, up).setPosition(p); B.scale(V(0.62, 0.62, 0.62)); bm.setMatrixAt(n++, B); } bm.frustumCulled = false; view.add(bm);
  const sg = new THREE.ConeGeometry(0.42, 1.15, 7).translate(0, 0.5, 0), sm = view.iceMat ? view.iceMat('#d6f0ff') : M[1], st = this.stm = new THREE.InstancedMesh(sg, sm, this.stumps.length); this.stumps.forEach((q, i) => { const A = S.axes(q.s), up = A.u.clone().multiplyScalar(Math.cos(q.f)).addScaledVector(A.r, -Math.sin(q.f)); B.makeBasis(V().crossVectors(A.t, up), up, A.t.clone().negate()).setPosition(S.at(q.s, q.f, -0.05)); st.setMatrixAt(i, B); }); st.frustumCulled = false; view.add(st);
  // the sled itself: under you, or waiting on the mountain
  const parts = []; for (const x of [-0.27, 0.27]) { const r = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x, 0.03, -0.72), V(x, 0.03, 0.55), V(x, 0.12, 0.82), V(x, 0.34, 0.9), V(x, 0.42, 0.78)]), 16, 0.032, 6); parts.push(piece(r, '#c8421b', -1)); for (const z of [-0.45, 0.35]) parts.push(piece(new THREE.BoxGeometry(0.05, 0.2, 0.06), '#8a5a34', -1, I0.makeTranslation(x, 0.13, z))); } for (let i = 0; i < 4; i++) parts.push(piece(new THREE.BoxGeometry(0.15, 0.035, 1.4), i % 2 ? '#b97a42' : '#c98a50', -1, I0.makeTranslation(-0.255 + i * 0.17, 0.25, -0.06)));
  const g = view.merge(parts), m = this.sm = new THREE.InstancedMesh(g, view.mat, 4); m.castShadow = true; m.frustumCulled = false; m.name = 'winter-sleds'; view.add(m); void w; void I0;
};
const I0 = new THREE.Matrix4(), I1 = new THREE.Matrix4(), v0 = V(), v1 = V(), v2 = V();
Sled.prototype.draw = function (view, dt, t) {
  const b = this.w.body, r = b.riding === 'sled' ? b.ride : null; let n = 0; const M = this.sm;
  if (r) { v0.crossVectors(r.lean, b.fwd).normalize(); v1.crossVectors(v0, r.lean).normalize(); I1.makeBasis(v0, r.lean, v1).setPosition(b.pos); M.setMatrixAt(n++, I1); if (r.y < 0.05) { const k = Math.min(1, r.v / 16); for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) view.dust.put(v2.copy(b.pos).addScaledVector(v0, i ? 0.3 : -0.3).addScaledVector(v1, -0.6), { v: v1.clone().multiplyScalar(-1).addScaledVector(r.lean, 1.6), sp: 2, life: 0.5, s: 0.35 + 0.3 * k, c: '#f2faff', a: 0.6, grow: 1 }); } if (r.v > 15 && Math.random() < dt * 40) view.glow.put(v2.copy(b.pos).addScaledVector(v0, (Math.random() - 0.5) * 7).addScaledVector(r.lean, Math.random() * 4).addScaledVector(v1, 9), { v: v1.clone().multiplyScalar(-6), sp: 0.5, life: 0.5, s: 0.1, c: '#dff4ff' }); }
  const T = this.top; for (let i = 0; i < 3; i++) { if (r && i === 2) continue; const s = T.at(-1.2 + i * 0.05, 2.4 + i * 1.15, 90); I1.makeBasis(v0.copy(s.e1), v1.copy(s.n), v2.copy(s.e2).negate()); I1.setPosition(s.p(0, 0.04, 0)); M.setMatrixAt(n++, I1); } M.count = n; M.instanceMatrix.needsUpdate = true;
  for (const h of this.hoops) { h.mesh.material = h.got && r ? this.hm[1] : this.hm[0]; h.mesh.visible = h.mesh.position.distanceTo(b.pos) < 75; h.mesh.scale.setScalar(h.got && r ? 1.15 : 1 + 0.03 * Math.sin(t * 5 + h.s)); } this.cm.color.set('#ffcf6a').multiplyScalar(0.8 + 0.3 * Math.sin(t * 9));
};
