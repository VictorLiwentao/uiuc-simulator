// Pool the static meshes' vertex data into shared buffers.
//
// Every attribute of every mesh becomes a WebGL buffer of its own, and on Apple's browsers each buffer is its own
// allocation, rounded up to whole 16 KB pages. The campus had ~13,800 of them, most a few KB: ~460 MB of graphics memory
// on an iPhone for ~300 MB of vertices, and a phone's browser is killed past its memory limit.
//
// Here meshes whose geometry has the same vertex layout share one set of buffers (up to 65,535 vertices, so 16-bit
// indices still do). Each mesh keeps a small geometry of its own that names its slice of the shared index (drawRange),
// its own bounds, transform, material and draw order: the same draws, in the same order, from far fewer, fuller buffers.
// Raycasts still work (three.js honours drawRange). Anything a module drives at runtime is left alone: meshes with
// userData, instanced and skinned meshes, dynamic or interleaved attributes, morphs, groups, multi-material meshes.
const MAXV = 65535;           // vertices per indexed pool (16-bit indices)
const MAXV_FLAT = 1 << 18;    // vertices per non-indexed pool
const BIG = 1 << 20;          // a geometry this big (bytes) is already a full buffer: leave it as it is
// a pooled geometry's dispose: its buffers are shared, so disposing one member must not delete them under the others.
// Made out here, not in poolMeshes: a function made in there keeps that pass's whole scope alive (the scene-wide `users`
// map with every mesh and material of that moment) for as long as the geometry lives, and with a pass for every batch
// of landmarks streamed in, that held on to ~70 MB of meshes long since replaced.
const keepShared = function () {};

// A geometry of its own over another's buffers: the same attribute and index objects, so nothing is copied or uploaded
// twice. three.js keeps one vertex-array state per geometry, but instanced meshes bring their own instance matrices: when
// several instanced meshes draw one geometry, each draw of the next sets the vertex arrays up again (~500 attribute
// set-ups a frame at Green St, from the lamp posts and door kits). Each with a view of its own keeps its own state.
// Disposing a view lets nothing go (the buffers are the source's).
export function geometryView(T, g) {
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (!g.boundingBox) g.computeBoundingBox();
  const v = new T.BufferGeometry();
  for (const k in g.attributes) v.setAttribute(k, g.attributes[k]);
  if (g.index) v.setIndex(g.index);
  for (const gr of g.groups) v.addGroup(gr.start, gr.count, gr.materialIndex);
  v.setDrawRange(g.drawRange.start, g.drawRange.count);
  v.morphAttributes = g.morphAttributes; v.morphTargetsRelative = g.morphTargetsRelative;
  v.boundingSphere = g.boundingSphere; v.boundingBox = g.boundingBox;
  v.name = g.name; v.userData = g.userData;
  v.dispose = keepShared;
  return v;
}

const plainAttr = (T, a) => a && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.usage === T.StaticDrawUsage &&
  a.onUploadCallback === T.BufferAttribute.prototype.onUploadCallback && a.array && a.array.length === a.count * a.itemSize && !a.updateRanges?.length;

function layoutOf(T, g) {
  if (g.groups.length || Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return null;
  const names = Object.keys(g.attributes).sort();
  if (!names.includes('position')) return null;
  const n = g.attributes.position.count;
  if (!n) return null;
  let bytes = 0;
  for (const k of names) { const a = g.attributes[k]; if (!plainAttr(T, a) || a.count !== n) return null; bytes += a.array.byteLength; }
  if (g.index) { if (!plainAttr(T, g.index) || n > MAXV) return null; bytes += g.index.array.byteLength; }
  if (bytes >= BIG) return null;
  return (g.index ? 'I|' : 'F|') + names.map(k => { const a = g.attributes[k]; return `${k}:${a.itemSize}:${a.array.constructor.name}:${a.normalized ? 1 : 0}`; }).join('|');
}

// roots: objects whose static meshes may share buffers with each other. Returns stats.
export function poolMeshes(T, roots, scene) {
  const t0 = performance.now();
  // who uses each geometry, scene-wide: a geometry is pooled only if every mesh drawing it qualifies
  const users = new Map();
  scene.traverse(o => { if (o.geometry) { let u = users.get(o.geometry); if (!u) users.set(o.geometry, u = []); u.push(o); } });
  // how many attributes in the scene view each buffer: a source buffer only this geometry uses can be let go at once
  const owners = new Map();
  for (const g of users.keys()) for (const a of [...Object.values(g.attributes), g.index]) { const B = a && a.array && a.array.buffer; if (B) owners.set(B, (owners.get(B) || 0) + 1); }
  const inRoots = new Set();
  for (const r of roots) if (r) r.traverse(o => inRoots.add(o));
  const ok = (o) => inRoots.has(o) && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && !Array.isArray(o.material) &&
    !(o.userData && Object.keys(o.userData).length) && !(o.geometry.userData && o.geometry.userData.noPool);
  const byLayout = new Map(), seen = new Set();
  for (const r of roots) if (r) r.traverse(o => {
    const g = o.geometry; if (!g || seen.has(g) || !o.isMesh) return; seen.add(g);
    if (!users.get(g).every(ok)) return;
    const key = layoutOf(T, g); if (!key) return;
    let l = byLayout.get(key); if (!l) byLayout.set(key, l = []); l.push(g);
  });
  const st = { pools: 0, members: 0, buffersBefore: 0, buffersAfter: 0, freedMB: 0, ms: 0 };
  // let a copied source go now rather than at the next full collection, which may be minutes away; only when this one
  // attribute views the buffer (an attribute two geometries share is still to be copied for the other)
  const free = (a) => {
    const arr = a.array, B = arr.buffer;
    if (owners.get(B) !== 1) return;
    a.array = new arr.constructor(0);
    if (arr.byteOffset === 0 && arr.byteLength === B.byteLength && typeof B.transfer === 'function' && !B.detached) {
      try { st.freedMB += B.byteLength / 1e6; B.transfer(0); } catch (e) { /* left to the collector */ }
    }
  };
  for (const [key, list] of byLayout) {
    const indexed = key[0] === 'I', cap = indexed ? MAXV : MAXV_FLAT;
    // fill pools in scene order (neighbours share buffers)
    const pools = []; let cur = null;
    for (const g of list) {
      const n = g.attributes.position.count;
      if (!cur || cur.v + n > cap) pools.push(cur = { gs: [], v: 0, i: 0 });
      cur.gs.push(g); cur.v += n; cur.i += indexed ? g.index.count : 0;
    }
    for (const p of pools) {
      if (p.gs.length < 2) continue;
      const g0 = p.gs[0], names = Object.keys(g0.attributes);
      const shared = {};
      for (const k of names) { const a = g0.attributes[k]; shared[k] = new T.BufferAttribute(new a.array.constructor(p.v * a.itemSize), a.itemSize, a.normalized); }
      const index = indexed ? new T.BufferAttribute(new Uint16Array(p.i), 1) : null;
      let v = 0, i = 0;
      for (const g of p.gs) {
        const n = g.attributes.position.count;
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (!g.boundingBox) g.computeBoundingBox();
        for (const k of names) shared[k].array.set(g.attributes[k].array, v * shared[k].itemSize);
        const ng = new T.BufferGeometry();
        for (const k of names) ng.setAttribute(k, shared[k]);
        if (indexed) {
          const src = g.index.array, dst = index.array, m = g.index.count;
          for (let j = 0; j < m; j++) dst[i + j] = src[j] + v;
          ng.setIndex(index); ng.setDrawRange(i, m); i += m;
        } else ng.setDrawRange(v, n);
        ng.boundingSphere = g.boundingSphere; ng.boundingBox = g.boundingBox;
        ng.name = g.name; ng.userData = g.userData;
        ng.dispose = keepShared;
        for (const o of users.get(g)) o.geometry = ng;
        st.buffersBefore += names.length + (indexed ? 1 : 0);
        for (const k of names) free(g.attributes[k]);
        if (indexed) free(g.index);
        v += n; st.members++;
      }
      st.pools++; st.buffersAfter += names.length + (indexed ? 1 : 0);
    }
  }
  st.freedMB = +st.freedMB.toFixed(1); st.ms = +(performance.now() - t0).toFixed(1);
  return st;
}
