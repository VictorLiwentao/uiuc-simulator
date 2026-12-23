// node tools/games/dump-quad.mjs [address of a running copy]: writes quad.json, the Main Quad's trees and walls as the game has
// them, for tools/games-check.mjs. Run it again when the Quad's trees or walls change.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.game && window.sim && game.state === "title"', { timeout: 90000 }); await p.evaluate(() => { game.hud.startPlay(); return sim.tp(0, -40, 3.14); }); await new Promise(r => setTimeout(r, 4000));
  const d = await p.evaluate(() => {
    const T = [], R = [], BK = game.fun.golf.L.HOLES.map(h => h.bk); game.trees.forEachNear(0, -30, 220, (x, z, h) => T.push([+x.toFixed(2), +z.toFixed(2), +h.toFixed(1)]));
    for (let z = -180; z <= 170; z++) { let a = null; for (let x = -110; x <= 111; x++) { const s = x <= 110 && !!game.collision.inside(x, z, 0.8) && !BK.some(b => Math.hypot(b[0] - x, b[1] - z) < 1); if (s && a === null) a = x; else if (!s && a !== null) { R.push([z, a, x - 1]); a = null; } } }
    return { T, R };
  });
  fs.writeFileSync(new URL('./quad.json', import.meta.url), JSON.stringify({ note: 'The Main Quad as the game has it: trees [x, z, height] and every metre a wall stands on, as runs [z, x from, x to]. Written by tools/games/dump-quad.mjs; read by tools/games-check.mjs', trees: d.T, solid: d.R }));
  console.log(d.T.length, 'trees,', d.R.length, 'runs of wall');
} finally { await b.close(); }
