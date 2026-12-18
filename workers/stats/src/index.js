// UIUC Simulator stats Worker: how many people are playing right now, and how many have ever played.
// Stores only random per-browser IDs and counters (no IPs, names, cookies or locations).
//   POST /hello  body: {"id": "..."}   a play session starts (counts a new player the first time an id is seen)
//   POST /ping   body: {"id": "..."}   still playing (every ~30 s)
//   POST /bye    body: "<id>"          left (sent with navigator.sendBeacon)
//   GET  /stats                        JSON counts
//   GET  /                             a small stats page
// Bodies are plain text so browsers send them without a CORS preflight.
import { ghosts } from './ghosts.js';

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
    // race ghosts live in their own instance of the same class (workers/stats/src/ghosts.js), apart from the counts
    const ghost = new URL(req.url).pathname.startsWith('/ghost');
    const stub = env.STATS.get(env.STATS.idFromName(ghost ? 'ghosts' : 'global'));
    const res = await stub.fetch(req);
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(cors(req))) h.set(k, v);
    return new Response(res.body, { status: res.status, headers: h });
  },
};

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const validId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);
// calendar day in Champaign
const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(ms));

async function readId(req) {
  const t = (await req.text()).slice(0, 200).trim();
  try { const o = JSON.parse(t); return typeof o === 'string' ? o : o && o.id; } catch { return t; }
}

export class Stats {
  constructor(ctx) {
    this.ctx = ctx;
    this.seen = new Map(); // id -> last time heard from (memory only; online players re-ping every 30 s)
  }
  prune(now) { for (const [id, t] of this.seen) if (now - t > ONLINE_MS) this.seen.delete(id); }
  async bump(key, by = 1) { const v = ((await this.ctx.storage.get(key)) || 0) + by; await this.ctx.storage.put(key, v); return v; }
  async summary(now) {
    const s = this.ctx.storage;
    const [total, plays, peak, since, today] = await Promise.all([s.get('total'), s.get('plays'), s.get('peak'), s.get('since'), s.get('d:' + day(now))]);
    return { online: this.seen.size, total: total || 0, plays: plays || 0, today: today || 0, peak: peak || 0, since: since || null };
  }
  async notePeak() { const peak = (await this.ctx.storage.get('peak')) || 0; if (this.seen.size > peak) await this.ctx.storage.put('peak', this.seen.size); }

  async fetch(req) {
    const url = new URL(req.url), now = Date.now();
    if (url.pathname.startsWith('/ghost')) return ghosts(this.ctx, req, url);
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
    if (req.method === 'GET' && url.pathname === '/stats') return json(await this.summary(now));
    if (req.method === 'GET' && url.pathname === '/') return new Response(page(await this.summary(now)), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    return json({ error: 'not found' }, 404);
  }
}

function page(s) {
  const n = (v) => Number(v || 0).toLocaleString('en-US');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>UIUC Simulator · stats</title><meta http-equiv="refresh" content="15">
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1a30;color:#f4ead8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
main{text-align:center;padding:24px}h1{font-family:"Iowan Old Style",Palatino,Georgia,serif;font-weight:400;font-size:34px;margin:0 0 6px}
.k{opacity:.7;letter-spacing:.18em;text-transform:uppercase;font-size:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin-top:26px;max-width:720px}
.c{background:rgba(244,234,216,.06);border:1px solid rgba(244,234,216,.14);border-radius:12px;padding:18px}.v{font-size:38px;font-weight:700;font-variant-numeric:tabular-nums}
.live .v{color:#ffb27a}a{color:#ffb27a}</style></head><body><main>
<div class="k">illinoissimulator.com</div><h1>UIUC Simulator</h1><div class="k">updates every 15 s${s.since ? ' · counting since ' + s.since : ''}</div>
<div class="grid"><div class="c live"><div class="v">${n(s.online)}</div><div class="k">playing now</div></div>
<div class="c"><div class="v">${n(s.today)}</div><div class="k">plays today</div></div>
<div class="c"><div class="v">${n(s.total)}</div><div class="k">players ever</div></div>
<div class="c"><div class="v">${n(s.plays)}</div><div class="k">plays ever</div></div>
<div class="c"><div class="v">${n(s.peak)}</div><div class="k">most at once</div></div></div>
<p class="k" style="margin-top:26px"><a href="https://illinoissimulator.com">play</a> · anonymous counts only</p></main></body></html>`;
}
