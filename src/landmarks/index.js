// Landmark registry. Each module in this folder exports:
//   export const meta = { name, osm: ['w123', ...] (procedural footprints it replaces), flyover?: {r, h, y, a0} }
//   export function build(kit) -> { object: THREE.Object3D, interact?: [{x, z, r, label, id}], update?(dt, game) }
// Budget per landmark: <= ~20k triangles, <= 3 draw calls (merge parts with kit.merge, share kit.material()).
import { makeKit } from './kit.js';

const MODULES = [
  () => import('./illini-union.js'),
  () => import('./alma-mater.js'),
  () => import('./foellinger.js'),
  () => import('./altgeld.js'),
  () => import('./memorial-stadium.js'),
  () => import('./state-farm-center.js'),
  () => import('./crce.js'),
  () => import('./main-library.js'),
  () => import('./grainger.js'),
  () => import('./krannert-center.js'),
  () => import('./japan-house.js'),
  () => import('./lincoln-hall.js'),
  () => import('./english-building.js'),
  () => import('./siebel-cs.js'),
  () => import('./eceb.js'),
  () => import('./beckman.js'),
  // Main Quad, modelled from reference photos
  () => import('./henry-admin.js'),
  () => import('./noyes-lab.js'),
  () => import('./davenport-hall.js'),
  () => import('./harker-hall.js'),
  () => import('./natural-history.js'),
  () => import('./smith-hall.js'),
  () => import('./gregory-hall.js'),
  // Rest of campus, modelled from reference photos
  () => import('./armory.js'),
  () => import('./engineering-hall.js'),
  () => import('./kenney-gym.js'),
  () => import('./talbot-lab.js'),
  () => import('./mumford-hall.js'),
  () => import('./kinley-hall.js'),
  () => import('./psychology-building.js'),
  () => import('./lclb.js'),
  () => import('./everitt-lab.js'),
  () => import('./mech-eng-lab.js'),
  () => import('./mseb.js'),
  () => import('./loomis-lab.js'),
  () => import('./roger-adams-lab.js'),
  () => import('./architecture-building.js'),
  () => import('./huff-hall.js'),
  () => import('./observatory.js'),
  () => import('./carillon.js'),
  // Engineering Quad, modelled from reference photos
  () => import('./cif.js'),
  () => import('./digital-computer-lab.js'),
  () => import('./newmark-lab.js'),
  () => import('./mntl.js'),
  () => import('./ncsa.js'),
  () => import('./eng-quad-art.js'),
  // Boneyard Creek's terraced channel and bridges (the ground is cut away along ../creek.js)
  () => import('./boneyard-creek.js'),
  // Public art, memorials and small historic structures, modelled from reference photos
  () => import('./mammoth.js'),
  () => import('./quad-details.js'),
  () => import('./north-east-art.js'),
  () => import('./south-art.js'),
  // Campustown and Siebel Center for Design, modelled from reference photos
  () => import('./siebel-design.js'),
  () => import('./campustown.js'),
  () => import('./campustown-more.js'),
  () => import('./green-east.js'),
  // Rest of campus, round 3 (photo-modelled)
  () => import('./isr.js'),
  () => import('./green-goodwin.js'),
  () => import('./burrill-morrill.js'),
  () => import('./clsl.js'),
  () => import('./eng-east.js'),
  () => import('./mrl-esb.js'),
  () => import('./north-eng.js'),
  () => import('./gregory-sixth.js'),
  () => import('./ag-gregory.js'),
  () => import('./pennsylvania-ave.js'),
  () => import('./armory-wright.js'),
  () => import('./lincoln-ave.js'),
  () => import('./more-art.js'),
  () => import('./arc.js'),
  // Bike racks and parked bikes by the buildings and along Campustown's kerbs (OSM bicycle_parking + inferred)
  () => import('./bike-racks.js'),
  // Residence halls and athletics, round 8 (photo-modelled)
  () => import('./six-pack.js'),
  () => import('./ikenberry.js'),
  () => import('./lar-allen.js'),
  () => import('./far-par.js'),
  () => import('./athletics.js'),
  () => import('./campus-south.js'),
];

export let LANDMARK_IDS = [];
let loaded = [];
export async function preload() {
  loaded = (await Promise.all(MODULES.map(f => f().catch(e => { console.error('landmark failed to load', e); return null; })))).filter(Boolean);
  LANDMARK_IDS = loaded.flatMap(m => m.meta.osm || []);
  return LANDMARK_IDS;
}

export async function buildLandmarks(ctx) {
  const kit = makeKit(ctx);
  const out = { list: [], interact: [], flyover: [], updaters: [] };
  for (const m of loaded) {
    try {
      const t0 = performance.now();
      const res = m.build(kit);
      res.object.name = 'landmark:' + m.meta.name;
      ctx.scene.add(res.object);
      out.list.push({ meta: m.meta, ...res, ms: performance.now() - t0 });
      if (res.interact) out.interact.push(...res.interact);
      if (res.update) out.updaters.push(res.update);
      if (m.meta.flyover) {
        const fp = m.meta.osm && m.meta.osm[0] ? kit.footprint(m.meta.osm[0]) : null;
        const c = m.meta.flyover.center || (fp ? [fp.cx, fp.cz] : null);
        if (c) out.flyover.push({ name: m.meta.name, x: c[0], z: c[1], ...m.meta.flyover });
      }
    } catch (e) { console.error('landmark failed', m.meta && m.meta.name, e); }
  }
  out.update = (dt, game) => { for (const u of out.updaters) u(dt, game); };
  return out;
}
