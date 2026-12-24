// The cardinals' voices, synthesized: a real cardinal's song is a few clear whistles sliding down ("cheer, cheer, cheer")
// and then quick ones sliding up ("birdie, birdie"). Each bird sings it at its own height.
import { note } from './rules.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export class BirdSound {
  constructor(fun) { this.S = fun.sfx; }
  // from its side of you: v 0..1 how near
  at(cam, x, z) {
    const S = this.S, c = S.ctx; if (!c) return null; if (!this.pan) { this.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); this.pan.connect(S.a.mix.ui); }
    const e = cam.matrixWorld.elements, dx = x - cam.position.x, dz = z - cam.position.z, l = Math.hypot(dx, dz) || 1; if (this.pan.pan) this.pan.pan.value = Math.max(-0.8, Math.min(0.8, (dx * e[0] + dz * e[2]) / l)); return this.pan;
  }
  cheer(t, k, v, to) { this.S.tone(4300 * k, t, 0.26, 'sine', v, 0.03, to, 1900 * k); this.S.tone(2150 * k, t, 0.24, 'sine', v * 0.25, 0.03, to, 950 * k); }
  birdie(t, k, v, to) { this.S.tone(2100 * k, t, 0.1, 'sine', v, 0.02, to, 3700 * k); }
  song(cam, x, z, k = 1, v = 0.05) { const to = this.at(cam, x, z); if (!to) return; for (let i = 0; i < 3; i++) this.cheer(i * 0.34, k, v, to); for (let i = 0; i < 5; i++) this.birdie(1.1 + i * 0.13, k, v * 0.8, to); }
  call(cam, x, z, k = 1, v = 0.05) { const to = this.at(cam, x, z); if (!to) return; this.cheer(0, k, v, to); this.birdie(0.3, k, v * 0.8, to); this.birdie(0.42, k, v * 0.8, to); }
  chip(cam, x, z, k = 1, v = 0.03) { const to = this.at(cam, x, z); if (to) this.S.tone(5200 * k, 0, 0.05, 'sine', v, 0.004, to, 4100 * k); }
  wings() { for (let i = 0; i < 4; i++) this.S.noise(i * 0.075, 0.07, 900, 420, 0.07, 'bandpass', 0.9); }
  feather(k) { const S = this.S, m = note(k); S.tone(hz(m), 0, 0.5, 'triangle', 0.075, 0.004); S.tone(hz(m + 12), 0.01, 0.4, 'sine', 0.04, 0.004); S.tone(hz(m + 7), 0.05, 0.36, 'sine', 0.02, 0.006); S.noise(0, 0.12, 5200, 2600, 0.025, 'bandpass', 1.2); }
  // it joins you: a warm chord opening upwards, a bell on top
  joined(big) { const S = this.S; [55, 62, 67, 71, 74, 79, 83].forEach((m, i) => { S.tone(hz(m), i * 0.075, 1.5 - i * 0.08, 'triangle', 0.06, 0.012); S.tone(hz(m + 12), i * 0.075, 0.9, 'sine', 0.022, 0.012); }); S.bell(hz(91), 0.09, 0.56); if (big) [67, 71, 74, 79, 83, 86].forEach((m, i) => S.tone(hz(m + 5), 0.95 + i * 0.09, 1.6, 'triangle', 0.055, 0.012)); }
}
