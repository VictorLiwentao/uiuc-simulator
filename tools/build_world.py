"""Bake data/osm.json into data/world.json (local decimetres) for the browser.

Run: python3 tools/build_world.py
"""
import json, math, os, sys, random, collections
sys.path.insert(0, os.path.dirname(__file__))
from config import proj, LAT0, LON0, BBOX
from styles import STYLE_TABLE, ARCHETYPES, pick_archetype

ROOT = os.path.join(os.path.dirname(__file__), "..")
D = json.load(open(os.path.join(ROOT, "data", "osm.json")))
WANT = json.load(open(os.path.join(ROOT, "data", "places_wanted.json")))
random.seed(7)

nodes, ways, rels = {}, {}, {}
for e in D["elements"]:
    t = e["type"]
    if t == "node":
        if "lat" in e:
            x, z = proj(e["lat"], e["lon"])
            n = nodes.get(e["id"])
            if n is None or "tags" in e:
                nodes[e["id"]] = {"x": x, "z": z, "tags": e.get("tags", {})}
    elif t == "way":
        w = ways.get(e["id"])
        if w is None or "tags" in e:
            ways[e["id"]] = {"nodes": e.get("nodes", []), "tags": e.get("tags", {})}
    elif t == "relation":
        rels[e["id"]] = {"members": e.get("members", []), "tags": e.get("tags", {})}

S, W, N, E = BBOX
MINX, MAXZ = proj(S, W)
MAXX, MINZ = proj(N, E)

def way_pts(wid):
    w = ways.get(wid)
    if not w: return None
    pts = [(nodes[n]["x"], nodes[n]["z"]) for n in w["nodes"] if n in nodes]
    return pts if len(pts) >= 2 else None

def area(r):
    a = 0
    for i in range(len(r)):
        x1, z1 = r[i]; x2, z2 = r[(i + 1) % len(r)]
        a += x1 * z2 - x2 * z1
    return a / 2

def dp(pts, eps):
    if len(pts) < 3: return pts
    if pts[0] == pts[-1] and len(pts) > 3:   # a closed line (a sidewalk round a block): in two halves, or it shrinks to a point
        far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
        if 0 < far < len(pts) - 1: return dp(pts[:far + 1], eps)[:-1] + dp(pts[far:], eps)
    def rec(a, b):
        (x1, z1), (x2, z2) = pts[a], pts[b]
        dx, dz = x2 - x1, z2 - z1
        L = math.hypot(dx, dz) or 1e-9
        best, bi = -1, -1
        for i in range(a + 1, b):
            x, z = pts[i]
            d = abs(dz * (x - x1) - dx * (z - z1)) / L
            if d > best: best, bi = d, i
        if best > eps:
            return rec(a, bi)[:-1] + rec(bi, b)
        return [pts[a], pts[b]]
    return rec(0, len(pts) - 1)

def simplify_ring(r, eps):
    if r[0] == r[-1]: r = r[:-1]
    if len(r) < 3: return None
    # split ring at the farthest point from r[0] so DP keeps shape
    far = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    a = dp(r[:far + 1], eps); b = dp(r[far:] + [r[0]], eps)
    out = a[:-1] + b[:-1]
    # drop near-duplicate points
    o2 = []
    for p in out:
        if not o2 or math.hypot(p[0] - o2[-1][0], p[1] - o2[-1][1]) > 0.15: o2.append(p)
    return o2 if len(o2) >= 3 else None

def stitch(member_ways):
    """Join way point lists end-to-end into closed rings."""
    segs = [p[:] for p in member_ways if p]
    rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]: cur += s[1:]
                elif s[-1] == cur[-1]: cur += s[::-1][1:]
                elif s[-1] == cur[0]: cur = s[:-1] + cur
                elif s[0] == cur[0]: cur = s[::-1][:-1] + cur
                else: continue
                segs.pop(i); changed = True; break
        if len(cur) >= 4 and cur[0] == cur[-1]: rings.append(cur)
    return rings

def polys_of(kind, oid):
    """Returns list of (outer, [holes]) for a way or multipolygon relation."""
    if kind == "way":
        p = way_pts(oid)
        if not p or p[0] != p[-1] or len(p) < 4: return []
        return [(p, [])]
    r = rels[oid]
    outers = stitch([way_pts(m["ref"]) for m in r["members"] if m["type"] == "way" and m.get("role") in ("outer", "")])
    inners = stitch([way_pts(m["ref"]) for m in r["members"] if m["type"] == "way" and m.get("role") == "inner"])
    res = []
    for o in outers:
        hs = [h for h in inners if point_in(h[0], o)]
        res.append((o, hs))
    return res

def point_in(p, ring):
    x, z = p; inside = False
    n = len(ring)
    for i in range(n):
        x1, z1 = ring[i]; x2, z2 = ring[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1 + 1e-12) + x1:
            inside = not inside
    return inside

def dm(v): return int(round(v * 10))
def flat(r): return [c for p in r for c in (dm(p[0]), dm(p[1]))]
def num(s):
    try: return float(str(s).split(";")[0].replace("m", "").strip())
    except Exception: return None
def in_box(p, pad=0): return MINX - pad <= p[0] <= MAXX + pad and MINZ - pad <= p[1] <= MAXZ + pad

names, name_idx = [], {}
def nid(n):
    if not n: return -1
    if n not in name_idx: name_idx[n] = len(names); names.append(n)
    return name_idx[n]

# ---------------------------------------------------------------- buildings
SKIP_B = {"roof", "construction", "bridge", "carport", "ruins", "no"}
buildings = []
seen_b = set()
srcs = [("way", i, w["tags"]) for i, w in ways.items() if "building" in w["tags"]]
srcs += [("relation", i, r["tags"]) for i, r in rels.items() if "building" in r["tags"]]
for kind, oid, tags in srcs:
    btype = tags.get("building")
    if btype in SKIP_B or tags.get("location") == "underground": continue
    # bus shelters are drawn with the MTD stops; picnic shelters and gazebos are open roofs, not boxes
    if tags.get("amenity") == "shelter": continue
    if kind == "way" and "building:part" in tags and btype is None: continue
    for outer, holes in polys_of(kind, oid):
        o = simplify_ring(outer, 0.5)
        if not o: continue
        a = abs(area(o))
        if a < 12: continue
        c = (sum(p[0] for p in o) / len(o), sum(p[1] for p in o) / len(o))
        if not in_box(c): continue
        if area(o) < 0: o = o[::-1]   # CCW in x/z (with +z south => CW on the map)
        hs = []
        for h in holes:
            h2 = simplify_ring(h, 0.5)
            if h2 and abs(area(h2)) > 20:
                if area(h2) > 0: h2 = h2[::-1]
                hs.append(h2)
        name = tags.get("name") or tags.get("old_name")
        levels = num(tags.get("building:levels"))
        h = num(tags.get("height"))
        mh = num(tags.get("min_height")) or 0
        if mh == 0 and tags.get("building:min_level"):
            mh = (num(tags.get("building:min_level")) or 0) * 3.6
        st = STYLE_TABLE.get(name or "", {})
        arch_name = st.get("arch") or pick_archetype(btype, tags, a, name)
        arch = ARCHETYPES[arch_name]
        if st.get("h"): h = st["h"]
        if not h:
            if levels:
                fh = arch.get("floor", 3.7)
                h = levels * fh + (1.5 if fh > 3.2 else 1.0)
            elif btype in ("house", "detached", "semidetached_house", "residential", "terrace"): h = 7.0
            elif btype in ("garage", "garages", "shed", "kiosk", "hut", "carport"): h = 3.4
            elif btype in ("warehouse", "industrial", "farm_auxiliary", "barn"): h = 8.5
            # untyped (building=yes) footprints sized like a shed or a house get that height, not an office block's
            elif arch_name == "garage": h = 3.4
            elif arch_name == "house": h = 7.0 if a < 200 else 8.5
            elif btype == "apartments": h = min(10 + math.sqrt(a) / 8, 16)
            else: h = min(9 + math.sqrt(a) / 6, 19)
        roof = tags.get("roof:shape") or st.get("roof") or arch.get("roof", "flat")
        if roof in ("gabled", "hipped", "pyramidal", "saltbox", "quadruple_saltbox"): roof = "hipped" if roof != "gabled" else "gabled"
        elif roof not in ("flat", "dome", "round", "hipring"): roof = "flat"
        roof_h = 0
        obb = None
        if roof in ("gabled", "hipped"):
            obb = min_rect(o) if 'min_rect' in globals() else None
        buildings.append({
            "o": o, "hs": hs, "h": h, "mh": mh, "roof": roof, "arch": arch_name, "name": name,
            "id": f"{kind[0]}{oid}", "a": a, "st": st, "btype": btype, "c": c,
        })

def min_rect(r):
    """Minimum-area oriented bounding rectangle: (cx, cz, angle, L, W)."""
    best = None
    n = len(r)
    for i in range(n):
        x1, z1 = r[i]; x2, z2 = r[(i + 1) % n]
        ang = math.atan2(z2 - z1, x2 - x1)
        ca, sa = math.cos(ang), math.sin(ang)
        us = [x * ca + z * sa for x, z in r]; vs = [-x * sa + z * ca for x, z in r]
        A = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or A < best[0]:
            u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
            cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
            best = (A, cu * ca - cv * sa, cu * sa + cv * ca, ang, u1 - u0, v1 - v0)
    return best

# Pitched roofs: only for footprints that are close to their bounding rectangle.
for b in buildings:
    if b["roof"] in ("gabled", "hipped"):
        A, cx, cz, ang, L, Wd = min_rect(b["o"])
        if b["a"] / max(A, 1e-6) < 0.78 or len(b["o"]) > 14:
            # L-shapes etc: keep a low hipped look by falling back to flat with parapet for big ones
            if b["a"] > 500: b["roof"] = "flat"; continue
        if L < Wd: ang += math.pi / 2; L, Wd = Wd, L
        b["obb"] = (cx, cz, ang, L, Wd)
        pitch = ARCHETYPES[b["arch"]].get("pitch", 0.5)
        b["rh"] = min(Wd * 0.5 * pitch, 7 if b["a"] < 400 else 10)

# ---------------------------------------------------------------- grid for point queries
CELL = 25.0
bgrid = collections.defaultdict(list)
for i, b in enumerate(buildings):
    xs = [p[0] for p in b["o"]]; zs = [p[1] for p in b["o"]]
    for gx in range(int(min(xs) // CELL), int(max(xs) // CELL) + 1):
        for gz in range(int(min(zs) // CELL), int(max(zs) // CELL) + 1):
            bgrid[(gx, gz)].append(i)
def in_building(x, z, pad=0.0):
    for i in bgrid.get((int(x // CELL), int(z // CELL)), ()):
        if point_in((x, z), buildings[i]["o"]): return True
        if pad > 0:
            o = buildings[i]["o"]
            for k in range(len(o)):
                if seg_dist((x, z), o[k], o[(k + 1) % len(o)]) < pad: return True
    return False
def seg_dist(p, a, b):
    px, pz = p; ax, az = a; bx, bz = b
    dx, dz = bx - ax, bz - az
    L2 = dx * dx + dz * dz
    t = 0 if L2 == 0 else max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L2))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)

# ---------------------------------------------------------------- roads & paths
ROAD = {  # class code, default width
    "motorway": (0, 14), "trunk": (0, 12), "primary": (0, 13), "secondary": (0, 12), "tertiary": (0, 10),
    "primary_link": (0, 7), "secondary_link": (0, 7), "tertiary_link": (0, 6),
    "residential": (1, 8), "unclassified": (1, 7), "living_street": (1, 6), "service": (2, 4.5), "busway": (1, 7),
    "pedestrian": (3, 6), "footway": (4, 2.2), "path": (4, 2.0), "cycleway": (5, 2.4), "steps": (6, 2.5),
    "track": (7, 3), "bridleway": (7, 2),
}
roads = []
road_src = []   # per road: (osm way id, simplified points, cls, width, tags) for the street-life bake
road_segs = collections.defaultdict(list)
for wid, w in ways.items():
    t = w["tags"]; hw = t.get("highway")
    if hw not in ROAD or t.get("area") == "yes" or t.get("tunnel") in ("yes", "building_passage") and hw not in ("footway", "path"):
        continue
    if t.get("indoor") == "yes" or t.get("level", "0").startswith("-"): continue
    p = way_pts(wid)
    if not p: continue
    if not any(in_box(q, 50) for q in p): continue
    cls, wdt = ROAD[hw]
    if t.get("footway") == "sidewalk": wdt = 1.8
    if t.get("footway") == "crossing": cls = 8; wdt = 3
    if hw == "service" and t.get("service") in ("parking_aisle", "driveway"): wdt = 3.5 if t["service"] == "driveway" else 5.5
    if t.get("width") and num(t["width"]): wdt = max(1.2, min(num(t["width"]), 30))
    elif t.get("lanes") and num(t["lanes"]) and cls <= 1: wdt = max(wdt, num(t["lanes"]) * 3.3 + 1.0)
    if cls in (4, 5) and t.get("surface") in ("gravel", "fine_gravel", "dirt", "ground", "compacted"): cls = 7
    p = dp(p, 0.4)
    ri = len(roads)
    roads.append([cls, dm(wdt), flat(p), nid(t.get("name")) if cls <= 1 else -1])
    road_src.append((wid, p, cls, wdt, t))
    for k in range(len(p) - 1):
        a, b = p[k], p[k + 1]
        for gx in range(int(min(a[0], b[0]) // CELL), int(max(a[0], b[0]) // CELL) + 1):
            for gz in range(int(min(a[1], b[1]) // CELL), int(max(a[1], b[1]) // CELL) + 1):
                road_segs[(gx, gz)].append((a, b, wdt / 2))
def near_road(x, z, pad):
    for gx in (int(x // CELL) - 1, int(x // CELL), int(x // CELL) + 1):
        for gz in (int(z // CELL) - 1, int(z // CELL), int(z // CELL) + 1):
            for a, b, hw in road_segs.get((gx, gz), ()):
                if seg_dist((x, z), a, b) < hw + pad: return True
    return False

# ---------------------------------------------------------------- areas
def area_class(t):
    lu, le, na, am = t.get("landuse"), t.get("leisure"), t.get("natural"), t.get("amenity")
    if na == "water" or t.get("water") or lu in ("reservoir", "basin") or le == "swimming_pool": return "water"
    if le in ("pitch",):
        sp = t.get("surface", "")
        if t.get("sport") in ("tennis", "basketball") or sp in ("asphalt", "concrete", "hard", "acrylic"): return "court"
        return "pitch"
    if le == "track" or t.get("sport") == "running" and le == "track": return "track"
    if le == "stadium": return "stadium"
    if na in ("wood", "scrub") or lu == "forest" or le == "nature_reserve": return "wood"
    if lu == "farmland": return "farm"
    if am == "parking" and t.get("parking", "surface") in ("surface", "") or lu == "parking": return "parking"
    if t.get("highway") in ("pedestrian", "footway", "platform") and t.get("area") == "yes": return "plaza"
    if am in ("parking",): return None
    if le in ("park", "garden", "golf_course", "dog_park") or lu in ("grass", "meadow", "village_green", "recreation_ground", "cemetery", "orchard") or na in ("grassland",): return "grass"
    if le == "playground": return "playground"
    if na == "sand" or lu == "construction": return "sand"
    if lu in ("retail", "commercial"): return "urban"
    if lu == "railway": return "rail"
    return None
AREA_ORDER = ["urban", "rail", "farm", "grass", "wood", "sand", "parking", "plaza", "playground", "pitch", "court", "track", "stadium", "water"]
areas = []
area_src = [("way", i, w["tags"]) for i, w in ways.items()] + [("relation", i, r["tags"]) for i, r in rels.items()]
for kind, oid, t in area_src:
    if "building" in t: continue
    cls = area_class(t)
    if not cls: continue
    for outer, holes in polys_of(kind, oid):
        o = simplify_ring(outer, 0.8)
        if not o or abs(area(o)) < 15: continue
        if not any(in_box(q, 200) for q in o): continue
        hs = [h2 for h2 in (simplify_ring(h, 0.8) for h in holes) if h2]
        areas.append((AREA_ORDER.index(cls), cls, o, hs, t.get("name")))
areas.sort(key=lambda a: (a[0], -abs(area(a[2]))))

# waterways (lines)
waterlines = []
for wid, w in ways.items():
    t = w["tags"]
    if t.get("waterway") in ("stream", "river", "canal", "ditch", "drain") and t.get("tunnel") not in ("culvert", "yes"):
        p = way_pts(wid)
        if p and any(in_box(q, 50) for q in p):
            waterlines.append([dm(num(t.get("width")) or (4 if t["waterway"] in ("stream", "river") else 2)), flat(dp(p, 0.6))])

rails = []
for wid, w in ways.items():
    t = w["tags"]
    if t.get("railway") in ("rail", "light_rail") and t.get("service") not in ("yard",) and t.get("tunnel") != "yes":
        p = way_pts(wid)
        if p and any(in_box(q, 50) for q in p): rails.append(flat(dp(p, 0.5)))

# ---------------------------------------------------------------- trees
trees = []
tree_grid = collections.defaultdict(list)
def add_tree(x, z, h, kind, mind=4.0):
    gk = (int(x // 10), int(z // 10))
    for gx in (gk[0] - 1, gk[0], gk[0] + 1):
        for gz in (gk[1] - 1, gk[1], gk[1] + 1):
            for (tx, tz) in tree_grid.get((gx, gz), ()):
                if (tx - x) ** 2 + (tz - z) ** 2 < mind * mind: return False
    tree_grid[gk].append((x, z))
    trees.append([dm(x), dm(z), dm(h), kind])
    return True
# species: 0 broadleaf round (oak/maple), 1 elm vase, 2 conifer, 3 small ornamental
for n in nodes.values():
    t = n["tags"]
    if t.get("natural") != "tree": continue
    if not in_box((n["x"], n["z"]), 30): continue
    h = num(t.get("height")) or random.uniform(9, 17)
    lt = t.get("leaf_type"); g = (t.get("genus") or t.get("species") or t.get("taxon") or "").lower()
    if lt == "needleleaved" or any(s in g for s in ("pinus", "picea", "abies", "thuja", "juniper", "taxus", "pine", "spruce")): k = 2
    elif "ulmus" in g or "elm" in g or "zelkova" in g: k = 1
    elif any(s in g for s in ("malus", "prunus", "cercis", "cornus", "syringa", "amelanchier", "magnolia")): k = 3; h = min(h, 8)
    else: k = 0
    add_tree(n["x"], n["z"], h, k, 2.0)
# street trees along residential / tertiary streets
for r in roads:
    cls, wdt, pts = r[0], r[1] / 10, r[2]
    if cls not in (0, 1): continue
    P = [(pts[i] / 10, pts[i + 1] / 10) for i in range(0, len(pts), 2)]
    for k in range(len(P) - 1):
        (x1, z1), (x2, z2) = P[k], P[k + 1]
        L = math.hypot(x2 - x1, z2 - z1)
        if L < 4: continue
        ux, uz = (x2 - x1) / L, (z2 - z1) / L
        s = random.uniform(0, 8)
        while s < L:
            for side in (-1, 1):
                if random.random() < 0.28: continue
                off = wdt / 2 + random.uniform(2.6, 4.5)
                x = x1 + ux * s - uz * off * side; z = z1 + uz * s + ux * off * side
                if not in_box((x, z)) or in_building(x, z, 2.5) or near_road(x, z, 1.4): continue
                add_tree(x, z, random.uniform(10, 18), 0 if random.random() < 0.8 else 1, 6.0)
            s += random.uniform(9, 15)
# woods: clustered scatter
for _, cls, o, hs, _n in areas:
    if cls != "wood": continue
    xs = [p[0] for p in o]; zs = [p[1] for p in o]
    A = abs(area(o)); cnt = int(A / 45)
    for _ in range(min(cnt, 4000)):
        x = random.uniform(min(xs), max(xs)); z = random.uniform(min(zs), max(zs))
        if not in_box((x, z)) or not point_in((x, z), o) or any(point_in((x, z), h) for h in hs): continue
        if near_road(x, z, 1.0) or in_building(x, z, 2): continue
        add_tree(x, z, random.uniform(11, 20), 0 if random.random() < 0.75 else (2 if random.random() < 0.5 else 1), 4.5)

# ---------------------------------------------------------------- props
props = {"bench": [], "lamp": [], "fountain": [], "bike": []}
for n in nodes.values():
    t = n["tags"]; x, z = n["x"], n["z"]
    if not in_box((x, z)): continue
    if t.get("amenity") == "bench": props["bench"].append([dm(x), dm(z)])
    elif t.get("highway") == "street_lamp": props["lamp"].append([dm(x), dm(z)])
    elif t.get("amenity") == "fountain": props["fountain"].append([dm(x), dm(z)])
    elif t.get("amenity") == "bicycle_parking": props["bike"].append([dm(x), dm(z)])

# ---------------------------------------------------------------- places (user's list)
by_name = collections.defaultdict(list)
for i, b in enumerate(buildings):
    if b["name"]: by_name[b["name"]].append(("b", i))
for i, a in enumerate(areas):
    if a[4]: by_name[a[4]].append(("a", i))
for nd in nodes.values():
    if nd["tags"].get("name") and (nd["tags"].get("tourism") or nd["tags"].get("historic")):
        by_name[nd["tags"]["name"]].append(("n", nd))
for wid, w in ways.items():
    t = w["tags"]
    if t.get("name") and (t.get("leisure") or t.get("landuse") or t.get("tourism") or t.get("amenity") in ("university", "hospital")):
        by_name[t["name"]].append(("w", wid))
for rid, r in rels.items():
    t = r["tags"]
    if t.get("name") and (t.get("leisure") or t.get("landuse") or t.get("amenity") in ("university", "hospital")):
        by_name[t["name"]].append(("r", rid))
b_by_id = {b["id"]: i for i, b in enumerate(buildings)}

places, report = [], []
for rank, (disp, spec) in enumerate(WANT, 1):
    ent = None
    if isinstance(spec, dict):
        if spec.get("out"): report.append(f"{rank:3d} {disp}: OUTSIDE bounds"); continue
        x, z = proj(*spec["ll"])
        ent = {"poly": None, "c": (x, z), "r": spec["r"]}
    else:
        for cand in spec:
            if cand.startswith("@way/"):
                bid = "w" + cand[5:]
                if bid in b_by_id: ent = {"poly": buildings[b_by_id[bid]]["o"], "c": buildings[b_by_id[bid]]["c"], "bi": b_by_id[bid]}; break
            hits = by_name.get(cand)
            if not hits: continue
            # prefer areas/buildings with polygons, largest
            best = None
            for kind, ref in hits:
                if kind == "b":
                    poly, bi = buildings[ref]["o"], ref
                elif kind == "a":
                    poly, bi = areas[ref][2], None
                elif kind == "w":
                    pts = way_pts(ref); poly = pts if pts and pts[0] == pts[-1] else None; bi = None
                    if poly: poly = poly[:-1]
                elif kind == "r":
                    ps = polys_of("relation", ref); poly = max((p[0] for p in ps), key=lambda r: abs(area(r)), default=None); bi = None
                    if poly: poly = poly[:-1]
                else:
                    poly, bi = None, None
                    if best is None: best = {"poly": None, "c": (ref["x"], ref["z"]), "r": 25}
                    continue
                if not poly or len(poly) < 3: continue
                A = abs(area(poly))
                if best is None or best.get("A", -1) < A:
                    c = (sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly))
                    best = {"poly": poly, "c": c, "A": A, "bi": bi}
            if best: ent = best; break
    if not ent:
        report.append(f"{rank:3d} {disp}: NOT FOUND"); continue
    c = ent["c"]
    if not in_box(c, 100):
        report.append(f"{rank:3d} {disp}: outside box at {c[0]:.0f},{c[1]:.0f}"); continue
    rec = {"n": disp, "rank": rank, "c": [dm(c[0]), dm(c[1])]}
    if ent.get("poly"): rec["poly"] = flat(simplify_ring(ent["poly"] + [ent["poly"][0]], 1.0) or ent["poly"])
    else: rec["r"] = dm(ent.get("r", 30))
    if ent.get("bi") is not None: rec["bid"] = buildings[ent["bi"]]["id"]
    places.append(rec)
    report.append(f"{rank:3d} {disp}: ok at ({c[0]:.0f}, {c[1]:.0f}) {'bldg ' + rec.get('bid', '') if 'bid' in rec else ''}")

# other named things for minor banners: every named building
# ---------------------------------------------------------------- street life (storefronts, signals, curbs...)
# Everything src/streetlife.js needs, under one new key "street". Positions in decimetres, angles in milliradians.
#   names   : strings for signs (business names, category labels, abbreviated street names)
#   shops   : [ax, az, bx, bz, cat, name, flags, h, front, bi]  storefront frontage on a wall (a->b in ring order, so the
#             outward normal is (dz, -dx)); cat 0 cafe 1 restaurant 2 fast food 3 bar 4 retail 5 grocery/pharmacy
#             6 service 7 venue; flags 1 outdoor seating 2 unnamed (category sign) 4 corner; h building height;
#             front = clear distance from the wall to the street edge; bi = index into "b"
#   signals : [x, z, phase, [[ang, hw, cls, name], ...legs]]  signalised intersections
#   stops   : flat [x, z, yaw, all] stop signs (yaw = direction the sign face looks)
#   blades  : flat [x, z, angA, nameA, angB, nameB] street-name sign posts at unsignalised corners
#   bus     : flat [x, z, yaw, flags, name] MTD stops (yaw faces the street; flags 1 shelter 2 bench)
#   hydrants, cans, boxes, meters : flat [x, z, yaw]
#   curbs   : flat [road, side, s0, s1, park] runs along a road edge (side +1 right of travel / -1 left, in x-east z-south; s along the
#             simplified polyline; park 0 = curb at the road edge, 1..9 = parking lane outside the edge, occupancy)
#   power   : [[kind, x0, z0, x1, z1, ...]] pole lines (kind 0 wooden distribution, 1 steel transmission)
SPD = json.load(open(os.path.join(ROOT, "data", "pois.json"))) if os.path.exists(os.path.join(ROOT, "data", "pois.json")) else {"elements": []}
rnd = random.Random(1234)
snames, sname_idx = [], {}
def sid(n):
    if not n: return -1
    if n not in sname_idx: sname_idx[n] = len(snames); snames.append(n)
    return sname_idx[n]
ABBR = {"Street": "St", "Avenue": "Ave", "Drive": "Dr", "Road": "Rd", "Boulevard": "Blvd", "Court": "Ct", "Place": "Pl",
        "Lane": "Ln", "Circle": "Cir", "Parkway": "Pkwy", "Terrace": "Ter", "Highway": "Hwy", "Square": "Sq", "Way": "Way"}
DIRS = {"North": "N", "South": "S", "East": "E", "West": "W"}
def short_street(n):
    if not n: return None
    w = n.split()
    if len(w) > 1 and w[0] in DIRS: w[0] = DIRS[w[0]]
    if len(w) > 1 and w[-1] in ABBR: w[-1] = ABBR[w[-1]]
    return " ".join(w)
def ang(dx, dz): return int(round(math.atan2(dz, dx) * 1000))
def unit(dx, dz):
    L = math.hypot(dx, dz) or 1e-9
    return dx / L, dz / L
def right_of(tx, tz): return (-tz, tx)          # right-hand side of travel direction (+x east, +z south)

# road segment grid with class / road index / name for street queries
SC = 20.0
sgrid = collections.defaultdict(list)
for ri, (wid, p, cls, wdt, t) in enumerate(road_src):
    for k in range(len(p) - 1):
        a, b2 = p[k], p[k + 1]
        hw = wdt / 2
        for gx in range(int((min(a[0], b2[0]) - hw) // SC), int((max(a[0], b2[0]) + hw) // SC) + 1):
            for gz in range(int((min(a[1], b2[1]) - hw) // SC), int((max(a[1], b2[1]) + hw) // SC) + 1):
                sgrid[(gx, gz)].append((a, b2, hw, cls, ri))
def segs_near(x, z, r=0):
    seen = set()
    for gx in range(int((x - r) // SC), int((x + r) // SC) + 1):
        for gz in range(int((z - r) // SC), int((z + r) // SC) + 1):
            for s in sgrid.get((gx, gz), ()):
                k = id(s)
                if k in seen: continue
                seen.add(k); yield s
def foot(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz
    t = 0 if L2 == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2))
    return (a[0] + dx * t, a[1] + dz * t), t
def on_road(x, z, pad=0.0, classes=(0, 1, 2, 8), skip=-1):
    for a, b2, hw, cls, ri in segs_near(x, z):
        if ri == skip or cls not in classes: continue
        if seg_dist((x, z), a, b2) < hw + pad: return True
    return False
def nearest_road(x, z, maxd, classes=(0, 1, 2)):
    best = None
    for a, b2, hw, cls, ri in segs_near(x, z, maxd):
        if cls not in classes: continue
        if road_src[ri][4].get("service") in ("driveway", "parking_aisle", "drive-through"): continue
        f, _ = foot((x, z), a, b2)
        d = math.hypot(x - f[0], z - f[1])
        if d < maxd and (best is None or d < best[0]): best = (d, f, a, b2, hw, cls, ri)
    return best
tgrid_pts = tree_grid
def tree_near(x, z, r):
    gk = (int(x // 10), int(z // 10))
    for gx in (gk[0] - 1, gk[0], gk[0] + 1):
        for gz in (gk[1] - 1, gk[1], gk[1] + 1):
            for (tx, tz) in tgrid_pts.get((gx, gz), ()):
                if (tx - x) ** 2 + (tz - z) ** 2 < r * r: return True
    return False

# ---- vehicular graph: OSM node -> roads through it
MINOR_SVC = ("driveway", "parking_aisle", "drive-through", "alley", "emergency_access")
def veh(ri):
    _, _, cls, _, t = road_src[ri]
    return cls in (0, 1, 2) and not (cls == 2 and t.get("service") in MINOR_SVC)
node_roads = collections.defaultdict(list)
for ri, (wid, p, cls, wdt, t) in enumerate(road_src):
    if cls not in (0, 1, 2): continue
    ns = [n for n in ways[wid]["nodes"] if n in nodes]
    for k, n in enumerate(ns): node_roads[n].append((ri, k, ns))
def legs_at(nid_):
    """Legs leaving a junction node: [(ux, uz, hw, cls, ri, name)] with nearly parallel duplicates merged."""
    c = nodes[nid_]; cx, cz = c["x"], c["z"]
    legs = []
    for ri, k, ns in node_roads.get(nid_, ()):
        if not veh(ri): continue
        for step in (-1, 1):
            j = k + step; acc = None
            while 0 <= j < len(ns):
                q = nodes[ns[j]]
                if math.hypot(q["x"] - cx, q["z"] - cz) >= 10 or j in (0, len(ns) - 1): acc = q; break
                j += step
            if acc is None: continue
            ux, uz = unit(acc["x"] - cx, acc["z"] - cz)
            if any(ux * l[0] + uz * l[1] > 0.96 for l in legs): continue
            legs.append((ux, uz, road_src[ri][3] / 2, road_src[ri][2], ri, road_src[ri][4].get("name")))
    legs.sort(key=lambda l: math.atan2(l[1], l[0]))
    return legs
_legs_cache = {}
_legs_raw = legs_at
def legs_at(n):
    r = _legs_cache.get(n)
    if r is None: r = _legs_cache[n] = _legs_raw(n)
    return r
junctions = [n for n, lst in node_roads.items() if len({ri for ri, _, _ in lst if veh(ri)}) >= 2 and len(legs_at(n)) >= 3]
JC = 30.0
jgrid = collections.defaultdict(list)
for n in junctions: jgrid[(int(nodes[n]["x"] // JC), int(nodes[n]["z"] // JC))].append(n)
def junctions_near(x, z, r):
    out = []
    for gx in range(int((x - r) // JC), int((x + r) // JC) + 1):
        for gz in range(int((z - r) // JC), int((z + r) // JC) + 1):
            for n in jgrid.get((gx, gz), ()):
                d = math.hypot(nodes[n]["x"] - x, nodes[n]["z"] - z)
                if d < r: out.append((d, n))
    out.sort(); return out
def cross_hw(legs, i):
    """Half width of the roads crossing leg i (how far the far side is)."""
    ux, uz = legs[i][0], legs[i][1]
    hs = [l[2] for j, l in enumerate(legs) if j != i and abs(ux * l[1] - uz * l[0]) > 0.5]
    return max(hs) if hs else 3.5
def free_spot(x, z, pad=0.35):
    return in_box((x, z)) and not in_building(x, z, pad) and not on_road(x, z, pad)

pe = SPD["elements"]
def ll(e):
    if "lat" in e: return proj(e["lat"], e["lon"])
    if "center" in e: return proj(e["center"]["lat"], e["center"]["lon"])
    return None

# ---- traffic signals: cluster approach nodes onto their junction
sig_j = collections.OrderedDict()
for e in pe:
    t = e.get("tags", {})
    if e["type"] != "node" or t.get("traffic_signals") == "emergency": continue
    ped = t.get("crossing") == "traffic_signals" or t.get("crossing:signals") == "yes"
    if t.get("highway") != "traffic_signals" and not ped: continue
    n = e["id"]
    if n in nodes and n in node_roads and len(legs_at(n)) >= 3: sig_j.setdefault(n, 0); continue
    x, z = proj(e["lat"], e["lon"])
    for d, j in junctions_near(x, z, 22 if ped else 40):
        lg = legs_at(j)
        if len(lg) >= 3 and any(l[3] <= 1 for l in lg): sig_j.setdefault(j, 0); break
# merge junction nodes of one intersection (divided roads): keep the one with most legs
sig_list = []
for j in sorted(sig_j, key=lambda n: -len(legs_at(n))):
    x, z = nodes[j]["x"], nodes[j]["z"]
    if any(math.hypot(x - s[0], z - s[1]) < 22 for s in sig_list): continue
    sig_list.append((x, z, j))
signals = []
for x, z, j in sig_list:
    lg = legs_at(j)
    signals.append([dm(x), dm(z), rnd.randint(0, 999), [[ang(l[0], l[1]), dm(l[2]), l[3], sid(short_street(l[5]))] for l in lg]])
sig_pts = [(s[0] / 10, s[1] / 10) for s in signals]
def near_signal(x, z, r): return any(math.hypot(x - a, z - b) < r for a, b in sig_pts)

# ---- stop signs (OSM approach nodes with direction tags; junction nodes; plus minor-onto-major junctions)
stops = []
stop_pts = []
def add_stop(x, z, tx, tz, hw, allway):
    rx, rz = right_of(tx, tz)
    for extra in (0.9, 1.6, 2.4):
        px, pz = x + rx * (hw + extra), z + rz * (hw + extra)
        if free_spot(px, pz, 0.3): break
    else: return False
    if any(math.hypot(px - a, pz - b) < 3 for a, b in stop_pts): return False
    stop_pts.append((px, pz))
    stops.extend([dm(px), dm(pz), ang(-tx, -tz), 1 if allway else 0])
    return True
covered = set()
for e in pe:
    t = e.get("tags", {})
    if e["type"] != "node" or t.get("highway") != "stop": continue
    n = e["id"]
    if n not in nodes: continue
    x, z = nodes[n]["x"], nodes[n]["z"]
    if near_signal(x, z, 18): continue
    allway = t.get("stop") == "all"
    for d, j in junctions_near(x, z, 35)[:1]: covered.add(j)
    lst = [(ri, k, ns) for ri, k, ns in node_roads.get(n, ()) if veh(ri)]
    if not lst: continue
    lg = legs_at(n)
    if len(lg) >= 3:
        pr = lambda l: {0: 2, 1: 1}.get(l[3], 0)
        top = max(pr(l) for l in lg)
        for i, l in enumerate(lg):
            if allway or pr(l) < top or all(pr(q) == top for q in lg):
                tx, tz = -l[0], -l[1]
                d0 = cross_hw(lg, i) + 1.8
                add_stop(x + l[0] * d0, z + l[1] * d0, tx, tz, l[2], allway)
        covered.add(n); continue
    ri, k, ns = lst[0]
    if k + 1 < len(ns): fx, fz = nodes[ns[k + 1]]["x"] - x, nodes[ns[k + 1]]["z"] - z
    else: fx, fz = x - nodes[ns[k - 1]]["x"], z - nodes[ns[k - 1]]["z"]
    tx, tz = unit(fx, fz)
    dirt = t.get("direction")
    if dirt == "backward": tx, tz = -tx, -tz
    elif dirt not in ("forward",):
        jn = junctions_near(x, z, 40)
        if jn:
            jx, jz = nodes[jn[0][1]]["x"], nodes[jn[0][1]]["z"]
            if (jx - x) * tx + (jz - z) * tz < 0: tx, tz = -tx, -tz
    add_stop(x, z, tx, tz, road_src[ri][3] / 2, allway)
# minor streets meeting a major road with nothing mapped: two-way stop on the minor approaches
for j in junctions:
    if j in covered: continue
    x, z = nodes[j]["x"], nodes[j]["z"]
    if not in_box((x, z)) or near_signal(x, z, 30): continue
    lg = legs_at(j)
    if len(lg) < 3 or not any(l[3] == 0 for l in lg): continue
    if any(math.hypot(x - a, z - b) < 25 for a, b in stop_pts): continue
    for i, l in enumerate(lg):
        if l[3] == 0 or not l[5]: continue
        d0 = cross_hw(lg, i) + 1.8
        add_stop(x + l[0] * d0, z + l[1] * d0, -l[0], -l[1], l[2], False)

# ---- street-name blades at named junctions (signalised ones carry them on the mast arms in JS)
blades = []
blade_pts = []
for j in junctions:
    x, z = nodes[j]["x"], nodes[j]["z"]
    if not in_box((x, z)) or near_signal(x, z, 25): continue
    lg = [l for l in legs_at(j) if l[5] and l[3] <= 1]
    if len({l[5] for l in lg}) < 2: continue
    key = tuple(sorted({l[5] for l in lg}))
    if any(k2 == key and math.hypot(x - a, z - b) < 40 for a, b, k2 in blade_pts): continue
    placed = False
    for i in range(len(lg)):
        a, b2 = lg[i], lg[(i + 1) % len(lg)]
        if a[5] == b2[5]: continue
        s = a[0] * b2[1] - a[1] * b2[0]
        if abs(s) < 0.35: continue
        # point at hw_b + 1.1 from leg a's line and hw_a + 1.1 from leg b's line, between them
        px = x + a[0] * (b2[2] + 1.1) / abs(s) + b2[0] * (a[2] + 1.1) / abs(s)
        pz = z + a[1] * (b2[2] + 1.1) / abs(s) + b2[1] * (a[2] + 1.1) / abs(s)
        if math.hypot(px - x, pz - z) > 25 or not free_spot(px, pz, 0.3): continue
        blades.extend([dm(px), dm(pz), ang(a[0], a[1]), sid(short_street(a[5])), ang(b2[0], b2[1]), sid(short_street(b2[5]))])
        blade_pts.append((x, z, key)); placed = True; break

# ---- bus stops (moved to the kerb side of the nearest street, facing it)
bus = []
bus_pts = []
for e in pe:
    t = e.get("tags", {})
    if e["type"] != "node": continue
    if not (t.get("highway") == "bus_stop" or (t.get("public_transport") == "platform" and t.get("bus") == "yes")): continue
    x, z = proj(e["lat"], e["lon"])
    if not in_box((x, z)) or any(math.hypot(x - a, z - b) < 12 for a, b in bus_pts): continue
    nr = nearest_road(x, z, 25, (0, 1)) or nearest_road(x, z, 30)
    if not nr: continue
    d, f, a, b2, hw, cls, ri = nr
    vx, vz = x - f[0], z - f[1]
    if math.hypot(vx, vz) < 0.3:
        tx, tz = unit(b2[0] - a[0], b2[1] - a[1]); vx, vz = right_of(tx, tz)
    ux, uz = unit(vx, vz)
    for off in (hw + 1.6, hw + 2.4, hw + 3.2, d):
        px, pz = f[0] + ux * off, f[1] + uz * off
        if free_spot(px, pz, 0.4): break
    else: continue
    bus_pts.append((px, pz))
    fl = (1 if t.get("shelter") == "yes" else 0) | (2 if t.get("bench") == "yes" else 0)
    bus.extend([dm(px), dm(pz), ang(-ux, -uz), fl, sid(t.get("name"))])

# ---- campus polygon (zone flag) and storefront density (commercial zones)
campus = []
for rid, r in rels.items():
    if r["tags"].get("amenity") == "university":
        for o, hs in polys_of("relation", rid): campus.append(o)
for wid, w in ways.items():
    if w["tags"].get("amenity") == "university":
        for o, hs in polys_of("way", wid): campus.append(o)
def in_campus(x, z): return any(point_in((x, z), o) for o in campus)

# ---- storefronts
FOOD_CAT = {"cafe": 0, "ice_cream": 0, "restaurant": 1, "food_court": 1, "fast_food": 2, "bar": 3, "pub": 3, "biergarten": 3,
            "nightclub": 3, "bank": 6, "pharmacy": 5, "post_office": 6, "dentist": 6, "doctors": 6, "clinic": 6,
            "veterinary": 6, "bureau_de_change": 6, "money_transfer": 6, "car_rental": 6, "bicycle_rental": 4,
            "cinema": 7, "theatre": 7, "arts_centre": 7, "events_venue": 7, "coworking_space": 6, "driving_school": 6,
            "language_school": 6, "music_school": 6, "library": 7}
SHOP_CAT5 = {"supermarket", "convenience", "chemist", "alcohol", "greengrocer", "deli", "health_food", "variety_store", "department_store", "general"}
SHOP_CAT0 = {"bakery", "coffee", "tea", "confectionery", "pastry", "chocolate", "ice_cream", "bubble_tea"}
SHOP_CAT6 = {"hairdresser", "beauty", "laundry", "dry_cleaning", "copyshop", "mobile_phone", "tattoo", "massage", "optician",
             "travel_agency", "locksmith", "nails", "tailor", "funeral_directors", "estate_agent", "insurance", "car_repair", "pawnbroker", "money_lender"}
LABEL = {"cafe": "Coffee", "ice_cream": "Ice Cream", "restaurant": "Restaurant", "fast_food": "Fast Food", "bar": "Bar", "pub": "Pub",
         "nightclub": "Club", "bank": "Bank", "pharmacy": "Pharmacy", "post_office": "Post Office", "dentist": "Dental",
         "doctors": "Clinic", "clinic": "Clinic", "cinema": "Cinema", "theatre": "Theatre",
         "supermarket": "Grocery", "convenience": "Market", "chemist": "Pharmacy", "alcohol": "Liquors", "books": "Books",
         "clothes": "Apparel", "shoes": "Shoes", "bakery": "Bakery", "hairdresser": "Salon", "beauty": "Beauty",
         "laundry": "Laundry", "dry_cleaning": "Cleaners", "copyshop": "Print & Copy", "mobile_phone": "Phones",
         "tattoo": "Tattoo", "bicycle": "Bikes", "gift": "Gifts", "jewelry": "Jewelry", "florist": "Flowers",
         "music": "Records", "video_games": "Games", "games": "Games", "hardware": "Hardware", "electronics": "Electronics",
         "optician": "Optical", "massage": "Massage", "tea": "Tea", "coffee": "Coffee", "deli": "Deli", "variety_store": "Variety"}
CUISINE = {"pizza": "Pizza", "burger": "Burgers", "sandwich": "Sandwiches", "chinese": "Chinese", "mexican": "Tacos",
           "thai": "Thai", "japanese": "Sushi", "sushi": "Sushi", "korean": "Korean BBQ", "indian": "Indian", "ramen": "Ramen",
           "coffee_shop": "Coffee", "donut": "Donuts", "chicken": "Chicken", "bubble_tea": "Bubble Tea", "italian": "Italian"}
WANT_W = [6.5, 9.0, 8.0, 9.0, 7.0, 12.0, 6.5, 12.0]
shop_src = []
for e in pe:
    t = e.get("tags", {})
    if t.get("level") and (num(t.get("level")) or 0) >= 1: continue
    if t.get("location") in ("underground", "indoor") or t.get("indoor") == "yes": continue
    am, sh = t.get("amenity"), t.get("shop")
    if am in FOOD_CAT: cat = FOOD_CAT[am]; kind = am
    elif sh and sh not in ("vacant", "no", "storage_rental", "car", "car_parts", "tyres", "fuel", "kiosk"):
        kind = sh
        cat = 5 if sh in SHOP_CAT5 else 0 if sh in SHOP_CAT0 else 6 if sh in SHOP_CAT6 else 4
    elif t.get("craft") or t.get("office"): cat = 6; kind = t.get("craft") or t.get("office")
    elif t.get("tourism") in ("hotel", "motel", "guest_house", "hostel"): cat = 7; kind = "hotel"
    elif t.get("leisure"): cat = 7; kind = t.get("leisure")
    else: continue
    if (t.get("office") or t.get("craft")) and not t.get("name"): continue
    p = ll(e)
    if not p or not in_box(p): continue
    name = t.get("name") or t.get("brand")
    label = name
    flags = 0
    if not label:
        cu = (t.get("cuisine") or "").split(";")[0]
        label = CUISINE.get(cu) or LABEL.get(kind)
        if not label: continue
        flags |= 2
    if t.get("outdoor_seating") == "yes": flags |= 1
    own = None
    if e["type"] == "way" and ("w" + str(e["id"])) in b_by_id: own = b_by_id["w" + str(e["id"])]
    shop_src.append((p, cat, label, flags, own, t.get("addr:street"), kind))

def bld_at(x, z, maxd=22):
    best = None
    cx0, cz0 = int(x // CELL), int(z // CELL)
    for gx in range(cx0 - 1, cx0 + 2):
        for gz in range(cz0 - 1, cz0 + 2):
            for i in bgrid.get((gx, gz), ()):
                o = buildings[i]["o"]
                if point_in((x, z), o): return i, 0.0
                d = min(seg_dist((x, z), o[k], o[(k + 1) % len(o)]) for k in range(len(o)))
                if d < maxd and (best is None or d < best[1]): best = (i, d)
    return best if best else (None, None)

def street_in_front(mx, mz, nx, nz, maxd=45):
    """Nearest street (or pedestrian mall) in front of a wall point: (distance to its edge, name, cls) or None."""
    best = None
    for a, b2, hw, cls, ri in segs_near(mx + nx * maxd * 0.5, mz + nz * maxd * 0.5, maxd * 0.6):
        if cls not in (0, 1, 2, 3): continue
        if cls == 2 and road_src[ri][4].get("service") in ("parking_aisle", "drive-through"): continue
        f, _ = foot((mx, mz), a, b2)
        vx, vz = f[0] - mx, f[1] - mz; d = math.hypot(vx, vz)
        if d > maxd or d < 0.5 or (vx * nx + vz * nz) < 0.55 * d: continue
        score = d + (6 if cls == 2 else 0)
        if best is None or score < best[0]: best = (score, max(0.0, d - hw), road_src[ri][4].get("name"), cls)
    return best
edge_groups = collections.defaultdict(list)
for (px, pz), cat, label, flags, own, astreet, kind in shop_src:
    bi, dd = (own, 0.0) if own is not None else bld_at(px, pz)
    if bi is None: continue
    B = buildings[bi]
    if B["a"] > 25000 or B["h"] < 2.8: continue
    if in_campus(px, pz) and B["a"] > 1800 and not own: continue   # cafes inside big university halls: no street front
    o = B["o"]; best = None
    for k in range(len(o)):
        a, b2 = o[k], o[(k + 1) % len(o)]
        L = math.hypot(b2[0] - a[0], b2[1] - a[1])
        if L < 2.8: continue
        nx, nz = (b2[1] - a[1]) / L, -(b2[0] - a[0]) / L
        mx, mz = (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2
        if in_building(mx + nx * 0.8, mz + nz * 0.8): continue
        st = street_in_front(mx, mz, nx, nz)
        dp_ = seg_dist((px, pz), a, b2)
        score = dp_ + (st[1] * 0.5 if st else 70) - (14 if st and astreet and st[2] == astreet else 0) - min(L, 20) * 0.15
        if best is None or score < best[0]: best = (score, k, L, nx, nz, st)
    if best is None: continue
    _, k, L, nx, nz, st = best
    a, b2 = o[k], o[(k + 1) % len(o)]
    tx, tz = (b2[0] - a[0]) / L, (b2[1] - a[1]) / L
    c = (px - a[0]) * tx + (pz - a[1]) * tz
    if own is not None: c = L / 2
    edge_groups[(bi, k)].append([max(0.3, min(L - 0.3, c)), cat, label, flags, kind, st[1] if st else 0.0])
shops = []
shop_pts = []
for (bi, k), lst in edge_groups.items():
    B = buildings[bi]; o = B["o"]
    a, b2 = o[k], o[(k + 1) % len(o)]
    L = math.hypot(b2[0] - a[0], b2[1] - a[1]); tx, tz = (b2[0] - a[0]) / L, (b2[1] - a[1]) / L
    lst.sort(key=lambda r: r[0])
    # one sign per name per facade
    uniq = []
    for r in lst:
        if any(u[2] == r[2] for u in uniq): continue
        uniq.append(r)
    n = len(uniq)
    if n * 2.6 > L - 0.4:   # too many for this wall: keep the named ones, spread evenly
        uniq = sorted(uniq, key=lambda r: r[3] & 2)[:max(1, int((L - 0.4) // 2.6))]
        uniq.sort(key=lambda r: r[0]); n = len(uniq)
        for i, r in enumerate(uniq): r[0] = 0.2 + (L - 0.4) * (i + 0.5) / n
    cuts = [0.2] + [(uniq[i][0] + uniq[i + 1][0]) / 2 for i in range(n - 1)] + [L - 0.2]
    for i, r in enumerate(uniq):
        c, cat, label, flags, kind, front = r
        w = min(WANT_W[cat] if L > 9 else L - 0.4, cuts[i + 1] - cuts[i] - 0.3)
        lo, hi = max(cuts[i] + 0.15, c - w / 2), min(cuts[i + 1] - 0.15, c + w / 2)
        if hi - lo < w: # slide inside the cell
            if lo == cuts[i] + 0.15: hi = min(cuts[i + 1] - 0.15, lo + w)
            else: lo = max(cuts[i] + 0.15, hi - w)
        if hi - lo < 2.4: continue
        if lo < 1.0 or hi > L - 1.0: flags |= 4
        if cat in (0, 1, 3) and front > 4.5 and not flags & 1 and rnd.random() < 0.35: flags |= 1
        ax, az = a[0] + tx * lo, a[1] + tz * lo
        bx, bz = a[0] + tx * hi, a[1] + tz * hi
        shops.append([dm(ax), dm(az), dm(bx), dm(bz), cat, sid(label), flags, dm(B["h"]), dm(min(front, 30)), bi])
        shop_pts.append(((ax + bx) / 2, (az + bz) / 2))
SG = 50.0
shop_grid = collections.defaultdict(int)
for x, z in shop_pts: shop_grid[(int(x // SG), int(z // SG))] += 1
def shop_density(x, z):
    gx, gz = int(x // SG), int(z // SG)
    return sum(shop_grid.get((gx + i, gz + j), 0) for i in (-1, 0, 1) for j in (-1, 0, 1))

# ---- curbs and parking lanes along streets
jpos_by_road = collections.defaultdict(list)   # road -> along-distances of its junctions with other streets
for j in junctions:
    for ri, k, ns in node_roads[j]:
        if veh(ri): jpos_by_road[ri].append((nodes[j]["x"], nodes[j]["z"]))
curbs = []
park_runs = []
STEP = 1.5
for ri, (wid, p, cls, wdt, t) in enumerate(road_src):
    if cls not in (0, 1) or t.get("bridge") == "yes" or t.get("tunnel") == "yes": continue
    if not any(in_box(q) for q in p): continue
    hw = wdt / 2
    # along-distances of junctions on this road
    cum = [0.0]
    for k in range(1, len(p)): cum.append(cum[-1] + math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))
    total = cum[-1]
    if total < 4: continue
    js = []
    for (jx, jz) in jpos_by_road.get(ri, ()):
        bestd, bests = 1e9, 0
        for k in range(len(p) - 1):
            f, tt = foot((jx, jz), p[k], p[k + 1]); d = math.hypot(jx - f[0], jz - f[1])
            if d < bestd: bestd, bests = d, cum[k] + tt * (cum[k + 1] - cum[k])
        if bestd < 3: js.append(bests)
    can_park = (cls == 1 and t.get("highway") != "service") or (cls == 0 and hw <= 6.0 and t.get("highway") in ("tertiary", "secondary"))
    if t.get("parking:both") == "no" or t.get("parking:lane:both") == "no_parking": can_park = False
    nsamp = max(2, int(total // STEP) + 1)
    for side in (1, -1):
        states = []
        for si in range(nsamp):
            s = min(total, si * STEP + STEP * 0.5)
            k = 0
            while k < len(p) - 2 and cum[k + 1] < s: k += 1
            seg = cum[k + 1] - cum[k] or 1e-6
            tt = (s - cum[k]) / seg
            cx, cz = p[k][0] + (p[k + 1][0] - p[k][0]) * tt, p[k][1] + (p[k + 1][1] - p[k][1]) * tt
            tx, tz = unit(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])
            lx, lz = -tz * side, tx * side          # side +1: right of the polyline direction (x east, z south)
            ex, ez = cx + lx * hw, cz + lz * hw
            st = 0
            if in_box((ex, ez)) and not in_building(ex, ez, 0.2):
                blocked = False
                for a, b2, hw2, cls2, ri2 in segs_near(ex, ez):
                    if ri2 == ri: continue
                    d = seg_dist((ex, ez), a, b2)
                    if cls2 in (0, 1, 2, 7, 8) and d < hw2 + 0.5: blocked = True; break
                    if cls2 in (3, 4, 5, 6) and d < hw2 + 0.2:
                        ux, uz = unit(b2[0] - a[0], b2[1] - a[1])
                        if abs(ux * tx + uz * tz) < 0.6: blocked = True; break
                if not blocked: st = 1
            if st == 1 and can_park and not any(abs(s - sj) < 9 for sj in js) and s > 6 and s < total - 6:
                ok = True
                for off in (0.7, 1.5, 2.3, 2.7):
                    qx, qz = cx + lx * (hw + off), cz + lz * (hw + off)
                    if not in_box((qx, qz)) or in_building(qx, qz, 0.4) or on_road(qx, qz, 0.25, (0, 1, 2, 3, 4, 5, 6, 7, 8), ri):
                        ok = False; break
                if ok and tree_near(cx + lx * (hw + 1.4), cz + lz * (hw + 1.4), 1.7): ok = False
                if ok: st = 2
            states.append(st)
        # runs
        i = 0
        runs = []
        while i < nsamp:
            j = i
            while j + 1 < nsamp and states[j + 1] == states[i]: j += 1
            runs.append([states[i], i * STEP, min(total, (j + 1) * STEP)])
            i = j + 1
        for r in runs:   # short parking runs become plain curb
            if r[0] == 2 and r[2] - r[1] < 9: r[0] = 1
        merged = []
        for r in runs:
            if merged and merged[-1][0] == r[0]: merged[-1][2] = r[2]
            else: merged.append(r)
        for stt, s0, s1 in merged:
            if stt == 0 or s1 - s0 < 1.2: continue
            park = 0
            if stt == 2:
                mx, mz = p[0]
                k = 0
                sm = (s0 + s1) / 2
                while k < len(p) - 2 and cum[k + 1] < sm: k += 1
                tt = (sm - cum[k]) / ((cum[k + 1] - cum[k]) or 1e-6)
                mx, mz = p[k][0] + (p[k + 1][0] - p[k][0]) * tt, p[k][1] + (p[k + 1][1] - p[k][1]) * tt
                dens = shop_density(mx, mz)
                occ = 0.8 if dens >= 4 else 0.3 if in_campus(mx, mz) else 0.5
                park = max(1, min(9, int(round(occ * 9 + rnd.uniform(-1.5, 1.5)))))
                park_runs.append((ri, side, s0, s1, dens))
            curbs.extend([ri, side, dm(s0), dm(s1), park])

# ---- small street furniture
hydrants, cans, boxes, meters = [], [], [], []
furn_pts = collections.defaultdict(list)
def furn_free(x, z, r=1.0):
    gk = (int(x // 10), int(z // 10))
    for gx in (gk[0] - 1, gk[0], gk[0] + 1):
        for gz in (gk[1] - 1, gk[1], gk[1] + 1):
            for (fx, fz) in furn_pts.get((gx, gz), ()):
                if (fx - x) ** 2 + (fz - z) ** 2 < r * r: return False
    return True
def furn_add(lst, x, z, yaw):
    furn_pts[(int(x // 10), int(z // 10))].append((x, z))
    lst.extend([dm(x), dm(z), int(round(yaw * 1000))])
for x, z in stop_pts + bus_pts: furn_pts[(int(x // 10), int(z // 10))].append((x, z))
def road_point(ri, s, side, off):
    p = road_src[ri][1]
    acc = 0.0
    for k in range(len(p) - 1):
        L = math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])
        if acc + L >= s or k == len(p) - 2:
            tt = max(0, min(1, (s - acc) / (L or 1e-6)))
            tx, tz = unit(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])
            lx, lz = -tz * side, tx * side
            cx, cz = p[k][0] + (p[k + 1][0] - p[k][0]) * tt, p[k][1] + (p[k + 1][1] - p[k][1]) * tt
            return cx + lx * off, cz + lz * off, math.atan2(lz, lx)
        acc += L
    return None
# OSM hydrants and bins first
osm_bins = set()
for e in pe:
    t = e.get("tags", {})
    if e["type"] != "node": continue
    x, z = proj(e["lat"], e["lon"])
    if not in_box((x, z)): continue
    if t.get("emergency") == "fire_hydrant" and furn_free(x, z, 0.8): furn_add(hydrants, x, z, rnd.uniform(0, 6.28))
    elif t.get("amenity") in ("waste_basket", "recycling") and t.get("recycling_type") != "centre" and furn_free(x, z, 0.8):
        osm_bins.add(e["id"]); furn_add(cans, x, z, rnd.uniform(0, 6.28))
for nd_id, n in nodes.items():
    if n["tags"].get("amenity") == "waste_basket" and nd_id not in osm_bins and in_box((n["x"], n["z"])) and furn_free(n["x"], n["z"], 0.8):
        furn_add(cans, n["x"], n["z"], rnd.uniform(0, 6.28))
# hydrants every ~100 m along street kerbs, meters along commercial parking lanes, bins and news boxes near shops
curb_by_road = collections.defaultdict(list)
for i in range(0, len(curbs), 5): curb_by_road[curbs[i]].append(curbs[i:i + 5])
for ri, lst in curb_by_road.items():
    hw = road_src[ri][3] / 2
    for _, side, s0, s1, park in lst:
        s0, s1 = s0 / 10, s1 / 10
        off = hw + (2.4 if park else 0) + 0.65
        s = s0 + rnd.uniform(8, 60)
        while s < s1 - 3:
            q = road_point(ri, s, side, off)
            if q and free_spot(q[0], q[1], 0.35) and not tree_near(q[0], q[1], 1.0) and furn_free(q[0], q[1], 6):
                furn_add(hydrants, q[0], q[1], q[2])
                s += rnd.uniform(90, 140)
            else: s += 7
        if park:
            q = road_point(ri, (s0 + s1) / 2, side, hw + 1.2)
            if q and shop_density(q[0], q[1]) >= 4:
                s = s0 + 4.5
                while s < s1 - 2:
                    q = road_point(ri, s, side, hw + 2.4 + 0.45)
                    if q and free_spot(q[0], q[1], 0.25) and not tree_near(q[0], q[1], 0.7) and furn_free(q[0], q[1], 0.9):
                        furn_add(meters, q[0], q[1], q[2])
                    s += 6.4
for i, (sx, sz) in enumerate(shop_pts):
    if i % 3: continue
    nr = nearest_road(sx, sz, 30, (0, 1))
    if not nr: continue
    d, f, a, b2, hw, cls, ri = nr
    ux, uz = unit(sx - f[0], sz - f[1])
    for off in (hw + 3.2, hw + 1.0, hw + 4.2):
        x, z = f[0] + ux * off, f[1] + uz * off
        tx, tz = unit(b2[0] - a[0], b2[1] - a[1])
        x += tx * rnd.uniform(-2, 2); z += tz * rnd.uniform(-2, 2)
        if free_spot(x, z, 0.35) and not on_road(x, z, 0.2, (4, 5, 6)) and furn_free(x, z, 3) and not tree_near(x, z, 0.8):
            furn_add(cans, x, z, math.atan2(-uz, -ux)); break
for x, z, j in [(nodes[n]["x"], nodes[n]["z"], n) for n in junctions]:
    if not in_box((x, z)) or shop_density(x, z) < 5 or rnd.random() > 0.45: continue
    lg = legs_at(j)
    if len(lg) < 3: continue
    i = rnd.randrange(len(lg)); a, b2 = lg[i], lg[(i + 1) % len(lg)]
    s = a[0] * b2[1] - a[1] * b2[0]
    if abs(s) < 0.35: continue
    px = x + a[0] * (b2[2] + 2.0) / abs(s) + b2[0] * (a[2] + 2.0) / abs(s)
    pz = z + a[1] * (b2[2] + 2.0) / abs(s) + b2[1] * (a[2] + 2.0) / abs(s)
    face = math.atan2(-a[1], -a[0])
    for m in range(rnd.randint(2, 4)):
        qx, qz = px + a[0] * (1.2 + m * 0.62), pz + a[1] * (1.2 + m * 0.62)
        if free_spot(qx, qz, 0.3) and furn_free(qx, qz, 0.5): furn_add(boxes, qx, qz, math.atan2(b2[1], b2[0]))

# ---- utility poles: mapped power lines, plus overhead distribution along some residential streets
power = []
for e in pe:
    t = e.get("tags", {})
    if e["type"] != "way" or t.get("power") not in ("line", "minor_line") or not e.get("geometry"): continue
    pts = [proj(g["lat"], g["lon"]) for g in e["geometry"]]
    kind = 1 if t.get("power") == "line" and (num(t.get("voltage")) or 0) >= 100000 else 0
    run = []
    for q in pts:
        if in_box(q, 50): run.append(q)
        elif len(run) >= 2: power.append([kind] + flat(run)); run = []
        else: run = []
    if len(run) >= 2: power.append([kind] + flat(run))
for ri, (wid, p, cls, wdt, t) in enumerate(road_src):
    if cls != 1 or not t.get("name") or t.get("highway") == "service": continue
    h = (sum(ord(ch) * (i + 1) for i, ch in enumerate(t["name"])) * 7919 % 1000) / 1000.0
    if h > 0.42: continue
    if in_campus(p[0][0], p[0][1]) or shop_density(p[0][0], p[0][1]) >= 4: continue
    hw = wdt / 2; side = 1 if h < 0.21 else -1
    cum = 0.0; total = sum(math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]) for k in range(len(p) - 1))
    if total < 70: continue
    s = rnd.uniform(4, 20); run = []
    while s < total - 4:
        q = road_point(ri, s, side, hw + 3.4)
        ok = q and in_box((q[0], q[1])) and not in_building(q[0], q[1], 1.0) and not on_road(q[0], q[1], 0.6, (0, 1, 2, 3, 4, 5, 6, 7, 8)) and not tree_near(q[0], q[1], 1.6)
        if ok: run.append((q[0], q[1])); s += rnd.uniform(34, 42)
        else:
            if len(run) >= 2: power.append([0] + flat(run))
            run = []; s += 6
    if len(run) >= 2: power.append([0] + flat(run))

street = {"names": snames, "shops": shops, "signals": signals, "stops": stops, "blades": blades, "bus": bus,
          "hydrants": hydrants, "cans": cans, "boxes": boxes, "meters": meters, "curbs": curbs, "power": power}
print(f"street: shops {len(shops)} signals {len(signals)} stops {len(stops)//4} blades {len(blades)//6} bus {len(bus)//5} "
      f"hydrants {len(hydrants)//3} cans {len(cans)//3} boxes {len(boxes)//3} meters {len(meters)//3} curb runs {len(curbs)//5} "
      f"park runs {len(park_runs)} power lines {len(power)}")

# ---------------------------------------------------------------- lane markings
# Per marked street (major roads, and minor ones that OSM gives lanes): a lane code from the OSM lane tags, and the
# stretches where paint stops (intersections and their crosswalks, mid-block crosswalks) with which approaches get a
# stop bar. Appended to each road record as r[4] (code, 0 = unmarked) and r[5] ([[along dm, half dm, flags], ...]).
#   code bits: 0-1 oneway (0 two-way, 1 along the points, 2 against them); 2-4 lanes forward; 5-7 lanes backward;
#              8 centre two-way turn lane; 9 bike lane right; 10 bike lane left; 11 parking right; 12 parking left
#   flags: 1 stop bar for traffic arriving from lower along, 2 from higher along
def lane_code(cls, wdt, t):
    ow = t.get("oneway")
    one = 1 if ow in ("yes", "true", "1") else 2 if ow == "-1" else 0
    if t.get("junction") == "roundabout": one = one or 1
    n = num(t.get("lanes")) if t.get("lanes") else 0
    n = int(n) if n else 0
    if cls == 1 and not n and not one: return 0          # US residential streets: unpainted
    if cls > 1: return 0
    both = 1 if (num(t.get("lanes:both_ways") or "0") or 0) >= 1 else 0
    lf = int(num(t.get("lanes:forward") or "0") or 0); lb = int(num(t.get("lanes:backward") or "0") or 0)
    if one:
        lf = n or max(1, min(4, int((wdt - 1) / 3.3))); lb = 0; both = 0
    elif not (lf and lb):
        m = max(0, n - both) if n else (2 if wdt < 13 else 4)
        lf = max(1, (m + 1) // 2); lb = max(1, m // 2)
    if one == 2: pass                                       # lane counts are along the travel direction already
    def side(k):
        v = t.get(f"cycleway:{k}") or t.get("cycleway:both") or t.get("cycleway")
        return v in ("lane", "opposite_lane")
    def park(k):
        for key in (f"parking:{k}", "parking:both", f"parking:lane:{k}", "parking:lane:both"):
            v = t.get(key)
            if v: return v not in ("no", "no_parking", "no_stopping", "separate", "fire_lane")
        return False
    bl_r, bl_l = side("right"), side("left")
    if t.get("cycleway:lanes:forward", "").endswith("lane") or t.get("cycleway:lanes", "").endswith("lane"): bl_r = True
    if t.get("cycleway:lanes:backward", "").endswith("lane"): bl_l = True
    if one and t.get("cycleway") == "lane" and not t.get("cycleway:left"): bl_l = False   # one-way: one bike lane, on the right
    pr, pl = park("right"), park("left")
    if one == 2:   # tags are relative to the point order; flip to the travel direction
        bl_r, bl_l, pr, pl = bl_l, bl_r, pl, pr
    lf, lb = min(lf, 7), min(lb, 7)
    return (one | lf << 2 | lb << 5 | both << 8 | (1 if bl_r else 0) << 9 | (1 if bl_l else 0) << 10
            | (1 if pr else 0) << 11 | (1 if pl else 0) << 12)

def poly_along(P):
    acc = [0.0]
    for k in range(1, len(P)): acc.append(acc[-1] + math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]))
    return acc
def project_along(P, acc, x, z):
    """(along, distance) of the closest point of the polyline to (x, z)."""
    best = (1e18, 0.0)
    for k in range(len(P) - 1):
        ax, az = P[k]; bx, bz = P[k + 1]
        dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz or 1e-9
        u = max(0.0, min(1.0, ((x - ax) * dx + (z - az) * dz) / L2))
        qx, qz = ax + dx * u, az + dz * u
        d = math.hypot(x - qx, z - qz)
        if d < best[0]: best = (d, acc[k] + u * math.sqrt(L2))
    return best[1], best[0]
def seg_cross(a, b, c, d):
    """Parameter along a-b where it crosses c-d, or None."""
    r = (b[0] - a[0], b[1] - a[1]); q = (d[0] - c[0], d[1] - c[1])
    den = r[0] * q[1] - r[1] * q[0]
    if abs(den) < 1e-9: return None
    t_ = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den
    u_ = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
    return t_ if 0 <= t_ <= 1 and 0 <= u_ <= 1 else None

# stop-controlled junctions: all-way stops from OSM stop nodes
allway_j = set()
for e in pe:
    t_ = e.get("tags", {})
    if e["type"] == "node" and t_.get("highway") == "stop" and t_.get("stop") == "all" and e["id"] in nodes:
        for d_, j in junctions_near(nodes[e["id"]]["x"], nodes[e["id"]]["z"], 35)[:1]: allway_j.add(j)
sig_nodes = [(x_, z_) for x_, z_, _ in sig_list]
crossings = [(p_, w_) for (wid_, p_, c_, w_, t_) in road_src if c_ == 8]
cgrid = collections.defaultdict(list)
for ci, (cp, cw) in enumerate(crossings):
    for k in range(len(cp) - 1):
        for gx in range(int(min(cp[k][0], cp[k + 1][0]) // 20), int(max(cp[k][0], cp[k + 1][0]) // 20) + 1):
            for gz in range(int(min(cp[k][1], cp[k + 1][1]) // 20), int(max(cp[k][1], cp[k + 1][1]) // 20) + 1):
                cgrid[(gx, gz)].append((ci, k))
marked = 0
for ri, (wid, P, cls, wdt, t) in enumerate(road_src):
    r = roads[ri]
    code = lane_code(cls, wdt, t) if cls in (0, 1) else 0
    if cls == 8:   # crosswalk paint: 1 ladder/zebra bars, 2 two transverse lines, 0 unmarked
        mk = t.get("crossing:markings") or ""
        cr = t.get("crossing") or ""
        style = 0 if mk == "no" or cr in ("unmarked", "no") else 2 if mk in ("lines", "dashes", "dots", "lines:paired") else 1
        r.extend([0, style]); continue
    if not code: r.extend([0, 0]); continue
    marked += 1
    acc = poly_along(P); total = acc[-1]
    zones = []   # [along, half, flags]
    nm = t.get("name")
    pr_ = lambda l: {0: 2, 1: 1}.get(l[3], 0)
    for n in ways[wid]["nodes"]:
        if n not in nodes or n not in node_roads: continue
        lg = legs_at(n)
        if len(lg) < 3: continue
        others = [l for l in lg if l[4] != ri]
        # a real intersection: another street (not a driveway or the other half of a divided road)
        if not any(l[3] <= 1 and (l[5] != nm or not nm) for l in others): continue
        x, z = nodes[n]["x"], nodes[n]["z"]
        a, d = project_along(P, acc, x, z)
        if d > 3: continue
        my = [i for i, l in enumerate(lg) if l[4] == ri]
        half = max([cross_hw(lg, i) for i in my] or [4.0]) + 1.0
        sig = any(math.hypot(x - sx, z - sz) < 26 for sx, sz in sig_nodes)
        top = max(pr_(l) for l in lg)
        mine = max([pr_(lg[i]) for i in my] or [pr_((0, 0, 0, cls))])
        stop = sig or n in allway_j or mine < top
        zones.append([a, half, 3 if stop else 0])
    # crosswalks: widen the junction zone over them, or a zone of their own mid-block
    seen = set()
    for k in range(len(P) - 1):
        for gx in range(int(min(P[k][0], P[k + 1][0]) // 20), int(max(P[k][0], P[k + 1][0]) // 20) + 1):
            for gz in range(int(min(P[k][1], P[k + 1][1]) // 20), int(max(P[k][1], P[k + 1][1]) // 20) + 1):
                for ci, ck in cgrid.get((gx, gz), ()):
                    if (ci, ck, k) in seen: continue
                    seen.add((ci, ck, k))
                    cp, cw = crossings[ci]
                    tt = seg_cross(P[k], P[k + 1], cp[ck], cp[ck + 1])
                    if tt is None: continue
                    a = acc[k] + tt * (acc[k + 1] - acc[k])
                    # the crossing's own half width along this street (wider when it crosses at an angle)
                    ux, uz = unit(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1])
                    vx, vz = unit(cp[ck + 1][0] - cp[ck][0], cp[ck + 1][1] - cp[ck][1])
                    sn = abs(ux * vz - uz * vx)
                    ch = (cw / 2) / max(0.35, sn) + 0.15
                    hit = None
                    for zz in zones:
                        if abs(zz[0] - a) < zz[1] + 14: hit = zz; break
                    if hit:
                        lo, hi = min(hit[0] - hit[1], a - ch - 1.2), max(hit[0] + hit[1], a + ch + 1.2)
                        hit[0], hit[1] = (lo + hi) / 2, (hi - lo) / 2
                    else:
                        zones.append([a, ch + 1.0, 0])
    # merge overlaps
    zones.sort()
    mz = []
    for zz in zones:
        if mz and zz[0] - zz[1] <= mz[-1][0] + mz[-1][1] + 2.0:
            lo, hi = min(mz[-1][0] - mz[-1][1], zz[0] - zz[1]), max(mz[-1][0] + mz[-1][1], zz[0] + zz[1])
            mz[-1] = [(lo + hi) / 2, (hi - lo) / 2, mz[-1][2] | zz[2]]
        else: mz.append(list(zz))
    r.extend([code, [[dm(a), dm(h), f] for a, h, f in mz if -h < a < total + h]])
print(f"lane markings: {marked} marked streets")

# ---------------------------------------------------------------- emit
arch_names = list(ARCHETYPES.keys())
out_b = []
for b in buildings:
    rec = [flat(b["o"]), [flat(h) for h in b["hs"]] if b["hs"] else 0, dm(b["h"]), dm(b["mh"]),
           {"flat": 0, "gabled": 1, "hipped": 2, "dome": 3, "round": 3, "hipring": 4}[b["roof"]], arch_names.index(b["arch"]),
           nid(b["name"]), b["id"]]
    if "obb" in b:
        cx, cz, ang, L, Wd = b["obb"]
        rec.append([dm(cx), dm(cz), round(ang, 4), dm(L), dm(Wd), dm(b["rh"])])
    else:
        rec.append(0)
    # per-building style override
    st = b["st"]
    rec.append({k: v for k, v in st.items() if k in ("wall", "trim", "roofc", "glass", "win", "floor")} or 0)
    out_b.append(rec)

world = {
    "v": 1,
    "origin": [LAT0, LON0],
    "bounds": [dm(MINX), dm(MINZ), dm(MAXX), dm(MAXZ)],
    "arch": [dict(name=k, **v) for k, v in ARCHETYPES.items()],
    "names": names,
    "b": out_b,
    "roads": roads,
    "areas": [[a[1], flat(a[2]), [flat(h) for h in a[3]], nid(a[4])] for a in areas],
    "water": waterlines,
    "rail": rails,
    "trees": [c for t in trees for c in t],
    "props": props,
    "places": places,
    "street": street,
}
os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
s = json.dumps(world, separators=(",", ":"))
open(os.path.join(ROOT, "data", "world.json"), "w").write(s)
open(os.path.join(ROOT, "data", "places_report.txt"), "w").write("\n".join(report) + "\n")
print(f"buildings {len(out_b)}  roads {len(roads)}  areas {len(areas)}  trees {len(trees)}  places {len(places)}")
print(f"world.json {len(s)/1e6:.1f} MB")
print("\n".join(l for l in report if "ok" not in l))
