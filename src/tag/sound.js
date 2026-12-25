// Quad Tag: what you hear. A hand that slaps into yours (one note higher for everyone in the chain), the crack of the whip, the
// deep woomph of the pile and a xylophone that climbs as they go in one by one, shoes that squeak, somebody giggling in the leaves.
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9], up = (i) => PENTA[i % 5] + 12 * Math.floor(i / 5), R = Math.random;
export const LEVEL = { take: 15, whip: 17.5, dive: 14, miss: 14, into: 11.5, bank: 8, everybody: 11.5, snap: 16, horn: 17.5, denied: 13.5, step: 21, giggle: 16, puff: 19, vault: 13.5, plough: 10, out: 13.5, tick: 21, taunt: 15, bell: 0.5 };   // dB, by method: tools/sound-check.mjs --games --level
export class TagSound {
  constructor(sfx) { loud(this, sfx, LEVEL); }
  take(n) { const m = 67 + up(Math.min(9, n - 1)); this.s.noise(0, 0.05, 1800, 900, 0.3, 'bandpass', 0.8); this.s.tone(190, 0, 0.08, 'triangle', 0.2, 0.001, null, 110); this.s.tone(hz(m), 0.02, 0.26, 'triangle', 0.13, 0.003); this.s.tone(hz(m + 7), 0.08, 0.24, 'triangle', 0.09, 0.003); }
  whip() { this.s.noise(0, 0.16, 900, 5200, 0.2, 'bandpass', 1.6); this.s.noise(0.15, 0.05, 5200, 2600, 0.42, 'highpass', 0.8); this.s.tone(1500, 0.15, 0.16, 'square', 0.09, 0.001, null, 300); this.s.tone(hz(79), 0.2, 0.3, 'triangle', 0.14, 0.003); this.s.tone(hz(84), 0.28, 0.34, 'triangle', 0.14, 0.003); }
  dive() { this.s.noise(0, 0.3, 500, 1900, 0.18, 'bandpass', 0.9); this.s.tone(260, 0, 0.22, 'sine', 0.12, 0.004, null, 620); }
  miss() { this.s.noise(0, 0.34, 1100, 320, 0.24, 'lowpass', 0.8); this.s.tone(150, 0, 0.16, 'sine', 0.2, 0.002, null, 70); this.s.tone(520, 0.1, 0.34, 'triangle', 0.07, 0.01, null, 170); }
  // the k-th of n into the pile
  into(k) { const m = 72 + up(k); this.crunch(0.2, 0.18); this.s.tone(120, 0, 0.12, 'sine', 0.22, 0.002, null, 60); this.s.tone(hz(m), 0.01, 0.3, 'triangle', 0.15, 0.002); this.s.tone(hz(m + 12), 0.01, 0.16, 'sine', 0.08, 0.002); this.s.tone(hz(m) * 3.9, 0.01, 0.06, 'sine', 0.04, 0.001); }
  crunch(g, d) { for (let i = 0; i < 3; i++) this.s.noise(i * 0.03, d, 2200 + R() * 1500, 700 + R() * 400, g, 'bandpass', 0.6); }
  bank(n) { this.s.tone(95, 0, 0.5, 'sine', 0.34, 0.004, null, 38); this.s.noise(0, 0.5 + n * 0.04, 2600, 420, 0.26, 'lowpass', 0.6); this.crunch(0.14, 0.3); }
  everybody() { [0, 4, 7, 12, 16, 19].forEach((d, i) => { this.s.tone(hz(67 + d), i * 0.075, 0.3, 'triangle', 0.12); this.s.tone(hz(67 + d), i * 0.075, 0.24, 'square', 0.03); }); for (const d of [12, 16, 19]) this.s.tone(hz(67 + d), 0.46, 1.1, 'triangle', 0.08, 0.02); }
  snap() { this.s.noise(0, 0.05, 3800, 1600, 0.4, 'bandpass', 0.8); this.s.tone(700, 0, 0.4, 'sawtooth', 0.09, 0.002, null, 120); this.s.tone(330, 0.16, 0.5, 'triangle', 0.1, 0.01, null, 196); }
  horn() { for (const [t, d] of [[0, 0.14], [0.18, 0.4]]) for (const [f, g] of [[311, 0.09], [392, 0.07]]) this.s.tone(f, t, d, 'sawtooth', g, 0.01); }
  denied() { [0, 5, 9, 12].forEach((d, i) => { this.s.tone(hz(72 + d), i * 0.06, 0.3, 'square', 0.06); this.s.tone(hz(60 + d), i * 0.06, 0.3, 'triangle', 0.1); }); this.s.tone(120, 0, 0.14, 'sine', 0.2, 0.002, null, 60); this.s.noise(0, 0.07, 1500, 700, 0.16, 'bandpass', 0.8); }
  step() { this.s.tone(980, 0, 0.07, 'sawtooth', 0.05, 0.002, null, 1500); this.s.tone(1250, 0.08, 0.08, 'sawtooth', 0.05, 0.002, null, 820); }
  giggle() { const f = 560 + R() * 160; for (let i = 0; i < 5; i++) this.s.tone(f * (1.25 - i * 0.05), i * 0.085, 0.06, 'triangle', 0.08, 0.006, null, f * (1.05 - i * 0.05)); }
  puff() { for (const t of [0, 0.32]) { this.s.noise(t, 0.16, 900, 1700, 0.12, 'bandpass', 1); this.s.noise(t + 0.16, 0.14, 1500, 700, 0.1, 'bandpass', 1); } }
  vault() { this.s.tone(330, 0, 0.18, 'sine', 0.13, 0.004, null, 720); this.s.noise(0.02, 0.06, 1200, 700, 0.12, 'bandpass', 1); }
  plough() { this.crunch(0.22, 0.3); this.s.tone(110, 0, 0.2, 'sine', 0.16, 0.003, null, 60); }
  out() { this.crunch(0.12, 0.16); this.s.tone(300 + R() * 80, 0.02, 0.16, 'sine', 0.1, 0.004, null, 640); }
  tick(n) { this.s.tone(n <= 3 ? 1180 : 880, 0, 0.07, 'square', 0.05, 0.002); }
  taunt() { this.s.tone(hz(79), 0, 0.12, 'triangle', 0.07, 0.004); this.s.tone(hz(76), 0.14, 0.12, 'triangle', 0.07, 0.004); this.s.tone(hz(81), 0.28, 0.14, 'triangle', 0.07, 0.004); this.s.tone(hz(79), 0.44, 0.2, 'triangle', 0.07, 0.004); }
  bell() { this.s.bell(392, 0.5, 0); this.s.bell(784, 0.3, 0.02); this.s.bell(311, 0.4, 0.7); }
}
