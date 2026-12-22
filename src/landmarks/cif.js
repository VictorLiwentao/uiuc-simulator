// Campus Instructional Facility (CIF), Skidmore, Owings & Merrill, opened 2021, at the corner of Springfield Avenue
// and Wright Street on the north-west corner of the Bardeen Quad. Modelled from SOM's long-elevation photo, a night
// view of an end, and two small corner and end views:
//  - a long classroom box on top: tall muted red-brick piers alternating with full-height narrow dark-glass strips,
//    three to a structural bay, held between a dark steel floor-edge band and a dark band under the roof;
//  - exposed dark steel columns on a 7.8 m grid, standing just proud of the long faces from the ground to the roof;
//  - a very thin, deep roof canopy overhanging about 3 m on the Springfield (north) side and the ends;
//  - the Springfield front: in the western half a two-storey porch under the box, with full-height glass and a wide
//    concrete stair climbing west along the facade to a second-floor terrace with a glass balustrade, stepped
//    planters with small trees alongside; in the eastern half the second floor is enclosed in the same rhythm over a
//    recessed glazed ground floor;
//  - the ends (east toward Grainger, west on Wright Street): glazed curtain walls with dark slab edges where the box
//    cantilevers about 4 m past a recessed glass base, and a brick stair tower at each south corner with a tall glass
//    slot near its outer corner, rising above the canopy;
//  - the south side (a service drive facing Talbot Lab) repeats the pier-and-strip rhythm over three storeys above a
//    recessed glass ground floor.
// Entrances, from the university's facility plans and photos (Simpson Gumpertz & Heger, SOM): the main doors face
// Wright Street: two pairs of glass doors in a recess right beside the west stair tower, up five steps with three
// handrails, under a dark canopy band; north of them the auditorium's blank wall is board-formed concrete with a grid
// of tie holes and "UNIVERSITY OF ILLINOIS" in metal letters on a dark recessed band, a low planter wall in front.
// At the east end two pairs face the Bardeen Quad from a glass vestibule beside the east stair tower, and two more
// pairs open straight into the north-east lounge, set back under the cantilever. There are no public doors on the
// Springfield front (only the second-floor terrace doors). The stair towers fill the ends of the south half.
// The photos show the north front and the ends; the south front, the stair towers' south faces and the roof are
// inferred. The outline is square to the axes, so everything is built in world coordinates.
import { GROUND } from '../layers.js';
import { raisedStrip } from '../surface.js';

export const meta = { name: 'Campus Instructional Facility', osm: ['w886109954'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- plan and levels
  const XW = -129.7, XE = -53.65, ZN = -582.95, ZM = -557.15;   // the long classroom box (north block)
  const XW2 = -125.9, XE2 = -57.9, ZS = -547.7;                 // the south half, between the stair towers
  const TWX = -119.6, TEX = -63.75, TZ = ZM;                    // inner faces of the stair towers, their north face
  const ZG = ZN + 4.0;                                          // recessed ground-floor glass on the north front
  const S2b = 3.6, S2t = 4.1;                                   // second-floor slab edge
  const B3b = 7.5, B3t = 8.2;                                   // third-floor band (bottom of the brick box)
  const B4b = 11.75, B4t = 12.2;                                // fourth-floor spandrel in the glass strips
  const PT = 15.3, CU = 16.4, CT = 16.75, TT = 18.3, SH = 16.0; // pier tops, canopy underside / top, tower top, slot head
  const CX0 = XW + 3.0, BAY = (XE - 3.0 - CX0) / 9, MOD = BAY / 3, GW = 1.0;   // column grid, pier module, strip width
  const xs = (k) => CX0 + k * MOD;                              // glass strip centres (columns on every third)
  const BXr = xs(10.5) - (MOD - GW) / 2;                        // west end of the enclosed second floor (porch beyond)
  const SB = -105.8, ST = -119.6, TX1 = -125.35;                // stair foot, stair head, west end of the terrace

  const R = { pier: '#9e6350', tower: '#975e4c' };
  const K = { steel: '#272a2d', mull: '#1f2225', canopy: '#2a2d31', rail: '#71838b', cope: '#33373a', span: '#2b333a', lite: '#b9bec2', band: '#1b1d20', letter: '#d3d7da' };
  const G = { main: '#26353f', end: '#4b6779' };                 // glass: long faces, and the lighter end curtain walls
  const C = { form: '#b5b2aa', tie: '#7c7a75', conc: '#aaa69d', soffit: '#c8c7c2', pave: '#a9a59c', roof: '#8a8d8e', mech: '#a2a4a3', trunk: '#3a2f27',
    leaf: '#5a9630', leaf2: '#6daa38', leaf3: '#4b8329', shrub: '#4c7f2c', soil: '#4f4436' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, R.pier), St = mk(true, K.steel), Gl = mk(true, G.main), Cn = mk(true, C.conc);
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
  const hquad = (M, x0, x1, z0, z1, y, dir) => quad(M, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, dir, 0]);
  const slab = (M, ring, y0, y1) => add(M, kit.extrude(ring, y0, y1));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g);
  }
  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the face; negative = in front of it.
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
  // stroke lettering (block capitals as single strokes) on a facade plane
  const FONT = {
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5]],
    I: [[0.5, 0, 0.5, 1]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]], R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
    S: [[0, 1, 1, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [0, 0, 1, 0]], T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
    U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]],
  };
  function stroke(M, fr, ua, ya, ub, yb, t, dep) {
    let du = ub - ua, dy = yb - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
    ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb += dy * t / 2;
    const pu = -dy * t / 2, py = du * t / 2;
    quad(M, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb - py, dep), fr.P(ub + pu, yb + py, dep), fr.n);
  }
  function letters(M, fr, text, u0, u1, yb, hgt, dep, maxPitch) {
    const n = text.length, pitch = Math.min((u1 - u0) / n, maxPitch), lw = Math.min(pitch * 0.72, hgt * 0.7), t = hgt * 0.18;
    let u = (u0 + u1) / 2 - pitch * n / 2;
    for (const ch of text) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) stroke(M, fr, o + x0 * lw, yb + y0 * hgt, o + x1 * lw, yb + y1 * hgt, t, dep);
      u += pitch;
    }
  }

  // ---------------------------------------------------------------- facade systems
  // Brick piers (depth 0..PD) between recessed glass strips (width GW, glass at depth GD) centred at 'strips', for each
  // storey row [y0, y1]. Upper storeys crossing the fourth floor get a dark spandrel; strips have thin dark jambs.
  const PD = 0.6, GD = 0.35;
  function piers(fr, u0, u1, strips, rows) {
    const S = strips.filter(u => u - GW / 2 > u0 - 0.01 && u + GW / 2 < u1 + 0.01).sort((a, b) => a - b);
    const iv = []; let a = u0;
    for (const u of S) { if (u - GW / 2 - a > 0.02) iv.push([a, u - GW / 2]); a = u + GW / 2; }
    if (u1 - a > 0.02) iv.push([a, u1]);
    for (const [y0, y1] of rows) {
      for (const [p, q] of iv) fbx(Bk, fr, p, q, y0, y1, 0, PD);
      for (const u of S) {
        const p = u - GW / 2, q = u + GW / 2;
        if (y0 < B4b && y1 > B4t) {
          // a slim recessed rail at the fourth floor (keeps each storey's glass a separate window at night)
          const m = (B4b + B4t) / 2;
          fquad(Gl, fr, p, q, y0, m - 0.16, GD); fquad(Gl, fr, p, q, m + 0.16, y1, GD);
          St.col = K.span; fbx(St, fr, p, q, m - 0.16, m + 0.16, GD - 0.05, GD + 0.04);
        } else fquad(Gl, fr, p, q, y0, y1, GD);
        St.col = K.mull;
        fbx(St, fr, p, p + 0.06, y0, y1, GD - 0.12, GD + 0.02);
        fbx(St, fr, q - 0.06, q, y0, y1, GD - 0.12, GD + 0.02);
      }
    }
  }
  // A glass curtain wall at depth 'dep' from u0 to u1: mullions every ~step, transoms at the heights in 'tr', and a dark
  // spandrel band (flush with the face line) at the fourth floor. 'lite': the glass boxes at the ends, with lighter,
  // bluer glass and a silver-grey mullion grid that frames each storey between the dark slab edges.
  function curtain(fr, u0, u1, rows, dep, step, tr = [], lite = false) {
    const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n, mw = lite ? 0.055 : 0.04;
    Gl.col = lite ? G.end : G.main;
    for (const [y0, y1] of rows) {
      const split = y0 < B4b && y1 > B4t;
      for (const [a, b] of split ? [[y0, B4b], [B4t, y1]] : [[y0, y1]]) {
        fquad(Gl, fr, u0, u1, a, b, dep);
        St.col = lite ? K.lite : K.mull;
        for (let i = 1; i < n; i++) { const u = u0 + i * w; fbx(St, fr, u - mw, u + mw, a, b, dep - 0.14, dep + 0.02); }
        for (const t of tr) if (t > a + 0.4 && t < b - 0.4) fbx(St, fr, u0, u1, t - mw, t + mw, dep - 0.1, dep + 0.02);
        if (lite) {
          fbx(St, fr, u0, u1, a, a + 0.1, dep - 0.1, dep + 0.02); fbx(St, fr, u0, u1, b - 0.1, b, dep - 0.1, dep + 0.02);
          fbx(St, fr, u0, u0 + 0.1, a, b, dep - 0.14, dep + 0.02); fbx(St, fr, u1 - 0.1, u1, a, b, dep - 0.14, dep + 0.02);
        }
      }
      if (split) { St.col = K.steel; fbx(St, fr, u0, u1, B4b, B4t, Math.max(0, dep - 0.3), dep + 0.05); }
    }
    Gl.col = G.main;
  }
  // a pair of glass doors in a curtain wall: a heavier dark frame and push bars
  function doors(fr, u, w, dep, y = 0) {
    St.col = K.steel;
    for (const s of [-1, 0, 1]) fbx(St, fr, u + s * w / 2 - 0.06, u + s * w / 2 + 0.06, y, y + 2.6, dep - 0.1, dep + 0.02);
    fbx(St, fr, u - w / 2 - 0.06, u + w / 2 + 0.06, y + 2.6, y + 2.75, dep - 0.12, dep + 0.02);
    for (const s of [-1, 1]) fbx(St, fr, u + s * w / 4 - 0.3, u + s * w / 4 + 0.3, y + 1.0, y + 1.05, dep - 0.14, dep - 0.08);
  }
  const TRE = [S2t + 2.3, B3t + 2.3, B4t + 2.0];   // transoms on the end curtain walls

  // ---------------------------------------------------------------- north (Springfield) front
  const N = frame(XE, ZN, 0, -1), uN = (x) => XE - x;              // u runs west from the north-east corner
  const SN = []; for (let k = 0; k <= 27; k++) SN.push(uN(xs(k)));
  piers(N, 0, uN(BXr), SN, [[S2t, B3b], [B3t, PT]]);            // east half: second floor enclosed
  piers(N, uN(BXr), uN(XW), SN, [[B3t, PT]]);                   // west half: the box over the porch
  // second-floor slab edge over the recessed ground floor (east half), and its pale soffit
  St.col = K.steel; bx(St, BXr, XE + 0.1, S2b, S2t, ZN - 0.1, ZG + 0.2);
  Cn.col = C.soffit; hquad(Cn, BXr, XE, ZN, ZG, S2b - 0.03, -1);
  // porch ceiling under the box, and the west cantilever
  hquad(Cn, XW, BXr, ZN, ZG, B3b - 0.03, -1);
  hquad(Cn, XW, XW2, ZG, ZM, B3b - 0.03, -1);
  // ground-floor glass: two storeys high behind the porch, one storey under the enclosed east half
  const NG = frame(XE, ZG, 0, -1);
  curtain(NG, uN(BXr + 0.3), uN(XW2 + 0.15), [[0, B3b]], 0, 1.3, [2.9]);
  St.col = K.steel; fbx(St, NG, uN(BXr + 0.3), uN(XW2 + 0.15), S2b, S2t, -0.05, 0.15);
  curtain(NG, uN(XE2 - 0.15), uN(BXr + 0.3), [[0, S2b]], 0, 1.3, [2.9]);
  doors(NG, uN(-117.0), 2.6, 0, S2t);                            // terrace doors, on the second floor
  // the west side of the enclosed second floor, facing into the porch
  { const Rt = frame(BXr, ZN, -1, 0); curtain(Rt, 0.6, 4.0, [[S2t, B3b]], 0.3, 1.2); }

  // ---------------------------------------------------------------- ends of the long box
  // east (toward Grainger): second to fourth floors glazed between brick edge piers
  { const E = frame(XE, ZM, 1, 0);                              // u runs north from the south-east corner
    const rows = [[S2t, B3b], [B3t, PT]];
    for (const [y0, y1] of rows) { fbx(Bk, E, 0.6, 1.2, y0, y1, 0, PD); fbx(Bk, E, 24.6, 25.2, y0, y1, 0, PD); }
    curtain(E, 1.2, 24.6, rows, 0.3, 1.56, TRE, true);
    St.col = K.steel; bx(St, XE2 - 0.2, XE + 0.1, S2b, S2t, ZG, ZM);
    Cn.col = C.soffit; hquad(Cn, XE2, XE, ZG, ZM, S2b - 0.03, -1); }
  // west (Wright Street): third and fourth floors cantilevered over the porch
  { const Wf = frame(XW, ZN, -1, 0);                             // u runs south from the north-west corner
    fbx(Bk, Wf, 0.6, 1.2, B3t, PT, 0, PD); fbx(Bk, Wf, 24.6, 25.2, B3t, PT, 0, PD);
    curtain(Wf, 1.2, 24.6, [[B3t, PT]], 0.3, 1.56, TRE, true); }
  // the short south returns of the box at each end
  piers(frame(XW, ZM, 0, 1), 0, XW2 - XW, [(XW2 - XW) / 2], [[B3t, PT]]);
  piers(frame(XE2, ZM, 0, 1), 0, XE - XE2, [(XE - XE2) / 2], [[S2t, B3b], [B3t, PT]]);

  // ---------------------------------------------------------------- the south half's ends (behind the cantilevers)
  // east (Bardeen Quad): a glass vestibule beside the stair tower with two pairs of doors, then the north-east lounge
  // glazed 3.3 m further back with two more pairs
  const ZV = ZM - 7.4, XR = XE2 - 3.3;
  { const E2 = frame(XE2, TZ, 1, 0);                             // u runs north from the stair tower
    curtain(E2, 0, TZ - ZV, [[0, S2b]], 0.15, 1.3, [2.75], true);
    doors(E2, TZ + 559.65, 1.93, 0.15); doors(E2, TZ + 562.7, 1.93, 0.15);
    curtain(frame(XE2, ZV, 0, -1), 0.15, XE2 - XR, [[0, S2b]], 0.15, 1.1, [2.75], true);
    const E3 = frame(XR, ZV, 1, 0);
    curtain(E3, 0, ZV - ZG, [[0, S2b]], 0.15, 1.3, [2.75], true);
    doors(E3, ZV + 573.03, 1.93, 0.15); doors(E3, ZV + 569.98, 1.93, 0.15);
    Cn.col = C.soffit; hquad(Cn, XR, XE2, ZG, ZV, S2b - 0.03, -1); }
  // west (Wright Street): the lettered concrete wall, then the main entrance recess beside the tower
  const UC = -563.9 - ZG, UE = ZM - ZG, LY = 0.75, TRD = 0.33;
  { const W2 = frame(XW2, ZG, -1, 0);                            // u runs south from the porch glass
    curtain(W2, 0, UE, [[S2t, B3b]], 0.15, 1.3, [], true);
    St.col = K.steel; fbx(St, W2, 0, UE, S2b, S2t, 0, 0.3);
    Cn.col = C.form; fbx(Cn, W2, -0.02, UC, 0, S2b, -0.05, 1.0);   // its north end 2 cm proud of the ground-floor glass it meets (it lay in the glass plane)
    const B = [2.1, 13.7, 2.26, 2.91];                            // the lettered band: the wall's joints and tie holes stop at it
    const onB = (u, y, m) => u > B[0] - m && u < B[1] + m && y > B[2] - m && y < B[3] + m;
    Cn.col = C.tie;
    for (let u = 0.6; u < UC - 0.3; u += 0.8) for (let y = 0.45; y < S2b - 0.2; y += 0.6) if (!onB(u, y, 0.05)) fquad(Cn, W2, u - 0.025, u + 0.025, y - 0.025, y + 0.025, -0.068);
    for (let y = 1.2; y < S2b - 0.2; y += 1.2) for (const [a, b] of onB(3, y, 0.03) ? [[0, B[0]], [B[1], UC]] : [[0, UC]]) fquad(Cn, W2, a, b, y - 0.008, y + 0.008, -0.062);
    for (let u = 2.4; u < UC - 0.2; u += 2.4) for (const [a, b] of onB(u, 2.5, 0.03) ? [[0, B[2]], [B[3], S2b]] : [[0, S2b]]) fquad(Cn, W2, u - 0.008, u + 0.008, a, b, -0.054);
    St.col = K.band; fquad(St, W2, B[0], B[1], B[2], B[3], -0.058);
    St.col = K.letter; letters(St, W2, 'UNIVERSITY OF ILLINOIS', 2.3, 13.5, 2.34, 0.48, -0.07, 0.52);
    curtain(W2, UC, UE, [[0, S2b]], 0.9, 1.0, [2.75]);
    doors(W2, 578.95 - 562.72, 1.93, 0.9); doors(W2, 578.95 - 559.64, 1.93, 0.9);
    St.col = K.steel; fbx(St, W2, UC, UE, 2.85, 3.3, -0.5, 0.9);
    // landing, five steps and three handrails down to the Wright Street walk; the low planter wall to the north
    Cn.col = C.conc;
    // the landing and treads are walked on (raised strips); only the cheek wall at the south end and the planter block
    const SZ0 = ZG + UC - 1.0, SZ1 = ZM + 1.5;
    bx(Cn, XW2 - 1.5, XW2 + 0.9, 0, LY, ZG + UC, ZM); bx(Cn, XW2 - 1.5, XW2, 0, LY, SZ0, ZG + UC); bx(Cn, XW2 - 1.5, XW2, 0, LY, ZM, SZ1);
    raisedStrip(XW2 - 0.75, SZ0 + 0.75, XW2 - 0.75, SZ1 - 0.75, 0.75, LY);
    raisedStrip(XW2 + 0.45, ZG + UC + 0.45, XW2 + 0.45, ZM - 0.45, 0.45, LY);
    for (let k = 1; k <= 4; k++) {
      const x1 = XW2 - 1.5 - (k - 1) * TRD, x0 = x1 - TRD, y = LY - k * 0.15, xc = (x0 + x1) / 2;
      bx(Cn, x0, x1, 0, y, SZ0, SZ1); raisedStrip(xc, SZ0 + TRD / 2, xc, SZ1 - TRD / 2, TRD / 2, y);
    }
    bx(Cn, XW2 - 1.5 - 4 * TRD, XW2, 0, LY + 0.15, SZ1, SZ1 + 0.3); kit.collideBox(XW2 - 0.75 - 2 * TRD, SZ1 + 0.15, 1.5 + 4 * TRD, 0.3, 0, LY + 0.15);
    St.col = K.rail;
    for (const z of [ZG + UC - 0.6, ZG + (UC + UE) / 2, ZM + 1.2]) {
      beam(St, [XW2 - 1.3, LY + 0.9, z], [XW2 - 1.5 - 4 * TRD - 0.25, 0.9, z], 0.05, 0.05);
      for (const [x, y] of [[XW2 - 1.3, LY], [XW2 - 1.5 - 4 * TRD, 0.15]]) bx(St, x - 0.025, x + 0.025, y, y + 0.9, z - 0.025, z + 0.025);
    }
    Cn.col = C.conc; bx(Cn, XW2 - 2.9, XW2 - 2.6, 0, 0.85, ZG + 0.5, ZG + UC - 1.0);
    Cn.col = C.soil; hquad(Cn, XW2 - 2.6, XW2 - 0.05, ZG + 0.5, ZG + UC - 1.0, 0.62, 1);
    kit.collideBox(XW2 - 1.5, ZG + (UC - 0.5) / 2, 2.9, UC - 1.5, 0, 0.85); }

  // ---------------------------------------------------------------- south front (service drive, Talbot Lab)
  { const S = frame(XW2, ZS, 0, 1), uS = (x) => x - XW2;
    const SS = []; for (let k = 3; k <= 24; k++) SS.push(uS(xs(k)));
    piers(S, uS(TWX), uS(TEX), SS, [[S2t, B3b], [B3t, PT]]);
    St.col = K.steel; bx(St, TWX, TEX, S2b, S2t, ZS - 2.2, ZS + 0.1);
    Cn.col = C.soffit; hquad(Cn, TWX, TEX, ZS - 2, ZS, S2b - 0.03, -1);
    const SG = frame(XW2, ZS - 2, 0, 1);
    curtain(SG, uS(TWX), uS(TEX), [[0, S2b]], 0, 1.3, [2.9]);
    doors(SG, uS(-91.8), 2.6, 0); }

  // ---------------------------------------------------------------- bands, roof band and the thin canopy
  const BANDP = [[XW, ZN], [XE, ZN], [XE, ZM], [TEX, ZM], [TEX, ZS], [TWX, ZS], [TWX, ZM], [XW, ZM]];
  St.col = K.steel; slab(St, kit.offset(BANDP, 0.1), B3b, B3t);
  const TOPP = [[XW + 0.05, ZN + 0.05], [XE - 0.05, ZN + 0.05], [XE - 0.05, ZM - 0.05], [TEX + 0.1, ZM - 0.05],
    [TEX + 0.1, ZS - 0.05], [TWX - 0.1, ZS - 0.05], [TWX - 0.1, ZM - 0.05], [XW + 0.05, ZM - 0.05]];
  slab(St, TOPP, PT, CU);
  const CANO = [[XW - 2.6, ZN - 3.0], [XE + 2.6, ZN - 3.0], [XE + 2.6, ZM + 1.0], [TEX + 0.05, ZM + 1.0],
    [TEX + 0.05, ZS + 1.6], [TWX - 0.05, ZS + 1.6], [TWX - 0.05, ZM + 1.0], [XW - 2.6, ZM + 1.0]];
  St.col = K.canopy; slab(St, CANO, CU, CT);
  // roof membrane and a few low mechanical units set well back from the edges
  Cn.col = C.roof; slab(Cn, kit.offset(TOPP, -0.4), CT - 0.1, CT + 0.04);
  Cn.col = C.mech;
  for (const [x0, x1, z0, z1, h] of [[-101, -86, -573, -566, 1.9], [-80, -72, -571, -565, 1.3], [-112, -106, -566, -561, 1.1]]) bx(Cn, x0, x1, CT, CT + h, z0, z1);

  // ---------------------------------------------------------------- exposed steel columns
  function column(x, z) {
    St.col = K.steel;
    bx(St, x - 0.18, x + 0.18, 0, CU, z - 0.2, z + 0.2);
    bx(St, x - 0.3, x + 0.3, 0, 0.1, z - 0.3, z + 0.3);
    kit.collideBox(x, z, 0.45, 0.45, 0, CU);
  }
  for (let k = 0; k <= 27; k += 3) column(xs(k), ZN);
  for (let k = 3; k <= 24; k += 3) column(xs(k), ZS);
  column(XE, ZN + 8.6); column(XE, ZN + 17.2);

  // ---------------------------------------------------------------- stair towers at the south corners
  // sx = +1: the outer end face looks east. A tall glass slot near the outer corner on the end face and the south face.
  function tower(a, inner, sx) {
    const b = ZS, D = Math.abs(a - inner), X = (d) => a - sx * d;
    const box = (d0, d1, y0, y1, z0, z1) => { const p = X(d0), q = X(d1); bx(Bk, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
    Bk.col = R.tower;
    box(0, D, 0, TT, TZ, b - 2.8);                 // north body
    box(0, 1.0, 0, TT, b - 1.0, b);                // outer corner pier
    box(2.2, D, 0, TT, b - 2.8, b);                // inner body along the south face
    box(0.45, 2.2, 0, TT, b - 2.8, b - 1.0);       // behind the end slot
    box(1.0, 2.2, 0, TT, b - 1.0, b - 0.45);       // behind the south slot
    box(0, 0.45, 0, 0.5, b - 2.8, b - 1.0); box(0, 0.45, SH, TT, b - 2.8, b - 1.0);
    box(1.0, 2.2, 0, 0.5, b - 0.45, b); box(1.0, 2.2, SH, TT, b - 0.45, b);
    Bk.col = R.pier;
    const Fe = sx > 0 ? frame(a, b, 1, 0) : frame(a, TZ, -1, 0);
    const eu = sx > 0 ? [1.0, 2.8] : [b - 2.8 - TZ, b - 1.0 - TZ];
    const Fs = frame(0, b, 0, 1), su = [Math.min(X(1.0), X(2.2)), Math.max(X(1.0), X(2.2))];
    const panes = [[0.5, S2b], [S2t, B3b], [B3t, B4b], [B4t, SH]], bars = [[S2b, S2t], [B3b, B3t], [B4b, B4t]];
    for (const [F, [u0, u1]] of [[Fe, eu], [Fs, su]]) {
      for (const [y0, y1] of panes) fquad(Gl, F, u0, u1, y0, y1, 0.4);
      St.col = K.steel; for (const [y0, y1] of bars) fbx(St, F, u0, u1, y0, y1, 0.25, 0.42);
      St.col = K.mull; const um = (u0 + u1) / 2; fbx(St, F, um - 0.035, um + 0.035, 0.5, SH, 0.3, 0.41);
    }
    St.col = K.cope; bx(St, Math.min(a, inner) - 0.06, Math.max(a, inner) + 0.06, TT, TT + 0.12, TZ - 0.06, b + 0.06);
    kit.collideBox((a + inner) / 2, (TZ + b) / 2, D, b - TZ, 0, TT);
  }
  tower(XE2, TEX, 1);
  tower(XW2, TWX, -1);

  // ---------------------------------------------------------------- the outdoor stair, terrace and planting (north)
  const NR = 27, rh = S2t / NR, tr = (SB - ST) / NR, sz0 = ZN + 0.3, sz1 = ZG - 0.08;
  Cn.col = C.conc;
  for (let i = 1; i <= NR; i++) {
    bx(Cn, ST, SB - (i - 1) * tr, (i - 1) * rh, i * rh, sz0, sz1);
    kit.collideBox(SB - (i - 0.5) * tr, (sz0 + sz1) / 2, tr, sz1 - sz0, 0, i * rh);
  }
  bx(Cn, TX1, ST, 0, S2t, ZN, sz1);                            // terrace (second-floor landing)
  kit.collideBox((TX1 + ST) / 2, (ZN + sz1) / 2, ST - TX1, sz1 - ZN, 0, S2t);
  // glass balustrade with a steel top rail round the terrace
  St.col = K.rail;
  bx(St, TX1, ST, S2t, S2t + 1.0, ZN + 0.06, ZN + 0.11);
  bx(St, TX1 + 0.06, TX1 + 0.11, S2t, S2t + 1.0, ZN + 0.11, sz1);
  St.col = K.steel;
  bx(St, TX1, ST, S2t + 1.0, S2t + 1.07, ZN + 0.04, ZN + 0.13);
  bx(St, TX1 + 0.04, TX1 + 0.13, S2t + 1.0, S2t + 1.07, ZN + 0.13, sz1);
  kit.collideBox((TX1 + ST) / 2, ZN + 0.1, ST - TX1, 0.2, 0, S2t + 1.1);
  kit.collideBox(TX1 + 0.1, (ZN + sz1) / 2, 0.2, sz1 - ZN, 0, S2t + 1.1);
  // handrail along the stair's outer edge, on posts
  beam(St, [SB + 0.2, 0.95, sz0 + 0.12], [ST, S2t + 0.95, sz0 + 0.12], 0.06, 0.06);
  for (let i = 0; i <= 6; i++) { const x = SB - 0.4 - i * (SB - ST - 0.6) / 6, y = (SB - x) / tr * rh; bx(St, x - 0.03, x + 0.03, y, y + 0.95, sz0 + 0.09, sz0 + 0.15); }
  // stepped planters climbing beside the stair, a low one in front of the terrace
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pz0 = ZN - 1.6, pz1 = ZN + 0.35, tiers = [0.45, 0.9, 1.9, 2.9], TL = (SB - ST) / 4;
  // a concrete planter x0..x1, z0..z1; the soil and shrubs stop at sz1 (the stair overlaps the planter's back edge)
  const planter = (x0, x1, z0, z1, top, sz1 = z1) => {
    Cn.col = C.conc; bx(Cn, x0, x1, 0, top, z0, z1);
    Cn.col = C.soil; bx(Cn, x0 + 0.15, x1 - 0.15, top - 0.1, top + 0.035, z0 + 0.15, sz1 - 0.12);
    // leafy shrubs (kit.shrub: real leaf cards, lit and swayed like the trees) in a row along the planter
    const L = Math.max(x1 - x0, z1 - z0), alongX = x1 - x0 >= z1 - z0, n = Math.max(2, Math.round(L / 1.1));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, j = (rnd() - 0.5) * 0.3;
      kit.shrub(alongX ? x0 + t * (x1 - x0) : (x0 + x1) / 2 + j, top + 0.03, alongX ? (z0 + sz1) / 2 + j : z0 + t * (z1 - z0),
        0.7 + 0.2 * rnd(), 1.15 + 0.2 * rnd(), i % 2 ? [1.0, 1.06, 0.88] : [0.9, 0.98, 0.88]);
    }
    kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, top);
  };
  tiers.forEach((top, j) => planter(SB - (j + 1) * TL, SB - j * TL, pz0, pz1, top, ZN));
  planter(TX1, ST, pz0, ZN, 0.55);
  // a planting bed on the plaza facing Grainger (the east end, as in the night photo)
  planter(-46.6, -43.6, -571.5, -562.5, 0.45);
  // small ornamental trees on the planters and at grade, as in the photo (drawn by trees.js like every other tree)
  const tree = (x, y0, z, h) => kit.tree(x, y0, z, h * 1.05, 'orn');
  tree(-104.2, 0, ZN - 1.1, 5.8, 1.6);
  tree(-107.9, tiers[0], ZN - 0.8, 5.3, 1.45);
  tree(-111.9, tiers[1], ZN - 0.8, 5.2, 1.4);
  tree(-116.4, tiers[2], ZN - 0.8, 4.9, 1.35);
  tree(-122.4, 0.55, ZN - 0.8, 5.6, 1.5);
  tree(-128.2, 0, ZN - 1.2, 6.0, 1.6);
  tree(-45.1, 0.45, -569.4, 5.4, 1.45);
  tree(-45.1, 0.45, -564.6, 5.0, 1.35);

  // ---------------------------------------------------------------- paving under the porch, arcades and canopy
  Cn.col = C.pave;
  slab(Cn, [[XW - 0.5, ZN - 2.0], [XE + 0.6, ZN - 2.0], [XE + 0.6, ZM], [XE2, ZM], [XE2, ZS], [XW2, ZS], [XW2, ZM], [XW - 0.5, ZM]], -0.3, GROUND.over);

  // ---------------------------------------------------------------- collision: the glazed ground floor and towers
  // The map footprint is the roof canopy, which would wall off the cantilevers: drop it and collide with the real
  // ground floor instead (glass line, the west entrance recess, the east vestibule and the set-back lounge glass).
  kit.uncollideFootprint('w886109954');
  kit.collidePoly([[XR, ZG], [XR, ZV], [XE2, ZV], [XE2, ZS], [TEX, ZS], [TEX, ZS - 2], [TWX, ZS - 2], [TWX, ZS], [XW2, ZS], [XW2, ZM],
    [XW2 + 0.85, ZM], [XW2 + 0.85, ZG + UC], [XW2, ZG + UC], [XW2, ZG]], CT);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const steel = kit.material({ color: '#ffffff', kind: 5, rough: 0.6, metal: 0.35, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const conc = kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(St), steel), kit.merge(fin(Gl), glass), kit.merge(fin(Cn), conc));
  return { object: group };
}
