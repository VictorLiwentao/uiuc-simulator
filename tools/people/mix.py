# python3 -I tools/people/mix.py <spec.json> <rawDir> <dlDir> : the mixed people of spec.py (a fifth item), made from
# converted Rocketbox people before textures.py and pack.mjs. For each one writes
#   <rawDir>/<src>.*                               the body's body + the head donor's head and hair, on the body's skeleton
#   <dlDir>/Assets/Avatars/Mixed/<src>/Textures/   body maps from the body, head and hair maps from the head donor
# so the later steps treat it like any Rocketbox person. Skin moves in CIE Lab: the body's skin to the head donor's face
# colour, or head and body to mix.skin; mix.hair darkens hair and brows; mix.eyes 'brown' recolours the irises.
import sys, os, json, glob, shutil, re
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
spec, RAW, DL = sys.argv[1:4]
spec = json.load(open(spec))
FACE = re.compile(r'Eye|Brow|Lip|Mouth|Cheek|Caninus|Masseter|Nose|Jaw|Tongue|Eyebrow')

# ------------------------------------------------------------------ colour
M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]], np.float32)
WP = np.array([0.95047, 1.0, 1.08883], np.float32)
def lab(rgb8):
    c = rgb8.astype(np.float32) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    t = (c @ M.T) / WP
    f = np.where(t > (6 / 29) ** 3, np.cbrt(t), t / (3 * (6 / 29) ** 2) + 4 / 29)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def rgb(L):
    fy = (L[..., 0] + 16) / 116; f = np.stack([fy + L[..., 1] / 500, fy, fy - L[..., 2] / 200], -1)
    t = np.where(f > 6 / 29, f ** 3, 3 * (6 / 29) ** 2 * (f - 4 / 29)) * WP
    c = t @ np.linalg.inv(M).T.astype(np.float32)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)
def skin_mask(L):
    hue = np.degrees(np.arctan2(L[..., 2], L[..., 1])); ch = np.hypot(L[..., 1], L[..., 2])
    return (L[..., 0] > 25) & (L[..., 0] < 90) & (hue > 20) & (hue < 75) & (ch > 10) & (ch < 45)
def face_skin(tex):
    L = lab(np.array(Image.open(find(tex, '*_head_color*.tga')).convert('RGB')))
    return np.median(L[skin_mask(L)], axis=0)
def move_skin(L, ref, shift):
    # skin-coloured pixels near the face's own colour move by shift (clothes in skin hues barely move)
    w = np.clip(1.4 - np.linalg.norm(L - ref, axis=-1) / 18, 0, 1) * skin_mask(L)
    w = ndimage.gaussian_filter(w.astype(np.float32), 1.5)
    return L + w[..., None] * shift.astype(np.float32)
def brown_eyes(L):
    # Rocketbox head maps keep the eyeball near (540, 1905) of 2048; the pupil (darkest blob) centres the iris, whose
    # edge is where a ring below the pupil reaches sclera brightness
    H, W = L.shape[:2]; s = W / 2048
    x0, y0 = int(540 * s - 160 * s), int(1905 * s - 160 * s); x1, y1 = int(540 * s + 160 * s), min(H, int(1905 * s + 160 * s))
    C = L[y0:y1, x0:x1]; Lc = C[..., 0]; ch = np.hypot(C[..., 1], C[..., 2])
    yy, xx = np.mgrid[0:C.shape[0], 0:C.shape[1]]; cy0, cx0 = 1905 * s - y0, 540 * s - x0
    scl = (np.hypot(yy - cy0, xx - cx0) < 110 * s) & (Lc > 70) & (ch < 18)
    if scl.sum() < 50: print('  no eyeball found'); return L
    win = (np.hypot(yy - cy0, xx - cx0) < 70 * s) & ndimage.binary_dilation(scl, iterations=max(1, int(25 * s)))
    pup = win & (Lc < np.percentile(Lc[win], 3) + 4)
    pl, pn = ndimage.label(pup); ys, xs = np.nonzero(pl == int(np.argmax(ndimage.sum(pup, pl, range(1, pn + 1)))) + 1)
    cy, cx = ys.mean(), xs.mean(); r = np.hypot(yy - cy, xx - cx); R = 30 * s
    bright = 0.8 * np.median(Lc[scl])
    for rr in range(int(12 * s), int(70 * s), max(1, int(2 * s))):
        ring = (r >= rr) & (r < rr + 2 * s) & (yy > cy)
        if ring.any() and Lc[ring].mean() > bright: R = rr; break
    w = ndimage.gaussian_filter((r < R + s).astype(np.float32), 1.2 * s)
    C = C.copy(); C[..., 0] = Lc * (1 - 0.42 * w); C[..., 1] = C[..., 1] * (1 - w) + 9 * w; C[..., 2] = C[..., 2] * (1 - w) + 17 * w
    L = L.copy(); L[y0:y1, x0:x1] = C
    print(f'  iris at {x0 + cx:.0f},{y0 + cy:.0f} r {R:.0f}')
    return L

# ------------------------------------------------------------------ files
def find(folder, pat):
    f = sorted(glob.glob(os.path.join(folder, pat))); return f[0] if f else None
def texdir(src): return glob.glob(f'{DL}/Assets/Avatars/*/{src}/Textures')[0]
def rd(src):
    m = json.load(open(f'{RAW}/{src}.json'))
    a = {k: np.fromfile(f'{RAW}/{src}.{k}', dtype=t) for k, t in [('pos.f32', np.float32), ('nrm.f32', np.float32), ('uv.f32', np.float32), ('si.u8', np.uint8), ('sw.f32', np.float32), ('idx.u32', np.uint32)]}
    return m, a
def part(m, a, mat):
    g = next((g for g in m['groups'] if g['mat'] == mat), None)
    if not g: return None
    v0, vc = g['vstart'], g['vcount']
    return {'mat': mat, 'pos': a['pos.f32'][v0 * 3:(v0 + vc) * 3], 'nrm': a['nrm.f32'][v0 * 3:(v0 + vc) * 3], 'uv': a['uv.f32'][v0 * 2:(v0 + vc) * 2],
            'si': a['si.u8'][v0 * 4:(v0 + vc) * 4], 'sw': a['sw.f32'][v0 * 4:(v0 + vc) * 4], 'idx': a['idx.u32'][g['start']:g['start'] + g['count']] - v0, 'vc': vc}

def neck_patch(bm, ba, D, hs):
    # where the donor's neck ends higher than the body's own did, the body's neckline leaves a hole: fill it with the
    # body's own neck below the donor head's lowest edge loop, painted with the skin at that loop (nearest edge vertex)
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    o = part(bm, ba, 'head'); Pv = D['pos'].reshape(-1, 3)
    # weld by position alone (uv seams are not edges of the surface), then the open edge loops
    _, first, weld = np.unique(np.round(Pv / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    weld = weld.ravel(); Pd = Pv[first]; Id = weld[D['idx'].astype(np.int64)].reshape(-1, 3)
    e = np.sort(np.concatenate([Id[:, [0, 1]], Id[:, [1, 2]], Id[:, [2, 0]]]), axis=1)
    u, c = np.unique(e, axis=0, return_counts=True); be = u[c == 1]
    _, lbl = connected_components(coo_matrix((np.ones(len(be)), (be[:, 0], be[:, 1])), shape=(len(Pd), len(Pd))), directed=False)
    loops = {}
    for v in np.unique(be): loops.setdefault(lbl[v], []).append(v)
    loop = np.array(min((l for l in loops.values() if len(l) >= 20), key=lambda l: Pd[l, 1].mean()))
    L = Pd[loop]; cx, cz = L[:, 0].mean(), L[:, 2].mean()
    print(f"  neck edge: {len(loop)} verts, y {L[:, 1].min():.3f}..{L[:, 1].max():.3f}")
    th = np.arctan2(L[:, 2] - cz, L[:, 0] - cx); k = np.argsort(th)
    Po = o['pos'].reshape(-1, 3); Io = o['idx'].reshape(-1, 3)
    yb = np.interp(np.arctan2(Po[:, 2] - cz, Po[:, 0] - cx), th[k], L[k, 1], period=2 * np.pi)
    keep = (Po[:, 1] < yb)[Io].any(1) & (Po[:, 1] < L[:, 1].max() + 0.02)[Io].all(1)
    if not keep.any(): return None, None
    T = Io[keep]  # one uv per triangle: neighbouring source vertices can sit in different uv islands
    # paint it one even skin colour: the donor neck texel (up to 6 cm above the edge) closest to the neck's typical
    # colour; the edge itself is darker (shade of the old collar) and so is the skin under the jaw
    ang = lambda P: np.arctan2(P[:, 2] - cz, P[:, 0] - cx)
    hgt = Pd[:, 1] - np.interp(ang(Pd), th[k], L[k, 1], period=2 * np.pi)
    cand = np.nonzero((hgt > 0.003) & (hgt < 0.06) & (np.hypot(Pd[:, 0] - cx, Pd[:, 2] - cz) < 0.12))[0]
    im = np.array(Image.open(find(texdir(hs), '*_head_color*.tga')).convert('RGB')); H, W = im.shape[:2]
    uv = D['uv'].reshape(-1, 2)[first[cand]]
    col = lab(im[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)])
    best = cand[np.argmin(np.linalg.norm(col - np.median(col, axis=0), axis=1))]
    bu = D['uv'].reshape(-1, 2)[first[best]]; U = np.repeat(bu[None], 3 * len(T), axis=0)
    py, px = int((1 - bu[1]) * H), int(bu[0] * W)
    shade = {'uv': D['uv'].reshape(-1, 2), 'idx': D['idx'].reshape(-1, 3), 'hgt': hgt[weld],
             'clean': np.median(lab(im[max(0, py - 2):py + 3, max(0, px - 2):px + 3]).reshape(-1, 3), axis=0)}
    v = T.ravel()
    return shade, {'mat': 'head', 'pos': Po[v].ravel(), 'nrm': o['nrm'].reshape(-1, 3)[v].ravel(), 'uv': U.ravel().astype(np.float32),
            'si': o['si'].reshape(-1, 4)[v].ravel(), 'sw': o['sw'].reshape(-1, 4)[v].ravel(), 'idx': np.arange(len(v), dtype=np.uint32), 'vc': len(v)}

def mix_raw(A, X):
    bm, ba = rd(X['body']); hs = X.get('head', X['body'])
    hm, ha = rd(hs) if hs != X['body'] else (bm, ba)
    names = [b['n'] for b in bm['bones']]; hn = [b['n'] for b in hm['bones']]
    if sorted(names) != sorted(hn): raise SystemExit(f"{A['id']}: {X['body']} and {hs} have different bones")
    # same-sex Rocketbox people share one bind pose; the face bones follow the head they came with
    bones = [dict(b) for b in bm['bones']]
    for b in bones:
        if FACE.search(b['n']):
            d = hm['bones'][hn.index(b['n'])]; b.update(t=d['t'], q=d['q'], s=d['s'])
    head_bone = lambda m: m['bones'][[b['n'] for b in m['bones']].index('Bip01_Head')]['t']
    off = np.abs(np.array(head_bone(bm)) - np.array(head_bone(hm))).max()
    if off > 1e-4: print(f"  warning: head bones differ by {off:.4f} m")
    remap = np.array([names.index(n) for n in hn], np.uint8)
    parts = [part(bm, ba, 'body')] + [p for p in (part(hm, ha, 'head'), part(hm, ha, 'hair')) if p]
    for p in parts[1:]: p['si'] = remap[p['si']]
    shade = None
    if hs != X['body']:
        shade, n = neck_patch(bm, ba, parts[1], hs)
        if n:
            h = parts[1]; print(f"  neck filled from {X['body']}: {len(n['idx']) // 3} tris")
            parts[1] = {'mat': 'head', **{k: np.concatenate([h[k], n[k]]) for k in ('pos', 'nrm', 'uv', 'si', 'sw')},
                        'idx': np.concatenate([h['idx'], n['idx'] + h['vc']]).astype(np.uint32), 'vc': h['vc'] + n['vc']}
    out = {k: [] for k in ('pos', 'nrm', 'uv', 'si', 'sw', 'idx')}; groups = []; vb = ib = 0
    for p in parts:
        groups.append({'mat': p['mat'], 'start': ib, 'count': len(p['idx']), 'vstart': vb, 'vcount': p['vc']})
        for k in ('pos', 'nrm', 'uv', 'si', 'sw'): out[k].append(p[k])
        out['idx'].append(p['idx'] + vb); vb += p['vc']; ib += len(p['idx'])
    out = {k: np.concatenate(v) for k, v in out.items()}
    P = out['pos'].reshape(-1, 3); U = out['uv'].reshape(-1, 2)
    uvr = [[round(float(x), 3) for x in (*U[g['vstart']:g['vstart'] + g['vcount']].min(0), *U[g['vstart']:g['vstart'] + g['vcount']].max(0))] for g in groups]
    meta = {'id': A['src'], 'file': f"mix:{X['body']}+{hs}", 'bones': bones, 'mats': [g['mat'] for g in groups], 'groups': groups, 'uvr': uvr,
            'verts': vb, 'tris': ib // 3, 'bbox': [P.min(0).tolist(), P.max(0).tolist()], 'bindMaxDiff': 0}
    json.dump(meta, open(f"{RAW}/{A['src']}.json", 'w'))
    for k, t in [('pos.f32', 'pos'), ('nrm.f32', 'nrm'), ('uv.f32', 'uv'), ('si.u8', 'si'), ('sw.f32', 'sw'), ('idx.u32', 'idx')]: out[t].tofile(f"{RAW}/{A['src']}.{k}")
    return hs, vb, ib // 3, shade

def lift_collar_shade(L, sh):
    # the donor head's texture has its old collar's shade painted on the lower neck: lift neck texels darker than the
    # clean neck skin toward it, fully up to 3 cm above the neck edge, fading out by 6.5 cm
    H, W = L.shape[:2]; hm = Image.new('F', (W, H), 1.0); d = ImageDraw.Draw(hm)
    for t in sh['idx']:
        h = sh['hgt'][t]
        if h.min() < 0.07: d.polygon([(sh['uv'][i, 0] * W, (1 - sh['uv'][i, 1]) * H) for i in t], fill=float(h.mean()))
    fade = np.clip((0.065 - np.array(hm)) / 0.035, 0, 1)
    c = sh['clean'].astype(np.float32); w = fade * np.clip((c[0] - L[..., 0] - 1.5) / 6, 0, 1)
    w = ndimage.gaussian_filter(w, 2)[..., None]
    return L + w * (c - L)

def mix_tex(A, X, hs, shade):
    bt, ht = texdir(X['body']), texdir(hs)
    O = f"{DL}/Assets/Avatars/Mixed/{A['src']}/Textures"; os.makedirs(O, exist_ok=True)
    ref_b, ref_h = face_skin(bt), face_skin(ht)
    target = np.array(X['skin'], np.float32) if 'skin' in X else ref_h
    hd = float(X.get('hair', 0))
    # body: its skin from its own face colour to the target
    L = lab(np.array(Image.open(find(bt, '*_body_color*.tga')).convert('RGB')))
    Image.fromarray(rgb(move_skin(L, ref_b, target - ref_b))).save(f'{O}/mix_body_color.tga')
    # head: moved only for a new skin colour; hair and brows darker; irises brown
    hc = find(ht, '*_head_color*.tga')
    if 'skin' in X or hd or X.get('eyes') or shade:
        L = lab(np.array(Image.open(hc).convert('RGB')))
        L2 = move_skin(L, ref_h, target - ref_h) if 'skin' in X else L.copy()
        if shade: L2 = lift_collar_shade(L2, shade)
        if hd:
            near = np.clip(1.4 - np.linalg.norm(L - ref_h, axis=-1) / 18, 0, 1) * skin_mask(L)
            hair = ndimage.gaussian_filter(((L[..., 0] < 52) & (near < 0.3)).astype(np.float32), 1.5)[..., None]
            L2 = L2 * (1 - hair) + L * (1 - hd) * hair
        if X.get('eyes') == 'brown': L2 = brown_eyes(L2)
        Image.fromarray(rgb(L2)).save(f'{O}/mix_head_color.tga')
    else: shutil.copyfile(hc, f'{O}/mix_head_color.tga')
    for kind, src in (('body', bt), ('head', ht)):
        n = find(src, f'*_{kind}_normal*.tga')
        if n: shutil.copyfile(n, f'{O}/mix_{kind}_normal.tga')
    op = find(ht, '*_opacity_color.tga')
    if op:
        im = np.array(Image.open(op).convert('RGBA'))
        if hd:
            L = lab(im[..., :3]); L[..., 0] *= 1 - hd; L[..., 1:] *= 1 - hd; im = np.dstack([rgb(L), im[..., 3]])
        Image.fromarray(im, 'RGBA').save(f'{O}/mix_opacity_color.tga')
    return ref_b, ref_h, target

r1 = lambda v: [round(float(x), 1) for x in v]
for A in spec['avatars']:
    X = A.get('mix')
    if not X: continue
    hs, v, t, shade = mix_raw(A, X)
    rb, rh, tg = mix_tex(A, X, hs, shade)
    print(A['id'], A['src'], f"body {X['body']} head {hs}: {v} verts {t} tris; face skin {r1(rh)} -> {r1(tg)}, body skin from {r1(rb)}", flush=True)
