// Landmark registry. Each module in this folder exports:
//   export const meta = { name, osm: ['w123', ...] (procedural footprints it replaces), flyover?: {r, h, y, a0},
//                         ground?: true (the ground is cut away for it: built before the title wherever you start),
//                         treesIn?: [x0, z0, x1, z1] (it looks at the trees, not shrubs, that earlier modules planted in
//                         this box: areas.js keeps those, so it need not wait for the modules that plant them) }
//   export function build(kit) -> { object: THREE.Object3D, interact?: [{x, z, r, label, id}], update?(dt, game) }
// A big module may be a generator instead, export function* build(kit), with a bare `yield;` between its parts: it
// is then built a slice at a time (in play, a few ms a frame) instead of holding the page until it is done.
// Every meta is kept in areas.js too (npm run areas), so a module's code is downloaded only when it is about to be built:
// after changing a meta, or adding a module, run that (tools/check.mjs says so).
// Modules are built nearest the player first, some after the title is up (see createLandmarks); whatever needs a
// module's result listens with landmarks.onBuilt(batch => ...): told once a batch is finished (streaming.js) and shown.
// Budget per landmark: <= ~20k triangles, <= 3 draw calls (merge parts with kit.merge, share kit.material()).
import { makeKit, lmTrees, lmLamps } from './kit.js';
import { laySteps } from './lay.js';
import { importRetry, moduleUrl, waitOr } from '../net.js';
import { nextFrame } from '../frame.js';
import { AREAS, CELL as AREA_CELL, META, TREES } from './areas.js';
import { VIEWS } from './views.js';
import { params } from '../config.js';

const MODULES = {
  'illini-union': () => import('./illini-union.js'),
  'alma-mater': () => import('./alma-mater.js'),
  'foellinger': () => import('./foellinger.js'),
  'altgeld': () => import('./altgeld.js'),
  'memorial-stadium': () => import('./memorial-stadium.js'),
  'state-farm-center': () => import('./state-farm-center.js'),
  'crce': () => import('./crce.js'),
  'main-library': () => import('./main-library.js'),
  'grainger': () => import('./grainger.js'),
  'krannert-center': () => import('./krannert-center.js'),
  'japan-house': () => import('./japan-house.js'),
  'lincoln-hall': () => import('./lincoln-hall.js'),
  'english-building': () => import('./english-building.js'),
  'siebel-cs': () => import('./siebel-cs.js'),
  'eceb': () => import('./eceb.js'),
  'beckman': () => import('./beckman.js'),
  // Main Quad, modelled from reference photos
  'henry-admin': () => import('./henry-admin.js'),
  'noyes-lab': () => import('./noyes-lab.js'),
  'davenport-hall': () => import('./davenport-hall.js'),
  'harker-hall': () => import('./harker-hall.js'),
  'natural-history': () => import('./natural-history.js'),
  'smith-hall': () => import('./smith-hall.js'),
  'gregory-hall': () => import('./gregory-hall.js'),
  // Rest of campus, modelled from reference photos
  'armory': () => import('./armory.js'),
  'engineering-hall': () => import('./engineering-hall.js'),
  'kenney-gym': () => import('./kenney-gym.js'),
  'talbot-lab': () => import('./talbot-lab.js'),
  'mumford-hall': () => import('./mumford-hall.js'),
  'kinley-hall': () => import('./kinley-hall.js'),
  'psychology-building': () => import('./psychology-building.js'),
  'lclb': () => import('./lclb.js'),
  'everitt-lab': () => import('./everitt-lab.js'),
  'mech-eng-lab': () => import('./mech-eng-lab.js'),
  'mseb': () => import('./mseb.js'),
  'loomis-lab': () => import('./loomis-lab.js'),
  'roger-adams-lab': () => import('./roger-adams-lab.js'),
  'architecture-building': () => import('./architecture-building.js'),
  'huff-hall': () => import('./huff-hall.js'),
  'observatory': () => import('./observatory.js'),
  'carillon': () => import('./carillon.js'),
  // Engineering Quad, modelled from reference photos
  'cif': () => import('./cif.js'),
  'digital-computer-lab': () => import('./digital-computer-lab.js'),
  'newmark-lab': () => import('./newmark-lab.js'),
  'mntl': () => import('./mntl.js'),
  'ncsa': () => import('./ncsa.js'),
  'eng-quad-art': () => import('./eng-quad-art.js'),
  // Boneyard Creek's terraced channel and bridges (the ground is cut away along ../creek.js)
  'boneyard-creek': () => import('./boneyard-creek.js'),
  // Public art, memorials and small historic structures, modelled from reference photos
  'mammoth': () => import('./mammoth.js'),
  'quad-details': () => import('./quad-details.js'),
  'north-east-art': () => import('./north-east-art.js'),
  'south-art': () => import('./south-art.js'),
  // Campustown and Siebel Center for Design, modelled from reference photos
  'siebel-design': () => import('./siebel-design.js'),
  'campustown': () => import('./campustown.js'),
  'campustown-more': () => import('./campustown-more.js'),
  'green-east': () => import('./green-east.js'),
  // Rest of campus, round 3 (photo-modelled)
  'isr': () => import('./isr.js'),
  'green-goodwin': () => import('./green-goodwin.js'),
  'burrill-morrill': () => import('./burrill-morrill.js'),
  'clsl': () => import('./clsl.js'),
  'eng-east': () => import('./eng-east.js'),
  'mrl-esb': () => import('./mrl-esb.js'),
  'north-eng': () => import('./north-eng.js'),
  'gregory-sixth': () => import('./gregory-sixth.js'),
  'ag-gregory': () => import('./ag-gregory.js'),
  'pennsylvania-ave': () => import('./pennsylvania-ave.js'),
  'armory-wright': () => import('./armory-wright.js'),
  'lincoln-ave': () => import('./lincoln-ave.js'),
  'more-art': () => import('./more-art.js'),
  'arc': () => import('./arc.js'),
  // Bike racks and parked bikes by the buildings and along Campustown's kerbs (OSM bicycle_parking + inferred)
  'bike-racks': () => import('./bike-racks.js'),
  // Residence halls and athletics, round 8 (photo-modelled)
  'six-pack': () => import('./six-pack.js'),
  'ikenberry': () => import('./ikenberry.js'),
  'lar-allen': () => import('./lar-allen.js'),
  'far-par': () => import('./far-par.js'),
  'athletics': () => import('./athletics.js'),
  'campus-south': () => import('./campus-south.js'),
  // Round 9: the streets and grounds of the busiest places, and the rest of the campus buildings
  'streets-union-quad': () => import('./streets-union-quad.js'),
  'streets-green-wright': () => import('./streets-green-wright.js'),
  'streets-eng-quad': () => import('./streets-eng-quad.js'),
  'streets-north-eng': () => import('./streets-north-eng.js'),
  'campus-fill-south': () => import('./campus-fill-south.js'),
  'campus-fill-east': () => import('./campus-fill-east.js'),
  'parking-decks': () => import('./parking-decks.js'),
  // Round 10: Campustown towers, the Greek row, Urbana's edge, and the side streets and south campus grounds
  'campustown-towers-north': () => import('./campustown-towers-north.js'),
  'campustown-towers-mid': () => import('./campustown-towers-mid.js'),
  'west-greek': () => import('./west-greek.js'),
  'urbana-east': () => import('./urbana-east.js'),
  'streets-campustown': () => import('./streets-campustown.js'),
  'streets-south-campus': () => import('./streets-south-campus.js'),
  // Round 11: the west edge of Campustown (The Rive, The Suites at Third, Legacy202, Greek houses) and Urbana's edge
  'green-street-edge': () => import('./green-street-edge.js'),
  'urbana-edge': () => import('./urbana-edge.js'),
  // Round 12: downtown Champaign, Research Park, and the grounds of Ikenberry, the stadium and the Goodwin / Fourth corridors
  'downtown-north': () => import('./downtown-north.js'),
  'downtown-south': () => import('./downtown-south.js'),
  'research-park': () => import('./research-park.js'),
  'streets-ikenberry': () => import('./streets-ikenberry.js'),
  'streets-stadium': () => import('./streets-stadium.js'),
  'corridors-goodwin-fourth': () => import('./corridors-goodwin-fourth.js'),
  'construction-sites': () => import('./construction-sites.js'),
  'emergency-phones': () => import('./emergency-phones.js'),
  'building-signs': () => import('./building-signs.js'),
  'krannert-art-museum': () => import('./krannert-art-museum.js'),
};

// One entry per module, in this order: { file, load, i, meta, m (the module, once its code is here), ms, cells, reads,
// trees, pre }. What areas.js knows is there from the start; a module missing from it is downloaded at every start and
// counts as near everywhere, so a new one works before the table is refreshed.
let ALL = Object.entries(MODULES).map(([file, load], i) => place({ file, load, i, meta: META[file] || null, m: null, pre: [] }));
function place(t) {
  const a = t.meta && AREAS[t.meta.name];
  t.ms = a ? a[0] : 50; t.cells = a ? a[1] : null; t.trees = a ? a[3] || [] : null;
  t.reads = !a || !!a[2] || !!(t.meta.treesIn && !TREES[t.meta.name]);   // (its trees are not in the table yet)
  return t;
}
// A module's code, downloaded when it is first wanted. If it does not come the module is left for later, a few times, and
// then for good (lost): its plain stand-in stays. A try while the device was offline does not count, and is made again as
// soon as the line is back. When this page is from before an update, so that the file is gone, no more are made.
// Resolves to the module, or null.
const CODE_TRIES = 5;
const lost = (t) => !t.m && t.fails >= CODE_TRIES;
function code(t) {
  if (!t.coming) {
    t.since = performance.now();
    t.coming = importRetry(t.load, import.meta.url).then((m) => { t.meta = m.meta; return (t.m = m); }, async (e) => {
      if (e.offline) { t.off = true; t.after = performance.now() + 60e3; }
      else {
        console.error('landmark code failed to load', t.file, e);
        t.fails = await versionGone() ? CODE_TRIES : (t.fails || 0) + 1; t.after = performance.now() + 10e3 * 2 ** t.fails;
      }
      t.coming = null;
      return null;
    });
  }
  return t.coming;
}
if (typeof addEventListener === 'function') addEventListener('online', () => { for (const t of ALL) if (t.off) { t.off = false; t.after = 0; } });
// (a new version takes all the files of the one before it away at once; start.js asks the server. Not known: false)
let gone = false;
const versionGone = async () => { const B = window.__boot; try { return gone || (gone = !!(B && B.gone && await B.gone())); } catch (e) { return false; } };
// may its code be asked for now? (not here, not on its way, not left alone for a while)
const wanted = (t) => !t.m && !t.coming && !lost(t) && !(t.after > performance.now());
// Can it be built now? Its own code is here, and so is that of the modules it builds on (or they are never coming).
const here = (t) => !!t.m && t.needs.every(u => u.m || lost(u));

export let LANDMARK_IDS = [];
// What is built before the title. Of the modules around the start (R metres) most stand behind the title's camera or
// hidden from it: only those it shows (titleSees), the rest right after it, out of sight. A page that opens in play
// (?play, ?pos) has them all, and so has one that was asked for every landmark (R Infinity: ?allnow, ?snap).
let boot = null;           // their names (planNear), until they are built
const CODE_WAIT = 8000;    // ms the loading screen waits for their code from here on (it has the lawns to lay meanwhile); what comes later goes up once the title is there
const bootR = (R) => (params.has('debug') && params.has('bootr') ? +params.get('bootr') : R);   // (?bootr=N, for tools: every module within N metres)
const opening = (x, z) => (['play', 'pos', 'bootr'].some(k => params.has(k)) ? null : titleSees(x, z, innerWidth / innerHeight));
// What the boot needs before it builds anything: every footprint the landmarks draw, and the code of what it builds
// before the title for a start at (x, z).
export async function preload(x = 0, z = 0, R = Infinity) {
  const odd = ALL.filter(t => !t.meta);
  if (odd.length) { await Promise.all(odd.map(code)); odd.forEach(place); ALL = ALL.filter(t => t.meta); }
  LANDMARK_IDS = ALL.flatMap(t => t.meta.osm || []);
  // A module that reads the trees earlier modules planted (areas.js marks it) is built after the earlier modules that
  // planted trees in its area, as when every module was built at load in the registry's order: what it draws must not
  // depend on where you happened to start.
  // (needs: those, and what they build on in turn)
  for (const t of ALL) { t.pre = t.reads ? ALL.filter(u => u.i < t.i && (!u.trees || u.trees.length) && touches(u.trees, t.cells)) : []; t.needs = [...new Set(t.pre.flatMap(u => [...u.needs, u]))]; }
  const all = R === Infinity, near = [...planOf(ALL, x, z, bootR(R), all ? null : opening(x, z))], came = Promise.all(near.map(code));
  await (all ? came : Promise.race([came, new Promise(r => setTimeout(r, CODE_WAIT))]));
  // (this page is from before an update: load the new one, while nothing is lost)
  if (near.some(lost) && window.__boot && await versionGone()) window.__boot.again('old');
  return LANDMARK_IDS;
}
// The other modules' code, quietly, nearest to (x, z) first: into the browser's cache, not run yet, so that building one
// later does not wait for the line. (With the offline cache at work too: it answers at once for the files it has, and
// keeps the others. After an update it has none of the new ones.)
export async function fetchAhead(x, z) {
  const urls = ALL.filter(t => !t.coming).sort((a, b) => distOf(a, x, z) - distOf(b, x, z)).map(t => moduleUrl(t.load, import.meta.url)).filter(Boolean);
  const next = async () => {
    for (let u; (u = urls.shift());) {
      try { await fetch(u, { priority: 'low' }).then(r => r.arrayBuffer()); }
      catch (e) { if (navigator.onLine === false) await waitOr('online', 60e3); }   // (this one is asked for again when it is wanted)
    }
  };
  await Promise.all([next(), next(), next(), next()]);
}
// how far (x, z) is from a module's drawing; 0 for one the ground was cut away for (meta.ground), so there is never a
// hole where it goes
const distOf = (t, x, z) => (t.meta.ground ? 0 : cellDist(t.cells, x, z));
// the modules a build around (x, z) out to R metres takes, prerequisites included (of those in `list`; seen: only
// the modules it names, a Set)
function planOf(list, x, z, R, seen = null) {
  const all = new Set(), walk = (t) => { if (all.has(t) || !list.includes(t)) return; all.add(t); t.pre.forEach(walk); };
  for (const t of list) if (distOf(t, x, z) <= R && (!seen || seen.has(t.meta.name))) walk(t);
  return all;
}
// Names of the modules built first for a start at (x, z): the boot's first build takes exactly these. main.js gives the
// rest stand-ins, which go when streaming.js finishes them (one whose code comes a moment too late is among those).
export function planNear(x, z, R) {
  return (boot = new Set([...planOf(ALL, x, z, bootR(R), opening(x, z))].filter(here).map(t => t.meta.name)));
}
// The title opens on the stop of its camera nearest the start (main.js nearestFly). The names of the modules that stop
// shows in a window this wide for its height (aspect). views.js: measured, npm run views; a module it does not know yet
// counts as seen.
export function titleSees(x, z, aspect) {
  let best = null, bd = Infinity;
  for (const v of VIEWS.stops) { const d = Math.hypot(v.at[0] - x, v.at[1] - z); if (d < bd) { bd = d; best = v; } }
  if (!best) return null;
  const known = new Set(VIEWS.modules), out = new Set(ALL.filter(t => !known.has(t.meta.name)).map(t => t.meta.name));
  for (const [i, a] of best.sees) if (a <= aspect) out.add(VIEWS.modules[i]);
  return out;
}
// footprint id -> the modules that draw it (a footprint two modules claim goes with whichever is built first)
export function landmarkOf() {
  const by = new Map();
  for (const { meta } of ALL) for (const id of meta.osm || []) { let a = by.get(id); if (!a) by.set(id, a = []); a.push(meta.name); }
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
// (as plain functions, and every kind of vertex number copied as the same whole words: inside the generator below, over
// arrays of four types, a browser took several times as long)
// the triangles sorted by the cell they are in: { order, from: where each cell's begin (one more at the end) }, cells and
// triangles in the order they are met
function trisByCell(P, nt, C) {
  const at = new Uint32Array(nt), n = [], ids = new Map(); let last = -1, li = 0;
  for (let t = 0, i = 0; t < nt; t++, i += 9) {
    const x = (P[i] + P[i + 3] + P[i + 6]) / 3, z = (P[i + 2] + P[i + 5] + P[i + 8]) / 3, k = (Math.floor(x / C) + 512) * 1024 + Math.floor(z / C) + 512;
    if (k !== last) { last = k; li = ids.get(k); if (li === undefined) { ids.set(k, li = n.length); n.push(0); } }
    at[t] = li; n[li]++;
  }
  const from = [0]; for (const c of n) from.push(from[from.length - 1] + c);
  const to = from.slice(), order = new Uint32Array(nt); for (let t = 0; t < nt; t++) order[to[at[t]]++] = t;
  return { order, from };
}
function copyTris(dst, src, order, i0, i1, w) { for (let i = i0, k = 0; i < i1; i++) for (let b = order[i] * w, e = b + w; b < e; b++) dst[k++] = src[b]; }
// triangles i0 to i1 of `order` out of src, w numbers each
function takeTris(src, order, i0, i1, w) {
  const dst = new src.constructor((i1 - i0) * w), by = src.BYTES_PER_ELEMENT * w;
  if (by % 4 || src.byteOffset % 4 || src.byteLength % 4) copyTris(dst, src, order, i0, i1, w);
  else copyTris(new Uint32Array(dst.buffer), new Uint32Array(src.buffer, src.byteOffset, src.byteLength / 4), order, i0, i1, by / 4);
  return dst;
}
function* splitMesh(THREE, o) {      // (yields: where it may pause)
  const g0 = o.geometry;
  if (Array.isArray(o.material) || g0.groups.length > 1 || g0.morphAttributes.position) return null;
  if (!g0.boundingSphere) g0.computeBoundingSphere();
  if (g0.boundingSphere.radius < SPLIT_R) return null;
  const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, nt = P.count / 3;
  const pa = !P.isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized ? P.array : null;   // (read directly: same numbers, ~3x faster)
  const at = pa || Float64Array.from({ length: P.count * 3 }, (_, i) => (i % 3 === 0 ? P.getX(i / 3) : i % 3 === 2 ? P.getZ((i - 2) / 3) : 0)), { order, from } = trisByCell(at, nt, CELL);
  if (from.length < 3) return null;
  const out = [];
  for (let c = 0; c + 1 < from.length; c++) {
    yield;
    const ng = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) ng.setAttribute(name, new THREE.BufferAttribute(takeTris(a.array, order, from[c], from[c + 1], a.itemSize * 3), a.itemSize, a.normalized));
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
    let parts; if (o.isInstancedMesh) parts = splitInstanced(THREE, o); else { const it = splitMesh(THREE, o); let q = it.next(); while (!q.done) { await step(); q = it.next(); } parts = q.value; }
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
  for (const { meta } of ALL) if (meta.flyover) {
    const fp = meta.osm && meta.osm[0] ? kit.footprint(meta.osm[0]) : null;
    const c = meta.flyover.center || (fp ? [fp.cx, fp.cz] : null);
    if (c) out.flyover.push({ name: meta.name, x: c[0], z: c[1], ...meta.flyover });
  }
  // world._lmTrees as the module being built sees it: the trees areas.js keeps for it (meta.treesIn), else every tree
  // planted so far (?areas notes that it looked)
  let current = null;
  if (ctx.world) Object.defineProperty(ctx.world, '_lmTrees', { configurable: true, get() {
    if (current && current.trees) return current.trees;
    if (current && !current.box) current.reads = true;
    return lmTrees(ctx.world);
  } });
  const keptTrees = (meta) => { const f = meta.treesIn && TREES[meta.name], o = []; if (!f) return null; for (let i = 0; i < f.length; i += 2) o.push({ x: f[i], z: f[i + 1], kind: 'orn' }); return o; };
  out.registry = ALL.map(t => t.meta.name);   // (the registry's order, for tools)
  const drop = () => { for (let i = todo.length; i--;) if (lost(todo[i])) todo.splice(i, 1); };   // (never coming: their stand-ins stay)
  out.left = () => { drop(); return todo.length; };   // (modules not started yet)
  out.leftMs = () => todo.reduce((a, t) => a + t.ms, 0);
  const byDist = (x, z) => (a, b) => (distOf(a, x, z) - distOf(b, x, z)) || (a.i - b.i);   // (ties: the registry's order)
  out.due = () => todo.some(here);   // is there one that can be built now
  // the code of the few nearest (x, z) still to build, and of what they build on, asked for ahead of their turn (most of
  // it is in the browser's cache by then: fetchAhead)
  out.ask = (x, z, n = 8) => {
    for (const t of todo.filter(t => t.m || t.coming || wanted(t)).sort(byDist(x, z)).slice(0, n)) for (const u of [...t.needs, t]) if (wanted(u)) code(u);
  };
  // modules started but whose batch is not finished yet (out.onBatch): not there yet as far as anyone outside is concerned
  const making = [];
  // how far the nearest module not built and finished is from (x, z) (Infinity once everything is)
  out.nearestLeft = (x, z) => { drop(); let d = Infinity; for (const t of todo) d = Math.min(d, distOf(t, x, z)); for (const t of making) d = Math.min(d, distOf(t, x, z)); return d; };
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

  // Build every module drawing within R of (x, z), nearest first, then the finishing steps (out.onBatch, streaming.js)
  // for what was built. Resolves with the records built.
  // One job builds at a time, and only modules whose code is here; the code of the others is waited for outside that
  // queue, so a line that has gone quiet holds up nobody else. opt.wait: for how long at most (ms after it was asked for;
  // what is here is built meanwhile, what comes too late is left to the background). Not given: not at all.
  // opt.onProgress(f) for a loading bar; opt.limitMs to take only the nearest few.
  let chain = Promise.resolve(), busy = 0;
  out.busy = () => busy > 0;
  out.buildNear = async (x, z, R, opt = {}) => {
    if (boot) { const names = boot; boot = null; return job(x, z, Infinity, { ...opt, names }); }   // (the boot's: planNear)
    const all = [...planOf(todo, x, z, R)], late = opt.wait ? all.filter(t => wanted(t) || (t.coming && !t.m && performance.now() - t.since < opt.wait)) : [];
    const ms = (l) => l.reduce((a, t) => a + t.ms, 0), k = late.length ? 1 - ms(late) / ms(all) : 1, say = opt.onProgress;
    const part = (a, b) => (say ? { ...opt, onProgress: (f) => say(a + (b - a) * f) } : opt);
    const came = Promise.all(late.map(code)), built = await job(x, z, R, part(0, k));
    if (!late.length) return built;
    await Promise.race([came, new Promise(r => setTimeout(r, Math.max(...late.map(t => t.since)) + opt.wait - performance.now()))]);
    return built.concat(await job(x, z, R, part(k, 1)));
  };
  // (names: only these; registryOrder: in the registry's order, not by distance)
  function job(x, z, R, opt) {
    const run = async () => {
      busy++;
      try {
        const pick = todo.filter(t => here(t) && distOf(t, x, z) <= R && (!opt.names || opt.names.has(t.meta.name)));
        if (!opt.registryOrder) pick.sort(byDist(x, z));
        // opt.limitMs: only the nearest, up to about that much building (always at least one)
        if (opt.limitMs) { let acc = 0, k = 0; while (k < pick.length && (k === 0 || acc + pick[k].ms <= opt.limitMs)) acc += pick[k++].ms; pick.length = k; }
        const all = new Set(), walk = (t) => { if (all.has(t) || !todo.includes(t) || !t.m) return; all.add(t); t.pre.forEach(walk); };
        pick.forEach(walk);
        const batch = [], tot = [...all].reduce((a, t) => a + t.ms, 0) || 1;
        out.jobMs = tot;
        let done = 0;
        tSlice = performance.now();
        const one = async (t) => {
          if (!t.m || !todo.includes(t)) return;   // (built meanwhile)
          todo.splice(todo.indexOf(t), 1); making.push(t);
          for (const u of t.pre) await one(u);   // (earlier overlapping modules first)
          if (opt.onProgress) opt.onProgress(Math.min(1, done / tot));
          await pause();
          const rec = await buildOne(t);
          if (rec) batch.push(rec);
          done += t.ms;
        };
        for (const t of pick) await one(t);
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
  }
  // everything left, in the registry's order (as all were built at load before streaming: ?allnow, tools; the scene then
  // holds them in that order, which tools/flicker-check.mjs files overlaps by), however long its code takes to come
  out.buildAll = async (opt = {}) => {
    boot = null;
    for (let l; (l = todo.filter(t => !t.m && !lost(t))).length;) await Promise.all(l.map(code));
    return job(0, 0, Infinity, { ...opt, registryOrder: true });
  };
  // the modules buildNear(x, z, R) would build now (prerequisites included), without building them
  out.plan = (x, z, R) => [...planOf(todo, x, z, R)].map(t => t.meta);
  // how much building (ms at desktop speed) a trip to (x, z) would wait for
  out.costNear = (x, z, R) => [...planOf(todo, x, z, R)].reduce((a, t) => a + t.ms, 0);
  // one module: build it (a generator build pauses at its yields), add it to the scene, split, pack, hand back its
  // scratch memory. Its time counts only while it runs.
  async function buildOne(t) {
    const m = t.m, tr = tracker = FREE ? trackBuffers(ctx.THREE) : null;
    let ms = 0, t0 = performance.now(), maxStep = 0;
    const me = { reads: false, box: m.meta.treesIn, trees: keptTrees(m.meta) }; out.building = m.meta.name;   // (the module under way, for debugging)
    // (maxStep: the longest the module held the page in one go; a generator build's yields keep it short)
    const step = async () => { const d = performance.now() - t0; ms += d; if (d > maxStep) maxStep = d; current = null; await pause(); current = me; t0 = performance.now(); };
    current = me;
    const nT0 = ctx.world ? lmTrees(ctx.world).length : 0, nP0 = ctx.collision ? ctx.collision.polys.length : 0;
    try {
      if (ctx.collision) ctx.collision.tag = m.meta.name;
      kit.hung.length = 0;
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
      // the lamps it hung (kit.lamp), out of its own frame into the campus's, for lamps.js to light after dark
      if (ctx.world) for (const l of kit.hung) { const p = new ctx.THREE.Vector3(l[0], l[1], l[2]).applyMatrix4(res.object.matrixWorld); lmLamps(ctx.world).push([p.x, p.y, p.z, l[3], l[4]]); }
      // A building's window glass stops the sun like the wall it sits in: there are rooms behind it. Where a module leaves
      // it out of the shadows, the sun shone in on one side and out on the other, and the building's shadow was full of
      // bright window shapes. (Not the glass one sees through, nor what stands in the street.)
      if (!m.meta.detail) res.object.traverse((o) => { if (o.isMesh && !o.castShadow && !o.material.transparent && (o.material.userData || {}).kind === 4) o.castShadow = true; });
      // (where it has any effect: what it draws, the trees it plants, the walls it puts up)
      const planted = MEASURE ? lmTrees(ctx.world).slice(nT0).map(t => [t.x, t.z, t.kind === 'shrub', t.y || 0, t.h]) : null;
      const treeCells = MEASURE ? objectCells(ctx.THREE, new ctx.THREE.Object3D(), lmTrees(ctx.world).slice(nT0).map(t => [t.x - 1, t.z - 1, t.x + 1, t.z + 1])) : null;
      const cells = MEASURE ? objectCells(ctx.THREE, res.object, [
        ...(ctx.world ? lmTrees(ctx.world) : []).slice(nT0).map(t => [t.x - 1, t.z - 1, t.x + 1, t.z + 1]),
        // (its own walls only: other systems may add some while it pauses)
        ...(ctx.collision ? ctx.collision.polys.slice(nP0).filter(p => p.src === m.meta.name).map(p => [p.minx, p.minz, p.maxx, p.maxz]) : [])]) : null;
      await step();
      try { const it = laySteps(ctx.THREE, res.object, ctx.terrain); let q = it.next(); while (!q.done) { await step(); q = it.next(); } out.laid = (out.laid || 0) + q.value; } catch (e) { console.error('landmark laying failed', m.meta.name, e); }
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
      if (cells) Object.assign(rec, { file: t.file, i: t.i, cells, reads: me.reads, treeCells, planted });
      out.list.push(rec);
      if (res.interact) out.interact.push(...res.interact);
      if (res.update) out.updaters.push(res.update);
      rec.ms += performance.now() - t0;
      return rec;
    } catch (e) { console.error('landmark failed', m.meta && m.meta.name, e); return null; }
    finally { if (tr) tr.stop(); tracker = null; current = null; out.building = null; if (ctx.collision) ctx.collision.tag = undefined; }
  }
  // distance culling, a slice of the list per frame
  const S = new ctx.THREE.Sphere(), at = new ctx.THREE.Vector3(1e9, 0, 0);
  let ci = 0;
  out.update = (dt, game) => {
    for (const u of out.updaters) u(dt, game);
    if (!cull.length || !game.camera) return;
    const far = (game.quality && (game.quality.q || game.quality).treeFar) || 1400, cam = game.camera.position;
    // (all of it at once when the camera is suddenly somewhere else: after a long trip whole buildings near by stayed
    // away for a second, and out of the far shadows for much longer)
    const n = cam.distanceToSquared(at) > 150 * 150 ? cull.length : Math.min(cull.length, 48); at.copy(cam);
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
