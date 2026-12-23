// The small sounds of things up there. (The music is the 'space' mood of audio/score.js: more players with every piece of glass.)
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export class PlanetSound {
  constructor(sfx) { this.s = sfx; }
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
