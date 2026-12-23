// The rules of the characters' requests, with nothing drawn: tools/folk-check.mjs plays them in node.

// ---- the statue: forty seconds without being tickled
export const HOLD = 40;          // s
export class Tickle {            // 0..1; at 1 he sneezes too soon. Each pigeon sitting on him adds, and it wears off
  constructor() { this.v = 0; }
  step(dt, sitting) { this.v = Math.min(1, Math.max(0, this.v + (sitting ? 0.036 * Math.min(4, sitting) : -0.16) * dt)); return this.v; }
}
// how near you may come before a pigeon has had enough, in metres: speed [m/s], off the ground, sliding on your belly
export const fright = (speed, air, dive) => 0.9 + Math.min(2.3, speed * 0.29) + (air ? 0.9 : 0) + (dive ? 0.8 : 0);

// ---- Gus: eight leaf piles, none of which is impressed by walking
export const PILES = [[5.5, 48], [1, 56], [-6.5, 51], [-1.5, 45], [4, 64.5], [-7, 60], [-12.5, 55.5], [12.5, 60.5]];
export const PILE_R = 1.5;       // m: a dive, a slide, a leap or a roll takes the pile when it comes this near
// what one frame does to a pile: d from it, y above the lawn, the move's mode (moves.js) -> true when it goes up
export const bursts = (d, y, mode, speed) => d < PILE_R && y < 1.1 && ((mode === 'dive' || mode === 'slide' || mode === 'leap') && speed > 1.5 || mode === 'stomp');

// ---- Quill's hat: where it goes, in order. roof: on whatever is highest there; y: a lamp post's top; head: yours
export const PERCHES = [
  { x: -97.45, z: 32.8, y: 4.62, on: 'lamp' },
  { x: -88, z: 1.2, roof: true, on: 'the English Building' },
  { x: -84, z: 49.5, roof: true, on: 'Lincoln Hall' },
  { x: -58, z: 58, roof: true, on: 'Lincoln Hall' },
  { x: -81.5, z: 8, y: 4.62, on: 'lamp' },
  { x: -86, z: 24.6, y: 0.06, on: 'grass', last: true },
];
export const SHY = 3.6;          // m from you to the hat (in the air too): it goes
export const BORED = 16;         // s with you near but far below: it gets bored and goes by itself, so nobody is ever stuck
export class Chase {             // where the hat is in all this
  constructor(L = PERCHES) { this.L = L; this.i = 0; this.wait = 0; }
  get at() { return this.L[this.i]; }
  // d: metres to it, flat: metres along the ground -> 'hop', 'bored', 'head' or null
  step(dt, d, flat) {
    if (this.at.last) return d < 4.4 ? 'head' : null;
    this.wait = flat < 45 ? this.wait + dt : this.wait; const k = d < SHY + (this.at.on === 'lamp' ? 0.7 : 0) ? 'hop' : this.wait > BORED ? 'bored' : null; if (k) { this.i++; this.wait = 0; } return k;
  }
}

// ---- the corn's lawyer: three balloons in a row, each a little higher, so that one pop throws you at the next
export const BALLOONS = [[58.6, 3.5, 297], [58.9, 6, 301.2], [59.1, 8.7, 305.6]];
export const BALLOON_R = 0.95, POP_UP = 11.4, SPARE = 11;   // m; m/s up when one goes; s until he has blown up another
export const pops = (dx, dy, dz) => { const y = dy < 0 ? dy : dy > 1.8 ? dy - 1.8 : 0; return Math.hypot(dx, y, dz) < BALLOON_R + 0.45; };   // (dy: the balloon over your feet; you are 1.8 m tall)
