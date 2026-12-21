// node --test workers/stats/test/cup.test.mjs   the Hall Cup (workers/stats/src/cup.js) on a fake Durable Object storage:
// picking and changing sides (once a week), credit hours counting for a side with a daily cap and per-browser limits,
// standings by credit hours per active player, the weekly reset with last week's winner, and the shared rules
// (src/compete/rules.js). No browser ids anywhere in what is stored or returned.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import worker, { Stats } from '../src/index.js';
import { cup } from '../src/cup.js';
import { SIDES, SIDE, CUP, standings, cupScore, weekOf, weekEnds, chicagoMidnight } from '../../../src/compete/rules.js';
import { FakeStorage } from './ghosts-storage.mjs';
import { fakeEnv } from './fake-storage.mjs';

const pid = (i) => 'browser' + String(i).padStart(8, '0');
function setup() {
  const ctx = { storage: new FakeStorage() }, mem = {};
  const call = async (path, body, method = 'POST') => {
    const u = 'https://stats.example' + path;
    const res = await cup(ctx, new Request(u, { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), new URL(u), mem);
    return { status: res.status, body: await res.json() };
  };
  return {
    ctx, mem, call,
    pick: (i, side) => call('/cup/side', { id: pid(i), side }),
    add: (i, ch, side) => call('/cup/add', { id: pid(i), ch, ...(side ? { side } : {}) }),
    read: (i) => (i == null ? call('/cup', undefined, 'GET') : call('/cup', { id: pid(i) })),
  };
}
const START = Date.UTC(2026, 11, 18, 18, 0, 0);   // Friday Dec 18 2026, noon in Champaign
const DAY = 864e5;
const tick = (ms) => mock.timers.tick(ms);
test.beforeEach(() => { mock.timers.enable({ apis: ['Date'], now: START }); });
test.afterEach(() => { mock.timers.reset(); });

test('the sides: every college and school by its full name, and one for everyone else', () => {
  assert.equal(SIDES.length, 17);
  assert.equal(new Set(SIDES.map(s => s.id)).size, SIDES.length);
  for (const s of SIDES) {
    assert.match(s.id, /^[a-z]{2,8}$/); assert.ok(s.name && s.short && s.mono.length <= 5, s.id); assert.match(s.col, /^#[0-9a-f]{6}$/);
    assert.ok(!/Siebel CS/.test(s.name + s.short));
  }
  assert.equal(SIDES.filter(s => s.guest).length, 1);
  for (const n of ['The Grainger College of Engineering', 'Gies College of Business', 'College of Liberal Arts & Sciences', 'College of Agricultural, Consumer and Environmental Sciences', 'Carle Illinois College of Medicine', 'Division of General Studies'])
    assert.ok(SIDES.some(s => s.name === n), n);
  assert.equal(new Set(SIDES.map(s => s.col)).size, SIDES.length, 'every side its own colour');
});

test('standings: credit hours per active player, weighed toward the average for small sides', () => {
  // the average is 10 per player; one keen player on a side of their own doesn't beat a big side doing well
  const tot = { eng: { pts: 240, n: 20 }, gies: { pts: 30, n: 1 }, las: { pts: 120, n: 12 }, law: { pts: 0, n: 0 } };
  const m = 390 / 33, rows = standings(tot);
  assert.equal(rows.length, SIDES.length);
  assert.deepEqual(rows.slice(0, 3).map(r => r.id), ['gies', 'eng', 'las']);
  assert.equal(rows[0].score, Math.round(cupScore(30, 1, m) * 100) / 100);
  assert.ok(rows[0].score < 30 / 1 && rows[0].score > 240 / 20, 'one player is pulled toward the average');
  const big = standings({ eng: { pts: 240, n: 20 }, gies: { pts: 11, n: 1 } });
  assert.deepEqual(big.slice(0, 2).map(r => r.id), ['eng', 'gies'], 'a lone player under a big side\'s average stays behind it');
  // one player's 11 hours count for less than one player's 11 hours among 20 others doing the same: the same average,
  // but the lone side is held to the campus average until more players join
  const lone = standings({ eng: { pts: 220, n: 20 }, gies: { pts: 11, n: 1 }, las: { pts: 40, n: 10 } });
  const sc = Object.fromEntries(lone.map(r => [r.id, r.score]));
  assert.ok(sc.gies < sc.eng && sc.gies > sc.las, JSON.stringify(sc));
  assert.deepEqual(rows.slice(0, 3).map(r => r.rank), [1, 2, 3]);
  assert.ok(rows.slice(3).every(r => r.rank === 0 && r.n === 0 && r.score === 0), 'sides nobody played for: unranked, after');
  assert.deepEqual(rows.slice(3).map(r => r.id), SIDES.map(s => s.id).filter(id => !['eng', 'gies', 'las'].includes(id)));
  // equal: the same rank
  const tie = standings({ aces: { pts: 10, n: 1 }, vet: { pts: 10, n: 1 } });
  assert.deepEqual(tie.slice(0, 2).map(r => [r.id, r.rank]), [['aces', 1], ['vet', 1]]);
  assert.deepEqual(standings(null).filter(r => r.n).length, 0);
});

test('weeks and their ends, in Champaign', () => {
  assert.equal(weekOf(START), '2026-12-14');
  assert.equal(weekEnds(START), Date.UTC(2026, 11, 21, 6));
  assert.equal(chicagoMidnight('2026-07-06'), Date.UTC(2026, 6, 6, 5));   // summer: CDT
  assert.equal(chicagoMidnight('2026-11-02'), Date.UTC(2026, 10, 2, 6));  // just after the change back: CST
  assert.equal(weekEnds(Date.UTC(2026, 9, 30, 12)), Date.UTC(2026, 10, 2, 6));
});

test('pick a side, change it once for free, then once a week', async () => {
  const { pick, read } = setup();
  let r = await pick(1, 'eng');
  assert.equal(r.status, 200); assert.deepEqual(r.body, { ok: true, side: 'eng', week: 0, today: 0, next: 0 });
  r = await pick(1, 'las');                 // a mis-tap, put right
  assert.equal(r.status, 200); assert.equal(r.body.side, 'las'); assert.equal(r.body.next, START + 7 * DAY);
  r = await pick(1, 'las');                 // the same side again: nothing changes
  assert.equal(r.status, 200);
  tick(3 * DAY);
  r = await pick(1, 'gies');
  assert.equal(r.status, 429); assert.equal(r.body.error, 'once a week'); assert.equal(r.body.next, START + 7 * DAY);
  assert.equal((await read(1)).body.me.side, 'las');
  tick(4 * DAY);
  r = await pick(1, 'gies');
  assert.equal(r.status, 200); assert.equal(r.body.side, 'gies'); assert.equal(r.body.next, START + 14 * DAY);
  for (const bad of ['nope', 'GIES', '', null, 7, '__proto__', 'constructor', 'toString']) assert.equal((await pick(2, bad)).status, 400, String(bad));
  assert.equal((await read(2)).body.me, null);
});

test('credit hours count for the side, up to the daily cap, one report every 20 s', async () => {
  const { pick, add, read } = setup();
  await pick(1, 'eng');
  let r = await add(1, 6.25);
  assert.equal(r.status, 200); assert.deepEqual(r.body, { ok: true, added: 6.25, side: 'eng', week: 6.25, today: 6.25, next: 0 });
  r = await add(1, 3);
  assert.equal(r.status, 429, 'too soon');
  tick(CUP.gapMs);
  r = await add(1, 15);
  assert.equal(r.body.added, 15); assert.equal(r.body.today, 21.25);
  tick(CUP.gapMs);
  r = await add(1, 10);
  assert.equal(r.body.added, CUP.dayCap - 21.25, 'up to the cap'); assert.equal(r.body.today, CUP.dayCap);
  tick(CUP.gapMs);
  r = await add(1, 5);
  assert.equal(r.status, 200); assert.equal(r.body.added, 0, 'capped for today');
  let s = (await read()).body.sides.find(x => x.id === 'eng');
  assert.deepEqual([s.pts, s.n, s.rank], [CUP.dayCap, 1, 1]);
  // a new day in Champaign (midnight there, not UTC)
  tick(Date.UTC(2026, 11, 19, 5, 59) - Date.now());
  assert.equal((await add(1, 2)).body.added, 0);
  tick(60_000);
  r = await add(1, 2);
  assert.equal(r.body.added, 2); assert.equal(r.body.today, 2); assert.equal(r.body.week, CUP.dayCap + 2);
  s = (await read()).body.sides.find(x => x.id === 'eng');
  assert.deepEqual([s.pts, s.n], [CUP.dayCap + 2, 1], 'still one player');
});

test('bad reports are turned away and count for nothing', async () => {
  const { call, add, pick, read, ctx } = setup();
  assert.equal((await add(1, 3)).status, 400, 'no side yet');
  await pick(1, 'aces');
  for (const ch of [0, -1, CUP.maxAdd + 0.01, 'lots', null, NaN, Infinity]) { tick(CUP.gapMs); assert.equal((await add(1, ch)).status, 400, String(ch)); }
  for (const b of ['not json', '', 'null', '[]', '"x"', { ch: 1, side: 'aces' }, { id: 'SHOUTING0000000', ch: 1 }, { id: 'short', ch: 1 }]) assert.equal((await call('/cup/add', b)).status, 400, JSON.stringify(b));
  assert.equal((await call('/cup/nope', { id: pid(1) })).status, 404);
  assert.equal((await call('/cup/add', undefined, 'GET')).status, 404);
  assert.equal((await read()).body.sides.reduce((a, r) => a + r.pts, 0), 0);
  // nothing stored has a browser id in it
  const dump = JSON.stringify([...(await ctx.storage.list()).entries()]);
  assert.ok(!dump.includes(pid(1)));
});

test('a browser the server forgot rejoins with the side the game says; it can\'t pick a new one that way', async () => {
  const { add, pick, read } = setup();
  let r = await add(1, 4, 'vet');
  assert.equal(r.status, 200); assert.equal(r.body.side, 'vet');
  await pick(2, 'law');
  tick(CUP.gapMs);
  r = await add(2, 4, 'gies');               // (the server knows better: still Law)
  assert.equal(r.body.side, 'law');
  const sides = (await read()).body.sides;
  assert.equal(sides.find(x => x.id === 'vet').pts, 4); assert.equal(sides.find(x => x.id === 'law').pts, 4); assert.equal(sides.find(x => x.id === 'gies').pts, 0);
});

test('changing side mid-week: hours already added stay, and the player counts for both', async () => {
  const { pick, add, read } = setup();
  await pick(1, 'eng'); await add(1, 5);
  tick(CUP.gapMs); await pick(1, 'las'); await add(1, 3);
  const s = (await read()).body.sides, eng = s.find(x => x.id === 'eng'), las = s.find(x => x.id === 'las');
  assert.deepEqual([eng.pts, eng.n, las.pts, las.n], [5, 1, 3, 1]);
  assert.equal((await read(1)).body.me.week, 8, 'your own week counts everything you added');
});

test('standings and your own share; no ids in the answer', async () => {
  const { pick, add, read } = setup();
  const plan = [['eng', 20], ['eng', 10], ['eng', 6], ['gies', 25], ['las', 2]];
  for (let i = 0; i < plan.length; i++) { await pick(i, plan[i][0]); await add(i, plan[i][1]); }
  const g = (await read()).body;
  assert.equal(g.week, '2026-12-14'); assert.equal(g.ends, Date.UTC(2026, 11, 21, 6)); assert.equal(g.cap, CUP.dayCap);
  assert.equal(g.me, undefined);
  const eng = g.sides.find(x => x.id === 'eng');
  assert.deepEqual([eng.pts, eng.n], [36, 3]);
  assert.deepEqual(g.sides.slice(0, 3).map(r => r.id), standings({ eng: { pts: 36, n: 3 }, gies: { pts: 25, n: 1 }, las: { pts: 2, n: 1 } }).slice(0, 3).map(r => r.id));
  const mine = (await read(3)).body;
  assert.deepEqual(mine.me, { side: 'gies', week: 25, today: 25, next: 0 });
  const txt = JSON.stringify(mine);
  for (let i = 0; i < plan.length; i++) assert.ok(!txt.includes(pid(i)));
});

test('a new week: totals start again and last week\'s winner is kept', async () => {
  const { pick, add, read, ctx } = setup();
  await pick(1, 'eng'); await add(1, 12);
  await pick(2, 'gies'); await add(2, 20);
  await pick(3, 'gies'); await add(3, 14);
  tick(Date.UTC(2026, 11, 21, 6) - START);   // Monday 00:00 in Champaign
  const g = (await read(2)).body;
  assert.equal(g.week, '2026-12-21');
  assert.ok(g.sides.every(r => r.pts === 0 && r.n === 0));
  assert.equal(g.last.week, '2026-12-14'); assert.equal(g.last.win, 'gies');
  assert.deepEqual(g.last.sides.map(r => [r.id, r.pts, r.n]), [['gies', 34, 2], ['eng', 12, 1]]);
  assert.deepEqual(g.me, { side: 'gies', week: 0, today: 0, next: 0 }, 'the side stays; the week\'s hours start again');
  assert.equal(await ctx.storage.get('w:2026-12-14'), undefined);
  // your side carries over: reports keep counting for it
  const r = await add(2, 3);
  assert.equal(r.body.side, 'gies'); assert.equal(r.body.week, 3);
  // a week nobody played: no winner the week after
  tick(14 * DAY);
  const q = (await read()).body;
  assert.deepEqual(q.last, { week: '2026-12-28', win: null, sides: [] });
});

test('records nobody uses are forgotten after a while', async () => {
  const { pick, add, read, ctx } = setup();
  await pick(1, 'edu'); await pick(2, 'ssw');
  for (let w = 0; w < 18; w++) { tick(7 * DAY); await add(2, 1); }   // browser 2 keeps playing; 1 doesn't
  await read();
  const keys = [...(await ctx.storage.list({ prefix: 'p:' })).keys()];
  assert.equal(keys.length, 1);
  assert.equal((await read(2)).body.me.side, 'ssw');
  assert.equal((await read(1)).body.me, null);
});

test('one browser can\'t hammer the server', async () => {
  const { read, call } = setup();
  for (let i = 0; i < CUP.perWindow; i++) assert.equal((await read(1)).status, 200);
  assert.equal((await read(1)).status, 429);
  assert.equal((await call('/cup/side', { id: pid(1), side: 'eng' })).status, 429);
  assert.equal((await read(2)).status, 200, 'others are not held up');
  assert.equal((await read()).status, 200, 'the public standings are not limited');
  tick(CUP.windowMs);
  assert.equal((await read(1)).status, 200);
});

test('through the Worker: its own instance, CORS for the game, plain-text bodies', async () => {
  const env = fakeEnv(Stats), O = { Origin: 'https://illinoissimulator.com' };
  const r = await worker.fetch(new Request('https://stats.test/cup/side', { method: 'POST', headers: O, body: JSON.stringify({ id: pid(1), side: 'faa' }) }), env);
  assert.equal(r.status, 200); assert.equal(r.headers.get('Access-Control-Allow-Origin'), O.Origin);
  await worker.fetch(new Request('https://stats.test/cup/add', { method: 'POST', body: JSON.stringify({ id: pid(1), ch: 4.5 }) }), env);
  const g = await (await worker.fetch(new Request('https://stats.test/cup', { headers: O }), env)).json();
  assert.equal(g.sides[0].id, 'faa'); assert.equal(g.sides[0].pts, 4.5);
  assert.deepEqual([...new Set(env.names)], ['cup']);
  assert.ok([...env.store('cup').map.keys()].some(k => k.startsWith('p:')));
  assert.equal(SIDE.faa.name, 'College of Fine and Applied Arts');
});
