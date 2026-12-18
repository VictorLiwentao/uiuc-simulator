// The interior kit: everything an interior module builds with (see index.js for how interiors are entered).
//
// LOCAL FRAME. Metres. The origin is the middle of the main entrance doorway at floor level. +z runs INTO the building
// (straight ahead as you walk in), y is up, and +x is on your LEFT as you walk in (three.js is right-handed):
//
//            far wall (z = depth)
//        +---------------------------+
//   +x   |                           |   -x
//  left  |          rooms            |  right
//        |                           |
//        +-----------[door]----------+   z = 0 (the entrance wall's inner face)
//                      ^ you walk in along +z
//
// Everything static is bucketed by material and merged at the end (a few draw calls for a whole interior), and every
// material takes vertex colours, so tint freely (`color`) without creating new materials. Floors, walls and furniture
// get photo textures (data/itex) with UVs in metres, continuous across neighbouring pieces.
//
// Collision is 2.5-D: every solid is a footprint with a bottom and a top (y0..y1), so a balcony rail upstairs does not
// block the hall below. Walkable heights come from floor zones and ramps (stairs): the player stands on the highest
// floor at or a little above their feet, so stairs climb and a mezzanine sits over the hall. Ceilings stop the camera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Collision } from '../collision.js';
import { loadImage } from '../net.js';

// ---------------------------------------------------------------------------------------------- photo textures
// key -> metres per tile (as packed by tools/pack_textures.py ... interior)
export const TEXM = { woodfloor: 1.6, carpet: 1.2, terrazzo: 1.5, terrazzo2: 1.2, checker: 1.2, tile: 1.2, marble: 2.0, ceiling: 2.4, plaster: 2.5, fabric: 0.6, wood: 1.0, leather: 0.5 };
const TEX = {};
let texPromise = null;
export function loadInteriorTextures(renderer) {
  if (texPromise) return texPromise;
  const base = window.__ITEX || './data/itex/';
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const one = (url, srgb) => loadImage(base + url).then((im) => {
    const t = new THREE.Texture(im); t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.userData.shared = true; return t;
  }, () => null);
  texPromise = Promise.all(Object.keys(TEXM).map(async (k) => { TEX[k] = { c: await one(k + '_c.jpg', true), n: await one(k + '_n.jpg', false) }; }));
  return texPromise;
}

// ---------------------------------------------------------------------------------------------- materials
// A material spec is a string (a preset below) or an object { tex, color, rough, metal, ns, glow, clear, side }.
//   tex: a TEXM key (photo texture), or none for a plain material
//   glow: emissive (unlit, HDR: colours above 1 bloom); clear: transparent glass (opacity)
export const PRESETS = {
  // floors
  oak: { tex: 'woodfloor', rough: 0.85, ns: 0.6 },
  carpet: { tex: 'carpet', rough: 1, ns: 0.8, color: '#7d8590' },
  terrazzo: { tex: 'terrazzo', rough: 0.45, ns: 0.4 },
  terrazzo2: { tex: 'terrazzo2', rough: 0.5, ns: 0.4 },
  checker: { tex: 'checker', rough: 0.5, ns: 0.5 },
  tile: { tex: 'tile', rough: 0.5, ns: 0.6 },
  marble: { tex: 'marble', rough: 0.3, ns: 0.3 },
  concrete: { rough: 0.55, color: '#a9a69f' },          // polished concrete
  // walls and ceilings
  plaster: { tex: 'plaster', rough: 0.9, ns: 0.5 },      // painted wall (tint with color)
  paint: { rough: 0.85 },
  ceiling: { tex: 'ceiling', rough: 0.95, ns: 0.6 },
  brick: { rough: 0.9, color: '#9a5a43' },
  // furniture and fittings
  wood: { tex: 'wood', rough: 0.6, ns: 0.4 },
  fabric: { tex: 'fabric', rough: 1, ns: 0.8 },
  leather: { tex: 'leather', rough: 0.55, ns: 0.6 },
  plastic: { rough: 0.45 },
  matte: { rough: 0.8 },
  metal: { rough: 0.35, metal: 0.9 },
  chrome: { rough: 0.12, metal: 1 },
  steel: { rough: 0.45, metal: 0.75, color: '#9aa0a6' },
  glass: { clear: 0.22, rough: 0.05, color: '#cfe3ea' },
  window: { glow: true, window: true },                  // daylight (or night) seen through a window
  glow: { glow: true },                                  // light panels, neon, screens (vertex colour = radiance)
};
const RT = 0.5;

function texMaterial(spec) {
  const t = TEX[spec.tex];
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: spec.rough ?? 1, metalness: spec.metal ?? 0, vertexColors: true });
  if (t && t.c) m.map = t.c;
  if (t && t.n) {
    m.normalMap = t.n; m.roughnessMap = t.n; const ns = spec.ns ?? 0.6; m.normalScale.set(ns, ns);
    // packed: R, G = normal x, y (z rebuilt); B = roughness. The chunks are expanded here (onBeforeCompile sees the
    // #include lines, not their text).
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
          'vec2 nXY = texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0; vec3 mapN = vec3( nXY, sqrt( max( 0.0, 1.0 - dot( nXY, nXY ) ) ) );'))
        .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace('roughnessFactor *= texelRoughness.g;', 'roughnessFactor *= texelRoughness.b;'));
    };
    m.customProgramCacheKey = () => 'itex-packed';
  }
  return m;
}

// ---------------------------------------------------------------------------------------------- geometry helpers
// Builders write straight into per-material buckets: position, normal, uv (metres / tile), color.
class Bucket {
  constructor(spec, mat) { this.spec = spec; this.mat = mat; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3();
const col = (c) => c instanceof THREE.Color ? c : new THREE.Color(c ?? '#ffffff');

export class InteriorKit {
  constructor(opts = {}) {
    this.quality = opts.quality || { key: 'high' };
    this.root = new THREE.Group(); this.root.name = 'interior';
    this.buckets = new Map();
    this.mats = new Map();
    this.solids = [];          // [{ ring, y0, y1 }]
    this.floors = [];          // [{ ring, y }]
    this.ramps = [];           // [{ x0, z0, x1, z1, axis: 'x'|'z', y0, y1 }]  (y0 at the low end of the axis)
    this.ceilings = [];        // [{ ring, y }]
    this.lights = [];
    this.spots = [];           // interactables: { id, x, z, r, y?, label, onInteract }
    this.exits = [];           // { x, z, r, door? }
    this.npcs = [];
    this.updaters = [];
    this.textMeshes = [];
    this.bounds = new THREE.Box3();
    this.ambient = { sky: '#fff6ea', ground: '#6b5d4c', k: 0.55, env: 0.55 };
    this.windowTint = 1;
  }

  // ---- materials
  material(spec) {
    if (typeof spec === 'string') spec = { ...PRESETS[spec] };
    else if (spec && spec.preset) spec = { ...PRESETS[spec.preset], ...spec };
    spec = spec || {};
    const key = JSON.stringify({ tex: spec.tex, rough: spec.rough, metal: spec.metal, ns: spec.ns, glow: !!spec.glow, clear: spec.clear, window: !!spec.window, side: spec.side, map: spec.map ? spec.map.uuid : null, ns2: !!spec.noShadow });
    let b = this.buckets.get(key);
    if (b) return b;
    let m;
    if (spec.glow) m = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, map: spec.map || null, toneMapped: true });
    else if (spec.clear !== undefined) m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: spec.rough ?? 0.05, metalness: 0, transparent: true, opacity: spec.clear, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
    else if (spec.tex) m = texMaterial(spec);
    else m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: spec.rough ?? 0.8, metalness: spec.metal ?? 0, map: spec.map || null });
    if (spec.side === 'double') m.side = THREE.DoubleSide;
    if (spec.window) m.userData.window = true;
    b = new Bucket(spec, m);
    this.buckets.set(key, b);
    return b;
  }
  _spec(m) { return typeof m === 'string' ? { ...PRESETS[m] } : m && m.preset ? { ...PRESETS[m.preset], ...m } : (m || {}); }
  _tileM(spec) { return spec.tex ? (spec.tile || TEXM[spec.tex] || 1) : (spec.tile || 1); }
  _color(spec, c) { return col(c ?? spec.color ?? '#ffffff'); }

  // a quad a-b-c-d (counter-clockwise seen from the front), uv from two in-plane axes in metres
  quad(m, a, b, c, d, color, uvAxes = null) {
    const spec = this._spec(m), B = this.material(m), tm = this._tileM(spec), C = this._color(spec, color);
    const base = B.count;
    _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _n.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const N = new THREE.Vector3().crossVectors(_v, _n).normalize();
    // uv axes: pick the two world axes most in-plane
    const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
    const uv = uvAxes || (ay >= ax && ay >= az ? (p) => [p[0], p[2]] : ax >= az ? (p) => [p[2] * Math.sign(N.x || 1), p[1]] : (p) => [-p[0] * Math.sign(N.z || 1), p[1]]);
    for (const p of [a, b, c, d]) {
      B.p.push(p[0], p[1], p[2]); B.n.push(N.x, N.y, N.z);
      const [u, v] = uv(p); B.u.push(u / tm, v / tm); B.c.push(C.r, C.g, C.b);
      this.bounds.expandByPoint(_v.set(p[0], p[1], p[2]));
    }
    B.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // An axis-aligned box from (x0,y0,z0) to (x1,y1,z1). o: { color, ry (rotation about the box centre), skip: 'tb...'
  // faces to leave out (t top, b bottom, n +z, s -z, e -x, w +x), collide: [y0, y1] or true }
  box(m, x0, y0, z0, x1, y1, z1, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = o.ry || 0, c = Math.cos(ry), s = Math.sin(ry);
    const T = ry ? (x, y, z) => [cx + (x - cx) * c + (z - cz) * s, y, cz - (x - cx) * s + (z - cz) * c] : (x, y, z) => [x, y, z];
    const sk = o.skip || '';
    const P = (x, y, z) => T(x, y, z);
    // box-local uv so the texture runs with the box
    const U = {
      t: (p) => [p[0], p[2]], b: (p) => [p[0], p[2]],
      n: (p) => [p[0], p[1]], s: (p) => [-p[0], p[1]], e: (p) => [p[2], p[1]], w: (p) => [-p[2], p[1]],
    };
    const uvl = (f) => { const fn = U[f]; return ry ? (p) => { const lx = cx + (p[0] - cx) * c - (p[2] - cz) * s, lz = cz + (p[0] - cx) * s + (p[2] - cz) * c; return fn([lx, p[1], lz]); } : fn; };
    if (!sk.includes('t')) this.quad(m, P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), o.color, uvl('t'));
    if (!sk.includes('b')) this.quad(m, P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), o.color, uvl('b'));
    if (!sk.includes('n')) this.quad(m, P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), P(x0, y0, z1), o.color, uvl('n'));
    if (!sk.includes('s')) this.quad(m, P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), o.color, uvl('s'));
    if (!sk.includes('w')) this.quad(m, P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), o.color, uvl('w'));
    if (!sk.includes('e')) this.quad(m, P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0), o.color, uvl('e'));
    if (o.collide) {
      const [a, b] = o.collide === true ? [y0, y1] : o.collide;
      this.solid([P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)].map(p => [p[0], p[2]]), a, b);
    }
  }
  // A box given by centre, size and rotation (handy for furniture)
  boxC(m, x, y, z, w, h, d, o = {}) { this.box(m, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o); }

  // Any three.js geometry (cylinders, spheres, lathes...) placed at (x, y, z) with rotation ry; uv scaled to metres.
  geo(m, g, x = 0, y = 0, z = 0, o = {}) {
    const spec = this._spec(m), B = this.material(m), tm = this._tileM(spec), C = this._color(spec, o.color);
    g = g.index ? g.toNonIndexed() : g;
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
    if (o.scale) g.scale(...(Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale]));
    g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, base = B.count;
    const uvk = o.uvScale ?? 1;
    for (let i = 0; i < P.count; i++) {
      B.p.push(P.getX(i), P.getY(i), P.getZ(i)); B.n.push(N.getX(i), N.getY(i), N.getZ(i));
      if (UV) B.u.push(UV.getX(i) * uvk / tm, UV.getY(i) * uvk / tm); else B.u.push(P.getX(i) / tm, P.getY(i) / tm);
      B.c.push(C.r, C.g, C.b); B.i.push(base + i);
      this.bounds.expandByPoint(_v.set(P.getX(i), P.getY(i), P.getZ(i)));
    }
    g.dispose();
  }
  cyl(m, x, y, z, r0, r1, h, o = {}) { this.geo(m, new THREE.CylinderGeometry(r0, r1, h, o.seg || 16, 1, !!o.open), x, y + h / 2, z, { ...o, uvScale: 2 * Math.PI * Math.max(r0, r1) }); if (o.collide) this.solidCircle(x, z, Math.max(r0, r1), ...(o.collide === true ? [y, y + h] : o.collide)); }

  // ---- architecture
  // A floor slab (walkable) over a rectangle or ring at height y; thick > 0 draws its edge and underside too.
  floor(m, x0, z0, x1, z1, y = 0, o = {}) {
    const t = o.thick || 0;
    if (t > 0) this.box(m, x0, y - t, z0, x1, y, z1, { color: o.color, skip: o.skip });
    else this.quad(m, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], o.color);
    if (o.walk !== false) this.floorZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y);
    // an upper floor is also the ceiling of whatever is under it (stops the camera there)
    if (y > 0.5 && o.ceilBelow !== false) this.ceilings.push({ ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y: y - Math.max(t, 0.05) });
    if (o.under) this.quad(o.under, [x0, y - t - 0.001, z0], [x1, y - t - 0.001, z0], [x1, y - t - 0.001, z1], [x0, y - t - 0.001, z1], o.underColor);
  }
  ceiling(m, x0, z0, x1, z1, y, o = {}) {
    this.quad({ ...this._spec(m), noShadow: true }, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o.color);   // lets the overhead key light in
    if (o.stop !== false) this.ceilings.push({ ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y });
  }
  // A straight wall from (x0, z0) to (x1, z0 / z1), from y0 to y1, thick. openings: [{ at (metres along from the start),
  // w, y0 = 0, y1 = 2.2 }]: doors (y0 = 0) let you through, windows (y0 > 0) stay solid. o.window: material for glass
  // in window openings. Faces: both sides, with mB for the back if given. Collision unless o.collide === false.
  wall(m, x0, z0, x1, z1, y0, y1, o = {}) {
    const t = o.thick ?? 0.2, L = Math.hypot(x1 - x0, z1 - z0); if (L < 1e-3) return;
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;            // n: the left side walking a -> b
    const ops = (o.openings || []).map(p => ({ a: p.at, b: p.at + p.w, y0: p.y0 ?? y0, y1: p.y1 ?? y0 + 2.2, glass: p.glass })).sort((p, q) => p.a - q.a);
    const seg = (a, b, ya, yb) => {
      if (b - a < 1e-3 || yb - ya < 1e-3) return;
      const cx = x0 + ux * (a + b) / 2, cz = z0 + uz * (a + b) / 2;                  // box x along the wall
      this.box(m, cx - (b - a) / 2, ya, cz - t / 2, cx + (b - a) / 2, yb, cz + t / 2, { color: o.color, ry: Math.atan2(-uz, ux) });
    };
    let u = 0;
    for (const p of ops) {
      seg(u, p.a, y0, y1);                                                         // solid run before it
      seg(p.a, p.b, y0, p.y0); seg(p.a, p.b, p.y1, y1);                            // sill and lintel
      if (p.y0 > y0 + 0.05 && (p.glass ?? o.window)) {                                  // glazing in a window
        const g = p.glass ?? o.window, mx = (p.a + p.b) / 2;
        this.box(g, x0 + ux * mx - (p.b - p.a) / 2, p.y0, z0 + uz * mx - 0.01, x0 + ux * mx + (p.b - p.a) / 2, p.y1, z0 + uz * mx + 0.01, { ry: Math.atan2(-uz, ux) });
      }
      u = p.b;
    }
    seg(u, L, y0, y1);
    if (o.collide !== false) {
      // solid between door openings (windows stay solid); collider at least 0.3 m thick so the camera can't slip through
      const ct = Math.max(t, 0.3) / 2;
      let a = 0;
      const runs = [];
      for (const p of ops) if (p.y0 < y0 + 0.3) { runs.push([a, p.a]); a = p.b; }   // a door: from this wall's floor
      runs.push([a, L]);
      for (const [ra, rb] of runs) if (rb - ra > 0.01) {
        const A = [x0 + ux * ra, z0 + uz * ra], Bp = [x0 + ux * rb, z0 + uz * rb];
        this.solid([[A[0] + nx * ct, A[1] + nz * ct], [Bp[0] + nx * ct, Bp[1] + nz * ct], [Bp[0] - nx * ct, Bp[1] - nz * ct], [A[0] - nx * ct, A[1] - nz * ct]], y0, y1);
      }
      for (const p of ops) if (p.y0 < 0.3 && p.y1 < y1 - 0.3) {   // lintel over a doorway still stops the camera
        const A = [x0 + ux * p.a, z0 + uz * p.a], Bp = [x0 + ux * p.b, z0 + uz * p.b];
        this.solid([[A[0] + nx * ct, A[1] + nz * ct], [Bp[0] + nx * ct, Bp[1] + nz * ct], [Bp[0] - nx * ct, Bp[1] - nz * ct], [A[0] - nx * ct, A[1] - nz * ct]], p.y1, y1, true);
      }
    }
  }
  // A rectangular room: floor, ceiling and four walls (inner faces), with openings per side.
  // o: { floor, ceil, walls (materials), h, y (floor level), doors: { s: [{at, w, h}], n, e, w }, windows: same,
  //      wallColor, floorColor, ceilColor, thick, noCeil, noWalls: 'nsew' sides to leave open }
  // Sides: s is z = z0 (the entrance side), n is z = z1, w is x = x1 (left when walking in... +x), e is x = x0.
  room(x0, z0, x1, z1, o = {}) {
    const y = o.y || 0, h = o.h || 3.2, t = o.thick ?? 0.2;
    if (o.floor) this.floor(o.floor, x0, z0, x1, z1, y, { color: o.floorColor, thick: o.slab || 0 });
    if (o.ceil && !o.noCeil) this.ceiling(o.ceil, x0, z0, x1, z1, y + h, { color: o.ceilColor });
    const W = o.walls || 'plaster', open = o.noWalls || '';
    const side = (k, ax, az, bx, bz) => {
      if (open.includes(k)) return;
      const len = Math.hypot(bx - ax, bz - az);
      const ops = [...((o.doors && o.doors[k]) || []).map(d => ({ at: d.at ?? (len - (d.w || 1.2)) / 2, w: d.w || 1.2, y0: y, y1: y + (d.h || 2.3) })),
        ...((o.windows && o.windows[k]) || []).map(d => ({ at: d.at, w: d.w, y0: y + (d.y0 ?? 0.9), y1: y + (d.y1 ?? 2.3), glass: d.glass }))];   // heights above this room's floor
      this.wall(W, ax, az, bx, bz, y, y + h, { thick: t, openings: ops, color: o.wallColor, window: o.window || 'window' });
    };
    // walls sit outside the room rectangle so the floor area is clear
    side('s', x1 + t / 2, z0 - t / 2, x0 - t / 2, z0 - t / 2);
    side('n', x0 - t / 2, z1 + t / 2, x1 + t / 2, z1 + t / 2);
    side('w', x1 + t / 2, z1 + t / 2, x1 + t / 2, z0 - t / 2);
    side('e', x0 - t / 2, z0 - t / 2, x0 - t / 2, z1 + t / 2);
  }
  // Stairs (a walkable ramp in collision) from the low end to the high end along +x/-x/+z/-z ('+z' means you climb
  // walking along +z). Rect x0..x1, z0..z1; climbs from y0 to y1 in steps of ~0.17 m. o: { mat, side (stringers), rail }
  stairs(x0, z0, x1, z1, y0, y1, dir = '+z', o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const m = o.mat || 'terrazzo', n = Math.max(2, Math.round((y1 - y0) / 0.17)), alongZ = dir.includes('z'), neg = dir[0] === '-';
    const len = alongZ ? z1 - z0 : x1 - x0;
    for (let i = 0; i < n; i++) {
      const a = len * i / n, b = len * (i + 1) / n, top = y0 + (y1 - y0) * (i + 1) / n;
      const lo = neg ? len - b : a, hi = neg ? len - a : b, yb = o.under ? Math.max(y0, top - o.under) : y0;   // under: a stair slab, not a solid wedge (room beneath)
      if (alongZ) this.box(m, x0, yb, z0 + lo, x1, top, z0 + hi, { color: o.color });
      else this.box(m, x0 + lo, yb, z0, x0 + hi, top, z1, { color: o.color });
    }
    this.ramps.push({ x0, z0, x1, z1, axis: alongZ ? 'z' : 'x', neg, y0, y1 });
    if (o.rail !== false) {
      const rm = o.railMat || 'steel';
      const rails = alongZ ? [[x0 + 0.05, z0, x0 + 0.05, z1], [x1 - 0.05, z0, x1 - 0.05, z1]] : [[x0, z0 + 0.05, x1, z0 + 0.05], [x0, z1 - 0.05, x1, z1 - 0.05]];
      for (const [ax, az, bx, bz] of (o.rail === 'left' ? rails.slice(0, 1) : o.rail === 'right' ? rails.slice(1) : rails)) {
        const ya = neg ? y1 : y0, yb = neg ? y0 : y1;
        const A = [ax, ya + 0.9, az], B = [bx, yb + 0.9, bz];
        this.tube(rm, A, B, 0.025);
        for (let k = 0; k <= 4; k++) { const f = k / 4; const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, py = ya + (yb - ya) * f; this.tube(rm, [px, py, pz], [px, py + 0.9, pz], 0.015); }
      }
    }
  }
  // a cylinder between two points (rails, legs, pipes)
  tube(m, a, b, r = 0.02, seg = 8, o = {}) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.geo(m, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, o);
  }
  // A railing (balcony edge, stair well) from a to b at floor height y: posts, top rail, glass or bar infill; solid.
  railing(x0, z0, x1, z1, y = 0, o = {}) {
    const h = o.h || 1.05, m = o.mat || 'steel', L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; this.tube(m, [x, y, z], [x, y + h, z], 0.025); }
    this.tube(m, [x0, y + h, z0], [x1, y + h, z1], 0.03);
    if (o.glass !== false) {
      const ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      this.quad('glass', [x0, y + 0.08, z0], [x1, y + 0.08, z1], [x1, y + h - 0.06, z1], [x0, y + h - 0.06, z0]);
      void ux; void uz;
    } else for (let i = 0; i <= n * 8; i++) { const f = i / (n * 8), x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; this.tube(m, [x, y + 0.08, z], [x, y + h, z], 0.008, 5); }
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz * 0.15, nz = ux * 0.15;
    this.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y - 0.3, y + h);   // you cannot walk off a balcony
  }

  // The way in (and out): a door frame in the entrance wall's opening at z = 0 (x - w/2 .. x + w/2; leave that gap in
  // your wall), daylight beyond it, a mat, and the exit: walking out through it takes you back outside.
  entrance(o = {}) {
    const w = o.w ?? 1.8, h = o.h ?? 2.4, x = o.x ?? 0, fr = o.frame || 'metal', fc = o.frameColor || '#2b2d30', t = o.thick ?? 0.25;
    this.box(fr, x - w / 2 - 0.08, 0, -t, x - w / 2, h + 0.1, 0.03, { color: fc });
    this.box(fr, x + w / 2, 0, -t, x + w / 2 + 0.08, h + 0.1, 0.03, { color: fc });
    this.box(fr, x - w / 2 - 0.08, h, -t, x + w / 2 + 0.08, h + 0.12, 0.03, { color: fc });
    // the open doors, swung back against the reveals
    for (const sd of [-1, 1]) this.box(o.door || 'glass', x + sd * (w / 2 - 0.03) - 0.02, 0.02, -t - 0.55, x + sd * (w / 2 - 0.03) + 0.02, h - 0.04, -t - 0.02, {});
    // what's outside: bright sky-lit street (a glowing plane; its colour follows the time of day)
    this.quad('window', [x - w / 2 - 0.2, 0, -t - 0.6], [x + w / 2 + 0.2, 0, -t - 0.6], [x + w / 2 + 0.2, h + 0.2, -t - 0.6], [x - w / 2 - 0.2, h + 0.2, -t - 0.6]);
    this.box('concrete', x - w / 2 - 0.2, -0.05, -t - 0.6, x + w / 2 + 0.2, 0, 0, { color: '#8d8a84' });
    this.box('matte', x - w / 2 + 0.05, 0, 0.02, x + w / 2 - 0.05, 0.012, 1.1, { color: o.mat || '#2a2b2e' });
    this.floorZone([[x - w / 2, -t - 0.6], [x + w / 2, -t - 0.6], [x + w / 2, 0.1], [x - w / 2, 0.1]], 0);
    this.solidBox(x - w / 2 - 0.5, -t - 1.2, x + w / 2 + 0.5, -t - 0.45, 0, 3);
    this.exit(x, -t * 0.5 - 0.1, { r: o.r ?? Math.max(0.9, w * 0.5) });
  }

  // ---- collision and walkable heights (local coordinates; rings are [[x, z], ...])
  solid(ring, y0 = 0, y1 = 3, camOnly = false) { this.solids.push({ ring, y0, y1, camOnly }); }
  solidBox(x0, z0, x1, z1, y0 = 0, y1 = 3) { this.solid([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1); }
  solidCircle(x, z, r, y0 = 0, y1 = 3) { const ring = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ring.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); } this.solid(ring, y0, y1); }
  floorZone(ring, y) { this.floors.push({ ring, y }); }
  ceilZone(ring, y) { this.ceilings.push({ ring, y }); }

  // ---- light
  // A point light (no shadows; keep it to a handful per interior). Emissive fixtures are separate (lightPanel etc.).
  light(x, y, z, o = {}) { this.lights.push({ x, y, z, color: o.color || '#fff1dc', k: o.k ?? 6, dist: o.dist ?? 12 }); }
  // A glowing ceiling panel (2x2 troffer, a strip, a disc): unlit HDR colour so bloom catches it
  lightPanel(x, y, z, w = 0.6, d = 0.6, o = {}) {
    const k = o.k ?? 3.2, c = new THREE.Color(o.color || '#fff6ea').multiplyScalar(k);
    this.box('glow', x - w / 2, y - 0.02, z - d / 2, x + w / 2, y, z + d / 2, { color: c, skip: 't' });
    this.box('steel', x - w / 2 - 0.03, y - 0.025, z - d / 2 - 0.03, x + w / 2 + 0.03, y - 0.005, z + d / 2 + 0.03, { skip: 'tb', color: '#d8d8d8' });
  }
  // A pendant lamp: cord, shade and a glowing bulb (o.shade colour)
  pendant(x, y, z, o = {}) {
    const drop = o.drop ?? 0.8, r = o.r ?? 0.22;
    this.tube('metal', [x, y, z], [x, y - drop, z], 0.006, 4);
    this.geo(o.shadeMat || 'metal', new THREE.CylinderGeometry(r * 0.25, r, r * 0.8, 20, 1, true), x, y - drop - r * 0.4, z, { color: o.shade || '#222326' });
    this.geo('glow', new THREE.SphereGeometry(r * 0.32, 12, 8), x, y - drop - r * 0.7, z, { color: new THREE.Color(o.bulb || '#ffd9a0').multiplyScalar(o.k ?? 4) });
  }

  // ---- text and screens
  // A flat sign facing +z (rotate with ry): text drawn on a canvas. o: { w, h, bg, fg, font, weight, align, glow, ry,
  // lines (array of strings instead of text), pad }
  text(str, x, y, z, o = {}) {
    const w = o.w || 1.2, h = o.h || 0.3, px = o.px || 256;
    const cw = Math.max(64, Math.round(px * w / h)), ch = px;
    const cv = document.createElement('canvas'); cv.width = Math.min(2048, cw); cv.height = ch;
    const g = cv.getContext('2d');
    if (o.bg !== null) { g.fillStyle = o.bg || '#13294b'; g.fillRect(0, 0, cv.width, ch); }
    g.fillStyle = o.fg || '#ffffff'; g.textBaseline = 'middle';
    const lines = o.lines || [str];
    const fs = (o.size || (0.7 / lines.length)) * ch;
    g.font = `${o.weight || 700} ${fs}px ${o.font || 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif'}`;
    g.textAlign = o.align || 'center';
    const tx = o.align === 'left' ? (o.pad ?? 0.06) * cv.width : o.align === 'right' ? cv.width * (1 - (o.pad ?? 0.06)) : cv.width / 2;
    lines.forEach((ln, i) => {
      let s = fs; g.font = `${o.weight || 700} ${s}px ${o.font || 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif'}`;
      while (g.measureText(ln).width > cv.width * 0.92 && s > 8) { s *= 0.92; g.font = `${o.weight || 700} ${s}px ${o.font || 'system-ui, sans-serif'}`; }
      g.fillText(ln, tx, ch * (i + 0.5) / lines.length);
    });
    if (o.draw) o.draw(g, cv.width, ch);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = o.glow ? new THREE.MeshBasicMaterial({ map: tex, transparent: o.bg === null, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow === true ? 1.6 : o.glow) })
      : new THREE.MeshStandardMaterial({ map: tex, transparent: o.bg === null, roughness: 0.6 });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    me.position.set(x, y, z); me.rotation.y = o.ry || 0; me.name = 'text:' + (str || lines[0]);
    this.root.add(me); this.textMeshes.push(me);
    return me;
  }
  // A screen (monitor, TV, projector) showing one of the stock contents: 'code', 'terminal', 'slides', 'web',
  // 'menu', 'scores', 'blank'. Unlit, bright.
  screen(kind, x, y, z, w, h, o = {}) {
    const t = screenTexture(kind, o.seed || 0, o.title);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, 1, 1).multiplyScalar(o.k ?? 1.3) }));
    me.position.set(x, y, z); me.rotation.y = o.ry || 0; me.name = 'screen:' + kind;
    this.root.add(me); this.textMeshes.push(me);
    return me;
  }

  // ---- people and things to do
  // A person: pose 'stand' | 'sit' (on a chair seat at y 0.45) | 'type' (seated at a desk) | 'walk' (along path, a
  // list of [x, z] points, looping) | 'lean' | 'serve' (behind a counter). seed picks the look. o.say: lines shown
  // when the player is near. Characters are built by the manager (see index.js) when the interior opens.
  npc(x, z, o = {}) { this.npcs.push({ x, z, y: o.y || 0, ry: o.ry || 0, pose: o.pose || 'stand', seed: o.seed ?? (this.npcs.length * 7919 + 13), path: o.path, speed: o.speed || 1.1, say: o.say, name: o.name, look: o.look }); }
  // Something to interact with (E): label shown in the prompt; onInteract(game, spot) runs. Missions hook here too
  // (see index.js: interiors.on('spot:<id>', fn)). y: floor height it is on.
  spot(id, x, z, label, onInteract, o = {}) { const s = { id, x, z, r: o.r ?? 1.6, y: o.y || 0, label, onInteract, hidden: !!o.hidden }; this.spots.push(s); return s; }
  // Where walking out takes you back outside (default: the entrance at the origin). door: which world door (index).
  // o.label: the prompt (default "Leave <name>"); o.auto false: only with E (a ladder), not by walking into it
  exit(x, z, o = {}) { this.exits.push({ x, z, r: o.r ?? 0.9, door: o.door ?? 0, y: o.y || 0, label: o.label, auto: o.auto }); }
  // Per-frame animation hook: fn(dt, t, game)
  onUpdate(fn) { this.updaters.push(fn); }

  // ---- furniture library (all on the floor at y unless noted; ry turns about the piece's centre)
  table(x, z, w = 1.2, d = 0.75, o = {}) {
    const y = o.y || 0, h = o.h ?? 0.74, top = o.top || 'wood', leg = o.leg || 'metal', ry = o.ry || 0;
    this.boxC(top, x, y + h - 0.035, z, w, 0.035, d, { ry, color: o.topColor });
    const c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    if (o.pedestal) { this.cyl(leg, x, y, z, 0.05, 0.05, h - 0.035, { color: o.legColor }); this.cyl(leg, x, y, z, 0.25, 0.28, 0.03, { color: o.legColor }); }
    else for (const [lx, lz] of [[-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [w / 2 - 0.06, d / 2 - 0.06], [-w / 2 + 0.06, d / 2 - 0.06]]) { const [px, pz] = L(lx, lz); this.boxC(leg, px, y, pz, 0.04, h - 0.035, 0.04, { ry, color: o.legColor }); }
    if (o.collide !== false) { const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)); this.solid(p, y, y + h); }
  }
  roundTable(x, z, r = 0.45, o = {}) {
    const y = o.y || 0, h = o.h ?? 0.74;
    this.cyl(o.top || 'wood', x, y + h - 0.035, z, r, r, 0.035, { color: o.topColor, seg: 24 });
    this.cyl(o.leg || 'metal', x, y, z, 0.04, 0.04, h - 0.035, { color: o.legColor });
    this.cyl(o.leg || 'metal', x, y, z, 0.22, 0.24, 0.025, { color: o.legColor });
    if (o.collide !== false) this.solidCircle(x, z, r, y, y + h);
  }
  // a chair facing ry (0: the sitter faces +z)
  chair(x, z, ry = 0, o = {}) {
    const y = o.y || 0, m = o.mat || 'plastic', c = o.color || '#3a3f47', leg = o.leg || 'metal';
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.boxC(m, x, y + 0.43, z, 0.44, 0.05, 0.42, { ry, color: c });
    const [bx, bz] = L(0, -0.2); this.boxC(m, bx, y + 0.48, bz, 0.42, 0.42, 0.04, { ry, color: c });
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [0.19, 0.18], [-0.19, 0.18]]) { const [px, pz] = L(lx, lz); this.boxC(leg, px, y, pz, 0.025, 0.43, 0.025, { ry, color: o.legColor }); }
    if (o.collide) this.solidCircle(x, z, 0.26, y, y + 0.9);
  }
  stool(x, z, o = {}) {
    const y = o.y || 0, h = o.h ?? 0.72;
    this.cyl(o.mat || 'leather', x, y + h - 0.06, z, 0.18, 0.17, 0.06, { color: o.color || '#2a2a2c', seg: 16 });
    this.cyl('metal', x, y, z, 0.025, 0.025, h - 0.06, { color: '#555' });
    this.cyl('metal', x, y + 0.28, z, 0.16, 0.16, 0.015, { color: '#555', open: true });
    this.cyl('metal', x, y, z, 0.2, 0.22, 0.02, { color: '#444' });
  }
  // a sofa / bench seat, w wide, facing ry
  sofa(x, z, w = 1.8, ry = 0, o = {}) {
    const y = o.y || 0, m = o.mat || 'fabric', c = o.color || '#5b6470', d = o.d ?? 0.85;
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.boxC(m, x, y + 0.1, z, w, 0.32, d, { ry, color: c });
    const [bx, bz] = L(0, -d / 2 + 0.1); this.boxC(m, bx, y + 0.42, bz, w, 0.4, 0.2, { ry, color: c });
    for (const sd of [-1, 1]) { const [ax, az] = L(sd * (w / 2 - 0.09), 0); this.boxC(m, ax, y + 0.42, az, 0.18, 0.22, d, { ry, color: c }); }
    this.boxC('matte', x, y, z, w - 0.1, 0.1, d - 0.1, { ry, color: '#1d1d1f' });
    if (o.collide !== false) { const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)); this.solid(p, y, y + 0.8); }
  }
  // a booth (bench with a high back) facing ry
  booth(x, z, w = 1.4, ry = 0, o = {}) {
    const y = o.y || 0, m = o.mat || 'leather', c = o.color || '#7a1f2b';
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.boxC(o.frame || 'wood', x, y, z, w, 0.4, 0.55, { ry, color: o.frameColor });
    this.boxC(m, x, y + 0.4, z, w, 0.08, 0.55, { ry, color: c });
    const [bx, bz] = L(0, -0.24); this.boxC(m, bx, y + 0.48, bz, w, 0.62, 0.1, { ry, color: c });
    const [fx, fz] = L(0, -0.31); this.boxC(o.frame || 'wood', fx, y, fz, w, 1.18, 0.05, { ry, color: o.frameColor });
    if (o.collide !== false) { const p = [[-w / 2, -0.34], [w / 2, -0.34], [w / 2, 0.28], [-w / 2, 0.28]].map(([a, b]) => L(a, b)); this.solid(p, y, y + 1.2); }
  }
  // a desk with a monitor, keyboard (and a chair unless o.chair === false); the user sits facing ry
  desk(x, z, ry = 0, o = {}) {
    const y = o.y || 0, w = o.w || 1.4, d = o.d || 0.7;
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.table(x, z, w, d, { y, ry, top: o.top || 'wood', topColor: o.topColor || '#c9b79a', leg: 'metal', legColor: '#2b2d30' });
    const nMon = o.monitors ?? 1;
    for (let k = 0; k < nMon; k++) {
      const off = nMon === 1 ? 0 : (k - (nMon - 1) / 2) * 0.58;
      const [mx, mz] = L(off, d / 2 - 0.18);
      this.boxC('plastic', mx, y + 0.74, mz, 0.2, 0.012, 0.16, { ry, color: '#1b1c1f' });
      this.boxC('plastic', mx, y + 0.75, mz, 0.04, 0.22, 0.03, { ry, color: '#1b1c1f' });
      this.boxC('plastic', mx, y + 0.9, mz, 0.56, 0.34, 0.03, { ry, color: '#141518' });
      const [sx, sz] = L(off, d / 2 - 0.18 - 0.017);
      if (o.screen !== false) this.screen(o.screen || ['code', 'terminal', 'web'][(Math.abs(Math.round(x * 7 + z * 13)) + k) % 3], sx, y + 1.07, sz, 0.52, 0.3, { ry: ry + Math.PI, seed: Math.round(x * 31 + z * 17) + k });
    }
    const [kx, kz] = L(0, d / 2 - 0.45); this.boxC('plastic', kx, y + 0.74, kz, 0.44, 0.02, 0.14, { ry, color: '#26272b' });
    if (o.chair !== false) { const [cx, cz] = L(0, -0.05 - 0.15); this.officeChair(cx, cz, ry, { y }); }
  }
  officeChair(x, z, ry = 0, o = {}) {
    const y = o.y || 0, c = o.color || '#202226';
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.cyl('plastic', x, y + 0.42, z, 0.24, 0.24, 0.07, { color: c, seg: 14 });
    const [bx, bz] = L(0, -0.22); this.boxC('fabric', bx, y + 0.52, bz, 0.42, 0.5, 0.06, { ry, color: c });
    this.cyl('chrome', x, y + 0.08, z, 0.025, 0.025, 0.34, { color: '#aaa' });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; this.tube('chrome', [x, y + 0.08, z], [x + Math.cos(a) * 0.28, y + 0.04, z + Math.sin(a) * 0.28], 0.015, 5); }
  }
  // a service counter (front faces -z toward the customer by default; ry turns it), with o.top material
  counter(x, z, w = 3, ry = 0, o = {}) {
    const y = o.y || 0, h = o.h ?? 1.05, d = o.d ?? 0.65;
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.boxC(o.body || 'wood', x, y, z, w, h - 0.05, d, { ry, color: o.bodyColor });
    this.boxC(o.top || 'marble', x, y + h - 0.05, z, w + 0.06, 0.05, d + 0.06, { ry, color: o.topColor });
    const [kx, kz] = L(0, -d / 2 - 0.005); this.boxC('matte', kx, y, kz, w, 0.1, 0.02, { ry, color: '#202020' });
    if (o.register !== false) { const [rx, rz] = L(w * 0.25, 0.05); this.boxC('plastic', rx, y + h, rz, 0.3, 0.12, 0.3, { ry, color: '#2b2c30' }); this.boxC('glow', rx, y + h + 0.13, rz - 0.04 * C, 0.26, 0.16, 0.02, { ry, color: new THREE.Color('#7fd0ff').multiplyScalar(1.4) }); }
    if (o.collide !== false) { const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)); this.solid(p, y, y + h); }
  }
  // shelving with stock: o.kind 'grocery' | 'books' | 'drinks' | 'clothes' | 'boxes'; faces ry (shoppers stand on +z side)
  shelf(x, z, w = 1.8, ry = 0, o = {}) {
    const y = o.y || 0, h = o.h ?? 1.8, d = o.d ?? 0.45, kind = o.kind || 'grocery', n = o.levels ?? 5;
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    const fr = o.frame || '#e7e5e0';
    const [bx, bz] = L(0, -d / 2 + 0.02); this.boxC('matte', bx, y, bz, w, h, 0.03, { ry, color: fr });
    for (const sd of [-1, 1]) { const [px, pz] = L(sd * w / 2, 0); this.boxC('matte', px, y, pz, 0.03, h, d, { ry, color: fr }); }
    let seed = Math.abs(Math.round(x * 131 + z * 71)) + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const PAL = { grocery: ['#d9412b', '#f2b134', '#3b7dd8', '#2e9e5b', '#f4f1ea', '#7a3fa0', '#e96f2c'], books: ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57', '#a8763f', '#e7dcc4'], drinks: ['#c7252c', '#1f63c6', '#f6c343', '#3aa25a', '#f2f2f2'], clothes: ['#13294b', '#ff5f05', '#f4ead8', '#1c1c1f', '#7a1f2b', '#9cc4e4'], boxes: ['#b48a5a', '#c9a36d', '#a07a4d'] }[kind] || ['#888'];
    for (let i = 0; i < n; i++) {
      const sy = y + 0.12 + (h - 0.2) * i / n;
      const [sx, sz] = L(0, 0); this.boxC('matte', sx, sy - 0.02, sz, w - 0.04, 0.02, d - 0.02, { ry, color: fr });
      let u = -w / 2 + 0.05; const top = (h - 0.2) / n - 0.06;
      while (u < w / 2 - 0.08) {
        const pw = kind === 'books' ? 0.03 + rnd() * 0.04 : 0.07 + rnd() * 0.12, ph = Math.min(top, kind === 'books' ? 0.18 + rnd() * 0.1 : 0.08 + rnd() * top * 0.9);
        if (u + pw > w / 2 - 0.04) break;
        const [px, pz] = L(u + pw / 2, 0.02);
        this.boxC(kind === 'clothes' ? 'fabric' : 'plastic', px, sy, pz, pw - 0.008, ph, d * (kind === 'books' ? 0.75 : 0.8), { ry, color: PAL[Math.floor(rnd() * PAL.length)] });
        u += pw + (kind === 'books' ? 0.002 : 0.01);
      }
    }
    if (o.collide !== false) { const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)); this.solid(p, y, y + h); }
  }
  // a glass-door drinks fridge glowing from inside, facing ry
  fridge(x, z, w = 0.8, ry = 0, o = {}) {
    const y = o.y || 0, h = 2.0, d = 0.7;
    const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
    this.boxC('metal', x, y, z, w, h, d, { ry, color: '#dcdcdc', skip: 'n' });
    const [ix, iz] = L(0, d / 2 - 0.02);
    this.boxC('glow', ix, y + 0.1, iz - 0.02 * C, w - 0.1, h - 0.3, 0.01, { ry, color: new THREE.Color('#eaf6ff').multiplyScalar(1.1) });
    let seed = Math.abs(Math.round(x * 97 + z * 53)) + 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 5; r++) for (let k = 0; k < Math.floor(w / 0.09); k++) {
      const [px, pz] = L(-w / 2 + 0.08 + k * 0.09, d / 2 - 0.12);
      this.cyl('plastic', px, y + 0.18 + r * 0.34, pz, 0.032, 0.032, 0.24, { seg: 8, color: ['#c7252c', '#1f63c6', '#f6c343', '#3aa25a', '#e8e8e8', '#ff7a1a'][Math.floor(rnd() * 6)] });
    }
    const [gx, gz] = L(0, d / 2 + 0.005); this.boxC('glass', gx, y + 0.06, gz, w - 0.04, h - 0.12, 0.02, { ry });
    if (o.collide !== false) { const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)); this.solid(p, y, y + h); }
  }
  plant(x, z, o = {}) {
    const y = o.y || 0, s = o.s || 1;
    this.cyl('matte', x, y, z, 0.2 * s, 0.16 * s, 0.4 * s, { color: o.pot || '#e8e4dc', seg: 14 });
    let seed = Math.abs(Math.round(x * 13 + z * 29)) + 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2, r = 0.05 + rnd() * 0.18 * s, hh = (0.5 + rnd() * 0.8) * s;
      const g = new THREE.SphereGeometry(0.16 * s, 7, 5); g.scale(1, 1.6, 0.5); g.rotateY(a);
      this.geo('matte', g, x + Math.cos(a) * r, y + 0.4 * s + hh * 0.6, z + Math.sin(a) * r, { color: ['#2f6b34', '#3d7d3a', '#285a2c'][i % 3] });
    }
    this.solidCircle(x, z, 0.25 * s, y, y + 1);
  }
  bin(x, z, o = {}) { const y = o.y || 0; this.cyl('plastic', x, y, z, 0.2, 0.18, 0.7, { color: o.color || '#3b3f46', seg: 14 }); this.cyl('plastic', x, y + 0.7, z, 0.21, 0.21, 0.04, { color: '#222', seg: 14 }); }
  whiteboard(x, y, z, w = 2.4, h = 1.2, ry = 0, o = {}) {
    this.text('', x, y, z, { w, h, ry, bg: '#f7f7f4', draw: (g, W, H) => {
      g.strokeStyle = '#9aa0a6'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
      const ink = ['#1f4fbf', '#c62828', '#1b5e20', '#222'];
      g.lineWidth = 3; let s = Math.abs(Math.round(x * 50 + z * 70)) + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (const ln of (o.lines || [])) { g.fillStyle = ink[Math.floor(r() * ink.length)]; }
      g.font = `600 ${H * 0.09}px "Comic Sans MS", "Marker Felt", "Segoe Print", cursive`;
      (o.lines || ['O(n log n)', 'T(n) = 2T(n/2) + n', 'git commit -m "fix"']).forEach((ln, i) => { g.fillStyle = ink[i % ink.length]; g.textAlign = 'left'; g.fillText(ln, W * 0.06, H * (0.18 + i * 0.16)); });
      g.strokeStyle = ink[0]; for (let i = 0; i < 4; i++) { g.beginPath(); const bx = W * (0.55 + r() * 0.3), by = H * (0.2 + r() * 0.5); g.rect(bx, by, W * 0.08, H * 0.1); g.stroke(); }
    } });
    this.boxC('steel', x, y - h / 2 - 0.04, z, w, 0.03, 0.08, { ry });
  }
  // a framed poster / painting with a stock pattern (o.text draws a title)
  poster(x, y, z, w = 0.6, h = 0.9, ry = 0, o = {}) {
    const palette = o.colors || ['#13294b', '#ff5f05', '#f4ead8'];
    return this.text(o.title || '', x, y, z, { w, h, ry, bg: palette[0], fg: palette[2], size: 0.12, draw: (g, W, H) => {
      g.fillStyle = palette[1]; g.beginPath(); g.arc(W * 0.5, H * 0.42, W * 0.28, 0, Math.PI * 2); g.fill();
      if (o.title) { g.fillStyle = palette[2]; g.font = `800 ${H * 0.08}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(o.title, W / 2, H * 0.86); }
      if (o.sub) { g.font = `500 ${H * 0.045}px system-ui, sans-serif`; g.fillText(o.sub, W / 2, H * 0.93); }
    }, lines: [''] });
  }
  // a menu board (dark, chalk-style lines), facing ry
  menuBoard(x, y, z, w, h, title, items, ry = 0, o = {}) {
    return this.text(title, x, y, z, { w, h, ry, bg: o.bg || '#1d1f21', glow: o.glow ?? 1.05, lines: [''], draw: (g, W, H) => {
      g.fillStyle = o.accent || '#ffb347'; g.textAlign = 'center'; g.font = `800 ${H * 0.13}px system-ui, sans-serif`; g.fillText(title, W / 2, H * 0.14);
      g.font = `500 ${H * 0.075}px system-ui, sans-serif`;
      const cols = items.length > 6 ? 2 : 1, per = Math.ceil(items.length / cols);
      items.forEach((it, i) => {
        const c = Math.floor(i / per), r = i % per, cx = W * (cols === 1 ? 0.08 : 0.05 + c * 0.5), cy = H * (0.32 + r * 0.11);
        const [name, price] = Array.isArray(it) ? it : [it, ''];
        g.textAlign = 'left'; g.fillStyle = '#f1efe9'; g.fillText(name, cx, cy);
        g.textAlign = 'right'; g.fillStyle = o.accent || '#ffb347'; g.fillText(price, cx + W * (cols === 1 ? 0.84 : 0.42), cy);
      });
    } });
  }

  // ---- finish: merge buckets into meshes under root, return what the manager needs
  finish() {
    const shadows = this.quality.key !== 'low';
    for (const [, b] of this.buckets) {
      if (!b.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.i);
      g.computeBoundingSphere();
      const me = new THREE.Mesh(g, b.mat);
      me.name = 'interior:' + (b.spec.tex || (b.spec.glow ? 'glow' : b.spec.clear !== undefined ? 'glass' : 'plain'));
      const opaque = !b.spec.glow && b.spec.clear === undefined;
      me.castShadow = shadows && opaque && !b.spec.noShadow; me.receiveShadow = opaque;
      if (b.spec.clear !== undefined) me.renderOrder = 3;
      this.root.add(me);
    }
    for (const me of this.textMeshes) me.receiveShadow = false;
    return this;
  }
}

// mergeGeometries is re-exported for modules that build their own meshes (animated parts)
export { mergeGeometries };

// ---------------------------------------------------------------------------------------------- 2.5-D collision
// Collision with a bottom and top per solid: a body from y to y + 1.7 hits a solid only where they overlap.
// inside(x, z, y) (the camera's test) also hits below the floor or above the ceiling there.
export class InteriorCollision extends Collision {
  constructor(kitOrParts, toWorld) {
    super([], 6);
    const K = kitOrParts, T = toWorld;
    for (const s of K.solids) { const id = this.addPoly(s.ring.map(T), s.y1); const p = this.polys[id]; p.y0 = s.y0; p.camOnly = s.camOnly; }
    this.floorsW = K.floors.map(f => ({ ring: f.ring.map(T), y: f.y }));
    this.ceilsW = K.ceilings.map(c => ({ ring: c.ring.map(T), y: c.y }));
    this.rampsW = K.ramps.map(r => ({ ...r, ring: [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]].map(T), a: T([r.axis === 'z' ? r.x0 : (r.neg ? r.x1 : r.x0), r.axis === 'z' ? (r.neg ? r.z1 : r.z0) : r.z0]), b: T([r.axis === 'z' ? r.x0 : (r.neg ? r.x0 : r.x1), r.axis === 'z' ? (r.neg ? r.z0 : r.z1) : r.z0]) }));
    this.cur = 0;   // the player's floor height (set by the manager each frame)
  }
  // the walkable floor under (x, z) for someone whose feet are at y: the highest floor at most 0.45 m above them
  floorAt(x, z, y = this.cur) {
    let best = -Infinity;
    const F = this.floorsW, Rs = this.rampsW;   // (index loops: this runs dozens of times a frame for the camera)
    for (let i = 0; i < F.length; i++) { const f = F[i]; if (f.y <= y + 0.45 && f.y > best && Collision.pip(x, z, f.ring)) best = f.y; }
    for (let i = 0; i < Rs.length; i++) {
      const r = Rs[i]; if (!Collision.pip(x, z, r.ring)) continue;
      const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - r.a[0]) * dx + (z - r.a[1]) * dz) / L2));
      const h = r.y0 + (r.y1 - r.y0) * t;
      if (h <= y + 0.45 && h > best) best = h;
    }
    // no floor zone here (a seam between zones): stay at your own level below ground instead of popping up to 0
    return best === -Infinity ? Math.min(y, 0) : best;
  }
  ceilAt(x, z, y) {
    let best = Infinity;
    const C = this.ceilsW;
    for (let i = 0; i < C.length; i++) { const c = C[i]; if (c.y > y && c.y < best && Collision.pip(x, z, c.ring)) best = c.y; }
    return best;
  }
  inside(x, z, y = 0) {
    if (y < this.floorAt(x, z, this.cur) + 0.15) return { floor: true };
    if (y > this.ceilAt(x, z, this.cur + 0.5) - 0.2) return { ceil: true };
    let hit = null;
    this.near(x, z, (p) => {
      if (hit || y > p.h || y < (p.y0 || 0) || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
      if (Collision.pip(x, z, p.outer)) hit = p;
    });
    return hit;
  }
  resolve(x, z, r, y = 0) {
    let hit = false;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      this.near(x, z, (p) => {
        if (p.camOnly || y > p.h - 0.2 || y + 1.7 < (p.y0 || 0) || x < p.minx - r || x > p.maxx + r || z < p.minz - r || z > p.maxz + r) return;
        const ring = p.outer, ins = Collision.pip(x, z, ring);
        let best = 1e9, bx = 0, bz = 0;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [ax, az] = ring[j], [cx, cz] = ring[i];
          const dx = cx - ax, dz = cz - az, L2 = dx * dx + dz * dz || 1e-9;
          let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz);
          if (d < best) { best = d; bx = px; bz = pz; }
        }
        if (ins) { const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz) || 1e-6; x = bx + dx / d * r; z = bz + dz / d * r; moved = hit = true; }
        else if (best < r) { const dx = x - bx, dz = z - bz, d = best || 1e-6; x = bx + dx / d * r; z = bz + dz / d * r; moved = hit = true; }
      });
      if (!moved) break;
    }
    return [x, z, hit];
  }
}

// ---------------------------------------------------------------------------------------------- stock screen images
const _screens = new Map();
function screenTexture(kind, seed, title) {
  const key = kind + ':' + (seed % 6) + ':' + (title || '');
  if (_screens.has(key)) return _screens.get(key);
  const W = 512, H = 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  let s = (seed % 6) * 7919 + 17; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (kind === 'code' || kind === 'terminal') {
    g.fillStyle = kind === 'code' ? '#1e1e1e' : '#0c0c0c'; g.fillRect(0, 0, W, H);
    if (kind === 'code') { g.fillStyle = '#252526'; g.fillRect(0, 0, 90, H); g.fillStyle = '#333'; g.fillRect(0, 0, W, 18); }
    const C = kind === 'code' ? ['#569cd6', '#ce9178', '#9cdcfe', '#c586c0', '#6a9955', '#dcdcaa', '#d4d4d4'] : ['#3fd16a', '#d4d4d4', '#d4d4d4', '#e5c07b'];
    for (let i = 0; i < 22; i++) {
      let x = (kind === 'code' ? 100 : 8) + (r() < 0.5 ? 0 : 1 + Math.floor(r() * 3)) * 18, y = 26 + i * 12.5;
      for (let k = 0, n = 1 + Math.floor(r() * 5); k < n && x < W - 20; k++) { const w = 12 + r() * 70; g.fillStyle = C[Math.floor(r() * C.length)]; g.fillRect(x, y, w, 6); x += w + 7; }
    }
  } else if (kind === 'slides') {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#13294b'; g.fillRect(0, 0, W, 54); g.fillStyle = '#ff5f05'; g.fillRect(0, 54, W, 6);
    g.fillStyle = '#ffffff'; g.font = '700 28px system-ui, sans-serif'; g.fillText(title || 'CS 225: Data Structures', 18, 38);
    g.fillStyle = '#222'; g.font = '500 18px system-ui, sans-serif';
    ['Binary search trees', 'Insert / remove in O(h)', 'AVL rotations keep h = O(log n)', 'MP due Monday 11:59 pm'].forEach((t, i) => g.fillText('•  ' + t, 30, 100 + i * 40));
  } else if (kind === 'web') {
    g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, W, H); g.fillStyle = '#13294b'; g.fillRect(0, 0, W, 40); g.fillStyle = '#ff5f05'; g.fillRect(14, 12, 60, 16);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#d5d9e0'; g.fillRect(20, 60 + i * 38, W * (0.4 + r() * 0.5), 10); g.fillStyle = '#e6e9ee'; g.fillRect(20, 76 + i * 38, W * (0.3 + r() * 0.4), 8); }
  } else if (kind === 'scores') {
    g.fillStyle = '#0a1c3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff5f05'; g.font = '800 44px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('ILLINOIS 78', W / 2, 120); g.fillStyle = '#ffffff'; g.fillText('PURDUE 71', W / 2, 190); g.font = '600 22px system-ui'; g.fillText('FINAL', W / 2, 250);
  } else if (kind === 'menu') {
    g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffb347'; g.font = '800 34px system-ui'; g.fillText(title || 'MENU', 20, 46);
    g.font = '500 20px system-ui'; for (let i = 0; i < 8; i++) { g.fillStyle = '#eee'; g.fillRect(20, 80 + i * 26, 200 + r() * 120, 8); g.fillStyle = '#ffb347'; g.fillRect(W - 80, 80 + i * 26, 50, 8); }
  } else { g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, W, H); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  _screens.set(key, t);
  return t;
}
