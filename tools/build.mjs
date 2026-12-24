// Production build: bundle + minify src/ with esbuild, content-hash file names, copy the data pack,
// write cache headers, and fail if local-only code (labs/, tools/) leaks into dist/.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { layMap } from './lay.mjs';

(await import('node:child_process')).execFileSync(process.execPath, ['tools/export-courses.mjs', '--check'], { stdio: 'inherit' });   // the ghost server's courses match the races
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(`${out}/assets`, { recursive: true });

const res = await esbuild.build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', splitting: true,
  outdir: `${out}/assets`, entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', target: 'es2020',
  define: { __DEV__: 'false' }, metafile: true, legalComments: 'none', sourcemap: false,
});
// the ground's background thread: a file of its own, started by src/start.js before the game's code is here
const thread = await esbuild.build({
  entryPoints: ['src/ground-worker.js'], bundle: true, minify: true, format: 'iife', outdir: `${out}/assets`, entryNames: '[name]-[hash]',
  target: 'es2020', define: { __DEV__: 'false' }, metafile: true, legalComments: 'none', sourcemap: false,
});
if (Object.keys(thread.metafile.inputs).some(f => /three\.(module|core)/.test(f))) { console.error('src/ground-worker.js has all of three.js in it: it is to work with numbers only'); process.exit(1); }
const inputs = Object.keys(res.metafile.inputs);
const leaked = inputs.filter(f => f.startsWith('labs/') || f.startsWith('tools/'));
if (leaked.length) { console.error('Local-only code leaked into the build:', leaked); process.exit(1); }
const entry = Object.entries(res.metafile.outputs).find(([, o]) => o.entryPoint === 'src/main.js')[0];

// data pack, content-hashed directory
const man = JSON.parse(fs.readFileSync('data/pack/manifest.json', 'utf8')), packed = {};
for (const f of man.files) {
  packed[f.name] = fs.readFileSync(`data/pack/${f.name}`);
  if (packed[f.name].length !== f.bytes) { console.error(`data/pack/manifest.json has the wrong size for ${f.name}`); process.exit(1); }
  if (f.name !== 'world.json.gz') continue;
  const map = layMap(zlib.gunzipSync(packed[f.name]).toString());   // (with the ground worked out: tools/lay.mjs)
  packed[f.name] = zlib.gzipSync(map, { level: 9 }); f.raw = Buffer.byteLength(map);
}
const h = crypto.createHash('sha256');
for (const f of man.files) { h.update(packed[f.name]); f.bytes = packed[f.name].length; }   // (the page goes on with a broken download until it has this many bytes: src/net.js)
const packDir = `data/pack-${h.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${packDir}`, { recursive: true });
for (const f of man.files) fs.writeFileSync(`${out}/${packDir}/${f.name}`, packed[f.name]);
fs.writeFileSync(`${out}/${packDir}/manifest.json`, JSON.stringify(man));

// photo material textures (data/tex, from tools/pack_textures.py), content-hashed the same way
const texFiles = fs.readdirSync('data/tex').filter(f => /\.(jpg|json|txt)$/.test(f)).sort();
const ht = crypto.createHash('sha256');
for (const f of texFiles) ht.update(fs.readFileSync(`data/tex/${f}`));
const texDir = `data/tex-${ht.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${texDir}`, { recursive: true });
for (const f of texFiles) fs.copyFileSync(`data/tex/${f}`, `${out}/${texDir}/${f}`);
// the rich street's photographs (data/block, tools/pack_block.py): High only, src/block-tex.js
const blkFiles = fs.readdirSync('data/block').filter(f => /\.(jpg|png|json|txt)$/.test(f)).sort();
const hb = crypto.createHash('sha256');
for (const f of blkFiles) hb.update(fs.readFileSync(`data/block/${f}`));
const blkDir = `data/block-${hb.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${blkDir}`, { recursive: true });
for (const f of blkFiles) fs.copyFileSync(`data/block/${f}`, `${out}/${blkDir}/${f}`);
// interior textures (data/itex, pack_textures.py ... interior): loaded the first time the player goes indoors
const itexFiles = fs.readdirSync('data/itex').filter(f => /\.(jpg|json|txt)$/.test(f)).sort();
const hi = crypto.createHash('sha256');
for (const f of itexFiles) hi.update(fs.readFileSync(`data/itex/${f}`));
const itexDir = `data/itex-${hi.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${itexDir}`, { recursive: true });
for (const f of itexFiles) fs.copyFileSync(`data/itex/${f}`, `${out}/${itexDir}/${f}`);

// recordings and instrument notes (data/snd, tools/pack_sound.py): src/audio/bank.js, once the game is being played
const sndFiles = fs.readdirSync('data/snd').filter(f => /\.(mp3|txt)$/.test(f)).sort();
const hs = crypto.createHash('sha256');
for (const f of sndFiles) hs.update(fs.readFileSync(`data/snd/${f}`));
const sndDir = `data/snd-${hs.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${sndDir}`, { recursive: true });
for (const f of sndFiles) fs.copyFileSync(`data/snd/${f}`, `${out}/${sndDir}/${f}`);

// people (data/people: Rocketbox avatars, their motion capture and textures; see src/avatars.js), hashed the same way
const pplFiles = fs.readdirSync('data/people').filter(f => /\.(bin|webp|json|txt)$/.test(f)).sort();
const hp = crypto.createHash('sha256');
for (const f of pplFiles) hp.update(fs.readFileSync(`data/people/${f}`));
const pplDir = `data/people-${hp.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${pplDir}`, { recursive: true });
for (const f of pplFiles) fs.copyFileSync(`data/people/${f}`, `${out}/${pplDir}/${f}`);

// The page itself carries the start script (src/start.js: it counts the visit, starts the downloads and deals with what
// goes wrong) and names what the title waits for: the campus map, and the entry with the shared chunks it imports.
// Naming those in the head (modulepreload) has them come side by side, not wave after wave as each is found to need more.
const parts = new Set(), need = (o) => { if (!parts.has(o)) { parts.add(o); for (const i of res.metafile.outputs[o].imports) if (i.kind === 'import-statement') need(i.path); } };
need(entry);
const files = { code: './' + path.relative(out, entry), map: man.files, ground: './' + path.relative(out, Object.keys(thread.metafile.outputs)[0]), parts: Object.fromEntries([...parts].map(p => [path.relative(out, p), zlib.gzipSync(fs.readFileSync(p)).length])) };
const start = await esbuild.build({
  entryPoints: ['src/start.js'], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'none',
  target: 'es2017', supported: { 'dynamic-import': true }, define: { __DEV__: 'false' },   // (old browsers get as far as being told)
});
let html = fs.readFileSync('index.html', 'utf8');
const swap = (from, to) => { if (!html.includes(from)) { console.error('index.html has lost', from); process.exit(1); } html = html.replace(from, () => to); };
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '');
swap('<script type="module" src="./src/main.js"></script>\n', '');
swap('<script type="module" src="./src/start.js"></script>', `<script>window.__PACK = './${packDir}/'; window.__TEX = './${texDir}/'; window.__ITEX = './${itexDir}/'; window.__BLOCK = './${blkDir}/'; window.__PEOPLE = './${pplDir}/'; window.__SND = './${sndDir}/'; window.__FILES = ${JSON.stringify(files)};</script>\n<script>${start.outputFiles[0].text.trim()}</script>`);
swap('</head>', Object.keys(files.parts).map(p => `<link rel="modulepreload" href="./${p}">`).join('\n') + '\n</head>');
fs.writeFileSync(`${out}/index.html`, html);
// The link-preview picture (index.html's og:image and twitter:image: what a link pasted into Discord, GroupMe, Slack or
// iMessage shows), as it is; every picture the page names must be in the build at that path.
fs.copyFileSync('og-image.jpg', `${out}/og-image.jpg`);
for (const [, u] of html.matchAll(/<meta (?:property|name)="(?:og:image|twitter:image)" content="([^"]+)"/g)) {
  const f = decodeURIComponent(new URL(u).pathname).slice(1);
  if (!f || !fs.existsSync(`${out}/${f}`)) { console.error('index.html names a link-preview picture the build does not have:', u); process.exit(1); }
}
fs.writeFileSync(`${out}/.nojekyll`, '');
// Cache headers for hosts that read _headers (Netlify, Cloudflare Pages). GitHub Pages ignores this file.
fs.writeFileSync(`${out}/_headers`, `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/data/*\n  Cache-Control: public, max-age=31536000, immutable\n/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n`);
for (const f of ['LICENSE', 'README.md']) if (fs.existsSync(f)) fs.copyFileSync(f, `${out}/${f}`);

// The Home Screen app (pwa/): the web app manifest and its icons as they are (tools/icons.mjs renders the icons), and
// the offline cache, sw.js, given this build's files: each hashed file and icon by path, with a hash of its content.
// The worker keeps its copies by content, so a file that didn't change survives the next deploy (see pwa/sw.js).
const pwaFiles = fs.readdirSync('pwa').filter(f => /\.(png|webmanifest)$/.test(f));
fs.mkdirSync(`${out}/pwa`);
for (const f of pwaFiles) fs.copyFileSync(`pwa/${f}`, `${out}/pwa/${f}`);
const lost = JSON.parse(fs.readFileSync('pwa/manifest.webmanifest', 'utf8')).icons.map(i => i.src).filter(s => !pwaFiles.includes(s));
if (lost.length) { console.error('The web app manifest names icons that are not in pwa/:', lost); process.exit(1); }
const swFiles = {};
for (const dir of ['assets', packDir, texDir, itexDir, blkDir, pplDir, sndDir, 'pwa']) {
  for (const f of fs.readdirSync(`${out}/${dir}`).sort()) {
    if (dir === 'pwa' && !f.endsWith('.png')) continue;   // (the browser fetches the manifest itself)
    swFiles[`${dir}/${f}`] = crypto.createHash('sha256').update(fs.readFileSync(`${out}/${dir}/${f}`)).digest('hex').slice(0, 16);
  }
}
const swSrc = fs.readFileSync('pwa/sw.js', 'utf8'), MARK = /\/\*BUILD\*\/[\s\S]*?\/\*END\*\//;
const swBuild = { id: crypto.createHash('sha256').update(JSON.stringify(swFiles) + html + swSrc).digest('hex').slice(0, 12), entry: path.relative(out, entry), files: swFiles };
if (!MARK.test(swSrc) || !html.includes(swBuild.entry)) { console.error('pwa/sw.js has lost its /*BUILD*/ ... /*END*/ marker, or the page its entry'); process.exit(1); }
fs.writeFileSync(`${out}/sw.js`, swSrc.replace(MARK, () => JSON.stringify(swBuild)));

let total = 0; const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const s = fs.statSync(p); if (s.isDirectory()) walk(p); else total += s.size; } }; walk(out);
console.log(`built ${out}/ (${(total / 1e6).toFixed(2)} MB): ${path.relative(out, entry)}, ${packDir}; sw.js ${swBuild.id} keeps ${Object.keys(swFiles).length} files`);
