// Break the Ice: what you hear. The crack of the stick, ice that rings (each piece in a row a note higher), the thud of the glass, the
// siren and the horn, the Zamboni, the organ between the periods, and old 31, who grumbles.
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9];
export const LEVEL = { shot: 14.1, break: 8.1, crack: 15.6, miss: 17.4, horn: 14.1, tick: 25.5, wind: 18.7, goal: 15.3, snap: 19.7, grump: 18.5, splat: 16, clang: 13.8, honk: 16.2, boing: 15.3, organ: 11.3, dizzy: 12 };   // dB, by method: tools/sound-check.mjs --games --level
export class RinkSound {
  constructor(sfx) { loud(this, sfx, LEVEL); this.w = 0; } get c() { return this.s.ctx; }
  shot(heavy) { this.s.noise(0, heavy ? 0.12 : 0.06, 2600, 900, heavy ? 0.42 : 0.26, 'bandpass', 0.8); this.s.tone(heavy ? 130 : 210, 0, heavy ? 0.2 : 0.08, 'triangle', heavy ? 0.3 : 0.18, 0.001, null, heavy ? 60 : 120); this.s.noise(0.02, heavy ? 0.5 : 0.25, 700, 2600, heavy ? 0.12 : 0.06, 'bandpass', 1); }
  break(run, big) { const i = Math.min(17, run), m = 72 + PENTA[i % 5] + 12 * Math.floor(i / 5); this.s.noise(0, big ? 0.9 : 0.28, 6500, 2600, big ? 0.34 : 0.2, 'highpass', 0.7); this.s.noise(0, 0.05, 1500, 700, 0.24, 'bandpass', 0.7); for (let j = 0; j < (big ? 12 : 4); j++) this.s.tone(hz(m) * [1, 1.5, 2.01, 2.76][j % 4] * (1 + Math.random() * 0.02), j * 0.028 + Math.random() * 0.02, 0.22 + Math.random() * 0.25, 'sine', big ? 0.07 : 0.055, 0.001); if (big) this.s.tone(70, 0, 0.8, 'sine', 0.34, 0.002, null, 32); }
  crack(left) { this.s.noise(0, 0.12, 3800, 1200, 0.3, 'bandpass', 0.8); this.s.tone(300 + (1 - left) * 420, 0, 0.16, 'triangle', 0.14, 0.001, null, 180); }
  miss() { this.s.tone(150, 0, 0.2, 'triangle', 0.14, 0.002, null, 80); this.s.noise(0, 0.16, 520, 240, 0.2, 'lowpass'); this.s.tone(236, 0.01, 0.3, 'sine', 0.05, 0.004, null, 220); } tick(n) { this.s.tone(n < 3 ? 1180 : 880, 0, 0.07, 'square', 0.04, 0.002); }
  wind(q) { const k = Math.floor(q * 8); if (k > this.w) this.s.tone(180 + k * 42, 0, 0.05, 'triangle', 0.05, 0.002); if (q >= 1 && this.w < 8) this.s.tone(1100, 0, 0.12, 'square', 0.04, 0.002); this.w = k; }
  horn(sec = 1.4) { for (const [f, g] of [[147, 0.16], [196, 0.09], [294, 0.05]]) this.s.tone(f, 0, sec, 'sawtooth', g, 0.02); }
  // a goal: the ping of the net, the horn, and a siren over it
  goal(big) { this.s.tone(hz(84), 0, 0.12, 'triangle', 0.1, 0.001); for (const [f, g] of [[185, 0.12], [233, 0.08], [277, 0.06]]) this.s.tone(f, 0.03, big ? 1.1 : 0.55, 'sawtooth', g, 0.015); for (let i = 0; i < (big ? 4 : 2); i++) this.s.tone(740, 0.05 + i * 0.26, 0.24, 'square', 0.022, 0.02, null, i % 2 ? 660 : 880); }
  snap() { this.s.noise(0, 0.05, 1500, 500, 0.4, 'lowpass'); this.s.tone(120, 0, 0.12, 'triangle', 0.24, 0.001, null, 70); this.s.tone(420, 0.06, 0.1, 'square', 0.03, 0.002, null, 300); }
  // old 31's voice: short, low and offended. k: 0 a grunt, 1 a yelp, 2 a laugh
  grump(k = 0) { const N = k === 2 ? [150, 170, 150, 130] : k === 1 ? [260, 340] : [120, 96]; N.forEach((f, i) => { this.s.tone(f, i * 0.13, 0.12, 'sawtooth', 0.09, 0.01, null, f * (k === 1 ? 1.35 : 0.8)); this.s.tone(f * 2.4, i * 0.13, 0.1, 'triangle', 0.05, 0.01, null, f * 2); }); }
  splat() { this.s.noise(0, 0.22, 900, 260, 0.45, 'lowpass'); this.s.noise(0.03, 0.4, 2400, 700, 0.12, 'bandpass', 0.6); this.s.tone(110, 0, 0.18, 'sine', 0.2, 0.002, null, 60); }
  clang(n = 1) { for (const [f, g] of [[523 + n * 60, 0.12], [1310 + n * 90, 0.06], [2210, 0.04]]) this.s.tone(f, 0, 0.5, 'triangle', g, 0.001); this.s.noise(0, 0.05, 3000, 1800, 0.2, 'bandpass', 1); }
  honk(n = 2) { for (let i = 0; i < n; i++) for (const [f, g] of [[233, 0.13], [294, 0.08]]) this.s.tone(f, i * 0.3, 0.22, 'sawtooth', g, 0.01); }
  boing() { this.s.tone(170, 0, 0.18, 'sine', 0.14, 0.003, null, 420); } dizzy() { for (let i = 0; i < 6; i++) this.s.tone(1500 + (i % 3) * 340, i * 0.09, 0.14, 'sine', 0.05, 0.004); this.s.tone(98, 0, 0.3, 'sine', 0.3, 0.001, null, 50); }
  // the organ: up the steps at the start of a period, a turn when he falls apart (our own little tunes)
  organ(k = 0) { const T = k ? [[72, 0, 0.12], [76, 0.13, 0.12], [79, 0.26, 0.12], [84, 0.39, 0.16], [79, 0.56, 0.1], [84, 0.68, 0.5]] : [[60, 0, 0.16], [64, 0.18, 0.16], [67, 0.36, 0.16], [71, 0.54, 0.16], [72, 0.72, 0.5]]; for (const [m, at, d] of T) for (const [r, g] of [[1, 0.09], [2, 0.05], [3, 0.03], [0.5, 0.05]]) this.s.tone(hz(m) * r, at, d, 'sine', g, 0.012); }
}
