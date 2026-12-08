// Third-person camera: over the shoulder, pulls in when a building blocks it, widens slightly when sprinting.
// On the hoverboard it hangs further back (more with speed and height), tips down a little when high, and kicks
// the field of view on boost.
// Gadgets (the Illini Suit, the cannon) steer its feel through ext: extra distance and field of view with speed, a pitch
// bias, how eagerly it swings behind you, a shake, or a full override (the cannon's cinematic shots).
import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class CameraRig {
  constructor(camera, collision) {
    this.cam = camera; this.collision = collision;
    this.yaw = 0; this.pitch = 0.12; this.dist = 4.6; this.targetDist = 4.6; this.cur = 4.6;
    this.fovBase = 55; this.fovKick = 0; this.mode = 'follow'; this.pitchBias = 0; this.extra = 0; this.headUp = 1.6;
    this.tmp = new THREE.Vector3(); this.look = new THREE.Vector3(); this.headS = new THREE.Vector3(); this.hasHead = false;
    this.follow = localStorage.getItem('uiuc.follow') !== '0';
  }
  update(dt, input, player, sprinting) {
    const X = this.ext;
    if (X && X.override) {   // a scripted shot: the gadget has already eased it
      const o = X.override; this.cam.position.copy(o.pos); this.cam.lookAt(o.look);
      if (X.shake > 0) this.cam.position.add(this.tmp.set((Math.random() - 0.5) * X.shake, (Math.random() - 0.5) * X.shake, (Math.random() - 0.5) * X.shake));
      if (Math.abs(this.cam.fov - o.fov) > 0.01) { this.cam.fov = o.fov; this.cam.updateProjectionMatrix(); }
      this.hasHead = false; this.cur = this.targetDist;
      return;
    }
    const board = !!player.boarding;
    const s = 0.0024 * input.sens;
    this.yaw += input.look.dx * s;
    this.pitch += input.look.dy * s * (input.invert ? -1 : 1);
    this.pitch = Math.max(-0.5, Math.min(1.25, this.pitch));
    this.targetDist = Math.max(1.6, Math.min(this.maxDist || (board ? 16 : player.riding ? 12 : 10), this.targetDist + input.zoom * 0.6));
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
    const raw = this.tmp.set(player.pos.x, player.pos.y + this.headUp, player.pos.z);
    if (!this.hasHead || this.headS.distanceTo(raw) > (board || (X && X.dist) ? 12 : 6)) { this.headS.copy(raw); this.hasHead = true; }
    else this.headS.lerp(raw, 1 - Math.exp(-dt * 16));
    const head = this.headS;
    // shoulder offset to the right
    const rx = Math.cos(this.yaw), rz = Math.sin(this.yaw);
    // ...pulled in when a wall is close on that side, so the camera (and its near plane) never sits in or past it
    let shW = 0.45;
    for (let s = 0.15; s <= 0.75; s += 0.15) if (this.collision.inside(head.x + rx * s, head.z + rz * s, head.y)) { shW = Math.max(0, s - 0.3); break; }
    if (this.shS === undefined) this.shS = shW;
    this.shS += (shW - this.shS) * Math.min(1, dt * (shW < this.shS ? 20 : 4));
    const sh = this.shS;
    const fx = Math.sin(this.yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(this.yaw) * Math.cos(pitch);
    // occlusion: march toward the desired position
    let d = want;
    const gy = this.groundY || 0;   // the floor the camera may not go under: the ground outdoors, the player's own floor indoors (interiors set it)
    for (let t = 0.6; t <= want; t += this.marchStep || 0.3) {   // finer steps indoors (thin walls)
      const x = head.x + rx * sh - fx * t, y = head.y - fy * t, z = head.z + rz * sh - fz * t;
      if (this.collision.inside(x, z, y)) { d = Math.max(0.8, t - 0.4); break; }
      if (y < gy + 0.25) { d = Math.max(0.8, t - 0.1); break; }
    }
    this.cur += (d - this.cur) * Math.min(1, dt * (d < this.cur ? 18 : 3));
    const c = this.cur;
    this.cam.position.set(head.x + rx * sh - fx * c, Math.max(gy + 0.3, head.y - fy * c), head.z + rz * sh - fz * c);
    this.look.set(head.x + rx * sh + fx * 10, head.y + fy * 10 * 0.0 + -Math.sin(pitch) * 10, head.z + rz * sh + fz * 10);
    this.cam.lookAt(this.look);
    if (X && X.shake > 0) { const k = X.shake * 0.35; this.cam.position.add(this.tmp.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k)); this.cam.rotation.z += (Math.random() - 0.5) * X.shake * 0.04; }
    const portrait = innerHeight > innerWidth;
    const base = portrait ? 75 : this.fovBase;
    const kick = Math.max(board ? smooth(17, 28, player.speed) * 11 : sprinting ? 6 : 0, X ? X.fov || 0 : 0);
    this.fovKick += (kick - this.fovKick) * Math.min(1, dt * 3);
    const fov = base + this.fovKick;
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }
}
