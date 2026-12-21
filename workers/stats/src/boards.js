// Weekly race boards, in the same Durable Object instance as the race ghosts (ghosts.js): every run that passes the ghost
// checks also goes on its course's board for the week (Monday 00:00 to Monday 00:00 in Champaign, src/compete/rules.js).
//   POST /board/<course>  body (plain text): {"id", "mode", "t", "rec", "n"}   a finished run, as POST /ghost/<course>
//                         (the same checks and limits; ghosts.js), plus n: the player's name for the board ("" or left
//                         out: shown as "A visitor"). Answers {"ok", "best", "today", "week": {"rank", "of", "t", "pb"}}:
//                         where the browser's best this week stands (rank 1 is fastest; equal times share a rank).
//   GET  /board           {"week", "ends", "courses": {<course>: {"top": [{"n", "t"}], "of", "last": {"week", "top"}}}}
//                         this week's ten fastest per course, how many raced it, and last week's top three
//   POST /board  body: {"id"}   the same, and for each course the browser has raced this week "me": {"t", "rank"}
// One entry per browser per course a week: its best time and the name it last raced under. Names are checked with the
// game's own rules (src/social/filter.js: length, characters, rude words, handles and links); one that fails shows as
// "A visitor". What is stored: wk (the week the boards are for); for each course wb:<week>:<course> (the ten fastest
// and every best time, sorted) and we:<week>:<course>:<h> (one browser's best time and name), where h is a salted
// hash of the browser id, never the id itself; and wl:<course> (last week's top three: names and times). A new week
// clears the old one's keys.
import DATA from './courses.json' with { type: 'json' };
import { BOARD, weekOf, weekEnds, prevWeek } from '../../../src/compete/rules.js';
import { cleanName, okName } from '../../../src/social/filter.js';

const COURSES = Object.keys(DATA.courses);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);

// a browser's key on the boards: not its id (salted, so it can't be matched with the counts or the Hall Cup)
export async function hashId(id, salt) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + id)));
  return Array.from(b.slice(0, 10), x => x.toString(16).padStart(2, '0')).join('');
}
// the name a run goes on the board under: the player's name if it passes the game's own name rules, else none
export function boardName(n) { const c = typeof n === 'string' ? cleanName(n) : ''; return c && okName(c) ? c : null; }

// where t would go in a sorted list (after any equal times) / how many are faster
function upper(a, t) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= t) lo = m + 1; else hi = m; } return lo; }
function lower(a, t) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return lo; }

// a new week: keep the old week's top three as last week's (only if it was the week right before), clear the rest
async function roll(S, W) {
  const cur = await S.get('wk');
  if (cur === W) return;
  const last = cur && cur === prevWeek(W) ? await S.get(COURSES.map(c => `wb:${cur}:${c}`)) : new Map();
  const put = { wk: W };
  for (const c of COURSES) { const B = last.get(`wb:${cur}:${c}`); put['wl:' + c] = { week: prevWeek(W), top: B ? B.top.slice(0, BOARD.last).map(e => ({ n: e.n, t: e.t })) : [] }; }
  await S.put(put);
  if (cur) for (const pre of [`we:${cur}:`, `wb:${cur}:`]) {
    for (;;) {   // (a page at a time, deleted 128 keys per call)
      const keys = [...(await S.list({ prefix: pre, limit: 512 })).keys()];
      if (!keys.length) break;
      for (let i = 0; i < keys.length; i += 128) await S.delete(keys.slice(i, i + 128));
    }
  }
}

// a run that passed the ghost checks goes on the board: { rank, of, t, pb } for the browser's best this week
export async function enterRun(S, course, h, name, t, now) {
  const W = weekOf(now);
  await roll(S, W);
  const EK = `we:${W}:${course}:${h}`, BK = `wb:${W}:${course}`;
  const got = await S.get([EK, BK]), E = got.get(EK) || null, B = got.get(BK) || { top: [], times: [] };
  const pb = !E || t < E.t, best = pb ? t : E.t;
  if (!E && B.times.length >= BOARD.maxEntries) return { rank: lower(B.times, t) + 1, of: B.times.length, t, pb: true };   // (full: ranked, not kept)
  if (pb) { const k = E ? lower(B.times, E.t) : -1; if (k >= 0 && B.times[k] === E.t) B.times.splice(k, 1); B.times.splice(upper(B.times, t), 0, t); }
  // the ten fastest: this browser's entry with its best and the name it raced under just now (equal times: first set first)
  const i = B.top.findIndex(e => e.h === h);
  if (pb || (i >= 0 && B.top[i].n !== name)) {
    const at = pb ? now : B.top[i].at, top = B.top.filter(e => e.h !== h);
    top.push({ h, n: name, t: best, at });
    top.sort((a, b) => a.t - b.t || a.at - b.at);
    B.top = top.slice(0, BOARD.top);
  }
  await S.put({ [EK]: { n: name, t: best, at: pb ? now : E.at }, [BK]: B });
  return { rank: lower(B.times, best) + 1, of: B.times.length, t: best, pb };
}

// GET / POST /board: every course's board this week (and, with an id, where that browser stands on each)
export async function boards(ctx, req) {
  const S = ctx.storage, now = Date.now();
  let h = null;
  if (req.method === 'POST') {
    const text = (await req.text()).slice(0, 200).trim();
    let id; try { const o = JSON.parse(text); id = typeof o === 'string' ? o : o && o.id; } catch { id = text; }
    if (!validId(id)) return json({ error: 'bad id' }, 400);
    h = await hashId(id, 'board');
  } else if (req.method !== 'GET') return json({ error: 'GET or POST' }, 405);
  const W = weekOf(now);
  await roll(S, W);
  const keys = COURSES.flatMap(c => [`wb:${W}:${c}`, 'wl:' + c, ...(h ? [`we:${W}:${c}:${h}`] : [])]);
  const got = await S.get(keys), courses = {};
  for (const c of COURSES) {
    const B = got.get(`wb:${W}:${c}`) || { top: [], times: [] }, L = got.get('wl:' + c) || { week: prevWeek(W), top: [] };
    const o = courses[c] = { top: B.top.map(e => ({ n: e.n, t: e.t })), of: B.times.length, last: L };
    const E = h && got.get(`we:${W}:${c}:${h}`);
    if (h) o.me = E ? { t: E.t, rank: lower(B.times, E.t) + 1 } : null;
  }
  return json({ week: W, ends: weekEnds(now), courses });
}
