// Sounds for the Illini Suit and the cannon, synthesized on the game's WebAudio context (game.activities.audio), so the
// Sound switch and volume in Settings apply. Where there is a recording (src/audio/bank.js) it is the body of the sound
// and the synth adds its colour; without it the synth plays alone.
//   web: the thwip of a line shooting out, a soft tick when it sticks, a rushing wind that rises with speed, the
//        whoosh of a release, a flip, a zip pull, footfalls and landings (a heavy one shakes the ground).
//   cannon: crank clicks as the barrel swings, the fuse hiss and crackle, the boom with its long tail, a comic "wheee"
//        in flight, the splat of a wall and the squeak of sliding down it, a cartoon bounce.
import { Loop } from '../audio/bank.js';

export class GadgetAudio {
  constructor(game) { this.g = game; this.a = game.activities.audio; this.windLvl = 0; }
  get c() { const c = this.a.ensure && this.a.ensure(); return c && c.state === 'running' && !this.a.muted ? c : null; }
  get out() { return this.a.mix.move; }
  // a recording at `lufs`; false when there is none yet
  hit(name, lufs, o) { return !!this.c && this.a.bank.hit(name, this.out, lufs, o); }
  buf(c) {
    if (!this._nb) { const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    return this._nb;
  }
  // a band of noise swept from f0 to f1
  noise(t0, dur, f0, f1, gain, type = 'bandpass', q = 1, verb = 0) {
    const c = this.c; if (!c) return;
    const t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.buf(c);
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); if (verb && this.a.verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.a.verb); }
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  tone(t0, dur, f0, f1, gain, type = 'sine', attack = 0.004) {
    const c = this.c; if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }
  // ------------------------------------------------------------------ Illini Suit
  thwip(k = 1) {
    if (this.hit('snap', -21, { rate: 1.15 })) { this.hit('whoosh', -23.5, { rate: 1.5 }); this.noise(0.01, 0.12, 6200, 2400, 0.09 * k, 'bandpass', 1.4); return; }
    const p = 0.9 + Math.random() * 0.2;
    this.noise(0, 0.16, 5200 * p, 1400 * p, 0.2 * k, 'bandpass', 1.6);
    this.tone(0, 0.09, 2300 * p, 700 * p, 0.05 * k, 'triangle');
    this.noise(0.01, 0.07, 9000, 6000, 0.05 * k, 'highpass', 0.7);
  }
  stick() { this.hit('snap', -30, { rate: 0.6, lp: 2600 }); this.tone(0, 0.05, 420, 260, 0.06, 'sine'); this.noise(0, 0.05, 1800, 900, 0.05, 'bandpass', 2); }
  miss() { this.noise(0, 0.3, 2400, 500, 0.08, 'bandpass', 1.2); this.tone(0.02, 0.25, 600, 180, 0.03, 'triangle'); }
  // (row: how many perfect ones in a row: each a step higher up the scale)
  release(perfect, row = 1) {
    const real = this.hit('whoosh', perfect ? -22 : -25, { rate: perfect ? 0.8 : 0.95 }); if (real) this.hit('flap', -30, { when: 0.1 });
    if (!real)
    this.noise(0, perfect ? 0.6 : 0.4, 500, perfect ? 3200 : 2200, perfect ? 0.22 : 0.14, 'bandpass', 1.2);
    if (perfect) {
      const i = Math.min(11, Math.max(0, row - 1)), f = 440 * Math.pow(2, (7 + 12 * Math.floor(i / 5) + [0, 2, 4, 7, 9][i % 5]) / 12);
      this.tone(0.02, 0.5, f, f, 0.045, 'triangle'); this.tone(0.02, 0.4, f * 2, f * 2, 0.02, 'sine'); this.tone(0.11, 0.5, f * 1.5, f * 1.5, 0.032, 'triangle'); if (row > 2) this.tone(0.19, 0.55, f * 2, f * 2, 0.026, 'triangle');
    }
  }
  flip() { if (this.hit('whoosh', -26, { rate: 1.15 })) { this.hit('flap', -29, { rate: 1.1, when: 0.12 }); this.hit('whoosh', -28, { rate: 1.35, when: 0.3 }); return; } this.noise(0, 0.32, 900, 2600, 0.1, 'bandpass', 2); }
  zip() { this.thwip(1.1); this.noise(0.05, 0.5, 300, 2400, 0.16, 'bandpass', 0.9); }
  launch() { if (this.hit('whoosh', -22, { rate: 0.7 })) { this.hit('flap', -27, { when: 0.05 }); this.tone(0, 0.4, 90, 45, 0.14); return; } this.noise(0, 0.7, 250, 2800, 0.24, 'bandpass', 0.8); this.tone(0, 0.4, 90, 45, 0.14); }
  step(k = 1) { if (this.c && this.a.foley.step('street', k)) return; this.noise(0, 0.07, 1400, 700, 0.06 * k, 'bandpass', 1.2); }
  land(heavy = 0) {
    if (this.hit('land', -27 + 7 * heavy, { rate: 1 - 0.3 * heavy, lp: 2200 + 4000 * heavy })) {
      this.hit('street', -25 + 3 * heavy, { rate: 0.85 }); this.hit('flap', -29 + 3 * heavy, { when: 0.03, rate: 0.9 }); this.tone(0, 0.18 + heavy * 0.3, 110, 42, 0.06 + heavy * 0.18);
      if (heavy > 0.5) { this.hit('bump', -24, { rate: 0.6 }); this.hit('gravel', -29, { rate: 0.8, when: 0.09 }); }
      return;
    }
    this.tone(0, 0.18 + heavy * 0.3, 120, 45, 0.12 + heavy * 0.25);
    this.noise(0, 0.14 + heavy * 0.5, 900, 180, 0.1 + heavy * 0.25, 'lowpass', 0.8, heavy * 0.4);
    if (heavy > 0.5) this.noise(0.04, 0.9, 2600, 600, 0.06, 'bandpass', 0.6);   // grit settling
  }
  roll() { if (this.hit('street', -28, { rate: 0.85 })) { this.hit('flap', -28); this.hit('gravel', -30, { rate: 0.9, when: 0.12 }); this.hit('flap', -31, { rate: 0.85, when: 0.22 }); return; } this.noise(0, 0.38, 700, 350, 0.08, 'lowpass', 0.7); }
  suitOn() {
    this.noise(0, 0.5, 400, 4200, 0.12, 'bandpass', 1.4);
    [72, 79, 84, 91].forEach((m, i) => this.tone(0.06 + i * 0.06, 0.35, 440 * Math.pow(2, (m - 69) / 12), 440 * Math.pow(2, (m - 69) / 12), 0.04, 'triangle'));
  }
  // a canopy or wing panels snapping open (k: 1 the big paraglider, less for the suit's panels), and folding away
  open(k = 1) {
    this.hit('flap', -26 + 5 * k, { rate: 0.75 }); this.hit('flap', -28 + 4 * k, { rate: 0.6, when: 0.07 });
    this.noise(0, 0.22 + 0.2 * k, 180, 900, 0.22 * k + 0.05, 'bandpass', 0.9);
    this.tone(0, 0.25 + 0.15 * k, 95, 55, 0.12 * k + 0.03);
    this.noise(0.03, 0.5, 1800, 600, 0.05 * k, 'bandpass', 1.4);
  }
  fold() { if (this.hit('flap', -26, { rate: 0.8 })) { this.hit('flap', -29, { when: 0.13 }); return; } this.noise(0, 0.35, 900, 260, 0.08, 'bandpass', 1.1); }
  boost() {   // the suit going Boosted: a rising charge and a bright chord
    this.noise(0, 0.6, 300, 6000, 0.12, 'bandpass', 1.6);
    [76, 83, 88, 95].forEach((m, i) => this.tone(0.1 + i * 0.05, 0.4, 440 * Math.pow(2, (m - 69) / 12), 440 * Math.pow(2, (m - 69) / 12), 0.04, 'sawtooth'));
    this.tone(0, 0.5, 60, 120, 0.12);
  }
  suitOff() { this.noise(0, 0.35, 3000, 500, 0.08, 'bandpass', 1.4); this.tone(0, 0.25, 900, 400, 0.03, 'triangle'); }
  // rushing air: a looped low noise whose level and brightness follow speed (0..1)
  wind(level) {
    const c = this.a.ctx || level > 0.01 ? this.c : null; if (!c) { this.windLvl = 0; return; }   // (nothing to hush before the sound engine has started: the title's first picture does not wait for that)
    if (this.a.bank.has('move')) {   // recorded air: louder and brighter with speed, and it breathes a little
      const L = this.windL || (this.windL = new Loop(this.a.bank, 'air', this.out)), t = c.currentTime, w = 0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1);
      if (this.wSrc && this.windLvl > 0) { this.windLvl = 0; this.wG.gain.setTargetAtTime(0, t, 0.3); }
      L.set(level > 0.02 ? -45 + 25 * Math.pow(level, 0.45) + (w - 0.5) * 2.5 : null, 0.72 + 0.6 * level + 0.05 * w, 700 + 7500 * level, 0, 0.1);
      return;
    }
    if (level < 0.01 && !this.wSrc) return;
    if (!this.wSrc) {
      const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      let a = 0; for (let i = 0; i < n; i++) { a = a * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = a * 5; }
      this.wSrc = c.createBufferSource(); this.wSrc.buffer = b; this.wSrc.loop = true;
      this.wF = c.createBiquadFilter(); this.wF.type = 'lowpass'; this.wF.frequency.value = 300; this.wF.Q.value = 0.9;
      this.wG = c.createGain(); this.wG.gain.value = 0;
      this.wSrc.connect(this.wF); this.wF.connect(this.wG); this.wG.connect(this.out); this.wSrc.start();
    }
    if (Math.abs(level - this.windLvl) < 0.01) return;
    this.windLvl = level;
    this.wG.gain.setTargetAtTime(level * level * 0.55, c.currentTime, 0.12);
    this.wF.frequency.setTargetAtTime(260 + level * 2600, c.currentTime, 0.15);
  }
  // ------------------------------------------------------------------ cannon
  pop() { this.tone(0, 0.12, 180, 90, 0.16); this.noise(0, 0.25, 700, 200, 0.1, 'lowpass'); this.tone(0.05, 0.15, 520, 760, 0.04, 'triangle'); }
  clank() { this.tone(0, 0.18, 380, 300, 0.07, 'triangle'); this.tone(0, 0.12, 1250, 1100, 0.03, 'sine'); this.noise(0, 0.05, 3000, 2000, 0.05); }
  click() { this.tone(0, 0.03, 1900, 1500, 0.035, 'square'); this.noise(0, 0.02, 4000, 3000, 0.04, 'highpass'); }
  hop() { this.tone(0, 0.22, 300, 720, 0.05, 'triangle'); }
  plunk() { this.tone(0, 0.2, 240, 110, 0.12); this.noise(0, 0.12, 600, 300, 0.06, 'lowpass'); }
  fuse(sec = 0.7) {
    this.noise(0, sec, 7000, 5000, 0.06, 'highpass', 0.6);
    const n = Math.round(sec * 22); for (let i = 0; i < n; i++) this.noise(Math.random() * sec, 0.02, 3000 + Math.random() * 3000, 2000, 0.05 + Math.random() * 0.06, 'bandpass', 3);
  }
  // the pocket cannon: the capsule leaving your hand, its unfolding (servos, latches, sleeves snapping out, a power-up
  // chord as the lights come on, timed to launcher.js over dur s), the charge before it fires, and folding away
  toss() { this.hit('whoosh', -28, { rate: 1.3 }); this.noise(0, 0.18, 900, 2600, 0.06, 'bandpass', 1.5); this.tone(0, 0.12, 700, 1100, 0.025, 'triangle'); }
  transform(dur = 1.5) {
    const at = (u) => u * dur;
    this.tone(0, 0.12, 160, 90, 0.14); this.noise(0, 0.1, 2400, 1200, 0.07, 'bandpass', 2);                   // lands
    this.noise(at(0.12), at(0.3), 500, 1800, 0.1, 'bandpass', 2.2);                                             // petals open
    this.tone(at(0.12), at(0.3), 220, 330, 0.03, 'sawtooth', 0.03);
    for (let i = 0; i < 6; i++) this.noise(at(0.2 + i * 0.022), 0.03, 3800, 2600, 0.05, 'bandpass', 4);       // petal latches
    this.tone(at(0.32), at(0.25), 140, 260, 0.05, 'square', 0.03);                                             // hub rises
    this.noise(at(0.42), at(0.24), 700, 2200, 0.06, 'bandpass', 2);                                             // arms swing up
    this.tone(at(0.64), 0.16, 420, 320, 0.08, 'triangle'); this.noise(at(0.64), 0.05, 3500, 2500, 0.07);        // arms lock
    for (const u of [0.8, 0.88]) { this.noise(at(u), 0.1, 1200, 4800, 0.08, 'bandpass', 1.4); this.tone(at(u), 0.08, 900, 1300, 0.04, 'triangle'); }   // sleeves
    [76, 81, 86, 93].forEach((m, i) => this.tone(at(0.86) + i * 0.05, 0.5, 440 * Math.pow(2, (m - 69) / 12), 440 * Math.pow(2, (m - 69) / 12), 0.03, 'triangle'));
    this.tone(at(0.86), 0.6, 80, 160, 0.08);
  }
  charge(sec = 0.55) { this.tone(0, sec + 0.05, 180, 1400, 0.05, 'sawtooth', 0.05); this.tone(0, sec + 0.05, 360, 2800, 0.02, 'sine', 0.05); this.noise(0, sec, 800, 5200, 0.05, 'bandpass', 2); }
  packUp() { this.noise(0, 0.7, 2400, 500, 0.08, 'bandpass', 1.6); this.tone(0, 0.7, 520, 160, 0.03, 'sawtooth', 0.03); for (let i = 0; i < 4; i++) this.noise(0.15 + i * 0.12, 0.03, 3600, 2600, 0.05, 'bandpass', 4); }
  boom(k = 1) {
    this.tone(0, 1.3, 75, 28, 0.6 * k, 'sine', 0.002);
    this.tone(0, 0.5, 140, 50, 0.3 * k, 'triangle', 0.002);
    this.noise(0, 1.6, 1600, 90, 0.55 * k, 'lowpass', 0.7, 0.6);
    this.noise(0, 0.15, 6000, 2500, 0.25 * k, 'bandpass', 0.7);
    this.noise(0.12, 2.4, 500, 120, 0.12 * k, 'lowpass', 0.5, 0.8);   // rolling tail
  }
  // a cartoon "wheee": a voice-like rise and fall with vibrato
  whee(dur = 1.4) {
    const c = this.c; if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o2.type = 'sine'; lfo.frequency.value = 6.5; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const f0 = 520 + Math.random() * 80;
    for (const x of [o, o2]) { x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f0 * 1.9, t + dur * 0.3); x.frequency.exponentialRampToValueAtTime(f0 * 1.25, t + dur); }
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.6;   // a vowel-ish formant
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.08); g.gain.setValueAtTime(0.06, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = c.createGain(); g2.gain.value = 0.5;
    o.connect(f); f.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.out);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.05); }
  }
  splat() { this.noise(0, 0.25, 1200, 300, 0.25, 'lowpass', 1); this.tone(0, 0.2, 200, 70, 0.18); this.noise(0, 0.08, 4000, 2500, 0.08, 'bandpass', 1); }
  squeak(dur = 0.8) { this.tone(0, dur, 1900, 1100, 0.025, 'square', 0.03); this.tone(0, dur, 1950, 1150, 0.02, 'sine', 0.03); }
  boing() { this.tone(0, 0.45, 160, 520, 0.12, 'sine'); this.tone(0.02, 0.4, 320, 900, 0.03, 'triangle'); }
  cheer() { if (this.hit('cheer', -24, { dur: 1.8 })) return; this.noise(0, 1.6, 900, 1300, 0.08, 'bandpass', 0.6); for (let i = 0; i < 4; i++) this.tone(0.1 + Math.random() * 0.6, 0.35, 1000 + Math.random() * 600, 1500 + Math.random() * 500, 0.012, 'triangle', 0.04); }
  stars() { for (let i = 0; i < 6; i++) this.tone(i * 0.07, 0.18, 1800 + (i % 3) * 400, 1800 + (i % 3) * 400, 0.025, 'sine'); }
}
