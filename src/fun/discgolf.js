// Quad disc golf: nine baskets down the Main Quad, the elms as hazards. Hold F (Throw on touch) to wind up the
// power meter, steer with A / D while winding to bend the flight, let go to throw. A dotted line previews the
// flight; the white tick on the meter is the power that reaches the chains. Own disc physics (lift, drag, turn,
// fade, skips, trees, walls, chains). Par, birdies, aces, a scorecard and course records, all saved.
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';
import { ACORN } from './ui.js';
import { isTouch } from '../config.js';
import { bus } from '../bus.js';

// tee [x, z], basket [x, z], par
export const HOLES = [
  { tee: [0, -152], bk: [-14, -100], par: 3, name: 'Union Steps' },
  { tee: [-8, -92], bk: [14, -40], par: 3, name: 'The Crossing' },
  { tee: [8, -30], bk: [-14, 22], par: 3, name: 'Middle Lawn' },
  { tee: [-8, 30], bk: [12, 82], par: 3, name: 'Foellinger Approach' },
  { tee: [6, 90], bk: [-32, 112], par: 3, name: 'Elm Pocket' },
  { tee: [-34, 100], bk: [-36, 20], par: 3, name: 'West Walk' },
  { tee: [-36, 8], bk: [-38, -62], par: 3, name: 'English Corridor' },
  { tee: [-30, -72], bk: [36, -100], par: 3, name: 'Noyes Diagonal' },
  { tee: [30, -112], bk: [4, -162], par: 3, name: 'Homeward' },
];
const PAR = HOLES.reduce((a, h) => a + h.par, 0);
const NAMES = { '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
const PTS = { ace: 150, '-2': 100, '-1': 50, '0': 25, '1': 10 };

// --- flight model, shared by the throw and the aim preview
const V0 = (p) => 4 + 30 * p;
const TH = 0.15;
function stepDisc(s, dt, curve) {
  const sp = Math.hypot(s.vx, s.vz) || 1e-3;
  const lift = Math.min(8.4, 0.24 * sp + 0.0065 * sp * sp);
  s.vy += (-9.8 + lift) * dt; s.vy *= 1 - 0.3 * dt;
  const k = 0.09 + 0.004 * sp; s.vx *= 1 - k * dt; s.vz *= 1 - k * dt;
  const rx = -s.vz / sp, rz = s.vx / sp, a = curve * 3.4 * Math.min(1, sp / 14) - 2.0 * Math.max(0, 1 - sp / 13);
  s.vx += rx * a * dt; s.vz += rz * a * dt;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
}
// range tables: power -> landing distance, and distance where the disc drops through chain height (1 m)
const TABLE = (() => {
  const out = [];
  for (let i = 0; i <= 200; i++) {
    const p = i / 200, s = { x: 0, y: 1.2, z: 0, vx: 0, vy: V0(p) * Math.sin(TH), vz: -V0(p) * Math.cos(TH) };
    let chain = null, t = 0;
    while (s.y > 0.03 && t < 15) { const py = s.y; stepDisc(s, 1 / 60, 0); t += 1 / 60; if (chain === null && py >= 1.0 && s.y < 1.0 && s.vy < 0) chain = -s.z; }
    out.push({ p, land: -s.z, chain: chain ?? -s.z * 0.9 });
  }
  return out;
})();
const powerFor = (d, key = 'chain') => { for (let i = 1; i < TABLE.length; i++) if (TABLE[i][key] >= d) { const a = TABLE[i - 1], b = TABLE[i]; return a.p + (b.p - a.p) * (d - a[key]) / (b[key] - a[key] || 1); } return 1; };

export class DiscGolf {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    this.round = null; this.hole = null; this.disc = null; this.charge = null;
    this.buildCourse();
    // the disc
    const prof = [[0, 0.028], [0.06, 0.027], [0.095, 0.02], [0.108, 0.006], [0.105, -0.008], [0.09, -0.012], [0.08, -0.004], [0, -0.004]].map(([r, y]) => new THREE.Vector2(r, y));
    this.discMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.35, side: THREE.DoubleSide })));
    this.discMesh.scale.setScalar(2.1); this.discMesh.castShadow = true; this.discMesh.visible = false; g.scene.add(this.discMesh);
    // the lie marker and the aim dots
    this.lie = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3d').multiplyScalar(1.6), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    this.lie.visible = false; this.lie.renderOrder = 2; g.scene.add(this.lie);
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c8').multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), 40);
    this.dots.count = 0; this.dots.frustumCulled = false; this.dots.renderOrder = 2; g.scene.add(this.dots);
    this.o = new THREE.Object3D(); this.cam = new THREE.Vector3(); this.camT = 0;
    this.meter = fun.ui.meter;
  }
  rec() { return this.fun.s.golf; }
  buildCourse() {
    const g = this.g, n = HOLES.length;
    // baskets: pole, tray, chains, top band, a number plate, all in one instanced mesh with vertex colours
    const parts = [], col = (geo, c) => { const C = new THREE.Color(c), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
    parts.push(col(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8).translate(0, 0.775, 0), '#9aa3ad'));
    parts.push(col(new THREE.CylinderGeometry(0.33, 0.27, 0.28, 18, 1, true).translate(0, 0.66, 0), '#c8ced6'));
    parts.push(col(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18).translate(0, 0.53, 0), '#8c949e'));
    parts.push(col(new THREE.TorusGeometry(0.31, 0.02, 6, 24).rotateX(Math.PI / 2).translate(0, 1.42, 0), '#ff5f05'));
    parts.push(col(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 18).translate(0, 1.45, 0), '#ff5f05'));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const p0 = new THREE.Vector3(Math.cos(a) * 0.29, 1.4, Math.sin(a) * 0.29), p1 = new THREE.Vector3(Math.cos(a) * 0.05, 0.86, Math.sin(a) * 0.05); const d = p1.clone().sub(p0); const c = new THREE.CylinderGeometry(0.008, 0.008, d.length(), 4); c.translate(0, d.length() / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); c.translate(p0.x, p0.y, p0.z); parts.push(col(c, '#d7dce2')); }
    const geo = mergeGeoms(parts);
    const bm = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 }));
    this.baskets = new THREE.InstancedMesh(geo, bm, n); this.baskets.castShadow = true; this.baskets.name = 'fun-baskets';
    const tees = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.08, 2.6), fogify(new THREE.MeshStandardMaterial({ color: '#b9b3a6', roughness: 0.9 })), n); tees.receiveShadow = true; tees.name = 'fun-tees';
    const o = new THREE.Object3D();
    HOLES.forEach((h, i) => {
      o.position.set(h.bk[0], 0, h.bk[1]); o.rotation.set(0, 0, 0); o.updateMatrix(); this.baskets.setMatrixAt(i, o.matrix);
      h.yaw = Math.atan2(h.bk[0] - h.tee[0], -(h.bk[1] - h.tee[1])); h.len = Math.hypot(h.bk[0] - h.tee[0], h.bk[1] - h.tee[1]);
      o.position.set(h.tee[0], 0.04, h.tee[1]); o.rotation.set(0, -h.yaw, 0); o.updateMatrix(); tees.setMatrixAt(i, o.matrix);
      g.collision.addCircle(h.bk[0], h.bk[1], 0.12, 1.5, 6);
      h.sign = this.sign(i, h); h.sign.visible = false; g.scene.add(h.sign);
    });
    g.scene.add(this.baskets, tees);
  }
  // a small sign floating over each tee: hole number, par, distance
  sign(i, h) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = 'rgba(13,26,48,0.85)'; x.beginPath(); x.roundRect(8, 8, 240, 112, 22); x.fill(); x.strokeStyle = '#ff5f05'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#ffb27a'; x.font = '800 22px -apple-system, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(`HOLE ${i + 1} · PAR ${h.par}`, 128, 46);
    x.fillStyle = '#f4ead8'; x.font = '900 40px -apple-system, Arial, sans-serif'; x.fillText(`${Math.round(h.len)} m`, 128, 96);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    s.scale.set(1.6, 0.8, 1); s.position.set(h.tee[0] - Math.cos(h.yaw) * 1.4, 1.6, h.tee[1] - Math.sin(h.yaw) * 1.4); s.renderOrder = 6;
    return s;
  }
  goal() {
    const H = this.hole;
    if (!H) { const R = this.round; if (!R) return null; const n = HOLES[R.next]; return { label: `Disc golf: tee off Hole ${R.next + 1}`, x: n.tee[0], z: n.tee[1] }; }
    const h = HOLES[H.i], d = this.disc;
    if (d && d.state === 'rest' && !H.near) return { label: `Hole ${H.i + 1}: walk to your disc`, x: d.x, z: d.z };
    return { label: `Hole ${H.i + 1} · par ${h.par} · stroke ${H.strokes + 1}`, x: h.bk[0], z: h.bk[1] };
  }
  prompt(P) {
    if (this.hole || this.fun.races.run) return null;
    for (let i = 0; i < HOLES.length; i++) {
      const h = HOLES[i], d = Math.hypot(P.x - h.tee[0], P.z - h.tee[1]);
      if (d < 2.2) {
        const R = this.round, best = this.rec().holes[i + 1];
        const label = R ? `Tee off: Hole ${i + 1} · par ${h.par}` : `Disc golf: tee off Hole ${i + 1} · par ${h.par}${best ? ` · best ${best}` : ''}`;
        return { d: d - 0.3, label, onInteract: () => this.startHole(i) };
      }
    }
    return null;
  }
  startHole(i) {
    const g = this.g, fun = this.fun, P = g.player, h = HOLES[i];
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (P.riding) P.setBike(false);
    if (!this.round || this.round.next !== i) this.round = { start: i, next: i, cards: [], full: i === 0 };
    this.hole = { i, strokes: 0, lieX: h.tee[0], lieZ: h.tee[1], prevX: h.tee[0], prevZ: h.tee[1], near: true, tree: false };
    this.disc = { state: 'rest', x: h.tee[0], y: 0.03, z: h.tee[1] };
    P.pos.set(h.tee[0], 0, h.tee[1]); P.facing = h.yaw; g.rig.yaw = h.yaw; g.rig.pitch = 0.18;
    g.activities.frisbee.state = 'golf'; // keep F for the disc while playing
    fun.ui.showSplash(`Hole ${i + 1} · par ${h.par}`, h.name, `${Math.round(h.len)} m · ${isTouch ? 'hold Throw to wind up, let go to throw' : 'hold F to wind up, A / D to bend, let go to throw'}`, '', true);
    fun.track();
  }
  end(quiet) {
    this.hole = null; this.round = null; this.disc = null; this.charge = null;
    this.discMesh.visible = false; this.lie.visible = false; this.dots.count = 0; this.meter.classList.remove('on');
    if (this.g.activities.frisbee.state === 'golf') this.g.activities.frisbee.state = 'held';
    if (!quiet) this.g.hud.toast('Disc golf', 'Round ended. Any tee starts a new one.', 2600);
  }
  update(dt) {
    const g = this.g, fun = this.fun, P = g.player, I = g.input, H = this.hole;
    // signs and baskets only matter near the Quad
    const nearQuad = Math.abs(P.pos.x) < 260 && P.pos.z > -330 && P.pos.z < 330;
    this.baskets.visible = nearQuad;
    for (const h of HOLES) h.sign.visible = nearQuad && Math.hypot(P.pos.x - h.tee[0], P.pos.z - h.tee[1]) < 40 && (!H || H.i === HOLES.indexOf(h));
    if (this.linger > 0) { this.linger -= dt; const d = this.lingerAt; g.camera.position.copy(this.cam); g.camera.lookAt(d.x, d.y, d.z); }
    if (H || this.round) g.activities.stillT = 0; // no "sit on the lawn" prompt mid-round
    if (!H) {
      // between holes: drop the round if you wander off or hop on a board
      const R = this.round;
      if (R && g.state === 'play') { const n = HOLES[R.next]; if (P.boarding || Math.hypot(P.pos.x - n.tee[0], P.pos.z - n.tee[1]) > 300) this.end(); }
      return;
    }
    const h = HOLES[H.i], d = this.disc;
    if (g.state === 'play' && (P.boarding || P.riding)) { this.end(); return; }
    // walked off the Quad
    if (Math.hypot(P.pos.x - h.bk[0], P.pos.z - h.bk[1]) > 260) { this.end(); return; }
    if (d.state === 'fly' || d.state === 'roll') { this.flight(dt); return; }
    if (d.state === 'in') return;
    // at rest: show the lie, wait for the player to stand at it
    this.discMesh.visible = true; this.discMesh.position.set(d.x, 0.04, d.z); this.discMesh.rotation.set(0, 0, 0);
    this.lie.visible = true; this.lie.position.set(d.x, GROUND.mark, d.z); this.lie.scale.setScalar(1 + Math.sin(fun.t * 4) * 0.08);
    H.near = Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 2.6;
    const dist = Math.hypot(h.bk[0] - d.x, h.bk[1] - d.z);
    fun.ui.setQuestHUD(`Disc golf${this.round && this.round.cards.length ? ` · round ${this.score()}` : ''}`, '', H.near ? `${Math.round(dist)} m to the basket` : '', null);
    if (g.state !== 'play') return;
    const held = I.keys.has('KeyF');
    if (!H.near) { if (held && I.wasPressed('KeyF')) fun.ui.callout('Walk to your disc first', '#ffd28a'); this.meter.classList.remove('on'); this.dots.count = 0; return; }
    // charging
    if (held && !this.charge && I.wasPressed('KeyF')) this.charge = { t: 0, curve: 0 };
    if (this.charge) {
      const C = this.charge; C.t += dt;
      const ph = (C.t / 1.05) % 2, power = ph < 1 ? ph : 2 - ph; // sweeps up and back down: let go on the tick
      C.p = Math.max(0.02, power);
      C.curve = Math.max(-1, Math.min(1, C.curve + I.axis()[0] * dt * 2.2));
      P.stun = 0.1; P.speed = 0; P.facing = g.rig.yaw;
      P.pos.x += (d.x - P.pos.x) * Math.min(1, dt * 8); P.pos.z += (d.z - P.pos.z) * Math.min(1, dt * 8);
      const tick = Math.min(1, powerFor(dist));
      this.meter.classList.add('on');
      this.meter.querySelector('.lb').textContent = `Power ${Math.round(C.p * 100)}%${Math.abs(C.curve) > 0.08 ? ` · bend ${C.curve > 0 ? 'right' : 'left'} ${Math.round(Math.abs(C.curve) * 100)}%` : ''}`;
      this.meter.querySelector('i').style.width = (C.p * 100) + '%';
      this.meter.querySelector('b').style.left = `calc(${(tick * 100).toFixed(1)}% - 1px)`;
      this.preview(d, C.p, C.curve, g.rig.yaw);
      if (!held) this.throw(C.p, C.curve, g.rig.yaw);
    }
  }
  preview(d, p, curve, yaw) {
    const s = { x: d.x, y: 1.2, z: d.z, vx: Math.sin(yaw) * V0(p) * Math.cos(TH), vy: V0(p) * Math.sin(TH), vz: -Math.cos(yaw) * V0(p) * Math.cos(TH) };
    let n = 0, t = 0, acc = 0;
    while (s.y > 0.03 && t < 8 && n < 40) {
      const px = s.x, pz = s.z; stepDisc(s, 1 / 30, curve); t += 1 / 30; acc += Math.hypot(s.x - px, s.z - pz);
      if (acc > 2.4) { acc = 0; this.o.position.set(s.x, 0.07, s.z); this.o.scale.setScalar(0.7 + Math.min(1.2, s.y * 0.12)); this.o.updateMatrix(); this.dots.setMatrixAt(n++, this.o.matrix); }
    }
    this.o.position.set(s.x, 0.07, s.z); this.o.scale.setScalar(2.2); this.o.updateMatrix(); if (n < 40) this.dots.setMatrixAt(n++, this.o.matrix);
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true;
  }
  throw(p, curve, yaw) {
    const fun = this.fun, H = this.hole, d = this.disc, g = this.g;
    this.charge = null; this.meter.classList.remove('on'); this.dots.count = 0;
    H.strokes++; H.prevX = d.x; H.prevZ = d.z; H.tree = false;
    const v = V0(p);
    Object.assign(d, { state: 'fly', x: d.x + Math.sin(yaw) * 0.5, y: 1.2, z: d.z - Math.cos(yaw) * 0.5, vx: Math.sin(yaw) * v * Math.cos(TH), vy: v * Math.sin(TH), vz: -Math.cos(yaw) * v * Math.cos(TH), curve, t: 0, spin: 0, rest: 0 });
    this.lie.visible = false;
    fun.sfx.throw();
    // a quick throwing arm
    this.camT = 0; this.cam.copy(g.camera.position);
    fun.bump('throws');
  }
  flight(dt) {
    const g = this.g, fun = this.fun, H = this.hole, d = this.disc, h = HOLES[H.i], P = g.player;
    if (g.state !== 'play') return;
    P.stun = 0.1;
    const sub = 3, sdt = dt / sub;
    for (let k = 0; k < sub && (d.state === 'fly' || d.state === 'roll'); k++) {
      d.t += sdt;
      if (d.state === 'fly') {
        const px = d.x, py = d.y, pz = d.z;
        stepDisc(d, sdt, d.curve);
        // the basket: chains catch a disc coming in at a sane speed; the tray catches a dropping one
        const bd = Math.hypot(d.x - h.bk[0], d.z - h.bk[1]), sp = Math.hypot(d.vx, d.vy, d.vz);
        if (bd < 0.42 && d.y > 0.5 && d.y < 1.45) {
          if ((d.y > 0.82 && sp < 25) || (d.y <= 0.82 && d.vy < 0)) { this.holed(); return; }
          d.vx *= -0.25; d.vz *= -0.25; d.vy = Math.min(d.vy, 0); fun.sfx.clank(); fun.ui.callout('Spit out!', '#9fd8ff');
        } else if (bd < 0.1 && d.y < 0.5) { d.vx *= -0.3; d.vz *= -0.3; fun.sfx.clank(); }
        // walls (and roofs: landing on one costs a stroke)
        const wall = g.collision.inside(d.x, d.z, d.y);
        if (wall) {
          if (py > wall.h - 0.3 && d.vy < 0) { this.roof(); return; }
          d.x = px; d.z = pz; d.vx *= -0.3; d.vz *= -0.3; d.vy = Math.min(d.vy, 0) - 1; fun.sfx.thud();
        }
        // trees: trunks bounce, canopies swallow speed
        g.trees.forEachNear(d.x, d.z, 4, (tx, tz, th) => {
          const r = Math.hypot(d.x - tx, d.z - tz);
          if (d.y < th * 0.4 && r < 0.45) { d.x = px; d.z = pz; d.vx *= -0.35; d.vz *= -0.35; fun.sfx.thunk(); this.treeCall(); }
          else if (d.y >= th * 0.4 && d.y < th * 1.02 && r < Math.max(1.6, th * 0.26) && !d.inCanopy) {
            d.inCanopy = true; d.vx *= 0.3; d.vz *= 0.3; d.vy = Math.min(d.vy, -0.5); fun.sfx.thunk(); this.treeCall();
            fun.fx.burst('leaf', d.x, d.y, d.z, 10, { speed: 2 });
          }
        });
        if (d.inCanopy && d.t % 0.5 < sdt) d.inCanopy = false;
        if (d.y <= 0.04) {
          d.y = 0.04;
          const hs = Math.hypot(d.vx, d.vz);
          if (hs > 6 && d.vy < -0.5) { d.vy = -d.vy * 0.22; d.vx *= 0.55; d.vz *= 0.55; fun.sfx.tok(); }
          else { d.state = 'roll'; d.vx *= 0.5; d.vz *= 0.5; fun.sfx.tok(); }
        }
      } else {
        const hs = Math.hypot(d.vx, d.vz), dec = 6 * sdt;
        if (hs <= dec) { d.vx = d.vz = 0; this.rest(); return; }
        d.vx -= d.vx / hs * dec; d.vz -= d.vz / hs * dec;
        const nx = d.x + d.vx * sdt, nz = d.z + d.vz * sdt;
        if (g.collision.inside(nx, nz, 0.05)) { d.vx *= -0.3; d.vz *= -0.3; } else { d.x = nx; d.z = nz; }
      }
    }
    // the disc in flight: spinning, tilted by its curve
    const m = this.discMesh; m.visible = true; m.position.set(d.x, d.y, d.z);
    d.spin += dt * 30; m.rotation.set(d.state === 'fly' ? -d.curve * 0.3 : 0, d.spin, d.state === 'fly' ? 0.08 : 0);
    if (d.state === 'fly') for (let k = 0; k < 2; k++) fun.fx.emit('spark', d.x, d.y, d.z, { speed: 0.25, size: 0.32, life: 0.6, colors: ['#ffb27a', '#ffe2a0', '#ff8a3d'] });
    // chase camera: behind and above the disc, easing toward it
    this.camT += dt;
    const sp = Math.hypot(d.vx, d.vz) || 1, bx = d.x - d.vx / sp * 5.5, bz = d.z - d.vz / sp * 5.5;
    const k = Math.min(1, dt * 2.5);
    const want = this.cam.set(this.cam.x + (bx - this.cam.x) * k, this.cam.y + (Math.max(3, d.y + 3) - this.cam.y) * k, this.cam.z + (bz - this.cam.z) * k);
    g.camera.position.copy(want); g.camera.lookAt(d.x, d.y, d.z);
  }
  treeCall() { const H = this.hole; if (!H.tree) { H.tree = true; this.fun.ui.callout('Tree!', '#ffd28a'); } }
  roof() {
    const H = this.hole, d = this.disc;
    H.strokes++; Object.assign(d, { state: 'rest', x: H.prevX, z: H.prevZ, y: 0.04 });
    this.fun.ui.callout('On the roof! +1', '#ff9a7a'); this.fun.sfx.fail();
    this.g.hud.toast('Disc golf', 'Your disc is on a roof now. It lives there. Penalty stroke, throw again from your last spot.', 3800);
  }
  rest() {
    const H = this.hole, d = this.disc, h = HOLES[H.i], fun = this.fun;
    d.state = 'rest'; this.linger = 0.7; this.lingerAt = { x: d.x, y: 0.2, z: d.z };
    const bd = Math.hypot(d.x - h.bk[0], d.z - h.bk[1]);
    if (bd > 170) { H.strokes++; Object.assign(d, { x: H.prevX, z: H.prevZ }); fun.ui.callout('Out of bounds! +1', '#ff9a7a'); }
    else if (bd < 1.3) { H.strokes++; fun.ui.callout('Tap-in', '#ffd28a'); setTimeout(() => this.holed(true), 500); d.state = 'in'; return; }
    // like a golf game: after a beat, jog straight to your lie (a quick fade), facing the basket
    clearTimeout(this.walkT);
    this.walkT = setTimeout(() => {
      const g = this.g, P = g.player; if (this.hole !== H || d.state !== 'rest' || Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 2.6) return;
      let x = d.x, z = d.z; if (g.collision.inside(x, z, 0.5)) { x = H.prevX; z = H.prevZ; }
      const f = this.fade || (this.fade = Object.assign(document.createElement('div'), { style: 'position:fixed;inset:0;background:#0d1a30;opacity:0;pointer-events:none;transition:opacity .28s;z-index:40' }));
      if (!f.parentNode) document.body.appendChild(f);
      f.style.opacity = 0.85;
      setTimeout(() => { g.sim.tp(x, z, Math.atan2(h.bk[0] - x, -(h.bk[1] - z))); P.speed = 0; g.rig.pitch = 0.18; f.style.opacity = 0; }, 300);
    }, 900);
  }
  score() { const R = this.round; if (!R) return ''; const n = R.cards.reduce((a, c) => a + c.s - HOLES[c.i].par, 0); return n === 0 ? 'E' : (n > 0 ? '+' : '') + n; }
  holed(tap) {
    const fun = this.fun, g = this.g, H = this.hole, h = HOLES[H.i], d = this.disc;
    d.state = 'in'; this.linger = 1.6; this.lingerAt = { x: h.bk[0], y: 0.9, z: h.bk[1] };
    if (tap) { const P = g.player.pos, dx = h.bk[0] - P.x, dz = h.bk[1] - P.z, l = Math.hypot(dx, dz) || 1; this.cam.set(h.bk[0] - dx / l * 4, 2.2, h.bk[1] - dz / l * 4); }
    this.discMesh.visible = true; this.discMesh.position.set(h.bk[0], 0.62, h.bk[1]);
    if (!tap) fun.sfx.chains(); else fun.sfx.chains();
    const rel = H.strokes - h.par, ace = H.strokes === 1;
    const name = ace ? 'ACE!' : NAMES[String(rel)] || `+${rel}`;
    fun.ui.countdown(name, rel < 0);
    if (ace) { fun.fx.confetti(h.bk[0], 1.6, h.bk[1], 180); fun.sfx.fanfare('gold'); }
    else if (rel < 0) { fun.fx.confetti(h.bk[0], 1.6, h.bk[1], 90); fun.sfx.fanfare('silver'); }
    else fun.fx.burst('spark', h.bk[0], 1.2, h.bk[1], 24, { speed: 3 });
    const pts = ace ? PTS.ace : PTS[String(Math.max(-2, rel))] ?? 5;
    setTimeout(() => fun.award(pts, `Hole ${H.i + 1}: ${name.replace('!', '')}`), 900);
    const R = this.rec(), key = H.i + 1;
    if (R.holes[key] == null || H.strokes < R.holes[key]) R.holes[key] = H.strokes;
    if (ace) { fun.bump('aces'); fun.shop.unlock('chainmail'); }
    fun.save();
    fun.emit('golf-hole', { hole: H.i + 1, strokes: H.strokes, par: h.par }); bus.emit('golf', { phase: 'hole', strokes: H.strokes });
    const round = this.round; round.cards.push({ i: H.i, s: H.strokes });
    const last = H.i === HOLES.length - 1;
    setTimeout(() => {
      this.hole = null; this.disc = null; this.discMesh.visible = false;
      if (last || !round) { this.finishRound(); return; }
      round.next = H.i + 1;
      const n = HOLES[round.next];
      g.hud.toast(`Hole ${round.next + 1} next`, `Par ${n.par}, ${Math.round(n.len)} m. Walk to the next tee and press E.`, 4000);
      this.hole = null;
      this.nextTee = round.next;
      this.fun.track();
    }, 1800);
  }
  finishRound() {
    const fun = this.fun, g = this.g, R = this.round, rec = this.rec();
    this.end(true);
    if (!R) return;
    const strokes = R.cards.reduce((a, c) => a + c.s, 0), par = R.cards.reduce((a, c) => a + HOLES[c.i].par, 0), full = R.full && R.cards.length === HOLES.length;
    let pts = 0, best = false;
    if (full) {
      rec.rounds = (rec.rounds || 0) + 1; pts = 100 + (strokes < par ? 100 : 0);
      if (rec.best == null || strokes < rec.best) { rec.best = strokes; best = true; }
      if (strokes < PAR) fun.shop.unlock('fairway');
      fun.save(); fun.emit('golf-round', { strokes }); bus.emit('golf', { phase: 'round', strokes });
    }
    const rel = strokes - par, relS = rel === 0 ? 'Even par' : (rel > 0 ? '+' : '') + rel;
    const html = `<div class="k">Quad disc golf${full ? '' : ' · practice'}</div><h2>${rel < 0 ? 'Under par!' : rel === 0 ? 'Right on par' : 'Round complete'}</h2>
      <div class="big">${strokes} <span style="font-size:.4em;opacity:.7">${relS}</span></div>${best && rec.rounds > 1 ? '<div class="nb">Course record</div>' : ''}
      <div class="rows">${R.cards.map(c => `<div><span>Hole ${c.i + 1} · ${HOLES[c.i].name}</span><b>${c.s} <small style="opacity:.6">(par ${HOLES[c.i].par})</small></b></div>`).join('')}</div>
      ${pts ? `<div class="rew">${ACORN}+${pts}</div>` : ''}`;
    const prev = g.state; g.state = 'paused';
    fun.ui.card(html, [{ label: 'Done', key: 'Esc', code: 'Escape', gold: true }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; });
    if (pts) setTimeout(() => fun.award(pts, 'Round of disc golf'), 600);
  }
}

function mergeGeoms(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
export { PAR, powerFor };
