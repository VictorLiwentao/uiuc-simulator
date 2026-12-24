// Chime Hero's bells: a row of bronze bells on an oak beam, hung in front of the camera while the tower stands behind.
// They swing when they are rung and glow when it is their turn. Only pictures here; the game is in chimehero.js.
import * as THREE from 'three';

const MAXB = 15, BRONZE = new THREE.Color('#dd9a34'), HOT = new THREE.Color('#ff9a2e');
// half a bell cut down the middle, one unit high, mouth at y 0: up the inside, over the lip, up the outside
const OUTER = [[0.60, 0], [0.615, 0.035], [0.57, 0.12], [0.47, 0.26], [0.395, 0.45], [0.36, 0.66], [0.335, 0.8], [0.27, 0.9], [0.13, 0.955], [0.001, 0.97]];
const INNER = [[0.001, 0.86], [0.24, 0.8], [0.3, 0.6], [0.36, 0.36], [0.47, 0.14], [0.55, 0.02], [0.60, 0]];

export class BellRack {
  constructor(scene) {
    const G = this.group = new THREE.Group(); G.name = 'chime-rack'; G.visible = false; scene.add(G);
    const std = (o) => new THREE.MeshStandardMaterial(o), pts = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.LatheGeometry(pts([...INNER, ...OUTER]), 40), band = new THREE.TorusGeometry(0.5, 0.032, 10, 40), crown = new THREE.TorusGeometry(0.075, 0.028, 8, 18), ball = new THREE.SphereGeometry(0.115, 16, 12), stock = new THREE.BoxGeometry(0.34, 0.17, 0.2);
    band.rotateX(Math.PI / 2);
    const oak = std({ color: '#6d4524', roughness: 0.75, metalness: 0, emissive: '#6d4524', emissiveIntensity: 0.12 }), iron = std({ color: '#33302e', roughness: 0.55, metalness: 0.5, emissive: '#33302e', emissiveIntensity: 0.15 });
    this.beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), oak); G.add(this.beam);
    this.bells = Array.from({ length: MAXB }, () => {
      const hang = new THREE.Group(), b = new THREE.Group(), mat = std({ color: BRONZE, roughness: 0.24, metalness: 0.9, emissive: '#b8701c', emissiveIntensity: 0.1 }), bm = std({ color: '#fff', roughness: 0.5, metalness: 0.1, emissive: '#fff', emissiveIntensity: 0.35 });
      // (it swings about its crown, so everything hangs below y 0)
      const m = new THREE.Mesh(body, mat), r = new THREE.Mesh(band, bm), c = new THREE.Mesh(crown, iron), cl = new THREE.Mesh(ball, iron), st = new THREE.Mesh(stock, oak);
      m.position.y = -1.04; r.position.y = -1.04 + 0.2; c.position.y = -0.03; cl.position.y = -1.03; st.position.y = 0.1; b.add(m, r, c, cl); hang.add(b, st); G.add(hang);
      return { hang, b, cl, mat, bm, a: 0, v: 0, ca: 0, cv: 0, f: 0, s: 0, call: 0, x: 0, y: 0, size: 1, k: 1 };
    });
    this.n = 0;
  }
  show(on) { this.group.visible = on; }
  // n bells, the low ones a little larger; cols: the colour each wears round its lip ([r, g, b], 0 to 255)
  set(n, cols) {
    this.n = n;
    this.bells.forEach((q, i) => { q.hang.visible = i < n; q.a = q.v = q.f = q.call = q.s = 0; if (i < n) { const c = cols[i]; q.bm.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); q.bm.emissive.copy(q.bm.color); q.k = n > 1 ? 1.1 - 0.26 * i / (n - 1) : 1; } });
  }
  ring(i, hard = 1) { const q = this.bells[i]; q.v += 9.5 * hard * (q.a > 0 ? 1 : -1); q.cv -= 14 * hard; q.f = Math.max(q.f, hard); }
  // hang them before the camera, d metres away: low in the picture (low: how far up the mouths are, in parts of its height)
  place(cam, d, low) {
    const T = Math.tan(cam.fov * Math.PI / 360), h = 2 * d * T, w = h * cam.aspect, G = this.group;
    const gap = this.gap = Math.min(w * 0.94 / this.n, h * 0.25), size = this.size = Math.min(gap * 0.74, h * 0.17), top = -h / 2 + h * low + size * 1.12;
    cam.updateMatrixWorld(); G.position.set(0, 0, -d).applyMatrix4(cam.matrixWorld); G.quaternion.copy(cam.quaternion);
    this.beam.scale.set(gap * this.n + size * 0.3, size * 0.2, size * 0.18); this.beam.position.set(0, top + size * 0.24, -size * 0.12);
    for (let i = 0; i < this.n; i++) { const q = this.bells[i]; q.x = (i - (this.n - 1) / 2) * gap; q.y = top; q.size = size * q.k; q.hang.position.set(q.x, top, 0); }
    this.h = h; this.w = w; G.updateMatrixWorld(true);
  }
  // where a bell is in the picture: its middle and its size, in parts of the screen's height, from the screen's centre (y down)
  spot(i, out) { const q = this.bells[i]; out.x = q.x / this.h; out.y = -(q.y - q.size * 0.55) / this.h; out.r = q.size / this.h; return out; }
  world(i, out) { const q = this.bells[i]; return out.set(q.x, q.y - q.size * 0.55, q.size * 0.7).applyMatrix4(this.group.matrixWorld); }
  // call: the bell whose turn it is; heat: how well it is going, 0 to 1
  update(dt, t, call = -1, heat = 0) {
    for (let i = 0; i < this.n; i++) {
      const q = this.bells[i], on = i === call; q.call += ((on ? 1 : 0) - q.call) * (1 - Math.exp(-dt * 10)); q.s += (1 - q.s) * (1 - Math.exp(-dt * (6 + i)));
      q.v += (-q.a * 62 - q.v * 1.7) * dt; q.a += q.v * dt; q.cv += (-(q.ca - q.a) * 50 - q.cv * 2.2) * dt; q.ca += q.cv * dt; q.f = Math.max(0, q.f - dt * 2.1);
      const a = Math.max(-0.75, Math.min(0.75, q.a)), wig = q.call * Math.sin(t * 11) * 0.07 * (0.5 + 0.5 * Math.sin(t * 2.6));
      q.b.rotation.set(a * 0.95, 0, wig + a * 0.12); q.cl.position.z = Math.max(-0.42, Math.min(0.42, (q.ca - a) * 0.8));
      q.hang.scale.setScalar(q.size * q.s * (1 + q.f * 0.09 + q.call * (0.05 + 0.035 * Math.sin(t * 5.2))));
      const g = Math.min(1, q.f + q.call * (0.45 + 0.2 * Math.sin(t * 5.2))); q.mat.emissiveIntensity = 0.09 + 0.08 * heat + g * 0.8; q.mat.emissive.copy(BRONZE).lerp(HOT, g); q.bm.emissiveIntensity = 0.4 + g * 1.1;
    }
  }
}
