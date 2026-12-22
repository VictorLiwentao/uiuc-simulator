"""Pack the rich street's leaves and ironwork (src/block-green.js) into data/block.

  python3 -I tools/pack_green.py <folder of unpacked ambientCG sets: <Asset>/x/*.jpg> data/block

Photographed single leaves (CC0, ambientCG LeafSet014/028/002) become
  leaves_c/_a  1024: a 4 x 4 grid. Cells 0-9 leafy sprays for the trees' cards (twig base at the bottom), 10-11 plants for
               pots, 12-15 four single leaves each (2 x 2) for the leaves on the ground and in the air
  litter_c/_a/_n  a 1.5 m tile of fallen leaves. _a is not an opacity but each leaf's turn to go: a patch that is half as
               dense keeps whole leaves whose value is over 0.5, the upper ones last
  iron_c/_n/_a  1024 x 512: a round cover and a kerb grate / a double lid, photographed, their makers' names taken off
"""
import sys, os, glob, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
R = random.Random(27); SS = 4
def load(a, m, mode='RGB'): return Image.open(glob.glob(f'{src}/{a}/x/*_{m}.jpg')[0]).convert(mode)

def leaves(a, turn=0, small=400):
    """the separate leaves of a set, cut out, tip up: (colour, alpha, normal) as one float array h x w x 7"""
    c, o, n = np.asarray(load(a, 'Color'), np.float32) / 255, np.asarray(load(a, 'Opacity', 'L'), np.float32) / 255, np.asarray(load(a, 'NormalGL'), np.float32) / 127.5 - 1
    lab, k = ndi.label(o > 0.4); res = []
    for i, s in enumerate(ndi.find_objects(lab)):
        m = lab[s] == i + 1
        if m.sum() < small: continue
        m = ndi.binary_dilation(m, iterations=2)
        q = np.dstack([c[s], np.where(m, o[s], 0), n[s]])
        if turn:   # a quarter turn to the left, normals with it
            q = np.rot90(q, 1).copy(); x = q[..., 4].copy(); q[..., 4], q[..., 5] = -q[..., 5], x
        res.append(q)
    return res
MAPLE = leaves('LeafSet028', 1); HORN = leaves('LeafSet014'); BOX = leaves('LeafSet002')
print(len(MAPLE), len(HORN), len(BOX))
def mean(q): a = q[..., 3:4]; return (q[..., :3] * a).sum((0, 1)) / a.sum()
def dye(q, rgb, keep=0.12, gamma=1.0):
    """another colour, the photograph's light and veins kept"""
    q = q.copy(); m = mean(q); L = q[..., :3] @ np.float32([0.3, 0.59, 0.11]); l = (L / max(1e-3, float(m @ np.float32([0.3, 0.59, 0.11])))) ** gamma
    q[..., :3] = np.clip(np.float32(rgb)[None, None] / 255 * l[..., None] * (1 - keep) + q[..., :3] * keep, 0, 1); return q
hue = lambda q: (lambda m: float(m[1] / max(m[0], 1e-3)))(mean(q))
by = sorted(MAPLE, key=hue); lum = lambda q: float(mean(q).sum())
YELLOW = [q for q in by if hue(q) > 0.66 and lum(q) > 0.95]; ORANGE = [q for q in by if 0.42 < hue(q) <= 0.72 and lum(q) > 0.75]; RED = [q for q in by if hue(q) <= 0.48 and lum(q) > 0.35]
print('yellow', len(YELLOW), 'orange', len(ORANGE), 'red', len(RED))
YELLOW += [dye(q, (238, 186, 40)) for q in ORANGE[:3]]
GOLD, LEMON, AMBER, RUST, BROWN, OLIVE = (232, 172, 34), (240, 200, 66), (216, 134, 30), (168, 78, 30), (128, 84, 46), (168, 158, 52)
def elm(cols): return [dye(R.choice(HORN), R.choice(cols), 0.1, 1.2) for _ in range(10)]

class Sheet:
    """an n x n picture painted leaf by leaf; premultiplied colour, coverage, normal"""
    def __init__(s, n, wrap=False): s.n, s.wrap = n, wrap; s.c = np.zeros((n, n, 3), np.float32); s.a = np.zeros((n, n), np.float32); s.v = np.zeros((n, n), np.float32); s.nm = np.zeros((n, n, 3), np.float32); s.nm[..., 2] = 1
    def put(s, q, x, y, size, ang, shade=1.0, v=1.0, tilt=(0, 0), squash=1.0, base=False, shadow=0.0):
        h, w = q.shape[:2]; k = size / h; W, H = max(2, round(w * k * squash)), max(2, round(h * k))
        ims = [np.asarray(Image.fromarray(q[..., i]).resize((W, H), Image.LANCZOS if k < 1 else Image.BICUBIC)) for i in range(7)]
        d = int(math.ceil(math.hypot(W, H))) * 2 if base else int(math.ceil(math.hypot(W, H))); d += d % 2
        pad = [np.zeros((d, d), np.float32) for _ in range(7)]; pad[6][:] = 1
        ox, oy = (d - W) // 2, (d // 2 - H if base else (d - H) // 2)   # base: turned about the stalk's end
        for i in range(7): pad[i][oy:oy + H, ox:ox + W] = ims[i] * (1 if i > 2 else ims[3])
        r = [np.asarray(Image.fromarray(p).rotate(math.degrees(-ang), Image.BICUBIC, fillcolor=1.0 if i == 6 else 0.0)) for i, p in enumerate(pad)]
        a = np.clip(r[3], 0, 1); ca, sa = math.cos(-ang), math.sin(-ang)
        nx, ny = r[4] * ca - r[5] * sa + tilt[0], r[4] * sa + r[5] * ca + tilt[1]
        x0, y0 = int(round(x - d / 2)), int(round(y - d / 2)); n = s.n
        if s.wrap: iy, ix = np.ix_(np.arange(y0, y0 + d) % n, np.arange(x0, x0 + d) % n); sl = slice(0, d), slice(0, d)
        else:
            ya, yb, xa, xb = max(0, y0), min(n, y0 + d), max(0, x0), min(n, x0 + d)
            if yb <= ya or xb <= xa: return
            iy, ix = slice(ya, yb), slice(xa, xb); sl = slice(ya - y0, yb - y0), slice(xa - x0, xb - x0)
        A = a[sl][..., None]
        if shadow:
            b = ndi.shift(ndi.gaussian_filter(a, size * 0.05), (size * 0.05, size * 0.03))[sl][..., None] * shadow; s.c[iy, ix] = s.c[iy, ix] * (1 - b)
        col = np.dstack([r[0], r[1], r[2]])[sl] * shade
        s.c[iy, ix] = s.c[iy, ix] * (1 - A) + col; s.a[iy, ix] = s.a[iy, ix] * (1 - A[..., 0]) + A[..., 0]
        s.v[iy, ix] = np.where(A[..., 0] > 0.5, v, s.v[iy, ix]) if s.wrap else s.v[iy, ix]
        s.nm[iy, ix] = s.nm[iy, ix] * (1 - A) + np.dstack([nx, ny, r[6]])[sl] * A
    def twig(s, pts, w0, w1, rgb):
        im = Image.new('L', (s.n, s.n), 0); g = ImageDraw.Draw(im)
        for i in range(len(pts) - 1):
            w = w0 + (w1 - w0) * i / max(1, len(pts) - 2); g.line([pts[i], pts[i + 1]], fill=255, width=max(1, round(w))); g.ellipse([pts[i + 1][0] - w / 2, pts[i + 1][1] - w / 2, pts[i + 1][0] + w / 2, pts[i + 1][1] + w / 2], fill=255)
        A = np.asarray(im, np.float32)[..., None] / 255; s.c = s.c * (1 - A) + A * np.float32(rgb) / 255; s.a = np.maximum(s.a * (1 - A[..., 0]) + A[..., 0], 0)

def path(x, y, a, L, n, bend): # heading a (0 up, clockwise)
    p = [(x, y)]
    for _ in range(n): a += bend + R.uniform(-0.12, 0.12); x += math.sin(a) * L / n; y -= math.cos(a) * L / n; p.append((x, y))
    return p
def heading(p, i): return math.atan2(p[i + 1][0] - p[i][0], p[i][1] - p[i + 1][1])
TW = (74, 56, 42)
def spray(kinds, size, per, shoots=3, side=5, open_=1.0):
    n = 256 * SS; s = Sheet(n); T = []; M = []
    for f in range(shoots):
        fa = 0 if shoots == 1 else (f / (shoots - 1) - 0.5) * 1.15 + R.uniform(-0.1, 0.1)
        m = path(n / 2 + R.uniform(-8, 8), n - 4, fa, n * (0.8 - abs(fa) * 0.12), 7, -fa * 0.05); T.append((m, 7, 3))
        for i in range(side):
            t = 0.2 + 0.7 * (i + R.random() * 0.5) / side; k = min(5, int(t * 7)); a = heading(m, k) + (1 if (i + f) % 2 else -1) * R.uniform(0.6, 1.05)
            T.append((path(*m[k], a, n * 0.27 * R.uniform(0.7, 1.1) * (1 - t * 0.4), 3, 0), 4, 2))
    for p, a, b in T: s.twig(p, a, b, TW)
    for p, *_ in T:
        for i in range(len(p) - 1):
            for j in range(per):
                if R.random() > open_: continue
                f = R.random(); x, y = p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f
                a = heading(p, i) + (1 if (i + j) % 2 else -1) * R.uniform(0.5, 1.5); a += 0.35 * math.sin(math.pi - a) * 0  # (hang is the card's job)
                M.append((x, y, a))
    R.shuffle(M)
    for i, (x, y, a) in enumerate(M):
        z = size * SS * R.uniform(0.75, 1.15); r = z * 1.02
        ex, ey = x + math.sin(a) * r, y - math.cos(a) * r
        if not (10 < ex < n - 10 and 10 < ey < n - 10): continue
        s.put(R.choice(kinds), x, y, z, a, shade=R.uniform(0.86, 1.08) * (0.66 + 0.34 * i / len(M)), squash=R.uniform(0.55, 1.0), base=True, shadow=0.25)
    return s
def locust(cols):
    n = 256 * SS; s = Sheet(n); H = elm(cols); K = []
    for fa in (-0.55, -0.1, 0.4):
        m = path(n / 2 + R.uniform(-8, 8), n - 4, fa + R.uniform(-0.1, 0.1), n * 0.7, 6, -fa * 0.13); s.twig(m, 7, 3, TW)
        for k in range(1, 7):
            for sd in (-1, 1):
                if R.random() < 0.88: K.append(path(*m[k], heading(m, min(k, 5)) + sd * R.uniform(0.6, 1.25), n * R.uniform(0.15, 0.22), 6, -sd * 0.07))
    R.shuffle(K)
    for z, r in enumerate(K):
        s.twig(r, 3, 2, (150, 116, 44)); d = 0.68 + 0.32 * z / len(K); q = R.choice(H)
        for k in range(1, 7):
            for sd in (-1, 1):
                if R.random() < 0.92: s.put(q, *r[k], n * 0.052 * R.uniform(0.85, 1.15), heading(r, min(k, 5)) + sd * 1.05, shade=d * R.uniform(0.88, 1.12), squash=0.75, base=True)
    return s
def plant(kinds, size, count):   # a leafy tuft for pots: sprigs fanning out of the soil
    n = 256 * SS; s = Sheet(n)
    for i in range(count):
        f = i / count; a = R.uniform(-1.0, 1.0) * (1.05 - 0.3 * f); d = n * (0.62 - 0.5 * f) * R.uniform(0.6, 1)
        s.put(R.choice(kinds), n / 2 + math.sin(a) * d * 0.55, n - 6 - math.cos(a) * d * 0.55, size * SS * R.uniform(0.8, 1.15), a, shade=0.55 + 0.5 * f, squash=R.uniform(0.8, 1), base=True, shadow=0.35)
    return s
def mums():   # chrysanthemums: domes of small ray flowers over dark leaves
    n = 256 * SS; s = plant([dye(b, (58, 84, 40), 0.3) for b in BOX], 84, 40); pet = HORN[0]
    for i in range(190):
        a, d = R.uniform(-1.25, 1.25), math.sqrt(R.random()); x, y = n / 2 + math.sin(a) * d * n * 0.42, n - n * 0.1 - math.cos(a) * d * n * 0.66
        c = R.choice([(222, 150, 26), (236, 178, 40), (196, 88, 30), (150, 40, 34)] if i % 3 else [(236, 178, 40)]); r = n * R.uniform(0.024, 0.034); q = dye(pet, c, 0, 0.6)
        for ring, m in ((1, 17), (0.7, 13), (0.4, 9)):
            for k in range(m): s.put(q, x, y, r * ring, k / m * 6.283 + ring, shade=(0.62 + 0.4 * i / 190) * (0.82 if ring == 1 else 1.0 if ring > 0.5 else 1.15), squash=0.42, base=True)
    return s

def down(s, n):   # to n x n: colour with the leaves' own colour spread under what is clear, and coverage
    f = s.n // n; box = lambda x: x.reshape(n, f, n, f, -1).mean((1, 3)); c, a = box(s.c), box(s.a)[..., 0]
    acc, w = c.copy(), a.copy()
    for g in (2, 6, 20): b = ndi.gaussian_filter(c, (g, g, 0)); wb = ndi.gaussian_filter(a, g); k = np.clip(1 - w * 4, 0, 1); acc += b * k[..., None]; w += wb * k
    return np.clip(np.where(a[..., None] > 0.6, c / np.maximum(a, 1e-3)[..., None], acc / np.maximum(w, 1e-3)[..., None]), 0, 1), a

A = np.zeros((1024, 1024, 3), np.float32); AA = np.zeros((1024, 1024), np.float32)
def cell(i, s): x, y = i % 4 * 256, i // 4 * 256; A[y:y + 256, x:x + 256], AA[y:y + 256, x:x + 256] = down(s, 256)
cell(0, spray(YELLOW, 60, 2, open_=0.75)); cell(1, spray(YELLOW + ORANGE, 60, 2, open_=0.75)); cell(2, spray(ORANGE + RED, 60, 2, open_=0.75)); cell(3, spray(RED + ORANGE[:2], 58, 2, open_=0.7))
cell(4, locust([GOLD, LEMON, LEMON])); cell(5, locust([GOLD, LEMON, OLIVE]))
cell(6, spray(elm([LEMON, GOLD, GOLD]), 26, 2)); cell(7, spray(elm([GOLD, AMBER, OLIVE]), 26, 2)); cell(8, spray(elm([AMBER, RUST, BROWN]), 26, 2)); cell(9, spray(YELLOW * 2 + elm([OLIVE])[:4], 48, 1, open_=0.7))
cell(10, plant([dye(b, (62, 92, 44), 0.35) for b in BOX], 96, 70)); cell(11, mums())
SINGLE = [YELLOW[0], YELLOW[1], ORANGE[0], RED[0], YELLOW[2], ORANGE[1], RED[1 % len(RED)], dye(MAPLE[0], BROWN, 0.2), *elm([LEMON]), ][:8]
SINGLE += [dye(HORN[0], LEMON, 0.1, 1.3), dye(HORN[1], GOLD, 0.1, 1.3), dye(HORN[2], AMBER, 0.1, 1.3), dye(HORN[3], BROWN, 0.1, 1.3), dye(HORN[4], RUST, 0.1, 1.3), dye(HORN[5], OLIVE, 0.1, 1.3), None, None]
for i, q in enumerate(SINGLE):
    s = Sheet(128 * SS)
    if q is not None: s.put(q, 64 * SS, 64 * SS, 118 * SS * min(1, q.shape[0] / q.shape[1]), 0)
    else:   # a sprig of locust leaflets
        r = path(64 * SS, 124 * SS, 0.05, 112 * SS, 7, 0.03 if i % 2 else -0.05); s.twig(r, 5, 3, (150, 112, 44)); H = elm([LEMON, GOLD])
        for k in range(1, 8):
            for sd in (-1, 1): s.put(R.choice(H), *r[k], 34 * SS, heading(r, min(k, 6)) + sd * 1.05, squash=0.7, base=True)
    x, y = (i // 4) * 256 + (i % 2) * 128, 768 + (i % 4) // 2 * 128; A[y:y + 128, x:x + 128], AA[y:y + 128, x:x + 128] = down(s, 128)
save = lambda a, f, q, **k: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{f}', quality=q, optimize=True, **k)
save(A, 'leaves_c.jpg', 82, subsampling=0); save(AA, 'leaves_a.jpg', 80)

# ---- the tile of fallen leaves
N, TILE = 2048, 1.5; s = Sheet(N, True); px = N / TILE
pool = [(q, 0.15) for q in YELLOW * 2 + ORANGE * 2 + RED[:2]] + [(dye(q, BROWN, 0.25), 0.14) for q in MAPLE[:3]] + [(q, 0.062) for q in elm([LEMON, GOLD, AMBER, BROWN]) + elm([GOLD, OLIVE, RUST])] + [(q, 0.028) for q in elm([LEMON, GOLD]) * 2]
W = [1 if z > 0.07 else 1.5 if z > 0.05 else 2.2 for _, z in pool]; K = 3600
for i in range(K):
    q, z = R.choices(pool, W)[0]; f = i / K
    s.put(q, R.uniform(0, N), R.uniform(0, N), z * px * R.uniform(0.75, 1.15), R.uniform(0, 6.283), shade=R.uniform(0.72, 1.06), v=0.1 + 0.9 * f, tilt=(R.gauss(0, 0.22), R.gauss(0, 0.22)), squash=R.uniform(0.7, 1), shadow=0.5)
c, a = down(s, 1024); v = s.v.reshape(1024, 2, 1024, 2).mean((1, 3)) * np.clip(a * 1.6 - 0.3, 0, 1)
nm = s.nm.reshape(512, 4, 512, 4, 3).mean((1, 3)); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
save(c, 'litter_c.jpg', 78); save(v, 'litter_a.jpg', 80); save(nm * 0.5 + 0.5, 'litter_n.jpg', 80, subsampling=0)
print('litter cover', float((a > 0.5).mean()))

# ---- ironwork
def iron(a, box, size, wipe=()):
    c, n, o = load(a, 'Color'), load(a, 'NormalGL'), load(a, 'Opacity', 'L'); r = []
    for im, blank in ((c, None), (n, (128, 128, 255)), (o, None)):
        im = im.copy()
        for x0, y0, x1, y1 in wipe if im.mode == 'RGB' else ():   # makers' names: filled from around them
            m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([x0, y0, x1, y1], fill=255); g = im.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(14)).resize((x1 - x0, y1 - y0)); L = im.copy(); L.paste(g, (x0, y0)); im = Image.composite(L, im, m.filter(ImageFilter.GaussianBlur(3)))
        r.append(im.crop(box).resize(size, Image.LANCZOS))
    return r
C, NN, O = Image.new('RGB', (1024, 512)), Image.new('RGB', (1024, 512), (128, 128, 255)), Image.new('L', (1024, 512))
def lay(at, ims, grey=0.0, dark=1.0):
    c = np.asarray(ims[0], np.float32) / 255; g = c @ np.float32([0.3, 0.59, 0.11]); c = (c * (1 - grey) + g[..., None] * np.float32([1.02, 1, 0.97]) * grey) * dark
    C.paste(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), at); NN.paste(ims[1], at); O.paste(ims[2], at)
lay((0, 0), iron('ManholeCover005', (0, 0, 1024, 1024), (512, 512), wipe=((460, 480, 565, 550),)), 0.55, 0.8)
lay((512, 0), iron('Grate002', (0, 0, 1024, 1024), (512, 512)), 0.4, 0.85)
# every cast name, mark and number goes: (degrees from, to, radius from, to) round the cover's middle, boxes on the grate's frame
CAST = [(6, 17, 207, 237), (39, 51, 211, 229), (41, 52, 184, 205), (121, 148.5, 211, 229), (126, 144, 184, 205), (161, 170, 230, 237), (305, 321, 209, 228), (303, 323, 184, 205)]
RAIL = [(566, 168, 591, 340), (566, 168, 602, 209), (948, 160, 974, 354)]
yy, xx = np.mgrid[0:512, 0:1024]; rr, dg = np.hypot(xx - 256, yy - 256), np.degrees(np.arctan2(yy - 256, xx - 256)) % 360; hide = np.zeros((512, 1024), bool)
for a0, a1, r0, r1 in CAST: hide |= (dg > a0) & (dg < a1) & (rr > r0) & (rr < r1) & (xx < 512)
for x0, y0, x1, y1 in RAIL: hide |= (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
c, soft = np.asarray(C, np.float32), ndi.gaussian_filter(hide.astype(np.float32), 1.0)[..., None]
lum = c.mean(2); ok = (~hide & (lum > 40) & (lum < 130)).astype(np.float32); w = ndi.gaussian_filter(ok, 9) + 1e-4   # (bare iron near by: no hole, no polished stud)
fill = np.dstack([ndi.gaussian_filter(c[..., k] * ok, 9) / w for k in range(3)]); grain = ndi.gaussian_filter(np.random.default_rng(5).normal(0, 1, (512, 1024)), 0.8)[..., None] * 9
C = Image.fromarray(np.clip(c * (1 - soft) + (fill + grain) * soft, 0, 255).astype(np.uint8))
n = np.asarray(NN, np.float32); NN = Image.fromarray(np.clip(n * (1 - soft) + (np.float32([128, 128, 253]) + grain * np.float32([0.5, 0.5, 0])) * soft, 0, 255).astype(np.uint8))
save(np.asarray(C, np.float32) / 255, 'iron_c.jpg', 82); save(np.asarray(NN, np.float32) / 255, 'iron_n.jpg', 80, subsampling=0); save(np.asarray(O, np.float32) / 255, 'iron_a.jpg', 75)
for f in ('leaves_c', 'leaves_a', 'litter_c', 'litter_a', 'litter_n', 'iron_c', 'iron_n', 'iron_a'): print(f, os.path.getsize(f'{out}/{f}.jpg') // 1024, 'KB')
