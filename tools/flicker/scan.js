// Page side of tools/flicker-check.mjs: window.__zscan(Z) finds pairs of faces that face the same way, overlap, and lie
// within Z.sep of each other inside the box Z = { x0, x1, z0, z1, y0, y1, sep }, and returns them merged into clusters
// (one plane, nearby pairs) with their colours, materials, owning landmarks and, on a ?trace page, the source lines that
// drew each side. Load the page with ?keepcpu&nopool (pooled meshes share buffers by drawRange; released ones have no
// arrays). Left out: road ribbons against each other (one mesh that handles its own overlaps), same colour and material
// (an overlap you cannot see), different polygon offsets (layered on purpose), and faces sealed against an opposite one
// (a solid standing on another).
window.__zscan = function (Z) {
  const T = game.THREE, tris = [];
  const inBox = (p) => p.x >= Z.x0 && p.x <= Z.x1 && p.z >= Z.z0 && p.z <= Z.z1 && p.y >= Z.y0 && p.y <= Z.y1;
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3(), n = new T.Vector3();
  game.scene.updateMatrixWorld(true);
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  let meshes = 0;
  game.scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !shown(o)) return;
    const g = o.geometry, P = g && g.attributes.position; if (!P) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (bb.max.x < Z.x0 || bb.min.x > Z.x1 || bb.max.z < Z.z0 || bb.min.z > Z.z1) return;
    let path = []; for (let q = o; q; q = q.parent) path.unshift(q.name || q.type);
    const ps = path.join('/');
    if (/(^|\/)(ground|ground-mid|ground-far|sky|water)/.test(ps)) return;
    const lm = (ps.match(/landmark:[^/]*/) || [])[0];
    const mod = lm || path.filter(s => s && s !== 'Scene' && s !== 'Group' && s !== 'Mesh').slice(0, 2).join('/') || 'scene';
    meshes++;
    const C = g.attributes.color, I = g.index, m = o.matrixWorld, SRC = g.attributes.srcId, TAB = globalThis.__srcTab;
    const g__s = g.__s, g__src = g.__src;
    const r0 = g.drawRange.start, r1 = Math.min(I ? I.count : P.count, g.drawRange.start + g.drawRange.count);
    const mat = Array.isArray(o.material) ? 'multi' : (o.material.name || o.material.type) + (o.material.side === 2 ? ':DS' : '') + (o.material.polygonOffset ? ':PO' + o.material.polygonOffsetUnits : '');
    for (let i = r0; i + 2 < r1; i += 3) {
      const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
      va.fromBufferAttribute(P, ia).applyMatrix4(m); vb.fromBufferAttribute(P, ib).applyMatrix4(m); vc.fromBufferAttribute(P, ic).applyMatrix4(m);
      if (!inBox(va) && !inBox(vb) && !inBox(vc)) continue;
      n.crossVectors(ab.subVectors(vb, va), ac.subVectors(vc, va)); const A = n.length() / 2; if (A < 1e-4) continue; n.normalize();
      let col = '';
      if (C) { const r = C.getX(ia), gg = C.getY(ia), b = C.getZ(ia); col = '#' + [r, gg, b].map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join(''); }
      else if (o.material && o.material.color) col = '#' + o.material.color.getHexString();
      const sid = SRC ? SRC.getX(ia) : g__s && g__s.length * 3 === (I ? I.count : P.count) ? g__s[(i / 3) | 0] : g__src;
      const src = TAB && sid !== undefined ? TAB[sid] || '?' : '';
      tris.push({ src, a: va.toArray(), b: vb.toArray(), c: vc.toArray(), n: n.toArray(), A, col, mat, mod, po: o.material && o.material.polygonOffset ? o.material.polygonOffsetFactor * 100 + o.material.polygonOffsetUnits : 0, roads: mod === 'roads' || mod.startsWith('roads') });
    }
  });
  const bins = new Map();
  for (const t of tris) {
    const [nx, ny, nz] = t.n, az = Math.round(Math.atan2(nz, nx) * 180 / Math.PI), el = Math.round(Math.asin(Math.max(-1, Math.min(1, ny))) * 180 / Math.PI);
    const k = el > 88 ? 'up' : el < -88 ? 'down' : az + ',' + el;
    let b = bins.get(k); if (!b) bins.set(k, b = []); b.push(t);
  }
  function basis(nv) { const N = new T.Vector3(...nv), U = Math.abs(N.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0); const X = new T.Vector3().crossVectors(U, N).normalize(), Y = new T.Vector3().crossVectors(N, X); return [X, Y]; }
  const proj = (p, X, Y) => [p[0] * X.x + p[1] * X.y + p[2] * X.z, p[0] * Y.x + p[1] * Y.y + p[2] * Y.z];
  function area(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function clip(subject, clipper) {
    let out = subject; if (area(clipper) < 0) clipper = clipper.slice().reverse();
    for (let i = 0; i < clipper.length && out.length; i++) {
      const A = clipper[i], B = clipper[(i + 1) % clipper.length], inside = p => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) >= -1e-9;
      const inp = out; out = [];
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j], Q = inp[(j + 1) % inp.length], pi = inside(P), qi = inside(Q);
        if (pi) out.push(P);
        if (pi !== qi) { const dx = Q[0] - P[0], dy = Q[1] - P[1], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex; if (Math.abs(den) > 1e-12) { const s = ((A[0] - P[0]) * ey - (A[1] - P[1]) * ex) / den; out.push([P[0] + dx * s, P[1] + dy * s]); } }
      }
    }
    if (out.length < 3) return null;
    let cx = 0, cy = 0; for (const p of out) { cx += p[0]; cy += p[1]; }
    return { a: Math.abs(area(out)), c: [cx / out.length, cy / out.length] };
  }
  const clusters = []; let pairs = 0, sealed = 0;
  // a face pressed against an opposite-facing face in the same plane (one solid standing on another, a party wall) is
  // sealed in the joint: pairs whose overlap centre lies on such a face are not reported
  const oppKeys = (nv) => {
    const m = nv.map(v => -v), az = Math.round(Math.atan2(m[2], m[0]) * 180 / Math.PI), el = Math.round(Math.asin(Math.max(-1, Math.min(1, m[1]))) * 180 / Math.PI);
    if (el > 88) return ['up']; if (el < -88) return ['down'];
    const ks = []; for (const da of [-1, 0, 1]) for (const de of [-1, 0, 1]) { let a = az + da; if (a > 180) a -= 360; if (a <= -180) a += 360; ks.push(a + ',' + (el + de)); } return ks;
  };
  const inTri = (q, t) => { const [a, b, c] = t; const d = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]); const d1 = d(q, a, b), d2 = d(q, b, c), d3 = d(q, c, a); return !((d1 < -1e-6 || d2 < -1e-6 || d3 < -1e-6) && (d1 > 1e-6 || d2 > 1e-6 || d3 > 1e-6)); };
  for (const [k, list] of bins) {
    if (list.length < 2) continue;
    // (the plane's own direction from all its faces, not from whichever came first: a bin is 1-2 degrees wide)
    const N0 = k === 'up' ? [0, 1, 0] : k === 'down' ? [0, -1, 0] : (() => { const m = [0, 0, 0]; for (const t of list) for (let w = 0; w < 3; w++) m[w] += t.n[w] * t.A; const l = Math.hypot(...m); return m.map(v => v / l); })();
    const [X, Y] = basis(N0), O = list[0].a;
    const opp = []; for (const ok of oppKeys(N0)) for (const t of bins.get(ok) || []) opp.push(t);
    const oppP = opp.map(t => ({ d: N0[0] * (t.a[0] - O[0]) + N0[1] * (t.a[1] - O[1]) + N0[2] * (t.a[2] - O[2]), p: [t.a, t.b, t.c].map(q => proj(q, X, Y)) })).sort((a, b) => a.d - b.d);
    const sealedAt = (dd, c2) => {
      let lo = 0, hi = oppP.length; while (lo < hi) { const m = (lo + hi) >> 1; if (oppP[m].d < dd - 0.004) lo = m + 1; else hi = m; }
      for (let i = lo; i < oppP.length && oppP[i].d <= dd + 0.004; i++) if (inTri(c2, oppP[i].p)) return true;
      return false;
    };
    for (const t of list) { t.p = [t.a, t.b, t.c].map(p => proj(p, X, Y)); t.u0 = Math.min(t.p[0][0], t.p[1][0], t.p[2][0]); t.u1 = Math.max(t.p[0][0], t.p[1][0], t.p[2][0]); t.v0 = Math.min(t.p[0][1], t.p[1][1], t.p[2][1]); t.v1 = Math.max(t.p[0][1], t.p[1][1], t.p[2][1]); t.d = N0[0] * (t.a[0] - O[0]) + N0[1] * (t.a[1] - O[1]) + N0[2] * (t.a[2] - O[2]); }
    list.sort((a, b) => a.d - b.d);
    const cells = new Map(), mine = [];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      for (let j = i + 1; j < list.length && list[j].d - s.d <= Z.sep + 0.3; j++) {
        const t = list[j];
        if (s.n[0] * t.n[0] + s.n[1] * t.n[1] + s.n[2] * t.n[2] < 0.9995) continue;
        if (t.u0 >= s.u1 - 1e-3 || s.u0 >= t.u1 - 1e-3 || t.v0 >= s.v1 - 1e-3 || s.v0 >= t.v1 - 1e-3) continue;
        if (s.col === t.col && s.mat === t.mat) continue;
        if (s.roads && t.roads) continue;
        if (s.po !== t.po) continue;                       // different polygon offsets: layered on purpose
        const big = s.A >= t.A ? s : t, sm = big === s ? t : s;
        const psep = Math.abs([sm.a, sm.b, sm.c].reduce((q, v) => q + big.n[0] * (v[0] - big.a[0]) + big.n[1] * (v[1] - big.a[1]) + big.n[2] * (v[2] - big.a[2]), 0) / 3);
        if (psep > Z.sep) continue;
        const ov = clip(s.p, t.p); if (!ov || ov.a < 2e-4) continue;
        pairs++;
        // the overlap's centre back in world space
        const dd = (s.d + t.d) / 2;
        if (sealedAt(dd, ov.c)) { sealed++; continue; }
        const key = Math.floor(ov.c[0] / 4) + ',' + Math.floor(ov.c[1] / 4);
        let C = null;
        for (let du = -1; du <= 1 && !C; du++) for (let dv = -1; dv <= 1 && !C; dv++) {
          for (const q of cells.get((Math.floor(ov.c[0] / 4) + du) + ',' + (Math.floor(ov.c[1] / 4) + dv)) || []) if (Math.abs(q.d - dd) < 0.05) { C = q; break; }
        }
        if (!C) { C = { bin: k, n: N0.map(v => Math.round(v * 1000) / 1000), d: dd, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], area: 0, pairs: 0, sepMax: 0, sepMin: 9, cols: new Set(), mods: new Set(), mats: new Set() }; mine.push(C); }
        const ck = key; let a = cells.get(ck); if (!a) cells.set(ck, a = []); if (!a.includes(C)) a.push(C);
        for (const q of [sm.a, sm.b, sm.c]) for (let w = 0; w < 3; w++) { C.lo[w] = Math.min(C.lo[w], q[w]); C.hi[w] = Math.max(C.hi[w], q[w]); }
        C.area += ov.a; C.pairs++; C.sepMax = Math.max(C.sepMax, psep); C.sepMin = Math.min(C.sepMin, psep);
        C.cols.add(s.col); C.cols.add(t.col); if (s.src || t.src) { C.srcs = C.srcs || new Map(); const k = [s.src, t.src].sort().join('  ||  '); C.srcs.set(k, (C.srcs.get(k) || 0) + ov.a); } C.mods.add(s.mod); C.mods.add(t.mod); C.mats.add(s.mat); C.mats.add(t.mat);
      }
    }
    clusters.push(...mine);
  }
  const r1 = v => Math.round(v * 100) / 100;
  return { meshes, tris: tris.length, pairs, sealed, clusters: clusters.map(C => ({ bin: C.bin, n: C.n, lo: C.lo.map(r1), hi: C.hi.map(r1), area: r1(C.area), pairs: C.pairs, sepMax: Math.round(C.sepMax * 10000) / 10000, sepMin: Math.round(C.sepMin * 10000) / 10000, cols: [...C.cols].slice(0, 4), mods: [...C.mods], mats: [...C.mats], srcs: C.srcs ? [...C.srcs].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + '  (' + v.toFixed(2) + ' m2)') : [] })) };
};
