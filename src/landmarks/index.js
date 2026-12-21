// Landmark registry. Each module in this folder exports:
//   export const meta = { name, osm: ['w123', ...] (procedural footprints it replaces), flyover?: {r, h, y, a0},
//                         ground?: true (the ground is cut away for it: built before the title wherever you start) }
//   export function build(kit) -> { object: THREE.Object3D, interact?: [{x, z, r, label, id}], update?(dt, game) }
// A big module may be a generator instead, export function* build(kit), with a bare `yield;` between its parts: it
// is then built a slice at a time (in play, a few ms a frame) instead of holding the page until it is done.
// Modules are built nearest the player first, some after the title is up (see createLandmarks); whatever needs a
// module's result listens with landmarks.onBuilt(batch => ...): told once a batch is finished (streaming.js) and shown.
// Budget per landmark: <= ~20k triangles, <= 3 draw calls (merge parts with kit.merge, share kit.material()).
import { makeKit, lmTrees } from './kit.js';
import { importRetry } from '../net.js';
import { nextFrame } from '../frame.js';
import { AREAS, CELL as AREA_CELL } from './areas.js';

const MODULES = [
  () => import('./illini-union.js'),
  () => import('./alma-mater.js'),
  () => import('./foellinger.js'),
  () => import('./altgeld.js'),
  () => import('./memorial-stadium.js'),
  () => import('./state-farm-center.js'),
  () => import('./crce.js'),
  () => import('./main-library.js'),
  () => import('./grainger.js'),
  () => import('./krannert-center.js'),
  () => import('./japan-house.js'),
  () => import('./lincoln-hall.js'),
  () => import('./english-building.js'),
  () => import('./siebel-cs.js'),
  () => import('./eceb.js'),
  () => import('./beckman.js'),
  // Main Quad, modelled from reference photos
  () => import('./henry-admin.js'),
  () => import('./noyes-lab.js'),
  () => import('./davenport-hall.js'),
  () => import('./harker-hall.js'),
  () => import('./natural-history.js'),
  () => import('./smith-hall.js'),
  () => import('./gregory-hall.js'),
  // Rest of campus, modelled from reference photos
  () => import('./armory.js'),
  () => import('./engineering-hall.js'),
  () => import('./kenney-gym.js'),
  () => import('./talbot-lab.js'),
  () => import('./mumford-hall.js'),
  () => import('./kinley-hall.js'),
  () => import('./psychology-building.js'),
  () => import('./lclb.js'),
  () => import('./everitt-lab.js'),
  () => import('./mech-eng-lab.js'),
  () => import('./mseb.js'),
  () => import('./loomis-lab.js'),
  () => import('./roger-adams-lab.js'),
  () => import('./architecture-building.js'),
  () => import('./huff-hall.js'),
  () => import('./observatory.js'),
  () => import('./carillon.js'),
  // Engineering Quad, modelled from reference photos
  () => import('./cif.js'),
  () => import('./digital-computer-lab.js'),
  () => import('./newmark-lab.js'),
  () => import('./mntl.js'),
  () => import('./ncsa.js'),
  () => import('./eng-quad-art.js'),
  // Boneyard Creek's terraced channel and bridges (the ground is cut away along ../creek.js)
  () => import('./boneyard-creek.js'),
  // Public art, memorials and small historic structures, modelled from reference photos
  () => import('./mammoth.js'),
  () => import('./quad-details.js'),
  () => import('./north-east-art.js'),
  () => import('./south-art.js'),
  // Campustown and Siebel Center for Design, modelled from reference photos
  () => import('./siebel-design.js'),
  () => import('./campustown.js'),
  () => import('./campustown-more.js'),
  () => import('./green-east.js'),
  // Rest of campus, round 3 (photo-modelled)
  () => import('./isr.js'),
  () => import('./green-goodwin.js'),
  () => import('./burrill-morrill.js'),
  () => import('./clsl.js'),
  () => import('./eng-east.js'),
  () => import('./mrl-esb.js'),
  () => import('./north-eng.js'),
  () => import('./gregory-sixth.js'),
  () => import('./ag-gregory.js'),
  () => import('./pennsylvania-ave.js'),
  () => import('./armory-wright.js'),
  () => import('./lincoln-ave.js'),
  () => import('./more-art.js'),
  () => import('./arc.js'),
  // Bike racks and parked bikes by the buildings and along Campustown's kerbs (OSM bicycle_parking + inferred)
  () => import('./bike-racks.js'),
  // Residence halls and athletics, round 8 (photo-modelled)
  () => import('./six-pack.js'),
  () => import('./ikenberry.js'),
  () => import('./lar-allen.js'),
  () => import('./far-par.js'),
  () => import('./athletics.js'),
  () => import('./campus-south.js'),
  // Round 9: the streets and grounds of the busiest places, and the rest of the campus buildings
  () => import('./streets-union-quad.js'),
  () => import('./streets-green-wright.js'),
  () => import('./streets-eng-quad.js'),
  () => import('./streets-north-eng.js'),
  () => import('./campus-fill-south.js'),
  () => import('./campus-fill-east.js'),
  () => import('./parking-decks.js'),
  // Round 10: Campustown towers, the Greek row, Urbana's edge, and the side streets and south campus grounds
  () => import('./campustown-towers-north.js'),
  () => import('./campustown-towers-mid.js'),
  () => import('./west-greek.js'),
  () => import('./urbana-east.js'),
  () => import('./streets-campustown.js'),
  () => import('./streets-south-campus.js'),
  // Round 11: the west edge of Campustown (The Rive, The Suites at Third, Legacy202, Greek houses) and Urbana's edge
  () => import('./green-street-edge.js'),
  () => import('./urbana-edge.js'),
  // Round 12: downtown Champaign, Research Park, and the grounds of Ikenberry, the stadium and the Goodwin / Fourth corridors
  () => import('./downtown-north.js'),
  () => import('./downtown-south.js'),
  () => import('./research-park.js'),
  () => import('./streets-ikenberry.js'),
  () => import('./streets-stadium.js'),
  () => import('./corridors-goodwin-fourth.js'),
  () => import('./construction-sites.js'),
  () => import('./emergency-phones.js'),
  () => import('./building-signs.js'),
  () => import('./krannert-art-museum.js'),
];

export let LANDMARK_IDS = [];
let loaded = [], ALL = [];
export async function preload() {
  loaded = (await Promise.all(MODULES.map(f => importRetry(f, import.meta.url).catch(e => { console.error('landmark failed to load', e); return null; })))).filter(Boolean);
  LANDMARK_IDS = loaded.flatMap(m => m.meta.osm || []);
  // every module with where it draws (areas.js); a module missing from the table counts as near everywhere
  ALL = loaded.map((m, i) => { const a = AREAS[m.meta.name]; return { m, i, ms: a ? a[0] : 50, cells: a ? a[1] : null, reads: !a || !!a[2], trees: a ? a[3] || [] : null }; });
  // A module that reads the trees earlier modules planted (areas.js marks it) is built after the earlier modules that
  // planted trees in its area, as when every module was built at load in the registry's order: what it draws must not
  // depend on where you happened to start.
  for (const t of ALL) t.pre = t.reads ? ALL.filter(u => u.i < t.i && (!u.trees || u.trees.length) && touches(u.trees, t.cells)) : [];
  return LANDMARK_IDS;
}
// the modules a build around (x, z) out to R metres takes, prerequisites included (of those in `left`, default all)
// how far (x, z) is from a module's drawing; 0 for one the ground was cut away for (meta.ground), so there is never a
// hole where it goes
const distOf = (t, x, z) => (t.m.meta.ground ? 0 : cellDist(t.cells, x, z));
function planOf(list, x, z, R) {
  const all = new Set(), walk = (t) => { if (all.has(t) || !list.includes(t)) return; all.add(t); t.pre.forEach(walk); };
  for (const t of list) if (distOf(t, x, z) <= R) walk(t);
  return all;
}
// names of the modules built first for a start at (x, z) (main.js: the rest get stand-ins until they are built)
export function planNear(x, z, R) { return new Set([...planOf(ALL, x, z, R)].map(t => t.m.meta.name)); }
// footprint id -> the modules that draw it (a footprint two modules claim goes with whichever is built first)
export function landmarkOf() {
  const by = new Map();
  for (const m of loaded) for (const id of m.meta.osm || []) { let a = by.get(id); if (!a) by.set(id, a = []); a.push(m.meta.name); }
  return by;
}

// Modules that dress a whole street or district merge everything into a few meshes that span hundreds of metres, so
// they are drawn (and shadow-cast) from anywhere. Split those into CELL-sized pieces so frustum culling drops what is
// behind the camera, and hide pieces past the draw distance: street furniture (meta.detail) sooner than buildings.
const CELL = 240, SPLIT_R = 170;
function cellsOf(n, keyOf) {
  const m = new Map();
  for (let i = 0; i < n; i++) { const k = keyOf(i); let a = m.get(k); if (!a) m.set(k, a = []); a.push(i); }
  return m;
}
function copyMeshProps(src, dst) {
  dst.name = src.name; dst.castShadow = src.castShadow; dst.receiveShadow = src.receiveShadow; dst.renderOrder = src.renderOrder;
  dst.frustumCulled = src.frustumCulled; dst.layers.mask = src.layers.mask; dst.visible = src.visible;
  dst.position.copy(src.position); dst.quaternion.copy(src.quaternion); dst.scale.copy(src.scale);
  dst.userData = src.userData; dst.onBeforeRender = src.onBeforeRender; dst.onAfterRender = src.onAfterRender;
  dst.customDepthMaterial = src.customDepthMaterial; dst.customDistanceMaterial = src.customDistanceMaterial;
}
function splitMesh(THREE, o) {
  const g0 = o.geometry;
  if (Array.isArray(o.material) || g0.groups.length > 1 || g0.morphAttributes.position) return null;
  if (!g0.boundingSphere) g0.computeBoundingSphere();
  if (g0.boundingSphere.radius < SPLIT_R) return null;
  const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, nt = P.count / 3;
  const pa = !P.isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized ? P.array : null;   // (read directly: same numbers, ~3x faster)
  const X = pa ? (i) => pa[i * 3] : (i) => P.getX(i), Z = pa ? (i) => pa[i * 3 + 2] : (i) => P.getZ(i);
  const cells = cellsOf(nt, t => {
    const x = (X(t * 3) + X(t * 3 + 1) + X(t * 3 + 2)) / 3, z = (Z(t * 3) + Z(t * 3 + 1) + Z(t * 3 + 2)) / 3;
    return (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;   // numeric cell key (no strings per triangle)
  });
  if (cells.size < 2) return null;
  const out = [];
  for (const tris of cells.values()) {
    const ng = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      const w = a.itemSize, src = a.array, dst = new src.constructor(tris.length * 3 * w);
      let k = 0;
      for (const t of tris) { const b = t * 3 * w; for (let j = 0; j < 3 * w; j++) dst[k++] = src[b + j]; }
      ng.setAttribute(name, new THREE.BufferAttribute(dst, w, a.normalized));
    }
    ng.computeBoundingSphere();
    const m = new THREE.Mesh(ng, o.material); copyMeshProps(o, m); out.push(m);
  }
  return out;
}
function splitInstanced(THREE, o) {
  if (o.count < 12 || Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) return null;
  o.computeBoundingSphere && o.computeBoundingSphere();
  if (!o.boundingSphere || o.boundingSphere.radius < SPLIT_R) return null;
  const M = new THREE.Matrix4(), C = new THREE.Color(), V = new THREE.Vector3();
  const cells = cellsOf(o.count, i => { o.getMatrixAt(i, M); V.setFromMatrixPosition(M); return (Math.floor(V.x / CELL) + 512) * 1024 + Math.floor(V.z / CELL) + 512; });
  if (cells.size < 2) return null;
  const out = [];
  for (const ids of cells.values()) {
    const m = new THREE.InstancedMesh(o.geometry, o.material, ids.length);
    ids.forEach((i, k) => { o.getMatrixAt(i, M); m.setMatrixAt(k, M); if (o.instanceColor) { o.getColorAt(i, C); m.setColorAt(k, C); } });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    copyMeshProps(o, m); m.computeBoundingSphere(); out.push(m);
  }
  return out;
}
// (step: a pause point between meshes, as a module's own yields; the root is hidden while it is built)
async function splitObject(THREE, root, cull, detail, step = async () => {}) {
  const todo = [];
  // leave alone anything a module drives at runtime: hidden meshes it may show later, instanced meshes it repacks
  const dynamic = (o) => !o.visible || (o.isInstancedMesh && (o.count === 0 || o.instanceMatrix.usage === THREE.DynamicDrawUsage));
  root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.noSplit && !dynamic(o)) todo.push(o); });
  const detail0 = detail, split = [];
  for (const o of todo) {
    detail = detail0 || /^parked-cars/.test(o.name);   // parked cars are street furniture wherever they stand
    const parts = o.isInstancedMesh ? splitInstanced(THREE, o) : splitMesh(THREE, o);
    if (!parts) { if (detail) cull.push({ m: o, detail, hidden: false }); continue; }
    const parent = o.parent, i = parent.children.indexOf(o);
    parent.remove(o);
    for (const m of parts) { parent.add(m); cull.push({ m, detail, hidden: false }); }
    if (i >= 0) parent.children.splice(i, 0, ...parent.children.splice(parent.children.length - parts.length, parts.length));
    if (!o.isInstancedMesh) { o.geometry.dispose(); split.push(o.geometry); }
    await step();
  }
  // The meshes split up are gone from the scene, but the module that made them may still hold them (its update() keeps
  // its build's whole scope alive): their vertices go now, as a drawn mesh's do once uploaded (main.js dropArray), unless
  // something left in the module still draws them.
  if (split.length) {
    const live = new Set(); root.traverse(o => { if (o.geometry) live.add(o.geometry); });
    for (const g of split) if (!live.has(g)) emptyArrays(g);
  }
}
// (the attributes stay, with empty arrays: code that still looks at them finds nothing rather than failing)
function emptyArrays(g) {
  for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInterleavedBufferAttribute && a.array) { a.array = new a.array.constructor(0); a.count = 0; }
  g.morphAttributes = {};
}

// Scratch memory. A module builds its look from many small pieces (boxes, extrusions, tinted copies) and merges them;
// every piece's vertex arrays are garbage the moment the merge returns. The browser frees them only at its next full
// collection, which it may put off for minutes: ~0.7 GB of them sat in memory after loading, and a phone's browser kills
// the page long before that. So while one module builds (synchronously: nothing else runs), note every buffer that goes
// into a geometry; once the module is built, split and packed, detach (ArrayBuffer.transfer(0)) each noted buffer that
// its finished meshes do not use, which hands the memory back at once. ?nofree turns this off.
const FREE = typeof ArrayBuffer.prototype.transfer === 'function' && !(typeof location !== 'undefined' && /[?&]nofree\b/.test(location.search));
let freedN = 0;   // buffers detached so far (stats)
function trackBuffers(THREE) {
  const P = THREE.BufferGeometry.prototype, set = P.setAttribute, idx = P.setIndex, seen = new Set();
  // only buffers of 64 KB and up: they hold nearly all the bytes, and detaching leaves an object behind for the
  // collector to sweep, so detaching the many small ones would cost more than it saves
  const note = (a) => { const arr = a && !a.isInterleavedBufferAttribute ? a.array : null; if (arr && arr.buffer && arr.buffer.byteLength >= 65536) seen.add(arr.buffer); };
  // (paused while the page is handed back mid-module: only the module's own buffers may be noted)
  const resume = () => {
    P.setAttribute = function (name, a) { note(a); return set.call(this, name, a); };
    P.setIndex = function (i) { const r = idx.call(this, i); note(this.index); return r; };
  };
  resume();
  return {
    stop() { P.setAttribute = set; P.setIndex = idx; },
    resume,
    // detach every noted buffer the finished object does not use; returns bytes handed back
    free(root) {
      const live = new Set();
      const keep = (a) => { const arr = a && (a.isInterleavedBufferAttribute ? a.data.array : a.array); if (arr && arr.buffer) live.add(arr.buffer); };
      root.traverse(o => {
        const g = o.geometry;
        if (g) { for (const a of Object.values(g.attributes)) keep(a); keep(g.index); for (const list of Object.values(g.morphAttributes || {})) for (const a of list) keep(a); }
        keep(o.instanceMatrix); keep(o.instanceColor);
      });
      let n = 0;
      for (const B of seen) if (!live.has(B) && !B.detached && B.byteLength) { const L = B.byteLength; try { B.transfer(0); n += L; freedN++; } catch (e) { /* not transferable: left to the collector */ } }
      seen.clear();
      return n;
    },
  };
}

// ?areas (tools/landmark-areas.mjs, tools/check.mjs): note the map cells each module draws in, measured as it is built
// (later its vertices may be handed back to the browser): every triangle's box, every instance's box. (A mesh's box
// would claim everything between two streets of one module, a few bike racks everything between them.)
const MEASURE = typeof location !== 'undefined' && /[?&]areas\b/.test(location.search);
// (?areas=N measures in N-metre cells: how the generator tries a new cell size)
const MCELL = (MEASURE && +(location.search.match(/[?&]areas=(\d+)/) || [])[1]) || AREA_CELL;
function objectCells(THREE, root, extra = []) {
  const cells = new Set(), B = new THREE.Box3(), I = new THREE.Box3(), M = new THREE.Matrix4();
  const add = (b) => {
    if (b.isEmpty() || !isFinite(b.min.x + b.max.x + b.min.z + b.max.z)) return;
    const x0 = Math.floor(b.min.x / MCELL), x1 = Math.floor(b.max.x / MCELL), z0 = Math.floor(b.min.z / MCELL), z1 = Math.floor(b.max.z / MCELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) cells.add(x + ',' + z);
  };
  const V = new THREE.Vector3();
  root.traverse(o => {
    const g = o.geometry, P = g && g.attributes && g.attributes.position; if (!P || !P.count) return;
    if (o.isInstancedMesh) {
      if (!g.boundingBox) g.computeBoundingBox();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); I.copy(g.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld)); add(I); }
      return;
    }
    const ix = g.index, n = ix ? ix.count : P.count, step = o.isMesh ? 3 : 1;
    for (let t = 0; t + step <= n; t += step) {
      B.makeEmpty();
      for (let k = 0; k < step; k++) { const v = ix ? ix.getX(t + k) : t + k; B.expandByPoint(V.fromBufferAttribute(P, v).applyMatrix4(o.matrixWorld)); }
      add(B);
    }
  });
  for (const [x0, z0, x1, z1] of extra) { B.min.set(x0, 0, z0); B.max.set(x1, 0, z1); add(B); }
  return [...cells].map(k => k.split(',').map(Number)).sort((a, b) => (a[0] - b[0]) || (a[1] - b[1])).flat();
}

// ------------------------------------------------------------------ building, nearest first
// Every module is built once, but not all at boot: buildNear(x, z, R) builds the ones that draw within R metres of a
// spot (areas.js: the map cells each module draws in), nearest first; the rest wait until something asks for them
// (the player coming closer, a trip somewhere, buildAll() for tests). Builds run one at a time, in the order asked.
// A module missing from areas.js counts as near everywhere (it is built at boot), so a new module still works before
// the table is refreshed (npm run areas).
// do two modules' areas touch (cells within one of each other)? (no areas: a module counts as everywhere)
function touches(a, b) {
  if (!a || !b) return true;
  const s = new Set(); for (let i = 0; i < a.length; i += 2) s.add(a[i] * 65536 + a[i + 1]);
  for (let i = 0; i < b.length; i += 2) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (s.has((b[i] + dx) * 65536 + b[i + 1] + dz)) return true;
  return false;
}
function cellDist(cells, x, z) {
  if (!cells) return 0;
  let d = Infinity;
  for (let i = 0; i < cells.length; i += 2) {
    const x0 = cells[i] * AREA_CELL, z0 = cells[i + 1] * AREA_CELL;
    const dx = Math.max(x0 - x, 0, x - (x0 + AREA_CELL)), dz = Math.max(z0 - z, 0, z - (z0 + AREA_CELL));
    const e = dx * dx + dz * dz; if (e < d) d = e;
  }
  return Math.sqrt(d);
}

export function createLandmarks(ctx) {
  const kit = makeKit(ctx);
  const out = { list: [], interact: [], flyover: [], updaters: [], CELL: AREA_CELL, areas: AREAS };
  const cull = []; out.cull = cull;
  const todo = ALL.slice();
  // the title's flyover stops, every module's (from its meta and footprint: known before it is built); main.js visits
  // only those whose surroundings are built
  for (const { m } of ALL) if (m.meta.flyover) {
    const fp = m.meta.osm && m.meta.osm[0] ? kit.footprint(m.meta.osm[0]) : null;
    const c = m.meta.flyover.center || (fp ? [fp.cx, fp.cz] : null);
    if (c) out.flyover.push({ name: m.meta.name, x: c[0], z: c[1], ...m.meta.flyover });
  }
  // ?areas: note which modules read the trees planted before them
  let current = null;
  if (MEASURE && ctx.world) {
    const d = Object.getOwnPropertyDescriptor(ctx.world, '_lmTrees');
    if (d && d.get) Object.defineProperty(ctx.world, '_lmTrees', { configurable: true, get() { if (current) current.reads = true; return d.get(); } });
  }
  out.registry = loaded.map(m => m.meta.name);   // (the registry's order, for tools)
  out.left = () => todo.length;   // (modules not started yet)
  out.leftMs = () => todo.reduce((a, t) => a + t.ms, 0);
  // modules started but whose batch is not finished yet (out.onBatch): not there yet as far as anyone outside is concerned
  const making = [];
  // how far the nearest module not built and finished is from (x, z) (Infinity once everything is)
  out.nearestLeft = (x, z) => { let d = Infinity; for (const t of todo) d = Math.min(d, distOf(t, x, z)); for (const t of making) d = Math.min(d, distOf(t, x, z)); return d; };
  // is everything within R of (x, z) built and finished?
  out.ready = (x, z, R = 0) => out.nearestLeft(x, z) > R;
  // Pacing: how long building may hold the page before handing it back, and how it waits. Loading: 80 ms slices, a
  // frame between (the loading bar moves). main.js shortens the slices once the title is up and again in play.
  out.pace = { sliceMs: 80, wait: nextFrame };   // (in a background tab it goes on at once: frame.js)
  let tSlice = performance.now(), tracker = null;
  // a pause point: hand the page back if this slice is used up (between modules, between steps, at a module's yields)
  async function pause() {
    if (performance.now() - tSlice < out.pace.sliceMs) return;
    out.workedAt = performance.now();   // (main.js: the auto quality skips frames that built)
    const tr = tracker; if (tr) tr.stop();
    const tag = ctx.collision ? ctx.collision.tag : undefined; if (ctx.collision) ctx.collision.tag = undefined;
    await out.pace.wait();
    if (ctx.collision) ctx.collision.tag = tag;
    if (tr) tr.resume();
    tSlice = performance.now();
  }
  out.pause = pause;
  // landmarks.onBuilt(fn): fn(batch) once each batch built after load is finished and shown (not the batch built before
  // the title: main.js finishes that one itself, before anything listens); fn may return a promise (waited for)
  const listeners = [];
  out.onBuilt = (fn) => { listeners.push(fn); };

  // One job at a time: build every module drawing within R of (x, z), nearest first (ties: registry order), then the
  // finishing steps (out.onBatch, streaming.js) for what was built. Resolves with the records this job built.
  // opt.onProgress(f) for a loading bar; opt.limitMs to take only the nearest few; opt.registryOrder: registry order.
  let chain = Promise.resolve(), busy = 0;
  out.busy = () => busy > 0;
  out.buildNear = (x, z, R, opt = {}) => {
    const run = async () => {
      busy++;
      try {
        const pick = opt.only ? (todo.includes(opt.only) ? [{ t: opt.only, d: 0 }] : []) : todo.map(t => ({ t, d: distOf(t, x, z) })).filter(p => p.d <= R);
        pick.sort(opt.registryOrder ? (a, b) => a.t.i - b.t.i : (a, b) => (a.d - b.d) || (a.t.i - b.t.i));
        // opt.limitMs: only the nearest, up to about that much building (always at least one)
        if (opt.limitMs) { let acc = 0, k = 0; while (k < pick.length && (k === 0 || acc + pick[k].t.ms <= opt.limitMs)) acc += pick[k++].t.ms; pick.length = k; }
        const all = new Set(), walk = (t) => { if (all.has(t) || !todo.includes(t)) return; all.add(t); t.pre.forEach(walk); };
        pick.forEach(p => walk(p.t));
        const batch = [], tot = [...all].reduce((a, t) => a + t.ms, 0) || 1;
        out.jobMs = tot;
        let done = 0;
        tSlice = performance.now();
        const one = async (t) => {
          if (!todo.includes(t)) return;   // (built meanwhile)
          todo.splice(todo.indexOf(t), 1); making.push(t);
          for (const u of t.pre) await one(u);   // (earlier overlapping modules first)
          if (opt.onProgress) opt.onProgress(Math.min(1, done / tot));
          await pause();
          const rec = await buildOne(t.m);
          if (rec) batch.push(rec);
          done += t.ms;
        };
        for (const { t } of pick) await one(t);
        const finishing = batch.length && out.onBatch;
        if (finishing) try { await out.onBatch(batch, opt); } catch (e) { console.error('landmark finishing failed', e); }
        for (const t of all) { const k = making.indexOf(t); if (k >= 0) making.splice(k, 1); }
        // (a listener with a lot to redo returns a promise and hands the page back as it goes, with out.pause; the next
        // job waits for it, so batches are caught up with in order)
        if (finishing) for (const fn of listeners) try { await fn(batch); } catch (e) { console.error('landmark listener failed', e); }
        if (opt.onProgress) opt.onProgress(1);
        return batch;
      } finally { busy--; out.workedAt = performance.now(); }
    };
    const p = chain.then(run, run);
    chain = p.catch(() => {});
    return p;
  };
  // everything left, in the registry's order (as all were built at load before streaming: ?allnow, tools; the scene then
  // holds them in that order, which tools/flicker-check.mjs files overlaps by)
  out.buildAll = (opt = {}) => out.buildNear(0, 0, Infinity, { ...opt, registryOrder: true });
  // the modules buildNear(x, z, R) would build now (prerequisites included), without building them
  out.plan = (x, z, R) => [...planOf(todo, x, z, R)].map(t => t.m.meta);
  // how much building (ms at desktop speed) a trip to (x, z) would wait for
  out.costNear = (x, z, R) => [...planOf(todo, x, z, R)].reduce((a, t) => a + t.ms, 0);
  // the one unbuilt module nearest (x, z), if it is within R (the background builder in main.js takes one at a time,
  // so a trip somewhere else never waits behind a long queue)
  out.buildNext = (x, z, R = Infinity, opt = {}) => {
    let best = null, bd = R;
    for (const t of todo) { const d = distOf(t, x, z); if (d <= bd && (!best || d < bd || t.i < best.i)) { best = t; bd = d; } }
    if (!best) return Promise.resolve(null);
    return out.buildNear(x, z, 0, { ...opt, only: best }).then(b => b[0] || null);
  };

  // one module: build it (a generator build pauses at its yields), add it to the scene, split, pack, hand back its
  // scratch memory. Its time counts only while it runs.
  async function buildOne(m) {
    const tr = tracker = FREE ? trackBuffers(ctx.THREE) : null;
    let ms = 0, t0 = performance.now(), maxStep = 0;
    const me = { reads: false }; out.building = m.meta.name;   // (the module under way, for debugging)
    // (maxStep: the longest the module held the page in one go; a generator build's yields keep it short)
    const step = async () => { const d = performance.now() - t0; ms += d; if (d > maxStep) maxStep = d; current = null; await pause(); current = me; t0 = performance.now(); };
    current = me;
    const nT0 = ctx.world ? lmTrees(ctx.world).length : 0, nP0 = ctx.collision ? ctx.collision.polys.length : 0;
    try {
      if (ctx.collision) ctx.collision.tag = m.meta.name;
      let res = m.build(kit);
      if (res && typeof res.next === 'function') {   // export function* build(kit): yield where it may pause
        let r = res.next();
        while (!r.done) { await step(); r = res.next(); }
        res = r.value;
      }
      res.object.name = 'landmark:' + m.meta.name;
      res.object.visible = false;   // (shown once finished: main.js onBatch)
      ctx.scene.add(res.object);
      res.object.updateMatrixWorld(true);
      // (where it has any effect: what it draws, the trees it plants, the walls it puts up)
      const treeCells = MEASURE ? objectCells(ctx.THREE, new ctx.THREE.Object3D(), lmTrees(ctx.world).slice(nT0).map(t => [t.x - 1, t.z - 1, t.x + 1, t.z + 1])) : null;
      const cells = MEASURE ? objectCells(ctx.THREE, res.object, [
        ...(ctx.world ? lmTrees(ctx.world) : []).slice(nT0).map(t => [t.x - 1, t.z - 1, t.x + 1, t.z + 1]),
        // (its own walls only: other systems may add some while it pauses)
        ...(ctx.collision ? ctx.collision.polys.slice(nP0).filter(p => p.src === m.meta.name).map(p => [p.minx, p.minz, p.maxx, p.maxz]) : [])]) : null;
      await step();
      await splitObject(ctx.THREE, res.object, cull, !!m.meta.detail, step);
      await step();
      // repack this module's vertices before the next is built (pack.js); a failure must not drop the landmark
      let tq = performance.now(); const tail = {};
      if (ctx.pack) try { ctx.pack(res.object); } catch (e) { console.error('landmark pack failed', m.meta.name, e); }
      tail.pack = performance.now() - tq; tq = performance.now();
      if (tr) { tr.stop(); tracker = null; out.freed = (out.freed || 0) + tr.free(res.object); out.freedN = freedN; }
      tail.free = performance.now() - tq; tq = performance.now();
      if (ctx.collision) ctx.collision.tag = undefined;
      current = null;
      ms += performance.now() - t0;
      if (ctx.onBuilt) try { await ctx.onBuilt(res.object); } catch (e) { console.error('landmark onBuilt failed', m.meta.name, e); }
      tail.weld = performance.now() - tq;
      t0 = performance.now();
      const rec = { meta: m.meta, ...res, ms, maxStep, tail };
      if (cells) { rec.cells = cells; rec.reads = me.reads; rec.treeCells = treeCells; }
      out.list.push(rec);
      if (res.interact) out.interact.push(...res.interact);
      if (res.update) out.updaters.push(res.update);
      rec.ms += performance.now() - t0;
      return rec;
    } catch (e) { console.error('landmark failed', m.meta && m.meta.name, e); return null; }
    finally { if (tr) tr.stop(); tracker = null; current = null; out.building = null; if (ctx.collision) ctx.collision.tag = undefined; }
  }
  // distance culling, a slice of the list per frame
  const S = new ctx.THREE.Sphere();
  let ci = 0;
  out.update = (dt, game) => {
    for (const u of out.updaters) u(dt, game);
    if (!cull.length || !game.camera) return;
    const far = (game.quality && (game.quality.q || game.quality).treeFar) || 1400, cam = game.camera.position;
    const n = Math.min(cull.length, 48);
    for (let k = 0; k < n; k++, ci++) {
      const c = cull[ci % cull.length], m = c.m;
      const bs = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere;
      if (!bs) continue;
      S.copy(bs).applyMatrix4(m.matrixWorld);
      // capped: past ~750 m a parked car or bench is a few pixels, past ~1.8 km a building is lost in the haze, yet on
      // High (tree distance 2.4 km) they were drawn out to 1.8 / 3.1 km, ~0.5 M triangles a frame on Green Street
      // (buildings: Low 900 m, Medium, where phones start, 1.4 km, High 1.8 km)
      const lim = c.detail ? Math.min(750, Math.max(600, far * 0.75)) : Math.min(1800, Math.max(900, far * (far < 2000 ? 1.0 : 1.3)));
      const vis = cam.distanceTo(S.center) - S.radius < lim;
      if (c.hidden === vis) { m.visible = vis; c.hidden = !vis; }
    }
  };
  return out;
}
