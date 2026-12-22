// Helpers for campustown-towers-north.js (not a landmark itself; never listed in index.js MODULES).
// Built on hall-kit's five vertex-tinted buckets (BR brick, TR panels / precast / concrete, GL glass, MT metal and
// window frames, RF roofing), so the whole module stays at five merged meshes plus the parked cars.
//
// The workhorse is tower(): a facade generator for the mid-rise student blocks. Every edge of an outline (and of its
// courtyards) is cut into bays; every bay of every storey is a cell with a paint (brick, fibre-cement panel...) and an
// opening type (window, paired window, recessed or projecting balcony, storefront, shop door, louvre, garage...).
// Neighbouring cells of one paint are merged into one wall shape with real holes (reveals, glass set back, frames),
// and identical storeys are merged vertically, so a six-storey block costs about 20 triangles per window.
export function makeTowerParts(kit, H) {
  const { THREE } = kit;
  const V2 = THREE.Vector2;
  const { BR, TR, GL, MT, RF } = H;

  const C = {
    glass: '#1e272d', glassS: '#2a3943', glassR: '#33424b', frameW: '#eceeea', frameD: '#2c3034', frameG: '#7b8186',
    precast: '#cfc6b4', conc: '#c3bdb2', paveL: '#cbc6bb', roof: '#8e9092', roofD: '#6c6f71', cope: '#b9b6ae', rtu: '#b6b9b9',
  };

  // ---------------------------------------------------------------- geometry basics
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const area = (r) => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
  // drop near-duplicate and collinear points (OSM outlines are full of them)
  function clean(r, tol = 0.25) {
    let p = r.filter((q, i) => { const n = r[(i + 1) % r.length]; return Math.hypot(n[0] - q[0], n[1] - q[1]) > 0.05; });
    for (let pass = 0; pass < 3; pass++) {
      const out = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, d = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L;
        if (d > tol) out.push(b);
      }
      if (out.length < 3) break; p = out;
    }
    return p;
  }
  // edges of a ring with frames whose normal points away from the solid (out of the outline, or into a courtyard)
  function edges(ring, court = false) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let nx = tz, nz = -tx;
      const inside = pip((a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05, ring);
      if (inside !== court) { nx = -nx; nz = -nz; }
      const dx = nz, dz = -nx, o = dx * tx + dz * tz > 0 ? a : b;
      out.push({ F: H.frame(o[0], o[1], nx, nz), L, a, b, i, court, nx, nz, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 });
    }
    return out;
  }
  // the back of a parapet round a roof (or round a courtyard), dp metres in from the wall face, from y0 to y1
  function upstand(M, c, ring, y0, y1, dp, court = false) {
    const r = kit.offset(ring, court ? dp : -dp);
    for (const e of edges(ring, court)) { const a = r[e.i], b = r[(e.i + 1) % r.length]; H.quad(M, c, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [-e.nx, 0, -e.nz]); }
  }
  // oriented rectangle of a ring: centre, axis angle (long side), half sizes
  function obb(ring) {
    let best = 0, ang = 0;
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } }
    const c = Math.cos(ang), s = Math.sin(ang); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    return { cx: uc * c - vc * s, cz: uc * s + vc * c, ang, c, s, hu: (u1 - u0) / 2, hv: (v1 - v0) / 2, W: (x, z) => [x * c - z * s, x * s + z * c] };
  }
  const rotRect = (o, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const p = o.W(u, v); return [o.cx + p[0], o.cz + p[1]]; });

  // ---------------------------------------------------------------- walls with openings
  // a rectangle of wall u0..u1 x y0..y1 on frame F (paint M, c) with rectangular holes [{u0,u1,y0,y1}] cut through it
  function holed(M, c, F, u0, u1, y0, y1, holes, dep = 0) {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    if (!holes.length) { H.fq(M, c, F, u0, u1, y0, y1, dep); return; }
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) {
      const a = Math.max(h.u0, u0 + 0.004), b = Math.min(h.u1, u1 - 0.004), ya = Math.max(h.y0, y0 + 0.004), yb = Math.min(h.y1, y1 - 0.004);
      if (b - a > 0.02 && yb - ya > 0.02) sh.holes.push(new THREE.Path([new V2(a, ya), new V2(b, ya), new V2(b, yb), new V2(a, yb)]));
    }
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(F.m); H.add(M, g, c);
  }
  // the four reveal faces of an opening, D deep
  function reveals(M, c, F, h, D, skipBottom = false) {
    const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
    for (let i = 0; i < 4; i++) {
      if (i === 0 && skipBottom) continue;
      const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      H.quad(M, c, F.P(a[0], a[1], 0), F.P(b[0], b[1], 0), F.P(b[0], b[1], D), F.P(a[0], a[1], D), [F.d[0] * (cu - mu), cy - my, F.d[2] * (cu - mu)]);
    }
  }
  // a proud slab: front, top, bottom and both ends (d0 < 0 is in front of the face)
  const slab = (M, c, F, u0, u1, y0, y1, d0, d1 = 0) => H.slab(M, c, F, u0, u1, y0, y1, d0, d1);
  // a slab with only front and top (sills, copings seen from below rarely)
  function lip(M, c, F, u0, u1, y0, y1, d0, d1 = 0) { H.fq(M, c, F, u0, u1, y0, y1, d0); H.hq(M, c, F, u0, u1, y1, d0, d1, 1); }
  // railing in front of an opening at depth dep (negative = proud): top rail, bottom rail, pickets
  // railing in front of an opening: a cap rail, a picket screen (one darkened pane reads as pickets at a distance; real
  // pickets only when n is given), end posts
  function railing(F, u0, u1, y, dep, col, h = 1.05, n = 0) {
    H.fq(MT, col, F, u0, u1, y + h - 0.07, y + h, dep - 0.03); H.hq(MT, col, F, u0, u1, y + h, dep - 0.03, dep + 0.03, 1);
    if (n) { for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; H.fq(MT, col, F, u - 0.017, u + 0.017, y + 0.08, y + h - 0.06, dep); } H.fq(MT, col, F, u0, u1, y + 0.08, y + 0.13, dep); }
    else { const c = new THREE.Color(col).multiplyScalar(0.62).getStyle(); H.fq(MT, '#' + new THREE.Color(c).getHexString(), F, u0, u1, y + 0.08, y + h - 0.07, dep); }
    for (const u of [u0, u1]) H.fq(MT, col, F, u - 0.03, u + 0.03, y, y + h, dep - 0.01);
  }
  // glass-panel railing (a dark tinted pane between rails)
  function glassRail(F, u0, u1, y, dep, col, h = 1.05) {
    H.fbx(MT, col, F, u0, u1, y + h - 0.06, y + h, dep - 0.03, dep + 0.03);
    H.fq(GL, C.glassR, F, u0 + 0.03, u1 - 0.03, y + 0.08, y + h - 0.06, dep);
    for (const u of [u0, u1]) H.fq(MT, col, F, u - 0.03, u + 0.03, y, y + h, dep - 0.01);
  }

  // ---------------------------------------------------------------- the facade generator
  // S: {
  //   Y: [0, y1, ..., yRoof]   storey floor levels (Y[n] = roof slab)
  //   par: parapet height above Y[n] (paint per bay = top storey's), bay: target bay width
  //   paints: { key: [bucket, colour] }
  //   cell(f, e, k, nb, ctx) -> { p, t, w, ... } per storey f, edge e (with .court), bay k of nb  (ctx: {u0, u1, L})
  //     t: 'w' window (w width), 'w2' paired window, 'b' recessed balcony, 'bp' projecting balcony, 's' storefront,
  //        'd' shop / lobby door, 'l' louvre, 'g' garage opening, 'n' solid, 'x' nothing (cell left open)
  //   frame (reveal colour), glass, sill (precast sill colour or null), sillH (default 0.85), headD (default 0.55)
  //   lo: true for cheap windows (reveal, glass, no mullions); courtyard walls are always cheap
  //   balc: { in: colour, rail: colour, glassRail: bool, slab: colour }
  //   store: { frame, glass, sill (base height), canopy colour }
  // }
  function tower(outer, holes, S) {
    const Y = S.Y, n = Y.length - 1, par = S.par ?? 0.9, top = Y[n] + par, bay = S.bay ?? 3.2;
    const all = edges(outer, false).concat(...(holes || []).map(h => edges(h, true)));
    const sillH = S.sillH ?? 0.85, headD = S.headD ?? 0.55, frame = S.frame || C.frameW, glass = S.glass || C.glass;
    const B = S.balc || {}, ST = S.store || {};
    for (const e of all) {
      const { F, L } = e;
      const nb = L < 1.6 ? 1 : Math.max(1, Math.round(L / (e.court ? (S.courtBay || bay * 1.15) : bay))), bw = L / nb;
      // rows of cells
      const rows = [];
      for (let f = 0; f <= n; f++) {
        const row = [];
        for (let k = 0; k < nb; k++) {
          const wp = F.P((k + 0.5) * bw, 0), ctx = { u0: k * bw, u1: (k + 1) * bw, L, top: f === n, wx: wp[0], wz: wp[2] };
          let c = f === n ? { t: 'n' } : (L < 1.6 ? { t: 'n' } : S.cell(f, e, k, nb, ctx) || { t: 'n' });
          if (f === n) { const below = S.cell(n - 1, e, k, nb, ctx) || {}; c.p = S.parP ? S.parP(e, k, nb, below) : below.p; }
          if (!c.p) c.p = S.cell(Math.max(0, Math.min(f, n - 1)), e, 0, nb, ctx)?.p || Object.keys(S.paints)[0];
          row.push({ ...c, u0: ctx.u0, u1: ctx.u1, k });
        }
        rows.push(row);
      }
      // openings of one cell (relative to its storey) -> {holes, draw()}
      const openings = (f, c) => {
        const y0 = Y[f], y1 = f < n ? Y[f + 1] : top, um = (c.u0 + c.u1) / 2, cw = c.u1 - c.u0, out = [];
        const lo = S.lo || e.court || !!c.lo;
        const sh = c.sill ?? sillH, hd = y1 - (c.head ?? headD);
        switch (c.t) {
          case 'w': case 'w2': {
            const w = Math.min(cw - 0.35, c.w ?? (c.t === 'w2' ? (S.w2 ?? 2.0) : (S.ww ?? 1.25)));
            const shift = c.off ?? 0;
            out.push({ u0: um + shift - w / 2, u1: um + shift + w / 2, y0: y0 + sh, y1: hd, kind: 'win', w2: c.t === 'w2', lo });
            break;
          }
          case 'b': { const w = Math.min(cw - 0.5, c.w ?? 2.6); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + 0.02, y1: y1 - (c.head ?? 0.35), kind: 'balc' }); break; }
          case 'bp': { const w = Math.min(cw - 0.5, c.w ?? 1.7); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + 0.02, y1: y0 + 2.35, kind: 'bdoor', bw: Math.min(cw - 0.2, c.bw ?? 2.8) }); break; }
          case 's': { const m = c.m ?? 0.28; out.push({ u0: c.u0 + m, u1: c.u1 - m, y0: y0 + (ST.sill ?? 0.45), y1: y1 - (c.head ?? 0.75), kind: 'store' }); break; }
          case 'd': { const m = c.m ?? 0.28, w = Math.min(cw - 2 * m, c.w ?? cw); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + (c.sill ?? 0.002), y1: y1 - (c.head ?? 0.75), kind: 'door', dw: c.dw ?? 1.9, name: c.name }); break; }
          case 'l': { const w = Math.min(cw - 0.6, c.w ?? 1.8); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + (c.sill ?? 1.2), y1: y0 + (c.sill ?? 1.2) + (c.h ?? 1.0), kind: 'louvre' }); break; }
          case 'g': { const w = Math.min(cw - 0.4, c.w ?? cw - 0.6); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + 0.002, y1: y0 + (c.h ?? 2.5), kind: 'garage' }); break; }
          case 'od': { const w = Math.min(cw - 0.5, c.w ?? 3.2); out.push({ u0: um - w / 2, u1: um + w / 2, y0: y0 + 0.002, y1: y0 + (c.h ?? 3.2), kind: 'odoor', col: c.col }); break; }
        }
        for (const o of out) { if (c.fr) o.fr = c.fr; if (c.gc) o.gc = c.gc; if (c.gd) o.gd = c.gd; if (c.posts) o.posts = c.posts; }
        return out;
      };
      // merge identical storeys vertically, same-paint cells horizontally
      const sig = (row) => row.map(c => c.p + '|' + (c.t === 'x' ? 'x' : '')).join(',');
      let f0 = 0;
      while (f0 <= n) {
        let f1 = f0;
        if (f0 > 0) while (f1 + 1 <= n && sig(rows[f1 + 1]) === sig(rows[f0])) f1++;
        const yA = Y[f0], yB = f1 === n ? top : Y[f1 + 1];
        const row = rows[f0];
        let k = 0;
        while (k < nb) {
          let k1 = k; while (k1 + 1 < nb && row[k1 + 1].p === row[k].p && row[k1 + 1].t !== 'x' && row[k].t !== 'x') k1++;
          if (row[k].t !== 'x') {
            const [M, col] = S.paints[row[k].p] || [TR, '#ccc'];
            const hs = [];
            for (let f = f0; f <= f1; f++) for (let kk = k; kk <= k1; kk++) for (const o of openings(f, rows[f][kk])) hs.push(o);
            holed(M, col, F, row[k].u0, row[k1].u1, yA, yB, hs);
            for (const h of hs) drawOpening(F, h, M, col, S, frame, glass, B, ST);
          }
          k = k1 + 1;
        }
        f0 = f1 + 1;
      }
      // precast sills under windows
      if (S.sill) for (let f = 1; f < n; f++) for (const c of rows[f]) for (const o of openings(f, c)) if (o.kind === 'win' && !o.lo) lip(TR, S.sill, F, o.u0 - 0.06, o.u1 + 0.06, o.y0 - 0.09, o.y0, -0.06, 0.04);
      if (S.onEdge) S.onEdge(e, F, L, rows, bw);
    }
    // parapet coping and roof
    if (S.roof !== false) {
      const hs = (holes || []).map(h => kit.offset(h, 0.12));
      H.ext(RF, S.roofC || C.roof, kit.offset(outer, -0.12), Y[n] - 0.3, Y[n] + 0.12, hs);
      if (par > 0.05) {
        // the roof side of the parapet (seen from the roof, and from higher neighbours): the roofing turned up it
        upstand(RF, S.roofC || C.roof, outer, Y[n] + 0.1, top, 0.26); for (const h of holes || []) upstand(RF, S.roofC || C.roof, h, Y[n] + 0.1, top, 0.26, true);
        H.ext(TR, S.copeC || C.cope, kit.offset(outer, S.copeOut ?? 0.06), top, top + 0.12, [kit.offset(outer, -0.29)]);   // (a tower's own coping slab reaches 0.3)
        for (const h of holes || []) H.ext(TR, S.copeC || C.cope, kit.offset(h, 0.3), top, top + 0.12, [kit.offset(h, -0.06)]);
      }
    }
    return { top, Y };
  }

  function drawOpening(F, h, M, col, S, frame, glass, B, ST) {
    switch (h.kind) {
      case 'win': {
        const D = 0.16; frame = h.fr || frame; glass = h.gc || glass;
        reveals(MT, frame, F, h, D, true);
        H.fq(GL, glass, F, h.u0, h.u1, h.y0, h.y1, D);
        if (!h.lo) {
          const um = (h.u0 + h.u1) / 2, ft = 0.05;
          if (h.w2 || h.u1 - h.u0 > 1.5) H.fq(MT, frame, F, um - ft, um + ft, h.y0, h.y1, D - 0.02);
          if (h.u1 - h.u0 >= 1.2) H.fq(MT, frame, F, h.u0, h.u1, h.y0 + (h.y1 - h.y0) * 0.36 - ft, h.y0 + (h.y1 - h.y0) * 0.36 + ft, D - 0.02);
        }
        break;
      }
      case 'balc': {
        frame = h.fr || frame;
        const D = B.d ?? 1.5, inC = B.in || '#9aa1a5';
        reveals(TR, inC, F, h, D);
        H.fq(TR, inC, F, h.u0, h.u1, h.y0, h.y1, D);
        const dw = Math.min(1.8, h.u1 - h.u0 - 0.5), um = (h.u0 + h.u1) / 2 - 0.2;
        H.fq(GL, glass, F, um - dw / 2, um + dw / 2, h.y0, h.y0 + 2.25, D - 0.025);
        H.fq(MT, frame, F, um - 0.04, um + 0.04, h.y0, h.y0 + 2.25, D - 0.04);   // in front of the glass (2.5 cm off the back)
        H.fq(MT, frame, F, um - dw / 2 - 0.06, um + dw / 2 + 0.06, h.y0 + 2.25, h.y0 + 2.32, D - 0.04);
        if (B.glassRail) glassRail(F, h.u0, h.u1, h.y0, 0.06, B.rail || '#5c6368'); else railing(F, h.u0, h.u1, h.y0, 0.06, B.rail || '#5c6368');
        break;
      }
      case 'bdoor': {
        frame = h.fr || frame;
        const D = 0.16, um = (h.u0 + h.u1) / 2;
        reveals(MT, frame, F, h, D, true);
        H.fq(GL, glass, F, h.u0, h.u1, h.y0, h.y1, D);
        H.fq(MT, frame, F, um - 0.04, um + 0.04, h.y0, h.y1, D - 0.02);
        const bw = h.bw, d0 = -(B.d ?? 1.5), u0 = um - bw / 2, u1 = um + bw / 2;
        slab(TR, B.slab || C.conc, F, u0, u1, h.y0 - 0.22, h.y0 - 0.02, d0, 0);
        const rc = B.rail || '#e8e8e4';
        if (B.glassRail) glassRail(F, u0, u1, h.y0 - 0.02, d0, rc); else railing(F, u0, u1, h.y0 - 0.02, d0, rc);
        // side rails (seen edge-on mostly): top rail only plus a mesh pane
        for (const u of [u0, u1]) {
          const a = F.P(u, h.y0 + 1.0, d0), b = F.P(u, h.y0 + 1.0, 0);
          H.beam(MT, rc, a, b, 0.05, 0.06);
          const s = u === u0 ? -1 : 1;
          H.quad(B.glassRail ? GL : MT, B.glassRail ? C.glassR : rc, F.P(u, h.y0 + 0.08, d0), F.P(u, h.y0 + 0.08, 0), F.P(u, h.y0 + 0.97, 0), F.P(u, h.y0 + 0.97, d0), [F.d[0] * s, 0, F.d[2] * s]);
        }
        break;
      }
      case 'store': {
        const D = 0.22, fc = ST.frame || C.frameD;
        reveals(MT, fc, F, h, D);
        H.fq(GL, ST.glass || C.glassS, F, h.u0, h.u1, h.y0, h.y1, D);
        const w = h.u1 - h.u0, nm = Math.max(1, Math.round(w / 1.6));
        for (let i = 1; i < nm; i++) { const u = h.u0 + w * i / nm; H.fq(MT, fc, F, u - 0.04, u + 0.04, h.y0, h.y1, D - 0.02); }
        const yt = Math.min(h.y1 - 0.3, h.y0 + 2.3);
        if (h.y1 - h.y0 > 2.9) H.fq(MT, fc, F, h.u0, h.u1, yt - 0.04, yt + 0.04, D - 0.02);
        break;
      }
      case 'door': {
        const D = 0.3, fc = ST.frame || C.frameD, um = (h.u0 + h.u1) / 2, dw = Math.min(h.dw, h.u1 - h.u0);
        reveals(MT, fc, F, h, D, true);
        H.fq(GL, ST.glass || C.glassS, F, h.u0, h.u1, h.y0, h.y1, D);
        const yt = Math.min(h.y1 - 0.25, 2.45 + h.y0);
        H.fq(MT, fc, F, h.u0, h.u1, yt - 0.05, yt + 0.05, D - 0.02);
        H.door(F, um, D - 0.01, { w: dw + 0.09, h: yt + 0.05 - h.y0, y0: h.y0, frame: fc, pull: 'bar', glass: ST.glass || C.glassS });
        const w = h.u1 - h.u0, nm = Math.max(1, Math.round(w / 1.6));
        for (let i = 1; i < nm; i++) { const u = h.u0 + w * i / nm; if (Math.abs(u - um) > dw / 2 + 0.1) H.fq(MT, fc, F, u - 0.04, u + 0.04, h.y0, h.y1, D - 0.02); }
        if (ST.canopy !== false) {
          const cy = h.y1 + 0.12, cc = ST.canopy || '#2f3336';
          slab(MT, cc, F, h.u0 - 0.4, h.u1 + 0.4, cy, cy + 0.22, -(ST.canopyD ?? 1.5), 0);
        }
        if (h.name) sign(F, h.name, um, h.y1 + 0.42, Math.min(0.5, (h.u1 - h.u0 + 1.6) / Math.max(4, h.name.length) * 1.25), ST.signC || '#f2f0ea', -0.06);
        break;
      }
      case 'louvre': {
        const D = 0.12;
        reveals(MT, '#5d6265', F, h, D);
        H.fq(MT, '#3a3e41', F, h.u0, h.u1, h.y0, h.y1, D);
        const ns = Math.max(3, Math.round((h.y1 - h.y0) / 0.14));
        for (let i = 0; i < ns; i++) { const y = h.y0 + (h.y1 - h.y0) * (i + 0.5) / ns; H.quad(MT, '#80868a', F.P(h.u0, y - 0.035, D * 0.3), F.P(h.u1, y - 0.035, D * 0.3), F.P(h.u1, y + 0.035, 0.02), F.P(h.u0, y + 0.035, 0.02), [F.n[0], 0.7, F.n[2]]); }
        break;
      }
      case 'odoor': {
        const D = 0.14, dc = h.col || '#e9eae6';
        reveals(MT, '#9ea2a4', F, h, D, true);
        H.fq(MT, dc, F, h.u0, h.u1, h.y0, h.y1, D);
        const ns = Math.max(3, Math.round((h.y1 - h.y0) / 0.55));
        for (let i = 1; i < ns; i++) { const y = h.y0 + (h.y1 - h.y0) * i / ns; H.fq(MT, '#b7bab8', F, h.u0, h.u1, y - 0.025, y + 0.025, D - 0.01); }
        if (h.y1 - h.y0 > 2.5) H.fq(GL, C.glassS, F, h.u0 + 0.3, h.u1 - 0.3, h.y0 + (h.y1 - h.y0) * 0.55, h.y0 + (h.y1 - h.y0) * 0.66, D - 0.012);
        break;
      }
      case 'garage': {
        // a garage mouth or an open carport under the building: reveals, a dark back wall gd deep, a concrete floor, a
        // lighter soffit, and (posts) steel columns along the mouth
        const D = h.gd ?? 3.0;
        reveals(TR, '#56595b', F, h, D, true);
        H.fq(TR, '#2a2c2e', F, h.u0, h.u1, h.y0, h.y1, D);
        H.hq(TR, '#6a6c6c', F, h.u0, h.u1, h.y0 + 0.01, 0, D, 1);
        if (h.posts) { const np = Math.max(1, Math.round((h.u1 - h.u0) / 3.2)); for (let i = 1; i < np; i++) { const u = h.u0 + (h.u1 - h.u0) * i / np; H.fbx(MT, h.posts, F, u - 0.12, u + 0.12, h.y0, h.y1, 0.15, 0.39); } }
        break;
      }
    }
  }

  // ---------------------------------------------------------------- lettering (stroke font, 2 triangles a stroke)
  const FONT = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]], B: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0.75, 1, 0.9, 0.85], [0.9, 0.85, 0.9, 0.62], [0.9, 0.62, 0.75, 0.5], [0, 0.5, 0.75, 0.5], [0.75, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.82, 0], [0, 0, 0.82, 0]],
    C: [[1, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.7, 0], [0.7, 0, 0, 0]],
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5]],
    G: [[1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 1, 0], [1, 0, 1, 0.45], [1, 0.45, 0.55, 0.45]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1], [0.2, 1, 0.8, 1], [0.2, 0, 0.8, 0]], J: [[1, 1, 1, 0.2], [1, 0.2, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.25]],
    K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.32, 0.6, 1, 0]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.4], [0.5, 0.4, 1, 1], [1, 1, 1, 0]],
    N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 0.8], [1, 0.8, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0]],
    P: [[0, 0, 0, 1], [0, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.6], [1, 0.6, 0.85, 0.45], [0.85, 0.45, 0, 0.45]],
    Q: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 0.8], [1, 0.8, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.6, 0.3, 1.05, -0.08]],
    R: [[0, 0, 0, 1], [0, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.65], [1, 0.65, 0.85, 0.5], [0.85, 0.5, 0, 0.5], [0.4, 0.5, 1, 0]],
    S: [[1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.85], [0, 0.85, 0, 0.65], [0, 0.65, 0.15, 0.5], [0.15, 0.5, 0.85, 0.5], [0.85, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0.15, 0], [0.15, 0, 0, 0.15]],
    T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], U: [[0, 1, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 1]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]],
    W: [[0, 1, 0.22, 0], [0.22, 0, 0.5, 0.6], [0.5, 0.6, 0.78, 0], [0.78, 0, 1, 1]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]],
    "'": [[0.5, 1, 0.45, 0.75]], '.': [[0.4, 0, 0.6, 0]], '&': [[1, 0, 0.2, 0.75], [0.2, 0.75, 0.35, 1], [0.35, 1, 0.6, 0.8], [0.6, 0.8, 0, 0.25], [0, 0.25, 0.2, 0], [0.2, 0, 0.6, 0], [0.6, 0, 1, 0.4]], '-': [[0.15, 0.5, 0.85, 0.5]], '/': [[0, 0, 1, 1]],
    '0': [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]], '1': [[0.3, 0.8, 0.55, 1], [0.55, 1, 0.55, 0], [0.25, 0, 0.85, 0]],
    '2': [[0, 0.8, 0.2, 1], [0.2, 1, 0.8, 1], [0.8, 1, 1, 0.8], [1, 0.8, 1, 0.6], [1, 0.6, 0, 0], [0, 0, 1, 0]], '3': [[0, 1, 1, 1], [1, 1, 0.45, 0.55], [0.45, 0.55, 0.85, 0.55], [0.85, 0.55, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0, 0]],
    '4': [[0.75, 0, 0.75, 1], [0.75, 1, 0, 0.3], [0, 0.3, 1, 0.3]], '5': [[1, 1, 0, 1], [0, 1, 0, 0.55], [0, 0.55, 0.8, 0.55], [0.8, 0.55, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.8, 0], [0.8, 0, 0, 0]],
    '6': [[0.9, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.5], [1, 0.5, 0, 0.5]], '7': [[0, 1, 1, 1], [1, 1, 0.35, 0]],
    '8': [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0], [0, 0.52, 1, 0.52]], '9': [[1, 0.5, 0, 0.5], [0, 0.5, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0.1, 0]],
  };
  // plain-text letters on frame F centred at u, baseline y, cap height hgt, at depth dep (negative = proud)
  function sign(F, text, uc, yb, hgt, col = '#f2f0ea', dep = -0.04, M = MT) {
    const T = text.toUpperCase().replace(/[ÉÈ]/g, 'E'), pitch = hgt * 0.92, lw = hgt * 0.66, t = hgt * 0.15;
    let u = uc - pitch * T.length / 2;
    for (const ch of T) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yb2 = yb + y1 * hgt;
        let du = ub - ua, dy = yb2 - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb2 += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        H.quad(M, col, F.P(ua + pu, ya + py, dep), F.P(ua - pu, ya - py, dep), F.P(ub - pu, yb2 - py, dep), F.P(ub + pu, yb2 + py, dep), F.n);
      }
      u += pitch;
    }
    return pitch * T.length;
  }
  // a sign panel (backing board) with letters
  function signBoard(F, text, uc, yb, hgt, board, col, dep = -0.12, padU = 0.35, padY = 0.2) {
    const w = hgt * 0.92 * text.length + padU * 2;
    slab(MT, board, F, uc - w / 2, uc + w / 2, yb - padY, yb + hgt + padY, dep, 0);
    sign(F, text, uc, yb, hgt, col, dep - 0.02);
    return w;
  }

  // ---------------------------------------------------------------- roofs and rooftop
  function rtu(x, z, w, d, y, h = 1.4, c = C.rtu, ang = 0) {
    const g = kit.box(w, h, d, 0, 0, 0); g.rotateY(-ang); g.translate(x, y, z); H.add(MT, g, c);
    const g2 = kit.box(w + 0.1, 0.08, d + 0.1, 0, 0, 0); g2.rotateY(-ang); g2.translate(x, y + h, z); H.add(MT, g2, '#8d9192');
  }
  // a stair / elevator overrun box on a roof
  function overrun(o, u, v, w, d, y, h, c) { H.ext(TR, c, rotRect(o, u - w / 2, u + w / 2, v - d / 2, v + d / 2), y, y + h); H.ext(TR, C.cope, kit.offset(rotRect(o, u - w / 2, u + w / 2, v - d / 2, v + d / 2), 0.08), y + h, y + h + 0.12); }
  // rooftop clutter scattered inside a ring (seeded): units, a few exhaust fans
  function roofClutter(ring, y, n, rnd, o = null) {
    const b = o || obb(ring);
    for (let i = 0, tries = 0; i < n && tries < n * 8; tries++) {
      const u = (rnd() * 2 - 1) * (b.hu - 3), v = (rnd() * 2 - 1) * (b.hv - 3), p = b.W(u, v), x = b.cx + p[0], z = b.cz + p[1];
      if (!pip(x, z, ring) || !pip(x + 2, z + 2, ring) || !pip(x - 2, z - 2, ring) || !pip(x + 2, z - 2, ring) || !pip(x - 2, z + 2, ring)) continue;
      if (rnd() < 0.7) rtu(x, z, 1.6 + rnd() * 1.4, 1.2 + rnd(), y, 1.0 + rnd() * 0.6, C.rtu, b.ang); else H.cyl(MT, '#a7abac', 0.35, 0.4, 0.7, x, y, z, 8);
      i++;
    }
  }
  // gable roof over an oriented rectangle (o from obb, sizes hu/hv in its frame), ridge along u
  function gable(o, y, pitch, ov, roofC, endM, endC, fasc = '#f0efea', ridgeAlongU = true, RM = RF) {
    const P = (u, v, yy) => { const p = o.W(u, v); return [o.cx + p[0], yy, o.cz + p[1]]; };
    const hu = o.hu, hv = o.hv;
    if (ridgeAlongU) {
      const rise = hv * pitch, yt = y + rise, ye = y - ov * pitch;
      H.quad(RM, roofC, P(-hu - ov, -hv - ov, ye), P(hu + ov, -hv - ov, ye), P(hu + ov, 0, yt), P(-hu - ov, 0, yt), P(0, -1, 1).map((v, i) => v - P(0, 0, 0)[i]));
      H.quad(RM, roofC, P(hu + ov, hv + ov, ye), P(-hu - ov, hv + ov, ye), P(-hu - ov, 0, yt), P(hu + ov, 0, yt), P(0, 1, 1).map((v, i) => v - P(0, 0, 0)[i]));
      for (const s of [-1, 1]) { const nn = P(s, 0, 0).map((v, i) => v - P(0, 0, 0)[i]); H.tri(endM, endC, P(s * hu, -hv, y), P(s * hu, hv, y), P(s * hu, 0, yt), nn); }
      // fascia under the eaves and rake boards
      for (const s of [-1, 1]) H.quad(TR, fasc, P(-hu - ov, s * (hv + ov), ye - 0.2), P(hu + ov, s * (hv + ov), ye - 0.2), P(hu + ov, s * (hv + ov), ye), P(-hu - ov, s * (hv + ov), ye), P(0, s, 0).map((v, i) => v - P(0, 0, 0)[i]));
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const a = P(s * (hu + ov), t * (hv + ov), ye - 0.02), b = P(s * (hu + ov), 0, yt - 0.02); H.beam(TR, fasc, a, b, 0.06, 0.22); }
      // closed underneath, also where the outline steps back from its box: one soffit at the foot of the fascia, the ends
      // carried down to it just behind the wall, and sloping soffits along the rakes
      const sof = '#e2e0da', yb = ye - 0.2;
      H.quad(TR, sof, P(-hu - ov, -hv - ov, yb), P(-hu - ov, hv + ov, yb), P(hu + ov, hv + ov, yb), P(hu + ov, -hv - ov, yb), [0, -1, 0]);
      for (const s of [-1, 1]) {
        const nn = P(s, 0, 0).map((v, i) => v - P(0, 0, 0)[i]), ui = s * (hu - 0.02), uo = s * (hu + ov);
        H.quad(endM, endC, P(ui, -hv, yb), P(ui, hv, yb), P(ui, hv, y + 0.01), P(ui, -hv, y + 0.01), nn);
        for (const t of [-1, 1]) H.quad(TR, sof, P(ui, t * (hv + ov), ye - 0.1), P(uo, t * (hv + ov), ye - 0.1), P(uo, 0, yt - 0.1), P(ui, 0, yt - 0.1), [0, -1, 0]);
      }
      return yt;
    }
    return y;
  }
  // a mansard band round the top of a flat-roofed walk-up: shingle slope from the wall top out to 'out'
  function mansard(ring, y, h, out, col) {
    const r = area(ring) > 0 ? ring : ring.slice().reverse(), ro = kit.offset(r, out);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], ao = ro[i], bo = ro[(i + 1) % r.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1; let nx = ez / L, nz = -ex / L;
      if (pip((a[0] + b[0]) / 2 + nx * 0.1, (a[1] + b[1]) / 2 + nz * 0.1, r)) { nx = -nx; nz = -nz; }
      H.quad(RF, col, [ao[0], y, ao[1]], [bo[0], y, bo[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], [nx, out / h, nz]);
    }
    H.ext(TR, '#5a4a3e', ro.map(p => p), y - 0.18, y, [kit.offset(r, -0.05)]);
  }


  // oriented box of a ring with its u axis along direction (dx, dz): centre, half sizes, W(u, v) like obb()
  function obbDir(ring, dx, dz) {
    const L = Math.hypot(dx, dz) || 1, c = dx / L, s = dz / L; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    return { cx: uc * c - vc * s, cz: uc * s + vc * c, ang: Math.atan2(s, c), c, s, hu: (u1 - u0) / 2, hv: (v1 - v0) / 2, W: (x, z) => [x * c - z * s, x * s + z * c] };
  }
  // a sub-box of an oriented box: u0..u1, v0..v1 in its frame
  const subO = (o, u0, u1, v0, v1) => { const p = o.W((u0 + u1) / 2, (v0 + v1) / 2); return { ...o, cx: o.cx + p[0], cz: o.cz + p[1], hu: (u1 - u0) / 2, hv: (v1 - v0) / 2 }; };
  // hipped roof over an oriented box (eaves at y, overhang ov, ridge along the longer side, rise as given), fascia and
  // soffit in TR; returns the ridge height
  function hipO(o, y, rise, ov, roofC, fasc = '#ecebe6', soff = '#dedbd3', RM = RF) {
    const P = (u, v, yy) => { const p = o.W(u, v); return [o.cx + p[0], yy, o.cz + p[1]]; };
    const U = o.hu + ov, Vv = o.hv + ov, along = U >= Vv, hw = Math.min(U, Vv), yt = y + rise;
    const r0 = along ? P(-U + hw, 0, yt) : P(0, -Vv + hw, yt), r1 = along ? P(U - hw, 0, yt) : P(0, Vv - hw, yt);
    const a = P(-U, -Vv, y), b = P(U, -Vv, y), c = P(U, Vv, y), d = P(-U, Vv, y), up = (u, v) => { const p = o.W(u, v); return [p[0], 1, p[1]]; };
    if (along) { H.quad(RM, roofC, d, c, r1, r0, up(0, 1)); H.quad(RM, roofC, b, a, r0, r1, up(0, -1)); H.tri(RM, roofC, a, d, r0, up(-1, 0)); H.tri(RM, roofC, c, b, r1, up(1, 0)); }
    else { H.quad(RM, roofC, a, d, r1, r0, up(-1, 0)); H.quad(RM, roofC, c, b, r0, r1, up(1, 0)); H.tri(RM, roofC, b, a, r0, up(0, -1)); H.tri(RM, roofC, d, c, r1, up(0, 1)); }
    const ed = [[a, b, up(0, -1)], [b, c, up(1, 0)], [c, d, up(0, 1)], [d, a, up(-1, 0)]];
    for (const [p, q, nn] of ed) H.quad(TR, fasc, [p[0], y - 0.24, p[2]], [q[0], y - 0.24, q[2]], [q[0], y + 0.02, q[2]], [p[0], y + 0.02, p[2]], [nn[0], 0, nn[2]]);
    H.quad(TR, soff, [a[0], y - 0.24, a[2]], [b[0], y - 0.24, b[2]], [c[0], y - 0.24, c[2]], [d[0], y - 0.24, d[2]], [0, -1, 0]);
    return yt;
  }
  // a steel exterior stair up a face: switchback flights between landings at each floor level Y[1..n-1], u0..u0+2.4
  // along the face, standing out 'out' metres; stringers, treads (as a sloped plate), handrails, posts
  function extStair(F, u0, Y, n, col = '#2e3133', out = 1.3, tread = '#7a7d7f') {
    const w = 1.1, run = 2.6, d0 = -0.15, d1 = -0.15 - out;
    for (let f = 1; f < n; f++) {
      const y = Y[f], yp = Y[f - 1] + (f === 1 ? 0 : 0);
      // landing at this floor
      H.fbx(MT, col, F, u0, u0 + run + 1.2, y - 0.12, y, d1, d0);
      for (const u of [u0 + 0.05, u0 + run + 1.15]) for (const d of [d1 + 0.05]) H.fbx(MT, col, F, u - 0.05, u + 0.05, 0, y + 1.05, d - 0.05, d + 0.05);
      H.fq(MT, col, F, u0, u0 + run + 1.2, y + 0.98, y + 1.05, d1 - 0.02);
      // the flight up to it, alternating direction, in the outer half
      const goR = f % 2 === 1, a = goR ? u0 + run + 1.2 : u0, b = goR ? u0 + 1.2 : u0 + run;
      const yy0 = f === 1 ? 0 : Y[f - 1], dm = (d0 + d1) / 2;
      const p0 = F.P(a, yy0, dm), p1 = F.P(b, y, dm);
      H.beam(MT, tread, [p0[0], p0[1] + 0.05, p0[2]], [p1[0], p1[1] + 0.05, p1[2]], 0.08, w, [-F.n[0], 0, -F.n[2]]);
      for (const dd of [d1 + 0.03, d0 - 0.03]) { const q0 = F.P(a, yy0 + 0.95, dd), q1 = F.P(b, y + 0.95, dd); H.beam(MT, col, q0, q1, 0.05, 0.05); const s0 = F.P(a, yy0, dd), s1 = F.P(b, y, dd); H.beam(MT, col, s0, s1, 0.06, 0.22); }
      if (f === 1) { const q = F.P(a, 0, dm); kit.collideCircle(q[0], q[2], 0.6, 1.2); }
    }
    const c = F.P(u0 + (run + 1.2) / 2, 0, (d0 + d1) / 2); kit.collideBox(c[0], c[2], run + 1.2, out, Math.atan2(F.d[2], F.d[0]), Y[1] + 1);
  }
  // an open access gallery along a face: a slab and railing at each upper floor, posts to the ground, a roof edge at top
  function gallery(F, u0, u1, Y, n, out, slabC, railC, postC = railC) {
    for (let f = 1; f < n; f++) { H.slab(TR, slabC, F, u0, u1, Y[f] - 0.25, Y[f], -out, 0); railing(F, u0, u1, Y[f], -out + 0.05, railC, 1.0, Math.round((u1 - u0) / 0.35)); }
    H.slab(TR, slabC, F, u0, u1, Y[n] - 0.25, Y[n] + 0.05, -out - 0.1, 0);
    const np = Math.max(1, Math.round((u1 - u0) / 3.5));
    for (let i = 0; i <= np; i++) { const u = u0 + 0.15 + (u1 - u0 - 0.3) * i / np; H.fbx(MT, postC, F, u - 0.08, u + 0.08, 0, Y[n] - 0.25, -out + 0.02, -out + 0.18); const q = F.P(u, 0, -out + 0.1); kit.collideCircle(q[0], q[2], 0.15, 3); }
  }
  // a through-wall air conditioner sleeve under a window (grey box with a grille face)
  function acUnit(F, u, y, col = '#c9cbc8') { H.fbx(MT, col, F, u - 0.35, u + 0.35, y, y + 0.42, -0.32, 0.02); H.fq(MT, '#8d9091', F, u - 0.3, u + 0.3, y + 0.05, y + 0.37, -0.325); }

  // a flat painted disc on a face (murals): centre u, y, radius r
  function disc(F, u, y, r, col, dep = -0.03, seg = 18) { const g = new THREE.CircleGeometry(r, seg); g.translate(u, y, -dep); g.applyMatrix4(F.m); H.add(TR, g, col); }
  // a small gabled hood over a door at u (width w, eaves at y, d deep), with brackets
  function hood(F, u, y, w = 2.0, d = 1.0, roofC = '#4d4946', trim = '#ecebe6') {
    const r = w * 0.32, a = u - w / 2, b = u + w / 2;
    H.quad(RF, roofC, F.P(a, y, -d), F.P(u, y + r, -d), F.P(u, y + r, 0), F.P(a, y, 0), [-F.d[0], 1, -F.d[2]]);
    H.quad(RF, roofC, F.P(u, y + r, -d), F.P(b, y, -d), F.P(b, y, 0), F.P(u, y + r, 0), [F.d[0], 1, F.d[2]]);
    H.tri(TR, trim, F.P(a + 0.08, y + 0.02, -d + 0.05), F.P(b - 0.08, y + 0.02, -d + 0.05), F.P(u, y + r - 0.06, -d + 0.05), F.n);
    H.fq(TR, trim, F, a, b, y - 0.18, y, -d);
    for (const uu of [a + 0.12, b - 0.12]) H.beam(TR, trim, F.P(uu, y - 0.75, 0), F.P(uu, y - 0.05, -d + 0.15), 0.08, 0.08);
  }
  // ---------------------------------------------------------------- site bits
  const walkAB = (a, b, w = 1.8, c = C.paveL, y = 0.045) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, sx = -dz / L * w / 2, sz = dx / L * w / 2;
    H.quad(TR, c, [a[0] - sx, y, a[1] - sz], [b[0] - sx, y, b[1] - sz], [b[0] + sx, y, b[1] + sz], [a[0] + sx, y, a[1] + sz], [0, 1, 0]);
  };
  const pave = (ring, c = C.paveL, y = 0.04) => {
    const sh = new THREE.Shape(ring.map(([x, z]) => new V2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); H.add(TR, g, c);
  };
  // parking stripes in a lot: rows of stalls along frame F from u0 to u1, stall depth sd, at depth range
  function stalls(F, u0, u1, d0, sd = 5.2, pitch = 2.75, c = '#e9e7df') {
    for (let u = u0; u <= u1 + 0.01; u += pitch) { const a = F.P(u, 0.05, d0), b = F.P(u, 0.05, d0 + sd); walkAB([a[0], a[2]], [b[0], b[2]], 0.1, c, 0.055); }
  }

  // a plinth along a face (onEdge's F, L and rows), left open at the ground storey's doors
  function plinth(M, col, F, L, rows, h, out, ext = 0) {
    let u = -ext;
    for (const c of rows[0]) if (c.t === 'd') { const um = (c.u0 + c.u1) / 2, w = Math.min(c.u1 - c.u0 - 2 * (c.m ?? 0.28), c.w ?? 99) / 2; if (um - w > u) H.slab(M, col, F, u, um - w, 0, h, -out, 0); u = um + w; }
    if (L + ext > u) H.slab(M, col, F, u, L + ext, 0, h, -out, 0);
  }
  return { plinth, C, pip, area, clean, edges, obb, obbDir, disc, hood, subO, hipO, extStair, gallery, acUnit, rotRect, holed, reveals, slab, lip, railing, glassRail, tower, sign, signBoard, rtu, overrun, roofClutter, gable, mansard, walkAB, pave, stalls };
}
