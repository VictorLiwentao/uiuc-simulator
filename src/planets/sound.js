// What you hear up there: a slow glassy round that gains a voice with every piece of glass, and the small sounds of things.
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const BARS = [[50, 0], [57, 0], [59, 1], [55, 0], [50, 0], [55, 0], [52, 1], [57, 0]];   // D A Bm G D G Em A
export class PlanetSound {
  constructor(sfx) { this.s = sfx; this.on = false; }
  start() { const c = this.s.ctx; this.on = true; this.i = 0; this.at = c ? c.currentTime + 0.3 : 0; }
  stop() { this.on = false; }
  update(L) {
    const s = this.s, c = s.ctx; if (!this.on || !c) return; const now = c.currentTime, e = 60 / 104 / 2; if (!this.at || this.at < now - 0.3) this.at = now + 0.05;
    while (this.at < now + 0.16) {
      const t = this.at - now, k = this.i % 8, bar = (this.i >> 3) % 8, [r, mi] = BARS[bar], ch = [0, mi ? 3 : 4, 7, 12, mi ? 15 : 16];
      if (k === 0) { s.tone(hz(r - 12), t, 2.1, 'sine', 0.09, 0.02); s.tone(hz(r), t, 2.1, 'triangle', 0.02, 0.25); s.tone(hz(r + ch[1]), t, 2.1, 'triangle', 0.013, 0.35); s.tone(hz(r + 7), t, 2.1, 'triangle', 0.013, 0.35); }
      const n = r + 24 + ch[[0, 2, 3, 4, 3, 2, 1, 2][k]]; s.tone(hz(n), t, 0.7, 'sine', 0.02, 0.004); s.tone(hz(n + 12), t, 0.25, 'sine', 0.005, 0.003);
      if (L > 0 && (k === 0 || k === 3 || k === 6)) s.tone(hz(r - 12 + (k === 3 ? 7 : k === 6 ? 12 : 0)), t, 0.3, 'triangle', 0.05, 0.006);
      if (L > 1) s.noise(t, 0.04, 6500, 5000, k % 2 ? 0.01 : 0.02, 'highpass'); if (L > 1 && k === 4) s.noise(t, 0.12, 1900, 1200, 0.035, 'bandpass', 0.8);
      if (L > 2 && k % 2 === 0) s.tone(hz(r + 36 + ch[[3, 2, 4, 3][k / 2]]), t, 0.5, 'triangle', 0.014, 0.01);
      this.i++; this.at += e;
    }
  }
  leaf(n) { const m = 74 + PENTA[Math.min(10, n)]; this.s.tone(hz(m), 0, 0.3, 'sine', 0.07, 0.003); this.s.tone(hz(m + 12), 0.03, 0.35, 'sine', 0.035, 0.003); }
  slip() { this.s.tone(900, 0, 0.12, 'triangle', 0.06, 0.003, null, 1700); this.s.tone(1500, 0.1, 0.1, 'triangle', 0.05, 0.003, null, 900); this.s.noise(0, 0.2, 1500, 3500, 0.05); }
  piece(n) { [0, 4, 7, 12, 16].forEach((k, i) => { this.s.bell(hz(74 + k + (n - 1) * 2), 0.13, i * 0.07); }); }
  plate(n) { this.s.tone(90, 0, 0.3, 'sine', 0.22, 0.002, null, 45); this.s.noise(0, 0.12, 700, 250, 0.16, 'lowpass'); this.s.bell(hz(62 + [0, 4, 7, 12][n - 1]), 0.2, 0.08); }
  ready() { for (let i = 0; i < 14; i++) this.s.noise(0.5 + i * 0.05, 0.05, 260, 180, 0.03 + i * 0.008, 'lowpass'); this.s.bell(hz(74), 0.16, 0.5); this.s.bell(hz(78), 0.16, 0.75); this.s.bell(hz(81), 0.2, 1.0); }
  drum() { this.s.tone(120, 0, 0.9, 'sine', 0.42, 0.002, null, 42); this.s.noise(0, 0.09, 900, 200, 0.3, 'lowpass'); this.s.noise(0.05, 0.9, 500, 2600, 0.05, 'bandpass', 0.8); }
  dull() { this.s.tone(80, 0, 0.12, 'sine', 0.2, 0.002, null, 50); this.s.noise(0, 0.05, 500, 200, 0.12, 'lowpass'); }
  bonk() { this.s.tone(210, 0, 0.16, 'triangle', 0.18, 0.002, null, 90); this.s.noise(0, 0.07, 1400, 500, 0.16, 'bandpass', 1); }
  hop() { this.s.tone(260, 0, 0.2, 'triangle', 0.12, 0.002, null, 620); this.s.noise(0, 0.05, 1200, 600, 0.1); }
  fly(on) { if (on) this.s.noise(0, 2.2, 300, 1500, 0.09, 'bandpass', 0.7); else this.s.noise(0, 0.5, 1200, 300, 0.07, 'bandpass', 0.8); }
  back() { this.s.noise(0, 0.5, 2400, 700, 0.06, 'bandpass', 1); this.s.tone(330, 0, 0.35, 'triangle', 0.06, 0.004, null, 660); }
  world() { this.s.tone(hz(62), 0, 0.9, 'triangle', 0.035, 0.05); this.s.tone(hz(69), 0.1, 0.9, 'triangle', 0.03, 0.05); this.s.bell(hz(86), 0.06, 0.2); }
  step(kind, v) { const k = Math.min(1, v / 7) * 0.05 + 0.02; if (kind === 'grass') this.s.noise(0, 0.07, 1500, 900, k * 0.8, 'bandpass', 0.7); else if (kind === 'plastic') this.s.tone(180, 0, 0.05, 'triangle', k, 0.002, null, 120); else { this.s.noise(0, 0.035, 1100, 600, k * 1.3, 'bandpass', 0.9); this.s.noise(0.015, 0.03, 3200, 2400, k * 0.4, 'highpass'); } }
}
