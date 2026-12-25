// High Tide: what you hear. A stretch that climbs in pitch as you pull, the leap, a note for every hold you catch (higher as you
// go, higher as you flow), stone, spring, splash, the ducks, and the water behind you, louder the nearer it is.
import { loud } from '../fun/loud.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), PENTA = [0, 2, 4, 7, 9], clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const LEVEL = { leap: 17.6, catch: 16.7, spring: 10.2, whoosh: 10.6, crumble: 15.2, splash: 10.6, quack: 24.6, nut: 20.8, bell: 0.5, pull: 24.4, water: 5.2 };   // dB, by method: tools/sound-check.mjs --games --level
export class TideSound {
  constructor(sfx) { loud(this, sfx, LEVEL); this.q = 0; this.src = null; } get c() { return this.s.ctx; }
  start() { const c = this.c; if (!c || this.src) return; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * 0.95 + (Math.random() * 2 - 1) * 0.1; d[i] = q; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); } this.src = c.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.loopEnd = (n - 2000) / c.sampleRate; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 420; this.g = c.createGain(); this.g.gain.value = 0; this.src.connect(this.f); this.f.connect(this.g); this.g.connect(this.s.a.mix.move || this.s.a.mix.ui); this.src.start(); }
  stop() { const c = this.c; if (this.src) { try { this.g.gain.setTargetAtTime(0, c.currentTime, 0.05); this.src.stop(c.currentTime + 0.3); } catch { /* it has stopped */ } this.src = null; } }
  water(near) { const c = this.c; if (!c) return; if (!this.src) this.start(); const k = clamp(1 - near / 14, 0, 1); this.g.gain.setTargetAtTime((0.05 + 0.4 * k * k) * this.k, c.currentTime, 0.1); this.f.frequency.setTargetAtTime(280 + 700 * k, c.currentTime, 0.1); }
  pull(q) { const k = Math.floor(q * 9); if (k !== this.q) { if (k > this.q) this.s.tone(150 + k * 34, 0, 0.06, 'triangle', 0.05, 0.002, null, 170 + k * 38); this.q = k; } }
  leap(two, q) { this.q = 0; this.s.noise(0, 0.32, 500 + 500 * q, 1900, 0.16, 'bandpass', 0.9); this.s.tone(two ? 420 : 240, 0, 0.22, 'sine', 0.13, 0.004, null, (two ? 980 : 560) + 200 * q); }
  catch(y, flow) { const i = Math.floor(clamp(y / 100, 0, 1) * 9) + Math.min(5, flow >> 1), m = 57 + PENTA[i % 5] + 12 * Math.floor(i / 5); this.s.noise(0, 0.06, 1500, 700, 0.2, 'lowpass', 1); this.s.tone(120, 0, 0.09, 'sine', 0.22, 0.001, null, 70); this.s.tone(hz(m), 0.015, 0.36, 'triangle', 0.12, 0.003); this.s.tone(hz(m + 12), 0.015, 0.26, 'sine', 0.05, 0.003); if (flow > 2) this.s.tone(hz(m + 7), 0.07, 0.3, 'triangle', 0.07, 0.003); }
  spring() { this.s.tone(130, 0, 0.5, 'sine', 0.3, 0.003, null, 620); this.s.tone(260, 0.02, 0.4, 'triangle', 0.1, 0.003, null, 1200); this.s.noise(0, 0.6, 500, 2600, 0.12, 'bandpass', 0.8); }
  // up a slide: rushing water that climbs, and a yell of a whistle at the end of it
  whoosh() { this.s.noise(0, 1.05, 420, 3200, 0.34, 'bandpass', 0.8); this.s.noise(0.05, 0.9, 1200, 5200, 0.12, 'highpass', 0.7); this.s.tone(196, 0, 0.95, 'sine', 0.13, 0.02, null, 988); this.s.tone(294, 0.04, 0.9, 'triangle', 0.06, 0.02, null, 1480); }
  crumble() { for (let i = 0; i < 5; i++) this.s.noise(i * 0.05, 0.12, 900 - i * 90, 300, 0.2, 'bandpass', 0.8); this.s.tone(90, 0, 0.3, 'sine', 0.2, 0.003, null, 45); }
  splash() { this.s.noise(0, 0.9, 2600, 380, 0.4, 'lowpass', 0.7); this.s.tone(95, 0, 0.35, 'sine', 0.3, 0.003, null, 45); this.quack(0.35); this.s.noise(0.25, 0.7, 500, 2400, 0.14, 'bandpass', 0.8); }
  quack(t = 0) { for (const d of [0, 0.16]) { this.s.tone(520, t + d, 0.12, 'sawtooth', 0.06, 0.005, null, 330); this.s.tone(1040, t + d, 0.1, 'square', 0.02, 0.005, null, 640); } }
  nut(i) { this.s.tone(hz(76 + PENTA[i % 5]), 0, 0.12, 'triangle', 0.09, 0.002); this.s.tone(hz(83 + PENTA[i % 5]), 0.06, 0.2, 'triangle', 0.09, 0.002); }
  bell() { this.s.bell(440, 0.5, 0); this.s.bell(880, 0.35, 0.02); this.s.bell(1318, 0.25, 0.04); for (let i = 0; i < 3; i++) this.s.bell(554 + i * 105, 0.22, 0.6 + i * 0.28); }
}
