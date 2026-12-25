// npm run play: the small toys of the campus keep their rules (src/play). In node, no browser:
//   how many and how small the file, everything apart from everything else; a jump at a run gets onto a rail and off its
//   end, from either side and both ways; slacklines throw higher each time; every trick of the board has points; the combo.
//   With a dumped campus at hand (tools/finds/dump.mjs, FINDS_CAMPUS=file) also: nothing stands in a wall, on a path or in
//   front of a door, and somebody running along the paths has something to do every half minute at most.
import fs from 'node:fs';
import './finds/dom.mjs';
import { piles, rails, slacks, rail, Cells, catchRail, Slide, onSlack, G, S, TRICKS, TRICK_KIND, trickOf, GROUND, FROM_MOVE, TAP } from '../src/play/rules.js';
import { Moves, M } from '../src/moves.js';
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; if (bad < 25) console.log('  FAILED:', what); } }, hyp = Math.hypot;

// ---- one table of moves on the ground, one in the Illini Suit, joined in skystreak.js: no name in both, or one hides the other
{ const src = fs.readFileSync(new URL('../src/skystreak.js', import.meta.url), 'utf8'), own = [...src.slice(src.indexOf('export const MOVES = {'), src.indexOf('...GROUND')).matchAll(/^\s+(\w+): \{ name:/gm)].map(m => m[1]); ok(own.length > 12, 'the moves of the suit are read'); for (const k of own) ok(!(k in GROUND), `"${k}" is one move, not two`); for (const k in TRICK_KIND) ok(TRICK_KIND[k] in GROUND, `trick ${k} counts`); }

// ---- how many, how big
const kb = fs.statSync(new URL('../src/play/places.js', import.meta.url)).size / 1024; ok(kb < 32, `the places take under 32 KB (${kb.toFixed(1)})`);
ok(piles.length > 700 && rails.length > 350 && slacks.length >= 5, `enough of them (${piles.length} heaps, ${rails.length} rails, ${slacks.length} slacklines)`);
{ const C = new Cells(piles); let least = 99; for (const p of piles) C.near(p.x, p.z, 24, (q) => { if (q !== p) least = Math.min(least, hyp(p.x - q.x, p.z - q.z)); }); ok(least > 20, `heaps are apart (${least.toFixed(1)} m)`); }
for (const r of rails) { ok(r.l >= 3.3 && r.l < 200, `rail ${r.i} is long enough (${r.l.toFixed(1)})`); ok(r.y > 0.3 && r.y < 1.5, `rail ${r.i} can be jumped on (${r.y})`); }
for (const s of slacks) ok(s.l > 8 && s.l < 16, `slackline ${s.i} (${s.l.toFixed(1)} m)`);

// ---- onto a rail and off it: a run and a jump, from far or near, from a little beside it, straight or at an angle
{ const r = rail(0, 0, 8, 0, 0.96, true), C = new Cells([r], true); let tries = 0, got = 0;
  for (const back of [2.2, 2.8, 3.4]) for (const off of [-0.6, -0.3, 0, 0.3, 0.6]) for (const ang of [-0.3, 0, 0.3]) for (const dir of [1, -1]) {
    const m = new Moves(), f = ang; let x = dir > 0 ? -back : 8 + back, z = off - Math.sin(f) * back, y = 0, v = 7; m.emit = function (k) { this.last = k; }; tries++; let on = null;
    for (let t = 0; t < 70 && !on; t++) { v = m.step(1 / 60, { press: t === 1, held: true, duckPress: false, duck: false, mag: 1, sprint: true }, { ground: y <= 0 && m.vy <= 0, speed: v }); const vx = Math.cos(f) * v * dir, vz = Math.sin(f) * v; x += vx / 60; z += vz / 60; y = Math.max(0, y + m.vy / 60); if (m.airborne && m.t > 0.08) on = catchRail(C, x, y, z, vx, m.vy, vz, { air: true }); }
    if (on) { got++; const D = new Slide(); D.start(on, v, G.foot); let k = 0; while (D.step(1 / 60) && k++ < 400); ok(k < 200 && (on.dir > 0 ? D.x > 7.9 : D.x < 0.1), 'a slide reaches the end'); ok(on.dir === dir, 'the way you were going'); }
  }
  ok(got / tries > 0.9, `nine jumps in ten land on it (${got} of ${tries})`);
  ok(!catchRail(C, 4, 1, 0, 0, -1, 7, { air: true }), 'straight across it does not catch'); ok(!catchRail(C, 4, 3, 0, 7, -1, 0, { air: true }), 'nor from far above'); ok(!catchRail(C, 4, 1, 0, 7, 6, 0, { air: true }), 'nor on the way up'); ok(!catchRail(C, 7.8, 1, 0, 7, -1, 0, { air: true }), 'nor right at its end');
  ok(G.foot.hop > G.foot.off && G.board.hop > G.board.off, 'Jump at the end goes higher'); }
{ const r = rail(0, 0, 11, 0, 0.95, false, 0), C = new Cells([r], true); ok(onSlack(C, 5, 1.2, 0.6, 0.2) && !onSlack(C, 5, 1.2, 0.6, 1.4) && !onSlack(C, 0.2, 1.2, 0.6, 0) && !onSlack(C, 5, 0.4, 0.2, 0), 'a slackline is where it is'); ok(S.v[0] < S.v[1] && S.v[1] < S.v[2], 'each bounce higher'); ok(S.v[2] ** 2 * S.hold ** 2 / 2 / M.g < 6, 'and not into the trees'); }

// ---- tricks and the combo
for (const [k, T] of Object.entries(TRICKS)) { ok(T.pts > 0 && T.dur > 0.4 && T.dur < 0.9 && GROUND[TRICK_KIND[k]], `trick ${k}`); } ok(new Set([[0, 1], [-1, 0], [1, 0], [0, -1]].map(([x, y]) => trickOf(x, y, false, 0))).size === 4, 'four ways of the stick, four tricks'); ok(TAP < 0.25 && TAP > 0.12, 'a tap is a tap');
for (const k of Object.values(FROM_MOVE)) ok(GROUND[k], `a move that counts: ${k}`);
{ const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const { SkyStreak, LEVELS } = await import('../src/skystreak.js'); const { bus } = await import('../src/bus.js');
  const P = { pos: { x: 0, y: 0, z: 0 }, speed: 7, onGround: true, vy: 0 }, sent = []; let paid = 0; const game = { state: 'play', player: P, activities: {}, gadgets: { suit: { on: false }, cannon: { busy: false }, air: { mode: null, vel: { lengthSq: () => 0 }, com: P.pos } }, fun: { busy: () => false, award: (n) => { paid += n; } }, hud: { places: [], toast() {} } }; bus.on('streak', (e) => sent.push(e));
  const s = new SkyStreak(game), run = (t) => { for (let i = 0; i < t * 60; i++) s.update(1 / 60); };
  s.add('leaf'); s.add('slide'); s.add('five'); s.add('kick'); s.add('birds'); ok(s.peek().mult === 3, `five different ones: x3 (${s.peek().mult}, ${LEVELS})`); const before = s.score(); P.speed = 0; run(3.2); ok(sent.at(-1) && s.peek().st === 'off' && sent.some(e => e.phase === 'bank' && e.score === before), 'standing still banks it, whole');
  P.speed = 7; for (let i = 0; i < 12; i++) s.add('leaf'); ok(s.peek().mult <= 2, `one and the same is no combo (x${s.peek().mult})`); const all = s.base; s.crash(); ok(sent.at(-1).phase !== 'drop' && s.s.drops === 1 && s.base === Math.round(all / 2), 'a crash keeps half');
  s.cancel(); P.speed = 7; s.add('leaf'); for (let i = 0; i < 60 && s.peek().st !== 'off'; i++) { s.add('slack'); run(1.2); ok(i < 12, 'one trick over and over does not keep a combo going'); if (i > 12) break; } s.cancel();
  s.add('tri'); s.add('leap'); bus.emit('move', { k: 'jump3' }); bus.emit('move', { k: 'dive' }); ok(s.n === 4, 'the moves on foot count'); game.fun.busy = () => true; run(0.1); ok(s.peek().st === 'off', 'a race ends it without a word'); }

// ---- the places keep your best combo (turf.js)
{ const { starsOf, show, target, Turf, STARS } = await import('../src/play/turf.js'); ok(starsOf(0) === 0 && starsOf(499) === 0 && starsOf(500) === 1 && starsOf(9000) === 3 && show(2) === '★★☆', 'stars'); ok(target(0).s === STARS[0] && target(600).s === STARS[1] && target(9000).s === 9001 && target(600, { me: false, name: 'A', s: 900 }).s === 901 && target(600, { me: true, s: 900 }).s === STARS[1], 'what to beat');
  const said = [], got = [], U = new Turf({ g: { hud: { places: [{ name: 'Quad', rank: 1, x: 0, z: 0 }, { name: 'Barn', rank: 99, x: 200, z: 0 }], placeAt: (x) => (Math.abs(x) < 40 ? { name: 'Quad', rank: 1 } : x > 190 ? { name: 'Barn', rank: 99 } : null) }, streak: { ui: { say: (h) => said.push(h) } }, fun: { award: (n) => got.push(n) } } });
  ok(U.bank({ score: 300, x: 0, z: 0 }) === 'Quad' && U.s.Quad === 300 && /best here: 300/.test(said[0]), 'a first combo'); U.bank({ score: 3000, x: 60, z: 0 }); ok(U.s.Quad === 3000 && /★★☆/.test(said[1]) && /8,000/.test(said[1]), 'two stars at once, from beside it'); U.bank({ score: 900, x: 0, z: 0 }); ok(U.s.Quad === 3000 && said.length === 2, 'a smaller one changes nothing'); ok(U.bank({ score: 900, x: 200, z: 0 }) === '', 'a place nobody knows'); ok(U.count() === 2, 'stars counted');
  ok(U.mine('Quad', 900) === null && U.theirs('Quad', 'p', 'Owl', 800) === false && U.theirs('Quad', 'p', 'Owl', 1000) === true && U.mine('Quad', 1000) === null && U.mine('Quad', 1200).name === 'Owl', 'taken and taken back'); await new Promise((r) => setTimeout(r, 1200)); ok(got[0] === 30, `paid once for both stars (${got})`); }

// ---- the frisbee: who it goes to, how it gets there
{ const { mark, path, flightTime, D } = await import('../src/play/disc.js'); const A = { x: 0, z: -12 }, B = { x: 3, z: -10 }, C2 = { x: 0, z: 12 }, far = { x: 0, z: -40 };
  ok(mark([A, B, C2, far], 0, 0, 0) === A, 'the one in the middle of the view'); ok(mark([C2, far], 0, 0, 0) === null, 'nobody behind you or far away'); ok(mark([A, B], 0, 0, 0, (a) => a !== A) === B, 'the next one if the first is busy');
  const p = [0, 0, 0], a = [0, 1.3, 0], b = [0, 1.35, -20]; path(a, b, 0, 1.5, p); ok(hyp(p[0], p[2]) < 1e-6, 'starts in your hand'); path(a, b, 1, 1.5, p); ok(hyp(p[0], p[2] + 20) < 1e-6 && Math.abs(p[1] - 1.35) < 1e-6, 'ends in theirs'); let top = 0; for (let t = 0; t <= 1; t += 0.05) { path(a, b, t, 1.5, p); top = Math.max(top, p[1]); } ok(top > 2 && top < 4, `floats (${top.toFixed(1)} m)`); ok(flightTime(20, D.speed) < 2 && flightTime(6, D.speed) > 0.6, 'not too fast to see, not too slow to wait for'); }

// ---- on the campus
if (process.env.FINDS_CAMPUS && fs.existsSync(process.env.FINDS_CAMPUS)) {
  const { load } = await import('./finds/campus.mjs'), { road } = await import('./finds/reach.mjs'), { core, clearOf } = await import('./play/rules.mjs'); const W = load();
  for (const p of piles) { ok(!W.C.resolve(p.x, p.z, p.r + 0.2, 0)[2], `heap ${p.i} is clear of walls (${p.x}, ${p.z})`); ok(road(W, p.x, p.z, p.r * 0.4) < 0, `heap ${p.i} is on no path`); ok(clearOf(W, p.x, p.z, 4), `heap ${p.i} is in nobody's way`); }
  // along the paths at a run, a turn at random at each end: how long until the next thing within 11 m
  const L = W.roads.filter(r => r[0] === 4 || r[0] === 2 || r[0] === 1).map(r => Array.from({ length: r[2].length / 2 }, (_, i) => [r[2][i * 2] / 10, r[2][i * 2 + 1] / 10])).filter(p => p.every(q => core(...q))), at = new Map(), k = (q) => Math.round(q[0]) + ',' + Math.round(q[1]); L.forEach((p, i) => { for (const [j, q] of [[0, p[0]], [1, p[p.length - 1]]]) (at.get(k(q)) || at.set(k(q), []).get(k(q))).push([i, j]); });
  let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, cp = new Cells(piles), cr = new Cells(rails, true), cs = new Cells(slacks, true), gaps = []; let met = 0;
  for (let w = 0; w < 60; w++) { let i = Math.floor(R() * L.length), j = 0, last = null, t = 0, since = 0; for (let s = 0; s < 400 && t < 240; s++) { const p = j ? [...L[i]].reverse() : L[i];
    for (let a = 1; a < p.length; a++) { const l = hyp(p[a][0] - p[a - 1][0], p[a][1] - p[a - 1][1]); for (let d = 0; d < l; d += 2) { const x = p[a - 1][0] + (p[a][0] - p[a - 1][0]) * d / l, z = p[a - 1][1] + (p[a][1] - p[a - 1][1]) * d / l; let near = null; cp.near(x, z, 11, (o) => { if (hyp(o.x - x, o.z - z) < 11) near = o; }); for (const C of [cr, cs]) C.near(x, z, 11, (r) => { const u = Math.max(0, Math.min(r.l, (x - r.x0) * r.dx + (z - r.z0) * r.dz)); if (hyp(r.x0 + r.dx * u - x, r.z0 + r.dz * u - z) < 11) near = r; }); t += 2 / 6; since += 2 / 6; if (near && near !== last) { gaps.push(since); since = 0; last = near; met++; } } }
    const e = p[p.length - 1], nx = (at.get(k(e)) || []).filter(q => q[0] !== i); if (!nx.length) j = 1 - j; else [i, j] = nx[Math.floor(R() * nx.length)]; } }
  gaps.sort((a, b) => a - b); const q = (u) => gaps[Math.floor(gaps.length * u)]; ok(q(0.5) < 12, `something to do every ${q(0.5).toFixed(1)} s at a run (the middle one; one in ten waits ${q(0.9).toFixed(1)} s)`); ok(q(0.9) < 30, `nine times in ten within half a minute (${q(0.9).toFixed(1)})`); console.log(`  on the paths: a toy every ${q(0.5).toFixed(1)} s at a run, 90 in 100 within ${q(0.9).toFixed(1)} s (${met} met)`);
} else console.log('  (no dumped campus: the places were not checked against it)');
// ---- chance encounters (meets-rules.js), played by three people: quick, average (looks again three times a second, 6.6 m/s) and slow
{
  const { E, Notes, Thief, Runner, pace, goal } = await import('../src/play/meets-rules.js'); const free = () => true, dt = 1 / 30, mid = (a, u = 0.5) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * u)]; let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = {};
  for (const [name, v, lag] of [['quick', 7, 0.15], ['average', 6.6, 0.35], ['slow', 5.6, 0.7]]) {
    const got = [], long = [], caught = [], gaps = []; let won = 0; const N = 60;
    for (let k = 0; k < N; k++) {
      { const S = new Notes(0, 9, 0, free, rnd), r = new Runner(0, 0, 0); let g = null, re = lag; while (S.t < E.notes.life + 4 && S.left) { S.step(dt); if ((re -= dt) <= 0) { re = lag; g = S.near(r.x, r.z); } if (g) r.go(dt, g.x + g.vx * 0.3, g.z + g.vz * 0.3, v, free, 0); S.take(r.x, r.z, 0); } got.push(S.got); long.push(S.t); }
      { const T = new Thief(0, 9, 0, free, rnd), r = new Runner(0, 0, 0); T.lead = { x: 1, z: -7 }; let x = 0, z = -7, re = lag; while (T.st === 'run') { T.step(dt, r.x, r.z); if ((re -= dt) <= 0) { re = lag; x = T.x + Math.sin(T.yaw) * T.v * 0.25; z = T.z - Math.cos(T.yaw) * T.v * 0.25; } r.go(dt, x, z, v, free, 0); T.caught(r.x, r.z, false); } caught.push(T.st === 'caught' ? T.t : 99); }
      { const d = 38 + rnd() * 54; let me = d, th = d, t = 0; const lost = name === 'slow' ? 1 : 0; while (me > 1.95 && th > 1.6 && t < 60) { t += dt; if (t > lag) me -= v * dt; th -= pace(me, th, lost) * dt; } if (me <= 1.95) won++; gaps.push(Math.abs(me - th)); }
    } R[name] = { got: mid(got), long: mid(long), caught: mid(caught), all: caught.filter(t => t < 99).length / N, won: won / N, gap: mid(gaps) };
  }
  const { quick: q, average: a, slow: s } = R; ok(a.got === 7 && q.long > 5 && a.long < 24, `notes: all of them in ${a.long.toFixed(0)} s`); ok(s.got >= 5, `notes: a slow runner still gets ${s.got}`); ok(a.all > 0.95 && a.caught < 9 && q.caught > 2.5, `the squirrel is caught in ${a.caught.toFixed(1)} s`); ok(s.all > 0.7, `by a slow runner too (${s.all})`); ok(a.won > 0.9 && s.won > 0.3, `the race can be won, by a slow runner the second time (${a.won}, ${s.won})`); ok(a.gap < 7 && s.gap < 7, `and is close (${a.gap.toFixed(1)}, ${s.gap.toFixed(1)} m)`);
  // the goslings: somebody runs until one falls behind, another walks, a third never looks back but to the pin
  { const { Brood, nest } = await import('../src/play/meets-rules.js'); for (const [name, v, lag] of [['runs', 7, 0.3], ['jogs', 5, 0.4], ['walks', 3, 0.6]]) { const T = [], H = []; for (let k = 0; k < 40; k++) { const B = new Brood(0, 3, 0, free, rnd), r = new Runner(0, 0, 0), M = nest(free, () => true, 0, 0, 0, rnd); B.mum = M; let g = M, re = 0; while (B.t < E.brood.max && !B.all) { B.step(dt, r.x, r.z); if ((re -= dt) <= 0) { re = lag; const c = B.astray(r.x, r.z); g = c || M; } r.go(dt, g.x, g.z, v, free, g === M ? 1.8 : 0.5); } T.push(B.t); H.push(B.home); } R[name] = { home: mid(H, 0.1), long: mid(T), worst: mid(T, 0.95) }; ok(mid(H, 0.1) === E.brood.n && mid(T, 0.95) < E.brood.max * 0.8, `whoever ${name} brings all the goslings home (${mid(H, 0.1)} in ${mid(T).toFixed(0)} s)`); }
    for (const v of [3, 4.5, 5.6]) { const B = new Brood(0, 3, 0, free, rnd); let far = 0, close = 9; for (let k = 0; k < 130; k++) { B.step(dt, 0, -k * v / 30); if (k > 45) for (const c of B.line) { far = Math.max(far, Math.hypot(c.x, c.z + k * v / 30)); for (const o of B.line) if (o !== c) close = Math.min(close, Math.hypot(c.x - o.x, c.z - o.z)); } } ok(B.line.length >= 4 && far < 3.7 && close > 0.35, `at the heels of whoever goes at ${v} m/s, none inside another (${far.toFixed(1)}, ${close.toFixed(2)} m)`); }
    ok(R.walks.long < 45 && R.runs.long > 9, `it takes ${R.runs.long.toFixed(0)} to ${R.walks.long.toFixed(0)} s`); ok(nest(free, () => false, 0, 0, 0) === null, 'no lawn, no mother'); }
  let has = 0; for (const o of piles) if (goal(piles, free, o.x + 5, o.z + 5, 0, o)) has++; ok(has / piles.length > 0.6, `another heap to race to (${(has / piles.length).toFixed(2)})`);
  console.log('  encounters', JSON.stringify(R, (k, x) => (typeof x === 'number' ? +x.toFixed(1) : x)));
}

// up in the air: three pilots on the hoverboard after balloons and geese, over a town of blocks
{
  const { S: K, Trail, Flock, over, wrap } = await import('../src/play/sky-rules.js'); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, dt = 1 / 30, mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const roof = (x, z) => { const i = Math.floor(x / 60), j = Math.floor(z / 60), u = x - i * 60, v = z - j * 60; return u > 12 && u < 48 && v > 12 && v < 48 ? 10 + ((i * 7 + j * 13) % 5 + 5) % 5 * 4 + (((i * 31 + j * 17) % 11 + 11) % 11 === 0 ? 45 : 0) : 0; };
  const R = {}; for (const [name, v, react, turn] of [['good', 27, 0.15, 1.9], ['average', 19, 0.35, 1.5], ['slow', 14, 0.7, 1.1]]) {
    const pops = [], gold = [], joined = [], done = [], tjoin = []; let wall = 0, steep = 0;
    for (let k = 0; k < 60; k++) for (const what of ['trail', 'flock']) {
      const P = { x: rnd() * 900, y: 40 + rnd() * 30, z: rnd() * 900, vx: 0, vz: 0, a: rnd() * 6.28, vy: 0 }, move = () => { P.vx = Math.sin(P.a) * v; P.vz = -Math.cos(P.a) * v; }; P.y = Math.max(P.y, over(roof, P.x, P.z, P.x, P.z, 14)); move();
      const o = what === 'trail' ? new Trail(roof, P, rnd) : new Flock(roof, P, rnd); let late = null, lt = 0, got = 0, g = 0, j = 0, d = 0, t = 0;
      for (; t < 70 && !o.over && !(o.st === 'off'); t += dt) {
        const T = what === 'trail' ? o.list[0] : o.place; if (!T) break; if ((lt -= dt) <= 0) { lt = react; late = { x: T.x, y: T.y, z: T.z }; }
        if (what === 'flock' && o.st === 'in') { P.a += Math.sin(t * 0.8) * 0.4 * dt; } else { P.a += Math.max(-turn * dt, Math.min(turn * dt, wrap(Math.atan2(late.x - P.x, -(late.z - P.z)) - P.a))); const dy = late.y - P.y, want = dy > 3 ? 9 : dy < -3 ? -9 : 0; P.vy += Math.max(-16 * dt, Math.min(16 * dt, want - P.vy)); P.y += P.vy * dt; }
        move(); P.x += P.vx * dt; P.z += P.vz * dt; const e = o.step(dt, P); if (e === 'pop' || e === 'gold') got++; if (e === 'gold') g = 1; if (e === 'in') { j = 1; tjoin.push(t); } if (e === 'done') d = 1;
        if (what === 'trail') for (const q of o.list) if (!q.seen) { q.seen = 1; if (roof(q.x, q.z) > q.y - 6) wall++; const l = Math.hypot(q.x - P.x, q.z - P.z); if (Math.abs(q.y - P.y) / l > 0.62) steep++; }
      }
      if (what === 'trail') { pops.push(got); gold.push(g); } else { joined.push(j); done.push(d); }
    }
    const share = (a) => a.reduce((x, y) => x + y, 0) / a.length; R[name] = { pops: mid(pops), gold: share(gold), joined: share(joined), done: share(done), tjoin: mid(tjoin), steep }; ok(wall === 0, `${name}: no bunch hangs in a roof (${wall})`);
  }
  const { good: a, average: b, slow: c } = R; ok(b.gold > 0.8 && a.gold > 0.85, `most trails end in gold (${b.gold.toFixed(2)}, ${a.gold.toFixed(2)})`); ok(c.pops >= 3, `a slow pilot gets ${c.pops}`); ok(b.joined > 0.85 && c.joined > 0.7 && a.joined > 0.85, `the geese let you in (${a.joined.toFixed(2)}, ${b.joined.toFixed(2)}, ${c.joined.toFixed(2)})`); ok(b.done > 0.85 * b.joined, 'and you stay'); ok(b.tjoin > 2 && b.tjoin < 16, `after ${b.tjoin.toFixed(1)} s`);
  // nobody follows them: both go away by themselves
  for (const o of [new Trail(roof, { x: 0, y: 40, z: 0, vx: 0, vz: -15 }, rnd), new Flock(roof, { x: 0, y: 40, z: 0, vx: 0, vz: -15 }, rnd)]) { let t = 0; for (; t < 90 && !o.over; t += dt) o.step(dt, { x: 0, y: 40, z: t * 15, vx: 0, vz: 15 }); ok(o.over && t < 60, `left alone it is gone in ${t.toFixed(0)} s`); }
  { const T = new Trail(roof, { x: 30, y: 25, z: 30, vx: 30, vz: 0, suit: true }, rnd); ok(T.list.every((q) => q.y < 80 && q.y >= roof(q.x, q.z) + 4), 'in the suit they hang where you swing'); }
  console.log('  the air', JSON.stringify(R, (k, x) => (typeof x === 'number' ? +x.toFixed(2) : x)));
}

console.log(bad ? `play: ${bad} of ${n} FAILED` : `play: all ${n} checks pass`); process.exit(bad ? 1 : 0);
