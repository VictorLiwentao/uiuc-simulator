// What a bike can do besides roll: hop, skid, and (in a race) legs that tire. No DOM and no three.js: the player rides by these
// rules (player.js), and so do the robots that prove the bike race (tools/games/bike-check.mjs).
//
// One button (Space, or Hop on a phone). Going straight it is a hop. Hold it in a corner: the back wheel lets go and you go round far
// tighter than the tires could, without braking. Let go once you have come round far enough and it throws you out of the
// corner: orange, then gold. Out on campus that is all there is to it. In a race (race = true) the tires also hold only so much,
// so a corner taken flat out runs wide, and sprinting is paid for from your legs, which come back while you pedal easily, and
// at once for a good skid, a hop over something, a slipstream or a close call.
export const BIKE = {
  acc: 6, turn: 4,                                  // m/s²; how fast you come round to where you point, 1/s
  hop: 4.1, early: 0.14,                            // m/s up; s before you land that a press still counts
  skid: { from: 6.5, lean: 0.14, base: 1.2, more: 1.05, slow: 1.1, max: 2.8, angle: [0.5, 1.05], push: [3, 5.4], time: [1, 1.7], out: 0.42 },   // m/s it takes; rad off your way that starts it; rad/s round, and what steering adds or takes; m/s² it costs; s until it washes out; rad come round: orange, gold; m/s they throw you, and for how long; rad the back hangs out
  grip: 12.5,                                       // m/s² sideways the tires hold (race)
  legs: { out: 1 / 6, back: 1 / 13, tired: 0.4, weak: 0.72, skid: [0.14, 0.3], hop: 0.16, slip: 0.12, plank: 0.12, close: 0.12, crash: 0.1 },   // a full sprint empties them in 6 s; empty, you are winded until there is this much, and slower; what gives some back
  wall: [8, 0.45],                                  // m/s into something that is a crash; the part of the way you still got that makes it one
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class BikeMoves {
  constructor() { this.race = false; this.onMove = null; this.reset(); }   // (onMove(k, hard): 'hop' | 'skid' (hard 1: gold) | 'wash', held too long | 'crash', as each ends)
  reset() { this.legs = 1; this.tired = false; this.side = 0; this.t = 0; this.round = 0; this.level = 0; this.push = 0; this.fade = 1; this.out = 0; this.early = 0; this.air = false; this.wash = 0; this.sprinting = false; }
  give(what, i) { const g = BIKE.legs[what]; this.legs = Math.min(1, this.legs + (i === undefined ? g : g[i])); if (this.legs > BIKE.legs.tired) this.tired = false; }
  // one frame. b: { facing, speed, vy, onGround } (changed here), top: m/s without sprinting, go: 0..1 how hard you pedal,
  // want: the way you would like to go, sprint, hold and press: the button, stick: -1..1 for a rider who turns the bars himself
  // (over the handlebars: handlebar.js), or null
  step(dt, b, top, go, want, sprint, hold, press, stick = null) {
    const K = BIKE.skid; let d = wrap(want - b.facing); if (stick !== null) d = stick * 1.2;
    // legs
    if (this.race) {
      this.sprinting = sprint && go > 0.3 && !this.tired; if (this.sprinting) { this.legs -= BIKE.legs.out * dt; if (this.legs <= 0) { this.legs = 0; this.tired = true; } } else { this.legs = Math.min(1, this.legs + BIKE.legs.back * dt); if (this.legs > BIKE.legs.tired) this.tired = false; }
    } else { this.sprinting = sprint; this.legs = 1; this.tired = false; }
    // the button
    if (press) this.early = BIKE.early; else this.early -= dt;
    const bend = b.speed > K.from && Math.abs(d) > K.lean && this.wash <= 0;   // (turning: the button is the skid. Going straight: the hop)
    if (this.early > 0 && b.onGround && !this.side && !(bend && hold)) { this.early = 0; b.vy = BIKE.hop; b.onGround = false; this.air = true; }
    else if (this.air && b.onGround) { this.air = false; this.say('hop', 0); }
    if (this.wash > 0) this.wash -= dt;
    if (!this.side && hold && bend && b.onGround && !this.air) { this.early = 0; this.side = Math.sign(d); this.t = 0; this.round = 0; this.level = 0; }
    // pedaling: up to speed, and what a skid threw you fades
    this.push = Math.max(0, this.push - this.fade * dt); const most = top * (this.sprinting ? 1.35 : this.tired ? BIKE.legs.weak : 1) + this.push, goal = go > 0.02 ? most * go : 0;
    if (this.side) b.speed = Math.max(5, b.speed - K.slow * dt); else b.speed += Math.sign(goal - b.speed) * Math.min(Math.abs(goal - b.speed), BIKE.acc * dt);
    // steering
    if (this.side) {
      const w = K.base + K.more * clamp(d * this.side / 0.5, -1, 1); b.facing += this.side * w * dt; this.round += w * dt; this.t += dt; this.level = this.round > K.angle[1] ? 2 : this.round > K.angle[0] ? 1 : 0;
      if (!hold || b.speed < K.from * 0.7) this.end(b); else if (this.t > K.max) { this.side = 0; this.wash = 0.8; b.speed *= 0.6; this.say('wash', 0); }
    } else if (go > 0.02 && stick === null) {
      let w = d * Math.min(1 / dt, BIKE.turn); if (this.race) { const m = BIKE.grip / Math.max(6, b.speed) * (this.air ? 0.4 : 1); w = clamp(w, -m, m); } b.facing += w * dt;
    }
    this.out += (this.side * K.out - this.out) * Math.min(1, dt * (this.side ? 9 : 7));
  }
  // how fast the bars may turn you just now, rad/s (handlebar.js, which steers by itself)
  most(v) { return this.race ? BIKE.grip / Math.max(6, v) * (this.air ? 0.4 : 1) : 99; }
  end(b) {
    const i = this.level - 1, K = BIKE.skid; this.side = 0; this.t = 0; if (i < 0) return;
    this.push = Math.max(this.push, K.push[i]); this.fade = K.push[i] / K.time[i]; b.speed += K.push[i] * 0.8; if (this.race) this.give('skid', i); this.level = 0; this.say('skid', i);
  }
  // you got only part of the way you were going: (mx, mz), of went metres this frame
  bump(dt, b, mx, mz, went) {
    const moved = Math.hypot(mx, mz);
    if (dt <= 0 || b.speed < BIKE.wall[0] || moved > went * BIKE.wall[1]) { this.stuck = 0; return false; }
    if ((this.stuck = (this.stuck || 0) + dt) < 0.05) return false; const v = b.speed; this.stuck = 0; b.speed *= 0.3; if (moved > went * 0.08) b.facing += wrap(Math.atan2(mx, -mz) - b.facing) * 0.7; else b.facing += 0.9 * (this.turned = -(this.turned || 1)); this.side = 0;   // (along the wall you go; from a corner, off to one side and then the other)
    this.push = 0; this.legs = Math.max(0, this.legs - BIKE.legs.crash); this.say('crash', v); return true;
  }
  say(k, hard) { if (this.onMove) this.onMove(k, hard); }
}
