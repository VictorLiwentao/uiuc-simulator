// Geometry hash: everything the world draws, read back and hashed, so a change to how it is built (merging, splitting,
// welding, pooling, packing, letting scratch memory go) can be shown to leave what is drawn exactly as it was.
//
// Each mesh is hashed as what it draws, not how it is stored: its triangles in drawing order, each corner with its
// attribute values (indexed or not, a view into a shared pool or a buffer of its own, welded or not: the same list), its
// draw groups and their materials' settings, its world matrix and flags, and for an instanced mesh each instance's
// matrix and colour. The world's hash is over the sorted list of mesh hashes (the order things were built in does not
// matter), and so is each top-level group's, to find where a difference is. Movers (people, traffic, squirrels, the
// player, other players) are left out: where they are depends on timing.
//
//   node tools/geo-hash.mjs <dirA> [<dirB>]    one folder: built twice, the determinism check; two folders: compared
//   --q high|low (default high)     --out <file.json>   (each group's hash, mesh and triangle counts)
// The page is loaded with ?snap (every landmark built before the title, Math.random seeded: page-prelude.mjs) and
// ?keepcpu (the CPU copies kept so they can be read). Exit code 0 identical, 1 different, 2 could not run.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import { PRELUDE } from './page-prelude.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const Q = opt('--q', 'high'), OUT = opt('--out', '');
if (!pos.length) { console.error('usage: node tools/geo-hash.mjs <dirA> [<dirB>] [--q high|low] [--out file.json]'); process.exit(2); }
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

// in the page: { groups: { name: { hash, meshes, tris } }, total }
function hashWorld() {
  const g = window.game, T = g.THREE;
  // (and the social games' markers, social/fx.js: which arena is out depends on the moment, as with what moves)
  const MOVERS = /^(traffic|walker|crowd|squirrel|player|ghost|mp-|remote|bus|bike-rider|social-)/i;
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  // FNV-1a over 32-bit words, two lanes (64 bits)
  const H = () => ({ a: 2166136261, b: 0x9747b28c });
  const word = (h, w) => { h.a = Math.imul(h.a ^ (w >>> 0), 16777619); h.b = Math.imul(h.b ^ ((w >>> 0) * 31 + 7), 2246822519) ^ (h.b >>> 15); };
  const num = (h, v) => { if (Number.isInteger(v) && Math.abs(v) < 2 ** 31) word(h, v); else { f32[0] = v; word(h, u32[0]); word(h, 0x5f); } };
  const str = (h, s) => { s = String(s); word(h, s.length); for (let i = 0; i < s.length; i++) word(h, s.charCodeAt(i)); };
  const hex = (h) => (h.a >>> 0).toString(16).padStart(8, '0') + (h.b >>> 0).toString(16).padStart(8, '0');
  const read = (a) => {   // (i, c) -> the stored value
    if (a.isInterleavedBufferAttribute) { const d = a.data.array, st = a.data.stride, o = a.offset; return (i, c) => d[i * st + o + c]; }
    const d = a.array, w = a.itemSize; return (i, c) => d[i * w + c];
  };
  const matSig = (h, m) => {
    if (!m) { str(h, 'nomat'); return; }
    str(h, m.type); str(h, m.name || '');
    for (const k of ['side', 'transparent', 'opacity', 'vertexColors', 'alphaTest', 'depthWrite', 'depthTest', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'blending', 'toneMapped', 'fog', 'flatShading', 'wireframe', 'roughness', 'metalness', 'emissiveIntensity', 'colorWrite', 'visible']) if (k in m) num(h, +m[k] || 0);
    for (const k of ['color', 'emissive', 'specular']) if (m[k] && m[k].isColor) { num(h, m[k].r); num(h, m[k].g); num(h, m[k].b); }
    for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'alphaMap', 'bumpMap', 'aoMap']) { const t = m[k]; if (t) { str(h, k); const im = t.image; num(h, (im && (im.width || im.videoWidth)) || 0); num(h, (im && im.height) || 0); num(h, t.repeat.x); num(h, t.repeat.y); num(h, t.offset.x); num(h, t.offset.y); } }
    if (m.defines) str(h, JSON.stringify(m.defines));
    // (three's default key is the text of the shader hook, whose short names change with every build: only its strings count)
    if (m.customProgramCacheKey) str(h, (String(m.customProgramCacheKey()).match(/`[^`]*`|'[^'\n]*'|"[^"\n]*"/g) || []).join('|').replace(/\$\{[^}]*\}/g, '$'));
  };
  const meshHash = (o) => {
    const h = H(), geo = o.geometry; let tris = 0;
    str(h, o.type); str(h, o.name || ''); num(h, o.visible ? 1 : 0); num(h, o.castShadow ? 1 : 0); num(h, o.receiveShadow ? 1 : 0);
    num(h, o.frustumCulled ? 1 : 0); num(h, o.renderOrder || 0); num(h, o.layers.mask);
    for (const e of o.matrixWorld.elements) num(h, e);
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const names = Object.keys(geo.attributes).filter(k => !geo.attributes[k].isInstancedBufferAttribute).sort();
    const at = names.map(k => ({ k, a: geo.attributes[k], r: read(geo.attributes[k]) }));
    const idx = geo.index, ix = idx ? idx.array : null;
    // the triangles drawn: each draw group (or the whole draw range) with its material
    const dr = geo.drawRange, groups = geo.groups.length ? geo.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
    const n0 = idx ? idx.count : (geo.attributes.position ? geo.attributes.position.count : 0);
    for (const gr of groups) {
      const s = Math.max(gr.start, dr.start), e = Math.min(gr.start + gr.count, dr.start + dr.count, n0);
      if (e <= s) continue;
      str(h, 'group'); matSig(h, mats[gr.materialIndex || 0]);
      for (const { k, a } of at) { str(h, k); num(h, a.itemSize); num(h, a.normalized ? 1 : 0); str(h, a.array ? a.array.constructor.name : (a.data && a.data.array.constructor.name)); }
      for (let i = s; i < e; i++) {
        const v = ix ? ix[i] : i;
        for (const { a, r } of at) for (let c = 0; c < a.itemSize; c++) num(h, r(v, c));
      }
      tris += (e - s) / 3;
    }
    // per-instance data: the instance matrices and colours, and instanced attributes
    if (o.isInstancedMesh) {
      num(h, o.count);
      const m = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i++) num(h, m[i]);
      if (o.instanceColor) { const c = o.instanceColor.array; for (let i = 0; i < o.count * 3; i++) num(h, c[i]); }
      for (const k of Object.keys(geo.attributes).filter(k => geo.attributes[k].isInstancedBufferAttribute).sort()) { const a = geo.attributes[k]; str(h, k); for (let i = 0; i < Math.min(a.count, o.count) * a.itemSize; i++) num(h, a.array[i]); }
      tris *= o.count;
    }
    return { h: hex(h), tris };
  };
  g.scene.updateMatrixWorld(true);
  const groups = {}, all = [];
  for (const root of g.scene.children) {
    const name = root.name || root.type;
    if (MOVERS.test(name)) continue;
    const list = []; let tris = 0, skipped = 0;
    root.traverse(o => {
      if (!(o.isMesh || o.isLine || o.isPoints) || !o.geometry) return;
      if (o.isSkinnedMesh || o.isBatchedMesh || MOVERS.test(o.name || '')) return;
      const a = o.geometry.attributes.position;
      if (a && !a.isInterleavedBufferAttribute && a.array && a.array.length < a.count * a.itemSize) { skipped++; return; }   // (its CPU copy is gone)
      const r = meshHash(o); list.push(r.h); tris += r.tris;
    });
    if (!list.length && !skipped) continue;
    list.sort(); const h = H(); for (const x of list) str(h, x);
    const key = groups[name] ? name + '#' + Object.keys(groups).filter(k => k.startsWith(name)).length : name;
    groups[key] = { hash: hex(h), meshes: list.length, tris: Math.round(tris), skipped };
    all.push(...list);
  }
  all.sort(); const h = H(); for (const x of all) str(h, x);
  return { total: hex(h), meshes: all.length, groups };
}

async function run(dir) {
  const port = await freePort();
  const srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), dir], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
    args: ['--use-angle=metal', '--ignore-gpu-blocklist'], protocolTimeout: 1800000 });
  const errors = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1100, height: 700, deviceScaleFactor: 1 });
    // tests never reach the real stats server or Cloudflare's analytics
    await page.setRequestInterception(true);
    page.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_FAILED|net::/.test(m.text())) errors.push(m.text().slice(0, 300)); });
    await page.evaluateOnNewDocument(PRELUDE);
    await page.goto(`http://localhost:${port}/?debug&snap&keepcpu&q=${Q}&wx=clear&t=14`, { waitUntil: 'load', timeout: 0 });
    await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 1800000, polling: 500 });
    const err = await page.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
    if (err) throw new Error('loading error: ' + err);
    await new Promise(r => setTimeout(r, 1500));
    const r = await page.evaluate(hashWorld);
    return { ...r, errors };
  } finally { await browser.close(); srv.kill(); }
}

try {
  const a = await run(pos[0]), b = await run(pos[1] || pos[0]);
  const names = [...new Set([...Object.keys(a.groups), ...Object.keys(b.groups)])];
  const diff = names.filter(n => !a.groups[n] || !b.groups[n] || a.groups[n].hash !== b.groups[n].hash);
  console.log(`${pos[1] ? 'compare' : 'determinism'} (${Q}): A ${a.total} (${a.meshes} meshes)  B ${b.total} (${b.meshes} meshes)`);
  for (const n of diff) console.log('  differs:', n, JSON.stringify(a.groups[n] || null), JSON.stringify(b.groups[n] || null));
  const sk = names.filter(n => (a.groups[n] && a.groups[n].skipped) || (b.groups[n] && b.groups[n].skipped));
  if (sk.length) console.log('  (meshes with no CPU copy left, not hashed:', sk.map(n => `${n} ${a.groups[n] ? a.groups[n].skipped : '-'}/${b.groups[n] ? b.groups[n].skipped : '-'}`).join(', ') + ')');
  for (const [k, r] of [['A', a], ['B', b]]) if (r.errors.length) console.log(`  page errors ${k}:`, r.errors.slice(0, 5).join(' | '));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ a, b }, null, 1));
  console.log(a.total === b.total && !diff.length ? 'IDENTICAL' : 'DIFFERENT');
  process.exit(a.total === b.total && !diff.length ? 0 : 1);
} catch (e) { console.error('geo-hash could not run:', e.message); process.exit(2); }
