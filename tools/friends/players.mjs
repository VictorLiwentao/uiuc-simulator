// Several players at once in one Chrome, each with a browser of their own, joined by a wire inside the test instead of the
// internet: nothing goes out. open(name, { room, saved, first }) → a page that is playing; the page's own code does the rest.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { ALONE, SETTLED } from '../page-prelude.mjs';
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
// joinRoom as the game knows it (Trystero's), over window.__out / window.__in
const WIRE = (id) => {
  let room = null, k = 0; const wire = (m) => window.__out(JSON.stringify({ ...m, from: id, room: m.room || (room && room.name) }));
  window.__wire = { joinRoom(cfg, name) {
    const acts = {}, joins = [], leaves = [], at = new Set(); const R = room = { name, k: ++k, at };
    R.get = (m) => { if (m.room !== name || room !== R) return; if (m.sys === 'hi' || m.sys === 'here') { if (!at.has(m.from)) { at.add(m.from); if (m.sys === 'hi') wire({ sys: 'here', to: m.from }); for (const f of joins) f({ peerId: m.from }); } return; } if (m.sys === 'bye') { if (at.delete(m.from)) for (const f of leaves) f({ peerId: m.from }); return; } if (at.has(m.from)) for (const f of acts[m.t] || []) f(m.data, { peerId: m.from }); };
    setTimeout(() => wire({ sys: 'hi' }), 120);
    return { getSelf: async () => ({ peerId: id }), makeAction(t) { const hs = acts[t] = []; return { send: async (data, o) => { if (room === R) wire({ t, data, to: (o && o.target) || null }); }, onMessage(f) { hs.push(f); } }; },
      onPeerJoin(f) { joins.push(f); }, onPeerLeave(f) { leaves.push(f); }, onError() {}, leave() { if (room === R) { wire({ sys: 'bye', room: name }); room = null; } } };
  } };
  window.__in = (m) => { if (room && (!m.to || m.to === id)) room.get(m); };
};
export const SNOW = { current: { temperature_2m: 25, weather_code: 73, cloud_cover: 95, wind_speed_10m: 12, wind_direction_10m: 270, precipitation: 0.4, snow_depth: 0.08 } };

export async function campus(dist = 'dist', { size = [960, 540], quality = 'low', sky = SNOW } = {}) {
  const port = await freePort(), srv = spawn('node', ['tools/serve.mjs', String(port), dist], { stdio: 'ignore' }), url = `http://localhost:${port}/`, P = {}, errs = []; await wait(500);
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 120000, args: ['--use-angle=metal', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
  const relay = (from, s) => { const m = JSON.parse(s); for (const n in P) if (n !== from) P[n].evaluate((m) => window.__in && window.__in(m), m).catch(() => {}); };
  const C = { b, url, P, errs,
    // link: the address they open (default: the plain game); saved: what their browser remembers; play: also press Play
    async open(n, { link = url, saved = {}, play = true, first = false } = {}) {
      const ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: size[0], height: size[1] }); await p.evaluateOnNewDocument(ALONE); if (!first) await p.evaluateOnNewDocument(SETTLED);
      await p.evaluateOnNewDocument((s, q) => { if (localStorage.getItem('uiuc.t')) return; localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('uiuc.t', '1'); localStorage.setItem('uiuc.mp', '1'); localStorage.setItem('uiuc.quality', q); }, { ...(first ? {} : { 'uiuc.guide': '{"st":"done"}' }), 'uiuc.name': n, ...saved }, quality);
      await p.evaluateOnNewDocument(() => { window.__clip = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => { window.__clip = s; } } }); });
      await p.exposeFunction('__out', (m) => relay(n, m)); await p.evaluateOnNewDocument(WIRE, 'peer-' + n.replace(/\W/g, '')); await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
      p.on('request', (r) => { const u = r.url(); if (/api\.open-meteo\.com/.test(u)) return r.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(sky) }); return u.startsWith(url) || /^(data|blob):/.test(u) ? r.continue() : r.abort('blockedbyclient'); });
      p.on('pageerror', (e) => errs.push(`${n}: ${(e.stack || e.message).split('\n').slice(0, 3).join(' | ')}`)); const cdp = await p.createCDPSession(); await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      const L = new URL(link); L.searchParams.set('debug', ''); await p.goto(L.href, { waitUntil: 'load' }); P[n] = p; await p.waitForFunction('window.__ready === true', { timeout: 110000, polling: 200 });
      if (play) { await p.evaluate(() => (game.share && game.share.pending ? game.share.play() : game.hud.startPlay())); await p.waitForFunction('!game.arriving && game.state === "play"', { timeout: 60000, polling: 100 }); } return p;
    },
    async gone(n) { const p = P[n]; delete P[n]; for (const o in P) await P[o].evaluate((id) => window.__in({ sys: 'bye', from: id, room: game.mp.room && game.mp.roomId() }), 'peer-' + n.replace(/\W/g, '')); await p.browserContext().close(); },
    async close() { await b.close().catch(() => {}); srv.kill(); } };
  return C;
}
