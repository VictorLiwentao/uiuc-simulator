// Are the four hoverboard races kind to a beginner and a race for a good flyer? Robots with human hands (board-robot.mjs), 24 runs
// each at 30, 60 and 120 frames a second.   FINDS_CAMPUS=<dump> node tools/games/board-check.mjs [--old: a missed ring sends you back]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { load } from '../finds/campus.mjs';
import { fly, FLYERS } from './board-robot.mjs';
import { ringNormals, missCosts } from '../../src/fun/race-rules.js';
const old = process.argv.includes('--old'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), src = fs.readFileSync(path.join(root, 'src/fun/races.js'), 'utf8').match(/^\/\/ <courses>\n([\s\S]*?)^\/\/ <\/courses>/m)[1];
const { COURSES } = vm.runInNewContext(src.replace(/^export /gm, '') + '\n;({ COURSES });', {}), W = load(), bad = []; const say = (ok, t) => { if (!ok) { bad.push(t); console.log('  FAIL ' + t); } };
for (const c of COURSES.filter(c => !c.mode || c.mode === 'board')) {
  if (old && c.id === 'eng') c.rings[c.rings.length - 1][3] = 5;
  const from = [c.pad[0], 1, c.pad[1]], nn = ringNormals(from, c.rings), costs = missCosts(from, c.rings, 24), [g, s, b] = c.medals, M = {}; console.log(`${c.name}: gold ${g}, silver ${s}, bronze ${b}`);
  for (const who of Object.keys(FLYERS)) {
    const T = []; for (let k = 1; k <= 24; k++) T.push(fly(W, c, nn, who, { seed: k, fps: [30, 60, 120][k % 3], old, costs })); const t = T.filter(r => r.done).map(r => r.t).sort((x, y) => x - y), share = (m) => t.filter(x => x <= m).length / T.length, mean = (f) => (T.reduce((a, r) => a + f(r), 0) / T.length).toFixed(1), H = {}; T.forEach(r => r.which.forEach(i => { H[i + 1] = (H[i + 1] || 0) + 1; }));
    M[who] = { done: t.length / 24, gold: share(g), silver: share(s), bronze: share(b) };
    console.log(`  ${who.padEnd(9)} home ${t.length}/24 · ${t.length ? `${t[0].toFixed(1)} / ${t[t.length >> 1].toFixed(1)} / ${t[t.length - 1].toFixed(1)} s` : '-'} · gold ${Math.round(share(g) * 100)}% silver ${Math.round(share(s) * 100)}% bronze ${Math.round(share(b) * 100)}% · ${old ? 'turned back' : 'missed'} ${mean(r => r.missed)} · walls ${mean(r => r.walls)} · stars ${mean(r => r.stars)}/${c.starry.length}${old ? '' : '   ' + Object.entries(H).filter(([, n]) => n > 5).map(([i, n]) => `ring ${i}: ${n}`).join(', ')}`);
  }
  if (!old) { say(Object.values(M).every(m => m.done === 1), 'everybody gets home'); say(M.beginner.bronze >= 0.8, 'a beginner gets a medal'); if (c.diff > 1) { say(M.beginner.gold <= 0.1, 'but not gold'); say(M.holder.gold <= 0.1, 'holding boost all the way is not gold'); } say(M.steady.silver >= 0.5, 'a steady flyer gets silver'); say(M.good.gold >= 0.6, 'a good flyer gets gold'); }
}
console.log(bad.length ? `${bad.length} promise(s) broken` : 'All good'); process.exit(bad.length ? 1 : 0);
