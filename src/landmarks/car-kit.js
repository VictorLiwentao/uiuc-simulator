// Parked cars for lots, kerbs and parking decks: stylised but shapely cars (a sculpted side profile, raked
// glass, a roof, bumpers, lamps, mirrors and round wheels with hubs) in two bodies, a sedan and an SUV. One
// InstancedMesh per body, so two draw calls however many cars. Each car gets a paint colour per instance; only the
// paintwork takes it (aPaint = 1): glass, tyres, trim and lamps keep their own colours.
// spots: [{ x, y, z, ang }], ang = heading of the car's long axis (like Math.atan2(dz, dx)).
// Returns { mesh, n } (mesh is a Group holding both bodies) or null when there are no spots.
import { fogify } from '../env.js';

const PAINT = ['#f2f2f0', '#1b1c1f', '#8d9196', '#c4c7cb', '#7a1d1d', '#1f3558', '#3c4a3a', '#d8d3c4', '#5a5f66', '#2d2f33', '#a33a1c', '#e8e6e0', '#4a3426', '#b9b2a0', '#26364a', '#6e2430'];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// body: { len, wid, r (wheel radius), body: side profile [x, y][], glass: profile, roof: [x0, x1, y] }
const BODIES = {
  sedan: {
    wid: 1.78, r: 0.32, wb: 1.38,
    body: [[-2.25, 0.3], [2.22, 0.3], [2.3, 0.5], [2.24, 0.72], [1.02, 0.86], [-1.38, 0.88], [-2.18, 0.86], [-2.3, 0.62]],
    glass: [[1.06, 0.84], [0.22, 1.36], [-0.86, 1.38], [-1.46, 0.86]],
    roof: [0.26, -0.88, 1.36],
  },
  suv: {
    wid: 1.88, r: 0.37, wb: 1.42,
    body: [[-2.32, 0.36], [2.3, 0.36], [2.38, 0.6], [2.3, 0.92], [1.22, 1.03], [-2.26, 1.04], [-2.36, 0.72]],
    glass: [[1.26, 1.01], [0.58, 1.6], [-2.12, 1.62], [-2.24, 1.02]],
    roof: [0.6, -2.12, 1.6],
  },
};

export function carGeometry(THREE, kind = 'sedan') {
  const B = BODIES[kind];
  const parts = [];
  const add = (g, c, paint = 0) => {
    g = g.index ? g.toNonIndexed() : g;
    const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3), p = new Float32Array(n).fill(paint);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aPaint', new THREE.BufferAttribute(p, 1));
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
  };
  const prof = (pts, depth, bevel) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, steps: 1 });
    g.translate(0, 0, -(depth - 2 * bevel) / 2);
    return g;
  };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const W = B.wid;
  add(prof(B.body, W, 0.07), '#ffffff', 1);                                       // paintwork
  add(prof(B.glass, W - 0.26, 0.03), '#141b22');                                   // glasshouse
  const [r0, r1, ry] = B.roof;
  add(box(r0 - r1 - 0.06, 0.05, W - 0.3, (r0 + r1) / 2, ry - 0.01, 0), '#ffffff', 1);   // roof skin
  add(box(0.09, ry - B.body[4][1] - 0.04, W - 0.22, (r0 + r1) / 2 + 0.05, B.body[4][1], 0), '#ffffff', 1);   // B pillar
  // bumpers and sills
  const xf = B.body[2][0], xr = B.body[B.body.length - 1][0], yb = B.body[0][1];
  add(box(0.14, 0.2, W - 0.06, xf - 0.03, yb + 0.02, 0), '#26272a');
  add(box(0.14, 0.2, W - 0.06, xr + 0.03, yb + 0.02, 0), '#26272a');
  add(box(B.wb * 2 - 0.7, 0.1, W + 0.02, 0, yb, 0), '#26272a');
  add(box(0.05, 0.16, W * 0.42, xf + 0.02, yb + 0.22, 0), '#1a1a1a');              // grille
  // lamps (not painted)
  for (const s of [1, -1]) {
    add(box(0.05, 0.11, 0.36, xf - 0.04, yb + 0.36, s * (W / 2 - 0.3)), '#fff4d6');
    add(box(0.05, 0.1, 0.32, xr + 0.03, yb + 0.38, s * (W / 2 - 0.3)), '#a31212');
    add(box(0.18, 0.1, 0.1, B.glass[0][0] - 0.2, B.glass[0][1] + 0.04, s * (W / 2 + 0.03)), '#ffffff', 1);   // mirrors
  }
  // wheels: tyre, hub
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = sx * B.wb, z = sz * (W / 2 - 0.12);
    add(new THREE.CylinderGeometry(B.r, B.r, 0.24, 12).rotateX(Math.PI / 2).translate(x, B.r, z), '#151515');
    const hub = new THREE.CircleGeometry(B.r * 0.58, 8); if (sz < 0) hub.rotateY(Math.PI); hub.translate(x, B.r, z + sz * 0.125);
    add(hub, '#8f9398');
  }
  // merge
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, w] of [['position', 3], ['normal', 3], ['color', 3], ['aPaint', 1]]) {
    const arr = new Float32Array(n * w); let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, w));
  }
  out.computeBoundingSphere();
  return out;
}

let MAT = null;
function carMaterial(THREE) {
  if (MAT) return MAT;
  MAT = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.38, metalness: 0.3 }), (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPaint;')
      .replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.0), instanceColor.xyz, aPaint);');
  });
  return MAT;
}

export function parkedCars(kit, spots, { seed = 7, collide = true } = {}) {
  const { THREE } = kit;
  if (!spots.length) return null;
  const r = rng(seed);
  const pick = spots.map(() => (r() < 0.36 ? 'suv' : 'sedan'));
  const group = new THREE.Group(); group.name = 'parked-cars';
  const mat = carMaterial(THREE);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), C = new THREE.Color();
  for (const kind of ['sedan', 'suv']) {
    const ids = []; pick.forEach((k, i) => { if (k === kind) ids.push(i); });
    if (!ids.length) continue;
    const mesh = new THREE.InstancedMesh(carGeometry(THREE, kind), mat, ids.length);
    ids.forEach((i, k) => {
      const s = spots[i];
      const flip = r() < 0.5 ? Math.PI : 0;                  // nose in or nose out
      Q.setFromAxisAngle(Y, -s.ang + flip + (r() - 0.5) * 0.05);
      const sc = 0.95 + r() * 0.08;
      S.set(sc, 0.97 + r() * 0.06, 0.97 + r() * 0.05);
      P.set(s.x, s.y || 0, s.z);
      M.compose(P, Q, S); mesh.setMatrixAt(k, M);
      mesh.setColorAt(k, C.set(PAINT[Math.floor(r() * PAINT.length)]));
      if (collide) kit.collideBox(s.x, s.z, 4.6 * sc, 1.9, s.ang, (s.y || 0) + 1.5);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.name = 'parked-cars-' + kind;
    group.add(mesh);
  }
  return { mesh: group, n: spots.length };
}
