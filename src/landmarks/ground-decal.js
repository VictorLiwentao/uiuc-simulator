// Flat things painted on the ground (an infield, a warning track, play-yard surfacing) collected into one mesh whose
// material is pulled toward the camera like the game's own ground meshes. The game's area mesh (pitches,
// playgrounds, plazas) is drawn with polygonOffset -1/-2, which past ~30 m at a low view angle outweighs a few
// centimetres of height and lets the area show through anything laid a little above it. Matching the roads'
// -2/-4 makes height alone decide, as downtown-south.js and the street modules do. One extra draw call per caller.
import * as THREE from 'three';

export function makeDecals(kit) {
  const T = new Map();
  const V2 = THREE.Vector2;
  const tri = (c, a, b, d) => {
    let L = T.get(c); if (!L) T.set(c, L = []);
    // face up
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - a[0], vz = d[2] - a[2];
    if (uz * vx - ux * vz < 0) L.push(...a, ...d, ...b); else L.push(...a, ...b, ...d);
  };
  // a flat polygon [[x, z]...] at height y, with holes; big triangles are cut to <= maxE metres so the terrain lift
  // (done per vertex in the shaders) bends them with the land
  function poly(c, ring, y, holes = [], maxE = 3) {
    const outer = ring.map(([x, z]) => new V2(x, z));
    const hs = holes.map(h => h.map(([x, z]) => new V2(x, z)));
    const all = outer.concat(...hs);
    // longest-edge bisection: a long sliver from the triangulator costs a few cuts, not a quadtree of them
    const emit = (p, q, r, k) => {
      const a = p.distanceTo(q), b = q.distanceTo(r), e = r.distanceTo(p), m = Math.max(a, b, e);
      if (m <= maxE || k > 14) { tri(c, [p.x, y, p.y], [q.x, y, q.y], [r.x, y, r.y]); return; }
      if (m === a) { const s = p.clone().add(q).multiplyScalar(0.5); emit(p, s, r, k + 1); emit(s, q, r, k + 1); }
      else if (m === b) { const s = q.clone().add(r).multiplyScalar(0.5); emit(q, s, p, k + 1); emit(s, r, p, k + 1); }
      else { const s = r.clone().add(p).multiplyScalar(0.5); emit(r, s, q, k + 1); emit(s, p, q, k + 1); }
    };
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outer, hs)) emit(all[i], all[j], all[k], 0);
  }
  // a painted strip from p to q ([x, z]), w wide, in pieces of <= 4 m
  function line(c, p, q, w, y) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1e-3) return;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, n = Math.max(1, Math.ceil(L / 4)), ox = -uz * w / 2, oz = ux * w / 2;
    for (let i = 0; i < n; i++) {
      const s0 = L * i / n, s1 = L * (i + 1) / n, a = [p[0] + ux * s0, p[1] + uz * s0], b = [p[0] + ux * s1, p[1] + uz * s1];
      tri(c, [a[0] - ox, y, a[1] - oz], [b[0] - ox, y, b[1] - oz], [b[0] + ox, y, b[1] + oz]);
      tri(c, [a[0] - ox, y, a[1] - oz], [b[0] + ox, y, b[1] + oz], [a[0] + ox, y, a[1] + oz]);
    }
  }
  function disc(c, x, z, r, y, seg = 18) { const ring = []; for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2; ring.push([x + Math.cos(t) * r, z + Math.sin(t) * r]); } poly(c, ring, y, [], 2.5); }
  let tris = 0;
  function mesh(name) {
    const gs = [];
    for (const [c, L] of T) {
      if (!L.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
      const n = new Float32Array(L.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      kit.tint(g, c); gs.push(g); tris += L.length / 9;
    }
    T.clear();
    if (!gs.length) return null;
    const m = kit.material({ color: '#ffffff', kind: 2, rough: 0.92, vertexColors: true, decal: name });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const out = kit.merge(gs, m, { shadow: false }); out.castShadow = false; out.receiveShadow = true; out.name = name;
    return out;
  }
  return { tri, poly, line, disc, mesh, get tris() { return tris; } };
}
