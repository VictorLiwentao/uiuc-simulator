// Block I tokens: 16 spinning orange "I"s hidden near landmarks. Walk through one to collect it (saved), with a chime,
// a counter, a journal goal and a compass target.
import * as THREE from 'three';
import { GROUND } from './layers.js';
import { fogify } from './env.js';
import { bus } from './bus.js';
import { onLandmarks } from './lmwatch.js';

const SPOTS = ['Illini Union', 'Alma Mater', 'Altgeld Hall', 'Foellinger Auditorium', 'Lincoln Hall', 'Main Library', 'Morrow Plots',
  'Grainger Engineering Library', 'Siebel Center for Computer Science', 'Electrical and Computer Engineering Building', 'Beckman Institute',
  'Krannert Center for the Performing Arts', 'Japan House', 'Memorial Stadium', 'State Farm Center', 'Activities and Recreation Center'];

function blockI() {
  const s = new THREE.Shape(); const w = 0.7, h = 1.0, t = 0.22, st = 0.24; // Block I outline in metres
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, -h / 2 + t); s.lineTo(st / 2, -h / 2 + t); s.lineTo(st / 2, h / 2 - t);
  s.lineTo(w / 2, h / 2 - t); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, h / 2 - t); s.lineTo(-st / 2, h / 2 - t);
  s.lineTo(-st / 2, -h / 2 + t); s.lineTo(-w / 2, -h / 2 + t); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  g.translate(0, 0, -0.07); return g;
}

export class Collectibles {
  constructor(game) {
    this.g = game;
    this.got = new Set(JSON.parse(localStorage.getItem('uiuc.blocki') || '[]'));
    this.items = [];
    for (const n of SPOTS) { const it = { id: n, x: 0, z: 0 }; if (this.place(it)) this.items.push(it); }
    this.total = this.items.length;
    // a token placed while landmarks around it were still to be built moves to where a full build puts it once they are
    onLandmarks(game, (b, ch) => { for (const it of this.items) if (it.prov && game.spawns.touched(it.id, ch)) this.place(it); }, 3);
    const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', emissive: '#ff5f05', emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2 }));
    this.mesh = new THREE.InstancedMesh(blockI(), mat, this.total); this.mesh.castShadow = true; this.mesh.name = 'blocki'; this.mesh.frustumCulled = false;
    const ringM = new THREE.MeshBasicMaterial({ color: '#ffb27a', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.55, 0.7, 32).rotateX(-Math.PI / 2), ringM, this.total); this.rings.frustumCulled = false;
    game.scene.add(this.mesh, this.rings);
    this.o = new THREE.Object3D(); this.t = 0; this.burst = null;
  }
  // where a token stands: a step to the side of its place's start spot (as the spot was at load, before any door was
  // known), still clear of walls
  place(it) {
    const g = this.g, s = g.spawns.find(it.id, { doors: false }); if (!s) return false;
    const side = s.yaw + Math.PI / 2; let x = s.x + Math.sin(side) * 3, z = s.z - Math.cos(side) * 3;
    if (g.collision.inside(x, z, 0.1)) { x = s.x; z = s.z; }
    it.x = x; it.z = z; it.prov = !!s.prov;
    return true;
  }
  count() { return this.items.filter(i => this.got.has(i.id)).length; }
  nearest() {
    const P = this.g.player.pos; let best = null, bd = 1e9;
    for (const i of this.items) { if (this.got.has(i.id)) continue; const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  update(dt) {
    const cam = this.g.camera.position;
    const g = this.g; this.t += dt;
    const P = g.player.pos; let k = 0;
    for (const it of this.items) {
      const have = this.got.has(it.id);
      if (!have && g.state === 'play' && !(g.guide && g.guide.quiet) && (it.x - P.x) ** 2 + (it.z - P.z) ** 2 < 1.69 && P.y < 2) this.collect(it);   // (squared: Math.hypot allocates)
      const s = have ? 0.0001 : 1;
      const near = Math.sqrt((it.x - cam.x) ** 2 + (1.25 - cam.y) ** 2 + (it.z - cam.z) ** 2); let lens = Math.min(1, Math.max(0.001, (near - 1.7) / 1.1)); if (lens < 0.2) lens = 0.001;   // one right before the lens hides you: it shrinks away
      this.o.position.set(it.x, 1.25 + Math.sin(this.t * 2 + k) * 0.12, it.z); this.o.rotation.set(0, this.t * 1.6 + k, 0); this.o.scale.setScalar(s * lens); this.o.updateMatrix();
      this.mesh.setMatrixAt(k, this.o.matrix);
      this.o.position.y = GROUND.mark; this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(s * (1 + 0.08 * Math.sin(this.t * 3 + k))); this.o.updateMatrix();
      this.rings.setMatrixAt(k, this.o.matrix);
      k++;
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.rings.instanceMatrix.needsUpdate = true;
  }
  collect(it) {
    const g = this.g; this.got.add(it.id); localStorage.setItem('uiuc.blocki', JSON.stringify([...this.got]));
    const n = this.count(), A = g.activities;
    bus.emit('collect', { id: it.id, n, total: this.total });
    if (n === this.total) A.done('blocki', 'Every Block I!', `All ${this.total} found. You know this campus by heart.`);
    else { g.hud.toast(`Block I · ${n} of ${this.total}`, `Found by ${it.id}.`, 2600, { ambient: true }); g.music && g.music.stinger('discover'); }
  }
}
