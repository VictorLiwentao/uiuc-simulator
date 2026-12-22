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
// (the input vertex each new id copies), count }. Self-contained (no outside names): it also runs in the weld workers.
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
  return { index, keep: keep.subarray(0, m), count: m, table };
}
// the welded copies: each attribute's kept vertices, in order (self-contained too)
function weldCopy(attrs, keep, count) {
  return attrs.map(a => {
    const s = a.itemSize, src = a.array, out = new src.constructor(count * s);
    for (let j = 0; j < count; j++) { const i = keep[j] * s; for (let c = 0; c < s; c++) out[j * s + c] = src[i + c]; }
    return out;
  });
}

// can this geometry be welded? Returns its attribute names, or null
function weldable(g) {
  if (!g || g.index || !g.attributes.position || Object.keys(g.morphAttributes).length) return null;
  const names = Object.keys(g.attributes), n = g.attributes.position.count;
  if (n < 6 || names.some(k => g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].count !== n || ![1, 2, 4].includes(g.attributes[k].array.BYTES_PER_ELEMENT))) return null;
  return names;
}
// put welded arrays in place of g's attributes (out: one array per name) and index them
function install(g, names, out, index, count) {
  names.forEach((k, i) => {
    const a = g.attributes[k], na = new THREE.BufferAttribute(out[i], a.itemSize, a.normalized); na.usage = a.usage; g.setAttribute(k, na);
    retire(a);   // the unwelded copy (retire.js)
  });
  g.setIndex(new THREE.BufferAttribute(count < 65536 && !(index instanceof Uint16Array) ? Uint16Array.from(index) : index, 1));
}

// weld a non-indexed geometry in place (every attribute kept). Returns the number of vertices saved.
export function weldGeometry(g) {
  const names = weldable(g); if (!names) return 0;
  const n = g.attributes.position.count;
  const { index, keep, count, table } = weldIndex(names.map(k => g.attributes[k]), n);
  freeScratch(table);
  if (count > n * 0.85) return 0;                                                 // not worth an index
  install(g, names, weldCopy(names.map(k => g.attributes[k]), keep, count), index, count);
  freeScratch(keep, count < 65536 ? index : null);
  return n - count;
}

// Welding in background threads, while the main thread goes on building: geometry is sent as copies (so nothing the
// scene holds is ever detached under it), welded by the very same functions above, and the result goes in as soon as it
// comes back, the same as weldGeometry would have done it. Without workers (or with ?noweldworker) it welds in place.
function weldWorker() {
  self.onmessage = (e) => {
    const { id, attrs, n } = e.data;
    try {
      const { index, keep, count } = weldIndex(attrs, n);
      if (count > n * 0.85) { self.postMessage({ id, skip: true }); return; }
      const out = weldCopy(attrs, keep, count), idx = count < 65536 ? Uint16Array.from(index) : index;
      self.postMessage({ id, out, index: idx, count }, [...out.map(a => a.buffer), idx.buffer]);
    } catch (err) { self.postMessage({ id, error: String(err) }); }
  };
}
const QUIET = 15000;   // ms without one answer before the workers are given up (a phone's largest job takes about one second)
export class WeldPool {
  // n: workers (0: weld on this thread). cap: bytes of copies in flight before submit() waits.
  constructor(n, cap = 48e6) {
    this.workers = []; this.jobs = new Map(); this.id = 0; this.bytes = 0; this.cap = cap; this.waiters = []; this.heard = 0;
    this.sent = new Set(); this.stats = { meshes: 0, verts: 0, saved: 0, local: 0 };
    if (n > 0 && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') try {
      const url = URL.createObjectURL(new Blob([`${weldIndex}\n${weldCopy}\n(${weldWorker})();`], { type: 'text/javascript' }));
      for (let i = 0; i < n; i++) { const w = new Worker(url); w.busy = 0; w.onmessage = (e) => this.done(w, e.data); w.onerror = w.onmessageerror = (e) => this.drop(w, (e && e.message) || 'it did not start'); this.workers.push(w); }
      URL.revokeObjectURL(url);
    } catch (e) { this.workers = []; }
  }
  // queue one geometry (skipped if it can't be welded or was queued already)
  async submit(g) {
    if (!g || this.sent.has(g)) return; this.sent.add(g);
    const names = weldable(g); if (!names) return;
    const n = g.attributes.position.count; this.stats.verts += n;
    const live = this.workers.filter(w => !w.dead);
    if (!live.length) { const s = weldGeometry(g); if (s) { this.stats.saved += s; this.stats.meshes++; } this.stats.local++; return; }
    const attrs = names.map(k => { const a = g.attributes[k]; return { array: a.array.slice(), itemSize: a.itemSize }; });
    const bytes = attrs.reduce((s, a) => s + a.array.byteLength, 0);
    if (this.bytes > 0 && this.bytes + bytes > this.cap) {
      const t0 = performance.now(); this.stats.waits = (this.stats.waits || 0) + 1;
      while (this.bytes > 0 && this.bytes + bytes > this.cap) await this.answer();
      this.stats.waitMs = (this.stats.waitMs || 0) + Math.round(performance.now() - t0);
    }
    const w = live.reduce((a, b) => (b.busy < a.busy ? b : a)), id = ++this.id;
    if (!this.jobs.size) this.heard = performance.now();
    this.bytes += bytes; w.busy += bytes;
    this.jobs.set(id, { g, names, n, bytes, w });
    if (w.dead) this.done(w, { id, error: 'given up while this waited' });
    else w.postMessage({ id, attrs, n }, attrs.map(a => a.array.buffer));
  }
  done(w, d) {
    const j = this.jobs.get(d.id); if (!j) return; this.jobs.delete(d.id);
    this.bytes -= j.bytes; w.busy -= j.bytes; this.heard = performance.now();
    try {
      if (d.error) { console.warn('weld worker failed; welding here', d.error); const s = weldGeometry(j.g); if (s) { this.stats.saved += s; this.stats.meshes++; } }
      else if (!d.skip && !j.g.index) { install(j.g, j.names, d.out, d.index, d.count); this.stats.saved += j.n - d.count; this.stats.meshes++; }
    } catch (e) { console.error('weld install failed', e); }
    for (const r of this.waiters.splice(0)) r();
  }
  // A worker that cannot be used (some browsers refuse one made from a blob, and say so only once it has work): what it
  // was given is welded here instead. The title waits for every job (drain()), so none may be left without an answer.
  drop(w, error) { w.dead = true; for (const [id, j] of [...this.jobs]) if (j.w === w) this.done(w, { id, error }); }
  // the next answer; the workers are given up when none has come for QUIET ms
  async answer() {
    const from = performance.now(); let t;
    await Promise.race([new Promise(r => this.waiters.push(r)), new Promise(r => { t = setTimeout(r, QUIET / 3); })]); clearTimeout(t);
    const now = performance.now();
    if (now - from > QUIET / 2) this.heard = now;   // (the page itself was held up, or out of sight: that says nothing about them)
    if (this.jobs.size && now - this.heard >= QUIET) for (const w of this.workers) this.drop(w, 'no answer');
  }
  // every queued geometry welded and in place (the workers keep running: more landmarks are built during play)
  async drain() {
    while (this.jobs.size) await this.answer();
    return this.stats;
  }
  // every queued geometry welded and in place; then the workers stop
  async finish() {
    await this.drain();
    for (const w of this.workers) w.terminate();
    this.workers = [];
    return this.stats;
  }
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
