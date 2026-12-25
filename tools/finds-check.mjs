// npm run finds: the squirrel stashes and the lines of acorns keep their rules. In node, no browser: 120 stashes, ids that
// never change, apart from each other, dense where people are, each standing on something, in no wall, off the traffic,
// with room to stand beside it; the lines whole, close enough together, clear of walls, worth what they should be.
//   With a dumped campus at hand (tools/finds/dump.mjs, FINDS_CAMPUS=file) also: the way there on foot for the easy ones, and
//   robots flying every line of the suit (80 in 100 at least). tools/finds/ingame.mjs plays them all in the real game.
import fs from 'node:fs';
import { build, load, CAMPUS } from './finds/campus.mjs';
import { clear, stand, walk, under, road, TRAFFIC, TAKE as REACH } from './finds/reach.mjs';
import { AREAS as PLAN, areaOf } from './finds/areas.mjs';
import { AREAS, STASHES, SIGNATURE } from '../src/finds/stashes.js';
import { LINES } from '../src/finds/lines.js';
import { KINDS, WORTH, TAKE, LINE, hint, count, byArea, glint, phase, fade, SEE, lineWorth, note, Run, touches } from '../src/finds/rules.js';
import { STASHES as TOTAL } from '../src/degree/classes.js';
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const A = JSON.parse(fs.readFileSync(new URL('./finds/around.json', import.meta.url))), size = (f) => fs.statSync(new URL('../src/finds/' + f, import.meta.url)).size, nm = (s) => `stash ${s.id} (${AREAS[s.area].name}, ${s.kind} at ${s.x} ${s.y} ${s.z})`;

// ---- how many, where
ok(STASHES.length === 120 && TOTAL === 120, `120 stashes (${STASHES.length}, the degree counts ${TOTAL})`); ok(new Set(STASHES.map(s => s.id)).size === 120, 'every id once'); ok(STASHES.every(s => Number.isInteger(s.id) && s.id >= 1 && s.id <= 200), 'ids are small whole numbers');
ok(size('stashes.js') + size('lines.js') < 12 * 1024, `the data is under 12 KB (${((size('stashes.js') + size('lines.js')) / 1024).toFixed(1)})`);
{ let least = 1e9, who = ''; STASHES.forEach((s, i) => STASHES.slice(i + 1).forEach(q => { const d = Math.hypot(s.x - q.x, s.z - q.z); if (d < least) { least = d; who = `${s.id} and ${q.id}`; } })); ok(least >= 25, `25 m apart (${least.toFixed(1)}: ${who})`); }
const lv = [0, 0, 0]; for (const s of STASHES) { ok(KINDS[s.kind], `${nm(s)}: a kind there is`); lv[KINDS[s.kind].level]++; ok(areaOf(s.x, s.z) === s.area, `${nm(s)}: in its part of campus`); } ok(lv.every(v => v >= 34 && v <= 46), `about a third of each sort (${lv})`);
ok(AREAS.length === PLAN.length && AREAS.every((a, i) => a.name === PLAN[i].name && STASHES.filter(s => s.area === i).length === PLAN[i].n), 'as many in every part of campus as planned'); ok(Object.keys(SIGNATURE).length >= 22, `the signature ones (${Object.keys(SIGNATURE).length})`);
for (const [id, s] of Object.entries(SIGNATURE)) { ok(STASHES.some(q => q.id === +id), `signature ${id} is a stash`); ok(s.name.length < 34 && s.text.length < 110 && !/[—–]/.test(s.name + s.text), `${s.name}: short enough to read`); }
// ---- each one: on something, in nothing, beside a place to stand
for (const s of STASHES) {
  const c = A.stashes[s.id]; if (!c) { ok(false, `${nm(s)}: its surroundings (run tools/finds/around.mjs)`); continue; } const W = build(c), f = under(W, s.x, s.z, s.y + 0.3);
  ok(Math.abs(f - s.y) < 0.35, `${nm(s)}: stands on something (${f.toFixed(2)} under it)`); ok(clear(W, s.x, s.z, f) || stand(W, s.x, s.z, s.y), `${nm(s)}: not inside a wall`); ok(!!stand(W, s.x, s.z, s.y), `${nm(s)}: a place to stand in reach of it`);
  if (s.y < 2) ok(!TRAFFIC.has(road(W, s.x, s.z)), `${nm(s)}: off the traffic`); W.trees.x.forEach((x, i) => ok(Math.hypot(x - s.x, W.trees.z[i] - s.z) > 0.8 || s.y > 3, `${nm(s)}: not in a tree`));
}
// ---- the rules themselves
ok(TAKE.r === REACH.r && TAKE.up === REACH.up && TAKE.down === REACH.down, 'the tools reach as far as the game does'); ok(WORTH.every(w => w >= 15 && w <= 25), 'a stash is worth 15 to 25');
for (const s of STASHES) { const h = hint(s), d = Math.hypot(h.x - s.x, h.z - s.z); ok(d >= 9.5 && d <= 15 && h.y === s.y, `${nm(s)}: the compass points near it, not at it (${d.toFixed(1)} m)`); }
{ const got = Object.fromEntries(STASHES.slice(0, 7).map(s => [s.id, 1])); got[999] = 1; ok(count(got) === 7 && [...byArea(got).values()].reduce((a, c) => a + c[0], 0) === 7 && [...byArea({}).values()].reduce((a, c) => a + c[1], 0) === 120, 'counting'); }
{ let most = 0; for (const s of STASHES) for (let t = 0; t < 34; t += 0.4) { let k = 0; for (const q of STASHES) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (glint(phase(q.id, t)) * fade(d) > 0.3) k++; } most = Math.max(most, k); } ok(most <= 6 && fade(SEE.far) === 0, `never a field of lamps: ${most} glints at once at most`); }
// ---- the lines
ok(LINES.length >= 12 && LINES.length <= 16, `about 14 lines (${LINES.length})`); ok(new Set(LINES.map(l => l.id)).size === LINES.length, 'every line once');
for (const l of LINES) {
  const k = l.p.length / 3, p = l.p.map(v => v / 10); ok(Number.isInteger(k) && k >= 10 && k <= 24, `${l.id}: 10 to 24 acorns (${k})`); ok(LINE.reach[l.how], `${l.id}: a way to follow it`); ok(l.name.length < 30, `${l.id}: a short name`);
  let far = 0; for (let i = 1; i < k; i++) far = Math.max(far, Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1])); ok(far <= (l.how === 'suit' ? 20 : 9), `${l.id}: close enough together (${far.toFixed(1)} m)`);
  for (let i = 0; i < k; i++) { const c = A.lines[l.id] && A.lines[l.id][i]; if (!c) { ok(false, `${l.id}: its surroundings`); break; } const W = build(c), [x, y, z] = p.slice(i * 3), y0 = Math.max(0, y - 0.6); ok(y > 0.7, `${l.id} ${i}: over the ground`); ok(!W.sky.push(x, z, 0.3, y0, y + 0.5) && !(W.C.resolve(x, z, 0.3, y0)[2]), `${l.id} ${i}: in no wall`); }
  ok(lineWorth(k, k) >= 25 && lineWorth(k, k) <= 40 && lineWorth(0, k) === 0 && lineWorth(1, k) <= 3, `${l.id}: worth 25 to 40 (${lineWorth(k, k)})`); for (let i = 1; i < k; i++) ok(note(i, k) > note(i - 1, k), `${l.id}: every note above the last`); ok(note(k - 1, k) === 96, `${l.id}: ends on the same bright note`);
}
// ---- lines that cross: somebody who keeps to one has all of it, whatever else is touched on the way, and the other line is still there
{
  const all = LINES.map(l => ({ l, p: l.p.map(v => v / 10), n: l.p.length / 3 })); let met = 0;
  for (const a of all) for (const [fps, speed, ox, oy, oz] of [[60, 12, 0, 0, 0], [30, 24, 0.5, 0, 0.5], [144, 9, -0.5, 0, -0.5], [60, 14, 0.4, -0.7, 0], [60, 14, -0.4, -0.7, 0], [60, 10, 0, -0.7, 0.4], [60, 10, 0, -0.7, -0.4]]) for (const back of [false, true]) {   // (how far beside it: shares of the reach)
    const R = LINE.reach[a.l.how];
    const runs = all.map(o => new Run(o.n)), gone = all.map(o => new Uint8Array(o.n)), over = []; let q = null, t = 0; const dt = 1 / fps, at = (i) => { const j = (back ? a.n - 1 - i : i) * 3; return [a.p[j], a.p[j + 1], a.p[j + 2]]; };
    const step = (x0, y0, z0) => { const x = x0 + ox * R, y = Math.max(1, y0 + oy * R), z = z0 + oz * R; const v = q ? [q[0] - x, q[1] - y, q[2] - z] : [0, 0, 0]; all.forEach((o, k) => { const reach = LINE.reach[o.l.how]; for (let i = 0; i < o.n; i++) if (!gone[k][i] && touches(o.p[i * 3] - x, o.p[i * 3 + 1] - y, o.p[i * 3 + 2] - z, ...v, reach)) { gone[k][i] = 1; runs[k].take(i); } }); runs.forEach((r, k) => { if (r.step(dt)) over.push([k, r.got, t]); }); q = [x, y, z]; t += dt; };
    for (let i = 1; i < a.n; i++) { const A0 = at(i - 1), B0 = at(i), d = Math.hypot(...A0.map((v, j) => B0[j] - v)), m = Math.ceil(d / speed * fps); for (let j = 0; j < m; j++) step(A0[0] + (B0[0] - A0[0]) * j / m, A0[1] + (B0[1] - A0[1]) * j / m, A0[2] + (B0[2] - A0[2]) * j / m); } step(...at(a.n - 1)); for (let i = 0; i < 6 * fps; i++) step(...at(a.n - 1));
    const mine = over.filter(([k]) => all[k] === a), rest = over.filter(([k]) => all[k] !== a); met += rest.length; ok(mine.length === 1 && mine[0][1] === a.n, `${a.l.id}: one run, all ${a.n} (${mine.map(m => m[1])})`); for (const [k, got] of rest) ok(got < LINE.few, `${a.l.id} crosses ${all[k].l.id}: ${got} touched, so that line stays`);
  }
  ok(met > 0, 'some lines do cross'); console.log(`  lines that cross: ${met} meetings, none ends a run`);
}
// ---- with the whole campus: the ways there, and the robots
if (fs.existsSync(CAMPUS)) {
  const { fly } = await import('./finds/robot.mjs'), W = load(); let on = 0;
  for (const s of STASHES) { if (KINDS[s.kind].level === 0) { on++; ok(walk(W, s.x, s.z, s.y, 26), `${nm(s)}: a way there on foot`); } ok(!!stand(W, s.x, s.z, s.y), `${nm(s)}: as the whole campus has it`); }
  for (const l of LINES) { if (l.how !== 'suit') continue; const line = l.p.map(v => v / 10), k = line.length / 3, r = []; for (const fps of [30, 60, 144]) for (const go of [0.28, 0.35, 0.45]) for (const late of [0, 0.06]) for (const off of [-1, 0.5]) r.push(fly(W, { from: l.from, way: [l.to], line, how: l.dive ? 'dive' : 'swing', dive: l.dive, fps, go, late, off, hop: off < 0 ? 5 : 7, run: off < 0 ? 5 : 9, secs: k * 0.45 + 6 }).got / k); r.sort((a, b) => a - b); const mean = r.reduce((a, b) => a + b) / r.length; ok(mean >= LINE.whole && r[0] >= 0.4, `${l.id}: robots take 80 in 100 (${(mean * 100).toFixed(0)}, the clumsiest ${(r[0] * 100).toFixed(0)})`); console.log(`  ${l.id.padEnd(9)} robots take ${(mean * 100).toFixed(0)} in 100, the clumsiest ${(r[0] * 100).toFixed(0)}`); }
  console.log(`  with the whole campus: ${on} ways on foot, ${LINES.filter(l => l.how === 'suit').length} lines flown`);
} else console.log('  (no dumped campus: the ways on foot and the robots are left out; see tools/finds/dump.mjs)');
console.log(bad ? `finds check: ${bad} of ${n} FAILED` : `finds check passed (${n}): ${STASHES.length} stashes (${lv.join(', ')}), ${Object.keys(SIGNATURE).length} with a name, ${LINES.length} lines`); process.exit(bad ? 1 : 0);
