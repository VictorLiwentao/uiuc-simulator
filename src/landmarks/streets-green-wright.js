// Green Street and Wright Street at eye level (round 9): the street furniture of the two busiest corridors, Green from
// Fourth Street to Goodwin and Wright from Springfield Avenue to Armory, and the Green & Wright crossing.
// Reference: Street View (May 2026) on Green at Sixth, Green by Shawarma Joint, Wright by Qdoba / Cocomero, Green by
// Altgeld, the Wright Street bus platforms by the Illini Union Bookstore, and the Green & Wright corner by the Alma
// Mater; a 2014 photosphere of the Green Street walk by Everitt.
//  - Campustown (Champaign side): a 5-6 m concrete walk with the brick-paver strip along the kerb (ground.js). The
//    street trees stand in black cast-iron grates; black slatted benches with their backs to the street, black
//    trash cans paired with blue-lidded recycling cans, round concrete bowls of flowers, a few newspaper boxes in
//    a row, scooter-parking boxes painted on the strip, bike corrals with locked city bikes, loading-zone signs,
//    and kerbside cafe tables inside black railings in front of the restaurants.
//  - Campus side (Urbana, Wright south of Green): a lawn strip between kerb and walk; benches and bins sit on
//    concrete pads in it, the lamps fly orange and navy ILLINOIS banners.
//  - MTD stops: red brick tactile platforms at the kerb, a white MTD info stela with a lit screen and route map by
//    each stop, a trash / recycling pair; the Illini Union stop on Green gets a second big glass shelter in line.
//  - Crossings: red truncated-dome panels at every ramp of the marked crossings, black bollards either side of the
//    ramps at the signalised corners, yellow push-button boxes with their PUSH BUTTON FOR WALK plates on the
//    signal poles.
//  - The Alma Mater corner: two raised planters (concrete with a limestone cap, shrubs and flowers) in the mouth of
//    the plaza strip, either side of the centre walk; the statue is untouched.
// Placement was solved offline (scratchpad r9/gw/work/gen.js) against the running game: every collider, door,
// lamp, tree, signal, meter, hydrant, bin, bus stop, bike rack and crossing; items keep 0.45 m off the kerb, off
// footpath ribbons on campus, off cycleways, clear of doors (2.8 m out, 7 m straight out) and crossings, and in
// Campustown leave at least 2 m of walk along the shop fronts.
// Cost: five meshes (painted metal, concrete, glass, signs + ground decals over one canvas atlas, lit screens).
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from '../env.js';
import { sheetTexture } from '../sheet.js';
import { GROUND, RIBBON } from '../layers.js';

export const meta = { name: 'Wright Street and Green Street streetscape', osm: [], detail: true };

// type -> flat [x dm, z dm, yaw mrad, param, ...]
const DATA = /*DATA*/{
  raised: [
    -1148,-3014,770,0,-1190,-2973,770,0,
  ],
  grate: [
    -5216,-3281,1585,0,-5336,-3383,5,0,-4755,-3160,1585,0,-4182,-3058,13,0,-4333,-3165,1603,0,-4068,-3415,-18,0,-3666,-3172,1573,0,-3870,-3172,1573,0,-3529,-3178,1573,0,-3938,-3298,1573,0,
    -3084,-3180,1573,0,-3463,-3304,1573,0,-3375,-3305,1573,0,-3349,-3165,1573,0,-2890,-3310,1573,0,-2663,-3400,3,0,-2790,-3008,32,0,-2032,-3194,1580,0,-2117,-3195,1580,0,-1514,-3541,-3121,0,
    -1516,-3651,-3121,0,-1524,-3775,-3071,0,-1530,-3887,-3071,0,-1817,-3196,1580,0,-1905,-3198,1580,0,-1822,-3328,1580,0,-1512,-2722,-33,0,1815,-3560,-1560,0,2165,-3569,-1560,0,3373,-3414,-1549,0,
  ],
  dome: [
    2647,-3407,23,30,2644,-3540,-3119,30,1325,-3331,-1545,30,1404,-3333,1596,30,2890,-3426,28,30,2887,-3544,-3114,30,2713,-3607,-1552,30,2822,-3610,1590,30,-5458,-3324,-1571,30,-5349,-3324,1571,30,
    1259,-3517,-3129,30,1261,-3399,12,30,1453,-3520,-3112,30,1456,-3403,29,30,1457,-3387,29,30,-1330,626,1571,30,-4170,-3156,-1558,30,-4081,-3158,1584,30,-4054,-3189,12,30,-4056,-3299,-3129,30,
    -4079,-3322,1583,30,-4169,-3321,-1559,30,-4219,-3292,3128,30,-4221,-3183,-14,30,-1403,-4524,1599,30,-1512,-4521,-1543,30,-1543,-5818,-1566,30,-1425,-5819,1576,30,-2781,-3300,-2302,30,-2670,-3200,840,30,
    -2777,-3194,-789,30,-2660,-3310,2352,30,-1479,-2028,-1564,30,-1365,-3406,1860,30,-1481,-3371,-1282,30,-1305,-3216,110,30,-1318,-3335,-3032,30,-1364,-3334,2401,30,2820,-3541,2416,30,2709,-3423,-790,30,
    2713,-3539,-2351,30,2827,-3425,790,30,-1441,-740,-1582,30,-1572,-4646,-3130,30,-1571,-4567,12,30,-1383,2110,818,30,-1450,2048,-2324,30,-1545,-3329,3115,30,-1548,-3211,-26,30,-1476,-3164,-1601,30,
    -1359,-3161,1541,30,-1425,464,-1579,30,-1334,465,1563,30,-1361,-3214,780,30,2716,-3361,-1559,30,2825,-3363,1582,30,-1492,513,-3119,30,-5349,-3118,1584,30,-5458,-3116,-1558,30,-5307,-3274,-3121,30,
    -5304,-3165,20,30,622,-3305,-1517,30,676,-3308,1624,30,1320,-3576,-1571,30,1399,-3576,1571,30,771,-3144,24,30,769,-3208,-3117,30,-1460,-1835,-1562,30,-1375,-1836,1580,30,-1363,-5889,-23,30,
    -1360,-5998,3119,30,-1615,-6002,3075,30,-1623,-5873,-66,30,-2679,-3326,1571,30,-2768,-3326,-1571,30,-2642,-3204,8,30,-2643,-3314,-3133,30,-2764,-3168,-1571,30,-2675,-3168,1571,30,-2809,-3300,-3105,30,
    -2805,-3192,37,30,-1489,-3214,-861,30,-1498,-3328,-2186,30,
  ],
  button: [
    -2775,-3182,3045,0,-2780,-3307,156,1,-2673,-3314,951,0,-2668,-3185,-2831,1,-1484,-3203,-3090,1,-1490,-3338,-367,1,-1355,-3343,-761,1,-1350,-3208,-2116,1,-5465,-3153,293,1,-5470,-3280,2794,1,
    -5343,-3285,1177,1,-5338,-3158,1915,1,2707,-3412,2814,1,2701,-3546,944,1,2828,-3553,-586,1,2834,-3417,-2465,1,-1413,-5876,1919,1,-1552,-5863,285,1,-1563,-6010,-1351,1,-1416,-6015,1212,1,
  ],
  bollard: [
    2669,-3403,0,0,2621,-3544,0,0,2666,-3545,0,0,2913,-3423,0,0,2868,-3421,0,0,2864,-3548,0,0,2909,-3550,0,0,2708,-3585,0,0,2708,-3630,0,0,2826,-3587,0,0,
    -5463,-3301,0,0,-5463,-3346,0,0,-5345,-3346,0,0,-5345,-3301,0,0,-1548,-5841,0,0,-1421,-5841,0,0,-2770,-3319,0,0,-2673,-3329,0,0,-1354,-3386,0,0,-1282,-3214,0,0,
    -1327,-3209,0,0,-1341,-3337,0,0,-1567,-3335,0,0,-1522,-3333,0,0,-1526,-3206,0,0,-1571,-3208,0,0,-1480,-3187,0,0,-1353,-3183,0,0,-1355,-3138,0,0,2711,-3339,0,0,
    2711,-3384,0,0,2829,-3385,0,0,-5345,-3140,0,0,-5463,-3139,0,0,-5284,-3279,0,0,-5327,-3161,0,0,-1386,-5885,0,0,-1383,-6003,0,0,-1338,-6002,0,0,-1592,-6005,0,0,
    -1601,-5867,0,0,-1646,-5870,0,0,-2675,-3348,0,0,-2773,-3303,0,0,-2620,-3200,0,0,-2665,-3200,0,0,-2665,-3319,0,0,-2620,-3319,0,0,-2769,-3190,0,0,-2782,-3188,0,0,
    -1489,-3349,0,0,
  ],
  platform: [
    -5332,-3088,-3134,12,-5290,-3274,-1556,12,-2847,-3176,1573,12,-2621,-3313,-1561,12,-1315,1652,-3102,12,-1444,-952,15,12,-1449,-1255,21,12,-1361,-1071,-3127,12,-823,-3389,-1469,22,-323,-3350,-1410,22,
    317,-3330,1780,22,1809,-3530,-1560,12,-1439,345,8,12,3440,-3422,1593,12,2504,-3404,1581,12,-1413,-5175,-3092,12,-1515,-4854,14,12,
  ],
  bins: [
    -2589,-3331,10,0,-1297,1683,-1531,0,-1462,-984,1586,0,-1468,-1287,1592,0,-1343,-1039,-1556,0,1775,-3548,11,0,-4307,-3176,32,0,-3575,-3160,2,0,-3505,-3185,2,0,-3390,-3160,2,0,
    -3285,-3161,2,0,-2307,-3199,20,1,-1967,-3202,20,1,-1742,-3203,20,0,-5070,-3284,-3127,0,-4895,-3311,-3127,0,-4835,-3312,-3127,0,-4720,-3314,-3127,0,-4595,-3316,-3127,0,-4410,-3318,-3127,0,
    -4385,-3319,-3127,0,-3890,-3304,-3139,0,-2419,-3320,-3121,0,-2269,-3322,-3121,0,-2179,-3323,-3121,0,-1969,-3324,-3121,0,-1914,-3324,-3121,0,-1799,-3326,-3121,0,-1759,-3329,-3121,0,-1315,1377,1581,1,
    -1333,-100,1578,1,-1347,-699,1585,1,-1365,-1613,1592,1,-1376,-2568,1580,1,-1344,-2828,1538,1,-1367,-4304,1580,1,-1410,-5290,1618,1,-1387,-5556,1589,1,-1436,1688,-1534,1,-1446,1243,-1560,1,
    -1452,753,-1560,1,-1426,683,-1560,1,-1464,-1571,-1549,1,-1487,-1977,-1559,1,-1491,-2833,-1604,0,-1482,-3011,-1552,1,-1516,-3576,-1550,0,-1523,-3837,-1501,0,-1540,-4282,-1562,0,-1541,-4422,-1562,0,
    -1542,-4487,-1562,0,-1530,-5174,-1523,1,-882,-3214,213,1,-395,-3193,163,1,91,-3273,227,1,774,-3362,16,1,2233,-3386,10,1,2493,-3390,10,1,2930,-3419,23,1,-948,-3375,-3128,1,
    -320,-3357,-2978,0,988,-3525,-3139,1,1901,-3566,-3131,1,2931,-3553,-3119,1,3103,-3583,-3118,1,3384,-3589,-3120,1,
  ],
  kiosk: [
    -1304,1599,-1531,0,-1459,-1006,1586,0,-1462,-1203,1592,0,-1349,-1123,-1556,0,-876,-3398,102,0,268,-3305,-2932,0,1757,-3543,11,0,-1437,397,1579,0,-1531,-4908,1585,0,
  ],
  shelter: [
    -281,-3376,161,0,
  ],
  pot: [
    -2673,-3377,1571,3,-4748,-3143,14,5,-3020,-3308,-3139,2,-2049,-3325,-3121,5,-1497,-2688,-1604,5,-1516,-3511,-1550,4,-172,-3389,-2915,1,
  ],
  basket: [
    -2587,-3204,1580,0,-2347,-3206,1580,3,-1509,-4100,-3133,5,-1511,-4340,-3133,3,-4167,-3462,-18,5,-5056,-3279,1585,2,-4816,-3283,-3128,7,-4576,-3286,1585,6,-4337,-3290,1603,1,-3856,-3189,1573,4,
    -3616,-3300,1573,4,-3376,-3301,1573,3,-3136,-3302,1573,4,-2896,-3302,1573,6,-1661,-3328,1589,5,-1482,-3394,-3121,2,-1487,-3634,-3121,4,-1469,-2615,-33,1,-1493,-3826,-3071,3,-2093,-3319,1580,1,
    -1853,-3321,1580,5,
  ],
  scoot: [
    -5188,-3137,14,5,-3990,-3305,-3139,0,-1494,-2763,-1604,1,-1542,-4357,-1562,0,
  ],
  bench: [
    -4963,-3159,14,8,-2512,-3194,20,15,-1642,-3203,19,14,-5265,-3287,-3127,14,-3835,-3306,-3139,11,-3485,-3308,-3139,7,-3325,-3306,-3139,13,-3070,-3309,-3139,7,-2554,-3321,-3121,8,-1301,1733,1608,10,
    -1322,579,1602,13,-1333,-265,1599,13,-1341,-542,1601,10,-1360,-1503,1592,13,-1365,-1878,1577,12,-1352,-2074,1582,12,-1347,-2379,1580,9,-1346,-2708,1538,9,-1347,-2963,1589,10,-1359,-3694,1591,13,
    -1352,-3834,1641,14,-1362,-4089,1580,14,-1392,-4564,1580,15,-1435,1933,-1625,13,-1421,1463,-1560,10,-1453,953,-1560,15,-1470,-1726,-1549,13,-1515,-2137,-1559,10,-1479,-2577,-1562,8,-1479,-2938,-1604,2,
    -1542,-4117,-1562,2,-1524,-4688,-1556,13,-664,-3214,101,8,-1071,-3208,14,12,-781,-3187,14,14,-641,-3213,14,11,-168,-3215,227,13,230,-3300,140,8,983,-3388,3,12,1183,-3363,3,10,
    1508,-3373,30,8,1803,-3402,10,12,1893,-3381,10,11,2118,-3385,10,10,3248,-3426,22,15,3458,-3402,22,13,-755,-3187,12,10,-924,-3211,14,11,65,-3539,-2915,9,348,-3543,-3002,8,
    647,-3523,-3126,8,812,-3549,-3126,14,1498,-3533,-3112,15,2546,-3550,-3131,14,3260,-3563,-3120,12,3579,-3596,-3120,14,
  ],
  news: [
    -4663,-3146,14,1,-4920,-3309,-3127,2,-3405,-3304,-3139,2,-1491,-3692,-1550,7,-1537,-4072,-1562,3,-1538,-4167,-1562,4,
  ],
  cafe: [
    -4373,-3170,14,5,-3790,-3156,2,2,-2082,-3200,20,1,-3585,-3309,-3139,2,-3170,-3310,-3139,7,-2945,-3310,-3139,6,
  ],
  lbike: [
    -3900,-3183,2,5,-5035,-3285,-3127,1,-1302,1970,1517,0,-1382,-3942,1641,3,-1452,-778,-1556,1,-1485,-2287,-1562,1,-1501,-2347,-1562,5,-1515,-3451,-1550,0,-1096,-3211,213,2,3032,-3420,23,1,
    1647,-3562,-3112,0,2121,-3569,-3131,7,
  ],
  load: [
    -2324,-3317,-3121,3,-2109,-3319,-3121,3,-1584,-3330,-3123,1,
  ],
  banner: [
    -1325,673,-3131,1,3584,-3437,-1549,1,-532,-3192,1577,1,-1340,-946,-3127,1,-1434,-292,-3113,1,-1357,-2091,12,1,-1404,-5883,-1534,1,-1383,-4536,-3133,1,-1299,-3338,-1554,1,259,-3540,-1556,1,
    -101,-3535,-1556,1,-194,-3221,1781,1,-1474,-1461,-3120,1,-1438,-609,-3111,1,-724,-3404,-1469,1,-1035,-3215,-1557,1,-407,-3462,-1174,1,557,-3380,1915,1,3115,-3411,-1547,1,-1353,-3114,19,1,
    -1520,-4798,-3127,1,-1525,-5156,-3094,1,-262,-3575,-1331,0,-1250,1556,-1460,0,-1294,-63,-3134,0,225,-3274,1781,0,2479,-3544,-1560,0,2234,-3589,-1560,0,1974,-3586,-1560,0,1714,-3584,-1541,0,
    -1482,-1628,-3120,0,-1478,-1108,-3127,0,-1471,-847,-3127,0,-1319,-1348,-3120,0,3323,-3384,-1549,0,375,-3338,1781,0,-1530,-4982,-3127,0,-1362,-4784,-3127,0,-1363,-5269,-3094,0,2674,-3190,14,0,
  ],
}/*END*/;

export function* build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group(); group.name = 'streets-green-wright';
  let seed = 4242;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // (a generator, delegated to from the build: it pauses every 8 items)
  const each = function* (type, fn) { const a = DATA[type]; if (!a) return; for (let i = 0; i < a.length; i += 4) { fn(a[i] / 10, a[i + 1] / 10, a[i + 2] / 1000, a[i + 3], i / 4); if ((i / 4) % 8 === 7) yield; } };

  // ---------------------------------------------------------------- geometry helpers (vertex coloured)
  const col = (g, hex) => kit.tint(g.index ? g.toNonIndexed() : g, hex);
  const bx = (w, h, d, x, y, z, hex) => col(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex);
  const cy = (r0, r1, h, x, y, z, hex, seg = 8) => col(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z), hex);
  const tube = (ax, ay, az, bx2, by, bz, r, hex, seg = 5) => {
    const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx2, by, bz), d = b.clone().sub(a), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return col(g.translate((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2), hex);
  };
  const ring = (r, t, x, y, z, hex, seg = 12) => col(new THREE.TorusGeometry(r, t, 3, seg).translate(x, y, z), hex);   // in the XY plane
  const place = (g, x, z, yaw, y = 0) => { const q = g.clone(); if (yaw) q.rotateY(yaw); return q.translate(x, y, z); };
  const mergeT = (parts) => mergeGeometries(parts.map(g => {
    const q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (!q.attributes.color) kit.tint(q, '#ffffff');
    return q;
  }));
  const L = { paint: [], stone: [], glass: [], tex: [], glow: [] };
  const BLACK = '#1c1e20', IRON = '#26292b', GALV = '#9a9fa2';

  // ---------------------------------------------------------------- the atlas: signs, screens and ground decals
  const AW = 1024, AH = 1024, cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
  const g2 = cv.getContext('2d');
  g2.fillStyle = '#808080'; g2.fillRect(0, 0, AW, AH);
  const slots = {};
  let sx = 0, sy = 0, rowH = 0;
  const slot = (name, w, h, draw) => {
    if (sx + w > AW) { sx = 0; sy += rowH + 4; rowH = 0; }
    const x = sx, y = sy; sx += w + 4; rowH = Math.max(rowH, h);
    g2.save(); g2.beginPath(); g2.rect(x, y, w, h); g2.clip(); draw(x, y, w, h); g2.restore();
    slots[name] = [(x + 0.5) / AW, 1 - (y + h - 0.5) / AH, (x + w - 0.5) / AW, 1 - (y + 0.5) / AH];
  };
  const FONT = (s, wgt = 800) => `${wgt} ${s}px "Helvetica Neue", Arial, sans-serif`;
  const COND = (s) => `700 ${s}px "Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  const text = (s, font, cx, cy2, maxW, color, align = 'center') => {
    g2.font = font; g2.fillStyle = color; g2.textAlign = align; g2.textBaseline = 'middle';
    const tw = g2.measureText(s).width; g2.save(); g2.translate(cx, cy2); if (tw > maxW) g2.scale(maxW / tw, 1); g2.fillText(s, 0, 0); g2.restore();
  };
  // tree grate: cast iron square, concentric slot rings around the trunk opening (mulch)
  slot('grate', 128, 128, (x, y, w, h) => {
    g2.fillStyle = '#26292b'; g2.fillRect(x, y, w, h);
    const cx = x + w / 2, cz = y + h / 2;
    g2.strokeStyle = '#0d0e0f'; g2.lineWidth = 3;
    for (let r = 26; r < 64; r += 9) for (let k = 0; k < 24; k++) { const a0 = k / 24 * Math.PI * 2 + (r % 2) * 0.1, a1 = a0 + Math.PI * 2 / 24 * 0.7; g2.beginPath(); g2.arc(cx, cz, r, a0, a1); g2.stroke(); }
    g2.strokeStyle = '#3a3d40'; g2.lineWidth = 3; g2.strokeRect(x + 2, y + 2, w - 4, h - 4);
    g2.beginPath(); g2.moveTo(cx, y); g2.lineTo(cx, y + h); g2.moveTo(x, cz); g2.lineTo(x + w, cz); g2.strokeStyle = '#33363a'; g2.lineWidth = 2; g2.stroke();
    g2.fillStyle = '#3b2a1e'; g2.beginPath(); g2.arc(cx, cz, 20, 0, Math.PI * 2); g2.fill();
    for (let k = 0; k < 60; k++) { g2.fillStyle = k % 2 ? '#4f3826' : '#2a1d14'; g2.fillRect(cx - 16 + rnd() * 32, cz - 16 + rnd() * 32, 3, 2); }
  });
  // truncated domes: red-brown panel, a grid of domes (3 rows x 15)
  slot('dome', 320, 64, (x, y, w, h) => {
    g2.fillStyle = '#7e3427'; g2.fillRect(x, y, w, h);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) {
      const cx = x + (i + 0.5) * w / 15, cz = y + (j + 0.5) * h / 3;
      const gr = g2.createRadialGradient(cx - 3, cz - 3, 1, cx, cz, 8); gr.addColorStop(0, '#c56a56'); gr.addColorStop(0.7, '#8d3c2e'); gr.addColorStop(1, '#5e241b');
      g2.fillStyle = gr; g2.beginPath(); g2.arc(cx, cz, 7.5, 0, Math.PI * 2); g2.fill();
    }
    g2.strokeStyle = '#4a1c15'; g2.lineWidth = 2; g2.strokeRect(x + 1, y + 1, w - 2, h - 2);
  });
  // MTD platform edge: a band of domes at the kerb, then red brick pavers (3 m of strip per tile)
  slot('platform', 256, 64, (x, y, w, h) => {
    g2.fillStyle = '#7a3428'; g2.fillRect(x, y, w, h);
    const dh = h * 0.42;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) {
      const cx = x + (i + 0.5) * w / 20, cz = y + (j + 0.5) * dh / 2;
      g2.fillStyle = '#a24b3b'; g2.beginPath(); g2.arc(cx, cz, 4.5, 0, Math.PI * 2); g2.fill();
      g2.fillStyle = '#c66a57'; g2.beginPath(); g2.arc(cx - 1, cz - 1, 2, 0, Math.PI * 2); g2.fill();
    }
    for (let j = 0; j < 4; j++) for (let i = -1; i < 18; i++) {
      const bw = w / 16, bh = (h - dh) / 4, px = x + i * bw + (j % 2) * bw / 2, pz = y + dh + j * bh;
      const s = 0.85 + rnd() * 0.3; g2.fillStyle = `rgb(${Math.round(140 * s)},${Math.round(62 * s)},${Math.round(46 * s)})`; g2.fillRect(px + 1, pz + 1, bw - 2, bh - 2);
    }
    g2.fillStyle = '#d6d0c4'; g2.fillRect(x, y, w, 2);
  });
  // concrete pad under benches and bins on the lawn
  slot('pad', 128, 64, (x, y, w, h) => {
    g2.fillStyle = '#a8a397'; g2.fillRect(x, y, w, h);
    for (let k = 0; k < 400; k++) { g2.fillStyle = rnd() < 0.5 ? '#9d988c' : '#b3aea2'; g2.fillRect(x + rnd() * w, y + rnd() * h, 2, 2); }
    g2.strokeStyle = '#7f7a70'; g2.lineWidth = 2; g2.strokeRect(x + 1, y + 1, w - 2, h - 2); g2.beginPath(); g2.moveTo(x + w / 2, y); g2.lineTo(x + w / 2, y + h); g2.stroke();
  });
  // scooter parking box painted on the strip
  slot('scoot', 256, 96, (x, y, w, h) => {
    g2.clearRect(x, y, w, h); g2.fillStyle = 'rgba(0,0,0,0)'; g2.fillRect(x, y, w, h);
    g2.strokeStyle = '#f2f2ee'; g2.lineWidth = 7; g2.strokeRect(x + 5, y + 5, w - 10, h - 10);
    text('SCOOTER PARKING', COND(30), x + w / 2, y + h / 2, w - 40, '#f2f2ee');
  });
  // banners: orange with ILLINOIS (vertical), navy with GO ILLINI
  const banner = (name, bg, fg, stripe, words) => slot(name, 64, 176, (x, y, w, h) => {
    g2.fillStyle = bg; g2.fillRect(x, y, w, h);
    g2.fillStyle = stripe; g2.fillRect(x, y + h - 22, w, 10); g2.fillRect(x, y + 10, w, 6);
    g2.save(); g2.translate(x + w / 2, y + h / 2 - 4); g2.rotate(Math.PI / 2);
    text(words, FONT(30), 0, 0, h - 44, fg); g2.restore();
  });
  banner('banA', '#e84a27', '#ffffff', '#13294b', 'ILLINOIS');
  banner('banB', '#13294b', '#ff7a45', '#e84a27', 'GO ILLINI');
  banner('banC', '#e84a27', '#13294b', '#ffffff', 'CAMPUSTOWN');
  // MTD stela: lit screen (next buses) and route map
  slot('screen', 128, 224, (x, y, w, h) => {
    g2.fillStyle = '#0d1a2e'; g2.fillRect(x, y, w, h);
    g2.fillStyle = '#ffd200'; g2.fillRect(x, y, w, 30); text('MTD', FONT(24), x + 34, y + 16, 60, '#13294b'); text('NEXT BUSES', COND(14), x + 92, y + 16, 64, '#13294b');
    const R = [['22', 'ILLINI', '#5a2d82', '2 min'], ['220', 'ILLINI', '#5a2d82', '5 min'], ['12', 'TEAL', '#008b8b', '7 min'], ['13', 'SILVER', '#a8a9ad', '9 min'], ['1', 'YELLOW', '#f2c500', '12 min'], ['5', 'GREEN', '#2e9b48', '14 min'], ['10', 'GOLD', '#c8a23c', '18 min']];
    R.forEach(([n, nm, c, t], i) => {
      const yy = y + 44 + i * 25; g2.fillStyle = c; g2.fillRect(x + 6, yy - 9, 26, 18);
      text(n, FONT(13), x + 19, yy, 24, '#0d1a2e'); text(nm, COND(14), x + 38, yy, 46, '#ffffff', 'left'); text(t, COND(14), x + w - 6, yy, 40, '#9fe2ff', 'right');
    });
  });
  yield;
  slot('map', 128, 224, (x, y, w, h) => {
    g2.fillStyle = '#f4f2ec'; g2.fillRect(x, y, w, h);
    g2.fillStyle = '#13294b'; g2.fillRect(x, y, w, 26); text('ROUTE MAP', COND(16), x + w / 2, y + 14, w - 10, '#ffffff');
    const C = ['#5a2d82', '#008b8b', '#f2c500', '#2e9b48', '#c8a23c', '#d0262e', '#1f5fae'];
    for (let k = 0; k < 7; k++) {
      g2.strokeStyle = C[k]; g2.lineWidth = 5; g2.beginPath();
      let px = x + 10 + rnd() * 20, pz = y + 36 + k * 6;
      g2.moveTo(px, pz);
      for (let s = 0; s < 5; s++) { if (s % 2) px += 18 + rnd() * 30; else pz += 18 + rnd() * 26; g2.lineTo(Math.min(px, x + w - 8), Math.min(pz, y + h - 26)); }
      g2.stroke();
    }
    g2.fillStyle = '#d0262e'; g2.beginPath(); g2.arc(x + w * 0.55, y + h * 0.5, 6, 0, Math.PI * 2); g2.fill();
    text('YOU ARE HERE', COND(11), x + w * 0.55, y + h * 0.5 + 14, 70, '#222');
    text('cumtd.com', COND(13), x + w / 2, y + h - 12, w - 10, '#13294b');
  });
  slot('mtdcap', 128, 32, (x, y, w, h) => { g2.fillStyle = '#ffd200'; g2.fillRect(x, y, w, h); text('MTD', FONT(24), x + w / 2, y + h / 2 + 1, w - 10, '#13294b'); });
  slot('poster', 128, 224, (x, y, w, h) => {
    const gr = g2.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#13294b'); gr.addColorStop(1, '#e84a27'); g2.fillStyle = gr; g2.fillRect(x, y, w, h);
    text('WELCOME', FONT(22), x + w / 2, y + 60, w - 14, '#ffffff'); text('BACK', FONT(30), x + w / 2, y + 92, w - 14, '#ffffff'); text('ILLINI', FONT(34), x + w / 2, y + 130, w - 14, '#ffd27a');
    text('Quad Day  Sunday', COND(14), x + w / 2, y + 190, w - 14, '#ffffff');
  });
  slot('push', 64, 96, (x, y, w, h) => {
    g2.fillStyle = '#f4f4f0'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#111'; g2.lineWidth = 2; g2.strokeRect(x + 2, y + 2, w - 4, h - 4);
    text('PUSH', FONT(15), x + w / 2, y + 16, w - 10, '#111'); text('BUTTON', FONT(11), x + w / 2, y + 30, w - 10, '#111'); text('FOR', FONT(10), x + w / 2, y + 42, w - 10, '#111');
    // walking figure
    g2.fillStyle = '#111'; g2.beginPath(); g2.arc(x + w / 2, y + 54, 4, 0, Math.PI * 2); g2.fill();
    g2.lineWidth = 4; g2.strokeStyle = '#111'; g2.beginPath(); g2.moveTo(x + w / 2, y + 59); g2.lineTo(x + w / 2 - 1, y + 73); g2.lineTo(x + w / 2 - 7, y + 85); g2.moveTo(x + w / 2 - 1, y + 73); g2.lineTo(x + w / 2 + 7, y + 85); g2.moveTo(x + w / 2 - 8, y + 66); g2.lineTo(x + w / 2 + 8, y + 64); g2.stroke();
  });
  slot('load', 96, 144, (x, y, w, h) => {
    g2.fillStyle = '#f6f6f2'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#c4161c'; g2.lineWidth = 4; g2.strokeRect(x + 3, y + 3, w - 6, h - 6);
    text('NO', FONT(20), x + w / 2, y + 22, w - 14, '#c4161c'); text('PARKING', FONT(16), x + w / 2, y + 42, w - 14, '#c4161c');
    text('LOADING', FONT(16), x + w / 2, y + 70, w - 14, '#c4161c'); text('ZONE', FONT(18), x + w / 2, y + 90, w - 14, '#c4161c');
    text('7AM - 11AM', COND(14), x + w / 2, y + 114, w - 14, '#222'); text('MON - SAT', COND(13), x + w / 2, y + 130, w - 14, '#222');
  });
  const NEWS = [['DAILY ILLINI', '#13294b', '#ff7a45'], ['NEWS-GAZETTE', '#c4161c', '#ffffff'], ['SMILE POLITELY', '#f2c500', '#222222'], ['FREE  APARTMENTS', '#2e7d45', '#ffffff'], ['BUZZ', '#1b1b1b', '#ffd200'], ['REAL ESTATE', '#f4f4f0', '#1f5fae']];
  NEWS.forEach(([s, bg, fg], i) => slot('news' + i, 96, 40, (x, y, w, h) => { g2.fillStyle = bg; g2.fillRect(x, y, w, h); text(s, COND(18), x + w / 2, y + h / 2, w - 8, fg); }));
  slot('menu', 64, 96, (x, y, w, h) => {
    g2.fillStyle = '#1f2a24'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#7a5a3c'; g2.lineWidth = 5; g2.strokeRect(x + 2, y + 2, w - 4, h - 4);
    text('OPEN', COND(16), x + w / 2, y + 18, w - 12, '#ffe08a');
    for (let k = 0; k < 5; k++) { g2.fillStyle = ['#f2f2ee', '#9fe2ff', '#ffb0a0'][k % 3]; g2.fillRect(x + 10, y + 34 + k * 11, 20 + rnd() * 24, 3); }
  });

  const tex = sheetTexture(cv, sy + rowH);

  // a textured quad (a slot) as non-indexed triangles: centre, yaw, size w (local x) x h; `up` = vertical (y) else flat (local z)
  const quadTex = (name, cx, y, cz, yaw, w, h, { up = false, flip = false, sub = null } = {}) => {
    const s = slots[name]; if (!s) return null;
    let [u0, v0, u1, v1] = s; if (sub) { const du = u1 - u0; u1 = u0 + du * sub[1]; u0 = u0 + du * sub[0]; }
    if (flip) [u0, u1] = [u1, u0];
    const hw = w / 2, hh = h / 2;
    const P = up ? [[-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0]] : [[-hw, 0, hh], [hw, 0, hh], [hw, 0, -hh], [-hw, 0, -hh]];
    const UV = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const c = Math.cos(yaw), sn = Math.sin(yaw), pos = [], uv = [];
    for (const k of [0, 1, 2, 0, 2, 3]) { const [px, py, pz] = P[k]; pos.push(cx + px * c + pz * sn, y + py, cz - px * sn + pz * c); uv.push(...UV[k]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return g;
  };
  // offset in a yawed frame
  const at = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

  // ---------------------------------------------------------------- templates (local: x along the kerb, +z away from the street)
  const T = {};
  // black slatted bench, back to the street, cast end frames and a centre arm
  {
    const p = [];
    for (let i = 0; i < 4; i++) p.push(bx(1.82, 0.035, 0.085, 0, 0.44, -0.12 + i * 0.105, IRON));
    for (let i = 0; i < 3; i++) p.push(col(new THREE.BoxGeometry(1.82, 0.075, 0.03).rotateX(-0.22).translate(0, 0.6 + i * 0.11, -0.25 - i * 0.022), IRON));
    for (const x of [-0.82, 0, 0.82]) {
      p.push(bx(0.05, 0.44, 0.06, x, 0, 0.14, BLACK), bx(0.05, 0.44, 0.06, x, 0, -0.2, BLACK), bx(0.05, 0.05, 0.42, x, 0.39, -0.03, BLACK));
      p.push(col(new THREE.BoxGeometry(0.05, 0.42, 0.05).rotateX(-0.22).translate(x, 0.66, -0.26), BLACK));
      if (x !== 0) p.push(bx(0.05, 0.04, 0.42, x, 0.68, 0.0, BLACK), bx(0.04, 0.24, 0.04, x, 0.45, 0.18, BLACK));
    }
    T.bench = mergeT(p);
  }
  // trash can (black, slatted look by a darker band) and a recycling can (blue lid) side by side
  const canG = (lid) => mergeT([
    cy(0.29, 0.27, 0.86, 0, 0.02, 0, '#202326', 9), cy(0.3, 0.3, 0.05, 0, 0.2, 0, '#2c3034', 9), cy(0.3, 0.3, 0.05, 0, 0.62, 0, '#2c3034', 9),
    cy(0.31, 0.31, 0.06, 0, 0.86, 0, lid, 9), col(new THREE.SphereGeometry(0.31, 9, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).translate(0, 0.92, 0), lid),
    bx(0.22, 0.09, 0.05, 0, 0.93, 0.26, '#0b0c0c'),
  ]);
  T.bins = mergeT([place(canG('#202326'), -0.38, 0, 0), place(canG('#1f5fae'), 0.38, 0, 0), bx(0.1, 0.03, 0.18, 0.38, 0.75, 0.29, '#f2f2ee')]);
  // round concrete bowl planter
  T.pot = mergeT([
    cy(0.62, 0.46, 0.5, 0, 0.08, 0, '#b9b3a6', 14), cy(0.46, 0.5, 0.08, 0, 0, 0, '#a9a397', 14), cy(0.64, 0.64, 0.06, 0, 0.58, 0, '#c7c1b4', 14),
    cy(0.56, 0.56, 0.02, 0, 0.6, 0, '#3a2a1e', 12),
  ]);
  // bollard: black post, cap and a reflective band
  T.bollard = mergeT([cy(0.1, 0.11, 0.85, 0, 0, 0, '#1f2123', 8), col(new THREE.SphereGeometry(0.1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.85, 0), '#1f2123'), cy(0.105, 0.105, 0.06, 0, 0.66, 0, '#e8e6dc', 8), cy(0.14, 0.14, 0.03, 0, 0, 0, '#2a2c2e', 8)]);
  // newspaper box (one; coloured per instance)
  const newsBox = (hex) => mergeT([
    bx(0.44, 0.58, 0.4, 0, 0.42, 0, hex), bx(0.46, 0.05, 0.42, 0, 1.0, 0, hex), bx(0.34, 0.24, 0.01, 0, 0.66, 0.205, '#1b2126'),
    bx(0.1, 0.06, 0.02, 0.12, 0.54, 0.205, '#c9ccce'),
    ...[[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]].map(([x, z]) => bx(0.03, 0.42, 0.03, x, 0, z, '#2b2d2f')),
  ]);
  // e-scooter (generic, no branding): deck, stem, bars, two small wheels; along local z
  const scooterG = (hex) => mergeT([
    bx(0.17, 0.05, 0.78, 0, 0.1, 0, '#222527'), bx(0.15, 0.015, 0.6, 0, 0.15, -0.02, '#3b3f42'),
    cy(0.11, 0.11, 0.05, 0, 0, 0, '#111', 8).rotateZ(Math.PI / 2).translate(0.025, 0.11, 0.42), cy(0.11, 0.11, 0.05, 0, 0, 0, '#111', 8).rotateZ(Math.PI / 2).translate(0.025, 0.11, -0.4),
    tube(0, 0.12, 0.42, 0, 1.0, 0.47, 0.03, hex, 6), tube(-0.24, 1.0, 0.47, 0.24, 1.0, 0.47, 0.018, '#1b1b1b', 5),
    bx(0.12, 0.07, 0.07, 0, 0.93, 0.47, hex), bx(0.17, 0.04, 0.22, 0, 0.17, -0.42, hex),
  ]);
  // city bike (low poly) along local z, upright; rims in the YZ plane
  const bikeG = (hex) => {
    const p = [], r = 0.33, wb = 0.52;
    for (const z of [-wb, wb]) { const t = ring(r, 0.022, 0, 0, 0, '#141516', 12); t.rotateY(Math.PI / 2); t.translate(0, r, z); p.push(t); p.push(tube(0, r, z - 0.02, 0, r, z + 0.02, 0.04, '#7c8287', 6)); }
    const BB = [0, 0.3, 0.02], ST = [0, 0.86, -0.18], HT = [0, 0.86, 0.36], RA = [0, r, -wb], FA = [0, r, wb];
    const T2 = (a, b, rr = 0.022) => p.push(tube(a[0], a[1], a[2], b[0], b[1], b[2], rr, hex, 5));
    T2(BB, ST); T2(BB, HT); T2(ST, HT); T2(BB, RA); T2(ST, RA, 0.016); T2(HT, FA, 0.02); T2([0, 0.86, 0.36], [0, 1.0, 0.33]);
    p.push(tube(-0.27, 1.02, 0.3, 0.27, 1.02, 0.3, 0.016, '#1b1b1b', 5));
    p.push(bx(0.13, 0.05, 0.25, 0, 0.92, -0.22, '#1b1b1b'), tube(0, 0.86, -0.18, 0, 0.92, -0.22, 0.015, '#7c8287', 4));
    p.push(bx(0.16, 0.02, 0.4, 0, 0.66, -0.36, '#2a2c2e'));   // rear rack
    return mergeT(p);
  };
  const BIKE_COLS = ['#1d4f8f', '#b23a2e', '#2e6b46', '#d8d4c8', '#222426', '#6b4aa0', '#c9a227', '#3d8fb0', '#8c8f92', '#a8322e'];
  const bikes = BIKE_COLS.map(bikeG);
  const SCOOT_COLS = ['#1aa39a', '#1aa39a', '#2a7fd4', '#1aa39a'];
  const scooters = SCOOT_COLS.map(scooterG);
  // staple (inverted U), galvanised, along local x
  T.staple = mergeT([tube(-0.3, 0, 0, -0.3, 0.72, 0, 0.03, '#202224', 6), tube(0.3, 0, 0, 0.3, 0.72, 0, 0.03, '#202224', 6), tube(-0.3, 0.72, 0, -0.22, 0.82, 0, 0.03, '#202224', 5), tube(-0.22, 0.82, 0, 0.22, 0.82, 0, 0.03, '#202224', 5), tube(0.22, 0.82, 0, 0.3, 0.72, 0, 0.03, '#202224', 5)]);
  // cafe table (round metal top) and two chairs
  const chair = () => mergeT([bx(0.4, 0.035, 0.4, 0, 0.44, 0, BLACK), col(new THREE.BoxGeometry(0.4, 0.36, 0.025).rotateX(-0.1).translate(0, 0.67, -0.2), BLACK),
    ...[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z]) => bx(0.025, 0.44, 0.025, x, 0, z, BLACK))]);
  const CH = chair();
  T.table = mergeT([cy(0.36, 0.36, 0.03, 0, 0.72, 0, '#2b2e30', 14), cy(0.03, 0.03, 0.72, 0, 0, 0, BLACK, 6), cy(0.22, 0.24, 0.03, 0, 0, 0, BLACK, 8), place(CH, 0, -0.6, 0), place(CH, 0, 0.6, Math.PI)]);
  const UMB = ['#13294b', '#e84a27', '#2e6b46', '#f2efe6', '#8c1d18'];
  const umbG = (hex) => mergeT([cy(0.022, 0.022, 2.25, 0, 0.72, 0, '#d8d8d4', 6), cy(0.03, 1.15, 0.42, 0, 2.55, 0, hex, 10), cy(1.15, 1.13, 0.1, 0, 2.47, 0, hex, 10)]);
  // railing panel (black), length along x, posts at the ends
  const railG = (len) => { const p = [bx(len, 0.04, 0.04, 0, 0.92, 0, BLACK), bx(len, 0.03, 0.03, 0, 0.12, 0, BLACK)]; for (let u = -len / 2; u <= len / 2 + 1e-3; u += len / Math.max(1, Math.round(len / 1.2))) p.push(bx(0.05, 0.96, 0.05, u, 0, 0, BLACK)); for (let u = -len / 2 + 0.2; u < len / 2 - 0.05; u += 0.2) p.push(bx(0.018, 0.8, 0.018, u, 0.12, 0, BLACK)); return mergeT(p); };
  // MTD info stela: plinth, slim white body, screen one face, route map the other, the yellow MTD cap
  T.kiosk = mergeT([bx(0.66, 0.08, 0.34, 0, 0, 0, '#8d877c'), bx(0.56, 2.15, 0.24, 0, 0.08, 0, '#e9ebea'), bx(0.6, 0.06, 0.28, 0, 2.23, 0, '#2d3236'), bx(0.5, 0.06, 0.2, 0, 0.6, 0, '#c9cccd')]);
  // loading-zone post
  T.load = mergeT([cy(0.035, 0.035, 2.6, 0, 0, 0, '#8f9496', 8), cy(0.05, 0.05, 0.04, 0, 2.6, 0, '#8f9496', 8)]);
  // push-button box and its plate (offset onto the pole face in instancing)
  T.button = mergeT([bx(0.12, 0.17, 0.08, 0, 1.0, 0, '#e2b100'), cy(0.035, 0.035, 0.03, 0, 0, 0, '#1a1a1a', 10).rotateX(Math.PI / 2).translate(0, 1.07, 0.05), bx(0.03, 0.03, 0.03, 0, 1.25, -0.02, '#2b2d2f')]);
  // the extra big shelter (same build as the street-life shelters, glass apart)
  const FR = '#2d3236';
  const shelterP = []; const shelterGl = [];
  for (const [x, z] of [[-1.75, -0.7], [1.75, -0.7], [-1.75, 0.55], [1.75, 0.55]]) shelterP.push(bx(0.07, 2.4, 0.07, x, 0, z, FR));
  shelterP.push(col(new THREE.BoxGeometry(3.9, 0.09, 1.75).rotateX(0.05).translate(0, 2.45, -0.05), FR));
  shelterP.push(bx(3.5, 0.05, 0.05, 0, 0.3, -0.7, FR), bx(3.5, 0.05, 0.05, 0, 2.1, -0.7, FR));
  shelterP.push(bx(0.05, 1.72, 1.17, 1.76, 0.29, -0.12, FR));
  shelterP.push(bx(2.1, 0.05, 0.38, -0.2, 0.45, -0.45, '#3b3f42'), bx(0.05, 0.45, 0.3, -1.1, 0, -0.45, FR), bx(0.05, 0.45, 0.3, 0.7, 0, -0.45, FR));
  shelterP.push(bx(3.7, 0.12, 0.05, 0, 2.24, 0.82, '#13294b'));
  T.shelter = mergeT(shelterP);
  shelterGl.push(bx(3.5, 1.75, 0.02, 0, 0.33, -0.7, '#ffffff'), bx(0.02, 1.75, 1.1, -1.75, 0.33, -0.12, '#ffffff'));
  T.shelterGlass = mergeT(shelterGl);
  // raised planter at the Alma Mater: concrete walls, limestone cap, soil (5.6 x 1.3 x 0.55)
  T.raised = mergeT([bx(1.3, 0.5, 5.6, 0, 0, 0, '#bdb7aa'), bx(1.42, 0.07, 5.72, 0, 0.5, 0, '#ddd5c2'), bx(1.1, 0.032, 5.4, 0, 0.555, 0, '#3a2a1e'), bx(1.36, 0.04, 5.66, 0, 0, 0, '#9d978b')]);
  // flowers: a dark-green leafy mound with bedding plants dotted over it, each a small card (green at the foot, the
  // bloom colour at the top) under a little six-petal head facing up (pale eye, coloured rim); vertex colours only
  const FLOWER = ['#e23c5a', '#f2a03a', '#f4e04a', '#c04ac8', '#f4f2ee', '#e8566c', '#ff8a3d'];
  const mound = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
  const flowers = (x, y, z, rad, n, hexes) => {
    const P = [], N = [], C = [], c0 = new THREE.Color(), c1 = new THREE.Color(), c2 = new THREE.Color(), leaf = new THREE.Color('#1f3c17'), stem = new THREE.Color('#2f5a24'), eye = new THREE.Color('#fff1b8');
    const v = (px, py, pz, nx, ny, nz, c) => { P.push(px, py, pz); N.push(nx, ny, nz); C.push(c.r, c.g, c.b); };
    // the mound: a lumpy low dome of leaves (its lower half sunk in the soil), lit mostly from above
    const MH = 0.17, R = rad + 0.08, mp = mound.attributes.position, lump = (ux, uy, uz) => 0.75 + 0.5 * Math.abs(Math.sin(ux * 13.1 + uy * 7.3 + uz * 9.7 + x * 3.1));
    for (let i = 0; i < mp.count; i++) {
      const ux = mp.getX(i), uy = mp.getY(i), uz = mp.getZ(i), k = lump(ux, uy, uz);   // the same lump for a shared corner: no cracks
      c0.copy(leaf).multiplyScalar(0.7 + 0.5 * Math.max(0, uy) * (k - 0.5));
      v(x + ux * R * (0.85 + 0.15 * k), y - 0.04 + Math.max(uy, -0.3) * MH * k, z + uz * R * (0.85 + 0.15 * k), ux * 0.6, 1, uz * 0.6, c0);
    }
    for (let k = 0, m = n * 2; k < m; k++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * rad, fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr;
      const base = y - 0.04 + MH * 0.8 * Math.sqrt(Math.max(0, 1 - (rr / R) ** 2)) - 0.03, top = base + 0.07 + rnd() * 0.07;
      c1.set(hexes[Math.floor(rnd() * hexes.length)]); c2.copy(c1).lerp(eye, 0.35); c0.copy(c1).multiplyScalar(0.8);
      // the card, both faces
      const t = rnd() * Math.PI, cx = Math.cos(t), cz = Math.sin(t), wb = 0.012, wt = 0.03;
      const q = [[fx - cx * wb, base, fz - cz * wb, stem], [fx + cx * wb, base, fz + cz * wb, stem], [fx + cx * wt, top, fz + cz * wt, c0], [fx - cx * wt, top, fz - cz * wt, c0]];
      for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const j of [i0, i1, i2]) v(q[j][0], q[j][1], q[j][2], 0, 1, 0, q[j][3]);
      // the head: six petals round a pale eye, facing up
      const hr = 0.05 + rnd() * 0.028, ro = rnd() * Math.PI;
      for (let i = 0; i < 6; i++) {
        const a0 = ro + i / 6 * Math.PI * 2, a1 = ro + (i + 1) / 6 * Math.PI * 2, r0 = i % 2 ? hr * 0.75 : hr, r1 = i % 2 ? hr : hr * 0.75;
        v(fx, top + 0.012, fz, 0, 1, 0, c2); v(fx + Math.cos(a1) * r1, top, fz + Math.sin(a1) * r1, 0, 1, 0, c1); v(fx + Math.cos(a0) * r0, top, fz + Math.sin(a0) * r0, 0, 1, 0, c1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    L.paint.push(g);
  };

  // ---------------------------------------------------------------- instancing
  const ON = GROUND.on(RIBBON.crossing);   // laid on the walks and landings (0.035 was under them: they showed only where they stuck out over the grass)
  const decal = (name, x, z, yaw, w, d, y = ON, sub = null) => { const g = quadTex(name, x, y, z, yaw, w, d, { sub }); if (g) L.tex.push(g); };
  // tree grates (existing trees: p 0; new young trees get theirs with p 1)
  yield* each('grate', (x, z, yaw) => decal('grate', x, z, yaw, 1.5, 1.5, ON));
  yield* each('tree', (x, z, yaw, p) => kit.tree(x, 0, z, 5.2 + (p % 4) * 0.6, p % 3 === 0 ? 'locust' : 'orn'));
  // dome panels at the crossing landings, a little narrower than the landing (2.5 m)
  yield* each('dome', (x, z, yaw, p) => decal('dome', x, z, yaw, Math.min(2.3, p / 10 || 2), 0.6, ON));
  yield;
  // MTD platform strips: 3 m tiles along the kerb
  yield* each('platform', (x, z, yaw, p) => {
    const len = p, n = Math.max(1, Math.round(len / 3)), tl = len / n;
    for (let k = 0; k < n; k++) { const [px, pz] = at(x, z, yaw, 0, -len / 2 + tl * (k + 0.5)); decal('platform', px, pz, yaw + Math.PI / 2, tl, 0.9, GROUND.on(ON)); }
  });
  yield* each('bench', (x, z, yaw, p) => {
    L.paint.push(place(T.bench, x, z, yaw));
    if (p >= 8) decal('pad', x, z, yaw, 2.5, 1.4, ON);
    kit.collideBox(x, z, 1.9, 0.6, -yaw, 0.8);
  });
  yield;
  yield* each('bins', (x, z, yaw, p) => {
    L.paint.push(place(T.bins, x, z, yaw));
    if (p === 1) decal('pad', x, z, yaw, 1.8, 1.0, ON);
    for (const s of [-1, 1]) { const [cx, cz] = at(x, z, yaw, 0.38 * s, 0); kit.collideCircle(cx, cz, 0.3, 1.0); }
  });
  yield* each('pot', (x, z, yaw, p) => {
    L.stone.push(place(T.pot, x, z, yaw));
    kit.shrub(x, 0.6, z, 0.45 + (p % 3) * 0.1, 0.9, p % 2 ? [1.05, 1.1, 0.9] : null);
    flowers(x, 0.6, z, 0.5, 9, [FLOWER[p % FLOWER.length], FLOWER[(p + 3) % FLOWER.length], '#f4f2ee']);
    kit.collideCircle(x, z, 0.62, 0.65);
  });
  yield* each('bollard', (x, z) => { L.paint.push(place(T.bollard, x, z, 0)); kit.collideCircle(x, z, 0.11, 0.9); });
  yield;
  yield* each('news', (x, z, yaw, p) => {
    const n = 2 + (p % 3);
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 0.52, [cx, cz] = at(x, z, yaw, off, 0), ni = (p + k * 2) % NEWS.length;
      L.paint.push(place(newsBox(NEWS[ni][1]), cx, cz, yaw));
      const [fx, fz] = at(x, z, yaw, off, 0.212);
      const g = quadTex('news' + ni, fx, 0.98, fz, yaw, 0.4, 0.1, { up: true }); if (g) L.tex.push(g);
    }
    kit.collideBox(x, z, n * 0.52, 0.45, -yaw, 1.05);
  });
  yield* each('scoot', (x, z, yaw, p) => {
    // the painted box across the strip, scooters standing in it, nose to the street
    decal('scoot', x, z, yaw, 2.8, 1.05, ON);
    const n = 2 + (p % 3);
    for (let k = 0; k < n; k++) { const [cx, cz] = at(x, z, yaw, -1.0 + k * 0.62 + rnd() * 0.08, 0); L.paint.push(place(scooters[(p + k) % scooters.length], cx, cz, yaw + Math.PI + (rnd() - 0.5) * 0.18)); }
    kit.collideBox(x, z, 2.8, 1.0, -yaw, 1.0);
  });
  yield* each('load', (x, z, yaw) => {
    L.paint.push(place(T.load, x, z, yaw));
    const [fx, fz] = at(x, z, yaw, 0, 0.045);
    for (const s of [0, Math.PI]) { const g = quadTex('load', fx, 2.15, fz, yaw + s, 0.45, 0.68, { up: true, flip: false }); if (g) L.tex.push(g); }
    kit.collideCircle(x, z, 0.06, 2.6);
  });
  // bike corrals: 2-3 staples across the strip, city bikes locked to them
  yield* each('lbike', (x, z, yaw, p) => {
    const n = 2 + (p % 2);
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 0.95, [cx, cz] = at(x, z, yaw, off, 0);
      L.paint.push(place(T.staple, cx, cz, yaw + Math.PI / 2));
      for (const sd of [-1, 1]) {
        if (rnd() < 0.3) continue;
        const [bx2, bz2] = at(x, z, yaw, off + sd * 0.18, (rnd() - 0.5) * 0.15);
        L.paint.push(place(bikes[Math.floor(rnd() * bikes.length)], bx2, bz2, yaw + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.12));
      }
    }
    kit.collideBox(x, z, n * 0.95 + 0.2, 1.9, -yaw, 1.0);
  });
  yield;
  // kerbside cafe: a railed patio with tables, a parasol on some, a planter at each kerb corner
  yield* each('cafe', (x, z, yaw, p) => {
    const LEN = 4.2, DEP = 1.45;
    for (const [lx, lz, ry, len] of [[0, -DEP / 2, 0, LEN], [-LEN / 2, 0, Math.PI / 2, DEP], [LEN / 2, 0, Math.PI / 2, DEP]]) { const [cx, cz] = at(x, z, yaw, lx, lz); L.paint.push(place(railG(len), cx, cz, yaw + ry)); }
    for (const sd of [-1, 1]) { const [cx, cz] = at(x, z, yaw, sd * 1.25, DEP / 2 - 0.05); L.paint.push(place(railG(1.6), cx, cz, yaw)); }
    for (let k = 0; k < 3; k++) {
      const [cx, cz] = at(x, z, yaw, -1.4 + k * 1.4, 0.05);
      L.paint.push(place(T.table, cx, cz, yaw + Math.PI / 2 + (rnd() - 0.5) * 0.4));
      if ((p + k) % 3 === 1) L.paint.push(place(umbG(UMB[(p + k) % UMB.length]), cx, cz, 0));
    }
    // the menu board reads the right way round from both sides: a face each way, the back one just behind
    const [mx, mz] = at(x, z, yaw, 0, DEP / 2 + 0.35);
    for (const f of [0, Math.PI]) { const [qx, qz] = at(mx, mz, yaw + f, 0, 0.008); const g = quadTex('menu', qx, 0.55, qz, yaw + f, 0.5, 0.75, { up: true }); if (g) L.tex.push(g); }
    L.paint.push(place(bx(0.56, 0.04, 0.05, 0, 0.92, 0, '#4a3a2a'), mx, mz, yaw), place(bx(0.04, 0.95, 0.04, -0.24, 0, -0.03, '#4a3a2a'), mx, mz, yaw), place(bx(0.04, 0.95, 0.04, 0.24, 0, -0.03, '#4a3a2a'), mx, mz, yaw));
    kit.collideBox(x, z, LEN, DEP, -yaw, 1.0);
  });
  yield* each('kiosk', (x, z, yaw) => {
    L.paint.push(place(T.kiosk, x, z, yaw));
    const [fx, fz] = at(x, z, yaw, 0, 0.125), [bx2, bz2] = at(x, z, yaw, 0, -0.125);
    const s1 = quadTex('map', fx, 1.45, fz, yaw, 0.46, 0.8, { up: true }); if (s1) L.glow.push(s1);
    const s2 = quadTex('screen', bx2, 1.45, bz2, yaw + Math.PI, 0.46, 0.8, { up: true }); if (s2) L.glow.push(s2);
    for (const [px, pz, py] of [[fx, fz, 0], [bx2, bz2, Math.PI]]) { const g = quadTex('mtdcap', px, 2.06, pz, yaw + py, 0.5, 0.13, { up: true }); if (g) L.tex.push(g); }
    kit.collideBox(x, z, 0.6, 0.3, -yaw, 2.3);
  });
  yield* each('shelter', (x, z, yaw) => {
    L.paint.push(place(T.shelter, x, z, yaw)); L.glass.push(place(T.shelterGlass, x, z, yaw));
    const [px, pz] = at(x, z, yaw, 1.76, -0.12);
    for (const s of [1, -1]) { const g = quadTex('poster', px + Math.cos(yaw) * 0.05 * s, 1.15, pz - Math.sin(yaw) * 0.05 * s, yaw + s * Math.PI / 2, 1.05, 1.6, { up: true }); if (g) L.glow.push(g); }
    const [cx, cz] = at(x, z, yaw, 0, -0.1); kit.collideBox(cx, cz, 3.8, 1.6, -yaw, 2.5);
  });
  yield;
  // push buttons on the signal poles: on the face toward the crossing (pole radius ~0.19 or 0.1 at 1 m)
  yield* each('button', (x, z, yaw, p) => {
    const r = p ? 0.2 : 0.11, [cx, cz] = at(x, z, yaw, 0, r + 0.04);
    L.paint.push(place(T.button, cx, cz, yaw));
    const [sx2, sz2] = at(x, z, yaw, 0, r + 0.025); const g = quadTex('push', sx2, 1.42, sz2, yaw, 0.23, 0.34, { up: true }); if (g) L.tex.push(g);
  });
  // banners on the lamp posts: a bracket and a cloth panel facing along the street, both sides of the post
  yield* each('banner', (x, z, yaw, p, i) => {
    const cobra = p === 1, y0 = cobra ? 4.3 : 2.55, h = cobra ? 1.7 : 1.15, w = cobra ? 0.6 : 0.42, r = cobra ? 0.15 : 0.075;
    const kind = (x < -150 && z > -345 && z < -300) ? 'banC' : (i % 2 ? 'banA' : 'banB');
    for (const s of [-1, 1]) {
      // brackets: across the street direction (local x across = yaw +90)
      const [ax1, az1] = at(x, z, yaw, s * (r + w / 2 + 0.05), 0);
      L.paint.push(place(bx(w + 0.12, 0.035, 0.035, 0, 0, 0, BLACK), ax1, az1, yaw, y0 + h), place(bx(w + 0.12, 0.03, 0.03, 0, 0, 0, BLACK), ax1, az1, yaw, y0));
      for (const f of [0, Math.PI]) { const [qx, qz] = at(ax1, az1, yaw + f, 0, 0.012); const g = quadTex(s < 0 ? kind : (kind === 'banA' ? 'banB' : kind === 'banB' ? 'banA' : kind), qx, y0 + h / 2, qz, yaw + f, w, h - 0.06, { up: true }); if (g) L.tex.push(g); }
    }
  });
  // hanging flower baskets on the Campustown lamps: a scrolled bracket along the street, three chains, a coir bowl
  // overflowing with petunias and trailing green
  const ball = new THREE.IcosahedronGeometry(0.3, 1), blossom = new THREE.OctahedronGeometry(0.06, 0);
  yield;
  yield* each('basket', (x, z, yaw, p, i) => {
    const sd = i % 2 ? 1 : -1, L2 = 0.62;
    const parts = [bx(0.035, 0.035, L2, 0, 4.85, sd * L2 / 2, BLACK), tube(0, 4.55, 0, 0, 4.85, sd * 0.32, 0.014, BLACK, 4),
      cy(0.07, 0.07, 0.05, 0, 4.82, 0, BLACK, 8)];
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; parts.push(tube(0, 4.85, sd * L2, Math.cos(a) * 0.22, 4.45, sd * L2 + Math.sin(a) * 0.22, 0.006, BLACK, 3)); }
    parts.push(col(new THREE.SphereGeometry(0.26, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 4.47, sd * L2), '#3a2f22'));
    for (const g of parts) L.paint.push(place(g, x, z, yaw));
    // the planting: a dark leafy mound, blossoms studded over its top and sides, a few trailing strands
    const cx0 = 0, cy0 = 4.52, cz0 = sd * L2;
    const leafy = ball.index ? ball.clone().toNonIndexed() : ball.clone(), lp = leafy.attributes.position;
    for (let k = 0; k < lp.count; k++) { const f = 0.85 + rnd() * 0.3, y = lp.getY(k); lp.setXYZ(k, lp.getX(k) * f, y * f * (y < 0 ? 1.25 : 0.75), lp.getZ(k) * f); }
    leafy.computeVertexNormals(); L.paint.push(place(col(leafy.translate(cx0, cy0, cz0), '#2f5222'), x, z, yaw));
    const BLOOM = [['#e0287a', '#f4f2ee'], ['#c41e3a', '#f39ac0'], ['#7b3fa8', '#f4f2ee'], ['#ff5f8a', '#c41e3a']][p % 4];
    for (let k = 0; k < 34; k++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, y = Math.max(-0.55, u * 0.9), rr = Math.sqrt(1 - y * y);
      const px = cx0 + Math.cos(a) * rr * 0.36, py = cy0 + y * (y < 0 ? 0.42 : 0.27), pz = cz0 + Math.sin(a) * rr * 0.36;
      L.paint.push(place(col(blossom.clone().translate(px, py, pz), BLOOM[k % 5 === 0 ? 1 : 0]), x, z, yaw));
    }
    for (let k = 0; k < 5; k++) { const a = rnd() * Math.PI * 2, r0 = 0.3; L.paint.push(place(col(new THREE.CylinderGeometry(0.05, 0.02, 0.45 + rnd() * 0.3, 4).translate(cx0 + Math.cos(a) * r0, cy0 - 0.45, cz0 + Math.sin(a) * r0), '#3a6328'), x, z, yaw)); }
  });
  yield;
  // the raised planters at the Alma Mater
  yield* each('raised', (x, z, yaw) => {
    L.stone.push(place(T.raised, x, z, yaw));
    for (let t = -2.2; t <= 2.21; t += 1.1) { const [cx, cz] = at(x, z, yaw, (rnd() - 0.5) * 0.3, t); kit.shrub(cx, 0.56, cz, 0.55 + rnd() * 0.25, 0.9, [0.85, 0.95, 0.85]); }
    for (let t = -2.4; t <= 2.4; t += 0.8) { const [cx, cz] = at(x, z, yaw, 0, t); flowers(cx, 0.56, cz, 0.4, 5, ['#e23c5a', '#f4e04a', '#f2a03a', '#f4f2ee']); }
    kit.collideBox(x, z, 1.42, 5.72, -yaw, 0.57);
  });

  // ---------------------------------------------------------------- meshes
  const mats = {
    paint: kit.material({ color: '#ffffff', kind: 5, rough: 0.62, metal: 0.18, vertexColors: true }),
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true }),
  };
  if (L.paint.length) group.add(yield* kit.mergeSteps(L.paint, mats.paint));
  if (L.stone.length) group.add(yield* kit.mergeSteps(L.stone, mats.stone));
  if (L.glass.length) {
    const gm = fogify(new THREE.MeshStandardMaterial({ color: '#b9d2da', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false, vertexColors: true }));
    const m = yield* kit.mergeSteps(L.glass, gm, { shadow: false }); m.renderOrder = 1; group.add(m);
  }
  const texMat = fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.0, alphaTest: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const glowMat = fogify(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3, roughness: 0.4, metalness: 0.0 }));
  const texMesh = (gs, mat) => {
    const m = kit.merge(gs, mat, { shadow: false }); m.castShadow = false; m.receiveShadow = true; return m;
  };
  if (L.tex.length) group.add(texMesh(L.tex, texMat));
  if (L.glow.length) group.add(texMesh(L.glow, glowMat));
  group.userData.streetsGreenWright = Object.fromEntries(Object.entries(DATA).map(([k, a]) => [k, a.length / 4]));

  const update = () => { const n = U.uNight ? U.uNight.value : 0; glowMat.emissiveIntensity = 0.3 + 1.1 * n; };
  return { object: group, update };
}
