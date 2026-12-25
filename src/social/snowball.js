// Snowballs: G throws one along a real arc toward whatever is under the reticle (a gentle aim assist locks onto a
// player or snowman near it). The thrower's client decides hits (it sees what it aimed at) and tells everyone; the
// person hit checks it's plausible, staggers, and gets snow on their screen. Available while it snows (live weather
// or the Snow setting), anywhere during a Snowball Showdown, and for BACK seconds to whoever was hit: the thrower may
// have snow where you have sunshine (everyone picks their own weather), and you can always throw back.
// Messages: ['sb', id, ox, oy, oz, vx, vy, vz] (cm, cm/s) ~ <=2.5/s · ['sh', id, victimId, x, y, z] (cm) per hit.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { esc, num } from './util.js';

const BACK = 90;
const GRAV = 11, SPEED = 23, R = 0.11, MAXB = 48, COOL = 0.42;
const VERBS = ['splatted', 'got', 'snowed on', 'bonked', 'frosted', 'pelted'];
const v3 = new THREE.Vector3(), f3 = new THREE.Vector3();

export class Snowballs {
  constructor(S) {
    this.S = S; this.g = S.g;
    const m = fogify(new THREE.MeshStandardMaterial({ color: '#f7faff', roughness: 0.75, emissive: new THREE.Color('#9fb6d8'), emissiveIntensity: 0.25 }));
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 10, 8), m, MAXB); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.name = 'social-snowballs';
    this.g.scene.add(this.mesh);
    this.balls = []; this.cool = 0; this.seq = 1; this.rates = new Map(); this.hintT = -99; this.o = new THREE.Object3D();
    this.targets = []; // extra things to hit (snowmen): { x, z, r, h, alive, hit(p, v) }
    this.splatted = 0; this.lockT = 0; this.back = 0;   // (back: seconds left to throw back in)
    this.ret = S.$('#soc-ret');
    S.mp.on('sb', (a, id, r) => this.onThrow(a, id, r));
    S.mp.on('sh', (a, id, r) => this.onHit(a, id, r));
  }
  available() {
    const c = this.g.weather && this.g.weather.cur;
    return !!(c && (c.snow > 0.12 || c.ground > 0.5)) || this.S.events.snowballs() || this.back > 0;
  }
  // per-peer rate limit (n per second)
  allow(id, kind, n) {
    const k = id + kind, now = performance.now(); let a = this.rates.get(k); if (!a) this.rates.set(k, a = []);
    while (a.length && now - a[0] > 1000) a.shift();
    if (a.length >= n) return false; a.push(now); return true;
  }
  hand() {
    const P = this.g.player, f = P.facing, up = P.boarding ? 1.55 : P.riding ? 1.85 : 1.5;
    return new THREE.Vector3(P.pos.x + Math.sin(f) * 0.25 + Math.cos(f) * 0.28, P.pos.y + up, P.pos.z - Math.cos(f) * 0.25 + Math.sin(f) * 0.28);
  }
  // where the reticle points: a locked player or snowman (with lead), or the first thing along the camera ray
  aim(maxD = 55) {
    const g = this.g, cam = g.camera, o = cam.position; cam.getWorldDirection(f3);
    let best = null, bestA = 0.12;
    const consider = (x, y, z, vel, what) => {
      v3.set(x - o.x, y - o.y, z - o.z); const d = v3.length(); if (d < 2 || d > 48) return;
      const ang = Math.acos(Math.min(1, v3.dot(f3) / d)); if (ang < bestA) { bestA = ang; best = { x, y, z, vel, d, what }; }
    };
    for (const [id, r] of this.S.others()) consider(r.pos.x, r.pos.y + (r.boarding ? 1.2 : 1.15), r.pos.z, this.S.leadVel(r), id);
    for (const t of this.targets) if (t.alive) consider(t.x, 1.2, t.z, null, 'snowman');
    if (best) {
      const tf = best.d / SPEED * 1.15; // lead a moving player by roughly the flight time
      const p = new THREE.Vector3(best.x, best.y, best.z); if (best.vel) { p.x += best.vel.x * tf; p.z += best.vel.z * tf; }
      return { p, lock: best.what };
    }
    const col = g.collision;
    for (let t = 1; t <= maxD; t += 0.5) {
      const x = o.x + f3.x * t, y = o.y + f3.y * t, z = o.z + f3.z * t;
      if (y <= 0) return { p: new THREE.Vector3(x, 0, z), lock: null };
      if (t > 3 && col.inside(x, z, y)) return { p: new THREE.Vector3(x, y, z), lock: null };
    }
    return { p: new THREE.Vector3(o.x + f3.x * maxD, o.y + f3.y * maxD, o.z + f3.z * maxD), lock: null };
  }
  // launch velocity from a to b at SPEED on the low arc (45 degrees when out of range)
  solve(a, b, speed = SPEED, g = GRAV) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), dy = b.y - a.y;
    if (d < 0.4) return new THREE.Vector3(0, speed * 0.3, 0);
    const v2 = speed * speed, disc = v2 * v2 - g * (g * d * d + 2 * dy * v2);
    const ang = disc < 0 ? Math.PI / 4 : Math.atan((v2 - Math.sqrt(disc)) / (g * d));
    return new THREE.Vector3(dx / d * speed * Math.cos(ang), speed * Math.sin(ang), dz / d * speed * Math.cos(ang));
  }
  tryThrow() {
    if (!this.available()) {
      if (this.S.t - this.hintT > 8) { this.hintT = this.S.t; this.g.hud.toast('No snow to pack', 'Snowballs work while it snows (live weather, or Settings → Weather → Snow) and anywhere during a Snowball Showdown.', 4200); }
      return;
    }
    if (this.cool > 0) return;
    this.cool = COOL;
    const P = this.g.player, o = this.hand(), { p } = this.aim(), v = this.solve(o, p);
    if (!P.riding && !P.boarding) { P.facing = Math.atan2(v.x, -v.z); P.sitting = false; }
    const id = this.seq = (this.seq % 999) + 1;
    this.spawn(o, v, 'me', id);
    this.S.chat.pose('me', 'throw');
    this.S.snd.throw();
    this.S.mp.send('sb', id, Math.round(o.x * 100), Math.round(o.y * 100), Math.round(o.z * 100), Math.round(v.x * 100), Math.round(v.y * 100), Math.round(v.z * 100));
  }
  spawn(o, v, owner, id) {
    if (this.balls.length >= MAXB) this.balls.shift();
    this.balls.push({ p: o.clone(), v: v.clone(), owner, id, t: 0, mine: owner === 'me' });
  }
  onThrow(a, id, r) {
    if (!r || !r.has || !this.allow(id, 't', 4)) return;
    const n = a.slice(0, 7).map((x, i) => num(x, i === 0 ? 0 : -3e6, i === 0 ? 1000 : 3e6));
    if (n.some(x => x === null)) return;
    const o = new THREE.Vector3(n[1] / 100, n[2] / 100, n[3] / 100), v = new THREE.Vector3(n[4] / 100, n[5] / 100, n[6] / 100);
    if (o.distanceTo(r.pos) > 8 || v.length() > 40) return;
    this.spawn(o, v, id, n[0]);
    this.S.chat.pose(id, 'throw');
    const d = o.distanceTo(this.g.player.pos); if (d < 30) this.S.snd.throw();
  }
  onHit(a, id, r) {
    if (!r || !this.allow(id, 'h', 4)) return;
    const bid = num(a[0], 0, 1000), victim = typeof a[1] === 'string' ? a[1] : '', x = num(a[2], -3e6, 3e6), y = num(a[3], -1e4, 3e4), z = num(a[4], -3e6, 3e6);
    if (bid === null || x === null || y === null || z === null) return;
    const p = new THREE.Vector3(x / 100, y / 100, z / 100);
    const i = this.balls.findIndex(b => b.owner === id && b.id === bid); let vel = null;
    if (i >= 0) { vel = this.balls[i].v.clone(); this.balls.splice(i, 1); }
    const P = this.g.player, verb = VERBS[bid % VERBS.length];
    if (this.S.isMe(victim)) {
      if (p.distanceTo(P.pos) > 4.5 || r.pos.distanceTo(P.pos) > 90) return; // not where I am: ignore
      this.hitMe(r, vel, id);
      this.S.feed(`<b>${esc(r.name)}</b><span class="ic">❄</span>${verb} <b class="me">you</b>`);
      return;
    }
    const vr = this.S.mp.peer(victim); if (!vr || !vr.obj.visible) return;
    this.puffOn(vr.pos, vr.boarding, vel);
    this.S.chat.pose(victim, 'flinch');
    const d = vr.pos.distanceTo(P.pos); this.S.snd.thwack(Math.max(0.1, 1 - d / 60));
    if (d < 120) this.S.feed(`<b>${esc(r.name)}</b><span class="ic">❄</span>${verb} <b>${esc(vr.name)}</b>`);
    this.S.events.onSplat(id, victim);
  }
  puffOn(pos, board, vel) {
    const y = pos.y + (board ? 1.4 : 1.2), d = vel ? vel.clone().setY(0).normalize() : null;
    this.S.fx.burst(pos.x, y, pos.z, 46, { speed: 2.8, up: 1.3, dir: d, life: 0.8 });
    this.S.fx.burst(pos.x, y + 0.35, pos.z, 14, { speed: 0.8, up: 0.4, life: 1.2 }); // powder hanging around the head
  }
  // I got hit: stagger, a shove, snow on the screen
  hitMe(r, vel, fromId) {
    const P = this.g.player, S = this.S;
    let dx = P.pos.x - r.pos.x, dz = P.pos.z - r.pos.z; if (vel) { dx = vel.x; dz = vel.z; }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (P.boarding) { P.bvel.x += dx * 5; P.bvel.z += dz * 5; P.stun = 0.25; }
    else { if (P.riding) P.speed *= 0.4; P.stun = Math.max(P.stun, 0.5); P.sitting = false; const [x, z] = this.g.collision.resolve(P.pos.x + dx * 0.6, P.pos.z + dz * 0.6, 0.35, P.pos.y); P.pos.x = x; P.pos.z = z; }
    if (!this.available()) this.g.hud.toast('Snowball!', `Throw back: ${isTouchUI() ? 'tap Snow' : 'press G'}.`, 3600);
    this.back = BACK; this.puffOn(P.pos, P.boarding, vel);
    S.chat.pose('me', 'flinch');
    S.splatScreen(); S.snd.thwack(1.2);
    S.events.onSplat(fromId, 'me');
  }
  // I hit someone
  hitPlayer(id, r, b) {
    const p = b.p;
    this.S.mp.send('sh', b.id, id, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100));
    this.puffOn(r.pos, r.boarding, b.v);
    this.S.chat.pose(id, 'flinch');
    this.S.snd.thwack(1); this.S.snd.hit();
    this.ret.classList.add('lock'); this.lockT = 0.35;
    this.splatted++;
    this.S.feed(`<b class="me">You</b><span class="ic">❄</span>${VERBS[b.id % VERBS.length]} <b>${esc(r.name)}</b>`);
    this.S.events.onSplat('me', id);
  }
  update(dt) {
    const g = this.g, col = g.collision, S = this.S;
    this.cool -= dt; this.back = Math.max(0, this.back - dt);
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i]; b.t += dt;
      const steps = Math.max(1, Math.ceil(b.v.length() * dt / 0.15)), h = dt / steps;
      let gone = false;
      for (let s = 0; s < steps && !gone; s++) {
        const px = b.p.x, py = b.p.y, pz = b.p.z;
        b.v.y -= GRAV * h; b.p.addScaledVector(b.v, h);
        if (b.p.y <= 0.04) { b.p.y = 0.04; S.fx.splat(b.p.x, 0.035, b.p.z, 0, 1, 0, 1); S.fx.burst(b.p.x, 0.1, b.p.z, 10, { speed: 1.4, up: 0.6 }); this.near(b.p) && S.snd.splat(0.6); gone = true; break; }
        if (col.inside(b.p.x, b.p.z, b.p.y)) {
          const l = Math.hypot(b.v.x, b.v.z) || 1; S.fx.splat(px - b.v.x / l * 0.02, py, pz - b.v.z / l * 0.02, -b.v.x / l, 0, -b.v.z / l, 1.1);
          S.fx.burst(px, py, pz, 12, { speed: 1.6, up: 0.5 }); this.near(b.p) && S.snd.splat(0.8); gone = true; break;
        }
        if (b.mine && b.t > 0.04) {
          for (const [id, r] of S.others()) {
            const y0 = r.pos.y + (r.boarding ? 0.15 : 0);
            if (Math.hypot(b.p.x - r.pos.x, b.p.z - r.pos.z) < 0.55 && b.p.y > y0 + 0.05 && b.p.y < y0 + 1.95) { this.hitPlayer(id, r, b); gone = true; break; }
          }
          if (!gone) for (const t of this.targets) {
            if (t.alive && Math.hypot(b.p.x - t.x, b.p.z - t.z) < t.r && b.p.y < t.h) { t.hit(b.p, b.v); S.fx.burst(b.p.x, b.p.y, b.p.z, 24, { speed: 2.4, up: 1 }); S.snd.thwack(0.8); S.snd.hit(); this.ret.classList.add('lock'); this.lockT = 0.3; gone = true; break; }
          }
        }
      }
      if (gone || b.t > 6) { this.balls.splice(i--, 1); continue; }
    }
    const o = this.o; let n = 0;
    for (const b of this.balls) { o.position.copy(b.p); o.updateMatrix(); this.mesh.setMatrixAt(n++, o.matrix); }
    this.mesh.count = n; if (n) this.mesh.instanceMatrix.needsUpdate = true;
    // reticle: shown while snowballs are in hand (desktop), orange when the assist has a lock
    const on = g.state === 'play' && this.available() && !this.S.jobs.wantsThrow() && !isTouchUI();
    if (on) { this.aimT = (this.aimT || 0) - dt; if (this.aimT <= 0) { this.aimT = 0.1; this.locked = !!this.aim().lock; } }
    this.lockT -= dt;
    this.ret.classList.toggle('on', on || this.S.jobs.wantsThrow());
    this.ret.classList.toggle('lock', (on && this.locked) || this.lockT > 0);
  }
  near(p) { return p.distanceTo(this.g.player.pos) < 40; }
}
const isTouchUI = () => matchMedia('(pointer: coarse)').matches;
