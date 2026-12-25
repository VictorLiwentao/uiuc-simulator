// Third-person camera: over the shoulder, pulls in when a building blocks it, widens slightly when sprinting.
// On the hoverboard it hangs further back (more with speed and height), tips down a little when high, and kicks
// the field of view on boost.
// On the bike it can go over the handlebars instead (first, handlebar.js).
// Gadgets (the Illini Suit, the cannon) steer its feel through ext: extra distance and field of view with speed, a pitch
// bias, how eagerly it swings behind you, a shake, or a full override (the cannon's cinematic shots).
import * as THREE from 'three';
import { SHOT } from './sight.js';
import { Collision } from './collision.js';

const CLOSE = 1.15, BESIDE = 3;   // m: nearer to you than this the camera sees nothing but your back (tight); a wall this near on one side in the air moves it over to the other
const DODGE = [0.35, 0.7, 1.05, 1.4, 1.75, 2.2];   // rad to either side
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// distance from (x, z) to the nearest edge of a ring
function ringDist(x, z, r) {
  let d2 = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const ax = r[j][0], az = r[j][1], dx = r[i][0] - ax, dz = r[i][1] - az, L = dx * dx + dz * dz;
    let t = L > 0 ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - x, ez = az + dz * t - z, e = ex * ex + ez * ez; if (e < d2) d2 = e;
  }
  return Math.sqrt(d2);
}

export class CameraRig {
  constructor(camera, collision) {
    this.cam = camera; this.collision = collision;
    this.yaw = 0; this.pitch = 0.12; this.dist = 4.6; this.targetDist = 4.6; this.cur = 4.6;
    this.fovBase = 55; this.fovKick = 0; this.mode = 'follow'; this.pitchBias = 0; this.extra = 0; this.headUp = 1.6;
    this.tmp = new THREE.Vector3(); this.look = new THREE.Vector3(); this.headS = new THREE.Vector3(); this.hasHead = false;
    this.follow = localStorage.getItem('uiuc.follow') !== '0';
    this.near0 = camera.near; this.swerve = 0; this.side = 0;   // (round a wall in the air: dodge)
  }
  // how far back the camera may go from (x, y, z), looking along yaw and pitch: up to max
  free(x, y, z, yaw, pitch, max) {
    const c = Math.cos(pitch), fx = Math.sin(yaw) * c, fy = -Math.sin(pitch), fz = -Math.cos(yaw) * c, gy = (this.groundY || 0) + 0.25;
    for (let t = 0.4; t <= max; t += 0.4) if (y - fy * t < gy || this.collision.inside(x - fx * t, z - fz * t, y - fy * t)) return t - 0.4;
    return max;
  }
  // In the Illini Suit a wall is often right behind you: you push off it, or swing past a tower. Instead of being squeezed
  // against your back, the camera slides round to the nearest side with room, and back behind you once there is room there.
  dodge(dt, on, h, pitch, want) {
    let to = 0, soft = false;
    if (on) {
      const back = this.free(h.x, h.y, h.z, this.yaw, pitch, want);
      if (back < (this.side ? 0.8 : 0.55) * want) {
        const ok = Math.min(want * 0.7, 5), s0 = this.side || 1; let best = -1, at = 0;
        for (let i = 0; i < DODGE.length && best < ok; i++) for (const s of [s0, -s0]) { const f = this.free(h.x, h.y, h.z, this.yaw + s * DODGE[i], pitch, want) - i * 0.12; if (f > best + 0.2) { best = f; at = s * DODGE[i]; } if (best >= ok) break; }
        if (best > back + 0.5) { to = at; this.side = Math.sign(at); }
      } else { this.side = 0; if (this.wall) { to = -0.2 * this.wall; soft = true; } }
    } else this.side = 0;
    const k = 1 - Math.exp(-dt * (to && !soft ? 9 : 2.6)), d = (to - this.swerve) * k, m = dt * 7; this.swerve += Math.max(-m, Math.min(m, d)); if (!to && Math.abs(this.swerve) < 1e-3) this.swerve = 0;
    return this.yaw + this.swerve;
  }
  // Clear space round the camera: down to the ground or the roof under it, and across to the nearest footprint that
  // rises past its height (0 inside one). Capped at the 20 m the collision grid looks round.
  clearance(x, y, z) {
    const C = this.collision;
    let best = Math.min(20, y - Math.max(this.groundY || 0, this.groundAt ? this.groundAt(x, z) : 0, C.floorAt(x, z, y)[0]));
    C.near(x, z, (p) => {
      if (best <= 0) return;
      if ((p.rec && p.rec.hf ? p.rec.top : p.h) < y - 0.5) return;   // under the camera: floorAt has it
      if (y >= 1.5 && C.covered(p)) return;
      if (x < p.minx - best || x > p.maxx + best || z < p.minz - best || z > p.maxz + best) return;
      if (Collision.pip(x, z, p.outer) && !p.holes.some(h => Collision.pip(x, z, h))) { best = 0; return; }
      best = Math.min(best, ringDist(x, z, p.outer)); for (const h of p.holes) best = Math.min(best, ringDist(x, z, h));
    });
    return Math.max(0, best);
  }
  // The near plane goes as far out as that clearance allows (and short of the player), so the depth buffer keeps more
  // of its precision for the distance: layers a centimetre apart on far buildings (glass on its frame, trim on a
  // wall) stop shimmering about 1.5x further out on foot and 2.4x in the air. Back to 0.25 m by walls, indoors and in
  // the tunnels, and for scripted shots.
  setNear(n) {
    n = Math.max(this.near0, n);
    if (Math.abs(n - this.cam.near) > this.cam.near * 0.03) { this.cam.near = n; this.cam.updateProjectionMatrix(); }
  }
  // just before drawing: if anything moved the camera after the rig placed it (a scripted shot, the title orbit, the
  // dressing-room view, the bell-tower view), the near plane goes back to the default for that frame
  guardNear() {
    if (this.cam.near === this.near0) return;
    const p = this.cam.position, q = this._nearAt;
    if (!q || Math.abs(p.x - q.x) + Math.abs(p.y - q.y) + Math.abs(p.z - q.z) > 0.01) this.setNear(this.near0);
  }
  fitNear(toHead) {
    if (this.maxDist) { this.setNear(this.near0); return; }
    const p = this.cam.position, cl = this.clearance(p.x, p.y, p.z);
    (this._nearAt || (this._nearAt = new THREE.Vector3())).copy(p);
    const air = Math.max(0, p.y - Math.max(this.groundY || 0, this.groundAt ? this.groundAt(p.x, p.z) : 0));   // (high over the ground the reach grows: nothing walks past up there)
    this.setNear(Math.min(cl * 0.45, toHead - 0.6, 0.6 + 0.9 * smooth(5, 14, air)));
  }
  update(dt, input, player, sprinting) {
    const X = this.ext; this.tight = false; this.flown = !!(X && X.fly) && !X.override; SHOT.value[2] = 0;
    if (X && X.override) {   // a scripted shot: the gadget has already eased it
      const o = X.override; this.cam.position.copy(o.pos); this.cam.lookAt(o.look); SHOT.value[0] = o.look.x; SHOT.value[1] = o.look.z; SHOT.value[2] = 1;
      if (X.shake > 0) this.cam.position.add(this.tmp.set((Math.random() - 0.5) * X.shake, (Math.random() - 0.5) * X.shake, (Math.random() - 0.5) * X.shake));
      if (Math.abs(this.cam.fov - o.fov) > 0.01) { this.cam.fov = o.fov; this.cam.updateProjectionMatrix(); }
      this.setNear(this.near0);
      this.hasHead = false; this.cur = this.targetDist;
      return;
    }
    const F = this.first; if (F && F.take(dt, input, player)) return;
    const board = !!player.boarding;
    const s = 0.0024 * input.sens;
    this.yaw += input.look.dx * s;
    this.pitch += input.look.dy * s * (input.invert ? -1 : 1);
    this.pitch = Math.max(-0.5, Math.min(1.25, this.pitch));
    if (!(F && F.zoomIn(input, player))) this.targetDist = Math.max(1.6, Math.min(this.maxDist || (board ? 16 : player.riding ? 12 : 10), this.targetDist + input.zoom * 0.6));
    // board: further back with speed and height, and look down a little when high up
    const height = board ? Math.max(0, player.pos.y - (player.floorY || 0)) : 0;
    const sp01 = board ? Math.min(1, player.speed / 28) : 0;
    const extraT = board ? 1.4 + sp01 * 2.4 + Math.min(4, height * 0.05) : 0;
    this.extra += (extraT - this.extra) * Math.min(1, dt * 2);
    this.pitchBias += ((board ? smooth(3, 60, height) * 0.3 : 0) - this.pitchBias) * Math.min(1, dt * 1.5);
    const pitch = Math.min(1.35, this.pitch + this.pitchBias + (X ? X.pitch || 0 : 0));
    let want = player.riding ? Math.max(this.targetDist, 5.8) : board ? Math.max(this.targetDist, 3) + this.extra : this.targetDist;
    if (X && X.dist) want += X.dist;
    if (this.maxDist) want = Math.min(want, this.maxDist);   // indoors: stay close
    // swing gently behind a moving player when the mouse/touch hasn't been used for a moment
    if (this.follow && performance.now() - input.lastLook > 1500 && player.speed > 1.2 && !player.sitting) {
      let d = player.facing - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 2.3) this.yaw += d * Math.min(1, dt * (player.riding || board ? 1.5 : 0.9) * (X && X.follow || 1) * Math.min(1, player.speed / 4));
    }
    this.headUp += ((board ? 1.45 : player.riding ? 1.75 : 1.6) - this.headUp) * Math.min(1, dt * 6);
    const raw = this.tmp.set(player.pos.x, (player.camY !== undefined && !board && !player.riding && !(X && X.dist) ? player.camY : player.pos.y) + this.headUp, player.pos.z);
    if (!this.hasHead || this.headS.distanceTo(raw) > (board || (X && X.dist) ? 12 : 6)) { this.headS.copy(raw); this.hasHead = true; }
    else this.headS.lerp(raw, 1 - Math.exp(-dt * (X && X.fly ? 24 : 16)));   // (at 40 m/s every bit of lag is metres)
    const head = this.headS;
    const air = !!(X && X.fly), yaw = air || this.swerve ? this.dodge(dt, air, head, pitch, want) : this.yaw;
    // shoulder offset to the right
    const rx = Math.cos(yaw), rz = Math.sin(yaw);
    // ...pulled in when a wall is close on that side, so the camera (and its near plane) never sits in or past it
    let shW = 0.45;
    for (let s = 0.15; s <= 0.75; s += 0.15) if (this.collision.inside(head.x + rx * s, head.z + rz * s, head.y)) { shW = Math.max(0, s - 0.3); break; }
    this.wall = 0;
    if (air) {   // up a wall or past one in the suit: the camera hangs on the open side of you, and looks a little away from it
      let r = BESIDE, l = BESIDE; for (let s = 0.5; s < BESIDE; s += 0.5) { if (r === BESIDE && this.collision.inside(head.x + rx * s, head.z + rz * s, head.y)) r = s; if (l === BESIDE && this.collision.inside(head.x - rx * s, head.z - rz * s, head.y)) l = s; }
      if (r < BESIDE && l === BESIDE) { shW = Math.min(shW, (r - BESIDE) * 0.4); this.wall = 1; } else if (l < BESIDE && r === BESIDE) { shW = 0.45 + (BESIDE - l) * 0.35; this.wall = -1; }
    }
    if (this.shS === undefined) this.shS = shW;
    this.shS += (shW - this.shS) * Math.min(1, dt * (shW < this.shS ? 20 : 4));
    const sh = this.shS;
    const fx = Math.sin(yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
    // occlusion: march toward the desired position
    let d = want;
    const gy = this.groundY || 0;   // the floor the camera may not go under: the ground outdoors, the player's own floor indoors (interiors set it)
    for (let t = 0.6; t <= want; t += this.marchStep || 0.3) {   // finer steps indoors (thin walls)
      const x = head.x + rx * sh - fx * t, y = head.y - fy * t, z = head.z + rz * sh - fz * t;
      if (this.collision.inside(x, z, y)) { d = Math.max(air ? 0.4 : 0.8, t - 0.4); break; }
      if (y < gy + 0.25) { d = Math.max(0.8, t - 0.1); break; }
    }
    this.cur += (d - this.cur) * Math.min(1, dt * (d < this.cur ? (air ? 30 : 18) : air ? 5 : 3)); if (air) this.cur = Math.min(this.cur, d + 0.15);
    const c = this.cur;
    this.tight = air && c < CLOSE;   // (main.js draws the picture without your body: nothing but a back would be in it)
    this.cam.position.set(head.x + rx * sh - fx * c, Math.max(gy + 0.3, head.y - fy * c), head.z + rz * sh - fz * c);
    this.look.set(head.x + rx * sh + fx * 10, head.y + fy * 10 * 0.0 + -Math.sin(pitch) * 10, head.z + rz * sh + fz * 10);
    this.cam.lookAt(this.look);
    if (X && X.roll) this.cam.rotateZ(X.roll);   // (the suit leaning into a turn)
    if (X && X.shake > 0) { const k = X.shake * 0.35; this.cam.position.add(this.tmp.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k)); this.cam.rotation.z += (Math.random() - 0.5) * X.shake * 0.04; }
    const portrait = innerHeight > innerWidth;
    const base = portrait ? 75 : this.fovBase;
    const kick = Math.max(board ? smooth(17, 28, player.speed) * 11 : sprinting ? 6 : 0, X ? X.fov || 0 : 0);
    this.fovKick += (kick - this.fovKick) * Math.min(1, dt * 3);
    const fov = base + this.fovKick;
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    this.fitNear(c);
    if (F) F.ease(dt, player);
  }
}
