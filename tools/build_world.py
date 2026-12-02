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
}
os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
s = json.dumps(world, separators=(",", ":"))
open(os.path.join(ROOT, "data", "world.json"), "w").write(s)
open(os.path.join(ROOT, "data", "places_report.txt"), "w").write("\n".join(report) + "\n")
print(f"buildings {len(out_b)}  roads {len(roads)}  areas {len(areas)}  trees {len(trees)}  places {len(places)}")
print(f"world.json {len(s)/1e6:.1f} MB")
print("\n".join(l for l in report if "ok" not in l))
