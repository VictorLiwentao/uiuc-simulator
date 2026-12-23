// The beat as a clock, for things that move to the music (the platforms of the Clockwork World): Music.beat().
//
// It has its own steady time, counted in beats from the moment a mood begins, and follows what is HEARD without ever
// jumping: a small error is made up by running up to a third faster or slower. The music does its part too: when it
// starts late (sound unlocked after a tap, the page back from behind another tab) its first bar waits for this clock's
// next bar line (barAt), so there is hardly anything to make up. Without sound the clock just runs on at the pace.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const EASE = 1.2, MOST = 0.35, GAP = 0.5;   // how hard it pulls (per beat of error), how much faster or slower at most; seconds a frame may count for
export class BeatClock {
  constructor(now) { this.now = now || (() => performance.now() / 1000); this.begin(null); }
  begin(M) { this.t = 0; this.bpm = M ? M.bpm : 100; this.bar = (M && M.beats) || 4; this.at = null; this.K = null; this.playing = false; this.off = 0; }
  pace(bpm, bar) { this.bpm = bpm; this.bar = bar; }
  // bars: those written lately, [{ t, d, b, n }]: from time t on, d seconds, beat b, n beats (null: nothing is heard)
  tick(bars, heard) {
    const n = this.now(), dt = this.at == null ? 0 : clamp(n - this.at, 0, GAP); this.at = n; let k = 1; this.playing = !!bars;
    if (bars) {
      let i = bars.length - 1; while (i > 0 && bars[i].t > heard) i--; const q = bars[i], u = q.b + (heard - q.t) * q.n / q.d;
      if (this.K == null || Math.abs(u + this.K - this.t) > this.bar * 0.75) this.K = Math.round((this.t - u) / this.bar) * this.bar;   // (which bar it is does not matter, only where in it)
      this.off = u + this.K - this.t; k = 1 + clamp(this.off * EASE, -MOST, MOST);
    }
    this.t += dt * this.bpm / 60 * k;
  }
  // when to start a bar (audio time) so that it is heard on a bar line of this clock: at once, if one has only just gone by
  barAt(now, late) {
    const s = 60 / this.bpm, into = this.t % this.bar; if (into < 0.3) return now + 0.06;
    let t = now + (this.bar - into) * s - late; while (t < now + 0.06) t += this.bar * s; return t;
  }
}
