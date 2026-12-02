// The Main Quad squirrels. Fox, grey and the occasional black squirrel on every quad; Pinto Bean, the piebald,
// shows up on the Main Quad for players who have earned the squirrels' trust (or rubbed Lincoln's nose).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from '../env.js';
import { Collision } from '../collision.js';

const NAMES = ['Acorn', 'Hazel', 'Chester', 'Maple', 'Nutmeg', 'Pip', 'Juniper', 'Biscuit', 'Clover', 'Peanut', 'Cashew', 'Willow', 'Rusty', 'Pecan',
  'Fig', 'Toffee', 'Basil', 'Ginger', 'Hickory', 'Butternut', 'Alma', 'Chief', 'Grainger', 'Altgeld', 'Morrow', 'Foelly', 'Siebel', 'Kinley', 'Sprout', 'Mocha'];
const TYPES = [
  { key: 'fox', label: 'fox squirrel', body: '#9a643c', belly: '#d9a46c', p: 0.58 },
  { key: 'grey', label: 'grey squirrel', body: '#7b7872', belly: '#d8d2c6', p: 0.37 },
  { key: 'black', label: 'black squirrel (rare!)', body: '#1f1d1c', belly: '#2c2826', p: 0.05 },
];

function vcol(geo, fn) {
  const p = geo.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(p.getX(i), p.getY(i), p.getZ(i), c); a.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
function squirrelGeo(bodyHex, bellyHex, piebald = false) {
  const body = new THREE.Color(bodyHex), belly = new THREE.Color(bellyHex), white = new THREE.Color('#f2efe8');
  const pat = (x, y, z, c) => {
    if (piebald) { const n = Math.sin(x * 37 + z * 23) * Math.sin(y * 41 + x * 13) + Math.sin(z * 51 - y * 17) * 0.6; c.copy(n > 0.55 ? body : white); }
    else c.copy(y < 0.07 ? belly : body);
  };
  const torso = vcol(new THREE.SphereGeometry(0.07, 10, 8).scale(0.85, 0.9, 1.45).translate(0, 0.1, 0), pat);
  const head = vcol(new THREE.SphereGeometry(0.045, 10, 8).scale(0.9, 0.9, 1.15).translate(0, 0.16, 0.1), pat);
  const ears = [-1, 1].map(s => vcol(new THREE.ConeGeometry(0.012, 0.03, 5).translate(0.022 * s, 0.205, 0.09), pat));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => vcol(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 5).translate(0.035 * sx, 0.035, 0.05 * sz), (x, y, z, c) => c.copy(body).multiplyScalar(0.8)));
  const eye = [-1, 1].map(s => vcol(new THREE.SphereGeometry(0.008, 5, 4).translate(0.03 * s, 0.17, 0.135), (x, y, z, c) => c.set('#0b0908')));
  const strip = (g) => { g.deleteAttribute('uv'); return g; };
  const bodyG = mergeGeometries([torso, head, ...ears, ...legs, ...eye].map(g => strip(g.index ? g.toNonIndexed() : g)));
  // bushy tail: a curved chain of fat spheres, pivot at the rump
  const tailParts = [];
  for (let i = 0; i < 6; i++) { const t = i / 5; const r = 0.035 + 0.025 * Math.sin(t * Math.PI); tailParts.push(vcol(new THREE.SphereGeometry(r, 8, 6).translate(0, 0.03 + t * 0.2, -0.04 - Math.sin(t * 2.2) * 0.09), pat)); }
  const tailG = mergeGeometries(tailParts.map(g => strip(g.index ? g.toNonIndexed() : g)));
  return { bodyG, tailG };
}

export class Squirrels {
  constructor(game, acts) {
    this.g = game; this.acts = acts;
    this.mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    const W = game.world;
    const zones = ['Main Quad', 'South Quad', 'Bardeen Quadrangle', 'Ikenberry Commons', 'Hallene Gateway', 'Illinois Field', 'Morrow Plots'];
    this.zones = [];
    const ringOf = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
    for (const n of zones) {
      const p = W.places.find(q => q.n === n); if (!p || !p.poly) continue;
      const poly = ringOf(p.poly);
      this.zones.push({ name: n, poly, n: n === 'Main Quad' ? 26 : n === 'Morrow Plots' ? 3 : 8 });
    }
    // extra: Beckman Quadrangle and Alma Mater Plaza from areas
    for (const [cls, f, , ni] of W.areas) { const nm = ni >= 0 ? W.names[ni] : ''; if (nm === 'Beckman Quadrangle' || nm === 'Alma Mater Plaza') this.zones.push({ name: nm, poly: ringOf(f), n: 5 }); }
    this.list = [];
    let id = 0;
    const r = Math.random;
    for (const z of this.zones) {
      for (let i = 0; i < z.n; i++) {
        const p = this.randomIn(z.poly); if (!p) continue;
        let roll = r(), type = TYPES[0]; for (const t of TYPES) { if (roll < t.p) { type = t; break; } roll -= t.p; }
        this.list.push({ id: id++, name: NAMES[(id * 7) % NAMES.length], type, zone: z, x: p[0], z: p[1], y: 0, yaw: r() * 6.28, state: 'idle', t: r() * 3, tx: p[0], tz: p[1], hop: 0, eat: 0, climb: 0 });
      }
    }
    const types = TYPES.map(t => squirrelGeo(t.body, t.belly));
    this.meshes = TYPES.map((t, k) => {
      const n = this.list.filter(s => s.type === t).length || 1;
      const body = new THREE.InstancedMesh(types[k].bodyG, this.mat, n), tail = new THREE.InstancedMesh(types[k].tailG, this.mat, n);
      body.castShadow = tail.castShadow = true; body.frustumCulled = tail.frustumCulled = false;
      game.scene.add(body); game.scene.add(tail);
      return { body, tail, items: this.list.filter(s => s.type === t) };
    });
    // Pinto Bean
    const pb = squirrelGeo('#8a5a36', '#f2efe8', true);
    this.pinto = { mesh: new THREE.Group(), name: 'Pinto Bean', active: false, x: 0, z: 0, y: 0, yaw: 0, state: 'idle', t: 0, tx: 0, tz: 0, hop: 0, eat: 0, climb: 0, pinto: true, type: { label: 'piebald squirrel' } };
    const pbBody = new THREE.Mesh(pb.bodyG, this.mat), pbTail = new THREE.Mesh(pb.tailG, this.mat);
    pbBody.castShadow = pbTail.castShadow = true;
    this.pinto.mesh.add(pbBody); this.pinto.mesh.add(pbTail); this.pinto.tailMesh = pbTail; this.pinto.mesh.visible = false;
    this.pinto.mesh.scale.setScalar(1.6);
    game.scene.add(this.pinto.mesh);
    this.mainQuad = this.zones.find(z => z.name === 'Main Quad');
    this.o = new THREE.Object3D();
    this.hearts = [];
  }
  randomIn(poly) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let k = 0; k < 40; k++) {
      const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0);
      if (Collision.pip(x, z, poly) && !this.g.collision.inside(x, z)) return [x, z];
    }
    return null;
  }
  spawnPinto() {
    if (this.pinto.active || !this.mainQuad) return;
    const p = this.randomIn(this.mainQuad.poly); if (!p) return;
    Object.assign(this.pinto, { active: true, x: p[0], z: p[1], tx: p[0], tz: p[1], state: 'idle', t: 2, zone: this.mainQuad });
    this.pinto.mesh.visible = true;
    this.g.music && this.g.music.stinger('rare');
    this.acts.hud.toast('A rustle in the leaves', 'Something white and spotted just darted across the Main Quad…');
  }
  nearestFeedable(px, pz) {
    let best = null, bd = 2.4;
    const all = this.pinto.active ? [...this.list, this.pinto] : this.list;
    for (const s of all) { if (s.state === 'flee' || s.climb > 0.2) continue; const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  feed(s) {
    s.state = 'eat'; s.eat = 2.2; s.t = 2.2;
    this.acts.audio.crunch(); setTimeout(() => this.acts.audio.chirp(), 500);
    this.spawnHeart(s.x, s.z);
    const st = this.acts.state;
    st.fed = st.fed || [];
    const key = s.pinto ? 'pinto' : 'sq' + s.id;
    const isNew = !st.fed.includes(key);
    if (isNew) st.fed.push(key);
    if (s.pinto) {
      this.acts.done('pinto', 'Pinto Bean befriended!', 'The legendary piebald squirrel took a peanut from your hand. Few have been so lucky.');
    } else {
      this.acts.hud.toast(isNew ? 'New friend' : 'Snack time', `${s.name} the ${s.type.label} ${isNew ? 'trusts you now' : 'is happy to see you again'}. (${st.fed.filter(k => k !== 'pinto').length} befriended)`);
      if (st.fed.filter(k => k !== 'pinto').length >= 5) this.acts.done('feed5', 'Squirrel whisperer', 'Five squirrels befriended. The Main Quad squirrels will talk about you.');
    }
    this.acts.save();
    // trust → Pinto Bean appears
    if (!this.pinto.active && (st.fed.length >= 3 || this.acts.luck > 0)) setTimeout(() => this.spawnPinto(), 4000);
  }
  spawnHeart(x, z) {
    const el = document.createElement('div'); el.textContent = '♥'; el.style.cssText = 'position:fixed;color:#ff7a3c;font-size:28px;pointer-events:none;z-index:25;text-shadow:0 1px 6px rgba(0,0,0,.5);transition:transform 1.2s ease-out, opacity 1.2s;';
    document.body.appendChild(el);
    this.hearts.push({ el, x, z, t: 0 });
  }
  scare(x, z, r) { for (const s of [...this.list, this.pinto]) if (Math.hypot(s.x - x, s.z - z) < r && s.climb === 0) this.flee(s, x, z); }
  flee(s, fx, fz) {
    // run to the nearest tree and climb it
    let best = null, bd = 25;
    this.g.trees.forEachNear(s.x, s.z, 25, (tx, tz) => { const d = Math.hypot(tx - s.x, tz - s.z); if (d < bd) { bd = d; best = [tx, tz]; } });
    if (best) { s.tx = best[0]; s.tz = best[1]; s.state = 'flee'; s.tree = true; }
    else { const a = Math.atan2(s.x - fx, s.z - fz); s.tx = s.x + Math.sin(a) * 8; s.tz = s.z + Math.cos(a) * 8; s.state = 'flee'; s.tree = false; }
    s.t = 6;
  }
  step(s, dt, P, pSpeed) {
    const dP = Math.hypot(s.x - P.x, s.z - P.z);
    if (dP > 140) return false;
    s.t -= dt;
    if (s.state !== 'flee' && s.state !== 'eat' && s.climb === 0 && dP < (s.pinto ? 6 : 3.2) && (pSpeed > 3.2 || this.g.player.riding) && this.g.player.pos.y < 4) this.flee(s, P.x, P.z);
    if (s.state === 'eat') { s.eat -= dt; if (s.eat <= 0) { s.state = 'idle'; s.t = 1 + Math.random() * 2; } }
    else if (s.state === 'flee') {
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
      if (d > 0.4) { const sp = s.pinto ? 7 : 5.5; s.x += dx / d * Math.min(d, sp * dt); s.z += dz / d * Math.min(d, sp * dt); s.yaw = Math.atan2(dx, dz); s.hop += dt * 16; }
      else if (s.tree) { s.climb = Math.min(1, s.climb + dt * 0.8); }
      if (s.t <= 0 && dP > 8) { s.state = 'idle'; s.t = 2; }
    } else if (s.climb > 0) {
      s.climb = Math.max(0, s.climb - dt * 0.25);
    } else if (s.state === 'walk') {
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
      if (d < 0.2 || s.t <= 0) { s.state = 'idle'; s.t = 1 + Math.random() * 4; }
      else { const sp = 1.8; s.x += dx / d * sp * dt; s.z += dz / d * sp * dt; s.yaw = Math.atan2(dx, dz); s.hop += dt * 13; }
    } else if (s.t <= 0) {
      // bold campus squirrels: drift toward a still player
      if (dP < 7 && pSpeed < 0.3 && Math.random() < 0.5) { const a = Math.atan2(P.x - s.x, P.z - s.z); s.tx = s.x + Math.sin(a) * (dP - 1.2); s.tz = s.z + Math.cos(a) * (dP - 1.2); }
      else { const p = this.randomNear(s); s.tx = p[0]; s.tz = p[1]; }
      s.state = 'walk'; s.t = 6;
    }
    if (s.pinto && s.climb === 0 && s.state !== 'flee' && s.zone && !Collision.pip(s.x, s.z, s.zone.poly)) { const p = this.randomIn(s.zone.poly); if (p) { s.tx = p[0]; s.tz = p[1]; s.state = 'walk'; } }
    return true;
  }
  randomNear(s) {
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * 6.28, r = 2 + Math.random() * 6; const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
      if (Collision.pip(x, z, s.zone.poly) && !this.g.collision.inside(x, z)) return [x, z];
    }
    return [s.x, s.z];
  }
  pose(s, o) {
    const hopY = (s.state === 'walk' || s.state === 'flee') ? Math.abs(Math.sin(s.hop)) * 0.09 : 0;
    const climbY = s.climb * 3.2;
    o.position.set(s.x, hopY + climbY, s.z);
    o.rotation.set(s.climb > 0 ? -Math.PI / 2 * Math.min(1, s.climb * 3) : (s.state === 'eat' ? -0.7 : 0), s.yaw, 0, 'YXZ');
    o.scale.setScalar(s.pinto ? 1.6 : 1.5);
  }
  update(dt) {
    const P = this.g.player.pos, pSpeed = this.g.player.speed;
    for (const m of this.meshes) {
      let i = 0;
      for (const s of m.items) {
        this.step(s, dt, P, pSpeed);
        this.pose(s, this.o); this.o.updateMatrix();
        m.body.setMatrixAt(i, this.o.matrix);
        const flick = Math.sin(this.g.t * 6 + s.id) * 0.15 + (s.state === 'walk' || s.state === 'flee' ? Math.sin(s.hop) * 0.3 : 0);
        this.o.rotateX(flick); this.o.updateMatrix();
        m.tail.setMatrixAt(i, this.o.matrix);
        i++;
      }
      m.body.count = m.tail.count = i;
      m.body.instanceMatrix.needsUpdate = m.tail.instanceMatrix.needsUpdate = true;
    }
    const pb = this.pinto;
    if (pb.active) {
      this.step(pb, dt, P, pSpeed);
      this.pose(pb, pb.mesh);
      pb.tailMesh.rotation.x = Math.sin(this.g.t * 7) * 0.2;
      const d = Math.hypot(pb.x - P.x, pb.z - P.z);
      if (d < 14 && !this.acts.state.spotted) { this.acts.state.spotted = true; this.acts.hud.toast('Spotted!', 'That\'s Pinto Bean, the piebald squirrel! Walk up slowly and press E to offer a peanut.'); this.acts.save(); }
    }
    // hearts float
    const cam = this.g.camera, v = new THREE.Vector3();
    this.hearts = this.hearts.filter(h => {
      h.t += dt; v.set(h.x, 0.6 + h.t * 1.2, h.z).project(cam);
      h.el.style.left = ((v.x + 1) / 2 * innerWidth - 10) + 'px'; h.el.style.top = ((1 - v.y) / 2 * innerHeight - 20) + 'px';
      h.el.style.opacity = String(Math.max(0, 1 - h.t / 1.4));
      if (h.t > 1.4 || v.z > 1) { h.el.remove(); return false; }
      return true;
    });
  }
}
