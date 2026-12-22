// Real ground relief (USGS lidar, baked by tools/bake_terrain.py), applied when drawing rather than in gameplay.
//
// Gameplay stays on the flat map it was written for. Every vertex the GPU draws is raised by
//     terrainWarp(x, z) = height(x, z) - height(reference)
// where the reference is the player (or the title camera). So the ground under the player is where the flat world
// says it is, and everything around rises and falls by the real difference in elevation: the land slopes up to the
// west, the Boneyard Creek runs in its channel, the stadium sits on its berm. Collisions, physics, multiplayer and
// every activity keep working unchanged.
//
// How: three.js builds every shader from shared chunks. The project_vertex and worldpos_vertex chunks (used by all
// built-in materials, their shadow-depth versions and our onBeforeCompile variants) and the sprite shader get the
// warp; every material receives the terrain uniforms in onBeforeCompile. The few hand-written shaders call
// terrainLift() themselves. Buildings stand on level pads baked into the data, so walls stay plumb.
import * as THREE from 'three';

export const TU = {
  uTerrain: { value: null },
  uTerrainXf: { value: new THREE.Vector4(0, 0, 1, 1) },   // x0, z0, 1 / width, 1 / depth (metres)
  uTerrainRef: { value: 0 },
  uTerrainK: { value: 0 },                                 // 0 = flat (no data yet, or turned off)
};

export const GLSL_TERRAIN = /* glsl */`
uniform sampler2D uTerrain; uniform vec4 uTerrainXf; uniform float uTerrainRef; uniform float uTerrainK;
float terrainH(vec2 p) { return textureLod(uTerrain, (p - uTerrainXf.xy) * uTerrainXf.zw, 0.0).r; }
float terrainWarp(vec2 p) { return uTerrainK * (terrainH(p) - uTerrainRef); }
vec4 terrainLift(vec4 w) { w.y += terrainWarp(w.xz); return w; }
`;

// For a material that lies flat on the ground (streets, walks, lots, paint). A slope-scaled polygon offset, which all of
// these once had, let a walk win over a forecourt laid 2.5 cm above it from ten metres away, in patches. Near by their
// own heights decide (layers.js), with only a few depth steps of help; past ~120 m, where the ground is drawn in
// coarser cells, the shader pulls them toward the camera by \`pull\` screen pixels, as the offset did.
export function lieFlat(mat, units = -8, pull = 2) {
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = units;
  mat.defines = { ...mat.defines, FAR_PULL: pull.toFixed(2) }; mat.needsUpdate = true;
  return mat;
}

let installed = false;
export function installTerrainShaders() {
  if (installed) return; installed = true;
  const C = THREE.ShaderChunk;
  C.common += '\n' + GLSL_TERRAIN;
  C.project_vertex = /* glsl */`
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = viewMatrix * terrainLift( modelMatrix * mvPosition );
gl_Position = projectionMatrix * mvPosition;
#ifdef FAR_PULL
{ float vd = - mvPosition.z, fp = smoothstep( 120.0, 320.0, vd );
  if ( fp > 0.0 ) {
	float up = max( 1.5, abs( cameraPosition.y - ( modelMatrix * vec4( transformed, 1.0 ) ).y ) );
	vd *= 1.0 - min( 0.3, FAR_PULL * 0.0014 * vd / up ) * fp;
	gl_Position.z = gl_Position.w * ( projectionMatrix[ 3 ][ 2 ] - projectionMatrix[ 2 ][ 2 ] * vd ) / vd;
  } }
#endif
`;
  C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = terrainLift( modelMatrix * worldPosition );');
  // ground-like meshes shade with the slope of the land (define TERRAIN_NORMAL)
  C.beginnormal_vertex += /* glsl */`
#ifdef TERRAIN_NORMAL
	{ vec2 tp = ( modelMatrix * vec4( position, 1.0 ) ).xz;
	  float tl = terrainH( tp - vec2( 3.0, 0.0 ) ), tr = terrainH( tp + vec2( 3.0, 0.0 ) ), td = terrainH( tp - vec2( 0.0, 3.0 ) ), tu = terrainH( tp + vec2( 0.0, 3.0 ) );
	  objectNormal = normalize( vec3( ( tl - tr ) * uTerrainK, 6.0, ( td - tu ) * uTerrainK ) ); }
#endif
`;
  const S = THREE.ShaderLib.sprite;
  S.vertexShader = S.vertexShader.replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = viewMatrix * terrainLift( modelMatrix[ 3 ] );');
  // every material gets the terrain uniforms, whatever its own onBeforeCompile does
  const P = THREE.Material.prototype, noop = P.onBeforeCompile;
  Object.defineProperty(P, 'onBeforeCompile', {
    configurable: true,
    get() {
      const f = this.__tObc;
      const w = function (sh, r) { Object.assign(sh.uniforms, TU); if (f) return f.call(this, sh, r); };
      w.toString = () => String(f || noop);           // program cache keys stay what they were
      return w;
    },
    set(f) { this.__tObc = f; },
  });
}

export class Terrain {
  constructor(data) {
    this.on = false; this.ref = 0; this.k = 0;
    if (!data || !data.grid) return;
    const g = data.grid, nx = g.nx, nz = g.nz, res = new Int16Array(data.buf), u = g.unit;
    // undo the planar predictor (see bake_terrain.py)
    const q = new Int32Array(nx * nz);
    for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
      const i = r * nx + c;
      const p = r && c ? q[i - nx] + q[i - 1] - q[i - nx - 1] : c ? q[i - 1] : r ? q[i - nx] : 0;
      q[i] = res[i] + p;
    }
    const h = this.h = new Float32Array(nx * nz), half = new Uint16Array(nx * nz);
    for (let i = 0; i < h.length; i++) { h[i] = q[i] * u; half[i] = THREE.DataUtils.toHalfFloat(h[i]); }
    Object.assign(this, { x0: g.x0, z0: g.z0, dx: g.dx, nx, nz, h0: g.h0 });
    const tex = this.tex = new THREE.DataTexture(half, nx, nz, THREE.RedFormat, THREE.HalfFloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false; tex.needsUpdate = true;
    TU.uTerrain.value = tex;
    TU.uTerrainXf.value.set(g.x0, g.z0, 1 / (nx * g.dx), 1 / (nz * g.dx));
    this.on = true;
  }
  // real height (m above the Main Quad), bilinear like the GPU
  height(x, z) {
    if (!this.on) return 0;
    const { nx, nz, h } = this;
    let fx = (x - this.x0) / this.dx - 0.5, fz = (z - this.z0) / this.dx - 0.5;
    fx = Math.min(Math.max(fx, 0), nx - 1.001); fz = Math.min(Math.max(fz, 0), nz - 1.001);
    const c = fx | 0, r = fz | 0, tx = fx - c, tz = fz - r, i = r * nx + c;
    const a = h[i] + (h[i + 1] - h[i]) * tx, b = h[i + nx] + (h[i + nx + 1] - h[i + nx]) * tx;
    return a + (b - a) * tz;
  }
  // how far a point is drawn above (or below) its flat-map position this frame
  warp(x, z) { return this.k * (this.height(x, z) - this.ref); }
  setEnabled(v) { this.k = v && this.on ? 1 : 0; TU.uTerrainK.value = this.k; }
  update(x, z) { this.ref = this.height(x, z); TU.uTerrainRef.value = this.ref; }
}
