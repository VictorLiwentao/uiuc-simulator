// npm run commence: Commencement adds up. In node, no browser: every chair and every person stands clear of the trees, lamps and
// the cannon; the aisle is free; the running time is what it should be; every line fits its place and is written the house way.
import * as P from '../src/commence/plan.js';
import { CLASSES, BY, FOLK } from '../src/degree/classes.js';
import { readFileSync } from 'node:fs';
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), inLane = (o, r) => Math.abs(o.x - P.AX) < P.LANE.half + r && o.z > P.LANE.z0 - 3 && o.z < P.LANE.z1;
for (const low of [false, true]) {
  const S = P.seats(low), F = P.families(low), at = low ? 'low' : 'high';
  ok(S.filter(s => s.who).length >= (low ? 170 : 230), `${at}: a few hundred graduates (${S.filter(s => s.who).length})`); ok(S.filter(s => s.mine).length === 1, `${at}: one chair is yours`);
  ok(F.length >= (low ? 28 : 50), `${at}: families came (${F.length})`);
  for (const s of S) { ok(P.clear(s.x, s.z, 0.3), `${at}: chair ${s.row}/${s.col} is clear`); ok(!inLane(s, 0.3), `${at}: chair ${s.row}/${s.col} leaves the aisle free`); }
  for (const f of F) { ok(P.clear(f.x, f.z, 0.35), `${at}: a relative at ${f.x.toFixed(1)}, ${f.z.toFixed(1)} is clear`); ok(!inLane(f, 0.3), `${at}: a relative leaves the aisle free`); ok(S.every(s => far(s, f) > 0.55), `${at}: nobody stands on a chair (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`); }
}
for (let k = 0; k <= 24; k++) {
  const { friends, empty } = P.placeFriends(k), all = [...friends, ...empty];
  ok(friends.length === Math.min(k, P.MOST), `${k} friends: ${friends.length} places`); ok(all.length >= P.SPOTS && (k >= P.SPOTS || empty.length === P.SPOTS - k), `${k} friends: the squirrels take the rest`);
  for (const o of all) { ok(P.clear(o.x, o.z, 0.3), `${k}: a place in the aisle at ${o.z.toFixed(1)} is clear`); ok(Math.abs(o.x - P.AX) > P.LANE.half + 0.35, 'and out of your way'); }
  for (const s of [-1, 1]) { const L = all.filter(o => o.side === s).sort((a, b) => a.z - b.z); for (let i = 1; i < L.length; i++) ok(L[i].z - L[i - 1].z > 1.2, `${k}: room between two of them`); }
}
// the stage: steps one can climb, clear of what stands there
{ let h = 0; for (const [a, b, t] of [...P.STAGE.steps, [P.STAGE.z0, P.STAGE.z1, P.STAGE.h]]) { ok(t - h <= 0.35 && t > 0.3, `a step of ${(t - h).toFixed(2)} m can be climbed`); ok(b > a, 'steps go up the right way'); h = t; } }
ok(P.OBSTACLES.every(([x, z, r]) => !r || x + r < P.STAGE.x0 || x - r > P.STAGE.x1 || z + r < P.STAGE.z0 || z - r > P.STAGE.z1 - 0.5), 'nothing stands in the stage');
ok(P.clear(P.PLAQUE.x, P.PLAQUE.z, 0.4), 'the brick has its place');
for (const o of [P.MARK, P.DEAN.lectern, P.DEAN.hand, ...P.faculty()]) ok(o.x > P.STAGE.x0 && o.x < P.STAGE.x1 && o.z > P.STAGE.z0 && o.z < P.STAGE.z1, 'everyone on the stage is on the stage');
{ const H = Object.values(P.HOUR); ok(H.every((h, i) => !i || h > H[i - 1]), 'the evening only goes forward'); }
// the words
const words = (s, most, what) => { ok(typeof s === 'string' && s.length > 5 && s.length <= most, `${what}: ${s && s.length} letters, ${most} at most: ${s}`); ok(!/[\u2014\u2013]/.test(s), `${what}: no long dashes`); ok(!/Siebel CS|undefined|NaN|null/.test(s), `${what}: ${s}`); };
const ids = CLASSES.map(c => c.id), sets = [[], ['orient'], ids.filter(i => i.startsWith('g')), ids.filter(i => i.startsWith('q:')), ids];
for (const [id] of P.SILLY) { ok(BY[id], `the silly class ${id} is in the catalogue`); sets.push([id]); }
let lo = 1e9, hi = 0;
for (const got of sets) for (const people of [[], ['Wren'], ['Wren', 'Theo'], Array(9).fill('Zip'), Array(22).fill('Zip')]) for (const days of [null, 0, 1, 12, 400, 2000]) for (const games of [0, 1, 11]) {
  const L = P.speech({ hours: 120 + games, games, worlds: games ? 4 : 0, places: 20, people, days, silly: P.silliest(new Set(got), BY) }), t = P.total(L); lo = Math.min(lo, t); hi = Math.max(hi, t);
  ok(L.length >= 3 && L.length <= 4, 'three or four parts to the speech'); for (const l of L) words(l, 215, 'the speech');
}
ok(lo >= 85 && hi <= 150, `90 seconds to two and a half minutes (${lo.toFixed(0)} to ${hi.toFixed(0)} s)`);
const quests = [...readFileSync(new URL('../src/fun/quests.js', import.meta.url), 'utf8').matchAll(/^  (\w+): +\{ name: '/gm)].map(m => m[1]);
ok(quests.length >= 12, `the students are found (${quests.length})`);
for (const id of [...quests, ...FOLK.map(f => f[0])]) { ok(P.CHEERS[id], `${id} has a line of their own`); words(P.cheer(id, 'X'), 72, id); }
for (let i = 0; i < 8; i++) words(P.cheer('somebody', 'The Man Who Won\'t Move', null, i), 80, 'anyone new');
for (const q of P.SQUEAKS) words(q, 60, 'a squirrel'); words(P.GRAD_NOTE, 160, 'the note');
console.log(bad ? `commence check: ${bad} of ${n} FAILED` : `commence check passed (${n}): ${P.seats().length} chairs, ${P.families().length} relatives, ${lo.toFixed(0)} to ${hi.toFixed(0)} s`); process.exit(bad ? 1 : 0);
