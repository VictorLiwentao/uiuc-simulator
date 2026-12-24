// The background thread the ground is laid in (groundlay.js), a file of its own (tools/build.mjs). The page starts it before
// the game's code is here (start.js) and hands it the map's files as they came: { files: [bytes, ...], list: [{ name, grid }] }.
// { want: { near, paved } } follows once the game knows. It answers with the parts, one message each, 0 for "still at it",
// and { done: true }.
import { layGround } from './groundlay.js';
import { Relief } from './relief.js';
import { open } from './mapcode.js';
import { paintLeaves } from './foliage-paint.js';

let want = null, go = null, last = 0;
const beat = () => { const t = Date.now(); if (t - last > 400) { last = t; postMessage(0); } };
const unzip = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));   // (none in an old browser: the page does the work)
onmessage = (e) => {
  if (e.data.want) { want = e.data.want; if (go) go(); }
  else lay(e.data).catch((err) => { postMessage({ failed: String((err && err.message) || err) }); close(); });
};
// The map is still on its way: time for the trees' leaves (most of a second on a slow phone). A browser that can't paint
// in a thread leaves them to the page.
try { const leaves = paintLeaves(); postMessage({ leaves }, held({ leaves })); } catch (e) { /* the page does it */ }

async function lay({ files, list }) {
  let world = null, land = null;
  for (const [i, f] of list.entries()) if (f.grid) land = { grid: f.grid, buf: await unzip(files[i]).arrayBuffer() }; else world = open(await unzip(files[i]).json());
  files.length = 0; beat();
  if (!world._laid) throw new Error('the map file comes without what prepareGround adds');   // (tools/build.mjs: the page and this thread must read the same map)
  const relief = new Relief(land); relief.k = 1; land = null;
  for (const part of layGround(world, relief, new Set(world._courts.drawn), () => want, beat)) {
    if (part) { postMessage(part, held(part)); last = Date.now(); }
    else if (!want) await new Promise((r) => { go = r; });
  }
  postMessage({ done: true }); close();
}
// every buffer in a message, to be handed over rather than copied
function held(part) {
  const out = new Set(), look = (v) => { if (ArrayBuffer.isView(v)) out.add(v.buffer); else if (v && typeof v === 'object') for (const x of Object.values(v)) look(x); };
  look(part); return [...out];
}
