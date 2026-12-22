// Bike racks and parked bikes around campus and Campustown.
// Where they are:
//  - OpenStreetMap amenity=bicycle_parking (Overpass, 2026-12-05): 206 sites (nodes and outlined areas) inside the
//    map, with their capacity and bicycle_parking type. An outlined area gives the row's real axis, length and the
//    number of rows across it; a node gives the spot and capacity (2 bikes per hoop), its rows lie parallel to the
//    nearest wall (or path) and stack away from it. Parking inside a footprint (garages, covered halls) and the two
//    shelters are left out, as are rows that still clashed after shifting (see below): 181 OSM sites remain,
//    as 274 rows. The 48-hoop OSM area west of Temple Hoyne Buell Hall is laid as the satellite shows it: two long
//    rows on a concrete strip along the east edge of the lot, joined by a short walk to the path north of it.
//  - Inferred (src 1, 33 buildings, 36 rows): campus buildings and halls with no mapped rack
//    within 32 m get a row of 5-9 hoops beside their main entrance (the game's door for generic buildings, else the
//    wall facing the nearest walk), 1.45 m out from the wall, never in front of the door:
//    Turner Student Services Building, Funk Library, University of Illinois College of Law, Animal Sciences
//    Laboratory, Mumford Hall, National Soybean Research Center, Van Doren Hall, Clark Hall, Ice Arena, Illini
//    Union Bookstore, Psychology Building, Student Services Arcade Building, Kenney Gymnasium Annex, Advanced
//    Computation Building, Daniels Hall, Astronomy Building, Saunders Hall, Babcock Hall, Child Development
//    Building, Spurlock Museum, Admissions and Records Building, Levis Faculty Center, Alice Campbell Alumni
//    Center, Trelease Hall, 309 Green, Bromley Hall, Public Safety Building, Campbell Hall, Hendrick House,
//    HERE Champaign, Smile Student Living, Music and Performing Arts Library, Lincoln Avenue Residence Halls.
//  - Inferred (src 2, 49 groups): black staples in line along the kerb of Green Street (Wright to Fourth),
//    Sixth Street and Wright Street, as in Street View (May 2026, Green and Sixth): 2-4 staples a group, every
//    ~30 m, clear of crossings, tree pits, hydrants, meters, bus stops and shop doors; and the pair of staples by the
//    corner tree grate on Sixth's wide west sidewalk just south of Green, placed from that photo.
//  - Corrals (src 3, 16 rows): two or three black staples across the furniture strip of Green and Wright, bikes standing
//    square to the kerb, and four rows on pads beside Campustown's walks: placed with the rest of those streets' furniture
//    (streets-green-wright.js, streets-campustown.js).
//  Every row was checked offline (scratchpad round7/bikes/work/gen.py) against building walls, landmark colliders,
//  trees and street furniture, every door (the game's picked doors and hero doors: a keep-out 8 m out in front;
//  shop doors: 4 m), roads (never) and footpaths (strictly clear; failing that, at least 1.5 m of the path left
//  free), shifting a row (up to 3.5 m for a node, 1 m for a mapped outline) or shortening it; rows that still clash
//  were dropped.
// What they look like (Street View May 2026: Siebel's Mathews Ave plaza, Grainger along Springfield Ave, Green St
// at Sixth; AMD 360 tour Nov 2021: the Illini Union's Quad side; Facilities & Services / SSC "rail-mounted 4-loop
// and 5-loop" racks): the campus standard is a row of galvanised inverted-U hoops welded to two ground rails, on a
// concrete pad, bikes standing across the row on both sides of each hoop; the cities' racks on Campustown sidewalks
// are single black staples set in line along the kerb; State Farm Center and the iHotel have galvanised wave
// racks; older "grill" (comb) racks take the front wheel. Parked bikes: city / hybrid bikes in varied colours, about
// half the slots taken (more at Grainger, Siebel, the Union and ECEB), alternate ones facing the other way, the odd
// one locked at an angle.
// Cost: every part is instanced. Whenever the camera has moved 4 m the instances near it are packed into the draw
// buffers (hoops, rails and waves within 190 m; spokes within 12 m, the detailed bike within 24 m, a plain one to
// 120 m), so the whole campus costs 8 instanced draws plus one merged mesh of concrete pads (which also keeps the
// lawn's blades out from under them). Only the racks and the near bikes cast shadows.
// Heights: a rack stands on its pad (3 cm), or on whatever is drawn there: a path, a plaza's paving, none of which this
// module knows. So every hoop and bike near the player is set on the ground footing.js finds there (seat()); before, they
// all stood at 0 and their tyres sank into the concrete.
// Each row is one low collider (bikes included), so racks block like the real thing.
// These racks replace the plain grey ones props.js used to draw on the OSM bicycle_parking nodes.
// Mission hooks: none yet; object.userData.bikeRacks has the row, hoop and bike counts.
import { fogify } from '../env.js';
import { sitePolys, insideRing } from './construction-sites.js';

export const meta = { name: 'Bike racks', osm: [] };

// Rows: x, z (decimetres), axis angle (milliradians, direction (cos, sin) in x / z), hoops (or wave periods / grill
// slots), code = style | turn << 2 | src << 3 | side << 5.
//   style 0 galvanised hoops on rails, 1 black staples set singly, 2 galvanised wave, 3 grill (comb) rack
//   turn 0: hoops across the axis, bikes stand across the row; turn 1: hoops along the axis (in-line kerb staples)
//   src 0 OSM, 1 inferred by an entrance, 2 inferred kerb staples, 3 corral; side (grill only) 1 / 2: bikes on +/- across side
const ROWS = [
  1879,-4504,1698,9,0,1903,-4486,1698,4,0,2450,-3979,-20,10,0,-3793,2353,3138,4,0,-1221,174,1558,12,0,-1195,174,1558,12,0,-1169,173,1558,12,0,-1143,158,1558,12,0,-1117,153,1558,6,0,-1061,187,1558,9,0,
  -1035,182,1558,9,0,-858,-580,3118,11,0,2609,-5175,-9,8,0,-1824,4926,3138,12,0,-2289,4936,-10,10,0,-2288,4998,-10,10,0,-2288,5024,-10,10,0,-1633,6534,-9,4,0,-3680,-251,3139,5,1,-3665,-210,3139,10,1,
  -3665,-184,3139,10,1,2501,-7602,1093,10,0,2517,-7628,1093,10,0,1484,-7793,-16,4,0,1568,-7022,3112,10,0,1579,-6996,3112,10,0,1580,-6970,3112,10,0,-12125,-9204,-1285,4,1,-9888,1535,1554,8,67,-9222,14644,-1818,11,2,
  -8063,14540,-619,11,2,-8304,12535,-2097,7,2,-8294,12016,-2737,7,2,-9669,3487,-1571,4,67,-9693,674,3119,1,1,-9696,458,1552,1,1,1436,-8218,-1585,10,0,2525,-9406,1561,12,0,-959,-6722,3139,8,67,-9255,-6701,2269,3,1,
  -9984,-10642,354,3,1,-9764,-11457,-1580,1,1,-9766,-11657,-1582,1,1,-9764,-11887,-1582,1,1,-12497,-12365,-1259,1,1,-10956,17770,0,3,1,-10270,17150,-1584,7,2,-1028,2372,-6,4,0,-7652,5860,-4,4,1,-4608,-3164,-8,4,1,
  -2652,-2780,-1584,2,1,3047,-10159,1568,8,67,-2006,-11195,3123,8,67,-6723,-6859,3130,8,67,-441,-10158,1561,4,1,-8119,-10938,-10,8,67,4409,9397,1563,4,0,4942,7539,1558,8,67,6078,7522,-12,4,0,5967,7332,-9,8,67,
  523,6514,-3130,4,67,-1812,6349,-5,10,0,-1186,5830,1571,24,0,-1160,5830,1571,24,0,-4393,3775,1565,4,0,-3282,3669,-20,4,0,-2525,2774,1552,4,0,-7943,1891,1565,6,67,
  -7962,1577,1564,8,67,-7336,1467,-1585,4,1,-1224,-7789,-1571,1,0,-573,-5337,0,8,0,507,-8830,-43,10,0,506,-8856,-43,10,0,484,-8896,-43,5,0,502,-8943,-43,10,0,-6707,6614,3127,4,0,13541,-5944,1564,9,67,
  -8079,3747,-8,4,1,1519,-868,-1586,4,0,1538,-224,-1571,4,0,2309,-320,1560,4,0,8282,-2830,3142,4,0,-12376,13863,1562,5,1,13924,-5266,-1571,4,67,13268,-5442,-11,1,1,12642,-5347,-1571,4,1,242,2721,-1571,12,0,
  -219,2709,1571,12,0,-217,3107,1571,12,0,241,3102,-1564,12,0,5137,3356,2394,12,0,5792,2949,-2419,13,0,4798,3351,3142,8,0,4798,3377,3142,8,0,2982,1883,-1574,8,0,5984,4213,-1930,5,0,2061,2250,-9,4,0,
  1755,3079,-5,3,0,1226,-5043,1551,4,0,-12076,-9020,-2836,4,1,-2576,1999,-15,4,0,-4564,4837,2,4,0,29,-2980,-22,4,0,-95,-2930,-22,4,0,796,-3647,3142,9,0,796,-3621,3142,9,0,1154,-3690,3135,8,0,
  1154,-3649,3135,8,0,3383,-5431,3142,6,0,3146,-4530,3126,4,0,845,-2847,0,4,0,-1081,-3678,3131,11,0,-1076,-3632,3131,11,0,-1095,-3606,3131,5,0,-689,-3647,3131,11,0,-708,-3621,3131,11,0,-693,-3595,3131,11,0,
  -12419,3850,3130,4,1,3131,-2565,3117,4,0,-552,-5457,1571,7,0,-279,-5516,-1584,5,0,2709,-2979,1555,4,0,714,10699,-8,6,0,10993,-5999,215,1,1,13543,-5798,1564,14,67,-14536,85,-1571,8,67,-10842,1030,-17,1,1,
  -11046,1167,-1583,1,1,-9065,-3114,-11,4,35,-8819,-3115,-11,1,1,-13416,-13979,-3135,2,1,2587,-1390,3130,4,0,4763,765,1559,2,0,4764,835,1559,2,0,4897,881,-1582,2,0,4903,815,-1582,2,0,2993,511,-5,4,67,
  5043,-9748,3142,3,0,4803,-10173,1554,9,67,-188,-10628,1560,4,1,-4571,-3074,1563,5,67,14899,-3984,3138,5,35,-12806,8088,3129,8,67,9627,-9634,-1563,4,0,-6384,4674,3042,18,0,-6381,4648,3042,9,0,-6404,4572,3042,6,0,
  -8478,5463,3126,18,1,-8454,5405,3126,25,1,-368,-1723,-5,18,0,-368,-1676,-5,18,0,-1002,-8751,-13,40,0,1090,-5632,-1454,5,0,1116,-5629,-1454,5,0,1141,-5626,-1454,5,0,1167,-5623,-1454,5,0,1193,-5620,-1454,5,0,
  -841,-1678,3127,4,0,-842,-1704,3127,4,0,-842,-1730,3127,4,0,-842,-1756,3127,4,0,-843,-1782,3127,4,0,-843,-1808,3127,4,0,1020,-1834,-21,22,0,1020,-1803,-21,16,0,1031,-1777,-21,16,0,1026,-1751,-21,11,0,
  1022,-1725,-21,7,0,1033,-1699,-21,7,0,728,-6985,3131,26,0,3075,1317,3126,5,0,3075,1291,3126,5,0,3074,1265,3126,5,0,3074,1239,3126,5,0,-720,1399,3137,11,0,-721,1373,3137,11,0,-721,1347,3137,11,0,
  -721,1321,3137,11,0,-721,1295,3137,11,0,-721,1269,3137,11,0,-736,1243,3137,3,0,-2388,1314,-18,30,1,-2387,1340,-18,30,1,1789,-6679,1546,9,0,1763,-6683,1546,9,0,1486,-5192,-9,14,0,1496,-5156,-9,14,0,
  1482,-3940,-1572,12,0,1508,-3940,-1572,12,0,1534,-3940,-1572,12,0,11627,12823,2347,4,1,4038,220,-1580,9,0,4064,220,-1580,9,0,171,-5845,-29,4,0,172,-5819,-29,4,0,476,1721,-9,8,0,491,1746,-9,8,0,
  491,1772,-9,8,0,491,1798,-9,8,0,1299,838,1564,8,0,1258,829,1564,8,0,1211,824,1564,8,0,3808,2331,3136,13,0,3808,2305,3136,13,0,3808,2279,3136,13,0,3808,2253,3136,13,0,-13711,-8886,25,4,1,
  6178,1406,3134,3,0,4291,-3356,-13,18,0,4292,-3315,-13,18,0,-217,-3659,-1579,8,0,-171,-3649,-1579,8,0,-2435,3681,1552,14,0,-2461,3681,1552,10,0,-2487,3682,1552,14,0,1170,-2854,-11,10,0,-4956,5978,1561,17,0,
  -4982,5979,1561,17,0,4510,-2056,1562,14,0,4484,-2056,1562,14,0,4458,-2056,1562,14,0,4432,-2051,1562,7,0,6157,4414,-14,6,0,2391,4499,3137,15,0,2391,4453,3137,11,0,3488,3792,1569,8,0,3462,3792,1569,8,0,
  3436,3792,1569,8,0,11082,-5946,-554,5,1,-12065,5354,-1845,4,1,-12040,5347,-1845,4,1,4276,5002,-7,13,0,4276,5028,-7,13,0,2640,-4363,-1588,7,0,572,-813,1568,11,0,546,-813,1568,11,0,546,-985,-1563,20,0,
  572,-985,-1563,20,0,689,-7704,1569,10,0,663,-7704,1569,10,0,6221,-11969,-1577,2,1,6004,-12291,1565,2,1,6003,-12666,1566,2,1,-8446,-7677,1549,2,1,-1960,3345,-16,15,0,-1960,3371,-16,15,0,-1533,3387,6,13,0,
  -1534,3413,6,13,0,-1899,4994,-3,24,0,10952,-9108,343,3,0,11360,-10603,-10,4,1,-1633,-7695,-1578,4,1,-3716,-6664,2,4,1,-5522,-2097,1551,4,1,-5554,-2197,-1580,5,1,-5528,-2197,-1580,5,1,-5694,-1762,-1581,5,1,
  -5099,7814,-1584,10,0,-5073,7814,-1584,10,0,3515,-10182,1568,2,1,4782,-10172,3142,2,1,4667,-10169,-3128,4,1,-6337,5488,-1578,16,0,-6311,5503,-1578,22,0,-6285,5503,-1578,22,0,-6259,5488,-1578,11,0,-6245,5819,1556,27,0,
  -6281,5820,1556,27,0,-6307,5820,1556,27,0,-6333,5836,1556,27,0,2789,-11044,-1566,14,1,6349,-10581,-2923,3,1,-12360,5706,1566,17,1,-2082,-2318,0,5,8,1646,5210,3136,5,8,-3484,6775,-1571,9,8,1692,4114,3130,7,8,
  1823,4112,3130,7,8,1108,4179,1561,7,8,3949,6598,-5,7,8,-5835,6362,3137,5,8,-5943,4061,-7,5,8,-4850,1708,-1571,7,8,-4850,1859,-1571,7,8,-1779,-816,3132,7,8,-2209,-383,-25,3,8,-1804,-2555,3100,5,8,
  -155,-6275,1564,5,8,4382,-5867,-25,7,8,4197,-4196,3124,7,8,5527,-3909,1556,5,8,6248,8536,3140,5,8,5029,8387,-1582,5,8,4735,1716,-8,5,8,5204,-394,-1579,5,8,5503,-888,3123,5,8,5327,-1420,1559,5,8,
  6424,-959,1125,7,8,5594,9191,-1571,5,8,-5980,-3144,-15,5,8,-6800,-55,-1579,3,8,3108,-6110,3129,5,8,2830,-8672,-1587,7,8,2832,-8541,-1587,7,8,6600,-3789,1563,7,8,-5866,-3773,-3,7,8,-1531,-4028,1563,5,8,
  3545,665,-1585,5,8,6275,3638,1549,5,8,-2802,-3075,1571,2,21,-2550,-3199,-9,2,21,-2581,-3320,-9,1,21,-5075,-3163,-14,1,21,-4847,-3167,-14,2,21,-4539,-3171,-14,1,21,-5333,-3281,-14,1,21,-5137,-3283,-14,3,21,
  -4876,-3287,-14,3,21,-4535,-3292,-14,3,21,-4268,-3177,-32,2,21,-4245,-3298,-32,1,21,-3958,-3184,-2,2,21,-3651,-3184,-2,4,21,-3381,-3185,-2,2,21,-2977,-3186,-2,2,21,-4024,-3308,-2,1,21,-3709,-3305,-2,2,21,
  -2851,-3307,-2,2,21,-1626,-3334,-19,3,21,-2669,-3141,1539,1,21,-2664,-2972,1539,3,21,-2751,-2534,1568,3,21,-2750,-1996,1568,1,21,-2647,-2518,1568,3,21,-2649,-2019,1568,3,21,-2784,-4467,1555,2,21,-2683,-4483,1555,1,21,
  -2678,-4199,1555,4,21,-2775,-3874,1568,2,21,-2775,-3723,1568,2,21,-2774,-3456,1568,3,21,-2674,-3886,1568,1,21,-2673,-3591,1568,3,21,-1487,-2167,1559,2,21,-1357,-2154,1559,4,21,-1393,-4116,-1580,3,21,-1395,-4345,-1580,3,21,
  -1514,-4136,-1580,2,21,-1519,-4326,-1580,3,21,-1358,-3435,-1591,1,21,-1362,-3620,-1591,3,21,-1482,-3139,1552,1,21,-1472,-2669,1604,3,21,-1369,-2857,1604,3,21,-1375,-3798,-1641,3,21,-1495,-3787,-1641,2,21,-1474,-2522,1562,2,21,
  -1377,-2526,1562,3,21,
  // (src 3)
  -3900,-3183,-2,3,25,-5035,-3285,3127,3,25,-1302,1970,-1517,2,25,-1382,-3942,-1641,3,25,-1452,-778,1556,3,25,-1485,-2287,1562,3,25,-1501,-2347,1562,3,25,-1515,-3451,1550,2,25,
  -1096,-3211,-213,2,25,3032,-3420,-23,3,25,1647,-3562,3112,2,25,2121,-3569,3131,3,25,-6043,-7443,3117,3,25,-3395,-7696,25,3,25,-2882,-7685,1546,5,25,-6496,-8724,-25,4,25,
];
// concrete aprons and link walks under or beside rows: x0, x1, z0, z1 (metres)
const APRONS = [
  [-120.1, -114.5, 571.3, 594.8],   // the strip under the two rows west of Buell Hall
  [-114.6, -112.4, 563.0, 571.4],   // its walk north to the path from the lot
];

const SPACING = [0.9, 0.95, 0.9, 0.4];
const BIKE_SPOKES = 12, BIKE_NEAR = 24, BIKE_FAR = 120, RACK_FAR = 190;

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- deterministic noise
  let seed = 20261205;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------- geometry helpers
  // a tube swept along a path in the XY plane (open ends), radius r, rs sides
  const sweepXY = (pts, r, rs = 6) => {
    const pos = [], nor = [], idx = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      // mitre: keep the tube's width through the bend
      let k = 1;
      if (i > 0 && i < n - 1) {
        const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
        const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
        k = 1 / Math.max(0.6, Math.sqrt((1 + (ux * vx + uy * vy) / (lu * lv)) / 2));
      }
      const nx = -ty, ny = tx;
      for (let j = 0; j < rs; j++) {
        const t = j / rs * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        pos.push(p[0] + nx * c * r * k, p[1] + ny * c * r * k, s * r);
        nor.push(nx * c, ny * c, s);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < rs; j++) {
      const a = i * rs + j, b = i * rs + (j + 1) % rs, c = a + rs, d = b + rs;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  };
  const limb = (a, b, r, seg = 5) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const col = (g, hex) => kit.tint(g, hex);
  const geoOf = (geos, mat) => kit.merge(geos, mat, { shadow: false }).geometry;
  // a touch of contact shading toward the ground baked into the vertex colours (the plain street-furniture material
  // has none of its own)
  const unshade = (g) => {
    const p = g.attributes.position;
    if (!g.attributes.color) kit.tint(g, '#ffffff');
    const c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, p.getY(i) / 0.7)), m = 0.78 + 0.22 * t * t * (3 - 2 * t);
      c.setXYZ(i, c.getX(i) * m, c.getY(i) * m, c.getZ(i) * m);
    }
    return g;
  };

  // ---------------------------------------------------------------- rack parts (local frames)
  // inverted-U hoop in the XY plane: 0.58 wide, 0.88 tall, rounded corners, 48 mm tube
  const hoopGeo = (() => {
    const w = 0.58, h = 0.88, rc = 0.17, pts = [[-w / 2, -0.03], [-w / 2, h - rc]];
    for (let i = 1; i <= 3; i++) { const t = Math.PI - i / 4 * Math.PI / 2; pts.push([-w / 2 + rc + Math.cos(t) * rc, h - rc + Math.sin(t) * rc]); }
    pts.push([-w / 2 + rc, h], [w / 2 - rc, h]);
    for (let i = 1; i <= 3; i++) { const t = Math.PI / 2 - i / 4 * Math.PI / 2; pts.push([w / 2 - rc + Math.cos(t) * rc, h - rc + Math.sin(t) * rc]); }
    pts.push([w / 2, h - rc], [w / 2, -0.03]);
    return unshade(sweepXY(pts, 0.024, 5));
  })();
  // one period of a wave rack along X (0.9 m: a hump and a trough), ends level so periods chain
  const waveGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const x = -0.45 + i / 16 * 0.9; pts.push([x, 0.1 + 0.8 * Math.pow(0.5 + 0.5 * Math.cos(x / 0.9 * Math.PI * 2), 0.8)]); }
    return unshade(sweepXY(pts, 0.024, 6));
  })();
  // a unit bar standing on y = 0 (rails, posts, grill bars); scaled per instance
  const barGeo = unshade(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed());

  // ---------------------------------------------------------------- the bike (local: front toward +X, wheels in XY)
  // a city / hybrid bike: 700c wheels (0.68 m), 1.04 m wheelbase, flat bar, saddle at 0.97 m
  const RH = [-0.52, 0.34, 0], FH = [0.52, 0.34, 0];
  const BB = V(-0.06, 0.28, 0), ST = V(-0.19, 0.8, 0), HT = V(0.38, 0.86, 0), HB = V(0.42, 0.7, 0);
  const bikeGeos = (hi) => {
    const F = [], Pt = [];   // frame (painted, tinted per bike), parts (tyres, saddle, bars, chrome)
    const s = hi ? 5 : 3;
    const tube = (a, b, r) => F.push(limb(a, b, r, s));
    tube(BB, ST, 0.017); tube(ST, HT, 0.016); tube(BB, HB, 0.02); tube(HB, HT, 0.022);
    for (const z of [-0.055, 0.055]) {
      tube(V(BB.x, BB.y, z * 0.6), V(RH[0], RH[1], z), 0.009);                 // chainstays
      tube(V(ST.x + 0.01, ST.y - 0.03, z * 0.4), V(RH[0], RH[1], z), 0.008);   // seatstays
      tube(V(HB.x, HB.y, z * 0.5), V(FH[0] - 0.02, FH[1], z), 0.011);           // fork blades
    }
    // stem, bar, seatpost, saddle, grips, crank, pedals
    Pt.push(col(limb(HT, V(0.41, 1.0, 0), 0.014, s), '#9fa4a8'));
    Pt.push(col(limb(V(0.42, 1.0, -0.3), V(0.42, 1.0, 0.3), 0.011, s), '#9fa4a8'));
    for (const z of [-0.27, 0.27]) Pt.push(col(limb(V(0.42, 1.0, z - 0.06), V(0.42, 1.0, z + 0.06), 0.017, s), '#1d1d1d'));
    Pt.push(col(limb(ST, V(-0.23, 0.95, 0), 0.0135, s), '#a2a6aa'));
    Pt.push(col(new THREE.SphereGeometry(1, hi ? 7 : 5, 3).scale(0.14, 0.035, 0.075).translate(-0.25, 0.975, 0), '#1e1c1b'));
    if (hi) {
      Pt.push(col(new THREE.CylinderGeometry(0.095, 0.095, 0.006, 8).rotateX(Math.PI / 2).translate(BB.x, BB.y, 0.06), '#8d9195'));
      for (const [sg, z] of [[1, 0.075], [-1, -0.075]]) {
        const e = V(BB.x + 0.06 * sg, BB.y - 0.15 * sg, z);
        Pt.push(col(limb(V(BB.x, BB.y, z), e, 0.009, 4), '#55595c'));
        Pt.push(col(new THREE.BoxGeometry(0.09, 0.02, 0.07).translate(e.x, e.y, z + 0.04 * sg), '#202020'));
      }
      Pt.push(col(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 8, 1, true).rotateZ(Math.PI / 2).translate(-0.37, 0.33, 0), '#2a2a2a')); // chain run (dark band)
    }
    for (const H of [RH, FH]) {
      Pt.push(col(new THREE.TorusGeometry(0.322, hi ? 0.019 : 0.02, 3, hi ? 15 : 10).translate(H[0], H[1], 0), '#191919'));   // tyre
      if (hi) {
        Pt.push(col(new THREE.TorusGeometry(0.298, 0.009, 3, 15).translate(H[0], H[1], 0), '#b9bdc1'));                               // rim
        Pt.push(col(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 5, 1, true).rotateX(Math.PI / 2).translate(H[0], H[1], 0), '#a7abaf'));        // hub
      } else {
        Pt.push(col(new THREE.CylinderGeometry(0.29, 0.29, 0.004, 8).rotateX(Math.PI / 2).translate(H[0], H[1], 0), '#6d7174'));      // far: spokes read as a faint disc
      }
    }
    return { frame: F.map(g => unshade(col(g, '#ffffff'))), parts: Pt.map(unshade) };
  };
  // spokes (12 a wheel, crossed pairs), drawn only close up: thinner than a pixel further out
  const spokeGeos = () => {
    const out = [];
    for (const H of [RH, FH]) for (let k = 0; k < 6; k++)
      out.push(unshade(col(new THREE.BoxGeometry(0.6, 0.0035, 0.0035).rotateZ(k / 6 * Math.PI + 0.13).translate(H[0], H[1], k % 2 ? 0.012 : -0.012), '#c2c5c8')));
    return out;
  };

  // ---------------------------------------------------------------- materials
  // Racks and bikes use the plain fogged standard material of the street furniture (props.js): the landmark shader's
  // wall patterns, window lights and rooms cost ~0.3 ms where hundreds of thin bikes fill the screen
  const plain = (rough, metal) => fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: rough, metalness: metal, vertexColors: true }));
  const mats = {
    metal: plain(0.4, 0.6), paint: plain(0.36, 0.25), parts: plain(0.55, 0.3),
    pad: kit.material({ color: '#b7b2a6', kind: 2, rough: 0.92 }),
  };
  const BH = bikeGeos(true), BL = bikeGeos(false);
  const geo = {
    hoop: hoopGeo, wave: waveGeo, bar: barGeo,
    frameHi: geoOf(BH.frame, mats.paint), partsHi: geoOf(BH.parts, mats.parts),
    frameLo: geoOf(BL.frame, mats.paint), partsLo: geoOf(BL.parts, mats.parts), spokes: geoOf(spokeGeos(), mats.parts),
  };

  // ---------------------------------------------------------------- instance lists
  const lists = { hoop: [], wave: [], bar: [], bike: [] };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const GALV = new THREE.Color(0.6, 0.62, 0.635), BLACK = new THREE.Color(0.045, 0.045, 0.05);
  let base = 0;   // the ground the row being laid out stands on, as far as is known here
  const PAD = 0.03;
  const push = (list, x, y, z, yaw, sx, sy, sz, color, roll = 0, extra = null) => {
    E.set(roll, yaw, 0, 'YXZ'); Q.setFromEuler(E); P.set(x, y + base, z); S.set(sx, sy, sz);
    M.compose(P, Q, S);
    list.push({ x, z, m: M.toArray(), c: color, extra, y });
  };
  // bike paint: black, greys and silver, white, navy and blues, reds, greens, Illini orange, the odd pastel
  const PAINT = [['#141516', 22], ['#3a3d40', 8], ['#8c9196', 9], ['#e8e8e4', 9], ['#1c2b52', 8], ['#2f5f9e', 6], ['#7fb2d8', 3],
    ['#8e1d1d', 6], ['#c8322b', 5], ['#2f5a3a', 4], ['#7d8a5a', 3], ['#e5672a', 3], ['#5b2a3e', 3], ['#e8c547', 2], ['#d9a0b4', 2], ['#4a3a6e', 2], ['#1f6e6a', 2]]
    .map(([h, w]) => [new THREE.Color(h), w]);
  const PW = PAINT.reduce((a, p) => a + p[1], 0);
  const paint = () => { let r = rnd() * PW; for (const [c, w] of PAINT) { if ((r -= w) <= 0) return c; } return PAINT[0][0]; };
  const CHROME = new THREE.Color(1, 1, 1), DARKP = new THREE.Color(0.3, 0.3, 0.32);

  // busier buildings fill their racks more (Grainger, Siebel, the Union, ECEB, the Main Library)
  const BUSY = [[0, -560, 70], [200, -740, 80], [-20, -230, 80], [-130, -820, 60], [-160, 320, 60]];
  const busy = (x, z) => BUSY.some(([bx, bz, r]) => (x - bx) ** 2 + (z - bz) ** 2 < r * r);

  const object = new THREE.Group();
  const pads = [];
  const bike = (x, z, yaw, lean) => {
    const sc = 0.96 + rnd() * 0.07;
    push(lists.bike, x, 0, z, yaw, sc, sc, sc, paint(), lean, rnd() < 0.62 ? CHROME : DARKP);
  };
  // Kerb staples were laid out 1 m off the road ribbon's edge, but StreetLife builds the kerb out past a 2.4 m parking
  // lane wherever the street has kerbside parking (world.street.curbs: road, side, s0, s1, parking), so on Green, Sixth
  // and Wright those staples stood in the parking bays. Push each kerb row out until it is 0.85 m behind the back of
  // the kerb StreetLife draws (road half width + 2.57 m with parking, + 0.17 m without): on the furniture strip, in
  // line just behind the parking meters.
  const kerbOut = (() => {
    const St = kit.world && kit.world.street; if (!St || !St.curbs) return () => null;
    const lines = new Map();
    const lineOf = (ri) => {
      let L = lines.get(ri); if (L) return L;
      const r = kit.world.roads[ri], f = r[2];
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < f.length; k += 2) { const x = f[k], z = f[k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      L = { f, p: null, hw: r[1] / 20, bb: [x0 / 10 - 12, z0 / 10 - 12, x1 / 10 + 12, z1 / 10 + 12] }; lines.set(ri, L); return L;
    };
    let byRoad = null;   // road -> its curb runs, built on first use
    return (x, z) => {
      if (!byRoad) { byRoad = new Map(); for (let i = 0; i < St.curbs.length; i += 5) { const ri = St.curbs[i]; let a = byRoad.get(ri); if (!a) byRoad.set(ri, a = []); a.push(i); } }
      let best = null;
      for (const [ri, runs] of byRoad) {
        const L = lineOf(ri), bb = L.bb;
        if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
        if (!L.p) { L.p = []; for (let k = 0; k < L.f.length; k += 2) L.p.push([L.f[k] / 10, L.f[k + 1] / 10]); }
        for (const i of runs) {
          const side = St.curbs[i + 1], s0 = St.curbs[i + 2] / 10, s1 = St.curbs[i + 3] / 10, park = St.curbs[i + 4];
          let cum = 0;
          for (let k = 0; k + 1 < L.p.length; k++) {
            const [ax, az] = L.p[k], [bx, bz] = L.p[k + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1e-6;
            const t = ((x - ax) * dx + (z - az) * dz) / (l * l), s = cum + t * l; cum += l;
            if (t < 0 || t > 1 || s < s0 - 1.5 || s > s1 + 1.5) continue;
            const nx = -dz / l * side, nz = dx / l * side, off = (x - ax) * nx + (z - az) * nz;
            if (off <= 0 || off > L.hw + 8) continue;
            const need = L.hw + (park ? 2.57 : 0.17) + 0.85 - off;
            if (!best || need > best[0]) best = [need, nx, nz];
          }
        }
      }
      return best && best[0] > 0 ? [best[1] * best[0], best[2] * best[0]] : null;
    };
  })();
  // hydrants (0.9 m clear) and parking meters (0.5 m) near a point: [x, z, clearance]
  let furnGrid = null;
  const kerbFurniture = (x, z, r) => {
    const St = kit.world && kit.world.street, out = [];
    if (!St) return out;
    if (!furnGrid) {
      furnGrid = new Map();
      for (const [arr, cl] of [[St.hydrants, 0.9], [St.meters, 0.5]]) {
        if (arr) for (let i = 0; i < arr.length; i += 3) {
          const hx = arr[i] / 10, hz = arr[i + 1] / 10, k = Math.floor(hx / 20) * 65536 + Math.floor(hz / 20);
          let a = furnGrid.get(k); if (!a) furnGrid.set(k, a = []); a.push([hx, hz, cl]);
        }
      }
    }
    for (let gx = Math.floor((x - r) / 20); gx <= Math.floor((x + r) / 20); gx++)
      for (let gz = Math.floor((z - r) / 20); gz <= Math.floor((z + r) / 20); gz++)
        for (const f of furnGrid.get(gx * 65536 + gz) || []) if (Math.abs(f[0] - x) < r && Math.abs(f[1] - z) < r) out.push(f);
    return out;
  };
  // construction sites (construction-sites.js): no rack inside a site fence (outlines grown 1 m to clear the fence)
  let sites = [];
  try { sites = sitePolys(kit.world, 1.0).map(r => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { r, bb: [x0, z0, x1, z1] }; }); } catch (e) { sites = []; }
  const inSite = (x, z) => sites.some(S => x > S.bb[0] && x < S.bb[2] && z > S.bb[1] && z < S.bb[3] && insideRing(S.r, x, z));
  let nRows = 0, nSkipped = 0;
  for (let i = 0; i < ROWS.length; i += 5) {
    let x0 = ROWS[i] / 10, z0 = ROWS[i + 1] / 10;
    const a = ROWS[i + 2] / 1000, n = ROWS[i + 3], code = ROWS[i + 4];
    const st = code & 3, turn = (code >> 2) & 1, src = (code >> 3) & 3, side = (code >> 5) & 3;
    if (src === 2) {
      const d = kerbOut(x0, z0);
      if (d) {
        x0 += d[0]; z0 += d[1];
        // on the furniture strip now: slide along the kerb, if need be, clear of hydrants and meter posts
        const c = Math.cos(a), s = Math.sin(a), half = (n - 1) * 1.15 + 0.95;
        const clear = (ox, oz) => {
          for (const [x, z, r] of kerbFurniture(ox, oz, half + 1.5)) {
            const u = (x - ox) * c + (z - oz) * s, v = -(x - ox) * s + (z - oz) * c;
            const du = Math.max(0, Math.abs(u) - half);
            if (Math.hypot(du, v) < r) return false;
          }
          return true;
        };
        for (const k of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3, -3]) if (clear(x0 + c * k, z0 + s * k)) { x0 += c * k; z0 += s * k; break; }
      }
    }
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [x0 + u * c - v * s, z0 + u * s + v * c];
    const sp = turn ? 2.3 : SPACING[st];
    const L = (n - 1) * sp;
    if (sites.length && [at(0, 0), at(-L / 2 - 0.5, 0), at(L / 2 + 0.5, 0)].some(([px, pz]) => inSite(px, pz))) { nSkipped++; continue; }
    const tone = st === 1 ? BLACK : GALV;
    const offCampus = x0 < -560 || z0 < -1000 || x0 > 1000;
    let fill = src === 3 ? 0.65 : src === 2 ? 0.5 : src === 1 ? 0.42 : offCampus ? 0.3 : 0.55;
    if (busy(x0, z0)) fill = 0.75;
    nRows++;
    const padded = src !== 2 && st !== 1; base = padded ? PAD : 0;
    // the rack
    if (st === 0 || st === 1) {
      for (let k = 0; k < n; k++) {
        const u = -L / 2 + k * sp, [hx, hz] = at(u, 0);
        push(lists.hoop, hx, 0, hz, turn ? -a : -(a + Math.PI / 2), 1, 1, 1, tone);
      }
      if (st === 0) for (const v of [-0.29, 0.29]) { const [rx, rz] = at(0, v); push(lists.bar, rx, 0, rz, -a, L + 0.5, 0.035, 0.07, GALV); }
    } else if (st === 2) {
      for (let k = 0; k < n; k++) { const [wx, wz] = at(-L / 2 + k * sp, 0); push(lists.wave, wx, 0, wz, -a, 1, 1, 1, GALV); }
      for (const u of [-L / 2 - 0.45, L / 2 + 0.45]) { const [px, pz] = at(u, 0); push(lists.bar, px, 0, pz, -a, 0.05, 0.13, 0.05, GALV); }
    } else {
      // grill: bottom and top rails, a bar between every slot
      const H = 0.52;
      for (const y of [0, H - 0.03]) { const [rx, rz] = at(0, 0); push(lists.bar, rx, y, rz, -a, L + 0.4, 0.03, 0.035, GALV); }
      for (let k = 0; k <= n; k++) { const [bx, bz] = at(-L / 2 - sp / 2 + k * sp, 0); push(lists.bar, bx, 0, bz, -a, 0.022, H, 0.022, GALV); }
      for (const u of [-L / 2 - 0.2, L / 2 + 0.2]) { const [fx, fz] = at(u, 0); push(lists.bar, fx, 0, fz, -a, 0.04, 0.03, 0.55, GALV); }
    }
    // the pad (campus racks) and the collider (bikes included)
    const depth = turn ? 0.75 : 1.9;
    const len = turn ? L + 1.9 : L + (st === 3 ? 0.6 : 0.9);
    if (padded) {
      const pg = new THREE.BoxGeometry(len + 0.6, 0.08, depth + 0.5).translate(0, PAD - 0.04, 0).rotateY(-a);
      const [pcx, pcz] = st === 3 && side ? at(0, side === 1 ? 0.55 : -0.55) : [x0, z0];
      pads.push(pg.translate(pcx, 0, pcz));
    }
    {
      const off = st === 3 && side ? (side === 1 ? 0.55 : -0.55) : 0;
      const [ccx, ccz] = at(0, off);
      kit.bare(kit.collideBox(ccx, ccz, len, st === 3 ? 1.3 : depth, a, 0.95));   // (each bike shades the ground itself)
    }
    // the bikes
    if (st === 3) {
      const sg = side === 2 ? -1 : 1;
      for (let k = 0; k < n; k++) {
        if (rnd() > fill) continue;
        const u = -L / 2 + k * sp + (rnd() - 0.5) * 0.04, v = sg * 0.6;   // front wheel through the comb
        const [bx, bz] = at(u, v);
        bike(bx, bz, -(a + sg * Math.PI / 2) + Math.PI + (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.05);
      }
    } else if (turn) {
      for (let k = 0; k < n; k++) for (const v of [-0.2, 0.2]) {
        if (rnd() > fill) continue;
        const u = -L / 2 + k * sp + (rnd() - 0.5) * 0.35, [bx, bz] = at(u, v);
        bike(bx, bz, -a + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.06, (v > 0 ? -1 : 1) * (0.03 + rnd() * 0.04));
      }
    } else {
      const slots = n * 2;
      for (let k = 0; k < slots; k++) {
        if (rnd() > fill) continue;
        let u, lean;
        if (st === 2) { u = -L / 2 + k * 0.45; lean = (rnd() - 0.5) * 0.04; }
        else { const hk = k >> 1, sd = k & 1 ? 1 : -1; u = -L / 2 + hk * sp + sd * 0.17; lean = -sd * (0.04 + rnd() * 0.05); }
        const dir = k & 1 ? 1 : -1;
        let yaw = -(a + dir * Math.PI / 2), v = (rnd() - 0.5) * 0.3;
        if (rnd() < 0.05) { yaw += (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.25); lean *= 0.3; k++; }   // locked at an angle, next slot left free
        u += (rnd() - 0.5) * 0.05;
        const [bx, bz] = at(u, v);
        bike(bx, bz, yaw + (rnd() - 0.5) * 0.08, lean);
      }
    }
  }
  // (cut into ~2 m segments: every vertex is lifted by the terrain under it, so a long slab follows the ground)
  for (const [x0, x1, z0, z1] of APRONS) pads.push(new THREE.BoxGeometry(x1 - x0, 0.07, z1 - z0, Math.ceil((x1 - x0) / 2), 1, Math.ceil((z1 - z0) / 2)).translate((x0 + x1) / 2, -0.015, (z0 + z1) / 2));
  if (pads.length) { const pm = kit.merge(pads, mats.pad, { shadow: false }); pm.name = 'bike-rack-pads'; object.add(pm); }

  // ---------------------------------------------------------------- instanced layers, packed around the camera
  // Each list is sorted into 40 m cells once; a repack visits only the cells within reach and copies the instances
  // in each layer's distance band into its draw buffer.
  const CELL = 40, layers = [], groups = [];
  const group = (list) => {
    if (!list.length) return null;
    const key = (it) => Math.floor(it.x / CELL) * 4096 + Math.floor(it.z / CELL);
    list.sort((p, q) => key(p) - key(q));
    const N = list.length, src = new Float32Array(N * 16), xs = new Float32Array(N), zs = new Float32Array(N), ys = new Float32Array(N), cells = new Map();
    list.forEach((it, i) => {
      src.set(it.m, i * 16); xs[i] = it.x; zs[i] = it.z; ys[i] = it.y;   // (ys: over the ground it stands on)
      const k = key(it), c = cells.get(k); if (c) c[1] = i + 1; else cells.set(k, [i, i + 1]);
    });
    const G = { list, N, src, xs, zs, ys, cells, layers: [], far: 0 }; groups.push(G); return G;
  };
  const layer = (name, g, mat, G, far, near0 = 0, colorOf = (it) => it.c, shadow = true) => {
    if (!G) return null;
    const N = G.N, m = new THREE.InstancedMesh(g, mat, N);
    m.name = 'bike-racks:' + name; m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const cs = new Float32Array(N * 3);
    G.list.forEach((it, i) => { const c = colorOf(it); cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b; });
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.visible = false;
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), far + 3);   // re-centred on the camera at each pack
    object.add(m);
    const L = { m, cs, far2: far * far, near2: near0 * near0, k: 0 };
    G.layers.push(L); G.far = Math.max(G.far, far); layers.push(L); return L;
  };
  const gHoop = group(lists.hoop), gWave = group(lists.wave), gBar = group(lists.bar), gBike = group(lists.bike);
  layer('hoops', geo.hoop, mats.metal, gHoop, RACK_FAR);
  layer('waves', geo.wave, mats.metal, gWave, RACK_FAR);
  layer('bars', geo.bar, mats.metal, gBar, RACK_FAR);
  layer('bike frames', geo.frameHi, mats.paint, gBike, BIKE_NEAR);
  layer('bike parts', geo.partsHi, mats.parts, gBike, BIKE_NEAR, 0, (it) => it.extra);
  layer('bike spokes', geo.spokes, mats.parts, gBike, BIKE_SPOKES, 0, (it) => it.extra, false);
  layer('bike frames far', geo.frameLo, mats.paint, gBike, BIKE_FAR, BIKE_NEAR, (it) => it.c, false);
  layer('bike parts far', geo.partsLo, mats.parts, gBike, BIKE_FAR, BIKE_NEAR, (it) => it.extra, false);

  const pack = (cx, cz) => {
    for (const G of groups) {
      for (const L of G.layers) L.k = 0;
      const gx0 = Math.floor((cx - G.far) / CELL), gx1 = Math.floor((cx + G.far) / CELL);
      const gz0 = Math.floor((cz - G.far) / CELL), gz1 = Math.floor((cz + G.far) / CELL);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const c = G.cells.get(gx * 4096 + gz); if (!c) continue;
        for (let i = c[0]; i < c[1]; i++) {
          const dx = G.xs[i] - cx, dz = G.zs[i] - cz, d2 = dx * dx + dz * dz;
          for (const L of G.layers) {
            if (d2 >= L.far2 || d2 < L.near2) continue;
            const k = L.k++;
            L.m.instanceMatrix.array.set(G.src.subarray(i * 16, i * 16 + 16), k * 16);
            const dc = L.m.instanceColor.array; dc[k * 3] = L.cs[i * 3]; dc[k * 3 + 1] = L.cs[i * 3 + 1]; dc[k * 3 + 2] = L.cs[i * 3 + 2];
          }
        }
      }
      for (const L of G.layers) {
        L.m.count = L.k; L.m.visible = L.k > 0; L.m.boundingSphere.center.set(cx, 0, cz);
        if (!L.k) continue;
        L.m.instanceMatrix.clearUpdateRanges(); L.m.instanceMatrix.addUpdateRange(0, L.k * 16); L.m.instanceMatrix.needsUpdate = true;
        L.m.instanceColor.clearUpdateRanges(); L.m.instanceColor.addUpdateRange(0, L.k * 3); L.m.instanceColor.needsUpdate = true;
      }
    }
  };
  pack(0, -300);

  // everything of group G within r of (x, z): fn(index)
  const around = (G, x, z, r, fn) => {
    if (!G) return;
    for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) {
      const c = G.cells.get(gx * 4096 + gz); if (c) for (let i = c[0]; i < c[1]; i++) if ((G.xs[i] - x) ** 2 + (G.zs[i] - z) ** 2 < r * r) fn(i);
    }
  };
  // Set what stands around the player on the ground drawn there (footing.js F, each time it has looked anew): a bike on
  // both its wheels, the rest on the spot under it. True when anything moved.
  const seat = (F) => {
    let moved = false;
    for (const G of groups) around(G, F.cx, F.cz, F.W * 0.7, (i) => {
      const o = i * 16, s = G.src, x = G.xs[i], z = G.zs[i];
      let h, tilt = 0;
      if (G === gBike) {   // (one wheel on a path's edge or a kerb: it leans up to it)
        const a = F.at(x + 0.52 * s[o], z + 0.52 * s[o + 2]), b = F.at(x - 0.52 * s[o], z - 0.52 * s[o + 2]); h = (a + b) / 2; tilt = Math.max(-0.2, Math.min(0.2, (a - b) / 1.04));
      } else h = F.at(x, z);
      if (h === h && (Math.abs(s[o + 13] - G.ys[i] - h) > 1e-3 || (G === gBike && Math.abs(s[o + 1] - tilt) > 1e-3))) { s[o + 13] = G.ys[i] + h; if (G === gBike) s[o + 1] = tilt; moved = true; }
    });
    return moved;
  };
  let lx = 1e9, lz = 1e9, seen = -1;
  // (near: the parked bikes within r, for the shade under them: contact.js)
  const racks = object.userData.bikeRacks = { rows: nRows, skippedInSites: nSkipped, hoops: lists.hoop.length, bikes: lists.bike.length, layers, src: gBike && gBike.src,
    near: (x, z, r, fn) => around(gBike, x, z, r, (i) => { const s = gBike.src, o = i * 16; fn(s[o + 12], s[o + 13], s[o + 14], s[o], s[o + 2]); }) };
  const update = (dt, game) => {
    const cam = game && game.camera; if (!cam) return;
    game.bikeRacks = racks;
    const cx = cam.position.x, cz = cam.position.z, F = game.footing;
    const up = !!F && F.ok && F.version !== seen && (seen = F.version, seat(F));
    if (up || (cx - lx) ** 2 + (cz - lz) ** 2 > 16) { lx = cx; lz = cz; pack(cx, cz); }
  };
  return { object, update };
}
