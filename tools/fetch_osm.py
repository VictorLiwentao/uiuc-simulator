"""Fetch OSM data for the bbox once and cache it to data/osm.json."""
import json, os, sys, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
from config import BBOX
S, W, N, E = BBOX
b = f"{S},{W},{N},{E}"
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
out = os.path.join(os.path.dirname(__file__), "..", "data", "osm.json")
req = urllib.request.Request("https://overpass-api.de/api/interpreter",
    data=urllib.parse.urlencode({"data": Q}).encode(),
    headers={"User-Agent": "campus-sim-bake/1.0 (one-time bake)"})
with urllib.request.urlopen(req, timeout=300) as r:
    raw = r.read()
d = json.loads(raw)
with open(out, "wb") as f: f.write(raw)
print(len(raw), "bytes", len(d["elements"]), "elements")
