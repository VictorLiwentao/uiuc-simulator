// The leaves' pictures as textures: the trees' atlas (painted in foliage-paint.js) and other plants' cut-outs.
import * as THREE from 'three';
import { paintLeaves, cutoutLevels } from './foliage-paint.js';
export { ATLAS, CELL, cellUV } from './foliage-paint.js';

const textureOf = (levels) => {
  const [{ data, width, height }] = levels, t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.mipmaps = levels; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
};
// a cut-out picture as a texture whose smaller copies keep each cell's share of leaf (cells: [x, y, w, h] boxes)
export const cutoutTexture = (data, W, H, cells) => textureOf(cutoutLevels(data, W, H, cells));
// the same from a canvas whose clear texels should take the plant's own mean colour (no dark fringes)
export function cutoutCanvas(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, m = [0, 0, 0]; let n = 0;
  for (let o = 0; o < d.length; o += 4) if (d[o + 3] > 200) { for (let c = 0; c < 3; c++) m[c] += d[o + c]; n++; }
  for (let o = 0; n && o < d.length; o += 4) { const a = d[o + 3] / 255; if (a < 1) for (let c = 0; c < 3; c++) d[o + c] = d[o + c] * a + m[c] / n * (1 - a); }
  const t = cutoutTexture(new Uint8Array(d.buffer), W, H, [[0, 0, W, H]]); t.flipY = true;
  return t;
}


// (levels: already painted, by the ground's thread)
export const paintAtlas = (levels = null) => textureOf(levels || paintLeaves());
