// The moves on foot, as rules only: no three.js, no world. Whoever runs a body (player.js on campus, planets/body.js on a
// ball with its own gravity) says each frame what the feet and hands touch, and gets back how fast to go up or down and
// how fast forward. "Up" is whatever is up for that body, so one set of rules and one set of numbers serves both.
//
//   Space                  jump (hold: higher). Again just after landing, running: a higher one; a third time: a somersault
//   C while running        a long leap                       C in the air          a dive, headlong; then a slide on the belly
//   Space in the slide     a roll back onto the feet         C in the air, still   a stomp straight down
//   C held, then Space     a backflip, high up               Space against a wall  a jump off it
//   into a ledge           hands on it and up, by itself
//
// Kindness (as in every good jumping game): a jump still counts a moment after the edge (COYOTE) and a moment before the
// landing (BUFFER); near the top you hang a little (HANG); falling is faster than rising.
export const M = {
  g: 21, gCut: 46, gFall: 29, hang: 0.62, hangV: 1.6, maxFall: 34,
  jump: [6.6, 8.7, 11.6], chain: 0.24, chainSpeed: 3.2,          // [m/s]; the next jump of a chain within this long of landing
  leapV: 6.9, leapSpeed: 13, leapMin: 4,
  flipV: 10.9, flipBack: 2.6,
  diveV: 4.2, diveSpeed: 10.5, slide: 11, rollV: 4.6, rollSpeed: 8,
  stompWait: 0.17, stompV: 24, stompUp: 9.4,                     // (jump right after a stomp: a high one)
  wallSlide: 2.4, wallV: 9.2, wallSpeed: 8.2, wallLock: 0.24, wallGrace: 0.12,
  ledgeLo: 0.55, ledgeHi: 2.15, ledgeT: 0.34,
  coyote: 0.1, buffer: 0.13,
  walk: 3, run: 7, acc: 26, brake: 30, airAcc: 15, airDrag: 2.2,
  turn: 11, airTurn: 4.2, leapTurn: 1.1, diveTurn: 0.7,
};
export const NAMES = { jump1: 'Jump', jump2: 'Double jump', jump3: 'Triple jump', leap: 'Long leap', flip: 'Backflip', dive: 'Dive', roll: 'Roll', stomp: 'Stomp', stompjump: 'Stomp jump', wall: 'Wall jump', ledge: 'Ledge' };

export class Moves {
  constructor(tune = {}) { this.k = { ...M, ...tune }; this.on = {}; this.reset(); }
  reset() { this.mode = 'ground'; this.vy = 0; this.t = 0; this.stage = 0; this.chainT = 0; this.air = 0; this.buf = 0; this.lock = 0; this.wallT = 0; this.wall = null; this.cut = false; this.duck = false; this.fell = 0; this.ledge = null; }
  emit(k, d) { this.last = k; const f = this.on[k] || this.on.any; if (f) f(k, d); }
  get airborne() { return this.mode !== 'ground' && this.mode !== 'slide' && this.mode !== 'crouch'; }
  // can the body turn, and how quickly
  get turning() { const k = this.k; return this.lock > 0 || this.mode === 'ledge' || this.mode === 'stomp' ? 0 : this.mode === 'leap' ? k.leapTurn : this.mode === 'dive' || this.mode === 'slide' ? k.diveTurn : this.airborne ? k.airTurn : k.turn; }

  // inp { press, held, duckPress, duck, mag (how far the stick is pushed, 0..1), sprint }
  // c   { ground: standing or touching down now, speed: forward, wall: null | { n, toward: 0..1 }, ledge: null | { up: metres above the feet } }
  // -> forward speed. The new vertical speed is in vy; events go out through on
  step(dt, inp, c) {
    const k = this.k; let v = c.speed; this.t += dt; this.lock = Math.max(0, this.lock - dt); this.chainT = Math.max(0, this.chainT - dt);
    this.buf = inp.press ? k.buffer : Math.max(0, this.buf - dt);
    if (c.wall && c.wall.toward > 0.25) { this.wallT = k.wallGrace; this.wall = c.wall; } else this.wallT = Math.max(0, this.wallT - dt);
    // ---- up on a ledge: a set climb, nothing else counts
    if (this.mode === 'ledge') {
      this.vy = 0; if (this.t >= k.ledgeT) { this.mode = 'ground'; this.t = 0; this.stage = 0; return Math.max(v, inp.mag * k.walk); } return 0;
    }
    const was = this.airborne;
    // ---- touching down
    if (c.ground && was && this.vy <= 0.01) {
      const hard = -this.vy, from = this.mode; this.fell = hard; this.vy = 0; this.air = 0; this.cut = false;
      if (from === 'dive') { this.mode = 'slide'; this.t = 0; this.emit('slide', { hard }); }
      else {
        this.mode = 'ground'; this.t = 0; this.chainT = from === 'jump' || from === 'wall' ? k.chain : 0; if (from === 'flip') v = 0;
        if (from === 'stomp') { this.stomped = k.chain; this.emit('stompland', { hard }); } else this.emit('land', { hard, from });
      }
    }
    this.stomped = Math.max(0, (this.stomped || 0) - dt);
    if (!c.ground && !this.airborne) { this.air += dt; if (this.air > k.coyote || this.mode === 'slide') { this.mode = 'fall'; this.t = 0; this.stage = 0; } } else if (!this.airborne) this.air = 0;

    // ---- on the feet (or the belly)
    if (!this.airborne) {
      this.vy = 0;
      if (this.mode === 'slide') {
        v = Math.max(0, v - k.slide * dt);
        if (this.buf > 0) { this.up('roll', k.rollV, 'jump'); this.stage = 0; return Math.max(v, k.rollSpeed); }
        if (v < 1.2 || (this.t > 0.35 && inp.mag > 0.1 && v < 4)) { this.mode = 'ground'; this.t = 0; } else return v;
      }
      if (inp.duckPress && v > k.leapMin) { this.up('leap', k.leapV, 'leap'); this.stage = 0; return Math.max(v, k.leapSpeed); }
      this.mode = inp.duck && v < k.leapMin ? 'crouch' : 'ground';
      if (this.buf > 0) {
        if (this.mode === 'crouch' && v < 1.5) { this.up('flip', k.flipV, 'flip'); return -k.flipBack; }
        if (this.stomped > 0) { this.up('stompjump', k.stompUp, 'jump'); this.stage = 0; return v; }
        this.stage = this.chainT > 0 && v > k.chainSpeed ? Math.min(2, this.stage + 1) : 0;
        this.up('jump' + (this.stage + 1), k.jump[this.stage], 'jump'); if (this.stage === 2) this.last3 = true; return v;
      }
      const want = this.mode === 'crouch' ? 0 : inp.mag * (inp.sprint ? k.run : k.walk);
      return v < want ? Math.min(want, v + k.acc * dt) : Math.max(want, v - k.brake * dt);
    }

    // ---- in the air
    if (this.mode === 'stomp') { if (this.t < k.stompWait) this.vy = 0; else this.vy = -k.stompV; return 0; }
    if (this.buf > 0 && this.wallT > 0 && this.mode !== 'dive') { const w = this.wall; this.wallT = 0; this.up('wall', k.wallV, 'wall', w); this.lock = k.wallLock; this.stage = 0; return k.wallSpeed; }
    if (this.air < k.coyote && this.mode === 'fall' && this.buf > 0 && this.t < k.coyote) { this.stage = 0; this.up('jump1', k.jump[0], 'jump'); return v; }
    if (inp.duckPress && this.mode !== 'dive' && this.lock <= 0) {
      if (inp.mag > 0.25) { this.mode = 'dive'; this.t = 0; this.vy = Math.max(this.vy * 0.35, k.diveV); this.cut = true; this.emit('dive'); return Math.max(v, k.diveSpeed); }
      this.mode = 'stomp'; this.t = 0; this.vy = 0; this.emit('stomp'); return 0;
    }
    if (c.ledge && this.vy < 3.5 && this.mode !== 'flip' && c.ledge.up > k.ledgeLo && c.ledge.up < k.ledgeHi) { this.mode = 'ledge'; this.t = 0; this.vy = 0; this.ledge = c.ledge; this.emit('ledge', c.ledge); return 0; }
    // let go early: a small jump
    if (!inp.held && this.vy > 0 && this.mode === 'jump' && this.t > 0.06 && !(this.stage === 2)) this.cut = true;
    let g = this.vy > 0 ? (this.cut && this.mode === 'jump' ? k.gCut : k.g) : k.gFall; if (Math.abs(this.vy) < k.hangV && inp.held && this.mode !== 'dive') g *= k.hang;
    this.vy = Math.max(-k.maxFall, this.vy - g * dt);
    this.sliding = this.wallT > 0 && c.wall && this.vy < 0 && this.mode !== 'dive' && this.mode !== 'leap';
    if (this.sliding) this.vy = Math.max(this.vy, -k.wallSlide);
    if (this.mode === 'jump' && this.vy < -k.hangV * 2 && this.stage === 0 && this.t > 0.7) { /* a long drop keeps its pose: the body looks at vy */ }
    if (this.mode === 'flip') return Math.abs(v) < 0.01 ? 0 : v;
    const want = inp.mag * (inp.sprint ? k.run : k.walk);
    if (this.mode === 'leap' || this.mode === 'dive' || this.lock > 0) return Math.max(this.lock > 0 ? v : want, v - k.airDrag * dt);
    return v < want ? Math.min(want, v + k.airAcc * dt) : Math.max(want, v - (v > k.run ? k.airDrag : k.airAcc * 0.6) * dt);
  }
  up(name, vy, mode, d) { this.mode = mode; this.vy = vy; this.t = 0; this.buf = 0; this.air = 1; this.cut = false; this.chainT = 0; this.sliding = false; this.emit(name, d); }
  // pushed up from outside (a spring, a bell): counts as a jump without a cut
  launch(vy, stage = 0) { this.mode = 'jump'; this.vy = vy; this.t = 0; this.air = 1; this.stage = stage; this.cut = false; this.buf = 0; this.chainT = 0; }
}
