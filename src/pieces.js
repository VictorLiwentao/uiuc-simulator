// A large flat shape (the lawn's grids, the streets) in pieces that can be left out one by one: the same corners in the
// same buffers, the triangles put in order by the square their middle is in, and a view of its own for each square
// (drawRange). What is behind the player or behind a building (occlude.js) is then not drawn, and nothing about what is
// drawn changes. Within a square the triangles keep their order.
import * as THREE from 'three';
import { geometryView } from './pool.js';

const RELIEF = 25;   // (the land lifts everything as it is drawn: how far a piece may stand from where its corners say)

// size: metres a square; at least `least` triangles or it stays whole. Returns [{ geo, x0, z0, x1, z1 }].
export function pieces(geo, size, least = 0) {
  const P = geo.attributes.position.array, I = geo.index.array, n = geo.index.count, S = 3 * size, by = new Map(), key = new Int32Array(n / 3); let nk = 0;
  for (let t = 0; t < n; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, k = Math.floor((P[a] + P[b] + P[c]) / S) * 65536 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / S);
    let e = by.get(k); if (!e) by.set(k, e = { i: nk++, n: 0, at: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }); e.n += 3; key[t / 3] = e.i;
    for (const q of [a, b, c]) { const x = P[q], y = P[q + 1], z = P[q + 2]; if (x < e.x0) e.x0 = x; if (x > e.x1) e.x1 = x; if (y < e.y0) e.y0 = y; if (y > e.y1) e.y1 = y; if (z < e.z0) e.z0 = z; if (z > e.z1) e.z1 = z; }
  }
  const L = [...by.values()]; if (n < least * 3 || L.length < 2) { let q = null; for (const e of L) q = q ? { ...q, x0: Math.min(q.x0, e.x0), x1: Math.max(q.x1, e.x1), z0: Math.min(q.z0, e.z0), z1: Math.max(q.z1, e.z1) } : { ...e }; return [{ geo, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 }]; }
  const out = new I.constructor(n); let at = 0; for (const e of L) { e.at = e.from = at; at += e.n; }
  for (let t = 0; t < n; t += 3) { const e = L[key[t / 3]]; out[e.at] = I[t]; out[e.at + 1] = I[t + 1]; out[e.at + 2] = I[t + 2]; e.at += 3; }
  geo.index.array = out; geo.index.needsUpdate = true;
  if (!geo.boundingSphere) geo.computeBoundingSphere(); if (!geo.boundingBox) geo.computeBoundingBox();
  return L.map((e) => {
    const g = geometryView(THREE, geo); g.setDrawRange(e.from, e.n);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(e.x0, e.y0, e.z0), new THREE.Vector3(e.x1, e.y1, e.z1));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += RELIEF;
    return { geo: g, x0: e.x0, z0: e.z0, x1: e.x1, z1: e.z1 };
  });
}
// the drawing order of what everything else stands on: after the walls and cars (which hide most of it, and the card then
// skips working its colour out), before the trees' see-through leaves (1, 2). Streets, paving, then the land under them.
export const LAST = { roads: 0.5, areas: 0.55, ground: 0.6 };
