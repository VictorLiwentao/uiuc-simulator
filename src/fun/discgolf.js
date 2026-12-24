// Quad disc golf: nine baskets on the Main Quad, each asking for something else (disc-flight.js has the course and the flight).
// Hold F (Throw on touch): the power climbs, let go to throw. A / D bend the flight, looking up throws higher, W / S trim the
// power. A line of dots shows the real flight, up to its last quarter: that part you judge yourself. Wait too long and your
// arm starts to shake. The camera flies behind the disc, waits at the basket when it's close, and takes you straight
// to your next throw or the next tee. Par, birdies, aces, a scorecard and course records, all saved.
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';
import { ACORN } from './ui.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { reach } from '../player.js';
import { HOLES, PAR, HAND, FAR, DT, powerFor, launch, step, fly, basketAt } from './disc-flight.js';

const NAMES = { '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
const PTS = { ace: 150, '-2': 100, '-1': 50, '0': 25, '1': 10 };
const HOOP_PTS = 40, TAP = 1.8;          // acorns for the gold hoop; m from the basket that count as a tap-in
const CLIMB = 1.35, STEADY = 2.1;        // s from nothing to full power; s before your arm starts to shake
const SEEN = 0.74, DOTS = 44, GAP = 1.5; // how much of the flight the line shows; its dots, and the metres between them
const PITCH = 0.1;                       // the camera's tilt that means a flat throw
const LINKS = 12;                        // chains to a basket
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);

export class DiscGolf {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    this.round = null; this.hole = null; this.disc = null; this.charge = null; this.clock = 0; this.later = [];
    this.L = { powerFor, launch, fly, HOLES };   // (the flight, for the tests)
    this.o = new THREE.Object3D(); this.bk = [0, 0, 0]; this.swing = null;
    this.buildCourse();
    // the disc
    const prof = [[0, 0.028], [0.06, 0.027], [0.095, 0.02], [0.108, 0.006], [0.105, -0.008], [0.09, -0.012], [0.08, -0.004], [0, -0.004]].map(([r, y]) => new THREE.Vector2(r, y));
    this.discMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.35, side: THREE.DoubleSide })));
    this.discMesh.castShadow = true; this.discMesh.visible = false; g.scene.add(this.discMesh);
    // the lie marker, the aim line (dots in the air) and where it comes down (or what it hits)
    const glow = (c, k, o = 0.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false });
    this.lie = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2), glow('#ff8a3d', 1.6));
    this.dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), glow('#ffffff', 1.25, 0.95), DOTS);
    this.dots.setColorAt(0, new THREE.Color()); this.dots.count = 0; this.dots.frustumCulled = false; this.col = new THREE.Color();
    this.land = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), glow('#fff2c8', 1.4, 0.85));
    this.cross = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 24), glow('#ff5a4a', 1.7)); this.cross.material.depthTest = false;
    for (const m of [this.lie, this.dots, this.land, this.cross]) { m.visible = false; m.renderOrder = 3; g.scene.add(m); }
    this.path = new Float32Array((DOTS + 2) * 3); this.ghost = {};
    this.cam = new THREE.Vector3(); this.look = new THREE.Vector3(); this.cam0 = new THREE.Vector3(); this.look0 = new THREE.Vector3(); this.mix = 1; this.view = null;
    this.meter = fun.ui.meter;
  }
  rec() { return this.fun.s.golf; }
  after(s, fn) { this.later.push({ t: s, fn }); }

  // ---------------------------------------------------------------- the course
  buildCourse() {
    const g = this.g, n = HOLES.length;
    const col = (geo, c) => { const C = new THREE.Color(c), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
    const metal = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 }));
    const inst = (geo, count, name) => { const m = new THREE.InstancedMesh(geo, metal, count); m.castShadow = true; m.frustumCulled = false; m.name = name; g.scene.add(m); return m; };
    this.baskets = inst(mergeGeoms([
      col(new THREE.CylinderGeometry(0.33, 0.27, 0.28, 18, 1, true).translate(0, 0.66, 0), '#c8ced6'),
      col(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18).translate(0, 0.53, 0), '#8c949e'),
      col(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8).translate(0, 1.0, 0), '#9aa3ad'),
      col(new THREE.TorusGeometry(0.31, 0.02, 6, 24).rotateX(Math.PI / 2).translate(0, 1.42, 0), '#ff5f05'),
      col(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 18).translate(0, 1.45, 0), '#ff5f05')]), n, 'fun-baskets');
    this.poles = inst(col(new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, 0.5, 0), '#9aa3ad'), n, 'fun-poles');
    this.chains = inst(col(new THREE.CylinderGeometry(0.009, 0.009, 1, 4).translate(0, -0.5, 0), '#d7dce2'), n * LINKS, 'fun-chains');
    // the ones that roll stand on a little cart
    this.movers = HOLES.map((h, i) => h.move ? i : -1).filter(i => i >= 0);
    this.carts = inst(mergeGeoms([col(new THREE.BoxGeometry(0.9, 0.14, 0.6).translate(0, 0.26, 0), '#13294b'), ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => col(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 12).rotateX(Math.PI / 2).translate(a * 0.32, 0.15, b * 0.32), '#22252b'))]), this.movers.length, 'fun-carts');
    const tees = this.tees = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.08, 2.6), fogify(new THREE.MeshStandardMaterial({ color: '#b9b3a6', roughness: 0.9 })), n); tees.receiveShadow = true; tees.name = 'fun-tees'; g.scene.add(tees);
    HOLES.forEach((h, i) => {
      this.place(i, 0);
      this.o.scale.setScalar(1); this.o.position.set(h.tee[0], 0.04, h.tee[1]); this.o.rotation.set(0, -h.yaw, 0); this.o.updateMatrix(); tees.setMatrixAt(i, this.o.matrix);
      if (!h.move) g.collision.addCircle(h.bk[0], h.bk[1], 0.12, 1.5, 6);
      h.sign = this.sign(i, h); h.sign.visible = false; g.scene.add(h.sign);
    });
    // a pennant over the basket you are playing, so it can be found from the tee, and the gold hoop
    this.flagCv = document.createElement('canvas'); this.flagCv.width = 128; this.flagCv.height = 80; const tex = new THREE.CanvasTexture(this.flagCv); tex.colorSpace = THREE.SRGBColorSpace;
    const cloth = new THREE.PlaneGeometry(1.7, 1.05, 10, 1).translate(0.85, 0, 0); this.cloth = cloth.attributes.position;
    this.flag = new THREE.Group(); this.flagCloth = new THREE.Mesh(cloth, fogify(new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }))); this.flagCloth.position.y = 4.1; this.flagCloth.castShadow = true;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6).translate(0, 3.05, 0), fogify(new THREE.MeshStandardMaterial({ color: '#f4ead8', roughness: 0.5 })));
    this.flag.add(staff, this.flagCloth); this.flag.visible = false; g.scene.add(this.flag);
    this.hoop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc845').multiplyScalar(1.5), toneMapped: false })); this.hoop.visible = false; g.scene.add(this.hoop);
  }
  // where hole i's basket stands at course time t: the basket, its pole, its chains, its cart
  place(i, t) {
    const h = HOLES[i], o = this.o, b = basketAt(h, t, this._b || (this._b = [0, 0, 0])), lift = Math.max(b[1], h.move ? 0.3 : 0);
    o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(b[0], b[1], b[2]); o.updateMatrix(); this.baskets.setMatrixAt(i, o.matrix);
    o.position.y = 0; o.scale.set(1, 0.55 + b[1], 1); o.updateMatrix(); this.poles.setMatrixAt(i, o.matrix);
    this.hang(i, b); this.baskets.instanceMatrix.needsUpdate = this.poles.instanceMatrix.needsUpdate = true;
    if (h.move) { o.scale.setScalar(1); o.position.set(b[0], 0, b[2]); o.rotation.y = Math.atan2(-h.move[1], h.move[0]); o.updateMatrix(); this.carts.setMatrixAt(this.movers.indexOf(i), o.matrix); this.carts.instanceMatrix.needsUpdate = true; o.rotation.y = 0; }
  }
  // its chains: straight down and in, or swinging after a hit (swing: { i, t, dx, dz, k })
  hang(i, b) {
    const S = this.swing && this.swing.i === i ? this.swing : null, o = this.o;
    for (let c = 0; c < LINKS; c++) {
      const a = c / LINKS * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); let ex = x * 0.05, ez = z * 0.05;
      if (S) { const s = S.k * Math.exp(-S.t * 2.6) * Math.cos(S.t * (15 + (c * 7 % 5)) + (c * 13 % 7) * 0.12); ex += S.dx * s; ez += S.dz * s; }
      _v.set(x * 0.29 - ex, 0.54, z * 0.29 - ez); const l = _v.length();
      o.quaternion.setFromUnitVectors(_y, _v.multiplyScalar(1 / l)); o.position.set(b[0] + x * 0.29, b[1] + 1.4, b[2] + z * 0.29); o.scale.set(1, l, 1); o.updateMatrix(); this.chains.setMatrixAt(i * LINKS + c, o.matrix);
    }
    o.rotation.set(0, 0, 0); this.chains.instanceMatrix.needsUpdate = true;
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
  // what the flight can meet on this hole: the trees and walls anywhere near its line
  envOf(h) {
    const g = this.g, T = [], mx = (h.tee[0] + h.bk[0]) / 2, mz = (h.tee[1] + h.bk[1]) / 2;
    g.trees.forEachNear(mx, mz, 110, (x, z, th) => T.push([x, z, th]));
    return { trees: T, hoop: h.hoop || null, wall: (x, z, y) => { const w = g.collision.inside(x, z, y); return w ? w.h || 12 : 0; }, basket: (t) => basketAt(h, this.t0 + t, this.bk) };
  }

  goal() {
    const H = this.hole; if (!H) return null;
    const h = HOLES[H.i], b = basketAt(h, this.clock, this.bk);
    return { label: `Hole ${H.i + 1} · par ${h.par} · throw ${H.strokes + 1}`, x: b[0], z: b[2] };
  }
  prompt(P) {
    if (this.hole || this.fun.races.run) return null;
    for (let i = 0; i < HOLES.length; i++) {
      const h = HOLES[i], d = Math.hypot(P.x - h.tee[0], P.z - h.tee[1]);
      if (d < 2.2) { const best = this.rec().holes[i + 1]; return { d: d - 0.3, label: `Disc golf: tee off Hole ${i + 1} · par ${h.par}${best ? ` · best ${best}` : ''}`, onInteract: () => this.startHole(i) }; }
    }
    return null;
  }
  startHole(i) {
    const g = this.g, fun = this.fun, P = g.player, h = HOLES[i], first = !this.round;
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (P.riding) P.setBike(false);
    if (!this.round || this.round.next !== i) this.round = { start: i, next: i, cards: [], full: i === 0 };
    this.later.length = 0; this.charge = null;
    this.hole = { i, strokes: 0, prevX: h.tee[0], prevZ: h.tee[1], near: true, tree: false };
    this.disc = { state: 'rest', x: h.tee[0], y: 0.03, z: h.tee[1] };
    this.env = this.envOf(h); this.drawFlag(i); this.swing = null;
    if (h.hoop) { this.hoop.position.set(h.hoop[0], h.hoop[1], h.hoop[2]); this.hoop.scale.setScalar(h.hoop[3]); this.hoop.rotation.y = -h.hoop[4]; } this.hoop.visible = !!h.hoop;
    g.activities.frisbee.state = 'golf'; // keep F for the disc while playing
    this.toLie(first ? 0.9 : 1.7, !first);
    if (first) { fun.gameHud.open(this, [{ id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => this.end() }]); fun.track(); }
    this.hint = first ? say('Hold F for power, let go to throw. A / D bend it, look up for a high throw', 'Hold Throw for power, let go to throw. The stick bends it, look up for a high throw') : h.tip; fun.ui.callout(`Hole ${i + 1} · ${h.name}`, '#ffd28a'); this.pinned = false;
  }
  // stand at the disc, facing the basket; the camera comes over from wherever it is in s seconds (over: high above the grass)
  toLie(s, over = false) {
    const g = this.g, P = g.player, d = this.disc, h = HOLES[this.hole.i], b = basketAt(h, this.clock, this.bk);
    P.pos.set(d.x, 0, d.z); P.speed = 0; P.facing = Math.atan2(b[0] - d.x, -(b[2] - d.z)); g.rig.yaw = P.facing; g.rig.pitch = PITCH; g.rig.hasHead = false;
    this.cam0.copy(g.camera.position); g.camera.getWorldDirection(_v); this.look0.copy(g.camera.position).addScaledVector(_v, 12);
    this.mix = 0; this.mixT = s; this.over = over; this.view = 'aim'; this.pinned = false; this.hole.near = true; this.walk = 0;
  }
  drawFlag(i) {
    const x = this.flagCv.getContext('2d'); x.fillStyle = '#ff5f05'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 7); x.fillRect(0, 73, 128, 7);
    x.font = '900 58px -apple-system, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 64, 42); this.flagCloth.material.map.needsUpdate = true;
  }
  end(quiet) {
    this.hole = null; this.round = null; this.disc = null; this.charge = null; this.view = null; this.later.length = 0;
    for (const m of [this.discMesh, this.lie, this.dots, this.land, this.cross, this.flag, this.hoop]) m.visible = false;
    this.meter.classList.remove('on'); this.fun.gameHud.close(this); this.g.rig.hasHead = false;
    if (this.g.activities.frisbee.state === 'golf') this.g.activities.frisbee.state = 'held';
    if (!quiet) this.g.hud.toast('Disc golf', 'Round ended. Any tee starts a new one.', 2600);
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const g = this.g, P = g.player, H = this.hole, nearQuad = Math.abs(P.pos.x) < 260 && P.pos.z > -330 && P.pos.z < 330;   // baskets and signs only matter near the Quad
    for (const m of [this.baskets, this.poles, this.chains, this.carts]) m.visible = nearQuad;
    for (let i = 0; i < HOLES.length; i++) { const h = HOLES[i]; h.sign.visible = nearQuad && !H && !(this.shut && this.shut(h.tee[0], h.tee[1])) && Math.hypot(P.pos.x - h.tee[0], P.pos.z - h.tee[1]) < 40; }
    if (!nearQuad) { if (H) this.end(); return; }
    const play = g.state === 'play', fast = H && (this.disc.state === 'fly' || this.disc.state === 'roll');
    if (play && !fast) { this.clock += dt; this.rollers(); }
    if (this.swing) { this.swing.t += dt; const h = HOLES[this.swing.i]; this.hang(this.swing.i, basketAt(h, this.clock, this._b)); if (this.swing.t > 2.2) this.swing = null; }
    if (!H) return;
    g.activities.stillT = 0;   // no "sit on the lawn" prompt mid-round
    if (!play) return;
    for (let i = this.later.length - 1; i >= 0; i--) { const L = this.later[i]; L.t -= dt; if (L.t <= 0) { this.later.splice(i, 1); L.fn(); if (this.hole !== H) return; } }
    const d = this.disc, h = HOLES[H.i];
    if (P.boarding || P.riding || (d.state === 'rest' && !this.waiting && Math.hypot(P.pos.x - d.x, P.pos.z - d.z) > 70)) { this.end(); return; }   // (you left)
    if (d.state === 'fly' || d.state === 'roll') this.flight(dt); else if (d.state === 'in') this.dropped(dt); else if (d.state === 'rest') this.aim(dt);
    if (this.hole !== H) return;
    if (d.state === 'fly' || d.state === 'roll' || d.state === 'in' || this.waiting) P.stun = Math.max(P.stun, 0.1);
    if (this.throwT > 0) { this.throwT -= dt; this.arm(1, 1 - this.throwT / 0.55); }
    const b = basketAt(h, this.clock, this.bk);
    this.flag.visible = this.view !== 'pin'; this.flag.position.set(b[0], b[1], b[2]); this.wave();
    const dist = Math.hypot(b[0] - d.x, b[2] - d.z), R = this.round;
    this.fun.gameHud.set(d.state === 'in' ? '' : `${dist < 10 ? dist.toFixed(1) : Math.round(dist)} m`, `Hole ${H.i + 1} · Par ${h.par} · Throw ${H.strokes + (d.state === 'rest' && !this.waiting ? 1 : 0)}${R.cards.length ? ` · Round ${this.score()}` : ''}`, this.hint || '', true);
    this.camera(dt, b);
  }
  rollers() { for (const i of this.movers) this.place(i, this.clock); }
  wave() { const p = this.cloth, t = this.fun.t; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.4 - t * 6) * 0.11 * x); } p.needsUpdate = true; this.flag.rotation.y = 0.5 + Math.sin(t * 0.7) * 0.15; }

  aim(dt) {
    const g = this.g, fun = this.fun, I = g.input, P = g.player, H = this.hole, d = this.disc, C0 = this.charge;
    this.discMesh.scale.setScalar(2.1);
    if (this.waiting) return;
    H.near = Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 2.6;
    this.lie.visible = true; this.lie.position.set(d.x, GROUND.mark, d.z); this.lie.scale.setScalar(1 + Math.sin(fun.t * 4) * 0.08);
    const moving = !C0 && (I.axis()[0] || I.axis()[1]); this.walk = clamp(this.walk + (moving || !H.near ? dt * 3 : -dt * 3), 0, 1);
    const held = I.keys.has('KeyF');
    if (!H.near) { if (held && I.wasPressed('KeyF')) fun.ui.callout('Walk to your disc first', '#ffd28a'); this.discMesh.visible = true; this.discMesh.position.set(d.x, 0.04, d.z); this.discMesh.rotation.set(0, 0, 0); this.hideAim(); return; }
    if (held && !C0 && I.wasPressed('KeyF')) {
      const b = basketAt(HOLES[H.i], this.clock, this.bk), dist = Math.hypot(b[0] - d.x, b[2] - d.z);
      this.charge = { t: 0, q: 0, auto: true, curve: 0, dist, max: clamp(dist * 1.45, 12, FAR), tick: false }; this.mix = Math.max(this.mix, 0.6); fun.sfx.whoosh && fun.sfx.whoosh();
    }
    const C = this.charge; if (!C) { this.arm(0.35, 0); this.hideAim(); return; }
    C.t += dt; const [ax, ay] = I.axis();
    if (ay) { C.auto = false; C.q += ay * dt * 0.55; } else if (C.auto) C.q += dt / CLIMB;
    C.q = clamp(C.q, 0.02, 1); C.curve = clamp(C.curve + ax * dt * 1.5, -1, 1);
    const b = basketAt(HOLES[H.i], this.clock, this.bk); C.dist = Math.hypot(b[0] - d.x, b[2] - d.z);
    if (!C.tick && C.q * C.max >= C.dist) { C.tick = true; fun.sfx.tick && fun.sfx.tick(); }
    P.stun = 0.1; P.speed = 0; P.pos.x += (d.x - P.pos.x) * Math.min(1, dt * 8); P.pos.z += (d.z - P.pos.z) * Math.min(1, dt * 8);
    const sh = clamp((C.t - STEADY) / 2.5, 0, 1) * 0.045, yaw = g.rig.yaw + Math.sin(C.t * 2.3) * sh, loft = this.loft() + Math.sin(C.t * 3.1) * sh * 0.5;
    P.facing = g.rig.yaw - 1.25; this.arm(Math.min(1, C.t * 6), 0);
    C.p = powerFor(C.q * C.max); this.preview(d, C.p, C.curve, yaw, loft);
    this.meter.classList.add('on');
    this.meter.querySelector('.lb').textContent = `${Math.round(C.q * C.max)} m${Math.abs(C.curve) > 0.08 ? ` · bends ${C.curve > 0 ? 'right' : 'left'}` : ''}${loft > 0.08 ? ' · high' : ''}${sh > 0.01 ? ' · arm shaking' : ''}`;
    this.meter.querySelector('i').style.width = (C.q * 100) + '%';
    this.meter.querySelector('b').style.left = `calc(${(C.dist / C.max * 100).toFixed(1)}% - 1px)`;
    if (!held) { if (C.q < 0.06) { this.charge = null; this.hideAim(); } else this.throw(C.p, C.curve, yaw, loft); }
  }
  loft() { return clamp((PITCH - this.g.rig.pitch) * 0.9, -0.1, 0.6); }
  hideAim() { this.dots.visible = this.land.visible = this.cross.visible = false; this.meter.classList.remove('on'); }
  // the same flight the throw will have, drawn to its last quarter: a slow stream of dots, a ring about where it comes down,
  // a red one on a tree or wall in its way
  preview(d, p, curve, yaw, loft) {
    const G = this.ghost, pts = this.path, env = this.env; this.t0 = this.clock;
    launch(d.x, d.z, yaw, p, curve, loft, G);
    let n = 0, acc = GAP - (this.fun.t * 2.4 % GAP), len = 0, hit = null, down = false;
    fly(G, env, (e, ev) => {
      const s = Math.hypot(e.vx, e.vy, e.vz) * DT; len += s; acc += s;
      if (acc >= GAP && n < DOTS) { acc -= GAP; pts[n * 3] = e.x; pts[n * 3 + 1] = e.y; pts[n * 3 + 2] = e.z; n++; }
      if (ev === 'trunk' || ev === 'leaves' || ev === 'wall' || ev === 'roof') { hit = ev; return false; }
      if (ev === 'skip' || ev === 'land' || ev === 'chains') { down = true; return false; }
    });
    const cam = this.g.camera, show = hit ? n : Math.max(3, Math.min(n, Math.ceil(n * SEEN))), o = this.o, K = innerHeight > innerWidth ? 0.0085 : 0.0062; o.rotation.set(0, 0, 0);
    for (let i = 0; i < show; i++) {
      o.position.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]); const f = i / Math.max(1, show - 1), fade = hit ? 1 : 1 - 0.75 * ease((f - 0.6) / 0.4);
      o.scale.setScalar(clamp(cam.position.distanceTo(o.position) * K, 0.03, 0.6) * fade); o.updateMatrix(); this.dots.setMatrixAt(i, o.matrix);
      this.dots.setColorAt(i, this.col.setRGB(1, 0.55 + 0.45 * f, 0.12 + 0.88 * f));
    }
    this.dots.count = show; this.dots.visible = true; this.dots.instanceMatrix.needsUpdate = this.dots.instanceColor.needsUpdate = true;
    this.land.visible = !hit && down; if (this.land.visible) { this.land.position.set(G.x, GROUND.mark, G.z); this.land.scale.setScalar(0.9 + len * 0.03); }
    this.cross.visible = !!hit; if (hit) { this.cross.position.set(G.x, G.y, G.z); this.cross.quaternion.copy(cam.quaternion); this.cross.scale.setScalar(clamp(cam.position.distanceTo(this.cross.position) * 0.018, 0.2, 1.2)); }
  }
  // the throwing arm and the disc in the hand: k 0..1 into the wind-up, f 0..1 through the follow-through
  arm(k, f) {
    const P = this.g.player, char = P.char, a = char && char.arms && char.arms.find(x => x.s < 0) || char && char.arms && char.arms[0]; if (!a) return;
    // (in front of the chest is +z, the throwing side -x: back past the other hip, then out and round toward the basket)
    const u = ease(f), lx = 0.42 * k, lz = 0.34, x = lx + (-0.72 - lx) * u, y = 1.12 + 0.28 * u, z = lz + (0.12 - lz) * u + Math.sin(u * Math.PI) * 0.35;
    char.chest.rotation.y += 0.45 * k * (1 - u) - 0.55 * u; reach(char, a, x, y, z);
    if (f > 0) return;
    a.el.updateWorldMatrix(true, false); this.discMesh.visible = true; this.discMesh.position.set(0, -a.fore - 0.09, 0).applyMatrix4(a.el.matrixWorld);
    this.discMesh.rotation.set(0.12, 0, 0.12); this.discMesh.scale.setScalar(1.35);
  }

  throw(p, curve, yaw, loft) {
    const fun = this.fun, H = this.hole, d = this.disc, env = this.env;
    this.charge = null; this.hideAim(); this.lie.visible = false; this.hint = '';
    H.strokes++; H.prevX = d.x; H.prevZ = d.z; H.tree = false; this.t0 = this.clock; this.acc = 0;
    // how it will end is known the moment it leaves the hand: the camera uses it to be at the basket in time
    const G = launch(d.x, d.z, yaw, p, curve, loft, this.ghost); let tn = 0, near = 99; fly(G, env, (e) => { if (e.near < near) { near = e.near; tn = e.t; } });
    this.fate = { t: tn, near, in: G.state === 'in' };
    launch(d.x, d.z, yaw, p, curve, loft, d); d.spin = 0;
    this.throwT = 0.55; this.discMesh.scale.setScalar(2.1);
    fun.sfx.throw(); fun.bump('throws'); this.view = 'fly'; this.cam.copy(this.g.camera.position); this.look.set(d.x, d.y, d.z);
  }
  flight(dt) {
    const fun = this.fun, d = this.disc, F = this.fate;
    // the last moment before the chains goes by slowly
    const left = F.t - d.t, slow = F.near < 1.1 && left > 0 && left < 0.4 ? 0.38 : 1;
    this.acc += dt * slow;
    while (this.acc >= DT && (d.state === 'fly' || d.state === 'roll')) { this.acc -= DT; const ev = step(d, this.env); if (ev) this.event(ev); }
    this.clock = this.t0 + d.t; this.rollers();
    if (d.state === 'rest' || d.state === 'in' || d.state === 'roof') { if (this.discMesh.visible) this.discMesh.position.set(d.x, Math.max(d.y, 0.04), d.z); return; }
    const m = this.discMesh; m.visible = true; m.position.set(d.x, d.y, d.z);
    d.spin += dt * slow * 30; m.rotation.set(d.state === 'fly' ? -d.curve * 0.3 : 0, d.spin, d.state === 'fly' ? 0.08 : 0);
    if (d.state === 'fly') fun.fx.emit('spark', d.x - d.vx * 0.05, d.y - d.vy * 0.05, d.z - d.vz * 0.05, SPARK);   // (a little behind it, so the disc itself stays clear)
  }
  event(ev) {
    const fun = this.fun, d = this.disc, H = this.hole;
    if (ev === 'chains') this.holed();
    else if (ev === 'spit' || ev === 'pole') { fun.sfx.clank(); fun.ui.callout('Off the rim!', '#9fd8ff'); this.kick(0.12); }
    else if (ev === 'wall') fun.sfx.thud();
    else if (ev === 'roof') { H.strokes++; Object.assign(d, { x: H.prevX, z: H.prevZ, y: 0.04 }); d.state = 'rest'; this.discMesh.visible = false; fun.sfx.fail(); fun.ui.callout('On the roof! +1', '#ff9a7a'); this.next(1.1); }
    else if (ev === 'trunk' || ev === 'leaves') { fun.sfx.thunk(); fun.fx.burst('leaf', d.x, d.y, d.z, 12, { speed: 2 }); if (!H.tree) { H.tree = true; fun.ui.callout('Tree!', '#ffd28a'); } }
    else if (ev === 'skip' || ev === 'land') { fun.sfx.tok(); fun.fx.burst('leaf', d.x, 0.1, d.z, 5, { speed: 1.4, up: 1.2, size: 0.12, life: 0.5, colors: ['#5d8f3a', '#7fae4e'] }); if (d.near < 1.1 && !H.close) { H.close = true; fun.ui.callout('So close!', '#ffd28a'); } }
    else if (ev === 'hoop') { this.hoop.visible = false; fun.sfx.ring(6); fun.ui.callout(`Through the hoop! +${HOOP_PTS}`, '#ffd84d'); fun.fx.burst('star', this.hoop.position.x, this.hoop.position.y, this.hoop.position.z, 26, { speed: 4 }); fun.award(HOOP_PTS, 'Gold hoop', { quiet: true }); this.env.hoop = null; }
    else if (ev === 'stop') this.rest();
  }
  kick(k) { const d = this.disc, s = Math.hypot(d.vx, d.vz) || 1; this.swing = { i: this.hole.i, t: 0, dx: d.vx / s, dz: d.vz / s, k }; }
  rest() {
    const H = this.hole, d = this.disc, h = HOLES[H.i], fun = this.fun, b = basketAt(h, this.clock, this.bk), bd = Math.hypot(d.x - b[0], d.z - b[2]);
    if (bd > 150) { H.strokes++; Object.assign(d, { x: H.prevX, z: H.prevZ }); fun.ui.callout('Out of bounds! +1', '#ff9a7a'); this.next(1); return; }
    if (bd < TAP) { H.strokes++; this.waiting = true; fun.ui.callout('Tap-in', '#ffd28a'); this.after(0.6, () => { this.waiting = false; d.y = 1.0; d.vx = b[0] - d.x; d.vz = b[2] - d.z; this.holed(true); }); return; }
    if (!H.tree && !H.close) fun.ui.callout(`${bd < 10 ? bd.toFixed(1) : Math.round(bd)} m to go`, bd < 9 ? '#7dffa8' : '#f4ead8');
    this.next(0.55);
  }
  // after a beat, on to the disc for the next throw
  next(s) {
    this.waiting = true;
    this.after(s, () => { const g = this.g, H = this.hole, d = this.disc; this.waiting = false; H.close = false; if (g.collision.inside(d.x, d.z, 0.5)) { d.x = H.prevX; d.z = H.prevZ; } this.toLie(0.7); });
  }
  score() { const R = this.round; if (!R) return ''; const n = R.cards.reduce((a, c) => a + c.s - HOLES[c.i].par, 0); return n === 0 ? 'even' : (n > 0 ? '+' : '−') + Math.abs(n); }
  holed(tap) {
    const fun = this.fun, H = this.hole, h = HOLES[H.i], d = this.disc, R = this.rec(), key = H.i + 1, i = H.i;
    d.state = 'in'; d.inT = 0; d.inY = d.y; this.kick(tap ? 0.1 : 0.26);
    const b = basketAt(h, this.clock, this.bk);
    if (tap) { const P = this.g.player.pos, dx = b[0] - P.x, dz = b[2] - P.z, l = Math.hypot(dx, dz) || 1; this.view = 'pin'; this.side = [dx / l, dz / l]; } else if (this.view !== 'pin') { this.view = 'pin'; const s = Math.hypot(d.vx, d.vz) || 1; this.side = [d.vx / s, d.vz / s]; }
    const rel = H.strokes - h.par, ace = H.strokes === 1, name = ace ? 'ACE!' : NAMES[String(rel)] || `+${rel}`;
    fun.sfx.chains(); this.after(0.3, () => { fun.sfx.tok(); fun.ui.countdown(name, rel < 0); });
    if (ace) { fun.fx.confetti(b[0], b[1] + 1.6, b[2], 180); this.after(0.45, () => { fun.sfx.fanfare('gold'); fun.sfx.crowd && fun.sfx.crowd(2.4); fun.fx.confetti(b[0], b[1] + 2.4, b[2], 120); }); }
    else if (rel < 0) { fun.fx.confetti(b[0], b[1] + 1.6, b[2], 80); this.after(0.35, () => fun.sfx.fanfare('silver')); }
    else fun.fx.burst('spark', b[0], b[1] + 1.2, b[2], 24, { speed: 3 });
    const pts = ace ? PTS.ace : PTS[String(Math.max(-2, rel))] ?? 5; this.after(0.8, () => fun.award(pts, `Hole ${key}: ${name.replace('!', '')}`));
    if (R.holes[key] == null || H.strokes < R.holes[key]) R.holes[key] = H.strokes;
    if (ace) { fun.bump('aces'); fun.shop.unlock('chainmail'); }
    fun.save();
    fun.emit('golf-hole', { hole: key, strokes: H.strokes, par: h.par }); bus.emit('golf', { phase: 'hole', strokes: H.strokes });
    this.round.cards.push({ i, s: H.strokes });
    this.after(ace ? 2.8 : 1.6, () => { if (i === HOLES.length - 1) { this.finishRound(); return; } this.round.next = i + 1; this.discMesh.visible = false; this.startHole(i + 1); });
  }
  // the disc drops out of the chains into the tray
  dropped(dt) {
    const d = this.disc, b = basketAt(HOLES[this.hole.i], this.clock, this.bk); d.inT += dt;
    const k = Math.min(1, d.inT / 0.12), y0 = d.inY, yT = b[1] + 0.6, t = d.inT - 0.1, y = t < 0 ? y0 : Math.max(yT + Math.max(0, Math.sin((t - 0.33) * 13) * 0.07 * Math.exp(-(t - 0.33) * 6)), y0 - 5 * t * t);
    d.x += (b[0] - d.x) * k; d.z += (b[2] - d.z) * k; this.discMesh.visible = true; this.discMesh.position.set(d.x, y, d.z); d.spin = (d.spin || 0) + dt * 30 * Math.exp(-d.inT * 5); this.discMesh.rotation.set(0.1, d.spin, 0.06);
  }

  // ---------------------------------------------------------------- the camera
  camera(dt, b) {
    const g = this.g, cam = g.camera, d = this.disc, P = g.player, tall = innerHeight > innerWidth;
    if (this.view === 'aim') {
      // over the shoulder, so the line to the basket is clear of you; while you walk about it is the ordinary camera
      const y = g.rig.yaw, s = Math.sin(y), c = -Math.cos(y), rx = Math.cos(y), rz = Math.sin(y), pt = g.rig.pitch - PITCH, back = tall ? 3.5 : 3.1, side = tall ? 0.62 : 1.0;
      _v.set(P.pos.x - s * back + rx * side, 1.95 + clamp(pt, -0.35, 0.8) * 2.2, P.pos.z - c * back + rz * side);
      _w.set(P.pos.x + s * 12 + rx * side * 0.6, (tall ? 2.7 : 1.35) - pt * 11, P.pos.z + c * 12 + rz * side * 0.6);
      if (this.walk > 0) { const k = ease(this.walk); _v.lerp(cam.position, k); cam.getWorldDirection(this.look); _w.lerp(this.look.multiplyScalar(12).add(cam.position), k); }
      if (this.mix < 1) {
        this.mix = Math.min(1, this.mix + dt / this.mixT); const k = ease(this.mix);
        _v.lerpVectors(this.cam0, _v, k); _w.lerpVectors(this.look0, _w, ease(this.mix * 1.25)); if (this.over) _v.y += Math.sin(k * Math.PI) * 6;
      }
      cam.position.copy(_v); cam.lookAt(_w); return;
    }
    if (this.view === 'fly') {
      const sp = Math.hypot(d.vx, d.vz) || 1, F = this.fate; if (sp > 1.5) this.way = [d.vx / sp, d.vz / sp];
      if (!this.waiting && d.state === 'fly' && F.near < 2.2 && F.t - d.t < 0.85 && F.t - d.t > 0) { this.view = 'pin'; this.side = [d.vx / sp, d.vz / sp]; }
      else {
        const [wx, wz] = this.way || [0, 1];   // (it stops: the camera settles behind it)
        const k = 1 - Math.exp(-dt * 4.5); _v.set(d.x - wx * 4.6, Math.max(1.5, d.y + 1.35), d.z - wz * 4.6); _w.set(d.x + d.vx * 0.12, d.y * 0.92 + 0.2, d.z + d.vz * 0.12);
        this.cam.lerp(_v, k); this.look.lerp(_w, 1 - Math.exp(-dt * 10));
      }
      cam.position.copy(this.cam); cam.lookAt(this.look); return;
    }
    if (this.view === 'pin') {   // beside the basket, looking back at what is coming
      const [x, z] = this.side, k = 1 - Math.exp(-dt * 7); _v.set(b[0] + x * 1.5 - z * 2.5, b[1] + 1.55, b[2] + z * 1.5 + x * 2.5);
      const f = d.state === 'in' ? 0.1 : 0.35; _w.set(b[0] + (d.x - b[0]) * f, b[1] + 1.05 + (Math.min(d.y, b[1] + 4) - b[1] - 1.05) * f, b[2] + (d.z - b[2]) * f);
      if (d.state !== 'in' && !this.waiting && d.t > this.fate.t + 0.3) { this.view = 'fly'; const s = Math.hypot(d.vx, d.vz) || 1; if (s > 1.5) this.way = [d.vx / s, d.vz / s]; }   // (it went by)
      if (!this.pinned) { this.pinned = true; if (this.cam.distanceTo(_v) > 5) { this.cam.copy(_v); this.look.copy(_w); } }
      this.cam.lerp(_v, k); this.look.lerp(_w, k); cam.position.copy(this.cam); cam.lookAt(this.look); return;
    }
  }

  finishRound() {
    const fun = this.fun, g = this.g, R = this.round, rec = this.rec();
    this.end(true); g.player.pos.set(HOLES[0].tee[0], 0, HOLES[0].tee[1]); g.player.facing = g.rig.yaw = HOLES[0].yaw;
    const strokes = R.cards.reduce((a, c) => a + c.s, 0), par = R.cards.reduce((a, c) => a + HOLES[c.i].par, 0), full = R.full && R.cards.length === HOLES.length;
    let pts = 0, best = false;
    if (full) {
      rec.rounds = (rec.rounds || 0) + 1; pts = 100 + (strokes < par ? 100 : 0);
      if (rec.best == null || strokes < rec.best) { rec.best = strokes; best = true; }
      if (strokes < PAR) fun.shop.unlock('fairway');
      fun.save(); fun.emit('golf-round', { strokes }); bus.emit('golf', { phase: 'round', strokes });
    }
    const rel = strokes - par, relS = rel === 0 ? 'Even par' : (rel > 0 ? '+' : '−') + Math.abs(rel), tone = (c) => { const r = c.s - HOLES[c.i].par; return c.s === 1 ? '#ffd84d' : r < 0 ? '#7dffa8' : r > 0 ? '#ff9a7a' : '#f4ead8'; };
    const html = `<div class="k">Quad disc golf${full ? '' : ' · practice'}</div><h2>${rel < 0 ? 'Under par!' : rel === 0 ? 'Right on par' : 'Round complete'}</h2>
      <div class="big">${strokes} <span style="font-size:.4em;opacity:.7">${relS}</span></div>${best && rec.rounds > 1 ? '<div class="nb">Course record</div>' : ''}
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:14px 0 4px">${R.cards.map(c => `<div style="width:44px;padding:5px 0 6px;border-radius:9px;background:rgba(244,234,216,.08);text-align:center"><small style="opacity:.6;font-weight:700">${c.i + 1}</small><br><b style="font-size:1.25em;color:${tone(c)}">${c.s}</b></div>`).join('')}</div>
      <div class="rows"><div><span>Par</span><b>${par}</b></div>${rec.best ? `<div><span>Your best round</span><b>${rec.best}</b></div>` : ''}</div>
      ${pts ? `<div class="rew">${ACORN}+${pts}</div>` : ''}`;
    const prev = g.state; g.state = 'paused'; const back = () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; };
    fun.ui.card(html, [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.startHole(0) }, { label: 'Done', key: 'Esc', code: 'Escape' }], back);
    if (pts) setTimeout(() => fun.award(pts, 'Round of disc golf'), 600);
  }
}
const SPARK = { speed: 0.2, size: 0.2, life: 0.7, colors: ['#ffb27a', '#ffe2a0', '#ff8a3d'] };

function mergeGeoms(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
export { HOLES, PAR, powerFor };
