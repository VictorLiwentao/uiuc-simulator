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
import { Relief } from './relief.js';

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

// What lies on what. Everything flat on the ground is a few centimetres above it, less than a pixel's height once it is ten
// metres away, and big faces sag a little between their corners. So the land and the areas on it (lots, plazas) are drawn a
// pixel or two further away than they are (underAll), and lose to whatever lies on them. Streets, walks, paint and
// landmarks' paving are all drawn where they are, with a few depth steps at most (lieFlat), and their heights decide
// (layers.js). It was the other way round, streets and walks drawn nearer: a walk won over the forecourt laid
// 2.5 cm above it, in patches, all over the campus.
export function underAll(mat, px = 2, units = 4) { mat.polygonOffset = true; mat.polygonOffsetFactor = px; mat.polygonOffsetUnits = units; return mat; }
export function lieFlat(mat, units = -4) { return underAll(mat, 0, units); }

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

export class Terrain extends Relief {
  constructor(data) {
    super(data); this.ref = 0;
    if (!this.on) return;
    const { nx, nz, h, x0, z0, dx } = this, half = new Uint16Array(nx * nz);
    for (let i = 0; i < h.length; i++) half[i] = THREE.DataUtils.toHalfFloat(h[i]);
    const tex = this.tex = new THREE.DataTexture(half, nx, nz, THREE.RedFormat, THREE.HalfFloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false; tex.needsUpdate = true;
    TU.uTerrain.value = tex;
    TU.uTerrainXf.value.set(x0, z0, 1 / (nx * dx), 1 / (nz * dx));
  }
  // how far a point is drawn above (or below) its flat-map position this frame
  warp(x, z) { return this.k * (this.height(x, z) - this.ref); }
  setEnabled(v) { this.k = v && this.on ? 1 : 0; TU.uTerrainK.value = this.k; }
  update(x, z) { this.ref = this.height(x, z); TU.uTerrainRef.value = this.ref; }
}
