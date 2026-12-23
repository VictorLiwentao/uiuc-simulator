// npm run sound: is what you do heard over the music, does anything clip, does every note fit its harmony?
//
//   node tools/sound-check.mjs [--only <text>] [--out <folder>] [--notes] [--port 8390]
//
// 1. The notes (plain node): half an hour of every mood from src/audio/score.js, each note held against its chord.
// 2. The mix: the real graph (src/acts/audio.js, src/audio/*, src/music.js, src/gadgets/audio.js) in an
//    OfflineAudioContext in Chrome. Each scene is rendered twice, the score alone and the effects alone, both with the
//    score making room as it does in the game, and measured as LUFS (ITU-R BS.1770). A sound that goes on must be
//    ABOVE.steady LU over the score, a single one ABOVE.hit at its loudest 0.4 s (src/audio/mixer.js). A third render
//    with everything at full volume must stay under full scale.
// --out also writes each scene, mixed, as a WAV.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { Piece, MOODS, CH, pc } from '../src/audio/score.js';
import { ABOVE } from '../src/audio/mixer.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const only = arg('--only', ''), out = arg('--out', ''), PORT = +arg('--port', 8390); let bad = 0;
const fail = (...a) => { bad++; console.log('  FAIL', ...a); };

// ---------------------------------------------------------------- the notes
console.log('notes against their harmony (30 min of each mood)');
const GRID = 0.02;   // seconds a note may lie beside the beat where things move to it (w-bell)
for (const [mood, level] of Object.keys(MOODS).flatMap(m => (MOODS[m].world ? [0, 1, 2, 3, 'boss'] : MOODS[m].levels ? MOODS[m].levels.map((_, i) => i) : [0]).map(x => [m, x]))) {
  const P = new Piece(mood); P.level = +level || 0; P.boss = level === 'boss'; let t = 0, n = 0, out = 0, long = 0, off = 0, clash = 0, pairs = 0, rest = 0;
  while (t < 1800) {
    const ev = [], d = P.next(t, (i, at, m, v, dur) => { if (!Number.isFinite(at + m + v + dur)) throw new Error(`${P.name}: a broken note from ${i}`); if (m) ev.push({ i, at, m, dur }); });
    if (P.sec.rest) rest += d;
    for (const e of ev) {
      const k = (e.at - t) / P.st, g = P.seg.find(q => k < q.z - 0.4) || P.seg[P.seg.length - 1], r = P.tk + g.ch.r; n++;
      if (!g.ch.sc.some(x => pc(r + x) === pc(e.m))) out++;
      if (e.dur / P.st >= 6) { long++; if (![...g.ch.ct, ...g.ch.ex].some(x => pc(r + x) === pc(e.m))) off++; }
    }
    const H = ev.filter(e => e.dur / P.st >= 3);
    for (let a = 0; a < H.length; a++) for (let b = a + 1; b < H.length; b++) if (Math.min(H[a].at + H[a].dur, H[b].at + H[b].dur) - Math.max(H[a].at, H[b].at) > P.st * 1.5) { pairs++; const x = Math.abs(H[a].m - H[b].m); if (x === 1 || x === 13) clash++; }
    t += d;
  }
  console.log(`  ${(mood + (level || '')).padEnd(13)} ${String(n).padStart(6)} notes, ${out} outside the scale, ${off} of ${long} long ones off the chord, ${clash} of ${pairs} pairs a semitone apart, silent ${Math.round(rest / t * 100)} % of the time`);
  if (out || off > long * 0.01 || clash > pairs * 0.002) fail(mood, 'has notes that do not fit');
}
if (process.argv.includes('--notes')) process.exit(bad ? 1 : 0);

// ---------------------------------------------------------------- scenes: seconds, the mood, what is being done
// f(S, t, x): sets the state at time t (src/audio/foley.js: blank); x: { a: Audio, G: GadgetAudio, once(at, fn), every(sec, fn) }
const ride = (v) => `S.mode='bike'; S.v=${v}; S.pedal=true; S.cars=[];`;
const SCENES = {
  'bike at 11 m/s': [16, 'ride', 'steady', `(S,t,x)=>{${ride(11)}}`],
  'bike at 5 m/s': [14, 'ride', 'steady', `(S,t,x)=>{${ride(5)}}`],
  'bike sprinting, 15 m/s': [14, 'ride', 'steady', `(S,t,x)=>{${ride(14.8)}}`],
  'bike on grass': [14, 'ride', 'steady', `(S,t,x)=>{${ride(9)} S.surf='grass';}`],
  'bike rolling free': [14, 'ride', 'steady', `(S,t,x)=>{${ride(9)} S.pedal=false;}`],
  'bike bell': [8, 'ride', 'hit', `(S,t,x)=>{${ride(8)} x.once(3,()=>x.a.bikeBell());}`, 2.9, 4.2],
  'bike over a kerb': [8, 'ride', 'hit', `(S,t,x)=>{${ride(8)} S.gy=t>3?0.15:0;}`, 2.9, 3.6],
  'walking': [16, 'day', 'hit', `(S,t,x)=>{S.v=3; x.every(0.5,()=>x.a.step('path',0.9));}`],
  'walking on grass': [16, 'day', 'hit', `(S,t,x)=>{S.v=3;S.surf='grass'; x.every(0.5,()=>x.a.step('grass',0.9));}`],
  'running': [16, 'day', 'hit', `(S,t,x)=>{S.v=7; x.every(0.33,()=>x.a.step('path',1.3));}`],
  'running in snow': [16, 'hush', 'hit', `(S,t,x)=>{S.v=7;S.surf='snow'; x.every(0.33,()=>x.a.step('snow',1.3));}`],
  'walking indoors': [16, 'day', 'hit', `(S,t,x)=>{S.v=3;S.inside=true;S.surf='hall'; x.every(0.5,()=>x.a.step('hall',0.9));}`],
  'jump and landing': [8, 'day', 'hit', `(S,t,x)=>{S.v=6; x.once(3,()=>x.bus.emit('move',{k:'jump3'})); x.once(4,()=>x.bus.emit('move',{k:'land',hard:9}));}`, 2.9, 4.7],
  'stomp': [8, 'day', 'hit', `(S,t,x)=>{S.v=1; x.once(3,()=>x.bus.emit('move',{k:'stomp'})); x.once(3.6,()=>x.bus.emit('move',{k:'stompland',hard:20}));}`, 2.9, 4.4],
  'belly slide': [10, 'day', 'steady', `(S,t,x)=>{S.v=9;S.belly=true;S.surf='grass';}`],
  'hoverboard cruising': [14, 'ride', 'steady', `(S,t,x)=>{S.mode='board';S.v=14;S.ground=false; x.a.hover(true,0.5,false,0);}`],
  'hoverboard flat out': [14, 'soar', 'steady', `(S,t,x)=>{S.mode='board';S.v=28;S.y=25;S.ground=false; x.a.hover(true,1,true,0);}`],
  'swinging': [24, 'soar', 'steady', `(S,t,x)=>{const u=(t%3.2)/3.2; S.mode='air';S.airMode='swing';S.y=30;S.air=20+14*Math.sin(u*Math.PI); x.G.wind(Math.min(1,Math.max(0,(S.air-5)/45)**1)); x.every(3.2,()=>x.G.thwip()); x.at(3.2,2.6,()=>x.G.release(true));}`],
  'suit landing': [8, 'soar', 'hit', `(S,t,x)=>{S.mode='air';S.air=6; x.once(3,()=>x.G.land(0.7));}`, 2.9, 4],
  'web line': [8, 'soar', 'hit', `(S,t,x)=>{S.mode='air';S.air=12; x.once(3,()=>x.G.thwip());}`, 2.9, 3.7],
};
// ---------------------------------------------------------------- loudness, ITU-R BS.1770 at 48 kHz
const iir = (x, b0, b1, b2, a1, a2) => { const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = x[i]; s = r; r = v; y[i] = v; } return y; };
const K = (x) => iir(iir(x, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585), 1, -2, 1, -1.99004745483398, 0.99007225036621);
const dB = (x) => -0.691 + 10 * Math.log10(x + 1e-12);
export function loud([L, R], from = 0, to = 1e9) {
  const a = K(L), b = K(R), h = 4800, P = []; for (let i = 0; i + h <= L.length; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += a[j] * a[j] + b[j] * b[j]; P.push(s / h); }
  const M = []; for (let i = 3; i < P.length; i++) if ((i - 3) / 10 >= from - 0.3 && i / 10 <= to + 0.05) M.push((P[i] + P[i - 1] + P[i - 2] + P[i - 3]) / 4);
  const mean = (A) => A.reduce((s, x) => s + x, 0) / Math.max(1, A.length); let g = M.filter(x => dB(x) > -70); const th = dB(mean(g)) - 10; g = g.filter(x => dB(x) > th);
  const S = [...M].sort((p, q) => q - p); let pk = 0; for (const c of [L, R]) for (const v of c) if (Math.abs(v) > pk) pk = Math.abs(v);
  return { I: g.length ? dB(mean(g)) : -99, max: S.length ? dB(S[0]) : -99, top: S.length ? dB(S[Math.floor(S.length * 0.15)]) : -99, peak: 20 * Math.log10(pk + 1e-9) };
}
const wav = (f, [L, R]) => { const n = L.length, b = Buffer.alloc(44 + n * 4), w = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(w(L[i]), 44 + i * 4); b.writeInt16LE(w(R[i]), 46 + i * 4); } fs.writeFileSync(f, b); };

// ---------------------------------------------------------------- the page
export async function studio(port = PORT) {
  const { default: puppeteer } = await import('puppeteer-core'), root = path.resolve(import.meta.dirname, '..');
  const srv = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), String(port), root], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 600));
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio'], protocolTimeout: 900000 });
  const close = async () => { await b.close().catch(() => {}); srv.kill(); };
  try {
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('  page:', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) { bad++; console.log('  page:', m.text().slice(0, 300)); } });
    await p.goto(`http://localhost:${port}/data/snd/CREDITS.txt`); await p.evaluate(setup);
    const render = async (o) => { await p.evaluate(async (o, f) => { await window.render({ ...o, f: f ? (0, eval)(f) : null }); }, { ...o, f: 0 }, o.f || ''); const r = []; for (const ch of [0, 1]) { const s = await p.evaluate((c) => { const u = new Uint8Array(window.__o[c].buffer); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); }, ch), B = Buffer.from(s, 'base64'); r.push(new Float32Array(B.buffer.slice(B.byteOffset, B.byteOffset + B.length))); } r.info = await p.evaluate(() => window.__info); return r; };
    return { p, render, close };
  } catch (e) { await close(); throw e; }
}
// runs in the page
async function setup() {
  const [{ Audio }, { Music }, { GadgetAudio }, { Bank }, { blank }, { bus }, { Sfx }, { WorldSound }, { BANK }] = await Promise.all(['/src/acts/audio.js', '/src/music.js', '/src/gadgets/audio.js', '/src/audio/bank.js', '/src/audio/foley.js', '/src/bus.js', '/src/fun/sfx.js', '/src/planets/world-sound.js', '/src/audio/bank-data.js'].map(f => import(f)));
  let packs = null;
  const seed = (n) => { let a = n >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // o: { sec, mood, f, music, fx: which are heard, volume, score, stem: 'tune' or 'rest' of the score, dip: false keeps it from stepping back, synth: without the recordings, skip: seconds of the piece already played, world and wm: one of the big worlds, by the bus events }
  window.render = async (o) => {
    seed(o.seed || 7); const c = new OfflineAudioContext(2, Math.ceil(o.sec * 48000), 48000), go = c.resume.bind(c); Object.defineProperty(c, 'state', { get: () => 'running' });
    const a = Object.create(Audio.prototype); a.volume = o.volume ?? 0.7; a.muted = false; const { Foley } = await import('/src/audio/foley.js'); a.foley = new Foley(a); a.open(c, { base: '/data/snd/', phone: !!o.phone }); a.ensure = () => c;
    if (!o.synth) { if (!packs || packs.phone !== !!o.phone) { packs = new Bank(c, { base: '/data/snd/', phone: !!o.phone }); packs.phone = !!o.phone; for (const k of Object.keys(BANK)) if (!(await packs.want(k))) throw new Error(`the ${k} pack did not load`); } const B = a.bank; B.s = packs.s; B.zones = packs.zones; B.last = packs.last; B.state = packs.state; }
    if (o.fx === false) a.mix.fx.gain.value = 0; if (o.dip === false) a.mix.focus = () => {};
    const el = o.mood === 'night' ? -20 : 40, W = { rain: 0, snow: 0 }, g = { state: o.mood === 'title' ? 'title' : 'play', activities: { audio: a }, env: { hour: el < 0 ? 22 : 13, state: { el } }, weather: { cur: W }, player: { pos: { x: 0, y: 0, z: 0 } } };
    const m = g.music = new Music(g, { ctx: c, volume: o.score ?? 0.5, ambience: !!o.ambience, now: () => c.currentTime }); m.forced = o.mood || 'day'; if (o.world) { bus.emit('space', { on: true, world: o.world }); bus.emit('worldmusic', o.wm || {}); m.forced = null; } const G = new GadgetAudio(g), S = a.foley.S = blank(); S.v = 0;
    const done = new Set(), last = {}; let T = 0, key = 0, d = 128 / 48000, peak = 0, nodes = 0;
    const x = { WS: new WorldSound(new Sfx({ g })), a, G, bus, S, W, m, g, once: (at, fn) => { const k = ++key; if (T >= at && !done.has(k)) { done.add(k); fn(); } }, every: (s, fn) => { const k = ++key; if (last[k] === undefined || T >= last[k] + s - 1e-6) { last[k] = last[k] === undefined ? T : last[k] + s; fn(); } }, at: (per, o, fn) => { const k = ++key, n = Math.floor((T - o) / per); if (n >= 0 && n !== last[k]) { last[k] = n; fn(); } } };
    if (o.music === false) m.useMusic = false;
    if (o.stem) { const mk = m.make.bind(m); m.make = (k) => { const t = mk(k), P = t.piece, bg = P.begin.bind(P), cut = () => { const s = { ...P.sec }; if (o.stem === 'tune') for (const q of ['pad', 'bass', 'bass2', 'ost', 'arp', 'cnt', 'beat', 'comp', 'pizz', 'glk', 'oom', 'line', 'hit', 'swell']) delete s[q]; else delete s.mel; if (!s.rest) P.sec = s; }; P.begin = () => { bg(); cut(); }; cut(); return t; }; }
    if (o.skip) { const mk = m.make.bind(m); m.make = (k) => { const t = mk(k); if (o.skip) { let s = 0; while (s < o.skip) s += t.piece.next(0, () => {}); while (t.piece.b < t.piece.n) t.piece.next(0, () => {}); while (o.start && t.piece.name !== o.start) { t.piece.begin(); } if (!o.start && t.piece.sec.rest) t.piece.begin(); } return t; }; }
    const frame = () => { key = 0; if (o.f) o.f(S, T, x); a.foley.update(d); m.update(d); const n = m.live + a.bank.live; if (n > nodes) nodes = n; };
    d = 1 / 60; frame(); for (let t = d; t < o.sec; t += d) { const q = Math.ceil(t * 375) / 375; c.suspend(q).then(() => { T = q; try { frame(); } catch (e) { console.error(e.stack); } go(); }).catch(() => {}); }
    const t0 = performance.now(), r = await c.startRendering(); window.__o = [r.getChannelData(0), r.getChannelData(1)]; a.foley.dispose(); m.dispose(); window.__info = { ms: performance.now() - t0, nodes, bytes: packs ? packs.bytes : 0, liveEnd: m.live, tracks: m.tracks.length };
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const st = await studio(); if (out) fs.mkdirSync(out, { recursive: true });
  try {
    console.log('\nscene                     score   effects   above   wanted     (LUFS, both sliders where they start; the score stepping back)');
    for (const k in SCENES) {
      if (only && !k.includes(only)) continue; const [sec, mood, kind, f, a, b] = SCENES[k], o = { sec, mood, f, skip: 20 };
      const mu = await st.render({ ...o, fx: false }), fx = await st.render({ ...o, music: false }), from = a ?? 4, L = loud(mu, 4), F = loud(fx, from, b ?? 1e9);
      const e = kind === 'steady' ? F.I : a == null ? F.top : F.max, d = e - L.I; console.log(`${k.padEnd(24)} ${L.I.toFixed(1).padStart(6)}   ${e.toFixed(1).padStart(6)}   ${d.toFixed(1).padStart(6)}   ${ABOVE[kind]}`);
      if (d < ABOVE[kind]) fail(k, 'is not clear of the music');
      if (out) wav(`${out}/${k.replace(/\W+/g, '_')}.wav`, await st.render(o));
    }
    if (!only || 'full volume'.includes(only)) for (const mood of ['soar', 'race', 'band']) { const r = await st.render({ sec: 16, mood, skip: 20, volume: 1, score: 1, f: `(S,t,x)=>{S.mode='air';S.air=45;S.crowd=1;S.people=30; x.G.wind(1); x.every(1.5,()=>x.G.boom(1)); x.every(1.1,()=>x.G.land(1)); x.every(0.7,()=>x.a.bell(440,0.5));}` }), l = loud(r); console.log(`everything at once, full volume, ${mood}: peak ${l.peak.toFixed(1)} dBFS, ${l.I.toFixed(1)} LUFS`); if (l.peak > -0.2) fail('it clips'); }
  } finally { await st.close(); }
  console.log(bad ? `\n${bad} problem(s)` : '\nall good'); process.exit(bad ? 1 : 0);
}
