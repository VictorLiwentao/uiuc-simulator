// UIUC Simulator stats Worker: how many people are playing right now, how many have ever played, and anonymous counts
// of how far a visit gets and what players try (where people drop off).
//   POST /hello  body: {"id": "..."}   a play session starts (counts a new player the first time an id is seen)
//   POST /ping   body: {"id": "..."}   still playing (every ~30 s)
//   POST /bye    body: "<id>"          left (sent with navigator.sendBeacon)
//   POST /e      body: {"id": "...", "s": "...", "k": ["open", "phone", ...]}   play-stat keys from one page load
//   GET  /stats                        JSON counts (the game reads this: keep its shape)
//   GET  /funnel                       JSON play-stat counts: today, the last 7 days, all time
//   GET  /                             a small stats page (?r=today | week | all)
//   /ghost/..., /board...              race ghosts and the weekly race boards: ghosts.js, boards.js (instance "ghosts")
//   /cup...                            the Hall Cup: cup.js (instance "cup")
// What is stored, and nothing else: u:<id> (when a random per-browser id was first seen), the counters total, plays,
// peak, since and d:<day>, and for play stats f:<day>:<key> and f:all:<key> (how many page loads sent that key), f:since
// and f:loadsince (when each count began). A key counts only if it is in KEYS below, once per page load. Where a page load came from counts with its
// "open" key as f:<day>:cc:<country> and, in the US, f:<day>:us:<state> (and the same under f:all:, from f:geosince): the
// country and state Cloudflare gives every request (geo() below), never the IP, city or anything finer. Ids, page-load
// ids and who is online stay in memory only (for "playing now", de-duplicating and rate limits). No IPs, names,
// cookies, positions or free text.
// Bodies are plain text so browsers send them without a CORS preflight.
import { ghosts } from './ghosts.js';
import { boards } from './boards.js';
import { cup } from './cup.js';

const ORIGINS = ['https://illinoissimulator.com', 'https://www.illinoissimulator.com', 'https://victorliwentao.github.io'];
const ONLINE_MS = 70_000;

function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGINS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return { 'Access-Control-Allow-Origin': ok ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    // race ghosts and boards, and the Hall Cup, live in instances of their own of the same class, apart from the counts
    const stub = env.STATS.get(env.STATS.idFromName(instanceFor(new URL(req.url).pathname)));
    const res = await stub.fetch(withGeo(req));
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(cors(req))) h.set(k, v);
    return new Response(res.body, { status: res.status, headers: h });
  },
};

// which Durable Object instance (by name) answers a path
export const instanceFor = (p) => (/^\/(ghost|board)(\/|$)/.test(p) ? 'ghosts' : /^\/cup(\/|$)/.test(p) ? 'cup' : 'global');

// ------------------------------------------------------------------ where a visit comes from
// Cloudflare puts the visitor's country (ISO code; T1 = Tor) and, in the US, the state code on every request as req.cf.
// The Worker hands them to the counts as one header it always sets itself (so a browser can't send its own):
// "US-IL", "CA", or "" when Cloudflare doesn't know.
const GEO = 'x-uiuc-geo';
export function withGeo(req) {
  const cf = req.cf || {}, c = /^[A-Z][A-Z0-9]$/.test(cf.country || '') ? cf.country : '';
  const st = c === 'US' && US_STATES.has(cf.regionCode) ? cf.regionCode : '';
  const h = new Headers(req.headers); h.set(GEO, st ? `US-${st}` : c);
  return new Request(req, { headers: h });
}
// the 50 states and DC (territories such as Puerto Rico have country codes of their own)
const US_STATES = new Map(Object.entries({
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}));
// the geo keys for a request that reached the counts ([] when unknown)
function geoKeys(req) {
  const g = req.headers.get(GEO) || '', m = /^([A-Z][A-Z0-9])(?:-([A-Z]{2}))?$/.exec(g);
  if (!m) return [];
  return m[2] && m[1] === 'US' && US_STATES.has(m[2]) ? ['cc:US', 'us:' + m[2]] : ['cc:' + m[1]];
}
let regionNames; try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { /* codes only */ }
const countryName = (c) => { if (c === 'T1') return 'Tor network'; try { return (regionNames && regionNames.of(c)) || c; } catch { return c; } };

// ------------------------------------------------------------------ play-stat keys
// Every key the game may send to POST /e: [key, section of the stats page, label]. Anything else is ignored, so a new
// key is one line here (src/stats.js sends it at most once per page load).
const DEVICES = [['phone', 'Phones'], ['tablet', 'Tablets'], ['desktop', 'Computers']];
const STAGES = [['open', 'Opened the page'], ['ready', 'Title screen up'], ['play', 'Started playing'], ['m1', 'Played 1 min'], ['m5', 'Played 5 min'], ['m15', 'Played 15 min'], ['m30', 'Played 30 min']];
// between opening the page and the title: what had arrived (counted later than the rest: f:loadsince)
const LOADING = [['code', 'Game code arrived'], ['map', 'Campus map arrived'], ['built', 'Campus built']];
const KEYS = [
  ...STAGES.map(([k, l]) => [k, 'funnel', l]), ...LOADING.map(([k, l]) => [k, 'loading', l]),
  ...[...STAGES, ...LOADING].flatMap(([k]) => DEVICES.map(([d]) => [k + '@' + d, 'split', ''])),   // the same stages per device
  ['new', 'who', 'First visit'], ['back', 'who', 'Came back'],
  ...DEVICES.map(([d, l]) => [d, 'device', l]),
  ['load10', 'load', 'Under 10 s'], ['load20', 'load', '10 to 20 s'], ['load40', 'load', '20 to 40 s'], ['load80', 'load', '40 to 80 s'],
  ['load-slow', 'load', 'Over 80 s'], ['load-bg', 'load', 'In a background tab'],
  // left before the title was up: how long the page had been looked at; and what kept the title from coming up (the
  // game's start.js: a problem it put right by itself counts here too, and err-load only if the player was told)
  ['left-5', 'left', 'Within 5 s'], ['left-15', 'left', '5 to 15 s'], ['left-30', 'left', '15 to 30 s'], ['left-60', 'left', '30 to 60 s'], ['left-long', 'left', 'After a minute'],
  ['left-back', 'again', 'Came back and saw the title'],
  ['fail-gl', 'fail', 'No WebGL 2 in the browser'], ['fail-code', 'fail', 'Game code did not arrive'], ['fail-map', 'fail', 'Campus map did not arrive'],
  ['fail-old', 'fail', 'Page from before an update'], ['fail-gpu', 'fail', 'Lost the 3D context'], ['fail-js', 'fail', 'Script error'],
  ['fail-killed', 'fail', 'Stopped by the browser'], ['fail-stuck', 'fail', 'Nothing moved for a while'], ['fail-ok', 'fail', 'Fine on a second try'],
  // page loads that are not visits: loaded ahead or in a background tab (a visit once it is looked at), and crawlers
  ['unseen', 'other', 'Loaded out of sight'], ['seen', 'other', 'Looked at later'], ['bot', 'other', 'Crawlers and test browsers'],
  ['q-low', 'quality', 'Low'], ['q-medium', 'quality', 'Medium'], ['q-high', 'quality', 'High'],
  ['err-load', 'error', 'Loading failed'], ['err-crash', 'error', 'Browser ran out of memory'], ['err-gpu', 'error', 'Lost the 3D context'], ['err-js', 'error', 'Script error'],
  ['suit', 'act', 'Illini Suit'], ['boost', 'act', 'Boosted mode'], ['swing', 'act', 'Swung on a web'], ['glide', 'act', 'Glided or paraglided'],
  ['cannon', 'act', 'Cannon'], ['travel', 'act', 'Fast travel'], ['bike', 'act', 'Bike'], ['board', 'act', 'Hoverboard'],
  ['interior', 'act', 'Went inside'], ['tunnels', 'act', 'Steam tunnels'], ['race', 'act', 'Started a race'], ['race-finish', 'act', 'Finished a race'],
  ['quest', 'act', 'Took a quest'], ['quest-done', 'act', 'Finished a quest'], ['journal', 'act', 'Journal goal'], ['collect', 'act', 'Block I token'],
  ['secret', 'act', 'Found a secret'], ['feed', 'act', 'Fed a squirrel'], ['chime', 'act', 'Chime Hero song'], ['golf', 'act', 'Disc golf'],
  ['event', 'act', 'Campus event'], ['shop', 'act', 'Acorn shop'], ['share', 'act', 'Shared a link'], ['link', 'act', 'Came from a shared link'],
  ['daily', 'act', 'Daily challenge'],
  ['inst-offer', 'act', 'Offered the Home Screen app'], ['inst-yes', 'act', 'Added it to the Home Screen'], ['inst-launch', 'act', 'Opened from the Home Screen'],
  ['sill', 'act', 'Hung a squirrel feeder'], ['sill-collect', 'act', 'Collected feeder gifts'],
  ['streak', 'act', 'Banked a Sky Streak'], ['streak5', 'act', 'Sky Streak of 5x or more'], ['grad', 'act', 'Graduated'],
  // coming back: days since that browser's first visit, each browser once a day (the game's stats.js)
  ['ret-d1', 'return', 'The next day'], ['ret-w1', 'return', '2 to 7 days later'], ['ret-m1', 'return', '8 to 30 days later'], ['ret-old', 'return', 'Over 30 days later'],
  // how far players get in credit hours: semesters 2-20 reached (9 is graduation)
  ...Array.from({ length: 19 }, (_, i) => [`sem${i + 2}`, 'sem', i + 2 === 9 ? 'Graduated' : `Semester ${i + 2}`]),
  // the guided start: steps 1-9 shown, done or skipped, and finished
  ...Array.from({ length: 9 }, (_, i) => ['show', 'done', 'skip'].map(p => [`g${i + 1}-${p}`, 'guide', `Step ${i + 1}`])).flat(),
  ['g-finish', 'guide', 'Finished the guide'],
];
const ALLOW = new Map(KEYS.map(([k, g, l]) => [k, { g, l }]));
const LATER = new Set(['loading', 'left', 'again', 'fail', 'other']);   // sections counted from f:loadsince on
const MAX_KEYS = 40;
const RATE = { ms: 10 * 60e3, n: 40 };   // POST /e per id: ~20 in 10 min is a busy player (30 s cycle plus page hides)
const SESSION_MS = 12 * 3600e3;          // forget a page load's sent keys after this (a page open longer just stops counting twice)

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);
const validS = (s) => typeof s === 'string' && /^[a-z0-9]{8,32}$/.test(s);
// calendar day in Champaign
const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(ms));
// the n calendar days up to and including d (by date, so a daylight-saving change never skips or repeats one)
const daysTo = (d, n) => { const [y, m, dd] = d.split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1, dd - i)).toISOString().slice(0, 10)); };

async function readId(req) {
  const t = (await req.text()).slice(0, 200).trim();
  try { const o = JSON.parse(t); return typeof o === 'string' ? o : o && o.id; } catch { return t; }
}

export class Stats {
  constructor(ctx) {
    this.ctx = ctx;
    this.seen = new Map();   // id -> last time heard from (memory only; online players re-ping every 30 s)
    this.sess = new Map();   // page-load id -> { id, t, k: Set of keys counted } (memory only)
    this.rate = new Map();   // id -> { t0, n } POST /e requests in the current window (memory only)
    this.swept = 0;
    this.cupMem = {};        // the Hall Cup's per-browser request counts (memory only)
  }
  prune(now) { for (const [id, t] of this.seen) if (now - t > ONLINE_MS) this.seen.delete(id); }
  sweep(now) {
    if (now - this.swept < 5 * 60e3) return; this.swept = now;
    for (const [s, v] of this.sess) if (now - v.t > SESSION_MS) this.sess.delete(s);
    for (const [id, v] of this.rate) if (now - v.t0 > RATE.ms) this.rate.delete(id);
  }
  async bump(key, by = 1) { const v = ((await this.ctx.storage.get(key)) || 0) + by; await this.ctx.storage.put(key, v); return v; }
  async summary(now) {
    const s = this.ctx.storage;
    const [total, plays, peak, since, today] = await Promise.all([s.get('total'), s.get('plays'), s.get('peak'), s.get('since'), s.get('d:' + day(now))]);
    return { online: this.seen.size, total: total || 0, plays: plays || 0, today: today || 0, peak: peak || 0, since: since || null };
  }
  async notePeak() { const peak = (await this.ctx.storage.get('peak')) || 0; if (this.seen.size > peak) await this.ctx.storage.put('peak', this.seen.size); }

  // POST /e: count each allowed key once per page load, for the day and for all time
  async events(req, now) {
    let o; try { o = JSON.parse((await req.text()).slice(0, 2000)); } catch { return json({ error: 'bad body' }, 400); }
    if (!o || !validId(o.id) || !validS(o.s) || !Array.isArray(o.k) || o.k.length > MAX_KEYS) return json({ error: 'bad body' }, 400);
    this.sweep(now);
    const r = this.rate.get(o.id);
    if (r && now - r.t0 < RATE.ms) { if (++r.n > RATE.n) return json({ error: 'slow down' }, 429); } else this.rate.set(o.id, { t0: now, n: 1 });
    let ss = this.sess.get(o.s);
    if (ss && ss.id !== o.id) return json({ error: 'bad body' }, 400);
    if (!ss) {
      if (this.sess.size >= 50_000) this.sess.delete(this.sess.keys().next().value);   // (a hard cap on memory: the oldest goes)
      this.sess.set(o.s, ss = { id: o.id, t: now, k: new Set() });
    }
    ss.t = now;
    // (decided before any storage wait, so two copies of one batch arriving together still count once)
    const add = [...new Set(o.k.filter(k => typeof k === 'string' && ALLOW.has(k) && !ss.k.has(k)))];
    for (const k of add) ss.k.add(k);
    if (!add.length) return json({ ok: true, n: 0 });
    // where the page load came from, once, with its "open" (so the shares are of page opens)
    const geo = add.includes('open') ? geoKeys(req) : [];
    const s = this.ctx.storage, d = day(now), names = [...add, ...geo].flatMap(k => ['f:' + d + ':' + k, 'f:all:' + k]);
    const [cur, since, geoSince, loadSince] = await Promise.all([s.get(names), s.get('f:since'), s.get('f:geosince'), s.get('f:loadsince')]);
    const put = {}; for (const n of names) put[n] = (cur.get(n) || 0) + 1;
    if (!since) put['f:since'] = d;
    if (geo.length && !geoSince) put['f:geosince'] = d;
    if (!loadSince && add.some(k => LATER.has(ALLOW.get(k).g))) put['f:loadsince'] = d;
    await s.put(put);
    return json({ ok: true, n: add.length });
  }
  // counts of every key under a prefix ('f:<day>:' or 'f:all:')
  async counts(prefix) {
    const out = {};
    for (const [k, v] of await this.ctx.storage.list({ prefix })) out[k.slice(prefix.length)] = v;
    return out;
  }
  async funnel(now) {
    const days = daysTo(day(now), 7);
    const [per, all, since, geoSince, loadSince] = await Promise.all([Promise.all(days.map(d => this.counts('f:' + d + ':'))), this.counts('f:all:'), ...['f:since', 'f:geosince', 'f:loadsince'].map(k => this.ctx.storage.get(k))]);
    const week = {}; for (const c of per) for (const [k, v] of Object.entries(c)) week[k] = (week[k] || 0) + v;
    return { since: since || null, geoSince: geoSince || null, loadSince: loadSince || null, day: days[0], today: per[0], week, all, days: Object.fromEntries(days.map((d, i) => [d, per[i]])) };
  }

  async fetch(req) {
    const url = new URL(req.url), now = Date.now();
    if (url.pathname.startsWith('/ghost') || /^\/board\/./.test(url.pathname)) return ghosts(this.ctx, req, url);
    if (/^\/board\/?$/.test(url.pathname)) return boards(this.ctx, req);
    if (/^\/cup(\/|$)/.test(url.pathname)) return cup(this.ctx, req, url, this.cupMem);
    this.prune(now);
    if (req.method === 'POST' && url.pathname === '/hello') {
      const id = await readId(req); if (!validId(id)) return json({ error: 'bad id' }, 400);
      const s = this.ctx.storage;
      if (!(await s.get('since'))) await s.put('since', day(now));
      if (!(await s.get('u:' + id))) { await s.put('u:' + id, now); await this.bump('total'); }
      await this.bump('plays'); await this.bump('d:' + day(now));
      this.seen.set(id, now); await this.notePeak();
      return json(await this.summary(now));
    }
    if (req.method === 'POST' && url.pathname === '/ping') {
      const id = await readId(req); if (!validId(id)) return json({ error: 'bad id' }, 400);
      this.seen.set(id, now); await this.notePeak();
      return json({ online: this.seen.size });
    }
    if (req.method === 'POST' && url.pathname === '/bye') {
      const id = await readId(req); if (validId(id)) this.seen.delete(id);
      return json({ ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/e') return this.events(req, now);
    if (req.method === 'GET' && url.pathname === '/stats') return json(await this.summary(now));
    if (req.method === 'GET' && url.pathname === '/funnel') return json(await this.funnel(now));
    if (req.method === 'GET' && url.pathname === '/') {
      const r = ['today', 'week', 'all'].includes(url.searchParams.get('r')) ? url.searchParams.get('r') : 'week';
      return new Response(page(await this.summary(now), await this.funnel(now), r), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    return json({ error: 'not found' }, 404);
  }
}

// ------------------------------------------------------------------ the stats page
const n = (v) => Number(v || 0).toLocaleString('en-US');
const pct = (a, b) => (b ? Math.round((100 * (a || 0)) / b) : 0);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const label = (k) => (ALLOW.get(k) || {}).l || k;
const group = (g) => KEYS.filter(r => r[1] === g).map(r => r[0]);
// one bar: label, a track filled to p %, and the count with its share
const bar = (l, v, of, cls = '') => `<div class="row ${cls}"><span class="l">${esc(l)}</span><span class="tr"><i style="width:${Math.min(100, pct(v, of))}%"></i></span><span class="v">${n(v)}<b>${pct(v, of)}%</b></span></div>`;
// one stacked bar of shares (new vs returning, devices, quality) with a legend under it
function split(title, keys, c) {
  const tot = keys.reduce((a, k) => a + (c[k] || 0), 0);
  const seg = keys.map((k, i) => `<i class="s${i}" style="width:${pct(c[k], tot)}%"></i>`).join('');
  const leg = keys.map((k, i) => `<span><i class="s${i}"></i>${esc(label(k))} <b>${pct(c[k], tot)}%</b></span>`).join('');
  return `<div class="c sp"><div class="k">${esc(title)}</div><div class="stk">${tot ? seg : ''}</div><div class="leg">${leg}</div></div>`;
}

function page(s, f, r) {
  const c = r === 'today' ? f.today : r === 'all' ? f.all : f.week, opens = c.open || 0, plays = c.play || 0;
  const range = [['today', 'Today'], ['week', 'Last 7 days'], ['all', 'All time']].map(([k, l]) => `<a href="?r=${k}"${k === r ? ' class="on"' : ''}>${l}</a>`).join('');
  const funnel = STAGES.map(([k, l]) => bar(l, c[k], opens, k === 'open' ? 'top' : '')).join('');
  const byDev = DEVICES.filter(([d]) => c['open@' + d]).map(([d, l]) => {
    const o = c['open@' + d];
    return `<tr><th>${esc(l)}</th><td>${n(o)}</td>${['ready', 'play', 'm5'].map(k => `<td>${pct(c[k + '@' + d], o)}%</td>`).join('')}</tr>`;
  }).join('');
  const ready = c.ready || 0, loads = group('load');
  const acts = group('act').map(k => [k, c[k] || 0]).sort((a, b) => b[1] - a[1]);
  const guide = Array.from({ length: 9 }, (_, i) => i + 1).filter(i => c[`g${i}-show`] || c[`g${i}-done`] || c[`g${i}-skip`])
    .map(i => `<tr><th>Step ${i}</th><td>${n(c[`g${i}-show`])}</td><td>${n(c[`g${i}-done`])}</td><td>${n(c[`g${i}-skip`])}</td></tr>`).join('');
  const errs = group('error');
  // the next-day rate: today's "came back the next day" over yesterday's first visits (a range: over its first visits)
  const ys = Object.keys(f.days || {})[1], newBase = r === 'today' ? ((f.days || {})[ys] || {}).new || 0 : c.new || 0;
  const rets = group('return'), anyRet = rets.some(k => c[k]);
  const sems = group('sem').filter(k => c[k]);
  const sec = (h, sub, body) => `<section><h2>${h}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</section>`;
  const none = '<p class="none">Nothing counted yet.</p>';
  // where visits come from: countries, then US states (each a share of the page opens it knows a place for)
  const top = (pre) => Object.entries(c).filter(([k]) => k.startsWith(pre)).map(([k, v]) => [k.slice(pre.length), v]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const ccs = top('cc:'), sts = top('us:'), ccTot = ccs.reduce((a, [, v]) => a + v, 0), usTot = c['cc:US'] || 0;
  const geoSub = (tot, what) => `Share of ${n(tot)} page opens${what}${f.geoSince ? ` · counting since ${f.geoSince}` : ''}`;
  const where = !ccs.length ? sec('Where visits come from', f.geoSince ? '' : 'Counting starts with the next visit', none) : [
    sec('Where visits come from', geoSub(ccTot, ''), `<div class="bars">${ccs.slice(0, 15).map(([cc, v]) => bar(countryName(cc), v, ccTot)).join('')}</div>${ccs.length > 15 ? `<p class="sub">and ${ccs.length - 15} more countries</p>` : ''}`),
    usTot ? sec('US states', geoSub(usTot, ' from the US'), sts.length ? `<div class="bars">${sts.map(([st, v]) => bar(US_STATES.get(st) || st, v, usTot)).join('')}</div>` : none) : '',
  ].join('');
  // from opening the page to the title: what arrived, who left before it was up, and what kept it from coming up
  const left = group('left'), gone = left.reduce((a, k) => a + (c[k] || 0), 0), fails = group('fail').filter(k => c[k]).sort((a, b) => c[b] - c[a]);
  const steps = [...group('loading'), 'ready'], notes = [
    c.unseen ? `${n(c.unseen)} loaded out of sight, ahead of time or in a background tab (${n(c.seen)} looked at later)` : '',
    c.bot ? `${n(c.bot)} by crawlers and test browsers` : ''].filter(Boolean).join('; ');
  const toTitle = !f.loadSince ? sec('Getting to the title', 'Counting starts with the next visit', none) : [
    sec('Getting to the title', `Share of page opens · counting since ${f.loadSince}${notes ? `. Not counted as page opens: ${notes}` : ''}`, `<div class="bars">${steps.map(k => bar(label(k), c[k], opens)).join('')}</div>${
      byDev ? `<div class="tw"><table><tr><th></th><td>Opened</td><td>Code</td><td>Map</td><td>Built</td><td>Title</td></tr>${DEVICES.filter(([d]) => c['open@' + d]).map(([d, l]) => `<tr><th>${esc(l)}</th><td>${n(c['open@' + d])}</td>${steps.map(k => `<td>${pct(c[k + '@' + d], c['open@' + d])}%</td>`).join('')}</tr>`).join('')}</table></div>` : ''}`),
    sec('Left before the title', gone ? `${n(gone)} left while it was loading, after this long; ${n(c['left-back'])} of them came back and saw the title` : '', gone ? `<div class="bars">${left.map(k => bar(label(k), c[k], opens)).join('')}</div>` : none),
    fails.length ? sec('What went wrong on the way', 'Share of page opens, also where the game put it right by itself', `<div class="bars">${fails.map(k => bar(label(k), c[k], opens, k === 'fail-ok' ? '' : 'err')).join('')}</div>`) : '',
  ].join('');
  const body = !opens ? `<section>${none}</section>` : [
    sec('How far visits get', 'Share of page opens that reached each point', `<div class="bars">${funnel}</div>`),
    `<div class="grid3">${split('Visitors', group('who'), c)}${split('Devices', group('device'), c)}${split('Graphics', group('quality'), c)}</div>`,
    byDev ? sec('By device', '', `<div class="tw"><table><tr><th></th><td>Opened</td><td>Title</td><td>Played</td><td>5 min</td></tr>${byDev}</table></div>`) : '',
    toTitle,
    where,
    sec('Loading time', 'Page open to title screen, share of titles reached', `<div class="bars">${loads.map(k => bar(label(k), c[k], ready)).join('')}</div>`),
    sec('What players try', plays ? 'Share of visits that started playing' : 'No one has started playing yet', plays ? `<div class="bars">${acts.map(([k, v]) => bar(label(k), v, plays)).join('')}</div>` : ''),
    sec('Coming back', anyRet ? `${pct(c['ret-d1'], newBase)}% came back the next day (of ${n(newBase)} first visits${r === 'today' ? ' yesterday' : ''}). Each browser counts once a day` : '', anyRet ? `<div class="bars">${rets.map(k => bar(label(k), c[k], newBase)).join('')}</div>` : none),
    sems.length ? sec('Semesters reached', 'Credit hours: share of visits that started playing', `<div class="bars">${sems.map(k => bar(label(k), c[k], plays)).join('')}</div>`) : '',
    sec('Guided start', c['g-finish'] ? `${n(c['g-finish'])} finished it (${pct(c['g-finish'], plays)}% of visits that played)` : '', guide ? `<div class="tw"><table><tr><th></th><td>Shown</td><td>Done</td><td>Skipped</td></tr>${guide}</table></div>` : none),
    sec('Problems', 'Share of page opens', `<div class="bars">${errs.map(k => bar(label(k), c[k], opens, 'err')).join('')}</div>`),
  ].join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>UIUC Simulator · stats</title><meta http-equiv="refresh" content="15">
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1a30;color:#f4ead8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
main{text-align:center;padding:24px;width:100%;max-width:720px;box-sizing:border-box}h1{font-family:"Iowan Old Style",Palatino,Georgia,serif;font-weight:400;font-size:34px;margin:0 0 6px}
.k{opacity:.7;letter-spacing:.18em;text-transform:uppercase;font-size:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:14px;margin-top:26px;max-width:720px}.nw{white-space:nowrap}
.c{background:rgba(244,234,216,.06);border:1px solid rgba(244,234,216,.14);border-radius:12px;padding:18px}.v{font-size:38px;font-weight:700;font-variant-numeric:tabular-nums}
.live .v{color:#ffb27a}a{color:#ffb27a}
.rule{height:1px;margin:38px 0 22px;background:linear-gradient(90deg,transparent,#c9a35c,transparent);opacity:.8}
.rg{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:rgba(244,234,216,.06);border:1px solid rgba(244,234,216,.14)}
.rg a{color:#f4ead8;opacity:.7;text-decoration:none;font-size:13px;padding:6px 14px;border-radius:999px}.rg a.on{opacity:1;background:#c9a35c;color:#0d1a30;font-weight:600}
section{margin-top:30px;text-align:left}h2{font-family:"Iowan Old Style",Palatino,Georgia,serif;font-weight:400;font-size:22px;margin:0}
.sub{opacity:.6;font-size:13px;margin:4px 0 12px}.none{opacity:.6;font-size:14px;text-align:center;margin:6px 0}
.bars{display:grid;gap:7px}.row{display:grid;grid-template-columns:minmax(0,13.5em) 1fr 6.6em;gap:12px;align-items:center;font-size:14px}
.row .l{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tr{height:10px;border-radius:5px;background:rgba(244,234,216,.08);overflow:hidden}
.tr i{display:block;height:100%;border-radius:5px;background:#ffb27a}.row.top .tr i{background:#c9a35c}.row.err .tr i{background:#e0705a}
.row .v{font-size:14px;font-weight:400;text-align:right;font-variant-numeric:tabular-nums;opacity:.9}.row .v b{display:inline-block;min-width:3.2em;font-weight:600}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-top:30px;text-align:left}.sp{padding:14px 16px}
.stk{display:flex;height:12px;border-radius:6px;overflow:hidden;background:rgba(244,234,216,.08);margin:12px 0 10px}.stk i{display:block;height:100%}
.leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px}.leg span{white-space:nowrap}.leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.s0{background:#ffb27a}.s1{background:#c9a35c}.s2{background:#7fa6d9}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
td,th{padding:7px 8px;text-align:right;border-bottom:1px solid rgba(244,234,216,.1)}th{text-align:left;font-weight:400}tr:first-child td{opacity:.6;font-size:12px;letter-spacing:.06em;text-transform:uppercase}
@media (max-width:480px){main{padding:20px 16px}.grid{grid-template-columns:1fr 1fr}.grid .live{grid-column:1/-1}
.bars{gap:9px}.row{grid-template-columns:1fr auto;gap:4px 10px}.row .l{white-space:normal}.row .tr{grid-column:1/-1;grid-row:2;height:8px}td,th{padding:7px 5px}}</style></head><body><main>
<div class="k">illinoissimulator.com</div><h1>UIUC Simulator</h1><div class="k">updates every 15 s${s.since ? ' · <span class="nw">counting since ' + s.since + '</span>' : ''}</div>
<div class="grid"><div class="c live"><div class="v">${n(s.online)}</div><div class="k">playing now</div></div>
<div class="c"><div class="v">${n(s.today)}</div><div class="k">plays today</div></div>
<div class="c"><div class="v">${n(s.total)}</div><div class="k">players ever</div></div>
<div class="c"><div class="v">${n(s.plays)}</div><div class="k">plays ever</div></div>
<div class="c"><div class="v">${n(s.peak)}</div><div class="k">most at once</div></div></div>
<div class="rule"></div><div class="k">Play stats${f.since ? ' · <span class="nw">counting since ' + f.since + '</span>' : ''}</div><div style="margin-top:12px"><nav class="rg">${range}</nav></div>
${body}
<p class="k" style="margin-top:34px"><a href="https://illinoissimulator.com">play</a> · anonymous counts only</p></main></body></html>`;
}
