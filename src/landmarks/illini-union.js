// Illini Union: the 1941 Georgian Revival building on Green Street (H. L. Cheney) and the matching 1963 addition
// (Eggers & Higgins) that carried it south to the Main Quad. Rebuilt on the real massing (Dec 2026):
//  - GREEN STREET (north), the 1941 front: a 3-storey range with hipped slate roof and dormers, closed by two end
//    pavilions. The centre pavilion is three bays wide under a pediment with a carved oculus rosette and the north
//    clock cupola (open arched belfry); in front of it the portico, four pairs of Tuscan columns carrying the
//    Chippendale balcony, and behind them the three entrance doors (arched doorways with fanlights and lattice
//    sidelights, white double doors) with a lantern hanging in each bay. The ranges either side are four bays; the
//    west pavilion's north and court faces have oculus windows in the outer bays of the top floor; the east pavilion
//    (the Ballroom wing) has three tall round-arched windows rising through the second and third floors. In front: the
//    round paved plaza (dark inlaid ring) just inside the Green Street sidewalk, the long edged walk from it to the
//    portico, black lantern posts, the flagpole by the east pavilion. Side doors: the west vestibule by Altgeld (stoop and handrails) and the east door of the
//    Ballroom wing off the Green Street drive.
//  - The 1941 block is a U: its two end wings run south to the Diana Fountain court (west) and the court by Harker
//    Hall (east). Between them sits the Courtyard Cafe, a covered court only about 7.6 m high: a one-storey brick
//    arcade of round arches (French doors and windows, stone keystones, lanterns) on its west and east sides, a set-back
//    clerestory with louvres above, and maroon standing-seam roofs (three hipped lanterns and a long monitor). The
//    west arcade has a raised terrace with white railings, cafe tables, steps to the fountain and a ramp.
//  - The 1963 SOUTH BLOCK (Quad front) and the SW block are full 3-storey hipped blocks with dormers (the SW block,
//    Quad Shop / Tropical Smoothie, projects 7 m toward the Quad). Quad front: twelve window bays; on the ground floor
//    three wide segmental bow windows under the long second-floor balcony (on consoles, Chippendale railing with
//    medallions), and three arched French doors either side (the middle ones are the SW and SE foyer entrances), wall
//    lanterns, the south clock cupola. In front, the raised stone terrace (South Patio) with its turned-baluster
//    balustrade running unbroken across the front, cafe tables with white and orange umbrellas and blue chairs, steps
//    down at the west end by the SW block and an accessible ramp off the east end (it turns down toward the Quad
//    beside the balustrade, clear of Harker Hall's garden fence); then the brick plaza with granite planters and seat
//    ledges. There is no door on the Quad centre line: the centre is a bow window.
// Sources (reference only, nothing ships): union.illinois.edu building map "Main Level" (doors and ADA entrances on
// every side); OSM w137475374 (outline: the "pavilion" bump on Green St is the portico); Google Street View user
// photospheres (Green St forecourt Nov 2021, Quad terrace May 2021, Diana court Apr 2018) and Google satellite;
// Wikimedia Commons "Illini Union University of Illinois front.jpg", "...rear.jpg", "Illini Union - UIUC -
// DSC09100.JPG", "Illini Union of UI-Champaign - panoramio.jpg", "Uiuc union.JPG", "Urbana - Illini Union
// (4291384000).jpg", "UIUC student union.jpg"; UIHistories / Daily Illini (1941 range on Green St, 1963 addition to the
// south; the 1878 University Hall clock in the north cupola). The Diana Fountain itself is in quad-details.js.
// Entrances (world points, for the interior): scratchpad round7/union/entrances.json and ENTRANCES below.
// Mission hooks: ENTRANCES (exported, local uv) for the interior's doors or any quest that needs "meet at the Union
// door"; the South Patio tables and the Green Street plaza are natural meeting spots; the two cupolas carry clocks.
// Everything is modelled in a local frame (u east, v south) rotated ~1 deg to the outline.
import { GROUND } from '../layers.js';
import { raisedStrip } from '../surface.js';

export const meta = {
  name: 'Illini Union',
  osm: ['w137475374'],
  flyover: { r: 92, h: 24, y: 13, a0: -0.6, center: [-2, -208] },
};

const TH = 0.018, OX = -2.0, OZ = -228.0;   // local frame: world = R_y(TH) * (u, y, v) + (OX, 0, OZ)
const EAVE = 13.25, RISE = 9.0, RUN = 8.9;   // cornice top, roof rise and horizontal run
const PC = 0.63;                             // axis of the Green Street pavilion, portico and forecourt
const UC = 0.85;                             // axis of the Quad front
const CAFE = 7.6;                            // Courtyard Cafe roof deck
const TERR = 0.45;                           // Quad terrace and cafe terrace decks

// The real public entrances: local [u, v] on the wall, facing, door width (world points in the scratch file).
export const ENTRANCES = [
  { name: 'Green Street portico (3 doors)', uv: [[PC - 4.4, -44.1], [PC, -44.1], [PC + 4.4, -44.1]], facing: 'north', main: true },
  { name: 'Quad terrace, SW foyer', uv: [[UC - 16.7, 46.4]], facing: 'south', main: true },
  { name: 'Quad terrace, SE foyer (accessible)', uv: [[UC + 16.7, 46.4]], facing: 'south', main: true },
  { name: 'Diana court, Courtyard Cafe (two pairs of bays)', uv: [[-25.9, -5.93], [-25.9, -2.94], [-25.9, 12.01], [-25.9, 15.01]], facing: 'west' },
  { name: 'East side, Courtyard Cafe', uv: [[26.5, -6.25]], facing: 'east' },
  { name: 'West vestibule', uv: [[-48.2, -32.4]], facing: 'west' },
  { name: 'Ballroom wing east door', uv: [[43.7, -32.7]], facing: 'east' },
];

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const mk = () => ({ p: [], n: [], c: [], geos: [] });
  const B = mk(), T = mk(), R = mk(), G = mk();   // brick, trim (vertex coloured), slate roof, glass
  const toW = (u, v) => [OX + u * Math.cos(TH) + v * Math.sin(TH), OZ - u * Math.sin(TH) + v * Math.cos(TH)];
  const rs = (u0, v0, u1, v1, hw, h) => { const a = toW(u0, v0), b = toW(u1, v1); raisedStrip(a[0], a[1], b[0], b[1], hw, h); };
  const cbox = (u0, u1, v0, v1, h) => { const [cx, cz] = toW((u0 + u1) / 2, (v0 + v1) / 2); kit.collideBox(cx, cz, u1 - u0, v1 - v0, -TH, h); };

  // colours of the trim mesh
  const TRIM = '#ebe5d8', STONE = '#cdc6b6', DOOR = '#dcdfdc', BLACK = '#1f2221', BRASS = '#a58a52', MAROON = '#6b2a33', LOUV = '#a3a39b';
  const ORANGE = '#e8742a', CANVAS = '#f3f1ea', CHAIR = '#2b4fa8', BRICKP = '#86493a', PAVE = '#c4bdb0', INLAY = '#3f4247';
  let tcol = new THREE.Color(TRIM);
  const withCol = (hex, fn) => { const o = tcol; tcol = new THREE.Color(hex); fn(); tcol = o; };
  const addT = (g, hex) => T.geos.push(kit.tint(g, hex ?? '#' + tcol.getHexString()));

  // ---------------------------------------------------------------- low-level geometry
  function tri(m, a, b, c, n) {
    m.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let k = 0; k < 3; k++) { m.n.push(n.x, n.y, n.z); if (m === T) m.c.push(tcol.r, tcol.g, tcol.b); }
  }
  // planar polygon, fanned from pts[0]; flipped to face `hint`
  function poly(m, pts, hint) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; nx += (a.y - b.y) * (a.z + b.z); ny += (a.z - b.z) * (a.x + b.x); nz += (a.x - b.x) * (a.y + b.y); }
    const n = V(nx, ny, nz).normalize();
    if (hint && n.dot(hint) < 0) { pts = [pts[0], ...pts.slice(1).reverse()]; n.negate(); }
    for (let i = 1; i < pts.length - 1; i++) tri(m, pts[0], pts[i], pts[i + 1], n);
  }
  // axis-aligned box; faces: x X (−x/+x), y Y, z Z
  function abox(m, x0, x1, y0, y1, z0, z1, faces = 'xXyYzZ') {
    if (faces.includes('x')) poly(m, [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)], V(-1, 0, 0));
    if (faces.includes('X')) poly(m, [V(x1, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0)], V(1, 0, 0));
    if (faces.includes('y')) poly(m, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], V(0, -1, 0));
    if (faces.includes('Y')) poly(m, [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], UP);
    if (faces.includes('z')) poly(m, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0)], V(0, 0, -1));
    if (faces.includes('Z')) poly(m, [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], V(0, 0, 1));
  }
  // flat disc / ring lying on the ground (top face only)
  function gdisc(m, cx, cz, r0, r1, y, seg = 24) {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
      const o0 = V(cx + Math.cos(a) * r1, y, cz + Math.sin(a) * r1), o1 = V(cx + Math.cos(b) * r1, y, cz + Math.sin(b) * r1);
      if (r0 <= 0) poly(m, [V(cx, y, cz), o0, o1], UP);
      else poly(m, [V(cx + Math.cos(a) * r0, y, cz + Math.sin(a) * r0), o0, o1, V(cx + Math.cos(b) * r0, y, cz + Math.sin(b) * r0)], UP);
    }
  }

  // ---------------------------------------------------------------- facade frame
  // F = { axis: 'v' (wall plane v = at) | 'u' (plane u = at), at, out: ±1 (outward), s0, s1 (extent along the wall) }
  const fP = (F, s, y, d) => F.axis === 'v' ? V(s, y, F.at + F.out * d) : V(F.at + F.out * d, y, s);
  const fN = (F) => F.axis === 'v' ? V(0, 0, F.out) : V(F.out, 0, 0);
  const fS = (F) => F.axis === 'v' ? V(1, 0, 0) : V(0, 0, 1);
  const FR = (axis, at, out, s0, s1) => ({ axis, at, out, s0, s1 });
  // box in facade coords; faces: f front, k back, l (s=sA), r (s=sB), t top, b bottom
  function fbox(m, F, sA, sB, yA, yB, dA, dB, faces = 'flrtb') {
    const N = fN(F), S = fS(F);
    const q = (pts, h) => poly(m, pts, h);
    if (faces.includes('f')) q([fP(F, sA, yA, dB), fP(F, sB, yA, dB), fP(F, sB, yB, dB), fP(F, sA, yB, dB)], N);
    if (faces.includes('k')) q([fP(F, sA, yA, dA), fP(F, sB, yA, dA), fP(F, sB, yB, dA), fP(F, sA, yB, dA)], N.clone().negate());
    if (faces.includes('l')) q([fP(F, sA, yA, dA), fP(F, sA, yA, dB), fP(F, sA, yB, dB), fP(F, sA, yB, dA)], S.clone().negate());
    if (faces.includes('r')) q([fP(F, sB, yA, dA), fP(F, sB, yA, dB), fP(F, sB, yB, dB), fP(F, sB, yB, dA)], S);
    if (faces.includes('t')) q([fP(F, sA, yB, dA), fP(F, sB, yB, dA), fP(F, sB, yB, dB), fP(F, sA, yB, dB)], UP);
    if (faces.includes('b')) q([fP(F, sA, yA, dA), fP(F, sB, yA, dA), fP(F, sB, yA, dB), fP(F, sA, yA, dB)], V(0, -1, 0));
  }
  const frect = (m, F, sA, sB, yA, yB, d) => poly(m, [fP(F, sA, yA, d), fP(F, sB, yA, d), fP(F, sB, yB, d), fP(F, sA, yB, d)], fN(F));
  function fdisc(m, F, cs, cy, d, r, a0 = 0, a1 = Math.PI * 2, seg = 12) {
    const pts = [fP(F, cs, cy, d)];
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; pts.push(fP(F, cs + Math.cos(a) * r, cy + Math.sin(a) * r, d)); }
    if (a1 - a0 >= Math.PI * 2 - 1e-6) pts.pop();
    poly(m, pts, fN(F));
  }
  // a thin bar in the facade plane from (s0, y0) to (s1, y1)
  function fbar(m, F, s0, y0, s1, y1, w, d) {
    const L = Math.hypot(s1 - s0, y1 - y0) || 1, ns = -(y1 - y0) / L * w / 2, ny = (s1 - s0) / L * w / 2;
    poly(m, [fP(F, s0 - ns, y0 - ny, d), fP(F, s1 - ns, y1 - ny, d), fP(F, s1 + ns, y1 + ny, d), fP(F, s0 + ns, y0 + ny, d)], fN(F));
  }

  // one window / door opening in a wall of thickness t (reveals come from the piers and bands around it)
  //   w: { c, w, head, ws (glass/door foot), arch, keyArch, key, door, glazed (French door), blind (brick tympanum),
  //        hole (left open for a bow window), leaf (door colour) }
  function opening(F, w, sill, rowTop, t) {
    const a = w.c - w.w / 2, b = w.c + w.w / 2, r = w.w / 2, ws = w.ws ?? sill, hd = w.head;
    const top = hd + (w.arch ? r : 0);
    if (top < rowTop - 1e-3) fbox(B, F, a, b, top, rowTop, -t, 0, 'fb');
    if (w.hole) return;
    if (ws > sill + 1e-3) fbox(B, F, a, b, sill, ws, -t, 0, 'ft');
    const dB = -t + 0.06, dG = -t + 0.12, m = 0.1;
    withCol(w.door ? (w.leaf ?? TRIM) : TRIM, () => frect(T, F, a, b, ws, hd, dB));   // white frame / door leaf
    if (!w.door) {
      const mid = ws + (hd - ws) * 0.52;
      frect(G, F, a + m, b - m, ws + m, mid - 0.035, dG);
      frect(G, F, a + m, b - m, mid + 0.035, hd - (w.arch ? 0.03 : m), dG);
      const nb = w.w > 2.0 ? 2 : 1;                                  // glazing bars
      for (let k = 1; k <= nb; k++) { const s = a + w.w * k / (nb + 1); frect(T, F, s - 0.035, s + 0.035, ws + m, hd, dG + 0.01); }
      for (const f of [0.26, 0.76]) { const y = ws + (hd - ws) * f; frect(T, F, a + m, b - m, y - 0.03, y + 0.03, dG + 0.01); }   // muntins: white sash grid
      fbox(T, F, a - 0.09, b + 0.09, ws - 0.1, ws + 0.02, -t + 0.02, 0.07, 'ft');   // stone sill
    } else if (w.glazed) {                                            // French doors: two glazed leaves, a lock rail
      // white leaves: a solid lower panel, glass above in three rows of lites, and a transom light over the doors
      const tr = hd > ws + 2.6 ? hd - 0.5 : hd, g0 = ws + 0.62, g1 = tr - 0.13;
      frect(G, F, a + 0.14, w.c - 0.06, g0, g1, dB + 0.02);
      frect(G, F, w.c + 0.06, b - 0.14, g0, g1, dB + 0.02);
      for (const f of [1 / 3, 2 / 3]) { const y = g0 + (g1 - g0) * f; frect(T, F, a + 0.14, b - 0.14, y - 0.025, y + 0.025, dB + 0.03); }
      frect(T, F, a + w.w * 0.27 - 0.025, a + w.w * 0.27 + 0.025, g0, g1, dB + 0.03);
      frect(T, F, b - w.w * 0.27 - 0.025, b - w.w * 0.27 + 0.025, g0, g1, dB + 0.03);
      withCol(BRASS, () => { for (const s of [-1, 1]) fbox(T, F, w.c + s * 0.05 - 0.016, w.c + s * 0.05 + 0.016, ws + 0.88, ws + 1.28, dB + 0.05, dB + 0.09, 'flrtb'); });   // a pull on each leaf
      if (tr < hd) {
        frect(G, F, a + 0.12, b - 0.12, tr + 0.05, hd - 0.08, dB + 0.02);
        for (let k = 1; k < 4; k++) { const s = a + w.w * k / 4; frect(T, F, s - 0.025, s + 0.025, tr, hd, dB + 0.03); }
      }
    }
    if (w.arch) {
      if (w.blind) fdisc(B, F, w.c, hd, -t + 0.14, r, 0, Math.PI, 8);
      else { fdisc(T, F, w.c, hd, dB, r, 0, Math.PI, 8); fdisc(G, F, w.c, hd, dG, r - m, 0, Math.PI, 8); }
      const arc = []; for (let i = 0; i <= 8; i++) { const an = Math.PI * i / 8; arc.push([w.c + Math.cos(an) * r, hd + Math.sin(an) * r, an]); }
      // brick spandrels either side of the arch, then the curved reveal
      poly(B, [fP(F, b, top, 0), ...arc.slice(0, 5).map(p => fP(F, p[0], p[1], 0))], fN(F));
      poly(B, [fP(F, a, top, 0), ...arc.slice(4).map(p => fP(F, p[0], p[1], 0))], fN(F));
      for (let i = 0; i < 8; i++) {
        const p = arc[i], q = arc[i + 1], am = (p[2] + q[2]) / 2;
        const hint = fS(F).multiplyScalar(-Math.cos(am)).add(V(0, -Math.sin(am), 0));
        poly(B, [fP(F, p[0], p[1], 0), fP(F, q[0], q[1], 0), fP(F, q[0], q[1], -t), fP(F, p[0], p[1], -t)], hint);
      }
      if (w.keyArch) fbox(T, F, w.c - 0.2, w.c + 0.2, top - 0.3, top + 0.28, 0, 0.05, 'flrtb');
    }
    if (w.key) fbox(T, F, w.c - 0.24, w.c + 0.24, top, top + w.key, 0, 0.035, 'flr');
  }
  // a round (oculus) window laid on the wall: stone ring, glass, a cross bar and four keystones
  function oculus(F, c, cy, r) {
    fdisc(T, F, c, cy, 0.03, r + 0.16, 0, Math.PI * 2, 14);
    fdisc(G, F, c, cy, 0.05, r, 0, Math.PI * 2, 14);
    frect(T, F, c - 0.03, c + 0.03, cy - r, cy + r, 0.06);
    frect(T, F, c - r, c + r, cy - 0.03, cy + 0.03, 0.06);
    for (const [ds, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const s = c + ds * (r + 0.12), y = cy + dy * (r + 0.12);
      frect(T, F, s - (dy ? 0.12 : 0.1), s + (dy ? 0.12 : 0.1), y - (dy ? 0.1 : 0.12), y + (dy ? 0.1 : 0.12), 0.045);
    }
  }

  // a wall with bays of openings. rows: [{sill, head, w, arch?, key?}], top: wall top.
  // opt: cs (explicit bay centres) or n (even bays), y0 (wall foot), win(ri, i, n) -> per-opening overrides
  //      ({ none } solid, { oc } oculus over solid wall, { hole } left open, any opening() field)
  function facade(F, rows, top, opt = {}) {
    const { s0, s1 } = F, L = s1 - s0, t = 0.42;
    let cs = opt.cs;
    if (!cs) {
      const n = opt.n ?? (L < 2.5 ? 0 : Math.max(1, Math.round((L - 1.0) / 3.3)));
      cs = []; for (let i = 0; i < n; i++) cs.push(s0 + (i + 0.5) * L / n);
    }
    const y0 = opt.y0 ?? 0;
    if (!cs.length) { fbox(B, F, s0, s1, y0, top, -t, 0, 'f'); return; }
    // A strip that runs the whole wall is straight, the piers between the windows each stand on the ground under them,
    // which is not quite level: a centimetre opened between the two here and there and showed what is behind, a row of
    // dashes. A lap of brick just behind the face, moving with the pier (a..b) and reaching past the joint, closes it.
    const lap = (a, b, lo, hi, over, under) => {   // (only where a strip runs over or under the row)
      if (L < 4) return;
      if (under) frect(B, F, a, b, lo - 0.03, lo + 0.006, -0.008);
      if (over) frect(B, F, a, b, hi - 0.006, hi + 0.03, -0.008);
    };
    let y = y0;
    rows.forEach((row, ri) => {
      const all = cs.map((c, i) => ({ c, ...row, ...(opt.win ? opt.win(ri, i, cs.length) : null) }));
      const wins = all.filter(w => !w.none && !w.oc);
      const rowTop = Math.max(row.head + (row.arch ? row.w / 2 : 0), ...wins.map(w => w.head + (w.arch ? w.w / 2 : 0)));
      if (row.sill > y + 1e-3) {   // the wall under the windows, open where a door goes down to its step
        let p = s0;
        for (const w of wins) if ((w.ws ?? row.sill) < row.sill - 1e-3) {
          const a = w.c - w.w / 2, b = w.c + w.w / 2;
          fbox(B, F, p, a, y, row.sill, -t, 0, p === s0 ? 'ftr' : 'ftlr');
          if (w.ws > y + 1e-3) fbox(B, F, a, b, y, w.ws, -t, 0, 'ft');
          p = b;
        }
        fbox(B, F, p, s1, y, row.sill, -t, 0, p === s0 ? 'ft' : 'ftl');
      }
      const under = row.sill > y + 0.04, over = (rows[ri + 1] ? rows[ri + 1].sill : top) > rowTop + 0.04;
      let e = s0;
      for (const w of wins) {
        const a = w.c - w.w / 2;
        if (a > e + 1e-3) { fbox(B, F, e, a, row.sill, rowTop, -t, 0, e === s0 ? 'fr' : 'flr'); lap(e, a, row.sill, rowTop, over, under); }
        e = w.c + w.w / 2; lap(a, e, row.sill, rowTop, over, false);
      }
      if (s1 > e + 1e-3) { fbox(B, F, e, s1, row.sill, rowTop, -t, 0, e === s0 ? 'f' : 'fl'); lap(e, s1, row.sill, rowTop, over, under); }
      for (const w of wins) opening(F, w, row.sill, rowTop, t);
      for (const w of all) if (w.oc) oculus(F, w.c, (row.sill + row.head) / 2, w.ocr ?? 0.62);
      y = rowTop;
    });
    if (top > y + 1e-3) fbox(B, F, s0, s1, y, top, -t, 0, 'f');
  }

  // facade frames for each edge of an axis-aligned ring; outward side found by point-in-polygon
  function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  function edges(r) {
    return r.map((p, i) => {
      const q = r[(i + 1) % r.length];
      const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (alongU) return { axis: 'v', at: mz, out: pip(mx, mz + 0.3, r) ? -1 : 1, s0: Math.min(p[0], q[0]), s1: Math.max(p[0], q[0]) };
      return { axis: 'u', at: mx, out: pip(mx + 0.3, mz, r) ? -1 : 1, s0: Math.min(p[1], q[1]), s1: Math.max(p[1], q[1]) };
    });
  }
  const isE = (F, axis, at, sm) => F.axis === axis && Math.abs(F.at - at) < 0.05 && (sm === undefined || (F.s0 < sm && F.s1 > sm));
  const band = (m, ring, y0, y1, off) => m.geos.push(kit.extrude(kit.offset(ring, off), y0, y1));
  // limestone water table along one wall, broken at the doorways
  function wt(F, gaps = [], h = 0.9, d = 0.07) {
    let e = F.s0 - 0.07;
    for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a > e) fbox(T, F, e, a, 0, h, 0, d, 'ftlr'); e = Math.max(e, b); }
    if (F.s1 + 0.07 > e) fbox(T, F, e, F.s1 + 0.07, 0, h, 0, d, 'ftlr');
  }
  const bands = (ring, gaps = () => []) => {
    edges(ring).forEach(F => wt(F, gaps(F)));
    band(T, ring, 4.65, 4.95, 0.07);      // belt course
    band(T, ring, 12.3, 12.6, 0.06);      // frieze
    band(T, ring, 12.6, 12.85, 0.22);     // bed mould
    band(T, ring, 12.85, EAVE, 0.45);     // modillion cornice
  };

  // truncated hip roof over a rectangle (eave at y, deck at y + h)
  function hip(m, u0, u1, v0, v1, y, h, run) {
    const ru = Math.min(run, (u1 - u0) / 2 - 0.3), rv = Math.min(run, (v1 - v0) / 2 - 0.3);
    const a = [V(u0, y, v0), V(u1, y, v0), V(u1, y, v1), V(u0, y, v1)];
    const b = [V(u0 + ru, y + h, v0 + rv), V(u1 - ru, y + h, v0 + rv), V(u1 - ru, y + h, v1 - rv), V(u0 + ru, y + h, v1 - rv)];
    const hints = [V(0, 1, -1), V(1, 1, 0), V(0, 1, 1), V(-1, 1, 0)];
    for (let i = 0; i < 4; i++) poly(m, [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], hints[i]);
    poly(m, b, UP);
  }

  // Chippendale-style railing along an axis-aligned line: posts, rails and a cross (or ring) in each bay
  function railing(m, p, q, y0, h, rings = false) {
    const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
    const L = alongU ? Math.abs(q[0] - p[0]) : Math.abs(q[1] - p[1]);
    const nB = Math.max(1, Math.round(L / 1.3)), bw = L / nB;
    const at = (s) => alongU ? [Math.min(p[0], q[0]) + s, p[1]] : [p[0], Math.min(p[1], q[1]) + s];
    const rail = (yA, yB, th) => {
      const [x0, z0] = at(0), [x1, z1] = at(L);
      abox(m, Math.min(x0, x1) - (alongU ? 0 : th), Math.max(x0, x1) + (alongU ? 0 : th), yA, yB, Math.min(z0, z1) - (alongU ? th : 0), Math.max(z0, z1) + (alongU ? th : 0), alongU ? 'yYzZ' : 'xXyY');
    };
    rail(y0 + h - 0.1, y0 + h, 0.07); rail(y0 + 0.08, y0 + 0.16, 0.05);
    const dl = Math.hypot(bw, h - 0.26), da = Math.atan2(h - 0.26, bw);
    for (let i = 0; i <= nB; i++) {
      const [x, z] = at(i * bw);
      abox(m, x - 0.07, x + 0.07, y0, y0 + h + 0.04, z - 0.07, z + 0.07, 'xXYzZ');
      if (i === nB) continue;
      const [cx, cz] = at((i + 0.5) * bw);
      if (!rings) for (const sg of [-1, 1]) {
        const g = new THREE.BoxGeometry(dl, 0.04, 0.04).rotateZ(sg * da);
        if (!alongU) g.rotateY(Math.PI / 2);
        m.geos.push(g.translate(cx, y0 + 0.16 + (h - 0.26) / 2, cz));
      }
      if (rings) {   // the medallion in the middle of each bay
        const g = new THREE.TorusGeometry(0.24, 0.03, 2, 8);
        if (!alongU) g.rotateY(Math.PI / 2);
        m.geos.push(g.translate(cx, y0 + 0.16 + (h - 0.26) / 2, cz));
      }
    }
  }
  // white pipe railing (terrace and ramp guards): posts, top and mid rails
  function pipeRail(p, q, y0, y1 = y0) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.8));
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), dy = y1 - y0, sl = Math.atan2(dy, L);
    for (let i = 0; i <= n; i++) { const f = i / n; addT(kit.box(0.05, 1.0, 0.05, p[0] + (q[0] - p[0]) * f, y0 + dy * f, p[1] + (q[1] - p[1]) * f), TRIM); }
    for (const hh of [0.98, 0.5, 0.1]) {
      const g = new THREE.BoxGeometry(Math.hypot(L, dy), 0.04, 0.04).rotateZ(sl).rotateY(-ang);
      addT(g.translate((p[0] + q[0]) / 2, (y0 + y1) / 2 + hh, (p[1] + q[1]) / 2), TRIM);
    }
    const [ax, az] = toW(p[0], p[1]), [bx, bz] = toW(q[0], q[1]);
    kit.collideBox((ax + bx) / 2, (az + bz) / 2, L, 0.12, -(ang + TH), 1.0);
  }
  // stone balustrade (terrace): plinth, turned balusters, top rail, posts; with a collider
  function balustrade(p, q, y0 = 0) {
    const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
    const a = alongU ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]), b = alongU ? Math.max(p[0], q[0]) : Math.max(p[1], q[1]);
    const F = alongU ? { axis: 'v', at: p[1], out: 1 } : { axis: 'u', at: p[0], out: 1 };
    withCol(STONE, () => {
      fbox(T, F, a, b, y0, y0 + 0.24, -0.22, 0.22, 'fktlr');
      fbox(T, F, a, b, y0 + 0.84, y0 + 1.0, -0.2, 0.2, 'fktblr');
      const nP = Math.max(1, Math.round((b - a) / 3.2));
      for (let i = 0; i <= nP; i++) { const s = a + (b - a) * i / nP; fbox(T, F, s - 0.22, s + 0.22, y0, y0 + 1.08, -0.24, 0.24, 'fktlr'); }
      const nb = Math.round((b - a) / 0.42);
      for (let i = 0; i < nb; i++) {   // urn-shaped balusters: a fat belly between two necks
        const s = a + (b - a) * (i + 0.5) / nb, [x, z] = alongU ? [s, p[1]] : [p[0], s];
        addT(kit.cyl(0.055, 0.1, 0.6, x, y0 + 0.24, z, 4, true), STONE);
      }
    });
    const [cx, cz] = toW(alongU ? (a + b) / 2 : p[0], alongU ? p[1] : (a + b) / 2);
    kit.collideBox(cx, cz, alongU ? b - a : 0.45, alongU ? 0.45 : b - a, -TH, 1.1);
  }

  // ---------------------------------------------------------------- dormers (white fronts, arched sash, pedimented)
  function dormer(F, c) {
    fbox(R, F, c - 0.86, c + 0.86, 14.1, 16.5, -4.3, -0.95, 'lr');
    fbox(T, F, c - 0.9, c + 0.9, 14.1, 16.5, -1.02, -0.9, 'flr');
    frect(G, F, c - 0.45, c + 0.45, 14.75, 15.85, -0.88);
    fdisc(G, F, c, 15.85, -0.88, 0.45, 0, Math.PI, 6);
    fbox(T, F, c - 1.02, c + 1.02, 16.45, 16.62, -1.0, -0.82, 'fbt');
    poly(T, [fP(F, c - 1.05, 16.62, -0.84), fP(F, c + 1.05, 16.62, -0.84), fP(F, c, 17.36, -0.84)], fN(F));
    const S = fS(F);
    poly(R, [fP(F, c - 1.15, 16.58, -0.8), fP(F, c, 17.45, -0.8), fP(F, c, 17.45, -4.3), fP(F, c - 1.15, 16.58, -4.3)], S.clone().negate().add(UP));
    poly(R, [fP(F, c + 1.15, 16.58, -0.8), fP(F, c, 17.45, -0.8), fP(F, c, 17.45, -4.3), fP(F, c + 1.15, 16.58, -4.3)], S.clone().add(UP));
  }
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => n === 1 ? (a + b) / 2 : a + (b - a) * i / (n - 1));
  const DF = (axis, at, out) => ({ axis, at, out });
  const evenC = (s0, s1, n) => Array.from({ length: n }, (_, i) => s0 + (i + 0.5) * (s1 - s0) / n);

  // standard storeys
  const R3 = [
    { sill: 1.15, head: 3.95, w: 1.3, key: 0.7 },
    { sill: 5.65, head: 8.35, w: 1.3 },
    { sill: 9.45, head: 11.55, w: 1.22 },
  ];
  const TALL = { sill: 5.45, head: 10.15, w: 2.3, arch: true, keyArch: true };   // Ballroom windows (2nd + 3rd floors)
  const OC4 = (ri, i, n) => (ri === 2 && (i === 0 || i === n - 1)) ? { oc: true } : null;   // oculi in the outer top bays

  // ================================================================ 1941 range on Green Street (a U round the cafe)
  // the centre pavilion is 15.2 m (three bays), 0.5 m proud; the portico stands on the OSM "bump" in front of it
  const NR = [
    [-43.2, -51.0], [-25.1, -51.0], [-25.1, -43.6], [-7.0, -43.6], [-7.0, -44.1], [8.2, -44.1], [8.2, -43.6],
    [25.7, -43.6], [25.7, -51.2], [43.7, -51.2], [43.7, -14.2], [26.2, -14.2], [26.2, -25.0], [-25.1, -25.0],
    [-25.1, -13.4], [-43.2, -13.4],
  ];
  const PAVC = [PC - 4.4, PC, PC + 4.4];
  const EDOOR = evenC(-51.2, -14.2, 11)[5];   // the Ballroom wing's east door (corridor between rooms 103 and 104)
  edges(NR).forEach((F) => {
    if (isE(F, 'v', -44.1)) {          // centre pavilion: the three portico doors, then two storeys of three bays
      facade(F, [{ sill: 0, head: 2.85, w: 2.6, ws: 0, arch: true, door: true, leaf: DOOR }, R3[1], R3[2]], 13.0, { cs: PAVC });
      for (const c of PAVC) { withCol(STONE, () => frect(T, F, c - 0.66, c + 0.66, 8.72, 9.22, 0.02)); portal(F, c); }
    } else if (isE(F, 'v', -51.0)) facade(F, R3, 13.0, { n: 4, win: OC4 });                   // west pavilion, north
    else if (isE(F, 'v', -13.4)) facade(F, R3, 13.0, { n: 4, win: OC4 });                     // west wing, Diana court
    else if (isE(F, 'v', -14.2)) facade(F, R3, 13.0, { n: 4, win: OC4 });                     // east wing, east court
    else if (isE(F, 'v', -51.2)) facade(F, [R3[0], TALL], 13.0, { n: 3 });                    // Ballroom wing, north
    else if (isE(F, 'u', 25.7, -47)) facade(F, [R3[0], TALL], 13.0, { n: 1 });
    else if (isE(F, 'u', -25.1, -47)) facade(F, R3, 13.0, { n: 1 });
    else if (isE(F, 'v', -43.6)) facade(F, R3, 13.0, { n: 4 });                               // the two ranges
    else if (isE(F, 'v', -25.0) || isE(F, 'u', 26.2) || isE(F, 'u', -25.1)) {                 // above the cafe roof
      facade(F, [R3[2]], 13.0, { y0: CAFE - 0.1, n: F.axis === 'v' ? 12 : 3 });
    } else if (isE(F, 'u', 43.7)) {
      facade(F, R3, 13.0, { n: 11, win: (ri, i) => (ri === 0 && i === 5) ? { door: true, ws: 0, head: 2.9, w: 1.7, key: 0, leaf: DOOR, glazed: true } : null });
      const Fe = FR('u', 43.7, 1);
      fbox(T, Fe, EDOOR - 1.25, EDOOR + 1.25, 3.1, 3.32, 0, 0.45, 'flrtb');                   // hood on consoles
      poly(T, [fP(Fe, EDOOR - 1.3, 3.32, 0.4), fP(Fe, EDOOR + 1.3, 3.32, 0.4), fP(Fe, EDOOR, 3.95, 0.4)], fN(Fe));
      for (const s of [-1, 1]) fbox(T, Fe, EDOOR + s * 1.05 - 0.1, EDOOR + s * 1.05 + 0.1, 2.5, 3.1, 0, 0.3, 'flrb');
    } else facade(F, R3, 13.0);
  });
  bands(NR, F => isE(F, 'v', -44.1) ? PAVC.map(c => [c - 1.32, c + 1.32]) : isE(F, 'u', 43.7) ? [[EDOOR - 0.86, EDOOR + 0.86]] : []);

  // roofs: the range between the pavilions and the two end wings (their union forms the valleys)
  hip(R, -43.65, 44.15, -44.05, -24.55, EAVE, RISE, RUN);
  hip(R, -43.65, -24.65, -51.45, -12.95, EAVE, RISE, RUN);
  hip(R, 25.75, 44.15, -51.65, -13.75, EAVE, RISE, RUN);
  const DECK = EAVE + RISE;

  // ---------------------------------------------------------------- the portico doors: fanlight bars, sidelights, leaves
  function portal(F, c) {
    const dG = -0.42 + 0.13, hd = 2.85, r = 1.3;
    withCol(DOOR, () => {
      frect(T, F, c - 0.84, c - 0.02, 0.02, 2.55, -0.34); frect(T, F, c + 0.02, c + 0.84, 0.02, 2.55, -0.34);
    });
    frect(G, F, c - 0.62, c - 0.36, 1.55, 2.15, -0.33); frect(G, F, c + 0.36, c + 0.62, 1.55, 2.15, -0.33);
    for (const sg of [-1, 1]) {   // lattice sidelights
      const s0 = c + sg * 0.95, s1 = c + sg * 1.2;
      frect(G, F, Math.min(s0, s1), Math.max(s0, s1), 0.35, 2.6, -0.33);
      fbar(T, F, s0, 0.5, s1, 1.4, 0.04, -0.32); fbar(T, F, s1, 0.5, s0, 1.4, 0.04, -0.32);
      fbar(T, F, s0, 1.5, s1, 2.45, 0.04, -0.32); fbar(T, F, s1, 1.5, s0, 2.45, 0.04, -0.32);
    }
    frect(T, F, c - r, c + r, hd - 0.06, hd + 0.06, dG + 0.01);                       // transom bar
    for (let k = 1; k < 6; k++) { const an = Math.PI * k / 6; fbar(T, F, c, hd, c + Math.cos(an) * (r - 0.05), hd + Math.sin(an) * (r - 0.05), 0.05, dG + 0.01); }
    fdisc(T, F, c, hd, dG + 0.005, 0.42, 0, Math.PI, 6);                               // fan hub
  }

  // ---------------------------------------------------------------- north pediment and portico
  {
    const pu0 = -7.45, pu1 = 8.65, pc = 0.6, ph = 4.4, fz = -44.75;
    const L = Math.hypot(pc - pu0, ph), ang = Math.atan2(ph, pc - pu0);
    poly(T, [V(-7.0, EAVE, -44.15), V(8.2, EAVE, -44.15), V(pc, EAVE + ph - 0.2, -44.15)], V(0, 0, -1));   // tympanum
    for (const sgn of [-1, 1]) {   // raking cornices
      const g = new THREE.BoxGeometry(L + 0.5, 0.42, 0.62).rotateZ(sgn * -ang);
      g.translate(pc + sgn * (pc - pu0) / 2, EAVE + ph / 2 + 0.05, -44.35);
      T.geos.push(g);
    }
    const ry = EAVE + ph + 0.22;
    poly(R, [V(pu0 - 0.15, EAVE + 0.1, fz + 0.2), V(pc, ry, fz + 0.2), V(pc, ry, -37), V(pu0 - 0.15, EAVE + 0.1, -37)], V(-1, 2.5, 0));
    poly(R, [V(pu1 + 0.15, EAVE + 0.1, fz + 0.2), V(pc, ry, fz + 0.2), V(pc, ry, -37), V(pu1 + 0.15, EAVE + 0.1, -37)], V(1, 2.5, 0));
    const Fp = { axis: 'v', at: -44.15, out: -1 };
    fdisc(G, Fp, pc, EAVE + 1.75, 0.06, 0.6, 0, Math.PI * 2, 12);    // oculus rosette
    fdisc(T, Fp, pc, EAVE + 1.75, 0.03, 0.95, 0, Math.PI * 2, 12);
    for (let k = 0; k < 4; k++) { const an = Math.PI * k / 4; fbar(T, Fp, pc - Math.cos(an) * 0.6, EAVE + 1.75 - Math.sin(an) * 0.6, pc + Math.cos(an) * 0.6, EAVE + 1.75 + Math.sin(an) * 0.6, 0.05, 0.08); }

    // portico: four pairs of Tuscan columns (the outer pairs return to the wall), entablature, balcony railing
    const cu = PC, pv0 = -48.75, pv1 = -44.1;
    withCol(STONE, () => abox(T, cu - 7.47, cu + 7.47, 0, 0.06, pv0, pv1, 'Y'));           // paving under the portico
    const cols = [];
    for (const o of [7.0, 6.25, 2.55, 1.8]) { cols.push([cu - o, -48.2], [cu + o, -48.2]); }
    cols.push([cu - 7.0, -46.3], [cu + 7.0, -46.3]);
    for (const [x, z] of cols) {
      T.geos.push(kit.cyl(0.27, 0.31, 4.59, x, 0.36, z, 12, true));
      abox(T, x - 0.4, x + 0.4, 0.06, 0.36, z - 0.4, z + 0.4, 'xXYzZ');
      abox(T, x - 0.38, x + 0.38, 4.95, 5.15, z - 0.38, z + 0.38, 'xXyzZ');
      const [wx, wz] = toW(x, z); kit.collideCircle(wx, wz, 0.34, 5);
    }
    for (const s of [-7.0, 7.0]) abox(T, cu + s - 0.36, cu + s + 0.36, 0.06, 4.95, -44.55, -44.1, 'xXz');   // wall responds
    abox(T, cu - 7.47, cu + 7.47, 5.15, 6.0, pv0, pv1, 'xXyYz');
    abox(T, cu - 7.57, cu + 7.57, 5.85, 6.05, pv0 - 0.1, pv1, 'xXyYz');
    railing(T, [cu - 7.37, pv0 + 0.1], [cu + 7.37, pv0 + 0.1], 6.05, 1.0, true);
    railing(T, [cu - 7.37, pv0 + 0.1], [cu - 7.37, pv1], 6.05, 1.0);
    railing(T, [cu + 7.37, pv0 + 0.1], [cu + 7.37, pv1], 6.05, 1.0);
    for (const c of PAVC) {   // a lantern hanging in each bay
      addT(kit.box(0.03, 1.0, 0.03, c, 4.15, -46.6), BLACK);
      addT(kit.cyl(0.2, 0.15, 0.5, c, 3.65, -46.6, 6), BLACK);
      G.geos.push(kit.cyl(0.16, 0.12, 0.36, c, 3.72, -46.6, 6, true)); kit.lamp(c, 3.9, -46.6, 0.32, 22);
      addT(kit.cyl(0.02, 0.24, 0.18, c, 4.15, -46.6, 6), BLACK);
    }
  }

  // ================================================================ west vestibule (by Altgeld): stoop and handrails
  const VE = [[-48.2, -36.2], [-43.2, -36.2], [-43.2, -28.6], [-48.2, -28.6]];
  edges(VE).forEach((F) => {
    if (isE(F, 'u', -43.2)) return;
    facade(F, [{ sill: 0.9, head: 3.5, w: 1.3 }], 5.4, isE(F, 'u', -48.2)
      ? { n: 3, win: (ri, k) => k === 1 ? { door: true, arch: true, ws: 0.3, w: 1.8, head: 3.0, leaf: DOOR, glazed: true } : null } : { n: 1 });
  });
  edges(VE).forEach(F => { if (!isE(F, 'u', -43.2)) wt(F, isE(F, 'u', -48.2) ? [[-33.3, -31.5]] : [], 0.8, 0.06); });
  band(T, VE, 5.0, 5.6, 0.18);
  R.geos.push(kit.extrude(kit.offset(VE, -0.1), 5.6, 5.7));
  withCol(STONE, () => {   // stone stoop: landing and two steps down to the walk
    abox(T, -49.5, -48.2, 0, 0.3, -33.9, -30.9, 'xYzZ');
    abox(T, -49.85, -49.5, 0, 0.15, -33.9, -30.9, 'xYzZ');
  });
  rs(-48.85, -33.6, -48.85, -31.2, 0.65, 0.3); rs(-49.68, -33.6, -49.68, -31.2, 0.18, 0.15);
  for (const v of [-34.0, -30.8]) addT(new THREE.BoxGeometry(1.9, 0.05, 0.05).rotateZ(-0.16).translate(-49.0, 1.12, v), BLACK);

  // ================================================================ Courtyard Cafe: arcades, clerestory, maroon roofs
  {
    const AR = { sill: TERR, head: 2.9, w: 1.9, arch: true, keyArch: true, blind: true, ws: 1.0 };
    const arcade = (F, doorsAt, n, y0) => {
      const cs = evenC(F.s0, F.s1, n);
      facade(F, [{ ...AR, sill: y0 }], 5.3, { n, win: (ri, k) => doorsAt.includes(k) ? { door: true, glazed: true, ws: y0 } : null });
      wt(F, doorsAt.map(k => [cs[k] - 0.96, cs[k] + 0.96]), y0 + 0.3, 0.06);
      withCol(STONE, () => {
        fbox(T, F, F.s0, F.s1, 4.25, 4.5, 0, 0.12, 'ftb');
        fbox(T, F, F.s0, F.s1, 5.3, 5.45, -0.45, 0.07, 'ftb');
      });
      for (let k = 0; k < n; k++) if (doorsAt.includes(k)) {   // a lantern beside each pair of doors
        const s = cs[k] + 1.2;
        addT(new THREE.BoxGeometry(0.16, 0.42, 0.16).translate(...(F.axis === 'u' ? [F.at + F.out * 0.18, 2.75, s] : [s, 2.75, F.at + F.out * 0.18])), BLACK); kit.lamp(...(F.axis === 'u' ? [F.at + F.out * 0.24, 2.76, s] : [s, 2.76, F.at + F.out * 0.24]), 0.2, 12);
      }
    };
    const AW = FR('u', -25.9, -1, -13.4, 16.5), AE = FR('u', 26.5, 1, -14.2, 20.8);
    arcade(AW, [2, 3, 8, 9], 10, TERR);
    arcade(AE, [2], 11, 0);
    // clerestory, set back above the arcade roofs, with louvres
    for (const [F, s0, s1] of [[FR('u', -23.5, -1), -13.4, 20.8], [FR('u', 24.1, 1), -14.2, 20.8]]) {
      fbox(B, F, s0, s1, 5.0, CAFE, -0.3, 0, 'f');
      withCol(STONE, () => fbox(T, F, s0, s1, CAFE - 0.12, CAFE + 0.05, 0, 0.08, 'ft'));
      withCol(LOUV, () => { for (const c of lin(s0 + 3, s1 - 3, 6)) frect(T, F, c - 0.75, c + 0.75, 5.85, 6.55, 0.02); });
    }
    fbox(B, FR('v', -13.4, 1), -25.1, -23.5, 5.0, CAFE, -0.3, 0, 'f');
    fbox(B, FR('v', -14.2, 1), 24.1, 26.2, 5.0, CAFE, -0.3, 0, 'f');
    poly(R, [V(-25.9, 5.32, -13.4), V(-23.5, 5.32, -13.4), V(-23.5, 5.32, 16.5), V(-25.9, 5.32, 16.5)], UP);   // arcade roofs
    poly(R, [V(24.1, 5.32, -14.2), V(26.5, 5.32, -14.2), V(26.5, 5.32, 20.8), V(24.1, 5.32, 20.8)], UP);
    const deck = [[-25.1, -25.0], [26.2, -25.0], [26.2, -14.2], [24.1, -14.2], [24.1, 20.8], [-23.5, 20.8], [-23.5, -13.4], [-25.1, -13.4]];
    R.geos.push(kit.extrude(deck, CAFE - 0.2, CAFE));
    // three hipped lanterns and the long monitor, maroon standing-seam metal over louvred sides
    for (const u of [-9.6, -1.9, 7.2]) {
      withCol(LOUV, () => abox(T, u - 1.9, u + 1.9, CAFE, CAFE + 1.2, -20.4, -16.6, 'xXzZ'));
      withCol(MAROON, () => {
        const y = CAFE + 1.2, a = 2.15, h = 1.5;
        const c = [V(u - a, y, -18.5 - a), V(u + a, y, -18.5 - a), V(u + a, y, -18.5 + a), V(u - a, y, -18.5 + a)], top = V(u, y + h, -18.5);
        for (let i = 0; i < 4; i++) poly(T, [c[i], c[(i + 1) % 4], top], [V(0, 1, -1), V(1, 1, 0), V(0, 1, 1), V(-1, 1, 0)][i]);
      });
    }
    withCol(LOUV, () => abox(T, -20, 20, CAFE, CAFE + 0.9, -9.3, -6.7, 'xXzZ'));
    withCol(MAROON, () => {
      const y = CAFE + 0.9;
      poly(T, [V(-20.2, y, -9.5), V(20.2, y, -9.5), V(20.2, y + 1.1, -8.0), V(-20.2, y + 1.1, -8.0)], V(0, 1, -1));
      poly(T, [V(-20.2, y, -6.5), V(20.2, y, -6.5), V(20.2, y + 1.1, -8.0), V(-20.2, y + 1.1, -8.0)], V(0, 1, 1));
      poly(T, [V(-20.2, y, -9.5), V(-20.2, y, -6.5), V(-20.2, y + 1.1, -8.0)], V(-1, 0, 0));
      poly(T, [V(20.2, y, -9.5), V(20.2, y, -6.5), V(20.2, y + 1.1, -8.0)], V(1, 0, 0));
    });
    abox(G, -6, 6, CAFE, CAFE + 0.35, 2, 10, 'xXYzZ');   // flat skylight
  }

  // ================================================================ 1963 south block and SW block (Quad front)
  const SB = [[-25.0, 20.8], [26.6, 20.8], [26.6, 46.4], [-25.0, 46.4]];
  const SWB = [[-43.4, 16.5], [-25.0, 16.5], [-25.0, 53.7], [-43.4, 53.7]];
  const QC = [UC - 8.5, UC - 5.1, UC - 1.7, UC + 1.7, UC + 5.1, UC + 8.5];   // the six bays over the bow windows
  const QS = [13.4, 16.7, 20.0];                                               // and three either side
  const QCOL = [...QS.map(o => UC - o).reverse(), ...QC, ...QS.map(o => UC + o)];
  const FQ = FR('v', 46.4, 1, -25.0, 26.6);
  edges(SB).forEach((F) => {
    if (isE(F, 'v', 20.8)) facade(F, [R3[2]], 13.0, { y0: CAFE - 0.1, n: 13 });   // above the cafe roof
    else if (isE(F, 'u', 26.6)) facade(F, R3, 13.0, { n: 7 });
  });
  // Quad front: arched French doors either side of three bow windows, then two storeys of twelve bays
  facade(FQ, [{ sill: TERR, head: 3.0, w: 1.5, arch: true, keyArch: true, door: true, glazed: true, ws: TERR, key: 0 }], 4.65, {
    cs: [...QS.map(o => UC - o).reverse(), UC - 6.8, UC, UC + 6.8, ...QS.map(o => UC + o)],
    win: (ri, i) => (i >= 3 && i <= 5) ? { hole: true, w: 6.1, head: 3.95, arch: false, door: false } : null,
  });
  facade(FQ, [R3[1], R3[2]], 13.0, { cs: QCOL, y0: 4.65, win: (ri, i) => (ri === 0 && i >= 3 && i <= 8) ? { sill: 5.3 } : null });
  edges(SWB).forEach((F) => {
    if (isE(F, 'u', -25.0)) { facade({ ...F, s0: 46.4 }, R3, 13.0, { n: 2 }); facade({ ...F, s1: 20.8 }, [R3[2]], 13.0, { y0: CAFE - 0.1, n: 1 }); }   // (and its corner above the cafe roof)
    else facade(F, R3, 13.0, { n: isE(F, 'u', -43.4) ? 10 : 5 });
  });
  bands(SB, F => isE(F, 'v', 46.4) ? QS.flatMap(o => [[UC - o - 0.78, UC - o + 0.78], [UC + o - 0.78, UC + o + 0.78]]) : []); bands(SWB);
  hip(R, -25.45, 27.05, 20.35, 46.85, EAVE, RISE, RUN);
  hip(R, -43.85, -24.55, 16.05, 54.15, EAVE, RISE, RUN);

  // the bow windows: shallow segmental bays with a white cornice and many lights
  function bow(F, c, hw, pr, y0) {
    const N = 4, A = 0.85, Rr = hw / Math.sin(A), ctr = [c, pr - Rr];
    const pts = []; for (let k = 0; k <= N; k++) { const a = -A + 2 * A * k / N; pts.push([c + Rr * Math.sin(a), pr - Rr + Rr * Math.cos(a) - (pr - Rr + Rr * Math.cos(A))]); }
    const y1 = 3.6, y2 = 4.15;
    for (let k = 0; k < N; k++) {
      const [s0, d0] = pts[k], [s1, d1] = pts[k + 1];
      const len = Math.hypot(s1 - s0, d1 - d0), ns = (d1 - d0) / len, nd = -(s1 - s0) / len;
      const sg = ((s0 + s1) / 2 - ctr[0]) * ns + ((d0 + d1) / 2 - ctr[1]) * nd > 0 ? 1 : -1;
      const hint = fS(F).multiplyScalar(ns * sg).add(fN(F).multiplyScalar(nd * sg));
      const Q = (ya, yb, m, off = 0, a = 0, b = 1) => poly(m, [
        fP(F, s0 + (s1 - s0) * a + ns * sg * off, ya, d0 + (d1 - d0) * a + nd * sg * off), fP(F, s0 + (s1 - s0) * b + ns * sg * off, ya, d0 + (d1 - d0) * b + nd * sg * off),
        fP(F, s0 + (s1 - s0) * b + ns * sg * off, yb, d0 + (d1 - d0) * b + nd * sg * off), fP(F, s0 + (s1 - s0) * a + ns * sg * off, yb, d0 + (d1 - d0) * a + nd * sg * off)], hint);
      Q(y0, y0 + 0.4, T); Q(y0 + 0.4, y1, G); Q(y1, y2, T, 0.12);
      const np = Math.max(2, Math.round(len / 0.55));
      for (let j = 0; j <= np; j++) { const a = j / np, e = (j % 2 ? 0.04 : 0.075) / len; Q(y0 + 0.4, y1, T, 0.03, Math.max(0, a - e), Math.min(1, a + e)); }
      Q(2.92, 3.04, T, 0.03); Q(2.33, 2.39, T, 0.03); Q(1.72, 1.8, T, 0.03);   // heavy white sash grid as on the real bays
      poly(T, [fP(F, s0, y1, d0), fP(F, s1, y1, d1), fP(F, s1 + ns * sg * 0.12, y1, d1 + nd * sg * 0.12), fP(F, s0 + ns * sg * 0.12, y1, d0 + nd * sg * 0.12)], V(0, -1, 0));
    }
    poly(R, pts.map(([s, d]) => fP(F, s, y2, d + 0.12)), UP);
    const [cx, cz] = toW(c, 46.4 + pr / 2); kit.collideBox(cx, cz, hw * 2, pr, -TH, 4.2);
  }
  for (const c of [UC - 6.8, UC, UC + 6.8]) bow(FQ, c, 3.05, 1.0, TERR);
  // second-floor balcony on consoles, with the medallion railing
  {
    const a = UC - 9.8, b = UC + 9.8;
    fbox(T, FQ, a, b, 4.95, 5.3, 0, 1.15, 'flrtb');
    for (let s = a + 0.4; s <= b - 0.3; s += 1.63) fbox(T, FQ, s - 0.11, s + 0.11, 4.45, 4.95, 0, 0.85, 'flrb');
    railing(T, [a + 0.05, 47.5], [b - 0.05, 47.5], 5.3, 0.95, true);
    railing(T, [a + 0.05, 46.45], [a + 0.05, 47.5], 5.3, 0.95);
    railing(T, [b - 0.05, 46.45], [b - 0.05, 47.5], 5.3, 0.95);
  }
  // wall lanterns between the bows and the doors, and at the ends
  for (const s of [UC - 10.7, UC + 10.7, UC - 22.3, UC + 22.3]) {
    addT(kit.box(0.08, 0.08, 0.32, s, 3.1, 46.56), BLACK);
    addT(kit.cyl(0.15, 0.11, 0.42, s, 2.75, 46.75, 6), BLACK); kit.lamp(s, 2.96, 46.77, 0.28, 16);
    addT(kit.cyl(0.02, 0.19, 0.16, s, 3.17, 46.75, 6), BLACK);
  }

  // ---------------------------------------------------------------- dormers
  const DQ = DF('v', 46.4, 1);
  QCOL.forEach(c => dormer(DQ, c));                                                       // Quad front
  lin(24.6, 42.6, 6).forEach(c => dormer(DF('u', 26.6, 1), c));                          // south block, east
  lin(-21.0, 22.8, 11).forEach(c => dormer(DF('v', 20.8, -1), c));                       // south block over the cafe
  lin(-20.6, 21.6, 10).forEach(c => dormer(DF('v', -25.0, 1), c));                       // 1941 range over the cafe
  lin(20.8, 49.4, 9).forEach(c => dormer(DF('u', -43.4, -1), c));                        // SW block, west
  lin(-38.4, -30.0, 3).forEach(c => { dormer(DF('v', 16.5, -1), c); dormer(DF('v', 53.7, 1), c); });
  [-22.3, -18.3, -13.8, -9.3, 10.4, 14.8, 19.1, 23.0].forEach(c => dormer(DF('v', -43.6, -1), c));   // Green St ranges
  lin(-47.8, -16.6, 8).forEach(c => dormer(DF('u', -43.2, -1), c));                      // west pavilion
  lin(-47.8, -16.6, 8).forEach(c => dormer(DF('u', 43.7, 1), c));                        // east pavilion
  for (const o of [-4.6, 0, 4.6]) {
    dormer(DF('v', -51.0, -1), -34.15 + o); dormer(DF('v', -13.4, 1), -34.15 + o);
    dormer(DF('v', -51.2, -1), 34.7 + o); dormer(DF('v', -14.2, 1), 34.7 + o);
  }

  // ---------------------------------------------------------------- chimneys
  for (const [x, z] of [[-34.15, -22.6], [-34.15, -41.9], [34.7, -22.6], [34.7, -41.9], [-14.0, 40.6], [14.6, 40.6], [-11.9, -34.3], [13.1, -34.3], [-34.4, 34.0], [-34.4, 43.0]]) {
    abox(B, x - 1.05, x + 1.05, 18.0, 26.2, z - 0.55, z + 0.55, 'xXzZ');
    abox(T, x - 1.2, x + 1.2, 25.0, 25.25, z - 0.7, z + 0.7, 'xXyYzZ');
    abox(T, x - 1.22, x + 1.22, 26.2, 26.55, z - 0.72, z + 0.72, 'xXyYzZ');
    abox(R, x - 0.8, x + 0.8, 26.55, 26.65, z - 0.3, z + 0.3, 'Y');
  }

  // ---------------------------------------------------------------- clock cupolas (north: open arched belfry; south: sash)
  const dome = new THREE.LatheGeometry([
    [1.66, 0], [1.62, 0.3], [1.45, 0.85], [1.08, 1.35], [0.62, 1.7], [0.28, 1.95], [0.14, 2.3], [0.0, 2.42],
  ].map(([x, y]) => new THREE.Vector2(x * 1.18, y * 1.1)), 12);
  function cupola(u, v, yd, arched) {
    const h1 = 2.08, h2 = 1.68;
    abox(T, u - h1, u + h1, yd - 2.5, yd + 3.7, v - h1, v + h1, 'xXzZ');
    const sides = [DF('v', v - h1, -1), DF('v', v + h1, 1), DF('u', u - h1, -1), DF('u', u + h1, 1)];
    for (const F of sides) {
      const c = F.axis === 'v' ? u : v;
      fdisc(G, F, c, yd + 1.95, 0.03, 0.9, 0, Math.PI * 2, 14);   // clock face
      fbox(T, F, c - h1 - 0.02, c - h1 + 0.36, yd - 2.5, yd + 3.7, 0, 0.09, 'flr');   // corner boards
      fbox(T, F, c + h1 - 0.36, c + h1 + 0.02, yd - 2.5, yd + 3.7, 0, 0.09, 'flr');
    }
    abox(T, u - h1 - 0.3, u + h1 + 0.3, yd + 3.7, yd + 4.1, v - h1 - 0.3, v + h1 + 0.3);
    abox(T, u - h2, u + h2, yd + 4.1, yd + 7.4, v - h2, v + h2, 'xXzZ');
    const bel = [DF('v', v - h2, -1), DF('v', v + h2, 1), DF('u', u - h2, -1), DF('u', u + h2, 1)];
    for (const F of bel) {
      const c = F.axis === 'v' ? u : v;
      if (arched) { frect(G, F, c - 0.6, c + 0.6, yd + 4.55, yd + 6.2, 0.03); fdisc(G, F, c, yd + 6.2, 0.03, 0.6, 0, Math.PI, 8); }
      else { frect(G, F, c - 0.62, c + 0.62, yd + 4.6, yd + 5.75, 0.03); frect(G, F, c - 0.62, c + 0.62, yd + 5.85, yd + 6.75, 0.03); }
      fbox(T, F, c - h2 - 0.1, c - h2 + 0.3, yd + 4.1, yd + 7.4, 0, 0.11, 'flr');   // corner pilasters
      fbox(T, F, c + h2 - 0.3, c + h2 + 0.1, yd + 4.1, yd + 7.4, 0, 0.11, 'flr');
    }
    abox(T, u - h2 - 0.4, u + h2 + 0.4, yd + 7.4, yd + 7.8, v - h2 - 0.4, v + h2 + 0.4);
    R.geos.push(dome.clone().translate(u, yd + 7.8, v));
    R.geos.push(new THREE.SphereGeometry(0.22, 8, 5).translate(u, yd + 10.55, v));
    R.geos.push(kit.cyl(0.05, 0.05, 1.95, u, yd + 10.5, v, 6, true));
    R.geos.push(new THREE.BoxGeometry(2.3, 0.08, 0.06).translate(u, yd + 12.4, v));          // weather vane arrow
    R.geos.push(new THREE.BoxGeometry(0.45, 0.32, 0.04).translate(u + 1.2, yd + 12.4, v));   // arrowhead
    R.geos.push(new THREE.BoxGeometry(0.55, 0.5, 0.04).translate(u - 1.1, yd + 12.45, v));   // tail
  }
  cupola(PC, -34.3, DECK, true);
  cupola(UC, 33.6, DECK, false);

  // ================================================================ Quad terrace (South Patio), tables, plaza
  {
    const v0 = 46.4, v1 = 53.6;
    withCol(STONE, () => {
      abox(T, -25.0, 26.6, 0, TERR, v0, v1, 'YZ');
      abox(T, 26.6, 28.35, 0, TERR, v0, 49.4, 'XYz');
      abox(T, -24.6, -21.8, 0, 0.3, v1, v1 + 0.3, 'xXYZ');            // west steps
      abox(T, -24.6, -21.8, 0, 0.15, v1 + 0.3, v1 + 0.6, 'xXYZ');
    });
    for (let v = v0 + 0.5; v < v1; v += 1.0) rs(-24.5, v, 26.1, v, 0.5, TERR);
    rs(27.45, 46.9, 27.45, 49.1, 0.85, TERR);
    rs(-24.4, v1 + 0.15, -22.0, v1 + 0.15, 0.15, 0.3); rs(-24.4, v1 + 0.45, -22.0, v1 + 0.45, 0.15, 0.15);
    balustrade([-21.6, 53.4], [26.4, 53.4], TERR);
    balustrade([26.4, 49.5], [26.4, 53.2], TERR);
    for (const u of [-24.45, -21.95]) addT(new THREE.BoxGeometry(0.05, 0.05, 1.1).rotateX(0.4).translate(u, TERR + 0.75, v1 + 0.35), TRIM);
    // accessible ramp off the east end: from the landing it runs down toward the Quad beside the balustrade return
    // (east of it is Harker Hall's garden fence), white pipe railing on the open side
    withCol(STONE, () => {
      const L = 6.0, a = 26.75, b = 28.35, r0 = 49.4;
      poly(T, [V(a, TERR, r0), V(a, 0.02, r0 + L), V(b, 0.02, r0 + L), V(b, TERR, r0)], UP);
      poly(T, [V(b, 0, r0), V(b, TERR, r0), V(b, 0, r0 + L)], V(1, 0, 0));
      for (let i = 0; i < 12; i++) rs(a + 0.2, r0 + 0.25 + 0.5 * i, b - 0.2, r0 + 0.25 + 0.5 * i, 0.25, TERR * (1 - (i + 0.5) / 12));
      pipeRail([b + 0.08, v0 + 0.1], [b + 0.08, r0], TERR, TERR); pipeRail([b + 0.08, r0], [b + 0.08, r0 + L], TERR, 0);
      pipeRail([a - 0.1, 53.35], [a - 0.1, r0 + L], TERR * 0.35, 0); pipeRail([26.7, v0 + 0.06], [b + 0.08, v0 + 0.06], TERR);
    });
    // cafe tables with umbrellas (white and orange) and blue chairs along the terrace
    const SETS = [[-18.2, 50.6, ORANGE], [-13.6, 51.6, ORANGE], [-9.4, 50.4, ORANGE], [-4.4, 51.9, CANVAS], [-1.4, 50.9, CANVAS],
      [2.6, 51.9, CANVAS], [5.6, 50.8, ORANGE], [9.0, 51.9, CANVAS], [11.6, 50.6, ORANGE], [14.4, 51.8, ORANGE], [18.0, 50.5, CANVAS], [21.6, 51.7, ORANGE]];
    for (const [u, v, c] of SETS) cafeSet(u, v, TERR, c, u * 0.7);
    // seat ledges in front, brick plaza and the two granite planters
    withCol(STONE, () => {
      for (const [a, b] of [[-12.6, -6.4], [-4.6, 5.6], [7.4, 13.6]]) { abox(T, a, b, 0, 0.42, 54.1, 54.65, 'xXYzZ'); cbox(a, b, 54.1, 54.65, 0.42); }
      for (const [a, b] of [[-17.6, -9.6], [11.6, 19.6]]) {
        abox(T, a, b, 0, 0.5, 55.2, 61.4, 'xXYzZ'); cbox(a, b, 55.2, 61.4, 0.5);
      }
    });
    withCol(BRICKP, () => abox(T, -9.4, 11.4, 0, GROUND.on(GROUND.over, 2), 53.6, 63.0, 'Y'));   // (laid across the paved apron of streets-union-quad.js: over its panels, under the games' rings)
    for (const [a, b] of [[-17.6, -9.6], [11.6, 19.6]]) for (const u of lin(a + 1.3, b - 1.3, 3)) for (const v of [56.8, 59.8]) {
      const [wx, wz] = toW(u, v); kit.shrub(wx, 0.5, wz, 0.8, 1.6, [0.85, 0.95, 0.85]);
    }
  }
  // one table with two chairs (and an umbrella), its seat height on deck y
  function cafeSet(u, v, y, umb, rot) {
    addT(kit.cyl(0.4, 0.4, 0.04, u, y + 0.72, v, 6), CHAIR);
    addT(kit.cyl(0.04, 0.05, 0.72, u, y, v, 4, true), BLACK);
    for (const a of [rot, rot + Math.PI]) {
      const cx = u + Math.cos(a) * 0.66, cz = v + Math.sin(a) * 0.66;
      addT(new THREE.BoxGeometry(0.44, 0.05, 0.44).rotateY(-a).translate(cx, y + 0.44, cz), CHAIR);
      addT(new THREE.BoxGeometry(0.04, 0.46, 0.44).rotateY(-a).translate(cx + Math.cos(a) * 0.21, y + 0.68, cz + Math.sin(a) * 0.21), CHAIR);
    }
    if (umb) {
      addT(kit.cyl(0.025, 0.025, 1.6, u, y + 0.74, v, 4, true), '#d8d6d0');
      addT(kit.cyl(0.05, 1.3, 0.45, u, y + 2.1, v, 8), umb);
    }
    const [wx, wz] = toW(u, v); kit.collideCircle(wx, wz, 0.45, 0.8);
  }

  // ================================================================ Diana court: the cafe terrace along the west arcade
  {
    const ua = -28.9, ub = -25.9, va = -12.6, vb = 15.6, vs = 4.0;   // deck, steps toward the fountain at vs
    withCol(STONE, () => {
      abox(T, ua, ub, 0, TERR, va, vb, 'xYzZ');
      abox(T, ua - 0.3, ua, 0, 0.3, vs - 1.5, vs + 1.5, 'xYzZ');
      abox(T, ua - 0.6, ua - 0.3, 0, 0.15, vs - 1.5, vs + 1.5, 'xYzZ');
      poly(T, [V(ua, TERR, 14.0), V(ua - 7, 0.02, 14.0), V(ua - 7, 0.02, 15.5), V(ua, TERR, 15.5)], UP);   // ramp to the south
      poly(T, [V(ua, 0, 14.0), V(ua - 7, 0, 14.0), V(ua, TERR, 14.0)], V(0, 0, -1));
    });
    for (const u of [-28.4, -27.4, -26.4]) rs(u, va + 0.2, u, vb - 0.2, 0.5, TERR);
    rs(ua - 0.15, vs - 1.4, ua - 0.15, vs + 1.4, 0.15, 0.3); rs(ua - 0.45, vs - 1.4, ua - 0.45, vs + 1.4, 0.15, 0.15);
    for (let i = 0; i < 14; i++) rs(ua - 0.25 - 0.5 * i, 14.15, ua - 0.25 - 0.5 * i, 15.35, 0.25, TERR * (1 - (i + 0.5) / 14));
    pipeRail([ua, va], [ua, vs - 1.55], TERR); pipeRail([ua, vs + 1.55], [ua, 13.95], TERR);
    pipeRail([ua, va], [ub, va], TERR);
    pipeRail([ua, 13.95], [ua - 7, 13.95], TERR, 0);
    for (const [u, v, c] of [[-27.6, -10.0, null], [-27.6, 0.2, null], [-27.6, 7.3, ORANGE], [-27.6, 9.6, CANVAS]]) cafeSet(u, v, TERR, c, Math.PI / 2);   // between the door pairs (v -6/-3, 12/15) and clear of the steps (v 2.5-5.5)
  }

  // ================================================================ Green Street forecourt: walk, round plaza, lamps, flag
  {
    const vp = -84.0;   // the round plaza sits just inside the Green Street sidewalk, the long walk runs from it to the portico
    withCol(PAVE, () => {
      abox(T, PC - 2.3, PC + 2.3, 0, 0.09, vp + 4.3, -48.8, 'Y');
      abox(T, PC - 2.3, PC + 2.3, 0, 0.09, -92.0, vp - 4.3, 'Y');
      gdisc(T, PC, vp, 0, 4.5, 0.095, 24);
    });
    withCol(INLAY, () => {
      gdisc(T, PC, vp, 3.05, 3.4, 0.107, 24);   // 12 mm over the paving disc
      for (const s of [-1, 1]) abox(T, PC + s * 2.3 - 0.18, PC + s * 2.3 + 0.18, 0, 0.1, vp + 4.4, -48.8, 'Y');   // dark edging
    });
    for (const [u, v] of [[PC - 9.6, -46.6], [PC + 9.6, -46.6], [PC - 6.6, vp + 1.0], [PC + 6.6, vp + 1.0]]) {
      addT(kit.cyl(0.16, 0.2, 0.7, u, 0, v, 6), BLACK);
      addT(kit.cyl(0.065, 0.075, 3.0, u, 0.7, v, 6, true), BLACK);
      addT(kit.cyl(0.13, 0.2, 0.1, u, 3.7, v, 6), BLACK);
      G.geos.push(kit.cyl(0.24, 0.17, 0.62, u, 3.8, v, 6, true));
      addT(kit.cyl(0.04, 0.3, 0.26, u, 4.42, v, 6), BLACK);
      const [wx, wz] = toW(u, v); kit.collideCircle(wx, wz, 0.2, 4);
    }
    // flagpole by the Ballroom wing, the flag stood out in the breeze
    const fu = 28.0, fv = -54.0, fh = 12.0;
    addT(kit.cyl(0.05, 0.1, fh, fu, 0, fv, 6, true), '#e2e2de');
    addT(new THREE.SphereGeometry(0.12, 6, 4).translate(fu, fh + 0.1, fv), '#c9a64a');
    for (let k = 0; k < 7; k++) addT(kit.box(2.4, 0.19, 0.02, fu + 1.25, fh - 0.4 - 0.19 * (k + 1), fv), k % 2 ? '#f4f4f0' : '#b3243a');
    addT(kit.box(1.0, 0.76, 0.03, fu + 0.55, fh - 1.18, fv), '#2a3a74');
    const [wx, wz] = toW(fu, fv); kit.collideCircle(wx, wz, 0.15, 4);
  }

  // ---------------------------------------------------------------- collision: the walls, open under the portico
  {
    const OUT = [[43.8, -14.1], [26.2, -14.6], [26.6, 46.5], [-24.9, 46.4], [-25.0, 53.8], [-43.4, 53.6], [-43.3, 16.5], [-26.0, 16.5],
      [-25.9, -13.4], [-43.3, -13.5], [-43.2, -28.6], [-48.2, -28.6], [-48.2, -36.2], [-42.9, -36.2], [-42.8, -50.9], [-25.1, -50.9],
      [-25.1, -43.7], [-7.0, -43.65], [-7.0, -44.1], [8.2, -44.1], [8.2, -43.5], [25.7, -43.4], [25.7, -51.4], [43.7, -50.7]];
    if (kit.uncollideFootprint(meta.osm[0]) > 0) kit.collidePoly(OUT.map(([u, v]) => toW(u, v)), 20);
  }

  // ---------------------------------------------------------------- assemble
  const P = kit.PALETTE;
  const mats = {
    B: kit.material({ color: '#874a38', top: '#914f3d', y0: 0, y1: 14, kind: 0 }),
    T: kit.material({ color: '#ffffff', kind: 2, rough: 0.7, vertexColors: true }),
    R: kit.material({ color: '#453e3a', kind: 6, rough: 0.7 }),
    G: kit.material({ color: P.glass, kind: 4 }),
  };
  const trimC = new THREE.Color(TRIM);
  const group = new THREE.Group();
  for (const [k, m] of Object.entries({ B, T, R, G })) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.n, 3));
    if (k === 'T') {
      g.setAttribute('color', new THREE.Float32BufferAttribute(m.c, 3));
      for (const q of m.geos) if (!q.attributes.color) kit.tint(q, '#' + trimC.getHexString());
    }
    const mesh = kit.merge([g, ...m.geos], mats[k], { shadow: k !== 'G' });
    group.add(mesh);
  }
  group.position.set(OX, 0, OZ);
  group.rotation.y = TH;
  group.updateMatrixWorld(true);
  return { object: group };
}
