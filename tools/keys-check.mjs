// Opening and closing things by the keyboard, as a player on a laptop does: whatever opens over the game gives it back.
// You can walk again, the mouse looks around again without a click, and no key stays down behind a text box.
//
//   node tools/keys-check.mjs               the built dist/: under a minute (--url http://... a copy already served)
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { ALONE } from './page-prelude.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; }, wait = (ms) => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
let srv = null, url = opt('--url', ''), b, code = 2, bad = 0; if (!url) { const port = await freePort(); srv = spawn('node', ['tools/serve.mjs', String(port), 'dist'], { stdio: 'ignore' }); url = `http://localhost:${port}/`; await wait(700); }
const ok = (yes, name, more = '') => { if (!yes) bad++; console.log(`${yes ? 'ok ' : 'BAD'} ${name}${yes ? '' : '  ' + more}`); };
try {
  b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--mute-audio'], protocolTimeout: 180000 });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
  await p.evaluateOnNewDocument(ALONE); await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.quality', 'medium'); localStorage.setItem('uiuc.cannonTravel', '0'); localStorage.setItem('uiuc.guide', '{"v":2,"st":"done","step":5}'); });
  await p.setRequestInterception(true); p.on('request', (r) => (/^(http:\/\/localhost|http:\/\/127|data:|blob:)/.test(r.url()) ? r.continue() : r.abort('blockedbyclient')));
  const errs = []; p.on('pageerror', (e) => errs.push((e.stack || e.message).split('\n').slice(0, 4).join(' | ')));
  await p.goto(`${url}?debug&wx=clear&t=15`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  const st = () => p.evaluate(() => ({ state: game.state, look: !!document.pointerLockElement, chat: !!game.social.text.isOpen, menu: !!game.hud.menu.isOpen, x: game.player.pos.x, z: game.player.pos.z }));
  const key = async (c, ms = 600) => { await p.keyboard.press(c, { delay: 50 }); await wait(ms); };
  const click = (re) => p.evaluate((re) => { const e = [...document.querySelectorAll('button')].find(e => new RegExp(re, 'i').test(e.innerText.trim()) && e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden'); if (e) e.click(); return !!e; }, re);
  const walks = async () => { const a = await st(); await p.keyboard.down('KeyW'); await wait(700); await p.keyboard.up('KeyW'); await wait(200); const c = await st(); return Math.hypot(a.x - c.x, a.z - c.z) > 0.4; };
  const back = async (name) => { const s = await st(); ok(s.state === 'play' && s.look && await walks(), `after ${name} you are playing, walking and looking around`, JSON.stringify(await st())); };
  // the panel on the title, then the first Esc of the game
  await click('^dress for class'); await wait(1000); await click('^done'); await wait(600); await p.evaluate(() => game.hud.startPlay()); await p.waitForFunction('!game.arriving && game.state === "play"', { timeout: 60000 }); await wait(800); await p.mouse.click(640, 300); await wait(500);
  await back('Play'); await key('KeyM'); await key('Escape'); await back('the menu (Dress for class was opened on the title)');
  for (const [name, k] of [['the passport', 'KeyJ'], ['the quick wheel', 'KeyX'], ['the chat', 'Enter']]) { await key(k); await key(k === 'KeyX' ? 'KeyX' : 'Escape'); await back(name); }
  await p.evaluate(() => game.hud.openCustomize()); await wait(1000); await click('^done'); await wait(700); await back('Dress for class in the game');
  await p.evaluate(() => { game.fun.ui.card('<h2>Check</h2>', [{ label: 'Again', key: 'R', code: 'KeyR', fn() {} }]); }); await wait(700); await key('KeyR'); await back('a results card');
  await key('Enter', 400); const c1 = (await st()).chat; await key('Escape', 400); await key('Enter', 400); const c2 = (await st()).chat; await key('Escape', 400); ok(c1 && c2, 'Enter opens the chat every time', JSON.stringify([c1, c2]));
  await p.keyboard.down('KeyW'); await wait(300); await key('Enter', 400); await p.keyboard.up('KeyW'); await wait(200); await key('Escape', 600); const a = await st(); await wait(900); const z = await st(); ok(Math.hypot(a.x - z.x, a.z - z.z) < 0.3, 'W let go while you type is let go');
  ok(!errs.length, 'no page errors', errs.join(' || ').slice(0, 600));
  console.log(bad ? `keys check FAILED: ${bad}` : 'keys check passed'); code = bad ? 1 : 0;
} catch (e) { console.error('could not run:', e.message.slice(0, 400)); } finally { if (b) { const pr = b.process(); await Promise.race([b.close(), wait(3000)]); try { pr.kill('SIGKILL'); } catch { /* gone */ } } if (srv) srv.kill(); process.exit(code); }
