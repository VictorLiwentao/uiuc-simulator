// The Long Lane: how it looks. The boards, gutters and rails are one ribbon along track.js, made once and drawn as far as the
// lane has rolled out (setDrawRange: everything in it is in order along the way). Posts carry it like a roller coaster.
import * as THREE from 'three';
import { PATH, STEP, LEN, GUT, wide, at, frame, air, RAMP, LAND, IN } from './track.js';
import { P } from './play.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// boards of maple: 24 across, each its own tone and grain; 8 m of it, over and over
function boards() {
  const t = canvas(1024, 1024, (c, w, h) => {
    const N = 24, bw = w / N; for (let i = 0; i < N; i++) {
      const k = rnd(i), L = 56 + k * 9, S = 54 + rnd(i + 40) * 12; c.fillStyle = `hsl(${33 + k * 5} ${S}% ${L}%)`; c.fillRect(i * bw, 0, bw + 1, h);
      const cut = rnd(i + 80) * h; c.fillStyle = `hsl(${32 + rnd(i + 9) * 5} ${S}% ${L - 4}%)`; c.fillRect(i * bw, cut, bw, h * 0.45);
      c.lineWidth = 1; for (let j = 0; j < 9; j++) { c.strokeStyle = `rgba(120,70,20,${0.05 + rnd(i * 9 + j) * 0.1})`; const x = i * bw + rnd(i * 7 + j) * bw; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.7, x, h); c.stroke(); }
      c.fillStyle = 'rgba(70,38,10,.42)'; c.fillRect(i * bw, 0, 1.6, h); c.fillRect(i * bw, cut, bw, 2);
    }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// one strip of the ribbon: prof(s) gives its corners across as [u, h]; it follows the lane, with no lane where you fly
function strip(prof, uv, from = 0, to = LEN, step = 1) {
  const pos = [], tex = [], ix = [], a = [0, 0, 0]; let n = 0, last = false; const m = prof(0).length;
  for (let s = from; s <= to + 1e-6; s += step) {
    if (s > RAMP + 0.6 && s < LAND - 0.6) { last = false; continue; } const Q = prof(s);
    for (let j = 0; j < m; j++) { at(s, Q[j][0], Q[j][1], a); pos.push(a[0], a[1], a[2]); tex.push(...uv(Q[j][0], s, j)); }
    if (last) for (let j = 0; j + 1 < m; j++) { const b = n - m + j, c = n + j; ix.push(b, b + 1, c, c, b + 1, c + 1); }
    n += m; last = true;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const flip = (f) => (s) => f(s).slice().reverse();

export function makeLane() {
  const G = new THREE.Group(); G.name = 'long-lane'; const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; o.name = 'long-lane'; G.add(o); return o; }, parts = [];
  const wood = new THREE.MeshStandardMaterial({ map: boards(), roughness: 0.42, metalness: 0, envMapIntensity: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: '#1d2b47', roughness: 0.55, side: THREE.DoubleSide }), rail = new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.38 }), under = new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.7 });
  parts.push(add(strip(s => { const W = wide(s); return [[-W, 0], [-W / 2, 0], [0, 0], [W / 2, 0], [W, 0]]; }, (u, s) => [u / 7.2 + 0.5, s / 8]), wood));
  for (const k of [-1, 1]) {
    const f = (s) => { const W = wide(s), e = (a, h) => [k * (W + a * GUT), h]; return [e(0, 0), e(0.08, -0.24), e(0.32, -0.42), e(0.68, -0.42), e(0.92, -0.24), e(1, 0)]; }, r = (s) => { const W = wide(s) + GUT; return [[k * W, 0.02], [k * W, 0.3], [k * (W + 0.28), 0.3], [k * (W + 0.28), -0.62]]; };
    parts.push(add(strip(k > 0 ? f : flip(f), (u, s) => [u, s]), dark)); parts.push(add(strip(k > 0 ? r : flip(r), (u, s) => [u, s]), rail));
    // a line of light along each rail
    const l = (s) => { const W = wide(s) + GUT; return [[k * (W + 0.05), 0.315], [k * (W + 0.21), 0.315]]; }; parts.push(add(strip(k > 0 ? l : flip(l), (u, s) => [u, s]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.5), toneMapped: false }), false));
  }
  parts.push(add(strip(s => { const W = wide(s) + GUT + 0.28; return [[W, -0.6], [-W, -0.6]]; }, (u, s) => [u, s]), under));
  // the posts: two legs and a beam every 12 m, where there is lane, and none in the loop but two great ones
  const legs = []; for (let s = 6; s < LEN - 2; s += 12) { if (air(s) || (s > IN - 4 && s < IN + 90)) continue; legs.push(s); }
  const cyl = new THREE.CylinderGeometry(0.17, 0.2, 1, 10).translate(0, -0.5, 0), steel = new THREE.MeshStandardMaterial({ color: '#e9edf2', roughness: 0.45, metalness: 0.1 }), M = new THREE.InstancedMesh(cyl, steel, legs.length * 2 + 4), m4 = new THREE.Matrix4(), a = [0, 0, 0]; let n = 0; M.at = [];
  const leg = (s, u, h, top) => { at(s, u, h, a); m4.makeScale(1, a[1] + 1.2, 1).setPosition(a[0], a[1], a[2]); M.setMatrixAt(n++, m4); M.at.push(top ?? s); };
  for (const s of legs) for (const k of [-1, 1]) leg(s, k * (wide(s) + 0.4), -0.5); for (const s of [IN + 21, IN + 64]) for (const k of [-1, 1]) leg(s, k * 4.9, -0.2, IN + 80);
  M.count = n; M.castShadow = true; M.frustumCulled = false; M.name = 'long-lane'; G.add(M);
  // the tray over the dome that carries a rack
  const s6 = (RAMP + LAND) / 2 + 0.4, q = frame(s6), tray = new THREE.Group(); const mt = new THREE.Matrix4().makeBasis(V(q.r), V(q.n), V(q.t).negate()); tray.quaternion.setFromRotationMatrix(mt); tray.position.copy(V(at(s6, -1.5, -0.1, a)));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 2.7, 0.4, 40), [rail, wood, under]); disc.position.y = -0.2; disc.castShadow = true; tray.add(disc); G.add(tray); G.tray = tray;
  // rolled out as far as k (0..1)
  G.show = (k) => { for (const o of parts) { const c = o.geometry.index.count; o.geometry.setDrawRange(0, Math.ceil(c * Math.min(1, k) / 24) * 24); } let j = 0; while (j < M.at.length && M.at[j] <= k * LEN) j++; M.count = j; tray.visible = k > 0.55; };
  G.ends = (k) => Math.min(1, k) * LEN; return G;
}

// ---------------------------------------------------------------------------------------- pins, all of them in one draw
export function makePins(n) {
  const O = [[0, 0], [0.2, 0], [0.225, 0.05], [0.3, 0.3], [0.345, 0.62], [0.325, 0.92], [0.24, 1.2], [0.165, 1.4], [0.155, 1.5], [0.18, 1.62], [0.212, 1.78], [0.2, 1.92], [0.12, 2.02], [0, 2.05]].map(p => new THREE.Vector2(p[0], p[1]));
  const fine = new THREE.SplineCurve(O.slice(2, 12)).getPoints(26), g = new THREE.LatheGeometry([O[0], O[1], ...fine, O[12], O[13]], 20); g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3), w = new THREE.Color('#fbf8f1'), r = new THREE.Color('#d8232f'); for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y > 1.36 && y < 1.44) || (y > 1.5 && y < 1.58) ? r : w; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const M = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22 }), n); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.name = 'long-lane'; return M;
}

// ---------------------------------------------------------------------------------------- the ball: three holes, and they look back at you
export function makeBall() {
  const map = canvas(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff7a1f'); g.addColorStop(0.5, '#ff5f05'); g.addColorStop(1, '#e24e00'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.lineCap = 'round'; for (let i = 0; i < 26; i++) { c.strokeStyle = i % 3 ? `rgba(19,41,75,${0.25 + rnd(i) * 0.4})` : 'rgba(255,214,160,.5)'; c.lineWidth = 6 + rnd(i + 5) * 26; const y = rnd(i + 9) * h, x = rnd(i + 3) * w; for (const d of [-w, 0, w]) { c.beginPath(); c.moveTo(x + d - 160, y); c.bezierCurveTo(x + d - 40, y - 90, x + d + 60, y + 90, x + d + 190, y - 20); c.stroke(); } }
    // the face on a clear patch: two eyes and a mouth
    const X = w * 0.25, Y = h * 0.46; const s = c.createRadialGradient(X, Y, 40, X, Y, 150); s.addColorStop(0, '#ff6d14'); s.addColorStop(0.75, 'rgba(255,103,14,.95)'); s.addColorStop(1, 'rgba(255,95,5,0)'); c.fillStyle = s; c.fillRect(X - 170, Y - 170, 340, 340);
    const hole = (x, y, rx, ry) => { c.fillStyle = '#ffd9a8'; c.beginPath(); c.ellipse(x, y + 4, rx + 5, ry + 6, 0, 0, 7); c.fill(); c.fillStyle = '#150b08'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    for (const k of [-1, 1]) { hole(X + k * 36, Y - 26, 19, 26); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(X + k * 36 + 6, Y - 36, 6.5, 8, 0, 0, 7); c.fill(); } hole(X, Y + 42, 26, 21); c.fillStyle = '#ff7f8c'; c.beginPath(); c.ellipse(X, Y + 53, 15, 9, 0, 0, 7); c.fill();
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.15 })); m.castShadow = true; m.name = 'long-lane'; return m;
}
// arrows on the boards that show the line
export function makeArrows(n) {
  const s = new THREE.Shape([[-0.5, -0.28], [0, 0.3], [0.5, -0.28], [0.5, -0.02], [0, 0.56], [-0.5, -0.02]].map(p => new THREE.Vector2(...p))), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), n); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.renderOrder = 3; m.name = 'long-lane'; return m;
}
// the bar that lies across the lane at the fence
export function makeFence() {
  const g = new THREE.Group(), o = new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.4 }), w = new THREE.MeshStandardMaterial({ color: '#fbf8f1', roughness: 0.4 }); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.62, 0.3), i % 2 ? w : o); b.position.set((i - 4) * 0.8, 0.36, 0); b.castShadow = true; g.add(b); } g.name = 'long-lane'; return g;
}
void PATH; void STEP; void P;
