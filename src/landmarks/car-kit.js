// Parked cars for lots and parking decks: one InstancedMesh (a single draw call) of stylised low-poly cars in a few
// body shapes, coloured per instance. Glass, tyres and trim are near-black vertex colours, so the instance colour
// only shows on the paint. spots: [{ x, y, z, ang }] where ang is the car's long axis heading (radians, like
// Math.atan2(dz, dx)). Returns { mesh, n } or null when there are no spots.
const PAINT = ['#f2f2f0', '#1b1c1f', '#8d9196', '#c4c7cb', '#7a1d1d', '#1f3558', '#3c4a3a', '#d8d3c4', '#5a5f66', '#2d2f33', '#a33a1c', '#e8e6e0', '#4a3426', '#b9b2a0'];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function carGeometry(THREE) {
  const parts = [];
  const add = (g, c) => {
    const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  // long axis along x, 4.5 m long, 1.8 m wide
  add(box(4.5, 0.62, 1.8, 0, 0.32, 0), '#ffffff');                       // body
  add(box(1.2, 0.12, 1.7, 1.55, 0.94, 0), '#ffffff');                    // bonnet crown
  // cabin: tapered so the windscreen leans
  const cab = new THREE.BoxGeometry(2.3, 0.56, 1.6, 1, 1, 1).translate(-0.25, 0.94 + 0.28, 0);
  const p = cab.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 1.3) { p.setX(i, p.getX(i) * 0.78 - 0.1); p.setZ(i, p.getZ(i) * 0.9); }
  cab.computeVertexNormals();
  add(cab, '#1a2129');                                                    // glass
  add(box(1.55, 0.05, 1.42, -0.32, 1.5, 0), '#ffffff');                   // roof skin over the glass
  add(box(4.56, 0.16, 1.84, 0, 0.3, 0), '#2a2b2e');                       // bumper / rocker band
  for (const [x, z] of [[1.4, 0.82], [-1.4, 0.82], [1.4, -0.82], [-1.4, -0.82]]) {
    const w = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10).rotateX(Math.PI / 2).translate(x, 0.33, z);
    add(w, '#141414');
  }
  add(box(0.06, 0.12, 0.34, 2.26, 0.74, 0.62), '#fff6dc'); add(box(0.06, 0.12, 0.34, 2.26, 0.74, -0.62), '#fff6dc');   // headlamps
  add(box(0.06, 0.1, 0.3, -2.26, 0.76, 0.64), '#8e1010'); add(box(0.06, 0.1, 0.3, -2.26, 0.76, -0.64), '#8e1010');     // tail lamps
  // merge
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

export function parkedCars(kit, spots, { seed = 7, collide = true, material = null } = {}) {
  const { THREE } = kit;
  if (!spots.length) return null;
  const geo = carGeometry(THREE);
  const mat = material || kit.material({ color: '#ffffff', kind: 2, rough: 0.35, metal: 0.25, vertexColors: true });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  const r = rng(seed), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), C = new THREE.Color();
  spots.forEach((s, i) => {
    const flip = r() < 0.5 ? Math.PI : 0;                  // nose in or nose out
    Q.setFromAxisAngle(Y, -s.ang + flip + (r() - 0.5) * 0.06);
    const k = 0.94 + r() * 0.12;                           // compact to SUV
    S.set(k, 0.95 + r() * 0.2, 0.96 + r() * 0.08);
    P.set(s.x, s.y || 0, s.z);
    M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, C.set(PAINT[Math.floor(r() * PAINT.length)]));
    if (collide) kit.collideBox(s.x, s.z, 4.5 * k, 1.85, s.ang, (s.y || 0) + 1.5);
  });
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  mesh.name = 'parked-cars';
  return { mesh, n: spots.length };
}
