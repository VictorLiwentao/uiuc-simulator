# python3 -I tools/people/merch.py <spec.json> <rawDir> <dlDir> <Graduate-Regular.ttf> : the school merch people of spec.py
# (a fifth item with 'merch'), right after mix.py. The body person's top is dyed and a print goes on it, drawn here (a
# block I) or set in Graduate, an OFL varsity face (github.com/google/fonts, ofl/graduate). Writes
#   <dlDir>/Assets/Avatars/Mixed/<src>/Textures/mix_body_color.tga   over mix.py's, for textures.py and pack.mjs
# Head, hair and normal maps stay the body person's (mix.py copied them), so the print sits on the cloth's own wrinkles.
# Where each texel of the body texture lies on the body comes from the mesh: its triangles drawn in uv space give every
# texel a bind-pose position and normal, so a print is projected flat from the front (or back) and stays whole across
# uv seams, and the top is told from trousers, skin and shoes by place as well as colour.
# merch (all lengths in metres, bind pose; y counts down from the neck bone, x is toward the wearer's left):
#   cloth  the top's new colour (a name in COL); its own shading is kept as a ratio of brightness, so folds stay folds
#   tol    how far (Lab, lightness counted 1/2.5) a texel may be from the cloth's colour and still be cloth (12)
#   trim   [hue0, hue1, colour]: texels of the top in that Lab hue range (degrees) take that colour (stripes, cords)
#   cords  a box [x0, y0, x1, y1] (as erase) with drawstrings of the cloth's own colour in it: thin upright ridges in its
#          fine shading. They are dyed with it, and they and trim hang over a print
#   erase  boxes [x0, y0, x1, y1] (front; [..., 'back'] for the back) whose old print gives way to plain cloth, and
#   ehue   [hue0, hue1]: an old print's colour, taken out wherever it is on the top
#   keep   boxes (as erase) whose texels in other shades than the cloth's keep their colour (a zip); dye False keeps all
#   print  [{'I': height | 'text': str, 'w': width, 'ink', 'edge', 'line': edge width, 'at': [x, y], 'arch': rise,
#           'split': a gap (for a zip) between the word's halves, on its middle, 'back'}]
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
spec, RAW, DL, FONT = sys.argv[1:5]
spec = json.load(open(spec))
DBG = os.environ.get('MERCH_DEBUG')
# Illini Orange and Illini Blue (the university's own colours), white ink, a light heather grey
COL = {'orange': (255, 95, 5), 'navy': (19, 41, 75), 'white': (242, 242, 238), 'heather': (182, 183, 184)}
LEGS = ('Thigh', 'Calf', 'Foot', 'Toe')

# ------------------------------------------------------------------ colour (as mix.py)
M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]], np.float32)
WP = np.array([0.95047, 1.0, 1.08883], np.float32)
def lin(rgb8):
    c = np.asarray(rgb8, np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c):
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)
def lab(rgb8):
    t = (lin(rgb8) @ M.T) / WP
    f = np.where(t > (6 / 29) ** 3, np.cbrt(t), t / (3 * (6 / 29) ** 2) + 4 / 29)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def skin_mask(L):
    hue = np.degrees(np.arctan2(L[..., 2], L[..., 1])); ch = np.hypot(L[..., 1], L[..., 2])
    return (L[..., 0] > 25) & (L[..., 0] < 90) & (hue > 20) & (hue < 75) & (ch > 10) & (ch < 45)
def hue_in(L, h0, h1):
    h = np.degrees(np.arctan2(L[..., 2], L[..., 1])) % 360
    return ((h >= h0) & (h <= h1)) if h0 <= h1 else ((h >= h0) | (h <= h1))
Y = lambda c: c @ np.array([0.2126, 0.7152, 0.0722], np.float32)

# ------------------------------------------------------------------ the mesh in uv space
def rd(src):
    m = json.load(open(f'{RAW}/{src}.json'))
    a = {k: np.fromfile(f'{RAW}/{src}.{k}', dtype=t) for k, t in [('pos.f32', np.float32), ('nrm.f32', np.float32), ('uv.f32', np.float32), ('si.u8', np.uint8), ('sw.f32', np.float32), ('idx.u32', np.uint32)]}
    return m, a
def raster(m, a, S):
    # each texel of the body texture: its triangle's bind-pose position and normal there, and how much it moves with the
    # legs (trousers, shoes); texels just outside the triangles take their nearest covered texel's, as textures.py bleeds
    g = next(g for g in m['groups'] if g['mat'] == 'body')
    P = a['pos.f32'].reshape(-1, 3); N = a['nrm.f32'].reshape(-1, 3); U = a['uv.f32'].reshape(-1, 2)
    legb = np.array([any(k in b['n'] for k in LEGS) for b in m['bones']])
    legw = (a['sw.f32'].reshape(-1, 4) * legb[a['si.u8'].reshape(-1, 4)]).sum(1)
    I = a['idx.u32'][g['start']:g['start'] + g['count']].reshape(-1, 3).astype(np.int64)
    px = np.stack([U[:, 0] * S, (1 - U[:, 1]) * S], -1)
    tri = np.full((S, S), -1, np.int32); bc = np.zeros((S, S, 3), np.float32)
    for t, (i0, i1, i2) in enumerate(I):
        p0, p1, p2 = px[i0], px[i1], px[i2]
        d = (p1[1] - p2[1]) * (p0[0] - p2[0]) + (p2[0] - p1[0]) * (p0[1] - p2[1])
        if abs(d) < 1e-12: continue
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(p0, p1), p2)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(p0, p1), p2)).astype(int) + 1, S)
        if x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1] + 0.5
        w0 = ((p1[1] - p2[1]) * (xx - p2[0]) + (p2[0] - p1[0]) * (yy - p2[1])) / d
        w1 = ((p2[1] - p0[1]) * (xx - p2[0]) + (p0[0] - p2[0]) * (yy - p2[1])) / d
        ins = (w0 >= -1e-4) & (w1 >= -1e-4) & (w0 + w1 <= 1 + 1e-4)
        tri[y0:y1, x0:x1][ins] = t; bc[y0:y1, x0:x1][ins] = np.stack([w0, w1, 1 - w0 - w1], -1)[ins]
    cov = tri >= 0
    near = ndimage.distance_transform_edt(~cov, return_distances=False, return_indices=True)
    tri = tri[near[0], near[1]]; bc = bc[near[0], near[1]]; T = I[tri]
    pos = np.einsum('hwk,hwkc->hwc', bc, P[T]); nrm = np.einsum('hwk,hwkc->hwc', bc, N[T])
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-9
    return cov, pos, nrm, np.einsum('hwk,hwk->hw', bc, legw[T]), near

def neck_at(m):
    # the neck bone in the bind pose (bones are local: translation, rotation x y z w)
    B = m['bones']; W = {}
    def q_mul(a, b):
        return np.array([a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
                         a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]])
    def q_rot(q, v):
        t = 2 * np.cross(q[:3], v); return v + q[3] * t + np.cross(q[:3], t)
    def world(i):
        if i in W: return W[i]
        b = B[i]; t, q = np.array(b['t'], float), np.array(b['q'], float)
        if b['p'] >= 0: pt, pq = world(b['p']); t, q = pt + q_rot(pq, t), q_mul(pq, q)
        W[i] = (t, q); return W[i]
    return world([b['n'] for b in B].index('Bip01_Neck'))[0]

# ------------------------------------------------------------------ the prints
DPM = 4000  # design pixels a metre
def block_i(h):
    # a collegiate block I (as the game's own icon: 14 wide, 18 high, bars 4, stem 6)
    u = h * DPM / 18
    return [(0, 0), (14 * u, 0), (14 * u, 4 * u), (10 * u, 4 * u), (10 * u, 14 * u), (14 * u, 14 * u), (14 * u, 18 * u), (0, 18 * u), (0, 14 * u), (4 * u, 14 * u), (4 * u, 4 * u), (0, 4 * u)], (14 * u, 18 * u)
def design(p):
    # the print as linear-light colour and coverage, its centre in the middle of the image
    pad = int(0.03 * DPM)
    if 'I' in p:
        poly, (w, h) = block_i(p['I'])
        im = Image.new('L', (int(w) + 2 * pad, int(h) + 2 * pad), 0)
        ImageDraw.Draw(im).polygon([(x + pad, y + pad) for x, y in poly], fill=255)
    else:
        # the word on one baseline; split, its two halves either side of a gap (a zip)
        f = ImageFont.truetype(FONT, 400); x, n = p['text'], len(p['text'])
        parts = [x[:n // 2], x[n // 2:]] if p.get('split') else [x]
        ims = []
        for q in parts:
            c = Image.new('L', (400 * len(q) + 100, 700), 0); ImageDraw.Draw(c).text((50, 550), q, font=f, fill=255, anchor='ls'); ims.append(c)
        top, bot = min(c.getbbox()[1] for c in ims), max(c.getbbox()[3] for c in ims)
        ims = [c.crop((c.getbbox()[0], top, c.getbbox()[2], bot)) for c in ims]
        w = p['w'] * DPM; gap = p.get('split', 0) * DPM
        if len(ims) > 1:
            # (the gap on the middle, where the zip is, each half against it: ILLI is narrower than NOIS, so the wider
            # half sets the size)
            sc = (w - gap) / (2 * max(c.width for c in ims)); xs = [(w - gap) / 2 - ims[0].width * sc, (w + gap) / 2]
        else: sc = w / ims[0].width; xs = [0]
        h = (bot - top) * sc * p.get('tall', 1)
        t = Image.new('L', (int(w), int(h)), 0)
        for c, at in zip(ims, xs):
            t.paste(c.resize((max(1, int(round(c.width * sc))), int(h)), Image.LANCZOS), (int(round(at)), 0))
        rise = int(p.get('arch', 0) * DPM)
        im = Image.new('L', (int(w) + 2 * pad, int(h) + 2 * pad + rise), 0); im.paste(t, (pad, pad + rise))
        if rise:
            # an arch: each column lifted on a circle through the ends and the middle
            a = np.array(im); xs = (np.arange(a.shape[1]) - a.shape[1] / 2) / (w / 2); r = (1 + (rise / (w / 2)) ** 2) / (2 * rise / (w / 2))
            lift = np.round((np.sqrt(np.clip(r * r - xs ** 2, 0, None)) - (r - rise / (w / 2))) * w / 2).astype(int)
            a = np.stack([np.roll(a[:, j], -max(0, min(rise, lift[j]))) for j in range(a.shape[1])], 1); im = Image.fromarray(a)
    fill = np.array(im, np.float32) / 255
    cov = fill.copy(); col = np.zeros(fill.shape + (3,), np.float32) + lin(COL[p['ink']])
    if p.get('edge'):
        # an outline of another colour round the letters, as tackle twill
        out = np.clip(p.get('line', 0.005) * DPM + 0.5 - ndimage.distance_transform_edt(fill < 0.5), 0, 1)
        cov = np.maximum(fill, out); col = col * fill[..., None] + lin(COL[p['edge']]) * (1 - fill[..., None])
    return col * cov[..., None], cov

def place(p, pos, nrm, neck, rec, mpt):
    # sample a print at every texel of the top facing its way: flat projection, pre-blurred to the texel size
    pm, cv = design(p); back = p.get('back'); fx, fy = p.get('at', [0, 0.2])
    cx, cy = neck[0] + fx, neck[1] - fy
    sig = max(0.3, 0.5 * DPM * mpt)
    pm = np.stack([ndimage.gaussian_filter(pm[..., k], sig) for k in range(3)], -1); cv = ndimage.gaussian_filter(cv, sig)
    H, W = cv.shape
    X = ((cx - pos[..., 0]) if back else (pos[..., 0] - cx)) * DPM + W / 2 - 0.5
    Yy = (cy - pos[..., 1]) * DPM + H / 2 - 0.5
    face = np.clip(((-nrm[..., 2] if back else nrm[..., 2]) - 0.2) / 0.25, 0, 1)
    ok = rec & (face > 0) & (X > -2) & (X < W + 1) & (Yy > -2) & (Yy < H + 1)
    co = np.stack([X[ok], Yy[ok]])[::-1]
    a = np.zeros(pos.shape[:2], np.float32); c = np.zeros(pos.shape, np.float32)
    a[ok] = ndimage.map_coordinates(cv, co, order=1, mode='constant') * face[ok]
    for k in range(3): c[..., k][ok] = ndimage.map_coordinates(pm[..., k], co, order=1, mode='constant') * face[ok]
    return c, a

# ------------------------------------------------------------------ one person
def texdir(src): return glob.glob(f'{DL}/Assets/Avatars/*/{src}/Textures')[0]
def find(folder, pat):
    f = sorted(glob.glob(os.path.join(folder, pat))); return f[0] if f else None
def nconv(v, w, s):
    # v blurred over the texels where w is set only
    return ndimage.gaussian_filter(np.where(w, v, 0), s) / np.maximum(ndimage.gaussian_filter(w.astype(np.float32), s), 1e-6)
def merch(A, X):
    K = X['merch']; m, a = rd(X['body']); tol = K.get('tol', 12)
    img = np.array(Image.open(find(texdir(X['body']), '*_body_color*.tga')).convert('RGB')); S = img.shape[0]
    cov, pos, nrm, legw, near = raster(m, a, S)
    band = ndimage.distance_transform_edt(~cov) <= 6
    neck = neck_at(m); L = lab(img); C = lin(img); y = Y(C); chroma = np.hypot(L[..., 1], L[..., 2])
    ry = neck[1] - pos[..., 1]   # metres below the neck
    def boxes(bs):
        b = np.zeros(cov.shape, bool)
        for x0, y0, x1, y1, *side in bs:
            s = -1 if side and side[0] == 'back' else 1
            b |= (pos[..., 0] >= x0) & (pos[..., 0] <= x1) & (ry >= y0) & (ry <= y1) & (nrm[..., 2] * s > 0)
        return b & band
    erase_box, keep_box = boxes(K.get('erase', [])), boxes(K.get('keep', []))
    # skin: skin-coloured and near the face's own colour (not an orange print); the cloth's colour: the middle of the
    # chest and back, away from old prints and skin
    hl = lab(np.array(Image.open(find(texdir(X['body']), '*_head_color*.tga')).convert('RGB')))
    hand = skin_mask(L) & (np.linalg.norm(L - np.median(hl[skin_mask(hl)], axis=0), axis=-1) < 22)
    chest = cov & (np.abs(nrm[..., 2]) > 0.6) & (np.abs(pos[..., 0]) < 0.12) & (ry > 0.08) & (ry < 0.35) & (legw < 0.3) & ~erase_box & ~hand
    ref = np.median(L[chest], axis=0)
    dw = np.sqrt(((L[..., 0] - ref[0]) / 2.5) ** 2 + (L[..., 1] - ref[1]) ** 2 + (L[..., 2] - ref[2]) ** 2)
    # the top: the uv islands mostly of that cloth, but not out on the forearms alone (a watch), nor ones that mostly move
    # with the legs (dark denim shorts can pass for a black hoodie), less whatever else moves with the legs
    lbl, n = ndimage.label(cov); ix = np.arange(1, n + 1)
    frac = ndimage.mean(cov & (dw < tol) & ~hand & (legw < 0.5), lbl, ix)
    inner = ndimage.minimum(np.abs(pos[..., 0]), lbl, ix) < 0.35
    top = np.isin(lbl, ix[(frac > 0.25) & inner & (ndimage.median(legw, lbl, ix) < 0.5)]) & (legw < 0.6)
    top = band & top[near[0], near[1]]
    trim = (top & hue_in(L, *K['trim'][:2]) & (chroma > 12)) if 'trim' in K else np.zeros_like(top)
    cloth = top & (dw < tol) & ~hand & ~trim
    skin = top & hand & ~cloth
    dev = top & ~cloth & ~skin & ~trim
    # old prints: all of an erase box but skin, and an old print's colour anywhere on the top above the legs
    er = top & erase_box & ~skin & ~trim
    if 'ehue' in K: er |= ndimage.binary_dilation(dev & hue_in(L, *K['ehue']) & (chroma > 8) & (legw < 0.15), iterations=2) & top & ~skin & ~trim
    # the rest of the top in other shades (hems, a collar, seams) is dyed with it, unless dye is off or it is to be kept
    # (a zip); what is kept still has its soft edge dyed
    keep = dev & ~er & (keep_box | (not K.get('dye', True)))
    keep &= ~ndimage.binary_dilation(cloth, iterations=1)
    rec = (cloth | er | dev) & ~keep
    # brightness where an old print was: the cloth's round it (a normalised blur, wider until every texel has some) ...
    fab = cloth & ~er; yf = y.copy(); todo = er.copy()
    for s in (6, 16, 40, 100):
        num = ndimage.gaussian_filter(np.where(fab, y, 0), s); den = ndimage.gaussian_filter(fab.astype(np.float32), s)
        f = todo & (den > 0.02); yf[f] = num[f] / den[f]; todo &= ~f
    yf[todo] = np.median(y[fab])
    # ... with the fine grain of the same cloth elsewhere: each erased box moved by whichever offset lands most on clean
    # cloth, and faded in over its edge
    det = np.clip(np.where(fab, y / np.maximum(nconv(y, fab, 3), 1e-5), 1), 0.6, 1.6)
    eb, nb = ndimage.label(er & erase_box)
    for i in range(1, nb + 1):
        e = eb == i; ys, xs = np.nonzero(e); h, w = np.ptp(ys) + 1, np.ptp(xs) + 1
        offs = [(int(f * h) * sy, int(f * w) * sx) for f in (1, 1.5, 2, 2.5, 3) for sy, sx in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        def clean(o):
            yy, xx = ys + o[0], xs + o[1]; ok = (yy >= 0) & (yy < S) & (xx >= 0) & (xx < S)
            return np.mean(ok & fab[np.clip(yy, 0, S - 1), np.clip(xx, 0, S - 1)])
        o = max(offs, key=clean)
        fade = np.clip(ndimage.distance_transform_edt(e)[ys, xs] / 8, 0, 1)
        yf[ys, xs] = y[ys, xs] * (1 - fade) + yf[ys, xs] * det[np.clip(ys + o[0], 0, S - 1), np.clip(xs + o[1], 0, S - 1)] * fade
    # dye: the cloth's colour times its own shading (a ratio of brightness, softened for dark cloth whose grain is noise)
    yr = np.median(y[fab]); lr = np.log(np.clip(yf / yr, 1e-3, None))
    spread = 1.4826 * np.median(np.abs(lr[fab] - np.median(lr[fab])))
    k = float(np.clip(0.24 / max(spread, 1e-3), 0.45, 1.0)); sh = np.exp(np.clip(k * lr, -1.4, 0.5))[..., None]
    out = C.copy()
    out[rec] = (lin(COL[K['cloth']]) * sh)[rec]
    if 'trim' in K:
        tr = np.median(y[trim]); ts = np.exp(np.clip(0.8 * np.log(np.clip(y / tr, 1e-3, None)), -1.4, 0.4))[..., None]
        out[trim] = (lin(COL[K['trim'][2]]) * ts)[trim]
    # drawstrings: upright ridges in the fine shading (a tall, narrow blur of how far each texel is from its
    # neighbourhood), well above the rest of the box, in long upright runs
    over = trim.astype(np.float32)
    if 'cords' in K:
        b = boxes([K['cords']]) & cov; ly = np.log(y + 1e-3)
        e = ndimage.gaussian_filter(np.abs(ly - ndimage.gaussian_filter(ly, 5)), (10, 1)); md = np.median(e[b])
        lb, _ = ndimage.label(b & (e - md > 4 * 1.4826 * np.median(np.abs(e[b] - md))))
        run = [i + 1 for i, s in enumerate(ndimage.find_objects(lb)) if s[0].stop - s[0].start > S // 32]
        over = np.maximum(over, ndimage.gaussian_filter(ndimage.binary_dilation(np.isin(lb, run), iterations=2).astype(np.float32), 1))
    # the prints, shaded as the cloth under them, under the cords and trim
    mpt = np.median(np.linalg.norm(pos[1:, :] - pos[:-1, :], axis=-1)[(cloth & np.roll(cloth, -1, 0))[:-1]])
    for p in K.get('print', []):
        c, al = place(p, pos, nrm, neck, rec, mpt)
        sp = sh ** 0.9; al *= 1 - over; c *= (1 - over)[..., None]
        out = out * (1 - al[..., None]) + c * sp
    # outside the triangles, the nearest covered texel's new colour (where it changed)
    chg = rec | trim
    far = band & ~cov & chg[near[0], near[1]]
    out[far] = out[near[0][far], near[1][far]]
    res = srgb(out)
    O = f"{DL}/Assets/Avatars/Mixed/{A['src']}/Textures"; os.makedirs(O, exist_ok=True)
    Image.fromarray(res).save(f'{O}/mix_body_color.tga')
    if DBG:
        os.makedirs(DBG, exist_ok=True)
        dbg = np.zeros(img.shape, np.uint8); dbg[cloth] = (0, 160, 0); dbg[skin] = (200, 150, 120); dbg[trim] = (255, 128, 0)
        dbg[over * ~trim > 0.5] = (255, 255, 0)
        dbg[keep] = (40, 80, 255); dbg[er] = (255, 0, 255); dbg[~top & cov] = (60, 60, 60)
        Image.fromarray(dbg).resize((1024, 1024), Image.NEAREST).save(f"{DBG}/{A['id']}_mask.png")
        Image.fromarray(res).resize((1024, 1024), Image.LANCZOS).save(f"{DBG}/{A['id']}_tex.png")
    return ref, neck, k, mpt

for A in spec['avatars']:
    X = A.get('mix')
    if not X or 'merch' not in X: continue
    ref, neck, k, mpt = merch(A, X)
    print(A['id'], A['src'], f"{X['body']} -> {X['merch']['cloth']}: cloth was Lab {[round(float(v), 1) for v in ref]}, neck at {neck[1]:.3f} m, shading x{k:.2f}, {mpt * 1000:.2f} mm a texel", flush=True)
