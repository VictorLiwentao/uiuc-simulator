// Campustown: the high-rises and storefronts of Green Street (Champaign) between Fourth Street and Wright Street,
// modelled from Wikimedia Commons photos, the developers' galleries (Clayco for HERE, GMH for The Dean) and street
// level views (May 2026). Every outline is the building's OSM footprint.
//  - 309 Green (2009, 24 storeys, 82 m): a white six-level podium of parking bands over a glazed ground floor, an
//    amenity floor of blue-green glass and a pool deck; on it two slabs, the taller with a white egg-crate frame of
//    recessed balconies on the south and white panels with dark ribbon windows and a blue glass corner elsewhere,
//    the lower one with cantilevered balconies over blue glass.
//  - HERE Champaign (2015, 27 levels, 81 m; OSM's 16 m is wrong): a podium of automated parking clad in a dark
//    barcode of grey and blue panels, a two-storey glass fitness box on the Green/Fourth corner over recessed shops
//    behind concrete columns; the tower above in light grey metal panels with a scatter of light-blue, blue, white
//    and dark-grey strips around punched windows, concrete bands every two levels (the suites are split-level).
//  - Skyline Tower (2014, 14 storeys, 52 m): white-framed glass on a dark two-storey curtain wall over white-faced
//    shops (Gameday Spirit on the 6th Street corner, the Skyline Tower lettering, Bankier's office); a white frame
//    box at the fourth floor and angled white struts fanning up from it at the corner; a solid cream band and a
//    glazed stair on the 6th Street face.
//  - The Dean Campustown (17 storeys, 51 m): charcoal metal panels with pilaster ribs, paired punched windows, a
//    terracotta-red panel band down the 6th Street face, a two-storey black-framed glass base with Target and Jimmy
//    John's; one wing a storey lower with the pool deck in front of a mural-painted penthouse.
//  - TownePlace Suites (2015, six storeys): red brick with cream precast bands and spandrels, arched windows in the
//    end pavilions, a glazed stair slot and the vertical TownePlace sign, black awnings over Caffe Bene and Ebisu.
//  - Green Street Towers (2001, 8 storeys): a cream-columned arcade with multi-tone brick spandrels and dark
//    second-floor windows, a beige tower set back above with projecting bays and cornices, Subway, McDonald's,
//    Spoon House and the apartments' own sign under the arcade.
//  - Skylight Court (Bankier Apartments, 410 E Green): brown brick, a big arched passage into the court, arched shop
//    windows with black awnings (Bangkok Thai, C-U La La Noodle, Top Hair Salon), a skylight down the middle.
//  - Campus Centre on Wright Street (five storeys of salmon and buff striped brick, Sushi Ichiban) and the Student
//    Services Arcade Building (two storeys of patterned red brick with limestone, round-arched paired windows, a
//    dark slate hipped roof).
//  - The one-storey corner places: Walgreens (tan brick, a white band with the red script, a pylon sign), Raising
//    Cane's (red brick, a cream band, the logo mural, a black patio canopy), Potbelly, Forage Kitchen and Legends
//    (grey stucco with Illini blue pilasters and blue-and-orange striped awnings).
// Shop and building names are drawn into one sign atlas (channel letters cut out, boards opaque) that lights at night.
import { noteFront, noteLetters, noteSign } from '../block.js';
import { drawDoor } from './door-kit.js';
import { U, fogify } from '../env.js';
import { sheetTexture } from '../sheet.js';

export const meta = {
  name: 'Campustown',
  osm: ['w207763577', 'w524297877', 'w618401365', 'w275389712', 'w742693635', 'w265508784', 'w275862587', 'w556585157',
    'w1212926933', 'w138484221', 'w209297299', 'w1110810756', 'w304023318', 'w556871063', 'w742693634'],
};

// ---------------------------------------------------------------- deterministic noise
function hsh(a, b = 0, c = 0) { let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (c * 83492791), 0x27d4eb2d); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; }

export function* build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();

  // ---------------------------------------------------------------- buckets: triangles per colour, per material
  const mk = () => ({ t: new Map(), g: [] });
  const Bk = mk(), Sm = mk(), Gl = mk(), Mt = mk();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, col, a, b, c, hint) {
    let T = M.t.get(col); if (!T) M.t.set(col, T = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  const quad = (M, col, a, b, c, d, hint) => { tri(M, col, a, b, c, hint); tri(M, col, a, c, d, hint); };
  const addG = (M, col, g) => { kit.tint(g, col); M.g.push(g); return g; };
  const slab = (M, col, ring, y0, y1, holes) => addG(M, col, kit.extrude(ring, y0, y1, holes || []));
  const box = (M, col, x0, x1, y0, y1, z0, z1) => addG(M, col, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs to the right.
  // Depth is measured inward from the face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    return { n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // the edges of a footprint ring with outward frames (u from 0 to L)
  function edges(ring) {
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = A > 0 ? 1 : -1, out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.5) continue;
      const nx = s * dz / L, nz = -s * dx / L, o = s > 0 ? b : a;
      out.push({ fr: frame(o[0], o[1], nx, nz), L, nx, nz, i });
    }
    return out;
  }
  const facing = (E, nx, nz) => E.filter(e => e.nx * nx + e.nz * nz > 0.9);
  const fq = (M, col, fr, u0, u1, y0, y1, dep) => quad(M, col, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // a box on a facade, built face by face: f front, t top, b bottom, l left end, r right end, k back
  function fb(M, col, fr, u0, u1, y0, y1, d0, d1, faces = 'ftblr') {
    const P = fr.P, nn = fr.n, dd = fr.d;
    if (faces.includes('f')) quad(M, col, P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0), nn);
    if (faces.includes('k')) quad(M, col, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), [-nn[0], 0, -nn[2]]);
    if (faces.includes('t')) quad(M, col, P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1), [0, 1, 0]);
    if (faces.includes('b')) quad(M, col, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [0, -1, 0]);
    if (faces.includes('l')) quad(M, col, P(u0, y0, d0), P(u0, y1, d0), P(u0, y1, d1), P(u0, y0, d1), [-dd[0], 0, -dd[2]]);
    if (faces.includes('r')) quad(M, col, P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), P(u1, y0, d1), dd);
  }
  // a strut in the facade plane from (ua,ya) to (ub,yb), w wide, between depths d0..d1 (front and two sides)
  function strut(M, col, fr, ua, ya, ub, yb, w, d0, d1) {
    const L = Math.hypot(ub - ua, yb - ya), pu = -(yb - ya) / L * w / 2, py = (ub - ua) / L * w / 2;
    const c = [[ua - pu, ya - py], [ub - pu, yb - py], [ub + pu, yb + py], [ua + pu, ya + py]];
    const P = (k, d) => fr.P(c[k][0], c[k][1], d), side = (s) => [fr.d[0] * pu * s, py * s, fr.d[2] * pu * s];
    quad(M, col, P(0, d0), P(1, d0), P(2, d0), P(3, d0), fr.n);
    quad(M, col, P(0, d0), P(1, d0), P(1, d1), P(0, d1), side(-1));
    quad(M, col, P(3, d0), P(2, d0), P(2, d1), P(3, d1), side(1));
  }
  // move the edges of a (rectangular-ish) ring that satisfy pred inward by d: the core behind a recessed shopfront
  function push(ring, pred, d) {
    const E = edges(ring), out = ring.map(p => [p[0], p[1]]), n = ring.length;
    for (const e of E) if (pred(e)) for (const k of [e.i, (e.i + 1) % n]) { out[k][0] -= e.nx * d; out[k][1] -= e.nz * d; }
    return out;
  }
  // glass tints: most windows reflect a dark blue-grey sky; some show drawn blinds or curtains
  const GLASS = ['#2a3640', '#26323b', '#2f3b44', '#22303a', '#34414a'];
  const BLIND = ['#8d8a82', '#a29b8c', '#6f6c66', '#b4ad9c'];
  const gcol = (k, base, plain) => { const h = hsh(k * 977 + 13); return h < 0.16 && !plain ? BLIND[Math.floor(h * 25) % 4] : base || GLASS[Math.floor(h * 50) % 5]; };
  let wk = 1;
  // a punched window: glass a little proud of the wall in a darker frame, an optional sill
  function win(fr, u0, u1, y0, y1, o = {}) {
    const f = o.frame ?? 0.06, dep = o.dep ?? 0;
    if (f > 0) fq(Mt, o.fcol || '#2b2e31', fr, u0 - f, u1 + f, y0 - f, y1 + f, dep - 0.02);
    fq(Gl, gcol(wk++, o.glass, o.plain), fr, u0, u1, y0, y1, dep - 0.045);   // 2.5 cm over the frame plate (1.5 cm fought from ~150 m)
    if (o.mull) fb(Mt, o.fcol || '#2b2e31', fr, (u0 + u1) / 2 - 0.03, (u0 + u1) / 2 + 0.03, y0, y1, dep - 0.08, dep - 0.035, 'flr');
    if (o.sill) fb(Sm, o.sill, fr, u0 - 0.06, u1 + 0.06, y0 - 0.1, y0, dep - 0.14, dep, 'ftblr');
  }
  // a round-headed window (glass rectangle with a half-disc head), with a stone arch band
  function archWin(fr, u0, u1, y0, ys, o = {}) {
    const r = (u1 - u0) / 2, cu = (u0 + u1) / 2, seg = 7, dep = (o.dep ?? 0) - 0.035, gc = gcol(wk++, o.glass, o.plain);
    fq(Gl, gc, fr, u0, u1, y0, ys, dep);
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI * i / seg, a1 = Math.PI * (i + 1) / seg;
      tri(Gl, gc, fr.P(cu, ys, dep), fr.P(cu + r * Math.cos(a0), ys + r * Math.sin(a0), dep), fr.P(cu + r * Math.cos(a1), ys + r * Math.sin(a1), dep), fr.n);
      if (o.band) { const R = r + o.bw; quad(Sm, o.band, fr.P(cu + r * Math.cos(a0), ys + r * Math.sin(a0), -0.03), fr.P(cu + R * Math.cos(a0), ys + R * Math.sin(a0), -0.03), fr.P(cu + R * Math.cos(a1), ys + R * Math.sin(a1), -0.03), fr.P(cu + r * Math.cos(a1), ys + r * Math.sin(a1), -0.03), fr.n); }
    }
    if (o.fcol) { fq(Mt, o.fcol, fr, u0 - 0.05, u1 + 0.05, y0 - 0.05, ys, dep + 0.015); fb(Mt, o.fcol, fr, cu - 0.03, cu + 0.03, y0, ys + r, dep - 0.04, dep, 'f'); }
  }
  // a fabric awning: sloped top, valance and cheeks; stripes alternate col/col2 along u
  function awning(fr, u0, u1, y, drop, out, col, col2, n = 0) {
    const k = n || 1, w = (u1 - u0) / k;
    for (let i = 0; i < k; i++) {
      const a = u0 + i * w, b = a + w, c = col2 && i % 2 ? col2 : col;
      quad(Sm, c, fr.P(a, y, 0), fr.P(b, y, 0), fr.P(b, y - drop, -out), fr.P(a, y - drop, -out), [fr.n[0], 1, fr.n[2]]);
      fq(Sm, c, fr, a, b, y - drop - 0.32, y - drop, -out);
      // (the cloth from below and behind, 2 cm in)
      quad(Sm, c, fr.P(a, y - 0.02, 0), fr.P(b, y - 0.02, 0), fr.P(b, y - drop - 0.02, -out + 0.02), fr.P(a, y - drop - 0.02, -out + 0.02), [-fr.n[0], -1, -fr.n[2]]);
      quad(Sm, c, fr.P(a, y - drop - 0.32, -out + 0.02), fr.P(b, y - drop - 0.32, -out + 0.02), fr.P(b, y - drop, -out + 0.02), fr.P(a, y - drop, -out + 0.02), [-fr.n[0], 0, -fr.n[2]]);
    }
    for (const [u, s] of [[u0, -1], [u1, 1]]) for (const k of [0, 1]) { const w = u - s * k * 0.02; tri(Sm, col, fr.P(w, y, 0), fr.P(w, y - drop, -out), fr.P(w, y - drop - 0.32, -out), [fr.d[0] * s * (1 - 2 * k), 0, fr.d[2] * s * (1 - 2 * k)]); }
  }
  const levels = (y0, n, h) => Array.from({ length: n }, (_, i) => [y0 + i * h, y0 + (i + 1) * h]);
  // a storefront bay: framed glass with a door, transom bar
  function shopfront(fr, u0, u1, y0, y1, dep, o = {}) {
    noteFront(fr, u0, u1, y0, y1, dep, o);
    const fc = o.fcol || '#1d1f22', n = Math.max(1, Math.round((u1 - u0) / (o.step || 2.4))), w = (u1 - u0) / n, tr = Math.min(y1 - 0.5, y0 + (o.tr ?? 2.7));
    const D = o.door, hw = 0.98, dy = y0 > 0.1 ? 0.02 : y0, inD = (u) => D !== undefined && Math.abs(u - D) < hw + 0.02;   // the door stands on the ground
    fq(Gl, o.glass || '#3a4650', fr, u0, u1, y0 + 0.35, y1, dep);
    for (const [a, b] of D === undefined ? [[u0, u1]] : [[u0, D - hw], [D + hw, u1]]) if (b > a) fb(Mt, fc, fr, a, b, y0, y0 + 0.35, dep - 0.06, dep, 'ft');
    fb(Mt, fc, fr, u0, u1, tr - 0.05, tr + 0.05, dep - 0.08, dep, 'ftb');
    fb(Mt, fc, fr, u0, u1, y1 - 0.12, y1, dep - 0.08, dep, 'fb');
    for (let i = 0; i <= n; i++) { const u = u0 + i * w; fb(Mt, fc, fr, u - 0.05, u + 0.05, inD(u) ? tr : y0, y1, dep - 0.09, dep, i === 0 ? 'fr' : i === n ? 'fl' : 'flr'); }
    if (D !== undefined) drawDoor({ w: 2 * hw, h: tr + 0.05 - dy, y0: dy, pull: 'bar' }, D, dep - 0.03, (role, a, b, ya, yb, d0, d1) => { if (role === 'glass') fq(Gl, o.glass || '#3a4650', fr, a, b, ya, yb, d0); else fb(Mt, role === 'pull' ? '#c6cacc' : fc, fr, a, b, ya, yb, d0, d1, role === 'frame' ? 'flrtb' : d0 === d1 ? 'f' : 'flr'); });
  }

  // ---------------------------------------------------------------- the sign atlas
  const AW = 2048, AH = 2048, SW = 512, SH = 128, cv = document.createElement('canvas');
  cv.width = AW; cv.height = AH;
  const g2 = cv.getContext('2d');
  const SG = { pos: [], uv: [] };
  let slotN = 0; const slotOf = new Map();
  const FONT = {
    sans: (s) => `800 ${s}px "Helvetica Neue", Arial, sans-serif`,
    cond: (s) => `700 ${s}px "Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`,
    serif: (s) => `600 ${s}px Georgia, "Times New Roman", serif`,
    script: (s) => `italic 700 ${s}px "Snell Roundhand", "Brush Script MT", "Apple Chancery", cursive`,
    geo: (s) => `500 ${s}px Futura, "Century Gothic", "Trebuchet MS", sans-serif`,
    round: (s) => `800 ${s}px "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif`,
  };
  function fitText(s, font, cx, cy, w, h, color, scale = 0.72, track = 0) {
    let size = Math.floor(h * scale); g2.font = font(size);
    if (track) g2.letterSpacing = track + 'px';
    let tw = g2.measureText(s).width;
    while (tw > w && size > h * 0.4) { size--; g2.font = font(size); tw = g2.measureText(s).width; }
    g2.save(); g2.translate(cx, cy); if (tw > w) g2.scale(w / tw, 1);
    g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = color; g2.fillText(s, 0, size * 0.05); g2.restore();
    g2.letterSpacing = '0px';
  }
  // Each sign spec draws into a SW x SH slot (aspect a = width/height of the quad decides how much of the slot is used).
  const SIGN = {
    target: (x, y, w, h) => { fitText('target', FONT.sans, x + w / 2, y + h / 2, w * 0.95, h, '#d8142a', 0.78); },   // plain-text name only, no logo
    bullseye: (x, y, w, h) => bull(x + w / 2, y + h / 2, Math.min(w, h) * 0.46, '#d8142a', '#ffffff'),
    jj: (x, y, w, h) => board(x, y, w, h, '#151515', () => fitText("JIMMY JOHN'S", FONT.cond, x + w / 2, y + h / 2, w * 0.9, h, '#ffffff', 0.62, 2), '#d8142a'),
    gameday: (x, y, w, h) => { fitText('GAMEDAY', FONT.cond, x + w * 0.45, y + h / 2, w * 0.72, h, '#18191b', 0.86, 3); g2.fillStyle = '#d42a1e'; g2.beginPath(); g2.moveTo(x + w * 0.83, y + h * 0.3); g2.lineTo(x + w * 0.98, y + h * 0.45); g2.lineTo(x + w * 0.83, y + h * 0.62); g2.fill(); },
    skyline: (x, y, w, h) => board(x, y, w, h, '#1c2024', () => fitText('SKYLINE TOWER', FONT.cond, x + w / 2, y + h / 2, w * 0.9, h, '#e9eef2', 0.6, 6), '#5b6670'),
    bankier: (x, y, w, h) => board(x, y, w, h, '#13294b', () => fitText('Bankier Apartments', FONT.serif, x + w / 2, y + h / 2, w * 0.9, h, '#f2efe6', 0.55)),
    towne: (x, y, w, h) => fitText('TOWNEPLACE SUITES', FONT.cond, x + w / 2, y + h / 2, w * 0.96, h, '#f4f1ea', 0.7, 4),
    marriott: (x, y, w, h) => fitText('MARRIOTT', FONT.cond, x + w / 2, y + h / 2, w * 0.9, h, '#f4f1ea', 0.6, 6),
    caffebene: (x, y, w, h) => board(x, y, w, h, '#3b2c24', () => fitText('caffe bene', FONT.serif, x + w / 2, y + h / 2, w * 0.86, h, '#f1e4cc', 0.66)),
    ebisu: (x, y, w, h) => board(x, y, w, h, '#1d4f9e', () => fitText('EBISU', FONT.sans, x + w / 2, y + h / 2, w * 0.8, h, '#ffffff', 0.62, 6)),
    legends: (x, y, w, h) => fitText('Legends', FONT.script, x + w / 2, y + h / 2, w * 0.92, h, '#f08a24', 0.9),
    subway: (x, y, w, h) => { g2.font = FONT.sans(Math.floor(h * 0.78)); const a = g2.measureText('SUB').width, b = g2.measureText('WAY').width, s = Math.min(1, w * 0.92 / (a + b)), x0 = x + w / 2 - (a + b) * s / 2; g2.save(); g2.translate(x0, y + h / 2); g2.scale(s, 1); g2.textBaseline = 'middle'; g2.lineWidth = 6; g2.strokeStyle = '#0b3d1c'; g2.strokeText('SUB', 0, 3); g2.strokeText('WAY', a, 3); g2.fillStyle = '#ffc20e'; g2.fillText('SUB', 0, 3); g2.fillStyle = '#ffffff'; g2.fillText('WAY', a, 3); g2.restore(); },
    mcd: (x, y, w, h) => board(x, y, w, h, '#c8102e', () => { arches(x + h * 0.6, y + h / 2, h * 0.36); fitText("McDonald's", FONT.sans, x + h * 1.1 + (w - h * 1.2) / 2, y + h / 2, w - h * 1.3, h, '#ffffff', 0.58); }),
    spoon: (x, y, w, h) => board(x, y, w, h, '#235c36', () => fitText('SPOON HOUSE', FONT.cond, x + w / 2, y + h / 2, w * 0.88, h, '#fdf6e3', 0.6, 3), '#d8a238'),
    hair: (x, y, w, h) => fitText('NEW FASHION HAIR', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#222222', 0.66, 2),
    gst: (x, y, w, h) => board(x, y, w, h, '#ebe3d0', () => { fitText('Green Street Towers', FONT.serif, x + w / 2, y + h * 0.36, w * 0.88, h * 0.55, '#2e5b3b', 0.8); fitText('FOUR BEDROOM APARTMENTS', FONT.cond, x + w / 2, y + h * 0.76, w * 0.8, h * 0.3, '#2e5b3b', 0.8, 2); }, '#8c7b5a'),
    live: (x, y, w, h) => board(x, y, w, h, '#202426', () => fitText('LIVE UPSTAIRS', FONT.cond, x + w * 0.42, y + h / 2, w * 0.7, h, '#ffffff', 0.62, 3), '#7cc242'),
    here: (x, y, w, h) => fitText('HERE', FONT.sans, x + w / 2, y + h / 2, w * 0.95, h, '#f2f6fa', 0.86, 10),
    g309: (x, y, w, h) => fitText('309 GREEN', FONT.geo, x + w / 2, y + h / 2, w * 0.92, h, '#f2f2ee', 0.7, 8),
    walgreens: (x, y, w, h) => fitText('Walgreens', FONT.script, x + w / 2, y + h / 2, w * 0.95, h, '#e31837', 0.95),
    walpylon: (x, y, w, h) => board(x, y, w, h, '#ffffff', () => fitText('Walgreens', FONT.script, x + w / 2, y + h / 2, w * 0.9, h, '#e31837', 0.9), '#c9c9c9'),
    canes: (x, y, w, h) => fitText("Raising Cane's", FONT.script, x + w / 2, y + h / 2, w * 0.95, h, '#c8102e', 0.92),
    caneslogo: (x, y, w, h) => { g2.fillStyle = '#c8102e'; g2.fillRect(x, y, w, h); g2.fillStyle = '#ffffff'; g2.beginPath(); g2.arc(x + w / 2, y + h * 0.42, h * 0.27, 0, 7); g2.fill(); g2.fillStyle = '#c8102e'; g2.beginPath(); g2.arc(x + w / 2, y + h * 0.42, h * 0.2, 0, 7); g2.fill(); fitText('CHAMPAIGN', FONT.cond, x + w / 2, y + h * 0.84, w * 0.8, h * 0.18, '#ffffff', 0.9, 3); },
    potbelly: (x, y, w, h) => { g2.fillStyle = '#4a2a17'; g2.beginPath(); g2.ellipse(x + w / 2, y + h / 2, w * 0.48, h * 0.46, 0, 0, 7); g2.fill(); g2.strokeStyle = '#e8b45a'; g2.lineWidth = 5; g2.stroke(); fitText('POTBELLY', FONT.serif, x + w / 2, y + h * 0.44, w * 0.7, h * 0.6, '#f3d9a4', 0.8, 2); fitText('SANDWICH WORKS', FONT.cond, x + w / 2, y + h * 0.75, w * 0.5, h * 0.2, '#f3d9a4', 0.9, 2); },
    forage: (x, y, w, h) => fitText('FORAGE KITCHEN', FONT.geo, x + w / 2, y + h / 2, w * 0.95, h, '#f4f2ec', 0.66, 8),
    centre: (x, y, w, h) => fitText('CAMPUS CENTRE', FONT.cond, x + w / 2, y + h / 2, w * 0.9, h, '#f1f1ef', 0.6, 4),
    sushi: (x, y, w, h) => board(x, y, w, h, '#f6efe0', () => fitText('Sushi Ichiban', FONT.serif, x + w / 2, y + h / 2, w * 0.88, h, '#c8202a', 0.62)),
    arcade: (x, y, w, h) => board(x, y, w, h, '#13294b', () => { g2.fillStyle = '#ff5f05'; g2.fillRect(x + h * 0.25, y + h * 0.22, h * 0.36, h * 0.56); fitText('STUDENT SERVICES ARCADE BUILDING', FONT.cond, x + h * 0.8 + (w - h) / 2, y + h / 2, w - h * 1.1, h, '#ffffff', 0.5, 2); }),
    bradley: (x, y, w, h) => board(x, y, w, h, '#cfc6b0', () => fitText('BRADLEY', FONT.serif, x + w / 2, y + h / 2, w * 0.8, h, '#7d735f', 0.6, 8)),
    skylight: (x, y, w, h) => fitText('SKYLIGHT COURT', FONT.serif, x + w / 2, y + h / 2, w * 0.95, h, '#d9d0bd', 0.66, 6),
    bangkok: (x, y, w, h) => board(x, y, w, h, '#a3161b', () => fitText('Bangkok Thai Restaurant', FONT.serif, x + w / 2, y + h / 2, w * 0.9, h, '#fbeed2', 0.55)),
    culala: (x, y, w, h) => board(x, y, w, h, '#2a2a2a', () => fitText('C-U La La Noodle', FONT.round, x + w / 2, y + h / 2, w * 0.88, h, '#f6c945', 0.56)),
    tophair: (x, y, w, h) => board(x, y, w, h, '#efe9df', () => fitText('TOP HAIR SALON', FONT.cond, x + w / 2, y + h / 2, w * 0.88, h, '#8a2b52', 0.56, 3)),
    matcha: (x, y, w, h) => board(x, y, w, h, '#2f4a2c', () => fitText('MATCHA EN', FONT.geo, x + w / 2, y + h / 2, w * 0.8, h, '#e9f2d9', 0.6, 6)),
    dean: (x, y, w, h) => board(x, y, w, h, '#c4232b', () => fitText('THE DEAN', FONT.cond, x + w / 2, y + h / 2, w * 0.86, h, '#ffffff', 0.66, 6)),
    leasing: (x, y, w, h) => board(x, y, w, h, '#2a2d30', () => fitText('LEASING OFFICE', FONT.cond, x + w / 2, y + h / 2, w * 0.86, h, '#e8e8e2', 0.55, 4)),
    hereleasing: (x, y, w, h) => fitText('LEASING  ·  FITNESS  ·  COMMONS', FONT.cond, x + w / 2, y + h / 2, w * 0.95, h, '#dfe6ec', 0.5, 3),
    retail: (x, y, w, h) => board(x, y, w, h, '#2b2f33', () => fitText('RETAIL SPACE AVAILABLE', FONT.cond, x + w / 2, y + h / 2, w * 0.86, h, '#d5d8da', 0.5, 3)),
  };
  function board(x, y, w, h, bg, inner, rule) {
    g2.fillStyle = bg; g2.fillRect(x, y, w, h);
    const gr = g2.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.14)');
    g2.fillStyle = gr; g2.fillRect(x, y, w, h);
    if (rule) { g2.strokeStyle = rule; g2.lineWidth = 4; g2.strokeRect(x + 6, y + 6, w - 12, h - 12); }
    inner();
  }
  function bull(cx, cy, r, col, bg) {
    if (bg) { g2.fillStyle = bg; g2.beginPath(); g2.arc(cx, cy, r * 1.06, 0, 7); g2.fill(); }
    g2.fillStyle = col; g2.beginPath(); g2.arc(cx, cy, r, 0, 7); g2.fill();
    g2.fillStyle = bg || '#ffffff'; g2.beginPath(); g2.arc(cx, cy, r * 0.66, 0, 7); g2.fill();
    g2.fillStyle = col; g2.beginPath(); g2.arc(cx, cy, r * 0.33, 0, 7); g2.fill();
  }
  function arches(cx, cy, r) {
    g2.strokeStyle = '#ffc72c'; g2.lineWidth = r * 0.28; g2.lineCap = 'butt';
    for (const s of [-1, 1]) { g2.beginPath(); g2.ellipse(cx + s * r * 0.46, cy + r * 0.1, r * 0.42, r * 0.9, 0, Math.PI, 0); g2.stroke(); g2.beginPath(); g2.moveTo(cx + s * r * 0.46 - r * 0.42, cy + r * 0.1); g2.lineTo(cx + s * r * 0.46 - r * 0.42, cy + r); g2.moveTo(cx + s * r * 0.46 + r * 0.42, cy + r * 0.1); g2.lineTo(cx + s * r * 0.46 + r * 0.42, cy + r); g2.stroke(); }
  }
  // a sign quad on a facade; rot = text running up the facade
  function sign(fr, u0, u1, y0, y1, dep, key, rot = false) {
    noteLetters(fr, u0, u1, y0); noteSign(fr.P((u0 + u1) / 2, (y0 + y1) / 2, 0), fr.n, key);
    const qa = rot ? (y1 - y0) / (u1 - u0) : (u1 - u0) / (y1 - y0);
    const k = key + ':' + Math.round(qa * 4);
    let s = slotOf.get(k);
    if (s === undefined) {
      s = slotN++; slotOf.set(k, s);
      const cols = AW / SW, x = (s % cols) * SW, y = Math.floor(s / cols) * SH, w = Math.min(SW, Math.round(SH * qa)), h = w < SW ? SH : Math.round(SW / qa);
      const oy = y + (SH - h) / 2;
      g2.save(); g2.beginPath(); g2.rect(x, y, SW, SH); g2.clip(); SIGN[key](x, oy, w, h); g2.restore();
      s = { x, y: oy, w, h }; slotOf.set(k, s);
    }
    const U0 = s.x / AW, U1 = (s.x + s.w) / AW, V1 = 1 - s.y / AH, V0 = 1 - (s.y + s.h) / AH;
    const p = [fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep)];
    const t = rot ? [[U0, V1], [U0, V0], [U1, V0], [U1, V1]] : [[U0, V0], [U1, V0], [U1, V1], [U0, V1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { SG.pos.push(...p[i]); SG.uv.push(...t[i]); }
  }

  // ---------------------------------------------------------------- shared palette
  const C = {
    white: '#e9e8e3', offwhite: '#dedcd5', lgrey: '#c9ccce', mgrey: '#8f969c', dgrey: '#4e555c', charcoal: '#383c41',
    blk: '#1c1e21', mull: '#2a2d30', conc: '#b3b0a8', roof: '#8b8d8c', mech: '#a3a6a5', cream: '#ddd2bb', beige: '#d3c6ad',
    blueGl: '#2f5a7a', tealGl: '#3c6d72', darkGl: '#1f2a33',
  };
  const roofUnits = (cx, cz, y, list) => { for (const [dx, dz, w, d, h, col] of list) box(Sm, col || C.mech, cx + dx - w / 2, cx + dx + w / 2, y, y + h, cz + dz - d / 2, cz + dz + d / 2); };
  const parapet = (M, col, ring, y, h, t = 0.3) => slab(M, col, ring, y, y + h, [kit.offset(ring, -t)]);
  const fpRing = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };
  yield;

  // =================================================================== 309 GREEN (w207763577)
  {
    const fp = fpRing('w207763577');
    if (fp) {
      const PT = 21.8, AM = 25.2;                         // podium top (parking), amenity floor top
      slab(Sm, C.white, push(fp, e => e.nz < -0.9, 0.7), 0, 5.6);
      slab(Sm, '#4a4f54', kit.offset(fp, -0.3), 5.6, PT);
      const E = edges(fp);
      for (const e of E) {
        const { fr, L } = e, street = e.nz < -0.9;
        // ground floor: lobby glass on Green Street, service openings elsewhere
        if (street) {
          for (let u = 0.6; u < L - 0.6; u += 6.4) shopfront(fr, u, Math.min(L - 0.6, u + 5.8), 0, 5.2, 0.6, { door: u + 2.9 });
          for (let u = 0; u <= L; u += 6.4) fb(Sm, C.white, fr, u - 0.35, u + 0.35, 0, 5.6, -0.15, 0.6, 'flr');
          sign(fr, L / 2 - 4, L / 2 + 4, 5.75, 6.75, -0.06, 'g309');
        } else for (let u = 2; u < L - 4; u += 9) win(fr, u, u + 4, 0.4, 3.8, { glass: C.darkGl, frame: 0.08 });
        fb(Sm, C.offwhite, fr, 0, L, 5.6, 6.0, -0.25, 0, 'ftb');
        // parking levels: white precast bands over dark louvred openings, a fin every bay
        for (let k = 0; k < 5; k++) {
          const y = 6.0 + k * 3.1;
          fq(Mt, '#3a3f44', fr, 0.3, L - 0.3, y + 0.9, y + 3.1, 0.25);
          for (let u = 1.2; u < L - 1; u += 0.9) fb(Mt, '#6d757c', fr, u, u + 0.06, y + 0.9, y + 3.1, 0.05, 0.25, 'f');
          fb(Sm, k % 2 ? C.white : C.offwhite, fr, 0, L, y, y + 0.95, -0.12, 0, 'ftb');
        }
        fb(Sm, C.white, fr, 0, L, PT - 0.3, PT, -0.12, 0, 'ftb');
        for (let u = 0; u <= L + 0.01; u += L / 5) fb(Sm, C.white, fr, u - 0.4, u + 0.4, 6.0, PT, -0.2, 0, 'flrk');
      }
      // the amenity floor: blue-green glass under a white roof edge, set back on the south over the pool deck
      const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]);
      const X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs);
      const am = [[X0 + 0.4, Z0 + 0.4], [X1 - 0.4, Z0 + 0.4], [X1 - 0.4, Z1 - 15], [X0 + 0.4, Z1 - 15]];
      slab(Sm, C.white, am, PT, AM);
      for (const e of edges(am)) {
        for (let u = 0.4; u < e.L - 0.4; u += 3.0) fq(Gl, C.tealGl, e.fr, u, Math.min(e.L - 0.4, u + 2.7), PT + 0.3, AM - 0.6, -0.04);
        fb(Sm, C.white, e.fr, -0.2, e.L + 0.2, AM - 0.6, AM, -0.25, 0, 'ftblr');
      }
      // pool deck: paving, two pools, railings, cabanas
      slab(Sm, '#c2bcb0', [[X0 + 0.3, Z1 - 15], [X1 - 0.3, Z1 - 15], [X1 - 0.3, Z1 - 0.3], [X0 + 0.3, Z1 - 0.3]], PT, PT + 0.15);
      for (const [cx, w] of [[-604, 9], [-618, 6]]) { box(Sm, '#3aa7c9', cx - w / 2, cx + w / 2, PT + 0.1, PT + 0.2, -279, -273); box(Sm, '#e7e3da', cx - w / 2 - 0.4, cx + w / 2 + 0.4, PT + 0.1, PT + 0.18, -279.4, -278.9); }
      for (const e of facing(edges(fp), 0, 1)) { fb(Gl, '#7f9aa6', e.fr, 0.3, e.L - 0.3, PT, PT + 1.1, -0.02, 0.01, 'fk'); fb(Mt, C.mull, e.fr, 0.3, e.L - 0.3, PT + 1.05, PT + 1.12, -0.06, 0.05, 'ftbk'); }

      // ---- tower A (east, tallest): egg-crate frame of recessed balconies on the south; white panels, dark ribbon windows and a blue glass corner elsewhere
      const TA = 82, ax0 = X0 + 19.6, ax1 = X1 - 0.6, az0 = Z0 + 0.6, az1 = Z0 + 23.5, nA = 19, hA = (TA - 1.6 - AM) / nA;
      const ringA = [[ax0, az0], [ax1, az0], [ax1, az1 - 1.6], [ax0, az1 - 1.6]];
      slab(Sm, C.white, ringA, AM, TA - 1.6);
      for (const e of edges(ringA)) {
        const { fr, L } = e;
        if (e.nz > 0.9) continue;                             // the south face is the balcony frame, below
        const corner = (e.nz < -0.9) ? [0, 3.6] : (e.nx > 0.9) ? [L - 3.6, L] : null;
        for (let k = 0; k < nA; k++) {
          const y = AM + k * hA;
          fb(Sm, '#cfd2d3', fr, 0, L, y - 0.12, y + 0.12, -0.08, 0, 'ftb');
          // dark window ribbons of varying length between white panels
          let u = 0.6 + (corner && corner[0] === 0 ? 3.6 : 0);
          const uEnd = corner && corner[0] > 0 ? corner[0] - 0.6 : L - 0.6;
          while (u < uEnd - 1.2) {
            const len = Math.min(uEnd - u, 1.6 + Math.floor(hsh(k, Math.round(u * 10), e.i) * 4) * 1.15);
            if (hsh(Math.round(u * 7), k + 3, e.i) < 0.78) { fq(Mt, '#8a9299', fr, u - 0.05, u + len + 0.05, y + 0.55, y + hA - 0.25, -0.02); fq(Gl, gcol(wk++, '#3a4855'), fr, u + 0.06, u + len - 0.06, y + 0.66, y + hA - 0.36, -0.04); }
            u += len + 0.7 + Math.floor(hsh(u * 3, k) * 3) * 0.6;
          }
          if (corner) { fq(Gl, gcol(wk++, C.blueGl), fr, corner[0] + 0.1, corner[1] - 0.05, y + 0.2, y + hA - 0.18, -0.04); }
        }
        if (corner) for (const u of [corner[0], corner[0] + 1.2, corner[0] + 2.4]) fb(Mt, '#b9c2c8', fr, u, u + 0.08, AM, TA - 1.6, -0.12, 0, 'flr');
      }
      // south face: white egg-crate frame 1.7 m deep, glass walls and glass railings behind it
      {
        const fr = frame(ax0, az1, 0, 1), L = ax1 - ax0, bays = 3, bw = L / bays;
        for (let i = 0; i <= bays; i++) { const u = i * bw; fb(Sm, C.white, fr, u - (i === 0 || i === bays ? 0 : 0.3), u + (i === 0 ? 0.55 : i === bays ? 0 : 0.3), AM, TA - 1.6, 0, 1.6, 'flr'); }
        for (let k = 0; k <= nA; k++) { const y = AM + k * hA; fb(Sm, C.white, fr, 0, L, y - 0.3, y + 0.12, 0, 1.6, k === nA ? 'ftb' : 'fb'); }
        for (let k = 0; k < nA; k++) {
          const y = AM + k * hA;
          for (let i = 0; i < bays; i++) {
            const u0 = i * bw + 0.35, u1 = (i + 1) * bw - 0.35;
            fq(Gl, gcol(wk++, k < 6 ? C.blueGl : '#2d3a44'), fr, u0, u1, y + 0.15, y + hA - 0.32, 1.58);
            fq(Sm, '#9db2bd', fr, u0, u1, y + 0.12, y + 1.1, 0.08);
            fb(Mt, '#d5d8d9', fr, u0, u1, y + 1.06, y + 1.12, 0.03, 0.12, 'ft');
          }
        }
      }
      parapet(Sm, C.white, ringA, TA - 1.6, 1.6, 0.35);
      slab(Sm, C.roof, kit.offset(ringA, -0.35), TA - 1.6, TA - 1.45);
      roofUnits((ax0 + ax1) / 2, (az0 + az1) / 2, TA - 1.6, [[-2, -2, 8, 7, 3.6, '#d9d9d4'], [5, 4, 3, 3, 1.4], [-6, 5, 2.4, 2.4, 1.2]]);
      // the thin rail round the roof, open at the northeast corner, where the start deck of the Green Street Swing stands (from: fun/races.js)
      for (const e of edges(ringA)) {
        const gap = e.nx > 0.9 ? 9.6 : e.nz < -0.9 ? 2.4 : 0, far = (u) => { const [x, , z] = e.fr.P(u, 0); return Math.hypot(x - ax1, z - az0); }, first = far(0) < far(e.L);   // (first: the edge begins at that corner)
        fb(Mt, '#7d858b', e.fr, first ? gap : 0, first ? e.L : e.L - gap, TA + 0.6, TA + 0.66, 0.2, 0.26, 'ft');
      }

      // ---- tower B (west, lower): cantilevered balconies over blue glass on the south; blue glass and white elsewhere
      const TB = 75, bx0 = X0 + 0.6, bx1 = X0 + 18.6, bz0 = Z0 + 4.6, bz1 = Z0 + 24.6, nB = 17, hB = (TB - 1.4 - AM) / nB;
      const ringB = [[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1]];
      slab(Sm, '#d6d8d8', ringB, AM, TB - 1.4);
      for (const e of edges(ringB)) {
        const { fr, L } = e;
        if (e.nx > 0.9) continue;                              // the face toward tower A
        const panes = Math.max(2, Math.round((L - 1.2) / 3.1)), pw = (L - 1.2) / panes;
        for (let k = 0; k < nB; k++) {
          const y = AM + k * hB;
          for (let i = 0; i < panes; i++) fq(Gl, gcol(wk++, C.blueGl), fr, 0.6 + i * pw + 0.17, 0.6 + (i + 1) * pw - 0.17, y + 0.2, y + hB - 0.15, -0.04);
          fb(Sm, '#e3e4e1', fr, 0, L, y - 0.15, y + 0.2, -0.12, 0, 'ftb');
          if (e.nz > 0.9 || e.nx < -0.9) {                     // balconies: slab, glass railing, a white edge
            const u0 = e.nz > 0.9 ? 0.4 : 3.5, u1 = e.nz > 0.9 ? L - 0.4 : L - 3.5, out = 1.9;
            fb(Sm, C.white, fr, u0, u1, y - 0.1, y + 0.18, -out, 0, 'ftblr');
            fb(Sm, '#a9bcc6', fr, u0 + 0.05, u1 - 0.05, y + 0.18, y + 1.15, -out + 0.05, -out + 0.08, 'fk');
            fb(Mt, '#d3d6d7', fr, u0, u1, y + 1.12, y + 1.18, -out + 0.02, -out + 0.12, 'ftbk');
          }
        }
        for (let i = 0; i <= panes; i++) fb(Mt, '#c5ccd1', fr, 0.6 + i * pw - 0.17, 0.6 + i * pw + 0.17, AM, TB - 1.4, -0.1, 0, 'flr');
        // white corner strips up to the end mullions (which lay over their inner 17 cm in the same plane and flickered)
        fb(Sm, C.white, fr, 0, 0.43, AM, TB - 1.4, -0.1, 0, 'fr'); fb(Sm, C.white, fr, L - 0.43, L, AM, TB - 1.4, -0.1, 0, 'fl');
      }
      parapet(Sm, C.white, ringB, TB - 1.4, 1.4, 0.3);
      slab(Sm, C.roof, kit.offset(ringB, -0.3), TB - 1.4, TB - 1.25);
      roofUnits((bx0 + bx1) / 2, (bz0 + bz1) / 2, TB - 1.4, [[0, -1, 7, 6, 3.2, '#d9d9d4'], [5, 6, 2.5, 2.5, 1.3]]);
    }
  }
  yield;

  // =================================================================== HERE CHAMPAIGN (w524297877)
  {
    const fp = fpRing('w524297877');
    if (fp) {
      const PT = 17.4, TT = 80.0, nL = 22, hL = (TT - 1.2 - PT) / nL;
      const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]);
      const X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs);
      slab(Mt, '#3c434b', push(fp, e => e.nz > 0.9 || e.nx > 0.9, 1.5), 0, 5.4);
      slab(Mt, '#3c434b', fp, 5.4, PT);
      // the podium: recessed glass shops behind concrete columns, the two-storey fitness box on the corner, and the
      // parking levels in a barcode of dark grey and blue panels
      const BAR = ['#2f353c', '#3d4651', '#46505b', '#27394f', '#33475f', '#4a5662'];
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9 && L > 20, fourth = e.nx > 0.9 && L > 20;   // (not the notch at the back)
        if (green || fourth) {
          for (let u = 0.4; u < L - 0.4; u += 7.6) shopfront(fr, u + 0.4, Math.min(L - 0.4, u + 7.2), 0, 5.4, 1.4, { door: u + 3.8, step: 1.8 });
          for (let u = 0; u <= L + 0.01; u += 7.6) fb(Sm, '#b9b5ad', fr, Math.min(L - 0.4, Math.max(0, u - 0.4)), Math.min(L, Math.max(0.4, u + 0.4)), 0, 5.6, -0.05, 1.4, 'flr');
          fq(Sm, '#c9c6bf', fr, 0, L, 5.38, 5.4, 0.7);
          // the arcade soffit, 3 cm under the podium's underside (in its plane it flickered against it)
          quad(Sm, '#c9c6bf', fr.P(0, 5.37, 0), fr.P(L, 5.37, 0), fr.P(L, 5.37, 1.4), fr.P(0, 5.37, 1.4), [0, -1, 0]);
          fb(Sm, '#bdbab2', fr, 0, L, 5.4, 6.2, -0.3, 0, 'ftb');
        }
        // fitness box: Green from the corner 27 m west, Fourth 22 m north
        const box0 = green ? L - 27 : fourth ? 0 : -1, box1 = green ? L : fourth ? 22 : -1;
        if (box0 >= 0) {
          fb(Mt, '#2b3036', fr, box0, box1, 6.2, 12.9, -0.6, 0, 'fblr');
          for (const [y0, y1] of [[6.4, 9.4], [9.7, 12.7]]) for (let u = box0 + 0.1; u < box1 - 0.2; u += 2.6) fq(Gl, gcol(wk++, '#40586a'), fr, u, Math.min(box1 - 0.1, u + 2.3), y0, y1, -0.62);
          for (let u = box0; u <= box1 + 0.01; u += 1.3) fb(Mt, '#23272c', fr, u - 0.04, u + 0.04, 6.2, 12.9, -0.72, -0.6, 'flr');
          for (const y of [6.2, 9.55, 12.9]) fb(Mt, '#23272c', fr, box0, box1, y - 0.15, y + 0.15, -0.75, -0.6, 'ftblr');
          fb(Sm, '#9aa1a8', fr, box0, box1, 12.9, 13.6, -0.75, 0, 'ftblr');
        }
        // barcode panels over the rest of the podium
        const y0 = 6.2, segs = [];
        if (box0 >= 0) { if (box0 > 0.5) segs.push([0, box0, y0, PT]); segs.push([box0, box1, 13.6, PT]); if (L - box1 > 0.5) segs.push([box1, L, y0, PT]); } else segs.push([0, L, green || fourth ? y0 : 0.3, PT]);
        for (const [a, b, ya, yb] of segs) {
          let u = a; let k = 0;
          while (u < b - 0.05) { const w = Math.min(b - u, 0.45 + hsh(k, e.i, 7) * 1.4); fq(Mt, BAR[Math.floor(hsh(k, e.i) * BAR.length)], fr, u, u + w, ya, yb, -0.04); u += w; k++; }
        }
        if (green && L > 40) sign(fr, L - 35, L - 28, 7.6, 10.2, -0.08, 'here');
      }
      // the tower over the east part; the west part of the podium is a roof terrace with a hot tub
      const tx0 = X0 + 15, ring = [[tx0, Z0 + 0.4], [X1, Z0 + 0.4], [X1, Z1 - 3.8], [tx0, Z1 - 3.8]];
      slab(Sm, '#d3d7db', ring, PT, TT - 1.2);
      // mostly white and pale grey, vertical strips of light and mid blue, a few dark grey ones (Clayco's photos)
      const COLS = ['#d3d7db', '#eef0f1', '#eef0f1', '#a8d0ea', '#a8d0ea', '#5f9fd2', '#5f9fd2', '#6a727b', '#d3d7db'];
      for (const e of edges(ring)) {
        const { fr, L } = e, nc = Math.round(L / 1.45), cw = L / nc;
        // coloured strips: runs of a few levels per column, merged into single panels
        for (let c = 0; c < nc; c++) {
          let k = 0;
          while (k < nL) {
            const run = 2 + Math.floor(hsh(c, k, e.i + 11) * 5), ci = Math.floor(hsh(c * 3 + 1, k, e.i) * COLS.length), kk = Math.min(nL, k + run);
            if (ci !== 0 && ci !== 8) fq(Mt, COLS[ci], fr, c * cw + 0.03, (c + 1) * cw - 0.03, PT + k * hL + 0.1, PT + kk * hL - 0.1, -0.03);
            k = kk;
          }
        }
        // punched windows: one or two columns wide, staggered from level to level
        for (let k = 0; k < nL; k++) {
          const y = PT + k * hL;
          for (let c = 0; c < nc; c++) {
            if (hsh(c, k, e.i + 101) > 0.3) continue;
            const two = c + 1 < nc && hsh(c, k, 55) < 0.25;
            win(fr, c * cw + 0.2, (c + (two ? 2 : 1)) * cw - 0.2, y + 0.4, y + hL - 0.2, { frame: 0.05, fcol: '#8d959c', dep: -0.03 });
            if (two) c++;
          }
          if (k % 2 === 0) fb(Sm, '#b7b6b0', fr, 0, L, y - 0.12, y + 0.12, -0.12, 0, 'ftb');
        }
        fb(Sm, '#e7e9ea', fr, -0.15, L + 0.15, TT - 1.2, TT, -0.15, 0, 'ftb');
      }
      slab(Sm, C.roof, ring, TT - 1.2, TT - 1.1);
      parapet(Sm, '#e7e9ea', ring, TT - 1.2, 1.2, 0.25);
      roofUnits(tx0 + 9, (Z0 + Z1) / 2, TT - 1.2, [[0, 0, 12, 14, 4.2, '#c9cdd1'], [14, -8, 4, 3, 1.6], [16, 6, 3, 3, 1.4], [8, 12, 2.4, 2.4, 1.2]]);
      // terrace: paving, a hot tub, a glass balustrade at the podium edge
      slab(Sm, '#bfb9ad', [[X0 + 0.3, Z0 + 0.3], [tx0, Z0 + 0.3], [tx0, Z1 - 0.3], [X0 + 0.3, Z1 - 0.3]], PT, PT + 0.15);
      box(Sm, '#4bb3c8', X0 + 5, X0 + 9, PT + 0.15, PT + 0.6, Z0 + 12, Z0 + 15.5);
      for (let i = 0; i < 5; i++) box(Sm, '#7c8a52', X0 + 2 + i * 2.4, X0 + 3.6 + i * 2.4, PT + 0.15, PT + 0.75, Z1 - 3, Z1 - 1.5);
      for (const e of edges([[X0 + 0.15, Z0 + 0.15], [tx0, Z0 + 0.15], [tx0, Z1 - 0.15], [X0 + 0.15, Z1 - 0.15]])) if (e.nx < 0.9) { fb(Gl, '#7f98a3', e.fr, 0, e.L, PT, PT + 1.1, 0, 0.03, 'fk'); fb(Mt, C.mull, e.fr, 0, e.L, PT + 1.08, PT + 1.14, -0.04, 0.07, 'ftbk'); }
    }
  }
  yield;

  // =================================================================== SKYLINE TOWER (w618401365)
  {
    const fp = fpRing('w618401365');
    if (fp) {
      const G1 = 6.0, B2 = 13.0, F4 = 16.5, nU = 10, hU = 3.4, TOP = F4 + nU * hU, PAR = TOP + 1.5;
      slab(Sm, '#e2e0d8', push(fp, e => e.nz < -0.9 || e.nx > 0.9, 0.3), 0, 4.6);
      slab(Sm, '#e2e0d8', kit.offset(fp, -0.1), 4.6, PAR - 0.2);
      const FR = '#eeece6', DK = '#262b31';
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz < -0.9, sixth = e.nx > 0.9, west = e.nx < -0.9, street = green || sixth;
        // shops: white panel piers and a white fascia carrying the signs
        if (street) {
          const bays = Math.round(L / 6.6), bw = L / bays;
          for (let i = 0; i < bays; i++) shopfront(fr, i * bw + 0.45, (i + 1) * bw - 0.45, 0, 4.5, 0.25, { door: i % 2 ? undefined : i * bw + bw / 2, step: 1.6 });
          for (let i = 0; i <= bays; i++) fb(Sm, FR, fr, i * bw - 0.45, i * bw + 0.45, 0, 4.6, -0.1, 0.25, 'flr');
          fb(Sm, FR, fr, 0, L, 4.5, G1, -0.35, 0, 'ftb');
          if (green) { sign(fr, 1.5, 9.5, 4.7, 5.8, -0.37, 'gameday'); sign(fr, 15, 24, 4.75, 5.75, -0.37, 'skyline'); sign(fr, L - 8, L - 2.5, 4.8, 5.7, -0.37, 'bankier'); }
          else { sign(fr, L - 8.8, L - 0.8, 4.7, 5.8, -0.37, 'gameday'); sign(fr, L - 22, L - 15, 4.8, 5.7, -0.37, 'leasing'); }
        } else if (!west) for (let u = 1.5; u < L - 3; u += 7) win(fr, u, u + 3.4, 1.2, 4.2, { glass: C.darkGl, plain: true });
        // floors 2 and 3: a dark curtain wall with black spandrels, cantilevered half a metre over the street faces
        const out = street ? 0.6 : 0.05;
        if (!west) {
          for (const [y0, y1] of [[G1, G1 + 3.5], [G1 + 3.5, B2]]) {
            for (let u = 0; u < L - 0.1; u += 3.0) fq(Gl, gcol(wk++, '#24303a'), fr, u + 0.16, Math.min(L, u + 3.0) - 0.16, y0 + 0.75, y1 - 0.05, -out);
            fb(Mt, DK, fr, 0, L, y0, y0 + 0.75, -out - 0.04, 0, 'ftb');
          }
          for (let u = 0; u <= L + 0.01; u += 1.5) fb(Mt, DK, fr, u - 0.05, u + 0.05, G1, B2, -out - 0.12, -out, 'flr');
          fb(Mt, DK, fr, 0, L, B2 - 0.1, B2, -out - 0.06, 0, 'tb');
        } else fq(Sm, '#d9d6cc', fr, 0, L, G1, B2, -0.02);
        // floor 4: the white frame box
        fb(Sm, FR, fr, -0.3, L + 0.3, B2, B2 + 0.6, -0.55, 0, 'ftb');
        fb(Sm, FR, fr, -0.3, L + 0.3, F4 - 0.5, F4, -0.55, 0, 'ftb');
        // the tower: white frames, glass units in a grid (a cream band and a glazed stair on the 6th Street face)
        const solid = sixth ? [5.6, 9.8] : west ? [0, L] : null;
        const units = (a, b) => { const n = Math.max(1, Math.round((b - a) / 4.5)), w = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + i * w, a + (i + 1) * w]); };
        const spans = solid ? (west ? [] : [[solid[1], L]]) : [[0, L]];
        for (let k = 0; k < nU + 1; k++) {
          const y0 = k === 0 ? B2 + 0.6 : F4 + (k - 1) * hU, y1 = k === 0 ? F4 - 0.5 : y0 + hU;
          for (const [a, b] of spans) for (const [p, q] of units(a, b)) {
            fq(Gl, gcol(wk++, k === 0 ? '#2b3943' : (hsh(k, Math.round(p)) < 0.5 ? '#3b5c77' : '#34526b'), hsh(wk, 7) > 0.1), fr, p + 0.16, q - 0.16, y0 + 0.2, y1 - 0.2, 0.06);
            if (k > 0) for (const t of [1 / 3, 2 / 3]) fb(Mt, '#e4e3dd', fr, p + (q - p) * t - 0.035, p + (q - p) * t + 0.035, y0 + 0.2, y1 - 0.2, -0.04, 0.05, 'f');
            if (k > 0) fb(Mt, '#e4e3dd', fr, p + 0.16, q - 0.16, y0 + 1.05, y0 + 1.12, -0.04, 0.05, 'ft');
          }
          if (k > 0) fb(Sm, FR, fr, 0, L, y0 - 0.2, y0 + 0.2, -0.12, 0, 'ftb');
        }
        for (const [a, b] of spans) for (const [p] of units(a, b).concat([[b]])) fb(Sm, FR, fr, p - 0.16, p + 0.16, F4, TOP, -0.12, 0, 'flr');
        if (west) for (let k = 0; k < nU; k++) win(fr, 2.5, 4.0, F4 + k * hU + 0.7, F4 + k * hU + 2.6, { frame: 0.06, fcol: '#bdbab0', dep: 0.08 });
        if (sixth) { fq(Sm, '#e3ddcc', fr, 5.6, 9.8, B2 + 0.6, TOP, -0.04); for (let k = 0; k < nU + 1; k++) { const y = F4 + (k - 1) * hU; fq(Gl, gcol(wk++, '#30404c'), fr, 0.4, 5.4, Math.max(B2 + 0.8, y + 0.25), y + hU - 0.25, 0.05); } }
        fb(Sm, FR, fr, -0.2, L + 0.2, TOP, PAR, -0.2, 0, 'ftb');
        // the angled struts fanning up from the frame box near the corner
        if (street) {
          for (let i = 0; i < 4; i++) {
            const u = green ? 2 + i * 3.6 : L - 2 - i * 3.6;
            strut(Sm, FR, fr, u, F4 - 0.4, u + (i % 2 ? 1.6 : -1.6), F4 + 3 * hU, 0.42, -0.4, -0.05);
          }
        }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.3), PAR - 1.3, PAR - 1.2);
      const cx = fp.reduce((a, p) => a + p[0], 0) / fp.length, cz = fp.reduce((a, p) => a + p[1], 0) / fp.length;
      roofUnits(cx, cz, PAR - 1.3, [[-4, 2, 9, 7, 3.4, '#dcdad3'], [8, -6, 3, 3, 1.6], [9, 6, 2.6, 2.6, 1.3], [-12, -8, 2, 2, 1.2]]);
      parapet(Sm, FR, fp, PAR - 1.3, 1.3, 0.3);
    }
  }
  yield;

  // =================================================================== THE DEAN (w275389712)
  {
    const fp = fpRing('w275389712');
    if (fp) {
      const BASE = 8.6, nR = 15, hR = 2.8, TOP = BASE + 0.9 + nR * hR, LOW = TOP - hR;
      // west wing (6th Street) full height; the east wing on the south part a storey lower with the pool deck
      // the wings, from the OSM outline: the Green Street block and the 6th Street wing are full height,
      // the east wing along the south half a storey lower
      const split = -246.1;
      const west = [[-241.6, -291.2], [split, -291.25], [-246.1, -238.4], [-246.2, -240.7], [-261.3, -240.5], [-262.3, -315.4], [-241.9, -315.7]];
      const east = [[split, -291.25], [-231.4, -291.3], [-230.7, -238.6], [-246.1, -238.4]];
      slab(Mt, C.charcoal, push(fp, e => e.nz < -0.9 || e.nx < -0.9, 0.2), 0, BASE);
      slab(Mt, C.charcoal, fp, BASE, BASE + 0.9);
      slab(Mt, C.charcoal, west, BASE + 0.9, TOP);
      slab(Mt, C.charcoal, east, BASE + 0.9, LOW);
      const RED = '#8e4838', RIB = '#5f666e', CH = '#383c42';
      const doFacade = (e, top, base) => {
        const { fr, L } = e, sixth = e.nx < -0.9, green = e.nz < -0.9;
        const nb = Math.max(1, Math.round(L / 3.3)), bw = L / nb;
        if (base) {
          // two-storey retail base: black frames, big glass, charcoal piers
          const street = sixth || green, piers = Math.max(1, Math.round(L / 7.4)), pw = L / piers;
          for (let i = 0; i < piers; i++) {
            const a = i * pw + 0.45, b = (i + 1) * pw - 0.45;
            if (street) { shopfront(fr, a, b, 0, 4.5, 0.15, { step: 1.5, door: i % 3 === 1 ? (a + b) / 2 : undefined }); for (let u = a; u < b - 0.3; u += 2.4) fq(Gl, gcol(wk++, '#2c3a44'), fr, u + 0.06, Math.min(b, u + 2.4) - 0.06, 5.4, BASE - 0.15, 0.15); }
            else { win(fr, a + 1, b - 1, 1.0, 3.6, { glass: C.darkGl, plain: true }); }
          }
          for (let i = 0; i <= piers; i++) fb(Mt, '#25282c', fr, i * pw - 0.45, i * pw + 0.45, 0, BASE + 0.9, -0.2, 0.15, 'flr');
          if (street) { fb(Mt, '#1c1e21', fr, 0, L, 4.5, 5.4, -0.25, 0, 'ftb'); for (let u = 0; u < L; u += 1.2) fb(Mt, '#1c1e21', fr, u - 0.03, u + 0.03, 5.4, BASE, -0.05, 0.15, 'f'); }
          fb(Mt, '#2b2e32', fr, 0, L, BASE, BASE + 0.9, -0.3, 0, 'ftb');
          if (green) { sign(fr, L - 9, L - 1.2, 4.6, 5.3, -0.27, 'jj'); sign(fr, 1.4, 7.4, 4.6, 5.3, -0.27, 'target'); }
          if (sixth) {
            const sp = [[10, 17, 'target'], [28, 35, 'target'], [50, 55.5, 'matcha']];
            for (const [a, b, k] of sp) if (b < L - 0.5) sign(fr, a, b, 4.6, 5.3, -0.27, k);
          }
          return;
        }
        // residential floors: charcoal panels, ribs, paired windows; the red band down the middle of the 6th St face
        for (let k = 0; k < Math.round((top - BASE - 0.9) / hR); k++) {
          const y = BASE + 0.9 + k * hR;
          for (let b = 0; b < nb; b++) {
            const u0 = b * bw, u1 = (b + 1) * bw, red = sixth && u0 > L * 0.42 && u1 < L * 0.9;
            if (red) fq(Mt, RED, fr, u0 + 0.12, u1 - 0.12, y + 0.02, y + hR - 0.02, -0.02);
            const pair = hsh(b, e.i, 3) < 0.6, ww = pair ? 0.95 : 1.5;
            if (pair) { win(fr, u0 + 0.35, u0 + 0.35 + ww, y + 0.75, y + 2.45, { frame: 0.05, fcol: '#202326', dep: -0.03 }); win(fr, u1 - 0.35 - ww, u1 - 0.35, y + 0.75, y + 2.45, { frame: 0.05, fcol: '#202326', dep: -0.03 }); }
            else win(fr, (u0 + u1) / 2 - ww / 2, (u0 + u1) / 2 + ww / 2, y + 0.75, y + 2.45, { frame: 0.05, fcol: '#202326', dep: -0.03, mull: true });
          }
          if (!sixth) fb(Mt, '#d7d9da', fr, 0, L, y - 0.05, y + 0.05, -0.05, 0, 'ft');
        }
        for (let b = 0; b <= nb; b++) fb(Mt, RIB, fr, b * bw - 0.12, b * bw + 0.12, BASE + 0.9, top, -0.18, 0, 'flr');
        fb(Mt, '#2f3237', fr, -0.15, L + 0.15, top - 0.35, top, -0.2, 0, 'ftb');
        if (sixth && L > 60) sign(fr, 0.2, 1.6, top - 9.5, top - 1.5, -0.22, 'dean', true);
        if (green) sign(fr, L - 1.6, L - 0.2, top - 9.5, top - 1.5, -0.22, 'dean', true);
      };
      for (const e of edges(fp)) doFacade(e, 0, true);
      for (const e of edges(west)) if (!(e.nx > 0.9 && e.fr.P(e.L / 2, 0)[2] > -291)) doFacade(e, TOP, false);
      for (const e of edges(east)) if (e.nx > -0.9) doFacade(e, LOW, false);
      // roofs, the pool deck, the mural penthouse, mechanical units
      parapet(Mt, '#2f3237', west, TOP, 1.1, 0.25); slab(Sm, C.roof, west, TOP - 0.1, TOP + 0.05);
      slab(Sm, '#c8c2b6', east, LOW, LOW + 0.15);
      for (const e of edges(east)) if (e.nx > -0.9) { fb(Gl, '#7d97a3', e.fr, 0, e.L, LOW + 0.15, LOW + 1.25, -0.02, 0.01, 'fk'); fb(Mt, '#222', e.fr, 0, e.L, LOW + 1.22, LOW + 1.3, -0.06, 0.05, 'ftbk'); }
      box(Sm, '#3cb0d4', split + 3, split + 9, LOW + 0.1, LOW + 0.24, -268, -258);
      box(Sm, '#e48a2e', split + 2.6, split + 9.4, LOW + 0.12, LOW + 0.2, -268.4, -268);
      box(Sm, '#3cb0d4', split + 4, split + 8, LOW + 0.1, LOW + 0.26, -255, -251.5);
      box(Sm, '#5d9c3c', split + 2, split + 10, LOW + 0.15, LOW + 0.55, -247, -244);
      // penthouse with a mural on its east face
      const px0 = split - 7, px1 = split - 0.3, pz0 = -272, pz1 = -250;
      box(Sm, '#efefec', px0, px1, TOP, TOP + 5.2, pz0, pz1);
      { const fr = frame(px1, pz1, 1, 0), MU = ['#f2c230', '#1f4fb8', '#2f9a4a', '#e2842c', '#f2c230', '#1f4fb8', '#6fc2d8', '#d84a3a'];
        for (let i = 0; i < 12; i++) { const u = 1 + hsh(i, 1) * 18, y = TOP + 0.4 + hsh(i, 2) * 3.6, w = 1.2 + hsh(i, 3) * 3, h = 0.8 + hsh(i, 4) * 2; fq(Sm, MU[i % MU.length], fr, u, Math.min(21.6, u + w), y, Math.min(TOP + 5.0, y + h), -0.02 - i * 0.002); } }
      roofUnits(split - 9, -300, TOP, [[0, 0, 8, 9, 3.6, '#d0d0cc'], [3, 13, 4, 4, 2.2], [-4, -10, 3, 3, 1.5]]);
    }
  }
  yield;

  // =================================================================== TOWNEPLACE SUITES (w742693635)
  {
    const fp = fpRing('w742693635');
    if (fp) {
      const G = 5.4, F2 = 9.4, nU = 4, hU = 3.2, TOP = F2 + nU * hU, PAR = TOP + 1.3, TW = PAR + 1.6;
      const BR = '#97452f', CR = '#ddd3bd', CR2 = '#cfc4ab';
      slab(Bk, BR, push(fp, e => e.nz > 0.9, 0.25), 0, G);
      slab(Bk, BR, fp, G, PAR);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9, west = e.nx < -0.9, east = e.nx > 0.9;
        if (L < 5) continue;
        const pav = Math.min(5.2, L * 0.2), py0 = green ? G : 0;   // end pavilions, a little proud
        if (green || west || L > 20) { fb(Bk, BR, fr, 0, pav, py0, TW, -0.3, 0, 'flrtbk'); fb(Bk, BR, fr, L - pav, L, py0, TW, -0.3, 0, 'flrtbk'); }
        if (green) for (const u of [pav / 2, L - pav / 2]) { fb(Bk, BR, fr, u - pav / 2, u - 1.4, 0, G, -0.3, 0, 'flr'); fb(Bk, BR, fr, u + 1.4, u + pav / 2, 0, G, -0.3, 0, 'flr'); }
        // ground floor
        const nb = 4, bw = (L - 2 * pav) / nb;
        { let a = -0.05; for (const d of green ? [pav / 2, ...[0, 1, 2, 3].map(i => pav + (i + 0.5) * bw), L - pav / 2, L + 1.1] : [L + 1.1]) { fb(Sm, CR, fr, a, d - 1.05, 0, 0.6, -0.35, 0, 'ftlr'); a = d + 1.05; } }   // the stone base stops at the shop doors
        if (green) {
          for (let i = 0; i < nb; i++) { const a = pav + i * bw + 0.4, b = pav + (i + 1) * bw - 0.4; shopfront(fr, a, b, 0.6, G - 0.4, 0.2, { door: (a + b) / 2, step: 1.4, tr: 2.2 }); awning(fr, a - 0.1, b + 0.1, G - 0.15, 0.7, 1.2, '#1d1e20'); }
          for (let i = 0; i <= nb; i++) fb(Bk, BR, fr, pav + i * bw - 0.4, pav + i * bw + 0.4, 0.6, G, -0.15, 0, 'flr');
          sign(fr, pav + bw * 2 + 0.6, pav + bw * 3 - 0.6, G - 1.15, G - 0.7, -1.23, 'caffebene');
          sign(fr, pav + 0.6, pav + bw - 0.6, G - 1.15, G - 0.7, -1.23, 'ebisu');
          for (const u of [pav / 2, L - pav / 2]) shopfront(fr, u - 1.4, u + 1.4, 0.6, G - 0.4, 0.2, { door: u, step: 1.4 });
        } else if (west || east) for (let u = pav + 1.5; u < L - pav - 2; u += 4.4) win(fr, u, u + 2.2, 1.2, G - 0.8, { glass: C.darkGl, sill: CR });
        // band over the ground floor and the cornice over the second floor
        fb(Sm, CR, fr, -0.35, L + 0.35, G, G + 0.45, -0.4, 0, 'ftb');
        fb(Sm, CR, fr, -0.35, L + 0.35, F2, F2 + 0.75, -0.45, 0, 'ftb');
        fb(Sm, CR2, fr, -0.35, L + 0.35, TOP, TOP + 0.5, -0.45, 0, 'ftb');
        fb(Sm, CR, fr, -0.35, L + 0.35, PAR - 0.25, PAR, -0.3, 0, 'ftb');
        // second floor: arched windows in the pavilions, three-light windows between
        for (const u of [pav / 2, L - pav / 2]) archWin(fr, u - 1.2, u + 1.2, G + 0.9, F2 - 1.6, { dep: -0.3, band: CR, bw: 0.3, fcol: '#e9e6de' });
        const nb2 = Math.max(1, Math.round((L - 2 * pav) / 4.6)), b2 = (L - 2 * pav) / nb2;
        for (let i = 0; i < nb2; i++) { const a = pav + i * b2 + 0.55, b = pav + (i + 1) * b2 - 0.55; win(fr, a, b, G + 0.9, F2 - 0.4, { fcol: '#ece9e1', frame: 0.08, mull: true, sill: CR }); }
        // upper floors: paired windows with cream panels between; a tall glazed slot in one pavilion
        for (let k = 0; k < nU; k++) {
          const y = F2 + 0.75 + k * hU;
          for (let i = 0; i < nb2; i++) {
            const a = pav + i * b2 + 0.5, b = pav + (i + 1) * b2 - 0.5, m = (a + b) / 2;
            fq(Sm, CR2, fr, m - 0.45, m + 0.45, y + 0.3, y + hU - 0.2, -0.04);
            win(fr, a, m - 0.55, y + 0.55, y + hU - 0.55, { fcol: '#ece9e1', sill: CR });
            win(fr, m + 0.55, b, y + 0.55, y + hU - 0.55, { fcol: '#ece9e1', sill: CR });
          }
          for (const u of [pav / 2]) win(fr, u - 1.0, u + 1.0, y + 0.55, y + hU - 0.55, { dep: -0.3, fcol: '#ece9e1', sill: CR });
        }
        // the stair slot of glass up the far pavilion
        for (let k = 0; k < nU + 1; k++) { const y0 = k === 0 ? F2 + 0.85 : F2 + 0.75 + (k - 1) * hU + hU * 0 + k * 0; const yy = F2 + 0.75 + k * hU; if (yy + hU > TW - 0.5) break; fq(Gl, gcol(wk++, '#33424c'), fr, L - pav / 2 - 0.9, L - pav / 2 + 0.9, yy + 0.15, yy + hU - 0.15, -0.33); }
        fb(Mt, '#e9e6de', fr, L - pav / 2 - 0.04, L - pav / 2 + 0.04, F2 + 0.75, TOP, -0.36, -0.3, 'f');
        fb(Sm, CR, fr, -0.05, pav + 0.05, TW - 0.4, TW + 0.02, -0.4, 0, 'ftb'); fb(Sm, CR, fr, L - pav - 0.05, L + 0.05, TW - 0.4, TW + 0.02, -0.4, 0, 'ftb');   // capping 2 cm over the pavilions' tops
        if (west) { sign(fr, L - pav / 2 - 0.7, L - pav / 2 + 0.7, TOP - 9.5, TOP - 0.6, -0.33, 'towne', true); }
        if (green) sign(fr, 0.2, 1.4, TOP - 7.5, TOP - 0.4, -0.34, 'towne', true);
      }
      slab(Sm, C.roof, kit.offset(fp, -0.3), PAR - 0.6, PAR - 0.5);
      const cx = fp.reduce((a, p) => a + p[0], 0) / fp.length, cz = fp.reduce((a, p) => a + p[1], 0) / fp.length;
      roofUnits(cx, cz, PAR - 0.6, [[0, 0, 6, 10, 2.6, '#c9c6bf'], [6, -14, 3, 3, 1.5], [-6, 12, 2.6, 2.6, 1.3], [5, 14, 2.2, 2.2, 1.2]]);
    }
  }
  yield;

  // =================================================================== GREEN STREET TOWERS (w265508784)
  {
    const fp = fpRing('w265508784');
    if (fp) {
      const A1 = 5.0, P2 = 8.6, nU = 6, hU = 3.0, TOP = P2 + 0.8 + nU * hU, PAR = TOP + 1.4;
      const CRM = '#e3dccb', BEI = '#d4c8b0', BR = '#ab5f40', BRD = '#6e3a27';
      // podium (arcade) and the tower set back 1.6 m from Green Street
      const inset = (r, d) => kit.offset(r, -d);
      slab(Bk, BR, push(fp, e => e.nz > 0.9, 2.85), 0, A1);
      slab(Bk, BR, fp, A1, P2 + 0.8);
      const tw = inset(fp, 1.6);
      slab(Sm, BEI, tw, P2 + 0.8, TOP);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9;
        if (green) {
          // arcade: square cream columns on the face line, shops 2.8 m back, a brick band with dark windows above
          const nb = 8, bw = L / nb, rec = 2.8;
          for (let i = 0; i < nb; i++) {
            const a = i * bw + 0.55, b = (i + 1) * bw - 0.55;
            shopfront(fr, a, b, 0, A1 - 0.4, rec, { door: (a + b) / 2, step: 1.6 });
            fq(Sm, '#d9d2c2', fr, a, b, A1 - 0.4, A1, rec - 0.01);
            quad(Sm, '#cfc8b8', fr.P(a - 0.5, A1, 0), fr.P(b + 0.5, A1, 0), fr.P(b + 0.5, A1, rec), fr.P(a - 0.5, A1, rec), [0, -1, 0]);
            fb(Bk, BRD, fr, a - 0.1, b + 0.1, A1, A1 + 0.55, -0.02, 0, 'f');
            win(fr, a + 0.5, (a + b) / 2 - 0.3, A1 + 0.9, P2 - 0.5, { glass: '#1d262d', fcol: '#202020', sill: CRM });
            win(fr, (a + b) / 2 + 0.3, b - 0.5, A1 + 0.9, P2 - 0.5, { glass: '#1d262d', fcol: '#202020', sill: CRM });
          }
          for (let i = 0; i <= nb; i++) { const u = i * bw; fb(Sm, CRM, fr, Math.max(0, u - 0.55), Math.min(L, u + 0.55), 0, P2 + 0.2, -0.3, 0.6, 'flr'); fb(Sm, CRM, fr, Math.max(-0.1, u - 0.7), Math.min(L + 0.1, u + 0.7), P2 - 0.2, P2 + 0.3, -0.42, 0, 'flr'); fb(Sm, CRM, fr, Math.max(0, u - 0.65), Math.min(L, u + 0.65), 0, 0.6, -0.4, 0.6, 'ftlr'); }
          const sg = [[0, 'mcd'], [2, 'subway'], [3, 'hair'], [4, 'spoon'], [1, 'live']];
          for (const [i, k] of sg) { const a = i * bw + 1.2, b = (i + 1) * bw - 1.2; if (k === 'live') sign(fr, a, b, A1 + 0.9, A1 + 2.6, -0.06, k); else sign(fr, a, b, A1 - 0.38, A1 - 0.02, rec - 0.04, k); }
          sign(fr, 7 * bw + 0.8, 8 * bw - 0.8, A1 - 1.0, A1 - 0.1, -0.35, 'gst');
          awning(fr, 7 * bw + 0.6, 8 * bw - 0.6, A1 - 1.0, 0.25, 0.7, '#e8e0cc');
        } else if (L > 20) for (let u = 3; u < L - 4; u += 6) win(fr, u, u + 2.6, 5.6, 7.8, { glass: '#1d262d', sill: CRM });
        fb(Sm, CRM, fr, -0.2, L + 0.2, P2 + 0.2, P2 + 0.8, -0.5, 0, 'ftb');
      }
      // tower: projecting bays every ~9 m, white-framed paired windows, cornices
      for (const e of edges(tw)) {
        const { fr, L } = e;
        if (L < 6) continue;
        const nbay = Math.max(1, Math.round(L / 9)), bw = L / nbay;
        for (let i = 0; i < nbay; i++) {
          const c = (i + 0.5) * bw, bayw = 4.2;
          fb(Sm, BEI, fr, c - bayw / 2, c + bayw / 2, P2 + 0.8, TOP, -0.9, 0, 'flr');
          for (const s of [-1, 1]) fb(Sm, '#e2d8c3', fr, c + s * (bayw / 2 - 0.25) - 0.25, c + s * (bayw / 2 - 0.25) + 0.25, P2 + 0.8, TOP + 0.6, -1.05, -0.9, 'flr');
          for (let k = 0; k < nU; k++) {
            const y = P2 + 0.8 + k * hU;
            win(fr, c - 1.55, c - 0.1, y + 0.7, y + 2.35, { dep: -0.9, fcol: '#f2f0ea', frame: 0.08, mull: true, sill: CRM });
            win(fr, c + 0.1, c + 1.55, y + 0.7, y + 2.35, { dep: -0.9, fcol: '#f2f0ea', frame: 0.08, mull: true, sill: CRM });
            for (const s of [-1, 1]) { const u = c + s * (bw / 2 - (bw - bayw) / 4) ; if (Math.abs(u - c) > bayw / 2 + 0.9) win(fr, u - 0.55, u + 0.55, y + 0.7, y + 2.35, { fcol: '#f2f0ea', frame: 0.07, sill: CRM }); }
          }
          fb(Sm, '#e2d8c3', fr, c - bayw / 2 - 0.2, c + bayw / 2 + 0.2, TOP - 0.1, TOP + 0.6, -1.2, 0, 'ftblr');
        }
        fb(Sm, '#e2d8c3', fr, -0.2, L + 0.2, TOP, TOP + 0.5, -0.5, 0, 'ftb');
        fb(Sm, BEI, fr, -0.1, L + 0.1, TOP + 0.5, PAR, -0.1, 0, 'ftk');
        fb(Sm, '#e2d8c3', fr, -0.2, L + 0.2, PAR - 0.15, PAR, -0.25, 0, 'ftb');
      }
      // the glass corner box on the third floor over the apartments' door
      { const e = facing(edges(tw), 0, 1)[0]; if (e) { const fr = e.fr, L = e.L; fb(Mt, '#25282b', fr, L - 6.5, L - 0.2, P2 + 0.8, P2 + 4.2, -1.6, 0, 'ftblr'); for (let u = L - 6.3; u < L - 0.5; u += 1.45) fq(Gl, gcol(wk++, '#2f3e48'), fr, u, u + 1.3, P2 + 1.0, P2 + 4.0, -1.63); } }
      slab(Sm, C.roof, tw, TOP + 0.5, TOP + 0.6);
      const cx = fp.reduce((a, p) => a + p[0], 0) / fp.length, cz = fp.reduce((a, p) => a + p[1], 0) / fp.length;
      roofUnits(cx, cz, TOP + 0.6, [[0, 0, 8, 8, 2.8, '#cfcbc3'], [12, -10, 3, 3, 1.4], [-14, 8, 3, 3, 1.4], [14, 12, 2, 2, 1.1]]);
    }
  }
  yield;

  // =================================================================== SKYLIGHT COURT / BANKIER (w275862587, w556585157)
  {
    const fp = fpRing('w275862587');
    if (fp) {
      const G = 4.6, nU = 4, hU = 2.85, TOP = G + nU * hU + 0.4, PAR = TOP + 0.9;
      const BR = '#74463a', BR2 = '#5e372d', TR = '#b9a88f';
      slab(Bk, BR, fp, 0, PAR);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9, fifth = e.nx > 0.9;
        if (L < 8) continue;
        if (green) {
          // the arched passage into the court, then arched shop windows under black awnings
          const ac = 6.0, ar = 3.2;
          fq(Mt, '#2a2523', fr, ac - ar, ac + ar, 0, G - 1.0, -0.02);
          for (let i = 0; i < 8; i++) { const a0 = Math.PI * i / 8, a1 = Math.PI * (i + 1) / 8; tri(Mt, '#2a2523', fr.P(ac, G - 1.0, -0.02), fr.P(ac + ar * Math.cos(a0), G - 1.0 + ar * Math.sin(a0), -0.02), fr.P(ac + ar * Math.cos(a1), G - 1.0 + ar * Math.sin(a1), -0.02), fr.n);
            const R = ar + 0.35; quad(Bk, BR2, fr.P(ac + ar * Math.cos(a0), G - 1.0 + ar * Math.sin(a0), -0.04), fr.P(ac + R * Math.cos(a0), G - 1.0 + R * Math.sin(a0), -0.04), fr.P(ac + R * Math.cos(a1), G - 1.0 + R * Math.sin(a1), -0.04), fr.P(ac + ar * Math.cos(a1), G - 1.0 + ar * Math.sin(a1), -0.04), fr.n); }
          for (let s = 0; s < 3; s++) fb(Sm, '#7d766d', fr, ac - ar + 0.4, ac + ar - 0.4, s * 0.6, s * 0.6 + 0.08, -0.05, -0.02, 'ft');   // the gate's bars
          fb(Mt, '#1a1a1a', fr, ac - 0.03, ac + 0.03, 0, G - 1 + ar, -0.06, -0.02, 'f');
          sign(fr, ac - 4.2, ac + 4.2, G + 2.4, G + 3.0, -0.09, 'skylight');   // over the window heads (glass at 4.5 cm, mullions to 8)
          sign(fr, ac - 3.4, ac + 3.4, G - 1.4, G - 0.85, -0.25, 'bangkok');
          const shops = [[11.6, 'culala'], [17.4, 'tophair'], [23.2, null], [29.0, null]];
          for (const [u, k] of shops) { if (u + 2 > L) break; archWin(fr, u - 1.9, u + 1.9, 0.6, G - 2.0, { dep: 0, fcol: '#1f1f1f', glass: '#34414a', plain: true }); awning(fr, u - 2.1, u + 2.1, G - 0.2, 0.9, 1.1, '#1c1c1c'); if (k) sign(fr, u - 1.7, u + 1.7, G - 1.42, G - 1.1, -1.12, k); }
        } else if (fifth) for (let u = 3; u < L - 3; u += 5.8) archWin(fr, u, u + 3.2, 0.6, G - 2.0, { dep: 0, fcol: '#1f1f1f', glass: '#34414a', plain: true });
        fb(Sm, TR, fr, -0.1, L + 0.1, G + 0.1, G + 0.5, -0.12, 0, 'ftb');
        // upper floors: grouped windows with stone sills, a soldier course at each floor
        const ng = Math.max(1, Math.round(L / 5.8)), gw = L / ng;
        for (let k = 0; k < nU; k++) {
          const y = G + 0.5 + k * hU;
          for (let i = 0; i < ng; i++) { const c = (i + 0.5) * gw; for (const s of [-1, 0, 1]) win(fr, c + s * 1.25 - 0.55, c + s * 1.25 + 0.55, y + 0.6, y + 2.3, { fcol: '#d9d4c8', frame: 0.05, sill: TR }); }
          fb(Bk, BR2, fr, 0, L, y + 2.42, y + 2.62, -0.03, 0, 'f');
        }
        fb(Sm, TR, fr, -0.15, L + 0.15, TOP, TOP + 0.35, -0.3, 0, 'ftb');
        fb(Sm, TR, fr, -0.1, L + 0.1, PAR - 0.12, PAR, -0.15, 0, 'ftb');
      }
      slab(Sm, '#6d6a66', kit.offset(fp, -0.3), PAR - 0.5, PAR - 0.4);
      // the skylight down the middle of the court
      const cx = fp.reduce((a, p) => a + p[0], 0) / fp.length, cz = fp.reduce((a, p) => a + p[1], 0) / fp.length;
      { const x0 = cx - 3, x1 = cx + 3, z0 = cz - 14, z1 = cz + 14, y0 = PAR - 0.4, yr = y0 + 2.2;
        quad(Gl, '#6f8a96', [x0, y0, z0], [cx, yr, z0], [cx, yr, z1], [x0, y0, z1], [-1, 1, 0]);
        quad(Gl, '#6f8a96', [cx, yr, z0], [x1, y0, z0], [x1, y0, z1], [cx, yr, z1], [1, 1, 0]);
        tri(Gl, '#6f8a96', [x0, y0, z0], [x1, y0, z0], [cx, yr, z0], [0, 0, -1]); tri(Gl, '#6f8a96', [x0, y0, z1], [x1, y0, z1], [cx, yr, z1], [0, 0, 1]);
        for (let z = z0; z <= z1 + 0.01; z += 2.8) { quad(Mt, '#3a3d40', [x0, y0 + 0.02, z - 0.04], [cx, yr + 0.02, z - 0.04], [cx, yr + 0.02, z + 0.04], [x0, y0 + 0.02, z + 0.04], [-1, 1, 0]); quad(Mt, '#3a3d40', [cx, yr + 0.02, z - 0.04], [x1, y0 + 0.02, z - 0.04], [x1, y0 + 0.02, z + 0.04], [cx, yr + 0.02, z + 0.04], [1, 1, 0]); } }
      roofUnits(cx, cz, PAR - 0.4, [[10, -14, 3, 3, 1.4], [-10, 15, 3, 2.4, 1.3]]);
    }
    const fp2 = fpRing('w556585157');
    if (fp2) {
      const H = 8.2;
      slab(Bk, '#9a6a4c', fp2, 0, H);
      for (const e of edges(fp2)) {
        const { fr, L } = e;
        if (L < 3) continue;
        if (e.nz > 0.9) { shopfront(fr, 0.6, L - 0.6, 0, 3.6, -0.04, { door: L / 2, step: 1.5 }); awning(fr, 0.4, L - 0.4, 4.1, 0.6, 1.0, '#7a1c22', '#e6dccb', 10); for (let u = 1; u < L - 1.5; u += 3) win(fr, u, u + 1.8, 4.9, 7.0, { fcol: '#e2ddd2', sill: '#cbbfa8' }); }
        else for (let u = 1.2; u < L - 1.6; u += 3.4) win(fr, u, u + 1.4, 4.9, 7.0, { fcol: '#e2ddd2', sill: '#cbbfa8' });
        fb(Sm, '#cbbfa8', fr, -0.1, L + 0.1, H - 0.4, H, -0.2, 0, 'ftb');
      }
      slab(Sm, C.roof, kit.offset(fp2, -0.25), H - 0.4, H - 0.3);
    }
  }

  // =================================================================== CAMPUS CENTRE (w1212926933)
  {
    const fp = fpRing('w1212926933');
    if (fp) {
      const G = 4.4, nU = 4, hU = 3.0, TOP = G + nU * hU, PAR = TOP + 0.9;
      const SA = '#c18a70', BU = '#d8bc9c';
      slab(Bk, SA, push(fp, e => e.nx > 0.9, 0.2), 0, G);
      slab(Bk, SA, fp, G, PAR);
      for (const e of edges(fp)) {
        const { fr, L } = e, wright = e.nx > 0.9;
        for (let y = wright ? G + 0.25 : 0.9; y < TOP - 2; y += 1.25) fb(Bk, BU, fr, 0, L, y, y + 0.55, -0.015, 0, 'f');   // salmon and buff stripes
        if (wright) fb(Bk, SA, fr, 0, L, 3.4, G, -0.01, 0.2, 'fb');
        fb(Bk, BU, fr, 0, L, TOP - 0.2, PAR, -0.02, 0, 'f');
        fb(Sm, '#cbbba2', fr, -0.1, L + 0.1, PAR - 0.15, PAR, -0.15, 0, 'ftb');
        const n = wright ? 3 : Math.max(1, Math.round(L / 4.5));
        for (let k = 0; k < nU; k++) for (let i = 0; i < n; i++) { const c = (i + 0.5) * L / n; win(fr, c - 0.7, c + 0.7, G + 0.6 + k * hU, G + 2.4 + k * hU, { fcol: '#2a2a2a', sill: '#d9cbb3' }); }
        if (wright) {
          shopfront(fr, 0.8, L / 2 - 0.6, 0.3, 3.4, 0.15, { door: L / 4, step: 1.5 });
          shopfront(fr, L / 2 + 0.6, L - 0.8, 0.3, 3.4, 0.15, { door: L * 0.75, step: 1.5 });
          for (const u of [0.4, L / 2, L - 0.4]) fb(Bk, SA, fr, u - 0.4, u + 0.4, 0, G, -0.05, 0.2, 'flr');
          // looking west from Wright Street: Campus Centre's dark awning on the left (south), Sushi Ichiban's stripes on the right
          awning(fr, 0.6, L / 2 - 0.4, 3.9, 0.7, 1.1, '#2b2b2b');
          awning(fr, L / 2 + 0.4, L - 0.6, 3.9, 0.7, 1.1, '#b8202a', '#f2ece0', 12);
          sign(fr, 1.2, L / 2 - 1.0, 2.92, 3.17, -1.13, 'centre');
          sign(fr, L / 2 + 1.0, L - 1.2, 4.2, 4.95, -0.03, 'sushi');
        }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.25), PAR - 0.5, PAR - 0.4);
    }
  }

  // =================================================================== STUDENT SERVICES ARCADE BUILDING (w138484221)
  {
    const fp = fpRing('w138484221');
    if (fp) {
      const G = 4.8, EV = 10.0, RT = 14.2, BR = '#9a4835', DK = '#6a2e22', LS = '#d6ccb6';
      slab(Bk, BR, push(fp, e => e.nx > 0.9, 0.2), 0, G - 0.2);
      slab(Bk, BR, fp, G - 0.2, EV);
      for (const e of edges(fp)) {
        const { fr, L } = e, wright = e.nx > 0.9;
        if (L < 2.5) continue;
        for (const [a, b] of wright ? [[-0.05, L * 0.3 - 1.05], [L * 0.3 + 1.05, L + 0.05]] : [[-0.05, L + 0.05]]) fb(Sm, LS, fr, a, b, 0, 0.7, -0.12, 0, 'ftlr');   // (open at the Wright Street door)
        fb(Sm, LS, fr, -0.05, L + 0.05, G - 0.2, G + 0.15, -0.18, 0, 'ftb');
        fb(Sm, LS, fr, -0.2, L + 0.2, EV - 0.9, EV - 0.5, -0.25, 0, 'ftb');
        fb(Sm, '#4f5a55', fr, -0.3, L + 0.3, EV - 0.5, EV, -0.45, 0, 'ftb');
        if (L < 5) continue;
        // second floor: paired round-headed windows with limestone arches; diamond (diaper) brickwork between pairs
        const np = Math.max(1, Math.round(L / 5.2)), pw = L / np;
        for (let i = 0; i < np; i++) {
          const c = (i + 0.5) * pw;
          for (const s of [-1, 1]) archWin(fr, c + s * 0.95 - 0.7, c + s * 0.95 + 0.7, G + 0.8, G + 3.0, { dep: 0, band: LS, bw: 0.22, fcol: '#e4ddcc' });
          if (i < np - 1) { const u = (i + 1) * pw, y = G + 2.2, r = 0.55; quad(Bk, DK, fr.P(u, y - r, -0.01), fr.P(u + r, y, -0.01), fr.P(u, y + r, -0.01), fr.P(u - r, y, -0.01), fr.n); quad(Bk, DK, fr.P(u, y - r * 0.45, -0.015), fr.P(u + r * 0.45, y, -0.015), fr.P(u, y + r * 0.45, -0.015), fr.P(u - r * 0.45, y, -0.015), fr.n); }
        }
        fb(Bk, DK, fr, 0, L, EV - 1.6, EV - 1.4, -0.02, 0, 'f');
        // ground floor: shops on Wright Street, tall windows elsewhere
        if (wright) {
          shopfront(fr, 0.8, L - 0.8, 0.7, G - 0.6, 0.15, { door: L * 0.3, step: 1.6 });
          awning(fr, 1.0, L * 0.62, G - 0.55, 0.5, 1.0, '#13294b');
          sign(fr, 1.2, L * 0.62 - 0.2, G - 1.38, G - 1.06, -1.03, 'arcade');
          sign(fr, L * 0.7, L - 1.0, G - 0.15, G + 0.55, -0.2, 'bradley');
        } else for (let i = 0; i < np; i++) { const c = (i + 0.5) * pw; win(fr, c - 1.1, c + 1.1, 1.2, G - 0.8, { fcol: '#e4ddcc', sill: LS, mull: true }); }
      }
      // the hipped roof of dark slate: sloped from the eave line to a flat top inset 3.5 m
      const inner = kit.offset(fp, -3.6), outer = kit.offset(fp, 0.35), n = fp.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
        quad(Sm, '#4a554f', [a[0], EV, a[1]], [b[0], EV, b[1]], [c[0], RT, c[1]], [d[0], RT, d[1]], [0, 1, 0]);
        quad(Sm, '#3e4843', [a[0], EV - 0.05, a[1]], [b[0], EV - 0.05, b[1]], [b[0], EV + 0.25, b[1]], [a[0], EV + 0.25, a[1]], [(a[0] + b[0]) / 2 - fp.reduce((s, p) => s + p[0], 0) / n, 0, (a[1] + b[1]) / 2 - fp.reduce((s, p) => s + p[1], 0) / n]);
      }
      slab(Sm, '#555f59', inner, RT - 0.1, RT);
      // two brick chimneys
      for (const [x, z] of [[-213, -260], [-170, -276]]) box(Bk, BR, x - 0.6, x + 0.6, EV, RT + 1.6, z - 0.4, z + 0.4);
    }
  }
  yield;

  // =================================================================== ONE-STOREY CORNER PLACES
  // Walgreens (w209297299)
  {
    const fp = fpRing('w209297299');
    if (fp) {
      const H = 5.2, BAND = 7.0;
      slab(Bk, '#bf9a6e', fp, 0, H);
      slab(Sm, '#e9e3d6', fp, H, BAND);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Bk, '#a98258', fr, 0, L, 0, 0.6, -0.04, 0, 'f');
        fb(Sm, '#d4ccbb', fr, -0.1, L + 0.1, BAND - 0.25, BAND, -0.2, 0, 'ftb');
        fb(Mt, '#b31b2e', fr, 0, L, H, H + 0.12, -0.08, 0, 'ftb');
        if (e.nz < -0.9) { for (let u = 1.2; u < 12; u += 2.6) win(fr, u, u + 2.3, 0.7, 3.6, { glass: '#3a4650', plain: true, fcol: '#202020' }); sign(fr, L / 2 - 6.5, L / 2 + 6.5, H + 0.25, BAND - 0.35, -0.05, 'walgreens'); }
        if (e.nx < -0.9) { shopfront(fr, L - 10, L - 1, 0, 3.6, -0.04, { door: L - 4, step: 1.6 }); sign(fr, L / 2 - 6, L / 2 + 6, H + 0.25, BAND - 0.35, -0.05, 'walgreens'); }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.2), BAND - 0.6, BAND - 0.5);
      // pylon sign at the drive
      const px = -487.6, pz = -312.2;
      box(Mt, '#5c6066', px - 0.18, px + 0.18, 0, 6.2, pz - 0.18, pz + 0.18);
      box(Mt, '#d8d8d8', px - 1.9, px + 1.9, 6.2, 7.6, pz - 0.25, pz + 0.25);
      for (const [nz, z] of [[-1, pz - 0.26], [1, pz + 0.26]]) { const fr = frame(nz < 0 ? px + 1.8 : px - 1.8, z, 0, nz); sign(fr, 0, 3.6, 6.3, 7.5, 0, 'walpylon'); }
      kit.collideBox(px, pz, 0.5, 0.5, 0, 7.6);
    }
  }
  yield;
  // Raising Cane's (w1110810756)
  {
    const fp = fpRing('w1110810756');
    if (fp) {
      const H = 4.4, BAND = 7.2;
      slab(Bk, '#8c4434', fp, 0, H);
      slab(Sm, '#ece6da', fp, H, BAND);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Sm, '#ddd3c2', fr, -0.15, L + 0.15, BAND - 0.3, BAND, -0.25, 0, 'ftb');
        fb(Mt, '#1d1d1d', fr, -0.05, L + 0.05, H - 0.05, H + 0.2, -0.12, 0, 'ftb');
        if (e.nz < -0.9) {
          for (let u = 1.0; u < L - 1; u += 3.0) win(fr, u, u + 2.6, 0.6, 3.6, { glass: '#334048', plain: true, fcol: '#151515' });
          sign(fr, 2, L - 2, H + 0.5, BAND - 0.5, -0.05, 'canes');
          // black steel patio canopy on posts
          fb(Mt, '#1b1b1b', fr, 0.2, L - 0.2, 3.5, 3.75, -3.6, 0, 'ftblr');
          for (let u = 0.5; u < L; u += (L - 1) / 3) fb(Mt, '#1b1b1b', fr, u - 0.08, u + 0.08, 0, 3.5, -3.5, -3.34, 'flrk');
        }
        if (e.nx > 0.9) { sign(fr, 4, 9, 0.9, 3.9, -0.03, 'canes'); for (let u = 13; u < L - 2; u += 3.2) win(fr, u, u + 2.4, 0.6, 3.6, { glass: '#334048', plain: true, fcol: '#151515' }); }
        if (e.nx < -0.9) { shopfront(fr, 2, 8, 0, 3.4, -0.04, { door: 5, step: 1.5 }); sign(fr, 4, L - 4, H + 0.6, BAND - 0.6, -0.05, 'canes'); }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.2), BAND - 0.7, BAND - 0.6);
    }
  }
  yield;
  // Potbelly (w304023318) and Forage Kitchen (w556871063)
  {
    const fp = fpRing('w304023318');
    if (fp) {
      const H = 7.4;
      slab(Bk, '#93553b', fp, 0, H);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Sm, '#4e4a45', fr, -0.1, L + 0.1, H - 0.5, H, -0.2, 0, 'ftb');
        if (e.nz < -0.9) {
          shopfront(fr, 0.6, L - 0.6, 0, 3.4, -0.04, { door: L * 0.65, step: 1.2, fcol: '#2b2b2b' });
          fb(Mt, '#232425', fr, -0.2, L + 0.2, 3.4, 3.8, -1.4, 0, 'ftblr');
          sign(fr, L / 2 - 2.3, L / 2 + 2.3, 4.2, 6.4, -0.06, 'potbelly');
        }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.2), H - 0.6, H - 0.5);
    }
    const fp2 = fpRing('w556871063');
    if (fp2) {
      const H = 8.8;
      slab(Bk, '#7f4f3b', fp2, 0, H);
      for (const e of edges(fp2)) {
        const { fr, L } = e;
        fb(Sm, '#5a4c42', fr, -0.1, L + 0.1, H - 0.35, H, -0.2, 0, 'ftb');
        if (e.nz < -0.9) {
          shopfront(fr, 0.5, L - 0.5, 0, 4.0, -0.04, { door: L * 0.35, step: 1.3, fcol: '#202020' });
          fb(Mt, '#1f1f1f', fr, 0, L, 4.0, 4.3, -0.3, 0, 'ftb');
          sign(fr, 0.8, L - 0.8, 4.9, 5.9, -0.03, 'forage');
          for (let u = 1.2; u < L - 1.5; u += 3.3) win(fr, u, u + 2.4, 6.3, 8.0, { fcol: '#202020' });
        }
      }
      slab(Sm, C.roof, kit.offset(fp2, -0.2), H - 0.5, H - 0.4);
    }
  }
  // Legends (w742693634): grey stucco, Illini blue pilasters with orange edges, blue-and-orange awnings
  {
    const fp = fpRing('w742693634');
    if (fp) {
      const H = 5.4, BL = '#1e3a7a', OR = '#e5762b';
      slab(Sm, '#b7b6b1', fp, 0, H);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Sm, '#8e8d88', fr, -0.15, L + 0.15, H - 0.3, H, -0.25, 0, 'ftb');
        fb(Sm, '#2b2b2b', fr, -0.05, L + 0.05, H - 0.75, H - 0.68, -0.06, 0, 'f');
        if (e.nz > 0.9) {
          const nb = 3, bw = L / nb;
          for (let i = 0; i < nb; i++) { const a = i * bw + 0.5, b = (i + 1) * bw - 0.5; win(fr, a + 0.2, b - 0.2, 0.9, 3.0, { glass: '#252d33', plain: true, fcol: '#151515' }); awning(fr, a, b, 3.9, 0.8, 1.0, BL, OR, 7); }
          for (let i = 0; i <= nb; i++) { const u = Math.min(L - 0.3, Math.max(0.3, i * bw)); fb(Sm, BL, fr, u - 0.3, u + 0.3, 0, 4.4, -0.2, 0, 'ftlr'); fb(Sm, OR, fr, u - 0.36, u + 0.36, 0, 4.4, -0.17, -0.02, 'flr'); fb(Sm, OR, fr, u - 0.28, u + 0.28, 4.2, 4.62, -0.3, -0.05, 'ftlr'); }
          for (let u = 2; u < L - 1; u += 3.6) { const y = 4.75, r = 0.22; quad(Sm, OR, fr.P(u, y - r, -0.05), fr.P(u + r, y, -0.05), fr.P(u, y + r, -0.05), fr.P(u - r, y, -0.05), fr.n); }
          sign(fr, bw + 0.8, 2 * bw - 0.8, 1.3, 2.8, -0.08, 'legends');
        }
      }
      slab(Sm, C.roof, kit.offset(fp, -0.2), H - 0.4, H - 0.3);
    }
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const smooth = kit.material({ color: '#ffffff', kind: 2, rough: 0.82, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true, shops: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.35, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of M.t) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      kit.tint(g, col); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  yield;
  for (const [M, mat] of [[Bk, brick], [Sm, smooth], [Gl, glass], [Mt, metal]]) { const gs = fin(M); if (gs.length) group.add(yield* kit.mergeSteps(gs, mat)); }
  yield;

  // signs: one mesh over the atlas, cut-out letters, glowing after dark
  let signMat = null;
  if (SG.pos.length) {
    const tex = sheetTexture(cv, Math.ceil(slotN * SW / AW) * SH);
    signMat = fogify(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.55, metalness: 0.0, alphaTest: 0.45 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(SG.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(SG.uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, signMat); m.castShadow = false; m.receiveShadow = true; group.add(m);
  }
  const update = signMat ? () => { const n = U.uNight ? U.uNight.value : 0; signMat.emissiveIntensity = 0.02 + 0.85 * n; } : undefined;
  return { object: group, update };
}
