# python3 -I tools/people/backs.py <meshDir> <inDir> <outDir> [id,id,...] : takes the shade of long hair out of the backs
# of the clothes of the people in BACKS. Rocketbox painted that shade into their body textures (a dark patch on the upper
# back, under and round where the hair hung): in the game the hair casts its own shadow, and other faces wear these
# clothes (avatars.js, a face on other clothes), so on a short-haired face it showed as a dark smudge below the neck.
#   meshDir  each person's mesh in its bind pose (node tools/people/unpack.mjs <meshDir> <ids>: from data/people/<id>.bin)
#   inDir    their textures (data/people); outDir gets <id>_b.webp, <id>_c.webp and <id>_s.webp, the body part changed
# textures.py does the same at full size while rebuilding (clean(), with the mesh it has), so a rebuild keeps it.
#
# How: each texel of the body texture gets its place on the bind-pose body from the mesh's triangles drawn in uv space
# (as merch.py). In a box on the back (BACKS: where the hair lay), per material (skin, or cloth: told apart by hue and
# saturation, which the shade hardly moves), the texture's brightness is split into a smooth part (a blur of its log) and
# its detail. The smooth part inside the box is filled in again from its edges, a membrane (Laplace) fill, and each
# texel is brightened by what that fill has over it (never darkened), so folds, weave and seams stay as they were.
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

# where each one's hair lay, in the shared women's bind pose (metres; x across, y up, z forward; the neck bone is at
# y 1.454, z -0.072): |x| up to x, y in y, on the back (normals facing back)
BACKS = {
    'f03': {'x': 0.15, 'y': (1.305, 1.80)},   # skin between the straps of her purple top: a dark V under the hair
    'f15': {'x': 0.19, 'y': (1.17, 1.80)},   # the blue blouse, under the collar: a round dark patch
    'f22': {'x': 0.12, 'y': (1.29, 1.80)},   # the grey tank top below its neckline: a smudge under the ponytail
}
MAXGAIN = 6.0
SM, CLOSE = float(os.environ.get('BACKS_SM', 1)), int(os.environ.get('BACKS_CLOSE', 5))   # back-view cells (3 mm)
TILT = float(os.environ.get('BACKS_TILT', 40))   # degrees the view looks down


def lin(rgb8):
    c = np.asarray(rgb8, np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)


def lab(c):
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]], np.float32)
    t = (c @ M.T) / np.array([0.95047, 1.0, 1.08883], np.float32)
    f = np.where(t > (6 / 29) ** 3, np.cbrt(t), t / (3 * (6 / 29) ** 2) + 4 / 29)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def raster(P, N, U, I, S):
    # each texel: the bind-pose position and normal of the body there (nan off the body)
    px = np.stack([U[:, 0] * S, (1 - U[:, 1]) * S], -1)
    pos = np.full((S, S, 3), np.nan, np.float32); nrm = np.zeros((S, S, 3), np.float32)
    for (i0, i1, i2) in I.reshape(-1, 3).astype(np.int64):
        p0, p1, p2 = px[i0], px[i1], px[i2]
        d = (p1[1] - p2[1]) * (p0[0] - p2[0]) + (p2[0] - p1[0]) * (p0[1] - p2[1])
        if abs(d) < 1e-12: continue
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(p0, p1), p2)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(p0, p1), p2)).astype(int) + 1, S)
        if x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1] + 0.5
        w0 = ((p1[1] - p2[1]) * (xx - p2[0]) + (p2[0] - p1[0]) * (yy - p2[1])) / d
        w1 = ((p2[1] - p0[1]) * (xx - p2[0]) + (p0[0] - p2[0]) * (yy - p2[1])) / d
        w2 = 1 - w0 - w1
        ins = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not ins.any(): continue
        p = w0[..., None] * P[i0] + w1[..., None] * P[i1] + w2[..., None] * P[i2]
        # (a texel two triangles share, as where an inside face reuses the outside's uvs: the one furthest back)
        pz = pos[y0:y1, x0:x1, 2]; ins &= ~(p[..., 2] >= pz)
        pos[y0:y1, x0:x1][ins] = p[ins]
        nrm[y0:y1, x0:x1][ins] = (w0[..., None] * N[i0] + w1[..., None] * N[i1] + w2[..., None] * N[i2])[ins]
    return pos, nrm


def membrane(V, zone, dom):
    # V inside zone filled from its neighbours in dom outside it (Laplace; edges of dom: nothing flows out). A piece of
    # zone that touches nothing outside it (a uv island all inside the box) has nothing to fill from: it stays as it is.
    cross = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
    lab_, k = ndimage.label(zone, cross)
    touch = np.unique(lab_[ndimage.binary_dilation(dom & ~zone, cross) & zone])
    zone = np.isin(lab_, touch[touch > 0])
    if not zone.any(): return V.copy(), zone
    S = V.shape; ids = -np.ones(S, np.int64); ys, xs = np.nonzero(zone); n = len(ys); ids[ys, xs] = np.arange(n)
    rows, cols, vals, b = [], [], [], np.zeros(n)
    diag = np.zeros(n)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qy, qx = ys + dy, xs + dx
        ok = (qy >= 0) & (qy < S[0]) & (qx >= 0) & (qx < S[1])
        qy, qx, k = qy[ok], qx[ok], np.nonzero(ok)[0]
        nb = dom[qy, qx]; qy, qx, k = qy[nb], qx[nb], k[nb]
        diag[k] += 1
        inner = zone[qy, qx]
        rows.append(k[inner]); cols.append(ids[qy[inner], qx[inner]]); vals.append(-np.ones(inner.sum()))
        np.add.at(b, k[~inner], V[qy[~inner], qx[~inner]])
    lone = diag == 0; diag[lone] = 1
    A = sparse.csr_matrix((np.concatenate(vals + [diag]), (np.concatenate(rows + [np.arange(n)]), np.concatenate(cols + [np.arange(n)]))), shape=(n, n))
    out = V.copy(); out[ys, xs] = spsolve(A, b); return out, zone


def blur_in(V, m, s):
    # normalised Gaussian blur of V over mask m
    w = ndimage.gaussian_filter(m.astype(np.float32), s)
    return ndimage.gaussian_filter(np.where(m, V, 0).astype(np.float32), s) / np.maximum(w, 1e-6)


def gain(rgb8, pos, nrm, box):
    # how much to brighten each texel (1 off the box). Worked out on a view of the body from behind and above (TILT
    # down; a grid of 3 mm cells), so the back and the tops of the shoulders are one surface, where the shade is one
    # smooth patch with clean cloth round it: in uv space they are cut into islands whose neighbours are not the body's.
    S = rgb8.shape[0]; k = S / 1024
    c = lin(rgb8); Y = c @ np.array([0.2126, 0.7152, 0.0722], np.float32); L = lab(c)
    cov = ~np.isnan(pos[..., 0]); x, y, z = (np.nan_to_num(pos[..., i]) for i in range(3))
    # materials: skin (warm hue, saturated for its lightness: the shade dims it but keeps both) or cloth
    hue = np.degrees(np.arctan2(L[..., 2], L[..., 1])); sat = np.hypot(L[..., 1], L[..., 2]) / np.maximum(L[..., 0], 1)
    skin = ndimage.median_filter((hue > 10) & (hue < 85) & (sat > 0.15), size=max(3, int(5 * k) | 1))
    sa, ca = np.sin(np.radians(TILT)), np.cos(np.radians(TILT))
    t = ca * y + sa * z; depth = ca * z - sa * y                      # up the view; into it
    facing = sa * nrm[..., 1] - ca * nrm[..., 2]
    R = 0.003; X0, T1 = -0.3, 1.5; W, H = int(0.6 / R), int(0.75 / R)
    gx = (x - X0) / R; gy = (T1 - t) / R
    ci = np.clip(gy.astype(int), 0, H - 1) * W + np.clip(gx.astype(int), 0, W - 1)
    # what the view sees: in each cell the nearest surface (within 1.5 cm), facing it
    see = cov & (facing > 0.1)
    near = np.full(W * H, np.inf); np.minimum.at(near, ci[see], depth[see])
    front = depth - near[ci]
    w = np.clip(facing / 0.3, 0, 1) * np.clip((0.025 - front) / 0.01, 0, 1)
    see &= front < 0.015
    # the box, on the body: cells whose texels are mostly in it
    inb = see & (np.abs(x) < box['x']) & (y > box['y'][0]) & (y < box['y'][1])
    nb = np.bincount(ci[see], minlength=W * H); ib = np.bincount(ci[inb], minlength=W * H)
    box_ = (ib > nb / 2).reshape(H, W)
    # each colour channel's own lift (a shade painted on skin is warmer and deeper than the skin, so lifting only its
    # brightness turns it orange): the brightness's, with the channels' differences from it, a little
    lc = np.log(c + 2e-3); lg = np.log(Y + 2e-3); G = np.ones((S, S, 3), np.float32)
    for m in (skin, ~skin):
        sel = see & m
        n = np.bincount(ci[sel], minlength=W * H).reshape(H, W)
        if n.sum() < 50: continue
        have = n > 0
        idx = ndimage.distance_transform_edt(~have, return_distances=False, return_indices=True)
        def lift(V):
            mean = np.bincount(ci[sel], V[sel], minlength=W * H).reshape(H, W) / np.maximum(n, 1)
            # the light the cloth gets, without its own small dark marks (stitching, darts, thin folds: a grey closing
            # takes out what is narrower than CLOSE cells, but keeps the edge of a wide patch where it is), lightly blurred
            sm = blur_in(ndimage.grey_closing(mean[idx[0], idx[1]], size=(CLOSE, CLOSE)), have, SM)
            fill, done = membrane(sm, box_ & have, have)
            return np.where(done, fill - sm, 0).astype(np.float32)
        dY = np.clip(lift(lg), 0, np.log(MAXGAIN))
        for ch in range(3):
            d = dY + np.clip(lift(lc[..., ch]) - dY, -0.3, 0.3) * np.clip(dY / 0.15, 0, 1)
            d = d[idx[0], idx[1]]                                     # (out to the cells round it, for edge texels)
            dt = ndimage.map_coordinates(d, [gy - 0.5, gx - 0.5], order=1, mode='nearest')
            G[..., ch] = np.where(cov & m, np.exp(dt * w), G[..., ch])
    return np.where(cov[..., None], G, 1.0)


def spread(G, cov, r):
    # the gain carried r texels out past the edges of the uv islands (their padding, which mipmaps and filtering read)
    idx = ndimage.distance_transform_edt(~cov, return_distances=False, return_indices=True)
    d = ndimage.distance_transform_edt(~cov)
    return np.where((d <= r)[..., None], G[idx[0], idx[1]], 1.0)


def apply(rgb8, G):
    return srgb(lin(rgb8) * G)


def clean(img, P, N, U, I, box):
    # textures.py: the body texture (PIL, RGB) with the shade taken out
    a = np.array(img.convert('RGB')); pos, nrm = raster(P, N, U, I, a.shape[0])
    return Image.fromarray(apply(a, spread(gain(a, pos, nrm, box), ~np.isnan(pos[..., 0]), 8)))


def mesh(md, id):
    m = json.load(open(f'{md}/{id}.json'))
    P = np.fromfile(f'{md}/{id}.pos.f32', np.float32).reshape(-1, 3); N = np.fromfile(f'{md}/{id}.nrm.f32', np.float32).reshape(-1, 3)
    U = np.fromfile(f'{md}/{id}.uv.f32', np.float32).reshape(-1, 2); I = np.fromfile(f'{md}/{id}.idx.u32', np.uint32)
    g = next(g for g in m['groups'] if g['mat'] == 'body')
    return P, N, U, I[g['start']:g['start'] + g['count']]


def resize_gain(G, W):
    # (an area average: the atlas's texel is the average of the full texture's under it)
    return np.stack([np.array(Image.fromarray(G[..., ch].astype(np.float32), 'F').resize((W, W), Image.BOX)) for ch in range(3)], -1)


if __name__ == '__main__':
    MD, IN, OUT = sys.argv[1:4]
    ids = sys.argv[4].split(',') if len(sys.argv) > 4 else list(BACKS)
    os.makedirs(OUT, exist_ok=True)
    for id in ids:
        P, N, U, I = mesh(MD, id)
        b = np.array(Image.open(f'{IN}/{id}_b.webp').convert('RGB')); S = b.shape[0]
        pos, nrm = raster(P, N, U, I, S); G = spread(gain(b, pos, nrm, BACKS[id]), ~np.isnan(pos[..., 0]), 8)
        Image.fromarray(apply(b, G)).save(f'{OUT}/{id}_b.webp', quality=82, method=6)
        # the crowd's atlases: the body is their left square (textures.py)
        for tag in ('c', 's'):
            at = np.array(Image.open(f'{IN}/{id}_{tag}.webp').convert('RGBA')); W = at.shape[0]
            at[:, :W, :3] = apply(at[:, :W, :3], resize_gain(G, W))
            Image.fromarray(at).save(f'{OUT}/{id}_{tag}.webp', quality=86, method=6)
        if os.environ.get('BACKS_DEBUG'):
            Image.fromarray(np.clip((G - 1) / (MAXGAIN - 1) * 255, 0, 255).astype(np.uint8)).save(f'{OUT}/{id}_gain.png')
        print(id, 'texels brightened', int((G.mean(-1) > 1.02).sum()), 'max gain', round(float(G.max()), 2))
