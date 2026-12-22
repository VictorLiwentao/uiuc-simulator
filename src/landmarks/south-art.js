// Public art and memorials of south campus and the stadium, modelled from reference photos. Figures are stylised
// on purpose (clean rounded forms, no attempt at real faces); poses, proportions, materials and plinths follow photos.
//  - "A Son of Deucalion" (two), Lorado Taft, carved 1933 in Indiana limestone by Walter Zimmerman for the unfinished
//    Fountain of Creation, given 1937: in the mulch bed along Foellinger Auditorium's south wall either side of its
//    back door, among clipped shrubs, each on a rough-hewn block with a bronze plaque on a smooth slab. West: a man
//    squatting, back rounded, head buried between his knees, hair falling forward, arms hanging round the knees. East:
//    a man crouched on his heels, head bowed onto his right arm, which crosses his chest to grip his left shoulder,
//    his left arm reaching across to his right knee.
//  - "A Daughter of Pyrrha" (two), the companion pair, in front of the Main Library's east entrance, on the paving
//    before the piers between the arches: a woman kneeling on her heels, both hands pressed on top of her bowed head,
//    long hair streaming over her body to her lap; and a woman kneeling, knees apart, bent forward under a hood of
//    hair and her raised left arm, her right arm hanging to her knee.
//  - "Darwin's Playground", Tony Tasset 2007: three melted-looking fibreglass blobs (lime green, yellow, red-orange),
//    stacked ruffled frills under lumpy crowns, on the paved plaza at the Institute for Genomic Biology's entrance.
//  - Dick Butkus, George Lundeen 2019: 12 ft of bronze leaping off a turf base with both arms flung up, one toe
//    touching down, jersey 50; on a two-tier limestone drum with the block I, in front of the Smith Football Center.
//  - Red Grange, George Lundeen 2009: the Galloping Ghost running, ball tucked in his right arm, left arm out, right
//    knee up; leather helmet, striped jersey, laced knickers; on a limestone drum on a brick and limestone terrace
//    against the stadium's west wall, plaque on its front, railings and stairs at either side.
//  - "The Long Way Home", Lynn Basa 2016, for Wassaja (Carlos Montezuma) at Wassaja Hall: three Cor-ten vessels in the
//    form of a Yavapai basket (8, 12 and 14 ft) pierced with rows of slots, each on stacked flagstone slabs, linked by
//    a stepping-stone path; a black lectern plaque by one of them.
//  - "Prairie Fire", Jennifer Astwood 2006: clusters of rusted steel flame blades in the Red Oak Rain Garden.
//  - "Night Train", Michael Dunbar 1998: an oxblood steel hood rising off a stepped post and sweeping down into a
//    broad slab, on a two-step concrete plinth on the lawn south of Wohlers Hall.
//  - "Tree of Life Fantasy", Alice Aycock 1990: a 24 ft white steel mast with fan wings, a cage globe, a toothed
//    wheel, a slate half-disc, a sphere, looping rails and a ring of lattice frames, on a round pad.
//  - "Aurora I", Bruce White 1980 (salmon steel ribbon curling into a loop) at the AESB forecourt and "Argonaut III",
//    Edward McCullough 1979 (folded red-orange plates on a slab) on the South Quad lawn by AESB.
//  - "Centennial", Robert Youngman 1976: a concrete wedge covered in rows of drums at the Art and Design Building.
//  - Two landscape boulders (OSM natural=stone) south of Foellinger.
// Left out on purpose: Taft's "The Pioneers" (the bronzed plaster stands inside the Main Library), the Bevier bust
// (inside Bevier Hall), and the unnamed memorials at the Armory and Mumford Hall (not identifiable).
// Everything is merged into one mesh per material (stone, bronze, paint, weathering steel): four draw calls in all.
import { GROUND } from '../layers.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const meta = { name: 'South campus and stadium art', osm: [] };

export function* build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;
  const col = (g, hex) => kit.tint(g, hex);
  const sites = {};
  const S = (name) => sites[name] || (sites[name] = { stone: [], bronze: [], paint: [], rust: [] });
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const srand = (s) => { seed = s; rnd(); rnd(); };

  // ---------------------------------------------------------------- noise
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++)
      r += h3(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
    return r;
  };

  // ---------------------------------------------------------------- geometry helpers
  const ell = (rx, ry, rz, x, y, z, ws = 8, hs = 6) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  const limb = (a, b, ra, rb, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const ball = (p, r, ws = 7, hs = 5) => ell(r, r, r, p.x, p.y, p.z, ws, hs);
  const pod = (a, b, rw, rd, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.SphereGeometry(1, seg, 5).scale(rw, len / 2, rd);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // a lock of long hair from a to b: ra wide at the top, rb at its blunt foot, d times as deep, combed into n strands
  const lock = (a, b, ra, rb, d, n = 5) => {
    const v = new THREE.Vector3().subVectors(b, a), len = v.length(), S = n * 4;
    const g = lathe([[0.001, 0], [ra * 0.7, 0.03], [ra, 0.14], [(ra + rb) / 2, 0.5], [rb, 0.86], [rb * 0.8, 0.97], [0.001, 1]].map(([r, t]) => [r, t * len]), { seg: S, sz: d, smooth: 1 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.09 * Math.cos((i % (S + 1)) / S * TAU * n + p.getY(i) / len * 1.6); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()));
    return g.translate(a.x, a.y, a.z);
  };
  const lathe = (prof, { seg = 18, sx = 1, sz = 1, smooth = 2 } = {}) => {
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    if (smooth > 1 && pts.length > 2) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    const pos = [], idx = [];
    pts.forEach((p) => { for (let j = 0; j <= seg; j++) { const ph = TAU * j / seg; pos.push(Math.sin(ph) * p.x * sx, p.y, Math.cos(ph) * p.x * sz); } });
    const W = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < pts.length; i++) {
      const a = i * W, b = a + seg, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  };
  const apply = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const TR = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const RX = (a) => new THREE.Matrix4().makeRotationX(a);
  const RY = (a) => new THREE.Matrix4().makeRotationY(a);
  const RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  const SC = (s) => new THREE.Matrix4().makeScale(s, s, s);
  const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m);
  const raw = () => {
    const P = [], N = [];
    const tri = (a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
    return {
      tri,
      quad(a, b, c, d, na, nb = na, nc = na, nd = na) {
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const fn = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const want = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
        if (fn[0] * want[0] + fn[1] * want[1] + fn[2] * want[2] >= 0) { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); }
        else { tri(a, c, b, na, nc, nb); tri(a, d, c, na, nd, nc); }
      },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; },
    };
  };
  const A = (v) => [v.x, v.y, v.z];
  // vertex colour from a function of position and normal (returns a THREE.Color)
  const tintBy = (g, fn) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  // displace every vertex by a smooth noise field (coincident vertices move together, so no cracks); the base stays flat
  const roughen = (g, amp, f, keepBase = true) => {
    const p = g.attributes.position; let y0 = Infinity;
    for (let i = 0; i < p.count; i++) y0 = Math.min(y0, p.getY(i));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const dx = (vn(x * f, y * f, z * f) - 0.5) * 2 * amp, dy = (vn(x * f + 17.3, y * f, z * f) - 0.5) * 2 * amp, dz = (vn(x * f, y * f + 31.7, z * f) - 0.5) * 2 * amp;
      p.setXYZ(i, x + dx, keepBase && y < y0 + 0.005 ? y : y + dy, z + dz);
    }
    g.deleteAttribute('normal'); g.computeVertexNormals();
    return g;
  };
  const roughBox = (w, h, d, amp, f = 3.2) => roughen(new THREE.BoxGeometry(w, h, d, Math.max(2, Math.ceil(w / 0.2)), Math.max(2, Math.ceil(h / 0.2)), Math.max(2, Math.ceil(d / 0.2))).translate(0, h / 2, 0), amp, f);
  // a thin plate from a planar convex polygon of Vector3s, thickness t
  const plate = (pts, t = 0.05) => {
    const R = raw(), n = new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
    const up = pts.map(p => p.clone().addScaledVector(n, t / 2)), dn = pts.map(p => p.clone().addScaledVector(n, -t / 2));
    const N = A(n), M = A(n.clone().negate());
    for (let i = 1; i < pts.length - 1; i++) { R.tri(A(up[0]), A(up[i]), A(up[i + 1]), N, N, N); R.tri(A(dn[0]), A(dn[i + 1]), A(dn[i]), M, M, M); }
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length, e = pts[j].clone().sub(pts[i]), s = new THREE.Vector3().crossVectors(e, n).normalize();
      const c = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / pts.length);
      if (s.dot(pts[i].clone().sub(c)) < 0) s.negate();
      R.quad(A(up[i]), A(up[j]), A(dn[j]), A(dn[i]), A(s));
    }
    return R.geo();
  };
  // a flat band swept along a polyline of Vector3s: width along wdir(i) (unit), wid(i) wide, t thick
  const ribbon = (pts, wdir, wid, t) => {
    const R = raw(), n = pts.length, F = [];
    for (let i = 0; i < n; i++) {
      const T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const W = wdir(i).clone().normalize(), N = new THREE.Vector3().crossVectors(T, W).normalize();
      F.push({ P: pts[i], W, N, w: wid(i) / 2 });
    }
    const c = (f, a, b) => A(f.P.clone().addScaledVector(f.W, a * f.w).addScaledVector(f.N, b * t / 2));
    for (let i = 0; i < n - 1; i++) {
      const f = F[i], g = F[i + 1];
      R.quad(c(f, -1, 1), c(f, 1, 1), c(g, 1, 1), c(g, -1, 1), A(f.N), A(f.N), A(g.N), A(g.N));
      R.quad(c(f, -1, -1), c(f, 1, -1), c(g, 1, -1), c(g, -1, -1), A(f.N.clone().negate()), A(f.N.clone().negate()), A(g.N.clone().negate()), A(g.N.clone().negate()));
      R.quad(c(f, 1, -1), c(f, 1, 1), c(g, 1, 1), c(g, 1, -1), A(f.W), A(f.W), A(g.W), A(g.W));
      R.quad(c(f, -1, -1), c(f, -1, 1), c(g, -1, 1), c(g, -1, -1), A(f.W.clone().negate()), A(f.W.clone().negate()), A(g.W.clone().negate()), A(g.W.clone().negate()));
    }
    for (const [f, s] of [[F[0], -1], [F[n - 1], 1]]) {
      const T = (s < 0 ? F[1].P.clone().sub(F[0].P) : F[n - 1].P.clone().sub(F[n - 2].P)).normalize().multiplyScalar(s);
      R.quad(c(f, -1, -1), c(f, 1, -1), c(f, 1, 1), c(f, -1, 1), A(T));
    }
    return R.geo();
  };
  const tube = (curvePts, r, rad = 5, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts, closed), Math.max(4, curvePts.length * 3), r, rad, closed);
  // irregular polygon ring ([[x,z]]) around 0,0
  const blobRing = (rx, rz, n, jit) => { const r = []; for (let i = 0; i < n; i++) { const a = -i / n * TAU + (rnd() - 0.5) * 0.25; const k = 1 + (rnd() - 0.5) * jit; r.push([Math.cos(a) * rx * k, Math.sin(a) * rz * k]); } return r; };
  const C3 = (hex) => new THREE.Color(hex);
  // stone colouring: weathered limestone, grimier on top faces and in hollows
  const stoneTint = (g, base, grime, f = 3) => {
    const b = C3(base), gr = C3(grime);
    return tintBy(g, (x, y, z, nx, ny) => {
      const k = vn(x * f, y * f, z * f) * 0.65 + vn(x * f * 3.1, y * f * 3.1, z * f * 3.1) * 0.35;
      const c = b.clone().lerp(gr, Math.min(1, Math.max(0, (k - 0.42) * 1.6 + (ny > 0.55 ? 0.25 : 0) + (ny < -0.4 ? 0.3 : 0))));
      return c.multiplyScalar(0.94 + k * 0.12);
    });
  };
  // flat paving that follows the terrain (the renderer bends every vertex to the real ground, so big slabs need a grid)
  const pave = (x0, z0, x1, z1, h, hex, cell = 2.5) => {
    const w = x1 - x0, d = z1 - z0, nx = Math.max(1, Math.ceil(w / cell)), nz = Math.max(1, Math.ceil(d / cell)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const top = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2).translate(cx, h, cz);
    const sk = (len, n, ry, x, z) => new THREE.PlaneGeometry(len, h, n, 1).rotateY(ry).translate(x, h / 2, z);
    return col(mergeGeometries([top, sk(w, nx, 0, cx, z1), sk(w, nx, Math.PI, cx, z0), sk(d, nz, Math.PI / 2, x1, cz), sk(d, nz, -Math.PI / 2, x0, cz)].map(g => g.toNonIndexed())), hex);
  };
  // paver joints: thin strips a hair above the paving
  const joints = (x0, z0, x1, z1, h, step, hex) => {
    const out = [];
    for (let x = x0 + step; x < x1 - 0.1; x += step) out.push(col(new THREE.PlaneGeometry(0.03, z1 - z0, 1, Math.ceil((z1 - z0) / 2.5)).rotateX(-Math.PI / 2).translate(x, GROUND.on(h), (z0 + z1) / 2), hex));
    for (let z = z0 + step; z < z1 - 0.1; z += step) out.push(col(new THREE.PlaneGeometry(x1 - x0, 0.03, Math.ceil((x1 - x0) / 2.5), 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, GROUND.on(h), z), hex));
    return out;
  };

  // ---------------------------------------------------------------- human figures
  // Joints (Vector3, local: +z front, +x the figure's left, y up): pelvis, neck, head (centre), hu/hf (head up and
  // front), sh/el/wr[/hd] L+R (shoulder, elbow, wrist, hand tip), hp/kn/an/to L+R (hip, knee, ankle, toe).
  const MALE = [[0.14, -0.1], [0.16, 0.0], [0.15, 0.2], [0.14, 0.38], [0.16, 0.6], [0.18, 0.8], [0.17, 0.92], [0.1, 0.99], [0.06, 1.02]];
  const FEMALE = [[0.15, -0.1], [0.17, 0.0], [0.14, 0.2], [0.115, 0.4], [0.13, 0.62], [0.145, 0.8], [0.145, 0.92], [0.085, 0.99], [0.05, 1.02]];
  const figure = (J, o = {}) => {
    const G = [];
    const r = Object.assign({ thigh: [0.1, 0.072], shin: [0.068, 0.048], uarm: [0.058, 0.045], farm: [0.046, 0.034], neck: 0.054, torso: MALE, sx: 1.12, sz: 0.68, hand: [0.045, 0.022, 0.17], foot: [0.052, 0.05], head: [0.088, 0.112, 0.1], hips: [0.18, 0.13, 0.13] }, o.r || {});
    const c = Object.assign({}, o.c || {});
    const add = (g, hex) => { if (hex) col(g, hex); G.push(g); return g; };
    const up = J.neck.clone().sub(J.pelvis), Ls = up.length(); up.normalize();
    const X = J.shL.clone().sub(J.shR); X.addScaledVector(up, -X.dot(up)).normalize();
    const Z = new THREE.Vector3().crossVectors(X, up);
    const MT = new THREE.Matrix4().makeBasis(X, up, Z).setPosition(J.pelvis);
    const tor = lathe(r.torso.map(([rr, f]) => [rr, f * Ls]), { seg: 14, sx: r.sx, sz: r.sz, smooth: 1 });
    if (o.torsoFn) tintBy(tor, (x, y, z) => C3(o.torsoFn(y / Ls, x, z))); else if (c.torso) col(tor, c.torso);
    G.push(tor.applyMatrix4(MT));
    add(ell(r.hips[0], r.hips[1], r.hips[2], 0, -0.03, -0.015, 12, 7).applyMatrix4(MT), c.legs);
    const hu = (J.hu || up).clone().normalize(), hf = (J.hf || Z).clone();
    hf.addScaledVector(hu, -hf.dot(hu)).normalize();
    const hx = new THREE.Vector3().crossVectors(hu, hf);
    const MH = new THREE.Matrix4().makeBasis(hx, hu, hf).setPosition(J.head);
    add(limb(J.neck.clone().addScaledVector(up, -0.03), at(MH, 0, -0.07, -0.015), r.neck, r.neck * 0.92, 8), c.skin);
    const hc = c.head || c.skin;
    add(ell(r.head[0], r.head[1], r.head[2], 0, 0, 0, 12, 9).applyMatrix4(MH), hc);
    add(ell(0.06, 0.05, 0.064, 0, -0.064, 0.034, 8, 5).applyMatrix4(MH), hc);                 // jaw
    add(ell(0.015, 0.027, 0.02, 0, -0.006, r.head[2] + 0.004, 6, 4).applyMatrix4(MH), hc);     // nose
    for (const s of ['L', 'R']) {
      const sh = J['sh' + s], el = J['el' + s], wr = J['wr' + s];
      add(ball(sh, r.uarm[0] + 0.014, 9, 7), c.shoulders || c.arms);
      add(limb(sh, el, r.uarm[0], r.uarm[1], 9), c.arms);
      add(ball(el, r.uarm[1], 8, 6), c.arms);
      add(limb(el, wr, r.farm[0], r.farm[1], 9), c.farms || c.arms);
      if (!o.noHands) { const hd = J['hd' + s] || wr.clone().add(wr.clone().sub(el).setLength(r.hand[2])); add(pod(wr.clone().lerp(el, 0.06), hd, r.hand[0], r.hand[1], 8), c.skin); }
    }
    for (const s of ['L', 'R']) {
      const hp = J['hp' + s], kn = J['kn' + s], an = J['an' + s], to = J['to' + s];
      add(limb(hp, kn, r.thigh[0], r.thigh[1], 10), c.legs);
      add(ball(kn, r.thigh[1] * 0.98, 9, 6), c.knees || c.legs);
      add(limb(kn, an, r.shin[0], r.shin[1], 9), c.shins || c.legs);
      add(pod(an.clone().addScaledVector(to.clone().sub(an).normalize(), -0.06), to, r.foot[0], r.foot[1], 8), c.feet);
    }
    return { G, MT, MH, Ls, up, X, Z };
  };
  // undo the landmark shader's darkening of upright faces near the ground (contact shading) for painted / bronze work
  const undoBase = (geos) => {
    for (const g of geos) {
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      if (!c || !n) continue;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getY(i)) >= 0.8) continue;
        const t = Math.min(1, Math.max(0, p.getY(i) / 1.6)), k = 1 / (0.74 + 0.26 * t * t * (3 - 2 * t));
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
      }
    }
  };
  const plaque = (w, h, hex = '#3b3a30') => col(kit.box(w, h, 0.02, 0, -h / 2, 0.01), hex);

  // =====================================================================================================
  // 1. Lorado Taft's Sons of Deucalion and Daughters of Pyrrha (Indiana limestone)
  // =====================================================================================================
  const LIME = '#bcb5a4', GRIME = '#8c877b';
  const taft = (site, X0, Z0, ry, kind) => {
    const L = S(site), M = TR(X0, 0, Z0, ry), F = [];
    let blockH, blockW, blockD, slab = false, scale;
    if (kind === 'sonA' || kind === 'sonB') { slab = true; blockH = 0.55; blockW = 0.98; blockD = 0.82; scale = 1.45; }
    else { blockH = 0.76; blockW = 1.06; blockD = 0.9; scale = 1.32; }
    const HERO = { thigh: [0.135, 0.098], shin: [0.098, 0.068], uarm: [0.084, 0.064], farm: [0.068, 0.05], neck: 0.072, torso: MALE.map(([r, y]) => [r * 1.2, y]), sx: 1.12, sz: 0.76, hand: [0.058, 0.03, 0.19], foot: [0.062, 0.056], head: [0.095, 0.118, 0.106], hips: [0.22, 0.16, 0.17] };
    const HEROINE = Object.assign({}, HERO, { thigh: [0.135, 0.09], shin: [0.09, 0.062], uarm: [0.07, 0.056], farm: [0.058, 0.044], neck: 0.064, torso: FEMALE.map(([r, y]) => [r * 1.18, y]), hips: [0.23, 0.165, 0.17], head: [0.09, 0.112, 0.1] });
    const y0 = (slab ? 0.13 : 0) + blockH;
    const base = [];
    if (slab) base.push(kit.box(blockW + 0.36, 0.13, blockD + 0.3, 0, 0, 0));
    base.push(roughBox(blockW, blockH, blockD, 0.035, 3.0).translate(0, slab ? 0.13 : 0, 0));
    // the figure sits on a rough mound of uncut rock carved with it
    base.push(roughen(ell(blockW * 0.5, 0.13, blockD * 0.48, 0, y0 - 0.02, 0, 12, 6), 0.035, 4));
    let J, opt = { r: HERO };
    if (kind === 'sonA') {   // crouched on his heels, right arm across to the left shoulder, head bowed onto it, left hand on right knee
      J = {
        pelvis: V(0, 0.3, -0.12), neck: V(0, 0.76, 0.2), head: V(-0.05, 0.8, 0.33), hu: V(-0.2, 0.5, 0.84), hf: V(-0.25, -0.82, 0.5),
        shL: V(0.2, 0.72, 0.18), elL: V(0.14, 0.53, 0.38), wrL: V(-0.06, 0.5, 0.42), hdL: V(-0.15, 0.5, 0.4),
        shR: V(-0.19, 0.71, 0.19), elR: V(-0.16, 0.58, 0.42), wrR: V(0.08, 0.69, 0.38), hdR: V(0.2, 0.71, 0.3),
        hpL: V(0.1, 0.3, -0.1), knL: V(0.15, 0.48, 0.3), anL: V(0.13, 0.09, 0.1), toL: V(0.14, 0.03, 0.29),
        hpR: V(-0.1, 0.3, -0.1), knR: V(-0.15, 0.46, 0.31), anR: V(-0.13, 0.09, 0.11), toR: V(-0.14, 0.03, 0.3),
      };
    } else if (kind === 'sonB') {   // squatting, back rounded, head buried between the knees, arms hanging round them
      J = {
        pelvis: V(0, 0.3, -0.14), neck: V(0, 0.6, 0.27), head: V(0, 0.48, 0.42), hu: V(0, -0.35, 1), hf: V(0, -1, -0.3),
        shL: V(0.2, 0.6, 0.22), elL: V(0.255, 0.38, 0.31), wrL: V(0.2, 0.14, 0.35), hdL: V(0.16, 0.04, 0.42),
        shR: V(-0.2, 0.6, 0.22), elR: V(-0.255, 0.38, 0.31), wrR: V(-0.2, 0.14, 0.35), hdR: V(-0.16, 0.04, 0.42),
        hpL: V(0.11, 0.3, -0.12), knL: V(0.17, 0.62, 0.26), anL: V(0.14, 0.08, 0.08), toL: V(0.15, 0.03, 0.26),
        hpR: V(-0.11, 0.3, -0.12), knR: V(-0.17, 0.62, 0.26), anR: V(-0.14, 0.08, 0.08), toR: V(-0.15, 0.03, 0.26),
      };
    } else if (kind === 'dauA') {   // kneeling on her heels, both hands pressed on top of her bowed head
      J = {
        pelvis: V(0, 0.28, -0.08), neck: V(0, 0.8, 0.02), head: V(0, 0.93, 0.07), hu: V(0, 1, 0.35), hf: V(0, -0.35, 1),
        shL: V(0.165, 0.78, 0.0), elL: V(0.27, 0.97, 0.12), wrL: V(0.11, 1.07, 0.1), hdL: V(-0.01, 1.08, 0.06),
        shR: V(-0.165, 0.78, 0.0), elR: V(-0.27, 0.98, 0.1), wrR: V(-0.11, 1.08, 0.07), hdR: V(0.01, 1.1, 0.03),
        hpL: V(0.11, 0.27, -0.06), knL: V(0.19, 0.13, 0.33), anL: V(0.13, 0.07, -0.2), toL: V(0.1, 0.04, -0.38),
        hpR: V(-0.11, 0.27, -0.06), knR: V(-0.19, 0.13, 0.33), anR: V(-0.13, 0.07, -0.2), toR: V(-0.1, 0.04, -0.38),
      };
      opt = { r: HEROINE };
    } else {   // dauB: kneeling with knees apart, bent forward under a hood of hair, both arms hanging to her knees
      J = {
        pelvis: V(0, 0.3, -0.12), neck: V(0, 0.71, 0.22), head: V(0, 0.71, 0.36), hu: V(0, 0.4, 0.92), hf: V(0, -0.92, 0.4),
        shL: V(0.18, 0.68, 0.17), elL: V(0.23, 0.43, 0.29), wrL: V(0.22, 0.21, 0.33), hdL: V(0.22, 0.13, 0.42),
        shR: V(-0.17, 0.68, 0.18), elR: V(-0.22, 0.42, 0.3), wrR: V(-0.21, 0.2, 0.34), hdR: V(-0.21, 0.13, 0.42),
        hpL: V(0.11, 0.29, -0.1), knL: V(0.23, 0.13, 0.26), anL: V(0.13, 0.07, -0.25), toL: V(0.1, 0.04, -0.42),
        hpR: V(-0.11, 0.29, -0.1), knR: V(-0.23, 0.13, 0.26), anR: V(-0.13, 0.07, -0.25), toR: V(-0.1, 0.04, -0.42),
      };
      opt = { r: HEROINE };
    }
    const fig = figure(J, opt);
    F.push(...fig.G);
    const MH = fig.MH;
    // hair
    if (kind === 'sonB') {
      F.push(ell(0.095, 0.1, 0.1, 0, 0.02, -0.02, 10, 7).applyMatrix4(MH));
      for (const x of [-0.06, 0, 0.06]) F.push(pod(at(MH, x, 0.0, 0.06), at(MH, x * 1.3, -0.02, 0.24), 0.04, 0.03));
      F.push(roughen(ell(0.22, 0.18, 0.2, 0, 0.5, -0.1, 12, 7), 0.02, 5));     // the rounded back
    } else if (kind === 'sonA') {
      F.push(ell(0.092, 0.08, 0.1, 0, 0.04, -0.015, 10, 7).applyMatrix4(MH));
    } else if (kind === 'dauA') {
      F.push(ell(0.1, 0.102, 0.112, 0, 0.02, -0.015, 12, 8).applyMatrix4(MH));
      // long hair: one broad sheet streaming from under her chin over her body to the lap, side locks, and the back
      F.push(lock(V(0, 0.9, 0.09), V(0, 0.22, 0.2), 0.12, 0.16, 0.5, 9));
      for (const s of [-1, 1]) F.push(lock(V(s * 0.08, 0.96, 0.04), V(s * 0.17, 0.3, 0.14), 0.06, 0.08, 0.9));
      F.push(lock(V(0, 1.0, -0.04), V(0, 0.3, -0.17), 0.12, 0.18, 0.5, 9));
    } else {
      // a hood of hair over her bowed head, draped down her left side to the knee and falling past her face
      F.push(ell(0.115, 0.11, 0.14, 0, 0.035, -0.015, 12, 8).applyMatrix4(MH));
      F.push(lock(at(MH, 0.04, 0.09, -0.03), V(0.25, 0.14, 0.26), 0.12, 0.13, 0.7, 7));
      F.push(lock(at(MH, -0.05, 0.05, 0.04), V(-0.09, 0.2, 0.4), 0.08, 0.09, 0.7));
      F.push(lock(at(MH, 0.03, 0.03, 0.08), V(0.07, 0.17, 0.42), 0.09, 0.1, 0.7));
      for (const s of [-1, 1]) F.push(ell(0.08, 0.075, 0.08, s * 0.08, 0.52, 0.3, 8, 6));
    }
    const mf = mul(new THREE.Matrix4().makeTranslation(0, y0 - 0.08, 0), SC(scale));
    apply(F, mf);
    const all = [...base, ...F];
    for (const g of all) { g.applyMatrix4(M); if (g.attributes.color) g.deleteAttribute('color'); stoneTint(g, LIME, GRIME, 2.6); }
    L.stone.push(...all);
    // bronze plaque on the block's front
    const pz = blockD / 2 + 0.004, py = (slab ? 0.13 : 0) + blockH * 0.62;
    L.bronze.push(...apply([plaque(0.3, 0.17, '#425042').translate(0, py, pz)], M));
    const c = at(M, 0, 0, 0);
    kit.collideBox(c.x, c.z, blockW + (slab ? 0.36 : 0), blockD + (slab ? 0.3 : 0), -ry, y0 + 1.4);
  };
  yield;

  // Sons, south of Foellinger (its back wall at z 180.8): the bed along the wall, mulch and clipped shrubs
  {
    const L = S('foellinger');
    taft('foellinger', 7.6, 183.0, 0, 'sonA');
    taft('foellinger', -6.6, 183.0, 0, 'sonB');
    const bed = [];
    for (const [x0, x1] of [[-13.2, -1.6], [1.6, 15.7]]) {
      bed.push(pave(x0, 180.95, x1, 184.95, 0.06, '#4b3627'));
      bed.push(pave(x0, 184.94, x1, 185.06, 0.09, '#a7a296'));   // concrete edging
    }
    L.stone.push(...bed);
    srand(41);
    // clipped yews and boxwood along the wall (real leaf-card shrubs)
    for (const x of [-12.4, -10.6, -8.6, -4.6, -2.7, 2.8, 4.8, 9.7, 11.6, 13.5, 15.0]) {
      const r = 0.62 + rnd() * 0.2, h = 1.0 + rnd() * 0.35;
      kit.shrub(x + (rnd() - 0.5) * 0.4, 0.06, 182.2 + rnd() * 0.9, h, r * 2.1, rnd() < 0.5 ? [0.82, 0.9, 0.85] : null);
    }
    // two landscape boulders (OSM natural=stone) south-east, along the walk heading south
    srand(77);
    for (const [x, z, s] of [[25.0, 217.0, 1.0], [26.0, 209.0, 0.85]]) {
      const g = roughen(new THREE.IcosahedronGeometry(1, 2).scale(0.75 * s, 0.5 * s, 0.6 * s).rotateY(rnd() * 3).translate(x, 0.32 * s, z), 0.16 * s, 1.6, false);
      L.stone.push(stoneTint(g, '#9a948a', '#6f6b64', 2.2));
      kit.collideCircle(x, z, 0.7 * s, 0.8 * s);
    }
  }
  yield;
  // Daughters, before the Main Library's east entrance (facade at x -90.7), facing east
  taft('library', -84.1, 288.2, Math.PI / 2, 'dauA');
  taft('library', -84.1, 294.9, Math.PI / 2, 'dauB');
  yield;

  // =====================================================================================================
  // 2. Darwin's Playground, on the plaza at the Institute for Genomic Biology's west entrance (x 189)
  // =====================================================================================================
  {
    const L = S('igb');
    // the plaza: light square pavers between the walks (x 162.2 and the building), raised brick planters
    L.stone.push(pave(162.3, 266.3, 188.9, 310.9, GROUND.over, '#c4c1b9'), ...joints(162.3, 266.3, 188.9, 310.9, GROUND.over, 1.8, '#a9a69e'));
    srand(5);
    for (const [x0, x1, z0, z1] of [[164.2, 168.5, 272.3, 282.7], [164.4, 168.7, 296.7, 307.2], [164.4, 169.3, 318.8, 330.7]]) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, t = 0.3;
      L.stone.push(col(kit.box(w, 0.55, t, cx, 0, z0 + t / 2), '#7e4535'), col(kit.box(w, 0.55, t, cx, 0, z1 - t / 2), '#7e4535'));
      L.stone.push(col(kit.box(t, 0.55, d - 2 * t, x0 + t / 2, 0, cz), '#7e4535'), col(kit.box(t, 0.55, d - 2 * t, x1 - t / 2, 0, cz), '#7e4535'));
      L.stone.push(col(kit.box(w + 0.06, 0.06, d + 0.06, cx, 0.55, cz).translate(0, 0, 0), '#b9b2a2'));
      L.stone.push(col(kit.box(w - 2 * t, 0.5, d - 2 * t, cx, 0, cz), '#3e2c20'));
      { // a low clipped hedge mass along the planter
        const n = Math.max(3, Math.round((d - 1) / 1.1));
        for (let k = 0; k < n; k++) {
          const zz = z0 + 0.5 + (d - 1) * (k + 0.5) / n;
          kit.shrub(cx + (rnd() - 0.5) * 0.3, 0.5, zz, 0.9 + rnd() * 0.15, Math.min(w - 0.7, (d - 1) / n * 1.5), [0.86, 0.95, 0.88]);
        }
      }
      kit.collideBox(cx, cz, w, d, 0, 0.6);
    }
    // the blobs: a waisted column of poured foam that swells upward through a few thin, flaring, drooping frills
    // (sharp below, melting back into the body above), crowded at the top with lobes and curled flame tongues;
    // each one glossy colour
    const blob = (x, z, H, R, sd, hex, ry, o) => {
      srand(sd);
      const NT = 20, NY = 30, fr = [];
      for (let k = 0; k < o.frills; k++) fr.push({ y: o.t0 + (o.t1 - o.t0) * k / Math.max(1, o.frills - 1) + (rnd() - 0.5) * 0.08, a: o.amp * (0.5 + rnd() * 0.8), k: 1 + Math.floor(rnd() * 3), p: rnd() * TAU, k2: 3 + Math.floor(rnd() * 4), p2: rnd() * TAU, tl: 0.05 + rnd() * 0.07, pt: rnd() * TAU });
      const prof = [[0.56, 0], [0.43, 0.06], [0.41, 0.14], [0.6, 0.32], [0.8, 0.52], [0.86, 0.68], [0.74, 0.83], [0.46, 0.94], [0, 1]];
      const base = (t) => { let i = 0; while (i < prof.length - 2 && t > prof[i + 1][1]) i++; const [r0, t0] = prof[i], [r1, t1] = prof[i + 1], u = (t - t0) / (t1 - t0); return r0 + (r1 - r0) * u * u * (3 - 2 * u); };
      const sw = [(rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4];
      const pos = [], idx = [];
      for (let i = 0; i <= NY; i++) {
        const t = i / NY;
        for (let j = 0; j <= NT; j++) {
          const th = j / NT * TAU;
          let r = base(t), dy = 0;
          for (const f of fr) {
            const d = t - f.y - f.tl * Math.sin(th + f.pt), b = d < 0 ? Math.exp(-((d / 0.014) ** 2)) : Math.exp(-d / 0.05);
            const a = f.a * Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(f.k * th + f.p)), 0.6) * (0.65 + 0.35 * Math.sin(f.k2 * th + f.p2));
            r += a * b; dy -= a * b * 0.09 * (d < 0 ? 1 : 0.4);
          }
          r *= R * (1 + 0.3 * (vn(Math.cos(th) * 1.4 + sd, t * 4, Math.sin(th) * 1.4) - 0.5) + 0.24 * (vn(Math.cos(th) * 3.5 + sd + t * 2, t * 10, Math.sin(th) * 3.5) - 0.5) + 0.1 * (vn(Math.cos(th) * 9, t * 26 + sd, Math.sin(th) * 9) - 0.5));
          const cx = sw[0] * R * Math.sin(t * Math.PI), cz = sw[1] * R * Math.sin(t * Math.PI);
          pos.push(cx + Math.cos(th) * r, Math.max(0, t * H + dy * H), cz + Math.sin(th) * r);
        }
      }
      const W = NT + 1;
      for (let i = 0; i < NY; i++) for (let j = 0; j < NT; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const parts = [g];
      for (let k = 0; k < Math.round(o.lobes * 1.6); k++) {
        const t = k < o.lobes ? 0.74 + rnd() * 0.18 : 0.38 + rnd() * 0.4, a = k / o.lobes * TAU + rnd() * 0.6, d = R * base(t) * (k < o.lobes ? 0.45 + rnd() * 0.35 : 0.58 + rnd() * 0.18), rl = R * (0.2 + rnd() * 0.14);
        parts.push(roughen(ell(rl * 1.2, rl * (0.5 + rnd() * 0.35), rl * 0.9, Math.cos(a) * d + sw[0] * R * 0.6, t * H, Math.sin(a) * d + sw[1] * R * 0.6, 7, 5), rl * 0.28, 1.6 / rl, false));
      }
      for (let k = 0; k < o.tongues; k++) {
        const a = rnd() * TAU, d0 = R * 0.3 * rnd(), y0 = H * (0.8 + rnd() * 0.1), L1 = H * (0.05 + rnd() * 0.07);
        const p0 = V(Math.cos(a) * d0, y0, Math.sin(a) * d0), p1 = V(Math.cos(a) * (d0 + R * 0.5), y0 + L1, Math.sin(a) * (d0 + R * 0.5));
        const p2 = p1.clone().add(V(Math.cos(a + 1.3) * R * 0.2, -L1 * 0.2, Math.sin(a + 1.3) * R * 0.2));
        parts.push(pod(p0, p1, R * (0.17 + rnd() * 0.07), R * 0.1, 7), pod(p1.clone().lerp(p0, 0.18), p2, R * 0.1, R * 0.06, 6));
      }
      const cc = C3(hex);
      const out = parts.map(q => tintBy(q, (px, py, pz, nx, ny) => cc.clone().multiplyScalar(0.92 + 0.08 * ny + (vn(px * 3, py * 3, pz * 3) - 0.5) * 0.1)));
      apply(out, TR(x, 0.06, z, ry));
      L.paint.push(...out);
      kit.collideCircle(x, z, R * 0.65, H);
    };
    blob(182.0, 279.5, 3.6, 1.0, 3, '#93cf47', 0.3, { frills: 3, t0: 0.3, t1: 0.66, amp: 0.4, lobes: 6, tongues: 8 });     // lime green, north of the doors
    blob(174.6, 285.8, 2.7, 0.88, 9, '#f4d41c', 1.1, { frills: 4, t0: 0.2, t1: 0.72, amp: 0.38, lobes: 5, tongues: 5 });     // yellow, nearest the walk
    blob(183.8, 295.4, 3.2, 1.0, 17, '#e24f2a', 2.2, { frills: 5, t0: 0.22, t1: 0.8, amp: 0.42, lobes: 8, tongues: 6 });    // red-orange, south of the doors
  }
  yield;

  // =====================================================================================================
  // 3. Football statues by George Lundeen (bronze)
  // =====================================================================================================
  // block I badge
  const blockI = (h) => {
    const s = h / 1.0, P = [];
    P.push(kit.box(0.62 * s, 0.22 * s, 0.03, 0, 0.78 * s, 0), kit.box(0.62 * s, 0.22 * s, 0.03, 0, 0, 0), kit.box(0.26 * s, 0.6 * s, 0.03, 0, 0.2 * s, 0));
    return P;
  };
  // ---------------------------------------------------------------- Dick Butkus, Smith Football Center
  {
    const L = S('butkus');
    const BX = -538.5, BZ = 789.4, ry = Math.PI / 2 + 0.25;    // leaping toward Fourth Street, a little north
    const M = TR(BX, 0, BZ, ry);
    // plaza: light pavers from the building to the sidewalk, black bollards toward the street
    L.stone.push(pave(-543.7, 781.5, -533.7, 796.5, 0.06, '#c7c2b6'), ...joints(-543.7, 781.5, -533.7, 796.5, 0.06, 0.6, '#b0aba0'));
    for (const z of [784.2, 787.2, 791.6, 794.6]) { L.stone.push(col(kit.cyl(0.11, 0.11, 0.95, -534.0, 0.06, z, 10), '#1d1d1f'), col(kit.cyl(0.13, 0.11, 0.06, -534.0, 1.0, z, 10), '#1d1d1f')); kit.collideCircle(-534.0, z, 0.15, 1); }
    // two-tier limestone drum: a low wide step ring and a tall tapering drum with the block I, plaque on the step
    const P = [];
    P.push(col(kit.cyl(1.75, 1.8, 0.42, 0, 0.06, 0, 40), '#cfc6b2'));
    P.push(col(kit.cyl(1.08, 1.18, 1.3, 0, 0.48, 0, 40), '#d3cab6'));
    P.push(col(kit.cyl(1.12, 1.12, 0.06, 0, 1.78, 0, 40), '#c7bea9'));
    L.stone.push(...apply(P, M));
    L.bronze.push(...apply([plaque(0.7, 0.26, '#2a241c').translate(0, 0.4, 1.785)], M));
    L.bronze.push(...apply(blockI(0.36).map(g => col(g, '#2b2620').translate(0, 0.98, 1.18)), M));
    // bronze turf base, dark and rocky
    const T0 = 1.84;
    L.bronze.push(...apply([tintBy(roughen(kit.cyl(0.98, 1.02, 0.3, 0, T0, 0, 24), 0.05, 4), (x, y, z) => C3('#3b3128').multiplyScalar(0.85 + vn(x * 4, y * 4, z * 4) * 0.35))], M));
    const Y0 = T0 + 0.3;
    // the figure (life-size pose, scaled 1.5): jersey 50, helmet with a cage mask, open clawing hands
    const JER = '#3a3129', PANT = '#7a5a32', SKIN = '#6c4b2d', GOLD = '#b98b44', HEL = '#7d5c35', SHOE = '#2e2822';
    const J = {
      pelvis: V(0, 1.0, 0), neck: V(0, 1.49, 0.27), head: V(0, 1.66, 0.38), hu: V(0, 1, -0.2), hf: V(0, 0.2, 1),
      shL: V(0.25, 1.44, 0.24), elL: V(0.48, 1.72, 0.42), wrL: V(0.58, 1.98, 0.55),
      shR: V(-0.25, 1.44, 0.24), elR: V(-0.48, 1.73, 0.4), wrR: V(-0.57, 2.0, 0.52),
      hpL: V(0.1, 0.98, 0.0), knL: V(0.15, 0.56, 0.15), anL: V(0.13, 0.14, -0.03), toL: V(0.14, 0.015, 0.12),
      hpR: V(-0.1, 0.98, 0.0), knR: V(-0.32, 0.68, 0.1), anR: V(-0.46, 0.5, -0.3), toR: V(-0.5, 0.4, -0.44),
    };
    const fig = figure(J, {
      noHands: true,
      r: { thigh: [0.135, 0.095], shin: [0.088, 0.06], uarm: [0.082, 0.064], farm: [0.066, 0.05], neck: 0.07, torso: MALE.map(([r, y]) => [r * 1.25, y]), hips: [0.21, 0.15, 0.16], sx: 1.15, sz: 0.74, head: [0.092, 0.114, 0.102], foot: [0.06, 0.058] },
      c: { skin: SKIN, legs: PANT, shins: '#2d2a26', feet: SHOE, arms: JER, farms: SKIN, knees: PANT },
      torsoFn: (f) => (f < 0.08 ? PANT : JER),
    });
    const F = fig.G, MT = fig.MT, MH = fig.MH;
    // shoulder pads under the jersey, sleeve stripes
    for (const s of [-1, 1]) F.push(col(ell(0.15, 0.1, 0.16, s * 0.2, 0.93 * fig.Ls, 0, 10, 6).applyMatrix4(MT), JER));
    for (const s of ['L', 'R']) F.push(col(limb(J['sh' + s].clone().lerp(J['el' + s], 0.6), J['sh' + s].clone().lerp(J['el' + s], 0.72), 0.077, 0.074, 9), GOLD));
    // helmet: a shell over the head and a two-bar cage
    F.push(col(ell(0.118, 0.122, 0.13, 0, 0.025, -0.012, 14, 9).applyMatrix4(MH), HEL));
    F.push(col(new THREE.TorusGeometry(0.105, 0.01, 4, 14, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 0.9).translate(0, -0.04, 0.03).applyMatrix4(MH), '#4a3a26'));
    F.push(col(new THREE.TorusGeometry(0.1, 0.01, 4, 14, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 0.9).translate(0, -0.09, 0.02).applyMatrix4(MH), '#4a3a26'));
    F.push(col(limb(at(MH, 0, -0.03, 0.125), at(MH, 0, -0.1, 0.112), 0.01, 0.01, 4), '#4a3a26'));
    // open hands, fingers splayed and hooked
    for (const s of ['L', 'R']) {
      const el = J['el' + s], wr = J['wr' + s], d = wr.clone().sub(el).normalize();
      const side = V(s === 'L' ? 1 : -1, 0, 0), palmN = new THREE.Vector3().crossVectors(d, side).normalize();
      const pc = wr.clone().addScaledVector(d, 0.06);
      F.push(col(pod(wr, wr.clone().addScaledVector(d, 0.12), 0.05, 0.022, 8), SKIN));
      for (let k = 0; k < 4; k++) {
        const a = (k - 1.5) * 0.28, fd = d.clone().applyAxisAngle(palmN, a);
        const b = pc.clone().addScaledVector(fd, 0.05).addScaledVector(side, (k - 1.5) * 0.012), tip = b.clone().addScaledVector(fd, 0.07).addScaledVector(palmN, -0.03);
        F.push(col(limb(b, tip, 0.012, 0.009, 5), SKIN));
      }
      F.push(col(limb(pc.clone().addScaledVector(side, -0.035), pc.clone().addScaledVector(side, -0.08).addScaledVector(d, 0.04), 0.013, 0.01, 5), SKIN));
    }
    // jersey number 50 on the chest and back
    const digit = {
      5: [[[0.55, 1], [0, 1], [0, 0.56], [0.36, 0.6], [0.55, 0.45], [0.55, 0.14], [0.36, 0], [0, 0.05]]],
      0: [(() => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; p.push([0.28 + 0.28 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]); } return p; })()],
    };
    const number = (str, o, r, n, h) => {
      const R = raw(), upv = new THREE.Vector3().crossVectors(n, r).normalize(), sw = h * 0.16;
      let u0 = -(str.length * 0.56 * h + (str.length - 1) * 0.2 * h) / 2;
      const p3 = (u, v) => A(o.clone().addScaledVector(r, u).addScaledVector(upv, v));
      for (const ch of str) {
        for (const st of digit[ch]) for (let i = 0; i < st.length - 1; i++) {
          const [ax, ay] = st[i], [bx, by] = st[i + 1];
          const ux = (bx - ax) * h, uy = (by - ay) * h, l = Math.hypot(ux, uy) || 1, px = -uy / l * sw / 2, py = ux / l * sw / 2, ex = ux / l * sw / 2, ey = uy / l * sw / 2;
          const P0 = [u0 + ax * h - ex, ay * h - ey], P1 = [u0 + bx * h + ex, by * h + ey];
          R.quad(p3(P0[0] + px, P0[1] + py), p3(P1[0] + px, P1[1] + py), p3(P1[0] - px, P1[1] - py), p3(P0[0] - px, P0[1] - py), A(n));
        }
        u0 += 0.76 * h;
      }
      return R.geo();
    };
    const Ls = fig.Ls;
    F.push(col(number('50', at(MT, 0, 0.42 * Ls, 0.17), fig.X.clone(), fig.Z, 0.2), GOLD));
    F.push(col(number('50', at(MT, 0, 0.45 * Ls, -0.165), fig.X.clone().negate(), fig.Z.clone().negate(), 0.21), GOLD));
    const MS = mul(new THREE.Matrix4().makeTranslation(0, Y0, 0), SC(1.5));
    apply(F, MS);
    L.bronze.push(...apply(F, M));
    kit.collideCircle(BX, BZ, 1.82, 0.5); kit.collideCircle(BX, BZ, 1.2, 4.5);
  }
  // ---------------------------------------------------------------- Red Grange, on the terrace against the stadium's west wall
  {
    const L = S('grange');
    const GX = -858.3, GZ = 892.2;
    const M = TR(GX, 0, GZ, -Math.PI / 2);         // facing west, toward Grange Grove; local +x = north... (his left = south)
    // terrace: brick front wall with limestone coping and a bronze plaque, paved top, black railing; stairs each side
    const TH = 1.05, x0 = -863.2, x1 = -852.4, z0 = 885.4, z1 = 899.0, BR = '#7a3a2b';
    L.stone.push(col(kit.box(x1 - x0, TH, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2), BR));
    L.stone.push(col(kit.box(x1 - x0 + 0.16, 0.12, z1 - z0 + 0.16, (x0 + x1) / 2, TH, (z0 + z1) / 2), '#cdc5b1'));
    L.stone.push(col(kit.box(0.08, 0.2, z1 - z0 + 0.2, x0 - 0.02, 0, (z0 + z1) / 2), '#cdc5b1'));
    L.bronze.push(col(kit.box(0.03, 0.62, 2.3, x0 - 0.02, 0.24, (z0 + z1) / 2), '#24201b'));
    for (const [zs, dir] of [[z0, -1], [z1, 1]]) {        // stairs down to the north and south, parallel to the wall
      for (let k = 0; k < 6; k++) {
        const h = TH + 0.12 - (k + 1) * (TH + 0.12) / 7, d = 0.34;
        L.stone.push(col(kit.box(x1 - x0 - 3.2, h, d, (x0 + x1) / 2 + 1.6, 0, zs + dir * (k + 0.5) * d), '#cdc5b1'));
      }
      L.stone.push(col(kit.box(0.4, TH + 0.12, 6 * 0.34, x0 + 3.0, 0, zs + dir * 3 * 0.34), BR));   // cheek wall
    }
    // railing along the front and stair edges
    const rail = [];
    const rp = (a, b) => { rail.push(col(limb(a, b, 0.022, 0.022, 5), '#1b1b1d')); };
    rp(V(x0 + 0.25, TH + 1.05, z0 + 0.1), V(x0 + 0.25, TH + 1.05, z1 - 0.1));
    rp(V(x0 + 0.25, TH + 0.55, z0 + 0.1), V(x0 + 0.25, TH + 0.55, z1 - 0.1));
    for (let z = z0 + 0.1; z <= z1 - 0.05; z += 1.35) rp(V(x0 + 0.25, TH + 0.12, z), V(x0 + 0.25, TH + 1.07, z));
    for (const [zs, dir] of [[z0, -1], [z1, 1]]) {
      rp(V(x0 + 3.0, TH + 1.0, zs + 0.05), V(x0 + 3.0, 0.95, zs + dir * 2.1));
      rp(V(x0 + 3.0, TH + 0.12, zs), V(x0 + 3.0, TH + 1.0, zs)); rp(V(x0 + 3.0, 0.06, zs + dir * 2.1), V(x0 + 3.0, 0.95, zs + dir * 2.1));
    }
    L.bronze.push(...rail);
    kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, TH + 1.1);
    // limestone drum with the bronze turf disc
    const P = [col(kit.cyl(1.12, 1.18, 1.15, 0, TH + 0.12, 0, 36), '#d5ccb7'), col(kit.cyl(1.16, 1.16, 0.07, 0, TH + 1.27, 0, 36), '#c9c0ab')];
    L.stone.push(...apply(P, M));
    const T0 = TH + 1.34;
    L.bronze.push(...apply([tintBy(roughen(kit.cyl(0.86, 0.88, 0.26, 0, T0, 0, 24), 0.035, 5), (x, y, z) => C3('#4a3a2a').multiplyScalar(0.85 + vn(x * 4, y * 4, z * 4) * 0.3))], M));
    const Y0 = T0 + 0.26;
    const BRZ = '#6c4c2c', YOKE = '#34463e', RIB = '#3a3a2f', PANT = '#7b5a33', SOCK = '#2f3b34', SHOE = '#3a2b1e', SKIN = '#7a5532', HEL = '#5e432a';
    const J = {
      pelvis: V(0, 0.97, 0), neck: V(0, 1.49, 0.14), head: V(0, 1.665, 0.2), hu: V(0.05, 1, 0.02), hf: V(0.12, -0.05, 1),
      shL: V(0.21, 1.45, 0.12), elL: V(0.47, 1.31, 0.2), wrL: V(0.7, 1.15, 0.31), hdL: V(0.84, 1.1, 0.36),
      shR: V(-0.21, 1.45, 0.11), elR: V(-0.28, 1.15, 0.08), wrR: V(-0.13, 1.16, 0.3), hdR: V(-0.05, 1.22, 0.37),
      hpL: V(0.1, 0.95, -0.02), knL: V(0.12, 0.52, 0.05), anL: V(0.11, 0.1, -0.05), toL: V(0.12, 0.03, 0.15),
      hpR: V(-0.1, 0.95, 0.02), knR: V(-0.13, 0.84, 0.43), anR: V(-0.12, 0.44, 0.27), toR: V(-0.13, 0.36, 0.45),
    };
    const fig = figure(J, {
      r: { thigh: [0.14, 0.1], shin: [0.082, 0.058], uarm: [0.078, 0.062], farm: [0.062, 0.046], neck: 0.068, torso: MALE.map(([r, y]) => [r * 1.2, y]), hips: [0.21, 0.15, 0.16], sx: 1.14, sz: 0.74, head: [0.09, 0.112, 0.102], hand: [0.055, 0.026, 0.18], foot: [0.06, 0.058] },
      c: { skin: SKIN, legs: PANT, shins: SOCK, feet: SHOE, arms: YOKE, farms: BRZ, knees: PANT },
      torsoFn: (f, x, z) => (f < 0.1 ? PANT : f > 0.72 ? YOKE : (z > 0.02 && Math.abs(Math.sin(Math.atan2(x, z) * 4)) < 0.25) ? RIB : BRZ),
    });
    const F = fig.G, MT = fig.MT, MH = fig.MH;
    F.push(col(new THREE.TorusGeometry(0.185, 0.02, 4, 16).rotateX(Math.PI / 2).scale(1.12, 1, 0.74).translate(0, 0.1, 0).applyMatrix4(MT), '#5a4027'));   // belt / lacing band
    for (let k = 0; k < 4; k++) F.push(col(limb(at(MT, 0.012, 0.02 - k * 0.04, 0.14), at(MT, -0.012, -0.0 - k * 0.04, 0.143), 0.007, 0.007, 4), '#3b2a1a'));
    // thigh pads and knee pads on the knickers
    for (const s of ['L', 'R']) {
      F.push(col(pod(J['hp' + s].clone().lerp(J['kn' + s], 0.25), J['hp' + s].clone().lerp(J['kn' + s], 0.88), 0.125, 0.135, 9), '#6e4f2c'));
      F.push(col(ball(J['kn' + s].clone().lerp(J['an' + s], 0.1), 0.11, 9, 6), '#6a4b2a'));
    }
    // leather helmet with ear flaps
    F.push(col(ell(0.102, 0.1, 0.115, 0, 0.03, -0.012, 12, 8).applyMatrix4(MH), HEL));
    for (const s of [-1, 1]) F.push(col(ell(0.03, 0.05, 0.04, s * 0.092, -0.025, -0.005, 7, 5).applyMatrix4(MH), HEL));
    // the ball, tucked in his right arm against his chest
    F.push(col(pod(V(-0.22, 1.16, 0.26), V(-0.1, 1.33, 0.4), 0.09, 0.09, 10), '#5a3b22'));
    // left hand spread
    {
      const el = J.elL, wr = J.wrL, d = wr.clone().sub(el).normalize(), nrm = V(0, 1, 0), side = new THREE.Vector3().crossVectors(d, nrm).normalize();
      for (let k = 0; k < 4; k++) F.push(col(limb(J.hdL.clone().addScaledVector(side, (k - 1.5) * 0.02).addScaledVector(d, -0.04), J.hdL.clone().addScaledVector(d, 0.05).addScaledVector(side, (k - 1.5) * 0.035).addScaledVector(nrm, -0.02), 0.011, 0.009, 5), SKIN));
    }
    apply(F, mul(new THREE.Matrix4().makeTranslation(0, Y0, 0), SC(1.62)));
    L.bronze.push(...apply(F, M));
  }
  yield;

  // =====================================================================================================
  // 4. The Long Way Home, Lynn Basa: three Cor-ten vessels at Wassaja Hall, on flagstones, on a stepping-stone path
  // =====================================================================================================
  {
    const L = S('wassaja');
        const vessels = [[-881.7, 486.8, 4.27], [-894.2, 474.6, 2.44], [-904.5, 456.5, 3.66]];
    srand(23);
    const RUST = C3('#8c4a22'), RUST2 = C3('#6d3818'), RUST3 = C3('#a45a28');
    const rustTint = (g) => tintBy(g, (x, y, z) => {
      const k = vn(x * 2.5, y * 1.2, z * 2.5), s = vn(x * 9, y * 0.6, z * 9);
      return RUST.clone().lerp(RUST3, Math.max(0, k - 0.5) * 1.4).lerp(RUST2, Math.max(0, s - 0.55) * 1.6 + Math.max(0, 0.6 - y) * 0.25);
    });
    for (const [vx, vz, H] of vessels) {
      // limestone flagstones, two or three stacked and turned
      const n = H > 3 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const ring = blobRing(1.15 + H * 0.12 - k * 0.22, 1.0 + H * 0.1 - k * 0.2, 9, 0.35);
        const ang = rnd() * TAU, ox = (rnd() - 0.5) * 0.3, oz = (rnd() - 0.5) * 0.3;
        const g = kit.extrude(ring, k * 0.15, k * 0.15 + 0.15).rotateY(ang).translate(vx + ox, 0, vz + oz);
        L.stone.push(stoneTint(roughen(g, 0.02, 3, false), '#cfc4a7', '#a99d82', 1.8));
      }
      const yb = n * 0.15;
      // the vessel: narrow foot, straight cone up to a crisp shoulder, rounded dome in to the neck, flared lip
      const prof = [[0.163, 0], [0.194, 0.155], [0.244, 0.4], [0.282, 0.585], [0.29, 0.62], [0.292, 0.64], [0.285, 0.68], [0.265, 0.73], [0.23, 0.775], [0.18, 0.81], [0.135, 0.835], [0.128, 0.85], [0.205, 0.995], [0.2, 1.0], [0.18, 0.985], [0.12, 0.88]];
      const g = lathe(prof.map(([r, y]) => [r * H, y * H]), { seg: 24, smooth: 1 });
      g.translate(vx, yb, vz);
      L.rust.push(rustTint(g));
      // dark interior seen over the lip
      L.rust.push(col(new THREE.CircleGeometry(0.122 * H, 16).rotateX(-Math.PI / 2).translate(vx, yb + 0.88 * H, vz), '#1a0f09'));
      // rows of slots, staggered like basket weave, over the cone
      const R = raw(), rAt = (y) => (0.163 + (0.282 - 0.163) * (y / H) / 0.585) * H;
      let row = 0;
      for (let y = 0.07 * H; y < 0.58 * H; y += 0.085, row++) {
        let a = rnd() * TAU, end = a + TAU;
        while (a < end - 0.2) {
          const r = rAt(y) + 0.008, len = (0.18 + rnd() * 0.36) / r, a1 = Math.min(end, a + len);
          const steps = Math.max(1, Math.ceil((a1 - a) * r / 0.32));
          for (let s = 0; s < steps; s++) {
            const b0 = a + (a1 - a) * s / steps, b1 = a + (a1 - a) * (s + 1) / steps, hh = 0.034;
            const p = (b, yy) => [vx + Math.cos(b) * rAt(yy), yb + yy, vz + Math.sin(b) * rAt(yy)];
            const nn = (b) => [Math.cos(b), 0.2, Math.sin(b)];
            const q = (b, yy) => { const pp = p(b, yy), rr = Math.hypot(pp[0] - vx, pp[2] - vz), k = (rr + 0.008) / rr; return [vx + (pp[0] - vx) * k, pp[1], vz + (pp[2] - vz) * k]; };
            R.quad(q(b0, y), q(b1, y), q(b1, y + hh), q(b0, y + hh), nn(b0), nn(b1), nn(b1), nn(b0));
          }
          a = a1 + (0.12 + rnd() * 0.3) / rAt(y);
        }
      }
      L.rust.push(col(R.geo(), '#120a06'));
      kit.collideCircle(vx, vz, 0.29 * H, H + yb);
      kit.collideCircle(vx, vz, 1.1 + H * 0.1, yb + 0.02);
    }
    // the black lectern plaque by the middle vessel, toward the walk
    {
      const [vx, vz] = [-894.2 + 1.9, 474.6 + 0.9];
      L.bronze.push(col(kit.box(0.08, 1.0, 0.08, vx, 0, vz), '#1c1c1e'), col(kit.box(0.5, 0.03, 0.36, 0, 0, 0).applyMatrix4(mul(TR(vx, 1.02, vz, -0.6), RX(-0.6))), '#1c1c1e'));
      kit.collideCircle(vx, vz, 0.12, 1.1);
    }
    // (the memorial path itself, OSM way 1382860789, is drawn by the map as a concrete walk)
  }
  yield;

  // =====================================================================================================
  // 5. Prairie Fire, Jennifer Astwood: rusted flame blades in the Red Oak Rain Garden
  // =====================================================================================================
  {
    const L = S('prairie');
    srand(61);
    const flame = (h, w, bend) => {
      const sh = new THREE.Shape();
      const n = 10, left = [], right = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, c = bend * Math.sin(t * Math.PI * 0.9) * h + bend * 0.4 * t * t * h, half = w / 2 * Math.pow(1 - t, 0.8) * (0.7 + 0.6 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2));
        left.push([c - half, t * h]); right.push([c + half, t * h]);
      }
      sh.moveTo(left[0][0], 0); for (const p of left.slice(1)) sh.lineTo(p[0], p[1]); for (const p of right.reverse()) sh.lineTo(p[0], p[1]);
      return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -0.02);
    };
    const B = [];
    for (const [cx, cz, n] of [[529.7, 448.0, 5], [522.6, 451.4, 4], [533.4, 444.6, 3]]) {   // the middle bed beside the north-south walk, not on it
      for (let k = 0; k < n; k++) {
        const h = 0.9 + rnd() * 0.8, g = flame(h, 0.24 + rnd() * 0.12, (rnd() - 0.5) * 0.4);
        g.rotateZ((rnd() - 0.5) * 0.35).rotateY(rnd() * TAU).translate(cx + (rnd() - 0.5) * 1.1, -0.05, cz + (rnd() - 0.5) * 1.1);
        B.push(g);
      }
      kit.collideCircle(cx, cz, 0.7, 1.2);
      // bed of mulch, grasses and magenta poppy-mallow around each cluster
      L.stone.push(col(kit.extrude(blobRing(1.6, 1.3, 10, 0.3), 0, 0.04).translate(cx, 0, cz), '#4c3a2a'));
      // prairie grasses and sedges (tufts of thin blades) and magenta poppy-mallow flowers
      const R = raw();
      for (let k = 0; k < 16; k++) {
        const a = rnd() * TAU, r = 0.5 + rnd() * 1.1, tx = cx + Math.cos(a) * r, tz = cz + Math.sin(a) * r;
        for (let b = 0; b < 7; b++) {
          const ba = rnd() * TAU, h = 0.35 + rnd() * 0.4, lean = 0.1 + rnd() * 0.2, w = 0.025;
          const tip = [tx + Math.cos(ba) * lean, 0.04 + h, tz + Math.sin(ba) * lean], c = Math.cos(ba + 1.57) * w, d = Math.sin(ba + 1.57) * w;
          R.tri([tx - c, 0.04, tz - d], [tx + c, 0.04, tz + d], tip, [0, 0.3, 1], [0, 0.3, 1], [0, 1, 0]);
          R.tri([tx + c, 0.04, tz + d], [tx - c, 0.04, tz - d], tip, [0, 0.3, -1], [0, 0.3, -1], [0, 1, 0]);
        }
      }
      L.stone.push(tintBy(R.geo(), (x, y) => C3('#4f6a2c').lerp(C3('#9aa255'), Math.min(1, y / 0.8))));
      for (let k = 0; k < 9; k++) { const a = rnd() * TAU, r = 0.5 + rnd() * 1.2; L.stone.push(col(ell(0.06, 0.03, 0.06, cx + Math.cos(a) * r, 0.2 + rnd() * 0.1, cz + Math.sin(a) * r, 6, 3), '#b0287a')); }
    }
    const RU = C3('#6e3a1e');
    L.rust.push(...B.map(g => tintBy(g, (x, y, z) => RU.clone().multiplyScalar(0.8 + vn(x * 5, y * 5, z * 5) * 0.4))));
  }

  // =====================================================================================================
  // 6. Night Train, Michael Dunbar: oxblood steel on the lawn south of Wohlers Hall, plaque facing south
  // =====================================================================================================
  {
    const L = S('wohlers');
    const NX = -238.0, NZ = 466.9, M = TR(NX, 0, NZ, 0);
    const P = [col(kit.box(3.0, 0.22, 1.7, 0, 0, 0), '#b9b5ab'), col(kit.box(2.7, 0.22, 1.42, 0, 0.22, 0), '#c2beb4')];
    L.stone.push(...apply(P, M));
    L.bronze.push(...apply([plaque(0.36, 0.22, '#1e1c1a').translate(0, 0.38, 0.71)], M));
    const Y = 0.44, R = [];
    // stepped post at the west end (a plate seen edge-on, with a sawtooth inner edge)
    {
      const sh = new THREE.Shape(); const pts = [[-1.25, 0], [-0.92, 0], [-0.92, 0.45]];
      for (let k = 0; k < 6; k++) { const y = 0.45 + k * 0.3; pts.push([-0.92 + k * 0.07 + 0.1, y], [-0.92 + k * 0.07 + 0.1, y + 0.3]); }
      pts.push([-0.4, 2.55], [-0.75, 2.95], [-1.2, 2.75], [-1.25, 0]);
      sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p);
      R.push(new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: false, curveSegments: 1 }).translate(0, Y, -0.3));
      R.push(kit.box(0.08, 0.75, 0.42, -0.62, Y, 0.0));   // small fin plate at its foot
    }
    // the broad slab: three trapezoidal panels in one plate leaning back a little, its top edge curving down to the east
    {
      const sh = new THREE.Shape(), pts = [[-0.3, 0], [1.38, 0], [1.3, 0.75], [1.08, 1.55], [0.72, 2.2], [0.25, 2.62], [-0.2, 2.82], [-0.38, 2.78], [-0.36, 1.4]];
      sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -0.03).rotateX(-0.16).translate(0, Y, 0.18);
      R.push(g);
      for (const [a, b] of [[[0.25, 0.02], [0.6, 2.35]], [[0.85, 0.02], [1.05, 1.6]]]) R.push(limb(V(a[0], Y + a[1], 0.22 - a[1] * 0.16), V(b[0], Y + b[1], 0.22 - b[1] * 0.16), 0.012, 0.012, 4));   // panel seams
    }
    // the hood: overlapping curved bands from the post's top over onto the slab
    for (const [r0, w, z0, a0, a1] of [[0.62, 0.5, -0.05, 0.2, 1.0], [0.74, 0.44, -0.1, 0.32, 0.95], [0.86, 0.38, -0.14, 0.45, 0.9]]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = Math.PI * (a0 + (a1 - a0) * i / 12); pts.push(V(-0.5 + Math.cos(a) * r0 * 0.95, Y + 2.25 + Math.sin(a) * r0 * 0.9, z0)); }
      R.push(ribbon(pts, () => V(0, 0, 1), () => w, 0.11));
    }
    const MR = C3('#6e1f26');
    L.paint.push(...apply(R.map(g => tintBy(g, (x, y, z, nx, ny) => MR.clone().multiplyScalar(0.9 + 0.1 * ny))), M));
    kit.collideBox(NX, NZ, 3.0, 1.7, 0, 3.4);
  }
  yield;

  // =====================================================================================================
  // 7. Tree of Life Fantasy, Alice Aycock: white steel, its front to the west
  // =====================================================================================================
  {
    const L = S('education');
    const TX = -164.7, TZ = 510.4, M = TR(TX, 0, TZ, -Math.PI / 2);
    L.stone.push(col(kit.cyl(2.6, 2.6, 0.06, TX, 0, TZ, 36), '#bdb9af'));
    const W = [], tb = 0.035;
    W.push(kit.cyl(0.11, 0.13, 7.3, 0, 0.06, 0, 10));
    // fan wings either side of the mast top, ribbed, each with a round hole
    for (const s of [-1, 1]) {
      const c = V(s * 0.1, 6.55, 0), arcP = [];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; arcP.push(V(s * (0.1 + Math.sin(a) * 1.05), 6.55 + Math.cos(a) * 0.55 + 0.05, 0)); }
      W.push(tube(arcP, tb, 4));
      for (let i = 0; i <= 8; i += 2) W.push(limb(c, arcP[i], 0.018, 0.018, 4));
      W.push(new THREE.TorusGeometry(0.17, 0.03, 4, 12).translate(s * 0.6, 6.7, 0.02));
    }
    // cage globe, toothed wheel, slate half-disc in front, white sphere
    for (const a of [0, Math.PI / 3, -Math.PI / 3]) W.push(new THREE.TorusGeometry(0.85, 0.03, 4, 24).rotateY(a).translate(0, 5.3, 0));
    W.push(new THREE.TorusGeometry(0.85, 0.03, 4, 24).rotateX(Math.PI / 2).translate(0, 5.3, 0));
    W.push(new THREE.TorusGeometry(1.3, 0.05, 4, 32).translate(0, 4.5, -0.25));
    {
      const R = raw();
      for (let k = 0; k < 20; k++) {
        const a0 = k / 20 * TAU, a1 = a0 + TAU / 40, am = (a0 + a1) / 2;
        const p = (a, r) => [Math.cos(a) * r, 4.5 + Math.sin(a) * r, -0.25];
        R.tri(p(a0, 1.33), p(a1, 1.33), p(am, 1.55), [0, 0, 1], [0, 0, 1], [0, 0, 1]); R.tri(p(a0, 1.33), p(am, 1.55), p(a1, 1.33), [0, 0, -1], [0, 0, -1], [0, 0, -1]);
      }
      W.push(R.geo());
    }
    const slate = new THREE.CylinderGeometry(1.15, 1.15, 0.05, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 3.85, 0.35);
    W.push(new THREE.SphereGeometry(0.62, 16, 10).translate(0, 3.2, 0.1));
    // looping rails: a big hoop on one side and a spiral on the other, rising from the base
    W.push(new THREE.TorusGeometry(2.3, 0.045, 4, 40).rotateY(Math.PI / 2 - 0.25).translate(-1.6, 2.65, 0.3));
    { const sp = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * TAU * 1.6; sp.push(V(1.1 + Math.cos(a) * 0.9 * (1 - t * 0.3), 0.6 + t * 3.3, Math.sin(a) * 0.9 * (1 - t * 0.3))); } W.push(tube(sp, 0.035, 4)); }
    { const sp = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * TAU * 1.2 + 1; sp.push(V(Math.cos(a) * (1.6 - t * 0.6), 0.4 + t * 2.4, Math.sin(a) * (1.6 - t * 0.6))); } W.push(tube(sp, 0.03, 4)); }
    // ring of lattice frames around the base
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * TAU + 0.2, r = 1.75 + (k % 3) * 0.25, h = 1.0 + (k % 2) * 0.45, w = 0.9;
      const c = V(Math.cos(a) * r, 0.06, Math.sin(a) * r), t = V(-Math.sin(a), 0, Math.cos(a));
      const q = (u, v) => c.clone().addScaledVector(t, u).add(V(0, v, 0));
      const bar = (p, qq) => W.push(limb(p, qq, 0.022, 0.022, 4));
      bar(q(-w / 2, 0), q(-w / 2, h)); bar(q(w / 2, 0), q(w / 2, h)); bar(q(-w / 2, h), q(w / 2, h)); bar(q(-w / 2, h * 0.5), q(w / 2, h * 0.5));
      bar(q(-w / 2, 0), q(w / 2, h * 0.5)); bar(q(w / 2, h * 0.5), q(-w / 2, h));
      bar(c.clone().add(V(0, h, 0)), V(Math.cos(a) * 0.3, 1.4 + (k % 3) * 0.3, Math.sin(a) * 0.3));
    }
    const WH = C3('#ecebe6');
    const out = W.map(g => tintBy(g, (x, y, z, nx, ny) => WH.clone().multiplyScalar(0.93 + 0.07 * ny)));
    out.push(col(slate, '#55595c'));
    L.paint.push(...apply(out, M));
    kit.collideCircle(TX, TZ, 2.3, 7.5);
  }

  // =====================================================================================================
  // 8. Aurora I (Bruce White) on the AESB forecourt and Argonaut III (Edward McCullough) on the South Quad lawn
  // =====================================================================================================
  {
    const L = S('aesb');
    // forecourt paving and curb in front of AESB's west wall (x 57)
    L.stone.push(pave(49.6, 578.5, 56.9, 593.5, 0.1, '#bab6ac'), ...joints(49.6, 578.5, 56.9, 593.5, 0.1, 1.5, '#a29e95'));
    // Aurora I: one salmon ribbon, a short tail on the ground, a tall loop and a long arm to the ground
    {
      // one band of plate: a short tail on the ground runs into a tall loop (the 'eye') whose axis lies along the
      // arm, the band drifting one width sideways so it clears itself, then leaves the loop's foot, turns and runs
      // out as a long arm sloping down to the ground. Flat parts lie flat; in the loop the band's width is the axis.
      const pts = [], wd = [], up = V(0, 1, 0);
      const add = (p, loop) => { pts.push(p); wd.push(loop); };
      for (let i = 0; i <= 4; i++) { const t = i / 4; add(V(-0.75 + t * 0.32, 0.03 + t * 0.15, -2.1 + t * 1.75), false); }
      for (let i = 1; i <= 28; i++) { const t = i / 28, a = t * TAU; add(V(-0.43 + 0.86 * t, 1.62 - 1.42 * Math.cos(a) + 0.12 * Math.sin(a / 2), 1.42 * Math.sin(a) + (1 - Math.cos(a)) * 0.0), true); }
      for (let i = 1; i <= 6; i++) { const t = i / 6, a = t * Math.PI / 2; add(V(0.43 + 1.2 * (1 - Math.cos(a)), 0.2 + 0.12 * t, 1.2 * Math.sin(a)), false); }
      for (let i = 1; i <= 8; i++) { const t = i / 8; add(V(1.63 + t * 5.3, 0.32 - 0.28 * Math.pow(t, 0.8), 1.2), false); }
      const W = (i) => { if (wd[i]) return V(1, 0, 0); const T = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]); return new THREE.Vector3().crossVectors(up, T).normalize(); };
      const parts = [ribbon(pts, W, () => 0.85, 0.07)];
      const SAL = C3('#e79a7c');
      const MA = TR(52.8, 0.1, 586.0, -Math.PI / 2 + 0.05);    // the long arm runs south along the facade
      L.paint.push(...apply(parts.map(q => tintBy(q, (x, y, z, nx, ny) => SAL.clone().multiplyScalar(0.9 + 0.1 * ny))), MA));
      const c1 = at(MA, 0, 0, 0), c2 = at(MA, 4.3, 0, 1.2);
      kit.collideBox(c1.x, c1.z, 3.0, 1.0, 0.05, 3.3); kit.collideBox(c2.x, c2.z, 0.9, 5.4, 0.05, 0.5);
    }
    // Argonaut III: folded plates on a low slab (OSM outline 81-85 x, 528-535 z)
    {
      const AX = 83.05, AZ = 531.45, MA = TR(AX, 0.2, AZ, Math.PI / 2);   // local x runs south
      L.stone.push(pave(AX - 2.05, AZ - 3.55, AX + 2.05, AZ + 3.55, 0.2, '#a9a59c'));
      const pl = [
        [V(-3.1, 0, -0.5), V(-2.2, 3.3, 0.0), V(-1.3, 0.0, -0.7)],                    // prow sail
        [V(-3.0, 0, 0.6), V(-2.2, 3.3, 0.05), V(-1.2, 0.2, 0.85)],                    // second sail, folded against it
        [V(-2.2, 3.25, 0.0), V(-3.25, 0.0, 1.5), V(-3.1, 0.0, 1.35)],                 // long strut to the ground
        [V(-1.4, 1.6, -0.9), V(0.6, 0.9, -1.2), V(0.6, 0.15, 0.9), V(-1.4, 1.0, 0.9)], // broad sloping plate
        [V(0.6, 0.9, -1.2), V(3.2, 0.05, -1.4), V(3.2, 0.05, 1.1), V(0.6, 0.15, 0.9)], // stepping down to the slab
        [V(-1.4, 1.0, 0.9), V(0.6, 0.15, 0.9), V(0.4, 0.0, 1.5), V(-1.6, 0.0, 1.5)],  // skirt
        [V(-1.2, 2.1, -0.1), V(-0.2, 1.3, -0.2), V(-0.2, 0.0, -0.4), V(-1.2, 0.0, -0.4)],
      ].map(p => plate(p, 0.05));
      const OR = C3('#cf4e2c');
      L.paint.push(...apply(pl.map(g => tintBy(g, (x, y, z, nx, ny) => OR.clone().multiplyScalar(0.88 + 0.12 * Math.abs(ny)))), MA));
      kit.collideBox(AX, AZ, 3.0, 6.6, 0, 3.3);
    }
  }

  // =====================================================================================================
  // 9. Centennial, Robert Youngman: a concrete wedge of drums at the Art and Design Building's west end
  // =====================================================================================================
  {
    const L = S('artdesign');
    const CX = -505.2, CZ = 631.6, M = TR(CX, 0, CZ, 0);
    srand(91);
    const P = [];
    const sh = new THREE.Shape(); sh.moveTo(-0.75, 0); sh.lineTo(0.75, 0); sh.lineTo(0.75, 1.15); sh.lineTo(-0.75, 0.42); sh.lineTo(-0.75, 0);
    P.push(new THREE.ExtrudeGeometry(sh, { depth: 2.7, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI / 2).translate(-1.35, 0, 0));
    for (const x of [-1.42, 1.42]) { const e = new THREE.Shape(); e.moveTo(-0.8, 0); e.lineTo(0.8, 0); e.lineTo(0.8, 1.25); e.lineTo(-0.8, 0.5); e.lineTo(-0.8, 0); P.push(new THREE.ExtrudeGeometry(e, { depth: 0.16, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI / 2).translate(x - 0.08, 0, 0)); }
    // rows of drums and beads running down the slope
    const slope = Math.atan2(1.15 - 0.42, 1.5), nrm = V(0, Math.cos(slope), Math.sin(slope)).normalize();
    for (let x = -1.18; x <= 1.2; x += 0.2) {
      let s = 0.05;
      while (s < 1.55) {
        const r = 0.05 + rnd() * 0.05, l = 0.12 + rnd() * 0.3;
        if (s + l > 1.6) break;
        const z0 = -0.75 + s * Math.cos(slope), y0 = 1.15 - s * Math.sin(slope);
        const z1 = -0.75 + (s + l) * Math.cos(slope), y1 = 1.15 - (s + l) * Math.sin(slope);
        P.push(limb(V(x, y0, z0).addScaledVector(nrm, r * 0.6), V(x, y1, z1).addScaledVector(nrm, r * 0.6), r, r, 8));
        s += l + 0.03 + rnd() * 0.05;
      }
    }
    const out = apply(P, M).map(g => stoneTint(g, '#cfcbc1', '#9d998f', 3));
    L.stone.push(...out);
    L.bronze.push(...apply([plaque(0.25, 0.18, '#3a3428').rotateY(Math.PI / 2).translate(1.5, 0.35, 0)], M));
    kit.collideBox(CX, CZ, 3.0, 1.6, 0, 1.3);
  }

  // ---------------------------------------------------------------- materials, one mesh per site and material
  const object = new THREE.Group();
  const mats = {
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true }),
    bronze: kit.material({ color: '#ffffff', kind: 5, rough: 0.42, metal: 0.62, vertexColors: true }),
    paint: kit.material({ color: '#ffffff', kind: 2, rough: 0.48, metal: 0.05, vertexColors: true }),
    rust: kit.material({ color: '#ffffff', kind: 5, rough: 0.82, metal: 0.25, vertexColors: true }),
  };
  const all = { stone: [], bronze: [], paint: [], rust: [] };
  yield;
  for (const L of Object.values(sites)) { undoBase([...L.bronze, ...L.paint, ...L.rust]); for (const k of Object.keys(all)) all[k].push(...L[k]); }
  yield;
  for (const k of Object.keys(all)) if (all[k].length) { const m = yield* kit.mergeSteps(all[k], mats[k]); m.name = 'south-art:' + k; object.add(m); }
  return { object };
}
