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
  const benchYaw = benchYaws(world);
  place(benchGeo(), world.props.bench, (p, i) => benchYaw[i]);
  place(lampGeo(), world.props.lamp, null);
  place(fountainGeo(), world.props.fountain, null);
  for (const p of world.props.lamp) collision.addCircle(p[0] / 10, p[1] / 10, 0.15, 4.5, 6);
  for (const p of world.props.fountain) collision.addCircle(p[0] / 10, p[1] / 10, 1.6, 0.4, 12);
  scene.add(group);
  return { group };
}

// Which way each OSM bench faces (rotation.y; the seat's front is local +z). A bench in a row (another bench within
// 8 m) lines up with the row; it faces the walk the row runs along, or else away from the nearest building (the back
// to the wall, looking out over the lawn or plaza, as along the curved walk in front of Grainger). A bench on its own
// sits beside the nearest walk with its front to it (the back to the lawn); far from any walk, it backs onto the
// nearest wall. Walks: every path class and street except steps and crossings. Segments are hashed into every cell
// they cross, so a long straight walk is found from anywhere along it.
function benchYaws(world) {
  const pts = world.props.bench.map(p => [p[0] / 10, p[1] / 10]);
  const C = 24;
  const hash = () => {
    const grid = new Map();
    return {
      add(s, pad) {
        const [ax, az, bx, bz] = s;
        for (let gx = Math.floor((Math.min(ax, bx) - pad) / C); gx <= Math.floor((Math.max(ax, bx) + pad) / C); gx++)
          for (let gz = Math.floor((Math.min(az, bz) - pad) / C); gz <= Math.floor((Math.max(az, bz) + pad) / C); gz++) {
            const k = gx * 65536 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(s);
          }
      },
      // nearest segment point: [edge distance (d - hw), px, pz, tx, tz] or null
      near(x, z) {
        let best = null, bd = 1e9;
        const gx = Math.floor(x / C), gz = Math.floor(z / C);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const a = grid.get((gx + i) * 65536 + gz + j); if (!a) continue;
          for (const [ax, az, bx, bz, hw] of a) {
            const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L)));
            const px = ax + dx * t, pz = az + dz * t, e = Math.hypot(x - px, z - pz) - hw;
            if (e < bd) { bd = e; best = [e, px, pz, dx / L, dz / L]; }
          }
        }
        return best;
      },
    };
  };
  const walks = hash(), walls = hash();
  for (const [cls, wdm, flat] of world.roads) {
    if (cls === 6 || cls === 8) continue;
    for (let i = 0; i + 3 < flat.length; i += 2) walks.add([flat[i] / 10, flat[i + 1] / 10, flat[i + 2] / 10, flat[i + 3] / 10, wdm / 20], 0);
  }
  // walls of the buildings near any bench (a 60 m cell of a bench or its neighbours)
  const cells = new Set();
  for (const [x, z] of pts) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cells.add((Math.floor(x / 60) + i) * 65536 + Math.floor(z / 60) + j);
  for (const b of world.b) {
    const f = b[0]; if (typeof f[0] !== 'number') continue;
    const n = f.length >> 1;
    if (!cells.has(Math.floor(f[0] / 600) * 65536 + Math.floor(f[1] / 600))) continue;
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; walls.add([f[2 * k] / 10, f[2 * k + 1] / 10, f[2 * k2] / 10, f[2 * k2 + 1] / 10, 0], 0); }
  }
  const yaw = (fx, fz) => Math.atan2(fx, fz);
  return pts.map(([x, z], i) => {
    const walk = walks.near(x, z), wall = walls.near(x, z);
    const toWalk = walk && Math.hypot(walk[1] - x, walk[2] - z) > 0.25 ? [walk[1] - x, walk[2] - z] : null;
    const fromWall = wall && wall[0] < 30 && wall[0] > 0.05 ? [x - wall[1], z - wall[2]] : null;
    // the row through this bench, if any
    let n = 0, mx = 0, mz = 0;
    const nb = [];
    for (const [qx, qz] of pts) if (Math.abs(qx - x) < 8 && Math.abs(qz - z) < 8 && Math.hypot(qx - x, qz - z) < 8) { nb.push([qx, qz]); mx += qx; mz += qz; n++; }
    if (n >= 2) {
      mx /= n; mz /= n;
      let sxx = 0, szz = 0, sxz = 0;
      for (const [qx, qz] of nb) { sxx += (qx - mx) ** 2; szz += (qz - mz) ** 2; sxz += (qx - mx) * (qz - mz); }
      const a = 0.5 * Math.atan2(2 * sxz, sxx - szz), rx = Math.cos(a), rz = Math.sin(a);
      let nx = -rz, nz = rx;
      // the row runs along a walk close by: face it; otherwise turn the backs to the nearest building
      const along = walk && walk[0] < 3 && Math.abs(rx * walk[3] + rz * walk[4]) > 0.8;
      const ref = along && toWalk ? toWalk : fromWall ? fromWall : toWalk;
      if (ref && nx * ref[0] + nz * ref[1] < 0) { nx = -nx; nz = -nz; }
      return yaw(nx, nz);
    }
    if (walk && walk[0] < 4) {
      // beside a walk: long side along it, front to it (on the walk's centre line: back to the nearest wall)
      let nx = -walk[4], nz = walk[3];
      const ref = toWalk || fromWall;
      if (ref && nx * ref[0] + nz * ref[1] < 0) { nx = -nx; nz = -nz; }
      return yaw(nx, nz);
    }
    if (fromWall && wall[0] < 25) {
      let nx = -wall[4], nz = wall[3];
      if (nx * fromWall[0] + nz * fromWall[1] < 0) { nx = -nx; nz = -nz; }
      return yaw(nx, nz);
    }
    if (toWalk) { let nx = -walk[4], nz = walk[3]; if (nx * toWalk[0] + nz * toWalk[1] < 0) { nx = -nx; nz = -nz; } return yaw(nx, nz); }
    return 0;
  });
}
