// The bike's cockpit as its rider sees it, for the view over the handlebars (handlebar.js): the same bars as the bike's
// own (vehicles.js), looked at from half a metre away. A polished bar and its stem, stitched leather grips, brake
// levers with their cables, a brass bell that rings, and a small speed computer with a live screen.
//
// Everything is in the bike's space (origin on the ground, +z ahead, +x to the rider's left) and hangs in a group that
// turns about the steering axis. Made the first time someone looks over the bars, and not before.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UPY = V3(0, 1, 0), _q = new THREE.Quaternion();
const D2R = Math.PI / 180;
// the steering axis (73 degrees), and where it passes at the height of the bars
export const STEER = { at: V3(0, 0.95, 0.29), up: V3(0, 0.9563, -0.2923).normalize() };
// where a hand closes: the middle of the left grip (the right one is its mirror), and how thick it is
export const GRIP = { x: 0.301, y: 0.983, z: 0.466, r: 0.0172 };

function rod(a, b, r0, r1 = r0, seg = 16, open = false) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  return new THREE.CylinderGeometry(r1, r0, len, seg, 1, open).applyQuaternion(_q.setFromUnitVectors(UPY, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
// a tube along a curve whose radius may change on the way (rad: 0..1 -> metres)
function tube(pts, n, rad, seg = 10) {
  const c = new THREE.CatmullRomCurve3(pts), f = typeof rad === 'function' ? rad : null, g = new THREE.TubeGeometry(c, n, f ? 1 : rad, seg);
  if (f) {
    const p = g.attributes.position, q = V3(), o = V3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(f(i / n)).add(o); p.setXYZ(k, q.x, q.y, q.z); } }
  }
  return g;
}
// a turned part: profile [radius, height], standing on p and pointing along n
function turned(profile, p, n, seg = 28) {
  return new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg).applyQuaternion(_q.setFromUnitVectors(UPY, n.clone().normalize())).translate(p.x, p.y, p.z);
}
const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(4217);

// ---- painted surfaces (small canvases)
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texOf = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// leather: grain, a darker worn band where the palm sits, and the seam's cross stitches along the underside
// (u goes round the grip, v along it)
function leather() {
  const W = 256, H = 256, [c, x] = canvas(W, H), [b, y] = canvas(W, H);
  x.fillStyle = '#7a4a2b'; x.fillRect(0, 0, W, H); y.fillStyle = '#808080'; y.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) {
    const px = rnd() * W, py = rnd() * H, r = 0.8 + rnd() * 2.2, k = rnd();
    x.fillStyle = k < 0.5 ? `rgba(52,28,14,${0.05 + rnd() * 0.12})` : `rgba(176,118,74,${0.03 + rnd() * 0.09})`; x.beginPath(); x.ellipse(px, py, r, r * 0.7, rnd() * 3, 0, 7); x.fill();
    y.fillStyle = k < 0.5 ? 'rgba(60,60,60,.18)' : 'rgba(190,190,190,.16)'; y.beginPath(); y.ellipse(px, py, r, r * 0.7, rnd() * 3, 0, 7); y.fill();
  }
  // wrapped: a strip wound round the bar, so a slanting edge every 32 px
  for (let i = -8; i < 9; i++) {
    const y0 = i * 42.667;
    for (const [q, w, a] of [[x, 5, 'rgba(30,14,6,.42)'], [y, 6, 'rgba(20,20,20,.9)']]) { q.strokeStyle = a; q.lineWidth = w; q.beginPath(); q.moveTo(0, y0); q.lineTo(W, y0 + 42.667); q.stroke(); }
    x.strokeStyle = 'rgba(206,150,102,.4)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y0 + 5); x.lineTo(W, y0 + 47.667); x.stroke();
    for (let s = 0; s < 16; s++) { const px = (s + 0.5) * W / 16, py = y0 + 10 + 42.667 * px / W; x.strokeStyle = '#d9bd92'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px - 4, py); x.lineTo(px + 4, py + 1.4); x.stroke(); y.strokeStyle = '#d8d8d8'; y.lineWidth = 2.6; y.beginPath(); y.moveTo(px - 4, py); y.lineTo(px + 4, py + 1.4); y.stroke(); }
  }
  return [texOf(c, true), texOf(b)];
}
// metal that has been out in the rain and polished with a sleeve: fine lines round the tube and a few scuffs
function brushed() {
  const W = 128, H = 256, [c, x] = canvas(W, H); x.fillStyle = 'rgb(255,120,255)'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { const k = 80 + rnd() * 110 | 0; x.strokeStyle = `rgba(255,${k},255,${0.12 + rnd() * 0.25})`; x.lineWidth = 0.6 + rnd(); const y0 = rnd() * H; x.beginPath(); x.moveTo(0, y0); x.lineTo(W, y0 + (rnd() - 0.5) * 3); x.stroke(); }
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(255,${170 + rnd() * 80 | 0},255,.5)`; x.lineWidth = 0.6 + rnd() * 1.2; const px = rnd() * W, py = rnd() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 30, py + (rnd() - 0.5) * 22); x.stroke(); }
  return texOf(c);
}

export function buildCockpit(std) {   // std(params): a lit material with the game's fog and shadows
  const g = new THREE.Group(); g.name = 'cockpit'; g.position.copy(STEER.at);
  const [lm, lb] = leather(), br = brushed();
  const M = {
    alloy: std({ color: '#b2b4b7', roughness: 0.7, metalness: 1, roughnessMap: br, envMapIntensity: 0.95 }),
    black: std({ color: '#1b1c1f', roughness: 0.36, metalness: 0.35 }),
    rubber: std({ color: '#141416', roughness: 0.78, metalness: 0 }),
    leather: std({ map: lm, bumpMap: lb, bumpScale: 1.6, roughness: 0.55, metalness: 0, vertexColors: true }),
    brass: std({ color: '#d29a3c', roughness: 0.2, metalness: 1, envMapIntensity: 1.25 }),
    orange: std({ color: '#ff5f05', roughness: 0.32, metalness: 0.35 }),
  };
  const bins = new Map(), add = (m, geo, k = m) => { let l = bins.get(k); if (!l) bins.set(k, l = { m, l: [] }); l.l.push(geo); };
  const S = (p, r, m, a = 16, b = 12) => add(m, new THREE.SphereGeometry(r, a, b).translate(p.x, p.y, p.z));

  // ---- the bar: riser bend, thicker where the stem holds it
  const half = [[0.362, 0.9852, 0.4615], [0.235, 0.98, 0.472], [0.13, 0.962, 0.453], [0.05, 0.948, 0.432], [0, 0.946, 0.428]];
  const path = [...half.map(([x, y, z]) => V3(-x, y, z)), ...half.slice(0, -1).reverse().map(([x, y, z]) => V3(x, y, z))];
  const bulge = (t) => { const d = Math.abs(t - 0.5) * 0.74; return 0.0112 + 0.0045 * (1 - THREE.MathUtils.smoothstep(d, 0.036, 0.085)); };
  { const b = tube(path, 90, bulge, 20), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * 9); add(M.alloy, b); }
  // ---- stem: clamped round the steerer with two bolts facing the rider, an orange top cap, and a face plate on the bar
  const up = STEER.up, A = STEER.at, st = (s) => A.clone().addScaledVector(up, s);
  add(M.black, rod(st(-0.052), st(-0.024), 0.0185, 0.0182, 24)); add(M.alloy, rod(st(-0.0242), st(-0.0222), 0.0192, 0.0192, 24));
  add(M.black, rod(st(-0.022), st(0.019), 0.0196, 0.0192, 28));
  add(M.black, turned([[0.0192, 0], [0.0188, 0.0022], [0.0176, 0.0034]], st(0.019), up));
  add(M.orange, turned([[0.0178, 0], [0.0176, 0.0022], [0.0162, 0.0036], [0.0052, 0.0042], [0.0046, 0.0016], [0, 0.0014]], st(0.0218), up));
  const s0 = A.clone().add(V3(0, 0.001, 0.012)), s1 = V3(0, 0.946, 0.412);
  { const b = rod(s0, s1, 0.0172, 0.0158, 24); add(M.black, b); }
  for (const s of [-0.011, 0.009]) { const c = st(s).add(V3(0, -0.004, -0.0195)); add(M.black, new RoundedBoxGeometry(0.021, 0.012, 0.011, 3, 0.003).translate(c.x, c.y, c.z)); add(M.alloy, rod(c.clone().add(V3(0.0125, 0, 0)), c.clone().add(V3(-0.0125, 0, 0)), 0.0036, 0.0036, 10)); }
  add(M.black, rod(V3(-0.0235, 0.946, 0.428), V3(0.0235, 0.946, 0.428), 0.0212, 0.0212, 28));
  for (const s of [-1, 1]) { add(M.black, new RoundedBoxGeometry(0.013, 0.05, 0.012, 3, 0.004).translate(s * 0.0165, 0.946, 0.4335)); for (const u of [-1, 1]) add(M.alloy, rod(V3(s * 0.0165, 0.946 + u * 0.0195, 0.43), V3(s * 0.0165, 0.946 + u * 0.0195, 0.4425), 0.0034, 0.0034, 8)); }

  for (const s of [-1, 1]) {
    const on = (x) => { const c = new THREE.CatmullRomCurve3(half.map(([a, y, z]) => V3(s * a, y, z))); let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (Math.abs(c.getPoint(m).x) > x) lo = m; else hi = m; } return c.getPoint(lo); };
    // ---- the grip: wound leather between two metal rings, slightly swelling in the palm
    const g0 = on(0.236), g1 = on(0.3612), ax = g1.clone().sub(g0).normalize(), L = g0.distanceTo(g1), n = 26, prof = [];
    for (let i = 0; i <= n; i++) { const t = i / n, e = Math.min(t, 1 - t) * n; prof.push([GRIP.r + 0.0012 * Math.sin(t * Math.PI) - 0.0016 * Math.max(0, 1 - e / 1.5) ** 2, t * L]); }
    { const l = turned(prof, g0, ax, 28), uv = l.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 1.5);
      // the hand's own shade on it: dark where the palm and fingers close, light again at both ends
      const p = l.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), k = 1 - 0.62 * THREE.MathUtils.smoothstep(x, 0.248, 0.272) * (1 - THREE.MathUtils.smoothstep(x, 0.338, 0.356)); col.fill(k, i * 3, i * 3 + 3); }
      l.setAttribute('color', new THREE.BufferAttribute(col, 3)); add(M.leather, l); }
    add(M.alloy, turned([[0.0112, -0.0075], [0.0176, -0.0072], [0.0186, -0.006], [0.0186, -0.0008], [0.0174, 0.0004]], g0, ax));
    add(M.alloy, turned([[0.0172, 0], [0.0184, 0.0008], [0.0184, 0.0048], [0.0168, 0.0066], [0.006, 0.0078], [0, 0.0078]], g1, ax));
    // ---- the lever: a clamp round the bar, its body reaching forward, and a blade with a turned-up ball end
    const c0 = on(0.212), c1 = on(0.2);
    add(M.black, rod(c0, c1, 0.0162, 0.0162, 22)); add(M.black, new RoundedBoxGeometry(0.014, 0.022, 0.012, 3, 0.004).translate((c0.x + c1.x) / 2, c0.y - 0.003, c0.z - 0.0165));
    add(M.alloy, rod(V3(s * 0.206, c0.y - 0.003, c0.z - 0.0195), V3(s * 0.206, c0.y - 0.003, c0.z - 0.0235), 0.003, 0.003, 8));
    add(M.black, tube([V3(s * 0.206, 0.974, 0.482), V3(s * 0.207, 0.971, 0.498), V3(s * 0.212, 0.968, 0.514), V3(s * 0.226, 0.965, 0.524)], 12, (t) => 0.0125 - 0.0045 * t, 14)); S(V3(s * 0.226, 0.965, 0.524), 0.008, M.black);
    add(M.alloy, rod(V3(s * 0.222, 0.974, 0.522), V3(s * 0.222, 0.956, 0.522), 0.0042, 0.0042, 12));   // the pivot
    { const bl = tube([V3(s * 0.218, 0.965, 0.523), V3(s * 0.25, 0.963, 0.534), V3(s * 0.29, 0.9615, 0.5355), V3(s * 0.33, 0.963, 0.529), V3(s * 0.352, 0.966, 0.526)], 30, (t) => 0.0062 - 0.0014 * Math.sin(t * Math.PI), 12);
      const p = bl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.9635 + (p.getY(i) - 0.9635) * 1.45); bl.computeVertexNormals(); add(M.alloy, bl); }
    S(V3(s * 0.3535, 0.9662, 0.5258), 0.0082, M.alloy);
    // barrel adjuster and cable: out of the lever towards the middle, up over in a loop, and down to the brakes
    add(M.alloy, rod(V3(s * 0.203, 0.971, 0.508), V3(s * 0.183, 0.9735, 0.5115), 0.0052, 0.0052, 12)); add(M.black, rod(V3(s * 0.186, 0.9732, 0.511), V3(s * 0.176, 0.9745, 0.5125), 0.0046, 0.0038, 12));
    const cab = s > 0 ? [V3(0.178, 0.9743, 0.5122), V3(0.145, 0.984, 0.532), V3(0.09, 0.985, 0.566), V3(0.035, 0.942, 0.574), V3(0.01, 0.85, 0.53), V3(0.008, 0.76, 0.47)]
      : [V3(-0.178, 0.9743, 0.5122), V3(-0.14, 0.99, 0.538), V3(-0.075, 0.996, 0.585), V3(-0.01, 0.955, 0.596), V3(0.03, 0.87, 0.53), V3(0.024, 0.82, 0.4), V3(0.019, 0.8, 0.3)];
    add(M.rubber, tube(cab, 56, 0.0027, 8));
  }
  // the gear lever's pod, on the right inside the grip, with its cable following the brake's
  add(M.black, turned([[0.0112, 0], [0.017, 0.0008], [0.0186, 0.003], [0.0186, 0.02], [0.0165, 0.0235], [0.0112, 0.024]], V3(-0.198, 0.9742, 0.4664), V3(1, -0.17, -0.12)));
  add(M.black, new RoundedBoxGeometry(0.024, 0.02, 0.034, 4, 0.007).rotateX(-0.35).translate(-0.186, 0.9615, 0.4505));
  add(M.alloy, new RoundedBoxGeometry(0.011, 0.0045, 0.036, 3, 0.002).rotateY(0.5).rotateX(-0.2).translate(-0.183, 0.9565, 0.437));
  add(M.rubber, tube([V3(-0.176, 0.9635, 0.4655), V3(-0.13, 0.973, 0.51), V3(-0.062, 0.976, 0.56), V3(0.0, 0.93, 0.57), V3(0.028, 0.85, 0.5), V3(0.024, 0.79, 0.4)], 50, 0.0023, 8));

  // ---- the bell: a brass dome on a little spring clamp, with a striker the thumb flicks
  const bellAt = V3(0.128, 0.9745, 0.4465), bn = V3(-0.1, 0.86, -0.5).normalize(), bellG = new THREE.Group(); bellG.position.copy(bellAt); bellG.quaternion.setFromUnitVectors(UPY, bn);
  add(M.black, rod(V3(0.137, 0.9628, 0.4545), V3(0.119, 0.9598, 0.4502), 0.0148, 0.0148, 20));
  const dome = [[0.0238, 0], [0.0252, 0.0012], [0.0252, 0.003], [0.0243, 0.0038]]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; dome.push([0.0243 * Math.cos(a) + (i === 12 ? 0 : 0.0002), 0.0038 + 0.0172 * Math.sin(a)]); }
  const domeM = new THREE.Mesh(new THREE.LatheGeometry(dome.map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)), 40), M.brass); domeM.position.y = 0.004; bellG.add(domeM);
  const bb = [turned([[0.0062, -0.004], [0.0062, 0.006]], V3(0, 0, 0), UPY, 12), turned([[0.004, 0], [0.0042, 0.002], [0.003, 0.0034], [0, 0.0038]], V3(0, 0.0246, 0), UPY, 14)];
  bellG.add(new THREE.Mesh(mergeGeometries(bb), M.brass));
  const flick = new THREE.Group(); flick.position.set(-0.002, 0.003, -0.021);
  flick.add(new THREE.Mesh(mergeGeometries([rod(V3(0, 0, 0), V3(-0.024, 0.001, -0.006), 0.0017, 0.0017, 8), new THREE.SphereGeometry(0.0048, 14, 10).translate(-0.026, 0.001, -0.0065)]), M.brass)); bellG.add(flick);

  // ---- the speed computer over the stem: a rounded case, buttons on its near edge, and a screen drawn on a canvas
  const pc = new THREE.Group(); pc.position.set(0, 0.988, 0.418); pc.rotation.set(-46 * D2R, Math.PI, 0, 'YXZ');   // (its +z is the screen's face)
  const W = 0.104, H = 0.072, T = 0.015;
  pc.add(new THREE.Mesh(new RoundedBoxGeometry(W, H, T, 5, 0.0068), M.black));
  const bez = new THREE.Mesh(roundRect(W - 0.0075, H - 0.0075, 0.0068), std({ color: '#050607', roughness: 0.1, metalness: 0, envMapIntensity: 0.8 })); bez.position.z = T / 2 + 0.0002; pc.add(bez);
  const [sc, sx] = canvas(512, 336), screenT = texOf(sc, true); screenT.wrapS = screenT.wrapT = THREE.ClampToEdgeWrapping;
  const scrM = std({ color: '#000000', roughness: 0.13, metalness: 0, emissive: '#ffffff', emissiveMap: screenT, emissiveIntensity: 1, envMapIntensity: 0.55 });
  const scr = new THREE.Mesh(roundRect(W - 0.0135, H - 0.0145, 0.0035), scrM); scr.position.set(0, 0.0004, T / 2 + 0.0005); pc.add(scr);
  const btn = [-1, 1].map(s => new RoundedBoxGeometry(0.017, 0.0032, 0.006, 3, 0.0014).translate(s * 0.022, -H / 2 - 0.0008, 0.0005)); pc.add(new THREE.Mesh(mergeGeometries(btn), M.orange));
  // its bracket down to the stem
  add(M.black, new RoundedBoxGeometry(0.03, 0.03, 0.022, 3, 0.005).rotateX(44 * D2R).translate(0, 0.972, 0.426));

  for (const { m, l } of bins.values()) {
    const geo = mergeGeometries(l.map(x => { x.deleteAttribute('tangent'); return x.index ? x.toNonIndexed() : x; })); geo.translate(-A.x, -A.y, -A.z);
    g.add(new THREE.Mesh(geo, m));
  }
  bellG.position.sub(A); pc.position.sub(A); g.add(bellG, pc);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o !== scr && o !== bez; o.receiveShadow = true; } });

  // ---- what moves on it
  let ringT = 9, shown = '';
  const F = '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return {
    group: g, mats: M, screen: scrM,
    ring() { ringT = 0; },
    update(dt) {
      if (ringT > 1.2) return; ringT += dt;
      const k = Math.exp(-ringT * 6); flick.rotation.y = -0.9 * Math.max(0, 1 - Math.abs(ringT - 0.05) / 0.07); domeM.rotation.z = Math.sin(ringT * 90) * 0.035 * k; domeM.rotation.x = Math.cos(ringT * 77) * 0.03 * k;
    },
    // drawn again only when something on it reads differently
    draw({ mph, top, miles, clock, facing, light }) {
      const n = Math.round(mph), dir = DIRS[Math.round(((facing % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8], bar = Math.round(Math.min(1, mph / 36) * 24), dist = miles.toFixed(2), key = [n, dir, bar, dist, clock, light ? 1 : 0, Math.round(top)].join();
      if (key === shown) return; shown = key;
      const x = sx, w = sc.width, h = sc.height; x.fillStyle = '#04070c'; x.fillRect(0, 0, w, h);
      x.textBaseline = 'alphabetic'; x.fillStyle = '#aebccd'; x.font = `600 40px ${F}`; x.textAlign = 'left'; x.fillText(clock, 24, 54);
      x.textAlign = 'right'; x.fillStyle = '#ffb27a'; x.font = `800 42px ${F}`; x.fillText(dir, w - 24, 54);
      if (light) { x.fillStyle = '#ffe9b8'; const lx = w - 128, ly = 40; x.beginPath(); x.arc(lx, ly, 11, Math.PI / 2, -Math.PI / 2); x.fill(); x.strokeStyle = '#ffe9b8'; x.lineWidth = 4; for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo(lx + 8, ly + i * 9); x.lineTo(lx + 24, ly + i * 11); x.stroke(); } }
      x.fillStyle = '#ffffff'; x.font = `800 190px ${F}`; x.textAlign = 'right'; x.fillText(String(n), 322, 226);
      x.textAlign = 'left'; x.fillStyle = '#ff7a2a'; x.font = `800 62px ${F}`; x.fillText('mph', 340, 224);
      // effort bar, then the trip
      for (let i = 0; i < 24; i++) { x.fillStyle = i < bar ? (i > 18 ? '#ffd15c' : '#ff6a14') : '#1c2633'; x.beginPath(); x.roundRect(24 + i * 19.6, 250, 14.5, 18, 4); x.fill(); }
      x.fillStyle = '#aebccd'; x.font = `600 38px ${F}`; x.fillText(`${dist} mi`, 24, 318); x.textAlign = 'right'; x.fillText(`top ${Math.round(top)}`, w - 24, 318);
      screenT.needsUpdate = true;
    },
  };
}
// a flat rounded rectangle facing +z with its texture upright
function roundRect(w, h, r) {
  const s = new THREE.Shape(), a = -w / 2, b = -h / 2;
  s.moveTo(a + r, b); s.lineTo(-a - r, b); s.absarc(-a - r, b + r, r, -Math.PI / 2, 0); s.lineTo(-a, -b - r); s.absarc(-a - r, -b - r, r, 0, Math.PI / 2); s.lineTo(a + r, -b); s.absarc(a + r, -b - r, r, Math.PI / 2, Math.PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
