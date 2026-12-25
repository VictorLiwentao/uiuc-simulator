// npm run sound: is what you do heard over the music, does anything clip, does every note fit its harmony?
//
//   node tools/sound-check.mjs [--only <text>] [--out <folder>] [--notes] [--worlds] [--level] [--port 8390]
//
// 1. The notes (plain node): half an hour of every mood from src/audio/score.js, each note held against its chord.
// 2. The mix: the real graph (src/acts/audio.js, src/audio/*, src/music.js, src/gadgets/audio.js) in an
//    OfflineAudioContext in Chrome. Each scene is rendered twice, the score alone and the effects alone, both with the
//    score making room as it does in the game, and measured as LUFS (ITU-R BS.1770). A sound that goes on must be
//    ABOVE.steady LU over the score, a single one ABOVE.hit at its loudest 0.4 s (src/audio/mixer.js); your own steps lie UNDER it. A third render
//    with everything at full volume must stay under full scale.
// 3. The big worlds (--worlds: only this, and the notes): the beat as a clock (src/audio/beat.js: never back, never a jump,
//    on what is heard), every mood at every level and in a fight (as loud as the others, no hole, no clipping), the
//    clockwork at exactly 120 beats a minute in what comes out of the speaker, and every sound of
//    src/planets/world-sound.js against the music it is heard over (WANT). --level prints the table LEVEL for that file.
// 4. The full-screen games (--games: only this, and the notes): every sound of src/lane, src/tide, src/rink and src/tag (--only tag: that one) against their music.
// --out also writes each scene, mixed, as a WAV.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { Piece, MOODS, CH, pc } from '../src/audio/score.js';
import { ABOVE, UNDER } from '../src/audio/mixer.js';
import { BeatClock } from '../src/audio/beat.js';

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
  if (MOODS[mood].world && !level) { const M = MOODS[mood], bar = (M.w || 16) * 15 / M.bpm, Q = new Piece(mood); let s = 0, k = 0; do { s += Q.next(0, () => {}); k++; } while (Q.round === 0 || Q.b < Q.n); s -= Q.n * bar; if (s < 60) fail(mood, `comes round after ${s.toFixed(0)} s already`); }
}
// what moves to the clockwork needs its beat where it says: bars of exactly two seconds, drums within GRID of the sixteenth
for (const boss of [false, true]) { const P = new Piece('w-bell'); P.boss = boss; let t = 0, worst = 0; for (let i = 0; i < 300; i++) { const d = P.next(t, (n, at, m) => { if (!m && n !== 'swell') { const k = at / 0.125; worst = Math.max(worst, Math.abs(k - Math.round(k)) * 0.125); } }); if (d !== 2) fail('w-bell', 'a bar of', d, 's'); t += d; } console.log(`  w-bell${boss ? ' (boss)' : ''}: 300 bars of 2 s, drums at most ${(worst * 1000).toFixed(1)} ms off the beat`); if (worst > GRID) fail('w-bell is loose'); }
// the clock (Music.beat), by itself: a speaker with a delay, sound that starts late, a stall, sound off again
{
  let now = 0; const C = new BeatClock(() => now), M = MOODS['w-bell'], late = 0.12; C.begin(M); let bars = [], next = null, last = 0, back = 0, fast = 0, off = 0, sure = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const dt = i === 1500 ? 0.9 : 1 / 60 + (i % 7 ? 0 : 0.004); now += dt; const on = now > 7.3 && now < 48, a = now;   // (a frame of 0.9 s in the middle)
    if (on) { if (next == null || next < a - 0.3) next = C.barAt(a, late); while (next < a + 0.23) { bars.push({ t: next, d: 2, b: bars.length * 4, n: 4 }); next += 2; } } else { bars = []; next = null; }
    C.tick(on && bars.length ? bars.slice(-6) : null, a - late); const r = (C.t - last) / dt / 2; last = C.t; if (r < 0) back++; if (i && dt < 0.1 && (r > 1.36 || r < 0.64)) fast++;
    if (on && now > 10 && !(now > 25 && now < 29)) { off = Math.max(off, Math.abs(C.off) * 500); sure++; }
  }
  console.log(`  the clock over a minute, sound late and with a stall: ${back} steps back, ${fast} jumps, at most ${off.toFixed(1)} ms beside the beat that is heard`); if (back || fast || off > 12 || !sure) fail('the beat clock');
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
  'walking': [16, 'day', 'step', `(S,t,x)=>{S.v=3; x.every(0.5,()=>x.a.step('path',0.9));}`],
  'walking on grass': [16, 'day', 'step', `(S,t,x)=>{S.v=3;S.surf='grass'; x.every(0.5,()=>x.a.step('grass',0.9));}`],
  'running': [16, 'day', 'step', `(S,t,x)=>{S.v=7; x.every(0.33,()=>x.a.step('path',1.3));}`],
  'running in snow': [16, 'hush', 'step', `(S,t,x)=>{S.v=7;S.surf='snow'; x.every(0.33,()=>x.a.step('snow',1.3));}`],
  'walking indoors': [16, 'day', 'step', `(S,t,x)=>{S.v=3;S.inside=true;S.surf='hall'; x.every(0.5,()=>x.a.step('hall',0.9));}`],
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
export const wav = (f, [L, R]) => { const n = L.length, b = Buffer.alloc(44 + n * 4), w = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(w(L[i]), 44 + i * 4); b.writeInt16LE(w(R[i]), 46 + i * 4); } fs.writeFileSync(f, b); };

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
  const [{ Audio }, { Music }, { GadgetAudio }, { Bank }, { blank }, { bus }, { Sfx }, { WorldSound }, { BANK }, { LaneSound }, { TideSound }, { RinkSound }, { TagSound }, { PlaySound }, { TowerSound }, { BirdSound }] = await Promise.all(['/src/acts/audio.js', '/src/music.js', '/src/gadgets/audio.js', '/src/audio/bank.js', '/src/audio/foley.js', '/src/bus.js', '/src/fun/sfx.js', '/src/planets/world-sound.js', '/src/audio/bank-data.js', '/src/lane/sound.js', '/src/tide/sound.js', '/src/rink/sound.js', '/src/tag/sound.js', '/src/play/sound.js', '/src/tower/sound.js', '/src/cardinals/sound.js'].map(f => import(f)));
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
    const sfx = new Sfx({ g }), x = { WS: new WorldSound(sfx), lane: new LaneSound(sfx), tide: new TideSound(sfx), rink: new RinkSound(sfx), tag: new TagSound(sfx), play: new PlaySound(sfx), tower: new TowerSound(sfx), bird: new BirdSound({ sfx }), outdoor: sfx, a, G, bus, S, W, m, g, once: (at, fn) => { const k = ++key; if (T >= at && !done.has(k)) { done.add(k); fn(); } }, every: (s, fn) => { const k = ++key; if (last[k] === undefined || T >= last[k] + s - 1e-6) { last[k] = last[k] === undefined ? T : last[k] + s; fn(); } }, at: (per, o, fn) => { const k = ++key, n = Math.floor((T - o) / per); if (n >= 0 && n !== last[k]) { last[k] = n; fn(); } } };
    if (o.music === false) m.useMusic = false;
    if (o.stem) { const mk = m.make.bind(m); m.make = (k) => { const t = mk(k), P = t.piece, bg = P.begin.bind(P), cut = () => { const strip = (s) => { s = { ...s }; if (o.stem === 'tune') for (const q of ['pad', 'bass', 'bass2', 'ost', 'ost2', 'arp', 'cnt', 'beat', 'comp', 'pizz', 'glk', 'oom', 'chop', 'toll', 'line', 'hit', 'swell', 'fill']) delete s[q]; else for (const q of ['mel', 'harm']) delete s[q]; if (s.more) s.more = s.more.map(strip); return s; }; if (!P.sec.rest) P.sec = strip(P.sec); }; P.begin = () => { bg(); cut(); }; cut(); return t; }; }
    if (o.skip) { const mk = m.make.bind(m); m.make = (k) => { const t = mk(k); if (o.skip) { let s = 0; while (s < o.skip) s += t.piece.next(0, () => {}); while (t.piece.b < t.piece.n) t.piece.next(0, () => {}); t.join(m.wm); while (o.start && t.piece.name !== o.start) { t.piece.begin(); } if (!o.start && t.piece.sec.rest) t.piece.begin(); } return t; }; }
    const frame = () => { key = 0; if (o.f) o.f(S, T, x); a.foley.update(d); m.update(d); const n = m.live + a.bank.live; if (n > nodes) nodes = n; };
    d = 1 / 60; frame(); for (let t = d; t < o.sec; t += d) { const q = Math.ceil(t * 375) / 375; c.suspend(q).then(() => { T = q; try { frame(); } catch (e) { console.error(e.stack); } go(); }).catch(() => {}); }
    const t0 = performance.now(), r = await c.startRendering(); window.__o = [r.getChannelData(0), r.getChannelData(1)]; a.foley.dispose(); m.dispose(); window.__info = { ms: performance.now() - t0, nodes, bytes: packs ? packs.bytes : 0, liveEnd: m.live, tracks: m.tracks.length };
  };
}

// ---------------------------------------------------------------- the games
// every sound of the full-screen games, LU over the music of that game: a single one at its loudest 0.4 s, one that goes on (from 0.5 s to 2.5 s)
// while it does. What you do is heard, a tick is less, and the big moments are the loudest. A game added to src/fun/index.js gets its line here;
// (short knocks run into the limiter: -4 is as loud as they get.) --level works out LEVEL for its sound.js (src/fun/loud.js)
const GAMES = {
  lane: ['band', { 'pin(false)': 0, 'crash(false)': 3, 'crash(true)': 6, 'strike(2)': 6, 'some(5)': 2, 'none()': 1, 'hop()': 1, 'down(8)': 1, 'gutter()': 2, 'leap()': 4, 'board(3)': -6, 'bells(5)': 7 }, { 'roll(12,true,false,t*12,1)': -5, 'roll(30,true,false,t*30,1)': 0 }],
  tide: ['race', { 'leap(false,0.8)': 1, 'leap(true,0.8)': 2, 'catch(40,3)': 3, 'spring()': 4, 'whoosh()': 4, 'crumble()': 2, 'splash()': 5, 'quack()': 0, 'nut(2)': 2, 'bell()': 8, 'pull(0.7)': -7 }, { 'water(12)': -14, 'water(1)': -1 }],
  rink: ['race', { 'shot(false)': -4, 'shot(true)': 0, 'break(4,false)': 1, 'break(12,true)': 8, 'crack(.5)': -1, 'miss()': -2, 'horn()': 5, 'tick(3)': -3, 'wind(1)': -6, 'goal(true)': 6, 'snap()': 0, 'grump(0)': -2, 'splat()': 2, 'clang(1)': 1, 'honk(2)': 2, 'boing()': -4, 'organ(0)': 0, 'dizzy()': 0 }, {}],
  play: ['day', { 'leaves(false)': 0, 'leaves(true)': 2, 'rail(true)': -2, 'along(0,true)': -4, 'along(6,true)': -4, 'along(3,false)': -4, 'off()': -4, 'spring(0)': 2, 'spring(2)': 3, 'pop(0.56)': -1, 'land()': -2, 'five()': 4, 'honk()': 2, 'fling(1)': -6, 'caught()': -3, 'catch(1,false)': 3, 'catch(6,true)': 5, 'hey()': 0, 'count(false)': -2, 'count(true)': 1, 'win()': 5, 'beaten()': 2, 'gust()': -3, 'page(1)': 3, 'page(7)': 4, 'chatter()': -3, 'squeak()': 1, 'peep(3)': 0, 'burst(1,false)': 0, 'burst(6,true)': 4, 'flock(1)': 0, 'flock(6)': 2, 'star(1)': 3 }, {}],
  tag: ['race', { 'take(1)': 2, 'take(8)': 4, 'whip()': 5, 'dive()': -2, 'miss()': 1, 'into(0)': 2, 'into(7)': 4, 'bank(6)': 4, 'everybody()': 6, 'snap()': 4, 'horn()': 3, 'denied()': 5, 'step()': -4, 'giggle()': -4, 'puff()': -4, 'vault()': -3, 'plough()': 1, 'out()': -2, 'tick(3)': -3, 'taunt()': -4, 'bell()': 7 }, {}],
  outdoor: ['race', { 'ring(3,3.2)': -5, 'ring(12,3.2)': -3, 'boing(0)': -3, 'pop()': -4, 'hop()': -5, 'scrub(0)': -14, 'scrub(2)': -11, 'spark(1)': -7, 'spark(2)': -4, 'fling(0)': 1, 'fling(1)': 2 }, {}],   // (the races on campus: src/fun/sfx.js; a scrub is a short grain, ten of them a second)
};
async function games(st) {
  for (const id in GAMES) { if (only && GAMES[only] && id !== only) continue; const [mood, one, on] = GAMES[id], base = loud(await st.render({ sec: 14, mood, skip: 20, fx: false }), 4).I, add = {}; console.log(`\n${id}, over the ${mood} music (${base.toFixed(1)} LUFS)   above   wanted`);
    for (const [T, go] of [[one, 0], [on, 1]]) for (const f in T) { const r = await st.render({ sec: go ? 3 : 3.2, mood, music: false, f: go ? `(S,t,x)=>{S.on=false;if(t>0.5)x.${id}.${f};}` : `(S,t,x)=>{S.on=false;x.once(0.5,()=>x.${id}.${f});}` }), F = loud(r, go ? 1.2 : 0.4, 3.2), d = (go ? F.I : F.max) - base, n = f.replace(/\(.*/, ''); (add[n] || (add[n] = [])).push(T[f] - d); console.log(`  ${f.padEnd(34)} ${d.toFixed(1).padStart(6)}   ${T[f]}`);
      if (Math.abs(d - T[f]) > 3) fail(id, f, d < T[f] ? 'is lost under the music' : 'is too loud'); if (F.peak > -1) fail(id, f, `peaks too high (${F.peak.toFixed(1)} dBFS)`); }
    if (process.argv.includes('--level')) { const { LEVEL } = await import(`../src/${id}/sound.js`); console.log('export const LEVEL = { ' + Object.entries(add).map(([n, a]) => `${n}: ${((LEVEL[n] || 0) + a.reduce((x, y) => x + y, 0) / a.length).toFixed(1).replace(/\.0$/, '')}`).join(', ') + ' };'); } }
}
// ---------------------------------------------------------------- the big worlds
// how loud each sound of WorldSound is at its loudest 0.4 s (or while it goes on), LU over the music at level 2; a tick is short, so less is enough;
// the king is only heard over the music of a fight, which is about 3 LU louder still
const WANT = { 'leaf(3)': -1, 'piece()': 5, 'checkpoint()': 1, 'buy()': 2, 'denied()': 1, 'open()': 6, 'trailStart()': 3, 'trailNote(2,8)': -1, 'trailTick(9)': -4, 'trailWin()': 4, 'trailLose()': 2, 'plate(1,4)': 3, 'launch(1)': 4, 'whoosh(true)': 1, 'bounce(0.5)': 1, 'vine(0.6)': 0, 'pop()': 0,
  'gooseHonk()': 4, 'gooseHit()': 4, 'crumble()': 3, 'splash()': 2, 'bell(72)': 4, 'tick(true)': -3, 'kingLaugh()': 6, 'kingHit(1)': 7, 'kingDown()': 8, 'snowBreak()': 3, 'burst(0)': 2, 'burst(3)': 5, 'flap()': -1, 'ivy()': -2, 'change()': 5 };
const ON = { 'wind(0.2)': -9, 'wind(1)': 1, 'rail(true,4)': -4, 'rail(true,20)': 2, 'gear(0.2)': -6, 'gear(1)': -2, 'snowRoll(0.2,4)': -3, 'snowRoll(1,6)': 0, 'ice(5)': -5, 'ice(14)': -1, 'sled(8)': -3, 'sled(22)': 3, 'swim(3)': -7, 'swim(11.5)': -1 };   // (between two of the same name: louder with speed)
async function worlds(st) {
  console.log('\nthe big worlds                level 0        1        2        3     fight   (LUFS, peak dBFS)'); const at2 = {};
  for (const m of Object.keys(MOODS).filter(k => MOODS[k].world)) {
    const w = m.slice(2), row = []; for (const wm of [0, 1, 2, 3, 'boss'].map(l => (l === 'boss' ? { boss: true } : { level: l }))) {
      const sec = 76, o = { sec, world: w, wm }, r = await st.render({ ...o, fx: false }), l = loud(r, 2), q = quiet(r, 2), what = `${m} ${JSON.stringify(wm)}`; row.push(l); if (wm.level === 2) at2[w] = l.I; if (out) wav(`${out}/${m}${wm.boss ? '-boss' : '-' + wm.level}.wav`, r);
      if (q < -48) fail(what, `nearly silent for half a second (${q.toFixed(1)} LUFS)`); if (l.I < -28 || l.I > -19) fail(what, 'is not as loud as the other music'); if (l.peak > -1) fail(what, 'peaks too high');
      if (w === 'bell') { const b = tempo(r); console.log(`  heard: ${b.bpm.toFixed(3)} beats a minute, ${b.ms.toFixed(1)} ms beside the clock's beat`); if (Math.abs(b.bpm - 120) > 0.02 || Math.abs(b.ms) > 20) fail(what, 'is not on the beat'); }
    }
    for (let i = 1; i < 5; i++) if (row[i].I < row[i - 1].I - 0.2) fail(m, `level ${i} is quieter than ${i - 1}`);
    console.log(m.padEnd(26) + row.map(l => `${l.I.toFixed(1)}/${l.peak.toFixed(0)}`.padStart(9)).join(''));
  }
  for (const w in at2) { const r = await st.render({ sec: 12, world: w, wm: { boss: true }, volume: 1, score: 1, f: `(S,t,x)=>{ x.every(0.9,()=>x.WS.kingHit(2)); x.every(2.3,()=>x.WS.kingDown()); x.every(1.7,()=>x.WS.piece()); x.WS.wind(1); x.WS.sled(22); }` }), l = loud(r); console.log(`everything at once, full volume, ${w}: peak ${l.peak.toFixed(1)} dBFS`); if (l.peak > -0.2) fail('it clips'); }
  const base = Object.values(at2).reduce((a, b) => a + b, 0) / 4, add = {}; console.log(`\nsounds over the music (${base.toFixed(1)} LUFS)   above   wanted`);
  for (const [T, on] of [[WANT, 0], [ON, 1]]) for (const f in T) {
    const o = { sec: on ? 4.5 : 6, world: f.startsWith('ice') || f.startsWith('s') ? 'winter' : 'quad', music: false, f: on ? `(S,t,x)=>{S.on=false;if(t>0.5&&t<2.5)x.WS.${f};}` : `(S,t,x)=>{S.on=false;x.once(0.5,()=>x.WS.${f});}` };
    let e = 0, tail = -99; for (const seed of [7, 8, 9]) { const r = await st.render({ ...o, seed }), l = loud(r, on ? 1 : 0.4, on ? 2.4 : 6); e += (on ? l.I : l.max) / 3; if (on) tail = Math.max(tail, loud([r[0].subarray(3.4 * 48000), r[1].subarray(3.4 * 48000)]).max); }
    const d = e - base, n = f.replace(/\(.*/, ''); (add[n] || (add[n] = [])).push(T[f] - d); console.log(`  ${f.padEnd(22)} ${d.toFixed(1).padStart(6)}   ${T[f]}${on ? `   0.7 s after the last call ${tail < -90 ? 'silent' : tail.toFixed(0) + ' LUFS'}` : ''}`);
    if (Math.abs(T[f] - d) > 2.5) fail(f, 'is not as loud as it should be'); if (on && tail > -65) fail(f, 'does not stop');
  }
  if (process.argv.includes('--level')) { const { LEVEL } = await import('../src/planets/world-sound.js'); console.log('export const LEVEL = { ' + Object.entries(add).filter(([n]) => n in LEVEL).map(([n, a]) => `${n}: ${((LEVEL[n] || 0) + a.reduce((x, y) => x + y, 0) / a.length).toFixed(1).replace(/\.0$/, '')}`).join(', ') + ' };'); }
}
// the quietest half second
const quiet = ([L, R], from) => { let q = 0; for (let i = from * 48000; i + 24000 <= L.length; i += 12000) { const l = loud([L.subarray(i, i + 24000), R.subarray(i, i + 24000)]).max; if (l < q) q = l; } return q; };
// the pulse in the sound itself: how strongly each 5 ms gets louder, laid against combs of every tempo near 120; ms: where the beats lie against the bars' own time (a tick's start; the first bar begins at 0.06 s)
function tempo([L, R]) {
  const h = 240, n = Math.floor(L.length / h), E = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = i * h; k < (i + 1) * h; k++) { const x = L[k] + R[k], d = x - y; y = x; s += d * d; } E[i] = Math.log(s + 1e-6); } const F = E.map((e, i) => Math.max(0, e - (E[i - 1] ?? e)));
  const score = (per, ph) => { let s = 0; for (let t = ph; t < n - 2; t += per) { const i = Math.floor(t), u = t - i; s += F[i] * (1 - u) + F[i + 1] * u; } return s / (n / per); }; let best = [0, 0, 0];
  for (let bpm = 119.5; bpm <= 120.5; bpm += 0.005) { const per = 60 / bpm * 200; for (let ph = 0; ph < per; ph += 0.5) { const s = score(per, ph); if (s > best[0]) best = [s, bpm, ph]; } }
  const ph = best[2] * 5 - 60; return { bpm: best[1], ms: ((ph + 250) % 500 + 500) % 500 - 250 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const st = await studio(); if (out) fs.mkdirSync(out, { recursive: true });
  try {
    if (process.argv.includes('--games')) { await games(st); await st.close(); console.log(bad ? `\n${bad} problem(s)` : '\nall good'); process.exit(bad ? 1 : 0); }
    if (!only) { await games(st); await worlds(st); }
    if (process.argv.includes('--worlds')) { await st.close(); console.log(bad ? `\n${bad} problem(s)` : '\nall good'); process.exit(bad ? 1 : 0); }
    console.log('\nscene                     score   effects   above   wanted     (LUFS, both sliders where they start; the score stepping back)');
    for (const k in SCENES) {
      if (only && !k.includes(only)) continue; const [sec, mood, kind, f, a, b] = SCENES[k], o = { sec, mood, f, skip: 20 };
      const mu = await st.render({ ...o, fx: false }), fx = await st.render({ ...o, music: false }), from = a ?? 4, L = loud(mu, 4), F = loud(fx, from, b ?? 1e9);
      const e = kind === 'steady' ? F.I : a == null ? F.top : F.max, d = e - L.I; console.log(`${k.padEnd(24)} ${L.I.toFixed(1).padStart(6)}   ${e.toFixed(1).padStart(6)}   ${d.toFixed(1).padStart(6)}   ${kind === 'step' ? UNDER.step.join(' to ') : ABOVE[kind]}`);
      if (kind === 'step') { if (d < UNDER.step[0]) fail(k, 'cannot be heard'); if (d > UNDER.step[1]) fail(k, 'stomps: louder than the music'); if (F.peak > UNDER.peak) fail(k, `stomps: a step peaks at ${F.peak.toFixed(1)} dBFS`); }
      else if (d < ABOVE[kind]) fail(k, 'is not clear of the music');
      if (out) wav(`${out}/${k.replace(/\W+/g, '_')}.wav`, await st.render(o));
    }
    if (!only || 'full volume'.includes(only)) for (const mood of ['soar', 'race', 'band']) { const r = await st.render({ sec: 16, mood, skip: 20, volume: 1, score: 1, f: `(S,t,x)=>{S.mode='air';S.air=45;S.crowd=1;S.people=30; x.G.wind(1); x.every(1.5,()=>x.G.boom(1)); x.every(1.1,()=>x.G.land(1)); x.every(0.7,()=>x.a.bell(440,0.5));}` }), l = loud(r); console.log(`everything at once, full volume, ${mood}: peak ${l.peak.toFixed(1)} dBFS, ${l.I.toFixed(1)} LUFS`); if (l.peak > -0.2) fail('it clips'); }
  } finally { await st.close(); }
  console.log(bad ? `\n${bad} problem(s)` : '\nall good'); process.exit(bad ? 1 : 0);
}
