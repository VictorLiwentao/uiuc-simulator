// The sun's shadows, in two maps.
//
// NEAR: the map three.js draws every frame around the player, with everything in it (people, cars, swaying leaves). It is
// a depth texture read through a comparing sampler: the graphics card blends 2 x 2 comparisons in one read, so four reads
// give exactly the soft 3 x 3 filter three.js builds out of sixteen, and leaves and grass need one instead of four. Same
// picture for a quarter of the reads, and 3 bytes a texel instead of 8.
//
// FAR: a second map over the campus around the player, so shadows no longer stop 110 m out (from the air the campus lay
// there flat, without a shadow on it). Only what stands still and is big enough to see from there is drawn into it:
// buildings, landmarks and tree crowns. It is drawn a slice a frame into a spare map, which is swapped in when complete,
// and only when something changed: the player or the sun moved on, or a landmark was built. Shadows cross over from the
// near map to this one at the near map's edge, and fade out towards the end of the far one.
//
// Any scene works: the first shadow-casting directional light of the scene being drawn is "the sun" (interiors have a
// key light of their own), and the far map only counts for the scene it was made for.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { TU, GLSL_TERRAIN } from './terrain.js';
import { params } from './config.js';

// By graphics preset: how far the near map goes (metres each way: the shorter, the finer the shadows by your feet), how
// far shadows reach in all, how fine the far map is, and how much of it may be drawn in one frame.
export const FAR_SUN = {
  low: { near: 70, reach: 420, size: 1024, tris: 120000, meshes: 36 },
  medium: { near: 90, reach: 560, size: 2048, tris: 250000, meshes: 60 },
  high: { near: 110, reach: 640, size: 2048, tris: 400000, meshes: 80 },
};
const MARGIN = 90;          // the map covers this much more than the reach, so it lasts while the player moves on
const TALL = 95;            // the tallest things that throw shadows (metres)
const MIN_R = 2.5;          // nothing smaller than this (bounding radius) goes into the far map
const CUT = 150;            // the player or the camera moved this far in one frame: somewhere else, not on the way there
const FAINT = [0.35, 0.8];  // sun this weak (dusk, a closed sky) throws no far shadows worth drawing; full strength from the second on
// redrawn when the sun has moved so far that the shadow of a 20 m wall grew by 1.5 m (0.06 to 0.3 degrees): long shadows
// at sunset run on fast
const sunStep = (s) => Math.cos(Math.min(5.2e-3, Math.max(1.05e-3, 0.075 * s * s)));
const JUMP = Math.cos(4 * Math.PI / 180);         // ... at once when it jumped (the clock was set)

TU.uSunMap = { value: null };                      // the near map of the scene being drawn
TU.uFarMap = { value: null };
TU.uFarXf = { value: new THREE.Matrix4() };        // near map coordinates -> far map coordinates
TU.uFarP = { value: new THREE.Vector4(0, 1024, 0, 500) };   // strength (0: no far map), size, depth bias, reach
TU.uFarC = { value: new THREE.Vector4(0, 0, 100, 0.1) };   // the player (x, z): the reach is measured from here; how far out the near map counts; metres off a one-sided surface it is asked

// reading a map: the comparison, blended, and the soft filter
const SUN_READ = /* glsl */`  // one blended read: how much of the 2 x 2 texels around c.xy lies no nearer to the sun than c.z
  #ifdef SUN_PLAIN
    #define SUN_MAP highp sampler2D
    float sunRead( SUN_MAP m, vec3 c ) {
      ivec2 o = ivec2( 0 ), hi = textureSize( m, 0 ) - 1; vec2 t = c.xy * vec2( hi + 1 ) - 0.5, f = fract( t ); ivec2 i = ivec2( t - f );
      vec4 s = step( c.z, vec4( texelFetch( m, clamp( i, o, hi ), 0 ).x, texelFetch( m, clamp( i + ivec2( 1, 0 ), o, hi ), 0 ).x,
        texelFetch( m, clamp( i + ivec2( 0, 1 ), o, hi ), 0 ).x, texelFetch( m, clamp( i + 1, o, hi ), 0 ).x ) );
      return mix( mix( s.x, s.y, f.x ), mix( s.z, s.w, f.x ), f.y );
    }
  #else
    #define SUN_MAP highp sampler2DShadow
    // (at level 0, the only one: asked with texture(), Direct3D wants the slope of c, which it does not have inside a branch,
    // so it read both maps for every pixel)
    float sunRead( SUN_MAP m, vec3 c ) { return textureLod( m, c, 0.0 ); }
  #endif
  uniform SUN_MAP uSunMap;
  // 3 x 3 box filter from four blended reads: each sits between two texels, where the card's own blend gives their weights
  float shadowBox( SUN_MAP m, float size, vec3 c ) {
    vec2 p = c.xy * size + 0.5, f = fract( p ), i = p - f, w0 = 2.0 - f, w1 = 1.0 + f;
    vec2 a = ( i - 1.5 + 1.0 / w0 ) / size, b = ( i + 0.5 + f / w1 ) / size;
    return ( w0.y * ( w0.x * sunRead( m, vec3( a, c.z ) ) + w1.x * sunRead( m, vec3( b.x, a.y, c.z ) ) )
           + w1.y * ( w0.x * sunRead( m, vec3( a.x, b.y, c.z ) ) + w1.x * sunRead( m, vec3( b, c.z ) ) ) ) / 9.0;
  }
`;
// ... for a shader of one's own (contact.js); uSunMap is among the uniforms every material gets (TU)
export const sunReadGLSL = () => (byHand ? '#define SUN_PLAIN\n' : '') + SUN_READ;

const C = THREE.ShaderChunk;
C.shadowmap_pars_fragment += /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
${SUN_READ}  uniform SUN_MAP uFarMap;
  uniform mat4 uFarXf; uniform vec4 uFarP, uFarC;
  float farShadow( vec3 c ) {
    float k = 1.0;
    #ifdef USE_FOG
      k = 1.0 - smoothstep( 0.8, 1.0, distance( vFogWorld.xz, uFarC.xy ) / uFarP.w );
      if ( k <= 0.0 ) return 1.0;
    #endif
    vec3 q = ( uFarXf * vec4( c, 1.0 ) ).xyz; q.z -= uFarP.z;
    #ifdef TREE_FAR
      q.z -= uFarP.z * 6.0;   // (a crown out there must not lie in its own shade: buildings only)
    #endif
    vec2 e = min( q.xy, 1.0 - q.xy );
    if ( min( e.x, e.y ) < 0.002 || q.z > 1.0 ) return 1.0;
    #ifdef SHADOW_ONE_TAP
      float s = sunRead( uFarMap, q );
    #else
      float s = shadowBox( uFarMap, uFarP.y, q );
    #endif
    return mix( 1.0, s, k * uFarP.x );
  }
  // SHADOW_ONE_TAP: a single blended read, for leaves and grass (layer on layer of small fragments)
  float sunShadow( vec2 size, float intensity, float bias, vec4 c ) {
    vec3 p = c.xyz / c.w; float s = 1.0;
    vec2 e = abs( p.xy * 2.0 - 1.0 ); float m = max( e.x, e.y );
    if ( m < 1.0 && p.z + bias <= 1.0 ) {
      #ifdef SHADOW_ONE_TAP
        s = sunRead( uSunMap, vec3( p.xy, p.z + bias ) );
      #else
        s = shadowBox( uSunMap, size.x, vec3( p.xy, p.z + bias ) );
      #endif
    }
    if ( uFarP.x > 0.0 ) {   // over to the far map at the near one's edges, and where the trees drawn into it end
      m = smoothstep( 0.86, 0.97, m );
      #ifdef USE_FOG
        m = max( m, smoothstep( uFarC.z - 12.0, uFarC.z, distance( vFogWorld.xz, uFarC.xy ) ) );
      #endif
      if ( m > 0.0 ) s = mix( s, farShadow( p ), m );
    }
    s = max( 0.0, s * 1.43 - 0.43 );   // (a slit a texel wide is no more than the map's own grain, in the corners of walls: it lets no sun through)
    return mix( 1.0, s, intensity );
  }
#endif
`;
{
  const stock = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
  if (!C.lights_fragment_begin.includes(stock)) throw new Error('sunshadow: three.js changed how it reads the sun\'s shadow');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(stock, 'sunShadow( directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] )');
}
// How far off a surface (metres, along its normal) the map is asked. Things drawn into it with both sides, the leaves
// above all, need the light's full half a metre or they shade themselves. A one-sided surface is in the map by its far
// side only and never meets itself there, so about a texel will do (uFarC.w): with half a metre a shadow only began half
// a metre up, so feet, kerbs and posts threw none where they stood, and a shaded wall had a bright line of sun in its corners.
// (SUN_CLOSE: a two-sided material that is not in the map, like the grass)
{
  const stock = 'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias';
  if (!C.shadowmap_vertex.includes(stock)) throw new Error('sunshadow: three.js changed how it offsets the shadow lookup');
  C.shadowmap_vertex = C.shadowmap_vertex.replace(stock, 'shadowWorldNormal * SUN_OFF( directionalLightShadows[ i ].shadowNormalBias )');
  C.shadowmap_pars_vertex += `
uniform vec4 uFarC;
#if defined( DOUBLE_SIDED ) && ! defined( SUN_CLOSE )
  #define SUN_OFF( b ) ( b )
#else
  #define SUN_OFF( b ) ( uFarC.w )
#endif
`;
}

// a shadow map as a depth texture for comparing samplers (16 bits a texel: 1.4 cm over the near camera's 900 m). three.js
// needs a colour texture on every target, so it gets the smallest there is.
let byHand = false;
function depthMap(w, h = w) {
  const d = new THREE.DepthTexture(w, h, THREE.UnsignedShortType);
  if (!byHand) { d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; }   // (three.js's own: nearest texel, no comparing)
  return new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: d });
}

// Can the graphics card's own comparison be trusted? Asked once, with a map of two halves, depth 0.5 and 1: the first
// must shade a surface at 0.7 and not one at 0.3, and halfway between the two a surface at 0.7 is half shaded. The iPhone
// simulator says "in shade" to everything (it stands for a chip older than any iPhone's that is still around), so the
// whole campus lay in the dark there; iOS 15 compared, but did not blend. Where the answers are wrong the maps are read as
// plain depth and compared by hand (SUN_PLAIN): the same picture, for four times the reads.
function comparesRight(renderer) {
  const map = depthMap(2), out = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), px = new Uint8Array(4), clear = renderer.state.buffers.depth;
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: map.depthTexture } },
    vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: 'uniform highp sampler2DShadow m; void main() { gl_FragColor = vec4( texture( m, vec3( 0.2, 0.5, 0.3 ) ), 1.0 - texture( m, vec3( 0.2, 0.5, 0.7 ) ), texture( m, vec3( 0.5, 0.5, 0.7 ) ), 1.0 ); }' }));
  renderer.setRenderTarget(map); renderer.clear();
  map.scissor.set(0, 0, 1, 2); map.scissorTest = true; clear.setClear(0.5); renderer.setRenderTarget(map); renderer.clear(); clear.setClear(1);
  renderer.setRenderTarget(out); quad.render(renderer); renderer.readRenderTargetPixels(out, 0, 0, 1, 1, px); renderer.setRenderTarget(null);
  map.dispose(); out.dispose(); quad.material.dispose(); quad.dispose();
  return px[0] > 200 && px[1] > 200 && Math.abs(px[2] - 128) < 40;   // (some browsers blur what a page reads back a little)
}

// Every scene's first shadow-casting directional light gets such a map. (Set a light's shadow.map to null, as the auto
// graphics ladder does to change the size, and the next draw makes a new one.)
export function installSunShadows(renderer) {
  const sm = renderer.shadowMap, draw = sm.render, max = renderer.capabilities.maxTextureSize;
  if (!sm.enabled) return;   // (quality.js)
  byHand = params.has('plainshadows') || !comparesRight(renderer);
  if (byHand) C.shadowmap_pars_fragment = '#define SUN_PLAIN\n' + C.shadowmap_pars_fragment;
  // A comparing sampler needs a depth texture behind it whether it is read or not (else the card refuses the draw), and
  // three.js has nothing to give it for a map not drawn yet: every map starts out cleared (all lit), and an empty one
  // stands in until there are any.
  const lit = (rt) => { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.setRenderTarget(prev); return rt; };
  renderer.litMap = (n) => lit(depthMap(n));
  TU.uSunMap.value = TU.uFarMap.value = renderer.litMap(1).depthTexture;
  sm.render = function (lights, scene, camera) {
    let sun = null;
    for (let i = 0; i < lights.length; i++) if (lights[i].isDirectionalLight) { sun = lights[i]; break; }
    if (!sun) { draw.call(this, lights, scene, camera); return; }
    const s = sun.shadow;
    if (s.map === null) { const n = Math.min(s.mapSize.x, max); s.mapSize.set(n, n); s.map = renderer.litMap(n); s.camera.updateProjectionMatrix(); }
    draw.call(this, lights, scene, camera);
    TU.uSunMap.value = s.map.depthTexture;
    if (renderer.farSun) renderer.farSun.bind(sun, scene);
  };
}

// ---------------------------------------------------------------- the far map
// Tree crowns: one flat patch each, facing the sun, in the shape the crown shows from there, with a few holes for the
// light that comes through the leaves, and one for its trunk, a texel wide at least: without it the shade under a tree lay
// on the lawn as a loose round patch.
const CROWN_VS = /* glsl */`
${GLSL_TERRAIN}
attribute vec4 aTree; attribute float aKind;   // x, base height, z, tree height; variant + width / 4
uniform vec4 uShape[7]; uniform vec3 uX, uY, uDir;
varying vec2 vQ; varying float vCone, vSeed; uniform float uTrunk;
void main() {
  vec4 f = uShape[int(aKind)]; float w = f.y * aTree.w * fract(aKind) * 4.0, h = f.z * aTree.w;
  vec3 b = vec3(aTree.x, aTree.y + terrainWarp(aTree.xz), aTree.z), c = b + vec3(0.0, f.x * aTree.w, 0.0);
  float up = length(vec2(w * uDir.y, h * uY.y));
  vQ = position.xy; vCone = f.w > 0.5 && f.w < 1.5 ? 1.0 : 0.0; vSeed = fract(aTree.x * 0.37 + aTree.z * 0.71) * 60.0;
  vec3 p = c + uX * (position.x * w) + uY * (position.y * up);
  if (position.z > 0.5) { p = mix(b, c, position.y * 0.5 + 0.5) + uX * position.x * max(uTrunk, 0.02 * aTree.w); vQ = vec2(9.0); }
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const CROWN_FS = /* glsl */`
varying vec2 vQ; varying float vCone, vSeed;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  gl_FragColor = vec4(1.0);
  if (vQ.x > 5.0) return;      // the trunk
  float r = vCone > 0.5 ? abs(vQ.x) * 2.0 + vQ.y * 0.5 + 0.5 : dot(vQ, vQ);
  if (r + 0.45 * h2(floor(vQ * 6.0) + vSeed) > 1.12) discard;     // a ragged edge
  if (h2(floor(vQ * 9.0) + vSeed + 17.0) < 0.07) discard;         // light through the leaves
}`;

export class FarSun {
  // shape: per tree variant, the crown's centre height, radius, half height (for a tree 1 m tall) and form (1: a cone)
  constructor({ renderer, scene, env, trees, preset, shape }) {
    Object.assign(this, { r: renderer, scene, env, trees, on: true, k: 0 });
    Object.assign(this, preset);
    env.shadowRange = this.near;
    const mk = () => ({ rt: renderer.litMap(this.size), dir: new THREE.Vector3(), x: 1e9, z: 1e9, ref: 0, m: new THREE.Matrix4(), bias: 0, valid: false, built: -1 });
    this.front = mk(); this.back = mk();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false;
    // Plain depth, the side away from the sun like the near map (so a lit wall never shades itself); thin things both
    // sides. A material for each kind of mesh (plain, instanced, instanced with colours) of either sort, as three.js
    // works out a material's whole program again each time the kind changes (shadowkinds.js); kindOf() is its number here.
    this.mats = [0, 1, 2, 3, 4, 5].map((k) => new THREE.MeshBasicMaterial({ side: k < 3 ? THREE.BackSide : THREE.DoubleSide, colorWrite: false, fog: false, toneMapped: false }));
    this.fake = new THREE.Scene(); this.fake.matrixAutoUpdate = false; this.fake.matrixWorldAutoUpdate = false;
    this.job = null; this.t = 0; this.first = true; this.list = []; this.listN = -1; this.high = 0;
    this.crowns = this.makeCrowns(shape);
    this.stats = { maps: 0, slices: 0, meshes: 0, tris: 0 };
    renderer.farSun = this;
    this._v = new THREE.Vector3(); this._inv = new THREE.Matrix4(); this._lift = new THREE.Matrix4(); this._focus = new THREE.Vector2(1e9, 1e9); this._dir = new THREE.Vector3();
    TU.uFarP.value.set(0, this.size, 0, this.reach);
    this.prime();
  }
  // their programs, made now, behind the loading screen: each draws a triangle of no size
  prime() {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), kids = this.fake.children, prev = this.r.getRenderTarget();
    const kinds = [new THREE.Mesh(g), new THREE.InstancedMesh(g, undefined, 1), new THREE.InstancedMesh(g, undefined, 1)]; kinds[2].setColorAt(0, new THREE.Color());
    for (const o of kinds) o.frustumCulled = false;
    this.r.setRenderTarget(this.back.rt);
    try { for (let k = 0; k < 6; k++) { kids.length = 0; kids.push(kinds[k % 3]); this.fake.overrideMaterial = this.mats[k]; this.r.render(this.fake, this.cam); } }
    finally { kids.length = 0; this.fake.overrideMaterial = null; this.r.setRenderTarget(prev); g.dispose(); kinds[1].dispose(); kinds[2].dispose(); }
  }
  makeCrowns(shape) {
    const T = this.trees, max = T.x.length + 8192, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    g.setAttribute('aTree', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
    g.instanceCount = 0;
    this.uCrown = { uShape: { value: shape.map(s => new THREE.Vector4(...s)) }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uTrunk: { value: 0.45 * 2 * (this.reach + MARGIN) / this.size } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: CROWN_VS.replace('uShape[7]', `uShape[${shape.length}]`), fragmentShader: CROWN_FS, uniforms: this.uCrown, side: THREE.DoubleSide, colorWrite: false }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'far-crowns';
    this.crownN = 0; this.extraN = -1;
    return m;
  }
  // the trees: the map's own once, then those the landmarks plant as they are built
  plant() {
    const T = this.trees, g = this.crowns.geometry, a = g.attributes.aTree, k = g.attributes.aKind;
    if (this.extraN === T.extra.length) return;
    const put = (x, y, z, h, v, sx) => { if (h < 3 || this.crownN >= k.count) return; const i = this.crownN++; a.setXYZW(i, x, y, z, h); k.setX(i, v + Math.min(sx, 3.9) / 4); };
    if (this.extraN < 0) { this.extraN = 0; for (let i = 0; i < T.x.length; i++) put(T.x[i], 0, T.z[i], T.h[i], T.v[i], T.sx[i]); }
    for (; this.extraN < T.extra.length; this.extraN++) { const e = T.extra[this.extraN]; put(e.x, e.y, e.z, e.h, e.v, e.sx); }
    g.instanceCount = this.crownN; a.needsUpdate = k.needsUpdate = true;
  }
  // how many landmarks stand (a cheap sign that the campus changed)
  count() { let n = 0; for (const o of this.scene.children) if (o.visible && (o.name === 'standins' || o.name.startsWith('landmark:'))) n += o.name === 'standins' ? 1000 * o.children.length : 1; return n; }

  // How far the near map goes this frame (main.js, before it is placed). h: the camera's height over the ground. From up
  // there texels twice as coarse look the same, and the shadows with every leaf in them reach on instead of turning soft
  // 100 m out; but no further than the trees that have leaves. In steps, with some slack: each one moves the texel grid.
  range(h) {
    // (full trees are chosen anew every 20 m, and one that is not among them yet throws its shadow back towards the player)
    const N = this.near, full = this.trees.quality.treeNear - 22, d = this.env.shadowDir, far = Math.max(Math.min(N, full), full - Math.min(28, 14 * Math.hypot(d.x, d.z) / Math.max(0.1, d.y)));
    while (this.high < 4 && h > 12 + 8 * this.high) this.high++;
    while (this.high > 0 && h < 6 + 8 * (this.high - 1)) this.high--;
    this.env.shadowRange = Math.max(N, Math.min(N * (1 + 0.2 * this.high), far / 0.97));
    TU.uFarC.value.z = far; TU.uFarC.value.w = 0.95 * 2 * this.env.shadowRange / this.env.sun.shadow.mapSize.x;
  }
  // Once a frame, before the scene is drawn. busy: the near map is drawn in this frame and not in the next, so the slice
  // can wait for that one.
  update(dt, focus, busy = false) {
    const env = this.env, sun = env.sun, dir = env.shadowDir, F = this.front, P = this._focus;
    const step = Math.hypot(focus.x - P.x, focus.z - P.y), cut = this.first || step > CUT || dir.dot(this._dir) < JUMP;
    P.set(focus.x, focus.z); this._dir.copy(dir); this.t -= dt;
    this.sunK = THREE.MathUtils.smoothstep(sun.intensity, FAINT[0], FAINT[1]);
    if (!this.on || this.sunK <= 0) { F.valid = this.first = false; this.job = null; this.k = 0; return; }
    // made for somewhere else, or for another time of day: it fades out, and a new one fades in
    const off = (m) => Math.hypot(focus.x - m.x, focus.z - m.z) > MARGIN * 1.5 || dir.dot(m.dir) < JUMP;
    const stale = !F.valid || off(F);
    if (cut && stale) this.k = 0;
    this.k = Math.min(1, Math.max(0, this.k + dt * (stale ? -3 : 1.5)));
    if (this.job && off(this.back)) this.job = null;                    // (what is being drawn is no use any more either)
    // In a fast flight (the title's, to a place just picked) every map would be out of date before it is done: the next
    // one is made on arrival.
    if (!this.job && (cut || step * 40 < MARGIN * 1.5)) {
      if (!stale && this.t <= 0) { this.t = 1.5; this.n = this.count(); }
      if (stale || Math.hypot(focus.x - F.x, focus.z - F.z) > MARGIN * 0.45 || dir.dot(F.dir) < sunStep(dir.y) || (this.n !== undefined && this.n !== F.built)) this.begin(focus, dir, cut && stale);
    }
    if (this.job && (!busy || this.job.now)) this.slice();
  }
  begin(focus, dir, now) {
    const B = this.back, cam = this.cam, R = this.reach + MARGIN, s = dir.y, c = Math.sqrt(1 - s * s), N = this.size;
    // the map's axes, as the near map has them: X level, Y up the picture, both square to the sun
    const X = this.uCrown.uX.value.set(dir.z, 0, -dir.x).normalize(), Y = this.uCrown.uY.value.crossVectors(dir, X);
    this.uCrown.uDir.value.copy(dir); B.dir.copy(dir); B.x = focus.x; B.z = focus.z; B.ref = TU.uTerrainRef.value;
    // Only as tall as the ground in reach needs with the sun this low, plus what the tallest walls stick up: at sunset the
    // same texels then lie several times closer together. Locked to whole texels, so edges do not crawl from map to map.
    const u = focus.x * X.x + focus.z * X.z, v = focus.x * Y.x + focus.z * Y.z;
    const vh = 2 * R * s + (TALL + 30) * c, tu = 2 * R / N, tv = vh / N;
    const u0 = Math.round((u - R) / tu) * tu, v0 = Math.round((v - R * s - 15 * c + B.ref * c) / tv) * tv - B.ref * c;
    const w = focus.x * dir.x + focus.z * dir.z, w1 = w + R * c + Math.min(TALL * c / s, 500) * c + TALL * s, w0 = w - R * c - 40;
    cam.left = 0; cam.right = 2 * R; cam.bottom = 0; cam.top = vh; cam.near = 0; cam.far = w1 - w0; cam.updateProjectionMatrix();
    cam.matrixWorld.makeBasis(X, Y, dir).setPosition(X.x * u0 + Y.x * v0 + dir.x * w1, Y.y * v0 + dir.y * w1, X.z * u0 + Y.z * v0 + dir.z * w1);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    B.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // depth bias: a wall may lie this far behind what stands in the map before it counts as shaded (tree crowns are flat
    // patches, thin roofs are in it with both sides)
    B.bias = 0.9 / (w1 - w0);
    this.plant();
    this.n = this.count();
    if (this.n !== this.listN) { this.list = this.candidates(); this.listN = this.n; }
    // now: the picture is a new one altogether (a trip, the clock set): all of it at once, or it would lack its shadows
    this.job = { ...this.casters(u0, v0, 2 * R, vh, X, Y), k: 0, i: 0, now, built: this.n, first: true };
  }
  // every mesh of the campus that may go into the map: what it is, where, how big, and which material draws it. Made anew
  // when a landmark is finished or a stand-in taken away; who is in view of the sun is picked from it for each map.
  candidates() {
    const out = [], v = this._v;
    const see = (o) => {
      if (o.isMesh && o.castShadow && !o.isSkinnedMesh) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry;
        let sp = o.isInstancedMesh ? o.boundingSphere : g.boundingSphere;
        if (sp === null) { if (o.isInstancedMesh) o.computeBoundingSphere(); else g.computeBoundingSphere(); sp = o.isInstancedMesh ? o.boundingSphere : g.boundingSphere; }
        const e = o.matrixWorld.elements, r = sp.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
        if (r >= MIN_R && !m.transparent && !(m.alphaTest > 0) && this.sizeable(o)) {
          v.copy(sp.center).applyMatrix4(o.matrixWorld);
          out.push({ o, x: v.x, y: v.y, z: v.z, r, k: (m.side === THREE.DoubleSide ? 3 : 0) + (!o.isInstancedMesh ? 0 : o.instanceColor === null ? 1 : 2) });
        }
      }
      for (const k of o.children) see(k);
    };
    for (const top of this.scene.children) if (top.visible && (top.name === 'buildings' || top.name === 'standins' || top.name.startsWith('landmark:'))) see(top);   // (a landmark is hidden until it is finished)
    return out;
  }
  // those the map takes in, material by material (ends: where each one's end)
  casters(u0, v0, uw, vh, X, Y) {
    const by = this.mats.map(() => []);
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const c of this.list) {
      const a = c.x * X.x + c.y * X.y + c.z * X.z - u0, b = c.x * Y.x + c.y * Y.y + c.z * Y.z - v0;
      if (a > -c.r && a < uw + c.r && b > -c.r && b < vh + c.r && shown(c.o)) by[c.k].push(c.o);
    }
    let n = 0; return { list: by.flat(), ends: by.map((l) => n += l.length) };
  }
  // instanced meshes by the size of one piece: window trim, bricks and seats are nothing from here, columns and roofs are
  sizeable(o) {
    if (!o.isInstancedMesh) return true;
    if (o.name.startsWith('bdetail')) return false;
    if (o.__farBig === undefined) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const a = o.instanceMatrix.array; let k = 0;
      for (let i = 0; i < Math.min(o.count, 8) * 16; i += 16) k = Math.max(k, Math.hypot(a[i], a[i + 1], a[i + 2]), Math.hypot(a[i + 4], a[i + 5], a[i + 6]), Math.hypot(a[i + 8], a[i + 9], a[i + 10]));
      o.__farBig = g.boundingSphere.radius * k >= 1.5;
    }
    return o.__farBig;
  }
  // draw the next slice of the map being made
  slice() {
    const J = this.job, B = this.back, r = this.r, fake = this.fake, kids = fake.children, ref = TU.uTerrainRef.value, prevRT = r.getRenderTarget(), auto = r.autoClear;
    TU.uTerrainRef.value = B.ref; r.autoClear = false; r.setRenderTarget(B.rt);
    let ok = false;
    try {
      if (J.first) { r.clear(true, true, false); J.first = false; }
      let left = J.now ? Infinity : this.tris, n = J.now ? Infinity : this.meshes;
      do {
        kids.length = 0;
        while (J.k < J.ends.length && J.i >= J.ends[J.k]) J.k++;
        if (J.k < J.ends.length) {
          while (J.i < J.ends[J.k] && n > 0 && left > 0) {
            const o = J.list[J.i++]; if (!o.parent) continue;            // (a stand-in taken away since)
            const g = o.geometry, t = Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1);
            kids.push(o); n--; left -= t; this.stats.tris += t;
          }
          fake.overrideMaterial = this.mats[J.k];
        } else { kids.push(this.crowns); fake.overrideMaterial = null; J.done = true; }
        this.stats.meshes += kids.length; this.stats.slices++;
        this.drawKids();
      } while (!J.done && n > 0 && left > 0);
      ok = true;
    } finally {   // (never leave the renderer drawing into the map; and a map that cannot be drawn is not tried again)
      kids.length = 0; fake.overrideMaterial = null;
      r.setRenderTarget(prevRT); r.autoClear = auto; TU.uTerrainRef.value = ref;
      if (!ok) this.on = false;
    }
    if (J.done) {
      B.valid = true; B.built = J.built; this.stats.maps++; this.job = null; this.first = false;
      this.back = this.front; this.front = B;
      if (J.now) this.k = 1;
    }
  }
  // (a caster's own children are in the list themselves: hide them from the walk for this draw)
  drawKids() {
    const kids = this.fake.children, held = [];
    for (const o of kids) if (o.children.length) { held.push(o, o.children); o.children = []; }
    try { this.r.render(this.fake, this.cam); } finally { for (let i = 0; i < held.length; i += 2) held[i].children = held[i + 1]; }
  }
  // for the scene about to be drawn: from the near map's coordinates to the far map's. The land is drawn relative to the
  // player's height, which has moved on since this map was made: the difference goes in between.
  bind(sun, scene) {
    const F = this.front, P = TU.uFarP.value;
    TU.uMoonK.value = scene === this.scene ? 1 - Math.min(1, sun.intensity) : 0;   // (contact shading: env.js)
    if (scene !== this.scene || !F.valid || this.k <= 0) { P.x = 0; return; }
    P.set(this.k * this.sunK, this.size, F.bias, this.reach); TU.uFarC.value.x = this._focus.x; TU.uFarC.value.y = this._focus.y;
    TU.uFarMap.value = F.rt.depthTexture;
    TU.uFarXf.value.copy(F.m).multiply(this._lift.makeTranslation(0, TU.uTerrainK.value * (TU.uTerrainRef.value - F.ref), 0)).multiply(this._inv.copy(sun.shadow.matrix).invert());
  }
}
