// Dev only: ?trace on the source build (main.js never loads this from dist). Tags every triangle a landmark builds
// with the source lines that made it (up to five frames, outermost last), so tools/flicker-check.mjs can say which
// lines drew two overlapping faces. Merged meshes get a per-vertex 'srcId' attribute indexing globalThis.__srcTab.
// It patches BufferGeometry, Array.prototype.push and Float32Array for the whole page, which makes loading slow.
import * as THREE from 'three';

if (!globalThis.__srcTab) {
  Error.stackTraceLimit = 40;
  const F32 = Float32Array;
  const tab = (globalThis.__srcTab = ['?']), idx = new Map();
  const SKIP = /^(landmarks\/(kit|index)\.js|dev\/trace\.js)$/;
  const id = () => {
    const fr = [];
    for (const l of new Error().stack.split('\n')) {
      const m = l.match(/\/src\/((?:[\w-]+\/)*[\w.-]+\.js):(\d+)/);
      if (m && !SKIP.test(m[1])) { fr.push(m[1] + ':' + m[2]); if (fr.length === 5) break; }
    }
    const k = fr.join(' < '); let i = idx.get(k); if (i === undefined) { i = tab.length; tab.push(k); idx.set(k, i); } return i;
  };
  // a geometry remembers where it was made; one built from pushed triangles remembers each triangle's maker
  const BG = THREE.BufferGeometry.prototype, sa = BG.setAttribute, tni = BG.toNonIndexed, cl = BG.clone;
  BG.setAttribute = function (n, a) { if (n === 'position' && this.__src === undefined) { this.__src = id(); if (a && a.array && a.array.__s) this.__s = a.array.__s; } return sa.call(this, n, a); };
  BG.toNonIndexed = function () { const g = tni.call(this); g.__src = this.__src; g.__s = this.__s; return g; };
  BG.clone = function () { const g = cl.call(this); g.__src = this.__src; g.__s = this.__s; return g; };
  const push0 = Array.prototype.push;
  Array.prototype.push = function () {
    const n = arguments.length;
    if (n >= 9 && n % 9 === 0 && typeof arguments[0] === 'number') {   // whole triangles of x, y, z
      let s = this.__s; if (!s) { s = []; Object.defineProperty(this, '__s', { value: s, writable: true, enumerable: false }); }
      const i = id(); for (let k = 0; k < n / 9; k++) push0.call(s, i);
    }
    return push0.apply(this, arguments);
  };
  class TF32 extends F32 { constructor(...a) { super(...a); if (a[0] && a[0].__s) this.__s = a[0].__s; } static [Symbol.hasInstance](x) { return x instanceof F32; } }
  globalThis.Float32Array = TF32;
  // kit.merge calls this with the mesh it made and the geometries in it
  globalThis.__traceMerge = (m, gs) => {
    const ids = [];
    for (const g of gs) { const nt = g.attributes.position.count / 3, sv = g.__s && g.__s.length === nt ? g.__s : null; for (let t = 0; t < nt; t++) ids.push(sv ? sv[t] : (g.__src ?? 0)); }
    const a = new F32(ids.length * 3); for (let t = 0; t < ids.length; t++) a.fill(ids[t], t * 3, t * 3 + 3);
    m.geometry.setAttribute('srcId', new THREE.BufferAttribute(a, 1));
  };
}
