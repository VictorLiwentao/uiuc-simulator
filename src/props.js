// Street furniture from OSM nodes: benches, lamps (glow at night), fountains, bike racks. Instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from './env.js';

function colored(geo, hex) {
  const c = new THREE.Color(hex); const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
const box = (w, h, d, x, y, z, hex) => colored(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const cyl = (r0, r1, h, x, y, z, hex, s = 8) => colored(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y, z), hex);

function benchGeo() {
  const parts = [];
  for (let i = 0; i < 3; i++) parts.push(box(1.8, 0.04, 0.11, 0, 0.45, -0.18 + i * 0.13, '#6b4a32'));
  for (let i = 0; i < 2; i++) parts.push(box(1.8, 0.1, 0.035, 0, 0.62 + i * 0.13, -0.28, '#6b4a32'));
  for (const x of [-0.75, 0.75]) { parts.push(box(0.06, 0.45, 0.5, x, 0.225, -0.05, '#26282a')); parts.push(box(0.06, 0.45, 0.05, x, 0.68, -0.29, '#26282a')); }
  return mergeGeometries(parts);
}
function lampGeo() {
  // classic acorn-globe campus lamp on a black fluted post
  return mergeGeometries([
    cyl(0.14, 0.18, 0.5, 0, 0.25, 0, '#1b1d20', 10), cyl(0.06, 0.08, 3.2, 0, 2.1, 0, '#1b1d20', 8),
    cyl(0.12, 0.08, 0.15, 0, 3.75, 0, '#1b1d20', 10),
    colored(new THREE.SphereGeometry(0.24, 12, 10).scale(1, 1.25, 1).translate(0, 4.1, 0), '#fff4dc'),
    cyl(0.04, 0.12, 0.14, 0, 4.45, 0, '#1b1d20', 8),
  ]);
}
function fountainGeo() {
  return mergeGeometries([cyl(1.6, 1.7, 0.5, 0, 0.25, 0, '#c9bfa8', 20), cyl(0.25, 0.35, 1.2, 0, 0.6, 0, '#c9bfa8', 10), cyl(0.7, 0.4, 0.2, 0, 1.25, 0, '#c9bfa8', 14)]);
}
function rackGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push(colored(new THREE.TorusGeometry(0.38, 0.025, 6, 12, Math.PI).translate(-1 + i * 0.5, 0.0, 0), '#8a8e92'));
  return mergeGeometries(parts);
}

export function buildProps(world, scene, quality, collision) {
  const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), (shader) => {
    shader.uniforms.uNight = U.uNight;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = step(0.95, color.r) * step(0.9, color.g);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.78, 0.5) * vGlow * (0.15 + uNight * 3.5);');
  });
  const group = new THREE.Group(); group.name = 'props';
  const place = (geo, pts, rotFn, shadow = true) => {
    if (!pts.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.set(p[0] / 10, 0, p[1] / 10); o.rotation.y = rotFn ? rotFn(p, i) : 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); return m;
  };
  const roadDir = nearestRoadAngles(world);
  place(benchGeo(), world.props.bench, (p) => roadDir(p[0] / 10, p[1] / 10));
  place(lampGeo(), world.props.lamp, null);
  place(fountainGeo(), world.props.fountain, null);
  place(rackGeo(), world.props.bike, (p) => roadDir(p[0] / 10, p[1] / 10));
  for (const p of world.props.lamp) collision.addCircle(p[0] / 10, p[1] / 10, 0.15, 4.5, 6);
  for (const p of world.props.fountain) collision.addCircle(p[0] / 10, p[1] / 10, 1.6, 0.4, 12);
  scene.add(group);
  return { group };
}

// Benches and racks face along the nearest path.
function nearestRoadAngles(world) {
  const cell = 30, grid = new Map();
  for (const [cls, , flat] of world.roads) {
    if (cls < 3) continue;
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const ax = flat[i] / 10, az = flat[i + 1] / 10, bx = flat[i + 2] / 10, bz = flat[i + 3] / 10;
      const k = Math.floor((ax + bx) / 2 / cell) + ',' + Math.floor((az + bz) / 2 / cell);
      let a = grid.get(k); if (!a) grid.set(k, a = []); a.push([ax, az, bx, bz]);
    }
  }
  return (x, z) => {
    let best = 1e9, ang = 0;
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = grid.get((gx + i) + ',' + (gz + j)); if (!a) continue;
      for (const [ax, az, bx, bz] of a) {
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < best) { best = d; ang = Math.atan2(px - x, pz - z); }
      }
    }
    return ang + Math.PI;
  };
}
