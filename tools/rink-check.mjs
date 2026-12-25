// npm run rink: Break the Ice without a browser. Made-up players (they see late, their pointer takes time to get there and wobbles)
// play whole games: is it a game for everyone, does skill pay, does the clock matter. --log: what the points came from.
import { RinkPlay, PERIODS, MEDALS, TRICKS, WIND, BREAK, NET, pick } from '../src/rink/play.js';
let bad = 0; const ok = (c, s) => { console.log(`${c ? 'ok ' : 'BAD'} ${s}`); if (!c) bad++; }, LOG = process.argv.includes('--log');
const long = PERIODS.reduce((n, p) => n + p.clock, 0) + BREAK * (PERIODS.length - 1); ok(long > 75 && long < 95, `three periods and two breaks: ${long} s`);
// one game. see: how late they see (s), move: how long the pointer takes, off: how far beside (m), rest: between shots, tap: a finger (nothing moves until it lands)
const game = (how, seed) => {
  const p = new RinkPlay(seed), R = { apart: [], miss: 0, splat: 0, goals: 0, saves: 0 }; let sd = seed * 7919 % 2147483647; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, e = () => (rnd() + rnd() + rnd() - 1.5) * how.off * 1.3; p.on.apart = (i) => { R.apart[i] = PERIODS[i].clock - p.clock; }; p.on.miss = () => R.miss++; p.on.splat = () => R.splat++; p.on.save = () => R.saves++; p.on.caught = () => { R.caught = (R.caught || 0) + 1; }; p.on.goal = (x, y, v, w) => { if (w !== 'open') R.goals++; }; p.next();
  let T = null, t = 0.6, from = [0, 2], dt = 1 / 60;
  while (!p.over && p.t < 200) {
    p.step(dt); t -= dt; if (p.phase !== 'play') { T = null; t = Math.max(t, how.see); continue; }
    if (!T) { if (t > 0) continue; T = how.mash ? { x: 0, y: 2, d: NET.d, q: 0 } : pick(p, how, rnd); if (!T) continue; T.x += e(); T.y = Math.max(0.1, T.y + e()); from = [p.ax, p.ay]; T.m = how.see * 0.5 + how.move * (0.7 + rnd() * 0.6); T.hold = T.q ? WIND + 0.05 + rnd() * how.see : 0; t = T.m + T.hold; T.t = 0; continue; }
    T.t += dt; if (T.o && !T.o.back) { T.x += (T.o.x - T.x) * 0.1; T.y += (T.o.y - T.y) * 0.1; T.d = T.o.d; } const u = Math.min(1, T.t / T.m); if (!how.tap) p.aim(from[0] + (T.x * NET.d / T.d - from[0]) * u, from[1] + (T.y - from[1]) * u); else if (T.t >= T.m) p.aim(T.x * NET.d / T.d, T.y);
    if (t <= 0) { p.shoot(T.x, T.y, T.d, T.q); T = null; t = how.rest * (0.6 + rnd() * 0.8); }
  } R.p = p; return R;
};
const WHO = {
  'a beginner': { see: 0.32, move: 0.5, off: 0.95, rest: 0.22, fool: 0.12, slap: 0.04, notice: 0.45 }, 'on a phone, slow': { see: 0.32, move: 0.42, off: 0.8, rest: 0.28, fool: 0.15, slap: 0.02, notice: 0.45, tap: true },
  'steady hands': { see: 0.24, move: 0.32, off: 0.5, rest: 0.14, fool: 0.35, slap: 0.15, notice: 0.7 }, 'on a phone, fast': { see: 0.22, move: 0.26, off: 0.45, rest: 0.14, fool: 0.45, slap: 0.12, notice: 0.75, tap: true }, 'a good player': { see: 0.2, move: 0.26, off: 0.3, rest: 0.14, fool: 0.6, slap: 0.3, notice: 0.95 },
  'clicks like mad': { see: 0.1, move: 0.06, off: 0.5, rest: 0.04, mash: true },
}, N = 120, mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], out = {};
for (const [name, h] of Object.entries(WHO)) {
  const G = Array.from({ length: N }, (_, i) => game(h, i * 31 + 5)), s = G.map(r => r.p.score), pc = (f) => Math.round(G.filter(f).length / N * 100), M = Object.fromEntries(MEDALS.map(([k, v]) => [k, pc(r => r.p.score >= v)])), won = [0, 1, 2].map(i => pc(r => r.p.won[i])); out[name] = { mid: mid(s), M, won, G };
  console.log(`   ${name.padEnd(17)} ${String(mid(s)).padStart(5)} (${Math.min(...s)} to ${Math.max(...s)})  gold ${M.gold}% silver ${M.silver}% bronze ${M.bronze}%  he fell apart ${won.join('/')}% after ${[0, 1, 2].map(i => { const a = G.map(r => r.apart[i]).filter(x => x !== undefined); return a.length ? mid(a).toFixed(0) : '-'; }).join('/')} s, goals ${mid(G.map(r => r.goals))} past him, ${mid(G.map(r => r.p.goals))} in all, caught ${mid(G.map(r => r.caught || 0))}, shots ${mid(G.map(r => r.p.shots))}, misses ${mid(G.map(r => r.miss))}, snow in the face ${mid(G.map(r => r.splat))}, best run ${mid(G.map(r => r.p.best))}`);
  if (LOG) console.log('       ', Object.entries(G[0].p.tally).map(([k]) => `${k} ${mid(G.map(r => r.p.tally[k][1]))}`).join(', '), '|', TRICKS.map(([k]) => `${k} ${(G.reduce((n, r) => n + (r.p.tricks[k] || 0), 0) / N).toFixed(1)}`).join(', '));
}
const b = out['a beginner'], st = out['steady hands'], g = out['a good player'], mad = out['clicks like mad'], ph = out['on a phone, slow'], pf = out['on a phone, fast'];
ok(b.M.bronze >= 65 && b.M.silver <= 25, `a beginner usually wins bronze (${b.M.bronze}%), seldom more (silver ${b.M.silver}%)`); ok(b.won[0] >= 60, `and mostly breaks him in the first period (${b.won[0]}%)`); ok(b.won[2] >= 8 && b.won[2] <= 60, `and now and then in the third (${b.won[2]}%)`);
ok(st.M.silver >= 50 && st.M.gold <= 50, `steady hands: silver (${st.M.silver}%), gold seldom (${st.M.gold}%)`); ok(g.M.gold >= 65 && g.M.gold <= 100, `gold takes a good player (${g.M.gold}%)`); ok(g.mid > b.mid * 2.5, `skill pays (${g.mid} against ${b.mid})`);
ok(mad.M.silver <= 35, `clicking like mad is no way to play (silver ${mad.M.silver}%)`); ok(ph.M.bronze >= 60 && ph.mid < b.mid * 1.6 && pf.mid < g.mid * 1.1, `fingers are worth about what a mouse is (${ph.mid}, ${pf.mid})`);
ok(TRICKS.every(([k]) => k === 'horn' || g.G.some(r => r.p.tricks[k])), 'a good player can find every trick'); ok(Object.values(out).every(o => o.G.every(r => r.p.over && r.p.score === Object.values(r.p.tally).reduce((n, [, v]) => n + v, 0))), 'the rows of the card add up to the score, always');
console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
