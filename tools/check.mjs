// Headless boot check: serve dist/, open the game, start playing, fail on any console error or GL error. Then build
// every landmark still to come (they stream in after the title) and check that src/landmarks/areas.js is right about
// each: where it draws, its meta, the trees it looks at (the game goes by that table until it has the code). Meanwhile every object's matrices are
// audited against what stock three.js would compute (src/matrices.js skips the work for what did not move). Last, the
// walking crowd is tried out at every place you can arrive at (crowd-lib.mjs): nobody inside anybody, no pile-ups.
// Usage: node tools/check.mjs [dir=dist]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import { measureAreas, compareAreas } from './areas-lib.mjs';
import { ALONE } from './page-prelude.mjs';
import { VISITS, visitPlaces, judge } from './crowd-lib.mjs';
import * as TABLES from '../src/landmarks/areas.js';
import { VIEWS } from '../src/landmarks/views.js';
const dir = process.argv[2] || 'dist';
// any free port, so checks in two worktrees can run at the same time
const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const srv = spawn(process.execPath, ['tools/serve.mjs', String(port), dir], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const errors = [];
// Invisible things must not catch taps or clicks: anything see-through (opacity ~0 up its ancestors) that still takes
// pointer events and is what a tap at its centre would hit. (A hidden panel over the screen swallows taps silently.)
const ghostTaps = () => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.pointerEvents === 'none' || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue;
    let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    if (o > 0.02) continue;
    // (on its way in, or out: a slow first frame is not a fault; what stays unseen is found at the next look)
    let fading = false; for (let e = el; e && !fading; e = e.parentElement) fading = e.getAnimations().some(a => a.playState === 'running' && a.effect.getKeyframes().some(k => 'opacity' in k) && a.effect.getComputedTiming().iterations < 9);
    if (fading) continue;
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`;
    let path = name(el); for (let e = el.parentElement; e && e !== document.body && !path.includes('#'); e = e.parentElement) path = name(e) + ' > ' + path;
    if (hit && (hit === el || el.contains(hit))) out.push(path);
  }
  return out;
};
// The source as it is, every module of it: a bundle turns the `const`s of a file into `var`s, so something used before it is
// defined is a silent `undefined` in the built game (a rule that never applied, once), and an error only here.
const sourceRuns = async () => {
  const at = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
  const src = spawn(process.execPath, ['tools/serve.mjs', String(at), '.'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 600));
  const page = await browser.newPage(), files = fs.readdirSync('src', { recursive: true }).map(f => String(f)).filter(f => f.endsWith('.js') && !/^dev\/|^(main|start|compat)\.js$/.test(f));
  try {
    page.on('pageerror', e => errors.push('source: ' + e.message));
    await page.setRequestInterception(true); page.on('request', r => (/^https?:\/\/localhost/.test(r.url()) || !/^http/.test(r.url()) ? r.continue() : r.abort()));
    await page.evaluateOnNewDocument(ALONE);
    await page.goto(`http://localhost:${at}/?debug`, { waitUntil: 'load', timeout: 60000 });   // (main.js and what it needs have run by then)
    for (const b of await page.evaluate((fs) => Promise.all(fs.map(f => import('/src/' + f).then(() => 0, e => `${f}: ${e.message}`))), files)) if (b) errors.push('source: ' + b);
    console.log(`source: ${files.length} modules run on their own`);
  } catch (e) { errors.push('source: ' + e.message); }
  await page.close().catch(() => {}); src.kill();
};
const scan = async (page, when) => { for (const g of await page.evaluate(ghostTaps)) errors.push(`invisible element catches taps (${when}): ${g}`); };
const source = sourceRuns();
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  // never the real stats server or Cloudflare's analytics from a test (a local copy doesn't ask it anyway: api.js READ / REPORT)
  await page.setRequestInterception(true);
  page.on('request', r => (/^https:\/\/(stats\.illinoissimulator\.com|[a-z.]*cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument(ALONE);   // (not a player among people)
  // What phones refuse that this computer's driver takes: a list written out in a shader, vec3[8](...), which the compiler
  // of Mali graphics (Pixel 6 to 9, many Galaxy A) rejects, so whatever that shader draws is missing there.
  await page.evaluateOnNewDocument(() => {
    const G = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, src = G && G.shaderSource, bad = window.__badGLSL = new Set();
    if (G) G.shaderSource = function (s, t) { for (const m of String(t).replace(/\/\/.*$/gm, '').matchAll(/^.*\b(?:float|int|uint|bool|[biu]?vec[234]|mat[234])\s*\[\s*\w*\s*\]\s*\(.*$/gm)) bad.add(m[0].trim().slice(0, 160)); return src.call(this, s, t); };
  });
  // An exception that the game caught and only warned about counts too: a building whose code threw stands half built
  // (or not at all), and nothing else says so.
  page.on('console', m => {
    const threw = m.args().find(a => a.remoteObject().subtype === 'error');
    if (m.type() === 'error' || threw) errors.push(m.text() + (threw ? ' ' + String(threw.remoteObject().description).split('\n').slice(0, 3).join(' | ') : ''));
  });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${port}/?debug&areas`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 120000 });
  const loadErr = await page.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
  if (loadErr) errors.push('loading screen error: ' + loadErr);
  await new Promise(r => setTimeout(r, 2500)); await scan(page, 'title');   // (once the title menu has faded in)
  // the title menu's primary button (Play / Continue); the old #menu stays in the DOM, hidden
  await page.click('#tmenu .tm-primary').catch(() => page.click('#btn-play')).catch(() => errors.push('no Play button'));
  for (const t of [1000, 3000]) { await new Promise(r => setTimeout(r, t)); await scan(page, `playing, ${t === 1000 ? 1 : 4} s`); }
  await page.setViewport({ width: 390, height: 844 }); await new Promise(r => setTimeout(r, 800)); await scan(page, 'playing, phone size');
  await page.setViewport({ width: 1280, height: 720 });
  const gl = await page.evaluate(() => window.game && window.game.renderer.getContext().getError());
  if (gl !== 0) errors.push('GL error ' + gl);
  for (const l of await page.evaluate(() => [...window.__badGLSL])) errors.push('a shader writes out a list, which Mali phones refuse (use a uniform): ' + l);
  // ... and more than 13 textures in one shader, which Chrome allows on no PowerVR phone
  for (const l of await page.evaluate(() => { const g = window.game.renderer.getContext(), out = [];
    for (const p of window.game.renderer.info.programs) { let n = 0; const P = p.program; for (let i = 0; i < g.getProgramParameter(P, g.ACTIVE_UNIFORMS); i++) { const u = g.getActiveUniform(P, i); if ([g.SAMPLER_2D, g.SAMPLER_CUBE, g.SAMPLER_3D, g.SAMPLER_2D_SHADOW, g.SAMPLER_2D_ARRAY].includes(u.type)) n += u.size; } if (n > 13) out.push(`${p.name || p.type} ${n}`); }
    return out; })) errors.push('a shader with more than 13 textures: ' + l);
  const state = await page.evaluate(() => window.game && window.game.state);
  if (state !== 'play') errors.push('state after Play is ' + state);
  // from here on every scene update is checked against stock three.js matrices (src/matrices.js; it slows each frame,
  // so only after the screens above): each object found wrong is logged as an error, which fails the check
  await page.evaluate(() => window.sim.matrixAudit(true));
  // the rest of the landmarks, as they would stream in; then where each draws
  const left = await page.evaluate(async () => { const L = window.game.landmarks, n = L.left(); await L.buildAll(); return n; });
  if (!left) errors.push('every landmark was built before the title (nothing streamed in after it)');
  for (const pr of compareAreas(await page.evaluate(measureAreas), TABLES)) errors.push(pr);
  // what the title's camera shows (views.js) was measured with these stops and these landmarks
  const stops = await page.evaluate(() => window.game.landmarks.flyover.map(f => [f.name, ...[f.x, f.z, f.r, f.h, f.y ?? 8, f.a0 ?? 0].map(v => +(+v).toFixed(3))].join())), known = new Set(VIEWS.stops.map(v => [v.name, ...v.at].join())), built = await page.evaluate(() => window.game.landmarks.list.map(l => l.meta.name));
  const old = [...stops.filter(f => !known.has(f)).map(f => `title stop ${f}`), ...built.filter(n => !VIEWS.modules.includes(n))];
  if (old.length) errors.push(`src/landmarks/views.js is out of date (npm run views): ${old.join(' | ')}`);
  await new Promise(r => setTimeout(r, 1000));   // (a few frames of play with everything built)
  const audit = await page.evaluate(() => window.sim.matrixAudit());
  if (!audit || !audit.updates) errors.push('the matrix audit did not run');
  else console.log(`matrix audit: ${audit.updates} scene updates, ${audit.objects} objects checked, ${audit.wrong.length} wrong`);
  await page.evaluate(() => window.sim.matrixAudit(false));
  const sl = await page.evaluate(() => window.game.buildings.standIns.size);
  if (sl) errors.push(`${sl} stand-in(s) still standing after every landmark was built`);
  // the crowd (every door you can arrive at is known by now)
  const crowd = judge(await page.evaluate(visitPlaces, VISITS));
  console.log(crowd.line);
  for (const b of crowd.bad.slice(0, 8)) errors.push(b);
  if (crowd.bad.length) errors.push('(npm run crowd prints the worst places)');
} catch (e) { errors.push(String(e)); }
await source; await browser.close(); srv.kill();
if (errors.length) { console.error('BOOT CHECK FAILED'); for (const e of errors) console.error(' -', e); process.exit(1); }
console.log('boot check passed');
