// What the Illini Suit race looks like: a parade over the street. A big balloon (balloons.js) over every gate, with the ring you
// hang from; an arch of small balloons round each gate that comes loose as you go through it; gold arrows along the last part of
// your swing, where to let go; a leaf pile at the finish; and the other racers, who really swing (recorded flights of the suit,
// swing-flights.js, played at their own pace, each on a line of their own).
// Rules: swing-rules.js. Race: races.js, which makes one of these the first time you come near a suit race.
import * as THREE from 'three';
import { balloonGeometry, KINDS } from './balloons.js';
import { SWING } from './swing-rules.js';
import { Poser } from '../gadgets/pose.js';
import { WebLine } from '../gadgets/web.js';
import { treeSee } from '../trees.js';
import FLIGHTS from './swing-flights.js';

const UP = new THREE.Vector3(0, 1, 0), PIV = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const ARCH = 26, POP = 2.4, MARKS = 7, LEAVES = 900, SEE = 420;   // small balloons to an arch; s they fly before they are gone; gold arrows; leaves lying on the pile; m: from here on a balloon is not drawn
const ORANGE = ['#f4590c', '#efe2c8', '#17356e', '#f5a30d'], GOLD = ['#f5a80f', '#f3e6cb', '#f08a0a', '#f3e6cb'];
const WIDE = 10.6, HIGH = 21, KNOT = 1.6;   // m: half the width and the height of an arch; from the ring you hang on up to the balloon's knot
const SEE_WIDE = 2.6;   // times: how wide the trees open round you (1: 2.7 m)
const DECK = [10.4, 3.1];   // m: the start deck, across and along
const PILE = [7.6, 1.25];   // m: how wide and how deep the leaves are (you stand in them to your waist)
const frac = (v) => v - Math.floor(v), rnd = (i) => frac(Math.sin(i * 127.1 + 11.7) * 43758.5453), smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

export class SwingShow {
  constructor(fun, c) {
    const g = this.g = fun.g; this.fun = fun; this.c = c; this.t = 0; this.root = new THREE.Group(); this.root.name = 'swing-race'; this.root.visible = false; g.scene.add(this.root);
    this.glow = { value: 0 };   // (after dark the balloons are lit from inside)
    const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, envMapIntensity: 0.45 }); mat.onBeforeCompile = (s) => { s.uniforms.uGlow = this.glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * uGlow;'); };
    // the big balloons, and how each hangs just now: y (it dips when you catch it), v, spin
    this.big = c.hooks.map((h, i) => { const m = new THREE.Mesh(balloonGeometry(KINDS[i % KINDS.length]), mat); m.position.set(h[0], h[1] + KNOT, h[2]); m.castShadow = true; m.name = 'parade-balloon'; const n = c.nn[i]; m.rotation.y = Math.atan2(-n[0], -n[2]) + (i % 2 ? 0.35 : -0.35); this.root.add(m); return { m, h, yaw: m.rotation.y, y: 0, v: 0, spin: 0, sq: 0 }; });
    // ropes: from each ring to its balloon and down to both sides of the street, with pennants on them
    const ropeM = new THREE.MeshBasicMaterial({ color: '#f7ecd6', toneMapped: true }), N = c.hooks.length, rope = this.ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0), ropeM, N * 3), flags = this.flags = new THREE.InstancedMesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.62, 0, 0, 0.62, 0, 0, 0, -1.5, 0], 3)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N * 24), col = new THREE.Color(); let f = 0;
    c.hooks.forEach((h, i) => { const n = c.nn[i], l = Math.hypot(n[0], n[2]) || 1, rx = -n[2] / l, rz = n[0] / l, at = _a.set(h[0], h[1], h[2]); this.rod(rope, i * 3, at, _b.set(h[0], h[1] + KNOT + 0.4, h[2]), 0.09);
      for (const s of [-1, 1]) { const q = c.rings[i], to = _b.set(q[0] + rx * s * (WIDE + 1.5), 0, q[2] + rz * s * (WIDE + 1.5)); at.set(h[0], h[1] + KNOT, h[2]); this.rod(rope, i * 3 + (s < 0 ? 1 : 2), at, to, 0.05);
        for (let k = 0; k < 12; k++) { const u = 0.2 + k * 0.062; _x.lerpVectors(at, to, u); _q.setFromAxisAngle(UP, Math.atan2(-rz, rx)); _m.compose(_x, _q, _y.set(1, 1, 1)); flags.setMatrixAt(f, _m); flags.setColorAt(f++, col.set(ORANGE[k % 4])); } } });
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1.15, 0.17, 8, 26), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), N); this.rings.setColorAt(0, col); for (const m of [rope, flags, this.rings]) { m.frustumCulled = false; this.root.add(m); }
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc53d').multiplyScalar(1.7), transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.halo.renderOrder = 3; this.root.add(this.halo);
    // the arches
    const A = c.rings.length; this.arch = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ roughness: 0.42, envMapIntensity: 0.45 }), A * ARCH); this.arch.frustumCulled = false; this.arch.castShadow = true; this.arch.name = 'gate-balloons'; this.root.add(this.arch); this.popT = new Float32Array(A).fill(-1);
    for (let i = 0; i < A; i++) for (let k = 0; k < ARCH; k++) this.arch.setColorAt(i * ARCH + k, col.set((i === A - 1 ? GOLD : ORANGE)[Math.floor(k / 2) % 4]));
    // where to let go
    const ch = new THREE.BufferGeometry(); ch.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1, 1.7, 0, -0.7, 1.7, 0, 0.15, 0, 0, 1, 1.7, 0, 0.15, 0, 0, 1.85, 0, 0, 1, -1.7, 0, 0.15, -1.7, 0, -0.7, 0, 0, 1, 0, 0, 1.85, -1.7, 0, 0.15], 3));
    this.marks = new THREE.InstancedMesh(ch, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, forceSinglePass: true }), MARKS); this.marks.setColorAt(0, col);
    { const m = this.marks; m.frustumCulled = false; m.renderOrder = 3; m.count = 0; this.root.add(m); } this.dir = new THREE.Vector3(1, 0, 0); this.show = 0;
    this.pile(c); this.finishSign(c); this.deck(c); this.riders = [];
    this.o = new THREE.Object3D(); this.col = col; this.reset();
  }
  // a thin rod from a to b
  rod(M, i, a, b, r) { _y.subVectors(b, a); const l = _y.length(); _q.setFromUnitVectors(UP, _y.divideScalar(l)); _m.compose(a, _q, _x.set(r, l, r)); M.setMatrixAt(i, _m); }
  // the leaf pile you land in, by the Alma Mater
  pile(c) {
    const q = c.rings[c.rings.length - 1], G = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), P = G.attributes.position, U = G.attributes.uv, col = new THREE.Color(), cols = ['#a9461a', '#c47a1f', '#8a2c14', '#cf9a2a', '#9c3d14', '#7a4a1c'];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), k = 1 + 0.09 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9 + y * 7), h = Math.pow(y, 1.2) * (1 + 0.1 * Math.sin(x * 7) * Math.cos(z * 6)); P.setXYZ(i, x * k * PILE[0], h * PILE[1], z * k * PILE[0]); U.setXY(i, x * k * 2.2, z * k * 2.2); }
    // (what it is made of: leaves painted over leaves)
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#6a3512'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 1500; i++) { const X = rnd(i) * 512, Y = rnd(i + 2000) * 512, r = 9 + rnd(i + 4000) * 12, a = rnd(i + 6000) * 6.28; col.set(cols[i % 6]).multiplyScalar(0.55 + 0.6 * i / 1500); x.fillStyle = '#' + col.getHexString(); for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (X + ox < -30 || X + ox > 542 || Y + oy < -30 || Y + oy > 542) continue; x.save(); x.translate(X + ox, Y + oy); x.rotate(a); x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(r * 0.85, -r * 0.1, 0, r); x.quadraticCurveTo(-r * 0.85, -r * 0.1, 0, -r); x.fill(); x.restore(); } }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    G.computeVertexNormals(); const heap = this.heap = new THREE.Group(), m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: tx, roughness: 1, envMapIntensity: 0.4 })); m.receiveShadow = true; heap.add(m); heap.position.set(q[0], 0, q[2]);
    const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.42, -0.1, 0, 0.5); s.quadraticCurveTo(-0.42, -0.1, 0, -0.5); const L = new THREE.InstancedMesh(new THREE.ShapeGeometry(s, 3), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 }), LEAVES), o = new THREE.Object3D();
    for (let i = 0; i < LEAVES; i++) { const a = rnd(i) * 6.283, r = Math.sqrt(rnd(i + 999)) * PILE[0] * 1.3, e = Math.max(0, 1 - (r / PILE[0]) ** 2); o.position.set(Math.sin(a) * r, Math.pow(e, 0.6) * PILE[1] + 0.04 + rnd(i + 77) * 0.1, Math.cos(a) * r); o.rotation.set(-1.571 + (rnd(i + 5) - 0.5) * 1.3, (rnd(i + 9) - 0.5) * 1.3, rnd(i + 31) * 6.28); o.scale.setScalar(0.3 + rnd(i + 3) * 0.3); o.updateMatrix(); L.setMatrixAt(i, o.matrix); L.setColorAt(i, col.set(cols[i % 6])); }
    heap.add(L); this.root.add(heap);
  }
  // the start: a wooden deck laid over the edge of the roof, with room for all four
  deck(c) {
    const [x0, , z0] = c.from, q = c.rings[0], a = Math.abs(q[0] - x0) > Math.abs(q[2] - z0) ? (q[0] > x0 ? -Math.PI / 2 : Math.PI / 2) : q[2] > z0 ? Math.PI : 0, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d');
    for (let i = 0; i < 26; i++) { const u = rnd(i + 31); x.fillStyle = `hsl(${27 + u * 5}, ${36 + u * 8}%, ${36 + rnd(i + 90) * 12}%)`; x.fillRect(i * 39.4, 0, 38, 256); x.fillStyle = 'rgba(60,30,12,0.18)'; for (let k = 0; k < 5; k++) x.fillRect(i * 39.4 + rnd(i * 9 + k) * 34, 0, 1.4, 256); }
    for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#f2e6cf' : '#e8590c'; x.fillRect(i * 39.4, 0, 39.4, 30); }   // (the edge)
    for (const k of [0, 1, 2, 3]) { const X = 1024 * (0.5 + (k - 1) * 2.4 / DECK[0]); x.fillStyle = 'rgba(255,246,226,0.9)'; x.beginPath(); x.moveTo(X, 52); x.lineTo(X + 34, 92); x.lineTo(X + 14, 92); x.lineTo(X + 14, 140); x.lineTo(X - 14, 140); x.lineTo(X - 14, 92); x.lineTo(X - 34, 92); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const D = this.start = new THREE.Group(), side = new THREE.MeshStandardMaterial({ color: '#5a3517', roughness: 1 }), top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.5 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(DECK[0], 0.24, DECK[1]), [side, side, top, side, side, side]); b.position.set(0, -0.1, 0.25); b.receiveShadow = b.castShadow = true; D.add(b);
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8).translate(0, 1.7, 0), pm = new THREE.MeshStandardMaterial({ color: '#efe2c8', roughness: 0.6 }), f = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 3.3, 0, 0, 2.5, 0, 1.5, 2.9, 0], 3)); f.computeVertexNormals(); this.waves = [];
    for (const s of [-1, 1]) { const p = new THREE.Mesh(pole, pm); p.position.set(s * (DECK[0] / 2 - 0.15), 0, -DECK[1] / 2 + 0.4); D.add(p); const w = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ color: '#ea5a0c', side: THREE.DoubleSide })); w.position.copy(p.position); D.add(w); this.waves.push(w); }
    D.position.set(x0, c.from[1], z0); D.rotation.y = a; this.root.add(D);
  }
  stand(y) { this.start.position.y = y; }
  finishSign(c) {
    const i = c.rings.length - 1, q = c.rings[i], n = c.nn[i], cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const x = cv.getContext('2d'); x.fillStyle = '#13294b'; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#ff7a2f'; x.fillRect(0, 0, 1024, 14); x.fillRect(0, 178, 1024, 14);
    x.fillStyle = '#fff6e2'; x.font = '900 128px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '26px'; x.fillText('FINISH', 525, 100);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.44), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.position.set(q[0], 19.4, q[2]); m.rotation.y = Math.atan2(-n[0], -n[2]); this.sign = m; this.root.add(m);
  }
  // everything back in its place, for the start
  reset() {
    this.popT.fill(-1); for (let i = 0; i < this.popT.length; i++) this.placeArch(i, 0); this.arch.instanceMatrix.needsUpdate = true; if (this.arch.instanceColor) this.arch.instanceColor.needsUpdate = true;
    for (const b of this.big) { b.y = b.v = b.spin = b.sq = 0; } this.marks.count = 0; this.show = 0; this.next = 0;
  }
  // one arch, t seconds after you went through it (0: standing)
  placeArch(i, t) {
    const c = this.c, q = c.rings[i], n = c.nn[i], l = Math.hypot(n[0], n[2]) || 1, rx = -n[2] / l, rz = n[0] / l, fin = i === c.rings.length - 1, w = fin ? 9.5 : WIDE, h = fin ? 16 : HIGH;
    for (let k = 0; k < ARCH; k++) {
      const u = k / (ARCH - 1), a = Math.PI * u, j = i * ARCH + k, big = k % 2 ? 0.86 : 1.12; let x = Math.cos(a) * w, y = Math.pow(Math.sin(a), 0.85) * h + 0.6, d = 0, s = big;
      if (t > 0) { const o = Math.min(1, t * 3), e = 1 - Math.exp(-t * 2.2); x *= 1 + e * (0.35 + rnd(j) * 0.5); y += t * (5 + rnd(j + 3) * 7) + e * 2; d = e * (rnd(j + 7) * 13 - 2); s *= (1 + 0.25 * Math.sin(o * 3.14)) * (1 - smooth(POP * 0.6, POP, t)); }
      _m.makeScale(s, s * 1.12, s); _m.setPosition(q[0] + rx * x + n[0] / l * d, y, q[2] + rz * x + n[2] / l * d); this.arch.setMatrixAt(j, _m);
    }
  }
  // ---- what happens
  pass(i) { this.popT[i] = 0.001; }
  caught(i) { const b = this.big[i]; b.v -= 7; b.sq = 1; }
  let(i, perfect) { const b = this.big[i]; b.v += 6; if (perfect) { b.spin = 1; this.fun.fx.burst('confetti', b.h[0], b.h[1] + 3, b.h[2], 70, { speed: 9, up: 0.2, spread: 2 }); } }
  land() { const q = this.c.rings[this.c.rings.length - 1], F = this.fun.fx; F.burst('leaf', q[0], 1.4, q[2], 260, { speed: 11, up: 0.95, spread: 1, size: 0.24, life: 3.6, colors: ['#c4551c', '#d8902a', '#9c3014', '#dca93a'] }); this.pass(this.c.rings.length - 1); this.squash = 1; }
  // ---- each frame. A: the flight (or null), next: the gate you are going for, look: the balloon a line would catch now
  update(dt, A, next, look) {
    const g = this.g, cam = g.camera.position, t = this.t += dt; this.next = next; this.glow.value = 0.5 * ((g.env && g.env.night) || 0);
    for (let i = 0; i < this.big.length; i++) {
      const b = this.big[i], m = b.m, d = Math.hypot(cam.x - b.h[0], cam.z - b.h[2]); m.visible = d < SEE; if (!m.visible) continue;
      b.v += (-b.y * 46 - b.v * 4.2) * dt; b.y += b.v * dt; if (b.spin > 0) b.spin = Math.max(0, b.spin - dt / 1.5); b.sq *= Math.exp(-dt * 3);
      const s = 1 + b.sq * 0.1 * Math.sin(t * 17); m.position.set(b.h[0] + Math.sin(t * 0.7 + i) * 0.35, b.h[1] + KNOT + b.y * 0.55 + Math.sin(t * 0.9 + i * 2) * 0.25, b.h[2] + Math.cos(t * 0.6 + i) * 0.3); m.scale.set(1 / s, s, 1 / s);
      const e = 1 - b.spin; m.rotation.set(Math.sin(t * 0.8 + i) * 0.04, b.yaw + (b.spin > 0 ? (1 - (1 - e) ** 3) * Math.PI * 4 : 0), Math.sin(t * 0.65 + i * 1.7) * 0.05);
    }
    for (const w of this.waves) w.rotation.y = 0.5 + Math.sin(t * 2.1 + w.position.x) * 0.35;
    // the rings: gold is the one to catch next
    const o = this.o, col = this.col; for (let i = 0; i < this.c.hooks.length; i++) { const h = this.c.hooks[i]; o.position.set(h[0], h[1], h[2]); o.rotation.set(0, this.big[i].yaw, 0); o.scale.setScalar(i === next ? 1.25 : 1); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); this.rings.setColorAt(i, i === next ? col.set('#ffc53d').multiplyScalar(1.5) : i > next ? col.set('#fff3dc') : col.set('#9fb0c8')); }
    this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor.needsUpdate = true;
    const on = A && A.hook, H = this.halo; H.visible = !!look && !on; if (H.visible) { const u = frac(t * 1.5); H.position.set(look.p.x, look.p.y, look.p.z); H.quaternion.copy(g.camera.quaternion); H.scale.setScalar(2.6 - 1.5 * u); H.material.opacity = Math.min(1, u * 2.2); }
    for (let i = 0; i < this.popT.length; i++) if (this.popT[i] > 0) { this.popT[i] += dt; this.placeArch(i, this.popT[i]); if (this.popT[i] > POP + 0.1) this.popT[i] = 0; this.arch.instanceMatrix.needsUpdate = true; }
    this.guide(dt, A);
    // the trees along the street let you be seen (trees.js)
    { const p = g.player.pos; _a.set(p.x, p.y + 1 + (g.terrain ? g.terrain.warp(p.x, p.z) : 0), p.z).applyMatrix4(g.camera.matrixWorldInverse); treeSee.value.set(_a.x, _a.y, _a.z, A ? SEE_WIDE : 0); }
  }
  // gold arrows along the path of your swing, on the part where letting go is perfect; they light up as you reach them
  guide(dt, A) {
    const on = A && A.hook && A.mode === 'swing'; this.show += ((on ? 1 : 0) - this.show) * Math.min(1, dt * (on ? 9 : 14)); if (this.show < 0.03) { this.marks.count = 0; return; }
    if (on) { const hs = Math.hypot(A.vel.x, A.vel.z), up = A.com.y > A.pivot.y - A.hook.len * 0.3; if (hs > 9 && !(up && A.vel.y > 0 && !A.gold)) { _a.set(A.vel.x / hs, 0, A.vel.z / hs); this.dir.lerp(_a, Math.min(1, dt * 7)).normalize(); } this.R = A.hook.len + 2.3; this.P = (this.P || new THREE.Vector3()).copy(A.pivot); this.gold = A.gold; }
    const o = this.o, col = this.col, [g0, g1] = SWING.gold, D = this.dir, P = this.P, R = this.R, k = this.show;
    for (let i = 0; i < MARKS; i++) { const a = g0 + (g1 - g0) * (i + 0.5) / MARKS, s = Math.sin(a), c = Math.cos(a), w = this.gold ? 1.3 : 1 + 0.12 * Math.sin(this.t * 9 - i); o.position.set(P.x + D.x * s * R, P.y - c * R, P.z + D.z * s * R); _z.set(D.x * c, s, D.z * c); _y.set(-D.x * s, c, -D.z * s); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z); o.quaternion.setFromRotationMatrix(_m); o.scale.setScalar(k * w); o.updateMatrix(); this.marks.setMatrixAt(i, o.matrix); this.marks.setColorAt(i, this.gold ? col.setRGB(1.3, 0.72, 0.04) : col.setRGB(0.78, 0.33, 0)); }
    this.marks.count = MARKS; this.marks.instanceMatrix.needsUpdate = true; this.marks.instanceColor.needsUpdate = true;
  }
  open() { this.root.visible = true; this.reset(); }
  clear() { treeSee.value.w = 0; }   // (the race is over: the trees stand as they are)
  close() { this.root.visible = false; this.clear(); for (const r of this.riders) r.line.off(); }
  // ---- the other racers. Each has a recorded flight (10 samples a second: x, y, z of the middle in dm, the balloon they hang from)
  rider(i, v) { let r = this.riders[i]; if (!r) r = this.riders[i] = { poser: new Poser(), line: new WebLine(this.g.scene), q: new THREE.Quaternion(), hand: new THREE.Vector3(), arm: i % 2, from: new THREE.Vector3() }; const F = FLIGHTS[i % FLIGHTS.length]; r.F = F; r.n = F.length / 4; r.on = -1; r.flip = 0; r.flips = 0; r.first = true; r.fx = 1; r.fz = 0; r.line.off(); v.r = r; return r; }
  // where rider r is, u (0..1) of the way through the flight -> out { x, y, z, h } (a smooth curve through the samples)
  at(r, u, out) {
    const F = r.F, n = r.n, k = Math.max(0, Math.min(n - 1.001, u * (n - 1))), i = Math.floor(k), f = k - i, a = Math.max(0, i - 1) * 4, b = i * 4, c = (i + 1) * 4, d = Math.min(n - 1, i + 2) * 4;
    const w = (j) => { const p0 = F[a + j], p1 = F[b + j], p2 = F[c + j], p3 = F[d + j]; return 0.05 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
    out.x = w(0); out.y = w(1); out.z = w(2); out.h = F[b + 3]; return out;
  }
  fly(dt, v, x, y, z, vx, vy, vz, h) {
    const g = this.g, r = v.r, a = v.a, C = a.char, cam = g.camera; a.t += dt; a.pos.set(x, y - 1, z); a.obj.visible = a.on && a.ready && !!C; if (!a.obj.visible) { r.line.off(); return; } if (r.first) { r.first = false; r.poser.char = null; r.poser.bind(C); r.poser.sync(); }
    const d = cam.position.distanceTo(a.pos); a.near(d); a.obj.rotation.y = 0; const hs = Math.hypot(vx, vz); if (hs > 3) { r.fx = vx / hs; r.fz = vz / hs; }
    if (h !== r.on) {
      if (h >= 0) { const q = this.c.hooks[h]; r.arm = 1 - r.arm; r.line.shoot(r.poser.hand(r.arm, r.hand), _a.set(q[0], q[1], q[2]), 260); this.big[h].v -= 3.5; r.flip = 0; }
      else { r.line.release(); if (v.a.def.name === 'Kit' || r.flips++ % 2 === 0) r.flip = 0.001; }   // (Kit turns a flip every time she lets go; the others now and then)
      r.on = h;
    }
    const up = _y.copy(UP), fwd = _z.set(r.fx, 0, r.fz), sp = Math.hypot(hs, vy);
    if (h >= 0) { const q = this.c.hooks[h]; _a.set(q[0] - x, q[1] - y, q[2] - z).normalize(); up.lerp(_a, q[1] > y + 2 ? 0.85 : 0.2).normalize(); r.poser.swing(Math.max(-1, Math.min(1, vy / Math.max(4, sp) * 1.6)), a.t, r.arm); }
    else if (dt === 0 || sp < 2) r.poser.crouch ? r.poser.crouch(0.5) : r.poser.base(); else if (r.flip > 0) r.poser.tuck(); else r.poser.air(Math.max(-1, Math.min(1, vy / 14)), a.t);
    fwd.addScaledVector(up, -fwd.dot(up)).normalize(); _x.crossVectors(up, fwd); _m.makeBasis(_x, up, fwd); r.q.slerp(_q.setFromRotationMatrix(_m), dt ? 1 - Math.exp(-dt * 10) : 1); _q2.copy(r.q);
    if (r.flip > 0) { r.flip += dt / 0.75; const e = Math.min(1, r.flip); _q2.multiply(_q.setFromAxisAngle(_x.set(1, 0, 0), -Math.PI * 2 * e * e * (3 - 2 * e))); if (e >= 1) r.flip = 0; }
    a.lean.quaternion.copy(_q2); a.lean.position.copy(PIV).sub(_a.copy(PIV).applyQuaternion(_q2)); r.poser.apply(dt, 13);
    if (r.line.state !== 'off') { a.obj.updateMatrixWorld(true); if (h >= 0) { const q = this.c.hooks[h]; r.poser.pointArm(r.arm, _a.set(q[0], q[1], q[2])); } r.line.update(dt, r.line.state === 'snap' ? null : r.poser.hand(r.arm, r.hand), cam, this.t); }
  }
}
