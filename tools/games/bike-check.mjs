// Is the bike race a race? Robots with human hands (bike-robot.mjs) ride it by the bike's own rules (src/bike-moves.js) over the
// dumped campus, 24 runs each at 30, 60 and 120 frames a second: one who only pedals and sprints, a beginner, a steady rider and a good one.
//   FINDS_CAMPUS=<dump> node tools/games/bike-check.mjs     the numbers; exit 1 when a promise is broken
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { load } from '../finds/campus.mjs';
import { ride, RIDERS } from './bike-robot.mjs';
import { ringNormals } from '../../src/fun/race-rules.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), src = fs.readFileSync(path.join(root, 'src/fun/races.js'), 'utf8').match(/^\/\/ <courses>\n([\s\S]*?)^\/\/ <\/courses>/m)[1];
const { COURSES } = vm.runInNewContext(src.replace(/^export /gm, '') + '\n;({ COURSES });', {}), W = load(), bad = [];
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], say = (ok, t) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${t}`); if (!ok) bad.push(t); };
for (const c of COURSES.filter(c => c.mode === 'bike')) {
  const from = [c.pad[0], 1, c.pad[1]], nn = ringNormals(from, c.rings), [g, s, b] = c.medals, M = {}; if (c.alt) { const N = ringNormals(from, c.rings.map((q, i) => c.alt[i] || q)); c.ann = Object.fromEntries(Object.keys(c.alt).map(i => [i, N[i]])); }
  console.log(`${c.name}: gold ${g}, silver ${s}, bronze ${b}`);
  for (const who of Object.keys(RIDERS)) {
    const T = []; for (let k = 1; k <= 24; k++) T.push(ride(W, c, nn, who, { seed: k, fps: [30, 60, 120][k % 3] })); const D = T.filter(r => r.done), t = D.map(r => r.t), mean = (f) => (T.reduce((a, r) => a + f(r), 0) / T.length).toFixed(1), share = (m) => D.filter(r => r.t <= m).length / T.length;
    M[who] = { done: D.length / T.length, med: med(t), gold: share(g), silver: share(s), bronze: share(b) }; const cut = D.filter(r => r.cut).map(r => r.t), way = D.filter(r => !r.cut).map(r => r.t);
    console.log(`  ${who.padEnd(9)} home ${D.length}/24 · ${Math.min(...t).toFixed(1)} / ${med(t).toFixed(1)} / ${Math.max(...t).toFixed(1)} s · gold ${Math.round(share(g) * 100)}% silver ${Math.round(share(s) * 100)}% bronze ${Math.round(share(b) * 100)}% · missed ${mean(r => r.missed)} · skids ${mean(r => r.skid[0] + r.skid[1])}, golden ${mean(r => r.skid[1])} · planks over ${mean(r => r.over)}, hit ${mean(r => r.bonk)} · walls ${mean(r => r.crash)}${cut.length && way.length ? ` · by the short cut ${med(cut).toFixed(1)}, without ${med(way).toFixed(1)}` : ''}`);
  }
  say(Object.values(M).every(m => m.done === 1), 'everybody gets home'); say(M.holder.silver <= 0.05 && M.holder.bronze >= 0.9, 'holding two keys is bronze, never silver'); say(M.ace.gold === 0, 'not gold either when steered without a fault'); say(M.beginner.bronze >= 0.95 && M.beginner.gold <= 0.05, 'a beginner gets bronze or silver');
  say(M.thumb.silver >= 0.4, 'who never lets up on a phone, but skids and hops, can win silver');
  say(M.steady.silver >= 0.5 && M.steady.gold <= 0.35, 'a steady rider gets silver'); say(M.good.gold >= 0.6, 'a good rider gets gold');
}
console.log(bad.length ? `${bad.length} promise(s) broken` : 'All good'); process.exit(bad.length ? 1 : 0);
