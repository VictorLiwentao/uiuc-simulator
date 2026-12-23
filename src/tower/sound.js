// What the bell tower's game sounds like. There is no tune in the background but yours: every piece rings the bell it lands
// under, a full row is played from left to right, and the last rows you filled go round softly underneath, a bar each
// (a wide casting is a long note). A line of the song that is finished is played once through, in time.
import { BELLS, BASS, SONGS } from './songs.js';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class TowerSound {
  constructor(sfx) { this.s = sfx; this.on = false; this.bars = []; }
  start() { this.on = true; this.bars = []; this.i = 0; this.at = 0; this.quiet = 0; }
  stop() { this.on = false; }
  now() { const c = this.s.ctx; return c ? c.currentTime : 0; }
  ring(c, gain, when = 0, up = 12) { this.s.bell(hz(BELLS[c] + up), gain, when); }
  // the last four rows, over and over; quicker as the pieces come quicker
  update(level) {
    const s = this.s, c = s.ctx; if (!this.on || !c || !this.bars.length) return;
    const now = c.currentTime, e = Math.max(0.15, 0.24 - level * 0.006); if (!this.at || this.at < now - 0.3) this.at = now + 0.05;
    while (this.at < now + 0.16) {
      const t = this.at - now, k = this.i % 8, bar = this.bars[(this.i >> 3) % this.bars.length], hush = this.at < this.quiet ? 0.3 : 1;
      if (k === 0) { s.tone(hz(BASS[bar[0].b] - 12), t, e * 5, 'triangle', 0.06 * hush, 0.01); s.tone(hz(BASS[bar[0].b]), t, e * 3, 'sine', 0.03 * hush, 0.01); }
      if (k === 4) s.tone(hz(BASS[bar[bar.length - 1].b] - 5), t, e * 3, 'triangle', 0.035 * hush, 0.01);
      for (const n of bar) if (n.c === k) { const f = hz(BELLS[n.b]); s.tone(f, t, e * (n.n + 0.6), 'triangle', (n.gold ? 0.05 : 0.03) * hush, 0.004); s.tone(f * 2, t, e * (n.n * 0.6 + 0.4), 'sine', (n.gold ? 0.026 : 0.012) * hush, 0.003); }
      this.i++; this.at += e;
    }
  }
  land(d) {
    const s = this.s, big = d.cells.length; s.noise(0, 0.09, 700 - big * 60, 260, d.hard ? 0.14 : 0.07, 'lowpass'); s.tone(150 - big * 12, 0, 0.14, 'sine', d.hard ? 0.13 : 0.06, 0.002, null, 62);
    if (d.hit) { this.ring(d.c, 0.24); s.tone(hz(BELLS[d.c] + 24), 0.02, 0.5, 'triangle', 0.05, 0.004); s.tone(hz(BASS[d.c]), 0, 0.7, 'triangle', 0.06, 0.01); }
    else this.ring(d.c, 0.055, 0, 0);
  }
  rows(d) {
    const s = this.s, up = [12, 7 + 12, 24, 4 + 24, 7 + 24];
    d.tune.forEach((bar, i) => { for (const n of bar) this.ring(n.b, (n.gold ? 0.13 : 0.06) / Math.sqrt(d.n), 0.02 + n.c * 0.045 + i * 0.012, up[Math.min(4, i)]); this.bars.push(bar); });
    if (this.bars.length > 4) { this.bars.splice(0, this.bars.length - 4); }
    if (d.n > 1) { s.bell(hz(36), 0.12 + 0.05 * d.n, 0.34); for (const m of [48, 55, 60, 64, 67, 72, 76].slice(0, 2 + d.n)) { s.tone(hz(m), 0.34, 1.5 + d.n * 0.15, 'triangle', 0.045, 0.015); if (d.n > 3) s.tone(hz(m + 12), 0.42, 1.6, 'sine', 0.02, 0.05); } }
  }
  // a whole line, as it is sung; returns when each syllable comes (seconds from now)
  line(l) {
    const s = this.s, notes = SONGS[l.song].lines[l.line], out = []; let t = 0.42; const e = 0.15;
    for (const n of notes) { const d = n.n * e; this.ring(n.c, 0.15, t); s.tone(hz(BELLS[n.c] + 12), t, d * 0.95 + 0.1, 'triangle', 0.055, 0.008); s.tone(hz(BASS[n.c]), t, d + 0.1, 'triangle', 0.045, 0.01); s.tone(hz(BASS[n.c] + 7), t, d, 'sine', 0.02, 0.02); out.push(t); t += d; }
    this.quiet = this.now() + t; return out;
  }
  move() { this.s.noise(0, 0.025, 2600, 1900, 0.035, 'bandpass', 2); }
  turn() { this.s.noise(0, 0.05, 1500, 3000, 0.045, 'bandpass', 2.5); this.s.tone(520, 0, 0.05, 'triangle', 0.02, 0.002, null, 700); }
  rest() { this.s.tone(210, 0, 0.05, 'sine', 0.035, 0.002, null, 150); }
  ropeReady() { const s = this.s; [72, 76, 79, 84].forEach((m, i) => s.tone(hz(m), i * 0.06, 0.3, 'triangle', 0.05)); }
  pull() { const s = this.s; s.noise(0, 0.22, 300, 900, 0.12, 'bandpass', 3); s.bell(hz(36), 0.4, 0.16); s.bell(hz(43), 0.2, 0.2); s.noise(0.18, 0.75, 180, 90, 0.4, 'lowpass'); for (let i = 0; i < 9; i++) { s.noise(0.34 + i * 0.055, 0.05, 900 + (i % 3) * 300, 400, 0.08); s.tone(120 + (i % 4) * 22, 0.34 + i * 0.055, 0.08, 'sine', 0.06, 0.002, null, 70); } }
  settle(n) { this.s.noise(0, 0.1, 520, 200, Math.min(0.16, 0.05 + n * 0.02), 'lowpass'); }
  danger() { this.s.tone(hz(43), 0, 0.3, 'triangle', 0.05, 0.01); this.s.tone(hz(44), 0.02, 0.28, 'sine', 0.03, 0.01); }
  over() { const s = this.s; s.bell(hz(36), 0.4, 0); s.bell(hz(48), 0.2, 0.05); s.noise(0, 0.6, 400, 90, 0.2, 'lowpass'); [67, 64, 60, 55].forEach((m, i) => s.tone(hz(m), 0.3 + i * 0.22, 0.5, 'triangle', 0.06, 0.01)); }
}
