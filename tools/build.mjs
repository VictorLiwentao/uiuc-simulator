// Production build: bundle + minify src/ with esbuild, content-hash file names, copy the data pack,
// write cache headers, and fail if local-only code (labs/, tools/) leaks into dist/.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

(await import('node:child_process')).execFileSync(process.execPath, ['tools/export-courses.mjs', '--check'], { stdio: 'inherit' });   // the ghost server's courses match the races
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(`${out}/assets`, { recursive: true });

const res = await esbuild.build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', splitting: true,
  outdir: `${out}/assets`, entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', target: 'es2020',
  define: { __DEV__: 'false' }, metafile: true, legalComments: 'none', sourcemap: false,
});
const inputs = Object.keys(res.metafile.inputs);
const leaked = inputs.filter(f => f.startsWith('labs/') || f.startsWith('tools/'));
if (leaked.length) { console.error('Local-only code leaked into the build:', leaked); process.exit(1); }
const entry = Object.entries(res.metafile.outputs).find(([, o]) => o.entryPoint === 'src/main.js')[0];

// data pack, content-hashed directory
const man = JSON.parse(fs.readFileSync('data/pack/manifest.json', 'utf8'));
const h = crypto.createHash('sha256');
for (const f of man.files) h.update(fs.readFileSync(`data/pack/${f.name}`));
const packDir = `data/pack-${h.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${packDir}`, { recursive: true });
for (const f of [...man.files.map(f => f.name), 'manifest.json']) fs.copyFileSync(`data/pack/${f}`, `${out}/${packDir}/${f}`);

// photo material textures (data/tex, from tools/pack_textures.py), content-hashed the same way
const texFiles = fs.readdirSync('data/tex').filter(f => /\.(jpg|json|txt)$/.test(f)).sort();
const ht = crypto.createHash('sha256');
for (const f of texFiles) ht.update(fs.readFileSync(`data/tex/${f}`));
const texDir = `data/tex-${ht.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${texDir}`, { recursive: true });
for (const f of texFiles) fs.copyFileSync(`data/tex/${f}`, `${out}/${texDir}/${f}`);
// interior textures (data/itex, pack_textures.py ... interior): loaded the first time the player goes indoors
const itexFiles = fs.readdirSync('data/itex').filter(f => /\.(jpg|json|txt)$/.test(f)).sort();
const hi = crypto.createHash('sha256');
for (const f of itexFiles) hi.update(fs.readFileSync(`data/itex/${f}`));
const itexDir = `data/itex-${hi.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${itexDir}`, { recursive: true });
for (const f of itexFiles) fs.copyFileSync(`data/itex/${f}`, `${out}/${itexDir}/${f}`);

// people (data/people: Rocketbox avatars, their motion capture and textures; see src/avatars.js), hashed the same way
const pplFiles = fs.readdirSync('data/people').filter(f => /\.(bin|webp|json|txt)$/.test(f)).sort();
const hp = crypto.createHash('sha256');
for (const f of pplFiles) hp.update(fs.readFileSync(`data/people/${f}`));
const pplDir = `data/people-${hp.digest('hex').slice(0, 10)}`;
fs.mkdirSync(`${out}/${pplDir}`, { recursive: true });
for (const f of pplFiles) fs.copyFileSync(`data/people/${f}`, `${out}/${pplDir}/${f}`);

// The entry and the shared chunks it imports, retried like every other download (src/net.js): a host can answer 503 for
// a moment (GitHub Pages does just after a deploy), and a plain <script src> would leave the loading bar stuck. A browser
// that remembers a failed module gets the entry under a fresh query on the last try.
const bootRetry = (src) => `(function go(i) { import('./${src}' + (i === 3 ? '?retry=3' : '')).catch(function (e) { if (i < 3) setTimeout(function () { go(i + 1); }, 700 * (i + 1)); else if (window.__fail) window.__fail('Could not download the game (' + (e && e.message) + '). Check your connection and reload.'); }); })(0);`;
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '');
html = html.replace('<script type="module" src="./src/main.js"></script>', `<script>window.__PACK = './${packDir}/'; window.__TEX = './${texDir}/'; window.__ITEX = './${itexDir}/'; window.__PEOPLE = './${pplDir}/';</script>\n<script type="module">${bootRetry(path.relative(out, entry))}</script>`);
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
for (const dir of ['assets', packDir, texDir, itexDir, pplDir, 'pwa']) {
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
