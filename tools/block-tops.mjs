// How high is what you can stand on really? The blockers of the campus (collision.js) that are no building carry a rough
// height: enough to stop somebody, not to stand on. This measures the drawn top of each from above, in the running game,
// and writes src/block-tops.js, which onfoot.js reads: a height where the drawn one is another, 0 for what is nothing to
// stand on (a sign, a statue's arm, a tree). Run it after building or moving things: npm run tops (about a minute).
import { spawn } from 'node:child_process'; import { writeFileSync, readFileSync, rmSync } from 'node:fs'; import { createRequire } from 'node:module'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const PARTS = 2, part = process.argv[2], base = process.env.BASE || 'http://localhost:8080/', tmp = (i) => join(tmpdir(), `uiuc-tops-${i}.json`);
if (part === undefined) {
  await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((ok, no) => spawn(process.execPath, [process.argv[1], String(i)], { stdio: 'inherit' }).on('exit', c => (c ? no(new Error('part ' + i)) : ok())))));
  const all = Array.from({ length: PARTS }, (_, i) => JSON.parse(readFileSync(tmp(i)))).flat(), T = {}, n = { same: 0, other: 0, none: 0 };
  for (const [x, z, h, ys] of all) {
    // the height most of it is at (a bench: its seat, not its back), when enough of it is about that high
    let best = 0, top = 0; for (const y of ys) { const near = ys.filter(q => Math.abs(q - y) < 0.12), c = near.length; if (y > 0.25 && c >= Math.max(3, ys.length * 0.34) && (c > best || (c === best && y > top))) { best = c; top = Math.max(...near); } }
    const k = Math.round(x * 5) + ',' + Math.round(z * 5); if (!best) { T[k] = 0; n.none++; } else if (Math.abs(top - h) > 0.06) { T[k] = Math.round(top * 100); n.other++; } else n.same++;
  }
  writeFileSync('src/block-tops.js', `// made by tools/block-tops.mjs (npm run tops): the middle of a blocker in fifths of a metre -> its drawn top in cm, 0: nothing to stand on\nexport default ${JSON.stringify(T)};\n`);
  for (let i = 0; i < PARTS; i++) rmSync(tmp(i)); console.log('blockers', all.length, n); process.exit(0);
}
const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--window-size=400,300', '--mute-audio'], protocolTimeout: 400000 }), p = await b.newPage();
await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.quality', 'low'); });
await p.setRequestInterception(true); p.on('request', r => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort('blockedbyclient') : r.continue()));
await p.goto(base + '?debug&keepcpu&wx=clear&t=15', { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000 });
await p.evaluate(async () => { game.hud.startPlay(); await game.landmarks.buildAll(); game.state = 'free'; });
const r = await p.evaluate(async ([part, parts]) => {
  const C = game.collision, P = game.player, rc = P._rc, cell = 12, grid = new Map(), T0 = 0; void T0;
  const Box = (await (async () => { const g = P.board; let q = null; g.traverse(o => { if (o.geometry) q = o.geometry; }); q.computeBoundingBox(); return q.boundingBox.constructor; })()), bx = new Box();
  const skip = (o) => { for (let q = o; q; q = q.parent) if (/^(grass|trees?|sky|clouds?|ground|roads?|terrain|crowd|people|board|bike)/i.test(q.name || '')) return true; return false; };
  let nm = 0; game.scene.updateMatrixWorld(true);
  const put = (o, i, box) => { if (box.max.x - box.min.x > 1500 || box.max.y > 400) return; for (let gx = Math.floor(box.min.x / cell); gx <= Math.floor(box.max.x / cell); gx++) for (let gz = Math.floor(box.min.z / cell); gz <= Math.floor(box.max.z / cell); gz++) { const k = gx * 100003 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push([o, i, box.max.y]); } nm++; };
  const M4 = P.obj.matrixWorld.constructor, m = new M4();
  game.scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position || !o.geometry.attributes.position.array || skip(o)) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); put(o, i, bx.copy(g.boundingBox).applyMatrix4(m).clone()); } } else put(o, -1, bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld).clone()); });
  const ray = (x, z, y0) => { rc.ray.origin.set(x, y0, z); rc.ray.direction.set(0, -1, 0); rc.near = 0; rc.far = y0 + 1; let y = -9; const done = new Set(); for (const [o, i, top] of grid.get(Math.floor(x / cell) * 100003 + Math.floor(z / cell)) || []) { if (top < y || done.has(o)) continue; done.add(o); const h = []; const v = o.visible, bs = o.boundingSphere; try { if (o.isInstancedMesh) o.boundingSphere = null; o.raycast(rc, h); } catch { /* */ } o.boundingSphere = bs; o.visible = v; for (const q of h) if (q.point.y > y) y = q.point.y; } return y; };
  const out = [], T = performance.now(); let n = 0, late = 0;
  for (const p of C.polys) {
    if (p.rec || p.removed || p.water || p.bare || p.h < 0.3 || p.h > 14 || Math.min(p.maxx - p.minx, p.maxz - p.minz) < 0.42) continue; if (performance.now() - T > 200000) { late++; continue; } n++;
    if (n % parts !== part) continue;
    const cx = (p.minx + p.maxx) / 2, cz = (p.minz + p.maxz) / 2, w = p.maxx - p.minx, d = p.maxz - p.minz, ys = [];
    for (const [u, v] of [[0, 0], [-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3], [0, .4], [0, -.4], [.4, 0], [-.4, 0]]) { const x = cx + u * w, z = cz + v * d; if (C.constructor.pip(x, z, p.outer) && !p.holes.some(h => C.constructor.pip(x, z, h))) ys.push(+ray(x, z, p.h + 2.2).toFixed(2)); }
    ys.sort((a, b) => a - b); out.push([+cx.toFixed(1), +cz.toFixed(1), +p.h.toFixed(2), ys, p.src || '']);
  }
  return { n, late, nm, out };
}, [+part, PARTS]);
writeFileSync(tmp(part), JSON.stringify(r.out)); console.log('part', part, 'of the blockers:', r.out.length, 'not reached', r.late);
await b.close(); process.exit(0);
