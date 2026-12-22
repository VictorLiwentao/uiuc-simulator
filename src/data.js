// The baked world pack: the campus map and the terrain, gzipped. The page has their downloads under way before the
// game's code is here (start.js, window.__boot.files) and shows how far they are; a dev copy starts them here.
import { download, fetchJSON } from './net.js';
export async function loadWorld(onProgress) {
  const B = window.__boot || {}, base = window.__PACK || './data/pack/';
  try {
    const list = B.files ? window.__FILES.map : (await fetchJSON(base + 'manifest.json')).files;
    const total = list.reduce((a, f) => a + f.bytes, 0), got = list.map(() => 0);
    const files = list.map((f, i) => (B.files ? B.files[f.name] : download(base + f.name, { size: f.bytes, onBytes: (n) => { got[i] = n; onProgress(Math.min(1, got.reduce((a, b) => a + b, 0) / total)); } })));
    B.files = null;
    const out = {};
    for (const [i, f] of list.entries()) {
      const body = await gunzip(await files[i]); files[i] = null;
      if (f.name.endsWith('.bin.gz')) out[f.name.replace('.bin.gz', '')] = { grid: f.grid, buf: await body.arrayBuffer() };
      else out[f.name.replace('.json.gz', '')] = JSON.parse(await body.text());
    }
    if (out.terrain) out.world.terrain = out.terrain;
    tidy(out.world);
    return out.world;
  } catch (e) { e.why = 'map'; throw e; }   // (what the loading screen says: start.js)
}
// What the map has wrong, put right before anything reads it (x, z in decimetres):
const IN_WALK = [[3343, 1357]];   // trees in the entrance walk a landmark lays: the Music Building's south door
const TWICE = [[711, 5253]];      // hydrants mapped twice, a step apart: Agricultural Engineering Sciences Building
const OFFICE = /^(state |u\.?s\.? )?(senator|representative|congress\w*) /i;   // an office signed with a politician's name: out of date soon, and not for a game to show
function tidy(w) {
  const drop = (flat, n, bad) => { for (let i = flat.length - n; i >= 0; i -= n) if (bad.some(([x, z]) => Math.abs(flat[i] - x) < 5 && Math.abs(flat[i + 1] - z) < 5)) flat.splice(i, n); };
  drop(w.trees, 4, IN_WALK); drop(w.street.hydrants, 3, TWICE);
  w.street.names = w.street.names.map((n) => OFFICE.test(n) ? 'Legislative Office' : n);
}
// (Safari before 16.4 can't unpack a gzip by itself)
async function gunzip(bytes) {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
  return new Response((await import('three/addons/libs/fflate.module.js')).gunzipSync(bytes));
}

// Decode helpers: decimetre ints -> metres.
export const ring = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
