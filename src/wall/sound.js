// The wall's own music: a small string-band march that gains a part with every phrase, and the tune itself, which you
// play: each word is its next note.
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const BARS = [[48, 0], [48, 0], [53, 0], [48, 0], [48, 0], [45, 1], [50, 1], [55, 0]];   // C C F C C Am Dm G: root, minor
export class WallSound {
  constructor(sfx) { this.s = sfx; this.on = false; this.level = 0; }
  start() { const c = this.s.ctx; this.on = true; this.i = 0; this.at = c ? c.currentTime + 0.12 : 0; }
  stop() { this.on = false; }
  update(fast = 1) {
    const s = this.s, c = s.ctx; if (!this.on || !c) return; const now = c.currentTime, e = 60 / (116 * fast) / 2;   // (an eighth)
    if (!this.at || this.at < now - 0.3) this.at = now + 0.05;
    while (this.at < now + 0.16) {
      const t = this.at - now, k = this.i % 8, [root, minor] = BARS[(this.i >> 3) % 8], L = this.level, ch = [0, minor ? 3 : 4, 7, 12];
      if (k === 0 || k === 4) { s.tone(hz(root - 12 + (k ? 7 : 0)), t, 0.32, 'triangle', 0.075, 0.006); s.tone(hz(root - 12 + (k ? 7 : 0)), t, 0.12, 'sine', 0.06, 0.003); }
      if (k === 2 || k === 6) for (const n of ch.slice(0, 3)) s.tone(hz(root + 12 + n), t, 0.09, 'triangle', 0.017, 0.003);
      if (L > 0) s.tone(hz(root + 24 + ch[[0, 2, 1, 3, 2, 1, 3, 2][k]]), t, 0.13, 'triangle', 0.014, 0.002);
      if (L > 1 && k % 2 === 0) s.noise(t, 0.045, 5200, 4200, k % 4 === 2 ? 0.05 : 0.02, 'highpass');
      if (L > 2 && k % 4 === 2) s.noise(t, 0.11, 1800, 1100, 0.05, 'bandpass', 0.8);
      if (L > 3) s.tone(hz(root + 36 + ch[[3, 2, 3, 1, 3, 2, 3, 0][k]]), t, 0.1, 'sine', 0.012, 0.002);
      this.i++; this.at += e;
    }
  }
  word(m) { const s = this.s; s.tone(hz(m), 0, 0.5, 'triangle', 0.13, 0.004); s.tone(hz(m + 12), 0.01, 0.35, 'sine', 0.05, 0.004); s.bell(hz(m + 12), 0.1); }
  penny(n) { const m = 84 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)]; this.s.tone(hz(m), 0, 0.07, 'triangle', 0.05); this.s.tone(hz(m + 5), 0.045, 0.2, 'triangle', 0.055); }
  jump() { this.s.tone(300, 0, 0.12, 'triangle', 0.045, 0.003, null, 560); }
  land(v) { this.s.noise(0, 0.05, 900, 500, Math.min(0.06, 0.01 + v * 0.003), 'lowpass'); }
  fold() { this.s.noise(0, 0.09, 2600, 6200, 0.07, 'bandpass', 1.4); this.s.noise(0.05, 0.28, 900, 2200, 0.05, 'bandpass', 0.8); }
  unfold() { this.s.noise(0, 0.06, 5200, 2600, 0.04, 'bandpass', 1.4); }
  hat() { this.s.tone(190, 0, 0.3, 'sine', 0.15, 0.003, null, 720); this.s.tone(380, 0.02, 0.22, 'triangle', 0.05, 0.003, null, 1100); }
  bird() { this.s.tone(520, 0, 0.09, 'triangle', 0.07, 0.004, null, 380); this.s.tone(560, 0.1, 0.12, 'triangle', 0.06, 0.004, null, 400); for (let i = 0; i < 4; i++) this.s.noise(0.05 + i * 0.07, 0.05, 1400, 900, 0.05); }
  ouch() { this.bird(); this.s.tone(220, 0, 0.2, 'square', 0.03, 0.003, null, 120); }
  crumble() { this.s.noise(0, 0.3, 1200, 400, 0.05, 'bandpass', 0.7); }
  gust() { this.s.noise(0, 3.2, 400, 1400, 0.11, 'bandpass', 0.6); this.s.bell(hz(96), 0.12, 0); }        // (the bell at the end of a typewriter's line)
  back() { this.s.noise(0, 0.5, 2400, 700, 0.05, 'bandpass', 1); this.s.tone(330, 0, 0.35, 'triangle', 0.05, 0.004, null, 160); }
}
