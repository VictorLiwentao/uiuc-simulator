// Commencement's own music: a processional (sixteen bars in D, written for this, no borrowed march) that starts as a few held
// strings under the speech, takes up its tune when your name is called and fills out as you walk, and a short triumphant finish
// for the caps. Played by the game's orchestra (music.js play: the recordings when they are here, the synth stand-ins when not).
// Beats count from the bar; [beat, midi, length].
const TUNE = [
  [[0, 74, 2], [2, 78, 1], [3, 76, 1]], [[0, 73, 1.5], [1.5, 76, 0.5], [2, 81, 2]], [[0, 78, 2], [2, 74, 1], [3, 78, 1]], [[0, 79, 1.5], [1.5, 78, 0.5], [2, 76, 1], [3, 74, 1]],
  [[0, 78, 1], [1, 81, 1], [2, 86, 2]], [[0, 83, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 78, 1]], [[0, 76, 2], [2, 73, 1], [3, 76, 1]], [[0, 74, 4]],
  [[0, 83, 2], [2, 78, 2]], [[0, 81, 3], [3, 78, 1]], [[0, 79, 1], [1, 78, 1], [2, 76, 1], [3, 74, 1]], [[0, 78, 2], [2, 81, 2]],
  [[0, 83, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 76, 1]], [[0, 79, 2], [2, 83, 2]], [[0, 85, 2], [2, 81, 1], [3, 76, 1]], [[0, 86, 4]],
];
const D = [50, 57, 62, 66], A = [49, 57, 61, 64], B = [47, 54, 59, 62], G = [43, 55, 59, 62], DF = [42, 57, 62, 66], EM = [40, 55, 59, 64], F = [42, 54, 57, 61], A7 = [45, 55, 61, 64], AS = [45, 57, 62, 64];   // bass, then three voices
const CH = [D, A, B, G, DF, G, EM, D, B, F, G, DF, EM, G, AS, D], BPM = 76;
// the finish: bars of the tune's last line, broad, with a rising call in front of it
export class Processional {
  constructor(g) { this.g = g; this.on = false; this.level = 0; this.q = []; }
  get m() { return this.g.music; }
  ok() { const m = this.m, c = m && m.ctx; return !!(m && m.ready && m.stBus && c && c.state === 'running' && !m.off && m.volume > 0); }
  // level: 0 held strings only, 1 the tune, 2 everyone
  start(level = 0) { this.level = level; if (this.on) return; this.on = true; this.bar = 0; this.at = 0; this.end = 0; }
  stop(fade = 1.2) { this.on = false; const o = this.out; this.out = null; if (o) { const c = this.m.ctx; o.gain.setTargetAtTime(0, c.currentTime, fade / 3); setTimeout(() => o.disconnect(), fade * 1000 + 3500); } }
  bus() { if (!this.out) { const m = this.m; this.out = m.ctx.createGain(); this.out.gain.value = 0.8 * Math.min(1, 0.4 + m.volume); this.out.connect(m.stBus); } return this.out; }
  n(i, t, midi, v, dur) { try { this.m.play(i, this.bus(), t, midi, v, dur, this.real); } catch { /* an instrument that isn't here */ } }
  update() {
    if (!this.on || !this.ok()) { return; } const now = this.m.ctx.currentTime, beat = 60 / BPM; this.real = this.m.real(); if (!this.at || this.at < now - 0.5) this.at = now + 0.12;
    while (this.at < now + 0.35) { this.write(this.bar % 16, this.at, beat, this.bar >= 16); this.bar++; this.at += beat * 4; }
  }
  // the tune begins at its beginning when it is called for, not in the middle
  tune(level = 1) { if (this.level < 1) { this.bar = 0; if (this.ok()) this.at = Math.min(this.at || 1e9, this.m.ctx.currentTime + 1.1); } this.level = Math.max(this.level, level); if (!this.on) this.start(level); }
  write(b, t, k, again) {
    const [bass, ...v] = CH[b], L = this.level; v.forEach((m, i) => this.n('str', t, m, L ? 0.42 : 0.3, k * 3.95)); this.n('str', t, bass, 0.4, k * 3.95); if (!L) { if (b % 2 === 0) this.n('harp', t + k * 2, v[2] + 12, 0.3, 2); return; }
    for (const [at, m, d] of TUNE[b]) { this.n('horn', t + at * k, m - 12, 0.62, d * k * 0.94); if (L > 1) { this.n('tpt', t + at * k, m, 0.42, d * k * 0.9); this.n('flute', t + at * k, m + 12, 0.35, d * k * 0.9); } else if (b > 7) this.n('flute', t + at * k, m, 0.4, d * k * 0.9); }
    for (const at of [0, 2]) this.n('pizz', t + at * k, bass + (at ? 7 : 0), 0.6, 0.5); if (b % 4 === 0 || L > 1) this.n('timp', t, bass > 45 ? 50 : 45, L > 1 ? 0.5 : 0.35, 1); if (L > 1) { v.forEach((m, i) => this.n('harp', t + (i + 1) * k * 0.5, m + 12, 0.4, 1)); if (b === 0) this.n('swell', t - 0.001, 0, 0.4, 2); }
  }
  // the caps go up: a call, the last line of the tune as broad as it will go, a last chord with the bells in it. Returns its length.
  finish() {
    this.on = false; if (!this.ok()) return 0; this.real = this.m.real(); const t = this.m.ctx.currentTime + 0.05, k = 60 / 84, n = (i, b, m, v, d) => this.n(i, t + b * k, m, v, d * k);
    [[0, 74], [0.33, 78], [0.67, 81]].forEach(([b, m]) => { n('tpt', b, m, 0.7, 0.32); n('horn', b, m - 12, 0.7, 0.32); }); for (const m of [62, 66, 69, 74]) n('str', 1, m, 0.7, 3); n('tpt', 1, 86, 0.85, 3); n('tpt', 1, 81, 0.6, 3); n('horn', 1, 74, 0.8, 3); n('horn', 1, 66, 0.7, 3); n('timp', 1, 50, 0.9, 1); n('crash', 1, 0, 0.7, 3); n('bigdrum', 1, 0, 0.8, 1);
    const at = 4.5; [[12, 0], [13, 4], [14, 8], [15, 12]].forEach(([b, o]) => { const [bass, ...v] = CH[b]; v.forEach(m => { n('str', at + o, m + 12, 0.6, 3.9); n('str', at + o, m, 0.55, 3.9); }); n('str', at + o, bass, 0.6, 3.9); n('timp', at + o, bass > 45 ? 50 : 45, 0.75, 1); for (const [x, m, d] of TUNE[b]) { n('tpt', at + o + x, m, 0.7, d * 0.95); n('horn', at + o + x, m - 12, 0.75, d * 0.95); n('flute', at + o + x, m + 12, 0.4, d * 0.95); n('glock', at + o + x, m + 12, 0.35, d); } });
    for (let i = 0; i < 6; i++) n('timp', at + 11 + i / 6, 45, 0.3 + i * 0.09, 0.2); n('crash', at + 12, 0, 0.75, 4); n('bigdrum', at + 12, 0, 0.8, 1); for (const m of [62, 69, 74, 78, 81]) n('horn', at + 12, m - 12, 0.6, 4); [0, 4, 7, 12, 16, 19, 24].forEach((x, i) => n('harp', at + 12 + i * 0.08, 62 + x, 0.6, 2));
    return (at + 16) * k;
  }
}
