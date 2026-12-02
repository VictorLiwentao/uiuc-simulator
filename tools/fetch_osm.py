"""Fetch OSM data for the bbox once and cache it.

  python3 tools/fetch_osm.py          # base map -> data/osm.json, then points of interest -> data/pois.json
  python3 tools/fetch_osm.py base     # only the base map
  python3 tools/fetch_osm.py pois     # only the points of interest (shops, signals, bus stops, hydrants...)
  add --force to refetch a cache that already exists (default: an existing cache is kept, except the base map
  when it is asked for explicitly or with no arguments, which keeps the old behaviour).
"""
import json, os, sys, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
from config import BBOX
S, W, N, E = BBOX
b = f"{S},{W},{N},{E}"
DATA = os.path.join(os.path.dirname(__file__), "..", "data")
UA = "campus-sim-bake/1.0 (one-time bake)"

Q = f"""[out:json][timeout:240];
(
  way["building"]({b}); relation["building"]({b}); way["building:part"]({b});
  way["highway"]({b});
  way["landuse"]({b}); relation["landuse"]({b});
  way["leisure"]({b}); relation["leisure"]({b});
  way["natural"~"wood|scrub|water|grassland|sand|tree_row"]({b}); relation["natural"~"wood|water"]({b});
  way["waterway"]({b});
  way["amenity"]({b}); relation["amenity"~"university|college|parking"]({b});
  way["railway"]({b});
  node["natural"="tree"]({b});
  node["amenity"~"bench|fountain|bicycle_parking|waste_basket"]({b});
  node["highway"="street_lamp"]({b});
  node["historic"]({b}); node["tourism"]({b});
);
out body;
>;
out skel qt;"""

# Points of interest for street life (src/streetlife.js): storefronts, street furniture, signals, transit stops.
# Ways/relations come back with a centre point and their tags (shop-tagged buildings included).
FOOD = "restaurant|cafe|fast_food|bar|pub|biergarten|food_court|ice_cream|nightclub|bank|pharmacy|library|cinema|theatre|post_office|dentist|doctors|clinic|veterinary|bureau_de_change|money_transfer|car_rental|bicycle_rental|fuel|marketplace|arts_centre|community_centre|coworking_space|childcare|driving_school|language_school|music_school|events_venue|townhall"
FURN = "waste_basket|waste_disposal|recycling|post_box|parking_meter|vending_machine|telephone|drinking_water|atm|bench|bicycle_parking|bicycle_repair_station|charging_station|clock|shelter|loading_dock|letter_box|parcel_locker"
QP = f"""[out:json][timeout:180][bbox:{b}];
(
  nwr["shop"];
  nwr["amenity"~"^({FOOD})$"];
  nwr["craft"];
  nwr["office"]["name"];
  nwr["tourism"~"^(hotel|motel|guest_house|hostel)$"];
  nwr["leisure"~"^(fitness_centre|bowling_alley|amusement_arcade|escape_game|dance|sports_centre)$"]["name"];
);
out body center qt;
(
  node["highway"~"^(traffic_signals|stop|give_way|crossing|bus_stop|mini_roundabout|turning_circle)$"];
  node["public_transport"~"^(stop_position|platform)$"];
  way["public_transport"="platform"];
  way["highway"="platform"];
  node["emergency"~"^(fire_hydrant|phone|defibrillator)$"];
  node["amenity"~"^({FURN})$"];
  node["power"~"^(pole|tower|portal|transformer)$"];
  node["man_made"~"^(utility_pole|street_cabinet|flagpole|surveillance|monitoring_station)$"];
  node["advertising"];
  node["vending"];
  node["barrier"~"^(bollard|gate|lift_gate)$"];
  node["traffic_calming"];
  node["traffic_sign"];
);
out body center qt;
way["power"~"^(line|minor_line|cable)$"]["location"!="underground"];
out body geom qt;"""


def fetch(query, out, label):
    req = urllib.request.Request("https://overpass-api.de/api/interpreter",
        data=urllib.parse.urlencode({"data": query}).encode(),
        headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=300) as r:
        raw = r.read()
    d = json.loads(raw)
    with open(out, "wb") as f: f.write(raw)
    print(label, len(raw), "bytes", len(d["elements"]), "elements ->", os.path.relpath(out))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    force = "--force" in sys.argv
    want = set(args) or {"base", "pois"}
    if "base" in want:
        fetch(Q, os.path.join(DATA, "osm.json"), "base map")
    if "pois" in want:
        out = os.path.join(DATA, "pois.json")
        if os.path.exists(out) and not force:
            print("pois.json is cached; pass --force to refetch")
        else:
            fetch(QP, out, "points of interest")
