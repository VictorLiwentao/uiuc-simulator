// When to draw. The browser calls at every refresh of the screen; on a fast one (120 a second and up) a picture that takes
// longer than one refresh now and then comes after one, two or three of them, which looks rougher than a slower, even beat.
// So the game keeps a beat it can hold: every refresh up to 75 a second, else 60 or a little more (every second one at 120),
// and every refresh of a fast screen only where there is time to spare (the small worlds): tried now and then, kept if it holds.
//
// tick(now): is this refresh one to draw? Then dt is the time since the last one drawn, by the refresh clock (not by when
// the page got round to it, which jitters), and target the beat, both in ms.
export class Pace {
  constructor() { this.last = 0; this.drawn = 0; this.n = 0; this.div = 1; this.period = 16.67; this.target = 16.67; this.dt = 16.67; this.D = []; this.easy = 0; this.hard = 0; this.retry = 0; this.wait = 600; }
  tick(now) {
    const d = now - this.last; this.last = now;
    if (d > 2 && d < 60) { this.D.push(d); if (this.D.length >= 48) this.measure(); }
    if (++this.n < this.div && now - this.drawn < this.target * 0.8) return false;
    this.n = 0; this.dt = this.drawn ? now - this.drawn : this.target; this.drawn = now; return true;
  }
  // the screen's refresh time: a frame can come late but not early, so the short ones tell
  measure() { const s = this.D.sort((a, b) => a - b), p = s[s.length >> 3]; this.D = []; if (Math.abs(p - this.period) > this.period * 0.08) { this.period = p; this.fast = false; } this.set(); }
  get steady() { return Math.max(1, Math.floor(1000 / this.period / 58)); }
  set() { this.div = this.fast ? 1 : this.steady; this.target = this.period * this.div; }
  // what the last frame took on the page (ms), and whether the picture is at its best with nothing coming late (quality.js):
  // then a fast screen's full rate is worth a try
  took(page, spare) {
    if (this.steady === 1) return; this.retry--;
    if (!this.fast) { this.easy = spare && page < this.period * 0.55 ? this.easy + 1 : 0; if (this.easy > 180 && this.retry <= 0) { this.fast = true; this.easy = this.hard = 0; this.set(); } }
    else { this.hard = Math.max(0, this.hard + (this.dt > this.period * 1.5 ? 1 : -0.04)); if (this.hard > 5) { this.fast = false; this.easy = this.hard = 0; this.retry = this.wait; this.wait = Math.min(20000, this.wait * 3); this.set(); } }
  }
}
// How far behind the graphics card is: in how many frames a picture handed to it is done. One or two when it has time to
// spare; with no time to spare they queue up to four or five, long before the first one comes late, and then what is on the
// screen is a tenth of a second old, and anything the page has to ask the card waits for all of them.
export class Backlog {
  constructor(gl) { this.gl = gl; this.Q = []; this.i = 0; this.lag = 0; }
  // at the start of a frame: which are done? (this way of asking does not wait: the answer is as old as the last task)
  tick() {
    const gl = this.gl, Q = this.Q; this.i++;
    while (Q.length && gl.getSyncParameter(Q[0].s, gl.SYNC_STATUS) === gl.SIGNALED) { const q = Q.shift(); gl.deleteSync(q.s); this.lag = this.i - q.i; }
    if (Q.length) this.lag = Math.max(this.lag, this.i - Q[0].i);
  }
  // after its drawing
  mark() { if (this.Q.length > 7 || this.gl.isContextLost()) return; const s = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) this.Q.push({ s, i: this.i }); }
}
