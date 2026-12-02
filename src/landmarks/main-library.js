// Main Library (University Library), 1408 W Gregory Dr. Charles A. Platt with Charles M. White, 1924-29;
// Georgian Revival in red brick and Indiana limestone. Main front faces EAST (towards the Undergraduate
// Library plaza and the Morrow Plots): 13 bays, three rusticated limestone entrance arches, tall round-arched
// reading-room windows over a rectangular ground storey, modillion cornice, steep green-grey slate roof with
// dormers and four tall chimneys. The Gregory Drive (north) front is three storeys with a pedimented pavilion;
// the west side holds the flat-roofed bookstacks. Two light courts (figure-8 plan) plus a small third court.
export const meta = {
  name: 'Main Library',
  osm: ['r1860882'],
  flyover: { r: 105, h: 34, y: 11, a0: 1.75 },
};

const H = 15.4;    // top of main cornice
const RT = 20.6;   // roof deck (top of the mansard-pitched slate)
const RD = 2.7;    // horizontal run of the slate slope, measured inward from the wall line
const RO = 0.5;    // slate eave outside the wall line
const HS = 17.6;   // bookstack block parapet

export function build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const fp = kit.footprint('r1860882');
  if (!fp) return { object: group };

  const geo = { brick: [], stone: [], slate: [], glass: [] };
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const up = new THREE.Vector3(0, 1, 0);

  // ---------------------------------------------------------------- raw triangle builder
  function raw() {
    const p = [];
    const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
    return {
      tri(a, b, c, nExp) {
        _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
        _n.crossVectors(_a, _b);
        if (nExp && _n.x * nExp[0] + _n.y * nExp[1] + _n.z * nExp[2] < 0) p.push(...a, ...c, ...b);
        else p.push(...a, ...b, ...c);
      },
      quad(a, b, c, d, nExp) { this.tri(a, b, c, nExp); this.tri(a, c, d, nExp); },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.computeVertexNormals();
        return g;
      },
      get empty() { return p.length === 0; },
    };
  }

  // ---------------------------------------------------------------- ring helpers
  const area = r => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A; };
  // outward normal of edge i (sgn -1 flips it, used for courts where "outward" means into the court)
  function edgeOut(r, i, sgn = 1) {
    const s = (area(r) > 0 ? 1 : -1) * sgn, a = r[i], b = r[(i + 1) % r.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1;
    return [s * ez / l, -s * ex / l];
  }

  // Sweep a (d, y) profile along a ring: d = outward offset from the ring (inward into court for sgn -1).
  function sweep(ring, prof, list, sgn = 1) {
    const R = raw();
    const rings = prof.map(([d]) => (d === 0 ? ring : kit.offset(ring, d * sgn)));
    const n = ring.length;
    for (let k = 0; k < prof.length - 1; k++) {
      const [d0, y0] = prof[k], [d1, y1] = prof[k + 1];
      const nd = y1 - y0, ny = -(d1 - d0);
      const r0 = rings[k], r1 = rings[k + 1];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, [ox, oz] = edgeOut(ring, i, sgn);
        R.quad([r0[i][0], y0, r0[i][1]], [r0[j][0], y0, r0[j][1]], [r1[j][0], y1, r1[j][1]], [r1[i][0], y1, r1[i][1]], [ox * nd, ny, oz * nd]);
      }
    }
    list.push(R.geo());
  }

  // Flat horizontal cap (ring with holes) at height y, facing up.
  function cap(outer, holes, y, list) {
    const sh = new THREE.Shape(outer.map(([x, z]) => V2(x, -z)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => V2(x, -z))));
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    list.push(g);
  }

  // ---------------------------------------------------------------- facade frames
  // Local frame of a wall: u along the wall, v up, w outward. Returns the matrix and length.
  function frameOf(A, B, nOut) {
    let a = A, b = B;
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const L = Math.hypot(tx, tz); tx /= L; tz /= L;
    if (-tz * nOut[0] + tx * nOut[1] < 0) { a = B; b = A; tx = -tx; tz = -tz; }
    const t = new THREE.Vector3(tx, 0, tz), n = new THREE.Vector3(-tz, 0, tx);
    const m = new THREE.Matrix4().makeBasis(t, up, n).setPosition(a[0], 0, a[1]);
    const w2 = (u, w) => [a[0] + tx * u - tz * w, a[1] + tz * u + tx * w];   // local (u, w) -> world (x, z)
    return { m, L, w2 };
  }
  const put = (g, f, list) => { g.applyMatrix4(f.m); list.push(g); return g; };
  const lbox = (f, list, w, h, d, u, v, wc) => put(kit.box(w, h, d, u, v, wc), f, list);

  // Opening outline (CCW in u,v), grown by e. o: {u0,u1,v0,v1,arch}
  function outline(o, e = 0) {
    const u0 = o.u0 - e, u1 = o.u1 + e, v0 = o.v0 - (o.noSillGrow ? 0 : e);
    if (!o.arch) return [V2(u0, v0), V2(u1, v0), V2(u1, o.v1 + e), V2(u0, o.v1 + e)];
    const r = (o.u1 - o.u0) / 2, uc = (o.u0 + o.u1) / 2, vs = o.v1 - r, R = r + e;
    const pts = [V2(u0, v0), V2(u1, v0)];
    const seg = o.seg || 10;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; pts.push(V2(uc + Math.cos(a) * R, vs + Math.sin(a) * R)); }
    return pts;
  }

  // Window/door: frame face (stone) proud of the wall, reveals, recessed glass, sill, hood, mullions.
  function opening(f, o) {
    const e = o.fw || 0, p = e > 0 ? (o.proud ?? 0.04) : 0, d = o.depth ?? 0.22;
    const inner = outline(o);
    const R = raw(), RS = raw();
    if (e > 0) {
      const sh = new THREE.Shape(outline(o, e)); sh.holes.push(new THREE.Path(inner));
      const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, p); put(g, f, geo.stone);
      const out = outline(o, e);
      for (let i = 0; i < out.length; i++) {
        const a = out[i], b = out[(i + 1) % out.length];
        RS.quad([a.x, a.y, 0], [b.x, b.y, 0], [b.x, b.y, p], [a.x, a.y, p], [b.y - a.y, -(b.x - a.x), 0]);
      }
    }
    const rev = (e > 0 || o.stoneReveal) ? RS : R;
    for (let i = 0; i < inner.length; i++) {
      const a = inner[i], b = inner[(i + 1) % inner.length];
      rev.quad([a.x, a.y, p], [b.x, b.y, p], [b.x, b.y, -d], [a.x, a.y, -d], [-(b.y - a.y), b.x - a.x, 0]);
    }
    if (!R.empty) put(R.geo(), f, geo.brick);
    if (!RS.empty) put(RS.geo(), f, geo.stone);
    const gg = new THREE.ShapeGeometry(new THREE.Shape(inner)); gg.translate(0, 0, -d); put(gg, f, geo.glass);
    const uc = (o.u0 + o.u1) / 2, ww = o.u1 - o.u0;
    if (o.sill) lbox(f, geo.stone, ww + 2 * e + 0.3, 0.16, 0.16, uc, o.v0 - e - 0.16, p + 0.06);
    if (o.hood) lbox(f, geo.stone, ww + 0.5, 0.32, 0.14, uc, o.v1 + 0.08, 0.07);
    if (o.key) lbox(f, geo.stone, 0.45, 0.55, 0.12 + p, uc, o.v1 + e - 0.35, 0.06 + p / 2);
    if (o.mull) {   // painted sash bars (white), only on the principal front
      const zb = -d + 0.04, top = o.arch ? o.v1 - ww / 2 : o.v1;
      lbox(f, geo.stone, 0.08, o.v1 - o.v0 - (o.arch ? 0.05 : 0), 0.06, uc, o.v0, zb);
      lbox(f, geo.stone, ww, 0.1, 0.06, uc, o.arch ? top - 0.05 : (o.v0 + o.v1) / 2, zb);
    }
  }

  // A wall face from y0 to y1 along A->B (outward nOut) with openings punched through.
  function wall(A, B, nOut, y0, y1, ops = [], list = geo.brick) {
    const f = frameOf(A, B, nOut);
    const sh = new THREE.Shape([V2(0, y0), V2(f.L, y0), V2(f.L, y1), V2(0, y1)]);
    const L = typeof ops === 'function' ? ops(f.L) : ops;
    for (const o of L) sh.holes.push(new THREE.Path(outline(o, o.fw || 0)));
    put(new THREE.ShapeGeometry(sh), f, list);
    for (const o of L) opening(f, o);
    return f;
  }

  // ---------------------------------------------------------------- roof furniture
  function dormer(f, u, w = 2.0) {
    const wf = -0.1, wb = -RD - 0.1, v0 = 15.9, v1 = 18.1, vr = 18.95;
    lbox(f, geo.stone, w, v1 - v0, wf - wb, u, v0, (wf + wb) / 2);
    const gw = w - 0.7;
    const gg = new THREE.PlaneGeometry(gw, 1.4); gg.translate(u, 17.1, wf + 0.025); put(gg, f, geo.glass);
    const R = raw(), RS = raw(), e = w / 2 + 0.12, wfr = wf + 0.12;
    RS.tri([u - e, v1, wfr], [u + e, v1, wfr], [u, vr, wfr], [0, 0, 1]);
    R.quad([u - e, v1, wfr], [u, vr, wfr], [u, vr, wb], [u - e, v1, wb], [-(vr - v1), e, 0]);
    R.quad([u + e, v1, wfr], [u, vr, wfr], [u, vr, wb], [u + e, v1, wb], [vr - v1, e, 0]);
    put(RS.geo(), f, geo.stone); put(R.geo(), f, geo.slate);
  }
  function chimney(f, u, w = 2.0, d = 1.15, top = 26.4) {
    lbox(f, geo.brick, w, top - 16.5, d, u, 16.5, -2.0);
    lbox(f, geo.brick, w + 0.3, 0.45, d + 0.3, u, top - 0.9, -2.0);
    lbox(f, geo.stone, w + 0.12, 0.18, d + 0.12, u, top, -2.0);
  }

  // ---------------------------------------------------------------- facade layouts
  // Each returns a list of openings for a wall of length L (u measured from the wall's local origin).
  const bays = (L, target) => { const n = Math.max(1, Math.round(L / target)); return { n, b: L / n }; };

  // East front: 13 bays, 3 arched entrances in the middle.
  const EB = 6.75;
  function eastOps(L) {
    const ops = [], c = L / 2;
    for (let i = -6; i <= 6; i++) {
      const uc = c + i * EB;
      if (Math.abs(i) <= 1) ops.push({ u0: uc - 1.5, u1: uc + 1.5, v0: 0.75, v1: 5.0, arch: true, fw: 0.75, proud: 0.2, depth: 1.5, noSillGrow: true, key: true, mull: true });
      else ops.push({ u0: uc - 1.3, u1: uc + 1.3, v0: 1.3, v1: 4.8, fw: 0.22, sill: true, mull: true });
      ops.push({ u0: uc - 1.45, u1: uc + 1.45, v0: 7.7, v1: 12.9, arch: true, fw: 0.2, sill: true, mull: true, key: true });
    }
    return ops;
  }
  // Reading-room style elsewhere (south, west, north-east corner): arched upper, rect lower.
  function archedOps(target, wl = 2.0, wu = 2.3, door = false) {
    return L => {
      const { n, b } = bays(L, target), ops = [];
      for (let k = 0; k < n; k++) {
        const uc = (k + 0.5) * b;
        if (door && k === (n - 1) / 2) ops.push({ u0: uc - 0.85, u1: uc + 0.85, v0: 0.95, v1: 3.4, fw: 0.4, proud: 0.1, depth: 0.45, noSillGrow: true });
        else ops.push({ u0: uc - wl / 2, u1: uc + wl / 2, v0: 1.4, v1: 4.6, fw: 0.1, sill: true, key: true });
        ops.push({ u0: uc - wu / 2, u1: uc + wu / 2, v0: 7.7, v1: 12.7, arch: true, fw: 0.18, sill: true, key: true });
      }
      return ops;
    };
  }
  // Gregory Drive ranges: three storeys of sash windows, hoods on the second storey.
  function threeOps(target = 3.4) {
    return L => {
      const { n, b } = bays(L, target), ops = [];
      for (let k = 0; k < n; k++) {
        const uc = (k + 0.5) * b;
        ops.push({ u0: uc - 0.8, u1: uc + 0.8, v0: 1.3, v1: 4.6, fw: 0.09, sill: true, key: true });
        ops.push({ u0: uc - 0.8, u1: uc + 0.8, v0: 6.9, v1: 10.0, fw: 0.09, sill: true, hood: true });
        ops.push({ u0: uc - 0.75, u1: uc + 0.75, v0: 11.5, v1: 13.6, fw: 0.09 });
      }
      return ops;
    };
  }
  // Bookstacks: tall narrow stack windows in two tiers.
  function stackOps(L) {
    const { n, b } = bays(L, 3.0), ops = [];
    for (let k = 0; k < n; k++) {
      const uc = (k + 0.5) * b;
      ops.push({ u0: uc - 0.55, u1: uc + 0.55, v0: 1.3, v1: 7.6, sill: true });
      ops.push({ u0: uc - 0.55, u1: uc + 0.55, v0: 8.6, v1: 15.6 });
    }
    return ops;
  }

  // ---------------------------------------------------------------- footprint bookkeeping
  const outer = fp.outer, holes = fp.holes || [];
  const near = (p, x, z) => Math.abs(p[0] - x) < 0.6 && Math.abs(p[1] - z) < 0.6;
  const idx = (x, z) => outer.findIndex(p => near(p, x, z));
  // stack block (west): vertices from (-181.6,312.2) through (-176.8,272.8)
  const iS0 = idx(-181.6, 312.2), iS3 = idx(-176.8, 272.8);
  const hasStack = iS0 >= 0 && iS3 >= 0 && ((iS3 - iS0 + outer.length) % outer.length) === 3;
  const XS = -176.85;
  // main (slate-roofed) ring: outer ring with the stack block cut off
  let mainRing = outer;
  if (hasStack) {
    mainRing = [];
    for (let i = 0; i < outer.length; i++) {
      const k = (i - iS0 + outer.length) % outer.length;
      if (k === 0) { mainRing.push(outer[i], [XS, outer[i][1]]); }
      else if (k === 3) mainRing.push([XS, outer[i][1]]);
      else if (k === 1 || k === 2) continue;
      else mainRing.push(outer[i]);
    }
  }
  // roof ring: main ring without the Gregory Drive pavilion and the narrow notch beside it
  const iP0 = mainRing.findIndex(p => near(p, -146.3, 248.3)), iP1 = mainRing.findIndex(p => near(p, -130.4, 248.2));
  let roofRing = mainRing;
  if (iP0 >= 0 && iP1 > iP0) roofRing = [...mainRing.slice(0, iP0 + 1), ...mainRing.slice(iP1)];

  // ---------------------------------------------------------------- walls
  const isStackEdge = i => hasStack && ((i - iS0 + outer.length) % outer.length) < 3;
  let eastF = null, pavF = null;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length], nO = edgeOut(outer, i);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const facesN = nO[1] < -0.9, facesS = nO[1] > 0.9, facesE = nO[0] > 0.9, facesW = nO[0] < -0.9;
    const mx = (a[0] + b[0]) / 2;
    if (isStackEdge(i)) { wall(a, b, nO, 0, HS, stackOps); continue; }
    if (L < 4.2) { wall(a, b, nO, 0, H); continue; }                     // short returns: plain brick
    if (facesE && L > 60) { eastF = wall(a, b, nO, 0, H, eastOps); continue; }
    if (facesN && Math.abs(mx + 135.6) < 1 && L < 12) {                   // pedimented pavilion
      pavF = wall(a, b, nO, 0, H, Lp => {
        const c = Lp / 2, ops = [
          { u0: c - 0.95, u1: c + 0.95, v0: 0.95, v1: 4.0, fw: 0.45, proud: 0.14, depth: 0.5, noSillGrow: true },
          { u0: c - 0.85, u1: c + 0.85, v0: 6.9, v1: 10.3, arch: true, fw: 0.3, proud: 0.08, sill: true },
          { u0: c - 0.75, u1: c + 0.75, v0: 11.5, v1: 13.6 }];
        for (const s of [-1, 1]) {
          const uc = c + s * 3.25;
          ops.push({ u0: uc - 0.8, u1: uc + 0.8, v0: 1.3, v1: 4.6, fw: 0.09, sill: true, key: true },
            { u0: uc - 0.8, u1: uc + 0.8, v0: 6.9, v1: 10.0, fw: 0.09, sill: true, hood: true },
            { u0: uc - 0.75, u1: uc + 0.75, v0: 11.5, v1: 13.6, fw: 0.09 });
        }
        return ops;
      });
      continue;
    }
    if (facesN && mx > -108) { wall(a, b, nO, 0, H, archedOps(5.0, 2.2, 2.6)); continue; }   // NE corner of reading room
    if (facesN || (facesW && a[1] < 280)) { wall(a, b, nO, 0, H, threeOps()); continue; }
    if (facesS && L > 40) { wall(a, b, nO, 0, H, archedOps(4.0, 1.8, 2.2, true)); continue; }
    wall(a, b, nO, 0, H, archedOps(4.0, 1.8, 2.2));
  }
  // stack block's east face above the main roof
  if (hasStack) {
    const zN = outer[iS3][1], zS = outer[iS0][1];
    wall([XS, zN], [XS, zS], [1, 0], 14.2, HS);
  }
  // light courts: brick walls facing into the court with one storey of tall windows
  for (const h of holes) {
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length];
      wall(a, b, edgeOut(h, i, -1), 0, H - 0.4, L => {
        const { n, b: bw } = bays(L, 4.2), ops = [];
        if (L < 6) return ops;
        for (let k = 0; k < n; k++) { const uc = (k + 0.5) * bw; ops.push({ u0: uc - 0.9, u1: uc + 0.9, v0: 6.5, v1: 12.0 }); }
        return ops;
      });
    }
  }

  // ---------------------------------------------------------------- bands, cornice, roof
  sweep(outer, [[0, 0], [0.09, 0], [0.09, 0.85], [0.03, 0.95], [0, 0.95]], geo.stone);                    // water table
  sweep(mainRing, [[0, 5.72], [0.1, 5.72], [0.1, 6.12], [0, 6.12]], geo.stone);                          // belt course
  sweep(mainRing, [[0, 14.15], [0.06, 14.15], [0.06, 14.75], [0.28, 14.85], [0.34, 15.0],
    [0.86, 15.05], [0.9, 15.4], [RO, 15.4]], geo.stone);                                                  // cornice
  sweep(roofRing, [[RO, H], [-RD, RT]], geo.slate);                                                         // slate slope
  for (const h of holes) {
    sweep(h, [[0, H - 0.4], [0.35, H - 0.2], [0.4, H]], geo.stone, -1);
    sweep(h, [[0.4, H], [-RD, RT]], geo.slate, -1);
  }
  cap(kit.offset(roofRing, -RD), holes.map(h => kit.offset(h, RD)), RT, geo.slate);
  if (hasStack) {
    const zN = outer[iS3][1], zS = outer[iS0][1], xW = Math.min(outer[(iS0 + 1) % outer.length][0], outer[(iS0 + 2) % outer.length][0]);
    const sr = [[XS, zN], [XS, zS], [xW, zS], [xW, zN]];
    sweep(sr, [[0, HS - 0.7], [0.12, HS - 0.7], [0.12, HS + 0.25], [-0.25, HS + 0.25]], geo.stone);
    cap(kit.offset(sr, -0.25), [], HS + 0.25, geo.stone);
  }

  // ---------------------------------------------------------------- east front details
  if (eastF) {
    const f = eastF, c = f.L / 2;
    for (let i = -1; i <= 1; i++) {
      const uc = c + i * EB;
      // rusticated quoins along the entrance surrounds
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        const wq = k % 2 ? 0.55 : 0.95, v = 0.75 + k * 0.58;
        lbox(f, geo.stone, wq, 0.5, 0.12, uc + s * (2.25 - wq / 2 + 0.05), v, 0.26);
      }
      lbox(f, geo.stone, 4.1, 1.35, 0.16, uc, 6.2, 0.08);          // carved panel under the window
      lbox(f, geo.stone, 3.2, 0.3, 0.26, uc, 6.25, 0.13);          // garland
    }
    for (const s of [-0.5, 0.5]) lbox(f, geo.stone, 1.0, 1.7, 0.14, c + s * EB, 8.9, 0.07);   // cartouches
    // entrance terrace and steps
    const SW = 22.5;
    for (let k = 0; k < 4; k++) lbox(f, geo.stone, SW - k * 0.3, 0.19 * (k + 1), 4.4 - k * 0.6, c, 0, (4.4 - k * 0.6) / 2);
    for (const s of [-1, 1]) lbox(f, geo.stone, 0.5, 1.15, 4.4, c + s * (SW / 2 + 0.25), 0, 2.2);   // cheek walls
    kit.collidePoly([f.w2(c - SW / 2 - 0.5, 0), f.w2(c + SW / 2 + 0.5, 0), f.w2(c + SW / 2 + 0.5, 4.4), f.w2(c - SW / 2 - 0.5, 4.4)], 0.8);
    // two crouching limestone figures (Lorado Taft) on blocks between the arches
    for (const s of [-0.5, 0.5]) {
      const u = c + s * EB;
      lbox(f, geo.stone, 1.1, 0.9, 1.1, u, 0.76, 1.4);
      put(new THREE.SphereGeometry(0.5, 8, 6).scale(0.95, 1.35, 0.85).translate(u, 2.3, 1.4), f, geo.stone);   // hunched figure
      put(new THREE.SphereGeometry(0.24, 8, 5).translate(u, 2.95, 1.62), f, geo.stone);
    }
    // dormers over bays 2..12, four chimneys between them
    for (let i = -5; i <= 5; i++) dormer(f, c + i * EB, 2.3);
    for (const s of [-4.5, -1.5, 1.5, 4.5]) chimney(f, c + s * EB);
  }

  // ---------------------------------------------------------------- Gregory Drive pavilion: pediment + gable
  if (pavF) {
    const f = pavF, L = f.L, c = L / 2, ph = 4.1, hw = L / 2 + 0.45, ap = H + ph;
    const B = raw(), Sl = raw();
    B.tri([c - hw, H, 0], [c + hw, H, 0], [c, ap, 0], [0, 0, 1]);                       // tympanum
    const wb = -7.0;
    Sl.quad([c - hw - 0.3, H - 0.05, 0.95], [c, ap + 0.35, 0.95], [c, ap + 0.35, wb], [c - hw - 0.3, H - 0.05, wb], [-1, hw / ph, 0]);
    Sl.quad([c + hw + 0.3, H - 0.05, 0.95], [c, ap + 0.35, 0.95], [c, ap + 0.35, wb], [c + hw + 0.3, H - 0.05, wb], [1, hw / ph, 0]);
    put(B.geo(), f, geo.brick); put(Sl.geo(), f, geo.slate);
    // raking cornices
    const len = Math.hypot(hw, ph), ang = Math.atan2(ph, hw);
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(len + 0.5, 0.42, 0.9);
      g.rotateZ(-s * ang);
      g.translate(c + s * hw / 2, H + ph / 2 + 0.12, 0.45);
      put(g, f, geo.stone);
    }
    // arched window and two oculi in the tympanum
    opening(f, { u0: c - 0.65, u1: c + 0.65, v0: H + 0.55, v1: H + 2.75, arch: true, fw: 0.18, proud: 0.06, depth: -0.02 });
    for (const s of [-1, 1]) {
      const ring = new THREE.RingGeometry(0.42, 0.62, 12); ring.translate(c + s * 2.1, H + 1.25, 0.04); put(ring, f, geo.stone);
      const gl = new THREE.CircleGeometry(0.42, 12); gl.translate(c + s * 2.1, H + 1.25, 0.01); put(gl, f, geo.glass);
    }
    lbox(f, geo.stone, 2.9, 0.45, 0.35, c, 4.45, 0.18);   // door entablature
    for (let k = 0; k < 5; k++) lbox(f, geo.stone, 3.4, 0.18 * (k + 1), 2.2 - k * 0.4, c, 0, (2.2 - k * 0.4) / 2);   // stoop
    kit.collidePoly([f.w2(c - 1.8, 0), f.w2(c + 1.8, 0), f.w2(c + 1.8, 2.2), f.w2(c - 1.8, 2.2)], 0.9);
  }

  // ---------------------------------------------------------------- dormers and chimneys on the other ranges
  for (let i = 0; i < roofRing.length; i++) {
    const a = roofRing[i], b = roofRing[(i + 1) % roofRing.length], nO = edgeOut(roofRing, i);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 10 || nO[0] > 0.9 && L > 60) continue;                  // short edges; east front done above
    if (hasStack && Math.abs(a[0] - XS) < 0.1 && Math.abs(b[0] - XS) < 0.1 && Math.max(a[1], b[1]) > 280) continue;
    const f = frameOf(a, b, nO);
    const north = nO[1] < -0.9;
    const three = north && Math.min(a[0], b[0]) < -108 || (nO[0] < -0.9 && Math.max(a[1], b[1]) < 280);
    const { n, b: bw } = three ? bays(L, 3.4) : bays(L, north ? 5.0 : 4.0);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * bw;
      if (u < 3.6 || u > L - 3.6) continue;
      if (three && k % 2 === 0) continue;
      const wx = f.w2(u, 0)[0];
      if (north && wx > -143 && wx < -128) continue;          // under the pavilion gable
      dormer(f, u, three ? 1.9 : 2.0);
    }
  }
  // chimneys on Gregory Drive and south ranges (positions inferred from photos)
  for (const [x, z, side] of [[-151.5, 245.3, 'n'], [-118.5, 248.2, 'n'], [-170.0, 333.3, 's'], [-147.5, 333.2, 's'], [-98.5, 336.6, 's']]) {
    const nO = side === 'n' ? [0, -1] : [0, 1];
    const f = frameOf([x - 1, z], [x + 1, z], nO);
    chimney(f, 1, 1.9, 1.1, 25.2);
  }

  // ---------------------------------------------------------------- assemble
  const P = kit.PALETTE;
  const mats = {
    brick: kit.material({ color: '#83463a', top: '#7c4236', y0: 0, y1: 16, kind: 0 }),
    stone: kit.material({ color: P.limestone, kind: 1 }),
    slate: kit.material({ color: '#6e7c6e', top: '#7d8a7c', y0: 15, y1: 21, kind: 6, rough: 0.72 }),
    glass: kit.material({ color: P.glass, kind: 4 }),
  };
  for (const k of Object.keys(geo)) if (geo[k].length) group.add(kit.merge(geo[k], mats[k]));
  return { object: group };
}
