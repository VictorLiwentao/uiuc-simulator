// Way in, way out: every game on the Games list, in the real page with the real keys. Go takes you there, the prompt
// shows, E starts it, it has your hands (or the screen), its own key ends it, and the campus is as it was: walking works,
// nothing is left busy. A game added to the list (src/fun/games.js) is checked with the rest.
//
//   node tools/enter-check.mjs              the built dist/: about a minute (--url http://... a copy already served)
//   --src                                   the source instead (readable places for page errors)
//   --only planet,tower                     some of them     --phone   a phone-sized page on Low (starts by the prompt's own tap)
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { ALONE } from './page-prelude.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; }, PHONE = argv.includes('--phone'), ONLY = opt('--only', '').split(',').filter(Boolean);
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
let srv = null, url = opt('--url', ''), b, code = 2; if (!url) { const port = await freePort(); srv = spawn('node', ['tools/serve.mjs', String(port), argv.includes('--src') ? '.' : 'dist'], { stdio: 'ignore' }); url = `http://localhost:${port}/`; await new Promise(r => setTimeout(r, 700)); }
const wait = (ms) => new Promise(r => setTimeout(r, ms));
try {
  b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--mute-audio'], protocolTimeout: 180000 });
  const p = await b.newPage(); await p.setViewport(PHONE ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1280, height: 720 });
  await p.evaluateOnNewDocument(ALONE); await p.evaluateOnNewDocument((q) => { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.quality', q); localStorage.setItem('uiuc.cannonTravel', '0'); localStorage.setItem('uiuc.guide', '{"v":2,"st":"done","step":5}'); }, PHONE ? 'low' : 'medium');
  await p.setRequestInterception(true); p.on('request', (r) => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort('blockedbyclient') : r.continue()));
  let errs = []; p.on('pageerror', (e) => errs.push((e.stack || e.message).split('\n').slice(0, 5).join(' | ')));
  await p.goto(`${url}?debug&wx=clear&t=15`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 }); await p.evaluate(() => game.hud.startPlay()); await wait(800);
  const st = () => p.evaluate(() => { const g = game, f = g.fun; return { state: g.state, prompt: ((g.activities.prompt || {}).label) || '', hands: f.hands(), stage: f.stages.some(m => m.on) || !!f.chime.on, busy: f.busy(), card: !!document.querySelector('.fun-card'), planetBusy: f.stages.some(m => m.busy), inside: !!(g.interiors && g.interiors.inside), space: !!g.space, y: g.player.pos.y, x: g.player.pos.x, z: g.player.pos.z, vis: g.player.obj.parent !== null }; });
  const until = async (f, ms) => { const t0 = Date.now(); let s; do { s = await st(); if (f(s)) return s; await wait(150); } while (Date.now() - t0 < ms); return null; };
  const ids = (await p.evaluate(() => game.fun.games.list.map(e => e.id))).filter(id => !ONLY.length || ONLY.includes(id)); let bad = 0;
  for (const id of ids) {
    errs = []; const t0 = Date.now(), why = []; let at = null, on = null;
    await p.evaluate((id) => { game.activities.prompt = null; game.fun.games.go(id); }, id); await wait(700);   // (past the fade: not the last game's prompt)
    const door = await p.evaluate((id) => !!game.fun.games.get(id).door, id); at = await until(s => s.prompt && s.state === 'play' && (!door || s.inside) && !/^(Leave|Enter) /.test(s.prompt), 14000); if (!at) why.push(`no prompt where Go takes you (${JSON.stringify(await st())})`);
    if (at) {
      await wait(500); if (PHONE) await p.evaluate(() => { const q = game.activities.prompt; q && q.onInteract && q.onInteract(); }); else await p.keyboard.press('KeyE');
      if (id === 'planet') { await p.waitForSelector('#stars.on', { timeout: 6000 }).then(() => p.evaluate(() => document.querySelector('#stars .w').click())).catch(() => why.push('no star map')); }
      on = await until(s => (s.hands || s.stage || s.card) && !s.planetBusy, 12000); if (!on) why.push(`"${at.prompt}" does not start it (${JSON.stringify(await st())})`);
      await wait(1600);
      for (let i = 0; i < 3; i++) { const s = await st(); if (!s.busy && !s.hands && !s.stage && !s.card) break; await p.keyboard.press(s.hands && !s.card ? 'Backspace' : 'Escape'); await wait(1300); }
      const off = await until(s => s.state === 'play' && !s.busy && !s.hands && !s.stage && !s.card && !s.space && s.vis && isFinite(s.y), 7000); if (!off) why.push(`does not end (${JSON.stringify(await st())})`);
      else { const a = await st(); await p.keyboard.down('KeyS'); await wait(600); await p.keyboard.up('KeyS'); const c = await st(); if (Math.hypot(c.x - a.x, c.z - a.z) < 0.3) { await p.keyboard.down('KeyD'); await wait(700); await p.keyboard.up('KeyD'); const d = await st(); if (Math.hypot(d.x - a.x, d.z - a.z) < 0.3) why.push('cannot walk afterwards'); } }
    }
    if (errs.length) why.push('page error: ' + errs[0].slice(0, 700)); if (why.length) bad++; console.log(`${why.length ? 'BAD' : 'ok '} ${id.padEnd(8)} ${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${at ? at.prompt : ''}${on && on.hands ? ` [${on.hands}]` : ''}${why.length ? '\n     ' + why.join('\n     ') : ''}`);
    if (why.length) await p.evaluate(() => { for (const m of game.fun.stages) { try { m.on && m.leave(); } catch { /* */ } } });
  }
  console.log(bad ? `enter check FAILED: ${bad} of ${ids.length}` : `enter check passed: ${ids.length} games in and out`); code = bad ? 1 : 0;
} catch (e) { console.error('could not run:', e.message.slice(0, 400)); } finally { if (b) { const pr = b.process(); await Promise.race([b.close(), wait(3000)]); try { pr.kill('SIGKILL'); } catch { /* gone */ } } if (srv) srv.kill(); process.exit(code); }
