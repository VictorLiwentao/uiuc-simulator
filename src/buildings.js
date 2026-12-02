// Procedural buildings: every OSM footprint extruded, batched into 250 m chunks, one facade shader for all.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_SURFACE, GLSL_WEATHER } from './materials.js';
import { ring } from './data.js';

const CHUNK = 250;

function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function jitter(rgb, k, f) { return rgb.map(c => Math.max(0, Math.min(255, Math.round(c * (1 + (k - 0.5) * f))))); }

// material code per archetype: 0 brick 1 stone 2 smooth 3 siding
const ARCH_MAT = { campus_brick: 0, campus_brick_arched: 0, tan_brick: 0, limestone: 1, modern_glass: 2, modern_brick: 0, concrete: 2,
  dorm_brick: 0, house: 3, garage: 3, apartments: 0, commercial: 0, sports: 2, industrial: 2, farm: 3, church: 0, greenhouse: 2 };

class Builder {
  constructor() {
    this.pos = []; this.nor = []; this.uv = []; this.wall = []; this.trim = []; this.roof = []; this.win = []; this.info = [];
  }
  vert(p, n, uv, s) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(uv[0], uv[1]);
    this.wall.push(...s.wall); this.trim.push(...s.trim); this.roof.push(...s.roof);
    this.win.push(...s.win); this.info.push(...s.info);
  }
  tri(a, b, c, n, ua, ub, uc, s) {
    // enforce winding so the face points along n
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { this.vert(a, n, ua, s); this.vert(c, n, uc, s); this.vert(b, n, ub, s); }
    else { this.vert(a, n, ua, s); this.vert(b, n, ub, s); this.vert(c, n, uc, s); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aWall', new THREE.Uint8BufferAttribute(this.wall, 3, true));
    g.setAttribute('aTrim', new THREE.Uint8BufferAttribute(this.trim, 3, true));
    g.setAttribute('aRoof', new THREE.Uint8BufferAttribute(this.roof, 3, true));
    g.setAttribute('aWin', new THREE.Float32BufferAttribute(this.win, 4));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 4));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

function wallsForRing(B, r, y0, y1, s, seed) {
  const n = r.length;
  for (let i = 0; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nrm = [dz / L, 0, -dx / L];
    const st = { ...s, info: [s.info[0], s.info[1], L, seed] };
    const p1 = [a[0], y0, a[1]], p2 = [b[0], y0, b[1]], p3 = [b[0], y1, b[1]], p4 = [a[0], y1, a[1]];
    B.tri(p1, p2, p3, nrm, [0, y0], [L, y0], [L, y1], st);
    B.tri(p1, p3, p4, nrm, [0, y0], [L, y1], [0, y1], st);
  }
}

function flatRoof(B, outer, holes, y, s, code = -1) {
  const contour = outer.map(p => new THREE.Vector2(p[0], p[1]));
  const hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
  let tris;
  try { tris = THREE.ShapeUtils.triangulateShape(contour, hs); } catch (e) { return; }
  const all = contour.concat(...hs);
  const st = { ...s, info: [0, y, 0, code] };
  const up = [0, 1, 0];
  for (const t of tris) {
    const a = all[t[0]], b = all[t[1]], c = all[t[2]];
    B.tri([a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], up, [a.x, a.y], [b.x, b.y], [c.x, c.y], st);
  }
}

function pitchedRoof(B, obb, eave, rh, kind, s, wallS) {
  const [cx, cz, ang, L, W] = obb;
  const o = 0.4;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (u, v, y) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca];
  const hl = L / 2 + o, hw = W / 2 + o;
  const slope = rh / (W / 2);
  const ye = eave - o * slope; const yr = eave + rh;
  const st = { ...s, info: [0, yr, 0, -2] };
  const face = (pts) => {
    // normal from first three points
    const [a, b, c] = pts;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l); if (n[1] < 0) n = n.map(x => -x);
    const uvs = pts.map(p => [p[0] * 0.7 + p[2] * 0.7, p[1]]);
    for (let i = 1; i < pts.length - 1; i++) B.tri(pts[0], pts[i], pts[i + 1], n, uvs[0], uvs[i], uvs[i + 1], st);
  };
  if (kind === 1) { // gabled: ridge along u
    face([P(-hl, -hw, ye), P(hl, -hw, ye), P(hl, 0, yr), P(-hl, 0, yr)]);
    face([P(-hl, hw, ye), P(hl, hw, ye), P(hl, 0, yr), P(-hl, 0, yr)]);
    // gable ends (wall material)
    for (const sgn of [-1, 1]) {
      const u = sgn * L / 2;
      const a = P(u, -W / 2, eave), b = P(u, W / 2, eave), c = P(u, 0, yr);
      const n = [ca * sgn, 0, sa * sgn];
      const ws = { ...wallS, info: [wallS.info[0], yr + 5, W, 0.5] };
      B.tri(a, b, c, n, [0, eave], [W, eave], [W / 2, yr], ws);
    }
  } else { // hipped
    const rl = Math.max(0, hl - hw);
    face([P(-hl, -hw, ye), P(hl, -hw, ye), P(rl, 0, yr), P(-rl, 0, yr)]);
    face([P(-hl, hw, ye), P(hl, hw, ye), P(rl, 0, yr), P(-rl, 0, yr)]);
    face([P(-hl, -hw, ye), P(-hl, hw, ye), P(-rl, 0, yr)]);
    face([P(hl, -hw, ye), P(hl, hw, ye), P(rl, 0, yr)]);
  }
  // soffit underside so the overhang reads from below
  const sof = { ...s, info: [0, ye, 0, -1] };
  const dn = [0, -1, 0];
  const c1 = P(-hl, -hw, ye - 0.02), c2 = P(hl, -hw, ye - 0.02), c3 = P(hl, hw, ye - 0.02), c4 = P(-hl, hw, ye - 0.02);
  B.tri(c1, c2, c3, dn, [0, 0], [1, 0], [1, 1], sof); B.tri(c1, c3, c4, dn, [0, 0], [1, 1], [0, 1], sof);
}


function ringArea(r) { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; }
function insetRing(r, d) {
  const n = r.length, out = [];
  const s = ringArea(r) > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
    let n1x = (c[1] - p[1]) * s, n1z = -(c[0] - p[0]) * s; const l1 = Math.hypot(n1x, n1z) || 1; n1x /= l1; n1z /= l1;
    let n2x = (q[1] - c[1]) * s, n2z = -(q[0] - c[0]) * s; const l2 = Math.hypot(n2x, n2z) || 1; n2x /= l2; n2z /= l2;
    let mx = n1x + n2x, mz = n1z + n2z; const lm = Math.hypot(mx, mz) || 1; mx /= lm; mz /= lm;
    const k = d / Math.max(0.35, mx * n2x + mz * n2z);
    out.push([c[0] - mx * k, c[1] - mz * k]);
  }
  return out;
}
// Hipped roof that follows any footprint: slopes from the eave up to an inset ring, flat on top.
function hipRingRoof(B, outer, eave, s, wallS) {
  const A0 = Math.abs(ringArea(outer));
  let d = Math.min(6, Math.sqrt(A0) * 0.16), inner = null;
  for (let tries = 0; tries < 4 && d > 1.2; tries++, d *= 0.7) {
    const cand = insetRing(outer, d);
    const A1 = ringArea(cand);
    if (Math.sign(A1) !== Math.sign(ringArea(outer)) || Math.abs(A1) < A0 * 0.12) continue;
    let ok = true;
    for (let i = 0; i < outer.length && ok; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length], c = cand[i], e = cand[(i + 1) % cand.length];
      if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) ok = false;
    }
    if (ok) { inner = cand; break; }
  }
  if (!inner) return false;
  const rh = d * 0.62, o = 0.35;
  const ov = insetRing(outer, -o);
  const yo = eave - o * 0.62, yt = eave + rh;
  const st = { ...s, info: [0, yt, 0, -2] };
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const a = [ov[i][0], yo, ov[i][1]], b = [ov[j][0], yo, ov[j][1]], c = [inner[j][0], yt, inner[j][1]], e = [inner[i][0], yt, inner[i][1]];
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    let nx = -(uz * vy), ny = uz * vx - ux * vz, nz = ux * vy; // cross(u, v) with u.y = 0
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const L = Math.hypot(ux, uz);
    const slope = Math.hypot(vx, vy, vz);
    B.tri(a, b, c, [nx, ny, nz], [0, 0], [L, 0], [L, slope], st);
    B.tri(a, c, e, [nx, ny, nz], [0, 0], [L, slope], [0, slope], st);
  }
  flatRoof(B, inner, [], yt, s, -1);
  // soffit
  const sof = { ...s, info: [0, yo, 0, -1] };
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const a = [outer[i][0], eave - 0.02, outer[i][1]], b = [outer[j][0], eave - 0.02, outer[j][1]], c = [ov[j][0], yo - 0.02, ov[j][1]], e = [ov[i][0], yo - 0.02, ov[i][1]];
    B.tri(a, b, c, [0, -1, 0], [0, 0], [1, 0], [1, 1], sof); B.tri(a, c, e, [0, -1, 0], [0, 0], [1, 1], [0, 1], sof);
  }
  return true;
}

function domeRoof(B, outer, y, s, flatness) {
  let cx = 0, cz = 0; for (const p of outer) { cx += p[0]; cz += p[1]; } cx /= outer.length; cz /= outer.length;
  let A = 0; for (let i = 0; i < outer.length; i++) { const a = outer[i], b = outer[(i + 1) % outer.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const R = Math.sqrt(Math.abs(A / 2) / Math.PI) * 0.92, H = R * flatness;
  const seg = 28, rings = 8;
  const st = { ...s, info: [0, y + H, 0, -1] };
  const pt = (i, j) => { const t = j / rings, th = i / seg * Math.PI * 2; const r = R * Math.cos(t * Math.PI / 2); return [cx + Math.cos(th) * r, y + H * Math.sin(t * Math.PI / 2), cz + Math.sin(th) * r]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    const mid = [(a[0] + c[0]) / 2 - cx, ((a[1] + c[1]) / 2 - y) * (R / Math.max(H, 0.1)) * 0.6, (a[2] + c[2]) / 2 - cz];
    const l = Math.hypot(...mid) || 1; const n = mid.map(v => v / l);
    B.tri(a, b, c, n, [0, 0], [1, 0], [1, 1], st); B.tri(a, c, d, n, [0, 0], [1, 1], [0, 1], st);
  }
  flatRoof(B, outer, [], y, s);
}

export function buildBuildings(world, scene, hiddenIds = new Set()) {
  const arch = world.arch;
  const chunks = new Map();
  const records = [];
  for (const b of world.b) {
    const [oFlat, hFlat, hdm, mhdm, roofCode, archIdx, nameIdx, id, obb, ov] = b;
    const outer = ring(oFlat);
    const holes = hFlat ? hFlat.map(ring) : [];
    const h = hdm / 10, mh = mhdm / 10;
    let cx = 0, cz = 0; for (const p of outer) { cx += p[0]; cz += p[1]; } cx /= outer.length; cz /= outer.length;
    records.push({ outer, holes, h, mh, id, name: nameIdx >= 0 ? world.names[nameIdx] : null, cx, cz });
    if (hiddenIds.has(id)) continue;
    const A = arch[archIdx];
    const k = hash(id);
    const wallHex = (ov && ov.wall) || A.wall[Math.floor(k * A.wall.length) % A.wall.length];
    const wall = jitter(hexToRgb(wallHex), hash(id + 'w'), 0.12);
    const trim = hexToRgb((ov && ov.trim) || A.trim);
    const roofRgb = jitter(hexToRgb((ov && ov.roofc) || A.roofc), hash(id + 'r'), 0.15);
    const win = (ov && ov.win) || A.win;
    const floor = (ov && ov.floor) || A.floor;
    const matCode = ARCH_MAT[A.name] ?? 0;
    const base = Math.min(A.base, h * 0.12);
    let eave = h;
    let rh = 0;
    if (obb) { rh = obb[5] / 10; eave = Math.max(mh + 2.6, h - rh); rh = h - eave; }
    const s = { wall, trim, roof: roofRgb, win: [floor, win[0], win[1], win[2] + 10 * matCode], info: [mh + base, eave, 0, 0] };
    const key = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    let B = chunks.get(key); if (!B) { B = new Builder(); chunks.set(key, B); }
    const y0 = mh;
    const seed = k * 10;
    wallsForRing(B, outer, y0, eave, s, seed);
    for (const hr of holes) wallsForRing(B, hr, y0, eave, s, seed);
    if (obb && rh > 0.3) {
      const o = [obb[0] / 10, obb[1] / 10, obb[2], obb[3] / 10, obb[4] / 10];
      pitchedRoof(B, o, eave, rh, roofCode, s, s);
      flatRoof(B, outer, holes, eave - 0.05, s);   // ceiling so gaps between footprint and roof never show sky
    } else if (roofCode === 4 && holes.length === 0 && outer.length <= 80) {
      // h is the eave here; the hipped roof sits on top
      if (!hipRingRoof(B, outer, h, s, s)) flatRoof(B, outer, holes, h - 0.45, s);
    } else if (roofCode === 3) {
      domeRoof(B, outer, h, s, A.name === 'concrete' ? 0.2 : 0.45);
    } else {
      flatRoof(B, outer, holes, h - (h > 6 ? 0.45 : 0.1), s);
    }
    if (mh > 0.5) flatRoof(B, outer, holes, mh, s); // underside of raised parts (bottom face points up but is rarely seen)
  }

  const mat = makeFacadeMaterial();
  const group = new THREE.Group(); group.name = 'buildings';
  for (const [key, B] of chunks) {
    if (!B.pos.length) continue;
    const mesh = new THREE.Mesh(B.geometry(), mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = 'bchunk:' + key;
    group.add(mesh);
  }
  scene.add(group);
  return { group, records, material: mat };
}

export function makeFacadeMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uNight = U.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aWall; attribute vec3 aTrim; attribute vec3 aRoof; attribute vec4 aWin; attribute vec4 aInfo;
        varying vec3 vWall; varying vec3 vTrim; varying vec3 vRoof; varying vec4 vWin; varying vec4 vInfo; varying vec2 vFac; varying vec3 vBN; varying vec3 vBW;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vWall = pow(aWall, vec3(2.2)); vTrim = pow(aTrim, vec3(2.2)); vRoof = pow(aRoof, vec3(2.2));
        vWin = aWin; vInfo = aInfo; vFac = uv; vBN = normal; vBW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform float uNight;
        varying vec3 vWall; varying vec3 vTrim; varying vec3 vRoof; varying vec4 vWin; varying vec4 vInfo; varying vec2 vFac; varying vec3 vBN; varying vec3 vBW;
        ${GLSL_NOISE}
        ${GLSL_SURFACE}
        ${GLSL_WEATHER}
        void facade(out vec3 alb, out float rough, out float metal, out vec3 emis) {
          emis = vec3(0.0); metal = 0.0; rough = 0.9;
          vec3 n = normalize(vBN);
          if (vInfo.w < -0.5 || n.y > 0.5 || n.y < -0.5) {
            alb = vRoof;
            float sp = nz(vBW.xz * 2.7);
            alb *= 0.9 + 0.14 * sp;
            if (vInfo.w < -1.5) { float r = fract(vFac.y * 4.5 + nz(vec2(floor(vFac.x * 3.0), floor(vFac.y * 4.5))) * 0.25); alb *= 0.84 + 0.16 * smoothstep(0.0, 0.2, r); rough = 0.78; }
            if (n.y < -0.5) alb = vTrim * 0.8;
            return;
          }
          float y = vFac.y, u = vFac.x;
          float fh = vWin.x, ww = vWin.y, sp = vWin.z;
          float matk = floor(vWin.w / 10.0 + 0.001), type = vWin.w - matk * 10.0;
          float base = vInfo.x, eave = vInfo.y, segL = vInfo.z, seed = vInfo.w;
          float pr;
          vec3 wall = surfacePattern(vWall, vec2(u + seed * 3.7, y), matk, seed, pr);
          // vertical gradient: a touch darker near the ground, warmer near the top
          wall *= mix(0.88, 1.04, smoothstep(0.0, max(eave, 4.0), y));
          alb = wall; rough = pr;
          vec3 trim; float tr; trim = surfacePattern(vTrim, vec2(u, y), 1.0, seed, tr);
          bool masonry = matk < 1.5;
          if (y < base) { alb = masonry ? trim * 0.9 : wall * 0.85; return; }
          if (masonry && y < base + 0.22) { alb = trim; return; }
          float corn = eave - y;
          if (type < 2.5 || type > 3.5) {
            if (corn < (masonry ? 0.95 : 0.35) && segL > 0.0) { alb = masonry ? trim : wall * 0.9; if (corn < 0.22) alb *= 0.82; if (corn > 0.6 && corn < 0.72) alb *= 0.7; return; }
          }
          if (type > 4.5 && type < 5.5) {
            if (masonry || matk > 1.5) { float pan = fract(u / 4.0); alb *= 0.95 + 0.05 * step(0.97, pan); }
            return;
          }
          if (segL < 1.2) return;
          float fy = y - base;
          float floorH = fh;
          float nf = floor((eave - base - 0.7) / floorH);
          float fl = floor(fy / floorH);
          float ly = fy - fl * floorH;
          bool storefront = type > 5.5 && fl < 0.5 && floorH > 0.0;
          if (fl >= nf && !storefront) return;
          float sill = max(0.85, floorH * 0.22), head = floorH * 0.84;
          float hw = ww * 0.5;
          float nb = floor(segL / sp);
          float off = (segL - nb * sp) * 0.5;
          float bu = u - off;
          float bi = floor(bu / sp);
          float lx = bu - bi * sp - sp * 0.5;
          bool inBay = bi >= 0.0 && bi < nb;
          bool glass = false, frame = false;
          float wid = hash12(vec2(bi, fl) + seed);
          if (storefront) {
            if (u > 0.4 && u < segL - 0.4 && fy > 0.35 && fy < 3.2) {
              glass = true;
              float m = fract(u / 2.2); if (m < 0.03 || fy < 0.45 || abs(fy - 2.5) < 0.05) { glass = false; frame = true; }
            }
            if (fy > 3.2 && fy < 3.7 && u > 0.2 && u < segL - 0.2) { alb = mix(vec3(0.06,0.07,0.08), trim, 0.2); return; }
          } else if (type > 2.5 && type < 3.5) {
            float slab = 0.55;
            if (ly > slab) { glass = true; float m = fract(u / max(sp * 0.5, 0.8)); if (m < 0.04) { glass = false; frame = true; } }
            else { alb = mix(wall, trim, 0.4); return; }
          } else if (type > 1.5 && type < 2.5) {
            if (ly > sill && ly < head && u > 0.6 && u < segL - 0.6) { glass = true; float m = fract(u / 1.6); if (m < 0.05) { glass = false; frame = true; } }
            else if (ly > sill - 0.12 && ly < head + 0.12 && u > 0.5 && u < segL - 0.5) frame = true;
          } else if (inBay) {
            float wtop = head;
            bool inside;
            if (type > 0.5 && type < 1.5) {
              float r = hw; float cy = wtop - r;
              inside = abs(lx) < hw && ly > sill && (ly < cy || length(vec2(lx, ly - cy)) < r);
              bool insideF = abs(lx) < hw + 0.14 && ly > sill - 0.1 && (ly < cy || length(vec2(lx, ly - cy)) < r + 0.16);
              if (!inside && insideF) frame = true;
            } else {
              float hh = type > 3.5 ? min(head, sill + 1.5) : head;
              inside = abs(lx) < hw && ly > sill && ly < hh;
              bool insideF = abs(lx) < hw + 0.12 && ly > sill - 0.12 && ly < hh + (masonry ? 0.32 : 0.12);
              if (!inside && insideF) frame = true;
              // muntin cross for sash windows
              if (inside && (abs(lx) < 0.03 || abs(ly - (sill + hh) * 0.5) < 0.03)) { inside = false; frame = true; }
            }
            glass = inside;
          }
          if (frame) { alb = masonry ? trim : (type > 3.5 ? vec3(0.92, 0.91, 0.88) : vec3(0.18, 0.19, 0.2)); rough = 0.6; return; }
          if (glass) {
            float shade = wid;
            alb = vec3(0.035, 0.045, 0.05) * (0.7 + 0.6 * shade);
            // blinds drawn part way on some windows
            float blind = hash12(vec2(bi * 3.1, fl * 1.7) + seed * 5.0);
            if (blind > 0.62) { float bl = head - (head - sill) * (blind - 0.62) * 2.2; if (ly > bl && !storefront) alb = vec3(0.42, 0.38, 0.32) * 0.6; }
            rough = 0.04; metal = 0.6;
            float lit = step(1.0 - uNight * 0.55, hash12(vec2(bi * 1.3 + 4.0, fl * 2.9) + seed * 9.0));
            emis = vec3(1.0, 0.72, 0.42) * lit * (0.9 + 0.8 * wid) * uNight * 1.6;
            if (storefront) emis = vec3(1.0, 0.85, 0.65) * uNight * 2.0;
          }
        }`)
      .replace('#include <map_fragment>', `
        vec3 fAlb; float fRough; float fMetal; vec3 fEmis;
        facade(fAlb, fRough, fMetal, fEmis);
        if (abs(normalize(vBN).y) < 0.5) fAlb *= mix(0.7, 1.0, smoothstep(0.0, 1.8, vBW.y)); // contact shading at the wall base
        fAlb = weatherSurface(fAlb, fRough, vBW.xz, normalize(vBN).y, 1.0);
        diffuseColor.rgb = fAlb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += fEmis;');
  });
  return mat;
}
