// Renders the Home Screen icons (pwa/*.png) from the art in pwa/icon.svg with headless Chrome. Run it after changing
// the art and commit the PNGs (the build only copies them). Usage: node tools/icons.mjs [--preview out.png]
//   icon-180.png            apple-touch-icon: full bleed and opaque (iOS rounds the corners itself)
//   icon-192 / 512.png      purpose "any": a rounded square on a transparent page (desktop installs, Android splash)
//   icon-maskable-192 / 512 purpose "maskable": full bleed, the seal inside the 80% safe circle (Android shapes it)
// --preview also writes a sheet of the icon at real Home Screen sizes, to check it still reads at 60 px.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const svg = fs.readFileSync('pwa/icon.svg', 'utf8');
const OUT = [
  ['icon-180.png', 180, 'full'], ['icon-192.png', 192, 'any'], ['icon-512.png', 512, 'any'],
  ['icon-maskable-192.png', 192, 'mask'], ['icon-maskable-512.png', 512, 'mask'],
];
const MASK_SCALE = 0.82;   // the seal's outer ring (r 214 of 256) and the leaf tip (r 243) inside the safe circle (r 204.8)
const ROUND = 0.225;       // corner radius of the "any" icons, as a fraction of the size

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
try {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent"><div id="box">${svg}</div></body></html>`);
  for (const [name, size, kind] of OUT) {
    await page.evaluate((size, kind, MASK_SCALE, ROUND) => {
      const s = document.querySelector('#box svg'), em = s.querySelector('#emblem');
      s.setAttribute('width', size); s.setAttribute('height', size);
      em.setAttribute('transform', kind === 'mask' ? `translate(256 256) scale(${MASK_SCALE}) translate(-256 -256)` : '');
      const box = document.getElementById('box');
      box.style.cssText = `width:${size}px;height:${size}px;overflow:hidden;line-height:0;border-radius:${kind === 'any' ? size * ROUND : 0}px`;
    }, size, kind, MASK_SCALE, ROUND);
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    await (await page.$('#box')).screenshot({ path: `pwa/${name}`, omitBackground: kind === 'any' });
    console.log('wrote pwa/' + name);
  }
  const i = process.argv.indexOf('--preview');
  if (i > 0 && process.argv[i + 1]) {
    // real sizes on a light and a dark Home Screen, iOS-style rounding; the maskable one in Android's circle and squircle
    const src = (f) => 'data:image/png;base64,' + fs.readFileSync('pwa/' + f).toString('base64');
    const tile = (f, px, r) => `<div style="display:inline-flex;flex-direction:column;align-items:center;margin:0 14px;font:500 ${Math.max(10, px / 5.5)}px -apple-system,sans-serif"><img src="${src(f)}" style="width:${px}px;height:${px}px;border-radius:${r}"><span style="margin-top:6px">UIUC Sim</span></div>`;
    const row = (bg, fg) => `<div style="background:${bg};color:${fg};padding:22px 18px;display:flex;align-items:flex-end">${[120, 76, 60, 48, 40].map(px => tile('icon-180.png', px, '22.5%')).join('')}${tile('icon-maskable-512.png', 60, '50%')}${tile('icon-maskable-512.png', 60, '30%')}${tile('icon-512.png', 60, '0')}</div>`;
    await page.setViewport({ width: 900, height: 420, deviceScaleFactor: 2 });
    await page.setContent(`<!doctype html><body style="margin:0">${row('linear-gradient(135deg,#9fc5e8,#e7d3f0)', '#fff')}${row('linear-gradient(135deg,#1b1b22,#33303f)', '#eee')}<div style="padding:10px;background:#fff"><img src="${src('icon-512.png')}" style="width:256px"><img src="${src('icon-maskable-512.png')}" style="width:256px;margin-left:12px"></div></body>`);
    await page.screenshot({ path: process.argv[i + 1], fullPage: true });
    console.log('preview', process.argv[i + 1]);
  }
} finally { await browser.close(); }
