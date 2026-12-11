// Fenced preschool play yards (the Child Development Laboratory's yards on Nevada Street). Not a landmark module: a
// helper drawn into an existing facade-kit build (campus-fill-east.js, urbana-east.js), so it adds no draw calls.
// From the satellite view (blue poured-rubber surfacing with modular play structures in the two yards beside the Child
// Development Building; a looping trike path on the lawn of the Early Child Development Laboratory's yard) and the
// usual dress of such yards (inferred: no ground photo of the private yards was found): a 1.2 m black steel picket
// fence with a gate, a concrete edge round the surfacing, low modular play towers (posts, decks, pitched roofs, slides,
// a climbing wall), a toddler swing frame, a timber sandbox, spring riders, a bench and a shade sail.
// Everything is in world coordinates; it resets the kit's site frame to the world. Ground surfaces are draped
// (drapePoly) so they follow the land.
//   playYard(F, kit, o): o = { fence: [[[x, z], ...], ...] polylines, gates: [[x, z]] (a 1.6 m gap at the nearest
//   fence point), rubber: [[x, z], ...] ring of surfacing (with a concrete edge), turf: ring of artificial turf, items: [{ k, x, z, r }],
//   loop: { cx, cz, rx, rz } trike path }
// A flat polygon laid on the land: the game lifts every vertex by the terrain under it (terrain.js), so a big polygon
// is cut into triangles no longer than maxE metres to follow the ground instead of sinking into it between corners.
export function drapePoly(F, p, ring, y, holes = [], maxE = 2.5) {
  const THREE = F.THREE, V2 = THREE.Vector2;
  const outer = ring.map(([x, z]) => new V2(x, z)); if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const hs = holes.map(h => { const a = h.map(([x, z]) => new V2(x, z)); if (!THREE.ShapeUtils.isClockWise(a)) a.reverse(); return a; });
  const all = outer.concat(...hs), tris = THREE.ShapeUtils.triangulateShape(outer, hs);
  const emit = (a, b, c, depth) => {
    const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a);
    if (Math.max(ab, bc, ca) <= maxE || depth > 7) { F.tri(p, [a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], [0, 1, 0]); return; }
    const m1 = a.clone().add(b).multiplyScalar(0.5), m2 = b.clone().add(c).multiplyScalar(0.5), m3 = c.clone().add(a).multiplyScalar(0.5);
    emit(a, m1, m3, depth + 1); emit(m1, b, m2, depth + 1); emit(m3, m2, c, depth + 1); emit(m1, m2, m3, depth + 1);
  };
  for (const [i, j, k] of tris) emit(all[i], all[j], all[k], 0);
}

export function playYard(F, kit, o) {
  F.site(0, 0, 0);
  const { P } = F;
  const C = {
    rubber: P('stone', o.rubberCol || '#3d6c94'), rubber2: P('stone', '#5d8f4f'), edge: P('stone', '#c4c0b6'), fence: P('stone', '#24272a'),
    post: P('stone', '#2f6fb0'), red: P('stone', '#c8463a'), yel: P('stone', '#e2b43a'), grn: P('stone', '#4f9a52'), deck: P('stone', '#7b8085'),
    turf: P('stone', '#5d8746'), wood: P('stone', '#9a7350'), sand: P('stone', '#d8c49a'), white: P('stone', '#e9e9e4'), sail: P('stone', '#eadfc4'),
  };
  // ---------------------------------------------------------------- surfacing with a concrete edge (artificial turf on a lawn yard)
  const yl = o.turf ? 0.03 : 0;                // on a turf yard everything else sits a little higher
  if (o.turf) drapePoly(F, C.turf, o.turf, 0.075);   // well clear of the yard's own ground area (drawn with a polygon offset)
  if (o.rubber) {
    const r = F.wind(o.rubber), inner = kit.offset(r, -0.45);
    drapePoly(F, C.edge, r, 0.085, [inner]);
    drapePoly(F, C.rubber, inner, 0.095);
  }
  for (const pad of o.pads || []) { const r = F.wind(pad); drapePoly(F, C.edge, r, 0.085 + yl, [kit.offset(r, -0.35)]); drapePoly(F, C.rubber, kit.offset(r, -0.35), 0.095 + yl); }
  // ---------------------------------------------------------------- the trike path loop
  if (o.loop) {
    const { cx, cz, rx, rz, w = 1.4, wob = 0.18 } = o.loop, N = 40, outer = [], inner = [];
    for (let i = 0; i < N; i++) {
      const t = i / N * Math.PI * 2, k = 1 + wob * Math.sin(t * 3 + 0.7);
      outer.push([cx + Math.cos(t) * (rx * k + w / 2), cz + Math.sin(t) * (rz * k + w / 2)]);
      inner.push([cx + Math.cos(t) * (rx * k - w / 2), cz + Math.sin(t) * (rz * k - w / 2)]);
    }
    drapePoly(F, C.edge, outer, 0.085 + yl, [inner], 3);
  }
  // ---------------------------------------------------------------- fence: posts, two rails, pickets; gates left open
  const gates = o.gates || [];
  for (const line of o.fence || []) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      // the open stretches of this segment (gates)
      const cuts = [];
      for (const [gx, gz] of gates) {
        const s = (gx - ax) * ux + (gz - az) * uz, d = Math.abs(-(gx - ax) * uz + (gz - az) * ux);
        if (d < 2 && s > 0.8 && s < L - 0.8) cuts.push([s - 0.8, s + 0.8]);
      }
      const runs = []; let s0 = 0;
      for (const [c0, c1] of cuts.sort((p, q) => p[0] - q[0])) { if (c0 > s0) runs.push([s0, c0]); s0 = c1; }
      if (s0 < L) runs.push([s0, L]);
      for (const [r0, r1] of runs) {
        const P0 = [ax + ux * r0, az + uz * r0], P1 = [ax + ux * r1, az + uz * r1], l = r1 - r0;
        const np = Math.max(1, Math.round(l / 2.4));
        for (let k = 0; k <= np; k++) {
          const t = r0 + l * k / np, x = ax + ux * t, z = az + uz * t;
          F.box(C.fence, x - 0.04, x + 0.04, 0, 1.25, z - 0.04, z + 0.04);
          // rails post to post, so they follow the ground
          if (k < np) { const t1 = r0 + l * (k + 1) / np; for (const y of [0.12, 1.12]) F.beam(C.fence, [x, y, z], [ax + ux * t1, y, az + uz * t1], 0.04, 0.05); }
        }
        // pickets: thin two-sided strips every 0.3 m
        for (let t = r0 + 0.15; t < r1 - 0.05; t += 0.3) {
          const x = ax + ux * t, z = az + uz * t, hx = ux * 0.012, hz = uz * 0.012;
          F.quad(C.fence, [x - hx, 0.12, z - hz], [x + hx, 0.12, z + hz], [x + hx, 1.12, z + hz], [x - hx, 1.12, z - hz], [-uz, 0, ux]);
          F.quad(C.fence, [x + hx, 0.12, z + hz], [x - hx, 0.12, z - hz], [x - hx, 1.12, z - hz], [x + hx, 1.12, z + hz], [uz, 0, -ux]);
        }
        kit.collideBox((P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2, l, 0.12, Math.atan2(uz, ux), 1.2);
      }
    }
  }
  // ---------------------------------------------------------------- equipment (local frame per item: x along r)
  const at = (it) => { const c = Math.cos(it.r || 0), s = Math.sin(it.r || 0); return (u, v) => [it.x + u * c - v * s, it.z + u * s + v * c]; };
  const bxL = (p, A, u0, u1, y0, y1, v0, v1, r) => { const [x, z] = A((u0 + u1) / 2, (v0 + v1) / 2); F.boxr(p, x, z, u1 - u0, v1 - v0, y0, y1, -r); };
  const beamL = (p, A, a, b, w) => { const [x0, z0] = A(a[0], a[2]), [x1, z1] = A(b[0], b[2]); F.beam(p, [x0, a[1], z0], [x1, b[1], z1], w, w); };
  for (const it of o.items || []) {
    const A = at(it), r = it.r || 0;
    if (it.k === 'tower') {
      // a two-deck modular structure: blue posts, grey decks at 0.9 and 1.5 m, red and yellow roofs, a yellow slide,
      // a green climbing wall, a short bridge between the decks
      const decks = [[-1.6, 0.9, 'red'], [1.6, 1.5, 'yel']];
      for (const [du, h, rc] of decks) {
        for (const [a, b] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) bxL(C.post, A, du + a - 0.06, du + a + 0.06, 0, h + 1.9, b - 0.06, b + 0.06, r);
        bxL(C.deck, A, du - 0.8, du + 0.8, h - 0.06, h, -0.8, 0.8, r);
        // guard panels on two sides
        bxL(C.grn, A, du - 0.75, du + 0.75, h + 0.15, h + 0.85, 0.74, 0.78, r);
        // pitched roof
        const y0 = h + 1.9, y1 = h + 2.5;
        const p = (u, y, v) => { const [x, z] = A(du + u, v); return [x, y, z]; };
        F.quad(C[rc], p(-0.95, y0, -0.95), p(0.95, y0, -0.95), p(0.95, y1, 0), p(-0.95, y1, 0), [0, 1, -1]);
        F.quad(C[rc], p(0.95, y0, 0.95), p(-0.95, y0, 0.95), p(-0.95, y1, 0), p(0.95, y1, 0), [0, 1, 1]);
        F.tri(C[rc], p(-0.95, y0, 0.95), p(-0.95, y0, -0.95), p(-0.95, y1, 0), [-1, 0, 0]);
        F.tri(C[rc], p(0.95, y0, -0.95), p(0.95, y0, 0.95), p(0.95, y1, 0), [1, 0, 0]);
      }
      // bridge with rails
      bxL(C.deck, A, -0.8, 0.8, 1.15, 1.2, -0.5, 0.5, r);
      for (const v of [-0.5, 0.5]) beamL(C.yel, A, [-0.8, 1.85, v], [0.8, 2.15, v], 0.05);
      // slide off the high deck, climbing wall up to the low one
      {
        const p = (u, y, v) => { const [x, z] = A(u, v); return [x, y, z]; };
        F.quad(C.yel, p(2.4, 1.5, -0.35), p(2.4, 1.5, 0.35), p(4.6, 0.3, 0.35), p(4.6, 0.3, -0.35), [0, 1, 0]);
        for (const v of [-0.38, 0.38]) beamL(C.yel, A, [2.4, 1.7, v], [4.6, 0.45, v], 0.08);
        bxL(C.yel, A, 4.6, 5.0, 0.15, 0.3, -0.35, 0.35, r);
        F.quad(C.grn, p(-2.4, 0.9, -0.7), p(-2.4, 0.9, 0.7), p(-3.4, 0.0, 0.7), p(-3.4, 0.0, -0.7), [-1, 1, 0]);
        for (const [hu, hv] of [[-2.7, -0.4], [-2.9, 0.3], [-3.1, -0.1], [-2.6, 0.45]]) { const [x, z] = A(hu, hv); const y = 0.9 * (hu + 3.4); F.box(C.red, x - 0.07, x + 0.07, y, y + 0.1, z - 0.07, z + 0.07); }
      }
      const [cx, cz] = A(0, 0); kit.collideBox(cx, cz, 4.8, 1.8, r, 2.4);
      { const [sx, sz] = A(3.6, 0); kit.collideBox(sx, sz, 2.4, 0.8, r, 1.2); }
    } else if (it.k === 'swing') {
      // a toddler swing frame: A-frame legs, a beam, two bucket seats
      for (const s of [-1.6, 1.6]) { beamL(C.post, A, [s, 0, -0.9], [s, 2.2, 0], 0.08); beamL(C.post, A, [s, 0, 0.9], [s, 2.2, 0], 0.08); }
      beamL(C.post, A, [-1.7, 2.2, 0], [1.7, 2.2, 0], 0.1);
      for (const s of [-0.7, 0.7]) {
        for (const d of [-0.18, 0.18]) beamL(C.fence, A, [s + d, 2.2, 0], [s + d, 0.65, 0], 0.02);
        bxL(C.red, A, s - 0.22, s + 0.22, 0.4, 0.68, -0.18, 0.18, r);
      }
      const [x, z] = A(0, 0); kit.collideBox(x, z, 3.6, 2.0, r, 2.2);
    } else if (it.k === 'sandbox') {
      const w = it.w || 3.2, d = it.d || 3.2;
      for (const [u0, u1, v0, v1] of [[-w / 2, w / 2, -d / 2, -d / 2 + 0.2], [-w / 2, w / 2, d / 2 - 0.2, d / 2], [-w / 2, -w / 2 + 0.2, -d / 2, d / 2], [w / 2 - 0.2, w / 2, -d / 2, d / 2]]) bxL(C.wood, A, u0, u1, 0, 0.3, v0, v1, r);
      bxL(C.sand, A, -w / 2 + 0.2, w / 2 - 0.2, 0, 0.2, -d / 2 + 0.2, d / 2 - 0.2, r);
    } else if (it.k === 'spring') {
      const [x, z] = A(0, 0);
      F.cyl(C.fence, 0.06, 0.06, 0.45, x, 0, z, 6);
      bxL(C[it.c || 'grn'], A, -0.35, 0.35, 0.45, 0.75, -0.14, 0.14, r);
      bxL(C[it.c || 'grn'], A, 0.2, 0.42, 0.75, 1.05, -0.12, 0.12, r);
      kit.collideCircle(x, z, 0.35, 0.9);
    } else if (it.k === 'bench') {
      bxL(C.wood, A, -0.9, 0.9, 0.42, 0.48, -0.22, 0.22, r); bxL(C.wood, A, -0.9, 0.9, 0.55, 0.85, 0.2, 0.26, r);
      for (const u of [-0.75, 0.75]) bxL(C.fence, A, u - 0.04, u + 0.04, 0, 0.45, -0.2, 0.2, r);
      const [x, z] = A(0, 0); kit.collideBox(x, z, 1.8, 0.5, r, 0.5);
    } else if (it.k === 'sail') {
      // a triangular shade sail on three steel masts
      const pts = [[-3, -2.2, 3.0], [3, -2.0, 2.4], [0.2, 2.6, 2.8]];
      const w = pts.map(([u, v, h]) => { const [x, z] = A(u, v); F.cyl(C.white, 0.06, 0.07, h + 0.2, x, 0, z, 6); kit.collideCircle(x, z, 0.1, h); return [x, h, z]; });
      F.tri(C.sail, w[0], w[1], w[2], [0, -1, 0]); F.tri(C.sail, w[0], w[2], w[1], [0, 1, 0]);
    }
  }
}
