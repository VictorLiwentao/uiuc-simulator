// Effects for the Illini Suit and the cannon:
//   · puffs: soft billboard smoke and dust in one instanced draw (cannon smoke, the muzzle flash, landing dust, the
//     trail behind a cannon flight), each growing, drifting and fading
//   · rings: flat shockwave rings that race out over the ground on a heavy landing or a cannon shot
//   · splats: little white web blots where a line sticks
//   · speed lines: thin streaks at the edge of the screen when you're really moving
import * as THREE from 'three';

const MAXP = 260;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

function softTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.75)'); g.addColorStop(0.7, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  // a little lumpiness so overlapping puffs read as smoke, not discs
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 16; c.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.08})`; c.beginPath(); c.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 4 + Math.random() * 8, 0, 6.28); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class GadgetFX {
  constructor(game) {
    this.g = game;
    // ---- puffs
    const geo = new THREE.PlaneGeometry(1, 1);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCol', this.aCol);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: softTex() } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: `attribute vec4 aCol; varying vec4 vC; varying vec2 vU;
        void main() { vC = aCol; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vU;
        void main() { vec4 t = texture2D(map, vU); float a = t.a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }`,
    });
    this.puffs = new THREE.InstancedMesh(geo, mat, MAXP); this.puffs.count = 0; this.puffs.frustumCulled = false; this.puffs.renderOrder = 5; this.puffs.name = 'gadget-puffs';
    game.scene.add(this.puffs);
    this.ps = []; this.pool = [];
    // additive glow puffs (muzzle flash, sparks) share the geometry
    const gmat = mat.clone(); gmat.blending = THREE.AdditiveBlending; gmat.uniforms = { map: { value: mat.uniforms.map.value } };
    const ggeo = new THREE.PlaneGeometry(1, 1);
    this.gCol = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4).setUsage(THREE.DynamicDrawUsage); ggeo.setAttribute('aCol', this.gCol);
    this.glow = new THREE.InstancedMesh(ggeo, gmat, MAXP); this.glow.count = 0; this.glow.frustumCulled = false; this.glow.renderOrder = 6; this.glow.name = 'gadget-glow';
    game.scene.add(this.glow);
    // ---- rings
    this.rings = [];
    this.ringGeo = new THREE.RingGeometry(0.82, 1, 48); this.ringGeo.rotateX(-Math.PI / 2);
    // ---- web splats
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const c = sc.getContext('2d');
    c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 12, 0, 6.28); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + Math.random() * 0.3; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.cos(a) * (22 + Math.random() * 8), 32 + Math.sin(a) * (22 + Math.random() * 8)); c.stroke(); }
    this.splatMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
    this.splatGeo = new THREE.PlaneGeometry(0.9, 0.9);
    this.splats = [];
    // ---- speed lines (a canvas over the game, drawn only while fast)
    const cv = this.lines = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s';
    document.body.appendChild(cv); this.lc = cv.getContext('2d'); this.linesK = 0; this.streaks = [];
    for (let i = 0; i < 46; i++) this.streaks.push({ a: Math.random() * 6.283, r: 0.55 + Math.random() * 0.45, l: 0.08 + Math.random() * 0.2, s: 0.6 + Math.random() * 0.8, w: 0.6 + Math.random() * 1.4 });
  }
  // ---------------------------------------------------------------- puffs
  // kind: smoke | dust | flash | spark | trail
  puff(kind, x, y, z, o = {}) {
    if (this.ps.length >= MAXP * 1.8) return;
    const p = this.pool.pop() || { p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color() };
    p.kind = kind; p.glow = kind === 'flash' || kind === 'spark';
    p.p.set(x, y, z); p.v.set(o.vx || 0, o.vy || 0, o.vz || 0);
    const sp = o.speed ?? (kind === 'dust' ? 3 : kind === 'smoke' ? 1.5 : kind === 'spark' ? 6 : 0);
    if (sp) { const a = Math.random() * 6.283, e = (o.up ?? 0.3) + (Math.random() - 0.5) * (o.spread ?? 0.8); p.v.x += Math.cos(a) * Math.cos(e) * sp * (0.5 + Math.random() * 0.5); p.v.y += Math.sin(e) * sp * (0.5 + Math.random() * 0.5); p.v.z += Math.sin(a) * Math.cos(e) * sp * (0.5 + Math.random() * 0.5); }
    p.life = p.max = (o.life ?? (kind === 'smoke' ? 2.4 : kind === 'dust' ? 1.3 : kind === 'trail' ? 1.1 : kind === 'flash' ? 0.16 : 0.5)) * (0.75 + Math.random() * 0.5);
    p.s0 = (o.size ?? (kind === 'smoke' ? 1.6 : kind === 'dust' ? 1.1 : kind === 'trail' ? 0.7 : kind === 'flash' ? 4 : 0.25)) * (0.7 + Math.random() * 0.6);
    p.grow = o.grow ?? (kind === 'smoke' ? 2.4 : kind === 'dust' ? 1.8 : kind === 'trail' ? 2.2 : kind === 'flash' ? 0.4 : -0.6);
    p.drag = o.drag ?? (kind === 'spark' ? 1.2 : 2.2); p.rise = o.rise ?? (kind === 'smoke' ? 0.9 : kind === 'trail' ? 0.3 : kind === 'spark' ? -9 : kind === 'dust' ? -0.6 : 0);
    p.a0 = o.alpha ?? (kind === 'smoke' ? 0.55 : kind === 'dust' ? 0.5 : kind === 'trail' ? 0.45 : 1);
    p.c.set(o.color || (kind === 'smoke' ? '#e8e4dc' : kind === 'dust' ? '#c9b89a' : kind === 'trail' ? '#f4f1ea' : kind === 'flash' ? '#ffcf7a' : '#ffd890'));
    this.ps.push(p);
  }
  burst(kind, x, y, z, n, o) { for (let i = 0; i < n; i++) this.puff(kind, x, y, z, o); }
  // a dust ring kicked out over the ground (a landing), r: how hard
  dust(x, y, z, k = 1, color) {
    const n = Math.round(10 + k * 18);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.3, s = (3.5 + Math.random() * 3.5) * (0.6 + k * 0.7); this.puff('dust', x + Math.cos(a) * 0.4, y + 0.15, z + Math.sin(a) * 0.4, { vx: Math.cos(a) * s, vy: 0.2 + Math.random() * 0.6, vz: Math.sin(a) * s, speed: 0, size: 0.6 + k * 0.3, alpha: 0.34, life: 0.9, color }); }   // (low and thin: the landing itself is what one looks at)
    if (k > 0.6) this.ring(x, y + 0.06, z, 3 + k * 6, 0.45, '#fff2d8');
  }
  // ---------------------------------------------------------------- rings
  ring(x, y, z, r1 = 8, life = 0.5, color = '#ffffff') {
    const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }));
    m.position.set(x, y, z); m.scale.setScalar(0.3); m.renderOrder = 5; this.g.scene.add(m);
    this.rings.push({ m, t: 0, life, r1 });
  }
  // ---------------------------------------------------------------- web splats
  splat(p, n) {
    let s = this.splats.length >= 10 ? this.splats.shift() : null;
    if (!s) { s = { m: new THREE.Mesh(this.splatGeo, this.splatMat.clone()) }; this.g.scene.add(s.m); s.m.renderOrder = 4; }
    s.m.position.copy(p).addScaledVector(n, 0.04);
    _q.setFromUnitVectors(_z, n); s.m.quaternion.copy(_q); s.m.rotateZ(Math.random() * 6.28);
    s.m.scale.setScalar(0.5 + Math.random() * 0.3); s.m.material.opacity = 1; s.m.visible = true; s.t = 0;
    this.splats.push(s);
  }
  // ---------------------------------------------------------------- per frame
  update(dt, speedK = 0) {
    const cam = this.g.camera;
    let n = 0, ng = 0; const C = this.aCol.array, G = this.gCol.array;
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i]; p.life -= dt;
      if (p.life <= 0) { this.ps[i] = this.ps[this.ps.length - 1]; this.ps.pop(); this.pool.push(p); continue; }
      p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.v.y += p.rise * dt;
      p.p.addScaledVector(p.v, dt);
      if (p.p.y < 0.05 && p.kind !== 'smoke') { p.p.y = 0.05; p.v.y = 0; }
      const u = 1 - p.life / p.max, s = Math.max(0.02, p.s0 * (1 + p.grow * u));
      const a = p.a0 * (p.kind === 'flash' ? 1 - u : Math.min(1, u * 8) * Math.pow(1 - u, 1.4));
      _s.set(s, s, s); _m.compose(p.p, cam.quaternion, _s);
      if (p.glow) { if (ng >= MAXP) continue; this.glow.setMatrixAt(ng, _m); G[ng * 4] = p.c.r * 1.6; G[ng * 4 + 1] = p.c.g * 1.6; G[ng * 4 + 2] = p.c.b * 1.6; G[ng * 4 + 3] = a; ng++; }
      else { if (n >= MAXP) continue; this.puffs.setMatrixAt(n, _m); C[n * 4] = p.c.r; C[n * 4 + 1] = p.c.g; C[n * 4 + 2] = p.c.b; C[n * 4 + 3] = a; n++; }
    }
    this.puffs.count = n; this.glow.count = ng;
    if (n) { this.puffs.instanceMatrix.needsUpdate = true; this.aCol.needsUpdate = true; }
    if (ng) { this.glow.instanceMatrix.needsUpdate = true; this.gCol.needsUpdate = true; }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const u = r.t / r.life;
      if (u >= 1) { this.g.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); continue; }
      r.m.scale.setScalar(0.3 + (r.r1 - 0.3) * (1 - Math.pow(1 - u, 3))); r.m.material.opacity = 0.6 * (1 - u);
    }
    for (const s of this.splats) if (s.m.visible) { s.t += dt; if (s.t > 6) { s.m.material.opacity = Math.max(0, 1 - (s.t - 6) / 1.5); if (s.t > 7.5) s.m.visible = false; } }
    this.drawLines(dt, speedK);
  }
  drawLines(dt, k) {
    this.linesK += (k - this.linesK) * Math.min(1, dt * 5);
    const on = this.linesK > 0.03, cv = this.lines;
    if (on !== this.linesOn) { this.linesOn = on; cv.style.opacity = on ? '1' : '0'; if (!on) { this.lc.clearRect(0, 0, cv.width, cv.height); return; } }
    if (!on) return;
    const W = Math.round(innerWidth / 2), H = Math.round(innerHeight / 2);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = this.lc; c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
    c.lineCap = 'round';
    for (const s of this.streaks) {
      s.r -= dt * s.s * (0.6 + this.linesK * 1.4) * 0.6; if (s.r < 0.5) { s.r = 0.95 + Math.random() * 0.1; s.a = Math.random() * 6.283; }
      const r0 = s.r * R, r1 = (s.r + s.l * (0.5 + this.linesK)) * R, ca = Math.cos(s.a), sa = Math.sin(s.a);
      c.strokeStyle = `rgba(255,255,255,${(0.1 + 0.32 * this.linesK) * Math.min(1, (s.r - 0.5) * 4)})`; c.lineWidth = s.w * (0.7 + this.linesK);
      c.beginPath(); c.moveTo(cx + ca * r0, cy + sa * r0); c.lineTo(cx + ca * r1, cy + sa * r1); c.stroke();
    }
  }
}
