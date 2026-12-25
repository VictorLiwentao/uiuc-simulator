// node --test workers/stats/test/boards.test.mjs   the weekly race boards (workers/stats/src/boards.js) on a fake Durable
// Object storage: runs that pass the ghost checks go on the week's board under the player's name (checked with the
// game's own name rules), one entry per browser, ranked; a new week (Monday 00:00 in Champaign) starts empty and keeps
// last week's top three. No browser ids anywhere in what comes back.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import worker, { Stats } from '../src/index.js';
import { ghosts } from '../src/ghosts.js';
import { boards, boardName } from '../src/boards.js';
import { BOARD, weekOf } from '../../../src/compete/rules.js';
import { FakeStorage } from './ghosts-storage.mjs';
import { fakeEnv } from './fake-storage.mjs';
import { makeRun, C } from './make-run.mjs';

const pid = (i) => 'player' + String(i).padStart(8, '0');
function setup() {
  const ctx = { storage: new FakeStorage() };
  const post = async (path, body) => { const u = 'https://stats.example' + path, res = await ghosts(ctx, new Request(u, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), new URL(u)); return { status: res.status, body: await res.json() }; };
  // a run by player i at v m/s, under a name
  const race = (course, i, v, n, opts) => post('/board/' + course, { ...makeRun(course, v, { id: pid(i), ...opts }), ...(n === undefined ? {} : { n }) });
  const read = async (id) => { const res = await boards(ctx, id ? new Request('https://stats.example/board', { method: 'POST', body: JSON.stringify({ id }) }) : new Request('https://stats.example/board')); return { status: res.status, body: await res.json() }; };
  return { ctx, post, race, read };
}
const START = Date.UTC(2026, 11, 18, 18, 0, 0);   // Friday Dec 18 2026, noon in Champaign: the week of Monday Dec 14
const tick = (ms) => mock.timers.tick(ms);
test.beforeEach(() => { mock.timers.enable({ apis: ['Date'], now: START }); });
test.afterEach(() => { mock.timers.reset(); });

test('a run goes on the week\'s board and the answer says where it placed', async () => {
  const { race, read } = setup();
  const r = await race('quad', 1, 28, 'Sleepy Owl');
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const t = makeRun('quad', 28).t;
  assert.deepEqual(r.body, { ok: true, best: true, today: true, week: { rank: 1, of: 1, t, pb: true } });
  const b = (await read()).body;
  assert.equal(b.week, '2026-12-14'); assert.equal(b.ends, Date.UTC(2026, 11, 21, 6));   // Monday 00:00 CST
  assert.deepEqual(b.courses.quad, { top: [{ n: 'Sleepy Owl', t }], of: 1, last: { week: '2026-12-07', top: [] } });
  assert.deepEqual(Object.keys(b.courses).sort(), Object.keys(C).sort());
  assert.deepEqual(b.courses.cork, { top: [], of: 0, last: { week: '2026-12-07', top: [] } });
});

test('one entry per browser: its best this week, under the name it last raced with', async () => {
  const { race, read, ctx } = setup();
  await race('quad', 1, 26, 'Sleepy Owl');
  tick(11_000);
  let r = await race('quad', 1, 24, 'Sleepy Owl');   // slower: still placed by the best
  assert.deepEqual(r.body.week, { rank: 1, of: 1, t: makeRun('quad', 26).t, pb: false });
  tick(11_000);
  r = await race('quad', 1, 29, 'Brave Bean');        // faster, and a new name
  assert.deepEqual(r.body.week, { rank: 1, of: 1, t: makeRun('quad', 29).t, pb: true });
  tick(11_000);
  await race('quad', 1, 20, 'Quiet Maple');           // slower again: the name on the board follows the player
  const b = (await read()).body.courses.quad;
  assert.deepEqual(b.top, [{ n: 'Quiet Maple', t: makeRun('quad', 29).t }]); assert.equal(b.of, 1);
  assert.equal((await ctx.storage.list({ prefix: 'we:' })).size, 1);
});

test('ten fastest on the board; everyone else still gets their rank', async () => {
  const { race, read } = setup();
  const speeds = [21, 30, 23, 27, 25, 31, 22, 29, 24, 26, 28, 20, 32];
  for (let i = 0; i < speeds.length; i++) { const r = await race('quad', i, speeds[i], `Player ${i}`); assert.equal(r.status, 200, `${i}: ${JSON.stringify(r.body)}`); }
  const b = (await read()).body.courses.quad;
  assert.equal(b.of, speeds.length); assert.equal(b.top.length, BOARD.top);
  const order = speeds.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  assert.deepEqual(b.top.map(e => e.n), order.slice(0, 10).map(([, i]) => `Player ${i}`));
  assert.ok(b.top.every((e, k) => k === 0 || b.top[k - 1].t <= e.t), 'fastest first');
  // the slowest player, outside the top ten, asks where they stand
  const me = (await read(pid(11))).body;
  assert.deepEqual(me.courses.quad.me, { t: makeRun('quad', 20).t, rank: 13 });
  assert.equal(me.courses.cork.me, null);
  assert.equal((await read(pid(5))).body.courses.quad.me.rank, 2);
  // an id that never raced: me is null everywhere; a bad id is turned away
  assert.ok(Object.values((await read('nobodyatall0001')).body.courses).every(c => c.me === null));
  assert.equal((await read('NOPE')).status, 400);
});

test('equal times share a rank; the one set first is listed first', async () => {
  const { race, read } = setup();
  await race('cork', 1, 25, 'First Owl'); tick(1000);
  const r = await race('cork', 2, 25, 'Second Owl');
  assert.equal(r.body.week.rank, 1); assert.equal(r.body.week.of, 2);
  const b = (await read()).body.courses.cork;
  assert.deepEqual(b.top.map(e => e.n), ['First Owl', 'Second Owl']);
  const s = await race('cork', 3, 24, 'Third Owl');
  assert.equal(s.body.week.rank, 3);
});

test('names follow the game\'s rules; a name that fails shows as nobody in particular', async () => {
  assert.equal(boardName('Sleepy Owl'), 'Sleepy Owl');
  assert.equal(boardName('  Lucky\u0007 <b>Bean</b>  '), 'Lucky bBean/b');   // control characters and angle brackets go
  assert.equal(boardName('An extremely long name indeed'), 'An extremely long ');
  assert.equal(boardName('Long'.repeat(10)).length, 18);
  for (const bad of ['', '   ', 'add me on snap bob_42', 'www.example.com', 'call 217 555 0101', 'sh1thead', 42, null, undefined, { n: 'x' }]) assert.equal(boardName(bad), null, String(bad));
  const { race, read } = setup();
  await race('quad', 1, 28, 'sh1thead');
  await race('quad', 2, 27, 'follow me @bob');
  await race('quad', 3, 26);                     // an older game: no name at all
  await race('quad', 4, 25, '');                 // the player chose to race as nobody in particular
  const b = (await read()).body.courses.quad;
  assert.deepEqual(b.top.map(e => e.n), [null, null, null, null]);
});

test('runs that fail the ghost checks never reach the board, and nothing returns an id', async () => {
  const { race, read, post, ctx } = setup();
  const bad = await race('quad', 1, 28, 'Cheaty', { skip: 7 });
  assert.equal(bad.status, 400); assert.match(bad.body.error, /misses ring 8/);
  tick(11_000);
  assert.equal((await post('/board/quad', { ...makeRun('quad', 28, { id: pid(2) }), t: 10, n: 'Fast' })).status, 400);
  assert.equal((await read()).body.courses.quad.of, 0);
  // GET /board/<course> is not a thing; POST /board/<nowhere> is not a course
  const g = await ghosts(ctx, new Request('https://s/board/quad'), new URL('https://s/board/quad'));
  assert.equal(g.status, 405);
  assert.equal((await post('/board/nowhere', makeRun('quad', 28))).status, 404);
  // the ghost post also counts for the board (as before, its answer has no week)
  tick(11_000);
  const gp = await post('/ghost/quad', { ...makeRun('quad', 27, { id: pid(3) }), n: 'Ghostly Owl' });
  assert.deepEqual(gp.body, { ok: true, best: true, today: true });
  tick(11_000);
  await race('quad', 4, 26, 'Brave Bean');
  const all = JSON.stringify((await read(pid(4))).body);
  assert.match(all, /Ghostly Owl/);
  for (let i = 1; i <= 4; i++) assert.ok(!all.includes(pid(i)), 'no ids');
  const keys = [...(await ctx.storage.list({ prefix: 'w' })).keys()].join(' ');
  for (let i = 1; i <= 4; i++) assert.ok(!keys.includes(pid(i)), 'no ids in the stored keys');
  const stored = JSON.stringify([...(await ctx.storage.list({ prefix: 'w' })).values()]);
  for (let i = 1; i <= 4; i++) assert.ok(!stored.includes(pid(i)), 'no ids in the stored values');
});

test('a new week starts Monday 00:00 in Champaign, empty, with last week\'s top three kept', async () => {
  const { race, read, ctx } = setup();
  const speeds = [22, 30, 26, 28, 24];
  for (let i = 0; i < speeds.length; i++) await race('stad', i, speeds[i], `Runner ${i}`);
  await race('crit-2', 9, 14, 'Bike Bean');
  // Sunday 23:59 in Champaign: still this week
  tick(Date.UTC(2026, 11, 21, 5, 59) - START);
  assert.equal((await read()).body.week, '2026-12-14');
  tick(60_000);   // Monday 00:00 CST
  const b = (await read()).body;
  assert.equal(b.week, '2026-12-21');
  assert.deepEqual(b.courses.stad.top, []); assert.equal(b.courses.stad.of, 0);
  assert.deepEqual(b.courses.stad.last, { week: '2026-12-14', top: [{ n: 'Runner 1', t: makeRun('stad', 30).t }, { n: 'Runner 3', t: makeRun('stad', 28).t }, { n: 'Runner 2', t: makeRun('stad', 26).t }] });
  assert.deepEqual(b.courses['crit-2'].last.top, [{ n: 'Bike Bean', t: makeRun('crit-2', 14).t }]);
  assert.deepEqual(b.courses.quad.last.top, []);
  // last week's entries are gone from storage; the new week's first run is rank 1 of 1
  assert.equal((await ctx.storage.list({ prefix: 'we:2026-12-14' })).size, 0);
  assert.equal((await ctx.storage.list({ prefix: 'wb:2026-12-14' })).size, 0);
  const r = await race('stad', 7, 23, 'Late Owl');
  assert.deepEqual([r.body.week.rank, r.body.week.of], [1, 1]);
  assert.equal((await read(pid(1))).body.courses.stad.me, null, 'last week\'s best is not this week\'s');
  // a quiet week in between: two weeks on, "last week" had nobody
  tick(14 * 864e5);
  const q = (await read()).body;
  assert.equal(q.week, '2027-01-04'); assert.deepEqual(q.courses.stad.last, { week: '2026-12-28', top: [] });
  assert.equal((await ctx.storage.list({ prefix: 'we:' })).size, 0);
});

test('week ids follow Champaign\'s calendar through daylight saving', () => {
  assert.equal(weekOf(Date.UTC(2026, 10, 2, 5, 59)), '2026-10-26');   // Sun Nov 1, 11:59 pm CST (clocks went back that morning)
  assert.equal(weekOf(Date.UTC(2026, 10, 2, 6, 0)), '2026-11-02');    // Mon Nov 2, midnight CST
  assert.equal(weekOf(Date.UTC(2026, 2, 9, 4, 59)), '2026-03-02');    // Sun Mar 8, 11:59 pm CDT
  assert.equal(weekOf(Date.UTC(2026, 2, 9, 5, 0)), '2026-03-09');     // Mon Mar 9, midnight CDT
});

test('a full board still ranks a newcomer without keeping it', async () => {
  const { race, read } = setup(), keep = BOARD.maxEntries;
  BOARD.maxEntries = 3;
  try {
    for (let i = 0; i < 3; i++) await race('cork', i, 22 + i, `P${i}`);
    const r = await race('cork', 8, 27, 'Too Late');
    assert.deepEqual([r.body.week.rank, r.body.week.of], [1, 3]);
    assert.equal((await read()).body.courses.cork.of, 3);
    assert.equal((await read(pid(8))).body.courses.cork.me, null);
    tick(11_000);
    assert.equal((await race('cork', 0, 28, 'P0')).body.week.rank, 1, 'those on the board can still improve');
  } finally { BOARD.maxEntries = keep; }
});

test('the Worker sends /board to the ghosts\' instance and /cup to its own', async () => {
  const env = fakeEnv(Stats);
  const r = await worker.fetch(new Request('https://stats.test/board', { headers: { Origin: 'http://localhost:8181' } }), env);
  assert.equal(r.status, 200); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'http://localhost:8181');
  assert.deepEqual(Object.keys(await r.json()), ['week', 'ends', 'courses']);
  await worker.fetch(new Request('https://stats.test/board/quad', { method: 'POST', body: '{}' }), env);
  await worker.fetch(new Request('https://stats.test/cup'), env);
  await worker.fetch(new Request('https://stats.test/cup/add', { method: 'POST', body: '{}' }), env);
  await worker.fetch(new Request('https://stats.test/boards'), env);
  assert.deepEqual(env.names, ['ghosts', 'ghosts', 'cup', 'cup', 'global']);
  assert.equal(env.store('global').map.size, 0);
});
