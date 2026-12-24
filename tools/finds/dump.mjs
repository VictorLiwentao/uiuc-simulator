// node tools/finds/dump.mjs [address of a running copy] [file]: the whole campus as the game has it once everything is
// built (footprints with their drawn roofs, blockers, trees, streets, doors, people and games), for placing the squirrel
// stashes (place.mjs) and tuning the acorn lines (fly.mjs) without a browser. Some 4 MB: it stays out of the repository
// (default: finds-campus.json.gz in the system's temporary folder, or FINDS_CAMPUS). Run it again when buildings change.
import puppeteer from 'puppeteer-core';
import { SETTLED } from '../page-prelude.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { CAMPUS } from './campus.mjs';

const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 300000 });
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(SETTLED); await p.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0'));
  await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug&wx=clear', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  const s = await p.evaluate(async () => {
    const g = game, r2 = (v) => Math.round(v * 100) / 100, ring = (o) => o.map(q => [r2(q[0]), r2(q[1])]);
    g.hud.startPlay(); await g.landmarks.buildAll();
    const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
    const R = g.buildings.records, at = new Map(R.map((r, i) => [r, i])), C = g.collision, T = g.trees, I = g.interiors;
    return JSON.stringify({
      records: R.map(r => ({ id: r.id, name: r.name || '', outer: ring(r.outer), holes: (r.holes || []).map(ring), h: r.h, mh: r.mh, top: r.top, hf: r.hf && { ...r.hf, a: b64(r.hf.a) } })),
      polys: C.polys.map(q => ({ r: q.rec ? at.get(q.rec) : -1, gone: q.removed ? 1 : 0, ...(q.rec ? {} : { outer: ring(q.outer), holes: q.holes.map(ring), h: r2(q.h) }), src: q.src, water: q.water ? 1 : 0, bare: q.bare ? 1 : 0 })),
      trees: { cell: T.cell, x: [...T.x].map(r2), z: [...T.z].map(r2), h: [...T.h].map(r2) }, extra: T.extra.map(e => [r2(e.x), r2(e.z), r2(e.h)]),
      roads: g.world.roads.map(q => [q[0], q[1], q[2]]), water: g.world.water, creek: g.world._creek && { outline: g.world._creek.outline, bridges: g.world._creek.bridges },
      places: g.hud.places.map(q => ({ name: q.name, rank: q.rank, x: q.x, z: q.z })),
      doors: I.doors.map(d => [d.kind, r2(d.x), r2(d.z), d.key]),
      people: Object.values(g.fun.quests.npcs).map(n => [r2(n.x), r2(n.z)]),
      games: g.fun.games.list.flatMap(e => g.fun.games.spots(e).map(q => [e.id, r2(q[0]), r2(q[1])])),
      blocki: g.collect.items.map(q => [r2(q.x), r2(q.z)]),
    });
  });
  const out = process.argv[3] || CAMPUS; fs.writeFileSync(out, zlib.gzipSync(s)); console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
} finally { await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); }
process.exit(0);   // (Chrome's close now and then never answers)
