// Headless snapshot: node tools/snap.mjs "<query>" out.png [w] [h]
// query example: "pos=-4,120,0&t=17.9&play" ; extra: "&cam=x,y,z,tx,ty,tz"
import puppeteer from 'puppeteer-core';
const [q = 'play', out = 'snap.png', w = '1280', h = '720'] = process.argv.slice(2);
const port = process.env.PORT || 8123;
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', `--window-size=${w},${h}`],
});
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
await page.goto(`http://localhost:${port}/?snap&${q}`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 120000 });
const err = await page.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
if (err) { console.log('LOAD ERROR:', err); }
const cam = new URLSearchParams(q).get('cam');
const res = await page.evaluate(async (cam) => {
  if (cam) { const c = cam.split(',').map(Number); window.sim.cam(...c); }
  window.sim.step(40, 1 / 30);
  const b = window.sim.bench(20);
  return b;
}, cam);
const data = await page.evaluate(() => window.sim.snap());
const fs = await import('node:fs');
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log(JSON.stringify(res));
for (const l of logs.slice(0, 30)) console.log(l);
await browser.close();
