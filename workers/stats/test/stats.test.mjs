// Tests for the stats Worker (workers/stats/src/index.js), in plain Node: node --test workers/stats/test/stats.test.mjs
// The Durable Object's storage is faked with an in-memory Map (fake-storage.mjs), so nothing here touches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker, { Stats, withGeo } from '../src/index.js';
import { ghosts } from '../src/ghosts.js';
import { FakeStorage, fakeEnv } from './fake-storage.mjs';

const ID = 'abcdefghij0123456789', ID2 = 'zyxwvutsrq9876543210';
const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(ms));
const fresh = () => { const storage = new FakeStorage(); return { storage, so: new Stats({ storage }) }; };
const post = (so, path, body) => so.fetch(new Request('https://stats.test' + path, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const get = async (so, path) => (await so.fetch(new Request('https://stats.test' + path))).json();
const e = (so, k, s = 'sess0001', id = ID) => post(so, '/e', { id, s, k });

test('counts each key for the day and for all time', async () => {
  const { storage, so } = fresh();
  const r = await e(so, ['open', 'open@phone', 'new', 'phone']);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true, n: 4 });
  await e(so, ['open', 'back', 'desktop'], 'sess0002', ID2);
  const d = day(Date.now());
  assert.equal(storage.map.get(`f:${d}:open`), 2); assert.equal(storage.map.get('f:all:open'), 2);
  assert.equal(storage.map.get('f:all:phone'), 1); assert.equal(storage.map.get('f:since'), d);
  const f = await get(so, '/funnel');
  assert.equal(f.day, d); assert.equal(f.since, d);
  for (const r of [f.today, f.week, f.all]) assert.deepEqual(r, { open: 2, 'open@phone': 1, new: 1, back: 1, phone: 1, desktop: 1 });
  assert.equal(Object.keys(f.days).length, 7); assert.deepEqual(f.days[d], f.today);
});

test('a key counts once per page load (s), however often it is sent', async () => {
  const { storage, so } = fresh();
  await e(so, ['open', 'open', 'ready']);                       // twice in one batch
  const again = await (await e(so, ['open', 'ready', 'play'])).json();   // and again in a later batch
  assert.deepEqual(again, { ok: true, n: 1 });
  assert.equal(storage.map.get('f:all:open'), 1); assert.equal(storage.map.get('f:all:ready'), 1); assert.equal(storage.map.get('f:all:play'), 1);
  await e(so, ['open'], 'sess0002');                             // a new page load by the same browser counts again
  assert.equal(storage.map.get('f:all:open'), 2);
  // two copies of one batch arriving together still count once
  await Promise.all([e(so, ['m1'], 'sess0003'), e(so, ['m1'], 'sess0003')]);
  assert.equal(storage.map.get('f:all:m1'), 1);
});

test('only keys on the allow-list are stored', async () => {
  const { storage, so } = fresh();
  const r = await (await e(so, ['open', 'evil', 'f:all:open', '__proto__', 'constructor', 'OPEN', 'g10-show', 'g0-show', 'open@laptop', 42, null, { k: 1 }, 'g3-skip', 'g-finish', 'tunnels'])).json();
  assert.deepEqual(r, { ok: true, n: 4 });
  const keys = [...storage.map.keys()].sort();
  const d = day(Date.now());
  assert.deepEqual(keys, ['f:all:g-finish', 'f:all:g3-skip', 'f:all:open', 'f:all:tunnels', `f:${d}:g-finish`, `f:${d}:g3-skip`, `f:${d}:open`, `f:${d}:tunnels`, 'f:since'].sort());
  const none = await (await e(so, ['nope'], 'sess0009')).json();
  assert.deepEqual(none, { ok: true, n: 0 });
});

test('bad input is turned away and stores nothing', async () => {
  const { storage, so } = fresh();
  const bad = [
    'not json', '', '"just a string"', '[]', 'null',
    { s: 'sess0001', k: ['open'] },                                   // no id
    { id: 'short', s: 'sess0001', k: ['open'] },                      // id too short
    { id: 'ABCDEFGHIJ0123456789', s: 'sess0001', k: ['open'] },       // id not lower-case
    { id: ID + 'x'.repeat(20), s: 'sess0001', k: ['open'] },          // id too long
    { id: ID, k: ['open'] },                                          // no page-load id
    { id: ID, s: 'a b', k: ['open'] },
    { id: ID, s: 'sess0001', k: 'open' },                             // keys not a list
    { id: ID, s: 'sess0001', k: Array(41).fill('open') },             // too many keys
    JSON.stringify({ id: ID, s: 'sess0001', k: ['open'], pad: 'x'.repeat(3000) }),   // too big
  ];
  for (const b of bad) assert.equal((await post(so, '/e', b)).status, 400, JSON.stringify(b).slice(0, 80));
  assert.equal(storage.map.size, 0);
  assert.equal((await e(so, Array(40).fill('open'))).status, 200);   // 40 is fine
  // a page-load id belongs to one browser id
  assert.equal((await e(so, ['ready'], 'sess0001', ID2)).status, 400);
  assert.equal(storage.map.get('f:all:ready'), undefined);
  // GET /e and unknown paths
  assert.equal((await so.fetch(new Request('https://stats.test/e'))).status, 404);
  assert.equal((await so.fetch(new Request('https://stats.test/nope', { method: 'POST', body: '{}' }))).status, 404);
});

test('an id that sends too often is slowed down', async () => {
  const { so } = fresh();
  for (let i = 0; i < 40; i++) assert.equal((await e(so, ['open'], 'sess' + String(i).padStart(4, '0'))).status, 200);
  assert.equal((await e(so, ['open'], 'sess9999')).status, 429);
  assert.equal((await e(so, ['open'], 'sess9999', ID2)).status, 200);   // others are not affected
});

test('days are counted apart; the week sums the last 7', async (t) => {
  const { so } = fresh();
  const base = Date.parse('2026-12-18T18:00:00Z'), DAY = 86400e3;
  let now = base - 9 * DAY; t.mock.method(Date, 'now', () => now);
  await e(so, ['open'], 'sessold1');                   // 9 days ago: all time only
  now = base - 2 * DAY; await e(so, ['open', 'play'], 'sessmid1');
  now = base; await e(so, ['open'], 'sessnow1'); await e(so, ['open'], 'sessnow2', ID2);
  const f = await get(so, '/funnel');
  assert.equal(f.day, '2026-12-18'); assert.equal(f.since, '2026-12-09');
  assert.deepEqual(f.today, { open: 2 }); assert.deepEqual(f.week, { open: 3, play: 1 }); assert.deepEqual(f.all, { open: 4, play: 1 });
  assert.deepEqual(Object.keys(f.days), ['2026-12-18', '2026-12-17', '2026-12-16', '2026-12-15', '2026-12-14', '2026-12-13', '2026-12-12']);
  // across the daylight-saving change (Nov 1 2026): still 7 different days
  now = Date.parse('2026-11-03T05:30:00Z');
  const g = await get(so, '/funnel');
  assert.deepEqual(Object.keys(g.days), ['2026-11-02', '2026-11-01', '2026-10-31', '2026-10-30', '2026-10-29', '2026-10-28', '2026-10-27']);
});

test('/hello, /ping, /bye and the /stats shape the game reads are unchanged', async () => {
  const { so } = fresh();
  const empty = await get(so, '/stats');
  assert.deepEqual(empty, { online: 0, total: 0, plays: 0, today: 0, peak: 0, since: null });
  const h = await (await post(so, '/hello', { id: ID })).json();
  assert.deepEqual(Object.keys(h), ['online', 'total', 'plays', 'today', 'peak', 'since']);
  assert.equal(h.online, 1); assert.equal(h.total, 1); assert.equal(h.plays, 1); assert.equal(h.today, 1); assert.equal(h.peak, 1);
  await post(so, '/hello', { id: ID });                                  // same browser, another play
  await post(so, '/hello', JSON.stringify(ID2));                         // (an id as a bare JSON string)
  assert.deepEqual(await (await post(so, '/ping', { id: ID })).json(), { online: 2 });
  await post(so, '/bye', ID2);                                           // sendBeacon sends the bare id
  const s = await get(so, '/stats');
  assert.deepEqual(s, { online: 1, total: 2, plays: 3, today: 3, peak: 2, since: day(Date.now()) });
  assert.equal((await post(so, '/hello', { id: 'bad' })).status, 400);
  assert.equal((await post(so, '/ping', 'nope')).status, 400);
});

test('the stats page shows the play stats, and says it is anonymous', async () => {
  const { so } = fresh();
  const html0 = await (await so.fetch(new Request('https://stats.test/'))).text();
  assert.match(html0, /anonymous counts only/); assert.match(html0, /Nothing counted yet/);
  await e(so, ['open', 'open@phone', 'phone', 'new', 'ready', 'ready@phone', 'load20', 'q-low', 'play', 'play@phone', 'suit', 'g1-show', 'g1-done', 'g-finish', 'err-gpu']);
  await e(so, ['open', 'open@desktop', 'desktop', 'back'], 'sess0002', ID2);
  for (const r of ['', '?r=today', '?r=all', '?r=<script>']) {
    const res = await so.fetch(new Request('https://stats.test/' + r));
    assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
    const html = await res.text();
    assert.match(html, /How far visits get/); assert.match(html, /Opened the page/); assert.match(html, /50%/);
    assert.match(html, /Illini Suit/); assert.match(html, /Lost the 3D context/); assert.match(html, /Step 1/);
    assert.match(html, /anonymous counts only/); assert.doesNotMatch(html, /<script>/);
  }
});

test('the Worker sends /ghost requests to ghosts(), and the rest to the counts', async () => {
  const env = fakeEnv(Stats);
  const r = await worker.fetch(new Request('https://stats.test/ghost/top?race=quad', { headers: { Origin: 'http://localhost:8181' } }), env);
  assert.deepEqual(env.names, ['ghosts']);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'http://localhost:8181');
  // the same answer ghosts() itself gives for that request, from a storage of its own
  const direct = await ghosts({ storage: new FakeStorage() }, new Request('https://stats.test/ghost/top?race=quad'), new URL('https://stats.test/ghost/top?race=quad'));
  assert.equal(r.status, direct.status); assert.equal(await r.text(), await direct.text());
  const s = await worker.fetch(new Request('https://stats.test/stats', { headers: { Origin: 'https://evil.example' } }), env);
  assert.deepEqual(env.names, ['ghosts', 'global']);
  assert.equal(s.headers.get('Access-Control-Allow-Origin'), 'https://illinoissimulator.com');
  assert.deepEqual(Object.keys(await s.json()), ['online', 'total', 'plays', 'today', 'peak', 'since']);
  assert.equal(env.store('global').map.size, 0);   // a ghost request never touched the counts
  const pre = await worker.fetch(new Request('https://stats.test/e', { method: 'OPTIONS', headers: { Origin: 'https://illinoissimulator.com' } }), env);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://illinoissimulator.com');
});

test('round 21 keys count, and the page shows coming back and semesters', async () => {
  const { storage, so } = fresh();
  await e(so, ['open', 'new', 'play', 'inst-yes', 'sill', 'streak', 'streak5', 'sem2', 'sem9', 'grad']);
  await e(so, ['open', 'back', 'play', 'ret-d1'], 'sess0002', ID2);
  const d = day(Date.now());
  for (const k of ['inst-yes', 'sill', 'streak5', 'sem9', 'grad', 'ret-d1']) assert.equal(storage.map.get(`f:${d}:${k}`), 1, k);
  await e(so, ['ret-d0', 'sem1', 'sem21'], 'sess0003');
  for (const k of ['ret-d0', 'sem1', 'sem21']) assert.equal(storage.map.get(`f:all:${k}`), undefined, k);
  const html = await (await so.fetch(new Request('https://stats.test/?r=week'))).text();
  assert.match(html, /Coming back/); assert.match(html, /100% came back the next day \(of 1 first visits\)/);
  assert.match(html, /Semesters reached/); assert.match(html, /Graduated/); assert.match(html, /Added it to the Home Screen/);
});

// a request as Cloudflare hands it to the Worker: req.cf carries the visitor's country and (in the US) state code
const fromPlace = (path, body, cf, headers = {}) => { const r = new Request('https://stats.test' + path, { method: 'POST', body: JSON.stringify(body), headers }); Object.defineProperty(r, 'cf', { value: cf }); return r; };

test('the Worker passes on only the country and US state, in a header it sets itself', async () => {
  const geo = (cf, h) => withGeo(fromPlace('/e', {}, cf, h)).headers.get('x-uiuc-geo');
  assert.equal(geo({ country: 'US', regionCode: 'IL', region: 'Illinois', city: 'Urbana' }), 'US-IL');
  assert.equal(geo({ country: 'US', regionCode: 'DC' }), 'US-DC');
  assert.equal(geo({ country: 'US', regionCode: 'PR' }), 'US');            // not a state: the country only
  assert.equal(geo({ country: 'US' }), 'US');
  assert.equal(geo({ country: 'CA', regionCode: 'ON' }), 'CA');            // states only in the US
  assert.equal(geo({ country: 'T1' }), 'T1');
  assert.equal(geo(undefined), '');
  assert.equal(geo({ country: 'us', regionCode: 'IL' }), '');
  assert.equal(geo({ country: 'CN' }, { 'x-uiuc-geo': 'US-IL' }), 'CN');   // a browser can't send its own
  assert.equal(geo(undefined, { 'X-UIUC-Geo': 'US-IL' }), '');
  // the body still arrives
  assert.equal(await withGeo(fromPlace('/e', { a: 1 }, { country: 'US' })).text(), '{"a":1}');
});

test('each page load counts its country and US state once, with its open', async () => {
  const env = fakeEnv(Stats), st = env.store('global').map, d = day(Date.now());
  const send = (k, s, cf, id = ID) => worker.fetch(fromPlace('/e', { id, s, k }, cf), env);
  await send(['open', 'phone'], 'sess0001', { country: 'US', regionCode: 'IL' });
  await send(['ready', 'play'], 'sess0001', { country: 'US', regionCode: 'IL' });   // the same page load: not again
  await send(['open'], 'sess0001', { country: 'US', regionCode: 'IL' });            // (open already counted)
  await send(['open'], 'sess0002', { country: 'US', regionCode: 'CA' }, ID2);
  await send(['open'], 'sess0003', { country: 'DE' }, ID2);
  await send(['open'], 'sess0004', { country: 'US', regionCode: 'ZZ' }, ID2);       // unknown state: the country only
  await send(['open'], 'sess0005', undefined, ID2);                                 // nowhere known: nothing
  await send(['ready'], 'sess0006', { country: 'FR' }, ID2);                        // no open: nothing
  assert.equal(st.get(`f:${d}:cc:US`), 3); assert.equal(st.get('f:all:cc:US'), 3);
  assert.equal(st.get(`f:${d}:us:IL`), 1); assert.equal(st.get('f:all:us:CA'), 1); assert.equal(st.get('f:all:cc:DE'), 1);
  assert.equal(st.get('f:all:cc:FR'), undefined); assert.equal(st.get('f:all:us:ZZ'), undefined);
  assert.equal(st.get('f:all:open'), 5); assert.equal(st.get('f:geosince'), d);
  // the game can't send place keys itself
  await send(['open', 'cc:XX', 'us:WY'], 'sess0007', { country: 'US', regionCode: 'IL' });
  assert.equal(st.get('f:all:cc:XX'), undefined); assert.equal(st.get('f:all:us:WY'), undefined); assert.equal(st.get('f:all:us:IL'), 2);
  const f = await (await worker.fetch(new Request('https://stats.test/funnel'), env)).json();
  assert.equal(f.geoSince, d); assert.equal(f.today['us:IL'], 2); assert.equal(f.week['cc:US'], 4);
  // nothing finer than the state is stored anywhere
  assert.ok([...st.keys()].every(k => !/Urbana|Illinois|city/i.test(k)));
});

test('the stats page shows countries and US states', async () => {
  const env = fakeEnv(Stats);
  const send = (s, cf, id = ID) => worker.fetch(fromPlace('/e', { id, s, k: ['open'] }, cf), env);
  const empty = await (await worker.fetch(new Request('https://stats.test/'), env)).text();
  assert.doesNotMatch(empty, /Where visits come from/);   // (no page opens yet)
  await worker.fetch(new Request('https://stats.test/e', { method: 'POST', body: JSON.stringify({ id: ID, s: 'sess0000', k: ['open'] }) }), env);   // before counting places
  let html = await (await worker.fetch(new Request('https://stats.test/'), env)).text();
  assert.match(html, /Where visits come from/); assert.match(html, /Counting starts with the next visit/);
  await send('sess0001', { country: 'US', regionCode: 'IL' }); await send('sess0002', { country: 'US', regionCode: 'IL' }, ID2);
  await send('sess0003', { country: 'US', regionCode: 'NY' }, ID2); await send('sess0004', { country: 'IN' }, ID2);
  for (const r of ['', '?r=today', '?r=all']) {
    html = await (await worker.fetch(new Request('https://stats.test/' + r), env)).text();
    assert.match(html, /Where visits come from/); assert.match(html, /Share of 4 page opens · counting since/);
    assert.match(html, /United States/); assert.match(html, /India/); assert.match(html, /75%/);
    assert.match(html, /US states/); assert.match(html, /Share of 3 page opens from the US/);
    assert.match(html, /Illinois/); assert.match(html, /New York/); assert.match(html, /67%/);
    assert.ok(html.indexOf('Illinois') < html.indexOf('New York'));   // most first
  }
  const one = fakeEnv(Stats);
  await worker.fetch(fromPlace('/e', { id: ID, s: 'sess0001', k: ['open'] }, { country: 'GB' }), one);
  html = await (await worker.fetch(new Request('https://stats.test/'), one)).text();
  assert.match(html, /United Kingdom/); assert.doesNotMatch(html, /US states/);
});

test('how far loading got, who left before the title and what went wrong count, and show on the page', async () => {
  const { storage, so } = fresh(), d = day(Date.now());
  let html = await (await so.fetch(new Request('https://stats.test/'))).text();
  await e(so, ['open', 'open@phone', 'phone', 'new'], 'sess0000');                          // an older copy of the game: no loading counts
  html = await (await so.fetch(new Request('https://stats.test/'))).text();
  assert.match(html, /Getting to the title/); assert.match(html, /Counting starts with the next visit/);
  assert.equal(storage.map.get('f:loadsince'), undefined);
  await e(so, ['open', 'open@phone', 'code', 'code@phone', 'left-15']);                     // left while the map came down
  await e(so, ['open', 'open@phone', 'code', 'code@phone', 'map', 'map@phone', 'left-5'], 'sess0002', ID2);
  await e(so, ['ready', 'ready@phone', 'left-back'], 'sess0002', ID2);                      // came back for it
  await e(so, ['open', 'open@desktop', 'fail-gl', 'err-load'], 'sess0003');                 // told that it can't run
  await e(so, ['open', 'open@phone', 'fail-old', 'fail-ok'], 'sess0004');                   // put right by itself
  assert.equal(storage.map.get('f:loadsince'), d); assert.equal(storage.map.get('f:all:map@phone'), 1); assert.equal(storage.map.get(`f:${d}:left-15`), 1);
  const f = await get(so, '/funnel');
  assert.equal(f.loadSince, d); assert.equal(f.today.open, 5); assert.equal(f.today.code, 2); assert.equal(f.today['fail-gl'], 1);
  for (const r of ['', '?r=today', '?r=all']) {
    html = await (await so.fetch(new Request('https://stats.test/' + r))).text();
    assert.match(html, /Game code arrived/); assert.match(html, /Campus map arrived/); assert.match(html, new RegExp('counting since ' + d));
    assert.match(html, /2 left while it was loading, after this long; 1 of them came back and saw the title/);
    assert.match(html, /What went wrong on the way/); assert.match(html, /No WebGL 2 in the browser/); assert.match(html, /Fine on a second try/);
    assert.doesNotMatch(html, /Not counted as page opens/); assert.doesNotMatch(html, /Game code did not arrive/);   // (only what happened)
  }
});

test('pages loaded out of sight and crawlers are not page opens', async () => {
  const env = fakeEnv(Stats), st = env.store('global').map;
  const send = (k, s, id = ID) => worker.fetch(fromPlace('/e', { id, s, k }, { country: 'US', regionCode: 'IL' }), env);
  await send(['bot'], 'sess0001'); await send(['unseen'], 'sess0002', ID2); await send(['unseen'], 'sess0003', ID2);
  assert.equal(st.get('f:all:open'), undefined); assert.equal(st.get('f:all:cc:US'), undefined);   // (nor counted for a place)
  await send(['seen', 'open', 'desktop', 'back'], 'sess0003', ID2);                          // one of them was looked at after all
  assert.equal(st.get('f:all:open'), 1); assert.equal(st.get('f:all:cc:US'), 1);
  const html = await (await worker.fetch(new Request('https://stats.test/'), env)).text();
  assert.match(html, /Not counted as page opens: 2 loaded out of sight, ahead of time or in a background tab \(1 looked at later\); 1 by crawlers and test browsers/);
});

// The game's own files, read as text: a key the server does not know would be dropped without a word.
test('every key the game names is on the list', async () => {
  const src = (f) => fs.readFileSync(new URL('../../../src/' + f, import.meta.url), 'utf8');
  const start = src('start.js'), stats = src('stats.js'), main = src('main.js') + src('landmarks/index.js'), keys = new Set();
  for (const t of [start, stats, main]) for (const [, args] of t.matchAll(/\b(?:mark|reach)\(([^;]*?)\)(?=[;, }\]])/g)) for (const [, k] of args.matchAll(/'([a-z][a-z0-9-]*)'/g)) keys.add(k);
  for (const [, k] of start.matchAll(/'(left-[a-z0-9]+)'/g)) keys.add(k);
  const whys = [...start.slice(start.indexOf('const SAY'), start.indexOf('function fail(')).matchAll(/^ {2}([a-z]+): \(\)/gm)].map(m => m[1]);
  assert.deepEqual(whys, ['gl', 'code', 'map', 'old', 'gpu', 'js']);
  for (const [, k] of (start + main).matchAll(/\b(?:again|fail)\('([a-z]+)'/g)) whys.push(k);
  for (const w of whys) keys.add('fail-' + w);
  for (const s of ['open', 'code', 'map', 'built', 'ready', 'play']) for (const d of ['phone', 'tablet', 'desktop']) keys.add(s + '@' + d);
  for (const k of ['open', 'code', 'map', 'built', 'ready', 'bot', 'unseen', 'seen', 'fail-killed', 'fail-stuck', 'fail-ok', 'left-back', 'left-5', 'left-long', 'err-load']) assert.ok(keys.has(k), 'the test did not find ' + k);
  const { so } = fresh(), all = [...keys].filter(k => !k.endsWith('-'));   // ('q-' + quality, 'fail-' + why)
  for (const [i, k] of all.entries()) assert.deepEqual(await (await e(so, [k], 'sess' + String(i).padStart(4, '0'), 'visitor' + String(i).padStart(8, '0'))).json(), { ok: true, n: 1 }, k);
});
