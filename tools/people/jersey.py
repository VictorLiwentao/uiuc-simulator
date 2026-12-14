# python3 -I tools/people/jersey.py <inDir> <outDir> <BebasNeue-Regular.ttf> [ids] : brand text off people's clothes,
# straight on the game's textures (<inDir>/<id>_b.webp, _c.webp, _s.webp; data/people), no Rocketbox downloads needed.
# m22's soccer kit came with the avatar maker's name on its back over the number, on the chest, a shorts leg and a side,
# and a sponsor's logo and a club crest on its front. The name on the back becomes ILLINI (set in Bebas Neue, an OFL
# condensed face like the old lettering: github.com/google/fonts, ofl/bebasneue), the rest gives way to plain kit.
#   copy   boxes (x0, y0, x1, y1 in texels of the 1024 body texture) filled from the same columns dy rows away: the kit's
#          stripes and plain cloth run up and down there, so they carry on through; the seams are feathered
#   name   a box with light letters on dark cloth: they are taken out (the cloth round them, spread in) and the text set
#          in their place, as tall as they were, on their centre, turned as they were (rot), in their ink and shading
# The crowd's atlases (_c, _s: the body is their left square, textures.py) take the new body where it changed.
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

EDITS = {
    'm22': {
        'copy': [((428, 572, 597, 695), 125),    # front: the sponsor panel, the crest and the name above it
                 ((829, 182, 873, 199), -14, 2),  # a shorts leg: the name, just over its orange hem
                 ((287, 434, 301, 477), -40)],    # a side: the name, upright
        'name': [{'box': (444, 368, 583, 418), 'text': 'ILLINI', 'rot': 180}],   # the back, over the 10
    },
}

def lin(c): c = np.asarray(c, np.float32) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c):
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)
Y = lambda c: c @ np.array([0.2126, 0.7152, 0.0722], np.float32)

def spread(img, known, sigma):
    # normalised convolution: what is known, blurred into what isn't
    w = ndimage.gaussian_filter(known.astype(np.float32), sigma)
    out = np.stack([ndimage.gaussian_filter(img[..., k] * known, sigma) for k in range(3)], -1)
    return out / np.maximum(w, 1e-6)[..., None]

def copy(L, box, dy, feather=4):
    x0, y0, x1, y1 = box
    src = L[y0 + dy:y1 + dy, x0:x1]
    h, w = y1 - y0, x1 - x0
    # weight 1 inside, down to 0 over `feather` texels at the box's edges
    ry = np.minimum(np.arange(h) + 1, h - np.arange(h)) / feather
    rx = np.minimum(np.arange(w) + 1, w - np.arange(w)) / feather
    a = np.clip(np.minimum(ry[:, None], rx[None, :]), 0, 1)[..., None]
    L[y0:y1, x0:x1] = L[y0:y1, x0:x1] * (1 - a) + src * a

def name(L, e, font):
    x0, y0, x1, y1 = e['box']; P = L[y0:y1, x0:x1]
    lum = Y(P)
    grey = (P.max(-1) - P.min(-1)) < 0.35 * P.max(-1)
    ink = (lum > lin(70)) & grey             # the old letters (light grey on dark; not the kit's orange trim)
    lab, n = ndimage.label(ink)              # (not what reaches in over the box's edge: the number above)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    ink &= ~np.isin(lab, list(edge))
    # how tall they stand (the full-height strokes) and the curve their middles follow, column by column
    cols = [x for x in range(ink.shape[1]) if ink[:, x].any()]
    ext = {x: np.where(ink[:, x])[0] for x in cols}
    tall = max(r[-1] - r[0] + 1 for r in ext.values())
    full = [x for x in cols if ext[x][-1] - ext[x][0] + 1 >= 0.8 * tall]
    H = float(np.median([ext[x][-1] - ext[x][0] + 1 for x in full]))
    q = np.polyfit(full, [(ext[x][0] + ext[x][-1]) / 2 for x in full], 2)
    cx = (cols[0] + cols[-1]) / 2; cy = np.polyval(q, cx)
    hole = ndimage.binary_dilation(ink, iterations=2)
    cloth = spread(P, ~hole, 3.0)
    core = ndimage.binary_erosion((lum > lin(150)) & grey & ndimage.binary_dilation(ink, iterations=1), iterations=1)
    inkc = spread(P, core, 5.0)              # the ink with its folds, carried over the old letters' area
    # the new text, four times over, as tall as the old letters, on their middle, turned as they were, then bent
    # along their curve (each column moved up or down as theirs was)
    S = 4
    probe = font.getbbox('I'); scale = H * S / (probe[3] - probe[1])
    f = ImageFont.truetype(font.path, max(8, int(round(font.size * scale))))
    bb = f.getbbox(e['text'])
    cv = Image.new('L', (P.shape[1] * S, P.shape[0] * S), 0)
    ImageDraw.Draw(cv).text((cx * S - (bb[0] + bb[2]) / 2, cy * S - (bb[1] + bb[3]) / 2), e['text'], font=f, fill=255)
    if e.get('rot'): cv = cv.rotate(e['rot'], center=(cx * S, cy * S), resample=Image.BICUBIC)
    A = np.asarray(cv, np.float32)
    yy, xx = np.mgrid[0:A.shape[0], 0:A.shape[1]].astype(np.float32)
    A = ndimage.map_coordinates(A, [yy - (np.polyval(q, (xx + 0.5) / S - 0.5) - cy) * S, xx], order=1)
    a = np.asarray(Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).resize((P.shape[1], P.shape[0]), Image.BOX), np.float32)[..., None] / 255
    base = np.where(hole[..., None], cloth, P)
    L[y0:y1, x0:x1] = base * (1 - a) + inkc * a
    return round(H, 1)

def edit(b, E, font):
    L = lin(b)
    for c in E.get('copy', []): copy(L, *c)
    hs = [name(L, e, font) for e in E.get('name', [])]
    return srgb(L), hs

if __name__ == '__main__':
    IN, OUT, FONT = sys.argv[1:4]
    ids = sys.argv[4].split(',') if len(sys.argv) > 4 else list(EDITS)
    os.makedirs(OUT, exist_ok=True)
    font = ImageFont.truetype(FONT, 400)
    for id in ids:
        E = EDITS[id]
        b0 = np.array(Image.open(f'{IN}/{id}_b.webp').convert('RGB'))
        b1, hs = edit(b0, E, font)
        Image.fromarray(b1).save(f'{OUT}/{id}_b.webp', quality=82, method=6)
        # where the body changed (a little round it), for the atlases
        ch = ndimage.binary_dilation(np.abs(b1.astype(np.int16) - b0).max(-1) > 2, iterations=4).astype(np.float32)
        for tag in ('c', 's'):
            at = np.array(Image.open(f'{IN}/{id}_{tag}.webp').convert('RGBA')); W = at.shape[0]
            nb = lin(np.array(Image.fromarray(b1).resize((W, W), Image.LANCZOS)))
            m = np.asarray(Image.fromarray((ch * 255).astype(np.uint8)).resize((W, W), Image.BOX), np.float32)[..., None] / 255
            at[:, :W, :3] = srgb(lin(at[:, :W, :3]) * (1 - m) + nb * m)
            Image.fromarray(at).save(f'{OUT}/{id}_{tag}.webp', quality=86, method=6)
        print(id, 'name height', hs, 'texels changed', int((ch > 0).sum()))
