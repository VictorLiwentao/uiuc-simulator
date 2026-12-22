// After npm run build, before a deploy: takes along the files of the version that is live now which this build no longer
// has. Whoever is playing while a new version goes up still has the old page open, and the next building, room or picture
// it asks for has the old name; the host keeps nothing of the last version, so the game went without. One version back
// is enough (the live sw.js lists its own build's files, not what that one had taken along).
//   node tools/keep-previous.mjs https://illinoissimulator.com [dir=dist]
// It never stops a deploy: whatever goes wrong here is said, and the build goes up as it is.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const site = (process.argv[2] || '').replace(/\/$/, ''), dir = process.argv[3] || 'dist', MOST = 120e6, TILL = Date.now() + 120e3;
const get = async (p) => { const r = await fetch(`${site}/${p}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${p}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
try {
  const sw = (await get('sw.js')).toString('utf8'), i = sw.indexOf('{"id":"'); if (i < 0) throw new Error('the live sw.js names no build');
  let n = 0, j = i; do { n += sw[j] === '{' ? 1 : sw[j] === '}' ? -1 : 0; j++; } while (n && j < sw.length);   // (paths and hashes only: no braces inside the strings)
  const B = JSON.parse(sw.slice(i, j)), old = Object.entries(B.files).filter(([p]) => /^(assets|data)\/[\w./-]+$/.test(p) && !p.includes('..') && !fs.existsSync(path.join(dir, p)));
  let kept = 0, bytes = 0, lost = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let e; (e = old.pop());) {
      if (bytes > MOST || Date.now() > TILL) { lost++; continue; }
      try {
        const b = await get(e[0]); if (crypto.createHash('sha256').update(b).digest('hex').slice(0, 16) !== e[1]) throw new Error(`${e[0]}: not what sw.js says`);
        const f = path.join(dir, e[0]); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); kept++; bytes += b.length;
      } catch (err) { lost++; if (lost < 5) console.log('  not kept:', err.message); }
    }
  }));
  console.log(`kept ${kept} files (${(bytes / 1e6).toFixed(1)} MB) of the live version ${B.id} for whoever is playing it${lost ? `; ${lost} could not be had` : ''}`);
} catch (e) { console.log('nothing kept of the live version:', e.message); }
process.exit(0);
