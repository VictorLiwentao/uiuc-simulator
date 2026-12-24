// Leaves you can dive into: the one idea Quad World is made of. Rules only (leafbeds.js draws them; critter.js is who does it).
//
//   on the ground   come down on them or run into them: you are under them, quicker than on foot, and nothing can hurt you.
//                   Jump: thrown out, high. Down into leaves again and out within a moment: higher; and once more: higher still.
//                   Come down from a great height, and they throw you up a great height
//   on a wall       ivy is leaves, too. You go up it as on the ground. Jump: off the wall. Over its top: thrown onto the roof
//   in the air      hold jump on the way down, and the tail catches the air
//
//   w.bed.strip(line, u0, u1, width)        along a Line on the ground        .disc(site, x, z, r)     a round heap on the ground
//   .on(solid)                               the whole top of a solid          .wall(site, x, z, turn, width, y0, y1)    a flat wall, facing `turn`
//   .round(site, r, a0, a1, y0, y1)          round a tower, from angle to angle (degrees; right round: 0, 360)
// o: look ('leaf' | 'ivy' | 'page' | 'crown'), over: false (the top of a wall does not throw you), in, up1: how far and how high it does, h: how thick
import * as THREE from 'three';
import { V } from './land.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180;
export const LEAF = { swim: 11.5, acc: 36, turn: 9, burst: [12.6, 14.8, 17.2, 21.6], fall: [7, 11.5, 18], chain: 0.6, buffer: 0.24, out: 8.8, glide: 2.5, glideRun: 8.6, climb: 7.6, offUp: 9.4, offOut: 8.4, over: 9.6, overIn: 5.2, reach: 0.95, aid: 2.0 };

export class Leaves {
  constructor(w) { this.w = w; this.beds = []; this.walls = []; this.a = V(); this.b = V(); this.c = V(); this.q = [0, 0, 0]; const k = w.body.m.k; this.k0 = { run: k.run, acc: k.acc, turn: k.turn, gFall: k.gFall, brake: k.brake }; w.walls0 = (s) => this.walls.filter(o => o.site === s); this.reset(); }
  reset() { this.in = null; this.stage = 0; this.fallen = 0; this.dived = -9; this.buf = 0; this.gliding = false; this.used = 0; this.bursts = 0; this.wasAir = 0; this.high = 0; }
  // ---------------------------------------------------------------- building
  put(o) { this.beds.push(o); return o; }
  strip(line, u0, u1, width, o = {}) { return this.put({ k: 'strip', line, u0, u1, r: width / 2, look: 'leaf', ...o }); }
  disc(s, x, z, r, o = {}) { const n = s.d(x, z); return this.put({ k: 'disc', n, r, look: 'leaf', ...o }); }
  on(s, o = {}) { s.leafy = this.put({ k: 'top', s, look: 'leaf', ...o }); return s; }
  wall(s, x, z, turn, width, y0, y1, o = {}) { const n = s.axes(turn), up = s.n.clone(); return this.climb({ k: 'wall', o: s.p(x, 0, z), n, up, e: V().crossVectors(up, n), x0: -width / 2, x1: width / 2, y0, y1, ...o }); }
  round(s, r, a0, a1, y0, y1, o = {}) { return this.climb({ k: 'round', site: s, o: s.p(0, 0, 0), up: s.n.clone(), r, full: a1 - a0 >= 360, x0: a0 * D * r, x1: a1 * D * r, y0, y1, ...o }); }
  climb(o) { const b = { look: 'ivy', ...o }; this.walls.push(b); const p = this.at(b, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0, V()); b.mid = p; b.ext = Math.hypot(b.k === 'round' ? Math.min(b.r * 2, b.x1 - b.x0) : (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2) + 2.5; return b; }
  // ---------------------------------------------------------------- where is what
  // the bed under the feet: p on the ground (on: null) or on a solid
  bed(p, on, rim = 0) { if (on) return on.leafy || null; const d = this.a.copy(p).normalize(), R = this.w.land.R; for (const b of this.beds) { if (b.k === 'disc') { if (b.n.distanceTo(d) * R < b.r + rim) return b; } else if (b.k === 'strip') { const [e, u] = b.line.near(d), end = rim / b.line.len; if (e < b.r + rim && u > b.u0 - end && u < b.u1 + end) return b; } } return null; }
  // a point on a wall: x along it, y up, d out from it
  at(b, x, y, d, out) { if (b.k === 'wall') return out.copy(b.o).addScaledVector(b.e, x).addScaledVector(b.up, y).addScaledVector(b.n, d); const a = x / b.r, s = b.site; return out.copy(b.o).addScaledVector(s.e1, Math.sin(a) * (b.r + d)).addScaledVector(s.e2, Math.cos(a) * (b.r + d)).addScaledVector(b.up, y); }
  out(b, x, o) { if (b.k === 'wall') return o.copy(b.n); const a = x / b.r; return o.copy(b.site.e1).multiplyScalar(Math.sin(a)).addScaledVector(b.site.e2, Math.cos(a)); }
  along(b, x, o) { return b.k === 'wall' ? o.copy(b.e) : o.copy(b.site.e1).multiplyScalar(Math.cos(x / b.r)).addScaledVector(b.site.e2, -Math.sin(x / b.r)); }
  // how thick the leaves are here, over the floor under your feet (as leafbeds.js draws them)
  thick(b, p) { const h = b.h || 0.55, R = this.w.land.R, d = this.a.copy(p).normalize(); if (b.k === 'strip') { const [e, u] = b.line.near(d), k = Math.min(1, e / b.r), end = Math.sqrt(clamp(Math.min(u - b.u0, b.u1 - u) * b.line.len / b.r, 0, 1)); return h * Math.max(0, 1 - k ** 2.6) ** 0.6 * end; } const s = b.s; if (b.k === 'disc' ? b.heap : s && s.r && b.heap) { const n = b.k === 'disc' ? b.n : null, q = n ? n.distanceTo(d) * R / b.r : 0.5; return h * Math.max(0, 1 - q * q) ** 0.72; } return h; }
  local(b, p, q = this.q) { const v = this.c.subVectors(p, b.o); if (b.k === 'wall') { q[0] = v.dot(b.e); q[1] = v.dot(b.up); q[2] = v.dot(b.n); return q; } const x = v.dot(b.site.e1), z = v.dot(b.site.e2); let a = Math.atan2(x, z); const m = (b.x0 + b.x1) / 2 / b.r; while (a < m - Math.PI) a += 2 * Math.PI; while (a > m + Math.PI) a -= 2 * Math.PI; q[0] = a * b.r; q[1] = v.dot(b.up); q[2] = Math.hypot(x, z) - b.r; return q; }
  inside(b, x, y, e = 0) { return y > b.y0 - e && y < b.y1 + e && (b.full || (x > b.x0 - e && x < b.x1 + e)); }

  // ---------------------------------------------------------------- before the body moves
  before(dt, inp) {
    const w = this.w, b = w.body, m = b.m, k = m.k, k0 = this.k0; this.buf = inp.press ? LEAF.buffer : Math.max(0, this.buf - dt); this.held = inp.held; if (m.airborne) this.high = Math.max(this.high, b.h);
    if (b.ride) { this.in = null; this.gliding = false; k.run = k0.run; k.gFall = k0.gFall; return inp; }
    if (this.in && !m.airborne) {
      k.run = this.in.k === 'strip' ? LEAF.swim : clamp(2.2 + 1.9 * (this.in.r || (this.in.s && (this.in.s.r || this.in.s.w)) || 3), 6, LEAF.swim); k.acc = LEAF.acc; k.turn = LEAF.turn; if (this.buf > 0) { this.burst(); return { ...inp, press: false, duckPress: false, duck: false }; } return { ...inp, press: false, duckPress: false, duck: false };
    }
    k.acc = k0.acc; k.turn = k0.turn;
    // coming down on leaves: the press is for the leaves, not for the feet
    let q = inp; if (m.airborne && m.vy < 0 && this.buf > 0) { const f = w.land.floor(b.pos, b.h, 0.1); if (b.h - f < 0.4 - m.vy * LEAF.buffer && this.bed(b.pos, w.land.on)) { m.buf = 0; q = { ...inp, press: false }; } }
    const g = m.airborne && inp.held && m.vy < -0.4 && !(b.lift > 0) && (m.mode === 'jump' || m.mode === 'fall' || m.mode === 'wall' || m.mode === 'leap') && b.airT > 0.12; if (g && !this.gliding) w.emit('leafy', 'glide', {}); this.gliding = g; k.run = g ? LEAF.glideRun : m.airborne && this.bursts && w.t - this.last < 2.4 ? LEAF.out : k0.run; k.gFall = g ? 9 : k0.gFall; if (g && m.mode !== 'fall') { m.mode = 'fall'; m.stage = 0; } if (g && !this.carry(dt)) m.vy = Math.max(m.vy, -LEAF.glide);
    if (m.airborne && !(m.vy < 1 && this.aid(dt, inp))) this.pull(dt, inp); return q;
  }
  // through rings in the air: whoever flies at the next one is carried there, a little to the side and at the right height
  carry(dt) {
    const w = this.w, b = w.body, g = w.goals.find(q => q.rings && q.run > 0); if (!g) return false; const v0 = this.b.copy(b.vh).add(b.push); let n = null, best = 26; for (const q of g.notes) { if (q.got) continue; const d = q.distanceTo(b.pos); if (d < best && this.c.copy(q).sub(b.pos).dot(v0) > 0) { best = d; n = q; } } const R = w.land.R; if (!n) return false; const c = this.c.copy(n).sub(b.pos); b.drop(c); const l = c.length(), v = this.b.copy(b.vh).add(b.push); b.drop(v); const s = v.length(); if (l < 0.6 || l > 22 || s < 3 || v.dot(c) < 0.55 * s * l) return false;
    const T = l / s, down = clamp((b.h + 0.8 - (n.length() - R)) / T, 0.2, 6.5); b.m.vy += (-down - b.m.vy) * Math.min(1, dt * 6); c.addScaledVector(v, -c.dot(v) / (s * s)); const o = c.length(); if (o > 0.05) b.pos.addScaledVector(c, Math.min(3.2, o / Math.max(0.25, T)) / o * dt).setLength(R + b.h); return true;
  }
  // will you come down just beside a heap? Then a little over, so that you come down in it. Never against your own stick
  aid(dt, inp) {
    const w = this.w, b = w.body, m = b.m, R = w.land.R; if (m.mode === 'stomp' || b.lift > 0) return false; if (this.aidTop(dt, inp)) return true; const v = this.b.copy(b.vh).add(b.push), h = b.h - w.land.gd(b.up), g = this.gliding ? 0.01 : m.k.gFall, vy = -m.vy, T = this.gliding ? h / LEAF.glide : (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * h))) / g; if (T > 1.6 || T < 0.05) return false; const at = this.a.copy(b.pos).addScaledVector(v, T).normalize();
    for (const o of this.beds) if (o.k === 'disc') { const d = o.n.distanceTo(at) * R; if (d < o.r * 0.7 || d > o.r + LEAF.aid) continue; const c = this.c.copy(o.n).sub(at).multiplyScalar(R); b.drop(c); const l = c.length(); if (inp.dir && c.dot(inp.dir) < -0.3 * l) return false; c.multiplyScalar(Math.min(5, (l - o.r * 0.5) / Math.max(0.12, T)) / l); b.pos.addScaledVector(c, dt).setLength(R + b.h); return true; } return false;
  }
  // the same for leaves up high: treetops, trays, open books
  aidTop(dt, inp) {
    const w = this.w, b = w.body, m = b.m, R = w.land.R, v = this.b.copy(b.vh).add(b.push), vy = -m.vy, g = this.gliding ? 0.01 : m.k.gFall; for (const o of this.beds) {
      if (o.k !== 'top' || o.ring || o.s.off) continue; const s = o.s, h = b.h - s.h, r = s.r || Math.min(s.w, s.l); if (h < -0.2 || h > 14) continue; const c = this.c.copy(s.n).multiplyScalar(R + s.h).addScaledVector(s.e1, s.ox || 0).addScaledVector(s.e2, s.oz || 0).sub(b.pos); b.drop(c); const near = c.length(); if (near > r + 9 || (inp.dir && c.dot(v) < 0)) continue;   // (never back to where you come from)
     
      const T = this.gliding ? Math.max(0, h) / LEAF.glide : (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * Math.max(0, h)))) / g; if (T > 1.4) continue; if (s.vel) c.addScaledVector(s.vel, T); c.addScaledVector(v, -T); const l = c.length(); if (l < r * 0.72 || l > r + LEAF.aid + 1) continue; if (inp.dir && c.dot(inp.dir) < -0.45 * l) continue;
      c.multiplyScalar(Math.min(6.5, (l - r * 0.55) / Math.max(0.12, T)) / l); b.pos.addScaledVector(c, dt).setLength(R + b.h); return true;
    } return false;
  }
  // and ivy: flying past it, no more than an arm and a half away, you are drawn to it
  pull(dt, inp) {
    const w = this.w, b = w.body, m = b.m; if (m.mode === 'stomp' || m.mode === 'ledge' || m.vy > 9 || b.lift > 0) return; for (const o of this.walls) {
      if (o.off || o.mid.distanceToSquared(b.pos) > o.ext * o.ext || !b.can(o)) continue; const q = this.local(o, b.pos); if (q[2] < 0.3 || q[2] > 2.6 || !this.inside(o, q[0], q[1] + 0.5, 0.2)) continue; const n = this.out(o, q[0], this.a); b.drop(n).normalize(); const v = this.b.copy(b.vh).add(b.push); if (v.dot(n) > 2.5 || !inp.dir || inp.dir.dot(n) > 0.3) continue; b.pos.addScaledVector(n, -Math.min(3.6, q[2] * 4) * dt).setLength(w.land.R + b.h); return;
    }
  }
  burst() {
    const w = this.w, b = w.body, m = b.m, soon = w.t - this.dived < LEAF.chain; this.stage = soon ? Math.max(Math.min(2, this.stage + (this.bursts ? 1 : 0)), this.fallen || 0) : 0; this.buf = 0; this.bursts++; const from = this.in; this.in = null; b.on = null; b.speed = Math.min(b.speed, 9.2); b.push.set(0, 0, 0); m.launch((from && from.burst ? from.burst : LEAF.burst[this.stage])); m.stage = 2; this.last = w.t; this.high = b.h; w.emit('leafy', 'burst', { stage: this.stage, bed: from }); if (w.def.burst) w.def.burst(w, this.stage, from);
  }
  // ---------------------------------------------------------------- and after
  after(dt, inp) {
    const w = this.w, b = w.body, m = b.m; if (b.ride) { this.wasAir = 0; return; }
    if (m.airborne) { this.wasAir += dt; this.in = null; this.grab(inp); return; }
    if (m.mode === 'slide' || m.mode === 'ground' || m.mode === 'crouch') {
      const was = this.in, air = this.wasAir; this.wasAir = 0; const bed = this.bed(b.pos, b.on, was ? 0 : -0.15);
      if (bed && !was) { const down = this.high - b.h, deep = clamp(down / 9, 0, 1); this.fallen = LEAF.fall.filter(x => down > x).length; m.mode = 'ground'; m.stage = 0; m.chainT = 0; if (air > 0.25) { if (!(w.t - this.last < 3.2)) { this.bursts = 0; this.stage = 0; } this.dived = w.t; } else { this.bursts = 0; this.stage = 0; this.dived = -9; if (inp.dir) b.speed = Math.max(b.speed, 8.5); } this.used++; this.in = bed; w.emit('leafy', 'dive', { deep, air, bed }); if (bed.onin) bed.onin(w, deep); }
      else if (!bed && was) { this.in = null; b.m.k.run = this.k0.run; w.emit('leafy', 'out', { bed: was }); if (b.speed > 6 && !b.on) { m.launch(4.6); m.stage = 0; } }
      else this.in = bed; this.high = b.h; if (!this.in) this.grab(inp);
    }
  }
  // hold of the ivy: in the air it is enough to touch it, on the ground you have to want to
  grab(inp) {
    const w = this.w, b = w.body, m = b.m; if (m.mode === 'ledge' || m.mode === 'stomp') return; for (const o of this.walls) {
      if (o.off || o.mid.distanceToSquared(b.pos) > o.ext * o.ext || !b.can(o)) continue; const q = this.local(o, b.pos), y = q[1] + 0.5; if (q[2] < -0.6 || q[2] > LEAF.reach || !this.inside(o, q[0], y, 0.35)) continue; const n = this.out(o, q[0], this.a); b.drop(n).normalize(); const to = inp.dir ? -inp.dir.dot(n) * inp.mag : 0, v = this.b.copy(b.vh).add(b.push).dot(n); if (m.airborne ? !(to > 0.15 || v < -1.5) || (m.vy > 9 && to < 0.3) || y > o.y1 - 0.3 && m.vy > 2 : !(to > 0.55)) continue;
      const vx = b.vh.dot(this.along(o, q[0], this.b)); m.stage = 0; m.vy = 0; m.buf = 0; this.gliding = false; b.ride = { k: 'ivy', o, L: this, x: q[0], y: clamp(y, o.y0 + 0.05, o.y1 - 0.05), vx: vx * 0.5, vy: Math.max(0, m.vy * 0.4) + 3, t: 0, d: q[2], hold: inp.ax !== undefined && inp.dir ? [inp.ax, inp.ay] : null, cam: { auto: 3.4, dist: 1.2 }, step: ivy }; this.bursts = 0; this.stage = 0; w.emit('leafy', 'grab', { wall: o }); return;
    }
  }
}
// on the ivy. The stick: up is up. (If you ran into the wall sideways, that way goes on being up until you let go)
function ivy(b, dt, inp) {
  const L = this.L, o = this.o, w = L.w, n = L.out(o, this.x, L.a), e = L.along(o, this.x, L.b); this.t += dt; let ux = 0, uy = 0;
  if (inp.dir) { if (inp.ax !== undefined) { const l = Math.hypot(inp.ax, inp.ay) || 1; if (this.hold && (this.hold[0] * inp.ax + this.hold[1] * inp.ay) / (Math.hypot(...this.hold) || 1) / l > 0.8) uy = inp.mag; else { this.hold = null; const r = inp.right ? inp.right.dot(e) : 1; if (Math.abs(r) > 0.25 || !this.sg) this.sg = Math.sign(r) || 1; ux = inp.ax / Math.max(1, l) * this.sg; uy = inp.ay / Math.max(1, l); } } else { uy = clamp(-inp.dir.dot(n) * 1.3, -1, 1) * inp.mag; ux = inp.dir.dot(e) * inp.mag; } } else this.hold = null;
  const k = 1 - Math.exp(-dt * 13), v = LEAF.climb; this.vx += (ux * v - this.vx) * k; this.vy += (uy * v - this.vy) * k; let x = this.x + this.vx * dt, y = this.y + this.vy * dt; this.d += (0.3 - this.d) * Math.min(1, dt * 14);
  if (!L.inside(o, x, y)) for (const q of L.walls) { if (q === o || q.k !== o.k || (o.k === 'round' ? q.site !== o.site || Math.abs(q.r - o.r) > 0.3 : q.n.dot(o.n) < 0.99)) continue; const p = L.local(q, L.at(o, x, y, 0, V())); if (Math.abs(p[2]) < 0.4 && L.inside(q, p[0], p[1])) { this.o = q; this.x = p[0]; this.y = p[1]; return ivy.call(this, b, 0, inp); } }   // (on to the next patch)
  if (!o.full && (x < o.x0 + 0.25 || x > o.x1 - 0.25)) { x = clamp(x, o.x0 + 0.25, o.x1 - 0.25); this.vx = 0; }
  const leave = (up, out, why, side = 0) => { L.at(o, x, this.y - 0.5, this.d, b.pos); const u = b.up.copy(b.pos).normalize(), d = b.a.copy(n).multiplyScalar(out).addScaledVector(e, side); b.free(d.clone(), up); void u; b.pos.setLength(b.pos.length()); L.high = b.h; L.last = w.t; w.emit('leafy', why, { wall: o }); return false; };
  if (inp.press && this.t > 0.22) { const s = inp.dir ? clamp(inp.dir.dot(e), -1, 1) : 0; this.x = x; return leave(LEAF.offUp, LEAF.offOut, 'off', s * 4); }
  if (y > o.y1 && this.vy > 0) { if (o.over === false) { y = o.y1; this.vy = 0; } else { this.x = x; this.y = o.y1 + 0.3; return leave(o.up1 || LEAF.over, -(o.in ?? LEAF.overIn), 'over'); } }
  if (y < o.y0) { y = o.y0; if (this.vy < -1 || uy < -0.3) { this.x = x; this.y = y; b.no.set(o, w.t + 0.5); return leave(0, 1.5, 'down'); } this.vy = 0; }
  this.x = x; this.y = y; L.at(o, x, y - 0.5, this.d, b.pos); b.up.copy(b.pos).normalize(); b.fwd.copy(L.out(o, x, L.a)).negate(); b.flat(b.fwd); b.speed = Math.hypot(this.vx, this.vy); b.vh.set(0, 0, 0); b.m.mode = 'fall'; b.m.vy = 0; b.m.t = 0; this.roll = Math.atan2(-this.vx, Math.max(0.5, Math.abs(this.vy)) * Math.sign(this.vy || 1)); return true;
}
void THREE;
