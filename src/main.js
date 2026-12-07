// Boot: renderer, world, player, loop, debug handles.
import * as THREE from 'three';
import { Environment, U } from './env.js';
import { loadWorld } from './data.js';
import { buildBuildings } from './buildings.js';
import { buildGround } from './ground.js';
import { Trees } from './trees.js';
import { Collision } from './collision.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { CameraRig } from './camera.js';
import { initialQuality, AutoScaler, PRESETS } from './quality.js';
import { setPeopleQuality, peopleIndex } from './avatars.js';
import { SPAWN, isTouch, params, proj, unproj } from './config.js';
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
import { PostFX } from './postfx.js';
import { loadTextures } from './textures.js';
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
import { buildLandmarks, preload as preloadLandmarks } from './landmarks/index.js';
import { tagWindows } from './materials.js';
import { weldLandmarks, weldGeometry } from './weld.js';
import { Interiors } from './interiors/index.js';
import { Title } from './title.js';
import { Gadgets } from './gadgets/index.js';

// real ground relief (?flat turns it off); the shader patch must be in place before anything compiles
const TERRAIN = !params.has('flat');
if (TERRAIN) installTerrainShaders();

const setLoad = (f, m) => window.__setLoad && window.__setLoad(f, m);
const yieldFrame = () => new Promise(r => requestAnimationFrame(() => r()));

function dropArray() { this.array = new this.array.constructor(0); }
function releaseLandmarkArrays(list, T) {
  for (const l of list) {
    if (!l.object) continue;
    l.object.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry) return;
      if (o.userData && Object.keys(o.userData).length) return;            // animated or module-driven: leave alone
      for (const [k, a] of Object.entries(o.geometry.attributes)) {
        if (k === 'position' || a.isInterleavedBufferAttribute || a.usage === T.DynamicDrawUsage) continue;
        if (a.onUploadCallback === T.BufferAttribute.prototype.onUploadCallback) a.onUpload(dropArray);
      }
    });
  }
}

async function boot() {
  const canvas = document.getElementById('gl');
  const quality = initialQuality();
  setPeopleQuality(quality); peopleIndex().catch((e) => console.warn('people:', e)); // the people load alongside the world
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.aa, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('snap') });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scaler = new AutoScaler(renderer, quality);
  let post = null;
  const resize = () => { renderer.setPixelRatio(scaler.pixelRatioFor(innerWidth, innerHeight)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (post) post.setSize(innerWidth, innerHeight); };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.25, 12000);
  post = new PostFX(renderer, scene, camera, quality);
  resize(); addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hud && hud.contextLost(); });

  setLoad(0.03, 'Fetching the campus map…');
  const world = await loadWorld((f) => setLoad(0.03 + f * 0.62, `Fetching the campus map… ${Math.round(f * 100)}%`));
  setLoad(0.66, 'Lighting the golden hour…'); await yieldFrame();
  const env = new Environment(renderer, scene);
  env.sun.shadow.mapSize.set(quality.shadow, quality.shadow);
  if (params.has('t')) env.setHour(+params.get('t'));
  else env.setClock(localStorage.getItem('uiuc.clock') || 'real'); // Champaign's real time unless the player chose otherwise

  setLoad(0.7, 'Laying the lawns and sidewalks…'); await yieldFrame();
  const terrain = new Terrain(TERRAIN ? world.terrain : null); terrain.setEnabled(TERRAIN);
  const ground = buildGround(world, scene, quality, terrain);
  setLoad(0.78, 'Raising ten thousand buildings…'); await yieldFrame();
  const hiddenIds = await preloadLandmarks();
  const buildings = buildBuildings(world, scene, new Set(hiddenIds));
  const collision = new Collision(buildings.records);
  // ponds and lakes block walking (rings in decimetres)
  for (const [cls, f] of world.areas) if (cls === 'water') { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); if (r.length >= 3) collision.polys[collision.addPoly(r, 0.4)].water = true; }
  setLoad(0.86, 'Planting the elms and oaks…'); await yieldFrame();
  const trees = new Trees(world, scene, quality);
  setLoad(0.9, 'Setting out benches and lamps…'); await yieldFrame();
  const props = buildProps(world, scene, quality, collision);
  setLoad(0.92, 'Carving the landmarks…'); await yieldFrame();
  const landmarks = await buildLandmarks({ THREE, scene, world, buildings, collision, U, onProgress: (f) => setLoad(0.92 + f * 0.05, `Carving the landmarks… ${Math.round(f * 100)}%`) });
  if (world._lmTrees) trees.addExtra(world._lmTrees);
  setLoad(0.97, 'Lighting the windows…'); await yieldFrame();
  // which glass is a window, so it can light up at night; then index shared corners: same look, less vertex work (see
  // weld.js). Both in slices, so the page stays responsive.
  let tSlice = performance.now();
  const breathe = async () => { if (performance.now() - tSlice > 80) { await yieldFrame(); tSlice = performance.now(); } };
  for (const l of landmarks.list) { tagWindows(l.object); await breathe(); }
  if (!params.has('noweld')) {
    landmarks.weld = { meshes: 0, verts: 0, saved: 0, ms: 0 };
    for (const l of landmarks.list) { const w = weldLandmarks([l]); for (const k in w) landmarks.weld[k] += w[k]; await breathe(); }
    for (const m of buildings.group.children) if (m.isMesh && !m.isInstancedMesh) landmarks.weld.saved += weldGeometry(m.geometry);
    if (ground.paved) landmarks.weld.saved += weldGeometry(ground.paved.geometry);
  }

  const input = new Input(canvas);
  const player = new Player(scene, collision);
  const rig = new CameraRig(camera, collision);
  player.pos.set(SPAWN.x, 0, SPAWN.z); player.facing = SPAWN.yaw; rig.yaw = SPAWN.yaw;
  trees.update(player.pos, true);

  const game = { THREE, renderer, post, scene, camera, env, world, terrain, ground, buildings, collision, trees, props, landmarks, input, player, rig, quality, scaler, state: 'title', t: 0 };
  // Compile shaders for exactly what the frame will draw. On High the scene is drawn into the post-processing buffer
  // (linear colour, tone mapped later), so a compile aimed at the screen builds different shader variants that are never
  // used, and the first real frame then compiles everything again, all at once (a 1.5 s freeze on the title).
  game.warmCompile = (obj, target = scene) => {
    const rt = post && post.enabled && post.composer ? post.composer.readBuffer : null, prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    try { return renderer.compileAsync ? renderer.compileAsync(obj, camera, target) : (renderer.compile(obj, camera, target), Promise.resolve()); }
    finally { renderer.setRenderTarget(prev); }
  };
  if (typeof __DEV__ === 'undefined' || __DEV__ || params.has('debug')) window.game = game;
  const hud = game.hud = new HUD(game);
  const acts = game.activities = new Activities(game);
  const weather = game.weather = new Weather(game);
  const mp = game.mp = new Multiplayer(game);
  player.onBell = () => { acts.audio.bikeBell(); mp.bell(); };
  const music = game.music = new Music(game);
  const chatter = game.chatter = new Chatter(game);
  chatter.onHeard = () => {
    acts.state.heard = (acts.state.heard || 0) + 1; acts.save(); hud.refreshJournal();
    if (acts.state.heard >= 20 && !acts.isDone('overheard')) acts.done('overheard', 'Campus eavesdropper', 'Twenty overheard conversations: you now know more about CS 225 than some people taking it.');
  };
  const grass = game.grass = new Grass(game);
  // The grass mask (just above) was the last reader of the landmarks' colours and normals: once each static mesh is on
  // the GPU, drop its CPU copy of everything but positions and the index (still used by the roof-height rays). ~250 MB
  // less JS memory, which phones need. (A lost GL context reloads the page, so nothing has to be re-uploaded.)
  if (!params.has('keepcpu')) releaseLandmarkArrays(landmarks.list, THREE);
  if (scaler.attach(game)) resize();
  const spawns = game.spawns = new Spawns(game);
  game.surface = new Surface(game);
  player.surface = game.surface;   // rest on the drawn ground height
  collision.passable = (x, z) => game.surface.road(x, z) >= 0; // bridges
  const collect = game.collect = new Collectibles(game);
  const stats = game.stats = new Stats(game);
  const street = game.street = new StreetLife(game);
  const fun = game.fun = new Fun(game);
  const social = game.social = new Social(game);
  const tracker = game.tracker = new Tracker(game);
  const travel = game.travel = new Travel(game);
  const nightLight = game.nightLight = new NightLight(game);
  const lamps = game.lamps = new Lamps(game);
  const interiors = game.interiors = new Interiors(game);   // enterable buildings and shops
  const title = game.title = new Title(game);               // the title menu and the start / travel picker
  const gadgets = game.gadgets = new Gadgets(game);         // the Illini Suit and the human cannon
  let lastStep = 0, wasGround = true;

  // ------------------------------------------------------------------ title flyover
  const fly = landmarks.flyover && landmarks.flyover.length ? landmarks.flyover : defaultFlyover(world);
  let flyT = 0;
  function flyover(dt) {
    flyT += dt;
    const seg = 10, i = Math.floor(flyT / seg) % fly.length, u = (flyT % seg) / seg;
    const f = fly[i];
    const a = (f.a0 ?? 0) + u * 0.9;
    const r = f.r, h = f.h;
    camera.position.set(f.x + Math.sin(a) * r, h, f.z + Math.cos(a) * r);
    camera.lookAt(f.x, f.y ?? 8, f.z);
    if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
    hud.setFlyLabel(f.name, u);
  }

  // ------------------------------------------------------------------ loop
  const clock = new THREE.Clock();
  let frame = 0, fpsAcc = 0, fpsN = 0;
  function step(dt) {
    game.t += dt; frame++;
    const focus = (game.state === 'play' || game.state === 'custom' || game.state === 'paused') ? player.pos : camera.position;
    if (game.state === 'play') {
      const force = acts.windForce ? acts.windForce(dt) : null;
      const vNow = player.update(dt, input, rig.yaw, force);
      player.vNow = (player.vNow || 0) + (vNow - (player.vNow || 0)) * Math.min(1, dt * 6);
      const ph = Math.floor(player.phase / Math.PI);
      if (ph !== lastStep) { lastStep = ph; if (player.onGround && !player.riding && !player.boarding && player.speed > 0.6) acts.audio.step(game.surface.kind(player.pos.x, player.pos.z), player.speed > 5 ? 1.3 : 0.9); }
      if (!wasGround && player.onGround && !player.boarding) acts.audio.land();
      wasGround = player.onGround;
      acts.audio.hover(!!player.boarding, Math.min(1, player.speed / 28), player.boarding && input.isSprint() && player.speed > 8, player.vy); // hoverboard hum
      rig.update(dt, input, player, input.isSprint() && player.speed > 3);
    } else if (game.state === 'title') { if (!title.camera(dt)) flyover(dt); }   // the picker flies the camera to the place you pick
    else if (game.state === 'pick') title.camera(dt);
    else if (game.state === 'custom') hud.customCamera(dt);
    gadgets.update(dt);   // after the player and camera moved
    weather.update(dt);
    env.update(dt, focus, camera.position);
    interiors.update(dt);
    nightLight.update(dt);
    lamps.update(dt, focus);
    trees.update(focus);
    grass.update(dt, focus);
    props.update && props.update(dt, focus);
    landmarks.update && landmarks.update(dt, game);
    acts.update(dt);
    mp.update(dt);
    chatter.update(dt);
    spawns.update(dt);
    tracker.update(dt);
    collect.update(dt);
    stats.update(dt);
    street.update(dt, focus);
    fun.update(dt);
    social.update(dt);
    travel.update(dt);
    music.update(dt);
    hud.update(dt);
    input.endFrame();
    const every = quality.shadowEvery || 1;
    renderer.shadowMap.autoUpdate = false;
    if (frame % every === 0) renderer.shadowMap.needsUpdate = true;
    // the land is drawn relative to the player (or the title camera); keep the camera above the ground it sees
    terrain.update(focus.x, focus.z); ground.update(focus.x, focus.z);
    if (terrain.k) { const w = terrain.warp(camera.position.x, camera.position.z) + 0.45; if (camera.position.y < w) camera.position.y = w; }
    post.render(dt);
  }
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.1);
    step(dt);
    if (scaler.sample(dt * 1000)) resize();
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ debug handles (console)
  const DEV = typeof __DEV__ === 'undefined' || __DEV__ || params.has('debug');
  const sim = {
    tp(x, z, yaw) { player.pos.set(x, 0, z); if (yaw !== undefined) { rig.yaw = yaw; player.facing = yaw; } trees.update(player.pos, true); },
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
    play() { hud.startPlay(); },
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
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
    quality(k) { localStorage.setItem('uiuc.quality', k); location.reload(); },
    game,
  };
  game.sim = sim;
  if (DEV) window.sim = sim;

  // compile every material's shader before the first frame (in parallel where the browser can): otherwise the first
  // frame does it all at once and the page freezes for a second or more just as the title appears
  setLoad(0.99, 'Warming up…'); await yieldFrame();
  try { fun.prime(); } catch (e) { console.warn(e); }
  try { await Promise.race([game.warmCompile(scene), new Promise(r => setTimeout(r, 5000))]); } catch (e) { /* the first frame will compile what is left */ }
  try { await gadgets.rehearse(() => { renderer.shadowMap.needsUpdate = true; post.render(0); }); } catch (e) { console.warn('gadget rehearsal skipped', e); }
  setLoad(1, 'Ready');
  // photo textures: streamed after the start (tests and snapshots wait for them)
  if (params.has('snap')) await loadTextures(renderer, true); else loadTextures(renderer);
  step(1 / 60);
  window.__ready = true;
  hud.showMenu(); title.show();
  if (params.has('play')) hud.startPlay();
  if (params.has('pos')) { const [x, z, yaw] = params.get('pos').split(',').map(Number); sim.tp(x, z, yaw || 0); }
  if (!params.has('snap')) loop();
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

boot().catch((e) => { console.error(e); window.__fail && window.__fail(e.message || String(e)); });
