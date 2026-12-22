// Harker Hall (built 1877-78 as the Chemical Laboratory; Nathan Clifford Ricker). Second Empire: red brick with
// cream-painted trim over a rock-faced limestone basement, under a grey slate mansard. Two tall storeys of round-
// arched windows in pairs, each under a cream hood mould with a keystone and label stops; brick pilaster strips at
// every corner; a stepped brick corbel band with drops, a cream frieze and a heavy cornice on paired brackets that
// breaks forward round the central pavilion of the south front. The pavilion has the door at the raised first floor
// (an arched double door with a fanlight between cream pilasters under a small zinc-roofed hood), reached by a long
// straight stone stair with cheek walls, posts and an iron handrail, flanked by two slim arched windows. The mansard
// has a band of light slate diamonds with red centres, pedimented dormers over the window pairs and a taller
// round-topped dormer over the pavilion; a low upper slope and small chimneys. In front: a little plaza with low
// curved brick walls capped in limestone, two brick piers with stone caps, ball finials and brass plaques, a raised
// planting bed, and a black iron fence along the front lawns. The plan follows OSM (front block, a slightly
// narrower middle, a rear block and a small rear wing); the sides and rear repeat the front's window rhythm.
import { FONT } from './facade-kit.js';
export const meta = { name: 'Harker Hall', osm: ['w60921443'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets
  const mk = () => ({ g: [], t: [] });
  const Gl = mk();                                    // glass + iron
  const BK = new Map(), TR = new Map(), RF = new Map();   // brick, trim and roof meshes are vertex coloured: a bucket per colour
  const kb = (hex) => { let b = BK.get(hex); if (!b) BK.set(hex, b = mk()); return b; };
  const tb = (hex) => { let b = TR.get(hex); if (!b) TR.set(hex, b = mk()); return b; };
  const rb = (hex) => { let b = RF.get(hex); if (!b) RF.set(hex, b = mk()); return b; };
  const Bk = kb('#83503f'), Pv = kb('#a39589');      // facing brick; brick-pattern pavers in the plaza
  const Cr = tb('#d6cba8'), Wh = tb('#e4ddcb'), Ls = tb('#bdb298'), Jt = tb('#857b68'), St = tb('#b9b1a3');
  const Wd = tb('#7f4728'), WdL = tb('#9a5c35'), Zn = tb('#868d90'), Brs = tb('#9b8549'), Jd = tb('#3a3020');
  const Sl = rb('#545e6c'), Dl = rb('#9fa4a6'), Dr = rb('#8a4a40');
  const RK = { p: [], c: [] };                        // rock-faced basement blocks (own per-vertex colours)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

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
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along it.
  // P(u, y, dep): dep > 0 is behind the face, dep < 0 in front.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in wall space: centred on u, from y0 up h, from zIn behind the face to zOut in front
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const g = new THREE.BoxGeometry(w, h, zOut + zIn); g.translate(u, y0 + h / 2, (zOut - zIn) / 2); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // raw box in wall space with only the listed faces (f front, b bottom, t top, l left, r right); z measured outward
  // small engraved capitals on a south-facing plaque at z, centred at x
  function plaque(text, x, y, h, pitch, z) {
    [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1] of FONT[ch] || []) {
      const w = pitch * 0.74, ox = x + (i - text.length / 2) * pitch + pitch * 0.13, a = [ox + x0 * w, y + y0 * h], b = [ox + x1 * w, y + y1 * h], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = h * 0.07, px = -(b[1] - a[1]) / L * t, py = (b[0] - a[0]) / L * t;
      quad(Jd, [a[0] + px, a[1] + py, z], [a[0] - px, a[1] - py, z], [b[0] - px, b[1] - py, z], [b[0] + px, b[1] + py, z], [0, 0, 1]);
    } });
  }
  function wb(M, fr, u0, u1, y0, y1, zb, zf, faces) {
    const P = (u, y, z) => fr.P(u, y, -z), n = fr.n, d = fr.d;
    if (faces.includes('f')) quad(M, P(u0, y0, zf), P(u1, y0, zf), P(u1, y1, zf), P(u0, y1, zf), n);
    if (faces.includes('b')) quad(M, P(u0, y0, zb), P(u1, y0, zb), P(u1, y0, zf), P(u0, y0, zf), [0, -1, 0]);
    if (faces.includes('t')) quad(M, P(u0, y1, zb), P(u1, y1, zb), P(u1, y1, zf), P(u0, y1, zf), [0, 1, 0]);
    if (faces.includes('l')) quad(M, P(u0, y0, zb), P(u0, y0, zf), P(u0, y1, zf), P(u0, y1, zb), [-d[0], 0, -d[2]]);
    if (faces.includes('r')) quad(M, P(u1, y0, zb), P(u1, y0, zf), P(u1, y1, zf), P(u1, y1, zb), d);
  }
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, s = h.seg || 8, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= s; i++) { const t = i / s * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g); }
  // brick wall face with openings; each opening gets reveals (brick unless revealM) and glass at depth D
  function wall(fr, u0, u1, y0, y1, holes, D = 0.22) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); Bk.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, dd = h.D ?? D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(h.revealM || Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.door) flat(Gl, fr, p, dd);
    }
  }
  // flat half-annulus standing proud of a wall (hood moulds, archivolts) with its outer edge closed
  function archRing(fr, u, ys, r0, r1, proud, M = Cr, seg = 8) {
    const pts = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; pts.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); }
    for (let i = seg; i >= 0; i--) { const t = i / seg * Math.PI; pts.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    flat(M, fr, pts, -proud);
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI;
      const a = [u + Math.cos(t0) * r1, ys + Math.sin(t0) * r1], b = [u + Math.cos(t1) * r1, ys + Math.sin(t1) * r1];
      quad(M, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], -proud), fr.P(a[0], a[1], -proud), [fr.d[0] * (a[0] - u), a[1] - ys, fr.d[2] * (a[0] - u)]);
    }
  }
  // white sash inside an arched opening: side and bottom rails, centre mullion, springing bar, glazing bars
  function sash(fr, h, D, bars) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.06, top = h.y1 + h.w / 2;
    const q = (u0, u1, y0, y1) => quad(Wh, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
    q(a, a + t, h.y0, h.y1); q(b - t, b, h.y0, h.y1); q(a, b, h.y0, h.y0 + t);
    q(h.u - 0.03, h.u + 0.03, h.y0, top - 0.03);
    q(a, b, h.y1 - 0.035, h.y1 + 0.035);
    for (let i = 1; i < bars; i++) { const y = h.y0 + (h.y1 - h.y0) * i / bars; q(a, b, y - 0.022, y + 0.022); }
  }
  // round-arched window: opening, sash, sill, hood mould with keystone (label stops are added per group by ears())
  const HR = 0.19;                                    // hood mould width
  function archWin(fr, holes, u, y0, ys, w, seg, bars = 3) {
    const h = { u, w, y0, y1: ys, arch: true, seg };
    holes.push(h); sash(fr, h, 0.22, bars);
    wb(Cr, fr, u - w / 2 - 0.13, u + w / 2 + 0.13, y0 - 0.12, y0, 0, 0.11, 'ftlr');
    archRing(fr, u, ys, w / 2 + 0.01, w / 2 + HR, 0.07, Cr, seg);
    wb(Cr, fr, u - 0.09, u + 0.09, ys + w / 2 - 0.02, ys + w / 2 + 0.26, 0, 0.1, 'ftlr');
    return h;
  }
  // label stops: a cream impost band at the springing, outside the openings of a group of arched windows
  function ears(fr, us, w, ys) {
    const pc = (a, b) => wb(Cr, fr, a, b, ys - 0.13, ys, 0, 0.075, 'fblr');
    pc(us[0] - w / 2 - HR - 0.13, us[0] - w / 2 - 0.01);
    for (let i = 0; i < us.length - 1; i++) pc(us[i] + w / 2 + 0.01, us[i + 1] - w / 2 - 0.01);
    pc(us[us.length - 1] + w / 2 + 0.01, us[us.length - 1] + w / 2 + HR + 0.13);
  }

  // ---------------------------------------------------------------- plan and levels (local = world metres)
  // OSM outline squared up; walked with the outside on the right (south front first, west to east)
  const RING = [[33.6, -186.4], [40.7, -186.4], [40.7, -184.7], [50.4, -184.7], [50.4, -186.4], [57.4, -186.4],
    [57.4, -196.15], [56.15, -196.15], [56.15, -210.9], [57.3, -210.9], [57.3, -221.5], [50.3, -221.5], [50.3, -224.4],
    [39.9, -224.4], [39.9, -221.5], [32.9, -221.5], [32.9, -212.5], [34.75, -212.5], [34.75, -196.15], [33.6, -196.15]];
  const N = RING.length;
  const XC = 45.55, ZP = -184.7;                      // pavilion centre line, pavilion face
  const STAIR_LAND = 3.0, STAIR_FOOT = ZP + 0.7 + 0.45 * 12 + STAIR_LAND;   // mid-flight landing; front of the bottom step
  const WT = 2.48, FL1 = 2.6;                         // top of the water table, first floor (door sill)
  const W1 = { y0: 3.0, ys: 5.35, w: 1.2 }, W2 = { y0: 7.75, ys: 10.1, w: 1.1 }, PAIR = 2.0;
  const CB0 = 11.88, FR0 = 12.05, EAVE = 13.6, CURB = 15.8, TOPY = CURB + 0.2, RUN = 0.8;
  const edges = RING.map((a, i) => {
    const b = RING[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]];
    return { a, b, L, d, n, fr: frame(a[0], a[1], n[0], n[1]) };
  });
  const convex = RING.map((p, i) => { const e0 = edges[(i - 1 + N) % N], e1 = edges[i]; return e0.d[0] * e1.d[1] - e0.d[1] * e1.d[0] < 0; });
  // window pairs (centre u along each edge); edge 2 is the pavilion front
  const LAY = { 0: [3.9], 4: [3.2], 5: [4.875], 7: [3.75, 11.0], 9: [5.3], 10: [3.85], 12: [2.85, 7.55], 14: [3.15], 15: [4.5], 17: [4.1, 12.25], 19: [4.875] };
  const UD = XC - 40.7;                               // door position along the pavilion front

  // ---------------------------------------------------------------- rock-faced basement
  const ROCK = (() => { const c = new THREE.Color('#a99b7d'); return [c.r, c.g, c.b]; })();
  function rq(a, b, c, d, hint, col) {
    const push = (p, q, r) => { RK.p.push(...p, ...q, ...r); RK.c.push(...col, ...col, ...col); };
    if (dot(crs(sub(b, a), sub(c, a)), hint) < 0) { push(a, c, b); push(a, d, c); } else { push(a, b, c); push(a, c, d); }
  }
  function rock(fr, a, b, c, d) {
    const k = 0.1, f = 0.165, e = 0.045;              // backing plane, block face, chamfer
    const P = (u, y, z) => fr.P(u, y, -z), n = fr.n, dd = fr.d;
    const j = 0.82 + rnd() * 0.3, w = (rnd() - 0.5) * 0.12;
    const col = [ROCK[0] * j * (1 + w), ROCK[1] * j, ROCK[2] * j * (1 - w)], dim = (s) => col.map(v => v * s);
    const A = P(a, c, k), B = P(b, c, k), C = P(b, d, k), D = P(a, d, k);
    const a2 = P(a + e, c + e, f), b2 = P(b - e, c + e, f), c2 = P(b - e, d - e, f), d2 = P(a + e, d - e, f);
    const m = P((a + b) / 2 + (rnd() - 0.5) * 0.2, (c + d) / 2 + (rnd() - 0.5) * 0.08, f + 0.035);   // pillowed face
    const fan = [[a2, b2, [n[0], -0.4, n[2]]], [b2, c2, [n[0] + dd[0] * 0.4, 0, n[2] + dd[2] * 0.4]], [c2, d2, [n[0], 0.4, n[2]]], [d2, a2, [n[0] - dd[0] * 0.4, 0, n[2] - dd[2] * 0.4]]];
    for (const [p, q, h] of fan) { const cc = dim(0.93 + 0.1 * dot(h, [0, 1, 0]) + 0.04 * (rnd() - 0.5)); const flip = dot(crs(sub(q, p), sub(m, p)), h) < 0; if (flip) RK.p.push(...p, ...m, ...q); else RK.p.push(...p, ...q, ...m); RK.c.push(...cc, ...cc, ...cc); }
    rq(A, B, b2, a2, [n[0], -1, n[2]], dim(0.78));
    rq(d2, c2, C, D, [n[0], 1, n[2]], dim(1.02));
    rq(A, a2, d2, D, [n[0] - dd[0], 0, n[2] - dd[2]], dim(0.86));
    rq(b2, B, C, c2, [n[0] + dd[0], 0, n[2] + dd[2]], dim(0.86));
  }
  const COURSES = [[0, 0.6], [0.6, 1.22], [1.22, 1.85], [1.85, 2.24]];
  function rusticate(fr, L, cs, ce, wins, skip, BL = 1.15) {
    const u0 = cs ? -0.1 : 0.1, u1 = ce ? L + 0.1 : L - 0.1;
    COURSES.forEach(([c, d], k) => {
      let segs = [[u0, u1]];
      const cut = (a, b) => { segs = segs.flatMap(([s, t]) => (b <= s || a >= t) ? [[s, t]] : [[s, Math.min(a, t)], [Math.max(b, s), t]].filter(([p, q]) => q - p > 0.1)); };
      if (skip) cut(skip[0], skip[1]);
      if (k === 1 || k === 2) for (const w of wins) cut(w.u - w.w / 2, w.u + w.w / 2);
      const brk = k === 3 ? wins.flatMap(w => [w.u - w.w / 2 - 0.24, w.u + w.w / 2 + 0.24]) : [];
      for (const [s, t] of segs) {
        const pts = [s, ...brk.filter(x => x > s + 0.2 && x < t - 0.2), t];
        for (let m = 0; m < pts.length - 1; m++) {
          const a = pts[m], b = pts[m + 1], len = b - a, n = Math.max(1, Math.round(len / (k === 0 ? BL * 1.25 : BL)));
          const cuts = [a]; for (let q = 1; q < n; q++) cuts.push(a + len * (q + (rnd() - 0.5) * 0.55) / n); cuts.push(b);
          for (let q = 0; q < cuts.length - 1; q++) rock(fr, cuts[q], cuts[q + 1], c, d);
        }
      }
    });
    // basement windows: dark glass on the backing with a white mullion and transom
    for (const w of wins) {
      const a = w.u - w.w / 2, b = w.u + w.w / 2, y0 = 0.6, y1 = 1.85;
      quad(Gl, fr.P(a, y0, -0.115), fr.P(b, y0, -0.115), fr.P(b, y1, -0.115), fr.P(a, y1, -0.115), fr.n);
      wb(Wh, fr, w.u - 0.025, w.u + 0.025, y0, y1, 0.115, 0.125, 'f');
      wb(Wh, fr, a, b, 1.3, 1.35, 0.115, 0.125, 'f');
    }
  }
  ext(Jt, RING, 0, 2.24, 0.1);                        // backing (shows in the joints)
  ext(Ls, RING, 2.2, 2.38, 0.2);                      // water table
  ext(Ls, RING, 2.38, WT, 0.13);

  // ---------------------------------------------------------------- facades
  const brackets = [];                                 // [fr, u] per bracket pair
  const dormers = [];                                  // [fr, u, kind]
  for (let i = 0; i < N; i++) {
    const { fr, L } = edges[i], cs = convex[i], ce = convex[(i + 1) % N];
    const seg = i <= 4 ? 8 : 6, holes = [], bw = [], pairs = LAY[i] || [];
    for (const u of pairs) {
      const us = [u - PAIR / 2, u + PAIR / 2];
      for (const uu of us) {
        archWin(fr, holes, uu, W1.y0, W1.ys, W1.w, seg);
        archWin(fr, holes, uu, W2.y0, W2.ys, W2.w, seg);
        bw.push({ u: uu, w: 0.95 });
      }
      ears(fr, us, W1.w, W1.ys); ears(fr, us, W2.w, W2.ys);
      dormers.push([fr, u, 0]);
    }
    let skip = null;
    if (i === 2) {                                     // pavilion front: door, slim windows, tall upper pair
      for (const s of [-1, 1]) {
        const u = UD + s * 2.9;
        archWin(fr, holes, u, 3.0, 5.65, 0.65, 8); ears(fr, [u], 0.65, 5.65);
        bw.push({ u, w: 0.55 });
        const u2 = UD + s * 1.18;
        archWin(fr, holes, u2, 7.85, 10.6, 1.2, 8); ears(fr, [u2], 1.2, 10.6);
      }
      holes.push({ u: UD, w: 1.75, y0: FL1, y1: 5.4, arch: true, seg: 8, door: true, D: 0.36, revealM: Cr });
      skip = [UD - 1.85, UD + 1.85];
      dormers.push([fr, UD, 1]);
    }
    wall(fr, 0, L, WT - 0.08, FR0 + 0.05, holes);
    rusticate(fr, L, cs, ce, bw, skip, i <= 4 || i === 5 || i === 19 ? 1.15 : 1.5);
    // corbel band dentils between the pilasters
    { const a = cs ? 0.9 : 0.08, b = ce ? L - 0.9 : L - 0.08, n = Math.floor((b - a) / 0.34);
      for (let k = 0; k <= n && b > a; k++) { const u = a + (b - a) * k / Math.max(1, n); wb(Bk, fr, u - 0.08, u + 0.08, CB0 - 0.24, CB0, 0, 0.1, 'fb'); }
      if ([0, 2, 4, 5, 19].includes(i)) for (let k = 0; k < n; k++) { const u = a + (b - a) * (k + 0.5) / n; if (pairs.concat(i === 2 ? [UD] : []).some(c => Math.abs(c - u) < 0.45)) continue; wb(Bk, fr, u - 0.08, u + 0.08, CB0 - 0.44, CB0 - 0.24, 0, 0.06, 'fb'); } }
    // bracket positions: over the pilasters, at the far ends, over each window pair, and no more than 5 m apart
    { let us = [];
      if (L < 3) { if (cs) us.push(0.4); if (ce) us.push(L - 0.4); }
      else { us.push(cs ? 0.4 : 0.32, ce ? L - 0.4 : L - 0.32, ...pairs); if (i === 2) us.push(UD); }
      us.sort((a, b) => a - b);
      for (let k = 0; k < us.length - 1; k++) if (us[k + 1] - us[k] > 5) us.splice(k + 1, 0, (us[k] + us[k + 1]) / 2);
      for (const u of us) brackets.push([fr, u, (cs && u < 0.8) || (ce && u > L - 0.8)]); }
  }
  // brick pilaster strips wrapping every outside corner
  for (let i = 0; i < N; i++) if (convex[i]) {
    const d0 = edges[(i - 1 + N) % N].d, d1 = edges[i].d, c = RING[i];
    const pts = [[-0.1, -0.75], [0.75, -0.75], [0.75, 0.1], [-0.1, 0.1]].map(([s, t]) => [c[0] + d1[0] * s + d0[0] * t, c[1] + d1[1] * s + d0[1] * t]);
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    bx(Bk, Math.min(...xs), Math.max(...xs), WT - 0.02, CB0, Math.min(...zs), Math.max(...zs));
  }

  // ---------------------------------------------------------------- corbel band, frieze and bracketed cornice
  ext(Bk, RING, CB0, FR0, 0.13);
  ext(Cr, RING, FR0, 13.1, 0.04);
  ext(Cr, RING, 12.6, 12.7, 0.12);
  ext(Cr, RING, 13.08, 13.4, 0.72);
  ext(Cr, RING, 13.4, EAVE, 0.8);
  for (const [fr, u, onPil] of brackets) {
    for (const s of [-1, 1]) {                         // a pair of tapering consoles under the corona
      const u0 = u + s * 0.11 - 0.055, u1 = u + s * 0.11 + 0.055, zb = 0.04, zf = 0.66, yT = 13.08, yB = 12.5, yF = 12.9;
      const P = (uu, y, z) => fr.P(uu, y, -z);
      quad(Cr, P(u0, yF, zf), P(u1, yF, zf), P(u1, yT, zf), P(u0, yT, zf), fr.n);
      quad(Cr, P(u0, yB, zb), P(u1, yB, zb), P(u1, yF, zf), P(u0, yF, zf), [fr.n[0], -1.4, fr.n[2]]);
      for (const [uu, sg] of [[u0, -1], [u1, 1]]) quad(Cr, P(uu, yB, zb), P(uu, yF, zf), P(uu, yT, zf), P(uu, yT, zb), [fr.d[0] * sg, 0, fr.d[2] * sg]);
    }
    wb(Cr, fr, u - 0.19, u + 0.19, 12.2, 12.5, 0.04, 0.12, 'fblr');          // cream drop on the frieze
    if (onPil) continue;
    wb(Bk, fr, u - 0.3, u + 0.3, CB0 - 0.44, CB0 - 0.24, 0, 0.1, 'fb');      // stepped brick pendant below
    wb(Bk, fr, u - 0.15, u + 0.15, CB0 - 0.64, CB0 - 0.44, 0, 0.1, 'fb');
  }
  // small modillions under the corona on the south front (between the brackets)
  for (const i of [0, 1, 2, 3, 4]) {
    const { fr, L } = edges[i];
    for (let u = 0.6; u < L - 0.4; u += 0.33) {
      if (brackets.some(([f, b]) => f === fr && Math.abs(b - u) < 0.3)) continue;
      wb(Cr, fr, u - 0.05, u + 0.05, 12.94, 13.08, 0.04, 0.3, 'fb');
    }
  }

  // ---------------------------------------------------------------- mansard roof
  const r0 = kit.offset(RING, 0.1), r1 = kit.offset(RING, 0.1 - RUN), r2 = kit.offset(RING, -2.4);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, n = edges[i].n;
    quad(Sl, [r0[i][0], EAVE, r0[i][1]], [r0[j][0], EAVE, r0[j][1]], [r1[j][0], CURB, r1[j][1]], [r1[i][0], CURB, r1[i][1]], [n[0], 0.4, n[1]]);
    quad(Sl, [r1[i][0], CURB, r1[i][1]], [r1[j][0], CURB, r1[j][1]], [r2[j][0], TOPY, r2[j][1]], [r2[i][0], TOPY, r2[i][1]], [n[0], 4, n[1]]);
  }
  { const g = new THREE.ShapeGeometry(new THREE.Shape(r2.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, TOPY, 0); Sl.g.push(g); }
  Zn.g.push(kit.extrude(kit.offset(RING, 0.15 - RUN), CURB - 0.05, CURB + 0.07, [kit.offset(RING, -0.08 - RUN)]));   // metal curb at the slope break
  // position on the steep slope of an edge, lifted off it along the slope normal
  const RISE = CURB - EAVE, SN = Math.hypot(RUN, RISE);
  const onSlope = (fr, u, y, off) => {
    const p = fr.P(u, y, -0.1 + (y - EAVE) / RISE * RUN), k = off / SN;
    return [p[0] + fr.n[0] * RISE * k, p[1] + RUN * k, p[2] + fr.n[2] * RISE * k];
  };
  function diamond(fr, u) {
    const yc = 14.75, hint = [fr.n[0] * RISE, RUN, fr.n[2] * RISE];
    for (const [M, hw, hh, off] of [[Dl, 0.4, 0.46, 0.025], [Dr, 0.16, 0.19, 0.045]])
      quad(M, onSlope(fr, u, yc - hh, off), onSlope(fr, u + hw, yc, off), onSlope(fr, u, yc + hh, off), onSlope(fr, u - hw, yc, off), hint);
  }
  for (const u of [5.4, 6.4]) diamond(edges[0].fr, u);
  for (const u of [0.7, 1.7]) diamond(edges[4].fr, u);
  for (const s of [-3.05, -1.55, 1.55, 3.05]) diamond(edges[2].fr, UD + s);
  for (let i = 5; i < N; i++) {
    const p = LAY[i]; if (!p) continue;
    const L = edges[i].L, us = [];
    if (p.length === 1) us.push(p[0] - 1.6, p[0] + 1.6);
    else { const m = (p[0] + p[1]) / 2, g = p[1] - p[0]; const n = Math.floor((g - 2.4) / 1.5); for (let k = 0; k <= n; k++) us.push(m + (k - n / 2) * 1.5); }
    for (const u of us) if (u > 1.0 && u < L - 1.0) diamond(edges[i].fr, u);
  }

  // dormers: local frame on the slope foot, x along the wall, y up, z outward
  function dframe(fr, u) {
    const o = fr.P(u, EAVE, -0.12), d = fr.d, n = fr.n;
    const L = (x, y, z) => [o[0] + d[0] * x + n[0] * z, o[1] + y, o[2] + d[2] * x + n[2] * z];
    const m = new THREE.Matrix4().makeBasis(new V3(...d), new V3(0, 1, 0), new V3(...n)).setPosition(o[0], o[1], o[2]);
    const sh = (M, pts, z = 0, holes = []) => { const s = shapeOf(pts); for (const h of holes) s.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b)))); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); g.applyMatrix4(m); M.g.push(g); };
    const lb = (M, x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.applyMatrix4(m); M.g.push(g); };
    return { L, m, d, n, sh, lb };
  }
  function dormerWindow(F, win, dz) {
    const p = holePts(win), np = p.length;
    for (let i = 0; i < np; i++) { const a = p[i], b = p[(i + 1) % np]; quad(Cr, F.L(a[0], a[1], 0), F.L(b[0], b[1], 0), F.L(b[0], b[1], -dz), F.L(a[0], a[1], -dz), [-F.d[0] * (a[0] + b[0]), -(a[1] + b[1] - win.y0 - win.y1), -F.d[2] * (a[0] + b[0])]); }
    F.sh(Gl, p, -dz);
    const q = (x0, x1, y0, y1) => quad(Wh, F.L(x0, y0, -dz + 0.02), F.L(x1, y0, -dz + 0.02), F.L(x1, y1, -dz + 0.02), F.L(x0, y1, -dz + 0.02), F.n);
    q(-0.028, 0.028, win.y0, win.y1 + win.w / 2 - 0.03); q(-win.w / 2, win.w / 2, win.y1 - 0.03, win.y1 + 0.03);
    F.lb(Cr, -win.w / 2 - 0.12, win.w / 2 + 0.12, win.y0 - 0.1, win.y0, -0.02, 0.1);
    return p;
  }
  function dormer(fr, u) {                            // pedimented dormer with an arched sash
    const F = dframe(fr, u), hw = 0.86, H = 1.72, BK = -2.1;
    const win = { u: 0, w: 0.86, y0: 0.27, y1: 1.06, arch: true, seg: 6 };
    F.sh(Cr, [[-hw, 0], [hw, 0], [hw, H], [-hw, H]], 0, [holePts(win)]);
    dormerWindow(F, win, 0.14);
    for (const k of [-1, 1]) quad(Sl, F.L(k * hw, 0, 0), F.L(k * hw, 0, BK), F.L(k * hw, H, BK), F.L(k * hw, H, 0), [k * F.d[0], 0, k * F.d[2]]);
    F.lb(Cr, -hw - 0.1, hw + 0.1, H, H + 0.14, -0.04, 0.14);                           // cornice
    tri(Cr, F.L(-hw, H + 0.14, 0), F.L(hw, H + 0.14, 0), F.L(0, H + 0.76, 0), F.n);     // tympanum
    for (const k of [-1, 1]) beam(Cr, F.L(k * (hw + 0.13), H + 0.12, 0.07), F.L(0, H + 0.88, 0.07), 0.16, 0.17, F.n);
    for (const k of [-1, 1]) quad(Sl, F.L(k * (hw + 0.16), H + 0.1, 0.1), F.L(k * (hw + 0.16), H + 0.1, BK), F.L(0, H + 0.94, BK), F.L(0, H + 0.94, 0.1), [k * F.d[0], 1.3, k * F.d[2]]);
    tri(Sl, F.L(-hw - 0.16, H + 0.1, BK), F.L(hw + 0.16, H + 0.1, BK), F.L(0, H + 0.94, BK), [-F.n[0], 0, -F.n[2]]);
  }
  function dormerC(fr, u) {                           // the taller round-topped dormer over the pavilion
    const F = dframe(fr, u), hw = 0.93, H = 1.7, BK = -2.1, seg = 8;
    const win = { u: 0, w: 0.96, y0: 0.38, y1: 1.42, arch: true, seg: 8 };
    const face = [[-hw, 0], [hw, 0]];
    for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; face.push([Math.cos(t) * hw, H + Math.sin(t) * hw]); }
    F.sh(Cr, face, 0, [holePts(win)]);
    dormerWindow(F, win, 0.14);
    for (const k of [-1, 1]) quad(Sl, F.L(k * hw, 0, 0), F.L(k * hw, 0, BK), F.L(k * hw, H, BK), F.L(k * hw, H, 0), [k * F.d[0], 0, k * F.d[2]]);
    // round hood: a cream archivolt with impost blocks, a slate barrel behind
    const ring = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; ring.push([Math.cos(t) * (hw + 0.17), H + Math.sin(t) * (hw + 0.17)]); }
    for (let i = seg; i >= 0; i--) { const t = i / seg * Math.PI; ring.push([Math.cos(t) * (hw - 0.04), H + Math.sin(t) * (hw - 0.04)]); }
    F.sh(Cr, ring, 0.1);
    for (const k of [-1, 1]) F.lb(Cr, k > 0 ? hw - 0.06 : -hw - 0.3, k > 0 ? hw + 0.3 : -hw + 0.06, H - 0.16, H, -0.04, 0.13);
    const R = hw + 0.17;
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI;
      const a = [Math.cos(t0) * R, H + Math.sin(t0) * R], b = [Math.cos(t1) * R, H + Math.sin(t1) * R];
      quad(Sl, F.L(a[0], a[1], 0.1), F.L(b[0], b[1], 0.1), F.L(b[0], b[1], BK), F.L(a[0], a[1], BK), [F.d[0] * (a[0] + b[0]), a[1] + b[1] - 2 * H, F.d[2] * (a[0] + b[0])]);
      quad(Cr, F.L(a[0], a[1], 0), F.L(b[0], b[1], 0), F.L(b[0], b[1], 0.1), F.L(a[0], a[1], 0.1), [F.d[0] * (a[0] + b[0]), a[1] + b[1] - 2 * H, F.d[2] * (a[0] + b[0])]);
      tri(Sl, F.L(0, H, BK), F.L(a[0], a[1], BK), F.L(b[0], b[1], BK), [-F.n[0], 0, -F.n[2]]);
    }
  }
  for (const [fr, u, kind] of dormers) (kind ? dormerC : dormer)(fr, u);
  // chimneys on the upper slope
  for (const [x, z] of [[36.9, -191.6], [54.2, -191.6], [36.4, -217.6], [54.2, -217.6]]) {
    bx(Bk, x - 0.45, x + 0.45, CURB, 17.0, z - 0.32, z + 0.32);
    bx(Cr, x - 0.53, x + 0.53, 17.0, 17.13, z - 0.4, z + 0.4);
  }

  // ---------------------------------------------------------------- the south door, its hood and the stair
  {
    const fr = edges[2].fr, u = UD;
    // archivolt and jambs round the door, transom, fanlight, panelled double doors
    archRing(fr, u, 5.4, 0.875, 1.08, 0.08, Cr, 8);
    for (const s of [-1, 1]) wb(Cr, fr, u + s * 0.98 - 0.105, u + s * 0.98 + 0.105, FL1, 5.4, 0, 0.08, 'flr');
    flat(Gl, fr, holePts({ u, w: 1.75, y0: 5.4, y1: 5.4, arch: true, seg: 8 }).slice(2), 0.36);
    wb(Cr, fr, u - 0.875, u + 0.875, 5.34, 5.46, -0.36, -0.3, 'fb');
    wb(Wd, fr, u - 0.875, u + 0.875, FL1, 5.34, -0.34, -0.34, 'f');
    for (const s of [-1, 1]) {
      const c = u + s * 0.44;
      wb(WdL, fr, c - 0.27, c + 0.27, 3.55, 5.15, -0.34, -0.31, 'fblrt');
      wb(WdL, fr, c - 0.27, c + 0.27, 2.8, 3.3, -0.34, -0.31, 'fblrt');
    }
    wb(Gl, fr, u - 0.02, u + 0.02, FL1, 5.34, -0.34, -0.325, 'f');
    // hood: two cream pilasters with capitals, an entablature with a cornice and a hipped zinc roof
    for (const s of [-1, 1]) { fbox(Cr, fr, u + s * 1.42, FL1, 0.28, 3.6, 0.24); fbox(Cr, fr, u + s * 1.42, 6.08, 0.4, 0.16, 0.32); }
    fbox(Cr, fr, u, 6.24, 3.62, 0.52, 0.6);
    fbox(Cr, fr, u, 6.76, 3.95, 0.14, 0.72);
    { const P = (uu, y, z) => fr.P(uu, y, -z), y0 = 6.9, y1 = 7.62;
      quad(Zn, P(u - 1.97, y0, 0.72), P(u + 1.97, y0, 0.72), P(u + 1.55, y1, 0.02), P(u - 1.55, y1, 0.02), [fr.n[0], 1, fr.n[2]]);
      for (const s of [-1, 1]) tri(Zn, P(u + s * 1.97, y0, 0.72), P(u + s * 1.97, y0, 0.02), P(u + s * 1.55, y1, 0.02), [fr.d[0] * s, 0.6, fr.d[2] * s]); }
    wb(Brs, fr, u + 1.9, u + 2.25, 4.0, 4.3, 0, 0.02, 'f');
  }
  {
    // stair: a landing at the door, then two flights of 6 risers with a landing between, out to the walk at the foot
    // (OSM steps w561273810 and the aerial: the stair runs some 9 m from the door)
    const xa = XC - 1.45, xb = XC + 1.45, zL = ZP + 0.7, RZ = 0.45, RY = 0.2;
    const zk = (k) => zL + RZ * k + (k >= 6 ? STAIR_LAND : 0);
    for (let k = 0; k <= 12; k++) bx(St, xa, xb, 0, FL1 - RY * k, ZP - 0.05, zk(k));
    const zF = zk(12);                                  // front of the bottom step
    const yM = FL1 - RY * 6 + 0.85, zM0 = zL + RZ * 6, zM1 = zk(6);   // cheek top along the landing
    const prof = [[ZP - 0.05, 0], [zF, 0], [zF, 1.0], [zM1, yM], [zM0, yM], [zL + 0.2, FL1 + 0.85], [ZP - 0.05, FL1 + 0.85]];
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? XC - 1.8 : XC + 1.45;
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: 0.35, bevelEnabled: false });
      g.applyMatrix4(new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(0, 1, 0), new V3(1, 0, 0)).setPosition(x0, 0, 0)); St.g.push(g);
      const xm = x0 + 0.175;
      beam(Ls, [xm, 1.06, zF - 0.02], [xm, yM + 0.06, zM1], 0.44, 0.12); beam(Ls, [xm, yM + 0.06, zM1], [xm, yM + 0.06, zM0], 0.44, 0.12);
      beam(Ls, [xm, yM + 0.06, zM0], [xm, FL1 + 0.91, zL + 0.17], 0.44, 0.12);
      bx(Ls, xm - 0.22, xm + 0.22, FL1 + 0.85, FL1 + 0.97, ZP - 0.05, zL + 0.25);
      bx(St, xm - 0.26, xm + 0.26, 0, 1.3, zF - 0.5, zF + 0.04);                      // bottom post
      bx(Ls, xm - 0.31, xm + 0.31, 1.3, 1.42, zF - 0.55, zF + 0.09);
      bx(St, xm - 0.26, xm + 0.26, FL1, FL1 + 1.25, ZP - 0.05, ZP + 0.45);             // top post at the door
      bx(Ls, xm - 0.31, xm + 0.31, FL1 + 1.25, FL1 + 1.37, ZP - 0.08, ZP + 0.5);
    }
    // iron handrail down the middle
    { const yL = FL1 - RY * 6, pts = [[zL + 0.1, FL1], [zM0, yL], [zM1, yL], [zF - 0.1, RY]];
      for (let i = 1; i < pts.length; i++) beam(Gl, [XC, pts[i - 1][1] + 0.92, pts[i - 1][0]], [XC, pts[i][1] + 0.92, pts[i][0]], 0.05, 0.05);
      for (const [z, y] of pts) bx(Gl, XC - 0.02, XC + 0.02, y - 0.12, y + 0.92, z - 0.02, z + 0.02); }
    kit.collideBox(XC, (ZP + zF) / 2, 3.65, zF - ZP, 0, FL1 + 0.8);
  }

  // ---------------------------------------------------------------- the little front plaza
  {
    const zP = STAIR_FOOT + 2.0, pw = 0.5, walls = {};  // pier line (south of the walk at the stair foot); pier half-width
    for (const s of [-1, 1]) {
      const x = XC + s * 3.05;
      bx(Bk, x - pw, x + pw, 0, 0.78, zP - pw, zP + pw);
      bx(Ls, x - pw - 0.08, x + pw + 0.08, 0.78, 0.96, zP - pw - 0.08, zP + pw + 0.08);
      bx(Bk, x - pw + 0.04, x + pw - 0.04, 0.96, 2.02, zP - pw + 0.04, zP + pw - 0.04);
      bx(Ls, x - pw - 0.06, x + pw + 0.06, 2.02, 2.3, zP - pw - 0.06, zP + pw + 0.06);
      Ls.g.push(new THREE.CylinderGeometry(0.2, 0.58 * Math.SQRT2 * 0.98, 0.2, 4, 1).rotateY(Math.PI / 4).translate(x, 2.4, zP));
      Ls.g.push(kit.cyl(0.13, 0.17, 0.12, x, 2.5, zP, 8));
      Ls.g.push(new THREE.SphereGeometry(0.31, 10, 7).translate(x, 2.92, zP));
      bx(Brs, x - 0.31, x + 0.31, 1.13, 1.72, zP + pw - 0.05, zP + pw - 0.01);
      for (const [text, y, h, p] of [['UNIVERSITY OF ILLINOIS', 1.58, 0.042, 0.0255], ['FOUNDATION', 1.5, 0.042, 0.03], ['HARKER HALL', 1.28, 0.07, 0.048]]) plaque(text, x, y, h, p, zP + pw - 0.004);
      kit.collideBox(x, zP, 1.2, 1.2, 0, 2.6);
      // low curved wall sweeping out and forward, brick with a limestone coping
      const n = 9, ax = 5.4, az = 3.2, pts = [];
      for (let k = 0; k <= n; k++) { const t = k / n * Math.PI / 2; pts.push([x + s * (pw + ax * Math.sin(t)), zP + 0.18 + az * (1 - Math.cos(t))]); }
      for (let k = 0; k < n; k++) {
        const [px, pz] = pts[k], [qx, qz] = pts[k + 1], L = Math.hypot(qx - px, qz - pz), ox = -(qz - pz) / L, oz = (qx - px) / L;
        for (const [w, y0, y1, M] of [[0.17, 0, 0.72, Bk], [0.24, 0.72, 0.86, Ls]]) {
          const a0 = [px - ox * w, y0, pz - oz * w], a1 = [qx - ox * w, y0, qz - oz * w], b0 = [px + ox * w, y0, pz + oz * w], b1 = [qx + ox * w, y0, qz + oz * w];
          const up = (p) => [p[0], y1, p[2]];
          quad(M, a0, a1, up(a1), up(a0), [-ox, 0, -oz]); quad(M, b0, b1, up(b1), up(b0), [ox, 0, oz]);
          quad(M, up(a0), up(a1), up(b1), up(b0), [0, 1, 0]);
          if (M === Ls) { quad(M, a0, a1, b1, b0, [0, -1, 0]); }
        }
        kit.collideBox((px + qx) / 2, (pz + qz) / 2, L + 0.1, 0.4, Math.atan2(qz - pz, qx - px), 0.9);
      }
      const [ex, ez] = pts[n];                         // end of the wall: close it with a stone block
      bx(Ls, ex - 0.26, ex + 0.26, 0, 0.92, ez - 0.05, ez + 0.3);
      const cx = x + s * pw, cz = zP + 0.18 + az;      // inner face of the wall, for the paving edge
      walls[s] = pts.map(([px, pz]) => { const dx = cx - px, dz = cz - pz, l = Math.hypot(dx, dz) || 1; return [px + dx / l * 0.15, pz + dz / l * 0.15]; });
    }
    // brick-paved plaza: from the stair foot between the piers and out between the curved walls
    { const W = walls[-1], E = walls[1], zS = Math.max(W[W.length - 1][1], E[E.length - 1][1]);
      const zF = STAIR_FOOT;
      const pv = [...W.slice().reverse(), [XC - 2.55, W[0][1]], [XC - 2.55, zP - 0.5], [XC - 1.8, zP - 0.5], [XC - 1.8, zF - 0.3],
        [XC + 1.8, zF - 0.3], [XC + 1.8, zP - 0.5], [XC + 2.55, zP - 0.5], [XC + 2.55, E[0][1]], ...E, [E[E.length - 1][0], zS], [W[W.length - 1][0], zS]];
      const g = new THREE.ShapeGeometry(new THREE.Shape(pv.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.1, 0); Pv.g.push(g);
      // kerb faces where the paving meets the lawn (it sits just above the map's own paths)
      const edge = (a, b, h) => quad(Pv, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.1, b[1]], [a[0], 0.1, a[1]], h);
      edge([E[E.length - 1][0], zS], [W[W.length - 1][0], zS], [0, 0, 1]);
      edge([XC - 2.55, zP - 0.5], [XC - 1.8, zP - 0.5], [0, 0, -1]); edge([XC + 1.8, zP - 0.5], [XC + 2.55, zP - 0.5], [0, 0, -1]); }
    // raised planting beds with a stone curb either side of the walk that runs on south from the stair
    for (const s of [-1, 1]) {
      const x0 = XC + s * 1.3, x1 = XC + s * 3.9, z0 = zP + 1.1, z1 = zP + 2.4;
      bx(Ls, Math.min(x0, x1), Math.max(x0, x1), 0, 0.36, z0, z1);
      // mulch, and a row of clipped yews with a lower shrub at each end
      bx(tb('#4a3526'), Math.min(x0, x1) + 0.12, Math.max(x0, x1) - 0.12, 0.3, 0.385, z0 + 0.12, z1 - 0.12);
      for (let k = 0; k < 3; k++) kit.shrub(XC + s * (1.85 + k * 0.78), 0.38, (z0 + z1) / 2 + (k === 1 ? 0.08 : -0.05), k === 1 ? 0.8 : 0.62, k === 1 ? 0.95 : 0.8, k === 1 ? [0.82, 0.9, 0.85] : null);
      kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, 2.6, 1.3, 0, 0.6);
    }
    // black iron fence along the front lawns, from the piers out and back to the building line
    // (the east run passes outside the garden fountain and its ring walk, w1519150145 / w561072781)
    const zf = zP - 0.32, runs = [[[XC - 3.6, zf], [31.2, zf]], [[31.2, zf], [31.2, -187.4]], [[XC + 3.6, zf], [64.2, zf]], [[64.2, zf], [64.2, -187.4]]];
    for (const [[px, pz], [qx, qz]] of runs) {
      const L = Math.hypot(qx - px, qz - pz), dx = (qx - px) / L, dz = (qz - pz) / L;
      beam(Gl, [px, 1.2, pz], [qx, 1.2, qz], 0.05, 0.05); beam(Gl, [px, 0.18, pz], [qx, 0.18, qz], 0.05, 0.05);
      const np = Math.ceil(L / 2.4);
      for (let k = 0; k <= np; k++) { const t = k / np * L; bx(Gl, px + dx * t - 0.055, px + dx * t + 0.055, 0, 1.42, pz + dz * t - 0.055, pz + dz * t + 0.055); }
      const nk = Math.floor(L / 0.27);
      for (let k = 1; k < nk; k++) {                   // pickets: thin triangular bars
        const t = k / nk * L, cx = px + dx * t, cz = pz + dz * t, r = 0.022;
        const v = [0, 2.094, 4.189].map(a => [cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
        for (let m = 0; m < 3; m++) { const a = v[m], b = v[(m + 1) % 3]; quad(Gl, [a[0], 0.02, a[1]], [b[0], 0.02, b[1]], [b[0], 1.32, b[1]], [a[0], 1.32, a[1]], [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz]); }
      }
      kit.collideBox((px + qx) / 2, (pz + qz) / 2, Math.abs(qx - px) + 0.15, Math.abs(qz - pz) + 0.15, 0, 1.4);
    }
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  kit.collidePoly(RING, 16);
  const brick = kit.material({ color: '#efefef', kind: 0, top: '#ffffff', y0: 2, y1: 14, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#ffffff', kind: 6, vertexColors: true });
  const fin = (M, hex) => {
    const out = M.g.slice();
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); out.push(g); }
    for (const g of out) { if (!g.attributes.normal) g.computeVertexNormals(); if (hex) kit.tint(g, hex); }
    return out;
  };
  const brickGeos = [...BK].flatMap(([hex, M]) => fin(M, hex));
  const trimGeos = [...TR].flatMap(([hex, M]) => fin(M, hex));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(RK.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(RK.c, 3)); g.computeVertexNormals(); trimGeos.push(g); }
  const roofGeos = [...RF].flatMap(([hex, M]) => fin(M, hex));
  const group = new THREE.Group();
  group.add(kit.merge(brickGeos, brick), kit.merge(trimGeos, trim), kit.merge(fin(Gl), glass), kit.merge(roofGeos, slate));
  return { object: group };
}
