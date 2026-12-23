// Campustown (more): the rest of the Champaign side of Green Street between Third Street and Wright Street, and the
// blocks behind it toward Healey and John, modelled from street-level views (May 2026), satellite views and the
// leasing sites. Every outline is the building's OSM footprint; heights come from the photos (several OSM heights
// are wrong: Seven07 is 14 storeys, The Summit 8, Dim Sum House and Joe's are one storey).
//  - Seven07 (707 S Fourth, 14 storeys, 2019): the tall dark-and-white tower at the south-west corner of Fourth and
//    Green: charcoal-brown ribbed metal panels on the Fourth Street half with a two-storey blue curtain wall at the
//    corner, white panels with grey windows on the rest, a white limestone base with the parking entrance and the
//    SEVEN07 letters over the lobby.
//  - The Summit (507 E Green, 8 storeys): orange-buff brick with cream lintels, a full-height dark glass bay at the
//    west end (window graphics on the lower floors) and THE SUMMIT over the door; 505 E Green beside it (two storeys:
//    white precast frames round big blue windows between red brick piers, Moge Tee; a grey precast box to the west).
//  - Lando Place (705 S Sixth, five storeys): red-brown brick piers with grey concrete spandrels, white-framed triple
//    windows, a continuous black awning over the shops (the orange Illinois sign).
//  - Joe's Brewery (706 S Fifth): one storey of red-brown brick, a glass barrel-vault vestibule, and the beer garden
//    walled with brick piers, black iron railings and a red metal canopy.
//  - The AT&T exchange (708 S Fourth): a windowless buff brick box with dark bronze pilasters and a one-storey wing.
//  - The Tower at Third's parking deck: four open concrete decks, black rails over rust-red panels, X bracing, the
//    navy T3 sign.
//  - Smile Student Living (615 S Wright, 7 storeys): a two-storey glass base, white panels and red pilaster strips.
//  - 605 S Fourth (7 storeys): cream brick wings, white panels at the top, a dark slatted centre bay with "605".
//  - The Green Street fronts: Dim Sum House (rust-brown siding box at Fourth), the Jurassic shop and New Life Tattoo
//    with its flash-art mural, the brick L behind Bankier, 508 (buff brick, Royal BBQ, a balcony stack), 512 (red
//    brick, Underground Printing, black balconies), 528 (cream stucco between brick piers, Noodles & Company),
//    Murphy's Pub (1900s red brick with limestone hoods and a dentil cornice), the corner building at Wright (buff
//    and salmon brick, Atomic Wings, a glass stair tower), 306 E Green (two floors of brown balconies over a
//    carport), the Station A post office (red brick, hipped roof, the white gable with the USPS band).
//  - The south side by Wright: Dunkin' and Yummy Future, Thai Fusion, Cracked, Sushi Ramen (cream stucco with
//    balconies), Teamoji, the limestone former bank on the corner (Urgent Care banners), Cocomero and Qdoba.
//  - Side streets: Illini Pantry (orange stucco, navy arches, the stepped parapet), Zhang Liang Malatang (black
//    brick on Sixth), the blue café at 630 S Fifth, Windstream and the courtyard block behind Lando (simple).
import { noteFront, noteLetters, noteSign } from '../block.js';
import { U, fogify } from '../env.js';
import { sheetTexture } from '../sheet.js';

export const meta = {
  name: 'Campustown (more)',
  osm: ['w899342476', 'w556871067', 'w618401363', 'r1865334', 'r12383501', 'r20294702', 'w908468525', 'w524440299',
    'w562609200', 'w523946036', 'w265508785', 'w265508786', 'w742693636', 'w742693637', 'w621872387', 'w556871071',
    'w304023319', 'w556585156', 'w556585160', 'w292816891', 'w524297874', 'w265508788', 'w265508789', 'w265508791',
    'w265508792', 'w265508793', 'w265508795', 'w265508797', 'w229944487', 'w138520003', 'w207772315', 'w275771392',
    'w207257553'],
};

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

  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    return { n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function edges(ring) {
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = A > 0 ? 1 : -1, out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.5) continue;
      const nx = s * dz / L, nz = -s * dx / L, o = s > 0 ? b : a;
      out.push({ fr: frame(o[0], o[1], nx, nz), L, nx, nz, i, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
    }
    return out;
  }
  // the longest edge facing (nx, nz)
  const face = (ring, nx, nz) => edges(ring).filter(e => e.nx * nx + e.nz * nz > 0.9).sort((a, b) => b.L - a.L)[0];
  const same = (e, f) => f && e.i === f.i;
  const fq = (M, col, fr, u0, u1, y0, y1, dep) => quad(M, col, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  function fb(M, col, fr, u0, u1, y0, y1, d0, d1, faces = 'ftblr') {
    const P = fr.P, nn = fr.n, dd = fr.d;
    if (faces.includes('f')) quad(M, col, P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0), nn);
    if (faces.includes('k')) quad(M, col, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), [-nn[0], 0, -nn[2]]);
    if (faces.includes('t')) quad(M, col, P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1), [0, 1, 0]);
    if (faces.includes('b')) quad(M, col, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [0, -1, 0]);
    if (faces.includes('l')) quad(M, col, P(u0, y0, d0), P(u0, y1, d0), P(u0, y1, d1), P(u0, y0, d1), [-dd[0], 0, -dd[2]]);
    if (faces.includes('r')) quad(M, col, P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), P(u1, y0, d1), dd);
  }
  function strut(M, col, fr, ua, ya, ub, yb, w, d0, d1) {
    const L = Math.hypot(ub - ua, yb - ya), pu = -(yb - ya) / L * w / 2, py = (ub - ua) / L * w / 2;
    const c = [[ua - pu, ya - py], [ub - pu, yb - py], [ub + pu, yb + py], [ua + pu, ya + py]];
    const P = (k, d) => fr.P(c[k][0], c[k][1], d), side = (s) => [fr.d[0] * pu * s, py * s, fr.d[2] * pu * s];
    quad(M, col, P(0, d0), P(1, d0), P(2, d0), P(3, d0), fr.n);
    quad(M, col, P(0, d0), P(1, d0), P(1, d1), P(0, d1), side(-1));
    quad(M, col, P(3, d0), P(2, d0), P(2, d1), P(3, d1), side(1));
  }
  function push(ring, pred, d) {
    const E = edges(ring), out = ring.map(p => [p[0], p[1]]), n = ring.length;
    for (const e of E) if (pred(e)) for (const k of [e.i, (e.i + 1) % n]) { out[k][0] -= e.nx * d; out[k][1] -= e.nz * d; }
    return out;
  }
  // a body whose ground floor (0..g) is set back by d on the edges matching pred (the recessed shopfronts)
  const body = (M, col, ring, g, top, pred, d = 0.35) => { slab(M, col, push(ring, pred, d), 0, g); slab(M, col, ring, g, top); };
  // cut a recess d deep into the edge e of ring between u0 and u1 (u as in e.fr); returns a new ring
  function notch(ring, e, u0, u1, d) {
    const a = ring[e.i], o = e.fr.P(0, 0), fromA = Math.hypot(o[0] - a[0], o[2] - a[1]) < 1e-6;
    const us = fromA ? [u0, u1] : [u1, u0], pts = [];
    pts.push(e.fr.P(us[0], 0, 0), e.fr.P(us[0], 0, d), e.fr.P(us[1], 0, d), e.fr.P(us[1], 0, 0));
    const out = ring.slice(0, e.i + 1).concat(pts.map(q => [q[0], q[2]]), ring.slice(e.i + 1));
    return out;
  }
  const street = (nx, nz) => (e) => e.nx * nx + e.nz * nz > 0.9;
  const GLASS = ['#2a3640', '#26323b', '#2f3b44', '#22303a', '#34414a'];
  const BLIND = ['#8d8a82', '#a29b8c', '#6f6c66', '#b4ad9c'];
  const gcol = (k, base, plain) => { const h = hsh(k * 977 + 13); return h < 0.16 && !plain ? BLIND[Math.floor(h * 25) % 4] : base || GLASS[Math.floor(h * 50) % 5]; };
  let wk = 1;
  function win(fr, u0, u1, y0, y1, o = {}) {
    const f = o.frame ?? 0.06, dep = o.dep ?? 0, fc = o.fcol || '#2b2e31';
    // o.ring: the frame as a border round the glass instead of a plate behind it (a plate 1.5 cm behind the glass
    // flickers through it from a few hundred metres away)
    if (f > 0 && o.ring) {
      fq(Mt, fc, fr, u0 - f, u1 + f, y0 - f, y0, dep - 0.02); fq(Mt, fc, fr, u0 - f, u1 + f, y1, y1 + f, dep - 0.02);
      fq(Mt, fc, fr, u0 - f, u0, y0, y1, dep - 0.02); fq(Mt, fc, fr, u1, u1 + f, y0, y1, dep - 0.02);
    } else if (f > 0) fq(Mt, fc, fr, u0 - f, u1 + f, y0 - f, y1 + f, dep - 0.02);
    fq(Gl, gcol(wk++, o.glass, o.plain), fr, u0, u1, y0, y1, dep - 0.045);   // 2.5 cm over the frame plate
    if (o.mull) fb(Mt, o.fcol || '#2b2e31', fr, (u0 + u1) / 2 - 0.03, (u0 + u1) / 2 + 0.03, y0, y1, dep - 0.08, dep - 0.035, 'flr');
    if (o.tr) fb(Mt, o.fcol || '#2b2e31', fr, u0, u1, y1 - o.tr - 0.03, y1 - o.tr + 0.03, dep - 0.08, dep - 0.035, 'ftb');
    if (o.sill) fb(Sm, o.sill, fr, u0 - 0.08, u1 + 0.08, y0 - 0.12, y0, dep - 0.12, dep, 'ftblr');
    if (o.lintel) fb(Sm, o.lintel, fr, u0 - (o.lw ?? 0.12), u1 + (o.lw ?? 0.12), y1 + 0.02, y1 + (o.lh ?? 0.24), dep - 0.06, dep, 'ftblr');
  }
  // a grid of punched windows: n floors from y0, h apart, cols columns over [u0,u1]
  function grid(fr, u0, u1, y0, n, h, cols, o = {}) {
    const cw = (u1 - u0) / cols, ww = o.ww ?? Math.min(cw * 0.6, 1.6), wy0 = o.wy0 ?? 0.85, wy1 = o.wy1 ?? h - 0.45;
    for (let k = 0; k < n; k++) for (let c = 0; c < cols; c++) {
      if (o.skip && o.skip(k, c)) continue;
      const cu = u0 + (c + 0.5) * cw;
      win(fr, cu - ww / 2, cu + ww / 2, y0 + k * h + wy0, y0 + k * h + wy1, o);
    }
  }
  function archWin(fr, u0, u1, y0, ys, o = {}) {
    const r = (u1 - u0) / 2, cu = (u0 + u1) / 2, seg = 7, dep = (o.dep ?? 0) - 0.035, gc = gcol(wk++, o.glass, o.plain);
    fq(Gl, gc, fr, u0, u1, y0, ys, dep);
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI * i / seg, a1 = Math.PI * (i + 1) / seg;
      tri(Gl, gc, fr.P(cu, ys, dep), fr.P(cu + r * Math.cos(a0), ys + r * Math.sin(a0), dep), fr.P(cu + r * Math.cos(a1), ys + r * Math.sin(a1), dep), fr.n);
      if (o.band) { const R = r + o.bw; quad(o.bandM || Sm, o.band, fr.P(cu + r * Math.cos(a0), ys + r * Math.sin(a0), -0.04), fr.P(cu + R * Math.cos(a0), ys + R * Math.sin(a0), -0.04), fr.P(cu + R * Math.cos(a1), ys + R * Math.sin(a1), -0.04), fr.P(cu + r * Math.cos(a1), ys + r * Math.sin(a1), -0.04), fr.n); }
    }
    if (o.fcol) fq(Mt, o.fcol, fr, u0 - 0.05, u1 + 0.05, y0 - 0.05, ys, dep + 0.015);
  }
  function awning(fr, u0, u1, y, drop, out, col, col2, n = 0, val = 0.32) {
    const k = n || 1, w = (u1 - u0) / k;
    for (let i = 0; i < k; i++) {
      const a = u0 + i * w, b = a + w, c = col2 && i % 2 ? col2 : col;
      quad(Sm, c, fr.P(a, y, 0), fr.P(b, y, 0), fr.P(b, y - drop, -out), fr.P(a, y - drop, -out), [fr.n[0], 1, fr.n[2]]);
      fq(Sm, c, fr, a, b, y - drop - val, y - drop, -out);
      // (the cloth from below and behind, 2 cm in)
      quad(Sm, c, fr.P(a, y - 0.02, 0), fr.P(b, y - 0.02, 0), fr.P(b, y - drop - 0.02, -out + 0.02), fr.P(a, y - drop - 0.02, -out + 0.02), [-fr.n[0], -1, -fr.n[2]]);
      quad(Sm, c, fr.P(a, y - drop - val, -out + 0.02), fr.P(b, y - drop - val, -out + 0.02), fr.P(b, y - drop, -out + 0.02), fr.P(a, y - drop, -out + 0.02), [-fr.n[0], 0, -fr.n[2]]);
    }
    for (const [u, s] of [[u0, -1], [u1, 1]]) for (const k of [0, 1]) { const w = u - s * k * 0.02; tri(Sm, col, fr.P(w, y, 0), fr.P(w, y - drop, -out), fr.P(w, y - drop - val, -out), [fr.d[0] * s * (1 - 2 * k), 0, fr.d[2] * s * (1 - 2 * k)]); }
  }
  function shopfront(fr, u0, u1, y0, y1, dep, o = {}) {
    noteFront(fr, u0, u1, y0, y1, dep, o);
    const fc = o.fcol || '#1d1f22', n = Math.max(1, Math.round((u1 - u0) / (o.step || 2.4))), w = (u1 - u0) / n, tr = Math.min(y1 - 0.5, y0 + (o.tr ?? 2.7));
    fq(Gl, o.glass || '#4a5862', fr, u0, u1, y0 + 0.35, y1, dep);
    fb(Mt, fc, fr, u0, u1, y0, y0 + 0.35, dep - 0.06, dep, 'ft');
    fb(Mt, fc, fr, u0, u1, tr - 0.05, tr + 0.05, dep - 0.08, dep, 'ftb');
    fb(Mt, fc, fr, u0, u1, y1 - 0.12, y1, dep - 0.08, dep, 'fb');
    for (let i = 0; i <= n; i++) { const u = u0 + i * w; fb(Mt, fc, fr, u - 0.05, u + 0.05, y0, y1, dep - 0.09, dep, i === 0 ? 'fr' : i === n ? 'fl' : 'flr'); }
    if (o.door !== undefined) { const u = o.door; fb(Mt, fc, fr, u - 0.95, u + 0.95, tr - 0.06, tr + 0.04, dep - 0.1, dep - 0.08, 'f'); fb(Mt, '#9aa0a4', fr, u - 0.55, u + 0.55, 1.0, 1.05, dep - 0.16, dep - 0.1, 'ftb'); }
  }
  // a parapet ring and a roof membrane over a body that stops at y
  const roofCap = (M, col, ring, y, h, t = 0.3, rcol = '#8b8d8c') => { slab(M, col, ring, y, y + h, [kit.offset(ring, -t)]); slab(Sm, rcol, kit.offset(ring, -t), y, y + 0.06); };
  const coping = (col, ring, y, out = 0.06) => { for (const e of edges(ring)) fb(Sm, col, e.fr, -out, e.L + out, y, y + 0.14, -out - 0.02, 0.25, 'ftb'); };
  const roofUnits = (cx, cz, y, list) => { for (const [dx, dz, w, d, h, col] of list) box(Sm, col || '#a3a6a5', cx + dx - w / 2, cx + dx + w / 2, y, y + h, cz + dz - d / 2, cz + dz + d / 2); };
  const fpRing = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };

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
    iserif: (s) => `italic 700 ${s}px Georgia, "Times New Roman", serif`,
    script: (s) => `italic 700 ${s}px "Snell Roundhand", "Brush Script MT", "Apple Chancery", cursive`,
    geo: (s) => `500 ${s}px Futura, "Century Gothic", "Trebuchet MS", sans-serif`,
    round: (s) => `800 ${s}px "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif`,
    cjk: (s) => `700 ${s}px "PingFang SC", "Hiragino Sans GB", "Heiti SC", "Microsoft YaHei", sans-serif`,
  };
  function fitText(s, font, cx, cy, w, h, color, scale = 0.72, track = 0, stroke) {
    let size = Math.floor(h * scale); g2.font = font(size);
    if (track) g2.letterSpacing = track + 'px';
    let tw = g2.measureText(s).width;
    while (tw > w && size > h * 0.4) { size--; g2.font = font(size); tw = g2.measureText(s).width; }
    g2.save(); g2.translate(cx, cy); if (tw > w) g2.scale(w / tw, 1);
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    if (stroke) { g2.lineWidth = stroke[1]; g2.strokeStyle = stroke[0]; g2.lineJoin = 'round'; g2.strokeText(s, 0, size * 0.05); }
    g2.fillStyle = color; g2.fillText(s, 0, size * 0.05); g2.restore();
    g2.letterSpacing = '0px';
  }
  function board(x, y, w, h, bg, inner, rule) {
    g2.fillStyle = bg; g2.fillRect(x, y, w, h);
    const gr = g2.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.14)');
    g2.fillStyle = gr; g2.fillRect(x, y, w, h);
    if (rule) { g2.strokeStyle = rule; g2.lineWidth = 4; g2.strokeRect(x + 6, y + 6, w - 12, h - 12); }
    inner();
  }
  const rrect = (x, y, w, h, r) => { g2.beginPath(); g2.moveTo(x + r, y); g2.arcTo(x + w, y, x + w, y + h, r); g2.arcTo(x + w, y + h, x, y + h, r); g2.arcTo(x, y + h, x, y, r); g2.arcTo(x, y, x + w, y, r); g2.closePath(); };
  const SIGN = {
    summit: (x, y, w, h) => fitText('THE SUMMIT', FONT.serif, x + w / 2, y + h / 2, w * 0.95, h, '#f3f1ea', 0.8, 6),
    mogetee: (x, y, w, h) => { g2.fillStyle = '#e46a92'; g2.beginPath(); g2.arc(x + h * 0.5, y + h / 2, h * 0.3, 0, 7); g2.fill(); fitText('MOGE TEE', FONT.geo, x + h + (w - h) / 2, y + h / 2, w - h * 1.1, h, '#3b3b3e', 0.72, 6); },
    redscript: (x, y, w, h) => board(x, y, w, h, '#c4201d', () => { g2.strokeStyle = '#ffffff'; g2.lineWidth = h * 0.08; g2.lineCap = 'round'; g2.beginPath(); for (let i = 0; i < 9; i++) { const xx = x + w * (0.12 + i * 0.085); g2.moveTo(xx, y + h * 0.62); g2.quadraticCurveTo(xx + w * 0.03, y + h * (i % 2 ? 0.2 : 0.3), xx + w * 0.06, y + h * 0.6); } g2.stroke(); g2.fillStyle = '#ffffff'; g2.fillRect(x + w * 0.1, y + h * 0.74, w * 0.8, h * 0.05); }),
    blueflag: (x, y, w, h) => board(x, y, w, h, '#1f3f8f', () => { g2.fillStyle = '#ffffff'; g2.fillRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.12); g2.fillRect(x + w * 0.2, y + h * 0.55, w * 0.45, h * 0.1); }),
    illinois: (x, y, w, h) => { g2.fillStyle = '#ff5f05'; const s = h * 0.62, bx = x + h * 0.25, by = y + h * 0.19; g2.fillRect(bx, by, s * 0.75, s * 0.18); g2.fillRect(bx, by + s * 0.82, s * 0.75, s * 0.18); g2.fillRect(bx + s * 0.22, by, s * 0.31, s); fitText('ILLINOIS', FONT.cond, x + h * 0.9 + (w - h) / 2, y + h / 2, w - h * 1.1, h, '#ffffff', 0.62, 5); },
    lando: (x, y, w, h) => fitText('LANDO PLACE', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#ffffff', 0.6, 5),
    seven07: (x, y, w, h) => { g2.font = FONT.geo(Math.floor(h * 0.7)); g2.letterSpacing = '10px'; const a = g2.measureText('SEVEN').width; g2.font = FONT.geo(Math.floor(h * 0.4)); const b = g2.measureText('07').width; const s = Math.min(1, w * 0.94 / (a + b)); g2.save(); g2.translate(x + w / 2 - (a + b) * s / 2, y + h * 0.56); g2.scale(s, 1); g2.textBaseline = 'middle'; g2.fillStyle = '#e9ecee'; g2.font = FONT.geo(Math.floor(h * 0.7)); g2.fillText('SEVEN', 0, 0); g2.font = FONT.geo(Math.floor(h * 0.4)); g2.fillText('07', a, -h * 0.17); g2.restore(); g2.letterSpacing = '0px'; },
    t3: (x, y, w, h) => board(x, y, w, h, '#16244a', () => { g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; g2.strokeRect(x + h * 0.18, y + h * 0.2, h * 0.6, h * 0.6); fitText('T3', FONT.sans, x + h * 0.48, y + h / 2, h * 0.5, h * 0.5, '#ffffff', 0.9); fitText('THE TOWER AT THIRD', FONT.cond, x + h + (w - h) / 2, y + h / 2, w - h * 1.2, h, '#ffffff', 0.42, 4); }),
    n605: (x, y, w, h) => fitText('605', FONT.geo, x + w / 2, y + h / 2, w * 0.9, h, '#d9d6cf', 0.85, 6),
    dimsum: (x, y, w, h) => board(x, y, w, h, '#151515', () => { const c = x + w / 2, m = y + h * 0.44, r = Math.min(w, h) * 0.28; g2.strokeStyle = '#f2efe8'; g2.lineWidth = r * 0.16; g2.beginPath(); g2.ellipse(c, m, r, r * 0.55, 0, 0, 7); g2.stroke(); g2.beginPath(); g2.moveTo(c - r, m); g2.lineTo(c - r * 0.85, m + r * 0.6); g2.lineTo(c + r * 0.85, m + r * 0.6); g2.lineTo(c + r, m); g2.stroke(); fitText('DIM SUM HOUSE', FONT.cond, c, y + h * 0.86, w * 0.84, h * 0.16, '#f2efe8', 0.95, 2); }),
    jurassic: (x, y, w, h) => { const gr = g2.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#5f9a8e'); gr.addColorStop(0.5, '#e8e1d0'); gr.addColorStop(1, '#6aa595'); g2.fillStyle = gr; g2.fillRect(x, y, w, h); g2.fillStyle = 'rgba(40,90,70,0.55)'; for (let i = 0; i < 14; i++) { g2.beginPath(); g2.ellipse(x + hsh(i, 5) * w, y + hsh(i, 6) * h, w * 0.06, h * 0.12, hsh(i, 7) * 3, 0, 7); g2.fill(); } g2.fillStyle = '#8c2a2e'; rrect(x + w * 0.33, y + h * 0.28, w * 0.34, h * 0.44, h * 0.2); g2.fill(); fitText('JURASSIC', FONT.cond, x + w / 2, y + h / 2, w * 0.3, h * 0.4, '#f4e7c8', 0.85, 2); },
    tattoo: (x, y, w, h) => fitText('NEW LIFE TATTOO', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#f2f2ee', 0.7, 4),
    mural: (x, y, w, h) => {
      g2.fillStyle = '#c8261e'; g2.fillRect(x, y, w, h);
      const card = (cx, cy, cw, ch) => { g2.fillStyle = '#efe6cf'; g2.fillRect(cx, cy, cw, ch); g2.strokeStyle = '#1b1b1b'; g2.lineWidth = 2; g2.strokeRect(cx, cy, cw, ch); };
      card(x + w * 0.02, y + h * 0.08, w * 0.16, h * 0.84); g2.fillStyle = '#141414'; g2.beginPath(); g2.ellipse(x + w * 0.1, y + h * 0.45, w * 0.035, h * 0.28, 0.3, 0, 7); g2.fill(); g2.beginPath(); g2.arc(x + w * 0.12, y + h * 0.2, h * 0.08, 0, 7); g2.fill();
      card(x + w * 0.2, y + h * 0.08, w * 0.15, h * 0.4); g2.strokeStyle = '#b5281f'; g2.lineWidth = 3; for (let i = 0; i < 5; i++) { g2.beginPath(); g2.moveTo(x + w * 0.22, y + h * (0.14 + i * 0.06)); g2.lineTo(x + w * 0.33, y + h * (0.18 + i * 0.05)); g2.stroke(); }
      card(x + w * 0.2, y + h * 0.52, w * 0.15, h * 0.4); g2.fillStyle = '#3f7a3a'; g2.beginPath(); g2.ellipse(x + w * 0.275, y + h * 0.72, w * 0.03, h * 0.15, 0.4, 0, 7); g2.fill();
      g2.fillStyle = '#1e2a4a'; g2.fillRect(x + w * 0.37, y + h * 0.04, w * 0.61, h * 0.92);
      g2.fillStyle = '#efe6cf'; g2.beginPath(); g2.ellipse(x + w * 0.72, y + h * 0.3, w * 0.09, h * 0.24, 0, 0, 7); g2.fill();
      g2.fillStyle = '#141414'; g2.beginPath(); g2.arc(x + w * 0.69, y + h * 0.28, h * 0.06, 0, 7); g2.arc(x + w * 0.76, y + h * 0.28, h * 0.06, 0, 7); g2.fill();
      g2.strokeStyle = '#efe6cf'; g2.lineWidth = h * 0.05; for (let i = 0; i < 6; i++) { g2.beginPath(); g2.moveTo(x + w * 0.64, y + h * (0.6 + i * 0.06)); g2.lineTo(x + w * 0.86, y + h * (0.58 + i * 0.06)); g2.stroke(); }
      g2.fillStyle = '#d9452b'; g2.beginPath(); g2.ellipse(x + w * 0.5, y + h * 0.45, w * 0.07, h * 0.36, -0.5, 0, 7); g2.fill();
    },
    royalbbq: (x, y, w, h) => { g2.fillStyle = '#d1261f'; g2.beginPath(); g2.moveTo(x + h * 0.45, y + h * 0.12); g2.quadraticCurveTo(x + h * 0.85, y + h * 0.5, x + h * 0.45, y + h * 0.9); g2.quadraticCurveTo(x + h * 0.1, y + h * 0.5, x + h * 0.45, y + h * 0.12); g2.fill(); fitText('Royal BBQ', FONT.iserif, x + h + (w - h) / 2, y + h * 0.4, w - h * 1.1, h * 0.7, '#d1261f', 0.9, 0, ['#ffffff', 5]); fitText('皇家港式烧腊', FONT.cjk, x + h + (w - h) / 2, y + h * 0.82, (w - h) * 0.6, h * 0.28, '#d1261f', 0.95); },
    underground: (x, y, w, h) => board(x, y, w, h, '#141414', () => { fitText('UNDERGROUND', FONT.sans, x + w / 2, y + h * 0.38, w * 0.86, h * 0.5, '#f4f4f0', 0.85, 3); fitText('PRINTING', FONT.cond, x + w / 2, y + h * 0.76, w * 0.5, h * 0.3, '#f4f4f0', 0.9, 6); }, '#5a5a5a'),
    tshirts: (x, y, w, h) => { fitText('CUSTOM', FONT.cond, x + w / 2, y + h * 0.2, w * 0.4, h * 0.22, '#ffffff', 0.9, 3); fitText('T-Shirts', FONT.script, x + w / 2, y + h * 0.52, w * 0.8, h * 0.4, '#ffffff', 0.95); fitText('& MORE!', FONT.cond, x + w / 2, y + h * 0.84, w * 0.4, h * 0.22, '#ffffff', 0.9, 3); },
    leasing: (x, y, w, h) => board(x, y, w, h, '#1f6fb3', () => { fitText('LEASING', FONT.cond, x + w * 0.42, y + h / 2, w * 0.7, h, '#ffffff', 0.62, 6); g2.fillStyle = '#ffffff'; g2.fillRect(x + w * 0.84, y + h * 0.25, h * 0.5, h * 0.5); }),
    noodles: (x, y, w, h) => board(x, y, w, h, '#1a1a1a', () => { fitText('noodles', FONT.round, x + w * 0.36, y + h / 2, w * 0.55, h, '#f2f0ea', 0.62); fitText('& COMPANY', FONT.cond, x + w * 0.8, y + h / 2, w * 0.3, h * 0.5, '#d22630', 0.8, 2); }),
    nwin: (x, y, w, h) => fitText('NOODLES WORLD KITCHEN', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#f3efe6', 0.6, 3),
    zhang: (x, y, w, h) => { fitText('张亮麻辣烫', FONT.cjk, x + w * 0.36, y + h * 0.45, w * 0.62, h * 0.8, '#ffffff', 0.85); fitText('ZHANGLIANG', FONT.sans, x + w * 0.36, y + h * 0.88, w * 0.4, h * 0.18, '#ffffff', 0.95, 4); g2.fillStyle = '#e8322b'; rrect(x + w * 0.72, y + h * 0.2, w * 0.24, h * 0.5, 6); g2.fill(); fitText('DIY MALATANG', FONT.cond, x + w * 0.84, y + h * 0.45, w * 0.2, h * 0.3, '#ffffff', 0.8, 1); },
    murphys: (x, y, w, h) => board(x, y, w, h, '#1f5a34', () => { fitText("Murphy's Pub", FONT.serif, x + w * 0.44, y + h / 2, w * 0.74, h, '#f1e3b8', 0.66); const c = x + w * 0.9, m = y + h / 2, r = h * 0.14; g2.fillStyle = '#7bc043'; for (const a of [0, 2.1, 4.2]) { g2.beginPath(); g2.arc(c + Math.cos(a - 1.57) * r, m + Math.sin(a - 1.57) * r, r, 0, 7); g2.fill(); } }, '#c8a24a'),
    shamrock: (x, y, w, h) => { const c = x + w / 2, m = y + h * 0.45, r = Math.min(w, h) * 0.2; g2.fillStyle = '#e9e1c3'; g2.beginPath(); g2.arc(c, m, r * 2.3, 0, 7); g2.fill(); g2.fillStyle = '#2f8a3a'; for (const a of [0, 2.1, 4.2]) { g2.beginPath(); g2.arc(c + Math.cos(a - 1.57) * r, m + Math.sin(a - 1.57) * r, r, 0, 7); g2.fill(); } fitText('PUB', FONT.serif, c, y + h * 0.84, w * 0.5, h * 0.2, '#1f5a34', 0.95, 3); },
    yogi: (x, y, w, h) => board(x, y, w, h, '#151515', () => { g2.fillStyle = '#f2f2f2'; g2.beginPath(); g2.ellipse(x + h * 0.55, y + h / 2, h * 0.3, h * 0.24, 0, 0, 7); g2.fill(); fitText('yogi', FONT.round, x + h + (w - h) / 2, y + h / 2, w - h * 1.2, h, '#f2f2f2', 0.66); }),
    atomic: (x, y, w, h) => { const c = x + h * 0.55, m = y + h / 2; g2.strokeStyle = '#1f5fae'; g2.lineWidth = 4; for (const a of [0, 1.05, 2.1]) { g2.beginPath(); g2.ellipse(c, m, h * 0.42, h * 0.16, a, 0, 7); g2.stroke(); } g2.fillStyle = '#e8402a'; g2.beginPath(); g2.arc(c, m, h * 0.1, 0, 7); g2.fill(); fitText('ATOMIC WINGS', FONT.sans, x + h * 1.1 + (w - h * 1.1) / 2, y + h / 2, w - h * 1.25, h, '#e5512a', 0.7, 2, ['#f4ece0', 4]); },
    usps: (x, y, w, h) => board(x, y, w, h, '#24418f', () => { g2.fillStyle = '#ffffff'; g2.fillRect(x, y + h * 0.04, w, h * 0.07); g2.fillRect(x, y + h * 0.89, w, h * 0.07); const bx = x + w * 0.5 - h * 0.62; g2.fillStyle = '#ffffff'; g2.fillRect(bx, y + h * 0.18, h * 1.24, h * 0.64); g2.fillStyle = '#24418f'; g2.beginPath(); g2.moveTo(bx + h * 0.1, y + h * 0.7); g2.lineTo(bx + h * 0.55, y + h * 0.25); g2.lineTo(bx + h * 1.15, y + h * 0.3); g2.lineTo(bx + h * 0.8, y + h * 0.48); g2.lineTo(bx + h * 0.5, y + h * 0.75); g2.fill(); g2.fillStyle = '#ffffff'; g2.beginPath(); g2.arc(bx + h * 0.82, y + h * 0.38, h * 0.04, 0, 7); g2.fill(); fitText('Post Office', FONT.iserif, bx + h * 0.62, y + h * 0.76, h * 1.1, h * 0.12, '#24418f', 0.95); }),
    pantry: (x, y, w, h) => fitText('ILLINI PANTRY', FONT.iserif, x + w / 2, y + h / 2, w * 0.96, h, '#f7f4ee', 0.82, 2, ['#1a2a5a', 6]),
    dunkin: (x, y, w, h) => fitText("DUNKIN'", FONT.round, x + w / 2, y + h / 2, w * 0.92, h, '#ff671f', 0.82, 2),
    yummy: (x, y, w, h) => fitText('YUMMY FUTURE', FONT.sans, x + w / 2, y + h / 2, w * 0.92, h, '#f2f4fa', 0.66, 3),
    thai: (x, y, w, h) => { fitText('THAI FUSION', FONT.iserif, x + w * 0.56, y + h * 0.44, w * 0.72, h * 0.7, '#f4f2ec', 0.85, 2); fitText('CHAMPAIGN', FONT.cond, x + w * 0.56, y + h * 0.84, w * 0.3, h * 0.2, '#f4f2ec', 0.9, 3); g2.fillStyle = '#f4f2ec'; g2.beginPath(); g2.moveTo(x + w * 0.1, y + h * 0.75); g2.quadraticCurveTo(x + w * 0.13, y + h * 0.15, x + w * 0.16, y + h * 0.75); g2.fill(); },
    yourprice: (x, y, w, h) => { g2.fillStyle = '#e8622b'; g2.beginPath(); g2.arc(x + h * 0.5, y + h / 2, h * 0.32, 0, 7); g2.fill(); fitText('YOUR PRICE BOBA', FONT.cond, x + h + (w - h) / 2, y + h / 2, w - h * 1.2, h, '#3b3b3b', 0.6, 3); },
    cracked: (x, y, w, h) => { g2.fillStyle = '#f7f5ef'; g2.beginPath(); g2.ellipse(x + w / 2, y + h / 2, w * 0.47, h * 0.44, 0, 0, 7); g2.fill(); g2.lineWidth = 5; g2.strokeStyle = '#1c1c1c'; g2.stroke(); g2.fillStyle = '#f2c230'; g2.beginPath(); g2.ellipse(x + w * 0.2, y + h * 0.5, h * 0.2, h * 0.26, 0, 0, 7); g2.fill(); fitText('Cracked', FONT.script, x + w * 0.56, y + h / 2, w * 0.66, h * 0.8, '#1c1c1c', 0.95); },
    kkitchen: (x, y, w, h) => board(x, y, w, h, '#26282a', () => fitText('KUNG FU KITCHEN', FONT.cond, x + w / 2, y + h / 2, w * 0.88, h, '#efe7d6', 0.56, 3)),
    sushiramen: (x, y, w, h) => board(x, y, w, h, '#1d1d1d', () => { g2.strokeStyle = '#f0ece2'; g2.lineWidth = 3; g2.beginPath(); g2.ellipse(x + h * 0.6, y + h / 2, h * 0.38, h * 0.2, 0, 0, 7); g2.stroke(); fitText('SUSHI RAMEN', FONT.sans, x + h * 1.1 + (w - h * 1.1) / 2, y + h * 0.42, w - h * 1.3, h * 0.6, '#f0ece2', 0.9, 2); fitText('SUSHI · NOODLE · BENTO', FONT.cond, x + h * 1.1 + (w - h * 1.1) / 2, y + h * 0.8, (w - h * 1.3) * 0.8, h * 0.22, '#f0ece2', 0.9, 2); }),
    teamoji: (x, y, w, h) => { g2.fillStyle = '#2f6db5'; g2.beginPath(); g2.arc(x + w * 0.88, y + h / 2, h * 0.24, 0, 7); g2.fill(); fitText('Teamoji', FONT.round, x + w * 0.42, y + h / 2, w * 0.76, h, '#f6f5f2', 0.7, 1, ['#3a3a3a', 3]); },
    afterwords: (x, y, w, h) => fitText('afterwords', FONT.serif, x + w / 2, y + h / 2, w * 0.9, h, '#f2f2ee', 0.72, 2),
    urgent: (x, y, w, h) => board(x, y, w, h, '#d6336c', () => fitText('URGENT CARE', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#ffffff', 0.62, 6)),
    doctor: (x, y, w, h) => board(x, y, w, h, '#d6336c', () => fitText('DOCTOR IS IN', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#ffffff', 0.62, 6)),
    cocomero: (x, y, w, h) => { const t = 'COCOMERO'; g2.font = FONT.round(Math.floor(h * 0.62)); const tw = g2.measureText(t).width, s = Math.min(1, w * 0.86 / tw); g2.save(); g2.translate(x + w / 2 - tw * s / 2, y + h / 2); g2.scale(s, 1); g2.textBaseline = 'middle'; let xx = 0; for (let i = 0; i < t.length; i++) { const c = t[i], cw = g2.measureText(c).width; g2.lineWidth = 5; g2.strokeStyle = '#ffffff'; g2.strokeText(c, xx, 4); g2.fillStyle = i < 4 ? '#e5322d' : '#58a83a'; g2.fillText(c, xx, 4); xx += cw; } g2.restore(); },
    illcafe: (x, y, w, h) => fitText('FROZEN YOGURT · CAFE', FONT.cond, x + w / 2, y + h / 2, w * 0.92, h, '#ffffff', 0.62, 3),
    qdoba: (x, y, w, h) => board(x, y, w, h, '#3a1f17', () => fitText('QDOBA', FONT.sans, x + w / 2, y + h / 2, w * 0.8, h, '#f2e6cf', 0.68, 6), '#c9a46b'),
    pantryopen: (x, y, w, h) => board(x, y, w, h, '#f4f1e8', () => fitText('LIQUOR · GROCERY · SNACKS', FONT.cond, x + w / 2, y + h / 2, w * 0.9, h, '#1a2a5a', 0.55, 2)),
    cafeblue: (x, y, w, h) => fitText('CAFE', FONT.geo, x + w / 2, y + h / 2, w * 0.8, h, '#ffffff', 0.7, 10),
    windstream: (x, y, w, h) => fitText('windstream', FONT.round, x + w / 2, y + h / 2, w * 0.9, h, '#1c5f9f', 0.7),
    att: (x, y, w, h) => { g2.fillStyle = '#009fdb'; g2.beginPath(); g2.arc(x + h * 0.5, y + h / 2, h * 0.36, 0, 7); g2.fill(); g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; for (let i = -2; i <= 2; i++) { g2.beginPath(); g2.ellipse(x + h * 0.5, y + h / 2 + i * h * 0.12, h * 0.36, h * 0.05, 0, 0, 7); g2.stroke(); } fitText('AT&T', FONT.sans, x + h + (w - h) / 2, y + h / 2, w - h * 1.2, h, '#3a3a3a', 0.6, 2); },
    joes: (x, y, w, h) => board(x, y, w, h, '#1f3a2a', () => fitText("JOE'S BREWERY", FONT.serif, x + w / 2, y + h / 2, w * 0.88, h, '#efe2bf', 0.6, 4), '#b89a52'),
    smile: (x, y, w, h) => fitText('SMILE STUDENT LIVING', FONT.round, x + w / 2, y + h / 2, w * 0.95, h, '#ffffff', 0.6, 2),
  };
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
    const U0 = (s.x + 0.5) / AW, U1 = (s.x + s.w - 0.5) / AW, V1 = 1 - (s.y + 0.5) / AH, V0 = 1 - (s.y + s.h - 0.5) / AH;
    const p = [fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep)];
    const t = rot ? [[U0, V1], [U0, V0], [U1, V0], [U1, V1]] : [[U0, V0], [U1, V0], [U1, V1], [U0, V1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { SG.pos.push(...p[i]); SG.uv.push(...t[i]); }
  }

  const C = {
    roof: '#8b8d8c', mech: '#a3a6a5', blk: '#1c1e21', white: '#e6e5e0', offwhite: '#dad7cf', lime: '#d9d3c4', conc: '#b5b1a8',
    red: '#8e4a36', brown: '#6e4334', buff: '#c4a173', tan: '#b48459', orange: '#b5693f', cream: '#ddd2bb',
  };
  yield;

  // =================================================================== SEVEN07 (w908468525), 14 storeys
  {
    const fp = fpRing('w908468525');
    if (fp) {
      const B2 = 8.2, FH = 3.05, NF = 12, TOP = B2 + NF * FH, DW = 27;              // the dark half: the 27 m by Fourth Street
      const DK = '#3b3634', DK2 = '#2f2b29', WP = '#e4e4e0', WP2 = '#cfd1d0', LIM = '#dcd6c8';
      // the tower stands on the real outline (turned 0.8 degrees off the grid), split DW metres in from Fourth Street
      let NE, NW, SE, SW;
      if (fp.length === 4) {
        const byZ = fp.slice().sort((a, b) => a[1] - b[1]);
        [NE, NW] = byZ.slice(0, 2).sort((a, b) => b[0] - a[0]); [SE, SW] = byZ.slice(2).sort((a, b) => b[0] - a[0]);
      } else {
        const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]), X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs);
        NE = [X1, Z0]; NW = [X0, Z0]; SE = [X1, Z1]; SW = [X0, Z1];
      }
      const along = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]; };
      const ND = along(NE, NW, DW), SD = along(SE, SW, DW);
      const dark = [ND, NE, SE, SD], white = [NW, ND, SD, SW];
      const cen = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
      slab(Sm, LIM, push(fp, e => e.nx > 0.9, 0.6), 0, B2);
      slab(Mt, DK, dark, B2, TOP);
      slab(Sm, WP, white, B2, TOP - FH);
      // limestone base: big panels, glass lobby on Fourth, the parking entrance on the south, service doors elsewhere.
      // Panel joints stop at the openings (they used to run across the glass, 5 mm in front of it).
      for (const e of edges(fp)) {
        const { fr, L } = e, fourth = e.nx > 0.9, south = e.nz > 0.9, open = [[-1, L + 1, 4.3, 4.4], [-1, L + 1, B2 - 0.1, B2]];
        fb(Sm, '#c9c2b2', fr, 0, L, 4.3, 4.4, -0.05, 0, 'f');
        if (fourth) {
          // the base is pushed 0.6 m in along Fourth Street: the shopfront stands 10 cm in front of that wall, not on it
          shopfront(fr, 3, L - 6, 0, 4.2, 0.5, { step: 1.6, door: L - 14, fcol: '#202224', rc: '#d8d1c3' });
          for (let u = 3; u < L - 6; u += 1.6) fq(Gl, gcol(wk++, '#2b3a46'), fr, u + 0.05, u + 1.55, 4.6, B2 - 0.3, 0.1);
          fb(Mt, '#232527', fr, L - 20, L - 8, 4.3, 4.55, -2.2, 0, 'ftblr');                  // lobby canopy
          sign(fr, L - 19.5, L - 8.5, 4.6, 5.6, -2.0, 'seven07');
          open.push([3, L - 6, 0, B2 - 0.3]);
        } else if (south) {
          for (const [a, b] of [[L - 22, L - 16], [L - 14, L - 8]]) { fq(Sm, '#2e3032', fr, a, b, 0, 3.6, -0.06); fb(Sm, '#efebe2', fr, a - 0.4, a, 0, 4.0, -0.25, 0, 'flr'); fb(Sm, '#efebe2', fr, b, b + 0.4, 0, 4.0, -0.25, 0, 'flr'); fb(Sm, '#efebe2', fr, a - 0.4, b + 0.4, 3.6, 4.2, -0.25, 0, 'fb'); open.push([a - 0.4, b + 0.4, 0, 4.2]); }
          for (let u = 3; u < L - 26; u += 6) { win(fr, u, u + 3.2, 1.2, 3.4, { glass: '#2a3540', plain: true, dep: -0.04, ring: true }); open.push([u - 0.06, u + 3.26, 1.14, 3.46]); }
        } else for (let u = 3; u < L - 3; u += 7) { win(fr, u, u + 2.6, 1.2, 3.4, { glass: '#2a3540', plain: true, dep: -0.04, ring: true }); open.push([u - 0.06, u + 2.66, 1.14, 3.46]); }
        for (let u = 0; u <= L + 0.01; u += 4.2) {
          const cut = open.filter(o => u + 0.03 > o[0] && u - 0.03 < o[1]).map(o => [o[2], o[3]]).sort((a, b) => a[0] - b[0]);
          let y = 0.4;
          for (const [c0, c1] of cut) { if (c0 > y + 0.05) fb(Sm, '#cbc4b4', fr, u - 0.03, u + 0.03, y, c0, -0.04, 0, 'f'); y = Math.max(y, c1); }
          if (B2 > y + 0.05) fb(Sm, '#cbc4b4', fr, u - 0.03, u + 0.03, y, B2, -0.04, 0, 'f');
        }
      }
      // the dark half: ribbed charcoal panels, punched windows in pairs, a two-storey blue curtain wall wrapping the
      // north-east corner over the lobby canopy (east face: u runs north, so L-16..L; north face: u runs west from the
      // corner, so 0..16). Each face's glass runs 0.37 m past the corner so the two meet.
      for (const e of edges(dark)) {
        const { fr, L } = e;
        if (e.nx < -0.9) continue;
        const nb = Math.max(1, Math.round(L / 3.2)), bw = L / nb, fourth = e.nx > 0.9, north = e.nz < -0.9;
        const cw0 = fourth ? L - 16 : north ? -0.37 : NaN, cw1 = fourth ? L + 0.37 : north ? 16 : NaN, cw = cw0 === cw0;
        if (cw) {
          fb(Mt, '#1e2226', fr, cw0, cw1, B2, B2 + 2 * FH, -0.35, 0, 'b');
          for (let u = cw0 + 0.1; u < cw1 - 0.1; u += 1.6) for (const k of [0, 1]) fq(Gl, gcol(wk++, '#3a6a9a'), fr, u + 0.04, Math.min(cw1 - 0.1, u + 1.56), B2 + k * FH + 0.08, B2 + (k + 1) * FH - 0.06, -0.37);
          for (let u = cw0; u <= cw1 + 0.01; u += 1.6) fb(Mt, '#1b1e22', fr, u - 0.04, u + 0.04, B2, B2 + 2 * FH, -0.45, -0.35, 'flr');
          for (const y of [B2, B2 + FH, B2 + 2 * FH]) fb(Mt, '#1b1e22', fr, cw0, cw1, y - 0.08, y + 0.08, -0.47, -0.35, 'ftb');
        }
        for (let k = 0; k < NF; k++) {
          const y = B2 + k * FH;
          for (let b = 0; b < nb; b++) {
            const u0 = b * bw, u1 = (b + 1) * bw, cu = (u0 + u1) / 2;
            if (cw && k < 2 && cu > cw0 && cu < cw1) continue;
            if (hsh(b, k, e.i) < 0.12) continue;
            // the windows stand proud of the 6 cm ribs (they used to sit exactly on the rib faces and flicker with them)
            win(fr, cu - 0.75, cu + 0.75, y + 0.75, y + FH - 0.45, { frame: 0.05, fcol: '#1b1d1f', dep: -0.10, mull: hsh(b, k) < 0.5, ring: true });
          }
        }
        for (let u = 0.4; u < L - 0.3; u += 0.8) fb(Mt, DK2, fr, u - 0.04, u + 0.04, B2, TOP - 0.5, -0.06, 0, 'flr');
        fb(Mt, '#2a2725', fr, -0.15, L + 0.15, TOP - 0.5, TOP, -0.25, 0, 'ftb');
      }
      // the white half: white panels, grey windows two by two, dark accent columns, a storey lower
      for (const e of edges(white)) {
        const { fr, L } = e;
        if (e.nx > 0.9) continue;
        const nb = Math.max(1, Math.round(L / 3.4)), bw = L / nb, T = TOP - FH;
        for (let k = 0; k < NF - 1; k++) {
          const y = B2 + k * FH;
          for (let b = 0; b < nb; b++) {
            const u0 = b * bw, u1 = (b + 1) * bw, cu = (u0 + u1) / 2, acc = b % 5 === 2;
            // accent panel 5 cm off the wall, windows 5 cm in front of that (2 cm and 1.5 cm gaps flickered from afar)
            if (acc) fq(Mt, '#4a4c4f', fr, u0 + 0.15, u1 - 0.15, y + 0.06, y + FH - 0.06, -0.05);
            win(fr, cu - 0.8, cu + 0.8, y + 0.7, y + FH - 0.4, { frame: 0.06, fcol: acc ? '#2a2c2e' : '#6c7176', dep: -0.08, glass: acc ? undefined : '#3c4a56', ring: true });
          }
          fb(Sm, WP2, fr, 0, L, y - 0.06, y + 0.06, -0.06, 0, 'ft');
        }
        fb(Sm, '#efefec', fr, -0.15, L + 0.15, T - 0.45, T, -0.2, 0, 'ftb');
      }
      roofCap(Mt, '#2a2725', dark, TOP, 1.1, 0.25); roofCap(Sm, '#efefec', white, TOP - FH, 1.0, 0.25);
      roofUnits(...cen(dark), TOP, [[0, 0, 8, 10, 3.6, '#c9c9c4'], [8, 8, 3, 3, 1.4], [-8, -10, 2.6, 2.6, 1.2]]);
      roofUnits(...cen(white), TOP - FH, [[-8, 0, 4, 4, 1.6], [6, 5, 3, 3, 1.3], [16, -6, 2.4, 2.4, 1.1]]);
    }
  }
  yield;

  // =================================================================== THE TOWER AT THIRD PARKING DECK (w524440299)
  {
    const fp = fpRing('w524440299');
    if (fp) {
      const DECKS = [0, 3.1, 6.2, 9.3], CON = '#b9b5ac', RUST = '#8a4a34';
      const inner = kit.offset(fp, -0.9);
      slab(Sm, '#3b3d3f', inner, 0, 9.0);                                // the dark interior, seen through the open sides (ends inside the top deck)
      for (let i = 1; i < DECKS.length; i++) slab(Sm, CON, fp, DECKS[i] - 0.55, DECKS[i]);
      slab(Sm, '#7f817f', kit.offset(fp, -0.2), 9.3, 9.38);             // roof membrane, 8 cm proud (3 cm flickered from afar)
      for (const e of edges(fp)) {
        const { fr, L } = e, nb = Math.max(1, Math.round(L / 6.6)), bw = L / nb;
        for (let b = 0; b <= nb; b++) fb(Sm, CON, fr, b * bw - 0.3, b * bw + 0.3, 0, 9.3, 0, 0.6, 'flrk');   // columns
        for (let i = 1; i < DECKS.length; i++) {
          const y = DECKS[i];
          fb(Mt, RUST, fr, 0.3, L - 0.3, y, y + 0.9, 0.45, 0.5, i === DECKS.length - 1 ? 'ftk' : 'f');   // rust-red panels
          for (const yy of [y + 0.45, y + 1.05]) fb(Mt, '#1d1f21', fr, 0, L, yy - 0.03, yy + 0.03, -0.08, 0, 'ftbk');
          for (let u = 0.6; u < L - 0.3; u += 1.65) fb(Mt, '#1d1f21', fr, u - 0.03, u + 0.03, y, y + 1.08, -0.07, -0.01, 'fk');
        }
        // X bracing in alternate bays on the two lower levels
        for (let b = 1; b < nb - 1; b += 2) for (const [ya, yb] of [[0.3, 2.5], [3.4, 5.6]]) { strut(Mt, '#5d6266', fr, b * bw + 0.4, ya, (b + 1) * bw - 0.4, yb, 0.14, 0.3, 0.42); strut(Mt, '#5d6266', fr, (b + 1) * bw - 0.4, ya, b * bw + 0.4, yb, 0.14, 0.3, 0.42); }
        if (e.nx < -0.9) { sign(fr, L - 7, L - 0.6, 3.2, 5.2, -0.2, 't3'); fq(Sm, '#2c2e30', fr, L / 2 - 4, L / 2 + 4, 0, 2.6, 0.62); }
      }
      // stair tower at the north-west corner, light poles on the roof
      const sx = fp[3][0], sz = fp[3][1];
      box(Sm, '#c4c0b6', sx + 0.2, sx + 4.4, 0, 12.4, sz + 0.2, sz + 4.6);
      { const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
        for (const [dx, dz] of [[-14, -8], [14, -8], [-14, 8], [14, 8]]) { addG(Mt, '#55595d', kit.cyl(0.08, 0.1, 6, cx + dx, 9.3, cz + dz, 6)); box(Mt, '#3b3e41', cx + dx - 0.4, cx + dx + 0.4, 15.2, 15.45, cz + dz - 0.2, cz + dz + 0.2); } }
    }
  }

  // =================================================================== AT&T EXCHANGE (r20294702)
  {
    const fp = fpRing('r20294702');
    if (fp) {
      const main = fp.filter((p, i) => i < 14 || i > 18), wing = [fp[14], fp[15], fp[16], fp[17], fp[18], fp[19]];
      const H = 15.4, BUF = '#c8ab7e', BRZ = '#4a3a2c';
      slab(Bk, BUF, main, 0, H - 0.8); roofCap(Bk, BUF, main, H - 0.8, 0.8, 0.3);
      for (const e of edges(main)) {
        const { fr, L } = e;
        if (L < 2) continue;
        const nb = Math.max(1, Math.round(L / 5.2)), bw = L / nb;
        for (let b = 0; b <= nb; b++) fb(Mt, BRZ, fr, b * bw - 0.28, b * bw + 0.28, 0.3, H - 0.2, -0.22, 0, 'flr');
        fb(Mt, BRZ, fr, -0.1, L + 0.1, H - 0.7, H, -0.3, 0, 'ftb');
        fb(Sm, '#a99c86', fr, 0, L, 0, 0.5, -0.08, 0, 'ft');
      }
      slab(Bk, BUF, wing, 0, 4.6); roofCap(Bk, BUF, wing, 4.6, 0.5, 0.25);
      for (const e of edges(wing)) {
        const { fr, L } = e;
        if (L < 2) continue;
        fb(Mt, BRZ, fr, -0.1, L + 0.1, 4.3, 5.1, -0.3, 0, 'ftblr');
        if (e.nx < -0.9) { fq(Mt, '#5a5048', fr, L / 2 - 0.6, L / 2 + 0.6, 0, 2.3, -0.03); sign(fr, L / 2 + 1.5, L / 2 + 5.5, 2.6, 3.6, -0.05, 'att'); }
      }
      { const xs = main.map(p => p[0]), zs = main.map(p => p[1]); roofUnits((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, H - 0.8, [[0, -8, 6, 5, 2.4], [3, 10, 3, 3, 1.4], [-6, 2, 2.4, 2.4, 3.4, '#8d9092']]); }
    }
  }

  // =================================================================== THE SUMMIT (w618401363) and 505 E GREEN (w556871067)
  {
    const fp = fpRing('w618401363');
    if (fp) {
      const G = 4.6, FH = 3.1, NF = 7, TOP = G + NF * FH, BR = '#b8764a', LT = '#e3d6bd';
      body(Bk, BR, fp, 4.0, TOP, street(0, -1), 0.3); roofCap(Bk, BR, fp, TOP, 1.1, 0.3);
      const gf = face(fp, 0, -1);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = same(e, gf), side = Math.abs(e.nx) > 0.9;
        if (green) {
          // west end: the full-height dark glass bay, window graphics on the bottom three floors
          const g0 = 0.3, g1 = 6.8;
          fb(Mt, '#23272b', fr, g0, g1, 0, TOP + 0.4, -0.3, 0, 'ftlr');
          for (let k = 0; k < NF + 1; k++) {
            const y0 = k === 0 ? 0.1 : G + (k - 1) * FH, y1 = k === 0 ? G : y0 + FH;
            for (let u = g0 + 0.15; u < g1 - 0.2; u += 1.6) fq(Gl, k > 0 && k < 3 && hsh(u * 10, k) < 0.55 ? '#7e6f74' : gcol(wk++, '#2a3a48'), fr, u, Math.min(g1 - 0.15, u + 1.5), y0 + 0.1, y1 - 0.1, -0.33);
            fb(Mt, '#1b1e21', fr, g0, g1, y1 - 0.1, y1 + 0.1, -0.42, -0.3, 'ftb');
          }
          for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const u = g0 + 1.0 + i * 2.0, y = G + 1.1 + k * FH; quad(Sm, '#b8c4cc', fr.P(u, y, -0.34), fr.P(u + 0.45, y + 0.45, -0.34), fr.P(u, y + 0.9, -0.34), fr.P(u - 0.45, y + 0.45, -0.34), fr.n); }
          // the brick front: shopfront and lobby, paired windows with cream lintels, a cream panel strip
          shopfront(fr, 7.3, L - 5.2, 0, 3.9, 0.15, { step: 1.5, door: 9.5, rc: '#d4ccbd' });
          fq(Gl, '#33414c', fr, L - 4.6, L - 0.8, 0.1, 3.2, 0.25); fb(Mt, '#1d1f22', fr, L - 4.8, L - 0.6, 3.2, 4.0, -0.05, 0, 'ftb');
          sign(fr, L - 4.7, L - 0.7, 3.25, 3.95, -0.07, 'summit');
          fb(Sm, LT, fr, 6.8, L, G - 0.4, G - 0.1, -0.12, 0, 'ftb');
          fq(Sm, '#d8ccb4', fr, 11.6, 13.6, G, TOP - 0.2, -0.04);
          for (let k = 0; k < NF; k++) {
            const y = G + k * FH;
            for (const cu of [8.6, 10.4, 15.0, 16.9]) win(fr, cu - 0.7, cu + 0.7, y + 0.6, y + FH - 0.5, { frame: 0.05, fcol: '#3a3633', lintel: LT, sill: LT });
            win(fr, 12.0, 13.2, y + 0.6, y + FH - 0.5, { frame: 0.04, fcol: '#3a3633' });
          }
          fb(Sm, LT, fr, -0.1, L + 0.1, TOP - 0.6, TOP - 0.2, -0.15, 0, 'ftb');
        } else if (side) {
          // the long sides: punched windows, a glass stair at the middle of the east face above the neighbour
          const above = e.nx > 0.9 ? 9.4 : 9.8;
          grid(fr, 1, L - 1, above, Math.floor((TOP - above) / FH), FH, Math.round(L / 3.3), { ww: 1.3, fcol: '#3a3633', lintel: LT, wy0: 0.6, wy1: FH - 0.5, skip: (k, c) => hsh(c, k, e.i) < 0.08 });
        } else grid(fr, 1, L - 1, G, NF, FH, Math.round(L / 3.3), { ww: 1.3, fcol: '#3a3633', lintel: LT, wy0: 0.6, wy1: FH - 0.5 });
      }
      const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]);
      roofUnits((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, TOP, [[0, -10, 5, 6, 2.4], [2, 8, 3, 3, 1.4], [-4, 18, 2.4, 2.4, 1.2]]);
    }
    const fp2 = fpRing('w556871067');
    if (fp2) {
      // 505: two storeys; the west 9 m a grey precast box with square panels, the rest white precast frames round big
      // blue windows between red brick piers, set back behind a planter and steps
      const H = 9.2, BR = '#8a4532', PC = '#e7e3da';
      body(Bk, BR, fp2, 4.2, H - 0.5, street(0, -1), 0.3); roofCap(Bk, BR, fp2, H - 0.5, 0.6, 0.25);
      const gf = face(fp2, 0, -1);
      for (const e of edges(fp2)) {
        const { fr, L } = e;
        if (same(e, gf)) {
          // grey box (west 8.6 m): taller, with recessed square panels, dark openings between piers, the blue flag
          const w0 = 0, w1 = 8.6;
          fb(Sm, '#cfccc4', fr, w0, w1, 0, H + 0.9, -0.5, 0, 'ftlrk');
          for (const [a, b] of [[0.4, 4.1], [4.5, 8.2]]) { fq(Sm, '#bfbbb2', fr, a, b, 5.0, 8.8, -0.52); fb(Sm, '#d6d3cb', fr, a - 0.1, b + 0.1, 4.9, 9.0, -0.6, -0.5, 'f'); }
          for (const [a, b] of [[0.9, 3.7], [4.9, 7.7]]) win(fr, a, b, 0.4, 3.9, { glass: '#29333b', frame: 0.08, fcol: '#1c1c1c', dep: -0.5, plain: true });
          sign(fr, w1 - 0.9, w1 - 0.2, 5.2, 6.0, -1.1, 'blueflag');
          fb(Mt, '#1f2a5a', fr, w1 - 0.9, w1 - 0.2, 5.2, 6.0, -1.08, -0.52, 'lr');
          // brick and white precast part
          shopfront(fr, w1 + 1.0, L - 0.9, 0, 4.2, 0.12, { step: 1.9, door: w1 + 4.5, rc: '#e0d6c8' });
          fb(Sm, PC, fr, w1 + 0.8, L - 0.7, 4.2, 4.75, -0.12, 0, 'ftb');
          sign(fr, w1 + 1.4, w1 + 4.6, 4.28, 4.68, -0.14, 'redscript');
          sign(fr, L - 6.0, L - 1.4, 4.28, 4.7, -0.14, 'mogetee');
          const nb = 3, bw = (L - w1 - 1.6) / nb;
          for (let i = 0; i < nb; i++) { const a = w1 + 0.8 + i * bw, b = a + bw; fb(Sm, PC, fr, a, b, 4.75, H - 0.7, -0.12, 0, 'f'); win(fr, a + 0.45, b - 0.45, 5.5, H - 1.2, { glass: '#3a5878', frame: 0.07, fcol: '#202022', dep: -0.12, mull: true, plain: true }); }
          fb(Sm, '#c9c4ba', fr, w1 + 0.6, L - 0.5, H - 0.7, H - 0.3, -0.25, 0, 'ftb');
          // the planter and the low concrete steps in front
          fb(Sm, '#c9c4ba', fr, w1 + 1.0, L - 0.8, 0, 0.75, -2.6, -0.1, 'ftlr');
        } else if (e.nx > 0.9 || e.nx < -0.9) grid(fr, 1, L - 1, 4.6, 1, 3.6, Math.round(L / 4.5), { ww: 1.6, fcol: '#2c2c2c' });
      }
    }
  }

  // =================================================================== JOE'S BREWERY (w899342476) and its beer garden
  {
    const fp = fpRing('w899342476');
    if (fp) {
      const BR = '#7d4433';
      slab(Bk, BR, fp, 0, 5.0); roofCap(Bk, BR, fp, 5.0, 0.5, 0.25);
      box(Bk, '#86493a', -391.4, -380.6, 0, 6.6, -284.4, -270);                         // the taller back bar
      roofCap(Bk, '#86493a', [[-391.4, -284.4], [-380.6, -284.4], [-380.6, -270], [-391.4, -270]], 6.6, 0.3, 0.2);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Sm, '#3a2a24', fr, -0.08, L + 0.08, 4.9, 5.5, -0.18, 0, 'ftb');
        if (e.nx < -0.9 && L > 6) {
          // the 5th Street front: dark recessed door, the glass barrel-vault vestibule, a brick planter
          if (L < 10) { fq(Mt, '#2a2624', fr, 1.2, L - 1.2, 0, 3.2, -0.03); fb(Sm, '#3e3a37', fr, 0.8, L - 0.8, 3.2, 3.8, -0.25, 0, 'ftb'); }
          else {
            const a = 2, b = L - 4, R = 1.8, y0 = 2.6;
            fq(Gl, '#4b5a63', fr, a, b, 0.6, y0, -2.2);
            for (let i = 0; i < 6; i++) {
              const t0 = Math.PI * i / 6, t1 = Math.PI * (i + 1) / 6;
              const P = (u, t) => fr.P(u, y0 + Math.sin(t) * R * 0.55, -1.1 - Math.cos(t) * 1.1);
              quad(Gl, '#5c6b73', P(a, t0), P(b, t0), P(b, t1), P(a, t1), [fr.n[0] * Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2), fr.n[2] * Math.cos((t0 + t1) / 2)]);
            }
            for (let u = a; u <= b + 0.01; u += (b - a) / 6) for (let i = 0; i < 6; i++) {        // the vault's ribs
              const t0 = Math.PI * i / 6, t1 = Math.PI * (i + 1) / 6, Q = (t, du) => fr.P(u + du, y0 + Math.sin(t) * R * 0.55 + 0.02, -1.1 - Math.cos(t) * 1.1 - 0.03);
              quad(Mt, '#2a2d30', Q(t0, -0.05), Q(t0, 0.05), Q(t1, 0.05), Q(t1, -0.05), [fr.n[0] * Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2), fr.n[2] * Math.cos((t0 + t1) / 2)]);
            }
            fb(Mt, '#25282b', fr, a, b, 0.55, 0.7, -2.25, 0, 'ft');
            fb(Bk, '#8a4b38', fr, a - 0.4, b + 0.4, 0, 0.8, -2.6, -2.2, 'ftlr');
            for (const u of [a, b]) fb(Mt, '#25282b', fr, u - 0.05, u + 0.05, 0.6, y0 + R * 0.55, -2.25, 0, 'flr');
            fq(Gl, '#3c4850', fr, a + 0.4, b - 0.4, 0.8, 4.2, -0.03);
            sign(fr, a + 0.5, b - 0.5, 4.25, 4.85, -0.2, 'joes');
          }
        }
      }
      // the beer garden south of the bar: brick piers and black iron railing along 5th, a red metal canopy
      const gx0 = -400.5, gx1 = -381.0, gz0 = -256.2, gz1 = -246.0;   // west rail kept east of the Fifth St sidewalk
      const segs = [[frame(gx0, gz0, -1, 0), gz1 - gz0], [frame(gx0, gz1, 0, 1), gx1 - gx0]];
      for (const [f, L] of segs) {
        for (let u = 0; u <= L + 0.01; u += L / Math.round(L / 3.2)) fb(Bk, '#8f4d38', f, u - 0.28, u + 0.28, 0, 2.1, -0.28, 0.28, 'ftlrk');
        fb(Bk, '#8f4d38', f, 0, L, 0, 0.5, -0.12, 0.12, 'ftk');
        for (const y of [0.6, 1.8]) fb(Mt, '#151515', f, 0, L, y - 0.03, y + 0.03, -0.03, 0.03, 'ftb');
        for (let u = 0.15; u < L; u += 0.14) fb(Mt, '#151515', f, u - 0.012, u + 0.012, 0.5, 1.8, -0.012, 0.012, 'fk');
      }
      // the canopy: posts and a red standing-seam lean-to against the bar's south wall
      for (let x = gx0 + 6; x < gx1; x += 5.5) addG(Mt, '#1f1f1f', kit.cyl(0.07, 0.07, 3.0, x, 0, gz0 + 6.5, 6));
      { const y0 = 3.9, y1 = 3.0, z0 = gz0, z1 = gz0 + 6.8; quad(Mt, '#9b3a2c', [gx0 + 5, y0, z0], [gx1, y0, z0], [gx1, y1, z1], [gx0 + 5, y1, z1], [0, 1, 0.3]); quad(Mt, '#7a2e24', [gx0 + 5, y0 - 0.06, z0], [gx1, y0 - 0.06, z0], [gx1, y1 - 0.06, z1], [gx0 + 5, y1 - 0.06, z1], [0, -1, 0]);
        quad(Mt, '#7a2e24', [gx0 + 5, y1 - 0.06, z1], [gx1, y1 - 0.06, z1], [gx1, y1, z1], [gx0 + 5, y1, z1], [0, 0, 1]);
        for (const [x, s] of [[gx0 + 5, -1], [gx1, 1]]) quad(Mt, '#7a2e24', [x, y0 - 0.06, z0], [x, y1 - 0.06, z1], [x, y1, z1], [x, y0, z0], [s, 0, 0]); }
      for (let i = 0; i < 5; i++) { const x = gx0 + 7 + i * 4, z = gz0 + 3.2; box(Sm, '#5a3a26', x - 0.9, x + 0.9, 0.72, 0.78, z - 0.45, z + 0.45); box(Sm, '#4a3020', x - 0.9, x + 0.9, 0.42, 0.47, z - 0.9, z - 0.6); box(Sm, '#4a3020', x - 0.9, x + 0.9, 0.42, 0.47, z + 0.6, z + 0.9); }
      kit.collideBox((gx0 + gx1) / 2, gz1, gx1 - gx0, 0.6, 0, 2.1);
      kit.collideBox(gx0, (gz0 + gz1) / 2, 0.6, gz1 - gz0, 0, 2.1);
    }
  }
  yield;

  // =================================================================== LANDO PLACE (r1865334), 705 S Sixth
  {
    const f = kit.footprint('r1865334');
    if (f) {
      const fp = f.outer, G = 4.4, FH = 3.0, NF = 4, TOP = G + NF * FH, BR = '#7b3f2f', SP = '#a9a49a';
      slab(Bk, BR, kit.offset(fp, -0.36), 0, TOP, f.holes); roofCap(Bk, BR, fp, TOP, 1.0, 0.3);
      if (f.holes.length) slab(Sm, '#8b8d8c', f.holes[0], TOP, TOP + 0.05);
      for (const e of edges(fp)) {
        const { fr, L } = e, sixth = e.nx > 0.9;
        if (e.nz < -0.9) continue;                                       // against the Green Street buildings
        const nb = Math.max(1, Math.round(L / 6.4)), bw = L / nb;
        for (let b = 0; b < nb; b++) {
          const a = b * bw + 0.55, c = (b + 1) * bw - 0.55;
          for (let k = 0; k < NF; k++) {
            const y = G + k * FH;
            fq(Sm, SP, fr, a, c, y, y + FH, 0.28);                            // grey concrete spandrels, recessed
            const n = 3, w = (c - a - 0.5) / n;
            for (let i = 0; i < n; i++) win(fr, a + 0.25 + i * w + 0.06, a + 0.25 + (i + 1) * w - 0.06, y + 0.95, y + FH - 0.35, { frame: 0.05, fcol: '#ecebe6', dep: 0.27, tr: 0.55 });
          }
          if (sixth) shopfront(fr, a - 0.2, c + 0.2, 0, 3.6, 0.3, { step: 1.5, door: (a + c) / 2, rc: '#d8cfbf' });
          else if (e.nz > 0.9 || e.nx < -0.9) win(fr, a + 0.6, c - 0.6, 1.0, 3.4, { glass: '#2c3640', plain: true, fcol: '#ecebe6' });
        }
        for (let b = 0; b <= nb; b++) fb(Bk, BR, fr, b * bw - 0.55, b * bw + 0.55, 0, TOP + 1.0, -0.12, 0.36, 'flr');   // (back to the recessed wall)
        fb(Sm, '#bdb6a8', fr, -0.1, L + 0.1, TOP - 0.25, TOP + 0.05, -0.2, 0, 'ftb');
        if (sixth) {
          // the continuous black awning, the ILLINOIS sign on it
          awning(fr, 0.2, L - 0.2, 4.1, 0.5, 1.6, '#1d1e20', null, 0, 0.45);
          sign(fr, L * 0.52, L * 0.52 + 6.5, 3.2, 3.6, -1.62, 'illinois');
          sign(fr, 4, 9, 3.2, 3.58, -1.62, 'lando');
        }
      }
    }
  }

  // =================================================================== COURTYARD BLOCK BEHIND LANDO (r12383501)
  {
    const f = kit.footprint('r12383501');
    if (f) {
      const fp = f.outer, H = 9.4, BE = '#cdbb9b', GR = '#4f7356';
      slab(Sm, BE, fp, 0, H, f.holes);
      for (const ring of [fp, ...f.holes]) for (const e of edges(ring)) {
        const { fr, L } = e;
        if (L < 2) continue;
        grid(fr, 0.8, L - 0.8, 0.2, 3, 3.05, Math.max(1, Math.round(L / 3.4)), { ww: 1.1, fcol: '#f2efe8', wy0: 0.9, wy1: 2.6 });
        fb(Sm, '#efe9dc', fr, -0.05, L + 0.05, H - 0.3, H, -0.15, 0, 'ftb');
      }
      // green standing-seam roof: a hip skirt all round the outside and the courtyards, a flat centre
      const skirt = (ring, inward) => {
        const inn = kit.offset(ring, inward ? 2.6 : -2.6);
        for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length, a = ring[i], b = ring[j], c = inn[j], d = inn[i]; quad(Mt, GR, [a[0], H, a[1]], [b[0], H, b[1]], [c[0], H + 2.0, c[1]], [d[0], H + 2.0, d[1]], [0, 1, 0]); }
        return inn;
      };
      const top = skirt(fp, false); f.holes.forEach(h => skirt(h, true));
      slab(Sm, '#6b7e6c', top, H + 1.95, H + 2.0, f.holes.map(h => kit.offset(h, 2.6)));
      // the chimney-like stair tower seen from 5th Street
      box(Sm, '#c9b693', -372, -368, 0, 13.6, -244, -240);
      box(Mt, GR, -372.3, -367.7, 13.6, 14.0, -244.3, -239.7);
    }
  }

  // =================================================================== SMILE STUDENT LIVING (w562609200), 615 S Wright
  {
    const fp = fpRing('w562609200');
    if (fp) {
      const B = 7.6, FH = 3.05, NF = 5, TOP = B + NF * FH, RED = '#b8372e', WP = '#dcdcd8', GP = '#8f9294';
      slab(Sm, '#3a4148', push(fp, e => e.nx > 0.9, 0.6), 0, B);
      slab(Sm, WP, fp, B, TOP); roofCap(Sm, '#c9c9c5', fp, TOP, 0.9, 0.25);
      for (const e of edges(fp)) {
        const { fr, L } = e, wright = e.nx > 0.9, street = wright || e.nz < -0.9;
        const nb = Math.max(1, Math.round(L / 3.6)), bw = L / nb;
        // two-storey glass base
        if (street || e.nz > 0.9) {
          for (let u = 0.2; u < L - 0.2; u += 1.8) for (const [y0, y1] of [[0.4, 3.6], [3.95, B - 0.3]]) fq(Gl, gcol(wk++, '#33424e'), fr, u + 0.04, Math.min(L - 0.2, u + 1.76), y0, y1, wright ? 0.55 : -0.02);
          for (let u = 0.2; u <= L; u += 1.8) fb(Mt, '#5d6267', fr, u - 0.04, u + 0.04, 0, B, (wright ? 0.5 : -0.08), (wright ? 0.6 : 0), 'flr');
          fb(Mt, '#5d6267', fr, 0, L, 3.6, 3.95, (wright ? 0.45 : -0.1), (wright ? 0.6 : 0), 'ftb');
          if (wright) { fq(Mt, '#4a5056', fr, 0, L, B - 0.05, B, 0.3); quad(Sm, '#e8e8e4', fr.P(0, B - 0.2, -0.3), fr.P(L, B - 0.2, -0.3), fr.P(L, B - 0.2, 0.6), fr.P(0, B - 0.2, 0.6), [0, -1, 0]); }
        }
        fb(Sm, '#c4c4c0', fr, -0.1, L + 0.1, B - 0.3, B + 0.1, -0.2, 0, 'ftb');
        for (let k = 0; k < NF; k++) {
          const y = B + k * FH;
          for (let b = 0; b < nb; b++) {
            const u0 = b * bw, u1 = (b + 1) * bw, cu = (u0 + u1) / 2;
            win(fr, cu - 1.05, cu - 0.05, y + 0.6, y + FH - 0.4, { frame: 0.05, fcol: '#a9adb0', dep: -0.03 });
            win(fr, cu + 0.05, cu + 1.05, y + 0.6, y + FH - 0.4, { frame: 0.05, fcol: '#a9adb0', dep: -0.03 });
            fb(Mt, '#8a8e91', fr, cu - 0.6, cu + 0.6, y + 0.15, y + 0.55, -0.1, 0, 'ft');            // PTAC grille
          }
        }
        // red pilaster strips running the full height on the street faces, grey panels at the ends
        if (street) {
          for (let b = 1; b < nb; b++) if (b % 2 === 1) fb(Sm, RED, fr, b * bw - 0.32, b * bw + 0.32, 0, TOP + 0.9, -0.22, 0, 'ftlr');
          fb(Mt, GP, fr, 0, 0.9, B, TOP, -0.09, 0, 'flr'); fb(Mt, GP, fr, L - 0.9, L, B, TOP, -0.09, 0, 'flr');   // in front of the end windows' frames (-0.05) and glass (-0.075)
        }
        if (wright) sign(fr, L - 12, L - 2, 3.6, 3.95, -0.12, 'smile');
      }
    }
  }

  // =================================================================== 605 S FOURTH (w523946036)
  {
    const fp = fpRing('w523946036');
    if (fp) {
      const G = 4.2, FH = 3.0, NF = 6, TOP = G + NF * FH, CB = '#d8c6a4', WP = '#ececea', DK = '#3a3c3e';
      const f4 = face(fp, 1, 0), ring = notch(fp, f4, f4.L * 0.42, f4.L * 0.58, 0.6);
      slab(Bk, CB, push(ring, e => same(e, face(ring, 1, 0)), 0.3), 0, G); slab(Bk, CB, ring, G, G + 4 * FH); slab(Sm, WP, ring, G + 4 * FH, TOP); roofCap(Sm, '#f2f2f0', ring, TOP, 0.8, 0.25);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        if (L < 2) continue;
        const fourth = same(e, f4);
        const nb = Math.max(1, Math.round(L / 3.2)), bw = L / nb;
        const mid0 = fourth ? L * 0.42 : -1, mid1 = fourth ? L * 0.58 : -1;
        if (fourth) {
          // the dark slatted centre bay, recessed, with "605"
          fq(Mt, DK, fr, mid0, mid1, 0, TOP + 0.6, 0.57);
          for (let y = 0.3; y < TOP; y += 0.32) fb(Mt, '#2c2e30', fr, mid0, mid1, y, y + 0.05, 0.5, 0.57, 'ft');
          for (let k = 0; k < NF; k++) win(fr, mid0 + 0.5, mid1 - 0.5, G + k * FH + 0.7, G + k * FH + FH - 0.45, { dep: 0.5, fcol: '#1c1c1c' });
          sign(fr, L * 0.33, L * 0.41, 1.4, 2.6, -0.05, 'n605');
          shopfront(fr, 0.8, L * 0.3, 0, 3.8, 0.1, { step: 1.5, door: L * 0.16, rc: '#d9d2c4' });
          fb(Mt, '#2a2c2e', fr, 0.4, L * 0.32, 3.8, 4.1, -1.8, 0, 'ftblr');
        }
        for (let k = 0; k < NF; k++) for (let b = 0; b < nb; b++) {
          const cu = (b + 0.5) * bw;
          if (fourth && cu > mid0 - 0.5 && cu < mid1 + 0.5) continue;
          win(fr, cu - 0.65, cu + 0.65, G + k * FH + 0.65, G + k * FH + FH - 0.4, { frame: 0.06, fcol: '#2a2b2d', sill: k < 4 ? '#c9b48e' : undefined });
        }
        if (!fourth || true) for (let b = 0; b < nb; b++) if (!(fourth && (b + 0.5) * bw > L * 0.3)) { const cu = (b + 0.5) * bw; if (!fourth) win(fr, cu - 0.65, cu + 0.65, 1.0, 3.3, { frame: 0.06, fcol: '#2a2b2d', plain: true }); }
        fb(Sm, '#e2d8c4', fr, -0.08, L + 0.08, G + 4 * FH - 0.15, G + 4 * FH + 0.1, -0.12, 0, 'ftb');
        for (let k = 1; k < 4; k++) fb(Bk, '#c9b48e', fr, 0, L, G + k * FH - 0.1, G + k * FH + 0.05, -0.04, 0, 'ft');
      }
    }
  }

  // =================================================================== GREEN STREET, NORTH SIDE, FOURTH TO FIFTH
  // Dim Sum House (w556585156): one tall storey of rust-brown wood-look siding at the corner of Fourth
  {
    const fp = fpRing('w556585156');
    if (fp) {
      const H = 5.6, SID = '#7a4a32';
      slab(Sm, SID, fp, 0, H); roofCap(Sm, '#3a2a22', fp, H, 0.4, 0.2);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        if (L < 1.5) continue;
        for (let y = 0.4; y < H; y += 0.22) fb(Sm, '#6a3f2a', fr, 0, L, y, y + 0.04, -0.02, 0, 'f');
        fb(Sm, '#2a201b', fr, -0.06, L + 0.06, 0, 0.4, -0.06, 0, 'ft');
        if (e.nz > 0.9 || e.nx < -0.9) {
          const n = Math.max(1, Math.round((L - 2) / 2.6)), w = (L - 2) / n;
          // (the windows and door stand out past the siding boards at -0.02, which their frames lay flush with)
          for (let i = 0; i < n; i++) win(fr, 1 + i * w + 0.12, 1 + (i + 1) * w - 0.12, 0.6, 3.9, { frame: 0.08, fcol: '#1b1b1b', glass: '#33404a', plain: true, dep: -0.03, ring: true });
          if (e.nz > 0.9) { sign(fr, L - 3.0, L - 0.8, 4.2, 5.4, -0.05, 'dimsum'); fq(Mt, '#1b1b1b', fr, 1.2, 2.6, 0, 2.6, -0.07); }
          else sign(fr, 0.8, 3.0, 4.2, 5.4, -0.05, 'dimsum');
        }
      }
    }
  }
  // w292816891: the Jurassic shop (white stucco) and New Life Tattoo (brick piers, black awning, flash-art mural)
  {
    const fp = fpRing('w292816891');
    if (fp) {
      slab(Sm, '#e3e0d8', fp, 0, 5.8); roofCap(Sm, '#e8e5de', fp, 5.8, 0.4, 0.2);
      const e = face(fp, 0, 1), { fr, L } = e, split = 10.2;
      fb(Sm, '#e6e3db', fr, 0, split, 0, 6.2, -0.15, 0, 'ft');
      shopfront(fr, 0.7, split - 0.6, 0, 3.4, -0.17, { step: 2.2, door: split - 2.0, rc: '#cbbfae' });
      sign(fr, 1.0, split - 1.0, 4.05, 5.35, -0.2, 'jurassic');
      fb(Bk, '#7e4a37', fr, split, split + 0.7, 0, 7.4, -0.2, 0, 'ftlrk'); fb(Bk, '#7e4a37', fr, L - 0.7, L, 0, 7.4, -0.2, 0, 'ftlrk');
      fb(Sm, '#c8261e', fr, split + 0.7, L - 0.7, 3.9, 7.2, -0.05, 0, 'ftk');
      sign(fr, split + 0.8, L - 0.8, 4.05, 7.1, -0.08, 'mural');
      shopfront(fr, split + 0.8, L - 0.8, 0, 3.3, -0.02, { step: 1.2, door: split + 2.2, fcol: '#7a1d1a', rc: '#b9a58e' });
      awning(fr, split + 0.75, L - 0.75, 3.9, 0.55, 1.1, '#2b2c2e', null, 0, 0.3);
      sign(fr, split + 1.0, L - 1.0, 3.04, 3.32, -1.12, 'tattoo');
      // a white two-storey neighbour face is the Bankier building (not ours); cap the brick
      fb(Sm, '#d9d5cc', fr, split, L, 7.2, 7.45, -0.25, 0, 'ftb');
    }
  }
  // w556585160: the four-storey brown brick L that wraps behind the small Bankier building, matching Skylight Court
  {
    const fp = fpRing('w556585160');
    if (fp) {
      const G = 4.4, FH = 3.1, NF = 3, TOP = G + NF * FH, BR = '#6f4231';
      slab(Bk, BR, fp, 0, TOP); roofCap(Bk, BR, fp, TOP, 0.9, 0.3);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9 && e.mid[1] > -340;
        if (L < 3) continue;
        const nb = Math.max(1, Math.round(L / 3.3)), bw = L / nb;
        if (green) {
          for (let b = 0; b < nb; b++) { const a = b * bw + 0.5, c = (b + 1) * bw - 0.5; archWin(fr, a, c, 0.4, 3.0, { band: '#d7cbb5', bw: 0.22, fcol: '#1d1d1d', plain: true, glass: '#34414b' }); awning(fr, a - 0.1, c + 0.1, 4.1, 0.6, 0.9, '#1a1a1a', null, 0, 0.25); }
        } else if (e.nx < -0.9 || e.nz > 0.9) grid(fr, 0.6, L - 0.6, 0, 1, G, nb, { ww: 1.2, wy0: 1.0, wy1: 3.3, fcol: '#2a2a2a', plain: true });
        grid(fr, 0.6, L - 0.6, G, NF, FH, nb, { ww: 1.25, fcol: '#d9d2c3', lintel: '#d7cbb5', sill: '#d7cbb5', wy0: 0.75, wy1: FH - 0.45 });
        fb(Sm, '#d7cbb5', fr, -0.1, L + 0.1, G - 0.25, G, -0.12, 0, 'ftb');
        fb(Sm, '#d7cbb5', fr, -0.1, L + 0.1, TOP + 0.6, TOP + 0.9, -0.18, 0, 'ftb');
      }
    }
  }
  yield;
  // Station A post office (w207772315): red brick, grey hipped roof, the white gable with the USPS band, a flagpole
  {
    const fp = fpRing('w207772315');
    if (fp) {
      const H = 4.0, BR = '#9a4a36';
      slab(Bk, BR, fp, 0, H);
      // the hipped roof: a skirt up from the eaves, a flat ridge cap
      const eave = kit.offset(fp, 0.45), top = kit.offset(fp, -3.6);
      for (let i = 0; i < eave.length; i++) { const j = (i + 1) % eave.length, a = eave[i], b = eave[j], c = top[j], d = top[i]; quad(Mt, '#5b5d5f', [a[0], H, a[1]], [b[0], H, b[1]], [c[0], H + 2.0, c[1]], [d[0], H + 2.0, d[1]], [0, 1, 0]); }
      slab(Mt, '#5b5d5f', top, H + 1.95, H + 2.0);
      slab(Sm, '#f0eee8', eave, H - 0.3, H, [fp]);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        if (L < 2) continue;
        fb(Sm, '#cfc9bd', fr, -0.06, L + 0.06, 0, 0.45, -0.06, 0, 'ft');
        if (e.nz > 0.9 && L > 6) {
          // the projecting entrance with its white pediment gable and the blue band
          const a = 0.6, b = L - 0.6, ap = (b - a) / 2 + a, out = 0.7;
          fb(Bk, BR, fr, a, b, 0, H, -out, 0, 'flr');
          const P = (u, y) => fr.P(u, y, -out - 0.05);
          quad(Sm, '#f2f0ea', P(a - 0.3, H), P(b + 0.3, H), P(b + 0.3, H + 0.35), P(a - 0.3, H + 0.35), fr.n);
          tri(Sm, '#f2f0ea', P(a - 0.3, H + 0.35), P(b + 0.3, H + 0.35), P(ap, H + 2.4), fr.n);
          tri(Sm, '#5b5d5f', fr.P(a - 0.3, H + 0.35, 2), fr.P(b + 0.3, H + 0.35, 2), fr.P(ap, H + 2.4, 2), [-fr.n[0], 0, -fr.n[2]]);
          for (const s of [-1, 1]) { const u0 = s < 0 ? a - 0.3 : b + 0.3; quad(Mt, '#5b5d5f', fr.P(u0, H + 0.35, -out - 0.05), fr.P(ap, H + 2.4, -out - 0.05), fr.P(ap, H + 2.4, 2), fr.P(u0, H + 0.35, 2), [fr.n[0] * 0.5 + fr.d[0] * s, 0.8, fr.n[2] * 0.5 + fr.d[2] * s]); }
          sign(fr, a, b, H - 1.15, H - 0.2, -out - 0.06, 'usps');
          for (const u of [a + 1.6, b - 1.6]) win(fr, u - 0.8, u + 0.8, 0.9, 2.6, { frame: 0.1, fcol: '#f2f0ea', glass: '#2e3a43', mull: true, plain: true, dep: -out });
          fq(Mt, '#3b3d40', fr, ap - 0.8, ap + 0.8, 0, 2.5, -out - 0.03);
        } else if (L > 4) grid(fr, 1, L - 1, 0, 1, H, Math.round(L / 4), { ww: 1.4, wy0: 1.0, wy1: 2.8, fcol: '#f2f0ea', mull: true, plain: true });
      }
      // flagpole on the lawn in front
      const cx = (fp[0][0] + fp[1][0]) / 2 - 7, cz = fp[0][1] + 4.5;
      addG(Mt, '#c9ccce', kit.cyl(0.05, 0.08, 9.0, cx, 0, cz, 8));
      for (const s of [1, -1]) {   // (both sides of the cloth)
        quad(Sm, '#b22234', [cx, 8.2, cz], [cx + 1.8, 8.2, cz + 0.2], [cx + 1.8, 7.2, cz + 0.2], [cx, 7.2, cz], [0, 0, s]);
        quad(Sm, '#3c3b6e', [cx, 8.2, cz + s * 0.01], [cx + 0.75, 8.2, cz + 0.083 + s * 0.01], [cx + 0.75, 7.65, cz + 0.083 + s * 0.01], [cx, 7.65, cz + s * 0.01], [0, 0, s]);
      }
      kit.collideCircle(cx, cz, 0.15, 9);
    }
  }
  // 306 E Green (w524297874): two floors of brown siding with wooden balconies over a carport and a small shop
  {
    const fp = fpRing('w524297874');
    if (fp) {
      const H = 9.6, SID = '#5a3e2e', WD = '#7a5236';
      const back = fp.map(p => [p[0], p[1]]);
      slab(Sm, SID, back, 3.2, H); roofCap(Sm, '#4a3426', back, H, 0.5, 0.2);
      const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]), X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs);
      box(Sm, '#c9c2b4', X0 + 0.3, X1 - 0.3, 0, 3.2, Z0 + 0.3, Z0 + 14);                                  // enclosed back
      box(Sm, '#bfb8aa', X0 + 2, X1 - 0.3, 0, 3.2, Z1 - 9, Z1 - 1.2);                                      // the little shop
      for (const [x, z] of [[X0 + 0.4, Z1 - 0.4], [X1 - 0.4, Z1 - 0.4], [X0 + 0.4, Z1 - 12], [X1 - 0.4, Z1 - 12], [X0 + 0.4, Z1 - 22], [X1 - 0.4, Z1 - 22]]) box(Sm, '#8e8a83', x - 0.25, x + 0.25, 0, 3.2, z - 0.25, z + 0.25);
      const e = face(fp, 0, 1), { fr, L } = e;
      shopfront(fr, 2.2, L - 0.6, 0, 3.0, 1.2, { step: 1.8, door: L - 2.5, rc: '#d8d0c0' });
      fb(Sm, '#2f6b3a', fr, 2.4, L - 1, 2.55, 3.0, 1.1, 1.2, 'f');
      for (const k of [0, 1]) {
        const y = 3.2 + k * 3.2;
        fb(Sm, WD, fr, -0.1, L + 0.1, y - 0.2, y + 0.05, -1.6, 0, 'ftblr');                              // balcony deck
        for (let u = 0.1; u < L; u += 0.16) fb(Sm, WD, fr, u - 0.03, u + 0.03, y + 0.05, y + 1.05, -1.58, -1.52, 'fk');
        fb(Sm, WD, fr, -0.1, L + 0.1, y + 1.0, y + 1.12, -1.65, -1.45, 'ftb');
        for (const u of [0.1, L - 0.1]) fb(Sm, WD, fr, u - 0.1, u + 0.1, y, y + 3.2, -1.6, -1.4, 'flrk');
        win(fr, 1.0, L / 2 - 0.5, y + 0.4, y + 2.6, { frame: 0.06, fcol: '#efe8dc', mull: true });
        win(fr, L / 2 + 0.6, L - 1.2, y + 0.3, y + 2.75, { frame: 0.06, fcol: '#efe8dc', glass: '#2e3a43' });
      }
      for (const s of edges(fp)) if (Math.abs(s.nx) > 0.9) grid(s.fr, 1, s.L - 1, 3.2, 2, 3.2, Math.round(s.L / 4.5), { ww: 1.2, fcol: '#efe8dc' });
    }
  }

  // =================================================================== GREEN STREET, NORTH SIDE, FIFTH TO WRIGHT
  // 508 E Green (w304023319): four storeys of buff brick, Royal BBQ, a recessed stack of balconies on cream columns
  {
    const fp = fpRing('w304023319');
    if (fp) {
      const G = 4.2, FH = 3.0, TOP = G + 3 * FH, BR = '#c7a57c';
      const e = face(fp, 0, 1), { fr, L } = e, bal = L - 2.6, ring = notch(fp, e, bal, L - 0.05, 2.0);
      body(Bk, BR, ring, 4.2, TOP, ee => ee.nz > 0.9 && ee.L > 4, 0.3); roofCap(Bk, BR, fp, TOP, 0.7, 0.25);
      shopfront(fr, 0.4, bal - 0.3, 0, 3.6, 0.1, { step: 1.6, door: 1.4, rc: '#e2d4bf' });
      sign(fr, 0.8, bal - 0.6, 3.75, 4.5, -0.04, 'royalbbq');
      for (let k = 0; k < 3; k++) grid(fr, 0.2, bal - 0.1, G + k * FH, 1, FH, 3, { ww: 1.25, fcol: '#ece6da', sill: '#ddd0b8', lintel: '#ddd0b8', wy0: 0.75, wy1: FH - 0.45, mull: true });
      fb(Sm, '#e2d6c0', fr, -0.1, bal + 0.1, TOP - 0.25, TOP + 0.7, -0.15, 0, 'ftb');
      // the balcony stack: recessed 2 m, cream round columns, black rails, glass doors
      fb(Sm, '#d9cfbd', fr, bal, L, 0, TOP + 0.6, 2.0, 2.2, 'ftk');
      for (let k = 0; k < 4; k++) {
        const yy = k === 0 ? 0 : G + (k - 1) * FH;
        if (k > 0) { fb(Sm, '#ece6d8', fr, bal, L, yy - 0.2, yy, -0.05, 2.0, 'ftb'); fb(Mt, '#1b1b1b', fr, bal + 0.1, L - 0.1, yy + 1.0, yy + 1.06, 0, 0.05, 'ft'); for (let u = bal + 0.2; u < L - 0.1; u += 0.13) fb(Mt, '#1b1b1b', fr, u - 0.01, u + 0.01, yy, yy + 1.0, 0, 0.02, 'f'); }
        fq(Gl, gcol(wk++, '#2f3b45'), fr, bal + 0.3, L - 0.6, yy + 0.2, yy + (k ? FH : G) - 0.4, 1.95);
      }
      addG(Sm, '#e6dccb', kit.cyl(0.24, 0.24, TOP, ...(() => { const p = fr.P(bal + 0.35, 0, 0.3); return [p[0], 0, p[2]]; })(), 12));
      addG(Sm, '#e6dccb', kit.cyl(0.24, 0.24, TOP, ...(() => { const p = fr.P(L - 0.35, 0, 0.3); return [p[0], 0, p[2]]; })(), 12));
    }
  }
  yield;
  // 512 E Green (w621872387): red brick, cream bands, Underground Printing, black balconies at the east end
  {
    const fp = fpRing('w621872387');
    if (fp) {
      const G = 4.4, FH = 3.1, TOP = G + 3 * FH, BR = '#8f3f2c', CR = '#e2d7c2';
      body(Bk, BR, fp, 4.0, TOP, street(0, 1), 0.3); roofCap(Bk, BR, fp, TOP, 0.8, 0.25);
      const e = face(fp, 0, 1), { fr, L } = e;
      shopfront(fr, 0.6, L * 0.62, 0, 3.8, 0.12, { step: 2.0, door: L * 0.5, rc: '#dcd6cc' });
      sign(fr, 1.5, L * 0.55, 3.9, 4.35, -0.04, 'underground');
      sign(fr, 2.2, 5.6, 1.4, 3.2, 0.08, 'tshirts');
      shopfront(fr, L * 0.66, L - 0.6, 0, 3.6, 0.12, { step: 1.5, door: L - 1.6, rc: '#d7cdbd' });
      fb(Sm, CR, fr, -0.1, L + 0.1, G - 0.15, G + 0.15, -0.14, 0, 'ftb');
      for (let k = 0; k < 3; k++) {
        const y = G + k * FH;
        for (const [a, b] of [[0.9, 2.6], [3.4, 5.1], [5.9, 7.6], [8.4, 10.1]]) win(fr, a, b, y + 0.55, y + FH - 0.4, { frame: 0.06, fcol: '#1f1f1f', sill: CR, tr: 0.6 });
        if (k > 0) {
          const a = L * 0.66, b = L - 0.4;
          win(fr, a + 0.4, b - 0.5, y + 0.2, y + FH - 0.35, { frame: 0.05, fcol: '#1f1f1f', mull: true });
          fb(Mt, '#151515', fr, a, b, y - 0.12, y + 0.05, -1.2, 0, 'ftblr');
          for (let u = a + 0.1; u < b; u += 0.14) fb(Mt, '#151515', fr, u - 0.012, u + 0.012, y + 0.05, y + 1.05, -1.18, -1.15, 'f');
          fb(Mt, '#151515', fr, a, b, y + 1.02, y + 1.08, -1.22, -1.1, 'ftbk');
        }
      }
      fb(Sm, CR, fr, -0.15, L + 0.15, TOP + 0.5, TOP + 0.8, -0.2, 0, 'ftb');
      sign(fr, L * 0.62 + 0.1, L * 0.62 + 1.0, G + 1.0, G + 6.0, -0.4, 'leasing', true);
      fb(Mt, '#1a1a1a', fr, L * 0.62 + 0.5, L * 0.62 + 0.56, G + 0.8, G + 6.2, -0.4, 0, 'f');
    }
  }
  // 630 S Fifth (w556871071): two storeys painted cobalt blue with white trim; a café with a patio tent
  {
    const fp = fpRing('w556871071');
    if (fp) {
      const H = 8.0, BL = '#23338a', WT = '#f2f1ec';
      slab(Sm, BL, fp, 0, H); roofCap(Sm, BL, fp, H, 0.5, 0.2);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        if (L < 3) continue;
        fb(Sm, WT, fr, -0.1, L + 0.1, H - 0.1, H + 0.55, -0.2, 0, 'ftbk');
        fb(Sm, WT, fr, -0.05, L + 0.05, 3.9, 4.25, -0.1, 0, 'ftb');
        if (e.nx < -0.9) {
          for (const [a, b] of [[0.8, 4.2], [7.5, 11.4]]) { win(fr, a, b, 0.7, 3.4, { frame: 0.16, fcol: WT, glass: '#3a4752' }); }
          fq(Mt, '#2a2a2a', fr, 5.0, 6.6, 0, 2.9, -0.04);
          for (const u of [1.8, 5.8, 9.6]) win(fr, u - 0.65, u + 0.65, 5.0, 7.0, { frame: 0.14, fcol: WT, mull: true });
          sign(fr, 4.6, 7.0, 3.3, 3.85, -0.12, 'cafeblue');
        } else if (e.nz > 0.9 || e.nx > 0.9) grid(fr, 1, L - 1, 4.2, 1, 3.6, Math.round(L / 4), { ww: 1.3, frame: 0.14, fcol: WT, wy0: 0.8, wy1: 2.8 });
      }
      // the patio tent on the north side
      const z0 = fp.reduce((m, p) => Math.min(m, p[1]), 0), x0 = fp.reduce((m, p) => Math.min(m, p[0]), 0);
      const tx = x0 + 1.5, tz = z0 - 7.0;
      for (const [dx, dz] of [[0, 0], [5, 0], [0, 5], [5, 5]]) addG(Mt, '#d6d8da', kit.cyl(0.04, 0.04, 2.6, tx + dx, 0, tz + dz, 6));
      for (const [a, b, c] of [[[tx, 2.6, tz], [tx + 5, 2.6, tz], [tx + 2.5, 3.6, tz + 2.5]], [[tx + 5, 2.6, tz], [tx + 5, 2.6, tz + 5], [tx + 2.5, 3.6, tz + 2.5]], [[tx + 5, 2.6, tz + 5], [tx, 2.6, tz + 5], [tx + 2.5, 3.6, tz + 2.5]], [[tx, 2.6, tz + 5], [tx, 2.6, tz], [tx + 2.5, 3.6, tz + 2.5]]]) { tri(Sm, '#3a8fd0', a, b, c, [0, 1, 0]); tri(Sm, '#2f78b0', a, c, b, [0, -1, 0]); }
      for (let i = 0; i < 3; i++) { const x = tx + 1.2 + (i % 2) * 2.6, z = tz + 1.3 + i * 1.3; addG(Sm, '#f2f2f2', kit.cyl(0.4, 0.4, 0.05, x, 0.72, z, 10)); addG(Mt, '#d0d0d0', kit.cyl(0.03, 0.03, 0.72, x, 0, z, 5)); }
    }
  }
  // 528 E Green (w742693636): cream stucco upper storey between red brick piers, Noodles & Company
  {
    const fp = fpRing('w742693636');
    if (fp) {
      const H = 9.4, ST = '#e4dccb', BR = '#8c3f2d';
      body(Sm, ST, fp, 3.9, H, street(0, 1), 0.35); roofCap(Sm, ST, fp, H, 0.6, 0.2);
      const e = face(fp, 0, 1), { fr, L } = e, piers = [0, L * 0.36, L * 0.64, L];
      for (let i = 0; i < 3; i++) {
        const a = piers[i] + 0.55, b = piers[i + 1] - 0.55;
        shopfront(fr, a, b, 0, 3.7, 0.15, { step: 1.6, door: (a + b) / 2, rc: '#d4c7b2' });
        awning(fr, a - 0.1, b + 0.1, 4.25, 0.45, 1.0, '#1b1b1b', null, 0, 0.5);
        win(fr, a + 0.3, b - 0.3, 5.2, 8.2, { frame: 0.08, fcol: '#1b1b1b', mull: true, tr: 1.0 });
      }
      for (const u of piers) fb(Bk, BR, fr, Math.max(0, u - 0.55), Math.min(L, u + 0.55), 0, H + 0.6, -0.18, 0, 'ftlr');
      fb(Sm, '#d4cab5', fr, 0, L, 4.5, 4.75, -0.12, 0, 'ftb');
      fb(Sm, '#d4cab5', fr, -0.1, L + 0.1, H + 0.3, H + 0.6, -0.22, 0, 'ftb');
      sign(fr, piers[2] + 0.8, L - 0.8, 3.33, 3.77, -1.02, 'noodles');
      sign(fr, piers[0] + 0.8, piers[1] - 0.8, 3.33, 3.77, -1.02, 'nwin');
      sign(fr, piers[2] + 1.2, L - 1.2, 4.3, 4.95, -0.04, 'noodles');
      // the east side on Sixth: brick base, stucco upper, a few windows
      for (const s of edges(fp)) if (s.nx > 0.9 && s.L > 5) { grid(s.fr, 1, s.L - 1, 0, 1, 4, Math.round(s.L / 5), { ww: 2.2, wy0: 0.8, wy1: 3.2, fcol: '#1b1b1b', plain: true }); grid(s.fr, 1, s.L - 1, 4.5, 1, 4, Math.round(s.L / 5), { ww: 1.4, wy0: 0.8, wy1: 3.2, fcol: '#1b1b1b' }); }
    }
  }
  // 612 S Sixth (w742693637): one storey of black-painted brick, Zhang Liang Malatang, a beige stone entry
  {
    const fp = fpRing('w742693637');
    if (fp) {
      const H = 5.2, BK = '#1f1f20';
      slab(Bk, BK, fp, 0, H); roofCap(Bk, BK, fp, H, 0.4, 0.2);
      const e = face(fp, 1, 0), { fr, L } = e;
      fb(Sm, '#bfb3a0', fr, L - 8.6, L - 6.2, 0, H + 0.3, -0.12, 0, 'ftlr');
      shopfront(fr, 0.6, L - 9.0, 0, 3.0, -0.02, { step: 1.4, door: 2.4, fcol: '#8b3a26', rc: '#d6c7ad' });
      sign(fr, 0.8, L - 9.4, 3.4, 4.8, -0.05, 'zhang');
      shopfront(fr, L - 5.8, L - 0.8, 0, 3.0, -0.02, { step: 1.6, door: L - 4.6, rc: '#cfc3b0' });
      fq(Gl, '#3b4650', fr, L - 8.1, L - 6.7, 0.2, 2.6, -0.14);
    }
  }
  // 606 E Green (w265508785) and its back (w265508786): Murphy's Pub, two storeys of 1900s red brick
  {
    const fp = fpRing('w265508785');
    if (fp) {
      const H = 9.8, BR = '#8a3b2b', LS = '#e0d6c2';
      body(Bk, BR, fp, 3.6, H, street(0, 1), 0.3); roofCap(Bk, BR, fp, H, 0.9, 0.25);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9, sixth = e.nx < -0.9;
        if (green) {
          // white storefront band, Murphy's green front, the yogi shop
          fb(Sm, '#ece9e2', fr, 0, L, 3.6, 4.6, -0.2, 0, 'ftblr');
          fb(Sm, '#2f6b3d', fr, 3.6, 14.5, 0, 3.6, -0.06, 0, 'f');
          for (const [a, b] of [[5.0, 7.6], [8.2, 10.8]]) win(fr, a, b, 1.2, 3.0, { frame: 0.1, fcol: '#173d24', glass: '#262e33', plain: true, dep: -0.06 });
          fq(Mt, '#2a1d16', fr, 11.5, 12.9, 0, 3.0, -0.08);
          sign(fr, 4.0, 11.0, 3.75, 4.45, -0.22, 'murphys');
          sign(fr, 12.6, 14.4, 3.6, 4.6, -0.23, 'shamrock');
          shopfront(fr, 0.3, 3.3, 0, 3.6, 0.1, { step: 1.5, door: 1.6, rc: '#d8cfbf' });
          shopfront(fr, 15.2, L - 0.4, 0, 3.6, 0.1, { step: 1.8, door: 19.5, rc: '#e0d8cc' });
          sign(fr, L - 6.2, L - 0.8, 3.75, 4.45, -0.22, 'yogi');
          // upper storey: windows with brick arched hoods and keystones, limestone sills, pilasters, a dentil cornice
          const ws = [2.2, 5.6, 9.0, 12.4, 15.8, 19.2, 22.6, 26.0].filter(u => u < L - 1.5);
          for (const u of ws) {
            win(fr, u - 0.75, u + 0.75, 5.5, 8.0, { frame: 0.06, fcol: '#efece4', sill: LS, mull: true, tr: 0.7 });
            archWin(fr, u - 0.9, u + 0.9, 8.05, 8.05, { band: '#7a3324', bandM: Bk, bw: 0.3, plain: true, glass: '#7a3324' });
            fb(Sm, LS, fr, u - 0.14, u + 0.14, 8.7, 9.05, -0.08, 0, 'ftlr');
          }
          for (const u of [0, L * 0.5, L]) fb(Sm, LS, fr, Math.max(0, u - 0.35), Math.min(L, u + 0.35), 4.6, H + 0.9, -0.14, 0, 'ftlr');
          fb(Sm, LS, fr, -0.1, L + 0.1, 9.25, 9.45, -0.25, 0, 'ftb');
          for (let u = 0.2; u < L; u += 0.45) fb(Sm, LS, fr, u, u + 0.2, 9.45, 9.7, -0.22, 0, 'ftlr');
          fb(Sm, '#7a3324', fr, -0.15, L + 0.15, 9.7, H + 0.5, -0.12, 0, 'f');
          fb(Sm, LS, fr, -0.2, L + 0.2, H + 0.5, H + 0.9, -0.32, 0, 'ftb');
          fb(Sm, LS, fr, L * 0.5 - 2.2, L * 0.5 + 2.2, H + 0.9, H + 1.6, -0.2, 0, 'ftlrk');            // the parapet name block
        } else if (sixth) {
          grid(fr, 1, L - 1, 4.6, 1, 4.4, Math.round(L / 3.4), { ww: 1.3, fcol: '#efece4', sill: LS, wy0: 0.9, wy1: 3.4 });
          grid(fr, 6, L - 2, 0, 1, 3.6, Math.round((L - 8) / 4), { ww: 1.6, fcol: '#1d1d1d', wy0: 1.0, wy1: 2.9, plain: true });
          fb(Sm, LS, fr, -0.1, L + 0.1, H + 0.5, H + 0.9, -0.3, 0, 'ftb');
        }
      }
    }
    const fp2 = fpRing('w265508786');
    if (fp2) {
      const H = 8.0, BR = '#8a4a35';
      slab(Bk, BR, fp2, 0, H); roofCap(Bk, BR, fp2, H, 0.6, 0.25);
      for (const e of edges(fp2)) {
        const { fr, L } = e;
        if (e.nx < -0.9 || e.nz < -0.9) { grid(fr, 1, L - 1, 3.8, 1, 4.0, Math.round(L / 3.6), { ww: 1.2, fcol: '#e6e2d8', sill: '#d9cfbd', wy0: 0.7, wy1: 3.0 }); grid(fr, 1, L - 1, 0, 1, 3.6, Math.round(L / 5), { ww: 1.5, fcol: '#202020', wy0: 1.0, wy1: 2.8, plain: true }); }
        fb(Sm, '#d9cfbd', fr, -0.1, L + 0.1, H + 0.3, H + 0.6, -0.2, 0, 'ftb');
      }
    }
  }
  yield;
  // 631 E Green at Wright (w138520003): five storeys of buff and salmon striped brick, Atomic Wings, a glass stair
  {
    const fp = fpRing('w138520003');
    if (fp) {
      const G = 4.6, FH = 3.1, NF = 4, TOP = G + NF * FH, BUFF = '#cfa877', SAL = '#c27654';
      body(Bk, BUFF, fp, 4.0, TOP, e => e.nz > 0.9 || e.nx > 0.9, 0.35); roofCap(Bk, BUFF, fp, TOP, 0.9, 0.3);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz > 0.9, wright = e.nx > 0.9;
        if (e.nz < -0.9) continue;
        for (let k = 0; k <= NF; k++) for (const dy of [0.0, 0.4]) fb(Bk, SAL, fr, 0, L, G + k * FH - 0.5 + dy, G + k * FH - 0.35 + dy, -0.03, 0, 'f');
        const g0 = wright ? L - 6.5 : 0, g1 = wright ? L : 0;               // the glass stair tower at the Green/Wright corner
        if (green || wright) {
          const end = green ? L - 6.5 : L;
          const start = green ? 0.5 : 0.5;
          shopfront(fr, start, (wright ? g0 : end) - 0.4, 0, 4.0, 0.15, { step: 1.5, door: green ? 6 : 8, rc: '#dcd2c1' });
          fb(Sm, '#cbbfa8', fr, start, (wright ? g0 : end), 4.0, 4.6, -0.12, 0, 'ftb');
          if (green) sign(fr, 0.8, Math.min(12, end - 1), 4.05, 4.95, -0.14, 'atomic');
        }
        // upper floors: wide windows with transoms
        const u1 = green ? L - 6.5 : wright ? g0 : L;
        grid(fr, 0.6, u1 - 0.4, G, NF, FH, Math.max(1, Math.round((u1 - 1) / 3.3)), { ww: 2.0, fcol: '#d8d4cc', wy0: 0.55, wy1: FH - 0.55, tr: 0.55, mull: true });
        fb(Sm, '#d9cdb5', fr, -0.1, L + 0.1, TOP + 0.55, TOP + 0.9, -0.2, 0, 'ftb');
      }
      // the stair tower: a glass box at the south-east corner rising above the roof, a thin white canopy roof
      const xs = fp.map(p => p[0]), zs = fp.map(p => p[1]), X1 = Math.max(...xs), Z1 = Math.max(...zs);
      const sx0 = X1 - 6.5, sz0 = Z1 - 6.5, ST = TOP + 2.4;
      for (const [fr, L] of [[frame(sx0 - 0.3, Z1 + 0.3, 0, 1), 6.8], [frame(X1 + 0.3, Z1 + 0.3, 1, 0), 6.8]]) {
        for (let u = 0; u < L - 0.05; u += 1.36) for (let y = 0; y < ST - 0.1; y += 2.6) fq(Gl, gcol(wk++, '#5d7586'), fr, u + 0.04, u + 1.32, y + 0.05, Math.min(ST, y + 2.6) - 0.05, 0);
        for (let u = 0; u <= L + 0.01; u += 1.36) fb(Mt, '#b9bec2', fr, u - 0.04, u + 0.04, 0, ST, -0.06, 0, 'flr');
        for (let y = 0; y <= ST; y += 2.6) fb(Mt, '#b9bec2', fr, 0, L, y - 0.05, y + 0.05, -0.06, 0, 'ftb');
      }
      box(Sm, '#f2f2ef', sx0 - 1.2, X1 + 1.2, ST, ST + 0.35, sz0 - 1.2, Z1 + 1.2);
      box(Sm, '#c9c3b8', sx0 - 0.28, X1 + 0.28, 0, ST, sz0 - 0.02, Z1 + 0.28);   // solid behind the glass: it is seen over the roof from every side
    }
  }

  // =================================================================== GREEN STREET, SOUTH SIDE, SIXTH TO WRIGHT
  // w229944487: one tall storey, white: Dunkin' and Yummy Future
  {
    const fp = fpRing('w229944487');
    if (fp) {
      const H = 6.2;
      body(Sm, '#ecebe7', fp, 3.6, H, street(0, -1), 0.3); roofCap(Sm, '#ecebe7', fp, H, 0.5, 0.2);
      box(Sm, '#3b4352', -241.6, -228.4, 0, 8.4, -300, -294.2);              // the taller dark box behind
      const e = face(fp, 0, -1), { fr, L } = e, sp = L * 0.52;
      shopfront(fr, 0.5, sp - 0.4, 0, 3.6, 0.1, { step: 1.5, door: 2.0, rc: '#efe2d0' });
      fb(Sm, '#f37023', fr, 0.4, sp - 0.3, 3.65, 3.95, -0.6, 0, 'ftblr');
      sign(fr, 1.0, sp - 1.0, 4.4, 5.6, -0.04, 'dunkin');
      shopfront(fr, sp + 0.3, L - 0.5, 0, 3.6, 0.1, { step: 1.4, door: L - 2.0, rc: '#e6e1d6' });
      awning(fr, sp + 0.2, L - 0.4, 4.6, 0.7, 1.3, '#1f3d9e', null, 0, 0.6);
      sign(fr, sp + 0.5, L - 0.7, 3.32, 3.88, -1.32, 'yummy');
    }
  }
  // w265508797 and w265508795: two storeys of red brick under one cornice; Thai Fusion, Your Price, Cracked, Kung Fu Kitchen
  for (const [id, shops] of [['w265508797', ['thai', 'yourprice']], ['w265508795', ['cracked', 'kkitchen']]]) {
    const fp = fpRing(id);
    if (!fp) continue;
    const H = 9.0, BR = id === 'w265508797' ? '#8c3d2b' : '#7e3a2b';
    body(Bk, BR, fp, 3.5, H, street(0, -1), 0.3); roofCap(Bk, BR, fp, H, 0.7, 0.25);
    const e = face(fp, 0, -1), { fr, L } = e;
    if (id === 'w265508795') {
      // a grey stucco storefront frame with yellow mullions (Cracked)
      fb(Sm, '#a6a39c', fr, 0.2, L * 0.62, 0, 4.4, -0.15, 0, 'ftlr');
      shopfront(fr, 0.8, L * 0.62 - 0.6, 0, 3.4, -0.1, { step: 1.3, door: 3, fcol: '#e2b62a', rc: '#e7dccb' });
      sign(fr, 1.5, L * 0.62 - 1.2, 3.55, 4.35, -0.18, 'cracked');
      shopfront(fr, L * 0.62 + 0.4, L - 0.4, 0, 3.4, 0.1, { step: 1.5, door: L - 1.5, rc: '#d6cbb9' });
      sign(fr, L * 0.62 + 0.4, L - 0.4, 3.55, 4.2, -0.04, 'kkitchen');
    } else {
      shopfront(fr, 0.4, L * 0.45, 0, 3.5, 0.1, { step: 1.5, door: 1.6, rc: '#d8cdbb' });
      awning(fr, 0.3, L * 0.45 + 0.1, 4.1, 0.5, 0.9, '#151515', null, 0, 0.42);
      sign(fr, 0.6, L * 0.45 - 0.2, 3.2, 3.6, -0.92, 'thai');
      shopfront(fr, L * 0.5, L - 0.4, 0, 3.5, 0.1, { step: 1.5, door: L - 1.6, rc: '#e1d8c8' });
      fb(Sm, '#e7e2d8', fr, L * 0.48, L - 0.3, 3.6, 4.4, -0.08, 0, 'ftb');
      sign(fr, L * 0.5, L - 0.5, 3.65, 4.35, -0.1, 'yourprice');
    }
    grid(fr, 0.5, L - 0.5, 4.6, 1, 4.0, 3, { ww: 1.5, fcol: '#ece6da', sill: '#e0d4bf', lintel: '#e0d4bf', wy0: 0.7, wy1: 3.1, mull: true });
    fb(Sm, '#e0d4bf', fr, -0.1, L + 0.1, H + 0.3, H + 0.7, -0.25, 0, 'ftb');
    for (let u = 0.3; u < L; u += 0.5) fb(Bk, '#6e2e22', fr, u, u + 0.25, H - 0.2, H + 0.3, -0.14, 0, 'ftlr');
  }
  // w265508793: three storeys, cream stucco over brick piers, two levels of recessed balconies; Sushi Ramen
  {
    const fp = fpRing('w265508793');
    if (fp) {
      const H = 11.0, ST = '#e1d6c2', BR = '#87402e';
      const e = face(fp, 0, -1), { fr, L } = e;
      slab(Sm, ST, push(fp, street(0, -1), 0.3), 0, 3.6); slab(Sm, ST, fp, 3.6, 4.7); slab(Sm, ST, notch(fp, e, 1.0, L - 1.0, 1.62), 4.7, H); roofCap(Sm, ST, fp, H, 0.5, 0.2);
      shopfront(fr, 0.8, L - 0.8, 0, 3.6, 0.1, { step: 1.6, door: L * 0.6, rc: '#dcd2c2' });
      sign(fr, 1.0, L - 1.0, 3.75, 4.55, -0.15, 'sushiramen');
      for (const u of [0, L]) fb(Bk, BR, fr, Math.max(0, u - 0.7), Math.min(L, u + 0.7), 0, 8.8, -0.12, 0, 'ftlr');
      fb(Bk, BR, fr, 0, L, 3.6, 4.7, -0.1, 0, 'ftb');
      for (const y of [4.7, 7.8]) {
        fq(Sm, '#d4c9b4', fr, 1.0, L - 1.0, y, y + 3.1, 1.6);
        fq(Gl, gcol(wk++, '#2f3b45'), fr, 2.0, L * 0.45, y + 0.2, y + 2.6, 1.55); fq(Gl, gcol(wk++, '#2f3b45'), fr, L * 0.55, L - 2.0, y + 0.2, y + 2.6, 1.55);
        fb(Sm, '#efe7d8', fr, 0.7, L - 0.7, y - 0.15, y + 0.1, -0.05, 1.6, 'ftb');
        fb(Mt, '#161616', fr, 0.8, L - 0.8, y + 1.0, y + 1.06, -0.04, 0.02, 'ftbk');
        for (let u = 0.9; u < L - 0.8; u += 0.13) fb(Mt, '#161616', fr, u - 0.01, u + 0.01, y + 0.1, y + 1.0, -0.02, 0, 'f');
      }
      fb(Sm, '#efe7d8', fr, -0.1, L + 0.1, H - 0.3, H + 0.5, -0.4, 0, 'ftbk');
    }
  }
  // w265508791: older dark red brick, two storeys: Teamoji and Afterwords
  {
    const fp = fpRing('w265508791');
    if (fp) {
      const H = 9.4, BR = '#7a3a2e';
      body(Bk, BR, fp, 3.5, H, street(0, -1), 0.3); roofCap(Bk, BR, fp, H, 0.7, 0.25);
      const e = face(fp, 0, -1), { fr, L } = e;
      shopfront(fr, 0.5, L * 0.5 - 0.3, 0, 3.5, 0.12, { step: 1.5, door: 2.0, rc: '#d6cbb7' });
      fb(Sm, '#2a2b2e', fr, 0.4, L * 0.5 - 0.2, 3.55, 4.4, -0.08, 0, 'ftb');
      sign(fr, 0.8, L * 0.5 - 0.6, 3.6, 4.35, -0.1, 'teamoji');
      shopfront(fr, L * 0.5 + 0.3, L - 0.5, 0, 3.5, 0.12, { step: 1.5, door: L - 2, rc: '#dcd3c3' });
      awning(fr, L * 0.5 + 0.2, L - 0.4, 4.2, 0.55, 1.0, '#8c9094', null, 0, 0.32);
      sign(fr, L * 0.5 + 0.6, L - 0.8, 3.36, 3.64, -1.02, 'afterwords');
      grid(fr, 0.6, L - 0.6, 4.6, 1, 4.0, 4, { ww: 1.4, fcol: '#efe9dc', sill: '#cfc3ad', wy0: 0.8, wy1: 3.2, mull: true });
      fb(Sm, '#cfc3ad', fr, -0.1, L + 0.1, H + 0.35, H + 0.7, -0.22, 0, 'ftb');
      fb(Bk, '#6c3226', fr, -0.05, L + 0.05, H - 0.5, H - 0.2, -0.1, 0, 'ftb');
    }
  }
  // w265508792: the limestone former bank at the south-west corner of Green and Wright (Urgent Care)
  {
    const fp = fpRing('w265508792');
    if (fp) {
      const H = 10.2, LS = '#d6cfbf', LS2 = '#c8c0ae';
      slab(Sm, LS, fp, 0, H); roofCap(Sm, LS, fp, H, 0.9, 0.3);
      for (const e of edges(fp)) {
        const { fr, L } = e, green = e.nz < -0.9, wright = e.nx > 0.9;
        if (!green && !wright) continue;
        for (let y = 0.6; y < 4.6; y += 0.55) fb(Sm, LS2, fr, 0, L, y, y + 0.04, -0.02, 0, 'f');        // rusticated base
        fb(Sm, LS2, fr, -0.05, L + 0.05, 0, 0.6, -0.1, 0, 'ft');
        const n = Math.max(1, Math.round(L / 3.2)), w = L / n;
        for (let i = 0; i < n; i++) {
          const cu = (i + 0.5) * w;
          win(fr, cu - 0.75, cu + 0.75, 1.0, 4.0, { frame: 0.08, fcol: '#2b2b2b', mull: true, tr: 0.8, glass: '#3a4048', plain: true });
          win(fr, cu - 0.7, cu + 0.7, 5.6, 8.4, { frame: 0.08, fcol: '#2b2b2b', mull: true, sill: '#e4ddcf' });
          fb(Sm, '#e4ddcf', fr, cu - 0.95, cu + 0.95, 8.4, 8.75, -0.1, 0, 'ftblr');
        }
        for (let i = 0; i <= n; i++) fb(Sm, '#ddd6c7', fr, Math.max(0, i * w - 0.3), Math.min(L, i * w + 0.3), 4.6, 9.2, -0.1, 0, 'flr');
        fb(Sm, '#e4ddcf', fr, -0.1, L + 0.1, 4.55, 4.85, -0.18, 0, 'ftb');
        fb(Sm, '#e4ddcf', fr, -0.2, L + 0.2, 9.2, 9.7, -0.35, 0, 'ftb');
        if (green) { sign(fr, 1.2, 2.0, 5.2, 9.0, -0.15, 'urgent', true); sign(fr, L - 2.6, L - 1.8, 5.2, 9.0, -0.15, 'doctor', true); }
        if (wright) { sign(fr, L - 2.2, L - 1.4, 5.2, 9.0, -0.15, 'urgent', true); fq(Mt, '#2a2a2a', fr, L / 2 - 0.8, L / 2 + 0.8, 0, 2.7, -0.04); }
      }
    }
  }
  // w265508789: buff brick, two storeys, Cocomero with its red awning; w265508788: Qdoba (blue-grey stucco, a white box window)
  {
    const fp = fpRing('w265508789');
    if (fp) {
      const H = 9.0, BU = '#c9ab82';
      body(Bk, BU, fp, 3.7, H, street(1, 0), 0.3); roofCap(Bk, BU, fp, H, 0.8, 0.25);
      const e = face(fp, 1, 0), { fr, L } = e;
      shopfront(fr, 0.4, L - 0.4, 0, 3.7, 0.12, { step: 1.6, door: L * 0.4, rc: '#e3d7c4' });
      awning(fr, 0.3, L - 0.3, 3.6, 0.5, 1.0, '#b8261f', null, 0, 0.35);
      sign(fr, 0.6, L - 0.6, 2.77, 3.07, -1.02, 'illcafe');
      sign(fr, 0.6, L * 0.65, 3.85, 4.75, -0.04, 'cocomero');
      grid(fr, 0.6, L - 0.6, 4.9, 1, 3.6, 3, { ww: 1.6, fcol: '#2a2a2a', sill: '#e2d4bc', lintel: '#e2d4bc', wy0: 0.4, wy1: 2.9, mull: true });
      fb(Sm, '#e2d4bc', fr, -0.15, L + 0.15, H + 0.3, H + 0.8, -0.3, 0, 'ftb');
      fb(Sm, '#e2d4bc', fr, -0.1, L + 0.1, 4.85, 5.0, -0.1, 0, 'ftb');
    }
    const fp2 = fpRing('w265508788');
    if (fp2) {
      const H = 8.2, BG = '#7d8da0';
      slab(Sm, '#b9b4aa', fp2, 0, H); roofCap(Sm, '#b9b4aa', fp2, H, 0.4, 0.2);
      const e = face(fp2, 1, 0), { fr, L } = e;
      fb(Sm, BG, fr, -0.05, L + 0.05, 3.8, H + 0.6, -0.12, 0, 'ftlrk');
      fb(Sm, '#ece9e2', fr, -0.05, L + 0.05, 0, 3.8, -0.1, 0, 'ftlr');
      shopfront(fr, 0.6, L - 0.6, 0, 3.4, -0.12, { step: 1.6, door: L / 2, rc: '#e0d4bf' });
      sign(fr, 1.0, L - 1.0, 3.95, 4.65, -0.16, 'qdoba');
      fb(Sm, '#f4f2ec', fr, L / 2 - 2.0, L / 2 + 2.0, 5.0, H - 0.2, -0.6, -0.12, 'ftblr');
      win(fr, L / 2 - 1.5, L / 2 + 1.5, 5.4, H - 0.6, { frame: 0, dep: -0.6, glass: '#2c3742', plain: true });
    }
  }

  // =================================================================== SIDE STREETS
  // Illini Pantry (w207257553): orange stucco, navy-outlined arches, a stepped parapet with a curved centre
  {
    const fp = fpRing('w207257553');
    if (fp) {
      const H = 5.0, OR = '#e0582a', NV = '#1a2a5a';
      slab(Sm, OR, fp, 0, H); roofCap(Sm, OR, fp, H, 0.35, 0.2);
      for (const e of edges(fp)) {
        const { fr, L } = e, front = e.nx < -0.9, side = Math.abs(e.nz) > 0.9;
        fb(Sm, NV, fr, -0.06, L + 0.06, H + 0.25, H + 0.4, -0.12, 0, 'ftb');
        fb(Sm, '#303030', fr, -0.04, L + 0.04, 0, 0.35, -0.05, 0, 'ft');
        if (front || side) {
          const n = front ? 5 : Math.max(1, Math.round(L / 3.4)), w = (L - 1.0) / n;
          for (let i = 0; i < n; i++) {
            const a = 0.5 + i * w + 0.32, b = 0.5 + (i + 1) * w - 0.32, door = front && i === 2;
            if (door) { fq(Gl, '#3d4a54', fr, a + 0.4, b - 0.4, 0.05, 2.6, -0.04); fb(Mt, '#222', fr, a + 0.35, b - 0.35, 2.6, 2.7, -0.08, 0, 'ftb'); }
            else win(fr, a + 0.1, b - 0.1, 0.9, 2.7, { frame: 0.06, fcol: '#1d1d1d', glass: '#e6d9b8', plain: true });
            archWin(fr, a, b, 2.75, 2.75, { band: NV, bw: 0.18, plain: true, glass: OR });
            for (const u of [a - 0.18, b]) fb(Sm, NV, fr, u, u + 0.18, 0.35, 2.75, -0.05, 0, 'flr');
          }
          if (front) {
            // the stepped parapet with its curved crown, the white italic name
            const mid = L / 2, P = (u, y) => fr.P(u, y, -0.02);
            fb(Sm, OR, fr, mid - 6.5, mid + 6.5, H, H + 0.6, -0.04, 0.3, 'ftlr');
            for (let i = 0; i < 8; i++) { const t0 = Math.PI * i / 8, t1 = Math.PI * (i + 1) / 8; quad(Sm, OR, P(mid - 4.2 * Math.cos(t0), H + 0.6), P(mid - 4.2 * Math.cos(t1), H + 0.6), P(mid - 4.2 * Math.cos(t1), H + 0.6 + 1.0 * Math.sin(t1)), P(mid - 4.2 * Math.cos(t0), H + 0.6 + 1.0 * Math.sin(t0)), fr.n); quad(Sm, NV, P(mid - 4.2 * Math.cos(t0), H + 0.6 + 1.0 * Math.sin(t0)), P(mid - 4.2 * Math.cos(t1), H + 0.6 + 1.0 * Math.sin(t1)), P(mid - 4.2 * Math.cos(t1), H + 0.78 + 1.0 * Math.sin(t1)), P(mid - 4.2 * Math.cos(t0), H + 0.78 + 1.0 * Math.sin(t0)), fr.n);
              const a = mid - 4.2 * Math.cos(t0), b = mid - 4.2 * Math.cos(t1), ya = H + 0.78 + Math.sin(t0), yb = H + 0.78 + Math.sin(t1);   // its back and top
              quad(Sm, OR, fr.P(a, H + 0.6, 0.2), fr.P(b, H + 0.6, 0.2), fr.P(b, yb, 0.2), fr.P(a, ya, 0.2), [-fr.n[0], 0, -fr.n[2]]); quad(Sm, NV, P(a, ya), P(b, yb), fr.P(b, yb, 0.2), fr.P(a, ya, 0.2), [0, 1, 0]); }
            fb(Sm, NV, fr, mid - 6.6, mid + 6.6, H + 0.55, H + 0.7, -0.14, 0.3, 'ftb');
            sign(fr, mid - 5.6, mid + 5.6, 3.25, 4.75, -0.06, 'pantry');
          }
        }
      }
    }
  }
  // Windstream (w275771392): a plain telecom building of tan brick with a few narrow windows (not seen up close)
  {
    const fp = fpRing('w275771392');
    if (fp) {
      const H = 8.6, BR = '#b78f66';
      slab(Bk, BR, fp, 0, H); roofCap(Bk, BR, fp, H, 0.6, 0.25);
      for (const e of edges(fp)) {
        const { fr, L } = e;
        fb(Sm, '#d9cdb7', fr, -0.08, L + 0.08, H + 0.3, H + 0.6, -0.15, 0, 'ftb');
        grid(fr, 2, L - 2, 0, 2, 4.2, Math.round(L / 5), { ww: 0.8, wy0: 1.2, wy1: 3.2, fcol: '#2a2a2a', plain: true });
        if (e.nz < -0.9) { fq(Mt, '#5a5048', fr, L / 2 - 0.6, L / 2 + 0.6, 0, 2.3, -0.03); sign(fr, L / 2 + 1.2, L / 2 + 5.2, 2.5, 3.3, -0.04, 'windstream'); }
      }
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
