// Can people win the Illini Suit race? Robots with human hands (swing-robot.mjs) fly it with the game's own flight code over the
// dumped campus: one who never lets go, a beginner, a steady player and a good one, 24 runs each at 30, 60 and 120 frames a second.
//   FINDS_CAMPUS=<dump> node tools/games/swing-check.mjs           the numbers; exit 1 when a promise is broken
//   FINDS_CAMPUS=<dump> node tools/games/swing-check.mjs --fly     also writes the other racers' flights (src/fun/swing-flights.js)
import { suited } from '../finds/robot.mjs';
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { load } from '../finds/campus.mjs';
import { race, PLAYERS } from './swing-robot.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), src = fs.readFileSync(path.join(root, 'src/fun/races.js'), 'utf8').match(/^\/\/ <courses>\n([\s\S]*?)^\/\/ <\/courses>$/m)[1];
const { COURSES } = vm.runInNewContext(src.replace(/^export /gm, '') + '\n;({ COURSES });', {}), W = load(), bad = [];
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], say = (ok, t) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${t}`); if (!ok) bad.push(t); };
for (const c of COURSES.filter(c => c.hooks)) {
  // (the game stands you and the deck on the roof it measures, races.js; the others fly from the height written in the course: were the two apart, they would hover)
  { const { A } = suited(W), roof = A.sky.floor(c.from[0], c.from[2], 200, 0.7)[0]; say(Math.abs(roof - c.from[1]) < 0.05, `the start is on the roof (${c.from[1]} m, the roof ${roof.toFixed(2)} m)`); }
  const [g, s, b] = c.medals, M = {}; console.log(`${c.name}: gold ${g}, silver ${s}, bronze ${b}`);
  for (const who of Object.keys(PLAYERS)) {
    const T = []; for (let k = 1; k <= 24; k++) T.push(race(W, c, who, { seed: k, fps: [30, 60, 120][k % 3] }));
    const D = T.filter(r => r.done), t = D.map(r => r.t), mean = (k) => T.reduce((a, r) => a + r[k], 0) / T.length, share = (m) => D.filter(r => r.t <= m).length / T.length; M[who] = { done: D.length / T.length, med: med(t), gold: share(g), silver: share(s), bronze: share(b), missed: mean('missed') };
    console.log(`  ${who.padEnd(9)} home ${D.length}/24 · ${Math.min(...t).toFixed(1)} / ${med(t).toFixed(1)} / ${Math.max(...t).toFixed(1)} s · gold ${Math.round(share(g) * 100)}% silver ${Math.round(share(s) * 100)}% bronze ${Math.round(share(b) * 100)}% · missed ${mean('missed').toFixed(1)} · perfect ${mean('perfect').toFixed(1)} · on the street ${mean('falls').toFixed(1)} · walls ${mean('walls').toFixed(1)}`);
  }
  say(Object.values(M).every(m => m.done === 1), 'everybody gets home, always'); say(M.holder.bronze >= 0.9 && M.beginner.bronze >= 0.95, 'someone who only holds the button, and a beginner, finish with bronze');
  say(M.beginner.gold <= 0.1 && M.holder.gold <= 0.05, 'gold is not a gift'); say(M.good.gold >= 0.6, 'a good run is gold'); say(M.eager.gold >= 0.9 && M.hands.gold >= 0.9, 'letting go as the arrows turn gold always works, hands off the stick too'); say(M.steady.silver >= 0.6 && M.steady.gold <= 0.4, 'a steady run is silver'); say(M.steady.missed < 0.5 && M.good.missed < 0.3, 'who flies it properly misses nothing');
  if (process.argv.includes('--fly')) {
    const pick = (who, near) => { let best = null; for (let k = 1; k <= 60; k++) { const r = race(W, c, who, { seed: k + 300 }); const v = Math.abs(r.t - near) + r.missed * 9 + r.walls * 4 + r.falls * 4 + (r.done ? 0 : 99); if (!best || v < best.v) best = { v, r }; } return best.r; };
    const L = [pick('good', M.good.med), pick('steady', M.steady.med), pick('good', M.good.med + 1.5)].map(r => { const o = [], P = r.path; let j = 0; for (let t = 0; ; t += 0.1) { while (j < P.length - 1 && P[j + 1][0] <= t) j++; const q = P[Math.min(j, P.length - 1)]; o.push(...[q[1], q[2], q[3]].map(v => Math.round(v * 10)), q[5]); if (j >= P.length - 1) break; } console.log(`  a racer's flight: ${r.who} ${r.t} s, ${o.length / 4} samples, walls ${r.walls}, falls ${r.falls}`); return o; });
    fs.writeFileSync(path.join(root, 'src/fun/swing-flights.js'), `// Written by tools/games/swing-check.mjs --fly: how the other racers fly the suit race. Ten samples a second: x, y, z of the middle\n// of the body in decimeters, and the balloon they hang from (-1: none).\nexport default [\n${L.map(o => '  ' + JSON.stringify(o)).join(',\n')}\n];\n`);
  }
}
console.log(bad.length ? `${bad.length} promise(s) broken` : 'All good'); process.exit(bad.length ? 1 : 0);
