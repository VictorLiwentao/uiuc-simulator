// The Long Lane: what you hear. The roll of the ball (one low noise that follows its speed, with a knock at every joint of the
// boards), pins that clatter, more of them the louder, the hop, the leap and the tower's bells at the end.
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const LEVEL = { pin: 15.3, crash: 6.8, strike: 5.5, some: 16.8, none: 12.4, hop: 13.8, down: 9, gutter: 12.2, leap: 10.2, board: 19, bells: 0.9, roll: -6.4 };   // dB, by method: tools/sound-check.mjs --games --level
export class LaneSound {
  constructor(sfx) { loud(this, sfx, LEVEL); this.seam = 0; this.n = 0; }
  get c() { return this.s.ctx; }
  start() {
    const c = this.c; if (!c || this.src) return; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = q; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
    this.src = c.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.loopEnd = (n - 2000) / c.sampleRate; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 200; this.g = c.createGain(); this.g.gain.value = 0; this.src.connect(this.f); this.f.connect(this.g); this.g.connect(this.s.a.mix.move || this.s.a.mix.ui); this.src.start();
  }
  stop() { const c = this.c; if (this.src) { try { this.g.gain.setTargetAtTime(0, c ? c.currentTime : 0, 0.05); this.src.stop((c ? c.currentTime : 0) + 0.3); } catch { /* it has stopped */ } this.src = null; } }
  // each frame: how fast, on the boards or not, in a gutter or not
  roll(v, on, gut, s, slow) {
    const c = this.c; if (!c) return; if (!this.src) this.start(); const k = clamp(v / 30, 0, 1.2); this.g.gain.setTargetAtTime(on ? (0.12 + 0.34 * k) * this.k : 0.0001, c.currentTime, 0.04); this.f.frequency.setTargetAtTime((gut ? 900 : 130 + 520 * k) * (0.5 + 0.5 * slow), c.currentTime, 0.05); this.src.playbackRate.setTargetAtTime((0.7 + 0.7 * k) * (0.4 + 0.6 * slow), c.currentTime, 0.05);
    const j = Math.floor(s / 4); if (on && !gut && j !== this.seam) { this.seam = j; this.s.tone(92 + 30 * k, 0, 0.07, 'sine', 0.05 + 0.05 * k, 0.002, null, 60); }
  }
  // a pin: hollow maple, two knocks close together
  pin(big) { const c = this.c; if (!c) return; this.n = (this.n + 1) % 8; const f = (big ? 330 : 760) * (0.85 + Math.random() * 0.45), g = big ? 0.12 : 0.085; this.s.tone(f, 0, 0.09, 'triangle', g, 0.001, null, f * 0.8); this.s.tone(f * 2.71, 0, 0.045, 'sine', g * 0.5, 0.001); this.s.tone(f * 1.12, 0.03 + Math.random() * 0.06, 0.07, 'triangle', g * 0.6, 0.001); this.s.noise(0, 0.05, 2400, 1400, 0.09, 'bandpass', 0.8); }
  crash(big) { this.s.noise(0, big ? 0.7 : 0.28, big ? 1500 : 2200, big ? 300 : 700, big ? 0.34 : 0.22, 'bandpass', 0.6); this.s.tone(big ? 58 : 105, 0, big ? 0.7 : 0.22, 'sine', big ? 0.3 : 0.2, 0.002, null, big ? 34 : 60); }
  strike(run, key = 67) { const L = [0, 4, 7, 12, 16, 19, 24]; for (let i = 0; i < 4; i++) this.s.tone(hz(key + L[Math.min(6, i + Math.min(3, run - 1))]), i * 0.07, 0.34, 'triangle', 0.09); this.s.bell(hz(key + 12 + Math.min(12, run * 2)), 0.12, 0.26); }
  some(n) { this.s.tone(hz(60 + n), 0, 0.14, 'triangle', 0.07); this.s.tone(hz(64 + n), 0.08, 0.2, 'triangle', 0.06); }
  none() { this.s.tone(hz(55), 0, 0.2, 'triangle', 0.08); this.s.tone(hz(50), 0.16, 0.35, 'triangle', 0.08); }
  hop() { this.s.tone(300, 0, 0.16, 'sine', 0.1, 0.004, null, 620); } down(v) { if (v > 3) { this.s.tone(120, 0, 0.16, 'sine', 0.2, 0.002, null, 62); this.s.noise(0, 0.09, 500, 260, 0.12, 'lowpass'); } }
  gutter() { this.s.tone(210, 0, 0.3, 'triangle', 0.12, 0.003, null, 90); this.s.noise(0, 0.25, 1400, 500, 0.12); }
  leap() { this.s.noise(0, 1.6, 500, 2600, 0.1, 'bandpass', 0.8); [60, 67, 72, 76, 79].forEach((m, i) => this.s.tone(hz(m), i * 0.11, 0.7, 'triangle', 0.06, 0.02)); }
  board(i) { this.s.tone(380 + i * 14, 0, 0.05, 'triangle', 0.05, 0.001); this.s.noise(0, 0.03, 1800, 1200, 0.05); }
  bells(n) { const T = [68, 66, 64, 59, 64, 66, 68, 64, 71, 76]; for (let i = 0; i < Math.min(T.length, 3 + n); i++) this.s.bell(hz(T[i]), 0.2, 0.2 + i * 0.3); }
}
