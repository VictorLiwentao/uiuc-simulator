// node tools/games/dump-quad.mjs [address of a running copy]: writes quad.json, the Main Quad's trees and walls (not people and stands: a disc flies over those) as the game has
// them, for tools/games-check.mjs. Run it again when the Quad's trees or walls change.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { ALONE } from '../page-prelude.mjs';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(ALONE); await p.setRequestInterception(true); p.on('request', r => (/^(http:\/\/localhost[:\/]|data:|blob:)/.test(r.url()) ? r.continue() : r.abort('blockedbyclient')));   // (a tool never joins the public campus)
  await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.game && window.sim && game.state === "title"', { timeout: 90000 }); await p.evaluate(() => { game.hud.startPlay(); return sim.tp(0, -40, 3.14); }); await new Promise(r => setTimeout(r, 4000));
  const d = await p.evaluate(() => {
    const T = [], R = [], BK = game.fun.golf.L.HOLES.map(h => h.bk); game.trees.forEachNear(0, -30, 220, (x, z, h) => T.push([+x.toFixed(2), +z.toFixed(2), +h.toFixed(1)]));
    for (let z = -180; z <= 170; z++) { let a = null; for (let x = -110; x <= 111; x++) { const s = x <= 110 && !!game.collision.inside(x, z, 0.8) && !!game.collision.inside(x, z, 2.6) && !BK.some(b => Math.hypot(b[0] - x, b[1] - z) < 1); if (s && a === null) a = x; else if (!s && a !== null) { R.push([z, a, x - 1]); a = null; } } }
    const L = game.lamps.lamps.filter(l => Math.abs(l.x) < 40 && l.z > -200 && l.z < 490).map(l => [l.x, l.z, game.lamps.constructor.TALL[l.type], l.lx, l.lz].map(v => +v.toFixed(2)));   // (all along the Long Lane)
    return { T, R, L };
  });
  fs.writeFileSync(new URL('./quad.json', import.meta.url), JSON.stringify({ note: 'The Main Quad as the game has it: trees [x, z, height], every metre a wall stands on, as runs [z, x from, x to], and the campus lamps under the Long Lane [x, z, height, and x, z of the light]. Written by tools/games/dump-quad.mjs; read by tools/games-check.mjs', trees: d.T, solid: d.R, lamps: d.L }));
  console.log(d.T.length, 'trees,', d.R.length, 'runs of wall,', d.L.length, 'lamps');
} finally { await b.close(); }
