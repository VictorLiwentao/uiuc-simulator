// Tina Weedon Smith Memorial Hall, home of the School of Music and its recital hall (James M. White, 1920).
// Beaux-Arts, in dark red-brown brick with Bedford limestone trim. The main front faces EAST onto Mathews Avenue
// (it matches the OSM outline's shallow east projection; the deep west projection is the recital-hall stage block
// toward Foellinger). Modelled: the portico pavilion with four fluted Ionic columns in antis between broad brick
// piers, on a limestone podium with a full-width flight of steps between stone cheek blocks; behind the columns three
// dark bronze doors in stone surrounds and three tall multi-pane windows. A limestone entablature (fasciae, a frieze
// with roundels, wreaths and the name, dentils, cornice) runs right round the building. Over the portico a
// plain attic with a roundel at each end, then a full pediment with a central roundel and raking
// cornices. The windowless wings carry a recessed limestone panel and a string course between brick pilasters, under
// a low parapet; flat roofs behind. The north and south sides have white-framed windows between pilasters over a
// raised basement; the stage block has, on each flank, an entrance with two Ionic columns in antis, a tall
// bronze-framed window with a sculpted spandrel and a pedimented door. (Only "SMITH MEMORIAL HALL" on the portico
// frieze is legible in the photos, so the attic and wing friezes are left plain rather than given made-up words.)
export const meta = { name: 'Smith Memorial Hall', osm: ['w137490801'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.5 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.0085, OX = 92, OZ = 181, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // material buckets: geometries + raw triangles
  const mk = () => ({ g: [], t: [] });
  const Bk = mk(), Gl = mk(), Rf = mk();               // brick, glass + dark iron, roof metal
  const Tr = mk(), Sh = mk(), Bz = mk(), Fr = mk(), In = mk();   // limestone, shadowed stone, bronze, window bronze, lettering
                                                      // (all one vertex-coloured mesh)

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0, holes = []) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1, holes));
  function flatXZ(M, ring, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); M.g.push(g);
  }
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal. u runs along the wall.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep], d: [dx, 0, dz] };
  }
  // box in wall space: centred on u, from y0 up h, from zIn behind the face to zOut in front
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const g = new THREE.BoxGeometry(w, h, zOut + zIn); g.translate(u, y0 + h / 2, (zOut - zIn) / 2); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // box between depths d0 (front) and d1 (back), both measured behind the face
  const dbox = (M, fr, u, y0, w, h, d0, d1) => fbox(M, fr, u, y0, w, h, -d0, d1);
  const rectPts = (h) => { const a = h.u - h.w / 2, b = h.u + h.w / 2; return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]]; };
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) {
    const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g);
  }
  const q2 = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // Brick wall face with openings; each opening gets reveals and a back plane (glass unless h.fill) at depth D.
  function wall(fr, u0, u1, y0, y1, holes, D = 0.26) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(rectPts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); Bk.g.push(g);
    for (const h of holes) {
      const p = rectPts(h), dd = h.D || D;
      for (let i = h.noSill ? 1 : 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const hint = [fr.d[0] * (h.u - mu), (h.y0 + h.y1) / 2 - my, fr.d[2] * (h.u - mu)];
        quad(h.revealM || Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), hint);
      }
      flat(h.fill || Gl, fr, p, dd);
    }
  }
  // frame and glazing bars inside an opening (a cols x rows grid of panes), 3 cm in front of the glass
  function panes(fr, h, D, cols, rows, M = Fr, t = 0.055, bw = 0.09) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2;
    q2(M, fr, a, a + bw, h.y0, h.y1, dep); q2(M, fr, b - bw, b, h.y0, h.y1, dep);
    q2(M, fr, a, b, h.y0, h.y0 + bw, dep); q2(M, fr, a, b, h.y1 - bw, h.y1, dep);
    for (let i = 1; i < cols; i++) { const u = a + (b - a) * i / cols; q2(M, fr, u - t / 2, u + t / 2, h.y0, h.y1, dep); }
    for (let j = 1; j < rows; j++) { const y = h.y0 + (h.y1 - h.y0) * j / rows; q2(M, fr, a, b, y - t / 2, y + t / 2, dep); }
  }
  // a side window: opening + white sash + limestone sill and flat lintel (with a keystone on the upper row)
  function win(fr, holes, u, y0, y1, w, cols, rows, key = false) {
    const h = { u, w, y0, y1 }; holes.push(h);
    panes(fr, h, 0.26, cols, rows, Tr, 0.05, 0.08);
    fbox(Tr, fr, u, y0 - 0.16, w + 0.32, 0.16, 0.12);
    fbox(Tr, fr, u, y1, w + 0.4, 0.34, 0.06);
    if (key) fbox(Tr, fr, u, y1 - 0.06, 0.36, 0.46, 0.1);
    return h;
  }
  // basement window let into the limestone base (base face is 0.12 proud of the wall)
  function basement(fr, u) {
    q2(Gl, fr, u - 0.55, u + 0.55, 0.68, 1.28, -0.15);
    fbox(Tr, fr, u, 0.56, 1.34, 0.12, 0.22); fbox(Tr, fr, u, 1.28, 1.34, 0.1, 0.2);
    for (const s of [-1, 1]) fbox(Tr, fr, u + s * 0.61, 0.68, 0.12, 0.6, 0.2);
    fbox(Gl, fr, u, 0.68, 0.05, 0.6, 0.18);
  }
  // brick pilaster strip, 0.1 proud
  const pil = (fr, u, w) => fbox(Bk, fr, u, PF - 0.05, w, 11.0 - PF + 0.05, 0.1);
  // recessed limestone panel in a moulded frame, on a sill
  function panel(fr, u, y, w, h) {
    fbox(Tr, fr, u, y, w, h, 0.04);
    fbox(Tr, fr, u, y - 0.15, w + 0.3, 0.15, 0.09); fbox(Tr, fr, u, y + h, w + 0.3, 0.15, 0.09);
    for (const s of [-1, 1]) fbox(Tr, fr, u + s * (w / 2 + 0.075), y, 0.15, h, 0.09);
    fbox(Tr, fr, u, y - 0.33, w + 0.6, 0.18, 0.14);
  }
  const circ = (u, y, r, n = 14) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([u + Math.cos(a) * r, y + Math.sin(a) * r]); } return p; };
  function ring2(M, fr, u, y, r0, r1, dep, n = 14) {
    const sh = shapeOf(circ(u, y, r1, n)); sh.holes.push(new THREE.Path(circ(u, y, r0, n).map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // carved roundel: a raised moulded ring round a slightly sunk disc; dep = depth of the surface it sits on
  function roundel(fr, u, y, r, dep) {
    const pr = 0.1, ri = r * 0.72, n = 14;
    ring2(Tr, fr, u, y, ri, r, dep - pr, n);
    flat(Tr, fr, circ(u, y, ri, n), dep - 0.03);
    const co = circ(u, y, r, n), ci = circ(u, y, ri, n);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ru = (co[i][0] + co[j][0]) / 2 - u, ry = (co[i][1] + co[j][1]) / 2 - y;
      const out = [fr.d[0] * ru, ry, fr.d[2] * ru];
      quad(Sh, fr.P(co[i][0], co[i][1], dep), fr.P(co[j][0], co[j][1], dep), fr.P(co[j][0], co[j][1], dep - pr), fr.P(co[i][0], co[i][1], dep - pr), out);
      quad(Sh, fr.P(ci[i][0], ci[i][1], dep - 0.03), fr.P(ci[j][0], ci[j][1], dep - 0.03), fr.P(ci[j][0], ci[j][1], dep - pr), fr.P(ci[i][0], ci[i][1], dep - pr), [-out[0], -out[1], -out[2]]);
    }
  }
  // wreath roundel flanked by acanthus scrolls (over the portico piers)
  function wreath(fr, u, y, dep) {
    roundel(fr, u, y, 0.29, dep);
    for (const s of [-1, 1]) {
      flat(Sh, fr, s > 0 ? [[u + 0.28, y - 0.1], [u + 1.2, y - 0.16], [u + 1.2, y - 0.04], [u + 0.28, y + 0.06]]
        : [[u - 1.2, y - 0.16], [u - 0.28, y - 0.1], [u - 0.28, y + 0.06], [u - 1.2, y - 0.04]], dep - 0.025);
      ring2(Tr, fr, u + s * 0.62, y + 0.02, 0.07, 0.19, dep - 0.065, 10);
      ring2(Tr, fr, u + s * 1.02, y - 0.04, 0.05, 0.15, dep - 0.065, 10);
      flat(Sh, fr, circ(u + s * 0.62, y + 0.02, 0.07, 8), dep - 0.03); flat(Sh, fr, circ(u + s * 1.02, y - 0.04, 0.05, 8), dep - 0.03);
    }
  }
  // dentil course along a wall frame: blocks from d0 to d1 in front of the face, y0..y1
  function dentils(fr, u0, u1, y0, y1, d0, d1, step = 0.42, w = 0.17) {
    const n = Math.max(1, Math.round((u1 - u0) / step)), sp = (u1 - u0) / n;
    const L = [-fr.d[0], 0, -fr.d[2]];
    for (let i = 0; i <= n; i++) {
      const c = u0 + i * sp, a = c - w / 2, b = c + w / 2;
      q2(Tr, fr, a, b, y0, y1, -d1);
      quad(Tr, fr.P(a, y0, -d0), fr.P(b, y0, -d0), fr.P(b, y0, -d1), fr.P(a, y0, -d1), [0, -1, 0]);
      quad(Tr, fr.P(a, y0, -d0), fr.P(a, y0, -d1), fr.P(a, y1, -d1), fr.P(a, y1, -d0), L);
      quad(Tr, fr.P(b, y0, -d0), fr.P(b, y0, -d1), fr.P(b, y1, -d1), fr.P(b, y1, -d0), fr.d);
    }
  }
  // incised capitals from a 5-row pixel font, as flat strokes 3 cm proud of the stone, centred on uc
  const FONT = {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'],
    F: ['###', '#..', '##.', '#..', '#..'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    L: ['#..', '#..', '#..', '#..', '###'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
    O: ['###', '#.#', '#.#', '#.#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], C: ['###', '#..', '#..', '#..', '###'], G: ['###', '#..', '#.#', '#.#', '###'],
  };
  function text(fr, str, uc, y0, h, dep) {
    const py = h / 5, px = py * 0.85;
    let wpx = -1; for (const ch of str) wpx += (ch === ' ' ? 2 : FONT[ch][0].length) + 1;
    let u = uc - wpx * px / 2;
    for (const ch of str) {
      if (ch === ' ') { u += 3 * px; continue; }
      const g = FONT[ch], gw = g[0].length;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < gw; c++) {
          if (g[r][c] !== '#') continue;
          let e = c; while (e + 1 < gw && g[r][e + 1] === '#') e++;
          q2(In, fr, u + c * px, u + (e + 1) * px, y0 + h - (r + 1) * py, y0 + h - r * py, dep);
          c = e;
        }
      }
      u += (gw + 1) * px;
    }
  }
  // fluted shaft (n flutes), from radius r0 at y0 to r1 at y1
  function fluted(x, z, y0, y1, r0, r1, n) {
    const N = n * 2, pt = (i, y, r) => { const a = (i % N) / N * Math.PI * 2, k = i % 2 ? 0.86 : 1; return [x + Math.cos(a) * r * k, y, z + Math.sin(a) * r * k]; };
    for (let i = 0; i < N; i++) {
      const am = (i + 0.5) / N * Math.PI * 2;
      quad(Tr, pt(i, y0, r0), pt(i + 1, y0, r0), pt(i + 1, y1, r1), pt(i, y1, r1), [Math.cos(am), 0, Math.sin(am)]);
    }
  }
  // Ionic column: Attic base on a square plinth, fluted shaft, volute capital facing (nx,nz), abacus top at yTop
  function ionic(cx, cz, nx, nz, y0, yTop, R = 0.52) {
    const m = new THREE.Matrix4().makeBasis(new V3(nz, 0, -nx), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(cx, 0, cz);
    const r1 = R * 0.85, s0 = y0 + 0.56, s1 = yTop - 0.62, parts = [];
    parts.push(kit.box(1.3, 0.24, 1.3, 0, y0, 0));
    parts.push(kit.cyl(R + 0.1, R + 0.13, 0.14, 0, y0 + 0.24, 0, 16, true));
    parts.push(kit.cyl(R + 0.03, R + 0.05, 0.08, 0, y0 + 0.38, 0, 16, true));
    parts.push(kit.cyl(R + 0.03, R + 0.08, 0.1, 0, y0 + 0.46, 0, 16, true));
    parts.push(kit.cyl(r1 + 0.04, r1 + 0.04, 0.08, 0, s1, 0, 16, true));
    parts.push(kit.cyl(r1 + 0.11, r1 + 0.03, 0.16, 0, s1 + 0.08, 0, 16, true));
    parts.push(kit.box(1.28, 0.34, 0.8, 0, s1 + 0.16, 0));
    for (const s of [-1, 1]) parts.push(new THREE.CylinderGeometry(0.25, 0.25, 0.92, 14).rotateX(Math.PI / 2).translate(s * 0.6, s1 + 0.27, 0));
    parts.push(kit.box(1.22, 0.12, 1.22, 0, yTop - 0.12, 0));
    for (const g of parts) { g.applyMatrix4(m); Tr.g.push(g); }
    // the volutes' spiral: a sunk channel and an eye on each face
    for (const s of [-1, 1]) for (const f of [-1, 1]) for (const g of [new THREE.RingGeometry(0.14, 0.19, 14), new THREE.CircleGeometry(0.07, 8)]) {
      if (f < 0) g.rotateY(Math.PI);
      g.translate(s * 0.6, s1 + 0.27, f * 0.49); g.applyMatrix4(m); Sh.g.push(g);
    }
    fluted(cx, cz, s0, s1, R, r1, 20);
  }

  // ---------------------------------------------------------------- plan and levels (local metres)
  const PF = 1.95;                   // podium / porch floor = top of the limestone base
  const AR = 10.95;                  // architrave soffit = capital tops
  const CT = 13.4;                   // top of the main cornice
  const AT = 15.35;                  // top of the portico attic
  const PC = 16.3;                   // top of the pediment's horizontal cornice
  const RIDGE = 19.0;                // pediment apex (OSM height 19 m)
  const RISE = PF / 9;               // nine risers to the podium
  // outline (from OSM w137490801): main block, the portico pavilion on the east, the stage block on the west
  const OUT = [[-15.5, -19.5], [31.8, -19.5], [31.8, -9.4], [34, -9.4], [34, 9.4], [31.8, 9.4], [31.8, 19.45], [-15.5, 19.45],
    [-15.5, 13.4], [-17.55, 13.4], [-17.55, 8.6], [-32.7, 8.6], [-32.7, -10.3], [-17.55, -10.3], [-17.55, -14.05], [-15.5, -14.05]];
  // one wall frame per outline edge; origin at the edge's end so that u runs left to right seen from outside
  const F = OUT.map((a, i) => {
    const b = OUT[(i + 1) % OUT.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { fr: frame(b[0], b[1], (b[1] - a[1]) / L, -(b[0] - a[0]) / L), L };
  });
  // antae: limestone plinth and capital wrapped round a pier from 7 cm in front back to depth PD
  function anta(fr, ua, ub, PD) {
    fbox(Tr, fr, (ua + ub) / 2, AR - 0.34, ub - ua, 0.34, 0.07, PD);
    fbox(Tr, fr, (ua + ub) / 2, PF, ub - ua, 0.5, 0.06, PD);
  }
  // recessed porch between u0 and u1, depth PD, with Ionic columns in antis; returns the frame of its back wall
  function porch(fr, u0, u1, PD, cols) {
    quad(Bk, fr.P(u0, PF, 0), fr.P(u0, PF, PD), fr.P(u0, 11.0, PD), fr.P(u0, 11.0, 0), fr.d);
    quad(Bk, fr.P(u1, PF, 0), fr.P(u1, PF, PD), fr.P(u1, 11.0, PD), fr.P(u1, 11.0, 0), [-fr.d[0], 0, -fr.d[2]]);
    for (const uc of cols) { const p = fr.P(uc, 0, 0.55); ionic(p[0], p[2], fr.n[0], fr.n[2], PF, AR); }
    const p = fr.P(u0, 0, PD); return frame(p[0], p[2], fr.n[0], fr.n[2]);
  }

  // ---------------------------------------------------------------- base, entablature, parapet, flat roofs
  ext(Tr, OUT, 0, 1.7, 0.12);                       // limestone base (raised basement)
  ext(Tr, OUT, 1.66, PF, 0.2);                      // base course / podium edge
  ext(Tr, OUT, AR, 11.25, 0.12);                    // architrave: two fasciae and a crown
  ext(Tr, OUT, 11.25, 11.55, 0.15);
  ext(Tr, OUT, 11.55, 11.65, 0.21);
  ext(Tr, OUT, 11.65, 12.5, 0.1);                   // frieze
  ext(Tr, OUT, 12.5, 12.6, 0.2);                    // bed moulding
  ext(Tr, OUT, 12.6, 12.85, 0.2);                   // dentil band
  ext(Tr, OUT, 12.85, 13.18, 0.7);                  // corona
  ext(Tr, OUT, 13.18, CT, 0.62);                    // cyma
  for (const f of F) if (f.L > 1.4) dentils(f.fr, 0.45, f.L - 0.45, 12.6, 12.85, 0.2, 0.36);
  ext(Tr, OUT, CT, 13.88, 0, [kit.offset(OUT, -0.4)]);                 // low limestone parapet
  ext(Rf, kit.offset(OUT, 0.05), 13.88, 13.97, 0, [kit.offset(OUT, -0.45)]);   // metal coping
  flatXZ(Rf, kit.offset(OUT, -0.38), 13.5);                           // flat roofs behind it

  // ---------------------------------------------------------------- portico pavilion (east front, faces +x)
  {
    const { fr } = F[3];                             // u = 9.4 - z
    wall(fr, 0, 3.0, PF - 0.05, 11.0, []); wall(fr, 15.8, 18.8, PF - 0.05, 11.0, []);
    anta(fr, -0.07, 3.07, 3.0); anta(fr, 15.73, 18.87, 3.0);
    const fb = porch(fr, 3.0, 15.8, 3.0, [3.775, 7.525, 11.275, 15.025]), holes = [];
    for (const u of [2.65, 6.4, 10.15]) {
      // tall bronze door with a glazed transom, in a stone surround with a frieze and cornice head
      const D = 0.3, w = 1.75, y1 = 5.0;
      holes.push({ u, w, y0: PF, y1, revealM: Tr, D, noSill: true });
      q2(Bz, fb, u - w / 2, u + w / 2, PF, 4.2, D - 0.04);
      dbox(Bz, fb, u, PF, 0.08, 4.2 - PF, D - 0.075, D - 0.04);
      for (const s of [-1, 1]) {
        dbox(Bz, fb, u + s * w / 4, 3.0, w / 2 - 0.22, 0.09, D - 0.07, D - 0.04);
        dbox(Bz, fb, u + s * w / 4, PF + 0.05, w / 2 - 0.22, 0.4, D - 0.06, D - 0.04);
      }
      dbox(Bz, fb, u, 4.2, w, 0.12, D - 0.08, D - 0.01);
      for (const k of [-1, 1]) q2(Bz, fb, u + k * w / 6 - 0.03, u + k * w / 6 + 0.03, 4.32, y1, D - 0.03);
      for (const s of [-1, 1]) fbox(Tr, fb, u + s * (w / 2 + 0.2), PF, 0.4, y1 + 0.32 - PF, 0.1);
      fbox(Tr, fb, u, y1, w + 0.8, 0.32, 0.1);
      fbox(Tr, fb, u, y1 + 0.32, w + 0.8, 0.45, 0.05);
      fbox(Tr, fb, u, y1 + 0.77, w + 1.05, 0.1, 0.16);
      fbox(Tr, fb, u, y1 + 0.87, w + 1.25, 0.22, 0.26);
      // tall multi-pane window above, on a stone sill
      const h = { u, w: 2.4, y0: 7.45, y1: 10.5, D }; holes.push(h);
      panes(fb, h, D, 5, 6);
      fbox(Tr, fb, u, 7.25, 2.75, 0.2, 0.12);
    }
    wall(fb, 0, 12.8, PF - 0.05, 11.0, holes);
    // frieze: wreaths over the piers, roundels over the outer columns, the inscription between
    for (const u of [1.5, 17.3]) wreath(fr, u, 12.07, -0.1);
    for (const u of [3.7, 15.1]) roundel(fr, u, 12.07, 0.32, -0.1);
    text(fr, 'SMITH MEMORIAL HALL', 9.4, 11.86, 0.42, -0.13);
    // pavilion returns
    wall(F[2].fr, 0, F[2].L, PF - 0.05, 11.0, []); wall(F[4].fr, 0, F[4].L, PF - 0.05, 11.0, []);

    // podium steps between two stone cheek blocks, with two iron handrails
    for (let i = 1; i <= 8; i++) bx(Tr, 34.0, 34.2 + i * 0.38, 0, PF - i * RISE, -8.0, 8.0);
    const XS = 34.2 + 8 * 0.38;
    for (const s of [-1, 1]) {
      bx(Tr, 31.7, XS + 0.1, 0, PF, s > 0 ? 8.0 : -10.6, s > 0 ? 10.6 : -8.0);
      bx(Tr, 31.7, XS + 0.16, PF, PF + 0.16, s > 0 ? 7.94 : -10.66, s > 0 ? 10.66 : -7.94);
      const z = s * 2.4;
      beam(Gl, [34.35, PF + 0.95, z], [XS - 0.1, RISE + 0.95, z], 0.06, 0.06);
      for (const [x, y] of [[34.35, PF], [XS - 0.1, RISE]]) Gl.g.push(kit.box(0.06, 0.98, 0.06, x, y, z));
    }
    colBox(33.9, XS + 0.2, -10.7, 10.7, 2.1);
  }

  // ---------------------------------------------------------------- portico attic and pediment
  {
    const A = rr(25.95, 34.1, -9.5, 9.5);         // a touch proud of the pavilion so the parapet coping stays inside
    ext(Tr, A, CT, AT);
    ext(Tr, A, CT, 13.62, 0.1);                      // attic plinth
    const frA = frame(34.1, 9.5, 1, 0);              // u = 9.5 - z
    for (const u of [1.4, 17.6]) { fbox(Tr, frA, u, 13.62, 2.8, AT - 13.62, 0.05); roundel(frA, u, 14.45, 0.46, -0.05); }
    // horizontal cornice of the pediment, returned along the sides and back
    ext(Tr, A, AT, 15.5, 0.12);
    ext(Tr, A, 15.5, 15.72, 0.12);
    ext(Tr, A, 15.72, 16.08, 0.55);
    ext(Tr, A, 16.08, PC, 0.48);
    dentils(frA, 0.3, 18.7, 15.5, 15.72, 0.12, 0.27, 0.36, 0.15);
    for (const fr of [frame(34.1, -9.5, 0, -1), frame(25.95, 9.5, 0, 1)]) dentils(fr, 0.3, 7.85, 15.5, 15.72, 0.12, 0.27, 0.36, 0.15);
    // roof: shallow gable from the front over the attic; eaves sit on the side cornices
    const HW = 10.0, YE = PC + 0.04, k = (RIDGE - YE) / HW, X0 = 25.5, X1 = 34.67;
    for (const s of [-1, 1]) quad(Rf, [X0, YE, s * HW], [X1, YE, s * HW], [X1, RIDGE, 0], [X0, RIDGE, 0], [0, 1, s * k]);
    beam(Rf, [X0, RIDGE + 0.02, 0], [X1, RIDGE + 0.02, 0], 0.22, 0.1);
    // raking cornices: sloped prisms whose top runs 3 cm under the roof and whose foot sits on the horizontal
    // cornice; a corona (front x 34.6) over a shallower bed moulding (front x 34.42)
    const yT = (z) => YE - 0.03 + k * (HW - Math.abs(z)), xa = 34.0;
    function rake(xb, t0, t1, s) {
      const zb = HW - (t1 - 0.01) / k, zt = Math.min(HW, HW - (t0 - 0.01) / k);
      const pts = [[0, yT(0) - t1], [zb, PC], [zt, PC], [zt, Math.max(PC + 0.01, yT(zt) - t0)], [0, yT(0) - t0]];   // (|z|, y)
      const P = (x, [zz, y]) => [x, y, s * zz], f = pts.map(p => P(xb, p));
      tri(Tr, f[0], f[1], f[2], [1, 0, 0]); tri(Tr, f[0], f[2], f[3], [1, 0, 0]); tri(Tr, f[0], f[3], f[4], [1, 0, 0]);
      quad(Tr, P(xa, pts[0]), P(xb, pts[0]), P(xb, pts[1]), P(xa, pts[1]), [0, -1, -s * k]);     // soffit
      quad(Tr, P(xa, pts[4]), P(xb, pts[4]), P(xb, pts[3]), P(xa, pts[3]), [0, 1, s * k]);       // top
      quad(Tr, P(xa, pts[2]), P(xb, pts[2]), P(xb, pts[3]), P(xa, pts[3]), [0, 0, s]);           // foot end
    }
    for (const s of [-1, 1]) {
      rake(34.65, 0, 0.36, s); rake(34.47, 0.36, 0.62, s);
      bx(Tr, 33.8, 34.55, PC, PC + 0.42, s > 0 ? 9.2 : -10.0, s > 0 ? 10.0 : -9.2);   // small plinth at each foot
    }
    // tympanum, flush with the attic face, with its central roundel
    const zc = HW - 0.61 / k, ty = yT(0) - 0.62;
    tri(Tr, [34.07, PC, zc + 0.4], [34.07, PC, -zc - 0.4], [34.07, ty + 0.15, 0], [1, 0, 0]);
    roundel(frame(34.07, 9.5, 1, 0), 9.5, PC + 0.72, 0.62, 0);
    // back gable in stone
    { const y9 = YE + k * (HW - 9.5) - 0.02;
      const pts = [[9.5, PC], [9.5, y9], [0, RIDGE - 0.03], [-9.5, y9], [-9.5, PC]].map(([z, y]) => [25.95, y, z]);
      tri(Tr, pts[0], pts[1], pts[2], [-1, 0, 0]); tri(Tr, pts[0], pts[2], pts[4], [-1, 0, 0]); tri(Tr, pts[2], pts[3], pts[4], [-1, 0, 0]); }
    // acroterion block at the apex
    bx(Tr, 33.6, 34.71, RIDGE - 0.3, RIDGE + 0.36, -1.1, 1.1);
  }

  // ---------------------------------------------------------------- front wings (windowless, with blank panels)
  function wing(f, U) {
    const { fr, L } = f, P0 = 1.0, P1 = L - 1.6, sc = (P0 + P1) / 2;
    wall(fr, 0, L, PF - 0.05, 11.0, []);
    pil(fr, U(P0 / 2), P0);
    pil(fr, U((P1 + L + 0.1) / 2), L + 0.1 - P1);
    fbox(Tr, fr, L / 2, 7.25, L, 0.25, 0.15);         // string course
    panel(fr, U(sc), 8.25, 3.4, 2.15);
    for (const s of [1.65, 7.25, 9.0]) roundel(fr, U(s), 12.07, 0.33, -0.1);
  }
  wing(F[1], s => s);                                // north wing: u from the pavilion outward
  wing(F[5], s => F[5].L - s);                       // south wing: u from the outer corner

  // ---------------------------------------------------------------- north and south sides of the main block
  function longSide(f, U) {
    const { fr, L } = f, holes = [], s0 = 1.6, s1 = L - 1.2, n = 8, bw = (s1 - s0) / n;
    for (let k = 0; k < n; k++) {
      const u = U(s0 + bw * (k + 0.5));
      win(fr, holes, u, 2.75, 5.05, 1.5, 2, 3);
      win(fr, holes, u, 6.45, 9.95, 1.5, 2, 4, true);
      basement(fr, u);
      if (k > 0) pil(fr, U(s0 + bw * k), 0.9);
    }
    pil(fr, U(0.8), 1.6); pil(fr, U(L - 0.6), 1.2);
    wall(fr, 0, L, PF - 0.05, 11.0, holes);
  }
  longSide(F[0], s => s);
  longSide(F[6], s => F[6].L - s);

  // ---------------------------------------------------------------- west side: stage block and the short returns
  // flank entrances (north and south faces of the stage block), s measured from the west corner
  function flank(f, U) {
    const { fr, L } = f, holes = [];
    const pu0 = Math.min(U(2.1), U(7.85)), pu1 = Math.max(U(2.1), U(7.85)), uw = U(11.5);
    win(fr, holes, uw, 2.75, 5.05, 1.5, 2, 3); win(fr, holes, uw, 6.45, 9.95, 1.5, 2, 4, true); basement(fr, uw);
    wall(fr, 0, pu0, PF - 0.05, 11.0, holes.filter(h => h.u < pu0)); wall(fr, pu1, L, PF - 0.05, 11.0, holes.filter(h => h.u > pu1));
    const c0 = U(0.05), c1 = U(2.17), a0 = U(7.78), a1 = U(8.65);
    anta(fr, Math.min(c0, c1), Math.max(c0, c1), 1.8); anta(fr, Math.min(a0, a1), Math.max(a0, a1), 1.8);
    const fb = porch(fr, pu0, pu1, 1.8, [U(2.9), U(7.05)]), bh = [], D = 0.3, uc = (pu1 - pu0) / 2, w = 2.8, a = uc - w / 2, b = uc + w / 2;
    // one tall bronze-framed opening: door with a pediment hood, window, sculpted spandrel, transom
    bh.push({ u: uc, w, y0: PF, y1: 10.65, revealM: Bz, D, noSill: true });
    q2(Bz, fb, a, b, PF, 6.1, D - 0.04); q2(Bz, fb, a, b, 8.7, 9.65, D - 0.04); q2(Bz, fb, a, b, 10.55, 10.65, D - 0.04);
    q2(Gl, fb, uc - 0.85, uc + 0.85, PF, 5.2, D - 0.07);
    dbox(Bz, fb, uc, PF, 0.07, 5.2 - PF, D - 0.1, D - 0.07);
    for (const s of [-1, 1]) dbox(Bz, fb, uc + s * 0.92, PF, 0.12, 5.3 - PF, D - 0.1, D - 0.04);
    dbox(Fr, fb, uc, 5.2, 2.3, 0.15, 0.04, D - 0.04);
    flat(Fr, fb, [[uc - 1.1, 5.35], [uc + 1.1, 5.35], [uc, 5.95]], 0.04);
    for (const s of [-1, 1]) quad(Fr, fb.P(uc, 5.95, 0.04), fb.P(uc + s * 1.1, 5.35, 0.04), fb.P(uc + s * 1.1, 5.35, D - 0.04), fb.P(uc, 5.95, D - 0.04), [fb.d[0] * s * 0.5, 1, fb.d[2] * s * 0.5]);
    panes(fb, { u: uc, w, y0: 6.1, y1: 8.7 }, D, 4, 6);
    panes(fb, { u: uc, w, y0: 9.65, y1: 10.55 }, D, 4, 2);
    dbox(Fr, fb, uc, 8.88, 1.0, 0.6, D - 0.1, D - 0.04);
    for (const s of [-1, 1]) dbox(Fr, fb, uc + s * 0.92, 8.95, 0.55, 0.45, D - 0.075, D - 0.04);
    wall(fb, 0, pu1 - pu0, PF - 0.05, 11.0, bh);
    // steps between low cheek walls
    const um = (pu0 + pu1) / 2, sw = pu1 - pu0, out = 0.2 + 8 * 0.38;
    for (let i = 1; i <= 8; i++) fbox(Tr, fr, um, 0, sw, PF - i * RISE, 0.2 + i * 0.38, 0);
    for (const s of [-1, 1]) fbox(Tr, fr, um + s * (sw / 2 + 0.25), 0, 0.5, PF + 0.14, out + 0.12, 0);
    const p0 = fr.P(pu0 - 0.5, 0, 0), p1 = fr.P(pu1 + 0.5, 0, -out - 0.15);
    colBox(Math.min(p0[0], p1[0]), Math.max(p0[0], p1[0]), Math.min(p0[2], p1[2]), Math.max(p0[2], p1[2]), 2.1);
  }
  flank(F[10], s => s);                              // south face, u east from the west corner
  flank(F[12], s => F[12].L - s);                    // north face, u west towards the west corner
  // the stage block's west end, toward Foellinger
  {
    const { fr, L } = F[11], holes = [];
    pil(fr, 0.6, 1.2); pil(fr, L - 0.6, 1.2);
    fbox(Tr, fr, L / 2, 7.25, L, 0.25, 0.15);
    for (const u of [4.7, L / 2, L - 4.7]) { win(fr, holes, u, 2.75, 5.05, 1.5, 2, 3); basement(fr, u); panel(fr, u, 8.3, 2.5, 1.8); }
    wall(fr, 0, L, PF - 0.05, 11.0, holes);
  }
  for (const i of [7, 15]) {
    const { fr, L } = F[i], holes = [];
    win(fr, holes, L / 2, 2.75, 5.05, 1.5, 2, 3); win(fr, holes, L / 2, 6.45, 9.95, 1.5, 2, 4, true); basement(fr, L / 2);
    wall(fr, 0, L, PF - 0.05, 11.0, holes);
  }
  for (const i of [8, 9, 13, 14]) wall(F[i].fr, 0, F[i].L, PF - 0.05, 11.0, []);

  // ---------------------------------------------------------------- collision on the footprint
  const fp = kit.footprint('w137490801');
  kit.collidePoly(fp ? fp.outer : OUT.map(([x, z]) => W(x, z)), 19);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#774d40', kind: 0, top: '#7d5244', y0: 2, y1: 14 });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, y0: 900, y1: 1000 });   // limestone + bronze + lettering
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const roof = kit.material({ color: '#686e72', kind: 5, rough: 0.7, metal: 0.3 });
  const fin = (M) => {
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); g.computeVertexNormals(); M.g.push(g); }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const tint = (M, hex) => fin(M).map(g => kit.tint(g, hex));
  const group = new THREE.Group();
  group.add(
    kit.merge(fin(Bk), brick),
    kit.merge([...tint(Tr, '#c9bda5'), ...tint(Sh, '#9c9483'), ...tint(Bz, '#3a2d24'), ...tint(Fr, '#5c4b3c'), ...tint(In, '#918a7d')], trim),
    kit.merge(fin(Gl), glass),
    kit.merge(fin(Rf), roof),
  );
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
