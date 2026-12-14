// Weld the hand-built landmarks: same triangles, same materials, same draw order, far less vertex work.
//
// Landmarks are built as non-indexed triangles (every triangle has its own three corners): ~4 million vertices, which
// the GPU transforms again in every pass (camera, shadow cascades). Measured, that vertex work, not pixel fill or draw
// calls, was most of their cost. Here identical vertices (bit-for-bit the same position, normal, uv, colour, window
// tags...) become one and the triangles are indexed, in their original order. Nothing visible changes (flat-shaded
// boxes still keep a vertex per face corner); ~45% fewer vertices to transform.
//
// (Merging landmarks across materials was tried too: it saved draw calls but not time on the GPUs measured, and it
// changes which of two flush surfaces, such as glass set in a wall, wins far away. Not worth it.)
import * as THREE from 'three';
import { retire, freeScratch } from './retire.js';

// attrs: [{ array, itemSize }] all n vertices long. Returns { index (one entry per input vertex: its new id), keep
// (the input vertex each new id copies), count }.
function weldIndex(attrs, n) {
  // compare 4-byte words wherever a vertex's bytes allow it (packed 4-byte normals too, pack.js): one word per Int8x4
  const words = attrs.map(a => {
    const bpv = a.itemSize * a.array.BYTES_PER_ELEMENT;
    return bpv % 4 === 0 && a.array.byteOffset % 4 === 0 ? { w: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength / 4), s: bpv / 4 } : { w: a.array, s: a.itemSize };
  });
  let size = 1; while (size < n * 2) size <<= 1;
  const table = new Int32Array(size).fill(-1), mask = size - 1;
  const index = new Uint32Array(n), keep = new Int32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let a = 0; a < words.length; a++) { const { w, s } = words[a]; for (let k = 0, o = i * s; k < s; k++) h = Math.imul(h ^ w[o + k], 16777619); }
    h ^= h >>> 15; let slot = h & mask;
    for (;;) {
      const t = table[slot];
      if (t < 0) { table[slot] = m; keep[m] = i; index[i] = m++; break; }
      const j = keep[t]; let same = true;
      for (let a = 0; a < words.length && same; a++) { const { w, s } = words[a]; for (let k = 0; k < s; k++) if (w[j * s + k] !== w[i * s + k]) { same = false; break; } }
      if (same) { index[i] = t; break; }
      slot = (slot + 1) & mask;
    }
  }
  freeScratch(table);
  return { index, keep: keep.subarray(0, m), count: m };
}

// weld a non-indexed geometry in place (every attribute kept). Returns the number of vertices saved.
export function weldGeometry(g) {
  if (!g || g.index || !g.attributes.position || Object.keys(g.morphAttributes).length) return 0;
  const names = Object.keys(g.attributes), n = g.attributes.position.count;
  if (n < 6 || names.some(k => g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].count !== n || ![1, 2, 4].includes(g.attributes[k].array.BYTES_PER_ELEMENT))) return 0;
  const { index, keep, count } = weldIndex(names.map(k => g.attributes[k]), n);
  if (count > n * 0.85) return 0;                                                 // not worth an index
  for (const k of names) {
    const a = g.attributes[k], s = a.itemSize, src = a.array, out = new src.constructor(count * s);
    for (let j = 0; j < count; j++) { const i = keep[j] * s; for (let c = 0; c < s; c++) out[j * s + c] = src[i + c]; }
    const na = new THREE.BufferAttribute(out, s, a.normalized); na.usage = a.usage; g.setAttribute(k, na);
    retire(a);   // the unwelded copy (retire.js)
  }
  const small = count < 65536;
  g.setIndex(new THREE.BufferAttribute(small ? Uint16Array.from(index) : index, 1));
  freeScratch(keep, small ? index : null);
  return n - count;
}

// every static landmark mesh (animated ones keep their data in userData, e.g. Grasp's fins: left alone)
export function weldLandmarks(list) {
  const t0 = performance.now(), done = new Set();
  let before = 0, saved = 0, meshes = 0;
  for (const l of list) {
    if (!l.object) continue;
    l.object.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || done.has(o.geometry)) return;
      if (o.userData && Object.keys(o.userData).length) return;
      done.add(o.geometry); before += o.geometry.attributes.position ? o.geometry.attributes.position.count : 0;
      const s = weldGeometry(o.geometry); if (s) { saved += s; meshes++; }
    });
  }
  return { meshes, verts: before, saved, ms: Math.round(performance.now() - t0) };
}
