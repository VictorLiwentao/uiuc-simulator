# Bake real ground relief into the game: data/terrain.bin (int16 centimetres relative to the Main Quad origin) on a
# 4 m grid over the world box, plus data/terrain.json (grid layout). tools/pack.mjs gzips both into data/pack/.
#
# From the USGS bare-earth DEM (tools/fetch_dem.py):
#   1. resample to the game grid (texel centres) and smooth a little (lidar noise, kerbs, building-removal facets)
#   2. a level pad under every building and a few metres around it (walls stay plumb; doors, porches and storefronts
#      sit on the same pad), each texel near buildings taking the pad of its nearest building, then feathered
#   3. bridges: bare-earth data has no bridge decks, so roads, paths and rails over water would dip into the creek;
#      their profile is carried straight across between the dry banks and burned in
import gzip, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from config import BBOX, LAT0, LON0, KX, KZ

DX = float(os.environ.get("TDX", "6.0"))   # metres per sample (234 KB gzipped at 6 m)
UNIT = 0.05                                   # stored in 5 cm steps
SRC = "data/dem/dem2m.tif"
if not os.path.exists(SRC):
    print("no elevation data: run python3 tools/fetch_dem.py (terrain left as it was)"); sys.exit(0)

def load_world():
    if os.path.exists("data/world.json"):
        return json.load(open("data/world.json"))
    return json.loads(gzip.open("data/pack/world.json.gz").read())

world = load_world()
x0, z0, x1, z1 = (v / 10 for v in world["bounds"])
nx, nz = math.ceil((x1 - x0) / DX), math.ceil((z1 - z0) / DX)
print(f"grid {nx} x {nz} at {DX} m")

# ---- 1. resample the DEM (EPSG:4326, pixel-is-area over BBOX) at our texel centres
dem = np.array(Image.open(SRC), dtype=np.float32)
dem = np.where(dem < -1000, np.nan, dem)
if np.isnan(dem).any():
    m = np.isnan(dem); idx = ndimage.distance_transform_edt(m, return_distances=False, return_indices=True)
    dem = dem[tuple(idx)]
# processing leftovers: removed buildings and excavations sometimes come out as deep cone-shaped pits (or raised blocks)
# in bare-earth data. Fill compact pits and flatten compact mounds deeper than 2.5 m; long features (the creek channel,
# rail embankments, berms) are left alone.
def clean(d, pit):
    ref = ndimage.grey_closing(d, size=(81, 81)) if pit else ndimage.grey_opening(d, size=(81, 81))
    D = (ref - d) if pit else (d - ref)
    lab, n = ndimage.label(D > 1.5)
    fixed = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None: continue
        m = lab[sl] == i + 1
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if D[sl][m].max() < 2.5 or max(h, w) / max(1, min(h, w)) > 4 or m.sum() * 4 > 60000: continue
        pad = tuple(slice(max(0, q.start - 6), q.stop + 6) for q in sl)
        mm = ndimage.binary_dilation(lab[pad] == i + 1, iterations=5)
        d[pad][mm] = ref[pad][mm]
        fixed.append(((sl[1].start + sl[1].stop) / 2, (sl[0].start + sl[0].stop) / 2, float(D[sl][m].max())))
    return fixed
for pit in (True, False):
    f = clean(dem, pit)
    print(("pits filled" if pit else "mounds flattened"), len(f), [f"{x:.0f},{y:.0f}:{h:.1f}m" for x, y, h in sorted(f, key=lambda q: -q[2])[:6]])
dem = ndimage.gaussian_filter(dem, DX / 5)              # anti-alias the 2 m source down to DX
S, W, N, E = BBOX
H, Wd = dem.shape
xs = x0 + (np.arange(nx) + 0.5) * DX
zs = z0 + (np.arange(nz) + 0.5) * DX
lon = LON0 + xs / KX
lat = LAT0 - zs / KZ
c = (lon - W) / (E - W) * Wd - 0.5
r = (N - lat) / (N - S) * H - 0.5
rr, cc = np.meshgrid(r, c, indexing="ij")
F = ndimage.map_coordinates(dem, [rr, cc], order=1, mode="nearest").astype(np.float32)
F = ndimage.gaussian_filter(F, 8 / DX)                  # ~8 m: the lie of the land (slopes, embankments, the stadium berm), not kerbs and lidar noise
RAW = F.copy()

# ---- raster helpers (texel space)
def tx(xm, zm): return ((xm - x0) / DX, (zm - z0) / DX)   # continuous; texel i spans [i, i+1)
def ring_px(flat):
    return [tx(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)]

# water: area polygons + waterlines
wimg = Image.new("L", (nx, nz), 0); wd = ImageDraw.Draw(wimg)
for cls, outer, holes, *_ in world["areas"]:
    if cls != "water": continue
    p = ring_px(outer)
    if len(p) >= 3: wd.polygon(p, fill=1)
for wdm, flat, *_ in world["water"]:
    p = ring_px(flat)
    if len(p) >= 2: wd.line(p, fill=1, width=max(1, round(wdm / 10 / DX)))
WATER = np.array(wimg, dtype=bool)
# ponds and lakes are level: each water polygon takes its low-water height (20th percentile), feathered into the banks
pimg = Image.new("I", (nx, nz), 0); pd = ImageDraw.Draw(pimg); npond = 0
for cls, outer, holes, *_ in world["areas"]:
    if cls != "water": continue
    p = ring_px(outer)
    if len(p) >= 3: npond += 1; pd.polygon(p, fill=npond)
PID = np.array(pimg, dtype=np.int32)
if npond:
    lab, nl = ndimage.label(PID > 0)
    lvl = ndimage.labeled_comprehension(F, lab, np.arange(1, nl + 1), lambda v: np.percentile(v, 20), np.float64, 0)
    Fw = F.copy(); Fw[lab > 0] = lvl[lab[lab > 0] - 1]
    near_w = ndimage.binary_dilation(lab > 0, iterations=2)
    Fb = ndimage.gaussian_filter(Fw, 1.0); F = np.where(lab > 0, Fw, np.where(near_w, Fb, F))

# ---- 2. building pads
bimg = Image.new("I", (nx, nz), 0); bd = ImageDraw.Draw(bimg)
for i, b in enumerate(world["b"]):
    p = ring_px(b[0])
    if len(p) >= 3: bd.polygon(p, fill=i + 1)
BID = np.array(bimg, dtype=np.int32)
inside = BID > 0
dist, (ir, ic) = ndimage.distance_transform_edt(~inside, return_indices=True)
near = BID[ir, ic]                                      # nearest building for every texel
PAD_R, RING_R = 7 / DX, 16 / DX                         # level apron (texels), then the ground ring that sets the pad
ringm = (dist > PAD_R) & (dist <= RING_R) & ~WATER
nb = len(world["b"]) + 1
ids = near[ringm]; vals = F[ringm]
pad = np.full(nb, np.nan, dtype=np.float64)
# median per building of its surrounding ground ring
order = np.argsort(ids, kind="stable"); ids_s = ids[order]; vals_s = vals[order]
starts = np.searchsorted(ids_s, np.arange(nb)); ends = np.searchsorted(ids_s, np.arange(nb), side="right")
for k in range(1, nb):
    if ends[k] > starts[k]: pad[k] = np.median(vals_s[starts[k]:ends[k]])
# fallback: enclosed courtyards etc. use the ground under the footprint
for k in np.nonzero(np.isnan(pad))[0][1:]:
    m = BID == k
    if m.any(): pad[k] = float(np.median(F[m]))
pad = np.nan_to_num(pad, nan=float(np.median(F)))
# Neighbours closer than the grid can ramp between share one level, or the slope between their pads shears
# their walls: joined nearest first, as long as no building ends up more than PAD_SHIFT from the ground around it
PAD_GAP, PAD_FAR, PAD_STEP, PAD_SHIFT = 5.0, 8.0, 0.25, 1.5     # (from PAD_GAP to PAD_FAR only where the step between them would show)
own = pad.copy(); size = np.array([0.0] + [abs(sum(f[i] * f[(i + 3) % len(f)] - f[(i + 2) % len(f)] * f[i + 1] for i in range(0, len(f), 2))) / 200 for f in (b[0] for b in world["b"])])
def edges(f):
    p = [(f[i] / 10, f[i + 1] / 10) for i in range(0, len(f), 2)]
    return np.array([(*p[i], *p[(i + 1) % len(p)]) for i in range(len(p))])
def gap(A, B):                                          # least distance between two outlines (every corner to every wall)
    def one(P, E):
        d = E[:, 2:] - E[:, :2]; L = np.maximum((d * d).sum(1), 1e-6)
        v = P[:, None, :] - E[None, :, :2]; t = np.clip((v * d[None]).sum(2) / L[None], 0, 1)
        return float(np.sqrt(((v - t[..., None] * d[None]) ** 2).sum(2)).min())
    return min(one(A[:, :2], B), one(B[:, :2], A))
E_ = [None] + [edges(b[0]) for b in world["b"]]
cells = {}
for k in range(1, nb):
    a, b_ = E_[k][:, :2].min(0) - PAD_FAR / 2, E_[k][:, :2].max(0) + PAD_FAR / 2
    for i in range(int(a[0] // 40), int(b_[0] // 40) + 1):
        for j in range(int(a[1] // 40), int(b_[1] // 40) + 1): cells.setdefault((i, j), []).append(k)
pairs = {(min(p, q), max(p, q)) for c in cells.values() for i, p in enumerate(c) for q in c[i + 1:]}
pairs = sorted((g, p, q) for p, q in pairs if abs(own[p] - own[q]) <= 2 * PAD_SHIFT and (g := gap(E_[p], E_[q])) < (PAD_FAR if abs(own[p] - own[q]) > PAD_STEP else PAD_GAP))
root = list(range(nb)); group = {k: [k] for k in range(1, nb)}
def find(k):
    while root[k] != k: root[k] = root[root[k]]; k = root[k]
    return k
joined = 0
for g, p, q in pairs:
    p, q = find(p), find(q)
    if p == q: continue
    m = group[p] + group[q]; lv = float(np.average(own[m], weights=np.sqrt(size[m]) + 1))
    if max(abs(own[k] - lv) for k in m) > PAD_SHIFT: continue
    root[q] = p; group[p] = m; del group[q]; joined += 1
    pad[m] = lv
print(f"pads joined: {joined} of {len(pairs)} close pairs")
padzone = dist <= PAD_R
G = F.copy()
G[padzone] = pad[near[padzone]]
G = ndimage.gaussian_filter(G, 6 / DX)                  # feather the pads into the ground around them
# (a wall reads the four samples round it, up to 1.41 texels off: those are level too, or it tilts; steep banks and water stay as they are)
keep = (dist <= 4 / DX) | ((dist <= 1.42) & ~WATER & (np.abs(F - pad[near]) < 2.0))
G[keep] = pad[near[keep]]

# ---- 3. bridges over water: roads, paths and rails
burn = np.zeros_like(G); bw = np.zeros_like(G)
def carry(flat, half):
    pts = [(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)]
    if len(pts) < 2: return
    S2 = []                                             # dense samples every 2 m
    for (ax, az), (bx, bz) in zip(pts, pts[1:]):
        L = math.hypot(bx - ax, bz - az); n = max(1, int(L / 2))
        for k in range(n): S2.append((ax + (bx - ax) * k / n, az + (bz - az) * k / n))
    S2.append(pts[-1])
    P = np.array(S2); ci = np.clip(((P[:, 0] - x0) / DX).astype(int), 0, nx - 1); ri = np.clip(((P[:, 1] - z0) / DX).astype(int), 0, nz - 1)
    wet = WATER[ri, ci]
    if not wet.any(): return
    h = G[ri, ci].copy()
    i = 0; n = len(P)
    while i < n:
        if not wet[i]: i += 1; continue
        j = i
        while j < n and wet[j]: j += 1
        a, b = max(0, i - 4), min(n - 1, j + 3)          # ~8 m of bank on each side
        ha, hb = (h[a], h[b])
        if a == 0 and wet[0]: ha = hb
        if b == n - 1 and wet[-1]: hb = ha
        for k in range(a, b + 1):
            t = (k - a) / max(1, b - a); hk = ha + (hb - ha) * t
            cx, cz = (P[k, 0] - x0) / DX - 0.5, (P[k, 1] - z0) / DX - 0.5
            R = half / DX + 1.0
            for rz in range(int(cz - R), int(cz + R) + 2):
                for rx in range(int(cx - R), int(cx + R) + 2):
                    if 0 <= rx < nx and 0 <= rz < nz:
                        d = math.hypot(rx - cx, rz - cz)
                        if d <= R:
                            wgt = 1.0 if d <= R - 0.8 else max(0.0, (R - d) / 0.8)
                            if wgt > bw[rz, rx]: bw[rz, rx] = wgt; burn[rz, rx] = hk
        i = j
nbr = 0
for cls, wdm, flat, *_ in world["roads"]:
    carry(flat, wdm / 20); nbr += 1
for flat in world["rail"]:
    carry(flat, 2.5)
G = G * (1 - bw) + burn * bw
print(f"bridged texels: {(bw > 0).sum()}")

# ---- out: 5 cm steps relative to the origin (Main Quad), stored as residuals of a planar predictor
#      q[r,c] = res[r,c] + q[r-1,c] + q[r,c-1] - q[r-1,c-1]   (first row/column: previous sample), gzip does the rest
oi, oj = int((0 - x0) / DX), int((0 - z0) / DX)
h0 = float(G[oj, oi])
q = np.clip(np.round((G - h0) / UNIT), -32000, 32000).astype(np.int64)
p = np.zeros_like(q); p[1:, 1:] = q[:-1, 1:] + q[1:, :-1] - q[:-1, :-1]; p[0, 1:] = q[0, :-1]; p[1:, 0] = q[:-1, 0]
(q - p).astype("<i2").tofile("data/terrain.bin")
meta = {"x0": x0, "z0": z0, "dx": DX, "nx": nx, "nz": nz, "unit": UNIT, "h0": round(h0, 2), "coding": "planar-i16",
        "src": "USGS 3DEP bare-earth DEM, The National Map (public domain)"}
json.dump(meta, open("data/terrain.json", "w"))
print(f"terrain.bin {nx * nz * 2} bytes; range {q.min() * UNIT:.2f} .. {q.max() * UNIT:.2f} m; origin {h0:.2f} m above sea level")

# preview: hillshade (x4 exaggeration) of what the game will use
if "--preview" in sys.argv:
    gx = np.gradient(G, axis=1) / DX; gz = np.gradient(G, axis=0) / DX
    nrm = np.sqrt(1 + 16 * (gx**2 + gz**2)); sh = (0.6 + (-4 * gx * -0.5 + -4 * gz * -0.5) / nrm * 0.9 + 0.7 / nrm * 0.3)
    e = (G - G.min()) / (G.max() - G.min())
    rgb = np.stack([0.3 + 0.6 * e, 0.5 + 0.3 * e, 0.45 - 0.2 * e], -1) * sh[..., None]
    rgb[WATER] = [0.2, 0.35, 0.6]
    Image.fromarray((rgb.clip(0, 1) * 255).astype(np.uint8)).save(sys.argv[sys.argv.index("--preview") + 1])
