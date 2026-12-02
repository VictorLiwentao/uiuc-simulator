# UIUC Simulator

Play it at **https://illinoissimulator.com**.

An unofficial, walkable, 1:1 recreation of the University of Illinois Urbana-Champaign campus in the browser,
in Champaign's live time and weather (or held at golden hour). Other visitors walk the campus with you. Built with three.js from OpenStreetMap data. Not affiliated with or endorsed by the
University of Illinois.

## Play

- Desktop: WASD to walk, Shift to run, Space to jump (bell on the bike), mouse to look (click to capture, or drag),
  E to interact, B for the bike, V for the hoverboard (Space climbs, C descends, Shift boosts), F to throw a frisbee,
  H to wave, T for the next goal, M for the map, J for the journal, Esc for the menu (Q/E switch its tabs).
- Phone: left thumb to walk (push past the rim to run), drag on the right to look, buttons for the rest.

Start anywhere: "Choose where to start" on the title screen (Siebel CS, Grainger, the Union, the stadium and more),
"Continue" picks up where you left off, and the pause menu or the map lets you travel. A compass at the top
points to your next goal from the journal.

Settings: music and sound-effect volume, bloom and colour grading (High quality), camera follow, weather (Live, Fair, Clear, Cloudy, Rain, Storm, Snow, Fog), clock (held golden hour, let it pass,
or Champaign's real time), and other players on or off. Live weather is fetched from Open-Meteo every 10 minutes.

Player counts ("N playing now", all-time totals) come from a small Cloudflare Worker in `workers/stats/`
(stats page: https://stats.illinoissimulator.com). It stores only a random per-browser ID and counters.

Multiplayer is peer-to-peer (WebRTC via [Trystero](https://github.com/dmotz/trystero)); public Nostr relays only
introduce browsers to each other, and there is no server. Players share position, look, name and waves, nothing
else (no chat). Because connections are direct, other players can see your IP address; turning "See other
players" off disconnects. Rooms hold 24 players; more spill into further rooms.

Things to do: find Pinto Bean, befriend the Main Quad squirrels, rub Lincoln's nose, play the Altgeld chimes,
pose with the Alma Mater, walk the Quad, stay out of the Morrow Plots, make the passing period from the
Engineering Quad to the South Quad, feed the koi at Japan House, the Eternal Flame, and a rumour about
Altgeld's basement.

## Develop

```
npm install
npm run dev          # http://localhost:8123 (no-cache static server)
```

Debug handles in the console (dev, or `?debug` on a build): `sim.tp(x, z)`, `sim.goLatLon(lat, lon)`,
`sim.time(17.9)`, `sim.weather('snow')`, `sim.clock('real')`, `sim.bench()`, `sim.toggle('trees-near')`, `sim.where()`.
URL params: `?play`, `?pos=x,z,yaw`, `?t=hour`, `?q=low|medium|high`, `?wx=rain|snow|storm|fog|clear|cloudy|live`.

Headless snapshot: `PORT=8123 node tools/snap.mjs "cam=x,y,z,tx,ty,tz&t=17.9" out.png 1280 720`.

## Data pipeline

```
python3 tools/fetch_osm.py     # one Overpass request, cached to data/osm.json (not committed)
npm run bake                   # tools/build_world.py -> data/world.json -> data/pack/*.gz
```

Coordinates are local metres (+x east, +z south) around the Main Quad (40.10735, -88.22720); see
`tools/config.py` and `src/config.js`. Building styles live in `tools/styles.py`; the user's list of places in
`data/places_wanted.json` (match report in `data/places_report.txt`).

Hand-modelled landmarks are in `src/landmarks/` (brief: `docs/landmarks.md`).

## Build and deploy

```
npm run build        # dist/ (bundled, minified, content-hashed, data pack copied)
npm run check        # headless boot check against dist/, fails on console errors
```

`.github/workflows/pages.yml` deploys `dist/` to GitHub Pages on every push to `main`.

## Credits and licences

- Map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL):
  https://www.openstreetmap.org/copyright. The baked `data/world.json` / `data/pack/` is a derivative database
  and is also under the ODbL.
- three.js (MIT). Trystero (MIT) for peer-to-peer multiplayer.
- Live weather data by Open-Meteo.com, under CC BY 4.0: https://open-meteo.com/.
- Terrain is flat in this version (Champaign-Urbana relief is a few metres); no elevation data is used yet.
- No photos, map tiles, fonts or third-party 3D models are shipped. Landmarks were modelled by hand from
  freely viewable reference photos, which are not included.
- Techniques follow the campus-simulator guide in `docs/campus-simulator-guide/` (distilled from Stanford
  Simulator); no code, assets or design were copied from it.
