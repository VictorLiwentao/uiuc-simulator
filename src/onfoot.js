// On foot outdoors: the moves of moves.js against the campus's walls, ledges and roofs. player.js hands over here when
// nobody is riding, flying or indoors. A height is the drawn roof where one was measured (solids.js) and the blocker's own
// top otherwise; what is too thin to stand on (a lamp post, a fence, a trunk) only blocks.
import { Collision } from './collision.js';
import { Moves } from './moves.js';
import { FootPose } from './footpose.js';
import { plantFeet } from './footing.js';
import { footDims } from './player.js';
import { bus } from './bus.js';

// the drawn tops of blockers that are no buildings (npm run tops), once they are here
let TOPS = null; const getTops = () => { if (TOPS === null) { TOPS = {}; import('./block-tops.js').then(m => { TOPS = m.default; }, () => { TOPS = {}; }); } return TOPS; };
const topOf = (p) => { if (p.stand !== undefined) return p.stand; const T = getTops(), k = Math.round((p.minx + p.maxx) * 2.5) + ',' + Math.round((p.minz + p.maxz) * 2.5), v = T[k]; if (v === undefined) return p.h; if (v) p.h = v / 100; return (p.stand = v / 100); };
const THIN = 0.42, LOW = 0.3;   // (LOW: a kerb: the drawn ground sees to it)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sm = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export class OnFoot {
  constructor(P) {
    this.P = P; this.m = new Moves(); this.pose = new FootPose(); this.wall = null; this.last = P.pos.clone(); this.camY = 0; this.input = { press: false, held: false, duckPress: false, duck: false, mag: 0, sprint: false };
    this.m.on.any = (k, d) => this.did(k, d); this.lastWall = null; this.grounded = true;
  }
  // the highest thing to stand on under (x, z) that feet at y (plus up) are above
  floor(x, z, y, up = 0.2) {
    const C = this.P.collision; let top = 0;
    C.near(x, z, (p) => {
      if (p.water || p.bare || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
      const hf = p.rec && p.rec.hf, h = p.rec ? p.h : topOf(p); if ((hf ? p.rec.top : h) <= top || (!hf && (h > y + up || Math.min(p.maxx - p.minx, p.maxz - p.minz) < THIN))) return;
      if (!hf && C.covered(p)) return;
      if (!Collision.pip(x, z, p.outer) || p.holes.some(h => Collision.pip(x, z, h))) return;
      const t = hf ? C.top(p.rec, x, z) : h; if (t > top && t <= y + up) top = t;
    });
    return top < LOW ? 0 : top;
  }
  // (someone put the player elsewhere, or another way of moving hands back)
  sync() { const P = this.P, m = this.m; m.reset(); this.wall = null; this.lastWall = null; this.pose.reset(); if (!P.onGround) { m.mode = 'fall'; m.vy = P.vy; m.air = 1; } this.camY = P.pos.y; this.last.copy(P.pos); }
  did(k, d) {
    const P = this.P;
    if (k === 'wall') { const f = this.wallN(d.n); P.facing = Math.atan2(f[0], -f[1]); this.lastWall = d.n; this.wall = null; }
    if (k === 'land' || k === 'stompland' || k === 'slide') { this.lastWall = null; if (d.hard > 3 && k !== 'slide') { P.landA = k === 'stompland' ? 1 : Math.min(1, (d.hard - 2.5) / 14); P.landT = 0; } }
    if (k === 'ledge') this.from = P.pos.clone();
    if (/^jump|^wall|^stompjump/.test(k)) this.pose.jumped(k);
    bus.emit('move', { k, hard: d && d.hard || 0, x: P.pos.x, y: P.pos.y, z: P.pos.z });
  }
  // off a wall: straight out, keeping a little of the way you were going along it
  wallN(n) { const P = this.P, fx = Math.sin(P.facing), fz = -Math.cos(P.facing), a = fx * n[0] + fz * n[1], tx = fx - a * n[0], tz = fz - a * n[1], x = n[0] + tx * 0.55, z = n[1] + tz * 0.55, l = Math.hypot(x, z) || 1; return [x / l, z / l]; }

  update(dt, input, camYaw, ext) {
    const P = this.P, m = this.m, C = P.collision, I = this.input, r = P.radius, stun = P.stun > 0, T = P.toys;
    if (T && T.slide.on) { if (T.ride(dt, input)) return P.speed; this.last.copy(P.pos); }   // (sliding along a rail: src/play)
    if (P.pos.distanceToSquared(this.last) > 1 || this.away) { this.away = false; this.sync(); }
    if (!P.onGround && this.grounded && !m.airborne) { m.mode = 'fall'; m.t = 0; m.vy = P.vy; m.air = 1; m.stage = 0; }   // (thrown up by something else)
    let [ax, ay] = stun ? [0, 0] : input.axis(); const mag = Math.min(1, Math.hypot(ax, ay)); if (mag > 0.02) P.sitting = false;
    const fx = Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = Math.sin(camYaw); let dx = fx * ay + rx * ax, dz = fz * ay + rz * ax; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    I.press = !stun && input.wasPressed('Space'); I.held = input.keys.has('Space'); I.duckPress = !stun && input.wasPressed('KeyC'); I.duck = !stun && input.keys.has('KeyC'); I.mag = mag > 0.02 ? mag : 0; I.sprint = input.isSprint();
    if (I.press) P.sitting = false;
    m.k.walk = 3 * P.boost; m.k.run = 7 * P.boost;
    // ---- which way
    const turn = m.turning; if (I.mag && turn) { const d = wrap(Math.atan2(dx, -dz) - P.facing); P.facing += Math.abs(d) > 2.4 && !m.airborne && P.speed < 1.5 ? d : d * Math.min(1, dt * turn); }
    const hx = Math.sin(P.facing), hz = -Math.cos(P.facing);
    // ---- what the hands reach
    let wall = null, ledge = null; const W = this.wall;
    if (W && m.airborne) {
      const px = P.pos.x - W[0] * (r + 0.25), pz = P.pos.z - W[1] * (r + 0.25), to = I.mag ? -(dx * W[0] + dz * W[1]) * I.mag : 0;
      if (C.inside(px, pz, P.pos.y + 0.9)) { const same = this.lastWall && this.lastWall[0] * W[0] + this.lastWall[1] * W[1] > 0.9; wall = { n: W, toward: Math.max(to, m.mode === 'leap' ? -(hx * W[0] + hz * W[1]) : 0), same }; }
      if (to > 0.3 || (m.mode === 'leap' || m.mode === 'dive')) {
        const lx = P.pos.x - W[0] * (r + 0.45), lz = P.pos.z - W[1] * (r + 0.45), top = this.floor(lx, lz, P.pos.y, m.k.ledgeHi), up = top - P.pos.y;
        if (up > m.k.ledgeLo && up < m.k.ledgeHi && !C.inside(lx, lz, top + 0.25) && !C.inside(lx, lz, top + 1.4)) ledge = { up, top, x: lx, z: lz };
      }
    }
    if (W && !W.used && (m.mode === 'dive' || m.mode === 'leap') && !ledge && -(hx * W[0] + hz * W[1]) > 0.7) { W.used = true; if (m.mode === 'dive') { P.speed = 0; m.mode = 'fall'; m.stage = 0; m.vy = Math.min(m.vy, 1); bus.emit('move', { k: 'bonk', hard: 0, x: P.pos.x, y: P.pos.y, z: P.pos.z }); } }
    // ---- the rules
    const fl0 = this.floor(P.pos.x, P.pos.z, P.pos.y, 0.35), on = m.airborne ? P.pos.y <= fl0 + 0.002 && m.vy <= 0 : P.pos.y - fl0 < 0.42, y0 = P.pos.y;
    P.speed = m.step(dt, I, { ground: on, speed: P.speed, wall, ledge });
    if (wall && wall.same && m.t === 0 && m.mode === 'wall') m.vy *= 0.74;   // (one wall alone is no staircase)
    // ---- going there
    let moved = 0;
    if (m.mode === 'ledge') {
      const L = m.ledge, u = Math.min(1, m.t / m.k.ledgeT), F = this.from, v = sm(u / 0.72), w = sm((u - 0.5) / 0.5);
      P.pos.set(F.x + (L.x - F.x) * w, F.y + (L.top - F.y) * v, F.z + (L.z - F.z) * w); this.wall = null; P.onGround = false;
    } else {
      const mv = Math.min(P.speed, 30), nx = P.pos.x + (Math.sin(P.facing) * mv + (ext ? ext.x : 0)) * dt, nz = P.pos.z + (-Math.cos(P.facing) * mv + (ext ? ext.z : 0)) * dt;
      let [cx, cz, hit] = C.resolve(nx, nz, r, P.pos.y);
      // (where solids overlap, or a roof's low corner becomes a wall on the way down, the nearest way out can be metres off: slide there, no jump cut)
      { const ex = cx - nx, ez = cz - nz, l = Math.hypot(ex, ez), most = Math.max(Math.abs(mv), 9) * dt + 0.06; if (l > most) { cx = nx + ex / l * most; cz = nz + ez / l * most; } }
      if (hit) { const ex = cx - nx, ez = cz - nz, l = Math.hypot(ex, ez); if (l > 1e-5) { const n = [ex / l, ez / l]; if (!this.wall || this.wall[0] * n[0] + this.wall[1] * n[1] < 0.95) this.wall = n; this.wallAt = P.t; } } else if (this.wall && P.t - this.wallAt > 0.08) this.wall = null;
      moved = Math.hypot(cx - P.pos.x, cz - P.pos.z); P.pos.x = cx; P.pos.z = cz;
      if (m.airborne) { P.pos.y += m.vy * dt; const fl = this.floor(cx, cz, Math.max(P.pos.y, y0), 0.2); if (P.pos.y <= fl && m.vy <= 0) P.pos.y = fl; }
      else { const fl = this.floor(cx, cz, P.pos.y, 0.35); if (P.pos.y - fl < 0.42) P.pos.y = fl; }
      P.onGround = !m.airborne;
    }
    P.vy = m.vy; this.grounded = P.onGround; if (T && m.airborne && m.mode !== 'ledge') T.over(y0, input);
    if (P.stun > 0) P.stun -= dt;
    if (P.onGround && m.mode !== 'slide') P.phase += moved / (P.speed > 3.5 ? 2.3 : 1.45) * Math.PI * 2;
    // the camera does not hop along with every jump: it waits for the landing, unless you leave its frame
    const y = P.pos.y; this.camY += ((P.onGround || m.mode === 'ledge' ? y : Math.min(Math.max(this.camY, y - 1.15), y + 0.35)) - this.camY) * (1 - Math.exp(-dt * (P.onGround ? 9 : 14))); P.camY = this.camY;
    this.last.copy(P.pos); this.draw(dt); return moved / Math.max(dt, 1e-4);
  }
  draw(dt) {
    const P = this.P, m = this.m, S = P.surface; P.obj.position.copy(P.pos); P.obj.rotation.y = Math.PI - P.facing;
    // on the drawn ground (kerbs, the fold of the land), fading out with height
    const up = P.pos.y > LOW ? 0 : 1; let h = up ? S.stand(P.pos.x, P.pos.z, Math.sin(P.facing), -Math.cos(P.facing)) : 0;
    if (up && P.onGround && P.speed < 0.3 && P.feet) for (let i = 0; i < 2; i++) if (P.feet[i] < h) h = Math.max(P.feet[i], h - 0.2);
    P.gy = P.gy === undefined ? h : P.gy + (h - P.gy) * Math.min(1, dt * (h > P.gy ? 24 : 12)); P.gp = (P.gp || 0) * Math.max(0, 1 - dt * 16);
    P.obj.position.y += P.gy; P.leanG.rotation.x = P.gp; P.leaner.update(dt, P.facing, m.airborne ? 0 : P.speed, false, P.leanG, null);
    let land = 0;
    if (P.landA > 0 && P.onGround) { P.landT += dt; const u = P.landT; land = P.landA * (u < 0.06 ? sm(u / 0.06) : 1 - sm((u - 0.06) / 0.26)); if (u > 0.32) P.landA = 0; }
    const walk = 3 * P.boost, run = 7 * P.boost, v = Math.max(0, P.speed), s01 = Math.min(2, v / walk > 1 ? 1 + (v - walk) / (run - walk) : v / walk);
    const acc = (P.speed - (P._spd0 ?? P.speed)) / Math.max(dt, 1e-3); P._spd0 = P.speed; const lt = !P.onGround || P.sitting ? 0 : acc > 4 ? 0.09 : acc < -4 && P.speed > 1.2 ? -0.13 : 0; P.leanB = (P.leanB || 0) + (lt - (P.leanB || 0)) * Math.min(1, dt * (lt ? 9 : 5));
    if (this.pose.char !== P.char || this.pose.hips !== P.char.hips) { this.pose.bind(P.char); }
    const act = this.pose.update(dt, m, { t: P.t, walk: () => P.char.pose(P.phase, s01, P.t, 0, P.sitting ? 1 : 0, land, P.leanB) });
    if (P.waveT > 0) { P.waveT -= dt; P.waveArm(Math.max(0, P.waveT)); }
    if (!act && up && m.mode !== 'crouch') plantFeet(P.char, footDims(P.char), S, P.feet || (P.feet = new Float32Array(2)));
  }
}
