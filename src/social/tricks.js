// What other players see of your tricks, and you of theirs: jumps, flips, dives and rolls on foot, flips and spins on the
// board, the heaps of leaves they go through, and what a combo of theirs came to.
//   ['mv', mode, stage, rolled]   the move changed (moves.js); the arc itself is in their position
//   ['bt', trick]                 a trick on the board (play/rules.js)
//   ['cb', points, times, place]  a combo of 500 or more, kept (place: where; the best one holds it, play/turf.js)
// (how it looks on them: seen.js)
import { esc, num, clamp } from './util.js';
import { TRICKS } from '../play/rules.js';
const MODES = ['ground', 'jump', 'fall', 'wall', 'leap', 'flip', 'dive', 'slide', 'stomp', 'ledge', 'crouch'], SHOW = 500, MOST = 250000;   // (MOST: more than that holds no place: nobody gets there)

export class Tricks {
  constructor(S) {
    this.S = S; this.g = S.g; this.mode = 'ground'; this.stage = 0; this.last = null; this.told = 0; const mp = S.mp;
    mp.on('mv', (a, id, r) => { const m = MODES[num(a[0], 0, MODES.length - 1)], s = num(a[1], 0, 3); if (r && m && s !== null) r.seen_.move(m, Math.round(s), !!a[2]); });
    mp.on('bt', (a, id, r) => { if (r && typeof a[0] === 'string' && Object.hasOwn(TRICKS, a[0])) r.seen_.trick = { id: a[0], T: TRICKS[a[0]], t: 0 }; });
    mp.onPeerLeave((id) => { const T = this.g.toys; if (T && T.turf) T.turf.gone(id); });
    mp.on('cb', (a, id, r) => {
      const n = num(a[0], SHOW, 5e6), x = num(a[1], 1, 20); if (!r || n === null || x === null || !r.name || (S.snow && !S.snow.allow(id, 'cb', 1))) return; const pts = Math.round(n), d = S.peerData(id), U = this.g.toys && this.g.toys.turf; d.combo = Math.max(d.combo || 0, pts);
      const at = pts <= MOST && typeof a[2] === 'string' && this.g.hud.places.some((p) => p.name === a[2]) ? a[2] : '', took = !!(at && U && U.theirs(at, id, r.name, pts)), P = this.g.player.pos, T = `${pts.toLocaleString('en-US')} · ×${Math.round(x)}`;
      if (took) { S.feed(`<b>${esc(r.name)}</b> took <b>${esc(at)}</b> from you: ${T}`, 7000); if (this.g.toys.snd) this.g.toys.snd.beaten(); } else if (S.mp.code || Math.hypot(r.pos.x - P.x, r.pos.z - P.z) < 60) S.feed(`<b>${esc(r.name)}</b> kept a combo${at ? ` at <b>${esc(at)}</b>` : ''}: ${T}`, 4500); else return;
      if (S.fx) S.fx.sparks(r.pos.x, r.pos.y + 1.6, r.pos.z);
    });
  }
  banked(b) {
    if (!b || b.score < SHOW || b.how === 'crash') return; const mp = this.S.mp, U = this.g.toys && this.g.toys.turf, was = b.place && U && mp.peers.size ? U.mine(b.place, Math.round(b.score)) : null; mp.send('cb', Math.round(b.score), Math.round(b.mult), b.place || '');
    if (was) this.S.feed(`You took <b>${esc(b.place)}</b> from <b>${esc(was.name)}</b>!`, 6000);
  }
  update(dt) {
    const g = this.g, P = g.player, T = g.toys; if (T && !this.hook && g.streak) { this.hook = true; const was = T.banked; T.banked = (b) => { if (was) was(b); this.banked(b); }; }
    if (!this.S.mp.peers.size) { this.mode = ''; if (T && T.turf.held.size) T.turf.held.clear(); return; }
    if (!P.boarding && !P.riding && P.foot) { const m = P.foot.m, r = m.last === 'roll' && m.mode === 'jump'; if (m.mode !== this.mode || m.stage !== this.stage || (m.mode === 'jump' && m.t < this.t - 0.05)) { this.mode = m.mode; this.stage = m.stage; const i = MODES.indexOf(m.mode); if (i >= 0) this.S.mp.send('mv', i, m.stage | 0, r); } this.t = m.t; } else if (this.mode !== 'ground') { this.mode = 'ground'; this.S.mp.send('mv', 0, 0, false); }
    const t = T && T.trick; if (t !== this.last) { this.last = t; if (t) this.S.mp.send('bt', t.id); }
    // through the leaves: they fly for you too
    if (T && T.open !== false && !g.indoors) for (const [, r] of this.S.others()) { const p = r.pos, a = r.was_ || (r.was_ = { x: p.x, z: p.z }), dx = p.x - a.x, dz = p.z - a.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (v > 1.2 && v < 60) { const o = T.leaves.hit(a.x, a.z, p.x, p.z, r.boarding ? p.y - 0.45 : p.y); if (o) { const k = clamp(0.45 + v * 0.085, 0.5, 1.9) / Math.max(1e-3, Math.hypot(dx, dz)); T.leaves.burst(o, dx * k, dz * k); } } a.x = p.x; a.z = p.z; }
  }
}
