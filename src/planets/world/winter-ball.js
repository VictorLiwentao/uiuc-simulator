// The snowball of Winter World. Run into it and you push it, jump at it and you stand on it and ride, dive into it and it
// shoots away. It grows on snow, shrinks on bare stone and near a fire, floats, and rolls downhill by itself. A press
// always has a new one. Rules first; the picture (one mesh for all balls, one for all tracks) is at the end.
import * as THREE from 'three';
import { V, noise, TALL } from './land.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), YUP = V(0, 1, 0);
export const SMALL = 0.5, BIG = 1.7, GROW = 0.034, MELT = 0.022, POOL = 14;

export class Balls {
  constructor(w) { this.w = w; w.balls = this; this.presses = []; this.hot = []; this.t1 = V(); this.t2 = V(); this.t3 = V(); this.t4 = V(); this.q = new THREE.Quaternion(); this.list = Array.from({ length: POOL }, (_, i) => ({ i, on: false, held: false, r: SMALL, p: V(0, 1, 0), h: 0, v: V(), vy: 0, air: false, wet: false, up: V(0, 1, 0), q: new THREE.Quaternion(), from: null, idle: 0, show: 0, run: 0, last: V(), mark: 0 })); w.thing(this); }
  // a place where a ball always waits: at x = 0, z = 0 of the site
  press(site, o = {}) { const d = { site, p: site.p(0, 0, 0), ball: null, wait: 0, r: o.r || SMALL, ...o }; d.p.setLength(this.w.land.R + this.w.land.gd(site.n)); this.presses.push(d); return d; }
  // a warm place: snow melts within r of p, k metres of radius a second
  fire(p, r, k = 0.16) { this.hot.push({ p, r, k }); }
  reset() { for (const b of this.list) { b.on = b.held = false; b.from = null; } for (const d of this.presses) { d.ball = null; d.wait = 9; } this.pushing = null; this.told = 0; }
  spawn(d) { const at = this.w.body.pos; let b = this.list.find(q => !q.on); if (!b) { let far = -1; for (const q of this.list) { if (q.held || this.w.body.ride && this.w.body.ride.o === q || this.presses.some(e => e !== d && e.ball === q)) continue; const k = q.p.distanceTo(at); if (k > far) { far = k; b = q; } } } if (!b) return null; if (b.on) this.w.fx('puff', b.p, { n: 8, k: 1, c: '#f4faff' }); this.make(b, d.p, d.r); b.from = d; d.ball = b; return b; }
  make(b, p, r) { b.on = true; b.held = false; b.r = r; b.p.copy(p); b.up.copy(p).normalize(); b.h = p.length() - this.w.land.R; b.v.set(0, 0, 0); b.vy = 0; b.air = false; b.wet = false; b.idle = 0; b.show = 0; b.run = 0; b.last.copy(p); b.from = null; return b; }
  toss(p, v, r) { let b = this.list.find(q => !q.on) || this.list.find(q => q.on && !q.held && !this.presses.some(d => d.ball === q) && !(this.w.body.ride && this.w.body.ride.o === q)); if (!b) return null; this.make(b, p, r); b.vy = v.dot(b.up); b.v.copy(v).addScaledVector(b.up, -b.vy); b.air = true; b.show = 1; return b; }
  kill(b, quiet) { if (!b.on) return; b.on = false; b.held = false; if (!quiet) { this.w.fx('puff', b.p, { n: 14, k: 0.8 + b.r, c: '#f4faff' }); this.w.sfx('snowBreak'); } }
  // the ball nearest to p that somebody may use, no further than d
  near(p, d = 3) { let best = null; for (const b of this.list) if (b.on && !b.held) { const k = b.p.distanceTo(p); if (k < d) { d = k; best = b; } } return best; }
  top(b, out) { return out.copy(b.p).addScaledVector(b.up, b.r * 2 - 0.03); }

  // ---------------------------------------------------------------- one ball goes on
  roll(b, dt) {
    const L = this.w.land, n = Math.ceil(dt / 0.0121 - 0.001), s = dt / n, own = this.t1, g = this.t2; let bump = 0;
    for (let i = 0; i < n; i++) {
      b.up.copy(b.p).normalize(); const up = b.up, wl = L.water(up); let f = L.floor(b.p, b.h, 0.25 + 0.25 * b.r); const on = L.on; b.wet = false; if (wl - b.r * 1.12 > f) { f = wl - b.r * 1.12; b.wet = true; }
      if (b.air || b.h > f + 0.22 + b.v.length() * s * 1.3) { b.air = true; b.vy = Math.max(-26, b.vy - 19 * s); b.h += b.vy * s; if (b.h <= f && b.vy <= 0) { b.h = f; if (b.vy < -5) { this.w.fx('puff', b.p, { n: 6, k: 0.6 + b.r * 0.5, c: b.wet ? '#cfeaf5' : '#f4faff' }); if (b.wet) this.w.sfx('splash'); } if (b.vy < -6 && !b.wet) b.vy *= -0.22; else { b.vy = 0; b.air = false; } } }
      else { b.h = f; b.vy = 0; }
      const kind = b.kind = b.air ? '' : b.wet ? 'water' : on ? on.surf || 'stone' : L.kind(b.p), speed = b.v.length();
      if (!b.air && !b.wet) { if (!on) L.slope(b.p, g); else if (on.k === 'ramp') g.copy(on.e2).multiplyScalar((on.h0 - on.h1) / (2 * on.l)); else g.set(0, 0, 0); const k = g.length(); if (k > 0.12 || (speed > 0.8 && k > 0.03)) b.v.addScaledVector(g, 9.5 * s / Math.sqrt(1 + k * k)); if (on && on.belt) b.v.addScaledVector(on.e2, on.belt * 2.5 * s); }
      if (!b.air && !b.rider) { const steep = !on && kind !== 'ice' ? g.length() : 1, drag = b.wet ? 1.1 : kind === 'ice' ? 0.12 : steep < 0.1 ? 1.5 : 0.45; b.v.multiplyScalar(Math.exp(-drag * s)); const q = b.v.length(), stop = (kind === 'ice' ? 0.2 : steep < 0.1 ? 1.6 : 0.5) * s; if (q > 0 && b.pushT !== this.w.t) b.v.multiplyScalar(Math.max(0, 1 - stop / q)); }
      b.v.clampLength(0, 17); const go = b.v.length() * s;
      if (go > 1e-6) {
        own.copy(b.p); b.p.addScaledVector(b.v, s).setLength(L.R + b.h); const gr = L.ground(b.p.x, b.p.y, b.p.z);
        if (gr > b.h + 0.12 + 0.1 * b.r && L.slope(b.p, g).length() > 1.45 && g.dot(b.v) < 0) { b.p.copy(own); g.normalize(); const into = -b.v.dot(g); b.v.addScaledVector(g, into * 1.3); bump = Math.max(bump, into); }
        this.t3.crossVectors(up, b.v).normalize(); b.q.premultiply(this.q.setFromAxisAngle(this.t3, go / b.r)).normalize();
      }
      if (L.resolve(b.p, b.h, b.r * 0.92, b.r * 1.9, 0.25 + 0.2 * b.r)) { const o = L.hit, m = this.t4.copy(L.n), into = -b.v.dot(m); b.p.setLength(L.R + b.h); if (o.ball && o.ball(b, into, m, this.w)) b.v.multiplyScalar(0.86); else if (into > 0) { b.v.addScaledVector(m, into * 1.25); bump = Math.max(bump, into); } b.blocked = this.w.t; }
      b.up.copy(b.p).normalize(); b.v.addScaledVector(b.up, -b.v.dot(b.up));
      // bigger, smaller
      if (!b.air) { if (kind === 'snow') { const cap = b.cap || BIG; if (b.r < cap) b.r = Math.min(cap, b.r + go * GROW * (b.grow || 1) * (b.rider ? 0.6 : 1)); } else if (kind === 'stone') b.r -= go * MELT; else if (b.wet) b.r -= 0.03 * s; } for (const q of this.hot) if (q.p.distanceToSquared(b.p) < q.r * q.r) { b.r -= q.k * s; b.hotT = this.w.t; }
      b.run += go;
    }
    if (bump > 5) { this.w.fx('puff', b.p, { n: 5, k: 0.8, c: '#f4faff' }); this.w.sfx('plate', 0, 1); if (bump > 7) b.r -= 0.04; }
    if (b.r < 0.3) { this.kill(b); return false; } return true;
  }
  step(dt, w) {
    const me = w.body, at = me.pos; this.pushing = null;
    for (const d of this.presses) { const far = d.p.distanceTo(at) > 70, b = d.ball; if (far) continue; const away = !b || !b.on || b.held || b.from !== d || b.p.distanceTo(d.p) > 6; if (away) { if (b && b.on && b.from === d) b.from = null; d.ball = null; if ((d.wait += dt) > 0.9 && !this.list.some(q => q.on && !q.held && q.p.distanceTo(d.p) < 1.6) && at.distanceTo(d.p) > 1.4) { d.wait = 0; this.spawn(d); w.emit('press', d); } } else d.wait = 0; }
    for (const b of this.list) {
      if (!b.on) continue; b.show = Math.min(1, b.show + dt * 3.2); if (b.held) continue; if (b.done === w.t) { b.done = -1; continue; } b.rider = false; if (b.p.distanceTo(at) > 60) { if (!b.from) this.kill(b, true); continue; } const pushed = this.meet(b, dt, w);
      if (b.v.lengthSq() > 1e-5 || b.air || b.wet || pushed) { if (!this.roll(b, dt)) continue; if (!b.from || b.run > 0.4) this.lastMoved = b; } else { for (const q of this.hot) if (q.p.distanceToSquared(b.p) < q.r * q.r) b.r -= q.k * dt; const f = w.land.floor(b.p, b.h, 0.3); if (b.h > f + 0.1) b.air = true; else if (!b.from && w.land.slope(b.p, this.t2).length() > 0.2 && !w.land.on) b.v.addScaledVector(this.t2, dt); if (b.r < 0.3) { this.kill(b); continue; } }
      if (pushed) this.back(b, w);
      const sp = b.v.length(); if (sp > 2.5) for (const g of w.geese) if (!g.out && g.w.pos.distanceToSquared(b.p) < (b.r + 0.6) ** 2) w.gooseOut(g);
      if (sp > 0.8 && b.p.distanceTo(at) < 26) w.sfx('snowRoll', b.r / BIG, sp);
    }
    const l = this.list; for (let i = 0; i < l.length; i++) if (l[i].on && !l[i].held) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j]; if (!c.on || c.held) continue; const k = a.r + c.r; if (a.p.distanceToSquared(c.p) > k * k) continue; const d = this.t1.subVectors(c.p, a.p).addScaledVector(a.up, a.r * 0 ); d.addScaledVector(a.up, -d.dot(a.up)); const m = d.length() || 1; d.multiplyScalar(1 / m); const o = (k - m) / 2; if (o <= 0) continue; a.p.addScaledVector(d, -o).setLength(w.land.R + a.h); c.p.addScaledVector(d, o).setLength(w.land.R + c.h); const u = a.v.dot(d) - c.v.dot(d); if (u > 0) { a.v.addScaledVector(d, -u * 0.6); c.v.addScaledVector(d, u * 0.8); } }
  }
  // you and a ball: push, kick, mount
  meet(b, dt, w) {
    const me = w.body, m = me.m; if (me.ride) return false; const d = this.t1.subVectors(me.pos, b.p), hh = d.dot(b.up), lat = d.addScaledVector(b.up, -hh), l = lat.length() || 1e-4; if (l > b.r + 0.9 || hh > b.r * 2 + 0.5 || hh < -1.7) return false; const rc = hh > b.r ? Math.sqrt(Math.max(0, b.r * b.r - (hh - b.r) ** 2)) : hh < 0 && hh > -TALL ? b.r * 0.9 : b.r; if (hh < -0.5 && !m.airborne) return this.shove(b, me, lat, l, dt);
    if (m.airborne || hh > b.r * 2 - 0.35) {
      if (m.mode === 'stomp') { if (l < b.r * 0.95 + 0.2 && hh > b.r * 1.3) { b.r = Math.max(0.42, b.r * 0.86); me.throwUp(12.4, 1); w.emit('bounce', b, true); w.fx('puff', b.p, { n: 14, k: 1 + b.r, c: '#f4faff' }); } return false; }
      if ((m.mode === 'dive' || m.mode === 'leap') && l < rc + 0.6 && hh < b.r * 1.5) return this.kick(b, me, w);
      if (l < rc + 0.45 && m.vy < 4.2 && (m.mode !== 'fall' || hh > b.r * 1.6 || (hh > b.r && me.airT > 0.14)) && b.r * 2 - hh < 2.05 && me.can(b) && m.mode !== 'ledge') { this.mount(b, me, w); return false; }
      if (l < rc + 0.3 && hh < b.r * 1.9) return this.shove(b, me, lat, l, dt, 0.5); return false;
    }
    if (m.mode === 'slide' && l < rc + 0.6) return this.kick(b, me, w);
    const gap = b.r + 0.36 - l, to = -me.fwd.dot(lat) / l; if (gap < -0.12) return false;
    if (me.speed > 0.4 && to > 0.35) {
      // pushing: it stays ahead of you wherever you turn, and is heavier the bigger it is
      const cap = clamp((b.kind === 'ice' ? 7.6 : 7.4 - 2 * b.r) - 1.6 * Math.max(0, -w.land.slope(b.p, this.t2).dot(me.fwd)) * b.r, 2.4, 7); if (me.speed > cap) me.speed = Math.max(cap, me.speed - dt * 60); const sp = me.speed, along = b.v.dot(me.fwd); if (along < sp + 0.2) { b.v.lerp(this.t2.copy(me.fwd).multiplyScalar(sp), 1 - Math.exp(-dt * 22)); b.pushT = w.t; }
      const side = this.t2.subVectors(b.p, me.pos); side.addScaledVector(b.up, -side.dot(b.up)); side.addScaledVector(me.fwd, -side.dot(me.fwd)); b.p.addScaledVector(side, -Math.min(1, dt * 7)); if (gap > 0) b.p.addScaledVector(me.fwd, gap); b.p.setLength(w.land.R + b.h); this.pushing = b; b.pushed = w.t; return true;
    }
    return gap > 0 ? this.shove(b, me, lat, l, dt) : false;
  }
  shove(b, me, lat, l, dt, k = 1) { const o = b.r + 0.34 - l; if (o <= 0) return false; b.p.addScaledVector(lat, -o * k / l).setLength(this.w.land.R + b.h); const u = 1.5 + b.v.dot(lat) / l; if (u > 0) b.v.addScaledVector(lat, -u / l * Math.min(1, dt * 8)); return true; }
  kick(b, me, w) { if ((b.kicked || -9) > w.t - 0.35) return false; b.kicked = w.t; const v = 12.5 / (0.62 + 0.55 * b.r); b.v.copy(me.fwd).multiplyScalar(Math.max(v, 5)); me.speed *= 0.35; w.sfx('plate', 1, 1); w.fx('puff', b.p, { n: 12, k: 1, c: '#f4faff' }); w.shake(0.12); w.emit('kick', b); return true; }
  // something stopped the ball: it stops you
  back(b, w) { const me = w.body; if (me.ride) return; const d = this.t1.subVectors(me.pos, b.p), hh = d.dot(b.up); d.addScaledVector(b.up, -hh); const l = d.length() || 1e-4, o = b.r + 0.33 - l; if (o <= 0.01 || hh > b.r * 1.8 || hh < -1) return; me.pos.addScaledVector(d, o / l).setLength(w.land.R + me.h); me.speed *= 0.6; }

  // ---------------------------------------------------------------- on top of it
  mount(b, me, w) { const top = this.top(b, V()), from = me.pos.clone().sub(top); me.ride = { k: 'ball', o: b, B: this, t: 0, from, legs: true, lean: b.up.clone(), cam: { auto: 1.7, dist: 1.2 + b.r, fov: 2 }, step: rideBall }; me.push.set(0, 0, 0); b.v.addScaledVector(this.t2.copy(me.vh).clampLength(0, 8), 0.45); me.m.reset(); w.emit('move', 'land', { hard: 5 }); w.emit('mount', b); if (!this.told && !w.def.told) { this.told = 1; } }
}
function rideBall(me, dt, inp) {
  const b = this.o, B = this.B, w = B.w, L = w.land, v = b.v; if (!b.on || b.held) { me.m.mode = 'fall'; me.m.air = 1; return false; } this.t += dt; b.rider = true; const up = b.up;
  if (inp.press && this.t > 0.08) { me.pos.copy(B.top(b, V())); me.up.copy(me.pos).normalize(); me.free(V().copy(v), Math.max(0, b.vy) * 0.5 + 8.4); b.rider = false; b.done = -1; me.emit('jump1'); return false; }
  if (inp.duckPress && this.t > 0.15) { me.pos.copy(B.top(b, V())); const f = inp.dir ? V().copy(inp.dir) : me.fwd.clone(); me.fwd.copy(f); me.free(V().copy(v).multiplyScalar(0.3), 6); b.kicked = -9; b.v.copy(f.addScaledVector(up, -f.dot(up)).normalize()).multiplyScalar(Math.max(v.length(), 11 / (0.62 + 0.45 * b.r))); b.kicked = w.t; b.rider = false; me.emit('jump1'); w.sfx('plate', 1, 1); return false; }
  const D = B.t4, ice = b.kind === 'ice'; if (inp.dir && inp.mag > 0.05 && !b.air) { D.copy(inp.dir); D.addScaledVector(up, -D.dot(up)).normalize(); const vm = (b.wet ? 5 : 8.5) * inp.mag, a = v.dot(D), acc = (b.wet ? 5 : ice ? 5 : 10) * dt; if (a < vm) v.addScaledVector(D, Math.min(acc * (a < 0 ? 1.5 : 1), vm - a)); const s = B.t3.copy(v).addScaledVector(D, -v.dot(D)); v.addScaledVector(s, -(1 - Math.exp(-dt * (ice ? 1 : 2.6)))); const gs = L.slope(b.p, B.t2), up1 = -gs.dot(D); if (up1 > 0.15 && !L.on) v.addScaledVector(D, 5.5 * Math.min(1, up1) * dt); } else if (!b.air) v.multiplyScalar(Math.exp(-dt * (ice ? 0.35 : 1.5)));
  this.lean.copy(up); if (inp.dir) this.lean.addScaledVector(D.copy(inp.dir).addScaledVector(v, -0.1), 0.16); this.lean.normalize(); this.cam.dist = 1.2 + b.r * 1.3;
  if (!B.roll(b, dt)) { me.m.mode = 'fall'; me.m.air = 1; return false; } b.done = w.t;
  B.top(b, me.pos); if (this.t < 0.2) me.pos.addScaledVector(this.from, 1 - this.t / 0.2); me.up.copy(me.pos).normalize(); me.h = me.pos.length() - L.R; const c = L.ceil(me.pos, me.h); if (me.h + TALL > c + 0.1) { me.free(V().copy(v).multiplyScalar(-0.3), 1); b.rider = false; return false; }
  const f = me.fwd, want = v.lengthSq() > 0.6 ? D.copy(v) : inp.dir ? D.copy(inp.dir) : D.copy(f); want.addScaledVector(me.up, -want.dot(me.up)).normalize(); const a = Math.atan2(B.t2.crossVectors(f, want).dot(me.up), clamp(f.dot(want), -1, 1)); f.applyAxisAngle(me.up, a * Math.min(1, dt * 9)); f.addScaledVector(me.up, -f.dot(me.up)).normalize();
  me.speed = v.length(); me.surf = 'snow'; me.m.mode = 'ground'; me.m.vy = 0; me.carry.set(0, 0, 0); if (b.kind === 'snow' && !b.air && (this.keep = (this.keep || 0) + dt) > 1.2 && L.slope(b.p, B.t2).length() < 0.4) { this.keep = 0; me.safe.p.copy(b.p); me.safe.fwd.copy(f); }
  if (me.speed > 0.8) w.sfx('snowRoll', b.r / BIG, me.speed); return true;
}

// ---------------------------------------------------------------- the picture
export function ballGeo(detail = 7) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = p.count, v = V(), col = new Float32Array(n * 3), a = new THREE.Color('#ffffff'), b = new THREE.Color('#c0d3f0'), c = new THREE.Color();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); const k = noise(v.x * 2.2 + 9, v.y * 2.2, v.z * 2.2), q = noise(v.x * 6 + 3, v.y * 6, v.z * 6); c.copy(a).lerp(b, Math.max(0, Math.min(1, (0.62 - k) * 2.6 + (0.5 - q) * 0.9))); col.set([c.r, c.g, c.b], i * 3); const r = 0.945 + 0.07 * k + 0.05 * q; p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); const w = V().fromBufferAttribute(N, i).lerp(v, 0.7).normalize(); N.setXYZ(i, w.x, w.y, w.z); } return g;
}
const SEG = 640, KEEP = 45;
Balls.prototype.build = function (view, w) {
  const M = this.mesh = new THREE.InstancedMesh(ballGeo(view.low ? 5 : 8), view.snowMat ? view.snowMat({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), POOL); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.count = 0; view.add(M);
  // tracks and footprints: one ring of patches on the ground, drawn as shade
  const g = this.trG = new THREE.BufferGeometry(), P = this.trP = new Float32Array(SEG * 12), A = this.trA = new Float32Array(SEG * 16).fill(-999), ix = new Uint16Array(SEG * 6); for (let i = 0; i < SEG; i++) ix.set([0, 1, 2, 1, 3, 2].map(k => k + i * 4), i * 6);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(ix, 1)); this.trU = { t: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: this.trU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: 'attribute vec4 aA; varying vec4 q; void main() { q = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec4 q; uniform float t; void main() { float age = t - q.z, k = 0.0; if (q.w < 0.5) { float v = abs(q.x); k = (1.0 - smoothstep(0.5, 0.98, v)) * (0.8 + 0.2 * sin(q.y * 9.0)) * (1.0 - smoothstep(${(KEEP * 0.5).toFixed(1)}, ${KEEP.toFixed(1)}, age)); } else { float d = length(vec2(q.x, q.y)); k = (1.0 - smoothstep(0.55, 1.0, d)) * 1.15 * (1.0 - smoothstep(6.0, 14.0, age)); } if (k < 0.01) discard; gl_FragColor = vec4(mix(vec3(1.0), vec3(0.76, 0.845, 0.955), min(1.0, k)), 1.0); }` });
  const T = this.trM = new THREE.Mesh(g, m); T.frustumCulled = false; T.renderOrder = 1; T.name = 'winter-tracks'; view.add(T); this.trI = 0; this.foot = { last: V(), side: 1 }; void w;
};
const cv = [V(), V(), V(), V()], ta = V(), tb = V(), tc = V();
Balls.prototype.patch = function (c, kind) { const i = this.trI = (this.trI + 1) % SEG, R = this.w.land.R, P = this.trP, A = this.trA, t = this.trU.t.value; for (let j = 0; j < 4; j++) { const p = c[j]; ta.copy(p).normalize(); p.copy(ta).multiplyScalar(R + this.w.land.gd(ta) + (kind ? 0.022 : 0.03)); P.set([p.x, p.y, p.z], (i * 4 + j) * 3); A.set([j & 1 ? 1 : -1, j < 2 ? -1 : 1, t, kind], (i * 4 + j) * 4); } this.trD = true; };
Balls.prototype.draw = function (view, dt, t) {
  const w = this.w, L = w.land, me = w.body, M = this.mesh; let n = 0; this.trU.t.value = t;
  for (const b of this.list) {
    if (!b.on) continue; const k = b.show, s = b.r * (k < 1 ? 0.25 + 0.75 * k * (1 + 0.6 * Math.sin(k * 3.14)) : 1); view.m4.compose(ta.copy(b.p).addScaledVector(b.up, s - 0.03), b.q, tb.setScalar(s * 1.01)); M.setMatrixAt(n++, view.m4); if (b.held) { b.last.copy(b.p); continue; }
    const d = b.p.distanceTo(b.last); if (d > 2.5 || b.air || b.kind !== 'snow') b.last.copy(b.p); else if (d > 0.3) { tc.subVectors(b.p, b.last).normalize(); ta.crossVectors(b.up, tc).normalize(); const h = b.r * 0.66; cv[0].copy(b.last).addScaledVector(ta, -h).addScaledVector(tc, -0.04); cv[1].copy(b.last).addScaledVector(ta, h).addScaledVector(tc, -0.04); cv[2].copy(b.p).addScaledVector(ta, -h); cv[3].copy(b.p).addScaledVector(ta, h); this.patch(cv, 0); b.last.copy(b.p); }
    if (b.kind === 'snow' && !b.air && b.v.length() > 3 && Math.random() < dt * 30) view.dust.put(ta.copy(b.p).addScaledVector(b.up, 0.15), { v: tb.copy(b.up).multiplyScalar(1.6).addScaledVector(b.v, 0.25), sp: 2.5, life: 0.6, s: 0.28 + b.r * 0.25, c: '#f2f8ff', a: 0.6, grow: 0.8, drag: 2 }); if ((b.hotT || -9) > w.t - 0.1 && Math.random() < dt * 14) view.dust.put(ta.copy(b.p).addScaledVector(b.up, b.r), { v: tb.copy(b.up).multiplyScalar(2), sp: 0.8, life: 1, s: 0.6, c: '#ffffff', a: 0.3, grow: 1.5 });
  }
  M.count = n; M.instanceMatrix.needsUpdate = true;
  const F = this.foot; if (!me.m.airborne && !me.ride && !me.on && me.surf === 'snow' && me.pos.distanceTo(F.last) > 0.78) { const far = me.pos.distanceTo(F.last) > 3; F.last.copy(me.pos); if (!far) { F.side *= -1; ta.crossVectors(me.up, me.fwd).normalize(); const c = tc.copy(me.pos).addScaledVector(ta, F.side * 0.13); for (let j = 0; j < 4; j++) cv[j].copy(c).addScaledVector(ta, j & 1 ? 0.12 : -0.12).addScaledVector(me.fwd, j < 2 ? -0.22 : 0.22); this.patch(cv, 1); } }
  if (this.trD) { this.trD = false; this.trG.attributes.position.needsUpdate = this.trG.attributes.aA.needsUpdate = true; }
  // hands on the ball while you push it
  if (this.pushing && view.g.player && view.g.player.char && !me.ride) for (const a of view.g.player.char.arms) { a.sh.rotation.x = -1.25; a.sh.rotation.z = (a.s || 1) * 0.12; if (a.el && a.el.rotation) a.el.rotation.x = -0.35 - 0.1 * Math.sin(t * 9 + (a.s || 1)); }
};
void YUP;
