// Toolkit handed to every landmark builder. Keeps landmarks consistent and within budget.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial, PALETTE } from '../materials.js';
import { ring } from '../data.js';
import { roadIndex, roadAt } from '../surface.js';
import { gridH } from '../ground.js';
import { RIBBON, ROAD_LIFT } from '../layers.js';

// three.js's ExtrudeGeometry turns a shape's holes round only when it has to turn the outline itself: an outline that
// already runs clockwise (every map footprint does, as (x, -z)) keeps holes that run the same way, and their walls then
// face into the solid, culled when seen from the hole. Parapets and roof rims made as a ring with an inset hole were
// see-through from their own roofs, and an eave ring round a wall lay in the wall's plane facing out, flickering on it.
// Hand it holes that always run against the outline (what it does itself whenever it turns the outline).
const extract0 = THREE.Shape.prototype.extractPoints;
if (!extract0.turnsHoles) {
  const extract = function (divisions) {
    const r = extract0.call(this, divisions);
    if (r.holes.length) {
      const cw = THREE.ShapeUtils.isClockWise(r.shape);
      for (const h of r.holes) if (THREE.ShapeUtils.isClockWise(h) === cw) h.reverse();
    }
    return r;
  };
  extract.turnsHoles = true;
  THREE.Shape.prototype.extractPoints = extract;
}

// Earcut (ShapeUtils.triangulateShape) can leave a vertex lying on another triangle's edge (a T-junction), e.g. where a
// row of windows shares one sill line or a grid of openings lines up on a diagonal. Float error along such an edge then
// opens hairline cracks that sparkle against the sky. Landmark walls are full of them, so shapes with holes have every
// such triangle split at the vertex (index space only: positions are untouched, winding is kept).
function splitTJunctions(P, faces) {
  const n = P.length, ord = Array.from({ length: n }, (_, i) => i).sort((i, j) => P[i].x - P[j].x), xs = ord.map(i => P[i].x);
  const lower = (v) => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < v) lo = m + 1; else hi = m; } return lo; };
  const onEdge = (ia, ib) => {
    const a = P[ia], b = P[ib], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    if (L2 < 1e-12) return -1;
    const L = Math.sqrt(L2), eps = 1e-5, y0 = Math.min(a.y, b.y) - eps, y1 = Math.max(a.y, b.y) + eps, x1 = Math.max(a.x, b.x) + eps;
    for (let s = lower(Math.min(a.x, b.x) - eps); s < n && xs[s] <= x1; s++) {
      const k = ord[s]; if (k === ia || k === ib) continue;
      const q = P[k]; if (q.y < y0 || q.y > y1) continue;
      const t = ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2;
      if (t * L > eps && (1 - t) * L > eps && Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) < eps * L) return k;
    }
    return -1;
  };
  const out = [], stack = faces.slice();
  let budget = faces.length * 6 + 64;
  while (stack.length) {
    const f = stack.pop();
    let done = false;
    for (let e = 0; e < 3 && !done && budget > 0; e++) {
      const k = onEdge(f[e], f[(e + 1) % 3]);
      if (k >= 0) { stack.push([f[e], k, f[(e + 2) % 3]], [k, f[(e + 1) % 3], f[(e + 2) % 3]]); budget--; done = true; }
    }
    if (!done) out.push(f);
  }
  return out;
}
const triangulate0 = THREE.ShapeUtils.triangulateShape;
if (!triangulate0.splitsTJ) {
  const triangulate = function (contour, holes) {
    const faces = triangulate0.call(this, contour, holes);
    return holes.length ? splitTJunctions(contour.concat(...holes), faces) : faces;
  };
  triangulate.splitsTJ = true;
  THREE.ShapeUtils.triangulateShape = triangulate;
}

// The trees and shrubs landmarks plant (main.js hands them to trees.js). Some modules read the ones planted so far as
// world._lmTrees (to keep paths and furniture clear of them); landmarks/index.js notes which do, so they are built
// after the earlier modules they overlap.
export const lmTrees = (w) => w.__lmt || (w.__lmt = []);
// the lamps landmarks hang on their walls, porches and piers (kit.lamp): lamps.js lights them after dark
export const lmLamps = (w) => w.__lml || (w.__lml = []);

// A piece merged into a mesh (kit.merge) is used up: its vertices go at once. A module's update() keeps everything its
// build made alive (a closure holds the build's whole scope), so pieces still in a module's lists stayed in memory for
// good: with the whole campus built, ~56 MB of a phone's JS memory, with the split originals (index.js; heap snapshots,
// 21 Dec 2026). No piece is merged twice, or drawn on its own as well (checked over every module; tools/geo-hash.mjs
// shows the campus unchanged).
export function spend(g) {
  if (!g || !g.isBufferGeometry) return;
  g.attributes = {}; g.morphAttributes = {}; g.index = null; g.groups = []; g.boundingBox = null; g.boundingSphere = null;
}
// The pieces merged straight into one mesh's arrays: exactly what mergeSteps' own steps make (each piece de-indexed,
// given white colours and zero uvs where it has none, its other attributes dropped, then mergeGeometries), in the same
// attribute order, without a copy of every piece on the way. Those copies were ~290 MB of short-lived arrays over a
// phone's load (allocation trace, 21 Dec 2026). Returns null for anything unusual (an interleaved, normalised or
// non-float attribute, a missing normal, morphs, counts that disagree): mergeSteps then takes its own steps.
function* mergeDirect(geos, keepColor) {
  if (!geos.length) return null;
  const plain = (a, size) => !!a && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array && !a.normalized && a.itemSize === size && a.array.length === a.count * size;
  let verts = 0;
  for (const g of geos) {
    const A = g.attributes, P = A.position, n = P ? P.count : 0;
    if (!g.isBufferGeometry || !plain(P, 3) || !plain(A.normal, 3) || A.normal.count !== n || (A.uv && (!plain(A.uv, 2) || A.uv.count !== n))) return null;
    if (keepColor && A.color && (A.color.isInterleavedBufferAttribute || A.color.count !== n || (A.color.itemSize === 3 && !plain(A.color, 3)) || A.color.itemSize < 3)) return null;
    for (const k in g.morphAttributes) if (g.morphAttributes[k] && g.morphAttributes[k].length) return null;
    if (g.index && (g.index.isInterleavedBufferAttribute || g.index.itemSize !== 1)) return null;
    verts += g.index ? g.index.array.length : n;
  }
  const names = Object.keys(geos[0].attributes).filter(k => k === 'position' || k === 'normal' || k === 'uv' || (keepColor && k === 'color'));
  if (keepColor && !names.includes('color')) names.push('color');
  if (!names.includes('uv')) names.push('uv');
  const size = (k) => (k === 'uv' ? 2 : 3), out = {};
  for (const k of names) out[k] = new Float32Array(verts * size(k));
  let v = 0;
  for (let i = 0; i < geos.length; i++) {
    const g = geos[i], A = g.attributes, ix = g.index ? g.index.array : null, cnt = ix ? ix.length : A.position.count;
    for (const k of names) {
      const s = size(k), o = out[k], a = A[k];
      if (!a) { if (k === 'color') o.fill(1, v * 3, (v + cnt) * 3); continue; }   // (a missing uv stays 0)
      if (k === 'color' && a.itemSize !== 3) { for (let j = 0, w = v * 3; j < cnt; j++) { const q = ix ? ix[j] : j; o[w++] = a.getX(q); o[w++] = a.getY(q); o[w++] = a.getZ(q); } continue; }
      const src = a.array;
      if (!ix) o.set(src, v * s);
      else for (let j = 0, w = v * s; j < cnt; j++) { const b = ix[j] * s; for (let c = 0; c < s; c++) o[w++] = src[b + c]; }
    }
    v += cnt;
    if (i % 512 === 511) yield;
  }
  yield;
  const merged = new THREE.BufferGeometry();
  for (const k of names) merged.setAttribute(k, new THREE.BufferAttribute(out[k], size(k)));
  return merged;
}
// A tree set by hand against photos can end up with its trunk on one of the map's walks: move it to the nearest spot
// beside the walk, up to 1.5 m away, else leave it. (Downtown Champaign's trees stand in pits in wide sidewalks.)
function offWalk(world, x, z) {
  const R = roadIndex(world), on = (u, v) => { const c = roadAt(R, u, v, -0.15); return c >= 0 && c !== 7; };
  if (x < -1100 || !(roadAt(R, x, z) >= 3)) return [x, z];
  for (let d = 0.3; d <= 1.5; d += 0.3) for (let a = 0; a < 12; a++) { const u = x + Math.cos(a * Math.PI / 6) * d, v = z + Math.sin(a * Math.PI / 6) * d; if (!on(u, v)) return [u, v]; }
  return [x, z];
}

export function makeKit(ctx) {
  const { world, buildings, collision } = ctx;
  if (world && !Object.getOwnPropertyDescriptor(world, '_lmTrees')) Object.defineProperty(world, '_lmTrees', { configurable: true, get: () => lmTrees(world) });
  const byId = new Map(buildings.records.map(r => [r.id, r]));
  const allById = new Map(); for (const r of buildings.records) { let a = allById.get(r.id); if (!a) allById.set(r.id, a = []); a.push(r); }
  const kit = {
    THREE, PALETTE, world,
    // material(opts): see materials.js landmarkMaterial. kind: 0 brick, 1 stone, 2 smooth, 3 siding, 4 glass, 5 metal, 6 roof tiles, 7 rock-faced stone
    material: landmarkMaterial,
    // OSM footprint in local metres ([[x,z],...], CCW), plus height and centroid
    footprint(id) { const r = byId.get(id); return r ? { outer: r.outer, holes: r.holes, h: r.h, cx: r.cx, cz: r.cz, name: r.name, parts: (allById.get(id) || []).map(q => ({ outer: q.outer, holes: q.holes, cx: q.cx, cz: q.cz })) } : null; },
    place(name) { const p = world.places.find(q => q.n === name); return p ? { x: p.c[0] / 10, z: p.c[1] / 10, poly: p.poly ? ring(p.poly) : null } : null; },
    // tint a geometry with a per-vertex colour (for materials made with vertexColors: true)
    tint(g, hex) { const c = new THREE.Color(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; },
    // merge an array of geometries (all non-indexed or all indexed) into one mesh with one material
    merge(geos, material, opt) { const it = kit.mergeSteps(geos, material, opt); let r = it.next(); while (!r.done) r = it.next(); return r.value; },
    // (the same as a generator, pausing every so many pieces while it readies them, for a build that yields)
    *mergeSteps(geos, material, { shadow = true } = {}) {
      // the usual case: written straight into the merged arrays (below); the steps after it are the same, with copies
      const direct = globalThis.__traceMerge ? null : yield* mergeDirect(geos, !!material.vertexColors);
      if (direct) {
        const m = new THREE.Mesh(direct, material);
        for (const g of geos) spend(g);
        m.castShadow = shadow; m.receiveShadow = true; return m;
      }
      const gs = [];
      for (const g of geos) { gs.push(g.index ? g.toNonIndexed() : g); if (gs.length % 512 === 0) yield; }
      // keep per-vertex colour when the material uses it (geometries without one get white)
      const keepColor = !!material.vertexColors;
      const col = g => { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); else if (g.attributes.color.itemSize !== 3) { const a = g.attributes.color, b = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) b.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); g.setAttribute('color', new THREE.BufferAttribute(b, 3)); } }, strip = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].concat(keepColor ? ['color'] : []).includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); };
      if (keepColor) for (let i = 0; i < gs.length; i++) { col(gs[i]); if (i % 512 === 511) yield; }
      for (let i = 0; i < gs.length; i++) { strip(gs[i]); if (i % 512 === 511) yield; }
      yield;
      const m = new THREE.Mesh(mergeGeometries(gs), material);
      if (globalThis.__traceMerge) globalThis.__traceMerge(m, gs);   // dev/trace.js (?trace): which source lines made which faces
      for (const g of gs) spend(g);
      for (const g of geos) spend(g);
      m.castShadow = shadow; m.receiveShadow = true; return m;
    },
    // a box from (x,z) centre, size, rotation about y; returns a geometry
    box(w, h, d, x = 0, y = 0, z = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return g.translate(x, y + h / 2, z); },
    cyl(rTop, rBot, h, x = 0, y = 0, z = 0, seg = 12, open = false) { return new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open).translate(x, y + h / 2, z); },
    // a cloth canopy (a parasol, the roof of a tent): an open cone, r across at its edge (at height y) and h tall, seen
    // from above and from below
    canopy(r, h, x = 0, y = 0, z = 0, seg = 8, turn = 0) {
      const top = new THREE.ConeGeometry(r, h, seg, 1, true), under = top.clone(), I = under.index.array, N = under.attributes.normal.array;
      for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; }
      for (let i = 0; i < N.length; i++) N[i] = -N[i];
      const g = mergeGeometries([top, under.translate(0, -0.02, 0)]); if (turn) g.rotateY(turn);
      return g.translate(x, y + h / 2, z);
    },
    // extrude a 2D ring ([[x,z]]) from y0 to y1 (walls + top cap)
    extrude(r, y0, y1, holes = []) {
      const shape = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
      for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
    },
    // inset/offset a ring by d metres (positive = outward), simple miter
    offset(r, d) {
      const n = r.length, out = [];
      let A = 0; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
      const s = A > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
        const n1 = norm([(c[1] - p[1]) * s, -(c[0] - p[0]) * s]), n2 = norm([(q[1] - c[1]) * s, -(q[0] - c[0]) * s]);
        const m = norm([n1[0] + n2[0], n1[1] + n2[1]]); const k = d / Math.max(0.3, m[0] * n2[0] + m[1] * n2[1]);
        out.push([c[0] + m[0] * k, c[1] + m[1] * k]);
      }
      return out;
    },
    // is (x, z) inside a ring?
    inside(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; },
    // A ring moved inwards by d metres, with whatever folds over itself left out: offset() with a big d turns narrow
    // parts and small steps of an outline inside out, and a dark core made that way sticks out through the walls. Keeps
    // what is at least d from the whole outline; returns the rings that are left (none where nothing is that wide).
    inset(r, d) {
      const n = r.length, S = [];
      let A = 0; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
      const s = A > 0 ? 1 : -1, E = r.map((a, i) => { const b = r[(i + 1) % n], t = norm([b[0] - a[0], b[1] - a[1]]); return { a, b, t, m: [-t[1] * s, t[0] * s] }; }).filter(e => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 0.02);
      const N = E.length, P = E.map((e, i) => {   // the corner between edge i-1 and edge i, moved in
        const p = E[(i - 1 + N) % N], c = p.m[0] * e.m[0] + p.m[1] * e.m[1], k = d / Math.max(0.02, 1 + c); return [e.a[0] + (p.m[0] + e.m[0]) * k, e.a[1] + (p.m[1] + e.m[1]) * k];
      });
      const ok = (x, z) => {
        let c = false;
        for (const { a, b } of E) {
          if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
          const ex = b[0] - a[0], ez = b[1] - a[1], f = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)));
          if (Math.hypot(x - a[0] - ex * f, z - a[1] - ez * f) < d - 0.003) return false;
        }
        return c;
      };
      for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N], v = [b[0] - a[0], b[1] - a[1]]; if (v[0] * E[i].t[0] + v[1] * E[i].t[1] > 1e-6) S.push({ a, v, at: [[0, a], [1, b]] }); }
      for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {   // cut the moved edges where they cross
        const p = S[i], q = S[j], D = p.v[0] * q.v[1] - p.v[1] * q.v[0], lie = (o, e) => { const w = e.v[0] ** 2 + e.v[1] ** 2, f = ((o[0] - e.a[0]) * e.v[0] + (o[1] - e.a[1]) * e.v[1]) / w; if (f > 0 && f < 1 && Math.hypot(e.a[0] + e.v[0] * f - o[0], e.a[1] + e.v[1] * f - o[1]) < 0.04) e.at.push([f, o]); };
        for (const [, o] of p.at.slice(0, 2)) lie(o, q); for (const [, o] of q.at.slice(0, 2)) lie(o, p);   // (two sides in one line, a bay between them)
        if (Math.abs(D) < 1e-9) continue;
        const x = q.a[0] - p.a[0], z = q.a[1] - p.a[1], f = (x * q.v[1] - z * q.v[0]) / D, g = (x * p.v[1] - z * p.v[0]) / D;
        if (f > 1e-6 && f < 1 - 1e-6 && g > 1e-6 && g < 1 - 1e-6) { const o = [p.a[0] + p.v[0] * f, p.a[1] + p.v[1] * f]; p.at.push([f, o]); q.at.push([g, o]); }
      }
      const bits = []; for (const { at } of S) { at.sort((a, b) => a[0] - b[0]); for (let k = 0; k + 1 < at.length; k++) { const a = at[k][1], b = at[k + 1][1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-3 && !bits.some(([p, q]) => Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - b[0], q[1] - b[1]) < 0.08) && ok((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) bits.push([a, b]); } }
      const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05, out = [];
      for (let k = bits.length; k > 0;) { k = 0; for (let i = bits.length - 1; i >= 0; i--) { const [a, b] = bits[i]; if (!bits.some((q, j) => j !== i && near(q[1], a)) || !bits.some((q, j) => j !== i && near(q[0], b))) { bits.splice(i, 1); k++; } } }   // (loose ends)
      while (bits.length) {   // and join up what is left
        const g = [bits.pop()];
        for (;;) { const e = g[g.length - 1][1]; let k = -1, w = 0.05; bits.forEach(([a], i) => { const l = Math.hypot(a[0] - e[0], a[1] - e[1]); if (l < w) { w = l; k = i; } }); if (k < 0) break; g.push(bits.splice(k, 1)[0]); }
        const a = g[0][0], b = g[g.length - 1][1]; if (g.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) out.push(g.map(q => q[0]));
      }
      return out;
    },
    collideCircle: (x, z, r, h) => collision.addCircle(x, z, r, h),
    // a real tree (trees.js prototypes and leaves) standing at (x, y, z), h metres tall; kind 'orn' (small ornamental),
    // 'maple', 'oak', 'locust', 'elm' or 'conifer'
    tree: (x, y, z, h, kind = 'orn') => { if (y < 0.1) [x, z] = offWalk(world, x, z); lmTrees(world).push({ x, y, z, h, kind }); collision.addCircle(x, z, 0.2, y + 3); },
    // a leafy garden shrub (real leaf cards, same lighting and wind as the trees): h tall, w across, tint an optional
    // [r, g, b] multiplier (e.g. [0.8, 0.9, 0.85] for a dark yew, [1.1, 1.08, 0.85] for a golden one). Not solid.
    shrub: (x, y, z, h, w = h * 1.2, tint = null) => { lmTrees(world).push({ x, y, z, h, kind: 'shrub', sx: w / h, tint }); },
    // the glass of a lamp the module has modelled (a lantern by a door, a globe on a pier), its middle at (x, y, z) and
    // about d metres across: after dark it glows and lights what is round it (lamps.js; no draw calls, nothing by day).
    // I: candela, 0 for a glow alone (a pair of lanterns: light from one of them is enough); d 0: light alone, no glow.
    // (In the module's own frame, like its geometry: buildOne in index.js turns them with the group it hands back.)
    hung: [],
    lamp: (x, y, z, d = 0.35, I = 26) => { kit.hung.push([x, y, z, d, I]); },
    // the light over a door the module draws: (x, z) in the wall and (nx, nz) the way it faces, in campus coordinates.
    // (lamps.js hangs one over every door the player can use as well, and leaves it out beside another lamp.)
    entrance: (x, z, nx, nz) => { lmLamps(world).push([x + nx * 1.4, 3, z + nz * 1.4, 0, 23, 1]); },
    // the ground light that picks a free-standing sign out of the dark: (x, z) the middle of its face and (nx, nz) the way
    // it faces, both in campus coordinates (what kit.collideBox takes)
    signLight: (x, z, nx, nz) => { lmLamps(world).push([x + nx * 1.4, 1.6, z + nz * 1.4, 0, 5]); },
    collideBox: (cx, cz, w, d, ang, h) => collision.addBox(cx, cz, w, d, ang, h),
    collidePoly: (r, h) => collision.addPoly(r, h),
    // The height for something drawn into a landmark's own mesh that stands at (x, z): on paving laid at y, or (no y) on the
    // map's walk or street there, or the lawn; with the fold of the relief, onto which lay.js lifts the paving itself.
    standing: (x, z, y = null) => {
      const T = ctx.terrain, r = y === null ? roadAt(roadIndex(world), x, z, 0.2) : 0, up = T && T.k ? (gridH(T, x, z) - T.height(x, z)) * T.k : 0;
      return y === null && r < 0 ? up : Math.max(0, up) + (y !== null ? y : ROAD_LIFT[r] || RIBBON.road);
    },
    // ... that blocks, but gets no contact shade at its foot (contact.js): it brings its own, or nothing stands there
    bare: (id) => { collision.polys[id].bare = true; return id; },
    // drop the map footprint's own collision for an OSM id (when its outline is a roof/canopy that people walk under);
    // then add the real walls with collidePoly/collideBox. Returns how many footprint blockers were removed.
    uncollideFootprint: (osm) => { let n = 0; collision.polys.forEach((p, id) => { if (p.rec && p.rec.id === osm && !p.removed) { collision.remove(id); n++; } }); return n; },
    // redraw where people can walk at a map footprint's foot, where the model is open there (a porch, an arch, a passage
    // under a bridge) and the outline is not: edit(ring) gets the outline's corners and returns the new ones. The roof
    // shape (rec.hf) stays as it is. Solid things in the opened part (columns, piers) need colliders of their own.
    reshapeFootprint: (osm, edit) => { for (const p of collision.polys) if (p.rec && p.rec.id === osm && !p.removed) p.outer = edit(p.outer.slice()); },
    // water: blocks walking except where a road or path runs over it (a bridge)
    collideWater: (r) => { const id = collision.addPoly(r, 0.4); collision.polys[id].water = true; return id; },
  };
  return kit;
}
const norm = ([x, z]) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
