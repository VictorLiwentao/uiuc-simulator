// Landmarks after the title is up. landmarks/index.js builds the modules nearest first; main.js builds those around the
// start before the title, and this builds the rest: in short slices behind the title and during play, nearest to where
// you are, and all at once (behind "Getting ready…") when you arrive somewhere they are still missing.
//
// Each batch gets the same finishing as the ones built at load, in the order those steps need (each before the
// module's first draw): welds in place, trees planted, lawn kept off its paving, colours packed, buffers pooled, CPU
// copies let go on upload, roofs baked into the roof map and every footprint's drawn roof filled in, shaders compiled,
// canvases let go. Then it is shown and its stand-ins go; landmarks/index.js then tells whoever listens (onBuilt).
import * as THREE from 'three';
import { countViews } from './retire.js';
import { packColors, checkPacked } from './pack.js';
import { poolMeshes } from './pool.js';
import { bakeRoofMapSliced } from './roofmap.js';
import { fillHeights } from './solids.js';
import { reoccluders } from './occlude.js';
import { isTouch, params } from './config.js';
import { bus } from './bus.js';
import { nextTask } from './frame.js';

// How far ahead landmarks are wanted: arriving somewhere waits for those within ARRIVE_R (as the boot does around the
// start); the background builds the rest, nearest to you first, all of them in the end.
export const ARRIVE_R = 120;
// Pacing (ms of building before the page is handed back): behind the title, in play (a phone has less to spare), and
// while "Getting ready…" covers the screen (each time a whole picture is drawn that nobody waits for, so not too often).
// In play it gets what a frame has left over (room, main.js loop), between LEAST and play: more than that, and every frame
// came late for as long as the campus was being built, the first quarter of a minute after Play.
// (behind the title a slow phone, whose every picture takes 50 ms or more, gets longer slices, or the start would still be half
// built when Play is pressed: most, and the flyover keeps two thirds of its pictures)
const SLICE = { title: 14, most: 45, play: isTouch ? 5 : 8, ready: 120 }, LEAST = 4, NEAR = 250;
// (what is still missing within NEAR metres of you gets the whole of it: an unfinished hall in plain sight is worse than a late frame)
// how much building (ms at desktop speed, areas.js) the background takes on as one batch
const GROUP_MS = 150;
// how long a trip or a door waits for landmark code still on its way (ms): then it goes on with the plain stand-ins,
// and the buildings go up when their code comes
const CODE_WAIT = 8000;

const CSS = `
#lm-ready { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; pointer-events: auto;
  background: rgba(14, 22, 38, 0.55); opacity: 0; transition: opacity .25s; }
#lm-ready.on { opacity: 1; }
#lm-ready .card { font: 600 17px/1.3 system-ui, sans-serif; color: #fff; background: rgba(19, 41, 75, 0.92); border-radius: 14px;
  padding: 14px 20px; display: flex; align-items: center; gap: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.3); }
#lm-ready .spin { width: 18px; height: 18px; border-radius: 50%; border: 3px solid rgba(255,255,255,.25); border-top-color: #e84a27;
  animation: lm-spin .8s linear infinite; }
#lm-ready .bar { width: 120px; height: 4px; border-radius: 2px; background: rgba(255,255,255,.2); overflow: hidden; }
#lm-ready .bar i { display: block; height: 100%; width: 0; background: #e84a27; transition: width .2s; }
@keyframes lm-spin { to { transform: rotate(360deg); } }`;

export class Streaming {
  // d: { landmarks, weldPool, takeTrees, standIns (Map key -> mesh), countOwners, releaseLandmarkArrays,
  //      releaseCanvasTextures, hiddenIds, PACK, laying (groundwork.js) }
  constructor(game, d) {
    this.g = game; this.d = d; this.L = d.landmarks;
    this.arriving = 0; this.el = null; this.showT = null; this.wantAt = null; this.home = d.home || null;
    this.byName = new Map();   // module name -> stand-in keys
    for (const k of d.standIns.keys()) for (const n of k.split(' | ')) { let a = this.byName.get(n); if (!a) this.byName.set(n, a = []); a.push(k); }
    this.L.onBatch = (batch, opt) => this.finish(batch, opt);
    this.L.arrive = (x, z, R) => this.arrive(x, z, R);
    this.L.prefetch = (x, z, R) => this.prefetch(x, z, R);
    this.records = new Map();   // footprint id -> its building records
    for (const r of game.buildings.records) { let a = this.records.get(r.id); if (!a) this.records.set(r.id, a = []); a.push(r); }
    this.stats = { batches: 0, modules: 0, finishMs: 0, bakeMs: 0, arrivals: 0, waitMs: 0 };
    this.off = params.has('nostream');   // (?nostream: no building in the background, only where you arrive; for tests)
    // a tab in the background draws no frames, so nothing calls update(): from the first update on (the title is up),
    // building goes on from behind() while the tab is away, and the campus is all there when the player comes back
    this.started = false; this.pumping = false; this.room = SLICE.play; this.page = 0;
    // (only what the title shows was built before it: whoever presses Play at once waits for the rest of the start)
    bus.on('play', () => { if (!this.arriving) this.arrive(game.player.pos.x, game.player.pos.z); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.started) this.behind(); });
  }

  // ---------------------------------------------------------------- per frame: the background builder
  update() {
    this.started = true;
    if (document.hidden) { this.behind(); return; }   // (the first frame after loading, in a background tab)
    this.build();
  }
  // one group (a promise), or nothing when there is nothing to start now
  build() {
    const g = this.g, L = this.L;
    // (no frames to keep smooth in a background tab: the longer slices of an arrival)
    L.pace.sliceMs = this.arriving || document.hidden ? SLICE.ready : g.state !== 'play' ? Math.max(SLICE.title, Math.min(SLICE.most, this.page * 0.6)) : g.landmarks.ready(g.player.pos.x, g.player.pos.z, NEAR) ? Math.max(LEAST, Math.min(SLICE.play, this.room)) : SLICE.play;
    if (this.off || L.busy()) return null;
    if (!L.left()) { this.close(); return null; }
    // a few modules at a time (finishing a batch has costs of its own), nearest to where you are, or to where the
    // title camera is; a trip somewhere waits behind one such group at most
    // (wantAt: the place picked in the start / travel picker, title.js; home: where this visit most likely starts)
    const f = this.wantAt || (g.state === 'play' || g.state === 'paused' ? g.player.pos : this.home || g.camera.position);
    L.ask(f.x, f.z);
    if (!L.due()) return null;   // (their code is still on its way)
    return L.buildNear(f.x, f.z, Infinity, { limitMs: GROUP_MS }).catch(e => console.error('landmark build failed', e));
  }
  // group after group while the tab is in the background (back in front, the frame loop's update() takes over)
  async behind() {
    if (this.pumping) return;
    this.pumping = true;
    try {
      while (document.hidden && !this.off && this.L.left()) {
        const p = this.build();
        await (p || new Promise(r => setTimeout(r, 250)));   // (an arrival's build is under way: look again shortly)
        await nextTask();
      }
    } finally { this.pumping = false; }
  }

  // ---------------------------------------------------------------- arriving somewhere
  // You were moved to (x, z) (main.js sim.tp: every start, trip and teleport comes through it). If landmarks there are
  // still missing, cover the screen with "Getting ready…" and hold the player until they are built (a few seconds at
  // most; CODE_WAIT longer on a line that has gone quiet). Resolves when they are.
  arrive(x, z, R = ARRIVE_R) {
    const L = this.L, W = this.d.laying, h = this.home, streets = !W || W.done || (h && Math.hypot(x - h.x, z - h.z) + R < W.reach);
    if (L.ready(x, z, R) && streets) return Promise.resolve();
    this.arriving++; this.stats.arrivals++;
    const t0 = performance.now();
    this.g.arriving = true;
    clearTimeout(this.showT);
    this.showT = setTimeout(() => this.overlay(true), 120);   // (a short wait shows nothing)
    const p = L.buildNear(x, z, R, { wait: CODE_WAIT, onProgress: (f) => this.progress(f) });
    return p.catch(e => console.error('arrival build failed', e)).then(() => (streets ? null : W.until(() => false))).then(() => {
      this.stats.waitMs += performance.now() - t0;
      if (--this.arriving === 0) { this.g.arriving = false; clearTimeout(this.showT); this.overlay(false); }
    });
  }
  // somewhere you are about to be (a cannon's landing, a race course): build it first, without holding anything
  prefetch(x, z, R = ARRIVE_R) {
    if (this.L.ready(x, z, R)) return Promise.resolve();
    return this.L.buildNear(x, z, R, { wait: CODE_WAIT }).catch(e => console.error('landmark prefetch failed', e));
  }
  overlay(on) {
    if (on && !this.el) {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      this.el = document.createElement('div'); this.el.id = 'lm-ready';
      this.el.innerHTML = '<div class="card"><div class="spin"></div><div><div>Getting ready…</div><div class="bar"><i></i></div></div></div>';
      document.body.appendChild(this.el);
    }
    if (!this.el) return;
    if (on) { this.el.style.display = ''; requestAnimationFrame(() => this.el && this.el.classList.add('on')); }
    else { this.el.classList.remove('on'); const el = this.el; setTimeout(() => { if (!this.arriving) el.style.display = 'none'; }, 260); }
  }
  progress(f) { const b = this.el && this.el.querySelector('.bar i'); if (b) b.style.width = Math.round(f * 100) + '%'; }

  // ---------------------------------------------------------------- finishing a batch
  async finish(batch) {
    const g = this.g, d = this.d, L = this.L, t0 = performance.now();
    const roots = batch.map(r => r.object), pause = () => L.pause();
    // (time per step, for tuning: game.streaming.stats.steps)
    const steps = this.stats.steps || (this.stats.steps = {}); let ts = performance.now();
    const lap = (k) => { const n = performance.now(); steps[k] = Math.round((steps[k] || 0) + n - ts); ts = n; this.stage = k; };
    // (between steps: hand the page back if this slice is used up; the batch stays hidden until step 7, so a frame drawn
    // in between is unaffected)
    const gap = async () => { await pause(); ts = performance.now(); };
    // 1. the weld workers' results in place (they may still be at work on these meshes)
    if (d.weldPool) await d.weldPool.drain();
    lap('weldWait');
    if (d.PACK) try { checkPacked(roots); } catch (e) { console.error('pack check failed', e); }
    lap('checkPacked');
    // 2. the trees they planted; the lawn kept off their paving, steps and plinths (grass is off on Low)
    d.takeTrees(); lap('trees');
    if (g.grass && g.grass.addLandmarks) try { await g.grass.addLandmarks(batch, pause); } catch (e) { console.warn('grass mask skipped', e); }
    lap('grass');
    await pause(); ts = performance.now();
    // 3. colours packed, buffers pooled, CPU copies let go as they are uploaded (positions after the roof bake)
    countViews(g.scene); lap('countViews'); await gap();
    if (d.PACK) try { packColors(batch); } catch (e) { console.error('colour pack failed', e); }
    lap('packColors'); await gap();
    if (!params.has('nopool')) try { (g.pool || (g.pool = [])).push(poolMeshes(THREE, roots, g.scene)); } catch (e) { console.error('buffer pooling failed', e); }
    lap('pool'); await gap();
    d.countOwners(g.scene); lap('countOwners');
    // (the roof bake reads the meshes' ground bounds: work them out while the positions are here)
    const targets = targetsOf(roots); lap('targets');
    if (!params.has('keepcpu')) d.releaseLandmarkArrays(batch, THREE, true);
    lap('release'); await gap();
    // 4. roofs: bake these into the roof map, then every footprint they draw gets its drawn roof (solids.js)
    const tb = performance.now();
    try {
      if (g.roof && targets.length) {
        const map = await bakeRoofMapSliced(g.renderer, g.scene, roots, targets, pause);
        if (map) {
          g.roof.merge(map);
          const recs = [];
          for (const r of batch) for (const id of r.meta.osm || []) for (const rec of this.records.get(id) || []) recs.push(rec);
          g.solidBytes = (g.solidBytes || 0) + fillHeights(recs, () => g.roof);
          await pause(); reoccluders(recs);
        }
      }
    } catch (e) { console.warn('roof bake skipped', e); }
    // the player's remembered roof heights may predate these (?roofrays: its ray list takes them in too)
    if (g.player && g.player._rays) { g.player._rays.clear(); if (!g.roof) g.player._rayT = null; }
    this.stats.bakeMs += performance.now() - tb; lap('bake');
    await pause(); ts = performance.now();
    // 5. shaders compiled before the first frame that draws them (compile only sees what is visible)
    try {
      const ps = [];
      for (const o of roots) { o.visible = true; ps.push(g.warmCompile(o)); o.visible = false; }
      lap('compileSync');
      await Promise.race([Promise.all(ps), new Promise(r => setTimeout(r, 3000))]);
    } catch (e) { /* the first frame compiles what is left */ }
    ts = performance.now();
    // 6. canvas-drawn textures: on the GPU now, so the canvases can go
    if (!params.has('keepcpu')) for (const o of roots) try { g.canvasFreed = (g.canvasFreed || 0) + d.releaseCanvasTextures(o, g.renderer, g.canvasRefs || (g.canvasRefs = []), true); } catch (e) { console.warn('canvas release skipped', e); }
    lap('canvas');
    // 7. shown; their stand-ins go
    for (const r of batch) {
      r.object.visible = true;
      for (const k of this.byName.get(r.meta.name) || []) {
        const m = d.standIns.get(k); if (!m) continue;
        d.standIns.delete(k); m.removeFromParent(); m.geometry.dispose();
      }
    }
    if (!L.left()) this.close();
    lap('show');
    this.stats.batches++; this.stats.modules += batch.length; this.stats.finishMs += performance.now() - t0;
    this.stage = 'shown'; this.shownAt = performance.now();
  }
  // all built: the weld workers stop; canvases only landmarks drew from go
  close() {
    if (this.allDone) return;
    this.allDone = true;
    const g = this.g, d = this.d;
    if (d.weldPool && !d.weldPool.done) { d.weldPool.done = true; d.weldPool.finish(); }
    if (!params.has('keepcpu')) try { g.canvasShrunk = d.shrinkLandmarkCanvases(g.scene); } catch (e) { console.warn('canvas shrink failed', e); }
  }
}

// the meshes the roof map is baked from, with their ground bounds (as player.landmarkRayTargets, for these roots only)
export function targetsOf(roots) {
  const out = [], bb = new THREE.Box3();
  for (const r of roots) r.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh) return;
    bb.setFromObject(m); if (bb.isEmpty()) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    out.push({ m, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z });
  });
  return out;
}
