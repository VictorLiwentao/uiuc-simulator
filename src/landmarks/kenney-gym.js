// Kenney Gym (1902, the old men's gymnasium) and Kenney Gym Annex (1890), on the north side of Springfield Avenue
// at Wright Street. The gym is buff-yellow brick on a red rock-faced sandstone base under a low hipped slate roof.
// Every bay between the plain brick piers holds a tall round-arched window (three lights and a fan head, in a brick
// arch ring) over a three-light ground-floor window, with buff stone sill, lintel and impost bands, a raised brick
// spandrel panel, a brick frieze and a heavy cream cornice; small basement windows sit in the red base. Pedimented
// pavilions break forward in the middle of the north and south fronts: three rows of grouped triple sashes, a brick
// tympanum under cream raking cornices, and on the south (Springfield) front a deep round-arched stone doorway of
// three stepped rings, flanked by pairs of small arched windows. A tall brick chimney with a corbelled cap and a
// short one rise behind the north pediment; a galvanised service stair climbs to a side door on the north. The east
// wing follows OSM. The annex is red brick on a pale stone base under a red clay-tile hipped roof, with round-arched
// windows and doors and, on the south front, a parapet gable over a big arched window.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Kenney Gym', osm: ['w138520002', 'w138520004'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets (one per colour, vertex tinted)
  const mk = () => ({ g: [], t: [] });
  const BK = new Map(), ST = new Map(), RF = new Map(), Gl = mk();
  const kb = (h) => BK.get(h) || BK.set(h, mk()).get(h);
  const sb = (h) => ST.get(h) || ST.set(h, mk()).get(h);
  const rb = (h) => RF.get(h) || RF.set(h, mk()).get(h);
  const Bf = kb('#b69d61'), Bv = kb('#a58d55'), Br = kb('#8f4532'), Brv = kb('#7c3a2b');      // buff, red brick
  const Rs = sb('#8a5a44'), Cs = sb('#cdb98b'), Cr = sb('#ddcd9d'), Wf = sb('#e9e0c6');        // red base, stone, cornice, frames
  const Ab = sb('#cac2ad'), Mt = sb('#8e9496'), Dk = sb('#34312d');
  const DR = new Map(), db = (h) => DR.get(h) || DR.set(h, mk()).get(h), Dg = db('#97a28f'), Bs = db('#b08d4a');   // smooth: the doors
  const Sl = rb('#56534f'), Fl = rb('#6c6f70'), Tl = rb('#b5593d'), TlR = rb('#95442f');

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // planar polygon in 3D (not vertical): triangulated in plan, facing `hint`
  function poly3(M, pts, hint) {
    const t = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[2])), []);
    for (const [a, b, c] of t) tri(M, pts[a], pts[b], pts[c], hint);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along it.
  // P(u, y, dep): dep > 0 is behind the face (inside), dep < 0 in front.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const g = new THREE.BoxGeometry(w, h, zOut + zIn); g.translate(u, y0 + h / 2, (zOut - zIn) / 2); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // raw box in wall space with only the listed faces (f front, b bottom, t top, l left, r right); z measured outward
  function wb(M, fr, u0, u1, y0, y1, zb, zf, faces) {
    const P = (u, y, z) => fr.P(u, y, -z), n = fr.n, d = fr.d;
    if (faces.includes('f')) quad(M, P(u0, y0, zf), P(u1, y0, zf), P(u1, y1, zf), P(u0, y1, zf), n);
    if (faces.includes('b')) quad(M, P(u0, y0, zb), P(u1, y0, zb), P(u1, y0, zf), P(u0, y0, zf), [0, -1, 0]);
    if (faces.includes('t')) quad(M, P(u0, y1, zb), P(u1, y1, zb), P(u1, y1, zf), P(u0, y1, zf), [0, 1, 0]);
    if (faces.includes('l')) quad(M, P(u0, y0, zb), P(u0, y0, zf), P(u0, y1, zf), P(u0, y1, zb), [-d[0], 0, -d[2]]);
    if (faces.includes('r')) quad(M, P(u1, y0, zb), P(u1, y0, zf), P(u1, y1, zf), P(u1, y1, zb), d);
  }
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const arc = (u, ys, r, s, a0 = 0, a1 = Math.PI) => { const p = []; for (let i = 0; i <= s; i++) { const t = a0 + (a1 - a0) * i / s; p.push([u + Math.cos(t) * r, ys + Math.sin(t) * r]); } return p; };
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    return [[a, h.y0], [b, h.y0], ...arc(h.u, h.y1, h.w / 2, h.seg || 8)];
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g); }
  // flat polygon in wall space facing `hint` (used where ShapeGeometry would face the wrong way)
  function face(M, fr, pts, dep, hint) {
    const t = THREE.ShapeUtils.triangulateShape(pts.map(([u, y]) => new THREE.Vector2(u, y)), []);
    for (const [a, b, c] of t) tri(M, fr.P(pts[a][0], pts[a][1], dep), fr.P(pts[b][0], pts[b][1], dep), fr.P(pts[c][0], pts[c][1], dep), hint);
  }
  // a wall face (any outline) with openings; each opening gets reveals and (unless h.noGlass) glass at depth D
  function wallPoly(fr, outline, holes, M, D = 0.25) {
    const sh = shapeOf(outline);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); M.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, dd = h.D ?? D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(h.revealM || M, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) flat(Gl, fr, p, dd);
    }
  }
  const wall = (fr, u0, u1, y0, y1, holes, M, D) => wallPoly(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes, M, D);
  // a flat ring standing proud of a wall between depths -pIn and -pOut (arch rings, archivolts), with both edges
  function ringPrism(M, fr, u, ys, r0, r1, pOut, pIn = 0, s = 8) {
    const o = arc(u, ys, r1, s), i = arc(u, ys, r0, s);
    flat(M, fr, [...o, ...i.slice().reverse()], -pOut);
    for (let k = 0; k < s; k++) {
      const h = (p, q) => [fr.d[0] * ((p[0] + q[0]) / 2 - u), (p[1] + q[1]) / 2 - ys, fr.d[2] * ((p[0] + q[0]) / 2 - u)];
      quad(M, fr.P(o[k][0], o[k][1], 0), fr.P(o[k + 1][0], o[k + 1][1], 0), fr.P(o[k + 1][0], o[k + 1][1], -pOut), fr.P(o[k][0], o[k][1], -pOut), h(o[k], o[k + 1]));
      const hi = h(i[k], i[k + 1]).map(v => -v);
      quad(M, fr.P(i[k][0], i[k][1], -pIn), fr.P(i[k + 1][0], i[k + 1][1], -pIn), fr.P(i[k + 1][0], i[k + 1][1], -pOut), fr.P(i[k][0], i[k][1], -pOut), hi);
    }
  }
  // cream window frames inside an opening (at depth dep): outer frame, mullions, rails
  function rectFrame(fr, h, dep, cols, rails, t = 0.1) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    fq(Wf, fr, a, a + t, h.y0, h.y1, dep); fq(Wf, fr, b - t, b, h.y0, h.y1, dep);
    fq(Wf, fr, a + t, b - t, h.y0, h.y0 + t, dep); fq(Wf, fr, a + t, b - t, h.y1 - t, h.y1, dep);
    for (let i = 1; i < cols; i++) { const u = a + h.w * i / cols; fq(Wf, fr, u - 0.07, u + 0.07, h.y0 + t, h.y1 - t, dep - 0.005); }
    for (const y of rails) fq(Wf, fr, a + t, b - t, y - 0.045, y + 0.045, dep);
  }
  function archFrame(fr, h, dep, cols, rails, t = 0.1) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2, r = h.w / 2, s = h.seg || 8;
    fq(Wf, fr, a, a + t, h.y0, h.y1, dep); fq(Wf, fr, b - t, b, h.y0, h.y1, dep);
    fq(Wf, fr, a + t, b - t, h.y0, h.y0 + t, dep);
    fq(Wf, fr, a + t, b - t, h.y1 - 0.06, h.y1 + 0.06, dep);
    for (const y of rails) fq(Wf, fr, a + t, b - t, y - 0.045, y + 0.045, dep);
    for (let i = 1; i < cols; i++) {
      const u = a + h.w * i / cols, top = h.y1 + Math.sqrt(Math.max(0, r * r - (u - h.u) ** 2)) - t * 0.6;
      fq(Wf, fr, u - 0.065, u + 0.065, h.y0 + t, top, dep - 0.005);
    }
    flat(Wf, fr, [...arc(h.u, h.y1, r, s), ...arc(h.u, h.y1, r - t, s).reverse()], dep);
  }
  // edges of a ring walked with the outside on the right; cs/ce: convex corner at the start/end
  function edgesOf(R, inside = []) {
    const N = R.length;
    const E = R.map((a, i) => {
      const b = R[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]];
      return { i, a, b, L, d, n, fr: frame(a[0], a[1], n[0], n[1]) };
    });
    E.forEach((e, i) => { const p = E[(i - 1 + N) % N]; e.cs = p.d[0] * e.d[1] - p.d[1] * e.d[0] < -0.5 && !inside.includes(i); });
    E.forEach((e, i) => { e.ce = E[(i + 1) % N].cs; });
    return E;
  }
  // a band along an edge (z outward 0..pr), carried round convex corners, with gaps
  function band(e, y0, y1, pr, M, gaps = []) {
    const { fr, L, ce } = e;
    let segs = [[0, ce ? L + pr : L]];
    for (const [a, b] of gaps) segs = segs.flatMap(([s, t]) => (b <= s || a >= t) ? [[s, t]] : [[s, a], [b, t]].filter(([p, q]) => q - p > 0.04));
    for (const [s, t] of segs) wb(M, fr, s, t, y0, y1, 0, pr, 'ftb' + (s > 0.001 ? 'l' : '') + (t < L - 0.001 || ce ? 'r' : ''));
  }
  // a sloped strip round a ring between (offset o0, height y0) and (offset o1, height y1): coves, chamfers
  function skirt(M, E, R, o0, y0, o1, y1) {
    const A = kit.offset(R, o0), B = kit.offset(R, o1), N = R.length;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, n = E[i].n;
      quad(M, [A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[i][0], y1, B[i][1]], [n[0] * (y1 - y0), -(o1 - o0), n[1] * (y1 - y0)]);
    }
  }
  // a base course along the offset ring RO (off metres out from ring R), with openings and door gaps per edge
  function plinth(E, R, off, y0, y1, M, opts, D) {
    const RO = kit.offset(R, off), N = R.length;
    E.forEach((e, i) => {
      const o = opts(e); if (!o) return;
      const a = RO[i], b = RO[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const fr = frame(a[0], a[1], e.n[0], e.n[1]);
      const sh = (a[0] - e.a[0]) * e.d[0] + (a[1] - e.a[1]) * e.d[1];
      let pieces = [[0, L]];
      for (const [g0, g1] of (o.gaps || []).map(([p, q]) => [p - sh, q - sh])) {
        pieces = pieces.flatMap(([s, t]) => (g1 <= s || g0 >= t) ? [[s, t]] : [[s, g0], [g1, t]].filter(([p, q]) => q - p > 0.05));
        for (const u of [g0, g1]) quad(M, fr.P(u, y0), fr.P(u, y1), fr.P(u, y1, off), fr.P(u, y0, off), u === g0 ? fr.d : [-fr.d[0], 0, -fr.d[2]]);
      }
      for (const [s, t] of pieces) {
        const holes = (o.holes || []).map(h => ({ ...h, u: h.u - sh })).filter(h => h.u - h.w / 2 > s && h.u + h.w / 2 < t);
        wall(fr, s, t, y0, y1, holes, M, D);
        for (const h of holes) if (h.bars) { rectFrame(fr, h, D - 0.02, h.bars, [], 0.06); }
      }
    });
  }

  // ================================================================ THE GYM
  // ---------------------------------------------------------------- levels (m above the pad)
  const BT = 1.75, WT = 1.92;                          // red sandstone base, top of the stone water table
  const G0 = 2.05, G1 = 3.45;                          // ground-floor windows
  const LB0 = 3.45, LB1 = 3.68, SB0 = 4.95, SB1 = 5.12;  // lintel band, sill band
  const AW = 3.2, AS = 7.4;                            // arched windows: width, springing (top 9.0)
  const IB0 = 7.3, IB1 = 7.5;                          // impost band
  const FB0 = 9.36, FB1 = 9.5, FR1 = 10.3, EV = 11.0, OV = 0.78;   // band over the arches, frieze, cornice top, eave run
  const PP = 0.22, D = 0.25;                           // pier projection, window reveal depth
  const tanM = Math.tan(21 * Math.PI / 180), tanP = Math.tan(30 * Math.PI / 180);

  // ---------------------------------------------------------------- plan: OSM outline squared up, pavilions centred
  const X0 = -124.3, X1 = -77.35, ZN = -647.1, ZS = -615.65, XM = (X0 + X1) / 2, XE = -62.05, ZW = -629.1;
  const NP0 = XM - 7.1, NP1 = XM + 7.1, NPZ = -649.55, SP0 = XM - 7.9, SP1 = XM + 7.9, SPZ = -612.0;
  const GR = [[X0, ZS], [SP0, ZS], [SP0, SPZ], [SP1, SPZ], [SP1, ZS], [X1, ZS], [X1, ZW], [XE, ZW], [XE, ZN],
    [NP1, ZN], [NP1, NPZ], [NP0, NPZ], [NP0, ZN], [X0, ZN]];
  const GE = edgesOf(GR, [7, 8]);                      // the east wing's two outer corners meet the annex
  // centres of the arched bays per edge (u from the edge's left end seen from outside)
  const BAYS = {
    0: [3.3, 8.25, 13.2], 4: [2.375, 7.325, 12.275], 5: [3.3, 8.25], 6: [2.7, 7.65, 12.6],
    8: [3.3, 8.25, 13.2, 18.7, 23.65, 28.6], 12: [3.075, 8.025, 12.975], 13: [3.3, 8.25, 13.2, 18.15, 23.1, 28.05],
  };
  const SDOOR = 7.9;                                   // south doorway (pavilion front, edge 2)
  const NDOOR = { u: 2.15, w: 1.0, y0: 1.35 };         // north side door at the service stair (edge 12)
  const GROUPS = { 2: { us: [3.6, 7.9, 12.2], w: 3.3 }, 10: { us: [3.0, 7.1, 11.2], w: 3.2 } };
  const ROW2 = [SB1, 6.88], ROW3 = [7.3, 9.28], PB = [6.98, 7.18];   // pavilion middle and top rows, band between

  const baseHoles = {}, baseGaps = {};
  for (const e of GE) { baseHoles[e.i] = []; baseGaps[e.i] = []; }

  // ---------------------------------------------------------------- arcaded walls
  const spouts = [];
  for (const [k, us] of Object.entries(BAYS)) {
    const e = GE[+k], { fr, L } = e, holes = [], cut = [0];
    us.forEach((u, j) => {
      const door = +k === 12 && j === 0;
      if (door) {                                      // side door + narrower window in the first bay west of the pavilion
        const gw = { u: (NDOOR.u + NDOOR.w / 2 + 0.15 + u + AW / 2) / 2, w: u + AW / 2 - (NDOOR.u + NDOOR.w / 2 + 0.15), y0: G0, y1: G1 };
        holes.push(gw); rectFrame(fr, gw, D - 0.03, 2, [(G0 + G1) / 2]);
        holes.push({ u: NDOOR.u, w: NDOOR.w, y0: NDOOR.y0, y1: G1, D: 0.12, noGlass: true });
        wb(Wf, fr, NDOOR.u - 0.5, NDOOR.u + 0.5, NDOOR.y0, G1 - 0.02, -0.12, -0.12, 'f');      // cream-painted door
        fq(Gl, fr, NDOOR.u - 0.25, NDOOR.u + 0.25, 2.55, 3.15, 0.11);                          // its small window
        baseGaps[12].push([NDOOR.u - 0.5, NDOOR.u + 0.5]);
      } else {
        const gw = { u, w: AW, y0: G0, y1: G1 };
        holes.push(gw); rectFrame(fr, gw, D - 0.03, 3, [(G0 + G1) / 2]);
      }
      const ah = { u, w: AW, y0: SB1, y1: AS, arch: true };
      holes.push(ah); archFrame(fr, ah, D - 0.03, 3, [6.3]);
      ringPrism(Bv, fr, u, AS, AW / 2, AW / 2 + 0.36, 0.05);
      wb(Bv, fr, u - AW / 2 + 0.28, u + AW / 2 - 0.28, 3.88, 4.76, 0, 0.05, 'ftblr');           // raised spandrel panel
      if (!door) baseHoles[+k].push({ u, w: 1.5, y0: 0.42, y1: 1.32, bars: 2 });
      cut.push(u - AW / 2, u + AW / 2);
    });
    cut.push(e.ce ? L + PP : L);
    wall(fr, 0, L, 0, FB1, holes, Bf, D);
    // piers: everything between the windows stands forward, with a stone plinth and impost block
    for (let j = 0; j < cut.length; j += 2) {
      const a = cut[j], b = cut[j + 1]; if (b - a < 0.05) continue;
      const sl = j > 0 ? 'l' : '', sr = (j < cut.length - 2 || e.ce) ? 'r' : '', b2 = j === cut.length - 2 && e.ce ? b + 0.05 : b;
      wb(Bf, fr, a, b, WT, FB0, 0, PP, 'f' + sl + sr);
      wb(Cs, fr, a, b2, WT, WT + 0.32, 0, PP + 0.05, 'ft' + sl + sr);
      wb(Cs, fr, a, b2, IB0, IB1, 0, PP + 0.05, 'ftb' + sl + sr);
      if (j % 4 === 2 && b - a < 3) spouts.push([fr, (a + b) / 2]);
    }
  }
  // downspouts on alternate piers
  for (const [fr, u] of spouts) wb(Dk, fr, u - 0.07, u + 0.07, 0.05, FR1, PP, PP + 0.26, 'flr');   // (clear of the water table; painted metal: as glass they lit up at night)

  // ---------------------------------------------------------------- pavilions: grouped sashes in three rows
  for (const k of [2, 10]) {
    const e = GE[k], { fr, L } = e, { us, w } = GROUPS[k], holes = [];
    for (const u of us) {
      for (const [y0, y1, rail] of [[ROW2[0], ROW2[1], 6.0], [ROW3[0], ROW3[1], 8.3]]) {
        const h = { u, w, y0, y1 }; holes.push(h); rectFrame(fr, h, D - 0.03, 3, [rail]);
      }
      fbox(Cs, fr, u, ROW3[0] - 0.12, w + 0.2, 0.12, 0.11);
      if (k === 10 || u !== SDOOR) {
        if (k === 10) { const h = { u, w, y0: G0, y1: 3.4 }; holes.push(h); rectFrame(fr, h, D - 0.03, 3, [2.7]); }
        else for (const s of [-1, 1]) {               // south front: pairs of small arched windows beside the door
          const h = { u: u + s * 0.5, w: 0.62, y0: 2.12, y1: 3.0, arch: true, seg: 6 }; holes.push(h);
          archFrame(fr, h, D - 0.03, 1, [2.55], 0.06);
          ringPrism(Bv, fr, h.u, h.y1, 0.31, 0.5, 0.04, 0, 6);
        }
        if (k === 2) fbox(Cs, fr, u, 1.97, 1.95, 0.15, 0.12);
        baseHoles[k].push({ u, w: 1.6, y0: 0.42, y1: 1.32, bars: 2 });
      }
    }
    if (k === 2) holes.push({ u: SDOOR, w: 2.5, y0: 0.45, y1: 2.6, arch: true, D: 0.45, revealM: Cs });
    wall(fr, 0, L, 0, FB1, holes, Bf, D);
  }
  // plain pavilion returns, the east wing's east wall (mostly behind the annex)
  for (const k of [1, 3, 9, 11, 7]) wall(GE[k].fr, 0, GE[k].L, 0, FB1, [], Bf, D);
  // a stone band runs across the pavilions between the middle and top rows (a little below the arch springing)
  for (const k of [1, 2, 3, 9, 10, 11]) band(GE[k], PB[0], PB[1], 0.07, Cs);

  // ---------------------------------------------------------------- red rock-faced base, water table, stone bands
  plinth(GE, GR, 0.3, 0, BT, Rs, (e) => e.i === 7 ? null : { holes: baseHoles[e.i], gaps: e.i === 2 ? [[SDOOR - 1.25, SDOOR + 1.25]] : baseGaps[e.i] }, 0.22);
  for (const e of GE) {
    if (e.i === 7) continue;
    const gw = e.i === 2 ? [[SDOOR - 1.25, SDOOR + 1.25]] : e.i === 12 ? [[NDOOR.u - 0.5, NDOOR.u + 0.5]] : [];
    band(e, BT, BT + 0.09, 0.37, Cs, gw);
    band(e, BT + 0.09, WT, 0.29, Cs, gw);
    band(e, LB0, LB1, 0.07, Cs, e.i === 2 ? [[SDOOR - 2.1, SDOOR + 2.1]] : []);
    band(e, SB0, SB1, 0.09, Cs);
  }
  // band over the arches, brick frieze, corbel course and the cream cornice (bed mould, corona, cymatium)
  ext(Cs, GR, FB0, FB1, PP + 0.05);
  ext(Bf, GR, FB1, FR1, PP);
  for (const e of GE) {                                // brick dentils under the cornice
    if (e.i === 7) continue;
    const n = Math.floor((e.L - 0.5) / 0.46);
    for (let k = 0; k <= n; k++) { const u = (e.L - n * 0.46) / 2 + k * 0.46; wb(Bv, e.fr, u - 0.1, u + 0.1, 10.06, FR1, PP, PP + 0.13, 'fblr'); }
  }
  ext(Cr, GR, FR1, 10.37, 0.36);
  skirt(Cr, GE, GR, 0.36, 10.37, OV - 0.04, 10.62);   // the deep cove under the corona
  ext(Cr, GR, 10.62, 10.88, OV);
  ext(Cr, GR, 10.88, EV, OV + 0.06);

  // ---------------------------------------------------------------- south doorway: three stepped stone rings
  {
    const fr = GE[2].fr, u = SDOOR, ys = 2.6, Dd = 0.45;
    [[1.25, 1.5, 0.12], [1.5, 1.75, 0.24], [1.75, 2.0, 0.36]].forEach(([r0, r1, pr]) => {
      ringPrism(Cs, fr, u, ys, r0, r1, pr, 0, 10);
      for (const s of [-1, 1]) wb(Cs, fr, s < 0 ? u - r1 : u + r0, s < 0 ? u - r0 : u + r1, 0, ys, 0, pr, 'flr');
    });
    for (const s of [-1, 1]) wb(Cs, fr, s < 0 ? u - 2.1 : u + 1.2, s < 0 ? u - 1.2 : u + 2.1, ys - 0.22, ys, 0, 0.44, 'ftblr');   // imposts
    // glazed double doors in a wood frame, a dark sign board and a fanlight (the board's lettering is not modelled)
    const Wd = db('#6e4b2f'), put = { frame: Wd, leaf: Wd, pull: Bs };
    drawDoor({ w: 2.5, h: ys + 0.07 - 0.45, y0: 0.45, leaf: 2.3, wood: true }, u, Dd - 0.01, (role, u0, u1, y0, y1, d0, d1) => { if (role !== 'glass') wb(put[role], fr, u0, u1, y0, y1, -d1, -d0, 'ftblr'); });
    fq(db('#34312d'), fr, u - 1.08, u + 1.08, ys + 0.07, ys + 0.47, Dd - 0.035);
    fq(Wd, fr, u - 0.04, u + 0.04, ys + 0.47, ys + 1.2, Dd - 0.03);
    // three steps up to the door sill
    for (let k = 0; k < 3; k++) wb(Cs, fr, u - 1.6, u + 1.6, 0, 0.45 - 0.15 * k, -Dd, 0.75 + 0.35 * k, 'ftlr');
    kit.collideBox(u + GE[2].a[0], SPZ + 0.75, 3.2, 1.5, 0, 0.45);
  }

  // ---------------------------------------------------------------- pediments: brick tympanum, cream raking cornices
  function pediment(e) {
    const { fr, L } = e, h = L / 2, yr = (u) => EV + (u + OV) * tanP;   // roof line, left half
    face(Bf, fr, [[0, FR1], [L, FR1], [L, yr(0) - 0.25], [h, yr(h) - 0.25], [0, yr(0) - 0.25]], 0, fr.n);
    for (const s of [-1, 1]) {
      const ua = s < 0 ? -OV - 0.06 : L + OV + 0.06, ub = h, ta = EV - 0.06 * tanP + 0.06, tb = yr(h) + 0.06;
      const P = (u, y, z) => fr.P(u, y, -z), up = [0, 1, 0], out = fr.n, dn = [0, -1, 0], side = [s * fr.d[0], 0, s * fr.d[2]];
      const strip = (z0, z1, d0, d1, faces) => {      // prism under the rake: depth z0..z1 outward, d0..d1 below the line
        const A0 = P(ua, ta - d0, z1), B0 = P(ub, tb - d0, z1), A1 = P(ua, ta - d1, z1), B1 = P(ub, tb - d1, z1);
        if (faces.includes('t')) quad(Cr, P(ua, ta - d0, z0), P(ub, tb - d0, z0), B0, A0, up);
        if (faces.includes('f')) quad(Cr, A0, B0, B1, A1, out);
        if (faces.includes('b')) quad(Cr, A1, B1, P(ub, tb - d1, z0), P(ua, ta - d1, z0), dn);
        if (faces.includes('e')) quad(Cr, P(ua, ta - d0, z0), A0, A1, P(ua, ta - d1, z0), side);
      };
      strip(-0.4, 0.78, 0, 0.14, 'tfbe');              // cymatium lip
      strip(-0.4, 0.7, 0.14, 0.52, 'fbe');             // corona
      strip(0, 0.32, 0.52, 0.66, 'fbe');               // bed mould
    }
  }
  pediment(GE[2]); pediment(GE[10]);

  // ---------------------------------------------------------------- roofs: low hipped slate roof, pavilion gables
  {
    const xa = X0 - OV, xb = X1 + OV, za = ZN - OV, zb = ZS + OV, hd = (zb - za) / 2, RY = EV + hd * tanM, RZ = (za + zb) / 2;
    const r0 = xa + hd, r1 = xb - hd;
    const xw = XE + OV, zw = ZW + OV, whd = (zw - za) / 2, WY = EV + whd * tanM, WZ = (za + zw) / 2;
    const wj = xb - whd, we = xw - whd;              // wing ridge: from the main east hip to the wing's own hip
    const p = (x, y, z) => [x, y, z];
    poly3(Sl, [p(xa, EV, za), p(xw, EV, za), p(we, WY, WZ), p(wj, WY, WZ), p(r1, RY, RZ), p(r0, RY, RZ)], [0, 1, -tanM]);
    poly3(Sl, [p(xa, EV, zb), p(xb, EV, zb), p(r1, RY, RZ), p(r0, RY, RZ)], [0, 1, tanM]);
    poly3(Sl, [p(xa, EV, za), p(xa, EV, zb), p(r0, RY, RZ)], [-tanM, 1, 0]);
    poly3(Sl, [p(xb, EV, zb), p(xb, EV, zw), p(wj, WY, WZ), p(r1, RY, RZ)], [tanM, 1, 0]);
    poly3(Sl, [p(xb, EV, zw), p(xw, EV, zw), p(we, WY, WZ), p(wj, WY, WZ)], [0, 1, tanM]);
    poly3(Sl, [p(xw, EV, zw), p(xw, EV, za), p(we, WY, WZ)], [tanM, 1, 0]);
    // ridge and hip rolls
    const roll = (a, b) => beam(Fl, [a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], 0.22, 0.12);
    roll([r0, RY, RZ], [r1, RY, RZ]); roll([we, WY, WZ], [wj, WY, WZ]);
    roll([xa, EV, za], [r0, RY, RZ]); roll([xa, EV, zb], [r0, RY, RZ]); roll([xb, EV, zb], [r1, RY, RZ]);
    roll([xw, EV, za], [we, WY, WZ]); roll([xw, EV, zw], [we, WY, WZ]);
    // pavilion roofs: 30-degree gables behind the pediments, running back into the main slopes
    const gable = (x0, x1, zf, back) => {
      const xc = (x0 + x1) / 2, ex0 = x0 - OV, ex1 = x1 + OV, ry = EV + (xc - ex0) * tanP;
      for (const [ex, sg] of [[ex0, -1], [ex1, 1]]) quad(Sl, [ex, EV, zf], [ex, EV, back], [xc, ry, back], [xc, ry, zf], [sg * tanP, 1, 0]);
      beam(Fl, [xc, ry + 0.05, zf], [xc, ry + 0.05, back], 0.22, 0.12);
      return ry;
    };
    const ny = EV + (XM - (NP0 - OV)) * tanP, sy = EV + (XM - (SP0 - OV)) * tanP;
    gable(NP0, NP1, NPZ - 0.6, za + (ny - EV) / tanM);
    gable(SP0, SP1, SPZ + 0.6, zb - (sy - EV) / tanM);
  }
  // chimneys behind the north pediment: a tall one at its west end with a corbelled cap, a short one at the east end
  for (const [x, z, w, dz, top] of [[NP0 + 1.6, ZN + 1.6, 1.75, 1.5, 18.6], [NP1 - 1.45, ZN + 1.5, 1.25, 1.1, 14.6]]) {
    bx(Bf, x - w / 2, x + w / 2, 11.3, top, z - dz / 2, z + dz / 2);
    bx(Bv, x - w / 2 - 0.08, x + w / 2 + 0.08, top, top + 0.14, z - dz / 2 - 0.08, z + dz / 2 + 0.08);
    bx(Bf, x - w / 2 - 0.16, x + w / 2 + 0.16, top + 0.14, top + 0.42, z - dz / 2 - 0.16, z + dz / 2 + 0.16);
    bx(Cs, x - w / 2 - 0.05, x + w / 2 + 0.05, top + 0.42, top + 0.52, z - dz / 2 - 0.05, z + dz / 2 + 0.05);
    bx(Dk, x - w / 2 + 0.2, x + w / 2 - 0.2, top + 0.52, top + 0.53, z - dz / 2 + 0.2, z + dz / 2 - 0.2);
  }

  // ---------------------------------------------------------------- galvanised service stair to the north side door
  {
    const fr = GE[12].fr, u0 = 0.08, uL = NDOOR.u - 0.62, yL = NDOOR.y0, n = 6, run = (uL - u0) / n, ze = 0.35, zo = 1.35;
    for (let k = 1; k < n; k++) { const y = yL * k / n; wb(Mt, fr, u0 + run * (k - 1) - 0.03, u0 + run * k + 0.02, y - 0.07, y, ze, zo, 'ftblr'); }   // open treads
    wb(Mt, fr, uL, NDOOR.u + 0.62, yL - 0.06, yL, 0.3, zo, 'ftblr');                                   // landing
    for (const z of [ze, zo]) {
      beam(Mt, fr.P(u0, 0.11, -z), fr.P(uL, yL, -z), 0.05, 0.22, [0, 1, 0]);                             // stringers
      beam(Mt, fr.P(u0, 0.95, -z), fr.P(uL, yL + 0.95, -z), 0.05, 0.05);                                // handrails
    }
    beam(Mt, fr.P(uL, yL + 0.95, -zo), fr.P(NDOOR.u + 0.62, yL + 0.95, -zo), 0.05, 0.05);
    beam(Mt, fr.P(NDOOR.u + 0.62, yL + 0.95, -zo), fr.P(NDOOR.u + 0.62, yL + 0.95, -0.3), 0.05, 0.05);
    for (const [u, y, z] of [[u0, 0, ze], [u0, 0, zo], [uL, yL, zo], [NDOOR.u + 0.62, yL, zo]]) {
      const c = fr.P(u, 0, -z); bx(Mt, c[0] - 0.03, c[0] + 0.03, 0, y + 0.97, c[2] - 0.03, c[2] + 0.03);
    }
    const c = fr.P((u0 + NDOOR.u + 0.62) / 2, 0, -(ze + zo) / 2);
    kit.collideBox(c[0], c[2], NDOOR.u + 0.62 - u0, zo - ze + 0.2, 0, 1.4);
  }

  // ================================================================ THE ANNEX
  const ABT = 2.3, AE = 7.4, AEX = 6.0;                // pale stone base, eave, eave of the lower north extension
  const AR = [[-62.05, -616.15], [-45.6, -616.15], [-45.6, -614.55], [-36.6, -614.55], [-36.6, -616.15], [-16.9, -616.15],
    [-16.9, -651.9], [-16.9, -663.55], [-33.35, -663.55], [-33.35, -651.9], [-62.05, -651.9]];
  const AEd = edgesOf(AR);
  const AW1 = { w: 2.0, y0: 2.36, ys: 4.4 }, AW2 = { w: 1.8, y0: 2.36, ys: 3.9 };
  const AWIN = { 0: [4.9, 9.5], 4: [6.95, 11.55, 16.15], 5: [0, 1, 2, 3, 4, 5, 6].map(k => 4.075 + 4.6 * k), 6: [3.4, 8.2],
    7: [3.6, 8.2, 12.8], 8: [3.4, 8.2], 9: [0, 1, 2, 3, 4, 5].map(k => 2.85 + 4.6 * k), 10: [2.4, 26.4, 31.2] };
  const ADOOR = { 0: 14.1, 4: 2.35 };
  const low = (i) => i >= 6 && i <= 8;
  for (const e of AEd) {
    const { fr, L, i } = e, top = (low(i) ? AEX : AE) - 0.3, holes = [], W = low(i) ? AW2 : AW1;
    for (const u of AWIN[i] || []) {
      const h = { u, w: W.w, y0: W.y0, y1: W.ys, arch: true, seg: 6 }; holes.push(h);
      archFrame(fr, h, D - 0.03, 2, [(W.y0 + W.ys) / 2], 0.07);
      ringPrism(Brv, fr, u, W.ys, W.w / 2, W.w / 2 + 0.3, 0.04, 0, 6);
    }
    if (ADOOR[i] !== undefined) {
      const u = ADOOR[i], ys = 3.9, r = 1.05, Dd = 0.3;
      holes.push({ u, w: 2 * r, y0: 0.12, y1: ys, arch: true, seg: 8, D: Dd, noGlass: true });
      flat(Gl, fr, [[u - r, 2.95], [u + r, 2.95], ...arc(u, ys, r, 8)], Dd);                               // fanlight
      fq(Dg, fr, u - r, u + r, 0.12, 2.95, Dd - 0.01);                                                     // sage-painted leaves
      for (const [a, b] of [[u - r, u - r + 0.1], [u + r - 0.1, u + r], [u - 0.05, u + 0.05]]) fq(db('#34312d'), fr, a, b, 0.12, 2.95, Dd - 0.02);
      fq(Dg, fr, u - r, u + r, 2.85, 3.0, Dd - 0.03);
      for (const s of [-1, 1]) for (const [y0, y1] of [[0.35, 1.35], [1.6, 2.7]]) wb(Dg, fr, u + s * 0.52 - 0.33, u + s * 0.52 + 0.33, y0, y1, -Dd + 0.01, -Dd + 0.05, 'ftblr');
      for (const s of [-1, 1]) wb(Bs, fr, u + s * 0.12 - 0.02, u + s * 0.12 + 0.02, 1.0, 1.45, -Dd + 0.05, -Dd + 0.1, 'ftblr');
      ringPrism(Brv, fr, u, ys, r, r + 0.3, 0.04, 0, 8);
    }
    if (i === 2) {                                     // pavilion front: big arched window under a parapet gable
      const h = { u: 4.5, w: 4.4, y0: AW1.y0, y1: 5.4, arch: true, seg: 10 }; holes.push(h);
      archFrame(fr, h, D - 0.03, 4, [3.9]);
      ringPrism(Brv, fr, 4.5, 5.4, 2.2, 2.55, 0.05, 0, 10);
      const G = [[0, 0.1], [L, 0.1], [L, 8.4], [8.4, 8.4], [5.1, 12.6], [3.9, 12.6], [0.6, 8.4], [0, 8.4]];
      wallPoly(fr, G, holes, Br, D);
      // the parapet's back face above the eave, its edges and a pale stone coping
      const T = 0.45, E2 = [[L, AE], [L, 8.4], [8.4, 8.4], [5.1, 12.6], [3.9, 12.6], [0.6, 8.4], [0, 8.4], [0, AE]];
      face(Br, fr, E2, T, [-fr.n[0], 0, -fr.n[2]]);
      for (let k = 0; k < E2.length - 1; k++) {
        const [a, b] = [E2[k], E2[k + 1]], nu = b[1] - a[1], ny = -(b[0] - a[0]);   // outward normal in (u, y)
        const hint = [fr.d[0] * nu, ny, fr.d[2] * nu];
        quad(Br, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], T), fr.P(a[0], a[1], T), hint);
        if (k > 0 && k < E2.length - 2) {              // coping on the shoulders, rakes and top
          const l = Math.hypot(nu, ny), ou = nu / l * 0.12, oy = ny / l * 0.12, A = [a[0] + ou, a[1] + oy], B = [b[0] + ou, b[1] + oy];
          quad(Ab, fr.P(A[0], A[1], -0.07), fr.P(B[0], B[1], -0.07), fr.P(B[0], B[1], T + 0.07), fr.P(A[0], A[1], T + 0.07), hint);
          quad(Ab, fr.P(a[0], a[1], -0.07), fr.P(b[0], b[1], -0.07), fr.P(B[0], B[1], -0.07), fr.P(A[0], A[1], -0.07), fr.n);
          quad(Ab, fr.P(a[0], a[1], T + 0.07), fr.P(b[0], b[1], T + 0.07), fr.P(B[0], B[1], T + 0.07), fr.P(A[0], A[1], T + 0.07), [-fr.n[0], 0, -fr.n[2]]);
        }
      }
    } else if (i === 10) {                             // west wall: only the parts beside the gym are exposed
      wall(fr, 0, 4.8, 0.1, top, holes.filter(h => h.u < 4.8), Br, D);
      wall(fr, 22.8, L, 0.1, top, holes.filter(h => h.u > 22.8), Br, D);
    } else wall(fr, 0, L, 0.1, top, holes, Br, D);
  }
  // the main block's north wall above the lower extension's roof
  { const fr = frame(-16.9, -651.9, 0, -1); wall(fr, 0, 16.45, 5.6, AE - 0.3, [], Br, D); }
  // pale stone base with a projecting cap (the windows sit on it), eave band and cornice
  plinth(AEd, AR, 0.08, 0, ABT, Ab, (e) => ({ gaps: ADOOR[e.i] !== undefined ? [[ADOOR[e.i] - 1.05, ADOOR[e.i] + 1.05]] : [] }), 0.2);
  for (const e of AEd) band(e, ABT - 0.12, ABT, 0.16, Ab, ADOOR[e.i] !== undefined ? [[ADOOR[e.i] - 1.35, ADOOR[e.i] + 1.35]] : []);
  const AM = [[-62.05, -616.15], [-16.9, -616.15], [-16.9, -651.9], [-62.05, -651.9]];
  const AX = [[-33.35, -651.9], [-16.9, -651.9], [-16.9, -663.55], [-33.35, -663.55]];
  for (const [R, ev] of [[AM, AE], [AX, AEX]]) {
    ext(Br, R, ev - 0.55, ev - 0.35, 0.1);
    ext(Ab, R, ev - 0.35, ev - 0.15, 0.33);
    ext(Ab, R, ev - 0.15, ev, 0.45);
  }
  for (const k of [1, 2, 3]) {                         // the pavilion carries the eave band round, clear of the window
    const g = k === 2 ? [[4.5 - 2.62, 4.5 + 2.62]] : [];
    band(AEd[k], AE - 0.55, AE - 0.35, 0.1, Br, g);
    band(AEd[k], AE - 0.35, AE, 0.33, Ab, g);
  }

  // ---------------------------------------------------------------- annex roofs: red clay tile, hipped
  {
    const xa = -62.05 - 0.45, xb = -16.9 + 0.45, za = -651.9 - 0.45, zb = -616.15 + 0.45, RY = 15.9, RZ = (za + zb) / 2;
    const tS = (RY - AE) / ((zb - za) / 2), ER = 11, r0 = xa + ER, r1 = xb - ER, tE = (RY - AE) / ER;
    const p = (x, y, z) => [x, y, z];
    poly3(Tl, [p(xa, AE, zb), p(xb, AE, zb), p(r1, RY, RZ), p(r0, RY, RZ)], [0, 1, tS]);
    poly3(Tl, [p(xa, AE, za), p(xb, AE, za), p(r1, RY, RZ), p(r0, RY, RZ)], [0, 1, -tS]);
    poly3(Tl, [p(xa, AE, za), p(xa, AE, zb), p(r0, RY, RZ)], [-tE, 1, 0]);
    poly3(Tl, [p(xb, AE, za), p(xb, AE, zb), p(r1, RY, RZ)], [tE, 1, 0]);
    const roll = (a, b) => beam(TlR, [a[0], a[1] + 0.08, a[2]], [b[0], b[1] + 0.08, b[2]], 0.3, 0.2);
    roll([r0, RY, RZ], [r1, RY, RZ]);
    for (const [x, z, rx] of [[xa, za, r0], [xa, zb, r0], [xb, za, r1], [xb, zb, r1]]) roll([x, AE, z], [rx, RY, RZ]);
    // tile courses: a slight lip every 0.42 m up the long slopes
    for (let y = AE + 0.36; y < RY - 0.2; y += 0.36) {
      const f = (y - AE) / (RY - AE), x0 = xa + ER * f, x1 = xb - ER * f;
      for (const s of [-1, 1]) {
        const z = s > 0 ? zb - (y - AE) / tS : za + (y - AE) / tS;
        quad(TlR, [x0, y, z], [x1, y, z], [x1, y + 0.05, z + s * 0.04], [x0, y + 0.05, z + s * 0.04], [0, -0.3, s]);
      }
    }
    // the lower north extension
    const ea = -33.35 - 0.4, eb = -16.9 + 0.4, fa = -663.55 - 0.4, fbz = -651.9 + 0.4, ehd = (fbz - fa) / 2, EY = AEX + ehd * Math.tan(25 * Math.PI / 180), EZ = (fa + fbz) / 2;
    poly3(Tl, [p(ea, AEX, fa), p(eb, AEX, fa), p(eb - ehd, EY, EZ), p(ea + ehd, EY, EZ)], [0, 1, -1]);
    poly3(Tl, [p(ea, AEX, fbz), p(eb, AEX, fbz), p(eb - ehd, EY, EZ), p(ea + ehd, EY, EZ)], [0, 1, 1]);
    poly3(Tl, [p(ea, AEX, fa), p(ea, AEX, fbz), p(ea + ehd, EY, EZ)], [-1, 1, 0]);
    poly3(Tl, [p(eb, AEX, fa), p(eb, AEX, fbz), p(eb - ehd, EY, EZ)], [1, 1, 0]);
    roll([ea + ehd, EY, EZ], [eb - ehd, EY, EZ]);
    // pavilion roof behind the parapet gable, running back into the main slope
    const px0 = -45.6 - 0.1, px1 = -36.6 + 0.1, pc = -41.1, py = 12.0, pf = -614.55 - 0.45, pbk = zb - (py - AE) / tS;
    for (const [ex, sg] of [[px0, -1], [px1, 1]]) quad(Tl, [ex, AE, pf], [ex, AE, pbk], [pc, py, pbk], [pc, py, pf], [sg, 1, 0]);
    roll([pc, py, pf], [pc, py, pbk]);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  kit.collidePoly(GR, 16);
  kit.collidePoly(AR, 15.9);
  const brick = kit.material({ color: '#f2f2f2', kind: 0, top: '#dcd8d0', y0: 3, y1: 12, vertexColors: true });
  const stone = kit.material({ color: '#ffffff', kind: 1, vertexColors: true });
  const smooth = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const roof = kit.material({ color: '#ffffff', kind: 6, vertexColors: true, rough: 0.7 });
  const fin = (M, hex) => {
    const out = M.g.slice();
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); out.push(g); }
    for (const g of out) { if (!g.attributes.normal) g.computeVertexNormals(); if (hex) kit.tint(g, hex); }
    return out;
  };
  const all = (map) => [...map].flatMap(([hex, M]) => fin(M, hex));
  const group = new THREE.Group();
  group.add(kit.merge(all(BK), brick), kit.merge(all(ST), stone), kit.merge(all(DR), smooth), kit.merge(fin(Gl), glass), kit.merge(all(RF), roof));
  return { object: group };
}
