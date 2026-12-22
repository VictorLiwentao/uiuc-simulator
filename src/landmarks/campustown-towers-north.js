// Campustown towers north of Springfield (round 10): the blocks between Stoughton Street and Park Street, Third
// Street to Wright Street, plus the strip along the north side of University Avenue east of Wright. Every building
// of the area's census list is fitted to its OSM outline; heights and storey counts are from Street View
// (May 2026) rather than OSM, which is often wrong here:
//  - Latitude (608 E University, 2016): six storeys. Red brick on a limestone-coloured precast base, a grey
//    fibre-cement top storey under a thin metal coping, stacks of recessed balconies lined in grey panel, grey
//    stair bays, white-framed single and paired windows with precast sills, garage louvres and corner shopfronts
//    (Chili Bistro, Hey Bobo Cafe) on University, two podium courtyards, a rooftop terrace with a rust pergola.
//  - Latitude West (506 E University): the same family at five storeys, three courtyards, the West Garage entry and
//    CrossFit on the corner, a pergola terrace on the west wing.
//  - Octave (202 and 210 S Fourth, Gilbane 2019): seven and six storeys. Two storeys of brown brick, then panels of
//    white, coral and charcoal with a projecting grey frame round the centre bays, a dark entry canopy.
//  - 408 E White (MHM Properties): six storeys of charcoal brick with white precast floor bands, a centre stack of
//    curved balconies under a curved roof cap, buff brick end walls with stacked balconies.
//  - 401 and 407 E University (Hardwick): five storeys of white paint and navy lap siding with false gables, white
//    projecting balconies, a glazed ground floor.
//  - 501 E University (State Farm on the ground floor): five storeys of charcoal brick with red brick bays.
//  - 505 E Clark: buff brick with stacked balconies over a garage ramp and a timber gable; 504 E Stoughton: a slim
//    six-storey white and grey tower on an orange base; 405 E Clark: a pair of three-storey townhouse blocks (dark
//    brick, taupe panel, teal corners, overhanging roofs); 204 S Fifth: four storeys of siding over tuck-under
//    parking.
//  - Round 11: the 60-odd walk-ups and small blocks (1960s-2020s) each modelled from its own Street View photo (APT
//    specs): painted charcoal brick with white entry stacks on White, fieldstone-and-tan twins with shingled tops,
//    galleries over carports on Fourth, twin-gabled siding blocks with wood balconies, the 608 E White science mural,
//    steel stairs, prairie eaves, gablets, stair towers; old houses with porches (301 and 214 E Clark, Wright View,
//    the Henry Ahrens House). West of Third and on Park: 209 E University, Arrow Ambulance, Speed Lube, Golden Wok,
//    Near North, Salem Baptist Church (sanctuary, portico and steeple), the Park Avenue SDA church.
//  - Commercial: the U-Haul self-storage (ribbed metal, overhead doors, mural, trucks), AutoZone, the 500-block strip
//    (Yatai, Champaign Foundation Repair Experts, Champaign Food & Liquor, JB Hawks), Circle K, Car-X, Far East
//    Grocery, Eastern Engineering, The HDF Group, College Chefs, Planned Parenthood, Bethel AME Church; east of Wright
//    the Medical Office Building, ImpactLife, Perkins, Hampton Inn, and the Durst Cycle block.
// Shop doors from game.interiors.doors each get a storefront door, a canopy and a plain-text name above it.
// Cost: hall-kit's five merged meshes (roofs as shingle, kind 6), one lap-siding mesh (a second hall-kit's roof bucket,
// kind 3), and the parked cars (7-8 draw calls); about 240k triangles.
export const meta = {
  name: 'Campustown towers north of Springfield (round 10)',
  osm: ['r20964020', 'w286198564', 'r15798712', 'w1373411256', 'w238267975', 'w523951920', 'w1092960575', 'w286198559', 'w619863663', 'w619863672',
    'w286198554', 'w286198549', 'w513188280', 'r3795330', 'w512124274', 'w619863664', 'w245375000', 'w512124275', 'w266066622', 'w546353377',
    'w867806191', 'w284332667', 'w511565052', 'w513425585', 'w284332675', 'w286198562', 'w546353378', 'w292815519', 'w238267977', 'w245487849',
    'w511577340', 'w245487844', 'w619863671', 'w513145181', 'w512124276', 'w245375022', 'w511577342', 'w520409759', 'w511565051', 'w511575869',
    'w245375040', 'w245487847', 'w512124277', 'w546353382', 'w513154494', 'w511565048', 'w521856714', 'w245487821', 'w511565049', 'w521304738',
    'w512124279', 'w512124280', 'w513183602', 'w286198557', 'w513183610', 'w513183603', 'w513154489', 'w513188278', 'w513188279', 'w286198556',
    'w513154490', 'w511565050', 'w511575870', 'w513425584', 'w511565046', 'w245487835', 'w245487836', 'w245487850', 'w286198552', 'w511565047',
    'w245487830', 'w513154488', 'w245487832', 'w245487828', 'w511565045', 'w513183606', 'w292815767', 'w286198546', 'w245487843', 'w513183604',
    'w286198558', 'w245375016', 'w245487827', 'w245374999', 'w520407400',
    // round 11: west of Third, University and Park
    'w911416469', 'w597408597', 'w546353369', 'w546353373', 'w1333923164', 'w546353384', 'w546353386', 'w546353385', 'w245375013', 'w245375012',
    'w286198548', 'w546353376', 'w546353379', 'w619863665', 'w284332681', 'w284332679', 'w597408596', 'w597408617', 'w597408624', 'w292815518'],
};
import { makeHall } from './hall-kit.js';
import { makeTowerParts } from './campustown-towers-north-parts.js';
import { parkedCars } from './car-kit.js';

export function* build(kit) {
  const { THREE } = kit;
  const H = makeHall(kit);
  yield;
  const { BR, TR, GL, MT, RF } = H;
  const H2 = makeHall(kit);   // only its roof bucket is used, as lap siding (finish with roofKind 3): one more draw call
  yield;
  const T = makeTowerParts(kit, H);
  yield;
  const { C } = T;
  const rnd = H.mkRnd(4021);
  const built = new Set();
  const cars = [];
  const fp = (id) => { const f = kit.footprint(id); return f && f.outer && f.outer.length > 2 ? f : null; };
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('campustown-towers-north: ' + name + ' ' + (e && e.stack || e)); } };
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };

  // shop doors (game.interiors.doors) on the buildings of this module: name, x, z
  const DOORS = [
    ['The HDF Group', -469.35, -1008.35], ['College Chefs', -437.75, -1094.6], ['CrossFit', -400.3, -1007.65], ['Yatai', -351.8, -962.4],
    ['State Farm', -392.55, -969.9], ['Champaign Foundation Repair Experts', -326.05, -963.1], ['Champaign Food & Liquor', -312.05, -963.25],
    ['JB Hawks Tobacco and Vape', -304.45, -963.3], ['Hey Bobo Cafe', -179.15, -1009.7], ['Chili Bistro', -195.6, -1009.8],
    ['Durst Cycle and Fitness', 298.2, -1015.3], ['Freeway Insurance', 278.8, -1024.6], ["Principal's Scholars Program", 277, -1041.25],
    ['Hazardous Materials Training', 277, -1046.45], ['Far East Grocery', -428.25, -927.1], ['Eastern Engineering', -511.7, -1008.95],
    ['Planned Parenthood', -671.35, -690.65], ['Perkins', 152, -1017.75], ['Car-X', -252.65, -965.45], ['Circle K', -211.45, -964],
    ['Hampton Inn', 224.8, -1077.2],
  ];
  // the shop door on edge e within u0..u1 (ground storey cells), or null
  function doorOn(e, u0, u1) {
    const P0 = e.F.P(0, 0);
    for (const d of DOORS) {
      const u = (d[1] - P0[0]) * e.F.d[0] + (d[2] - P0[2]) * e.F.d[2], off = Math.abs((d[1] - P0[0]) * e.F.n[0] + (d[2] - P0[2]) * e.F.n[2]);
      if (off < 1.2 && u >= u0 - 0.01 && u < u1) return d[0];
    }
    return null;
  }
  const same = (e, f) => !!f && !e.court && e.i === f.i;
  const facing = (e, dir) => (dir === 'N' ? e.nz < -0.8 : dir === 'S' ? e.nz > 0.8 : dir === 'E' ? e.nx > 0.8 : e.nx < -0.8);
  // street grid for picking the street face of the small buildings: x of the north-south streets, z of the east-west
  const SX = [-700, -545, -418, -275, -150], SZ = [-680, -783, -888, -997, -1107];
  function streetDist(e) {
    let best = 1e9;
    if (Math.abs(e.nx) > 0.7) for (const x of SX) { const d = (x - e.mx) * Math.sign(e.nx); if (d > 0) best = Math.min(best, d); }
    if (Math.abs(e.nz) > 0.7) for (const z of SZ) { const d = (z - e.mz) * Math.sign(e.nz); if (d > 0) best = Math.min(best, d); }
    return best;
  }
  const streetEdge = (es) => { let b = null, bd = 1e9; for (const e of es) { if (e.court || e.L < 5) continue; const d = streetDist(e) - e.L * 0.15; if (d < bd) { bd = d; b = e; } } return b || es[0]; };
  // a short entry walk from a door out toward the street sidewalk
  function entryWalk(e, u, len) { const a = e.F.P(u, 0, 0), b = e.F.P(u, 0, -Math.min(len, 14)); T.walkAB([a[0], a[2]], [b[0], b[2]], 1.6); }
  const levels = (g, fh, n) => { const Y = [0, g]; for (let i = 1; i < n; i++) Y.push(g + fh * i); return Y; };

  // ================================================================ the walk-ups, infill blocks and houses (round 11)
  // Each small apartment building is described by a spec from its own Street View photo (APT below). apt() turns a
  // spec into a facade with T.tower(): every face gets openings at the building's own rhythm (the street face full
  // detail, sides and rear cheaper but never blank), then the roof form, entry, balconies, stairs and stoop.
  // Spec fields (all optional):
  //   n storeys, g ground storey height, fh floor height, front 'N'|'S'|'E'|'W' (else the face nearest a street)
  //   w body paint [bucket, colour] with bucket 'br' brick, 'sd' lap siding, 'vs' vertical siding, 'pn' panel or stucco
  //   w2 stripe paint and stripe 'alt'|'ends'|'mid'|'odd' (which bays), top paint for storeys >= topFrom, base paint for
  //     the ground storey, acc accent paint (entry stack)
  //   roof 'flat'|'mansard'|'mtop' (shingled top storey)|'eave' (flat, deep overhang)|'gable' (ridge along the street)|
  //     'gableF' (gable end to the street)|'hip'|'prairie' (low hip, deep eaves)|'twin' (two front gables)|'shed'
  //   roofC, pitch, par (parapet), cope
  //   ent 'c'|'l'|'r'|'stair' (glazed stair stack over the door)|'none'; entU (u of the door on the street face)
  //   balc 'c'|'pair'|'rec'|'recpair'|'alt'|'wood'; balcC rail colour; slab colour
  //   tuck 'front'|'side'|'all' (carport under the building); gal true (open access galleries on the street face)
  //   xst 'l'|'r' (steel stair on the left or right side face, near the street); win 'w'|'w2'|'slid'|'tall'; ww
  //   ac true (wall AC sleeves under street-face windows); fr window frame colour; door colour
  const SD = H2.RF, VS = H2.RF;
  const BK = { br: BR, sd: SD, vs: VS, pn: TR, rf: RF };
  const rectness = (ring, o) => Math.abs(T.area(ring)) / Math.max(1, 4 * o.hu * o.hv);
  // fieldstone: a jittered grid of stones in browns and greys over a dark mortar backing (vertex-coloured, no texture)
  const STONE = ['#8b6d52', '#a3876a', '#6f5644', '#b89e80', '#5d4a3d', '#9a7a5c', '#7d6a5a', '#c2ab8c', '#84705f'];
  function stoneWall(F, a, b, y0, y1) {
    const nu = Math.max(1, Math.round((b - a) / 0.45)), nv = Math.max(1, Math.round((y1 - y0) / 0.34)), du = (b - a) / nu, dv = (y1 - y0) / nv, G = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push([a + i * du + (i > 0 && i < nu ? (rnd() - 0.5) * du * 0.55 : 0), y0 + j * dv + (j > 0 && j < nv ? (rnd() - 0.5) * dv * 0.5 : 0)]);
    H.fq(TR, '#5f5246', F, a, b, y0, y1, -0.015);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const q = [G[j * (nu + 1) + i], G[j * (nu + 1) + i + 1], G[(j + 1) * (nu + 1) + i + 1], G[(j + 1) * (nu + 1) + i]];
      const cu = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      const P = q.map(([u, y]) => F.P(cu + (u - cu) * 0.86, cy + (y - cy) * 0.84, -0.035));
      H.quad(TR, STONE[(rnd() * STONE.length) | 0], P[0], P[1], P[2], P[3], F.n);
    }
  }
  function apt(id, s) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), es = T.edges(ring);
    const se = (s.front && es.filter(e => !e.court && facing(e, s.front)).sort((a, b) => b.L - a.L)[0]) || streetEdge(es);
    const rear = es.filter(e => e.nx * se.nx + e.nz * se.nz < -0.8).sort((a, b) => b.L - a.L)[0];
    // every face of a jogged street front counts as street face (same direction, within a few metres of the main one)
    const frontish = (e) => !e.court && (same(e, se) || (e.nx * se.nx + e.nz * se.nz > 0.95 && Math.abs((e.mx - se.mx) * se.nx + (e.mz - se.mz) * se.nz) < 3.6 && e.L > 1.5));
    const n = s.n ?? 3, g = s.g ?? (s.tuck ? 2.7 : 3.0), fh = s.fh ?? 2.85, Y = levels(g, fh, n);
    const R = s.roof || 'flat', pitched = /gable|hip|prairie|twin|shed/.test(R);
    const ou = T.obbDir(ring, se.F.d[0], se.F.d[2]);
    const roofOK = !pitched || rectness(ring, ou) > 0.82;
    const par = pitched && roofOK ? 0 : (s.par ?? (R === 'eave' ? 0.15 : 0.55));
    const paints = {};
    const addP = (k, v) => { if (v) paints[k] = [BK[v[0]] || TR, v[1]]; };
    addP('a', s.w || ['br', '#7b4433']); addP('b', s.w2); addP('c', s.acc); addP('d', s.base); addP('t', s.top); addP('e', s.w3); addP('g', s.gEnd); addP('f', s.dk);
    if (R === 'mtop') paints.m = [RF, s.roofC || '#4a3d33'];
    let entU = s.entU ?? (s.ent === 'l' ? se.L * 0.18 : s.ent === 'r' ? se.L * 0.82 : se.L / 2);
    const frC = s.fr || '#ecebe6', doorC = s.door || '#3b3f42';
    const stripeAt = (k, nb) => {
      if (!s.w2) return false;
      switch (s.stripe) {
        case 'alt': return k % 2 === 1; case 'odd': return k % 2 === 0; case 'ends': return k === 0 || k === nb - 1;
        case 'mid': return Math.abs(k - (nb - 1) / 2) < 0.6; case 'ends2': return k <= 1 || k >= nb - 2; case 'inner': return k > 0 && k < nb - 1;
        default: return false;
      }
    };
    const balcAt = (k, nb) => {
      const m = (nb - 1) / 2;
      switch (s.balc) {
        case 'c': case 'rec': return Math.abs(k - m) < 0.6 && !(s.ent === 'stair' && nb % 2 === 1);
        case 'pair': case 'recpair': case 'wood': return nb >= 4 ? (k === 1 || k === nb - 2) : (k === 0 || k === nb - 1);
        case 'alt': return k % 2 === 1;
        case 'recall': return true;
        default: return false;
      }
    };
    T.tower(ring, [], {
      Y, par, bay: s.bay || 3.3, frame: frC, glass: s.glass || '#1e272d', sill: s.sill === undefined ? (s.w && s.w[0] === 'br' ? '#cfc7b6' : null) : s.sill,
      paints, roofC: s.flatC || '#8e9092', copeC: s.cope, roof: !(pitched && roofOK),
      balc: { rail: s.balcC || '#efefeb', slab: s.slab || '#c8c2b6', d: 1.35, in: s.balcIn || '#a7a39b', glassRail: !!s.glassRail },
      store: { frame: doorC, glass: '#2a3943', canopy: s.canopy ?? false, canopyD: 1.1 },
      parP: (e, k, nb, below) => (below.p === 'm' ? 'm' : below.p === 'c' ? 'c' : (s.top ? 't' : below.p === 'd' ? 'a' : below.p)),
      cell(fl, e, k, nb, ctx) {
        const front = frontish(e), back = same(e, rear), um = (ctx.u0 + ctx.u1) / 2, cw = ctx.u1 - ctx.u0;
        const entry = same(e, se) && s.ent !== 'none' && ctx.u0 <= entU + 0.01 && ctx.u1 > entU;
        let p = 'a';
        if (stripeAt(k, nb) && (front || back || s.stripeAll)) p = 'b';
        if (s.w3 && fl > 0) { const q = (k * 2 + fl + (e.i % 2)) % 3; p = q === 0 ? 'a' : q === 1 ? 'b' : 'e'; }
        if (front && s.cols) { const q = s.cols[Math.min(s.cols.length - 1, Math.floor(k * s.cols.length / nb))]; if (paints[q]) p = q; }
        if (s.top && fl >= (s.topFrom ?? n - 1)) p = 't';
        if (fl === 0 && s.base) p = 'd';
        if (R === 'mtop' && fl === n - 1) p = 'm';
        if (entry && s.acc) p = 'c';
        if (entry && s.stw) return { p, t: 'n' };
        // entry: a door on the ground storey (and the glazed stair stack above it)
        if (entry) {
          entU = um;   // the stoop, the walk and the hood stand at the door, in the middle of its bay
          if (fl === 0) return { p, t: 'd', sill: s.stoopH || (s.ent === 'stair' ? 0.45 : 0), w: s.ent === 'stair' ? 1.9 : 1.5, dw: 1.0, head: Math.max(0.4, Y[1] - 2.55), name: null };
          if (s.ent === 'stair') return { p, t: 'w', w: 1.25, sill: 0.25, head: 0.2, lo: true };
        }
        if (back && fl === 0 && Math.abs(um - e.L / 2) < cw / 2 + 0.01 && !s.tuck) return { p, t: 'd', w: 1.2, dw: 1.0, head: Math.max(0.4, Y[1] - 2.4), name: null };
        if (fl === 0 && same(e, se) && s.drive && Math.abs(um - s.drive * e.L) < cw / 2) return { p, t: 'g', w: cw - 0.4, h: Y[1] - 0.3, gd: 30 };
        // carports under the building
        if (fl === 0 && s.tuck && ((front && s.tuck !== 'side') || (!front && !back && (s.tuck === 'side' || s.tuck === 'all') && (s.tuckSide ? facing(e, s.tuckSide) : true)))) {
          if (!(same(e, se) && Math.abs(um - entU) < cw)) return { p, t: 'g', w: cw - 0.02, h: Y[1] - 0.35, gd: Math.min(6.5, se.L * 0.4), posts: '#d7d4cc' };
        }
        if (front && fl === 0 && s.tdoors && k % 3 === 1) return { p, t: 'd', w: 1.2, dw: 1.0, head: Math.max(0.4, Y[1] - 2.4), name: null };
        if (front && fl === 0 && s.store) return { p, t: 's' };
        if (front && s.blank) return { p, t: 'n' };
        // galleries: doors and windows behind the walkway
        if (front && s.gal && (!Array.isArray(s.gal) || (um > s.gal[0] * e.L && um < s.gal[1] * e.L)) && !entry) return k % 2 ? { p, t: 'w', w: 1.0, sill: 0.02, head: 0.55, fr: doorC } : { p, t: 'w', w: 1.3, sill: 0.95 };
        // balconies (street face; recessed ones read from the side too)
        if (front && fl >= 1 && balcAt(k, nb)) return s.balc.startsWith('rec') ? { p, t: 'b', w: Math.min(cw - 0.6, 2.8) } : { p, t: 'bp', w: 1.7, bw: Math.min(cw - 0.3, 2.9) };
        if (front && fl === 0 && s.balc === 'wood' && balcAt(k, nb)) return { p, t: 'w', w: 1.7, sill: 0.02, head: 0.6 };
        // windows
        const lo = !front;
        switch (s.win) {
          case 'w2': return { p, t: 'w2', w: Math.min(cw - 0.5, 1.9), lo };
          case 'slid': return { p, t: 'w', w: Math.min(cw - 0.5, 1.8), sill: 1.05, head: 0.65, lo };
          case 'tall': return { p, t: 'w', w: s.ww ?? 1.05, sill: 0.45, head: 0.4, lo };
          default: return front || k % (s.sideSkip || 1) === 0 ? { p, t: 'w', w: s.ww ?? 1.15, lo } : { p, t: 'n' };
        }
      },
      onEdge(e, F, L, rows) {
        if (e.court) return;
        const front = frontish(e);
        if (s.band) for (const yb of s.band) H.slab(TR, s.bandC || '#d7d0c2', F, -0.03, L + 0.03, Y[yb] - 0.1, Y[yb] + 0.08, -0.06, 0);
        if (par > 0.1 && s.coping !== false) H.slab(MT, s.cope || '#a7a49c', F, -0.06, L + 0.06, Y[n] + par - 0.06, Y[n] + par + 0.08, -0.1, 0.25);
        if (R === 'mtop') H.quad(RF, s.roofC || '#4a3d33', F.P(-0.35, Y[n - 1] - 0.05, -0.55), F.P(L + 0.35, Y[n - 1] - 0.05, -0.55), F.P(L + 0.35, Y[n - 1] + 0.55, 0), F.P(-0.35, Y[n - 1] + 0.55, 0), [F.n[0], 1, F.n[2]]), H.hq(TR, '#dedbd3', F, -0.35, L + 0.35, Y[n - 1] - 0.05, -0.55, 0, -1);
        if (front && s.ac) for (let fl = 1; fl < n; fl++) for (const c of rows[fl]) if (c.t === 'w' && c.k % 2 === 0) T.acUnit(F, (c.u0 + c.u1) / 2, Y[fl] + 0.25);
        if (front && s.gal) { const a = Array.isArray(s.gal) ? s.gal[0] * L : rows[0][0].u0 + 0.2, b = Array.isArray(s.gal) ? s.gal[1] * L : rows[0][rows[0].length - 1].u1 - 0.2; T.gallery(F, a, b, Y, n, 1.6, s.slab || '#c9c4b8', s.balcC || '#2f3f6b', s.balcC || '#2f3f6b'); }
        if (front && s.balc === 'wood') for (const c of rows[1]) if (c.t === 'bp') { const um = (c.u0 + c.u1) / 2, bw = Math.min(c.u1 - c.u0 - 0.3, 2.9); for (const u of [um - bw / 2 + 0.1, um + bw / 2 - 0.1]) { H.fbx(TR, s.slab || '#b99a6e', F, u - 0.1, u + 0.1, 0, Y[n - 1] + 1.1, -1.35, -1.15); const q = F.P(u, 0, -1.25); kit.collideCircle(q[0], q[2], 0.15, 3); } }
        if (same(e, se) && s.mural) s.mural(F, L, Y);
        if (s.stone) {   // fieldstone panels between tan window strips, up to the shingled top storey
          const cs = []; for (const c of rows[Math.min(1, n - 1)]) if (c.t !== 'n') cs.push((c.u0 + c.u1) / 2);
          const hw = (s.ww ?? 1.15) / 2 + 0.28, y1 = R === 'mtop' ? Y[n - 1] : Y[n];
          let a = 0; for (const um of cs) { if (um - hw - a > 0.3) stoneWall(F, a, um - hw, 0.08, y1); a = um + hw; }
          if (L - a > 0.3) stoneWall(F, a, L, 0.08, y1);
          if (R === 'mtop') for (const c of rows[n - 1]) if (c.t === 'w') { const um = (c.u0 + c.u1) / 2, tc = paints.a[1]; for (const u of [um - hw, um + hw - 0.22]) H.fq(TR, tc, F, u, u + 0.22, Y[n - 1] + 0.5, Y[n] - 0.12, -0.03); H.fq(TR, tc, F, um - hw, um + hw, Y[n] - 0.34, Y[n] - 0.12, -0.03); }
        }
        if (s.onEdge) s.onEdge(e, F, L, rows, front);
      },
    });
    // roof
    const top = Y[n] + par;
    if (pitched && roofOK) {
      const rc = s.roofC || '#4d4946', pitch = s.pitch ?? 0.45, endP = paints.t || paints.a, ov = R === 'prairie' ? 1.3 : 0.4;
      const gE = paints.g || endP;
      if (R === 'gable') T.gable(ou, top, pitch, ov, rc, gE[0], gE[1], s.fascia || '#ecebe6');
      else if (R === 'gableF' || R === 'shed') { const o2 = T.obbDir(ring, se.F.n[0], se.F.n[2]); T.gable(o2, top, pitch, ov, rc, gE[0], gE[1], s.fascia || '#ecebe6'); if (!s.blank) attic(o2, top, pitch, se); }
      else if (R === 'hip' || R === 'prairie') T.hipO(ou, top, Math.min(ou.hu, ou.hv) * (R === 'prairie' ? 0.22 : pitch), ov, rc, s.fascia || '#ecebe6');
      else if (R === 'twin') {
        const o2 = T.obbDir(ring, se.F.n[0], se.F.n[2]);   // u along the depth, v along the street face
        for (const [v0, v1] of [[-o2.hv, 0], [0, o2.hv]]) { const sub = T.subO(o2, -o2.hu, o2.hu, v0, v1); T.gable(sub, top, pitch, 0.35, rc, gE[0], gE[1], s.fascia || '#ecebe6'); attic(sub, top, pitch, se); }
      }
    } else if (R === 'mansard' || (pitched && !roofOK)) T.mansard(ring, top - 1.3, 1.3, 0.55, s.roofC || '#4a3f38');
    else if (R === 'eave') H.ext(MT, s.roofC || '#2c2d2f', kit.offset(ring, 0.8), top - 0.05, top + 0.3, [kit.offset(ring, -0.05)]);
    if (R === 'fins') {   // white fins rising above the roof with sloped shed tops (509 E White): [from, to, high on the left]
      const F = se.F, L = se.L, h = s.finH ?? 2.6, hl = s.finLo ?? 0, D = 7.0, wp = (paints.a)[1], bk = [-F.n[0], 0, -F.n[2]];
      for (const [f0, f1, hiLeft] of (s.fins || [[0, 0.36, true], [0.64, 1, false]])) {
        const u0 = f0 * L, u1 = f1 * L, uh = hiLeft ? u0 : u1, ul = hiLeft ? u1 : u0, sd = hiLeft ? -1 : 1;
        H.quad(TR, wp, F.P(uh, top, 0), F.P(ul, top, 0), F.P(ul, top + hl, 0), F.P(uh, top + h, 0), F.n);
        H.quad(TR, wp, F.P(uh, top, D), F.P(ul, top, D), F.P(ul, top + hl, D), F.P(uh, top + h, D), bk);
        H.quad(TR, wp, F.P(uh, top, 0), F.P(uh, top + h, 0), F.P(uh, top + h, D), F.P(uh, top, D), [F.d[0] * sd, 0, F.d[2] * sd]);
        if (hl > 0) H.quad(TR, wp, F.P(ul, top, 0), F.P(ul, top + hl, 0), F.P(ul, top + hl, D), F.P(ul, top, D), [-F.d[0] * sd, 0, -F.d[2] * sd]);
        H.quad(MT, '#c9cccc', F.P(uh, top + h + 0.06, -0.05), F.P(ul, top + hl + 0.06, -0.05), F.P(ul, top + hl + 0.06, D), F.P(uh, top + h + 0.06, D), [-F.d[0] * sd, 1, -F.d[2] * sd]);
      }
    }
    if (!pitched || !roofOK) T.roofClutter(ring, Y[n] + 0.12, Math.max(1, Math.round(T.area(ring) / 260)), rnd);
    // stoop and entry walk on the street face
    if (s.ent !== 'none') {
      H.slab(TR, C.conc, se.F, entU - 1.3, entU + 1.3, 0, 0.16, -1.5, 0);
      if (s.ent === 'stair' || s.stoopH) { const sh = s.stoopH || 0.45; H.slab(TR, C.conc, se.F, entU - 1.1, entU + 1.1, 0, sh + 0.02, -1.2, 0.29); }   // (a hair over the landing it may share a height with)
      entryWalk(se, entU, streetDist(se) - 4);
    }
    const F = se.F, dy = Y[1] - 2.55;
    if (s.hood) T.hood(F, entU, Math.min(Y[1] - 0.2, 2.75), 2.2, 1.0, s.roofC || '#4d4946', s.hoodC || '#ecebe6');
    if (s.deck) {   // a white wooden entry deck with steps and railings
      const dh = s.stoopH || 0.8; H.slab(TR, '#e9e8e2', F, entU - 1.6, entU + 1.6, 0, dh, -2.2, 0);
      T.railing(F, entU - 1.55, entU - 0.6, dh, -2.15, '#f4f4f0', 0.95, 4); T.railing(F, entU + 0.6, entU + 1.55, dh, -2.15, '#f4f4f0', 0.95, 4);
      for (let i = 0; i < 3; i++) H.slab(TR, '#e1e0da', F, entU - 0.6, entU + 0.6, 0, dh * (1 - (i + 1) / 4), -2.2 - 0.3 * (i + 1), -2.2);
      const c = F.P(entU, 0, -1.1); kit.collideBox(c[0], c[2], 3.2, 2.2, Math.atan2(F.d[2], F.d[0]), dh);
    }
    if (s.stw) {    // a projecting stair tower over the entry, a little taller than the roof
      const w = 3.0, d = 1.4, yt = Y[n] + par + 1.0, col = (paints.c || paints.a)[1], M = (paints.c || paints.a)[0];
      H.slab(M, col, F, entU - w / 2, entU + w / 2, 0, yt, -d, 0); H.slab(MT, '#8d8a84', F, entU - w / 2 - 0.05, entU + w / 2 + 0.05, yt, yt + 0.1, -d - 0.05, 0);
      H.fq(MT, doorC, F, entU - 0.55, entU + 0.55, 0.15, 2.3, -d - 0.01); H.fq(GL, '#2a3943', F, entU - 0.45, entU + 0.45, 0.25, 2.2, -d - 0.02);
      for (let fl = 1; fl < n; fl++) H.fq(GL, '#27323a', F, entU - 0.3, entU + 0.3, Y[fl] - 0.6, Y[fl] + 1.6, -d - 0.01);
      const c = F.P(entU, 0, -d / 2); kit.collideBox(c[0], c[2], w, d, Math.atan2(F.d[2], F.d[0]), yt);
    }
    if (s.dormers && pitched && roofOK) {   // gablets rising out of the street wall, each with a little window
      const k = s.dormers, rise = 2.0;
      for (let i = 0; i < k; i++) {
        const u = se.L * (i + 0.5) / k, w = Math.min(4.2, se.L / k - 1.0), a = u - w / 2, b = u + w / 2, yb = Y[n];
        const wp = paints.a; H.tri(wp[0], wp[1], F.P(a, yb, 0), F.P(b, yb, 0), F.P(u, yb + rise, 0), F.n); H.fq(wp[0], wp[1], F, a, b, yb - 0.01, yb + 0.3, 0);
        H.quad(RF, s.roofC || '#4d4946', F.P(a - 0.25, yb - 0.1, -0.3), F.P(u, yb + rise + 0.1, -0.3), F.P(u, yb + rise + 0.1, 3.5), F.P(a - 0.25, yb - 0.1 + 0, 3.5), [-F.d[0], 1, -F.d[2]]);
        H.quad(RF, s.roofC || '#4d4946', F.P(u, yb + rise + 0.1, -0.3), F.P(b + 0.25, yb - 0.1, -0.3), F.P(b + 0.25, yb - 0.1, 3.5), F.P(u, yb + rise + 0.1, 3.5), [F.d[0], 1, F.d[2]]);
        H.fq(MT, frC, F, u - 0.55, u + 0.55, yb + 0.25, yb + 1.25, -0.02); H.fq(GL, '#27323a', F, u - 0.45, u + 0.45, yb + 0.33, yb + 1.17, -0.03);
      }
    }
    if (s.cmu) {    // tan block garden walls closing the ground-floor patios along the street
      const nb = Math.max(1, Math.round(se.L / 3.3)), bw = se.L / nb;
      for (let k = 0; k < nb; k++) {
        const a = k * bw + 0.15, b = (k + 1) * bw - (k % 2 ? 0.15 : 0.9); if (Math.abs((a + b) / 2 - entU) < bw * 0.6) continue;
        H.slab(TR, '#b9ab8f', F, a, b, 0, 1.55, -2.6, -2.35); H.slab(TR, '#c9bda3', F, a - 0.03, b + 0.03, 1.55, 1.65, -2.64, -2.31);
        const c = F.P((a + b) / 2, 0, -2.48); kit.collideBox(c[0], c[2], b - a, 0.3, Math.atan2(F.d[2], F.d[0]), 1.6);
      }
    }
    void dy;
    // a steel stair up a side face, starting near the street corner
    if (s.xst === 'fl' || s.xst === 'fr') T.extStair(se.F, s.xst === 'fl' ? 0.4 : se.L - 4.2, Y, n, s.xstC || '#2b2e30');
    else if (s.xst) {
      const side = es.filter(e => !e.court && Math.abs(e.nx * se.nx + e.nz * se.nz) < 0.3).map(e => ({ e, sgn: (e.mx - se.mx) * se.F.d[0] + (e.mz - se.mz) * se.F.d[2] })).sort((a, b) => (s.xst === 'l' ? a.sgn - b.sgn : b.sgn - a.sgn))[0];
      if (side) {
        const E = side.e, nearFront = ((E.F.P(0, 0)[0] - se.mx) * se.nx + (E.F.P(0, 0)[2] - se.mz) * se.nz) > 0;
        T.extStair(E.F, nearFront ? 1.0 : E.L - 4.8, Y, n, s.xstC || '#2b2e30');
      }
    }
    built.add(id);
  }
  // a small attic window (louvred vent) in a gable end that faces the street
  function attic(o, y, pitch, se) {
    const rise = o.hv * pitch; if (rise < 1.4) return;
    for (const sg of [-1, 1]) {
      const p = o.W(sg * (o.hu + 0.02), 0), nx = o.c * sg, nz = o.s * sg;
      if (nx * se.nx + nz * se.nz < 0.7) continue;
      const F = H.frame(o.cx + p[0], o.cz + p[1], nx, nz);   // u = 0 at the ridge line
      const w = Math.min(0.9, o.hv * 0.35), yb = y + rise * 0.3;
      H.fq(MT, '#ecebe6', F, -w / 2 - 0.08, w / 2 + 0.08, yb - 0.08, yb + rise * 0.35 + 0.08, -0.02);
      H.fq(GL, '#27323a', F, -w / 2, w / 2, yb, yb + rise * 0.35, -0.03);
    }
  }
  // an old frame house (two or two and a half storeys of lap siding, gable roof, front porch)
  function house(id, s = {}) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), es = T.edges(ring);
    const se = (s.front && es.filter(e => facing(e, s.front)).sort((a, b) => b.L - a.L)[0]) || streetEdge(es);
    const col = s.col || '#d7cdb5', n = s.n ?? 2, Y = levels(3.1, 2.8, n), mid = s.entU ?? se.L / 2;
    T.tower(ring, [], {
      Y, par: 0, bay: 2.9, paints: { sd: [s.mat === 'br' ? BR : SD, col] }, frame: s.trim || '#f4f4f0', roof: false, store: { frame: s.door || '#5a3b2c', glass: '#2a3943', canopy: false },
      cell(fl, e, k, nb, ctx) {
        const um = (ctx.u0 + ctx.u1) / 2;
        if (fl === 0 && same(e, se) && Math.abs(um - mid) < (ctx.u1 - ctx.u0) / 2 + 0.01) return { p: 'sd', t: 'd', w: 1.1, dw: 1.0, head: 0.75, m: 0.4, name: null };
        return { p: 'sd', t: 'w', w: 0.95, sill: fl === 0 ? 0.9 : 0.8, head: 0.5, lo: !same(e, se) };
      },
    });
    H.ext(TR, '#9b968c', kit.offset(ring, 0.05), 0, 0.55, [kit.offset(ring, -0.3)]);   // foundation
    const R = s.roof || 'gableF', rc = s.roofC || (hash(id + 'r') < 0.5 ? '#4f4b48' : '#5d5650'), ou = T.obbDir(ring, se.F.d[0], se.F.d[2]);
    if (R === 'hip') T.hipO(ou, Y[n], Math.min(ou.hu, ou.hv) * 0.6, 0.45, rc);
    else if (s.split && T.obbDir(ring, se.F.n[0], se.F.n[2]).hu > 9) {   // the old house in front, a flat-roofed addition behind
      const o2 = T.obbDir(ring, se.F.n[0], se.F.n[2]), fr = T.subO(o2, o2.hu - s.split, o2.hu, -o2.hv, o2.hv), pt = s.pitch ?? 0.75;
      H.ext(RF, '#8e9092', kit.offset(ring, -0.05), Y[n] - 0.2, Y[n] + 0.1); H.ext(TR, '#e9e8e2', kit.offset(ring, 0.08), Y[n] + 0.1, Y[n] + 0.4, [kit.offset(ring, -0.2)]);
      T.gable(fr, Y[n] + 0.4, pt, 0.45, rc, s.mat === 'br' ? BR : SD, col); attic(fr, Y[n] + 0.4, pt, se);
    } else if (s.cross) {   // a roof along the street with a front-facing cross gable over one side (Queen Anne)
      const pt = s.pitch ?? 0.75, wM = s.mat === 'br' ? BR : SD; T.gable(ou, Y[n], pt * 0.8, 0.45, rc, wM, col);
      const o2 = T.obbDir(ring, se.F.n[0], se.F.n[2]), cr = T.subO(o2, -o2.hu * 0.2, o2.hu, -o2.hv, -o2.hv * 0.1);
      T.gable(cr, Y[n], Math.max(pt, ou.hv * pt * 0.8 / cr.hv + 0.1), 0.45, rc, wM, col); attic(cr, Y[n], Math.max(pt, ou.hv * pt * 0.8 / cr.hv + 0.1), se);
    } else { const o2 = R === 'gable' ? ou : T.obbDir(ring, se.F.n[0], se.F.n[2]); T.gable(o2, Y[n], s.pitch ?? 0.75, 0.45, rc, s.mat === 'br' ? BR : SD, col); if (R !== 'gable') attic(o2, Y[n], s.pitch ?? 0.75, se); }
    // porch: deck, posts, shed roof
    if (s.porch !== false) {
      const F = se.F, pw = Math.min(se.L - 0.6, s.porchW ?? 6.0), u0 = mid - pw / 2, u1 = mid + pw / 2, pd = 2.2;
      H.slab(TR, '#b9b3a8', F, u0, u1, 0, 0.5, -pd, 0);
      for (const u of [u0 + 0.15, mid - 0.9, mid + 0.9, u1 - 0.15]) { if (pw < 4 && Math.abs(u - mid) < 1) continue; const q = F.P(u, 0, -pd + 0.15); H.bx(MT, s.trim || '#f2f2ee', q[0] - 0.08, q[0] + 0.08, 0.5, 2.9, q[2] - 0.08, q[2] + 0.08); kit.collideCircle(q[0], q[2], 0.12, 3); }
      H.quad(RF, rc, F.P(u0 - 0.2, 2.95, -pd - 0.3), F.P(u1 + 0.2, 2.95, -pd - 0.3), F.P(u1 + 0.2, 3.5, 0), F.P(u0 - 0.2, 3.5, 0), [F.n[0], 3, F.n[2]]);
      H.fq(TR, s.trim || '#f2f2ee', F, u0 - 0.2, u1 + 0.2, 2.75, 2.95, -pd - 0.3);
      T.railing(F, u0 + 0.2, mid - 0.7, 0.5, -pd + 0.1, s.trim || '#f2f2ee', 0.9);
      T.railing(F, mid + 0.7, u1 - 0.2, 0.5, -pd + 0.1, s.trim || '#f2f2ee', 0.9);
      H.slab(TR, C.conc, F, mid - 0.7, mid + 0.7, 0, 0.25, -pd - 0.7, -pd);
      const c = F.P(mid, 0, -pd / 2), rot = Math.atan2(F.d[2], F.d[0]);
      kit.collideBox(c[0], c[2], pw, pd, -rot, 0.5);
    }
    entryWalk(se, mid, streetDist(se) - 4);
    built.add(id);
  }

  // ================================================================ LATITUDE (608 E University) and LATITUDE WEST (506)
  function latitude(id, n, o) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.15), holes = (f.holes || []).map(h => T.clean(h, 0.15));
    const Y = levels(4.6, 3.0, n), top = Y[n] + 0.8;
    const BRICK = '#88432f', PANEL = '#9fa7ab', STAIR = '#838c91';
    T.tower(ring, holes, {
      Y, par: 0.8, bay: 3.15, courtBay: 4.4, sill: '#d5ccba', frame: '#eef0ec', glass: '#1d262c', headD: 0.6,
      paints: { br: [BR, BRICK], pn: [TR, PANEL], st: [TR, STAIR], bs: [TR, '#cfc6b3'] },
      balc: { in: '#a3aaae', rail: '#596065', d: 1.4 },
      store: { frame: '#2d3134', glass: '#2a3a44', sill: 0.9, canopy: '#30353a', signC: '#f4f2ec' },
      parP: (e, k, nb, below) => (below.p === 'st' ? 'st' : 'pn'),
      cell(fl, e, k, nb, ctx) {
        const topF = fl === n - 1, um = (ctx.u0 + ctx.u1) / 2;
        if (e.court) return fl === 0 ? { t: 'x' } : { p: topF ? 'pn' : 'br', t: k % 3 === 1 ? 'b' : 'w', w: 1.3 };
        const stair = nb > 8 && (k % 9 === 4), balc = nb > 6 && (k % 9 === 2 || k % 9 === 7);
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1);
          if (dn) return { p: 'br', t: 'd', name: dn, w: 2.6 };
          if (o.lobby && o.lobby(e, um, ctx)) return { p: 'st', t: 'd', name: o.lobbyName, w: 2.6 };
          if (o.store && o.store(e, um, ctx)) return { p: 'br', t: 's' };
          if (stair) return { p: 'st', t: 'w', w: 0.9, sill: 1.0 };
          if (facing(e, 'S') || facing(e, 'N')) return { p: 'br', t: 'l', w: 1.9, sill: 1.6, h: 1.0 };
          return { p: 'br', t: 'w', w: 1.3, sill: 1.2 };
        }
        if (stair) return { p: 'st', t: 'w', w: 0.85 };
        if (balc) return { p: topF ? 'pn' : 'br', t: 'b', w: 2.5 };
        return { p: topF ? 'pn' : 'br', t: (k % 2) ? 'w2' : 'w', w: (k % 2) ? 1.85 : 0.95 };
      },
      onEdge(e, F, L, rows, bw) {
        if (e.court) return;
        // precast base, the band over the shop storey, the band under the panel storey, the metal coping
        T.plinth(TR, '#d3cab7', F, L, rows, 0.9, 0.05, 0.03);
        H.slab(TR, '#d3cab7', F, -0.04, L + 0.04, Y[1] - 0.3, Y[1] + 0.05, -0.1, 0);
        H.slab(TR, '#c9c4b9', F, -0.03, L + 0.03, Y[n - 1] - 0.12, Y[n - 1] + 0.06, -0.06, 0);
        H.slab(MT, '#8e979b', F, -0.15, L + 0.15, top - 0.05, top + 0.12, -0.25, 0.3);
        // panel joints on the top storey and the stair bays (one line a storey)
        for (let k = 0; k < rows[0].length; k++) {
          const c = rows[n - 1][k]; if (c.p === 'st') continue;
          H.fq(TR, '#8f979a', F, c.u0, c.u1, Y[n - 1] + 1.55, Y[n - 1] + 1.6, -0.015);
        }
      },
    });
    // podium decks in the courtyards (amenity terraces at the second floor)
    for (const h of holes) {
      H.ext(TR, '#b7b1a5', kit.offset(h, 0.05), Y[1] - 0.3, Y[1]);
      const ob = T.obb(h);
      for (const [u, v] of [[-ob.hu * 0.5, 0], [ob.hu * 0.5, 0]]) { const p = ob.W(u, v); H.cyl(TR, '#8c8579', 0.9, 0.9, 0.55, ob.cx + p[0], Y[1], ob.cz + p[1], 10); H.cyl(TR, '#4d6b35', 0.8, 0.6, 0.45, ob.cx + p[0], Y[1] + 0.55, ob.cz + p[1], 8); }
      const p = ob.W(0, ob.hv * 0.3); H.bx(MT, '#5c5148', ob.cx + p[0] - 1.6, ob.cx + p[0] + 1.6, Y[1], Y[1] + 0.45, ob.cz + p[1] - 0.3, ob.cz + p[1] + 0.3);
    }
    // rooftop: stair / elevator overruns, units, and the pergola terrace
    const ob = T.obb(ring);
    for (const u of [-ob.hu * 0.45, ob.hu * 0.1]) T.overrun(ob, u, -ob.hv * 0.6, 4.2, 5.0, Y[n] + 0.1, 3.0, '#9aa2a6');
    T.roofClutter(ring, Y[n] + 0.12, Math.round(T.area(ring) / 260), rnd, ob);
    if (o.pergola) {
      const [u0, u1] = o.pergola, v0 = -ob.hv + 1.4, v1 = -ob.hv + 7.5, y = Y[n] + 0.12;
      const Pw = (u, v, yy) => { const p = ob.W(u, v); return [ob.cx + p[0], yy, ob.cz + p[1]]; };
      H.ext(TR, '#c9bfae', T.rotRect(ob, u0, u1, v0, v1), y, y + 0.08);
      for (let u = u0 + 0.3; u <= u1 - 0.29; u += (u1 - u0 - 0.6) / Math.max(1, Math.round((u1 - u0) / 3.2))) for (const v of [v0 + 0.3, v1 - 0.3]) { const p = Pw(u, v, 0); H.bx(MT, '#9a5a35', p[0] - 0.12, p[0] + 0.12, y, y + 2.9, p[2] - 0.12, p[2] + 0.12); }
      for (const v of [v0 + 0.3, v1 - 0.3]) H.beam(MT, '#9a5a35', Pw(u0, v, y + 2.95), Pw(u1, v, y + 2.95), 0.2, 0.3);
      for (let u = u0 + 0.2; u <= u1 - 0.2; u += 0.55) H.beam(MT, '#a8653c', Pw(u, v0 - 0.2, y + 3.18), Pw(u, v1 + 0.2, y + 3.18), 0.07, 0.16);
      H.bx(MT, '#3f4245', ...(() => { const p = Pw((u0 + u1) / 2, (v0 + v1) / 2, 0); return [p[0] - 1.2, p[0] + 1.2, y, y + 0.45, p[2] - 0.5, p[2] + 0.5]; })());
    }
    built.add(id);
  }
  safe('Latitude', () => latitude('r15798712', 6, {
    store: (e, um, ctx) => facing(e, 'S') && (ctx.wx > -200 || ctx.wx < -259),
    lobby: (e, um, ctx) => facing(e, 'S') && ctx.u0 <= ctx.L / 2 && ctx.u1 > ctx.L / 2 && ctx.wx > -237 && ctx.wx < -200, lobbyName: 'Latitude',
    pergola: [22, 40],
  }));
  yield;
  safe('Latitude West', () => latitude('r20964020', 5, {
    store: (e, um, ctx) => facing(e, 'S') && ctx.wx < -392,
    lobby: (e, um, ctx) => facing(e, 'S') && ctx.u0 <= 47 && ctx.u1 > 47 && ctx.wx > -360, lobbyName: 'West Garage',
    pergola: [-56, -38],
  }));
  yield;

  // ================================================================ OCTAVE (202 and 210 S Fourth)
  function octave(id, n, seq, entry) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.2), Y = levels(3.7, 3.0, n), top = Y[n] + 1.0;
    T.tower(ring, [], {
      Y, par: 1.0, bay: 3.1, frame: '#eceeea', glass: '#1d2730', headD: 0.5, sill: null,
      paints: { bb: [BR, '#5f4032'], pw: [TR, '#d9dcdb'], po: [TR, '#cd6a49'], pk: [TR, '#4a4e53'], pg: [TR, '#878c90'] },
      store: { frame: '#2b2e31', glass: '#26343d', canopy: '#2f3236', signC: '#eeeeea' },
      parP: (e, k, nb, below) => below.p === 'bb' ? 'pw' : below.p,
      cell(fl, e, k, nb, ctx) {
        const um = (ctx.u0 + ctx.u1) / 2;
        const vol = Math.floor(k / 3), p = seq[(vol + (e.i % 3)) % seq.length];
        if (fl <= 1) {
          if (fl === 0 && entry && entry(e, um, ctx)) return { p: 'bb', t: 'd', name: 'Octave', w: 3.2, head: 0.3, fr: '#2b2e31' };
          return { p: 'bb', t: 'w2', w: 1.7, fr: '#e9e6de' };
        }
        const fr = p === 'po' || p === 'pw' ? '#f1f1ee' : '#2e3236';
        if (p === 'pk' && k % 3 === 1) return { p, t: 'w', w: 0.9, fr };
        return { p, t: (k % 2) ? 'w2' : 'w', w: (k % 2) ? 1.9 : 1.2, fr };
      },
      onEdge(e, F, L, rows) {
        if (e.court) return;
        H.slab(TR, '#c9c2b4', F, -0.04, L + 0.04, Y[2] - 0.25, Y[2] + 0.05, -0.12, 0);   // precast band over the brick
        H.slab(MT, '#3d4145', F, -0.12, L + 0.12, top - 0.05, top + 0.14, -0.22, 0.3);    // dark coping
        // projecting grey frame round a run of three bays in the middle of long faces (storeys 3 to 6)
        if (L > 28) {
          const nb = rows[0].length, k0 = Math.floor(nb / 2) - 1, u0 = rows[0][Math.max(0, k0)].u0, u1 = rows[0][Math.min(nb - 1, k0 + 2)].u1;
          const ya = Y[2], yb = Y[Math.min(n, 6)] + 0.2, d = -0.7, c = '#7f858a';
          H.slab(TR, c, F, u0 - 0.35, u0, ya, yb, d, 0); H.slab(TR, c, F, u1, u1 + 0.35, ya, yb, d, 0);
          H.slab(TR, c, F, u0 - 0.35, u1 + 0.35, yb, yb + 0.4, d, 0); H.slab(TR, c, F, u0 - 0.35, u1 + 0.35, ya - 0.3, ya, d, 0);
          for (let y = Y[3]; y < yb - 1; y += 3.0) H.slab(TR, '#6d7378', F, u0, u1, y - 0.1, y + 0.1, d * 0.6, 0);
        }
        // panel joints, one line a storey, on the panel storeys
        for (let fl = 2; fl < n; fl++) H.fq(TR, '#6f7275', F, 0, L, Y[fl] - 0.03, Y[fl] + 0.03, -0.004);
      },
    });
    const ob = T.obb(ring);
    T.overrun(ob, ob.hu * 0.2, 0, 5, 5.5, Y[n] + 0.1, 3.2, '#4a4e53');
    T.roofClutter(ring, Y[n] + 0.12, Math.round(T.area(ring) / 200), rnd, ob);
    built.add(id);
  }
  safe('Octave 202', () => octave('w1373411256', 7, ['pw', 'po', 'pk', 'pw', 'pg', 'po'], (e, um, ctx) => facing(e, 'W') && ctx.u0 <= 18 && ctx.u1 > 18));
  yield;
  safe('Octave 210', () => octave('w1092960575', 6, ['po', 'pw', 'pk', 'po', 'pg', 'pw'], null));
  yield;

  // ================================================================ 408 E WHITE (MHM Properties)
  safe('MHM', () => {
    const id = 'w513188280', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 6, Y = levels(3.5, 3.0, n), top = Y[n] + 1.0, es = T.edges(ring);
    const front = es.find(e => facing(e, 'N'));
    T.tower(ring, [], {
      Y, par: 1.0, bay: 3.0, frame: '#ecebe6', glass: '#1e272d', sill: null,
      paints: { ck: [BR, '#3c3e43'], bf: [BR, '#c8b48f'], gl: [TR, '#d9d6cd'] },
      balc: { rail: '#ecebe6', slab: '#d4d0c6', d: 1.4 },
      store: { frame: '#2d3134', glass: '#2a3943', canopy: '#e8e6df' },
      cell(fl, e, k, nb, ctx) {
        const mid = Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < (ctx.u1 - ctx.u0) * 0.51;
        if (same(e, front)) {
          if (fl === 0) return mid ? { p: 'ck', t: 'd', w: 2.6, name: '408' } : (k % 3 === 1 ? { p: 'ck', t: 'g', w: 2.6 } : { p: 'ck', t: 's' });
          if (mid) return { p: 'ck', t: 'w2', w: 1.7, sill: 0.1, head: 0.35 };
          return { p: 'ck', t: 'w2', w: 2.0 };
        }
        if (fl === 0) return { p: 'bf', t: k % 2 ? 'g' : 'w', w: 2.4 };
        if (k % 4 === 1) return { p: 'bf', t: 'bp', w: 1.7, bw: 2.6 };
        return { p: 'bf', t: 'w', w: 1.3 };
      },
      onEdge(e, F, L, rows) {
        const c = same(e, front) ? '#e4e1d8' : '#d6cfbf';
        for (let fl = 1; fl < n; fl++) H.slab(TR, c, F, -0.03, L + 0.03, Y[fl] - 0.18, Y[fl] + 0.12, -0.07, 0);
        H.slab(TR, '#e4e1d8', F, -0.1, L + 0.1, top - 0.3, top + 0.12, -0.2, 0.3);
        if (!same(e, front)) return;
        // the centre stack of curved balconies and its curved roof cap
        const um = L / 2, P0 = F.P(um, 0, 0), r = 1.9, rot = Math.atan2(F.n[0], F.n[2]);
        const half = (y0, y1, rr, col, M = TR) => { const g = new THREE.CylinderGeometry(rr, rr, y1 - y0, 12, 1, false, -Math.PI / 2, Math.PI); g.rotateY(rot); g.translate(P0[0], (y0 + y1) / 2, P0[2]); H.add(M, g, col); };
        for (let fl = 1; fl < n; fl++) {
          half(Y[fl] - 0.2, Y[fl], r, '#e2dfd6');
          for (let i = 0; i < 6; i++) {
            const a0 = -Math.PI / 2 + i / 6 * Math.PI, a1 = -Math.PI / 2 + (i + 1) / 6 * Math.PI;
            const q = (a, yy) => [P0[0] + Math.sin(a + rot) * (r - 0.05), yy, P0[2] + Math.cos(a + rot) * (r - 0.05)];
            H.beam(MT, '#efefec', q(a0, Y[fl] + 1.02), q(a1, Y[fl] + 1.02), 0.06, 0.06);
            H.quad(MT, '#d5d7d6', q(a0, Y[fl] + 0.1), q(a1, Y[fl] + 0.1), q(a1, Y[fl] + 0.98), q(a0, Y[fl] + 0.98), [Math.sin((a0 + a1) / 2 + rot), 0, Math.cos((a0 + a1) / 2 + rot)]);
          }
        }
        half(top - 0.2, top + 0.55, r + 0.3, '#e8e6df');
        // stone-clad ground floor piers
        T.plinth(TR, '#bdb6a6', F, L, rows, 0.8, 0.05);
      },
    });
    const ob = T.obb(ring); T.overrun(ob, 0, 0, 4, 5, Y[n] + 0.1, 2.8, '#c8b48f'); T.roofClutter(ring, Y[n] + 0.12, 3, rnd, ob);
    built.add(id);
  });
  yield;

  // ================================================================ 401 and 407 E UNIVERSITY (Hardwick)
  function hardwick(id, n) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), Y = levels(3.5, 2.9, n), top = Y[n] + 0.4, es = T.edges(ring);
    const front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    const navy = (e, k, nb) => nb >= 5 ? (k >= Math.floor(nb * 0.3) && k < Math.ceil(nb * 0.7)) : e.L < 10;
    T.tower(ring, [], {
      Y, par: 0.4, bay: 3.0, frame: '#f2f2ee', glass: '#1d252b', sill: null,
      paints: { wh: [TR, '#e9e9e4'], nv: [TR, '#2c3342'], cm: [TR, '#e1e0da'], dk: [TR, '#303336'] },
      balc: { rail: '#f0f0ec', slab: '#e6e6e1', glassRail: true, d: 1.5 },
      store: { frame: '#1f2225', glass: '#25333c', canopy: false },
      cell(fl, e, k, nb, ctx) {
        const nvB = navy(e, k, nb), p = nvB ? 'nv' : 'wh';
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'dk', t: 'd', name: dn };
          if (same(e, front)) return { p: nvB ? 'dk' : 'cm', t: k % 3 === 2 ? 'n' : 's' };
          return { p: 'cm', t: 'w', w: 1.2, sill: 1.1 };
        }
        if (!nvB && (k % 3 === 1) && e.L > 9) return { p, t: 'bp', w: 1.7, bw: 2.7 };
        return { p, t: 'w', w: nvB ? 1.0 : 1.3, fr: '#f2f2ee' };
      },
      onEdge(e, F, L, rows) {
        // lap siding lines on the navy parts, a white fascia, false gables over the navy wings on the street face
        for (let k = 0; k < rows[1].length; k++) {
          const c = rows[1][k]; if (c.p !== 'nv') continue;
          for (let y = Y[1] + 0.3; y < top - 0.1; y += 0.3) H.fq(TR, '#3a4252', F, c.u0, c.u1, y - 0.02, y, -0.008);
        }
        H.slab(TR, '#f4f4f0', F, -0.15, L + 0.15, top - 0.25, top + 0.15, -0.3, 0.2);
        if (same(e, front)) {
          let a = -1, b = -1; rows[1].forEach((c, k) => { if (c.p === 'nv') { if (a < 0) a = c.u0; b = c.u1; } });
          if (a >= 0) {
            const um = (a + b) / 2, rise = (b - a) * 0.22;
            H.tri(TR, '#2c3342', F.P(a, top + 0.15, 0), F.P(b, top + 0.15, 0), F.P(um, top + 0.15 + rise, 0), F.n);
            for (const s of [a - 0.3, b + 0.3]) H.beam(TR, '#f4f4f0', F.P(s, top + 0.05, -0.15), F.P(um, top + 0.25 + rise, -0.15), 0.3, 0.25, F.n);
            // the roof slopes behind the gable
            const D = 6;
            H.quad(RF, '#4b4f55', F.P(a - 0.3, top + 0.15, 0), F.P(um, top + 0.15 + rise, 0), F.P(um, top + 0.15 + rise, D), F.P(a - 0.3, top + 0.15, D), [-F.d[0], 1, -F.d[2]]);
            H.quad(RF, '#4b4f55', F.P(um, top + 0.15 + rise, 0), F.P(b + 0.3, top + 0.15, 0), F.P(b + 0.3, top + 0.15, D), F.P(um, top + 0.15 + rise, D), [F.d[0], 1, F.d[2]]);
            H.tri(TR, '#2c3342', F.P(a, top + 0.15, D), F.P(um, top + 0.15 + rise, D), F.P(b, top + 0.15, D), [-F.n[0], 0, -F.n[2]]);
          }
          // gravel bed with boulders along the street face
          for (let u = 2; u < L - 2; u += 4.5 + rnd() * 2) { const p = F.P(u, 0, -1.6 - rnd()); H.add(TR, new THREE.DodecahedronGeometry(0.35 + rnd() * 0.3, 0).translate(p[0], 0.2, p[2]), '#7e786e'); }
        }
      },
    });
    T.roofClutter(ring, Y[n] + 0.12, 4, rnd);
    built.add(id);
  }
  safe('401 Hardwick', () => hardwick('w619863663', 5));
  yield;
  safe('407 Hardwick', () => hardwick('w619863664', 5));
  yield;

  // ================================================================ 501 E UNIVERSITY (State Farm on the ground floor)
  safe('501 E University', () => {
    const id = 'w867806191', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.6), n = 5, Y = levels(4.0, 3.0, n), top = Y[n] + 0.6;
    T.tower(ring, [], {
      Y, par: 0.6, bay: 3.0, frame: '#2b2e31', glass: '#1d252b', sill: '#5a5b5e',
      paints: { ck: [BR, '#444347'], rb: [BR, '#a03f2d'], gf: [TR, '#3a3b3e'] },
      store: { frame: '#1e2023', glass: '#28363f', canopy: '#2b2d30', signC: '#f3f1ea' },
      cell(fl, e, k, nb, ctx) {
        const red = nb >= 5 ? (k === 1 || k === nb - 2) : k === 0;
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'gf', t: 'd', name: dn };
          if (facing(e, 'N')) return { p: 'gf', t: 's' };
          return { p: 'ck', t: k % 2 ? 'g' : 'w', w: 1.2 };
        }
        return { p: red ? 'rb' : 'ck', t: red ? 'w2' : 'w', w: red ? 1.8 : 1.15 };
      },
      onEdge(e, F, L) { H.slab(MT, '#2d2f32', F, -0.1, L + 0.1, top - 0.1, top + 0.14, -0.15, 0.3); H.slab(TR, '#77787a', F, -0.04, L + 0.04, Y[1] - 0.25, Y[1] + 0.05, -0.1, 0); },
    });
    T.roofClutter(ring, Y[n] + 0.12, 3, rnd);
    built.add(id);
  });
  yield;

  // ================================================================ 505 E CLARK (buff brick, balconies, garage ramp, timber gable)
  safe('505 E Clark', () => {
    const id = 'r3795330', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), holes = (f.holes || []).map(h => T.clean(h, 0.3)), n = 5, Y = levels(2.9, 2.85, n), top = Y[n] + 0.6;
    const es = T.edges(ring), front = es.filter(e => facing(e, 'S')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, holes, {
      Y, par: 0.6, bay: 3.0, frame: '#efebe2', glass: '#1e262b', sill: '#d9cdb7',
      paints: { bf: [BR, '#c9a882'], gr: [TR, '#9e9488'] },
      balc: { rail: '#5a4434', slab: '#cfc6b6', d: 1.5 },
      cell(fl, e, k, nb, ctx) {
        if (e.court) return { p: 'bf', t: 'w', w: 1.0 };
        const mid = Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < 3.2;
        if (fl === 0) {
          if (same(e, front)) return mid ? { p: 'gr', t: 'g', w: 5.2, h: 2.4 } : { p: 'gr', t: 'w', w: 1.0, sill: 1.4 };
          return { p: 'gr', t: 'w', w: 1.0, sill: 1.4 };
        }
        if (same(e, front) && mid) return { p: 'bf', t: 'bp', w: 1.8, bw: 4.6 };
        return { p: 'bf', t: 'w', w: 1.25 };
      },
      onEdge(e, F, L) {
        if (!same(e, front)) return;
        // timber gable over the balcony stack, the garage ramp
        const um = L / 2, w = 7.5, rise = 3.2;
        H.tri(TR, '#6a4a34', F.P(um - w / 2, top, -0.4), F.P(um + w / 2, top, -0.4), F.P(um, top + rise, -0.4), F.n);
        for (let i = 0; i < 4; i++) { const t = i / 4; H.fq(TR, '#4c3527', F, um - w / 2 * (1 - t) - 0.1, um + w / 2 * (1 - t) + 0.1, top + rise * t, top + rise * t + 0.12, -0.42); }
        for (const s of [-1, 1]) H.beam(TR, '#4c3527', F.P(um + s * (w / 2 + 0.3), top - 0.1, -0.5), F.P(um, top + rise + 0.2, -0.5), 0.35, 0.3, F.n);
        H.quad(RF, '#5a514a', F.P(um - w / 2 - 0.3, top, -0.4), F.P(um, top + rise, -0.4), F.P(um, top + rise, 6), F.P(um - w / 2 - 0.3, top, 6), [-F.d[0], 1, -F.d[2]]);
        H.quad(RF, '#5a514a', F.P(um, top + rise, -0.4), F.P(um + w / 2 + 0.3, top, -0.4), F.P(um + w / 2 + 0.3, top, 6), F.P(um, top + rise, 6), [F.d[0], 1, F.d[2]]);
        H.slab(TR, '#bdb7ab', F, um - 3.4, um - 2.6, 0, 0.9, -6, 0); H.slab(TR, '#bdb7ab', F, um + 2.6, um + 3.4, 0, 0.9, -6, 0);
        H.hq(TR, '#6f6d69', F, um - 2.6, um + 2.6, 0.05, -6, 0, 1);
      },
    });
    built.add(id);
  });
  yield;

  // ================================================================ 405 E CLARK (two new townhouse blocks)
  safe('405 E Clark', () => {
    const id = 'w286198554', f = fp(id); if (!f) return;
    const o = T.obb(T.clean(f.outer)), gap = 2.6;
    // the long axis runs north-south; split across x into two blocks
    const ex = Math.abs(Math.cos(o.ang)) > 0.7;   // long side along x?
    const blocks = ex ? [[-o.hu, -gap / 2, -o.hv, o.hv], [gap / 2, o.hu, -o.hv, o.hv]] : [[-o.hu, o.hu, -o.hv, -gap / 2], [-o.hu, o.hu, gap / 2, o.hv]];
    blocks.forEach((bk, bi) => {
      const ring = T.rotRect(o, ...bk), Y = [0, 3.4, 6.4, 9.4], top = Y[3] + 0.3;
      const es = T.edges(ring), front = es.find(e => facing(e, 'S'));
      T.tower(ring, [], {
        Y, par: 0.3, bay: 3.3, frame: '#2d3033', glass: '#1d252b', sill: null,
        paints: { db: [BR, '#3e3c3d'], tp: [TR, '#8f8279'], tl: [TR, '#13797b'], ts: [TR, '#a3968b'] },
        store: { frame: '#26292b', glass: '#25323a', canopy: '#2a2c2e' },
        cell(fl, e, k, nb, ctx) {
          const corner = same(e, front) && (bi === 0 ? k === 0 : k === nb - 1);
          if (fl === 0) return same(e, front) && k === Math.floor(nb / 2) ? { p: 'db', t: 'd', w: 1.6, dw: 1.0, head: 0.8 } : { p: 'db', t: 'w', w: 1.4, sill: 0.9 };
          if (corner) return { p: 'tl', t: 'w2', w: 1.9 };
          return { p: k % 3 === 1 ? 'ts' : 'tp', t: k % 2 ? 'w2' : 'w', w: k % 2 ? 1.9 : 1.0 };
        },
        onEdge(e, F, L) {
          for (let y = Y[1] + 0.25; y < top; y += 0.25) if (same(e, front) || e.L > 20) H.fq(TR, '#7d726a', F, 0, L, y - 0.012, y, -0.004);
          H.slab(MT, '#2a2b2d', F, -0.05, L + 0.05, Y[1] - 0.1, Y[1] + 0.15, -0.9, 0);    // the canopy over the ground floor
        },
      });
      H.ext(MT, '#2c2d2f', kit.offset(ring, 0.7), top - 0.05, top + 0.35, [kit.offset(ring, -0.05)]);   // overhanging roof edge
      if (front) { const p = front.F.P(front.L / 2, 0, 0); void p; entryWalk(front, front.L / 2, streetDist(front) - 4); }
    });
    // bike racks between the walks are bike-racks.js's; a strip of gravel and young trees along Clark
    built.add(id);
  });
  yield;

  // ================================================================ 504 E STOUGHTON (slim white tower)
  safe('504 E Stoughton', () => {
    const id = 'w513154494', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 6, Y = levels(3.4, 3.0, n), top = Y[n] + 0.8;
    T.tower(ring, [], {
      Y, par: 0.8, bay: 3.0, frame: '#2d3134', glass: '#1d252b', sill: null,
      paints: { wp: [TR, '#eef0ee'], gs: [TR, '#9aa0a4'], ob: [TR, '#c66a3d'] },
      store: { frame: '#2a2d30', glass: '#26343d', canopy: '#2c2f32' },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) return facing(e, 'S') && k === Math.floor(nb / 2) ? { p: 'ob', t: 'd', w: 2.2, name: '504' } : { p: 'ob', t: 'w', w: 1.6, sill: 0.6 };
        const grey = nb >= 3 ? k === nb - 1 : false;
        return { p: grey ? 'gs' : 'wp', t: 'w', w: grey ? 1.0 : 1.3 };
      },
      onEdge(e, F, L, rows) {
        for (const c of rows[1]) if (c.p === 'gs') for (let u = c.u0 + 0.15; u < c.u1; u += 0.3) H.fq(TR, '#878d91', F, u - 0.012, u + 0.012, Y[1], top, -0.005);
        H.slab(MT, '#3a3d40', F, -0.1, L + 0.1, top - 0.08, top + 0.1, -0.15, 0.3);
      },
    });
    built.add(id);
  });
  yield;

  // ================================================================ 204 S FIFTH (siding over tuck-under parking)
  safe('204 S Fifth', () => {
    const id = 'w521856714', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 5, Y = levels(2.8, 2.95, n), top = Y[n] + 0.5;
    T.tower(ring, [], {
      Y, par: 0.5, bay: 3.2, frame: '#f2f1ec', glass: '#1e262b', sill: null,
      paints: { sd: [TR, '#c9bb9f'], st: [TR, '#8f877b'] },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) return facing(e, 'N') || facing(e, 'S') ? { p: 'st', t: 'w', w: 1.0, sill: 1.3 } : { p: 'st', t: 'g', w: 2.7, h: 2.5 };
        return { p: 'sd', t: k % 3 === 1 ? 'w2' : 'w', w: k % 3 === 1 ? 1.9 : 1.1 };
      },
      onEdge(e, F, L) { for (let y = Y[1] + 0.25; y < top; y += 0.25) H.fq(TR, '#b8aa8f', F, 0, L, y - 0.012, y, -0.004); H.slab(TR, '#efede6', F, -0.1, L + 0.1, top - 0.25, top + 0.1, -0.25, 0.2); },
    });
    built.add(id);
  });
  yield;

  // ================================================================ low commercial buildings
  // simple(id, o): one or two storeys, paints, a sign band, shop doors from DOORS, storefronts on the faces named in o.store
  function simple(id, o) {
    const f = fp(id); if (!f) return null;
    const ring = T.clean(f.outer, 0.3), Y = o.Y || [0, o.h || 4.6], n = Y.length - 1, par = o.par ?? 1.0, top = Y[n] + par;
    const r = T.tower(ring, [], {
      Y, par, bay: o.bay || 3.2, frame: o.frame || '#2b2e31', glass: o.glass || '#1e272d', sill: o.sill || null, lo: o.lo,
      paints: o.paints, balc: o.balc, store: o.storeOpt || { frame: '#2b2e31', glass: '#2a3943', canopy: o.canopy || '#2f3336', signC: o.signC || '#f3f1ea' },
      parP: o.parP,
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) { const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: o.doorP || o.p0, t: 'd', name: o.noName ? null : dn, w: o.doorW || 3.0 }; }
        return o.cell(fl, e, k, nb, ctx);
      },
      onEdge(e, F, L, rows, bw) {
        if (o.band) H.slab(o.band[0], o.band[1], F, -0.08, L + 0.08, top - (o.band[2] ?? 0.9), top + 0.06, -(o.band[3] ?? 0.12), 0);
        if (o.onEdge) o.onEdge(e, F, L, rows, bw);
      },
    });
    built.add(id);
    return { ring, top, r };
  }

  // the 500-block strip on University (Yatai, Foundation Repair, Food & Liquor, JB Hawks) and its parking lot
  safe('500 block strip', () => {
    const s = simple('w523951920', {
      h: 4.4, par: 1.6, p0: 'ef', paints: { ef: [TR, '#c9b08a'], bk: [BR, '#8d5a40'] }, band: [TR, '#7b5a3f', 1.1, 0.25], canopy: '#6c4a33', signC: '#3a291d',
      cell: (fl, e, k) => (facing(e, 'N') ? { p: 'ef', t: k % 4 === 3 ? 'n' : 's' } : { p: 'bk', t: 'n' }),
    });
    if (!s) return;
    // (the lot in front, its stripes and cars are streets-campustown.js's)
  });
  yield;

  // U-Haul self-storage: ribbed metal, overhead doors, the mural, trucks in the yard
  safe('U-Haul', () => {
    const s = simple('w286198564', {
      h: 7.6, par: 0.5, p0: 'mw', paints: { mw: [TR, '#e7e8e4'], mb: [TR, '#a9cfe0'], mt: [TR, '#d8b98c'] }, noName: true,
      cell: (fl, e, k, nb, ctx) => {
        const p = ctx.wx < -655 ? 'mt' : (k % 5 === 2 ? 'mb' : 'mw');
        if (facing(e, 'S') && k % 4 === 1) return { p, t: 'od', w: 3.6, h: 4.0 };
        if (facing(e, 'S') && k % 4 === 3) return { p, t: 'd', w: 1.2, dw: 1.0, head: 4.6 };
        return { p, t: 'n' };
      },
      onEdge: (e, F, L) => {
        for (let u = 0.2; u < L; u += 0.45) H.fq(TR, '#c9cbc7', F, u - 0.03, u + 0.03, 0.15, 7.9, -0.006);   // ribs
        if (facing(e, 'S') && L > 40) { T.signBoard(F, 'U-HAUL', L * 0.62, 5.2, 1.2, '#e8e9e5', '#d9531f', -0.08, 0.5, 0.25); T.sign(F, 'SELF STORAGE', L * 0.62, 4.5, 0.45, '#3b4b6b', -0.1); }
        if (facing(e, 'E') || facing(e, 'W')) T.sign(F, 'U-HAUL', L / 2, 5.4, 1.1, '#d9531f', -0.03);
        if (facing(e, 'S') && L > 40) {   // the retail corner on University: a red stripe and MOVING SUPPLIES lettering over orange-lit windows
          const a = L * 0.5 - 17, b = L * 0.5 - 1;
          H.fq(TR, '#f2f1ec', F, a, b, 0.15, 7.9, -0.02); H.fq(TR, '#c8302a', F, a, b, 5.6, 6.0, -0.03);
          T.sign(F, 'MOVING SUPPLIES  BOXES', (a + b) / 2, 6.25, 0.55, '#c8302a', -0.04);
          for (let i = 0; i < 3; i++) { const u = a + 2.4 + i * 5.6; H.fq(MT, '#2b2e31', F, u - 1.6, u + 1.6, 0.6, 3.6, -0.03); H.fq(GL, '#c9733a', F, u - 1.45, u + 1.45, 0.75, 3.45, -0.04); }
        }
      },
    });
    if (!s) return;
    // box trucks in the yard south of the building (white cab, orange-and-white box, no logos)
    const truck = (x, z, ang, len = 7.5) => {
      const c = Math.cos(ang), sn = Math.sin(ang), P = (u, v) => [x + u * c - v * sn, z + u * sn + v * c];
      const bx = (u0, u1, y0, y1, hw, col, M = MT) => { const g = kit.box(u1 - u0, y1 - y0, hw * 2, (u0 + u1) / 2, y0, 0); g.rotateY(-ang); g.translate(x, 0, z); H.add(M, g, col); };
      bx(-len / 2, len / 2 - 2.0, 1.0, 3.6, 1.2, '#f1f1ed'); bx(-len / 2, len / 2 - 2.0, 2.6, 3.55, 1.22, '#d9531f');
      bx(len / 2 - 2.0, len / 2, 0.55, 2.4, 1.1, '#f1f1ed'); bx(len / 2 - 1.2, len / 2 - 0.15, 1.6, 2.3, 1.12, '#1f272d', GL);
      bx(-len / 2 + 0.3, len / 2 - 0.3, 0.25, 0.95, 1.0, '#2a2c2e');
      for (const u of [-len / 2 + 1.2, len / 2 - 1.1]) for (const v of [-1.05, 1.05]) { const p = P(u, v); const g = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 8); g.rotateX(Math.PI / 2); g.rotateY(-ang); g.translate(p[0], 0.45, p[1]); H.add(MT, g, '#1c1d1f'); }
      const p = P(0, 0); kit.collideBox(p[0], p[1], len, 2.4, ang, 3.6);
    };
    for (let i = 0; i < 5; i++) truck(-676 + i * 3.6, -1046.5 - (i % 2) * 0.3, -Math.PI / 2, 7.2);
    truck(-600, -1046, 0, 6.2);
    for (let i = 0; i < 4; i++) cars.push({ x: -628 + i * 2.8, z: -1046, ang: Math.PI / 2 });
  });
  yield;

  // AutoZone
  safe('AutoZone', () => {
    simple('w546353377', {
      h: 5.2, par: 1.2, p0: 'wh', paints: { wh: [TR, '#e9e8e3'], gy: [TR, '#b9bab6'] }, band: [TR, '#c8202a', 1.0, 0.18], noName: true,
      cell: (fl, e, k, nb, ctx) => (facing(e, 'N') ? (Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < 1.7 ? { p: 'wh', t: 'd', w: 3.2 } : { p: 'wh', t: k % 2 ? 's' : 'n' }) : { p: 'gy', t: 'n' }),
      onEdge: (e, F, L) => { H.slab(TR, '#e2762a', F, -0.08, L + 0.08, 5.45, 5.6, -0.2, 0); if (facing(e, 'N')) T.sign(F, 'AUTOZONE', L / 2, 5.55, 0.62, '#f5f5f2', -0.22); },
    });
  });
  yield;

  // Circle K (the store; the pump canopy is mapped separately)
  safe('Circle K', () => simple('w292815767', {
    h: 4.4, par: 0.9, p0: 'wh', paints: { wh: [TR, '#ecebe6'], rd: [TR, '#c62a24'] }, band: [TR, '#c62a24', 0.9, 0.2], signC: '#ffffff', canopy: '#c62a24',
    cell: (fl, e, k) => (facing(e, 'E') || facing(e, 'N') ? { p: 'wh', t: 's' } : { p: 'wh', t: 'n' }),
  }));
  yield;
  // Car-X: tan block with service bays under a black barrel awning
  safe('Car-X', () => simple('w286198546', {
    h: 4.8, par: 0.8, p0: 'tn', paints: { tn: [BR, '#b89c78'], gy: [TR, '#cfcbc2'] }, band: [TR, '#3b3b3c', 0.6, 0.15],
    cell: (fl, e, k, nb) => (facing(e, 'N') ? { p: 'tn', t: k === 0 ? 's' : 'od', w: 3.4, h: 3.8, col: '#dfe3e6' } : { p: 'tn', t: 'n' }),
  }));
  yield;
  // Far East Grocery: a brick box under a sea-blue mural
  safe('Far East Grocery', () => simple('w286198552', {
    h: 4.6, par: 0.8, p0: 'mu', paints: { mu: [TR, '#79aac4'], bk: [BR, '#8e4b37'] }, canopy: '#b52b25', signC: '#fff4e0',
    cell: (fl, e) => ({ p: facing(e, 'E') || facing(e, 'S') ? 'mu' : 'bk', t: 'n' }),
    onEdge: (e, F, L) => {
      if (!(facing(e, 'E') || facing(e, 'S'))) return;
      // mural: a pale sky band, waves, a boat, a figure (simple painted shapes)
      H.fq(TR, '#c4dde6', F, 0.1, L - 0.1, 3.4, 5.3, -0.01);
      for (let u = 0.5; u < L - 1; u += 2.4) H.fq(TR, '#3f7aa3', F, u, u + 1.6, 0.6 + (u % 3) * 0.2, 1.0 + (u % 3) * 0.2, -0.012);
      for (let u = 1.5; u < L - 2; u += 5.3) { T.disc(F, u, 2.6, 0.55, '#f2efe6', -0.013, 10); H.quad(TR, '#2f4a66', F.P(u + 0.4, 2.4, -0.013), F.P(u + 2.6, 2.2, -0.013), F.P(u + 2.8, 2.7, -0.013), F.P(u + 0.4, 2.85, -0.013), F.n); }
      H.fq(TR, '#e9d9b8', F, L * 0.3, L * 0.3 + 0.8, 1.2, 4.2, -0.012); H.fq(TR, '#6b4a2f', F, L * 0.12, L * 0.12 + 2.2, 1.6, 2.0, -0.012);
    },
  }));
  yield;
  // Eastern Engineering, The HDF Group (tan split-face block offices)
  safe('Eastern Engineering', () => simple('w619863671', {
    h: 4.4, par: 0.8, p0: 'sf', paints: { sf: [TR, '#a8977f'], bd: [TR, '#8c7b66'] }, band: [TR, '#8c7b66', 0.8, 0.08],
    cell: (fl, e, k) => ({ p: 'sf', t: facing(e, 'S') ? 's' : 'w', w: 1.2, sill: 1.2 }),
  }));
  yield;
  safe('HDF Group', () => simple('w619863672', {
    h: 4.2, par: 1.0, p0: 'sf', paints: { sf: [TR, '#b3a48e'], bd: [TR, '#8f806c'] }, band: [TR, '#8f806c', 1.0, 0.06],
    cell: (fl, e, k, nb, ctx) => ({ p: 'sf', t: facing(e, 'S') ? (k % 3 === 0 ? 's' : 'w') : 'w', w: 0.9, sill: 1.1, head: 1.6 }),
    onEdge: (e, F, L) => { if (facing(e, 'S') && L > 20) H.slab(TR, '#99897a', F, L * 0.25, L * 0.75, 5.2, 6.6, 2.0, 6.0); },
  }));
  yield;
  // College Chefs (411 E Park): brick below, beige siding above, a hipped roof with deep eaves
  safe('College Chefs', () => {
    const s = simple('w284332675', {
      Y: [0, 3.4, 6.4], par: 0, p0: 'bk', paints: { bk: [BR, '#7d3a2e'], sd: [TR, '#d6c9a8'] }, frame: '#2a2c2e', doorW: 2.0,
      cell: (fl, e, k) => ({ p: fl === 0 ? 'bk' : 'sd', t: 'w2', w: 1.6, sill: fl === 0 ? 1.0 : 0.9, fr: '#2a2c2e' }),
      onEdge: (e, F, L, rows) => T.plinth(TR, '#c9b48e', F, L, rows, 0.7, 0.06, 0.05),
    });
    if (s) { const o = T.obb(s.ring); H.hip(RF, '#5a5550', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 6.4, 2.2, 1.0); }
  });
  yield;
  // Planned Parenthood (302 E Stoughton): a tall single storey of red brick with small high windows
  safe('Planned Parenthood', () => simple('w286198562', {
    h: 6.4, par: 0.6, p0: 'bk', paints: { bk: [BR, '#8f4636'] }, doorW: 2.0, noName: false,
    cell: (fl, e, k) => ({ p: 'bk', t: k % 2 ? 'w' : 'n', w: 0.8, sill: 4.4, head: 0.9 }),
  }));
  yield;
  // 302 E University: a little orange-and-white storefront building
  safe('302 E University', () => simple('w546353378', {
    h: 4.2, par: 0.9, p0: 'wh', paints: { wh: [TR, '#eceae4'], or: [TR, '#e0682b'] }, band: [TR, '#e0682b', 0.9, 0.15],
    cell: (fl, e, k) => (facing(e, 'N') || facing(e, 'E') ? { p: 'wh', t: k % 3 === 2 ? 'od' : 's', w: 3.0, h: 3.2 } : { p: 'wh', t: 'n' }),
  }));
  yield;
  // Bethel AME Church: red brick, hipped shingle roof, a front gable over the entry
  safe('Bethel AME', () => {
    const id = 'w284332667', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), es = T.edges(ring), front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, [], {
      Y: [0, 3.6], par: 0, bay: 3.0, frame: '#f1f0ec', paints: { bk: [BR, '#9a4632'] }, roof: false, sill: '#d8d2c6',
      cell: (fl, e, k, nb, ctx) => (same(e, front) && k === Math.floor(nb / 2) ? { p: 'bk', t: 'd', w: 2.0, dw: 1.6, head: 0.3, fr: '#6b3a26' } : { p: 'bk', t: 'w', w: 1.1, sill: 0.9, head: 0.5 }),
    });
    const o = T.obb(ring);
    H.hip(RF, '#6a6a68', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 3.6, 2.4, 0.5);
    if (front) {
      const F = front.F, um = front.L / 2, w = 5.2, d = 3.0;
      H.slab(BR, '#9a4632', F, um - w / 2, um + w / 2, 0, 3.6, -d, 0);
      const yt = 3.6 + w / 2 * 0.75;
      H.tri(TR, '#efece4', F.P(um - w / 2, 3.6, -d), F.P(um + w / 2, 3.6, -d), F.P(um, yt, -d), F.n);
      H.quad(RF, '#6a6a68', F.P(um - w / 2 - 0.3, 3.4, -d - 0.3), F.P(um, yt + 0.1, -d - 0.3), F.P(um, yt + 0.1, 0.5), F.P(um - w / 2 - 0.3, 3.4, 0.5), [-F.d[0], 1, -F.d[2]]);
      H.quad(RF, '#6a6a68', F.P(um, yt + 0.1, -d - 0.3), F.P(um + w / 2 + 0.3, 3.4, -d - 0.3), F.P(um + w / 2 + 0.3, 3.4, 0.5), F.P(um, yt + 0.1, 0.5), [F.d[0], 1, F.d[2]]);
      H.fq(MT, '#efece4', F, um - 1.05, um + 1.05, 0.18, 2.6, -d - 0.01); H.door(F, um, -d - 0.02, { w: 1.8, h: 2.27, y0: 0.18, wood: true, flat: 0.4, frame: '#6b3a26', pullC: '#b08d4a' });
      T.sign(F, 'BETHEL A.M.E. CHURCH', um, 2.75, 0.22, '#f4f0e6', -d - 0.03);
      H.slab(TR, C.conc, F, um - 1.6, um + 1.6, 0, 0.18, -d - 1.2, -d);
      for (const s of [-1, 1]) { const p = F.P(um + s * (w / 2 - 0.2), 0, -d / 2); void p; }
      const c = F.P(um, 0, -d / 2); kit.collideBox(c[0], c[2], w, d, -Math.atan2(F.d[2], F.d[0]), 3.6);
      entryWalk(front, um, streetDist(front) - 4 - d);
    }
    built.add(id);
  });
  yield;

  // ================================================================ round 11: University Avenue west of Fourth, and Park Street
  // 209 E University (2020s): four storeys over shops; boxes of white and light grey panel in two- and three-bay groups,
  // dark-framed four-light windows, a charcoal ground storey of storefront glass on University
  safe('209 E University', () => {
    const id = 'w911416469', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), n = 4, Y = levels(4.6, 3.15, n), top = Y[n] + 0.7;
    T.tower(ring, [], {
      Y, par: 0.7, bay: 3.2, frame: '#2b2e31', glass: '#1d262c', sill: null,
      paints: { wh: [TR, '#e5e6e5'], lg: [TR, '#bfc2c3'], ch: [TR, '#3b3e42'] },
      store: { frame: '#26292c', glass: '#2a3943', canopy: false, signC: '#f2f0ea' },
      parP: (e, k, nb, below) => below.p,
      cell(fl, e, k, nb, ctx) {
        const grp = Math.floor((k + (e.i % 2)) / (e.i % 3 === 0 ? 2 : 3)), p = grp % 2 ? 'lg' : 'wh';
        if (fl === 0) { if (facing(e, 'N')) return k % 5 === 2 ? { p: 'ch', t: 'd', w: 2.2, name: null } : { p: 'ch', t: 's' }; return { p: 'ch', t: k % 4 === 1 ? 'g' : 'w', w: 2.6, h: 3.4, sill: 1.0 }; }
        return { p, t: 'w2', w: Math.min(2.4, ctx.u1 - ctx.u0 - 0.5), sill: 0.6, head: 0.45 };
      },
      onEdge(e, F, L, rows) {
        H.slab(MT, '#2f3236', F, -0.1, L + 0.1, top - 0.05, top + 0.1, -0.2, 0.3);
        H.slab(TR, '#3b3e42', F, -0.05, L + 0.05, Y[1] - 0.25, Y[1] + 0.05, -0.25, 0);
        // the joints between panel boxes: thin dark reveals where the paint changes
        for (let k = 1; k < rows[1].length; k++) if (rows[1][k].p !== rows[1][k - 1].p) H.fq(TR, '#55595d', F, rows[1][k].u0 - 0.06, rows[1][k].u0 + 0.06, Y[1], top, -0.012);
        for (let fl = 2; fl < n; fl++) H.fq(TR, '#9c9fa1', F, 0, L, Y[fl] - 0.03, Y[fl] + 0.03, -0.006);
      },
    });
    T.roofClutter(ring, Y[n] + 0.12, 8, rnd);
    built.add(id);
  });
  yield;
  // Arrow Ambulance (Carle) on University at Second: a single storey of red brick offices and a taller tan block garage
  safe('Arrow Ambulance', () => simple('w597408597', {
    h: 6.0, par: 0.8, p0: 'rb', paints: { rb: [BR, '#a5503a'], tb: [TR, '#cbbb9a'] }, noName: true, frame: '#2b2e31',
    cell: (fl, e, k, nb, ctx) => {
      const tan = ctx.wx > -748;
      if (facing(e, 'S')) return tan ? (k % 2 ? { p: 'tb', t: 'od', w: 3.6, h: 4.4, col: '#dfe1e0' } : { p: 'tb', t: 'n' }) : { p: 'rb', t: 'w', w: 1.2, sill: 1.1, head: 3.6 };
      return tan ? { p: 'tb', t: k % 3 === 1 ? 'od' : 'n', w: 3.6, h: 4.4 } : { p: 'rb', t: 'w', w: 1.2, sill: 1.1, head: 3.6 };
    },
    onEdge: (e, F, L) => { H.slab(MT, '#8e8f8c', F, -0.05, L + 0.05, 6.75, 6.9, -0.12, 0.2); if (facing(e, 'S')) T.sign(F, 'ARROW AMBULANCE', L * 0.25, 4.7, 0.5, '#c8372d', -0.04); },
  }));
  yield;
  // Speed Lube (307 E University): a white block with a red fascia, two service bays and the office
  safe('Speed Lube', () => simple('w546353379', {
    h: 4.6, par: 1.1, p0: 'wh', paints: { wh: [TR, '#e9e8e3'] }, band: [TR, '#c63a26', 1.0, 0.2], noName: true,
    cell: (fl, e, k, nb) => (facing(e, 'N') ? (k < nb - 1 ? { p: 'wh', t: 'od', w: 3.4, h: 3.6, col: '#e2e5e7' } : { p: 'wh', t: 'd', w: 2.4, name: null }) : { p: 'wh', t: k % 2 ? 'w' : 'n', w: 1.2, sill: 1.2 }),
    onEdge: (e, F, L) => { if (facing(e, 'N')) T.sign(F, 'SPEED LUBE', L / 2, 4.95, 0.6, '#ffffff', -0.24); },
  }));
  yield;
  // Golden Wok (405 E University): a narrow single storey of tan brick under a hipped roof, between the Hardwick blocks
  safe('Golden Wok', () => {
    const s0 = simple('w619863665', {
      Y: [0, 3.5], par: 0, p0: 'tb', paints: { tb: [BR, '#b8946a'] }, noName: true, frame: '#3a2d24',
      cell: (fl, e, k, nb) => (facing(e, 'N') ? (k === 0 ? { p: 'tb', t: 'd', w: 1.8, name: null } : { p: 'tb', t: 's' }) : { p: 'tb', t: k % 3 === 1 ? 'w' : 'n', w: 1.0, sill: 1.2 }),
      storeOpt: { frame: '#3a2d24', glass: '#2a3943', canopy: '#a3281f' },
      onEdge: (e, F, L) => { if (facing(e, 'N')) T.signBoard(F, 'GOLDEN WOK', L / 2, 3.65, 0.42, '#a3281f', '#f3d56b', -0.1, 0.25, 0.15); },
    });
    if (s0) T.hipO(T.obb(s0.ring), 3.5, 1.6, 0.5, '#6a5442');
  });
  yield;
  // Salem Baptist Church (500 E Park): a red brick sanctuary with its gable and round window to the street, a lower
  // wing with arched windows, and a white steeple over a columned portico at the east entrance
  safe('Salem Baptist', () => {
    const id = 'w284332681', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.4), RB = '#9a4636', Yw = [0, 5.2];
    // the whole plan: one tall storey of red brick with arched-looking tall windows, a stone band, a flat roof
    T.tower(ring, [], {
      Y: Yw, par: 0.6, bay: 3.2, frame: '#efede6', glass: '#2a3540', sill: '#e2dccd', paints: { rb: [BR, RB] }, roofC: '#77797b',
      cell: (fl, e, k, nb, ctx) => (facing(e, 'S') && e.L < 6 && ctx.wx > -404.5 && ctx.wx < -398 ? { p: 'rb', t: 'd', w: 2.4, dw: 1.6, head: 1.4, name: null } : { p: 'rb', t: 'w', w: 1.0, sill: 1.1, head: 1.0 }),
      store: { frame: '#3a2f28', glass: '#2a3540', canopy: '#efede6', canopyD: 1.2 },
      onEdge: (e, F, L) => { H.slab(TR, '#e6e1d4', F, -0.05, L + 0.05, Yw[1] + 0.45, Yw[1] + 0.68, -0.12, 0.2); },
    });
    // the sanctuary at the west end: taller, gable end to Park Street with a round window, the main doors under a canopy
    const sx0 = -406.85, sx1 = -394.85, sz0 = -1154.1, sz1 = -1121.35, sY = [0, 8.4];
    const sring = [[sx0, sz1], [sx1, sz1], [sx1, sz0], [sx0, sz0]];
    T.tower(sring, [], {
      Y: sY, par: 0, bay: 3.4, frame: '#efede6', glass: '#2a3540', paints: { rb: [BR, RB] }, roof: false, store: { frame: '#3a2f28', glass: '#2a3540', canopy: '#efede6', canopyD: 1.8 },
      cell: (fl, e, k, nb, ctx) => (facing(e, 'S') ? { p: 'rb', t: 'w', w: 0.9, sill: 6.2, head: 0.4 } : { p: 'rb', t: 'w', w: 1.1, sill: 1.4, head: 1.8 }),
    });
    const so = T.obbDir(sring, 0, 1); T.gable(so, sY[1], 0.75, 0.4, '#5d5f62', BR, RB, '#efede6');
    const GF = H.frame((sx0 + sx1) / 2, sz1 + 0.02, 0, 1), oy = sY[1] + 2.0;
    T.disc(GF, 0, oy, 1.3, '#efede6', -0.01, 20); T.disc(GF, 0, oy, 1.05, '#33414c', -0.02, 20);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; H.beam(MT, '#efede6', GF.P(Math.cos(a) * 1.05, oy + Math.sin(a) * 1.05, -0.03), GF.P(-Math.cos(a) * 1.05, oy - Math.sin(a) * 1.05, -0.03), 0.07, 0.07); }
    // the east wing: a hipped roof, a white columned portico with a pediment, the white steeple behind it
    const ex0 = -373.9, ex1 = -353.6, ez0 = -1153.7, ez1 = -1122.3;
    T.hipO({ cx: (ex0 + ex1) / 2, cz: (ez0 + ez1) / 2, ang: 0, c: 1, s: 0, hu: (ex1 - ex0) / 2, hv: (ez1 - ez0) / 2, W: (x, z) => [x, z] }, Yw[1] + 0.6, 3.2, 0.3, '#5d5f62');
    const F = H.frame(ex0, ez1, 0, 1), ue = 10.2, pw = 7.0, pd = 4.5, yb = 5.0;
    for (const du of [-pw / 2 + 0.3, -1.1, 1.1, pw / 2 - 0.3]) { const q = F.P(ue + du, 0, -pd + 0.4); H.cyl(TR, '#f2f1ec', 0.22, 0.25, yb, q[0], 0, q[2], 10); kit.collideCircle(q[0], q[2], 0.3, yb); }
    H.slab(TR, '#f2f1ec', F, ue - pw / 2, ue + pw / 2, yb, yb + 0.7, -pd, 0);
    const rt = yb + 0.7 + pw * 0.3;
    H.tri(TR, '#f2f1ec', F.P(ue - pw / 2, yb + 0.7, -pd), F.P(ue + pw / 2, yb + 0.7, -pd), F.P(ue, rt, -pd), F.n);
    H.quad(RF, '#5d5f62', F.P(ue - pw / 2 - 0.3, yb + 0.6, -pd - 0.3), F.P(ue, rt + 0.1, -pd - 0.3), F.P(ue, rt + 0.1, 1.0), F.P(ue - pw / 2 - 0.3, yb + 0.6, 1.0), [-F.d[0], 1, -F.d[2]]);
    H.quad(RF, '#5d5f62', F.P(ue, rt + 0.1, -pd - 0.3), F.P(ue + pw / 2 + 0.3, yb + 0.6, -pd - 0.3), F.P(ue + pw / 2 + 0.3, yb + 0.6, 1.0), F.P(ue, rt + 0.1, 1.0), [F.d[0], 1, F.d[2]]);
    H.fq(MT, '#3a2f28', F, ue - 1.0, ue + 1.0, 0.02, 2.6, -0.02); H.fq(GL, '#2a3540', F, ue - 0.85, ue + 0.85, 0.15, 2.45, -0.03);
    H.slab(TR, C.conc, F, ue - pw / 2 - 0.4, ue + pw / 2 + 0.4, 0, 0.3, -pd - 0.4, 0);
    const st = F.P(ue, 0, 4.0), sw = 3.0, y0 = Yw[1] + 1.4;
    H.bx(TR, '#f2f1ec', st[0] - sw / 2, st[0] + sw / 2, y0 - 1.0, y0 + 3.0, st[2] - sw / 2, st[2] + sw / 2);
    H.bx(TR, '#e2e0d8', st[0] - sw / 2 - 0.15, st[0] + sw / 2 + 0.15, y0 + 3.0, y0 + 3.3, st[2] - sw / 2 - 0.15, st[2] + sw / 2 + 0.15);
    H.cyl(TR, '#f2f1ec', 1.0, 1.15, 2.4, st[0], y0 + 3.3, st[2], 8);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; H.bx(GL, '#2a3540', st[0] + Math.cos(a) * 1.08 - 0.2, st[0] + Math.cos(a) * 1.08 + 0.2, y0 + 3.8, y0 + 5.2, st[2] + Math.sin(a) * 1.08 - 0.2, st[2] + Math.sin(a) * 1.08 + 0.2); }
    H.cyl(TR, '#e2e0d8', 1.25, 1.25, 0.3, st[0], y0 + 5.7, st[2], 8);
    H.cyl(RF, '#e9e8e2', 0.05, 1.15, 4.2, st[0], y0 + 6.0, st[2], 8);
    H.bx(MT, '#e9e8e2', st[0] - 0.04, st[0] + 0.04, y0 + 10.1, y0 + 11.3, st[2] - 0.04, st[2] + 0.04); H.bx(MT, '#e9e8e2', st[0] - 0.35, st[0] + 0.35, y0 + 10.8, y0 + 10.88, st[2] - 0.04, st[2] + 0.04);
    // a monument sign on the lawn between the two entrances
    const ms = [-385, -1114.5]; H.bx(BR, RB, ms[0] - 1.7, ms[0] + 1.7, 0, 1.3, ms[1] - 0.25, ms[1] + 0.25); H.bx(TR, '#e6e1d4', ms[0] - 1.8, ms[0] + 1.8, 1.3, 1.42, ms[1] - 0.3, ms[1] + 0.3); kit.collideBox(ms[0], ms[1], 3.4, 0.5, 0, 1.3);
    T.sign(H.frame(ms[0] - 1.7, ms[1] + 0.26, 0, 1), 'SALEM BAPTIST', 1.7, 0.6, 0.24, '#f3efe4', -0.01); kit.signLight(ms[0], ms[1], 0, 1);
    const fe = { F, L: ex1 - ex0, nx: 0, nz: 1, mx: (ex0 + ex1) / 2, mz: ez1 }; entryWalk(fe, ue, streetDist(fe) - 4 - pd);
    const fs = { F: H.frame(sx0, sz1, 0, 1), L: sx1 - sx0, nx: 0, nz: 1, mx: (sx0 + sx1) / 2, mz: sz1 }; entryWalk(fs, (sx1 - sx0) / 2, streetDist(fs) - 5);
    built.add(id);
  });
  yield;
  // Champaign Park Avenue Seventh-day Adventist Church (212 E Park): a single storey of white siding under a front gable,
  // a small gabled porch on the street
  safe('Park Avenue SDA', () => {
    const id = 'w284332679', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), es = T.edges(ring), front = es.filter(e => facing(e, 'S')).sort((a, b) => b.L - a.L)[0], Yc = [0, 4.4];
    T.tower(ring, [], {
      Y: Yc, par: 0, bay: 3.0, frame: '#f2f1ec', glass: '#2a3540', roof: false, paints: { wh: [SD, '#eeece4'] }, store: { frame: '#5a3b2c', glass: '#2a3540', canopy: false },
      cell: (fl, e, k, nb, ctx) => (same(e, front) && Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < 1.6 ? { p: 'wh', t: 'd', w: 2.0, dw: 1.6, head: 1.2, name: null } : { p: 'wh', t: 'w', w: 0.9, sill: 1.0, head: 0.7 }),
    });
    H.ext(TR, '#a29c90', kit.offset(ring, 0.05), 0, 0.5, [kit.offset(ring, -0.3)]);
    const o2 = front ? T.obbDir(ring, front.F.n[0], front.F.n[2]) : T.obb(ring); T.gable(o2, Yc[1], 0.55, 0.4, '#55575a', SD, '#eeece4');
    if (front) {
      const F = front.F, um = front.L / 2; T.hood(F, um, 3.3, 3.4, 2.4, '#55575a', '#f2f1ec');
      for (const du of [-1.5, 1.5]) { const q = F.P(um + du, 0, -2.2); H.bx(TR, '#f2f1ec', q[0] - 0.12, q[0] + 0.12, 0, 3.15, q[2] - 0.12, q[2] + 0.12); kit.collideCircle(q[0], q[2], 0.18, 3); }
      H.slab(TR, C.conc, F, um - 2.0, um + 2.0, 0, 0.08, -2.6, 0);   // (the doors stand on the ground)
      T.sign(F, 'SEVENTH-DAY ADVENTIST CHURCH', um, 3.75, 0.2, '#4a3a2e', -0.02);
      entryWalk(front, um, streetDist(front) - 6);
    }
    built.add(id);
  });
  yield;
  // Near North Luxury Apartments (315 E University): three storeys of red brick with limestone bands, shops on the
  // ground floor, a white portico entrance
  safe('Near North', () => apt('w546353376', {
    n: 3, g: 4.2, fh: 3.1, w: ['br', '#8a3a2c'], store: true, ent: 'r', band: [1, 3], bandC: '#e3ddcf', sill: '#e3ddcf', par: 0.9, cope: '#e3ddcf', front: 'N', win: 'tall', ww: 1.15,
    onEdge: (e, F, L, rows, fr) => {
      if (!fr) return;
      T.signBoard(F, 'SPIROS', L * 0.3, 3.35, 0.42, '#2f3438', '#f0ede4', -0.08, 0.3, 0.15);
      const u = L * 0.82; H.slab(TR, '#f1efe8', F, u - 1.4, u + 1.4, 0, 3.9, -0.35, 0); H.slab(TR, '#f1efe8', F, u - 1.7, u + 1.7, 3.6, 4.1, -0.7, 0);
    },
  }));
  yield;

  // ================================================================ east of Wright: Medical Office, ImpactLife, Perkins, Hampton Inn, Durst
  safe('Medical Office Building', () => simple('w286198559', {
    Y: [0, 4.2, 8.4, 12.0], par: 0.9, p0: 'bk', paints: { bk: [BR, '#8e3f2f'] }, frame: '#2f3235', sill: '#d3c9b4',
    cell: (fl, e, k, nb) => (fl < 2 ? (fl === 0 ? (facing(e, 'N') && nb > 9 && k === nb >> 1 ? { p: 'bk', t: 'd', w: 2.6, head: 0.9 } : { p: 'bk', t: 'w', w: 1.25, sill: 0.9, head: 0.15, fr: '#2f3235' }) : { p: 'bk', t: 'w', w: 1.25, sill: 0.0, head: 0.6, fr: '#2f3235' }) : { p: 'bk', t: 'w', w: 1.3, sill: 0.9, head: 0.8 }),
    onEdge: (e, F, L, rows, bw) => {
      H.slab(TR, '#d6ccb6', F, -0.1, L + 0.1, 12.0, 12.9, -0.25, 0.3); H.slab(TR, '#d6ccb6', F, -0.05, L + 0.05, 8.25, 8.45, -0.08, 0);
      const nb = Math.round(L / bw), ud = (nb >> 1) * bw + bw / 2;   // the plinth stops at the University Avenue door
      for (const [a, b] of facing(e, 'N') && nb > 9 ? [[-0.03, ud - 1.3], [ud + 1.3, L + 0.03]] : [[-0.03, L + 0.03]]) H.slab(TR, '#cfc6b3', F, a, b, 0, 0.8, -0.06, 0);
    },
  }));
  yield;
  safe('ImpactLife', () => simple('w286198549', {
    h: 4.8, par: 0.9, p0: 'bk', paints: { bk: [BR, '#c9a57c'], tn: [TR, '#cbbd9f'] }, band: [TR, '#cbbd9f', 0.9, 0.1],
    cell: (fl, e, k, nb, ctx) => (facing(e, 'W') && k === Math.floor(nb / 2) ? { p: 'bk', t: 'd', w: 3.0, name: 'ImpactLife' } : { p: 'bk', t: k % 3 === 1 ? 'n' : 'w', w: 1.5, sill: 1.7, head: 1.6 }),
    storeOpt: { frame: '#2b2e31', glass: '#2a3943', canopy: '#1f4f8f', signC: '#ffffff' },
    onEdge: (e, F, L) => { H.slab(BR, '#8e3c2c', F, -0.04, L + 0.04, 0, 1.55, -0.04, 0); H.slab(BR, '#8e3c2c', F, -0.04, L + 0.04, 4.55, 4.85, -0.04, 0); if (facing(e, 'W') || facing(e, 'N')) H.slab(MT, '#1f4f8f', F, L * 0.3, L * 0.7, 5.0, 5.6, -0.12, 0); },   // the sign 2 cm proud of the band
  }));
  yield;
  safe('Perkins', () => {
    const s = simple('w238267977', {
      h: 4.0, par: 0.2, p0: 'tn', paints: { tn: [TR, '#c7b392'], st: [BR, '#9a6a4a'] }, canopy: '#2f5b3a', signC: '#f5efdc',
      cell: (fl, e, k, nb) => ({ p: k % 4 === 0 ? 'st' : 'tn', t: facing(e, 'S') || facing(e, 'W') ? (k % 4 === 0 ? 'n' : 's') : 'n' }),
      onEdge: (e, F, L, rows) => {
        if (!(facing(e, 'S') || facing(e, 'W'))) return;
        // green-and-white striped awnings over the windows
        for (const c of rows[0]) if (c.t === 's') for (let i = 0; i < 6; i++) { const u0 = c.u0 + 0.2 + (c.u1 - c.u0 - 0.4) * i / 6, u1 = c.u0 + 0.2 + (c.u1 - c.u0 - 0.4) * (i + 1) / 6; H.quad(MT, i % 2 ? '#f1f0ea' : '#2f6b45', F.P(u0, 3.0, -1.0), F.P(u1, 3.0, -1.0), F.P(u1, 3.7, 0), F.P(u0, 3.7, 0), [F.n[0], 1.3, F.n[2]]); }
      },
    });
    if (s) { const o = T.obb(s.ring); H.hip(RF, '#7d6e5a', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 4.2, 2.0, 0.6); }
  });
  yield;
  safe('Durst block', () => simple('w266066622', {
    Y: [0, 4.4, 8.4], par: 0.8, p0: 'rb', paints: { rb: [BR, '#93402f'], gb: [BR, '#a9a59c'] }, frame: '#2d3134', sill: '#cfc8b8',
    cell: (fl, e, k) => (fl === 0 ? { p: 'rb', t: facing(e, 'S') || facing(e, 'W') ? 's' : 'w', w: 1.4 } : { p: 'gb', t: 'w', w: 1.5, sill: 1.0 }),
    onEdge: (e, F, L) => { H.slab(TR, '#d4cdbd', F, -0.05, L + 0.05, 4.2, 4.5, -0.1, 0); if (facing(e, 'S') && L > 15) T.sign(F, 'DURST CYCLE', L / 2, 3.65, 0.5, '#f3f3ef', -0.06); },
  }));
  yield;
  safe('Hampton Inn', () => {
    const id = 'w238267975', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 4, Y = levels(3.8, 3.0, n), top = Y[n] + 1.2;
    const es = T.edges(ring), front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, [], {
      Y, par: 1.2, bay: 3.6, frame: '#e4e0d6', glass: '#1f282e', sill: null,
      paints: { ef: [TR, '#e6dfcf'], rd: [TR, '#9a4a3a'], bs: [TR, '#b9a98f'] },
      store: { frame: '#2b2e31', glass: '#2a3943', canopy: false, signC: '#ffffff' },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0 && same(e, front) && ctx.u0 <= ctx.L * 0.5 && ctx.u1 > ctx.L * 0.5) return { p: 'bs', t: 'd', w: 3.2 };
        if (fl === 0) { const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'bs', t: 'd', w: 3.0 }; }
        return { p: fl === 0 ? 'bs' : 'ef', t: 'w', w: 1.7, sill: 0.8 };
      },
      onEdge(e, F, L) {
        H.slab(TR, '#9a4a3a', F, -0.1, L + 0.1, top - 0.9, top + 0.1, -0.2, 0.3);
        for (let fl = 1; fl < n; fl++) H.slab(TR, '#d7cfbd', F, -0.03, L + 0.03, Y[fl] - 0.1, Y[fl] + 0.1, -0.06, 0);
        if (!same(e, front)) return;
        // porte-cochere: four piers and a red gabled roof over the drive
        const um = L / 2, w = 9, d = 8, yb = 4.6;
        for (const [du, dd] of [[-w / 2, -d + 0.4], [w / 2, -d + 0.4]]) { const p = F.P(um + du, 0, dd); H.bx(TR, '#c9b9a0', p[0] - 0.4, p[0] + 0.4, 0, yb, p[2] - 0.4, p[2] + 0.4); kit.collideBox(p[0], p[2], 0.8, 0.8, 0, yb); }
        H.slab(TR, '#e6dfcf', F, um - w / 2 - 0.5, um + w / 2 + 0.5, yb, yb + 0.6, -d, 0);
        const yt = yb + 0.6 + 2.6;
        H.tri(TR, '#e6dfcf', F.P(um - w / 2 - 0.5, yb + 0.6, -d), F.P(um + w / 2 + 0.5, yb + 0.6, -d), F.P(um, yt, -d), F.n);
        H.quad(RF, '#8e3a2c', F.P(um - w / 2 - 0.8, yb + 0.5, -d - 0.3), F.P(um, yt + 0.15, -d - 0.3), F.P(um, yt + 0.15, 0), F.P(um - w / 2 - 0.8, yb + 0.5, 0), [-F.d[0], 1, -F.d[2]]);
        H.quad(RF, '#8e3a2c', F.P(um, yt + 0.15, -d - 0.3), F.P(um + w / 2 + 0.8, yb + 0.5, -d - 0.3), F.P(um + w / 2 + 0.8, yb + 0.5, 0), F.P(um, yt + 0.15, 0), [F.d[0], 1, F.d[2]]);
        T.sign(F, 'HAMPTON INN', um, yb + 1.2, 0.55, '#8e3a2c', -d - 0.03);
        T.sign(F, 'HAMPTON INN', L * 0.8, top - 0.75, 0.6, '#ffffff', -0.22);
      },
    });
    T.roofClutter(ring, Y[n] + 0.12, 5, rnd);
    for (let x = 180; x <= 244; x += 2.75) { T.walkAB([x, -1052], [x, -1046.8], 0.1, '#e9e7df', 0.055); if (rnd() < 0.55) cars.push({ x: x + 1.37, z: -1049.4, ang: Math.PI / 2 }); }
    built.add(id);
  });
  yield;

  // ================================================================ the walk-ups: one spec each, from Street View (May 2026 unless noted)
  // (front is the face on the street of the address; paints: br brick, sd lap siding, vs vertical siding, pn panel/stucco)
  const mural608 = (F, L, Y) => {   // 608 E White: the science mural on the gable end (rocket, planets, wind turbines, corn)
    const yT = Y[Y.length - 1], eu = L * 0.86, bg = '#25375a';
    H.fq(TR, bg, F, 0.05, eu - 0.9, 0.45, yT - 0.02, -0.02); H.fq(TR, bg, F, eu + 0.9, L - 0.05, 0.45, yT - 0.02, -0.02); H.fq(TR, bg, F, eu - 0.9, eu + 0.9, 2.75, yT - 0.02, -0.02);
    const rise = (L / 2) * 0.55; H.tri(TR, bg, F.P(0.1, yT - 0.05, -0.02), F.P(L - 0.1, yT - 0.05, -0.02), F.P(L / 2, yT + rise - 0.2, -0.02), F.n);
    T.disc(F, L * 0.38, 3.1, 1.9, '#d65a8c', -0.04); T.disc(F, L * 0.58, 3.4, 1.9, '#e8c13c', -0.05); T.disc(F, L * 0.48, 4.9, 1.9, '#5ba7d8', -0.06);
    T.disc(F, L * 0.48, 3.9, 0.9, '#f1efe6', -0.07, 12);
    H.quad(TR, '#f1efe6', F.P(L * 0.16, 2.0, -0.04), F.P(L * 0.22, 2.0, -0.04), F.P(L * 0.25, 5.8, -0.04), F.P(L * 0.2, 6.3, -0.04), F.n);   // rocket
    for (const u of [0.72, 0.8]) { H.fq(TR, '#cfd6dc', F, L * u - 0.05, L * u + 0.05, 1.2, 4.6, -0.04); H.tri(TR, '#cfd6dc', F.P(L * u, 4.6, -0.045), F.P(L * u - 0.9, 4.2, -0.045), F.P(L * u - 0.8, 4.4, -0.045), F.n); }
    for (const u of [0.3, 0.36, 0.42]) H.fq(TR, '#e2b63b', F, L * u - 0.12, L * u + 0.12, 0.8, 2.0, -0.05);   // corn
    T.sign(F, '608', L * 0.62, 1.0, 0.45, '#f1efe6', -0.05);
  };
  const APT = {
    // ---- Clark Street, 300-600 blocks
    w245375016: { house: true, n: 2, col: '#c9ccce', door: '#9e2a24', porchW: 2.6, front: 'N' },                          // 301 E Clark (2019): old front-gable house, grey siding, red door
    w245487828: { n: 2, w: ['br', '#6e4434'], win: 'slid', ent: 'c', front: 'N', par: 0.4 },                                 // 307 E Clark (2019): brown brick behind spruces
    w245487832: { n: 2, w: ['br', '#7d4b37'], win: 'w2', band: [1], ent: 'c', front: 'N', par: 0.5 },                        // 309 E Clark (2019): brown brick, paired windows, behind spruces
    w513425584: { n: 3, w: ['sd', '#aab4bd'], roof: 'gableF', pitch: 0.3, ac: true, ent: 'c', front: 'N', fr: '#f2f2ee' },   // 311 E Clark (2019): blue-grey, gable end to the street, window ACs
    w546353382: { n: 3, w: ['br', '#7e5440'], win: 'w2', band: [1, 2], ent: 'c', front: 'S' },                               // 304 E Clark: no photo (blurred); OSM 3 storeys
    w521304738: { n: 3, w: ['sd', '#4d6178'], base: ['br', '#3e3f42'], balc: 'pair', balcC: '#f2f2ee', roof: 'gable', pitch: 0.35, ent: 'c', front: 'S', glassRail: false }, // 314 E Clark (2019): blue-grey siding, white balconies, gable along the street, dark base
    w286198556: { n: 2, w: ['br', '#b59769'], roof: 'gableF', pitch: 0.3, gEnd: ['sd', '#e9e8e2'], canopy: '#b0352c', ent: 'c', front: 'S' }, // 504 E Clark: buff brick, siding pediment, red awning
    w286198557: { n: 3, w: ['br', '#cfbb93'], roof: 'hip', pitch: 0.3, roofC: '#5a5450', ent: 'c', hood: true, front: 'S', balc: 'pair', balcC: '#4b3a2e' }, // 510 E Clark: cream brick, low hip, gabled hood, side balconies
    w286198558: { n: 2, w: ['br', '#8d4030'], ent: 'stair', roof: 'flat', par: 0.5, cope: '#efefea', front: 'S' },          // 512 E Clark: red brick, stair window over the door
    w511565048: { n: 2, w: ['br', '#7a4e3a'], win: 'w2', ent: 'c', front: 'N', roof: 'mansard', roofC: '#3f3a36' },         // 503 E Clark (hidden by trees)
    w511565047: { n: 2, g: 3.2, w: ['br', '#6c4535'], acc: ['pn', '#e9e7e0'], ent: 'stair', hood: true, front: 'N' },       // 505 E Clark: brown brick, white stair panel, gabled hood
    w511565046: { n: 2, w: ['br', '#c6ab7d'], ent: 'c', par: 0.5, win: 'w2', band: [1], front: 'N', canopy: '#5d4a3a' },     // 507 E Clark: buff brick
    w511565045: { n: 2, w: ['br', '#bd9f70'], ent: 'c', par: 0.35, win: 'slid', front: 'N' },                               // 509 E Clark: tan brick
    w511575869: { n: 3, w: ['br', '#934332'], roof: 'gable', pitch: 0.25, roofC: '#5b5552', ent: 'l', front: 'S' },          // 602 E Clark: red brick, low gable
    w511575870: { n: 2, w: ['sd', '#c4c7c7'], roof: 'gable', pitch: 0.4, ent: 'c', hood: true, front: 'S' },                // 604 E Clark: grey siding, gable along the street
    w245375000: { n: 3, w: ['sd', '#d6ccb2'], balc: 'recall', balcIn: '#cbbfa5', balcC: '#3a3a38', roof: 'eave', roofC: '#6b5a48', ent: 'c', cmu: true, front: 'S', bay: 4.2 }, // 605-609 E Clark row: beige siding, balconies, block walls
    w513188278: { n: 2, w: ['br', '#c4a575'], door: '#9b2f25', hood: true, hoodC: '#a33a2c', par: 0.7, cope: '#6a5a48', ent: 'c', front: 'N' }, // 601 E Clark: buff brick, red entry
    w513188279: { n: 2, w: ['br', '#c9ab7a'], door: '#9b2f25', canopy: '#9b2f25', ent: 'l', par: 0.5, win: 'w2', front: 'N' }, // 603 E Clark
    w511577342: { n: 3, w: ['sd', '#9cabb8'], balc: 'pair', door: '#2c4f9e', ent: 'c', par: 0.3, front: 'N' },                // 605 E Clark: blue-grey siding, blue door
    // ---- White Street
    w520407400: { n: 2, w: ['br', '#8b4532'], w2: ['sd', '#d8d4c8'], stripe: 'ends', ent: 'c', front: 'N' },                 // 301 E White
    w245487827: { n: 3, w: ['sd', '#4a4d52'], balc: 'c', balcC: '#f0f0ec', ent: 'l', par: 0.4, front: 'S', fr: '#f2f2ee' },   // 306 E White: charcoal siding, white balcony stack
    w245487830: { n: 2, g: 3.2, fh: 3.1, w: ['br', '#3d3f43'], acc: ['pn', '#ecebe6'], ent: 'stair', hood: true, hoodC: '#ecebe6', front: 'N', ww: 1.3 }, // 307 E White: charcoal paint, white entry
    w245487835: { n: 2, g: 3.3, fh: 3.1, w: ['br', '#34373b'], acc: ['pn', '#efeeea'], ent: 'stair', par: 0.7, win: 'tall', front: 'S' }, // 310 E White
    w245487836: { n: 2, g: 3.3, fh: 3.2, w: ['pn', '#2d3035'], w2: ['pn', '#3f4248'], stripe: 'ends', acc: ['pn', '#e9e9e5'], ent: 'stair', par: 0.8, win: 'w2', front: 'N' }, // 311 E White
    w513183602: { n: 3, w: ['pn', '#cbbd9f'], stone: true, ww: 0.95, sill: null, fr: '#e6dfcf', roof: 'mtop', roofC: '#4b3629', ent: 'none', front: 'N' }, // 401 E White: fieldstone panels, tan window strips, brown shingled top
    w513183603: { n: 3, w: ['pn', '#cfc0a2'], stone: true, ww: 0.95, sill: null, fr: '#e6dfcf', roof: 'mtop', roofC: '#4b3629', ent: 'c', front: 'N' }, // 403 E White (twin of 401)
    w513183604: { n: 3, w: ['br', '#7c3a2e'], w2: ['pn', '#c9b48f'], stripe: 'mid', xst: 'r', par: 0.4, ent: 'l', front: 'N' }, // 405 E White: dark red brick, tan stripe, steel stair
    w511565049: { n: 2, w: ['br', '#b38b5d'], ent: 'c', par: 0.6, front: 'S' },                                             // 502 E White: tan brick
    w511565050: { n: 2, g: 3.4, fh: 3.2, w: ['br', '#784a37'], ent: 'stair', deck: true, stoopH: 0.8, front: 'S' },          // 504 E White: brown brick, white wood deck
    w511565051: { n: 4, w: ['sd', '#b9bdbf'], par: 0.4, ent: 'c', fr: '#f2f2ee', win: 'w2', front: 'S' },                    // 506 E White: light grey siding
    // 509 E White: white shingle panels, a dark recess and red stair stack on the left, a brown brick slot between two
    // white fins whose shed tops rise to points on either side of the brick; white flat canopies over the left bays
    w511565052: { n: 3, g: 3.3, fh: 3.2, w: ['pn', '#eceeee'], w2: ['br', '#5e4439'], dk: ['pn', '#4b4f55'], cols: ['f', 'c', 'a', 'b', 'a'], acc: ['pn', '#b5452f'], ent: 'stair', entU: 4.9, roof: 'fins', fins: [[0.4, 0.6, false], [0.8, 1, true]], finH: 2.1, finLo: 1.0, par: 0.3, win: 'tall', front: 'S',
      onEdge: (e, F, L, rows, front) => { if (!front) return; H.slab(TR, '#f4f4f2', F, 0.2, L * 0.42, 9.6, 9.95, -0.9, 0); H.slab(TR, '#f4f4f2', F, L * 0.2, L * 0.42, 3.15, 3.35, -0.8, 0); } },
    w245487847: { n: 3, w: ['br', '#7f8388'], acc: ['pn', '#e8e8e4'], ent: 'stair', stoopH: 0.6, par: 0.5, front: 'N' },     // 509 E White: grey paint, white stair bay
    w512124279: { n: 2, g: 3.2, w: ['br', '#5a3a2f'], acc: ['sd', '#bba98d'], stw: true, par: 0.6, front: 'N' },            // 601 E White: brown brick, tan stair tower
    w512124280: { n: 3, w: ['br', '#4b3128'], w2: ['sd', '#a39579'], stripe: 'ends2', tdoors: true, ent: 'c', front: 'N' },  // 603 E White: dark brick, tan siding, row doors
    w512124276: { n: 3, w: ['br', '#523429'], w2: ['sd', '#9a8a73'], stripe: 'alt', tdoors: true, ent: 'c', par: 0.4, front: 'N' }, // 605 E White
    w245487850: { n: 3, w: ['sd', '#c8cac7'], acc: ['pn', '#2d2f31'], ent: 'stair', door: '#a3302a', stoopH: 0.7, front: 'S' }, // 604 E White: pale grey, dark stair, red door
    w511577340: { n: 3, w: ['sd', '#cbc7bb'], ent: 'stair', roof: 'gable', pitch: 0.3, balc: 'pair', front: 'S' },          // 606 E White
    w245375040: { n: 2, g: 3.4, fh: 3.2, w: ['sd', '#9aa0a6'], roof: 'gableF', pitch: 0.55, roofC: '#3b3d40', blank: true, ent: 'r', mural: mural608, front: 'S' }, // 608 E White: mural gable
    // ---- Stoughton Street
    w513183610: { n: 2, g: 3.2, w: ['br', '#56595d'], fr: '#f2f2ee', ent: 'c', par: 0.5, win: 'tall', front: 'S' },         // 404 E Stoughton: dark grey brick
    w513183606: { n: 3, w: ['br', '#6a4434'], balc: 'c', balcC: '#4a3424', slab: '#5a4232', tuck: 'front', ent: 'l', front: 'S' }, // 410 E Stoughton: wood balconies over carports
    w245487843: { n: 2, w: ['br', '#9c5136'], ent: 'c', hood: true, hoodC: '#b08a5a', roofC: '#8a6a44', win: 'slid', par: 0.4, front: 'S' }, // 506 E Stoughton: orange brick, wood hood
    w513154490: { n: 3, w: ['br', '#80503d'], acc: ['pn', '#e7e6e1'], ent: 'stair', front: 'S' },                            // 508 E Stoughton: white stair stack
    w513154489: { n: 2, w: ['br', '#7d4a39'], ent: 'c', win: 'w2', front: 'S', roof: 'mansard', roofC: '#4b443e' },          // 510 E Stoughton (hidden)
    w245487849: { n: 3, w: ['sd', '#7e8a75'], xst: 'fl', entU: 9, par: 0.3, ent: 'c', front: 'S', fr: '#f2f2ee' },                     // 602 E Stoughton: sage siding, black steel stair
    w512124274: { n: 4, w: ['sd', '#ece8dc'], top: ['br', '#9a4a37'], topFrom: 2, balc: 'pair', balcC: '#e8e8e4', par: 0.7, ent: 'c', band: [2], front: 'S' }, // 606 E Stoughton
    w512124275: { n: 4, w: ['br', '#9c4c39'], base: ['pn', '#bfb29a'], top: ['sd', '#ece9e0'], topFrom: 3, balc: 'c', ent: 'l', front: 'S', band: [1] }, // 610 E Stoughton
    // ---- the north-south streets
    w245374999: { n: 3, w: ['sd', '#a39a88'], par: 0.3, ent: 'c', front: 'E', stoopH: 0.45 },                                // 105 S Fourth: taupe siding box
    w245375022: { n: 3, w: ['pn', '#d3c6ab'], tuck: 'front', ent: 'stair', entU: 2.4, acc: ['pn', '#e4e2dc'], band: [1], front: 'E' }, // 203 S Fourth: stucco over carports, glass stair
    w513425585: { n: 3, w: ['br', '#cdb48a'], roof: 'hip', pitch: 0.3, gal: [0.36, 0.74], drive: 0.62, balcC: '#2f4f8f', ent: 'l', front: 'E' }, // 203 S Fourth (MHM): tan brick, blue galleries
    w520409759: { n: 3, w: ['pn', '#e4e2da'], gal: true, balcC: '#6a2a2a', tuck: 'front', ent: 'none', front: 'E' },         // 301 S Fourth: galleries over carports
    w513145181: { n: 3, w: ['sd', '#c5cacd'], roof: 'twin', pitch: 0.9, balc: 'wood', slab: '#c8a77a', balcC: '#c8a77a', tuck: 'front', ent: 'c', front: 'E' }, // 207 S Fifth: twin gables, wood balconies
    w245487821: { n: 3, w: ['vs', '#c6c9cc'], base: ['sd', '#4a5058'], balc: 'recpair', balcIn: '#3a3d40', balcC: '#2b2d2f', roof: 'gableF', pitch: 0.35, tuck: 'side', ent: 'c', front: 'E' }, // 203 S Sixth
    w245487844: { n: 3, w: ['sd', '#cfc8b8'], tuck: 'front', roof: 'prairie', roofC: '#6d6a66', balc: 'rec', ent: 'l', front: 'E' }, // 205 S Sixth: prairie eaves over carports
    w513154488: { n: 3, w: ['br', '#8a4634'], w2: ['sd', '#dfe1df'], stripe: 'inner', win: 'w2', balc: 'rec', ent: 'c', front: 'E' }, // 305 S Sixth
    w292815519: { n: 4, w: ['sd', '#e2dccb'], par: 0.4, ent: 'c', front: 'E' },                                             // 201 S Wright: cream siding
    w512124277: { n: 3, w: ['br', '#99503a'], roof: 'hip', pitch: 0.3, roofC: '#5a4f48', ent: 'c', front: 'E' },             // 303 S Wright: red brick, low hip
    // ---- west of Third (new in round 11)
    w546353369: { house: true, n: 2, col: '#ecebe4', trim: '#8a2f2a', pitch: 0.95, porchW: 7, split: 13, roofC: '#4a3d3a', front: 'S' },                 // 214 E Clark (2015): Victorian, white with red trim
    w546353373: { n: 3, w: ['sd', '#c9cdd0'], roof: 'gable', pitch: 0.35, dormers: 3, ac: true, ent: 'c', front: 'S' },     // 204 E Clark: three gablets on the street
    w1333923164: { n: 5, w: ['pn', '#9a9ea2'], w2: ['pn', '#dcdedf'], w3: ['pn', '#4b4f54'], base: ['br', '#3a3638'], ent: 'c', canopy: '#b8322a', door: '#b8322a', par: 0.6, win: 'tall', stoopH: 0.5, front: 'S' }, // 208 E Clark: panel checkerboard, red portal
    w546353384: { n: 3, w: ['sd', '#d8ccb3'], base: ['br', '#5d3b30'], roof: 'twin', pitch: 0.85, balc: 'wood', slab: '#7a5236', balcC: '#7a5236', tuck: 'front', ent: 'c', front: 'E' }, // 203 S Third (2019)
    w546353386: { n: 2, w: ['sd', '#e0ddd2'], roof: 'hip', pitch: 0.35, ent: 'c', front: 'N' },                               // 205 E Clark: no photo (behind trees)
    w546353385: { n: 3, w: ['br', '#5b3a2e'], acc: ['pn', '#c9b28c'], ent: 'stair', roof: 'twin', pitch: 0.6, front: 'N' },   // 211 E Clark (2015): brown brick, tan stair stripe
    w245375013: { n: 4, w: ['sd', '#29324a'], w2: ['br', '#7a4632'], stripe: 'ends', par: 0.5, ent: 'c', front: 'S', fr: '#f2f2ee' }, // 210 E White: navy siding, brick ends
    w245375012: { n: 3, w: ['br', '#84452f'], ent: 'stair', par: 0.5, front: 'S' },                                         // 208 E White: red-brown brick
    w286198548: { n: 2, w: ['sd', '#d3c7ad'], w2: ['br', '#6e4231'], stripe: 'ends', stripeAll: true, roof: 'gableF', pitch: 0.7, ent: 'c', front: 'S' }, // Clark Quad West
    w597408617: { n: 2, w: ['br', '#c08955'], canopy: '#2f5b3a', ent: 'c', par: 0.5, front: 'W', band: [1] },               // E Park at Third (2019): orange-tan brick, green awning
    w597408624: { n: 2, w: ['br', '#cbbd9f'], ent: 'c', par: 0.4, front: 'S', win: 'w2' },                                   // E Park: beige ashlar
    w292815518: { house: true, n: 2, mat: 'br', col: '#8e3f2e', pitch: 0.85, porchW: 3, front: 'E' },                        // Wright View (203 S Wright): old red brick house
    w597408596: { house: true, n: 2, col: '#d8cba6', trim: '#7a2e2a', pitch: 1.0, porchW: 8, cross: true, front: 'S' },     // Henry Ahrens House (2023): Queen Anne
  };
  // ================================================================ the walk-ups and houses: one spec each (APT)
  for (const id of meta.osm) {
    if (built.has(id)) continue;
    const sp = APT[id];
    safe(id, () => { if (!sp) return; if (sp.house) house(id, sp); else apt(id, sp); });
    yield;
  }

  // the brick shader reads lighter and more orange than the Street View photos of every brick building here: tone the
  // whole brick bucket down a little (less saturation, a little darker) before it is merged
  {
    const hsl = {}, c = new THREE.Color(), tone = () => { c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * 0.8, hsl.l * 0.85); };
    const t2 = {}; for (const [k, a] of Object.entries(BR.t)) { c.set(k); tone(); const kk = '#' + c.getHexString(); t2[kk] = t2[kk] ? t2[kk].concat(a) : a; } BR.t = t2;
    const memo = new Map();
    for (const g of BR.g) {
      const a = g.attributes.color; if (!a) continue; const v = a.array;
      for (let i = 0; i < v.length; i += 3) {
        const k = Math.round(v[i] * 65535) * 4294967296 + Math.round(v[i + 1] * 65535) * 65536 + Math.round(v[i + 2] * 65535); let o = memo.get(k);
        if (!o) { c.setRGB(v[i], v[i + 1], v[i + 2]); tone(); memo.set(k, o = [c.r, c.g, c.b]); }
        v[i] = o[0]; v[i + 1] = o[1]; v[i + 2] = o[2];
      }
    }
  }
  yield;
  const group = yield* H.finishSteps({ roofKind: 6 });
  const sid = yield* H2.finishSteps({ roofKind: 3 }); for (const m of [...sid.children]) group.add(m); group.userData.tris += sid.userData.tris || 0;
  const missing = meta.osm.filter(id => !built.has(id)); if (missing.length) console.warn('campustown-towers-north: not built', missing.join(' '));
  const pc = parkedCars(kit, cars, { seed: 31 });
  if (pc) { group.add(pc.mesh); group.userData.tris = (group.userData.tris || 0) + pc.n * 300; }
  group.userData.built = built.size;
  return { object: group };
}
