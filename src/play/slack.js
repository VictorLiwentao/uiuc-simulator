// The slacklines: a flat orange band between two trees, a wrap round each, that gives under a foot and swings after it.
import * as THREE from 'three';
import { mat, tint } from '../folk/craft.js';
import { slacks } from './rules.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const N = 24;
export class Slacks {
  constructor(g) {
    this.g = g; const S = g.surface, wraps = []; this.lines = slacks.map((r) => {
      const y = ((S && S.height((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)) || 0), geo = new THREE.BoxGeometry(0.075, 0.03, 1, 1, 1, N); tint(geo, '#ff6a1a'); const m = new THREE.Mesh(geo, mat('cloth')); m.position.set((r.x0 + r.x1) / 2, y + r.y, (r.z0 + r.z1) / 2); m.rotation.y = Math.atan2(r.dx, r.dz); m.scale.z = r.l; { const n = Math.round(r.l / 0.62), F = []; for (let i = 1; i < n; i++) { const u = i / n - 0.5, w = 0.1 / r.l, f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.01, u - w, 0, -0.01, u + w, 0, -0.21, u], 3)); f.setIndex([0, 1, 2]); f.computeVertexNormals(); F.push(tint(f, i % 2 ? '#17305c' : '#ff6a1a')); } const fl = new THREE.Mesh(mergeGeometries(F), mat('sheet')); fl.name = 'play-slack'; m.add(fl); m.userData.flags = fl; } m.name = 'play-slack'; m.castShadow = true; g.scene.add(m);
      for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z1]]) { const w = new THREE.CylinderGeometry(0.47, 0.49, 0.2, 18, 1, true); w.translate(x, y + r.y, z); wraps.push(tint(w, '#2b3a55')); }
      return { r, m, z0: Float32Array.from(geo.attributes.position.array), f0: Float32Array.from(m.userData.flags.geometry.attributes.position.array), at: 0.5, a: 0, v: 0, still: true };
    });
    if (wraps.length) { const w = new THREE.Mesh(mergeGeometries(wraps), mat('cloth')); w.name = 'play-slack'; w.castShadow = w.receiveShadow = true; g.scene.add(w); }
  }
  press(i, s, how) { const L = this.lines[i]; L.at = s / L.r.l; L.v = -how; L.still = false; }
  // a band pressed down at one place: a corner there, straight to both ends; let go, it swings
  update(dt) { const p = this.g.player.pos; for (const L of this.lines) { L.m.visible = Math.abs(p.x - L.m.position.x) < 130 && Math.abs(p.z - L.m.position.z) < 130;   // (a hand's breadth of band: nobody sees it from further off)
    if (L.still) continue; L.v += (-L.a * 260 - L.v * 3.2) * dt; L.a += L.v * dt; if (Math.abs(L.a) < 0.002 && Math.abs(L.v) < 0.05) { L.a = 0; L.still = true; } for (const [P, z0] of [[L.m.geometry.attributes.position, L.z0], [L.m.userData.flags.geometry.attributes.position, L.f0]]) { for (let i = 0; i < P.count; i++) { const u = z0[i * 3 + 2] + 0.5, k = u < L.at ? u / L.at : (1 - u) / (1 - L.at); P.setY(i, z0[i * 3 + 1] + L.a * k); } P.needsUpdate = true; } } }
}
