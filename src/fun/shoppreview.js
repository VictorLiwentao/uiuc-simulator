// The shop's live 3D preview: a small second renderer (created when the menu opens on the Shop, released when it
// closes) that draws your own board, bike or head in a little studio. It borrows the real objects for the length of a
// render (the game is paused behind the menu), so what you see is exactly what you'll ride. It also renders the card
// thumbnails, a few per frame, into a small cache of images.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TU } from '../terrain.js';
import { animateBoard, makeGlowDisc } from '../player.js';
import { TrailFX } from './trails.js';

export const RARITY_HEX = { common: '#9fb3c8', rare: '#3d9bff', epic: '#b45cff', legendary: '#ffae1a' };
const TW = 256, TH = 160;
// how far above the head centre each hat reaches (metres, before the hair fit)
const HAT_TOP = { cloud: 0.44, halo: 0.22, boppers: 0.34, cone: 0.42, beanie: 0.26, gradcap: 0.19, crown: 0.24, squirrel: 0.36, lucky: 0.17, ears: 0.21 };

function backdrop() {
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#24395e'); g.addColorStop(0.55, '#121e36'); g.addColorStop(1, '#070c18');
  c.fillStyle = g; c.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function radial(stops) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); return t;
}

export class ShopPreview {
  constructor(shop) {
    this.shop = shop; this.r = null; this.spin = 0; this.drag = null; this.idleT = 0; this.t = 0;
    this.thumbs = new Map(); this.queue = [];
    this.canvas = document.createElement('canvas'); this.canvas.className = 'sh-cv';
    this.rebind();
    this._e = new THREE.Vector3(); this._d = new THREE.Vector3(); this._hp = new THREE.Vector3(); this._fw = new THREE.Vector3(); this._dt = 1 / 60;
    this.tmp = document.createElement('canvas'); this.tmp.width = TW; this.tmp.height = TH; this.tctx = this.tmp.getContext('2d');
  }
  // ------------------------------------------------------------------ setup / teardown
  init() {
    if (this.r) return true;
    try {
      const r = this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'low-power' });
      r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setPixelRatio(1);
    } catch (e) { this.r = null; this.failed = true; return false; }
    const s = this.scene = new THREE.Scene();
    s.background = backdrop();
    const pm = new THREE.PMREMGenerator(this.r); this.envRT = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose();
    s.environment = this.envRT.texture; s.environmentIntensity = 0.75;
    this.hemi = new THREE.HemisphereLight('#cfe0ff', '#3a2c22', 1.1); s.add(this.hemi);
    this.key = new THREE.DirectionalLight('#fff1e0', 2.6); this.key.position.set(2.5, 4, 3); s.add(this.key);
    this.rim = new THREE.DirectionalLight('#7ab8ff', 1.8); this.rim.position.set(-3, 2.2, -3); s.add(this.rim);
    // the stage: a soft contact shadow and a thin ring in the rarity colour
    this.floor = new THREE.Group(); s.add(this.floor);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,0.55)'], [0.5, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; this.floor.add(sh);
    this.ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.09, 96), this.ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; this.floor.add(ring);
    this.ringGlowM = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,255,255,0)'], [0.78, 'rgba(255,255,255,0)'], [0.84, 'rgba(255,255,255,0.5)'], [0.9, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const rg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), this.ringGlowM); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.003; this.floor.add(rg);
    this.glowDisc = makeGlowDisc(); this.glowDisc.material = this.glowDisc.material.clone(); s.add(this.glowDisc);
    this.holder = new THREE.Group(); s.add(this.holder);
    this.cam = new THREE.PerspectiveCamera(32, 1.6, 0.05, 60);
    this.tcam = new THREE.PerspectiveCamera(32, TW / TH, 0.05, 60);
    this.trail = new TrailFX(s);
    this.w = this.h = 0;
    return true;
  }
  dispose() {
    if (!this.r) return;
    this.trail.dispose(); this.envRT.dispose();
    this.r.dispose(); this.r.forceContextLoss(); this.r = null;
    // a fresh canvas next time (a lost context can't be revived on the old one)
    const old = this.canvas, nc = old.cloneNode();
    this.canvas = nc; this.rebind();
    if (old.parentNode) old.parentNode.replaceChild(nc, old);
  }
  rebind() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, s: this.spin }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (this.drag) { this.spin = this.drag.s + (e.clientX - this.drag.x) * 0.012; this.idleT = 0; } });
    const up = () => { this.drag = null; this.idleT = 0; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  // ------------------------------------------------------------------ borrowing the player's things
  borrow(obj) {
    const b = { obj, parent: obj.parent, p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone(), v: obj.visible };
    this.holder.add(obj); obj.visible = true; return b;
  }
  giveBack(b) {
    if (!b) return; const o = b.obj;
    if (b.parent) b.parent.add(o); else if (o.parent) o.parent.remove(o);
    o.position.copy(b.p); o.quaternion.copy(b.q); o.scale.copy(b.s); o.visible = b.v;
  }
  // ------------------------------------------------------------------ per frame (only while the Shop tab is showing)
  frame(dt, cat, item) {
    if (!this.canvas.isConnected) return;
    if (!this.init()) return;
    const cv = this.canvas, w = Math.max(TW, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.max(TH, Math.round(cv.clientHeight * Math.min(2, devicePixelRatio || 1)));
    if (!cv.clientWidth) return;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.r.setSize(w, h, false); }
    this.t += dt; this.idleT += dt; this._dt = Math.min(0.05, dt);
    if (!this.drag && this.idleT > 1.5) this.spin += dt * 0.45;
    const S = this.shop, P = S.g.player, kTerrain = TU.uTerrainK.value;
    TU.uTerrainK.value = 0;
    let lent = null;
    try {
      // thumbnails first (into the corner of the canvas, copied out), then the big view over them
      let budget = 2;
      while (budget-- > 0 && this.queue.length) {
        const id = this.queue.shift(), it = S.item(id); if (!it || this.thumbs.has(id)) continue;
        lent = this.stage(it.cat, P, lent);
        S.tryLook(it.cat, id);
        this.pose(it.cat, it, P, this.tcam, 0.55, true);
        const r = this.r; r.setScissorTest(true); r.setScissor(0, 0, TW, TH); r.setViewport(0, 0, TW, TH);
        r.render(this.scene, this.tcam);
        r.setScissorTest(false);
        this.tctx.clearRect(0, 0, TW, TH); this.tctx.drawImage(cv, 0, h - TH, TW, TH, 0, 0, TW, TH);
        this.thumbs.set(id, this.tmp.toDataURL('image/webp', 0.86));
        S.thumbReady(id, this.thumbs.get(id));
      }
      if (this.trailReset) { this.trail.clear(); this.trailReset = false; }
      lent = this.stage(cat, P, lent);
      S.tryLook(cat, item.id);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      this.pose(cat, item, P, this.cam, this.spin, false);
      this.r.setViewport(0, 0, w, h); this.r.render(this.scene, this.cam);
    } finally {
      this.giveBack(lent && lent.b);
      TU.uTerrainK.value = kTerrain;
    }
  }
  // put the right thing on the stage (board, bike or the player) and light it for the category
  stage(cat, P, lent) {
    const want = cat === 'bike' ? P.bike : cat === 'hat' ? P.char.root : P.board;
    if (lent && lent.obj === want) return lent;
    if (lent) this.giveBack(lent.b);
    return { obj: want, b: this.borrow(want) };
  }
  // place the object and the camera; thumb: a fixed three-quarter view and a short trail run
  pose(cat, it, P, cam, spin, thumb) {
    const t = this.t, S = this.shop, dark = cat === 'glow' || cat === 'trail';
    this.hemi.intensity = dark ? 0.35 : 1.1; this.key.intensity = dark ? 0.9 : 2.6; this.rim.intensity = dark ? 1.0 : 1.8;
    this.scene.environmentIntensity = dark ? 0.35 : 0.75;
    this.glowDisc.visible = cat === 'glow' || cat === 'deck' || cat === 'trail';
    this.trail.solid.visible = this.trail.glow.visible = cat === 'trail'; if (cat !== 'trail') this.trail.rib.visible = false;
    this.ringM.color.set(RARITY_HEX[it.r] || '#ffffff'); this.ringGlowM.color.set(RARITY_HEX[it.r] || '#ffffff');
    this.floor.visible = cat !== 'hat';
    if (cat === 'deck' || cat === 'glow' || cat === 'trail') {
      const B = P.board; B.position.set(0, 0, 0); B.quaternion.identity(); B.scale.setScalar(1);
      const hov = 0.5 + (thumb ? 0 : Math.sin(t * 1.8) * 0.03);
      if (cat === 'trail') {
        // fly a loop through the studio; the trail streams behind
        const R = 0.8, a = thumb ? 0.6 : t * 1.25 + spin * 0.2;
        B.position.set(Math.sin(a) * R, hov, Math.cos(a) * R); B.rotation.set(0, a + Math.PI / 2, -0.25);
        animateBoard(B, t, { speed01: 0.8, alt: hov });
        S.glowOn(B, null, t);
        B.updateMatrixWorld(true);
        const tr = this.trail; tr.setKind(it.id === 'none' ? null : it.id); tr.floor = 0;
        if (thumb) {
          tr.clear(); cam.position.set(0, 2.2, 3.5); cam.lookAt(0, 0.3, 0); cam.updateMatrixWorld();
          for (let i = 0; i < 40; i++) { const a2 = a - (40 - i) * 0.035; this._e.set(Math.sin(a2) * R, hov, Math.cos(a2) * R); this._d.set(Math.cos(a2), 0, -Math.sin(a2)); this._e.addScaledVector(this._d, -0.66); tr.emit(1 / 30, this._e, this._d, 0.9, S.glowC); tr.update(1 / 30, cam); }
        } else {
          { const k = Math.max(1, 1.45 / cam.aspect); cam.position.set(0, 2.0 * k, 3.5 * k); cam.lookAt(0, 0.35, 0); cam.updateMatrixWorld(); }
          const e = this._e.set(0, 0.02, -0.66).applyMatrix4(B.matrixWorld), d = this._d.set(Math.cos(a), 0, -Math.sin(a));
          tr.emit(this._dt, e, d, 0.85, S.glowC); tr.update(this._dt, cam);
        }
        this.glowDisc.position.set(B.position.x, 0.01, B.position.z); this.glowDisc.scale.setScalar(1.4);
        this.glowDisc.material.color.copy(S.glowC); this.glowDisc.material.opacity = 0.5;
        if (thumb) this.trailReset = true;
        return;
      }
      B.position.y = hov;
      B.rotation.set(cat === 'glow' ? 0.0 : 0.12, (thumb ? 0.75 : 0.6 + spin), 0);
      if (cat === 'deck' && !thumb) B.rotation.x = 0.1 + Math.sin(t * 0.6) * 0.08;
      animateBoard(B, t, { speed01: cat === 'glow' ? 0.7 : 0.3, alt: hov });
      const u0 = B.userData;
      S.glowOn(B, null, t);
      this.glowDisc.position.set(0, 0.01, 0); this.glowDisc.scale.setScalar(1.6);
      this.glowDisc.material.color.copy(S.glowC); this.glowDisc.material.opacity = cat === 'glow' ? 0.85 : 0.45;
      if (cat === 'deck') u0.beamM.opacity *= 0.3;
      const far = (thumb ? 1.22 : 1.12) * Math.max(1, 1.45 / cam.aspect);
      if (cat === 'glow') { cam.position.set(0, 0.7 * far, 2.6 * far); cam.lookAt(0, 0.36, 0); }
      else { cam.position.set(0, 1.45 * far, 1.95 * far); cam.lookAt(0, 0.42, 0); }
      cam.updateMatrixWorld();
      return;
    }
    if (cat === 'bike') {
      const K = P.bike; K.position.set(0, 0, 0); K.rotation.set(0, (thumb ? -0.9 : -0.9 + spin), 0); K.scale.setScalar(1); this.holder.updateMatrixWorld(true);
      S.paintTick(K, t);
      cam.position.set(0, 1.05, 2.75); cam.lookAt(0, 0.55, 0); cam.updateMatrixWorld();
      return;
    }
    // hat: the player's head turning slowly in front of the camera, framed to fit the hat's height
    const R = P.char.root, base = thumb ? 0.4 : 0.3; R.position.set(0, 0, 0); R.rotation.set(0, base + (thumb ? 0 : Math.sin(spin) * 0.55), 0);
    this.holder.updateMatrixWorld(true);
    const hp = this._hp, fw = this._fw; P.char.head.getWorldPosition(hp); fw.set(Math.sin(base), 0, Math.cos(base));
    const fs = (P.char.hatFit && P.char.hatFit.s) || 1;
    const hi = (HAT_TOP[it.id] ?? 0.24) * fs + ((P.char.hatFit && P.char.hatFit.y) || 0), lo = -0.21, mid = (hi + lo) / 2;
    const vf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), hf = vf * cam.aspect;
    const d = Math.max((hi - lo) / 2 / vf, 0.2 / hf) * 1.12;
    cam.position.set(hp.x + fw.x * d, hp.y + mid + 0.04, hp.z + fw.z * d); cam.lookAt(hp.x, hp.y + mid, hp.z); cam.updateMatrixWorld();
  }
}
