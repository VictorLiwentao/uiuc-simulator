// West Campustown south of Green (round 10): Greek row, churches, towers and the houses between First and Wright.
// 70 buildings, each fitted to its OSM outline and modelled from Wikimedia Commons and Street View photos where they
// were found (said so below), otherwise from the outline, the address, the age and the neighbours:
//  - Fraternity and sorority houses: big Georgian, Colonial, Tudor and French revival mansions of red, brown or buff
//    brick; white columned porticos (one storey with a railed balcony, or two storeys under a pediment), slate or
//    shingle hips and gables with dormers and chimneys, the chapter's Greek letters on the portico frieze or over the
//    door, lanterns, foundation shrubs and a walk to the sidewalk. Tudor houses get stucco and half-timber upper
//    floors and gables and a stone entry porch; French ones steep hips with round dormers.
//  - Churches: McKinley Memorial Presbyterian (Street View: red brick Gothic, slate gable, buttresses, lancets and an
//    entrance gable on Fifth); Community United Church of Christ (Commons photo: buff brick Gothic with a crenellated
//    belfry tower over a pointed-arch entrance, red tile roofs); University Baptist (Street View: a red brick temple
//    front with six white columns raised on a plinth facing Daniel); University Lutheran (Street View: mid-century
//    buff brick, a steep A-frame gable to Chalmers and a slender slotted bell tower with a cross); the Episcopal
//    Chapel of St. John the Divine (Commons photo: limestone Gothic, a great traceried window between pinnacled
//    buttress turrets, a crenellated gable and a gabled porch) and its parish hall.
//  - Cohen Center for Jewish Life (Street View: a red brick box with a curved buff stone drum and a white-framed
//    glass corner; the cafe entrance on John Street).
//  - Towers: Illini Tower (Street View: 17 storeys, 1967, a white slab with rust-orange vertical stripes and a glass
//    and orange podium), Sherman Hall (Commons photo: 13 storeys, 1966, brick with a white window grid and concrete
//    floor bands, a dark top band, a low pavilion with a deep flat canopy), The Tower at Third (Commons photo: 21
//    storeys, 1972, a ten-sided tower of ribbed weathering-steel piers and window strips over a dark lobby), VUE
//    (Street View: 7 storeys, dark brick base, grey and white panels with orange bands), Gregory Towers, 1008 S 4th,
//    and the mid-rise apartments of Chalmers, John and Daniel.
//  - Johnstowne Centre (Street View: two storeys of shops under a beige fascia and an open upper gallery), the
//    Green and John Street shop buildings, the Red Lion and the Illini Inn: storefronts at the game's shop doors.
//  - C7 and C10: University Parking Services decks (OSM: four levels): open concrete decks with spandrels, columns,
//    a shadowed interior, cars on the roof, a glazed stair tower and a blue P sign.
//  - 1920s three- and four-storey brick walk-ups with limestone trim, parapets and classic entrances (Street View,
//    903 S 4th).
// Meshes: hall-kit's five vertex-tinted buckets, one glow mesh (lanterns, lobby and deck lights), one instanced car
// mesh: 7 draw calls.
import { makeHall } from './hall-kit.js';
import { makeParts, rectsOf, pip } from './west-greek-parts.js';
import { parkedCars } from './car-kit.js';

// ---------------------------------------------------------------- the buildings
// street keys say which street the front faces (from the address); letters go on the portico or over the door
const MANSIONS = [
  // id, letters, style, street, extra
  ['w899342489', 'ΖΒΤ', 'georgian', 'fourth', { portico: 'tall', cols: 4 }],
  ['w899342487', 'ΦΚΨ', 'tudor', 'fourth', {}],
  ['w618400574', 'ΑΔΦ', 'french', 'daniel', { brick: '#bfa883' }],
  ['w229696052', 'ΦΚΣ', 'georgian', 'chalmers', { brick: '#6b3428', portico: 'balcony' }],
  ['w899342485', 'ΦΔΘ', 'colonial', 'chalmers', { cols: 6 }],
  ['w562939991', 'ΔΔΔ', 'georgian', 'chalmers', { portico: 'tall', cols: 4, roofType: 'hip' }],
  ['w138484242', 'ΚΑΘ', 'tudor', 'daniel', { brick: '#8a4b36' }],
  ['w562917803', 'ΣΧ', 'georgian', 'john', { portico: 'tall', cols: 6, roofType: 'hip' }],
  ['w562604465', 'ΔΤΔ', 'tudor', 'john', { brick: '#6e3a2a' }],
  ['w138484256', 'ΧΩ', 'colonial', 'wright', { cols: 4, brick: '#9a5640' }],
  ['w276040836', 'ΑΕΦ', 'georgian', 'third', { brick: '#c2a57c', portico: 'balcony', roofType: 'hip' }],
  ['w562940013', 'ΠΒΦ', 'georgian', 'wright', { portico: 'tall', cols: 4 }],
  ['w562607690', 'ΑΦ', 'french', 'armory', { brick: '#d2c3a6' }],
  ['w562541855', 'ΘΧ', 'georgian', 'john', { brick: '#7a4030', portico: 'balcony' }],
  ['w275079814', 'ΨΥ', 'tudor', 'armory', {}],
  ['w276151620', 'ΦΚΤ', 'georgian', 'gregory', { portico: 'balcony', roofType: 'hip' }],
  ['w899342481', 'ΣΦΕ', 'georgian', 'fourth', { portico: 'tall', cols: 4, brick: '#8e4a35' }],
  ['w275264651', 'ΣΚ', 'colonial', 'john', { cols: 4, floors: 3 }],
  ['w513646863', 'ΣΑΜ', 'tudor', 'armory', { floors: 2 }],
  ['w274712213', 'ΠΚΦ', 'georgian', 'gregory', { floors: 2, portico: 'balcony' }],
  ['w562372326', 'ΔΚΕ', 'georgian', 'armory', { floors: 2, portico: 'tall', cols: 4, brick: '#6e3529' }],
  ['w533301382', 'ΦΚΘ', 'tudor', 'third', { floors: 2 }],
  ['w899342483', 'ACACIA', 'georgian', 'armory', { floors: 2, portico: 'tall', cols: 2 }],
  ['w275264649', 'EVANS SCHOLARS', 'georgian', 'third', { portico: 'tall', cols: 4, brick: '#7b4434', lw: 1 }],
  ['w899342491', '', 'georgian', 'daniel', { portico: 'balcony', brick: '#844634' }],
  ['w899342492', '', 'colonial', 'daniel', { cols: 4, brick: '#a0644a' }],
  ['r12334906', '', 'georgian', 'chalmers', { portico: 'tall', cols: 4, roofType: 'hip', brick: '#7c3b2d' }],
  ['w618395459', '', 'georgian', 'sixth', { floors: 2, portico: 'none', roofType: 'hip', brick: '#83442f', dormers: false }],
];
const WALKUPS = [
  // id, street, floors, extra
  ['w275865023', 'chalmers', 3, { brick: '#7e3d2e' }],                    // Illini Manor
  ['w245487810', 'sixth', 3, { brick: '#874530', georgian: true }],         // The Georgian
  ['w245375015', 'chalmers', 3, { brick: '#93533b' }],
  ['w245375019', 'armory', 3, { brick: '#7a3a2b' }],
  ['w245375020', 'armory', 3, { brick: '#8a5a3e' }],
  ['w245375045', 'third', 3, { brick: '#6e3628' }],
  ['w245487811', 'third', 3, { brick: '#9a6044' }],
  ['w562917812', 'john', 3, { brick: '#7d4434' }],
  ['w899342493', 'daniel', 3, { brick: '#8b4a35' }],
  ['w899342494', 'daniel', 3, { brick: '#6f3a2c' }],
  ['w574276959', 'armory', 3, { brick: '#82402f' }],
  ['w556585152', 'green', 3, { brick: '#7a4532' }],
  ['w245375017', 'green', 4, { brick: '#8c4a33', shopDoors: true }],
];
const MODERNS = [
  // id, street, floors, extra
  ['w1152308962', 'john', 7, { base: 2, brick: '#3d3533', panel: '#8e9296', panel2: '#e8e8e4', accent: '#d8642c', lobby: true }],   // VUE
  ['w634046409', 'fourth', 5, { base: 1, brick: '#7a4636', panel: '#c9c2b4', panel2: '#5f6468', accent: '#2f3a44' }],              // 1008 S 4th
  ['w1521954309', 'chalmers', 6, { base: 1, brick: '#5a5d61', panel: '#9a9ea2', panel2: '#e4e4e0', accent: '#3b4044' }],
  ['w562917814', 'john', 5, { base: 1, brick: '#7e4a38', panel: '#d5cdbd', panel2: '#8a8f93', accent: '#9c3f2a' }],
  ['w899342486', 'chalmers', 7, { base: 2, brick: '#6c3c2f', panel: '#cfc8ba', panel2: '#4f5559', accent: '#b5562e' }],
  ['w1256182244', 'john', 6, { base: 1, brick: '#4b4140', panel: '#a8adb0', panel2: '#e6e5e0', accent: '#c46a2f' }],
  ['w245375018', 'daniel', 7, { base: 7, brick: '#86503a', sixties: true }],
  ['w245375007', 'euclid', 5, { base: 1, brick: '#8a5040', panel: '#cfc6b4', panel2: '#6a6f73', accent: '#2f3a44' }],
  ['r12329227', 'euclid', 4, { base: 4, brick: '#7c4635', sixties: true }],
  ['r12329228', 'fourth', 6, { base: 6, brick: '#9a6a4c', sixties: true }],                  // Gregory Towers
  ['w908468514', 'fourth', 4, { base: 1, brick: '#6f4032', panel: '#d9d2c3', panel2: '#7d8286', accent: '#7d2f24' }],
];
const STREETS = {
  green: { z: -325 }, john: { z: -189 }, daniel: { z: -67 }, chalmers: { zf: (x) => (x < -536 ? 88 : 58) }, armory: { z: 213 }, gregory: { z: 355 },
  wright: { x: -140 }, sixth: { x: -270 }, fifth: { x: -405 }, fourth: { x: -536 }, third: { xf: (z) => (z > 215 ? -710 : -698) }, euclid: { x: -621 },
};
const ALL = [...MANSIONS.map(m => m[0]), ...WALKUPS.map(m => m[0]), ...MODERNS.map(m => m[0]),
  'w275865024', 'w275865030', 'w207762823', 'w138484217', 'w562917800',
  'w910533657', 'w138484220', 'w562404765', 'w138484236', 'w138484201', 'w260125650', 'w207769698',
  'w430893790', 'w899342480', 'w899247177', 'w556871041', 'w562938719', 'w908468498'];

export const meta = { name: 'West Campustown houses, Greek row and churches (round 10)', osm: ALL };

export function build(kit) {
  const { THREE } = kit;
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const P = makeParts(kit, H);
  const { C, GW } = P;
  const fpOf = (id) => { const f = kit.footprint(id); return f && f.outer && f.outer.length > 2 ? f.outer : null; };
  const stats = {};
  const triCount = () => { let n = 0; for (const M of [H.BR, H.TR, H.GL, H.MT, H.RF, P.GW]) { for (const g of M.g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; for (const k in M.t) n += M.t[k].length / 9; } return n; };
  const safe = (name, fn) => { const t0 = triCount(); try { fn(); } catch (e) { console.warn('west-greek: ' + name, e); } stats[name] = Math.round(triCount() - t0); };
  const hashOf = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const carSpots = [];

  // the local axis of frame fr that points from the building to its street
  function frontDir(fr, key) {
    const S = STREETS[key];
    let wx = 0, wz = 0;
    if (S) {
      if (S.z !== undefined || S.zf) { const z = S.z ?? S.zf(fr.cx); wz = Math.sign(z - fr.cz) || 1; }
      else { const x = S.x ?? S.xf(fr.cz); wx = Math.sign(x - fr.cx) || 1; }
    } else { const ns = P.nearestStreet(fr.cx, fr.cz); wx = ns ? ns.dx : 0; wz = ns ? ns.dz : 1; }
    const lu = wx * fr.c + wz * fr.s, lv = -wx * fr.s + wz * fr.c;
    return Math.abs(lu) > Math.abs(lv) ? [Math.sign(lu), 0] : [0, Math.sign(lv)];
  }
  // a front walk from a door (map point, outward map normal) to the sidewalk or kerb, with shrubs either side
  function frontWalk(x, z, nx, nz, start = 1.2, w = 1.6) {
    const t = P.probe(x + nx * start, z + nz * start, nx, nz, 26);
    const L = Number.isFinite(t) ? t + 0.2 : 5;
    P.walkAB([x + nx * (start - 0.3), z + nz * (start - 0.3)], [x + nx * (start + L), z + nz * (start + L)], w);
    return L;
  }
  // world-space foundation shrubs along a local front edge (inside inFrame's frame fr, called outside it)
  function shrubsAlong(fr, F, u0, u1, out = 1.1, step = 2.6, h = 1.0, tint = [0.82, 0.95, 0.84], maxN = 3) {
    let n = 0;
    for (let u = u0; u <= u1 + 0.01 && n < maxN; u += step, n++) { const p = F.P(u, 0, -out); const [x, z] = fr.toW(p[0], p[2]); shrubW(x, z, h * (0.85 + P.rnd() * 0.3), h * 1.35, tint); }
  }
  let nVeg = 0; const VEG = 380;
  const shrubW = (x, z, h, w, tint) => { if (nVeg++ < VEG) kit.shrub(x, 0, z, h, w, tint); };
  const treeW = (x, z, h, kind) => { if (nVeg++ < VEG) kit.tree(x, 0, z, h, kind); };
  // is a map point clear of buildings (any record nearby) and paved ways?
  const nearRings = [];
  for (const b of kit.world.b) {
    const f = b[0]; if (typeof f[0] !== 'number') continue;
    const x = f[0] / 10, z = f[1] / 10; if (x < -800 || x > -100 || z < -380 || z > 420) continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); nearRings.push(r);
  }
  const clearAt = (x, z, pad = 2.5) => {
    for (const r of nearRings) { if (pip(x, z, r)) return false; for (const [px, pz] of r) if (Math.hypot(px - x, pz - z) < pad) return false; }
    return P.onWay(x, z) < 0 && P.onWay(x + pad, z) < 0 && P.onWay(x - pad, z) < 0 && P.onWay(x, z + pad) < 0 && P.onWay(x, z - pad) < 0;
  };
  // the yard in front of a building: walk, shrubs, maybe a tree
  function yard(fr, fe, du, halfW, o = {}) {
    const F = fe.F, pd = F.P(du, 0, 0), [dx, dz] = fr.toW(pd[0], pd[2]), [nx, nz] = fr.dirW(F.n[0], F.n[2]);
    const L = o.noWalk ? 0 : frontWalk(dx, dz, nx, nz, o.start ?? 1.2, o.walkW ?? 1.6);
    const gap = halfW + 0.9;
    if (o.shrubs !== false) {
      shrubsAlong(fr, F, Math.max(1.0, du - gap - 7.0), du - gap, 1.1, 2.4, o.sh ?? 1.0, o.tint, 3);
      shrubsAlong(fr, F, du + gap, Math.min(fe.L - 1.0, du + gap + 7.0), 1.1, 2.4, o.sh ?? 1.0, o.tint, 3);
    }
    // a yard tree when the setback is deep enough
    if (o.tree !== false && L > 6.5) {
      for (const s of [-1, 1]) {
        const uu = du + s * Math.min(fe.L * 0.33, 8), q = F.P(uu, 0, -Math.min(L * 0.55, 8)), [tx, tz] = fr.toW(q[0], q[2]);
        if (clearAt(tx, tz, 3.0)) { treeW(tx, tz, 8 + P.rnd() * 4, ['maple', 'oak', 'elm', 'orn'][Math.floor(P.rnd() * 4)]); break; }
      }
    }
  }

  // ================================================================ Greek houses
  const STY = {
    georgian: { brick: C.brickR, trim: C.lime, roof: C.slate, pitch: 0.62, roofType: 'gable' },
    colonial: { brick: C.brick, trim: C.lime, roof: C.slateD, pitch: 0.55, roofType: 'hip' },
    tudor: { brick: '#7a4532', trim: C.stucco, roof: C.shingle, pitch: 1.0, roofType: 'gable' },
    french: { brick: C.buff, trim: C.lime, roof: C.slateD, pitch: 1.1, roofType: 'hip' },
  };
  function mansion([id, letters, style, street, o]) {
    const ringW = fpOf(id); if (!ringW) return;
    const st = STY[style], fr = P.frameOf(ringW), ring = fr.ring, seed = hashOf(id) % 1000;
    const nF = o.floors ?? 3, fh = 3.35, top = nF * fh + 0.25, floors = []; for (let i = 0; i < nF; i++) floors.push(i * fh);
    const [fnx, fnz] = frontDir(fr, street), fe = P.frontEdge(ring, fnx, fnz, 5);
    const du = fe ? fe.L / 2 : 0, door = fe ? fe.F.P(du, 0, 0) : null;
    const brick = o.brick || st.brick, roofC = o.roof || st.roof, pitch = o.pitch ?? st.pitch, roofType = o.roofType || st.roofType;
    const R = rectsOf(ring);
    const tudor = style === 'tudor', french = style === 'french';
    // a deep block keeps a believable roof: cap the rise rather than build a 10 m gable
    const pf = hw => Math.min(pitch, (tudor ? 6.2 : french ? 5.8 : 5.0) / Math.max(hw, 1));
    const pType = o.portico || (style === 'colonial' ? 'tall' : style === 'georgian' ? 'balcony' : 'none');
    let pw = 0;
    P.inFrame(fr, () => {
      P.lean(ring, {
        floors, top, base: tudor ? 0.01 : 0.75, gSill: 0.95, brick, heads: !tudor, muntins: !tudor, stoneTop: tudor ? fh : undefined,
        ww: tudor ? 1.5 : 1.1, gw: 1.0, bay: o.bay ?? (tudor ? 3.0 : 3.2), sill: 0.85, head: 0.6, pairEvery: tudor ? 2 : 0,
        trim: st.trim, frame: tudor ? '#e9e2d0' : C.white, sillC: tudor ? '#cfc4ad' : C.lime, doorC: tudor ? '#4a2f22' : (seed % 3 === 0 ? C.black : C.green),
        shutters: style === 'colonial' || (style === 'georgian' && seed % 3 === 1) ? (seed % 2 ? '#1f2a24' : '#22252a') : null,
        doors: door ? [[door[0], door[2]]] : [], detail: (F, e) => (fe && F === fe.F) || P.streetFacing(F, e),
      });
      if (!tudor) P.band(TR, C.lime, ring, fh - 0.14, fh + 0.1, 0.05);
      // cornice: a white frieze and a projecting crown under the eaves
      P.band(TR, tudor ? '#d8ceb8' : C.white, ring, top - 0.5, top - 0.1, 0.08);
      P.band(TR, tudor ? '#d8ceb8' : C.white, ring, top - 0.1, top + 0.06, 0.3);
      H.ext(RF, '#55595c', kit.offset(ring, -0.2), top - 0.5, top + 0.02);
      // Tudor: timber posts at the bay joints of the stucco upper floors, rails at the floor line and under the eaves
      if (tudor) for (const e of H.ringFrames(ring)) {
        const { F, L } = e, n = Math.floor((L - 1.2) / 3.0); if (n < 1) continue;
        const s = (L - 0.4) / n;
        for (let k = 0; k <= n; k++) { const u = 0.2 + s * k; if (door && Math.abs(F.P(u, 0, 0)[0] - door[0]) + Math.abs(F.P(u, 0, 0)[2] - door[2]) < 1.0) continue; P.strip(MT, C.timber, F.P(u, fh, -0.02), F.P(u, top - 0.5, -0.02), 0.2, F.n, 0.01); }
        P.strip(MT, C.timber, F.P(0, fh + 0.05, -0.02), F.P(L, fh + 0.05, -0.02), 0.26, F.n, 0.01);
        P.strip(MT, C.timber, F.P(0, top - 0.6, -0.02), F.P(L, top - 0.6, -0.02), 0.2, F.n, 0.01);
      }
      // roofs, one per rectangle of the outline
      for (let i = 0; i < R.length; i++) {
        const [x0, x1, z0, z1] = R[i], w = x1 - x0, d = z1 - z0, alongX = w >= d, hw = Math.min(w, d) / 2, pr = pf(hw);
        if (roofType === 'hip' || Math.min(w, d) < 3.5) H.hip(RF, roofC, x0, x1, z0, z1, top, (hw + 0.45) * pr, 0.45, tudor ? '#d8ceb8' : C.white, C.whiteS);
        else {
          const yt = P.gableRoof(x0, x1, z0, z1, top, pr, alongX, { roof: roofC, endM: tudor ? TR : BR, endC: tudor ? C.stucco : brick, fasc: tudor ? '#d8ceb8' : C.white, noEnds: true });
          // the gable ends that stand clear of the rest of the house
          const ends = alongX ? [[x0, -1], [x1, 1]] : [[z0, -1], [z1, 1]];
          for (const [p, s] of ends) {
            const mx = alongX ? p + s * 0.6 : (x0 + x1) / 2, mz = alongX ? (z0 + z1) / 2 : p + s * 0.6;
            if (pip(mx, mz, ring)) continue;
            const Fr = H.rectFrames(x0, x1, z0, z1)[alongX ? (s < 0 ? 'W' : 'E') : (s < 0 ? 'N' : 'S')], F = Fr[0], L = Fr[1];
            H.tri(tudor ? TR : BR, tudor ? C.stucco : brick, F.P(0, top, 0), F.P(L, top, 0), F.P(L / 2, yt, 0), F.n);
            if (tudor) P.timberGable(F, 0, L, top, yt, -0.03);
            else if (L > 6) { P.disc(TR, C.white, F, L / 2, top + (yt - top) * 0.42, 0.55, -0.02, 10); P.disc(GL, C.glass, F, L / 2, top + (yt - top) * 0.42, 0.42, -0.03, 10); }
            if (i === 0 && !tudor) P.chimney(F.P(L / 2, 0, 0.7)[0], F.P(L / 2, 0, 0.7)[2], top - 0.4, yt + 1.0, 1.6, 0.9, brick);
          }
        }
      }
      // dormers and chimneys on the main block
      const [x0, x1, z0, z1] = R[0] || [0, 0, 0, 0], w0 = x1 - x0, d0 = z1 - z0, al0 = w0 >= d0, hw0 = Math.min(w0, d0) / 2, p0 = pf(hw0);
      const isHip = roofType === 'hip' || Math.min(w0, d0) < 3.5, eaveY = isHip ? top + 0.45 * p0 : top;
      if (o.dormers !== false && R[0] && hw0 > 4) {
        P.dormers(x0, x1, z0, z1, eaveY, p0, al0, { margin: isHip ? hw0 + 1.0 : 2.4, step: 3.2, round: french, w: 1.4, h: 1.4, slate: roofC, white: tudor ? '#e9e2d0' : C.white });
      }
      if (isHip && R[0]) {
        const yt = top + (hw0 + 0.45) * p0;
        if (al0) { for (const x of [x0 + hw0 * 0.9, x1 - hw0 * 0.9]) P.chimney(x, (z0 + z1) / 2 + (seed % 2 ? 1.2 : -1.2), top - 0.4, yt + 0.9, 1.4, 0.9, brick); }
        else { for (const z of [z0 + hw0 * 0.9, z1 - hw0 * 0.9]) P.chimney((x0 + x1) / 2 + (seed % 2 ? 1.2 : -1.2), z, top - 0.4, yt + 0.9, 1.4, 0.9, brick); }
      }
      if (tudor && R[0]) { const yt = top + hw0 * p0; P.chimney(al0 ? x0 + 2.2 : (x0 + x1) / 2 + hw0 * 0.5, al0 ? (z0 + z1) / 2 + hw0 * 0.5 : z0 + 2.2, top - 0.4, yt + 1.2, 1.2, 1.0, '#6a3a2a'); }
      // the entrance
      if (fe) {
        const F = fe.F;
        if (pType === 'tall' || pType === 'balcony') {
          const cols = o.cols ?? 4, tall = pType === 'tall';
          pw = Math.min(fe.L < 9 ? fe.L - 1.0 : fe.L - 3, tall ? (cols >= 6 ? 9.5 : cols === 2 ? 3.6 : 6.4) : 4.6);
          P.portico(F, du, { w: pw, d: tall ? 2.8 : 2.4, yb: tall ? top - 1.05 : 3.7, cols: tall ? cols : 4, letters, balcony: !tall, ent: tall ? 0.95 : 0.8, pp: 0.34, roof: roofC, lc: o.lc || (seed % 2 ? C.navy : C.gold) });
          if (!tall && letters) P.text(MT, o.lc || C.gold, F, letters, du, top - 1.25, 0.62, -0.04, 0.05);
        } else if (tudor) {
          pw = 3.4;
          entryPorch(F, du, { w: 3.4, d: 2.2, eave: 3.0, stone: '#c9bb9c', roof: roofC });
          if (letters) P.text(MT, C.timber, F, letters, du, fh + 0.85, 0.7, -0.04, 0.05);
          if (R[0]) P.pediment(F, du, Math.min(6.4, fe.L - 2), top + 0.02, pitch, 1.0, { tym: C.stucco, tymM: TR, roof: roofC, timber: true });
        } else {
          pw = 3.6;
          if (letters) P.text(MT, o.lc || C.navy, F, letters, du, fh + 0.75, o.lw ? 0.5 : 0.72, -0.04, 0.05);
          for (const s of [-1, 1]) { const uu = du + s * 1.25; H.fbx(MT, C.black, F, uu - 0.12, uu + 0.12, 2.3, 2.8, -0.24, 0); H.fbx(GW, '#ffe2a8', F, uu - 0.09, uu + 0.09, 2.35, 2.71, -0.25, -0.02); }
          if (french && R[0]) P.pediment(F, du, Math.min(5.0, fe.L - 2), top + 0.02, pitch, 1.15, { tym: brick, roof: roofC });
        }
      }
    });
    if (fe) yard(fr, fe, du, pw / 2 + (pType === 'none' && !tudor ? 1.6 : 0.4), { start: pType === 'tall' ? 3.9 : pType === 'balcony' ? 3.4 : tudor ? 2.4 : 1.6 });
  }
  // a stone entry porch with a pointed arch, gabled (Tudor houses)
  function entryPorch(F, u, o) {
    const w = o.w, d = o.d, e = o.eave, st = o.stone, pitch = 1.0, yt = e + w / 2 * pitch;
    P.pwall(TR, st, F, u - w / 2, u + w / 2, 0, e, [{ pts: P.archPts(u, w - 1.3, 0.02, e - 1.4, 'pointed', 0.9, 6), D: 0.4, g: null }], -d);
    H.tri(TR, st, F.P(u - w / 2, e, -d), F.P(u + w / 2, e, -d), F.P(u, yt, -d), F.n);
    for (const s of [-1, 1]) H.fbx(TR, st, F, s < 0 ? u - w / 2 : u + w / 2 - 0.4, s < 0 ? u - w / 2 + 0.4 : u + w / 2, 0, e, -d, 0);
    const a = F.P(u - w / 2 - 0.25, e - 0.2, -d - 0.2), b = F.P(u, yt + 0.1, -d - 0.2), c = F.P(u + w / 2 + 0.25, e - 0.2, -d - 0.2);
    const a2 = F.P(u - w / 2 - 0.25, e - 0.2, 0.2), b2 = F.P(u, yt + 0.1, 0.2), c2 = F.P(u + w / 2 + 0.25, e - 0.2, 0.2);
    H.quad(RF, o.roof, a, b, b2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(RF, o.roof, b, c, c2, b2, [F.d[0], 1, F.d[2]]);
    H.fbx(TR, C.conc, F, u - w / 2 - 0.3, u + w / 2 + 0.3, 0, 0.16, -d - 0.8, 0);
    H.fbx(GW, '#ffe2a8', F, u - 0.15, u + 0.15, e - 1.3, e - 0.95, -d + 0.3, -d + 0.6);
    for (const s of [-1, 1]) { const p = F.P(u + s * (w / 2 - 0.2), 0, -d / 2); P.cBox(p[0], p[2], Math.abs(F.d[0]) > 0.5 ? 0.45 : d, Math.abs(F.d[0]) > 0.5 ? d : 0.45, e); }
  }

  // ================================================================ 1920s walk-ups
  function walkup([id, street, nF, o]) {
    const ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, seed = hashOf(id) % 1000, fh = 3.2, top = nF * fh + 0.9;
    const floors = []; for (let i = 0; i < nF; i++) floors.push(i * fh + 0.5);
    const [fnx, fnz] = frontDir(fr, street), fe = P.frontEdge(ring, fnx, fnz, 5), du = fe ? fe.L / 2 : 0, door = fe ? fe.F.P(du, 0, 0) : null;
    const doors = door ? [[door[0], door[2]]] : [];
    const glass = [];
    if (o.shopDoors) for (const sd of shopDoorsIn(ringW)) { const [lx, lz] = fr.toL(sd.x, sd.z); glass.push([lx - 2.6, lx + 2.6, lz - 2.6, lz + 2.6, 0.15, 3.3]); }
    P.inFrame(fr, () => {
      P.lean(ring, {
        floors, top, base: 1.2, gSill: 0.9, brick: o.brick, heads: true, skipZones: glass, ww: 1.2, gw: 1.0, bay: 2.9, pairEvery: 3,
        sill: 0.85, head: 0.55, trim: C.lime, frame: C.white, doorC: seed % 2 ? '#3b2a20' : C.green, doors, detail: (F, e) => (fe && F === fe.F) || P.streetFacing(F, e, 24),
      });
      P.band(TR, C.lime, ring, top - 1.0, top - 0.45, 0.05);
      P.band(TR, C.lime, ring, top, top + 0.38, 0.14);
      H.ext(RF, '#6c6c6a', kit.offset(ring, -0.15), top - 0.5, top + 0.12);
      if (fe) {
        const F = fe.F;
        // the parapet steps up over the entrance bay, with a limestone panel and cap
        H.slab(BR, o.brick, F, du - 2.6, du + 2.6, top + 0.38, top + 1.3, 0, 0.35);
        H.slab(TR, C.lime, F, du - 2.75, du + 2.75, top + 1.3, top + 1.5, -0.12, 0.45);
        H.slab(TR, C.lime, F, du - 1.3, du + 1.3, top - 0.1, top + 1.0, -0.05, 0);
        // a limestone surround up the entrance bay
        H.slab(TR, C.lime, F, du - 2.15, du - 1.75, 0, top - 1.0, -0.06, 0); H.slab(TR, C.lime, F, du + 1.75, du + 2.15, 0, top - 1.0, -0.06, 0);
        if (o.georgian) P.portico(F, du, { w: 3.6, d: 2.0, yb: 3.5, cols: 2, balcony: false, ent: 0.5, pp: 0.4 });
        else for (const s of [-1, 1]) { const uu = du + s * 1.0; H.fbx(GW, '#ffe2a8', F, uu - 0.09, uu + 0.09, 2.35, 2.7, -0.18, -0.02); H.fbx(MT, C.black, F, uu - 0.12, uu + 0.12, 2.3, 2.78, -0.17, 0); }
        // address numerals over the door
        P.text(MT, C.black, F, String(100 + seed % 900), du, 3.45 + (o.georgian ? 0.6 : 0), 0.3, -0.07, 0.03);
      }
      // rooftop: a chimney flue and a hatch
      const r0 = rectsOf(ring)[0]; if (r0) { H.bx(BR, o.brick, r0[1] - 2.5, r0[1] - 1.5, top, top + 1.6, r0[2] + 1.2, r0[2] + 2.0); H.bx(MT, '#9a9c9a', (r0[0] + r0[1]) / 2 - 0.6, (r0[0] + r0[1]) / 2 + 0.6, top, top + 0.9, (r0[2] + r0[3]) / 2 - 0.6, (r0[2] + r0[3]) / 2 + 0.6); }
      if (o.shopDoors) shopFronts(ringW, fr, { band: '#2d3a32' });
    });
    if (fe) yard(fr, fe, du, o.georgian ? 2.4 : 1.6, { start: o.georgian ? 3.0 : 1.3, sh: 0.9 });
  }

  // ================================================================ mid-rise and modern apartments
  function modern([id, street, nF, o]) {
    const ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, holes = (kit.footprint(id).holes || []).map(h => h.map(([x, z]) => fr.toL(x, z)));
    const g0 = 4.2, fh = 3.05, top = g0 + (nF - 1) * fh + 0.9, yB = o.base >= nF ? top : g0 + (o.base - 1) * fh;
    const [fnx, fnz] = frontDir(fr, street), fe = P.frontEdge(ring, fnx, fnz, 6), du = fe ? fe.L / 2 : 0;
    P.inFrame(fr, () => {
      H.ext(BR, o.brick, ring, 0, yB + 0.02, holes);
      if (yB < top) H.ext(TR, o.panel, kit.offset(ring, 0.04), yB, top, holes.map(h => kit.offset(h, -0.04)));
      // white panel piers at every few bays and an accent band at the base of the panels (modern), stone bands (sixties)
      if (!o.sixties) {
        for (const e of H.ringFrames(ring)) {
          const { F, L } = e, nb = Math.floor((L - 0.6) / 3.0); if (nb < 2) continue;
          const s = L / nb;
          for (let k = (e.i % 3); k < nb; k += 3) H.fq(TR, o.panel2, F, Math.max(0, s * k), Math.min(L, s * (k + 1)), yB, top - 0.9, -0.008);
          for (let k = 1; k < nb; k += 4) H.slab(TR, o.panel2, F, s * k - 0.18, s * k + 0.18, yB, top - 0.6, -0.14, 0);
          H.slab(MT, o.accent, F, 0, L, yB - 0.1, yB + 0.25, -0.16, 0);
          H.slab(MT, o.accent, F, 0, L, top - 0.9, top - 0.6, -0.16, 0);
        }
      } else {
        for (let f = 1; f < nF; f++) P.band(TR, '#d8d0c0', ring, g0 + (f - 1) * fh + 2.95, g0 + (f - 1) * fh + 3.15, 0.06);
      }
      P.band(TR, o.sixties ? C.lime : '#d9d9d6', ring, top - 0.05, top + 0.35, 0.12);
      H.ext(RF, '#6a6b6c', kit.offset(ring, -0.2), top - 0.4, top + 0.15, holes);
      // windows: tall shopfront-height glass at the ground floor, punched grid above
      const doorAt = (u, F) => fe && F === fe.F && Math.abs(u - du) < 3.5;
      P.gridWindows(ring, { y0: g0, fh, n: nF - 1, bay: 3.0, ww: o.sixties ? 1.7 : 2.0, wh: o.sixties ? 1.5 : 1.95, sill: o.sixties ? 0.9 : 0.6, frame: o.sixties ? '#d2cbbd' : '#2a2e31' });
      P.gridWindows(ring, { y0: 0, fh: g0, n: 1, bay: 3.0, ww: 2.3, wh: 2.6, sill: 0.5, frame: '#2a2e31', skip: doorAt });
      // the entrance: a glass lobby with a canopy
      if (fe) {
        const F = fe.F;
        H.fq(GL, C.glassT, F, du - 2.6, du + 2.6, 0.05, 3.5, -0.04);
        for (const u of [du - 2.6, du - 1.3, du, du + 1.3, du + 2.6]) H.fbx(MT, '#2a2e31', F, u - 0.05, u + 0.05, 0.05, 3.5, -0.1, -0.02);
        H.fbx(MT, '#2a2e31', F, du - 2.6, du + 2.6, 2.4, 2.5, -0.1, -0.02);
        H.slab(MT, o.sixties ? '#e8e6df' : (o.accent || '#30363a'), F, du - 3.4, du + 3.4, 3.6, 3.9, -2.4, 0);
        H.fbx(GW, '#fff2d8', F, du - 2.2, du + 2.2, 3.55, 3.6, -2.2, -0.3);
        H.hq(TR, C.conc, F, du - 3.6, du + 3.6, 0.04, -3.0, 0, 1);
        if (o.lobby) P.text(MT, '#f2f2ee', F, 'VUE', du, 3.95, 0.7, -2.3, 0.06);
      }
      // rooftop units
      const r0 = rectsOf(ring)[0];
      if (r0) { const cx = (r0[0] + r0[1]) / 2, cz = (r0[2] + r0[3]) / 2; H.rtu(cx - 3, cz, 3.2, 2.2, top + 0.15, 1.6); H.rtu(cx + 3.5, cz + 1, 2.4, 2.0, top + 0.15, 1.3); H.bx(TR, o.panel || o.brick, cx - 2, cx + 2, top, top + 2.8, cz - 3, cz - 0.4); }
    });
    if (fe) yard(fr, fe, du, 3.6, { start: 0.2, walkW: 2.4, sh: 0.8 });
  }

  // ================================================================ shop doors: storefronts where the game puts them
  const DOORS = [
    { x: -363.4, z: -201.7, nx: 0, nz: 1, name: 'CAMPUS INK' }, { x: -374.9, z: -201.4, nx: 0, nz: 1, name: 'FAT SANDWICH' },
    { x: -382.7, z: -201.2, nx: 0, nz: 1, name: 'LYCHI STUDIOS' }, { x: -311.3, z: -211.1, nx: 0, nz: 1, name: 'KUNG FU BBQ' },
    { x: -285.6, z: -200.9, nx: 0, nz: 1, name: 'J6 KIMBAP' }, { x: -296.9, z: -200.7, nx: 0, nz: 1, name: "APRIL'S FLORIST" },
    { x: -370.3, z: -168.0, nx: 0, nz: -1, name: 'CAFE SABABA' }, { x: -648.6, z: -295.5, nx: 1, nz: 0, name: 'PROPERTY MANAGEMENT' },
    { x: -511.4, z: -311.6, nx: 0, nz: -1, name: 'MATCHA HOUSE' }, { x: -522.6, z: -304.5, nx: -0.7, nz: -0.72, name: 'MALATANG' },
    { x: -503.3, z: -311.8, nx: 0, nz: -1, name: 'SAKAYANA' },
    { x: -549.6, z: -38.1, nx: 1, nz: 0, name: 'ILLINI INN' }, { x: -720.3, z: -299.8, nx: 0, nz: -1, name: 'THE RED LION' },
  ];
  const shopDoorsIn = (ringW) => DOORS.filter(d => { for (const [a, b] of [[0, 0], [-1.2, 0], [0, -1.2]]) { const x = d.x - d.nx * 0.8 + a * 0, z = d.z - d.nz * 0.8 + b * 0; if (pip(x, z, ringW)) return true; } return false; });
  // inside inFrame(fr): a storefront at each shop door of this outline: glass, a door, a sign band with the name
  function shopFronts(ringW, fr, o = {}) {
    for (const sd of shopDoorsIn(ringW)) {
      const [lx, lz] = fr.toL(sd.x, sd.z), e = P.edgeAt(fr.ring, lx, lz); if (!e) continue;
      const F = e.F, u = Math.max(1.4, Math.min(e.L - 1.4, e.u)), w = Math.min(o.w ?? 5.0, e.L - 0.6), u0 = Math.max(0.3, u - w / 2), u1 = Math.min(e.L - 0.3, u + w / 2);
      H.fq(MT, '#2b2f31', F, u0 - 0.15, u1 + 0.15, 0, 3.45, -0.06);
      H.fq(GL, C.glassT, F, u0, u1, 0.45, 3.0, -0.08);
      H.fq(MT, '#202326', F, u - 0.55, u + 0.55, 0.02, 2.4, -0.1);
      H.fq(GL, '#2a3b46', F, u - 0.45, u + 0.45, 0.1, 2.3, -0.11);
      for (const uu of [u0, u - 0.6, u + 0.6, u1]) H.fbx(MT, '#2b2f31', F, uu - 0.04, uu + 0.04, 0.4, 3.0, -0.14, -0.06);
      H.fbx(MT, '#2b2f31', F, u0, u1, 0.38, 0.48, -0.14, -0.06);
      // sign band and plain lettering
      H.slab(MT, o.band || '#2d3a32', F, u0 - 0.2, u1 + 0.2, 3.1, 3.85, -0.22, 0);
      P.text(MT, '#f3efe4', F, sd.name, (u0 + u1) / 2, 3.28, Math.min(0.4, (u1 - u0 + 0.2) / (sd.name.length * 0.95) * 1.2), -0.24, 0.03, 1.1);
      H.fbx(GW, '#fff0d4', F, u0, u1, 3.02, 3.08, -0.5, -0.22);
      if (o.awning) { const a = F.P(u0 - 0.1, 3.0, -1.4), b = F.P(u1 + 0.1, 3.0, -1.4), c2 = F.P(u1 + 0.1, 3.7, -0.05), d = F.P(u0 - 0.1, 3.7, -0.05); H.quad(MT, o.awning, a, b, c2, d, [F.n[0], 1, F.n[2]]); H.quad(MT, o.awning, F.P(u0 - 0.1, 2.75, -1.4), F.P(u1 + 0.1, 2.75, -1.4), b, a, F.n); }
    }
  }
  // a two-storey commercial block: brick with a storefront at each door, stone cornice, flat roof
  function commercial(id, o) {
    const ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, nF = o.floors ?? 2, top = nF * 3.7 + 0.6, floors = []; for (let i = 0; i < nF; i++) floors.push(i * 3.7);
    const glass = shopDoorsIn(ringW).map(sd => { const [lx, lz] = fr.toL(sd.x, sd.z); return [lx - 2.8, lx + 2.8, lz - 2.8, lz + 2.8, 0.1, 3.6]; });
    P.inFrame(fr, () => {
      P.lean(ring, { floors, top, base: 0.5, gSill: 1.0, brick: o.brick, heads: true, ww: 1.3, gw: 1.6, bay: 3.2, sill: 0.9, head: 0.6, skipZones: glass, trim: o.trim || C.lime, frame: '#e8e6df', detail: (F, e) => P.streetFacing(F, e, 20) });
      P.band(TR, o.trim || C.lime, ring, top - 1.0, top - 0.45, 0.05);
      P.band(TR, o.trim || C.lime, ring, top, top + 0.38, 0.14);
      H.ext(RF, '#5e5f60', kit.offset(ring, -0.15), top - 0.5, top + 0.12);
      shopFronts(ringW, fr, { band: o.band, awning: o.awning, w: o.shopW });
      const r0 = rectsOf(ring)[0]; if (r0) H.rtu((r0[0] + r0[1]) / 2, (r0[2] + r0[3]) / 2, 2.6, 2.0, top + 0.12, 1.4);
    });
  }

  // ================================================================ Johnstowne Centre: shops under an open upper gallery
  function johnstowne() {
    const id = 'w430893790', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, y1 = 3.4, top = 7.0;
    P.inFrame(fr, () => {
      H.ext(BR, '#7a4a36', ring, 0, top - 0.6);
      H.ext(RF, '#5f6061', kit.offset(ring, 0.6), top - 0.6, top - 0.35);
      P.band(TR, '#cdb994', ring, top - 1.1, top - 0.3, 0.75);          // the deep beige fascia
      P.band(TR, '#cdb994', ring, y1 - 0.1, y1 + 0.55, 0.9);             // the gallery floor edge
      for (const e of H.ringFrames(ring)) {
        const { F, L } = e; if (L < 3) continue;
        // ground floor: dark glass shopfronts between brick piers
        const nb = Math.max(1, Math.round(L / 5.5)), s = L / nb;
        for (let k = 0; k < nb; k++) {
          const u0 = s * k + 0.45, u1 = s * (k + 1) - 0.45;
          H.fq(GL, C.glassT, F, u0, u1, 0.4, 3.0, -0.02);
          H.fbx(MT, '#3a332e', F, u0, u1, 0.35, 0.45, -0.08, 0); H.fbx(MT, '#3a332e', F, u0, u1, 2.95, 3.05, -0.08, 0);
          H.fbx(MT, '#3a332e', F, (u0 + u1) / 2 - 0.04, (u0 + u1) / 2 + 0.04, 0.4, 3.0, -0.08, 0);
          // upper floor: glass doors and windows behind the gallery railing
          H.fq(GL, '#2a3640', F, u0 + 0.2, u1 - 0.2, y1 + 0.75, top - 1.4, -0.02);
        }
        // the gallery railing on posts at the fascia line
        H.fbx(MT, '#d9cfbc', F, 0, L, y1 + 1.4, y1 + 1.5, -0.95, -0.85);
        for (let u = 0.3; u < L; u += 2.75) H.fbx(TR, '#cdb994', F, u - 0.12, u + 0.12, y1 + 0.55, top - 1.1, -0.95, -0.7);
        H.fq(MT, '#8f8676', F, 0, L, y1 + 0.6, y1 + 1.4, -0.9);
        for (let u = 0.4; u < L; u += 1.375) H.fq(MT, '#d9cfbc', F, u - 0.03, u + 0.03, y1 + 0.55, y1 + 1.4, -0.91);
      }
      H.ext(RF, '#5f6061', kit.offset(ring, -0.1), top - 0.6, top - 0.5);
      shopFronts(ringW, fr, { band: '#5a3b2c', w: 4.6 });
      const r0 = rectsOf(ring)[0]; if (r0) { H.rtu(r0[0] + 6, (r0[2] + r0[3]) / 2, 2.4, 1.8, top - 0.35, 1.3); H.rtu(r0[1] - 8, (r0[2] + r0[3]) / 2, 2.4, 1.8, top - 0.35, 1.3); }
    });
  }

  // ================================================================ parking decks C7 and C10
  function deck(id, label) {
    const ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, L = 4, FH = 3.0, top = (L - 1) * FH;
    const R = rectsOf(ring);
    P.inFrame(fr, () => {
      // the shadowed core sits a drive aisle in, so the outer bays read as open floors with cars in them
      for (const r of R) { const [a0, a1, b0, b1] = r; if (a1 - a0 > 13 && b1 - b0 > 13) { H.bx(TR, '#77797b', a0 + 6.2, a1 - 6.2, 0.3, top - 0.1, b0 + 6.2, b1 - 6.2); for (let l = 0; l < L - 1; l++) H.bx(GW, '#fff3dc', a0 + 6.1, a1 - 6.1, l * FH + 2.25, l * FH + 2.4, b0 + 6.1, b1 - 6.1); } }
      H.ext(TR, '#8d8e8b', kit.offset(ring, -0.25), 0.01, 0.03);                            // the ground-floor slab
      // a row of cars nosed in along the outside bays of every level below the roof
      if (R[0]) {
        const [tx0, , tz0] = R[0];
        for (let l = 0; l <= 0; l++) for (const e of H.ringFrames(ring)) {
          const { F, L: EL } = e; if (EL < 9 || !P.streetFacing(F, e)) continue;
          for (let u = 3.4; u < EL - 3.4; u += 2.75) {
            if (P.rnd() > 0.4) continue;
            const q = F.P(u, 0, 3.0);
            if (q[0] < tx0 + 7 && q[2] < tz0 + 8) continue;                                     // the stair tower
            if (!pip(q[0], q[2], ring)) continue;
            carSpots.push({ l: [q[0], q[2]], a: Math.atan2(F.n[2], F.n[0]), y: l * FH + (l ? 0.05 : 0.03) });
          }
        }
      }
      H.ext(TR, '#b9b6ae', ring, 0, 0.45, [kit.offset(ring, -0.3)]);
      for (let l = 1; l <= L - 1; l++) {
        const y = l * FH;
        H.ext(TR, '#c3c0b8', ring, y - 0.32, y + 0.05);                                       // slab
        H.ext(MT, '#76787a', kit.offset(ring, -0.22), y - 0.335, y - 0.32);                    // the ceiling below it, in shade
        H.ext(TR, '#cdcac2', kit.offset(ring, 0.05), y + 0.05, y + 1.05, [kit.offset(ring, -0.2)]);   // spandrel
        H.ext(GW, '#fff3dc', kit.offset(ring, -1.6), y - 0.38, y - 0.33, [kit.offset(ring, -1.8)]);    // light strip under the slab
      }
      H.ext(TR, '#cdcac2', kit.offset(ring, 0.05), 0.45, 1.05, [kit.offset(ring, -0.2)]);
      // columns along every edge between the spandrels
      for (const e of H.ringFrames(ring)) {
        const { F, L: EL } = e, n = Math.max(1, Math.round(EL / 6.0));
        for (let k = 0; k <= n; k++) H.fbx(TR, '#bdb9b0', F, Math.min(EL - 0.5, Math.max(0, EL * k / n - 0.25)), Math.min(EL, Math.max(0.5, EL * k / n + 0.25)), 0, top + 1.05, 0, 0.5);
      }
      // stair and lift tower with a glazed front, a blue P sign on top
      if (R[0]) {
        const [x0, , z0] = R[0], sx = x0 + 0.5, sz = z0 + 0.5;
        H.bx(TR, '#b3afa6', sx, sx + 5, 0, top + 4.2, sz, sz + 6);
        H.fq(GL, C.glassT, H.rectFrames(sx, sx + 5, sz, sz + 6).N[0], 0.6, 4.4, 0.6, top + 3.6, -0.02);
        const Fn = H.rectFrames(sx, sx + 5, sz, sz + 6).N[0];
        H.fbx(MT, '#1f3f8f', Fn, 0.9, 4.1, top + 1.4, top + 3.9, -0.3, -0.05);
        P.text(MT, '#ffffff', Fn, 'P', 2.5, top + 1.75, 1.75, -0.32, 0.05);
        H.fbx(GW, '#fff3dc', Fn, 0.9, 4.1, top + 1.3, top + 1.38, -0.35, -0.05);
        P.text(MT, '#ffffff', H.rectFrames(sx, sx + 5, sz, sz + 6).W[0], label, 3, top + 2.2, 0.9, -0.05, 0.04);
        // light poles on the roof deck
        for (const r of R) for (let x = r[0] + 8; x < r[1] - 4; x += 16) for (let z = r[2] + 8; z < r[3] - 4; z += 14) {
          H.cyl(MT, '#8d9192', 0.08, 0.1, 5.5, x, top + 0.05, z, 6); H.bx(MT, '#4a4d50', x - 0.5, x + 0.5, top + 5.5, top + 5.7, z - 0.2, z + 0.2); H.bx(GW, '#fff3dc', x - 0.45, x + 0.45, top + 5.45, top + 5.5, z - 0.15, z + 0.15);
        }
        // roof deck stripes and a row of cars along each long side
        for (const r of R) {
          const [a0, a1, b0, b1] = r, w = a1 - a0, d = b1 - b0;
          if (w >= d) {
            for (let x = a0 + 6.5; x < a1 - 3.0; x += 2.7) for (const [za, zb] of [[b0 + 0.6, b0 + 5.6], [b1 - 5.6, b1 - 0.6]]) {
              H.hpave(TR, '#eceae2', x - 0.05, x + 0.05, za, zb, top + 0.065);
              if (x + 2.7 < a1 - 3.0 && P.rnd() < 0.4) carSpots.push({ l: [x + 1.35, (za + zb) / 2], a: Math.PI / 2, y: top + 0.05 });
            }
          } else {
            for (let z = b0 + 6.5; z < b1 - 3.0; z += 2.7) for (const [xa, xb] of [[a0 + 0.6, a0 + 5.6], [a1 - 5.6, a1 - 0.6]]) {
              H.hpave(TR, '#eceae2', xa, xb, z - 0.05, z + 0.05, top + 0.065);
              if (z + 2.7 < b1 - 3.0 && P.rnd() < 0.4) carSpots.push({ l: [(xa + xb) / 2, z + 1.35], a: 0, y: top + 0.05 });
            }
          }
        }
      }
    });
    for (const s of carSpots) if (!s.w) { const [x, z] = fr.toW(s.l[0], s.l[1]); s.w = { x, z, y: s.y, ang: s.a + fr.ang }; }
  }

  // ================================================================ the towers
  function illiniTower() {
    const ringW = fpOf('w275865024'); if (!ringW) return;
    const fr = P.frameOf(ringW), toL = fr.toL;
    // the slab: the west 22 m of the outline over its full length; the east bump is the two-storey podium
    const a = toL(-458, 72), b = toL(-436, 127.2), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    const p0 = toL(-436.1, 83.5), p1 = toL(-420.8, 119.6), px0 = Math.min(p0[0], p1[0]), px1 = Math.max(p0[0], p1[0]), pz0 = Math.min(p0[1], p1[1]), pz1 = Math.max(p0[1], p1[1]);
    const nF = 17, g0 = 4.6, fh = 2.82, top = g0 + (nF - 1) * fh + 1.2;
    P.inFrame(fr, () => {
      const slab = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      H.bx(TR, '#e7e6e1', x0, x1, g0, top, z0, z1);
      H.bx(GL, C.glassT, x0 + 0.3, x1 - 0.3, 0, g0, z0 + 0.3, z1 - 0.3);
      H.bx(TR, '#d8d6cf', x0 - 0.1, x1 + 0.1, g0 - 0.5, g0 + 0.1, z0 - 0.1, z1 + 0.1);
      P.gridWindows(slab, { y0: g0, fh, n: nF - 1, bay: 2.75, ww: 1.75, wh: 1.55, sill: 0.75, frame: '#5a5f62', glass: '#2a3a45' });
      // rust-orange vertical stripes on the long faces, white piers on the ends
      const R = H.rectFrames(x0, x1, z0, z1);
      for (const k of ['E', 'W']) { const [F, L] = R[k]; for (let u = 2.75 * 2; u < L - 1; u += 2.75 * 4) H.slab(MT, '#c8562d', F, u - 0.42, u + 0.42, g0 + 0.4, top - 1.5, -0.18, 0); }
      for (const k of ['N', 'S']) { const [F, L] = R[k]; H.slab(TR, '#f0efea', F, L / 2 - 1.1, L / 2 + 1.1, g0, top, -0.2, 0); for (let f = 0; f < nF - 1; f++) { const y = g0 + f * fh + 0.75; H.fq(GL, '#2a3a45', F, L / 2 - 0.5, L / 2 + 0.5, y, y + 1.55, -0.22); } }
      // top: a dark band and a mechanical penthouse
      H.bx(TR, '#c9c7c0', x0 - 0.15, x1 + 0.15, top - 0.2, top + 0.3, z0 - 0.15, z1 + 0.15);
      H.bx(TR, '#d4d2cb', (x0 + x1) / 2 - 5, (x0 + x1) / 2 + 5, top + 0.3, top + 4.2, (z0 + z1) / 2 - 9, (z0 + z1) / 2 + 9);
      H.rtu((x0 + x1) / 2, z0 + 5, 3, 2.4, top + 0.3, 1.8); H.rtu((x0 + x1) / 2, z1 - 5, 3, 2.4, top + 0.3, 1.8);
      P.text(MT, '#c8562d', H.rectFrames((x0 + x1) / 2 - 5, (x0 + x1) / 2 + 5, (z0 + z1) / 2 - 9, (z0 + z1) / 2 + 9).E[0], 'ILLINI TOWER', 9, top + 1.4, 1.3, -0.05, 0.08);
      // the podium: glass between rust-orange frames, a deep canopy over the entrance on Chalmers
      H.bx(TR, '#c8562d', px0, px1, 7.6, 8.4, pz0, pz1);
      H.bx(GL, C.glassT, px0, px1 - 0.4, 0, 7.6, pz0 + 0.4, pz1 - 0.4);
      const PR = H.rectFrames(px0, px1, pz0, pz1);
      for (const k of ['N', 'E', 'S']) { const [F, L] = PR[k]; for (let u = 0; u <= L + 0.01; u += L / Math.max(1, Math.round(L / 3.2))) H.fbx(MT, '#c8562d', F, u - 0.15, u + 0.15, 0, 7.6, -0.1, 0.3); H.fbx(MT, '#c8562d', F, 0, L, 3.8, 4.1, -0.1, 0.3); }
      H.ext(RF, '#6c6d6e', [[px0, pz0], [px1, pz0], [px1, pz1], [px0, pz1]], 8.4, 8.6);
      const Fn = R.N[0];
      H.slab(MT, '#c8562d', Fn, 2, R.N[1] - 2, 3.9, 4.3, -3.5, 0);
      H.fbx(GW, '#fff2d8', Fn, 2.5, R.N[1] - 2.5, 3.85, 3.9, -3.2, -0.3);
      for (const u of [2.5, R.N[1] - 2.5]) H.fbx(MT, '#30363a', Fn, u - 0.1, u + 0.1, 0, 3.9, -3.3, -3.1);
      P.cCirc(Fn.P(2.5, 0, -3.2)[0], Fn.P(2.5, 0, -3.2)[2], 0.2, 3.9); P.cCirc(Fn.P(R.N[1] - 2.5, 0, -3.2)[0], Fn.P(R.N[1] - 2.5, 0, -3.2)[2], 0.2, 3.9);
      H.hq(TR, C.conc, Fn, 1.5, R.N[1] - 1.5, 0.04, -4.5, 0, 1);
    });
    const [x, z] = fr.toW((x0 + x1) / 2, z0 - 4.5); P.walkAB([x, z], [x, z - 5], 3.0);
  }
  function sherman() {
    const ringW = fpOf('w275865030'); if (!ringW) return;
    const fr = P.frameOf(ringW), toL = fr.toL;
    const R4 = (ax, az, bx, bz) => { const a = toL(ax, az), b = toL(bx, bz); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
    const T = R4(-454.7, -8.3, -424, 7.7), K = R4(-441.8, 7.5, -436.2, 15.8), Pv = R4(-450.9, 15.7, -426.8, 39.4), Wg = R4(-512.9, 23.1, -450.6, 33.6);
    const nF = 13, fh = 2.9, g0 = 3.6, top = g0 + (nF - 1) * fh + 1.6;
    const brick = '#7a3c2e';
    P.inFrame(fr, () => {
      // the tower: brick, a white window grid with paired sashes, concrete floor bands, a dark top band
      const [x0, x1, z0, z1] = T, ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      H.bx(BR, brick, x0, x1, 0, top, z0, z1);
      for (let f = 0; f < nF; f++) P.band(TR, '#cfc8b8', ring, g0 + f * fh - 0.18, g0 + f * fh + 0.04, 0.05);
      H.bx(TR, '#2c2f31', x0 - 0.05, x1 + 0.05, top - 1.7, top - 0.2, z0 - 0.05, z1 + 0.05);
      for (const [F, L] of Object.values(H.rectFrames(x0, x1, z0, z1))) for (let u = 0; u < L; u += L / Math.round(L / 3.4)) H.slab(TR, '#2c2f31', F, u - 0.1, u + 0.1, top - 1.7, top - 0.2, -0.08, 0);
      H.bx(TR, '#c9c2b2', x0 - 0.15, x1 + 0.15, top - 0.2, top + 0.15, z0 - 0.15, z1 + 0.15);
      P.gridWindows(ring, { y0: g0, fh, n: nF - 1, bay: 3.4, ww: 2.6, wh: 1.35, sill: 0.55, frame: '#ecebe6', glass: '#24323b' });
      // white vertical mullion strips through the pairs
      for (const [F, L] of Object.values(H.rectFrames(x0, x1, z0, z1))) { const nb = Math.floor((L - 0.6) / 3.4), s = L / nb; for (let k = 0; k < nb; k++) H.fbx(MT, '#ecebe6', F, s * (k + 0.5) - 0.05, s * (k + 0.5) + 0.05, g0, top - 1.8, -0.06, -0.01); }
      H.bx(GL, C.glassT, x0 + 0.3, x1 - 0.3, 0.1, g0 - 0.3, z0 - 0.02, z1 + 0.02);
      // link and the low pavilion with its deep concrete canopy
      H.bx(BR, brick, K[0], K[1], 0, 7.2, K[2], K[3]); H.bx(TR, '#c9c2b2', K[0] - 0.1, K[1] + 0.1, 7.2, 7.5, K[2], K[3]);
      H.bx(GL, C.glassT, Pv[0] + 2, Pv[1] - 2, 0, 3.6, Pv[2] + 2, Pv[3] - 2);
      for (const [F, L] of Object.values(H.rectFrames(Pv[0] + 2, Pv[1] - 2, Pv[2] + 2, Pv[3] - 2))) for (let u = 0; u <= L; u += L / Math.round(L / 2.4)) H.fbx(MT, '#4a3a30', F, u - 0.06, u + 0.06, 0, 3.6, -0.06, 0.02);
      H.bx(TR, '#b6b0a6', Pv[0] - 0.4, Pv[1] + 0.4, 3.6, 4.6, Pv[2] - 0.4, Pv[3] + 0.4);
      H.bx(TR, '#a29d94', Pv[0] - 0.42, Pv[1] + 0.42, 3.55, 3.62, Pv[2] - 0.42, Pv[3] + 0.42);
      for (const [cx, cz] of [[Pv[0] + 0.4, Pv[2] + 0.4], [Pv[1] - 0.4, Pv[2] + 0.4], [Pv[0] + 0.4, Pv[3] - 0.4], [Pv[1] - 0.4, Pv[3] - 0.4], [(Pv[0] + Pv[1]) / 2, Pv[3] - 0.4]]) { H.bx(TR, '#b6b0a6', cx - 0.25, cx + 0.25, 0, 3.6, cz - 0.25, cz + 0.25); P.cCirc(cx, cz, 0.3, 3.6); }
      for (let x = Pv[0] + 2; x < Pv[1] - 1; x += 3) H.bx(GW, '#fff2d8', x - 0.3, x + 0.3, 3.5, 3.56, Pv[3] - 1.2, Pv[3] - 0.6);
      // the west wing: four storeys of brick with white bands
      const wr = [[Wg[0], Wg[2]], [Wg[1], Wg[2]], [Wg[1], Wg[3]], [Wg[0], Wg[3]]];
      P.lean(wr, { floors: [0, 3.2, 6.2, 9.2], top: 12.6, base: 0.6, gSill: 0.9, brick, heads: false, ww: 2.2, gw: 1.0, bay: 3.4, sill: 0.8, head: 0.5, trim: '#cfc8b8', frame: '#ecebe6', detail: (F, e) => P.streetFacing(F, e, 25) });
      for (const y of [3.2, 6.2, 9.2]) P.band(TR, '#cfc8b8', wr, y - 0.1, y + 0.1, 0.04);
      P.band(TR, '#c9c2b2', wr, 12.6, 12.95, 0.12); H.ext(RF, '#6a6a6a', kit.offset(wr, -0.1), 12.2, 12.7);
    });
    P.walkAB(fr.toW(Pv[1] + 0.5, (Pv[2] + Pv[3]) / 2), fr.toW(Pv[1] + 14, (Pv[2] + Pv[3]) / 2), 2.4);
  }
  function towerAtThird() {
    const f = kit.footprint('w207762823'); if (!f) return;
    let cx = 0, cz = 0; for (const p of f.outer) { cx += p[0]; cz += p[1]; } cx /= f.outer.length; cz /= f.outer.length;
    let rr = 0; for (const p of f.outer) rr += Math.hypot(p[0] - cx, p[1] - cz); rr /= f.outer.length;
    const a0 = Math.atan2(f.outer[0][1] - cz, f.outer[0][0] - cx), N = 10, nF = 20, g0 = 5.0, fh = 2.88, top = g0 + nF * fh + 0.6;
    const V = (i, r = rr) => { const a = a0 + i / N * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; };
    const ring = []; for (let i = 0; i < N; i++) ring.push(V(i));
    const inner = []; for (let i = 0; i < N; i++) inner.push(V(i, rr - 0.9));
    H.ext(GL, '#1e252b', inner, 0, g0 + 0.2);                                       // the dark lobby, set back
    H.ext(TR, '#3a2f2a', ring, g0 - 0.6, g0 + 0.2);
    H.ext(TR, '#6e665e', ring, g0 + 0.2, top);
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, win = e.i % 2 === 0;
      if (win) {
        // a strip of windows four wide, in a grid of dark panes
        for (let f2 = 0; f2 < nF; f2++) for (let k = 0; k < 4; k++) {
          const u0 = L * 0.12 + (L * 0.76) * k / 4, u1 = u0 + L * 0.76 / 4 - 0.12, y = g0 + 0.2 + f2 * fh + 0.25;
          H.fq(GL, (k + f2) % 3 === 0 ? '#2e3f4a' : '#1f2a32', F, u0, u1, y, y + fh - 0.45, -0.02);
        }
        for (const u of [L * 0.1, L * 0.9]) H.slab(TR, '#5d554e', F, u - 0.2, u + 0.2, g0 + 0.2, top - 2.5, -0.3, 0);
      } else {
        // a ribbed weathering-steel pier, narrow window slits at its edges
        for (let u = 0.6; u < L - 0.5; u += 0.55) H.fbx(MT, '#5e5148', F, u - 0.06, u + 0.06, g0 + 0.2, top - 2.5, -0.12, 0);
        for (let f2 = 0; f2 < nF; f2++) { const y = g0 + 0.2 + f2 * fh + 0.3; for (const u of [0.25, L - 0.25]) H.fq(GL, '#22303a', F, u - 0.18, u + 0.18, y, y + fh - 0.5, -0.03); }
        // the band joints every five floors
        for (let f2 = 5; f2 < nF; f2 += 5) H.slab(MT, '#4e443d', F, 0, L, g0 + 0.2 + f2 * fh - 0.06, g0 + 0.2 + f2 * fh + 0.06, -0.14, 0);
      }
      // the crown: an inward chamfer
      const a = F.P(0, top - 2.5, 0), b = F.P(L, top - 2.5, 0), c = F.P(L - 0.6, top, 0.9), d = F.P(0.6, top, 0.9);
      H.quad(TR, '#625a53', a, b, c, d, [F.n[0], 0.6, F.n[2]]);
    }
    H.ext(RF, '#77736e', ring.map(([x, z]) => [cx + (x - cx) * (rr - 0.9) / rr, cz + (z - cz) * (rr - 0.9) / rr]), top - 0.2, top);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; H.cyl(MT, '#c9cacb', 0.05, 0.05, 2.5, cx + Math.cos(a) * 4, top, cz + Math.sin(a) * 4, 5); }
    // the entrance on John Street: canopy band with the name, flag poles, planter walls of exposed aggregate and steps
    const sF = H.frame(cx - 9, cz + rr + 0.6, 0, 1);
    H.fbx(TR, '#7a2e24', sF, 3.5, 14.5, g0 - 1.6, g0 - 0.6, -1.2, 0.5);
    P.text(MT, '#f0ece2', sF, 'THE TOWER AT THIRD', 9, g0 - 1.42, 0.55, -1.22, 0.04);
    H.fbx(GW, '#fff2d8', sF, 4, 14, g0 - 1.66, g0 - 1.6, -1.1, 0);
    for (const s of [-1, 1]) { H.bx(TR, '#a99c8c', cx + s * 7.5 - 4, cx + s * 7.5 + 4, 0, 1.1, cz + rr + 2.5, cz + rr + 3.3); kit.collideBox(cx + s * 7.5, cz + rr + 2.9, 8, 0.8, 0, 1.1); shrubW(cx + s * 7.5, cz + rr + 1.7, 0.9, 6.5, [0.85, 0.95, 0.85]); }
    for (let k = 0; k < 3; k++) H.bx(TR, '#bab2a6', cx - 3, cx + 3, 0, 0.17 * (3 - k), cz + rr + 1.0 + k * 0.4, cz + rr + 1.4 + k * 0.4);
    for (const s of [-1, 0, 1]) { H.cyl(MT, '#cfd0d1', 0.05, 0.06, 9, cx + 4.5 + s * 1.1, 0, cz + rr + 4.5, 6); kit.collideCircle(cx + 4.5 + s * 1.1, cz + rr + 4.5, 0.12, 9); }
    H.bx(MT, '#b8352e', cx + 3.4 - 0.7, cx + 3.4 + 0.7, 7.6, 8.5, cz + rr + 4.5, cz + rr + 4.52);
    P.walkAB([cx, cz + rr + 2.4], [cx, cz + rr + 7], 3.2);
  }

  // ================================================================ churches
  const NAVE = '#7e3b2d';
  // a lancet window on frame F (opening, stone surround, coloured glass)
  function lancet(F, u, w, y0, ys, M, c, glassC = '#2b3a5a') {
    return { pts: P.archPts(u, w, y0, ys, 'pointed', 0.85, 6), D: 0.3, g: glassC, rc: c, rM: M };
  }
  function mckinley() {
    const id = 'w910533657', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), R = rectsOf(fr.ring), [x0, x1, z0, z1] = R[0], eave = 7.4, pitch = 1.15;
    const [fnx] = frontDir(fr, 'fifth'), fx = fnx > 0 ? x1 : x0;
    const RF4 = H.rectFrames(x0, x1, z0, z1), Ff = RF4[fnx > 0 ? 'E' : 'W'], Fb = RF4[fnx > 0 ? 'W' : 'E'];
    P.inFrame(fr, () => {
      // long walls with buttresses and lancets
      for (const [F, L] of [Ff, Fb]) {
        const holes = []; const nb = Math.floor(L / 5.2), s = L / nb;
        for (let k = 0; k < nb; k++) { const u = s * (k + 0.5); if (F === Ff[0] && u < 10) continue; holes.push(lancet(F, u, 1.5, 1.6, 5.0, TR, C.lime, k % 2 ? '#3a3a5e' : '#4a3a4e')); }
        P.pwall(BR, NAVE, F, 0, L, 0, eave, holes);
        for (let k = 0; k <= nb; k++) { const u = Math.max(0.35, Math.min(L - 0.35, s * k)); H.fbx(BR, NAVE, F, u - 0.35, u + 0.35, 0, eave - 1.2, -0.8, 0); H.fbx(TR, C.lime, F, u - 0.4, u + 0.4, eave - 1.3, eave - 1.1, -0.9, 0); P.cBox(F.P(u, 0, -0.4)[0], F.P(u, 0, -0.4)[2], Math.abs(F.d[0]) > 0.5 ? 0.7 : 0.8, Math.abs(F.d[0]) > 0.5 ? 0.8 : 0.7, eave); }
        H.slab(TR, C.lime, F, 0, L, 0, 0.7, -0.08, 0);
        for (const h of holes) h.pts && H.slab(TR, C.lime, F, h.pts[0][0] - 0.12, h.pts[1][0] + 0.12, 1.45, 1.6, -0.1, 0.2);
      }
      // gable ends with a big pointed window
      const yt = eave + (x1 - x0) / 2 * pitch;
      for (const k of ['N', 'S']) {
        const [F, L] = RF4[k];
        P.pwall(BR, NAVE, F, 0, L, 0, eave, [lancet(F, L / 2, 1.2, 1.4, 4.4, TR, C.lime)]);
        P.gwall(BR, NAVE, F, 0, L, eave, yt, [lancet(F, L / 2, 3.2, eave - 2.6, eave + 1.4, TR, C.lime, '#3c3456')]);
        H.beam(TR, C.lime, F.P(-0.2, eave, -0.15), F.P(L / 2, yt + 0.25, -0.15), 0.5, 0.35, F.n); H.beam(TR, C.lime, F.P(L + 0.2, eave, -0.15), F.P(L / 2, yt + 0.25, -0.15), 0.5, 0.35, F.n);
        for (const u of [0.4, L - 0.4]) H.fbx(BR, NAVE, F, u - 0.4, u + 0.4, 0, eave + 0.6, -0.9, 0);
      }
      P.gableRoof(x0, x1, z0, z1, eave, pitch, false, { roof: '#5a5f63', noEnds: true, ov: 0.35, rake: 0.05, fasc: '#5a5f63', soffit: '#4b4d4f' });
      // solar panels on the south-facing slope
      for (let z = z0 + 6; z < z1 - 6; z += 2.1) { const xs = fnx > 0 ? x0 : x1, k = fnx > 0 ? 1 : -1; for (let r = 0; r < 2; r++) { const xa = xs + k * (1.2 + r * 2.0), xb = xa + k * 1.8; H.quad(MT, '#1b2433', [xa, eave + Math.abs(xa - xs) * pitch + 0.12, z], [xa, eave + Math.abs(xa - xs) * pitch + 0.12, z + 1.9], [xb, eave + Math.abs(xb - xs) * pitch + 0.12, z + 1.9], [xb, eave + Math.abs(xb - xs) * pitch + 0.12, z], [-k * pitch, 1, 0]); } }
      // the entrance gable on Fifth near the north end, a pointed doorway under it; a slender fleche on the ridge
      {
        const [F] = Ff, ue = 5.4, w = 6.4, d = 2.6, ey = 6.2, et = ey + w / 2 * 1.1;
        H.fbx(BR, NAVE, F, ue - w / 2, ue + w / 2, 0, ey, -d, 0);
        P.pwall(BR, NAVE, F, ue - w / 2, ue + w / 2, 0, ey, [{ pts: P.archPts(ue, 2.2, 0.02, 2.6, 'pointed', 0.9, 6), D: 0.5, g: null, rc: C.lime, rM: TR }], -d - 0.01);
        H.fq(MT, '#5a3a26', F, ue - 1.1, ue + 1.1, 0.02, 3.4, -d + 0.48);
        P.gwall(BR, NAVE, F, ue - w / 2, ue + w / 2, ey, et, [lancet(F, ue, 1.0, ey + 0.4, ey + 1.6, TR, C.lime)], -d - 0.01);
        const a = F.P(ue - w / 2 - 0.3, ey - 0.3, -d - 0.3), b = F.P(ue, et + 0.15, -d - 0.3), c = F.P(ue + w / 2 + 0.3, ey - 0.3, -d - 0.3), a2 = F.P(ue - w / 2 - 0.3, ey - 0.3, 1), b2 = F.P(ue, et + 0.15, 1.2), c2 = F.P(ue + w / 2 + 0.3, ey - 0.3, 1);
        H.quad(RF, '#5a5f63', a, b, b2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(RF, '#5a5f63', b, c, c2, b2, [F.d[0], 1, F.d[2]]);
        H.beam(TR, C.lime, F.P(ue - w / 2 - 0.15, ey, -d - 0.12), F.P(ue, et + 0.2, -d - 0.12), 0.4, 0.3, F.n); H.beam(TR, C.lime, F.P(ue + w / 2 + 0.15, ey, -d - 0.12), F.P(ue, et + 0.2, -d - 0.12), 0.4, 0.3, F.n);
        for (let k = 0; k < 4; k++) H.fbx(TR, C.conc, F, ue - 2.2 - k * 0.3, ue + 2.2 + k * 0.3, 0, 0.17 * (4 - k), -d - 0.4 - k * 0.4, -d);
        H.fbx(GW, '#ffe2a8', F, ue - 0.15, ue + 0.15, 3.0, 3.35, -d - 0.12, -d);
        P.cBox(F.P(ue, 0, -d / 2)[0], F.P(ue, 0, -d / 2)[2], Math.abs(F.d[0]) > 0.5 ? w : d, Math.abs(F.d[0]) > 0.5 ? d : w, ey);
        const pd = F.P(ue, 0, -d - 2.0); mcDoor = fr.toW(pd[0], pd[2]); mcN = fr.dirW(F.n[0], F.n[2]);
        P.text(MT, '#e9e2cf', F, 'MCKINLEY', 16, 0.15, 0.32, -1.05, 0.03);
        H.fbx(TR, C.lime, F, 13.6, 18.4, 0, 0.7, -1.2, -0.9);
      }
      const xm = (x0 + x1) / 2, zf = z0 + 10;
      H.bx(TR, '#d9d2c2', xm - 0.6, xm + 0.6, yt - 0.6, yt + 2.2, zf - 0.6, zf + 0.6);
      H.cyl(RF, '#4b5054', 0.02, 0.85, 4.2, xm, yt + 2.2, zf, 4);
      H.bx(MT, '#3c3c3a', xm - 0.04, xm + 0.04, yt + 6.2, yt + 7.4, zf - 0.04, zf + 0.04); H.bx(MT, '#3c3c3a', xm - 0.3, xm + 0.3, yt + 6.9, yt + 6.98, zf - 0.04, zf + 0.04);
    });
    if (mcDoor) P.walkAB([mcDoor[0] - mcN[0] * 0.5, mcDoor[1] - mcN[1] * 0.5], [mcDoor[0] + mcN[0] * Math.min(9, P.probe(mcDoor[0], mcDoor[1], mcN[0], mcN[1], 20) + 0.3), mcDoor[1] + mcN[1] * Math.min(9, P.probe(mcDoor[0], mcDoor[1], mcN[0], mcN[1], 20) + 0.3)], 2.0);
    void fx;
  }
  let mcDoor = null, mcN = null;

  function communityUCC() {
    const id = 'w138484220', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, R = rectsOf(ring), [x0, x1, z0, z1] = R[0];
    const buff = '#c9ad78', stone = '#d9ccad', tile = '#9a3e30';
    const zs = z0 + (z1 - z0) * 0.48;                       // nave (south) / fellowship wing (north)
    const eave = 7.6, pitch = 0.95;
    P.inFrame(fr, () => {
      // the nave: gable along x, its end to Sixth Street
      P.lean([[x0, zs], [x1, zs], [x1, z1], [x0, z1]], { floors: [0, 4.2], top: eave, base: 0.8, gSill: 1.2, brick: buff, heads: false, ww: 1.3, gw: 1.0, bay: 4.2, sill: 1.6, head: 0.5, trim: stone, frame: '#e0d8c4', glass: '#3a3550', detail: (F, e) => P.streetFacing(F, e, 30) });
      const ytN = P.gableRoof(x0, x1, zs, z1, eave, pitch, true, { roof: tile, endM: BR, endC: buff, fasc: stone, ov: 0.5, noEnds: true });
      const RE = H.rectFrames(x0, x1, zs, z1).E, RW = H.rectFrames(x0, x1, zs, z1).W;
      for (const [F, L] of [RE, RW]) {
        P.gwall(BR, buff, F, 0, L, eave, ytN, [lancet(F, L / 2, 2.4, eave + 0.6, eave + 2.0, TR, stone, '#3a3550')], 0);
        H.beam(TR, stone, F.P(-0.3, eave - 0.1, -0.12), F.P(L / 2, ytN + 0.2, -0.12), 0.45, 0.3, F.n); H.beam(TR, stone, F.P(L + 0.3, eave - 0.1, -0.12), F.P(L / 2, ytN + 0.2, -0.12), 0.45, 0.3, F.n);
      }
      // the fellowship wing: two storeys under a red tile hip
      P.lean([[x0, z0], [x1, z0], [x1, zs], [x0, zs]], { floors: [0, 3.4], top: 6.8, base: 0.8, gSill: 0.9, brick: buff, heads: true, ww: 1.4, gw: 1.6, bay: 3.4, sill: 0.9, trim: stone, frame: '#e0d8c4', detail: (F, e) => P.streetFacing(F, e, 30) });
      H.hip(RF, tile, x0, x1, z0, zs, 6.8, (Math.min(x1 - x0, zs - z0) / 2 + 0.6) * 0.5, 0.6, stone, '#c2b597');
      // the tower at the street corner: buff brick, stone bands, a louvred belfry, crenellations
      const tw = 6.4, tx1 = x1 + 0.4, tx0 = tx1 - tw, tz1 = z1 + 0.4, tz0 = tz1 - tw, th = 21.5;
      H.bx(BR, buff, tx0, tx1, 0, th, tz0, tz1);
      for (const y of [eave + 0.2, th - 6.4, th - 0.9]) H.bx(TR, stone, tx0 - 0.15, tx1 + 0.15, y, y + 0.35, tz0 - 0.15, tz1 + 0.15);
      for (const [F, L] of Object.values(H.rectFrames(tx0, tx1, tz0, tz1))) {
        for (const u of [L * 0.3, L * 0.7]) { H.fq(TR, '#3b3226', F, u - 0.7, u + 0.7, th - 5.6, th - 1.6, -0.01); for (let y = th - 5.4; y < th - 1.7; y += 0.32) H.fbx(TR, stone, F, u - 0.7, u + 0.7, y, y + 0.08, -0.08, 0.0); }
        H.slab(BR, buff, F, -0.1, 0.6, 0, th - 0.9, -0.3, 0); H.slab(BR, buff, F, L - 0.6, L + 0.1, 0, th - 0.9, -0.3, 0);
        for (let k = 0; k < 4; k++) { const u = 0.2 + k * (L - 0.4) / 3; H.fbx(TR, stone, F, u - 0.45, u + 0.45, th, th + 0.9, -0.2, 0.3); }
        H.fq(GL, '#3a3550', F, L / 2 - 0.5, L / 2 + 0.5, eave + 1.2, eave + 3.4, -0.02);
      }
      H.bx(RF, '#5b5550', tx0 + 0.3, tx1 - 0.3, th - 0.2, th + 0.1, tz0 + 0.3, tz1 - 0.3);
      // the pointed entrance arch in the tower's street face, steps
      const [Fe] = H.rectFrames(tx0, tx1, tz0, tz1).E;
      H.fq(TR, '#2c2722', Fe, 1.8, 4.6, 0.6, 3.6, -0.02);
      for (const s of [-1, 1]) H.slab(TR, stone, Fe, s < 0 ? 1.4 : 4.6, s < 0 ? 1.8 : 5.0, 0.6, 3.6, -0.2, 0);
      { const pts = P.archPts(3.2, 3.6, 3.6, 3.6, 'pointed', 0.85, 6).slice(2); for (let i = 0; i + 1 < pts.length; i++) H.beam(TR, stone, Fe.P(pts[i][0], pts[i][1], -0.15), Fe.P(pts[i + 1][0], pts[i + 1][1], -0.15), 0.3, 0.35, Fe.n); }
      for (let k = 0; k < 4; k++) H.slab(TR, C.conc, Fe, 1.0 - k * 0.2, 5.4 + k * 0.2, 0.15 * (4 - k) - 0.15, 0.15 * (4 - k), -0.5 - k * 0.35, 0);
      P.text(MT, '#5b3a22', H.rectFrames(x1 - 12, x1 - 6.4, zs, z1).S[0], 'COMMUNITY', 2.8, 1.0, 0.3, -0.1, 0.03);
      H.fbx(GW, '#ffe2a8', Fe, 3.05, 3.35, 3.9, 4.25, -0.2, 0);
      const pd = Fe.P(3.2, 0, -2); uccDoor = [fr.toW(pd[0], pd[2]), fr.dirW(Fe.n[0], Fe.n[2])];
    });
    if (uccDoor) { const [[x, z], [nx, nz]] = uccDoor; const t = P.probe(x, z, nx, nz, 20); P.walkAB([x, z], [x + nx * (Number.isFinite(t) ? t + 0.3 : 4), z + nz * (Number.isFinite(t) ? t + 0.3 : 4)], 2.4); }
  }
  let uccDoor = null;

  function baptist() {
    const id = 'w562404765', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), R = rectsOf(fr.ring), [x0, x1, z0, z1] = R[0], plinth = 1.2, eave = 10.4, pitch = 0.42;
    const [, fnz] = frontDir(fr, 'daniel'), front = fnz > 0 ? 'S' : 'N';
    const RR = H.rectFrames(x0, x1, z0, z1);
    P.inFrame(fr, () => {
      H.bx(TR, '#cfc6b5', x0 - 0.1, x1 + 0.1, 0, plinth, z0 - 0.1, z1 + 0.1);
      // brick walls with two tiers of round-headed windows on the sides
      for (const k of ['E', 'W']) {
        const [F, L] = RR[k], holes = [], nb = Math.floor((L - 4) / 4.2), s = (L - 4) / nb;
        for (let i = 0; i < nb; i++) { const u = (front === 'S' ? 1 : 3) + s * (i + 0.5); holes.push({ pts: P.archPts(u, 1.5, plinth + 0.8, plinth + 3.2, 'round', 0, 8), D: 0.3, g: '#2c3a46', rc: '#e9e5da', rM: TR }); holes.push({ pts: [[u - 0.75, plinth + 5.2], [u + 0.75, plinth + 5.2], [u + 0.75, plinth + 7.4], [u - 0.75, plinth + 7.4]], D: 0.3, g: '#2c3a46', rc: '#e9e5da', rM: TR }); }
        P.pwall(BR, '#7f3b2c', F, 0, L, plinth, eave, holes);
        for (let i = 0; i < nb; i++) { const u = (front === 'S' ? 1 : 3) + s * (i + 0.5); H.sash(MT, '#f0eee8', F, { u0: u - 0.75, u1: u + 0.75, y0: plinth + 5.2, y1: plinth + 7.4 }, 0.27, 0.07, [u], [plinth + 6.3], 0.05); H.slab(TR, '#e9e5da', F, u - 0.85, u + 0.85, plinth + 5.05, plinth + 5.2, -0.08, 0.2); }
      }
      const [Ff, Lf] = RR[front], [Fb, Lb] = RR[front === 'S' ? 'N' : 'S'];
      P.pwall(BR, '#7f3b2c', Ff, 0, Lf, plinth, eave, [{ pts: P.archPts(Lf / 2, 2.4, plinth, plinth + 3.0, 'round', 0, 8), D: 0.5, g: null, rc: '#e9e5da', rM: TR }, { pts: [[Lf / 2 - 3.6, plinth + 4.6], [Lf / 2 - 2.4, plinth + 4.6], [Lf / 2 - 2.4, plinth + 7.0], [Lf / 2 - 3.6, plinth + 7.0]], D: 0.3, g: '#2c3a46', rc: '#e9e5da', rM: TR }, { pts: [[Lf / 2 + 2.4, plinth + 4.6], [Lf / 2 + 3.6, plinth + 4.6], [Lf / 2 + 3.6, plinth + 7.0], [Lf / 2 + 2.4, plinth + 7.0]], D: 0.3, g: '#2c3a46', rc: '#e9e5da', rM: TR }]);
      H.fq(MT, '#f2f0ea', Ff, Lf / 2 - 1.2, Lf / 2 + 1.2, plinth, plinth + 3.0, 0.48);
      H.fq(MT, '#3e3328', Ff, Lf / 2 - 1.05, Lf / 2 + 1.05, plinth, plinth + 2.7, 0.47);
      P.pwall(BR, '#7f3b2c', Fb, 0, Lb, plinth, eave, []);
      // the roof, a white entablature all round, the pedimented portico of six columns
      const yt = P.gableRoof(x0, x1, z0, z1, eave + 0.9, pitch, false, { roof: '#55595c', noEnds: true, ov: 0.5, rake: 0.0 });
      P.band(TR, '#f0eee8', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], eave, eave + 0.9, 0.12);
      for (const [F, L] of [RR.N, RR.S]) H.tri(F === Ff ? TR : BR, F === Ff ? '#f0eee8' : '#7f3b2c', F.P(0, eave + 0.9, 0), F.P(L, eave + 0.9, 0), F.P(L / 2, yt, 0), F.n);
      const d = 3.6, cols = 6, us = []; for (let i = 0; i < cols; i++) us.push(0.9 + (Lf - 1.8) * i / (cols - 1));
      H.fbx(TR, '#cfc6b5', Ff, -0.1, Lf + 0.1, 0, plinth, -d - 0.6, 0);
      for (const cu of us) { H.fcyl(TR, '#f2f0ea', Ff, cu, -d + 0.2, 0.38, plinth + 0.3, eave - 0.2, 10); H.fbx(TR, '#f2f0ea', Ff, cu - 0.5, cu + 0.5, plinth, plinth + 0.3, -d + 0.2 - 0.5, -d + 0.7); H.fbx(TR, '#f2f0ea', Ff, cu - 0.5, cu + 0.5, eave - 0.3, eave, -d - 0.3, -d + 0.7); P.cCirc(Ff.P(cu, 0, -d + 0.2)[0], Ff.P(cu, 0, -d + 0.2)[2], 0.42, eave); }
      H.fbx(TR, '#f2f0ea', Ff, -0.3, Lf + 0.3, eave, eave + 0.9, -d - 0.3, 0);
      const a = Ff.P(-0.4, eave + 0.9, -d - 0.35), b = Ff.P(Lf / 2, yt + 0.1, -d - 0.35), c = Ff.P(Lf + 0.4, eave + 0.9, -d - 0.35);
      H.tri(TR, '#f2f0ea', a, c, b, Ff.n);
      H.quad(RF, '#55595c', Ff.P(-0.5, eave + 0.85, -d - 0.45), Ff.P(Lf / 2, yt + 0.2, -d - 0.45), Ff.P(Lf / 2, yt + 0.2, 0.5), Ff.P(-0.5, eave + 0.85, 0.5), [-Ff.d[0], 1 / pitch, -Ff.d[2]]);
      H.quad(RF, '#55595c', Ff.P(Lf / 2, yt + 0.2, -d - 0.45), Ff.P(Lf + 0.5, eave + 0.85, -d - 0.45), Ff.P(Lf + 0.5, eave + 0.85, 0.5), Ff.P(Lf / 2, yt + 0.2, 0.5), [Ff.d[0], 1 / pitch, Ff.d[2]]);
      P.text(MT, '#3a3a3a', Ff, 'UNIVERSITY BAPTIST CHURCH', Lf / 2, eave + 0.22, 0.42, -d - 0.32, 0.03);
      // the steps up the plinth, black railings
      for (let k = 0; k < 7; k++) H.fbx(TR, '#d4cdbf', Ff, Lf / 2 - 3.0, Lf / 2 + 3.0, 0, plinth - k * 0.17, -d - 0.6 - k * 0.32, -d - 0.6);
      for (const s of [-1, 1]) P.strip(MT, '#1f2224', Ff.P(Lf / 2 + s * 3.1, plinth + 0.9, -d - 0.6), Ff.P(Lf / 2 + s * 3.1, 0.9, -d - 0.6 - 7 * 0.32), 0.06, [s * Ff.d[0], 0, s * Ff.d[2]], 0);
      const pd = Ff.P(Lf / 2, 0, -d - 2.9); bapDoor = [fr.toW(pd[0], pd[2]), fr.dirW(Ff.n[0], Ff.n[2])];
      { const p = Ff.P(Lf / 2, 0, -d / 2 - 0.3); P.cBox(p[0], p[2], Lf + 0.2, d + 0.6, plinth); }
    });
    if (bapDoor) { const [[x, z], [nx, nz]] = bapDoor; const t = P.probe(x, z, nx, nz, 20); P.walkAB([x, z], [x + nx * (Number.isFinite(t) ? t + 0.3 : 3), z + nz * (Number.isFinite(t) ? t + 0.3 : 3)], 5.6); }
  }
  let bapDoor = null;

  function lutheran() {
    const id = 'w138484236', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, R = rectsOf(ring), buff = '#c4a477';
    P.inFrame(fr, () => {
      // the low flat-roofed parts (each rectangle but the sanctuary wing)
      const A = R.find(r => r[0] > 5 && r[3] > 10) || R[1] || R[0], [x0, x1, z0, z1] = A, hw = (x1 - x0) / 2, xm = (x0 + x1) / 2;
      for (const r of R) if (r !== A) { const rg = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]; P.lean(rg, { floors: [0, 3.6], top: 7.2, base: 0.4, gSill: 1.0, brick: buff, heads: false, ww: 1.0, gw: 1.0, bay: 3.6, sill: 1.1, head: 0.5, trim: '#d8cdb5', frame: '#cbbfa6', detail: (F, e) => P.streetFacing(F, e, 25) }); P.band(TR, '#d8cdb5', rg, 7.2, 7.55, 0.12); H.ext(RF, '#6a6a69', kit.offset(rg, -0.1), 6.8, 7.3); }
      // the A-frame sanctuary: a steep roof nearly to the ground, its glazed gable to Chalmers
      const xL = x0 - 0.3, xR = x1 + 0.3, ye = 0.7, yt = ye + (hw + 0.3) * 2.3, zf = z1 + 1.0;
      H.bx(TR, buff, xL, xR, 0, ye, z0, z1);
      H.quad(RF, '#7a6a55', [xL - 0.3, ye - 0.3 * 2.3, zf + 0.3], [xL - 0.3, ye - 0.3 * 2.3, z0], [xm, yt, z0], [xm, yt, zf + 0.3], [-1, 0.45, 0]);
      H.quad(RF, '#7a6a55', [xR + 0.3, ye - 0.3 * 2.3, z0], [xR + 0.3, ye - 0.3 * 2.3, zf + 0.3], [xm, yt, zf + 0.3], [xm, yt, z0], [1, 0.45, 0]);
      H.quad(TR, '#cbbfa6', [xL, ye, z0], [xL, ye, zf], [xm, yt - 0.3, zf], [xm, yt - 0.3, z0], [1, -0.45, 0]);
      H.quad(TR, '#cbbfa6', [xR, ye, zf], [xR, ye, z0], [xm, yt - 0.3, z0], [xm, yt - 0.3, zf], [-1, -0.45, 0]);
      const Fs = H.frame(xL, zf, 0, 1), W2 = xR - xL;
      H.tri(GL, '#3a4048', Fs.P(0.2, ye, 0.02), Fs.P(W2 - 0.2, ye, 0.02), Fs.P(W2 / 2, yt - 0.4, 0.02), Fs.n);
      for (let k = 1; k < 6; k++) { const u = W2 * k / 6, yy = ye + (yt - 0.4 - ye) * (1 - Math.abs(u - W2 / 2) / (W2 / 2)); H.fbx(MT, '#8a6e4e', Fs, u - 0.07, u + 0.07, ye, Math.max(ye + 0.2, yy - 0.1), -0.06, 0.02); }
      for (const y of [3.2, 6.4]) { const hwid = (W2 / 2) * (1 - (y - ye) / (yt - 0.4 - ye)); H.fbx(MT, '#8a6e4e', Fs, W2 / 2 - hwid + 0.2, W2 / 2 + hwid - 0.2, y - 0.07, y + 0.07, -0.06, 0.02); }
      H.beam(TR, '#8a6e4e', Fs.P(-0.3, ye - 0.6, -0.15), Fs.P(W2 / 2, yt + 0.15, -0.15), 0.55, 0.45, Fs.n); H.beam(TR, '#8a6e4e', Fs.P(W2 + 0.3, ye - 0.6, -0.15), Fs.P(W2 / 2, yt + 0.15, -0.15), 0.55, 0.45, Fs.n);
      H.fbx(MT, '#e8e2d0', Fs, W2 / 2 - 0.12, W2 / 2 + 0.12, 3.6, 8.4, -0.1, 0); H.fbx(MT, '#e8e2d0', Fs, W2 / 2 - 1.1, W2 / 2 + 1.1, 6.9, 7.15, -0.1, 0);
      H.fq(MT, '#2c2f31', Fs, W2 / 2 - 1.6, W2 / 2 + 1.6, 0.0, 2.7, -0.03);
      H.fq(GL, C.glassT, Fs, W2 / 2 - 1.45, W2 / 2 + 1.45, 0.05, 2.6, -0.05);
      H.slab(TR, '#c9a273', Fs, W2 / 2 - 2.6, W2 / 2 + 2.6, 2.7, 3.0, -1.6, 0);
      H.fbx(GW, '#fff2d8', Fs, W2 / 2 - 2.0, W2 / 2 + 2.0, 2.66, 2.7, -1.4, -0.2);
      // the slender bell tower beside it: buff brick with slots, a cross on top
      const tx = x0 - 2.4, tz = z1 - 1.0, th = 19.5;
      H.bx(BR, buff, tx - 1.2, tx + 1.2, 0, th, tz - 1.2, tz + 1.2);
      for (const [F, L] of Object.values(H.rectFrames(tx - 1.2, tx + 1.2, tz - 1.2, tz + 1.2))) for (let y = th - 5; y < th - 0.8; y += 1.3) H.fq(TR, '#2a2622', F, L / 2 - 0.22, L / 2 + 0.22, y, y + 0.85, -0.01);
      H.bx(TR, '#d8cdb5', tx - 1.3, tx + 1.3, th, th + 0.25, tz - 1.3, tz + 1.3);
      H.bx(MT, '#3d3d3b', tx - 0.07, tx + 0.07, th + 0.25, th + 3.4, tz - 0.07, tz + 0.07); H.bx(MT, '#3d3d3b', tx - 0.65, tx + 0.65, th + 2.2, th + 2.36, tz - 0.07, tz + 0.07);
      P.cBox(tx, tz, 2.4, 2.4, th);
      const pd = Fs.P(W2 / 2, 0, -0.5); lutDoor = [fr.toW(pd[0], pd[2]), fr.dirW(0, 1)];
      P.cBox(xm, (z0 + zf) / 2, W2 + 0.6, zf - z0, 4);
      P.text(MT, '#4a3a2a', H.frame(tx - 1.2, tz + 1.2, 0, 1), 'UNIVERSITY LUTHERAN', 1.2, 1.4, 0.16, -0.02, 0.02);
    });
    if (lutDoor) { const [[x, z], [nx, nz]] = lutDoor; const t = P.probe(x, z, nx, nz, 20); P.walkAB([x, z], [x + nx * (Number.isFinite(t) ? t + 0.3 : 3), z + nz * (Number.isFinite(t) ? t + 0.3 : 3)], 3.0); }
  }
  let lutDoor = null;

  function stJohnDivine() {
    const id = 'w138484201', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, R = rectsOf(ring), lime = '#c8c1b1', limeL = '#d6d0c2';
    const nave = R[0][1] - R[0][0] > 15 ? R[0] : R.find(r => r[1] - r[0] > 15) || R[0], [x0, x1, z0, z1] = nave, eave = 11.0, pitch = 1.0;
    const [fnx] = frontDir(fr, 'wright'), Fk = fnx > 0 ? 'E' : 'W', RR = H.rectFrames(x0, x1, z0, z1);
    P.inFrame(fr, () => {
      // nave walls of limestone ashlar with buttresses and paired lancets
      for (const k of ['N', 'S']) {
        const [F, L] = RR[k], nb = Math.max(3, Math.floor(L / 4.6)), s = L / nb, holes = [];
        for (let i = 0; i < nb; i++) { const u = s * (i + 0.5); holes.push(lancet(F, u - 0.55, 0.85, 2.4, 7.2, TR, limeL, '#2c3550'), lancet(F, u + 0.55, 0.85, 2.4, 7.2, TR, limeL, '#3a2f4a')); }
        P.pwall(BR, lime, F, 0, L, 0, eave, holes);
        for (let i = 0; i <= nb; i++) { const u = Math.max(0.4, Math.min(L - 0.4, s * i)); H.fbx(BR, lime, F, u - 0.4, u + 0.4, 0, eave - 1.6, -1.0, 0); const a = F.P(u - 0.42, eave - 1.6, -1.0), b = F.P(u + 0.42, eave - 1.6, -1.0), c = F.P(u + 0.42, eave - 0.6, 0), d = F.P(u - 0.42, eave - 0.6, 0); H.quad(TR, limeL, a, b, c, d, [F.n[0], 1, F.n[2]]); P.cBox(F.P(u, 0, -0.5)[0], F.P(u, 0, -0.5)[2], Math.abs(F.d[0]) > 0.5 ? 0.8 : 1.0, Math.abs(F.d[0]) > 0.5 ? 1.0 : 0.8, eave); }
        H.slab(TR, limeL, F, 0, L, eave - 0.4, eave + 0.6, -0.15, 0);
        for (let u = 0.3; u < L; u += 1.1) H.fbx(TR, limeL, F, u, u + 0.55, eave + 0.6, eave + 1.1, -0.15, 0.35);
      }
      // the street gable: a great traceried window between pinnacled buttress turrets, a crenellated gable
      const [Ff, Lf] = RR[Fk], [Fb, Lb] = RR[Fk === 'E' ? 'W' : 'E'], yt = eave + (z1 - z0) / 2 * pitch;
      const gw = Math.min(5.2, Lf - 4.4), gwin = { pts: P.archPts(Lf / 2, gw, 3.2, eave + 0.4, 'pointed', 0.7, 8), D: 0.6, g: '#28324c', rc: limeL, rM: TR };
      P.swall(BR, lime, Ff, [[0, 0], [Lf, 0], [Lf, eave], [Lf / 2, yt + 0.6], [0, eave]], [gwin]);
      // tracery: mullions and a few arcs in the great window
      for (let k = 1; k < 4; k++) { const u = Lf / 2 - gw / 2 + gw * k / 4; H.fbx(TR, limeL, Ff, u - 0.07, u + 0.07, 3.2, eave - 0.6, 0.35, 0.5); }
      H.fbx(TR, limeL, Ff, Lf / 2 - gw / 2, Lf / 2 + gw / 2, 6.2, 6.35, 0.35, 0.5);
      H.slab(TR, limeL, Ff, Lf / 2 - gw / 2 - 0.4, Lf / 2 + gw / 2 + 0.4, 2.9, 3.2, -0.2, 0.3);
      for (const u of [1.1, Lf - 1.1]) {
        H.fbx(BR, lime, Ff, u - 1.1, u + 1.1, 0, yt - 1.4, -1.2, 0.2);
        H.fbx(TR, limeL, Ff, u - 1.2, u + 1.2, yt - 1.4, yt - 1.1, -1.3, 0.3);
        H.fbx(BR, lime, Ff, u - 0.8, u + 0.8, yt - 1.1, yt + 1.6, -1.0, 0.0);
        const p = Ff.P(u, 0, -0.5); H.cyl(TR, limeL, 0.02, 0.75, 2.4, p[0], yt + 1.6, p[2], 4);
        P.cBox(p[0], p[2], 2.2, 2.2, yt);
      }
      for (let k = 0; k < 6; k++) { const u = Lf / 2 - 1.6 + k * 0.64; const y = yt + 0.6 - Math.abs(u - Lf / 2) * pitch; H.fbx(TR, limeL, Ff, u - 0.22, u + 0.22, y, y + 0.55, -0.15, 0.3); }
      H.beam(TR, limeL, Ff.P(1.9, eave + 0.6, -0.1), Ff.P(Lf / 2, yt + 0.7, -0.1), 0.6, 0.45, Ff.n); H.beam(TR, limeL, Ff.P(Lf - 1.9, eave + 0.6, -0.1), Ff.P(Lf / 2, yt + 0.7, -0.1), 0.6, 0.45, Ff.n);
      P.pwall(BR, lime, Fb, 0, Lb, 0, eave, [lancet(Fb, Lb / 2, 2.4, 3.0, 8.4, TR, limeL, '#2c3550')]);
      P.gwall(BR, lime, Fb, 0, Lb, eave, yt, []);
      P.gableRoof(x0, x1, z0, z1, eave + 0.3, pitch, true, { roof: '#5d6266', noEnds: true, ov: 0.1, rake: -0.3, fasc: limeL, soffit: '#9a958a' });
      // the gabled porch with its pointed doorway, a cross on top, beside the great window
      const pu = Lf + 0.2 < 14 ? Lf - 1.0 : Lf - 2.2, pw = 3.6, pd = 3.4, pe = 4.6, pt = pe + pw / 2 * 1.1;
      const pz = Fk === 'E' ? 1 : -1; void pz;
      H.fbx(BR, lime, Ff, pu - pw / 2, pu + pw / 2, 0, pe, -pd, 0);
      P.pwall(BR, lime, Ff, pu - pw / 2, pu + pw / 2, 0, pe, [{ pts: P.archPts(pu, 1.9, 0.02, 2.6, 'pointed', 0.85, 6), D: 0.5, g: null, rc: limeL, rM: TR }], -pd - 0.01);
      H.fq(MT, '#6a4426', Ff, pu - 0.95, pu + 0.95, 0.02, 3.5, -pd + 0.48);
      P.gwall(BR, lime, Ff, pu - pw / 2, pu + pw / 2, pe, pt, [], -pd - 0.01);
      H.beam(TR, limeL, Ff.P(pu - pw / 2 - 0.15, pe, -pd - 0.15), Ff.P(pu, pt + 0.2, -pd - 0.15), 0.45, 0.35, Ff.n); H.beam(TR, limeL, Ff.P(pu + pw / 2 + 0.15, pe, -pd - 0.15), Ff.P(pu, pt + 0.2, -pd - 0.15), 0.45, 0.35, Ff.n);
      const a = Ff.P(pu - pw / 2 - 0.2, pe - 0.1, -pd - 0.2), b = Ff.P(pu, pt + 0.1, -pd - 0.2), c = Ff.P(pu + pw / 2 + 0.2, pe - 0.1, -pd - 0.2), a2 = Ff.P(pu - pw / 2 - 0.2, pe - 0.1, 0), b2 = Ff.P(pu, pt + 0.1, 0), c2 = Ff.P(pu + pw / 2 + 0.2, pe - 0.1, 0);
      H.quad(RF, '#5d6266', a, b, b2, a2, [-Ff.d[0], 1, -Ff.d[2]]); H.quad(RF, '#5d6266', b, c, c2, b2, [Ff.d[0], 1, Ff.d[2]]);
      { const p = Ff.P(pu, 0, -pd - 0.2); H.bx(TR, limeL, p[0] - 0.06, p[0] + 0.06, pt + 0.2, pt + 1.3, p[2] - 0.06, p[2] + 0.06); H.bx(TR, limeL, p[0] - 0.35, p[0] + 0.35, pt + 0.8, pt + 0.92, p[2] - 0.06, p[2] + 0.06); }
      H.fbx(GW, '#ffe2a8', Ff, pu + 1.2, pu + 1.45, 2.6, 3.1, -pd - 0.3, -pd);
      { const p = Ff.P(pu, 0, -pd / 2); P.cBox(p[0], p[2], Math.abs(Ff.d[0]) > 0.5 ? pw : pd, Math.abs(Ff.d[0]) > 0.5 ? pd : pw, pe); }
      const pp = Ff.P(pu, 0, -pd - 0.4); sjDoor = [fr.toW(pp[0], pp[2]), fr.dirW(Ff.n[0], Ff.n[2])];
      // the rest of the outline: low limestone parts with flat roofs
      for (const r of R) if (r !== nave) { const rg = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]; H.ext(BR, lime, rg, 0, 4.2); H.ext(TR, limeL, kit.offset(rg, 0.1), 4.2, 4.6); }
    });
    if (sjDoor) { const [[x, z], [nx, nz]] = sjDoor; const t = P.probe(x, z, nx, nz, 20); P.walkAB([x, z], [x + nx * (Number.isFinite(t) ? t + 0.3 : 3), z + nz * (Number.isFinite(t) ? t + 0.3 : 3)], 2.2); }
  }
  let sjDoor = null;
  function parishHall() {
    const id = 'w260125650', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, R = rectsOf(ring), [x0, x1, z0, z1] = R[0], lime = '#c8c1b1';
    const [fnx, fnz] = frontDir(fr, 'wright'), fe = P.frontEdge(ring, fnx, fnz, 5), du = fe ? fe.L / 2 : 0, door = fe ? fe.F.P(du, 0, 0) : null;
    P.inFrame(fr, () => {
      P.lean(ring, { floors: [0, 3.6], top: 7.0, base: 0.6, gSill: 0.9, brick: lime, heads: true, ww: 1.2, gw: 1.0, bay: 3.0, pairEvery: 2, sill: 0.9, head: 0.5, doors: door ? [[door[0], door[2]]] : [], trim: '#d6d0c2', frame: '#3a3a36', doorC: '#6a4426', detail: (F, e) => P.streetFacing(F, e, 30) });
      P.band(TR, '#d6d0c2', ring, 6.6, 7.1, 0.12);
      const alongX = x1 - x0 >= z1 - z0, yt = P.gableRoof(x0, x1, z0, z1, 7.0, 0.95, alongX, { roof: '#5d6266', endC: lime, fasc: '#d6d0c2', ov: 0.3 });
      void yt;
    });
    if (fe) yard(fr, fe, du, 2.0, { start: 1.0, sh: 0.9 });
  }

  // ================================================================ Cohen Center for Jewish Life
  function cohen() {
    const id = 'w207769698', ringW = fpOf(id); if (!ringW) return;
    const fr = P.frameOf(ringW), ring = fr.ring, top = 10.2, brick = '#8a3f2e', stone = '#c9b48c';
    P.inFrame(fr, () => {
      P.lean(ring, { floors: [0, 3.9, 7.0], top, base: 0.6, gSill: 0.9, brick, heads: false, ww: 1.6, gw: 1.0, bay: 4.4, sill: 0.9, head: 0.6, trim: '#d6cbb3', frame: '#e8e8e4', skipZones: [[3.5, 16.5, -16, -9]], detail: (F, e) => P.streetFacing(F, e, 25) });
      P.band(TR, '#d6cbb3', ring, top, top + 0.38, 0.12);
      H.ext(RF, '#666768', kit.offset(ring, -0.15), top - 0.5, top + 0.12);
      // the white-framed glass corner on John Street
      { const ge = P.edgeAt(ring, 12, -10.3); const F = ge.F, u0 = Math.max(0.2, ge.u - 4.0), u1 = Math.min(ge.L - 0.05, ge.u + 4.2);
        H.fq(GL, C.glassT, F, u0, u1, 4.2, 9.6, -0.04); H.fbx(MT, '#f0f0ec', F, u0 - 0.2, u1, 9.6, 9.95, -0.25, 0); H.fbx(MT, '#f0f0ec', F, u0 - 0.2, u1, 3.9, 4.2, -0.25, 0); H.fbx(MT, '#f0f0ec', F, u0 - 0.2, u0, 3.9, 9.95, -0.25, 0);
        for (let u = u0 + 1.6; u < u1 - 0.3; u += 1.6) H.fbx(MT, '#f0f0ec', F, u - 0.04, u + 0.04, 4.2, 9.6, -0.1, -0.03); H.fbx(MT, '#f0f0ec', F, u0, u1, 6.95, 7.05, -0.1, -0.03); }
      // the curved stone drum on John Street, a little taller than the brick
      const cx = -7.0, cz = -2.0, r = 13.0, a0 = 3.76, a1 = 5.66, n = 14;
      const arc = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; arc.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
      const drum = [...arc, [cx + Math.cos(a1) * (r - 4), cz + Math.sin(a1) * (r - 4)], [cx + Math.cos(a0) * (r - 4), cz + Math.sin(a0) * (r - 4)]];
      H.ext(TR, stone, drum, 0, top + 1.6);
      for (let k = 1; k < 6; k++) P.band(TR, '#bba57c', drum, k * 2.1, k * 2.1 + 0.05, 0.02);
      H.ext(TR, '#d6cbb3', kit.offset(drum, 0.12), top + 1.6, top + 1.9);
      // a slot window up the drum
      { const am = (a0 + a1) / 2 + 0.25, p = [cx + Math.cos(am) * (r + 0.02), cz + Math.sin(am) * (r + 0.02)], F = H.frame(p[0] - Math.sin(am) * -0.0, p[1], Math.cos(am), Math.sin(am)); H.fq(GL, C.glassT, F, -0.4, 0.4, 1.0, top, -0.01); }
      // the entrance between drum and brick: dark glass, the name plate wall, steps
      const e = P.edgeAt(ring, 6.4, -12), F = e.F, u = e.u;
      H.fq(GL, C.glassT, F, u - 1.8, u + 1.8, 0.1, 3.6, -0.05);
      H.slab(MT, '#e8e8e4', F, u - 2.2, u + 2.2, 3.6, 4.3, -1.8, 0);
      H.fbx(GW, '#fff2d8', F, u - 1.8, u + 1.8, 3.55, 3.6, -1.6, -0.3);
      for (let k = 0; k < 4; k++) H.fbx(TR, C.conc, F, u - 2.4, u + 2.4, 0, 0.16 * (4 - k), -1.9 - k * 0.35, -1.6);
      H.fbx(TR, stone, F, u - 7.5, u - 3.2, 0, 1.0, -5.0, -4.4); P.text(MT, '#3a2f22', F, 'COHEN CENTER', u - 5.35, 0.35, 0.34, -5.02, 0.03);
      P.cBox(F.P(u - 5.35, 0, -4.7)[0], F.P(u - 5.35, 0, -4.7)[2], Math.abs(F.d[0]) > 0.5 ? 4.3 : 0.6, Math.abs(F.d[0]) > 0.5 ? 0.6 : 4.3, 1.0);
      const pd = F.P(u, 0, -3.2); cohDoor = [fr.toW(pd[0], pd[2]), fr.dirW(F.n[0], F.n[2])];
    });
    if (cohDoor) { const [[x, z], [nx, nz]] = cohDoor; const t = P.probe(x, z, nx, nz, 20); P.walkAB([x, z], [x + nx * (Number.isFinite(t) ? t + 0.3 : 3), z + nz * (Number.isFinite(t) ? t + 0.3 : 3)], 3.0); }
  }
  let cohDoor = null;

  // ================================================================ build everything
  for (const m of MANSIONS) safe(m[0], () => mansion(m));
  for (const m of WALKUPS) safe(m[0], () => walkup(m));
  for (const m of MODERNS) safe(m[0], () => modern(m));
  safe('illini tower', illiniTower); safe('sherman', sherman); safe('tower at third', towerAtThird);
  safe('C7', () => deck('w138484217', 'C7')); safe('C10', () => deck('w562917800', 'C10'));
  safe('mckinley', mckinley); safe('ucc', communityUCC); safe('baptist', baptist); safe('lutheran', lutheran);
  safe('st john', stJohnDivine); safe('parish hall', parishHall); safe('cohen', cohen);
  safe('johnstowne', johnstowne);
  safe('kung fu', () => commercial('w899342480', { brick: '#6b3a2c', band: '#7a1f1c', awning: '#8a2222' }));
  safe('john shops', () => commercial('w899247177', { brick: '#8b5a40', band: '#2d3a32' }));
  safe('green shops', () => commercial('w556871041', { brick: '#5b4a42', floors: 3, band: '#2b2f33', shopW: 4.4 }));
  safe('red lion', () => commercial('w562938719', { brick: '#5e2d24', band: '#1d2b22', awning: '#7c1d1d', trim: '#c8b99a' }));
  safe('illini inn', () => commercial('w908468498', { brick: '#7a4a36', band: '#13294b', awning: '#13294b' }));

  const object = H.finish();
  object.name = 'west-greek';
  const gw = P.finishGW(object);
  let tris = object.userData.tris + (gw ? gw.tris : 0);
  const spots = carSpots.filter(s => s.w).map(s => s.w);
  const cars = spots.length ? parkedCars(kit, spots, { seed: 41 }) : null;
  if (cars) { object.add(cars.mesh); tris += cars.n * 300; }
  object.userData.tris = tris; object.userData.stats = stats;
  return { object, update: gw ? gw.update : undefined };
}
