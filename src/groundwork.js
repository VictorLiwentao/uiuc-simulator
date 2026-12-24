// Who lays the ground: the background thread start.js began (window.__boot.ground), or this page where there is none, it
// refuses, or it stays silent. Either way ground.take gets the same parts in the same order (groundlay.js: layGround).
//   const work = layBy({ near, paved });       as soon as the game knows both
//   work.into(ground, { world, terrain, skip, breathe });
//   await work.until((part, seen) => ...)      until a part came that this says yes to, or all of them have
//   await work.near(r); work.reach             the streets within r metres of the start; how far out they have come
//   work.late = (meshes) => {}                 what to do with streets that come when the title is up
import { layGround } from './groundlay.js';

const QUIET = 15000;   // ms without a word from the thread before the page does it itself (it says something at least every few seconds)

export function layBy(want) {
  const G = window.__boot.ground || null;
  const work = { late: null, done: false, by: 'thread', parts: 0, reach: 0, waited: 0 };
  let leaves = null, trees = false;
  // the trees' leaves, painted by the thread while it waited for the map (null: not there, trees.js paints them)
  work.leaves = () => { const a = leaves; leaves = null; trees = true; return a; };
  let ground = null, how = null, heard = performance.now(), locally = null, waiting = [];
  if (window.__boot.ground) window.__boot.ground = null;
  const settleWaits = (part) => { waiting = waiting.filter((w) => { if (!work.done && !w.test(part)) return true; w.ok(); return false; }); };
  const seen = new Set();   // the squares that have come (should the thread stop half way, the page does only the rest)
  const got = (part) => {
    if (!part || work.done) return;
    if (part.leaves) { if (!trees) leaves = part.leaves; return; }
    const id = part.road || Object.keys(part)[0];   // ('areas', 'paved', 'reach')
    if (part.done) { work.done = true; work.reach = Infinity; if (G && G.w) G.w.terminate(); }
    else { if (seen.has(id)) return; seen.add(id); work.parts++; const made = ground.take(part); if (part.reach) work.reach = part.reach; if (work.late && made) work.late(made, part); }
    settleWaits(part);
  };
  const stop = (why) => {
    if (work.by !== 'thread') return; work.by = 'page';
    if (why) console.warn('the ground is laid on the page:', why);
    if (G && G.w) { G.w.onmessage = G.w.onerror = null; G.w.terminate(); }
    if (how) locally = byPage();
  };
  // (a map file from before the thread's own, or a page without one: all of it here, a part at a time)
  async function byPage() {
    for (const part of layGround(how.world, how.terrain, how.skip, () => want)) { if (part) got(part); await how.breathe(); }
    got({ done: true });
  }
  work.into = (g, h) => {
    ground = g; how = h;
    if (!G || G.dead) { work.by = 'thread'; stop(G ? G.dead : ''); return; }
    heard = performance.now();
    const hear = (d) => { heard = performance.now(); if (d && d.failed) stop(d.failed); else if (d && d.dead) stop(d.dead); else got(d); };
    G.on = hear; for (const d of G.q.splice(0)) hear(d);
  };
  if (G && G.w && !G.dead) try { G.w.postMessage({ want }); } catch (e) { G.dead = String(e); }
  work.until = async (test) => {
    if (work.done) return;
    let ok = false; const p = new Promise((r) => { waiting.push({ test: (part) => test(part, seen), ok: () => { ok = true; r(); } }); });
    settleWaits(null);
    while (!ok) {
      if (locally) { await Promise.race([p, locally]); await p; break; }
      const from = performance.now(); let t = 0; await Promise.race([p, new Promise((r) => { t = setTimeout(r, QUIET / 5); })]); clearTimeout(t);
      const now = performance.now(); if (now - from > QUIET / 2) heard = now;   // (the page itself was held up, or out of sight: that says nothing about the thread)
      if (!ok && work.by === 'thread' && now - heard >= QUIET) stop('no answer');
    }
  };
  work.near = async (r) => { const t = performance.now(); if (work.reach < r) await work.until(() => work.reach >= r); work.waited += Math.round(performance.now() - t); };
  return work;
}
