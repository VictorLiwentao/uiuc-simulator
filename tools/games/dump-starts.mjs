// node tools/games/dump-starts.mjs [address of a running copy]: writes starts.json, what stands round every place a game starts from
// (race pads, disc golf tees, the Quad Tag ring) as the game has it, for tools/games-check.mjs. Run it again when one moves.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const R = +process.env.R || 11, ONLY = process.env.ONLY, OUT = process.env.OUT || new URL('./starts.json', import.meta.url);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug&wx=clear', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.game && window.sim && game.state === "title"', { timeout: 90000 }); await p.evaluate(() => game.hud.startPlay());
  const S = await p.evaluate(() => { const F = game.fun; return [...F.races.courses.map(c => ['race ' + c.id, c.pad[0], c.pad[1], c.rings[0][0], c.rings[0][2], c.mode === 'bike']), ...F.golf.L.HOLES.map((h, i) => ['tee ' + (i + 1), h.tee[0], h.tee[1], h.bk[0], h.bk[1]]), ['tag', 1, -70, 1, -28]]; });
  const LAST = await p.evaluate(() => Object.fromEntries(game.fun.races.courses.filter(c => c.mode === 'bike').map(c => ['race ' + c.id, c.rings.slice(-2).map(r => [r[0], r[2]])])));
  const out = []; for (const s of S) {
    if (ONLY && s[0] !== ONLY) continue; await p.evaluate((s) => sim.tp(s[1], s[2], 3.14), s); await new Promise(r => setTimeout(r, 4500));
    out.push(await p.evaluate((s, R) => { const [id, x, z, tx, tz, bike] = s, way = [], l = Math.hypot(tx - x, tz - z), T = [], W = [], C = game.collision; game.trees.forEachNear(x, z, R + 3, (a, c, h) => { if (Math.hypot(a - x, c - z) < R + 3) T.push([+(a - x).toFixed(2), +(c - z).toFixed(2), +h.toFixed(1)]); });
      for (let i = -R; i <= R; i += 0.5) for (let j = -R; j <= R; j += 0.5) if (Math.hypot(i, j) <= R && C.resolve(x + i, z + j, 0.25, 0)[2]) W.push([i, j]); if (bike) for (let k = 0; k < Math.min(30, l); k += 0.5) if (C.resolve(x + (tx - x) * k / l, z + (tz - z) * k / l, 0.8, 0)[2]) way.push(k); return { id, x, z, to: [tx, tz], trees: T, walls: W, ...(bike ? { way } : {}) }; }, s, R));
    const e = LAST[s[0]]; if (e) { await p.evaluate((e) => sim.tp((e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2, 0), e); await new Promise(r => setTimeout(r, 4500));
      out[out.length - 1].last = await p.evaluate(([[x, z], [tx, tz]]) => { const L = [], l = Math.hypot(tx - x, tz - z); for (let k = 0; k <= l; k += 0.5) if (game.collision.resolve(x + (tx - x) * k / l, z + (tz - z) * k / l, 0.8, 0)[2]) L.push(k); return L; }, e); }
  }
  fs.writeFileSync(OUT, JSON.stringify({ note: 'What stands within 11 m of every place a game starts from: trees [dx, dz, height], points in or within 25 cm of something solid [dx, dz], for a bike also how far along the straight way to the first ring it meets something (first 30 m) and, in last, the same for its last leg to the finish. Written by tools/games/dump-starts.mjs; read by tools/games-check.mjs', starts: out }));
  for (const s of out) { const near = (L) => L.reduce((m, q) => Math.min(m, Math.hypot(q[0], q[1])), 99).toFixed(1); console.log(s.id, 'nearest tree', near(s.trees), 'solid', near(s.walls)); }
} finally { await b.close(); }
