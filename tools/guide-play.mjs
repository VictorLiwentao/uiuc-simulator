// A robot plays Orientation (src/guide.js) from the first step to the first semester-up in the real game, with a mouse and
// keys or as a phone, and says how long each step took and where it got stuck. It reads at a person's pace, presses what
// the card says, walks round what is in its way, wins the wall run and fetches a first piece of glass.
//   npm run build && node tools/guide-play.mjs [--dist | --url http://localhost:8401/] [--phone] [--from "Illini Union,State Farm Center"] [--shots dir] [--wx rain] [--t 21.5] [--slow 4]
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const puppeteer = createRequire(import.meta.url)('puppeteer-core'), argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const PHONE = argv.includes('--phone'), FROM = opt('from', ',Memorial Stadium,State Farm Center').split(','), SHOTS = opt('shots', ''), WX = opt('wx', 'clear'), T = opt('t', '17'), SLOW = +opt('slow', 4), wait = (ms) => new Promise(r => setTimeout(r, ms));
let base = opt('url', ''), srv = null;
if (!base) {
  const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
  srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), 'dist'], { stdio: 'ignore' }); await wait(700); base = `http://localhost:${port}/`;
}
// the robots of the wall and the worlds, as one script for the page
const root = new URL('..', import.meta.url).pathname;
const bots = (await esbuild.build({ stdin: { contents: `import { Bot } from './src/planets/world/bot.js'; import ways from './src/planets/world/quad-ways.js'; import { robot } from './tools/wall-check.mjs'; window.__bots = { Bot, ways, robot };`, resolveDir: root }, bundle: true, write: false, format: 'iife', banner: { js: 'globalThis.process = globalThis.process || { argv: ["", ""] };' }, logLevel: 'error' })).outputFiles[0].text;

// what the player does, in the page: a loop beside the game's own
function PLAYER(PHONE, SLOW) {
  const g = game, I = g.input, D = g.fun.dlg, log = window.__log = [], P = g.player; let last = '', stepAt = 0, start = g.t, key = null;
  const say = (...a) => log.push(`${(g.t - start).toFixed(1).padStart(6)}  ${a.join(' ')}`), B = window.__play = { done: false, marks: [], t: () => g.t - start };
  const press = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })), 70); };
  const tap = (el) => { const o = { bubbles: true, pointerId: 7 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.click(); setTimeout(() => el.dispatchEvent(new PointerEvent('pointerup', o)), 70); };
  const sees = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); if (r.width < 2) return false; for (let e = el; e && e !== document.body; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.3) return false; return true; };
  const act = () => { if (PHONE) tap(document.querySelector('#tbtns [data-role="act"]')); else press('KeyE'); };
  const suit = () => { if (PHONE) tap(document.querySelector('#ttravel button[data-m="suit"]')); else press('KeyR'); };
  const go = (yaw, run) => { let d = yaw - g.rig.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rig.yaw += d * 0.16; I.lastLook = performance.now(); if (Math.abs(d) > 1) return stop(); if (PHONE) { I.move.x = 0; I.move.y = 1; I.sprint = !!run; } else { I.keys.add('KeyW'); run ? I.keys.add('ShiftLeft') : I.keys.delete('ShiftLeft'); } };
  const stop = () => { I.move.x = I.move.y = 0; I.sprint = false; I.keys.delete('KeyW'); I.keys.delete('ShiftLeft'); };
  // walk to a point, round what is in the way: no nearer for a second and a half: off to one side for a while
  const W = { best: 1e9, t: 0, side: 1, off: 0, a: 0, key: '' };
  const walk = (x, z, run, tol = 1.5) => {
    const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz), k = x.toFixed(0) + z.toFixed(0), dt = 0.05; if (k !== W.key) Object.assign(W, { key: k, best: d, t: 0, off: 0, n: 0 });
    if (d < tol) { stop(); return true; } if (d < W.best - 0.4) { W.best = d; W.t = 0; } else W.t += dt;
    if (W.off > 0) W.off -= dt; else if (W.t > 1.5) { W.n++; W.side = W.n % 3 ? W.side : -W.side; W.off = 1 + W.n * 0.5; W.a = 1.5; W.t = -W.off; W.best = d + 4; if (W.n === 4 || W.n === 9) say(`   in the way of something at (${P.pos.x.toFixed(0)}, ${P.pos.z.toFixed(0)}), going to (${x.toFixed(0)}, ${z.toFixed(0)}), ${d.toFixed(0)} m left`); }
    go(Math.atan2(dx, -dz) + (W.off > 0 ? W.side * W.a : 0), run); return false;
  };
  const chars = (h) => h.replace(/<[^>]+>/g, '').length; let read = 0, box = null, seen = '', think = 0, wallAt = 0, bot = null, leaveAt = 0, starAt = 0;
  B.loop = setInterval(() => {
    const G = g.guide, W0 = g.fun.wall, PL = g.fun.planets, id = G.phase === 'step' ? G.id : G.phase;
    if (id !== last) { say(`-> ${id}`, `(${(g.t - stepAt).toFixed(0)} s since the last)`); B.marks.push([id, +(g.t - start).toFixed(1)]); last = id; stepAt = g.t; }
    if (document.querySelector('#sem-up.on') && !B.sem) { B.sem = +(g.t - start).toFixed(1); say('SEMESTER UP:', document.querySelector('#sem-up').innerText.replace(/\s+/g, ' ').slice(0, 90)); B.done = true; stop(); clearInterval(B.loop); return; }
    if (g.t - stepAt > 240 && !B.slow) { B.slow = true; say('STUCK: four minutes in', id, `at (${P.pos.x.toFixed(0)}, ${P.pos.z.toFixed(0)}) y ${P.pos.y.toFixed(1)}, state ${g.state}, air ${g.gadgets.air.mode}`); }
    // someone is talking: read it, then on
    if (D.on) { stop(); const k = D.i + D.full; if (box !== k) { box = k; read = g.t + 0.6 + chars(D.full) / 17; say(`   ${D.speaker.name}${/phone/.test(D.speaker.role) ? ' (phone)' : ''}: ${D.full.replace(/<[^>]+>/g, '')}`); } if (g.t > read && !D.typing) { if (PHONE) document.querySelector('#fun-dlg').click(); else press('KeyE'); read = g.t + 1; } return; }
    // in the wall run, on the star map, in the stars
    if (W0.on) { if (!W0.bot && W0.play) { const p = W0.play, st = p.step.bind(p), r = __bots.robot(p, SLOW); let acc = 0; p.step = (dt) => { acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; st(1 / 60, r()); } }; W0.bot = () => ({ x: 0, y: 0, press: false, jump: false, down: false });   /* (sixty steps a second, as it was taught) */ wallAt = g.t; say('   the wall run starts'); } if (W0.play && !W0.play.done && g.t - wallAt > 60 * (B.wm = B.wm || 1)) { B.wm++; say(`   on the wall for ${(g.t - wallAt).toFixed(0)} s: phrase ${W0.play.phrase}, at (${W0.play.x.toFixed(0)}, ${W0.play.y.toFixed(0)})`); } const b = [...document.querySelectorAll('.fun-card button')].find(b => /Leave/.test(b.textContent)); if (b && sees(b)) { leaveAt = leaveAt || g.t + 3; if (g.t > leaveAt) { say(`   the wall run took ${(W0.play.clock || 0).toFixed(0)} s, ${(g.t - wallAt).toFixed(0)} s with its card`); leaveAt = 0; W0.bot = null; b.click(); } } return; }
    const st = document.querySelector('#stars.on'); if (st) { starAt = starAt || g.t + 3; if (performance.now() > (B.st = B.st || performance.now() + 3000)) { B.st = 0; st.querySelector('[data-id="quad"]').click(); say('   Quad World'); } return; }
    if (g.space) {
      const S = PL.W; if (S && S.mode === 'run' && !bot) { bot = new __bots.Bot(S.w); const old = S.w.on.move; bot.i = __bots.ways.morning(bot, S.w); bot.t0 = performance.now(); S.bot = (h) => { try { const r = bot.i.next(); if (!r.done) return r.value; bot.i = bot.taken ? (function* () { for (;;) yield bot.inp(); })() : bot.take('morning'); bot.taken = 1; } catch (e) { say('   in the stars:', e.message, '(again)'); bot.i = __bots.ways.morning(bot, S.w); } return bot.inp({}); }; say('   in the stars, looking at', S.guide ? S.guide.name : 'nothing'); }
      if (S && S.w.find('morning').got && !bot.got) { bot.got = performance.now(); say(`   a piece of glass after ${((bot.got - bot.t0) / 1000).toFixed(0)} s`); }
      if (bot && bot.got && performance.now() > bot.got + 9000 && !bot.left) { bot.left = 1; S.bot = null; document.querySelector('#world .x').click(); say('   left'); } return;
    }
    if (g.state !== 'play' || g.gadgets.cannon.busy || G.busy() || g.gadgets.tf.busy) { stop(); if (g.t - stepAt > 60 && !B.wt && G.busy() && !g.gadgets.cannon.busy) { B.wt = 1; say('   (the card is hidden: something else is going on)'); } think = g.t + 0.5; return; }
    // a new text: read it, then do it
    const words = document.querySelector('#guide .tt').textContent; if (words !== seen) { seen = words; think = g.t + 0.8 + (words.length + document.querySelector('#guide .hw').textContent.length) / 17; say(`   card: "${words}" / ${document.querySelector('#guide .hw').textContent}`); } if (g.t < think) { stop(); return; }
    const fly = [...document.querySelectorAll('#guide .acts button')].find(b => b.style.display !== 'none' && b.offsetParent);
    if (id === 'hello') walk(G.june.x, G.june.z, false, 2.6);
    else if (id === 'suit') { stop(); if (!g.gadgets.suit.on) { suit(); think = g.t + 2; } }
    else if (id === 'roof' && !G.swung()) {   // (jump, hold, let go: on a phone the button does the jump as well)
      if (g.gadgets.air.mode) return; const b = PHONE && g.gadgets.ui.touch; think = g.t + 3; say('   swing');
      if (b) { b.swing = true; setTimeout(() => { b.swing = false; }, 1200); } else { press('Space'); setTimeout(() => I.keys.add('ShiftLeft'), 330); setTimeout(() => I.keys.delete('ShiftLeft'), 1500); }
    }
    else if (id === 'roof') { const R = G.roof, air = g.gadgets.air.mode; if (!R) { if (!B.nr) { B.nr = 1; say('NO ROOF near', P.pos.x.toFixed(0), P.pos.z.toFixed(0)); } return; } if (!B.r) { B.r = 1; say(`   the acorn is on ${R.name || 'a building'}, ${R.y.toFixed(0)} m up, ${R.d.toFixed(0)} m away${R.seen ? '' : ', out of sight'}`); } if (air === 'roof') { stop(); return; }
      if (!B.foot && !air) { if (walk(R.foot[0] + (R.foot[0] - R.x) * 1.6, R.foot[1] + (R.foot[1] - R.z) * 1.6, true, 2.2)) B.foot = 1; if (Math.hypot(P.pos.x - R.foot[0], P.pos.z - R.foot[1]) < 2.5) B.foot = 1; } else { go(Math.atan2(R.x - P.pos.x, -(R.z - P.pos.z)), true); B.up = (B.up || 0) + 0.05; if (B.up > 14) { B.up = 0; B.foot = 0; say('   the wall was not run up: again'); } } }
    else if (id === 'game') { if (fly) { say('   Fly there'); fly.click(); think = g.t + 4; return; } const s = G.wallSpot(); if (walk(s.x, s.z, true, 1.3)) { act(); think = g.t + 1.5; } }
    else if (id === 'glass') { if (fly) { say('   Fly there'); fly.click(); think = g.t + 4; return; } const s = G.scopeSpot(); if (walk(s.x, s.z, true, 2)) { act(); think = g.t + 1.5; } }
    else stop();
  }, 50);
}

const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], timeout: 180000, protocolTimeout: 900000 }); let bad = 0; const rows = [];
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
try {
  for (const from of FROM) {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(), tag = (from || 'the start').replace(/\W+/g, '-') + (PHONE ? '-phone' : ''); await p.setViewport(PHONE ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1280, height: 760, deviceScaleFactor: 1 });
    await p.setRequestInterception(true); p.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));   // (never the real stats server, nor the campus other people are on)
    await p.evaluateOnNewDocument((ph) => { try { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.clock', 'golden'); localStorage.setItem('uiuc.install', JSON.stringify({ v: 1, yes: true })); if (ph) localStorage.setItem('uiuc.quality', 'low'); } catch { /* */ } }, PHONE);
    p.on('framenavigated', f => { if (f === p.mainFrame()) console.log('PAGE', f.url().slice(0, 90)); }); p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message.slice(0, 300)); }); p.on('console', m => { if (/^guide/.test(m.text())) { bad++; console.log('console', m.text().slice(0, 400)); } });
    await p.goto(`${base}?debug&wx=${WX}&t=${T}`, { waitUntil: 'load', timeout: 180000 }); await p.waitForFunction('window.__ready === true', { timeout: 180000, polling: 200 }); await p.evaluate(bots);
    await p.evaluate((n) => { const s = n ? game.spawns.find(n) : undefined; game.hud.startPlay(s && { ...s, name: n }); }, from); await p.evaluate(PLAYER, PHONE, SLOW);
    console.log(`\n=== from ${from || 'the usual start'}, ${PHONE ? 'phone' : 'laptop'}, ${WX}, ${T}:00`); let n = 0, shot = 0; const t0 = Date.now(); let key = '';
    for (;;) {
      await wait(400); const r = await p.evaluate((n) => ({ L: __log.slice(n), done: __play.done, t: __play.t(), k: `${game.guide.phase === 'step' ? game.guide.id : game.guide.phase}-${game.fun.dlg.on ? 'talk' + game.fun.dlg.i : game.fun.wall.on ? 'wall' : game.space ? 'stars' : game.gadgets.air.mode || 'foot'}${game.guide.vis ? '-card' : ''}` }), n); n += r.L.length; for (const l of r.L) console.log(l);
      if (SHOTS && r.k !== key) { key = r.k; await wait(700); await p.screenshot({ path: path.join(SHOTS, `${tag}-${String(shot++).padStart(2, '0')}-${key}.jpg`), type: 'jpeg', quality: 72 }); }
      if (r.done || Date.now() - t0 > 900000) { if (!r.done) { bad++; console.log('NEVER FINISHED'); } if (SHOTS) { await wait(1500); await p.screenshot({ path: path.join(SHOTS, `${tag}-99-end.jpg`), type: 'jpeg', quality: 80 }); } break; }
    }
    const e = await p.evaluate(() => ({ m: __play.marks, sem: __play.sem, st: game.guide.s.st, h: game.degree.hours(), stuck: __log.filter(l => /STUCK|NO ROOF|in the way/.test(l)).length })); if (e.st !== 'done') bad++; rows.push([from || 'the usual start', e]); await ctx.close();
  }
} finally { await b.close(); if (srv) srv.kill(); }
console.log(''); for (const [f, e] of rows) console.log(`${f.padEnd(24)} semester up after ${e.sem ? Math.floor(Math.round(e.sem) / 60) + ':' + String(Math.round(e.sem) % 60).padStart(2, '0') : 'never'}   ${e.m.map(([k, t]) => `${k} ${t}`).join('  ')}   hours ${e.h}, stuck ${e.stuck}`);
process.exit(bad ? 1 : 0);
