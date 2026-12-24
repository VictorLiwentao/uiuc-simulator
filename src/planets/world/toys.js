// Small things that answer when you touch them: heaps to run through, pumpkins to burst, lamps that light up, mushrooms that throw
// you. They are what is fun on the way from one piece of glass to the next, so there is always one within a few steps.
//
//   const T = toys(w, { heap: {...}, pumpkin: {...} })       the kinds of a world: { r: how near, gold: golden leaves in it, up: m/s it throws you when
//                                                            you land on it, fx: colours that fly, back: seconds until it is whole again, geo(): how it looks, size: [small, big] }
//   T.put('heap', d)            one, at a direction (over the ground)         T.row('heap', line, n, u0, u1, side)    along a Line
//   T.ring(site, r, n, kinds)   round a place                                 T.strew(n, ok(d))                       anywhere it is allowed
// Rules only, but for build and draw at the end.
import * as THREE from 'three';
import { V } from './land.js';
const Y = new THREE.Vector3(0, 1, 0);
export function toys(w, kinds) {
  const L = w.land, all = [], names = Object.keys(kinds), rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(4242), v = V(); let near = [], look = 0;
  const T = {
    all, kinds,
    put(k, d, o = {}) { const n = d.clone().normalize(), K = kinds[k], z = K.size || [1, 1], t = { k, K, n, p: n.clone().multiplyScalar(L.R + (o.h ?? L.gd(n))), s: o.s || z[0] + (z[1] - z[0]) * rnd(), a: rnd() * 6.283, gone: 0, t: -9 }; all.push(t); return t; },
    // is there room? nothing solid, no water, not steep
    room(d, r = 1.2) { const h = L.gd(d); return L.water(d) < h - 0.3 && L.slope(v.copy(d).multiplyScalar(L.R + h)).length() < 0.5 && w.free(d, r); },
    row(k, line, n, u0 = 0.08, u1 = 0.92, side = 1.6) { for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (n > 1 ? i / (n - 1) : 0.5), a = line.at(u), b = line.at(Math.min(1, u + 0.01)).sub(line.at(Math.max(0, u - 0.01))), x = b.cross(a).normalize(), d = a.addScaledVector(x, (i % 2 ? side : -side) / L.R).normalize(); if (T.room(d)) T.put(Array.isArray(k) ? k[i % k.length] : k, d); } },
    ring(s, r, n, k, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, d = s.d(Math.sin(a) * r, Math.cos(a) * r); if (T.room(d, 0.9)) T.put(Array.isArray(k) ? k[i % k.length] : k, d); } },
    strew(n, ok) { let i = 0, c = 0; while (i < n && c++ < n * 30) { v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); if (v.lengthSq() > 0.25 || v.lengthSq() < 0.01) continue; const d = v.clone().normalize(), k = ok(d, rnd()); if (!k || !T.room(d) || all.some(t => t.n.distanceTo(d) * L.R < 4)) continue; T.put(k, d); i++; } },
    burst(t) { const K = t.K, b = w.body, top = t.p.clone().addScaledVector(t.n, 0.6 * t.s); t.gone = K.back || 40; t.t = w.t; w.popped = (w.popped || 0) + 1; w.fx('burst', top, { n: K.n || 22, c: K.fx, sp: K.sp || 5 }); w.sfx(K.snd || 'pop'); for (let i = 0; i < (K.gold || 0); i++) { w.wallet++; w.emit('leaf', { p: top, toy: true }); } if (K.up && b.m.airborne && b.m.vy < -1) { b.throwUp(K.up, 1); w.emit('hop'); } if (T.on) T.on(t); },
    reset() { for (const t of all) { t.gone = 0; t.t = -9; } near = []; look = 0; },
    step(dt) {
      const b = w.body; if ((look -= dt) < 0) { look = 0.4; near = all.filter(t => t.p.distanceToSquared(b.pos) < 144); for (const t of all) if (t.gone > 0 && (t.gone -= 0.4) <= 0) { if (t.p.distanceToSquared(b.pos) < 900) t.gone = 0.4; else t.t = w.t; } }
      if (b.riding === 'fly') return; for (const t of near) if (t.gone <= 0) { v.subVectors(b.pos, t.p); const h = v.dot(t.n), r = (t.K.r || 1) * t.s; if (h > 1.1 * t.s || h < -1.6) continue; if (v.addScaledVector(t.n, -h).lengthSq() < r * r) T.burst(t); }
    },
    build(view) { T.mesh = {}; for (const k of names) { const l = all.filter(t => t.k === k); if (!l.length) continue; const m = T.mesh[k] = new THREE.InstancedMesh(kinds[k].geo(view), view.mat, l.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.name = 'world-toys'; m.list = l; for (const t of l) { t.q = new THREE.Quaternion().setFromUnitVectors(Y, t.n).multiply(new THREE.Quaternion().setFromAxisAngle(Y, t.a)); } view.add(m); } },
    // only those near enough to see. A new one swells up out of the ground
    draw(view) { const m4 = view.m4, sc = view.sc, eye = w.body.pos, far = view.low ? 38 : 70; for (const k in T.mesh) { const m = T.mesh[k]; let n = 0; for (const t of m.list) { if (t.gone > 0 || t.p.distanceToSquared(eye) > far * far) continue; const u = Math.min(1, (w.t - t.t) / 0.5), g = t.t < 0 ? 1 : u * (1 + 0.5 * Math.sin(u * 3.14)); m.setMatrixAt(n++, m4.compose(t.p, t.q, sc.setScalar(t.s * Math.max(0.01, g)))); } sc.set(1, 1, 1); m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } },
  };
  return w.toys = w.thing(T);
}
