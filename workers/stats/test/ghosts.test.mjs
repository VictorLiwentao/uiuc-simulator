// node --test workers/stats/test/   the shared race ghosts (workers/stats/src/ghosts.js) on a fake Durable Object storage:
// real-looking runs are kept and handed back without ids; made-up ones are turned away; one browser can't flood it.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ghosts, judge, floorOf, RULES } from '../src/ghosts.js';
import DATA from '../src/courses.json' with { type: 'json' };
import { FakeStorage } from './ghosts-storage.mjs';

const C = DATA.courses;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ID = 'abcdefghij0123456789';

// a run along the straight lines from the pad through every ring at v m/s, sampled like the game (10 Hz, plus the
// finish frame). skip: leave out that ring; wait: seconds sat on the pad first
function makeRun(id, v, { skip = -1, wait = 0 } = {}) {
  const c = C[id], flat = c.mode === 'bike';
  const pts = [[c.pad[0], c.mode === 'board' ? 0.75 : 0, c.pad[1]], ...c.rings.filter((_, i) => i !== skip).map(r => [r[0], flat ? 0 : r[1], r[2]])];
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((x, k) => x - pts[i - 1][k])));
  const L = cum[cum.length - 1], T = wait + L / v, rec = [];
  const at = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const u = Math.min(1, (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return pts[i - 1].map((a, k) => a + (pts[i][k] - a) * u); };
  const push = (p) => rec.push(Math.round(p[0] * 10) || 0, Math.round(p[1] * 10) || 0, Math.round(p[2] * 10) || 0, 157);   // (|| 0: no -0)
  for (let i = 0; i * 0.1 <= T; i++) push(at(Math.max(0, i * 0.1 - wait) * v));
  push(pts[pts.length - 1]);
  return { id: ID, mode: c.mode, t: +T.toFixed(2), rec };
}
function setup() {
  const ctx = { storage: new FakeStorage() };
  const call = async (course, body, method = 'POST', id) => {
    const b = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify({ ...body, id: id ?? body.id ?? ID });
    const res = await ghosts(ctx, new Request('https://stats.example/ghost/' + course, { method, body: b }), new URL('https://stats.example/ghost/' + course));
    return { status: res.status, body: await res.json() };
  };
  return { ctx, call, get: (course) => call(course, undefined, 'GET') };
}
const START = Date.UTC(2026, 11, 18, 18, 0, 0);   // noon in Champaign
const tick = (ms) => mock.timers.tick(ms);
test.beforeEach(() => { mock.timers.enable({ apis: ['Date'], now: START }); });
test.afterEach(() => { mock.timers.reset(); });

test('courses.json matches the race table in the game', () => {
  const r = spawnSync(process.execPath, ['tools/export-courses.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(Object.keys(C).sort(), ['cork', 'crit-2', 'eng', 'greenswing-2', 'quad', 'stad']);
});

test('real-looking runs on every course pass the checks', () => {
  // straight lines at about gold pace (the corkscrew's climb holds the real board back to ~25 m/s there)
  const pace = { quad: 30, cork: 25, eng: 30, stad: 30, 'greenswing-2': 30, 'crit-2': 15 };
  for (const id of Object.keys(C)) {
    const run = makeRun(id, pace[id]);
    assert.equal(judge(C[id], run), null, `${id} at ${run.t}s`);
    assert.ok(run.t > floorOf(C[id]), id);
  }
});

test('the floor sits well under gold on every course', () => {
  for (const [id, c] of Object.entries(C)) { const f = floorOf(c); assert.ok(f <= c.medals[0] * 0.7 && f >= c.medals[0] * RULES.floorK, `${id}: floor ${f.toFixed(1)} vs gold ${c.medals[0]}`); }
});

test('a valid run is stored and handed back, without ids', async () => {
  const { call, get, ctx } = setup();
  const run = makeRun('quad', 30);
  const r = await call('quad', run);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, best: true, today: true });
  const g = await get('quad');
  assert.equal(g.status, 200);
  assert.equal(g.body.best.t, run.t); assert.deepEqual(g.body.best.rec, run.rec);
  assert.equal(g.body.today.t, run.t); assert.equal(g.body.recent.length, 1);
  assert.ok(!JSON.stringify(g.body).includes(ID), 'no player ids in the answer');
  // stored compactly: 16-bit numbers
  const runs = await ctx.storage.list({ prefix: 'r:quad:' });
  assert.equal(runs.size, 1); assert.ok([...runs.values()][0].rec instanceof Int16Array);
  // a course nobody has raced
  assert.deepEqual((await get('crit-2')).body, { best: null, today: null, recent: [] });
});

test('bike and Illini Suit runs are checked as their own kind of race', async () => {
  const { call } = setup();
  assert.equal((await call('crit-2', makeRun('crit-2', 15))).status, 200);
  tick(11_000);
  assert.equal((await call('greenswing-2', makeRun('greenswing-2', 32))).status, 200);
  tick(11_000);
  // a bike "run" at 30 m/s (no bike goes that fast): rejected even though the time clears the floor
  const fast = makeRun('crit-2', 30, { wait: 20 });
  assert.ok(fast.t > floorOf(C['crit-2']));
  const r = await call('crit-2', fast);
  assert.equal(r.status, 400); assert.match(r.body.error, /faster than the vehicle|jumps/);
  tick(11_000);
  assert.equal((await call('crit-2', { ...makeRun('crit-2', 15), mode: 'board' })).body.error, 'wrong kind of race');
});

test('going past a ring counts when it was paid for, and a short cut counts as its rings', () => {
  // past ring 3 of the Quad Loop: turned away; with the seconds it costs on the clock (the recording stands still that long): kept
  const c = C.quad, run = makeRun('quad', 26, { skip: 3 }), pay = (r, sec) => { const k = 40 * 4, still = []; for (let i = 0; i < Math.round(sec * 10); i++) still.push(...r.rec.slice(k, k + 4)); return { ...r, t: +(r.t + sec).toFixed(2), rec: [...r.rec.slice(0, k), ...still, ...r.rec.slice(k)] }; };
  assert.match(judge(c, run) || '', /misses ring/); assert.equal(judge(c, pay(run, c.miss[3])), null); assert.match(judge(c, pay(run, c.miss[3] * 0.4)) || '', /misses ring/);
  // the Crit by its short cut
  const b = C['crit-2'], by = { ...b, rings: b.rings.map((r, i) => b.alt[i] || r) }; C.cut = by; const cut = makeRun('cut', 14); delete C.cut;
  assert.equal(judge(b, cut), null); assert.match(judge({ ...b, alt: undefined }, cut) || '', /misses ring/);
});

test('made-up runs are turned away', async () => {
  const { call } = setup();
  const ok = makeRun('quad', 30), n = ok.rec.length;
  const cases = [
    ['too fast', { ...ok, t: C.quad.medals[0] * 0.5 }, /faster than possible/],
    ['time does not match the recording', { ...ok, t: ok.t * 1.5 }, /does not match/],
    ['teleporting', { ...ok, rec: ok.rec.map((v, i) => i === Math.floor(n / 8) * 4 ? v + 800 : v) }, /jumps between samples/],
    ['dawdling then flying', makeRun('quad', 90, { wait: 22 }), /faster than the vehicle/],
    ['skipping a ring', makeRun('quad', 30, { skip: 7 }), /misses ring 8/],
    ['not starting on the pad', { ...ok, t: +(ok.t - 3).toFixed(2), rec: ok.rec.slice(120) }, /does not start on the pad/],
    ['stopping short of the finish', { ...ok, t: +(ok.t - 3).toFixed(2), rec: ok.rec.slice(0, -124) }, /misses ring|does not end/],
    ['no recording', { ...ok, rec: [] }, /no recording/],
    ['not numbers', { ...ok, rec: ok.rec.map((v, i) => i === 9 ? 'x' : v) }, /bad sample/],
    ['fractions', { ...ok, rec: ok.rec.map((v, i) => i === 9 ? v + 0.5 : v) }, /bad sample/],
    ['far off the map', { ...ok, rec: ok.rec.map((v, i) => i % 4 === 0 ? v + 90000 : v) }, /off the course/],
    ['over five minutes', { ...ok, t: 400 }, /over the time limit/],
    ['no time', { ...ok, t: 'fast' }, /no time/],
  ];
  for (const [name, body, want] of cases) {
    tick(11_000);
    const r = await call('quad', body);
    assert.equal(r.status, 400, name); assert.match(r.body.error, want, name);
  }
  tick(11_000);
  // oversized, with and without an honest Content-Length
  const big = JSON.stringify({ ...ok, id: ID, pad: 'x'.repeat(RULES.bytes) });
  assert.equal((await call('quad', big)).status, 413);
  const res = await ghosts({ storage: new FakeStorage() }, new Request('https://s/ghost/quad', { method: 'POST', body: new Blob([big]).stream(), duplex: 'half' }), new URL('https://s/ghost/quad'));
  assert.equal(res.status, 413);
  assert.equal((await call('nowhere', ok)).status, 404);
  assert.equal((await call('quad', 'not json')).status, 400);
  assert.equal((await call('quad', { ...ok, id: 'x' })).status, 400);
  // nothing was stored
  assert.deepEqual((await call('quad', undefined, 'GET')).body.recent, []);
});

test('one browser id can post once every 10 s and 60 times a day', async () => {
  const { call } = setup();
  const run = makeRun('cork', 25);
  assert.equal((await call('cork', run)).status, 200);
  tick(5_000);
  assert.equal((await call('cork', run)).status, 429);
  assert.equal((await call('cork', run, 'POST', 'otherbrowser0001')).status, 200, 'another id is not held up');
  tick(6_000);
  assert.equal((await call('cork', run)).status, 200);
  for (let i = 2; i < RULES.perDay; i++) { tick(11_000); assert.equal((await call('cork', run)).status, 200, `post ${i + 1}`); }
  tick(11_000);
  assert.equal((await call('cork', run)).status, 429, 'over the daily limit');
  tick(24 * 3600_000);
  assert.equal((await call('cork', run)).status, 200, 'a new day');
});

test('fastest ever, fastest today and the last ten, with old runs cleared away', async () => {
  const { call, get, ctx } = setup();
  const speeds = [24, 26, 31, 22, 25, 27, 23, 28, 21, 26, 24, 29, 25];
  for (const v of speeds) { tick(11_000); assert.equal((await call('quad', makeRun('quad', v))).status, 200, `${v} m/s`); }
  let g = (await get('quad')).body;
  const fastest = makeRun('quad', 31).t;
  assert.equal(g.best.t, fastest); assert.equal(g.today.t, fastest);
  assert.equal(g.recent.length, RULES.recent);
  assert.deepEqual(g.recent.map(r => r.t), speeds.slice(-10).reverse().map(v => makeRun('quad', v).t), 'newest first');
  assert.ok((await ctx.storage.list({ prefix: 'r:quad:' })).size <= RULES.recent + 2, 'no orphaned runs');
  // the next day in Champaign: no "today" until someone races, the all-time best stays
  tick(24 * 3600_000);
  g = (await get('quad')).body;
  assert.equal(g.today, null); assert.equal(g.best.t, fastest);
  assert.equal((await call('quad', makeRun('quad', 20))).body.today, true);
  g = (await get('quad')).body;
  assert.equal(g.today.t, makeRun('quad', 20).t); assert.equal(g.best.t, fastest);
});
