// Shop hats, built from primitives on the head group (origin at the head centre, top of the skull at y ~0.124, face
// toward +z). Hats that move (propellers, halos, the squirrel, the storm cloud ...) animate themselves from the clock in
// onBeforeRender, so they move wherever they are drawn: on you, on other players and in the shop preview. Every
// animated value is a pure function of time (no state), so drawing twice in a frame changes nothing.
import * as THREE from 'three';
import { fogify } from '../env.js';

const M = (c, o = {}) => fogify(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }));
const B = (c, k = 1, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const now = () => performance.now() / 1000;
// run fn(t) whenever this hat is drawn (hung on one always-visible mesh)
function animate(g, host, fn) { host.onBeforeRender = () => fn(now()); g.userData.anim = fn; }

let _glowTex = null;
function glowTex() {
  if (_glowTex) return _glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); _glowTex = new THREE.CanvasTexture(cv); _glowTex.userData.shared = true; return _glowTex;
}
function star(r1, r0, depth) {
  const s = new THREE.Shape(); for (let k = 0; k <= 10; k++) { const r = k % 2 ? r0 : r1, a = k / 10 * Math.PI * 2 + Math.PI / 2; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r0 * 0.15, bevelSegments: 2 }); g.center(); return g;
}

const HATS = {
  beanie(g) {     // four-panel beanie with a three-blade propeller
    for (let k = 0; k < 4; k++) g.add(mesh(new THREE.SphereGeometry(0.128, 12, 10, k * Math.PI / 2, Math.PI / 2, 0, Math.PI * 0.5), M(k % 2 ? '#13294b' : '#ff5f05', { roughness: 0.85 }), 0, 0.02, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.131, 0.133, 0.034, 28), M('#f4ead8', { roughness: 0.85 }), 0, 0.022, 0));
    g.add(mesh(new THREE.SphereGeometry(0.016, 10, 8), M('#ffcf5a'), 0, 0.148, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), M('#c8ccd2', { metalness: 0.8, roughness: 0.3 }), 0, 0.175, 0));
    const prop = new THREE.Group(); prop.position.y = 0.207; g.add(prop);
    const hub = mesh(new THREE.SphereGeometry(0.014, 10, 8), M('#ff5f05', { roughness: 0.4 })); prop.add(hub);
    const bl = new THREE.BoxGeometry(0.085, 0.004, 0.03); bl.translate(0.05, 0, 0);
    ['#ffcf5a', '#38d6ff', '#ff5c9d'].forEach((c, i) => { const b = mesh(bl, M(c, { roughness: 0.4 })); b.rotation.x = 0.3; const w = new THREE.Group(); w.rotation.y = i * Math.PI * 2 / 3; w.add(b); prop.add(w); });
    animate(g, hub, (t) => { prop.rotation.y = t * 13; });
  },
  gradcap(g) {
    g.add(mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.07, 24), M('#13294b'), 0, 0.07, 0));
    const board = mesh(new THREE.BoxGeometry(0.32, 0.014, 0.32), M('#13294b', { roughness: 0.5 }), 0, 0.11, 0); board.rotation.y = Math.PI / 4; g.add(board);
    g.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), M('#ffcf5a', { metalness: 0.6, roughness: 0.3 }), 0, 0.12, 0));
    const tas = new THREE.Group(); tas.position.set(0, 0.12, 0); g.add(tas);
    const cord = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 4), M('#ffcf5a')); cord.rotation.z = Math.PI / 2; cord.position.x = 0.08; tas.add(cord);
    const hang = new THREE.Group(); hang.position.x = 0.16; tas.add(hang);
    const fr = mesh(new THREE.CylinderGeometry(0.012, 0.004, 0.08, 8), M('#ffcf5a', { roughness: 0.9 }), 0, -0.045, 0); hang.add(fr);
    animate(g, board, (t) => { hang.rotation.z = Math.sin(t * 2.3) * 0.18; hang.rotation.x = Math.sin(t * 1.7) * 0.15; });
  },
  ears(g) {
    g.add(mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 24, Math.PI), M('#2a2a2e'), 0, 0.01, 0));
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.075, 0.125, 0); e.rotation.z = -s * 0.28; g.add(e);
      e.add(mesh(new THREE.ConeGeometry(0.042, 0.1, 10), M('#9a643c', { roughness: 0.95 }), 0, 0, 0));
      e.add(mesh(new THREE.ConeGeometry(0.024, 0.065, 8), M('#e6b88c', { roughness: 0.95 }), 0, -0.006, 0.02));
      e.add(mesh(new THREE.ConeGeometry(0.012, 0.04, 6), M('#5a3a22', { roughness: 1 }), 0, 0.062, 0));
    }
  },
  cone(g) {
    g.add(mesh(new THREE.ConeGeometry(0.11, 0.3, 20), M('#ff6a10', { roughness: 0.45 }), 0, 0.25, 0));
    for (const [y, r0, r1] of [[0.3, 0.06, 0.068], [0.22, 0.087, 0.095]]) g.add(mesh(new THREE.CylinderGeometry(r0, r1, 0.035, 20), M('#f4f4f0', { emissive: '#3a3a38', roughness: 0.25 }), 0, y, 0));
    g.add(mesh(new THREE.BoxGeometry(0.25, 0.025, 0.25), M('#e85a08', { roughness: 0.5 }), 0, 0.1, 0));
  },
  lucky(g) {
    const d = new THREE.Group(); d.position.y = 0.135; d.rotation.z = 0.12; g.add(d);
    const disc = mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.024, 32), M('#ff5f05', { roughness: 0.35 })); d.add(disc);
    d.add(rot(mesh(new THREE.TorusGeometry(0.158, 0.008, 6, 40), M('#ffcf5a', { roughness: 0.3, metalness: 0.4 }), 0, 0.012, 0), Math.PI / 2));
    const st = mesh(star(0.06, 0.026, 0.004), M('#ffcf5a', { roughness: 0.3, metalness: 0.4 }), 0, 0.014, 0); st.rotation.x = -Math.PI / 2; d.add(st);
    animate(g, disc, (t) => { d.rotation.y = t * 0.8; });
  },
  crown(g) {
    const gold = M('#ffcf5a', { metalness: 0.95, roughness: 0.22, emissive: '#3a2a00' });
    g.add(mesh(new THREE.CylinderGeometry(0.122, 0.116, 0.065, 32, 1, true), gold, 0, 0.075, 0));
    g.add(rot(mesh(new THREE.TorusGeometry(0.119, 0.008, 6, 40), gold, 0, 0.043, 0), Math.PI / 2));
    const gems = ['#ff3b4a', '#38a8ff', '#3be08a', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, p = mesh(new THREE.ConeGeometry(0.024, 0.075, 4), gold, Math.sin(a) * 0.118, 0.14, Math.cos(a) * 0.118); p.rotation.y = a; g.add(p);
      g.add(mesh(new THREE.SphereGeometry(0.011, 10, 8), gold, Math.sin(a) * 0.118, 0.181, Math.cos(a) * 0.118));
      g.add(mesh(new THREE.OctahedronGeometry(0.014), B(gems[i % 4], 1.4), Math.sin(a) * 0.123, 0.075, Math.cos(a) * 0.123));
    }
  },
  headphones(g) {
    const shell = M('#1b1d22', { roughness: 0.35, metalness: 0.4 }), pad = M('#2c2e34', { roughness: 0.95 });
    g.add(mesh(new THREE.TorusGeometry(0.118, 0.011, 8, 36, Math.PI), M('#d8dce2', { metalness: 0.9, roughness: 0.25 }), 0, 0.0, 0));
    g.add(rot(mesh(new THREE.TorusGeometry(0.112, 0.016, 8, 30, Math.PI * 0.6), pad, 0, 0.0, 0), 0, 0, Math.PI * 0.2));
    const ring = B('#38d6ff', 2.4);
    for (const s of [-1, 1]) {
      const cup = new THREE.Group(); cup.position.set(s * 0.108, -0.012, 0); g.add(cup);
      const c = mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.034, 28), shell); c.rotation.z = Math.PI / 2; cup.add(c);
      const cu = mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 24), pad, -s * 0.016, 0, 0); cu.rotation.y = Math.PI / 2; cup.add(cu);
      const r = mesh(new THREE.TorusGeometry(0.034, 0.004, 6, 32), ring, s * 0.0175, 0, 0); r.rotation.y = Math.PI / 2; cup.add(r);
      const cap = mesh(new THREE.CircleGeometry(0.026, 24), M('#ff5f05', { roughness: 0.3, metalness: 0.3 }), s * 0.0176, 0, 0); cap.rotation.y = s * Math.PI / 2; cup.add(cap);
    }
    const base = ring.color.clone();
    animate(g, g.children[0], (t) => { const b = (t * 2.0) % 1, k = 0.45 + 1.1 * Math.exp(-b * 7); ring.color.copy(base).multiplyScalar(k); });
  },
  halo(g) {
    const h = new THREE.Group(); h.position.y = 0.16; g.add(h);
    const ringM = B('#ffe7a0', 3.2);
    const ring = mesh(new THREE.TorusGeometry(0.1, 0.011, 10, 56), ringM); ring.rotation.x = Math.PI / 2; h.add(ring);
    const glow = mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color('#ffd27a').multiplyScalar(0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    glow.rotation.x = -Math.PI / 2; h.add(glow);
    animate(g, ring, (t) => { h.position.y = 0.16 + Math.sin(t * 2.1) * 0.01; h.rotation.z = Math.sin(t * 0.9) * 0.08; h.rotation.x = Math.cos(t * 0.7) * 0.06; });
  },
  squirrel(g) {   // a squirrel buddy riding on your head, tail flicking, nibbling an acorn
    const fur = M('#8a6a52', { roughness: 1 }), belly = M('#eadcc6', { roughness: 1 }), dark = M('#2a1c14', { roughness: 0.4 }), nutM = M('#c8822e', { roughness: 0.5 }), capM = M('#6b4423', { roughness: 0.9 });
    const sq = new THREE.Group(); sq.position.set(0, 0.112, -0.01); g.add(sq);
    const body = mesh(new THREE.SphereGeometry(0.05, 16, 12), fur, 0, 0.045, 0); body.scale.set(0.85, 1, 0.9); sq.add(body);
    const bel = mesh(new THREE.SphereGeometry(0.04, 14, 10), belly, 0, 0.04, 0.016); bel.scale.set(0.8, 1, 0.7); sq.add(bel);
    for (const s of [-1, 1]) { const hl = mesh(new THREE.SphereGeometry(0.024, 10, 8), fur, s * 0.032, 0.012, 0.012); hl.scale.set(0.8, 0.6, 1.2); sq.add(hl); }
    const head = new THREE.Group(); head.position.set(0, 0.1, 0.012); sq.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.033, 16, 12), fur));
    const snout = mesh(new THREE.SphereGeometry(0.018, 12, 8), belly, 0, -0.008, 0.026); snout.scale.set(1, 0.8, 1); head.add(snout);
    head.add(mesh(new THREE.SphereGeometry(0.005, 6, 4), dark, 0, -0.004, 0.043));
    for (const s of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.0065, 8, 6), dark, s * 0.016, 0.008, 0.026));
      const ear = mesh(new THREE.ConeGeometry(0.011, 0.028, 8), fur, s * 0.018, 0.036, -0.004); ear.rotation.z = -s * 0.3; head.add(ear);
    }
    // paws and the acorn
    const paws = new THREE.Group(); paws.position.set(0, 0.07, 0.04); sq.add(paws);
    for (const s of [-1, 1]) paws.add(mesh(new THREE.SphereGeometry(0.009, 8, 6), fur, s * 0.012, 0, 0));
    paws.add(mesh(new THREE.SphereGeometry(0.011, 10, 8), nutM, 0, 0.004, 0.006));
    paws.add(mesh(new THREE.SphereGeometry(0.0115, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), capM, 0, 0.009, 0.006));
    // the tail: a chain of fluffy balls up behind
    const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.04); sq.add(tail);
    const segs = [];
    for (let i = 0; i < 8; i++) { const s = new THREE.Group(); (i ? segs[i - 1] : tail).add(s); s.position.set(0, i ? 0.026 : 0, i ? -0.004 : 0); const b = mesh(new THREE.SphereGeometry(0.028 - Math.abs(i - 4) * 0.002, 12, 10), fur); b.scale.set(0.9, 1.1, 0.9); s.add(b); segs.push(s); }
    animate(g, body, (t) => {
      for (let i = 0; i < segs.length; i++) segs[i].rotation.x = -0.32 + 0.06 * Math.sin(t * 2.4 - i * 0.6) + (i > 4 ? 0.25 : 0);
      tail.rotation.z = Math.sin(t * 1.3) * 0.12;
      const look = Math.sin(t * 0.5) * Math.sin(t * 0.23), nib = Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 0.8) > 0.4 ? 1 : 0);
      head.rotation.y = look * 0.7; head.rotation.x = 0.1 + nib * 0.18; paws.position.y = 0.07 + nib * 0.006;
    });
  },
  goggles(g) {    // brass flight goggles pushed up on the brow, amber lenses and a leather strap
    const leather = M('#4a2e1c', { roughness: 0.82, side: THREE.DoubleSide }), brass = M('#c99a45', { metalness: 0.9, roughness: 0.26 });
    const glass = fogify(new THREE.MeshStandardMaterial({ color: '#ffb446', metalness: 0.55, roughness: 0.05, emissive: '#ff7a10', emissiveIntensity: 0.22 }));
    const strap = mesh(new THREE.CylinderGeometry(0.108, 0.112, 0.024, 44, 1, true), leather, 0, 0.066, -0.004); strap.rotation.x = 0.3; g.add(strap);
    const rimG = new THREE.CylinderGeometry(0.031, 0.034, 0.026, 28).rotateX(Math.PI / 2), lensG = new THREE.SphereGeometry(0.027, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.32).rotateX(Math.PI / 2), bezG = new THREE.TorusGeometry(0.029, 0.0042, 8, 28);
    for (const s of [-1, 1]) {
      const a = s * 0.37, eye = new THREE.Group();
      eye.rotation.order = 'YXZ'; eye.rotation.set(-0.62, a, 0); eye.position.set(Math.sin(a) * 0.104, 0.088, Math.cos(a) * 0.104);
      eye.add(mesh(rimG, brass, 0, 0, 0.006)); eye.add(mesh(lensG, glass, 0, 0, 0.004)); eye.add(mesh(bezG, brass, 0, 0, 0.019));
      g.add(eye);
    }
    const br = mesh(new THREE.BoxGeometry(0.03, 0.008, 0.008), brass, 0, 0.096, 0.102); br.rotation.x = -0.62; g.add(br);
  },
  visor(g) {      // a wraparound visor across the eyes with a light sweeping through it
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const c = cv.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#ff2fd0'); gr.addColorStop(0.5, '#38d6ff'); gr.addColorStop(1, '#ff2fd0'); c.fillStyle = gr; c.fillRect(0, 0, 256, 32);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = '#4a4a4a'; c.fillRect(0, 4, 256, 24); c.globalCompositeOperation = 'source-over';
    const sweep = c.createLinearGradient(100, 0, 156, 0); sweep.addColorStop(0, 'rgba(255,255,255,0)'); sweep.addColorStop(0.5, 'rgba(255,255,255,0.95)'); sweep.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sweep; c.fillRect(100, 4, 56, 24);
    for (let y = 6; y < 28; y += 3) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, y, 256, 1); }
    const em = new THREE.CanvasTexture(cv); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = THREE.RepeatWrapping;
    const vm = fogify(new THREE.MeshStandardMaterial({ color: '#0c0d14', metalness: 0.9, roughness: 0.12, emissive: '#ffffff', emissiveMap: em, emissiveIntensity: 2.2, side: THREE.DoubleSide }));
    const v = mesh(new THREE.CylinderGeometry(0.112, 0.108, 0.046, 40, 1, true, -1.35, 2.7), vm, 0, 0.1, 0.006); g.add(v);
    const trim = M('#d8dce2', { metalness: 0.9, roughness: 0.25 });
    const tg = new THREE.TorusGeometry(0.111, 0.0035, 6, 40, 2.7); tg.rotateZ(Math.PI / 2 - 1.35); tg.rotateX(Math.PI / 2);
    for (const y of [0.077, 0.123]) g.add(mesh(tg, trim, 0, y, 0.006));
    g.userData.face = true;
    animate(g, v, (t) => { em.offset.x = (t * 0.45) % 1; });
  },
  boppers(g) {    // a headband with two springy stalks topped with glowing stars
    g.add(mesh(new THREE.TorusGeometry(0.122, 0.009, 6, 30, Math.PI), M('#ff5c9d', { roughness: 0.4 }), 0, 0.01, 0));
    const stalks = [];
    [['#ffe94a', -1], ['#7dd6ff', 1]].forEach(([col, s], i) => {
      const st = new THREE.Group(); st.position.set(s * 0.055, 0.112, 0); st.rotation.z = -s * 0.32; g.add(st);
      const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30, a = u * Math.PI * 10; pts.push(new THREE.Vector3(Math.cos(a) * 0.008, u * 0.13, Math.sin(a) * 0.008)); }
      st.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0026, 5), M('#d8dce2', { metalness: 0.9, roughness: 0.3 })));
      const tip = mesh(star(0.034, 0.015, 0.012), B(col, 2.0), 0, 0.15, 0); st.add(tip);
      stalks.push([st, tip, s, i * 1.7]);
    });
    animate(g, g.children[0], (t) => { for (const [st, tip, s, ph] of stalks) { st.rotation.z = -s * 0.32 + Math.sin(t * 5.3 + ph) * 0.16 + Math.sin(t * 11.7 + ph) * 0.05; st.rotation.x = Math.sin(t * 4.1 + ph) * 0.12; tip.rotation.y = t * 1.5 + ph; } });
  },
  flowers(g) {    // a crown of leaves and little five-petal flowers
    const leafM = M('#4f8a3e', { roughness: 0.8 });
    const ringG = new THREE.Group(); ringG.position.y = 0.07; ringG.rotation.x = -0.12; g.add(ringG);
    ringG.add(rot(mesh(new THREE.TorusGeometry(0.118, 0.01, 6, 40), leafM), Math.PI / 2));
    const cols = ['#ff9cc0', '#ffffff', '#c8a8ff', '#ffc08a', '#ff7a9a'];
    const petal = new THREE.SphereGeometry(0.014, 8, 6), centre = new THREE.SphereGeometry(0.008, 8, 6), leaf = new THREE.SphereGeometry(0.016, 8, 6);
    const centreM = M('#ffcf3a', { roughness: 0.6 });
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2, r = 0.12, f = new THREE.Group(); f.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); f.lookAt(Math.sin(a) * 2, 0.6, Math.cos(a) * 2); ringG.add(f);
      const pm = M(cols[i % cols.length], { roughness: 0.7 }), sc = i % 2 ? 0.8 : 1;
      for (let k = 0; k < 5; k++) { const b = Math.PI * 2 * k / 5, p = mesh(petal, pm, Math.cos(b) * 0.013 * sc, Math.sin(b) * 0.013 * sc, 0); p.scale.set(sc, sc, 0.35); f.add(p); }
      f.add(mesh(centre, centreM, 0, 0, 0.004));
      const lf = mesh(leaf, leafM, Math.sin(a + 0.3) * 0.002, -0.01, 0); lf.scale.set(1.6, 0.5, 0.4); lf.rotation.z = 0.5; f.add(lf);
    }
  },
  // ---- what the four big worlds behind the telescope give you (src/planets/world)
  kingcrown(g) {  // the Squirrel King's crown: far too big, worn at a tilt, with an acorn for an orb
    const gold = M('#ffc83d', { metalness: 0.9, roughness: 0.24, side: THREE.DoubleSide }), c = new THREE.Group(); c.position.set(0.012, 0.1, 0); c.rotation.set(-0.08, 0, -0.16); g.add(c);
    c.add(mesh(new THREE.CylinderGeometry(0.136, 0.124, 0.05, 36, 1, true), gold)); c.add(rot(mesh(new THREE.TorusGeometry(0.125, 0.008, 8, 36), gold, 0, -0.025, 0), Math.PI / 2)); c.add(mesh(new THREE.CylinderGeometry(0.119, 0.112, 0.07, 28), M('#a8321c', { roughness: 0.95 }), 0, 0.0, 0));
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, x = Math.sin(a) * 0.138, z = Math.cos(a) * 0.138; const t = mesh(new THREE.ConeGeometry(0.026, 0.07, 4), gold, x, 0.055, z); t.rotation.y = a; c.add(t); c.add(mesh(new THREE.SphereGeometry(0.012, 10, 8), M(k % 2 ? '#e8380c' : '#2f9e5b', { roughness: 0.15, metalness: 0.2 }), Math.sin(a) * 0.142, 0.097, Math.cos(a) * 0.142)); }
    const nut = new THREE.Group(); nut.position.y = 0.075; c.add(nut); nut.add(mesh(new THREE.SphereGeometry(0.034, 16, 12), M('#c98a3c', { roughness: 0.4 }))); nut.add(mesh(new THREE.SphereGeometry(0.038, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), M('#5f3b1d', { roughness: 0.9 }), 0, 0.004, 0)); nut.add(mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.022, 6), M('#5f3b1d'), 0, 0.048, 0));
    animate(g, c.children[0], (t) => { c.rotation.z = -0.16 + Math.sin(t * 1.9) * 0.03; nut.rotation.y = t * 0.8; });
  },
  popcorn(g) {    // a striped paper bucket that keeps on popping
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const x = cv.getContext('2d'); for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#fff6e2' : '#e0481c'; x.fillRect(k * 8, 0, 8, 8); } const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Group(); b.position.y = 0.155; b.rotation.z = 0.07; g.add(b); b.add(mesh(new THREE.CylinderGeometry(0.124, 0.098, 0.15, 32, 1, true), M('#ffffff', { map: tx, roughness: 0.7, side: THREE.DoubleSide }))); b.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 28), M('#f2d489'), 0, 0.05, 0));
    const pg = new THREE.SphereGeometry(0.024, 7, 5), pm = [M('#fff3d0', { roughness: 0.95 }), M('#ffe3a1', { roughness: 0.95 })], at = (i, r) => [Math.sin(i * 2.4) * r, Math.cos(i * 2.4) * r]; for (let i = 0; i < 26; i++) { const r = 0.108 * Math.sqrt((i + 0.5) / 26), [px, pz] = at(i, r), k = mesh(pg, pm[i % 2], px, 0.075 + 0.045 * (1 - r / 0.11), pz); k.scale.set(1, 0.8 + (i % 3) * 0.15, 1.1); k.rotation.set(i, i * 2, 0); b.add(k); }
    const fly = [0, 1, 2, 3].map(i => { const k = mesh(pg, pm[i % 2]); b.add(k); return k; });
    animate(g, b.children[0], (t) => { fly.forEach((k, i) => { const T = 1.3, q = t / T + i * 0.27, n = Math.floor(q), u = q - n, a = (n * 2.399 + i * 1.7), r = 0.03 + 0.08 * u; k.position.set(Math.sin(a) * r, 0.09 + 0.62 * u - 0.6 * u * u, Math.cos(a) * r); k.scale.setScalar(u < 0.06 ? u / 0.06 : 1); k.rotation.set(t * 5 + i, t * 3, 0); }); });
  },
  topper(g) {     // a tall hat with a clock on the front that is right, and wheels that turn
    const felt = M('#1d2a52', { roughness: 0.85 }), brass = M('#d6a03c', { metalness: 0.9, roughness: 0.25 }), copper = M('#b8683a', { metalness: 0.9, roughness: 0.3 });
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 40), felt, 0, 0.075, 0)); g.add(mesh(new THREE.CylinderGeometry(0.132, 0.116, 0.2, 36), felt, 0, 0.18, 0)); g.add(mesh(new THREE.CylinderGeometry(0.121, 0.119, 0.035, 36), copper, 0, 0.1, 0));
    const face = new THREE.Group(); face.position.set(0, 0.19, 0.127); face.rotation.x = 0.08; g.add(face); face.add(rot(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 28), M('#fff6e2', { roughness: 0.5 })), Math.PI / 2)); face.add(mesh(new THREE.TorusGeometry(0.05, 0.007, 8, 32), brass, 0, 0, 0.006));
    const hand = (l, w) => { const h = new THREE.Group(); h.position.z = 0.011; h.add(mesh(new THREE.BoxGeometry(w, l, 0.004), M('#13294b'), 0, l * 0.42, 0)); face.add(h); return h; }, H = hand(0.026, 0.007), N = hand(0.04, 0.005);
    const wheel = (r, n, m, px, py, pz) => { const w = new THREE.Group(); w.position.set(px, py, pz); w.add(rot(mesh(new THREE.CylinderGeometry(r, r, 0.012, 24), m), Math.PI / 2)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, t = mesh(new THREE.BoxGeometry(0.012, 0.014, 0.012), m, Math.sin(a) * (r + 0.004), Math.cos(a) * (r + 0.004), 0); t.rotation.z = -a; w.add(t); } g.add(w); return w; };
    const A = wheel(0.042, 10, brass, 0.105, 0.225, 0.095), C = wheel(0.028, 7, copper, 0.14, 0.165, 0.07); for (const w of [A, C]) { w.rotation.order = 'YXZ'; w.rotation.y = 0.75; }
    animate(g, g.children[0], (t) => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; N.rotation.z = -m / 60 * Math.PI * 2; H.rotation.z = -((d.getHours() % 12) + m / 60) / 12 * Math.PI * 2; const q = Math.floor(t * 2) + Math.min(1, (t * 2 % 1) * 4); A.rotation.z = q * 0.314; C.rotation.z = -q * 0.449; });
  },
  snowpal(g) {    // a small snowman who came along for the ride
    const snow = M('#f4f9ff', { roughness: 0.9 }), coal = M('#23262e'), p = new THREE.Group(); p.position.y = 0.115; g.add(p); p.add(mesh(new THREE.SphereGeometry(0.08, 22, 16), snow, 0, 0.055, 0)); const top = new THREE.Group(); top.position.y = 0.155; p.add(top); top.add(mesh(new THREE.SphereGeometry(0.055, 20, 14), snow));
    for (const s of [-1, 1]) { top.add(mesh(new THREE.SphereGeometry(0.007, 8, 6), coal, s * 0.02, 0.014, 0.05)); const a = mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.09, 5), M('#6b4524'), s * 0.1, 0.09, 0); a.rotation.z = -s * 0.9; p.add(a); } top.add(rot(mesh(new THREE.ConeGeometry(0.009, 0.045, 8), M('#ff7a1a'), 0, 0, 0.072), Math.PI / 2)); for (const y of [0.04, 0.07]) p.add(mesh(new THREE.SphereGeometry(0.007, 8, 6), coal, 0, y, 0.079 - (y - 0.055) ** 2));
    p.add(rot(mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 26), M('#ff5f05', { roughness: 0.95 }), 0, 0.117, 0), Math.PI / 2)); const tail = mesh(new THREE.BoxGeometry(0.024, 0.07, 0.012), M('#13294b', { roughness: 0.95 }), 0.034, 0.085, 0.066); tail.rotation.z = 0.12; p.add(tail);
    animate(g, p.children[0], (t) => { top.rotation.y = Math.sin(t * 0.7) * 0.7; top.rotation.z = Math.sin(t * 1.9) * 0.08; p.rotation.z = Math.sin(t * 1.9) * 0.04; });
  },
  glassring(g) {  // every piece of the lens, going round your head
    const G = new THREE.OctahedronGeometry(0.021, 0).scale(0.7, 1.5, 0.7), m = [0, 1, 2].map(k => fogify(new THREE.MeshStandardMaterial({ color: ['#7fe3ff', '#c4f3ff', '#ffcf7a'][k], emissive: ['#1f9fd0', '#4fc3ea', '#e08a1a'][k], emissiveIntensity: 1.1, roughness: 0.08, metalness: 0.1 }))), l = []; const base = mesh(new THREE.TorusGeometry(0.19, 0.0022, 6, 60), B('#9fecff', 1.4)); const r = new THREE.Group(); r.position.y = 0.2; r.rotation.x = 0.2; g.add(r); base.rotation.x = Math.PI / 2; r.add(base);
    for (let k = 0; k < 9; k++) { const q = mesh(G, m[k % 3]); r.add(q); l.push(q); } animate(g, base, (t) => { l.forEach((q, k) => { const a = k / 9 * Math.PI * 2 + t * 0.9; q.position.set(Math.sin(a) * 0.19, Math.sin(t * 2.2 + k * 1.4) * 0.018, Math.cos(a) * 0.19); q.rotation.y = t * 2 + k; }); r.rotation.z = Math.sin(t * 0.8) * 0.1; });
  },
  cloud(g) {      // a personal storm cloud: puffs, falling rain and the odd flash of lightning
    const cl = new THREE.Group(); cl.position.y = 0.33; g.add(cl);
    const cm = fogify(new THREE.MeshStandardMaterial({ color: '#d8dde6', roughness: 1, emissive: '#000000' }));
    const puffs = [[0, 0, 0, 0.07], [0.07, -0.01, 0.01, 0.055], [-0.07, -0.012, -0.005, 0.058], [0.025, 0.035, -0.01, 0.055], [-0.03, 0.03, 0.02, 0.05], [0.0, -0.01, 0.055, 0.05], [0.01, -0.012, -0.055, 0.05], [0.11, -0.025, -0.01, 0.038], [-0.11, -0.028, 0.012, 0.04]];
    for (const [x, y, z, r] of puffs) { const p = mesh(new THREE.SphereGeometry(r, 16, 12), cm, x, y, z); p.scale.y = 0.85; cl.add(p); }
    const dm = new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.85 });
    const dg = new THREE.CylinderGeometry(0.0022, 0.0022, 0.035, 4);
    const drops = []; for (let i = 0; i < 12; i++) { const d = mesh(dg, dm, (Math.random() - 0.5) * 0.16, 0, (Math.random() - 0.5) * 0.1); cl.add(d); drops.push([d, Math.random()]); }
    const bolt = []; let x = 0.02, y = -0.05; for (let k = 0; k < 6; k++) { bolt.push(new THREE.Vector3(x, y, 0.02)); x += (k % 2 ? 0.018 : -0.022); y -= 0.028; }
    const bm = B('#e8f4ff', 3.5); const bo = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bolt, false, 'catmullrom', 0), 18, 0.0035, 4), bm); bo.visible = false; cl.add(bo);
    const base = new THREE.Color('#000000'), flashC = new THREE.Color('#9ab8ff');
    animate(g, cl.children[0], (t) => {
      cl.position.y = 0.33 + Math.sin(t * 1.4) * 0.008; cl.rotation.y = Math.sin(t * 0.3) * 0.3;
      for (const [d, ph] of drops) { const u = (t * 1.6 + ph) % 1; d.position.y = -0.04 - u * 0.16; d.visible = u < 0.92; }
      const f = (t * 0.55) % 1, on = f < 0.04 || (f > 0.07 && f < 0.1);
      bo.visible = on; cm.emissive.copy(on ? flashC : base);
    });
  },
};

export const HAT_IDS = Object.keys(HATS);
export function buildHat(id) {
  const g = new THREE.Group();
  const f = HATS[id]; if (f) f(g);
  g.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) o.castShadow = true; });
  return g;
}
