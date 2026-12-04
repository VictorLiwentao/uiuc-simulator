// Loomis Laboratory of Physics, at the north-east corner of Green Street and Goodwin Avenue (Goodwin runs along its
// west side). A late-1950s modernist laboratory, modelled from a photo taken across the intersection from the
// south-west, in evening sun:
//  - a four-storey slab of tan-orange brick with a flat roof and a thin light coping, set well back from Goodwin, its
//    long west face lined with pairs of white-framed windows (several with window air-conditioners) at an even
//    rhythm and ending in a blank stretch of brick at the north; a low pale penthouse (cream walls, white roof edge,
//    louvres) on the southern part of its roof;
//  - in front of it, along Goodwin and round the corner onto Green Street, a long single-storey pavilion: a
//    floor-to-ceiling glass wall with slim mullions and a transom, recessed under a thick white fascia/roof slab,
//    closed at the north end by a white pier; a solid white block at the corner holds a doorway under a flat canopy,
//    with a plaque beside it.
// Only the Goodwin front and the corner were photographed (and trees hide much of them); the steel frame seen over
// the roofline at the top left is taken to be on the taller Materials Research Laboratory behind, so it is not
// modelled here. The rest follows the same language and is inferred: a second four-storey wing runs east along the
// north side (the slabs form an L), a three-storey brick link runs north to the MRL, the Green Street frontage
// continues the pavilion (glass in front of the slab, then brick with tall windows round the lecture halls, whose
// raised roof shows behind the fascia, ending in a white pier), the north and east sides are plain brick service
// fronts under the same fascia, and the roofs carry skylights, lab exhaust stacks, cooling towers and air handlers.
// Local frame: x east, z south; the OSM outline is turned ~0.8 deg, so the group is rotated.
export const meta = { name: 'Loomis Laboratory of Physics', osm: ['w142439017'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.0135, OX = 338.0, OZ = -400.0;

  // ---------------------------------------------------------------- outline (local) and levels
  const XW = -43.36, XE = 42.95, ZN = -24.18, ZS = 24.95;          // main block
  const WX0 = 9.14, WX1 = 24.05, WZN = -55.78;                      // link wing to the MRL
  const AX0 = -24, AX1 = -6, AZ0 = -14, AZ1 = 20.4;                 // west wing (behind the Goodwin pavilion)
  const BX0 = -12, BZ1 = -6.5;                                      // north wing: x BX0..XE, z ZN..BZ1
  const FL = [0.6, 4.6, 8.6, 12.6];                                 // floor levels (raised ground floor)
  const SILL = 0.9, WH = 1.95, WP = 3.1;                            // window pair: sill above floor, height, width
  const ROOF = 16.2, PAR = 16.8, WROOF = 12.4, WPAR = 13.0;
  const SOFF = 4.45, PODH = 5.3, PODR = 5.15, OVH = 1.2, FAS = 0.35; // pavilion: soffit, fascia top, roof, overhang
  const Y5 = 5.0;                                                    // slab walls start just under the pavilion roof

  const C = {
    brick: '#b48a64', reveal: '#9d7654', fascia: '#ebe7de', soffit: '#ddd8cd', white: '#e8e4da', cream: '#d8cfb7',
    cope: '#d9d4c9', roof: '#6c6964', proof: '#76726b', pave: '#b2ada4', sill: '#d6d1c5', frame: '#f1eee6', ac: '#dedcd5',
    plaque: '#3a3836',
  };
  const K = { alu: '#b4b5b1', bronze: '#2f2b27', galv: '#a7a9a5', dark: '#45484a', stack: '#8d9094', door: '#23282b', unit: '#b8bab4' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, C.brick), Tr = mk(true, C.fascia), Gl = mk(false, '-'), Mt = mk(true, K.bronze);
  const add = (M, g) => { if (M.vc) kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r, h, x, y, z, seg = 10) => add(M, kit.cyl(r, r, h, x, y, z, seg));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the plane; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const hquad = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  // brick wall plane at depth dep with real openings: brick reveals D deep, glass at the back
  function wallAt(fr, u0, u1, y0, y1, dep, holes) {
    Bk.col = C.brick;
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); add(Bk, g);
    Bk.col = C.reveal;
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D),
          [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
    Bk.col = C.brick;
  }
  // inward-facing walls along a closed ring (parapet backs), and a flat roof
  function ringWalls(M, ring, y0, y1, inward) {
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = (A > 0 ? 1 : -1) * (inward ? -1 : 1);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const n = [(b[1] - a[1]) * s, 0, -(b[0] - a[0]) * s];
      quad(M, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n);
    }
  }
  function flatRoof(M, ring, y) {
    const sh = new THREE.Shape(ring.map(([x, z]) => new V2(x, -z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); add(M, g);
  }
  // parapet top: brick backs from the roof up, a light coping ring overhanging the faces a little
  function parapet(ring, roofY, parY) {
    const inner = kit.offset(ring, -0.32);
    Bk.col = C.reveal; ringWalls(Bk, inner, roofY, parY, true); Bk.col = C.brick;
    Tr.col = C.cope; add(Tr, kit.extrude(kit.offset(ring, 0.06), parY - 0.03, parY + 0.16, [kit.offset(ring, -0.36)]));
    Tr.col = C.roof; flatRoof(Tr, inner, roofY);
  }

  // ---------------------------------------------------------------- slab windows
  // a pair of white-framed windows in one opening: outer frame, centre post, a transom over the lower (hopper) lights
  function pairFrame(fr, h) {
    const d = h.D - 0.03, t = 0.08, uc = (h.u0 + h.u1) / 2;
    Tr.col = C.frame;
    const q = (a, b, c, e) => fquad(Tr, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    q(uc - 0.07, uc + 0.07, h.y0 + t, h.y1 - t);
    q(h.u0 + t, uc - 0.07, h.y0 + 0.62, h.y0 + 0.69); q(uc + 0.07, h.u1 - t, h.y0 + 0.62, h.y0 + 0.69);
    // precast sill
    Tr.col = C.sill; fbx(Tr, fr, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.12, h.y0, -0.07, 0);
  }
  // window air-conditioner in one half of the pair (deterministic pick)
  let acSeed = 7;
  function maybeAC(fr, h, rate) {
    acSeed = (acSeed * 16807) % 2147483647;
    const r = acSeed / 2147483647;
    if (r > rate) return;
    const uc = r < rate / 2 ? h.u0 + 0.8 : h.u1 - 0.8;
    Tr.col = C.ac; fbx(Tr, fr, uc - 0.34, uc + 0.34, h.y0 + 0.06, h.y0 + 0.52, -0.32, 0.14);
    Mt.col = K.unit; fbx(Mt, fr, uc - 0.3, uc + 0.3, h.y0 + 0.12, h.y0 + 0.46, -0.34, -0.31);
  }
  // one slab face: brick from yb to the parapet, window pairs at 'us' (centres) on the floors 'fl(u)'
  function slabFace(fr, L, yb, top, us, fl, ac = 0.3, doors = []) {
    const holes = [];
    for (const u of us) for (const f of fl(u)) holes.push({ u0: u - WP / 2, u1: u + WP / 2, y0: FL[f] + SILL, y1: FL[f] + SILL + WH, D: 0.2 });
    for (const dr of doors) holes.push({ u0: dr - 1.0, u1: dr + 1.0, y0: 0, y1: 2.75, D: 0.35, door: true });
    wallAt(fr, 0, L, yb, top, 0, holes);
    for (const h of holes) {
      if (h.door) { doorFrame(fr, h); continue; }
      pairFrame(fr, h); maybeAC(fr, h, ac);
    }
  }
  // glazed double door in a brick opening, with a thin flat canopy
  function doorFrame(fr, h) {
    const d = h.D - 0.03, uc = (h.u0 + h.u1) / 2;
    Mt.col = K.bronze;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + 0.1, h.y0, h.y1); q(h.u1 - 0.1, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y1 - 0.1, h.y1); q(uc - 0.05, uc + 0.05, h.y0, h.y1);
    q(h.u0, h.u1, 2.15, 2.25); q(h.u0, h.u1, h.y0, h.y0 + 0.12);
    Tr.col = C.fascia; fbx(Tr, fr, h.u0 - 0.6, h.u1 + 0.6, h.y1 + 0.25, h.y1 + 0.45, -1.3, 0);
  }

  // ---------------------------------------------------------------- the slabs (an L) and the link wing
  const pairsAt = (a, b, pitch) => { const n = Math.floor((b - a - WP) / pitch + 1e-6) + 1, s = a + (b - a - (n - 1) * pitch) / 2; return Array.from({ length: n }, (_, i) => s + i * pitch); };
  const up = (u) => [1, 2, 3], all = (u) => [0, 1, 2, 3];
  {
    // west wing, Goodwin side (photographed): u runs south from the north end, which is a blank stretch of brick
    const fr = frame(AX0, AZ0, -1, 0), L = AZ1 - AZ0;
    slabFace(fr, L, Y5, PAR, [8.4, 14.2, 20.0, 25.8, 31.6], up, 0.4);
  }
  { const fr = frame(BX0, AZ0, 0, -1); slabFace(fr, BX0 - AX0, Y5, PAR, [6.0], up, 0); }                          // west wing north end
  { const fr = frame(BX0, ZN, -1, 0); slabFace(fr, AZ0 - ZN, Y5, PAR, [5.1], up, 0); fquad(Bk, fr, 0, OVH, -0.3, Y5 + 0.01, 0); } // north wing west end
  { const fr = frame(AX0, AZ1, 0, 1); slabFace(fr, AX1 - AX0, Y5, PAR, [4.6, 13.4], up); }                       // west wing south end
  { const fr = frame(AX1, AZ1, 1, 0); slabFace(fr, AZ1 - BZ1, Y5, PAR, [2.8, 8.6, 14.4, 20.2], up); }              // west wing east side
  {
    // north wing, south side, above the pavilion and the lecture halls
    const fr = frame(AX1, BZ1, 0, 1), L = XE - AX1;
    slabFace(fr, L, Y5, PAR, pairsAt(0, L, 5.8), up);
    fquad(Bk, fr, L - OVH, L, -0.3, Y5 + 0.01, 0);       // the corner below, under the pavilion fascia
  }
  { const fr = frame(XE, BZ1, 1, 0); slabFace(fr, BZ1 - ZN, -0.3, PAR, [3.04, 8.84, 14.64], (u) => Math.abs(u - 8.84) < 0.1 ? [1, 2, 3] : all(u), 0.25, [8.84]); } // B east end
  {
    // north side: the link wing covers the lower three floors between WX0 and WX1
    const fr = frame(XE, ZN, 0, -1), L = XE - BX0, us = pairsAt(1.0, L - 1.0, 5.8);
    const hit = (u) => { const x = XE - u; return x + WP / 2 > WX0 - 0.4 && x - WP / 2 < WX1 + 0.4; };
    const ud = us.filter(u => XE - u > WX1 + 0.4 + WP / 2).pop();   // door bay just east of the link
    slabFace(fr, L, -0.3, PAR, us, (u) => hit(u) ? [3] : u === ud ? [1, 2, 3] : [0, 1, 2, 3], 0.2, [ud]);
  }
  // the link wing: three floors, pairs on both long sides, plain where it meets the MRL
  { const fr = frame(WX0, WZN, -1, 0), L = ZN - WZN; slabFace(fr, L, -0.3, WPAR, pairsAt(0, L, 5.8), (u) => [0, 1, 2], 0.2); }
  { const fr = frame(WX1, ZN, 1, 0), L = ZN - WZN; slabFace(fr, L, -0.3, WPAR, pairsAt(0, L, 5.8), (u) => [0, 1, 2], 0.2); }
  { const fr = frame(WX1, WZN, 0, -1); wallAt(fr, 0, WX1 - WX0, -0.3, WPAR, 0, []); }

  // parapets, copings and roofs
  const slabRing = [[AX0, AZ1], [AX0, AZ0], [BX0, AZ0], [BX0, ZN], [XE, ZN], [XE, BZ1], [AX1, BZ1], [AX1, AZ1]];
  parapet(slabRing, ROOF, PAR);
  {
    const wr = rr(WX0, WX1, WZN, ZN + 0.2);
    Bk.col = C.reveal; ringWalls(Bk, kit.offset(wr, -0.32), WROOF, WPAR, true); Bk.col = C.brick;
    Tr.col = C.cope; add(Tr, kit.extrude(kit.offset(rr(WX0, WX1, WZN, ZN - 0.02), 0.06), WPAR - 0.03, WPAR + 0.16, [kit.offset(rr(WX0, WX1, WZN, ZN), -0.36)]));
    Tr.col = C.roof; flatRoof(Tr, kit.offset(wr, -0.32), WROOF);
  }

  // ---------------------------------------------------------------- the pavilion (one storey, glass under a white fascia)
  // glass wall recessed OVH under the fascia: slim dark mullions, a transom, a base rail and a head
  function glassWall(fr, u0, u1, pitch = 1.52) {
    const d = OVH;
    fquad(Gl, fr, u0, u1, -0.2, SOFF, d);
    Mt.col = K.alu;
    const n = Math.max(1, Math.round((u1 - u0) / pitch));
    for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; fbx(Mt, fr, u - 0.05, u + 0.05, 0, SOFF, d - 0.13, d); }
    fbx(Mt, fr, u0, u1, 3.22, 3.31, d - 0.1, d);
    fbx(Mt, fr, u0, u1, -0.2, 0.3, d - 0.07, d);
    fbx(Mt, fr, u0, u1, SOFF - 0.12, SOFF, d - 0.08, d);
  }
  // fascia band on the outline and the soffit under the overhang
  function fascia(fr, u0, u1, s0 = u0, s1 = u1) {
    Tr.col = C.fascia; fbx(Tr, fr, u0, u1, SOFF, PODH, 0, FAS);
    Tr.col = C.soffit; hquad(Tr, fr, s0, s1, SOFF, FAS, OVH, -1);
  }
  // white pier / solid block (u0..u1 along the face, depth d0..d1)
  const pier = (fr, u0, u1, d0, d1) => { Tr.col = C.white; fbx(Tr, fr, u0, u1, -0.3, SOFF + 0.02, d0, d1); };
  // punched opening in a recessed pavilion wall
  const opening = (u, w, y0, y1, D = 0.22) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, D });
  function tallFrames(fr, h, dep) {
    Tr.col = C.frame; const d = dep + h.D - 0.03, t = 0.08;
    const q = (a, b, c, e) => fquad(Tr, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    if (h.y1 - h.y0 > 2.4) q(h.u0 + t, h.u1 - t, h.y1 - 0.85, h.y1 - 0.78);
    if (h.u1 - h.u0 > 1.4) q((h.u0 + h.u1) / 2 - 0.04, (h.u0 + h.u1) / 2 + 0.04, h.y0 + t, h.y1 - t);
    Tr.col = C.sill; fbx(Tr, fr, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, dep - 0.06, dep);
  }
  function pavWall(fr, u0, u1, holes, doors = []) {
    const hs = holes.concat(doors.map(u => ({ u0: u - 1.0, u1: u + 1.0, y0: 0, y1: 2.75, D: 0.3, door: true })));
    wallAt(fr, u0, u1, -0.3, SOFF + 0.01, OVH, hs);
    for (const h of hs) {
      if (h.door) { const g = { ...h }; doorFrameAt(fr, g, OVH); } else tallFrames(fr, h, OVH);
    }
  }
  function doorFrameAt(fr, h, dep) {
    const d = dep + h.D - 0.03, uc = (h.u0 + h.u1) / 2;
    Mt.col = K.bronze;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + 0.1, h.y0, h.y1); q(h.u1 - 0.1, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y1 - 0.1, h.y1); q(uc - 0.05, uc + 0.05, h.y0, h.y1);
    q(h.u0, h.u1, 2.15, 2.25); q(h.u0, h.u1, h.y0, h.y0 + 0.12);
  }

  {
    // Goodwin (west) front, photographed: white end block at the north, the long glass wall, the white corner block
    const fr = frame(XW, ZN, -1, 0), L = ZS - ZN, gEnd = 13.6 - ZN;   // glass ends where the white corner block starts
    fascia(fr, 0, L);
    Tr.col = C.white; fbx(Tr, fr, 0.15, 4.5, -0.3, SOFF + 0.02, 0.15, 4.5);               // north-west end block
    glassWall(fr, 4.5, gEnd, 1.5);
    // corner block with a recessed doorway under a flat canopy
    const dA = 41.6, dB = 43.7, dTop = 2.7, DR = 0.95, BD = 1.3;
    pier(fr, gEnd, dA, 0.15, BD); pier(fr, dB, L - 0.15, 0.15, BD);
    Tr.col = C.white; fbx(Tr, fr, dA, dB, dTop, SOFF + 0.02, 0.15, BD); fbx(Tr, fr, dA, dB, -0.3, dTop, DR, BD);
    Gl.col = '-'; fquad(Gl, fr, dA + 0.1, dB - 0.1, 0.05, dTop - 0.1, DR - 0.01);
    Mt.col = K.bronze;
    const dq = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, DR - 0.02);
    dq(dA, dA + 0.1, 0, dTop); dq(dB - 0.1, dB, 0, dTop); dq(dA, dB, dTop - 0.1, dTop); dq((dA + dB) / 2 - 0.05, (dA + dB) / 2 + 0.05, 0, dTop); dq(dA, dB, 0, 0.1);
    Tr.col = C.fascia; fbx(Tr, fr, 39.5, 45.9, 2.95, 3.15, -1.25, 0.15);                   // canopy slab
    Tr.col = C.plaque; fbx(Tr, fr, 47.65, 48.05, 1.3, 2.3, 0.1, 0.15);                      // name plaque
  }
  {
    // Green Street (south) front: glass in front of the slab, a white pier, then brick round the lecture halls
    const fr = frame(XW, ZS, 0, 1), L = XE - XW, gB = AX1 - XW;
    fascia(fr, 0, L, 1.2, L);
    glassWall(fr, 1.3, gB, 1.52);
    // a pair of glazed doors in the glass wall, in front of the slab
    Mt.col = K.bronze;
    const du = AX0 + 9 - XW;
    for (const o of [-1.05, 0, 1.05]) fbx(Mt, fr, du + o - 0.06, du + o + 0.06, 0, 2.6, OVH - 0.16, OVH);
    fbx(Mt, fr, du - 1.1, du + 1.1, 2.5, 2.62, OVH - 0.16, OVH);
    pier(fr, gB, gB + 1.6, 0.15, 1.75);
    const s0 = gB + 1.6, s1 = L - 1.75, hs = [];
    for (const u of pairsAt(s0 + 1, s1 - 1, 6.2)) hs.push(opening(u, 1.6, 0.6, 3.6));
    pavWall(fr, s0, s1, hs);
    pier(fr, L - 1.75, L - 0.15, 0.15, 1.75);                                                // south-east end pier
  }
  {
    // east front (service side): brick under the fascia, windows, a loading door and a side door
    const fr = frame(XE, ZS, 1, 0), L = ZS - BZ1;
    fascia(fr, 0, L, 1.2, L);
    const hs = [opening(6.2, 1.6, 1.0, 3.2), opening(12.2, 1.6, 1.0, 3.2)];
    pavWall(fr, 1.75, L, hs, [26.4]);
    Mt.col = K.dark; fbx(Mt, fr, 18.4, 21.6, -0.3, 3.3, OVH - 0.05, OVH + 0.1);              // roll-up loading door
    Mt.col = K.galv; for (let y = 0.3; y < 3.2; y += 0.3) fbx(Mt, fr, 18.45, 21.55, y, y + 0.04, OVH - 0.08, OVH - 0.05);
    Tr.col = C.white; fbx(Tr, fr, 18.2, 21.8, 3.3, 3.5, OVH - 0.1, OVH);
  }
  {
    // north front (toward the MRL): brick with a few windows and a door
    const fr = frame(BX0, ZN, 0, -1), L = BX0 - XW;
    fascia(fr, 0, L, 0, L - 1.2);
    pavWall(fr, 0, L - 4.5, [opening(5.0, 1.6, 1.0, 3.2), opening(10.5, 1.6, 1.0, 3.2), opening(22.5, 1.6, 1.0, 3.2)], [16.5]);
  }
  // pavilion roof, fascia upstand behind it, paving under the overhangs
  Tr.col = C.proof; flatRoof(Tr, rr(XW + FAS, XE - FAS, ZN + FAS, ZS - FAS), PODR);
  Tr.col = C.pave; flatRoof(Tr, rr(XW, XE, ZN, ZS), 0.03);

  // ---------------------------------------------------------------- roofscape
  // lecture halls: a raised brick roof box behind the Green Street fascia
  {
    const x0 = 2, x1 = 40, z0 = 0, z1 = 19.5, top = 7.6, ring = rr(x0, x1, z0, z1);
    Bk.col = C.brick; ringWalls(Bk, ring, Y5, top, false);
    parapet(ring, top - 0.5, top);
    Mt.col = K.unit; bx(Mt, 8, 11.5, top - 0.5, top + 1.1, 6, 9); bx(Mt, 28, 31.5, top - 0.5, top + 1.1, 9, 12);
  }
  // skylights over the Goodwin lobby, a few units on the pavilion roof
  for (let z = -17; z < 18; z += 6.8) {
    Tr.col = C.cope; bx(Tr, -36.6, -31.4, PODR, PODR + 0.45, z - 1.4, z + 1.4);
    quad(Gl, [-36.45, PODR + 0.64, z - 1.25], [-31.55, PODR + 0.64, z - 1.25], [-31.55, PODR + 0.64, z + 1.25], [-36.45, PODR + 0.64, z + 1.25], [0, 1, 0]);
    Mt.col = K.alu; bx(Mt, -36.5, -31.5, PODR + 0.45, PODR + 0.58, z - 1.3, z + 1.3);
  }
  Mt.col = K.unit; bx(Mt, 8, 12, PODR, PODR + 1.5, -3.5, -1.2); bx(Mt, 30, 33, PODR, PODR + 1.3, 21, 23);
  // penthouse on the south part of the west slab: white base, cream walls, white roof edge, dark louvres
  {
    const x0 = AX0 + 0.8, x1 = AX1 - 0.8, z0 = 10.5, z1 = AZ1 - 0.8, yb = PAR + 0.3, yt = 18.3;
    Tr.col = C.white; bx(Tr, x0, x1, ROOF, yb, z0, z1);
    Tr.col = C.cream; bx(Tr, x0 + 0.05, x1 - 0.05, yb, yt, z0 + 0.05, z1 - 0.05);
    Tr.col = C.fascia; bx(Tr, x0 - 0.3, x1 + 0.3, yt, yt + 0.35, z0 - 0.3, z1 + 0.3);
    Mt.col = K.dark;
    const fw = frame(x0, z0, -1, 0), fs = frame(x0, z1, 0, 1);
    for (let y = yb + 0.15; y < yt - 0.15; y += 0.2) { fbx(Mt, fw, 2.5, 6.5, y, y + 0.06, -0.12, 0); fbx(Mt, fs, 4.0, 10.0, y, y + 0.06, -0.12, 0); }
    Mt.col = K.door; fbx(Mt, fw, 2.5, 6.5, yb + 0.1, yt - 0.1, -0.02, 0.06); fbx(Mt, fs, 4.0, 10.0, yb + 0.1, yt - 0.1, -0.02, 0.06);
  }
  // cooling towers in a low screen on the north wing (kept clear of the west end, which shows over the west wing)
  {
    const x0 = 8.5, x1 = 24.5, z0 = -23.2, z1 = -17.4, y0 = ROOF, top = ROOF + 2.6;
    Mt.col = K.dark; bx(Mt, x0 + 0.8, x0 + 7.2, y0, top - 0.3, z0 + 0.7, z1 - 0.7); bx(Mt, x1 - 7.2, x1 - 0.8, y0, top - 0.3, z0 + 0.7, z1 - 0.7);
    for (const x of [x0 + 2.4, x0 + 5.6, x1 - 5.6, x1 - 2.4]) cyl(Mt, 1.1, 0.45, x, top - 0.3, (z0 + z1) / 2, 14);
    Mt.col = K.galv;
    const nx = 8;
    for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) { const x = x0 + (x1 - x0) * i / nx; bx(Mt, x - 0.08, x + 0.08, y0, top, z - 0.08, z + 0.08); }
    for (const x of [x0, x1]) bx(Mt, x - 0.08, x + 0.08, y0, top, (z0 + z1) / 2 - 0.08, (z0 + z1) / 2 + 0.08);
    for (const y of [top - 0.16, y0 + 1.2]) {
      bx(Mt, x0 - 0.1, x1 + 0.1, y, y + 0.16, z0 - 0.1, z0 + 0.08); bx(Mt, x0 - 0.1, x1 + 0.1, y, y + 0.16, z1 - 0.08, z1 + 0.1);
      bx(Mt, x0 - 0.1, x0 + 0.08, y, y + 0.16, z0 + 0.08, z1 - 0.08); bx(Mt, x1 - 0.08, x1 + 0.1, y, y + 0.16, z0 + 0.08, z1 - 0.08);
    }
  }
  // lab fume-hood exhaust stacks along the north slab, air handlers at its east end, vents on the west slab
  Mt.col = K.stack;
  for (const x of [3, 9, 15, 21, 27]) { Mt.col = K.unit; bx(Mt, x - 0.6, x + 0.6, ROOF, ROOF + 0.5, -16.0, -14.8); Mt.col = K.stack; cyl(Mt, 0.32, 3.1, x, ROOF + 0.5, -15.4); }
  Mt.col = K.unit; bx(Mt, 29, 39.5, ROOF, ROOF + 2.3, -21.5, -17.0); bx(Mt, 31, 38, ROOF, ROOF + 1.6, -12.5, -9.5);
  Mt.col = K.dark; for (const x of [31, 34, 37]) cyl(Mt, 0.7, 0.35, x, ROOF + 2.3, -19.25, 12);
  Mt.col = K.galv; bx(Mt, -20, -18.5, ROOF, ROOF + 0.9, -9, -7.5); bx(Mt, -12, -10.8, ROOF, ROOF + 0.7, 0, 1.2); bx(Mt, -16, -14, ROOF, ROOF + 0.6, -12, -11);

  // ---------------------------------------------------------------- collision
  const fp = kit.footprint('w142439017');
  if (fp) kit.collidePoly(fp.outer, PAR);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.55, metal: 0.4, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, col);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
