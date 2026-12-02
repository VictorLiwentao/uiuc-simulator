// Third-person camera: over the shoulder, pulls in when a building blocks it, widens slightly when sprinting.
import * as THREE from 'three';

export class CameraRig {
  constructor(camera, collision) {
    this.cam = camera; this.collision = collision;
    this.yaw = 0; this.pitch = 0.12; this.dist = 4.6; this.targetDist = 4.6; this.cur = 4.6;
    this.fovBase = 55; this.fovKick = 0; this.mode = 'follow';
    this.tmp = new THREE.Vector3(); this.look = new THREE.Vector3(); this.headS = new THREE.Vector3(); this.hasHead = false;
    this.follow = localStorage.getItem('uiuc.follow') !== '0';
  }
  update(dt, input, player, sprinting) {
    const s = 0.0024 * input.sens;
    this.yaw += input.look.dx * s;
    this.pitch += input.look.dy * s * (input.invert ? -1 : 1);
    this.pitch = Math.max(-0.5, Math.min(1.25, this.pitch));
    this.targetDist = Math.max(1.6, Math.min(player.riding ? 12 : 10, this.targetDist + input.zoom * 0.6));
    const want = player.riding ? Math.max(this.targetDist, 5.8) : this.targetDist;
    // swing gently behind a moving player when the mouse/touch hasn't been used for a moment
    if (this.follow && performance.now() - input.lastLook > 1500 && player.speed > 1.2 && !player.sitting) {
      let d = player.facing - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 2.3) this.yaw += d * Math.min(1, dt * (player.riding ? 1.5 : 0.9) * Math.min(1, player.speed / 4));
    }
    const raw = this.tmp.set(player.pos.x, player.pos.y + (player.riding ? 1.75 : 1.6), player.pos.z);
    if (!this.hasHead || this.headS.distanceTo(raw) > 6) { this.headS.copy(raw); this.hasHead = true; }
    else this.headS.lerp(raw, 1 - Math.exp(-dt * 16));
    const head = this.headS;
    // shoulder offset to the right
    const rx = Math.cos(this.yaw), rz = Math.sin(this.yaw);
    const sh = 0.45;
    const fx = Math.sin(this.yaw) * Math.cos(this.pitch), fy = -Math.sin(this.pitch), fz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    // occlusion: march toward the desired position
    let d = want;
    for (let t = 0.6; t <= want; t += 0.3) {
      const x = head.x + rx * sh - fx * t, y = head.y - fy * t, z = head.z + rz * sh - fz * t;
      if (this.collision.inside(x, z, y)) { d = Math.max(0.8, t - 0.4); break; }
      if (y < 0.25) { d = Math.max(0.8, t - 0.1); break; }
    }
    this.cur += (d - this.cur) * Math.min(1, dt * (d < this.cur ? 18 : 3));
    const c = this.cur;
    this.cam.position.set(head.x + rx * sh - fx * c, Math.max(0.3, head.y - fy * c), head.z + rz * sh - fz * c);
    this.look.set(head.x + rx * sh + fx * 10, head.y + fy * 10 * 0.0 + -Math.sin(this.pitch) * 10, head.z + rz * sh + fz * 10);
    this.cam.lookAt(this.look);
    const portrait = innerHeight > innerWidth;
    const base = portrait ? 75 : this.fovBase;
    this.fovKick += ((sprinting ? 6 : 0) - this.fovKick) * Math.min(1, dt * 3);
    const fov = base + this.fovKick;
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }
}
