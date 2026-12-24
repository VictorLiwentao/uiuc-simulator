// Films the game: the page runs on a clock the tool moves (1/60 s a step, however long a picture takes), and every picture
// of the canvas goes to ffmpeg. So a clip is perfectly even on any computer. Used by tools/clip/clip.mjs.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { ALONE, SETTLED } from '../page-prelude.mjs';
const FF = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg';
// the clock: real until __hold(true); then performance.now, Date.now and the frames asked for move only with __tick
const CLOCK = () => {
  const P = performance, now0 = P.now.bind(P), date0 = Date.now, raf0 = window.requestAnimationFrame.bind(window); let on = false, v = 0, off = 0, D = 0, n = 1e6, Q = new Map();
  P.now = () => (on ? v : now0() + off); Date.now = () => (on ? Math.round(D + v) : date0() + Math.round(off));
  window.requestAnimationFrame = (f) => { const id = ++n; Q.set(id, f); if (!on) raf0((t) => { if (on || !Q.has(id)) return; Q.delete(id); f(t + off); }); return id; }; const c0 = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = (id) => { if (!Q.delete(id)) c0(id); };
  window.__hold = (h) => { if (h === on) return; if (h) { D = date0(); v = now0() + off; D += off - v; on = true; } else { off = v - now0(); on = false; const q = [...Q.values()]; Q.clear(); for (const f of q) window.requestAnimationFrame(f); } };
  window.__tick = (ms) => { v += ms; const q = [...Q.values()]; Q.clear(); for (const f of q) try { f(v); } catch (e) { console.error(e.stack || e); } };
};
export async function open(url, w, h, o = {}) {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], protocolTimeout: 120000 });
  const p = await b.newPage(), errors = []; await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(ALONE); await p.evaluateOnNewDocument(SETTLED); await p.evaluateOnNewDocument(CLOCK); await p.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0'));
  await p.setRequestInterception(true); p.on('request', r => (/^https:\/\/(stats\.illinoissimulator\.com|[a-z.]*cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue())); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?debug&q=high&wx=clear&t=${o.hour || 17.6}`); await p.waitForFunction('window.__ready === true', { timeout: 110000, polling: 200 }); await p.evaluate(() => { game.hud.startPlay(); const st = document.createElement('style'); st.textContent = 'body.film > *:not(canvas):not(.film-on) { visibility: hidden !important; } body.film > *:not(canvas):not(.film-on) * { visibility: hidden !important; }'; document.head.append(st); document.body.classList.add('film');
    // no badges over the campus, no beams over the races' starts: only the place
    game.signs.on = false; for (const q of game.fun.races.pads) q.position.y = -900; game.scene.traverse(o => { if (/^social-/.test(o.name)) o.scale.setScalar(1e-4); }); window.__bare = () => game.camera.layers.disable(1); });
  return { b, p, errors, close: async () => { await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); } };
}
// films `sec` seconds into a file; each(t) is run in the page before every step (a string: the body of a function of t and T)
// every sound the game asks for while it is filmed: [second, whose, what, with what] (tools/clip/clip.mjs plays them again)
const EARS = () => {
  if (window.__ears) return; window.__ears = []; let deep = 0; const f = game.fun, W = f.planets.W, own = { G: game.gadgets.audio, bird: game.cardinals.sound, lane: f.lane.sound, tower: f.tower.sound, tide: f.tide.sound, rink: f.rink.sound, WS: W && W.ws }, only = { bird: ['wings', 'feather', 'joined'] };
  for (const k in own) { const o = own[k]; if (!o) continue; for (let P = Object.getPrototypeOf(o); P && P !== Object.prototype; P = Object.getPrototypeOf(P)) for (const m of Object.getOwnPropertyNames(P)) { if (m === 'constructor' || Object.hasOwn(o, m) || typeof Object.getOwnPropertyDescriptor(P, m).value !== 'function' || (only[k] && !only[k].includes(m))) continue; const fn = P[m]; o[m] = function (...a) { if (!deep && window.__earT >= 0) { let j = null; try { j = JSON.stringify(a); } catch { /* not a thing to write down */ } if (j && j.length < 3000) window.__ears.push([+window.__earT.toFixed(3), k, m, JSON.parse(j)]); } deep++; try { return fn.apply(this, a); } finally { deep--; } }; } }
};
export async function film(p, file, sec, { each = '', fps = 60, crf = 13, sel = 'canvas' } = {}) {
  const n = Math.round(sec * fps), ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((ok, no) => ff.on('exit', c => (c ? no(new Error('ffmpeg ' + c)) : ok())));
  await p.evaluate(`(${EARS})()`); await p.evaluate((each, sel) => { window.__ears.length = 0; window.__hold(true); window.__each = new Function('t', 'dt', each); window.__cv = document.querySelector(sel); window.__shot = async (t, dt) => { window.__each(t, dt); window.__bare(); window.__earT = t; window.__tick(dt * 1000); const bl = await new Promise(r => window.__cv.toBlob(r, 'image/jpeg', 0.95)), u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); }; }, each, sel);
  for (let i = 0; i < n; i++) { const s = await p.evaluate((t, dt) => window.__shot(t, dt), i / fps, 1 / fps); if (!ff.stdin.write(Buffer.from(s, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await end; const ears = await p.evaluate(() => { window.__earT = -1; window.__hold(false); return window.__ears; }); fs.writeFileSync(file.replace(/\.mp4$/, '.json'), JSON.stringify(ears)); return n;
}
