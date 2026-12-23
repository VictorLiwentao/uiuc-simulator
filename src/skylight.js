// The sky's light on a surface, looked up faster. three.js keeps the blurred sky as the six faces of a cube at many
// sizes in one picture, and every lit pixel reads it three times (once for what comes from all round, twice for the
// reflection): each time it works out afresh which face it is and where on it, and reads with textureGrad, which the
// graphics cards of Macs and phones do slowly. The picture has no smaller copies to choose from, so textureLod reads the
// very same texels; and both readings of a reflection share their face. Same numbers (?stocksky: three.js's own).
import * as THREE from 'three';

export const CUBE_UV = /* glsl */`
	vec3 cubeUVFace( vec3 d ) {      // (place on the face, 0 to 1; the face)
		vec3 a = abs( d );
		if ( a.x > a.z && a.x > a.y ) return vec3( 0.5 * ( vec2( d.x > 0.0 ? d.z : - d.z, d.y ) / a.x + 1.0 ), d.x > 0.0 ? 0.0 : 3.0 );
		if ( ! ( a.x > a.z ) && a.z > a.y ) return vec3( 0.5 * ( vec2( d.z > 0.0 ? - d.x : d.x, d.y ) / a.z + 1.0 ), d.z > 0.0 ? 2.0 : 5.0 );
		return vec3( 0.5 * ( vec2( - d.x, d.y > 0.0 ? - d.z : d.z ) / a.y + 1.0 ), d.y > 0.0 ? 1.0 : 4.0 );
	}
	vec3 cubeUVRead( sampler2D envMap, vec3 f, float mipInt ) {
		float faceSize = exp2( max( mipInt, cubeUV_minMipLevel ) );
		highp vec2 uv = f.xy * ( faceSize - 2.0 ) + 1.0;
		uv.x += ( f.z > 2.0 ? f.z - 3.0 : f.z ) * faceSize + max( cubeUV_minMipLevel - mipInt, 0.0 ) * 3.0 * cubeUV_minTileSize;
		uv.y += ( f.z > 2.0 ? faceSize : 0.0 ) + 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		return textureLod( envMap, uv * vec2( CUBEUV_TEXEL_WIDTH, CUBEUV_TEXEL_HEIGHT ), 0.0 ).rgb;
	}
`;
const LOOKUP = /* glsl */`
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP ), mipF = fract( mip ), mipInt = floor( mip );
		vec3 f = cubeUVFace( sampleDir ), color0 = cubeUVRead( envMap, f, mipInt );
		if ( mipF == 0.0 ) return vec4( color0, 1.0 );
		return vec4( mix( color0, cubeUVRead( envMap, f, mipInt + 1.0 ), mipF ), 1.0 );
	}
`;
// (before any material is compiled)
export function installSkylight() {
  const C = THREE.ShaderChunk, s = C.cube_uv_reflection_fragment, a = s.indexOf('vec4 textureCubeUV('), b = s.lastIndexOf('#endif');
  if (a < 0 || s.includes('cubeUVFace')) return; C.cube_uv_reflection_fragment = s.slice(0, a) + CUBE_UV + LOOKUP + s.slice(b);
}
