// Thomas M. Siebel Center for Computer Science (Bohlin Cywinski Jackson, design architect; opened 2004), at Goodwin
// Avenue on the engineering campus. An L/U-plan building with two faces:
//  - Street faces (Springfield Ave to the south, Goodwin Ave to the east, the west side and the north ends): a light
//    precast ground storey with big three-light windows, a water table and a projecting belt course; two storeys
//    of red-brown brick with punched windows set in deep reveals (stone sills and flat stone lintels, light
//    aluminium frames, mullion and transom), paired between projecting brick pilasters; a stone cornice band; a
//    recessed top-floor glass ribbon; and a low hipped standing-seam metal roof with a deep eave, a dark fascia and
//    steel outrigger brackets. Entrances get stone portals, steel canopies and a limestone-framed window column
//    above; the Goodwin entrance is a projecting limestone bay; the Springfield/Goodwin corner is a glazed chamfer.
//  - The inner courtyard (open to the north, toward NCSA), modelled from photos: crystalline glass curtain walls
//    with light grey deep mullions, spandrel bands and horizontal sunshade shelves over a ground-floor colonnade;
//    a tall cylindrical drum, set back so that it rises out of the courtyard face from the third-floor line, clad in
//    weathered verdigris teal panels (darker and brownish streaks) with horizontal bands and a few slot windows,
//    standing well above the roof;
//    faceted (sawtooth) glass bays framed by limestone returns, set back on the terrace of a red-brick plinth, with
//    an outdoor stair (brick stringer wall, stone coping, steel railing) climbing along the plinth and a taller
//    brick block at the stair head; a galvanised-steel I-beam pergola leading to the courtyard entrance;
//    and two limestone towers with glass lanterns and flared "hat" roofs.
// Street faces were not photographed: they continue the language described above. Only the courtyard is photo-based.
export const meta = {
  name: 'Siebel Center for Computer Science',
  osm: ['w138519998'],
  flyover: { r: 88, h: 32, y: 11, a0: Math.PI - 0.8, center: [208, -742] },
};

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  const fp = kit.footprint('w138519998');
  const group = new THREE.Group();
  if (!fp) return { object: group };
  const R = fp.outer, N = R.length;

  // ---------------------------------------------------------------- levels (m)
  const BASE1 = 4.4, F3 = 8.5, F4 = 12.6, EAVE = 16.3, SLAB = 16.8, OV = 1.35, REV = 0.25;
  const BELT0 = 4.22, BELT1 = 4.68, COR0 = 12.42, COR1 = 12.92;

  // ---------------------------------------------------------------- palette (vertex colours; bucket materials are white)
  const C = {
    brick: '#683a2e', brickP: '#6f3e30',                       // wall brick / courtyard plinth brick
    pre: '#cdc6b6', preD: '#b3ac9d', lime: '#d8d1c1', cope: '#ddd7ca',
    glass: '#1d262b', cw: '#688091', teal: '#7cad9f', tealB: '#5b8279', tealD: '#4e7a72', tealR: '#76674b', tealC: '#577c74', slot: '#172024',
    roof: '#596067', seam: '#6c737a', fascia: '#4a5056', soffit: '#7d8388',
    alu: '#c2c7ca', doorf: '#7a6a52', span: '#b4babd', galv: '#a3aaae', bronze: '#3c3a35', rail: '#c8cccd',
  };
  const rgbC = new Map();
  const rgb = (h) => { let v = rgbC.get(h); if (!v) { const c = new THREE.Color(h); v = [c.r, c.g, c.b]; rgbC.set(h, v); } return v; };

  // ---------------------------------------------------------------- buckets: raw triangles (+colour) and geometries
  const mk = () => ({ t: [], c: [], g: [] });
  const Bk = mk(), St = mk(), Gl = mk(), Mt = mk();   // brick, stone/precast, glass, metal (roof, mullions, steel)
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, col) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    const k = rgb(col); M.c.push(...k, ...k, ...k);
  }
  const quad = (M, a, b, c, d, hint, col) => { tri(M, a, b, c, hint, col); tri(M, a, c, d, hint, col); };
  const geo = (M, g, col) => M.g.push(kit.tint(g, col));
  // a box from p to q with cross-section a (sideways) x b (along up)
  function beam(M, p, q, a, b, col, up = [0, 1, 0]) {
    const Pp = new V3(...p), Q = new V3(...q), L = Pp.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(Pp, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); geo(M, g, col);
  }
  // steel I-beam from p to q: web + two flanges
  function ibeam(M, p, q, d, w, col) {
    const dir = new V3(...sub(q, p)).normalize(), upv = new V3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
    const off = (s) => [upv.x * s, upv.y * s, upv.z * s], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    beam(M, p, q, 0.05, d - 0.06, col, upv.toArray());
    for (const s of [-1, 1]) { const o = off(s * (d / 2 - 0.025)); beam(M, add(p, o), add(q, o), w, 0.05, col, upv.toArray()); }
  }
  // round bar between two 3D points (open cylinder)
  const UP = new V3(0, 1, 0);
  function rod(M, p0, p1, r, col, seg = 6) {
    const a = new V3(...p0), b = new V3(...p1), d = b.clone().sub(a), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); geo(M, g, col);
  }

  // ---------------------------------------------------------------- edge frames (u along the edge, o outward, y up)
  let A2 = 0; for (let i = 0; i < N; i++) { const a = R[i], b = R[(i + 1) % N]; A2 += a[0] * b[1] - b[0] * a[1]; }
  const sg = A2 > 0 ? 1 : -1;
  const seg = (a, b, i = -1) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, b, L, t, n: [t[1] * sg, -t[0] * sg], ry: Math.atan2(-t[1], t[0]), i };
  };
  const edge = (i) => seg(R[i], R[(i + 1) % N], i);
  const vtx = (x, z) => { let bi = 0, bd = 1e9; R.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const E = (x, z) => edge(vtx(x, z));
  const P = (e, u, y, o) => [e.a[0] + e.t[0] * u + e.n[0] * o, y, e.a[1] + e.t[1] * u + e.n[1] * o];
  const at = (e, u, o) => [e.a[0] + e.t[0] * u + e.n[0] * o, e.a[1] + e.t[1] * u + e.n[1] * o];
  const N3 = (e) => [e.n[0], 0, e.n[1]], T3 = (e) => [e.t[0], 0, e.t[1]];
  // flat quad in the plane o, facing outward
  const fq = (M, e, u0, u1, y0, y1, o, col) => { if (u1 - u0 > 1e-3 && y1 - y0 > 1e-3) quad(M, P(e, u0, y0, o), P(e, u1, y0, o), P(e, u1, y1, o), P(e, u0, y1, o), N3(e), col); };
  // box in an edge frame with chosen faces: f front (o1), k back (o0), t top, d bottom, l (u0 end), r (u1 end)
  function eb(M, e, u0, u1, y0, y1, o0, o1, col, faces = 'ftdlr') {
    if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3 || o1 - o0 < 1e-3) return;
    const p = (u, y, o) => P(e, u, y, o), n = N3(e), t = T3(e);
    for (const f of faces) {
      if (f === 'f') quad(M, p(u0, y0, o1), p(u1, y0, o1), p(u1, y1, o1), p(u0, y1, o1), n, col);
      else if (f === 'k') quad(M, p(u0, y0, o0), p(u1, y0, o0), p(u1, y1, o0), p(u0, y1, o0), [-n[0], 0, -n[2]], col);
      else if (f === 't') quad(M, p(u0, y1, o0), p(u1, y1, o0), p(u1, y1, o1), p(u0, y1, o1), [0, 1, 0], col);
      else if (f === 'd') quad(M, p(u0, y0, o0), p(u1, y0, o0), p(u1, y0, o1), p(u0, y0, o1), [0, -1, 0], col);
      else if (f === 'l') quad(M, p(u0, y0, o0), p(u0, y0, o1), p(u0, y1, o1), p(u0, y1, o0), [-t[0], 0, -t[2]], col);
      else if (f === 'r') quad(M, p(u1, y0, o0), p(u1, y0, o1), p(u1, y1, o1), p(u1, y1, o0), t, col);
    }
  }

  // ---------------------------------------------------------------- glass core: one pane per edge, REV behind the face
  const IN = kit.offset(R, -REV);
  const coreCol = new Array(N).fill(C.glass);

  // ---------------------------------------------------------------- wall band with punched openings and reveals
  // holes: [{ a, b, ys: [[y0, y1], ...] }] sorted along u. Strips overlap their neighbours by a few mm (same colour,
  // coplanar) so no T-junction cracks open in the face.
  function openings(M, col, e, u0, u1, y0, y1, holes) {
    const ep = 0.006, t = T3(e), nt = [-t[0], 0, -t[2]];
    let prev = u0;
    for (const h of holes) {
      fq(M, e, prev, h.a, y0, y1, 0, col);
      let yy = y0;
      for (const [a0, a1] of h.ys) {
        fq(M, e, h.a - ep, h.b + ep, yy, a0 + (a0 > yy ? ep : 0), 0, col);
        quad(M, P(e, h.a, a0, 0), P(e, h.a, a1, 0), P(e, h.a, a1, -REV), P(e, h.a, a0, -REV), t, col);
        quad(M, P(e, h.b, a0, 0), P(e, h.b, a1, 0), P(e, h.b, a1, -REV), P(e, h.b, a0, -REV), nt, col);
        quad(M, P(e, h.a, a1, 0), P(e, h.b, a1, 0), P(e, h.b, a1, -REV), P(e, h.a, a1, -REV), [0, -1, 0], col);
        yy = a1;
      }
      fq(M, e, h.a - ep, h.b + ep, yy - ep, y1, 0, col);
      prev = h.b;
    }
    fq(M, e, prev, u1, y0, y1, 0, col);
  }
  // light aluminium window frame on the glass: border, mullions (lights) and an optional transom
  function frame(e, a, b, y0, y1, lights, tr) {
    const o = -REV + 0.03, f = 0.065;
    fq(Mt, e, a, a + f, y0, y1, o, C.alu); fq(Mt, e, b - f, b, y0, y1, o, C.alu);
    fq(Mt, e, a + f, b - f, y0, y0 + f, o, C.alu); fq(Mt, e, a + f, b - f, y1 - f, y1, o, C.alu);
    for (let k = 1; k < lights; k++) { const u = a + (b - a) * k / lights; fq(Mt, e, u - 0.03, u + 0.03, y0 + f, y1 - f, o + 0.004, C.alu); }
    if (tr) fq(Mt, e, a + f, b - f, tr - 0.03, tr + 0.03, o + 0.008, C.alu);
  }

  // ---------------------------------------------------------------- street facade
  const BAY = 3.8;
  const outriggers = [];
  function plain(e, u0 = 0, u1 = e.L, opt = {}) {
    eb(St, e, u0 - 0.07, u1 + 0.07, 0, 0.6, -0.02, 0.07, C.preD, 'ftlr');
    fq(St, e, u0, u1, 0.55, BELT0, 0, C.pre);
    eb(St, e, u0 - 0.15, u1 + 0.15, BELT0, BELT1, -0.05, 0.15, C.pre, 'ftdlr');
    fq(Bk, e, u0, u1, BELT1, COR0, 0, opt.brick || C.brick);
    eb(St, e, u0 - 0.2, u1 + 0.2, COR0, COR1, -REV, 0.2, C.pre, 'ftdlr');
    if (u1 - u0 > 1.2) for (const u of [u0, u1]) eb(Mt, e, Math.max(u0, u - 0.12), Math.min(u1, u + 0.12), COR1, EAVE, -REV, -REV + 0.12, C.alu, 'flr');
  }
  function street(e, { u0 = 0, u1 = e.L, doors = [], pil = true, brick = C.brick } = {}) {
    const L = u1 - u0;
    if (L < 3.2) return plain(e, u0, u1, { brick });
    const n = Math.max(1, Math.round(L / BAY)), cw = L / n;
    const cols = Array.from({ length: n }, (_, k) => u0 + (k + 0.5) * cw);
    const isDoor = cols.map((u, k) => doors.some(d => Math.min(n - 1, Math.max(0, Math.floor((d - u0) / cw))) === k));
    // ground storey: precast, big three-light windows or an entrance
    const GW = Math.min(2.2, cw - 1.1);
    const gh = cols.map((u, k) => isDoor[k] ? { a: u - 1.3, b: u + 1.3, ys: [[0, 3.25]], door: true } : { a: u - GW / 2, b: u + GW / 2, ys: [[0.85, 3.55]] });
    openings(St, C.pre, e, u0, u1, 0, BELT0, gh);
    let w0 = u0 - 0.07;
    for (const h of gh) {
      if (h.door) { eb(St, e, w0, h.a - 0.5, 0, 0.6, -0.02, 0.07, C.preD, 'ftlr'); w0 = h.b + 0.5; entrance(e, h); continue; }
      const [a0, a1] = h.ys[0];
      eb(St, e, h.a - 0.1, h.b + 0.1, a0 - 0.14, a0, -REV, 0.1, C.preD, 'ftd');
      frame(e, h.a, h.b, a0, a1, 3, a1 - 0.7);
    }
    eb(St, e, w0, u1 + 0.07, 0, 0.6, -0.02, 0.07, C.preD, 'ftlr');
    eb(St, e, u0 - 0.15, u1 + 0.15, BELT0, BELT1, -0.05, 0.15, C.pre, 'ftdlr');
    // two brick storeys: punched windows with stone sills and lintels
    const ww = 1.45, W2 = [5.4, 7.85], W3 = [9.35, 11.8];
    const bh = cols.map(u => ({ a: u - ww / 2, b: u + ww / 2, ys: [W2, W3] }));
    openings(Bk, brick, e, u0, u1, BELT1, COR0, bh);
    for (const h of bh) for (const [a0, a1] of h.ys) {
      eb(St, e, h.a - 0.12, h.b + 0.12, a0 - 0.13, a0, -REV, 0.1, C.pre, 'ftd');
      eb(St, e, h.a - 0.1, h.b + 0.1, a1, a1 + 0.3, 0, 0.04, C.lime, 'fdlr');
      frame(e, h.a, h.b, a0, a1, 2, a1 - 0.62);
    }
    // over an entrance, the window column is framed by limestone strips up to the cornice (a frontispiece)
    cols.forEach((u, k) => { if (!isDoor[k]) return;
      for (const s of [-1, 1]) eb(St, e, u + s * (ww / 2 + 0.25) - 0.25, u + s * (ww / 2 + 0.25) + 0.25, BELT1, COR0, 0, 0.12, C.lime, 'flr');
    });
    // projecting brick pilasters between pairs of windows (and at the ends)
    if (pil) {
      const ks = [...Array(n + 1).keys()].filter(k => n <= 3 || k % 2 === 0 || k === n);
      for (const k of ks) {
        const u = u0 + k * cw, a = k === 0 ? u0 - 0.16 : u - 0.36, b = k === n ? u1 + 0.16 : u + 0.36;
        eb(Bk, e, a, b, BELT1, COR0, 0, 0.16, brick, 'flr');
        outriggers.push([e, Math.min(Math.max(u, u0 + 0.3), u1 - 0.3)]);
      }
    }
    eb(St, e, u0 - 0.06, u1 + 0.06, F3 - 0.05, F3 + 0.17, 0, 0.06, C.pre, 'ftdlr');     // string course
    eb(St, e, u0 - 0.2, u1 + 0.2, COR0, COR1, -REV, 0.2, C.pre, 'ftdlr');
    // recessed top-floor glass ribbon
    const nm = 2 * n;
    for (let k = 0; k <= nm; k++) {
      const u = u0 + k * L / nm, end = k === 0 || k === nm, w = end ? 0.14 : (k % 2 ? 0.04 : 0.07);
      eb(Mt, e, Math.max(u0, u - w), Math.min(u1, u + w), COR1, EAVE, -REV, -REV + (k % 2 ? 0.07 : 0.15), C.alu, 'flr');
    }
    eb(Mt, e, u0, u1, 14.6, 14.67, -REV, -REV + 0.06, C.alu, 'ftd');
  }
  // entrance in a street face: stone portal, bronze doors on the glass, steel canopy on tie rods
  function entrance(e, h) {
    const [, a1] = h.ys[0], u = (h.a + h.b) / 2, o = -REV + 0.03;
    eb(St, e, h.a - 0.5, h.a, 0, a1 + 0.6, 0, 0.32, C.lime, 'flrt');
    eb(St, e, h.b, h.b + 0.5, 0, a1 + 0.6, 0, 0.32, C.lime, 'flrt');
    eb(St, e, h.a, h.b, a1, a1 + 0.6, 0, 0.32, C.lime, 'fd');
    for (const d of [0, 0.25, 0.5, 0.75, 1]) { const x = h.a + 0.05 + d * (h.b - h.a - 0.1); fq(Mt, e, x - 0.05, x + 0.05, 0, a1, o, C.doorf); }
    fq(Mt, e, h.a, h.b, 2.45, 2.57, o + 0.005, C.doorf);
    fq(Mt, e, h.a, h.b, 0, 0.12, o + 0.005, C.doorf);
    for (const x of [h.a + 0.5, h.b - 0.5]) fq(Mt, e, x - 0.12, x + 0.12, 1.0, 1.12, o + 0.01, C.alu);   // push bars
    eb(Mt, e, u - 2.3, u + 2.3, a1 + 0.65, a1 + 0.85, 0.32, 2.5, C.fascia, 'ftdlr');
    for (const s of [-1, 1]) rod(Mt, P(e, u + s * 2.1, a1 + 0.85, 2.4), P(e, u + s * 2.1, a1 + 2.4, 0.05), 0.035, C.galv, 4);
    kit.collideBox(...at(e, u, 0.2), h.b - h.a + 1.1, 0.4, e.ry, 4);
  }

  // ---------------------------------------------------------------- courtyard curtain wall
  function curtain(e, { u0 = 0, u1 = e.L, y0 = 0, y1 = EAVE, fins = true, colonnade = false, mod = 1.55, glass = false } = {}) {
    if (e.i >= 0) coreCol[e.i] = C.cw;
    if (glass) fq(Gl, e, u0, u1, y0, y1, -REV, C.cw);
    const L = u1 - u0, nm = Math.max(1, Math.round(L / mod));
    for (let k = 0; k <= nm; k++) {
      const u = u0 + k * L / nm, end = k === 0 || k === nm, w = end ? 0.12 : 0.045;
      eb(Mt, e, Math.max(u0, u - w), Math.min(u1, u + w), y0, y1, -REV, end ? -REV + 0.12 : 0.06, C.alu, 'flr');
    }
    for (const F of [BASE1, F3, F4]) if (F > y0 + 0.5 && F < y1 - 0.5) eb(Mt, e, u0, u1, F - 0.62, F + 0.28, -REV, -REV + 0.1, C.span, 'ftd');
    for (const F of [0, BASE1, F3, F4]) { const y = F + 2.35; if (y > y0 + 0.3 && y < y1 - 0.3) eb(Mt, e, u0, u1, y - 0.03, y + 0.03, -REV, -REV + 0.07, C.alu, 'ftd'); }
    eb(Mt, e, u0, u1, y1 - 0.45, y1, -REV, -REV + 0.12, C.span, 'fd');
    if (y0 < 0.1) eb(Mt, e, u0, u1, 0, 0.32, -REV, -REV + 0.08, C.bronze, 'ft');
    if (fins) for (const F of [BASE1, F3, F4]) {
      const y = F + 3.15; if (y < y0 + 0.5 || y > y1 - 0.2) continue;
      eb(Mt, e, u0, u1, y, y + 0.06, 0.06, 0.95, C.alu, 'ftdlr');
      eb(Mt, e, u0, u1, y + 0.3, y + 0.34, 0.2, 0.8, C.alu, 'ftd');
      for (let k = 0; k <= nm; k += 2) { const u = Math.min(u1 - 0.05, Math.max(u0 + 0.05, u0 + k * L / nm)); eb(Mt, e, u - 0.03, u + 0.03, y - 0.25, y + 0.34, 0.06, 0.95, C.alu, 'flr'); }
    }
    if (colonnade) {
      eb(St, e, u0 - 0.2, u1 + 0.2, BASE1 - 0.28, BASE1 + 0.32, -0.05, 2.7, C.lime, 'ftdlr');
      const nc = Math.max(1, Math.round((L - 1.2) / 4.6));
      for (let k = 0; k <= nc; k++) {
        const [x, z] = at(e, u0 + 0.6 + k * (L - 1.2) / nc, 2.2);
        geo(St, kit.cyl(0.24, 0.24, BASE1 - 0.28, x, 0, z, 10, true), C.lime);
        geo(St, kit.cyl(0.36, 0.36, 0.14, x, 0, z, 10), C.preD);
        kit.collideCircle(x, z, 0.32, 4.5);
      }
    }
  }

  // ---------------------------------------------------------------- assign the street faces
  const STREET = [[241.4, -702.3], [182.8, -700.6], [161.8, -701.3], [161.6, -706.0], [147.9, -770.4],
    [166.3, -770.7], [166.4, -767.4], [174.9, -773.5], [177.7, -751.1], [244.0, -746.9], [249.6, -746.9], [249.6, -751.7],
    [253.0, -751.8], [251.1, -730.2], [251.0, -726.7], [253.4, -726.7], [253.7, -707.8], [245.1, -707.6]];
  for (const [x, z] of STREET) street(E(x, z));
  street(E(148.3, -705.6), { doors: [10.4, 45.0] });                     // west face
  street(E(205.5, -700.9), { doors: [5.7] });                            // main Springfield entrance, mid-facade
  for (const [x, z] of [[187.6, -726.9], [200.7, -732.2], [179.4, -750.7]]) plain(E(x, z));

  // ---------------------------------------------------------------- Goodwin entrance bay: limestone frame, tall glazed slot, door
  {
    const e = E(256.7, -736.0), u = e.L / 2;
    for (const [x, z] of [[253.1, -735.2], [257.8, -731.8]]) { const s = E(x, z); eb(St, s, 0, s.L, 0, EAVE + 1.0, -REV, 0, C.lime, 'f'); }
    openings(St, C.lime, e, 0, e.L, 0, EAVE + 1.0, [{ a: u - 1.25, b: u + 1.25, ys: [[0, 3.3], [4.0, EAVE - 0.6]] }]);
    coreCol[e.i] = C.cw;
    for (let k = 1; k < 3; k++) { const x = u - 1.25 + k * 2.5 / 3; eb(Mt, e, x - 0.04, x + 0.04, 4.0, EAVE - 0.6, -REV, -0.05, C.alu, 'flr'); }
    for (const y of [F3, F4]) eb(Mt, e, u - 1.25, u + 1.25, y - 0.5, y + 0.3, -REV, -REV + 0.1, C.span, 'ftd');
    for (const d of [-1.2, -0.6, 0, 0.6, 1.2]) fq(Mt, e, u + d - 0.05, u + d + 0.05, 0, 3.3, -REV + 0.03, C.doorf);
    fq(Mt, e, u - 1.25, u + 1.25, 2.5, 2.6, -REV + 0.035, C.doorf);
    eb(Mt, e, -0.6, e.L + 0.6, 3.65, 3.85, 0.05, 2.6, C.fascia, 'ftdlr');
    const ring = [at(e, -0.4, -3.9), at(e, e.L + 0.4, -3.9), at(e, e.L + 0.4, 0.45), at(e, -0.4, 0.45)];
    geo(Mt, kit.extrude(ring, EAVE + 1.0, EAVE + 1.45), C.fascia);
  }
  // ---------------------------------------------------------------- glazed corner entrance at Springfield & Goodwin
  {
    const e = E(244.8, -705.7);
    curtain(e, { fins: false });
    eb(Mt, e, -0.8, e.L + 0.8, 3.7, 3.92, 0, 2.6, C.fascia, 'ftdlr');
    for (const d of [1.2, 2.4, 3.6]) fq(Mt, e, d - 0.05, d + 0.05, 0, 3.0, -REV + 0.03, C.doorf);
  }

  // ---------------------------------------------------------------- courtyard: west-wing glass bay, inner faces of the south range
  curtain(E(182.3, -772.7));
  curtain(E(177.9, -726.8), { colonnade: true });
  curtain(E(187.5, -728.1), { colonnade: true });

  // ---------------------------------------------------------------- the drum: set back behind the courtyard face, it rises from the
  // third-floor line in weathered teal cladding, its front a couple of metres proud of the flat curtain wall and colonnade below
  {
    const e = E(201.6, -729.2);
    const cU = e.L / 2, RD = 7.4, cO = -RD + 2.6;
    curtain(e, { colonnade: true });
    const D = (th, r, y) => P(e, cU + r * Math.sin(th), y, cO + r * Math.cos(th));
    const dc = at(e, cU, cO);
    // the drum itself: a full cylinder from the top floor to well above the roof
    const DT = 23.6;
    { // weathered verdigris cladding in narrow vertical panels: a deep teal-green with darker streaks and a few
      // brownish ones (photo A, Commons photo). It sits in the satin metal bucket, so it never mirrors the sky and
      // stays dark after sunset (dusk photo).
      const NP = 96, hsl = {}, hslD = {};
      new THREE.Color(C.teal).getHSL(hsl); new THREE.Color(C.tealD).getHSL(hslD);
      for (let i = 0; i < NP; i++) {
        const a0 = i / NP * Math.PI * 2, a1 = (i + 1) / NP * Math.PI * 2, h = Math.sin(i * 12.9898) * 43758.5453, f = h - Math.floor(h);
        const g = Math.sin(i * 78.233) * 12543.17, f2 = g - Math.floor(g);
        const base = f2 < 0.24 ? hslD : hsl;
        const col = f2 > 0.93 ? C.tealR : '#' + new THREE.Color().setHSL(base.h + (f - 0.5) * 0.035, base.s * (0.85 + 0.25 * f), base.l * (0.86 + 0.22 * f)).getHexString();
        const p = (a, y) => [dc[0] + RD * Math.cos(a), y, dc[1] + RD * Math.sin(a)], am = (a0 + a1) / 2;
        quad(Mt, p(a0, F4), p(a1, F4), p(a1, DT), p(a0, DT), [Math.cos(am), 0, Math.sin(am)], col);
      }
    }
    geo(Mt, kit.cyl(RD + 0.12, RD + 0.12, 0.6, dc[0], F4 - 0.4, dc[1], 40), C.span);         // base ring (closed: its underside shows)
    for (const y of [14.1, 15.6, 17.1, 18.6, 20.1, 21.6, 23.0]) geo(Mt, kit.cyl(RD + 0.04, RD + 0.04, 0.07, dc[0], y, dc[1], 40, true), C.tealB);
    geo(Mt, kit.cyl(RD + 0.22, RD + 0.22, 0.55, dc[0], DT, dc[1], 40), C.tealC);
    geo(Mt, new THREE.CircleGeometry(RD + 0.02, 40).rotateX(-Math.PI / 2).translate(dc[0], DT + 0.6, dc[1]), C.roof);   // roof inside the coping
    // a few dark slot windows on the courtyard side
    for (const [th, y0, h] of [[-0.6, 15.6, 4.4], [-0.3, 17.6, 3.0], [0.1, 14.4, 2.6], [0.38, 16.6, 4.6], [0.68, 18.4, 2.8], [-1.05, 18.0, 2.6], [1.1, 19.6, 2.2]]) {
      const dth = 0.03, hint = [Math.sin(th) * e.t[0] + Math.cos(th) * e.n[0], 0, Math.sin(th) * e.t[1] + Math.cos(th) * e.n[1]];
      quad(Gl, D(th - dth, RD + 0.1, y0), D(th + dth, RD + 0.1, y0), D(th + dth, RD + 0.1, y0 + h), D(th - dth, RD + 0.1, y0 + h), hint, C.slot);
    }
  }

  // ---------------------------------------------------------------- wedge faces west of the plinth: brick plinth wall + curtain above
  for (const [x, z] of [[218.9, -734.4], [217.9, -740.3], [216.3, -740.1]]) {
    const e = E(x, z);
    curtain(e, { y0: 5.45 });
    eb(Bk, e, -0.1, e.L + 0.1, 0, 5.2, -0.1, 0.7, C.brickP, 'flr');
    eb(St, e, -0.2, e.L + 0.2, 5.2, 5.45, -0.1, 0.85, C.cope, 'ftdlr');
    kit.collideBox(...at(e, e.L / 2, 0.35), e.L + 0.2, 0.9, e.ry, 5.4);
  }

  // ---------------------------------------------------------------- north-west face of the wedge: plinth, stair, sawtooth bays, entrance, pergola
  const eA = E(214.5, -745.8);
  const TW = 7.3, UT = eA.L - TW + 1.4;           // the NE tower occupies the far end
  const PL = { u0: 0, u1: 12.6, o: 3.4, top: 5.2 }, ST = { o0: 3.4, o1: 5.0, foot: 2.6, head: 11.2 };
  {
    const e = eA;
    // plinth: a tall red-brick wall with a stone coping; its terrace carries the glass bays
    eb(Bk, e, PL.u0 - 0.1, PL.u1, 0, PL.top, -0.1, PL.o, C.brickP, 'fl');
    eb(St, e, PL.u0 - 0.2, PL.u1 + 0.1, PL.top, PL.top + 0.25, -0.1, PL.o + 0.12, C.cope, 'ftdl');
    // outdoor stair climbing NE along the plinth: brick stringer wall, stone coping and treads, steel railing
    const NS = 26, rise = PL.top / NS, run = (ST.head - ST.foot) / NS;
    for (let k = 0; k < NS; k++) {
      const ua = ST.foot + k * run, ub = ua + run, y = (k + 1) * rise;
      eb(St, e, ua, ub + 0.03, y - 0.05, y, ST.o0, ST.o1 - 0.2, C.cope, 'tl');
      eb(Bk, e, ua, ub, y - rise, y - 0.05, ST.o0, ST.o1 - 0.2, C.brickP, 'l');
    }
    {
      const o = ST.o1, q = (u, y) => P(e, u, y, o), n = N3(e);
      tri(Bk, q(ST.foot, 0), q(ST.head, 0), q(ST.head, PL.top), n, C.brickP);       // stringer wall (triangle)
      // sloping stone coping along the stringer
      const cA = P(e, ST.foot - 0.1, 0.05, ST.o1 - 0.22), cB = P(e, ST.head, PL.top + 0.25, ST.o1 - 0.22);
      beam(St, [cA[0], cA[1] + 0.12, cA[2]], [cB[0], cB[1], cB[2]], 0.34, 0.24, C.cope);
      eb(Bk, e, ST.head, PL.u1, 0, PL.top, ST.o0, ST.o1, C.brickP, 'f');      // landing block under the stair head
      eb(St, e, ST.head - 0.05, PL.u1 + 0.1, PL.top, PL.top + 0.25, ST.o0, ST.o1 + 0.05, C.cope, 'ftd');
      // railing: two sloping rails and posts on the coping, then level along the landing and the terrace edge
      const rp = (u, y, oo) => P(e, u, y, oo);
      const ro = ST.o1 - 0.2;
      rod(Mt, rp(ST.foot + 0.2, 1.05, ro), rp(ST.head, PL.top + 1.15, ro), 0.03, C.rail, 5);
      rod(Mt, rp(ST.foot + 0.2, 0.55, ro), rp(ST.head, PL.top + 0.65, ro), 0.02, C.rail, 4);
      rod(Mt, rp(ST.head, PL.top + 1.15, ro), rp(PL.u1, PL.top + 1.15, ro), 0.03, C.rail, 5);
      for (let k = 0; k <= 7; k++) { const u = ST.foot + 0.2 + k * (ST.head - ST.foot - 0.2) / 7, y = (u - ST.foot) / (ST.head - ST.foot) * PL.top + 0.15; rod(Mt, rp(u, y, ro), rp(u, y + 1.0, ro), 0.025, C.rail, 4); }
      rod(Mt, rp(PL.u0 - 0.1, PL.top + 1.1, PL.o - 0.12), rp(ST.head, PL.top + 1.1, PL.o - 0.12), 0.028, C.rail, 5);
      for (let u = PL.u0 + 0.4; u < ST.head; u += 1.6) rod(Mt, rp(u, PL.top + 0.25, PL.o - 0.12), rp(u, PL.top + 1.1, PL.o - 0.12), 0.022, C.rail, 4);
    }
    { const [cx, cz] = at(e, (PL.u0 + PL.u1) / 2, ST.o1 / 2); kit.collideBox(cx, cz, PL.u1 - PL.u0 + 0.2, ST.o1, e.ry, PL.top + 0.3); }
    // taller brick block at the head of the stair, with a dark service door
    const K0 = PL.u1, K1 = 15.6, KO = 5.6, KH = 7.6;
    eb(Bk, e, K0, K1, 0, KH, -0.1, KO, C.brickP, 'flr');
    eb(St, e, K0 - 0.1, K1 + 0.1, KH, KH + 0.3, -0.1, KO + 0.1, C.cope, 'ftdlr');
    fq(Gl, e, K0 + 0.35, K0 + 1.35, 0, 2.5, KO + 0.03, C.slot);
    kit.collideBox(...at(e, (K0 + K1) / 2, KO / 2), K1 - K0, KO, e.ry, KH);
    // courtyard entrance under the pergola: brick ground storey with a wide glazed door bay
    const DA = 16.4, DB = 19.7;
    openings(Bk, C.brickP, e, K1, UT, 0, 5.2, [{ a: DA, b: DB, ys: [[0, 3.6]] }]);
    for (const d of [0, 0.25, 0.5, 0.75, 1]) { const x = DA + 0.05 + d * (DB - DA - 0.1); fq(Mt, e, x - 0.05, x + 0.05, 0, 3.6, -REV + 0.03, C.doorf); }
    fq(Mt, e, DA, DB, 2.6, 2.72, -REV + 0.035, C.doorf);
    eb(St, e, K1, UT, 5.2, 5.45, -0.1, 0.3, C.cope, 'ftd');
    // faceted glass bays on the terrace: each kicks out at its north-east end, framed by limestone returns
    const NB = 3, bw = UT / NB, KOb = 1.6, RT = 0.6;
    for (let b = 0; b < NB; b++) {
      const ua = b * bw, ub = (b + 1) * bw - RT, y0 = b === 2 ? KH + 0.3 : PL.top + 0.25;
      const s = seg(at(e, ua, 0.05), at(e, ub, KOb));
      curtain(s, { y0, y1: EAVE + 0.2, glass: true, mod: 1.45, fins: b !== 1 });
      eb(St, e, ub, ub + RT, PL.top + 0.25, EAVE + 0.75, -0.1, KOb + 0.3, C.lime, 'flrt');            // limestone return
      eb(St, e, ua, ub, EAVE + 0.2, EAVE + 0.75, -0.1, 0.05, C.lime, 'f');
      const capT = (y0c, y1c, col) => { const r = [at(e, ua - 0.05, 0.05), at(e, ub, KOb + 0.12), at(e, ub, -0.1)]; geo(St, kit.extrude(r, y0c, y1c), col); };
      capT(EAVE + 0.2, EAVE + 0.75, C.lime);
      capT(y0 - 0.2, y0, C.cope);
    }
    // galvanised-steel pergola: columns, two girders out from the facade, crossing beams on top
    const PU0 = K1 + 0.4, PU1 = UT - 0.5, PO1 = 12.5, PH = 4.7;
    for (const u of [PU0, PU1]) for (const o of [5.0, 8.8, 12.2]) {
      const [x, z] = at(e, u, o);
      geo(Mt, kit.box(0.3, PH - 0.35, 0.3, x, 0, z, e.ry), C.galv);
      geo(St, kit.box(0.6, 0.25, 0.6, x, 0, z, e.ry), C.preD);
      kit.collideCircle(x, z, 0.3, PH);
    }
    for (const u of [PU0, PU1]) ibeam(Mt, P(e, u, PH, 0.2), P(e, u, PH, PO1 + 0.6), 0.6, 0.3, C.galv);
    for (let o = 1.4; o <= PO1; o += 1.85) ibeam(Mt, P(e, PU0 - 0.9, PH + 0.48, o), P(e, PU1 + 0.9, PH + 0.48, o), 0.36, 0.18, C.galv);
    ibeam(Mt, P(e, PU0 - 0.6, PH + 0.9, 2.6), P(e, PU1 + 0.6, PH + 0.9, PO1), 0.4, 0.2, C.galv);
    ibeam(Mt, P(e, PU1 + 0.6, PH + 0.9, 2.6), P(e, PU0 - 0.6, PH + 0.9, PO1), 0.4, 0.2, C.galv);
  }
  // the rest of the wedge tip's north-east face is street brick
  street(E(238.0, -758.5), { u0: TW - 1.4 });

  // ---------------------------------------------------------------- limestone towers with glass lanterns and hat roofs
  function tower(cx, cz, w, d, ry, h, slots) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const Pl = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    geo(St, kit.box(w, h, d, cx, 0, cz, ry), C.lime);
    for (const y of [BELT0, COR0]) geo(St, kit.box(w + 0.24, 0.42, d + 0.24, cx, y, cz, ry), C.cope);
    geo(St, kit.box(w + 0.3, 0.4, d + 0.3, cx, h - 0.4, cz, ry), C.cope);
    geo(Gl, kit.box(w - 0.6, 2.6, d - 0.6, cx, h, cz, ry), C.cw);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = Pl(sx * (w / 2 - 0.28), sz * (d / 2 - 0.28)); geo(St, kit.box(0.56, 2.6, 0.56, x, h, z, ry), C.lime); }
    for (const sz of [-1, 1]) for (const f of [-0.25, 0, 0.25]) { const [x, z] = Pl(f * w, sz * (d / 2 - 0.3)); geo(Mt, kit.box(0.08, 2.6, 0.08, x, h, z, ry), C.alu); }
    for (const sx of [-1, 1]) for (const f of [-0.25, 0, 0.25]) { const [x, z] = Pl(sx * (w / 2 - 0.3), f * d); geo(Mt, kit.box(0.08, 2.6, 0.08, x, h, z, ry), C.alu); }
    // flared hat: a shallow inverted frustum with a thin fascia and a low cap
    const quadAt = (hx, hz, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [x, z] = Pl(a * hx, b * hz); return [x, y, z]; });
    const frust = (bot, top) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, mid = [(bot[i][0] + top[j][0]) / 2 - cx, 0, (bot[i][2] + top[j][2]) / 2 - cz]; quad(Mt, bot[i], bot[j], top[j], top[i], mid, C.fascia); } };
    const y0 = h + 2.6;
    const b0 = quadAt(w / 2 - 0.1, d / 2 - 0.1, y0), b1 = quadAt(w / 2 + 2.4, d / 2 + 2.4, y0 + 0.9), b2 = quadAt(w / 2 + 2.4, d / 2 + 2.4, y0 + 1.25), b3 = quadAt(w / 2 + 1.6, d / 2 + 1.6, y0 + 1.6);
    frust(b1, b2); frust(b2, b3);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(Mt, b0[i], b1[j], b1[i], [0, -1, 0], C.soffit); tri(Mt, b0[i], b0[j], b1[j], [0, -1, 0], C.soffit); }
    quad(Mt, b3[0], b3[1], b3[2], b3[3], [0, 1, 0], C.roof);
    // tall slot windows (dark glass in a stone reveal frame)
    for (const [lx, lz, nx, nz] of slots) {
      const [x, z] = Pl(lx, lz), ox = (nx * c + nz * s) * 0.04, oz = (-nx * s + nz * c) * 0.04;
      geo(Gl, kit.box(nz ? 0.55 : 0.1, h - 3.4, nz ? 0.1 : 0.55, x + ox, 1.0, z + oz, ry), C.glass);
    }
    kit.collideBox(cx, cz, w + 0.1, d + 0.1, ry, h);
  }
  { // north-east tower at the tip of the wedge
    const B0 = eA.b, ui = [-eA.t[0], -eA.t[1]], ni = [-eA.n[0], -eA.n[1]], k = TW / 2 - 1.4;
    tower(B0[0] + (ui[0] + ni[0]) * k, B0[1] + (ui[1] + ni[1]) * k, TW, TW, eA.ry, 21.2,
      [[0, -TW / 2 - 0.01, 0, -1], [-1.8, -TW / 2 - 0.01, 0, -1], [TW / 2 + 0.01, 1.4, 1, 0], [TW / 2 + 0.01, -0.6, 1, 0]]);
  }
  { // north tower at the end of the west wing
    const e10 = E(169.2, -776.8);
    tower(171.9, -772.6, 6.7, 9.4, e10.ry, 21.0, [[0.8, -4.71, 0, -1], [-1.0, -4.71, 0, -1], [-3.36, -1.6, -1, 0], [-3.36, 0.6, -1, 0]]);
  }

  // ---------------------------------------------------------------- glass core
  for (let i = 0; i < N; i++) {
    const a = IN[i], b = IN[(i + 1) % N], e = edge(i);
    quad(Gl, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], EAVE, b[1]], [a[0], EAVE, a[1]], N3(e), coreCol[i]);
  }

  // ---------------------------------------------------------------- roof: fascia/soffit slab, low hipped standing-seam roofs
  const roofRing = [[241.4, -702.3], [205.5, -700.9], [182.8, -700.6], [161.8, -701.3], [161.6, -706.0], [148.3, -705.6],
    [147.9, -770.4], [182.3, -771.6], [179.4, -750.7], [177.9, -726.8], [187.6, -726.9], [200.7, -732.2], [201.6, -729.2],
    [218.9, -734.4], [214.5, -745.8], [238.0, -758.5], [244.0, -747.0], [253.0, -747.5], [253.4, -726.7], [253.7, -707.8],
    [245.1, -707.6]];
  {
    const g = kit.extrude(kit.offset(roofRing, OV), EAVE, SLAB).toNonIndexed(); g.computeVertexNormals();
    const nA = g.attributes.normal, cA = new Float32Array(nA.count * 3);
    for (let i = 0; i < nA.count; i++) cA.set(rgb(nA.getY(i) > 0.5 ? C.roof : nA.getY(i) < -0.5 ? C.soffit : C.fascia), i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); Mt.g.push(g);
  }
  // steel outrigger brackets under the eave at every pilaster
  for (const [e, u] of outriggers) rod(Mt, P(e, u, 14.85, -REV + 0.15), P(e, u, EAVE - 0.03, OV - 0.35), 0.06, C.galv, 4);

  function hip(cx, cz, L, W, ang, y, rise, sp = 1.05) {   // ridge along local x; ang = rotation about y (kit.box sense)
    const c = Math.cos(ang), s = Math.sin(ang), Pp = (lx, lz, yy) => [cx + lx * c + lz * s, yy, cz - lx * s + lz * c];
    const hl = L / 2, hw = W / 2, r = Math.max(0, hl - hw), Y = y + rise;
    const c0 = Pp(-hl, -hw, y), c1 = Pp(hl, -hw, y), c2 = Pp(hl, hw, y), c3 = Pp(-hl, hw, y), e0 = Pp(-r, 0, Y), e1 = Pp(r, 0, Y);
    const U = [0, 1, 0];
    tri(Mt, c0, e1, c1, U, C.roof); tri(Mt, c0, e0, e1, U, C.roof); tri(Mt, c2, e1, e0, U, C.roof); tri(Mt, c2, e0, c3, U, C.roof);
    tri(Mt, c1, e1, c2, U, C.roof); tri(Mt, c3, e0, c0, U, C.roof);
    // standing seams: low ribs running down the slope, perpendicular to each eave
    const rib = (pa, pb, side) => {   // pa, pb: [lx, lz, y] on the roof plane; side: unit [dx, dz] across the rib (local)
      const w = 0.035, hgt = 0.05;
      const A = (p, k, up) => Pp(p[0] + side[0] * w * k, p[1] + side[1] * w * k, p[2] + 0.012 + up);
      quad(Mt, A(pa, -1, 0), A(pb, -1, 0), A(pb, 0, hgt), A(pa, 0, hgt), U, C.seam);
      quad(Mt, A(pa, 0, hgt), A(pb, 0, hgt), A(pb, 1, 0), A(pa, 1, 0), U, C.seam);
    };
    const yz = (az) => y + rise * (1 - az / hw), yx = (ax) => y + rise * (hl - ax) / Math.max(1e-3, hl - r);
    for (let lx = -hl + sp / 2; lx < hl - 0.2; lx += sp) {
      const ax = Math.abs(lx), zE = ax <= r ? 0 : hw * (ax - r) / (hl - r);
      if (hw - zE < 0.4) continue;
      for (const k of [-1, 1]) rib([lx, k * hw, y], [lx, k * (zE + 0.05), yz(zE + 0.05)], [1, 0]);
    }
    for (let lz = -hw + sp / 2; lz < hw - 0.2; lz += sp) {
      const az = Math.abs(lz), xE = r + (hl - r) * az / hw;
      if (hl - xE < 0.4) continue;
      for (const k of [-1, 1]) rib([k * hl, lz, y], [k * (xE + 0.05), lz, yx(xE + 0.05)], [0, 1]);
    }
  }
  const hipR = (x0, x1, z0, z1, along, cap = 4.0) => {
    const L = along === 'x' ? x1 - x0 : z1 - z0, W = along === 'x' ? z1 - z0 : x1 - x0;
    hip((x0 + x1) / 2, (z0 + z1) / 2, L, W, along === 'x' ? 0 : Math.PI / 2, SLAB, Math.min(cap, W / 2 * 0.28));
  };
  hipR(148.3 - OV, 253.7 + OV, -727.6 - OV, -700.6 + OV, 'x');             // south range (Springfield)
  hipR(147.9 - OV, 177.9 + OV, -770.5 - OV, -714.0, 'z');                  // west wing
  hipR(244.0 - OV, 253.4 + OV, -747.2 - OV, -714.0, 'z');                  // Goodwin range
  { // the wedge, aligned with its courtyard face
    const u0 = -1.3, u1 = UT - 0.2, o0 = -13.0, o1 = OV;
    const [cx, cz] = at(eA, (u0 + u1) / 2, (o0 + o1) / 2);
    hip(cx, cz, u1 - u0, o1 - o0, eA.ry, SLAB, 1.9);
  }

  // ---------------------------------------------------------------- collision
  kit.collidePoly(R, EAVE + 1);

  // ---------------------------------------------------------------- materials and meshes (4 draw calls)
  const fin = (M) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const brick = kit.material({ color: '#ffffff', kind: 0, top: '#f3ebe6', y0: 2, y1: 14, vertexColors: true });
  const stone = kit.material({ color: '#ffffff', kind: 1, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.64, metal: 0.32, vertexColors: true });
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(St), stone), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  return { object: group };
}
