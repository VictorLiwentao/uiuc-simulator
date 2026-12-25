// The small things to do on campus: what you hear. How loud each is over the music of the campus: LEVEL (../fun/loud.js;
// `node tools/sound-check.mjs --games --only play` measures them).
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9], up = (i) => PENTA[i % 5] + 12 * Math.floor(i / 5), R = Math.random;
export const LEVEL = { leaves: 8.1, rail: 15.9, along: 12.9, off: 16.8, spring: 11, pop: 17.2, land: 12.2, five: 15.5, honk: 18.8, fling: 19.1, caught: 18.9, catch: 15.2, hey: 14.3, count: 11.5, win: 10.6, beaten: 11.5, gust: 13.4, page: 16.2, chatter: 16.8, squeak: 19.5, peep: 12, burst: 7, flock: 12.4, star: 1.3 };   // dB, by method
export class PlaySound {
  constructor(sfx) { loud(this, sfx, LEVEL); }
  // leaves, rails, slacklines, the board
  leaves(big) { const s = this.s; s.noise(0, 0.5, 2600, 5200, big ? 0.17 : 0.11, 'bandpass', 0.7); s.noise(0.05, 0.7, 5200, 3000, 0.05, 'highpass'); for (let i = 0; i < 5; i++) s.noise(0.06 + i * 0.07 + R() * 0.04, 0.05, 3400, 6000, 0.05, 'bandpass', 2.5); s.tone(big ? 95 : 130, 0, 0.16, 'sine', 0.08, 0.002, null, 60); }
  rail(rack) { this.s.noise(0, 0.12, 2600, 1400, 0.09, 'bandpass', 1.4); this.s.tone(rack ? 1870 : 240, 0, 0.12, 'triangle', 0.05); }
  along(n, rack) { const s = this.s, m = 72 + up(Math.min(n, 14)); if (rack) { s.tone(hz(m), 0, 0.34, 'triangle', 0.055, 0.002); s.tone(hz(m + 24), 0, 0.12, 'sine', 0.018, 0.001); } else s.tone(hz(m - 12), 0, 0.2, 'triangle', 0.08, 0.004); s.noise(0, 0.13, rack ? 5200 : 2200, rack ? 4300 : 1500, 0.028, 'bandpass', 1); }
  off() { this.s.tone(520, 0, 0.16, 'triangle', 0.05, 0.004, null, 980); }
  spring(n) { this.s.tone(150 + n * 40, 0, 0.32, 'sine', 0.13, 0.004, null, 420 + n * 120); this.s.tone(300 + n * 80, 0.02, 0.2, 'triangle', 0.04, 0.004, null, 800); }
  pop(dur) { this.s.noise(0, 0.05, 1800, 900, 0.12, 'bandpass', 1.2); this.s.tone(190, 0, 0.09, 'triangle', 0.09, 0.002, null, 120); this.s.noise(0.05, dur * 0.8, 700, 2400, 0.045, 'bandpass', 1.6); }
  land() { this.s.tone(120, 0, 0.12, 'sine', 0.12, 0.002, null, 70); this.s.noise(0, 0.08, 900, 500, 0.07, 'lowpass'); }
  // people, geese, the frisbee
  five() { this.s.noise(0, 0.05, 1500, 2600, 0.34, 'bandpass', 0.8); this.s.noise(0.004, 0.12, 900, 700, 0.12, 'bandpass', 0.9); this.s.tone(1318, 0.05, 0.16, 'triangle', 0.05); this.s.tone(1760, 0.11, 0.26, 'triangle', 0.05); }
  honk() { for (let i = 0; i < 6; i++) { const t = i * 0.13 + R() * 0.1, b = 380 + R() * 120, l = 0.13 + R() * 0.1; this.s.tone(b, t, l, 'sawtooth', 0.035, 0.01, null, b * 0.78); this.s.tone(b * 2.02, t, l * 0.9, 'square', 0.012, 0.01, null, b * 1.6); this.s.noise(t, 0.3, 500, 900, 0.03, 'bandpass', 0.8); } }
  fling(dur) { this.s.noise(0, 0.22, 700, 2200, 0.09, 'bandpass', 1.1); this.s.noise(0.1, dur * 0.8, 1500, 1100, 0.018, 'bandpass', 2.5); }
  caught() { this.s.noise(0, 0.05, 1100, 700, 0.13, 'bandpass', 0.9); this.s.tone(420, 0, 0.09, 'triangle', 0.05); }
  catch(n, air) { const f = 523 * Math.pow(2, PENTA[n % 5 === 0 ? 4 : (n - 1) % 5] / 12) * (n > 5 ? 2 : 1); this.s.noise(0, 0.05, 1300, 800, 0.16, 'bandpass', 0.9); this.s.tone(f, 0.02, 0.2, 'triangle', 0.09); this.s.tone(f * 1.5, 0.09, 0.26, 'triangle', 0.06); if (air) this.s.tone(f * 2, 0.16, 0.3, 'triangle', 0.05); }
  // up in the air: balloons that burst, each bunch a note further up; geese that call as you fly with them
  burst(n, gold) { const s = this.s, m = 72 + up(n); for (let i = 0; i < 6; i++) { const t = i * 0.028 + R() * 0.02; s.noise(t, 0.045, 2600 - i * 180, 900, 0.16, 'bandpass', 0.9); s.tone(420 - i * 24, t, 0.05, 'triangle', 0.07, 0.001, null, 150); } s.tone(hz(m), 0.03, 0.5, 'triangle', 0.07, 0.003); s.tone(hz(m + 12), 0.05, 0.4, 'sine', 0.03, 0.003); if (gold) [0, 4, 7, 12, 16].forEach((k, i) => { s.bell(hz(m + k), 0.07, 0.14 + i * 0.07); s.tone(hz(m + k), 0.14 + i * 0.07, 0.5, 'triangle', 0.05, 0.004); }); }
  flock(n) { const s = this.s; for (let i = 0; i < 2 + Math.min(4, n); i++) { const t = i * 0.17 + R() * 0.08, b = 400 + R() * 130; s.tone(b, t, 0.16, 'sawtooth', 0.03, 0.012, null, b * 0.76); s.tone(b * 2.02, t, 0.14, 'square', 0.01, 0.012, null, b * 1.6); } const m = 67 + up(n); s.tone(hz(m), 0, 0.7, 'triangle', 0.06, 0.02); s.tone(hz(m + 7), 0.04, 0.6, 'sine', 0.035, 0.02); }
  star(n) { [84, 88, 91, 96].slice(0, 2 + n).forEach((m, i) => { this.s.bell(hz(m), 0.09, 0.4 + i * 0.09); this.s.tone(hz(m), 0.4 + i * 0.09, 0.4, 'triangle', 0.04); }); }
  // the chance encounters
  hey() { this.s.tone(hz(79), 0, 0.12, 'triangle', 0.07); this.s.tone(hz(86), 0.07, 0.2, 'triangle', 0.07); }
  count(go) { this.s.tone(go ? 1318 : 659, 0, go ? 0.5 : 0.18, 'square', 0.04); this.s.tone(go ? 659 : 330, 0, go ? 0.5 : 0.18, 'sine', 0.06); }
  win() { [72, 76, 79, 84].forEach((m, i) => { this.s.tone(hz(m), i * 0.08, 0.3, 'triangle', 0.08); this.s.tone(hz(m - 12), i * 0.08, 0.24, 'sine', 0.05); }); this.s.tone(hz(88), 0.32, 0.5, 'triangle', 0.06); }
  beaten() { this.s.noise(0, 0.5, 2600, 5200, 0.12, 'bandpass', 0.7); this.s.tone(hz(67), 0.05, 0.2, 'triangle', 0.07); this.s.tone(hz(64), 0.22, 0.34, 'triangle', 0.07); }
  gust() { this.s.noise(0, 1.6, 300, 900, 0.12, 'bandpass', 0.6); this.s.noise(0.2, 1.1, 2200, 4200, 0.03, 'bandpass', 0.8); }
  page(n) { const m = [67, 69, 72, 74, 76, 79, 84][n - 1] || 84; this.s.noise(0, 0.07, 3200, 5200, 0.12, 'bandpass', 1.2); this.s.tone(hz(m), 0, 0.26, 'triangle', 0.08); this.s.tone(hz(m + 12), 0.03, 0.2, 'sine', 0.03); }
  chatter() { for (let i = 0; i < 5; i++) this.s.tone(1900 + R() * 900, i * 0.07, 0.05, 'square', 0.02, 0.003, null, 1400); }
  peep(n) { for (let i = 0; i < n; i++) { const f = 2500 + R() * 700, t = i * 0.13 + R() * 0.05; this.s.tone(f, t, 0.09, 'sine', 0.05, 0.006, null, f * 1.35); this.s.tone(f * 2, t, 0.05, 'sine', 0.012, 0.006, null, f * 2.5); } }
  squeak() { this.s.tone(2100, 0, 0.09, 'square', 0.03, 0.003, null, 3000); this.s.tone(1500, 0.1, 0.12, 'square', 0.025, 0.003, null, 900); }
}
