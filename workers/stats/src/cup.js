// The Hall Cup, in its own instance of the Stats Durable Object ("cup"): players pick a side (a college of the
// university, or Visitors, Alumni and Friends: src/compete/rules.js SIDES) and the credit hours they earn in play count
// for it, week by week (Monday 00:00 to Monday 00:00 in Champaign). Sides are ranked by credit hours per active player.
//   GET  /cup                              {"week", "ends", "cap", "sides": [{"id", "pts", "n", "score", "rank"}],
//                                          "last": {"week", "win", "sides"}}: this week's standings, every side, best
//                                          first (n: players who added credit hours this week), and last week's
//   POST /cup        body: {"id"}          the same, and "me": {"side", "week", "today", "next"} (null if this browser
//                                          hasn't picked a side): its credit hours this week and today, and when it
//                                          may change side again (0: now)
//   POST /cup/side   body: {"id", "side"}  pick a side, or change it: once, then not again for CUP.changeDays days
//                                          (429 {"error", "next"} until then). Credit hours already added stay put.
//   POST /cup/add    body: {"id", "side", "ch"}   credit hours earned since the last report (side: the one the game
//                                          thinks it is on, used only if the server doesn't know this browser).
//                                          {"ok", "added", "today", "week", "side"}: at most CUP.dayCap a day count.
// Limits per browser: one report every CUP.gapMs, CUP.dayCap credit hours a Champaign day, CUP.perWindow requests of
// any kind in CUP.windowMs. Bodies are plain text (no CORS preflight).
// What is stored: cupwk (the week the totals are for), w:<week> (each side's credit hours and active players this
// week), last (last week's final standings) and, per browser, p:<h> (its side, when it last changed side, its credit
// hours this week and today, when it last reported, which sides it has counted for this week), where h is a salted
// hash of the browser id, never the id. No names. A record nobody has used for CUP.idleDays days is deleted.
import { SIDE, CUP, standings, weekOf, weekEnds, prevWeek, chicagoDay } from '../../../src/compete/rules.js';
import { hashId } from './boards.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);
const r2 = (v) => Math.round(v * 100) / 100;
const DAY = 864e5;

// a new week: last week's final standings (only if it was the week right before), then the old totals go, and so do
// records nobody has used in a long time
async function roll(S, W, now) {
  const cur = await S.get('cupwk');
  if (cur === W) return;
  const T = cur && cur === prevWeek(W) ? await S.get('w:' + cur) : null;
  const rows = T ? standings(T.sides).filter(r => r.n > 0) : [];
  await S.put({ cupwk: W, last: { week: prevWeek(W), win: rows.length ? rows[0].id : null, sides: rows } });
  if (cur) await S.delete('w:' + cur);
  let start;
  for (;;) {   // (a page at a time)
    const page = await S.list({ prefix: 'p:', limit: 512, ...(start ? { startAfter: start } : {}) });
    if (!page.size) break;
    const old = [];
    for (const [k, p] of page) { start = k; if (!p || now - (p.seen || 0) > CUP.idleDays * DAY) old.push(k); }
    for (let i = 0; i < old.length; i += 128) await S.delete(old.slice(i, i + 128));
    if (page.size < 512) break;
  }
}

async function board(S, W, now, P) {
  const got = await S.get(['w:' + W, 'last']), T = got.get('w:' + W) || { sides: {} };
  const out = { week: W, ends: weekEnds(now), cap: CUP.dayCap, sides: standings(T.sides), last: got.get('last') || { week: prevWeek(W), win: null, sides: [] } };
  if (P !== undefined) out.me = P ? mine(P, W, now) : null;
  return out;
}
// what a browser sees of its own record
function mine(P, W, now) {
  const d = chicagoDay(now), next = P.chg ? P.chg + CUP.changeDays * DAY : 0;
  return { side: P.side, week: P.wk === W ? r2(P.wpts) : 0, today: P.day === d ? r2(P.dpts) : 0, next: next > now ? next : 0 };
}

export async function cup(ctx, req, url, mem) {
  const S = ctx.storage, now = Date.now(), path = url.pathname.replace(/\/+$/, '');
  if (req.method === 'GET' && path === '/cup') { const W = weekOf(now); await roll(S, W, now); return json(await board(S, W, now)); }
  if (req.method !== 'POST' || !['/cup', '/cup/side', '/cup/add'].includes(path)) return json({ error: 'not found' }, 404);
  let o; try { o = JSON.parse((await req.text()).slice(0, 300)); } catch { return json({ error: 'bad body' }, 400); }
  if (!o || !validId(o.id)) return json({ error: 'bad id' }, 400);
  const h = await hashId(o.id, 'cup');   // (before any storage call: the rest runs as one step)
  // requests per browser, any kind (memory only, like /e)
  const R = mem.rate || (mem.rate = new Map()), r = R.get(h);
  if (r && now - r.t0 < CUP.windowMs) { if (++r.n > CUP.perWindow) return json({ error: 'slow down' }, 429); }
  else { if (R.size > 50_000) R.clear(); R.set(h, { t0: now, n: 1 }); }
  const W = weekOf(now);
  await roll(S, W, now);
  const PK = 'p:' + h, P = (await S.get(PK)) || null;
  if (path === '/cup') return json(await board(S, W, now, P));

  if (path === '/cup/side') {
    if (!Object.hasOwn(SIDE, o.side)) return json({ error: 'no such side' }, 400);
    if (!P) { const p = { side: o.side, chg: 0, seen: now, wk: W, wpts: 0, day: '', dpts: 0, last: 0, cs: [] }; await S.put(PK, p); return json({ ok: true, ...mine(p, W, now) }); }
    if (P.side !== o.side) {
      // the first change is free (a mis-tap); after that one change a week
      if (P.chg && now - P.chg < CUP.changeDays * DAY) return json({ error: 'once a week', next: P.chg + CUP.changeDays * DAY }, 429);
      P.side = o.side; P.chg = now;
    }
    P.seen = now; await S.put(PK, P);
    return json({ ok: true, ...mine(P, W, now) });
  }

  // POST /cup/add
  const ch = o.ch;
  if (typeof ch !== 'number' || !Number.isFinite(ch) || ch <= 0 || ch > CUP.maxAdd) return json({ error: 'bad credit hours' }, 400);
  let p = P;
  if (!p) {   // (a browser the server has forgotten, or never heard pick: the side the game says it is on)
    if (!Object.hasOwn(SIDE, o.side)) return json({ error: 'pick a side' }, 400);
    p = { side: o.side, chg: 0, seen: now, wk: W, wpts: 0, day: '', dpts: 0, last: 0, cs: [] };
  }
  if (now - (p.last || 0) < CUP.gapMs) return json({ error: 'slow down' }, 429);
  const d = chicagoDay(now);
  if (p.day !== d) { p.day = d; p.dpts = 0; }
  if (p.wk !== W) { p.wk = W; p.wpts = 0; p.cs = []; }
  const add = r2(Math.min(ch, CUP.dayCap - p.dpts));
  p.last = now; p.seen = now;
  if (add <= 0) { await S.put(PK, p); return json({ ok: true, added: 0, ...mine(p, W, now) }); }
  p.dpts = r2(p.dpts + add); p.wpts = r2(p.wpts + add);
  const T = (await S.get('w:' + W)) || { sides: {} }, t = T.sides[p.side] || (T.sides[p.side] = { pts: 0, n: 0 });
  t.pts = r2(t.pts + add);
  if (!p.cs.includes(p.side)) { p.cs.push(p.side); t.n++; }   // an active player of that side this week
  await S.put({ [PK]: p, ['w:' + W]: T });
  return json({ ok: true, added: add, ...mine(p, W, now) });
}
