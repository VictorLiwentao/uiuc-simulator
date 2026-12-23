// Can one see through anything the skyline test (src/occlude.js) takes for solid? Every building is looked at straight on
// from four sides, cut out of its surroundings, and wherever the map says "solid up to here" there must be something in
// the way: open parking decks, breezeways and gates must not be in the map (src/see-through.js).
// Under 0.8 % is not counted: hairline cracks where two pieces of a wall meet.
//
//   node tools/seethrough-check.mjs [--url http://...] [--q low] [--part 1/2, to run in halves]
// Exit code 0 good, 1 found some, 2 could not run.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; }, Q = opt('--q', 'low'), [part, of] = opt('--part', '1/1').split('/').map(Number);
let srv = null, url = opt('--url', ''); if (!url) { const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); }); srv = spawn('node', ['tools/serve.mjs', String(port), 'dist'], { stdio: 'ignore' }); url = `http://localhost:${port}/`; await new Promise(r => setTimeout(r, 900)); }
let b, code = 2;
try {
  b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 900000, args: ['--use-angle=metal', '--window-size=640,400', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: 640, height: 360, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); }); await p.setRequestInterception(true);
  p.on('request', (r) => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort('blockedbyclient') : r.continue())); p.on('pageerror', e => console.log('page error', e.message));
  await p.goto(`${url}?debug&wx=clear&snap&q=${Q}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  const res = await p.evaluate(async (part, of) => {
    const g = game, T3 = g.THREE, R = g.renderer, gl = R.getContext(), S = g.scene, O = window.__occ, out = []; await g.landmarks.buildAll(); g.state = 'play'; sim.step(3, 1 / 30); O.on = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
    for (const o of S.children) if (!/^(landmark:|buildings|standins)/.test(o.name) && !o.isLight) o.visible = false; S.background = null; S.traverse(o => { if (o.isMesh && [].concat(o.material)[0].transparent) o.visible = false; });
    const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };      // (its own footprint only: a neighbour is cut through by the slice)
    for (const c of g.landmarks.cull) if (![].concat(c.m.material)[0].transparent) { c.m.visible = true; c.hidden = false; }      // (far ones are put away by distance)
    const W = 256, H = 160, rt = new T3.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0.1, 10); R.setClearColor(0xff00ff, 1); let n = 0;
    const L = g.buildings.records.filter(r => r.hf && !(r.mh > 0.5) && r.h > 3 && Math.abs(r.cx) < 2600 && Math.abs(r.cz) < 2600).filter((r, i) => i % of === part - 1);
    for (const r of L) {
      const B = r.bb; let top = -1e9; const gy = g.terrain.height(r.cx, r.cz); for (let x = B[0]; x <= B[2]; x += 3) for (let z = B[1]; z <= B[3]; z += 3) top = Math.max(top, O.solidTo(x, z)); if (top < gy + 2) continue; n++;
      g.terrain.update(r.cx, r.cz); const hi = Math.min(60, top - gy); let worst = null;
      for (let q = 0; q < 4; q++) {
        const a = q * Math.PI / 4, dx = Math.cos(a), dz = Math.sin(a), ux = -dz, uz = dx; let u0 = 1e9, u1 = -1e9, s0 = 1e9, s1 = -1e9; for (const [x, z] of [[B[0], B[1]], [B[2], B[1]], [B[0], B[3]], [B[2], B[3]]]) { const u = x * ux + z * uz, s = x * dx + z * dz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
        const um = (u0 + u1) / 2, hw = (u1 - u0) / 2 + 1, y0 = 1, y1 = 1 + hi; cam.left = -hw; cam.right = hw; cam.bottom = y0; cam.top = y1; cam.near = 0.01; cam.far = s1 - s0 + 6; cam.position.set(ux * um + dx * (s0 - 3), 0, uz * um + dz * (s0 - 3)); cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + dx, 0, cam.position.z + dz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        R.setRenderTarget(rt); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px); const right = new T3.Vector3(1, 0, 0).transformDirection(cam.matrixWorld), sg = right.x * ux + right.z * uz > 0 ? 1 : -1; let bad = 0, all = 0;
        for (let i = 0; i < W; i++) { const u = um + sg * ((i + 0.5) / W * 2 - 1) * hw; let t = -1e9; for (let s = s0; s <= s1; s += 1.5) { const x = ux * u + dx * s, z = uz * u + dz * s; if (inside(r.outer, x, z)) t = Math.max(t, O.solidTo(x, z)); } t -= gy + 0.4; for (let j = 0; j < H; j++) { const y = y0 + (j + 0.5) / H * (y1 - y0); if (y > t || y < 1.2) continue; all++; const k = (j * W + i) * 4; if (px[k] > 250 && px[k + 1] < 5 && px[k + 2] > 250) bad++; } }
        const f = all ? bad / all : 0; if (bad > 12 && f > 0.008 && (!worst || f > worst[0])) worst = [f, bad, q * 45];
      }
      if (worst) out.push([r.id, r.name || '', Math.round(r.cx), Math.round(r.cz), +(worst[0] * 100).toFixed(1), worst[2]]);
    }
    return { n, out: out.sort((a, b) => b[4] - a[4]) };
  }, part, of);
  for (const r of res.out.slice(0, 60)) console.log(`  see-through ${r[4]} % (from ${r[5]} degrees)  ${r[0]} ${r[1]} at ${r[2]}, ${r[3]}`);
  console.log(`see-through: ${res.n} buildings looked at, ${res.out.length} that are not solid where the map says so`); code = res.out.length ? 1 : 0; console.log(code ? 'see-through check FAILED' : 'see-through check passed');
} catch (e) { console.error('could not run:', e.message.slice(0, 500)); } finally { if (b) { const pr = b.process(); await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); try { pr.kill('SIGKILL'); } catch {} } if (srv) srv.kill(); process.exit(code); }
