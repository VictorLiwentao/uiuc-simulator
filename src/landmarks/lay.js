// Landmark paving on the relief. The graphics card lifts every vertex onto the land (terrain.js), so a forecourt drawn
// as a few big faces hung straight between its corners: lawn and the map's walks came up through it in patches, or it
// stood clear of them. Once a landmark is built, every flat face it has at the level of the ground (1 to 20 cm up,
// facing up) is cut along the folds of the drawn ground (ground.js drape) and lifted by however far that grid stands
// over the land, as the streets, walks and areas are; what stood level with a face's corner (the side of a slab) goes
// up with it. Small faces are only lifted.
// A face within 6 mm of the walks' height fights with them wherever it meets one: from there up to the next layer all go
// one step up (layers.js: the ribbon band is full), which keeps what a module lays on its own paving above it; one at
// the height of the pavements by the shops goes just under them.
import { drape, gridH } from '../ground.js';
import { GROUND, RIBBON } from '../layers.js';
import { lieFlat } from '../terrain.js';

const LOW = 0.012, HIGH = 0.2, TOL = 0.004, BAND0 = RIBBON.footway - 0.006, BAND1 = GROUND.over - 0.0065;
const step = (y) => (y > BAND0 && y < BAND1 ? GROUND.step : y > RIBBON.apron - 0.006 && y <= BAND0 ? -0.004 : 0);
// The loops over every triangle and vertex of a landmark (millions), as plain functions: inside the generator below a
// browser runs them several times slower.
// the flat faces at the level of the ground among triangles t0 to t1
function flatFaces(P, I, t0, t1, ty, out) {
  for (let t = t0; t < t1; t += 3) {
    const a = I ? I[t] : t, y = P[3 * a + 1] + ty; if (!(y > LOW && y < HIGH)) continue;
    const b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2; if (Math.abs(P[3 * b + 1] + ty - y) > 0.003 || Math.abs(P[3 * c + 1] + ty - y) > 0.003) continue;
    if ((P[3 * b + 2] - P[3 * a + 2]) * (P[3 * c] - P[3 * a]) - (P[3 * b] - P[3 * a]) * (P[3 * c + 2] - P[3 * a + 2]) <= 1e-6) continue;   // (facing down, or nothing)
    out.push(t);
  }
}
// the vertices at that level among i0 to i1
function lowOnes(P, i0, i1, ty, out) { for (let i = i0; i < i1; i++) { const y = P[3 * i + 1] + ty; if (y > LOW && y < HIGH) out.push(i); } }

export function layOnGround(THREE, root, TR) { const it = laySteps(THREE, root, TR); let q = it.next(); while (!q.done) q = it.next(); return q.value; }
// (the same, pausing between meshes and now and then within one: landmarks/index.js builds in play)
export function* laySteps(THREE, root, TR) {
  if (!TR || !TR.k) return 0;
  let made = 0; const k = TR.k, uses = new Map(), up = (x, z) => Math.max(0, gridH(TR, x, z) - TR.height(x, z)) * k;
  const todo = []; root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry.attributes.position && !Array.isArray(o.material)) { todo.push(o); uses.set(o.geometry, (uses.get(o.geometry) || 0) + 1); } });
  for (const o of todo) {
    yield;
    // ground paint with a slope-scaled offset of its own: by the streets' rule (terrain.js lieFlat)
    const mt = o.material;
    if (mt.polygonOffset && mt.polygonOffsetFactor < 0) { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); if (b.max.y + o.matrixWorld.elements[13] < 0.5) lieFlat(mt, mt.polygonOffsetUnits); }
    let g = o.geometry, pos = g.attributes.position, P = pos.array; const I = g.index && g.index.array, e = o.matrixWorld.elements;
    if (pos.isInterleavedBufferAttribute || pos.itemSize !== 3 || Math.abs(e[1]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[9]) + Math.abs(e[5] - 1) > 1e-6 || Object.keys(g.morphAttributes).length || g.groups.length > 1) continue;
    const n = I ? I.length : pos.count, ty = e[13], flat = [], corners = new Set();
    const X = (i) => e[0] * P[3 * i] + e[8] * P[3 * i + 2] + e[12], Z = (i) => e[2] * P[3 * i] + e[10] * P[3 * i + 2] + e[14];
    const key = (i) => (Math.round(P[3 * i] * 50) + 262144) * 524288 * 256 + (Math.round(P[3 * i + 2] * 50) + 262144) * 256 + Math.round(P[3 * i + 1] * 1000 + ty * 1000);
    for (let t = 0; t < n; t += 98304) { if (t) yield; flatFaces(P, I, t, Math.min(n, t + 98304), ty, flat); }
    if (!flat.length) continue;
    for (const t of flat) for (let j = 0; j < 3; j++) corners.add(key(I ? I[t + j] : t + j));
    if (uses.get(g) > 1) { uses.set(g, uses.get(g) - 1); g = o.geometry = g.clone(); pos = g.attributes.position; P = pos.array; }   // (shared with another mesh)
    yield;
    // cut the big ones
    let cut = 0; const gone = new Set(), add = [];   // add: a vertex's three source vertices, its shares of them, x, z
    for (const t of flat) {
      if (!(++cut & 255)) yield;
      const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2, ax = X(a), az = Z(a), bx = X(b), bz = Z(b), cx = X(c), cz = Z(c);
      if (Math.max(Math.abs(bx - ax), Math.abs(cx - bx), Math.abs(ax - cx), Math.abs(bz - az), Math.abs(cz - bz), Math.abs(az - cz)) < 1.5) continue;
      const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az), out = []; drape(TR, ax, az, bx, bz, cx, cz, (q) => out.push(q), TOL, TOL * 2, true);
      if (!out.length || (out.length === 1 && out[0].length === 6)) continue;
      gone.add(t);
      for (const q of out) for (let i = 4; i < q.length; i += 2) {
        if (Math.abs((q[i - 2] - q[0]) * (q[i + 1] - q[1]) - (q[i] - q[0]) * (q[i - 1] - q[1])) < 1e-4) continue;
        for (const j of [0, i - 2, i]) { const x = q[j], z = q[j + 1], v = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D; add.push(a, b, c, 1 - v - w, v, w, x, z); }
      }
    }
    yield;
    // lift: every vertex at a flat face's corner, in place
    flat.lift = []; const low = []; for (let i = 0; i < pos.count; i += 65536) { if (i) yield; lowOnes(P, i, Math.min(pos.count, i + 65536), ty, low); }
    for (let h = 0; h < low.length; h++) { if ((h & 4095) === 4095) yield; const i = low[h]; if (corners.has(key(i))) flat.lift.push(i, up(X(i), Z(i)) + step(P[3 * i + 1] + ty)); }
    const m = add.length / 8;
    if (gone.size) {
      const keep = I ? pos.count : pos.count - gone.size * 3, src = I ? null : new Uint32Array(keep);
      if (!I) for (let t = 0, w = 0; t < n; t += 3) if (!gone.has(t)) { src[w++] = t; src[w++] = t + 1; src[w++] = t + 2; }
      const lifted = new Float32Array(pos.count); for (let i = 0; i < flat.lift.length; i += 2) lifted[flat.lift[i]] = flat.lift[i + 1];
      for (const [name, A] of Object.entries(g.attributes)) {
        yield; const S = A.itemSize, F = A.array, N = new F.constructor((keep + m) * S);
        if (I) N.set(F); else for (let i = 0; i < keep; i++) for (let s = 0; s < S; s++) N[i * S + s] = F[src[i] * S + s];
        for (let i = 0; i < m; i++) for (let s = 0, r = 8 * i; s < S; s++) N[(keep + i) * S + s] = F[add[r] * S + s] * add[r + 3] + F[add[r + 1] * S + s] * add[r + 4] + F[add[r + 2] * S + s] * add[r + 5];
        if (name === 'position') {
          for (let i = 0; i < keep; i++) N[3 * i + 1] += lifted[I ? i : src[i]];
          for (let i = 0; i < m; i++) { const j = 3 * (keep + i) + 1; N[j] += up(add[8 * i + 6], add[8 * i + 7]) + step(N[j] + ty); }
        }
        g.setAttribute(name, new THREE.BufferAttribute(N, S, A.normalized));
      }
      if (I) { const J = []; for (let t = 0; t < n; t += 3) if (!gone.has(t)) J.push(I[t], I[t + 1], I[t + 2]); for (let i = 0; i < m; i++) J.push(keep + i); g.setIndex(J); }
      if (g.groups.length) { g.clearGroups(); }
      made += m / 3 - gone.size;
    } else for (let i = 0; i < flat.lift.length; i += 2) P[3 * flat.lift[i] + 1] += flat.lift[i + 1];
    g.boundingBox = null; g.boundingSphere = null;
  }
  return made;
}
