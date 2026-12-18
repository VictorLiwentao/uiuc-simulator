// Homes: apartment towers and walk-ups, residence halls, Greek houses and houses. home-doors.js decides which
// buildings get a door and describes each one (ctx.home); this picks the builder for that kind of home.
//   ctx.home = { kind: 'tower' | 'walkup' | 'dorm' | 'greek' | 'house', name, bi, osm, floors, height, width, depth,
//                area, seed, roof: [x, y, z] | null, sub }
import { importRetry } from '../net.js';
const KINDS = {
  tower: () => import('./home-tower.js'), walkup: () => import('./home-tower.js'),
  dorm: () => import('./home-dorm.js'), greek: () => import('./home-dorm.js'), house: () => import('./home-dorm.js'),
};
export async function build(ik, ctx) {
  const H = ctx.home || {};
  try {
    const m = await importRetry(KINDS[H.kind] || KINDS.walkup, import.meta.url);
    return await m.build(ik, ctx);
  } catch (e) { console.warn('home interior failed, using the plain lobby', e); }
  // plain lobby (only if a builder fails to load)
  ik.room(-4, 0, 4, 8, { h: 3.2, floor: 'terrazzo', walls: 'plaster', wallColor: '#e9e2d6', ceil: 'ceiling', doors: { s: [{ at: 3.4, w: 1.2, h: 2.4 }] } });
  ik.entrance({ w: 1.2, h: 2.4 });
  ik.text(H.name || 'Lobby', 0, 2.5, 7.92, { w: 4, h: 0.5, ry: Math.PI, bg: '#13294b', fg: '#ffffff' });
  ik.light(0, 2.8, 4, { k: 5, dist: 10 });
}
