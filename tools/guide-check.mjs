// npm run guide: the rules of Orientation (src/orient/rules.js) held in node: the steps in order, every way a step can be
// done, old saves, and where June and the first roof may be. The whole of it in the real game: tools/guide-play.mjs.
import { STEPS, V, stepDone, allDone, fact, migrate, juneSpot, roofScore, ROOF, WIDE, MEET } from '../src/orient/rules.js';
let bad = 0, n = 0; const ok = (v, what) => { n++; if (!v) { bad++; console.log('BAD', what); } };
const eq = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
// play it: facts come in some order, the step moves on as far as they carry it
const play = (seq) => { const f = {}; let i = 0; const at = []; for (const k of seq) { f[k] = 1; while (i < STEPS.length && stepDone(i, f)) i++; at.push(i); } return at; };
eq(play(['met', 'suit', 'roof', 'won', 'glass']), [1, 2, 3, 4, 5], 'the way it is meant');
eq(play(['suit', 'met', 'roof', 'won', 'glass']), [0, 2, 3, 4, 5], 'the suit on before June');
eq(play(['roof', 'won', 'glass']), [3, 4, 5], 'straight up a roof');
eq(play(['met', 'suit', 'swung', 'roof', 'won', 'glass']), [1, 2, 2, 3, 4, 5], 'a swing on the way is no step of its own');
eq(play(['won', 'suit', 'roof', 'glass']), [1, 2, 4, 5], 'a game before anything else');
eq(play(['glass', 'suit', 'roof']), [1, 2, 5], 'the telescope first');
ok(!allDone({ met: 1, suit: 1, won: 1, glass: 1 }) && allDone({ roof: 1, glass: 1 }), 'done only with a roof');
ok(!stepDone(STEPS.length, { glass: 1 }) && STEPS.length === 5, 'five steps: the stats worker counts them by number');
// what counts
for (const [ev, d, want] of [['wall', { what: 'start' }, null], ['wall', { what: 'done', t: 300 }, 'won'], ['race', { phase: 'start' }, null], ['race', { phase: 'finish', medal: null }, 'won'], ['race', { phase: 'quit' }, null],
  ['golf', { phase: 'hole' }, 'won'], ['tag', { phase: 'end', place: 1 }, 'won'], ['tag', { phase: 'end', place: 3 }, null], ['tower', { phase: 'start' }, null], ['tower', { phase: 'done', rows: 2 }, 'won'], ['chime', { song: 'x' }, 'won'],
  ['class', { id: 'g:ball' }, 'won'], ['class', { id: 'place10' }, null], ['planet', { level: 'w-quad', what: 'start' }, null], ['planet', { level: 'w-quad', what: 'piece', id: 'morning' }, 'glass'], ['planet', { level: 'quad', what: 'done' }, 'glass'], ['wall', undefined, null], ['air', { mode: 'roof' }, null]]) eq(fact(ev, d), want, `${ev} ${JSON.stringify(d)}`);
// saves
eq(migrate(null).st, undefined, 'no save'); eq(migrate('x').st, undefined, 'a broken save'); eq(migrate({ offered: true }).offered, true, 'the offer was made');
for (const st of ['done', 'skip']) { const s = migrate({ st, step: 5, dest: 'Memorial Stadium' }); eq([s.st, s.v], [st, V], `an old ${st} save`); eq(migrate(s), s, `an old ${st} save, read again`); }
for (const [from, to] of [[0, 0], [1, 1], [2, 2], [3, 3], [4, 3], [5, 3], [99, 3], [-1, 0]]) { const s = migrate({ st: 'run', step: from }); eq(s.step, to, `the old step ${from + 1}`); ok(!stepDone(s.step, s.f) && (!to || stepDone(to - 1, s.f)), `the old step ${from + 1}: its step is open, the ones before it are done`); }
eq(migrate({ v: V, st: 'run', step: 4, f: { won: 1 } }), { v: V, st: 'run', step: 4, f: { won: 1 } }, 'a save of today'); eq(migrate({ v: V, st: 'run', step: 5, f: { glass: 1 } }).step, 5, 'a reload just before the send-off');
// June: straight ahead on open ground, past a wall, behind you when that is all there is, and nowhere in a sealed box
const open = { can: () => true, under: () => 0, clear: () => true }, P = { x: 100, z: -50 };
{ const s = juneSpot(P, 0, open); ok(Math.abs(s.x - 100) < 0.01 && Math.abs(s.z + 50 + MEET) < 0.01 && MEET <= 8, 'a few steps straight ahead'); }
{ const s = juneSpot(P, Math.PI / 2, open); ok(s.x > 99 + MEET, 'ahead when facing east'); }
{ const s = juneSpot(P, 0, { ...open, can: (x, z) => z > -55 }); ok(s && s.z > -55 && Math.abs(s.off) <= 72, 'a wall ahead: to the side of it'); }
{ const s = juneSpot(P, 0, { ...open, can: (x, z) => z > -48 }); ok(s && Math.abs(s.off) > 90, 'only free behind you'); }
{ const s = juneSpot(P, 0, { ...open, under: (x) => (x > 101 && x < 104 ? 0 : 5) }); ok(s.x > 101 && s.x < 104, 'on the walk rather than the grass'); }
ok(juneSpot(P, 0, { ...open, can: () => false }) === null, 'nowhere to stand');
// roofs
const R = { h: 13, d: 42, off: 0, seen: true, foot: true, flat: 0 };
ok(roofScore(R) > 95, 'the ideal roof'); ok(roofScore({ ...R, foot: false }) < 0 && roofScore({ ...R, flat: 2 }) < 0 && roofScore({ ...R, h: ROOF.hi + 1 }) < 0 && roofScore({ ...R, d: 5 }) < 0, 'no roof you cannot use');
ok(roofScore({ ...R, d: 90 }) > roofScore({ ...R, seen: false }), 'one in sight rather than one behind a house');
ok(roofScore({ ...R, d: 300 }) < 0 && roofScore({ ...R, d: 300 }, WIDE) > 0 && roofScore({ ...R, h: 5 }, WIDE) > 0, 'a wider look where nothing is near');
if (bad) { console.error(`GUIDE CHECK FAILED: ${bad} of ${n}`); process.exit(1); } console.log(`guide check passed: ${n} rules`);
