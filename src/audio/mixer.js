// The one place where the game's sound is mixed. Every sound belongs to a bus:
//   move   what you are doing: tyres, steps, the board, the suit, wind in your ears
//   world  what is around you: cars, voices, birds, leaves, rain, fountains
//   ui     game sounds: acorns, rings, menus, bells            voice  people talking
// They go through one gain (Settings > Sound effects); the score comes in beside them with its own (Settings > Music),
// so both sliders mean what they always meant. A limiter after the sum keeps everything below full scale.
//
// The score steps back while you do something that has a sound of its own: DIP says by how many dB, foley.js says when.
// It moves slowly (IN, OUT), so it reads as the music making room, not as pumping; and it gives way most in the band
// where tyres, steps and wind live (the peaking filter). `npm run sound` measures that it is enough (ABOVE).
export const DIP = { still: 0, walk: 1, run: 2.5, bike: 8, board: 8, air: 7, belly: 7.5, inside: 3 };   // dB
export const ABOVE = { steady: 5, hit: 3 };   // LU over the score: a sound that goes on, a single one (loudest 0.4 s)
// Your own steps: four to six a second for as long as you walk, so they lie UNDER the score, soft and without a hard edge
// (they were 3 LU over it once, like everything else you do: every walk was a stomp). lufs: how loud, lp: how bright, att: the first edge taken off.
// The recorded steps are a heel and a toe 0.13 s apart: at this pace eight knocks a second, so only the first is played (ONE s).
export const STEPS = { walk: { lufs: -36, lp: 1700, rate: 0.98, att: 0.018 }, run: { lufs: -36, lp: 2300, rate: 1.05, att: 0.012 } };
export const ONE = 0.07;
export const UNDER = { step: [-14, -3], peak: -12 };   // LU against the score: heard, never over it; dBFS of the loudest one
export const IN = 0.45, OUT = 1.3;            // seconds (time constants)
export const SLIDER = 0.7;                    // where the effects slider starts: levels below are LUFS at that setting
const REF_DB = 20 * Math.log10(SLIDER);

export class Mixer {
  constructor(c, volume = SLIDER) {
    this.c = c; this.dip = 0;
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    // the limiter: a fast compressor from -6 dBFS up (undoing the make-up gain browsers add), then a curve that is a
    // straight line up to 0.8 and never goes past 0.97
    this.clip = c.createWaveShaper(); this.clip.curve = curve(); this.clip.connect(c.destination);
    this.trim = G(Math.pow(10, -LIFT / 20), this.clip);
    this.lim = c.createDynamicsCompressor();
    for (const [k, v] of [['threshold', -6], ['knee', 0], ['ratio', 20], ['attack', 0.002], ['release', 0.18]]) this.lim[k].value = v;
    this.lim.connect(this.trim);
    this.fx = G(volume, this.lim);
    for (const b of ['move', 'world', 'ui', 'voice']) this[b] = G(1, this.fx);
    this.back = G(1, this.lim);
    this.room = c.createBiquadFilter(); this.room.type = 'peaking'; this.room.frequency.value = 1900; this.room.Q.value = 0.55; this.room.gain.value = 0;
    this.room.connect(this.back); this.score = this.room;   // (src/music.js plays into this)
  }
  // the score steps back by db
  focus(db) {
    if (Math.abs(db - this.dip) < 0.25 && (db > 0 || this.dip === 0)) return;
    const t = this.c.currentTime, tc = db > this.dip ? IN : OUT; this.dip = db;
    this.back.gain.setTargetAtTime(Math.pow(10, -db * 0.8 / 20), t, tc); this.room.gain.setTargetAtTime(-db * 0.75, t, tc);
  }
}
const LIFT = 5.7 * 0.6;   // the spec's make-up gain for this threshold and ratio: (1 / the curve's output at 1) ^ 0.6
function curve() {
  const n = 4097, d = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); d[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.17 * Math.tanh((a - 0.8) / 0.17)); }
  return d;
}
// the gain that makes a sound of loudness `is` (LUFS) come out at `want` with the effects slider where it starts
export const gainFor = (want, is) => Math.pow(10, (want - REF_DB - is) / 20);
