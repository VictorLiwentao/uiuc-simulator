// npm run folk: the rules of the campus characters' requests, what people say, and that everybody stands free, checked in node
// with no browser. (What stands round them: tools/games/folk.json, written by tools/games/dump-folk.mjs when one of them moves.)
import fs from 'node:fs';
import * as R from '../src/folk/rules.js';
import * as F from '../src/folk/flock.js';
import { STUDENTS, WHEN, facts, pickLine } from '../src/folk/lines.js';
import { VOTES, NEED, canAsk } from '../src/folk/votes.js';
import { FOLK } from '../src/degree/classes.js';
import { Moves } from '../src/moves.js';
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } }, read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const part = (name, fn) => { const b = bad; fn(); console.log(`${bad > b ? 'x' : 'ok'} ${name}`); };
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

part('what people say', () => {
  const givers = [...new Set([...read('src/fun/quests.js').matchAll(/giver: '(\w+)'/g)].map(m => m[1]))], folk = FOLK.map(f => f[0]);
  for (const g of givers) { const L = STUDENTS[g]; ok(L && L.length >= 2, `${g}: two or more lines that depend on you or the day`); for (const l of L || []) { ok(WHEN[l.when], `${g}: "${l.when}" is something that can be true`); ok(l.t.length < 150, `${g}: short enough (${l.t.length})`); } }
  for (const id of [...givers, ...folk]) if (id !== 'mayor') ok(VOTES[id] && VOTES[id].length < 150, `${id}: has a line about the squirrel`); ok(!VOTES.mayor, 'he does not vote for himself');
  ok([...givers, ...folk].length - 1 >= NEED, 'enough people to ask'); ok(canAsk('wren', () => true, []) && !canAsk('wren', () => true, ['wren']) && !canAsk('wren', () => false, []) && !canAsk('mayor', () => true, []), 'only friends, and each once');
  // the special ones first, each once; then never the same twice running
  const list = ['a', 'b', { when: 'night', t: 'N' }, { when: 'gold', t: 'G' }], heard = new Set(), x = facts({ races: { quad: { medal: 'gold' } } }, { night: 1 }), said = Array.from({ length: 40 }, () => pickLine(list, x, heard, rnd));
  ok(['G', 'N'].every(t => said.slice(0, 2).includes(t)), 'what is true now is said first'); ok(said.every((t, i) => !i || t !== said[i - 1]), 'nobody says the same thing twice running'); ok(['a', 'b'].every(t => said.includes(t)), 'the old lines are still heard');
  const y = facts({}, {}), none = Array.from({ length: 20 }, () => pickLine(list, y, new Set(), rnd)); ok(none.every(t => t === 'a' || t === 'b'), 'nothing is said that is not true'); ok(Object.values(facts(undefined || {}, undefined)).every(v => !v || v === 1), 'an empty save is fine');
});
part('the statue', () => {
  const play = (every) => { const T = new R.Tickle(); let on = 0, t = 0, next = 0; for (; t < R.HOLD; t += 1 / 30) { if (t > next) { next += 2.2; on = Math.min(5, on + 1); } if (every && t % every < 1 / 30) on = 0; if (T.step(1 / 30, on) >= 1) return t; } return Infinity; };
  const idle = play(0), slow = play(9), good = play(5); ok(idle > 6 && idle < 20, `doing nothing loses, but not at once (${idle.toFixed(0)} s)`); ok(good === Infinity, 'clearing him every five seconds is enough'); ok(slow < 40 || slow === Infinity, 'plays out');
  ok(R.fright(5.5, false, false) > R.fright(1.4, false, false) && R.fright(5.5, true, false) > R.fright(5.5, false, false) && R.fright(0, false, false) < 1.2, 'running and jumping frighten more than strolling up');
  // the birds themselves (flock.js), against people of different sorts. Standing by him and stomping must not do it; running about must
  const ME = {}, W = {}, PERCH = [[0, 0], [0.45, 0.1], [0.6, 0.15], [0.3, 0.05], [-0.25, 0]].map(([x, z]) => ({ x, y: 2.5, z }));
  const hold = (who) => {
    const B = new F.Flock({ x: 0, z: 0 }, 12), T = new R.Tickle(), P = { x: 1.6, y: 0, z: 0.6, speed: 0, air: false, dive: false, gone: false }, S = { t: 0, tx: 1.6, tz: 0.6, aim: 0, jump: 0, stomp: 0 }; B.perch = PERCH;
    for (let t = 0; t < R.HOLD; t += 1 / 60) { S.t = t; F.swarm(t, W); B.bold = W.bold; who(B, P, S, 1 / 60); if (S.jump > 0) { S.jump -= 1 / 60; P.air = true; P.y = 0.8; if (S.jump <= 0) { P.air = false; P.y = 0; if (S.stomp) { S.stomp = 0; B.fuss(P.x, P.z, F.STOMP); } } } B.think(1 / 60, W.want, true, P); if (T.step(1 / 60, B.sitting()) >= 1) return t; } return Infinity; };
  const go = (P, x, z, v, dt) => { let dx = x - P.x, dz = z - P.z; const l = Math.hypot(dx, dz); if (l < 0.25) { P.speed = 0; return; } const r = Math.hypot(P.x, P.z); dx /= l; dz /= l; if (r < 1.3 && -(P.x * dx + P.z * dz) > 0) { const s = Math.sign(P.x * dz - P.z * dx) || 1, ox = -P.z / r * s, oz = P.x / r * s; dx = ox; dz = oz; } P.speed = v; P.x += dx * v * dt; P.z += dz * v * dt; };   // (round the plinth, not through it)
  // sees something new every `wait` s; goes for the bird that matters most (on him, else nearest to him), off by `wide` m
  const chaser = (wait, wide, v, stompAt) => (B, P, S, dt) => { if (S.jump > 0) return; if (S.t >= S.aim) { S.aim = S.t + wait * (0.8 + 0.4 * rnd()); let best = null, w = 1e9, near = 0; for (const b of B.B) { if (b.mode !== 'walk' && b.mode !== 'sit') continue; const k = b.mode === 'sit' ? Math.hypot(b.x - P.x, b.z - P.z) * 0.2 : Math.hypot(b.x, b.z) + 0.35 * Math.hypot(b.x - P.x, b.z - P.z); if (k < w) { w = k; best = b; } if (Math.hypot(b.x - P.x, b.z - P.z) < 5.5) near++; } if (best) { S.tx = best.x + (rnd() - 0.5) * wide; S.tz = best.z + (rnd() - 0.5) * wide; } if (stompAt && near >= stompAt && B.news(P.x, P.z) > 0.9) { S.jump = 0.75; S.stomp = 1; P.speed = 0; } } go(P, S.tx, S.tz, v, dt); };
  const N = 400, won = (who) => { let k = 0; for (let i = 0; i < N; i++) if (hold(who) === Infinity) k++; return k / N; }, pc = (x) => `${Math.round(x * 100)} %`;
  const still = won(() => {}), stomper = won((B, P, S) => { if (S.jump <= 0 && S.t >= S.aim) { S.aim = S.t + 2.6; S.jump = 0.75; S.stomp = 1; } }), hopper = won((B, P, S) => { if (S.jump <= 0) S.jump = 0.6; }), first = won(chaser(0.9, 1.6, 4.5, 0)), steady = won(chaser(0.5, 1, 6, 4)), able = won(chaser(0.3, 0.5, 7, 3));
  console.log(`  forty seconds without a tickle: standing still ${pc(still)}, stomping on one spot ${pc(stomper)}, hopping on one spot ${pc(hopper)}; a first-timer who runs about ${pc(first)}, steady ${pc(steady)}, good ${pc(able)}`);
  ok(still === 0, 'standing still loses'); ok(stomper < 0.1, `stomping on one spot loses (${pc(stomper)})`); ok(hopper < 0.1, `hopping on one spot loses (${pc(hopper)})`); ok(first > 0.7, `running at them is enough (${pc(first)})`); ok(steady > 0.9 && able > 0.97, 'and more so with a stomp now and then');
});
part('the leaf piles', () => {
  ok(R.PILES.length === 8, 'eight of them'); R.PILES.forEach((a, i) => R.PILES.forEach((b, j) => { if (j > i) ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > R.PILE_R * 2 + 1, `piles ${i + 1} and ${j + 1} can be taken one at a time`); }));
  ok(!R.bursts(0, 0, 'ground', 8) && !R.bursts(0, 0, 'jump', 8), 'walking and hopping do not count'); ok(['dive', 'slide', 'leap', 'stomp'].every(m => R.bursts(0.5, 0.2, m, 7)), 'diving, sliding, leaping and stomping do'); ok(!R.bursts(0.5, 3, 'dive', 7), 'not from far above');
});
part('the hat', () => {
  const P = R.PERCHES; ok(P.filter(p => p.roof).length >= 3, 'three roofs or more'); ok(P[P.length - 1].last && !P[P.length - 1].roof, 'it ends on the ground');
  for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); ok(d > 12 && d < 70, `hop ${i} is a hop (${d.toFixed(0)} m)`); }
  const c = new R.Chase(); let hops = 0; for (let k = 0; k < 20 && !c.at.last; k++) if (c.step(1 / 30, 1, 1) === 'hop') hops++; ok(hops === P.length - 1, 'it goes every time you get there'); ok(c.step(1 / 30, 1, 1) === 'head', 'and gives up at the last');
  const w = new R.Chase(); let t = 0; while (!w.at.last && t < 300) { w.step(1 / 30, 20, 15); t += 1 / 30; } ok(w.at.last && t < 120, `somebody who can only walk is not stuck (${t.toFixed(0)} s)`); const f = new R.Chase(); for (let k = 0; k < 9000; k++) f.step(1 / 30, 200, 200); ok(f.i === 0, 'it does not leave without you');
});
part('the balloons', () => {
  // a run, a jump at the first, and each pop throws you at the next: with the game's own moves (moves.js)
  const B = R.BALLOONS, dt = 1 / 60, run = (hold) => { const m = new Moves(); let z = B[0][2] - 4, x = B[0][0], y = 0, v = 0, i = 0, t = 0, down = false; const inp = { mag: 1, sprint: true, held: false, press: false, duck: false, duckPress: false };
    for (; t < 9 && i < 3; t += dt) { const A = B[i], d = A[2] - z; inp.mag = Math.abs(d) > 0.3 ? 1 : 0; inp.press = !down && i === 0 && d < 1.8; if (inp.press) down = true; inp.held = down && hold; v = m.step(dt, inp, { ground: y <= 0 && m.vy <= 0, speed: v, wall: null, ledge: null }); z += Math.sign(d) * Math.abs(v) * dt; y = Math.max(0, y + m.vy * dt); x += (A[0] - x) * Math.min(1, dt * 4); if (y <= 0 && i > 0 && m.vy <= 0) return i; if (R.pops(A[0] - x, A[1] - y, A[2] - z)) { i++; m.launch(R.POP_UP, 2); } } return i; };
  ok(run(true) === 3, `one jump can take all three (${run(true)})`); ok(!R.pops(0, B[0][1], 0), 'the first cannot be reached standing under it'); ok(R.pops(0, B[0][1] - 0.9, 0), '... but with a plain jump'); ok(R.SPARE > 8, 'time enough to do it from a hoverboard');
});
part('everybody stands free', () => {
  const D = JSON.parse(read('tools/games/folk.json')).at, by = new Map(D.map(d => [d.id, d])), rule = JSON.parse('{"who":{"tree":2.2,"wall":0.9,"road":3,"pad":6,"who":6},"pile":{"tree":1.6,"wall":1.3,"road":3,"pad":4,"who":2.2},"balloon":{"tree":2.5,"wall":0.8,"road":3,"pad":4,"who":4}}');
  const want = [...R.PILES.map((q, i) => ['pile ' + (i + 1), q[0], q[1]]), ...R.BALLOONS.map((q, i) => ['balloon ' + (i + 1), q[0], q[2]]), ...R.PERCHES.map((q, i) => ['hat ' + (i + 1), q.x, q.z])];
  for (const [id, x, z] of want) { const d = by.get(id); ok(d && Math.hypot(d.x - x, d.z - z) < 0.05, `${id}: tools/games/folk.json knows this place (moved? node tools/games/dump-folk.mjs)`); }
  for (const id of ['statue', 'gus', 'quill', 'kernel', 'mayor']) ok(by.get('who ' + id), `${id} is in tools/games/folk.json`);
  for (const d of D) { const r = d.id === 'who mayor' ? { ...rule.who, wall: 0.5 } : rule[d.id.split(' ')[0]];   // (his intern stands beside his own soapbox)
    if (r) for (const k in r) ok(d[k] >= r[k], `${d.id}: ${d[k]} m to the nearest ${k === 'wall' ? 'solid thing' : k === 'who' ? 'other person' : k === 'pad' ? 'race pad or ring' : k} (at least ${r[k]})`); }
  R.PERCHES.forEach((p, i) => { const d = by.get('hat ' + (i + 1)); if (d && p.roof) ok(d.top > 8, `hat ${i + 1}: there is a roof there (${d.top} m)`); if (d && p.on === 'lamp') ok(d.lamp < 2.5, `hat ${i + 1}: there is a lamp post there (${d.lamp} m off; the hat finds its top)`); if (d && p.last) ok(d.wall > 0.8, `hat ${i + 1}: free ground`); });
});
part('no name is both a function and a value', () => {
  // (a value set on the shared body, npc.js, hides a function of the same name in a class built on it: that broke Bram once)
  const files = ['src/fun/npc.js', ...fs.readdirSync(new URL('../src/folk/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => 'src/folk/' + f), 'src/orient/june.js'], people = files.filter(f => f === 'src/fun/npc.js' || /extends (NPC|Folk|Person)\b/.test(read(f)));
  const fns = new Map(), vals = new Map(); for (const f of people) for (const c of read(f).split(/^(?=(?:export )?(?:default )?class )/m).filter(c => /class NPC\b|extends (NPC|Folk|Person)\b/.test(c.split('\n')[0]))) {
    for (const m of c.matchAll(/^  (?:get |set )?([a-z]\w*)\([^\n]*\) \{/gm)) if (!/^(if|for|while|switch|constructor)$/.test(m[1])) fns.set(m[1] + ' ' + f, [m[1], f]); for (const m of c.matchAll(/\bthis\.(\w+) = /g)) vals.set(m[1] + ' ' + f, [m[1], f]); }
  ok(people.length >= 3 && fns.size > 8, `the classes are found (${people.length} files, ${fns.size} functions)`); const base = (f) => f.endsWith('/npc.js') ? 0 : /person|folk2-npc/.test(f) ? 1 : 2, kin = (a, b) => a === b || !base(a) || !base(b) || (base(a) !== base(b) && !/orient/.test(a + b));   // (one built on the other)
  for (const [k, f] of fns.values()) for (const [v, h] of vals.values()) if (k === v) ok(!kin(f, h), `${k}: a function in ${f} and a value in ${h}`);
});
console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} hold`); process.exit(bad ? 1 : 0);
