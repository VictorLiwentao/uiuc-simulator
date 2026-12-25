// Sky, sun, time of day, fog and image-based light. One shared uniform set (U) drives every material.
import * as THREE from 'three';
import { LAT0, LON0 } from './config.js';
import { TU } from './terrain.js';

const lin = (hex) => new THREE.Color(hex); // THREE.Color(hex) converts sRGB hex -> linear working space

// Keyframes keyed by sun elevation (degrees). Colours are display colours (what the eye should see).
// si: the sun's strength, env: the sky's light. With the sun low (all day long in December) most of the ground lies in
// shade and the sky light is all it gets: by nature about half of what a level lawn receives at 8 degrees, a third at 15.
const KEYS = [
  { el: -18, top: '#04091a', mid: '#0a1531', hor: '#17254a', horSun: '#1b2a50', sun: '#9fb2e6', si: 0.0, env: 0.45, fog: 0.00055, night: 1.0, cloud: '#1a2440' },
  { el: -9, top: '#0b1a3b', mid: '#1f3463', hor: '#475b88', horSun: '#6b6890', sun: '#ffb184', si: 0.0, env: 0.55, fog: 0.0005, night: 0.9, cloud: '#3a4468' },
  { el: -3, top: '#1b3263', mid: '#41609a', hor: '#c48c7c', horSun: '#f5965a', sun: '#ff8d55', si: 0.5, env: 0.95, fog: 0.0005, night: 0.55, cloud: '#d0826e' },
  { el: 2, top: '#2b4f8a', mid: '#7590bb', hor: '#f2b27e', horSun: '#ffa552', sun: '#ffaa60', si: 3.6, env: 1.45, fog: 0.00052, night: 0.15, cloud: '#ffb070' },
  { el: 9, top: '#35619f', mid: '#8ea6c6', hor: '#f3c690', horSun: '#ffc078', sun: '#ffc283', si: 5.2, env: 1.45, fog: 0.00048, night: 0.0, cloud: '#ffd7a8' },
  { el: 20, top: '#3a6db2', mid: '#8fb1d6', hor: '#e3dccb', horSun: '#f6dfb8', sun: '#ffe2b8', si: 5.0, env: 1.25, fog: 0.00034, night: 0.0, cloud: '#fff4e4' },
  { el: 50, top: '#2f6ac0', mid: '#7fafe2', hor: '#c9dbe8', horSun: '#e7edef', sun: '#fff8ee', si: 4.8, env: 1.12, fog: 0.00028, night: 0.0, cloud: '#ffffff' },
];

// Shared uniforms (plain objects so cloneUniforms keeps references).
export const U = {
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() },
  uSkyTop: { value: new THREE.Color() },
  uSkyMid: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uHorizonSun: { value: new THREE.Color() },
  uCloudCol: { value: new THREE.Color() },
  uFogP: { value: new THREE.Vector4(0.0004, 0.00012, 1 / 40, 0.9) }, // dist density, height density, falloff, max
  uNight: { value: 0 },
  uTime: { value: 0 },
  uNoise: { value: null },
  uCamPos: { value: new THREE.Vector3() },
  uWind: { value: new THREE.Vector2(1, 0.3) },
  uSnow: { value: 0 },   // snow lying on up-facing surfaces, 0..1
  uWet: { value: 0 },    // rain-wet surfaces, 0..1
  uCover: { value: 0.35 }, // cloud cover for the sky, 0..1 (0.35 = the fair golden-hour sky)
  uFlash: { value: 0 },  // lightning
  uSkyFog: { value: 0 }, // fog swallowing the sky, 0..1
  uSkyAlpha: { value: 1 }, // 0 only while post-processing runs (marks sky pixels); 1 on the direct path
  uNightG: { value: 0 },   // night vision: dim surfaces lose colour and shift blue (0 by day)
  // light from the lamps around the player (lamps.js): a map over the window uLampWin (centre x, z, 1 / size in metres)
  uLampMap: { value: null }, uLampWin: { value: new THREE.Vector3(0, 0, 1 / 768) }, uLampK: { value: 0 },
  uLampCol: { value: new THREE.Color('#ffcf98') },
};

// ---------------------------------------------------------------- global fog chunks (direction-aware)
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
  varying float vFogDepth; varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vec4 fogWP = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    fogWP = instanceMatrix * fogWP;
  #endif
  fogWP = modelMatrix * fogWP;
  vFogWorld = fogWP.xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;
  uniform vec3 uHorizonSun; uniform vec3 uSunDir; uniform vec4 uFogP; uniform vec3 uCamPos; uniform float uNightG;
  uniform sampler2D uLampMap; uniform vec3 uLampWin; uniform float uLampK; uniform vec3 uLampCol; uniform float uFogHdr;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  vec3 fogHorizon(vec3 dir) {
    vec2 a = normalize(dir.xz + 1e-5); vec2 b = normalize(uSunDir.xz + 1e-5);
    float t = pow(max(dot(a, b), 0.0), 4.0);
    return mix(fogColor, uHorizonSun, t);
  }
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  if (uNightG > 0.0) {
    // night vision (the Purkinje shift): in the dark the eye sees in blue-grey; what a lamp or a flashlight lights keeps
    // its colour. This runs after tone mapping on the direct path and before it under post-processing, hence two ranges.
    float nl = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    #ifdef TONE_MAPPING
      float sc = 1.0 - smoothstep(0.1, 0.5, nl);
    #else
      float sc = 1.0 - smoothstep(0.012, 0.22, nl);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, nl * vec3(0.86, 1.0, 1.28), uNightG * sc);
  }
  {
    vec3 fv = vFogWorld - uCamPos; float fd = length(fv);
    float dens = uFogP.x > 0.0 ? uFogP.x : 0.0004;
    float f1 = 1.0 - exp(-dens * fd);
    float k = max(uFogP.z, 1e-4); float dy = fv.y;
    float hInt = abs(dy) > 0.05 ? (exp(-k * max(uCamPos.y, 0.0)) - exp(-k * max(vFogWorld.y, 0.0))) / (k * dy) * fd : exp(-k * max(uCamPos.y, 0.0)) * fd;
    float f2 = 1.0 - exp(-uFogP.y * hInt);
    float fogCap = mix(uFogP.w > 0.0 ? uFogP.w : 0.9, 1.0, smoothstep(2500.0, 9000.0, fd));
    float fogFactor = min(1.0 - (1.0 - f1) * (1.0 - f2), fogCap);
    vec3 fc = uFogP.x > 0.0 ? fogHorizon(fv / max(fd, 1e-3)) : fogColor;
    vec3 g = vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, g, 0.18 * fogFactor);
    // On the direct path this mixes finished screen colours. Under post-processing the colours are still raw light, where
    // the same share of haze swamps everything dark (High looked milky from the air next to Low), so there most of it is
    // mixed in square-root space, close to what the eye sees. (All of it, and far trees stood out like paper cut-outs.)
    vec3 hazy = mix(gl_FragColor.rgb, fc, fogFactor);
    if (uFogHdr > 0.0) { fc *= uFogHdr; hazy = mix(gl_FragColor.rgb, fc, fogFactor); vec3 m = mix(sqrt(max(gl_FragColor.rgb, 0.0)), sqrt(fc), fogFactor); hazy = mix(hazy, m * m, 0.6); }
    gl_FragColor.rgb = hazy;
  }
#endif`;

// Lamp light (lamps.js): every lamp near the player is drawn into uLampMap (ground illuminance, × head height,
// × direction to the lamp). Lit materials add it as diffuse light: full on the ground, on walls and people facing a
// lamp, next to nothing above the lamp heads (vFogWorld.y is height above the local ground: the terrain lift is not in it).
// (nightTint: colours are painted for sunshine, and a lamp or a torch turned lawns neon and brick to embers: by night
// they are a little greyer, greens the most)
THREE.ShaderChunk.common += `
vec3 nightTint( vec3 c ) { float m = max( c.r, c.b ); return mix( c, vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c.g > m ? 0.14 + min( 0.24, 1.2 * ( c.g - m ) / c.g ) : 0.14 ); }
`;
THREE.ShaderChunk.lights_fragment_end += `
#if defined( USE_FOG ) && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) )
  if (uLampK > 0.0) {
    vec2 luv = (vFogWorld.xz - uLampWin.xy) * uLampWin.z + 0.5;
    vec2 le = min(luv, 1.0 - luv);
    float lw = smoothstep(0.0, 0.08, min(le.x, le.y));
    if (lw > 0.0) {
      vec4 lm = texture2D(uLampMap, luv);
      if (lm.r > 0.002) {
        float lhy = lm.g / lm.r;
        float lhk = 1.0 - smoothstep(lhy - 0.4, max(lhy + 1.4, 6.0), vFogWorld.y);   // (a name above a door still catches the light over it)
        vec3 lnW = transpose(mat3(viewMatrix)) * normal;
        // up-facing surfaces near the head's height (tree canopies, awnings) meet its light at a grazing angle
        float lup = 1.0 - 0.8 * smoothstep(0.2 * lhy, 0.9 * lhy, vFogWorld.y);
        float lf = max(lnW.y, 0.0) * lup + 0.8 * max(dot(lnW.xz, lm.ba / lm.r), 0.0) + 0.08;
        reflectedLight.directDiffuse += uLampCol * (lm.r * uLampK * lw * lhk * min(lf, 1.2)) * BRDF_Lambert(nightTint(material.diffuseColor));
      }
    }
    // Out on the campus the picture is exposed for the dark: where lamps and torch meet on a pale wall or a white door
    // the light eases off toward white, as it does for an eye, instead of burning out.
    #if NUM_SPOT_LIGHTS > 0
    vec3 dd = reflectedLight.directDiffuse;
    reflectedLight.directDiffuse = dd / (1.0 + 0.45 * uLampK * max(dd.r, max(dd.g, dd.b)));
    #endif
  }
#endif
`;

// Hook a material so the fog uniforms are shared references. Chains any existing onBeforeCompile.
let fogKeyN = 0;
export function fogify(mat, extra) {
  const prev = mat.onBeforeCompile;
  // Every patched material needs its own program cache key, or three.js would share one compiled program
  // between materials whose onBeforeCompile wrappers have identical source text.
  const key = 'fog:' + (extra ? hashStr(extra.toString()) : 'plain') + ':' + (prev && prev.toString ? hashStr(prev.toString()) : '');
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader, renderer) => {
    shader.uniforms.uHorizonSun = U.uHorizonSun;
    shader.uniforms.uSunDir = U.uSunDir;
    shader.uniforms.uFogP = U.uFogP;
    shader.uniforms.uCamPos = U.uCamPos;
    shader.uniforms.uSnow = U.uSnow; shader.uniforms.uWet = U.uWet; shader.uniforms.uNightG = U.uNightG;
    shader.uniforms.uLampMap = U.uLampMap; shader.uniforms.uLampWin = U.uLampWin; shader.uniforms.uLampK = U.uLampK; shader.uniforms.uLampCol = U.uLampCol;
    if (prev) prev.call(mat, shader, renderer);
    if (extra) extra(shader);
  };
  return mat;
}

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

// ---------------------------------------------------------------- sky light in the shade
// On its own the sky map lights shaded ground strong blue (pale paving in a building's shadow came out about
// (89, 117, 154)). Real shade also takes bounce off the sunlit ground and walls around it, so by day part of the
// sky light is greyed toward a faintly warm neutral; night keeps its blue. uIblGrey rides on the terrain
// uniforms, which every material receives.
TU.uIblGrey = { value: 0 };
THREE.ShaderChunk.common += '\nuniform float uIblGrey;\n';
// (the light is greyed, not what the surface makes of it: brick stays red and grass green. Rough surfaces mirror the
// same blue sky a little, dark asphalt mostly that, so their share is greyed too; glass and polished stone keep it)
THREE.ShaderChunk.lights_fragment_end = `
#if defined( RE_IndirectDiffuse )
	{ const vec3 W = vec3( 0.2126, 0.7152, 0.0722 ), N = vec3( 1.03, 1.0, 0.96 );
	  irradiance = mix( irradiance, dot( irradiance, W ) * N, uIblGrey );
	  iblIrradiance = mix( iblIrradiance, dot( iblIrradiance, W ) * N, uIblGrey );
	#if defined( RE_IndirectSpecular ) && defined( STANDARD )
	  radiance = mix( radiance, dot( radiance, W ) * N, uIblGrey * smoothstep( 0.45, 0.8, material.roughness ) );
	#endif
	}
#endif
` + THREE.ShaderChunk.lights_fragment_end + `
#if defined( RE_IndirectDiffuse )
	reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, vec3( dot( reflectedLight.indirectDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) ) ), 0.4 * uIblGrey );   // (colours are a little quieter in the shade)
#endif
`;

// ---------------------------------------------------------------- how much of a surface's light casts no shadow
// Under post-processing every opaque lit surface writes it into alpha, from 1 (none) to 0.5 (all of it): ambient
// occlusion (postfx.js) dims just that part, so contact shading never eats into sunlight or glowing windows. Sky light
// counts whole, sunlight a quarter. Lamps and the moon throw no shadows in this game, so by night contact shading is all that puts feet and
// posts on the ground: they count in part (uMoonK: 1 when the campus's directional light is the moon, sunshadow.js).
// uSkyShare is 0 on the direct path, where alpha stays 1. SKY_SHARE is set by postfx.js where there may be
// post-processing at all: the other presets do not even carry the sums.
TU.uSkyShare = { value: 0 }; TU.uFogHdr = { value: 0 };   // (for the haze: 0 on the direct path; under post-processing 1 over what the exposure is lifted by: the haze is the sky's colour, and the sky is not exposed)
TU.uMoonK = { value: 0 };
THREE.ShaderChunk.common += '\nuniform float uSkyShare, uMoonK;\n';
{
  const C = THREE.ShaderChunk, sun = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', next = '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )', out = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
  if (!C.lights_fragment_begin.includes(sun) || !C.lights_fragment_begin.includes(next) || !C.opaque_fragment.includes(out)) throw new Error('env: three.js changed its light loops');
  C.lights_fragment_begin = C.lights_fragment_begin
    .replace(sun, `#ifdef SKY_SHARE
  vec3 sunLit = - reflectedLight.directDiffuse - reflectedLight.directSpecular;
#endif
${sun}`)
    .replace(next, `#ifdef SKY_SHARE
  sunLit = ( sunLit + reflectedLight.directDiffuse + reflectedLight.directSpecular ) * ( 1.0 - uMoonK );
#endif
${next}`);
  C.opaque_fragment = C.opaque_fragment.replace(out, `
#if defined( SKY_SHARE ) && defined( OPAQUE ) && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) )
  { const vec3 W = vec3( 0.2126, 0.7152, 0.0722 );
    vec3 bare = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular + max( 0.6 * ( reflectedLight.directDiffuse + reflectedLight.directSpecular ) - 0.35 * sunLit, 0.0 );
    diffuseColor.a = 1.0 - 0.5 * uSkyShare * clamp( dot( bare, W ) / max( dot( outgoingLight, W ), 1e-4 ), 0.0, 1.0 ); }
#endif
${out}`);
}

// ---------------------------------------------------------------- the player's torch and soft light (nightlight.js)
// Both stand within metres of what they light. As three.js draws them, the torch's mirror image in a window is thousands
// of times brighter than white (bloom made a white panel of it), a pale wall a few steps away burns out, and the soft
// light above the player glints in every car roof and pane. So in the campus scene (the only one with a spotlight; the
// rooms' own point lights stay as they are): the torch's cone falls away as a bell, from a neutral core to a warm rim;
// its highlight is squeezed to a small soft glint; and the soft light has no highlight. Where neither light reaches,
// and by day, none of this runs.
{
  const C = THREE.ShaderChunk, call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const at = C.lights_fragment_begin.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )'), i0 = C.lights_fragment_begin.indexOf(call), i1 = C.lights_fragment_begin.indexOf(call, at), i2 = C.lights_fragment_begin.indexOf('getDirectionalLightInfo');
  if (i0 < 0 || at < i0 || i1 < at || i2 < i1) throw new Error('env: three.js changed its light loops');
  const b = C.lights_fragment_begin;
  C.lights_fragment_begin = b.slice(0, i0) + `#if NUM_SPOT_LIGHTS > 0
		if ( directLight.visible ) {
			vec3 s0 = reflectedLight.directSpecular;
			${call}
			reflectedLight.directSpecular = s0;
		}
		#else
		${call}
		#endif` + b.slice(i0 + call.length, i1) + `if ( directLight.visible ) {
			vec3 d0 = reflectedLight.directDiffuse, s0 = reflectedLight.directSpecular;
			float core = smoothstep( spotLight.coneCos, 1.0, dot( directLight.direction, spotLight.direction ) );
			directLight.color *= core * mix( vec3( 1.0, 0.8, 0.56 ), vec3( 1.0 ), core );
			${call}
			vec3 d = reflectedLight.directDiffuse - d0, s = reflectedLight.directSpecular - s0;
			float sm = max( s.r, max( s.g, s.b ) );
			reflectedLight.directDiffuse = d0 + nightTint( d );
			reflectedLight.directSpecular = s0 + s * ( 1.7 / ( sm + 60.0 ) );
		}` + b.slice(i1 + call.length);
}

// ---------------------------------------------------------------- noise texture (value lattice, read with texelFetch)
export function makeNoiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  let s = 1234567;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(rnd() * 256);
  // smooth a copy into the G/B/A channels at larger scales for cheap fbm
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------- sun position (simple solar formula)
export function sunPosition(hour, dayOfYear = 268, utcOffset = -5) {
  const rad = Math.PI / 180;
  const decl = 23.44 * Math.sin(2 * Math.PI * (284 + dayOfYear) / 365) * rad;
  const B = 2 * Math.PI * (dayOfYear - 81) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // minutes
  const tzMeridian = 15 * utcOffset; // default CDT, UTC-5
  const solar = hour + (4 * (LON0 - tzMeridian) + eot) / 60;
  const H = 15 * (solar - 12) * rad;
  const phi = LAT0 * rad;
  const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
  const el = Math.asin(sinEl);
  let cosAz = (Math.sin(decl) - sinEl * Math.sin(phi)) / (Math.cos(el) * Math.cos(phi));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (H > 0) az = 2 * Math.PI - az;
  // +x east, +z south
  return { el: el / rad, az: az / rad, dir: new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) };
}

// Night visibility (Settings): after dark the eye adapts, so the scene gets more moonlight, more sky light and a little
// more exposure. The sky is never tone mapped, so it stays dark and the night still reads as night; only the ground,
// walls, people and props come up out of the black. Values are the extra at full night (scaled by uNight).
//   moon: moonlight intensity · env: added sky-light (IBL) intensity · exp: exposure gain · fill: the player's soft light
//   town: the glow of the town round about, on walls (see where the sky's light is made)
export const NIGHT_VIS = {
  natural: { label: 'Natural', moon: 0.55, env: 0.35, exp: 0.12, fill: 0.6, town: 0.06 },
  balanced: { label: 'Balanced', moon: 0.85, env: 0.8, exp: 0.26, fill: 1, town: 0.11 },
  bright: { label: 'Bright', moon: 1.3, env: 1.7, exp: 0.55, fill: 1.35, town: 0.17 },
};

function sampleKeys(el) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  if (el <= a.el) b = a; else if (el >= b.el) a = b;
  else for (let i = 0; i < KEYS.length - 1; i++) if (el >= KEYS[i].el && el <= KEYS[i + 1].el) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const t = a === b ? 0 : (el - a.el) / (b.el - a.el);
  const c = (k) => lin(a[k]).lerp(lin(b[k]), t);
  const n = (k) => a[k] + (b[k] - a[k]) * t;
  return { top: c('top'), mid: c('mid'), hor: c('hor'), horSun: c('horSun'), sun: c('sun'), cloud: c('cloud'),
    si: n('si'), env: n('env'), fog: n('fog'), night: n('night') };
}

// ---------------------------------------------------------------- sky dome
const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform vec3 uSkyTop, uSkyMid, uHorizon, uHorizonSun, uSunDir, uSunCol, uCloudCol;
uniform float uNight, uTime; uniform sampler2D uNoise; uniform float uCover, uFlash, uSkyFog, uSkyAlpha, uTown;
varying vec3 vDir;
float n2(vec2 p){ return texture2D(uNoise, p).r; }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s += a*texture2D(uNoise, p).r; p = p*2.03 + vec2(0.17,0.31); a*=0.5; } return s / 0.97; }
float hash3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec2 a = normalize(d.xz + 1e-5); vec2 b = normalize(uSunDir.xz + 1e-5);
  float toSun = pow(max(dot(a,b),0.0), 4.0);
  vec3 hor = mix(uHorizon, uHorizonSun, toSun);
  vec3 col;
  if (h < 0.0) col = hor * mix(1.0, 0.82, smoothstep(0.0, -0.3, h));
  else if (h < 0.2) col = mix(hor, uSkyMid, smoothstep(0.0, 0.2, h));
  else col = mix(uSkyMid, uSkyTop, smoothstep(0.2, 0.9, h));
  float away = 0.5 - 0.5*dot(a,b);
  col *= 1.0 - 0.08*away*smoothstep(0.0,0.5,h);
  float c = max(dot(d, uSunDir), 0.0);
  float day = 1.0 - uNight;
  col += uSunCol * (0.22*pow(c, 6.0) + 0.4*pow(c, 60.0)) * day;
  float disc = smoothstep(0.99955, 0.99975, c) * step(-0.02, uSunDir.y);
  // clouds on a plane above
  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.1) * 0.016 + vec2(uTime*0.00025, uTime*0.0001);
    float cl = fbm(uv);
    float ov = smoothstep(0.55, 1.0, uCover);
    cl = smoothstep(0.445 - (uCover - 0.35) * 0.6, 0.78 - max(uCover - 0.35, 0.0) * 0.5, cl) * smoothstep(0.0, 0.12, h);
    cl = max(cl, ov * 0.85 * smoothstep(0.0, 0.08, h));
    float lit = mix(0.55 + 0.45*pow(c, 2.0) + 0.25*(1.0-h), 0.75 + 0.2*(1.0-h), ov);
    vec3 ccol = mix(uSkyMid*1.05, uCloudCol, lit) ;
    ccol = mix(ccol, uSkyTop*0.6 + uCloudCol*0.15, uNight*0.8);
    col = mix(col, ccol, cl*0.85);
    disc *= 1.0 - cl;
    // stars
    if (uNight > 0.3) {
      vec3 sp = floor(d*420.0);
      float st = step(0.9993, hash3(sp)) * smoothstep(0.05, 0.4, h) * (1.0 - cl);
      col += vec3(st) * (uNight - 0.3) * 1.2;
    }
  }
  col += uSunCol * disc * 3.0 * day;
  col = mix(col, hor * 1.05, uSkyFog * (1.0 - 0.35 * smoothstep(0.0, 1.0, h)));
  col += vec3(0.75, 0.8, 1.0) * uFlash * (0.5 + 0.5 * smoothstep(-0.1, 0.4, h));
  col += vec3(1.0, 0.87, 0.72) * uTown * exp(-abs(h) * 4.0);
  gl_FragColor = vec4(col, uSkyAlpha); // alpha 0 marks sky for the post pass (never tone mapped)
  #include <colorspace_fragment>
}`;

export class Environment {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene;
    this.hour = 17.92; this.hold = true; this.clockSpeed = 1 / 60; // game hours per real second when not held (1 min/s)
    this.real = false; this.doy = 268; this.utcOff = -5; this.realT = 0; // real Champaign clock
    this.wx = { cover: 0.35, fog: 1, snow: 0, flash: 0 }; // set by Weather each frame
    this.lastEnvCover = 0.35; this.lastEnvSnow = 0; this.envCool = 0;
    this.setNightVis(localStorage.getItem('uiuc.nightvis') || 'balanced', false);
    U.uNoise.value = makeNoiseTexture(256);
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uTown: { value: 0 } }, vertexShader: SKY_VS, fragmentShader: SKY_FS,
      side: THREE.BackSide, depthWrite: false, depthTest: true, toneMapped: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.skyMat);
    this.sky.scale.setScalar(9000); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    scene.add(this.sky);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera;
    this.shadowRange = 110; this.shadowDir = new THREE.Vector3(0, 1, 0);   // (sunshadow.js sets the range by preset, and draws a second map beyond it)
    sc.near = 1; sc.far = 900;
    this.sun.shadow.mapSize.set(2048, 2048);
    // Depth bias in metres over the shadow camera's depth range. It was -0.00025 (22 cm): anything less than that behind
    // a caster counted as lit, so shaded inside corners showed a bright strip of sun down the corner and window reveals
    // lit up inside their recesses. 3.6 cm is plenty: the map holds back faces (three.js draws the side away from the
    // light), so a lit face is never compared with itself; at Low, Medium and High from noon to 18:20 no acne appeared.
    // The normal offset stays at 0.5 m: tree crowns rely on it (their leaves are double-sided and in the map, and a
    // smaller offset darkens them markedly). What is left at an inside corner is the soft filter's own reach, about two
    // texels: a hairline at High, a soft band of about 20 cm at Low.
    this.sun.shadow.bias = -0.036 / (sc.far - sc.near); this.sun.shadow.normalBias = 0.5;
    scene.add(this.sun); scene.add(this.sun.target);

    this.moon = new THREE.DirectionalLight(0x9fb2e6, 0);
    this.moon.position.set(-0.4, 0.8, 0.45).multiplyScalar(100);
    scene.add(this.moon);

    scene.fog = new THREE.FogExp2(0xcccccc, 0.0004);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.skyMat);
    envSky.scale.setScalar(100);
    this.envScene.add(envSky);
    // ground bounce: a warm disc below the horizon so IBL from below isn't sky-blue
    this.groundMat = new THREE.MeshBasicMaterial({ color: 0x6a6450, side: THREE.DoubleSide, toneMapped: false });
    const gd = new THREE.Mesh(new THREE.CircleGeometry(95, 32), this.groundMat);
    gd.rotation.x = -Math.PI / 2; gd.position.y = -3; this.envScene.add(gd);
    this.lastEnvEl = 999; this.envRT = null;
    this.state = null;
    this.update(0, new THREE.Vector3());
  }

  setHour(h) { this.hour = ((h % 24) + 24) % 24; this.lastEnvEl = 999; this.slide = this.goal = null; }
  setNightVis(k, persist = true) {
    if (!NIGHT_VIS[k]) k = 'balanced';
    this.nightVis = k; this.nv = NIGHT_VIS[k]; this.lastEnvEl = 999;   // (its town glow is in the sky's light: make that again)
    if (persist) localStorage.setItem('uiuc.nightvis', k);
  }
  // clock: 'golden' (held), 'pass' (runs at a minute a second), 'real' (Champaign time now)
  setClock(mode) {
    this.real = mode === 'real'; this.hold = mode === 'golden'; this.slide = this.goal = null;
    if (mode === 'golden') { this.setHour(17.92); this.doy = 268; this.utcOff = -5; }
    if (mode === 'pass') { this.doy = 268; this.utcOff = -5; }
    if (this.real) this.syncReal();
    this.lastEnvEl = 999;
  }
  clockMode() { return this.goal ? this.goal.clock : this.real || this.slide ? 'real' : this.hold ? 'golden' : 'pass'; }
  // somebody else's clock (a friends' room, social/room.js), or your own again: the sun goes there in so many seconds, the short way round
  follow(clock, hour, sec = 0) {
    const a = { hour: this.hour, doy: this.doy, off: this.utcOff }; this.setClock(clock); if (clock !== 'real') this.setHour(hour); if (!(sec > 0)) return;
    const b = { hour: this.hour, doy: this.doy, off: this.utcOff }; this.goal = { clock, a, b, d: (b.hour - a.hour + 36) % 24 - 12, t: 0, sec }; this.hour = a.hour;
  }
  followOn(dt) {
    const G = this.goal; G.t += dt; if (G.clock === 'pass') { G.d += dt * this.clockSpeed; G.b.hour += dt * this.clockSpeed; } const u = Math.min(1, G.t / G.sec), k = u * u * (3 - 2 * u); this.hour = (G.a.hour + G.d * k + 24) % 24; this.doy = G.b.doy; this.utcOff = G.b.off; this.lastEnvEl = 999;
    if (u >= 1) { this.goal = null; if (this.real) this.syncReal(); }
  }
  // to Champaign's own time in so many seconds instead of at once: the sun goes over (or back) to where it is, by the way
  // that has no night in it if there is one. The date and the offset go along, or the sun would jump at the end
  glide(sec) {
    const a = { hour: this.hour, doy: this.doy, off: this.utcOff }; this.syncReal(); const on = (this.hour - a.hour + 24) % 24;
    this.slide = { ...a, t: 0, sec, back: this.hour > 5.5 && this.hour < a.hour, on }; this.hour = a.hour; this.doy = a.doy; this.utcOff = a.off;
  }
  slideOn(dt) {
    const S = this.slide; S.t += dt; if (S.t >= S.sec) { this.setClock('real'); return; }
    const u = S.t / S.sec, k = u * u * (3 - 2 * u); this.syncReal(); let dd = this.doy - S.doy; if (dd > 182) dd -= 365; else if (dd < -182) dd += 365;
    this.hour = (S.hour + (S.back ? S.on - 24 : S.on) * k + 24) % 24; this.doy = (S.doy + dd * k + 365) % 365; this.utcOff = S.off + (this.utcOff - S.off) * k;
  }
  syncReal() {
    const now = new Date();
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(now).filter(x => x.type !== 'literal').map(x => [x.type, +x.value]));
    const hr = p.hour % 24;
    this.hour = hr + p.minute / 60 + p.second / 3600;
    this.doy = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 864e5);
    this.utcOff = Math.round((Date.UTC(p.year, p.month - 1, p.day, hr, p.minute, p.second) - now.getTime()) / 9e5) / 4;
  }

  update(dt, focus, camPos) {
    if (this.goal) this.followOn(dt); else if (this.slide) this.slideOn(dt);
    else if (this.real) { this.realT -= dt; if (this.realT <= 0) { this.realT = 1; this.syncReal(); } }
    else if (!this.hold) this.hour = (this.hour + dt * this.clockSpeed) % 24;
    U.uTime.value += dt;
    const s = sunPosition(this.hour, this.doy, this.utcOff);
    const k = sampleKeys(s.el);
    // weather: overcast greys and darkens the sky and takes the sun away; fog thickens
    const wx = this.wx, ov = THREE.MathUtils.smoothstep(wx.cover, 0.55, 1.0);
    if (ov > 0) {
      const grey = (c, dark) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; c.lerp(new THREE.Color(l * 0.95, l * 0.98, l * 1.06), ov * 0.85).multiplyScalar(1 - dark * ov); };
      grey(k.top, 0.45); grey(k.mid, 0.35); grey(k.hor, 0.3); grey(k.horSun, 0.3); grey(k.cloud, 0.45);
      k.si *= 1 - 0.93 * ov; k.env *= 1 + 0.12 * ov;
    }
    k.fog *= wx.fog;
    U.uCover.value = wx.cover; U.uFlash.value = wx.flash; U.uSkyFog.value = THREE.MathUtils.smoothstep(wx.fog, 3, 18);
    this.state = { ...k, el: s.el, az: s.az };
    U.uSunDir.value.copy(s.dir);
    U.uSunCol.value.copy(k.sun);
    U.uSkyTop.value.copy(k.top); U.uSkyMid.value.copy(k.mid);
    U.uHorizon.value.copy(k.hor); U.uHorizonSun.value.copy(k.horSun);
    U.uCloudCol.value.copy(k.cloud);
    U.uNight.value = this.night = k.night;   // (night: 0 by day, 1 in the dark; for whatever glows)
    // (with the sun low the sky gives more of the light, and as blue as it is it took the evening's gold off the paving;
    // and by day eyes used to the shade no longer see it blue: eyes.js)
    // In the evening the shade stays a little cool, whatever the eyes are used to: gold beside grey reads as a dull noon.
    const low = 1 - THREE.MathUtils.smoothstep(s.el, 9, 24);
    TU.uIblGrey.value = (0.62 + (0.3 - 0.27 * low) * (this.eyes ? this.eyes.k : 0)) * (1 - k.night);
    U.uNightG.value = 0.62 * THREE.MathUtils.smoothstep(k.night, 0.3, 0.95);
    U.uFogP.value.set(k.fog, k.fog * 0.35, 1 / 45, Math.min(1, 0.92 + 0.01 * (wx.fog - 1)));
    this.scene.fog.color.copy(k.hor);
    if (camPos) U.uCamPos.value.copy(camPos);
    this.sky.position.copy(camPos || focus);

    // Sun light: below the horizon fade out; keep a minimum elevation for shadow direction.
    const dir = s.dir.clone(); if (dir.y < 0.06) { dir.y = 0.06; dir.normalize(); }
    const sunUp = THREE.MathUtils.smoothstep(s.el, -4, 1.5);
    this.sun.intensity = k.si * sunUp;
    this.sun.color.copy(k.sun);
    // never hide the sun: a light coming or going changes every lit material's shader (dusk froze the game for seconds
    // while some 40 programs recompiled). Below the horizon it is dark by intensity, and its shadow map is not redrawn.
    this.sun.visible = true;
    this.sun.shadow.autoUpdate = this.sun.intensity > 0.01;
    // moonlight, dimmed by cloud; under cloud the town's glow on the cloud base lights the ground instead (sky light)
    const nv = this.nv, n = k.night;
    this.moon.intensity = n * nv.moon * (1 - 0.65 * ov);
    this.nightLift = n * nv.env * (1 + 0.35 * ov);
    this.lift = 1 + (this.eyes ? this.eyes.k : 0);   // (eyes.js: used to the shade)
    if (this.renderer) this.renderer.toneMappingExposure = 0.95 * (1 + n * nv.exp) * this.lift;
    this.shadowDir.copy(dir);
    this.placeSun(focus);

    this.groundMat.color.copy(k.hor).multiplyScalar(0.35).lerp(new THREE.Color(0x4d5a35), 0.5).lerp(new THREE.Color(0xc8ccd2).multiplyScalar(0.5 + 0.5 * (1 - ov)), wx.snow * 0.7);
    this.envCool -= dt;
    const wxMoved = Math.abs(wx.cover - this.lastEnvCover) > 0.04 || Math.abs(wx.snow - this.lastEnvSnow) > 0.08;
    if (Math.abs(s.el - this.lastEnvEl) > 0.6 || (wxMoved && this.envCool <= 0)) {
      this.lastEnvEl = s.el; this.lastEnvCover = wx.cover; this.lastEnvSnow = wx.snow; this.envCool = 0.5;
      const prev = this.envRT;
      // After dark a town lights its own walls: lit streets, lawns and windows all round throw light at them from the
      // side and from below, which the moon and the night sky do not, and walls facing away from the moon came out pure
      // black. That glow is only in the light, never in the sky one sees (stars and all stay as dark as they are).
      const town = this.skyMat.uniforms.uTown; town.value = n * nv.town;
      this.groundMat.color.r += n * nv.town * 0.5; this.groundMat.color.g += n * nv.town * 0.44; this.groundMat.color.b += n * nv.town * 0.38;
      this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 500);
      town.value = 0;
      this.scene.environment = this.envRT.texture;
      if (prev) prev.dispose();
    }
    this.scene.environmentIntensity = (k.env + this.nightLift) * (1 + wx.flash * 2.5);
  }

  // Where the near shadow map lies: square to the sun, shadowRange to each side of the focus on the ground. With the sun
  // low, that ground looks much shorter than it is wide from up there, so the map is only made as tall as it needs (and
  // what stands on it sticks up); before, at sunset, most of it went to a strip of town 700 m long. Moves by whole texels
  // only, counted on the land itself (terrain.js draws it relative to the player's height), or edges crawl as you walk.
  // They are counted from the last place the map lay (a point of the land), never from the middle of the world: the grid
  // turns with the sun, and a kilometre out each second of the clock moved it by a texel or so, so every edge twitched.
  // main.js calls it again once the frame's ground height is known.
  placeSun(focus) {
    const d = this.shadowDir, R = this.shadowRange, s = d.y, c = Math.sqrt(1 - s * s), sun = this.sun, sc = sun.shadow.camera, N = sun.shadow.mapSize.x;
    const X = this._sx || (this._sx = new THREE.Vector3()), Y = this._sy || (this._sy = new THREE.Vector3());
    X.set(d.z, 0, -d.x).normalize(); Y.crossVectors(d, X);
    const top = Math.min(R, R * s + 45 * c), bottom = -Math.min(R, R * s + 10 * c);
    const tu = 2 * R / N, tv = (top - bottom) / N;
    const A = this._sunAt || (this._sunAt = { x: focus.x, z: focus.z, h: TU.uTerrainRef.value * TU.uTerrainK.value }), h = TU.uTerrainRef.value * TU.uTerrainK.value;
    if (Math.abs(focus.x - A.x) + Math.abs(focus.z - A.z) > 2 * R) { A.x = focus.x; A.z = focus.z; A.h = h; }   // (somewhere else altogether)
    const u0 = A.x * X.x + A.z * X.z, v0 = A.x * Y.x + A.z * Y.z + (A.h - h) * c;
    const u = u0 + Math.round((focus.x * X.x + focus.z * X.z - u0) / tu) * tu, v = v0 + Math.round((focus.x * Y.x + focus.z * Y.z - v0) / tv) * tv;
    const g = v / Math.max(1e-4, Y.x * Y.x + Y.z * Y.z); A.x = X.x * u + Y.x * g; A.z = X.z * u + Y.z * g; A.h = h;   // (the land there, on the same grid)
    const w = focus.x * d.x + focus.z * d.z;
    if (sc.top !== top || sc.bottom !== bottom || sc.right !== R) { sc.left = -R; sc.right = R; sc.top = top; sc.bottom = bottom; sc.updateProjectionMatrix(); }
    sun.target.position.copy(X).multiplyScalar(u).addScaledVector(Y, v).addScaledVector(d, w);
    sun.position.copy(sun.target.position).addScaledVector(d, 400);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  }

  timeLabel() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    const ap = h >= 12 ? 'pm' : 'am'; const hh = ((h + 11) % 12) + 1;
    return `${hh}:${String(m).padStart(2, '0')} ${ap}`;
  }
}
