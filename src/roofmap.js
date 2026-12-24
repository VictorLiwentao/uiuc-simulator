// Roof heights of the landmarks, baked once on the GPU at load.
//
// The hoverboard and the Illini Suit need the real top of a landmark under them (domes, pitched roofs, towers), and used to
// cast a ray down into each landmark's triangles for it. That kept every landmark vertex and index in JS memory (~130 MB)
// just for those rays, and phones ran out of memory. Instead, draw the landmarks once from straight above, on the same
// 1.5 m grid the rays sampled (one pixel centre per grid point), writing each pixel's world height; the nearest surface
// to the camera wins, which is the highest one, as the ray's best hit was. Only 32 x 32 blocks that hold a landmark are
// kept (a few MB), and the triangles can then leave JS memory.
import * as THREE from 'three';

export const CELL = 1.5;
const TILE_MAX = 1024, BLOCK = 32, LIFT = 20;   // heights stored in cm above -20 m; 0 = nothing there

const VS = `varying float vY;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `varying float vY;
void main() { float v = clamp(floor((vY + ${LIFT}.0) * 100.0 + 0.5), 1.0, 65535.0); gl_FragColor = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, 1.0, 1.0); }`;

export class RoofMap {
  constructor() { this.blocks = new Map(); this.bytes = 0; }
  // height at grid point (gx, gz), i.e. world (gx * CELL, gz * CELL); null where no landmark is
  at(gx, gz) {
    const bx = Math.floor(gx / BLOCK), bz = Math.floor(gz / BLOCK), k = bx * 65536 + bz;
    if (k !== this.k) { this.k = k; this.b = this.blocks.get(k); }   // (asked point by point across a roof: mostly the same block)
    const v = this.b ? this.b[(gz - bz * BLOCK) * BLOCK + gx - bx * BLOCK] : 0;
    return v ? v / 100 - LIFT : null;
  }
  // the stored heights (cm above -LIFT; 0: nothing) of a row's grid points g0 to g1 into out, from out[k] on
  row(gz, g0, g1, out, k) {
    const bz = Math.floor(gz / BLOCK), r = (gz - bz * BLOCK) * BLOCK;
    for (let g = g0; g <= g1;) {
      const bx = Math.floor(g / BLOCK), to = Math.min(g1, bx * BLOCK + BLOCK - 1), b = this.blocks.get(bx * 65536 + bz);
      if (b) for (let i = r + g - bx * BLOCK, e = r + to - bx * BLOCK, o = k + g - g0; i <= e; i++, o++) out[o] = b[i];
      g = to + 1;
    }
  }
  block(bx, bz) {
    const k = bx * 65536 + bz; let b = this.blocks.get(k);
    if (!b) { b = new Uint16Array(BLOCK * BLOCK); this.blocks.set(k, b); this.bytes += BLOCK * BLOCK * 2; this.k = undefined; }
    return b;
  }
  // take another map's heights too (a landmark built later: the highest surface wins, as in one bake)
  merge(o) {
    this.k = undefined;
    for (const [k, ob] of o.blocks) {
      let b = this.blocks.get(k); if (!b) { this.blocks.set(k, ob); this.bytes += BLOCK * BLOCK * 2; continue; }
      for (let i = 0; i < ob.length; i++) if (ob[i] > b[i]) b[i] = ob[i];
    }
    this.tiles = (this.tiles || 0) + (o.tiles || 0);
  }
}

// targets: [{ m: mesh, x0, x1, z0, z1 }] (world-space ground bounds); roots: the landmark groups they live in.
// Returns a RoofMap (an empty one if there is nothing to bake yet), or null if the bake could not run (the caller then
// keeps casting rays).
export function bakeRoofMap(renderer, scene, roots, targets) {
  const B = baker(renderer, scene, roots, targets); if (!B) return new RoofMap();
  try { for (const t of B.tiles) { B.draw(t); B.readSync(t); B.store(t, 0, B.TILE); } }
  catch (e) { console.warn('roof map bake failed', e); B.ok = false; }
  finally { B.dispose(); }
  return B.result();
}
// The same in play (streaming.js: landmarks built after loading): tiles fitted to what was built (small), and the pixels
// gone through in slices (pause(): hand the page back when the slice is used up). The read itself waits for the GPU:
// three.js's readRenderTargetPixelsAsync, with frames drawn while it waited, raised GL INVALID_VALUE in about one
// batch in three (Chrome, Dec 2026; a synchronous read never did).
export async function bakeRoofMapSliced(renderer, scene, roots, targets, pause = async () => {}) {
  const B = baker(renderer, scene, roots, targets); if (!B) return null;
  try {
    for (const t of B.tiles) {
      B.draw(t); B.readSync(t);
      for (let j = 0; j < B.TILE; j += 64) { B.store(t, j, Math.min(B.TILE, j + 64)); await pause(); }
    }
  } catch (e) { console.warn('roof map bake failed', e); B.ok = false; }
  finally { B.dispose(); }
  return B.result();
}

function baker(renderer, scene, roots, targets) {
  if (!targets.length) return null;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const t of targets) { x0 = Math.min(x0, t.x0); x1 = Math.max(x1, t.x1); z0 = Math.min(z0, t.z0); z1 = Math.max(z1, t.z1); }
  const gx0 = Math.floor(x0 / CELL), gx1 = Math.ceil(x1 / CELL), gz0 = Math.floor(z0 / CELL), gz1 = Math.ceil(z1 / CELL);
  // tiles of up to 1024 x 1024 grid points; a small area (one landmark built in play) takes a smaller tile, so the
  // read back to the CPU is a fraction of the size
  let TILE = 64; while (TILE < TILE_MAX && TILE < Math.max(gx1 - gx0, gz1 - gz0) + 1) TILE *= 2;
  const tiles = [];
  for (let tz = gz0; tz <= gz1; tz += TILE) for (let tx = gx0; tx <= gx1; tx += TILE) {
    // this tile covers grid points tx..tx+TILE-1 by tz..tz+TILE-1
    const wx0 = (tx - 0.5) * CELL, wx1 = (tx + TILE - 0.5) * CELL, wz0 = (tz - 0.5) * CELL, wz1 = (tz + TILE - 0.5) * CELL;
    if (targets.some(t => t.x1 >= wx0 && t.x0 <= wx1 && t.z1 >= wz0 && t.z0 <= wz1)) tiles.push({ tx, tz, px: null });
  }
  const mats = new Map();
  const matFor = (m) => { const side = m ? m.side : THREE.FrontSide; if (!mats.has(side)) mats.set(side, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side })); return mats.get(side); };
  const want = new Set(targets.map(t => t.m));
  const skip = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  const rt = new THREE.WebGLRenderTarget(TILE, TILE, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });
  const half = TILE * CELL / 2;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 1100);
  cam.up.set(0, 0, -1);
  const map = new RoofMap();
  let px = null;
  const B = { TILE, tiles, ok: true, n: 0 };
  // draw one tile: show only the target meshes, with the height material, then put everything back as it was
  B.draw = (t) => {
    const saved = [];
    for (const o of scene.children) { saved.push([o, o.visible, null]); o.visible = roots.includes(o); }
    for (const r of roots) r.traverse(o => {
      if (o === r) return;
      if (want.has(o)) { saved.push([o, o.visible, o.material]); o.visible = true; o.material = Array.isArray(o.material) ? o.material.map(matFor) : matFor(o.material); }
      else if (o.isMesh || o.isLine || o.isPoints || o.isSprite) {
        // not a roof (instanced, skinned...): hidden, or drawn invisibly if roofs hang below it
        if (o.children.length) { saved.push([o, o.visible, o.material]); o.visible = true; o.material = skip; } else { saved.push([o, o.visible, null]); o.visible = false; }
      }
      else { saved.push([o, o.visible, null]); o.visible = true; }
    });
    const prev = { rt: renderer.getRenderTarget(), auto: renderer.shadowMap.autoUpdate, need: renderer.shadowMap.needsUpdate, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(),
      bg: scene.background, fog: scene.fog, autoClear: renderer.autoClear };
    try {
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
      scene.background = null; scene.fog = null; renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);
      // pixel column i has its centre on grid x = tx + i; screen up is world -z, so pixel row j (from the bottom) sits on
      // grid z = tz + TILE - 1 - j
      const cx = (t.tx + TILE / 2 - 0.5) * CELL, cz = (t.tz + TILE / 2 - 0.5) * CELL;
      cam.position.set(cx, 1000, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
      B.n++;
    } finally {
      for (let i = saved.length - 1; i >= 0; i--) { const [o, v, m] = saved[i]; o.visible = v; if (m) o.material = m; }
      renderer.setRenderTarget(prev.rt); renderer.shadowMap.autoUpdate = prev.auto; renderer.shadowMap.needsUpdate = prev.need;
      renderer.setClearColor(prev.color, prev.alpha); scene.background = prev.bg; scene.fog = prev.fog; renderer.autoClear = prev.autoClear;
    }
  };
  B.readSync = (t) => { t.px = px || (px = new Uint8Array(TILE * TILE * 4)); renderer.readRenderTargetPixels(rt, 0, 0, TILE, TILE, t.px); };
  // pixel rows j0..j1 of a tile into the map (a pixel nothing was drawn on is 0 all through: most of them)
  B.store = (t, j0, j1) => {
    const p = t.px, any = new Uint32Array(p.buffer);
    for (let j = j0; j < j1; j++) {
      const gz = t.tz + TILE - 1 - j, bz = Math.floor(gz / BLOCK), row = (gz - bz * BLOCK) * BLOCK;
      let b = null, bx = 0;
      for (let i = 0, n = j * TILE; i < TILE; i++, n++) {
        if (any[n] === 0) continue;
        const gx = t.tx + i;
        if (!b || gx >= (bx + 1) * BLOCK) { bx = Math.floor(gx / BLOCK); b = map.block(bx, bz); }
        const v = p[n * 4] * 256 + p[n * 4 + 1], at = row + gx - bx * BLOCK;
        if (v > b[at]) b[at] = v;
      }
    }
    if (j1 >= TILE) t.px = null;
  };
  B.dispose = () => { rt.dispose(); skip.dispose(); for (const m of mats.values()) m.dispose(); };
  B.result = () => { if (!B.ok || !B.n) return null; map.tiles = B.n; return map; };
  return B;
}
