// English Building (originally the Woman's Building: McKim, Mead & White 1905; W. C. Zimmerman 1913 addition;
// enlarged 1924). Georgian Revival in red brick with white-painted trim and a grey slate hipped roof.
// Main Quad (east) front, from the 1913 addition: a three-storey colonnade of eight white Ionic columns on a
// limestone podium, between two square brick towers. Each tower has an arched entrance up a side stair, a limestone
// balcony, a tall window under a stone swag, an arched top-storey window with a small fretwork balcony, an oculus on
// the sides, a white cornice, a pediment on every face and a low ribbed lead dome with a pineapple finial.
// Gabled white dormers with arched sashes sit on the roof above the colonnade. The building rings an enclosed
// courtyard (now a skylit atrium). Wright Street (west) front: the 1905 central pavilion with a broad pediment and
// a white cupola. South side, facing Lincoln Hall and the Eternal Flame: the 1905 two-storey portico with a
// Chinese-fretwork balustrade on the upper porch.
// Entrances (matching src/interiors/english.js, from the facility floor plans): the arched door of each Quad tower
// up a straight flight of steps, the south porch through its small vestibule, and two Wright Street doors either side
// of the 1905 pavilion (the north one accessible: automatic glass doors and a switchback ramp). The towers sit
// symmetric about the building's centre line, as the plans and the aerial photograph show. No photograph shows name
// lettering on the building, so none is drawn.
import { drawDoor } from './door-kit.js';
import { raisedStrip } from '../surface.js';

export const meta = {
  name: 'English Building',
  osm: ['w137490832'],
  flyover: { r: 82, h: 22, y: 11, a0: 0.75, center: [-80, -22] },
};

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~1 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.0185, OX = -80, OZ = -25, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };
  // a walked-on rectangle at height h (steps, landings, ramp slices): outdoors the walking plane stays flat and the
  // drawn ground lifts the player, so these are raised strips, not colliders
  const step = (x0, x1, z0, z1, h) => {
    const lx = x1 - x0 >= z1 - z0, hw = (lx ? z1 - z0 : x1 - x0) / 2, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
    const a = lx ? [Math.min(xm, x0 + hw), zm] : [xm, Math.min(zm, z0 + hw)], b = lx ? [Math.max(xm, x1 - hw), zm] : [xm, Math.max(zm, z1 - hw)];
    raisedStrip(...W(...a), ...W(...b), hw, h);
  };
  const slope = (x0, x1, za, zb, ya, yb) => { const n = Math.max(1, Math.round(Math.abs(zb - za) / 0.5)); for (let i = 0; i < n; i++) { const z0 = za + (zb - za) * i / n, z1 = za + (zb - za) * (i + 1) / n; step(x0, x1, Math.min(z0, z1), Math.max(z0, z1), ya + (yb - ya) * (i + 0.5) / n); } };

  // material buckets: geometries + raw triangles
  const mk = () => ({ g: [], t: [] });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, white trim / limestone, glass + iron, slate + lead

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const box = (M, w, h, d, x, y, z) => M.g.push(kit.box(w, h, d, x, y, z));
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    const m = new THREE.Matrix4().lookAt(P, Q, new V3(...up));
    g.applyMatrix4(m); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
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
  function holePts(h) {
    if (h.circle) { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) {
    const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // Brick wall face with openings; each opening gets brick reveals and glass at depth D.
  function wall(fr, u0, u1, y0, y1, holes, D = 0.24) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); Bk.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const hint = [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)];
        quad(h.revealM || Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], D), fr.P(a[0], a[1], D), hint);
      }
      flat(Gl, fr, p, D);
    }
  }
  // white sash bars inside an opening (frame border, meeting rail, centre mullion)
  function sash(fr, h, D = 0.24, lights = 2) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.07, top = h.arch ? h.y1 : h.y1;
    const q = (u0, u1, y0, y1) => quad(Tr, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
    q(a, a + t, h.y0, top); q(b - t, b, h.y0, top); q(a, b, h.y0, h.y0 + t);
    if (!h.arch) q(a, b, top - t, top); else q(a, b, top - 0.05, top + 0.03);
    const mid = h.arch ? (h.y0 + h.y1) / 2 : (h.y0 + h.y1) / 2;
    q(a, b, mid - 0.035, mid + 0.035);
    if (lights === 2) q(h.u - 0.025, h.u + 0.025, h.y0, top);
    else for (const k of [-1, 1]) q(h.u + k * h.w / 6 - 0.025, h.u + k * h.w / 6 + 0.025, h.y0, top);
  }
  // a standard window: opening + sash + limestone sill + flat white lintel with keystone
  function win(fr, holes, u, y0, y1, w = 1.25, opt = {}) {
    const h = { u, w, y0, y1, arch: !!opt.arch };
    holes.push(h); sash(fr, h, 0.24, opt.lights || 2);
    fbox(Tr, fr, u, y0 - 0.13, w + 0.3, 0.13, 0.12);
    if (!opt.arch && opt.lintel !== false) { fbox(Tr, fr, u, y1, w + 0.34, 0.3, 0.05); if (KEYS) fbox(Tr, fr, u, y1 - 0.04, 0.34, 0.42, 0.09); }
    if (opt.arch) archRing(fr, u, y1, w / 2, w / 2 + 0.22, 0.06);
    return h;
  }
  // flat half-annulus in front of a wall (arch moulding)
  function archRing(fr, u, ys, r0, r1, proud) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; pts.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); }
    for (let i = 8; i >= 0; i--) { const t = i / 8 * Math.PI; pts.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    flat(Tr, fr, pts, -proud);
    for (let i = 0; i < 8; i++) {           // outer edge
      const t0 = i / 8 * Math.PI, t1 = (i + 1) / 8 * Math.PI;
      const a = [u + Math.cos(t0) * r1, ys + Math.sin(t0) * r1], b = [u + Math.cos(t1) * r1, ys + Math.sin(t1) * r1];
      quad(Tr, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], -proud), fr.P(a[0], a[1], -proud), [fr.d[0] * (a[0] - u), a[1] - ys, fr.d[2] * (a[0] - u)]);
    }
  }
  // gable prism with its ridge along 'x' or 'z'. Roof slopes span s0..s1; end triangles (tympana) at e0/e1.
  function gable(axis, s0, s1, c, hw, yb, rise, ends) {
    const P = (s, o, y) => axis === 'x' ? [s, y, c + o] : [c + o, y, s];
    const A = axis === 'x' ? [1, 0, 0] : [0, 0, 1], O = axis === 'x' ? [0, 0, 1] : [1, 0, 0];
    for (const k of [-1, 1]) quad(Rf, P(s0, k * hw, yb), P(s1, k * hw, yb), P(s1, 0, yb + rise), P(s0, 0, yb + rise), [O[0] * k, 1, O[2] * k]);
    for (const e of ends) {
      tri(e.M || Bk, P(e.s, -e.hw, yb), P(e.s, e.hw, yb), P(e.s, 0, yb + rise - 0.02), [A[0] * e.dir, 0, A[2] * e.dir]);
      if (e.rake) {                       // white raking cornices just under the roof edge
        const sr = e.s + e.dir * e.rake;
        for (const k of [-1, 1]) beam(Tr, P(sr, k * (hw - 0.05), yb - 0.05), P(sr, 0, yb + rise - 0.12), 0.32, 0.34, A);
      }
    }
  }
  const lathe = (M, pts, x, z, seg) => M.g.push(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(x, 0, z));
  // Chinese-fretwork (Chippendale) railing from p to q: rails, posts and X diagonals in each panel
  function fret(M, p, q, y0, h, pw = 1.2) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / pw));
    const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, side = [-dz, 0, dx];
    beam(M, [p[0], y0 + h - 0.05, p[1]], [q[0], y0 + h - 0.05, q[1]], 0.12, 0.1, side);
    beam(M, [p[0], y0 + 0.1, p[1]], [q[0], y0 + 0.1, q[1]], 0.08, 0.08, side);
    for (let i = 0; i <= n; i++) { const t = i / n * L; M.g.push(kit.box(0.09, h, 0.09, p[0] + dx * t, y0, p[1] + dz * t)); }
    for (let i = 0; i < n; i++) {
      const t0 = i / n * L + 0.05, t1 = (i + 1) / n * L - 0.05;
      const a = [p[0] + dx * t0, p[1] + dz * t0], b = [p[0] + dx * t1, p[1] + dz * t1];
      beam(M, [a[0], y0 + 0.16, a[1]], [b[0], y0 + h - 0.12, b[1]], 0.04, 0.05, side);
      beam(M, [a[0], y0 + h - 0.12, a[1]], [b[0], y0 + 0.16, b[1]], 0.04, 0.05, side);
    }
  }

  // ---------------------------------------------------------------- plan and levels (local metres)
  const XW = -27.3, XE = 23.2, ZN = -30.2, ZS = 30.1;   // main block (encloses the atrium court)
  const BT = 1.2;                                     // limestone water table / ground floor level
  const FR0 = 13.4, EAVE = 14.6;                      // frieze bottom, eave (top of the white cornice)
  const ROWS = [[2.6, 4.9], [6.3, 8.6], [10.0, 12.2]];
  const CT = 10.9, CTOP = 13.6;                        // colonnade: capital top, cornice top
  const PIT = Math.tan(30 * Math.PI / 180), OV = 0.65; // roof pitch, eave overhang
  const TZ = [[-19.95, -13.25], [12.85, 19.55]];        // the two east towers (z ranges; plan towers C0180 / C0170)
  const TX0 = 17.5, TX1 = 24.5, TTOP = 18.3;            // tower back, tower front, top of tower brick
  const CZ0 = -13.25, CZ1 = 12.85, CXF = 27.75;         // colonnade z range, entablature front
  const colZ = []; for (let k = 0; k < 8; k++) colZ.push(CZ0 + 1.2 + k * (CZ1 - CZ0 - 2.4) / 7);
  const PX0 = -21.67, PX1 = -8.27, PZ1 = 34.0;          // south portico (centred on the porch door, X -14.97)
  const WPX = -30.8, WPZ0 = -14.8, WPZ1 = 14.3;         // west (Wright Street) pavilion

  // ---------------------------------------------------------------- walls
  let KEYS = false;                                   // keystones only on the quad and south fronts
  // north front
  { const fr = frame(XE, ZN, 0, -1), holes = [];
    for (let k = 0; k < 13; k++) for (const [y0, y1] of ROWS) win(fr, holes, 2.6 + k * 3.775, y0, y1);
    wall(fr, 0, XE - XW, BT - 0.15, FR0, holes); }
  // east: north stub, behind the colonnade, south wing
  KEYS = true;
  { const fr = frame(XE, TZ[0][0], 1, 0), holes = [];
    for (const u of [2.45, 5.45, 8.35]) for (const [y0, y1] of ROWS) win(fr, holes, u, y0, y1, 1.15);
    wall(fr, 0, TZ[0][0] - ZN, BT, FR0, holes); }
  { const fr = frame(XE, CZ1, 1, 0), holes = [];
    for (let k = 0; k < 7; k++) {
      const z = (colZ[k] + colZ[k + 1]) / 2, u = CZ1 - z;
      win(fr, holes, u, 2.4, 3.95, 1.3, { arch: true });
      win(fr, holes, u, 6.0, 8.5, 1.4, { lintel: false });
      win(fr, holes, u, 9.5, 10.55, 1.3, { lintel: false });
      // iron balconette at the second floor
      fbox(Gl, fr, u, 6.85, 1.7, 0.06, 0.32, -0.26);
      fbox(Gl, fr, u, 6.0, 1.7, 0.05, 0.32, -0.26);
      for (const du of [-0.8, -0.4, 0, 0.4, 0.8]) fbox(Gl, fr, u + du, 6.0, 0.04, 0.9, 0.3, -0.26);
    }
    wall(fr, 0, CZ1 - CZ0, BT, CT + 0.2, holes); }
  { const fr = frame(XE, ZS, 1, 0), holes = [];
    for (const u of [2.6, 5.5, 8.4]) for (const [y0, y1] of ROWS) win(fr, holes, u, y0, y1, 1.15);
    wall(fr, 0, ZS - TZ[1][1], BT, FR0, holes); }
  // south front (with the 1905 portico)
  { const fr = frame(XW, ZS, 0, 1), holes = [];
    const pu = (PX0 + PX1) / 2 - XW;
    for (const du of [-4.4, 4.4]) { win(fr, holes, pu + du, ROWS[0][0], ROWS[0][1]); win(fr, holes, pu + du, ROWS[1][0], ROWS[1][1]); }
    for (let k = 0; k < 3; k++) win(fr, holes, pu + (k - 1) * 4.4, ROWS[2][0], ROWS[2][1]);
    // ground and porch doors
    for (const [y0, y1, w] of [[BT, 4.6, 1.5], [6.05, 8.8, 1.5]]) {
      const h = { u: pu, w, y0, y1 }; holes.push(h); sash(fr, h, 0.24, 3);
      quad(Tr, fr.P(pu - w / 2, y0, 0.2), fr.P(pu + w / 2, y0, 0.2), fr.P(pu + w / 2, y0 + 1.1, 0.2), fr.P(pu - w / 2, y0 + 1.1, 0.2), fr.n);
      fbox(Tr, fr, pu, y1, w + 0.5, 0.35, 0.08);
    }
    for (let k = 0; k < 9; k++) for (const [y0, y1] of ROWS) win(fr, holes, 20.4 + k * 3.5, y0, y1);
    wall(fr, 0, XE - XW, BT - 0.15, FR0, holes); }
  // west (Wright Street) front: north part, pavilion, south part, pavilion returns
  KEYS = false;
  { const fr = frame(XW, ZN, -1, 0), holes = [];
    for (let k = 0; k < 4; k++) for (const [y0, y1] of ROWS) if (k < 3 || y0 > 3) win(fr, holes, 2.4 + k * 3.5, y0, y1);
    westDoor(fr, holes, 13.45, true);
    wall(fr, 0, WPZ0 - ZN, BT, FR0, holes); }
  { const fr = frame(XW, WPZ1, -1, 0), holes = [];
    for (let k = 0; k < 4; k++) for (const [y0, y1] of ROWS) if (k > 0 || y0 > 3) win(fr, holes, 2.9 + k * 3.5, y0, y1);
    westDoor(fr, holes, 2.2, false);
    wall(fr, 0, ZS - WPZ1, BT, FR0, holes); }
  { const fr = frame(WPX, WPZ0, -1, 0), holes = [], L = WPZ1 - WPZ0;
    for (let k = 0; k < 7; k++) {
      const u = 2.6 + k * (L - 5.2) / 6;
      if (k === 3) {
        const d = { u, w: 2.0, y0: BT, y1: 4.3, arch: true }; holes.push(d); sash(fr, d, 0.24, 3);
        quad(Tr, fr.P(u - 1, BT, 0.2), fr.P(u + 1, BT, 0.2), fr.P(u + 1, 4.0, 0.2), fr.P(u - 1, 4.0, 0.2), fr.n);
        archRing(fr, u, 4.3, 1.0, 1.3, 0.08);
        fbox(Tr, fr, u - 1.3, BT, 0.35, 3.1, 0.1); fbox(Tr, fr, u + 1.3, BT, 0.35, 3.1, 0.1);
        win(fr, holes, u, 6.3, 8.2, 1.6, { arch: true, lights: 3 });
        win(fr, holes, u, ROWS[2][0], ROWS[2][1]);
      } else for (const [y0, y1] of ROWS) win(fr, holes, u, y0, y1);
      // limestone pilaster strips framing the 1905 front
      if (k === 0 || k === 6) fbox(Tr, fr, k === 0 ? 0.35 : L - 0.35, BT, 0.7, FR0 - BT, 0.06);
    }
    wall(fr, 0, L, BT - 0.15, FR0, holes); }
  { const fr = frame(XW, WPZ0, 0, -1); wall(fr, 0, XW - WPX, BT, FR0, []); }
  { const fr = frame(WPX, WPZ1, 0, 1); wall(fr, 0, XW - WPX, BT, FR0, []); }

  // ---------------------------------------------------------------- base, frieze and main cornice
  const main = rr(XW, XE, ZN, ZS), pav = rr(WPX, XW + 0.5, WPZ0, WPZ1);
  for (const r of [main, pav]) {
    ext(Tr, r, 0, BT, 0.09);
    ext(Tr, r, BT - 0.02, BT + 0.18, 0.12);
    ext(Tr, r, FR0, FR0 + 0.6, 0.05);
    ext(Tr, r, FR0 + 0.6, FR0 + 0.85, 0.3);
    ext(Tr, r, FR0 + 0.85, EAVE, OV);
  }
  // west entrance steps
  for (let i = 0; i < 6; i++) bx(Tr, WPX - 2.4 + i * 0.4, WPX, 0, (i + 1) * 0.2, -2.2, 1.7);
  colBox(WPX - 2.5, WPX, -2.3, 1.8, 1.2);

  // ---------------------------------------------------------------- Wright Street side doors (plan entrances 0174, C0177)
  // a door in a west wall frame at u: automatic glass doors in a dark frame (auto) or panelled double doors with a transom
  function westDoor(fr, holes, u, auto) {
    const w = 1.7, top = auto ? BT + 2.5 : BT + 3.15;
    holes.push({ u, w, y0: BT, y1: top });
    const q = (M, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
    fbox(Tr, fr, u, top, w + 0.5, 0.32, 0.08); for (const sd of [-1, 1]) fbox(Tr, fr, u + sd * (w / 2 + 0.12), BT, 0.24, top - BT, 0.06);
    if (auto) {
      // (the frame and leaves in front of the opening's own glass, 24 cm behind the wall)
      drawDoor({ w, h: top - BT, y0: BT, leaf: 2.2 }, u, 0.2, (role, u0, u1, y0, y1, d0) => { if (role !== 'glass') q(role === 'pull' ? Rf : Tr, u0, u1, y0, y1, d0); });
      q(Tr, u + w / 2 + 0.3, u + w / 2 + 0.5, BT + 0.9, BT + 1.1, -0.06);                     // the push-plate post
      q(Tr, u - w / 2, u + w / 2, BT, BT + 0.02, 0.12);
    } else {
      for (const sd of [-1, 1]) {
        const a = sd < 0 ? u - w / 2 : u + 0.01, b = sd < 0 ? u - 0.01 : u + w / 2;
        q(Tr, a, b, BT, BT + 1.05, 0.16); q(Tr, a, a + 0.1, BT + 1.05, BT + 2.5, 0.16); q(Tr, b - 0.1, b, BT + 1.05, BT + 2.5, 0.16); q(Tr, a, b, BT + 2.4, BT + 2.5, 0.16);
      }
      q(Tr, u - w / 2, u + w / 2, BT + 2.5, BT + 2.62, 0.16); q(Tr, u - 0.03, u + 0.03, BT + 2.62, top, 0.2);
      fbox(Tr, fr, u, top - 0.04, 0.34, 0.42, 0.09);                                           // keystone
    }
  }
  // a sloped slab (ramp lane or stair cheek) from (xa..xb) x (za -> zb), top ya -> yb, down to the ground
  function slab(M, xa, xb, za, zb, ya, yb) {
    const s = Math.sign(zb - za);
    quad(M, [xa, ya, za], [xb, ya, za], [xb, yb, zb], [xa, yb, zb], [0, 1, 0]);
    for (const [x, n] of [[xa, -1], [xb, 1]]) quad(M, [x, 0, za], [x, 0, zb], [x, yb, zb], [x, ya, za], [n, 0, 0]);
    quad(M, [xa, 0, za], [xb, 0, za], [xb, ya, za], [xa, ya, za], [0, 0, -s]);
  }
  const post = (x, z, y) => Gl.g.push(kit.box(0.05, 0.9, 0.05, x, y, z));
  // the accessible door's switchback ramp: up along the wall to the north, round, and back (1:18)
  {
    bx(Tr, -29.0, XW, 0, BT, -18.6, -15.0);
    slab(Tr, -29.0, -27.4, -18.6, -29.6, BT, 0.6);
    bx(Tr, -30.9, -27.4, 0, 0.6, -31.4, -29.6);
    slab(Tr, -30.9, -29.3, -29.6, -18.6, 0.6, 0.02);
    for (const x of [-30.88, -29.15]) beam(Gl, [x, 0.6 + 0.9, -31.35], [x, 0.9, -18.7], 0.05, 0.05);
    beam(Gl, [-29.02, BT + 0.9, -15.0], [-29.02, BT + 0.9, -18.6], 0.05, 0.05);
    beam(Gl, [-29.15, BT + 0.9, -18.6], [-29.15, 0.6 + 0.9, -29.6], 0.05, 0.05);
    beam(Gl, [-30.88, 1.5, -31.38], [-27.45, 1.5, -31.38], 0.05, 0.05);
    for (let z = -30.6; z < -18.5; z += 2.4) { post(-30.88, z, 0.6 * (z + 18.6) / -11.0); post(-29.15, z, Math.max(0.6 * (z + 18.6) / -11.0, BT + (0.6 - BT) * (z + 18.6) / -11.0)); }
    bx(Tr, -29.3, -29.0, 0, 0.12, -29.6, -18.6);
    colBox(-31.0, -30.8, -31.5, -18.6, 1.5); colBox(-30.9, -27.4, -31.5, -31.3, 1.5); colBox(-29.25, -29.05, -29.6, -18.6, 1.5);
    colBox(-29.1, -28.95, -18.6, -15.0, 1.5);                                            // the top landing's rail
    step(-29.0, XW, -18.6, -15.0, BT); slope(-29.0, -27.4, -18.6, -29.6, BT, 0.6); step(-30.9, -27.4, -31.4, -29.6, 0.6); slope(-30.9, -29.3, -29.6, -18.6, 0.6, 0.02);
  }
  // the south Wright Street door's steps, west, between cheek walls
  {
    bx(Tr, -28.3, XW, 0, BT, 15.2, 17.8);
    for (let i = 1; i <= 5; i++) bx(Tr, -28.3 - i * 0.4, -28.3, 0, BT - i * 0.2, 15.2, 17.8);
    step(-28.3, XW, 15.2, 17.8, BT); for (let i = 1; i <= 5; i++) step(-28.3 - i * 0.4, -27.9 - i * 0.4, 15.2, 17.8, BT - i * 0.2);
    for (const z of [15.05, 17.95]) {
      bx(Tr, -28.3, XW, 0, BT + 0.3, z - 0.15, z + 0.15);
      quad(Tr, [-28.3, BT + 0.3, z - 0.15], [-28.3, BT + 0.3, z + 0.15], [-30.4, 0.45, z + 0.15], [-30.4, 0.45, z - 0.15], [0, 1, 0]);
      for (const sd of [-1, 1]) quad(Tr, [-28.3, 0, z + sd * 0.15], [-30.4, 0, z + sd * 0.15], [-30.4, 0.45, z + sd * 0.15], [-28.3, BT + 0.3, z + sd * 0.15], [0, 0, sd]);
      quad(Tr, [-30.4, 0, z - 0.15], [-30.4, 0, z + 0.15], [-30.4, 0.45, z + 0.15], [-30.4, 0.45, z - 0.15], [-1, 0, 0]);
      beam(Gl, [XW, BT + 1.2, z], [-28.3, BT + 1.2, z], 0.05, 0.05); beam(Gl, [-28.3, BT + 1.2, z], [-30.3, 1.35, z], 0.05, 0.05);
      post(-28.3, z, BT + 0.3); post(-30.3, z, 0.45);
      colBox(-30.45, XW, z - 0.15, z + 0.15, 1.6);
    }
  }

  // ---------------------------------------------------------------- main hipped slate roof (a ring round the atrium)
  {
    const o = kit.offset(main, OV), rd = 7.5, yR = EAVE + (rd + OV) * PIT;
    const ridge = rr(XW + rd, XE - rd, ZN + rd, ZS - rd), inner = rr(XW + 15, XE - 15, ZN + 15, ZS - 15);
    const ordered = (r) => { const c = r.map(([x, z]) => [x, z]); return c; };
    const O = ordered(o), Rr = ordered(ridge), I = ordered(inner);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mx = (O[i][0] + O[j][0]) / 2, mz = (O[i][1] + O[j][1]) / 2;
      const out = [mx - (XW + XE) / 2, 0, mz - (ZN + ZS) / 2];
      quad(Rf, [O[i][0], EAVE, O[i][1]], [O[j][0], EAVE, O[j][1]], [Rr[j][0], yR, Rr[j][1]], [Rr[i][0], yR, Rr[i][1]], [out[0], 1, out[2]]);
      quad(Rf, [Rr[i][0], yR, Rr[i][1]], [Rr[j][0], yR, Rr[j][1]], [I[j][0], EAVE + 0.4, I[j][1]], [I[i][0], EAVE + 0.4, I[i][1]], [-out[0], 1, -out[2]]);
    }
    // atrium skylight
    quad(Gl, [I[0][0], EAVE + 0.4, I[0][1]], [I[1][0], EAVE + 0.4, I[1][1]], [I[2][0], EAVE + 0.4, I[2][1]], [I[3][0], EAVE + 0.4, I[3][1]], [0, 1, 0]);
    // chimneys
    for (const [x, z] of [[XE - rd - 1.2, -11], [XE - rd - 1.2, 23.5], [XW + rd, -23], [XW + rd, 21], [-2, ZN + rd], [3, ZS - rd]]) {
      box(Bk, 1.3, 5.3, 0.95, x, 16, z);
      box(Tr, 1.5, 0.22, 1.15, x, 21.3, z);
    }
  }
  // west pavilion: broad 1905 pediment (cross gable) and cupola
  {
    const c = (WPZ0 + WPZ1) / 2, hw = (WPZ1 - WPZ0) / 2 + OV, rise = 6.1;
    gable('x', WPX - OV, -11.5, c, hw, EAVE, rise, [
      { s: WPX, dir: -1, hw: hw - OV, M: Bk, rake: 0.45 },
      { s: -11.5, dir: 1, hw, M: Bk },
    ]);
    // oval window in the tympanum
    const fr = frame(WPX, c - 1.0, -1, 0);
    flat(Tr, fr, holePts({ circle: true, u: 1.0, y: 16.9, r: 0.95 }), -0.05);
    flat(Gl, fr, holePts({ circle: true, u: 1.0, y: 16.9, r: 0.7 }), -0.08);
    // cupola
    const cx = -19.5;
    box(Tr, 2.8, 3.2, 2.8, cx, 19.4, c);
    box(Tr, 3.1, 0.2, 3.1, cx, 22.6, c);
    box(Tr, 2.1, 1.9, 2.1, cx, 22.8, c);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const f = frame(cx + nx * 1.05 - nz * 0.45, c + nz * 1.05 + nx * 0.45, nx, nz);
      flat(Gl, f, holePts({ u: 0.45, w: 0.7, y0: 23.05, y1: 23.85, arch: true }), -0.02);
    }
    box(Tr, 2.5, 0.22, 2.5, cx, 24.7, c);
    lathe(Rf, [[1.2, 24.9], [1.1, 25.25], [0.75, 25.6], [0.35, 26], [0.12, 26.3], [0.01, 26.4]], cx, c, 8);
    Gl.g.push(kit.cyl(0.03, 0.06, 1.2, cx, 26.3, c, 6));
    Gl.g.push(kit.box(0.7, 0.04, 0.04, cx, 27, c));
  }

  // ---------------------------------------------------------------- east colonnade
  {
    const zc = (CZ0 + CZ1) / 2, L = CZ1 - CZ0;
    // podium with a moulded lip
    bx(Tr, XE, 28.2, 0, BT, CZ0, CZ1);
    bx(Tr, XE, 28.32, BT - 0.08, BT + 0.06, CZ0 - 0.1, CZ1 + 0.1);
    // Ionic columns (front faces +x, so the volutes are on the z sides)
    const CX = 27.2;
    for (const z of colZ) {
      box(Tr, 1.2, 0.25, 1.2, CX, BT, z);
      Tr.g.push(kit.cyl(0.57, 0.6, 0.22, CX, BT + 0.25, z, 14));
      Tr.g.push(kit.cyl(0.41, 0.48, CT - 0.83 - BT - 0.47, CX, BT + 0.47, z, 16, true));
      Tr.g.push(kit.cyl(0.53, 0.43, 0.24, CX, CT - 0.83, z, 14));
      box(Tr, 0.92, 0.34, 1.2, CX, CT - 0.62, z);
      for (const s of [-1, 1]) Tr.g.push(new THREE.CylinderGeometry(0.21, 0.21, 0.95, 8).rotateZ(Math.PI / 2).translate(CX, CT - 0.46, z + s * 0.6));
      box(Tr, 1.28, 0.12, 1.28, CX, CT - 0.12, z);
      // iron railing between the column bases
      if (z !== colZ[7]) {
        const z1 = z + (colZ[1] - colZ[0]);
        bx(Gl, CX - 0.03, CX + 0.03, 2.05, 2.12, z + 0.65, z1 - 0.65);
        bx(Gl, CX - 0.03, CX + 0.03, BT + 0.12, BT + 0.18, z + 0.65, z1 - 0.65);
        for (let t = 1; t < 6; t++) { const zz = z + 0.65 + t * (z1 - z - 1.3) / 6; bx(Gl, CX - 0.025, CX + 0.025, BT, 2.1, zz - 0.025, zz + 0.025); }
      }
    }
    // entablature: architrave, frieze with roundels, dentils, corona, cyma; it forms the porch ceiling
    bx(Tr, XE, CXF + 0.05, CT - 0.16, CT + 0.6, CZ0 + 0.05, CZ1 - 0.05);
    bx(Tr, XE, CXF + 0.08, CT + 0.6, CT + 0.7, CZ0 + 0.03, CZ1 - 0.03);
    bx(Tr, XE, CXF, CT + 0.7, CT + 1.6, CZ0 + 0.02, CZ1 - 0.02);
    for (const z of colZ) Tr.g.push(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10).rotateZ(Math.PI / 2).translate(CXF + 0.03, CT + 1.15, z));
    {
      const n = Math.floor(L / 0.42);
      for (let i = 0; i < n; i++) {
        const z = CZ0 + 0.2 + i * (L - 0.4) / (n - 1), x0 = CXF, x1 = CXF + 0.17, y0 = CT + 1.6, y1 = CT + 1.82, w = 0.09;
        quad(Tr, [x1, y0, z - w], [x1, y0, z + w], [x1, y1, z + w], [x1, y1, z - w], [1, 0, 0]);
        quad(Tr, [x0, y0, z - w], [x1, y0, z - w], [x1, y0, z + w], [x0, y0, z + w], [0, -1, 0]);
        quad(Tr, [x0, y0, z - w], [x1, y0, z - w], [x1, y1, z - w], [x0, y1, z - w], [0, 0, -1]);
        quad(Tr, [x0, y0, z + w], [x1, y0, z + w], [x1, y1, z + w], [x0, y1, z + w], [0, 0, 1]);
      }
    }
    bx(Tr, XE, CXF + 0.08, CT + 1.6, CT + 1.82, CZ0, CZ1);
    bx(Tr, XE, 28.25, CT + 1.82, CT + 2.3, CZ0 - 0.25, CZ1 + 0.25);
    bx(Tr, XE, 28.1, CT + 2.3, CTOP, CZ0 - 0.15, CZ1 + 0.15);
    // slate lean-to from the colonnade cornice up into the main roof slope
    { const yW = EAVE + OV * PIT, za = CZ0 - 0.15, zb = CZ1 + 0.15;
      quad(Rf, [28.1, CTOP, za], [28.1, CTOP, zb], [XE, yW, zb], [XE, yW, za], [1, 3, 0]);
      for (const [z, n] of [[za, -1], [zb, 1]]) tri(Tr, [28.1, CTOP, z], [XE, CTOP, z], [XE, yW, z], [0, 0, n]); }
    // dormers in the roof above, one per bay
    for (let k = 0; k < 7; k++) dormer(22.2, (colZ[k] + colZ[k + 1]) / 2, 1, 0, 15.4);
  }
  // south and north roof dormers (fewer, on the long slopes)
  for (const x of [-4, 3.5, 11]) { dormer(x, ZS - 1.25, 0, 1, 15.75); dormer(x, ZN + 1.25, 0, -1, 15.75); }

  function dormer(fx, fz, nx, nz, yb) {
    const parts = [];
    const add = (M, g) => parts.push([M, g]);
    add(Rf, new THREE.BoxGeometry(1.9, 3.3, 2.6).translate(0, 0.45, -1.38));                  // slate cheeks
    add(Tr, new THREE.BoxGeometry(2.15, 2.2, 0.16).translate(0, 0.98, -0.08));                // white front
    const gp = holePts({ u: 0, w: 0.95, y0: 0.3, y1: 1.3, arch: true });
    add(Gl, new THREE.ShapeGeometry(shapeOf(gp)).translate(0, 0, 0.012));
    add(Tr, new THREE.BoxGeometry(0.06, 1.46, 0.03).translate(0, 1.03, 0.03));
    add(Tr, new THREE.BoxGeometry(0.95, 0.06, 0.03).translate(0, 0.9, 0.03));
    add(Tr, new THREE.BoxGeometry(2.4, 0.16, 0.36).translate(0, 2.16, -0.08));                // cornice
    const T = { g: [], t: [] }, R = { g: [], t: [] };
    tri(T, [-1.12, 2.24, 0], [1.12, 2.24, 0], [0, 2.95, 0], [0, 0, 1]);
    for (const k of [-1, 1]) quad(R, [k * 1.25, 2.2, 0.25], [k * 1.25, 2.2, -2.7], [0, 3.03, -2.7], [0, 3.03, 0.25], [k, 1.4, 0]);
    for (const k of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.2, 0.16, Math.hypot(1.2, 0.75));
      g.lookAt(new V3(-k * 1.2, 0.75, 0)); g.translate(k * 0.6, 2.62, 0.08); add(Tr, g);
    }
    for (const [M, B] of [[Tr, T], [Rf, R]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.t, 3)); add(M, g); }
    const m = new THREE.Matrix4().makeBasis(new V3(nz, 0, -nx), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(fx, yb, fz);
    for (const [M, g] of parts) { g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); M.g.push(g); }
  }

  // ---------------------------------------------------------------- the two towers
  KEYS = true;
  for (const [z0, z1] of TZ) {
    const zc = (z0 + z1) / 2, wz = z1 - z0;
    // front
    { const fr = frame(TX1, z1, 1, 0), holes = [], u = wz / 2;
      const door = { u, w: 1.8, y0: BT, y1: 4.55, arch: true }; holes.push(door);
      // white double doors with glass, a band, a transom and the fanlight in the arch (as inside)
      const q = (u0, u1, y0, y1, dep, M = Tr) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
      for (const sd of [-1, 1]) {
        const a = sd < 0 ? u - 0.9 : u + 0.01, b = sd < 0 ? u - 0.01 : u + 0.9;
        q(a, b, BT, BT + 1.05, 0.18); q(a, a + 0.12, BT + 1.05, BT + 2.5, 0.18); q(b - 0.12, b, BT + 1.05, BT + 2.5, 0.18); q(a, b, BT + 2.36, BT + 2.5, 0.18);
        q(a + 0.12, b - 0.12, BT + 1.62, BT + 1.67, 0.17);
      }
      q(u - 0.9, u + 0.9, BT + 2.5, BT + 2.64, 0.17); q(u - 0.9, u + 0.9, 4.4, 4.55, 0.17);
      for (const du of [-0.45, 0, 0.45]) q(u + du - 0.03, u + du + 0.03, BT + 2.64, 4.4, 0.2);
      for (let i = 1; i < 6; i++) { const t = i / 6 * Math.PI; beam(Tr, fr.P(u, 4.55, 0.2), fr.P(u + Math.cos(t) * 0.88, 4.55 + Math.sin(t) * 0.88, 0.2), 0.05, 0.05, fr.n); }
      archRing(fr, u, 4.55, 0.9, 1.25, 0.08);
      // a lantern either side
      for (const sd of [-1, 1]) { const p = fr.P(u + sd * 1.62, 0, -0.22); kit.lamp(p[0], 3.76, p[2], 0.3, 20); Gl.g.push(kit.box(0.24, 0.42, 0.24, p[0], 3.55, p[2])); Tr.g.push(kit.box(0.32, 0.07, 0.32, p[0], 3.97, p[2]), kit.box(0.12, 0.06, 0.12, p[0], 3.49, p[2])); fbox(Gl, fr, u + sd * 1.62, 3.85, 0.05, 0.05, 0.22); }
      for (const s of [-1, 1]) fbox(Tr, fr, u + s * 1.12, BT, 0.3, 3.35, 0.09);
      fbox(Tr, fr, u, 4.45, 2.7, 0.22, 0.12);
      const tall = { u, w: 2.3, y0: 8.5, y1: 13.0 }; holes.push(tall); sash(fr, tall, 0.24, 3);
      quad(Tr, fr.P(u - 1.15, 11.0, 0.2), fr.P(u + 1.15, 11.0, 0.2), fr.P(u + 1.15, 11.12, 0.2), fr.P(u - 1.15, 11.12, 0.2), fr.n);
      for (const s of [-1, 1]) fbox(Tr, fr, u + s * 1.27, 8.35, 0.24, 4.8, 0.07);   // white surround
      fbox(Tr, fr, u, 13.15, 3.0, 0.6, 0.12);             // stone swag panel
      fbox(Tr, fr, u - 1.2, 13.15, 0.45, 0.85, 0.15); fbox(Tr, fr, u + 1.2, 13.15, 0.45, 0.85, 0.15);
      win(fr, holes, u, 15.0, 16.55, 1.25, { arch: true });
      for (const s of [-1, 1]) fbox(Tr, fr, u + s * (wz / 2 - 0.35), TTOP - 0.9, 0.6, 0.9, 0.08); // corner blocks
      wall(fr, 0, wz, BT - 0.15, TTOP, holes);
      // limestone balcony at the second floor, on two brackets
      fbox(Tr, fr, u, 7.6, 4.4, 0.36, 1.1);
      for (const s of [-1, 1]) fbox(Tr, fr, u + s * 1.7, 6.9, 0.35, 0.7, 0.9);
      fbox(Tr, fr, u, 8.6, 4.4, 0.16, 1.1, -0.85);
      for (let i = 0; i < 9; i++) Tr.g.push(kit.cyl(0.07, 0.09, 0.64, TX1 + 0.95, 7.96, z1 - (u - 2.0 + i * 0.5), 6, true));
      for (const s of [-1, 1]) fbox(Tr, fr, u + s * 2.1, 7.96, 0.16, 0.66, 1.1, -0.85);
      // small fretwork balcony at the top-storey arched window
      fbox(Tr, fr, u, 14.45, 2.1, 0.16, 0.6);
      fret(Tr, [TX1 + 0.55, zc - 1.0], [TX1 + 0.55, zc + 1.0], 14.61, 0.8, 1.0);
      // a straight flight east down to the Quad (as the plans draw it), between cheek walls with iron rails
      const xs = TX1 + 0.8, xe = xs + 2.0;
      bx(Tr, TX1, xs, 0, BT, zc - 1.7, zc + 1.7);
      for (let i = 1; i <= 5; i++) bx(Tr, xs, xs + i * 0.4, 0, BT - i * 0.2, zc - 1.7, zc + 1.7);
      step(TX1, xs, zc - 1.7, zc + 1.7, BT); for (let i = 1; i <= 5; i++) step(xs + (i - 1) * 0.4, xs + i * 0.4, zc - 1.7, zc + 1.7, BT - i * 0.2);
      for (const z of [zc - 1.85, zc + 1.85]) {
        bx(Tr, TX1, xs, 0, BT + 0.3, z - 0.15, z + 0.15);
        quad(Tr, [xs, BT + 0.3, z - 0.15], [xs, BT + 0.3, z + 0.15], [xe + 0.1, 0.45, z + 0.15], [xe + 0.1, 0.45, z - 0.15], [0, 1, 0]);
        for (const sd of [-1, 1]) quad(Tr, [xs, 0, z + sd * 0.15], [xe + 0.1, 0, z + sd * 0.15], [xe + 0.1, 0.45, z + sd * 0.15], [xs, BT + 0.3, z + sd * 0.15], [0, 0, sd]);
        quad(Tr, [xe + 0.1, 0, z - 0.15], [xe + 0.1, 0, z + 0.15], [xe + 0.1, 0.45, z + 0.15], [xe + 0.1, 0.45, z - 0.15], [1, 0, 0]);
        beam(Gl, [TX1, BT + 1.2, z], [xs, BT + 1.2, z], 0.05, 0.05); beam(Gl, [xs, BT + 1.2, z], [xe, 1.35, z], 0.05, 0.05);
        Gl.g.push(kit.box(0.05, 0.9, 0.05, xs, BT + 0.3, z), kit.box(0.05, 0.9, 0.05, xe, 0.45, z));
        colBox(TX1, xe + 0.1, z - 0.15, z + 0.15, 1.6);
      }
      colBox(XE - 0.2, TX1 + 0.1, z0, z1, 18);
    }
    // sides (an oculus near the top) and back
    for (const [zz, n] of [[z0, -1], [z1, 1]]) {
      const fr = n < 0 ? frame(TX1, zz, 0, -1) : frame(TX0, zz, 0, 1);
      const uo = n < 0 ? TX1 - 21.2 : 21.2 - TX0, oc = { circle: true, u: uo, y: 17.0, r: 0.5 };
      wall(fr, 0, TX1 - TX0, BT, TTOP, [oc]);
      ringFlat(fr, uo, 17.0, 0.5, 0.72, 0.06);
      const ub = n < 0 ? 0.35 : TX1 - TX0 - 0.35;
      fbox(Tr, fr, ub, TTOP - 0.9, 0.6, 0.9, 0.08);
    }
    { const fr = frame(TX0, z0, -1, 0); wall(fr, 0, wz, 11.5, TTOP, []); }
    ext(Tr, rr(XE, TX1, z0, z1), 0, BT, 0.09);
    ext(Tr, rr(XE, TX1, z0, z1), BT - 0.02, BT + 0.18, 0.12);
    // tower frieze, cornice, cross pediments, drum, ribbed dome and pineapple finial
    const tr = rr(TX0, TX1, z0, z1), xc = (TX0 + TX1) / 2;
    const TC = TTOP + 1.15;
    ext(Tr, tr, TTOP, TTOP + 0.55, 0.05);
    ext(Tr, tr, TTOP + 0.55, TTOP + 0.85, 0.3);
    ext(Tr, tr, TTOP + 0.85, TC, 0.55);
    gable('x', TX0 - 0.55, TX1 + 0.55, zc, wz / 2 + 0.55, TC, 1.75, [{ s: TX1, dir: 1, hw: wz / 2, M: Bk, rake: 0.4 }, { s: TX0, dir: -1, hw: wz / 2, M: Bk, rake: 0.4 }]);
    gable('z', z0 - 0.55, z1 + 0.55, xc, (TX1 - TX0) / 2 + 0.55, TC, 1.75, [{ s: z1, dir: 1, hw: (TX1 - TX0) / 2, M: Bk, rake: 0.4 }, { s: z0, dir: -1, hw: (TX1 - TX0) / 2, M: Bk, rake: 0.4 }]);
    Tr.g.push(kit.cyl(1.55, 1.6, 1.3, xc, TC + 1.1, zc, 8));
    Tr.g.push(kit.cyl(1.78, 1.78, 0.16, xc, TC + 2.4, zc, 16));
    const dp = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; dp.push([Math.max(0.01, 1.68 * Math.cos(t)), TC + 2.55 + 1.55 * Math.sin(t)]); }
    lathe(Rf, dp, xc, zc, 16);
    Tr.g.push(kit.cyl(0.26, 0.3, 0.32, xc, TC + 4.03, zc, 8));
    Rf.g.push(new THREE.SphereGeometry(0.24, 8, 6).scale(1, 1.55, 1).translate(xc, TC + 4.67, zc));
    Rf.g.push(kit.cyl(0.01, 0.07, 0.35, xc, TC + 5.0, zc, 6));
  }
  function ringFlat(fr, u, y, r0, r1, proud) {
    const sh = shapeOf(holePts({ circle: true, u, y, r: r1 }));
    sh.holes.push(new THREE.Path(holePts({ circle: true, u, y, r: r0 }).map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, proud); g.applyMatrix4(fr.m); Tr.g.push(g);
  }

  // ---------------------------------------------------------------- south portico (1905): two storeys, fretwork porch
  {
    bx(Tr, PX0, PX1, 0, BT, ZS, PZ1);
    bx(Tr, PX0 - 0.08, PX1 + 0.08, BT - 0.1, BT + 0.05, ZS, PZ1 + 0.08);
    const cols = [[PX0 + 0.7, PZ1 - 0.6], [-16.97, PZ1 - 0.6], [-12.97, PZ1 - 0.6], [PX1 - 0.7, PZ1 - 0.6], [PX0 + 0.7, ZS + 0.7], [PX1 - 0.7, ZS + 0.7]];
    for (const [x, z] of cols) {
      box(Tr, 0.82, 0.2, 0.82, x, BT, z);
      Tr.g.push(kit.cyl(0.42, 0.44, 0.18, x, BT + 0.2, z, 12));
      Tr.g.push(kit.cyl(0.31, 0.36, 7.65, x, BT + 0.38, z, 12, true));
      Tr.g.push(kit.cyl(0.4, 0.32, 0.2, x, 9.23, z, 12));
      box(Tr, 0.88, 0.16, 0.88, x, 9.43, z);
    }
    bx(Tr, PX0, PX1, 9.59, 10.35, ZS, PZ1);
    ext(Tr, rr(PX0, PX1, ZS, PZ1), 10.35, 10.6, 0.25);
    ext(Tr, rr(PX0, PX1, ZS, PZ1), 10.6, 10.78, 0.1);
    bx(Tr, PX0 + 0.15, PX1 - 0.15, 5.6, 6.05, ZS, PZ1 - 0.25);           // upper porch floor
    const fz = PZ1 - 0.38, fx0 = PX0 + 0.3, fx1 = PX1 - 0.3;
    fret(Tr, [fx0, fz], [fx1, fz], 6.05, 0.95, 1.1);
    fret(Tr, [fx0, ZS + 0.05], [fx0, fz], 6.05, 0.95, 1.1);
    fret(Tr, [fx1, ZS + 0.05], [fx1, fz], 6.05, 0.95, 1.1);
    const sx0 = -18.22, sx1 = -11.72;                                    // main stair
    fret(Tr, [fx0, fz], [sx0, fz], BT, 0.8, 1.1);
    fret(Tr, [sx1, fz], [fx1, fz], BT, 0.8, 1.1);
    fret(Tr, [fx0, ZS + 0.05], [fx0, fz], BT, 0.8, 1.1);
    fret(Tr, [fx1, ZS + 0.05], [fx1, fz], BT, 0.8, 1.1);
    for (let i = 1; i <= 5; i++) bx(Tr, sx0, sx1, 0, BT - i * 0.2, PZ1 - 0.05, PZ1 + 0.4 * i);
    step(PX0, PX1, ZS, PZ1, BT); for (let i = 1; i <= 5; i++) step(sx0, sx1, PZ1 + 0.4 * (i - 1), PZ1 + 0.4 * i, BT - i * 0.2);
    for (const [x, z] of cols) colBox(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 2.5);
    for (const x of [-16.22, -13.72]) beam(Gl, [x, BT + 0.9, PZ1], [x, 0.9, PZ1 + 2.0], 0.05, 0.05);
    colBox(fx0 - 0.1, fx0 + 0.1, ZS, fz, 2.1); colBox(fx1 - 0.1, fx1 + 0.1, ZS, fz, 2.1);
    colBox(fx0, sx0, fz - 0.1, fz + 0.1, 2.1); colBox(sx1, fx1, fz - 0.1, fz + 0.1, 2.1);
    // the porch vestibule (plan C0173): a white box with glazed double doors facing the steps
    { const vx0 = -15.9, vx1 = -14.04, vz = 32.07, vt = BT + 3.2;
      bx(Tr, vx0, vx1, BT, vt, ZS, vz - 0.12); bx(Tr, vx0 - 0.06, vx1 + 0.06, vt, vt + 0.18, ZS, vz + 0.06);
      const fr = frame(vx0, vz, 0, 1), u = (vx1 - vx0) / 2, q = (u0, u1, y0, y1, dep, M = Tr) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
      q(0, 0.12, BT, vt, 0.12); q(vx1 - vx0 - 0.12, vx1 - vx0, BT, vt, 0.12); q(0, vx1 - vx0, BT + 2.4, vt, 0.12);
      for (const sd of [-1, 1]) { const a = sd < 0 ? 0.13 : u + 0.01, b = sd < 0 ? u - 0.01 : vx1 - vx0 - 0.13; q(a, b, BT, BT + 0.95, 0.06); q(a, a + 0.1, BT + 0.95, BT + 2.4, 0.06); q(b - 0.1, b, BT + 0.95, BT + 2.4, 0.06); q(a + 0.1, b - 0.1, BT + 0.95, BT + 2.4, 0.08, Gl); }
      q(0.12, vx1 - vx0 - 0.12, BT + 2.5, BT + 3.05, 0.1, Gl);
      colBox(vx0, vx1, ZS, vz - 0.1, 4.5); }
  }

  // ---------------------------------------------------------------- collision
  // The map outline puts the Quad bump where the towers used to be drawn, so it is swapped for the real masses: the
  // block round the atrium, the Wright Street pavilion, the colonnade podium (the towers, stairs and porch have theirs).
  if (kit.uncollideFootprint) {
    kit.uncollideFootprint('w137490832');
    for (const r of [main, pav]) kit.collidePoly(r.map(([x, z]) => W(x, z)), EAVE);
    colBox(XE, 28.2, CZ0, CZ1, 1.3);
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#7e3d2c', kind: 0, top: '#874433', y0: 0, y1: 20 });
  const trim = kit.material({ color: '#d2c6aa', kind: 2, top: '#f2efe8', y0: 1.15, y1: 1.6 });     // limestone base, white paint above
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#4e555b', kind: 6, top: '#5d656b', y0: 13.5, y1: 24 });
  const fin = (M) => {
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); g.computeVertexNormals(); M.g.push(g); }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Rf), slate));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
