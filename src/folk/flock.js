// The statue's pigeons with nothing drawn (statue.js draws them, tools/folk-check.mjs plays them in node): they fly in from all sides,
// land on the grass, walk up and sit on him. You frighten them by running at them, jumping and stomping. They are not fools: the
// same fuss from the same place frightens less each time (used), so standing by him and stomping is not enough: move about.
import { fright } from './rules.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const STOMP = 7, LAND = 3.4;      // m: how far a stomp and a hard landing carry when they are news
export const swarm = (el, out = {}) => { out.want = el < 1 ? 1 : Math.min(11, 4 + Math.floor(el / 4)); out.bold = clamp((el - 6) / 30) * 0.7; return out; };   // el s into the forty: how many keep coming, and how many of ten fly straight to him
export const USED = { near: 3, less: 0.55, back: 7 };   // the same place: within this many metres; what is left of it each time; s until one is forgotten
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Flock {
  // at: the statue { x, z }; perch: where they can sit on him, [{ x, y, z }]
  constructor(at, n) { this.at = at; this.B = []; this.bold = 0; this.boom = null; this.used = 0; this.ux = this.uz = 1e9; for (let i = 0; i < n; i++) this.B.push({ i, mode: 'away', t: i * 0.7, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ph: i * 1.7, peck: 0, walk: 0, spot: null }); }   // (bold: how many of ten do without the walk and come straight down onto him)
  floor() { return 0; }
  free() { const L = this.perch.filter(p => !this.B.some(b => b.spot === p)); return L[Math.floor(Math.random() * L.length)] || null; }
  sitting() { let k = 0; for (const b of this.B) if (b.mode === 'sit') k++; return k; }
  // how much a fuss at (x, z) is still worth, 0..1
  news(x, z) { return Math.hypot(x - this.ux, z - this.uz) < USED.near ? Math.pow(USED.less, this.used) : 1; }
  // a stomp or a hard landing; r: how far it carries when new
  fuss(x, z, r) { const same = Math.hypot(x - this.ux, z - this.uz) < USED.near, k = this.news(x, z); this.boom = { x, z, r: r * k }; if (same) this.used++; else { this.used = 1; this.ux = x; this.uz = z; } this.calm = USED.back; }
  // from where it is to there, in T seconds, rising `top` on the way
  fly(b, x, y, z, T, top, then) { Object.assign(b, { mode: 'fly', x0: b.x, y0: b.y, z0: b.z, x1: x, y1: y, z1: z, u: 0, T, top, then }); }
  arrive(b, a) { const A = this.at, r = 26 + Math.random() * 8, R = 7.6 + Math.random() * 1.6; b.x = A.x + Math.sin(a) * r; b.z = A.z + Math.cos(a) * r; b.y = 7 + Math.random() * 4; const p = Math.random() < this.bold && this.free(); if (p) { b.spot = p; this.fly(b, p.x, p.y, p.z, 2.8, 0, 'sit'); return; } const x = A.x + Math.sin(a) * R, z = A.z + Math.cos(a) * R; this.fly(b, x, this.floor(x, z), z, 2.1, 0, 'walk'); }
  scare(b, px, pz) { let dx = b.x - px, dz = b.z - pz; const l = Math.hypot(dx, dz) || 1, r = 24; b.spot = null; this.fly(b, b.x + dx / l * r + (Math.random() - 0.5) * 12, 8 + Math.random() * 5, b.z + dz / l * r + (Math.random() - 0.5) * 12, 2.3, 1.5, 'away'); b.t = 1.2 + Math.random() * 1.4; if (this.onFlap) this.onFlap(b, 1); }
  allOff() { const A = this.at; for (const b of this.B) if (b.mode === 'walk' || b.mode === 'sit' || b.mode === 'stay') this.scare(b, A.x + (Math.random() - 0.5), A.z + (Math.random() - 0.5)); }
  // P: you { x, y, z, speed, air, dive, gone }. want: how many keep coming; busy: the request is on
  think(dt, want, busy, P) {
    const A = this.at; if (this.used > 0 && (this.calm -= dt) <= 0) { this.used--; this.calm = USED.back; }
    const k = this.news(P.x, P.z), R = fright(P.speed, false, P.dive) + (P.air ? (fright(P.speed, true, P.dive) - fright(P.speed, false, P.dive)) * k : 0), low = P.y < 4, boom = this.boom; this.boom = null; let out = 0;
    for (const b of this.B) if (b.mode !== 'away') out++;
    for (const b of this.B) {
      const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz), sat = b.mode === 'sit';
      if ((b.mode === 'walk' || sat || b.mode === 'stay') && !P.gone) { if ((low && d < R - (sat ? 0.2 : 0)) || (boom && Math.hypot(b.x - boom.x, b.z - boom.z) < boom.r)) { this.scare(b, P.x, P.z); if (busy && this.onScare) this.onScare(b); continue; } }
      if (b.mode === 'away') { b.t -= dt; if (b.t <= 0 && out < want) { this.a = (this.a === undefined ? Math.random() * 6.28 : this.a + 2.4 + (Math.random() - 0.5) * 0.9); this.arrive(b, this.a); out++; } continue; }
      if (b.mode === 'fly') {
        b.u = Math.min(1, b.u + dt / b.T); const e = ease(b.u), ox = b.x, oy = b.y, oz = b.z; b.x = b.x0 + (b.x1 - b.x0) * e; b.z = b.z0 + (b.z1 - b.z0) * e; b.y = b.y0 + (b.y1 - b.y0) * e + Math.sin(e * Math.PI) * b.top;
        const vx = b.x - ox, vz = b.z - oz; if (vx * vx + vz * vz > 1e-7) { b.yaw += wrap(Math.atan2(vx, vz) - b.yaw) * Math.min(1, dt * 12); b.pitch = clamp((oy - b.y) / Math.max(0.02, Math.hypot(vx, vz)) * 0.6, -0.7, 0.5); } b.ph += dt * (b.y > oy || b.u > 0.8 ? 46 : 26);
        if (b.u >= 1) { b.mode = b.then; b.pitch = 0; if (b.mode === 'walk') b.t = 0.3 + Math.random() * 0.5; if (b.mode === 'sit') { b.t = 0; if (busy) { if (this.onCoo) this.onCoo(); if (this.onSit) this.onSit(b.spot); } } }
      } else if (b.mode === 'walk') {   // a few steps, a look, a few steps; and up
        const tx = A.x - b.x, tz = A.z - b.z, l = Math.hypot(tx, tz); b.t -= dt; const go = b.t < 0; if (b.t < -1.5) b.t = 0.25 + Math.random() * 0.4; b.yaw += wrap(Math.atan2(tx, tz) - b.yaw) * Math.min(1, dt * 7); b.walk += ((go ? 1 : 0) - b.walk) * Math.min(1, dt * 9); b.peck += ((go ? 0 : 0.6 + 0.4 * Math.sin(b.ph * 2)) - b.peck) * Math.min(1, dt * 10); b.ph += dt * (go ? 15 : 6);
        if (go) { const v = busy ? 2.1 : 0.7; b.x += tx / l * v * dt; b.z += tz / l * v * dt; } b.y = this.floor(b.x, b.z);
        if (l < 1.75) { const p = this.free(); if (p) { b.spot = p; b.walk = b.peck = 0; this.fly(b, p.x, p.y, p.z, 0.75, 0.5, 'sit'); if (this.onFlap) this.onFlap(b, 0.5); } else b.mode = 'stay'; }
      } else { b.ph += dt * 5; b.walk = 0; b.peck += ((Math.sin(b.ph * 0.35 + b.i * 2) > 0.45 ? 0.7 + 0.3 * Math.sin(b.ph * 2.4) : 0) - b.peck) * Math.min(1, dt * 9); if (sat) b.yaw += Math.sin(b.ph * 0.4) * dt * 0.4; if (!busy && Math.random() < dt * 0.012) this.scare(b, b.x + 1, b.z); }
    }
  }
}
