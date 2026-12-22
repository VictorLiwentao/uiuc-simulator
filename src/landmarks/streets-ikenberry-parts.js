// Buildings for streets-ikenberry.js (round 12): the procedural boxes still standing in the Ikenberry box.
//  - 102 E. Gregory (Street View May 2026): a four-storey motel-style apartment bar facing Gregory Drive, beige
//    vinyl siding, open walkway galleries on every upper floor along the south front on slim dark steel posts with
//    picket railings, a dark brown fascia under a flat roof, each flat a dark door and a pair of windows off the
//    gallery, window air conditioners; dark brown end walls; a black steel picket fence along the front lawn.
//  - Arbor Apartments, the block at Arbor Street (Street View May 2026): three storeys of orange-red brick under a
//    flat roof with a light metal coping (unlike its hipped neighbours), white-framed windows with sill AC units,
//    a small plain name board by the door.
//  - the house at 201 E. Gregory (w562917848) is gone: Street View (May 2026) shows a lawn under a big tree and a
//    chain-link lot behind, so its footprint is cleared and left as open ground.
//  - the brick storage garage north of Flagg Hall: one storey, three roll-up doors, a flat roof (satellite; no photo).
//  - the covered bike shelter beside Wassaja: a standing-seam shed roof on steel posts over two rows of hoops
//    (satellite shows a light roof strip there; inferred).
// Meshes: hall-kit's five buckets plus vinyl siding: 6 draw calls.
import { makeHall } from './hall-kit.js';

export const PART_IDS = ['w235244492', 'w245487801', 'w562917848', 'w974807572', 'w1472145370'];

export function* buildParts(kit) {
  const { THREE } = kit;
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const SD = { g: [], t: {}, col: '#d6ccb4' };
  const fp = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };
  const bbox = (ring) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; };
  let seed = 311; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ================================================================ 102 E. GREGORY
  try {
    const ring = fp('w235244492');
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring);
      const zf = 347.0;                       // the main south face (the outline's 1.2 m stub at the east end is the stair)
      const FL = [0, 3.05, 6.1, 9.15], TOP = 12.4, GD = 1.7;   // floor levels, wall top, gallery depth
      const SIDE = '#d8cdb3', DARK = '#4b3b30', FASC = '#3f342d', DOOR = '#2a2c2f', FR = '#ecebe6', POST = '#2e3032';
      const R = H.rectFrames(x0, x1, z0, zf);
      // south front: per flat (6.0 m) a door and two windows on each floor
      {
        const [F, L] = R.S, holes = [], wins = [], doors = [];
        const nb = Math.floor((L - 1) / 6.0), st = (L - 0.6) / nb;
        for (let f = 0; f < 4; f++) for (let k = 0; k < nb; k++) {
          const u = 0.3 + st * k, y = FL[f];
          const dU = u + 1.0; doors.push({ u0: dU, u1: dU + 0.95, y0: y + 0.02, y1: y + 2.1, D: 0.12, g: null });
          for (const wu of [u + 2.6, u + 4.2]) wins.push({ u0: wu, u1: wu + 1.15, y0: y + 0.95, y1: y + 2.2, D: 0.12, g: '#1d262b', rc: FR, rM: MT });
        }
        holes.push(...doors, ...wins);
        H.wall(SD, SIDE, F, 0, L, 0, TOP, 0, holes);
        yield;
        for (const h of doors) { H.fq(MT, DOOR, F, h.u0, h.u1, h.y0, h.y1, h.D); H.fbx(MT, '#b9b9b4', F, h.u1 - 0.18, h.u1 - 0.1, h.y0 + 0.95, h.y0 + 1.0, h.D - 0.06, h.D); }
        for (const h of wins) { H.sash(MT, FR, F, h, h.D - 0.02, 0.06, [(h.u0 + h.u1) / 2], []); if (rnd() < 0.3) H.fbx(MT, '#dcdcd6', F, h.u0 + 0.2, h.u0 + 0.85, h.y0 + 0.02, h.y0 + 0.42, -0.3, h.D); }
        yield;
        // galleries: slabs, fascia, posts, picket railings; the roof eave over the top gallery
        for (let f = 1; f <= 4; f++) {
          const y = f < 4 ? FL[f] : TOP;
          H.slab(f < 4 ? TR : MT, f < 4 ? '#b9b3a6' : FASC, F, -0.15, L + 0.15, y - 0.28, y, -GD, 0);
          H.slab(MT, FASC, F, -0.15, L + 0.15, y - 0.36, y - 0.08, -GD - 0.06, -GD + 0.02);
          if (f < 4) {
            H.slab(MT, POST, F, 0.1, L - 0.1, y + 0.96, y + 1.02, -GD + 0.08, -GD + 0.13);
            H.slab(MT, POST, F, 0.1, L - 0.1, y + 0.1, y + 0.14, -GD + 0.08, -GD + 0.13);
            for (let u = 0.2; u < L - 0.1; u += 0.22) H.fbx(MT, POST, F, u - 0.012, u + 0.012, y + 0.1, y + 0.98, -GD + 0.09, -GD + 0.115);
          }
        }
        yield;
        for (let u = 0.3; u <= L - 0.2; u += (L - 0.6) / Math.round((L - 0.6) / 6)) { H.fbx(MT, POST, F, u - 0.08, u + 0.08, 0, TOP, -GD + 0.02, -GD + 0.18); const p = F.P(u, 0, -GD + 0.1); kit.collideCircle(p[0], p[2], 0.12, 12); }
        // the stair at the east end (the outline's stub): an open steel stair up the galleries
        const sx0 = x1 - 3.5, sx1 = x1 - 0.4;
        for (let f = 0; f < 3; f++) for (let k = 0; k < 10; k++) { const y = FL[f] + (k + 1) * 0.305, x = sx0 + (f % 2 ? (9 - k) : k) * 0.3; H.bx(TR, '#a8a49c', x, x + 0.3, y - 0.05, y, zf + 0.1, zf + 1.1); }
        H.beam(MT, POST, [sx0, 0, zf + 1.15], [sx1, 3.05, zf + 1.15], 0.06, 0.25);
      }
      yield;
      // north and end walls: siding with windows (north) and dark brown ends
      {
        const [F, L] = R.N, wins = [];
        for (let f = 0; f < 4; f++) for (let u = 1.6; u + 1.2 < L - 0.8; u += 3.0) wins.push({ u0: u, u1: u + 1.15, y0: FL[f] + 0.95, y1: FL[f] + 2.2, D: 0.12, g: '#1d262b', rc: FR, rM: MT });
        H.wall(SD, SIDE, F, 0, L, 0, TOP, 0, wins); wins.forEach(h => H.sash(MT, FR, F, h, h.D - 0.02, 0.06, [(h.u0 + h.u1) / 2], []));
        for (const k of ['E', 'W']) { const [Fe, Le] = R[k]; H.wall(SD, DARK, Fe, 0, Le, 0, TOP, 0, []); H.fbx(MT, '#d8d2c2', Fe, Le / 2 - 0.6, Le / 2 + 0.6, 2.4, 2.9, -0.04, 0.0); }
        // the roof: dark membrane, a fascia band all round
        H.ext(RF, '#3d3e40', [[x0, z0], [x1, z0], [x1, zf], [x0, zf]], TOP - 0.3, TOP + 0.05);
        for (const k of ['N', 'E', 'W']) { const [Fe, Le] = R[k]; H.slab(MT, FASC, Fe, -0.15, Le + 0.15, TOP - 0.4, TOP + 0.08, -0.15, 0.05); }
        for (let x = x0 + 6; x < x1 - 4; x += 12) H.rtu(x, (z0 + zf) / 2, 1.2, 1.0, TOP + 0.05, 0.6, '#bdbdb8');
      }
      yield;
      // concrete walk under the galleries, the front lawn's black picket fence (gaps at both ends and the middle walk)
      H.hpave(TR, '#bcb6aa', x0 - 0.3, x1 + 0.3, zf, zf + GD + 0.2, 0.05);
      const zfe = 351.6, gaps = [[x0 - 2, x0 + 1.2], [(x0 + x1) / 2 - 1.0, (x0 + x1) / 2 + 1.0], [x1 - 4.2, x1 + 2]];
      let run = null;
      const flush = (a, b) => {
        if (b - a < 0.5) return;
        H.bx(MT, '#1b1c1e', a, b, 1.05, 1.1, zfe - 0.02, zfe + 0.02); H.bx(MT, '#1b1c1e', a, b, 0.12, 0.16, zfe - 0.02, zfe + 0.02);
        for (let x = a + 0.07; x < b; x += 0.14) H.bx(MT, '#1b1c1e', x - 0.012, x + 0.012, 0.08, 1.18, zfe - 0.012, zfe + 0.012);
        for (let x = a; x <= b + 0.01; x += 2.4) H.bx(MT, '#1b1c1e', Math.min(x, b) - 0.04, Math.min(x, b) + 0.04, 0, 1.25, zfe - 0.04, zfe + 0.04);
        kit.collideBox((a + b) / 2, zfe, b - a, 0.12, 0, 1.2);
      };
      for (let x = x0 - 1.5; x <= x1 + 1.5; x += 0.5) { const g = gaps.some(([a, b]) => x > a && x < b); if (!g && run === null) run = x; if (g && run !== null) { flush(run, x); run = null; } }
      if (run !== null) flush(run, x1 + 1.5);
      for (let x = x0 + 3; x < x1 - 3; x += 4.2 + rnd() * 2) kit.shrub(x, 0, zfe - 0.9, 0.8, 1.3, [0.88, 1.0, 0.86]);
    }
  } catch (e) { console.warn('ikenberry parts: 102 Gregory', e); }
  yield;

  // ================================================================ ARBOR APARTMENTS (the flat-roofed block)
  try {
    const ring = fp('w245487801');
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring);
      H.hall(ring, { floors: [0, 3.15, 6.3], top: 9.5, base: 0.55, brick: '#a4573c', bands: false, heads: false, bay: 3.2, ww: 1.4, sill: 0.95, head: 0.55, gSill: 0.95,
        doors: [[(x0 + x1) / 2, z1]], ac: 0.55, cope: '#e6e3dc', seed: 5, C: { stone: '#cdbfa2', frame: '#f2f0ea' } });
      // the plain name board on the front by the door
      const F = H.frame(x0, z1, 0, 1);
      H.fbx(MT, '#f2f0ea', F, 1.4, 3.6, 1.4, 2.2, -0.06, 0.0); H.fbx(MT, '#1d3a6e', F, 1.5, 3.5, 1.95, 2.1, -0.07, -0.06);
      H.letters(MT, '#1d3a6e', F, 'ARBOR APTS', 2.5, 1.55, 0.2, -0.065, 0.02);
      for (let x = x0 + 1.5; x < x1 - 1; x += 2.6) if (Math.abs(x - (x0 + x1) / 2) > 2.4) kit.shrub(x, 0, z1 + 0.9, 0.9, 1.2, [0.88, 1.0, 0.86]);
    }
  } catch (e) { console.warn('ikenberry parts: arbor', e); }
  yield;

  // ================================================================ 201 E. GREGORY: the house is gone (open lawn)
  try { kit.uncollideFootprint('w562917848'); } catch (e) { /* none */ }

  // ================================================================ STORAGE GARAGE NORTH OF FLAGG
  try {
    const ring = fp('w974807572');
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring);
      const top = 3.4, R = H.rectFrames(x0, x1, z0, z1);
      const doorsU = [], [F, L] = R.S;
      for (let k = 0; k < 3; k++) doorsU.push(L * (k + 0.5) / 3);
      H.wall(BR, '#7e4433', F, 0, L, 0, top, 0, doorsU.map(u => ({ u0: u - 1.5, u1: u + 1.5, y0: 0, y1: 2.6, D: 0.15, g: null, rc: '#cfc6b2', rM: TR })));
      for (const u of doorsU) { H.fq(MT, '#d9d9d4', F, u - 1.5, u + 1.5, 0, 2.6, 0.12); for (let y = 0.2; y < 2.6; y += 0.22) H.fbx(MT, '#bdbdb8', F, u - 1.5, u + 1.5, y, y + 0.03, 0.1, 0.12); }
      for (const k of ['N', 'E', 'W']) { const [Fe, Le] = R[k]; H.wall(BR, '#7e4433', Fe, 0, Le, 0, top, 0, k === 'N' && Le > 8 ? [{ u0: Le / 2 - 0.6, u1: Le / 2 + 0.6, y0: 1.6, y1: 2.4, D: 0.12, g: '#1d262b', rc: '#cfc6b2', rM: TR }] : []); }
      for (const k of ['N', 'S', 'E', 'W']) { const [Fe, Le] = R[k]; H.slab(TR, '#cfc6b2', Fe, -0.1, Le + 0.1, top, top + 0.25, -0.1, 0.3); }
      H.ext(RF, '#59595b', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top - 0.2, top + 0.12);
      H.hpave(TR, '#c3bdb2', x0 - 0.5, x1 + 0.5, z1, z1 + 2.2, 0.05);
    }
  } catch (e) { console.warn('ikenberry parts: garage', e); }
  yield;

  // ================================================================ WASSAJA BIKE SHELTER
  try {
    const ring = fp('w1472145370');
    if (ring) {
      // the long axis and its frame
      let best = 0, a = null, b = null; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; a = p; b = q; } }
      let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
      const ux = (b[0] - a[0]) / best, uz = (b[1] - a[1]) / best, vx = -uz, vz = ux;
      let wd = 0; for (const [x, z] of ring) wd = Math.max(wd, Math.abs((x - cx) * vx + (z - cz) * vz)); wd *= 2;
      const L = best, ang = Math.atan2(uz, ux);
      const W = (u, v) => [cx + ux * u + vx * v, cz + uz * u + vz * v];
      kit.uncollideFootprint('w1472145370');
      const m = new THREE.Matrix4().makeRotationY(-ang).setPosition(cx, 0, cz);
      const add = (M, g, c) => { kit.tint(g, c); g.applyMatrix4(m); M.g.push(g); };
      const bxL = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
      // concrete slab, posts along the back (-v) and front (+v), a shed roof sloping to the back
      add(TR, bxL(L + 0.6, 0.08, wd + 0.8, 0, 0, 0), '#c6c0b4');
      for (let u = -L / 2 + 0.3; u <= L / 2 - 0.29; u += (L - 0.6) / 4) for (const v of [-wd / 2 + 0.15, wd / 2 - 0.15]) {
        add(MT, bxL(0.1, v > 0 ? 2.75 : 2.35, 0.1, u, 0, v), '#3a3d40');
        const [px, pz] = W(u, v); kit.collideCircle(px, pz, 0.08, 2.6);
      }
      const roof = new THREE.BoxGeometry(L + 0.8, 0.06, wd + 1.0).rotateX(-Math.atan2(0.4, wd)).translate(0, 2.6, 0);
      add(MT, roof, '#9ea4a8');
      for (let u = -L / 2; u <= L / 2; u += 0.45) add(MT, new THREE.BoxGeometry(0.03, 0.04, wd + 1.0).rotateX(-Math.atan2(0.4, wd)).translate(u, 2.65, 0), '#8c9296');
      // back panel of perforated metal (dark), the hoops and bikes in two facing rows
      add(MT, bxL(L - 0.2, 1.4, 0.04, 0, 0.5, -wd / 2 + 0.1), '#4a4f53');
      const BC = ['#1f1f22', '#7a1d1d', '#1f3558', '#d9d9d6', '#3c6e47', '#8a8f94', '#c45a1d', '#2c6f8f'];
      const wheel = new THREE.CylinderGeometry(0.33, 0.33, 0.035, 10).rotateX(Math.PI / 2);
      const beam = (p, q, w) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), Lb = A.distanceTo(B); const g = new THREE.BoxGeometry(w, w, Lb); g.applyMatrix4(new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(0, 1, 0))); return g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); };
      for (let u = -L / 2 + 0.8; u < L / 2 - 0.5; u += 0.9) {
        // hoop across the shelter (along v)
        add(MT, bxL(0.045, 0.85, 0.045, u, 0, -0.35), '#9aa0a3'); add(MT, bxL(0.045, 0.85, 0.045, u, 0, 0.35), '#9aa0a3'); add(MT, bxL(0.045, 0.045, 0.75, u, 0.85, 0), '#9aa0a3');
        for (const s of [-1, 1]) if (rnd() < 0.75) {
          const col = BC[Math.floor(rnd() * BC.length)], bu = u + s * 0.2;
          // bike along v
          const parts = [[wheel.clone().rotateY(Math.PI / 2).translate(bu, 0.33, -0.52), '#151515'], [wheel.clone().rotateY(Math.PI / 2).translate(bu, 0.33, 0.52), '#151515'],
            [beam([bu, 0.33, -0.52], [bu, 0.33, -0.12], 0.035), col], [beam([bu, 0.33, -0.12], [bu, 0.78, 0.4], 0.04), col], [beam([bu, 0.33, -0.12], [bu, 0.82, -0.2], 0.04), col],
            [beam([bu, 0.82, -0.2], [bu, 0.78, 0.4], 0.04), col], [beam([bu, 0.33, 0.52], [bu, 0.86, 0.4], 0.035), col], [bxL(0.5, 0.03, 0.06, bu, 0.88, 0.38), '#1b1b1b']];
          for (const [g, c] of parts) add(MT, g, c);
        }
      }
      kit.collideBox(cx - vx * (wd / 2 - 0.1), cz - vz * (wd / 2 - 0.1), L - 0.2, 0.1, ang, 1.9);
      kit.collideBox(cx, cz, L - 1.2, 1.3, ang, 1.0);
    }
  } catch (e) { console.warn('ikenberry parts: bike shelter', e); }
  yield;

  // ---------------------------------------------------------------- meshes: hall-kit buckets plus siding
  const group = yield* H.finishSteps();
  {
    for (const [c, T] of Object.entries(SD.t)) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals(); kit.tint(g, c); SD.g.push(g); }
    if (SD.g.length) {
      SD.g.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); });
      const mesh = kit.merge(SD.g, kit.material({ color: '#ffffff', kind: 3, rough: 0.8, vertexColors: true }));
      mesh.name = 'ik-siding'; group.add(mesh);
    }
  }
  group.name = 'streets-ikenberry-parts';
  return group;
}
