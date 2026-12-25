// What stands on the bike race's streets while it runs: low striped planks to hop, which fly when you do not, and the sign at the
// short cut. The race (races.js) makes it when you first ride the course. The course: planks [x, z, the way you ride, half width]
import * as THREE from 'three';

const HIGH = 0.42, CLEAR = 0.3;   // m: the top of a plank; how high your wheels must be over it (a little less: be kind)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();

function stripes() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 32; const x = cv.getContext('2d'); x.fillStyle = '#f4ead8'; x.fillRect(0, 0, 512, 32); x.fillStyle = '#f0560a';
  for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 64, 32); x.lineTo(i * 64 + 32, 32); x.lineTo(i * 64 + 64, 0); x.lineTo(i * 64 + 32, 0); x.fill(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class BikeCourse {
  constructor(g, c) {
    this.g = g; this.c = c; const P = this.P = (c.planks || []).map(([x, z, f, w]) => ({ x, z, f, w, ux: Math.sin(f), uz: -Math.cos(f), t: 0, v: 0, side: 1 })), G = this.root = new THREE.Group(); G.name = 'bike-course'; G.visible = false; g.scene.add(G);
    this.bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.2, 0.05), new THREE.MeshStandardMaterial({ map: stripes(), roughness: 0.6 }), P.length); this.legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, HIGH, 0.42), new THREE.MeshStandardMaterial({ color: '#3a4250', roughness: 0.7 }), P.length * 2);
    for (const m of [this.bars, this.legs]) { m.castShadow = true; m.frustumCulled = false; G.add(m); }
    if (c.sign) {   // the short cut: a painted board on two posts
      const [x, z, f, turn] = c.sign, cv = document.createElement('canvas'); cv.width = 640; cv.height = 256; const k = cv.getContext('2d'); k.fillStyle = '#ffbf2e'; k.fillRect(0, 0, 640, 256); k.strokeStyle = '#13294b'; k.lineWidth = 14; k.strokeRect(14, 14, 612, 228); k.fillStyle = '#13294b';
      k.save(); k.translate(turn < 0 ? 108 : 532, 128); k.scale(turn, 1); k.beginPath(); k.moveTo(62, 0); k.lineTo(0, -62); k.lineTo(0, -26); k.lineTo(-58, -26); k.lineTo(-58, 26); k.lineTo(0, 26); k.lineTo(0, 62); k.fill(); k.restore();
      k.font = '900 84px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; const X = turn < 0 ? 398 : 242; k.fillText('SHORT', X, 88); k.fillText('CUT', X, 172);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const S = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.28), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); b.position.y = 2.2; S.add(b);
      const post = new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8).translate(0, 1.45, 0), pm = new THREE.MeshStandardMaterial({ color: '#3a4250', roughness: 0.6 }); for (const s of [-1.35, 1.35]) { const p = new THREE.Mesh(post, pm); p.position.set(s, 0, -0.06); S.add(p); } S.position.set(x, 0, z); S.rotation.y = f; G.add(S);
    }
  }
  open() { this.root.visible = true; for (const p of this.P) p.t = 0; this.place(); }
  close() { this.root.visible = false; }
  place() {
    const Y = this.g.surface; this.P.forEach((p, i) => {
      if (p.y0 === undefined) p.y0 = Y ? Y.height(p.x, p.z) : 0; const t = p.t, u = Math.min(t, 1.4), dx = p.ux * p.v * u * 0.8, dz = p.uz * p.v * u * 0.8, y = t > 0 ? Math.max(0.05, HIGH - 0.1 + 3.4 * u - 5.5 * u * u) : HIGH - 0.1, r = t > 0 ? u * 7 * p.side : 0;
      _q.setFromEuler(_e.set(t > 0 && u >= 0.95 ? 1.57 : r, Math.PI - p.f + (t > 0 ? u * 1.5 * p.side : 0), r * 0.3)); _m.compose(_p.set(p.x + dx, p.y0 + y, p.z + dz), _q, _s.set(p.w * 2, 1, 1)); this.bars.setMatrixAt(i, _m); _q.setFromEuler(_e.set(0, Math.PI - p.f, 0));
      for (const s of [-1, 1]) { _m.compose(_p.set(p.x - p.uz * s * (p.w - 0.25), p.y0 + (HIGH - 0.02) / 2, p.z + p.ux * s * (p.w - 0.25)), _q, _s.set(1, 1, 1)); this.legs.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), _m); }
    }); this.bars.instanceMatrix.needsUpdate = this.legs.instanceMatrix.needsUpdate = true;
  }
  // a plank just ahead of you, within d metres?
  ahead(q, f, d) { for (const p of this.P) { if (p.t) continue; const u = (p.x - q.x) * p.ux + (p.z - q.z) * p.uz; if (u > 0 && u < d && Math.sin(f) * p.ux - Math.cos(f) * p.uz > 0.7 && Math.abs((q.x - p.x) * -p.uz + (q.z - p.z) * p.ux) < p.w + 0.5) return p; } return null; }
  // how high another racer is just now, hopping them
  hop(x, z) { for (const p of this.P) { if (p.t) continue; const d = (x - p.x) * p.ux + (z - p.z) * p.uz; if (d > -3.6 && d < 3.6 && Math.abs((x - p.x) * -p.uz + (z - p.z) * p.ux) < p.w + 0.4) return 0.75 * (1 - (d / 3.6) ** 2); } return 0; }
  // from a to b this frame, wheels y above the street: 'over' one, 'hit' one, or nothing
  step(dt, a, b, y, v) {
    let out = null, live = false; for (const p of this.P) {
      if (p.t > 0) { if (p.t < 1.4) { p.t += dt; live = true; } continue; }
      const d0 = (a.x - p.x) * p.ux + (a.z - p.z) * p.uz, d1 = (b.x - p.x) * p.ux + (b.z - p.z) * p.uz; if (d0 * d1 > 0 || d0 === d1 || Math.abs((b.x - p.x) * -p.uz + (b.z - p.z) * p.ux) > p.w + 0.15) continue;
      if (y > CLEAR) out = 'over'; else { out = 'hit'; p.t = 0.001; p.v = v * Math.sign(d1 - d0); p.side = Math.random() < 0.5 ? -1 : 1; live = true; }
    }
    if (live) this.place(); return out;
  }
}
