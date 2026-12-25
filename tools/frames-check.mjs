// How smooth is it, really? Plays the campus with the keys held down and times every frame a player would get: the
// average, and what an average hides: the slowest 1 % and 0.1 % ("1% low": the frame rate those frames alone would make),
// the frames that came late, and what each of them was doing.
//
//   node tools/frames-check.mjs               the built dist/ (--url http://... a copy already served), about two minutes
//   --only walk,bike                          some of the scenes      --low      a laptop on Low, small window
//   --free                                    no waiting for the display: what a frame really costs (else 60 a second)
//   --cpu 4                                   a processor that many times slower     --why 12   list the worst frames
//   --prof 8 [--src]                          the same with the profiler: which functions the worst frames were in (--src: with
//                                             their real names, from the source); its own cost is in the numbers then
//   --json file                               the numbers, to compare two builds
//   --budget                                  fail when a scene is outside BUDGET
import puppeteer from 'puppeteer-core'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import net from 'node:net';
const argv = process.argv.slice(2), has = (k) => argv.includes(k), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const ONLY = opt('--only', '').split(',').filter(Boolean), LOW = has('--low'), FREE = has('--free'), WHY = +opt('--why', 0), CPU = +opt('--cpu', 1), PROF = +opt('--prof', 0);
// frames a second of the slowest 1 %, on a display that shows 60, once the scene has been going for a second
export const BUDGET = { low1: 45, late50: 1 };
// name: [seconds, start (x, z, yaw), way to go there, the points the keys steer to, sprint, what else happens (in the page)]
const SCENES = {
  start: [14, [0, 40, 0], 'walk', [[0, -60], [0, -190]], 0],          // the first seconds after Play: the rest of the campus still arrives
  walk: [12, [0, 40, 0], 'walk', [[0, -60], [0, -190]], 0],
  run: [14, [-10, -330, 1.57], 'walk', [[120, -322], [240, -322]], 1],
  bike: [18, [-470, -320, 1.5708], 'bike', [[-300, -320], [-100, -320], [120, -320], [300, -320]], 1],
  board: [22, [0, 100, 3.14], 'board', [[0, 500], [-500, 700], [-700, 300], [-300, -100]], 1],
  look: [10, [0, 20, 0], 'look', [], 0],
  menu: [8, [0, 40, 0], 'menu', [], 0],
  door: [14, null, 'door', [], 0],
  world: [18, null, 'world', [], 1],
  lane: [20, null, 'game', [], 0],                                      // the full-screen games, played by the robots below
  tide: [14, null, 'game', [], 0],
  rink: [20, null, 'game', [], 0],
  tag: [20, null, 'game', [], 0],
};
// name: [its id in the Games list, a player for it (in the page)]
const PLAYERS = {
  tag: ['tag', `game.fun.tag.bot=(g,i)=>{const m=g.me;let x=-m.x,z=-m.z;if(g.n<5){let b=1e9;for(const p of g.folk){const d=Math.hypot(p.x-m.x,p.z-m.z);if(g.free(p)&&d<b){b=d;x=p.x-m.x;z=p.z-m.z}}}const l=Math.hypot(x,z)||1;i.x=x/l;i.z=z/l;if(g.aim&&g.sure(g.aim))i.dive=true}`],
  lane: ['bowl', `game.fun.lane.bot=(p)=>{const L=game.fun.lane,a=L.aim(p);p.x=Math.max(-1,Math.min(1,(a.u-p.b.u)*1.3));if(a.hop)p.jump()}`],
  tide: ['climb', `(()=>{const T=game.fun.tide;let w=0.8,pl=null;T.bot=(p,dt)=>{w-=dt;if(p.at&&w<0.45&&!pl){pl=T.choose(p)}if(pl)T.show={...pl,q:Math.min(pl.q,pl.q*(1-Math.max(0,w)/0.45))};if(p.at&&w<=0){T.show=null;if(pl)p.leap(pl.dx,pl.dy,pl.q);pl=null;w=1.0}}})()`],
  rink: ['slap', `(()=>{const R=game.fun.rink;let w=.4,q=null;R.bot=(p,dt)=>{w-=dt;if(p.pause>0||p.cool>0)return;const L=p.pieces.filter(q=>!q.gone&&!q.safe&&Math.abs(q.x)<7&&q.y<6);if(!L.length)return;if(!q||q.gone||q.safe)q=L.sort((a,b)=>a.y-b.y)[Math.floor(Math.random()*Math.min(3,L.length))];const v=R.world(q.x,q.y,q.d).project(game.camera);const X=(v.x+1)/2*innerWidth,Y=(1-v.y)/2*innerHeight;R.cx+=(X-R.cx)*Math.min(1,dt*9);R.cy+=(Y-R.cy)*Math.min(1,dt*9);if(!R.held&&w<.25){R.held=true;R.holdT=0;R.slapN=(R.slapN||0)+1}if(w<=(R.slapN%6===0?-.6:0)&&R.held){R.fire();q=null;w=.55}}})()`],
};
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
let url = opt('--url', ''), srv = null; if (!url) { const port = await freePort(); srv = spawn('node', ['tools/serve.mjs', String(port), has('--src') ? '.' : 'dist'], { stdio: 'ignore' }); url = `http://localhost:${port}/`; await new Promise(r => setTimeout(r, 700)); }
// in the page before anything else: every animation callback, every timer's work and every slow graphics call is timed
function watch() {
  const W = window.__fr = { T: [], on: false, cur: {}, last: 0, gl: 0 }, now = () => performance.now(), raf = window.requestAnimationFrame.bind(window);
  W.add = (k, ms) => { if (ms > 0.3) W.cur[k] = (W.cur[k] || 0) + ms; };
  let stamp = -1; window.requestAnimationFrame = (f) => raf((t) => {
    if (t !== stamp) { stamp = t; if (W.on && W.last) W.T.push([t - W.last, W.cur, W.last]); W.last = t; W.cur = {}; }
    const a = now(); try { return f(t); } finally { W.add('frame', now() - a); } });
  const P = WebGL2RenderingContext.prototype; for (const k of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'compressedTexSubImage2D', 'compressedTexSubImage3D', 'texSubImage3D', 'bufferData', 'bufferSubData', 'linkProgram', 'compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'generateMipmap', 'readPixels', 'fenceSync', 'clientWaitSync', 'getBufferSubData', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'renderbufferStorageMultisample', 'blitFramebuffer', 'checkFramebufferStatus', 'getError', 'getParameter', 'finish', 'flush']) {
    const f = P[k]; if (!f) continue; P[k] = function (...a) { const t = now(), r = f.apply(this, a), d = now() - t; if (d > 0.3) W.add('gl.' + k, d); return r; }; }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (W.on && e.duration >= 50) (W.loaf || (W.loaf = [])).push([Math.round(e.duration), Math.round(e.blockingDuration), (e.scripts || []).map(s => [Math.round(s.duration), s.invoker, s.sourceFunctionName, s.sourceCharPosition, Math.round(s.forcedStyleAndLayoutDuration)].join('|'))]); }).observe({ type: 'long-animation-frame', buffered: false }); } catch { /* */ }
}
// the parts of a frame, by name
function parts() {
  const W = window.__fr, g = window.game, now = () => performance.now(), wrap = (o, k, n) => { if (!o || typeof o[k] !== 'function' || o[k].__w) return; const f = o[k], q = function (...a) { const t = now(); try { return f.apply(this, a); } finally { W.add(n, now() - t); } }; q.__w = 1; try { o[k] = q; } catch { /* */ } };
  for (const k of Object.keys(g)) { const o = g[k]; if (o && typeof o === 'object' && typeof o.update === 'function') wrap(o, 'update', k); }
  if (g.renderer.gate) g.renderer.gate.note = (n) => { W.cur[n] = (W.cur[n] || 0) + 0.31; };
  wrap(g.post, 'render', 'draw'); wrap(g.renderer.shadowMap, 'render', 'shadows'); wrap(g.landmarks, 'onBatch', 'onBatch');
}
const st = (a) => { const s = [...a].sort((x, y) => y - x), mean = (l) => l.reduce((x, y) => x + y, 0) / l.length, low = (f) => 1000 / mean(s.slice(0, Math.max(1, Math.round(s.length * f)))); return { n: s.length, fps: 1000 / mean(s), p50: s[s.length >> 1], low1: low(0.01), low01: low(0.001), max: s[0], late25: s.filter(x => x > 25).length, late50: s.filter(x => x > 50).length }; };
// the profile's samples between two moments (page time, ms): the heaviest way down through the calls, and the functions it was in
function within(P, off, a, b) {
  const N = P.N || (P.N = new Map(P.nodes.map(n => [n.id, n]))); if (!P.up) { P.up = new Map(); for (const n of P.nodes) for (const c of n.children || []) P.up.set(c, n.id); P.t = []; let t = P.startTime; for (const d of P.timeDeltas) P.t.push(t += d); }
  const name = (n) => `${n.callFrame.functionName || '(anon)'}${n.callFrame.url ? ' ' + n.callFrame.url.split('/').pop().replace(/\?.*/, '') + ':' + (n.callFrame.lineNumber + 1) : ''}`, self = {}, tot = {}; let sum = 0;
  for (let i = 1; i < P.samples.length; i++) { const t = P.t[i] / 1000 - off; if (t < a || t > b) continue; const d = Math.min(P.timeDeltas[i] / 1000, 60); let n = N.get(P.samples[i]); if (/^\((idle|root)\)/.test(name(n))) continue; sum += d; self[name(n)] = (self[name(n)] || 0) + d; const seen = new Set(); while (n) { const k = name(n); if (!seen.has(k)) { seen.add(k); tot[k] = (tot[k] || 0) + d; } n = N.get(P.up.get(n.id)); } }
  const top = (o, k) => Object.entries(o).sort((x, y) => y[1] - x[1]).filter(e => !/^\(root|rAF|frames-check|go |^try /.test(e[0])).slice(0, k).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(' > '); return `busy ${sum.toFixed(0)} ms: ${top(tot, 16)}\n                 self: ${top(self, 6)}`;
}
const wait = (ms) => new Promise(r => setTimeout(r, ms)), res = {}; let bad = 0, b;
try {
  b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 180000, args: ['--use-angle=metal', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info', ...(FREE ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
  const p = await b.newPage(); await p.setViewport(LOW ? { width: 1280, height: 720, deviceScaleFactor: 1 } : { width: 1512, height: 860, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument(watch); await p.evaluateOnNewDocument((q) => { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.cannonTravel', '0'); localStorage.setItem('uiuc.quality', q); localStorage.setItem('uiuc.guide', '{"v":2,"st":"done","step":5}'); }, LOW ? 'low' : 'auto');
  await p.setRequestInterception(true); p.on('request', (r) => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort('blockedbyclient') : r.continue())); p.on('pageerror', (e) => { bad++; console.log('page error', e.message); });
  await p.goto(`${url}?debug&wx=clear&t=15`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 }); if (CPU > 1) await (await p.createCDPSession()).send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const cdp = await p.createCDPSession(); if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); await cdp.send('Performance.enable'); }
  const clock = async () => { const a = await p.evaluate(() => performance.now()), m = (await cdp.send('Performance.getMetrics')).metrics.find(e => e.name === 'Timestamp').value * 1000, b = await p.evaluate(() => performance.now()); return m - (a + b) / 2; };   // (the profiler's clock against the page's)
  await p.evaluate(parts); await p.evaluate(() => game.hud.startPlay()); await p.waitForFunction('!game.arriving', { timeout: 60000, polling: 'raf' }).catch(() => {});   // ("Getting ready..." covers the screen till then)
  console.log('scene     frames  average  1% low  0.1% low   worst   >25 ms  >50 ms');
  for (const k in SCENES) {
    if (ONLY.length && !ONLY.includes(k)) continue; const [sec, at, how, way, sprint] = SCENES[k];
    if (k !== 'start') await p.evaluate(async () => { const t0 = performance.now(); while (game.landmarks.left() && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 200)); });   // (all of the campus there)
    if (at && k !== 'start') { await p.evaluate(async (at, how) => { const P = game.player; if (P.boarding) P.setBoard(false, true); if (P.riding) P.setBike(false); await sim.tp(...at); if (how === 'bike') P.setBike(true); if (how === 'board') P.setBoard(true); }, at, how); await wait(1200); }
    if (how === 'world') { await p.evaluate(async () => { game.debugWorlds = true; await game.fun.planets.enter('quad'); }); await wait(2500); }
    if (how === 'game') { const [id, player] = PLAYERS[k]; await p.evaluate((id) => { game.activities.prompt = null; game.fun.games.go(id); }, id); await p.waitForFunction(() => { const q = game.activities.prompt; return q && q.label && game.state === 'play' && !/^(Leave|Enter) /.test(q.label); }, { timeout: 30000, polling: 100 }); for (let i = 0; i < 8 && !await p.evaluate((k) => game.fun[k].on, k); i++) { await p.keyboard.press('KeyE'); await wait(1500); } await p.waitForFunction((k) => game.fun[k].on && game.fun[k].mode === 'run', { timeout: 30000, polling: 100 }, k); await p.evaluate(player); }
    if (PROF) await cdp.send('Profiler.start');
    await p.evaluate(({ how, way, sprint, sec }) => {
      const W = window.__fr, K = game.input.keys, P = game.player, t0 = performance.now(); let i = 0; W.T = []; W.loaf = []; W.last = 0; W.on = true; W.fin = false;
      const go = () => { const t = (performance.now() - t0) / 1000; if (t > sec) { W.on = false; for (const c of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']) K.delete(c); W.fin = true; return; } requestAnimationFrame(go);
        if (way.length) { const [x, z] = way[Math.min(i, way.length - 1)], dx = x - P.pos.x, dz = z - P.pos.z; if (Math.hypot(dx, dz) < 12 && i < way.length - 1) i++; if (Math.hypot(dx, dz) > 4) { let d = Math.atan2(dx, -dz) - game.rig.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); game.rig.yaw += Math.max(-0.05, Math.min(0.05, d)) ; K.add('KeyW'); } else K.delete('KeyW'); if (how === 'board') { if (t < 2.4) K.add('Space'); else K.delete('Space'); } }
        if (how === 'look') game.rig.yaw += 0.045 * Math.sin(t * 0.8) * 1.5;
        if (how === 'world') { K.add('KeyW'); const q = t % 5; if (q > 3.4 && q < 4) K.add('KeyA'); else K.delete('KeyA'); if (t % 1.7 < 0.1) { if (!K.has('Space')) game.input.pressed.add('Space'); K.add('Space'); } else K.delete('Space'); }
        if (sprint) K.add('ShiftLeft'); else K.delete('ShiftLeft'); }; go(); }, { how, way, sprint, sec });
    if (how === 'menu') for (const c of ['KeyM', 'Escape', 'KeyJ', 'Escape']) { await wait(1300); await p.keyboard.press(c); }
    if (how === 'door') { await wait(1500); await p.evaluate(() => { game.fun.games.go('wall'); }); await wait(9000); await p.evaluate(() => { if (game.interiors.inside) game.interiors.exit(); }); }
    await p.waitForFunction('window.__fr.fin', { timeout: 120000 }); const { T, loaf, x, z, gfx } = await p.evaluate(() => ({ T: window.__fr.T, loaf: window.__fr.loaf, x: Math.round(game.player.pos.x), z: Math.round(game.player.pos.z), gfx: sim.gfx() }));
    let P = null, off = 0; if (PROF) { off = await clock(); P = (await cdp.send('Profiler.stop')).profile; }
    if (how === 'world' || how === 'game') { await p.evaluate(() => { for (const m of game.fun.stages) { try { m.on && m.leave(); } catch { /* */ } } }); await wait(2500); }
    const s = res[k] = st(T.map(t => t[0])), f = (v, n, d = 0) => v.toFixed(d).padStart(n); s.slow = T.filter(t => t[0] > 25).length;
    const over = has('--budget') && k !== 'start' && (s.low1 < BUDGET.low1 || s.late50 > BUDGET.late50); if (over) bad++;
    console.log(`${k.padEnd(9)} ${f(s.n, 6)}  ${f(s.fps, 7, 1)}  ${f(s.low1, 6, 1)}  ${f(s.low01, 8, 1)}  ${f(s.max, 6, 0)}  ${f(s.late25, 6)}  ${f(s.late50, 6)}   at ${x},${z}  level ${gfx.level}${over ? '  OUTSIDE THE BUDGET' : ''}`);
    if (PROF) for (const j of T.map((t, i) => i).sort((a, b) => T[b][0] - T[a][0]).slice(0, PROF)) if (T[j][0] > 25) console.log(`      frame ${String(j).padStart(4)}: ${T[j][0].toFixed(0)} ms, ${within(P, off, T[j][2] - 2, T[j][2] + T[j][0])}`);
    if (WHY) { const med = s.p50, i = T.map((t, i) => i).sort((a, b) => T[b][0] - T[a][0]).slice(0, WHY); for (const j of i) if (T[j][0] > med * 1.4) console.log(`      frame ${String(j).padStart(4)}: ${T[j][0].toFixed(0)} ms  ${Object.entries(T[j][1]).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([n, v]) => `${n} ${v.toFixed(1)}`).join(', ')}`); for (const l of loaf.slice(0, 8)) console.log('      long:', JSON.stringify(l).slice(0, 500)); }
  }
} catch (e) { bad++; console.error(e.stack || e); } finally { try { await Promise.race([b && b.close(), wait(4000)]); b && b.process() && b.process().kill('SIGKILL'); } catch { /* */ } if (srv) srv.kill(); }
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(res, null, 1)); console.log(bad ? `\n${bad} problem(s)` : '\nall good'); process.exit(bad ? 1 : 0);
