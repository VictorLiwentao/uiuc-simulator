// Background music and ambience: a small generative WebAudio score. No audio files and no samples: every
// sound is synthesised here (oscillators, plus a few tiny noise/drum/bird buffers computed at start-up).
//
// Moods are generative tracks, crossfaded by game state:
//   title  a composed theme (original) with variations, an arpeggiated bridge and a pad breath
//   day    relaxed FM electric piano, soft pads, light bass, plucked arpeggios, celesta (~72-78 bpm, major/lydian)
//   night  sparser and slower, more pad, celesta "stars"            hush   rain/snow/fog: slower, darker, fewer notes
//   rush   the passing period: ~126-134 bpm, ticking clock, brushes, driving bass, a pluck hook
//   band   near Memorial Stadium / State Farm Center: drumline cadences, oom-pah brass and an original fanfare
// Each track picks progressions, voicings (voice-led), motifs, rhythms and sections at random within its style,
// and drifts key/tempo every few sections, so an hour never loops.
// Stingers are short in-key rewards on the effects bus that duck the score. Ambience (birds by day, crickets and
// katydids at night, quiet under rain/snow) also goes to the effects bus, so the music slider moves only the score.
//
// Graph: voice -> track role panner -> track family fader (crossfades) -> family bus (pad / keys / low / perc /
// brass, each with its own filter and reverb send) -> sum -> lowpass -> stinger duck -> state duck -> tab hide ->
// volume -> soft limiter (output never above -6 dBFS) -> destination. The reverb is private (not audio.verb).
// Notes are queued per bar and dispatched LOOK seconds ahead of ctx.currentTime, so frame timing never sets note
// timing. Every voice stops itself and disconnects on 'ended'.

const LOOK = 0.18;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const rnd = Math.random;
const chance = (p) => rnd() < p;
const pick = (a) => a[(rnd() * a.length) | 0];
const range = (a, b) => a + rnd() * (b - a);
const pc = (m) => ((m % 12) + 12) % 12;
const wpick = (w) => { let s = 0; for (const k in w) s += w[k]; let r = rnd() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } for (const k in w) return k; };

// ------------------------------------------------------------------ harmony
// chords relative to the key: r = root above the tonic; ct = chord tones, ex = colour tones, sc = melody scale
// (all in semitones above the chord root)
const C = (r, ct, ex, sc) => ({ r, ct, ex, sc });
const CH = {
  I: C(0, [0, 4, 7, 11], [14], [0, 2, 4, 7, 9, 11]),
  I6: C(0, [0, 4, 7, 9], [14], [0, 2, 4, 7, 9]),
  ii: C(2, [0, 3, 7, 10], [14], [0, 2, 3, 5, 7, 9, 10]),
  iii: C(4, [0, 3, 7, 10], [], [0, 3, 5, 7, 10]),
  IV: C(5, [0, 4, 7, 11], [14, 18], [0, 2, 4, 6, 7, 9, 11]),
  iv: C(5, [0, 3, 7, 9], [14], [0, 2, 3, 7, 9]),
  V: C(7, [0, 4, 7, 10], [14], [0, 2, 4, 7, 9, 10]),
  Vs: C(7, [0, 5, 7, 10], [14], [0, 2, 5, 7, 9, 10]),
  vi: C(9, [0, 3, 7, 10], [14], [0, 2, 3, 5, 7, 10]),
  II: C(2, [0, 4, 7], [14], [0, 2, 4, 7, 9]),
  bVII: C(10, [0, 4, 7], [14], [0, 2, 4, 7, 9]),
  bVI: C(8, [0, 4, 7, 11], [14], [0, 2, 4, 7, 11]),
};
const PROG = {
  day: [['I', 'IV', 'vi', 'Vs'], ['I', 'iii', 'IV', 'Vs'], ['vi', 'IV', 'I', 'Vs'], ['I', 'II', 'IV', 'I'], ['IV', 'I', 'ii', 'Vs'],
    ['I', 'vi', 'ii', 'Vs'], ['IV', 'iv', 'I', 'I'], ['I', 'bVII', 'IV', 'I'], ['ii', 'Vs', 'I', 'vi'], ['IV', 'V', 'iii', 'vi'], ['I', 'I6', 'IV', 'IV']],
  night: [['I', 'II', 'I', 'II'], ['vi', 'IV', 'I', 'Vs'], ['IV', 'I', 'IV', 'I'], ['I', 'iii', 'vi', 'IV'], ['bVI', 'bVII', 'I', 'I'], ['IV', 'iv', 'I', 'I'], ['ii', 'IV', 'I', 'I']],
  hush: [['vi', 'IV', 'I', 'Vs'], ['I', 'vi', 'IV', 'IV'], ['ii', 'IV', 'I', 'I'], ['IV', 'iv', 'I', 'vi'], ['vi', 'iii', 'IV', 'I'], ['I', 'IV', 'I', 'IV']],
  rush: [['I', 'bVII', 'IV', 'I'], ['vi', 'IV', 'I', 'V'], ['I', 'V', 'vi', 'IV'], ['IV', 'V', 'I', 'vi'], ['I', 'iii', 'IV', 'V'], ['ii', 'V', 'I', 'I'], ['I', 'IV', 'bVII', 'IV']],
};
// one-bar rhythms: [16th step, length in 16ths]
const RH = {
  calm: [[[0, 4], [4, 4], [8, 8]], [[0, 6], [6, 2], [8, 8]], [[0, 8], [8, 4], [12, 4]], [[4, 4], [8, 4], [12, 4]], [[0, 3], [3, 3], [6, 2], [8, 8]],
    [[0, 2], [2, 2], [4, 4], [8, 8]], [[2, 2], [4, 4], [8, 6], [14, 2]], [[0, 12], [12, 2], [14, 2]], [[0, 4], [6, 2], [8, 4], [12, 4]]],
  slow: [[[0, 16]], [[0, 8], [8, 8]], [[0, 12], [12, 4]], [[4, 12]], [[0, 6], [6, 10]], [[8, 8]], [[0, 4], [4, 12]]],
  cad: [[[0, 16]], [[0, 4], [4, 12]], [[0, 8], [8, 8]], [[0, 6], [6, 10]], [[0, 2], [2, 14]]],
  busy: [[[0, 2], [2, 2], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 3], [3, 3], [6, 2], [8, 2], [10, 2], [12, 4]], [[0, 2], [4, 2], [6, 2], [8, 2], [12, 2], [14, 2]],
    [[2, 2], [4, 2], [6, 4], [10, 2], [12, 4]], [[0, 4], [6, 2], [8, 2], [10, 2], [12, 4]]],
};
// melodic contours, in scale steps between successive notes
const CONT = [[1, 1, 1, 1, 1], [-1, -1, -1, -1], [2, -1, -1, 2, -1], [1, 1, -2, 1], [-2, 1, 1, -2], [3, -1, -1, -1], [-1, 2, -1, 2], [0, 1, -1, 0], [1, -1, 2, -1], [-1, -1, 3, -1]];
const ARP8 = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 1], [0, 1, 2, 4, 3, 2, 1, 2], [4, 3, 2, 1, 0, 1, 2, 3], [0, 2, 4, 2, 1, 3, 4, 3]];
const ARP16 = [[0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 2, 1, 3, 4, 2], [4, 2, 3, 1, 2, 0, 1, 2, 4, 2, 3, 1, 2, 0, 1, 3]];
const BASS8 = { oct: [0, 12, 0, 12, 0, 12, 0, 12], drive: [0, 0, 12, 0, 0, 0, 7, 12], walk: [0, 0, 7, 0, 12, 0, 7, 5] };

// The title theme (an original melody): [bar, 16th step, length in 16ths, semitones above the tonic]
const THEME = [[0, 0, 4, 4], [0, 4, 4, 7], [0, 8, 8, 14], [1, 0, 6, 12], [1, 6, 2, 11], [1, 8, 8, 9], [2, 0, 4, 7], [2, 4, 4, 9], [2, 8, 4, 12], [2, 12, 4, 16],
  [3, 0, 12, 14], [4, 0, 4, 4], [4, 4, 4, 7], [4, 8, 6, 14], [4, 14, 2, 16], [5, 0, 8, 17], [5, 8, 4, 16], [5, 12, 4, 12], [6, 0, 6, 14], [6, 6, 2, 12], [6, 8, 4, 9], [6, 12, 4, 11], [7, 0, 16, 12]];
// The stadium fanfare (original), same format, in B-flat
const TUNE = [[0, 0, 3, -5], [0, 3, 1, 0], [0, 4, 4, 4], [0, 8, 6, 7], [1, 0, 4, 9], [1, 4, 2, 7], [1, 6, 2, 5], [1, 8, 4, 4], [1, 12, 4, 2],
  [2, 0, 3, 4], [2, 3, 1, 4], [2, 4, 4, 7], [2, 8, 4, 0], [2, 12, 4, 4], [3, 0, 12, 2], [4, 0, 3, -5], [4, 3, 1, 0], [4, 4, 4, 4], [4, 8, 6, 7],
  [5, 0, 4, 9], [5, 4, 4, 12], [5, 8, 2, 11], [5, 10, 2, 9], [5, 12, 4, 7], [6, 0, 4, 5], [6, 4, 4, 4], [6, 8, 4, 2], [6, 12, 4, -1], [7, 0, 8, 0]];
const TUNE_CH = ['I', 'IV', 'I', 'V', 'I', 'ii', 'V', 'I'];
const TRIO_CH = ['I', 'vi', 'ii', 'V', 'I', 'IV', 'V', 'I'];
// drumline: A accent, x tap, g ghost, f flam, d diddle, r buzz roll (held through '-')
const SNARE = {
  cad: ['A.g.x.gxA.g.x.gg', 'f.gxg.x.f.gxA.x.', 'A.dgA.dgr---A...', 'x.xgA.gxx.xgA.r-', 'AgxgAgxgx.d.A...', 'f..f..f.d.d.A.A.'],
  end: ['A.A.AAA.A...A...', 'r-------A...A.A.', 'f.f.f.f.A.d.A...'],
  march: ['x.g.A.g.x.g.A.gg', 'x.gxA.g.x.gxA.r-', 'g.g.A.ggg.g.A.d.', 'x.g.A.g.d.g.A.g.'],
  trio: ['g...x...g...x...', 'g.g.x...g.g.x.g.'],
};
const BDRUM = { cad: ['1...3...5...24..', '5..3..1.5.......', '1.2.3.4.5...5...', '5...5...5...123.', '3...3..13...3..1'], march: ['5.......5.......', '5...........5...'] };
const TENOR = ['1.2.3.4.4.3.2.1.', '..1...2...3..4..', '1..2..3.4.......', '4.4.3.3.2.2.1...'];
const BDR = [1.55, 1.32, 1.14, 1, 0.86], TNR = [1.45, 1.26, 1.1, 0.95];

// sections of the calm moods: velocity of each layer (0/absent = off) and pattern pools
const SEC = {
  theme: { len: 8, pad: 0.55, bass: 0.8, comp: 0.5, mel: 0.62, inst: 'ep', bell: 0.12, bp: ['half', 'pickup', 'dotted'], cp: ['roll', 'halves', 'push'], rh: 'calm' },
  arp: { len: 8, pad: 0.7, bass: 0.75, comp: 0.32, arp: 0.42, bell: 0.22, bp: ['whole', 'half'], cp: ['roll'], rh: 'calm' },
  duet: { len: 8, pad: 0.5, bass: 0.72, comp: 0.45, mel: 0.55, inst: 'pluck', dbl: 0.35, bell: 0.1, bp: ['dotted', 'pickup'], cp: ['push', 'halves'], rh: 'calm' },
  soft: { len: 8, pad: 0.85, bass: 0.6, comp: 0.4, compP: 0.65, mel: 0.5, melP: 0.55, inst: 'ep', bell: 0.2, bp: ['whole'], cp: ['roll'], rh: 'slow' },
  stars: { len: 8, pad: 0.9, bass: 0.55, comp: 0.36, compP: 0.5, mel: 0.45, melP: 0.45, inst: 'ep', stars: 0.6, bp: ['whole'], cp: ['roll'], rh: 'slow' },
  breath: { len: 4, pad: 0.95, bass: 0.5, stars: 0.35, bp: ['whole'], rh: 'slow' },
  tA: { len: 8, pad: 0.5, bass: 0.75, comp: 0.42, theme: 1, bp: ['half'], cp: ['roll'], chords: ['I', 'IV', 'vi', 'Vs', 'I', 'IV', 'ii', 'I'] },
  tB: { len: 8, pad: 0.6, bass: 0.7, comp: 0.32, mel: 0.5, inst: 'ep', arp: 0.34, bp: ['whole'], cp: ['roll'], rh: 'calm', chords: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'ii', 'Vs'] },
  tA2: { len: 8, pad: 0.55, bass: 0.75, comp: 0.32, theme: 2, arp: 0.28, bp: ['pickup'], cp: ['roll'], chords: ['I', 'IV', 'vi', 'Vs', 'I', 'IV', 'ii', 'I'] },
  tBr: { len: 4, pad: 0.9, bass: 0.5, stars: 0.5, bp: ['whole'], chords: ['I', 'IV', 'I', 'IV'] },
};
// styles: tempo range, keys (tonic MIDI), registers, section weights, level trim
const STY = {
  title: { tempo: [66, 66], keys: [62], order: ['tA', 'tB', 'tA2', 'tBr'], pad: [55, 72], comp: [53, 70], mel: [64, 83], arp: 50, bell: [76, 88], trim: 1.45 },
  day: { tempo: [72, 78], keys: [62, 67, 65, 60, 69], chapter: 4, sec: { theme: 3, arp: 2, duet: 2, soft: 1.2, breath: 0.4 }, progs: 'day', pad: [55, 72], comp: [53, 71], mel: [67, 84], arp: 50, bell: [76, 89], trim: 1.3 },
  night: { tempo: [56, 61], keys: [65, 60, 63, 58], chapter: 3, sec: { stars: 3, soft: 2, theme: 1, breath: 0.8 }, progs: 'night', pad: [53, 70], comp: [50, 68], mel: [62, 78], arp: 48, bell: [79, 91], vel: 0.9, trim: 1.2 },
  hush: { tempo: [50, 55], keys: [67, 64, 62], chapter: 3, sec: { soft: 3, stars: 1, breath: 1 }, progs: 'hush', pad: [52, 69], comp: [50, 67], mel: [60, 75], arp: 48, bell: [74, 86], vel: 0.85, trim: 1.25 },
};
// role -> [family, pan]
const ROLES = {
  pad: ['pad', 0], comp: ['keys', 0.16], mel: ['keys', -0.1], arpL: ['keys', -0.45], arpR: ['keys', 0.45], bell: ['keys', 0.3], bellL: ['keys', -0.32],
  bass: ['low', 0], kick: ['low', 0], snare: ['perc', -0.06], hat: ['perc', 0.32], tick: ['perc', -0.28], tom: ['perc', 0.18],
  lead: ['brass', -0.06], horns: ['brass', 0.3], tuba: ['low', 0.05], bd: ['low', -0.05],
};
const FAMS = ['pad', 'keys', 'low', 'perc', 'brass'];
const FX = { title: [1500, 0.9], day: [1700, 0.8], night: [1250, 1], hush: [850, 1.1], rush: [2400, 0.5], band: [1600, 0.7] }; // pad lowpass, reverb return
const PRI = { discover: 1, fail: 2, start: 3, achieve: 3, rare: 4 };
const DUCK = { discover: 0.75, fail: 0.6, start: 0.55, achieve: 0.5, rare: 0.4 };
const VENUES = ['Memorial Stadium', 'State Farm Center'];

// ------------------------------------------------------------------ tracks
class Track {
  constructor(m, mood, tempo, key, trim) {
    this.m = m; this.c = m.ctx; this.mood = mood; this.tempo = tempo; this.key = key; this.trim = trim;
    this.q = []; this.bar = 0; this.nextBar = 0; this.cur = CH.I; this.R = {}; this.F = {};
    this.target = 0; this.fadeAt = 0; this.tau = 1; this.dead = false; this.melP = null; this.fresh = true;
    for (const f of FAMS) { const g = this.c.createGain(); g.gain.value = 0; g.connect(m.fam[f]); this.F[f] = g; }
  }
  get barDur() { return 240 / this.tempo; }
  role(name) {
    let r = this.R[name]; if (r) return r;
    const [fam, pan] = ROLES[name];
    r = this.c.createStereoPanner(); r.pan.value = pan; r.connect(this.F[fam]);
    return (this.R[name] = r);
  }
  start(t) { this.nextBar = t; }
  fadeTo(v, t, tau) {
    this.target = v; this.fadeAt = t; this.tau = tau;
    for (const f of FAMS) { const p = this.F[f].gain; p.cancelScheduledValues(t); p.setTargetAtTime(v * this.trim, t, tau); }
  }
  at(t, fn) { this.q.push({ t, fn }); }
  hitAt(role, t, name, v, rate = 1) { this.at(t, (x) => this.m.hit(this.role(role), x, name, v, rate)); }
  tick(now, hz) {
    if (this.dead) return;
    if (this.target === 0 && now > this.fadeAt + this.tau * 1.6) { // fading out and nearly inaudible: let the tails ring out
      this.q.length = 0; if (now > this.fadeAt + this.tau * 7) this.dispose(); return;
    }
    if (this.nextBar < now - 0.3) { this.q.length = 0; this.nextBar = now + 0.06; this.fresh = true; } // resync after a stall / hidden tab
    let planned = false;
    while (this.nextBar < hz + 0.05) { const t = this.nextBar; this.plan(t, this.bar++); this.nextBar = t + this.barDur; planned = true; }
    if (planned) this.q.sort((a, b) => a.t - b.t);
    const q = this.q;
    while (q.length && q[0].t < hz) { const e = q.shift(); if (e.t > now - 0.04) e.fn(Math.max(e.t, now + 0.005)); }
  }
  dispose() {
    this.dead = true; this.q.length = 0;
    for (const k in this.R) this.R[k].disconnect();
    for (const f of FAMS) this.F[f].disconnect();
  }
  // harmony helpers (pitch classes are absolute)
  tones(ch) { const r = this.key + ch.r, o = []; for (const x of ch.ct) o.push(pc(r + x)); for (const x of ch.ex) o.push(pc(r + x)); return o; }
  scale(ch) { const r = this.key + ch.r, o = this.tones(ch); for (const x of ch.sc) { const p = pc(r + x); if (!o.includes(p)) o.push(p); } return o; }
  keyPcs() { return [0, 2, 4, 5, 7, 9, 11].map((x) => pc(this.key + x)); }
  nearest(p, set) {
    for (let d = 0; d < 7; d++) { const u = set.includes(pc(p + d)), w = set.includes(pc(p - d)); if (u && w) return chance(0.5) ? p + d : p - d; if (u) return p + d; if (w) return p - d; }
    return p;
  }
  step(p, n, set) { const dir = Math.sign(n); let k = Math.abs(n), guard = 0; while (k > 0 && guard++ < 24) { p += dir; if (set.includes(pc(p))) k--; } return p; }
  bassOf(ch, lo = 38) { return lo + pc(this.key + ch.r - lo); }
  pickTone(ch, lo, hi) { const T = this.tones(ch), o = []; for (let m = lo; m <= hi; m++) if (T.includes(pc(m))) o.push(m); return o.length ? pick(o) : lo; }
  // a close voicing of n tones (3rd, 7th, colour, 5th, root first), voice-led from the previous one in `slot`
  voicing(ch, n, lo, hi, slot) {
    const r = this.key + ch.r, set = [];
    for (const x of [ch.ct[1], ch.ct[3] ?? ch.ct[2], ch.ex[0] ?? ch.ct[0], ch.ct[2], ch.ct[0]]) { const p = pc(r + x); if (!set.includes(p)) set.push(p); if (set.length === n) break; }
    set.sort((a, b) => a - b);
    const prev = this[slot]; let best = null, bs = 1e9;
    for (let rot = 0; rot < set.length; rot++) {
      for (let b0 = lo + pc(set[rot] - lo); b0 <= hi; b0 += 12) {
        const v = [b0];
        for (let k = 1; k < set.length; k++) { const q = set[(rot + k) % set.length], a = v[k - 1]; v.push(a + 1 + pc(q - a - 1)); }
        if (v[v.length - 1] > hi) break;
        let s = rnd() * 2;
        if (prev && prev.length === v.length) for (let k = 0; k < v.length; k++) s += Math.abs(v[k] - prev[k]);
        else s += Math.abs(v[0] + v[v.length - 1] - lo - hi);
        if (v[1] - v[0] === 1 && v[0] < 62) s += 8; // no muddy low semitones
        if (s < bs) { bs = s; best = v; }
      }
    }
    if (!best) best = set.map((p) => lo + pc(p - lo));
    return (this[slot] = best);
  }
  // an open "guitar" spread for arpeggios: root, 5th, 9th, 10th, 12th
  spread(ch, lo) { const r = lo + pc(this.key + ch.r - lo); return [r, r + ch.ct[2], r + (ch.ex[0] ?? 12), r + 12 + ch.ct[1], r + 12 + ch.ct[2]]; }
  melBar(t, ch, rh, cont, inst, role, vel, lo, hi, dbl = 0) {
    const s = this.barDur / 16, ct = this.tones(ch), sc = this.scale(ch);
    let p = this.melP == null ? (lo + hi) >> 1 : this.melP;
    for (let k = 0; k < rh.length; k++) {
      const st = rh[k][0], len = rh[k][1];
      p = k === 0 ? this.nearest(p, ct) : this.step(p, cont[(k - 1) % cont.length], sc);
      if (st % 8 === 0 || len >= 6) p = this.nearest(p, ct);
      if (p > hi) p = this.nearest(hi - 4, ct); else if (p < lo) p = this.nearest(lo + 4, ct);
      const n = p, v = vel * (st % 8 === 0 ? 1 : st % 4 === 0 ? 0.88 : 0.78) * range(0.9, 1.05), d = len * s * 1.05, tt = t + st * s + rnd() * 0.01;
      this.at(tt, (x) => this.m[inst](this.role(role), x, n, v, d));
      if (dbl && k === 0) this.at(tt, (x) => this.m.bell(this.role('bell'), x, n + 12, v * dbl, 0, 1));
    }
    this.melP = p;
  }
}

// title / day / night / hush: sections of 8 bars (2 phrases of 4) over random progressions
class Song extends Track {
  constructor(m, mood) {
    const st = STY[mood];
    super(m, mood, Math.round(range(st.tempo[0], st.tempo[1])), pick(st.keys), st.trim);
    this.st = st; this.secN = 0; this.sec = null; this.sb = 0; this.lastType = null; this.lastProg = null;
  }
  newSection() {
    const st = this.st;
    if (st.chapter && this.secN && this.secN % st.chapter === 0) { // a new chapter: drift to another key and tempo
      let k; do k = pick(st.keys); while (k === this.key && st.keys.length > 1);
      this.key = k; this.tempo = Math.round(range(st.tempo[0], st.tempo[1]));
    }
    let type;
    if (st.order) type = st.order[this.secN % st.order.length];
    else {
      type = wpick(st.sec);
      if (type === this.lastType) type = wpick(st.sec);
      if (type === 'breath' && (this.lastType === 'breath' || this.secN === 0)) type = 'soft';
      const P = this.m.g && this.m.g.player;
      if (this.mood === 'day' && P && (P.riding || P.boarding) && type === 'soft') type = 'arp'; // on a bike: keep moving
    }
    const L = SEC[type]; this.lastType = type; this.secN++;
    let chords;
    if (L.chords) chords = L.chords.map((k) => CH[k]);
    else {
      chords = []; const P = PROG[st.progs];
      while (chords.length < L.len) { let p; do p = pick(P); while (p === this.lastProg); this.lastProg = p; for (const k of p) chords.push(CH[k]); }
      chords.length = L.len;
    }
    // melody plan per phrase: [A, A' (same rhythm, echoed or inverted contour), B, cadence]
    const phrases = [];
    for (let ph = 0; ph < L.len / 4; ph++) {
      const pool = RH[L.rh || 'calm'], A = ph && chance(0.6) ? phrases[0].A : pick(pool); let B = pick(pool); if (B === A) B = pick(pool);
      const cA = pick(CONT);
      phrases.push({ on: chance(L.melP ?? 1), A, bars: [[A, cA], [A, chance(0.3) ? cA.map((x) => -x) : cA], [B, pick(CONT)], [pick(RH.cad), pick(CONT)]] });
    }
    this.sec = { type, L, chords, phrases, bp: pick(L.bp || ['whole']), cp: pick(L.cp || ['roll']), arp: pick(ARP8) };
    this.sb = 0;
  }
  plan(t) {
    if (!this.sec || this.sb >= this.sec.chords.length) this.newSection();
    const S = this.sec, L = S.L, b = this.sb++, ch = S.chords[b], next = S.chords[b + 1] || null, st = this.st, m = this.m;
    const B = this.barDur, s = B / 16, V = st.vel || 1;
    this.at(t, () => { this.cur = ch; });
    // pad: one voicing held for as long as the chord lasts
    if (L.pad && (ch !== S.chords[b - 1] || this.fresh)) {
      this.fresh = false; let run = 1; while (S.chords[b + run] === ch) run++;
      for (const n of this.voicing(ch, 3, st.pad[0], st.pad[1], 'pv')) this.at(t, (x) => m.pad(this.role('pad'), x, n, L.pad, run * B + 0.25, b ? 1.1 : 1.8, 1.2));
    }
    // bass
    if (L.bass) {
      const r = this.bassOf(ch), v = L.bass * V;
      const bn = (k, n, vv, len) => this.at(t + k * s + rnd() * 0.006, (x) => m.bass(this.role('bass'), x, n, vv, len * s));
      if (S.bp === 'whole') bn(0, r, v, 15.5);
      else if (S.bp === 'half') { bn(0, r, v, 7.6); bn(8, chance(0.5) ? r : r + 7 > 50 ? r - 5 : r + 7, v * 0.75, 7.5); }
      else if (S.bp === 'dotted') { bn(0, r, v, 5.6); bn(6, r, v * 0.7, 9.5); }
      else { bn(0, r, v, 11.6); const nr = next ? this.bassOf(next) : r; bn(12, this.step(nr, nr >= r ? -1 : 1, this.keyPcs()), v * 0.65, 3.6); }
    }
    // electric-piano comping
    if (L.comp && chance(L.compP ?? 1)) {
      const vc = this.voicing(ch, chance(0.2) ? 4 : 3, st.comp[0], st.comp[1], 'cv'), v = L.comp * V;
      const chord = (k0, vv, len, roll) => this.at(t + k0 * s + rnd() * 0.008, (x) => m.chord(this.role('comp'), x, vc, vv * range(0.85, 1), len * s, roll));
      if (S.cp === 'roll') chord(0, v, 16, 0.03);
      else if (S.cp === 'halves') { chord(0, v, 8, 0.012); chord(8, v * 0.7, 8, 0.012); }
      else { chord(0, v, 6, 0.012); chord(6, v * 0.75, 10, 0.012); }
    }
    // generative melody
    const ph = S.phrases[b >> 2], pb = b & 3;
    if (L.mel && ph && ph.on) {
      if (pb === 0) this.melP = this.nearest(((st.mel[0] + st.mel[1]) >> 1) + ((rnd() * 7) | 0) - 3, this.tones(ch));
      const [rh, cont] = ph.bars[pb];
      this.melBar(t, ch, rh, cont, L.inst || 'ep', 'mel', L.mel * V * (pb === 2 ? 1.05 : pb === 3 ? 0.9 : 1), st.mel[0], st.mel[1], L.dbl || 0);
      if (pb === 3 && chance(0.35)) { const n = this.pickTone(ch, st.bell[0], st.bell[1]); this.at(t + 8 * s, (x) => m.bell(this.role('bell'), x, n, 0.38 * V, 0, 1.3)); }
    }
    // the composed theme (title)
    if (L.theme) {
      for (const [bar, k, len, x] of THEME) {
        if (bar !== b) continue;
        const n = this.key + x, v = (0.6 + (k === 0 ? 0.08 : 0)) * V, tt = t + k * s + rnd() * 0.006;
        if (L.theme === 1) this.at(tt, (y) => m.ep(this.role('mel'), y, n, v, len * s * 1.05));
        else {
          this.at(tt, (y) => m.bell(this.role('bell'), y, n + 12, v * 0.75, 0, 1.1));
          this.at(tt + 0.004, (y) => m.ep(this.role('mel'), y, n, v * 0.55, len * s));
          if (len >= 8 && chance(0.4)) { const e = this.nearest(n + 15, this.tones(ch)); this.at(t + (k + len / 2) * s, (y) => m.bell(this.role('bellL'), y, e, v * 0.4, 0, 0.9)); }
        }
      }
    }
    // plucked arpeggio
    if (L.arp) {
      const sp = this.spread(ch, st.arp), v = L.arp * V;
      S.arp.forEach((ix, k) => { if (k && chance(0.12)) return; const n = sp[ix]; this.at(t + k * 2 * s + rnd() * 0.006, (x) => m.pluck(this.role(k & 1 ? 'arpR' : 'arpL'), x, n, v * (k % 4 === 0 ? 1 : 0.8), 0.5)); });
    }
    // celesta: an occasional ornament, or night "stars"
    if (L.bell && chance(L.bell)) { const n = this.pickTone(ch, st.bell[0], st.bell[1]); this.at(t + pick([0, 4, 8, 10, 12]) * s, (x) => m.bell(this.role('bell'), x, n, 0.4 * V, 0, 1.3)); }
    if (L.stars && chance(L.stars)) {
      for (let i = chance(0.4) ? 2 : 1; i > 0; i--) { const n = this.pickTone(ch, st.bell[0], st.bell[1]); this.at(t + ((rnd() * 8) | 0) * 2 * s, (x) => m.bell(this.role(chance(0.5) ? 'bell' : 'bellL'), x, n, range(0.22, 0.38) * V, 0, 1.6)); }
    }
  }
}

// the passing period: ticking clock, brushes, eighth-note bass, offbeat e-piano, 16th plucks and a hook
class Rush extends Track {
  constructor(m) { super(m, 'rush', 126, pick([57, 62, 64]), 0.85); this.secN = 0; this.sec = null; this.sb = 0; this.last = null; }
  newSection() {
    let type = this.secN === 0 ? 'intro' : wpick({ hook: 3, drive: 2, half: 1.2 });
    if (type === this.last && type !== 'hook') type = 'hook';
    this.last = type; this.secN++;
    const chords = []; let p0 = null;
    while (chords.length < 8) { let p; do p = pick(PROG.rush); while (p === p0); p0 = p; for (const k of p) chords.push(CH[k]); }
    const phrases = [0, 1].map(() => { const A = pick(RH.busy), cA = pick(CONT); return { bars: [[A, cA], [A, cA.map((x) => -x)], [pick(RH.busy), pick(CONT)], [pick(RH.cad), pick(CONT)]] }; });
    this.sec = { type, chords, phrases, bp: pick(Object.keys(BASS8)), arp: pick(ARP16) };
    this.sb = 0;
  }
  plan(t) {
    const u = this.m.urgency, m = this.m;
    this.tempo = u >= 1 ? 134 : u > 0 ? 130 : 126; // the clock speeds up as the bell nears
    if (!this.sec || this.sb >= 8) this.newSection();
    const S = this.sec, b = this.sb++, ch = S.chords[b], type = S.type, s = this.barDur / 16;
    const intro = type === 'intro', half = type === 'half';
    this.at(t, () => { this.cur = ch; });
    const H = (role, k, name, v, rate) => this.hitAt(role, t + k * s, name, v, rate);
    // tick-tock on the eighths, sixteenths when time runs short
    for (let k = 0; k < 16; k++) {
      if (k & 1) { if (u > 0 && !half) H('tick', k, 'tick', 0.05 + 0.03 * u, 1.25); continue; }
      H('tick', k, k & 2 ? 'tock' : 'tick', k % 8 === 0 ? 0.19 : 0.14);
    }
    if (!(intro && b < 2)) {
      H('kick', 0, 'kick', 0.36);
      if (half) H('kick', 10, 'kick', 0.3);
      else { H('kick', 8, 'kick', 0.38); if (chance(0.45)) H('kick', pick([6, 10, 14]), 'kick', 0.26); }
    }
    if (!intro || b >= 4) {
      if (half) H('snare', 8, 'brush', 0.42);
      else { H('snare', 4, 'brush', 0.38); H('snare', 12, 'brush', 0.42); if (chance(0.4)) H('snare', 14, 'tap', 0.15); }
      if (!half && !intro) for (const k of [2, 6, 10, 14]) H('hat', k, 'shaker', 0.2);
    }
    if (b === 7) for (let k = 12; k < 16; k++) H('snare', k, 'tap', 0.17 + (k - 12) * 0.07);
    // driving bass
    const r = this.bassOf(ch, 40), pat = BASS8[S.bp];
    for (let k = 0; k < 8; k++) { if (half && k & 1) continue; const n = r + pat[k]; this.at(t + k * 2 * s, (x) => m.bass(this.role('bass'), x, n, k === 0 ? 0.75 : 0.65, (half ? 3.5 : 1.6) * s)); }
    // offbeat e-piano stabs (whole chords in half time)
    if (!intro || b >= 4) {
      const vc = this.voicing(ch, 3, 57, 74, 'cv');
      if (half) this.at(t, (x) => m.chord(this.role('comp'), x, vc, 0.42, 15 * s, 0.025));
      else for (const k of type === 'hook' ? [6, 14] : [2, 6, 10, 14]) this.at(t + k * s, (x) => m.chord(this.role('comp'), x, vc, 0.36, 1.3 * s, 0, 0.05));
    }
    if (type === 'drive' || half || (intro && b >= 4)) {
      const sp = this.spread(ch, 57);
      S.arp.forEach((ix, k) => this.at(t + k * s, (x) => m.pluck(this.role(k & 1 ? 'arpR' : 'arpL'), x, sp[ix], k % 4 === 0 ? 0.42 : 0.3, 0.25)));
    }
    if (type === 'hook') {
      const ph = S.phrases[b >> 2], pb = b & 3;
      if (pb === 0) this.melP = this.nearest(74 + ((rnd() * 5) | 0) - 2, this.tones(ch));
      this.melBar(t, ch, ph.bars[pb][0], ph.bars[pb][1], 'pluck', 'mel', 0.75, 67, 84);
    }
    if ((half || intro) && ch !== S.chords[b - 1]) for (const n of this.voicing(ch, 3, 55, 70, 'pv')) this.at(t, (x) => m.pad(this.role('pad'), x, n, 0.5, this.barDur + 0.2, 0.6, 0.5));
  }
}

// near the stadium: drumline cadence, then the fanfare with oom-pah brass, cadence again, then a trio in the IV
class Band extends Track {
  constructor(m) { super(m, 'band', 112, 70, 0.9); this.secN = 0; this.sec = null; this.sb = 0; this.pass = 0; }
  newSection() {
    const type = ['cad', 'tune', 'cad', 'trio'][this.secN % 4]; this.secN++;
    if (type === 'tune') this.pass++;
    const S = { type, len: type === 'cad' ? 4 : 8 };
    if (type === 'cad') { S.sn = [pick(SNARE.cad), pick(SNARE.cad), pick(SNARE.cad), pick(SNARE.end)]; S.bd = [0, 1, 2, 3].map(() => pick(BDRUM.cad)); S.tn = [0, 1, 2, 3].map((k) => (k && chance(0.6) ? pick(TENOR) : null)); }
    else {
      S.sn = [0, 1, 2, 3, 4, 5, 6, 7].map(() => pick(type === 'trio' ? SNARE.trio : SNARE.march));
      const A = pick(RH.calm), cA = pick(CONT);
      S.mel = [[A, cA], [A, cA], [pick(RH.calm), pick(CONT)], [pick(RH.cad), pick(CONT)]];
    }
    this.sec = S; this.sb = 0;
  }
  snare(t, s, pat, vm) {
    for (let k = 0; k < 16; k++) {
      const c = pat[k], tt = t + k * s;
      if (c === 'A') this.hitAt('snare', tt, 'snr', 0.4 * vm);
      else if (c === 'x') this.hitAt('snare', tt, 'snr', 0.3 * vm);
      else if (c === 'g') this.hitAt('snare', tt, 'snr', 0.11 * vm);
      else if (c === 'f') { this.hitAt('snare', tt - 0.024, 'snr', 0.12 * vm); this.hitAt('snare', tt, 'snr', 0.38 * vm); }
      else if (c === 'd') { this.hitAt('snare', tt, 'snr', 0.29 * vm); this.hitAt('snare', tt + s / 2, 'snr', 0.25 * vm); }
      else if (c === 'r') { let n = 1; while (pat[k + n] === '-') n++; const len = n * s; this.at(tt, (x) => this.m.roll(this.role('snare'), x, len, 0.16 * vm, 0.4 * vm)); }
    }
  }
  drums(t, s, pat, role, buf, rates, v) { for (let k = 0; k < 16; k++) { const d = +pat[k]; if (d) this.hitAt(role, t + k * s, buf, v * (d === 5 ? 1 : 0.85), rates[d - 1]); } }
  plan(t) {
    if (!this.sec || this.sb >= this.sec.len) this.newSection();
    const S = this.sec, b = this.sb++, s = this.barDur / 16, m = this.m;
    if (S.type === 'cad') {
      this.key = 70; this.at(t, () => { this.cur = CH.I; });
      this.snare(t, s, S.sn[b], 1.12); // the drumline alone plays out a little
      this.drums(t, s, S.bd[b], 'bd', 'bdm', BDR, 0.3);
      if (S.tn[b]) this.drums(t, s, S.tn[b], 'tom', 'tom', TNR, 0.35);
      return;
    }
    const trio = S.type === 'trio';
    this.key = trio ? 75 : 70;
    const ch = CH[(trio ? TRIO_CH : TUNE_CH)[b]];
    this.at(t, () => { this.cur = ch; });
    this.snare(t, s, S.sn[b], trio ? 0.8 : 1);
    this.drums(t, s, pick(BDRUM.march), 'bd', 'bdm', BDR, 0.24);
    if (!trio && (b === 0 || b === 4)) this.hitAt('hat', t, 'crash', b ? 0.14 : 0.22);
    // oom (tuba on 1 and 3) - pah (horns on 2 and 4)
    const r = this.bassOf(ch, 34), f5 = r + 7 > 46 ? r - 5 : r + 7;
    this.at(t, (x) => m.brass(this.role('tuba'), x, [r], 0.85, 3 * s, 0.3));
    this.at(t + 8 * s, (x) => m.brass(this.role('tuba'), x, [f5], 0.75, 3 * s, 0.3));
    const vc = this.voicing(ch, 3, 55, 67, 'hv');
    for (const k of [4, 12]) this.at(t + k * s, (x) => m.brass(this.role('horns'), x, vc, trio ? 0.55 : 0.6, 2.4 * s, 0.7));
    if (!trio) {
      for (const [bar, k, len, x] of TUNE) {
        if (bar !== b) continue;
        const n = this.key + x, v = k % 8 === 0 ? 0.92 : 0.8;
        this.at(t + k * s, (y) => m.horn(this.role('lead'), y, n, v, len * s * 0.95));
        if (this.pass % 2 === 0) this.at(t + k * s, (y) => m.bell(this.role('bell'), y, n + 12, 0.28, 0, 0.8)); // glockenspiel
      }
      if (b === 7) this.at(t + 12 * s, (y) => m.brass(this.role('horns'), y, [...vc, this.key], 0.75, 3 * s, 1));
    } else {
      const [rh, cont] = S.mel[b & 3];
      if ((b & 3) === 0) this.melP = this.nearest(74, this.tones(ch));
      this.melBar(t, ch, rh, cont, 'horn', 'lead', 0.75, 67, 82);
    }
  }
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
    for (const type in BIRDS) for (let k = 0; k < 2; k++) m.jobs.push(() => (this.bank[type] || (this.bank[type] = [])).push(makeBird(c, type)));
    m.jobs.push(...makeCrickets(c, (b) => { this.bedBuf = b; }));
    m.jobs.push(() => { this.katy = [0, 1, 2, 3].map((k) => makeKatydid(c, k)); });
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
      const type = wpick(w), bank = this.bank[type], B = BIRDS[type];
      if (bank && bank.length) L.push({ type, buf: pick(bank), pan: range(-0.85, 0.85), lvl: B.lvl * range(0.35, 1), rate: range(0.97, 1.03), next: now + range(0.3, 2), left: Math.round(range(B.bout[0], B.bout[1])) });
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

  update(dt) {
    const a = this.audio, c = this.opts.ctx || (a && a.ctx);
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
    this.urgency = pp ? (pp.t < 25 ? 1 : pp.t < 70 ? 0.5 : 0) : 0;
    const sd = s === 'chimes' ? 0.15 : s === 'paused' || s === 'custom' ? 0.6 : 1;
    if (sd !== this.sdv) { this.sdv = sd; this.sduck.gain.setTargetAtTime(sd, now, 0.3); }
    if (this.useMusic) {
      const want = this.forced || this.pickMood();
      if (want !== this.mood) {
        if (want !== this.want) { this.want = want; this.wantT = 0; } else this.wantT += 0.25;
        const instant = !this.mood || want === 'rush' || want === 'title' || this.mood === 'rush' || this.mood === 'title';
        if (instant || (this.wantT >= (want === 'band' ? 0.75 : 2) && this.moodAge > 6)) this.setMood(want, now);
      } else this.want = null;
    }
    // ambience
    const env = g.env || {}, el = env.state ? env.state.el : 10, h = env.hour ?? 17.9, W = (g.weather && g.weather.cur) || {};
    const wet = clamp(1 - ((W.rain || 0) * 1.8 + (W.snow || 0) * 1.6 + (W.storm || 0)), 0, 1) * (1 - 0.4 * clamp(W.wind || 0, 0, 1));
    const sf = s === 'title' ? 0.5 : s === 'chimes' ? 0.3 : pp ? 0.5 : 1;
    const hf = h >= 5 && h < 9.5 ? 1 : h < 12 ? 0.65 : h < 16 ? 0.4 : 0.55;
    const K = this.ambK;
    K.birds = clamp((el + 1) / 5, 0, 1) * hf * wet * sf;
    K.bugs = clamp((3 - el) / 7, 0, 1) * ((W.snow || 0) > 0.05 ? 0 : 1) * clamp(1 - (W.rain || 0) * 2, 0, 1) * (s === 'chimes' ? 0.5 : 1);
    K.phase = h < 10 ? 0 : el < 5 && h > 12 ? 2 : 1;
  }
  pickMood() {
    const g = this.g;
    if (g.state === 'title') return 'title';
    if (g.activities && g.activities.pp) return 'rush';
    if (this.nearVenue()) return 'band';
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
    const prev = this.track, fast = mood === 'rush' || this.mood === 'rush';
    let tr = this.tracks.find((x) => x.mood === mood && !x.dead);
    if (!tr) { tr = this.make(mood); tr.start(now + 0.06); this.tracks.push(tr); }
    tr.fadeTo(1, now, mood === 'rush' ? 0.3 : fast ? 0.8 : 1.1);
    if (prev && prev !== tr) prev.fadeTo(0, now, mood === 'rush' ? 0.35 : 1);
    this.track = tr; this.mood = mood; this.moodAge = 0; this.want = null;
    const [lp, vb] = FX[mood];
    this.padF.frequency.setTargetAtTime(lp, now, 1.5); this.verbOut.gain.setTargetAtTime(vb, now, 1.5);
    while (this.tracks.length > 3) { const i = this.tracks.findIndex((x) => x !== tr); this.tracks[i].dispose(); this.tracks.splice(i, 1); }
  }
  make(mood) { return mood === 'rush' ? new Rush(this) : mood === 'band' ? new Band(this) : new Song(this, mood); }
  onVisibility() {
    if (!this.ready) return;
    const h = document.hidden, t = this.ctx.currentTime;
    this.hide.gain.setTargetAtTime(h ? 0 : 1, t, h ? 0.15 : 0.8);
    if (this.amb) this.amb.out.gain.setTargetAtTime(h ? 0 : 1, t, h ? 0.15 : 0.8);
  }
  stats() { return { mood: this.mood, tracks: this.tracks.length, live: this.live, peakLive: this.peakLive, key: this.track && this.track.key, tempo: this.track && this.track.tempo }; }

  // short musical rewards, in the key of whatever is playing; they ride the effects bus and duck the score
  stinger(kind) {
    const a = this.audio, c = this.opts.ctx || (a && a.ctx);
    if (!c || !PRI[kind]) return;
    if (!this.ready) this.init(c);
    const now = c.currentTime, S = this.st, pri = PRI[kind];
    if (kind === 'discover' && now - S.lastDiscover < 6) return;
    if (now < S.until && pri <= S.pri) return;
    if (kind === 'discover') S.lastDiscover = now;
    const t = now + 0.03, d = this.stBus, T = 58 + pc((this.track ? this.track.key : 62) - 58);
    let len = 2;
    if (kind === 'discover') { // a soft two-note chime
      this.bell(d, t, T + 7, 0.8, 0, 1.1); this.bell(d, t + 0.17, T + 12, 1, 0, 1.4); this.ep(d, t + 0.17, T, 0.4, 1.2);
      len = 1.6;
    } else if (kind === 'achieve') { // a rising arpeggio that lands on a bright bell over a warm swell
      [0, 4, 7, 12, 16].forEach((x, i) => this.ep(d, t + i * 0.075, T + x, 0.45 + i * 0.07, 1.4 - i * 0.12));
      this.bell(d, t + 0.38, T + 24, 0.7, 0, 1.4); this.bell(d, t + 0.38, T + 19, 0.3, 0, 1.1);
      for (const x of [-12, -5, 4, 11]) this.pad(d, t + 0.3, T + x, 0.7, 1, 0.25, 1.2);
      len = 2.4;
    } else if (kind === 'rare') { // Pinto Bean: a lydian celesta glissando, a shimmering bell chord, twinkles
      [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19].forEach((x, i) => this.pluck(d, t + i * 0.045, T + 12 + x, 0.4 + i * 0.03, 0.35));
      const t2 = t + 0.58;
      [0, 7, 14, 18].forEach((x, i) => this.bell(d, t2 + i * 0.035, T + 12 + x, 0.5, 0, 1.6));
      for (const x of [-12, 4, 11]) this.pad(d, t + 0.1, T + x, 0.6, 2, 0.6, 1.5);
      for (let i = 0; i < 3; i++) this.bell(d, t2 + 0.5 + i * range(0.22, 0.32), T + 24 + pick([0, 2, 4, 7, 9]), 0.22, 0, 0.7);
      len = 3.2;
    } else if (kind === 'fail') { // gentle: 5 falls to the minor 3rd over a soft minor-iv pad
      this.ep(d, t, T + 7, 0.65, 0.45); this.ep(d, t + 0.42, T + 3, 0.6, 1.3);
      for (const x of [-7, -4, 0]) this.pad(d, t, T + x, 0.5, 1.4, 0.3, 1);
      len = 2;
    } else { // start: a short welcoming swell
      for (const x of [-12, -5, 2, 4]) this.pad(d, t, T + x, 0.75, 1.3, 0.6, 1.3);
      [0, 4, 7, 14].forEach((x, i) => this.ep(d, t + 0.45 + i * 0.04, T + x, 0.45, 1.6));
      this.bell(d, t + 0.85, T + 19, 0.45, 0, 1.3);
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
    this.lim = c.createWaveShaper(); this.lim.curve = softClip(); this.lim.connect(c.destination);
    this.out = G(this.off ? 0 : this.volume); this.out.connect(this.lim);
    this.hide = G(this.hidden() ? 0 : 1); this.hide.connect(this.out);
    this.sduck = G(1); this.sduck.connect(this.hide);
    this.duck = G(1); this.duck.connect(this.sduck);
    const tone = F('lowpass', 9000, 0.5); tone.connect(this.duck);
    this.sum = G(1); this.sum.connect(tone);
    this.verb = c.createConvolver(); this.jobs.push(...makeIR(c, 2.6, this.verb));
    const vhp = F('highpass', 180, 0.5); this.verbOut = G(0.8);
    this.verb.connect(vhp); vhp.connect(this.verbOut); this.verbOut.connect(this.sum);
    this.fam = {};
    const fam = (name, chain, send) => {
      const inn = G(1); let last = inn; for (const n of chain) { last.connect(n); last = n; }
      last.connect(this.sum); const sg = G(send); last.connect(sg); sg.connect(this.verb);
      this.fam[name] = inn; return chain[0];
    };
    this.padF = fam('pad', [F('lowpass', 1600, 0.4)], 0.5);
    for (const [dl0, rate, pan] of [[0.017, 0.13, -0.75], [0.023, 0.087, 0.75]]) { // stereo chorus on the pads
      const dl = c.createDelay(0.1); dl.delayTime.value = dl0;
      const lfo = c.createOscillator(); lfo.frequency.value = rate; const lg = G(0.0035); lfo.connect(lg); lg.connect(dl.delayTime); lfo.start();
      const pn = c.createStereoPanner(); pn.pan.value = pan; const dg = G(0.5);
      this.padF.connect(dl); dl.connect(dg); dg.connect(pn); pn.connect(this.sum);
    }
    fam('keys', [F('lowpass', 5200, 0.5)], 0.3);
    fam('low', [F('lowpass', 1000, 0.6), F('highpass', 45, 0)], 0.05);
    fam('perc', [F('lowpass', 6000, 0), F('lowpass', 7500, 0)], 0.14);
    fam('brass', [F('lowpass', 4200, 0.5)], 0.3);
    const wave = (fn, n) => { const re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let k = 1; k <= n; k++) im[k] = fn(k); return c.createPeriodicWave(re, im); };
    this.wPad = wave((k) => Math.pow(k, -1.7) * (k % 2 ? 1 : 0.7), 16);
    this.wBass = wave((k) => [0, 1, 0.42, 0.2, 0.09, 0.04, 0.02][k] || 0, 6);
    this.wPluck = wave((k) => (k % 2 ? 1 : 0.35) / (k * k), 12);
    this.wBrass = wave((k) => (k <= 5 ? 1.2 : 1) / k, 28);
    this.wEP = wave((k) => [0, 1, 0.45, 0.25, 0.14, 0.09, 0.06, 0.04, 0.03][k] || 0, 8);
    this.buf = {}; this.jobs.push(...makeDrums(c, this.buf)); // generated over the next frames
    const fx = a.master || c.destination;
    this.stBus = G(1.6); this.stBus.connect(fx);
    if (a.verb) { const sv = G(0.3); this.stBus.connect(sv); sv.connect(a.verb); }
    if (this.useAmb) this.amb = new Ambience(this, fx, a.verb);
    if (this.offline) while (this.jobs.length) this.jobs.shift()();
  }

  // ---------------------------------------------------------------- instruments (dest, time, midi, velocity 0..1, duration)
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
  // e-piano chord for comping: the notes share one brightness filter and one envelope (5 nodes for a triad
  // instead of 12); a roll staggers the note starts (each oscillator starts at a zero crossing)
  chord(dest, t, notes, v, dur, roll = 0, rel = 0.14) {
    const c = this.ctx, fl = c.createBiquadFilter(), g = c.createGain(), lo = notes[0], f0 = clamp(mtof(notes[notes.length - 1]) * (2.5 + 3 * v), 1200, 4500);
    fl.type = 'lowpass'; fl.Q.value = -3;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.setTargetAtTime(Math.max(500, f0 * 0.3), t, 0.25);
    const tau = clamp(1.5 - (lo - 48) * 0.035, 0.5, 1.5), off = t + Math.max(0.08, Math.min(dur, tau * 2.1)), a = 0.085 * v;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.005); g.gain.setTargetAtTime(0, t + 0.005, tau); g.gain.setTargetAtTime(0, off, rel);
    fl.connect(g); g.connect(dest);
    const end = off + rel * 5, os = [];
    notes.forEach((m, k) => { const o = c.createOscillator(); o.setPeriodicWave(this.wEP); o.frequency.value = mtof(m); o.detune.value = (rnd() - 0.5) * 6; o.connect(fl); o.start(t + k * roll); o.stop(end); os.push(o); });
    this.voice(os[0], notes.length + 2, ...os.slice(1), fl, g);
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
  horn(dest, t, m, v, dur) { this.brass(dest, t, [m, m - 12], v, dur, 0.8); } // trumpets with trombones an octave below
  hit(dest, t, name, v, rate = 1) {
    const b = this.buf[name]; if (!b) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = v;
    s.connect(g); g.connect(dest); s.start(t);
    this.voice(s, 2, g);
  }
  roll(dest, t, dur, v0, v1) {
    if (!this.buf.roll) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = this.buf.roll; g.gain.setValueAtTime(v0, t); g.gain.linearRampToValueAtTime(v1, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.015);
    s.connect(g); g.connect(dest); s.start(t, rnd() * 0.3); s.stop(t + dur + 0.1);
    this.voice(s, 2, g);
  }
}

// ------------------------------------------------------------------ DSP helpers for the small generated buffers
function softClip() { // identity below 0.36, then a tanh knee that never exceeds 0.49 (-6.2 dBFS)
  const n = 4096, cv = new Float32Array(n), k = 0.36, w = 0.13;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, ax = Math.abs(x); cv[i] = Math.sign(x) * (ax < k ? ax : k + w * Math.tanh((ax - k) / w)); }
  return cv;
}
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
  mk('kick', 0.42, (d, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (56 + 60 * Math.exp(-t / 0.03)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.075) * Math.min(1, t / 0.003); } }, 0.9, 0);
  mk('brush', 0.36, (d) => { noiseFill(d); filt(d, 'bp', 3000, 0.6, sr); filt(d, 'lp', 6000, 0.7, sr); filt(d, 'lp', 7000, 0.7, sr); env(d, (t) => (t < 0.014 ? t / 0.014 : Math.exp(-(t - 0.014) / 0.075))); });
  mk('tap', 0.14, (d) => { noiseFill(d); filt(d, 'bp', 2600, 0.9, sr); env(d, (t) => Math.min(1, t / 0.001) * Math.exp(-t / 0.024)); });
  for (const [name, f] of [['tick', 2350], ['tock', 1700]]) {
    mk(name, 0.07, (d, n) => { const z = new Float32Array(n); noiseFill(z); filt(z, 'bp', f * 1.5, 3, sr); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.008) * Math.min(1, t / 0.0005) + 0.5 * z[i] * Math.exp(-t / 0.003); } });
  }
  mk('shaker', 0.14, (d) => { noiseFill(d); filt(d, 'hp', 3000, 0.7, sr); filt(d, 'lp', 6000, 0.7, sr); filt(d, 'lp', 6500, 0.7, sr); env(d, (t) => (t < 0.01 ? t / 0.01 : Math.exp(-(t - 0.01) / 0.035))); }, 0.7);
  mk('snr', 0.34, (d, n) => {
    noiseFill(d); filt(d, 'hp', 700, 0.7, sr); filt(d, 'bp', 2600, 0.5, sr); filt(d, 'lp', 5500, 0.7, sr); filt(d, 'lp', 7000, 0.7, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (d[i] * 1.6 * Math.exp(-t / 0.08) + 0.55 * Math.sin(2 * Math.PI * 330 * t) * Math.exp(-t / 0.018) + 0.45 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.04)) * Math.min(1, t / 0.0006); }
  });
  mk('roll', 2.2, (d, n) => {
    noiseFill(d); filt(d, 'hp', 700, 0.7, sr); filt(d, 'bp', 2600, 0.5, sr); filt(d, 'lp', 5500, 0.7, sr); filt(d, 'lp', 7000, 0.7, sr);
    let e = 0, next = 0; const dec = Math.exp(-1 / (0.02 * sr));
    for (let i = 0; i < n; i++) { if (i >= next) { e += 0.7 + 0.3 * Math.random(); next = i + Math.floor((0.03 + 0.008 * Math.random()) * sr); } e *= dec; d[i] *= e; }
  });
  mk('bdm', 0.7, (d, n) => { const z = new Float32Array(n); noiseFill(z); filt(z, 'lp', 1200, 0.7, sr); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (70 + 22 * Math.exp(-t / 0.02)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.15) * Math.min(1, t / 0.002) + 0.5 * z[i] * Math.exp(-t / 0.006); } }, 0.9, 0);
  mk('tom', 0.45, (d, n) => { let ph = 0, p2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 175 + 30 * Math.exp(-t / 0.03); ph += 2 * Math.PI * f / sr; p2 += 2 * Math.PI * f * 1.58 / sr; d[i] = (Math.sin(ph) * Math.exp(-t / 0.14) + 0.25 * Math.sin(p2) * Math.exp(-t / 0.05)) * Math.min(1, t / 0.001); } });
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
