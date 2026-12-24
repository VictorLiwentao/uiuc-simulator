// Break the Ice: what you hear. The crack of the stick, ice that rings and tinkles (each piece in a row a note higher), the horn.
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9];
export const LEVEL = { shot: 13.5, break: 7.4, crack: 15.5, miss: 19, clear: 16.3, horn: 13, tick: 23.6, wind: 17.6 };   // dB, by method: tools/sound-check.mjs --games --level
export class RinkSound {
  constructor(sfx) { loud(this, sfx, LEVEL); this.w = 0; } get c() { return this.s.ctx; }
  shot(heavy) { this.s.noise(0, heavy ? 0.12 : 0.06, 2600, 900, heavy ? 0.42 : 0.26, 'bandpass', 0.8); this.s.tone(heavy ? 130 : 210, 0, heavy ? 0.2 : 0.08, 'triangle', heavy ? 0.3 : 0.18, 0.001, null, heavy ? 60 : 120); this.s.noise(0.02, heavy ? 0.5 : 0.25, 700, 2600, heavy ? 0.12 : 0.06, 'bandpass', 1); }
  break(run, big) { const i = Math.min(17, run), m = 72 + PENTA[i % 5] + 12 * Math.floor(i / 5); this.s.noise(0, big ? 0.9 : 0.28, 6500, 2600, big ? 0.34 : 0.2, 'highpass', 0.7); this.s.noise(0, 0.05, 1500, 700, 0.24, 'bandpass', 0.7); for (let j = 0; j < (big ? 12 : 4); j++) this.s.tone(hz(m) * [1, 1.5, 2.01, 2.76][j % 4] * (1 + Math.random() * 0.02), j * 0.028 + Math.random() * 0.02, 0.22 + Math.random() * 0.25, 'sine', big ? 0.07 : 0.055, 0.001); if (big) this.s.tone(70, 0, 0.8, 'sine', 0.34, 0.002, null, 32); }
  crack(hp) { this.s.noise(0, 0.12, 3800, 1200, 0.3, 'bandpass', 0.8); this.s.tone(300 + (16 - hp) * 34, 0, 0.16, 'triangle', 0.14, 0.001, null, 180); }
  miss() { this.s.tone(170, 0, 0.12, 'triangle', 0.12, 0.002, null, 90); this.s.noise(0, 0.1, 500, 220, 0.16, 'lowpass'); } tick(n) { this.s.tone(n < 4 ? 1180 : 880, 0, 0.07, 'square', 0.04, 0.002); }
  wind(q) { const k = Math.floor(q * 8); if (k > this.w) this.s.tone(180 + k * 42, 0, 0.05, 'triangle', 0.05, 0.002); if (q >= 1 && this.w < 8) this.s.tone(1100, 0, 0.12, 'square', 0.04, 0.002); this.w = k; }
  clear(n) { [0, 4, 7, 12].forEach((d, i) => this.s.tone(hz(67 + (n % 5) * 1 + d), i * 0.06, 0.26, 'triangle', 0.1)); } horn() { for (const [f, g] of [[147, 0.16], [196, 0.09], [294, 0.05]]) this.s.tone(f, 0, 1.4, 'sawtooth', g, 0.02); }
}
