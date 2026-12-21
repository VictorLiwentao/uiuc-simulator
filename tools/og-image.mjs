// The link-preview picture, og-image.jpg (index.html's og:image: what a link pasted into Discord, GroupMe, Slack or
// iMessage shows): the Main Quad at golden hour from the game, every landmark built, the title over it in the game's own
// type. Drawn at twice the size and scaled down, 1200x630, JPEG. Run it again when the Quad changes.
// Usage: node tools/og-image.mjs [dir=dist] [out=og-image.jpg]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
const [dir = 'dist', out = 'og-image.jpg'] = process.argv.slice(2);
const W = 1200, H = 630, Q = 0.88;
// from above the Main Quad's east side, looking south-west into the low sun: Foellinger's dome on the left, the lawns'
// long shadows on the right (the clock held at golden hour, a little later than the game's own: a lower, warmer sun)
const VIEW = { pos: [60, 38, -100], look: [-160, 4, 70], fov: 50, hour: 17.8 };
const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const srv = spawn(process.execPath, ['tools/serve.mjs', String(port), dir], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  await page.setRequestInterception(true);   // (never the stats server or Cloudflare's analytics from a tool)
  page.on('request', r => (/^https:\/\/(stats\.illinoissimulator\.com|[a-z.]*cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
  await page.goto(`http://localhost:${port}/?snap&debug&q=high&wx=clear`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 300000, polling: 500 });
  await page.evaluate((V) => {
    sim.clock('golden'); sim.time(V.hour);
    for (const e of document.querySelectorAll('body > *')) if (e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT') e.style.display = 'none';
    const o = document.createElement('div'); o.id = 'ogt';
    o.innerHTML = '<div class="c">Urbana &nbsp;·&nbsp; Champaign</div><h1>UIUC <em>Simulator</em></h1><div class="t">Walk the whole campus in your browser</div>';
    const st = document.createElement('style');
    st.textContent = `#ogt { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 0 54px 64px; pointer-events: none;
        color: #f4ead8; font-family: var(--font); background: radial-gradient(ellipse 70% 62% at 12% 100%, rgba(8,14,28,0.72) 0%, rgba(8,14,28,0.42) 48%, rgba(8,14,28,0) 100%); }
      #ogt .c { font-size: 15px; letter-spacing: 0.42em; text-transform: uppercase; opacity: 0.82; margin-bottom: 12px; }
      #ogt h1 { margin: 0; font-weight: 400; font-size: 96px; line-height: 0.95; letter-spacing: 0.02em; }
      #ogt h1 em { font-style: italic; opacity: 0.92; }
      #ogt .t { margin-top: 14px; font-family: var(--ui); font-size: 22px; font-weight: 600; letter-spacing: 0.02em; color: #ffcf9e; }
      #ogt .c, #ogt h1, #ogt .t { text-shadow: 0 2px 18px rgba(8,14,28,0.85), 0 0 3px rgba(8,14,28,0.55); }`;
    document.head.appendChild(st); document.body.appendChild(o);
    // the title's own view of the world (no quest markers or race beams: those show only in play), held where we put it
    const c = game.camera, at = () => { c.position.set(...V.pos); c.lookAt(...V.look); };
    game.title.camera = () => true; game.state = 'title';
    at(); c.fov = V.fov; c.updateProjectionMatrix(); game.trees.update(c.position, true);
    sim.step(60, 1 / 30); at(); sim.step(2, 1 / 30);
  }, VIEW);
  await new Promise(r => setTimeout(r, 400));
  const big = await page.screenshot({ type: 'png' });
  // scaled down in a blank page (smooth, high quality), out as JPEG
  const small = await browser.newPage();
  const jpeg = await small.evaluate(async (src, W, H, Q) => {
    const im = new Image(); im.src = src; await im.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);
    return cv.toDataURL('image/jpeg', Q);
  }, 'data:image/png;base64,' + Buffer.from(big).toString('base64'), W, H, Q);
  fs.writeFileSync(out, Buffer.from(jpeg.split(',')[1], 'base64'));
  console.log(`${out}: ${W}x${H}, ${Math.round(fs.statSync(out).size / 1024)} KB`);
} finally { await browser.close(); srv.kill(); }
