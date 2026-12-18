// Landmark registry. Each module in this folder exports:
//   export const meta = { name, osm: ['w123', ...] (procedural footprints it replaces), flyover?: {r, h, y, a0} }
//   export function build(kit) -> { object: THREE.Object3D, interact?: [{x, z, r, label, id}], update?(dt, game) }
// Budget per landmark: <= ~20k triangles, <= 3 draw calls (merge parts with kit.merge, share kit.material()).
import { makeKit } from './kit.js';
import { importRetry } from '../net.js';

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
let loaded = [];
export async function preload() {
  loaded = (await Promise.all(MODULES.map(f => importRetry(f, import.meta.url).catch(e => { console.error('landmark failed to load', e); return null; })))).filter(Boolean);
  LANDMARK_IDS = loaded.flatMap(m => m.meta.osm || []);
  return LANDMARK_IDS;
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
function splitObject(THREE, root, cull, detail) {
  const todo = [];
  // leave alone anything a module drives at runtime: hidden meshes it may show later, instanced meshes it repacks
  const dynamic = (o) => !o.visible || (o.isInstancedMesh && (o.count === 0 || o.instanceMatrix.usage === THREE.DynamicDrawUsage));
  root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.noSplit && !dynamic(o)) todo.push(o); });
  const detail0 = detail;
  for (const o of todo) {
    detail = detail0 || /^parked-cars/.test(o.name);   // parked cars are street furniture wherever they stand
    const parts = o.isInstancedMesh ? splitInstanced(THREE, o) : splitMesh(THREE, o);
    if (!parts) { if (detail) cull.push({ m: o, detail, hidden: false }); continue; }
    const parent = o.parent, i = parent.children.indexOf(o);
    parent.remove(o);
    for (const m of parts) { parent.add(m); cull.push({ m, detail, hidden: false }); }
    if (i >= 0) parent.children.splice(i, 0, ...parent.children.splice(parent.children.length - parts.length, parts.length));
    if (!o.isInstancedMesh) o.geometry.dispose();
  }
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
  P.setAttribute = function (name, a) { note(a); return set.call(this, name, a); };
  P.setIndex = function (i) { const r = idx.call(this, i); note(this.index); return r; };
  return {
    stop() { P.setAttribute = set; P.setIndex = idx; },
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

export async function buildLandmarks(ctx) {
  const kit = makeKit(ctx);
  const out = { list: [], interact: [], flyover: [], updaters: [] };
  const cull = []; out.cull = cull;
  // build in slices: hand the page back every ~80 ms so the loading bar keeps moving (one long task froze it for seconds)
  let tSlice = performance.now(), mi = 0;
  for (const m of loaded) {
    if (performance.now() - tSlice > 80) {
      if (ctx.onProgress) ctx.onProgress(mi / loaded.length);
      await new Promise(r => requestAnimationFrame(() => r()));
      tSlice = performance.now();
    }
    mi++;
    const tr = FREE ? trackBuffers(ctx.THREE) : null;
    try {
      const t0 = performance.now();
      if (ctx.collision) ctx.collision.tag = m.meta.name;
      const res = m.build(kit);
      res.object.name = 'landmark:' + m.meta.name;
      ctx.scene.add(res.object);
      res.object.updateMatrixWorld(true);
      splitObject(ctx.THREE, res.object, cull, !!m.meta.detail);
      // repack this module's vertices before the next is built (pack.js); a failure must not drop the landmark
      if (ctx.pack) try { ctx.pack(res.object); } catch (e) { console.error('landmark pack failed', m.meta.name, e); }
      if (tr) { tr.stop(); out.freed = (out.freed || 0) + tr.free(res.object); out.freedN = freedN; }
      if (ctx.onBuilt) try { await ctx.onBuilt(res.object); } catch (e) { console.error('landmark onBuilt failed', m.meta.name, e); }
      out.list.push({ meta: m.meta, ...res, ms: performance.now() - t0 });
      if (res.interact) out.interact.push(...res.interact);
      if (res.update) out.updaters.push(res.update);
      if (m.meta.flyover) {
        const fp = m.meta.osm && m.meta.osm[0] ? kit.footprint(m.meta.osm[0]) : null;
        const c = m.meta.flyover.center || (fp ? [fp.cx, fp.cz] : null);
        if (c) out.flyover.push({ name: m.meta.name, x: c[0], z: c[1], ...m.meta.flyover });
      }
    } catch (e) { console.error('landmark failed', m.meta && m.meta.name, e); }
    finally { if (tr) tr.stop(); }
  }
  // distance culling, a slice of the list per frame
  const S = new ctx.THREE.Sphere();
  let ci = 0;
  if (ctx.collision) ctx.collision.tag = undefined;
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
