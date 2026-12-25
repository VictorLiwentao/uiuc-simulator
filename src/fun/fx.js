// 3D effects for the fun layer: a pooled particle system (confetti, sparkles, leaves, notes, bubbles) in two
// instanced draw calls, floating "!" / "?" quest markers, and small helpers for glowing pickups.
import * as THREE from 'three';

const MAX = 320, MARKS = 1;   // (MARKS: the camera layer the floating badges are on, so that all of them can go at once: quiet())
const _o = new THREE.Object3D(), _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

function spriteTex(draw, w = 128, h = 128) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a soft round sparkle with a four-point star
function sparkTex() {
  return spriteTex((c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.8)'); g.addColorStop(0.45, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2 + 5, w / 2 - 5); c.lineTo(w, w / 2); c.lineTo(w / 2 + 5, w / 2 + 5); c.lineTo(w / 2, w); c.lineTo(w / 2 - 5, w / 2 + 5); c.lineTo(0, w / 2); c.lineTo(w / 2 - 5, w / 2 - 5); c.closePath(); c.fill();
  }, 64, 64);
}

export class FX {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    // tumbling solid bits (confetti, leaves, notes): unlit so they read at night too
    const quad = new THREE.PlaneGeometry(1, 1);
    this.solid = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false }), MAX);
    this.glow = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), MAX);
    for (const m of [this.solid, this.glow]) { m.count = 0; m.frustumCulled = false; m.name = 'fun-fx'; m.setColorAt(0, _c.set('#fff')); m.renderOrder = 4; g.scene.add(m); }
    this.ps = []; this.pool = [];
    this.v = new THREE.Vector3();
    // marker textures (painted behind the title: ★ sends a browser looking through its fonts, a sixth of a second on a phone)
    const later = (draw) => { let paint; const t = spriteTex((c, w, h) => { paint = () => draw(c, w, h); }); g.chores.add(function* () { yield; paint(); t.needsUpdate = true; }); return t; };
    this.tex = {
      '!': later((c, w, h) => badge(c, w, h, '!', '#ffcf5a', '#7a3d00')),
      '?': later((c, w, h) => badge(c, w, h, '?', '#e8f0ff', '#13294b')),
      '★': later((c, w, h) => badge(c, w, h, '★', '#ffcf5a', '#7a3d00', 70)),
      '♪': later((c, w, h) => badge(c, w, h, '♪', '#ffcf5a', '#7a3d00', 76)),
    };
  }
  // kind: confetti | spark | leaf | note | bubble | star
  emit(kind, x, y, z, o = {}) {
    if (this.ps.length >= MAX * 1.9) return;
    const p = this.pool.pop() || { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), c: new THREE.Color() };
    const sp = o.speed ?? 3;
    p.kind = kind; p.glow = kind === 'spark' || kind === 'star' || kind === 'bubble';
    p.p.set(x, y, z);
    const a = Math.random() * Math.PI * 2, el = (o.up ?? 0.6) + (Math.random() - 0.5) * (o.spread ?? 1);
    p.v.set(Math.cos(a) * Math.cos(el) * sp * (0.4 + Math.random() * 0.6), Math.sin(el) * sp * (0.5 + Math.random() * 0.8), Math.sin(a) * Math.cos(el) * sp * (0.4 + Math.random() * 0.6));
    if (o.vel) p.v.add(o.vel);
    p.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); p.w.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    p.life = p.max = o.life ?? (kind === 'confetti' ? 3.5 : kind === 'leaf' ? 2.6 : 1.1) * (0.7 + Math.random() * 0.6);
    p.size = (o.size ?? (kind === 'confetti' ? 0.16 : kind === 'leaf' ? 0.2 : kind === 'note' ? 0.28 : 0.4)) * (0.7 + Math.random() * 0.6);
    p.grav = o.grav ?? (kind === 'confetti' ? 3.2 : kind === 'leaf' ? 1.6 : kind === 'spark' || kind === 'star' ? -0.4 : kind === 'bubble' ? -1.2 : 0.5);
    p.drag = o.drag ?? (kind === 'confetti' || kind === 'leaf' ? 1.6 : 1.2);
    const cols = o.colors || (kind === 'confetti' ? ['#ff5f05', '#13294b', '#f4ead8', '#ffcf5a', '#7dd6ff', '#ff7aa8'] : kind === 'leaf' ? ['#c8642a', '#d8a03a', '#a8401e', '#e0b84a'] : kind === 'note' ? ['#ffcf5a', '#ffe7a8'] : kind === 'bubble' ? ['#9fe8ff', '#d8f6ff'] : ['#ffe2a0', '#fff4cc', '#ffcf5a']);
    p.c.set(o.color || cols[Math.floor(Math.random() * cols.length)]);
    this.ps.push(p);
  }
  burst(kind, x, y, z, n = 40, o = {}) { for (let i = 0; i < n; i++) this.emit(kind, x, y, z, o); }
  confetti(x, y, z, n = 120) { this.burst('confetti', x, y, z, n, { speed: 7, up: 1.1, spread: 0.9 }); this.burst('spark', x, y, z, 30, { speed: 5, up: 0.8 }); }
  update(dt) {
    let s = 0, gl = 0; const S = this.solid, G = this.glow, cam = this.g.camera;
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i]; p.life -= dt;
      if (p.life <= 0) { this.ps[i] = this.ps[this.ps.length - 1]; this.ps.pop(); this.pool.push(p); continue; }
      p.v.y -= p.grav * dt; p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      if (p.kind === 'confetti' || p.kind === 'leaf') { p.v.x += Math.sin(p.r.x * 3 + p.life * 4) * dt * 1.5; } // flutter
      p.p.addScaledVector(p.v, dt);
      if (p.p.y < 0.02) { p.p.y = 0.02; p.v.set(0, 0, 0); p.w.multiplyScalar(0.9); }
      const k = Math.min(1, p.life / Math.min(0.5, p.max * 0.4));
      if (p.glow) {
        if (gl >= MAX) continue;
        _o.position.copy(p.p); _o.quaternion.copy(cam.quaternion); _o.scale.setScalar(p.size * (0.4 + 0.6 * k) * (p.kind === 'star' ? 1.5 : 1)); _o.updateMatrix();
        G.setMatrixAt(gl, _o.matrix); _c.copy(p.c).multiplyScalar(k * (p.kind === 'bubble' ? 0.6 : 1.2)); G.setColorAt(gl, _c); gl++;
      } else {
        if (s >= MAX) continue;
        p.r.addScaledVector(p.w, dt);
        _o.position.copy(p.p); _o.rotation.set(p.r.x, p.r.y, p.r.z); _o.scale.set(p.size * (p.kind === 'confetti' ? 0.6 : 1), p.size, 1).multiplyScalar(k); _o.updateMatrix();
        S.setMatrixAt(s, _o.matrix); S.setColorAt(s, p.c); s++;
      }
    }
    S.count = s; G.count = gl;
    if (s) { S.instanceMatrix.needsUpdate = true; S.instanceColor.needsUpdate = true; }
    if (gl) { G.instanceMatrix.needsUpdate = true; G.instanceColor.needsUpdate = true; }
  }
  quiet(on) { if (on !== this.hush) { this.hush = on; this.g.camera.layers[on ? 'disable' : 'enable'](MARKS); } }
  // a floating quest marker; sizeAttenuation off keeps it readable from across the quad: the further away, the bigger it
  // is in the world. So it stands on its spot (the badge's lower edge, not its middle): put it just over a head or a
  // thing, and it is whole from any distance and from the air, and still hidden by what stands in front of it
  marker(kind = '!', size = 0.055) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex[kind], transparent: true, depthWrite: false, toneMapped: false, fog: false, sizeAttenuation: false }));
    m.scale.set(size, size, 1); m.center.set(0.5, 0.06); m.renderOrder = 7; m.name = 'fun-marker'; m.layers.set(MARKS); if (!this.hush) this.g.camera.layers.enable(MARKS);
    m.setKind = (k) => { if (m.kind !== k) { m.kind = k; m.material.map = this.tex[k]; m.material.needsUpdate = true; } };
    m.kind = kind;
    return m;
  }
}

function badge(c, w, h, ch, fill, dark, fs = 84) {
  const r = w * 0.42;
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
  c.fillStyle = '#0d1a30'; c.beginPath(); c.arc(w / 2, h / 2, r, 0, Math.PI * 2); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = 7; c.strokeStyle = fill; c.stroke();
  c.font = `900 ${fs}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = fill; c.fillText(ch, w / 2, h / 2 + 4);
  void dark;
}

// Shared tiny meshes for quest items and pickups (built once, reused)
export function glowMat(color, k = 2.2) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }); }
