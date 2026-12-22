// A sign sheet (many signs drawn on one canvas) as a texture, only as tall as what was drawn on it.
//
// Sheets are laid out on a canvas with room to spare, and the empty part would take its share of the graphics card's
// memory all the same: a 2048 x 2048 sheet with its smaller copies is 22 MB. The geometry keeps the coordinates of the
// full sheet; the texture's own transform, which three.js applies to every map of its built-in materials, stretches them
// to the part that is left. (So: only for sheets read through a material's maps, not by a shader of our own.)
import * as THREE from 'three';

export function sheetTexture(cv, used) {
  const H = cv.height, h = Math.min(H, Math.ceil(used / 64) * 64);
  let c = cv;
  if (h <= H * 0.9) {
    c = document.createElement('canvas'); c.width = cv.width; c.height = h;
    c.getContext('2d').drawImage(cv, 0, 0);
    cv.width = cv.height = 1;   // (drawn and done: the full canvas goes now)
  }
  const t = new THREE.CanvasTexture(c), k = H / (c === cv ? H : h);
  t.repeat.y = k; t.offset.y = 1 - k;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
