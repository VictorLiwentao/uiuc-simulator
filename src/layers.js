// Layers: where a surface that lies on another one goes. Two overlapping surfaces a few millimetres apart flicker
// ("z-fighting") once they are far enough away that the 24-bit depth buffer can no longer tell them apart. With the
// camera's near plane at n metres (camera.js: 0.25 by walls and indoors, up to 0.6 on foot in the open, 1.5 in the air),
// a gap g starts to fight at about fightsFrom(g, n):
//
//   gap     near 0.25 m    0.6 m    1.5 m
//   4 mm     75 m          115 m    185 m
//   1 cm    120 m          185 m    290 m
//   2 cm    170 m          260 m    415 m
//
// (measured on this renderer; the textbook d = sqrt(g n / 2.4e-7) is ~1.4x further, fp32 rounding eats the rest.)
// So: never give two overlapping surfaces the same height or depth; keep layers that are seen from afar (facades,
// roofs) 1-2 cm apart, and any two at least 6 mm; take the numbers from this file. tools/flicker-check.mjs fails a
// change that adds overlapping faces under 5.5 mm apart (6 mm less rounding).
export const fightsFrom = (gap, near = 0.25) => Math.sqrt(gap * near / 1.75e-7);

// ---------------------------------------------------------------------------------------------------- the ground
// Heights in metres over the terrain. Road and path ribbons (ground.js) are one mesh that handles its own overlaps;
// surface.js reads ROAD_LIFT so shoes and wheels ride on top. They take every 5 mm from 3 to 7 cm.
export const RIBBON = {
  water: 0.026, road: 0.03, service: 0.035, lot: 0.04, rail: 0.04, apron: 0.0535, pedestrian: 0.05, track: 0.05,
  cycleway: 0.055, footway: 0.06, steps: 0.06, landing: 0.065, crossing: 0.07,
};
// by OSM class: 0 major, 1 residential, 2 service, 3 pedestrian, 4 footway, 5 cycleway, 6 steps, 7 gravel track, 8 crossing
export const ROAD_LIFT = [RIBBON.road, RIBBON.road, RIBBON.service, RIBBON.pedestrian, RIBBON.footway, RIBBON.cycleway, RIBBON.steps, RIBBON.track, RIBBON.crossing];

// Landmark ground (plazas, terraces, beds, lot paint, grates). The ribbon band is full, so a new surface goes where its
// job puts it, not between two ribbons:
//   under   ribbons run across it: lawn edging, beds, dirt, gravel, paving that paths and drives cross
//   over    it covers every ribbon: a plaza, forecourt or terrace laid across paths and crossings
//   mark    a game's ring on the ground (pickups, race pads, search rings): over all of it, wherever it happens to lie
//           (brick laid across a paved apron is two steps over `over`)
//   on(y)   something laid on a surface at height y (paint, inlay, soil, a grate): one step above it, on(y, 2) two
// (Once a landmark is built, landmarks/lay.js fits all of these to the relief, as the ribbons are: no need to cut them
// up. It also moves what lies within 6 mm of the walks' own height one step up.)
// A surface that overlaps no ribbon at all can take `under`. If one has to sit between two ribbons (the old downtown
// sidewalks once sat at 0.038, 2-3 mm from the drives and parking rows), it must not run along the ribbon closest to it.
export const GROUND = {
  under: 0.02,
  over: 0.085,
  mark: 0.122,
  step: 0.012,
  on: (y, n = 1) => y + n * 0.012,
};
// Contact shade (contact.js) lies on whatever is drawn there (footing.js): this much over it, and amid the blades where a
// lawn has them, which hide what lies lower. It writes no depth and leans towards the camera further than the ribbons do.
export const SHADE = { over: 0.006, blades: 0.045 };

// ---------------------------------------------------------------------------------------------------- facades
// Depths in metres in front of a wall face (negative = out from the wall), for the layers laid flat on it, in the order
// they cover each other. Overlapping layers are at least 6 mm apart (the check flags under 5.5 mm, for rounding), so
// the 2 cm between a wall and its window frames holds two layers. Lintel and sill sit beside the frame, not on it.
// A stack of its own (a lit room behind a glass box, a sign) steps out FACE.step at a time from its own face.
export const FACE = {
  step: 0.007,
  lap: -0.007,      // first on the wall: siding laps, a cladding panel, a sign's ground
  accent: -0.014,   // over that: a painted strip or band, a panel's own laps, a sign's letters
  frame: -0.02,     // window frame plate (shows round the glass)
  lintel: -0.026,
  glass: -0.034,
  bars: -0.046,     // mullions, meeting rails, the head shadow over the glass
  sill: -0.052,
  proud: -0.06,     // laid across the windows: a pier, a curtain wall, a sign band
};
