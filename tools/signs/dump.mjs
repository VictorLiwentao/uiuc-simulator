// node tools/signs/dump.mjs [address of a running copy]: writes places.json, what the signs over the games have under them and
// between them and the places people stand, as the game has it with every landmark built, for tools/signs-check.mjs. Run it
// again when a game moves or a building near one changes (the check says when it no longer knows a place).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
// where people stand and look round: the middle of the Main Quad, the Alma Mater, Green and Wright, the South Quad, the Engineering Quad
const VIEWS = { 'Main Quad': [0, -20], 'Alma Mater': [-128, -292], 'Green and Wright': [-140, -325], 'South Quad': [0, 440], 'Engineering Quad': [18, -516] };
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 300000 });
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0')); await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug&allnow&wx=clear', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.game && window.sim && window.__ready && game.state === "title"', { timeout: 180000 }); await p.evaluate(() => game.hud.startPlay());
  const { SIGNS } = await import('../../src/signs/rules.js');
  const d = await p.evaluate((VIEWS, SIGNS) => {
    const g = game, C = g.collision, T = g.terrain, G = g.fun.games, r1 = (v) => Math.round(v * 10) / 10, trees = []; g.trees.forEachNear(0, 0, 3000, (x, z, h) => trees.push([x, z, h]));
    const games = G.list.map(e => ({ id: e.id, places: G.spots(e).map(s => { const o = (SIGNS[e.id] || { over: [0, 0] }).over, x = s[0] + o[0], z = s[1] + o[1]; return { spot: s.map(r1), sign: [r1(x), r1(z)], roof: r1(g.signs.topUnder(x, z)), land: r1(T.height(x, z)), from: {} }; }) }));
    // from each view, five steps about it: [how far, how high over its own land a thing there has to be to show over the roofs, over the trees]
    for (const [name, v] of Object.entries(VIEWS)) for (const m of games) for (const a of m.places) a.from[name] = [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].map(([ox, oz]) => {
      const x0 = v[0] + ox, z0 = v[1] + oz, D = Math.hypot(a.sign[0] - x0, a.sign[1] - z0), dx = (a.sign[0] - x0) / D, dz = (a.sign[1] - z0) / D, e = T.height(x0, z0) + 2; let roofs = -1, crowns = -1;
      for (let t = 3; t < D - 14; t += 1.5) { const x = x0 + dx * t, z = z0 + dz * t, h = C.floorAt(x, z, 1e4)[0]; if (h > 3) roofs = Math.max(roofs, (h + T.height(x, z) - e) / t); }
      for (const [x, z, h] of trees) { const t = (x - x0) * dx + (z - z0) * dz; if (t > 3 && t < D - 6 && Math.abs((x - x0) * dz - (z - z0) * dx) < h * 0.26) crowns = Math.max(crowns, (h * 0.93 + T.height(x, z) - e) / t); }
      return [Math.round(D), Math.max(0, Math.round(e + roofs * D - a.land)), Math.max(0, Math.round(e + crowns * D - a.land))]; });
    return games;
  }, VIEWS, SIGNS);
  fs.writeFileSync(new URL('./places.json', import.meta.url), `{"note":"Under and in front of the signs over the games, as the game has it. from: for five steps about each view [how far (m), how high (m over the land there) the sign must hang to show over the roofs, over the trees]. Written by tools/signs/dump.mjs; read by tools/signs-check.mjs","games":[\n${d.map(m => JSON.stringify(m)).join(',\n')}\n]}\n`);
  for (const m of d) console.log(m.id, m.places.map(a => `${a.sign} roof ${a.roof}`).join(' | '));
} finally { await b.close(); }
