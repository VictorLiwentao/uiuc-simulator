# UIUC Simulator

Play it at **https://illinoissimulator.com**.

An unofficial, walkable, 1:1 recreation of the University of Illinois Urbana-Champaign campus in the browser,
in Champaign's live time and weather (or held at golden hour), on the real lie of the land (USGS lidar elevation).
Other visitors walk the campus with you, and you can race, tag and snowball-fight them. Built with three.js from OpenStreetMap data. Not affiliated with or endorsed by the
University of Illinois.

## Play

- Desktop: WASD to walk, Shift to run, Space to jump (bell on the bike), mouse to look (click to capture, or drag),
  E to interact, B for the bike, V for the hoverboard (Space climbs, C descends, Shift boosts), L for your light
  (it comes on by itself after dark), F to throw a frisbee (and to throw in disc golf), H to wave, T for the next goal,
  M for the map, J for the journal, N for who's online, Esc for the menu (Q/E switch its tabs).
- With other players: G throws a snowball (when it snows, or during a Snowball Showdown) or the team frisbee,
  Enter (or /) types a message, X opens quick chat and emotes, Z pings a spot, Enter also accepts an invite.
- Phone: left thumb to walk (push past the rim to run), drag on the right to look, buttons for the rest (the Light
  button appears once it gets dark).

The travel dock at the bottom (a Walk / Bike / Board switch on phones) shows how you're getting around, with the
controls for that mode just above it. Short tips appear only when someone hasn't found a control yet (high up on the
hoverboard without ever pressing C: "Hold C to fly down") and stop once it's been used.

Start anywhere: "Choose where to start" on the title screen (Siebel CS, Grainger, the Union, the stadium and more),
"Continue" picks up where you left off, and the pause menu or the map lets you travel. A compass at the top
points to your next goal from the journal.

Settings: music and sound-effect volume, bloom and colour grading (High quality), camera follow, weather (Live, Fair, Clear, Cloudy, Rain, Storm, Snow, Fog), clock (held golden hour, let it pass,
or Champaign's real time), and other players on or off. Live weather is fetched from Open-Meteo every 10 minutes.

After dark: your light comes on at dusk (a clip-on lamp on foot, a headlight on the bike and the hoverboard; L or the
Light button turns it off and on), a soft light keeps you visible, and about 9,000 lamp posts light the town: acorn
lamps along the Quad and campus paths, cobra-head street lights along the streets, plus the lamps mapped in
OpenStreetMap. They are placed from the road and path network at load (`src/lamps.js`) and light the ground, walls and
people around them through a light map, on every quality setting. So do the entrances (a light over every door, the
lanterns and globes that landmark modules hang with `kit.lamp`) and shop windows. Settings › After dark › Night
visibility: Natural (darkest, moodiest), Balanced or Bright; "Your light" can wait for L instead of coming on by itself.

Player counts ("N playing now", all-time totals) come from a small Cloudflare Worker in `workers/stats/`
(stats page: https://stats.illinoissimulator.com). It stores only a random per-browser ID and counters.

Multiplayer is peer-to-peer (WebRTC via [Trystero](https://github.com/dmotz/trystero)); public Nostr relays only
introduce browsers to each other, and there is no server. Players share position, look, name, waves, emotes,
quick-chat phrases, typed messages and game moves. Because connections are direct, other players can see your
IP address; turning "See other players" off disconnects. Rooms hold 24 players; more spill into further rooms.
"Play with friends" in the Online tab makes a private room with a 5-letter code and a link (`?room=CODE`).

Typed chat (up to 80 characters) shows as speech bubbles and in a chat log. On the public campus only players within
100 m get a message; in a private room everyone does. With no server to moderate, every message goes through a filter
(`src/social/filter.js`) on the way out and again on arrival: rude words are masked, slurs and threats are dropped,
and links, handles, emails, phone numbers, street addresses and requests for personal info are refused. Player names
use the same filter. Anyone can be muted (click their name in the chat, or in the Online tab); a player whose messages
keep failing the filter on arrival is muted automatically. Settings › Online › Text chat: Nearby players, Private rooms
only, or Off.

Playing together: hoverboard, bike and foot races with lobbies and invites, tag, a team frisbee catch, snowball
fights, and a campus event every 15 minutes (Snowball Showdown on the Quad at :00, Hoverboard Rally at :15, Quad Tag
at :30, Flash Mob at the Alma Mater at :45), all from the clock, so everyone online gets the same schedule.

Things to do: find Pinto Bean, befriend the Main Quad squirrels (and offer them pecans), rub Lincoln's nose, play
the Altgeld chimes, pose with the Alma Mater, walk the Quad, stay out of the Morrow Plots, make the passing period
from the Engineering Quad to the South Quad, feed the koi at Japan House, the Eternal Flame, and a rumour about
Altgeld's basement. Plus 12 side quests from students around campus, 4 hoverboard ring races with ghosts and medals,
Chime Hero (songs on the real Altgeld bells), 9 holes of disc golf on the Quad, 8 secrets, and a shop of boards,
glows, trails, bike paint and hats bought with acorns.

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
python3 tools/fetch_osm.py      # one Overpass request, cached to data/osm.json (not committed)
python3 tools/fetch_osm.py pois # shops and amenities for the storefronts, cached to data/pois.json
python3 tools/fetch_dem.py      # USGS 3DEP 2 m elevation for the map box, data/dem/ (~25 MB, not committed)
npm run bake                    # build_world.py -> world.json, bake_terrain.py -> terrain.bin, -> data/pack/*.gz
python3 tools/restore_loops.py  # only the closed walks, into the pack as it is (a full bake also rerolls cars and trees)
```

Coordinates are local metres (+x east, +z south) around the Main Quad (40.10735, -88.22720); see
`tools/config.py` and `src/config.js`. Building styles live in `tools/styles.py`; the user's list of places in
`data/places_wanted.json` (match report in `data/places_report.txt`).

Hand-modelled landmarks are in `src/landmarks/` (brief: `docs/landmarks.md`).

## Build and deploy

```
npm run build        # dist/ (bundled, minified, content-hashed, data pack copied)
npm run check        # headless boot check against dist/, fails on console errors
npm run crowd        # who is about at every place you can arrive at, the worst places first; fails if people stand inside
                     # each other or pile up on one stretch of path (npm run check runs it too)
npm run flicker      # fails on new overlapping faces < 5.5 mm apart (z-fighting), naming the source lines; --update
npm run holes        # fails on new see-through walls and roofs (one-sided faces seen from behind), with pictures; --update
npm run ground       # checks walks, kerbs, street trees and hydrants from the map data, no browser (loose ends, slivers, a kerb on
                     # another street); fails on what tools/ground-baseline.json doesn't have; -- --write renews it
npm run loading      # breaks the load of dist/ the ways a phone's breaks (dropped line, old page, no memory...) and checks
                     # that the title still comes up or the page says what is wrong, and what the play stats count
npm run hud          # plays a first visit at eight phone sizes; fails if any message, card or button covers another, or you, or is never seen
npm run words        # fails on any text that would still name a key on a phone
npm run feet         # measures every parked bike's tyres, and at ten places people's soles, against the drawn ground under them;
                     # fails when one is more than 1.5 cm off (2.5 cm for a sole)
```

`.github/workflows/pages.yml` deploys `dist/` to GitHub Pages on every push to `main`.

## Credits and licences

- Map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL):
  https://www.openstreetmap.org/copyright. The baked `data/world.json` / `data/pack/` is a derivative database
  and is also under the ODbL.
- three.js (MIT). Trystero (MIT) for peer-to-peer multiplayer.
- People: the Microsoft Rocketbox Avatar Library (MIT), avatars and motion capture:
  https://github.com/microsoft/Microsoft-Rocketbox. Licence in `data/people/LICENSE.txt`; `tools/people/` rebuilds them.
- Live weather data by Open-Meteo.com, under CC BY 4.0: https://open-meteo.com/.
- Elevation: USGS 3D Elevation Program (3DEP) bare-earth DEM from The National Map (public domain), smoothed to
  6 m, with level pads under buildings and bridges carried over water. Gameplay runs on the flat map; the land is
  applied when drawing (`src/terrain.js`), so `?flat` shows the old flat world.
- No photos, map tiles, fonts or third-party 3D models are shipped. Landmarks were modelled by hand from
  freely viewable reference photos, which are not included.
- Techniques follow the campus-simulator guide in `docs/campus-simulator-guide/` (distilled from Stanford
  Simulator); no code, assets or design were copied from it.
