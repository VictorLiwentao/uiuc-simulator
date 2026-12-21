// Shadow maps: a depth material for each kind of shadow caster.
//
// three.js draws every shadow caster with one shared depth material (or, for a material with an alpha-tested map,
// displacement or clipping, a copy kept for that material). The program that material compiles to differs for
// instanced, skinned, batched and morphing meshes, and each time the kind changes from one caster to the next, three.js
// notices only by working out the whole program description again (a long string, then a cache lookup): some 20 times
// a frame here, as plain meshes, instanced trees and props and skinned people come one after another. Here a caster
// of each other kind is drawn with its own copy of that shared depth material, set up exactly as three.js sets up the
// shared one for that draw, so a material never changes kind. Same programs, same settings, same shadow maps: only the
// repeated working-out is gone. Casters with their own depth material (trees, the crowd) and materials three.js keeps a
// copy for are left as they were. ?allshadowkinds turns it off; renderer.shadowKinds.on switches it at run time.

const SETTINGS = ['visible', 'wireframe', 'side', 'alphaMap', 'alphaTest', 'map', 'clipShadows', 'clippingPlanes', 'clipIntersection',
  'displacementMap', 'displacementScale', 'displacementBias', 'wireframeLinewidth', 'linewidth'];

export function installShadowKinds(THREE, renderer) {
  if (renderer.__shadowKinds) return;
  renderer.__shadowKinds = true;
  const ctl = renderer.shadowKinds = { on: true };
  const kinds = new Map();
  let shared = null;   // three.js's own shared depth material, once seen
  // what decides the program besides the material: three.js compares exactly these per draw (setProgram)
  const kindOf = (o, geo) => {
    const ma = geo.morphAttributes, mp = ma.position, mn = ma.normal, mc = ma.color, m = mp || mn || mc;
    let k = 0;
    if (o.isInstancedMesh) k |= 1 | (o.instanceColor !== null ? 2 : 0) | (o.morphTexture !== null ? 4 : 0);
    if (o.isSkinnedMesh) k |= 8;
    if (o.isBatchedMesh) k |= 16 | (o.colorTexture !== null ? 32 : 0);
    if (mp) k |= 64; if (mn) k |= 128; if (mc) k |= 256;
    return m ? k + 512 * m.length : k;
  };
  // the material three.js would have made its own copy for (WebGLShadowMap getDepthMaterial)
  const ownCopy = (m) => (renderer.localClippingEnabled && m.clipShadows === true && Array.isArray(m.clippingPlanes) && m.clippingPlanes.length !== 0) ||
    (m.displacementMap && m.displacementScale !== 0) || (m.alphaMap && m.alphaTest > 0) || (m.map && m.alphaTest > 0);
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    // shadow draws come with no scene; the shared material is the one a plain mesh with no depth material of its own gets
    if (ctl.on && scene === null && material.isMeshDepthMaterial === true && object.customDepthMaterial === undefined) {
      const base = Array.isArray(object.material) ? (group ? object.material[group.materialIndex] : null) : object.material;
      if (base && !ownCopy(base)) {
        const k = kindOf(object, geometry);
        if (k === 0) { if (shared === null) shared = material; }
        else if (material === shared) {
          let d = kinds.get(k);
          if (d === undefined) { d = shared.clone(); kinds.set(k, d); }
          for (let i = 0; i < SETTINGS.length; i++) { const s = SETTINGS[i]; if (d[s] !== material[s]) d[s] = material[s]; }
          material = d;
        }
      }
    }
    return draw.call(this, camera, scene, geometry, material, object, group);
  };
}
