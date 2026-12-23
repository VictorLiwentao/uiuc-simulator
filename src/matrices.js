// Matrix updates that skip what did not change.
//
// Stock three.js recomputes every object's local matrix (from position, rotation and scale) and world matrix, every
// object in the scene, every frame: the scene composes its own matrix each frame, which flags it changed, and that
// forces the whole tree below it. Nearly all of the campus never moves, so that was ~4,600 world matrix products and
// ~3,400 local matrices composed a frame (High, every landmark built) almost all for nothing. Here each object keeps what its local matrix was made from and which version of its parent's world matrix
// its own was made from, and only redoes the work when one of them changed. The matrices that come out are the very
// same numbers stock three.js computes (same operations on the same inputs), so the picture cannot change; only the
// work for objects that did not move is skipped. Moving something is still just setting its position, rotation or
// scale, as before; matrixAutoUpdate, matrixWorldNeedsUpdate, updateMatrixWorld(true), updateWorldMatrix() and
// re-parenting all behave as they did. (One thing does not: writing an object's .matrix (or .matrixWorld) directly
// while matrixAutoUpdate (matrixWorldAutoUpdate) is on. Stock three.js overwrites such a write at the next update; here
// it would stay until something it is made from changes. Nothing in the game does it - turn the auto update off to own
// a matrix - and the boot check, tools/check.mjs, audits every frame it plays, so a new one fails the check.)
//
// Culling goes with it: the world-space bounding sphere frustum culling tests (main and shadow passes) is kept per
// object and worked out again only when the object's world matrix or its bounds change.
//
// ?allmatrices turns both off (stock behaviour), for comparison; setMatrixSkips (sim.cpuSkips in ?debug) switches them
// at run time (what was kept is worked out afresh when they come back on). matrixAudit (?matrixaudit, or sim.matrixAudit in
// ?debug) checks, after every scene update, that each object's matrices are exactly what stock three.js would have
// computed, and logs each object it finds wrong as an error.

import { OCC, occluded, casts } from './occlude.js';
let serial = 1;   // world matrix versions (each recompute takes the next number)
let gen = 1;      // what objects keep counts only if made in this generation (a new one each time the skips come back on)
let swap = null;

export function installMatrixSkips(THREE) {
  const P = THREE.Object3D.prototype, F = THREE.Frustum.prototype;
  if (P.__matrixSkips) return;
  P.__matrixSkips = true;
  const stock = { updateMatrix: P.updateMatrix, updateMatrixWorld: P.updateMatrixWorld, updateWorldMatrix: P.updateWorldMatrix, intersectsObject: F.intersectsObject };

  // What an object keeps, in one object of one shape (objects of the many Object3D classes differ in shape, and every
  // property read on them goes the slow way; reads on this go the fast way).
  function Kept() {
    this.px = 0; this.py = 0; this.pz = 0; this.qx = 0; this.qy = 0; this.qz = 0; this.qw = 0; this.sx = 0; this.sy = 0; this.sz = 0;
    this.local = 0;    // generation the local inputs above were noted in (0: never)
    this.world = 0;    // generation the world matrix was worked out in (0: never)
    this.v = 0;        // version of the world matrix
    this.parent = null; this.pv = 0;   // the parent and the version of its world matrix it was made from
    this.sphere = undefined;           // the culling sphere in world space (intersectsObject)
    this.box = undefined; this.occ = undefined;   // ... and the box, and where it was last seen (occlude.js)
  }
  const kept = (o) => { let k = o._kept; if (k === undefined) k = o._kept = new Kept(); return k; };

  // the local matrix, composed only when position, rotation (quaternion) or scale differ from what it was made from
  P.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale, k = kept(this);
    if (k.local === gen && k.px === p.x && k.py === p.y && k.pz === p.z && k.qx === q._x && k.qy === q._y && k.qz === q._z && k.qw === q._w &&
      k.sx === s.x && k.sy === s.y && k.sz === s.z) return;
    this.matrix.compose(p, q, s);
    this.matrixWorldNeedsUpdate = true;
    k.px = p.x; k.py = p.y; k.pz = p.z; k.qx = q._x; k.qy = q._y; k.qz = q._z; k.qw = q._w; k.sx = s.x; k.sy = s.y; k.sz = s.z; k.local = gen;
  };

  // the world matrix, when the local one changed, the parent's world matrix changed (a new version) or the parent is
  // another object; force (as in stock three.js) redoes this object and everything below it
  P.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    const parent = this.parent, k = kept(this);
    if (this.matrixWorldNeedsUpdate || force || k.world !== gen || k.parent !== parent || (parent !== null && kept(parent).v !== k.pv)) {
      if (this.matrixWorldAutoUpdate === true) {
        if (parent === null) this.matrixWorld.copy(this.matrix);
        else this.matrixWorld.multiplyMatrices(parent.matrixWorld, this.matrix);
      }
      k.v = serial++; k.parent = parent; k.pv = parent === null ? 0 : kept(parent).v; k.world = gen;
      this.matrixWorldNeedsUpdate = false;
      force = true;
    }
    if (OCC.sleep.down.length > 0 && !this.visible && this._rest !== undefined && !force) return;      // (asleep for this frame, occlude.js: its parts are looked at when it wakes)
    const children = this.children;
    // (standStill: nothing below it ever moves, so its parts are gone through again only when it moved itself or got new ones)
    if (this._still !== undefined && !force) { if (this._still === children.length * 1e6 + gen) return; this._still = children.length * 1e6 + gen; }
    for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
  };

  // (getWorldPosition and friends) stock behaviour, noting a new version only if the world matrix really changed
  const before = new Float64Array(16);
  P.updateWorldMatrix = function (updateParents, updateChildren) {
    const parent = this.parent, k = kept(this);
    if (updateParents === true && parent !== null) parent.updateWorldMatrix(true, false);
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldAutoUpdate === true) {
      const e = this.matrixWorld.elements;
      for (let i = 0; i < 16; i++) before[i] = e[i];
      if (parent === null) this.matrixWorld.copy(this.matrix);
      else this.matrixWorld.multiplyMatrices(parent.matrixWorld, this.matrix);
      let same = k.world === gen;
      for (let i = 0; same && i < 16; i++) same = before[i] === e[i];
      if (!same) k.v = serial++;
    }
    k.parent = parent; k.pv = parent === null ? 0 : kept(parent).v; k.world = gen;
    this.matrixWorldNeedsUpdate = false;
    if (updateChildren === true) {
      const children = this.children;
      for (let i = 0, l = children.length; i < l; i++) children[i].updateWorldMatrix(false, true);
    }
  };

  // copy() takes another object's matrices as they are: work this one's out afresh on the next update
  const copy = P.copy;
  P.copy = function (source, recursive) { const r = copy.call(this, source, recursive); this._kept = undefined; return r; };

  // frustum culling: the world bounding sphere, kept until the world matrix (its version) or the bounds change
  F.intersectsObject = function (object) {
    let s;
    if (object.boundingSphere !== undefined) {
      if (object.boundingSphere === null) object.computeBoundingSphere();
      s = object.boundingSphere;
    } else {
      const geometry = object.geometry;
      if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
      s = geometry.boundingSphere;
    }
    const k = kept(object), c = s.center;
    let w = k.sphere;
    if (w === undefined || w.v !== k.v || k.world !== gen || w.src !== s || w.x !== c.x || w.y !== c.y || w.z !== c.z || w.r !== s.radius) {
      if (w === undefined) w = k.sphere = { v: 0, src: null, x: 0, y: 0, z: 0, r: 0, sphere: new THREE.Sphere() };
      w.sphere.copy(s).applyMatrix4(object.matrixWorld);
      w.v = k.v; w.src = s; w.x = c.x; w.y = c.y; w.z = c.z; w.r = s.radius;
    }
    if (!this.intersectsSphere(w.sphere)) return false;
    // behind a building? (the camera's own frustum only: it asks first, the sun's asks later with another)
    if (OCC.fr !== this) { if (OCC.fr !== null || !OCC.active) return casts(this, w.sphere); OCC.fr = this; }
    return !occluded(object, k, w.sphere, s);
  };
  const mine = { updateMatrix: P.updateMatrix, updateMatrixWorld: P.updateMatrixWorld, updateWorldMatrix: P.updateWorldMatrix, intersectsObject: F.intersectsObject };
  swap = (on) => {
    const f = on ? mine : stock;
    P.updateMatrix = f.updateMatrix; P.updateMatrixWorld = f.updateMatrixWorld; P.updateWorldMatrix = f.updateWorldMatrix; F.intersectsObject = f.intersectsObject;
    if (on) gen++;   // matrices may have moved while stock three.js ran: nothing kept from before counts
  };
}

// run-time switch (for same-page comparisons); false if the skips were never installed
export function setMatrixSkips(on) {
  if (!swap) return false;
  swap(!!on);
  return true;
}

// groups of the campus that never move (matrixAudit would tell)
export function standStill(...roots) { for (const o of roots) if (o) o._still = 0; }

// Checks every object below root against what stock three.js would compute from the same inputs (local matrix from
// position, rotation and scale; world matrix from the parent's), exactly. Returns the first few that differ.
export function auditMatrices(THREE, root, max = 20) {
  const M = new THREE.Matrix4(), Wm = new THREE.Matrix4(), S = new THREE.Sphere(), out = [];
  let n = 0;
  const same = (a, b) => { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; };
  const name = (o) => { const p = []; for (let x = o; x && p.length < 4; x = x.parent) p.push(x.name || x.type); return p.join(' < '); };
  root.traverse((o) => {
    n++;
    let local = o.matrix;
    if (o.matrixAutoUpdate) {
      M.compose(o.position, o.quaternion, o.scale); local = M;
      if (!same(M.elements, o.matrix.elements) && out.length < max) out.push('local ' + name(o));
    }
    if (o.matrixWorldAutoUpdate) {
      if (o.parent) Wm.multiplyMatrices(o.parent.matrixWorld, local); else Wm.copy(local);
      if (!same(Wm.elements, o.matrixWorld.elements) && out.length < max) out.push('world ' + name(o));
    }
    // a culling sphere kept for this world matrix must be the one stock three.js works out
    const k = o._kept, w = k && k.sphere, s = w && (o.boundingSphere !== undefined ? o.boundingSphere : o.geometry && o.geometry.boundingSphere);
    if (w && s && w.v === k.v && k.world === gen && w.src === s && w.x === s.center.x && w.y === s.center.y && w.z === s.center.z && w.r === s.radius) {
      S.copy(s).applyMatrix4(o.matrixWorld);
      if (!S.equals(w.sphere) && out.length < max) out.push('sphere ' + name(o));
    }
  });
  return { objects: n, wrong: out };
}

// after every update of any scene, audit it; on: true starts, false stops, undefined reports
const LOG = { updates: 0, objects: 0, wrong: new Set() };
export function matrixAudit(THREE, on) {
  if (on === undefined) return { updates: LOG.updates, objects: LOG.objects, wrong: [...LOG.wrong].slice(0, 50) };
  if (!on) { delete THREE.Scene.prototype.updateMatrixWorld; return false; }
  THREE.Scene.prototype.updateMatrixWorld = function (force) {
    THREE.Object3D.prototype.updateMatrixWorld.call(this, force);
    const r = auditMatrices(THREE, this); LOG.updates++; LOG.objects += r.objects;
    for (const w of r.wrong) if (!LOG.wrong.has(w)) { LOG.wrong.add(w); console.error('matrix audit: ' + w); }
  };
  return true;
}
