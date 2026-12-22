"""Put the closed walks back into data/pack/world.json.gz without a new bake.

build_world.py's line simplifier used to shrink a closed way to a single point, so the sidewalk round a whole block, or
the ring where a park's paths meet, was missing from the map (127 km of walks). The simplifier is fixed; a full bake would
also reroll everything drawn from its random numbers (cars, hydrants, trees), so this writes just those ways' points into
their own rows, which stay where they were. Needs data/osm.json. Walks only: streets keep their rows, for the traffic; and
none that runs through a building (corridors round a courtyard).

    python3 tools/restore_loops.py
"""
import gzip, json, math, os
from config import proj

ROOT = os.path.join(os.path.dirname(__file__), "..")
OSM = os.environ.get("OSM", os.path.join(ROOT, "data", "osm.json")); PACK = os.path.join(ROOT, "data", "pack")
src = open(os.path.join(os.path.dirname(__file__), "build_world.py")).read()
exec(src[src.index("def dp("):src.index("def simplify_ring(")])   # the bake's own simplifier

D = json.load(open(OSM))["elements"]
nodes = {e["id"]: proj(e["lat"], e["lon"]) for e in D if e["type"] == "node"}
dm = lambda v: int(round(v * 10))
closed = {}
for e in D:
    if e["type"] != "way" or not e.get("tags", {}).get("highway") or e["tags"].get("area") == "yes": continue
    p = [nodes[n] for n in e["nodes"] if n in nodes]
    if len(p) > 3 and p[0] == p[-1]: closed.setdefault((dm(p[0][0]), dm(p[0][1])), []).append(p)

raw = gzip.open(os.path.join(PACK, "world.json.gz")).read(); W = json.loads(raw)
n = m = 0
B = [(b[0], min(b[0][::2]), max(b[0][::2]), min(b[0][1::2]), max(b[0][1::2])) for b in W["b"]]
def indoors(x, z):
    for P, x0, x1, z0, z1 in B:
        if x0 < x < x1 and z0 < z < z1 and sum((P[i + 1] > z) != (P[i - 1] > z) and x < (P[i - 2] - P[i]) * (z - P[i + 1]) / (P[i - 1] - P[i + 1]) + P[i] for i in range(0, len(P), 2)) % 2: return True
    return False
for r in W["roads"]:
    f = r[2]
    if r[0] not in (3, 4, 5, 7) or len(f) != 4 or f[0] != f[2] or f[1] != f[3]: continue
    c = closed.get((f[0], f[1]))
    if not c: continue
    p = dp(c.pop(0), 0.4) if len(c) > 1 else dp(c[0], 0.4)
    if any(indoors(5 * (a[0] + b[0]), 5 * (a[1] + b[1])) for a, b in zip(p, p[1:])): continue
    r[2] = [v for x, z in p for v in (dm(x), dm(z))]; n += 1; m += sum(math.dist(a, b) for a, b in zip(p, p[1:]))
out = json.dumps(W, separators=(",", ":"), ensure_ascii=False).encode()
gz = gzip.compress(out, 9, mtime=0)
open(os.path.join(PACK, "world.json.gz"), "wb").write(gz)
M = json.load(open(os.path.join(PACK, "manifest.json")))
for f in M["files"]:
    if f["name"] == "world.json.gz": f["bytes"] = len(gz); f["raw"] = len(out)
json.dump(M, open(os.path.join(PACK, "manifest.json"), "w"), separators=(",", ":"), ensure_ascii=False)
print(f"{n} closed walks back, {m / 1000:.1f} km; world.json.gz {len(gz)} bytes")
