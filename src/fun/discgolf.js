// Quad disc golf: nine baskets on the Main Quad (disc-flight.js has the course and the flight). You ride the throw: hold F (or the
// mouse button, or Throw on touch) and let go, and the camera goes with the disc, right behind it. A / D, the mouse or the stick
// turn it all the way. It slows down and comes to the ground, unless you brush an elm: every trunk with a gold ring that you
// pass close by gives speed back, and pays. Hit one and it drops. Close to the chains time slows, the disc rings into them,
// and the next tee is there at once. Par, birdies, aces, a scorecard and course records, all saved.
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';
import { ACORN } from './ui.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { reach } from '../player.js';
import { HOLES, PAR, DT, RIDE, BRUSH, speedFor, launch, step, fly, lieBy, basketAt, PIN, pinAt, pinFrom } from './disc-flight.js';
import { sightOf } from '../sight.js';

const NAMES = { '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
const PTS = { ace: 60, '-2': 60, '-1': 40, '0': 25, '1': 10 };
const HOOP_PTS = 40, TAP = 1.8;          // acorns for the gold hoop; m from the basket that count as a tap-in
const BRUSH_PTS = [2, 5];                // acorns for an elm brushed, and one brushed very close: paid with the hole
const WIND = 0.5;                        // s of holding on for a full throw (a tap is a good one too)
const PITCH = 0.1;                       // the camera's tilt over the shoulder
const TRAIL = 9, LINE = 26;             // points of the ribbon behind the disc; dots of the line that shows where you are throwing
const LINKS = 12;                        // chains to a basket
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);

export class DiscGolf {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    this.round = null; this.hole = null; this.disc = null; this.charge = null; this.clock = 0; this.later = [];
    this.L = { speedFor, launch, fly, HOLES };   // (the flight, for the tests)
    this.o = new THREE.Object3D(); this.bk = [0, 0, 0]; this.swing = null;
    this.buildCourse();
    // the disc
    const prof = [[0, 0.028], [0.06, 0.027], [0.095, 0.02], [0.108, 0.006], [0.105, -0.008], [0.09, -0.012], [0.08, -0.004], [0, -0.004]].map(([r, y]) => new THREE.Vector2(r, y));
    this.discMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.35, side: THREE.DoubleSide })));
    this.discMesh.castShadow = true; this.discMesh.visible = false; g.scene.add(this.discMesh);
    // the lie marker, the line of dots you throw along, the ribbon behind the disc, and what you fly on: a gold ring on the grass and
    // a band of light round the trunk of every elm (bright: brush it; it flashes and goes dark when you have)
    const glow = (c, k, o = 0.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false });
    this.lie = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2), glow('#ff8a3d', 1.6));
    this.dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), glow('#fff2d0', 1.25, 0.95), LINE); this.dots.frustumCulled = false;
    this.trail = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false })); this.trail.frustumCulled = false; this.trail.name = 'fun-trail';
    { const G = this.trail.geometry, I = []; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3)); for (let i = 0; i < TRAIL - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); G.setIndex(I); }
    const band = new THREE.CylinderGeometry(0.62, 0.62, 0.5, 20, 1, true).translate(0, RIDE.level, 0);
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(BRUSH.r - 0.16, BRUSH.r, 48).rotateX(-Math.PI / 2), glow('#ffffff', 1.3, 0.75), 64); this.bands = new THREE.InstancedMesh(band, glow('#ffffff', 1.5, 0.85), 64);
    for (const m of [this.rings, this.bands]) { m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.count = 0; }
    for (const m of [this.lie, this.dots, this.trail, this.rings, this.bands]) { m.visible = false; m.renderOrder = 3; g.scene.add(m); } this.rings.renderOrder = 1;
    this.col = new THREE.Color(); this.flash = new Map(); this.hand = 0; this.rate = 1; this.kickT = 0; this.shake = 0; this.rides = 0;
    // the mouse button, or a tap on the picture, throws as F does
    const D = this.down = { on: false, tap: false }, cv = g.renderer.domElement; let t0 = 0, x0 = 0, y0 = 0;
    addEventListener('pointerdown', (e) => { if (!this.hole || g.state !== 'play') return; if (e.pointerType === 'touch') { if (e.target.id === 'look-zone') { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; } } else if (e.button === 0 && (e.target === cv || document.pointerLockElement === cv)) D.on = true; });
    addEventListener('pointerup', (e) => { D.on = false; if (t0 && e.pointerType === 'touch') { if (performance.now() - t0 < 260 && Math.hypot(e.clientX - x0, e.clientY - y0) < 14) D.tap = true; t0 = 0; } });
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
    this.flagCv = document.createElement('canvas'); this.flagCv.width = 128; this.flagCv.height = 80; const tex = new THREE.CanvasTexture(this.flagCv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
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
    const g = this.g, T = this.elms = [], mx = (h.tee[0] + h.bk[0]) / 2, mz = (h.tee[1] + h.bk[1]) / 2;
    g.trees.forEachNear(mx, mz, 100, (x, z, th) => T.push([x, z, th]));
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
  startHole(i, again = false) {
    const g = this.g, fun = this.fun, P = g.player, h = HOLES[i], first = !this.round;
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (P.riding) P.setBike(false);
    if (!this.round || (this.round.next !== i && !again)) this.round = { start: i, next: i, cards: [], full: i === 0 };
    this.later.length = 0; this.charge = null; this.waiting = false; this.down.on = this.down.tap = false; this.hum(0);
    this.hole = { i, strokes: 0, prevX: h.tee[0], prevZ: h.tee[1], purse: 0 };
    this.disc = { state: 'rest', x: h.tee[0], y: 0.03, z: h.tee[1] };
    this.env = this.envOf(h); this.drawFlag(i); this.swing = null; this.flash.clear();
    if (h.hoop) { this.hoop.position.set(h.hoop[0], h.hoop[1], h.hoop[2]); this.hoop.scale.setScalar(h.hoop[3]); this.hoop.rotation.y = -h.hoop[4]; } this.hoop.visible = !!h.hoop;
    g.activities.frisbee.state = 'golf'; // keep F for the disc while playing
    this.toLie(again ? 0.35 : first ? 0.9 : 1.3, !first && !again);
    if (first) { fun.gameHud.open(this, [{ id: 'retry', label: 'Again', key: 'R', code: 'KeyR', fn: () => this.again() }, { id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => this.end() }]); fun.track(); }
    if (!again) fun.ui.callout(`Hole ${i + 1} · ${h.name}`, '#ffd28a');
  }
  // from the tee once more, at once. (A round with a hole played twice is practice: it sets no course record)
  again() {
    const H = this.hole; if (!H || this.disc.state === 'in' || (!H.strokes && this.disc.state === 'rest')) return;
    this.round.full = false; this.fun.sfx.tick(); this.startHole(H.i, true);
  }
  // stand at the disc, facing the basket; the camera comes over from wherever it is in s seconds (over: high above the grass)
  toLie(s, over = false) {
    const g = this.g, P = g.player, d = this.disc, h = HOLES[this.hole.i], b = basketAt(h, this.clock, this.bk);
    P.pos.set(d.x, 0, d.z); P.speed = 0; P.facing = Math.atan2(b[0] - d.x, -(b[2] - d.z)); g.rig.yaw = P.facing; g.rig.pitch = PITCH; g.rig.hasHead = false;
    this.cam0.copy(g.camera.position); g.camera.getWorldDirection(_v); this.look0.copy(g.camera.position).addScaledVector(_v, 12);
    this.mix = 0; this.mixT = s; this.over = over; this.view = 'aim'; this.trail.visible = false; this.armed = false; P.obj.visible = true;
  }
  drawFlag(i) {
    const x = this.flagCv.getContext('2d'); x.fillStyle = '#ff5f05'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 7); x.fillRect(0, 73, 128, 7);
    x.font = '900 58px -apple-system, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 64, 42); this.flagCloth.material.map.needsUpdate = true;
  }
  end(quiet) {
    if (this.disc && this.disc.state !== 'rest' || this.waiting) { const P = this.g.player, H = this.hole; if (H) { P.pos.x = H.prevX; P.pos.z = H.prevZ; } P.obj.visible = true; }
    this.hole = null; this.round = null; this.disc = null; this.charge = null; this.view = null; this.later.length = 0;
    for (const m of [this.discMesh, this.lie, this.dots, this.trail, this.rings, this.bands, this.flag, this.hoop]) m.visible = false; this.waiting = false; this.hum(0);
    this.meter.classList.remove('on'); this.fun.gameHud.close(this); this.g.rig.hasHead = false;
    if (this.g.activities.frisbee.state === 'golf') this.g.activities.frisbee.state = 'held';
    if (!quiet) this.g.hud.toast('Disc golf', 'Round ended. Any tee starts a new one.', 2600);
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const g = this.g, P = g.player, H = this.hole, nearQuad = Math.abs(P.pos.x) < 260 && P.pos.z > -330 && P.pos.z < 330;   // baskets and signs only matter near the Quad
    for (const m of [this.baskets, this.poles, this.chains, this.carts]) m.visible = nearQuad;
    for (let i = 0; i < HOLES.length; i++) { const h = HOLES[i]; h.sign.visible = nearQuad && !H && !this.fun.had && !(this.shut && this.shut(h.tee[0], h.tee[1])) && Math.hypot(P.pos.x - h.tee[0], P.pos.z - h.tee[1]) < 40; }
    if (!nearQuad) { if (H) this.end(); return; }
    const play = g.state === 'play', moving = (d) => d.state === 'fly' || d.state === 'fall' || d.state === 'roll', fast = H && moving(this.disc);
    if (play && !fast) { this.clock += dt; this.rollers(); }
    if (this.swing) { this.swing.t += dt; const h = HOLES[this.swing.i]; this.hang(this.swing.i, basketAt(h, this.clock, this._b)); if (this.swing.t > 2.2) this.swing = null; }
    if (!H) return;
    g.activities.stillT = 0;   // no "sit on the lawn" prompt mid-round
    if (!play) { this.hum(0); return; }
    for (let i = this.later.length - 1; i >= 0; i--) { const L = this.later[i]; L.t -= dt; if (L.t <= 0) { this.later.splice(i, 1); L.fn(); if (this.hole !== H) return; } }
    const d = this.disc, h = HOLES[H.i];
    if (P.boarding || P.riding || Math.min(Math.hypot(P.pos.x - d.x, P.pos.z - d.z), Math.hypot(P.pos.x - H.prevX, P.pos.z - H.prevZ)) > 40) { this.end(); return; }   // (you left)
    P.stun = Math.max(P.stun, 0.1); if (g.tracker && g.tracker.beacon) g.tracker.beacon.visible = false;   // (the pennant shows the way)
    if (moving(d)) this.flight(dt); else if (d.state === 'in') this.dropped(dt); else if (d.state === 'rest') this.aim(dt);
    if (this.hole !== H) return;
    this.down.tap = false; this.elmLight(dt);
    if (this.throwT > 0) { this.throwT -= dt; this.arm(1, 1 - this.throwT / 0.55); }
    const b = basketAt(h, this.clock, this.bk), dist = Math.hypot(b[0] - d.x, b[2] - d.z), R = this.round;
    this.flag.visible = true; this.flag.position.set(b[0], b[1], b[2]); this.flag.scale.setScalar(1 + clamp((dist - 25) / 60, 0, 1) * 1.1); this.wave();
    const aim = d.state === 'rest' && !this.waiting, hint = aim ? (this.rides < 2 ? say('Hold <kbd>F</kbd> or the mouse button, then let go', 'Hold Throw, then let go') : H.strokes ? '' : h.tip) : d.state === 'fly' && this.rides < 4 && d.t < 1.9 ? (H.i || this.rides > 2 ? say('Steer with <kbd>A</kbd> <kbd>D</kbd>. Brush the elms to fly on', 'Steer with the stick. Brush the elms to fly on') : say('Steer with <kbd>A</kbd> <kbd>D</kbd>', 'Steer with the stick')) : '';
    this.fun.gameHud.set(d.state === 'in' ? H.strokes === 1 ? 'Ace!' : NAMES[String(H.strokes - h.par)] || `+${H.strokes - h.par}` : `${dist < 10 ? dist.toFixed(1) : Math.round(dist)} m`, `Hole ${H.i + 1} · Throw ${Math.max(1, H.strokes + (aim ? 1 : 0))}`, hint, true);
    this.camera(dt, b);
  }
  rollers() { for (const i of this.movers) this.place(i, this.clock); }
  wave() { const p = this.cloth, t = this.fun.t; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.4 - t * 6) * 0.11 * x); } p.needsUpdate = true;
    // it flies across your way from the tee, and the number reads right from whichever side you see it
    const F = this.flag, h = HOLES[this.hole.i], c = this.g.camera.position, r = F.rotation.y = Math.atan2(h.tee[0] - F.position.x, h.tee[1] - F.position.z) + 0.3 + Math.sin(t * 0.7) * 0.15;
    this.flagCloth.material.map.repeat.x = (c.x - F.position.x) * Math.sin(r) + (c.z - F.position.z) * Math.cos(r) < 0 ? -1 : 1; }

  aim(dt) {
    const g = this.g, fun = this.fun, I = g.input, P = g.player, H = this.hole, d = this.disc;
    this.discMesh.scale.setScalar(2.1);
    if (this.waiting) return;
    this.lie.visible = true; this.lie.position.set(d.x, GROUND.mark, d.z); this.lie.scale.setScalar(1 + Math.sin(fun.t * 4) * 0.08);
    const held = I.keys.has('KeyF') || I.keys.has('Space') || this.down.on; if (!held) this.armed = true;   // (a key still held from before starts nothing)
    const b = basketAt(HOLES[H.i], this.clock, this.bk), dist = Math.hypot(b[0] - d.x, b[2] - d.z), [ax] = I.axis(); g.rig.yaw += ax * dt * 0.7; const yaw = g.rig.yaw;
    if (this.down.tap && !this.charge) this.charge = { t: 0.16, dist }; else if (held && this.armed && !this.charge && this.mix > 0.5) { this.charge = { t: 0, dist }; fun.sfx.whoosh(); }
    P.speed = 0; P.pos.x = d.x; P.pos.z = d.z; this.aimLine(d, yaw, dist);
    const C = this.charge; if (!C) { P.facing = yaw - 0.5; this.arm(0.35, 0); return; }
    const q0 = C.t / WIND; C.t += dt; const q = Math.min(1, C.t / WIND); if (q === 1 && q0 < 1) fun.sfx.tick();
    P.facing = yaw - 0.5 - 0.75 * ease(q); this.arm(0.35 + 0.65 * ease(q), 0); this.spin(q, q === 1 ? 'Let go!' : 'Wind up');
    if (!held) this.throw(speedFor(dist) * (0.84 + 0.16 * q), yaw);
  }
  // the bar at the bottom: how much flight is in the disc
  spin(q, label) { const m = this.meter; m.classList.add('on'); m.querySelector('.lb').textContent = label; m.querySelector('i').style.width = (clamp(q, 0, 1) * 100).toFixed(1) + '%'; m.querySelector('b').style.display = 'none'; }
  hideAim() { this.dots.visible = false; this.meter.classList.remove('on'); }
  // a short stream of dots, straight along the way you are facing: it leaves the hand that way, the rest is steering
  aimLine(d, yaw, dist) {
    const o = this.o, s = Math.sin(yaw), c = -Math.cos(yaw), n = clamp(Math.round(dist / 1.4) - 1, 3, LINE); o.rotation.set(0, 0, 0);
    for (let i = 0; i < n; i++) { const a = 1.6 + (i + this.fun.t * 2 % 1) * 1.4, f = i / n; o.position.set(d.x + s * a, 1.2, d.z + c * a); o.scale.setScalar((0.035 + a * 0.0032) * (1 - f * f)); o.updateMatrix(); this.dots.setMatrixAt(i, o.matrix); }
    this.dots.count = n; this.dots.visible = true; this.dots.instanceMatrix.needsUpdate = true;
  }
  // the elms' rings and bands of light
  elmLight(dt) {
    const E = this.elms, o = this.o, d = this.disc, n = Math.min(64, E.length); let paid;
    for (const [i, t] of this.flash) if (t < 9) this.flash.set(i, t + dt);
    for (let i = 0; i < n; i++) {
      const [x, z] = E[i], f = this.flash.get(i); paid = f !== undefined && !(f > 1.4 && Math.hypot(d.x - x, d.z - z) > 9);
      const k = paid ? Math.max(0, 1 - f * 1.6) : 0.62 + 0.2 * Math.sin(this.fun.t * 3 - Math.hypot(d.x - x, d.z - z) * 0.35), grow = paid ? 1 + ease(f * 2) * 0.7 : 1;
      o.rotation.set(0, 0, 0); o.position.set(x, GROUND.mark, z); o.scale.set(grow, 1, grow); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); o.scale.set(paid ? 1 + f * 1.2 : 1, paid ? 1 + f * 2 : 1, paid ? 1 + f * 1.2 : 1); o.position.y = paid ? -f * 2.6 : 0; o.updateMatrix(); this.bands.setMatrixAt(i, o.matrix);
      if (paid) this.col.setRGB(k, k, k); else this.col.setRGB(1 * k, 0.66 * k, 0.16 * k); this.rings.setColorAt(i, this.col); this.bands.setColorAt(i, this.col);
    }
    for (const m of [this.rings, this.bands]) { m.count = n; m.visible = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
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

  throw(v, yaw) {
    const fun = this.fun, H = this.hole, d = this.disc;
    this.charge = null; this.hideAim(); this.lie.visible = false;
    H.strokes++; H.prevX = d.x; H.prevZ = d.z; this.t0 = this.clock; this.acc = 0; this.rides++;
    launch(d.x, d.z, yaw, v, d); d.spin = 0; this.hand = 0; this.rate = 1; this.kickT = 0.25; this.cyaw = yaw; this.yaw0 = this.g.rig.yaw; this.tn = 0;
    this.throwT = 0.55; this.discMesh.scale.setScalar(2.1);
    fun.sfx.throw(); fun.sfx.whoosh(); fun.bump('throws'); this.view = 'fly'; this.flyT = 0; this.gone = 0; this.cam.copy(this.g.camera.position); this.g.camera.getWorldDirection(this.look).multiplyScalar(8).add(this.cam);
  }
  flight(dt) {
    const fun = this.fun, g = this.g, d = this.disc, rig = g.rig, b = basketAt(HOLES[this.hole.i], this.clock, this.bk);
    // the stick or the keys, and the mouse (or a finger on the picture) as a hand on the disc that comes back to the middle
    const turned = Math.atan2(Math.sin(rig.yaw - this.yaw0), Math.cos(rig.yaw - this.yaw0)); rig.yaw = this.yaw0; rig.pitch = PITCH;
    this.hand = clamp(this.hand + turned * 5, -1, 1) * Math.exp(-dt * 3.2); d.steer = d.state === 'fly' ? clamp(g.input.axis()[0] + this.hand, -1, 1) : 0;
    // the last metres before the chains go by slowly
    const dx = b[0] - d.x, dz = b[2] - d.z, bd = Math.hypot(dx, dz), off = Math.atan2(dx, -dz) - d.yaw, on = d.state === 'fly' && bd < 6.5 && Math.abs(Math.sin(off)) * bd < 0.9 && Math.cos(off) > 0;
    if (on && !this.slowed) { this.slowed = true; fun.sfx.bell(1318, 0.05); } else if (!on && bd > 8) this.slowed = false;
    this.rate += ((on ? 0.36 : 1) - this.rate) * (1 - Math.exp(-dt * 12)); this.acc += dt * this.rate; this.kickT = Math.max(0, this.kickT - dt);
    while (this.acc >= DT && d.state !== 'rest' && d.state !== 'in') { this.acc -= DT; const ev = step(d, this.env); if (ev) this.event(ev); }
    this.clock = this.t0 + d.t; this.rollers(); if (this.hole === null) return;
    const m = this.discMesh, fly = d.state === 'fly'; m.visible = true; m.position.set(d.x, Math.max(d.y, 0.04), d.z); d.spin += dt * this.rate * 30;
    // (banked into the turn)
    _q.setFromAxisAngle(_v.set(Math.sin(d.yaw), 0, -Math.cos(d.yaw)), fly ? d.w * 0.55 : 0); m.quaternion.setFromAxisAngle(_y, d.spin).premultiply(_q);
    // you go with it: the grass, the people and the lie of the land are drawn round the player, so the player is where the disc is (unseen, once the arm has let go)
    const P = g.player, k = this.throwT > 0.15 ? 0 : 1 - Math.exp(-dt * 14); this.gone = Math.min(1, (this.gone || 0) + (k ? dt * 4 : 0)); P.pos.x += (d.x - P.pos.x) * Math.max(k, this.gone >= 1 ? 1 : 0); P.pos.z += (d.z - P.pos.z) * Math.max(k, this.gone >= 1 ? 1 : 0); P.speed = 0; P.obj.visible = this.throwT > 0 && g.camera.position.distanceTo(_v.set(P.pos.x, 1.6, P.pos.z)) > 1.5;
    if (fly) { this.spin((d.v - RIDE.low) / (RIDE.top - RIDE.low), 'Flight'); this.hum(d.v / RIDE.top, d.w); this.ribbon(d); } else { this.meter.classList.remove('on'); this.hum(0); this.trail.visible = false; }
  }
  // the ribbon of light behind the disc: thin at first, wide and bright after a brush
  ribbon(d) {
    const G = this.trail.geometry, P = G.attributes.position, C = G.attributes.color, B = this.back || (this.back = new Float32Array(TRAIL * 6)), roll = d.w * 0.5, cr = Math.cos(roll), p = [d.x, d.y, d.z, Math.cos(d.yaw) * cr, -Math.sin(roll), Math.sin(d.yaw) * cr];
    if (!this.trail.visible) { for (let i = 0; i < TRAIL; i++) B.set(p, i * 6); this.trail.visible = true; }
    B.copyWithin(6, 0, (TRAIL - 1) * 6); B.set(p, 0); const hot = Math.min(1, this.kickT * 2.5) * 0.5 + 0.35;   // (it narrows to nothing before it reaches the camera)
    for (let i = 0; i < TRAIL; i++) { const l = 1 - i / (TRAIL - 1), w = 0.17 * l, k = hot * l * l, j = i * 6; for (const s of [0, 1]) { const q = s ? w : -w; P.setXYZ(i * 2 + s, B[j] + B[j + 3] * q, B[j + 1] + B[j + 4] * q, B[j + 2] + B[j + 5] * q); C.setXYZ(i * 2 + s, k, k * 0.55, k * 0.18); } }
    P.needsUpdate = C.needsUpdate = true;
  }
  // the air it cuts: one soft hiss, higher and louder the faster it goes (0: silent)
  hum(v, w = 0) {
    const S = this.fun.sfx; if (!v && !this.air) return; const c = S.ctx; if (!c) return;
    if (!this.air) {
      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), a = buf.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; a[i] = l; } for (let i = 0; i < 2000; i++) a[i] = a[i] * i / 2000 + a[n - 2000 + i] * (1 - i / 2000);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 2 - 2000 / c.sampleRate; f.type = 'bandpass'; f.Q.value = 1.1; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(S.a.mix.ui); s.start(); this.air = { s, f, g };
    }
    const A = this.air, t = c.currentTime; A.g.gain.setTargetAtTime(v ? 0.03 + v * v * 0.13 + Math.abs(w) * 0.03 : 0, t, 0.07); if (v) A.f.frequency.setTargetAtTime(350 + v * 1300 + Math.abs(w) * 250, t, 0.06);
    if (!v && !this.hole) { A.s.stop(t + 0.6); this.air = null; }
  }
  event(ev) {
    const fun = this.fun, d = this.disc, H = this.hole, P = this.discMesh.position;
    if (ev === 'chains') this.holed();
    else if (ev === 'brush') {
      const close = d.gap < BRUSH.close, n = d.chain, [x, z] = this.elms[d.tree]; H.purse += BRUSH_PTS[close ? 1 : 0]; this.kickT = close ? 0.6 : 0.4; this.flash.set(d.tree, 0); fun.bump('brushes');
      fun.sfx.ring(Math.min(11, n - 1 + (close ? 2 : 0))); fun.sfx.whoosh(); fun.sfx.noise(0, 0.22, 2600, 5200, close ? 0.07 : 0.045, 'bandpass', 0.7);
      fun.ui.callout(n > 1 ? `${close ? 'So close! ' : ''}×${n}` : close ? 'So close!' : 'Brushed it!', close ? '#ffd84d' : '#fff2d0');
      fun.fx.burst('leaf', (d.x + x) / 2, d.y + 0.3, (d.z + z) / 2, close ? 22 : 12, { speed: 5, up: 0.7, life: 1, size: 0.13, vel: _v.set(Math.sin(d.yaw), 0, -Math.cos(d.yaw)).multiplyScalar(d.v * 0.55).clone() });
      if (close) fun.fx.burst('spark', d.x, d.y, d.z, 8, { speed: 3, size: 0.25, life: 0.5, vel: _v.clone() });
    }
    else if (ev === 'trunk') { this.shake = 0.35; fun.sfx.thunk(); fun.sfx.clank(); fun.fx.burst('leaf', d.x, d.y + 1, d.z, 34, { speed: 3.4, up: 1 }); fun.ui.callout('Right into the elm', '#ffb08a'); }
    else if (ev === 'wall') { this.shake = 0.25; fun.sfx.thud(); fun.ui.callout('Clonk', '#ffb08a'); }
    else if (ev === 'land') { fun.sfx.tok(); fun.fx.burst('leaf', d.x, 0.1, d.z, 8, { speed: 1.6, up: 1.2, size: 0.12, life: 0.5, colors: ['#5d8f3a', '#7fae4e'] }); if (d.near < 1.6 && !H.close) { H.close = true; fun.ui.callout('So close!', '#ffd28a'); } }
    else if (ev === 'hoop') { this.hoop.visible = false; this.kickT = 0.6; fun.sfx.ring(6); fun.sfx.whoosh(); fun.ui.callout(`Through the hoop! +${HOOP_PTS}`, '#ffd84d'); fun.fx.burst('star', this.hoop.position.x, this.hoop.position.y, this.hoop.position.z, 26, { speed: 4 }); fun.award(HOOP_PTS, 'Gold hoop', { quiet: true }); this.env.hoop = null; }
    else if (ev === 'stop') this.rest();
  }
  kick(k) { const d = this.disc; this.swing = { i: this.hole.i, t: 0, dx: Math.sin(d.yaw), dz: -Math.cos(d.yaw), k }; }
  rest() {
    const H = this.hole, d = this.disc, h = HOLES[H.i], fun = this.fun, b = basketAt(h, this.clock, this.bk), bd = Math.hypot(d.x - b[0], d.z - b[2]);
    if (bd < TAP) { H.strokes++; this.waiting = true; fun.ui.callout('Tap-in', '#ffd28a'); this.after(0.45, () => { this.waiting = false; d.y = 1.0; d.yaw = Math.atan2(b[0] - d.x, -(b[2] - d.z)); this.holed(true); }); return; }
    if (bd < 40 && !H.close) fun.ui.callout(`${bd < 10 ? bd.toFixed(1) : Math.round(bd)} m to go`, bd < 12 ? '#7dffa8' : '#f4ead8');
    this.next(0.3);
  }
  // after a beat, on to the disc for the next throw
  next(s) {
    this.waiting = true;
    this.after(s, () => { const g = this.g, H = this.hole, d = this.disc; this.waiting = false; H.close = false; if (g.collision.inside(d.x, d.z, 0.5)) { d.x = H.prevX; d.z = H.prevZ; } const x = d.x, z = d.z; [d.x, d.z] = lieBy(d.x, d.z, HOLES[H.i], basketAt(HOLES[H.i], this.clock, this.bk), this.env); if (Math.hypot(d.x - x, d.z - z) > 8) this.fun.ui.callout('Back on the fairway', '#f4ead8'); this.toLie(0.5); });
  }
  score() { const R = this.round; if (!R) return ''; const n = R.cards.reduce((a, c) => a + c.s - HOLES[c.i].par, 0); return n === 0 ? 'even' : (n > 0 ? '+' : '−') + Math.abs(n); }
  holed(tap) {
    const fun = this.fun, H = this.hole, h = HOLES[H.i], d = this.disc, R = this.rec(), key = H.i + 1, i = H.i;
    d.state = 'in'; d.inT = 0; d.inY = d.y; this.kick(tap ? 0.1 : 0.3); this.hum(0); this.meter.classList.remove('on'); this.view = 'pin'; this.pinT = 0; this.cam.copy(this.g.camera.position); if (!tap) this.shake = 0.12;
    const b = basketAt(h, this.clock, this.bk);
    this.side = [Math.sin(d.yaw), -Math.cos(d.yaw)]; this.pinA = pinFrom(sightOf(this.g, b[0], b[2], 9), b, this.side, innerHeight > innerWidth ? PIN.tall : PIN.r); this.g.camera.getWorldDirection(this.look).multiplyScalar(6).add(this.cam);
    const rel = H.strokes - h.par, ace = H.strokes === 1, name = ace ? 'ACE!' : NAMES[String(rel)] || `+${rel}`;
    fun.sfx.chains(); fun.sfx.clank(); this.after(0.12, () => fun.sfx.chains()); this.after(0.22, () => { fun.sfx.tok(); fun.ui.countdown(name, rel < 0); });
    if (ace) { fun.fx.confetti(b[0], b[1] + 1.6, b[2], 180); this.after(0.45, () => { fun.sfx.fanfare('gold'); fun.sfx.crowd && fun.sfx.crowd(2.4); fun.fx.confetti(b[0], b[1] + 2.4, b[2], 120); }); }
    else if (rel < 0) { fun.fx.confetti(b[0], b[1] + 1.6, b[2], 80); this.after(0.35, () => fun.sfx.fanfare('silver')); }
    else fun.fx.burst('spark', b[0], b[1] + 1.2, b[2], 24, { speed: 3 });
    const pts = (ace ? PTS.ace : PTS[String(Math.max(-2, rel))] ?? 5) + H.purse; this.after(0.8, () => fun.award(pts, `Hole ${key}: ${name.replace('!', '')}`));
    if (R.holes[key] == null || H.strokes < R.holes[key]) R.holes[key] = H.strokes;
    if (ace) { fun.bump('aces'); fun.shop.unlock('chainmail'); }
    fun.save();
    fun.emit('golf-hole', { hole: key, strokes: H.strokes, par: h.par }); bus.emit('golf', { phase: 'hole', strokes: H.strokes });
    this.round.cards.push({ i, s: H.strokes });
    this.after(ace ? 2.4 : 1.5, () => { if (i === HOLES.length - 1) { this.finishRound(); return; } this.round.next = i + 1; this.discMesh.visible = false; this.startHole(i + 1); });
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
    this.shake *= Math.exp(-dt * 7);
    if (this.view === 'aim') {
      // over the shoulder, so the line to the basket is clear of you
      const y = g.rig.yaw, s = Math.sin(y), c = -Math.cos(y), rx = Math.cos(y), rz = Math.sin(y), pt = g.rig.pitch - PITCH, q = this.charge ? ease(this.charge.t / WIND) : 0, back = (tall ? 3.5 : 3) - q * 0.35, side = tall ? 0.62 : 1.0;
      _v.set(P.pos.x - s * back + rx * side, 1.8 + clamp(pt, -0.35, 0.8) * 2.2, P.pos.z - c * back + rz * side);
      _w.set(P.pos.x + s * 12 + rx * side * 0.6, (tall ? 2.4 : 1.6) - pt * 11, P.pos.z + c * 12 + rz * side * 0.6);
      if (this.mix < 1) {
        this.mix = Math.min(1, this.mix + dt / this.mixT); const k = ease(this.mix);
        _v.lerpVectors(this.cam0, _v, k); _w.lerpVectors(this.look0, _w, ease(this.mix * 1.25)); if (this.over) _v.y += Math.sin(k * Math.PI) * 6;
      }
      cam.position.copy(_v); cam.lookAt(_w); this.lens(tall ? 72 : 55); return;
    }
    if (this.view === 'fly') {   // right behind the disc, low, leaning into its turns
      this.flyT += dt; const fly = d.state === 'fly', a = Math.atan2(Math.sin(d.yaw - this.cyaw), Math.cos(d.yaw - this.cyaw)); if (fly) this.cyaw += a * (1 - Math.exp(-dt * 7));
      const s = Math.sin(this.cyaw), c = -Math.cos(this.cyaw), hot = Math.min(1, this.kickT * 2), back = 2.5 + (fly ? 0 : 1.6) + hot * 0.35, k = 1 - Math.exp(-dt * (6 + Math.min(1, this.flyT / 0.45) * 34));
      _v.set(d.x - s * back, Math.max(0.75, d.y + 0.62 + (fly ? 0 : 0.8)), d.z - c * back); for (const t of this.elms) { const x = _v.x - t[0], z = _v.z - t[1], r = Math.hypot(x, z); if (r < 1) { _v.x += x / (r || 1) * (1 - r); _v.z += z / (r || 1) * (1 - r); } }   // (never inside a trunk)
      _w.set(d.x + s * 7, d.y + (fly ? 0.25 : 0), d.z + c * 7); if (!fly) _w.set(d.x + s, 0.3, d.z + c);
      this.cam.lerp(_v, fly ? k : 1 - Math.exp(-dt * 5)); this.look.lerp(_w, fly ? k : 1 - Math.exp(-dt * 6)); cam.position.copy(this.cam); cam.lookAt(this.look); if (fly) cam.rotateZ(-d.w * 0.14 * Math.min(1, this.flyT * 2));
      this.lens((tall ? 74 : 58) + clamp(d.v - 9, 0, 13) * (fly ? 1.15 : 0) + hot * 7 - (this.rate < 0.8 ? 10 * (1 - this.rate) : 0)); this.jolt(); return;
    }
    if (this.view === 'pin') {   // it's in: the camera swings round the basket while the chains ring
      this.pinT += dt; const e = 1 - Math.exp(-dt * 4.5);
      _v.set(...pinAt(b, this.side, this.pinA, this.pinT, tall ? PIN.tall : PIN.r)); _w.set(b[0], b[1] + 1.15, b[2]); this.cam.lerp(_v, e); this.look.lerp(_w, 1 - Math.exp(-dt * 9)); cam.position.copy(this.cam); cam.lookAt(this.look); this.lens(tall ? 66 : 50); this.jolt();
    }
  }
  lens(f) { const c = this.g.camera; this.fov = this.fov ? this.fov + (f - this.fov) * 0.16 : f; if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } }
  jolt() { const p = this.g.camera.position, k = this.shake; if (k > 0.01) { p.x += (Math.random() - 0.5) * k; p.y += (Math.random() - 0.5) * k; } }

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
    fun.ui.card(html, [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.startHole(0) }, ...fun.games.onward('golf'), { label: 'Done', key: 'Esc', code: 'Escape' }], back);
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
export { HOLES, PAR };
