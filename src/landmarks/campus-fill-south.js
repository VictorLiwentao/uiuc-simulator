// Campus buildings, south and west (round 9): the 29 buildings of the south farms edge, the ACES quarter, the
// Fourth Street halls and Champaign's west campus that were still procedural boxes, each fitted to its OSM outline.
// Modelled from photos where they could be found (Wikimedia Commons: the Funk ACES Library and the Irwin Academic
// Services Center; UIHistories' virtual tour: the Fourth Street halls; LMN Architects' renderings of Wymer Hall) and
// otherwise inferred from the satellite outline, the building's age and its neighbours (said so below):
//  - Funk ACES Library (2001): an octagon of red brick with limestone belt courses and cornice, tall white-framed
//    window walls on the four main faces, stacked oculi or slit windows on the diagonals, a standing-seam metal
//    pyramid roof under an octagonal brick lantern with a limestone cap.
//  - Fourth Street halls (Clark, Barton, Lundgren 1941; Noble, Flagg 1952-53; Taft, Van Doren 1956): Georgian red
//    brick, limestone base and belt course, white 6-over-6 sashes with stone heads, a white cornice, steep slate
//    gables with white dormers and end chimneys, pedimented centre bays and white porticos with balconies (from the
//    tour photo); Taft and Van Doren plainer, under hipped roofs.
//  - Irwin Academic Services Center (Royer, 1920 fraternity house; 2007 addition): Tudor revival, buff brick ground
//    floor with a pointed-arch loggia, a jettied half-timbered upper storey, steep shingle gables, tall chimneys, a
//    navy awning, and the low sign wall on Armory Avenue (from the photo).
//  - Steven S. Wymer Hall (LMN / Booth Hansen, 2025): red-brick volumes with vertical window strips, a two-storey
//    limestone block under a dark ribbed-metal volume, a full-height glass atrium entrance with a dark canopy.
//  - Greenhouses (Plant Sciences Laboratory, Turner Hall, Natural History Survey): ranges of translucent glass on
//    white aluminium bars over concrete knee walls, ridge vents, exhaust fans, benches of plants inside; the brick
//    head houses and corridors that join them. Plant Sciences Laboratory itself: three storeys of brick (inferred).
//  - Agricultural Engineering Sciences: three brick blocks with limestone bands under low standing-seam hips, joined
//    by links; the south link is a bridge over the walk (inferred).
// Round 11 rebuilt the rest from photos (University and Fighting Illini pages, The Daily Illini, The News-Gazette,
// Wikimedia Commons, architects' pages; each building's notes sit above its code) and added 21 buildings:
//  - Bromley Hall, the President's House, Mumford House, Taft House, the Meat Science Laboratory, the FarmHouse
//    fraternity (the OSM "Farm House" on Pennsylvania Avenue), Zeta Tau Alpha, Alpha Tau Omega, Sigma Nu, Delta
//    Upsilon, Koinonia House, the Police Training Institute, Bielfeldt Athletic Administration, the National Soybean
//    Research Center, the E15 parking structure, Colonel Wolfe School, the Plant Sciences Laboratory entrance, the
//    Atkins Baseball Training Center, Illinois Field's grandstand and press box (its diamond, wall, dugouts, lights and
//    scoreboard are drawn by illinois-field.js), Demirjian Park's stadium building,
//    stands, track grandstand and scoreboard.
//  - No photo found (inferred from outline, age and setting, said so in place): Art Annex Studio 1, the Natural
//    Resources garage, the soybean cyst nematode building, the small annex east of Animal Sciences, the Illinois Field
//    team building (w856838423), six Urbana houses (w904620170, w904620157, w904620194, w904620324, w897350750,
//    w897350366); the Office for the Protection of Research Subjects from an uncertain photo; the Agricultural
//    Bioprocess Laboratory coloured after the IBRL photo next door.
// Grounds: entry walks and aprons, foundation shrubs, trees; bike racks come from bike-racks.js.
// Cost: hall-kit's five merged meshes plus one translucent greenhouse-glass mesh (6 materials).
export const meta = {
  name: 'Campus buildings, south and west (round 9)',
  osm: ['w137480091', 'w137475373', 'w137480097', 'w1168776675', 'w1264844582', 'w229945784', 'w137480102', 'w137480084', 'w138048550',
    'w899088879', 'w83023679', 'w137475382', 'w138062529', 'w138062541', 'w138062537', 'w137475341', 'w137480108', 'w229692444',
    'w275865025', 'w138062547', 'w523946030', 'w138062549', 'w138062540', 'w138062542', 'w899342484', 'w905651138', 'w402039738',
    'w137480103', 'w899259458',
    // round 11
    'w626446443', 'w401517081', 'w385348467', 'w138260143', 'w387281101', 'w387281105', 'w626446449', 'w137475377', 'w1127856717',
    'w856838412', 'w1164985613', 'w934117037', 'w1164985606', 'w856838413', 'w856838423', 'w904620170', 'w904620157', 'w904620194',
    'w904620324', 'w897350750', 'w897350366'],
};
import { makeHall } from './hall-kit.js';
import { makeParts } from './campus-fill-south-parts.js';
import { drawDiamond } from './illinois-field.js';

export function* build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const Q = makeParts(kit, H);
  const { C } = Q;
  const fp = (id) => { const f = kit.footprint(id); return f && f.outer && f.outer.length > 2 ? f.outer : null; };
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('campus-fill-south: ' + name, e); } };
  let diamondGround = null;     // Illinois Field's painted ground (illinois-field.js), its own decal mesh
  const rnd = H.mkRnd(53);
  // @@R11KIT BEGIN
  // ================================================================ ROUND 11: a small kit for houses and halls drawn from photos
  const uOf = (F, x, z) => (x - F.px) * F.d[0] + (z - F.pz) * F.d[2];
  const V2 = H.THREE.Vector2;
  // a flat polygon (u, y points) laid on facade F, standing 'dep' in front of it (negative = proud)
  function fpoly(M, c, F, pts, dep) { const g = new H.THREE.ShapeGeometry(new H.THREE.Shape(pts.map(([u, y]) => new V2(u, y)))); g.translate(0, 0, -dep); g.applyMatrix4(F.m); H.add(M, g, c); }
  // a door at u on facade F. styles: classic (panelled pair under a fanlight, white pilasters, optional pediment),
  // glass (storefront door with a frame and optional canopy), arch / tudor (wood door in a stone round or pointed arch)
  function door(F, u, d = {}) {
    const st = d.style || 'classic', w = d.w ?? 1.2, y0 = d.y0 ?? (d.steps === false ? 0 : 0.32), h = (d.h ?? 2.35) - (d.y0 === undefined ? y0 * 0.6 : 0);   // on its two steps
    if (st === 'classic') {
      H.door(F, u, -0.02, { w, h, y0, leaf: h, wood: true, flat: 0.4, frame: d.c || '#2d4536', pullC: '#b08d4a' });
      if (d.fan !== false) Q.win(F, u, y0 + h + 0.02, w, 0.04, { arch: true, mull: 0, tr: [], sill: false });
      const yt = y0 + h + (d.fan !== false ? w / 2 + 0.15 : 0.15);
      for (const s of [-1, 1]) H.slab(TR, C.white, F, u + s * (w / 2 + 0.16) - 0.14, u + s * (w / 2 + 0.16) + 0.14, y0, yt, -0.12, 0);
      H.slab(TR, C.white, F, u - w / 2 - 0.45, u + w / 2 + 0.45, yt, yt + 0.26, -0.2, 0);
      if (d.ped) {
        const e = w / 2 + 0.55, a = F.P(u - e, yt + 0.26, -0.22), b = F.P(u + e, yt + 0.26, -0.22), m = F.P(u, yt + 0.26 + e * 0.42, -0.22);
        H.tri(TR, C.white, a, b, m, F.n);
        H.quad(TR, C.white, a, m, F.P(u, yt + 0.26 + e * 0.42, 0), F.P(u - e, yt + 0.26, 0), [-F.d[0], 1, -F.d[2]]);
        H.quad(TR, C.white, m, b, F.P(u + e, yt + 0.26, 0), F.P(u, yt + 0.26 + e * 0.42, 0), [F.d[0], 1, F.d[2]]);
      }
    } else if (st === 'glass') {
      H.door(F, u, -0.02, { w, h, y0, flat: 0.4, pull: 'bar', frame: d.frame || '#3a3f43', glass: C.glassT });
      if (d.canopy) { H.slab(MT, d.canopy, F, u - w / 2 - 0.7, u + w / 2 + 0.7, y0 + h + 0.25, y0 + h + 0.45, -(d.cd ?? 1.6), 0); }
    } else {
      const ys = y0 + h - (st === 'arch' ? w / 2 : w * 0.45), pts = Q.archPts(u, w, y0, ys, st === 'arch' ? 'round' : 'pointed', 0.85, 8);
      fpoly(MT, d.c || '#4a3326', F, pts, -0.022);
      H.door(F, u, -0.042, { w: w - 0.36, h: ys - y0, y0, leaf: Math.min(2.25, ys - y0 - 0.08), wood: true, flat: 0.4, frame: d.c || '#4a3326', pullC: '#b08d4a' });   // the leaves, up to the spring of the arch
      const sc = d.stone || '#cfc3a6';
      for (let i = 1; i < pts.length; i++) if (!(pts[i - 1][1] === y0 && pts[i][1] === y0)) Q.strip(TR, sc, F.P(pts[i - 1][0], pts[i - 1][1], -0.06), F.P(pts[i][0], pts[i][1], -0.06), 0.34, F.n, 0.02);
      Q.strip(TR, sc, F.P(pts[pts.length - 1][0], pts[pts.length - 1][1], -0.06), F.P(pts[0][0], pts[0][1], -0.06), 0.34, F.n, 0.02);
      if (d.label) Q.text(MT, d.labelC || '#3a3530', F, d.label, u, ys + w * 0.55 + 0.25, 0.2, -0.08, 0.02);
    }
    if (d.steps !== false) { H.slab(TR, C.conc, F, u - w / 2 - 0.55, u + w / 2 + 0.55, 0, 0.16, -1.15, 0); H.slab(TR, C.conc, F, u - w / 2 - 0.3, u + w / 2 + 0.3, 0.16, 0.32, -0.6, 0); }
  }
  // a rectangular block of a house or hall: walls (brick, siding or stucco), windows by floor on every face, doors,
  // a base course, belt, cornice and corner boards; then the roof (hip, gable along x or z, parapet gable or flat)
  // o: { top, wall, siding (lap colour) | WM, floors: [[y0, h, w]], bay, win: {...}, shut, shutG, doors: [{ f, x|z, ... }],
  //      skip(k, u, fi), hide: 'NS', base, baseC, belt, beltC, cornice, corners, roof: 'hip'|'gx'|'gz'|'px'|'pz'|'flat'|null,
  //      pitch, rise, roofC, ov, trim, dorm: { only, step, margin, w }, chim: [[x, z, y1]] }
  function hb(x0, x1, z0, z1, o) {
    const top = o.top, R = H.rectFrames(x0, x1, z0, z1), wc = o.wall, WM = o.siding ? TR : (o.WM || BR);
    for (const k of ['N', 'S', 'E', 'W']) {
      if ((o.hide || '').includes(k)) continue;
      const [F, L] = R[k];
      H.fq(WM, wc, F, 0, L, 0, top, 0);
      if (o.siding) Q.laps(F, 0, L, o.base ?? 0.5, top, o.siding);
      if (o.base) H.slab(TR, o.baseC || C.lime, F, -0.04, L + 0.04, 0, o.base, -0.06, 0);
      const ds = (o.doors || []).filter(d => d.f === k).map(d => ({ ...d, u: d.u ?? uOf(F, d.x ?? 0, d.z ?? 0) }));
      const bay = (o.bays && o.bays[k]) || o.bay || 2.8, n = Math.max(o.minW ?? 1, Math.floor((L - 0.8) / bay));
      if (L > 2.2) for (let i = 0; i < n; i++) {
        const u = L * (i + 0.5) / n;
        (o.floors || []).forEach(([y0, h, w], fi) => {
          if (fi === 0 && ds.some(d => Math.abs(d.u - u) < (d.w ?? 1.2) / 2 + (w ?? o.ww ?? 1.1) / 2 + 0.35)) return;
          if (o.skip && o.skip(k, u, fi, L)) return;
          Q.win(F, u, y0, w ?? o.ww ?? 1.1, h, { ...(o.win || {}), shut: fi === 0 ? (o.shutG ?? o.shut) : o.shut });
        });
      }
      for (const d of ds) door(F, d.u, d);
      if (o.belt) H.slab(TR, o.beltC || C.lime, F, -0.05, L + 0.05, o.belt, o.belt + 0.22, -0.05, 0);
      if (o.cornice) H.slab(TR, o.cornice, F, -0.12, L + 0.12, top - 0.38, top, -0.28, 0);
      if (o.corners) for (const s of [0, L]) H.fbx(TR, o.corners, F, s === 0 ? -0.02 : L - 0.16, s === 0 ? 0.16 : L + 0.02, 0, top, -0.04, 0);
    }
    const rc = o.roofC || '#5d6367', rf = o.roof === undefined ? 'hip' : o.roof;
    let yt = top;
    if (rf === 'hip') { const hw = Math.min(x1 - x0, z1 - z0) / 2; yt = H.hip(RF, rc, x0, x1, z0, z1, top, o.rise ?? (hw + (o.ov ?? 0.45)) * (o.pitch ?? 0.6), o.ov ?? 0.45, o.trim || C.white, '#dcd8cf').yt; }
    else if (rf === 'gx' || rf === 'gz') yt = Q.hgable(x0, x1, z0, z1, top, o.pitch ?? 0.75, rf === 'gx', { roof: rc, end: o.endC || wc, endM: o.endM || WM, trim: o.trim || C.white, ov: o.ov ?? 0.45, noEnd: o.noEnd });
    else if (rf === 'px' || rf === 'pz') yt = H.gable(x0, x1, z0, z1, top, o.pitch ?? 0.75, rf === 'px', rc, o.endC || wc, o.copeC || C.lime, o.ov ?? 0.3, WM);
    else if (rf === 'flat') { H.ext(RF, '#6e7173', kit.offset(H.rr(x0, x1, z0, z1), -0.1), top - 0.4, top + 0.05); if (o.parapet !== false) { const ring = H.rr(x0, x1, z0, z1); H.ext(TR, o.copeC || C.lime, kit.offset(ring, 0.06), top, top + (o.parapet ?? 0.4), [kit.offset(ring, -0.25)]); } }
    if (o.dorm && (rf === 'gx' || rf === 'gz' || rf === 'hip')) {
      const hw = Math.min(x1 - x0, z1 - z0) / 2, ax = rf === 'hip' ? (x1 - x0 >= z1 - z0) : rf === 'gx', p = rf === 'hip' ? ((o.rise ?? (hw + (o.ov ?? 0.45)) * (o.pitch ?? 0.6)) / (hw + (o.ov ?? 0.45))) : (o.pitch ?? 0.75);
      Q.dormers(x0, x1, z0, z1, top, p, ax, { margin: o.dorm.margin ?? (rf === 'hip' ? hw + 1.0 : 1.8), step: o.dorm.step ?? 3.2, only: o.dorm.only, w: o.dorm.w, h: o.dorm.h, white: o.dorm.white, slate: o.dorm.slate || rc });
    }
    for (const [x, z, y1, w, d] of o.chim || []) Q.chimney(x, z, top - 0.6, y1, w ?? 1.2, d ?? 0.8, o.chimC || (WM === BR ? wc : C.brick));
    return yt;
  }
  // a stone quoin column on corner u of facade F (alternating long and short blocks)
  function quoins(F, u, y0, y1, c, side) { let k = 0; for (let y = y0; y < y1 - 0.2; y += 0.6, k++) { const w = k % 2 ? 0.45 : 0.75; H.fbx(TR, c, F, side < 0 ? u : u - w, side < 0 ? u + w : u, y, Math.min(y1, y + 0.52), -0.05, 0); } }
  // checker work in the top of a gable (stone squares on a stucco or brick triangle)
  function checker(F, u0, u1, yb, yt, c, sq = 0.42, rows = 4) {
    const m = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    for (let r = 0; r < rows; r++) {
      const y = yt - 0.6 - (r + 1) * sq; const half = hw * (1 - (y + sq - yb) / (yt - yb)) - 0.2;
      for (let i = -Math.floor(half / sq); i < Math.floor(half / sq); i++) if ((i + r) % 2 === 0) H.fq(TR, c, F, m + i * sq, m + (i + 1) * sq, y, y + sq, -0.03);
    }
  }
  // a globe lamp on a black post (Bromley's entry walk)
  function globeLamp(x, z) { H.cyl(MT, '#1e2023', 0.07, 0.09, 3.6, x, 0, z, 6); H.cyl(MT, '#f3f1ea', 0.24, 0.24, 0.42, x, 3.6, z, 8); kit.lamp(x, 3.81, z, 0.46, 42); kit.collideCircle(x, z, 0.15, 3.8); }
  // a flagpole with a stars-and-stripes flag (red and white stripes, a navy canton), flying toward +x of dir
  function flagpole(x, z, h, dx = 1, dz = 0) {
    H.cyl(MT, '#d9dbdc', 0.06, 0.09, h, x, 0, z, 6); H.cyl(MT, '#d6b25a', 0.12, 0.12, 0.2, x, h, z, 6);
    const F = H.frame(x, z, -dz, dx), y1 = h - 0.3, fl = 2.4, fh = 1.3;
    for (let i = 0; i < 7; i++) { const c = i % 2 ? '#f2f2ef' : '#b3242c', ya = y1 - fh + i * fh / 7; H.fq(MT, c, F, 0.08, 0.08 + fl, ya, ya + fh / 7, 0); H.fq(MT, c, H.frame(x + dx * (0.16 + fl), z + dz * (0.16 + fl), dz, -dx), 0.08, 0.08 + fl, ya, ya + fh / 7, 0); }
    H.fq(MT, '#26325f', F, 0.08, 0.08 + fl * 0.42, y1 - fh * 0.54, y1, -0.01); H.fq(MT, '#26325f', H.frame(x + dx * (0.16 + fl), z + dz * (0.16 + fl), dz, -dx), fl - fl * 0.42 + 0.08, fl + 0.08, y1 - fh * 0.54, y1, -0.01);
    kit.collideCircle(x, z, 0.12, h);
  }
  // a fire escape down a facade: landings at each upper floor and a zigzag of stair flights (rust-red or black steel)
  function fireEscape(F, u0, u1, floors, c = '#b8402f') {
    for (const y of floors) { H.fbx(MT, c, F, u0, u1, y - 0.08, y, -1.1, 0); H.fbx(MT, c, F, u0, u1, y + 0.9, y + 0.96, -1.1, -1.04); for (let u = u0; u <= u1 + 0.01; u += 0.25) H.fq(MT, c, F, u - 0.015, u + 0.015, y, y + 0.92, -1.08); }
    for (let i = 0; i < floors.length; i++) { const ya = floors[i], yb = i ? floors[i - 1] : 0.3, a = i % 2 ? u0 + 0.2 : u1 - 0.2, b = i % 2 ? u1 - 0.2 : u0 + 0.2; H.beam(MT, c, F.P(a, ya, -0.6), F.P(b, yb, -0.6), 0.75, 0.08); H.beam(MT, c, F.P(a, ya + 0.9, -1.0), F.P(b, yb + 0.9, -1.0), 0.04, 0.05); }
  }
  // a one-storey sunroom of tall white-framed windows between white pilasters, a balustrade round its flat roof
  // (faces against the host ring are left out)
  function sunroom(ring, y, host, brick) {
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < 0.5) continue;
      const P1 = F.P(L / 2, 0, 0.25); if (host && Q.inside(host, P1[0], P1[2])) continue;
      H.fq(BR, brick, F, 0, L, 0, 0.9, 0); H.fq(TR, C.white, F, 0, L, 0.9, y, 0);
      const n = Math.max(1, Math.round(L / 1.6));
      for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n, a = u - L / n / 2 + 0.2, b = u + L / n / 2 - 0.2; H.fq(GL, C.glass, F, a, b, 1.05, y - 0.55, -0.02); H.sash(MT, C.white, F, { u0: a, u1: b, y0: 1.05, y1: y - 0.55 }, -0.03, 0.07, [u], [y - 1.2], 0.04); }
      for (let i = 0; i <= n; i++) H.fbx(TR, C.white, F, L * i / n - 0.14, L * i / n + 0.14, 0.9, y, -0.1, 0);
      H.slab(TR, C.white, F, -0.1, L + 0.1, y - 0.3, y + 0.1, -0.25, 0);
      for (let u = 0.15; u < L - 0.1; u += 0.24) H.fq(TR, C.white, F, u - 0.045, u + 0.045, y + 0.1, y + 0.85, -0.12);
      H.fbx(TR, C.white, F, 0, L, y + 0.85, y + 0.95, -0.2, 0);
    }
    H.ext(RF, '#77797a', kit.offset(ring, -0.1), y - 0.3, y + 0.05);
  }
  // a frame moved 'out' metres in front of F (for bays that stand proud of a wall)
  const fOut = (F, out) => H.frame(F.px + F.n[0] * out, F.pz + F.n[2] * out, F.n[0], F.n[2]);
  // a barrel vault over frame F: semicircle of radius r on the springing line ys centred on u, from dep d0 to d1
  function barrel(M, c, F, u, ys, r, d0, d1, seg = 8) {
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI, tm = (t0 + t1) / 2;
      const a = [u + Math.cos(t0) * r, ys + Math.sin(t0) * r], b = [u + Math.cos(t1) * r, ys + Math.sin(t1) * r];
      H.quad(M, c, F.P(a[0], a[1], d0), F.P(b[0], b[1], d0), F.P(b[0], b[1], d1), F.P(a[0], a[1], d1), [F.d[0] * Math.cos(tm), Math.sin(tm), F.d[2] * Math.cos(tm)]);
    }
  }
  const half = (u, ys, r, seg = 8) => { const p = [[u + r, ys]]; for (let i = 1; i < seg; i++) { const t = i / seg * Math.PI; p.push([u + Math.cos(t) * r, ys + Math.sin(t) * r]); } p.push([u - r, ys]); return p; };
  const collideF = (F, u0, u1, d0, d1, h) => { const p = F.P((u0 + u1) / 2, 0, (d0 + d1) / 2), ax = Math.abs(F.d[0]) > 0.5; kit.collideBox(p[0], p[2], ax ? u1 - u0 : Math.abs(d1 - d0), ax ? Math.abs(d1 - d0) : u1 - u0, 0, h); };
  // @@R11KIT END

  // ================================================================ shared builders
  // a Georgian hall: brick walls with white sashes on the OSM ring, belt course, white cornice, roofs per rectangle
  // roofs: [{ r: [x0, x1, z0, z1], ax: 'x' | 'z', type: 'gable' | 'hip', dorm: true, pitch }]
  function georgian(id, o) {
    const ring = o.ring || fp(id); if (!ring) return;
    const top = o.top ?? 10.3, fl = o.floors ?? [0, 3.6, 6.9], brick = o.brick ?? C.brickG, pitch0 = o.pitch ?? 0.78;
    H.hall(ring, { floors: fl, top, base: 1.0, gSill: 1.0, brick, heads: true, muntins: true, doorStyle: o.doorStyle ?? 'classic', noRoof: true, noCope: true,
      ww: o.ww ?? 1.15, gw: 1.0, bay: o.bay ?? 3.3, sill: 0.8, head: 0.55, pairEvery: 0, C: { stone: C.lime, frame: C.white, sill: C.lime }, doors: o.doors || [], seed: o.seed || 5 });
    Q.band(TR, C.lime, ring, fl[1] - 0.12, fl[1] + 0.14, 0.05);
    Q.band(TR, C.white, ring, top - 0.62, top - 0.12, 0.1);
    Q.band(TR, C.white, ring, top - 0.12, top + 0.1, 0.36);
    H.ext(RF, '#55595c', kit.offset(ring, -0.2), top - 0.5, top + 0.02);     // ceiling of the attic between roof pieces
    const inSkip = (p) => (o.skip || []).some(([xa, xb, za, zb]) => p[0] > xa && p[0] < xb && p[2] > za && p[2] < zb);
    for (const rf of o.roofs || []) {
      const [x0, x1, z0, z1] = rf.r, alongX = rf.ax === 'x', p = rf.pitch ?? pitch0, hw = Math.min(x1 - x0, z1 - z0) / 2;
      let eaveY = top;
      if (rf.type === 'hip') { H.hip(RF, C.slate, x0, x1, z0, z1, top, (hw + 0.45) * p, 0.45, C.white, C.whiteS); eaveY = top + 0.45 * p; }
      else H.gable(x0, x1, z0, z1, top, p, alongX, C.slate, brick, C.lime, 0.4);
      if (rf.dorm !== false) Q.dormers(x0, x1, z0, z1, eaveY, p, rf.type === 'hip' ? (x1 - x0 >= z1 - z0) : alongX,
        { margin: rf.type === 'hip' ? hw + 1.2 : 2.6, step: o.dStep ?? 3.1, skip: (k, u, F) => inSkip(F.P(u, 0, 0)), only: rf.only });
    }
    for (const [x, z, y1] of o.chim || []) Q.chimney(x, z, top - 0.5, y1, 1.3, 0.9, brick);
    for (const pd of o.peds || []) { const e = Q.edgeAt(ring, pd.x, pd.z); Q.pediment(e.F, e.u, pd.w, top + 0.1, pd.mp ?? pitch0, pd.gp ?? 0.5); }
    for (const pc of o.porticos || []) { const e = Q.edgeAt(ring, pc.x, pc.z); Q.portico(e.F, e.u, pc); }
    grounds(ring, o);
  }
  // grounds for a building: entry walks from each door, foundation shrubs either side, trees
  function grounds(ring, o) {
    for (const d of o.doors || []) {
      if (d[2] === 0) continue;             // a service door: no walk
      const e = Q.edgeAt(ring, d[0], d[1]); if (!e) continue;
      const len = d[2] ?? 6, a = e.F.P(e.u, 0, 0), b = e.F.P(e.u, 0, -len);
      Q.walkAB([a[0], a[2]], [b[0], b[2]], o.walkW ?? 2.4);
      if (o.shrubs !== false && e.L > 10) { Q.shrubRow(e.F, Math.max(1.6, e.u - 9), e.u - 3.4, 1.1, 2.0, 0.9); Q.shrubRow(e.F, e.u + 3.4, Math.min(e.L - 1.6, e.u + 9), 1.1, 2.0, 0.9); }
    }
    for (const [x, z, h, k] of o.trees || []) kit.tree(x, 0, z, h, k || 'maple');
    for (const [x, z, h] of o.bushes || []) kit.shrub(x, 0, z, h, h * 1.3);
  }
  // a modern/mid-century brick block: hall-kit punched windows, limestone bands, flat roof, rooftop units
  function brickBlock(ring, o) {
    H.hall(ring, { floors: o.floors, top: o.top, base: o.base ?? 0.8, gSill: o.gSill ?? 0.8, brick: o.brick ?? C.brick, bands: o.bands ?? true, ww: o.ww ?? 1.6, gw: o.gw ?? 1.2,
      bay: o.bay ?? 3.3, head: o.head ?? 0.55, sill: o.sill ?? 0.85, pairEvery: 0, piers: o.piers, heads: o.heads, muntins: o.muntins,
      C: { stone: o.stone || C.lime, frame: o.frame || '#d9d8d2', sill: o.stone || C.lime, ...(o.C || {}) }, cope: o.cope || o.stone || C.lime,
      roofCol: o.roofCol || '#727577', glass: o.glass, doors: o.doors || [], rtus: o.rtus, seed: o.seed || 11, noRoof: o.noRoof, noCope: o.noCope, doorStyle: o.doorStyle });
    grounds(ring, o);
  }

  // ================================================================ FUNK ACES LIBRARY
  safe('Funk', () => {
    const ring = fp('w83023679'); if (!ring) return;
    let cx = 0, cz = 0; ring.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= ring.length; cz /= ring.length;
    const BRK = '#7b3a2b', LIM = '#d6cdb6', GLS = '#2b3b45';
    const YB = 0.6, Y1 = 4.15, Y2 = 5.6, Y3 = 14.4, YF = 15.55, YC = 16.9;
    const rect = (u0, u1, y0, y1, D = 0.28, g = GLS) => ({ pts: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], D, g, rc: LIM, rM: TR, u0, u1, y0, y1 });
    const circ = (u, y, r) => Array.from({ length: 14 }, (_, i) => [u + Math.cos(i / 14 * Math.PI * 2) * r, y + Math.sin(i / 14 * Math.PI * 2) * r]);
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, card = Math.abs(F.n[0]) > 0.92 || Math.abs(F.n[2]) > 0.92;
      const holes = [], wins = [];
      if (card) {
        const doorFace = Math.abs(F.n[2]) > 0.92;
        for (const k of [-1, 0, 1]) {
          const u = L / 2 + k * 4.75, w = 3.5, isDoor = doorFace && k === 0;
          const up = rect(u - w / 2, u + w / 2, Y2, Y3); holes.push(up); wins.push([up, 'tall']);
          const gr = rect(u - w / 2, u + w / 2, isDoor ? 0 : YB + 0.15, Y1, isDoor ? 0.4 : 0.28, isDoor ? null : GLS); holes.push(gr); wins.push([gr, isDoor ? 'door' : 'ground']);
        }
      } else if (F.n[0] < 0) {
        for (const y of [7.1, 9.95, 12.8]) holes.push({ pts: circ(L / 2, y, 0.72), D: 0.3, g: GLS, rc: LIM, rM: TR });
        const dr = rect(L * 0.28 - 1.0, L * 0.28 + 1.0, 0, 3.0, 1.4, null); holes.push(dr); wins.push([dr, 'recess']);
        const gw = rect(L * 0.7 - 0.55, L * 0.7 + 0.55, 1.0, 3.3); holes.push(gw); wins.push([gw, 'ground']);
      } else {
        for (const k of [-1, 0, 1]) { const u = L / 2 + k * 3.6; const up = rect(u - 0.75, u + 0.75, Y2, Y3); holes.push(up); wins.push([up, 'tall']); const g = rect(u - 0.75, u + 0.75, YB + 0.15, Y1); holes.push(g); wins.push([g, 'ground']); }
      }
      Q.pwall(BR, BRK, F, 0, L, 0, YF, holes);
      // limestone base and the piers' belt bands at the two upper floor lines (the window walls run through)
      const spans = (y0, y1) => { const cut = holes.filter(h => h.u0 !== undefined && h.y0 < y1 && h.y1 > y0).map(h => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]); const out = []; let c0 = 0; for (const [a, b] of cut) { if (a > c0 + 0.05) out.push([c0, a]); c0 = Math.max(c0, b); } if (c0 < L - 0.05) out.push([c0, L]); return out; };
      for (const [a, b] of spans(0, YB)) H.slab(TR, LIM, F, a, b, 0, YB, -0.05, 0);
      for (const yb of [8.6, 11.6]) for (const [a, b] of spans(yb, yb + 0.32)) H.slab(TR, LIM, F, a, b, yb, yb + 0.32, -0.04, 0);
      for (const [h, kind] of wins) {
        const w = h.u1 - h.u0, ms = [h.u0 + w / 3, h.u0 + 2 * w / 3];
        if (kind === 'tall') { const trs = []; for (let y = h.y0 + 0.6; y < h.y1 - 0.15; y += 0.6) trs.push(y); H.sash(MT, '#f2f2ee', F, h, 0.25, 0.08, w > 2 ? ms : [], trs, 0.045); }
        else if (kind === 'ground') H.sash(MT, '#f2f2ee', F, h, 0.25, 0.08, w > 2 ? ms : [], [h.y0 + (h.y1 - h.y0) * 0.5], 0.05);
        else if (kind === 'door') {
          const u = (h.u0 + h.u1) / 2;
          H.fq(GL, C.glassT, F, h.u0, h.u1, 0, h.y1, 0.39);
          H.sash(MT, '#f2f2ee', F, h, 0.37, 0.09, [u - 0.9, u, u + 0.9], [2.7], 0.07);
          H.fbx(MT, '#b9bcbc', F, u - 0.5, u - 0.44, 0.95, 1.15, 0.3, 0.37); H.fbx(MT, '#b9bcbc', F, u + 0.44, u + 0.5, 0.95, 1.15, 0.3, 0.37);
          H.hq(TR, C.conc, F, h.u0 - 1.4, h.u1 + 1.4, 0.05, -3.2, 0.3, 1);
        } else if (kind === 'recess') {
          const u = (h.u0 + h.u1) / 2;
          H.fq(MT, '#3a3f43', F, h.u0, h.u1, 0, 2.6, 1.39); H.fq(GL, C.glassT, F, h.u0 + 0.1, h.u1 - 0.1, 2.65, 2.95, 1.38);
          H.fq(MT, '#2b2f32', F, u - 0.02, u + 0.02, 0, 2.6, 1.38);
          for (const s of [-1, 1]) H.fbx(MT, '#d9dad6', F, u + s * 1.45 - 0.08, u + s * 1.45 + 0.08, 1.9, 2.3, -0.12, 0), kit.lamp(...F.P(u + s * 1.45, 2.1, -0.14), 0.24, 9);   // wall lamps
        }
      }
    }
    Q.band(TR, LIM, ring, 4.5, 5.05, 0.07);
    Q.band(TR, LIM, ring, YF, YC, 0.1);
    Q.band(TR, LIM, ring, YC, YC + 0.25, 0.32);
    // the standing-seam pyramid and the lantern
    const n = ring.length, B = kit.offset(ring, 0.42), T = ring.map(([x, z]) => [cx + (x - cx) * 0.36, cz + (z - cz) * 0.36]);
    const yb = YC + 0.2, yt = 23.2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = [B[i][0], yb, B[i][1]], b = [B[j][0], yb, B[j][1]], c = [T[j][0], yt, T[j][1]], d = [T[i][0], yt, T[i][1]];
      const mx = (B[i][0] + B[j][0]) / 2 - cx, mz = (B[i][1] + B[j][1]) / 2 - cz;
      H.quad(RF, '#8d9397', a, b, c, d, [mx, 8, mz]);
      const u = [b[0] - a[0], 0, b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (nn[1] < 0) nn = nn.map(q => -q);
      const L = (t, p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      for (let k = 1; k < 26; k++) { const t = k / 26; Q.strip(MT, '#b3b8bb', L(t, a, b), L(t, d, c), 0.05, nn, 0.025); }
      Q.strip(MT, '#b3b8bb', a, d, 0.18, nn, 0.04);    // hip cap
    }
    H.ext(BR, BRK, T, yt - 0.4, 27.0);
    Q.band(TR, LIM, T, yt - 0.4, yt + 0.25, 0.08);
    H.ext(TR, LIM, kit.offset(T, 0.24), 26.6, 27.3);
    H.ext(TR, LIM, kit.offset(T, 0.08), 27.3, 27.5);
    for (const e of H.ringFrames(T)) for (const s of [-1, 1]) H.fq(GL, '#3b4a52', e.F, e.L / 2 + s * 1.0 - 0.35, e.L / 2 + s * 1.0 + 0.35, 24.2, 25.9, -0.01);   // lantern slots
    // grounds: name plinth by the north door, shrubs, ornamental trees
    const N = Q.edgeAt(ring, 176, 478.9), S = Q.edgeAt(ring, 176, 519.5);
    for (const E of [N, S]) { Q.shrubRow(E.F, 1.2, E.u - 2.6, 1.0, 1.8, 0.85); Q.shrubRow(E.F, E.u + 2.6, E.L - 1.2, 1.0, 1.8, 0.85); }
    { const F = N.F, u = N.u + 6.5; H.fbx(TR, LIM, F, u - 2.3, u + 2.3, 0, 0.9, -3.6, -3.15); Q.text(MT, '#2b2f33', F, 'FUNK ACES LIBRARY', u, 0.32, 0.26, -3.6, 0.03); const p = F.P(u, 0, -3.4); kit.collideBox(p[0], p[2], 4.6, 0.5, 0, 0.9); }
    kit.tree(150.5, 0, 486, 6.5, 'orn'); kit.tree(201.5, 0, 512, 6.5, 'orn');
  });
  yield;

  // ================================================================ PLANT SCIENCES LABORATORY AND GREENHOUSE
  safe('PlantSci', () => {
    if (!fp('w137480091')) return;
    // the lab (photos: the Plant Sciences Laboratory's own pages): two storeys of red brick with a limestone coping and
    // dark-framed windows, the entrance in a brick gabled portal with a limestone band and a small square window
    brickBlock(H.rr(362.1, 433.5, 509.7, 537.3), { floors: [0, 4.1], top: 8.6, brick: '#86402d', ww: 1.7, gw: 1.0, bay: 4.2, bands: false, frame: '#3a3f43', stone: '#d3cbb9',
      doors: [[397.8, 509.7, 8], [362.1, 520, 0]], rtus: [[372, 516, 3, 2.4], [428, 530, 3, 2.4], [410, 523, 3.4, 2.6]], seed: 21,
      trees: [[384, 503, 7, 'orn'], [412, 503, 7, 'orn']] });
    { const [F] = H.rectFrames(362.1, 433.5, 509.7, 537.3).N, u = uOf(F, 397.8, 509.7), BRK = '#86402d', LS = '#d3cbb9';
      for (const s of [-1, 1]) { H.fbx(BR, BRK, F, s < 0 ? u - 3.3 : u + 2.1, s < 0 ? u - 2.1 : u + 3.3, 0, 6.2, -2.0, 0); collideF(F, s < 0 ? u - 3.3 : u + 2.1, s < 0 ? u - 2.1 : u + 3.3, -2.0, 0, 6.2); }
      H.fbx(BR, BRK, F, u - 2.1, u + 2.1, 3.6, 6.2, -2.0, 0); H.fbx(TR, LS, F, u - 3.35, u + 3.35, 3.55, 3.85, -2.05, 0); H.hq(TR, '#e2ddd2', F, u - 2.1, u + 2.1, 3.585, -2.0, 0, -1);
      const gp = [[u - 3.4, 6.2], [u + 3.4, 6.2], [u, 8.0]]; fpoly(BR, BRK, F, gp, -2.0); H.fbx(BR, BRK, F, u - 3.3, u + 3.3, 6.2, 6.3, -2.0, 0);
      for (const [a, b] of [[gp[0], gp[2]], [gp[2], gp[1]]]) Q.strip(TR, LS, F.P(a[0], a[1] + 0.08, -2.08), F.P(b[0], b[1] + 0.08, -2.08), 0.3, F.n, 0.02);
      H.fq(TR, LS, F, u - 0.55, u + 0.55, 6.45, 7.4, -2.03); H.fq(GL, '#2a3036', F, u - 0.4, u + 0.4, 6.6, 7.25, -2.05);
      Q.uniSign(F, u + 8.5, -7.0, ['PLANT SCIENCES', 'LABORATORY'], { w: 2.6, ch: 0.17 }); }
    // head houses: one storey of brick with clerestory windows (the greenhouse service corridors)
    brickBlock([[372.3, 537.3], [430.1, 537.3], [430.1, 552.5], [414.3, 552.5], [414.3, 555.4], [372.3, 555.4]], { floors: [0], top: 5.0, brick: '#80402f', ww: 1.4, bay: 4.2, gSill: 2.6, bands: false, doors: [[430.1, 545, 0]], seed: 22 });
    brickBlock([[328.3, 528.7], [362.1, 528.7], [362.1, 537.3], [372.3, 537.3], [372.3, 556.0], [328.4, 556.0]], { floors: [0, 4.0], top: 8.2, brick: '#80402f', ww: 1.6, bay: 3.4, doors: [[328.35, 542, 0]], rtus: [[345, 542, 2.6, 2.2]], seed: 23 });
    // the glass corridor spine and the ranges off it
    Q.ghRange(372.4, 376.7, 555.4, 617.6, { alongX: false, eave: 3.2, rise: 1.2, fans: false, noPlants: true });
    const wR = [[561.4, 570.1], [575.2, 583.6], [588.9, 598.3], [603.5, 612.3]], eR = [[561.2, 569.6], [575.1, 583.5], [588.9, 597.8]];
    wR.forEach(([z0, z1], i) => Q.ghRange(328.5, 372.4, z0, z1, { closeEnd: 1, tall: i === 1 ? 0.6 : 0.05, roofGlass: i === 2 ? '#f3f5f2' : null }));
    eR.forEach(([z0, z1], i) => Q.ghRange(376.7, 433.4, z0, z1, { closeEnd: -1, tall: i === 0 ? 0.55 : 0.08, roofGlass: i === 1 ? '#f3f5f2' : null, flowers: i === 2 ? 0.18 : 0.06 }));
    Q.ghRange(377.0, 380.5, 603.6, 612.1, { alongX: false, eave: 2.9, rise: 1.0, fans: false, noPlants: true });
    Q.ghRange(328.7, 396.4, 617.6, 626.6, { tall: 0.2 });
    // service apron along the west range ends
    Q.walk(322.5, 328.3, 560, 627, C.conc);
  });
  yield;

  // ================================================================ TURNER HALL GREENHOUSE
  safe('TurnerGH', () => {
    if (!fp('w137480097')) return;
    brickBlock(H.rr(242.05, 266.0, 537.05, 547.55), { floors: [0], top: 5.2, brick: '#7c3e2e', ww: 1.6, bay: 3.6, bands: false, doors: [[242.05, 542.3, 5]], seed: 31 });
    brickBlock(H.rr(260.8, 266.0, 547.55, 629.6), { floors: [0], top: 4.4, brick: '#7c3e2e', ww: 1.3, bay: 4.4, gSill: 1.6, bands: false, noCope: false, seed: 32, shrubs: false });
    brickBlock(H.rr(261.3, 270.0, 629.6, 632.8), { floors: [0], top: 3.8, brick: '#7c3e2e', ww: 1.2, bay: 3, bands: false, doors: [[265.6, 632.8, 4]], seed: 33, shrubs: false });
    [[549.8, 561.1], [563.8, 574.8], [577.5, 588.3], [591.2, 602.3], [604.7, 615.6], [618.7, 629.6]].forEach(([z0, z1], i) =>
      Q.ghRange(266.0, 306.3, z0, z1, { closeEnd: -1, eave: 3.6, tall: i === 3 ? 0.5 : 0.06, flowers: i === 0 ? 0.2 : 0.06, roofGlass: i === 4 ? '#f3f5f2' : null }));
    Q.ghRange(236.7, 260.8, 604.9, 619.1, { closeEnd: 1, eave: 3.2 });
    Q.ghRange(240.0, 260.8, 619.3, 629.6, { closeEnd: 1, eave: 3.2, flowers: 0.25 });
  });

  // ================================================================ NATURAL HISTORY SURVEY GREENHOUSE
  safe('NHS-GH', () => {
    if (!fp('w137475341')) return;
    Q.ghRange(-210.7, -179.65, 710.3, 721.05, { closeEnd: 0, eave: 3.0, flowers: 0.2 });
    Q.ghRange(-210.85, -179.1, 724.65, 738.45, { eave: 3.1, tall: 0.3 });
    brickBlock(H.rr(-197.6, -192.7, 721.05, 724.65), { floors: [0], top: 3.8, brick: '#8a5a44', ww: 1.0, bay: 3, bands: false, seed: 41 });
  });
  yield;

  // ================================================================ AGRICULTURAL ENGINEERING SCIENCES
  safe('AESB', () => {
    if (!fp('w137475373')) return;
    const top = 12.6, br = '#7f3d2d', o = { floors: [0, 4.4, 8.4], top, brick: br, ww: 2.0, bay: 4.0, noCope: true, noRoof: true, seed: 51 };
    const PAV = [[58.4, 546.8], [66.2, 546.9], [66.3, 540], [71.9, 540], [72.1, 553.4], [58.4, 553.4]];
    const A = [[58.4, 553.4], [72.1, 553.4], [87.6, 553.3], [87.4, 575.1], [73.05, 575.05], [73.05, 577.15], [67.55, 577.15], [67.55, 570.1], [58.2, 570.1]];
    const B = [[58.8, 577.15], [73.0, 577.15], [73.0, 582.45], [88.4, 582.6], [87.8, 649.65], [58.2, 649.45]];
    const Cc = [[57.5, 660.2], [74.75, 660.35], [74.8, 661.4], [88.8, 661.6], [88.4, 710.8], [75.5, 710.7], [75.4, 723.4], [67.4, 723.3], [67.4, 717.3], [57, 717.3]];
    brickBlock(PAV, { ...o, top: 16.4, floors: [0, 4.4, 8.4, 12.4], noRoof: false, noCope: false, glass: [[62, 74, 536, 542, 0.9, 15.6]], doors: [[69.1, 540, 7]], seed: 52 });
    brickBlock(A, { ...o, doors: [[87.5, 564, 5]] });
    brickBlock(B, { ...o, glass: [[85, 92, 607, 625, 3.3, 12.3]], doors: [[88.1, 616, 9]], seed: 53, trees: [[95, 596, 8, 'maple'], [95, 638, 8, 'maple']] });
    brickBlock(Cc, { ...o, doors: [[88.6, 686, 9], [71.4, 723.35, 5]], seed: 54 });
    for (const R of [PAV, A, B, Cc]) H.ext(RF, '#6c6f71', kit.offset(R, -0.15), top - 0.5, top + 0.02);
    // flat roofs behind a limestone coping (photos: the building's flat-topped brick blocks)
    for (const R of [PAV, A, B, Cc]) Q.band(TR, C.lime, R, top - 0.1, top + 0.4, 0.1);
    // the south link: a two-storey bridge over the walk (the path runs under it)
    const [lx0, lx1, lz0, lz1] = [67.2, 74.8, 649.45, 660.3], YB2 = 4.4;
    const LR = H.rectFrames(lx0, lx1, lz0, lz1);
    for (const k of ['E', 'W']) {
      const [F, L] = LR[k];
      const hs = []; for (const y0 of [5.3, 9.3]) for (let u = 0.9; u + 1.5 < L - 0.6; u += 2.4) hs.push({ u0: u, u1: u + 1.5, y0, y1: y0 + 2.3, D: 0.2, rc: C.lime, rM: TR });
      H.wall(BR, br, F, 0, L, YB2, top, 0, hs); for (const h of hs) H.sash(MT, '#d9d8d2', F, h, 0.17, 0.07, [], [h.y0 + 1.0]);
      H.slab(TR, C.lime, F, -0.05, L + 0.05, YB2 - 0.05, YB2 + 0.5, -0.08, 0);
      H.slab(TR, C.lime, F, -0.08, L + 0.08, top - 0.1, top + 0.35, -0.14, 0.3);
    }
    H.hq(TR, '#d4d0c8', LR.S[0], 0, lx1 - lx0, YB2, 0, lz1 - lz0, -1);
    H.ext(RF, '#6c6f71', H.rr(lx0 + 0.1, lx1 - 0.1, lz0, lz1), top - 0.5, top + 0.02);
    for (const [x, z] of [[lx0 + 0.4, lz0 + 1.2], [lx1 - 0.4, lz0 + 1.2], [lx0 + 0.4, lz1 - 1.2], [lx1 - 0.4, lz1 - 1.2]]) H.bx(TR, '#cfc8bb', x - 0.3, x + 0.3, 0, YB2, z - 0.3, z + 0.3);
    // the passage stays open: drop the outline's blocker and collide the blocks and the bridge piers instead
    kit.uncollideFootprint('w137475373');
    for (const R of [PAV, A, B, Cc]) kit.collidePoly(R, top);
    for (const [x, z] of [[lx0 + 0.4, lz0 + 1.2], [lx1 - 0.4, lz0 + 1.2], [lx0 + 0.4, lz1 - 1.2], [lx1 - 0.4, lz1 - 1.2]]) kit.collideBox(x, z, 0.6, 0.6, 0, YB2);
  });
  yield;

  // ================================================================ ART ANNEX STUDIO 1 (industrial studio block)
  safe('ArtAnnex', () => {
    const ring = fp('w137480102'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.8], top: 9.6, brick: '#86452f', ww: 2.8, gw: 1.0, bay: 4.4, head: 0.4, sill: 0.9, gSill: 1.0, muntins: true, bands: false,
      frame: '#3e4447', stone: '#bdb5a6', doors: [[193.3, 603.2, 5], [184.2, 639.45, 4], [156.6, 629.3, 0]], seed: 61, shrubs: false });
    // roof monitors (north light for the studios) and a roll-up door on the south yard
    for (const x of [144, 156]) {
      H.bx(MT, '#8d9294', x - 2.2, x + 2.2, 9.7, 11.4, 581, 625);
      for (const s of [-1, 1]) H.fq(GL, '#33424b', H.frame(x + s * 2.2, s > 0 ? 625 : 581, s, 0), 0.4, 43.6, 10.0, 11.1, -0.01);
      H.bx(MT, '#74797b', x - 2.45, x + 2.45, 11.4, 11.55, 580.8, 625.2);
    }
    const F = H.frame(134.6, 629.3, 0, 1);
    H.fbx(MT, '#c9ccc8', F, 9.0, 13.2, 0, 4.2, -0.05, 0.05);
    for (let y = 0.3; y < 4.2; y += 0.3) H.fq(MT, '#a8aca9', F, 9.0, 13.2, y, y + 0.04, -0.06);
    Q.walk(141.5, 147.5, 629.3, 636, C.conc);
    // the studio entrance on the south side (a shop door of the game sits here)
    H.fq(MT, '#3e4447', F, 20.2, 23.8, 3.8, 4.4, -0.03); Q.text(MT, '#f2f2ee', F, 'ART ANNEX', 22.0, 3.95, 0.3, -0.05, 0.02);
    Q.walk(155.4, 157.8, 629.3, 634, C.paveL);
  });

  // ================================================================ BIOPROCESSING HIGH BAY (unnamed, by the Agricultural Bioprocess Laboratory)
  safe('HighBay', () => {
    const ring = fp('w899088879'); if (!ring) return;
    const HB = H.rr(158.45, 178.75, 681.6, 726.55), HT = 13.0;
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = H.rectFrames(...[158.45, 178.75, 681.6, 726.55])[k]; if (k === 'W') { /* the office wing abuts most of it */ }
      const holes = [{ u0: 0.4, u1: L - 0.4, y0: 10.4, y1: 12.0, D: 0.12, g: '#33434c' }];
      if (k === 'E') for (const u of [L * 0.3, L * 0.7]) holes.push({ u0: u - 2.2, u1: u + 2.2, y0: 0, y1: 5.0, D: 0.2, g: null });
      H.wall(MT, '#b5babd', F, 0, L, 0, HT, 0, holes);
      for (let u = 0.3; u < L; u += 0.6) H.fq(MT, '#9fa5a8', F, u - 0.04, u + 0.04, 0.3, 10.3, -0.02);
      for (let u = 0.3; u < L; u += 0.6) H.fq(MT, '#9fa5a8', F, u - 0.04, u + 0.04, 12.1, HT - 0.1, -0.02);
      H.fbx(MT, '#6d7275', F, 0, L, 0, 0.3, -0.04, 0);
      for (const h of holes) if (h.g === null) { H.fq(MT, '#d6d8d4', F, h.u0, h.u1, 0, h.y1, 0.18); for (let y = 0.3; y < h.y1; y += 0.32) H.fq(MT, '#b1b5b2', F, h.u0, h.u1, y, y + 0.04, 0.17); H.hq(TR, C.conc, F, h.u0 - 1, h.u1 + 1, 0.05, -6, 0.2, 1); }
      else for (let u = 1.5; u < L; u += 1.5) H.fq(MT, '#5d6265', F, u - 0.04, u + 0.04, 10.4, 12.0, 0.1);
      H.slab(MT, '#7a7f82', F, -0.05, L + 0.05, HT, HT + 0.3, -0.1, 0.3);
    }
    H.ext(RF, '#7d8082', kit.offset(HB, -0.15), HT - 0.4, HT + 0.05);
    for (const [x, z] of [[165, 690], [172, 705], [165, 718]]) H.rtu(x, z, 3.2, 2.4, HT + 0.05, 1.5);
    for (const [x, z] of [[176, 688], [176, 696]]) { H.cyl(MT, '#c4c7c8', 0.4, 0.4, 4.0, x, HT, z, 10); }
    // the office and lab wing: two storeys of dark brick under glass ribbons, glass entrance on the west
    const OW = [[158.45, 703.9], [158.45, 726.55], [116.2, 726.7], [116.2, 719.5], [113.4, 719.5], [113.4, 711.9], [116.8, 711.8], [116.8, 704]];
    brickBlock(OW, { floors: [0, 4.4], top: 9.2, brick: '#8b3f2c', ww: 2.6, gw: 1.0, bay: 3.0, bands: true, frame: '#3a3e41', stone: '#e3dcc8', cope: '#e3dcc8',
      glass: [[112, 118, 710, 721, 0, 8.8]], doors: [[113.4, 715.7, 6]], rtus: [[128, 715, 2.6, 2.2], [146, 715, 2.6, 2.2]], seed: 81 });
    H.bx(TR, '#e3dcc8', 110.2, 113.4, 3.3, 3.6, 712.2, 719.2); H.bx(MT, '#3a3e41', 110.1, 113.4, 3.2, 3.3, 712.1, 719.3);
    for (const z of [712.5, 718.9]) { H.cyl(MT, '#3a3e41', 0.09, 0.09, 3.2, 110.5, 0, z, 6); kit.collideCircle(110.5, z, 0.12, 3.2); }
  });

  // ================================================================ AGRICULTURAL BIOPROCESS LABORATORY
  safe('ABL', () => {
    const ring = fp('w137480108'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.2], top: 8.8, brick: '#8f4430', ww: 1.5, bay: 3.2, frame: '#e7e3d8', stone: '#e3dcc8', doors: [[140.8, 669.55, 4]], rtus: [[140, 690, 3, 2.4], [150, 690, 2.4, 2]], seed: 91 });
    H.bx(MT, '#a3a7a9', 128, 136, 8.9, 11.4, 685, 695);
    H.cyl(MT, '#c4c7c8', 0.35, 0.35, 3.5, 152, 8.9, 685, 10);
  });
  yield;

  // ================================================================ SOYBEAN CYST / NEMATODE RESEARCH BUILDING
  safe('SCN', () => {
    const ring = fp('w137480103'); if (!ring) return;
    brickBlock(ring, { floors: [0], top: 4.4, brick: '#a06a4c', ww: 1.4, bay: 3.4, bands: false, noRoof: true, noCope: true, doors: [[369.5, 493.15, 4]], seed: 95 });
    H.gable(351.6, 387.5, 493.1, 503.1, 4.4, 0.25, true, '#8b9195', '#a06a4c', '#cfc8bb', 0.5);
    for (let x = 352.2; x < 387.2; x += 0.6) for (const [z0, z1] of [[492.6, 498.1], [498.1, 503.6]]) Q.strip(MT, '#a3a9ac', [x, z0 < 498 ? 4.27 : 5.65, z0 < 498 ? 492.6 : 498.1], [x, z0 < 498 ? 5.65 : 4.27, z0 < 498 ? 498.1 : 503.6], 0.04, [0, 1, z0 < 498 ? -0.25 : 0.25], 0.02);
  });

  // ================================================================ SMALL ANNEX (unnamed, east of Animal Sciences)
  safe('Annex', () => {
    const ring = fp('w899259458'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.0], top: 8.2, brick: '#7e3d2c', ww: 1.4, bay: 3.2, doors: [[225, 388.25, 5]], rtus: [[222, 394, 2.4, 2]], seed: 97 });
  });

  // ================================================================ NATURAL RESOURCES GARAGE
  safe('NRGarage', () => {
    const ring = fp('w137475382'); if (!ring) return;
    const top = 5.8, wc = '#a88d6f';
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e;
      // the court faces (looking into the U, or north at the yard) get overhead doors; the rest small high windows
      const P0 = F.P(L / 2, 0, 0), court = P0[0] > -124.3 && P0[0] < -111.2 && (P0[2] < 712 || P0[2] > 725.5);
      const holes = [];
      if (court && L > 5) { const n = Math.max(1, Math.floor((L - 1) / 4.6)), st = L / n; for (let i = 0; i < n; i++) { const u = st * (i + 0.5); holes.push({ u0: u - 1.8, u1: u + 1.8, y0: 0, y1: 4.2, D: 0.2, g: null, door: true }); } }
      else if (L > 4) { const n = Math.floor(L / 4.0); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; holes.push({ u0: u - 0.8, u1: u + 0.8, y0: 2.8, y1: 4.0, D: 0.15, g: '#2c363c' }); } }
      H.wall(BR, wc, F, 0, L, 0, top, 0, holes);
      for (const h of holes) {
        if (h.door) { H.fq(MT, '#dad9d2', F, h.u0, h.u1, 0, h.y1, 0.19); for (let y = 0.35; y < h.y1; y += 0.35) H.fq(MT, '#b7b6ae', F, h.u0, h.u1, y, y + 0.04, 0.185); H.fq(GL, '#2c363c', F, h.u0 + 0.4, h.u1 - 0.4, 2.3, 2.7, 0.18); H.hq(TR, C.conc, F, h.u0 - 0.5, h.u1 + 0.5, 0.05, -4, 0.2, 1); }
        else H.sash(MT, '#c9cbc8', F, h, 0.13, 0.06, [(h.u0 + h.u1) / 2], []);
      }
      H.slab(MT, '#8e9395', F, -0.06, L + 0.06, top, top + 0.25, -0.08, 0.3);
      H.slab(TR, '#c8c2b6', F, 0, L, 0, 0.5, -0.03, 0);
    }
    H.ext(RF, '#7a7d7f', kit.offset(ring, -0.15), top - 0.4, top + 0.05);
    for (const [x, z] of [[-130, 720], [-105, 720]]) H.rtu(x, z, 2.4, 2, top + 0.05, 1.2);
    // the community bike shop's door on the west side (a shop door of the game sits here)
    const e = Q.edgeAt(ring, -137.4, 731.2);
    if (e) {
      const F = e.F, u = e.u;
      H.fq(MT, '#9a3a2c', F, u - 1.4, u + 1.4, 0, 3.0, -0.03); door(F, u, { style: 'glass', w: 1.6, h: 2.4, frame: '#2b2f33', steps: false });
      H.fbx(MT, '#1f3a5f', F, u - 2.6, u + 2.6, 3.25, 3.95, -0.12, 0); Q.text(MT, '#f4f1e8', F, 'THE BIKE PROJECT', u, 3.42, 0.34, -0.13, 0.02);
      for (const du of [-3.4, 3.4]) { const p = F.P(u + du, 0, -0.9); H.fbx(MT, '#3a3f44', F, u + du - 0.8, u + du + 0.8, 0.0, 0.8, -1.0, -0.94); kit.collideCircle(p[0], p[2], 0.3, 0.8); }
      const pa = F.P(u, 0, 0), pb = F.P(u, 0, -5); Q.walkAB([pa[0], pa[2]], [pb[0], pb[2]], 2.2, C.conc);
    }
  });

  // ================================================================ FOURTH STREET HALLS (Georgian)
  safe('Lundgren', () => georgian('w138062540', {
    doors: [[-583, 371.25, 9], [-583, 383.45, 6], [-559.15, 377.3, 0], [-606.85, 377.5, 0]],
    roofs: [{ r: [-606.9, -559.1, 371.25, 383.45], ax: 'x' }], skip: [[-589, -577, 360, 373]],
    peds: [{ x: -583, z: 371.25, w: 10 }], porticos: [{ x: -583, z: 371.25, w: 4.2 }],
    chim: [[-605.4, 377.35, 17.6], [-560.6, 377.35, 17.6]], seed: 101, trees: [[-598, 363.5, 9, 'oak'], [-568, 363.5, 9, 'oak']] }));
  yield;
  safe('Clark', () => georgian('w138062541', {
    doors: [[-565.35, 416.85, 10], [-596.05, 417, 5], [-574.75, 390.05, 5], [-574.5, 443.05, 5]],
    roofs: [{ r: [-580.9, -568.6, 390.0, 443.05], ax: 'z' }, { r: [-596.05, -580.9, 410.55, 423.35], ax: 'x' }],
    skip: [[-570, -560, 406, 428], [-586, -578, 407, 427]],
    peds: [{ x: -565.35, z: 416.85, w: 12.6 }], porticos: [{ x: -565.35, z: 416.85, w: 4.4 }],
    chim: [[-574.75, 392.2, 17.6], [-574.55, 440.9, 17.6], [-594.6, 416.95, 17.0]], seed: 103, trees: [[-555, 400, 9, 'oak'], [-555, 434, 9, 'oak']] }));
  safe('Barton', () => georgian('w138062547', {
    doors: [[-582.6, 447.45, 6], [-582.6, 461.05, 0], [-558.3, 454.0, 5]],
    roofs: [{ r: [-606.9, -558.3, 447.45, 461.05], ax: 'x' }], skip: [[-589, -576, 440, 449]],
    peds: [{ x: -582.6, z: 447.45, w: 10 }], porticos: [{ x: -582.6, z: 447.45, w: 4.2 }],
    chim: [[-605.4, 454.25, 18.2], [-559.8, 454.0, 18.2]], seed: 107 }));
  yield;
  safe('Flagg', () => georgian('w138062537', {
    doors: [[-574.6, 514.8, 8], [-604.5, 503.1, 4], [-545.45, 502.9, 4], [-574.6, 496.1, 0]],
    roofs: [{ r: [-604.5, -545.45, 496.15, 509.85], ax: 'x' }], skip: [[-582, -567, 505, 520]],
    peds: [{ x: -574.6, z: 514.8, w: 10.85 }], porticos: [{ x: -574.6, z: 514.8, w: 4.2 }],
    chim: [[-603.0, 503.0, 18.2], [-547.0, 502.9, 18.2]], seed: 109, trees: [[-596, 524, 8, 'maple']] }));
  safe('Noble', () => georgian('w138062549', {
    doors: [[-588.35, 556, 7], [-602.7, 556, 6], [-595.8, 533.3, 0], [-595.3, 578.6, 0]],
    roofs: [{ r: [-601.6, -590.05, 533.3, 578.6], ax: 'z', dorm: false }, { r: [-602.7, -588.35, 542.1, 570.0], ax: 'z' }],
    skip: [[-592, -580, 549, 563], [-610, -598, 549, 563]],
    peds: [{ x: -588.35, z: 556, w: 9.6 }, { x: -602.7, z: 556, w: 9.6 }], porticos: [{ x: -588.35, z: 556, w: 4.2 }],
    chim: [[-595.8, 535.2, 16.6], [-595.3, 576.7, 16.6]], seed: 113 }));
  yield;
  safe('Taft', () => georgian('w138062542', {
    top: 10.0, floors: [0, 3.5, 6.7], pitch: 0.55, brick: '#7a3d2e',
    doors: [[-547.6, 578, 9], [-553.0, 554.7, 4], [-553.0, 601.45, 4]],
    roofs: [{ r: [-558.5, -547.6, 554.7, 601.45], ax: 'z', type: 'hip', dorm: false }],
    porticos: [{ x: -547.6, z: 578, w: 3.6, balcony: false, yb: 3.3, d: 2.0 }], seed: 117, trees: [[-537.5, 566, 8, 'maple'], [-537.5, 590, 8, 'maple']] }));
  safe('VanDoren', () => georgian('w138062529', {
    top: 13.0, floors: [0, 3.5, 6.6, 9.7], pitch: 0.55, brick: '#7a3d2e', bay: 3.4,
    doors: [[-577.9, 634.7, 8], [-542.35, 616, 6], [-548.9, 601.4, 0]],
    roofs: [{ r: [-600.15, -555.3, 622.0, 634.7], ax: 'x', type: 'hip', dorm: false }, { r: [-555.3, -542.4, 601.4, 631.3], ax: 'z', type: 'hip', dorm: false }],
    porticos: [{ x: -577.9, z: 634.7, w: 3.6, balcony: false, yb: 3.3, d: 2.0 }], chim: [[-590, 628, 18.8], [-549, 606, 18.8]], seed: 119,
    trees: [[-592, 643, 9, 'oak'], [-563, 643, 9, 'oak']] }));
  yield;

  // ================================================================ IRWIN ACADEMIC SERVICES CENTER (Tudor revival)
  safe('Irwin', () => {
    const ring = fp('w229692444'); if (!ring) return;
    const BUF = '#ae9d80', STU = '#e9e3d2', TIM = '#74706a', SH = '#4c4b49', Y1 = 3.6, YE = 6.6;
    const archH = (u, w = 2.0) => ({ pts: Q.archPts(u, w, 0.0, 2.0, 'pointed', 0.8, 8), D: 0.55, g: '#26323a', rc: '#c9b897', rM: TR });
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < 0.8) continue;
      const P0 = F.P(L / 2, 0, 0), south = F.n[2] > 0.9, loggia = south && Math.abs(P0[2] - 185.65) < 0.3 && L > 10;
      // ground floor: buff brick (the loggia's pointed arches on the recessed south front)
      const gh = [];
      if (loggia) { for (let i = 0; i < 4; i++) gh.push(archH(1.9 + i * (L - 3.8) / 3)); }
      else if (L > 3) { const n = Math.max(1, Math.floor((L - 1) / 2.8)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; gh.push({ pts: [[u - 0.55, 0.9], [u + 0.55, 0.9], [u + 0.55, 2.7], [u - 0.55, 2.7]], D: 0.2, g: C.glass, rc: '#c9b897', rM: TR, w: [u - 0.55, u + 0.55, 0.9, 2.7] }); } }
      Q.pwall(BR, BUF, F, 0, L, 0, Y1, gh);
      for (const h of gh) if (h.w) { H.sash(MT, C.white, F, { u0: h.w[0], u1: h.w[1], y0: h.w[2], y1: h.w[3] }, 0.17, 0.06, [(h.w[0] + h.w[1]) / 2], [h.w[2] + 1.2], 0.04); H.slab(TR, '#c9b897', F, h.w[0] - 0.08, h.w[1] + 0.08, 0.78, 0.9, -0.05, 0.1); }
      if (loggia) for (const h of gh) { const u = (h.pts[0][0] + h.pts[1][0]) / 2; if (u > L - 3) { H.door(F, u, 0.53, { w: 2.0, h: 2.2, y0: 0.02, wood: true, frame: '#5a3b25', door: '#6a4629', pullC: '#b08d4a' }); continue; } H.fbx(MT, C.white, F, u - 0.95, u + 0.95, 0.95, 1.0, -0.05, 0.05); for (let k = -3; k <= 3; k++) H.fbx(MT, C.white, F, u + k * 0.28 - 0.02, u + k * 0.28 + 0.02, 0, 0.95, -0.03, 0.03); }
      for (const [a, b] of loggia ? [[0, L - 2.95], [L - 0.85, L]] : [[0, L]]) H.slab(TR, '#c9b897', F, a, b, 0, 0.45, -0.04, 0);   // (open at the door, the loggia's east arch: the walk from Armory Avenue ends there)
      // upper storey: jettied half-timber on the south fronts, buff brick elsewhere
      const uh = []; if (L > 3) { const n = Math.max(1, Math.floor((L - 0.8) / 3.0)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; uh.push({ u0: u - 0.75, u1: u + 0.75, y0: 4.35, y1: 5.85, D: 0.12, rc: C.white, rM: MT, g: C.glass }); } }
      if (south) {
        const J = -0.3;
        H.wall(TR, STU, F, 0, L, Y1, YE, J, uh);
        H.hq(TR, '#d9d3c3', F, 0, L, Y1, J, 0, -1);
        for (const h of uh) H.sash(MT, C.white, F, h, J + 0.1, 0.06, [(h.u0 + h.u1) / 2], [h.y0 + 0.55], 0.04);
        for (const y of [Y1, 4.25, 5.95, YE - 0.12]) H.fbx(TR, TIM, F, 0, L, y, y + 0.12, J - 0.05, J);
        for (let u = 0.06; u < L; u += 0.65) if (uh.every(h => u < h.u0 - 0.1 || u > h.u1 + 0.1)) H.fbx(TR, TIM, F, u - 0.07, u + 0.07, Y1, YE, J - 0.05, J);
        for (const s of [0, L]) H.fbx(TR, TIM, F, s - 0.08, s + 0.08, Y1, YE, J - 0.06, J);
        H.fbx(TR, TIM, F, 0, L, Y1 - 0.2, Y1, J - 0.02, 0);
      } else {
        H.wall(BR, BUF, F, 0, L, Y1, YE, 0, uh.map(h => ({ ...h, rc: '#c9b897', rM: TR })));
        for (const h of uh) H.sash(MT, C.white, F, h, 0.1, 0.06, [(h.u0 + h.u1) / 2], [h.y0 + 0.55], 0.04);
      }
    }
    H.ext(RF, '#56595b', kit.offset(ring, -0.15), YE - 0.45, YE + 0.02);
    // steep roofs: the half-timbered front gable on the west wing, a hip over the main block, a brick gable on its corner
    const yW = H.gable(-519.85, -509.5, 172.8, 187.2, YE, 1.25, false, SH, STU, '#d7d2c7', 0.45, TR);
    H.gable(-516.5, -509.5, 163.5, 173.4, YE, 1.25, false, SH, BUF, '#d7d2c7', 0.45);
    H.hip(RF, SH, -509.5, -489.6, 163.4, 185.6, YE, 6.2, 0.45, '#d7d2c7', '#cfc9bd');
    H.gable(-495.85, -489.55, 178, 189.5, YE, 1.3, false, SH, BUF, '#d7d2c7', 0.45);
    // timbers and windows in the west gable (studs, an arched brace pair, a pair of casements)
    {
      const F = H.frame(-519.85, 187.2, 0, 1), L = 10.35, m = L / 2, rise = yW - YE;
      H.fbx(TR, TIM, F, 0, L, YE - 0.1, YE + 0.05, -0.06, 0);
      const ry = (u) => YE + rise * (1 - Math.abs(u - m) / m);
      for (const u of [1.3, 2.6, L - 2.6, L - 1.3]) H.fbx(TR, TIM, F, u - 0.07, u + 0.07, YE, ry(u) - 0.15, -0.06, 0);
      const arc = (s) => { const pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4, a = t * Math.PI / 2; pts.push([m + s * (m - 0.6) * Math.cos(a), YE + (rise * 0.72) * Math.sin(a)]); } return pts; };
      for (const s of [-1, 1]) { const p = arc(s); for (let i = 0; i < 4; i++) H.beam(TR, TIM, F.P(p[i][0], p[i][1], -0.05), F.P(p[i + 1][0], p[i + 1][1], -0.05), 0.16, 0.08, F.n); }
      const h = { u0: m - 1.25, u1: m + 1.25, y0: YE + 0.7, y1: YE + 2.1 };
      H.fq(GL, C.glass, F, h.u0, h.u1, h.y0, h.y1, -0.02); H.sash(MT, C.white, F, h, -0.03, 0.07, [m - 0.62, m, m + 0.62], [h.y0 + 0.5], 0.04);
    }
    Q.chimney(-503.5, 169.5, YE - 0.5, 14.4, 1.4, 1.0, BUF); Q.chimney(-499, 180, YE - 0.5, 13.6, 1.2, 1.0, BUF);
    // navy awning over the west terrace
    {
      const F = H.frame(-519.85, 174, -1, 0);    // west face, u runs south
      H.sheet(MT, '#22305a', F.P(0.5, 3.3, 0), F.P(10.5, 3.3, 0), F.P(10.5, 2.5, -2.6), F.P(0.5, 2.5, -2.6), [-1, 1.4, 0]);
      H.fbx(MT, '#22305a', F, 0.5, 10.5, 2.15, 2.5, -2.62, -2.58);
      for (let u = 0.6; u < 10.5; u += 0.32) H.fbx(MT, C.white, F, u - 0.025, u + 0.025, 0, 0.95, -2.5, -2.45);
      H.fbx(MT, C.white, F, 0.5, 10.5, 0.92, 1.0, -2.52, -2.43);
      H.hq(TR, '#a76655', F, 0.3, 10.7, 0.05, -2.7, 0, 1);
      const p = F.P(5.5, 0, -2.48); kit.collideBox(p[0], p[2], 0.2, 10, 0, 1.0);
    }
    // the sign wall and brick paving toward Armory Avenue
    {
      const F = H.frame(-510.5, 197.0, 0, 1), L = 12;   // ends 0.9 m short of the north-south walk at x -497.6
      H.fbx(TR, '#d1ccbf', F, 0, L, 0, 1.25, 0, 0.55); H.fbx(TR, '#c3bdaf', F, -0.1, L + 0.1, 1.25, 1.38, -0.06, 0.61);
      H.fbx(TR, '#e2ded3', F, 1.0, L - 1.0, 0.25, 1.05, -0.02, 0);
      Q.text(MT, '#5b6066', F, 'IRWIN ACADEMIC SERVICES', L / 2, 0.5, 0.36, -0.02, 0.03);
      kit.collideBox(-510.5 + L / 2, 197.28, L + 0.2, 0.6, 0, 1.3);
      H.hpave(TR, '#9c5d4b', -512, -495.5, 197.6, 201.5, 0.04);
      for (let x = -511.5; x < -499; x += 1.5) kit.shrub(x + 0.7, 0, 196.1, 0.8, 1.0, [0.8, 0.95, 0.8]);
    }
    kit.tree(-486, 0, 194, 7, 'orn');
  });

  // ================================================================ STEVEN S. WYMER HALL
  safe('Wymer', () => {
    const ring = fp('w1264844582'); if (!ring) return;
    const top = 18.2, FL = [0, 4.8, 9.2, 13.6], WB = '#7d3a2c', LS = '#d8cfbb', MTL = '#454a50', SPN = '#2d3236', GLW = '#22303a';
    const brickStrips = (F, L, y0, y1) => {
      const n = Math.max(1, Math.floor((L - 0.8) / 3.0)), st = L / n, holes = [];
      if (L > 2.4) for (let i = 0; i < n; i++) { const u = st * (i + 0.5); holes.push({ u0: u - 0.75, u1: u + 0.75, y0: Math.max(y0 + 0.5, 0.6), y1: y1 - 0.8, D: 0.24, g: GLW, rc: '#5d3024' }); }
      H.wall(BR, WB, F, 0, L, y0, y1, 0, holes);
      for (const h of holes) {
        for (const yf of FL) if (yf > h.y0 + 0.5 && yf < h.y1) H.fq(MT, SPN, F, h.u0, h.u1, yf - 0.55, yf + 0.45, 0.22);
        H.fq(MT, SPN, F, h.u0 - 0.0, h.u0 + 0.06, h.y0, h.y1, 0.21); H.fq(MT, SPN, F, h.u1 - 0.06, h.u1, h.y0, h.y1, 0.21);
      }
      H.slab(MT, '#3d4247', F, -0.04, L + 0.04, y1, y1 + 0.3, -0.06, 0.3);
    };
    const lime = (F, L, u0, u1, y0, y1) => {
      const holes = []; for (let u = u0 + 1.2; u + 2.6 < u1 - 0.6; u += 4.2) for (const [a, b] of [[0.7, 3.9], [5.3, 8.6]]) if (b <= y1) holes.push({ u0: u, u1: u + 2.6, y0: a, y1: b, D: 0.3, g: GLW, rc: '#c9c0ac', rM: TR });
      H.wall(TR, LS, F, u0, u1, y0, y1, 0, holes);
      for (const h of holes) H.sash(MT, '#3a3f44', F, h, 0.27, 0.06, [(h.u0 + h.u1) / 2], [], 0.05);
      for (let y = y0 + 0.8; y < y1 - 0.1; y += 0.8) for (const [a, b] of (() => { const cut = holes.filter(h => h.y0 < y && h.y1 > y).map(h => [h.u0, h.u1]).sort((p, q) => p[0] - q[0]); const out = []; let c = u0; for (const [p, q] of cut) { if (p > c) out.push([c, p]); c = q; } if (c < u1) out.push([c, u1]); return out; })()) H.fq(TR, '#c6bda9', F, a, b, y - 0.025, y + 0.025, -0.01);
    };
    const metal = (F, L, y0, y1) => {
      const holes = []; const n = Math.max(1, Math.floor(L / 3.6)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; for (const yf of [9.2, 13.6]) holes.push({ u0: u - 0.8, u1: u + 0.8, y0: yf + 1.0, y1: yf + 3.3, D: 0.18, g: GLW, rc: '#30353a' }); }
      H.wall(MT, MTL, F, 0, L, y0, y1, 0, holes);
      for (let u = 0.25; u < L; u += 0.5) if (holes.every(h => u < h.u0 - 0.05 || u > h.u1 + 0.05)) H.fq(MT, '#3a3f45', F, u - 0.035, u + 0.035, y0 + 0.05, y1 - 0.05, -0.02);
      H.slab(MT, '#393e43', F, -0.04, L + 0.04, y1, y1 + 0.3, -0.06, 0.3);
    };
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, a = e.a, b = e.b, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (mx > -392.5) { brickStrips(F, L, 0, top); continue; }
      if (Math.abs(mz - 393.95) < 0.3) {
        // the north front: a full-height glass atrium at the east end, limestone with the college's name to the west
        const UA = 11;
        H.fq(GL, '#3a5566', F, 0, UA, 0, 14.0, 0.15);
        for (let i = 0; i <= 6; i++) { const u = i * UA / 6; H.fbx(MT, SPN, F, Math.max(0, u - 0.06), Math.min(UA, u + 0.06), i === 3 ? 2.84 : 0, 14.0, -0.05, 0.15); }
        for (const y of [2.9, 4.8, 9.2, 13.6, 13.95]) H.fbx(MT, SPN, F, 0, UA, y - 0.06, y + 0.06, -0.05, 0.15);
        for (const [a, b] of [[0, UA / 3], [2 * UA / 3, UA]]) H.fbx(MT, SPN, F, a, b, 0, 0.11, -0.05, 0.15);
        H.door(F, UA / 2, 0.12, { w: UA / 3 - 0.12, h: 2.84, frame: SPN, pull: 'bar', glass: '#2a3c47' });   // the doors take the middle two bays
        H.slab(MT, '#23272b', F, 2.6, 8.4, 3.2, 3.85, -3.2, 0);
        Q.text(MT, '#e9e8e3', F, 'STEVEN S. WYMER HALL', 5.5, 3.33, 0.36, -3.2, 0.02);
        H.fbx(MT, SPN, F, 0, UA, 14.0, top, -0.02, 0.02);
        lime(F, L, UA, L, 0, 9.6);
        Q.text(MT, '#6d6858', F, 'GIES COLLEGE OF BUSINESS', UA + (L - UA) / 2, 4.3, 0.42, -0.01, 0.02);
        brickStrips(F, L, 9.6, top);
        continue;
      }
      lime(F, L, 0, L, 0, 9.2);
      H.slab(TR, '#cdc4b0', F, -0.05, L + 0.05, 9.2, 9.5, -0.08, 0);
      metal(F, L, 9.5, top);
    }
    H.ext(RF, '#6a6d70', kit.offset(ring, -0.15), top - 0.5, top + 0.08);
    H.hpave(TR, '#5f7d45', -388.5, -376, 386, 440, top + 0.12);
    H.bx(MT, '#3f444a', -408, -396, top + 0.08, top + 4.6, 405, 448);
    for (let x = -407.5; x < -396; x += 0.6) H.fq(MT, '#363b40', H.frame(x - 0.03, 448, 0, 1), 0, 0.06, top + 0.1, top + 4.5, -0.02);
    // entry plaza and planting
    H.hpave(TR, '#d6d2c8', -405, -388, 386.5, 393.9, 0.04);
    for (const [x, z] of [[-412, 389], [-408.5, 389]]) kit.shrub(x, 0, z, 1.0, 1.6, [0.85, 0.98, 0.8]);
    kit.tree(-411, 0, 384, 7.5, 'maple'); kit.tree(-382, 0, 376, 7, 'orn');
  });
  yield;

  // @@R11 BEGIN

  // ================================================================ BROMLEY HALL (1967): a white fourteen-storey slab on a stone podium
  // Photos (Bromley Companies, The Daily Illini): white precast piers with narrow dark window strips and grey spandrels
  // up the long faces, blank white end walls, a one-storey podium of light flagstone with dark glazing, the entry on
  // Third Street up a few steps behind black railings and globe lamps, "Bromley Hall" on the flagstone wall.
  safe('Bromley', () => {
    const ring = fp('w229945784'); if (!ring) return;
    const STN = '#d8d0c0', PC = '#eeede8', SPN = '#5b6168', GLB = '#27323b', PT = 4.6;
    // podium: flagstone base and piers, a dark glazing band, a white fascia
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e;
      H.fq(TR, STN, F, 0, L, 0, 1.0, 0); H.fq(GL, GLB, F, 0, L, 1.0, 3.6, 0.05); H.fq(TR, PC, F, 0, L, 3.6, PT, 0);
      H.slab(TR, '#c9c3b6', F, -0.05, L + 0.05, PT, PT + 0.3, -0.12, 0.3);
      const n = Math.max(1, Math.round(L / 3.6));
      for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.35, Math.max(0.35, L * i / n)); H.fbx(TR, STN, F, u - 0.35, u + 0.35, 1.0, 3.6, -0.08, 0.05); }
      for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; H.fq(MT, '#3c4247', F, u - 0.03, u + 0.03, 1.0, 3.6, 0.03); }
    }
    H.ext(RF, '#5d6062', kit.offset(ring, -0.15), PT - 0.3, PT + 0.03);
    // the slab
    const [x0, x1, z0, z1] = [-665, -646, 6, 62], nF = 13, fh = 3.0, YT = PT + nF * fh, R = H.rectFrames(x0, x1, z0, z1);
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = R[k], long = k === 'E' || k === 'W';
      if (!long) {
        H.fq(TR, PC, F, 0, L, PT, YT + 0.9, 0);
        for (const u of [L / 2 - 1.6, L / 2 + 1.6]) H.fq(TR, '#d9d8d2', F, u - 0.04, u + 0.04, PT, YT, -0.01);
        continue;
      }
      const n = 14, st = L / n, ww = 1.15, cols = [];
      for (let i = 0; i < n; i++) cols.push(st * (i + 0.5));
      let c0 = 0;
      for (const u of cols) { H.fq(TR, PC, F, c0, u - ww / 2, PT, YT + 0.9, 0); c0 = u + ww / 2; }
      H.fq(TR, PC, F, c0, L, PT, YT + 0.9, 0);
      for (const u of cols) {
        const a = u - ww / 2, b = u + ww / 2;
        H.fq(TR, PC, F, a, b, YT - 0.2, YT + 0.9, 0); H.fq(TR, PC, F, a, b, PT, PT + 0.5, 0);
        H.fq(GL, GLB, F, a, b, PT + 0.5, YT - 0.2, 0.22);
        H.sq(TR, '#dedcd5', F, a, PT + 0.5, YT - 0.2, 0, 0.22, 1); H.sq(TR, '#dedcd5', F, b, PT + 0.5, YT - 0.2, 0, 0.22, -1);
        for (let f = 0; f < nF; f++) { const y = PT + f * fh; H.fq(MT, SPN, F, a, b, Math.max(PT + 0.5, y - 0.05), y + 1.0, 0.2); H.fq(MT, '#8d9298', F, a, b, y + 2.42, y + 2.48, 0.19); }
        H.fq(MT, '#7d8288', F, u - 0.025, u + 0.025, PT + 0.5, YT - 0.2, 0.19);
      }
      H.slab(TR, '#e2e1db', F, -0.1, L + 0.1, YT + 0.9, YT + 1.15, -0.15, 0.3);
    }
    H.ext(RF, '#6d7072', H.rr(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), YT + 0.4, YT + 0.9);
    H.bx(TR, '#e6e5df', -661, -650, YT + 0.9, YT + 4.4, 27, 41); H.bx(TR, '#cfcdc6', -661.2, -649.8, YT + 4.4, YT + 4.6, 26.8, 41.2);
    for (const [x, z] of [[-657, 15], [-654, 52]]) H.rtu(x, z, 2.6, 2.2, YT + 0.9, 1.3);
    // the entry on Third Street: a flagstone wall with the name, glass doors, steps, black railings, globe lamps
    const W = Q.edgeAt(ring, -680.6, 50);
    if (W) {
      const F = W.F, u = W.u;
      H.fq(GL, C.glassT, F, u - 2.4, u + 2.4, 0, 2.9, -0.02); H.sash(MT, '#2b2f33', F, { u0: u - 2.4, u1: u + 2.4, y0: 0, y1: 2.9 }, -0.04, 0.1, [u - 1.2, u, u + 1.2], [2.3], 0.07);
      H.fbx(TR, STN, F, u - 7.6, u - 2.8, 0, 3.4, -0.6, 0); H.fbx(TR, '#cbc3b2', F, u - 7.7, u - 2.7, 3.4, 3.55, -0.7, 0.05);
      for (let y = 0.35; y < 3.3; y += 0.42) for (let x = u - 7.4 + ((y * 10) % 2) * 0.3; x < u - 3.0; x += 0.9) H.fq(TR, '#c2baa9', F, x, x + 0.04, y - 0.18, y + 0.18, -0.61);
      Q.text(MT, '#2c2f33', F, 'BROMLEY HALL', u - 5.2, 2.2, 0.32, -0.6, 0.04);
      H.slab(TR, C.conc, F, u - 2.8, u + 6, 0, 0.17, -4.2, 0); H.slab(TR, C.conc, F, u - 2.8, u + 6, 0.17, 0.34, -2.8, 0); H.slab(TR, C.conc, F, u - 2.8, u + 6, 0.34, 0.5, -1.4, 0);
      for (const s of [-1, 1]) { const uu = s < 0 ? u - 2.7 : u + 6.2; H.fbx(MT, '#1e2023', F, uu - 0.04, uu + 0.04, 0.5, 1.5, -4.2, -0.2); H.fbx(MT, '#1e2023', F, uu - 0.04, uu + 0.04, 1.45, 1.52, -4.2, -0.2); }
      for (const uu of [u - 9.5, u + 8.5, u - 14, u + 13]) { const p = F.P(uu, 0, -3.6); globeLamp(p[0], p[2]); }
      const pw = F.P(u - 5.2, 0, -0.3); kit.collideBox(pw[0], pw[2], Math.abs(F.d[0]) > 0.5 ? 4.8 : 0.6, Math.abs(F.d[0]) > 0.5 ? 0.6 : 4.8, 0, 3.5);
      Q.shrubRow(F, u - 16, u - 9, 1.2, 1.8, 0.9); Q.shrubRow(F, u + 8.5, u + 16, 1.2, 1.8, 0.9);
    }
    kit.tree(-690, 0, 32, 8, 'maple'); kit.tree(-690, 0, 68, 8, 'maple');
  });

  // ================================================================ PRESIDENT'S HOUSE (1931, Georgian Revival)
  // Photos (Illinois Alumni Association, University Archives): red brick, two storeys and an attic; a slate hip roof with
  // five white pedimented dormers and four tall chimneys; slightly projecting end pavilions; a white stone belt course
  // and cornice; tall twelve-pane ground-floor windows with white shutters; a small white two-column porch under a white
  // bow window in the centre, stone roundels either side; low wings with white sunrooms at both ends; a round lawn and
  // drive in front, a long bed of red and orange flowers along the hedge, the flag on a pole by the drive.
  safe('PresidentsHouse', () => {
    if (!fp('w138260143')) return;
    const BRK = '#94513b', STN = '#ece6d9', SL = '#5e666b', top = 8.5;
    const main = [[870.4, 1069.4], [877.6, 1069.4], [877.6, 1070.1], [889, 1070.1], [889, 1069.1], [896.6, 1069.1], [896.6, 1083.6], [889, 1083.6], [889, 1083.1], [877.6, 1083.1], [877.6, 1084.1], [870.4, 1084.1]];
    const DOORX = 883.3;
    for (const e of H.ringFrames(main)) {
      const { F, L } = e; if (L < 0.5) continue;
      H.fq(BR, BRK, F, 0, L, 0, top, 0);
      H.slab(TR, STN, F, -0.04, L + 0.04, 0, 0.7, -0.06, 0);
      if (L < 3) continue;
      const P0 = F.P(0, 0), north = F.n[2] < -0.9, center = north && Math.abs(P0[2] - 1070.1) < 0.2;
      const n = Math.max(1, Math.round((L - 0.6) / 2.75));
      for (let i = 0; i < n; i++) {
        const u = L * (i + 0.5) / n, x = F.P(u, 0)[0];
        if (center && Math.abs(x - DOORX) < 2.6) continue;
        const zq = F.P(u, 0)[2], behind = (F.n[0] > 0.9 && zq > 1070.6 && zq < 1080.2) || (F.n[0] < -0.9 && zq > 1071.5 && zq < 1081.1);   // behind the sunroom wings
        if (!behind) Q.win(F, u, 1.05, 1.15, 2.45, { mull: 2, tr: [0.25, 0.5, 0.75], shut: '#efece4', sill: STN });
        Q.win(F, u, 5.05, 1.1, 1.95, { mull: 2, tr: [0.33, 0.67], sill: STN, head: STN });
      }
    }
    Q.band(TR, STN, main, 4.25, 4.55, 0.06);
    Q.band(TR, C.white, main, top - 0.45, top, 0.12); Q.band(TR, C.white, main, top, top + 0.16, 0.38);
    H.ext(RF, '#55595c', kit.offset(main, -0.2), top - 0.5, top + 0.05);
    const R0 = H.hip(RF, SL, 870.4, 896.6, 1069.8, 1083.6, top + 0.12, 5.4, 0.45, C.white, '#dcd8cf');
    H.hip(RF, SL, 870.4, 877.6, 1069.4, 1084.1, top + 0.12, 3.0, 0.45, C.white, '#dcd8cf');
    H.hip(RF, SL, 889, 896.6, 1069.1, 1083.6, top + 0.12, 3.0, 0.45, C.white, '#dcd8cf');
    { const [F] = H.rectFrames(870.4, 896.6, 1069.8, 1083.6).N; for (const x of [880.0, DOORX, 886.6]) Q.dormer(F, uOf(F, x, 1069.8), top + 0.12, 0.74, { w: 1.5, h: 1.5, slate: SL });
      for (const x of [873.9, 892.8]) Q.dormer(H.rectFrames(870.4, 877.6, 1069.4, 1084.1).N[0], uOf(H.rectFrames(870.4, 877.6, 1069.4, 1084.1).N[0], x, 1069.4), top + 0.12, 0.74, { w: 1.4, h: 1.4, sb: 1.3, slate: SL });
      const [S] = H.rectFrames(870.4, 896.6, 1069.8, 1083.6).S; for (const x of [879.5, 887.0]) Q.dormer(S, uOf(S, x, 1083.6), top + 0.12, 0.74, { w: 1.4, h: 1.4, slate: SL }); }
    for (const [x, z] of [[871.6, 1076.7], [877.0, 1073.0], [889.6, 1073.0], [895.3, 1076.7]]) Q.chimney(x, z, top, 16.4, 1.5, 1.0, BRK);
    // the centre: a white porch on two columns, a white bow window over it, stone roundels, the door under a fanlight
    {
      const e = Q.edgeAt(main, DOORX, 1070.1), F = e.F, u = e.u;
      door(F, u, { style: 'classic', w: 1.3, h: 2.5, c: '#24402f', steps: false });
      for (const s of [-1, 1]) { H.fcyl(TR, C.white, F, u + s * 1.55, -1.85, 0.2, 0.3, 3.6, 10); H.fbx(TR, C.white, F, u + s * 1.55 - 0.3, u + s * 1.55 + 0.3, 0.15, 0.3, -2.15, -1.55); const p = F.P(u + s * 1.55, 0, -1.85); kit.collideCircle(p[0], p[2], 0.22, 3.6); H.slab(TR, C.white, F, u + s * 1.55 - 0.18, u + s * 1.55 + 0.18, 0.3, 3.6, -0.1, 0); }
      H.fbx(TR, C.white, F, u - 2.0, u + 2.0, 3.6, 4.05, -2.25, 0); H.hq(TR, '#e6e3db', F, u - 2.0, u + 2.0, 3.6, -2.25, 0, -1);
      H.slab(TR, C.conc, F, u - 2.4, u + 2.4, 0, 0.15, -3.1, 0); H.slab(TR, '#c7c1b6', F, u - 2.1, u + 2.1, 0.15, 0.3, -2.4, 0);
      // the bow: three faces of white sash over the porch roof
      const yb = 4.05, yt2 = 7.75, dp = 1.0, hw = 1.5, sw = 0.75;
      const A = F.P(u - hw, 0, 0), B = F.P(u - hw + sw * 0.5, 0, -dp), Cc = F.P(u + hw - sw * 0.5, 0, -dp), D = F.P(u + hw, 0, 0);
      for (const [p, q] of [[A, B], [B, Cc], [Cc, D]]) {
        const ddx = q[0] - p[0], ddz = q[2] - p[2], Lb = Math.hypot(ddx, ddz); let nx = ddz / Lb, nz = -ddx / Lb; if (nx * F.n[0] + nz * F.n[2] < 0) { nx = -nx; nz = -nz; }
        let fb = H.frame(p[0], p[2], nx, nz); if (uOf(fb, q[0], q[2]) < 0) fb = H.frame(q[0], q[2], nx, nz);
        H.fq(TR, C.white, fb, 0, Lb, yb, yb + 0.55, 0); H.fq(GL, C.glass, fb, 0.12, Lb - 0.12, yb + 0.55, yt2 - 0.35, 0.02);
        H.sash(MT, C.white, fb, { u0: 0, u1: Lb, y0: yb + 0.5, y1: yt2 - 0.3 }, -0.01, 0.12, Lb > 1.2 ? [Lb / 3, Lb * 2 / 3] : [Lb / 2], [yb + 1.5, yb + 2.4], 0.05);
        H.fq(TR, C.white, fb, 0, Lb, yt2 - 0.35, yt2, 0);
      }
      const top2 = [[A[0], A[2]], [B[0], B[2]], [Cc[0], Cc[2]], [D[0], D[2]]];
      H.ext(TR, C.white, top2, yt2, yt2 + 0.25); H.ext(RF, '#7d8486', top2, yb - 0.02, yb + 0.02);
      for (const s of [-1, 1]) { Q.disc(TR, STN, F, u + s * 2.75, 6.1, 0.48, -0.03, 12); Q.disc(TR, '#d9d2c4', F, u + s * 2.75, 6.1, 0.32, -0.05, 12); }
    }
    // west wing: a one-storey sunroom of tall white-framed windows between white pilasters, a balustrade on the roof
    sunroom([[861.7, 1071.7], [870.6, 1071.7], [870.6, 1080.9], [861.7, 1080.9]], 4.4, main, BRK);
    sunroom([[896.4, 1070.8], [899.8, 1070.8], [902.5, 1073.4], [902.5, 1077.7], [899.8, 1080], [896.4, 1080]], 4.2, main, BRK);
    // grounds: hedge and flower bed along the front, the flag, a brick walk to the porch, great trees
    { const [F] = H.rectFrames(870.4, 896.6, 1069.1, 1083.6).N;
      for (let x = 871.5; x < 896; x += 1.5) if (Math.abs(x - DOORX) > 3) kit.shrub(x, 0, 1067.9, 1.0, 1.4, [0.78, 0.92, 0.76]);
      for (let x = 871; x < 896.5; x += 0.9) if (Math.abs(x - DOORX) > 3.4) kit.shrub(x, 0, 1066.2, 0.45, 0.8, (Math.floor(x * 1.3) % 3) ? [1.6, 0.55, 0.35] : [1.55, 1.05, 0.3]);
      H.hpave(TR, '#9b5a47', DOORX - 1.2, DOORX + 1.2, 1063.6, 1067.0, 0.04);
      flagpole(879.2, 1060.5, 13.5, 1, 0); }
    for (const [x, z, h, k] of [[852, 1062, 13, 'oak'], [914, 1063, 12, 'oak'], [849, 1092, 12, 'maple'], [918, 1090, 13, 'oak'], [858, 1048, 10, 'maple'], [910, 1046, 10, 'elm']]) kit.tree(x, 0, z, h, k);
  });

  // ================================================================ MUMFORD HOUSE (1870, the model farmhouse on the South Quad)
  // Photos (CU LocalWiki 2011, Waymarking): white clapboard on a red brick foundation, a two-storey front gable with a
  // three-sided bay window below a pair of round-headed windows, a lower side wing with a small porch hood on posts,
  // a one-storey rear wing, white corner boards, a grey shingle roof.
  safe('Mumford', () => {
    if (!fp('w137475377')) return;
    const WH = '#f1efe9', LAP = '#d8d5cc', RFc = '#6b6863', FD = '#9b4a3a';
    hb(-44.9, -38, 506.7, 517.5, { top: 6.0, wall: WH, siding: LAP, base: 0.6, baseC: FD, corners: C.white, roof: 'gz', pitch: 1.05, roofC: RFc, ov: 0.4, hide: '',
      floors: [[1.1, 1.75, 0.95], [3.75, 1.5, 0.9]], bay: 2.4, win: { mull: 0, tr: [0.5], sill: '#e9e6de' }, skip: (k, u, fi, L) => k === 'S', chim: [[-41.5, 510, 10.4, 0.8, 0.6]], chimC: FD });
    hb(-38, -33, 508.8, 517.5, { top: 5.2, wall: WH, siding: LAP, base: 0.6, baseC: FD, corners: C.white, roof: 'gx', pitch: 0.85, roofC: RFc, ov: 0.35, hide: 'W',
      floors: [[1.1, 1.7, 0.95], [3.4, 1.3, 0.9]], bay: 2.4, win: { mull: 0, tr: [0.5], sill: '#e9e6de' }, doors: [{ f: 'S', x: -36.6, style: 'glass', frame: C.white, w: 0.95, h: 2.15, steps: false }] });
    // the front gable: a bay window, the paired arched windows, the porch hood on the wing
    const [F, L] = H.rectFrames(-44.9, -38, 506.7, 517.5).S;
    { const u = L / 2, dp = 0.9, w = 2.6, s = 0.6;
      const pA = F.P(u - w / 2, 0, 0), pB = F.P(u - w / 2 + s, 0, -dp), pC = F.P(u + w / 2 - s, 0, -dp), pD = F.P(u + w / 2, 0, 0);
      const bayR = [[pA[0], pA[2]], [pB[0], pB[2]], [pC[0], pC[2]], [pD[0], pD[2]]];
      H.ext(TR, WH, bayR, 0.6, 3.0); H.ext(TR, FD, bayR, 0, 0.6); H.ext(RF, RFc, kit.offset(bayR, 0.1), 3.0, 3.35);
      const Ff = H.frame(pB[0], pB[2], F.n[0], F.n[2]), Lf = Math.hypot(pC[0] - pB[0], pC[2] - pB[2]);
      Q.win(Ff, Lf / 2, 1.0, Lf - 0.35, 1.7, { mull: 0, tr: [0.5], sill: false });
      for (const uu of [u - 0.42, u + 0.42]) Q.win(F, uu, 3.8, 0.62, 1.15, { arch: true, mull: 0, tr: [0.5] });
      kit.collideBox((pA[0] + pD[0]) / 2, (pA[2] + pB[2]) / 2, Math.abs(F.d[0]) > 0.5 ? w : dp, Math.abs(F.d[0]) > 0.5 ? dp : w, 0, 3);
      Q.win(F, L / 2, 1.3, 0.4, 0.4, { mull: 0, tr: [], sill: false, glass: '#4a5157' }); }
    { const [Fw, Lw] = H.rectFrames(-38, -33, 508.8, 517.5).S, ud = uOf(Fw, -36.6, 517.5);
      for (const s of [-1, 1]) { H.fbx(TR, C.white, Fw, ud + s * 0.85 - 0.08, ud + s * 0.85 + 0.08, 0.35, 2.6, -1.25, -1.09); const p = Fw.P(ud + s * 0.85, 0, -1.17); kit.collideCircle(p[0], p[2], 0.12, 2.6); }
      H.fbx(TR, C.white, Fw, ud - 1.05, ud + 1.05, 2.6, 2.8, -1.35, 0); H.fbx(RF, RFc, Fw, ud - 1.1, ud + 1.1, 2.8, 2.88, -1.4, 0);
      H.fbx(TR, '#a6a39c', Fw, ud - 1.0, ud + 1.0, 0, 0.35, -1.3, 0); H.slab(TR, '#a6a39c', Fw, ud - 0.8, ud + 0.8, 0, 0.18, -1.75, -1.3); }
    Q.walkAB([-36.6, 518.8], [-34.0, 526], 1.2);
    Q.shrubRow(F, 0.6, 1.5, 0.9, 1.0, 0.8); kit.tree(-50, 0, 520, 11, 'oak'); kit.tree(-27, 0, 503, 10, 'maple');
  });
  yield;

  // ================================================================ TAFT HOUSE (Lorado Taft's 1870s Italianate house, moved to Maryland Drive)
  // Photos (University Archives, the 2021 dedication): cream clapboard, maroon trim, two storeys under low hipped roofs on
  // paired eave brackets, a front gable wing with tall paired windows, a bay window, a porch on turned posts with
  // maroon railings wrapping the corner, a square belvedere on the roof; the bronze campus plaque by the walk.
  safe('TaftHouse', () => {
    if (!fp('w626446449')) return;
    const CR = '#e7dcc0', LAP = '#cdbf9f', MR = '#7a2f2b', RFc = '#5c5550';
    const br = (x0, x1, z0, z1, y) => { for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = H.rectFrames(x0, x1, z0, z1)[k]; for (let u = 0.4; u < L; u += 1.15) H.fbx(TR, C.white, F, u - 0.07, u + 0.07, y - 0.55, y, -0.45, 0); H.slab(TR, MR, F, -0.05, L + 0.05, y - 0.7, y - 0.55, -0.06, 0); } };
    hb(332.5, 341.9, 777.1, 790.5, { top: 7.2, wall: CR, siding: LAP, base: 0.7, baseC: '#8a4a3c', corners: '#efe7d2', roof: 'hip', rise: 1.9, roofC: RFc, ov: 0.6, trim: CR,
      floors: [[1.2, 2.2, 0.95], [4.4, 1.9, 0.9]], bay: 2.3, win: { mull: 0, tr: [0.5], head: '#efe7d2', sill: '#efe7d2' }, chim: [[334.2, 783.8, 10.2, 0.8, 0.7]], chimC: '#8a4a3c' });
    hb(341.9, 345.8, 777.5, 787, { top: 7.2, wall: CR, siding: LAP, base: 0.7, baseC: '#8a4a3c', corners: '#efe7d2', roof: 'gx', pitch: 0.55, roofC: RFc, ov: 0.6, trim: CR, hide: 'W',
      floors: [[1.2, 2.2, 0.8], [4.4, 1.9, 0.8]], bay: 2.4, win: { mull: 0, tr: [0.5], head: '#efe7d2', sill: '#efe7d2' }, skip: (k) => k === 'E' });
    br(332.5, 341.9, 777.1, 790.5, 7.2); br(341.9, 345.8, 777.5, 787, 7.2);
    { const [F, L] = H.rectFrames(341.9, 345.8, 777.5, 787).E; for (const fi of [[1.2, 2.2], [4.4, 1.9]]) for (const s of [-1, 1]) Q.win(F, L / 2 + s * 0.55, fi[0], 0.78, fi[1], { arch: true, mull: 0, tr: [0.5], head: '#efe7d2', sill: '#efe7d2' }); }
    // the belvedere
    H.bx(TR, CR, 335.6, 338.8, 8.9, 10.3, 782.2, 785.4); H.hip(RF, RFc, 335.6, 338.8, 782.2, 785.4, 10.3, 0.8, 0.3, CR, '#e9e2d0');
    for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = H.rectFrames(335.6, 338.8, 782.2, 785.4)[k]; for (const s of [-1, 1]) H.fq(GL, C.glass, F, L / 2 + s * 0.65 - 0.4, L / 2 + s * 0.65 + 0.4, 9.2, 10.0, -0.02); }
    // the porch round the corner (east face of the main block and the south face of the wing)
    { const [Fs] = H.rectFrames(341.9, 345.8, 777.5, 787).S;
      Q.porch(Fs, 0, 3.9, 3.5, { post: C.white, round: 0.11, h: 3.0, roof: RFc, beamC: MR, railC: MR, brackets: true, posts: 3, deck: 0.7, step: 2.6 }); door(Fs, 2.6, { w: 1.0, h: 2.1, fan: false, c: '#2d4536', y0: 0.7, steps: false }); }
    // bay window on the south
    { const [F, L] = H.rectFrames(332.5, 341.9, 777.1, 790.5).S, u = L / 2, a = F.P(u - 1.4, 0, 0), b = F.P(u - 0.8, 0, -0.9), c = F.P(u + 0.8, 0, -0.9), d = F.P(u + 1.4, 0, 0), r = [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]], [d[0], d[2]]];
      H.ext(TR, CR, r, 0.7, 3.6); H.ext(TR, '#8a4a3c', r, 0, 0.7); H.ext(RF, RFc, kit.offset(r, 0.15), 3.6, 3.8); Q.win(H.frame(b[0], b[2], F.n[0], F.n[2]), uOf(H.frame(b[0], b[2], F.n[0], F.n[2]), (b[0] + c[0]) / 2, (b[2] + c[2]) / 2), 1.2, 1.3, 2.0, { mull: 0, tr: [0.5], sill: false }); }
    // plaque on a post by the walk to Maryland Drive
    { const F = H.frame(351.5, 784.5, 1, 0); H.fbx(MT, '#2a2b2c', F, -0.06, 0.06, 0, 1.0, -0.06, 0.06); H.fbx(MT, '#3a2f22', F, -0.55, 0.55, 1.0, 1.9, -0.08, 0.08); Q.disc(MT, '#8a6a3a', F, 0, 1.62, 0.2, -0.09, 10); Q.text(MT, '#d9c9a0', F, 'THE TAFT HOUSE', 0, 1.15, 0.1, -0.09, 0.01); kit.collideCircle(351.5, 784.5, 0.25, 1.9); }
    Q.walkAB([346.4, 788.7], [365, 788.7], 1.6);
    kit.tree(330, 0, 796, 11, 'oak'); kit.tree(349, 0, 773, 9, 'maple');
  });

  // ================================================================ MEAT SCIENCE LABORATORY (Maryland Drive)
  // Photos (Google image search): one storey of red brick under a deep white metal fascia and soffit, white steel
  // double doors, white signs "MEAT SCIENCE LABORATORY" and "MEAT SALES ROOM", a navy campus sign on the lawn.
  safe('MeatSci', () => {
    const ring = fp('w626446443'); if (!ring) return;
    const BRK = '#9b4635', top = 4.8;
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e;
      H.fq(BR, BRK, F, 0, L, 0, top, 0); H.slab(TR, '#b9b2a6', F, -0.03, L + 0.03, 0, 0.35, -0.04, 0);
      if (F.n[0] < -0.9 || F.n[2] > 0.9 || F.n[2] < -0.9) { const n = Math.floor(L / 4.2); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; H.fq(GL, C.glass, F, u - 1.2, u + 1.2, 3.3, 4.0, -0.02); H.sash(MT, '#d9d9d4', F, { u0: u - 1.2, u1: u + 1.2, y0: 3.3, y1: 4.0 }, -0.03, 0.06, [u], [], 0.05); } }
      H.slab(MT, '#ecebe5', F, -1.3, L + 1.3, top, top + 0.75, -1.3, 0); H.hq(MT, '#dad9d3', F, -1.3, L + 1.3, top, -1.3, 0, -1);
    }
    H.ext(RF, '#7a7d7f', kit.offset(ring, 1.2), top + 0.6, top + 0.72);
    // the taller laboratory block behind the parapet, with its band of high windows (from the photo up Maryland Drive)
    { const R = H.rectFrames(341.5, 355.5, 852, 900), y0 = top + 0.72, y1 = top + 4.4;
      for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = R[k]; H.fq(BR, BRK, F, 0, L, y0, y1, 0); H.slab(MT, '#ecebe5', F, -0.5, L + 0.5, y1, y1 + 0.5, -0.5, 0);
        if (L > 20) { const n = Math.floor(L / 3.2); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; H.fq(GL, C.glass, F, u - 1.1, u + 1.1, y0 + 1.6, y0 + 2.9, -0.02); H.sash(MT, '#d9d9d4', F, { u0: u - 1.1, u1: u + 1.1, y0: y0 + 1.6, y1: y0 + 2.9 }, -0.03, 0.06, [u], [], 0.05); } } }
      H.ext(RF, '#7a7d7f', H.rr(341.2, 355.8, 851.7, 900.3), y1 + 0.3, y1 + 0.42); H.rtu(348, 862, 3, 2.4, y1 + 0.42, 1.4); H.rtu(348, 890, 2.6, 2.2, y1 + 0.42, 1.3); }
    H.rtu(345, 905, 2.6, 2.2, top + 0.72, 1.2);
    // the two doors on the Maryland Drive side, with their signs
    const E = Q.edgeAt(ring, 361, 890), F = E.F;
    for (const [z, sign, sw] of [[879.5, 'MEAT SCIENCE LABORATORY', 5.6], [903.9, 'MEAT SALES ROOM', 3.8]]) {
      const u = uOf(F, 361, z);
      H.fq(MT, '#f0f0ec', F, u - 0.95, u + 0.95, 0, 2.3, -0.03); H.fq(GL, C.glassT, F, u - 0.7, u - 0.2, 1.4, 2.0, -0.04); H.fq(GL, C.glassT, F, u + 0.2, u + 0.7, 1.4, 2.0, -0.04);
      H.fq(MT, '#cfcfca', F, u - 0.02, u + 0.02, 0, 2.3, -0.04);
      H.slab(TR, C.conc, F, u - 2.2, u + 2.2, 0, 0.12, -2.2, 0); H.fbx(MT, '#3a3d40', F, u - 0.18, u + 0.18, 2.55, 2.85, -0.2, 0);
      const us = u + (z < 890 ? -4.2 : 3.4);
      H.fbx(MT, '#f4f3ef', F, us - sw / 2, us + sw / 2, 2.6, 3.2, -0.06, 0); H.fbx(MT, '#b4b4ae', F, us - sw / 2 - 0.04, us + sw / 2 + 0.04, 2.58, 2.6, -0.07, 0);
      Q.text(MT, '#8c2b25', F, sign, us, 2.74, 0.28, -0.06, 0.02);
    }
    Q.uniSign(H.frame(366, 872, 1, 0), 0, 0, ['MEAT SCIENCE', 'LABORATORY'], { w: 2.4, ch: 0.17 });
    // a loading dock on the north end
    { const N = Q.edgeAt(ring, 344, 840.4).F, u = uOf(N, 344, 840.4); H.fbx(TR, '#bdb7ab', N, u - 3, u + 3, 0, 1.2, -3.2, 0); H.fq(MT, '#d9d8d2', N, u - 1.6, u + 1.6, 1.2, 4.0, -0.03); for (let y = 1.4; y < 4; y += 0.3) H.fq(MT, '#b4b3ad', N, u - 1.6, u + 1.6, y, y + 0.04, -0.04); const p = N.P(u, 0, -1.6); kit.collideBox(p[0], p[2], 6, 3.2, 0, 1.2); }
    Q.shrubRow(F, 8.5, 25, 1.4, 2.2, 0.8);
  });

  // ================================================================ FARMHOUSE FRATERNITY (809 W Pennsylvania; OSM "Farm House")
  // Photos (the chapter's site, Google image search): three storeys of red brick, white sashes, a row of white dormers in
  // the slate roof, a white one-storey porch on square columns with a balustraded balcony on top, a red fire escape on
  // the east end, the brick pier sign "FARMHOUSE / ILLINOIS CHAPTER / EST 1914" by the walk, the flag.
  safe('FarmHouse', () => {
    if (!fp('w387281101')) return;
    const BRK = '#a24c35';
    hb(710.6, 737.7, 766, 778.6, { top: 10.2, wall: BRK, floors: [[1.0, 2.0, 1.1], [4.3, 1.8, 1.1], [7.5, 1.7, 1.05]], bay: 2.9, win: { mull: 1, tr: [0.5], sill: C.lime },
      base: 0.6, cornice: C.white, roof: 'gx', pitch: 0.82, roofC: '#5b6166', dorm: { only: 'N', step: 3.4 }, chim: [[711.5, 772.3, 16.2, 1.4, 0.9], [736.8, 772.3, 16.2, 1.4, 0.9]],
      doors: [{ f: 'N', x: 719.7, style: 'classic', w: 1.3, h: 2.5, steps: false }] });
    hb(722.4, 729, 778.6, 782.4, { top: 7.0, wall: BRK, floors: [[1.0, 1.9, 1.0], [4.2, 1.7, 1.0]], bay: 2.6, roof: 'flat', hide: 'N', base: 0.6 });
    const [Fn] = H.rectFrames(710.6, 737.7, 766, 778.6).N, uA = uOf(Fn, 724.6, 766), uB = uOf(Fn, 714.8, 766);
    Q.porch(Fn, Math.min(uA, uB), Math.max(uA, uB), 2.6, { h: 3.4, flat: true, posts: 4, deck: 0.5, step: uOf(Fn, 719.7, 766), rail: true });
    const [Fe] = H.rectFrames(710.6, 737.7, 766, 778.6).E; fireEscape(Fe, 4.0, 7.2, [4.15, 7.35]);
    { const F = H.frame(729.6, 760.6, 0, -1); H.fbx(BR, BRK, F, -2.9, 0, 0, 1.95, -0.25, 0.45); H.fbx(TR, C.lime, F, -3.0, 0.1, 1.95, 2.1, -0.32, 0.52);
      H.fq(TR, '#d8d2c2', F, -2.6, -0.3, 0.35, 1.7, -0.26); Q.text(MT, '#3b3a36', F, 'FARMHOUSE', -1.45, 1.38, 0.2, -0.27, 0.02); Q.text(MT, '#3b3a36', F, 'ILLINOIS CHAPTER', -1.45, 0.96, 0.14, -0.27, 0.02); Q.text(MT, '#3b3a36', F, 'EST 1914', -1.45, 0.62, 0.12, -0.27, 0.02);
      kit.collideBox(731.05, 760.7, 2.9, 0.7, 0, 2.1); }
    flagpole(712.6, 761.4, 9.5, 1, 0);
    Q.walkAB([719.7, 763.0], [719.7, 757.5], 1.8);
    for (const [x, z] of [[707, 762], [741, 763]]) kit.tree(x, 0, z, 9, 'maple');
  });

  // ================================================================ OFFICE FOR THE PROTECTION OF RESEARCH SUBJECTS (805 W Pennsylvania)
  // Photo (image search for the address; not certain it is this house): a Colonial Revival house of red brick, two
  // storeys with black shutters, a white door case with a fanlight, a slate roof, white glazed sunrooms on both ends.
  safe('OPRS', () => {
    if (!fp('w387281105')) return;
    const BRK = '#985039', main = H.rr(764.6, 782.2, 762.6, 776.9);
    hb(764.6, 782.2, 762.6, 776.9, { top: 7.0, wall: BRK, floors: [[0.95, 2.0, 1.1], [4.2, 1.7, 1.05]], bay: 2.9, shut: '#1f2326', win: { mull: 1, tr: [0.5] },
      base: 0.6, cornice: C.white, roof: 'gx', pitch: 0.62, roofC: '#4f565b', dorm: { only: 'N', step: 4.8 }, chim: [[765.4, 769.7, 11.6, 1.5, 0.9], [781.4, 769.7, 11.6, 1.5, 0.9]],
      doors: [{ f: 'N', x: 773, style: 'classic', ped: true, w: 1.2, h: 2.4 }] });
    sunroom(H.rr(760.8, 764.6, 763.2, 774.0), 4.0, main, BRK);
    sunroom(H.rr(782.2, 785.4, 762.6, 774.2), 4.0, main, BRK);
    Q.uniSign(H.frame(779.5, 758.6, 0, -1), 0, 0, ['OFFICE FOR THE PROTECTION', 'OF RESEARCH SUBJECTS'], { w: 3.4, ch: 0.13 });
    Q.walkAB([773, 760.6], [773, 755.5], 1.6);
    Q.shrubRow(H.frame(782.2, 762.6, 0, -1), 0.8, 7.5, 1.0, 1.6, 0.8); Q.shrubRow(H.frame(771.6, 762.6, 0, -1), 0.8, 6.5, 1.0, 1.6, 0.8);
  });
  yield;

  // ================================================================ ZETA TAU ALPHA (1404 S Lincoln)
  // Photos (Google image search): a Tudor-chateau house of buff stucco over rough brown-purple stone (the ground-floor
  // walls, quoins and window dressings), steep red-brown tile roofs, chequered stone tops in the gables, small steep
  // dormers, tall chimneys and a round stone stair tower with a conical roof in the inner corner over the front door.
  safe('ZTA', () => {
    if (!fp('w385348467')) return;
    // grey rock-faced stone throughout (photos zta_1-6), dressed lighter quoins and trim, dark slate roofs
    const STU = '#8d8c87', STN = '#a6a49c', STL = '#bab6ab', TIL = '#4d5257', top = 9.0, P = 1.0, BASE = '#6e6d69';
    const rr2 = H.mkRnd(77), TONES = ['#7e7d78', '#9a9993', '#858680', '#a3a19a', '#77766f'];
    // coursed rock-faced stone: course joints and blocks of varied grey a hair proud of the wall (windows stay in front)
    const rock = (F, u0, u1, y0, y1) => {
      for (let y = y0, r = 0; y < y1 - 0.1; y += 0.42, r++) {
        H.fq(TR, '#6a6964', F, u0, u1, y - 0.015, y + 0.015, -0.006);
        for (let u = u0 + (r % 2) * 0.35; u < u1 - 0.2;) { const w = 0.55 + rr2() * 0.7; if (rr2() < 0.45) H.fq(TR, TONES[Math.floor(rr2() * TONES.length)], F, u + 0.03, Math.min(u1, u + w) - 0.03, y + 0.03, Math.min(y1, y + 0.39), -0.012); u += w; }
      }
    };
    const o = { top, wall: STU, WM: TR, floors: [[1.0, 1.8, 1.2], [4.0, 1.7, 1.2], [6.9, 1.5, 1.0]], bay: 2.9, win: { mull: 2, tr: [0.68], frame: '#efe9dc', sill: STL, head: STL }, base: 1.3, baseC: BASE, roof: null };
    const B = [[729.6, 739.6, 791.1, 815.6, ''], [739.6, 764.3, 799.1, 807.4, 'W'], [748.7, 757.6, 797.1, 799.1, 'S'], [749.1, 757.6, 807.4, 813.6, 'N']];
    for (const [x0, x1, z0, z1, hide] of B) {
      hb(x0, x1, z0, z1, { ...o, hide, skip: (k, u, fi, L) => ((x0 === 739.6 && k === 'S' && u > 5.8 && u < 10.8) || (x0 === 749.1 && k === 'W' && u < 3.8)) });
      for (const k of ['N', 'S', 'E', 'W']) { if (hide.includes(k)) continue; const [F, L] = H.rectFrames(x0, x1, z0, z1)[k]; rock(F, 0.5, L - 0.5, 1.3, top - 0.3); quoins(F, 0, 1.3, top, STN, -1); quoins(F, L, 1.3, top, STN, 1); H.slab(TR, STL, F, -0.08, L + 0.08, top - 0.3, top, -0.1, 0); }
    }
    const rf = { roof: TIL, end: STU, endM: TR, trim: '#3e4144', ov: 0.35 };
    Q.hgable(729.6, 739.6, 791.1, 815.6, top, P, false, rf);
    Q.hgable(734.6, 764.3, 799.1, 807.4, top, P, true, { ...rf, noEnd: -1 });
    Q.hgable(748.7, 757.6, 797.1, 803.25, top, P, false, { ...rf, noEnd: 1 });
    Q.hgable(749.1, 757.6, 803.25, 813.6, top, P, false, { ...rf, noEnd: -1 });
    // chequered gable tops
    for (const [F, L] of [H.rectFrames(729.6, 739.6, 791.1, 815.6).N, H.rectFrames(729.6, 739.6, 791.1, 815.6).S, H.rectFrames(749.1, 757.6, 807.4, 813.6).S, H.rectFrames(748.7, 757.6, 797.1, 799.1).N, H.rectFrames(739.6, 764.3, 799.1, 807.4).E]) checker(F, 0, L, top, top + P * L / 2, STN, 0.4, 4);
    Q.dormers(739.6, 764.3, 799.1, 807.4, top, P, true, { only: 'S', margin: 2.6, step: 3.0, w: 1.2, h: 1.3, white: STU, slate: TIL, skip: (k, u, F) => { const p = F.P(u, 0, 0); return p[0] > 745.5 && p[0] < 759; } });
    Q.dormers(729.6, 739.6, 791.1, 815.6, top, P, false, { only: 'E', margin: 3.0, step: 3.4, w: 1.2, h: 1.3, white: STU, slate: TIL, skip: (k, u, F) => { const p = F.P(u, 0, 0); return p[2] > 797 && p[2] < 808.5; } });
    Q.chimney(735.5, 796.5, top, 16.2, 1.4, 0.9, STN); Q.chimney(761.2, 803.2, top, 15.6, 1.3, 0.9, STN);
    // the round tower in the inner corner, the front door at its foot
    const cx = 748.2, cz = 809.0, r = 2.0;
    H.cyl(TR, '#868580', r, r, 11.4, cx, 0, cz, 14); for (let y = 0.42; y < 11.3; y += 0.42) H.cyl(TR, '#6a6964', r + 0.012, r + 0.012, 0.03, cx, y, cz, 14); H.cyl(TR, STL, r + 0.15, r + 0.15, 0.3, cx, 11.4, cz, 14); H.cyl(RF, TIL, 0.05, r + 0.4, 5.2, cx, 11.7, cz, 14);
    const dx = -0.7071, dz = 0.7071, Ft = H.frame(cx + dx * r, cz + dz * r, dx, dz);
    door(Ft, 0, { style: 'tudor', w: 1.3, h: 2.7, stone: STL, c: '#5a3a28' });
    for (const y of [4.3, 7.2]) Q.win(Ft, 0, y, 0.55, 1.2, { arch: true, mull: 0, tr: [], frame: '#efe9dc', sill: STL });
    Q.disc(GL, C.glass, Ft, 0, 10.3, 0.35, -0.04, 10); Q.disc(TR, STL, Ft, 0, 10.3, 0.5, -0.03, 10);
    kit.collideCircle(cx, cz, r, 11.4);
    Q.walkAB([cx + dx * 2.6, cz + dz * 2.6], [cx + dx * 12, cz + dz * 12], 1.6);
    Q.shrubRow(H.frame(729.6, 815.6, 0, 1), 1, 9, 1.0, 1.8, 0.9); Q.shrubRow(H.frame(757.6, 807.4, 1, 0), 0.6, 7.5, 1.0, 1.8, 0.9);
    kit.tree(724, 0, 820, 10, 'oak'); kit.tree(768, 0, 812, 9, 'maple');
  });

  // ================================================================ ALPHA TAU OMEGA (1101 W Pennsylvania)
  // Photos (Google image search): a Georgian Revival house of red brick, two storeys and a dormered hip roof, white
  // shutters, and a giant semicircular portico of four fluted columns under a curved entablature lettered with the
  // chapter's letters and a balustrade; a lawn running down to Pennsylvania Avenue.
  safe('ATO', () => {
    if (!fp('w401517081')) return;
    const BRK = '#9a4733', top = 8.2;
    hb(387.2, 417.8, 787.0, 795.8, { top, wall: BRK, floors: [[1.0, 2.2, 1.2], [4.9, 1.9, 1.1]], bay: 3.1, shut: '#efece4', win: { mull: 2, tr: [0.5] },
      base: 0.7, cornice: C.white, roof: 'hip', rise: 3.0, roofC: '#596065', dorm: { only: 'N', step: 4.2 }, chim: [[389.5, 791.4, 13.4, 1.4, 0.9], [415.5, 791.4, 13.4, 1.4, 0.9]],
      doors: [{ f: 'N', x: 402.5, style: 'classic', w: 1.5, h: 2.7, steps: false }] });
    hb(398, 408.5, 795.8, 818.2, { top, wall: BRK, floors: [[1.0, 2.0, 1.1], [4.9, 1.8, 1.05]], bay: 3.0, win: { mull: 1, tr: [0.5] }, base: 0.7, cornice: C.white, roof: 'gz', pitch: 0.7, roofC: '#596065', hide: 'N', dorm: { step: 3.6 } });
    hb(388.8, 398, 807.4, 818.4, { top: 6.8, wall: BRK, floors: [[1.0, 1.9, 1.1], [4.2, 1.7, 1.0]], bay: 3.0, win: { mull: 1, tr: [0.5] }, base: 0.7, roof: 'flat', hide: 'E' });
    // the portico
    const cx = 402.5, cz = 786.95, R = 3.6, arc = (rr, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [cx + Math.cos(a) * rr, cz - Math.sin(a) * rr]; });
    const ringA = (r0, r1) => [...arc(r1), ...arc(r0).reverse()];
    H.ext(TR, C.conc, [...arc(R + 1.3)], 0, 0.18); H.ext(TR, '#c9c3b8', [...arc(R + 0.7)], 0.18, 0.4);
    for (const a of [0.35, 1.1, 2.04, 2.79]) { const x = cx + Math.cos(a) * R, z = cz - Math.sin(a) * R; H.cyl(TR, C.white, 0.36, 0.42, 0.4, x, 0.4, z, 10); H.cyl(TR, C.white, 0.3, 0.34, 6.6, x, 0.8, z, 10); H.bx(TR, C.white, x - 0.42, x + 0.42, 7.4, 7.6, z - 0.42, z + 0.42); kit.collideCircle(x, z, 0.35, 7.6); }
    H.ext(TR, C.white, ringA(R - 0.45, R + 0.45), 7.6, 8.35); H.ext(TR, C.white, [...arc(R + 0.55)], 8.35, 8.5); H.ext(TR, '#e6e3db', [...arc(R + 0.45)], 7.55, 7.6);
    for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, x = cx + Math.cos(a) * (R + 0.35), z = cz - Math.sin(a) * (R + 0.35); H.bx(TR, C.white, x - 0.05, x + 0.05, 8.5, 9.25, z - 0.05, z + 0.05); }
    { const pts = arc(R + 0.35, 16); for (let i = 0; i < 16; i++) H.beam(TR, C.white, [pts[i][0], 9.3, pts[i][1]], [pts[i + 1][0], 9.3, pts[i + 1][1]], 0.16, 0.1); }
    { const F = H.frame(cx, cz - R - 0.46, 0, -1); Q.text(MT, '#2c2f33', F, 'ATΩ', 0, 7.78, 0.42, -0.01, 0.04); }
    H.ext(RF, '#e9e6de', [...arc(R + 0.45)], 7.58, 7.6);
    kit.collideBox(cx, cz - 2.2, 8, 4.4, 0, 0.4);
    Q.walkAB([cx, cz - R - 1.4], [cx, 770.5], 2.4);
    Q.shrubRow(H.frame(417.8, 787, 0, -1), 0.8, 9.5, 1.1, 1.9, 0.9); Q.shrubRow(H.frame(397.2, 787, 0, -1), 0.8, 9.5, 1.1, 1.9, 0.9);
    kit.tree(383, 0, 778, 11, 'oak'); kit.tree(422, 0, 777, 10, 'oak');
  });

  // ================================================================ SIGMA NU (1009 W Pennsylvania)
  // Photos (Google image search): a long two-storey Georgian house of red brick, white sashes without shutters, a
  // white pedimented door case in the middle, a side-gabled slate roof with a row of dormers, chimneys in both gable
  // ends; a wide lawn and clipped shrubs to the avenue.
  safe('SigmaNu', () => {
    if (!fp('w402039738')) return;
    const BRK = '#97503a';
    hb(454.6, 481.2, 781.7, 793.5, { top: 7.0, wall: BRK, floors: [[1.0, 2.0, 1.1], [4.2, 1.8, 1.05]], bay: 2.95, win: { mull: 2, tr: [0.5] }, base: 0.6, cornice: C.white,
      roof: 'gx', pitch: 0.78, roofC: '#6b7175', endM: BR, dorm: { step: 3.3 }, chim: [[455.3, 787.6, 12.9, 1.7, 0.9], [480.5, 787.6, 12.9, 1.7, 0.9]],
      doors: [{ f: 'N', x: 467.9, style: 'classic', ped: true, w: 1.2, h: 2.4 }], skip: (k, u, fi) => k === 'N' && fi === 1 && Math.abs(u - (481.2 - 467.9)) < 1.2 });
    for (const r of [[454.6, 462.2], [473.9, 481.2]]) hb(r[0], r[1], 793.5, 796.6, { top: 3.6, wall: BRK, floors: [[1.0, 1.6, 1.0]], bay: 2.6, roof: 'flat', hide: 'N', base: 0.5 });
    { const [F] = H.rectFrames(454.6, 481.2, 781.7, 793.5).N; Q.text(MT, '#c9a54a', F, 'ΣN', uOf(F, 467.9, 781.7), 4.55, 0.85, -0.02, 0.04); }
    Q.walkAB([467.9, 780.0], [467.9, 772.5], 2.0);
    Q.shrubRow(H.frame(481.2, 781.7, 0, -1), 0.8, 10.5, 1.0, 1.7, 0.85); Q.shrubRow(H.frame(466.4, 781.7, 0, -1), 0.8, 10.5, 1.0, 1.7, 0.85);
  });
  yield;

  // ================================================================ DELTA UPSILON (312 E Armory)
  // Photos (Google image search, University Archives c1928): Tudor revival in red brick: a steep brick front gable with
  // a pointed stone doorway and the chapter letters, a tall brick chimney beside it, half-timbered gables (white stucco,
  // dark timbers) on the wings, steep slate roofs, casement windows; the brick sign "DELTA UPSILON 312 E. ARMORY".
  safe('DeltaUpsilon', () => {
    if (!fp('w899342484')) return;
    const BRK = '#9b4b35', SL = '#4f5559', top = 8.6, fl = [[0.9, 1.8, 1.05], [3.9, 1.7, 1.05], [6.7, 1.4, 0.95]];
    const w = { mull: 1, tr: [0.62], frame: '#efebe0', sill: '#d4c8b0' };
    hb(-579.9, -562.8, 168.7, 188.5, { top, wall: BRK, floors: fl, bay: 2.7, win: w, base: 0.5, baseC: '#cdbfa5', roof: 'gx', pitch: 0.8, roofC: SL, skip: (k) => k === 'S',
      dorm: { only: 'N', step: 3.6 }, chim: [[-578.8, 178.6, 15.4, 1.3, 0.9]] });
    // the east wing: brick below, half-timber above, a steep front gable
    hb(-562.8, -558.6, 176.8, 187.6, { top: 6.2, wall: BRK, floors: [[0.9, 1.8, 1.0]], bay: 2.6, win: w, base: 0.5, baseC: '#cdbfa5', roof: null, hide: 'W' });
    for (const k of ['N', 'S', 'E']) { const [F, L] = H.rectFrames(-562.8, -558.6, 176.8, 187.6)[k]; Q.timber(F, 0, L, 3.4, 6.2, -0.02, { skip: L > 6 ? [[L / 2 - 1.4, L / 2 + 1.4]] : [[L / 2 - 0.7, L / 2 + 0.7]] }); Q.win(F, L / 2, 4.0, L > 6 ? 2.4 : 1.1, 1.5, { ...w, mull: L > 6 ? 2 : 1, sill: false, dep: -0.03 }); }
    Q.hgable(-562.8, -558.6, 176.8, 187.6, 6.2, 1.2, false, { roof: SL, end: '#ebe4d2', endM: TR, trim: '#3d3430', ov: 0.3 });
    Q.timberGable(H.rectFrames(-562.8, -558.6, 176.8, 187.6).S[0], 0, 4.2, 6.2, 6.2 + 2.52, -0.03, { collar: true });
    // the front block: left a half-timbered gable over an open porch, right the brick door gable; the chimney between
    const FS = H.rectFrames(-579.9, -562.8, 168.7, 188.5).S[0];
    { const [F, L] = H.rectFrames(-579.9, -562.8, 168.7, 188.5).S; for (const x of [-578.6, -563.8]) for (const [y0, h] of [[0.9, 1.8], [3.9, 1.7], [6.7, 1.4]]) Q.win(F, uOf(F, x, 188.5), y0, 0.85, h, w); }
    hb(-576.3, -571.2, 188.5, 192.7, { top: 6.4, wall: BRK, floors: [], roof: null, hide: 'NS' });
    { const [F, L] = H.rectFrames(-576.3, -571.2, 188.5, 192.7).S;
      H.fq(GL, '#2a2c2e', F, 0.4, L - 0.4, 0, 3.0, 0.6);
      Q.pwall(BR, BRK, F, 0, L, 0, 3.0, [{ pts: Q.archPts(L / 2, 3.2, 0, 1.15, 'pointed', 0.55, 8), D: 0.6, g: null, rc: '#cdbfa5', rM: TR }], 0);
      Q.timber(F, 0, L, 3.0, 6.4, -0.02, { skip: [[L / 2 - 1.3, L / 2 + 1.3]], braces: true }); Q.win(F, L / 2, 3.7, 2.4, 1.8, { ...w, mull: 3, sill: false, dep: -0.03 });
      Q.hgable(-576.3, -571.2, 182.0, 192.7, 6.4, 1.35, false, { roof: SL, end: '#ebe4d2', endM: TR, trim: '#3d3430', ov: 0.35, noEnd: -1 });
      Q.timberGable(F, 0, L, 6.4, 6.4 + 1.35 * L / 2, -0.03, { collar: true, skip: [[L / 2 - 0.6, L / 2 + 0.6]] }); Q.win(F, L / 2, 7.4, 0.9, 1.0, { ...w, sill: false, dep: -0.04 });
      const p = F.P(L / 2, 0, 1.6); kit.collideBox(p[0] - 2.2, p[2], 0.6, 4.2, 0, 3); kit.collideBox(p[0] + 2.2, p[2], 0.6, 4.2, 0, 3); }
    hb(-571.2, -564.7, 188.5, 192.7, { top, wall: BRK, floors: [[6.0, 1.6, 0.9]], bay: 6, win: { ...w, arch: true }, roof: null, hide: 'N', doors: [{ f: 'S', x: -567.95, style: 'tudor', w: 1.5, h: 2.8, stone: '#d3c7ad' }] });
    { const [F, L] = H.rectFrames(-571.2, -564.7, 188.5, 192.7).S;
      Q.hgable(-571.2, -564.7, 180.0, 192.7, top, 1.55, false, { roof: SL, end: BRK, endM: BR, trim: '#cdbfa5', ov: 0.2, noEnd: -1 });
      for (const s of [-1, 1]) H.beam(TR, '#cdbfa5', F.P(L / 2 + s * (L / 2 + 0.15), top - 0.1, -0.12), F.P(L / 2, top + 1.55 * L / 2 + 0.15, -0.12), 0.32, 0.22, F.n);
      Q.text(TR, '#d9cdb3', F, 'ΔY', L / 2, top + 1.0, 0.75, -0.04, 0.05);
      for (const s of [-1, 1]) Q.win(F, L / 2 + s * 1.9, 3.9, 0.7, 1.5, { ...w, sill: '#cdbfa5' }); }
    Q.chimney(-571.2, 191.6, 0, 17.2, 1.5, 1.1, BRK);
    for (const y of [3.2, 8.0, 12.5]) H.bx(TR, '#cdbfa5', -572.05, -570.35, y, y + 0.14, 191.0, 192.2);
    kit.collideBox(-571.2, 191.6, 1.5, 1.1, 0, 17);
    // the sign and the walk
    { const F = H.frame(-561.4, 200.5, 0, 1); H.fbx(BR, BRK, F, 0, 2.6, 0, 1.7, -0.3, 0.4); H.fbx(TR, '#cdbfa5', F, -0.1, 2.7, 1.7, 1.85, -0.36, 0.46); H.fq(TR, '#e8e3d6', F, 0.25, 2.35, 0.45, 1.5, -0.31);
      Q.text(MT, '#3a3a38', F, 'DELTA', 1.3, 1.12, 0.22, -0.32, 0.02); Q.text(MT, '#3a3a38', F, 'UPSILON', 1.3, 0.78, 0.22, -0.32, 0.02); Q.text(MT, '#3a3a38', F, '312 E. ARMORY', 1.3, 0.52, 0.1, -0.32, 0.02); kit.collideBox(-560.1, 200.55, 2.7, 0.7, 0, 1.85); }
    Q.walkAB([-567.95, 194.0], [-567.95, 205.5], 2.0);
    Q.shrubRow(FS, 0.6, 3.0, 1.0, 1.6, 0.85); for (const x of [-575.5, -572.0]) kit.shrub(x, 0, 194.4, 0.9, 1.3);
    kit.tree(-584, 0, 199, 11, 'oak'); kit.tree(-556, 0, 172, 10, 'maple');
  });

  // ================================================================ KOINONIA HOUSE (308 E Daniel)
  // Photo (Google image search): three storeys of red brick (a garden storey half sunk) with Tudor gabled bays on the
  // street front, their upper storeys white panels between dark timbers; grey shingle roofs; a gabled entry porch.
  safe('Koinonia', () => {
    if (!fp('w905651138')) return;
    const BRK = '#8f4433', SL = '#55585b', top = 8.4, fl = [[0.5, 1.2, 1.1], [3.2, 1.7, 1.1], [6.0, 1.6, 1.05]], w = { mull: 1, tr: [0.6], frame: '#f0ede4', sill: '#cfc6b4' };
    const bays = [[-640.3, -635.4, -81.0], [-635.4, -627.2, -80.1], [-621.5, -612.1, -80.5]];
    hb(-642.7, -610.1, -92.4, -81.2, { top, wall: BRK, floors: fl, bay: 2.8, win: w, base: 0.4, baseC: '#b9b0a2', roof: 'gx', pitch: 0.72, roofC: SL, chim: [[-640.4, -86.8, 12.6, 1.2, 0.8]],
      skip: (k, u) => k === 'S' && [...bays, [-626, -622.6]].some(([a, b]) => { const x = -642.7 + u; return x > a - 0.7 && x < b + 0.7; }) });
    for (const [a, b, f] of bays) {
      hb(a, b, -81.2, f, { top, wall: BRK, floors: [], roof: null, hide: 'N' });
      const [F, L] = H.rectFrames(a, b, -81.2, f).S, nW = L > 6 ? 2 : 1;
      for (let i = 0; i < nW; i++) { const u = L * (i + 0.5) / nW; Q.win(F, u, 0.5, 1.2, 1.2, w); }
      const sk = []; for (let i = 0; i < nW; i++) { const u = L * (i + 0.5) / nW; sk.push([u - 0.85, u + 0.85]); }
      Q.timber(F, 0, L, 2.9, top, -0.02, { skip: sk, rails: [5.7], sp: 0.5 });
      for (let i = 0; i < nW; i++) { const u = L * (i + 0.5) / nW; for (const y of [3.2, 6.0]) Q.win(F, u, y, 1.5, 1.6, { ...w, mull: 2, sill: false, dep: -0.03 }); }
      Q.hgable(a, b, -86.8, f, top, 0.95, false, { roof: SL, end: '#ece7da', endM: TR, trim: '#3d3430', ov: 0.3, noEnd: -1 });
      Q.timberGable(F, 0, L, top, top + 0.95 * L / 2, -0.03, { collar: true });
    }
    // the entry porch
    { const [F, L] = H.rectFrames(-626, -622.6, -81.2, -79.2).S; hb(-626, -622.6, -81.2, -79.2, { top: 3.2, wall: BRK, floors: [], roof: null, hide: 'N', doors: [{ f: 'S', x: -624.3, style: 'glass', w: 1.1, h: 2.3, frame: '#2f3236' }] });
      Q.hgable(-626.2, -622.4, -81.2, -79.2, 3.2, 0.9, false, { roof: SL, end: BRK, endM: BR, trim: C.white, ov: 0.25 });
      H.fq(MT, '#2a2c2e', F, L / 2 - 0.35, L / 2 + 0.35, 2.55, 3.05, -0.03); Q.text(MT, '#e9e6dc', F, '+', L / 2, 2.62, 0.3, -0.04, 0.02); }
    Q.walkAB([-624.3, -78.5], [-624.3, -70.5], 1.8);
    Q.shrubRow(H.frame(-612.1, -80.5, 0, 1), 0.6, 8.6, 1.0, 1.8, 0.85);
  });

  // ================================================================ POLICE TRAINING INSTITUTE (1004 S Fourth)
  // Photos (PTI, Google image search): a three-storey Collegiate Gothic house of tan brick (a former chapter house): a
  // parapet gable to Fourth Street with stone copings, a carved stone doorway with "1004" over it, grouped casements
  // with stone mullions and heads, the flag, the campus sign by the steps.
  safe('PTI', () => {
    if (!fp('w275865025')) return;
    const TB = '#a98261', ST = '#d6c9ad', w = { mull: 1, tr: [0.7], frame: '#ece6d6', sill: ST, head: ST };
    hb(-515.8, -477.1, 97.1, 112.3, { top: 10.0, wall: TB, floors: [[1.0, 2.0, 1.6], [4.4, 1.8, 1.6], [7.6, 1.6, 1.5]], bay: 3.2, win: w, base: 0.8, baseC: ST, belt: 3.9, beltC: ST,
      roof: 'px', pitch: 0.85, roofC: '#575b5e', copeC: ST, endC: TB, chim: [[-482, 104.7, 18.0, 1.4, 1.0]], chimC: TB,
      doors: [{ f: 'W', z: 102.3, style: 'arch', w: 1.5, h: 2.7, stone: ST, label: '1004', c: '#3e2f25' }] });
    hb(-515.8, -500.9, 92.3, 97.1, { top: 10.0, wall: TB, floors: [[1.0, 2.0, 1.4], [4.4, 1.8, 1.4], [7.6, 1.6, 1.3]], bay: 3.0, win: w, base: 0.8, baseC: ST, belt: 3.9, beltC: ST, roof: 'flat', copeC: ST, hide: 'S' });
    { const [F, L] = H.rectFrames(-515.8, -477.1, 97.1, 112.3).W; Q.win(F, L / 2, 11.2, 1.0, 1.6, { ...w, arch: true }); }
    flagpole(-519.2, 96.6, 10.5, 0, -1);
    Q.uniSign(H.frame(-521.5, 106.5, -1, 0), 0, 0, ['POLICE TRAINING', 'INSTITUTE'], { w: 2.5, ch: 0.17 });
    Q.walkAB([-517.2, 102.3], [-526, 102.3], 2.2);
    Q.shrubRow(H.frame(-515.8, 97.1, -1, 0), 0.8, 3.0, 1.0, 1.8, 0.85); Q.shrubRow(H.frame(-515.8, 104.5, -1, 0), 0.5, 7.4, 1.0, 1.8, 0.85);
  });
  yield;
  // ================================================================ BIELFELDT ATHLETIC ADMINISTRATION BUILDING (1996)
  // Photos (Fighting Illini Athletics, Wikimedia aerials): two tall storeys of red brick between brick piers with
  // white-framed window grids, a limestone belt, a silver curved (quarter-round) metal roof edge running right round,
  // the rounded north-west bay under the same curve; on the north-east corner the entrance: a two-storey arched glass
  // bay between brick piers under a barrel vault, reached by a broad flight of steps between brick piers carrying
  // white urns of flowers and blue Illinois shields.
  safe('Bielfeldt', () => {
    const ring = fp('w138048550'); if (!ring) return;
    const top = 9.2, BRK = '#7f3a2a', SIL = '#c9cdd0';
    brickBlock(ring, { floors: [0, 4.6], top, brick: BRK, ww: 2.2, gw: 1.0, bay: 3.6, piers: true, muntins: true, frame: '#efefeb', stone: '#d8cfba',
      doors: [[-442.4, 1223.05, 6]], noRoof: true, noCope: true, seed: 161,
      trees: [[-448, 1212, 7, 'orn'], [-448, 1238, 7, 'orn'], [-396, 1232, 8, 'maple'], [-396, 1258, 8, 'maple']] });
    Q.band(TR, '#e9e8e3', ring, top - 0.35, top + 0.05, 0.12);
    const ce = Q.curvedEave(RF, SIL, ring, top + 0.05, 2.5, 5);
    H.ext(RF, '#8f9497', ce.ring, ce.y - 0.3, ce.y + 0.02);
    for (const [x, z] of [[-420, 1240], [-410, 1255], [-427, 1262]]) H.rtu(x, z, 3.0, 2.4, ce.y, 1.3);
    // the entrance bay on the diagonal north-east face
    const e = Q.edgeAt(ring, -408.35, 1208.5); if (!e) return;
    const F = e.F, uc = e.L / 2, hw = 3.0, P = 1.8, ys = 9.4, yl = 0.75, GLS = '#3b5767';
    for (const s of [-1, 1]) {
      const a = s < 0 ? uc - hw - 1.2 : uc + hw, b = s < 0 ? uc - hw : uc + hw + 1.2;
      H.fbx(BR, BRK, F, a, b, 0, ys + hw + 0.6, -P - 0.25, 0.3); H.fbx(TR, '#d8cfba', F, a - 0.1, b + 0.1, ys + hw + 0.6, ys + hw + 0.9, -P - 0.35, 0.3);
      for (const y of [4.6, 7.4]) H.fbx(TR, '#d8cfba', F, a - 0.03, b + 0.03, y, y + 0.25, -P - 0.3, 0.3);
      collideF(F, a, b, -P - 0.25, 0.3, ys + hw);
    }
    fpoly(GL, GLS, F, Q.archPts(uc, 2 * hw, yl, ys, 'round', 0.8, 10), -P + 0.05);
    for (let k = -2; k <= 2; k++) { const u = uc + k * hw / 2.6, yt = ys + Math.sqrt(Math.max(0, hw * hw - (u - uc) ** 2)); H.fq(MT, '#dfe1df', F, u - 0.05, u + 0.05, yl, yt - 0.05, -P); }
    for (const y of [yl + 2.9, 5.0, 7.3, ys]) H.fq(MT, '#dfe1df', F, uc - hw, uc + hw, y - 0.05, y + 0.05, -P);
    { const ap = half(uc, ys, hw - 0.05, 10); for (let i = 0; i < ap.length - 1; i++) Q.strip(TR, '#ecebe6', F.P(ap[i][0], ap[i][1], -P - 0.05), F.P(ap[i + 1][0], ap[i + 1][1], -P - 0.05), 0.35, F.n, 0.02); }
    barrel(RF, SIL, F, uc, ys, hw + 0.15, -P - 0.15, 1.6, 8);
    { const hp = half(uc, ys, hw + 0.15, 8); fpoly(RF, SIL, F, hp, 1.6); }
    H.door(F, uc, -P - 0.03, { w: 2.6, h: 2.6, y0: yl, pull: 'bar', frame: '#2f3336', glass: C.glassT });
    // landing, steps, rails, the brick piers with urns and shields
    const sw = hw + 2.4, nS = 5, tr = 0.38, dL = -P - 2.0;
    H.fbx(TR, C.conc, F, uc - sw, uc + sw, 0, yl, dL, -P);
    for (let i = 1; i < nS; i++) H.fbx(TR, C.conc, F, uc - sw, uc + sw, 0, yl - i * yl / nS, dL - i * tr, dL - (i - 1) * tr);
    const dB = dL - (nS - 1) * tr;
    for (const s of [-1, 1]) H.beam(MT, SIL, F.P(uc + s * 1.6, yl + 0.95, dL), F.P(uc + s * 1.6, 0.95, dB), 0.06, 0.06);
    for (const s of [-1, 1]) for (const dd of [dL + 0.2, dB + 0.2]) { const p = F.P(uc + s * 1.6, 0, dd); H.cyl(MT, SIL, 0.03, 0.03, 0.95, p[0], dd === dB + 0.2 ? 0.05 : yl, p[2], 4); }
    for (const s of [-1, 1]) {
      const u = uc + s * (sw + 0.7), d = dB - 0.2, p = F.P(u, 0, d);
      H.fbx(BR, BRK, F, u - 0.65, u + 0.65, 0, 1.35, d - 0.65, d + 0.65); H.fbx(TR, '#d8cfba', F, u - 0.75, u + 0.75, 1.35, 1.5, d - 0.75, d + 0.75);
      H.fq(MT, '#13294b', F, u - 0.36, u + 0.36, 0.3, 1.1, d - 0.66); H.fq(MT, '#f2f2ee', F, u - 0.3, u + 0.3, 0.36, 1.04, d - 0.665);
      H.fq(MT, '#e84a27', F, u - 0.08, u + 0.08, 0.48, 0.92, d - 0.67); H.fq(MT, '#e84a27', F, u - 0.2, u + 0.2, 0.48, 0.58, d - 0.67); H.fq(MT, '#e84a27', F, u - 0.2, u + 0.2, 0.82, 0.92, d - 0.67);
      H.cyl(TR, '#ece9e0', 0.22, 0.32, 0.35, p[0], 1.5, p[2], 10); H.cyl(TR, '#ece9e0', 0.6, 0.3, 0.55, p[0], 1.85, p[2], 10);
      kit.shrub(p[0], 2.2, p[2], 0.7, 1.2, [1.35, 0.55, 0.45]);
      kit.collideBox(p[0], p[2], 1.4, 1.4, 0, 2.4);
    }
    // the plaza walk, flower beds and the name on a low limestone wall
    Q.walkAB([F.P(uc, 0, dB)[0], F.P(uc, 0, dB)[2]], [F.P(uc, 0, dB - 12)[0], F.P(uc, 0, dB - 12)[2]], 2 * sw, C.paveL);
    Q.shrubRow(F, uc - sw - 6, uc - sw - 1.6, -dB + 0.8, 1.4, 0.7, [1.2, 0.7, 0.5]); Q.shrubRow(F, uc + sw + 1.6, uc + sw + 6, -dB + 0.8, 1.4, 0.7, [1.1, 0.6, 0.8]);
    { const u = uc + sw + 4.6, d = dB - 6.0, Fw = fOut(F, -d);
      H.fbx(TR, '#d8cfba', Fw, u - 3.2, u + 3.2, 0, 1.1, -0.3, 0.3); H.fbx(TR, '#c8bfa8', Fw, u - 3.35, u + 3.35, 1.1, 1.22, -0.38, 0.38);
      Q.text(MT, '#13294b', Fw, 'BIELFELDT ATHLETIC', u, 0.62, 0.22, -0.3, 0.03); Q.text(MT, '#13294b', Fw, 'ADMINISTRATION BUILDING', u, 0.25, 0.22, -0.3, 0.03);
      collideF(Fw, u - 3.2, u + 3.2, -0.3, 0.3, 1.2); }
  });

  // ================================================================ NATIONAL SOYBEAN RESEARCH CENTER (1920s Animal Sciences laboratory)
  // Photos (soybeancenter.illinois.edu): three storeys of red brick over a raised limestone basement, plain white
  // two-over-two sashes with limestone sills, a limestone coping, the entrance in a tall projecting limestone surround
  // up a short flight of steps, the navy university sign on the lawn.
  safe('NSRC', () => {
    const ring = fp('w137480084'); if (!ring) return;
    const top = 12.6, BRK = '#7e3a2b', LS = '#d6cfbf';
    brickBlock(ring, { floors: [1.7, 5.3, 8.9], top, base: 1.7, gSill: 0.75, sill: 0.75, brick: BRK, ww: 1.25, gw: 1.0, bay: 3.3, head: 0.35, muntins: false,
      frame: '#f1f0ea', stone: LS, doors: [[388.4, 661.25, 9], [433.6, 712, 0], [365, 682.4, 0]], rtus: [[365, 673, 3, 2.4], [419, 690, 3, 2.4], [424, 715, 2.6, 2]], seed: 71,
      trees: [[372, 655, 7.5, 'orn'], [406, 655, 7.5, 'orn'], [350, 690, 8, 'maple']] });
    Q.band(TR, LS, ring, top - 0.55, top - 0.3, 0.05);
    const e = Q.edgeAt(ring, 388.4, 661.25); if (!e) return;
    const F = e.F, u = e.u, yl = 1.15;
    // the limestone surround: jambs, head, a cornice; a dark recess with the door and a tall transom
    H.fbx(TR, LS, F, u - 2.4, u - 1.3, 0, 7.4, -0.5, 0.05); H.fbx(TR, LS, F, u + 1.3, u + 2.4, 0, 7.4, -0.5, 0.05);
    H.fbx(TR, LS, F, u - 1.3, u + 1.3, 6.3, 7.4, -0.5, 0.05); H.fbx(TR, '#cbc3b1', F, u - 2.6, u + 2.6, 7.4, 7.7, -0.62, 0.05);
    for (const y of [1.7, 3.5, 5.3]) for (const s of [-1, 1]) H.fq(TR, '#bdb5a3', F, s < 0 ? u - 2.4 : u + 1.3, s < 0 ? u - 1.3 : u + 2.4, y - 0.02, y + 0.02, -0.51);
    H.fq(MT, '#1f2326', F, u - 1.3, u + 1.3, 0, 6.3, -0.06);
    H.fq(GL, C.glassT, F, u - 1.05, u + 1.05, yl, yl + 2.5, -0.1); H.sash(MT, '#2b2f33', F, { u0: u - 1.05, u1: u + 1.05, y0: yl, y1: yl + 2.5 }, -0.12, 0.08, [u], [], 0.06);
    H.fq(GL, '#2c3a44', F, u - 1.05, u + 1.05, yl + 2.8, 6.0, -0.1); H.sash(MT, '#e9e8e2', F, { u0: u - 1.05, u1: u + 1.05, y0: yl + 2.8, y1: 6.0 }, -0.12, 0.07, [u - 0.35, u + 0.35], [yl + 4.2], 0.05);
    H.fbx(TR, LS, F, u - 1.3, u + 1.3, 0, yl, -0.5, -0.05);
    for (let i = 0; i < 4; i++) H.fbx(TR, C.conc, F, u - 1.7, u + 1.7, 0, yl - i * yl / 4, -0.5 - (i + 1) * 0.36, -0.5 - i * 0.36);
    for (const s of [-1, 1]) { H.beam(MT, '#2b2f33', F.P(u + s * 1.5, yl + 0.9, -0.6), F.P(u + s * 1.5, 0.9, -2.0), 0.05, 0.05); }
    // louvred grille in the basement to the right of the door (from the photo)
    H.fq(MT, '#c9c5bb', F, u + 3.2, u + 4.6, 0.3, 1.4, -0.03); for (let y = 0.4; y < 1.35; y += 0.12) H.fq(MT, '#9c988f', F, u + 3.25, u + 4.55, y, y + 0.04, -0.04);
    Q.uniSign(F, u - 5.2, -3.2, ['NATIONAL SOYBEAN', 'RESEARCH CENTER'], { w: 2.8, ch: 0.18 });
  });
  yield;

  // ================================================================ E15 PARKING STRUCTURE (2023)
  // Photos (Walker Consultants, the parking department): red brick piers and a brick parapet framing tall bays of
  // silver vertical-fin metal screens over the decks, open below, full-height glass stair towers with silver mullions on
  // three corners, "Parking E15" over the north entrance; stalls, light poles and cars on the roof deck.
  safe('E15', () => {
    const ring = fp('w1168776675'); if (!ring) return;
    const BRK = '#8a3d2b', SCR = '#b9bec2', FIN = '#d8dcdf', DECKS = [3.3, 6.6, 9.9], TOP = 13.9;
    const TW = [[-420.0, -411.75, 795.4, 803.55, 17.6], [-504.3, -497.65, 796.8, 804.3, 17.6], [-414.2, -411.95, 765.65, 772.65, 16.0]];
    const inT = (p) => TW.some(([a, b, c, d]) => p[0] > a - 0.4 && p[0] < b + 0.4 && p[2] > c - 0.4 && p[2] < d + 0.4);
    for (const q of kit.inset(ring, 1.2)) H.ext(MT, '#2f3235', q, 0, 12.9);
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < 1) continue;
      if (inT(F.P(L / 2, 0, 0.5))) continue;
      const P0 = F.P(L / 2, 0, 0), north = F.n[2] < -0.9 && Math.abs(P0[2] - 766) < 2;
      const n = Math.max(1, Math.round(L / 7.6)), st = L / n;
      for (let i = 0; i < n; i++) {
        const a = st * i + 0.45, b = st * (i + 1) - 0.45, mid = F.P((a + b) / 2, 0, 0.5);
        if (inT(mid)) continue;
        const gate = north && Math.abs((a + b) / 2 - L / 2) < st / 2;
        if (!gate) { H.fq(BR, BRK, F, a, b, 0, 1.05, 0.05); H.slab(TR, '#cfc6b4', F, a, b, 1.05, 1.15, -0.02, 0.3); }
        H.fq(TR, SCR, F, a, b, DECKS[0] + 0.5, 12.5, 0.18);
        for (let u = a + 0.22; u < b - 0.1; u += 0.42) H.fq(MT, FIN, F, u - 0.07, u + 0.07, DECKS[0] + 0.5, 12.5, 0.1);
        for (const y of DECKS) H.fq(MT, '#4a4e52', F, a, b, y + 0.2, y + 0.5, 0.06);
        if (gate) {
          H.hq(TR, '#55595b', F, a, b, 0.05, -5, 1.2, 1);
          H.fbx(MT, '#d9b13c', F, a + 0.6, a + 3.4, 0.95, 1.05, -1.6, -1.5); H.fbx(MT, '#2b2e31', F, a + 0.3, a + 0.6, 0, 1.1, -1.7, -1.4);
          H.fbx(MT, '#1f3f74', F, a - 0.2, b + 0.2, 2.45, 3.25, -0.4, -0.05); Q.text(MT, '#ffffff', F, 'PARKING  E15', (a + b) / 2, 2.62, 0.42, -0.4, 0.02);
        }
      }
      for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.45, Math.max(0.45, st * i)); if (!inT(F.P(u, 0, 0.3))) H.fbx(BR, BRK, F, u - 0.5, u + 0.5, 0, 12.5, -0.15, 0.6); }
      H.fbx(BR, BRK, F, -0.05, L + 0.05, 12.5, TOP, -0.15, 0.6);
      H.slab(TR, '#cfc6b4', F, -0.1, L + 0.1, TOP, TOP + 0.18, -0.25, 0.7);
    }
    H.ext(TR, '#5a5d5f', kit.offset(ring, -0.6), 12.95, 13.2);
    for (let x = -500; x < -418; x += 2.7) for (const [za, zb] of [[768, 773.5], [793, 798.5]]) H.hpave(MT, '#e8e6df', x - 0.06, x + 0.06, za, zb, 13.22);
    for (const x of [-490, -470, -450, -430]) { H.cyl(MT, '#8d9294', 0.12, 0.12, 8, x, 13.2, 783.3, 6); H.bx(MT, '#5a5f62', x - 0.9, x + 0.9, 21.2, 21.45, 783.0, 783.6); }
    const carC = ['#b22f2a', '#e6e6e2', '#22252a', '#5f7f9f', '#9aa0a5', '#1f3f74', '#c9b48a'];
    for (let i = 0; i < 11; i++) { const row = i % 2, x = -497 + Math.floor(rnd() * 29) * 2.7, z = row ? 795.8 : 770.8, c = carC[Math.floor(rnd() * carC.length)]; H.bx(MT, c, x - 0.9, x + 0.9, 13.4, 14.2, z - 2.2, z + 2.2); H.bx(GL, '#2a3036', x - 0.8, x + 0.8, 14.2, 14.7, z - 1.1, z + 1.0); H.bx(MT, c, x - 0.82, x + 0.82, 14.68, 14.75, z - 1.05, z + 0.95); }
    // the glass stair towers
    for (const [tx0, tx1, tz0, tz1, th] of TW) {
      for (const k of ['N', 'S', 'E', 'W']) {
        const [F, L] = H.rectFrames(tx0, tx1, tz0, tz1)[k];
        H.fq(GL, '#43606f', F, 0, L, 0, th, -0.05);
        const n = Math.max(2, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const u = L * i / n; H.fq(MT, '#cfd3d6', F, Math.max(0, u - 0.05), Math.min(L, u + 0.05), 0, th, -0.09); }
        for (let y = 3.3; y < th - 0.5; y += 3.3) H.fq(MT, '#cfd3d6', F, 0, L, y - 0.07, y + 0.07, -0.09);
        H.slab(TR, '#4f5357', F, -0.12, L + 0.12, th, th + 0.9, -0.15, 0.3);
        if (k === 'N' || k === 'S') H.fq(MT, '#2c2f33', F, L / 2 - 0.9, L / 2 + 0.9, 0, 2.4, -0.07);
      }
      H.ext(RF, '#6d7072', H.rr(tx0, tx1, tz0, tz1), th + 0.5, th + 0.85);
      H.bx(MT, '#5b6064', tx0 + 0.4, tx0 + 3.4, 0, th - 0.2, tz0 + 0.4, tz0 + 1.6);
    }
  });

  // ================================================================ COLONEL WOLFE SCHOOL (1905)
  // Photos (The News-Gazette, Wikimedia, the 1960s school photo): two tall storeys of red brick on a raised basement
  // with limestone water table, sill and lintel bands, windows in groups of three and four, buff-brick diamond work in
  // the frieze under a deep white cornice, a slate hip roof with three front dormers (pedimented ones either side of a
  // round-arched centre one), the round-arched entrance in a shallow centre bay under a little balcony; the windows of
  // the empty school boarded with plywood, the basement ones painted green; a red fire escape at the back.
  safe('Wolfe', () => {
    const [x0, x1, z0, z1] = [-522.0, -494.5, -438.7, -416.8], R = H.rectFrames(x0, x1, z0, z1);
    const BRK = '#8d4a32', STN = '#d3c6a8', BUF = '#d9b98a', PLY = '#c7a066', WH = '#ece8dc', DK = '#2a3036', GRN = '#5d8a5a', TOPW = 10.0;
    const wn = (F, u, y, w, h, board) => Q.win(F, u, y, w, h, { frame: WH, glass: board ? PLY : DK, mull: board ? 0 : 0, tr: board ? [] : [0.55], sill: false, t: 0.07 });
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = R[k];
      H.fq(BR, BRK, F, 0, L, 0, TOPW, 0);
      for (const [a, b] of k === 'S' ? [[-0.06, L / 2 - 0.97], [L / 2 + 0.97, L + 0.06]] : [[-0.06, L + 0.06]]) H.slab(TR, STN, F, a, b, 1.55, 1.8, -0.1, 0);   // (open at the back door)
      for (const [y, h] of [[2.55, 0.16], [4.95, 0.22], [6.25, 0.16], [8.65, 0.22]]) H.slab(TR, STN, F, -0.04, L + 0.04, y, y + h, -0.06, 0);
      // the frieze: a buff band of diamonds between two buff lines
      H.fq(TR, BUF, F, 0, L, 9.05, 9.15, -0.01); H.fq(TR, BUF, F, 0, L, 9.75, 9.85, -0.01);
      for (let u = 0.45; u < L - 0.3; u += 0.78) H.quad(TR, BUF, F.P(u - 0.32, 9.45, -0.012), F.P(u, 9.2, -0.012), F.P(u + 0.32, 9.45, -0.012), F.P(u, 9.7, -0.012), F.n);
      H.slab(TR, WH, F, -0.3, L + 0.3, 9.9, 10.3, -0.5, 0); H.fbx(TR, '#d9d4c7', F, -0.25, L + 0.25, 9.85, 9.92, -0.45, 0);
      for (let u = 0.3; u < L; u += 0.9) H.fbx(TR, WH, F, u - 0.08, u + 0.08, 9.72, 9.9, -0.4, 0);
      // window groups (u centre, count) by face; the north front has the centre bay, the south its fire escape
      const front = k === 'N', back = k === 'S', uc = L / 2;
      const groups = (front || back) ? [[uc - 8.2, 4], [uc + 8.2, 4]] : [[L / 2 - 5.2, 3], [L / 2 + 5.2, 3]];
      if (back) groups.push([uc, 1]);
      for (const [gu, n] of groups) {
        const w = 0.95, gap = 0.28, span = n * w + (n - 1) * gap;
        for (let i = 0; i < n; i++) {
          const u = gu - span / 2 + w / 2 + i * (w + gap);
          wn(F, u, 6.45, w, 2.2, front && i !== 1);
          if (n === 1) continue;
          wn(F, u, 2.75, w, 2.2, front || (k !== 'S' && i % 2 === 0));
          H.fq(MT, GRN, F, u - w / 2, u + w / 2, 0.45, 1.3, -0.03); H.fq(MT, WH, F, u - w / 2 - 0.06, u + w / 2 + 0.06, 0.39, 0.45, -0.03);
        }
        for (const y of n === 1 ? [6.3] : [2.6, 6.3]) H.fbx(TR, STN, F, gu - span / 2 - 0.25, gu + span / 2 + 0.25, y - 0.05, y + 0.05, -0.1, 0);
      }
      if (back) fireEscape(F, uc + 5.4, uc + 11.0, [2.0, 5.85]);
      if (back) door(F, uc, { style: 'arch', w: 1.6, h: 2.8, c: '#5a3d2c', stone: STN });
    }
    // the north centre bay: arched door, name panel, balcony, three windows, a round-arched dormer above
    const [FN, LN] = R.N, uc = LN / 2, Fb = fOut(FN, 0.6);
    H.fbx(BR, BRK, FN, uc - 3.6, uc + 3.6, 0, TOPW, -0.6, 0);
    for (const s of [-1, 1]) quoins(Fb, uc + s * 3.6, 0, 9.0, STN, -s);
    for (const s of [-1, 1]) H.slab(TR, STN, Fb, uc + (s < 0 ? -3.6 : 1.12), uc + (s < 0 ? -1.12 : 3.6), 1.55, 1.8, -0.1, 0);
    door(Fb, uc, { style: 'arch', w: 1.9, h: 3.9, c: '#6b4a32', stone: STN });
    H.fq(TR, STN, Fb, uc - 2.7, uc + 2.7, 4.9, 5.45, -0.04); Q.text(MT, '#5b4a3a', Fb, 'COLONEL WOLFE SCHOOL', uc, 5.02, 0.3, -0.05, 0.02);
    H.fbx(TR, STN, Fb, uc - 1.8, uc + 1.8, 5.55, 5.75, -0.9, 0);
    for (let u = uc - 1.7; u <= uc + 1.71; u += 0.16) H.fq(MT, '#222426', Fb, u - 0.02, u + 0.02, 5.75, 6.6, -0.86);
    H.fbx(MT, '#222426', Fb, uc - 1.75, uc + 1.75, 6.6, 6.66, -0.88, -0.84);
    for (const du of [-1.1, 0, 1.1]) wn(Fb, uc + du, 6.45, 0.9, 2.2, false);
    for (const du of [-1.4, 1.4]) { H.fq(MT, GRN, Fb, uc + du - 0.45, uc + du + 0.45, 0.45, 1.3, -0.03); }
    H.slab(TR, WH, Fb, -0.0 + uc - 3.9, uc + 3.9, 9.9, 10.3, -0.5, 0);
    H.slab(TR, C.conc, Fb, uc - 1.6, uc + 1.6, 0, 0.18, -1.0, 0);
    // roof: slate hip, dormers, chimneys
    const rise = 5.0, ov = 0.5, pitch = rise / (Math.min(x1 - x0, z1 - z0) / 2 + ov), eave = 10.3 + ov * pitch;
    H.hip(RF, '#585e63', x0, x1, z0, z1, 10.3, rise, ov, WH, '#cdc8bd');
    for (const du of [-7.6, 7.6]) {
      Q.dormer(FN, uc + du, eave, pitch, { w: 2.0, h: 1.7, sb: 1.1, slate: '#585e63', white: WH });
    }
    { // the round-arched centre dormer
      const w = 2.8, sb = 1.0, yb = eave + sb * pitch, yS = yb + 1.4, back = (yS + w / 2 + 0.1 - eave) / pitch;
      H.fbx(TR, WH, FN, uc - w / 2, uc + w / 2, eave, yS, sb, back);
      fpoly(TR, WH, FN, half(uc, yS, w / 2, 8), sb - 0.01);
      Q.win(FN, uc, yb + 0.2, w - 0.9, yS - yb - 0.2, { arch: true, frame: '#f6f3ea', glass: DK, mull: 1, tr: [], sill: false, dep: sb - 0.02 });
      barrel(RF, '#585e63', FN, uc, yS, w / 2 + 0.12, sb - 0.12, back, 8);
    }
    Q.dormer(R.S[0], R.S[1] / 2, eave, pitch, { w: 2.0, h: 1.6, sb: 1.1, slate: '#585e63', white: WH });
    for (const k of ['E', 'W']) Q.dormer(R[k][0], R[k][1] / 2, eave, pitch, { w: 1.8, h: 1.5, sb: 1.1, slate: '#585e63', white: WH });
    Q.chimney(-498.6, -427.2, TOPW, 17.4, 1.3, 0.9, BRK); Q.chimney(-517.8, -427.8, TOPW, 17.0, 1.3, 0.9, BRK);
    // grounds: the walk to Healey Street, foundation shrubs, trees
    const pD = FN.P(uc, 0, -1.6);
    Q.walkAB([pD[0], pD[2]], [pD[0], pD[2] - 8.5], 2.4);
    Q.shrubRow(FN, 1.5, uc - 4.6, 1.1, 1.8, 0.9); Q.shrubRow(FN, uc + 4.6, LN - 1.5, 1.1, 1.8, 0.9);
    kit.tree(-526, 0, -444, 8.5, 'maple'); kit.tree(-490, 0, -444, 8, 'maple'); kit.tree(-526, 0, -412, 8, 'oak');
  });
  // rows of a stand on every edge of 'ring' picked by pick(e): rows run inward until they would leave the ring
  function standsOn(ring, pick, o = {}) {
    let yTop = 0;
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < (o.minL ?? 3.5) || !pick(e)) continue;
      const tr = o.tread ?? 0.82; let rows = 0;
      while (rows < (o.max ?? 24) && [0.25, 0.5, 0.75].every(f => { const p = F.P(L * f, 0, (rows + 0.6) * tr); return Q.inside(ring, p[0], p[2]); })) rows++;
      if (!rows) continue;
      const ext = o.ext ?? 0.4, alu = o.aluOf ? o.aluOf(e) : o.alu;
      const r = Q.stand(F, -ext, L + ext, rows, { tread: tr, rise: o.rise ?? 0.4, y0: o.y0 ?? 0.55, alu, conc: o.conc });
      H.fbx(TR, o.wall || '#24395e', F, -ext, L + ext, 0, (o.y0 ?? 0.55) + 0.55, -0.22, 0);
      H.fbx(MT, '#3a3f44', F, -ext, L + ext, r.y + 1.0, r.y + 1.08, r.d - 0.12, r.d - 0.04);
      for (let u = 0; u <= L; u += 3) H.fbx(MT, '#3a3f44', F, u - 0.03, u + 0.03, r.y, r.y + 1.0, r.d - 0.12, r.d - 0.06);
      if (o.aisle) for (let u = o.aisle; u < L - 1; u += o.aisle) H.quad(TR, '#dedad1', F.P(u - 0.55, (o.y0 ?? 0.55) + 0.09, 0), F.P(u + 0.55, (o.y0 ?? 0.55) + 0.09, 0), F.P(u + 0.55, r.y + 0.09, r.d - tr), F.P(u - 0.55, r.y + 0.09, r.d - tr), [F.n[0], 2, F.n[2]]);
      yTop = Math.max(yTop, r.y);
    }
    return yTop;
  }

  // ================================================================ SUSAN AND CLINT ATKINS BASEBALL TRAINING CENTER (2021)
  // Photos (Fighting Illini Athletics, Populous / Reifsteck Reid renderings): a big box of grey metal panels with
  // staggered joints under a low barrel roof running east-west, a band of blue glass clerestory under the eaves of
  // the long sides, a one-storey red-brick entrance block on the north side with a glass entry under a canopy, and
  // the name in brushed-silver letters on the panels.
  safe('Atkins', () => {
    if (!fp('w1127856717')) return;
    const [x0, x1, z0, z1] = [-340.9, -292.1, 1098.05, 1146.9], R = H.rectFrames(x0, x1, z0, z1);
    const GRY = '#a3a9ae', JN = '#8b9197', BLU = '#4f8f98', EAVE = 11.4, RISE = 6.2, CL0 = 8.6, hw = (z1 - z0) / 2, RAD = (hw * hw + RISE * RISE) / (2 * RISE), zc = (z0 + z1) / 2;
    const yArc = (z) => EAVE + Math.sqrt(Math.max(0, RAD * RAD - (z - zc) ** 2)) - (RAD - RISE);
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = R[k], longF = k === 'N' || k === 'S';
      H.fq(TR, GRY, F, 0, L, 0, EAVE, 0); H.fbx(TR, '#bdb6aa', F, -0.05, L + 0.05, 0, 0.45, -0.08, 0);
      for (let y = 1.6; y < (longF ? CL0 - 0.2 : EAVE); y += 1.6) H.fq(MT, JN, F, 0, L, y - 0.025, y + 0.025, -0.01);
      for (let r = 0, y = 0.45; y < (longF ? CL0 - 0.2 : EAVE) - 0.2; r++, y += 1.6) for (let u = (r % 2) * 1.5 + 3; u < L - 0.5; u += 3) H.fq(MT, JN, F, u - 0.02, u + 0.02, y, Math.min(y + 1.6, longF ? CL0 - 0.2 : EAVE), -0.01);
      if (longF) {
        H.fq(GL, BLU, F, 0.4, L - 0.4, CL0, EAVE - 0.25, -0.02);
        for (let u = 0.4; u <= L - 0.39; u += 1.6) H.fq(MT, '#dfe2e4', F, u - 0.05, u + 0.05, CL0, EAVE - 0.25, -0.04);
        H.fq(MT, '#dfe2e4', F, 0.4, L - 0.4, (CL0 + EAVE) / 2 - 0.04, (CL0 + EAVE) / 2 + 0.04, -0.04);
        H.slab(TR, '#e1e3e4', F, 0.3, L - 0.3, CL0 - 0.25, CL0, -0.15, 0);
      } else {
        const pts = [[0, EAVE]]; for (let i = 1; i < 12; i++) { const u = L * i / 12; pts.push([u, yArc(k === 'E' ? z1 - u : z0 + u)]); } pts.push([L, EAVE]);
        fpoly(TR, GRY, F, pts, 0);
        for (let i = 0; i < pts.length - 1; i++) Q.strip(TR, '#e8eaeb', F.P(pts[i][0], pts[i][1] + 0.1, -0.05), F.P(pts[i + 1][0], pts[i + 1][1] + 0.1, -0.05), 0.35, F.n, 0.02);
      for (let i = 0; i < pts.length - 1; i++) Q.strip(TR, '#e8eaeb', F.P(pts[i][0], pts[i][1] + 0.1, -0.05), F.P(pts[i + 1][0], pts[i + 1][1] + 0.1, -0.05), 0.35, F.n.map(v => -v), 0.02);
      }
    }
    // the barrel roof, its seams and eave fascias
    const segs = 12, zs = []; for (let i = 0; i <= segs; i++) zs.push(z0 - 0.5 + (z1 - z0 + 1) * i / segs);
    for (let i = 0; i < segs; i++) {
      const za = zs[i], zb = zs[i + 1], ya = yArc(Math.min(z1, Math.max(z0, za))) - (za < z0 ? 0.08 : 0), yb = yArc(Math.min(z1, Math.max(z0, zb))) - (zb > z1 ? 0.08 : 0), nz = (ya - yb) / (zb - za);
      H.sheet(RF, '#d4d8da', [x0 - 0.5, ya + 0.05, za], [x1 + 0.5, ya + 0.05, za], [x1 + 0.5, yb + 0.05, zb], [x0 - 0.5, yb + 0.05, zb], [0, 1, nz], 0.03);
      for (let x = x0 + 1.5; x < x1; x += 2.4) H.quad(MT, '#c2c7ca', [x - 0.05, ya + 0.08, za], [x + 0.05, ya + 0.08, za], [x + 0.05, yb + 0.08, zb], [x - 0.05, yb + 0.08, zb], [0, 1, nz]);
    }
    for (const z of [z0 - 0.5, z1 + 0.5]) H.bx(TR, '#e1e3e4', x0 - 0.55, x1 + 0.55, EAVE - 0.3, EAVE + 0.05, z - 0.12, z + 0.12);
    // the north entrance block
    const [FN] = R.N, u = uOf(FN, -316.4, 1098), BRK = '#8c3f2d';
    // two brick wings either side of an open entry court, a dark canopy across it, the glass doors in the wall behind
    for (const [a, b] of [[u - 7, u - 2.6], [u + 2.6, u + 7]]) {
      H.fbx(BR, BRK, FN, a, b, 0, 4.6, -3.2, 0); H.fbx(TR, '#d6cdb8', FN, a - 0.1, b + 0.1, 4.6, 4.9, -3.3, 0);
      Q.win(FN, (a + b) / 2, 1.0, 1.6, 2.6, { frame: '#2d3236', glass: '#2f3e48', mull: 1, tr: [0.7], sill: '#d6cdb8', dep: -3.2 });
      collideF(FN, a, b, -3.2, 0, 4.9);
    }
    H.fq(BR, BRK, FN, u - 2.6, u + 2.6, 3.6, 4.6, -0.01);
    H.fq(GL, C.glassT, FN, u - 2.2, u + 2.2, 0, 3.2, -0.03); H.sash(MT, '#2d3236', FN, { u0: u - 2.2, u1: u + 2.2, y0: 0, y1: 3.2 }, -0.05, 0.09, [u - 1.1, u + 1.1], [2.5], 0.06);
    H.door(FN, u, -0.12, { w: 2.1, h: 2.46, leaf: 2.36, flat: 0.4, pull: 'bar', frame: '#2d3236', glass: C.glassT });
    H.slab(MT, '#2d3236', FN, u - 2.6, u + 2.6, 3.6, 3.95, -4.6, 0); H.hq(TR, '#cfd2d4', FN, u - 2.6, u + 2.6, 3.6, -4.6, 0, -1);
    H.hq(TR, C.conc, FN, u - 2.6, u + 2.6, 0.04, -4.6, 0, 1);
    Q.text(MT, '#e6e9eb', FN, 'SUSAN AND CLINT ATKINS', u - 15.5, 7.0, 0.55, -0.04, 0.05);
    Q.text(MT, '#e6e9eb', FN, 'BASEBALL TRAINING CENTER', u - 15.5, 6.1, 0.42, -0.04, 0.05);
    const pd = FN.P(u, 0, -4.6); Q.walkAB([pd[0], pd[2]], [pd[0], pd[2] - 7], 5.0);
    Q.shrubRow(FN, 1.5, u - 8.5, 1.0, 1.7, 0.8); Q.shrubRow(FN, u + 8.5, 47, 1.0, 1.7, 0.8);
  });
  yield;

  // ================================================================ ILLINOIS FIELD: grandstand, press box, team building
  // Photos (Fighting Illini Athletics): rows of aluminium bleacher benches on stepped concrete wrapping behind home
  // plate, chairback seats in the middle sections, a navy padded wall at the front, a black rail at the back; the press
  // box on steel legs behind the plate with a ribbon of glass toward the field and the name on its fascia.
  safe('IllinoisField', () => {
    const ring = fp('w856838413');
    if (ring) standsOn(ring, (e) => e.i >= 4 && e.i <= 11, { aluOf: (e) => (e.i === 7 || e.i === 8 || e.i === 9 ? '#3a64a8' : '#c9cdd0'), max: 14 });
    const pb = fp('w856838412');
    if (pb) {
      const Y0 = 4.4, Y1 = 8.6, W = '#d9d5cc';
      for (const e of H.ringFrames(pb)) {
        const { F, L } = e, field = F.n[0] > 0.3 && F.n[2] < -0.3;
        H.fq(TR, W, F, 0, L, Y0, Y1, 0);
        if (field) { H.fq(GL, '#2c3b45', F, 0.3, L - 0.3, 5.3, 7.9, -0.02); for (let u = 0.3; u <= L - 0.29; u += 1.4) H.fq(MT, '#e7e5df', F, u - 0.04, u + 0.04, 5.3, 7.9, -0.04); H.slab(TR, '#e7e5df', F, 0.2, L - 0.2, 5.1, 5.3, -0.3, 0); }
        else if (L > 8) for (let u = 2; u < L - 1; u += 3.4) Q.win(F, u, 6.0, 1.0, 1.4, { frame: '#e7e5df', glass: '#2c3b45', mull: 0, tr: [], sill: false });
        H.fbx(TR, '#1f3354', F, -0.6, L + 0.6, Y1, Y1 + 0.75, -0.6, 0);
        if (field) Q.text(MT, '#e84a27', F, 'ILLINOIS FIELD', L / 2, Y1 + 0.17, 0.42, -0.62, 0.02);
      }
      H.ext(RF, '#5f6467', kit.offset(pb, 0.55), Y1 + 0.6, Y1 + 0.78); H.ext(TR, '#bdb8ae', pb, Y0 - 0.25, Y0);
      for (const [x, z] of pb) { const cx = x + (-257.1 - x) * 0.12, cz = z + (1196.9 - z) * 0.12; H.cyl(MT, '#3a3f44', 0.16, 0.16, Y0, cx, 0, cz, 6); kit.collideCircle(cx, cz, 0.2, Y0); }
      kit.uncollideFootprint('w856838412');
    }
    // the team building at the north-west corner (no photo found: a brick block under a standing-seam hip, like the
    // field's other brick buildings)
    if (fp('w856838423')) {
      hb(-281.7, -265.5, 1075.2, 1099.7, { top: 7.4, wall: '#8a4632', floors: [[1.0, 1.9, 1.4], [4.5, 1.7, 1.4]], bay: 3.3, base: 0.6, baseC: '#bcb4a6', belt: 4.0, beltC: '#cfc6b4',
        win: { frame: '#2d3236', glass: '#2f3e48', mull: 0, tr: [], sill: '#cfc6b4' }, roof: 'hip', roofC: '#4b5866', pitch: 0.42, trim: '#e6e4de',
        doors: [{ f: 'E', z: 1087.4, style: 'glass', w: 2.2, h: 2.6, canopy: '#1f3354', cd: 1.6 }], skip: (k, u, fi, L) => k === 'E' && fi === 1 && Math.abs(u - (1099.7 - 1087.4)) < 3.2 });
      const [FE] = H.rectFrames(-281.7, -265.5, 1075.2, 1099.7).E;
      H.fq(MT, '#1f3354', FE, uOf(FE, -265.5, 1087.4) - 2.6, uOf(FE, -265.5, 1087.4) + 2.6, 5.9, 6.7, -0.03);
      Q.text(MT, '#f2f2ee', FE, 'ILLINOIS BASEBALL', uOf(FE, -265.5, 1087.4), 6.1, 0.38, -0.05, 0.02);
      Q.walkAB([-265.5, 1087.4], [-259.5, 1087.4], 2.4);
      Q.shrubRow(FE, 1.5, 9.5, 1.0, 1.8, 0.8); Q.shrubRow(FE, 15.5, 23, 1.0, 1.8, 0.8);
    }
    // the playing field itself: diamond, wall, fences, netting, dugouts, foul poles, lights, scoreboard
    diamondGround = drawDiamond(kit, H, Q);
  });
  yield;

  // ================================================================ DEMIRJIAN PARK: soccer stadium building, stands, track grandstand, scoreboard
  // Photos (Fighting Illini Athletics, the architects' aerials): a long spine under the stands with orange-brown brick
  // towers at either end, a glass press and suite level on top, a thin flat canopy floating over it on slim posts;
  // aluminium stands face the soccer pitch to the east and, back to back, the track to the west; a black scoreboard
  // with an orange "Illinois" header at the east end of the pitch.
  safe('Demirjian', () => {
    const ring = fp('w934117037');
    const BRK = '#a35f3a', DK = '#2d3236';
    if (ring) {
      standsOn(ring, (e) => e.F.n[0] > 0.9 && e.L > 30, { rise: 0.38, tread: 0.85, aisle: 9.5, max: 14 });
      const ends = [[-134.7, -119.2, 1307.2, 1316], [-134.3, -119.0, 1378, 1391.5]];
      for (const [a, b, c, d] of ends) hb(a, b, c, d, { top: 11.6, wall: BRK, floors: [[1.0, 2.4, 1.5], [4.8, 2.4, 1.5], [8.4, 2.2, 1.5]], bay: 3.6, minW: 2,
        win: { frame: DK, glass: '#2f3e48', mull: 0, tr: [], sill: false }, roof: 'flat', copeC: '#c9c1b0', parapet: 0.5 });
      hb(-126.7, -119.2, 1304.8, 1307.2, { top: 13.0, wall: BRK, floors: [], roof: 'flat', copeC: '#c9c1b0', hide: 'S' });
      { const [F, L] = H.rectFrames(-126.7, -119.2, 1304.8, 1307.2).N; H.fq(GL, '#33444f', F, 1.2, L - 1.2, 0.4, 12.2, -0.03); for (let y = 3.6; y < 12; y += 3.6) H.fq(MT, DK, F, 1.2, L - 1.2, y - 0.05, y + 0.05, -0.05); }
      H.bx(BR, BRK, -134.7, -119.2, 0, 6.2, 1316, 1378); H.ext(RF, '#6a6d70', H.rr(-134.6, -119.3, 1316.1, 1377.9), 6.2, 6.3);
      // the press and suite level
      const [px0, px1, pz0, pz1] = [-131.2, -121.0, 1326, 1368];
      for (const k of ['N', 'S', 'E', 'W']) {
        const [F, L] = H.rectFrames(px0, px1, pz0, pz1)[k];
        if (k === 'E' || k === 'W') { H.fq(GL, '#33444f', F, 0, L, 6.3, 9.8, 0); for (let u = 0; u <= L; u += 1.5) H.fq(MT, DK, F, u - 0.05, u + 0.05, 6.3, 9.8, -0.03); H.fq(MT, DK, F, 0, L, 7.4, 7.5, -0.03); }
        else H.fq(TR, '#cfcac0', F, 0, L, 6.3, 9.8, 0);
        H.slab(TR, '#e2e2de', F, -0.4, L + 0.4, 9.8, 10.3, -0.6, 0);
      }
      H.ext(RF, '#7a7d80', H.rr(px0, px1, pz0, pz1), 9.9, 10.25);
      // the floating canopy
      H.bx(TR, '#dcdfe0', -137.5, -111.5, 13.0, 13.45, 1322, 1372); H.bx(MT, '#4b5055', -137.6, -111.4, 12.85, 13.0, 1321.9, 1372.1);
      for (const x of [-132.2, -120.0]) for (let z = 1326; z <= 1368; z += 10.5) { H.cyl(MT, '#e6e7e8', 0.16, 0.16, 12.85, x, 0, z, 6); kit.collideCircle(x, z, 0.2, 12.9); }
      Q.text(MT, '#e84a27', H.rectFrames(-137.6, -111.4, 1321.9, 1372.1).E[0], 'DEMIRJIAN PARK', 25.1, 13.02, 0.36, 0.09, 0.03);
    }
    const tg = fp('w1164985606');
    if (tg) standsOn(tg, (e) => e.F.n[0] < -0.9, { rise: 0.38, tread: 0.85, aisle: 10, minL: 5 });
    // the scoreboard
    if (fp('w1164985613')) {
      const [F, L] = H.rectFrames(-18.1, -16.6, 1342.1, 1351.2).W;
      for (const u of [1.6, L - 1.6]) { H.fbx(MT, '#1c1e20', F, u - 0.3, u + 0.3, 0, 4.4, 0.45, 1.05); const p = F.P(u, 0, 0.75); kit.collideBox(p[0], p[2], 0.6, 0.6, 0, 4.4); }
      H.fbx(MT, '#151719', F, -0.4, L + 0.4, 4.2, 8.7, 0.1, 1.4);
      H.fq(MT, '#262b30', F, 0.0, L, 4.5, 8.0, 0.08);
      H.fbx(MT, '#e84a27', F, -0.5, L + 0.5, 8.7, 9.7, 0.05, 1.45);
      Q.text(MT, '#ffffff', F, 'ILLINOIS', L / 2, 8.93, 0.55, 0.04, 0.02);
      Q.text(MT, '#f2b33d', F, 'ILLINOIS', L * 0.27, 7.2, 0.3, 0.07, 0.01); Q.text(MT, '#f2b33d', F, 'VISITOR', L * 0.73, 7.2, 0.3, 0.07, 0.01);
      Q.text(MT, '#f6d24a', F, '2', L * 0.27, 5.1, 1.4, 0.07, 0.01); Q.text(MT, '#f6d24a', F, '1', L * 0.73, 5.1, 1.4, 0.07, 0.01);
      Q.text(MT, '#d9dde0', F, '72 00', L / 2, 6.1, 0.42, 0.07, 0.01);
      kit.uncollideFootprint('w1164985613');
    }
  });
  // ================================================================ URBANA HOUSES (no photos found: typical of their streets)
  // Six houses and small apartment blocks between Pennsylvania, Vermont and Delaware Avenues: a two-storey brick
  // walk-up, sided houses with front gables and porches, a white farmhouse with a side wing, a brick house with a
  // glassed-in front porch, a hipped foursquare. Varied siding, trim and roofs; each with its walk, shrubs and a tree.
  const HW = { frame: '#f3f1ea', mull: 0, tr: [0.5], sill: '#e9e6dd' };
  function frontWalk(F, u, from, len, w = 1.4) { const a = F.P(u, 0, -from), b = F.P(u, 0, -from - len); Q.walkAB([a[0], a[2]], [b[0], b[2]], w); }
  safe('Houses', () => {
    // 1. a two-storey brick walk-up on Delaware Avenue (faces north)
    if (fp('w904620170')) {
      const r = [705.6, 738.7, 938.4, 951.0];
      hb(...r, { top: 6.5, wall: '#9b5b40', floors: [[1.0, 1.55, 1.15], [3.95, 1.55, 1.15]], bay: 2.55, base: 0.55, baseC: '#b5ad9f', belt: 3.55, beltC: '#c9bfae',
        win: { ...HW, frame: '#ece8de', head: '#c9bfae' }, roof: 'hip', roofC: '#4e4b48', pitch: 0.32, trim: '#e8e5dd', cornice: '#e8e5dd',
        doors: [{ f: 'N', x: 714.5, style: 'classic', w: 1.1, fan: false, c: '#3d4f63' }, { f: 'N', x: 729.8, style: 'classic', w: 1.1, fan: false, c: '#3d4f63' }],
        chim: [[722, 946, 9.2, 1.0, 0.8]] });
      const [F] = H.rectFrames(...r).N;
      for (const x of [714.5, 729.8]) { const u = uOf(F, x, 938.4); H.slab(MT, '#3a3f44', F, u - 1.1, u + 1.1, 2.85, 3.0, -1.1, 0); frontWalk(F, u, 1.2, 5.5); }
      Q.shrubRow(F, 1.5, uOf(F, 731.8, 0), 1.0, 2.4, 0.8); Q.shrubRow(F, uOf(F, 727.8, 0), uOf(F, 716.5, 0), 1.0, 2.2, 0.8); Q.shrubRow(F, uOf(F, 712.5, 0), 31.5, 1.0, 2.4, 0.8);
      kit.tree(703, 0, 934, 8, 'maple'); kit.tree(741, 0, 934, 7.5, 'locust');
    }
    // 2. a blue-grey sided house with a front-gabled wing and a porch (faces north)
    if (fp('w904620157')) {
      const SD = '#a2b5c2', LP = '#8fa2b0', TRM = '#f4f2ec';
      hb(744.3, 763.8, 940.4, 950.8, { top: 5.7, wall: SD, siding: LP, floors: [[1.0, 1.5, 1.0], [3.7, 1.35, 1.0]], bay: 2.6, base: 0.5, baseC: '#a49c90', win: { ...HW, shut: '#2f3b4a' },
        roof: 'gx', roofC: '#4f5257', pitch: 0.7, trim: TRM, corners: TRM, noEnd: 1, hide: 'E', dorm: { only: 'N', step: 4.0, margin: 3.0, w: 1.3, h: 1.1 },
        doors: [{ f: 'N', x: 755.0, style: 'classic', w: 1.0, fan: false, c: '#7a2a24', y0: 0.5, steps: false }] });
      hb(763.8, 772.6, 937.9, 953.4, { top: 5.9, wall: SD, siding: LP, floors: [[1.0, 1.5, 1.0], [3.7, 1.35, 1.0]], bay: 2.5, base: 0.5, baseC: '#a49c90', win: { ...HW, shut: '#2f3b4a' },
        roof: 'gz', roofC: '#4f5257', pitch: 0.95, trim: TRM, corners: TRM, chim: [[770.5, 948, 10.4, 1.0, 0.8]] });
      { const [F, L] = H.rectFrames(763.8, 772.6, 937.9, 953.4).N; Q.win(F, L / 2, 6.6, 1.0, 1.0, { ...HW, tr: [] }); }
      hb(744.3, 754.0, 950.8, 954.8, { top: 3.2, wall: SD, siding: LP, floors: [[1.0, 1.4, 1.0]], bay: 2.4, base: 0.5, baseC: '#a49c90', win: HW, roof: 'flat', parapet: 0.25, copeC: TRM, hide: 'N' });
      const [F] = H.rectFrames(744.3, 763.8, 940.4, 950.8).N;
      Q.porch(F, uOf(F, 762.0, 0), uOf(F, 747.5, 0), 2.3, { posts: 5, roof: '#4f5257', step: uOf(F, 755, 0), deckC: '#9a9286' });
      frontWalk(F, uOf(F, 755, 0), 3.0, 5.0);
      Q.shrubRow(F, uOf(F, 747, 0) + 0.8, 19, 0.9, 1.6, 0.7, [0.8, 1.0, 0.75]);
      kit.tree(742, 0, 935, 8.5, 'oak');
    }
    // 3. a yellow-sided foursquare duplex with a full front porch and a one-storey side wing (faces north)
    if (fp('w904620194')) {
      const SD = '#e5cf8e', LP = '#cfb977', TRM = '#ffffff';
      hb(982.5, 1001.0, 938.4, 952.8, { top: 6.1, wall: SD, siding: LP, floors: [[1.05, 1.55, 1.05], [3.95, 1.45, 1.05]], bay: 2.7, base: 0.6, baseC: '#a8a092', win: HW, corners: TRM,
        roof: 'hip', roofC: '#5b4a42', pitch: 0.55, trim: TRM, dorm: { only: 'N', step: 5, margin: 7.2, w: 2.0, h: 1.0 },
        doors: [{ f: 'N', x: 989.0, style: 'classic', w: 1.0, fan: false, c: '#2f4a3a', y0: 0.6, steps: false }, { f: 'N', x: 994.6, style: 'classic', w: 1.0, fan: false, c: '#2f4a3a', y0: 0.6, steps: false }],
        chim: [[996, 946, 10.6, 1.0, 0.8]] });
      hb(978.4, 982.5, 938.4, 949.2, { top: 3.4, wall: SD, siding: LP, floors: [[1.0, 1.45, 1.0]], bay: 2.3, base: 0.6, baseC: '#a8a092', win: HW, corners: TRM, hide: 'E',
        roof: 'hip', roofC: '#5b4a42', pitch: 0.45, trim: TRM });
      const [F, L] = H.rectFrames(982.5, 1001.0, 938.4, 952.8).N;
      Q.porch(F, 0.3, L - 0.3, 2.5, { posts: 6, deck: 0.6, roof: '#5b4a42', step: uOf(F, 991.8, 0), round: 0.13 });
      frontWalk(F, uOf(F, 991.8, 0), 3.2, 4.5, 1.8);
      Q.shrubRow(H.rectFrames(978.4, 982.5, 938.4, 949.2).N[0], 0.8, 3.4, 0.9, 1.3, 0.7);
      kit.tree(1004, 0, 934, 8, 'maple'); kit.tree(976, 0, 955, 7, 'orn');
    }
    // 4. a white farmhouse facing Delaware Avenue (south): a front-gabled block, a side wing, a back ell
    if (fp('w904620324')) {
      const WT = '#f1efe8', LP = '#d8d5cc', TRM = '#ffffff';
      hb(877.3, 884.3, 878.0, 902.4, { top: 5.8, wall: WT, siding: LP, floors: [[1.0, 1.5, 0.95], [3.7, 1.4, 0.95]], bay: 2.4, base: 0.5, baseC: '#9f988c', win: { ...HW, shut: '#26302a' }, corners: TRM,
        roof: 'gz', roofC: '#3f4447', pitch: 1.0, trim: TRM, doors: [{ f: 'S', x: 880.8, style: 'classic', w: 1.0, fan: false, c: '#24302a', y0: 0.5, steps: false }], chim: [[880.8, 886, 10.6, 0.9, 0.8]] });
      { const [F, L] = H.rectFrames(877.3, 884.3, 878.0, 902.4).S; Q.win(F, L / 2, 6.5, 0.9, 1.1, { ...HW, tr: [] }); }
      hb(867.4, 877.3, 883.5, 893.0, { top: 4.6, wall: WT, siding: LP, floors: [[1.0, 1.45, 0.95], [3.4, 0.9, 0.8]], bay: 2.4, base: 0.5, baseC: '#9f988c', win: HW, corners: TRM, hide: 'E',
        roof: 'gx', roofC: '#3f4447', pitch: 0.8, trim: TRM, noEnd: 1 });
      hb(867.4, 874.05, 893.0, 900.0, { top: 3.2, wall: WT, siding: LP, floors: [[1.0, 1.4, 0.95]], bay: 2.3, base: 0.5, baseC: '#9f988c', win: HW, corners: TRM, hide: 'N', roof: 'gx', roofC: '#3f4447', pitch: 0.5, trim: TRM });
      const [F, L] = H.rectFrames(877.3, 884.3, 878.0, 902.4).S;
      Q.porch(F, 0.2, L - 0.2, 2.2, { posts: 3, roof: '#3f4447', step: uOf(F, 880.8, 902.4), brackets: true });
      frontWalk(F, uOf(F, 880.8, 902.4), 2.8, 5.5);
      Q.shrubRow(F, 0.6, L - 0.6, 2.9, 1.6, 0.6, [0.9, 1.05, 0.8]);
      kit.tree(888, 0, 906, 8, 'maple'); kit.tree(864, 0, 880, 7.5, 'elm');
    }
    // 5. a dark-red brick house on Pennsylvania Avenue with a glassed-in front porch (faces north)
    if (fp('w897350750')) {
      const BRK = '#7d3528', TRM = '#f2efe6';
      hb(923.3, 946.1, 765.5, 778.7, { top: 6.0, wall: BRK, floors: [[1.0, 1.6, 1.1], [3.9, 1.5, 1.1]], bay: 2.8, base: 0.6, baseC: '#bdb4a4', belt: 3.6, beltC: '#c9bfae',
        win: { ...HW, head: '#c9bfae', mull: 1, tr: [0.5] }, roof: 'gx', roofC: '#3c4043', pitch: 0.72, trim: TRM, dorm: { only: 'N', step: 4.4, margin: 3.6, w: 1.4, h: 1.2 },
        chim: [[925.5, 772, 11.2, 1.2, 0.9], [943.9, 772, 11.2, 1.2, 0.9]], skip: (k, u, fi, L) => k === 'N' && fi === 0 && u > 1.0 && u < 14.5 });
      // the sun porch: white posts and banks of windows on a brick knee wall, a flat roof with a railing
      const sr = H.rr(932.6, 946.0, 761.4, 765.5);
      for (const e of H.ringFrames(sr)) {
        const { F, L } = e, pq = F.P(L / 2, 0, -0.3); if (Q.inside(H.rr(923.3, 946.1, 765.5, 778.7), pq[0], pq[2])) continue;
        H.fq(BR, BRK, F, 0, L, 0, 1.0, 0); H.slab(TR, '#c9bfae', F, -0.05, L + 0.05, 1.0, 1.1, -0.08, 0);
        H.fq(TR, TRM, F, 0, L, 1.1, 3.2, 0);
        const n = Math.max(1, Math.round(L / 1.15)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; Q.win(F, u, 1.25, L / n - 0.3, 1.55, { frame: TRM, mull: 0, tr: [0.7], sill: false, t: 0.06 }); }
        H.slab(TR, TRM, F, -0.15, L + 0.15, 3.2, 3.45, -0.25, 0);
      }
      H.ext(RF, '#6e7173', kit.offset(sr, -0.05), 3.1, 3.4);
      { const [F, L] = H.rectFrames(932.6, 946.0, 761.4, 765.5).N; const u = uOf(F, 939.3, 761.4); H.fq(MT, '#5a2e22', F, u - 0.55, u + 0.55, 0.3, 2.6, -0.02); H.fq(GL, C.glass, F, u - 0.35, u + 0.35, 1.5, 2.4, -0.03);
        H.slab(TR, C.conc, F, u - 1.0, u + 1.0, 0, 0.3, -1.0, 0); frontWalk(F, u, 1.0, 6.0); Q.shrubRow(F, 0.8, u - 1.6, 0.9, 1.6, 0.8); Q.shrubRow(F, u + 1.6, L - 0.8, 0.9, 1.6, 0.8); }
      kit.tree(921, 0, 758, 8.5, 'maple'); kit.tree(949, 0, 758, 8, 'oak');
    }
    // 6. a grey-green sided foursquare on Vermont Avenue (faces north): hipped roof, front dormer, deep porch, back ell
    if (fp('w897350366')) {
      const SD = '#9ba78f', LP = '#88947c', TRM = '#f4f1e8';
      hb(780.8, 799.25, 850.25, 865.4, { top: 6.3, wall: SD, siding: LP, floors: [[1.05, 1.6, 1.1], [4.05, 1.5, 1.1]], bay: 2.9, base: 0.65, baseC: '#8f8679', win: { ...HW, shut: '#3b2f2a' }, corners: TRM,
        roof: 'hip', roofC: '#4a4642', pitch: 0.6, trim: TRM, dorm: { only: 'N', step: 5, margin: 8.2, w: 2.4, h: 1.2 },
        doors: [{ f: 'N', x: 790.0, style: 'classic', w: 1.1, fan: false, c: '#6b2b26', y0: 0.65, steps: false }], chim: [[783, 858, 11.4, 1.1, 0.9]] });
      hb(782.75, 791.1, 865.4, 874.2, { top: 3.4, wall: SD, siding: LP, floors: [[1.05, 1.45, 1.0]], bay: 2.5, base: 0.65, baseC: '#8f8679', win: HW, corners: TRM, hide: 'N',
        roof: 'gz', roofC: '#4a4642', pitch: 0.55, trim: TRM });
      const [F, L] = H.rectFrames(780.8, 799.25, 850.25, 865.4).N;
      Q.porch(F, 1.2, L - 1.2, 2.7, { posts: 4, deck: 0.65, roof: '#4a4642', step: uOf(F, 790.0, 0), flat: true, post: TRM });
      frontWalk(F, uOf(F, 790.0, 0), 3.4, 6.0, 1.5);
      Q.shrubRow(F, 0.5, 1.0, 0.8, 1.0, 0.8); Q.shrubRow(F, L - 1.0, L - 0.5, 0.8, 1.0, 0.8);
      kit.tree(777, 0, 846, 9, 'elm'); kit.tree(803, 0, 847, 7.5, 'orn');
    }
  });
  yield;
  // @@R11 END

  const group = yield* H.finishSteps({ roofKind: 6 });
  yield;
  if (diamondGround) group.add(diamondGround);
  const ghTris = yield* Q.finishGH(group);
  group.userData.tris = (group.userData.tris || 0) + ghTris;
  return { object: group };
}
