// The walking crowd at every place you can arrive at (crowd-lib.mjs, which npm run check runs too): how many people, how
// close together, the worst places. Fails when people stand inside each other or pile up on one stretch of path.
// Usage: node tools/crowd-check.mjs [dir=dist] [how many of the worst to print=10]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { VISITS, visitPlaces, judge } from './crowd-lib.mjs';
import { ALONE } from './page-prelude.mjs';
const [dir = 'dist', top = '10'] = process.argv.slice(2);
const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const srv = spawn(process.execPath, ['tools/serve.mjs', String(port), dir], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
let out = null;
try {
  const page = await browser.newPage(); await page.setViewport({ width: 640, height: 400 });
  await page.setRequestInterception(true);
  page.on('request', r => (/^https:\/\/(stats\.illinoissimulator\.com|[a-z.]*cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument(ALONE);
  await page.goto(`http://localhost:${port}/?debug&snap&q=low`, { waitUntil: 'load' });   // (?snap: every landmark built, so every door you can arrive at is known; nothing moves by itself)
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  out = await page.evaluate(visitPlaces, VISITS);
} finally { await browser.close(); srv.kill(); }
const { bad, line, worst, sum } = judge(out), pad = (v, n) => String(v).padStart(n);
for (const c of VISITS.counts) for (const h of VISITS.hours) for (const at of VISITS.secs) {
  const R = worst.filter(r => r.count === c.name && r.hour === h.name && r.at === at);
  console.log(`\n${c.name}, ${h.name}, ${at} s after arriving: ${(sum('people', R) / R.length).toFixed(1)} people within ${VISITS.R} m of a place (${(sum('view', R) / R.length).toFixed(1)} in the picture), ${sum('touching', R)} pair(s) inside each other`);
  for (const r of [...R.slice(0, +top), ...R.slice(+top).filter(r => /^(Main Quad|Green Street|Illini Union)$/.test(r.place))]) console.log(`  ${r.place.slice(0, 46).padEnd(46)} ${pad(r.people, 3)} people (${pad(r.bikes, 2)} riding), ${pad(r.view, 2)} in the picture, closest ${r.closest > 50 ? '  -  ' : r.closest.toFixed(2) + ' m'}, ${pad(r.circle, 2)} in a 10 m circle${r.touching ? `, ${r.touching} inside each other` : ''}`);
}
console.log('\n' + line);
if (bad.length) { console.error('CROWD CHECK FAILED'); for (const b of bad.slice(0, 40)) console.error(' -', b); if (bad.length > 40) console.error(` ... and ${bad.length - 40} more`); process.exit(1); }
console.log('crowd check passed');
