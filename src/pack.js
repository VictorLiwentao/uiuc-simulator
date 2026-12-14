// Repack the static landmark geometry before it first goes to the GPU: the same picture from far fewer bytes.
//
// Landmark meshes come out of the kit as plain Float32 attributes: a 12-byte normal and an 8-byte uv on every vertex,
// and WebGL uploads every attribute a geometry has, read or not (three's WebGLGeometries.update). But
//   - the landmark shader never reads the uv (its surface patterns are world-space, materials.js), so a geometry whose
//     materials have no texture loses it;
//   - a normal needs no more than 4 signed bytes (0.45 degrees at worst; three.js renormalises it). It is padded to 4
//     components so the vertex stream keeps a 4-byte stride: Metal (ANGLE on Mac and iOS) reads such a stream in
//     place, but converts a 3-byte stride into a second, padded copy of the buffer.
// Glass keeps its float normals: its night windows seed each wall from floor(dot(world xz, normal xz)) (materials.js),
// about 1.5 km from the origin, and even a 16-bit normal moves that seed and lights a different window. A material with
// its own shader code keeps every attribute and gets 16-bit normals. Positions, indices and colours are never touched:
// the roof map bake, raycasts, bounding volumes, splitting, window tagging and the grass mask read them.
// Meshes a module drives (userData set), instanced, skinned and morphing meshes, and any attribute that is dynamic,
// interleaved or has its own upload callback are left exactly as they are (the same rules as main.js
// releaseLandmarkArrays). ?nopack in the URL turns all of this off.
import * as THREE from 'three';
import { retire } from './retire.js';
import { landmarkFQ } from './materials.js';

// a landmark material (materials.js landmarkMaterial) whose shader is known: reads position, normal, colour (with
// vertexColors), aWin, aRoom only when window rooms are compiled in (FQ >= 1), and uv only if someone gave it a texture
const isLandmarkMat = (m) => !!(m && m.isMeshStandardMaterial && m.userData && m.userData.kind !== undefined && m.defaultAttributeValues && m.defaultAttributeValues.aWin);
const hasTexture = (m) => { for (const k in m) { if (k === 'envMap') continue; const v = m[k]; if (v && v.isTexture) return true; } return false; };
const ownCode = (m) => m.isShaderMaterial || !!m.__tObc || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
// which droppable attributes a material reads; null = its own shader code might read anything: keep them all
function reads(m) {
  if (!m || !m.isMaterial) return null;
  if (isLandmarkMat(m)) return { uv: hasTexture(m), aRoom: landmarkFQ() >= 1 };
  if (ownCode(m)) return null;
  return { uv: hasTexture(m), aRoom: true };                                      // a stock three.js material
}

const plain = (a) => !!a && !a.isInterleavedBufferAttribute && a.usage !== THREE.DynamicDrawUsage && a.onUploadCallback === THREE.BufferAttribute.prototype.onUploadCallback;
const bytesOf = (g) => { let s = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) { const a = g.attributes[k]; s += (a.isInterleavedBufferAttribute ? a.data.array : a.array).byteLength; } return s; };

function packNormal(a, wide) {
  const n = a.count, s = a.array, M = wide ? 32767 : 127, out = wide ? new Int16Array(n * 4) : new Int8Array(n * 4);
  for (let i = 0, j = 0; i < n * 3; i += 3, j += 4) {
    const x = s[i], y = s[i + 1], z = s[i + 2], k = M / (Math.sqrt(x * x + y * y + z * z) || 1);
    out[j] = Math.round(x * k); out[j + 1] = Math.round(y * k); out[j + 2] = Math.round(z * k);
  }
  const b = new THREE.BufferAttribute(out, 4, true); b.usage = a.usage; b.name = a.name;
  return b;
}

// One geometry, in place. mats: every material that draws it.
export function packGeometry(g, mats) {
  const A = g.attributes, before = bytesOf(g), r = mats.map(reads), known = r.every(Boolean), any = (k) => r.some(x => x && x[k]);
  if (known) {
    for (const k of ['uv', 'aRoom']) if (A[k] && plain(A[k]) && !any(k)) { g.deleteAttribute(k); (g.userData.packDropped || (g.userData.packDropped = [])).push(k); }
  }
  const glass = mats.some(m => isLandmarkMat(m) && m.userData.kind === 4), N = A.normal;
  if (!glass && plain(N) && N.array instanceof Float32Array && N.itemSize === 3 && !N.normalized) g.setAttribute('normal', packNormal(N, !known));
  return { before, after: bytesOf(g) };
}

// Which geometries may be packed, and with which materials. A geometry with any user we leave alone maps to null.
export function planPack(list) {
  const users = new Map();
  for (const l of list) {
    if (!l || !l.object) continue;
    l.object.traverse(o => {
      const g = o.geometry; if (!g || !g.isBufferGeometry) return;
      const skip = !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || (o.userData && Object.keys(o.userData).length) || Object.keys(g.morphAttributes).length;
      if (skip || users.get(g) === null) { users.set(g, null); return; }
      let ms = users.get(g); if (!ms) users.set(g, ms = []);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) ms.push(m);
      if (o.customDepthMaterial) ms.push(o.customDepthMaterial);
      if (o.customDistanceMaterial) ms.push(o.customDistanceMaterial);
    });
  }
  return users;
}

// Pack every planned geometry under one landmark's object (landmarks/index.js calls it as each module is built, before
// the next one grows the heap). Returns byte counts.
export function packObject(root, plan) {
  const out = { geos: 0, before: 0, after: 0 };
  const done = plan.done || (plan.done = new Set());
  root.traverse(o => {
    const g = o.geometry, ms = g && plan.get(g);
    if (!ms || done.has(g)) return;
    done.add(g);
    const s = packGeometry(g, ms); out.geos++; out.before += s.before; out.after += s.after;
  });
  return out;
}

// Colours and indices, once nothing on the CPU reads the colours any more (main.js calls this after the grass mask, the
// last reader, and before the first upload). A landmark colour is three floats (12 bytes a vertex, ~90 MB over the
// campus); it becomes four bytes holding the square root of each channel, and the landmark shader squares it back
// (materials.js: a 4-component colour is how the shader knows). Square roots keep the dark end fine: the darkest step
// is 1/65025 instead of 1/255, so near-black glass and slate keep their exact tone. Only geometry drawn by landmark
// materials alone, with every channel in 0..1; anything else keeps its floats. An index whose vertices all fit in 16
// bits drops to 2 bytes an entry.
export function packColors(list) {
  const plan = planPack(list), out = { colours: 0, cBefore: 0, cAfter: 0, idx: 0, iSaved: 0 };
  for (const [g, ms] of plan) {
    if (!ms) continue;
    const C = g.attributes.color;
    if (C && plain(C) && C.array instanceof Float32Array && C.itemSize === 3 && !C.normalized && ms.length && ms.every(m => isLandmarkMat(m) && m.vertexColors)) {
      const s = C.array, n = C.count; let ok = true;
      for (let i = 0; i < n * 3; i++) { const v = s[i]; if (!(v >= 0 && v <= 1.0001)) { ok = false; break; } }
      if (ok) {
        const o = new Uint8Array(n * 4);
        for (let i = 0, j = 0; i < n * 3; i += 3, j += 4) { o[j] = Math.round(Math.sqrt(Math.min(1, s[i])) * 255); o[j + 1] = Math.round(Math.sqrt(Math.min(1, s[i + 1])) * 255); o[j + 2] = Math.round(Math.sqrt(Math.min(1, s[i + 2])) * 255); o[j + 3] = 255; }
        const b = new THREE.BufferAttribute(o, 4, true); b.usage = C.usage; b.name = C.name;
        out.colours++; out.cBefore += s.byteLength; out.cAfter += o.byteLength;
        g.setAttribute('color', b);
        retire(C);   // the float copy (retire.js)
      }
    }
    const I = g.index;
    if (I && plain(I) && I.array instanceof Uint32Array && g.attributes.position && g.attributes.position.count <= 65536) {
      const a = I.array; let mx = 0; for (let i = 0; i < a.length; i++) if (a[i] > mx) mx = a[i];
      if (mx < 65535) { const b = new THREE.BufferAttribute(new Uint16Array(a), 1); b.usage = I.usage; g.setIndex(b); out.idx++; out.iSaved += a.byteLength / 2; }
    }
  }
  return out;
}

// Each module is judged by its own meshes. Once the scene is built, report any geometry that lost an attribute some
// user's material reads (none today: no landmark geometry is shared between modules). Returns the number of
// offending (mesh, material, attribute) triples.
export function checkPacked(roots) {
  const bad = [];
  for (const root of roots) root.traverse(o => {
    const g = o.geometry, gone = g && g.userData.packDropped; if (!gone) return;
    for (const m of [].concat(o.material, o.customDepthMaterial || [], o.customDistanceMaterial || [])) {
      const r = reads(m); for (const k of gone) if (!r || r[k]) bad.push(`${o.name || g.name || g.uuid}: ${k} (${m ? m.type : 'no material'})`);
    }
  });
  if (bad.length) console.error('pack.js: dropped an attribute that a material reads; run with ?nopack and fix planPack', bad.slice(0, 8));
  return bad.length;
}
