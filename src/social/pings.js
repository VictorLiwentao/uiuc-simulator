// Pings: Z drops a marker where you're looking (the ground or a wall). Everyone in the room sees a light column there,
// a marker on screen (pinned to the edge when it's off screen) and a dot on the minimap, for 14 seconds.
// Message: ['pg', x, z, y] (decimetres), at most one a second.
import * as THREE from 'three';
import { beam, disposeObj } from './fx.js';
import { peerColor, num } from './util.js';

const LIFE = 14;

export class Pings {
  constructor(S) {
    this.S = S; this.g = S.g; this.list = new Map(); this.cool = 0;
    S.mp.on('pg', (a, id, r) => {
      if (!r || !S.snow.allow(id, 'p', 1)) return;
      const x = num(a[0], -40000, 40000), z = num(a[1], -40000, 40000), y = num(a[2], 0, 2000);
      if (x === null || z === null) return;
      this.set(id, x / 10, (y || 0) / 10, z / 10);
      const d = Math.hypot(x / 10 - this.g.player.pos.x, z / 10 - this.g.player.pos.z);
      this.S.snd.ping(); if (d > 30) this.S.feed(`<b>${r.name.replace(/[<>&]/g, '')}</b> pinged a spot <span style="opacity:.7">· ${Math.round(d)} m</span>`, 3500);
    });
  }
  // Z: the first thing under the screen centre, up to 400 m away
  ping() {
    if (this.cool > 0) return;
    const cam = this.g.camera, o = cam.position, f = new THREE.Vector3(); cam.getWorldDirection(f);
    const col = this.g.collision; let hit = null;
    for (let t = 2, s = 0.5; t < 400; t += s, s = Math.min(3, s * 1.06)) {
      const x = o.x + f.x * t, y = o.y + f.y * t, z = o.z + f.z * t;
      if (y <= 0) { hit = [x, 0, z]; break; }
      if (t > 3 && col.inside(x, z, y)) { hit = [x, Math.max(0, y), z]; break; }
    }
    if (!hit) { const l = Math.hypot(f.x, f.z) || 1; hit = [o.x + f.x / l * 120, 0, o.z + f.z / l * 120]; }
    this.placeAt(hit[0], hit[2], hit[1]);
  }
  placeAt(x, z, y = 0, quiet = false) {
    this.cool = 1;
    this.set('me', x, y, z);
    this.S.mp.send('pg', Math.round(x * 10), Math.round(z * 10), Math.round(y * 10));
    if (!quiet) this.S.snd.ping();
    if (!this.told && !this.S.othersCount()) { this.told = true; this.g.hud.toast('Ping', 'Pings show up for everyone in your room. Nobody else is here yet: invite a friend from the Online menu (N).', 4200); }
  }
  set(id, x, y, z) {
    const old = this.list.get(id); if (old) disposeObj(old.obj);
    const color = peerColor(this.S.isMe(id) ? this.S.selfId() : id), obj = beam(color, 26, 0.32);
    obj.position.set(x, y, z); this.g.scene.add(obj);
    this.list.set(id, { x, y, z, t: LIFE, obj, color });
  }
  update(dt) {
    this.cool -= dt;
    for (const [id, p] of this.list) {
      p.t -= dt;
      if (p.t <= 0 || (!this.S.isMe(id) && !this.S.mp.peer(id))) { disposeObj(p.obj); this.list.delete(id); continue; }
      const k = Math.min(1, p.t / 2, (LIFE - p.t) / 0.25);
      p.obj.scale.set(1, Math.max(0.01, k), 1); p.obj.userData.ring && p.obj.userData.ring.scale.setScalar(1 + 0.25 * Math.sin(this.S.t * 6));
      this.S.mark({ x: p.x, y: p.y + 2.5, z: p.z, label: this.S.isMe(id) ? 'Your ping' : this.S.name(id), color: p.color, icon: '!' });
    }
  }
}
