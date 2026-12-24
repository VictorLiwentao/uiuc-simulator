// A large flat shape (the lawn's grids, the streets) in pieces that can be left out one by one: the same corners in the
// same buffers, the triangles put in order by the square their middle is in, and a view of its own for each square
// (drawRange). What is behind the player or behind a building (occlude.js) is then not drawn, and nothing about what is
// drawn changes. Within a square the triangles keep their order.
import * as THREE from 'three';
import { geometryView } from './pool.js';
import { order } from './cut.js';

const RELIEF = 25;   // (the land lifts everything as it is drawn: how far a piece may stand from where its corners say)

// size: metres a square; at least `least` triangles or it stays whole. Returns [{ geo, x0, z0, x1, z1 }].
export const pieces = (geo, size, least = 0) => cutUp(geo, order(geo.attributes.position.array, geo.index.array, size, least));
// the same with the order already worked out (cut.js: order)
export function cutUp(geo, { index, list }) {
  if (!index) { const [q] = list; return [{ geo, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 }]; }
  geo.index.array = index; geo.index.needsUpdate = true;
  if (!geo.boundingSphere) geo.computeBoundingSphere(); if (!geo.boundingBox) geo.computeBoundingBox();
  return list.map((e) => {
    const g = geometryView(THREE, geo); g.setDrawRange(e.from, e.n);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(e.x0, e.y0, e.z0), new THREE.Vector3(e.x1, e.y1, e.z1));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += RELIEF;
    return { geo: g, x0: e.x0, z0: e.z0, x1: e.x1, z1: e.z1 };
  });
}
// the drawing order of what everything else stands on: after the walls and cars (which hide most of it, and the card then
// skips working its colour out), before the trees' see-through leaves (1, 2). Streets, paving, then the land under them.
export const LAST = { roads: 0.5, areas: 0.55, ground: 0.6 };
