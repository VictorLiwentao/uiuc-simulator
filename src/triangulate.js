// A polygon with holes into triangles, for what also runs in a background thread (ground-worker.js: no three.js there).
// The same as three.js's ShapeUtils, to the last triangle: its own ear cutter, on flat lists instead of Vector2s.
import { Earcut } from '../node_modules/three/src/extras/Earcut.js';

export const signedArea = (r) => { let a = 0; for (let p = r.length - 1, q = 0; q < r.length; p = q++) a += r[p][0] * r[q][1] - r[q][0] * r[p][1]; return a * 0.5; };
// outer, holes: rings of [x, z]. A ring's last point is left out if it repeats the first. The outer ring is turned
// counter-clockwise first. Returns { all: every corner, tris: [a, b, c, ...] numbers into it } (throws on hopeless input)
export function triangulate(outer, holes) {
  if (signedArea(outer) < 0) outer.reverse();
  const flat = [], starts = [], all = [];
  const add = (r) => { const n = r.length; if (n > 2 && r[n - 1][0] === r[0][0] && r[n - 1][1] === r[0][1]) r.pop(); for (const p of r) { flat.push(p[0], p[1]); all.push(p); } };
  add(outer); for (const h of holes) { starts.push(all.length); add(h); }
  return { all, tris: Earcut.triangulate(flat, starts) };
}
