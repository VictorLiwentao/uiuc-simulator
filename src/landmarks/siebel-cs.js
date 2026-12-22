// Thomas M. Siebel Center for Computer Science (Bohlin Cywinski Jackson, design architect; opened 2004), 201 N Goodwin
// Avenue. An L/U-plan block between N Mathews Ave (west), W Stoughton St (south) and N Goodwin Ave (east), its inner
// courtyard open to the north toward NCSA. Four floors and a lower level.
//  - Street faces (Google Street View panoramas, May 2026: "234 N Mathews Ave", "299 N Mathews Ave", "1207 W
//    Stoughton Street", "192 N Goodwin Ave", "201 N Goodwin Ave", "265 N Goodwin Ave"):
//    * the south range on Stoughton: a tall smooth precast ground storey with a row of windows high up and small
//      lower-level windows at grade; two storeys of red-brown brick with plain punched windows (light frames, two
//      lights and a transom, stone sills); a light cornice band; the top floor a recessed glass ribbon under a
//      louvred sunshade and a deep hipped standing-seam roof. In the middle a walk-out balcony with a steel railing
//      in front of three wide windows on the second floor, one wide window above it, and a notch where the roof
//      splits in two over a fourth-floor terrace.
//    * the Mathews and Goodwin wings and the north ends: the same precast ground storey and three brick storeys
//      right up to the eave (no glass ribbon), black downspouts.
//    * Main entrance, on Mathews Ave (the user's photo): a three-storey glass curtain-wall bay over the south-west
//      corner, cantilevered over a recessed porch, wrapping round onto the short south face; light spandrel bands
//      and sunshade shelves at each floor, the red steel columns of the atrium showing through. Under it two round
//      plain columns in light stone (photo stripes are moving canopy shadows), a thin flat steel canopy on tapered arms, two
//      steps across the porch with steel handrails, two pairs of glass doors at the north end of a limestone back
//      wall (a small window and a steel bench), a limestone block with a window north of the doors, and the
//      building's name, THOMAS M. SIEBEL CENTER FOR COMPUTER SCIENCE, cut in serif capitals along the back wall and
//      on through a freestanding white wall past the corner. A University of Illinois building sign (navy panel,
//      orange Block I, "Siebel Center for Computer Science") stands in the bed north of the doors. Red brick
//      pavers, round concrete planters, bike racks along the south side.
//    * Goodwin entrance: a pair of glass doors up four steps at the foot of a full-height glazed slot, in the recess
//      between the brick wing and a projecting limestone stair tower (small windows, a tall slot, a hat roof); a
//      low precast planter wall with ivy along the wing.
//    * The Goodwin/Stoughton corner is the loading dock: a service yard behind precast block screen walls with a
//      steel pergola, entered from Stoughton beside the chamfered corner.
//  - The inner courtyard (open to the north, toward NCSA), modelled from photos (UIHistories virtual tour, Grainger
//    self-guided tour, Commons "Thomas M. Siebel Center for Computer Science.jpg", a 2018 courtyard photosphere):
//    crystalline glass curtain walls with light grey deep mullions, spandrel bands and horizontal sunshade shelves
//    over a ground-floor colonnade; a tall cylindrical drum, set back so that it rises out of the courtyard face
//    from the third-floor line, clad in weathered verdigris teal panels (darker and brownish streaks) with
//    horizontal bands and a few slot windows, standing well above the roof;
//    faceted (sawtooth) glass bays framed by limestone returns, set back on the terrace of a red-brick plinth, with
//    an outdoor stair (brick stringer wall, stone coping, steel railing) climbing along the plinth and a taller
//    brick block at the stair head; a galvanised-steel I-beam pergola leading to the courtyard entrance;
//    and two limestone towers with glass lanterns and flared "hat" roofs.
// Doors (shared with the interior, src/interiors/siebel-cs.js): Mathews main (148.2, -718.2), Goodwin (251.05,
// -728.45), courtyard pergola (230.4, -754.4), courtyard colonnade (182.3, -726.85), north ends (246.6, -746.9) and
// (167.2, -767.4), loading dock (249.6, -707.7). Mission hooks: the carved name and the campus sign are where
// players meet ("by the Siebel sign"); the porch bench; the Goodwin steps.
import { drawDoor } from './door-kit.js';
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';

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
    spout: '#2a2c2e', redst: '#5a3a33', joint: '#bcb4a4', white: '#e6e3dc', canopy: '#c7cbce', soff2: '#d6d3cc', colcore: '#57534c',
    ivy: '#3e5a2d', mulch: '#5a4534', paver: '#8a5446', conc: '#c3bdb0', dock: '#8a9095', block: '#d2cdc2', cwB: '#485b68', porchc: '#9f9c95', limeS: '#c9c1b0', pjoint: '#aaa294',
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
  // light aluminium window frame: one aluminium panel with the glass lights laid over it, so the border, mullions
  // and transom are the gaps between the lights (5 quads for two lights and a transom, not 6 bars over the core)
  function frame(e, a, b, y0, y1, lights, tr) {
    const o = -REV + 0.03, f = 0.065, m = 0.03, gc = (e.i >= 0 && coreCol[e.i]) || C.glass;
    fq(Mt, e, a, b, y0, y1, o, C.alu);
    const ys = tr ? [[y0 + f, tr - m], [tr + m, y1 - f]] : [[y0 + f, y1 - f]];
    for (let k = 0; k < lights; k++) {
      const ua = k ? a + (b - a) * k / lights + m : a + f, ub = k < lights - 1 ? a + (b - a) * (k + 1) / lights - m : b - f;
      for (const [p0, p1] of ys) fq(Gl, e, ua, ub, p0, p1, o + 0.03, gc);
    }
  }

  // glass doors in an aluminium frame at u, their glass 2 cm in front of the core's
  const door = (e, u, o) => drawDoor({ pull: 'bar', ...o }, u, REV - 0.02, (role, u0, u1, y0, y1, d0, d1) => {
    if (d0 === d1) fq(role === 'glass' ? Gl : Mt, e, u0, u1, y0, y1, -d0, role === 'glass' ? C.glass : C.alu); else eb(Mt, e, u0, u1, y0, y1, -d1, -d0, role === 'pull' ? C.bronze : C.alu, 'ftdlr');
  });

  // ---------------------------------------------------------------- courtyard curtain wall
  // (doorAt: a mullion with a pair of doors in the two bays beside it)
  function curtain(e, { u0 = 0, u1 = e.L, y0 = 0, y1 = EAVE, fins = true, colonnade = false, mod = 1.55, glass = false, gcol = C.cw, tr = [], doorAt = -1 } = {}) {
    if (e.i >= 0) coreCol[e.i] = C.cw;
    if (glass) fq(Gl, e, u0, u1, y0, y1, -REV, gcol);
    const L = u1 - u0, nm = Math.max(1, Math.round(L / mod));
    for (let k = 0; k <= nm; k++) {
      const u = u0 + k * L / nm, end = k === 0 || k === nm, w = end ? 0.12 : 0.045;
      eb(Mt, e, Math.max(u0, u - w), Math.min(u1, u + w), k === doorAt ? 2.35 : y0, y1, -REV, end ? -REV + 0.12 : 0.06, C.alu, 'flr');
    }
    const da = u0 + (doorAt - 1) * L / nm + 0.045, db = u0 + (doorAt + 1) * L / nm - 0.045;
    if (doorAt > 0) door(e, (da + db) / 2, { w: db - da, h: 2.33 });
    for (const F of [BASE1, F3, F4]) if (F > y0 + 0.5 && F < y1 - 0.5) eb(Mt, e, u0, u1, F - 0.62, F + 0.28, -REV, -REV + 0.1, C.span, 'ftd');
    for (const F of [0, BASE1, F3, F4]) for (const t of [2.35, ...tr]) { const y = F + t; if (y > y0 + 0.3 && y < y1 - 0.3) eb(Mt, e, u0, u1, y - 0.03, y + 0.03, -REV, -REV + 0.07, C.alu, 'ftd'); }
    eb(Mt, e, u0, u1, y1 - 0.45, y1, -REV, -REV + 0.12, C.span, 'fd');
    if (y0 < 0.1) for (const [a, b] of doorAt > 0 ? [[u0, da], [db, u1]] : [[u0, u1]]) eb(Mt, e, a, b, 0, 0.32, -REV, -REV + 0.08, C.bronze, 'ft');
    if (fins) for (const F of [BASE1, F3, F4]) {
      const y = F + 3.15; if (y < y0 + 0.5 || y > y1 - 0.2) continue;
      eb(Mt, e, u0, u1, y, y + 0.06, 0.06, 0.95, C.alu, 'ftdlr');
      eb(Mt, e, u0, u1, y + 0.3, y + 0.34, 0.2, 0.8, C.alu, 'ftd');
      for (let k = 0; k <= nm; k += 2) { const u = Math.min(u1 - 0.05, Math.max(u0 + 0.05, u0 + k * L / nm)); eb(Mt, e, u - 0.03, u + 0.03, y - 0.25, y + 0.34, 0.06, 0.95, C.alu, 'flr'); }
    }
    if (colonnade) {
      eb(St, e, u0 - 0.2, u1 + 0.2, BASE1 - 0.28, BASE1 + 0.32, -0.05, 2.7, C.lime, 'ftdlr');
      // the concrete walk under it (no lawn up to the glass), in 3 m pieces so it follows the drawn ground relief
      for (let a = u0 - 0.2; a < u1 + 0.19; a += 3) eb(St, e, a, Math.min(a + 3, u1 + 0.2), -0.2, 0.03, -REV, 3.2, C.conc, a === u0 - 0.2 ? 'tfl' : a + 3 >= u1 + 0.2 ? 'tfr' : 'tf');
      const nc = Math.max(1, Math.round((L - 1.2) / 4.6));
      for (let k = 0; k <= nc; k++) {
        const [x, z] = at(e, u0 + 0.6 + k * (L - 1.2) / nc, 2.2);
        geo(St, kit.cyl(0.24, 0.24, BASE1 - 0.28, x, 0, z, 10, true), C.lime);
        geo(St, kit.cyl(0.36, 0.36, 0.14, x, 0, z, 10), C.preD);
        kit.collideCircle(x, z, 0.32, 4.5);
      }
    }
  }

  // ---------------------------------------------------------------- street faces (Street View, May 2026)
  // style 'range' (the south range on Stoughton St): precast ground storey, two brick storeys, a cornice band and a
  // recessed glass ribbon for the top floor. style 'wing' (Mathews and Goodwin wings, north ends): three brick
  // storeys up to the eave. The brick is laid in one band per row of windows, so rows can differ (the balcony bay).
  const ROWS = { range: [[5.5, 7.7], [9.4, 11.6]], wing: [[5.5, 7.6], [9.4, 11.5], [13.3, 15.3]] };
  const BANDS = { range: [8.55, COR0], wing: [8.55, 12.45, EAVE] };
  const outriggers = [];
  const coreCut = new Map();                 // edge index -> [u0, u1, y]: no glass core above y between u0 and u1
  const downspout = (e, u) => rod(Mt, P(e, u, 0.25, 0.1), P(e, u, EAVE - 0.12, 0.1), 0.055, C.spout, 4);
  // a punched window: light aluminium frame (two lights and a transom) on a stone sill
  function win(e, a, b, y0, y1, lights = 2) {
    eb(St, e, a - 0.1, b + 0.1, y0 - 0.12, y0, -REV, 0.08, C.pre, 'ft');
    frame(e, a, b, y0, y1, lights, y1 - 0.5);
  }
  // the recessed top-floor glass ribbon of the south range, with its louvred sunshade (not across a notch)
  function ribbon(e, u0, u1, notch) {
    const parts = notch ? [[u0, Math.max(u0, notch[0])], [Math.min(u1, notch[1]), u1]] : [[u0, u1]];
    for (const [a, b] of parts) {
      const L = b - a; if (L < 0.3) continue;
      const nm = Math.max(1, Math.round(L / 1.55));
      for (let k = 0; k <= nm; k++) {
        const u = a + k * L / nm, end = k === 0 || k === nm, w = end ? 0.1 : 0.04;
        eb(Mt, e, Math.max(a, u - w), Math.min(b, u + w), COR1, EAVE, -REV, -REV + (end ? 0.12 : 0.08), C.alu, end ? 'flr' : 'f');
      }
      eb(Mt, e, a, b, 14.6, 14.66, -REV, -REV + 0.06, C.alu, 'ftd');
      for (const s of [0.18, 0.44, 0.7]) eb(Mt, e, a, b, 15.56, 15.62, s - 0.09, s + 0.09, C.alu, 'ftd');
      for (let k = 0; k <= nm; k += 3) { const u = Math.min(b - 0.03, Math.max(a + 0.03, a + k * L / nm)); eb(Mt, e, u - 0.03, u + 0.03, 15.42, 15.62, -REV, 0.8, C.alu, 'lrd'); }
    }
  }
  // o: style, u0/u1, bay (window spacing), baseTop, bw/bys (ground-storey windows), basement (lower-level windows at
  // grade), noBase, skip [[ua, ub, row]] (no regular window there; row 'g', 0, 1, 2 or all), extra {row: [[ua, ub,
  // sill?]]} (wide windows), notch [ua, ub] (no ribbon), ds (a downspout every ds bays), dsU [u...], door { u, w, h } (doors
  // in the ground storey, under a small canopy; no window over or beside them within their width)
  function street(e, o = {}) {
    const u0 = o.u0 ?? 0, u1 = o.u1 ?? e.L, L = u1 - u0, style = o.style || 'wing', brick = o.brick || C.brick;
    const bt = o.baseTop ?? BELT0;
    if (L < 0.05) return;
    const n = Math.max(1, Math.round(L / (o.bay || 3.2))), cw = L / n;
    const cols = L < 2.2 ? [] : Array.from({ length: n }, (_, k) => u0 + (k + 0.5) * cw);
    const skip = (u, r) => (o.skip || []).some(([a, b, rr]) => u > a && u < b && (rr === undefined || rr === r));
    // precast ground storey
    const bw = o.bw ?? 1.2, bys = o.bys || [[1.7, 3.55]];
    const D = o.door, da = D ? D.u - D.w / 2 : 0, db = D ? D.u + D.w / 2 : 0, clear = (a, b, y) => (D && y < D.h && a < db && b > da ? [[a, da], [db, b]] : [[a, b]]);
    const gh = o.noBase ? [] : cols.filter(u => !skip(u, 'g') && !(D && u + bw / 2 > da - 0.1 && u - bw / 2 < db + 0.1)).map(u => ({ a: u - bw / 2, b: u + bw / 2, ys: o.basement ? [[0.14, 0.6], ...bys] : bys }));
    openings(St, C.pre, e, u0, u1, 0, bt, D ? [...gh, { a: da, b: db, ys: [[0, D.h]] }].sort((p, q) => p.a - q.a) : gh);
    if (D) { door(e, D.u, { w: D.w, h: D.h }); eb(Mt, e, da - 0.25, db + 0.25, D.h + 0.14, D.h + 0.3, 0, 1.1, C.alu, 'ftdlr'); }
    for (const h of gh) for (const [a0, a1] of h.ys) { if (a0 < 1) frame(e, h.a, h.b, a0, a1, 2); else win(e, h.a, h.b, a0, a1, 2); }
    if (!o.basement) for (const [a, b] of clear(u0 - 0.06, u1 + 0.06, 0)) eb(St, e, a, b, 0, 0.42, -0.02, 0.05, C.preD, 'ftlr');
    // smooth precast panels: a thin joint midway between windows, and one across each clear band of the storey
    if (!o.noBase && L > 2) {
      const lo = o.basement ? 0 : 0.42;
      for (let k = 1; k < n; k++) { const u = u0 + k * cw; fq(St, e, u - 0.008, u + 0.008, D && u > da && u < db ? D.h : lo, bt, 0.004, C.pjoint); }
      const ys = [...(o.basement ? [[0.14, 0.6]] : []), ...bys].sort((p, q) => p[0] - q[0]);
      let y = lo;
      for (const [a0, a1] of [...ys, [bt, bt]]) { if (a0 - y > 0.6) for (const [a, b] of clear(u0, u1, (y + a0) / 2)) fq(St, e, a, b, (y + a0) / 2 - 0.008, (y + a0) / 2 + 0.008, 0.005, C.pjoint); y = Math.max(y, a1); }
    }
    eb(St, e, u0 - 0.1, u1 + 0.1, bt, bt + 0.28, -0.03, 0.09, C.pre, 'ftdlr');
    // brick, one band per row of windows
    const rows = ROWS[style], bands = BANDS[style];
    let yb = bt + 0.28;
    rows.forEach(([a0, a1], r) => {
      const holes = cols.filter(u => !skip(u, r)).map(u => ({ a: u - 0.56, b: u + 0.56, y0: a0, l: 2 }));
      for (const x of (o.extra && o.extra[r]) || []) holes.push({ a: x[0], b: x[1], y0: x[2] ?? a0, l: Math.max(2, Math.round((x[1] - x[0]) / 1.1)) });
      holes.sort((p, q) => p.a - q.a);
      openings(Bk, brick, e, u0, u1, yb, bands[r], holes.map(h => ({ a: h.a, b: h.b, ys: [[h.y0, a1]] })));
      for (const h of holes) win(e, h.a, h.b, h.y0, a1, h.l);
      yb = bands[r];
    });
    if (style === 'range') { eb(St, e, u0 - 0.2, u1 + 0.2, COR0, COR1, -REV, 0.2, C.pre, 'ftdlr'); ribbon(e, u0, u1, o.notch); }
    for (const u of o.dsU || []) downspout(e, u);
    if (o.ds) for (let k = o.ds; k < n; k += o.ds) downspout(e, u0 + k * cw);
    if (L > 2) for (let k = 0; k <= n; k += 2) outriggers.push([e, Math.min(Math.max(u0 + k * cw, u0 + 0.3), u1 - 0.3)]);
  }

  // ---------------------------------------------------------------- the Mathews Ave main entrance (the user's photo)
  // A three-storey glass bay over the south-west corner, cantilevered BO m over a recessed porch; plain round columns, a
  // flat canopy on tapered arms, two steps, two pairs of glass doors, the carved name on the back wall.
  const eW = E(148.3, -705.6);                                   // the west face, u = 0 at the south-west corner
  const BAY1 = 17.2, BO = 3.4, PT = 0.22, PO = 3.75, COLS = [2.0, 10.2], DA = 10.8, DB = 14.4, LB0 = 14.6, CY = 4.05;
  const TX = { pos: [], uv: [] };                                // textured quads over the lettering atlas
  {
    const e = eW;
    // the bay: front face, two side returns, a spandrel band along its foot, the porch ceiling, a flat cap
    const sB = seg(at(e, 0, BO), at(e, BAY1, BO)), sRS = seg(at(e, 0, 0), at(e, 0, BO)), sRN = seg(at(e, BAY1, BO), at(e, BAY1, 0));
    const BG = { y0: 4.35, glass: true, gcol: C.cwB, tr: [1.05] };          // dark reflective blue-grey: rooms show through
    curtain(sB, { ...BG, mod: 0.98 });
    curtain(sRS, { ...BG, mod: 1.0 });
    curtain(sRN, { ...BG, mod: 1.0 });
    for (const s of [sB, sRS, sRN]) eb(Mt, s, 0, s.L, 4.35, 5.35, -REV, 0.1, C.span, 'ftd');
    for (const u of [5.2, 12.4]) fq(Gl, sB, u - 0.11, u + 0.11, 5.35, EAVE - 0.5, -REV + 0.006, C.redst);   // atrium steel behind the glass
    eb(St, e, -0.05, BAY1, 4.3, 4.35, 0, BO, C.porchc, 'd');                  // the porch ceiling, toned for the shade under the bay
    eb(Mt, e, -0.35, BAY1 + 0.35, EAVE, SLAB, 0.4, BO + 0.55, C.fascia, 'fdlr');
    quad(Mt, P(e, -0.35, SLAB, 0.4), P(e, BAY1 + 0.35, SLAB, 0.4), P(e, BAY1 + 0.35, SLAB, BO + 0.55), P(e, -0.35, SLAB, BO + 0.55), [0, 1, 0], C.roof);
    // porch floor and two steps across it (low: the walk is at grade)
    eb(St, e, -4.4, LB0, 0, PT, 0, PO, C.cope, 'ftl');
    eb(St, e, -4.4, LB0, 0, PT / 2, PO, PO + 0.36, C.cope, 'ftlr');
    // back wall: limestone ashlar with a small window, the carved name
    fq(St, e, 0, DA, PT, 4.3, 0, C.limeS);
    for (let k = 1; k <= 6; k++) {
      const y = PT + k * 0.62; fq(St, e, 0, DA, y - 0.008, y + 0.008, 0.004, C.pjoint);
      for (let u = (k % 2) * 0.62 + 0.62; u < DA - 0.1; u += 1.24) fq(St, e, u - 0.008, u + 0.008, y - 0.62, y, 0.004, C.pjoint);
    }
    fq(Gl, e, 6.95, 7.4, 1.25, 2.55, 0.01, C.glass);
    for (const [a, b, y0, y1] of [[6.9, 6.95, 1.2, 2.6], [7.4, 7.45, 1.2, 2.6], [6.9, 7.45, 1.2, 1.25], [6.9, 7.45, 2.55, 2.6]]) fq(Mt, e, a, b, y0, y1, 0.014, C.bronze);
    // steel bench against the back wall
    { const [x, z] = at(e, 4.6, 0.42); geo(Mt, kit.box(1.7, 0.05, 0.42, x, 0.62, z, e.ry), C.alu); for (const s of [-0.7, 0.7]) { const [lx, lz] = at(e, 4.6 + s, 0.42); geo(Mt, kit.box(0.05, 0.62 - PT, 0.36, lx, PT, lz, e.ry), C.alu); } }
    // two pairs of glass doors with a glass transom, a limestone band over them
    fq(St, e, DA, LB0, 3.55, 4.3, 0, C.lime);
    fq(Gl, e, DA, LB0, PT, 3.55, -0.05, C.glass);
    for (const u of [DA, DA + 0.9, DA + 1.8, DA + 2.7, DB, LB0]) fq(Mt, e, u - 0.05, u + 0.05, PT, 3.55, 0.004, C.bronze);
    for (const y of [PT + 0.06, 2.62, 3.5]) fq(Mt, e, DA, LB0, y - 0.06, y + 0.06, 0.006, C.bronze);
    for (let k = 0; k < 4; k++) { const u = DA + 0.45 + k * 0.9 + (k % 2 ? -0.3 : 0.3); fq(Mt, e, u - 0.02, u + 0.02, 0.95, 1.95, 0.02, C.rail); }
    // limestone block north of the doors, a window in its face
    eb(St, e, LB0, BAY1, 0, 4.3, -0.1, BO + 0.1, C.lime, 'flr');
    for (const y of [1.0, 1.62, 2.24, 2.86, 3.48]) fq(St, e, LB0, BAY1, y - 0.006, y + 0.006, BO + 0.104, C.joint);
    fq(Gl, e, 15.3, 16.5, 1.2, 2.7, BO + 0.11, C.glass);
    for (const [a, b, y0, y1] of [[15.25, 15.3, 1.15, 2.75], [16.5, 16.55, 1.15, 2.75], [15.25, 16.55, 1.15, 1.2], [15.25, 16.55, 2.7, 2.75]]) fq(Mt, e, a, b, y0, y1, BO + 0.115, C.bronze);
    kit.collideBox(...at(e, (LB0 + BAY1) / 2, BO / 2), BAY1 - LB0, BO + 0.2, e.ry, 4.3);
    // two plain round columns, ~1.1 m across, in the light stone (the stripes seen on them in photos are shadows of
    // the canopy that move with the sun, not paint and not grooves: the user's correction; the game's own sun casts
    // whatever shadow falls on them), standing well forward of the doors at the front of the porch
    for (const u of COLS) {
      const [x, z] = at(e, u, BO - 0.3);
      geo(St, kit.cyl(0.55, 0.55, CY - PT, x, PT, z, 18, true), C.lime);
      kit.collideCircle(x, z, 0.57, 4.5);
      for (const s2 of [-1, 1]) rod(Mt, P(e, u, CY - 0.05, BO - 0.3), P(e, u + s2 * 0.85, CY + 0.06, BO), 0.045, C.canopy, 4);   // Y struts
    }
    // the canopy: a thin flat plate on tapered steel arms hung from the bay's spandrel
    eb(Mt, e, -5.6, 16.3, CY + 0.06, CY + 0.18, BO - 1.3, BO + 2.4, C.canopy, 'ftlr');
    eb(St, e, -5.6, 16.3, CY + 0.06, CY + 0.07, BO - 1.3, BO + 2.4, C.soff2, 'd');
    for (let u = -5.2; u < 16.2; u += 0.75) quad(St, P(e, u, CY + 0.055, BO - 1.25), P(e, u + 0.05, CY + 0.055, BO - 1.25), P(e, u + 0.05, CY + 0.055, BO + 2.35), P(e, u, CY + 0.055, BO + 2.35), [0, -1, 0], C.canopy);
    for (const u of [-4.9, -1.3, 2.0, 6.1, 10.2, 13.8]) beam(Mt, P(e, u, 5.25, BO + 0.12), P(e, u, CY + 0.2, BO + 2.25), 0.1, 0.2, C.canopy);
    // stainless handrails down the steps
    for (const u of [0.7, 5.6, 9.3, 12.7]) {
      rod(Mt, P(e, u, PT + 0.92, PO - 0.25), P(e, u, 0.92, PO + 0.75), 0.022, C.rail, 5);
      rod(Mt, P(e, u, PT, PO - 0.25), P(e, u, PT + 0.92, PO - 0.25), 0.02, C.rail, 4);
      rod(Mt, P(e, u, 0, PO + 0.75), P(e, u, 0.92, PO + 0.75), 0.02, C.rail, 4);
    }
    // the freestanding white wall past the corner that carries the end of the carved name
    eb(St, e, -4.5, 0, 0, 3.9, -0.45, 0, C.white, 'fktl');
    kit.collideBox(...at(e, -2.25, -0.22), 4.5, 0.45, e.ry, 3.9);
    // red brick pavers out to the Mathews walk, a light concrete band at the step foot and at the walk
    eb(Bk, e, -7.0, LB0, -0.3, GROUND.over, PO + 0.36, 9.6, C.paver, 't');
    for (const [o0, o1] of [[PO + 0.36, PO + 0.7], [9.3, 9.6]]) eb(St, e, -7.0, LB0, -0.3, GROUND.on(GROUND.over), o0, o1, C.conc, 't');
    // round concrete planters on the plaza
    for (const [u, o] of [[3.4, 7.3], [-3.2, 7.0]]) {
      const [x, z] = at(e, u, o);
      geo(St, kit.cyl(0.82, 0.86, 0.48, x, 0, z, 16), C.conc);
      geo(Bk, kit.cyl(0.7, 0.7, 0.02, x, 0.47, z, 12), C.mulch);
      kit.shrub(x, 0.45, z, 0.75, 1.2); kit.collideCircle(x, z, 0.86, 0.5);
    }
    // mulch bed and a tree north of the bay, with the campus building sign
    eb(Bk, e, LB0, 27.0, -0.3, 0.045, BO + 0.1, 5.4, C.mulch, 't');
    eb(Bk, e, BAY1, 27.0, -0.3, 0.045, 0, BO + 0.1, C.mulch, 't');
    for (let k = 0; k < 17; k++) { const u = 17.9 + (k % 6) * 1.6 + (k > 11 ? 0.2 : k > 5 ? 0.8 : 0), o = 0.9 + Math.floor(k / 6) * 1.75; if (Math.abs(u - 23.5) < 0.9 && Math.abs(o - 2.4) < 0.9) continue; const [x, z] = at(e, u, o); kit.shrub(x, 0.02, z, 0.55 + (k * 7 % 5) * 0.07, 1.15); }   // low planting over it
    { const [x, z] = at(e, 23.5, 2.4); kit.tree(x, 0, z, 7.5, 'orn'); }
    // bike racks along the south side of the corner
    for (let k = 0; k < 6; k++) {
      const x = 151.0 + k * 1.35, z = -702.6;
      rod(Mt, [x, 0, z - 0.34], [x, 0.82, z - 0.34], 0.025, C.galv, 4); rod(Mt, [x, 0, z + 0.34], [x, 0.82, z + 0.34], 0.025, C.galv, 4);
      rod(Mt, [x, 0.82, z - 0.34], [x, 0.82, z + 0.34], 0.025, C.galv, 4);
    }
  }
  // the south face of the corner (under the bay's wrap-round glass): precast ground storey with a door to the bike yard
  {
    const e = E(161.6, -706.0);
    openings(St, C.pre, e, 0, e.L, 0, 4.35, [{ a: 2.6, b: 4.4, ys: [[0, 2.6]] }, { a: 7.4, b: 8.7, ys: [[1.6, 3.55]] }]);
    for (const u of [2.6, 3.5, 4.4]) fq(Mt, e, u - 0.05, u + 0.05, 0, 2.6, -REV + 0.04, C.bronze);
    fq(Mt, e, 2.6, 4.4, 2.5, 2.6, -REV + 0.045, C.bronze);
    win(e, 7.4, 8.7, 1.6, 3.55);
    eb(St, e, -0.05, e.L + 0.05, 4.3, 4.6, -0.03, 0.09, C.pre, 'ftd');
    curtain(e, { y0: 4.6, mod: 1.5 });
  }

  // ---------------------------------------------------------------- the rest of the street faces
  const RANGE = { style: 'range', basement: true, bay: 3.0 };
  const WEST = { style: 'wing', bay: 3.4, bw: 1.3, bys: [[1.5, 3.55]], ds: 4 };
  const GOOD = { style: 'wing', bay: 3.6, baseTop: 3.3, bw: 0.85, bys: [[1.0, 2.0]], ds: 3 };
  const WING = { style: 'wing', bay: 3.4, ds: 4 };
  street(eW, { ...WEST, u0: BAY1 });
  // the south range, with its centre bay (x ~193..213): walk-out balcony, wide windows, a roof notch over a terrace
  const FX = 203, eS0 = E(241.4, -702.3), eS1 = E(205.5, -700.9), NOTCH = [200.2, 205.5];
  const uR = (e, x0, x1) => { const a = (x0 - e.a[0]) / e.t[0], b = (x1 - e.a[0]) / e.t[0]; return [Math.min(a, b), Math.max(a, b)]; };
  const inE = (e, r) => r[0] > -0.01 && r[1] < e.L + 0.01;
  for (const e of [eS0, eS1]) {
    const skip = [[...uR(e, FX - 8.6, FX + 8.6), 0], [...uR(e, FX - 2.6, FX + 2.9), 1]];
    const extra = { 0: [], 1: [] };
    for (const [x0, x1] of [[FX - 7.1, FX - 3.9], [FX - 2.1, FX + 2.3], [FX + 4.0, FX + 7.3]]) { const r = uR(e, x0, x1); if (inE(e, r)) extra[0].push([r[0], r[1], 4.95]); }
    { const r = uR(e, FX - 2.1, FX + 2.4); if (inE(e, r)) extra[1].push(r); }
    const dsU = [FX - 8.9, FX - 2.9, FX + 2.9, FX + 8.9, FX - 21, FX + 21, FX - 33, FX + 33].map(x => uR(e, x, x)[0]).filter(u => u > 0.3 && u < e.L - 0.3);
    street(e, { ...RANGE, skip, extra, dsU, notch: e === eS1 ? uR(e, ...NOTCH) : null });
    // the balcony: a slab with a light fascia and a steel railing
    const r = uR(e, FX - 9.8, FX + 9.8), a = Math.max(0, r[0]), b = Math.min(e.L, r[1]);
    if (b > a) {
      const fl = a > 0.01 ? 'l' : '', fr = b < e.L - 0.01 ? 'r' : '';
      eb(St, e, a, b, 4.62, 4.9, 0, 1.7, C.cope, 'ftd' + fl + fr);
      eb(St, e, a, b, 4.48, 4.62, 1.45, 1.75, C.pre, 'fd' + fl + fr);
      for (const y of [5.42, 5.94]) rod(Mt, P(e, a, y, 1.62), P(e, b, y, 1.62), y > 5.5 ? 0.03 : 0.018, C.rail, 5);
      for (let u = a + (fl ? 0.05 : 0.8); u <= b - 0.04; u += 1.6) rod(Mt, P(e, u, 4.9, 1.62), P(e, u, 5.96, 1.62), 0.022, C.rail, 4);
      for (const [u, f] of [[a, fl], [b, fr]]) if (f) rod(Mt, P(e, u, 5.94, 0.05), P(e, u, 5.94, 1.62), 0.03, C.rail, 5);
    }
  }
  { // the notch: a fourth-floor terrace, its glass wall set back under the split roof
    const e = eS1, [a, b] = uR(e, ...NOTCH), D = 2.5;
    fq(Gl, e, a, b, COR1, EAVE, -D, C.cw);
    for (let k = 0; k <= 4; k++) { const u = a + (b - a) * k / 4; eb(Mt, e, Math.max(a, u - 0.05), Math.min(b, u + 0.05), COR1, EAVE, -D, -D + 0.1, C.alu, 'flr'); }
    quad(Gl, P(e, a, COR1, -D), P(e, a, COR1, -REV), P(e, a, EAVE, -REV), P(e, a, EAVE, -D), T3(e), C.cw);
    quad(Gl, P(e, b, COR1, -D), P(e, b, COR1, -REV), P(e, b, EAVE, -REV), P(e, b, EAVE, -D), [-e.t[0], 0, -e.t[1]], C.cw);
    quad(St, P(e, a, COR1 + 0.01, -D), P(e, b, COR1 + 0.01, -D), P(e, b, COR1 + 0.01, -REV), P(e, a, COR1 + 0.01, -REV), [0, 1, 0], C.cope);
    for (const y of [COR1 + 0.5, COR1 + 1.05]) rod(Mt, P(e, a, y, 0.05), P(e, b, y, 0.05), 0.025, C.rail, 5);
    for (let u = a + 0.1; u <= b; u += 1.3) rod(Mt, P(e, u, COR1, 0.05), P(e, u, COR1 + 1.05, 0.05), 0.02, C.rail, 4);
    coreCut.set(e.i, [a, b, COR1]);
  }
  for (const [x, z] of [[182.8, -700.6], [161.8, -701.3], [245.1, -707.6], [244.8, -705.7]]) street(E(x, z), RANGE);
  for (const [x, z] of [[187.6, -726.9], [200.7, -732.2], [179.4, -750.7]]) street(E(x, z), { style: 'range' });
  // the wings' north ends and courtyard returns
  for (const [x, z] of [[147.9, -770.4], [166.3, -770.7], [174.9, -773.5], [177.7, -751.1], [249.6, -746.9], [249.6, -751.7]]) street(E(x, z), WING);
  // with a door in them: the niche by the west tower and the east wing's north end (the walks from Springfield and Goodwin end here)
  street(E(166.4, -767.4), { ...WING, door: { u: E(166.4, -767.4).L / 2, w: 1.5, h: 2.6 } });
  street(E(244.0, -746.9), { ...WING, door: { u: 2.8, w: 3.3, h: 2.8 } });
  // Goodwin Ave: the east wing either side of the stair tower (the grade is lower here: a short precast storey)
  street(E(253.0, -751.8), GOOD);
  street(E(253.4, -726.7), GOOD);
  street(E(251.0, -726.7), GOOD);

  // ---------------------------------------------------------------- Goodwin entrance: glass doors up four steps at the foot of a
  // full-height glazed slot, in the recess between the brick wing and the limestone stair tower
  {
    const e = E(251.1, -730.2), DL = 0.72, m = e.L / 2;
    curtain(e, { fins: false, mod: 1.17 });
    for (const u of [m - 0.95, m, m + 0.95]) fq(Mt, e, u - 0.05, u + 0.05, DL, DL + 2.4, -REV + 0.04, C.bronze);
    fq(Mt, e, m - 0.95, m + 0.95, DL + 2.32, DL + 2.44, -REV + 0.045, C.bronze);
    for (const u of [m - 0.5, m + 0.5]) fq(Mt, e, u - 0.02, u + 0.02, DL + 0.8, DL + 1.8, -REV + 0.05, C.rail);
    eb(St, e, 0, e.L, 0, DL, -REV, 0.45, C.cope, 'ft');
    for (let k = 0; k < 3; k++) eb(St, e, 0, e.L, 0, DL - (k + 1) * 0.18, 0.45 + k * 0.33, 0.45 + (k + 1) * 0.33, C.cope, 'ft');
    kit.collideBox(...at(e, m, 0.72), e.L, 1.44, e.ry, 1.0);
    for (const u of [0.22, m, e.L - 0.22]) {
      rod(Mt, P(e, u, DL + 0.92, 0.25), P(e, u, 0.92, 1.75), 0.022, C.rail, 5);
      rod(Mt, P(e, u, DL, 0.25), P(e, u, DL + 0.92, 0.25), 0.02, C.rail, 4);
      rod(Mt, P(e, u, 0, 1.75), P(e, u, 0.92, 1.75), 0.02, C.rail, 4);
    }
    // a precast cheek block against the tower
    eb(St, e, -0.9, 0.05, 0, 1.25, 2.4, 4.6, C.pre, 'ftlr');
    kit.collideBox(...at(e, -0.42, 3.5), 0.95, 2.2, e.ry, 1.25);
    // low precast planter wall with ivy along the wing
    const w = E(253.4, -726.7);
    eb(St, w, 0.3, 17.6, 0, 0.85, 1.55, 1.85, C.pre, 'ftlr');
    quad(St, P(w, 0.3, 0.62, 0), P(w, 17.6, 0.62, 0), P(w, 17.6, 0.62, 1.55), P(w, 0.3, 0.62, 1.55), [0, 1, 0], C.ivy);
    kit.collideBox(...at(w, 8.95, 0.93), 17.3, 1.86, w.ry, 0.9);
  }

  // ---------------------------------------------------------------- the loading dock in the Goodwin/Stoughton corner: a service
  // yard behind precast block screen walls under a white steel pergola, entered from Stoughton by the chamfer
  {
    const e = E(253.7, -707.8);
    street(e, { ...GOOD, noBase: true });
    fq(Mt, e, 3.0, 6.2, 0, 3.0, 0.03, C.dock);
    for (let y = 0.5; y < 3; y += 0.5) fq(Mt, e, 3.0, 6.2, y - 0.02, y + 0.02, 0.035, C.fascia);
    fq(Mt, e, 1.0, 2.0, 0, 2.2, 0.03, C.fascia);
    for (const u of [3.2, 6.0]) { const [x, z] = at(e, u, 0.15); geo(Mt, kit.box(0.25, 0.5, 0.3, x, 0.7, z, e.ry), C.slot); }
    const wall = (a, b, h) => {
      const s = seg(a, b);
      eb(St, s, 0, s.L, 0, h, -0.17, 0.17, C.block, 'fktlr');
      for (let y = 0.4; y < h - 0.1; y += 0.4) { fq(St, s, 0, s.L, y - 0.01, y + 0.01, 0.174, C.joint); fq(St, { ...s, n: [-s.n[0], -s.n[1]] }, 0, s.L, y - 0.01, y + 0.01, 0.174, C.joint); }
      kit.collideBox(...at(s, s.L / 2, 0), s.L, 0.36, s.ry, h);
    };
    wall([246.6, -700.8], [254.0, -700.8], 3.4);
    wall([254.0, -700.8], [254.0, -707.8], 3.0);
    for (let x = 245.6; x < 256.5; x += 1.5) beam(Mt, [x, 3.62, -707.5], [x, 3.62, -699.9], 0.1, 0.22, C.white);
    for (const z of [-700.3, -703.6]) beam(Mt, [244.6, 3.83, z], [256.8, 3.83, z], 0.12, 0.2, C.white);
    { const P0 = [244.9, -700.2]; geo(Mt, kit.box(0.2, 3.9, 0.2, P0[0], 0, P0[1]), C.white); kit.collideCircle(P0[0], P0[1], 0.15, 3.9); }
  }

  // ---------------------------------------------------------------- courtyard: west-wing glass bay, inner faces of the south range
  curtain(E(182.3, -772.7));
  curtain(E(177.9, -726.8), { colonnade: true, doorAt: 2 });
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
      curtain(s, { y0, y1: EAVE - 0.4, glass: true, mod: 1.45, fins: b !== 1 });
      // (all of it ends under the eave: the bays reach further out than the roof slab does)
      eb(St, e, ub, ub + RT, PL.top + 0.25, EAVE - 0.02, -0.1, KOb + 0.3, C.lime, 'flrt');            // limestone return
      eb(St, e, ua, ub, EAVE - 0.4, EAVE - 0.02, -0.1, 0.05, C.lime, 'f');
      const capT = (y0c, y1c, col) => { const r = [at(e, ua - 0.05, 0.05), at(e, ub, KOb + 0.12), at(e, ub, -0.1)]; geo(St, kit.extrude(r, y0c, y1c), col); };
      capT(EAVE - 0.4, EAVE - 0.02, C.lime);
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
  street(E(238.0, -758.5), { ...WING, u0: TW - 1.4 });

  // ---------------------------------------------------------------- limestone towers with glass lanterns and hat roofs
  function tower(cx, cz, w, d, ry, h, slots) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const Pl = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    geo(St, kit.box(w, h, d, cx, 0, cz, ry), C.lime);
    for (const y of [BELT0, COR0]) geo(St, kit.box(w + 0.24, 0.42, d + 0.24, cx, y, cz, ry), C.cope);
    for (let y = 1.25; y < h - 0.8; y += 1.25) if (Math.abs(y - BELT0 - 0.2) > 0.5 && Math.abs(y - COR0 - 0.2) > 0.5) geo(St, kit.box(w + 0.01, 0.025, d + 0.01, cx, y, cz, ry), C.pjoint);   // panel joints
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

  { // Goodwin stair tower: limestone, small stair windows on its south face, a tall slot facing the street, a hat roof
    const cx = 254.33, cz = -733.23, ry = 0.225, w = 6.0, d = 4.4, c = Math.cos(ry), s = Math.sin(ry);
    tower(cx, cz, w, d, ry, 17.6, [[w / 2 + 0.01, 0.7, 1, 0]]);
    for (const y of [2.4, 6.6, 10.7, 14.8]) { const lx = 1.6, lz = d / 2 + 0.03; geo(Gl, kit.box(0.55, 1.05, 0.08, cx + lx * c + lz * s, y, cz - lx * s + lz * c, ry), C.glass); }
  }

  // ---------------------------------------------------------------- glass core (cut where a terrace is set back)
  for (let i = 0; i < N; i++) {
    const a = IN[i], b = IN[(i + 1) % N], e = edge(i), cut = coreCut.get(i);
    const pt = (f, y) => [a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f];
    const pane = (f0, f1, y1) => { if (f1 - f0 > 1e-4) quad(Gl, pt(f0, 0), pt(f1, 0), pt(f1, y1), pt(f0, y1), N3(e), coreCol[i]); };
    if (!cut) { pane(0, 1, EAVE); continue; }
    const f0 = Math.max(0, cut[0] / e.L), f1 = Math.min(1, cut[1] / e.L);
    pane(0, f0, EAVE); pane(f0, f1, cut[2]); pane(f1, 1, EAVE);
  }

  // ---------------------------------------------------------------- roof: fascia/soffit slab, low hipped standing-seam roofs
  // (the south range's roof splits in two over the terrace notch)
  const roofRing = [[241.4, -702.3], [205.5, -700.9], [205.5, -704.8], [200.2, -704.8], [200.2, -700.8], [182.8, -700.6], [161.8, -701.3], [161.6, -706.0], [148.3, -705.6],
    [147.9, -770.4], [182.3, -771.6], [179.4, -750.7], [177.9, -726.8], [187.6, -726.9], [200.7, -732.2], [201.6, -729.2],
    [218.9, -734.4], [214.5, -745.8], [238.0, -758.5], [244.0, -747.0], [249.6, -746.9], [249.6, -751.7], [253.0, -751.8], [253.4, -726.7], [253.7, -707.8],
    [245.1, -707.6]];
  {
    let g = kit.extrude(kit.offset(roofRing, OV), EAVE, SLAB); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals();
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
    quad(Mt, c0, c1, c2, c3, [0, -1, 0], C.soffit);   // (its corners reach out over the eaves slab)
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
  hipR(148.3 - OV, NOTCH[0] + OV, -727.6 - OV, -700.6 + OV, 'x');         // south range (Stoughton), west of the notch
  hipR(NOTCH[1] - OV, 253.7 + OV, -727.6 - OV, -700.6 + OV, 'x');         // and east of it
  hipR(147.9 - OV, 177.9 + OV, -770.5 - OV, -714.0, 'z');                  // west wing
  hipR(244.0 - OV, 253.4 + OV, -747.2 - OV, -714.0, 'z');                  // Goodwin range
  hipR(249.6 - OV, 253.0 + OV, -751.8 - OV, -744.0, 'z');                  // and its north end block
  { // the wedge, aligned with its courtyard face
    const u0 = -1.3, u1 = UT - 0.2, o0 = -13.0, o1 = OV;
    const [cx, cz] = at(eA, (u0 + u1) / 2, (o0 + o1) / 2);
    hip(cx, cz, u1 - u0, o1 - o0, eA.ry, SLAB, 1.9);
  }

  // ---------------------------------------------------------------- collision
  kit.collidePoly(R, EAVE + 1);

  // ---------------------------------------------------------------- lettering: one canvas atlas, one mesh
  // (1) THOMAS M. SIEBEL CENTER FOR COMPUTER SCIENCE, incised serif capitals along the porch's back wall and on through
  //     the white wall past the corner (Street View: the inscription runs behind the south column onto that wall);
  // (2) the University of Illinois building sign north of the doors: a navy panel in a bronze frame on two posts,
  //     an orange Block I and "University of Illinois" in the header, "Siebel Center / for Computer Science".
  const AW = 2048, AH = 1024;
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let letterMat = null;
  if (cv) {
    cv.width = AW; cv.height = AH;
    const g2 = cv.getContext('2d');
    const tquad = (p0, p1, p2, p3, [x, y, w, h]) => {
      const u0 = x / AW, u1 = (x + w) / AW, v0 = 1 - (y + h) / AH, v1 = 1 - y / AH;
      TX.pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      TX.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    };
    // (1) the inscription: laid out once along a 2 x AW px line, drawn into two atlas strips
    const LINE = 'THOMAS M. SIEBEL CENTER FOR COMPUTER SCIENCE', SH = 160, IU0 = 6.4, IU1 = -4.1, IY0 = 2.76, IY1 = 3.16;
    const serif = (s) => `500 ${s}px "Trajan Pro", "Trajan Pro 3", Optima, "Hoefler Text", Georgia, "Times New Roman", serif`;
    const fs = 92; g2.font = serif(fs);
    const ws = [...LINE].map(ch => g2.measureText(ch).width), tw = ws.reduce((p, q) => p + q, 0);
    const sp = (2 * AW - 40 - tw) / (LINE.length - 1);
    for (let k = 0; k < 2; k++) {
      g2.save(); g2.beginPath(); g2.rect(0, k * SH, AW, SH); g2.clip();
      g2.font = serif(fs); g2.textBaseline = 'middle';
      let x = 20 - k * AW;
      [...LINE].forEach((ch, i) => {
        g2.fillStyle = 'rgba(232,226,212,0.95)'; g2.fillText(ch, x + 2, k * SH + SH / 2 + 3);      // the lit lower lip of the cut
        g2.fillStyle = 'rgba(92,86,76,0.98)'; g2.fillText(ch, x, k * SH + SH / 2);                  // the shadowed cut
        x += ws[i] + sp;
      });
      g2.restore();
    }
    const uM = (IU0 + IU1) / 2, o = 0.012;
    tquad(P(eW, IU0, IY0, o), P(eW, uM, IY0, o), P(eW, uM, IY1, o), P(eW, IU0, IY1, o), [0, 0, AW, SH]);
    tquad(P(eW, uM, IY0, o), P(eW, IU1, IY0, o), P(eW, IU1, IY1, o), P(eW, uM, IY1, o), [0, SH, AW, SH]);
    // (2) the campus sign face
    const SR = [1280, 352, 512, 640];
    {
      const [x, y, w, h] = SR, hh = h * 0.17;
      g2.fillStyle = '#13294b'; g2.fillRect(x, y, w, h);
      g2.fillStyle = '#c8ccd2'; g2.fillRect(x + w * 0.05, y + hh, w * 0.9, 4);
      // Block I
      const bx = x + w * 0.12, by = y + hh * 0.5, s = hh * 0.62;
      const I = [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.27], [0.2, -0.27], [0.2, 0.27], [0.5, 0.27], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.27], [-0.2, 0.27], [-0.2, -0.27], [-0.5, -0.27]];
      g2.beginPath(); I.forEach(([px, py], i) => { const X = bx + px * s * 0.8, Y = by + py * s; if (i) g2.lineTo(X, Y); else g2.moveTo(X, Y); }); g2.closePath();
      g2.fillStyle = '#e84a27'; g2.fill(); g2.lineWidth = 2; g2.strokeStyle = '#ffffff'; g2.stroke();
      g2.fillStyle = '#ffffff'; g2.textBaseline = 'middle'; g2.textAlign = 'left';
      g2.font = `600 ${Math.round(hh * 0.34)}px "Helvetica Neue", Arial, sans-serif`; g2.fillText('University of Illinois', x + w * 0.24, by + 2);
      const fit = (t, px, yy) => { let f = px; g2.font = `500 ${f}px "Helvetica Neue", Arial, sans-serif`; while (g2.measureText(t).width > w * 0.84 && f > 10) { f--; g2.font = `500 ${f}px "Helvetica Neue", Arial, sans-serif`; } g2.fillText(t, x + w * 0.08, yy); };
      fit('Siebel Center', 52, y + h * 0.38); fit('for Computer Science', 52, y + h * 0.47);
    }
    // the sign itself: bronze posts and frame, the face on its front
    {
      const [sx, sz] = at(eW, 16.2, 4.4), ry = -1.05, c = Math.cos(ry), s = Math.sin(ry);
      const L = (lx, y, lz) => [sx + lx * c + lz * s, y, sz - lx * s + lz * c];
      const W = 1.1, H = 1.375, Y0 = 0.85;
      geo(Mt, kit.box(W + 0.12, H + 0.12, 0.1, sx, Y0 - 0.06, sz, ry), C.bronze);
      for (const lx of [-W / 2 - 0.1, W / 2 + 0.1]) { const p = L(lx, 0, 0); geo(Mt, kit.box(0.1, Y0 + H + 0.12, 0.1, p[0], 0, p[2], ry), C.bronze); }
      geo(St, kit.box(W + 0.7, 0.08, 0.6, sx, 0, sz, ry), C.conc);
      tquad(L(-W / 2, Y0, 0.052), L(W / 2, Y0, 0.052), L(W / 2, Y0 + H, 0.052), L(-W / 2, Y0 + H, 0.052), SR);
      kit.collideBox(sx, sz, W + 0.4, 0.3, ry, 2.4);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    letterMat = fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.0, alphaTest: 0.4 }));
  }

  // ---------------------------------------------------------------- materials and meshes (4 draw calls + the lettering)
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
  const stone = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });   // smooth precast and limestone panels
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.64, metal: 0.32, vertexColors: true });
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(St), stone), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  if (letterMat && TX.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(TX.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(TX.uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, letterMat); m.castShadow = false; m.receiveShadow = true; group.add(m);
  }
  return { object: group };
}
