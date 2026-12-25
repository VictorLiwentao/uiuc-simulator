// npm run signs: the signs over the games (src/signs/rules.js), in node with no browser. Every game has one sign, over its
// roof, clear of every other; each can be seen from at least two of the places people stand; and they are the right size,
// come and go where they should, and never show you their edge for long. (tools/signs/places.json: tools/signs/dump.mjs)
import fs from 'node:fs';
import { SIGNS, SIZE, HANG, FOLD, MARK, FAR, LABEL, APART, ROUND, SPIN, size, foot, shown, turn, wideOf, spotOf, anchor, standAt, news, clear } from '../src/signs/rules.js';
const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), D = JSON.parse(fs.readFileSync(new URL('./signs/places.json', import.meta.url))).games;
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const say = process.argv.includes('--log');

// ---- one sign for every game there is
const ids = [...src('fun/games.js').matchAll(/this\.add\(\{ id: '(\w+)'/g)].map(m => m[1]);
ok(ids.length >= 12, `games.js still lists its games as it did (${ids.length})`);
for (const id of ids) { ok(SIGNS[id], `${id}: a line in SIGNS`); ok(D.filter(m => m.id === id).length === 1, `${id}: exactly one sign, and places.json knows it (node tools/signs/dump.mjs)`); }
for (const id of Object.keys(SIGNS)) ok(ids.includes(id), `${id}: still a game`);
for (const [id, s] of Object.entries(SIGNS)) { ok(s.say.length >= 12 && s.say.length <= 36, `${id}: its promise fits on one line of a phone (${s.say.length})`); ok(!/[—–]/.test(s.say), `${id}: no dashes`); ok(['door', 'spot', 'pad', 'own'].includes(s.mark), `${id}: something shows the very place`); }

// ---- places.json is about the games as they are now
const at = (id) => D.find(m => m.id === id), known = (id, i, x, z) => { const a = at(id) && at(id).places[i]; ok(a && Math.hypot(a.spot[0] - x, a.spot[1] - z) < 0.2, `${id}: places.json knows where it starts (moved? node tools/signs/dump.mjs)`); };
const C = JSON.parse(fs.readFileSync(new URL('../workers/stats/src/courses.json', import.meta.url))).courses;
for (const mode of ['board', 'bike', 'suit']) { const pads = Object.values(C).filter(c => (c.mode || 'board') === mode).map(c => c.stand || c.pad); ok(at(mode).places.length === pads.length, `${mode}: every start pad`); for (const [x, z] of pads) ok(at(mode).places.some(a => Math.hypot(a.spot[0] - x, a.spot[1] - z) < 0.2), `${mode}: places.json knows the pad at ${x}, ${z}`); }
{ const { HOLES } = await import('../src/fun/disc-flight.js'); known('golf', 0, HOLES[0].tee[0] + 1, HOLES[0].tee[1] - 1); const t = src('tag/index.js').match(/PAD = \[([-\d.]+), ([-\d.]+)\]/); known('tag', 0, +t[1], +t[2]); }
for (const m of D) for (const a of m.places) { const [x, z] = anchor(m.id, a.spot); ok(Math.hypot(x - a.sign[0], z - a.sign[1]) < 0.3, `${m.id}: places.json was made with this place for its sign (node tools/signs/dump.mjs)`); ok(Math.hypot(x - a.spot[0], z - a.spot[1]) < FOLD[0], `${m.id}: hangs over the place it is about`); }

// ---- clear of each other, whichever pad is next, and over its own roof from any distance
for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) for (const a of D[i].places) for (const b of D[j].places) { const d = Math.hypot(a.sign[0] - b.sign[0], a.sign[1] - b.sign[1]); ok(d >= APART, `${D[i].id} and ${D[j].id}: ${APART} m apart (${d.toFixed(0)})`); }
for (const m of D) for (const a of m.places) for (let d = FOLD[0]; d < FAR.open[1]; d *= 1.15) ok(foot(d, a.roof, SIGNS[m.id].lift) >= a.roof + 2.5, `${m.id}: over its roof (${a.roof} m) from ${d.toFixed(0)} m`);
{ let p = 0, was = 0; for (let d = 10; d < 1500; d += 5) { const h = foot(d, 0, 0.165); ok(h >= p - 1e-9, `comes down as you come near, never up (${d} m)`); p = h; if (d > 60) ok(Math.abs(h - was) / 5 < 0.175, `and slowly (${d} m)`); was = h; } }

// ---- seen from where people stand
for (const m of D) for (const [k, a] of m.places.entries()) {
  const from = Object.entries(a.from).filter(([, L]) => L.some(([d, roofs, trees]) => shown(d) > 0.5 && foot(d, a.roof, SIGNS[m.id].lift) + size(d) * 0.56 > Math.max(roofs, trees))).map(([v]) => v);
  ok(from.length >= 2, `${m.id}${m.places.length > 1 ? ' pad ' + (k + 1) : ''}: seen from two of the common places (${from.join(', ') || 'none'})`);
  if (say) console.log(`   ${(m.id + (k || '')).padEnd(8)} ${from.join(', ')}`);
}

// ---- how big it looks. A picture 900 high takes in 55 degrees; a phone held upright 75 on about 840
const px = (d, fov, h) => size(d, wideOf(fov)) / 2.92 * 2.34 / d / (2 * Math.tan(fov * Math.PI / 360)) * h;   // (its badge, without the point below)
ok(px(400, 55, 900) > 20, `400 m away it is ${px(400, 55, 900).toFixed(0)} pixels wide on a laptop`); ok(px(400, 75, 844) * 2 > 32, `and ${(px(400, 75, 844) * 2).toFixed(0)} real ones on a phone`);
ok(px(1400, 55, 900) > 10, `a dot of light at the end of the campus (${px(1400, 55, 900).toFixed(0)})`);
for (let d = 5; d < 1500; d *= 1.1) { ok(size(d) / d <= SIZE.cap + 1e-9, `never in your face (${d.toFixed(0)} m)`); ok(size(d * 1.1) / (d * 1.1) <= size(d) / d + 1e-9, `never looks bigger further away (${d.toFixed(0)} m)`); }

// ---- comes and goes
ok(shown(FOLD[0]) === 0 && shown(20) === 0 && shown(0) === 0, 'gone when you are there'); ok(shown(FOLD[1]) === 1 && shown(400) === 1 && shown(1400) === 1, 'there from anywhere else'); ok(shown(2000) === 0, 'nothing beyond the campus');
ok(shown(300, 1) === 1 && shown(900, 1) === 0 && shown(900, 2) === 0, 'what is won calls only nearby'); ok(shown(900, 1, true) === 1, '... unless there is something new'); ok(MARK.in > FOLD[1], 'the sign at the door is there before the one above goes');
ok(LABEL.near > FOLD[0] && LABEL.far <= 500 && LABEL.keep > LABEL.aim, 'its name: 60 to 500 m, and it does not flicker');

// ---- it turns, but shows its face
for (let i = 0; i < 12; i++) { let edge = 0, spins = 0, was = turn(0, i), N = 0; for (let t = 0; t < 10 * ROUND; t += 0.05, N++) { const a = turn(t, i); if (Math.abs(Math.cos(a)) < 0.35) edge++; if (was - a > 5) spins++; ok(Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) < 0.35, `sign ${i}: no jump at ${t.toFixed(1)}`); was = a; } ok(edge / N < 0.08, `sign ${i}: its edge ${(edge / N * 100).toFixed(1)}% of the time`); ok(spins >= 9, `sign ${i}: goes round`); }
ok(SPIN < ROUND / 3, 'mostly at rest');

// ---- the standing sign finds a free place, or says there is none
{ const s = [10, 20]; ok(Math.hypot(...standAt(s, [0, 1], () => true).map((v, i) => v - s[i])) - MARK.r < 0.01, 'beside the start'); ok(Math.abs(standAt(s, [0, 1], () => true)[1] - 20) < 0.01, 'to the side of a door, not in the way in'); const only = standAt(s, null, (x, z) => x < 9 && z > 21); ok(only && only[0] < 9 && only[1] > 21, 'further round where the sides are taken'); ok(standAt(s, null, () => false) === null, 'none if there is no room'); }
ok(spotOf([[1, 2], [3, 4]])[0] === 1 && spotOf([]) === null, 'the best of several pads, or none');

// ---- a new world in the telescope is news until you have been there
{ const W = [{ id: 'a', need: 0 }, { id: 'b', need: 5 }, { id: 'c', need: 9 }]; ok(news(W, {}, 0) === null, 'nothing new for a new player'); ok(news(W, { a: {} }, 5).id === 'b', 'a world just opened'); ok(news(W, { a: {}, b: {} }, 8) === null, 'been there'); ok(news(W, { a: {}, b: {} }, 9).id === 'c', 'the next one'); }
// ---- the look at a sign goes over what is lower and stops at what is higher
{ const g0 = () => 0; ok(clear([0, 2, 0], [0, 40, -200], g0, (x, z) => (z < -90 && z > -110 ? 15 : 0)), 'over a low roof'); ok(!clear([0, 2, 0], [0, 40, -200], g0, (x, z) => (z < -90 && z > -110 ? 30 : 0)), 'not through a high one'); }
void HANG;
console.log(bad ? `signs check: ${bad} of ${n} FAILED` : `signs check passed (${n}): ${ids.length} games, ${D.reduce((a, m) => a + m.places.length, 0)} places`); process.exit(bad ? 1 : 0);
