// npm run games: the rules of the outdoor and indoor games, checked in node with no browser. (tools/games/quad.json is the
// Main Quad's trees and walls, written by tools/games/dump-quad.mjs when they change.)
import fs from 'node:fs';
const Q = JSON.parse(fs.readFileSync(new URL('./games/quad.json', import.meta.url))), SOLID = new Set();
for (const [z, a, b] of Q.solid) for (let x = a; x <= b; x++) SOLID.add(x * 1000 + z);
const solid = (x, z) => SOLID.has(Math.round(x) * 1000 + Math.round(z));
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const only = process.argv.slice(2).find(a => a[0] !== '-'), part = async (name, fn) => { if (only && only !== name) return; const t = Date.now(), b = bad; await fn(); console.log(`${bad > b ? 'x' : 'ok'} ${name} (${Date.now() - t} ms)`); };

// ---- disc golf: every hole can be played to par by someone who just aims at the basket, can be aced, and isn't aced by
// letting go on the tick; the same throw always ends in the same place
await part('disc golf', async () => {
  const F = await import('../src/fun/disc-flight.js');
  ok(F.HOLES.length === 9 && F.PAR === 27, 'nine holes, par 27 (records depend on it)');
  for (const [i, h] of F.HOLES.entries()) {
    const T0 = 1.5, env = { trees: Q.trees, wall: (x, z, y) => solid(x, z) && y < 12 ? 12 : 0, hoop: h.hoop, basket: (t) => F.basketAt(h, T0 + t) };
    const at = `hole ${i + 1} (${h.name})`, throwIt = (x, z, a, p, c = 0, l = 0) => { const b = env.basket(0), y = Math.atan2(b[0] - x, -(b[2] - z)); return F.fly(F.launch(x, z, y + a, Math.min(1, p), c, l), env); };
    for (const [x, z] of [h.tee, h.bk]) { ok(!solid(x, z), `${at}: tee and basket stand clear of walls`); ok(!Q.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.5), `${at}: ... and of trees`); }
    ok(h.len < F.FAR, `${at}: within reach (${h.len.toFixed(0)} of ${F.FAR.toFixed(0)} m)`);
    const a1 = throwIt(...h.tee, 0, F.powerFor(h.len)), a2 = throwIt(...h.tee, 0, F.powerFor(h.len));
    ok(a1.x === a2.x && a1.z === a2.z, `${at}: the same throw lands in the same place`);
    ok(a1.state !== 'in', `${at}: straight at the basket on the tick is no ace`);
    // someone who aims a little right for the fade (and ahead of a basket that rolls), looks up as far as the line on the
    // screen tells them to, lets go about on the tick, and slips a little each time
    let x = h.tee[0], z = h.tee[1], s = 0, done = false; const slip = [0.02, -0.03, 0.015, -0.01, 0.02, 0];
    while (s < 9 && !done) {
      const b0 = env.basket(0), d0 = Math.hypot(b0[0] - x, b0[2] - z), b = env.basket(d0 / 17 + 0.3).slice(), d = Math.hypot(b[0] - x, b[2] - z), a = Math.atan2(b[0] - x, -(b[2] - z)) - Math.atan2(b0[0] - x, -(b0[2] - z)) + 0.055;
      let l = 0, v = 99; for (const u of h.y ? [0, 0.1, 0.2, 0.3, 0.45] : [0]) { const e = throwIt(x, z, a, F.powerFor(d), 0, u), w = e.state === 'in' ? 0 : e.near; if (w < v) { v = w; l = u; } }
      const e = throwIt(x, z, a + slip[s % 6] * (d > 20 ? 1 : 0.5), F.powerFor(d) * (1 + slip[(s + 2) % 6]), 0, l); s++;
      if (e.state === 'in') done = true; else if (e.state === 'roof') s++; else { x = e.x; z = e.z; const c = env.basket(0); if (Math.hypot(x - c[0], z - c[2]) < 1.8) { s++; done = true; } }
    }
    // an ace is there to be found: feel towards it from the best of a few hundred throws
    let best = null; const tryIt = (a, p, c, l) => { const e = throwIt(...h.tee, a, p, c, l), v = e.state === 'in' ? -1 : e.near; if (!best || v < best.v) best = { v, a, p, c, l }; };
    const p0 = F.powerFor(h.len); for (const c of [0, 0.5, -0.5]) for (const l of h.y ? [0.1, 0.25] : [0, 0.1]) for (let a = -0.3; a <= 0.3; a += 0.03) for (let q = 0.85; q < 1.2; q += 0.05) if (best === null || best.v > 0) tryIt(a, p0 * q, c, l);
    for (let k = 0.5, r = 0; best.v > 0 && r < 7; k *= 0.6, r++) { const { a, p, c, l } = best; for (const da of [-0.03, 0, 0.03]) for (const dp of [-0.05, 0, 0.05]) if (best.v > 0) tryIt(a + da * k, p + p0 * dp * k, c, l); }
    ok(best.v < 0, `${at}: can be aced (closest ${best.v.toFixed(2)} m)`);
    if (process.argv.includes('--log')) console.log(`   ${at} ${h.len.toFixed(0)} m: beginner ${s}, straight ends ${Math.hypot(a1.x - h.bk[0], a1.z - h.bk[1]).toFixed(1)} m off`);
  }
});

// ---- races: the racing line goes through every ring, the computer racers keep to their times, and flow can't outrun the limits
// the ghost server believes (workers/stats/src/ghosts.js)
await part('starts', async () => {   // nothing stands on, beside or behind a place a game starts from
  const { startFaults } = await import('../src/fun/start-rules.js'), { HOLES } = await import('../src/fun/disc-flight.js'), D = new Map(JSON.parse(fs.readFileSync(new URL('./games/starts.json', import.meta.url))).starts.map(s => [s.id, s]));
  const C = JSON.parse(fs.readFileSync(new URL('../workers/stats/src/courses.json', import.meta.url))).courses, pad = fs.readFileSync(new URL('../src/fun/quadtag.js', import.meta.url), 'utf8').match(/PAD = \[([-\d.]+), ([-\d.]+)\]/);
  const all = [...Object.entries(C).map(([id, c]) => ['race ' + id, ...c.pad, 3]), ...HOLES.map((h, i) => ['tee ' + (i + 1), ...h.tee, 0]), ['tag', +pad[1], +pad[2], 0]]; ok(all.length > 10, 'every start is looked at');
  for (const [id, x, z, n] of all) { const s = D.get(id); ok(s && Math.hypot(s.x - x, s.z - z) < 0.05, `${id}: tools/games/starts.json knows this place (moved or new? node tools/games/dump-starts.mjs)`); if (s) { if (id.startsWith('race ') && C[id.slice(5)].mode === 'bike') ok(Array.isArray(s.way) && Array.isArray(s.last), `${id}: starts.json knows the way to the first ring and to the finish`); const f = startFaults(s, n); ok(!f.length, `${id}: a clear start (${f.join('; ')})`); } }
});
await part('races', async () => {
  const R = await import('../src/fun/race-rules.js'), C = JSON.parse(fs.readFileSync(new URL('../workers/stats/src/courses.json', import.meta.url))).courses, G = fs.readFileSync(new URL('../workers/stats/src/ghosts.js', import.meta.url), 'utf8');
  const vmax = (m) => +G.match(new RegExp(`${m}: ([\\d.]+)`, 'g')).pop().split(': ')[1];
  for (const [id, c] of Object.entries(C)) {
    const L = R.racingLine(c.pad, c.rings); let d0 = 0, turn = 0;
    ok(L.at.length === c.rings.length, `${id}: a point for every ring`);
    c.rings.forEach((r, i) => { const k = L.at[i]; ok(Math.hypot(L.x[k] - r[0], L.y[k] - r[1], L.z[k] - r[2]) < 0.01, `${id}: the line goes through the middle of ring ${i + 1}`); });
    for (let i = 1; i < L.n; i++) { const d = L.s[i] - L.s[i - 1]; d0 = Math.max(d0, d); if (i > 1) { const a = Math.atan2(L.x[i] - L.x[i - 1], L.z[i] - L.z[i - 1]) - Math.atan2(L.x[i - 1] - L.x[i - 2], L.z[i - 1] - L.z[i - 2]); turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / (d + 0.01)); } }
    let straight = 0, q = [c.pad[0], 1, c.pad[1]]; for (const r of c.rings) { straight += Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]); q = r; }
    ok(d0 < 2.5, `${id}: no jumps in the line (${d0.toFixed(2)} m)`); ok(L.L < straight * 1.12, `${id}: it doesn't wander (${L.L.toFixed(0)} m, straight ${straight.toFixed(0)})`);
    for (const best of [null, c.medals[0] * 0.8, c.medals[1], c.medals[2] * 1.3]) {
      const P = R.paces(c.medals, best); ok(P[0] < P[1] && P[1] < P[2] && P[0] > c.medals[0] * 0.55, `${id}: three different times, none out of reach`);
      if (best) ok(P[0] < best && P[2] > best, `${id}: someone just ahead of your best, someone behind it`);
      for (const T of P) { let t = 0, s = 0, back = false; while (t < T) { t += 1 / 60; const n = R.along(L.L, T, t); if (n < s - 1e-6) back = true; s = n; } ok(!back && Math.abs(s - L.L) < L.L * 0.01, `${id}: a racer is home at their time`); }
    }
    // everything going right all the way round is still a speed the server believes
    const top = { board: 28, bike: 11 * 1.35, suit: 54 }[c.mode], f = { v: 1, kick: 1, chain: 9 }; ok(top * (c.mode === 'suit' ? 1 : 1.12 * R.flowTick(f, 0)) < vmax(c.mode), `${id}: flat out in full flow is under the server's ${vmax(c.mode)} m/s`);
  }
  { let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   // the bike line goes round what stands on it, still through every ring, and not far out of its way
    const c = C.crit, L = R.racingLine(c.pad, c.rings), n0 = L.L, pts = []; for (let i = 0; i < 26; i++) { const k = 5 + Math.floor(rnd() * (L.n - 10)); if (L.at.some(a => Math.abs(a - k) < 5)) continue; pts.push([L.x[k] + (rnd() - 0.5) * 1.4, L.z[k] + (rnd() - 0.5) * 1.4, 0.3 + rnd() * 0.5]); }
    const push = (x, z) => { for (const q of pts) { const dx = x - q[0], dz = z - q[1], d = Math.hypot(dx, dz) || 1e-6, m = q[2] + 0.5; if (d < m) { x = q[0] + dx / d * m; z = q[1] + dz / d * m; } } return [x, z]; };
    R.bendLine(L, push); let hit = 0; for (let i = 1; i < L.n - 1; i++) if (!L.at.includes(i)) { const q = push(L.x[i], L.z[i]); if (Math.hypot(q[0] - L.x[i], q[1] - L.z[i]) > 0.02) hit++; }
    ok(hit === 0, `the bike line is clear of ${pts.length} posts (${hit} points in one)`); ok(L.L < n0 * 1.03, `and hardly longer (${n0.toFixed(0)} to ${L.L.toFixed(0)} m)`); c.rings.forEach((r, i) => ok(Math.hypot(L.x[L.at[i]] - r[0], L.z[L.at[i]] - r[2]) < 0.01, `and still through ring ${i + 1}`));
  }
  // the pull towards you never decides a race by itself
  let t = 0; for (let i = 0; i < 6000; i++) t += R.racerClock(1 / 60, -500); ok(t < 100 * 1.051, 'a racer far behind gains at most 5 %'); t = 0; for (let i = 0; i < 6000; i++) t += R.racerClock(1 / 60, 500); ok(t > 100 * 0.905, '... and one far ahead gives back at most 9 %');
  const f = R.newFlow(); for (let i = 0; i < 6; i++) R.flowOn(f, 'perfect'); ok(f.v === 1 && f.chain === 6, 'six perfect rings fill the bar'); R.flowHit(f); ok(f.v < 0.4 && f.chain === 0, 'a wall empties most of it');
});

// ---- quad tag: whole rounds with somebody who just runs about, and with a computer student in your place. Nobody leaves the
// lawn or runs through a tree, IT changes hands, everyone gets some of it, and a lunge can be dodged
await part('quad tag', async () => {
  const T = await import('../src/fun/tag-rules.js'), A = T.ARENA, world = { trees: Q.trees.filter(t => Math.hypot(t[0] - A.x, t[1] - A.z) < A.r + 6), solid }, LOG = process.argv.includes('--log');
  ok(world.trees.length > 5, 'there are elms to dodge round'); let tags = 0, share = [0, 0, 0, 0], dodge = 0, lunge = 0, taunt = 0, acorn = 0, meIt = 0, wins = 0, rounds = 0, longest = 0;
  for (let seed = 1; seed <= 24; seed++) for (const auto of [true, false]) {
    const g = new T.TagRound({ seed: seed * 7919, skill: (seed % 5) / 5, world }), me = { x: g.p[0].x, z: g.p[0].z, vx: 0, vz: 0 }; let out = 0, tree = 0, fast = 0, since = 0, stuck = 0, L = null; let h = seed;
    ok(g.p.every(p => !g.blocked(p.x, p.z, 1) && g.inside(p.x, p.z, 1)), 'everyone starts on clear lawn');
    for (let i = 0; i < 60 * 90 && !g.over; i++) {
      if (!auto) {   // a player of middling skill: away from IT, or after the nearest one, a little late, with a 7 m/s run
        const y = g.p[0], I = g.p[g.it]; if (i % 14 === 0) { let tx, tz; if (g.it === 0) { let b = 1e9; for (const q of g.p) if (q.i && q.safe <= 0) { const d = Math.hypot(q.x - y.x, q.z - y.z); if (d < b) { b = d; tx = q.x + q.vx * 0.3 - y.x; tz = q.z + q.vz * 0.3 - y.z; } } } else { tx = y.x - I.x + (A.x - y.x) * 0.5; tz = y.z - I.z + (A.z - y.z) * 0.5; } h = Math.atan2(tz || 0, tx || 1) + (g.rand() - 0.5) * 0.5; }
        const v = y.stun > 0 ? 0 : 7 * (y.zoom > 0 ? 1.25 : 1); me.vx = Math.cos(h) * v; me.vz = Math.sin(h) * v; let x = me.x + me.vx / 60, z = me.z + me.vz / 60; const d = Math.hypot(x - A.x, z - A.z); if (d > A.r) { x = A.x + (x - A.x) * A.r / d; z = A.z + (z - A.z) * A.r / d; } if (!solid(x, z)) { me.x = x; me.z = z; }
      }
      const old = g.p.map(p => [p.x, p.z]); for (const e of g.step(1 / 60, auto ? null : me)) { if (e.k === 'tag') { tags++; longest = Math.max(longest, since); since = 0; if (e.who === 0) meIt++; } if (e.k === 'dodge') dodge++; if (e.k === 'lunge') lunge++; if (e.k === 'taunt') taunt++; if (e.k === 'acorn') acorn++; }
      since += 1 / 60;
      for (const p of g.p) { if (!auto && p.i === 0) continue; if (!g.inside(p.x, p.z, 0)) out++; if (world.trees.some(t => Math.hypot(t[0] - p.x, t[1] - p.z) < 0.6) || solid(p.x, p.z)) tree++; if (Math.hypot(p.x - old[p.i][0], p.z - old[p.i][1]) * 60 > 13.5) fast++; }
    }
    ok(g.over && Math.abs(g.t - T.ROUND) < 0.1, 'the round ends on time'); ok(out === 0, `seed ${seed}: nobody leaves the lawn (${out})`); ok(tree === 0, `seed ${seed}: nobody runs through a tree or a wall (${tree})`); ok(fast === 0, `seed ${seed}: nobody jumps (${fast})`);
    const tot = g.p.reduce((a, p) => a + p.itT, 0); ok(tot > T.ROUND && tot < T.ROUND + T.LAST + 60, 'somebody is always IT'); if (!auto) { rounds++; g.p.forEach((p, i) => share[i] += p.itT / tot); if (g.table()[0].i === 0) wins++; }
  }
  const per = tags / 48; ok(per > 4 && per < 20, `IT changes hands ${per.toFixed(1)} times a round`); ok(share.every(s => s / rounds > 0.12 && s / rounds < 0.45), `everyone has their share of being IT (${share.map(s => (s / rounds * 100).toFixed(0) + '%').join(' ')})`);
  ok(dodge > 20 && dodge < lunge * 0.8, `lunges can be dodged (${dodge} of ${lunge})`); ok(wins > 1 && wins < rounds * 0.7, `a middling player wins some (${wins} of ${rounds})`);
  if (LOG) console.log(`   ${per.toFixed(1)} tags a round, longest as IT ${longest.toFixed(0)} s, ${lunge} lunges, ${dodge} dodged, ${taunt} taunts, ${acorn} acorns, you were tagged ${(meIt / rounds).toFixed(1)} times, won ${wins} of ${rounds}, shares ${share.map(s => (s / rounds * 100).toFixed(0)).join(' ')}`);
});

// ---- bowling: the score sheet against games everyone knows, and pins that fall the way pins fall
await part('bowling', async () => {
  const B = await import('../src/interiors/bowl-rules.js'), LOG = process.argv.includes('--log'), S = (r, n) => B.sheet(r, n);
  ok(S(Array(12).fill(10), 10).total === 300 && S(Array(12).fill(10), 10).done, 'twelve strikes are 300'); ok(S(Array(5).fill(10), 3).total === 90 && S(Array(5).fill(10), 3).done && !S(Array(4).fill(10), 3).done, 'five strikes in the three-frame game are 90');
  ok(S(Array(21).fill(5), 10).total === 150, 'all spares with fives: 150'); ok(S(Array(20).fill(0), 10).total === 0 && S(Array(20).fill(0), 10).done, 'all gutters: 0'); ok(S([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1], 10).total === 167, 'the example game of the rule book: 167');
  const m = S([10, 3], 10); ok(m.frames[0].sum === null && m.total === 0 && m.up === 7 && m.frame === 1 && m.ball === 1, 'a strike waits for the next two balls'); ok(B.marks([10, 3, 7]).join('') === 'X3/' && B.marks([0, 10]).join('') === '-/' && B.marks([10, 10, 10]).join('') === 'XXX', 'the marks'); ok(B.most([], 3) === 90 && B.most([9, 0], 10) === 279, 'the most you can still get');
  let bad1 = 0; for (let k = 0; k < 400; k++) { const r = []; let s = S(r, k % 2 ? 3 : 10), n = 0; while (!s.done && n++ < 40) { r.push(Math.floor(((k * 7 + n * 13) % 97) / 97 * (s.up + 1))); s = S(r, k % 2 ? 3 : 10); } if (!s.done || s.total > (k % 2 ? 90 : 300) || s.frames.some(f => f.sum === null) || s.total !== s.frames.at(-1).sum) bad1++; } ok(bad1 === 0, 'every game ends with every frame counted');
  const bowl = (u, a, p, c, P = B.pins()) => { const b = B.roll(u, a, p, c); let t = 0; while ((b.live || !B.still(P)) && t < 8) { if (b.live) B.stepBall(b, B.DT); B.stepPins(b, P, B.DT); t += B.DT; } return { n: B.down(P), P, b, t }; };
  const aim = (u, hit) => Math.atan2(hit - u, B.LANE.head); let row = '';
  const at = {}; for (let h = -60; h <= 60; h += 4) { let sum = 0, x = 0; for (let k = 0; k < 9; k++) { const r = bowl(0.1 * (k % 3 - 1), aim(0.1 * (k % 3 - 1), h / 100), 0.35 + 0.2 * Math.floor(k / 3), 0); sum += r.n; x += r.n === 10; } at[h] = [sum / 9, x / 9]; row += ` ${h}:${(sum / 9).toFixed(1)}${x ? '(' + x + ')' : ''}`; }
  if (LOG) console.log('  ', 'straight, cm off the head pin: pins (strikes of 9)', row);
  ok(at[0][0] > 6 && at[8][0] > 7 && at[-8][0] > 7, 'near the middle most of them go'); ok(at[44][0] < 5 && at[-44][0] < 5 && at[32][0] < 5 && at[44][0] >= 1, 'at the edge few of them go'); ok(at[60][0] === 0, 'in the gutter none');
  // a hooking ball into the pocket is the best throw there is
  let best = 0, tries = 0, str = 0; for (const c of [-0.9, -0.7, -0.5]) for (const p of [0.45, 0.6, 0.75]) for (let u = 0; u <= 0.4; u += 0.1) for (let a = -0.03; a <= 0.04; a += 0.001) { const r = B.roll(u, a, p, c); while (r.live && r.s < B.LANE.head - 0.13) B.stepBall(r, B.DT); if (r.gut || r.u < 0.035 || r.u > 0.085) continue; tries++; const q = bowl(u, a, p, c); str += q.n === 10; best = Math.max(best, q.n); }
  if (LOG) console.log(`   hooks into the pocket: ${str} strikes of ${tries}`); ok(tries > 20 && str / tries > 0.4, `a hook into the pocket is a strike often (${str} of ${tries})`); ok(str / tries < 0.97, 'but not always');
  // spares: a single pin can be picked up
  for (let k = 0; k < 10; k++) { const P = B.pins(); P.forEach((p, i) => { if (i !== k) { p.fall = p.gone = true; } }); const r = bowl(0, aim(0, P[k].hu) , 0.6, 0, P); ok(r.n === 10, `pin ${k + 1} alone can be hit`); }
  let slow = 0; for (let k = 0; k < 60; k++) slow = Math.max(slow, bowl(((k * 17) % 60 - 30) / 100, ((k * 29) % 50 - 25) / 1000, (k % 7) / 7, ((k * 5) % 9 - 4) / 4).t); ok(slow < 7.9, `it always settles (${slow.toFixed(1)} s)`);
});

// ---- the climbing wall: the route goes, both ways up, and what tires you is worth thinking about
await part('climbing', async () => {
  const C = await import('../src/interiors/climb-rules.js'), H = C.HOLDS, LOG = process.argv.includes('--log'), d = (a, b) => Math.hypot(H[a][0] - H[b][0], H[a][1] - H[b][1]);
  ok(H.every((h, i) => H.every((k, j) => i === j || d(i, j) > 0.4)), 'no two holds on top of each other'); ok(H.every(h => Math.abs(h[0]) < 2.4 && h[1] < 12.5), 'the route stays on its part of the wall');
  // someone who climbs a given way: always the next hold of the list, letting go `late` metres past it
  const climb = (route, late, think) => { const c = new C.Climb(); let i = 0, t = 0, w = think, held = false; const ev = {}; while (!c.done && t < 200) { const busy = c.go || c.fall > 0; if (c.fall > 0) { i = route.findIndex(h => H[h][1] > H[c.safe][1] + 0.05); } let ax = 0, ay = 1; if (!busy) { while (i < route.length - 1 && (c.hand.includes(route[i]) || H[route[i]][1] < Math.max(H[c.hand[0]][1], H[c.hand[1]][1]) - 0.6)) i++; const h = route[i], cx = (H[c.hand[0]][0] + H[c.hand[1]][0]) / 2, cy = (H[c.hand[0]][1] + H[c.hand[1]][1]) / 2; ax = H[h][0] - cx; ay = H[h][1] - cy; w -= 1 / 60; if (w <= 0) held = true; if (held && c.on && c.r >= c.dist(c.pick) + late) { held = false; w = think; } } else held = false; const e = c.step(1 / 60, ax, ay, held); if (e) ev[e] = (ev[e] || 0) + 1; if (e === 'grab' || e === 'clean') i++; t += 1 / 60; } return { t: c.t, done: c.done, ev, grip: c.grip }; };
  const easy = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, C.TOP], hard = [17, 18, 19, 20, 21, 22, 23, 24, 25, C.TOP];
  for (const r of [easy, hard]) for (let i = 1; i < r.length; i++) ok(d(r[i - 1], r[i]) <= C.SPAN, `holds ${r[i - 1]} and ${r[i]} are within reach (${d(r[i - 1], r[i]).toFixed(2)})`);
  const slow = climb(easy, 0.3, 0.5), good = climb(easy, 0.03, 0.15), bold = climb(hard, 0.03, 0.12), clumsy = climb(hard, 0.35, 0.9);
  if (LOG) for (const [n, r] of Object.entries({ slow, good, bold, clumsy })) console.log('  ', n, r.t.toFixed(1), 's', r.done, JSON.stringify(r.ev), r.grip.toFixed(2));
  ok(slow.done && !slow.ev.fall, 'a beginner gets up the winding way without a fall'); ok(good.done && !good.ev.fall && good.t < slow.t, 'and faster with clean reaches'); ok(bold.done && !bold.ev.fall && bold.t < good.t * 0.85, 'the straight way is quicker for clean hands'); ok((clumsy.ev.fall || 0) >= 1, 'and drops the rest');
  // there is always somewhere to go
  let stuck = 0; for (let k = 0; k < 300; k++) { const c = new C.Climb(); let s = k * 97 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6000 && !c.done; i++) { c.step(1 / 60, R() - 0.5, R() * 1.4 - 0.3, (i % 50) > 14); if (c.pick < 0 && !c.go && !(c.fall > 0)) stuck++; } } ok(stuck === 0, `never without a hold in reach (${stuck})`);
});

// ---- the slap shot: the goalie stops what they can see coming, a fake beats them, and it gets harder
await part('slap shot', async () => {
  const S = await import('../src/interiors/slap-rules.js'), LOG = process.argv.includes('--log'); let s0 = 7; const R = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647 * 2 - 1;
  const take = (n, ax, ay, p, from, turn) => { const G = new S.Goalie(n, 0), T = p * S.WIND; for (let t = 0; t < 1.1 + T; t += 1 / 60) G.watch(1 / 60, t < 1.1 + T - turn ? from : ax); const s = S.shot(ax, ay, p, R(), R()); for (let t = 0; t < s.T; t += 1 / 60) G.react(1 / 60, t, s.x); return S.judge(s, G, S.MARKS[n]); };
  const rate = (n, f) => { let g = 0; for (let i = 0; i < 400; i++) { const r = f(n, i); if (r === 'goal' || r === 'mark') g++; } return g / 400; };
  const plain = [], fake = [], mid = [], soft = [], high = [];
  for (let n = 0; n < 5; n++) { plain.push(rate(n, (n, i) => take(n, (i % 2 ? 1 : -1) * 0.66, i % 4 < 2 ? 0.25 : 0.6, 0.8, (i % 2 ? 1 : -1) * 0.66, 9))); fake.push(rate(n, (n, i) => take(n, (i % 2 ? 1 : -1) * 0.7, i % 4 < 2 ? 0.25 : 0.95, 0.85, (i % 2 ? -1 : 1) * 0.8, 0.25))); mid.push(rate(n, (n, i) => take(n, 0, 0.5, 0.8, 0, 9))); soft.push(rate(n, (n, i) => take(n, (i % 2 ? 1 : -1) * 0.7, 0.4, 0.2, (i % 2 ? -1 : 1) * 0.7, 0.25))); high.push(rate(n, (n, i) => take(n, (i % 2 ? 1 : -1) * 0.78, 1.0, 0.88, (i % 2 ? 1 : -1) * 0.78, 9))); }
  const f = (a) => a.map(x => (x * 100).toFixed(0)).join(' '); if (LOG) console.log(`   goals of 100, shot 1 to 5: aimed and shot ${f(plain)} | top corner ${f(high)} | with a fake ${f(fake)} | down the middle ${f(mid)} | soft ${f(soft)}`);
  ok(mid.every(x => x < 0.05), 'the middle is always covered'); ok(plain[0] > 0.3 && plain[4] < 0.25, 'an honest shot works at first and not at the end'); ok(fake.every((x, i) => x > 0.45 && x >= plain[i]), 'a fake works at every level'); ok(soft[4] < fake[4], 'a soft shot is worse than a hard one');
  let wild = 0; for (let i = 0; i < 400; i++) { const s = S.shot(0.6, 0.8, 1, R(), R()); if (Math.abs(s.x) > S.NET.half || s.y > S.NET.high) wild++; } ok(wild > 200, 'too much power misses the net more often than not'); ok(S.MARKS.length === S.SHOTS && S.MARKS.every(m => Math.abs(m[0]) + S.MARK_R < S.NET.half + 0.03 && m[1] < S.NET.high), 'a mark in the net for every shot');
});

console.log(bad ? `${bad} of ${n} checks failed` : `all ${n} checks passed`); process.exit(bad ? 1 : 0);
