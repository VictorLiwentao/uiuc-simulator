// Illini Union (1941), hero interior: eight working entrances, Quad side and Green Street side.
//
// What it models, laid out on the Facility Access Maps plans (F&S, building 0023, floors 00-04) registered on the OSM
// footprint (w137475374), cross-checked with the Union's own floor maps. The plans' north is the OSM north: the Quad
// (south) front is the 1941 garden front, Green Street (north) has the portico. Drawn in "frame O" (see DX below):
// +x WEST, +z NORTH from the Quad front.
//  ENTRANCES (meta.doors; each is a working way in and out, and you leave by the door you walk out of)
//   0 Quad, SE foyer (the accessible automatic doors): the foyer's middle arched doorway; 1 Quad, SW foyer;
//   2 Green Street: the three arched doors under the portico; 3, 4 the white French doors onto the Diana Fountain court
//   (west corridor); 5 the east doors by the café (east corridor); 6 the west vestibule by Altgeld (President's
//   Lounge); 7 the NE wing's east door (corridor between rooms 103 and 104). There is no door in the middle of the
//   Quad front: the South Lounge has three bay windows there (the old model had a centre door).
//  MAIN LEVEL (y 0)
//   - the SE and SW foyers, three arched doorways each (glazed doors under fanlights; the outer one is behind the stair
//     landing, drawn closed), each with its stair shaft: dog-leg flights down to the lower level and up to the second
//     floor, and on up to a closed third-floor landing
//   - the South Lounge between them: Georgian lounge with powder blue walls, white cornice, pilasters and columns, plank
//     oak floor, oriental rugs, wing chairs and leather club chairs, a fireplace, the three shallow bay windows
//   - the cross hall behind it: the Illini Union Board office door, Just BEE Acai, ATMs, a digital sign
//   - three corridors north from it: the west corridor (Tropical Smoothie, the court doors), the Illini Rooms' corridor
//     past Illini Rooms C, B, A, and the east corridor (windows on the east lawn, the east doors)
//   - the Courtyard Café (room 140) in its plan place (z 53.6..69.9): wood floor, square green-inlay tables with
//     bentwood chairs, white columns, the proscenium stage with its lighting bars, the raised terrace with a white
//     balustrade along the old brick courtyard wall (arched windows, sconces), the luminous ceiling coffers, Starbucks in
//     the NE corner, a doorway to the east corridor, five door pairs in the north wall
//   - the North Lounge (122) behind them, colonnaded onto the north cross corridor (C0100): elevators 1-2, the east
//     stair (a switchback: flight, landing against the café wall, flight up through the second-floor corridor), the
//     hotel front desk (125); the North Lobby with the Information desk; the Green Street vestibule (inner and outer
//     door rows, steps and a centre ramp down to the portico level)
//   - east along C0100C into the NE wing (doors to 103 and 104, two restrooms) to its east door; west through C0130
//     (doors to 133 and 134) and the President's Lounge (135: wainscot, fireplace) to the west vestibule's door
//  SECOND FLOOR (y 5.3)
//   - south: 260 Student Organization Complex (open office over the South Lounge: carpet, the fifteen Quad-front
//     windows, columns, RSO desk pods, mailbox wall, front desk, flyer boards, the Student Government Complex at the
//     east end), the two stair lobbies, room 253 (closed), the west hall to the SW wing with the restrooms, elevators
//     and the glass fronts of Student Engagement and the Illinois Leadership Center (offices closed, seen through glass)
//   - north: the head of the east stair (balustrades round its well), the long corridor (pilasters,
//     terrazzo with a red border, a directory), the doors of rooms 211-219, the west stair and the Illini Union Board /
//     Director's Office / Human Resources suite (closed); 210 General Lounge (sage walls, white trim, brass chandeliers,
//     sofas and wing chairs; doors on the corridor, no windows, as on its room plan); 209 meeting room (U of tables, a
//     projection screen, two north windows); the Ballroom (room 200, the NE wing, 112 x 52 ft: honey oak herringbone
//     floor with a dark border, warm cream walls with pilasters and warm uplights at their feet, crimson drapes and
//     pelmets on the windows and French doors, a clerestory row from the floor above, beamed ceiling, four crystal
//     chandeliers, set in banquet rounds of eight (white cloths, navy banquet chairs with rounded backs) with a coffee
//     station and a low stage at the north end; the cloths are their own mesh, see the note at the tables)
//  THIRD FLOOR (y 9.1): only the landing at the top of each foyer stair, with a locked door to the Illini Union Hotel's
//     guest rooms (3rd and 4th floors of the south block; the hotel is open, so the floors are not public). The offices
//     on the north side (Facility Operations, SA Tech, Student Legal Services; 4th: accounting, marketing) are not
//     modelled.
//  LOWER LEVEL (y -4.5), "The Underground"
//   - the food court with its five current restaurants (union.illinois.edu/food, checked Dec 2026): Brien's Bistro,
//     Mia Za's Express, Thai Fusion, Maize Mexican Grill, Moo of I (ice cream and treats); counters with the black and
//     orange slat fascias and beige tile walls of the photos, polished amber floor, the 2025 KI seating (serpentine
//     banquettes, round tables, high-tops, booths along the Rec Room glass), the event stage on the west wall
//   - the Rec Room: 14 bowling lanes (maple lanes, white ball returns, raised settee with bucket chairs, scoring
//     monitors, dark navy ceiling with strip lights, white columns) and the billiards room (12 tables under rows of
//     orange and blue glass pendants, as in the photos), air hockey and arcade cabinets, the Rec Room desk
//   - the east service corridor (block walls, pipes) with the locked steam-tunnel door
//  Upstairs geometry casts no shadow (the overhead key light still reaches the main level through its ceilings), and
//  only the first 8 point lights are used: upstairs the second-floor lights are swapped in front (see the end of build).
//
// Sources (downloaded for reference only, nothing ships):
//   University of Illinois Facilities & Services "Facility Access Maps", Illini Union (building 0023), floors 00, 01, 02,
//   03, 04 (room outlines, numbers and names, doors, stairs, elevators, ADA entrances; the plan registration is
//   x = -1.9 - planE, z = -181.9 - planS in frame O); F&S accessibility page for the Union (automatic doors at the north,
//   east, southeast and west entrances; elevators); illinois.edu visitor page (2009: Information desk in the north
//   lobby); Wikimedia Commons "Illini Union University of Illinois front" (Green St portico, three arched doors),
//   "UIUC Illini Union and Main Quad" (Quad front: three bays, arched doorways either side), "Illini Union of
//   UI-Champaign - panoramio" and "Illini Union - UIUC - DSC09100" (court doors), "File:UIUC courtyard cafe.JPG" (Aries
//   Liang, 2005);
//   union.illinois.edu "building information" (BuildingMap_1stFloor.png, BuildingMap_LowerLevel_0.png,
//   BuildingMap_2ndFloorNorth.png, BuildingMap_2ndFloorSouth.png, 3rd and 4th floor maps), "Capacities" (room sizes:
//   Ballroom 112 x 52 ft, 5,827 sq ft, wood floor, 430 theatre / 216 rounds; 209, 210, 211, 213, 215, 217), "Reserve a
//   space" (room photos, "Building and Room Layouts"), the Social Tables room plans linked from it (second floor plan,
//   Ballroom, room 210), "food", "recroom" (RecRoomBowling.jpg, recroomreservations.jpg), "Lower Level Furniture Color
//   Options" (KI renders of the Underground seating, 2025), "LateNighter" (2026 floor list: IU Board office, Ballroom,
//   room 210; Illini Room A photos); illiniunionhotel.illinois.edu (hotel open, booking); UIAA "The Big Picture: Illini
//   Union Rec Room" (Talia Rogers); UIHistories virtual tour, Illini Union gallery (billiards room 34106, Georgian lounge
//   34550, Pine Lounge 6008; the 1941 ballroom's colonial windows, crimson draperies, chandeliers and polished floor);
//   CU-CitizenAccess "Illini Union recovering from losing most of its restaurants" (2024, basement counters and Mia
//   Za's grilles); Daily Illini "Illini Union Board establishes pop-up Dairy Queen at Altgeld Hall" (2024-04-22).
//
// Mission hooks (spots; see index.js):
//   union-info     Information desk, North Lobby by the Green St entrance (visible): flavour toast
//   union-iub      Illini Union Board office door, cross hall (visible): the 2024 Altgeld Dairy Queen pop-up
//   union-tunnel   locked service door at the south end of the lower-level service corridor (hidden until the flag
//                  'spot:union-tunnel' is set; with it set, warm steam light leaks under the door)
//   union-ballroom inside the Ballroom's main doors, second floor (visible, y 5.3): flavour toast
//   union-orgs     RSO mailboxes in 260 Student Organization Complex, second floor (visible, y 5.3): flavour toast
//   union-hotel    the locked hotel door on each foyer stair's third-floor landing (visible, y 9.1; two spots, one id)
import * as THREE from 'three';
import { mergeGeometries } from './kit.js';

// The building is authored in "frame O": metres, +x WEST, +z NORTH, origin on the Quad front (the OSM south edge) at
// the axis of the stem (world (-0.9, -181.6)); the facility plans map onto it as x = -1.9 - planE, z = -181.9 - planS.
// The interior is placed by doors[0], the SE foyer's middle doors at frame-O x = -17.75, so every coordinate below
// goes through a kit that adds DX (see shiftKit).
const DX = 17.75;
const NO = [-0.0155, -0.9999];   // world direction of frame-O +z (north)
// frame O -> world, for the door table
const OW = (x, z) => [+(-0.9 - x * 0.99988 - z * 0.0155).toFixed(2), +(-181.6 + x * 0.0155 - z * 0.99988).toFixed(2)];
export const meta = {
  id: 'illini-union', name: 'Illini Union', osm: 'w137475374',
  doors: [
    // 0: Quad, SE foyer (C159E, the accessible automatic doors), the middle of its three arched doorways
    { at: OW(-17.75, 0), half: 2.4, label: 'Enter Illini Union (Quad, southeast doors)' },
    // 1: Quad, SW foyer (C159W): its east doorway (the middle one is 3.7 m further west)
    { at: OW(14.85, 0), half: 2.4, label: 'Enter Illini Union (Quad, southwest doors)', local: [14.85 + DX, 1.3, 0] },
    // 2: Green Street: the three arched doors under the portico into the north vestibule (pinned: the OSM outline
    //    includes the portico, so a snapped door would sit on its front edge 5 m out)
    { at: OW(0, 90.3), pin: true, n: NO, half: 5.2, label: 'Enter Illini Union (Green St)', local: [DX, 88.3, Math.PI] },
    // 3, 4: the French doors on the west front, onto the Diana Fountain court (into the west corridor)
    { at: OW(26.3, 49.2), half: 1.6, label: 'Enter Illini Union (west doors, by the café)', local: [24.4 + DX, 49.2, -0.55] },
    { at: OW(26.3, 34.3), half: 1.6, label: 'Enter Illini Union (west doors)', local: [24.4 + DX, 34.3, -0.5] },
    // 5: east side door (automatic) into the east corridor, by the café
    { at: OW(-26.3, 51.5), half: 1.6, label: 'Enter Illini Union (east doors)', local: [-24.4 + DX, 51.5, 0.6] },
    // 6: the NW wing's west vestibule (by Altgeld), into the President's Lounge
    { at: OW(48.6, 78.7), half: 1.4, label: "Enter Illini Union (west, President's Lounge)", local: [46.9 + DX, 78.7, -Math.PI / 2] },
    // 7: the NE wing's east door, off the Green St drive, into the corridor between rooms 103 and 104
    { at: OW(-43.4, 79.3), half: 1.6, label: 'Enter Illini Union (northeast door)', local: [-41.6 + DX, 80.0, Math.PI / 2] },
  ],
};

// a kit that adds (dx, dz) to every coordinate it is given (the module draws in frame O; see DX)
const XZ = {
  box: [[1, 3], [4, 6]], boxC: [[1, 3]], geo: [[2, 4]], cyl: [[1, 3]], floor: [[1, 2], [3, 4]], ceiling: [[1, 2], [3, 4]],
  wall: [[1, 2], [3, 4]], room: [[0, 1], [2, 3]], stairs: [[0, 1], [2, 3]], railing: [[0, 1], [2, 3]],
  light: [[0, 2]], lightPanel: [[0, 2]], pendant: [[0, 2]], text: [[1, 3]], screen: [[1, 3]], whiteboard: [[0, 2]],
  poster: [[0, 2]], menuBoard: [[0, 2]], spot: [[1, 2]], exit: [[0, 1]], solidBox: [[0, 1], [2, 3]], solidCircle: [[0, 1]],
  npc: [[0, 1]], table: [[0, 1]], roundTable: [[0, 1]], chair: [[0, 1]], stool: [[0, 1]], sofa: [[0, 1]], booth: [[0, 1]],
  desk: [[0, 1]], officeChair: [[0, 1]], counter: [[0, 1]], shelf: [[0, 1]], fridge: [[0, 1]], plant: [[0, 1]], bin: [[0, 1]],
};
const P3 = { quad: [1, 2, 3, 4], tube: [1, 2] };            // [x, y, z] arguments
const RING = { solid: 0, floorZone: 0, ceilZone: 0 };      // [[x, z], ...] arguments
function shiftKit(k, dx, dz) {
  const wrap = {};
  return new Proxy(k, {
    get(t, key) {
      // the module pushes ramps (stair flights) itself
      if (key === 'ramps') return { push: (...rs) => t.ramps.push(...rs.map(r => ({ ...r, x0: r.x0 + dx, x1: r.x1 + dx, z0: r.z0 + dz, z1: r.z1 + dz }))) };
      const f = t[key];
      if (typeof f !== 'function') return f;
      const c = wrap[key];
      if (c && c.f === f) return c.g;                     // (re-wrapped when a method is swapped, see shadowless)
      let g;
      if (key === 'entrance') g = (o = {}) => f.call(t, { ...o, x: (o.x ?? 0) + dx });   // draws at z 0: only with dz 0
      else if (XZ[key]) g = (...a) => {
        for (const [i, j] of XZ[key]) { if (typeof a[i] === 'number') a[i] += dx; if (typeof a[j] === 'number') a[j] += dz; }
        if (key === 'npc' && a[2] && a[2].path) a[2] = { ...a[2], path: a[2].path.map(([x, z]) => [x + dx, z + dz]) };
        return f.apply(t, a);
      };
      else if (P3[key]) g = (...a) => { for (const i of P3[key]) if (a[i]) a[i] = [a[i][0] + dx, a[i][1], a[i][2] + dz]; return f.apply(t, a); };
      else if (key in RING) g = (r, ...a) => f.call(t, r.map(([x, z]) => [x + dx, z + dz]), ...a);
      else g = f.bind(t);
      wrap[key] = { f, g };
      return g;
    },
    set(t, key, v) { t[key] = v; return true; },
    deleteProperty(t, key) { delete t[key]; return true; },
  });
}

const YB = -4.5;          // lower level floor
const YBC = -1.1;         // lower level ceiling
const H0 = 4.4;           // main level ceiling
const HC = 5.4;           // Courtyard Café ceiling
const XW = 25.8, XE = -25.9;  // inner faces of the stem's west and east walls
const Y2 = 5.3;           // second floor
const H2 = 8.6;           // second floor ceiling
const Y3 = 9.1;           // third floor (hotel landings only)
const ST = 12.3;          // top of the foyer stair shafts
const BH = 11.6;          // Ballroom ceiling (it rises through the third floor)

export function build(ik0, ctx) {
  let ik = shiftKit(ik0, DX, 0);   // frame O (see DX); briefly re-made with a z shift for the café block
  const flags = (ctx && ctx.flags) || {};
  ik.ambient = { sky: '#fff3e2', ground: '#6e5f4e', k: 0.68, env: 0.5 };
  ik.keyK = 0.35;
  ik.exposure = 1.0;

  const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
  const BLUE = '#8ea8c6', TRIM = '#f2eee4', CREAM = '#efe7d6', WOOD = '#6e4428';
  // Ceilings face down, so only the dim brown "ground" light reached them, except near one of the eight point lights:
  // white by the lounge lamp, chocolate everywhere else. They are drawn unlit instead, in their own colour.
  const ceil0 = ik0.ceiling;
  ik0.ceiling = function (m, x0, z0, x1, z1, y, o = {}) { return ceil0.call(this, 'glow', x0, z0, x1, z1, y, { ...o, color: C(o.color ?? this._spec(m).color ?? '#ffffff', 0.88) }); };

  // ------------------------------------------------------------------ helpers (absolute coordinates)
  // wall along x at z (xa < xb); openings [{ x0, x1, y0, y1, glass }] in absolute x and y
  const wz = (z, xa, xb, y0, y1, ops = [], o = {}) => ik.wall(o.m || 'plaster', xa, z, xb, z, y0, y1, {
    thick: o.t ?? 0.2, color: o.c, window: o.win || 'window', collide: o.collide,
    openings: ops.map(p => ({ at: p.x0 - xa, w: p.x1 - p.x0, y0: p.y0 ?? y0, y1: p.y1 ?? y0 + 2.3, glass: p.glass })) });
  // wall along z at x (za < zb)
  const wx = (x, za, zb, y0, y1, ops = [], o = {}) => ik.wall(o.m || 'plaster', x, za, x, zb, y0, y1, {
    thick: o.t ?? 0.2, color: o.c, window: o.win || 'window', collide: o.collide,
    openings: ops.map(p => ({ at: p.z0 - za, w: p.z1 - p.z0, y0: p.y0 ?? y0, y1: p.y1 ?? y0 + 2.3, glass: p.glass })) });
  // a door drawn on a wall face (closed): leaf, frame, handle. ry: the way the door faces
  const doorLeaf = (x, y, z, ry, w = 1.0, h = 2.2, o = {}) => {
    const c = Math.cos(ry), s = Math.sin(ry), off = (d) => [x + s * d, z + c * d];
    const [fx, fz] = off(0.02), [lx, lz] = off(0.05), [hx, hz] = off(0.09);
    ik.boxC('paint', fx, y, fz, w + 0.16, h + 0.08, 0.04, { ry, color: o.frame || TRIM });
    ik.boxC(o.mat || 'wood', lx, y, lz, w, h, 0.04, { ry, color: o.color || WOOD });
    if (o.lite) { const [gx, gz] = off(0.075); ik.boxC('glass', gx, y + h * 0.45, gz, w * 0.6, h * 0.42, 0.01, { ry }); }
    const hs = (w / 2 - 0.12) * (o.hand || 1);
    ik.boxC('chrome', hx + c * hs, y + 1.0, hz - s * hs, 0.03, 0.03, 0.12, { ry: ry + Math.PI / 2, color: '#c9c9c9' });
  };
  // skirting along a wall face
  const skirt = (x0, z0, x1, z1, y, c = '#3b3330', h = 0.14) => ik.box('paint', x0, y, z0, x1, y + h, z1, { color: c });
  // recessed downlight (unlit glow disc)
  const can = (x, y, z, k = 3) => ik.geo('glow', new THREE.CircleGeometry(0.09, 10), x, y - 0.005, z, { rx: Math.PI / 2, color: C('#fff1d8', k) });
  const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); };
  const R = rng(1941);
  // a cheap pendant: cord, cone shade, glowing underside
  const lite = (x, y, z, drop, shade) => {
    ik.tube('metal', [x, y, z], [x, y - drop, z], 0.006, 4);
    ik.geo('metal', new THREE.CylinderGeometry(0.05, 0.2, 0.2, 9, 1, true), x, y - drop - 0.1, z, { color: shade });
    ik.geo('glow', new THREE.CircleGeometry(0.19, 9), x, y - drop - 0.19, z, { rx: Math.PI / 2, color: C('#ffe2b0', 3.5) });
  };
  // a cheap round pedestal table
  const roundTable = (x, z, r = 0.45, o = {}) => {
    const y = o.y || 0, h = o.h ?? 0.74;
    ik.cyl(o.top || 'wood', x, y + h - 0.035, z, r, r, 0.035, { color: o.topColor, seg: 14 });
    ik.cyl(o.leg || 'metal', x, y, z, 0.035, 0.035, h - 0.035, { color: o.legColor, seg: 6, open: true });
    ik.cyl(o.leg || 'metal', x, y, z, 0.2, 0.23, 0.025, { color: o.legColor, seg: 8 });
    ik.solidCircle(x, z, r, y, y + h);
  };
  // a chair (sitter faces ry, like ik.chair) with open-ended legs: cheaper than the kit's
  const chair = (x, z, ry = 0, o = {}) => {
    const y = o.y || 0, m = o.mat || 'plastic', c = o.color || '#3a3f47', cs = Math.cos(ry), sn = Math.sin(ry), L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    ik.boxC(m, x, y + 0.43, z, 0.44, 0.05, 0.42, { ry, color: c });
    const [bx, bz] = L(0, -0.2); ik.boxC(m, bx, y + 0.5, bz, 0.42, 0.4, 0.04, { ry, color: c, skip: 'b' });
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [0.19, 0.18], [-0.19, 0.18]]) { const [px, pz] = L(lx, lz); ik.boxC(o.leg || 'metal', px, y, pz, 0.025, 0.43, 0.025, { ry, color: o.legColor, skip: 'tb' }); }
  };

  // ---- helpers for the floors above
  // Geometry above the main level casts no shadow: the overhead key light has to keep reaching the rooms below (their
  // ceilings let it through, as before). Metals share one bucket up there to keep the draw calls down.
  const mat0 = ik.material;
  const shadowless = (on) => {
    if (!on) { delete ik.material; return; }
    ik.material = (s) => {
      const r = ik._spec(s);
      if (r.glow || r.clear !== undefined) return mat0.call(ik, s);
      const q = { ...r, noShadow: true }; if (q.metal) { q.rough = 0.35; q.metal = 0.9; }
      return mat0.call(ik, q);
    };
  };
  // an upward-facing strip (x0 < x1, z0 < z1)
  const upQuad = (m, x0, z0, x1, z1, y, c) => ik.quad(m, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c);
  // a sloped side panel in the plane x, from (zA, yA0..yA1) to (zB, yB0..yB1); face +1 looks to +x, -1 to -x
  const sidePanel = (m, x, zA, zB, yA0, yA1, yB0, yB1, face, c) => {
    const a = [x, yA0, zA], b = [x, yB0, zB], cc = [x, yB1, zB], d = [x, yA1, zA];
    if ((zB > zA ? -1 : 1) === face) ik.quad(m, a, b, cc, d, c); else ik.quad(m, a, d, cc, b, c);
  };
  // stepped collision along a sloped edge (a stair's open side): from (zA, yA) to (zB, yB), band x0..x1
  const guard = (x0, x1, zA, zB, yA, yB, step = 0.5) => {
    const k = Math.max(1, Math.ceil(Math.abs(zB - zA) / step));
    for (let j = 0; j < k; j++) {
      const za = zA + (zB - zA) * j / k, zb = zA + (zB - zA) * (j + 1) / k, ya = yA + (yB - yA) * j / k, yb = yA + (yB - yA) * (j + 1) / k;
      ik.solidBox(Math.min(x0, x1), Math.min(za, zb), Math.max(x0, x1), Math.max(za, zb), Math.min(ya, yb) - 0.3, Math.max(ya, yb) + 1.0);
    }
  };
  // A thin stone flight with a sloped soffit, climbing from (zA, yA) to (zB, yB) between x0 and x1 (walkable ramp).
  // o.sides: stringer faces to draw, e.g. [[x, face]]
  const flight = (x0, x1, zA, zB, yA, yB, o = {}) => {
    if (x0 > x1) [x0, x1] = [x1, x0];
    const n = Math.max(2, Math.round((yB - yA) / 0.17)), dz = (zB - zA) / n, rise = (yB - yA) / n, m = o.mat || 'terrazzo', c = o.color || '#9d8f7c';
    for (let i = 0; i < n; i++) {
      const top = yA + rise * (i + 1), za = zA + dz * i, zb = za + dz;
      ik.box(m, x0, top - rise - 0.1, za, x1, top, zb, { color: c, skip: 'b' });
      const e = za, f = za + Math.sign(dz) * 0.06;
      upQuad('matte', x0, Math.min(e, f), x1, Math.max(e, f), top + 0.003, '#3b342c');
    }
    // soffit (through the back corners of the steps, so their undersides stay hidden) and stringers
    const yA0 = yA - 0.1 - rise, yB0 = yB - 0.1 - rise;
    const [p, q] = zB > zA ? [x0, x1] : [x1, x0];
    ik.quad('paint', [p, yA0, zA], [q, yA0, zA], [q, yB0, zB], [p, yB0, zB], o.soffit || '#ece6da');
    for (const [x, face] of (o.sides || [])) sidePanel('paint', x, zA, zB, yA0 - 0.04, yA + 0.12, yB0 - 0.04, yB + 0.12, face, o.soffit || '#ece6da');
    ik.ramps.push({ x0, z0: Math.min(zA, zB), x1, z1: Math.max(zA, zB), axis: 'z', neg: zB < zA, y0: yA, y1: yB });
  };
  // a balustrade along x from (zA, yA) to (zB, yB) floor heights: wood rail, white balusters (from o.base where the
  // floor is lower), stepped collision
  const riseRail = (x, zA, zB, yA, yB, o = {}) => {
    const base = o.base ?? -Infinity;
    ik.tube('wood', [x, Math.max(yA + 1.0, base + 0.06), zA], [x, Math.max(yB + 1.0, base + 0.06), zB], 0.035, 6);
    const n = Math.max(2, Math.round(Math.abs(zB - zA) / 0.3));
    for (let i = 0; i <= n; i++) {
      const f = i / n, y = yA + (yB - yA) * f, y0 = Math.max(y, base), z = zA + (zB - zA) * f;
      if (y + 1.0 - y0 > 0.1) ik.tube('paint', [x, y0, z], [x, y + 1.0, z], 0.016, 5);
    }
    if (o.solid !== false) guard(x - 0.12, x + 0.12, zA, zB, yA, yB);
  };

  // ===================================================================================================== MAIN LEVEL
  // ---- exterior shell of the stem (south front, east and west walls), 0.4 thick, outside the inner faces
  // South (Quad) front, as on the plan and the photos: no centre door. The South Lounge has three shallow bay windows
  // (x 7.9, 0.55, -6.85); each foyer has three arched doorways (glazed doors under fanlights): SE foyer x -13.95, -17.75
  // (doors[0]) and -21.5, SW foyer 14.85 (doors[1]), 18.55 and 22.1. The outer one of each three is behind the stair
  // shaft's landing, so it is drawn as a closed French door.
  const BAYS = [7.9, 0.55, -6.85];
  const QD = [[-13.95, 0], [-17.75, 0], [14.85, 1], [18.55, 1]];   // working doorways: [x, door]
  const FW = [-21.5, 22.1];
  const southOps = [];
  for (const c of BAYS) southOps.push({ x0: c - 2.7, x1: c + 2.7, y0: 0, y1: 3.75 });
  for (const [c] of QD) southOps.push({ x0: c - 0.95, x1: c + 0.95, y0: 0, y1: 3.85 });
  for (const c of FW) southOps.push({ x0: c - 0.85, x1: c + 0.85, y0: 0.35, y1: 4.15, glass: 'window' });
  southOps.sort((a, b) => a.x0 - b.x0);
  // the south wall is split at the foyer partitions so each room gets its own colour
  const splitOps = (ops, a, b) => ops.filter(p => p.x0 >= a && p.x1 <= b);
  wz(-0.2, -12.4, 12.4, 0, H0, splitOps(southOps, -12.4, 12.4), { t: 0.4, c: BLUE });
  wz(-0.2, 12.4, XW + 0.4, 0, H0, splitOps(southOps, 12.4, XW), { t: 0.4, c: CREAM });
  wz(-0.2, XE - 0.4, -12.4, 0, H0, splitOps(southOps, XE, -12.4), { t: 0.4, c: CREAM });
  // the doorways: open glazed doors (the kit's entrance: frame, leaves swung back, daylight beyond, a mat, the way out),
  // white casings, and the fanlight in the arch over the transom
  for (const [c, door] of QD) {
    ik.entrance({ x: c, w: 1.9, h: 2.9, thick: 0.4, frameColor: '#f3f0e8', mat: '#3a3330' });
    if (door) ik0.exits[ik0.exits.length - 1].door = door;
    for (const s of [-1, 1]) ik.box('paint', c + s * 0.95, 0, 0.0, c + s * 1.1, 2.9, 0.06, { color: TRIM });
    const r = 0.95, sh = new THREE.Shape();
    sh.moveTo(r + 0.02, 0); sh.lineTo(r + 0.02, r + 0.04); sh.lineTo(-r - 0.02, r + 0.04); sh.lineTo(-r - 0.02, 0); sh.absarc(0, 0, r, Math.PI, 0, true);
    ik.geo('plaster', new THREE.ShapeGeometry(sh, 10), c, 2.9, 0.005, { color: CREAM });
    ik.geo('window', new THREE.CircleGeometry(r, 12, 0, Math.PI), c, 2.9, -0.3, {});
    ik.geo('paint', new THREE.TorusGeometry(r, 0.035, 3, 10, Math.PI), c, 2.9, 0.02, { color: TRIM });
    ik.box('paint', c - 0.97, 2.86, -0.34, c + 0.97, 2.96, 0.04, { color: TRIM });
    ik.box('paint', c - 0.02, 2.96, -0.32, c + 0.02, 2.9 + r, -0.28, { color: TRIM });
  }
  // the closed French doors over the stair landings: white casing, glazing bars, spandrels closing the arch
  for (const c of FW) {
    const r = 0.83, wc = CREAM;
    const sh = new THREE.Shape(); sh.moveTo(r + 0.02, 0); sh.lineTo(r + 0.02, r + 0.04); sh.lineTo(-r - 0.02, r + 0.04); sh.lineTo(-r - 0.02, 0);
    sh.absarc(0, 0, r, Math.PI, 0, true);
    ik.geo('plaster', new THREE.ShapeGeometry(sh, 10), c, 3.3, 0.005, { color: wc });
    ik.geo('paint', new THREE.TorusGeometry(r, 0.035, 3, 10, Math.PI), c, 3.3, 0.02, { color: TRIM });
    for (const s of [-1, 1]) ik.box('paint', c + s * 0.85, 0.3, 0.0, c + s * 0.95, 3.32, 0.07, { color: TRIM });
    ik.box('paint', c - 0.95, 0.3, 0.0, c + 0.95, 0.4, 0.12, { color: TRIM });                 // sill
    ik.box('paint', c - 0.03, 0.4, -0.2, c + 0.03, 4.1, -0.17, { color: TRIM });                // centre mullion
    for (const y of [1.3, 2.3, 3.3]) ik.box('paint', c - 0.85, y - 0.025, -0.2, c + 0.85, y + 0.025, -0.17, { color: TRIM });
  }
  // bay windows: three glazed faces projecting 0.8 m onto the terrace, a cushioned window seat
  for (const c of BAYS) {
    const hw = 2.7, hf = 1.75, pr = 0.8;          // canted bays: a wide front, short angled sides (the Quad photos)
    const P = [[c - hw, 0], [c - hf, -pr], [c + hf, -pr], [c + hw, 0]];
    ik.floor('oak', c - hw, -pr, c + hw, 0.05, 0, { color: '#9a6a40' });          // (overlaps the lounge floor: no seam)
    ik.ceiling('paint', c - hw, -pr, c + hw, 0, 3.75, { color: '#f4f1ea' });
    for (let k = 0; k < 3; k++) {
      const [ax, az] = P[k], [bx, bz] = P[k + 1];
      ik.quad('window', [ax, 0.8, az - 0.05], [bx, 0.8, bz - 0.05], [bx, 3.7, bz - 0.05], [ax, 3.7, az - 0.05]);
      const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      ik.boxC('paint', mx, 0, mz + 0.05, L, 0.8, 0.12, { ry, color: TRIM });                 // panelled base
      ik.boxC('paint', mx, 3.7, mz, L, 0.08, 0.14, { ry, color: TRIM });
      const n = Math.max(2, Math.round(L / 0.8));
      for (let j = 0; j <= n; j++) { const f = j / n; ik.boxC('paint', ax + (bx - ax) * f, 0.8, az + (bz - az) * f, 0.05, 2.9, 0.05, { ry, color: TRIM }); }
      ik.boxC('paint', mx, 2.98, mz, L, 0.04, 0.05, { ry, color: TRIM });
      ik.boxC('fabric', mx + Math.sin(ry) * 0.0, 0.42, mz + 0.28 * Math.cos(ry), L - 0.1, 0.12, 0.5, { ry, color: '#7b2c33' });
      ik.solid([[ax, az], [bx, bz], [bx + 0.01, bz - 0.25], [ax - 0.01, az - 0.25]].map(([x, z]) => [x, z]), 0, 3.8);
    }
    ik.solidBox(c - hw, -pr - 0.3, c + hw, -pr + 0.45, 0, 3.8);          // the seat run
  }
  // east and west walls of the south zone (stem): east has windows, west adjoins the SW wing (doors to the Quad Shop)
  wx(XE - 0.2, -0.4, 16, 0, H0, [{ z0: 11.4, z1: 12.7, y0: 1.15, y1: 3.95 }], { t: 0.4, c: CREAM });
  wx(XW + 0.2, -0.4, 16, 0, H0, [{ z0: 11.0, z1: 13.6, y0: 0, y1: 2.6 }], { t: 0.4, c: CREAM });
  ik.box('glass', XW + 0.05, 0, 11.0, XW + 0.12, 2.6, 13.6, {});
  ik.box('glow', XW + 0.35, 0, 11.0, XW + 0.4, 2.6, 13.6, { color: C('#fff4e2', 1.2) });     // the bright shop beyond
  ik.solidBox(XW, 11.0, XW + 0.4, 13.6, 0, 3);
  ik.text('Quad Shop', XW - 0.02, 2.95, 12.3, { w: 2.2, h: 0.34, ry: -Math.PI / 2, bg: '#13294b', fg: '#ffffff' });

  // ---- floors of the south zone (stair holes in the foyers: x 21.3..XW and XE..-21.3, z 0..6.3)
  ik.floor('oak', -12.4, 0, 12.4, 9.8, 0, { color: '#a06a3c' });
  ik.floor('terrazzo', 12.4, 0, 21.3, 9.8, 0, { color: '#d9d0c2' });
  ik.floor('terrazzo', -21.3, 0, -12.4, 9.8, 0, { color: '#d9d0c2' });
  ik.floor('terrazzo', 21.3, 6.3, XW, 9.8, 0, { color: '#d9d0c2' });
  ik.floor('terrazzo', XE, 6.3, -21.3, 9.8, 0, { color: '#d9d0c2' });
  ik.floor('terrazzo', XE, 9.8, XW, 15.6, 0, { color: '#d9d0c2' });
  // border strip on the hall floor
  ik.box('terrazzo', XE, 0, 9.85, XW, 0.004, 10.1, { color: '#8a3b2c' });
  ik.ceiling('paint', -12.4, 0, 12.4, 9.8, H0, { color: '#f6f3ec' });
  // (the foyer ceilings stop at the stair shafts, x 21.3..XW and XE..-21.3, z 0..6.3, which rise to the floors above)
  ik.ceiling('paint', 12.4, 0, 21.3, 6.3, H0, { color: '#f6f3ec' });
  ik.ceiling('paint', 12.4, 6.3, XW, 9.8, H0, { color: '#f6f3ec' });
  ik.ceiling('paint', -21.3, 0, -12.4, 6.3, H0, { color: '#f6f3ec' });
  ik.ceiling('paint', XE, 6.3, -12.4, 9.8, H0, { color: '#f6f3ec' });
  ik.ceiling('paint', XE, 9.8, XW, 15.6, H0, { color: '#f6f3ec' });

  // ---- South Lounge: partitions to the foyers (cased openings), north wall with the wide opening to the hall
  wx(12.4, 0, 9.8, 0, H0, [{ z0: 3.2, z1: 6.6, y1: 3.0 }], { c: BLUE });
  wx(-12.4, 0, 9.8, 0, H0, [{ z0: 3.2, z1: 6.6, y1: 3.0 }], { c: BLUE });
  wz(9.8, -12.4, 12.4, 0, H0, [{ x0: -12.0, x1: -10.6, y1: 2.6 }, { x0: -3.2, x1: 3.2, y1: 3.4 }, { x0: 10.6, x1: 12.0, y1: 2.6 }], { c: BLUE });
  // white casings on the openings
  for (const s of [-1, 1]) {
    ik.box('paint', s * 12.25, 3.0, 3.05, s * 12.55, 3.2, 6.75, { color: TRIM });
    ik.box('paint', -3.35, 3.4, 9.65, 3.35, 3.6, 9.95, { color: TRIM });
    ik.box('paint', s * 3.2, 0, 9.65, s * 3.45, 3.4, 9.95, { color: TRIM });
  }
  // cornice, dado and skirting round the lounge
  ik.box('paint', -12.3, H0 - 0.2, 0.0, 12.3, H0, 0.22, { color: TRIM });
  ik.box('paint', -12.3, H0 - 0.2, 9.48, 12.3, H0, 9.7, { color: TRIM });
  ik.box('paint', 12.08, H0 - 0.2, 0, 12.3, H0, 9.7, { color: TRIM });
  ik.box('paint', -12.3, H0 - 0.2, 0, -12.08, H0, 9.7, { color: TRIM });
  skirt(-12.3, 0.0, 12.3, 0.06, 0, '#efe9dc', 0.2); skirt(-12.3, 9.64, 12.3, 9.7, 0, '#efe9dc', 0.2);
  skirt(12.24, 0, 12.3, 9.7, 0, '#efe9dc', 0.2); skirt(-12.3, 0, -12.24, 9.7, 0, '#efe9dc', 0.2);
  // two white columns with capitals, and pilasters on the long walls
  for (const x of [-4.6, 4.6]) {
    ik.boxC('paint', x, 0, 5.2, 0.62, 0.25, 0.62, { color: TRIM, collide: [0, 3] });
    ik.boxC('plaster', x, 0.25, 5.2, 0.5, H0 - 0.75, 0.5, { color: '#a9bdd4' });
    ik.boxC('paint', x, H0 - 0.5, 5.2, 0.72, 0.5, 0.72, { color: TRIM });
    ik.solidBox(x - 0.31, 4.89, x + 0.31, 5.51, 0, H0);
  }
  for (const [x, z] of [[-10.95, 0.06], [-3.15, 0.06], [4.22, 0.06], [11.5, 0.06], [-7.5, 9.62], [7.5, 9.62]]) ik.boxC('paint', x, 0, z, 0.5, H0 - 0.2, 0.12, { color: TRIM });
  // ceiling medallions and downlights
  for (const x of [-8.5, 0, 8.5]) { ik.cyl('paint', x, H0 - 0.04, 5.0, 0.55, 0.55, 0.04, { color: '#ffffff', seg: 20 }); ik.cyl('paint', x, H0 - 0.08, 5.0, 0.3, 0.38, 0.04, { color: '#f7f4ec', seg: 16 }); }
  for (const x of [-10.5, -6.5, -2.5, 2.5, 6.5, 10.5]) for (const z of [2.4, 7.6]) can(x, H0, z, 3.2);
  // fireplace on the west partition (lounge side)
  ik.box('marble', 12.0, 0, 7.2, 12.3, 1.35, 9.2, { color: '#e9e4da' });
  ik.box('paint', 11.95, 1.3, 7.05, 12.3, 1.42, 9.35, { color: TRIM });
  ik.box('matte', 12.05, 0.05, 7.65, 12.31, 0.95, 8.75, { color: '#1a1714' });
  ik.box('marble', 11.4, 0, 7.0, 12.3, 0.03, 9.4, { color: '#d8d0c4' });
  ik.solidBox(11.4, 7.0, 12.3, 9.4, 0, 1.4);
  ik.text('', 12.27, 2.35, 8.2, { w: 1.4, h: 1.0, ry: -Math.PI / 2, bg: '#3e4f3a', draw: (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fb0c9'); gr.addColorStop(0.55, '#d8c79a'); gr.addColorStop(0.56, '#4f6b3a'); gr.addColorStop(1, '#2f4426');
    g.fillStyle = gr; g.fillRect(10, 10, W - 20, H - 20);
    g.fillStyle = '#7a1f1f'; g.fillRect(W * 0.42, H * 0.28, W * 0.18, H * 0.28); g.fillStyle = '#3a2a1e'; g.beginPath(); g.moveTo(W * 0.4, H * 0.3); g.lineTo(W * 0.51, H * 0.16); g.lineTo(W * 0.62, H * 0.3); g.fill();
    g.strokeStyle = '#b48a3c'; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12);
  } });
  // rugs and furniture: Georgian lounge groups, a study table, armchairs in the bays
  const rug = (x0, z0, x1, z1, c = '#7c2d2a', b = '#22304a') => { ik.box('carpet', x0, 0, z0, x1, 0.012, z1, { color: b }); ik.box('carpet', x0 + 0.25, 0, z0 + 0.25, x1 - 0.25, 0.016, z1 - 0.25, { color: c }); };
  rug(-11.2, 1.5, -5.8, 8.6); rug(-3.0, 1.6, 3.0, 8.4, '#8a3a2c', '#2b3a4d'); rug(5.8, 1.5, 11.2, 6.6, '#6e2a33');
  const club = (x, z, ry, c = '#5a2e1e') => {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    ik.boxC('leather', x, 0.12, z, 0.85, 0.32, 0.8, { ry, color: c });
    ik.boxC('leather', x - sn * 0.33, 0.44, z - cs * 0.33, 0.85, 0.48, 0.16, { ry, color: c });
    for (const s of [-1, 1]) ik.boxC('leather', x + cs * s * 0.36, 0.44, z - sn * s * 0.36, 0.14, 0.24, 0.8, { ry, color: c });
    ik.boxC('matte', x, 0, z, 0.75, 0.12, 0.7, { ry, color: '#2a1d16' });
    ik.solidCircle(x, z, 0.42, 0, 0.9);
  };
  const lamp = (x, z, y = 0) => { ik.cyl('wood', x, y, z, 0.05, 0.08, 0.62, { color: '#3a2a1e', seg: 8 }); ik.cyl('glow', x, y + 0.62, z, 0.16, 0.22, 0.32, { color: C('#ffe6bb', 1.6), seg: 12, open: true }); };
  // group west: sofa + two club chairs around a coffee table
  ik.sofa(-8.5, 7.6, 2.2, Math.PI, { mat: 'fabric', color: '#5b6b4f' });
  club(-10.3, 4.6, Math.PI / 2); club(-6.7, 4.6, -Math.PI / 2, '#6b3524');
  ik.table(-8.5, 4.8, 1.2, 0.6, { h: 0.45, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' });
  ik.box('wood', -11.9, 0, 2.0, -11.45, 0.6, 2.6, { color: '#4a3020' }); lamp(-11.68, 2.3, 0.6);
  // centre: a library table with Windsor chairs (students study here)
  ik.table(2.6, 5.0, 2.8, 1.1, { ry: Math.PI / 2, top: 'wood', topColor: '#5d3a22', leg: 'wood', legColor: '#4a2e1c' });
  for (const z of [4.3, 5.7]) { chair(1.7, z, Math.PI / 2, { mat: 'wood', color: '#5a3820', legColor: '#3a2416', leg: 'wood' }); chair(3.5, z, -Math.PI / 2, { mat: 'wood', color: '#5a3820', legColor: '#3a2416', leg: 'wood' }); }
  ik.boxC('metal', 2.55, 0.74, 4.3, 0.24, 0.015, 0.34, { color: '#a6abb1' });
  lamp(2.6, 6.2, 0.74);
  // group east: wing chairs facing each other
  for (const [x, z, ry] of [[7.2, 2.6, 0], [9.8, 2.6, 0], [7.2, 5.4, Math.PI], [9.8, 5.4, Math.PI]]) club(x, z, ry, ry ? '#7a5132' : '#2f4a5f');
  roundTable(8.5, 4.0, 0.42, { h: 0.5, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' });
  // window seats in the bays already have cushions; side tables + lamps by the bays
  for (const x of [11.3, -10.7]) { roundTable(x, 0.75, 0.3, { h: 0.6, top: 'wood', topColor: WOOD }); lamp(x, 0.75, 0.6); }
    ik.light(0, 3.6, 5.0, { color: '#ffe8c8', k: 7, dist: 18 });

  // ---- foyers: the stair shafts (dog-leg flights on the 1941 plan, stacked): down to the lower level, up to the
  // second floor and on to a closed hotel landing on the third. Flights 2.0 wide; down: A (outer) and B (inner) with a
  // landing at z 0..2.6; up: C (inner) to a landing at z 0..2.0, D (outer) to the second floor, E (inner) and F (outer)
  // to the third. A spine wall runs between the inner and outer flights.
  const stairwell = (sd) => {
    const xo = sd > 0 ? XW : XE, xi = 21.3 * sd;               // outer wall face, inner shaft wall line
    const A = [xo - sd * 2.1, xo], B = [xi + sd * 0.2, xi + sd * 2.15], mid = xi + sd * 2.25;
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const [ax0, ax1] = lo(...A), [bx0, bx1] = lo(...B);
    ik.stairs(ax0, 2.6, ax1, 6.3, -2.25, 0, '+z', { mat: 'terrazzo', color: '#9d8f7c', rail: false });
    ik.stairs(bx0, 2.6, bx1, 6.3, YB, -2.25, '-z', { mat: 'terrazzo', color: '#9d8f7c', rail: false });
    // dark nosing strips so the treads read
    for (const [x0, x1, y0, y1, neg] of [[ax0, ax1, -2.25, 0, false], [bx0, bx1, YB, -2.25, true]]) {
      const n = Math.max(2, Math.round((y1 - y0) / 0.17)), len = 3.7;
      for (let i = 0; i < n; i++) {
        const y = y0 + (y1 - y0) * (i + 1) / n + 0.003, e = neg ? 6.3 - len * i / n - 0.06 : 2.6 + len * i / n;
        ik.quad('matte', [x0, y, e], [x0, y, e + 0.06], [x1, y, e + 0.06], [x1, y, e], '#3b342c');
      }
    }
    // landing slab and its solid underside, the mass under the upper flight
    const [lx0, lx1] = lo(xi, xo);
    ik.box('terrazzo', lx0, YB, 0, lx1, -2.25, 2.6, { color: '#cfc6b8', collide: [YB, -2.35] });
    ik.floorZone([[lx0, 0], [lx1, 0], [lx1, 2.6], [lx0, 2.6]], -2.25);
    ik.box('paint', ax0, YB, 2.6, ax1, -2.3, 6.3, { color: '#e8e2d6', collide: [YB, -2.4] });
    // shaft wall on the inner side below the floor, a balustrade above it
    wx(xi + sd * 0.1, 0, 6.3, YB, 0, [], { c: '#ece6da', t: 0.2 });
    const [px0, px1] = lo(xi, xi + sd * 0.2), rx = xi + sd * 0.1;
    ik.box('paint', px0, 0, 0, px1, 1.0, 6.3, { color: TRIM, collide: [-0.3, 1.0] });
    ik.box('wood', px0 - 0.03, 1.0, 0, px1 + 0.03, 1.06, 6.4, { color: '#4a2e1c' });
    // handrails on the outer wall
    ik.tube('steel', [xo - sd * 0.06, 0.9, 6.3], [xo - sd * 0.06, -2.25 + 0.9, 2.6], 0.025);
    ik.tube('steel', [xi + sd * 0.25, -4.5 + 0.9, 6.3], [xi + sd * 0.25, -2.25 + 0.9, 2.6], 0.025);
    // a sign on the shaft's fascia, facing the foyer (up on the inner side, down on the outer)
    const sx = (ax0 + bx1) / 2;
    ik.text('', (sd > 0 ? px0 : px1) - sd * 0.012, H0 - 0.42, 4.2, { w: 2.6, h: 0.5, ry: -sd * Math.PI / 2, bg: '#13294b', fg: '#ffffff', lines: ['Up · Second Floor · Student Organizations', 'Down · The Underground · Rec Room'], size: 0.34 });

    // ---------------- above the main floor (no shadows)
    shadowless(true);
    const LU = 2.65, LE = Y2 + 1.9, z1 = 2.0, sides = (x0, x1) => [[x0, -1], [x1, 1]];
    flight(bx0, bx1, 6.3, z1, 0, LU, { sides: sides(bx0, bx1) });                   // C
    flight(ax0, ax1, z1, 6.3, LU, Y2, { sides: sides(ax0, ax1) });                  // D
    flight(bx0, bx1, 6.3, 2.6, Y2, LE, { sides: sides(bx0, bx1) });                 // E
    flight(ax0, ax1, 2.6, 6.3, LE, Y3, { sides: sides(ax0, ax1) });                 // F
    // landings: up-landing (z 0..2.0), the second-to-third half landing (z 0..2.6), the third floor landing
    for (const [za, zb, y] of [[0, z1, LU], [0, 2.6, LE], [6.3, 9.25, Y3]]) {
      ik.box('terrazzo', lx0, y - 0.3, za, lx1, y, zb, { color: '#cfc6b8' });
      ik.floorZone([[lx0, za], [lx1, za], [lx1, zb], [lx0, zb]], y);
      ik.ceilZone([[lx0, za], [lx1, za], [lx1, zb], [lx0, zb]], y - 0.3);
    }
    // the spine wall between the inner and outer flights
    const [dx0, dx1] = lo(mid - sd * 0.1, mid + sd * 0.1);
    ik.box('paint', dx0, YB, 2.6, dx1, Y3 + 1.0, 6.3, { color: '#efe9dc', collide: true });
    ik.box('paint', dx0, 0, z1, dx1, LE - 0.3, 2.6, { color: '#efe9dc', collide: true });
    ik.box('wood', dx0 - 0.03, Y3 + 1.0, 2.6, dx1 + 0.03, Y3 + 1.06, 6.3, { color: '#4a2e1c' });
    // the open side of C and its landing, toward the foyer: a rising balustrade on the parapet
    riseRail(rx, 6.3, z1, 0, LU, { base: 1.06 });
    riseRail(rx, z1, 0.05, LU, LU);
    // the third floor landing's edge over E, and the inner shaft wall from the main ceiling to the top
    const [hx0, hx1] = lo(xi, mid);
    ik.box('paint', hx0, Y3, 6.22, hx1, Y3 + 1.0, 6.38, { color: TRIM, collide: [Y3 - 0.3, Y3 + 1.0] });
    ik.box('wood', hx0, Y3 + 1.0, 6.18, hx1, Y3 + 1.06, 6.42, { color: '#4a2e1c' });
    ik.box('paint', px0, H0 - 0.8, 0, px1, H0, 6.3, { color: '#f6f3ec' });            // the fascia at the edge of the foyer ceiling
    wx(rx, 0, 6.3, H0, ST, [], { c: '#ece6da' });
    wx(rx, 6.3, 9.25, H2, ST, [], { c: '#ece6da' });
    // the outer wall and the south wall of the shaft (a third floor window), the shaft top
    wx(xo + sd * 0.2, -0.4, 9.45, H0, ST, [], { t: 0.4, c: '#ece6da' });
    wz(-0.2, lx0 - 0.4 * (sd < 0), lx1 + 0.4 * (sd > 0), H2, ST, [{ x0: 24.43 * sd - 0.61, x1: 24.43 * sd + 0.61, y0: 9.45, y1: 11.55 }], { t: 0.4, c: '#ece6da' });
    ik.ceiling('paint', lx0, 0, lx1, 9.25, ST, { color: '#f4f1ea' });
    lite(sx, ST, 1.3, 1.6, '#f2eee4');
    ik.lightPanel((lx0 + lx1) / 2, ST, 7.8, 1.2, 0.6, { k: 2.8 });
    // the hotel landing: a closed door with a card reader
    const hx = (lx0 + lx1) / 2;
    wz(9.35, lx0, lx1, Y3, ST, [], { c: '#e9e3d6' });
    doorLeaf(hx - 0.5, Y3, 9.25, Math.PI, 1.0, 2.25, { color: '#4d3424', hand: -1 });
    doorLeaf(hx + 0.5, Y3, 9.25, Math.PI, 1.0, 2.25, { color: '#4d3424' });
    ik.box('plastic', hx + 1.25, Y3 + 1.1, 9.18, hx + 1.37, Y3 + 1.3, 9.25, { color: '#1c1d20' });
    ik.box('glow', hx + 1.27, Y3 + 1.24, 9.17, hx + 1.35, Y3 + 1.27, 9.18, { color: C('#ff3b2f', 2.2) });
    ik.text('', hx, Y3 + 2.75, 9.22, { w: 2.2, h: 0.5, ry: Math.PI, bg: '#13294b', fg: '#ffffff', lines: ['Illini Union Hotel · Guest Rooms', 'Hotel guests only beyond this door'], size: 0.36 });
    ik.spot('union-hotel', hx, 8.5, 'Try the hotel door', (g) => {
      g.hud.toast('Illini Union Hotel', 'Locked: a card reader blinks red. The third and fourth floors of this wing are the Illini Union Hotel\'s guest rooms. Guests check in downstairs; this door is for room keys only.', 6000);
    }, { y: Y3, r: 1.5 });
    shadowless(false);
  };
  stairwell(1); stairwell(-1);

  // ---- cross hall: the Union Board office, Just BEE Acai, ATMs, a digital sign; corridor mouths
  // north wall of the hall (front of the Illini Rooms block) from the east corridor to the west corridor
  wz(15.7, -12.4, 21.4, 0, H0, [{ x0: 13.2, x1: 20.2, y0: 0, y1: 2.7 }], { c: CREAM });
  wz(15.7, -21.7, -16.8, 0, H0, [], { c: CREAM });            // (open east of it: the east corridor)
  // Illini Union Board office door (with a flyer board)
  doorLeaf(6.4, 0, 15.6, Math.PI, 1.0, 2.25, { color: '#5c3a22', lite: true });
  ik.text('Illini Union Board', 6.4, 2.62, 15.55, { w: 1.6, h: 0.3, ry: Math.PI, bg: '#13294b', fg: '#ffffff', size: 0.55 });
  ik.text('', 4.7, 1.55, 15.5, { w: 0.9, h: 1.25, px: 512, ry: Math.PI, bg: '#e8412c', draw: (g, W, H) => {
    g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.font = `800 ${W * 0.1}px system-ui, sans-serif`; g.fillText('IUB PRESENTS', W / 2, H * 0.11);
    g.font = `900 ${W * 0.13}px system-ui, sans-serif`; g.fillText('THE ALTGELD', W / 2, H * 0.26); g.fillText('DAIRY QUEEN', W / 2, H * 0.38);
    g.fillStyle = '#ffd23f'; g.font = `700 ${W * 0.068}px system-ui, sans-serif`; g.fillText('pop-up, Altgeld Hall', W / 2, H * 0.5);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(W / 2, H * 0.72, W * 0.2, H * 0.1, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a3420'; g.beginPath(); g.ellipse(W / 2, H * 0.69, W * 0.2, H * 0.075, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c9a46a'; g.fillRect(W / 2 - 6, H * 0.8, 12, H * 0.1);
    g.fillStyle = '#ffffff'; g.font = `600 ${W * 0.062}px system-ui, sans-serif`; g.fillText('free Dilly Bars', W / 2, H * 0.95);
  } });
  ik.box('wood', 4.2, 0.85, 15.52, 5.2, 2.25, 15.6, { color: '#8a6a45' });       // the cork board behind the flyer
  ik.spot('union-iub', 6.4, 14.6, 'Read the Illini Union Board door', (g) => {
    g.hud.toast('Illini Union Board', 'A flyer on the IUB door: "The Altgeld Dairy Queen, back by popular demand." In April 2024 the Board ran it as a one-day pop-up on Altgeld\'s second floor, about 800 Dilly Bars. Everyone knows the real one is in the basement. Nobody has found it.', 7000);
  }, { r: 1.6 });
  // Just BEE Acai: a bright little counter in room 171
  ik.floor('tile', 13.2, 15.7, 20.2, 19.4, 0, { color: '#f2efe8', walk: false });
  ik.box('plaster', 13.1, 0, 19.4, 20.3, H0, 19.6, { color: '#f6d34a' });
  ik.counter(16.7, 17.3, 5.6, 0, { body: 'plastic', bodyColor: '#f2c230', top: 'marble', topColor: '#f6f4ef', h: 1.05 });
  ik.solidBox(13.2, 15.7, 20.2, 17.0, 0, 1.0);
  ik.text('Just BEE Acai', 16.7, 2.95, 15.58, { w: 3.0, h: 0.5, ry: Math.PI, bg: '#2b2216', fg: '#f6c932' });
  for (let i = 0; i < 4; i++) ik.cyl('plastic', 14.3 + i * 0.4, 1.05, 17.4, 0.07, 0.06, 0.16, { color: ['#5a2a6e', '#7b3b8f', '#f1d16a', '#5a2a6e'][i], seg: 10 });
  ik.lightPanel(16.7, H0, 17.6, 3.0, 0.6, { k: 3, color: '#fff3d6' });
  // digital sign and a bench on the block front
  ik.box('plastic', -6.0, 1.3, 15.5, -4.0, 2.5, 15.6, { color: '#151517' });
  ik.text('', -5.0, 1.9, 15.48, { w: 1.9, h: 1.1, ry: Math.PI, bg: '#0d1b2a', glow: 1.25, draw: (g, W, H) => {
    g.fillStyle = '#13294b'; g.fillRect(0, 0, W, H * 0.22); g.fillStyle = '#ff5f05'; g.fillRect(0, H * 0.22, W, H * 0.03);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `800 ${H * 0.13}px system-ui, sans-serif`; g.fillText('ILLINI UNION', W * 0.05, H * 0.15);
    g.font = `700 ${H * 0.085}px system-ui, sans-serif`;
    [['Courtyard Café', 'Noontime Performers 12-1'], ['Courtyard Café', 'Courtyard Karaoke Wed 7pm'], ['Underground', 'Food court · Rec Room'], ['Illini Rooms A·B·C', 'Events today']].forEach(([a, b], i) => {
      g.fillStyle = '#ffb347'; g.fillText(a, W * 0.05, H * (0.38 + i * 0.16)); g.fillStyle = '#e8ecf2'; g.fillText(b, W * 0.47, H * (0.38 + i * 0.16));
    });
  } });
  ik.sofa(-1.2, 14.9, 2.0, Math.PI, { mat: 'leather', color: '#2c3e57', d: 0.7 });
  // ATMs on the east block front
  for (const [i, x] of [-17.9, -19.1, -20.3].entries()) {
    ik.boxC('metal', x, 0, 15.25, 0.9, 1.75, 0.5, { color: ['#1a4f8c', '#e8e8e8', '#13294b'][i], collide: true });
    ik.boxC('glow', x, 1.2, 15.0, 0.4, 0.3, 0.02, { color: C('#7fc6ff', 1.3) });
  }
  for (const x of [-8, 0, 8, 16, -16, -22]) ik.lightPanel(x, H0, 12.7, 1.2, 0.6, { k: 2.8 });

  // an exterior door pair (glazed, closed, daylight beyond) in a wall along z at x = wl (axis 'x') or along x at z = wl
  // (axis 'z'), centred at c; s: the side the outside is on (+1: +x or +z). Walk up to it to leave by meta.doors[door].
  const extDoor = (axis, wl, c, s, door, o = {}) => {
    const w = o.w ?? 1.6, h = o.h ?? 2.6, t = o.t ?? 0.4, y = o.y ?? 0, fr = o.frame || '#2b2d30';
    const B = (m, u0, v0, u1, v1, ya, yb, opt = {}) => {
      const ua = Math.min(s * u0, s * u1), ub = Math.max(s * u0, s * u1), va = c + Math.min(v0, v1), vb = c + Math.max(v0, v1);
      if (axis === 'x') ik.box(m, wl + ua, ya, va, wl + ub, yb, vb, opt); else ik.box(m, va, ya, wl + ua, vb, yb, wl + ub, opt);
    };
    B('window', t / 2 + 0.02, -w / 2, t / 2 + 0.05, w / 2, y, y + h, {});
    B('glass', t / 2 - 0.08, -w / 2, t / 2 - 0.05, w / 2, y, y + h, {});
    for (const v of [-w / 2, -0.03, w / 2 - 0.06]) B('paint', t / 2 - 0.11, v, t / 2 - 0.02, v + 0.06, y, y + h, { color: fr });
    B('paint', t / 2 - 0.11, -w / 2, t / 2 - 0.02, w / 2, y + h - 0.08, y + h, { color: fr });
    for (const y1 of [y + 0.95, y + 1.05]) B('chrome', t / 2 - 0.16, -0.35, t / 2 - 0.11, 0.35, y1, y1 + 0.03, { color: '#c9c9c9' });   // push bars
    B('paint', -t / 2 - 0.06, -w / 2 - 0.15, -t / 2, -w / 2, y, y + h + 0.15, { color: TRIM });
    B('paint', -t / 2 - 0.06, w / 2, -t / 2, w / 2 + 0.15, y, y + h + 0.15, { color: TRIM });
    B('paint', -t / 2 - 0.06, -w / 2 - 0.15, -t / 2, w / 2 + 0.15, y + h, y + h + 0.15, { color: TRIM });
    B('matte', -t / 2 - 1.1, -w / 2 + 0.05, -t / 2, w / 2 - 0.05, y, y + 0.012, { color: '#2a2b2e' });
    const ua = Math.min(0, s * (t / 2 + 0.3)), ub = Math.max(0, s * (t / 2 + 0.3));
    if (axis === 'x') ik.solidBox(wl + ua, c - w / 2, wl + ub, c + w / 2, y, y + 3); else ik.solidBox(c - w / 2, wl + ua, c + w / 2, wl + ub, y, y + 3);
    ik.exit(axis === 'x' ? wl - s * 0.05 : c, axis === 'x' ? c : wl - s * 0.05, { door, r: o.r ?? Math.max(1.0, w * 0.6), y });
  };
  const CS = 3.6;   // the Courtyard Café block is drawn in its old place and shifted this far north (see there)

  // ---- the west corridor (C0158W, x 21.4..XW) from the cross hall to the north cross corridor: the Tropical Smoothie
  // front (SW wing) and two glazed doors onto the Diana Fountain court on its west wall (doors[4] and doors[3])
  ik.floor('terrazzo', 21.4, 15.6, XW, 78.5, 0, { color: '#d9d0c2' });
  ik.ceiling('ceiling', 21.4, 15.6, XW, 78.5, 3.6, { color: '#f4f2ec' });
  wx(21.4, 15.6, 50 + CS, 0, 3.6, [], { c: CREAM });
  wx(21.4, 66.3 + CS, 78.5, 0, 3.6, [{ z0: 72.6, z1: 73.6, y1: 2.25 }], { c: CREAM });   // stair 3 and the elevators' block
  doorLeaf(21.5, 0, 73.1, Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0', lite: true });
  wx(XW + 0.2, 16, 78.5, 0, H0, [{ z0: 20.5, z1: 26.5, y0: 0, y1: 2.8 }, { z0: 33.5, z1: 35.1, y0: 0, y1: 2.6 }, { z0: 48.4, z1: 50.0, y0: 0, y1: 2.6 }], { t: 0.4, c: CREAM });
  extDoor('x', XW + 0.2, 34.3, 1, 4, { frame: '#f3f0e8' });             // (white French doors, as on the court photos)
  extDoor('x', XW + 0.2, 49.2, 1, 3, { frame: '#f3f0e8' });
  // Tropical Smoothie Cafe (SW wing) seen through its open front
  ik.box('glow', XW + 0.4, 0, 20.5, XW + 0.45, 2.8, 26.5, { color: C('#fff1d6', 1.25) });
  ik.box('plastic', XW + 0.1, 0, 20.6, XW + 0.38, 1.05, 26.4, { color: '#2f9f6b', collide: true });
  ik.text('Tropical Smoothie Cafe', XW - 0.02, 3.15, 23.5, { w: 3.4, h: 0.44, ry: -Math.PI / 2, bg: '#1f7a50', fg: '#ffffff' });
  doorLeaf(21.5, 0, 44.0, Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0' });
  doorLeaf(21.5, 0, 46.6, Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0' });
  for (let z = 19; z < 78; z += 5) ik.lightPanel(23.6, 3.6, z, 0.6, 1.2, { k: 2.6 });
  for (const z of [29.0, 41.6]) { ik.sofa(XW - 0.5, z, 1.8, -Math.PI / 2, { mat: 'fabric', color: '#3d5270', d: 0.75 }); }
  ik.bin(22.0, 33.0, { color: '#2f5d3a' });
  // ---- the Illini Rooms' corridor (168, x -16.8..-12.4) past their doors to the café; closed block to the east
  // (the credit union, restrooms, stair 10 and elevator 4)
  ik.floor('terrazzo', -16.8, 15.6, -12.4, 50 + CS, 0, { color: '#d9d0c2' });
  ik.ceiling('ceiling', -16.8, 15.6, -12.4, 50 + CS, 3.6, { color: '#f4f2ec' });
  wx(-12.4, 15.6, 50 + CS, 0, 3.6, [], { c: CREAM });
  wx(-16.8, 15.6, 50 + CS, 0, 3.6, [], { c: CREAM });
  for (const z of [20.5, 31.5, 42.5]) {
    doorLeaf(-12.5, 0, z - 0.55, -Math.PI / 2, 1.05, 2.35, { color: '#5c3a22', hand: -1 });
    doorLeaf(-12.5, 0, z + 0.55, -Math.PI / 2, 1.05, 2.35, { color: '#5c3a22' });
  }
  doorLeaf(-16.7, 0, 27.0, Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0', lite: true });
  for (let z = 19; z < 53; z += 5) ik.lightPanel(-14.6, 3.6, z, 0.6, 1.2, { k: 2.6 });
  ik.box('paint', 21.4, 3.6, 15.6, XW, H0, 15.8, { color: CREAM });
  ik.box('paint', -16.8, 3.6, 15.6, -12.4, H0, 15.8, { color: CREAM });
  ik.text('Illini Rooms A · B · C', -14.6, 4.0, 15.58, { w: 3.4, h: 0.36, ry: Math.PI, bg: '#13294b', fg: '#ffffff', size: 0.6 });
  // ---- the east corridor (C0158E, x XE..-21.7) from the cross hall to the north cross corridor, windows on the east
  // lawn, the automatic east doors (doors[5]) by the café, its doorway into the café
  ik.floor('terrazzo', XE, 15.6, -21.6, 78.5, 0, { color: '#d9d0c2' });
  ik.ceiling('ceiling', XE, 15.6, -21.6, 78.5, 3.6, { color: '#f4f2ec' });
  ik.box('paint', XE, 3.6, 15.6, -21.7, H0, 15.8, { color: CREAM });
  wx(-21.7, 15.7, 50 + CS, 0, 3.6, [], { c: CREAM });
  doorLeaf(-21.8, 0, 30.0, -Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0' });
  doorLeaf(-21.8, 0, 41.5, -Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0', lite: true });
  const EW = [21.0, 27.0, 36.0, 45.0, 57.0];
  wx(XE - 0.2, 16, 60.4, 0, H0, [...EW.map(z => ({ z0: z - 0.65, z1: z + 0.65, y0: 1.0, y1: 3.3 })), { z0: 50.7, z1: 52.3, y0: 0, y1: 2.6 }], { t: 0.4, c: CREAM });
  for (const z of EW) { ik.box('paint', XE + 0.0, 0.95, z - 0.75, XE + 0.12, 1.02, z + 0.75, { color: TRIM }); ik.box('paint', XE, 2.12, z - 0.65, XE + 0.04, 2.16, z + 0.65, { color: TRIM }); }
  extDoor('x', XE - 0.2, 51.5, -1, 5);
  wx(XE - 0.2, 60.4, 78.5, 0, H0, [], { t: 0.4, c: CREAM });          // the NE wing beyond (room 104)
  doorLeaf(XE, 0, 66.0, Math.PI / 2, 1.0, 2.25, { color: WOOD, hand: -1 }); doorLeaf(XE, 0, 67.0, Math.PI / 2, 1.0, 2.25, { color: WOOD });
  for (let z = 19; z < 78; z += 5) ik.lightPanel(-23.8, 3.6, z, 0.6, 1.2, { k: 2.6 });
  ik.bin(-22.1, 49.4, { color: '#2f5d3a' });

  // ---- Courtyard Café (room 140). Drawn at x -21.6..21.4, z 50..66.3 and shifted CS north by the kit, to its place on
  // the plan (z 53.6..69.9): the old model had it, and everything north of it, too far south.
  ik = shiftKit(ik0, DX, CS);
  const CZ0 = 50, CZ1 = 66.3, CX0 = -21.6, CX1 = 21.4;
  ik.floor('oak', CX0, CZ0, CX1, CZ1, 0, { color: '#b56c32' });
  ik.ceiling('paint', CX0, CZ0, CX1, CZ1, HC, { color: '#f7f3ea' });
  // south wall: corridor mouths at both ends, the proscenium in the middle
  wz(CZ0, -12.4, 21.4, 0, HC, [{ x0: -5.0, x1: 7.0, y0: 0, y1: 4.0 }], { c: '#c6c2bb' });
  wz(CZ0, CX0, -16.8, 0, HC, [], { c: '#c6c2bb' });
  ik.box('paint', -16.8, 3.6, CZ0 - 0.1, -12.4, HC, CZ0 + 0.1, { color: '#c6c2bb' });
  ik.box('paint', 21.4, 3.6, CZ0 - 0.1, XW, HC, CZ0 + 0.1, { color: '#c6c2bb' });
  // stage: recess behind the proscenium, raised floor, curved apron
  ik.box('wood', -5.0, 0, 46.0, 7.0, 0.62, CZ0, { color: '#3b2a20', collide: true });
  ik.geo('wood', new THREE.CylinderGeometry(3.6, 3.6, 0.62, 24, 1, false, -Math.PI / 2, Math.PI), 1.0, 0.31, CZ0, { color: '#3b2a20', scale: [1, 1, 0.75] });
  ik.solid(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 8; return [1.0 + 3.6 * Math.sin(a), CZ0 + 0.75 * 3.6 * Math.cos(a)]; }), 0, 0.62);
  ik.box('plaster', -5.0, 0, 45.8, 7.0, HC, 46.0, { color: '#7d7a76' });
  ik.box('plaster', -5.2, 0, 46.0, -5.0, 4.0, CZ0, { color: '#8c8984' }); ik.box('plaster', 7.0, 0, 46.0, 7.2, 4.0, CZ0, { color: '#8c8984' });
  ik.ceiling('paint', -5.0, 46.0, 7.0, CZ0, 4.0, { color: '#2b2b2e' });
  // proscenium: white pilasters, an arched head
  for (const x of [-5.6, -5.15, 7.15, 7.6]) { ik.boxC('paint', x, 0, CZ0 + 0.12, 0.38, 4.3, 0.24, { color: TRIM }); ik.boxC('paint', x, 4.3, CZ0 + 0.12, 0.5, 0.25, 0.3, { color: TRIM }); }
  ik.box('paint', -5.8, 4.0, CZ0 + 0.02, 7.8, 4.6, CZ0 + 0.24, { color: TRIM });
  ik.text('Courtyard Café', 1.0, 4.3, CZ0 + 0.25, { w: 4.4, h: 0.5, bg: null, fg: '#24344f', weight: 600, font: 'Georgia, "Times New Roman", serif' });
  // speakers, lighting bars with black cans
  for (const x of [-4.3, 6.3]) ik.box('plastic', x - 0.35, 3.0, CZ0 + 0.3, x + 0.35, 3.8, CZ0 + 0.75, { color: '#1b1b1d' });
  for (const [z, x0, x1] of [[CZ0 + 2.0, -4, 6], [CZ0 + 7.5, -6, 8]]) {
    ik.tube('metal', [x0, HC - 0.6, z], [x1, HC - 0.6, z], 0.03);
    for (let x = x0 + 0.5; x < x1; x += 1.25) { ik.cyl('matte', x, HC - 0.95, z, 0.11, 0.13, 0.32, { color: '#141416', seg: 6 }); ik.tube('metal', [x, HC - 0.62, z], [x, HC - 0.65 - 0.0, z], 0.01); }
  }
  // stage props: mic stand, stool, a keyboard
  ik.tube('chrome', [1.0, 0.62, 51.6], [1.0, 2.05, 51.6], 0.015); ik.stool(1.8, 48.2, { h: 0.75, color: '#1a1a1c' }); void 0;
  ik.box('plastic', -2.6, 0.62, 47.4, -1.2, 1.5, 47.8, { color: '#151517' });
  // west: raised terrace with a white balustrade along the old brick courtyard wall
  const TX0 = 16.2, TY = 0.4, TZ0 = 53.4;
  ik.box('oak', TX0, 0, TZ0, CX1, TY, CZ1, { color: '#b56c32' });
  ik.floorZone([[TX0, TZ0], [CX1, TZ0], [CX1, CZ1], [TX0, CZ1]], TY);
  ik.stairs(TX0, 51.4, CX1 - 1.0, TZ0, 0, TY, '+z', { mat: 'oak', color: '#a86330', rail: false });
  const balustrade = (x0, z0, x1, z1, y) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.28), ry = Math.atan2(-(z1 - z0), x1 - x0);
    ik.boxC('paint', (x0 + x1) / 2, y, (z0 + z1) / 2, L, 0.12, 0.24, { ry, color: TRIM });
    ik.boxC('paint', (x0 + x1) / 2, y + 0.86, (z0 + z1) / 2, L, 0.08, 0.26, { ry, color: TRIM });
    const prof = [[0.05, 0], [0.04, 0.12], [0.075, 0.32], [0.035, 0.62], [0.055, 0.74]].map(([r, h]) => new THREE.Vector2(r, h));
    for (let i = 0; i <= n; i++) { const f = (i + 0.5) / (n + 1); ik.geo('paint', new THREE.LatheGeometry(prof, 5), x0 + (x1 - x0) * f, y + 0.12, z0 + (z1 - z0) * f, { color: TRIM }); }
    for (const f of [0, 1]) ik.boxC('paint', x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f, 0.3, 1.0, 0.3, { color: TRIM });
    const nx = -(z1 - z0) / L * 0.14, nz = (x1 - x0) / L * 0.14;
    ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y - 0.5, y + 0.95);
  };
  balustrade(TX0, TZ0, TX0, CZ1 - 0.2, TY);
  // the terrace's front edge faces the café (a riser), the steps lead up at its south end
  ik.box('paint', TX0 - 0.02, 0, TZ0, TX0, TY, CZ1, { color: '#efe9dc' });
  // brick courtyard wall with arched windows and sconces, white pilasters between
  wx(CX1 + 0.15, CZ0, CZ1, 0, HC, [{ z0: 50.6, z1: 52.8, y0: 0, y1: 2.6 }], { m: 'brick', c: '#9a5a43', t: 0.3 });
  for (const z of [55.5, 59.2, 62.9]) {
    ik.box('paint', CX1 - 0.04, 1.2, z - 0.75, CX1, 3.1, z + 0.75, { color: TRIM });
    ik.box('window', CX1 - 0.06, 1.3, z - 0.62, CX1 - 0.04, 3.0, z + 0.62, {});
    for (const zz of [z - 0.21, z + 0.21]) ik.box('paint', CX1 - 0.09, 1.3, zz - 0.02, CX1 - 0.05, 3.0, zz + 0.02, { color: TRIM });
    for (const yy of [1.85, 2.45]) ik.box('paint', CX1 - 0.09, yy - 0.02, z - 0.62, CX1 - 0.05, yy + 0.02, z + 0.62, { color: TRIM });
    // brick arch over each window
    const sh = new THREE.Shape(); sh.absarc(0, 0, 1.25, 0, Math.PI, false); sh.lineTo(-0.95, 0); sh.absarc(0, 0, 0.95, Math.PI, 0, true); sh.lineTo(1.25, 0);
    ik.geo('brick', new THREE.ShapeGeometry(sh, 12), CX1 - 0.03, 3.1, z, { ry: -Math.PI / 2, color: '#7f4333' });
    ik.geo('paint', new THREE.CircleGeometry(0.93, 14, 0, Math.PI), CX1 - 0.025, 3.1, z, { ry: -Math.PI / 2, color: '#e9e2d3' });
  }
  for (const z of [53.6, 57.3, 61.0, 64.8]) {
    ik.box('metal', CX1 - 0.12, 2.6, z - 0.06, CX1 - 0.02, 2.75, z + 0.06, { color: '#3a3026' });
    ik.geo('glow', new THREE.SphereGeometry(0.09, 8, 6), CX1 - 0.18, 2.85, z, { color: C('#ffcf8a', 3.5) });
  }
  // columns of the café (white, square), the terrace edge colonnade
  for (const z of [55.2, 60.2, 65.2]) { ik.boxC('paint', TX0 + 0.05, TY, z, 0.5, HC - TY, 0.5, { color: TRIM }); ik.solidBox(TX0 - 0.2, z - 0.25, TX0 + 0.3, z + 0.25, 0, HC); }
  for (const x of [-10.6, 9.0]) for (const z of [58.2]) { ik.boxC('paint', x, 0, z, 0.55, HC - 0.4, 0.55, { color: TRIM }); ik.boxC('paint', x, HC - 0.45, z, 0.75, 0.45, 0.75, { color: TRIM }); ik.solidBox(x - 0.28, z - 0.28, x + 0.28, z + 0.28, 0, HC); }
  // the ceiling: deep white coffers with luminous panels (the photo's skylight boxes)
  for (const x of [-15.6, -5.6, 4.4, 13.0]) for (const z of [54.6, 61.8]) {
    const w = x === 13.0 ? 6.0 : 7.2, d = 4.6;
    ik.box('glow', x - w / 2 + 0.5, HC - 0.02, z - d / 2 + 0.5, x + w / 2 - 0.5, HC - 0.01, z + d / 2 - 0.5, { color: C('#fff6e4', 2.4), skip: 't' });
    for (const s of [-1, 1]) {
      ik.box('paint', x - w / 2, HC - 0.55, z + s * d / 2 - 0.25, x + w / 2, HC, z + s * d / 2 + 0.25, { color: '#f4f0e6', skip: 't' });
      ik.box('paint', x + s * w / 2 - 0.25, HC - 0.55, z - d / 2, x + s * w / 2 + 0.25, HC, z + d / 2, { color: '#f4f0e6', skip: 't' });
    }
  }
  for (let x = -19; x <= 19; x += 4.6) for (const z of [51.4, 58.2, 65.4]) can(x, HC - 0.55, z, 2.6);
  // east wall: a doorway to the east corridor (and its outside door)
  wx(CX0, CZ0, CZ1, 0, HC, [{ z0: 53.2, z1: 55.6, y0: 0, y1: 2.6 }], { c: '#c6c2bb' });
  for (const z of [53.2, 55.6]) ik.box('paint', CX0 - 0.12, 0, z - (z < 54 ? 0.15 : 0), CX0 + 0.12, 2.75, z + (z < 54 ? 0 : 0.15), { color: TRIM });
  ik.box('paint', CX0 - 0.12, 2.6, 53.05, CX0 + 0.12, 2.75, 55.75, { color: TRIM });   // (the doorway to the east corridor)
  // café furniture: square green-inlay tables with bentwood chairs
  const cafeTable = (x, z, keep) => {
    ik.boxC('wood', x, 0.705, z, 0.92, 0.035, 0.92, { color: '#a0602c' });
    ik.cyl('metal', x, 0, z, 0.04, 0.04, 0.7, { color: '#1d1d1f', seg: 6, open: true });
    ik.boxC('metal', x, 0, z, 0.62, 0.04, 0.06, { color: '#1d1d1f' }); ik.boxC('metal', x, 0, z, 0.06, 0.04, 0.62, { color: '#1d1d1f' });
    ik.solidBox(x - 0.46, z - 0.46, x + 0.46, z + 0.46, 0, 0.74);
    ik.box('matte', x - 0.36, 0.742, z - 0.36, x + 0.36, 0.746, z + 0.36, { color: '#73887d' });
    for (const [dx, dz, ry] of [[0, -0.66, 0], [0, 0.66, Math.PI], [-0.66, 0, Math.PI / 2], [0.66, 0, -Math.PI / 2]]) {
      if (!keep && R() < 0.3) continue;
      chair(x + dx, z + dz, ry + (R() - 0.5) * 0.35, { mat: 'wood', color: '#b06a35', legColor: '#1c1c1e' });
    }
  };
  // (no row along the north wall: that aisle leads to the five door pairs into the North Lounge)
  for (const x of [-18.6, -14.6, -7.4, -3.6, 0.2, 4.0, 12.6]) for (const z of [55.0, 58.4, 61.6]) {
    if (x < -10 && z > 60) continue;                    // Starbucks
    if (x === -18.6 && z < 56) continue;                // the east door
    if (x > 12 && z < 56) continue;                     // the terrace steps
    if (x > -4 && x < 5 && z < 54) continue;            // the stage apron
    cafeTable(x, z, (x === 0.2 && z === 58.4) || (x === 4.0 && z === 61.6));
  }
  // on the terrace: a long study counter with stools under the windows
  for (const z of [55.0, 58.6, 62.2]) {
    ik.table(19.6, z, 0.9, 2.6, { y: TY, top: 'wood', topColor: '#a0602c', leg: 'metal', legColor: '#1d1d1f' });
    for (const dz of [-0.75, 0.75]) chair(18.75, z + dz, -Math.PI / 2 + Math.PI, { y: TY, mat: 'wood', color: '#b06a35', legColor: '#1c1c1e' });
  }
  // Starbucks in the NE corner (room 140B)
  ik.floor('tile', CX0, 62.15, -10.6, CZ1, 0.002, { color: '#3b3a36', walk: false });
  ik.counter(-16.2, 62.7, 7.0, 0, { body: 'wood', bodyColor: '#4a3426', top: 'marble', topColor: '#e8e4dc', h: 1.0, d: 0.7 });
  ik.box('glass', -19.4, 1.0, 62.4, -17.8, 1.4, 63.0, {});
  ik.box('glow', -19.35, 1.01, 62.45, -17.85, 1.02, 62.95, { color: C('#ffe4b8', 1.4) });
  for (let i = 0; i < 6; i++) ik.cyl('matte', -19.2 + i * 0.25, 1.03, 62.7, 0.07, 0.08, 0.05, { color: ['#c58a4a', '#8a4b26', '#e8c48a'][i % 3], seg: 10 });
  ik.boxC('chrome', -13.4, 1.0, 63.0, 0.8, 0.5, 0.5, { color: '#cfd3d6' }); ik.boxC('chrome', -12.4, 1.0, 63.0, 0.8, 0.5, 0.5, { color: '#cfd3d6' });
  ik.box('wood', CX0, 0, 65.6, -10.6, 1.0, CZ1, { color: '#3c2a1f' });
  ik.box('marble', CX0, 1.0, 65.4, -10.6, 1.04, CZ1, { color: '#e6e1d8' });
  ik.text('STARBUCKS', -15.6, 4.45, 61.97, { w: 3.2, h: 0.5, ry: Math.PI, bg: '#00704a', fg: '#ffffff', size: 0.62 });
  wz(66.4, CX0, -10.6, 0, HC, [], { c: '#3c3a35' });
  ik.menuBoard(-15.6, 2.75, 66.2, 4.2, 1.1, 'Coffee · Espresso · Refreshers', [['Pike Place roast', ''], ['Caffè latte', ''], ['Cold brew', ''], ['Frappuccino', ''], ['Chai tea latte', ''], ['Pastries', '']], Math.PI, { accent: '#d4e9e2', bg: '#1e3932' });
  ik.lightPanel(-15.6, 3.8, 64.6, 6.0, 0.4, { k: 2.4, color: '#fff0d8' });
  for (const x of [-19.2, -17.2, -15.2, -13.2]) lite(x, 3.8, 62.7, 1.2, '#1e3932');
  ik.box('wood', CX0 + 0.1, 1.5, 66.0, -10.8, 1.53, 66.3, { color: '#5a3f2c' }); ik.box('wood', CX0 + 0.1, 1.95, 66.0, -10.8, 1.98, 66.3, { color: '#5a3f2c' });
  for (let i = 0; i < 12; i++) ik.cyl('plastic', CX0 + 0.5 + i * 0.85, 1.53, 66.15, 0.06, 0.05, 0.16, { color: ['#f2f0e8', '#00704a', '#6b4a2f', '#f2f0e8'][i % 4], seg: 6 });
  ik.box('steel', -12.3, 0, 62.4, -11.4, 1.0, 63.05, { color: '#c3c8ce' });
  ik.box('paint', CX0, 3.8, 62.0, -10.6, HC, 62.2, { color: '#2b2622' });
  ik.box('paint', CX0, 3.8, 62.15, -10.6, 3.84, CZ1, { color: '#f2eee6' });
  ik.ceilZone([[CX0, 62.15], [-10.6, 62.15], [-10.6, CZ1], [CX0, CZ1]], 3.8);
  ik.light(1, 4.6, 58.2, { color: '#fff1dc', k: 8, dist: 26 });
  // the north wall: five pairs of doors into the North Lounge (the plan's x 10.1, 5.1, 0.4, -4.35, -9.1)
  const CND = [10.1, 5.1, 0.4, -4.35, -9.1];
  wz(CZ1 + 0.1, -10.6, CX1 + 0.3, 0, HC, CND.map(x => ({ x0: x - 1.0, x1: x + 1.0, y0: 0, y1: 2.6 })), { c: CREAM });
  for (const x of CND) for (const z of [CZ1 - 0.02, CZ1 + 0.16]) {
    for (const sd of [-1, 1]) ik.box('paint', x + sd * 1.0 - (sd < 0 ? 0.14 : 0), 0, z, x + sd * 1.0 + (sd > 0 ? 0.14 : 0), 2.74, z + 0.06, { color: TRIM });
    ik.box('paint', x - 1.14, 2.6, z, x + 1.14, 2.74, z + 0.06, { color: TRIM });
  }
  ik = shiftKit(ik0, DX, 0);

  // ---- NORTH HALF (the plan's main level, north of the café): the North Lounge (122) behind the café's five door
  // pairs; the north cross corridor (C0100) from the east corridor to the west one, with elevators 1-2, the east stair
  // and the hotel front desk on it; the North Lobby (C0100A) with the Information desk; the Green Street vestibule with
  // its steps and ramp down to the three portico doors (doors[2]); east along C0100C to the NE wing's door (doors[7]);
  // west through C0130 and the President's Lounge (135) to the west vestibule's door (doors[6]).
  const NL0 = 70.1, NL1 = 78.5, CC1 = 83.0, LB1 = 86.6, VB1 = 90.3, CH = 3.8, NC0S = 76.8;   // NC0S: the second-floor corridor's south side
  // North Lounge 122 (x -11.2..11.2): oak floor, powder blue walls, a colonnade open to the cross corridor
  ik.floor('oak', -11.2, NL0 - 0.22, 11.2, NL1, 0, { color: '#a06a3c' });          // (from under the café wall: no gap in the doorways)
  ik.ceiling('paint', -11.2, NL0, 11.2, NL1, H0, { color: '#f6f3ec' });
  wx(11.3, 70.0, NL1, 0, H0, [], { c: BLUE });
  wx(-11.3, 70.0, NL1, 0, H0, [], { c: BLUE });
  ik.box('paint', -11.2, H0 - 0.2, NL0, 11.2, H0, NL0 + 0.2, { color: TRIM });
  ik.box('paint', -11.2, CH, NL1 - 0.25, 11.2, H0, NL1 + 0.25, { color: TRIM });             // the beam over the colonnade
  for (const x of [7.6, 2.9, -1.8, -6.5]) {
    ik.boxC('paint', x, 0, NL1, 0.62, 0.25, 0.62, { color: TRIM });
    ik.boxC('plaster', x, 0.25, NL1, 0.48, CH - 0.55, 0.48, { color: '#a9bdd4' });
    ik.boxC('paint', x, CH - 0.3, NL1, 0.66, 0.3, 0.66, { color: TRIM });
    ik.solidBox(x - 0.31, NL1 - 0.31, x + 0.31, NL1 + 0.31, 0, H0);
  }
  rug(-9.6, 71.4, -2.4, 77.0); rug(2.4, 71.4, 9.6, 77.0, '#8a3a2c', '#2b3a4d');
  for (const cx of [-6.0, 6.0]) {
    ik.sofa(cx, 72.4, 2.2, 0, { mat: 'fabric', color: '#2f4a5f' });
    club(cx - 1.6, 74.6, Math.PI / 2, '#5a2e1e'); club(cx + 1.6, 74.6, -Math.PI / 2, '#6b3524');
    roundTable(cx, 74.6, 0.45, { h: 0.45, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' });
  }
  ik.table(0, 74.2, 2.6, 1.0, { top: 'wood', topColor: '#5d3a22', leg: 'wood', legColor: '#4a2e1c' });
  for (const x of [-0.7, 0.7]) { chair(x, 73.4, 0, { mat: 'wood', color: '#5a3820', legColor: '#3a2416', leg: 'wood' }); chair(x, 75.0, Math.PI, { mat: 'wood', color: '#5a3820', legColor: '#3a2416', leg: 'wood' }); }
  lamp(0, 74.2, 0.74);
  for (const x of [-11.0, 10.5]) { ik.box('wood', x, 0, 71.0, x + 0.5, 0.6, 71.6, { color: '#4a3020', collide: true }); lamp(x + 0.25, 71.3, 0.6); }
  for (const x of [-8, 0, 8]) for (const z of [72.2, 76.4]) can(x, H0, z, 3);
  // the block west of the lounge (elevators 1 and 2, stair 3) and the one east of it (services); their faces on C0100
  wz(NL1, 11.3, 21.4, 0, CH, [], { c: CREAM });
  for (const x of [13.2, 15.6]) {
    ik.box('paint', x - 0.62, 0, NL1 + 0.1, x + 0.62, 2.35, NL1 + 0.13, { color: '#3a3a3c' });
    ik.box('steel', x - 0.55, 0, NL1 + 0.13, x + 0.55, 2.2, NL1 + 0.15, { color: '#b9bec4' });
    ik.box('paint', x - 0.005, 0.02, NL1 + 0.15, x + 0.005, 2.18, NL1 + 0.155, { color: '#6f757b' });
  }
  ik.box('glow', 14.36, 1.1, NL1 + 0.11, 14.44, 1.22, NL1 + 0.14, { color: C('#ffffff', 1.4) });
  wz(NL1, -14.3, -11.3, 0, CH, [], { c: CREAM });
  doorLeaf(-12.8, 0, NL1 + 0.1, 0, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0' });
  // the east stair (the plan's stair 9, a switchback in a tall well, x -21.6..-14.4): flight 1 rises south from the
  // cross corridor to a landing against the café wall, flight 2 rises north beside it, through a hole in the
  // second-floor corridor, arriving on that corridor (the balustrades round the hole up there are drawn with it)
  const SL = 73.8, SY = 2.65;
  wx(-14.3, 70.0, NC0S, 0, H2, [], { c: CREAM }); wx(-14.3, NC0S, NL1, 0, Y2, [], { c: CREAM });
  wx(-21.7, 70.0, NC0S, 0, H2, [], { c: CREAM }); wx(-21.7, NC0S, NL1, 0, Y2, [], { c: CREAM });
  wz(70.0, -21.7, -14.3, HC, H2, [{ x0: -19.6, x1: -16.4, y0: Y2 + 0.9, y1: Y2 + 2.7 }], { c: CREAM });
  wz(NL1, -21.7, -14.3, 0, Y2 - 0.3, [{ x0: -21.55, x1: -18.05, y0: 0, y1: 2.7 }], { c: CREAM });
  ik.box('terrazzo', -21.6, 0, NL0 + 0.02, -14.4, SY, SL, { color: '#cfc6b8' });   // (walked on through its floor zone: as a solid it stopped the top step)
  ik.floorZone([[-21.6, NL0], [-14.4, NL0], [-14.4, SL], [-21.6, SL]], SY);
  ik.box('plaster', -21.6, SY, NL0, -14.4, HC, NL0 + 0.02, { color: CREAM });          // (the stair side of the Starbucks wall)
  ik.floor('terrazzo', -21.6, NL1 - 0.25, -18.1, NL1, 0, { color: '#d9d0c2' });
  shadowless(true);
  flight(-21.6, -18.1, NL1 - 0.2, SL, 0, SY);
  flight(-17.9, -14.4, SL, NC0S + 1.5, SY, Y2, { sides: [[-17.9, -1]] });
  ik.box('paint', -18.12, 0, SL, -17.95, SY, NL1 - 0.1, { color: '#ece6da', collide: true });     // the spine under flight 2
  riseRail(-18.0, SL, NC0S + 1.5, SY, Y2, { base: SY });
  ik.tube('steel', [-21.52, 0.9, NL1 - 0.2], [-21.52, SY + 0.9, SL], 0.025);
  ik.tube('steel', [-14.48, SY + 0.9, SL], [-14.48, Y2 + 0.9, NC0S + 1.5], 0.025);
  ik.ceiling('paint', -21.7, 70.0, -14.3, NC0S, H2, { color: '#f4f1ea' });
  lite(-18.0, H2, 72.0, 1.5, '#f2eee4');
  shadowless(false);
  ik.text('', -19.8, 3.05, NL1 + 0.12, { w: 3.0, h: 0.5, ry: 0, bg: '#13294b', fg: '#ffffff', lines: ['Stairs · Second Floor', 'Ballroom · General Lounge · Rooms 209-219'], size: 0.36 });
  // the cross corridor C0100 (z 78.5..83) and its columns
  ik.floor('terrazzo', XE, NL1, XW, CC1, 0, { color: '#d9d0c2' });
  for (const z of [NL1 + 0.3, CC1 - 0.45]) ik.box('terrazzo', XE, 0, z, XW, 0.004, z + 0.15, { color: '#8a3b2c' });
  ik.ceiling('ceiling', XE, NL1, -11.2, CC1, CH, { color: '#f4f2ec' }); ik.ceiling('ceiling', 11.2, NL1, XW, CC1, CH, { color: '#f4f2ec' });
  ik.ceiling('paint', -11.2, NL1 + 0.25, 11.2, CC1, CH, { color: '#f6f3ec' });
  for (const x of [2.9, -1.8]) { ik.boxC('paint', x, 0, 82.1, 0.55, CH, 0.55, { color: TRIM }); ik.solidBox(x - 0.28, 81.82, x + 0.28, 82.38, 0, CH); }
  for (let x = -22; x < 25; x += 4.4) if (Math.abs(x) > 9) ik.lightPanel(x, CH, 80.7, 0.6, 1.2, { k: 2.6 });
  for (const x of [-6, 0, 6]) can(x, CH, 80.7, 3);
  // north side of C0100: rooms (closed) east of the lobby; the hotel front desk (125) west of it
  wz(CC1 + 0.1, XE - 0.4, -7.0, 0, CH, [{ x0: -20.6, x1: -18.6, y1: 2.3 }], { c: CREAM });
  doorLeaf(-20.1, 0, CC1, Math.PI, 1.0, 2.25, { color: WOOD, hand: -1 }); doorLeaf(-19.1, 0, CC1, Math.PI, 1.0, 2.25, { color: WOOD });
  ik.solidBox(-20.6, CC1, -18.6, CC1 + 0.2, 0, 2.3);
  wz(CC1 + 0.1, 7.2, XW + 0.4, 0, CH, [{ x0: 8.2, x1: 12.6, y0: 0, y1: 2.7 }], { c: CREAM });
  doorLeaf(19.5, 0, CC1, Math.PI, 1.0, 2.25, { color: WOOD });
  // the hotel front desk: a walnut counter in its own room, open to the corridor
  ik.floor('terrazzo', 7.2, CC1 - 0.05, 12.9, 86.5, 0, { color: '#cfc4b2' });
  ik.ceiling('paint', 7.2, CC1 + 0.1, 12.9, 86.5, 3.2, { color: '#f4f1ea' });
  wx(13.0, CC1 + 0.1, 86.5, 0, CH, [], { c: '#e8dcc6' }); wz(86.6, 7.4, 13.1, 0, CH, [], { c: '#e8dcc6' });
  ik.counter(10.4, 84.6, 3.6, 0, { body: 'wood', bodyColor: '#4f3220', top: 'marble', topColor: '#ece7dd', h: 1.08, d: 0.7 });
  ik.text('Illini Union Hotel', 10.4, 2.45, 86.48, { w: 2.4, h: 0.36, ry: Math.PI, bg: '#13294b', fg: '#ffffff', size: 0.58 });
  ik.box('wood', 8.0, 0, 86.1, 12.6, 1.9, 86.5, { color: '#5a3822', collide: true });
  ik.box('paint', 8.2, 2.7, CC1 - 0.02, 12.6, 2.85, CC1 + 0.22, { color: TRIM });
  // the North Lobby (C0100A, x -6.9..7.1): the Information desk, then the inner doors of the Green St vestibule
  ik.floor('marble', -7.0, CC1, 7.2, LB1, 0, { color: '#e3dccd' });
  ik.box('marble', -2.4, 0, CC1 + 0.6, 2.4, 0.004, LB1 - 0.6, { color: '#8a3b2c' });
  ik.box('marble', -2.1, 0, CC1 + 0.9, 2.1, 0.006, LB1 - 0.9, { color: '#e9e3d6' });
  ik.ceiling('paint', -7.0, CC1, 7.2, LB1, H0, { color: '#f6f3ec' });
  wx(7.3, CC1 + 0.1, LB1, 0, H0, [], { c: BLUE });
  wx(-7.1, CC1 + 0.1, LB1, 0, H0, [], { c: BLUE });
  ik.box('paint', -7.0, CH, CC1 - 0.1, 7.2, H0, CC1 + 0.12, { color: TRIM });
  ik.counter(-5.7, 84.8, 2.6, -Math.PI / 2, { body: 'wood', bodyColor: '#5a3822', top: 'marble', topColor: '#ece7dd', h: 1.08, d: 0.75 });
  ik.box('paint', -7.0, 2.3, 83.6, -6.96, 3.1, 86.0, { color: '#ff5f05' });
  ik.text('Information', -6.95, 2.7, 84.8, { w: 2.2, h: 0.42, ry: Math.PI / 2, bg: '#13294b', fg: '#ffffff' });
  ik.spot('union-info', -4.1, 84.8, 'Ask at the Information desk', (g) => {
    const L = ['Lost and found, campus maps, event tickets: the Information desk has been the Union\'s front porch since 1941.',
      'A laminated map under the glass: food court, Rec Room and its 14 bowling lanes are in the Underground; Illini Rooms A, B, C on this floor.',
      'A sticky note on the monitor, in someone\'s handwriting: "If one more freshman asks about the secret Dairy Queen..."'];
    ik._infoN = ((ik._infoN ?? -1) + 1) % L.length; g.hud.toast('Information desk', L[ik._infoN], 6000);
  }, { r: 1.7 });
  ik.cyl('paint', 0.1, H0 - 0.04, 84.8, 0.6, 0.6, 0.04, { color: '#ffffff', seg: 20 });
  lite(0.1, H0, 84.8, 1.3, '#d9c08a');
  // the inner door row (open, glazed) and the vestibule: steps and a ramp down to the portico doors
  const VD = [4.7, 0, -4.7];
  wz(LB1, -7.7, 7.7, 0, H0, VD.map(x => ({ x0: x - 0.85, x1: x + 0.85, y0: 0, y1: 2.6 })), { c: C(BLUE, 1.3) });
  for (const x of VD) {
    for (const s of [-1, 1]) {
      ik.box('paint', x + s * 0.85 - (s < 0 ? 0.12 : 0), 0, LB1 - 0.16, x + s * 0.85 + (s > 0 ? 0.12 : 0), 2.72, LB1 + 0.16, { color: TRIM });
      ik.box('glass', x + s * 0.83 - 0.02, 0.02, LB1 + 0.12, x + s * 0.83 + 0.02, 2.55, LB1 + 0.88, {});            // leaves swung open
    }
    ik.box('paint', x - 0.97, 2.6, LB1 - 0.16, x + 0.97, 2.72, LB1 + 0.16, { color: TRIM });
  }
  ik.floor('marble', -7.5, LB1, 7.5, 87.6, 0, { color: '#e3dccd' });
  ik.stairs(-7.5, 87.6, -2.4, 89.6, -0.51, 0, '-z', { mat: 'marble', color: '#d8d0c2', rail: false });
  ik.stairs(2.0, 87.6, 7.5, 89.6, -0.51, 0, '-z', { mat: 'marble', color: '#d8d0c2', rail: false });
  ik.quad('marble', [-2.4, 0, 87.6], [-2.4, -0.51, 89.6], [2.0, -0.51, 89.6], [2.0, 0, 87.6], '#d8d0c2');
  ik.ramps.push({ x0: -2.4, z0: 87.6, x1: 2.0, z1: 89.6, axis: 'z', neg: true, y0: -0.51, y1: 0 });
  for (const x of [-2.4, 2.0]) {
    ik.tube('chrome', [x, 0.9, 87.4], [x, 0.39, 89.6], 0.022);
    for (const z of [87.5, 89.5]) ik.tube('chrome', [x, z < 88 ? 0 : -0.51, z], [x, z < 88 ? 0.9 : 0.39, z], 0.02);
  }
  ik.floor('marble', -7.5, 89.6, 7.5, VB1, -0.51, { color: '#e3dccd' });
  ik.ceiling('paint', -7.5, LB1, 7.5, VB1, H0, { color: '#f6f3ec' });
  const VBLUE = C(BLUE, 1.55);   // (the vestibule is beyond every point light: lift its blue so it does not read as slate)
  wx(7.7, LB1, VB1 + 0.4, -0.51, H0, [], { c: VBLUE });
  wx(-7.7, LB1, VB1 + 0.4, -0.51, H0, [], { c: VBLUE });
  wz(VB1 + 0.2, -7.9, 7.9, -0.51, H0, VD.map(x => ({ x0: x - 0.85, x1: x + 0.85, y0: -0.51, y1: 3.04 })), { t: 0.4, c: VBLUE });
  for (const x of VD) {
    extDoor('z', VB1 + 0.2, x, 1, 2, { w: 1.7, h: 2.7, y: -0.51, t: 0.4, frame: '#f3f0e8', r: 1.05 });   // (white doors, as on the photos)
    const r = 0.85, sh = new THREE.Shape();
    sh.moveTo(r + 0.02, 0); sh.lineTo(r + 0.02, r + 0.04); sh.lineTo(-r - 0.02, r + 0.04); sh.lineTo(-r - 0.02, 0); sh.absarc(0, 0, r, Math.PI, 0, true);
    ik.geo('plaster', new THREE.ShapeGeometry(sh, 10), x, 2.19, VB1 - 0.005, { color: BLUE, ry: Math.PI });
    ik.geo('window', new THREE.CircleGeometry(r, 12, 0, Math.PI), x, 2.19, VB1 + 0.3, { ry: Math.PI });
    ik.geo('paint', new THREE.TorusGeometry(r, 0.035, 3, 10, Math.PI), x, 2.19, VB1 - 0.02, { color: TRIM, ry: Math.PI });
  }
  // east: C0100C into the NE wing, past rooms 104 and 103 and two restrooms, to its east door
  const NEX = -43.1, NEZ0 = NL1, NEZ1 = 82.0;
  ik.floor('terrazzo', NEX, NEZ0, XE, NEZ1, 0, { color: '#d9d0c2' });
  ik.ceiling('ceiling', NEX, NEZ0, XE, NEZ1, 3.4, { color: '#f4f2ec' });
  wx(XE - 0.2, NEZ1, CC1 + 0.1, 0, CH, [], { t: 0.4, c: CREAM });
  ik.box('paint', XE - 0.4, 3.4, NEZ0, XE, CH, NEZ1, { color: CREAM });
  wz(NEZ0 - 0.1, NEX, XE - 0.4, 0, 3.4, [], { c: CREAM });
  wz(NEZ1 + 0.1, NEX, XE - 0.4, 0, 3.4, [], { c: CREAM });
  wx(NEX - 0.15, NEZ0 - 0.2, NEZ1 + 0.2, 0, 3.4, [{ z0: 78.6, z1: 80.0, y0: 0, y1: 2.5 }], { t: 0.3, c: CREAM });
  extDoor('x', NEX - 0.15, 79.3, -1, 7, { w: 1.4, h: 2.5, t: 0.3 });
  for (const [x, n] of [[-34.7, '104']]) { doorLeaf(x - 0.5, 0, NEZ0, 0, 1.0, 2.3, { color: WOOD, hand: -1 }); doorLeaf(x + 0.5, 0, NEZ0, 0, 1.0, 2.3, { color: WOOD }); }
  for (const [x, n] of [[-34.7, '103']]) { doorLeaf(x - 0.5, 0, NEZ1, Math.PI, 1.0, 2.3, { color: WOOD, hand: -1 }); doorLeaf(x + 0.5, 0, NEZ1, Math.PI, 1.0, 2.3, { color: WOOD }); }
  for (const x of [-28.0, -30.2]) { doorLeaf(x, 0, NEZ0, 0, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0' }); ik.boxC('paint', x, 1.55, NEZ0 + 0.03, 0.22, 0.22, 0.02, { color: '#3b5a8a' }); }
  for (let x = -41; x < -27; x += 4.4) ik.lightPanel(x, 3.4, 80.25, 0.6, 1.2, { k: 2.6 });
  // west: C0130 into the NW wing, the President's Lounge (135) and the west vestibule by Altgeld
  const PX0 = 30.0, PX1 = 43.6, PZ0 = 76.8, PZ1 = 86.0, VX1 = 48.45;
  ik.floor('terrazzo', XW, NL1, PX0, CC1, 0, { color: '#d9d0c2' });
  ik.ceiling('ceiling', XW, NL1, PX0, CC1, CH, { color: '#f4f2ec' });
  wz(NL1 - 0.1, XW + 0.4, PX0 + 0.1, 0, CH, [], { c: CREAM }); wz(CC1 + 0.1, XW + 0.4, PX0 + 0.1, 0, CH, [], { c: CREAM });
  doorLeaf(27.9, 0, NL1, 0, 1.0, 2.3, { color: WOOD });
  doorLeaf(27.9, 0, CC1, Math.PI, 1.0, 2.3, { color: WOOD });
  ik.floor('oak', PX0, PZ0, PX1, PZ1, 0, { color: '#8a5a34' });
  ik.ceiling('paint', PX0, PZ0, PX1, PZ1, 4.0, { color: '#f4efe4' });
  wx(PX0, PZ0, PZ1, 0, 4.0, [{ z0: NL1, z1: CC1, y0: 0, y1: 2.9 }], { c: '#e8dcc2' });
  wz(PZ0 - 0.1, PX0, PX1 + 0.1, 0, 4.0, [], { c: '#e8dcc2' });
  wz(PZ1 + 0.1, PX0, PX1 + 0.1, 0, 4.0, [], { c: '#e8dcc2' });
  wx(PX1 + 0.1, PZ0, PZ1, 0, 4.0, [{ z0: 77.9, z1: 80.1, y0: 0, y1: 2.6 }], { c: '#e8dcc2' });
  ik.box('paint', PX0, 3.7, PZ0, PX1, 4.0, PZ0 + 0.2, { color: TRIM }); ik.box('paint', PX0, 3.7, PZ1 - 0.2, PX1, 4.0, PZ1, { color: TRIM });
  // walnut wainscot round the room (the walls above in warm cream)
  for (const [x0, z0, x1, z1] of [[PX0 + 0.1, PZ0, PX1, PZ0 + 0.04], [PX0 + 0.1, PZ1 - 0.04, PX1, PZ1], [PX0 + 0.1, PZ0, PX0 + 0.14, NL1], [PX0 + 0.1, CC1, PX0 + 0.14, PZ1], [PX1 - 0.04, PZ0, PX1, 77.9], [PX1 - 0.04, 80.1, PX1, PZ1]]) ik.box('wood', x0, 0, z0, x1, 1.05, z1, { color: '#7a5636' });
  ik.box('marble', 35.6, 0, PZ1 - 0.3, 38.4, 1.4, PZ1, { color: '#e9e4da', collide: true });       // fireplace on the north wall
  ik.box('matte', 36.3, 0.05, PZ1 - 0.31, 37.7, 0.95, PZ1 - 0.29, { color: '#1a1714' });
  rug(32.2, 78.6, 41.6, 84.6, '#6e2a33', '#22304a');
  ik.sofa(37.0, 83.6, 2.2, 0, { mat: 'leather', color: '#4a2a1c' });
  club(34.6, 81.4, Math.PI / 2); club(39.4, 81.4, -Math.PI / 2, '#6b3524'); club(37.0, 79.6, Math.PI, '#2f4a5f');
  roundTable(37.0, 81.6, 0.5, { h: 0.45, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' });
  ik.box('wood', 30.2, 0, 84.4, 30.7, 0.6, 85.6, { color: '#4a3020', collide: true }); lamp(30.45, 85.0, 0.6);
  ik.cyl('paint', 37.0, 3.96, 81.4, 0.5, 0.5, 0.04, { color: '#ffffff', seg: 18 }); lite(37.0, 4.0, 81.4, 1.2, '#d9c08a');
  ik.box('wood', PX0 + 0.1, 1.75, 83.9, PX0 + 0.16, 2.75, 85.3, { color: '#b48a3c' }); ik.box('paint', PX0 + 0.16, 1.83, 84.0, PX0 + 0.18, 2.67, 85.2, { color: '#5d6e4a' });   // a framed landscape
  ik.floor('terrazzo', PX1, 76.6, VX1 - 0.15, 81.2, 0, { color: '#d9d0c2' });
  ik.ceiling('paint', PX1, 76.6, VX1 - 0.15, 81.2, 3.4, { color: '#f4f1ea' });
  wz(76.5, PX1, VX1, 0, 3.4, [], { c: CREAM }); wz(81.3, PX1, VX1, 0, 3.4, [], { c: CREAM });
  wx(VX1, 76.4, 81.4, 0, 3.4, [{ z0: 77.9, z1: 79.5, y0: 0, y1: 2.6 }], { t: 0.3, c: CREAM });
  extDoor('x', VX1, 78.7, 1, 6, { w: 1.6, h: 2.6, t: 0.3 });
  doorLeaf(46.0, 0, 81.2, Math.PI, 0.95, 2.2, { color: '#7a6450', frame: '#d8d0c0', lite: true });
  ik.lightPanel(46.0, 3.4, 78.9, 0.6, 1.2, { k: 2.6 });
  // people: the Information desk, the hotel desk
  ik.npc(-6.3, 84.8, { ry: Math.PI / 2, pose: 'serve', seed: 77, name: 'Info desk', look: { top: 1, style: 2 }, say: ['Welcome to the Union! The Courtyard Café is straight back through the lounge, the Underground is downstairs.', 'Bowling? Down either foyer stair on the Quad side, then through the food court.', 'The Altgeld Dairy Queen? Ha. You are the third person today.'] });
  ik.npc(10.4, 85.4, { ry: Math.PI, pose: 'serve', seed: 125, name: 'Hotel desk', look: { top: 4 }, say: ['Checking in? The guest rooms are on the third and fourth floors of the south wing.', 'Breakfast is the Courtyard Café, just through the lounge.'] });
  ik.light(0, CH - 0.2, 80.2, { color: '#ffe8c8', k: 6, dist: 18 });

  // ===================================================================================================== LOWER LEVEL
  // shell: exterior foundation walls, the south wall under the Quad terrace
  wz(-0.2, XE - 0.4, XW + 0.4, YB, 0, [], { t: 0.4, c: '#e6e1d6' });
  wx(XW + 0.2, -0.4, 60, YB, 0, [], { t: 0.4, c: '#e6e1d6' });
  wx(XE - 0.2, -0.4, 60, YB, 0, [], { t: 0.4, c: '#d9d4c7' });
  wz(60.2, XE, XW, YB, 0, [], { t: 0.4, c: '#d9d4c7' });

  // ---- Rec Room: bowling (x -19..10), billiards (x 10..XW), z 0..30
  const RZ = 30;
  ik.floor('carpet', -19, 0, 10, RZ, YB, { color: '#2a3150' });
  ik.floor('carpet', 10, 6.3, XW, RZ, YB, { color: '#262a3a' });
  ik.floor('carpet', 10, 0, 21.3, 6.3, YB, { color: '#262a3a' });
  ik.ceiling('paint', -19, 0, 10, RZ, YBC, { color: '#1d2a48' });
  ik.ceiling('paint', 10, 0, XW, RZ, YBC, { color: '#17181f' });
  // partition bowling / billiards: low wall with big interior windows, open at the north end
  wx(10, 0, 26.0, YB, YBC, [{ z0: 3, z1: 9, y0: YB + 1.0, y1: YB + 2.5, glass: 'glass' }, { z0: 11, z1: 17, y0: YB + 1.0, y1: YB + 2.5, glass: 'glass' }, { z0: 19, z1: 25, y0: YB + 1.0, y1: YB + 2.5, glass: 'glass' }], { c: '#ece8e0' });
  ik.box('paint', 9.9, YBC - 0.5, 26.0, 10.1, YBC, RZ, { color: '#ece8e0' });
  // north wall: rec room entrance, windows above the Underground booths
  wz(RZ, -19, XW, YB, YBC, [{ x0: -14.5, x1: -9.0, y0: YB + 1.35, y1: YB + 2.6, glass: 'glass' }, { x0: -7.5, x1: -2.0, y0: YB + 1.35, y1: YB + 2.6, glass: 'glass' }, { x0: 4.0, x1: 8.0, y0: YB, y1: YB + 2.5 }], { c: '#ece8e0' });
  // east wall of bowling = service corridor wall
  wx(-19, 0, RZ, YB, YBC, [], { c: '#e2ddd2' });
  // lanes: 7 pairs, each [gutter lane gutter] [ball return] [gutter lane gutter] [divider]
  const LW = 1.066, GW = 0.24, RW = 0.45, DW = 0.15, PW = 2 * (LW + 2 * GW) + RW + DW;
  const PZ = 1.7, FZ = PZ + 0.85 + 18.3, AZ = FZ + 4.6;          // pin deck, foul line, end of approach
  const BOWL_LANE = 12, POOL_T = [17.5, 23.6];
  const laneX = [], PIN = [[0.035, 0], [0.06, 0.13], [0.028, 0.29], [0, 0.385]].map(([a, b]) => new THREE.Vector2(a, b));
  for (let p = 0; p < 7; p++) {
    const x0 = -18.2 + p * PW + DW;
    const lanes = [x0 + GW + LW / 2, x0 + 2 * GW + LW + RW + GW + LW / 2];
    for (const lx of lanes) {
      laneX.push(lx);
      ik.box('oak', lx - LW / 2, YB, PZ, lx + LW / 2, YB + 0.03, AZ, { color: '#f0d6a8', skip: 'b' });
      for (const s of [-1, 1]) ik.box('matte', lx + s * LW / 2, YB, PZ, lx + s * (LW / 2 + GW), YB + 0.012, FZ, { color: '#30323a' });
      ik.box('paint', lx - LW / 2, YB + 0.031, FZ - 0.02, lx + LW / 2, YB + 0.033, FZ + 0.02, { color: '#1b1b1d' });
      for (let k = -2; k <= 2; k++) ik.box('paint', lx + k * 0.2 - 0.02, YB + 0.031, FZ - 4.6 - Math.abs(k) * 0.3, lx + k * 0.2 + 0.02, YB + 0.032, FZ - 4.45 - Math.abs(k) * 0.3, { color: '#7a3b22' });
      // pins: ten in a triangle on the pin deck
      for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) {
        if (laneX.length - 1 === BOWL_LANE) continue;                 // (the lane you can bowl on: live pins, see THINGS TO DO)
        const px = lx + (k - r / 2) * 0.305, pz = PZ + 0.8 - r * 0.264;
        ik.geo('plastic', new THREE.LatheGeometry(PIN, 5), px, YB + 0.03, pz, { color: '#f4f1ea' });
      }
    }
    // ball return between the pair: a channel down the lane and the white hood on the approach
    const rx = x0 + 2 * GW + LW + RW / 2;
    ik.box('matte', rx - RW / 2, YB, PZ, rx + RW / 2, YB + 0.2, FZ, { color: '#262833' });
    ik.boxC('plastic', rx, YB, FZ + 1.6, 0.62, 0.85, 1.3, { color: '#eeeeea', collide: true });
    ik.boxC('plastic', rx, YB + 0.85, FZ + 1.6, 0.5, 0.06, 1.1, { color: '#d9dbd8' });
    for (let b = 0; b < 3; b++) ik.geo('plastic', new THREE.SphereGeometry(0.11, 7, 5), rx + (b - 1) * 0.18, YB + 0.97, FZ + 1.9, { color: ['#1f7a3a', '#2c5bd1', '#b2242a', '#6a2a8f', '#e0a020'][(p + b) % 5] });
    ik.box('paint', x0 - DW, YB, PZ, x0, YB + 0.12, FZ, { color: '#2a2c35' });
  }
  // pinsetter masking unit across all lanes, the dark pit behind, lit pin decks
  ik.box('paint', -18.6, YB + 0.95, 0, 8.4, YBC, PZ - 0.1, { color: '#13294b', collide: true });
  ik.box('matte', -18.6, YB, 0, 8.4, YB + 0.95, 0.6, { color: '#0d0e12', collide: true });
  ik.box('glow', -18.6, YB + 0.95, PZ - 0.1, 8.4, YB + 1.0, PZ - 0.08, { color: C('#fff4e0', 2.2) });
  ik.text('', -5.1, YB + 1.35, PZ - 0.09, { w: 27.0, h: 0.62, px: 48, bg: null, draw: (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    laneX.forEach((lx, i) => { const u = (lx - (-5.1 - 13.5)) / 27.0; g.fillStyle = '#ff5f05'; g.fillRect(u * W - 18, H * 0.1, 36, H * 0.8); g.fillStyle = '#ffffff'; g.font = `800 ${H * 0.62}px system-ui, sans-serif`; g.fillText(String(i + 1), u * W, H * 0.55); });
  } });
  ik.solidBox(-18.6, 0, 8.4, PZ + 0.6, YB, YB + 1.2);
  // approach: a step up to the settee area with bucket chairs and score tables
  const SZ = AZ + 0.25;
  ik.box('carpet', -18.6, YB, SZ, 8.4, YB + 0.22, 28.0, { color: '#3a2433' });
  ik.box('wood', -18.6, YB + 0.2, SZ - 0.05, 8.4, YB + 0.24, SZ + 0.1, { color: '#c08a3c' });
  ik.floorZone([[-18.6, SZ], [8.4, SZ], [8.4, 28.0], [-18.6, 28.0]], YB + 0.22);
  ik.box('oak', -18.6, YB, AZ, 8.4, YB + 0.03, SZ, { color: '#f0d6a8', skip: 'b' });
  for (let p = 0; p < 7; p++) {
    const cx = -18.2 + p * PW + DW + PW / 2 - DW / 2;
    ik.box('wood', cx - 0.6, YB + 0.22, SZ + 0.5, cx + 0.6, YB + 0.95, SZ + 1.1, { color: '#c46a1c', collide: [YB, YB + 0.95] });
    for (const dx of [-1.25, 0, 1.25]) {
      const x = cx + dx, z = SZ + 2.0;
      ik.cyl('plastic', x, YB + 0.22, z, 0.06, 0.2, 0.42, { color: '#e9e3d4', seg: 7, open: true });
      ik.geo('plastic', new THREE.CylinderGeometry(0.28, 0.25, 0.42, 8, 1, true, Math.PI * 0.5, Math.PI), x, YB + 0.86, z, { color: '#efe8d8', ry: Math.PI });
      ik.cyl('plastic', x, YB + 0.62, z, 0.26, 0.26, 0.06, { color: '#e9e3d4', seg: 9 });
    }
    // scoring monitors over the approach
    ik.box('plastic', cx - 0.7, YBC - 0.95, AZ - 0.3, cx + 0.7, YBC - 0.15, AZ - 0.22, { color: '#121214' });
    ik.tube('metal', [cx, YBC - 0.15, AZ - 0.26], [cx, YBC, AZ - 0.26], 0.03);
  }
  for (const half of [0, 1]) {
    const xa = -18.2 + half * 4 * PW, n = half ? 3 : 4, w = n * PW;
    ik.text('', xa + w / 2, YBC - 0.55, AZ - 0.205, { w, h: 0.72, px: Math.round(2040 * 0.72 / w), bg: null, glow: 1.2, draw: (g, W, H) => {
      for (let i = 0; i < n; i++) {
        const u0 = (i + 0.5) / n * W - (1.3 / w) * W / 2, uw = (1.3 / w) * W;
        g.fillStyle = '#0b1f4a'; g.fillRect(u0, H * 0.06, uw, H * 0.88);
        g.fillStyle = '#ff5f05'; g.fillRect(u0, H * 0.06, uw, H * 0.14);
        g.fillStyle = '#ffffff'; g.font = `700 ${H * 0.1}px system-ui, sans-serif`; g.textAlign = 'left';
        const ln = (half * 4 + i) * 2 + 1;
        g.fillText(`LANE ${ln} · ${ln + 1}`, u0 + 6, H * 0.15);
        const names = ['ALMA', 'CHIEF', 'GRAINGER', 'ALTGELD', 'FOELLINGER', 'LINCOLN', 'ILLINI', 'BOB', 'QUAD', 'SIEBEL', 'BECKMAN', 'KRANNERT', 'GREEN', 'WRIGHT'];
        for (let r = 0; r < 4; r++) {
          const y = H * (0.3 + r * 0.17);
          g.fillStyle = r % 2 ? '#13306a' : '#18397c'; g.fillRect(u0 + 3, y - H * 0.07, uw - 6, H * 0.15);
          g.fillStyle = '#ffffff'; g.font = `600 ${H * 0.095}px system-ui, sans-serif`;
          g.fillText(names[(ln * 3 + r) % names.length], u0 + 8, y + 2);
          for (let f = 0; f < 6; f++) { g.fillStyle = '#f1d16a'; g.fillText(['X', '9/', '7 2', 'X', '8/', '6 3'][(f + r + i) % 6], u0 + uw * (0.42 + f * 0.09), y + 2); }
        }
      }
    } });
  }
  // ceiling strips and white columns
  for (let x = -16; x <= 6; x += 5.5) for (const z of [6, 12, 18, 24]) ik.lightPanel(x, YBC, z, 0.35, 2.4, { k: 3.0, color: '#f4f8ff' });
  for (const x of [-18.75, 9.75]) for (const z of [8, 18]) { ik.boxC('paint', x, YB, z, 0.5, YBC - YB, 0.5, { color: '#f1ede4', collide: true }); ik.boxC('wood', x, YB, z, 0.54, 0.6, 0.54, { color: '#c08a3c' }); }
  // ball racks and the Rec Room desk (north end, by the billiards opening)
  for (const [x0, z0] of [[-17.5, 29.2], [-9.0, 29.2]]) {
    ik.box('metal', x0, YB, z0, x0 + 3.0, YB + 1.0, z0 + 0.5, { color: '#3a3d44', collide: true });
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) ik.geo('plastic', new THREE.SphereGeometry(0.11, 6, 4), x0 + 0.45 + k * 0.52, YB + 0.55 + r * 0.42, z0 + 0.25, { color: ['#1f7a3a', '#2c5bd1', '#b2242a', '#6a2a8f', '#e0a020', '#e8e8e8', '#141414', '#ff5f05'][(k * 3 + r * 5) % 8] });
  }
  ik.counter(12.4, 28.1, 3.6, 0, { y: YB, body: 'wood', bodyColor: '#c46a1c', top: 'marble', topColor: '#2b2d30', h: 1.05 });
  ik.counter(14.4, 26.8, 2.0, -Math.PI / 2, { y: YB, body: 'wood', bodyColor: '#c46a1c', top: 'marble', topColor: '#2b2d30', h: 1.05, register: false });
  ik.box('wood', 10.8, YB, 29.4, 14.0, YB + 1.6, 29.85, { color: '#8a5a2c' }); for (let i = 0; i < 10; i++) ik.box('fabric', 11.0 + i * 0.3, YB + 0.9, 29.42, 11.25 + i * 0.3, YB + 1.05, 29.8, { color: ['#c0392b', '#1f3fa8', '#2b2d30'][i % 3] });
  ik.npc(12.4, 28.9, { y: YB, ry: Math.PI, pose: 'serve', seed: 212, name: 'Rec Room desk', look: { top: 0 }, say: ['Lanes are open! Shoes are at the end of the counter.', 'Cosmic bowling Friday nights, black lights and everything.', 'Pool tables by the hour. Air hockey is first come, first served.'] });
  ik.text('REC ROOM', 12.4, YB + 2.55, 29.88, { w: 2.6, h: 0.5, ry: Math.PI, bg: '#13294b', fg: '#ff5f05', glow: 1.3 });
  ik.light(-5, YBC - 0.4, 22, { color: '#eef2ff', k: 6, dist: 22 });
  // billiards: 12 tables under rows of orange and blue glass pendants
  for (const x of [13.4, 17.5]) for (const z of [9.8, 14.4, 19.0, 23.6]) poolTable(x, z, Math.round(x * 3 + z));
  for (const z of [12.2, 16.8, 21.4, 26.0]) poolTable(21.6, z, Math.round(z * 7));
  function poolTable(x, z, seed) {
    const w = 1.55, d = 2.75;
    ik.boxC('wood', x, YB + 0.55, z, w, 0.22, d, { color: '#4a2a18' });
    ik.boxC('matte', x, YB + 0.77, z, w - 0.22, 0.01, d - 0.22, { color: '#1f6e3e' });
    for (const s of [-1, 1]) { ik.boxC('matte', x + s * (w / 2 - 0.08), YB + 0.77, z, 0.08, 0.05, d - 0.2, { color: '#1a5c34' }); ik.boxC('matte', x, YB + 0.77, z + s * (d / 2 - 0.08), w - 0.2, 0.05, 0.08, { color: '#1a5c34' }); }
    for (const [dx, dz] of [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]]) ik.boxC('wood', x + dx, YB, z + dz, 0.16, 0.55, 0.16, { color: '#3a2214' });
    const r2 = rng(seed);
    for (let b = 0; b < 3; b++) if (x !== POOL_T[0] || z !== POOL_T[1]) ik.geo('plastic', new THREE.SphereGeometry(0.028, 5, 3), x + (r2() - 0.5) * 1.0, YB + 0.808, z + (r2() - 0.5) * 2.2, { color: ['#f4f1ea', '#f1c40f', '#1f3fa8', '#c0392b', '#141414', '#ff7a1a'][b % 6] });
    ik.solidBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2, YB, YB + 0.85);
    const shade = (x + z) % 2 < 1 ? '#ff8a1a' : '#2f6bff';
    for (const dz of [-0.85, 0, 0.85]) {
      ik.tube('metal', [x, YBC, z + dz], [x, YB + 2.12, z + dz], 0.005, 4);
      ik.geo('glow', new THREE.CylinderGeometry(0.05, 0.19, 0.17, 10, 1, true), x, YB + 2.03, z + dz, { color: C(shade, 0.9) });
      ik.geo('glow', new THREE.CircleGeometry(0.18, 8), x, YB + 1.946, z + dz, { rx: Math.PI / 2, color: C('#fff2d6', 3.0) });
    }
  }
  ik.light(17.5, YB + 2.0, 16.5, { color: '#ffd59a', k: 4, dist: 14 });
  // billiards south end: air hockey and arcade cabinets
  ik.boxC('plastic', 14.4, YB, 3.6, 1.2, 0.8, 2.2, { color: '#1a1a1c', collide: true });
  ik.boxC('glow', 14.4, YB + 0.8, 3.6, 1.0, 0.01, 2.0, { color: C('#2a7bff', 1.3) });
  for (const s of [-1, 1]) ik.tube('plastic', [13.85, YB + 0.8, 3.6 + s * 1.05], [14.95, YB + 0.8, 3.6 + s * 1.05], 0.04);
  for (const [i, x] of [11.2, 12.2, 17.0, 18.0, 19.0].entries()) {
    ik.boxC('plastic', x, YB, 0.55, 0.8, 1.85, 0.75, { color: ['#3b2a7a', '#b2242a', '#1f6f78', '#e0a020', '#2b2d30'][i], collide: true });
    ik.boxC('glow', x, YB + 1.2, 0.95, 0.6, 0.45, 0.02, { color: C(['#ff4fd8', '#3fd0ff', '#ffd23f', '#7cff6b', '#ff7a1a'][i], 1.4) });
    ik.boxC('glow', x, YB + 1.75, 0.92, 0.7, 0.12, 0.02, { color: C('#fff4e0', 1.5) });
  }
  ik.geo('plastic', new THREE.SphereGeometry(0.11, 10, 8), laneX[9] + 0.3, YB + 0.75, FZ + 0.75, { color: '#2c5bd1' });

  // ---- east service corridor (x XE..-19), z 0..30: SE stair foot, the tunnel door, pipes
  ik.floor('concrete', XE, 6.3, -19, RZ, YB, { color: '#9e9a92' });
  ik.floor('concrete', -21.3, 0, -19, 6.3, YB, { color: '#9e9a92' });
  ik.ceiling('ceiling', XE, 6.3, -19, RZ, YBC, { color: '#d9d6cf' });
  ik.ceiling('ceiling', -21.3, 0, -19, 6.3, YBC, { color: '#d9d6cf' });
  for (let z = 1; z < RZ; z += 1.5) ik.box('paint', XE + 0.02, YB + 0.0, z, XE + 0.06, YBC, z + 0.02, { color: '#c9c4b8' });  // block coursing
  for (const [y, r, c] of [[YBC - 0.25, 0.09, '#8f9499'], [YBC - 0.5, 0.06, '#b0563a'], [YBC - 0.22, 0.05, '#c9c4b8']]) ik.tube('steel', [XE + 0.4 + r, y, 0.4], [XE + 0.4 + r, y, RZ], r, 10), void c;
  ik.tube('steel', [-19.5, YBC - 0.3, 0.3], [-19.5, YBC - 0.3, RZ], 0.07, 10);
  for (let z = 4; z < RZ; z += 6) ik.lightPanel(-22.5, YBC, z + 0.5, 0.3, 1.2, { k: 2.4, color: '#eef3ff' });
  // the tunnel door: steel, in the foundation wall at the end of the nook under the SE stair
  const TDX = -20.15;
  ik.box('metal', TDX - 0.62, YB, 0.0, TDX + 0.62, YB + 2.3, 0.08, { color: '#2e3134' });
  ik.box('metal', TDX - 0.5, YB, 0.08, TDX + 0.5, YB + 2.15, 0.12, { color: '#5c6a5e' });
  ik.box('chrome', TDX + 0.3, YB + 1.0, 0.12, TDX + 0.42, YB + 1.05, 0.2, { color: '#b9b9b9' });
  ik.box('metal', TDX - 0.35, YB + 1.5, 0.12, TDX + 0.35, YB + 1.62, 0.16, { color: '#9a8a3c' });
  ik.text('', TDX, YB + 1.75, 0.135, { w: 0.62, h: 0.42, bg: '#f2f0e8', draw: (g, W, H) => {
    g.fillStyle = '#c0392b'; g.fillRect(0, 0, W, H * 0.3); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${H * 0.2}px system-ui, sans-serif`; g.fillText('DANGER', W / 2, H * 0.16);
    g.fillStyle = '#141414'; g.font = `700 ${H * 0.12}px system-ui, sans-serif`; g.fillText('AUTHORIZED', W / 2, H * 0.47); g.fillText('PERSONNEL ONLY', W / 2, H * 0.62); g.font = `600 ${H * 0.095}px system-ui, sans-serif`; g.fillText('F&S · Utility Tunnel', W / 2, H * 0.84);
  } });
  if (flags['spot:union-tunnel']) ik.box('glow', TDX - 0.48, YB + 0.001, 0.12, TDX + 0.48, YB + 0.004, 0.5, { color: C('#ffb86b', 1.6) });
  ik.spot('union-tunnel', TDX, 1.1, 'Try the service door', (g) => {
    g.hud.toast('Service door', 'Locked tight. Warm air pushes out around the frame and somewhere far below the Quad a steam pipe knocks, twice. The tunnels run under the whole campus.', 6000);
  }, { y: YB, r: 1.3, hidden: true });
  ik.box('plastic', -20.0, YB, 4.6, -19.2, YB + 0.95, 5.6, { color: '#e0a020', collide: true });          // a mop cart
  ik.cyl('plastic', -20.9, YB, 4.0, 0.28, 0.25, 0.8, { color: '#2b5fae', seg: 12, collide: true });
  doorLeaf(XE + 0.02, YB, 24.5, Math.PI / 2, 0.95, 2.2, { color: '#7a6450', frame: '#8f8a80' });
  doorLeaf(XE + 0.02, YB, 15.5, Math.PI / 2, 1.0, 2.2, { mat: 'metal', color: '#5c6066', frame: '#8f8a80' });

  // ---- The Underground (z 30..60): food court along the east side, stage on the west wall, seating between
  const UZ0 = RZ, UZ1 = 60;
  ik.floor('oak', -17, UZ0, XW, UZ1, YB, { color: '#b8642c' });
  ik.floor('oak', XE, RZ, -17, 34, YB, { color: '#b8642c' });
  ik.floor('terrazzo', -17, 34, -14.6, 55, YB + 0.002, { color: '#25211e', walk: false });   // dark polished strip at the counters
  ik.ceiling('ceiling', XE, UZ0, XW, UZ1, YBC, { color: '#e9e6df' });
  for (let x = -14; x < 24; x += 4.2) for (let z = 33; z < 59; z += 4.2) can(x, YBC, z, 2.8);
  // the KI seating renders: terracotta carpet islands, a grey curving path
  ik.box('carpet', -11.5, YB, 36.0, 3.0, YB + 0.012, 52.0, { color: '#b5532e' });
  ik.box('carpet', 6.0, YB, 34.0, 20.5, YB + 0.012, 50.0, { color: '#b5532e' });
  ik.box('carpet', 3.0, YB, 34.0, 6.0, YB + 0.013, 58.0, { color: '#8e9296' });
  // counters: wall at x -17 with openings, black and orange slat fascia above, beige tile below
  const COUNT = [[34.6, 39.4, "Brien's Bistro", '#7a1f2b'], [40.0, 44.4, "Mia Za's Express", '#c0392b'], [45.0, 49.8, 'Thai Fusion', '#d68a1a']];
  wx(-17, 34, 55, YB, YBC, COUNT.map(([a, b]) => ({ z0: a, z1: b, y0: YB, y1: YB + 2.5 })), { m: 'tile', c: '#c9b28e' });
  wz(34, XE, -17, YB, YBC, [], { m: 'tile', c: '#c9b28e' });
  for (const [a, b] of [[39.4, 40.0], [44.4, 45.0], [49.8, 55]]) wz((a + b) / 2, XE, -17, YB, YBC, [], { c: '#cfcac0', t: b - a });
  ik.box('paint', -17.15, YB + 2.5, 34.0, -16.85, YBC, 55.0, { color: '#141416' });
  for (let z = 34.3; z < 55; z += 0.5) ik.box('paint', -16.84, YB + 2.55, z, -16.78, YBC - 0.05, z + 0.12, { color: '#ff5f05' });
  for (const [a, b, name, col] of COUNT) {
    const zc = (a + b) / 2, w = b - a;
    ik.counter(-17.5, zc, w - 0.2, -Math.PI / 2, { y: YB, body: 'steel', bodyColor: '#b9bdc2', top: 'steel', topColor: '#d5d8dc', h: 1.05 });
    ik.box('steel', -25.6, YB, a + 0.2, -24.2, YB + 0.95, b - 0.2, { color: '#a7acb1', collide: true });
    ik.box('glow', -25.5, YB + 1.55, a + 0.4, -25.2, YB + 1.58, b - 0.4, { color: C('#ff9a4a', 1.4) });
    ik.floor('tile', -25.9, a, -17.2, b, YB + 0.003, { color: '#8d8a84', walk: false });
    ik.text(name, -16.7, YB + 2.95, zc, { w: Math.min(w - 0.4, 4.0), h: 0.5, ry: Math.PI / 2, bg: col, fg: '#ffffff', glow: 1.25 });
    ik.lightPanel(-19.5, YBC, zc, 0.6, w - 1.0, { k: 2.8 });
  }
  ik.menuBoard(-25.8, YB + 2.1, 37.0, 3.2, 0.9, "Brien's Bistro", [['Grill & sandwiches', ''], ['Salads', ''], ['Soup of the day', ''], ['Breakfast', '']], Math.PI / 2, { accent: '#ffcf6b' });
  ik.menuBoard(-25.8, YB + 2.1, 42.2, 3.0, 0.9, "Mia Za's Express", [['Build your own Za', ''], ['Pizza by the slice', ''], ['Pasta', ''], ['Garlic bread', '']], Math.PI / 2, { accent: '#ff7a5a' });
  ik.menuBoard(-25.8, YB + 2.1, 47.4, 3.2, 0.9, 'Thai Fusion', [['Pad thai', ''], ['Drunken noodles', ''], ['Curry', ''], ['Fried rice', '']], Math.PI / 2, { accent: '#ffd23f' });
  // staff behind the counters, a queue
  // Maize Mexican Grill, NE corner, under a light stone wall
  wz(55, XE, -4.5, YB, YBC, [{ x0: -15.6, x1: -6.2, y0: YB, y1: YB + 2.5 }], { m: 'tile', c: '#d8c9ac' });
  wx(-4.5, 55, UZ1, YB, YBC, [], { m: 'tile', c: '#d8c9ac' });
  ik.counter(-10.9, 55.5, 9.2, 0, { y: YB, body: 'wood', bodyColor: '#3b2a20', top: 'steel', topColor: '#d5d8dc', h: 1.05 });
  ik.box('glass', -14.8, YB + 1.05, 55.2, -7.0, YB + 1.45, 55.3, {});
  ik.box('steel', -15.4, YB, 58.5, -6.4, YB + 0.95, 59.6, { color: '#a7acb1', collide: true });
  ik.box('glow', -15.2, YB + 1.6, 59.4, -6.6, YB + 1.62, 59.6, { color: C('#ff9a4a', 1.3) });
  ik.floor('tile', -17, 55, -4.5, UZ1, YB + 0.003, { color: '#8d8a84', walk: false });
  ik.box('paint', -17, YB + 2.5, 54.85, -4.5, YBC, 55.15, { color: '#141416' });
  for (let x = -16.8; x < -4.6; x += 0.5) ik.box('paint', x, YB + 2.55, 54.79, x + 0.12, YBC - 0.05, 54.85, { color: '#ff5f05' });
  ik.text('Maize Mexican Grill', -10.9, YB + 2.95, 54.75, { w: 4.4, h: 0.5, ry: Math.PI, bg: '#1f5e3a', fg: '#f6d34a', glow: 1.25 });
  ik.menuBoard(-10.9, YB + 2.1, 59.75, 4.4, 0.9, 'Maize', [['Tacos', ''], ['Burritos', ''], ['Tortas', ''], ['Quesadillas', ''], ['Chips & salsa', ''], ['Horchata', '']], Math.PI, { accent: '#f6d34a' });
  ik.npc(-10.6, 56.3, { y: YB, ry: Math.PI, pose: 'serve', seed: 59, name: 'Maize', look: { top: 11 }, say: ['Tacos, burrito or a torta?', 'Al pastor is the one, trust me.'] });
  ik.lightPanel(-10.9, YBC, 56.8, 8.0, 0.5, { k: 2.8 });
  // Moo of I: ice cream and treats, a kiosk under the elevators
  ik.box('paint', 2.0, YB, 56.0, 8.5, YBC, UZ1, { color: '#cfcac0', collide: true });
  ik.counter(5.25, 55.4, 5.6, 0, { y: YB, body: 'plastic', bodyColor: '#f4ead8', top: 'marble', topColor: '#f8f6f1', h: 1.0 });
  ik.box('glass', 3.0, YB + 1.0, 55.1, 6.2, YB + 1.35, 55.7, {});
  for (let i = 0; i < 8; i++) ik.box('plastic', 3.1 + i * 0.38, YB + 0.98, 55.2, 3.4 + i * 0.38, YB + 1.02, 55.6, { color: ['#f7e7c6', '#6b3a22', '#f2a7c3', '#9fd3a8', '#f6d34a', '#ffffff', '#b8743b', '#ff7a5a'][i] });
  ik.text('Moo of I', 5.25, YB + 2.45, 55.98, { w: 2.6, h: 0.8, ry: Math.PI, bg: '#13294b', fg: '#ffffff', glow: 1.25, lines: [''], draw: (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `800 ${H * 0.42}px system-ui, sans-serif`; g.fillText('Moo of I', W / 2, H * 0.36);
    g.fillStyle = '#ff5f05'; g.fillRect(0, H * 0.68, W, H * 0.32); g.fillStyle = '#ffffff'; g.font = `700 ${H * 0.2}px system-ui, sans-serif`; g.fillText('Ice Cream & Treats', W / 2, H * 0.84);
  } });
  // event stage on the west wall
  ik.box('wood', 22.8, YB, 39.0, XW, YB + 0.5, 47.0, { color: '#2a2a2c', collide: true });
  ik.geo('wood', new THREE.CylinderGeometry(4.0, 4.0, 0.5, 24, 1, false, Math.PI, Math.PI), 22.8, YB + 0.25, 43.0, { color: '#2a2a2c', scale: [0.45, 1, 1] });
  ik.solid(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [22.8 - 1.8 * Math.sin(a), 43.0 - 4.0 * Math.cos(a)]; }), YB, YB + 0.5);
  ik.box('paint', XW - 0.05, YB, 38.6, XW, YBC, 47.4, { color: '#13294b' });
  ik.text('THE UNDERGROUND', XW - 0.08, YB + 2.2, 43.0, { w: 5.0, h: 1.0, ry: -Math.PI / 2, bg: null, glow: 1.4, lines: [''], draw: (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff5f05'; g.font = `900 ${H * 0.5}px system-ui, sans-serif`; g.fillText('THE UNDERGROUND', W / 2, H * 0.32);
    g.fillStyle = '#ffffff'; g.font = `600 ${H * 0.24}px system-ui, sans-serif`; g.fillText('Food · Fun · Events', W / 2, H * 0.78);
  } });
  for (const z of [40.5, 45.5]) ik.box('plastic', XW - 0.6, YB + 0.5, z - 0.3, XW - 0.1, YB + 1.5, z + 0.3, { color: '#151517' });
  ik.tube('metal', [21.0, YBC - 0.3, 39.0], [21.0, YBC - 0.3, 47.0], 0.03);
  for (let z = 39.5; z < 47; z += 1.5) ik.cyl('matte', 21.0, YBC - 0.62, z, 0.1, 0.12, 0.3, { color: '#141416', seg: 6 });
  // seating: serpentine banquettes with round tables (Area A), high-tops (Area B), booths along the Rec Room glass (E)
  // a curved seat: half annulus r0..r1 on the +x (s = 1) or -x side, extruded up h
  const arcSeat = (m, x, y, z, r0, r1, h, s, color) => {
    const sh = new THREE.Shape(); sh.absarc(0, 0, r1, -Math.PI / 2, Math.PI / 2, false); sh.absarc(0, 0, r0, Math.PI / 2, -Math.PI / 2, true);
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 9 }); g.rotateX(-Math.PI / 2); if (s < 0) g.rotateY(Math.PI);
    ik.geo(m, g, x, y, z, { color });
  };
  const serp = (x0, z0, n) => {
    for (let i = 0; i < n; i++) {
      const cz = z0 + i * 2.6, s = i % 2 ? -1 : 1;
      arcSeat('fabric', x0, YB, cz, 0.75, 1.3, 0.44, s, '#3b5c9c');
      arcSeat('fabric', x0, YB + 0.44, cz, 1.12, 1.3, 0.42, s, '#4f75bd');
      for (const a of [-0.9, 0, 0.9]) ik.solidCircle(x0 + s * Math.cos(a) * 1.05, cz + Math.sin(a) * 1.05, 0.3, YB, YB + 0.9);
      roundTable(x0 + s * 0.05, cz, 0.4, { y: YB, top: 'wood', topColor: '#e2d7c4', leg: 'metal', legColor: '#d8d8d8' });
      chair(x0 - s * 0.95, cz, s * Math.PI / 2, { y: YB, mat: 'plastic', color: '#1f3fa8', legColor: '#cfcfcf' });
    }
  };
  serp(-6.5, 38.0, 5);
  for (const x of [9.0, 13.0, 17.0]) for (const z of [36.5, 40.5, 44.5, 48.5]) {
    if (x === 17.0 && z > 38 && z < 48) continue;
    ik.table(x, z, 1.6, 0.75, { y: YB, h: 1.0, top: 'wood', topColor: '#5d4a3a', leg: 'metal', legColor: '#2b2d30' });
    for (const dz of [-0.62, 0.62]) for (const dx of [-0.45, 0.45]) {
      ik.cyl('plastic', x + dx, YB + 0.66, z + dz, 0.19, 0.17, 0.06, { color: dz < 0 ? '#ff5f05' : '#13294b', seg: 8 });
      ik.cyl('metal', x + dx, YB, z + dz, 0.022, 0.022, 0.66, { color: '#555', seg: 5, open: true });
      ik.cyl('metal', x + dx, YB, z + dz, 0.18, 0.2, 0.02, { color: '#444', seg: 8 });
    }
  }
  for (const x of [-13.4, -11.0, -8.6, -6.2, -3.8]) {
    ik.booth(x, UZ0 + 0.55, 1.3, 0, { y: YB, mat: 'fabric', color: '#2b8a96', frame: 'plastic', frameColor: '#8e9296' });
    ik.table(x, UZ0 + 1.25, 1.1, 0.7, { y: YB, top: 'wood', topColor: '#e2d7c4', leg: 'metal', legColor: '#d8d8d8' });
    ik.booth(x, UZ0 + 1.95, 1.3, Math.PI, { y: YB, mat: 'fabric', color: '#2b8a96', frame: 'plastic', frameColor: '#8e9296' });
  }
  // people eating and studying
  ik.npc(-8.6, UZ0 + 0.6, { y: YB + 0.0, ry: 0, pose: 'type', seed: 1867, look: { extra: 1 } });
  ik.boxC('metal', -8.6, YB + 0.74, UZ0 + 1.25, 0.34, 0.015, 0.24, { color: '#a6abb1' });
  ik.screen('code', -8.6, YB + 0.86, UZ0 + 1.36, 0.32, 0.2, { ry: Math.PI, seed: 5 });
  ik.cyl('plastic', -6.75, YB + 0.74, 38.15, 0.12, 0.1, 0.05, { color: '#f2f0e8', seg: 12 }); ik.cyl('plastic', -6.4, YB + 0.74, 37.8, 0.04, 0.035, 0.15, { color: '#c0392b', seg: 8 });

  ik.light(4.0, YBC - 0.3, 40.0, { color: '#fff1dc', k: 6, dist: 18 });
  ik.light(-8.0, YBC - 0.3, 52.0, { color: '#fff1dc', k: 5, dist: 15 });
  ik.plant(23.8, 52.0, { y: YB, s: 1.1 });
  for (const [x, z] of [[1.5, 33.5], [20.0, 55.5]]) ik.bin(x, z, { y: YB, color: '#2b2d30' });

  // ===================================================================================================== PEOPLE (main level)
  ik.npc(-15.8, 64.9 + CS, { ry: Math.PI, pose: 'serve', seed: 1901, name: 'Barista', look: { top: 3 }, say: ['Grande latte for... Alma?', 'The noon performer today is really good, stick around.'] });
  ik.npc(0.2, 58.4 + CS - 0.66, { ry: 0, pose: 'type', seed: 232 });
  ik.boxC('metal', 0.2, 0.75, 58.4 - 0.1, 0.34, 0.015, 0.24, { color: '#a6abb1' });
  ik.screen('code', 0.2, 0.87, 58.4 + CS + 0.01, 0.32, 0.2, { ry: Math.PI, seed: 1 });
  ik.npc(-6.7, 4.6, { ry: -Math.PI / 2, pose: 'read', seed: 1111 });
  ik.npc(-0.6, 2, { ry: 0, pose: 'walk', path: [[-0.6, 1.5], [-0.6, 12.4], [23.6, 13.0], [23.6, 54.7], [10.0, 54.7], [23.6, 54.7], [23.6, 13.0], [-0.6, 12.4]], speed: 1.25, seed: 333 });

  // ===================================================================================================== SECOND FLOOR (y 5.3)
  // Laid out on the Union's "2nd Floor South" and "2nd Floor North" maps and the Social Tables room plans, scaled onto
  // the footprint. Everything over the main level is shadowless (see shadowless); the Ballroom, over rooms that are not
  // modelled, keeps its shadows.
  shadowless(true);
  const S2 = '#efe7d6', T2 = { thick: 0.3, skip: 'b' };
  const sk2 = (x0, z0, x1, z1) => skirt(x0, z0, x1, z1, Y2, '#4a3a30', 0.14);
  // a room plate beside a door (facing ry)
  const plateAt = (str, x, z, ry) => ik.text(str, x, Y2 + 1.6, z, { w: 0.42, h: 0.2, ry, bg: '#13294b', fg: '#ffffff', size: 0.62 });
  // ---- SOUTH: 260 Student Organization Complex over the South Lounge and foyers, the stair lobbies, the west hall
  ik.floor('carpet', -21.3, 0, 21.3, 6.3, Y2, { ...T2, color: '#5b6474' });
  ik.floor('carpet', -21.3, 6.2, 21.3, 9.3, Y2, { ...T2, color: '#5b6474' });
  ik.floor('carpet', -19.3, 9.2, 14.4, 21.0, Y2, { ...T2, color: '#5b6474' });
  ik.floor('terrazzo', 21.3, 6.2, XW, 9.35, Y2, { ...T2, color: '#d9d0c2' });
  ik.floor('terrazzo', XE, 6.2, -21.3, 9.35, Y2, { ...T2, color: '#d9d0c2' });
  ik.ceiling('ceiling', -21.3, 0, 21.3, 9.25, H2, { color: '#f1efe9' });
  ik.ceiling('ceiling', -19.2, 9.25, 14.3, 21.0, H2, { color: '#f1efe9' });
  ik.ceiling('paint', 21.3, 6.3, XW, 9.25, H2, { color: '#f4f1ea' });
  ik.ceiling('paint', XE, 6.3, -21.3, 9.25, H2, { color: '#f4f1ea' });
  // the Quad front: fifteen windows on the exterior's bays (the pair by the shafts nudged clear of the shaft walls)
  const QX = []; for (let k = -7; k <= 7; k++) QX.push(Math.abs(k) === 6 ? Math.sign(k) * 20.45 : k * 3.49);
  wz(-0.2, XE - 0.4, XW + 0.4, H0, H2, QX.map(c => ({ x0: c - 0.65, x1: c + 0.65, y0: 5.65, y1: 8.35 })), { t: 0.4, c: S2 });
  for (const c of QX) {
    ik.box('paint', c - 0.78, 5.58, 0.0, c + 0.78, 5.65, 0.14, { color: TRIM });
    for (const s of [-1, 1]) ik.box('paint', c + s * 0.65, 5.65, 0.0, c + s * 0.73, 8.35, 0.05, { color: TRIM });
    ik.box('paint', c - 0.02, 5.65, -0.21, c + 0.02, 8.35, -0.19, { color: TRIM });
    ik.box('paint', c - 0.65, 6.98, -0.21, c + 0.65, 7.02, -0.19, { color: TRIM });
  }
  sk2(-21.2, 0.0, 21.2, 0.06);
  // north side of the lobby band: room 253 (closed) to the east, the west hall to the west
  wz(9.35, XE - 0.4, -19.2, Y2, H2, [], { c: S2 });
  doorLeaf(-22.2, Y2, 9.25, Math.PI, 1.0, 2.25, { color: WOOD, lite: true });
  wz(9.35, 14.3, 33.1, Y2, H2, [{ x0: 22.0, x1: 24.6, y0: Y2, y1: Y2 + 2.5 }, { x0: 26.5, x1: 32.7, y0: Y2 + 0.4, y1: Y2 + 2.7, glass: 'glass' }], { c: S2 });
  wx(-19.3, 9.25, 21.1, Y2, H2, [], { c: S2 });
  wx(14.4, 9.25, 21.1, Y2, H2, [{ z0: 11.0, z1: 12.9, y0: Y2, y1: Y2 + 2.4 }], { c: S2 });
  wz(21.1, -19.3, 14.4, Y2, H2, [-15, -9, -3, 3, 9].map(c => ({ x0: c - 0.65, x1: c + 0.65, y0: Y2 + 0.9, y1: Y2 + 2.9 })), { c: S2 });
  sk2(-19.2, 20.94, 14.3, 21.0); sk2(-19.2, 9.25, -19.14, 21.0); sk2(14.24, 9.25, 14.3, 21.0);
  // columns (over the lounge's)
  for (const [x, z] of [[4.6, 5.2], [-4.6, 5.2], [4.6, 14.6], [-4.6, 14.6]]) { ik.boxC('plaster', x, Y2, z, 0.5, H2 - Y2, 0.5, { color: '#e9e3d6' }); ik.solidBox(x - 0.25, z - 0.25, x + 0.25, z + 0.25, Y2, H2); }
  for (let x = -18; x <= 18; x += 4.5) for (const z of [2.6, 7.4]) ik.lightPanel(x, H2, z, 0.6, 1.2, { k: 2.7 });
  for (let x = -16.5; x <= 12; x += 4.5) for (const z of [12.4, 17.6]) ik.lightPanel(x, H2, z, 0.6, 1.2, { k: 2.7 });
  // the front desk by the west stair, the sign over the way in
  ik.counter(12.4, 7.75, 2.6, -Math.PI / 2, { y: Y2, body: 'wood', bodyColor: '#6a4a33', top: 'wood', topColor: '#d8c7a6', h: 1.05 });
  for (const d of [-0.9, 0.9]) ik.tube('metal', [19.6, Y2 + 2.75, 7.75 + d], [19.6, H2, 7.75 + d], 0.008, 4);
  ik.text('', 19.6, Y2 + 2.55, 7.75, { w: 3.0, h: 0.5, ry: Math.PI / 2, bg: '#13294b', fg: '#ffffff', lines: ['Student Organization Complex', 'Room 260'], size: 0.38 });
  // RSO mailboxes on the west wall
  ik.box('wood', 14.0, Y2, 14.2, 14.3, Y2 + 2.0, 19.8, { color: '#7a5a3c' });
  ik.text('', 13.99, Y2 + 1.15, 17.0, { w: 5.4, h: 1.7, px: 384, ry: -Math.PI / 2, bg: '#8a6a48', draw: (g, W, H) => {
    const nx = 24, ny = 8, cw = W / nx, ch = H / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      g.fillStyle = '#b89a6a'; g.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
      g.fillStyle = '#5b4026'; g.fillRect(i * cw + cw * 0.3, j * ch + ch * 0.62, cw * 0.4, 3);
      if ((i * 7 + j * 3) % 5 === 0) { g.fillStyle = '#f2efe6'; g.fillRect(i * cw + cw * 0.25, j * ch + ch * 0.12, cw * 0.5, ch * 0.3); }
    }
  } });
  ik.spot('union-orgs', 13.0, 17.0, 'Check the RSO mailboxes', (g) => {
    g.hud.toast('Student Organization Complex', 'Room 260: desks, mailboxes and meeting tables for registered student organizations, with the Student Government Complex at the east end. Flyers three deep on the board: dance troupes, robotics, a cappella auditions.', 7000);
  }, { y: Y2, r: 1.7 });
  // cubicle pods (desks for student organizations): fabric partitions, desks, dark monitors with lit screens
  const pod = (px, pz) => {
    ik.boxC('fabric', px, Y2, pz, 3.2, 1.25, 0.06, { color: '#9aa6b6' }); ik.boxC('fabric', px, Y2, pz, 0.06, 1.25, 3.2, { color: '#9aa6b6' });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const dx = px + sx * 0.8, dz = pz + sz * 0.42;
      ik.boxC('wood', dx, Y2 + 0.72, dz, 1.4, 0.03, 0.7, { color: '#c9b79a' });
      for (const e of [-0.66, 0.66]) ik.boxC('metal', dx + e, Y2, dz, 0.04, 0.72, 0.6, { color: '#3a3c40' });
      ik.boxC('plastic', dx, Y2 + 0.75, pz + sz * 0.16, 0.5, 0.32, 0.03, { color: '#17181b' });
      ik.box('glow', dx - 0.23, Y2 + 0.78, pz + sz * 0.16 + sz * 0.016, dx + 0.23, Y2 + 1.05, pz + sz * 0.16 + sz * 0.018, { color: C(['#9fc3e8', '#cfe0ef', '#f2e8d0'][(sx + sz + 4) % 3], 1.1) });
      chair(dx, pz + sz * 1.05, sz > 0 ? Math.PI : 0, { y: Y2, mat: 'fabric', color: '#2b3442', legColor: '#2b2d30' });
    }
    ik.solidBox(px - 1.6, pz - 1.4, px + 1.6, pz + 1.4, Y2, Y2 + 1.25);
  };
  pod(-12.0, 15.6); pod(-0.2, 15.6); pod(8.6, 15.6);
  // round tables in the bright south band, Student Government Complex at the east end
  for (const x of [-13.0, -8.5, 8.5, 15.5]) {
    roundTable(x, 3.4, 0.55, { y: Y2, top: 'wood', topColor: '#e2d7c4', leg: 'metal', legColor: '#2b2d30' });
    for (const a of [0, 1.6, 3.2, 4.8]) chair(x + Math.cos(a) * 0.95, 3.4 + Math.sin(a) * 0.95, Math.atan2(-Math.cos(a), -Math.sin(a)), { y: Y2, mat: 'plastic', color: '#13294b', legColor: '#bbbbbb' });
  }
  for (const d of [-1.0, 1.0]) ik.tube('metal', [-17.6, Y2 + 2.75, 4.6 + d], [-17.6, H2, 4.6 + d], 0.008, 4);
  ik.text('Student Government Complex', -17.6, Y2 + 2.6, 4.6, { w: 2.8, h: 0.34, ry: -Math.PI / 2, bg: '#e84a27', fg: '#ffffff', size: 0.5 });
  for (const x of [-20.2, -18.2, -16.2]) { ik.table(x, 1.2, 1.4, 0.7, { y: Y2, top: 'wood', topColor: '#c9b79a', leg: 'metal', legColor: '#2b2d30' }); chair(x, 1.95, Math.PI, { y: Y2, mat: 'fabric', color: '#2b3442' }); }
  // cork boards with flyers between the north windows
  for (const c of [-12, -6, 0, 6]) {
    ik.box('wood', c - 1.1, Y2 + 1.1, 20.94, c + 1.1, Y2 + 2.4, 21.0, { color: '#b08a5a' });
    for (let i = 0; i < 9; i++) { const fx = c - 0.95 + (i % 3) * 0.66 + R() * 0.1, fy = Y2 + 1.2 + Math.floor(i / 3) * 0.4 + R() * 0.05; ik.box('paint', fx, fy, 20.93, fx + 0.36, fy + 0.3, 20.94, { color: ['#ffffff', '#ffd23f', '#e84a27', '#9cc4e4', '#f2c6d6'][i % 5] }); }
  }
  // the west hall: restrooms and elevators, the glass fronts of Student Engagement and the Illinois Leadership Center
  ik.floor('terrazzo', 14.2, 9.25, 33.0, 14.2, Y2, { ...T2, color: '#d9d0c2' });
  ik.ceiling('ceiling', 14.3, 9.25, 33.0, 14.2, H2 - 0.3, { color: '#f1efe9' });
  wz(14.3, 14.3, 33.1, Y2, H2 - 0.3, [{ x0: 28.4, x1: 32.7, y0: Y2 + 0.4, y1: Y2 + 2.7, glass: 'glass' }], { c: S2 });
  wx(33.1, 9.25, 14.3, Y2, H2 - 0.3, [], { c: S2 });
  doorLeaf(33.0, Y2, 11.75, -Math.PI / 2, 1.0, 2.25, { color: WOOD });
  for (const [x, c] of [[16.4, '#3b5a8a'], [19.9, '#3b5a8a']]) { doorLeaf(x, Y2, 14.2, Math.PI, 0.95, 2.2, { color: '#8a7a68', frame: '#d8d0c0' }); ik.boxC('paint', x, Y2 + 1.55, 14.17, 0.22, 0.22, 0.02, { color: c }); }
  for (const x of [23.0, 25.6]) { ik.box('metal', x, Y2, 14.15, x + 1.1, Y2 + 2.2, 14.19, { color: '#b9bec4' }); ik.box('paint', x - 0.12, Y2, 14.18, x + 1.22, Y2 + 2.35, 14.2, { color: '#3a3a3c' }); ik.box('glow', x + 1.3, Y2 + 1.1, 14.17, x + 1.36, Y2 + 1.22, 14.19, { color: C('#ffffff', 1.4) }); }
  // offices seen through the glass
  for (const [x0, x1, za, zb, back] of [[26.5, 32.7, 7.2, 9.25, 7.25], [28.4, 32.7, 14.3, 16.6, 16.55]]) {
    upQuad('carpet', x0, za, x1, zb, Y2 + 0.01, '#4c5462');
    ik.box('glow', x0, Y2, back - 0.02, x1, H2 - 0.4, back + 0.02, { color: C('#f6f1e6', 1.05) });
    ik.box('wood', x0 + 0.6, Y2, (za + zb) / 2 - 0.35, x0 + 2.2, Y2 + 0.74, (za + zb) / 2 + 0.35, { color: '#b49a74' });
    ik.box('wood', x1 - 2.2, Y2, (za + zb) / 2 - 0.35, x1 - 0.6, Y2 + 0.74, (za + zb) / 2 + 0.35, { color: '#b49a74' });
  }
  ik.text('Student Engagement', 29.6, Y2 + 2.95, 9.47, { w: 2.8, h: 0.32, ry: 0, bg: '#13294b', fg: '#ffffff', size: 0.55 });
  ik.text('Illinois Leadership Center', 30.55, Y2 + 2.95, 14.18, { w: 3.2, h: 0.32, ry: Math.PI, bg: '#13294b', fg: '#ffffff', size: 0.5 });
  for (const x of [17, 21, 25, 29]) ik.lightPanel(x, H2 - 0.3, 11.7, 0.6, 0.6, { k: 2.6 });
  // people: the front desk, a student at a pod
  ik.npc(11.55, 7.75, { y: Y2, ry: Math.PI / 2, pose: 'serve', seed: 260, name: 'Front desk', look: { top: 4 }, say: ['Welcome to the Student Organization Complex. Mailboxes are along the wall, meeting tables in the back.', 'Starting a new RSO? Registration forms are online; the desks here are for groups that already have one.', 'The Ballroom and the General Lounge are on the north side of this floor, up the North Lounge stair.'] });

  // ---- NORTH: the stair hall, the corridor and its rooms, 210 General Lounge, 209, the Ballroom
  const NC0 = 76.8, NC1 = 81.0, NXE = -26.6, NXW = 25.6;     // corridor
  // corridor floor, with the hole over the east stair's second flight (x -17.9..-14.4, z NC0..78.3; see the main level)
  ik.floor('terrazzo', NXE - 0.2, NC0, -17.9, NC1, Y2, { ...T2, color: '#d9d0c2' });
  ik.floor('terrazzo', -17.9, 78.3, -14.4, NC1, Y2, { ...T2, color: '#d9d0c2' });
  ik.floor('terrazzo', -14.4, NC0, NXW, NC1, Y2, { ...T2, color: '#d9d0c2' });
  for (const z of [NC0 + 0.35, NC1 - 0.5]) ik.box('terrazzo', -14.2, Y2, z, NXW - 0.2, Y2 + 0.004, z + 0.15, { color: '#8a3b2c' });
  ik.ceiling('ceiling', NXE, NC0, NXW, NC1, H2, { color: '#f1efe9' });
  // the head of the east stair: balustrades along the well (south of the corridor) and round the hole
  balustrade(-21.55, NC0 + 0.12, -17.95, NC0 + 0.12, Y2);
  balustrade(-17.95, NC0 + 0.12, -17.95, 78.3, Y2);
  balustrade(-14.35, NC0 + 0.12, -14.35, 78.3, Y2);
  wz(NC0, -14.3, -11.5, Y2, H2, [], { c: S2 });
  wx(-11.5, 70.3, NC0 + 0.1, Y2, H2, [], { c: S2 });                  // 210's west wall (the service block beyond is hollow)
  // corridor walls
  wz(NC0, NXE - 0.1, -21.6, Y2, H2, [], { c: S2 });
  doorLeaf(-24.0, Y2, NC0 + 0.1, 0, 1.0, 2.25, { color: WOOD });
  wz(NC0, -11.5, 6.7, Y2, H2, [{ x0: -5.55, x1: -3.75, y0: Y2, y1: Y2 + 2.5 }, { x0: -1.05, x1: 0.75, y0: Y2, y1: Y2 + 2.5 }], { c: S2 });
  wz(NC0, 6.7, NXW + 0.1, Y2, H2, [], { c: S2 });
  wz(NC1, NXE - 0.1, NXW + 0.1, Y2, H2, [{ x0: -3.95, x1: -2.55, y0: Y2, y1: Y2 + 2.3 }], { c: S2 });
  wx(NXW, NC0, NC1, Y2, H2, [], { c: S2 });
  // doors: 210's other two pairs, the elevators, a restroom, the west stair; the meeting rooms on the north side
  for (const x of [-9.15, 4.35]) { doorLeaf(x - 0.45, Y2, NC0 + 0.1, 0, 0.9, 2.4, { color: WOOD, hand: -1 }); doorLeaf(x + 0.45, Y2, NC0 + 0.1, 0, 0.9, 2.4, { color: WOOD }); }
  for (const x of [13.6, 16.0]) { ik.box('metal', x, Y2, NC0 + 0.1, x + 1.1, Y2 + 2.2, NC0 + 0.14, { color: '#b9bec4' }); ik.box('paint', x - 0.12, Y2, NC0 + 0.1, x + 1.22, Y2 + 2.35, NC0 + 0.12, { color: '#3a3a3c' }); }
  ik.box('glow', 15.3, Y2 + 1.1, NC0 + 0.11, 15.38, Y2 + 1.22, NC0 + 0.14, { color: C('#ffffff', 1.4) });
  doorLeaf(11.4, Y2, NC0 + 0.1, 0, 0.95, 2.2, { color: '#8a7a68', frame: '#d8d0c0' }); ik.boxC('paint', 11.4, Y2 + 1.55, NC0 + 0.13, 0.22, 0.22, 0.02, { color: '#3b5a8a' });
  doorLeaf(20.9, Y2, NC0 + 0.1, 0, 1.0, 2.25, { color: '#5a6066', frame: '#d8d0c0', lite: true, hand: -1 }); doorLeaf(21.9, Y2, NC0 + 0.1, 0, 1.0, 2.25, { color: '#5a6066', frame: '#d8d0c0', lite: true });
  for (const [n, x] of [['211', 1.6], ['213', 6.6], ['215', 11.6], ['217', 16.4], ['219', 21.4], ['', -15.0], ['', -22.6]]) {
    doorLeaf(x, Y2, NC1 - 0.1, Math.PI, 1.0, 2.25, { color: WOOD, hand: -1 });
  }
  plateAt('209', -4.6, NC1 - 0.12, Math.PI);
  doorLeaf(NXW - 0.1, Y2, 78.45, -Math.PI / 2, 1.0, 2.4, { color: WOOD, hand: -1, lite: true }); doorLeaf(NXW - 0.1, Y2, 79.45, -Math.PI / 2, 1.0, 2.4, { color: WOOD, lite: true });
  // pilasters, crown and skirting, downlights; a directory at the head of the stair, benches
  for (let x = -24.5; x < NXW - 1; x += 3.5) for (const [z0, z1] of [[NC0 + 0.1, NC0 + 0.18], [NC1 - 0.18, NC1 - 0.1]]) {
    if (z0 < 78 && x > -22 && x < -11) continue;
    ik.box('plaster', x - 0.2, Y2, z0, x + 0.2, H2 - 0.3, z1, { color: '#e6dcc8' });
  }
  ik.box('paint', NXE, H2 - 0.25, NC1 - 0.22, NXW, H2, NC1 - 0.1, { color: TRIM });
  ik.box('paint', -11.5, H2 - 0.25, NC0 + 0.1, NXW, H2, NC0 + 0.22, { color: TRIM });
  sk2(NXE, NC1 - 0.16, NXW, NC1 - 0.1); sk2(-11.5, NC0 + 0.1, NXW, NC0 + 0.16); sk2(NXE, NC0 + 0.1, -21.6, NC0 + 0.16);
  for (let x = -23; x < NXW; x += 3.5) ik.lightPanel(x + 1.75, H2, (NC0 + NC1) / 2, 0.6, 0.6, { k: 2.8 });
  ik.text('', -19.7, Y2 + 1.75, NC1 - 0.12, { w: 1.5, h: 1.3, px: 384, ry: Math.PI, bg: '#13294b', lines: [''], draw: (g, W, H) => {
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `800 ${H * 0.11}px system-ui, sans-serif`; g.fillText('Second Floor', W * 0.07, H * 0.13);
    g.fillStyle = '#ff5f05'; g.fillRect(W * 0.07, H * 0.21, W * 0.86, 4);
    g.font = `600 ${H * 0.072}px system-ui, sans-serif`;
    [['Ballroom 200', '→'], ['General Lounge 210', '←'], ['Rooms 209-219', '←'], ['Illini Union Board', '←'], ['Student Organizations 260', '↓'], ['Elevators', '←']].forEach(([a, b], i) => {
      g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.fillText(a, W * 0.07, H * (0.33 + i * 0.11)); g.fillStyle = '#ffb347'; g.textAlign = 'right'; g.fillText(b, W * 0.93, H * (0.33 + i * 0.11));
    });
  } });
  for (const x of [-10.5, 8.5]) ik.sofa(x, NC1 - 0.55, 1.8, Math.PI, { y: Y2, mat: 'fabric', color: '#2c3e57', d: 0.65 });
  ik.npc(-16.0, 79.4, { y: Y2, ry: 0, pose: 'walk', path: [[-16.0, 79.4], [-29.5, 79.4], [-30.5, 80.2], [-27.5, 80.2], [-16.0, 79.9], [20.0, 79.9], [20.0, 79.2], [-16.0, 79.4]], speed: 1.1, seed: 4120 });

  // ---- 210 General Lounge (one of the 1941 lounges): sage walls, white trim, chandeliers, sofas and wing chairs
  const GX0 = -11.5, GX1 = 6.6, GZ0 = 70.4, GWL = '#cbd3bd';
  ik.floor('carpet', GX0, GZ0, GX1, NC0 + 0.1, Y2, { ...T2, color: '#6d3a35' });
  ik.ceiling('paint', GX0, GZ0, GX1, NC0, H2, { color: '#f7f4ec' });
  wz(GZ0 - 0.1, GX0, GX1 + 0.1, Y2, H2, [], { c: GWL });
  wx(GX1 + 0.1, GZ0 - 0.1, NC0, Y2, H2, [], { c: GWL });
  ik.box('plaster', GX0 + 0.1, Y2, GZ0, GX0 + 0.12, H2, NC0 - 0.1, { color: GWL });
  ik.box('plaster', GX0, Y2, NC0 - 0.12, GX1, H2, NC0 - 0.1, { color: GWL });
  for (const [x0, z0, x1, z1] of [[GX0 + 0.12, GZ0, GX1, GZ0 + 0.22], [GX0 + 0.12, NC0 - 0.34, GX1, NC0 - 0.12], [GX1 - 0.22, GZ0, GX1, NC0 - 0.12], [GX0 + 0.12, GZ0, GX0 + 0.34, NC0 - 0.12]]) {
    ik.box('paint', x0, H2 - 0.28, z0, x1, H2, z1, { color: TRIM });
    ik.box('paint', x0, Y2 + 0.86, z0, x1, Y2 + 0.92, z1, { color: TRIM, skip: 'tb' });
    ik.box('paint', x0, Y2, z0, x1, Y2 + 0.18, z1, { color: '#f2eee4', skip: 't' });
  }
  for (const x of [-8.2, -4.6, -0.6, 3.2]) ik.box('paint', x - 0.22, Y2, GZ0, x + 0.22, H2 - 0.28, GZ0 + 0.1, { color: TRIM });
  // a landscape over a console on the south wall
  ik.box('wood', -3.55, Y2 + 1.36, GZ0 + 0.1, -1.45, Y2 + 2.74, GZ0 + 0.16, { color: '#b48a3c' }); ik.box('paint', -3.45, Y2 + 1.46, GZ0 + 0.16, -1.55, Y2 + 2.64, GZ0 + 0.18, { color: '#6f8a5a' });   // a framed landscape
  ik.box('wood', -3.6, Y2, GZ0 + 0.1, -1.4, Y2 + 0.85, GZ0 + 0.55, { color: WOOD, collide: true });
  // rugs, sofas, wing chairs, side tables with lamps
  for (const [x0, x1] of [[-10.6, -4.4], [-1.6, 5.8]]) { ik.box('carpet', x0, Y2, 71.0, x1, Y2 + 0.012, 75.9, { color: '#22304a' }); ik.box('carpet', x0 + 0.25, Y2, 71.25, x1 - 0.25, Y2 + 0.016, 75.65, { color: '#8a3a2c' }); }
  const wing = (x, z, ry, c) => {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    ik.boxC('fabric', x, Y2 + 0.12, z, 0.85, 0.32, 0.8, { ry, color: c });
    ik.boxC('fabric', x - sn * 0.33, Y2 + 0.44, z - cs * 0.33, 0.85, 0.66, 0.16, { ry, color: c });
    for (const s of [-1, 1]) ik.boxC('fabric', x + cs * s * 0.36, Y2 + 0.44, z - sn * s * 0.36, 0.14, 0.26, 0.8, { ry, color: c });
    ik.boxC('wood', x, Y2, z, 0.75, 0.12, 0.7, { ry, color: '#2a1d16' });
    ik.solidCircle(x, z, 0.42, Y2, Y2 + 0.9);
  };
  for (const cx of [-7.5, 2.1]) {
    ik.sofa(cx, 71.4, 2.2, 0, { y: Y2, mat: 'fabric', color: '#4f5e45' });
    ik.sofa(cx, 74.9, 2.2, Math.PI, { y: Y2, mat: 'fabric', color: '#4f5e45' });
    wing(cx - 2.1, 73.15, Math.PI / 2, '#7a2c33'); wing(cx + 2.1, 73.15, -Math.PI / 2, '#2f4a5f');
    ik.table(cx, 73.15, 1.3, 0.65, { y: Y2, h: 0.45, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' });
  }
  for (const [x, z] of [[-10.7, 71.0], [5.8, 71.0]]) { roundTable(x, z, 0.3, { y: Y2, h: 0.6, top: 'wood', topColor: WOOD, leg: 'wood', legColor: '#3a2a1e' }); ik.cyl('wood', x, Y2 + 0.6, z, 0.05, 0.08, 0.5, { color: '#3a2a1e', seg: 8 }); ik.cyl('glow', x, Y2 + 1.1, z, 0.15, 0.2, 0.28, { color: C('#ffe6bb', 1.6), seg: 12, open: true }); }
  // two brass chandeliers and wall sconces
  const chand = (x, y, z, r, n, k = 1) => {
    ik.tube('metal', [x, H2, z], [x, y + 0.25, z], 0.012, 5);
    ik.cyl('metal', x, y - 0.1, z, 0.05, 0.07, 0.4, { color: '#b8913f', seg: 8 });
    ik.geo('metal', new THREE.TorusGeometry(r, 0.018, 4, 20), x, y, z, { rx: Math.PI / 2, color: '#b8913f' });
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      ik.cyl('plastic', px, y, pz, 0.018, 0.018, 0.11, { color: '#f4efe4', seg: 5, open: true });
      ik.geo('glow', new THREE.SphereGeometry(0.035 * k + 0.01, 6, 4), px, y + 0.15, pz, { color: C('#ffd9a0', 4) });
    }
  };
  chand(-7.5, 7.3, 73.15, 0.45, 8); chand(2.1, 7.3, 73.15, 0.45, 8);
  for (const x of [-10.0, -5.0, 0.0, 5.0]) { ik.box('metal', x - 0.05, Y2 + 2.2, GZ0 + 0.1, x + 0.05, Y2 + 2.45, GZ0 + 0.18, { color: '#b8913f' }); ik.geo('glow', new THREE.SphereGeometry(0.06, 6, 4), x, Y2 + 2.55, GZ0 + 0.24, { color: C('#ffd9a0', 3.2) }); }
  ik.text('General Lounge 210', -1.5, Y2 + 2.85, NC0 + 0.12, { w: 2.6, h: 0.3, ry: 0, bg: '#13294b', fg: '#ffffff', size: 0.55 });
  ik.npc(-7.5 + 0.5, 74.9, { y: Y2, ry: Math.PI, pose: 'read', seed: 2101 });

  // ---- 209: a meeting room, U of tables facing a projection screen
  ik.floor('carpet', -8.2, NC1 - 0.1, -2.2, 89.6, Y2, { ...T2, color: '#4c5462' });
  ik.ceiling('ceiling', -8.2, NC1, -2.2, 89.6, H2, { color: '#f1efe9' });
  wx(-8.3, NC1, 89.7, Y2, H2, [], { c: S2 });
  wx(-2.1, NC1, 89.7, Y2, H2, [], { c: S2 });
  wz(89.7, -8.4, -2.0, Y2, H2, [{ x0: -6.85, x1: -5.55, y0: 5.65, y1: 8.35 }, { x0: -4.85, x1: -3.55, y0: 5.65, y1: 8.35 }], { c: S2 });
  ik.screen('slides', -6.0, Y2 + 1.75, NC1 + 0.12, 2.2, 1.25, { title: 'Room 209' });
  ik.box('paint', -7.2, Y2 + 2.4, NC1 + 0.1, -4.8, Y2 + 2.48, NC1 + 0.18, { color: '#e8e8e8' });
  ik.box('plastic', -6.2, H2 - 0.35, 85.0, -5.8, H2 - 0.2, 85.4, { color: '#e2e2e2' }); ik.tube('metal', [-6.0, H2, 85.2], [-6.0, H2 - 0.2, 85.2], 0.02, 5);
  for (const [x, z, w, d] of [[-7.4, 85.6, 0.7, 4.4], [-3.0, 85.6, 0.7, 4.4], [-5.2, 88.2, 5.1, 0.7]]) ik.table(x, z, w, d, { y: Y2, top: 'wood', topColor: '#c4a882', leg: 'metal', legColor: '#2b2d30' });
  for (const z of [84.2, 85.4, 86.6]) { chair(-7.95, z, Math.PI / 2, { y: Y2, mat: 'fabric', color: '#7a1f2b' }); chair(-2.45, z, -Math.PI / 2, { y: Y2, mat: 'fabric', color: '#7a1f2b' }); }
  for (const x of [-6.4, -5.2, -4.0]) chair(x, 88.75, Math.PI, { y: Y2, mat: 'fabric', color: '#7a1f2b' });
  ik.lightPanel(-5.2, H2, 84.0, 0.6, 1.2, { k: 2.7 }); ik.lightPanel(-5.2, H2, 87.4, 0.6, 1.2, { k: 2.7 });
  sk2(-8.2, 89.54, -2.2, 89.6);

  // ---- the Ballroom (room 200, the NE wing): 112 x 52 ft of wood floor, cream walls with pilasters, crimson drapes,
  // crystal chandeliers, the clerestory of the floor above; set for a banquet
  shadowless(false);
  const BX0 = -42.6, BX1 = NXE, BZ0 = 61.5, BZ1 = 96.5, BC = -34.6, BW = '#f1dcb8', BWO = { c: '#f1dcb8', m: 'paint' };
  ik.floor('oak', BX0, BZ0, BX1, BZ1, Y2, { ...T2, color: '#a87844' });
  {
    // herringbone: chains of blocks L x W at +-45 degrees (u, v frame), chains repeated every (L, -L); the oak below
    // shows in the joints
    const Wb = 0.22, Lb = 0.66, g2 = 0.012, q = Math.SQRT1_2, fx0 = BX0 + 0.9, fx1 = BX1 - 0.9, fz0 = BZ0 + 0.9, fz1 = BZ1 - 0.9;
    const cx = (fx0 + fx1) / 2, cz = (fz0 + fz1) / 2, HC2 = ['#ffdca2', '#f8d096', '#ffe3b0', '#f3c78a', '#fcd79e'];
    const toW = (u, v) => [cx + (u - v) * q, Y2 + 0.003, cz + (u + v) * q];
    const span = Math.hypot(fx1 - fx0, fz1 - fz0) / 2 + 1, nk = Math.ceil(span / Wb) + 4, nm = Math.ceil(span / Lb) + 4;
    let hs = 1941;
    const blk = (u0, v0, du, dv, along) => {
      const P = [toW(u0 + g2, v0 + g2), toW(u0 + du - g2, v0 + g2), toW(u0 + du - g2, v0 + dv - g2), toW(u0 + g2, v0 + dv - g2)];
      for (const p of P) if (p[0] < fx0 || p[0] > fx1 || p[2] < fz0 || p[2] > fz1) return;
      hs = (hs * 16807) % 2147483647;
      const uv = along ? (p) => [((p[0] - cx) + (p[2] - cz)) * q, ((p[2] - cz) - (p[0] - cx)) * q] : (p) => [((p[2] - cz) - (p[0] - cx)) * q, ((p[0] - cx) + (p[2] - cz)) * q];
      ik.quad('wood', P[0], P[3], P[2], P[1], HC2[hs % HC2.length], uv);
    };
    for (let m = -nm; m <= nm; m++) for (let k = -nk; k <= nk; k++) {
      const bu = k * Wb + m * Lb, bv = k * Wb - m * Lb;
      if (Math.abs(bu) > span + Lb || Math.abs(bv) > span + Lb) continue;
      blk(bu, bv, Lb, Wb, true); blk(bu, bv + Wb, Wb, Lb, false);
    }
  }
  for (const [x0, z0, x1, z1] of [[BX0 + 0.5, BZ0 + 0.5, BX1 - 0.5, BZ0 + 0.9], [BX0 + 0.5, BZ1 - 0.9, BX1 - 0.5, BZ1 - 0.5], [BX0 + 0.5, BZ0 + 0.5, BX0 + 0.9, BZ1 - 0.5], [BX1 - 0.9, BZ0 + 0.5, BX1 - 0.5, BZ1 - 0.5]]) ik.box('oak', x0, Y2, z0, x1, Y2 + 0.004, z1, { color: '#6e4428' });
  ik.ceiling('paint', BX0, BZ0, BX1, BZ1, BH, { color: '#f8efdf' });
  // bays: windows (lower and clerestory) and French doors on the east wall, three windows at each end
  const EB = [69.75, 74.35, 79.05, 83.7, 88.65], FD = [74.35, 83.7], EX = [-29.8, -34.6, -39.1];
  const eOps = [];
  for (const z of EB) { eOps.push({ z0: z - 0.9, z1: z + 0.9, y0: FD.includes(z) ? Y2 + 0.35 : 5.65, y1: 8.35 }); eOps.push({ z0: z - 0.8, z1: z + 0.8, y0: 9.45, y1: 11.0 }); }
  wx(BX0 - 0.1, BZ0 - 0.2, BZ1 + 0.2, Y2, BH, eOps, BWO);
  const endOps = EX.flatMap(c => [{ x0: c - 0.9, x1: c + 0.9, y0: 5.65, y1: 8.35 }, { x0: c - 0.8, x1: c + 0.8, y0: 9.45, y1: 11.0 }]).sort((a, b) => a.x0 - b.x0);
  wz(BZ0 - 0.1, BX0 - 0.2, BX1 + 0.2, Y2, BH, endOps, BWO);
  wz(BZ1 + 0.1, BX0 - 0.2, BX1 + 0.2, Y2, BH, endOps, BWO);
  wx(BX1 + 0.1, BZ0 - 0.2, BZ1 + 0.2, Y2, BH, [{ z0: 64.6, z1: 66.7, y0: 5.65, y1: 8.35 }, { z0: 77.4, z1: 80.4, y0: Y2, y1: Y2 + 2.9 }], BWO);
  // white casings, glazing bars, kick panels on the French doors
  const casing = (horiz, c, w, y0, y1, face) => {
    // horiz: along x at z = face; else along z at x = face
    const B = (a0, b0, a1, b1, d0, d1) => horiz ? ik.box('paint', a0, b0, face + d0, a1, b1, face + d1, { color: TRIM }) : ik.box('paint', face + d0, b0, a0, face + d1, b1, a1, { color: TRIM });
    const s = Math.sign(face > -34 ? (horiz ? (face > 79 ? -1 : 1) : -1) : (horiz ? (face > 79 ? -1 : 1) : 1));
    const d0 = 0, d1 = 0.08 * s;
    B(c - w / 2 - 0.12, y0, c - w / 2, y1 + 0.12, d0, d1); B(c + w / 2, y0, c + w / 2 + 0.12, y1 + 0.12, d0, d1);
    B(c - w / 2 - 0.12, y1, c + w / 2 + 0.12, y1 + 0.14, d0, d1);
    B(c - 0.025, y0, c + 0.025, y1, -0.03 * s, -0.01 * s);
    for (let y = y0 + 0.55; y < y1 - 0.2; y += 0.55) B(c - w / 2, y - 0.02, c + w / 2, y + 0.02, -0.03 * s, -0.01 * s);
  };
  for (const z of EB) { const fd = FD.includes(z); casing(false, z, 1.8, fd ? Y2 + 0.35 : 5.65, 8.35, BX0); casing(false, z, 1.6, 9.45, 11.0, BX0); if (fd) ik.box('paint', BX0, Y2, z - 0.9, BX0 + 0.06, Y2 + 0.35, z + 0.9, { color: TRIM }); }
  for (const c of EX) for (const zf of [BZ0, BZ1]) { casing(true, c, 1.8, 5.65, 8.35, zf); casing(true, c, 1.6, 9.45, 11.0, zf); }
  casing(false, 65.65, 2.1, 5.65, 8.35, BX1);
  // crimson drapes and pelmets on the lower windows
  const drape = (horiz, c, w, face, s) => {
    const D = (a0, a1, y0, y1, d0, d1, col, m = 'fabric') => horiz ? ik.box(m, a0, y0, face + d0 * s, a1, y1, face + d1 * s, { color: col }) : ik.box(m, face + d0 * s, y0, a0, face + d1 * s, y1, a1, { color: col });
    for (const e of [-1, 1]) D(c + e * (w / 2 + 0.05) - 0.3, c + e * (w / 2 + 0.05) + 0.3, Y2 + 0.03, 8.75, 0.1, 0.24, '#a3202e');
    D(c - w / 2 - 0.45, c + w / 2 + 0.45, 8.55, 9.05, 0.06, 0.3, '#8a1a26');
    D(c - w / 2 - 0.45, c + w / 2 + 0.45, 8.55, 8.6, 0.06, 0.31, '#b8913f', 'metal');
  };
  for (const z of EB) drape(false, z, 1.8, BX0, 1);
  for (const c of EX) { drape(true, c, 1.8, BZ0, 1); drape(true, c, 1.8, BZ1, -1); }
  drape(false, 65.65, 2.1, BX1, -1);
  // pilasters between the bays, chair rail, skirting, cornice; beams across the ceiling
  const PZ2 = [65.0, 72.05, 76.7, 81.4, 86.2, 92.5];
  for (const z of PZ2) for (const [x, s] of [[BX0, 1], [BX1, -1]]) {
    if (s < 0 && z > 76 && z < 82) continue;
    ik.box('paint', x, Y2, z - 0.32, x + s * 0.16, BH - 0.7, z + 0.32, { color: '#f8eedb' });
    ik.box('paint', x, BH - 0.7, z - 0.42, x + s * 0.24, BH - 0.45, z + 0.42, { color: TRIM });
    ik.box('paint', x, Y2, z - 0.4, x + s * 0.22, Y2 + 0.35, z + 0.4, { color: TRIM });
  }
  for (const x of [-32.2, -36.85]) for (const [z, s] of [[BZ0, 1], [BZ1, -1]]) { ik.box('paint', x - 0.32, Y2, z, x + 0.32, BH - 0.7, z + s * 0.16, { color: '#f8eedb' }); ik.box('paint', x - 0.42, BH - 0.7, z, x + 0.42, BH - 0.45, z + s * 0.24, { color: TRIM }); }
  for (const [x0, z0, x1, z1] of [[BX0, BZ0, BX1, BZ0 + 0.06], [BX0, BZ1 - 0.06, BX1, BZ1], [BX0, BZ0, BX0 + 0.06, BZ1], [BX1 - 0.06, BZ0, BX1, BZ1]]) {
    ik.box('wood', x0, Y2 + 0.9, z0, x1, Y2 + 0.98, z1, { color: '#6b4a30', skip: 'tb' });
    ik.box('paint', x0, Y2, z0, x1, Y2 + 0.22, z1, { color: '#6b4a30', skip: 't' });
  }
  for (const [x0, z0, x1, z1] of [[BX0, BZ0, BX1, BZ0 + 0.45], [BX0, BZ1 - 0.45, BX1, BZ1], [BX0, BZ0, BX0 + 0.45, BZ1], [BX1 - 0.45, BZ0, BX1, BZ1]]) ik.box('paint', x0, BH - 0.4, z0, x1, BH, z1, { color: TRIM, skip: 't' });
  for (const z of PZ2) ik.box('paint', BX0, BH - 0.45, z - 0.3, BX1, BH, z + 0.3, { color: '#f1ebdc', skip: 't' });
  for (const x of [-31.0, -38.2]) ik.box('paint', x - 0.25, BH - 0.35, BZ0, x + 0.25, BH, BZ1, { color: '#f1ebdc', skip: 't' });
  // the main doors, open; the other doors closed
  for (const [z, s] of [[77.4, 1], [80.4, -1]]) ik.box('wood', BX1 - 0.95, Y2, z + s * 0.02, BX1 - 0.05, Y2 + 2.85, z + s * 0.07, { color: WOOD });
  ik.box('paint', BX1 - 0.12, Y2 + 2.9, 77.25, BX1, Y2 + 3.2, 80.55, { color: TRIM });
  for (const [z, w] of [[92.03, 0.85], [92.87, 0.85], [87.7, 1.0], [70.33, 0.85], [71.17, 0.85]]) doorLeaf(BX1, Y2, z, -Math.PI / 2, w, 2.6, { color: WOOD, hand: z > 92.5 || z > 71 && z < 72 ? 1 : -1 });
  ik.text('Ballroom', BX1 + 0.22, Y2 + 3.05, 78.9, { w: 2.0, h: 0.34, ry: Math.PI / 2, bg: '#13294b', fg: '#ffffff', size: 0.6 });
  // four crystal chandeliers
  const crystal = (x, z) => {
    const y = 9.2;
    ik.tube('metal', [x, BH, z], [x, y + 0.75, z], 0.015, 5);
    ik.cyl('metal', x, y - 0.25, z, 0.05, 0.08, 1.0, { color: '#c9a95a', seg: 8 });
    ik.geo('glow', new THREE.SphereGeometry(0.14, 10, 6), x, y - 0.3, z, { color: C('#fff1d8', 3.0) });
    for (const [r, yy, n] of [[0.85, y, 14], [0.55, y + 0.45, 10]]) {
      ik.geo('metal', new THREE.TorusGeometry(r, 0.02, 4, 24), x, yy, z, { rx: Math.PI / 2, color: '#c9a95a' });
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        ik.cyl('plastic', px, yy, pz, 0.02, 0.02, 0.12, { color: '#f6f1e6', seg: 5, open: true });
        ik.geo('glow', new THREE.SphereGeometry(0.04, 6, 4), px, yy + 0.17, pz, { color: C('#ffd9a0', 4.2) });
        for (let j = 0; j < 3; j++) ik.geo('glow', new THREE.OctahedronGeometry(0.035), x + Math.cos(a + 0.2) * r * (0.97 - j * 0.03), yy - 0.1 - j * 0.12, z + Math.sin(a + 0.2) * r * (0.97 - j * 0.03), { color: C('#fdf6ee', 2.0), scale: [1, 1.6, 1] });
      }
    }
  };
  for (const z of [66.2, 74.4, 83.6, 91.8]) crystal(BC, z);
  // banquet rounds (eight at a table, white cloths, navy chairs), a coffee station, a low stage at the north end
  // Banquet chair: slim wood frame (front legs, rear legs rising into the back posts), padded navy seat, and a padded
  // back with a rounded top; the sitter faces ry. One extruded back shape is cloned for every chair.
  const backSh = new THREE.Shape(); backSh.moveTo(-0.19, 0); backSh.lineTo(0.19, 0); backSh.lineTo(0.19, 0.24); backSh.absarc(0, 0.24, 0.19, 0, Math.PI, false); backSh.lineTo(-0.19, 0);
  const backG = new THREE.ExtrudeGeometry(backSh, { depth: 0.05, bevelEnabled: false, curveSegments: 5 }); backG.translate(0, 0, -0.025);
  const NAVY = '#2a3f7e', FR = '#5a3a22';
  const banquetChair = (x, z, ry) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    ik.boxC('plastic', x, Y2 + 0.42, z, 0.44, 0.07, 0.43, { ry, color: NAVY, skip: 'b' });
    ik.boxC('wood', x, Y2 + 0.39, z, 0.45, 0.03, 0.44, { ry, color: FR, skip: 't' });
    for (const lx of [-0.2, 0.2]) {
      const [fx, fz] = L(lx, 0.19); ik.boxC('wood', fx, Y2, fz, 0.028, 0.39, 0.028, { ry, color: FR, skip: 'tb' });
      const [bx, bz] = L(lx, -0.2); ik.boxC('wood', bx, Y2, bz, 0.028, 0.93, 0.028, { ry, color: FR, skip: 'b' });
    }
    const [kx, kz] = L(0, -0.205);
    ik.geo('plastic', backG.clone(), kx, Y2 + 0.5, kz, { ry, color: NAVY });
  };
  const clothGs = [];
  for (const x of [-30.2, -34.6, -39.0]) for (const z of [65.6, 69.8, 74.0, 84.0, 88.0, 92.0]) {
    const side = new THREE.CylinderGeometry(0.78, 0.84, 0.76, 24, 1, true); side.translate(x, Y2 + 0.38, z);
    const top = new THREE.CircleGeometry(0.78, 24); top.rotateX(-Math.PI / 2); top.translate(x, Y2 + 0.76, z);
    clothGs.push(side, top);
    ik.cyl('plastic', x, Y2 + 0.76, z, 0.06, 0.045, 0.24, { color: '#f4f1ea', seg: 8, open: true });
    ik.geo('fabric', new THREE.SphereGeometry(0.11, 7, 5), x, Y2 + 1.04, z, { color: '#c0475a' });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; banquetChair(x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4, Math.atan2(-Math.cos(a), -Math.sin(a))); }
    ik.solidCircle(x, z, 1.65, Y2, Y2 + 0.95);
  }
  backG.dispose();
  // The cloths are one mesh with their own material. The post pass's screen-space AO (postfx.js: 1.4 m radius, no depth
  // range check) turned the lower half of every cloth black: the ring of chairs and the floor sit well inside its
  // radius. That pass weights the AO and its tone map by the scene alpha (alpha 0 marks the sky), so the cloth writes
  // alpha 0.3, which keeps a soft contact shade, and applies the same ACES curve itself so it still matches the room.
  // (Low quality has no post pass; the canvas has no alpha, so there it renders as ordinary ACES-mapped cloth.)
  const clothM = new THREE.MeshStandardMaterial({ color: '#fbf9f4', roughness: 0.92, toneMapped: false, opacity: 0.3,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor });
  clothM.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
    {
      const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      vec3 v = I * (gl_FragColor.rgb * (0.95 / 0.6));
      v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
      gl_FragColor.rgb = clamp(O * v, 0.0, 1.0);
    }`);
  };
  const cloth = new THREE.Mesh(mergeGeometries(clothGs), clothM);
  for (const g of clothGs) g.dispose();
  cloth.name = 'interior:cloth'; cloth.castShadow = true; cloth.receiveShadow = true; cloth.position.x = DX; ik.root.add(cloth);   // (drawn in frame O)
  // warm uplight washes at the pilaster bases (as on the event photo): a brass can and a fading glow up the face
  for (const z of PZ2) for (const [x, s] of [[BX0, 1], [BX1, -1]]) {
    if (s < 0 && z > 76 && z < 82) continue;
    ik.box('metal', x + s * 0.24, Y2, z - 0.09, x + s * 0.38, Y2 + 0.1, z + 0.09, { color: '#b8913f' });
    for (const [ya, yb, k] of [[Y2 + 0.35, Y2 + 1.1, 0.34], [Y2 + 1.1, Y2 + 2.0, 0.22], [Y2 + 2.0, Y2 + 3.0, 0.12]]) {
      const fx = x + s * 0.165;
      if (s > 0) ik.quad('glow', [fx, ya, z + 0.3], [fx, ya, z - 0.3], [fx, yb, z - 0.3], [fx, yb, z + 0.3], C('#ffc890', k));
      else ik.quad('glow', [fx, ya, z - 0.3], [fx, ya, z + 0.3], [fx, yb, z + 0.3], [fx, yb, z - 0.3], C('#ffc890', k));
    }
  }
  ik.box('paint', BC - 1.6, Y2, 62.6, BC + 1.6, Y2 + 0.76, 63.35, { color: '#f7f5f0', collide: true });
  for (const dx of [-1.0, 0, 1.0]) { ik.cyl('chrome', BC + dx, Y2 + 0.76, 63.0, 0.14, 0.16, 0.45, { color: '#cfd3d6', seg: 12 }); ik.cyl('chrome', BC + dx, Y2 + 1.21, 63.0, 0.06, 0.1, 0.06, { color: '#cfd3d6', seg: 10 }); }
  for (let i = 0; i < 8; i++) ik.cyl('plastic', BC - 1.4 + (i % 4) * 0.12, Y2 + 0.76 + Math.floor(i / 4) * 0.09, 62.8, 0.04, 0.035, 0.09, { color: '#f4f1ea', seg: 8 });
  ik.box('oak', -37.6, Y2, 94.4, -31.6, Y2 + 0.4, BZ1, { color: '#8a5a34' });
  ik.floorZone([[-37.6, 94.4], [-31.6, 94.4], [-31.6, BZ1], [-37.6, BZ1]], Y2 + 0.4);
  ik.box('wood', -35.0, Y2 + 0.4, 95.4, -34.2, Y2 + 1.55, 95.9, { color: WOOD, collide: [Y2 + 0.4, Y2 + 1.55] });
  ik.light(BC, 8.8, 79.0, { color: '#ffe6c4', k: 24, dist: 32 });
  ik.spot('union-ballroom', BX1 - 1.6, 78.9, 'Take in the Ballroom', (g) => {
    g.hud.toast('Illini Union Ballroom', 'Room 200: 112 by 52 feet of polished wood floor, about 5,800 square feet, under crystal chandeliers and crimson drapes. Set in rounds it seats 216 for dinner, 430 in rows; on LateNighter nights it turns into laser tag and neon putt-putt.', 7500);
  }, { y: Y2, r: 1.8 });
  ik.npc(-32.5, 64.0, { y: Y2, ry: 0, pose: 'walk', path: [[-32.4, 64.2], [-32.4, 93.4], [-36.8, 93.4], [-36.8, 64.2]], speed: 0.9, seed: 2000 });
  ik.npc(BC, 62.15, { y: Y2, ry: 0, pose: 'serve', seed: 5200, name: 'Event staff', look: { top: 1 }, say: ['Setting up for a banquet tonight. Rounds of eight; set like this the room takes 216.', 'The floor under all this is wood. LateNighter turns this room into laser tag and neon putt-putt.', 'Dusting those chandeliers takes a lift and most of a morning.'] });

  // ===================================================================================================== THINGS TO DO
  // Live parts (balls, pins, meters, screens) are their own meshes on the interior's root, in the kit's local frame
  // (frame O + DX). Everything is played with walking and E: a spot's label changes with the state of its game.
  const root = ik0.root, mgr = ctx && ctx.interiors;
  const dyn = (me, x, y, z) => { me.position.set(x + DX, y, z); root.add(me); return me; };
  const glowM = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: C(c, k) });
  const stdM = (c, rough = 0.35) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: rough });
  const award = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* no points yet */ } };
  const snd = (g, f, ...a) => { try { const A = g.activities && g.activities.audio; if (A && A[f]) A[f](...a); } catch { /* silent */ } };
  // a soft struck-string note (the lounge piano, the arcade)
  const tone = (g, f, dur = 1.3, gain = 0.2, type = 'triangle') => {
    try {
      const A = g.activities && g.activities.audio, c = A && A.ensure && A.ensure(); if (!c || !A.master) return;
      const t = c.currentTime, out = c.createGain();
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(gain, t + 0.008); out.gain.exponentialRampToValueAtTime(0.0001, t + dur); out.connect(A.master);
      for (const [k, a] of [[1, 1], [2, 0.3], [3, 0.1]]) { const o = c.createOscillator(); o.type = k === 1 ? type : 'sine'; o.frequency.value = f * k; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(out); o.start(t); o.stop(t + dur + 0.05); }
    } catch { /* silent */ }
  };
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const F = (k) => (mgr ? mgr.flags[k] : flags[k]);
  const setF = (k, v = true) => { if (mgr) mgr.setFlag(k, v); else flags[k] = v; };
  let SW = null, SM = {};
  const spotOf = (it, id) => { if (!it || !it.spotsW) return null; if (SW !== it.spotsW) { SW = it.spotsW; SM = {}; } return SM[id] || (SM[id] = SW.find(s => s.id === id)); };
  const label = (it, id, s) => { const sp = spotOf(it, id); if (sp && sp.label !== s) sp.label = s; };
  // a screen you can redraw (a canvas on a plane facing ry)
  const liveScreen = (x, y, z, w, h, ry, cw, ch, k = 1.3) => {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const me = dyn(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: C('#ffffff', k) })), x, y, z); me.rotation.y = ry;
    return { g: cv.getContext('2d'), W: cw, H: ch, tex, me };
  };
  // the player in frame O, once a frame (the games only run near the player)
  const PL = { x: 0, y: 0, z: 0 }, vPL = new THREE.Vector3();
  ik.onUpdate((dt, t, g, it) => { if (!g || !it || !it.root) return; vPL.copy(g.player.pos); it.root.worldToLocal(vPL); PL.x = vPL.x - DX; PL.y = vPL.y; PL.z = vPL.z; });
  const near = (x, z, r) => Math.abs(PL.x - x) < r && Math.abs(PL.z - z) < r;
  // The camera below ground. The game's camera never goes under y = 0.3 (outdoors that is the ground), which left it
  // above the ceiling everywhere on the lower level. The rig has already run when the updaters do, so below ground
  // the camera is placed again here, against this interior's own collision (as in cif.js).
  {
    let camD = null;
    ik.onUpdate((dt, t, g, it) => {
      const rig = g && g.rig; if (!rig || !rig.cam || !rig.headS || !it || !it.coll || g.player.pos.y > -0.6 || (rig.ext && rig.ext.override)) { camD = null; return; }
      const pitch = Math.min(1.35, (rig.pitch || 0) + (rig.pitchBias || 0)), yaw = rig.yaw, head = rig.headS, sh = rig.shS || 0;
      const rx = Math.cos(yaw), rz = Math.sin(yaw), fx = Math.sin(yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
      const want = Math.min(rig.targetDist || 3.2, rig.maxDist || 3.6); let d = want;
      for (let q = 0.6; q <= want; q += 0.15) if (it.coll.inside(head.x + rx * sh - fx * q, head.z + rz * sh - fz * q, head.y - fy * q)) { d = Math.max(0.8, q - 0.4); break; }
      camD = camD === null ? Math.min(d, Math.max(0.8, rig.cur || d)) : camD + (d - camD) * Math.min(1, dt * (d < camD ? 18 : 3));
      rig.cam.position.set(head.x + rx * sh - fx * camD, head.y - fy * camD, head.z + rz * sh - fz * camD);
      rig.cam.lookAt(head.x + rx * sh + fx * 10, head.y - Math.sin(pitch) * 10, head.z + rz * sh + fz * 10);
    });
  }
  // two discs meet (balls and pins seen from above): push apart, exchange momentum. Returns the closing speed.
  const bump = (a, b, e) => {
    const dx = b.x - a.x, dz = b.z - a.z, rr = a.r + b.r, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr || d2 < 1e-9) return 0;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    const ov = rr - d, wa = b.m / (a.m + b.m), wb = a.m / (a.m + b.m);
    a.x -= nx * ov * wa; a.z -= nz * ov * wa; b.x += nx * ov * wb; b.z += nz * ov * wb;
    if (vn <= 0) return 1e-6;
    const j = (1 + e) * vn / (1 / a.m + 1 / b.m);
    a.vx -= j / a.m * nx; a.vz -= j / a.m * nz; b.vx += j / b.m * nx; b.vz += j / b.m * nz;
    return vn;
  };
  const FUN = ik0.fun = {};   // (handles for tests)

  // ---- BOWLING, lane 13: "Quick Five". E: start, lock the aim (the arrow slides across the foul line), lock the power
  // (the strip grows down the lane), and the ball rolls. Five frames; a strike scores 20, a spare 15, otherwise the pins.
  {
    const lx = laneX[BOWL_LANE], rx = lx + LW / 2 + GW + RW / 2;
    const pinGeo = new THREE.LatheGeometry(PIN, 9), pinMat = stdM('#f6f3ec', 0.35);
    const pins = [];
    for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) {
      const hx = lx + (k - r / 2) * 0.305, hz = PZ + 0.8 - r * 0.264;
      const me = dyn(new THREE.Mesh(pinGeo, pinMat), hx, YB + 0.03, hz); me.castShadow = true;
      pins.push({ me, hx, hz, x: hx, z: hz, vx: 0, vz: 0, r: 0.06, m: 1, down: false, gone: false, tilt: 0, fx: 0, fz: -1 });
    }
    const REST = [rx, YB + 1.02, FZ + 1.2];
    const ball = { me: dyn(new THREE.Mesh(new THREE.SphereGeometry(0.108, 18, 12), stdM('#ff5f05', 0.18)), ...REST), x: lx, z: FZ, vx: 0, vz: 0, r: 0.108, m: 4.5, live: false, gut: 0, spin: 0 };
    ball.me.castShadow = true;
    const arrow = dyn(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), glowM('#ffd23f', 2.4)), lx, YB + 0.09, FZ - 0.55); arrow.rotation.x = -Math.PI / 2; arrow.visible = false;
    const bar = dyn(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1), glowM('#3fd0ff', 1.8)), lx, YB + 0.045, FZ - 1); bar.visible = false;
    const board = liveScreen(lx, YB + 2.5, FZ - 7.0, 2.2, 1.1, 0, 256, 128, 1.25);
    const B = FUN.bowl = { st: 'idle', t: 0, aim: 0, pw: 0, frame: 0, ballNo: 0, first: 0, marks: [], total: 0, crash: false, pins, ball };
    const drawBoard = () => {
      const g = board.g, W = board.W, H = board.H;
      g.fillStyle = '#0b1f4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff5f05'; g.fillRect(0, 0, W, 24);
      g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 15px system-ui, sans-serif'; g.fillText('LANE 13 · QUICK FIVE', 8, 13);
      for (let i = 0; i < 5; i++) {
        const x = 8 + i * 48;
        g.fillStyle = i === B.frame && B.st !== 'over' ? '#2a55b8' : '#18397c'; g.fillRect(x, 32, 44, 44);
        g.fillStyle = '#9fb6e8'; g.font = '700 10px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(String(i + 1), x + 3, 39);
        g.fillStyle = '#f1d16a'; g.font = '800 20px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(B.marks[i] || '', x + 22, 58);
      }
      g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = '800 24px system-ui, sans-serif'; g.fillText(`SCORE ${B.total}`, 8, 104);
      g.textAlign = 'right'; g.fillStyle = '#9fb6e8'; g.font = '700 14px system-ui, sans-serif'; g.fillText(`BEST ${F('union:bowlBest') || 0}`, W - 8, 106);
      board.tex.needsUpdate = true;
    };
    ik.box('plastic', lx - 1.16, YB + 1.9, FZ - 7.08, lx + 1.16, YB + 3.1, FZ - 7.01, { color: '#121214' });
    for (const s of [-1, 1]) ik.tube('metal', [lx + s * 0.9, YB + 3.1, FZ - 7.05], [lx + s * 0.9, YBC, FZ - 7.05], 0.02);
    ik.text('OPEN LANE 13 · QUICK FIVE · PRESS E', lx + 0.5, YBC - 1.1, AZ - 0.2, { w: 1.9, h: 0.18, bg: '#ff5f05', fg: '#ffffff', glow: 1.5, size: 0.6 });
    drawBoard();
    const place = (p) => { p.me.position.set(p.x + DX, YB + 0.03 + 0.055 * p.tilt, p.z); };
    const rack = (all) => {
      for (const p of pins) {
        if (all || !p.down) { p.x = p.hx; p.z = p.hz; p.vx = p.vz = 0; p.down = false; p.gone = false; p.tilt = 0; p.r = 0.06; p.me.visible = true; p.me.quaternion.identity(); place(p); }
        else { p.gone = true; p.me.visible = false; }
      }
    };
    const knock = (p, vx, vz) => { if (p.down) return; p.down = true; const L = Math.hypot(vx, vz) || 1; p.fx = vx / L; p.fz = vz / L; };
    const AX = new THREE.Vector3();
    const stepLane = (h, g) => {
      if (ball.live) {
        ball.x += ball.vx * h; ball.z += ball.vz * h;
        if (!ball.gut && Math.abs(ball.x - lx) > LW / 2 - 0.01) { ball.gut = Math.sign(ball.x - lx); ball.vx = 0; ball.x = lx + ball.gut * (LW / 2 + GW / 2); }
        if (ball.z < PZ - 0.3) { ball.live = false; ball.me.visible = false; }
      }
      for (const p of pins) {
        if (p.gone) continue;
        if (ball.live && !ball.gut) { const v = bump(ball, p, 0.7); if (v > 0.05) { knock(p, p.vx, p.vz); if (!B.crash) { B.crash = true; snd(g, 'crunch'); snd(g, 'thud'); } } }
        if (!p.vx && !p.vz) continue;
        p.x += p.vx * h; p.z += p.vz * h; const f = Math.max(0, 1 - 1.2 * h); p.vx *= f; p.vz *= f;
        const lim = LW / 2 + GW - 0.07; if (Math.abs(p.x - lx) > lim) { p.x = lx + Math.sign(p.x - lx) * lim; p.vx *= -0.55; }
        if (p.z < PZ - 0.04) { p.gone = true; p.down = true; p.me.visible = false; }
        if (Math.abs(p.vx) + Math.abs(p.vz) < 0.02) p.vx = p.vz = 0;
      }
      for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
        const a = pins[i], b = pins[j]; if (a.gone || b.gone || (!a.vx && !a.vz && !b.vx && !b.vz)) continue;
        const v = bump(a, b, 0.8); if (v > 0.1) { knock(a, a.vx, a.vz); knock(b, b.vx, b.vz); }
      }
    };
    const frameDone = (g) => {
      B.frame++; B.ballNo = 0; B.st = 'reset'; B.t = 0;
      if (B.frame >= 5) {
        const best = F('union:bowlBest') || 0, t = B.total;
        if (t > best) setF('union:bowlBest', t);
        const first = !F('union:bowled'); if (first) setF('union:bowled');
        g.hud.toast('Quick Five: ' + t, t >= 100 ? 'A perfect hundred. Five strikes in a row. The desk is taking your picture for the wall.' : t >= 70 ? 'Sharp bowling. The league that meets here on Thursdays could use you.' : t >= 40 ? 'A solid game. ' + (t > best && best ? 'A new personal best!' : 'Pocket hits, just off the head pin, carry the most pins.') : 'The gutters were hungry today. Aim a little off centre and do not overthrow it.', 6500);
        award(g, first ? 10 : t > best ? 3 : 1, 'Rec Room bowling');
        if (t >= 70 && !F('union:bowl70')) { setF('union:bowl70'); award(g, 10, 'Quick Five, 70 or better'); }
        B.st = 'over';
      }
      drawBoard();
    };
    const settle = (g) => {
      const down = pins.filter(p => p.down).length;
      if (B.ballNo === 0) {
        if (down === 10) {
          B.marks[B.frame] = 'X'; B.total += 20; snd(g, 'success');
          g.hud.toast('STRIKE!', ['All ten. The pinsetter sounds almost impressed.', 'Ten down. Somebody on lane 12 says "okay, okay".', 'Strike. You try to look like you meant the last one too.'][B.frame % 3], 3600);
          if (!F('union:strike')) { setF('union:strike'); award(g, 10, 'First strike at the Rec Room'); }
          frameDone(g);
        } else {
          B.first = down; B.ballNo = 1; B.st = 'reset'; B.t = 0; B.marks[B.frame] = down ? String(down) : '-';
          if (!down) g.hud.toast('Gutter ball', ball.gut ? 'Straight into the channel. It happens to everyone in the Rec Room at least once.' : 'It slipped past everything. One more ball.', 3200);
          drawBoard();
        }
      } else {
        const second = down - B.first;
        if (down === 10) { B.marks[B.frame] = (B.first || '-') + ' /'; B.total += 15; snd(g, 'success'); g.hud.toast('Spare!', 'Cleaned up. Worth 15.', 2600); }
        else { B.marks[B.frame] = (B.first || '-') + ' ' + (second || '-'); B.total += down; g.hud.toast(`${down} down`, down >= 8 ? 'So close. One stubborn pin wobbles and stays.' : 'On the board.', 2400); }
        frameDone(g);
      }
    };
    ik.spot('union-bowl', lx, FZ + 1.5, 'Bowl on lane 13', (g) => {
      if (B.st === 'over') { B.frame = 0; B.total = 0; B.marks = []; B.ballNo = 0; rack(true); drawBoard(); B.st = 'idle'; }
      if (B.st === 'idle') {
        if (!F('union:bowlTip')) { setF('union:bowlTip'); g.hud.toast('Quick Five', 'Five frames. Press E to lock your aim as the arrow slides, then E again to set the power. Strike 20, spare 15.', 6000); }
        B.st = 'aim'; B.t = 0; ball.me.visible = true; ball.gut = 0; ball.live = false;
      } else if (B.st === 'aim') { B.st = 'power'; B.t = 0; snd(g, 'tick'); }
      else if (B.st === 'power') {
        const sp = 5.5 + 6.5 * B.pw;
        ball.x = lx + B.aim; ball.z = FZ - 0.15; ball.vz = -sp; ball.vx = (B.pw > 0.9 ? (Math.random() - 0.5) * 1.0 : (Math.random() - 0.5) * 0.08) - B.aim * 0.1;
        ball.live = true; ball.gut = 0; B.crash = false; B.st = 'roll'; B.t = 0; snd(g, 'thud');
      }
    }, { y: YB, r: 1.5 });
    ik.onUpdate((dt, t, g, it) => {
      if (B.st === 'idle' || B.st === 'over') { if (!near(lx, FZ, 14)) return; label(it, 'union-bowl', B.st === 'over' ? 'Bowl another Quick Five' : B.ballNo ? 'Bowl your second ball' : `Bowl on lane 13 (frame ${B.frame + 1} of 5)`); return; }
      B.t += dt;
      if (B.st === 'aim') {
        B.aim = Math.sin(B.t * 2.3) * 0.47; arrow.position.x = lx + B.aim + DX; ball.me.position.set(lx + B.aim + DX, YB + 0.14, FZ + 0.1);
        label(it, 'union-bowl', 'Lock your aim');
        if (B.t > 12 && !near(lx, FZ + 1.5, 3)) { B.st = 'idle'; ball.me.position.set(REST[0] + DX, REST[1], REST[2]); }
      } else if (B.st === 'power') {
        B.pw = 0.5 - 0.5 * Math.cos(B.t * 3.3); const L = 0.5 + B.pw * 6.0;
        bar.scale.z = L; bar.position.z = FZ - 0.9 - L / 2; bar.material.color.setRGB(0.4 + 2.4 * B.pw, 1.6 - 0.9 * B.pw, 1.9 - 1.8 * B.pw);
        label(it, 'union-bowl', B.pw > 0.9 ? 'Throw! (wild)' : 'Throw!');
      } else if (B.st === 'roll' || B.st === 'settle') {
        const n = Math.min(16, Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vz) * dt / 0.03))), h = Math.min(dt, 0.05) / n;
        for (let i = 0; i < n; i++) stepLane(h, g);
        if (ball.live) { ball.me.position.set(ball.x + DX, YB + (ball.gut ? 0.1 : 0.14), ball.z); ball.spin += dt * Math.abs(ball.vz) / 0.108; ball.me.rotation.x = -ball.spin; }
        for (const p of pins) {
          if (p.gone) continue;
          if (p.down && p.tilt < 1) { p.tilt = Math.min(1, p.tilt + dt * 5); p.r = 0.06 + 0.06 * p.tilt; p.me.quaternion.setFromAxisAngle(AX.set(p.fz, 0, -p.fx).normalize(), p.tilt * Math.PI / 2); }
          place(p);
        }
        if (B.st === 'roll' && !ball.live) { B.st = 'settle'; B.t = 0; }
        if (B.st === 'settle' && B.t > 1.5) settle(g);
        label(it, 'union-bowl', 'Watch it roll…');
      } else if (B.st === 'reset') {
        label(it, 'union-bowl', 'The pinsetter resets…');
        if (B.t > 1.3) { rack(B.ballNo === 0); ball.me.visible = true; ball.me.position.set(REST[0] + DX, REST[1], REST[2]); B.st = 'idle'; }
      }
      arrow.visible = B.st === 'aim' || B.st === 'power'; bar.visible = B.st === 'power';
    });
  }

  // ---- BILLIARDS, the table by the Rec Room desk: E to line up (the cue line sweeps), E to shoot. The line turns green
  // when it is on a ball-to-pocket line; balls roll, kiss off cushions and drop.
  {
    const [TX, TZ] = POOL_T, BR = 0.03, BY = YB + 0.782 + BR, HW = 0.655 - BR, HD = 1.255 - BR;
    const POCK = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => [TX + a * 0.655, TZ + b * 1.255]);
    for (const [px, pz] of POCK) ik.cyl('matte', px, YB + 0.781, pz, 0.075, 0.075, 0.004, { color: '#070708', seg: 10 });
    const sph = new THREE.SphereGeometry(BR, 14, 10);
    const mk = (c, dx, dz) => ({ me: dyn(new THREE.Mesh(sph, stdM(c, 0.2)), TX + dx, BY, TZ + dz), hx: TX + dx, hz: TZ + dz, x: TX + dx, z: TZ + dz, vx: 0, vz: 0, r: BR, m: 1, out: false });
    const cue = mk('#f6f3ea', 0, 0.8);
    const objs = [mk('#f1c40f', -0.4, -0.75), mk('#1f3fa8', 0.4, -0.75), mk('#c0392b', 0.05, -0.2), mk('#141414', -0.42, 0.12)];
    const all = [cue, ...objs];
    // the cue directions that send a ball straight at a pocket (ghost-ball aim), as angles from "straight down the table"
    const GOOD = [];
    for (const o of objs) for (const [px, pz] of POCK) {
      const L = Math.hypot(px - o.x, pz - o.z), ux = (px - o.x) / L, uz = (pz - o.z) / L, gx = o.x - ux * 2 * BR, gz = o.z - uz * 2 * BR;
      const D = Math.hypot(gx - cue.x, gz - cue.z), cx = (gx - cue.x) / D, cz = (gz - cue.z) / D;
      if (cx * ux + cz * uz > 0.74 && cz < 0) GOOD.push(Math.atan2(cx, -cz));
    }
    const line = dyn(new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 1).translate(0, 0, -0.56), glowM('#ffffff', 1.8)), TX, BY - 0.02, TZ + 0.8); line.visible = false;
    const stick = dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.013, 1.1, 6).rotateX(-Math.PI / 2).translate(0, 0.02, 0.63), stdM('#c9a46a', 0.5)), TX, BY, TZ + 0.8); stick.visible = false;
    const Q = FUN.pool = { st: 'idle', t: 0, a: 0, on: false, GOOD, all, shots: 0 };
    const rerack = () => { for (const b of all) { b.x = b.hx; b.z = b.hz; b.vx = b.vz = 0; b.out = false; b.me.visible = true; b.me.position.set(b.x + DX, BY, b.z); } };
    const MISS = ['Nothing drops. You chalk the cue like that was the plan.', 'It rattles in the jaws of the pocket and stays up.', 'A fine safety shot, if anyone asks.', 'The balls scatter politely and stop.'];
    ik.spot('union-pool', TX, TZ + 1.95, 'Line up a pool shot', (g) => {
      if (Q.st === 'idle') { Q.st = 'aim'; Q.t = 0; if (!F('union:poolTip')) { setF('union:poolTip'); g.hud.toast('Billiards', 'The cue line sweeps across the table. Press E to shoot; when the line glows green it is dead on a pocket.', 5500); } }
      else if (Q.st === 'aim') {
        let a = Q.a; for (const gd of GOOD) if (Math.abs(gd - a) < 0.05) a = gd;
        cue.vx = Math.sin(a) * 2.9; cue.vz = -Math.cos(a) * 2.9; Q.st = 'roll'; Q.t = 0; Q.shots++; snd(g, 'tick'); tone(g, 1400, 0.08, 0.12, 'square');
      }
    }, { y: YB, r: 1.3 });
    ik.onUpdate((dt, t, g, it) => {
      if (Q.st === 'idle') return;
      Q.t += dt;
      if (Q.st === 'aim') {
        Q.a = Math.sin(Q.t * 1.05) * 0.62; Q.on = GOOD.some(gd => Math.abs(gd - Q.a) < 0.05);
        line.rotation.y = -Q.a; stick.rotation.y = -Q.a; line.material.color.copy(Q.on ? C('#4dff7a', 2.4) : C('#ffffff', 1.5));
        label(it, 'union-pool', Q.on ? 'Shoot! (lined up)' : 'Shoot');
        if (Q.t > 20 && !near(TX, TZ, 4)) Q.st = 'idle';
      } else if (Q.st === 'roll') {
        const h = Math.min(dt, 0.05) / 10; let moving = false;
        for (let k = 0; k < 10; k++) {
          for (const b of all) {
            if (b.out) continue; const v = Math.hypot(b.vx, b.vz); if (v < 1e-4) continue;
            const nv = Math.max(0, v - 0.42 * h); b.vx *= nv / v; b.vz *= nv / v; b.x += b.vx * h; b.z += b.vz * h;
            for (const [px, pz] of POCK) if (Math.hypot(b.x - px, b.z - pz) < 0.105) { b.out = true; b.vx = b.vz = 0; b.me.visible = false; snd(g, 'thud'); }
            if (b.out) continue;
            if (Math.abs(b.x - TX) > HW) { b.x = TX + Math.sign(b.x - TX) * HW; b.vx *= -0.8; }
            if (Math.abs(b.z - TZ) > HD) { b.z = TZ + Math.sign(b.z - TZ) * HD; b.vz *= -0.8; }
          }
          for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (!all[i].out && !all[j].out) { if (bump(all[i], all[j], 0.95) > 0.3 && k === 0) snd(g, 'tick'); }
        }
        for (const b of all) { if (!b.out) { b.me.position.set(b.x + DX, BY, b.z); if (Math.hypot(b.vx, b.vz) > 0.03) moving = true; } }
        if (!moving || Q.t > 7) {
          const sunk = objs.filter(o => o.out).length;
          if (cue.out) g.hud.toast('Scratch!', sunk ? `${sunk} down, and the cue ball follows it in. The Rec Room desk pretends not to see.` : 'The cue ball drops in the pocket. The Rec Room desk pretends not to see.', 3600);
          else if (sunk >= 2) { g.hud.toast('Two in one shot!', 'Somebody at the next table stops mid-sentence.', 3800); snd(g, 'success'); }
          else if (sunk === 1) { g.hud.toast('Pocketed!', ['Clean. It never touched the sides.', 'In it goes. You nod like it was never in doubt.', 'Dropped. Winner stays on.'][Q.shots % 3], 3000); snd(g, 'success'); }
          else g.hud.toast('No luck', MISS[Q.shots % MISS.length], 2600);
          if (sunk && !cue.out) {
            const n = (F('union:pool') || 0) + sunk; setF('union:pool', n);
            award(g, n === sunk ? 10 : sunk >= 2 ? 4 : 1, 'Rec Room billiards');
          }
          Q.st = 'reset'; Q.t = 0;
        }
        label(it, 'union-pool', 'Watch the table…');
      } else if (Q.st === 'reset' && Q.t > 1.6) { rerack(); Q.st = 'idle'; label(it, 'union-pool', 'Line up a pool shot'); }
      line.visible = stick.visible = Q.st === 'aim';
    });
  }

  // ---- ARCADE: "Kernel Panic", an original one-button cabinet. A kernel bounces across the screen: press E while it
  // is over the pot and it pops. Each pop it gets faster and the pot narrower; one miss and the kernel panics.
  {
    const AX0 = 12.2;
    ik.text('KERNEL PANIC', AX0, YB + 1.81, 0.94, { w: 0.7, h: 0.12, bg: '#1a1030', fg: '#ffd23f', glow: 1.7, size: 0.72 });
    const scr = liveScreen(AX0, YB + 1.425, 0.966, 0.6, 0.45, 0, 160, 120, 1.35);
    // the same picture on a big screen over the cabinet, so you can see it past your own head
    ik.box('plastic', AX0 - 0.66, YB + 2.12, 0.02, AX0 + 0.66, YB + 3.12, 0.19, { color: '#121214' });
    { const big = dyn(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), scr.me.material), AX0, YB + 2.62, 0.2); big.name = 'arcade-big'; }
    const K = FUN.arcade = { st: 'attract', t: 0, x: 0.1, dir: 1, score: 0, flash: 0, last: 0 };
    const draw = () => {
      const g = scr.g, W = scr.W, H = scr.H, w = Math.max(0.12, 0.34 - 0.025 * K.score);
      g.fillStyle = K.st === 'over' ? '#3a0d14' : '#140c2b'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#2b1d55'; for (let i = 0; i < 8; i++) g.fillRect(i * 20 + (K.t * 12 % 20), 96, 10, 3);
      // the pot
      g.fillStyle = K.flash > 0 ? '#ffffff' : '#ff5f05'; g.fillRect(W * (0.5 - w / 2), 84, W * w, 12); g.fillStyle = '#7a2d02'; g.fillRect(W * (0.5 - w / 2) + 3, 90, W * w - 6, 6);
      // the kernel (or popcorn after a pop)
      const kx = K.x * W, ky = 60 - Math.abs(Math.sin(K.t * 7)) * 22;
      if (K.flash > 0) { g.fillStyle = '#fff8e0'; for (const [dx, dy] of [[0, 0], [-5, 3], [5, 3], [0, -5]]) { g.beginPath(); g.arc(W / 2 + dx, 70 + dy - (0.3 - K.flash) * 60, 5, 0, 7); g.fill(); } }
      else { g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(kx, ky, 5, 6.5, 0, 0, 7); g.fill(); g.fillStyle = '#fff3b0'; g.fillRect(kx - 2, ky - 4, 2, 3); }
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffd23f'; g.font = '800 12px system-ui, sans-serif'; g.fillText('POPS ' + K.score, 6, 10);
      g.textAlign = 'right'; g.fillStyle = '#9d8cff'; g.fillText('HI ' + (F('union:arcadeHi') || 0), W - 6, 10);
      g.textAlign = 'center';
      if (K.st === 'attract') { g.fillStyle = '#ffffff'; g.font = '800 15px system-ui, sans-serif'; g.fillText('KERNEL PANIC', W / 2, 30); if (K.t % 1 < 0.6) { g.font = '700 10px system-ui, sans-serif'; g.fillText('PRESS E OVER THE POT', W / 2, 110); } }
      else if (K.st === 'over') { g.fillStyle = '#ff6b6b'; g.font = '900 17px system-ui, sans-serif'; g.fillText('KERNEL PANIC!', W / 2, 30); g.fillStyle = '#ffffff'; g.font = '700 10px system-ui, sans-serif'; g.fillText('E: PLAY AGAIN', W / 2, 110); }
      scr.tex.needsUpdate = true;
    };
    ik.spot('union-arcade', AX0, 1.75, 'Play Kernel Panic', (g) => {
      if (K.st !== 'play') { K.st = 'play'; K.score = 0; K.x = 0.08; K.dir = 1; K.t = 0; tone(g, 660, 0.15, 0.12, 'square'); if (!F('union:arcade')) { setF('union:arcade'); award(g, 5, 'First quarter is on the house'); } return; }
      const w = Math.max(0.12, 0.34 - 0.025 * K.score);
      if (Math.abs(K.x - 0.5) <= w / 2 + 0.015) { K.score++; K.flash = 0.3; tone(g, 520 + K.score * 45, 0.12, 0.13, 'square'); }
      else {
        K.st = 'over'; K.t = 0; tone(g, 150, 0.5, 0.16, 'sawtooth');
        const hi = F('union:arcadeHi') || 0; if (K.score > hi) setF('union:arcadeHi', K.score);
        g.hud.toast('Kernel Panic', K.score > hi && K.score > 0 ? `${K.score} pops: a new high score on this cabinet. Initials: ILL.` : K.score ? `${K.score} pops before the kernel panicked. High score: ${Math.max(hi, K.score)}.` : 'The kernel panicked at once. Wait until it is over the pot.', 3600);
        if (K.score >= 5 && !F('union:arcade5')) { setF('union:arcade5'); award(g, 10, 'Kernel Panic: 5 pops'); }
        if (K.score >= 10 && !F('union:arcade10')) { setF('union:arcade10'); award(g, 10, 'Kernel Panic: 10 pops'); }
      }
    }, { y: YB, r: 1.15 });
    ik.onUpdate((dt, t, g, it) => {
      if (PL.y > -2 || !near(AX0, 2, 9)) return;
      K.t += dt; K.flash = Math.max(0, K.flash - dt);
      const v = K.st === 'play' ? 0.8 + 0.17 * K.score : 0.45;
      if (K.st !== 'over' && K.flash <= 0) { K.x += K.dir * v * dt; if (K.x > 0.95) { K.x = 0.95; K.dir = -1; } else if (K.x < 0.05) { K.x = 0.05; K.dir = 1; } }
      if (K.st === 'over' && K.t > 6) { K.st = 'attract'; K.score = 0; }
      label(it, 'union-arcade', K.st === 'play' ? 'Pop!' : 'Play Kernel Panic');
      draw();
    });
    draw();
  }

  // ---- AIR HOCKEY: the house mallet guards the far goal. E fires the puck: score when the mallet is out of the way.
  {
    const HX = 14.4, HZ = 3.6, HY = YB + 0.82;
    const puck = dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 14), glowM('#ff3b3b', 1.5)), HX, HY, HZ + 0.8);
    const mal = dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.05, 14), stdM('#13294b', 0.4)), HX, HY + 0.02, HZ - 0.85);
    const mine = dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.05, 14), stdM('#ff5f05', 0.4)), HX, HY + 0.02, HZ + 0.9);
    for (const s of [-1, 1]) ik.box('matte', HX - 0.17, YB + 0.8, HZ + s * 1.0 - 0.02, HX + 0.17, YB + 0.86, HZ + s * 1.0 + 0.02, { color: '#0b0b0c' });   // the goals
    const A = FUN.hockey = { st: 'idle', t: 0, mx: 0, pz: HZ + 0.8, goals: 0, saves: 0 };
    ik.spot('union-hockey', HX, HZ + 1.75, 'Fire the air hockey puck', (g) => {
      if (A.st !== 'idle') return;
      A.st = 'shot'; A.pz = HZ + 0.8; snd(g, 'tick'); tone(g, 900, 0.06, 0.12, 'square');
    }, { y: YB, r: 1.2 });
    ik.onUpdate((dt, t, g, it) => {
      if (PL.y > -2 || !near(HX, HZ, 10)) return;
      A.t += dt; A.mx = 0.24 * Math.sin(A.t * 2.7) + 0.13 * Math.sin(A.t * 4.9 + 1);
      mal.position.x = HX + A.mx + DX;
      if (A.st === 'shot') {
        A.pz -= 6.5 * dt;
        if (A.pz <= HZ - 0.8) {
          if (Math.abs(A.mx) < 0.125) { A.st = 'back'; A.saves++; snd(g, 'thud'); g.hud.toast('Saved!', ['The house mallet slides across and smacks it back.', 'Blocked. The table hums smugly.', 'Denied. Shoot when the blue mallet drifts off the goal.'][A.saves % 3], 2200); }
          else {
            A.st = 'goal'; A.t2 = 0; A.goals++; snd(g, 'success');
            g.hud.toast('GOAL!', `You: ${A.goals}   House: ${A.saves}. ${A.goals === 7 ? 'Seven. That is the game: you beat the table.' : 'The puck drops with a clack.'}`, 2400);
            if (!F('union:hockey')) { setF('union:hockey'); award(g, 8, 'Air hockey goal'); } else if (A.goals === 7) award(g, 5, 'Air hockey: first to seven');
          }
        }
      } else if (A.st === 'back') { A.pz += 5 * dt; if (A.pz >= HZ + 0.8) { A.pz = HZ + 0.8; A.st = 'idle'; } }
      else if (A.st === 'goal') { A.t2 += dt; if (A.t2 > 0.9) { A.pz = HZ + 0.8; A.st = 'idle'; } }
      puck.visible = A.st !== 'goal'; puck.position.z = A.pz; mine.position.z = HZ + 0.9 - (A.st === 'shot' ? 0.12 : 0);
    });
  }

  // ---- THE LOUNGE PIANO (South Lounge, north wall): each E plays the next note of a tune; finish it for applause.
  {
    const PX = 6.3, PZ0 = 9.07;
    ik.box('wood', PX - 0.76, 0, PZ0, PX + 0.76, 1.24, 9.6, { color: '#2a1810' });
    ik.box('wood', PX - 0.8, 1.24, PZ0 - 0.03, PX + 0.8, 1.28, 9.62, { color: '#3a2216' });
    ik.box('wood', PX - 0.76, 0.6, PZ0 - 0.3, PX + 0.76, 0.72, PZ0, { color: '#2a1810' });
    for (const s of [-1, 1]) ik.box('wood', PX + s * 0.7 - 0.05, 0, PZ0 - 0.28, PX + s * 0.7 + 0.05, 0.6, PZ0 - 0.18, { color: '#22130c' });
    ik.box('plastic', PX - 0.7, 0.72, PZ0 - 0.27, PX + 0.7, 0.735, PZ0 - 0.04, { color: '#f7f4ea' });
    for (let i = 0; i < 36; i++) { if ([2, 6].includes(i % 7)) continue; const kx = PX + 0.68 - (i + 1) * (1.36 / 36) ; ik.box('plastic', kx - 0.011, 0.735, PZ0 - 0.19, kx + 0.011, 0.75, PZ0 - 0.04, { color: '#111112' }); }
    ik.box('wood', PX - 0.4, 0.95, PZ0 - 0.04, PX + 0.4, 1.2, PZ0 - 0.02, { color: '#3a2216' });
    ik.text('', PX, 1.08, PZ0 - 0.045, { w: 0.5, h: 0.22, ry: Math.PI, bg: '#f6f1e2', draw: (g, W, H) => {
      g.strokeStyle = '#333'; g.lineWidth = 1.5; for (let s = 0; s < 2; s++) for (let l = 0; l < 5; l++) { const y = H * (0.16 + s * 0.45 + l * 0.06); g.beginPath(); g.moveTo(W * 0.04, y); g.lineTo(W * 0.96, y); g.stroke(); }
      g.fillStyle = '#111'; for (let i = 0; i < 26; i++) { const x = W * (0.08 + (i % 13) * 0.068), y = H * (0.2 + Math.floor(i / 13) * 0.45 + ((i * 7) % 5) * 0.05); g.beginPath(); g.ellipse(x, y, 5, 4, -0.4, 0, 7); g.fill(); g.fillRect(x + 4, y - 22, 1.5, 22); }
    } });
    ik.box('leather', PX - 0.5, 0.42, PZ0 - 1.0, PX + 0.5, 0.5, PZ0 - 0.62, { color: '#1c1210' });
    for (const [dx, dz] of [[-0.44, -0.96], [0.44, -0.96], [-0.44, -0.66], [0.44, -0.66]]) ik.boxC('wood', PX + dx, 0, PZ0 + dz, 0.05, 0.42, 0.05, { color: '#22130c' });
    ik.solidBox(PX - 0.8, PZ0 - 0.3, PX + 0.8, 9.65, 0, 1.3);
    lamp(PX + 0.5, 9.35, 1.28);
    ik.text('Play me! Public piano', PX, 1.85, 9.685, { w: 1.5, h: 0.3, ry: Math.PI, bg: '#f2eee4', fg: '#24344f', size: 0.5, weight: 600, font: 'Georgia, "Times New Roman", serif' });
    const TUNES = [
      { name: 'Ode to Joy', n: [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62], done: 'The last note hangs in the lounge. A student in a wing chair lowers her laptop and claps, twice, politely.' },
      { name: 'the Altgeld chimes', n: [68, 66, 64, 59, 64, 66, 68, 64, 68, 64, 66, 59, 59, 66, 68, 64], done: 'The quarter-hour tune the bell tower plays across the Quad. Someone by the fireplace checks their watch out of habit.' },
      { name: 'Twinkle, Twinkle', n: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60], done: 'A classic. A tour group in the hall applauds, and a parent films it.' },
    ];
    const note = dyn(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glowM('#ffd23f', 2.2)), PX, 1.4, PZ0 - 0.15); note.visible = false;
    const keyGlow = dyn(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.2), glowM('#ffb347', 2.4)), PX, 0.742, PZ0 - 0.15); keyGlow.visible = false;
    const Pn = FUN.piano = { tune: 0, i: 0, t: 9, last: 0 };
    ik.spot('union-piano', PX, PZ0 - 1.25, 'Play the lounge piano', (g) => {
      const T = TUNES[Pn.tune], m = T.n[Pn.i];
      tone(g, midi(m), 1.5, 0.22);
      const kx = PX + 0.6 - (m - 52) / 24 * 1.2;
      keyGlow.position.x = kx + DX; note.position.set(kx + DX, 1.35, PZ0 - 0.15); note.material.color.setHSL((m % 12) / 12, 0.9, 0.6).multiplyScalar(2.2); Pn.t = 0; Pn.last = 0;
      Pn.i++;
      if (Pn.i === 1 && !F('union:pianoTip')) { setF('union:pianoTip'); g.hud.toast('Lounge piano', `Keep pressing E: one note at a time, at your own tempo. This one is ${T.name}.`, 4200); }
      if (Pn.i >= T.n.length) {
        Pn.i = 0; g.hud.toast(T.name[0].toUpperCase() + T.name.slice(1), T.done, 5200);
        const k = 'union:tune' + Pn.tune; if (!F(k)) { setF(k); award(g, Pn.tune === 0 ? 10 : 6, 'Played ' + T.name); }
        Pn.tune = (Pn.tune + 1) % TUNES.length;
        setTimeout(() => { tone(g, midi(T.n[T.n.length - 1] - 12), 2.2, 0.12); }, 250);
      }
    }, { r: 1.25 });
    ik.onUpdate((dt, t, g, it) => {
      if (PL.y > 3 || PL.y < -1 || !near(PX, 8, 8)) return;
      if (Pn.i && (Pn.last += dt) > 25) Pn.i = 0;
      if (Pn.t < 3) { Pn.t += dt; note.visible = Pn.t < 1.1; keyGlow.visible = Pn.t < 0.3; if (note.visible) { note.position.y = 1.35 + Pn.t * 0.9; note.scale.setScalar(Math.max(0.05, 1 - Pn.t / 1.1)); } }
      label(it, 'union-piano', Pn.i ? `Play the next note (${Pn.i} of ${TUNES[Pn.tune].n.length})` : 'Play the lounge piano');
    });
  }

  // ---- OPEN MIC on the Courtyard Café stage. E at the foot of the stage puts you at the microphone; E tells the next
  // joke; then the spotlight pulses and the punchline lands best when the light is at its brightest.
  {
    const SX = 1.0, SZ0 = 46.0 + CS, SZ1 = 50.0 + CS, SY = 0.62;
    ik.floorZone([[-5.0, SZ0], [7.0, SZ0], [7.0, SZ1], [-5.0, SZ1]], SY);
    ik.floorZone(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 8; return [SX + 3.6 * Math.sin(a), SZ1 + 0.75 * 3.6 * Math.cos(a)]; }), SY);
    const MZ = 51.6 + CS;   // the mic stand, out on the apron
    // the recess walls: solid for someone on the stage, and for the camera
    ik.solidBox(-5.2, SZ0 - 0.25, 7.2, SZ0 + 0.02, SY - 0.1, HC); ik.solidBox(-5.25, SZ0, -5.0, SZ1, SY - 0.1, 4.2); ik.solidBox(7.0, SZ0, 7.25, SZ1, SY - 0.1, 4.2);
    ik.geo('metal', new THREE.SphereGeometry(0.035, 8, 6), SX, SY + 1.45, MZ, { color: '#2a2a2c' });
    ik.cyl('metal', SX, SY, MZ, 0.16, 0.18, 0.02, { color: '#1a1a1c', seg: 12 });
    ik.text('', -9.6, 1.5, 50.0 + CS + 0.12, { w: 0.9, h: 1.3, px: 384, bg: '#13294b', draw: (g, W, H) => {
      g.fillStyle = '#ff5f05'; g.fillRect(0, 0, W, H * 0.2); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${W * 0.16}px system-ui, sans-serif`; g.fillText('OPEN MIC', W / 2, H * 0.1);
      g.font = `700 ${W * 0.085}px system-ui, sans-serif`; g.fillText('Courtyard Café stage', W / 2, H * 0.3); g.fillText('Anyone. Any time.', W / 2, H * 0.4);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(W / 2, H * 0.6, W * 0.12, 0, 7); g.fill(); g.fillRect(W / 2 - W * 0.02, H * 0.6, W * 0.04, H * 0.2); g.fillRect(W * 0.34, H * 0.8, W * 0.32, H * 0.025);
      g.fillStyle = '#ffffff'; g.font = `600 ${W * 0.07}px system-ui, sans-serif`; g.fillText('Three jokes. Be brave.', W / 2, H * 0.92);
    } });
    const JOKES = [
      ['I asked my advisor for a schedule with no 8 a.m. classes.', 'She said, "So you want to graduate in six years."'],
      ['The squirrels on the Quad have no fear.', 'One looked at my sandwich, then at me, like I was the one who had to explain myself.'],
      ['I love the weather here.', 'This morning I wore a parka, shorts and sunscreen, and I was right all three times.'],
      ['My MP was due at 11:59 p.m.', 'I submitted it at 11:58 and sixty-one seconds.'],
      ['People keep telling me there is a Dairy Queen in the Altgeld basement.', 'I looked for an hour. All I found was a math grad student who also thought he was a myth.'],
      ['Central Illinois is flat.', 'My dog ran away three days ago. I can still see him.'],
      ['I told my roommate I was going to the Union to study.', 'We both knew I meant bowling.'],
      ['I tried a corn joke on my TA.', 'He said it was a-maize-ing, but that I should work on my kernel of an idea. I am all ears.'],
    ];
    const pool = dyn(new THREE.Mesh(new THREE.CircleGeometry(1.0, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C('#fff1c8', 1.4), transparent: true, opacity: 0.55, depthWrite: false })), SX, SY + 0.012, MZ - 0.4); pool.visible = false;
    const cone = dyn(new THREE.Mesh(new THREE.ConeGeometry(1.0, 3.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: C('#fff1c8', 1), transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), SX, SY + 1.65, MZ - 0.4); cone.visible = false;
    const M = FUN.mic = { st: 'off', t: 0, i: (F('union:micN') || 0) % JOKES.length, n: 0, pts: 0 };
    const upOnStage = (g, int) => {
      const it = int.inside && int.inside.it; if (!it) return;
      const [wx, wz] = it.T([SX + DX, MZ - 0.45]), P = g.player;
      P.pos.set(wx, SY, wz); P.vy = 0; P.speed = 0; it.coll.cur = SY;
      const f = Math.atan2(Math.sin(it.ry), -Math.cos(it.ry)); P.facing = f; g.rig.yaw = f;
    };
    ik.spot('union-mic', SX, SZ1 + 3.5, 'Step up to the open mic', (g, s, int) => {
      upOnStage(g, int); M.st = 'ready'; M.n = 0; M.pts = 0; M.t = 0;
      g.hud.toast('Open mic', 'The café turns to look. Three jokes: press E for the setup, then land the punchline when the spotlight is brightest.', 5600);
    }, { r: 1.3 });
    ik.spot('union-mic-set', SX, MZ - 0.3, 'Tell a joke', (g) => {
      if (M.st === 'off') { M.st = 'ready'; M.n = 0; M.pts = 0; }
      if (M.st === 'ready') { g.hud.toast('You, at the mic', JOKES[M.i][0], 5200); M.st = 'beat'; M.t = 0; return; }
      if (M.st === 'beat') {
        if (M.t < 0.7) return;
        const ph = (M.t % 1.7) / 1.7, q = 1 - Math.abs(ph - 0.5) * 2, p = q > 0.72 ? 3 : q > 0.4 ? 2 : 1;
        M.pts += p; M.n++;
        g.hud.toast(p === 3 ? 'Big laugh!' : p === 2 ? 'A good laugh' : 'A polite chuckle', JOKES[M.i][1] + (p === 3 ? '  The room cracks up.' : p === 2 ? '' : '  Somewhere a spoon clinks. Timing: wait for the light.'), 5200);
        snd(g, 'thud'); setTimeout(() => snd(g, 'thud'), 150); setTimeout(() => snd(g, 'crunch'), 320);
        M.i = (M.i + 1) % JOKES.length; setF('union:micN', M.i);
        M.st = M.n >= 3 ? 'bow' : 'ready'; M.t = 0; return;
      }
      if (M.st === 'bow') {
        const first = !F('union:mic');
        g.hud.toast('Thank you, Courtyard Café!', M.pts >= 8 ? `${M.pts} of 9 laugh points. The barista is wiping her eyes. You are the noon performer now.` : M.pts >= 5 ? `${M.pts} of 9 laugh points. Warm applause, and one whoop from the terrace.` : `${M.pts} of 9 laugh points. Scattered applause. Every comic bombs at the Union once.`, 6000);
        if (first) setF('union:mic'); award(g, first ? 12 : M.pts >= 8 ? 3 : 1, 'Open mic at the Courtyard Café');
        if (M.pts >= 8 && !F('union:micKill')) { setF('union:micKill'); award(g, 10, 'Killed at the open mic'); }
        snd(g, 'success'); M.st = 'ready'; M.n = 0; M.pts = 0;
      }
    }, { y: SY, r: 2.0 });
    ik.onUpdate((dt, t, g, it) => {
      if (M.st === 'off') return;
      M.t += dt;
      const on = PL.y > 0.4 && PL.y < 2 && near(SX, MZ, 4.5);
      if (!on && M.t > 1) { M.st = 'off'; pool.visible = cone.visible = false; return; }
      pool.visible = cone.visible = true;
      pool.position.set(PL.x + DX, SY + 0.012, PL.z); cone.position.set(PL.x + DX, SY + 1.65, PL.z);
      const q = M.st === 'beat' ? 1 - Math.abs(((M.t % 1.7) / 1.7) - 0.5) * 2 : 0.45;
      pool.material.opacity = 0.2 + 0.7 * q; pool.scale.setScalar(0.75 + 0.45 * q); cone.material.opacity = 0.04 + 0.1 * q;
      label(it, 'union-mic-set', M.st === 'beat' ? 'Deliver the punchline' : M.st === 'bow' ? 'Take a bow' : `Tell joke ${M.n + 1} of 3`);
    });
  }

  // ---- THE UNDERGROUND: order at the five counters. A tray comes up; each first order stamps your punch card.
  {
    const STALLS = [
      { n: "Brien's Bistro", x: -16.1, z: 37.0, tray: [-17.5, 36.2, 0], c: '#c98a3a', items: [['a grilled cheese and tomato soup', 'The official lunch of midterm week.'], ['a turkey club', 'Cut in triangles, which is how you know it is serious.'], ['the soup of the day', 'It is chili. In this building it is usually chili.']] },
      { n: "Mia Za's Express", x: -16.1, z: 42.2, tray: [-17.5, 41.4, 0], c: '#d9482b', items: [['a slice of pepperoni', 'Folded in half and gone before you find a table.'], ['a build-your-own Za', 'You said yes to every topping. The crust is doing its best.'], ['garlic bread', 'Your next lecture will know.']] },
      { n: 'Thai Fusion', x: -16.1, z: 47.4, tray: [-17.5, 46.6, 0], c: '#d6a21a', items: [['pad thai', '"How spicy?" You say medium. You are brave for a Midwesterner.'], ['drunken noodles', 'Wide noodles, basil, exactly the right amount of regret.'], ['green curry', 'Warm enough to get you across the Quad in January.']] },
      { n: 'Maize Mexican Grill', x: -10.9, z: 54.3, tray: [-12.4, 55.5, 0], c: '#6fae3c', items: [['al pastor tacos', 'Three of them, with the good salsa. They do not survive the walk to a table.'], ['a burrito', 'The size of a Foellinger seat cushion.'], ['a torta and horchata', 'The line was worth it. The line is always worth it.']] },
      { n: 'Moo of I', x: 5.25, z: 54.4, tray: [7.55, 55.35, 0], c: '#f2a7c3', items: [['a scoop of mint chip', 'In February. Nobody at this university has ever let weather stop ice cream.'], ['an orange and blue swirl', 'It tastes like school spirit and vanilla.'], ['a cookie sandwich', 'Finals week fuel. It counts as a meal if you believe.']] },
    ];
    const trays = STALLS.map((s) => {
      const gr = new THREE.Group();
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.32), stdM('#7a2d1c', 0.6)); gr.add(t);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.03, 16), stdM('#f4f1ea', 0.4)); d.position.y = 0.025; gr.add(d);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), stdM(s.c, 0.7)); f.scale.y = 0.6; f.position.y = 0.07; gr.add(f);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.11, 10), stdM('#f2f0e8', 0.5)); cup.position.set(0.15, 0.065, -0.08); gr.add(cup);
      dyn(gr, s.tray[0], YB + 1.07, s.tray[1]); gr.visible = false; return gr;
    });
    const O = FUN.food = { t: STALLS.map(() => 0), k: STALLS.map(() => 0) };
    STALLS.forEach((s, i) => ik.spot('union-eat-' + i, s.x, s.z, `Order at ${s.n}`, (g) => {
      const [dish, line] = s.items[O.k[i] % s.items.length]; O.k[i]++;
      trays[i].visible = true; O.t[i] = 9; snd(g, 'tick');
      let card = F('union:eat') || 0; const fresh = !(card & (1 << i));
      if (fresh) { card |= 1 << i; setF('union:eat', card); }
      const n = [0, 1, 2, 3, 4].filter(b => card & (1 << b)).length;
      g.hud.toast(s.n, `You order ${dish}. ${line}` + (fresh ? (n === 5 ? '  Punch card full: you have eaten at every counter in the Underground.' : `  Punch card: ${n} of 5 counters.`) : ''), 5200);
      if (fresh) award(g, n === 5 ? 20 : 3, n === 5 ? 'Underground punch card complete' : 'Lunch at ' + s.n);
    }, { y: YB, r: 1.25 }));
    ik.onUpdate((dt) => { for (let i = 0; i < trays.length; i++) if (O.t[i] > 0 && (O.t[i] -= dt) <= 0) trays[i].visible = false; });
    // the punch card poster by the stairs down
    ik.text('', 1.6, YB + 1.6, UZ0 + 0.12, { w: 1.1, h: 1.4, px: 384, bg: '#f4ead8', draw: (g, W, H) => {
      g.fillStyle = '#13294b'; g.fillRect(0, 0, W, H * 0.2); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${W * 0.1}px system-ui, sans-serif`; g.fillText('UNDERGROUND', W / 2, H * 0.07); g.fillText('PUNCH CARD', W / 2, H * 0.15);
      STALLS.forEach((s, i) => { const y = H * (0.3 + i * 0.115); g.strokeStyle = '#ff5f05'; g.lineWidth = 4; g.beginPath(); g.arc(W * 0.14, y, W * 0.045, 0, 7); g.stroke(); g.fillStyle = '#24344f'; g.textAlign = 'left'; g.font = `700 ${W * 0.07}px system-ui, sans-serif`; g.fillText(s.n, W * 0.24, y); });
      g.fillStyle = '#c0392b'; g.textAlign = 'center'; g.font = `800 ${W * 0.065}px system-ui, sans-serif`; g.fillText('Order at all five counters', W / 2, H * 0.92);
    } });
  }

  // ---- PEOPLE: the busiest building on campus
  {
    const up = (s, o) => ik.npc(s[0], s[1], { y: YB, ...o });
    // counter staff
    up([-18.4, 37.6], { ry: Math.PI / 2, pose: 'serve', seed: 371, name: "Brien's Bistro", look: { top: 2 }, say: ['Grilled cheese and tomato soup is the move today.', 'We open for breakfast. Hash browns before your 9 a.m.: think about it.'] });
    up([-18.4, 42.8], { ry: Math.PI / 2, pose: 'serve', seed: 422, name: "Mia Za's", look: { top: 5 }, say: ['Slice or a whole Za? The oven is hot either way.', 'Build your own: pick a sauce, a cheese, and try to show some restraint.'] });
    up([-18.4, 48.0], { ry: Math.PI / 2, pose: 'serve', seed: 474, name: 'Thai Fusion', look: { top: 7 }, say: ['Pad thai, drunken noodles, curry. How spicy?', 'Medium here is a real medium. You have been warned.'] });
    // bowlers and pool players
    const cx = (p) => -18.2 + p * PW + DW + PW / 2 - DW / 2;
    up([cx(5) + 1.25, SZ + 2.0], { y: YB + 0.23, ry: Math.PI, pose: 'sit', seed: 905 });
    up([laneX[9] - 0.1, FZ + 1.3], { ry: Math.PI, pose: 'stand', seed: 933, name: 'League bowler', say: ['Lane 13 is open. Try a Quick Five: lock your aim, then your power.', 'Do not aim dead centre. A little off the head pin carries all ten.', 'Throw it at full power and it goes wild. Ask me how I know.'] });
    up([19.0, 22.9], { ry: -Math.PI / 2, pose: 'stand', seed: 951, name: 'Pool shark', say: ['Wait for the cue line to glow green. That is the whole secret.', 'Loser buys Moo of I. House rules.', 'I have a 9 a.m. tomorrow. I have had a 9 a.m. tomorrow all semester.'] });
    up([13.2, 4.2], { ry: Math.PI / 2, pose: 'stand', seed: 977, name: 'Arcade regular', say: ['Kernel Panic is all timing. Past five pops the pot gets tiny.', 'The air hockey table cheats. I respect it.'] });
    // the food court at lunch
    up([9.0 - 0.45, 40.5 - 0.62], { y: YB + 0.27, ry: 0, pose: 'sit', seed: 1203 });
    up([13.0 - 0.45, 44.5 + 0.62], { y: YB + 0.27, ry: Math.PI, pose: 'type', seed: 1211 });
    up([-7.45, 38.0], { ry: Math.PI / 2, pose: 'sit', seed: 1223 });
    // main level: the lounge, the hall, the café crowd
    ik.npc(-9.1, 7.5, { ry: Math.PI, pose: 'sit', seed: 1301 });
    ik.npc(7.2, 2.65, { ry: 0, pose: 'read', seed: 1307 });
    ik.npc(5.0, 11.3, { ry: Math.PI / 2, pose: 'stand', seed: 1319, name: 'Tour guide', say: ['The Union opened in 1941. The bowling lanes downstairs are almost as old as the stories about them.', 'Piano in the South Lounge, open mic in the Courtyard Café, lanes and pool in the basement. Class is optional. (Class is not optional.)'] });
    ik.npc(0.2, 58.4 + 0.66 + CS, { ry: Math.PI, pose: 'sit', seed: 1409 });
    ik.npc(4.0 + 0.66, 61.6 + CS, { ry: -Math.PI / 2, pose: 'read', seed: 1427 });
    ik.npc(-16.4, 61.3 + CS, { ry: 0, pose: 'stand', seed: 1433 });
    ik.npc(18.75, 55.75 + CS, { y: 0.4, ry: Math.PI / 2, pose: 'type', seed: 1439 });
    ik.npc(-23.8, 20, { pose: 'walk', path: [[-23.8, 18.0], [-23.8, 75.5], [-23.2, 75.5], [-23.2, 18.0]], speed: 1.3, seed: 1447 });
  }

  // ---- the long corridors: framed campus prints, event posters, benches
  {
    const POST = [
      ['LATENIGHTER', 'Free bowling · Fri 9 pm', ['#13294b', '#ff5f05', '#ffffff']], ['QUAD DAY', 'Find your RSO', ['#ff5f05', '#13294b', '#ffffff']],
      ['NOONTIME', 'Courtyard Café stage', ['#1f5e3a', '#f6d34a', '#ffffff']], ['COSMIC BOWLING', 'Rec Room · lower level', ['#2a1050', '#ff4fd8', '#ffffff']],
      ['ILLINI UNION', 'Since 1941', ['#7a1f2b', '#f4ead8', '#ffffff']], ['OPEN MIC', 'Anyone. Any time.', ['#13294b', '#ffd23f', '#ffffff']],
      ['MOO OF I', 'Ice cream downstairs', ['#f2a7c3', '#ffffff', '#24344f']], ['KERNEL PANIC', 'High score: yours?', ['#1a1030', '#ffd23f', '#ffffff']],
    ];
    let k = 0;
    const post = (x, z, ry) => { const [title, sub, colors] = POST[k++ % POST.length]; ik.box('wood', x - 0.012, 1.12, z - 0.39, x + 0.012, 2.28, z + 0.39, { color: '#2a1d16' }); ik.poster(x + Math.sin(ry) * 0.02, 1.7, z + Math.cos(ry) * 0.02, 0.68, 1.06, ry, { title, sub, colors }); };
    for (const z of [28.5, 38.0]) post(21.51, z, Math.PI / 2);
    for (const z of [22.5, 34.5, 47.0]) post(-21.81, z, -Math.PI / 2);
    for (const z of [24.5, 36.5, 47.5]) post(-16.69, z, Math.PI / 2);
    ik.sofa(-22.25, 36.0, 1.8, -Math.PI / 2, { mat: 'fabric', color: '#3d5270', d: 0.7 });
    ik.plant(-22.2, 33.6, { s: 1.0 }); ik.plant(22.0, 56.5, { s: 1.0 });
  }

  // second-floor lights (the manager uses the first 8; see the swap below)
  shadowless(true);
  ik.light(0, 7.9, 10.5, { color: '#fff4e6', k: 6, dist: 22 });
  ik.light(-2.5, 7.9, 75.5, { color: '#ffeccc', k: 5.5, dist: 20 });
  shadowless(false);
  // Only the first 8 point lights are used (3 on low). Ten in all: seven for the main and lower levels, then the
  // Ballroom, 260 and the north second floor. Downstairs the north second-floor light (over the North Lounge) fills the
  // eighth slot; upstairs the three second-floor lights go in front (always 8, so no shader rebuild).
  {
    const LD = ik.lights.slice(0, 7), [LB, LS, LN] = ik.lights.slice(7, 10), vP = new THREE.Vector3(), vC = new THREE.Vector3();
    const order = (up) => up ? [LB, LS, LN, ...LD] : [...LD, LN, LB, LS];
    ik.lights.length = 0; ik.lights.push(...order(0));
    const mgr = ctx && ctx.interiors;
    let lvl = 0;
    ik.onUpdate((dt, t, g, it) => {
      if (!g || !it || !it.root) return;
      vP.copy(g.player.pos); it.root.worldToLocal(vP); g.camera.getWorldPosition(vC); it.root.worldToLocal(vC);
      const up = vP.y > 3.0 || vC.y > 5.6 ? 1 : 0;
      if (up === lvl) return; lvl = up;
      ik.lights.length = 0; ik.lights.push(...order(up));
      if (mgr && mgr.lightUp) mgr.lightUp(it);
    });
  }
  delete ik0.ceiling;
}
