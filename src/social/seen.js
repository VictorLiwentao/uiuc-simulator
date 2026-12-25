// What a Remote (multiplayer.js) holds of another player's tricks: the move they are in the middle of and how it looks.
// tricks.js next to this one sends and hears of them. (By itself, because multiplayer.js needs it and util.js needs that.)
import { FootPose } from '../footpose.js';
import { M } from '../moves.js';
import { flipPose, flipEnd } from '../play/flips.js';
const AIR = 4.5;   // s: longer than that and the landing got lost on the way

export class Seen {
  constructor() { this.m = { mode: 'ground', stage: 0, last: '', t: 0, vy: 0, k: M, sliding: false }; this.pose = new FootPose(); this.trick = null; }
  move(mode, stage, rolled) { const m = this.m; if (m.mode !== mode || mode === 'jump') { m.t = 0; if (mode === 'jump' || mode === 'wall') this.pose.jumped(); } m.mode = mode; m.stage = stage; m.last = rolled ? 'roll' : ''; }
  // on foot; walk() sets the plain walk. True while they are in the middle of a move (their feet are not on the ground)
  foot(dt, C, vy, t, walk) {
    const m = this.m; m.t += dt; m.vy = vy; if (m.mode !== 'ground' && m.t > AIR) m.mode = 'ground'; if (m.mode === 'ground' && !this.pose.back && !this.pose.rx) { walk(); return false; }
    if (this.pose.char !== C || this.pose.hips !== C.hips) this.pose.bind(C); return this.pose.update(dt, m, { t, walk });
  }
  board(dt, r) { const T = this.trick; if (T && (T.t += dt) >= T.T.dur) { this.trick = null; flipEnd(r); } flipPose(this.trick, r); }
  off(r) { if (this.trick) { this.trick = null; flipEnd(r); } this.m.mode = 'ground'; this.pose.reset(); }
}
