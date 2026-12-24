// The one new thing of Harvest World: kernels. A big golden kernel stands there like a stool. Jump on it (or stomp, or dive into it, or let
// something roll over it) and it POPS: it throws you high up, and stays for some seconds as a cloud of popcorn you can stand
// on, with a spring in it. Rules only; corn-draw.js draws them.
//
//   const K = new Kernels(w);  K.add(site, x, z, { ... })  ->  k    (k.s: its solid)
//     y: how high it stands   r: its size   power: m/s upwards   stay: seconds as a cloud   again: seconds until it has grown again
//     cr, ch: the cloud's size and height      row: a list it belongs to; the one after it goes off `lag` seconds later
//     beat: { every, phase }: it goes off by itself on the music's beat (the hot ones)
//     rise: { v, to }: the blue ones of the night: their cloud floats up, v m/s, to metres high, and takes you along
//     path(k, t, s): puts the solid where it is now (belts, floors that rise, things that drive)       raft: { line, u0, u1, v }
import { V } from './land.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (x) => 1 - (1 - cl(x, 0, 1)) ** 3;
export const GROW = 0.26, SPRING = 3.0, HOT = 1.6;
const teach = (w) => { const say = (keys, hand) => w.tip(keys, hand, 5);
  say('Even higher: jump, then <kbd>C</kbd> in the air to stomp it', 'Even higher: jump, then Stomp in the air');   // (one for keys, one for a phone)
};
export class Kernels {
  constructor(w) {
    this.w = w; this.list = []; this.ears = []; w.kernels = this; w.thing(this); this.m = V(); this.o = [0, 0, 0]; this.n = 0;
    // a jump off a cloud goes higher; a stomp beside a kernel is near enough
    const b = w.body, f = b.onMove; b.onMove = (k, d) => { const q = b.on && b.on.kernel; if (q && q.st === 'cloud' && /^jump/.test(k)) { b.m.vy += SPRING; q.sq = 1; q.hit = w.t; w.sfx('boing', 0.6); } f(k, d); if (k === 'stompland') this.pound(); };
  }
  add(site, x, z, o = {}) {
    const k = { r: 0.85, y: 0, power: 15.5, stay: 7, again: 2.2, cr: 1.75, ch: 2.5, ...o, st: 'raw', t: 9, sq: 0, wob: 0, fuse: -1, heat: 0, lift: 0, i: this.list.length, seed: (this.list.length * 7.31) % 6.28 }; k.H = 1.45 * k.r; const K = this;
    const s = k.s = site.cyl(x, z, k.r, k.y + k.H, { lo: k.y - 0.4, kernel: k, nosafe: true, y00set: true, ...(k.path || k.raft ? {} : { range: k.range || 2 }), move(q, T) { K.shape(k, q, T); }, onland(w, q, stomp) { K.land(k, stomp); } });
    k.base = s.y0 + k.y; k.home = { n: s.n.clone(), e1: s.e1.clone(), e2: s.e2.clone(), ox: s.ox, oz: s.oz }; if (k.row) { k.at = k.row.length; k.row.push(k); } this.list.push(k); return k;
  }
  // a row of them along a Line of the ground, from u0 to u1, x beside it
  row(line, n, u0, u1, x, o = {}) { const row = o.row || []; for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (n > 1 ? i / (n - 1) : 0), d = line.at(u), t = line.at(Math.min(1, u + 0.01)).sub(line.at(Math.max(0, u - 0.01))); this.add(this.w.siteOn(d, t), x, 0, { ...o, row }); } return row; }
  reset() { for (const k of this.list) { k.st = 'raw'; k.t = 9; k.fuse = -1; k.lift = 0; k.heat = 0; k.s.off = false; Object.assign(k.s, { ox: k.home.ox, oz: k.home.oz }); k.s.n.copy(k.home.n); k.s.e1.copy(k.home.e1); k.s.e2.copy(k.home.e2); k.last = undefined; } }
  // the size and place of its solid now
  shape(k, s, T) {
    if (k.path && k.st !== 'cloud') k.path(k, T.t, s); const b = k.base; if (k.st === 'cloud') { const g = ease(k.t / GROW); if (k.raft) this.float(k, s); s.r = k.r + (k.cr - k.r) * g; s.h = k.base + k.lift + k.H + (k.ch - k.H) * g; s.lo = k.base + k.lift - (k.lift > 0.3 || k.raft ? 0.1 : 0.4); } else { s.r = k.r; s.h = b + k.H; s.lo = b - 0.4; }
  }
  // a cloud on the water goes with it
  float(k, s) { const q = k.raft, u = q.u0 + Math.max(0, k.t - 0.6) * q.v / q.line.len; const c = q.line.at(Math.min(q.u1, u)), t = this.m.copy(q.line.at(Math.min(1, u + 0.012))).sub(q.line.at(Math.max(0, u - 0.004))); s.n.copy(c); s.ox = 0; s.oz = 0; s.e2.copy(t).addScaledVector(c, -t.dot(c)).normalize(); s.e1.crossVectors(s.e2, c).normalize(); k.u = u; k.lift = (q.y - k.base) * ease(k.t / 0.9); if (u >= q.u1 && k.t < k.stay - 2.4) k.t = k.stay - 2.4; }
  land(k, stomp) { const w = this.w; k.hit = w.t; if (k.st === 'cloud') { k.sq = 1; if (stomp) { w.after = () => { w.body.push.multiplyScalar(0.4); w.body.throwUp(12.6); }; w.sfx('boing', 1); } else w.sfx('boing', 0.35); return; } if (k.seat || k.needs && !k.needs()) { k.wob = 1; if (k.say) w.tip(k.say, null, 3); return; } this.pop(k, stomp ? 'stomp' : 'land'); if (!stomp && !w.taughtPop && w.wallet > 25) { w.taughtPop = true; teach(w); } }
  pound() { const b = this.w.body; for (const k of this.list) if (k.st === 'raw' && !k.s.off && b.on !== k.s && this.beside(k) < k.r + 1.0 && Math.abs(b.h - k.base) < 1.6) { this.pop(k, 'stomp'); return; } }
  // how far the body's middle is from its middle, across
  beside(k) { const o = this.w.land.local(k.s, this.w.body.pos, this.o); return o[2] < 0 && o[2] < -20 ? 1e9 : Math.hypot(o[0], o[1]); }
  mid(k, out = V()) { const s = k.s; return out.copy(s.n).multiplyScalar(this.w.land.R + (k.st === 'cloud' ? s.h - 1.1 : k.base + k.H * 0.5)).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz); }
  pop(k, by = '') {
    if (k.st !== 'raw' || k.t < 0.3) return false; const w = this.w, b = w.body, near = this.beside(k) < k.r + (by === 'stomp' || by === 'land' ? 1.2 : 0.75) && b.h > k.base - 0.4 && b.h < k.base + k.H + 1.1; k.st = 'cloud'; k.t = 0; k.fuse = -1; k.heat = 0; k.lift = 0; k.sq = 0; this.n++;
    if (near && !b.ride && !k.dud) { const go = () => { b.push.multiplyScalar(0.35); b.throwUp(k.power * (by === 'stomp' ? 1.06 : by === 'land' || k.even ? 1 : 0.92)); }; if (by === 'stomp' || by === 'land') w.after = go; else go(); k.threw = w.t; }
    const p = this.mid(k), d = p.distanceTo(b.pos); if (d < 60) { w.fx('burst', p, { n: k.r > 1 ? 34 : d < 14 ? 16 : 7, c: k.rise ? ['#bfe0ff', '#ffffff', '#7fb4ff'] : ['#fff6dc', '#ffe08a', '#ffffff'], sp: 5 + k.power * 0.15 }); w.sfx('pop', d, k.rise ? 1 : 0, near); if (near) w.shake(0.16); }
    if (k.row && k.lag !== undefined) { const q = k.row[k.at + 1]; if (q && q.st === 'raw') q.fuse = k.lag; } for (const f of this.ears) f(k, by); return true;
  }
  step(dt, w) {
    const b = w.body, m = b.m, beat = w.land.T.beat;
    for (const k of this.list) {
      k.t += dt; k.sq = Math.max(0, k.sq - dt * 2.4); k.wob = Math.max(0, k.wob - dt * 1.6);
      if (k.st === 'raw') {
        if (k.beat) { const q = (beat + k.beat.phase) / k.beat.every, i = Math.floor(q); k.heat = cl(1 - (1 - (q - i)) * k.beat.every / 2, 0, 1); if (k.last !== undefined && i !== k.last) this.pop(k, 'heat'); k.last = i; }
        if (k.fuse >= 0) { k.heat = Math.max(k.heat, 1 - k.fuse / HOT); k.fuse -= dt; if (k.fuse < 0) this.pop(k, 'chain'); }
        if (k.st === 'raw' && (m.mode === 'dive' || m.mode === 'slide') && !b.ride && this.beside(k) < k.r + 0.62 && b.h > k.base - 0.5 && b.h < k.base + k.H) this.pop(k, 'dive');
      } else if (k.st === 'cloud') {
        if (k.beat) k.last = Math.floor((beat + k.beat.phase) / k.beat.every); if (k.rise && k.t > 0.9) { const c = k.rise; k.lift = Math.min(c.to, k.lift + c.v * dt * cl((k.t - 0.9) * 2, 0, 1)); if (k.lift >= c.to && k.stay - k.t > 1.6) k.t = k.stay - 1.6; }
        if (k.t > k.stay) { k.st = 'gone'; k.t = 0; k.s.off = true; if (b.on === k.s) { b.on = null; m.mode = 'fall'; m.air = 1; } if (k.near || this.mid(k, this.m).distanceTo(b.pos) < 40) w.fx('puff', this.mid(k, this.m).clone(), { n: 9, k: 1.4, c: '#fff3d6' }); }
      } else if (k.t > k.again && (!k.wait || k.wait(k, w))) { k.st = 'raw'; k.t = 0; k.lift = 0; k.last = undefined; k.s.off = false; const h = k.home, s = k.s; if (!k.path) { s.ox = h.ox; s.oz = h.oz; s.n.copy(h.n); s.e1.copy(h.e1); s.e2.copy(h.e2); } this.shape(k, s, w.land.T); }
    }
    for (const r of w.rollers) if (r.k > 0.6) for (const k of this.list) if (k.st === 'raw' && k.rolls !== false && this.mid(k, this.m).distanceToSquared(r.pos) < (r.r + k.r) ** 2) this.pop(k, 'roll');
  }
}
