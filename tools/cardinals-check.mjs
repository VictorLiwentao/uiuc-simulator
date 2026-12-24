// npm run cardinals: the cardinals without a browser. The rules a bird goes by (src/cardinals/rules.js) with players who
// stand, wander off, come back, stop and start; the ways and roofs (routes.js) as data; and, where the dumped campus is at
// hand (tools/finds/dump.mjs), robots with quick and slow hands flying the real suit after every bird: each must reach the
// roof, and most of the feathers must be there for the taking.
import fs from 'node:fs';
import { RULE, PAY, Chase, track, along, feathersOf, note } from '../src/cardinals/rules.js';
import { ROUTES } from '../src/cardinals/routes.js';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('FAIL ' + m); } }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
ok(ROUTES.length === 10, 'ten cardinals'); for (const k of ['id', 'bird', 'place']) ok(new Set(ROUTES.map(r => r[k])).size === ROUTES.length, `every ${k} once`);
for (const r of ROUTES) {
  const T = track(r.p), F = feathersOf(T), a = [0, 0, 0], b = [0, 0, 0]; ok(T.len > 330 && T.len < 700, `${r.id}: ${T.len.toFixed(0)} m long`); ok(F.length >= 28 && F.length <= 64, `${r.id}: ${F.length} feathers`);
  along(T, 0, a); ok(a[1] < 1 && Math.hypot(a[0] - r.from[0] / 10, a[2] - r.from[2] / 10) < 8, `${r.id}: lives on the ground, by where the robots start`); along(T, T.len, b); ok(dist(b, r.roost.map(v => v / 10)) < 1, `${r.id}: ends on its roof`); ok(r.roost[1] > 90, `${r.id}: a roof worth the name`);
  let low = 9, jump = 0; for (let s = 1; s < T.len; s++) { along(T, s, b); if (s > 25) low = Math.min(low, b[1]); jump = Math.max(jump, dist(a, b)); a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; } ok(low > 1, `${r.id}: never into the ground (${low.toFixed(2)})`); ok(jump < 9, `${r.id}: no jumps (${jump.toFixed(1)})`);
  for (const q of ROUTES) if (q !== r) ok(Math.hypot(q.p[0] - r.p[0], q.p[2] - r.p[2]) > 400, `${r.id} and ${q.id} live apart`);
  // a player gliding along its way at v m/s: never outrun, never lost, every feather had
  for (const v of [6, 12, 20, 30, 40]) { const c = new Chase(r); let s = -8, t = 0, near = 1e9, far = 0; const p = [0, 0, 0]; while (c.state !== 'caught' && t < 200) { const dt = 1 / 60; t += dt; s += v * dt; along(c.T, Math.max(0, Math.min(c.T.len, s)), p); c.update(dt, p[0], p[1], p[2], true); if (c.state === 'fly' && c.t > 2.5 && c.s < c.T.len - 25) { near = Math.min(near, c.s - s); far = Math.max(far, c.s - s); } }
    ok(c.state === 'caught', `${r.id} at ${v} m/s: caught`); ok(near > 5, `${r.id} at ${v} m/s: ahead of you (${near.toFixed(1)} m)`); ok(far < RULE.wait + 2, `${r.id} at ${v} m/s: in sight (${far.toFixed(1)} m)`); ok(c.whole, `${r.id} at ${v} m/s: every feather (${c.got} of ${c.F.length})`); }
  // without the suit it stays put; someone who stops is waited for, and it goes on; someone who leaves finds it home again
  const c = new Chase(r), p = [0, 0, 0]; along(c.T, 0, p); for (let i = 0; i < 200; i++) c.update(1 / 60, p[0] + 2, 1, p[2], false); ok(c.state === 'sit', `${r.id}: sits without the suit`);
  c.update(1 / 60, p[0] + 2, 1, p[2], true); ok(c.state === 'fly', `${r.id}: off it goes`); let w = 0; for (let i = 0; i < 60 * 20; i++) if (c.update(1 / 60, p[0] + 2, 1, p[2], true) === 'wait') w++; ok(c.state === 'wait' && w === 1 && c.s < RULE.wait + 25, `${r.id}: waits for you (${c.state} ${c.s.toFixed(0)} m)`);
  let went = false; for (let s = 0; s < 60 && !went; s += 0.3) { along(c.T, s, p); if (c.update(1 / 60, p[0], p[1], p[2], true) === 'on') went = true; } ok(went, `${r.id}: goes on when you come`);
  let home = false; for (let i = 0; i < 60 * 40 && !home; i++) home = c.update(1 / 60, p[0] + 400, 1, p[2] + 400, true) === 'home'; ok(home && c.state === 'sit' && c.got === 0, `${r.id}: flies home when you leave`);
}
for (let k = 0; k < 70; k++) ok(note(k) >= 60 && note(k) <= 96 && (k === 0 || k > 12 || note(k) > note(k - 1)), `note ${k}: ${note(k)}`);
ok(PAY.one * 10 + PAY.whole * 10 + PAY.all <= 900, 'pays fairly');
// robots over the real campus
const { CAMPUS, load } = await import('./finds/campus.mjs');
if (fs.existsSync(CAMPUS)) {
  const { chase, useAlong, HANDS } = await import('./cardinals/robot.mjs'); useAlong(along); const W = load();
  for (const r of ROUTES) { const T = HANDS.map(h => chase(W, Chase, r, h)), m = (f) => T.reduce((a, t) => a + f(t), 0) / T.length, c = m(t => +t.caught), g = m(t => t.got / t.of), t = m(q => q.t), slow = Math.max(...T.map(q => q.t)); console.log(`  ${r.id.padEnd(11)} ${(c * 100).toFixed(0)}% reach it, ${(g * 100).toFixed(0)}% of its feathers, ${t.toFixed(0)} s (the slowest ${slow.toFixed(0)})`); ok(c >= 0.9, `${r.id}: robots reach it (${(c * 100).toFixed(0)}%)`); ok(g > 0.6, `${r.id}: feathers within reach (${(g * 100).toFixed(0)}%)`); }
  // and what they see: the camera is hardly ever squeezed against their back by a wall, or in one
  const { lens } = await import('./cardinals/lens.mjs'), L = await lens(W, [{ go: 0.22 }, { go: 0.35, late: 0.1 }, { go: 0.5, off: 1.5 }]); console.log(`  the camera: squeezed ${(L.near * 100).toFixed(2)}% of the time in the air, in a wall ${(L.inside * 100).toFixed(2)}%`); ok(L.near < 0.007, 'the camera has room'); ok(L.inside < 0.003, 'the camera stays out of walls');
} else console.log('  (no dumped campus: the robots stay on the ground; tools/finds/dump.mjs makes one)');
console.log(bad ? `cardinals check FAILED: ${bad} of ${n}` : `cardinals check passed (${n})`); process.exit(bad ? 1 : 0);
