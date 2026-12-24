// The link-preview picture from a filmed picture: node tools/clip/card.mjs <picture 1920x1080> [out=og-image.jpg] [y 0..1: which part is kept]
// (tools/og-image.mjs makes the calm one: the Main Quad from above.) 1200x630, the title in the game's own type.
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const [src, out = 'og-image.jpg', y = '0.3'] = process.argv.slice(2), W = 1200, H = 630, b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' }), p = await b.newPage(); await p.setViewport({ width: W, height: H });
await p.setContent(`<style>* { margin: 0; } body { width: ${W}px; height: ${H}px; background: url(data:image/png;base64,${fs.readFileSync(src).toString('base64')}) 50% ${+y * 100}% / cover; color: #f7efe0; }
  .o { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 0 40px 48px; background: radial-gradient(ellipse 66% 74% at 8% 100%, rgba(8,14,28,.86) 0%, rgba(8,14,28,.5) 50%, rgba(8,14,28,0) 100%); }
  h1 { font: 400 98px/.95 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif; letter-spacing: .01em; } h1 em { opacity: .94; } p { margin-top: 14px; font: 700 27px -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #ffd3a4; } h1, p { text-shadow: 0 2px 16px rgba(8,14,28,.8); }</style>
  <div class="o"><h1>UIUC <em>Simulator</em></h1><p>The whole campus is your playground. Free, in your browser.</p></div>`);
await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB'); await Promise.race([b.close(), new Promise(r => setTimeout(r, 2000))]); process.exit(0);
