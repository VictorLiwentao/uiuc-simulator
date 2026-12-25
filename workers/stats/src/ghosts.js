// Race ghosts shared between players, in their own instance of the Stats Durable Object (index.js sends every /ghost
// request here). The game races you against one of these as a second ghost (src/fun/races.js).
//   POST /ghost/<course>  body (plain text): {"id", "mode", "t", "rec"}   a finished run; rec is the game's recording:
//                         x, y, z in decimetres and the facing in hundredths of a radian, four numbers per 0.1 s
//   GET  /ghost/<course>  {"best", "today", "recent"}: the fastest run ever, the fastest today (Champaign's calendar
//                         day) and the last few finishes, each {"t", "rec"}. No ids: nothing says whose run it is.
// Anyone can post, so a run is kept only if it could have been raced: a known course (courses.json, written from the
// game's own race table by tools/export-courses.mjs), a time no quicker than the floor below, a recording whose length
// matches that time, no step faster than the race's vehicle can go, starting on the pad, through every ring in order
// and ending at the finish. Each browser id may post once every 10 s and 60 times a day.
// Every run kept here also goes on its course's weekly board (boards.js); POST /board/<course> is the same post, answered
// with where the run places this week, and may carry the player's name for the board.
import DATA from './courses.json' with { type: 'json' };
import { enterRun, hashId, boardName } from './boards.js';

const COURSES = DATA.courses;
export const RULES = {
  // the fastest a run can believably move (m/s), a margin over the game's own caps: the board boosts at 28 (36 off a
  // rocket start, x1.12 with Lincoln's luck, plus a winter gust); the bike rides at 15 (20 off a rocket start); the
  // Illini Suit is capped at 58 on a race's lines (Boosted is switched off for races), and leaps up off the street at up to 70
  vmax: { board: 46, bike: 24, suit: 74 },
  slack: 4,           // metres a 0.1 s step may add on top (snaps such as landing at the end of a web zip)
  // No time under 55% of gold: every gold is set at 22-28 m/s average on the board and in the suit and 14 m/s on the
  // bike, so beating the floor would mean a lap near twice gold pace. Nor under the straight line from the pad through
  // every ring at vmax (only the bike's is the higher of the two).
  floorK: 0.55,
  tMax: 300,          // the game calls a race off at five minutes
  bytes: 120_000,     // a five minute run is ~3000 samples, ~70 KB of JSON
  startR: 8,          // the first sample is one frame after GO: within 8 m of the pad
  ringK: 1.3, ringSlack: 3,   // a ring counts within 1.3 radii (the game's own test), plus 3 m for the straight line between samples
  endSlack: 6,        // the last sample is the finish frame, up to one frame's travel past the last ring
  margin: 600,        // metres beyond the course's rings a run may stray
  gapMs: 10_000, perDay: 60,
  recent: 10,
};

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);
// calendar day in Champaign (as in index.js)
const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(ms));

// straight-line length from the pad through every ring, and the time floor it gives
const lenOf = (c) => { let L = 0, p = [c.pad[0], 0, c.pad[1]]; for (const r of c.rings) { L += Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); p = r; } return L; };
export const floorOf = (c) => Math.max(c.medals[0] * RULES.floorK, lenOf(c) / RULES.vmax[c.mode]);

// distance from point (px, py, pz) to the segment a-b (flat: ignore height, for the bike's arches over the road)
function segDist(ax, ay, az, bx, by, bz, px, py, pz, flat) {
  if (flat) ay = by = py = 0;
  const dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz;
  const u = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(ax + dx * u - px, ay + dy * u - py, az + dz * u - pz);
}

// why this run can't be real, or null if it could be
export function judge(c, o) {
  const V = RULES.vmax[c.mode];
  if (!o || typeof o !== 'object') return 'not a run';
  if (o.mode !== c.mode) return 'wrong kind of race';
  const t = o.t;
  if (typeof t !== 'number' || !Number.isFinite(t)) return 'no time';
  if (t < floorOf(c)) return 'faster than possible';
  if (t > RULES.tMax) return 'over the time limit';
  const H = o.rec;
  if (!Array.isArray(H) || H.length < 8 || H.length % 4) return 'no recording';
  const n = H.length / 4;
  // one sample per 0.1 s of race time, plus the finish frame
  if (n < Math.floor(t * 10) - 2 || n > Math.ceil(t * 10) + 4) return 'recording does not match the time';
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of [[c.pad[0], 0, c.pad[1]], ...c.rings]) { x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0]); z0 = Math.min(z0, r[2]); z1 = Math.max(z1, r[2]); }
  const M = RULES.margin;
  for (let i = 0; i < H.length; i += 4) {
    const x = H[i], y = H[i + 1], z = H[i + 2], f = H[i + 3];
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z) || !Number.isInteger(f)) return 'bad sample';
    if (x < (x0 - M) * 10 || x > (x1 + M) * 10 || z < (z0 - M) * 10 || z > (z1 + M) * 10 || y < -50 || y > 4000 || f < -400 || f > 400) return 'off the course';
  }
  if (Math.hypot(H[0] / 10 - c.pad[0], H[2] / 10 - c.pad[1]) > RULES.startR) return 'does not start on the pad';
  // speed: every step, and every 3 s (a sample can come up to a frame late, hence 0.2 s a step and 3.1 s a stretch)
  const d = (i, j) => Math.hypot(H[i] - H[j], H[i + 1] - H[j + 1], H[i + 2] - H[j + 2]) / 10;
  for (let i = 4; i < H.length; i += 4) {
    if (d(i - 4, i) > V * 0.2 + RULES.slack) return 'jumps between samples';
    if (i >= 120 && d(i - 120, i) > V * 3.1 + RULES.slack) return 'faster than the vehicle';
  }
  // through every ring, in order (a ring may be met on the same step as the one before). Going past one is allowed and costs
  // time (c.miss, seconds: src/fun/race-rules.js missCosts), which the recording shows as standing still that long: so a run may
  // have missed as many as it stood still for. The last one, the finish, always counts
  const flat = c.mode === 'bike';
  let still = 0; for (let i = 4, run = 0; i <= H.length; i += 4) { if (i < H.length && H[i] === H[i - 4] && H[i + 1] === H[i - 3] && H[i + 2] === H[i - 2]) run++; else { if (run >= 14) still += run / 10 + 0.15; run = 0; } }
  let at = new Map([[0, 0]]);   // seconds paid for missed rings -> the earliest step you can be on with that many
  const next = new Int32Array(n + 1);
  for (let k = 0; k < c.rings.length; k++) {
    const [rx, ry, rz, R] = c.rings[k], tol = R * RULES.ringK + RULES.ringSlack, cost = k < c.rings.length - 1 && c.miss ? c.miss[k] : Infinity, to = new Map(), A = c.alt && c.alt[k], tolA = A ? A[3] * RULES.ringK + RULES.ringSlack : 0;   // (alt: a short cut's gate counts as well)
    next[n - 1] = n; for (let j = n - 2; j >= 0; j--) { const a = j * 4, b = a + 4; next[j] = segDist(H[a] / 10, H[a + 1] / 10, H[a + 2] / 10, H[b] / 10, H[b + 1] / 10, H[b + 2] / 10, rx, ry, rz, flat) <= tol || (A && segDist(H[a] / 10, H[a + 1] / 10, H[a + 2] / 10, H[b] / 10, H[b + 1] / 10, H[b + 2] / 10, A[0], A[1], A[2], flat) <= tolA) ? j : next[j + 1]; }
    for (const [paid, j] of at) { const p = next[j]; if (p < n - 1 && p < (to.get(paid) ?? n)) to.set(paid, p); const q = paid + cost; if (q <= still && j < (to.get(q) ?? n)) to.set(q, j); }
    if (!to.size) return `misses ring ${k + 1}`; at = to;
  }
  const [ex, ey, ez, eR] = c.rings[c.rings.length - 1], e = H.length - 4;
  if (Math.hypot(H[e] / 10 - ex, flat ? 0 : H[e + 1] / 10 - ey, H[e + 2] / 10 - ez) > eR * RULES.ringK + RULES.endSlack) return 'does not end at the finish';
  return null;
}

const out = (r) => r ? { t: r.t, rec: Array.from(r.rec) } : null;
// the body as text, or null past max bytes (stops reading there, whatever Content-Length claims)
async function readCapped(req, max) {
  if (+(req.headers.get('Content-Length') || 0) > max) return null;
  if (!req.body) return '';
  const rd = req.body.getReader(), parts = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    n += value.byteLength; if (n > max) { rd.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.byteLength; }
  return new TextDecoder().decode(all);
}

export async function ghosts(ctx, req, url) {
  const S = ctx.storage, now = Date.now();
  const m = url.pathname.match(/^\/(ghost|board)\/([a-z0-9-]{1,24})\/?$/), id = m && m[2], c = id && Object.hasOwn(COURSES, id) ? COURSES[id] : null;
  if (!c) return json({ error: 'no such course' }, 404);
  const board = m[1] === 'board';   // (POST /board/<course>: the answer says where the run places this week)
  if (board && req.method !== 'POST') return json({ error: 'POST' }, 405);
  const IK = 'c:' + id, RK = (k) => `r:${id}:${k}`;

  if (req.method === 'GET') {
    const I = (await S.get(IK)) || null;
    if (!I) return json({ best: null, today: null, recent: [] });
    const today = I.today && I.today.day === day(now) ? I.today : null;
    const keys = [...new Set([I.best && I.best.k, today && today.k, ...I.recent.map(r => r.k)].filter(k => k != null))].map(RK);
    const runs = keys.length ? await S.get(keys) : new Map(), run = (k) => runs.get(RK(k));
    return json({ best: out(I.best && run(I.best.k)), today: out(today && run(today.k)), recent: I.recent.map(r => out(run(r.k))).filter(Boolean) });
  }
  if (req.method !== 'POST') return json({ error: 'GET or POST' }, 405);

  const text = await readCapped(req, RULES.bytes);
  if (text == null) return json({ error: 'too big' }, 413);
  let o; try { o = JSON.parse(text); } catch { return json({ error: 'not JSON' }, 400); }
  if (!o || !validId(o.id)) return json({ error: 'bad id' }, 400);
  const h = await hashId(o.id, 'board');   // (before any storage call: the rest runs as one step)

  // rate limit per browser id (every attempt counts, so it can't be used to probe the checks)
  const LK = 'l:' + o.id, L = (await S.get(LK)) || { last: 0, day: '', n: 0 }, d = day(now);
  if (now - L.last < RULES.gapMs || (L.day === d && L.n >= RULES.perDay)) return json({ error: 'slow down' }, 429);
  await S.put(LK, { last: now, day: d, n: L.day === d ? L.n + 1 : 1 });

  const why = judge(c, o);
  if (why) return json({ error: why }, 400);

  // keep it: one key per run (stored compactly as 16-bit numbers), and a small index per course
  const t = Math.round(o.t * 100) / 100;
  const I = (await S.get(IK)) || { n: 0, best: null, today: null, recent: [] };
  const k = I.n, ref = { k, t };
  const before = new Set([I.best && I.best.k, I.today && I.today.k, ...I.recent.map(r => r.k)].filter(x => x != null));
  const best = !I.best || t < I.best.t, today = !I.today || I.today.day !== d || t < I.today.t;
  const next = {
    n: k + 1,
    best: best ? ref : I.best,
    today: today ? { ...ref, day: d } : I.today,
    recent: [ref, ...I.recent].slice(0, RULES.recent),
  };
  await S.put(RK(k), { t, at: now, rec: Int16Array.from(o.rec) });
  await S.put(IK, next);
  // runs nothing points at any more
  const keep = new Set([next.best.k, next.today.k, ...next.recent.map(r => r.k)]);
  const gone = [...before].filter(x => !keep.has(x)).map(RK);
  if (gone.length) await S.delete(gone);
  // and onto this week's board
  const week = await enterRun(S, id, h, boardName(o.n), t, now);
  return json(board ? { ok: true, best, today, week } : { ok: true, best, today });
}
