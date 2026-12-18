// Headless boot check: serve dist/, open the game, start playing, fail on any console error or GL error.
// Usage: node tools/check.mjs [dir=dist]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
const dir = process.argv[2] || 'dist';
// any free port, so checks in two worktrees can run at the same time
const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const srv = spawn(process.execPath, ['tools/serve.mjs', String(port), dir], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const errors = [], warnings = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  // Public multiplayer relays come and go; a relay refusing a WebSocket is the network, not the build.
  const relayNoise = (t) => /^WebSocket connection to 'wss:\/\/[^']+' failed/.test(t);
  page.on('console', m => { if (m.type() !== 'error') return; if (relayNoise(m.text())) warnings.push(m.text()); else errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${port}/?debug`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 120000 });
  const loadErr = await page.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
  if (loadErr) errors.push('loading screen error: ' + loadErr);
  // the title menu's primary button (Walk the Quad / Continue); the old #menu stays in the DOM, hidden
  await page.click('#tmenu .tm-primary').catch(() => page.click('#btn-play')).catch(() => errors.push('no Play button'));
  await new Promise(r => setTimeout(r, 4000));
  const gl = await page.evaluate(() => window.game && window.game.renderer.getContext().getError());
  if (gl !== 0) errors.push('GL error ' + gl);
  const state = await page.evaluate(() => window.game && window.game.state);
  if (state !== 'play') errors.push('state after Play is ' + state);
} catch (e) { errors.push(String(e)); }
await browser.close(); srv.kill();
if (errors.length) { console.error('BOOT CHECK FAILED'); for (const e of errors) console.error(' -', e); process.exit(1); }
for (const w of warnings) console.warn(' (relay warning)', w);
console.log('boot check passed');
