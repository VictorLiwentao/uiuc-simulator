// Multi-storey parking decks that were plain boxes: the North Campus Parking Deck by Beckman, and the downtown
// Urbana and Carle garages. Open concrete decks: slab edges, spandrel bands, columns between them, a shadowed
// interior with rows of parked cars along the open sides, stair and lift towers with glazed fronts, a ramp
// band, light poles on the roof, and a blue "P" sign. Lights under every slab glow after dark.
// Meshes: concrete, dark interior, glass, glow, cars, sign: 6 draw calls.
import { fogify, U } from '../env.js';
import { parkedCars } from './car-kit.js';

const DECKS = [
  { id: 'w142439015', name: 'North Campus Parking', levels: 5 },
  { id: 'w232040020', name: 'Public Parking', levels: 4 },
  { id: 'w643246831', name: 'South Garage', levels: 5 },
  { id: 'w643246832', name: 'North Garage', levels: 5 },
];

export const meta = { name: 'Parking decks', osm: DECKS.map(d => d.id) };

export function build(kit) {
  const { THREE } = kit;
  const object = new THREE.Group(); object.name = 'parking-decks';
  const G = { conc: [], dark: [], glass: [], glow: [], sign: [] };
  const spots = [];
  const FH = 3.0;                                   // floor to floor
  const tint = (g, c) => kit.tint(g.index ? g.toNonIndexed() : g, c);
  const pip = (x, z, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  let hash = 1;
  const rnd = () => { hash = (hash * 1664525 + 1013904223) >>> 0; return hash / 4294967296; };

  // the "P" sign face (one small canvas)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#13294b'; cx.fillRect(0, 0, 256, 512);
  cx.strokeStyle = '#ffffff'; cx.lineWidth = 10; cx.strokeRect(14, 14, 228, 484);
  cx.fillStyle = '#ffffff'; cx.font = 'bold 300px Helvetica, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText('P', 128, 230);
  cx.fillStyle = '#e84a27'; cx.fillRect(40, 420, 176, 18);
  const signTex = new THREE.CanvasTexture(cv); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;

  for (const D of DECKS) {
    const fp = kit.footprint(D.id); if (!fp || !fp.outer || fp.outer.length < 3) continue;
    let ring = fp.outer.slice(); if (area(ring) < 0) ring.reverse();
    const L = D.levels, top = L * FH;
    const inward = (a, dx, dz, len) => { const mx = a[0] + dx * len / 2, mz = a[1] + dz * len / 2; return pip(mx - dz * 2, mz + dx * 2, ring) ? [-dz, dx] : [dz, -dx]; };
    // dark interior volume (reads as the shadowed deck behind the openings), where the deck is wide enough for one
    for (const inner of kit.inset(ring, 6.6)) G.dark.push(tint(kit.extrude(inner, 0, top - 0.34), '#2b2d30'));
    // slabs and spandrels at every level; ground level gets a plinth
    G.conc.push(tint(kit.extrude(ring, 0, 0.45, [kit.offset(ring, -0.3)]), '#b9b6ae'));
    for (let l = 1; l <= L; l++) {
      const y = l * FH;
      G.conc.push(tint(kit.extrude(ring, y - 0.35, y + 1.05, [kit.offset(ring, -0.32)]), l % 2 ? '#d6d2c8' : '#d0ccc2'));   // spandrel
      G.conc.push(tint(kit.extrude(kit.offset(ring, -0.3), y - 0.38, y - 0.3), '#9e9b94'));                                   // slab soffit edge
      if (l < L) G.glow.push(kit.extrude(kit.offset(ring, -1.0), y - 0.42, y - 0.38, [kit.offset(ring, -1.25)]));            // light strip
    }
    // roof deck
    G.conc.push(tint(kit.extrude(kit.offset(ring, -0.3), top - 0.3, top - 0.05), '#a7a49c'));
    // columns along every edge, and parked cars just inside the open sides
    const n = ring.length;
    let longest = 0, li = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > longest) { longest = len; li = i; }
      if (len < 3) continue;
      const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      const [nx, nz] = inward(a, dx, dz, len);
      const cols = Math.max(1, Math.round(len / 8.5));
      for (let c = 0; c <= cols; c++) {
        const t = c / cols, px = a[0] + dx * len * t + nx * 0.45, pz = a[1] + dz * len * t + nz * 0.45;
        for (let l = 0; l < L; l++) { const y0 = l ? l * FH + 1.05 : 0.45, y1 = (l + 1) * FH - 0.35; G.conc.push(tint(kit.box(0.55, y1 - y0, 0.55, px, y0, pz, -Math.atan2(dz, dx)), '#c9c5bb')); }
      }
      // cars: nose to the edge, every 2.7 m, on every level but the roof (the roof gets a few)
      const slots = Math.floor((len - 6) / 2.7);
      for (let l = 0; l <= L; l++) {
        const fill = l === L ? 0.25 : 0.55 + 0.2 * Math.sin(l * 1.7);
        for (let k = 0; k < slots; k++) {
          if (rnd() > fill) continue;
          const s = 3 + 2.7 * (k + 0.5), off = 3.6;
          spots.push({ x: a[0] + dx * s + nx * off, y: l === 0 ? 0.45 : l * FH - 0.3 + (l === L ? 0.25 : 0), z: a[1] + dz * s + nz * off, ang: Math.atan2(nz, nx) });
        }
      }
    }
    // stair and lift towers at both ends of the longest edge, glazed on the outer face; the sign on the first
    const a = ring[li], b = ring[(li + 1) % n], len = longest, dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, [nx, nz] = inward(a, dx, dz, len);
    const ry = -Math.atan2(dz, dx);
    // a tower stands proud of the deck by default, but steps back into it where that would put it on a mapped
    // street, path or sidewalk
    const near = [];   // street, path and sidewalk segments around the two ends of this edge
    for (const [cls, wdm, f] of kit.world.roads) {
      if (cls > 5) continue;
      for (let k = 0; k + 3 < f.length; k += 2) {
        const ax = f[k] / 10, az = f[k + 1] / 10, bx = f[k + 2] / 10, bz = f[k + 3] / 10;
        if (Math.max(ax, bx) < Math.min(a[0], b[0]) - 20 || Math.min(ax, bx) > Math.max(a[0], b[0]) + 20 || Math.max(az, bz) < Math.min(a[1], b[1]) - 20 || Math.min(az, bz) > Math.max(a[1], b[1]) + 20) continue;
        near.push([ax, az, bx, bz, wdm / 20 + 0.5]);
      }
    }
    const onWalk = (cx, cz) => {
      for (const [ax, az, bx, bz, hw] of near) {
        if (Math.max(ax, bx) < cx - 9 || Math.min(ax, bx) > cx + 9 || Math.max(az, bz) < cz - 9 || Math.min(az, bz) > cz + 9) continue;
        const L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 0.5));
        for (let i = 0; i <= m; i++) {
          const qx = ax + (bx - ax) * i / m - cx, qz = az + (bz - az) * i / m - cz;
          if (Math.abs(qx * dx + qz * dz) < 2.8 + hw && Math.abs(qx * nx + qz * nz) < 2.4 + hw) return true;
        }
      }
      return false;
    };
    for (const t of [0.06, 0.94]) {
      let out = 2.2;
      for (const o of [2.2, 0, -2.5]) { out = o; if (!onWalk(a[0] + dx * len * t - nx * o, a[1] + dz * len * t - nz * o)) break; }
      const px = a[0] + dx * len * t - nx * out, pz = a[1] + dz * len * t - nz * out;
      if (out < 2.2) for (let k = spots.length - 1; k >= 0; k--) {   // no parked car inside a tower that stepped back into the deck
        const qx = spots[k].x - px, qz = spots[k].z - pz;
        if (Math.abs(qx * dx + qz * dz) < 4.2 && Math.abs(qx * nx + qz * nz) < 3.6) spots.splice(k, 1);
      }
      G.conc.push(tint(kit.box(5.6, top + 3.4, 4.8, px, 0, pz, ry), '#cfcbc1'));
      G.glass.push(kit.box(3.6, top + 2.2, 0.2, px - nx * 2.45, 0.6, pz - nz * 2.45, ry));
      kit.collideBox(px, pz, 5.6, 4.8, Math.atan2(dz, dx), top + 3.4);
      if (t < 0.5) {
        // vertical P sign on the tower's flank
        const sx = px - nx * 2.6 + dx * 3.0, sz = pz - nz * 2.6 + dz * 3.0, sy = top - 4.5;
        G.conc.push(tint(kit.box(1.4, 3.0, 0.25, sx, sy - 0.05, sz, ry), '#13294b'));
        const pl = new THREE.PlaneGeometry(1.3, 2.6); pl.rotateY(Math.atan2(-nx, -nz)); pl.translate(sx - nx * 0.14, sy + 1.45, sz - nz * 0.14);
        G.sign.push(pl);
      }
    }
    // roof light poles
    const c = [fp.cx, fp.cz];
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4, px = c[0] + (a[0] + dx * len * t - c[0]) * 0.45, pz = c[1] + (a[1] + dz * len * t - c[1]) * 0.45;
      G.conc.push(tint(kit.cyl(0.09, 0.12, 7, px, top - 0.05, pz, 6), '#6d7075'));
      G.glow.push(kit.box(0.9, 0.18, 0.45, px, top + 6.9, pz, ry));
    }
  }

  const fin = (arr) => arr.map(g => g.index ? g.toNonIndexed() : g);
  if (G.conc.length) { const m = kit.merge(fin(G.conc), kit.material({ color: '#ffffff', kind: 2, rough: 0.92, vertexColors: true })); m.name = 'deck-concrete'; object.add(m); }
  if (G.dark.length) { const m = kit.merge(fin(G.dark), kit.material({ color: '#ffffff', kind: 2, rough: 1.0, vertexColors: true }), { shadow: false }); m.name = 'deck-interior'; object.add(m); }
  if (G.glass.length) { const m = kit.merge(fin(G.glass), kit.material({ color: '#3b5566', kind: 4 }), { shadow: false }); m.name = 'deck-glass'; object.add(m); }
  let glowMat = null, signMat = null;
  if (G.glow.length) {
    glowMat = fogify(new THREE.MeshStandardMaterial({ color: '#3a3a36', emissive: new THREE.Color('#fff1d6'), emissiveIntensity: 0.05, roughness: 0.6 }));
    const m = kit.merge(fin(G.glow), glowMat, { shadow: false }); m.name = 'deck-glow'; object.add(m);
  }
  if (G.sign.length) {
    signMat = fogify(new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.05, roughness: 0.5 }));
    const m = kit.merge(fin(G.sign), signMat, { shadow: false }); m.name = 'deck-sign'; object.add(m);
  }
  const pc = parkedCars(kit, spots, { seed: 91, collide: false });
  if (pc) object.add(pc.mesh);
  const update = () => {
    const nt = U.uNight ? U.uNight.value : 0;
    if (glowMat) glowMat.emissiveIntensity = 0.05 + 2.2 * nt;
    if (signMat) signMat.emissiveIntensity = 0.05 + 0.8 * nt;
  };
  return { object, update };
}
