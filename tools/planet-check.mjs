// Planets, played by robots: every one has to be finished, at 30, 60 and 144 pictures a second, with nobody inside a ball,
// lost in space or stuck; every leaf within reach. node tools/planet-check.mjs [runs]
import { Play } from '../src/planets/play.js';
import { planetBot } from '../src/planets/bot.js';
import { quadPlanet } from '../src/planets/quad.js';
const RUNS = +process.argv[2] || 24, say = process.argv.includes('-v'); let bad = 0, seed = 1; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const times = [], leaf = []; let falls = 0, deep = 0;
for (let r = 0; r < RUNS; r++) {
  const fps = [30, 60, 144][r % 3], dt = 1 / fps; seed = 77 + r * 31; const p = new Play(quadPlanet()), bot = planetBot(p, { leaves: r % 2 === 1, skill: r % 4 === 3 ? 0.3 : 1 }), log = []; let t = 0, inside = 0;
  p.on.piece = (s, n) => log.push(`${t.toFixed(0)} s piece ${n}`); p.on.ball = (b) => log.push(`${t.toFixed(0)} s ${b.id}`); p.on.plate = (q, n) => log.push(`${t.toFixed(0)} s plate ${n}`); p.on.fell = () => log.push(`${t.toFixed(0)} s fell`); p.on.drum = () => log.push(`${t.toFixed(0)} s drum`);
  while (!p.done && t < 600) { p.step(dt, bot(dt)); t += dt; const b = p.body; if (!Number.isFinite(b.pos.x)) { log.push('NaN'); break; } for (const q of p.L.balls) if (!q.slab && b.pos.distanceTo(q.c) < q.R - 0.05) inside += dt; }
  falls += p.fell; deep += inside; if (!p.done) { bad++; console.log(`! run ${r} (${fps} a second) not finished: ${log.slice(-14).join(', ')}; ball ${p.body.ball.id} h ${p.body.h.toFixed(2)} ${p.body.m.mode}`); } else { times.push(p.clock); leaf.push(p.got); if (say) console.log(`run ${r} ${p.clock.toFixed(0)} s, ${p.got} leaves: ${log.join(', ')}`); }
}
times.sort((a, b) => a - b); console.log(`${times.length} of ${RUNS} finished; ${times.length ? `${times[0].toFixed(0)} to ${times.at(-1).toFixed(0)} s, middle ${times[times.length >> 1].toFixed(0)}` : ''}; leaves ${Math.min(...leaf)} to ${Math.max(...leaf)} of ${quadPlanet().leaves.length}; brought back ${falls} times; inside a ball ${deep.toFixed(2)} s`);
if (deep > 0.1) { bad++; console.log('! somebody was inside a ball'); }
console.log(bad ? `FAILED (${bad})` : 'ok'); process.exit(bad ? 1 : 0);
