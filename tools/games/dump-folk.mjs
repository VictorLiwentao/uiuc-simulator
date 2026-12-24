// node tools/games/dump-folk.mjs [address of a running copy]: writes folk.json, what stands round each campus character and
// the things of their requests (leaf piles, balloons, the hat's perches) as the game has it, for tools/folk-check.mjs.
// Run it again when one of them moves.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { PILES, BALLOONS, PERCHES } from '../../src/folk/rules.js';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0')); await p.setRequestInterception(true); p.on('request', r => (/stats\.illinoissimulator\.com|cloudflareinsights\.com/.test(r.url()) ? r.abort() : r.continue()));
  await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug&wx=clear', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.game && window.sim && game.state === "title"', { timeout: 90000 }); await p.evaluate(() => game.hud.startPlay());
  const at = await p.evaluate(() => Object.values(game.fun.quests.npcs).filter(n => (game.fun.quests.defs.find(d => d.giver === n.id) || {}).folk).map(n => ['who ' + n.id, n.x, n.z, n.def.r || 0.32]));
  PILES.forEach((q, i) => at.push(['pile ' + (i + 1), q[0], q[1], 0])); BALLOONS.forEach((q, i) => at.push(['balloon ' + (i + 1), q[0], q[2], 0])); PERCHES.forEach((q, i) => at.push(['hat ' + (i + 1), q.x, q.z, 0]));
  const out = [];
  for (const [id, x, z, r] of at) {
    await p.evaluate((x, z) => sim.tp(x + 3, z + 3, 3.14), x, z); await new Promise(q => setTimeout(q, id.startsWith('who') || id.startsWith('hat') ? 4500 : 700));
    out.push(await p.evaluate(({ id, x, z, r }) => {
      const C = game.collision, own = new Set(), o = { id, x, z }, R = 6; let tree = 99, wall = 99, road = 99, pad = 99, who = 99, lamp = 99; for (const l of (game.lamps && game.lamps.lamps) || []) lamp = Math.min(lamp, Math.hypot(l.x - x, l.z - z)); C.near(x, z, q => { if (r && Math.abs((q.minx + q.maxx) / 2 - x) < 0.05 && Math.abs((q.minz + q.maxz) / 2 - z) < 0.05) own.add(q); });
      game.trees.forEachNear(x, z, 12, (a, c) => { tree = Math.min(tree, Math.hypot(a - x, c - z)); });
      C.near(x, z, q => { if (own.has(q) || q.water) return; const L = q.outer; let d = 99; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const ax = L[j][0], az = L[j][1], dx = L[i][0] - ax, dz = L[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } wall = Math.min(wall, C.constructor.pip(x, z, L) ? 0 : d); });
      for (let i = -R; i <= R; i += 0.5) for (let j = -R; j <= R; j += 0.5) { const d = Math.hypot(i, j); if (d < road && /road|street|asphalt/.test(String(game.surface.kind(x + i, z + j)))) road = d; }
      for (const c of game.fun.races.courses) for (const q of [c.pad, ...c.rings.filter(k => k[1] < 5).map(k => [k[0], k[2]])]) pad = Math.min(pad, Math.hypot(q[0] - x, q[1] - z)); for (const n of Object.values(game.fun.quests.npcs)) if (Math.hypot(n.x - x, n.z - z) > 0.01) who = Math.min(who, Math.hypot(n.x - x, n.z - z));
      const f = (v) => +Math.min(99, v).toFixed(2); return { ...o, tree: f(tree), wall: f(wall), road: f(road), pad: f(pad), who: f(who), lamp: f(lamp), kind: String(game.surface.kind(x, z)), top: +C.floorAt(x, z, 200)[0].toFixed(2) };
    }, { id, x, z, r })); console.log(JSON.stringify(out.at(-1)));
  }
  fs.writeFileSync(new URL('./folk.json', import.meta.url), JSON.stringify({ note: 'How far it is (m) from each campus character, leaf pile, balloon and perch to the nearest tree, solid thing, road, race pad or low ring, and other person; kind: what they stand on; top: the highest thing there. Written by tools/games/dump-folk.mjs; read by tools/folk-check.mjs', at: out }) + '\n');
} finally { await b.close(); }
