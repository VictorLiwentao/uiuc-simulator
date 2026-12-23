// Is anything left out of the picture that can be seen? The skyline test (src/occlude.js) skips what stands behind
// buildings; here the graphics card is asked, at many places on foot, from roofs and from the air, which things really
// have a sample in the picture, and nothing the test hides may be among them. At every fourth place the finished picture
// is also drawn with all the savings on and with none, and must be the same (a few pixels of leaves' edges apart).
//
//   node tools/occlusion-check.mjs [dir, default dist] [--q high|low] [--n places, default 160] [--seed 1] [--hour 13] [--url http://...]
// Also prints how much it saves. Exit code 0 good, 1 something visible was hidden, 2 could not run.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dir = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--'))) || 'dist', Q = opt('--q', 'high'), N = +opt('--n', 160), SEED = +opt('--seed', 1);
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
let srv = null, url = opt('--url', ''); if (!url) { const port = await freePort(); srv = spawn('node', ['tools/serve.mjs', String(port), dir], { stdio: 'ignore' }); url = `http://localhost:${port}/`; await new Promise(r => setTimeout(r, 700)); }
let b, code = 2;
try {
  b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--window-size=1280,720', '--mute-audio'], protocolTimeout: 600000 });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); }); await p.setRequestInterception(true);
  p.on('request', (r) => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort('blockedbyclient') : r.continue())); p.on('pageerror', e => console.log('page error', e.message));
  await p.goto(`${url}?debug&wx=clear&snap&q=${Q}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  const res = await p.evaluate(async (N, SEED, HOUR) => {
    const g = game, R = g.renderer, gl = R.getContext(), S = g.scene, cam = g.camera, O = window.__occ; g.hud.startPlay(); await g.landmarks.buildAll(); g.state = 'play'; sim.time(HOUR); sim.step(3, 1 / 30);
    let s = SEED * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // places: along the streets and walks of the campus, looking anywhere; a third of them from a roof's height or the air
    const pts = []; for (const r of g.world.roads) { const f = r[2]; for (let i = 0; i + 1 < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (Math.abs(x) < 1500 && Math.abs(z) < 1700) pts.push([x, z]); } }
    const orig = R.renderBufferDirect, bad = new Map(), byRec = new Map(); let sum = [0, 0, 0, 0], ms = 0, done = 0; const pics = { n: 0, same: 0, most: 0, hair: 0, pix: [], bad: [] };
    const flush = async (qs) => { const seen = new Set(); let k = 0; const last = qs[qs.length - 1]; while (last && !gl.getQueryParameter(last[0], gl.QUERY_RESULT_AVAILABLE) && k++ < 200) await new Promise(r => setTimeout(r, 2)); for (const [q, o] of qs) { if (gl.getQueryParameter(q, gl.QUERY_RESULT)) seen.add(o); gl.deleteQuery(q); } return seen; };
    for (let n = 0; n < N; n++) {
      const [x, z] = pts[Math.floor(rnd() * pts.length)], h = n % 3 ? 0 : 8 + 60 * rnd() ** 2, yaw = rnd() * 6.283, pitch = h ? 0.05 + 0.5 * rnd() : 0.05;
      g.player.pos.set(x, h, z); sim.look(yaw, pitch, h ? 3 : 2 + 4 * rnd()); O.on = false; g.player.vy = 0; sim.step(2, 1 / 60); for (let i = 0; i < Math.ceil(g.landmarks.cull.length / 48) + 1; i++) g.landmarks.update(0, g);
      sim.look(yaw, pitch); cam.updateMatrixWorld(); R.shadowMap.needsUpdate = false; R.setRenderTarget(null); R.autoClear = true; R.render(S, cam); const qs = [];
      R.renderBufferDirect = function (c, sc, ge, m, o, gr) { if (!o.frustumCulled) return orig.call(R, c, sc, ge, m, o, gr); const q = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); orig.call(R, c, sc, ge, m, o, gr); gl.endQuery(gl.ANY_SAMPLES_PASSED); qs.push([q, o]); };
      R.autoClear = false; R.shadowMap.needsUpdate = false; R.render(S, cam); R.renderBufferDirect = orig; R.autoClear = true;
      const seen = await flush(qs), all = new Set(qs.map(q => q[1])); O.on = true; O.log = []; const t = performance.now(); O.begin(cam); R.shadowMap.needsUpdate = false; R.render(S, cam); O.end(); ms += performance.now() - t;
      // (one sample is enough for the card to call a thing seen, and hairline cracks between two pieces of a wall let single ones through: painted pink, it must cover a patch of 3 x 3 pixels somewhere, or more than 80 in all)
      { const B = [...new Set(O.log.map(q => q[0]).filter(o => seen.has(o)))]; if (B.length) {
        const M = new g.THREE.MeshBasicMaterial({ color: 0xff00ff, side: 2, fog: false, toneMapped: false }), old = B.map(o => o.material), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, shot = () => { const px = new Uint8Array(W * H * 4); R.shadowMap.needsUpdate = false; R.setRenderTarget(null); R.render(S, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; }; O.on = false; let k = 0, blob = false; const was = shot(), hit = new Uint8Array(W * H);
        B.forEach((o, i) => { o.material = Array.isArray(old[i]) ? old[i].map(() => M) : M; }); const px = shot(); B.forEach((o, i) => { o.material = old[i]; }); O.on = true;
        for (let i = 0; i < px.length; i += 4) if (px[i] - was[i] > 40 || was[i + 1] - px[i + 1] > 40 || px[i + 2] - was[i + 2] > 40) { k++; hit[i / 4] = 1; }
        for (let i = 0; i < hit.length && !blob; i++) if (hit[i] && hit[i + 1] && hit[i + 2]) { let n = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) n += hit[i + y * W + x] || 0; blob = n >= 8; }
        if (blob || k > 80) pics.pix.push(k); else { pics.hair += B.length; for (const o of B) seen.delete(o); }
      } }
      let hid = 0; for (const [o, at] of O.log) { if (all.has(o)) hid++; if (!seen.has(o)) continue; const nm = []; for (let q = o; q && q !== S; q = q.parent) if (q.name) nm.unshift(q.name); const k = nm.join(' > ').slice(0, 90); const e = bad.get(k) || { n: 0, at: [] }; e.n++; if (e.at.length < 3) e.at.push(`${cam.position.x.toFixed(1)},${cam.position.y.toFixed(1)},${cam.position.z.toFixed(1)} yaw ${yaw.toFixed(2)}`); bad.set(k, e);
        const ids = new Set(); for (let i = 0; i < at.length; i += 2) for (const r of g.buildings.records) { const b = r.bb; if (b && at[i] >= b[0] && at[i] <= b[2] && at[i + 1] >= b[1] && at[i + 1] <= b[3]) ids.add(r); } for (const r of ids) byRec.set(r, (byRec.get(r) || 0) + 1); }
      O.log = null;
      if (n % 4 === 0) {
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, u = g.post.final && g.post.final.uniforms.uTime, shot = (on) => { O.on = on; const t = u ? u.value : 0; R.shadowMap.needsUpdate = true; sim.still(); if (u) u.value = t; gl.bindFramebuffer(gl.FRAMEBUFFER, null); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
        const diff = (a, b) => { let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 2 || Math.abs(a[i + 1] - b[i + 1]) > 2 || Math.abs(a[i + 2] - b[i + 2]) > 2) k++; return k; };
        O.on = true; sim.step(1, 1 / 60); const a = shot(true), c = shot(false), a2 = shot(true), c2 = shot(false), own = Math.max(diff(a, a2), diff(c, c2)), k = Math.min(diff(a, c), diff(a2, c2)); O.on = true;
        pics.n++; if (k === 0) pics.same++; pics.most = Math.max(pics.most, k - own); if (k > 2 * own + 250) pics.bad.push(`${k} pixels differ (${own} by themselves) at ${x.toFixed(0)}, ${z.toFixed(0)}, ${h.toFixed(0)} m up, facing ${yaw.toFixed(2)}`);
      }
      sum[0] += all.size; sum[1] += all.size - seen.size; sum[2] += hid; done++;
    }
    return { pics, done, sum, ms: ms / done, bad: [...bad].sort((a, b) => b[1].n - a[1].n).slice(0, 25), badN: [...bad.values()].reduce((a, e) => a + e.n, 0), rec: [...byRec].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([r, n]) => `${n} x ${r.id} ${r.name || ''} at ${r.cx.toFixed(0)}, ${r.cz.toFixed(0)}, top ${(r.top || 0).toFixed(0)}`) };
  }, N, SEED, +opt('--hour', 13));
  for (const [k, e] of res.bad) console.log(`  hidden but seen ${e.n} x  ${k}   from ${e.at[0]}`);
  if (res.bad.length) { console.log('  buildings that hid them:'); for (const r of res.rec) console.log('   ', r); }
  console.log(`occlusion (${Q}): ${res.done} places, ${(res.sum[0] / res.done).toFixed(0)} things in front of the camera, ${(res.sum[1] / res.done).toFixed(0)} not to be seen, ${(res.sum[2] / res.done).toFixed(0)} of them skipped; ${res.badN} skipped although seen`);
  for (const l of res.pics.bad.slice(0, 12)) console.log('  the picture changed: ' + l);
  console.log(`  pictures with and without: ${res.pics.same} of ${res.pics.n} the same to the pixel, the others at most ${Math.max(0, res.pics.most)} pixels apart; ${res.pics.hair} things showed through hairline cracks only${res.pics.pix.length ? '; wrongly skipped things covered ' + res.pics.pix.join(', ') + ' pixels' : ''}`);
  code = res.badN || res.pics.bad.length ? 1 : 0; console.log(code ? 'occlusion check FAILED' : 'occlusion check passed');
} catch (e) { console.error('could not run:', e.message.slice(0, 500)); } finally { if (b) { const pr = b.process(); await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); try { pr.kill('SIGKILL'); } catch {} } if (srv) srv.kill(); process.exit(code); }
