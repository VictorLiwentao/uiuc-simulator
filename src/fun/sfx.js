// Fun-layer sounds, all synthesized on the game's WebAudio context (game.activities.audio): the acorn clink, ring
// passes that climb a scale, countdown beeps, item-get and secret jingles, disc chains, a tree thunk, a camera
// shutter, a stadium roar, dialogue voice blips. Nothing is loaded from files.
const MAJ = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31]; // pentatonic climb for ring passes
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Sfx {
  constructor(fun) { this.fun = fun; this.a = fun.g.activities.audio; }
  get ctx() { const c = this.a.ensure && this.a.ensure(); return c && c.state === 'running' ? c : null; }
  tone(f, t0, dur, type = 'sine', gain = 0.1, attack = 0.005, dest, glide) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.a.mix.ui); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(t0, dur, f0, f1, gain = 0.2, type = 'bandpass', q = 1) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0, n = Math.floor(c.sampleRate * dur);
    if (!this._nb || this._nb.length < n) { const b = c.createBuffer(1, Math.max(n, c.sampleRate * 3), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    const s = c.createBufferSource(); s.buffer = this._nb;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.05, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.a.mix.ui); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  bell(f, gain = 0.2, when = 0) { if (this.ctx) this.a.bell(f, gain, when); }
  tick() { this.tone(1600, 0, 0.04, 'sine', 0.035); }
  // acorns: a bright two-note clink, bigger sums get a third note and a bell
  coin(n = 10) {
    this.tone(hz(84), 0, 0.09, 'triangle', 0.08); this.tone(hz(91), 0.07, 0.32, 'triangle', 0.09);
    this.tone(hz(96), 0.07, 0.25, 'sine', 0.03);
    if (n >= 50) { this.tone(hz(96), 0.15, 0.4, 'triangle', 0.07); this.bell(hz(96), 0.08, 0.15); }
  }
  // ring pass: the i-th ring is the i-th step up a pentatonic ladder
  // (k: louder, where the race's music plays under it)
  ring(i, k = 1) {
    const m = 72 + MAJ[Math.min(MAJ.length - 1, i)];
    this.tone(hz(m), 0, 0.28, 'triangle', 0.09 * k); this.tone(hz(m + 12), 0.02, 0.22, 'sine', 0.04 * k); this.tone(hz(m + 7), 0.06, 0.25, 'sine', 0.035 * k);
  }
  // a balloon caught (it gives, then springs back), and an arch of small ones coming loose
  boing(i = 0) { const f = 150 + (i % 4) * 14; this.tone(f, 0, 0.42, 'triangle', 0.42, 0.004, null, f * 1.9); this.tone(f * 2, 0.03, 0.3, 'sine', 0.22, 0.004, null, f * 1.3); this.noise(0, 0.07, 700, 400, 0.25, 'lowpass'); }
  pop() { for (let i = 0; i < 5; i++) { const t = i * 0.045 + Math.random() * 0.03; this.tone(620 + Math.random() * 500, t, 0.06, 'sine', 0.34, 0.002, null, 260); this.noise(t, 0.03, 2600, 1200, 0.4, 'bandpass'); } }
  // the bike: a hop, the back wheel scrubbing round a corner, the sparks changing color, and what a skid throws you out with
  hop() { this.noise(0, 0.14, 500, 1300, 0.75, 'bandpass', 1.1); this.tone(210, 0, 0.14, 'sine', 0.6, 0.004, null, 380); }
  scrub(k = 0) { this.noise(0, 0.17, 900 + k * 350 + Math.random() * 200, 700 + k * 300, 0.9 + k * 0.04, 'bandpass', 1.4); }
  spark(k) { this.tone(hz(k > 1 ? 86 : 79), 0, 0.2, 'triangle', 0.4); if (k > 1) this.tone(hz(91), 0.05, 0.28, 'triangle', 0.32); }
  fling(k = 0) { this.whoosh(); [72, 79, 84, 88].slice(0, k ? 4 : 2).forEach((m, i) => this.tone(hz(m), i * 0.05, 0.24, 'triangle', 0.28)); }
  beep(go = false) { this.tone(go ? 1318 : 659, 0, go ? 0.7 : 0.22, 'square', 0.05); this.tone(go ? 659 : 330, 0, go ? 0.7 : 0.22, 'sine', 0.06); }
  // the "you got it" fanfare: a quick climb to a held chord
  itemGet() {
    [67, 71, 74, 79].forEach((m, i) => this.tone(hz(m), i * 0.09, 0.22, 'triangle', 0.08));
    for (const m of [79, 83, 86]) this.tone(hz(m), 0.38, 1.3, 'triangle', 0.055, 0.02);
    this.bell(hz(91), 0.1, 0.38);
  }
  // a shimmering, slightly mysterious reveal for secrets
  secret() {
    [76, 83, 88, 92, 95].forEach((m, i) => { this.tone(hz(m), i * 0.11, 0.9, 'sine', 0.06, 0.01); this.tone(hz(m + 0.1), i * 0.11 + 0.01, 0.9, 'triangle', 0.025); });
    this.bell(hz(88), 0.12, 0.6); this.bell(hz(95), 0.1, 0.75);
    this.noise(0, 1.4, 6000, 9000, 0.03, 'highpass');
  }
  fanfare(kind = 'gold') {
    const seq = kind === 'gold' ? [72, 76, 79, 84, 88, 91] : kind === 'silver' ? [72, 76, 79, 84] : kind === 'bronze' ? [72, 76, 79] : [72, 74];
    seq.forEach((m, i) => { this.tone(hz(m), i * 0.1, 0.25, 'square', 0.03); this.tone(hz(m), i * 0.1, 0.3, 'triangle', 0.07); });
    const t = seq.length * 0.1;
    for (const m of (kind === 'none' ? [71, 74] : [seq[seq.length - 1], seq[seq.length - 1] - 5, seq[seq.length - 1] - 12])) this.tone(hz(m), t, 1.4, 'triangle', 0.06, 0.02);
    if (kind === 'gold') { this.bell(hz(96), 0.12, t); this.bell(hz(91), 0.08, t + 0.05); }
  }
  fail() { this.tone(hz(67), 0, 0.3, 'triangle', 0.08); this.tone(hz(63), 0.28, 0.6, 'triangle', 0.08); }
  // disc hits the chains: a cascade of bright inharmonic tinkles and a clank
  chains() {
    this.noise(0, 0.25, 2500, 1800, 0.12, 'bandpass', 2);
    for (let i = 0; i < 16; i++) { const f = 2000 + Math.random() * 4200; this.tone(f, Math.random() * 0.55, 0.18 + Math.random() * 0.2, 'sine', 0.018 + Math.random() * 0.02); }
    this.tone(420, 0, 0.5, 'triangle', 0.05); this.tone(1130, 0, 0.35, 'sine', 0.03);
  }
  clank() { this.tone(520, 0, 0.3, 'triangle', 0.08); this.tone(1390, 0, 0.2, 'sine', 0.04); this.noise(0, 0.08, 3000, 2000, 0.08); }
  thunk() { this.tone(140, 0, 0.18, 'sine', 0.16, 0.002, null, 70); this.noise(0, 0.12, 900, 400, 0.12, 'lowpass'); this.noise(0.05, 0.4, 3000, 2000, 0.03, 'bandpass', 0.5); }
  thud() { this.tone(110, 0, 0.2, 'sine', 0.14, 0.002, null, 60); this.noise(0, 0.1, 500, 300, 0.08, 'lowpass'); }
  whoosh() { this.a.whoosh && this.a.whoosh(); }
  throw() {
    if (this.ctx && this.a.bank.hit('whoosh', this.a.mix.ui, -28, { rate: 1.1 })) return;
    this.noise(0, 0.35, 600, 2400, 0.09, 'bandpass', 1.2); }
  shutter() { this.noise(0, 0.03, 4000, 4000, 0.2, 'highpass'); this.noise(0.07, 0.05, 2500, 2500, 0.16, 'bandpass', 2); this.tone(1800, 0.12, 0.05, 'square', 0.015); }
  crowd(sec = 3) {
    if (this.ctx && this.a.bank.hit('cheer', this.a.mix.world, -22, { dur: Math.min(4, sec) })) return;
    this.noise(0, sec, 700, 1100, 0.18, 'bandpass', 0.6); this.noise(0.1, sec * 0.9, 1800, 2600, 0.06, 'bandpass', 0.8);
    for (let i = 0; i < 6; i++) this.tone(900 + Math.random() * 900, 0.2 + Math.random() * sec * 0.5, 0.4, 'triangle', 0.01, 0.05, null, 1400 + Math.random() * 600); // whistles
  }
  // dialogue: soft, slightly pitched "voice" per character
  voice(v = 1) { const f = [0, 520, 380, 660, 300, 740, 450][v] || 500; this.tone(f * (0.92 + Math.random() * 0.16), 0, 0.05, 'triangle', 0.022, 0.004, this.ctx && this.a.mix.voice); }
  pickup() { this.tone(hz(79), 0, 0.12, 'triangle', 0.07); this.tone(hz(86), 0.06, 0.2, 'triangle', 0.07); }
  tok() { this.tone(900, 0, 0.06, 'sine', 0.06, 0.002, null, 500); this.noise(0, 0.05, 2000, 1500, 0.04); }
  sparkle() { for (let i = 0; i < 5; i++) this.tone(2400 + Math.random() * 2400, i * 0.05, 0.12, 'sine', 0.02); }
  wrong() { this.tone(160, 0, 0.12, 'square', 0.03); }
}
