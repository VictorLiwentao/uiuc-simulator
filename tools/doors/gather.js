// Page side of tools/doors-check.mjs, first half: window.__doorGather(opts) lists every entrance the game knows and, for
// each, every triangle standing round it, in the door's own frame: u along the wall (to the right as you face it), y up,
// w out of the wall (0 = where the game says the door is). Load the page with ?allnow&keepcpu&nopool&noweld&nopack (plain,
// whole meshes). judge.js, the second half, says what is wrong with each. opts: only (doors whose name, key or id holds
// this text), box [x0, z0, x1, z1], extra (more places to look at: [{ name, x, z, nx, nz }]).
window.__doorGather = async function (o = {}) {
  const T = game.THREE, I = game.interiors;
  // ---------------------------------------------------------------- the entrances
  const recs = game.buildings.records, near = (d) => (!o.box || (d.x > o.box[0] && d.z > o.box[1] && d.x < o.box[2] && d.z < o.box[3]));
  const doors = [];
  for (const d of I.doors) {
    if (d.r) continue;                                   // (a hatch in the ground)
    const bi = I.bOf(d), x = d.ox ?? d.x, z = d.oz ?? d.z, r = bi !== undefined ? recs[bi] : null; if (!near({ x, z })) continue;
    if (o.only && !`${d.name} ${d.key} ${r ? r.id : ''}`.toLowerCase().includes(o.only)) continue;
    doors.push({ door: d, key: d.key + (d.kind === 'hero' && d.door ? ':' + d.door : ''), kind: d.kind, name: d.name, x, z, nx: d.nx, nz: d.nz, half: d.half,
      own: !!(d.own || (r && r.door && Math.hypot(r.door[0] - x, r.door[1] - z) < 1.6)), at: r && r.door ? r.door : null,
      osm: r ? r.id : null, step: d.kind === 'hall' && !d.noStep, leaf: d.leaf || null, walled: !!d.walled, back: d.back || 0, sub: d.home ? d.home.kind : d.shop ? d.shop.cat : d.hall ? d.hall.type : '',
      noPrompt: !!(d.when && !d.when(I.flags)) });
  }
  for (const d of o.extra || []) doors.push({ half: 1.3, kind: 'extra', key: 'x:' + d.name, ...d });
  // ---------------------------------------------------------------- which doors a map cell is near
  const C = 6, OUT = 8.5, IN = 6, HALF = 4.2, key = (i, j) => (i + 8192) * 16384 + j + 8192, cells = new Map();
  doors.forEach((d, k) => {
    const pts = [[-HALF, -IN], [HALF, -IN], [HALF, OUT], [-HALF, OUT]].map(([u, w]) => [d.x + u * d.nz + w * d.nx, d.z - u * d.nx + w * d.nz]);
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), z0 = Math.min(...pts.map(p => p[1])), z1 = Math.max(...pts.map(p => p[1]));
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const q = key(i, j); let a = cells.get(q); if (!a) cells.set(q, a = []); a.push(k); }
    d.t = [];   // triangles: 9 local coordinates, then mesh, colour, source, door kind of a generated wall
  });
  // ---------------------------------------------------------------- the meshes
  // what stands about for good (whether or not it is shown from where the camera is now); trees come from their list below
  const KEEP = /^(landmark:|buildings\/bchunk|buildings\/.*bdetail|props|street\/street:(props|dressing|strips|windows)|lamps|home-doors|hall-|morrow-fence|tunnel-hatches|cannon|sill|traffic)/;
  const meshes = [];
  game.scene.updateMatrixWorld(true);
  const list = [];
  game.scene.traverse(m => {
    if (!m.isMesh || m.isSkinnedMesh || !m.geometry || !m.geometry.attributes.position) return;
    const path = []; for (let q = m; q && q !== game.scene; q = q.parent) if (q.name) path.unshift(q.name);
    const name = path.join('/'); if (!KEEP.test(name)) return;
    list.push([m, name]);
  });
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), M = new T.Matrix4(), hit = [];
  let tris = 0, kept = 0;
  const near1 = (x0, x1, z0, z1) => {   // the doors whose cells this box touches
    hit.length = 0;
    const i0 = Math.floor(x0 / C), i1 = Math.floor(x1 / C), j0 = Math.floor(z0 / C), j1 = Math.floor(z1 / C);
    if ((i1 - i0) * (j1 - j0) > 4000) { for (let k = 0; k < doors.length; k++) if (doors[k].x > x0 - 9 && doors[k].x < x1 + 9 && doors[k].z > z0 - 9 && doors[k].z < z1 + 9) hit.push(k); return hit; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = cells.get(key(i, j)); if (q) for (const k of q) if (!hit.includes(k)) hit.push(k); }
    return hit;
  };
  for (const [m, name] of list) {
    const g = m.geometry, P = g.attributes.position, X = g.index, col = g.attributes.color, dk = g.attributes.aDoor, inf = g.attributes.aInfo, uv = g.attributes.uv, S = g.attributes.srcId, mats = [].concat(m.material), mt = mats[0];
    if (mt.depthWrite === false && mt.transparent) continue;   // (glows, decals of light)
    const r0 = g.drawRange.start, r1 = Math.min(X ? X.count : P.count, g.drawRange.start + g.drawRange.count);
    const id = meshes.length; let used = false;
    const base = mt.color ? mt.color : { r: 1, g: 1, b: 1 };
    const one = (mw, ic) => {
      const e = mw ? mw.elements : null;
      const get = (v, i) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (!e) { v.x = x; v.y = y; v.z = z; } else { v.x = e[0] * x + e[4] * y + e[8] * z + e[12]; v.y = e[1] * x + e[5] * y + e[9] * z + e[13]; v.z = e[2] * x + e[6] * y + e[10] * z + e[14]; } };
      for (let i = r0; i + 2 < r1; i += 3) {
        const ia = X ? X.getX(i) : i, ib = X ? X.getX(i + 1) : i + 1, ic2 = X ? X.getX(i + 2) : i + 2; tris++;
        get(a, ia); get(b, ib); get(c, ic2);
        const y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y); if (y0 > 7.5 || y1 < -1) continue;
        const ds = near1(Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)); if (!ds.length) continue;
        for (let q = 0; q < ds.length; q++) {
          const d = doors[ds[q]], L = [];
          let um = 1e9, uM = -1e9, wm = 1e9, wM = -1e9;
          for (const v of [a, b, c]) { const dx = v.x - d.x, dz = v.z - d.z, u = dx * d.nz - dz * d.nx, w = dx * d.nx + dz * d.nz; L.push(u, v.y, w); if (u < um) um = u; if (u > uM) uM = u; if (w < wm) wm = w; if (w > wM) wM = w; }
          if (uM < -HALF || um > HALF || wM < -IN || wm > OUT) continue;
          let R = base.r, G = base.g, B = base.b; if (col) { R *= col.getX(ia); G *= col.getY(ia); B *= col.getZ(ia); } if (ic) { R *= ic.r; G *= ic.g; B *= ic.b; }
          const rgb = (Math.round(Math.min(1, Math.sqrt(R)) * 255) << 16) | (Math.round(Math.min(1, Math.sqrt(G)) * 255) << 8) | Math.round(Math.min(1, Math.sqrt(B)) * 255);
          // (a generated wall: which door its shader draws, and how far along the wall this vertex is)
          d.t.push(...L, id, rgb, S ? S.getX(ia) : -1, dk ? dk.getY(ia) : -1); used = true; kept++;
        }
      }
    };
    if (m.isInstancedMesh) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      const bs = g.boundingSphere, cc = new T.Vector3(), clr = new T.Color();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, M); M.premultiply(m.matrixWorld); cc.copy(bs.center).applyMatrix4(M); const r = bs.radius * M.getMaxScaleOnAxis();
        if (!(r > 0) || !near1(cc.x - r, cc.x + r, cc.z - r, cc.z + r).length) continue;
        let ic = null; if (m.instanceColor) { m.getColorAt(i, clr); ic = clr; }
        one(M.clone(), ic);
      }
    } else {
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox.clone().applyMatrix4(m.matrixWorld);
      if (near1(bb.min.x, bb.max.x, bb.min.z, bb.max.z).length) { m.matrixWorld.determinant(); one(m.matrixWorld.equals(new T.Matrix4()) ? null : m.matrixWorld, null); }
    }
    if (used) { const ks = mats.map(q => (q.userData && q.userData.kind !== undefined ? q.userData.kind : -1)); meshes.push({ name, kind: ks[0], two: mt.side === 2, alpha: !!(mt.alphaTest || mt.alphaMap || mt.transparent), inst: !!m.isInstancedMesh, type: mt.type, col: base.getHexString ? base.getHexString() : '' }); }
    else meshes.push(null);
  }
  // ---------------------------------------------------------------- what stands in the way on foot, and the ways to the door
  const Cn = game.collision, Sf = game.surface, Tr = game.trees;
  const treesBy = (d) => {   // the map's trees and shrubs in front: [u, w, height, kind]
    const r = [], c = Tr.cell, gx = Math.floor(d.x / c), gz = Math.floor(d.z / c);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of Tr.grid.get((gx + i) + ',' + (gz + j)) || []) { const dx = Tr.x[k] - d.x, dz = Tr.z[k] - d.z, u = dx * d.nz - dz * d.nx, w = dx * d.nx + dz * d.nz; if (Math.abs(u) < 2 && w > -1 && w < 9) r.push([+u.toFixed(2), +w.toFixed(2), +Tr.h[k].toFixed(1), Tr.k[k]]); }
    return r;
  };
  for (const d of doors) {
    d.cols = []; const L = ([x, z]) => { const dx = x - d.x, dz = z - d.z; return [+(dx * d.nz - dz * d.nx).toFixed(2), +(dx * d.nx + dz * d.nz).toFixed(2)]; };
    Cn.near(d.x + d.nx * 3, d.z + d.nz * 3, (p) => { if (p.water || p.removed) return; const r = p.outer.map(L); if (Math.max(...r.map(q => q[0])) < -1.5 || Math.min(...r.map(q => q[0])) > 1.5 || Math.max(...r.map(q => q[1])) < -0.5 || Math.min(...r.map(q => q[1])) > 9) return; d.cols.push({ r, h: +p.h.toFixed(2), osm: p.rec ? p.rec.id : null, tag: p.src || null, n: r.length }); });
    if (game.trees) d.trees = treesBy(d);
    d.way = [0.8, 1.5, 2.5, 3.5, 5, 7, 9].map(w => [-0.6, 0, 0.6].map(u => Sf.road(d.x + d.nx * w + d.nz * u, d.z + d.nz * w - d.nx * u)));
  }
  return { doors, meshes, tris, kept };
};

// The arrival spots (src/spawns.js) of the places that are buildings: one that shows no door of its building within 32 m
// and 30 degrees of where it looks is reported, with the nearest door it could have shown.
window.__doorArrivals = function (doors) {
  const S = game.spawns, Cn = game.collision, out = [];
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  for (const P of game.hud.places) {
    const rings = S.footprints(P); if (!rings || !rings.length) continue;
    const s = S.find(P.name), dx = Math.sin(s.yaw), dz = -Math.cos(s.yaw); let best = null, seen = false;
    for (const d of doors) {
      if (Math.abs(d.x - s.x) > 160 || Math.abs(d.z - s.z) > 160 || !rings.some(r => r.some((p, i) => segD(d.x, d.z, p, r[(i + 1) % r.length]) < 5))) continue;
      const vx = d.x - s.x, vz = d.z - s.z, L = Math.hypot(vx, vz) || 1, off = Math.acos(Math.max(-1, Math.min(1, (vx * dx + vz * dz) / L))) * 57.3, face = -(vx * d.nx + vz * d.nz) / L;
      let clear = true; for (let t = 0.5; t < L - 1.2; t += 0.5) if (Cn.inside(s.x + vx / L * t, s.z + vz / L * t, 1.6)) { clear = false; break; }
      if (L < 32 && off < 30 && face > 0.2 && clear) { seen = true; break; }
      if (!best || L < best.L) best = { L, off, face, clear, d };
    }
    if (seen) continue;
    const b = best && best.d;
    out.push({ name: P.name, x: s.x, z: s.z, yaw: s.yaw, how: s.how || '', text: 'no door of it in view' + (b ? `: the nearest is ${best.L.toFixed(0)} m off, ${best.off.toFixed(0)} degrees aside${best.face < 0.2 ? ', on another wall' : ''}${best.clear ? '' : ', behind something'}; to face it stand at ${(b.x + b.nx * 11).toFixed(1)}, ${(b.z + b.nz * 11).toFixed(1)}, yaw ${Math.atan2(-b.nx, b.nz).toFixed(2)}` : ', and the game has none there') });
  }
  return out;
};

// can a player walk up to it? floods the walkable ground from just outside the door until it is some 19 m away
window.__doorReach = function (d) {
  const C = game.collision, S = 0.45, D = d.door; if (!D) return '';
  if (D.walled) return 'switched off: solid ground right outside (settleDoor in src/interiors/index.js)';
  const at = (i, j) => [D.x + D.nx * (1.2 + j * S) - D.nz * i * S, D.z + D.nz * (1.2 + j * S) + D.nx * i * S], seen = new Set(), q = [];
  const go = (i, j) => { const k = i * 4096 + j; if (seen.has(k)) return; seen.add(k); const [x, z] = at(i, j); if (!C.inside(x, z, 0.6)) q.push([i, j]); };
  for (const j of [0, 1, 2]) for (const i of [-1, 0, 1]) go(i, j);
  for (let k = 0; k < q.length && k < 9000; k++) { const [i, j] = q[k]; if (Math.hypot(i, j) > 42) return ''; go(i + 1, j); go(i - 1, j); go(i, j + 1); go(i, j - 1); }
  return 'nobody can walk up to it: closed in on every side';
};
