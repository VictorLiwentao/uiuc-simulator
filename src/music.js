// Background music and ambience. The notes come from src/audio/score.js (one theme in many forms, a mood for what you
// are doing); this file plays them: on the recorded orchestra once it has arrived (src/audio/bank.js), before that on
// the synthesised instruments below, changing over between two sections.
//
// Moods, crossfaded: title; day, night, hush (rain, snow, fog) when you walk about, with long rests in between; ride
// (bike, board); soar (the Illini Suit in the air, the board high up); race (the passing period, a race); band (by the
// stadium); space (on the little planets). Stingers are short rewards in the key of the music, on the effects bus. Ambience: birds by day (recordings
// and a few synthesised kinds), crickets and katydids at night, quiet under rain and snow; effects bus too, so the
// music slider moves only the score.
//
// Graph: note -> track's player (pan) -> track's family fader (crossfades) -> family bus (strings / keys / low / perc /
// brass, each with a filter and a reverb send) -> sum -> lowpass -> stinger duck -> state duck -> tab hide -> volume ->
// mixer.js (which makes room for what you are doing, and limits). Notes are written per bar and started LOOK seconds
// ahead of ctx.currentTime, so frame timing never sets note timing. Every voice stops and disconnects itself.
import { Piece, MOODS, pace } from './audio/score.js';
import { nearKind } from './audio/worlds.js';
import { gainFor } from './audio/mixer.js';
import { BeatClock } from './audio/beat.js';
import { bus } from './bus.js';

const LOOK = 0.18;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const rnd = Math.random;
const chance = (p) => rnd() < p;
const pick = (a) => a[(rnd() * a.length) | 0];
const range = (a, b) => a + rnd() * (b - a);
const pc = (m) => ((m % 12) + 12) % 12;
const wpick = (w) => { let s = 0; for (const k in w) s += w[k]; let r = rnd() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } for (const k in w) return k; };

// the players: [family, pan, level in dB of a note at full strength, attack, release (s), stand-in without recordings]
const PLAYERS = {
  str: ['pad', -0.12, -17, 0.09, 0.22, 'pad'], horn: ['brass', 0.25, -17, 0.03, 0.16, 'brass'], tpt: ['brass', -0.2, -17, 0.015, 0.1, 'brass'], low: ['low', 0.1, -17, 0.03, 0.14, 'bass'],
  flute: ['pad', 0.2, -16, 0.04, 0.12, 'ep'], spic: ['pad', -0.3, -19, 0, 0.1, 'pluck'], pizz: ['pad', 0.32, -16.5, 0, 0.2, 'pluck'], harp: ['keys', 0.4, -17, 0, 0.5, 'pluck'], glock: ['keys', -0.4, -23, 0, 0.6, 'bell'], piano: ['keys', 0, -14, 0, 0.35, 'ep'],
  timp: ['low', 0.05, -15, 0, 0.5, 'bdm'], bigdrum: ['low', -0.05, -17, 0, 0.5, 'bdm'], snrA: ['perc', -0.08, -20, 0, 0.2, 'snr'], snrB: ['perc', -0.08, -20, 0, 0.2, 'snr'], snrC: ['perc', -0.08, -22, 0, 0.2, 'snr'], rim: ['perc', -0.15, -24, 0, 0.2, 'tap'],
  tamb: ['perc', 0.35, -25, 0, 0.2, 'shaker'], shakeA: ['perc', -0.35, -27, 0, 0.1, 'shaker'], shakeB: ['perc', -0.35, -28, 0, 0.1, 'shaker'], crash: ['perc', 0.2, -20, 0, 0.8, 'crash'], swell: ['perc', 0.1, -20, 0, 0.6, null],
  // the big worlds' own instruments (the pack 'worlds'); the stand-in may be another player
  fiddle: ['pad', -0.18, -17.5, 0.012, 0.07, '=str'], banjo: ['keys', 0.28, -15.5, 0, 0.22, '=harp'], harm: ['pad', 0.22, -18, 0.03, 0.1, '=flute'], tub: ['keys', 0.12, -18, 0, 0.9, 'bell'], vibe: ['keys', -0.22, -18, 0, 0.6, '=harp'],
  stomp: ['low', 0, -16, 0, 0.2, 'bdm'], clap: ['perc', 0.15, -22, 0, 0.15, 'snr'], blockA: ['perc', -0.25, -23, 0, 0.1, 'tap'], blockB: ['perc', 0.25, -24, 0, 0.1, 'tap'], ratchet: ['perc', -0.3, -27, 0, 0.2, 'shaker'], sleigh: ['perc', 0.3, -25, 0, 0.2, 'shaker'], cow: ['perc', -0.4, -26, 0, 0.2, 'tap'], tree: ['perc', -0.2, -25, 0, 0.8, null], anvil: ['perc', 0.35, -26, 0, 0.3, 'tap'],
};
const WORLD_ONLY = new Set(['fiddle', 'banjo', 'harm', 'tub', 'vibe', 'stomp', 'clap', 'blockA', 'blockB', 'ratchet', 'sleigh', 'cow', 'tree', 'anvil']);
const LEVEL = 7;   // the whole orchestra, times
const STAND = 0.33;   // the synthesised stand-ins are about 10 dB louder than the recordings: in the big worlds they play that much softer (drums softer still)
const TRIM = { title: 0.95, day: 0.9, ride: 0.95, soar: 0.72, race: 0.85, night: 1.05, hush: 0.95, band: 0.95, space: 1, 'w-quad': 0.84, 'w-corn': 0.7, 'w-bell': 0.84, 'w-winter': 0.84 };   // (evened out by measuring: npm run sound)
const FAMS = ['pad', 'keys', 'low', 'perc', 'brass'];
const FX = { title: [7500, 0.9], day: [7000, 0.85], ride: [8000, 0.6], soar: [9000, 0.9], race: [8000, 0.5], night: [4500, 1.1], hush: [3800, 1.1], band: [7000, 0.6], space: [8000, 1.2], 'w-quad': [8000, 0.95], 'w-corn': [9000, 0.5], 'w-bell': [8000, 0.9], 'w-winter': [9000, 1.25] }; // strings lowpass, reverb return
const PRI = { discover: 1, fail: 2, start: 3, achieve: 3, rare: 4, piece: 5, world: 6, king: 6 };
const DUCK = { discover: 0.75, fail: 0.6, start: 0.55, achieve: 0.5, rare: 0.4, piece: 0.22, world: 0.15, king: 0.15 };
export const WORLDS = ['quad', 'corn', 'bell', 'winter'];                    // the four big worlds: mood 'w-' + name
const VENUES = ['Memorial Stadium', 'State Farm Center'];
const QUICK = { title: 0, space: 0, race: 0.5, soar: 0.75, ride: 1.5, band: 0.75 };   // seconds a new mood must last before the music follows
const HOLD = { ride: 7, soar: 6, race: 1.5 };                               // and how long these stay after what called them

// one mood's music: writes bars ahead of time and hands the notes to the orchestra
class Track {
  constructor(m, mood) {
    this.m = m; this.c = m.ctx; this.mood = mood; this.piece = new Piece(mood); this.q = []; this.nextBar = 0; this.R = {}; this.F = {}; this.real = m.real();
    this.bars = []; this.beat = 0; this.world = mood.startsWith('w-'); this.target = 0; this.fadeAt = 0; this.tau = 1; this.dead = false; this.emit = (i, at, n, v, d) => this.q.push({ t: at, i, n, v, d, real: this.real });
    for (const f of FAMS) { const g = this.c.createGain(); g.gain.value = 0; g.connect(m.fam[f]); this.F[f] = g; }
  }
  join({ level, boss, near }) { const P = this.piece; P.level = level; P.boss = boss; P.place = near; }   // (a big world: heard from the next bar on)
  get key() { return this.piece.key; }
  get tempo() { return this.piece.bpm; }
  role(i) { let r = this.R[i]; if (!r) { r = this.R[i] = this.c.createStereoPanner(); r.pan.value = PLAYERS[i][1]; r.connect(this.F[PLAYERS[i][0]]); } return r; }
  start(t) { this.nextBar = t; this.bars = []; this.beat = 0; }
  fadeTo(v, t, tau) { this.target = v; this.fadeAt = t; this.tau = tau; for (const f of FAMS) { const p = this.F[f].gain; p.cancelScheduledValues(t); p.setTargetAtTime(v * TRIM[this.mood], t, tau); } }
  tick(now, hz) {
    if (this.dead) return;
    if (this.target === 0 && now > this.fadeAt + this.tau * 1.6) { // fading out and nearly inaudible: let the tails ring out
      this.q.length = 0; if (now > this.fadeAt + this.tau * 7) this.dispose(); return;
    }
    if (this.nextBar < now - 0.3) { this.q.length = 0; this.nextBar = this.world ? this.m.clock.barAt(now, this.m.late) : now + 0.06; this.bars.length = 0; } // resync after a stall / hidden tab
    let wrote = false;
    while (this.nextBar < hz + 0.05) { const P = this.piece; P.urgency = this.m.urgency; if (P.b >= P.n) this.real = this.m.real(); const t = this.nextBar, d = P.next(t, this.emit), bpm = P.bpmNow; this.bars.push({ t, d, b: this.beat, n: d * bpm / 60 }); this.beat += d * bpm / 60; if (this.bars.length > 6) this.bars.shift(); this.nextBar += d; wrote = true; }
    if (wrote) this.q.sort((a, b) => a.t - b.t);
    const q = this.q; let k = 0; while (k < q.length && q[k].t < hz) { const e = q[k++]; if (e.t > now - 0.04) this.m.play(e.i, this.role(e.i), Math.max(e.t, now + 0.005), e.n, e.real || !this.piece.M.world ? e.v : e.v * (e.n ? STAND : STAND * 0.4), e.d, e.real); }
    if (k) q.splice(0, k);
  }
  dispose() { this.dead = true; this.q.length = 0; for (const k in this.R) this.R[k].disconnect(); for (const f of FAMS) this.F[f].disconnect(); }
}

// ------------------------------------------------------------------ ambience
const BIRDS = { // w: weights [morning, day, dusk]; gap between songs (s); songs per bout; level
  robin: { w: [3, 2.2, 1.2], gap: [1.6, 3.2], bout: [5, 12], lvl: 0.15 },
  cardinal: { w: [2.5, 2, 1], gap: [2.5, 5], bout: [3, 8], lvl: 0.15 },
  chickadee: { w: [2, 1.6, 0.5], gap: [3.5, 7], bout: [2, 5], lvl: 0.12 },
  sparrow: { w: [1.5, 1, 0.2], gap: [5, 9], bout: [2, 5], lvl: 0.09 },
  finch: { w: [2, 1.6, 0.4], gap: [4, 9], bout: [2, 5], lvl: 0.11 },
  chip: { w: [1, 1.4, 1.4], gap: [1.2, 3.5], bout: [2, 6], lvl: 0.08 },
  dove: { w: [1.2, 0.5, 0.1], gap: [10, 18], bout: [2, 3], lvl: 0.12 },
};

const REAL = { robin: 'robin', cardinal: 'cardinal', chip: 'jay' };   // (a blue jay's call for a chip note)

class Ambience {
  constructor(m, dest, verb) {
    const c = m.ctx; this.m = m; this.c = c;
    this.out = c.createGain(); this.out.gain.value = m.hidden() ? 0 : 1;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200; lp.Q.value = 0.5;
    this.out.connect(lp); lp.connect(dest);
    if (verb) { const s = c.createGain(); s.gain.value = 0.25; this.out.connect(s); s.connect(verb); }
    this.birdBus = c.createGain(); this.birdBus.gain.value = 1.3; this.birdBus.connect(this.out);
    this.bugBus = c.createGain(); this.bugBus.gain.value = 0; this.bugBus.connect(this.out);
    this.bank = {}; this.singers = []; this.spawnT = 0; this.bugV = 0; this.bugOff = -99; this.bed = null;
    this.katy = null; this.katyT = 0; this.katyLeft = 0; this.katyWho = 0; this.katyBuf = null;
    this.made = {}; this.bugsMade = false;
  }
  // a singer's songs: recordings where there are some, else two synthesised ones, made the first time (over a few frames)
  songs(type) {
    const B = this.m.audio && this.m.audio.bank, Z = REAL[type] && B && B.has('world') && B.zones[REAL[type]]; if (Z) return Z;
    if (!this.made[type]) { this.made[type] = true; for (let k = 0; k < 2; k++) this.m.jobs.push(() => { (this.bank[type] || (this.bank[type] = [])).push({ buf: makeBird(this.c, type) }); if (this.m.offline) return; }); }
    return this.bank[type];
  }
  play(dest, t, buf, v, pan, rate) {
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; p.pan.value = pan;
    s.connect(g); g.connect(p); p.connect(dest); s.start(t);
    this.m.voice(s, 3, g, p);
  }
  // k: { birds 0..1, bugs 0..1, phase 0 morning / 1 day / 2 dusk }
  update(now, k) {
    const L = this.singers;
    if (k.birds < 0.02) L.length = 0;
    else if (now > this.spawnT && L.length < 1 + Math.round(k.birds * 3)) {
      const w = {}; for (const n in BIRDS) w[n] = BIRDS[n].w[k.phase];
      const type = wpick(w), bank = this.songs(type), B = BIRDS[type], e = bank && bank.length ? pick(bank) : null;
      if (e) L.push({ type, buf: e.buf, pan: range(-0.85, 0.85), lvl: (e.lufs ? gainFor(-34, e.lufs) : B.lvl) * range(0.35, 1), rate: range(0.97, 1.03), next: now + range(0.3, 2), left: Math.round(range(B.bout[0], B.bout[1])) });
      this.spawnT = now + range(2, 7) / Math.max(0.25, k.birds);
    }
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i];
      if (s.next >= now + LOOK) continue;
      if (s.next > now - 0.1) this.play(this.birdBus, Math.max(s.next, now + 0.01), s.buf, s.lvl * range(0.8, 1.1), s.pan, s.rate * range(0.99, 1.01));
      s.next = Math.max(s.next, now) + s.buf.duration + range(BIRDS[s.type].gap[0], BIRDS[s.type].gap[1]);
      if (--s.left <= 0) L.splice(i, 1);
    }
    // insects: a looped chorus of tree crickets plus two katydids answering each other
    const b = k.bugs;
    if (Math.abs(b - this.bugV) > 0.01) { this.bugV = b; this.bugBus.gain.setTargetAtTime(b * 0.2, now, 2); }
    if (b > 0.01) {
      this.bugOff = now;
      if (!this.bugsMade) { this.bugsMade = true; this.m.jobs.push(...makeCrickets(this.c, (x) => { this.bedBuf = x; }), () => { this.katy = [0, 1, 2, 3].map((k) => makeKatydid(this.c, k)); }); }
      if (!this.bed && this.bedBuf) {
        const s = this.c.createBufferSource(); s.buffer = this.bedBuf; s.loop = true; s.connect(this.bugBus);
        s.start(now + 0.05, rnd() * this.bedBuf.duration); this.bed = s; this.m.live += 1;
      }
      if (b > 0.3 && this.katy && now + LOOK > this.katyT) {
        if (this.katyLeft <= 0) { this.katyLeft = Math.round(range(10, 28)); this.katyT = now + range(3, 10); this.katyBuf = [pick(this.katy), pick(this.katy)]; }
        else {
          this.katyWho ^= 1; const w = this.katyWho;
          this.play(this.bugBus, Math.max(this.katyT, now + 0.01), this.katyBuf[w], w ? 0.9 : 0.6, w ? 0.55 : -0.6, range(0.98, 1.02));
          this.katyT = Math.max(this.katyT, now) + range(0.55, 0.85); this.katyLeft--;
        }
      }
    } else if (this.bed && now - this.bugOff > 10) { this.bed.stop(); this.bed.disconnect(); this.bed = null; this.m.live -= 1; }
  }
}

// ------------------------------------------------------------------ the score
export class Music {
  // opts (tests only): { ctx, volume, music: false, ambience: false } - with ctx (e.g. an OfflineAudioContext)
  // the same scheduler runs offline; game.activities.audio must then provide { ctx, master, verb }.
  constructor(game, opts = {}) {
    this.g = game; this.opts = opts;
    let v = opts.volume;
    if (v == null) { try { v = localStorage.getItem('uiuc.music'); } catch { v = null; } v = v == null || v === '' ? 0.5 : +v; }
    this.volume = clamp(Number.isFinite(+v) ? +v : 0.5, 0, 1);
    this.off = false; // Settings > Audio > Music: Off silences the score only (ambience and effects keep playing)
    if (!opts.ctx && opts.volume == null) try { this.off = localStorage.getItem('uiuc.musicOff') === '1'; } catch { /* private mode */ }
    this.offline = !!opts.ctx; this.ctx = null; this.ready = false;
    this.useMusic = opts.music !== false; this.useAmb = opts.ambience !== false;
    this.tracks = []; this.track = null; this.mood = null; this.want = null; this.wantT = 0; this.moodT = 0; this.moodAge = 99; this.forced = null;
    this.live = 0; this.peakLive = 0; this.urgency = 0; this.jobs = []; this.sdv = 1; this.ambK = { birds: 0, bugs: 0, phase: 1 };
    this.st = { until: 0, pri: 0, lastDiscover: -99 }; this.venues = null;
    this.world = null; this.wm = { level: 0, boss: false, near: null }; this.clock = new BeatClock(opts.now); this.late = 0;
    this.offs = [bus.on('space', (e) => this.onSpace(e || {})), bus.on('worldmusic', (e) => this.worldMusic(e || {}))];
    if (!this.offline && typeof document !== 'undefined') document.addEventListener('visibilitychange', () => this.onVisibility());
  }
  get audio() { const a = this.g && this.g.activities; return a && a.audio; }
  hidden() { return !this.offline && typeof document !== 'undefined' && document.hidden; }

  setVolume(v) {
    v = clamp(+v || 0, 0, 1); this.volume = v;
    try { localStorage.setItem('uiuc.music', v); } catch { /* private mode */ }
    if (this.out) this.out.gain.setTargetAtTime(this.off ? 0 : v, this.ctx.currentTime, 0.05);
  }

  setOff(off) {
    this.off = !!off;
    try { localStorage.setItem('uiuc.musicOff', off ? '1' : '0'); } catch { /* private mode */ }
    if (this.out) this.out.gain.setTargetAtTime(off ? 0 : this.volume, this.ctx.currentTime, off ? 0.25 : 0.4);
  }

  // ------------------------------------------------------------------ the big worlds
  // bus 'space' { on: true, world }: that world's own music, from its first bar, at once; without a world the music of
  // the little planets, as ever
  onSpace({ on, world }) {
    this.world = on && WORLDS.includes(world) ? world : null; this.wm = { level: 0, boss: false, near: null };
    if (this.world) { const M = 'w-' + this.world; for (const t of this.tracks) if (t.mood === M) t.dispose(); this.clock.begin(MOODS[M]); this.moodT = 0; }
  }
  // bus 'worldmusic' { level 0..3, boss, near }: more or fewer players from the next bar on; what is left out stays as it is
  worldMusic({ level, boss, near }) {
    const w = this.wm; if (level != null) w.level = clamp(Math.round(+level || 0), 0, 3); if (boss != null) w.boss = !!boss; if (near !== undefined) w.near = near || null; if (this.world) this.clock.pace(pace(MOODS['w-' + this.world], w.boss), this.clock.bar);
  }
  // under a roof (a cave, a dome, the silo) the music comes through the wall
  wall(now) { const f = this.world && nearKind(this.wm.near) === 'inside' ? 1700 : 13000; if (f !== this.toneF) this.tone.frequency.setTargetAtTime(this.toneF = f, now, 0.5); }
  // The beat, for anything that moves to the music: { t, bpm, playing, bar }. t: beats since the mood began, as a float,
  // at the moment that is HEARD now (the speaker's delay taken off); bar: beats in a bar (t % bar < 1 is the strong
  // one); playing: false when nothing can be heard and the clock only counts on at the mood's own pace. t never goes
  // back and never jumps: when the music starts late or stalls it is the music that waits for the clock's next bar
  // line, and what is left is made up by running a little faster or slower (src/audio/beat.js). It runs on while the
  // game is paused, and never by more than half a second between two frames.
  beat() { this.tickClock(); const k = this.clock; return { t: k.t, bpm: k.bpm, playing: k.playing, bar: k.bar }; }
  tickClock() {
    const c = this.ctx, x = this.track, tr = x && !(this.world && x.mood !== 'w-' + this.world) ? x : null, on = !!(this.ready && c.state === 'running' && this.volume > 0 && !this.off && !this.hidden() && tr && tr.bars.length);
    if (c) { const l = clamp(c.outputLatency || c.baseLatency || 0, 0, 0.4); this.late += (l - this.late) * (this.late ? 0.05 : 1); }
    if (tr) this.clock.pace(tr.piece.bpmNow, tr.piece.beats);
    this.clock.tick(on ? tr.bars : null, on ? c.currentTime - this.late : 0);
  }
  dispose() { for (const f of this.offs) f(); }

  update(dt) {
    const a = this.audio, c = this.opts.ctx || (a && a.ctx); this.tickClock();
    if (!c) return;
    if (!this.ready) this.init(c);
    if (this.jobs.length) this.jobs.shift()();
    if (!this.offline && c.state !== 'running') return;
    const now = c.currentTime, g = this.g;
    this.moodAge += dt;
    if ((this.moodT -= dt) <= 0) { this.moodT = 0.25; this.think(now); }
    if (this.volume > 0 && !this.off) for (const tr of this.tracks) tr.tick(now, now + LOOK);
    for (let i = this.tracks.length - 1; i >= 0; i--) if (this.tracks[i].dead) this.tracks.splice(i, 1);
    if (this.amb) this.amb.update(now, this.ambK);
  }

  // mood, ducking and ambience targets, four times a second
  think(now) {
    const g = this.g, s = g.state, acts = g.activities, pp = acts && acts.pp;
    this.urgency = pp ? (pp.t < 25 ? 2 : pp.t < 70 ? 1 : 0) : 0; this.nowT = now;
    const away = !!this.world || (g.space && g.space.on), own = away || (g.fun && g.fun.stages && g.fun.stages.some((x) => x.on && !x.mood));   // (a game that takes the whole screen: its own music, or the planets' mood)
for (const t of this.tracks) if (t.world) t.join(this.wm); this.wall(now);
    if (this.track && !this.track.world) this.track.piece.level = away && g.space ? g.space.level : 0;
    const st = g.fun && g.fun.stages && g.fun.stages.find((x) => x.on && x.mood);   // (one that asks for a tune of the campus: its mood)
    const sd = away || st ? 1 : own ? 0 : s === 'chimes' ? 0.15 : s === 'paused' || s === 'custom' ? 0.6 : 1;
    if (sd !== this.sdv) { this.sdv = sd; this.sduck.gain.setTargetAtTime(sd, now, 0.3); }
    if (this.useMusic) {
      const want = this.forced || (st && st.mood) || this.pickMood();
      if (want !== this.mood) {
        if (want !== this.want) { this.want = want; this.wantT = 0; } else this.wantT += 0.25;
        const need = !this.mood || this.mood === 'title' || this.mood === 'space' || this.world || this.mood.startsWith('w-') ? 0 : Math.max(QUICK[want] ?? 2, want in QUICK && want !== 'ride' ? 0 : HOLD[this.mood] || 0);
        if (this.wantT >= need && (this.moodAge > 6 || this.world || this.mood.startsWith('w-') || want === 'race' || want === 'title' || want === 'space' || this.mood === 'title' || this.mood === 'space')) this.setMood(want, now);
      } else this.want = null;
    }
    // ambience
    const env = g.env || {}, el = env.state ? env.state.el : 10, h = env.hour ?? 17.9, W = (g.weather && g.weather.cur) || {};
    const wet = clamp(1 - ((W.rain || 0) * 1.8 + (W.snow || 0) * 1.6 + (W.storm || 0)), 0, 1) * (1 - 0.4 * clamp(W.wind || 0, 0, 1));
    const sf = own ? 0 : s === 'title' ? 0.5 : s === 'chimes' ? 0.3 : pp ? 0.5 : 1;
    const hf = h >= 5 && h < 9.5 ? 1 : h < 12 ? 0.65 : h < 16 ? 0.4 : 0.55;
    const K = this.ambK;
    K.birds = clamp((el + 1) / 5, 0, 1) * hf * wet * sf;
    K.bugs = clamp((3 - el) / 7, 0, 1) * ((W.snow || 0) > 0.05 ? 0 : 1) * clamp(1 - (W.rain || 0) * 2, 0, 1) * (own ? 0 : s === 'chimes' ? 0.5 : 1);
    K.phase = h < 10 ? 0 : el < 5 && h > 12 ? 2 : 1;
  }
  pickMood() {
    const g = this.g;
    if (g.state === 'title') return 'title';
    if (this.world) return 'w-' + this.world;
    if (g.space && g.space.on) return 'space';
    const F = g.fun, P = g.player, A = g.gadgets && g.gadgets.air, E = g.social && g.social.events && g.social.events.inside() && g.social.events.cur();
    if ((g.activities && g.activities.pp) || (F && F.races && F.races.run && F.races.run.t > -3.2)) return 'race';
    if (E) return E.k === 'tag' || E.k === 'snow' ? 'race' : 'ride';   // a live event you joined
    if (this.nearVenue()) return 'band';
    if (A && A.mode && A.mode !== 'hidden' && A.mode !== 'puppet' && A.mode !== 'roof' && (P.pos.y > 7 || A.mode === 'swing')) return 'soar';
    if (P && P.boarding && P.pos.y > (this.mood === 'soar' ? 12 : 18) && P.speed > 6) return 'soar';
    if (P && (P.riding || P.boarding) && P.speed > 2.5 && !g.indoors) return 'ride';
    const W = (g.weather && g.weather.cur) || {}, el = g.env && g.env.state ? g.env.state.el : 10;
    const wet = (W.rain || 0) + (W.snow || 0) + (W.storm || 0) * 0.5 + Math.max(0, (W.fog || 1) - 10) / 12;
    if (this.mood === 'hush' ? wet > 0.15 : wet > 0.3) return 'hush';
    return (this.mood === 'night' ? el < 0.5 : el < -1.5) ? 'night' : 'day';
  }
  nearVenue() {
    const g = this.g, h = g.hud, cp = h && h.curPlace;
    if (cp && VENUES.includes(cp.name)) return true;
    const P = g.player && g.player.pos;
    if (!P || !h || !h.places || !h.places.length) return false;
    if (!this.venues) {
      this.venues = [];
      for (const p of h.places) {
        if (!VENUES.includes(p.name)) continue;
        if (p.poly && p.poly.length) {
          let x = 0, z = 0; for (const q of p.poly) { x += q[0]; z += q[1]; } x /= p.poly.length; z /= p.poly.length;
          let r = 0; for (const q of p.poly) r = Math.max(r, Math.hypot(q[0] - x, q[1] - z));
          this.venues.push({ x, z, r });
        } else if (p.x != null) this.venues.push({ x: p.x, z: p.z, r: p.r || 60 });
      }
    }
    for (const v of this.venues) if (Math.hypot(P.x - v.x, P.z - v.z) < v.r + 40) return true;
    return false;
  }
  setMood(mood, now) {
    const prev = this.track, fast = mood === 'race' || this.mood === 'race';
    let tr = this.tracks.find((x) => x.mood === mood && !x.dead);
    if (!tr) { tr = this.make(mood); if (tr.world) tr.join(this.wm); tr.start(this.world ? this.clock.barAt(now, this.late) : now + 0.06); this.tracks.push(tr); }
    if (!this.world) this.clock.begin(tr.piece.M);   // (a world's clock began when you came in)
    tr.fadeTo(1, now, mood === 'race' ? 0.3 : fast ? 0.8 : 1.1);
    if (prev && prev !== tr) prev.fadeTo(0, now, mood === 'race' ? 0.35 : 1);
    this.track = tr; this.mood = mood; this.moodAge = 0; this.want = null;
    const [lp, vb] = FX[mood];
    this.padF.frequency.setTargetAtTime(lp, now, 1.5); this.verbOut.gain.setTargetAtTime(vb, now, 1.5);
    while (this.tracks.length > 3) { const i = this.tracks.findIndex((x) => x !== tr); this.tracks[i].dispose(); this.tracks.splice(i, 1); }
  }
  make(mood) { return new Track(this, mood); }
  // the recorded orchestra is here
  real() { const B = this.audio && this.audio.bank; return !!B && B.has('orch') && B.has('keys'); }
  onVisibility() {
    if (!this.ready) return;
    const h = document.hidden, t = this.ctx.currentTime;
    this.hide.gain.setTargetAtTime(h ? 0 : 1, t, h ? 0.15 : 0.8);
    if (this.amb) this.amb.out.gain.setTargetAtTime(h ? 0 : 1, t, h ? 0.15 : 0.8);
  }
  stats() { return { mood: this.mood, tracks: this.tracks.length, live: this.live, peakLive: this.peakLive, key: this.track && this.track.key, section: this.track && this.track.piece.name, real: this.real(), tempo: this.track && this.track.tempo }; }

  // short musical rewards, in the key of whatever is playing; they ride the effects bus and duck the score
  stinger(kind) {
    const a = this.audio, c = this.opts.ctx || (a && a.ctx);
    if (!c || !PRI[kind]) return;
    if (!this.ready) this.init(c);
    const now = c.currentTime, S = this.st, pri = PRI[kind];
    if (kind === 'discover' && now - S.lastDiscover < 6) return;
    if (now < S.until && pri <= S.pri) return;
    if (kind === 'discover') S.lastDiscover = now;
    const t = now + 0.03, d = pri > 4 ? this.stBig : this.stBus, T = 58 + pc((this.track ? this.track.key : 62) - 58);
    const real = this.real(), soft = !real && this.world ? STAND : 1, N = (i, at, m, v, dur) => this.play(i, d, t + at, m, v * soft, dur, real);
    let len = 2;
    if (kind === 'discover') { // two soft chimes over a harp
      N('glock', 0, T + 19, 0.7, 1); N('glock', 0.17, T + 24, 0.9, 1.4); N('harp', 0, T + 7, 0.6, 1); N('harp', 0.17, T + 12, 0.6, 1.2);
      len = 1.6;
    } else if (kind === 'achieve') { // a harp runs up to a bright chord: strings, horns, a bell
      [0, 4, 7, 12, 16, 19].forEach((x, i) => N('harp', i * 0.07, T + x, 0.5 + i * 0.07, 1));
      N('glock', 0.42, T + 31, 0.8, 1.4); for (const x of [0, 7, 16]) N('str', 0.38, T + x, 0.6, 1.3); for (const x of [-5, 4]) N('horn', 0.38, T + x, 0.6, 1.2); N('timp', 0.42, 42 + pc(T - 42), 0.7, 1);
      len = 2.4;
    } else if (kind === 'rare') { // Pinto Bean: a glissando, a shimmering chord, twinkles
      [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19].forEach((x, i) => N('harp', i * 0.045, T + x, 0.45 + i * 0.03, 0.5));
      [19, 24, 28, 31].forEach((x, i) => N('glock', 0.58 + i * 0.05, T + x, 0.6, 1.6)); for (const x of [0, 7, 14, 18]) N('str', 0.4, T + x, 0.5, 2.2); for (const x of [-5, 4]) N('horn', 0.55, T + x, 0.5, 1.8);
      for (let i = 0; i < 3; i++) N('glock', 1.1 + i * range(0.22, 0.32), T + 24 + pick([4, 7, 12, 14]), 0.35, 0.7);
      len = 3.2;
    } else if (kind === 'piece') { // a piece of glass: the head of the main theme as a fanfare, and up from there
      const F = [[0, 4, 0.12], [0.13, 7, 0.12], [0.26, 14, 0.46], [0.78, 12, 0.12], [0.91, 16, 0.12], [1.04, 19, 1.25]];
      for (const [at, x, d] of F) { N('tpt', at, T + x, 0.95, d); N('horn', at, T + x - 12, 0.9, d); N('glock', at, T + x + 12, 0.7, 0.8); }
      for (const x of [-7, 0, 5]) N('str', 0.26, T + x, 0.7, 0.5); for (const x of [-12, 0, 4, 7, 12]) N('str', 1.04, T + x, 0.75, 1.3); for (const x of [-8, -5]) N('horn', 1.04, T + x, 0.7, 1.2);
      for (let i = 0; i < 9; i++) N('harp', 0.72 + i * 0.036, T + [0, 4, 7, 12, 16, 19, 24, 28, 31][i] - 12, 0.6, 0.6);
      N('timp', 0.26, 42 + pc(T + 5 - 42), 0.8, 0.5); N('timp', 1.04, 42 + pc(T - 42), 1, 1); N('crash', 1.04, 0, 0.5, 1.4); [24, 31, 28, 36].forEach((x, i) => N('glock', 1.3 + i * 0.13, T + x, 0.5, 0.8)); len = 2.5;
    } else if (kind === 'world') { // a new world opens: low, then wider and wider, then the whole of it
      N('swell', 0, 0, 0.9, 2); for (const [at, B, U] of [[0, -4, [3, 8, 12]], [0.7, -2, [5, 10, 14]], [1.4, 0, [7, 12, 16, 19]]]) { const d = at > 1 ? 2.2 : 0.72; N('low', at, T + B - 24, 1, d); N('str', at, T + B - 12, 0.8, d); for (const x of U) { N('str', at, T + x, 0.75, d); N('horn', at, T + x - 12, 0.8, d); } }
      [[1.4, 7, 0.2], [1.62, 12, 0.2], [1.84, 14, 0.2], [2.06, 19, 1.5]].forEach(([at, x, d]) => { N('tpt', at, T + x, 0.95, d); N('glock', at, T + x + 12, 0.7, 1); });
      for (let i = 0; i < 12; i++) N('harp', 1.05 + i * 0.034, T + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28][i] - 5, 0.6, 0.7); N('timp', 1.4, 42 + pc(T - 42), 1.1, 1.2); N('crash', 1.4, 0, 0.8, 1.8); N('tub', 1.4, T + 12, 0.8, 2); len = 3.6;
    } else if (kind === 'king') { // the king is down (after his fall: WorldSound.kingDown): the band has been waiting for this
      const o = 1.25, F = [[0, 12, 0.2], [0.24, 12, 0.1], [0.36, 12, 0.1], [0.48, 16, 0.3], [0.84, 14, 0.1], [0.96, 16, 0.1], [1.08, 19, 0.3], [1.44, 21, 0.1], [1.56, 23, 0.1], [1.68, 24, 1.3]];
      for (const [at, x, d] of F) { N('tpt', o + at, T + x - 5 + 5, 0.95, d); N('horn', o + at, T + x - 12, 0.9, d); if (d > 0.15) N('glock', o + at, T + x + 12, 0.6, 0.8); }
      for (const [at, B, U, d] of [[0, 0, [4, 7], 0.45], [0.48, 5, [9, 12], 0.55], [1.08, 7, [11, 14], 0.55], [1.68, 0, [4, 7, 12, 16], 1.4]]) { N('low', o + at, T + B - 24, 1, d); N('timp', o + at, 42 + pc(T + B - 42), 1, 0.6); for (const x of U) N('str', o + at, T + x, 0.8, d); }
      for (let i = 0; i < 8; i++) N('snrA', o + 1.2 + i * 0.06, 0, 0.4 + i * 0.07, 0.2); N('crash', o + 1.68, 0, 0.9, 1.8); len = 4.4;
    } else if (kind === 'fail') { // gentle: 5 falls to the minor 3rd over a soft minor chord
      N('piano', 0, T + 7, 0.8, 0.45); N('piano', 0.42, T + 3, 0.75, 1.3); for (const x of [-5, 0, 3]) N('str', 0, T + x, 0.35, 1.6);
      len = 2;
    } else { // start: a short welcoming swell
      for (const x of [0, 7, 14, 16]) N('str', 0, T + x, 0.55, 1.6); for (const x of [-5, 4]) N('horn', 0.3, T + x, 0.45, 1.3);
      [0, 4, 7, 14, 19].forEach((x, i) => N('harp', 0.45 + i * 0.05, T + x, 0.6, 1.4)); N('glock', 0.85, T + 31, 0.5, 1.3);
      len = 2.4;
    }
    S.until = now + len * 0.6; S.pri = pri;
    const p = this.duck.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now); else { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); }
    p.setTargetAtTime(DUCK[kind], now, 0.05); p.setTargetAtTime(1, t + len, 0.5);
  }

  // ---------------------------------------------------------------- graph
  init(c) {
    this.ctx = c; this.ready = true;
    const a = this.audio || {};
    const G = (v = 1) => { const g = c.createGain(); g.gain.value = v; return g; };
    const F = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.out = G(this.off ? 0 : this.volume); this.out.connect(a.mix ? a.mix.score : c.destination);
    this.hide = G(this.hidden() ? 0 : 1); this.hide.connect(this.out);
    this.sduck = G(1); this.sduck.connect(this.hide);
    this.duck = G(1); this.duck.connect(this.sduck);
    const tone = F('lowpass', 13000, 0.5); const air = F('highshelf', 3200, 0.7); air.gain.value = 2.5; tone.connect(air); air.connect(this.duck);
    this.sum = G(LEVEL); this.sum.connect(tone); this.tone = tone; this.toneF = 13000;
    this.verb = c.createConvolver(); this.jobs.push(...makeIR(c, 2.6, this.verb));
    const vhp = F('highpass', 180, 0.5); this.verbOut = G(0.8);
    this.verb.connect(vhp); vhp.connect(this.verbOut); this.verbOut.connect(this.sum);
    this.fam = {};
    const fam = (name, chain, send) => {
      const inn = G(1); let last = inn; for (const n of chain) { last.connect(n); last = n; }
      last.connect(this.sum); const sg = G(send); last.connect(sg); sg.connect(this.verb);
      this.fam[name] = inn; return chain[0];
    };
    this.padF = fam('pad', [F('lowpass', 7000, 0.4)], 0.42);
    for (const [dl0, rate, pan] of [[0.017, 0.13, -0.75], [0.023, 0.087, 0.75]]) { // stereo chorus on the pads
      const dl = c.createDelay(0.1); dl.delayTime.value = dl0;
      const lfo = c.createOscillator(); lfo.frequency.value = rate; const lg = G(0.0035); lfo.connect(lg); lg.connect(dl.delayTime); lfo.start();
      const pn = c.createStereoPanner(); pn.pan.value = pan; const dg = G(0.5);
      this.padF.connect(dl); dl.connect(dg); dg.connect(pn); pn.connect(this.sum);
    }
    fam('keys', [F('lowpass', 9000, 0.5)], 0.34);
    fam('low', [F('lowpass', 2200, 0.6), F('highpass', 40, 0)], 0.12);
    fam('perc', [F('lowpass', 11000, 0)], 0.2);
    fam('brass', [F('lowpass', 6000, 0.5)], 0.4);
    const wave = (fn, n) => { const re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let k = 1; k <= n; k++) im[k] = fn(k); return c.createPeriodicWave(re, im); };
    this.wPad = wave((k) => Math.pow(k, -1.7) * (k % 2 ? 1 : 0.7), 16);
    this.wBass = wave((k) => [0, 1, 0.42, 0.2, 0.09, 0.04, 0.02][k] || 0, 6);
    this.wPluck = wave((k) => (k % 2 ? 1 : 0.35) / (k * k), 12);
    this.wBrass = wave((k) => (k <= 5 ? 1.2 : 1) / k, 28);
    this.buf = {}; this.jobs.push(...makeDrums(c, this.buf)); // generated over the next frames
    const fx = a.mix ? a.mix.ui : a.master || c.destination, wd = a.mix ? a.mix.world : fx;
    this.stBus = G(1.6); this.stBus.connect(fx); this.stBig = G(4.2); this.stBig.connect(fx);
    if (a.verb) { const sv = G(0.3); this.stBus.connect(sv); this.stBig.connect(sv); sv.connect(a.verb); }
    if (this.useAmb) this.amb = new Ambience(this, wd, a.verb);
    if (this.offline) while (this.jobs.length) this.jobs.shift()();
  }

  // ---------------------------------------------------------------- instruments (dest, time, midi, velocity 0..1, duration)
  // a note of the score: the recording nearest in pitch, or the synthesised stand-in
  play(i, dest, t, m, v, dur, real) {
    const [, , db, att, rel, alt] = PLAYERS[i];
    if (WORLD_ONLY.has(i)) { const K = this.audio && this.audio.bank; real = !!K && K.has('worlds'); if (!real && alt && alt[0] === '=') { this.play(alt.slice(1), dest, t, m, v, dur, this.real()); return; } }
    if (!real) {
      if (alt === 'pad') { if (dur > 0.7) this.pad(dest, t, m, v * 1.3, dur, 0.25, 0.6); else this.pluck(dest, t, m, v, dur); }
      else if (alt === 'brass') this.brass(dest, t, [m], v * 0.6, dur, 0.5); else if (alt === 'bass') this.bass(dest, t, m, v * 0.8, dur); else if (alt === 'ep') this.ep(dest, t, m, v, dur); else if (alt === 'pluck') this.pluck(dest, t, m, v, Math.max(dur, 0.25)); else if (alt === 'bell') this.bell(dest, t, m, v, 0, 1); else if (alt) this.hit(dest, t, alt, v * 0.3, 1);
      return;
    }
    const B = this.audio.bank, e = i === 'timp' ? B.zones[m > 49 ? 'timpB' : 'timpA'][0] : m ? B.zone(i === 'fiddle' && dur < 0.32 ? 'fid' : i, m) : WORLD_ONLY.has(i) ? B.take(i) : B.get(i + '0'); if (!e) return;   // (the fiddle has short strokes of its own)
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), a = Math.pow(10, db / 20) * v; let last = s, fl = null;
    s.buffer = e.buf; if (m) s.playbackRate.value = Math.pow(2, (m - (i === 'timp' ? (m > 49 ? 52.4 : 46.8) : e.midi)) / 12);
    if (i === 'horn' || i === 'tpt') { fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 0.3; fl.frequency.setValueAtTime(700 + 900 * v, t); fl.frequency.linearRampToValueAtTime(1100 + 3600 * v * v, t + 0.12); s.connect(fl); last = fl; }   // played harder: brighter
    last.connect(g); g.connect(dest);
    if (e.loop) {   // held: in, on, away; a long string note swells a little
      s.loop = true; s.loopStart = e.ls; s.loopEnd = e.le; const A = i === 'str' && dur > 1.6 ? 0.28 : att, end = t + Math.max(dur, A + 0.05);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (dur > 1.6 ? 0.85 : 1), t + A); if (dur > 1.6) g.gain.linearRampToValueAtTime(a, t + A + dur * 0.4);
      g.gain.setValueAtTime(a, Math.max(end, t + A + (dur > 1.6 ? dur * 0.4 : 0))); g.gain.setTargetAtTime(0, end, rel * 0.6); s.start(t, i === 'str' ? rnd() * e.ls : 0); s.stop(end + rel * 3.5);
    } else { s.start(t); g.gain.setValueAtTime(a, t); const len = e.le / s.playbackRate.value; if (dur + rel < len) { g.gain.setTargetAtTime(0, t + dur, rel); s.stop(Math.min(t + len, t + dur + rel * 5)); } }
    this.voice(s, 2, g, ...(fl ? [fl] : []));
  }
  voice(src, n, ...nodes) {
    this.live += n; if (this.live > this.peakLive) this.peakLive = this.live;
    src.onended = () => { this.live -= n; src.disconnect(); for (const x of nodes) x.disconnect(); };
  }
  // FM electric piano: 1:1 carrier/modulator; the index decays, so the attack is bright and the tail mellow
  ep(dest, t, m, v, dur, rel = 0.14) {
    const c = this.ctx, f = mtof(m), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * 1.0016;
    const I = clamp(1.7 - (m - 52) / 30, 0.3, 1.6) * (0.5 + 0.5 * v) * f;
    mg.gain.setValueAtTime(I, t); mg.gain.setTargetAtTime(I * 0.2, t, 0.16);
    const tau = clamp(1.5 - (m - 48) * 0.035, 0.4, 1.5), off = t + Math.max(0.08, Math.min(dur, tau * 2.1));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085 * v, t + 0.005); g.gain.setTargetAtTime(0, t + 0.005, tau); g.gain.setTargetAtTime(0, off, rel);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(dest);
    const end = off + rel * 5; mod.start(t); car.start(t); mod.stop(end); car.stop(end);
    this.voice(car, 4, mod, mg, g);
  }
  // soft pad: one rolled-off saw-ish oscillator per note (the pad bus adds the chorus), slow detune drift
  pad(dest, t, m, v, dur, att = 1.2, rel = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.wPad); o.frequency.value = mtof(m);
    o.detune.setValueAtTime((rnd() - 0.5) * 14, t); o.detune.linearRampToValueAtTime((rnd() - 0.5) * 14, t + dur);
    att = Math.min(att, dur * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * v, t + att); g.gain.setTargetAtTime(0, t + dur, rel * 0.35);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + rel * 2);
    this.voice(o, 2, g);
  }
  // harp-like pluck; the decay follows the note length
  pluck(dest, t, m, v, dur) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), tau = clamp(dur * 0.6, 0.12, 0.45);
    o.setPeriodicWave(this.wPluck); o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08 * v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, tau);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + tau * 4.6);
    this.voice(o, 2, g);
  }
  // celesta / glockenspiel: fundamental plus a quickly fading upper partial
  bell(dest, t, m, v, dur, tau = 1.1) {
    const c = this.ctx, f = mtof(m), o1 = c.createOscillator(), o2 = c.createOscillator(), g1 = c.createGain(), g2 = c.createGain(), pk = 0.07 * v;
    o1.frequency.value = f; o2.frequency.value = f * (f * 4 < 6000 ? 4 : 2) * 1.002;
    g1.gain.setValueAtTime(0, t); g1.gain.linearRampToValueAtTime(pk, t + 0.002); g1.gain.setTargetAtTime(0, t + 0.002, tau);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(pk * 0.28, t + 0.0015); g2.gain.setTargetAtTime(0, t + 0.0015, tau * 0.22);
    o1.connect(g1); o2.connect(g2); g1.connect(dest); g2.connect(dest);
    o1.start(t); o2.start(t); o1.stop(t + tau * 4); o2.stop(t + tau * 1.1);
    this.voice(o1, 2, g1); this.voice(o2, 2, g2);
  }
  bass(dest, t, m, v, dur) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.wBass); o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.012); g.gain.setTargetAtTime(0.12 * v, t + 0.012, 0.3); g.gain.setTargetAtTime(0, t + Math.max(0.1, dur), 0.07);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + Math.max(0.1, dur) + 0.35);
    this.voice(o, 2, g);
  }
  // brass section: notes share one swelling lowpass (the "blat"), with a small pitch scoop
  brass(dest, t, notes, v, dur, bright = 1) {
    const c = this.ctx, fl = c.createBiquadFilter(), g = c.createGain(); dur = Math.max(0.12, dur);
    fl.type = 'lowpass'; fl.Q.value = 1.4;
    fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(700 + 2000 * bright * v, t + 0.05);
    fl.frequency.setTargetAtTime(450 + 1000 * bright * v, t + 0.05, 0.12); fl.frequency.setTargetAtTime(250, t + dur, 0.06);
    const a = 0.1 * v / Math.sqrt(notes.length);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.03); g.gain.setTargetAtTime(a * 0.8, t + 0.03, 0.2); g.gain.setTargetAtTime(0, t + dur, 0.06);
    fl.connect(g); g.connect(dest);
    const end = t + dur + 0.45, os = [];
    for (const m of notes) {
      const o = c.createOscillator(); o.setPeriodicWave(this.wBrass); o.frequency.value = mtof(m);
      o.detune.setValueAtTime(-24 + rnd() * 6, t); o.detune.linearRampToValueAtTime((rnd() - 0.5) * 6, t + 0.06);
      o.connect(fl); o.start(t); o.stop(end); os.push(o);
    }
    this.voice(os[0], notes.length + 2, ...os.slice(1), fl, g);
  }
  hit(dest, t, name, v, rate = 1) {
    const b = this.buf[name]; if (!b) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = v;
    s.connect(g); g.connect(dest); s.start(t);
    this.voice(s, 2, g);
  }
}

// ------------------------------------------------------------------ DSP helpers for the small generated buffers
function normalize(d, peak) { let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m; }
function noiseFill(d) { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
function filt(d, type, f, q, sr) { // RBJ biquad, in place
  const w = 2 * Math.PI * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
}
// a warm hall: noise whose brightness and level decay together (RT60 about 2.6 s); built as three jobs
// (one per channel, then the convolver set-up) so no single frame pays for all of it
function makeIR(c, sec, conv) {
  const sr = c.sampleRate, n = Math.floor(sec * sr), b = c.createBuffer(2, n, sr), pre = Math.floor(0.016 * sr);
  const chan = (ch) => () => {
    const d = b.getChannelData(ch); let y = 0;
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr, k = 0.04 + 0.5 * Math.exp(-t * 2.2); y += k * (Math.random() * 2 - 1 - y); d[i] = y * Math.exp(-t * 2.4) * Math.min(1, t / 0.03); }
  };
  return [chan(0), chan(1), () => { conv.buffer = b; }];
}
function makeDrums(c, B) { // returns one job per buffer
  const sr = c.sampleRate, jobs = [];
  // drive > 0 pre-compresses the hit (tanh), so drums carry their weight with lower peaks
  const mk = (name, sec, fn, peak = 0.9, drive = 2.2) => jobs.push(() => {
    const n = Math.ceil(sec * sr), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), f = Math.floor(0.008 * sr);
    fn(d, n); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    if (drive) { normalize(d, 1); const k = Math.tanh(drive); for (let i = 0; i < n; i++) d[i] = Math.tanh(drive * d[i]) / k; }
    normalize(d, peak); B[name] = b;
  });
  const env = (d, f) => { for (let i = 0; i < d.length; i++) d[i] *= f(i / sr); };
  mk('tap', 0.14, (d) => { noiseFill(d); filt(d, 'bp', 2600, 0.9, sr); env(d, (t) => Math.min(1, t / 0.001) * Math.exp(-t / 0.024)); });
  mk('shaker', 0.14, (d) => { noiseFill(d); filt(d, 'hp', 3000, 0.7, sr); filt(d, 'lp', 6000, 0.7, sr); filt(d, 'lp', 6500, 0.7, sr); env(d, (t) => (t < 0.01 ? t / 0.01 : Math.exp(-(t - 0.01) / 0.035))); }, 0.7);
  mk('snr', 0.34, (d, n) => {
    noiseFill(d); filt(d, 'hp', 700, 0.7, sr); filt(d, 'bp', 2600, 0.5, sr); filt(d, 'lp', 5500, 0.7, sr); filt(d, 'lp', 7000, 0.7, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (d[i] * 1.6 * Math.exp(-t / 0.08) + 0.55 * Math.sin(2 * Math.PI * 330 * t) * Math.exp(-t / 0.018) + 0.45 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.04)) * Math.min(1, t / 0.0006); }
  });
  mk('bdm', 0.7, (d, n) => { const z = new Float32Array(n); noiseFill(z); filt(z, 'lp', 1200, 0.7, sr); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (70 + 22 * Math.exp(-t / 0.02)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.15) * Math.min(1, t / 0.002) + 0.5 * z[i] * Math.exp(-t / 0.006); } }, 0.9, 0);
  mk('crash', 2.2, (d) => { noiseFill(d); filt(d, 'bp', 3800, 0.6, sr); filt(d, 'lp', 6000, 0.7, sr); filt(d, 'lp', 7000, 0.7, sr); env(d, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.55)); }, 0.6, 0);
  return jobs;
}
// one whistled note into d: frequency breakpoints fr (Hz, cosine-interpolated), smooth envelope, optional vibrato
function tone(d, sr, t0, dur, fr, amp, o = {}) {
  const n0 = Math.floor(t0 * sr), n = Math.floor(dur * sr), K = fr.length - 1, att = o.att ?? 0.12, vr = o.vr || 0, vd = o.vd || 0, h2 = Math.max(...fr) > 3500 ? 0 : 0.08;
  let ph = 0;
  for (let i = 0; i < n && n0 + i < d.length; i++) {
    const u = i / n, x = u * K, k = Math.min(K - 1, x | 0), w = 0.5 - 0.5 * Math.cos(Math.PI * (x - k));
    let f = K ? fr[k] + (fr[k + 1] - fr[k]) * w : fr[0];
    if (vr) f *= 1 + vd * Math.sin(2 * Math.PI * vr * i / sr);
    ph += 2 * Math.PI * f / sr;
    const e = u < att ? Math.sin(0.5 * Math.PI * u / att) : Math.cos(0.5 * Math.PI * (u - att) / (1 - att));
    d[n0 + i] += amp * e * (Math.sin(ph) + h2 * Math.sin(2 * ph));
  }
}
// birds of a September campus, loosely: robin, cardinal, chickadee, chipping sparrow, house finch, chips, dove
function makeBird(c, type) {
  const sr = c.sampleRate, P = range(0.94, 1.06), notes = []; let T = 0.01;
  const add = (dur, fr, amp = 1, o) => { notes.push([T, dur, fr.map((f) => f * P), amp, o]); T += dur; };
  const gap = (g) => { T += g; };
  if (type === 'cardinal') {
    const n = 3 + ((rnd() * 4) | 0), d0 = range(0.17, 0.24), hi = range(3600, 4200), lo = range(1800, 2200);
    for (let i = 0; i < n; i++) { add(d0 * (1 - i * 0.04), [hi, hi * 0.92, lo], 1 - i * 0.03, { att: 0.08 }); gap(range(0.05, 0.09)); }
    if (chance(0.5)) for (let i = 0; i < 3; i++) { add(0.09, [lo * 1.1, hi * 0.85], 0.8, { att: 0.3 }); gap(0.05); }
  } else if (type === 'chickadee') {
    const f1 = range(3750, 4050); add(0.3, [f1, f1 * 0.985], 1, { att: 0.15 }); gap(range(0.04, 0.08)); add(0.34, [f1 * 0.86, f1 * 0.85], 0.8, { att: 0.2 });
    if (chance(0.3)) { gap(0.03); add(0.2, [f1 * 0.86, f1 * 0.85], 0.6); }
  } else if (type === 'robin') {
    const n = 3 + ((rnd() * 3) | 0);
    for (let i = 0; i < n; i++) { add(range(0.13, 0.2), [range(1900, 2800), range(2400, 3300), range(1900, 2700)], range(0.7, 1), { att: 0.2 }); gap(range(0.06, 0.12)); }
  } else if (type === 'sparrow') {
    const n = 12 + ((rnd() * 10) | 0), per = 1 / range(13, 17), f0 = range(4800, 5600);
    for (let i = 0; i < n; i++) { add(per * 0.55, [f0, f0 * 0.72], 0.6 + 0.4 * Math.min(1, i / 4), { att: 0.15 }); gap(per * 0.45); }
  } else if (type === 'finch') {
    const n = 9 + ((rnd() * 8) | 0);
    for (let i = 0; i < n; i++) { const f = range(2400, 4600); add(range(0.05, 0.09), [f, f * range(0.75, 1.3)], range(0.6, 1), { att: 0.2 }); gap(range(0.01, 0.04)); }
    add(0.24, [3800, 2400], 0.8, { att: 0.15, vr: 55, vd: 0.06 });
  } else if (type === 'chip') {
    const n = 1 + ((rnd() * 3) | 0), f0 = range(4600, 5400);
    for (let i = 0; i < n; i++) { add(0.035, [f0, f0 * 0.75], 1, { att: 0.2 }); gap(range(0.18, 0.32)); }
  } else { // dove: coo-OO-oo, oo, oo, oo
    const f = range(440, 500);
    add(0.28, [f * 0.95, f * 1.12], 0.55, { att: 0.35 }); gap(0.08); add(0.55, [f * 1.15, f * 1.22, f * 1.08], 1, { att: 0.25 }); gap(0.42);
    for (let i = 0; i < 3; i++) { add(0.48, [f * 1.02, f * 0.98], 0.8 - i * 0.12, { att: 0.3 }); gap(0.28); }
  }
  const b = c.createBuffer(1, Math.ceil((T + 0.05) * sr), sr), d = b.getChannelData(0);
  for (const [t0, dur, fr, amp, o] of notes) tone(d, sr, t0, dur, fr, amp, o);
  normalize(d, 0.5);
  return b;
}
// a seamless 10.5 s stereo loop: snowy tree crickets chirping nearly in unison, two ground crickets trilling on
// and off, and one nearer field cricket
function makeCrickets(c, done) { // returns small jobs (one per insect) so no frame stalls; done(buffer) at the end
  const sr = c.sampleRate, P = 0.5, N = 21, n = Math.floor(P * N * sr), b = c.createBuffer(2, n, sr), dl = b.getChannelData(0), dr = b.getChannelData(1), jobs = [];
  const put = (i, x, gl, gr) => { const j = i < n ? i : i - n; dl[j] += x * gl; dr[j] += x * gr; };
  const pans = (p, a) => [Math.sqrt(0.5 * (1 - p)) * a, Math.sqrt(0.5 * (1 + p)) * a];
  for (let k = 0; k < 6; k++) jobs.push(() => {
    const f = range(2650, 3050), [gl, gr] = pans(range(-0.8, 0.8), range(0.25, 1)), off = 0.05 + range(-0.02, 0.02), dur = range(0.1, 0.14), am = range(38, 52), m = Math.floor(dur * sr);
    const env = new Float32Array(m), w = 2 * Math.PI * f / sr;
    for (let i = 0; i < m; i++) env[i] = Math.pow(Math.sin(Math.PI * i / m), 0.8) * (0.75 + 0.25 * Math.sin(2 * Math.PI * am * i / sr));
    for (let j = 0; j < N; j++) {
      const s0 = Math.floor((j * P + off + 0.003 * (rnd() - 0.5)) * sr); let ph = rnd() * 6.28;
      for (let i = 0; i < m; i++) { ph += w; put(s0 + i, env[i] * Math.sin(ph), gl, gr); }
    }
  });
  for (let k = 0; k < 2; k++) jobs.push(() => {
    const f = range(4000, 4600), rate = Math.round(range(28, 36) * P * N) / (P * N), per = Math.floor(sr / rate), pl = Math.floor(per * 0.45), [gl, gr] = pans(k ? 0.6 : -0.55, range(0.12, 0.2)), w = 2 * Math.PI * f / sr;
    const env = new Float32Array(pl); for (let i = 0; i < pl; i++) env[i] = Math.sin(Math.PI * i / pl);
    let t = range(0, 3);
    while (t < P * N) {
      const len = range(2, 4), s0 = Math.floor(t * sr), np = Math.floor(len * rate);
      for (let p = 0; p < np; p++) { const a = Math.min(1, p / 6, (np - p) / 6); for (let i = 0; i < pl; i++) put((s0 + p * per + i) % n, a * env[i] * Math.sin(w * i), gl, gr); }
      t += len + range(1, 3);
    }
  });
  jobs.push(() => {
    const f = range(4300, 4700), [gl, gr] = pans(range(-0.3, 0.3), 0.3), per = (P * N) / 13, pl = Math.floor(0.014 * sr), w = 2 * Math.PI * f / sr;
    for (let j = 0; j < 13; j++) { const s0 = Math.floor((j * per + range(0, 0.1)) * sr); for (let p = 0; p < 3; p++) for (let i = 0; i < pl; i++) put((s0 + Math.floor(p * 0.024 * sr) + i) % n, Math.sin(Math.PI * i / pl) * Math.sin(w * i), gl, gr); }
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(dl[i]), Math.abs(dr[i]));
    for (let i = 0; i < n; i++) { dl[i] *= 0.55 / m; dr[i] *= 0.55 / m; }
    done(b);
  });
  return jobs;
}
// a katydid call: 2-4 raspy pulse trains ("ka-ty-did")
function makeKatydid(c, k) {
  const sr = c.sampleRate, rasps = 2 + (k % 3), f = range(4300, 5200), gap = range(0.13, 0.17), b = c.createBuffer(1, Math.ceil((rasps * gap + 0.12) * sr), sr), d = b.getChannelData(0);
  for (let r = 0; r < rasps; r++) {
    const np = 7 + ((rnd() * 5) | 0), pr = range(240, 340);
    for (let p = 0; p < np; p++) {
      const s0 = Math.floor((r * gap + p / pr) * sr), a = Math.sin(Math.PI * (p + 0.5) / np), ff = f * range(0.97, 1.03);
      for (let i = 0; i < 0.006 * sr && s0 + i < d.length; i++) d[s0 + i] += a * Math.sin(2 * Math.PI * ff * i / sr) * Math.exp(-i / (0.0012 * sr));
    }
  }
  normalize(d, 0.5);
  return b;
}
