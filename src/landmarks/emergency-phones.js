// Blue-light emergency phones. The university has hundreds of them (675 in 2017, 427 outdoors: Daily Illini,
// 16 Oct 2017), placed along the major walks so one is in sight across campus, one by the Illini Union, many with a
// security camera. A unit here: a dark column 2.7 m tall with EMERGENCY in white letters running down its face, a
// stainless call box at 1.1-1.5 m (red button, speaker grille), a blue lamp head on top that glows (brighter after
// dark; no real light), and on most a small camera dome.
// Where: 43 spots worked out offline (scratchpad r13/t35/tools/phones.py) from seed points along the Main Quad, Green,
// Wright, the South Quad and libraries, the Engineering campus and five core MTD stops: each snapped 0.8 m off the
// nearest walk edge (3 m behind the kerb at a stop), facing the walk, clear of doors (4.5 m), arrival spots (4.2 m),
// building signs (9 m), lamps, trees, benches and every collider, and 40 m or more apart.
// Cost: one instanced draw (a single ~250-triangle unit); the lamp glow rides on a per-vertex flag in the shader.
import { U, fogify } from '../env.js';

export const meta = { name: 'Emergency phones', osm: [], detail: true };

// x, z (decimetres), yaw (milliradians: the call box faces (sin yaw, cos yaw)), camera (1 / 0)
const PHONES = [
  -318, -2122, -3118, 1, -52, -1595, -3124, 0, -401, -601, 1033, 1, 451, -610, -72, 0, -389, 605, 1156, 1, 445, 605, 2388, 0,
  -100, 1174, -2, 1, -527, -1, 1586, 1, 481, 80, -978, 1, -475, -1143, 1904, 0, 523, -1249, -1014, 0, -85, -2971, 22, 1,
  -1119, -3032, -803, 1, 564, -3286, -3115, 0, 1278, -3363, -1552, 1, 2626, -3583, 1571, 1, -1478, -1200, -1553, 1, -1329, -500, 1584, 0,
  -898, 2785, 1561, 1, -100, 3418, 4, 1, 700, 3422, 2, 1, -168, 1795, -685, 0, -95, 4056, 2427, 1, 1101, 4250, -3123, 1,
  175, -4315, 1551, 0, -7, -4711, -2611, 0, 198, -5121, 2813, 1, -411, -5200, 1578, 1, 800, -5362, 3139, 1, 290, -5888, 8, 0,
  -1323, -5865, 214, 1, 1300, -5910, 0, 0, 1901, -6905, 6, 1, -501, -7985, 891, 0, -251, -8809, 59, 1, 1808, -7994, 1450, 1,
  3400, -4523, -3125, 1, 2652, -6082, 3120, 0, 1200, -6792, 1, 0, -1611, -6731, 1571, 1, 1364, -7779, -3121, 1, 2645, -5094, 1591, 0,
  -1642, -774, -3139, 1,
];

// EMERGENCY, top to bottom, in 5x7 block capitals
const GLY = {
  E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10010', '10001', '10001'], G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'],
};

export function build(kit) {
  const { THREE } = kit;
  const P = [], N = [], Cl = [], F = [];
  const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const push = (v, n, c, fx) => { P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); Cl.push(c[0], c[1], c[2]); F.push(fx); };
  const nrm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  const quad = (a, b, c, d, cc, fx = 0, n = null) => { const nn = n || nrm(a, b, c); for (const v of [a, b, c, a, c, d]) push(v, nn, cc, fx); };
  // a prism of 'seg' sides round the y axis from y0 to y1 (radius r0 at the bottom, r1 at the top), smooth normals
  const prism = (cx, cz, r0, r1, y0, y1, seg, cc, fx = 0, cap = false, rot = Math.PI / seg) => {
    for (let i = 0; i < seg; i++) {
      const a0 = rot + i / seg * Math.PI * 2, a1 = rot + (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
      const p = (a, r, y) => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
      const n = [Math.sin(am), (r0 - r1) / (y1 - y0), Math.cos(am)];
      quad(p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y1), p(a0, r1, y1), cc, fx, n);
      if (cap) { const c = [cx, y1, cz]; for (const v of [c, p(a0, r1, y1), p(a1, r1, y1)]) push(v, [0, 1, 0], cc, fx); }
    }
  };
  // an axis-aligned box (front +z), no bottom
  const box = (x0, x1, y0, y1, z0, z1, cc, fx = 0) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cc, fx);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cc, fx);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cc, fx);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cc, fx);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cc, fx);
  };
  const DARK = col('#1c2126'), DARK2 = col('#2a3036'), WHITE = col('#f2f2ee'), STEEL = col('#b9bec1'), RED = col('#d4261f'), BLUE = col('#1d58d8'), GRILLE = col('#3c4247'), BLACK = col('#121416');
  // column: a slim square post with chamfered corners (8 sides), 0.3 m across
  prism(0, 0, 0.17, 0.17, 0, 2.44, 8, DARK, 0, false, Math.PI / 8);
  box(-0.22, 0.22, 0, 0.07, -0.22, 0.22, DARK2);                  // base plate
  // call box on the front face (z+): stainless plate, speaker grille, red button
  const zf = 0.158;
  box(-0.13, 0.13, 1.05, 1.56, zf - 0.01, zf + 0.05, STEEL);
  for (let k = 0; k < 4; k++) quad([-0.07, 1.16 + k * 0.035, zf + 0.052], [0.07, 1.16 + k * 0.035, zf + 0.052], [0.07, 1.18 + k * 0.035, zf + 0.052], [-0.07, 1.18 + k * 0.035, zf + 0.052], GRILLE);
  prism(0, 0, 0.045, 0.04, 0, 0.03, 8, RED, 0, true);            // (moved into place below)
  { // turn the last button prism to face +z and lift it onto the plate
    const n0 = (P.length / 3) - 8 * 9;
    for (let i = n0; i < P.length / 3; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; P[i * 3] = x; P[i * 3 + 1] = 1.42 - z; P[i * 3 + 2] = zf + 0.05 + y;
      const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; N[i * 3 + 1] = -nz; N[i * 3 + 2] = ny; N[i * 3] = nx;
    }
  }
  // EMERGENCY down the face above the box, and on the back
  const word = 'EMERGENCY', ch = 0.062, px = ch / 7;
  for (const side of [1, -1]) {
    const zz = side * (zf + 0.004);
    for (let k = 0; k < word.length; k++) {
      const g = GLY[word[k]], yb = 2.33 - (k + 1) * ch * 1.25, w = g[0].length * px, x0 = -w / 2;
      for (let r = 0; r < 7; r++) {
        const row = g[r]; let i = 0;
        while (i < row.length) {
          if (row[i] !== '1') { i++; continue; }
          let e = i; while (e + 1 < row.length && row[e + 1] === '1') e++;
          const y0 = yb + (6 - r) * px, y1 = y0 + px;
          const xa = side > 0 ? x0 + i * px : -(x0 + (e + 1) * px), xb = side > 0 ? x0 + (e + 1) * px : -(x0 + i * px);
          if (side > 0) quad([xa, y0, zz], [xb, y0, zz], [xb, y1, zz], [xa, y1, zz], WHITE, 3);
          else quad([xb, y0, zz], [xa, y0, zz], [xa, y1, zz], [xb, y1, zz], WHITE, 3);
          i = e + 1;
        }
      }
    }
  }
  // the lamp head: a collar, the blue lens (glows), a dark cap
  prism(0, 0, 0.17, 0.15, 2.44, 2.5, 8, DARK2, 0, false, Math.PI / 8);
  prism(0, 0, 0.13, 0.13, 2.5, 2.74, 10, BLUE, 1);
  prism(0, 0, 0.16, 0.06, 2.74, 2.8, 10, DARK, 0, true);
  // camera dome on a bracket, on the side (flag 2: folded away on units without one)
  box(0.16, 0.24, 2.26, 2.3, -0.025, 0.025, DARK, 2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const a0 = i / 6 * Math.PI * 2, a1 = (i + 1) / 6 * Math.PI * 2, b0 = j / 3 * Math.PI / 2, b1 = (j + 1) / 3 * Math.PI / 2, r = 0.065;
    const p = (a, b) => [0.25 + Math.cos(a) * Math.cos(b) * r, 2.26 - Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r];
    const q = (a, b) => [Math.cos(a) * Math.cos(b), -Math.sin(b), Math.sin(a) * Math.cos(b)];
    for (const [a, b] of [[a0, b0], [a0, b1], [a1, b1], [a0, b0], [a1, b1], [a1, b0]]) push(p(a, b), q(a, b), j === 2 ? BLACK : DARK2, 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
  geo.setAttribute('aFx', new THREE.Float32BufferAttribute(F, 1));

  const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.5, metalness: 0.25 }), (shader) => {
    shader.uniforms.uNight = U.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFx; varying float vGlow;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = aFx > 2.5 ? -1.0 : aFx > 0.5 && aFx < 1.5 ? 1.0 : 0.0;   // (-1: the letters)
        #ifdef USE_INSTANCING_COLOR
          if (aFx > 1.5 && aFx < 2.5 && instanceColor.b < 0.995) transformed = vec3(0.0, 1.8, 0.0);   // no camera on this unit
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vGlow < 0.0 ? vec3(0.4, 0.58, 1.0) * 0.45 * uNight : vec3(0.04, 0.2, 1.0) * vGlow * (0.18 + 0.62 * uNight);`);
  });

  const n = PHONES.length / 4;
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pv = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), Cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = PHONES[i * 4] / 10, z = PHONES[i * 4 + 1] / 10, yaw = PHONES[i * 4 + 2] / 1000, cam = PHONES[i * 4 + 3];
    Q.setFromAxisAngle(Y, yaw); Pv.set(x, 0, z); M.compose(Pv, Q, S); mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, Cc.setRGB(1, 1, cam ? 1 : 0.99));
    kit.collideCircle(x, z, 0.25, 2.8);
  }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'emergency-phones';   // thin columns: shadows not worth drawing all 43 twice
  mesh.userData.noSplit = true;   // one draw for the whole campus (43 small units)
  const object = new THREE.Group(); object.add(mesh);
  object.userData.phones = n;
  return { object };
}
