# UIUC Simulator: design

An unofficial, walkable, 1:1 recreation of the University of Illinois Urbana-Champaign in the browser.
Not affiliated with or endorsed by the University of Illinois. No official seal or logos.

## 1. Campus

University of Illinois Urbana-Champaign (main campus, Campustown, plus the edges of downtown Champaign and
downtown Urbana).

- Origin (0, 0, 0): centre of the Main Quad lawn, `LAT0, LON0 = 40.10735, -88.22720`.
- Axes: +x east, +z south, y up, metres.
- Bounding box (S, W, N, E): `40.0830, -88.2620, 40.1250, -88.2030` (about 5.0 km E-W by 4.7 km N-S).
  Covers Engineering Quad, Main Quad, South Quad, South Farms edge, Memorial Stadium, State Farm Center,
  Research Park, Arboretum and Japan House, Orchard Downs, Campustown, Illinois Terminal / downtown Champaign,
  downtown Urbana, Carle, Crystal Lake Park.
- Outside the box (named in the list but not walkable in v1): Meadowbrook Park (~3 km SE), Willard Airport
  (~8 km SW). Champaign Public Library sits right at the west edge.
- Terrain: Champaign-Urbana relief across the box is only a few metres, so v1 is flat at y = 0 (the guide
  allows this as a first version). A USGS 3DEP pass can come later.

## 2. Important places (user's order = importance)

Ranks 1-12 get hand-modelled or hand-placed treatment; everything else is procedural (real footprint, real
height tags, a researched style archetype) and gets a place-name banner and a minimap label.

Full list (122): see `data/places_wanted.json`, in the user's order. Tier A (hand-modelled landmarks):
Main Quad, Illini Union, Alma Mater, Foellinger Auditorium, Altgeld Hall, Memorial Stadium, State Farm Center,
Main Library, Grainger Library, Krannert Center, Morrow Plots, Japan House & Arboretum. Lincoln Hall and the
English Building / Eternal Flame are needed for activities and get extra care.

## 3. Look and feel

User's words, verbatim:

> Photorealistic, timeless, and prestigious—rich architectural detail in warm golden-hour light, capturing the
> classic brick-and-limestone heritage of an elite university

Reading:
- **Light:** a held golden hour by default (sun ~8-12 deg above the horizon, from the WSW, late September at
  40.1 N). Long warm shadows across the quads. The clock can move, but golden hour is home.
- **Rendering:** because the user asked for photorealism, this departs from the guide's flat two-tone model:
  physically based materials, a physical (Preetham) sky, image-based light from that sky, soft sun shadows,
  ACES tone mapping and warm distance haze. Still no photo textures: brick, limestone and windows are
  procedural, so it stays light enough for phones.
- **Mood:** calm, stately, warm. Orange-gold light, deep blue-grey shade, never black at night.

Palette (linear-ish sRGB hex, tuned in engine):

| Material | Hex | Use |
|---|---|---|
| Georgian red brick | `#8e4632` .. `#a35a3e` | most campus buildings |
| Tan / buff brick | `#b88a62` | some labs, dorms |
| Indiana limestone | `#d8cdb4` | trim, porticos, cornices |
| Slate roof | `#4b5257` | pitched campus roofs |
| Clay tile roof | `#8a4a30` | some quad buildings |
| Verdigris copper | `#6fa08d` | Foellinger dome, cupolas |
| Glass | `#2c3940`, reflects sky | windows |
| Lawn | `#5f8a3a` .. `#7da24a` | quads |
| Concrete walk | `#c9c2b3` | sidewalks |
| Asphalt | `#4a4a4c` | streets |
| Illini orange | `#ff5f05` | accents only: banners, clothes |
| Illini blue | `#13294b` | UI panels, accents |

UI: one serif typeface stack (Iowan Old Style / Palatino / Georgia), one text colour (ivory `#f4ead8`,
hierarchy by opacity only), one panel style (deep navy glass with a thin gold rule).

## 4. What the player does

User's list (verbatim intent), and how v1 maps it:

- Feed / befriend the Main Quad squirrels, spot rare ones like a piebald squirrel → squirrels on every lawn,
  feed with E, befriend counter, rare **Pinto Bean** (piebald) spawns.
- Sprint between classes in 10 minutes, Engineering Quad → South Quad, dodging bikes, scooters, buses →
  the **Passing Period** challenge with a 10 in-game-minute clock and moving traffic.
- Rub Abraham Lincoln's nose in Lincoln Hall → luck boost (speed + squirrel luck) for a while.
- Play the Altgeld Hall chimes → climb point at the tower, play the bells with number keys; they also ring by
  themselves at 12:50.
- Hang out on the Main Quad: frisbee, hammock, study on the lawn → frisbee throw, sit/lounge.
- Visit the Alma Mater: photos, graduation moments → photo mode + cap toss.
- Morrow Plots: inspect the cornfield, try not to step in → a warning and a penalty if you do.
- Illini Union: lounges, ballroom, basement bowling → exterior + entry banner in v1 (no interiors yet).
- Japan House & Arboretum: gardens, feed koi → koi pond with feeding.
- Game day at Memorial Stadium / State Farm Center / Green Street → later.
- Brave the wind tunnels → winter gusts that push the player between big buildings.

## 5. Only at UIUC (signature)

> The famous Main Quad squirrels—especially Pinto Bean, the campus's beloved spotted piebald squirrel—plus the
> classic inside joke about a secret Dairy Queen inside Altgeld Hall. Iconic UIUC-only details include the
> Morrow Plots, rubbing Abraham Lincoln's nose in Lincoln Hall for exam luck, the Altgeld Chimes ringing out
> Hail to the Orange at 12:50 p.m., kissing under the Eternal Flame behind the English Building, and the
> classic walk down the Main Quad from the Illini Union to Foellinger Auditorium (or down Green Street).

Signature mechanic: **finding Pinto Bean** (and the squirrel collection around it), with the Altgeld chimes,
Lincoln's nose and the "secret soft-serve in Altgeld" easter egg as the supporting cast.

## 6. Devices

Desktop and phones. Touch controls (left stick, drag to look, big buttons), quality presets with Auto.

## 7. Host

GitHub Pages first (static build in `dist/`). Later possibly a custom domain ("uiuc simulated").

## 8. Data and credits

- © OpenStreetMap contributors (ODbL). The baked `data/world.json` is a derivative database, also ODbL.
- No photos, map tiles, or third-party models are shipped.
