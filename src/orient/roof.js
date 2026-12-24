// Which roof to climb first: a real building near you, not too high, its edge in plain sight, with ground to stand on at the
// foot of its wall. rules.js roofScore says how good an edge is; this goes round the edges of what stands about.
import * as THREE from 'three';
import { roofScore, ROOF, WIDE } from './rules.js';

const o = new THREE.Vector3(), v = new THREE.Vector3();
// from: { x, z }, yaw: which way you look. -> { x, y, z (the spot on the roof), foot: [x, z], b, name, s } or null
export const findRoof = (g, from, yaw) => search(g, from, yaw, ROOF) || search(g, from, yaw, WIDE);
function search(g, from, yaw, LIM) {
  const sky = g.gadgets && g.gadgets.sky, C = g.collision; if (!sky) return null;
  let best = null;
  for (const b of [...sky.near(from.x, from.z, LIM.far)]) {   // (a copy: ray() below uses the same list)
    if (!b.live || b.mh || b.h < LIM.lo || b.outer.length < 3) continue;
    const R = b.outer;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
      const ax = R[j][0], az = R[j][1], dx = R[i][0] - ax, dz = R[i][1] - az, L = Math.hypot(dx, dz); if (L < 6) continue;
      let nx = dz / L, nz = -dx / L; if (sky.inside(b, ax + dx / 2 + nx * 0.4, az + dz / 2 + nz * 0.4)) { nx = -nx; nz = -nz; }   // (out of the building)
      const n = Math.min(4, Math.max(1, Math.round(L / 9)));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, ex = ax + dx * t, ez = az + dz * t, d = Math.hypot(ex - from.x, ez - from.z); if (d < LIM.near || d > LIM.far || (from.x - ex) * nx + (from.z - ez) * nz < d * 0.25) continue;   // (the side that faces you)
        const x = ex - nx * 1.5, z = ez - nz * 1.5; if (!sky.inside(b, x, z)) continue;
        const h = sky.topAt(b, x, z), flat = Math.max(Math.abs(h - sky.topAt(b, ex - nx * 0.7, ez - nz * 0.7)), Math.abs(h - sky.topAt(b, ex - nx * 2.8, ez - nz * 2.8)));
        const off = Math.atan2(ex - from.x, -(ez - from.z)) - yaw, m = { h, d, off: Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * 57.3, seen: true, foot: true, flat };
        if (roofScore(m, LIM) <= (best ? best.s : 0)) continue;   // (the dear questions only for one that could win)
        m.foot = [1.2, 2.6, 4].every(q => !C.inside(ex + nx * q, ez + nz * q, 0.4)) && !sky.near(ex, ez, 1).some(q => q !== b && q.live && (sky.inside(q, ex + nx * 1.2, ez + nz * 1.2) || sky.inside(q, x, z) && sky.topAt(q, x, z) > h + 0.3)); if (!m.foot) continue;
        o.set(from.x, 1.7, from.z); v.set(x, h + 1.3, z).sub(o); const far = v.length(); m.seen = !sky.ray(o, v.multiplyScalar(1 / far), far - 0.4);
        const s = roofScore(m, LIM); if (s > (best ? best.s : 0)) best = { x, y: h, z, foot: [ex + nx * 2, ez + nz * 2], open: [ex + nx * 15, ez + nz * 15], b, name: b.name || '', s, d, seen: m.seen };
      }
    }
  }
  return best;
}
