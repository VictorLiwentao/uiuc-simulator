// Boot: renderer, world, player, loop, debug handles.
import { installSkylight } from './skylight.js';
import './compat.js';
import * as THREE from 'three';
import { Environment, U } from './env.js';
import { loadWorld } from './data.js';
import { buildBuildings } from './buildings.js';
import { buildGround } from './ground.js';
import { layBy } from './groundwork.js';
import { prepareGround, STREETS_R } from './groundlay.js';
import { planCourts, buildCourts, solidCourts } from './courts.js';
import { Trees, FAR_SHAPE } from './trees.js';
import { MoveFx } from './movefx.js';
import { Collision } from './collision.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { CameraRig } from './camera.js';
import { HandlebarView } from './handlebar.js';
import { BikeShow } from './bike-show.js';
import { initialQuality, AutoScaler, PRESETS, phoneRules, afterContextLoss } from './quality.js';
import { setPeopleQuality, peopleIndex } from './avatars.js';
import { SPAWN, isTouch, params, proj, unproj } from './config.js';
import { bakeRoofMap } from './roofmap.js';
import { fillHeights } from './solids.js';
import { OCC, keepBoxes, occluding, beginOcclusion, endOcclusion, beginCast, castSeen, castOn, sleep } from './occlude.js';
import { buildProps } from './props.js';
import { HUD } from './hud.js';
import { Activities } from './activities.js';
import { Weather } from './weather.js';
import { Multiplayer } from './multiplayer.js';
import { Music } from './music.js';
import { Chatter } from './chatter.js';
import { Grass } from './grass.js';
import { Spawns } from './spawns.js';
import { Surface } from './surface.js';
import { Footing } from './footing.js';
import { Contact } from './contact.js';
import { PostFX } from './postfx.js';
import { Eyes } from './eyes.js';
import { loadTextures } from './textures.js';
import { loadBlock } from './block-tex.js';
import { BlockProbe } from './block-probe.js';
import { BlockShops } from './block-shops.js';
import { BlockGreen, GREEN_ON, richTrees, loadGreen } from './block-green.js';
import { Collectibles } from './collectibles.js';
import { Stats } from './stats.js';
import { StreetLife } from './streetlife.js';
import { Fun } from './fun/index.js';
import { Social } from './social/index.js';
import { Travel } from './travel.js';
import { Tracker } from './tracker.js';
import { NightLight } from './nightlight.js';
import { Lamps } from './lamps.js';
import { installTerrainShaders, Terrain } from './terrain.js';
import { installMatrixSkips, setMatrixSkips, matrixAudit, standStill } from './matrices.js';
import { installShadowKinds } from './shadowkinds.js';
import { installGate } from './gate.js';
import { Pace, Backlog } from './pace.js';
import { Chores } from './chores.js';
import { installSunShadows, FarSun, FAR_SUN } from './sunshadow.js';
import { createLandmarks, preload as preloadLandmarks, fetchAhead, planNear, landmarkOf } from './landmarks/index.js';
import { tagWindows, tagWindowsSliced } from './materials.js';
import { WeldPool } from './weld.js';
import { planPack, packObject, checkPacked, packColors } from './pack.js';
import { poolMeshes } from './pool.js';
import { countViews, noteViews } from './retire.js';
import { nudgeCollector } from './gcnudge.js';
import { Interiors } from './interiors/index.js';
import { Title } from './title.js';
import { Gadgets } from './gadgets/index.js';
import { bus } from './bus.js';
import { onStale } from './net.js';
import { Guide } from './guide.js';
import { first } from './firstlight.js';
import { Passport } from './passport.js';
import { Share, linkedSpot } from './share.js';
import { Install } from './install.js';
import { Sill } from './sill.js';
import { Progress } from './progress.js';
import { Degree } from './degree/index.js';
import { Finds } from './finds/index.js';
import { Compete } from './compete/index.js';
import { SkyStreak } from './skystreak.js';
import { Toys } from './play/index.js';
import { Cardinals } from './cardinals/index.js';
import { Signs } from './signs/index.js';
import { Streaming } from './streaming.js';
import { markBoot } from './stats.js';
import { reach } from './tally.js';
import { startWebAnalytics } from './webanalytics.js';
import { nextFrame } from './frame.js';
markBoot();   // (as early as possible: the play stats count how far a load gets)
startWebAnalytics();   // (the same: Cloudflare counts a visit even if it ends before the game is ready)

// real ground relief (?flat leaves it at 0); the shader patch must be in place before anything compiles
const TERRAIN = !params.has('flat');
if (!params.has('stocksky')) installSkylight();
installTerrainShaders();
// matrices and culling bounds are worked out again only for what moved (matrices.js); ?allmatrices: stock three.js
keepBoxes(THREE); if (!params.has('allmatrices')) installMatrixSkips(THREE);
if (params.has('debug')) window.__occ = Object.assign(OCC, { begin: beginOcclusion, end: endOcclusion });
if (params.has('matrixaudit')) matrixAudit(THREE, true);   // and every object found wrong is logged as an error

const setLoad = (f, m) => window.__setLoad && window.__setLoad(f, m);
// (the next frame; at once in a background tab, so loading goes on there: frame.js. A load that has failed stops here)
const yieldFrame = () => (window.__boot.failed ? new Promise(() => {}) : nextFrame());

// Let a vertex array go once it is on the GPU. Dropping the reference alone leaves the bytes to the next full garbage
// collection, which the browser may put off for minutes: ~1 GB of boot leftovers sat in memory after loading, and a
// phone's browser kills the page well before that. So when this attribute is the only owner of its buffer, detach the
// buffer too (ArrayBuffer.transfer(0)): its memory is returned at once. Buffers shared with another attribute, or a
// view into a bigger buffer, are only dropped. (Older browsers without transfer just drop.)
// (weak: a buffer nothing else holds any more must not be kept by its count. A plain Map kept every buffer it ever
// counted, the stand-ins taken down as landmarks are built and buffers several attributes share: ~36 MB on a phone)
let owners = new WeakMap();    // ArrayBuffer -> how many attributes in the scene view it (counted in countOwners)
function countOwners(scene) {
  owners = new WeakMap();
  const seen = new Set();
  scene.traverse(o => {
    const g = o.geometry; if (!g || !g.attributes) return;
    const list = Object.values(g.attributes); if (g.index) list.push(g.index); if (o.instanceMatrix) list.push(o.instanceMatrix); if (o.instanceColor) list.push(o.instanceColor);
    for (const a of list) { if (!a || seen.has(a)) continue; seen.add(a); const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (arr && arr.buffer) owners.set(arr.buffer, (owners.get(arr.buffer) || 0) + 1); }
  });
}
const canTransfer = typeof ArrayBuffer !== 'undefined' && typeof ArrayBuffer.prototype.transfer === 'function';
function dropArray() {
  const a = this.array, B = a && a.buffer;
  this.array = new a.constructor(0);
  if (canTransfer && B && owners.get(B) === 1 && a.byteOffset === 0 && a.byteLength === B.byteLength && !B.detached) {
    try { B.transfer(0); owners.delete(B); } catch (e) { /* resizable or already detached: the drop above is enough */ }
  }
}
// Positions and indices of landmarks wait here until the roof map (roofmap.js) has replaced the roof rays that read them.
const held = { list: [], drop: false };
function holdArray() { if (held.drop) dropArray.call(this); else held.list.push(this); }
function releaseLandmarkArrays(list, T, roofs = false, positions = false) {
  for (const l of list) {
    if (!l.object) continue;
    l.object.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry) return;
      if (o.userData && Object.keys(o.userData).length) return;            // animated or module-driven: leave alone
      const plain = (a) => !a.isInterleavedBufferAttribute && a.usage !== T.DynamicDrawUsage && a.onUploadCallback === T.BufferAttribute.prototype.onUploadCallback;
      // culling needs the bounds once; work them out now, while the positions are still here
      if (positions) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); }
      for (const [k, a] of Object.entries(o.geometry.attributes)) {
        if (!plain(a)) continue;
        if (k !== 'position' || positions) a.onUpload(dropArray); else if (roofs) a.onUpload(holdArray);
      }
      if (roofs && o.geometry.index && plain(o.geometry.index)) o.geometry.index.onUpload(holdArray);
    });
  }
}

// The same for the plain city: building chunks hold their positions and index until their roofs are baked too (then
// nothing reads them).
function releaseCityArrays(scene, T) {
  const bg = scene.getObjectByName('buildings');
  releaseLandmarkArrays([{ object: bg }], T, true);
  // the buildings' instanced details (porches, chimneys, rooftop plant...) have static matrices, bounds already worked
  // out (buildings.js), and no raycasts: their matrices and colours can go once uploaded (~9 MB). The unit box they
  // share is tiny and stays.
  if (bg) bg.traverse(o => {
    if (!o.isInstancedMesh || !/^bdetail:/.test(o.name)) return;
    if (!o.boundingSphere) o.computeBoundingSphere();
    for (const a of [o.instanceMatrix, o.geometry.attributes.aDet]) if (a && a.onUploadCallback === T.BufferAttribute.prototype.onUploadCallback) a.onUpload(dropArray);
  });
}
// nothing reads the roads' or paved areas' vertices after they are drawn, positions included (~7 MB)
const releaseStreets = (scene, T) => releaseLandmarkArrays(['roads', 'areas'].map(n => ({ object: scene.getObjectByName(n) })), T, false, true);
// Canvas-drawn textures (signs, facades, atlases) keep their full-size canvas in memory after it is on the GPU: ~100 MB on
// a busy campus, enough to push a phone's browser over its limit (iOS then kills the page and reloads it). Upload them
// all now, then let go of the canvas. A module that still draws on its canvas keeps it alive, and the WeakRef hands it
// back the moment that module asks for a re-upload.
// (scoped: root is one landmark built after loading; its canvases are swapped out but never shrunk, as a module built
// later may share one through the kit's caches)
function releaseCanvasTextures(root, renderer, refs = [], scoped = false) {
  const texs = new Set(), shared = new Set(), fixed = new Set();
  root.traverse(o => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    let top = o; while (top.parent && top.parent !== root) top = top.parent;
    const lm = !scoped && /^landmark:/.test(top.name);
    for (const m of ms) {
      const use = (v) => { texs.add(v); (lm ? fixed : shared).add(v); };
      for (const v of Object.values(m)) if (v && v.isTexture) use(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) use(u.value);
    }
  });
  const bySrc = new Map();
  for (const t of texs) {
    const c = t.source && t.source.data;
    if (t.isRenderTargetTexture || !(c instanceof HTMLCanvasElement) || c.width * c.height < 256 * 256) continue;
    if (!bySrc.has(t.source)) bySrc.set(t.source, []); bySrc.get(t.source).push(t);
  }
  let bytes = 0;
  for (const [src, list] of bySrc) {
    try { for (const t of list) renderer.initTexture(t); } catch (e) { continue; }
    const c = src.data, ref = new WeakRef(c), stub = document.createElement('canvas'); stub.width = stub.height = 1;
    bytes += c.width * c.height * 4; refs.push(ref); src.canvasRef = ref;
    src.data = stub;
    // landmark textures are drawn once while the campus is built; some modules keep their canvas in scope, so shrink it
    if (!scoped && list.every(t => fixed.has(t) && !shared.has(t))) { c.width = c.height = 1; }
    Object.defineProperty(src, 'needsUpdate', { configurable: true, set(v) {
      if (v !== true) return;
      const back = ref.deref(); if (back) src.data = back;
      delete src.needsUpdate; src.needsUpdate = true;
    } });
  }
  return bytes;
}
// Once every landmark is built (they stream in after the title): the canvases of textures only landmarks use go down to
// 1 x 1, as at load when all were built at once (a module may keep its canvas in scope, and one built later could
// have drawn from it, so not before). Returns the bytes.
function shrinkLandmarkCanvases(scene) {
  const lm = new Set(), other = new Set();
  for (const top of scene.children) {
    const into = /^landmark:/.test(top.name) ? lm : other;
    top.traverse(o => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        for (const v of Object.values(m)) if (v && v.isTexture && v.source) into.add(v.source);
        if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture && u.value.source) into.add(u.value.source);
      }
    });
  }
  let bytes = 0;
  for (const src of lm) {
    const c = !other.has(src) && src.canvasRef && src.canvasRef.deref();
    if (c && c.width * c.height > 1) { bytes += c.width * c.height * 4; c.width = c.height = 1; }
  }
  return bytes;
}

async function boot() {
  // Crash recovery. While you play, a note sits in this tab's session storage; a normal leave or reload removes it. If it
  // is still there now, the browser killed the page (phones do this when memory runs short, or to a tab left in the
  // background) and reloaded it: put the player back where they were, and on a phone start lighter (Low) from now on;
  // not if it was out of sight (away), which happens to any big page and says nothing about this one.
  let crashed = null;
  try { crashed = JSON.parse(sessionStorage.getItem('uiuc.live') || 'null'); sessionStorage.removeItem('uiuc.live'); } catch (e) { crashed = null; }
  if (crashed && !(Date.now() - crashed.t < 20 * 60e3)) crashed = null;
  // (the same when it was stopped while loading, or lost its graphics there: start.js knows what ended the last try)
  const B = window.__boot, ended = (crashed && !crashed.away) || B.why === 'killed' || B.why === 'gpu';
  const lighter = !!ended && phoneRules() && !localStorage.getItem('uiuc.lowmem');   // (not a touch-screen laptop: quality.js)
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage full: not worth the visit */ } };
  if (lighter) keep('uiuc.lowmem', '1');
  else if (ended && phoneRules() && ['auto', 'low'].includes(localStorage.getItem('uiuc.quality') || 'auto')) keep('uiuc.noshadows', Date.now());   // (already on the lightest: quality.js)
  document.addEventListener('visibilitychange', () => { try { const n = JSON.parse(sessionStorage.getItem('uiuc.live') || 'null'); if (n) sessionStorage.setItem('uiuc.live', JSON.stringify({ ...n, away: document.hidden || undefined })); } catch (e) { /* private mode */ } });
  addEventListener('pagehide', () => { try { sessionStorage.removeItem('uiuc.live'); } catch (e) { /* private mode */ } });
  const canvas = document.getElementById('gl');
  const quality = initialQuality();
  setPeopleQuality(quality);
  // What is downloaded, in the order it is needed: the campus map (under way since the page opened: start.js), then the
  // code of the landmarks around where this visit most likely starts, then the people, then the other landmarks' code.
  // (?allnow, and ?snap for pictures, build every landmark before the title; ?snap=near leaves that to who takes the picture.)
  const start = startSpot(), bootAll = params.has('allnow') || params.get('snap') === '';
  // (the thread that lays the ground is at work since the map came, start.js: it goes on with the streets around there)
  const laying = layBy({ near: [start.x, start.z], paved: quality.key !== 'low' });   // (paved: for the grass blades, which Low has none of)
  const nearCode = Promise.resolve(B.mapped).then(() => preloadLandmarks(start.x, start.z, bootAll ? Infinity : BOOT_R));
  nearCode.then(() => peopleIndex()).catch((e) => console.warn('people:', e)).then(() => fetchAhead(start.x, start.z));
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.aa && quality.key !== 'high', powerPreference: 'high-performance', preserveDrawingBuffer: params.has('snap') }); }
  catch (e) { e.why = 'gl'; throw e; }   // (what the loading screen says: start.js)
  { const gl = renderer.getContext(); for (const f of ['getShaderInfoLog', 'getProgramInfoLog']) { const ask = gl[f].bind(gl); gl[f] = (o) => ask(o) || ''; } }   // (null once the graphics have stopped: three.js trips over it, and the page said it cannot start rather than starting again)
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  for (const x of ['WEBGL_compressed_texture_s3tc', 'WEBGL_compressed_texture_s3tc_srgb']) renderer.extensions.has(x);   // (block-tex.js asks in play: the first time, the page waits for the graphics card)
  const gate = installGate(renderer);
  if (!params.has('allshadowkinds')) installShadowKinds(THREE, renderer);   // a shadow depth material per kind of caster
  installSunShadows(renderer);
  const scaler = new AutoScaler(renderer, quality);
  let post = null;
  // The canvas has the screen's sharpness; what the auto quality takes off it comes off the picture drawn inside it (post),
  // which costs nothing to change. Only where there is no such picture does the canvas itself change, once and for all of it.
  let sized = '';
  const resize = () => {
    const inside = !!(post && post.enabled), pr = scaler.pixelRatioFor(innerWidth, innerHeight), full = pr / scaler.scale, k = [innerWidth, innerHeight, inside ? full : pr].join();
    if (k !== sized) { sized = k; renderer.setDrawingBufferSize(innerWidth, innerHeight, inside ? full : pr); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    if (post) post.setSize(innerWidth, innerHeight, pr);
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.25, 12000);
  post = new PostFX(renderer, scene, camera, quality);
  resize(); addEventListener('resize', resize);
  // (the HUD is made further down: a context lost while loading must not reach for it before it exists)
  let hudReady = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (hudReady) hud.contextLost();
    else if (!B.again('gpu')) { keep('uiuc.quality', afterContextLoss(quality.key)); B.fail('gpu'); }   // (twice: the next try is lighter)
  });

  // (each step's share of the bar is about its share of the time on a phone; the downloads' is B.DL: start.js)
  setLoad(0, 'Fetching the campus map…');
  const world = await loadWorld((f) => setLoad(f * B.DL));
  setLoad(B.DL, 'Lighting the golden hour…'); await yieldFrame();
  const env = new Environment(renderer, scene); post.env = env;
  env.sun.shadow.mapSize.set(quality.shadow, quality.shadow);
  if (params.has('t')) env.setHour(+params.get('t'));
  else if (first.on) first.start(env);   // (a first visit: the sun is out)
  else env.setClock(localStorage.getItem('uiuc.clock') || 'real'); // Champaign's real time unless the player chose otherwise

  setLoad(0.35, 'Laying the lawns and sidewalks…'); await yieldFrame();
  const terrain = new Terrain(TERRAIN ? world.terrain : null); terrain.setEnabled(TERRAIN);
  prepareGround(world);   // (done already in the built game's map: tools/build.mjs)
  const courts = planCourts(world);
  const ground = buildGround(world, scene, quality, terrain);
  let tLay = performance.now();
  laying.into(ground, { world, terrain: terrain.k ? terrain : null, skip: courts.drawn, breathe: async () => { if (performance.now() - tLay > 80) { await yieldFrame(); tLay = performance.now(); } } });
  buildCourts(courts, scene, terrain);
  setLoad(0.47, 'Raising ten thousand buildings…'); await yieldFrame();
  // dev only: tag landmark faces with the source lines that made them (tools/flicker-check.mjs names them)
  if ((typeof __DEV__ === 'undefined' || __DEV__) && params.has('trace')) await import('./dev/trace.js');
  const hiddenIds = await nearCode;
  // Landmarks are built nearest first (landmarks/index.js): those around where this visit most likely starts before the
  // title, the rest behind it and during play. Until one is built its footprints are drawn plainly (stand-ins).
  const bootSet = bootAll ? null : planNear(start.x, start.z, BOOT_R);
  const standIn = new Map(), lmOf = landmarkOf();
  if (bootSet) for (const [id, names] of lmOf) if (!names.some(n => bootSet.has(n))) standIn.set(id, names.join(' | '));
  const buildings = buildBuildings(world, scene, new Set(hiddenIds), standIn);
  const collision = new Collision(buildings.records);
  solidCourts(courts, collision);
  // ponds and lakes block walking (rings in decimetres)
  for (const [cls, f] of world.areas) if (cls === 'water') { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); if (r.length >= 3) collision.polys[collision.addPoly(r, 0.4)].water = true; }
  setLoad(0.53, 'Planting the elms and oaks…'); await yieldFrame();
  const trees = new Trees(world, scene, quality, laying.leaves());
  richTrees(trees);   // the rich street's own (block.js)
  const farSun = params.has('nofarsun') || !quality.shadows ? null : new FarSun({ renderer, scene, env, trees, preset: FAR_SUN[quality.key], shape: FAR_SHAPE });   // shadows beyond the ones around the player
  setLoad(0.57, 'Setting out benches and lamps…'); await yieldFrame();
  const props = buildProps(world, scene, quality, collision);
  setLoad(0.58, 'Carving the landmarks…'); await yieldFrame();
  // Welding (weld.js) runs in background threads while the landmarks are built: the plain city now, each
  // landmark the moment it is built (after its windows are tagged, as the weld keeps every attribute). Same result as
  // welding them one after another afterwards; ?noweldworker welds on this thread, ?noweld not at all.
  const weldPool = params.has('noweld') ? null : new WeldPool(params.has('noweldworker') ? 0 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)));
  if (weldPool) {
    for (const m of buildings.group.children) if (m.isMesh && !m.isInstancedMesh) { noteViews(m); await weldPool.submit(m.geometry); }
  }
  const weldBuilt = async (obj) => {
    await tagWindowsSliced(obj, () => landmarks.pause());   // which glass is a window (materials.js)
    if (!weldPool) return;
    noteViews(obj);
    // every static landmark mesh (animated ones keep their data in userData, e.g. Grasp's fins: left alone)
    const geos = [];
    obj.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !(o.userData && Object.keys(o.userData).length)) geos.push(o.geometry); });
    for (const g of geos) { await weldPool.submit(g); await landmarks.pause(); }
  };
  // each module's vertices are repacked as soon as it is built (pack.js): unread uvs dropped, normals in 4 bytes. The
  // same picture from far fewer GPU bytes, which phones need. ?nopack turns it off.
  const PACK = !params.has('nopack');
  const landmarks = createLandmarks({ THREE, scene, world, terrain, buildings, collision, U, pack: PACK ? (obj) => packObject(obj, planPack([{ object: obj }])) : null, onBuilt: weldBuilt });
  const carving = (f) => setLoad(0.58 + f * 0.24, `Carving the landmarks… ${Math.round(f * 100)}%`);
  const bootBatch = bootSet ? await landmarks.buildNear(start.x, start.z, BOOT_R, { onProgress: carving }) : await landmarks.buildAll({ onProgress: carving });
  for (const r of bootBatch) r.object.visible = true;   // (each module stays hidden until it is finished)
  // the trees the landmarks planted: handed to trees.js as each batch is finished
  let treesTaken = 0;
  const takeTrees = () => { const L = world._lmTrees; if (L.length > treesTaken) { trees.addExtra(L.slice(treesTaken)); treesTaken = L.length; } };
  takeTrees();
  if (PACK) try { checkPacked([scene]); } catch (e) { console.error('pack check failed', e); }
  setLoad(0.82, 'Lighting the windows…'); await yieldFrame(); reach('built');
  // which glass is a window, so it can light up at night; then index shared corners: same look, less vertex work (see
  // weld.js). Both in slices, so the page stays responsive.
  let tSlice = performance.now();
  const breathe = async () => { if (performance.now() - tSlice > 80) { await yieldFrame(); tSlice = performance.now(); } };
  countViews(scene);   // which buffers welding and repacking may hand back (retire.js)
  for (const l of landmarks.list) { tagWindows(l.object); await breathe(); }   // (each was tagged as it was built: a no-op)
  // (the weld workers keep running while landmarks are left to build)
  if (weldPool) { const t0 = performance.now(); landmarks.weld = await (landmarks.left() ? weldPool.drain() : weldPool.finish()); landmarks.weld.wait = Math.round(performance.now() - t0); }

  const input = new Input(canvas);
  const player = new Player(scene, collision);
  const rig = new CameraRig(camera, collision);
  rig.groundAt = (x, z) => (terrain.k ? terrain.warp(x, z) : 0);   // (the near plane's clearance: the ground under the camera)
  player.pos.set(SPAWN.x, 0, SPAWN.z); player.facing = SPAWN.yaw; rig.yaw = SPAWN.yaw;
  trees.update(player.pos, true);

  const game = { THREE, laying, renderer, post, scene, camera, env, world, terrain, ground, buildings, collision, trees, props, landmarks, input, player, rig, quality, scaler, state: 'title', t: 0 };
  const handlebar = game.handlebar = new HandlebarView(game);   // (the bike from its rider's eyes)
  // Compile shaders for exactly what the frame will draw. On High the scene is drawn into the post-processing buffer
  // (linear colour, tone mapped later), so a compile aimed at the screen builds different shader variants that are never
  // used, and the first real frame then compiles everything again, all at once (a 1.5 s freeze on the title).
  // (shadow: obj is drawn into the shadow map, as three.js's shadow pass draws: into a render target, so linear colour
  // and no tone mapping, and with no fog. The compile itself is synchronous; only the wait for the browser is not.)
  let warmRT = null, rest = [], restN = -1;   // (rest: what may sit out a frame, below; -1: look again)
  game.warmCompile = (obj, target = scene, shadow = false) => {
    const rt = shadow ? (warmRT || (warmRT = new THREE.WebGLRenderTarget(1, 1))) : post && post.enabled && post.composer ? post.composer.readBuffer : null, prev = renderer.getRenderTarget();
    const fog = target.fog; if (shadow) target.fog = null;
    renderer.setRenderTarget(rt);
    try { return renderer.compileAsync ? renderer.compileAsync(obj, camera, target) : (renderer.compile(obj, camera, target), Promise.resolve()); }
    finally { renderer.setRenderTarget(prev); target.fog = fog; }
  };
  game.chores = new Chores();   // what the title can do without, and whatever else is too much for one frame
  game.bus = bus; game.returning = !!localStorage.getItem('uiuc.sid') && !window.__boot.first;   // (Stats writes uiuc.sid on every visit)
  if (typeof __DEV__ === 'undefined' || __DEV__ || params.has('debug')) window.game = game;
  const hud = game.hud = new HUD(game);
  hudReady = true; onStale(() => hud.updated());
  const acts = game.activities = new Activities(game);
  const weather = game.weather = new Weather(game);
  const mp = game.mp = new Multiplayer(game);
  player.onBell = () => { acts.audio.bikeBell(); mp.bell(); handlebar.bell(); };
  const music = game.music = new Music(game);
  const chatter = game.chatter = new Chatter(game);
  chatter.onHeard = () => {
    acts.state.heard = (acts.state.heard || 0) + 1; acts.save(); hud.refreshJournal();
    if (acts.state.heard >= 20 && !acts.isDone('overheard')) acts.done('overheard', 'Campus eavesdropper', 'Twenty overheard conversations: you now know more about CS 225 than some people taking it.');
  };
  if (quality.key !== 'low') await laying.until((part, seen) => seen.has('paved'));   // (the paving, which the blades keep off)
  const grass = game.grass = new Grass(game);
  // The grass mask (just above) was the last reader of the landmarks' colours and normals: once each static mesh is on
  // the GPU, drop its CPU copy of everything but positions and the index (still used by the roof-height rays). ~250 MB
  // less JS memory, which phones need. (A lost GL context reloads the page, so nothing has to be re-uploaded.)
  countViews(scene);
  if (PACK) try { landmarks.packColors = packColors(landmarks.list); } catch (e) { console.error('colour pack failed', e); }
  // static meshes with the same vertex layout share buffers (pool.js): ~13,800 small GPU buffers, each rounded up to whole
  // pages on Apple's browsers, became a few hundred. Landmarks, plain buildings and the roads (further down) pool apart, as
  // their vertices are let go at different times.
  if (!params.has('nopool')) try {
    const by = (n) => scene.getObjectByName(n);
    game.pool = [landmarks.list.map(l => l.object), [by('buildings')]].map(r => poolMeshes(THREE, r.filter(Boolean), scene));
  } catch (e) { console.error('buffer pooling failed', e); }
  countOwners(scene);
  if (!params.has('keepcpu')) { releaseLandmarkArrays(landmarks.list, THREE, true); releaseCityArrays(scene, THREE); }
  // bake the landmarks' roof heights (this first draw also puts their meshes on the GPU), then the plain city's, and keep
  // every footprint's drawn roof (solids.js) for the board, the Illini Suit, the cannon and the camera. Then nothing reads
  // the triangles any more: let them go.
  setLoad(0.87, 'Measuring the rooftops…'); await yieldFrame();
  try {
    const lm = landmarks.list.map(l => l.object).filter(Boolean);
    const roof = params.has('roofrays') ? null : bakeRoofMap(renderer, scene, lm, player.landmarkRayTargets());
    if (roof) { player.useRoofMap(roof); game.roof = roof; }
    const bg = scene.getObjectByName('buildings');
    const city = roof && bg ? bakeRoofMap(renderer, scene, [bg], player.cityRayTargets()) : null;
    if (roof && city) {
      // a footprint a landmark not yet built draws stays a plain block (its stand-in) until that landmark is finished
      const hidden = new Set(hiddenIds), built = new Set(landmarks.list.flatMap(l => l.meta.osm || []));
      game.solidBytes = fillHeights(buildings.records, r => (hidden.has(r.id) ? (built.has(r.id) ? roof : null) : city));
      if (!params.has('noocc')) game.chores.add(() => occluding(buildings.records, terrain), true);   // (behind the title: until then all of it is drawn)
      player.noRays = true; held.drop = true; for (const a of held.list) dropArray.call(a);
    }
  } catch (e) { console.warn('roof map skipped', e); }
  held.list.length = 0;
  if (scaler.attach(game)) resize();
  const spawns = game.spawns = new Spawns(game);
  game.surface = new Surface(game);
  player.surface = game.surface;   // rest on the drawn ground height
  const footing = game.footing = game.surface.footing = new Footing(game);   // ... as it is drawn around the player
  collision.passable = (x, z) => game.surface.road(x, z) >= 0; // bridges
  const collect = game.collect = new Collectibles(game);
  const stats = game.stats = new Stats(game);
  const street = game.street = new StreetLife(game);
  const fun = game.fun = new Fun(game), bikeShow = new BikeShow(game);   // (what a hop and a skid look and sound like)
  const social = game.social = new Social(game);
  const tracker = game.tracker = new Tracker(game);
  const travel = game.travel = new Travel(game);
  const nightLight = game.nightLight = new NightLight(game);
  const lamps = game.lamps = new Lamps(game);
  const interiors = game.interiors = new Interiors(game);   // enterable buildings and shops
  const title = game.title = new Title(game);               // the title menu and the start / travel picker
  const moveFx = game.moveFx = new MoveFx(game);
  const gadgets = game.gadgets = new Gadgets(game);         // the Illini Suit and the human cannon
  const eyes = params.has('noeyes') ? null : (env.eyes = game.eyes = new Eyes(game));   // the picture brightens as you get used to the shade
  const passport = game.passport = new Passport(game);      // everything you have done, and the daily challenge
  passport.add(moveFx.section());
  const finds = game.finds = new Finds(game);               // squirrel stashes and lines of acorns, all over campus
  const cardinals = game.cardinals = new Cardinals(game);   // the red birds you follow in the Illini Suit, and the flock they become
  const share = game.share = new Share(game);               // shared race challenges and places
  first.attach(game);
  const guide = game.guide = new Guide(game);               // Orientation with June: the first ten minutes
  const install = game.install = new Install(game);         // the Home Screen app: install card, offline cache
  const sill = game.sill = new Sill(game);                  // your squirrel feeder, and who visited while you were away
  const degree = game.degree = new Degree(game);            // the classes you have passed, and what to take next
  const progress = game.progress = new Progress(game);      // credit hours, semesters and what they unlock
  const toys = game.toys = new Toys(game);                 // leaf piles, rails, slacklines, tricks (before the combo that counts them)
  const streak = game.streak = new SkyStreak(game);         // combos, whatever you are doing
  const compete = game.compete = new Compete(game);         // weekly race boards and the Hall Cup
  const signs = game.signs = new Signs(game);               // the big badges hanging over the games
  const contact = game.contact = new Contact(game);         // the soft shade right under shoes, tyres and posts
  const green = GREEN_ON ? (game.green = new BlockGreen(game)) : null;   // the rich street's leaves, pots, covers and pigeons
  // the landmarks not built yet: behind the title, during play, and wherever you arrive (streaming.js)
  const streaming = game.streaming = new Streaming(game, { landmarks, weldPool, takeTrees, standIns: buildings.standIns, countOwners,
    releaseLandmarkArrays, releaseCanvasTextures, shrinkLandmarkCanvases, hiddenIds, PACK, home: start, laying });
  let lastStep = 0, wasGround = true;

  // ------------------------------------------------------------------ title flyover
  const fly = landmarks.flyover && landmarks.flyover.length ? landmarks.flyover : defaultFlyover(world);
  // (only stops whose surroundings are built: the next one along that is, once a stop is done; the first is the one
  // nearest the start)
  let flyT = 0, flyI = -1;
  const flyReady = (f) => landmarks.ready(f.x, f.z, Math.max(150, f.r * 1.6));
  const nearestFly = (ready) => {
    let b = -1, bd = Infinity;
    for (let j = 0; j < fly.length; j++) { const d = Math.hypot(fly[j].x - start.x, fly[j].z - start.z); if (d < bd && (!ready || flyReady(fly[j]))) { b = j; bd = d; } }
    return b;
  };
  const nextFly = (from) => {
    for (let k = 1; k <= fly.length; k++) { const j = (from + k) % fly.length; if (flyReady(fly[j])) return j; }
    return nearestFly(false);
  };
  function flyover(dt) {
    if (flyI < 0) { flyI = nearestFly(true); if (flyI < 0) flyI = nearestFly(false); flyT = 0; }
    flyT += dt;
    const seg = 10;
    if (flyT >= seg) { flyT -= seg; flyI = nextFly(flyI); }
    const u = flyT / seg, f = fly[flyI];
    const a = (f.a0 ?? 0) + u * 0.9;
    const r = f.r, h = f.h;
    camera.position.set(f.x + Math.sin(a) * r, h, f.z + Math.cos(a) * r);
    camera.lookAt(f.x, f.y ?? 8, f.z);
    if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
    hud.setFlyLabel(f.name, u);
  }

  // ------------------------------------------------------------------ loop
  let frame = 0, fpsAcc = 0, fpsN = 0;
  // One frame. An error in the first half (one activity with a bug in it) must not take the picture away: it is drawn
  // all the same, the keys are let go, and the error goes on to be reported.
  function step(dt, live = false) {
    game.t += dt; frame++; if (!live) game.chores.run(Infinity);
    const focus = (game.state === 'play' || game.state === 'custom' || game.state === 'paused') ? player.pos : camera.position;
    try { update(dt, focus); } finally { input.endFrame(); draw(dt, focus); }
  }
  // up on a planet (planets/index.js) the campus stands still: only what is up there, the people online and the clock go on
  function away(dt) { game.space.update(dt); acts.audio.update(dt, game); acts.audio.rain(0); fun.ui.update(dt); fun.fx.update(dt); mp.update(dt); stats.update(dt); passport.update(dt); music.update(dt); }
  function update(dt, focus) {
    if (game.space) { away(dt); return; }
    streaming.update();
    if (game.state === 'play' && !game.arriving) {
      const force = acts.windForce ? acts.windForce(dt) : null;
      const vNow = player.update(dt, input, rig.yaw, force);
      player.vNow = (player.vNow || 0) + (vNow - (player.vNow || 0)) * Math.min(1, dt * 6);
      const ph = Math.floor(player.phase / Math.PI);
      if (ph !== lastStep) { lastStep = ph; if (player.onGround && !player.riding && !player.boarding && player.speed > 0.6) acts.audio.step(game.indoors ? (game.indoors.ik.stepKind || 'hall') : game.surface.kind(player.pos.x, player.pos.z), player.speed > 5 ? 1.3 : 0.9); }
      if (!wasGround && player.onGround && !player.boarding) acts.audio.land();
      wasGround = player.onGround;
      acts.audio.hover(!!player.boarding, Math.min(1, player.speed / 28), player.boarding && input.isSprint() && player.speed > 8, player.vy); // hoverboard hum
      rig.update(dt, input, player, input.isSprint() && player.speed > 3);
    } else if (game.state === 'title') { if (!title.camera(dt)) flyover(dt); }   // the picker flies the camera to the place you pick
    else if (game.state === 'pick') title.camera(dt);
    else if (game.state === 'custom') hud.customCamera(dt);
    gadgets.update(dt);   // after the player and camera moved
    moveFx.update(dt);
    weather.update(dt);
    if (eyes) eyes.update(dt);
    env.update(dt, focus, camera.position);
    interiors.update(dt);
    nightLight.update(dt);
    lamps.update(dt, focus);
    trees.update(focus);
    grass.update(dt, focus);
    props.update && props.update(dt, focus);
    landmarks.update && landmarks.update(dt, game);
    acts.update(dt);
    footing.settle();   // everyone in the streets on the ground that is drawn under them
    mp.update(dt);
    chatter.update(dt);
    spawns.update(dt);
    tracker.update(dt);
    collect.update(dt);
    stats.update(dt);
    street.update(dt, focus);
    fun.update(dt); bikeShow.update(dt); finds.update(dt); cardinals.update(dt);
    passport.update(dt); share.update(dt); guide.update(dt);
    install.update(dt); sill.update(dt); degree.update(dt); progress.update(dt); toys.update(dt); streak.update(dt);
    compete.update(dt);
    social.update(dt); signs.update(dt);
    travel.update(dt);
    acts.audio.update(dt, game); music.update(dt);
    if (green) green.update(dt, focus);
    contact.update(dt);   // (once everyone stands where they will be drawn)
    hud.update(dt);
  }
  const blockProbe = game.blockProbe = new BlockProbe(game), blockShops = game.blockShops = new BlockShops(game);
  // (the campus is drawn: what comes after, the finishing passes' own full-screen shapes among it, is nobody's to skip)
  scene.onAfterRender = () => { endOcclusion(); trees.aim(null); };
  const castDir = new THREE.Vector3(), view = new THREE.Frustum(), viewM = new THREE.Matrix4(), viewI = new THREE.Matrix4();
  let drawnAt = null;
  function draw(dt, focus) {
    if (game.space) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.info.render.frame++; post.render(dt); return; }
    drawnAt = focus;
    const every = quality.shadowEvery || 1;
    renderer.shadowMap.autoUpdate = false;
    // (only what can throw its shadow into the view is drawn into it, occlude.js: one kept for some frames is made anew when the view turns away from what it was made for)
    const vm = camera.matrixWorld.elements; if (frame % every === 0 || (every > 1 && vm[8] * castDir.x + vm[9] * castDir.y + vm[10] * castDir.z < 0.97)) renderer.shadowMap.needsUpdate = true;
    // the land is drawn relative to the player (or the title camera); keep the camera above the ground it sees
    terrain.update(focus.x, focus.z); ground.update(focus.x, focus.z);
    if (terrain.k) { const w = terrain.warp(camera.position.x, camera.position.z) + 0.45; if (camera.position.y < w) camera.position.y = w; }
    if (farSun) farSun.range(camera.position.y - terrain.warp(camera.position.x, camera.position.z));
    env.placeSun(focus);
    if (farSun && !game.indoors) farSun.update(dt, focus, every > 1 && renderer.shadowMap.needsUpdate);
    if (focus === player.pos) footing.update(dt, focus.x, focus.z);
    // three.js hands each crowd's positions to the graphics card once per frame number, and a shadow redraw uses that one up:
    // the picture after it drew the new number of trees at the old places (some gone for a frame). A number of its own.
    renderer.info.render.frame++;
    blockShops.update(dt); blockProbe.update();
    handlebar.settle();
    rig.guardNear();   // (a camera moved after the rig placed it draws with the default near plane)
    camera.updateMatrixWorld();
    if (!game.indoors) {
      beginOcclusion(camera);
      if (renderer.shadowMap.needsUpdate) { castDir.set(vm[8], vm[9], vm[10]); beginCast(camera, env.sun.shadow.getFrustum(), env.shadowDir, every > 1 ? 18 : 0); }
      view.setFromProjectionMatrix(viewM.multiplyMatrices(camera.projectionMatrix, viewI.copy(camera.matrixWorld).invert()));
      if (OCC.on) trees.aim(camera, castOn() ? castSeen : null, view);
      if (restN !== scene.children.length) { restN = scene.children.length; standStill(...['buildings', 'lamps', 'roads', 'ground-mid', 'ground-far', 'props', 'home-doors'].map(n => scene.getObjectByName(n))); rest = scene.children.flatMap(o => o.name.startsWith('landmark:') ? [o] : o.name === 'roads' ? o.children.filter(k => k.isGroup) : []); }
      sleep(rest, view, camera, focus, env.sun, renderer.shadowMap.needsUpdate, performance.now() - (landmarks.workedAt || 0) > 1500);
    }
    // in the air the trees between you and the camera are seen through; and with the camera right at your back, your body is left out of this one picture
    const air = rig.flown && game.state === 'play', body = air && rig.tight && player.obj.visible; if (air || trees.wide) trees.see(camera, player.pos.x, player.pos.y + 1, player.pos.z); if (body) player.obj.visible = false;
    try { post.render(dt); } finally { endOcclusion(); trees.aim(null); trees.see(null); if (body) player.obj.visible = true; }
  }
  // the game by itself: a steady beat (pace.js), nothing that waits for the graphics card (gate.js)
  const pace = game.pace = new Pace(), queue = game.queue = new Backlog(renderer.getContext());
  let under = 0, drewAt = 0;
  function loop(now) {
    if (B.failed) return;
    requestAnimationFrame(loop);   // (asked for first: a frame that goes wrong must not be the last one)
    if (!pace.tick(now)) return;
    const t0 = performance.now(), dt = Math.min(pace.dt / 1000, 0.1);
    // While "Getting ready…" covers the screen the picture under it holds still (two of the new place, then one a second):
    // on a phone the pictures took as long as the building the player waits for. (Sooner while there is something to rehearse.)
    if (!game.arriving) under = 0; else if (++under > 2 && t0 - drewAt < (gadgets.reh ? 250 : 1000)) return;
    drewAt = t0;
    queue.tick(); footing.early = true; if (footing.sync) footing.fetch();   // (now, while the graphics card has nothing of this frame yet)
    gate.open(post.scene || scene);
    try { step(dt, true); queue.mark(); } finally { gate.close(); footing.early = false; }
    game.chores.run(pace.target - 3 - (performance.now() - t0));
    const page = performance.now() - t0; streaming.page = streaming.page * 0.8 + 0.2 * page; streaming.room = streaming.room * 0.8 + 0.2 * (pace.target - 2.5 - page); pace.took(page, scaler.spare);
    // (a frame that also built landmarks, or that the page itself was busy with, says nothing about the graphics card: the auto
    // quality skips it; and a fast screen's full rate is only ever a bonus)
    if (!pace.fast && page < pace.target * 0.9 && performance.now() - (landmarks.workedAt || 0) > 60 && scaler.sample(pace.dt, pace.target, queue.lag)) resize();
  }

  // ------------------------------------------------------------------ debug handles (console)
  const DEV = typeof __DEV__ === 'undefined' || __DEV__ || params.has('debug');
  const sim = {
    tp(x, z, yaw) { player.pos.set(x, 0, z); if (yaw !== undefined) { rig.yaw = yaw; player.facing = yaw; } trees.update(player.pos, true); return landmarks.arrive ? landmarks.arrive(x, z) : Promise.resolve(); },
    goLatLon(lat, lon) { const [x, z] = proj(lat, lon); sim.tp(x, z); },
    where() { return { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1), yaw: +rig.yaw.toFixed(3), latlon: unproj(player.pos.x, player.pos.z) }; },
    look(yaw, pitch = 0.12, dist) { rig.yaw = yaw; rig.pitch = pitch; if (dist) { rig.targetDist = dist; rig.cur = dist; } },
    cam(x, y, z, tx, ty, tz) { game.state = 'free'; camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); trees.update(camera.position, true); },
    time(h) { env.setHour(h); },
    weather(m) { weather.set(m, true, false); },
    light(on) { nightLight.set(on ?? !nightLight.on); },
    clock(m) { env.setClock(m); },
    mp,
    gfx() { return { preset: quality.key, auto: quality.auto, gpu: quality.gpu, ...scaler.status() }; },
    scaler, resize,
    play() { hud.startPlay(); },
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
    still() { draw(0, drawnAt); },   // (the same moment again: tools/occlusion-check.mjs, picture comparisons)
    snap() { step(1 / 60); return renderer.domElement.toDataURL('image/png'); },
    bench(n = 120) {
      const gl = renderer.getContext(); const px = new Uint8Array(4);
      step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now();
      renderer.info.autoReset = false;
      for (let i = 0; i < n; i++) { renderer.info.reset(); renderer.shadowMap.needsUpdate = true; post.render(1 / 60); }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      renderer.info.autoReset = true;
      const ms = (performance.now() - t0) / n;
      return { ms: +ms.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, glError: gl.getError(), px: [renderer.domElement.width, renderer.domElement.height] };
    },
    toggle(name, on) { scene.traverse(o => { if (o.name && o.name.startsWith(name)) o.visible = on ?? !o.visible; }); },
    // matrixAudit(true): check every scene's matrices against stock three.js after each update (matrices.js);
    // matrixAudit() reports what it found, matrixAudit(false) stops
    matrixAudit(on) { return matrixAudit(THREE, on); },
    // cpuSkips(false / true): the render-work savings (matrices.js, shadowkinds.js) off and on again in this page, for
    // same-page comparisons (tools/pixel-compare.mjs --toggle); cpuSkips() says which are installed
    cpuSkips(on) {
      if (on === undefined) return { matrices: !!THREE.Object3D.prototype.__matrixSkips, shadowKinds: !!renderer.shadowKinds };
      setMatrixSkips(on);
      if (renderer.shadowKinds) renderer.shadowKinds.on = !!on;
      return !!on;
    },
    quality(k) { localStorage.setItem('uiuc.quality', k); location.reload(); },
    game,
  };
  game.sim = sim;
  if (DEV) window.sim = sim;

  // The streets around the start are there before the first picture (asked for here, as late as can be: their thread has
  // been at it all the while). Their meshes share buffers as the rest do, and their vertices go once they are drawn.
  await laying.near(bootAll ? Infinity : STREETS_R);
  if (!params.has('nopool')) try { countViews(scene); (game.pool || (game.pool = [])).push(poolMeshes(THREE, ['roads', 'areas'].map(n => scene.getObjectByName(n)).filter(Boolean), scene)); } catch (e) { console.error('buffer pooling failed', e); }
  countOwners(scene); if (!params.has('keepcpu')) releaseStreets(scene, THREE);
  // the streets further out than that: into the scene as they come (the lawn's own picture has them drawn small meanwhile)
  const letGo = function () { const a = this.array, b = a.buffer; this.array = new a.constructor(0); if (canTransfer && !b.detached) try { b.transfer(0); } catch (e) { /* left to the collector */ } };
  laying.late = (made) => {
    restN = -1; if (params.has('keepcpu')) return;
    for (const m of made) for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a.onUploadCallback !== letGo) a.onUpload(letGo);
  };
  laying.until(() => false).catch((e) => console.error('the ground further out', e));

  // compile every material's shader before the first frame (in parallel where the browser can): otherwise the first
  // frame does it all at once and the page freezes for a second or more just as the title appears
  setLoad(0.94, 'Warming up…'); await yieldFrame();
  try { fun.prime(); } catch (e) { console.warn(e); }
  try { await Promise.race([game.warmCompile(scene), new Promise(r => setTimeout(r, 5000))]); } catch (e) { /* the first frame will compile what is left */ }
  try { await gadgets.rehearse(() => { renderer.shadowMap.needsUpdate = true; post.render(0); }); } catch (e) { console.warn('gadget rehearsal skipped', e); }
  if (!params.has('keepcpu')) try { game.canvasFreed = releaseCanvasTextures(scene, renderer, game.canvasRefs = []); } catch (e) { console.warn('canvas release skipped', e); }
  try { mp.warmUp(); } catch (e) { /* multiplayer will retry when it joins */ }
  nudgeCollector(isTouch, params);   // clear the garbage loading left, behind the loading screen (gcnudge.js)
  if (B.failed) return;   // (the loading screen says why)
  setLoad(1, 'Ready');
  // photo textures: streamed after the start (tests and snapshots wait for them)
  if (params.has('snap')) await loadGreen(quality);
  if (params.has('snap')) { await loadTextures(renderer, true); await loadBlock(renderer, true); } else loadTextures(renderer, false, undefined, isTouch && quality.key === 'low' ? 256 : 0).then(() => loadBlock(renderer));
  step(1 / 60, !params.has('snap'));   // (live: the chores wait for the title)
  hud.showMenu(); title.show();
  if (params.has('play')) hud.startPlay();
  else if (crashed && !params.has('pos') && !params.has('snap')) {
    hud.welcomed = true;   // (no first-visit welcome over this)
    title.resume(spawns.last());
    const auto = (localStorage.getItem('uiuc.quality') || 'auto') === 'auto';
    setTimeout(() => hud.toast('Back where you left off', 'Your browser reloaded the game, so you have been put back where you were.' + (lighter && auto ? ' Graphics now start on Low to keep things steady (Settings can change that).' : ''), 8000), 1200);
  }
  else if (lighter && quality.key === 'low') setTimeout(() => hud.toast('Graphics set to Low', 'The game was stopped while it was loading last time, so graphics now start on Low to keep things steady (Settings can change that).', 8000), 1200);
  if (params.has('pos')) { const [x, z, yaw] = params.get('pos').split(',').map(Number); sim.tp(x, z, yaw || 0); }
  if (!params.has('snap')) requestAnimationFrame(loop);
  // Ready only now that the title is up and its first picture drawn: until here, whatever goes wrong still says so and
  // offers another try (start.js).
  window.__ready = true; stats.noteReady();
  setTimeout(() => game.fun.fetchGames().catch((e) => console.warn('games', e)), 900);   // (the full-screen games: the title did not wait for them, fun/soon.js)
  if (window.__tabTitle) window.__tabTitle('ready');   // (a tab in the background says so in its title: index.html)
}

// How far around the start the landmarks are built before the title (metres to the nearest cell a module draws in).
// The rest follow nearest first; a plain stand-in shows meanwhile.
const BOOT_R = 120;
// where this visit most likely starts: ?pos, a shared link, where you left off (Continue, or the page reloading after a
// crash), else the Alma Mater. A start somewhere else waits briefly for its landmarks (main.js arrive()).
function startSpot() {
  if (params.has('pos')) { const [x, z] = params.get('pos').split(',').map(Number); if (Number.isFinite(x) && Number.isFinite(z)) return { x, z }; }
  const link = linkedSpot(); if (link) return link;
  try {
    const l = JSON.parse(localStorage.getItem('uiuc.lastpos') || 'null');
    if (l && Number.isFinite(l.x) && Number.isFinite(l.z) && Math.hypot(l.x - SPAWN.x, l.z - SPAWN.z) > 25) return { x: l.x, z: l.z };
  } catch (e) { /* none saved */ }
  return { x: SPAWN.x, z: SPAWN.z };
}

function defaultFlyover(world) {
  const want = ['Alma Mater', 'Altgeld Hall', 'Foellinger Auditorium', 'Illini Union', 'Main Library', 'Memorial Stadium', 'State Farm Center'];
  const out = [];
  for (const n of want) {
    const p = world.places.find(q => q.n === n); if (!p) continue;
    out.push({ name: n, x: p.c[0] / 10, z: p.c[1] / 10, r: n.includes('Stadium') || n.includes('State') ? 190 : 75, h: n.includes('Stadium') || n.includes('State') ? 70 : 28, y: 8 });
  }
  return out;
}

boot().catch((e) => { console.error(e); window.__fail && window.__fail(e.message || String(e), e.why); });
