// Memory check: a phone-sized page on Low (390 x 844, touch, 3x) loads the campus and plays for a while, measured
// throughout: the page's whole process (macOS phys_footprint: what iOS judges a page by, the weld workers included), the
// main thread's JS heap (used + array buffers), and the graphics process at the end. Fails when the median of the runs
// goes more than SLACK over tools/memory-budget.json, so a change can't quietly bring back what a memory round took out.
//
//   node tools/memory-check.mjs              serve the source (.) and measure it
//   node tools/memory-check.mjs --dist       the built dist/ instead
//   node tools/memory-check.mjs --update     write the medians measured now as the new budget
//   --loose                                  the peaks with the garbage left lying, as Chrome does it
//   --runs N (default 3)  --play S (seconds of play after loading, default 25)
//
// macOS only (the footprint tool). Measured on an Apple M1 Pro, Chrome, ANGLE Metal: Chrome's collector decides when the
// garbage goes, which moves the peak of a run by 200 MB and more. So it is asked to collect before every sample: the peaks
// are what the game holds on to at its fullest, and scatter by about 30 MB (--loose: leave the garbage to Chrome, and
// judge nothing). A phone's browser collects sooner too; the numbers here are for comparing one build with another.
import puppeteer from 'puppeteer-core';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import net from 'node:net';
import fs from 'node:fs';
import { ALONE } from './page-prelude.mjs';

const run = promisify(execFile);
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DIR = argv.includes('--dist') ? 'dist' : '.', RUNS = +opt('--runs', 3), PLAY = +opt('--play', 25), UPDATE = argv.includes('--update'), LOOSE = argv.includes('--loose');
const BUDGET = new URL('./memory-budget.json', import.meta.url).pathname;
// how far over budget a median may go (MB per MB): peaks scatter more (they fall wherever Chrome's collector runs)
const SLACK = { pagePeak: 0.07, jsPeak: 0.07, pageEnd: 0.05, jsEnd: 0.05, gpuEnd: 0.05 };
const KEYS = { pagePeak: 'page process, peak', pageEnd: 'page process, after play', jsPeak: 'JS heap, peak', jsEnd: 'JS heap, after play', gpuEnd: 'graphics process, after play' };
if (process.platform !== 'darwin') { console.error('memory check: macOS only (it reads process memory with footprint)'); process.exit(2); }

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const fp = async (pid) => { try { const { stdout } = await run('footprint', ['-p', String(pid), '-f', 'bytes']); const m = stdout.match(/Footprint:\s*([\d,]+)\s*B/i); return m ? Math.round(+m[1].replace(/,/g, '') / 1e6) : 0; } catch (e) { return 0; } };

async function measure(port) {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
    args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-precise-memory-info'], timeout: 180000, protocolTimeout: 900000 });
  // the page's processes: its renderer (the one with the most memory: the game) and the graphics process
  const kids = async () => {
    const root = b.process().pid, { stdout } = await run('ps', ['-ax', '-o', 'pid=,ppid=,args=']);
    const k = stdout.split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).filter(m => +m[2] === root);
    return { gpu: k.filter(m => /--type=gpu-process/.test(m[3])).map(m => +m[1]), renderers: k.filter(m => /--type=renderer/.test(m[3]) && !/--extension-process/.test(m[3])).map(m => +m[1]) };
  };
  const errors = [];
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    // tests never reach the real stats server or Cloudflare's analytics, nor the people on the public campus
    await p.evaluateOnNewDocument(ALONE);
    await p.setRequestInterception(true);
    p.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
    p.on('pageerror', e => errors.push(e.message));
    const cdp = await p.target().createCDPSession();
    const S = []; let live = true;
    const loop = (async () => {
      while (live) {
        try {
          if (!LOOSE) await cdp.send('HeapProfiler.collectGarbage');
          const P = await kids(); const [mbs, h] = await Promise.all([Promise.all(P.renderers.map(fp)), cdp.send('Runtime.getHeapUsage').catch(() => null)]);
          S.push({ page: Math.max(0, ...mbs), js: h ? Math.round((h.usedSize + (h.backingStorageSize || 0)) / 1e6) : 0 });
        } catch (e) { /* the page between states */ }
      }
    })();
    await p.goto(`http://localhost:${port}/?debug&wx=clear&q=low&t=15`, { waitUntil: 'load', timeout: 900000 });
    await p.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 900000, polling: 500 });
    const err = await p.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
    if (err) throw new Error('loading error: ' + err);
    await p.evaluate(() => game.hud.startPlay());
    await new Promise(r => setTimeout(r, PLAY * 1000));
    live = false; await loop;
    await cdp.send('HeapProfiler.enable'); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await new Promise(r => setTimeout(r, 700)); }
    const P = await kids(), gpu = Math.max(0, ...(await Promise.all(P.gpu.map(fp)))), h = await cdp.send('Runtime.getHeapUsage');
    const end = { page: Math.max(0, ...(await Promise.all(P.renderers.map(fp)))), js: Math.round((h.usedSize + (h.backingStorageSize || 0)) / 1e6) };
    if (errors.length) throw new Error('page errors: ' + [...new Set(errors)].slice(0, 3).join(' | '));
    return { pagePeak: Math.max(...S.map(s => s.page)), pageEnd: end.page, jsPeak: Math.max(...S.map(s => s.js)), jsEnd: end.js, gpuEnd: gpu };
  } finally { await b.close(); }
}

const port = await freePort();
const srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), DIR], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const runs = [];
try {
  for (let i = 0; i < RUNS; i++) {
    const r = await measure(port); runs.push(r);
    console.log(`run ${i + 1}/${RUNS}: ` + Object.keys(KEYS).map(k => `${k} ${r[k]}`).join(', ') + ' (MB)');
  }
} finally { srv.kill(); }
const median = {};
for (const k of Object.keys(KEYS)) { const v = runs.map(r => r[k]).sort((a, b) => a - b); median[k] = v[Math.floor(v.length / 2)]; }
if (LOOSE) { console.log('medians: ' + JSON.stringify(median)); process.exit(0); }
if (UPDATE) {
  fs.writeFileSync(BUDGET, JSON.stringify({ about: 'tools/memory-check.mjs: medians (MB) of a phone-sized page on Low, loading then ' + PLAY + ' s of play, when last updated', play: PLAY, ...median }, null, 1) + '\n');
  console.log('budget written: ' + JSON.stringify(median));
  process.exit(0);
}
const budget = fs.existsSync(BUDGET) ? JSON.parse(fs.readFileSync(BUDGET, 'utf8')) : null;
if (!budget) { console.log('no budget yet (--update writes one): ' + JSON.stringify(median)); process.exit(0); }
let over = 0;
for (const [k, label] of Object.entries(KEYS)) {
  const lim = Math.round(budget[k] * (1 + SLACK[k])), bad = median[k] > lim; over += bad;
  console.log(`${bad ? 'OVER ' : '     '}${label.padEnd(30)} ${String(median[k]).padStart(5)} MB  (budget ${budget[k]}, up to ${lim})`);
}
console.log(over ? 'MEMORY CHECK FAILED' : 'memory check passed');
process.exit(over ? 1 : 0);
