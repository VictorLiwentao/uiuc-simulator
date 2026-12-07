// node tools/people/run.mjs <url> [outJson] [timeoutSec] : open a page in headless Chrome (GPU), wait for window.__done,
// save window.__out as JSON and window.__files (name -> base64) as files. Chrome: $CHROME, or the usual macOS place.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [url, out, tmo = '300', vp = '1280x720'] = process.argv.slice(2);
const [w, h] = vp.split('x').map(Number);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 1200000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: w, height: h });
page.on('console', m => console.log(`[${m.type()}] ${m.text()}`.slice(0, 2000)));
page.on('pageerror', e => console.log('[pageerror] ' + e.message));
await page.goto(url);
await page.waitForFunction('window.__done === true', { timeout: +tmo * 1000, polling: 500 });
const res = await page.evaluate(() => window.__out);
if (out) fs.writeFileSync(out, typeof res === 'string' ? res : JSON.stringify(res, null, 1));
// optional binary outputs: window.__files = { name: base64 }
const files = await page.evaluate(() => window.__files ? Object.keys(window.__files) : []);
for (const f of files) { const b64 = await page.evaluate((f) => window.__files[f], f); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log('wrote', f); }
await browser.close();
