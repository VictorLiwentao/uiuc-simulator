# Landmark modelling brief

Read this, `DESIGN.md`, `src/landmarks/kit.js`, `src/materials.js` and one or two existing files in
`src/landmarks/` before you start. The guide this project follows is in `docs/campus-simulator-guide/`
(SKILL.md section 5 and references/look.md are the relevant parts).

## What you own

Exactly one file: `src/landmarks/<your-file>.js` (it already exists as a placeholder and is already registered
in `src/landmarks/index.js`). Do not edit any other file. If you think a shared file needs a change (kit, materials,
engine), describe the exact change in your report instead; the lead will make it.

## Module contract

```js
export const meta = {
  name: 'Altgeld Hall',            // display name
  osm: ['w220347991'],             // OSM ids of procedural footprints this model replaces (they are hidden)
  flyover: { r: 70, h: 26, y: 10, a0: 0 },  // title-screen orbit: radius, camera height, look-at height, start angle
};
export function build(kit) {
  // return { object: THREE.Object3D, interact?: [...], update?(dt, game) }
}
```

- Coordinates are local metres: +x east, +z south, y up, flat ground at y = 0. Origin is the Main Quad centre.
- `kit.footprint(id)` gives the real OSM outline (`outer` ring of [x, z], `cx`, `cz`, `h`; `parts` lists every outer ring of a multipolygon). Build on that outline so
  the massing is right; collision against that outline already exists.
- Things that stick out beyond the footprint (porticos, steps, statues, towers) need colliders:
  `kit.collideBox(cx, cz, w, d, angle, height)`, `kit.collideCircle(x, z, r, height)`, `kit.collidePoly(ring, height)`.
- Helpers: `kit.box`, `kit.cyl`, `kit.extrude(ring, y0, y1, holes)`, `kit.offset(ring, d)`, `kit.merge(geos, material)`.
  Any `THREE` geometry works (`kit.THREE`).

## Materials and look

- Use `kit.material({ color, kind, top, y0, y1, rough, metal })`. kind: 0 brick (running bond), 1 ashlar stone,
  2 smooth (concrete, stucco, painted), 3 lap siding, 4 glass, 5 metal, 6 roof tiles / slate, 7 rock-faced ashlar
  (rusticated sandstone or rough limestone, as on Altgeld Hall). The same options return
  the same cached material, so share them. Patterns are procedural in world space: no textures, no photos.
- Vertex colours: `kit.material({ ..., vertexColors: true })` multiplies the base colour by per-vertex colour;
  tint parts with `kit.tint(geometry, '#hex')` before `kit.merge` (use a white base colour). This folds several
  colours of one material kind into one mesh.
- `kit.PALETTE` has the campus colours (brick, limestone, slate, clay tile, copper, bronze, glass...). Match the real
  building from photos; keep the Illini orange for accents only.
- Art direction (DESIGN.md): photorealistic, timeless, prestigious, rich architectural detail, warm golden-hour light,
  brick-and-limestone heritage. Lighting is physically based (sun + sky IBL + shadows + ACES), so real depth matters:
  recessed windows, deep cornices, arcades, column shafts, roof overhangs. Model what reads at 20-60 m (bays, arches,
  cornices, towers, roof pitch and overhang, columns, steps); paint or skip anything smaller. Arches 8-12 segments,
  round things 8-16 sides. Offset coplanar faces a few centimetres instead of relying on polygon offset.
- Layers (src/layers.js): anything laid flat on another surface takes its height or depth from there. Ground: road
  and path ribbons fill every 5 mm from 3 to 7 cm (`RIBBON`), so landmark paving goes `GROUND.under` (ribbons cross
  it) or `GROUND.over` (it covers them), and paint, soil or grates on it `GROUND.on(y)`. Facades: `FACE` depths
  (frame, glass, bars, sill...) or `F.window` from the facade kit. Two overlapping faces 4 mm apart flicker from
  ~75 m, 2 cm apart from ~170 m (`fightsFrom`).
- Standing on it: people, bikes and cars find the drawn ground by themselves (src/footing.js looks at everything plain and
  solid that lies up to 34 cm high), so lay paving where it belongs and tell nobody. Whatever small thing has a collider
  (up to 6.4 m long) gets soft shade round its foot (src/contact.js): give benches, planters and posts one, and wrap it in
  `kit.bare(...)` when nothing touches the ground there. Parked bikes are rows in bike-racks.js; a module that draws its
  own bikes, scooters or cars puts them at its pad's height and reports them (car-kit.js `parkedBike`, `parkedAt`).
  `npm run feet` measures tyres and soles.
- Keep any two overlapping faces at least 6 mm apart. Before handing over, run `npm run flicker`
  (tools/flicker-check.mjs): it fails on new overlapping faces under 5.5 mm apart and names the two source lines.
- Windows: thin dark glass panes (kind 4) set 0.15-0.3 m into the wall, with stone surrounds/sills where the real
  building has them.

## Budget

- About 20k triangles per landmark (big ones like the stadium may use up to ~35k; say so).
- Aim for at most 3 meshes (draw calls); hard cap 5. Merge every part that shares a material with `kit.merge`.
- Report: triangle count, mesh count, and `sim.bench()` ms before and after (the snapshot tool prints it).

## Research (required)

The user gave names, not photos. Before modelling, find real ground-level photos: Wikimedia Commons category
pages (e.g. `https://commons.wikimedia.org/wiki/Category:Altgeld_Hall`), Wikipedia, the university's own pages,
architects' pages, news. Satellite views give plan and height only.

- To look at an image, download that image file (jpg/png only, from upload.wikimedia.org or the university's site)
  into your scratchpad and open it with Read. Images are reference only: never copy them into the repo.
- Report honestly: which photos you actually viewed and what each one changed; what you inferred with no photo.
  An image that failed to load was not seen; never describe it.

## Snapshot loop

1. Start your own server on your own port (given in your task), in the background:
   `node tools/serve.mjs <PORT>`
2. Snapshot from where a person would stand, at golden hour:
   `PORT=<PORT> node tools/snap.mjs "cam=X,Y,Z,TX,TY,TZ&t=17.9" /abs/path/in/your/scratchpad/shot.png 1280 720`
   It prints `{ms, calls, tris, glError}` and any console errors. `cam` is the camera position then the look-at
   point. Eye height is about 1.7 m. Also try `t=12.5` (noon) once.
3. Compare with the photos side by side: massing, roofline, colour, openings, depth. Write down the three biggest
   differences, fix them, snapshot again. Do at least two rounds.
4. Done means: matches the photos at ground level, no console errors, `glError` 0, within budget.
5. Stop your server when done (`kill` the process you started; do not touch other ports).

## Rules

- Small exact edits only; never revert anyone else's work; never edit files you do not own.
- No commits, no new npm packages, no third-party models or textures, no accounts or logins, nothing downloaded
  is executed.
- Keep snapshots and downloaded reference images in your scratchpad, not in the repo.
- Final report: what you built, the absolute paths of 2-3 final snapshots, the photos you viewed and what they
  changed, what is inferred, triangle count, mesh count, frame time before/after, and any shared-file changes you
  need from the lead.
