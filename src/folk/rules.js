// The rules of the characters' requests, with nothing drawn: tools/folk-check.mjs plays them in node.

// ---- the statue: forty seconds without being tickled
export const HOLD = 40;          // s
export class Tickle {            // 0..1; at 1 he sneezes too soon. Each pigeon sitting on him adds, and it wears off
  constructor() { this.v = 0; }
  step(dt, sitting) { this.v = Math.min(1, Math.max(0, this.v + (sitting ? 0.062 * Math.min(4, sitting) : -0.085) * dt)); return this.v; }
}
// how near you may come before a pigeon has had enough, in metres: speed [m/s], off the ground, sliding on your belly
export const fright = (speed, air, dive) => 0.9 + Math.min(2.3, speed * 0.29) + (air ? 0.9 : 0) + (dive ? 0.8 : 0);
