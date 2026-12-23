// June, your orientation leader: the one person on campus who comes to you. She stands about ten metres ahead of wherever you
// start and waves you over, hands you the Illini Suit, calls you when you are up on a roof, waits by the telescope while you
// are up in the stars, and in between (and for good, afterwards) she stands on the Main Quad for anyone who wants to talk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NPC, look } from '../fun/npc.js';
import { Character } from '../player.js';
import { fogify } from '../env.js';

export const HOME = { x: 3.4, z: -104, yaw: 2.6 };   // by the walk down the middle of the Main Quad, a little south of the Union
const LOOK = look(3, 5, 0, 5, 1, 7, false, { av: 'f15', ot: 'f29', body: 0, face: 3 });

// one mesh for all she wears and carries on one part of her: [geometry, colour] pairs
const paint = (parts) => {
  const g = mergeGeometries(parts.map(([geo, hex]) => { const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; }));
  const m = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }))); m.castShadow = true; return m;
};
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
// a clipboard with today's list on it, held against the forearm
function dress(ch) {
  const A = ch.arms.find(a => a.s < 0), hand = A.el, parts = [[box(0.23, 0.31, 0.012, 0, 0, 0), '#6b4426'], [box(0.2, 0.26, 0.006, 0, -0.012, 0.009), '#f7f3e8'], [box(0.09, 0.03, 0.02, 0, 0.145, 0.01), '#c9ccd2']];
  for (let i = 0; i < 6; i++) { parts.push([box(0.016, 0.016, 0.004, -0.075, 0.085 - i * 0.036, 0.0135), i < 4 ? '#ff5f05' : '#c8c2b4'], [box(0.1 - (i % 3) * 0.018, 0.007, 0.004, -0.004 - (i % 3) * 0.009, 0.085 - i * 0.036, 0.0135), '#5a6272']); }
  const m = paint(parts); m.position.set(0.05, -(A.fore || 0.27) - 0.06, 0.035); m.rotation.set(0.28, 0, Math.PI - 0.12); hand.add(m);
}
// her left arm carries it, bent; the right one is for waving
function hold(ch) { const a = ch.arms.find(a => a.s < 0); a.sh.rotation.set(-0.3, 0, -0.12); a.el.rotation.set(-1.3, 0.35, 0.1); }

export class June extends NPC {
  constructor(fun) {
    super(fun, { id: 'june', name: 'June', role: 'Orientation leader', voice: 5, act: 'look', x: HOME.x, z: HOME.z, yaw: HOME.yaw, look: LOOK, idle: hold });
    this.setMark(null); this.calls = false;
  }
  // (her body comes a moment after its handles do, and is built anew then: she takes the clipboard up each time)
  build() { super.build(); const c = this.char, d = () => { try { dress(c); } catch (e) { console.warn('june', e); } }; if (c.isAvatar || Character.stylised) d(); c.onBuild = d; }
  // stand here now, looking that way
  place(x, z, yaw = 0) {
    if (Math.hypot(x - this.x, z - this.z) < 0.05) { this.yaw0 = yaw; return; }
    this.x = x; this.z = z; this.yaw = this.yaw0 = yaw; this.obj.position.set(x, 0, z); this.marker.position.x = x; this.marker.position.z = z; this.obj.rotation.y = yaw; this.block(); const P = this.fun.g.player.pos; this.dist = Math.hypot(P.x - x, P.z - z);
  }
  setMark(k) { super.setMark(k); if (!k) this.marker.visible = false; }
  isHome() { return Math.hypot(this.x - HOME.x, this.z - HOME.z) < 0.1; }
  home() { this.place(HOME.x, HOME.z, HOME.yaw); }
  // calls: she waves you over, a big wave every few seconds, facing you from as far as you can see her
  frame(dt, P) {
    if (this.calls && this.dist < 45 && this.dist > 2.6 && this.waveT <= 0 && (this.gap = (this.gap || 0) - dt) <= 0) { this.waveT = 2; this.gap = 2.2; }
    if (this.calls && this.dist < 60) this.yaw0 = Math.atan2(P.x - this.x, P.z - this.z);
    this.update(dt, P, false);
  }
}
