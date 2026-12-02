// Quest-giver students: a procedural Character standing on campus with a bobbing "!" (quest available) or "?"
// (come back to me) marker. They turn to face you, wave once a quest is done, and are hidden when far away.
import * as THREE from 'three';
import { Character, waveArm, LOOKS } from '../player.js';
import { fogify } from '../env.js';

const NEAR = 30;    // full animated character within this distance
const FAR = 110;    // a one-draw-call stand-in out to here (the marker carries further still)
const SHADOW = 20;  // cast shadows within this distance
let _impMat = null;

export class NPC {
  constructor(fun, def) {
    this.fun = fun; this.def = def; this.id = def.id; this.name = def.name; this.role = def.role; this.voice = def.voice || 1;
    this.x = def.x; this.z = def.z; this.yaw0 = def.yaw ?? 0; this.yaw = this.yaw0;
    this.obj = new THREE.Group(); this.obj.name = 'npc'; this.obj.visible = false;
    this.obj.position.set(this.x, 0, this.z);
    this.char = null; // built the first time the player comes near
    this.marker = fun.fx.marker('!'); this.marker.position.set(this.x, 2.45, this.z); this.marker.visible = false; fun.g.scene.add(this.marker); // shown once play starts (not in the title flyover)
    fun.g.scene.add(this.obj);
    this.t = Math.random() * 10; this.waveT = 0; this.greeted = false; this.shadow = null; this.mark = '!';
    fun.g.collision.addCircle && fun.g.collision.addCircle(this.x, this.z, 0.32, 1.8);
  }
  // a cheap stand-in for distance: legs, torso, head and hair in one vertex-coloured mesh
  buildImpostor() {
    const L = this.def.look, parts = [], col = (geo, c) => { const C = new THREE.Color(c), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
    parts.push(col(new THREE.CylinderGeometry(0.15, 0.12, 0.92, 8).translate(0, 0.46, 0), LOOKS.bottom[L.bottom]));
    parts.push(col(new THREE.CapsuleGeometry(0.2, 0.4, 3, 8).scale(1.05, 1, 0.7).translate(0, 1.23, 0), LOOKS.top[L.top]));
    parts.push(col(new THREE.SphereGeometry(0.12, 10, 8).translate(0, 1.68, 0), LOOKS.skin[L.skin]));
    parts.push(col(new THREE.SphereGeometry(0.128, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.7, 0), L.hairStyle === 3 ? '#13294b' : LOOKS.hair[L.hair]));
    let n = 0; for (const g of parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3); let o = 0;
    for (const g of parts) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); cl.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    if (!_impMat) _impMat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
    this.imp = new THREE.Mesh(geo, _impMat); this.imp.name = 'npc-far'; this.obj.add(this.imp);
  }
  build() {
    this.char = new Character(this.def.look);
    this.char.root.name = 'npc-body';
    this.obj.add(this.char.root);
    if (this.def.prop) this.def.prop(this.char, THREE);
  }
  setMark(k) { this.mark = k; if (k) this.marker.setKind(k); }
  update(dt, P, doneHere) {
    const d = Math.hypot(P.x - this.x, P.z - this.z);
    const vis = d < FAR, near = d < NEAR;
    this.obj.visible = vis; this.dist = d;
    // markers read from much further away than the body
    this.marker.visible = !!this.mark && d < 260 && !this.hidden;
    this.marker.position.y = 2.45 + Math.abs(Math.sin(this.fun.t * 3.2 + this.x)) * 0.18; // a Nintendo bounce
    if (!vis) return d;
    if (!near) {
      if (!this.imp) this.buildImpostor();
      this.imp.visible = true; if (this.char) this.char.root.visible = false;
      this.obj.rotation.y = this.yaw;
      return d;
    }
    if (this.imp) this.imp.visible = false;
    if (!this.char) this.build();
    this.char.root.visible = true;
    this.t += dt;
    const sh = d < SHADOW; if (sh !== this.shadow) { this.shadow = sh; this.char.root.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
    // face the player when close, otherwise drift back to the home heading
    const want = d < 7 ? Math.atan2(P.x - this.x, P.z - this.z) : this.yaw0;
    let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 4);
    this.obj.rotation.y = this.yaw;
    this.char.pose(0, 0, this.t + this.id.length);
    // idle personality: a little head turn and weight shift
    this.char.head.rotation.y = Math.sin(this.t * 0.6 + this.x) * 0.25 * (d < 7 ? 0.2 : 1);
    this.char.hips.rotation.z = Math.sin(this.t * 0.9) * 0.02;
    if (this.def.idle) this.def.idle(this.char, this.t);
    if (this.waveT > 0) { this.waveT -= dt; waveArm(this.char, Math.max(0, this.waveT)); }
    // wave hello the first time you come near after their quest is done
    if (doneHere && d < 9 && !this.greeted) { this.greeted = true; this.waveT = 2; }
    if (d > 20) this.greeted = false;
    this.marker.material.opacity = Math.min(1, Math.max(0.3, (d - 1.8) / 2.5));
    return d;
  }
}

// Looks: indices into LOOKS (skin, hair, top, bottom, style 0 hoodie / 1 tee / 2 blazer, hairStyle 0 short / 1 long / 2 bun / 3 cap)
export const look = (skin, hair, top, bottom, style, hairStyle, backpack = false) => ({ skin, hair, top, bottom, style, hairStyle, backpack });
