// Shop trails: what streams behind your board or bike. One pooled particle system (a 4x4 sprite atlas in two
// instanced draw calls: alpha-blended shapes and additive glows) plus one ribbon (comet, rainbow, lightning).
// Every particle and ribbon point is allocated up front; update() writes the instance matrices by hand (billboards
// with roll and a squash that fakes a 3D tumble), so a running trail allocates nothing per frame.
import * as THREE from 'three';

const MAXP = 360;          // particles in flight (both meshes together)
const RIB = 56;            // ribbon points
// atlas cells (4 x 4)
const C = { dot: 0, star: 1, leaf: 2, petal: 3, note1: 4, note2: 5, bubble: 6, rect: 7, curl: 8, pixel: 9, ember: 10, acorn: 11, flake: 12, gem: 13, smoke: 14, zap: 15 };

// ------------------------------------------------------------------------------------------- textures
let _atlas = null, _ribTex = null;
function atlas() {
  if (_atlas) return _atlas;
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; const c = cv.getContext('2d');
  const cell = (i, draw) => { c.save(); c.translate((i % 4) * S, Math.floor(i / 4) * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); draw(c, S); c.restore(); };
  const W = '#ffffff';
  cell(C.dot, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); });
  cell(C.star, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.2, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.fillStyle = W; c.translate(s / 2, s / 2);
    for (const [r, w] of [[s * 0.5, s * 0.06], [s * 0.3, s * 0.045]]) { c.beginPath(); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.moveTo(0, -r); c.quadraticCurveTo(w * 0.4, -w * 0.4, w, 0); c.quadraticCurveTo(w * 0.4, w * 0.4, 0, r); } c.fill(); c.rotate(Math.PI / 4); }
  });
  cell(C.leaf, (c, s) => { // a maple leaf, white with darker veins (tinted per particle)
    c.translate(s / 2, s * 0.54); c.fillStyle = W; c.beginPath();
    const pts = [[0, -50], [10, -30], [26, -40], [22, -18], [46, -22], [36, -6], [44, 4], [20, 10], [24, 28], [6, 22], [0, 40], [-6, 22], [-24, 28], [-20, 10], [-44, 4], [-36, -6], [-46, -22], [-22, -18], [-26, -40], [-10, -30]];
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,70,30,0.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 50); c.lineTo(0, -40); c.moveTo(0, 6); c.lineTo(34, -14); c.moveTo(0, 6); c.lineTo(-34, -14); c.moveTo(0, 18); c.lineTo(18, 24); c.moveTo(0, 18); c.lineTo(-18, 24); c.stroke();
  });
  cell(C.petal, (c, s) => {
    c.translate(s / 2, s / 2); const g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,230,240,1)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 50); c.bezierCurveTo(44, 20, 34, -40, 8, -48); c.lineTo(0, -38); c.lineTo(-8, -48); c.bezierCurveTo(-34, -40, -44, 20, 0, 50); c.fill();
    c.strokeStyle = 'rgba(255,170,200,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 46); c.lineTo(0, -20); c.stroke();
  });
  const glyph = (ch) => (c, s) => { c.fillStyle = W; c.font = `900 ${s * 0.86}px -apple-system, "Segoe UI Symbol", "Apple Symbols", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 6; c.fillText(ch, s / 2, s * 0.55); };
  cell(C.note1, glyph('♪')); cell(C.note2, glyph('♫'));
  cell(C.bubble, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.47); g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.75, 'rgba(255,255,255,0.35)'); g.addColorStop(0.92, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(s / 2, s / 2, s * 0.47, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(s * 0.36, s * 0.34, s * 0.09, s * 0.05, -0.7, 0, 7); c.fill();
  });
  cell(C.rect, (c, s) => { c.fillStyle = W; c.fillRect(s * 0.3, s * 0.12, s * 0.4, s * 0.76); });
  cell(C.curl, (c, s) => { c.strokeStyle = W; c.lineWidth = s * 0.11; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, x = s * 0.5 + Math.sin(t * Math.PI * 3) * s * 0.26, y = s * (0.1 + 0.8 * t); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
  cell(C.pixel, (c, s) => { c.fillStyle = W; c.fillRect(s * 0.18, s * 0.18, s * 0.64, s * 0.64); c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(s * 0.18, s * 0.66, s * 0.64, s * 0.16); c.fillRect(s * 0.66, s * 0.18, s * 0.16, s * 0.64); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(s * 0.26, s * 0.26, s * 0.14, s * 0.14); });
  cell(C.ember, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(s / 2, s / 2); c.scale(0.55, 1); c.translate(-s / 2, -s / 2); c.fillRect(0, 0, s, s); c.restore(); });
  cell(C.acorn, (c, s) => { // natural colours: drawn in colour, tinted white
    c.translate(s / 2, s / 2);
    const nut = c.createLinearGradient(-30, 0, 30, 0); nut.addColorStop(0, '#b8742e'); nut.addColorStop(0.45, '#f0a640'); nut.addColorStop(1, '#9a5a22');
    c.fillStyle = nut; c.beginPath(); c.moveTo(-30, -6); c.bezierCurveTo(-30, 26, -10, 46, 0, 52); c.bezierCurveTo(10, 46, 30, 26, 30, -6); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,230,170,0.7)'; c.beginPath(); c.ellipse(-12, 12, 5, 14, 0.2, 0, 7); c.fill();
    c.fillStyle = '#7a4e26'; c.beginPath(); c.moveTo(-38, -4); c.quadraticCurveTo(-38, -36, 0, -36); c.quadraticCurveTo(38, -36, 38, -4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,35,15,0.6)'; c.lineWidth = 3; for (const y of [-26, -16, -8]) { c.beginPath(); c.moveTo(-32, y); c.lineTo(32, y); c.stroke(); }
    c.strokeStyle = '#5a3a1a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(2, -50, 12, -54); c.stroke();
  });
  cell(C.flake, (c, s) => { c.strokeStyle = W; c.lineWidth = 7; c.lineCap = 'round'; c.translate(s / 2, s / 2); for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -48); c.moveTo(0, -28); c.lineTo(12, -40); c.moveTo(0, -28); c.lineTo(-12, -40); c.stroke(); } });
  cell(C.gem, (c, s) => { c.translate(s / 2, s / 2); c.fillStyle = W; c.beginPath(); c.moveTo(0, -48); c.lineTo(34, 0); c.lineTo(0, 48); c.lineTo(-34, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(0, -48); c.lineTo(34, 0); c.lineTo(0, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 48); c.lineTo(-34, 0); c.lineTo(0, 0); c.closePath(); c.fill(); });
  cell(C.smoke, (c, s) => { for (const [x, y, r] of [[0.5, 0.55, 0.32], [0.36, 0.45, 0.22], [0.64, 0.42, 0.24], [0.5, 0.34, 0.2]]) { const g = c.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); } });
  cell(C.zap, (c, s) => { c.strokeStyle = W; c.lineWidth = 6; c.lineJoin = 'miter'; c.shadowColor = '#fff'; c.shadowBlur = 10; c.beginPath(); c.moveTo(s * 0.62, s * 0.06); c.lineTo(s * 0.38, s * 0.48); c.lineTo(s * 0.6, s * 0.5); c.lineTo(s * 0.36, s * 0.94); c.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.shared = true;
  return (_atlas = t);
}
// ribbon looks, one row each in a 4-row strip (u along the ribbon, v across it): comet, rainbow, lightning
function ribTex() {
  if (_ribTex) return _ribTex;
  const W = 8, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  // row 0: comet (bright core, soft edges)
  const row = (r, draw) => { c.save(); c.translate(0, r * 64); draw(); c.restore(); };
  row(0, () => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 64); });
  row(1, () => { const cols = ['#ff3b3b', '#ff8a1e', '#ffd83a', '#4fe36a', '#38b8ff', '#5a5cff', '#b45cff']; for (let i = 0; i < 7; i++) { c.fillStyle = cols[i]; c.fillRect(0, 4 + i * 8, W, 8); } c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, 4, W, 2); c.fillRect(0, 58, W, 2); });
  row(2, () => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0.25)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.58, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 64); });
  row(3, () => { c.fillStyle = 'rgba(255,255,255,0)'; c.fillRect(0, 0, W, 64); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;   // (mips would blur the rows into each other)
  return (_ribTex = t);
}

// per-instance atlas cell and alpha, read in a small patch of MeshBasicMaterial (one program per blend mode)
function spriteMat(additive) {
  const m = new THREE.MeshBasicMaterial({ map: atlas(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, alphaTest: additive ? 0 : 0.02 });
  m.forceSinglePass = true;   // (transparent + double-sided would draw twice and re-pick its shader both times, every frame)
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; varying float vTA;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2((uv.x + mod(aCell.x, 4.0)) * 0.25, (uv.y + 3.0 - floor(aCell.x / 4.0)) * 0.25); vTA = aCell.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTA;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  diffuseColor.a *= vTA;');
  };
  m.customProgramCacheKey = () => 'shop-trail-sprite' + (additive ? '-add' : '');
  return m;
}

// ------------------------------------------------------------------------------------------- presets
// how each trail emits: rate (per second at speed), spawn(p, e) fills a particle; ribbon: which strip and colours
const rnd = Math.random;
const pick = (a) => a[(rnd() * a.length) | 0];
const PAL = {
  sparkle: ['#fff4cc', '#ffe08a', '#ffcf5a', '#ffffff'],
  leaves: ['#d0581e', '#e08a2a', '#b8401a', '#e8b93a', '#a8301a'],
  confetti: ['#ff5f05', '#2d5bd8', '#7dd6ff', '#ffcf5a', '#ff7aa8', '#5fe39a', '#ffffff'],
  notes: ['#ffcf5a', '#ffe7a8', '#ffb347'],
  bubbles: ['#bff0ff', '#e2f8ff', '#d8c8ff', '#c8ffe8'],
  petals: ['#ffc2d6', '#ffd8e6', '#ff9cc0', '#fff0f5'],
  pixels: ['#ff3d6e', '#ffb000', '#ffe94a', '#3be08a', '#36a8ff', '#a678ff', '#ffffff'],
  embers: ['#ffd27a', '#ff9a3a', '#ff6a1a'],
  acorns: ['#ffffff'],
  homecoming: ['#ff5f05', '#ff8a3d', '#13294b', '#1f4f9c', '#f4ead8'],
  streamers: ['#ffd77a', '#f0b840', '#fff1c4', '#c9a35c', '#ffe9a8'],
};
export const TRAIL_KINDS = {
  sparkle: { rate: 34, spawn(p) { p.cell = rnd() < 0.6 ? C.star : C.dot; p.add = true; p.col.set(pick(PAL.sparkle)); p.life = 0.7 + rnd() * 0.5; p.size = 0.12 + rnd() * 0.16; p.grav = -0.4; p.drag = 2; p.tw = 18 + rnd() * 10; p.sp = 0.6; p.k = 1.6; } },
  bubbles: { rate: 14, spawn(p) { p.cell = C.bubble; p.add = false; p.col.set(pick(PAL.bubbles)); p.life = 1.4 + rnd() * 0.8; p.size = 0.12 + rnd() * 0.16; p.grav = -0.9; p.drag = 2.2; p.wob = 2.5; p.pop = true; p.sp = 0.4; } },
  leaves: { rate: 12, spawn(p) { p.cell = C.leaf; p.add = false; p.col.set(pick(PAL.leaves)); p.life = 2.4 + rnd() * 1.2; p.size = 0.16 + rnd() * 0.1; p.grav = 1.4; p.drag = 2.4; p.tumble = 3 + rnd() * 4; p.flutter = 1.6; p.land = true; p.sp = 1; } },
  notes: { rate: 10, spawn(p) { p.cell = rnd() < 0.5 ? C.note1 : C.note2; p.add = false; p.col.set(pick(PAL.notes)); p.life = 1.3 + rnd() * 0.5; p.size = 0.2 + rnd() * 0.08; p.grav = -1.1; p.drag = 2.5; p.wob = 3; p.popIn = true; p.sp = 0.5; p.roll = (rnd() - 0.5) * 0.5; p.w = 0; } },
  confetti: { rate: 30, spawn(p) { p.cell = rnd() < 0.75 ? C.rect : C.curl; p.add = false; p.col.set(pick(PAL.confetti)); p.life = 1.8 + rnd() * 0.9; p.size = p.cell === C.curl ? 0.16 : 0.1; p.grav = 2.6; p.drag = 1.8; p.tumble = 6 + rnd() * 8; p.flutter = 1; p.sp = 2.2; p.up = 2.2; p.land = true; } },
  petals: { rate: 16, spawn(p) { p.cell = C.petal; p.add = false; p.col.set(pick(PAL.petals)); p.life = 2.2 + rnd() * 1.0; p.size = 0.1 + rnd() * 0.06; p.grav = 0.5; p.drag = 1.6; p.tumble = 2 + rnd() * 3; p.swirl = 3.2; p.sp = 0.8; p.up = 0.9; p.land = true; } },
  pixels: { rate: 26, spawn(p) { p.cell = C.pixel; p.add = false; p.col.set(pick(PAL.pixels)); p.life = 0.9 + rnd() * 0.6; p.size = 0.12; p.grav = 1.2; p.drag = 2; p.quant = 0.07; p.sp = 1.1; p.up = 1.4; p.w = 0; p.roll = 0; } },
  embers: { rate: 30, spawn(p) { const smoke = rnd() < 0.16; p.cell = smoke ? C.smoke : C.ember; p.add = !smoke; p.col.set(smoke ? '#3a3330' : pick(PAL.embers)); p.life = smoke ? 1.4 : 0.8 + rnd() * 0.7; p.size = smoke ? 0.4 : 0.06 + rnd() * 0.07; p.grow = smoke ? 1.6 : 0; p.grav = smoke ? -0.6 : -1.8; p.drag = 1.6; p.turb = 2.4; p.flick = !smoke; p.cool = !smoke; p.sp = 0.7; p.k = 2.2; p.alpha = smoke ? 0.4 : 1; p.vel = true; } },
  acorns: { rate: 9, spawn(p) { const s = rnd() < 0.35; p.cell = s ? C.star : C.acorn; p.add = s; p.col.set(s ? '#ffe08a' : '#ffffff'); p.life = s ? 0.6 : 2.0 + rnd() * 0.6; p.size = s ? 0.16 : 0.15 + rnd() * 0.05; p.grav = s ? -0.3 : 5.5; p.drag = 0.8; p.tumble = s ? 0 : 5; p.bounce = !s; p.sp = s ? 0.6 : 1.4; p.up = 2.4; p.land = true; p.k = 1.5; } },
  // earned by semester (src/progress.js): stands confetti for Senior Fall, gold for graduation
  homecoming: { rate: 28, spawn(p) { p.cell = rnd() < 0.7 ? C.rect : C.curl; p.add = false; p.col.set(pick(PAL.homecoming)); p.life = 1.8 + rnd() * 0.9; p.size = p.cell === C.curl ? 0.17 : 0.11; p.grav = 2.4; p.drag = 1.8; p.tumble = 6 + rnd() * 8; p.flutter = 1.2; p.sp = 2; p.up = 2.4; p.land = true; } },
  streamers: { rate: 30, spawn(p) { const s = rnd() < 0.24; p.cell = s ? C.star : rnd() < 0.55 ? C.curl : C.rect; p.add = s; p.col.set(s ? '#fff4cc' : pick(PAL.streamers)); p.life = s ? 0.7 + rnd() * 0.4 : 2.0 + rnd() * 0.9; p.size = s ? 0.18 + rnd() * 0.12 : p.cell === C.curl ? 0.2 : 0.11; p.grav = s ? -0.3 : 2.2; p.drag = s ? 2 : 1.7; p.tw = s ? 16 : 0; p.tumble = s ? 0 : 5 + rnd() * 7; p.flutter = s ? 0 : 1.3; p.sp = s ? 0.7 : 2; p.up = s ? 1 : 2.3; p.land = !s; p.k = s ? 1.6 : 1; } },
  comet: { rate: 10, ribbon: 0, life: 0.8, width: 0.3, add: true, head: '#ffffff', tail: '#3a6dff', mid: '#7ad8ff', spawn(p) { p.cell = C.star; p.add = true; p.col.set(rnd() < 0.5 ? '#bfe8ff' : '#ffffff'); p.life = 0.5 + rnd() * 0.4; p.size = 0.1 + rnd() * 0.08; p.grav = 0.3; p.drag = 1.5; p.sp = 0.4; p.k = 1.6; } },
  prism: { rate: 6, ribbon: 1, life: 1.1, width: 0.3, add: false, head: '#ffffff', tail: '#ffffff', mid: '#ffffff', spawn(p) { p.cell = C.star; p.add = true; p.col.set(pick(['#ffffff', '#fff4b0', '#d8f0ff'])); p.life = 0.6 + rnd() * 0.4; p.size = 0.12 + rnd() * 0.1; p.grav = -0.2; p.drag = 2; p.tw = 20; p.sp = 0.5; p.k = 1.4; } },
  lightning: { rate: 18, ribbon: 2, life: 0.32, width: 0.22, add: true, jag: 0.13, head: '#ffffff', tail: '#6b5cff', mid: '#9fe0ff', spawn(p) { const z = rnd() < 0.5; p.cell = z ? C.zap : C.star; p.add = true; p.col.set(z ? '#cfe8ff' : '#ffffff'); p.life = 0.18 + rnd() * 0.2; p.size = z ? 0.22 : 0.12; p.grav = 0; p.drag = 3; p.sp = 2.2; p.up = 0.6; p.k = 2; p.roll = rnd() * 6.3; p.w = 0; } },
};

// ------------------------------------------------------------------------------------------- the system
const _c = new THREE.Color(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
export class TrailFX {
  constructor(scene) {
    this.scene = scene;
    const mk = (additive) => {
      const g = new THREE.PlaneGeometry(1, 1);
      const cells = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 2), 2); cells.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCell', cells);
      const m = new THREE.InstancedMesh(g, spriteMat(additive), MAXP);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _c.set('#fff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.renderOrder = 4; m.name = 'shop-trail'; scene.add(m);
      return m;
    };
    this.solid = mk(false); this.glow = mk(true);
    this.ps = []; this.free = [];
    for (let i = 0; i < MAXP; i++) this.free.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), col: new THREE.Color(), base: new THREE.Color() });
    // ribbon: RIB points, two vertices each
    const rg = new THREE.BufferGeometry();
    this.rP = new Float32Array(RIB * 2 * 3); this.rC = new Float32Array(RIB * 2 * 4); this.rU = new Float32Array(RIB * 2 * 2);
    rg.setAttribute('position', new THREE.BufferAttribute(this.rP, 3).setUsage(THREE.DynamicDrawUsage));
    rg.setAttribute('color', new THREE.BufferAttribute(this.rC, 4).setUsage(THREE.DynamicDrawUsage));
    rg.setAttribute('uv', new THREE.BufferAttribute(this.rU, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < RIB - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } rg.setIndex(idx);
    const rt = ribTex(); rt.wrapS = THREE.RepeatWrapping;
    this.ribM = new THREE.MeshBasicMaterial({ map: rt, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }); this.ribM.forceSinglePass = true;
    this.ribM.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRow;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2(uv.x, (uv.y + 3.0 - uRow) * 0.25);'); sh.uniforms.uRow = this.uRow; };
    this.uRow = { value: 0 }; this.ribM.customProgramCacheKey = () => 'shop-trail-ribbon';
    this.rib = new THREE.Mesh(rg, this.ribM); this.rib.frustumCulled = false; this.rib.visible = false; this.rib.renderOrder = 4; this.rib.name = 'shop-trail-ribbon'; scene.add(this.rib);
    this.pts = []; for (let i = 0; i < RIB; i++) this.pts.push({ p: new THREE.Vector3(), age: 1e9, j: new THREE.Vector3() });
    this.head = 0; this.nPts = 0; this.jagT = 0;
    this.acc = 0; this.kind = null; this.t = 0;
    this.headC = new THREE.Color(); this.midC = new THREE.Color(); this.tailC = new THREE.Color();
  }
  setKind(id) {
    const k = TRAIL_KINDS[id] || null; if (k === this.kind) return; this.kind = k;
    if (k && k.ribbon !== undefined) {
      this.uRow.value = k.ribbon; this.ribM.blending = k.add ? THREE.AdditiveBlending : THREE.NormalBlending;
      this.headC.set(k.head); this.midC.set(k.mid); this.tailC.set(k.tail);
    }
    this.clearRibbon();
  }
  clearRibbon() { for (const q of this.pts) q.age = 1e9; this.nPts = 0; this.rib.visible = false; }
  clear() { while (this.ps.length) this.free.push(this.ps.pop()); this.solid.count = this.glow.count = 0; this.clearRibbon(); }
  // e: emitter world position; dir: travel direction (unit, xz); amt 0..1 (speed); tint: optional colour for sparkles
  emit(dt, e, dir, amt, tint) {
    const k = this.kind; if (!k || amt <= 0) return;
    this.acc += dt * k.rate * (0.35 + 0.65 * amt);
    while (this.acc >= 1) { this.acc -= 1; this.spawn(k, e, dir, tint); }
    if (k.ribbon !== undefined) this.pushPoint(e);
  }
  spawn(k, e, dir, tint) {
    const p = this.free.pop(); if (!p) return;
    p.cell = 0; p.add = false; p.life = 1; p.size = 0.1; p.grav = 0; p.drag = 1; p.tw = 0; p.wob = 0; p.tumble = 0; p.flutter = 0; p.swirl = 0; p.quant = 0; p.turb = 0; p.flick = false; p.cool = false; p.land = false; p.bounce = false; p.pop = false; p.popIn = false; p.grow = 0; p.k = 1; p.alpha = 1; p.sp = 1; p.up = 1; p.roll = rnd() * 6.28; p.w = (rnd() - 0.5) * 6; p.vel = false; p.rest = false;
    k.spawn(p);
    if (tint && p.add && p.cell === C.star && rnd() < 0.35) p.col.copy(tint);
    p.base.copy(p.col); p.max = p.life; p.seed = rnd() * 100; p.ph = rnd() * 6.28;
    p.p.set(e.x + (rnd() - 0.5) * 0.3, e.y + (rnd() - 0.2) * 0.2, e.z + (rnd() - 0.5) * 0.3);
    const a = rnd() * Math.PI * 2, sp = p.sp * (0.4 + rnd() * 0.8);
    p.v.set(Math.cos(a) * sp - dir.x * 0.8, (0.3 + rnd() * 0.7) * p.up, Math.sin(a) * sp - dir.z * 0.8);
    p.cx = e.x; p.cz = e.z;
    this.ps.push(p);
  }
  pushPoint(e) {
    const last = this.nPts ? this.pts[(this.head + RIB - 1) % RIB] : null;
    if (last && last.age < 0.012 && last.p.distanceToSquared(e) < 0.0025) { last.p.copy(e); return; }
    if (last && last.p.distanceToSquared(e) > 100) this.clearRibbon();   // teleported
    const q = this.pts[this.head]; q.p.copy(e); q.age = 0; q.j.set(0, 0, 0);
    this.head = (this.head + 1) % RIB; this.nPts = Math.min(RIB, this.nPts + 1);
  }
  update(dt, cam) {
    this.t += dt;
    const k = this.kind, S = this.solid, G = this.glow, SM = S.instanceMatrix.array, GM = G.instanceMatrix.array, SC = S.instanceColor.array, GC = G.instanceColor.array;
    const SA = S.geometry.attributes.aCell.array, GA = G.geometry.attributes.aCell.array;
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); _f.setFromMatrixColumn(cam.matrixWorld, 2);
    let ns = 0, ng = 0;
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i]; p.life -= dt;
      if (p.life <= 0) {
        if (p.pop && this.free.length > 3) { for (let n = 0; n < 3; n++) { const q = this.free.pop(); this.popBit(q, p); this.ps.push(q); } }
        this.ps[i] = this.ps[this.ps.length - 1]; this.ps.pop(); this.free.push(p); continue;
      }
      const age = p.max - p.life, u = age / p.max;
      if (!p.rest) {
        p.v.y -= p.grav * dt; p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
        if (p.wob) { p.v.x += Math.sin(age * p.wob * 2 + p.ph) * dt * p.wob * 0.5; p.v.z += Math.cos(age * p.wob * 1.7 + p.ph) * dt * p.wob * 0.5; }
        if (p.flutter) p.v.x += Math.sin(age * 5 + p.seed) * dt * p.flutter * 1.5;
        if (p.swirl) { const dx = p.p.x - p.cx, dz = p.p.z - p.cz; p.v.x += (-dz * p.swirl - dx * 0.6) * dt; p.v.z += (dx * p.swirl - dz * 0.6) * dt; }
        if (p.turb) { p.v.x += Math.sin(this.t * 7 + p.seed * 3) * p.turb * dt; p.v.z += Math.cos(this.t * 6 + p.seed * 5) * p.turb * dt; }
        p.p.addScaledVector(p.v, dt);
        p.roll += p.w * dt;
        if (p.land && p.p.y < this.floor + 0.02) {
          if (p.bounce && p.v.y < -1) { p.p.y = this.floor + 0.02; p.v.y *= -0.38; p.v.x *= 0.6; p.v.z *= 0.6; p.bounce = false; }
          else { p.p.y = this.floor + 0.015; p.rest = true; p.life = Math.min(p.life, 0.9); }
        }
      }
      // look
      let size = p.size, sq = 1, a = p.alpha, kk = p.k;
      if (p.tw) size *= 0.65 + 0.35 * Math.sin(age * p.tw + p.ph);
      if (p.tumble && !p.rest) sq = Math.cos(age * p.tumble + p.ph);
      if (p.popIn) size *= Math.min(1, age * 6) * (1 + 0.25 * Math.max(0, 1 - age * 4));
      if (p.grow) size *= 1 + p.grow * u;
      const fade = Math.min(1, p.life / Math.min(0.45, p.max * 0.45)); a *= fade;
      if (p.flick) kk *= 0.6 + 0.4 * Math.sin(this.t * 31 + p.seed * 7) * Math.sin(this.t * 17 + p.seed);
      if (p.cool) p.col.copy(p.base).lerp(_c.set(0.55, 0.06, 0.02), u * u);
      let px = p.p.x, py = p.p.y, pz = p.p.z;
      if (p.quant) { const q = p.quant; px = Math.round(px / q) * q; py = Math.round(py / q) * q; pz = Math.round(pz / q) * q; size = Math.max(q, Math.round(size * (1 - 0.6 * u) / q) * q); }
      const add = p.add;
      if (add ? ng >= MAXP : ns >= MAXP) continue;
      const M = add ? GM : SM, o = (add ? ng : ns) * 16, cr = Math.cos(p.roll), sr = Math.sin(p.roll);
      if (p.rest) {   // lying flat on the ground
        _t.set(cr, 0, sr).multiplyScalar(size); _s.set(-sr, 0, cr).multiplyScalar(size); _v.set(0, 1, 0);
      } else {
        _t.copy(_r).multiplyScalar(cr).addScaledVector(_u, sr).multiplyScalar(size * sq);
        _s.copy(_u).multiplyScalar(cr).addScaledVector(_r, -sr).multiplyScalar(size); _v.copy(_f);
        if (p.vel) { // stretched along its motion (embers): squash across, stretch along velocity
          _s.multiplyScalar(1 + Math.min(2, p.v.length() * 0.5));
        }
      }
      M[o] = _t.x; M[o + 1] = _t.y; M[o + 2] = _t.z; M[o + 3] = 0;
      M[o + 4] = _s.x; M[o + 5] = _s.y; M[o + 6] = _s.z; M[o + 7] = 0;
      M[o + 8] = _v.x; M[o + 9] = _v.y; M[o + 10] = _v.z; M[o + 11] = 0;
      M[o + 12] = px; M[o + 13] = py; M[o + 14] = pz; M[o + 15] = 1;
      const CC = add ? GC : SC, A = add ? GA : SA, j = (add ? ng : ns);
      const m = add ? kk * a : 1;
      CC[j * 3] = p.col.r * m; CC[j * 3 + 1] = p.col.g * m; CC[j * 3 + 2] = p.col.b * m;
      A[j * 2] = p.cell; A[j * 2 + 1] = add ? 1 : a;
      if (add) ng++; else ns++;
    }
    S.count = ns; G.count = ng; S.visible = ns > 0; G.visible = ng > 0;
    if (ns) { S.instanceMatrix.needsUpdate = true; S.instanceColor.needsUpdate = true; S.geometry.attributes.aCell.needsUpdate = true; }
    if (ng) { G.instanceMatrix.needsUpdate = true; G.instanceColor.needsUpdate = true; G.geometry.attributes.aCell.needsUpdate = true; }
    for (let i = 0; i < RIB; i++) this.pts[i].age += dt;
    this.updateRibbon(dt, k, cam);
  }
  popBit(q, p) {
    q.cell = C.star; q.add = true; q.col.set('#ffffff'); q.base.copy(q.col); q.life = q.max = 0.25; q.size = p.size * 0.5; q.grav = 0; q.drag = 4; q.tw = 0; q.wob = 0; q.tumble = 0; q.flutter = 0; q.swirl = 0; q.quant = 0; q.turb = 0; q.flick = false; q.cool = false; q.land = false; q.bounce = false; q.pop = false; q.popIn = false; q.grow = 0; q.k = 1.2; q.alpha = 1; q.roll = 0; q.w = 0; q.vel = false; q.rest = false; q.seed = 0; q.ph = 0;
    q.p.copy(p.p); q.v.set((rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2);
  }
  updateRibbon(dt, k, cam) {
    if (!k || k.ribbon === undefined || this.nPts < 2) { this.rib.visible = false; return; }
    const life = k.life, P = this.rP, Cc = this.rC, U = this.rU, cp = cam.position;
    // regenerate the lightning's kinks a few times a second
    if (k.jag) { this.jagT -= dt; if (this.jagT <= 0) { this.jagT = 0.05; for (const q of this.pts) q.j.set((rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2).multiplyScalar(k.jag); } }
    let n = 0, any = false;
    for (let i = 0; i < RIB; i++) {
      const idx = (this.head - 1 - i + RIB * 2) % RIB, q = this.pts[idx];
      const o3 = i * 6, o4 = i * 8, o2 = i * 4;
      if (i >= this.nPts || q.age > life) {   // collapse unused vertices onto the last good one
        const lp = n ? this.pts[(this.head - n + RIB * 2) % RIB].p : q.p;
        for (let j = 0; j < 6; j++) P[o3 + j] = lp.getComponent(j % 3);
        for (let j = 0; j < 8; j++) Cc[o4 + j] = 0;
        U[o2] = U[o2 + 2] = 1; U[o2 + 1] = 0; U[o2 + 3] = 1;
        continue;
      }
      n++;
      const prev = this.pts[(idx + 1) % RIB], next = this.pts[(idx - 1 + RIB) % RIB];
      const a = i === 0 ? q.p : prev.p, b = (i + 1 < this.nPts && next.age <= life) ? next.p : q.p;
      _t.subVectors(a, b); if (_t.lengthSq() < 1e-8) _t.set(0, 0, 1);
      _v.subVectors(cp, q.p); _s.crossVectors(_t, _v); const sl = _s.length() || 1;
      const u = q.age / life, wv = k.width * (k.jag ? (0.6 + 0.4 * Math.sin(this.t * 60 + i)) : (1 - u * 0.85)) * (i === 0 ? 0.6 : 1);
      _s.multiplyScalar(wv / sl);
      let x = q.p.x, y = q.p.y, z = q.p.z;
      if (k.jag && i > 0) { x += q.j.x * u * 1.5 + q.j.x * 0.3; y += q.j.y * u * 1.5; z += q.j.z * u * 1.5 + q.j.z * 0.3; }
      P[o3] = x + _s.x; P[o3 + 1] = y + _s.y; P[o3 + 2] = z + _s.z;
      P[o3 + 3] = x - _s.x; P[o3 + 4] = y - _s.y; P[o3 + 5] = z - _s.z;
      // colour from head through mid to tail
      if (u < 0.35) _c.copy(this.headC).lerp(this.midC, u / 0.35); else _c.copy(this.midC).lerp(this.tailC, (u - 0.35) / 0.65);
      const al = Math.pow(1 - u, k.add ? 1.6 : 0.9) * Math.min(1, i * 0.5) * (k.jag ? (Math.sin(this.t * 47) > -0.6 ? 1 : 0.25) : 1);
      const m = k.add ? 2.6 * al : 1;
      Cc[o4] = Cc[o4 + 4] = _c.r * m; Cc[o4 + 1] = Cc[o4 + 5] = _c.g * m; Cc[o4 + 2] = Cc[o4 + 6] = _c.b * m; Cc[o4 + 3] = Cc[o4 + 7] = al;
      U[o2] = i / RIB; U[o2 + 1] = 1; U[o2 + 2] = i / RIB; U[o2 + 3] = 0;
      any = true;
    }
    this.rib.visible = any && n > 1; if (!any) this.nPts = 0;
    const g = this.rib.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.uv.needsUpdate = true;
  }
  dispose() { for (const m of [this.solid, this.glow, this.rib]) { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } }
}
TrailFX.prototype.floor = 0;
