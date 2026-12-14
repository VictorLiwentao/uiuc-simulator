# textures.py <spec.json> <rawDir> <dlRoot> <outDir> : per avatar
#   <id>_c.webp  crowd atlas 768x512 (body 512 | head 256 over hair 256), alpha = hair coverage
#   <id>_s.webp  the same at 384x256 (Low quality)
#   <id>_b.webp <id>_h.webp <id>_r.webp  body / head / hair at 1024 (hair with alpha)
#   <id>_bn.webp <id>_hn.webp  body / head normal maps at 512
import sys, json, os, glob, array
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import backs   # (the shade of long hair taken out of some backs: backs.py)
import jersey  # (brand text off some clothes: jersey.py; its face, Bebas Neue, in $JERSEY_FONT)
spec, RAW, DL, OUT = sys.argv[1:5]
spec = json.load(open(spec))
os.makedirs(OUT, exist_ok=True)

def uvmask(meta, U, I, mat, size):
    m = Image.new('L', (size, size), 0); d = ImageDraw.Draw(m)
    for g in meta['groups']:
        if g['mat'] != mat: continue
        for t in range(g['start'], g['start'] + g['count'], 3):
            pts = [(U[I[t + k] * 2] * size, (1 - U[I[t + k] * 2 + 1]) * size) for k in range(3)]
            d.polygon(pts, fill=255, outline=255)
    a = np.array(m) > 0
    return ndimage.binary_dilation(a, iterations=3)

def bleed(rgb, mask):
    # fill everything outside mask with the nearest inside colour
    if mask.all() or not mask.any(): return rgb
    idx = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]

def find(folder, pat):
    f = glob.glob(os.path.join(folder, pat)); return f[0] if f else None

def job(A):
    src = A['src']; meta = json.load(open(f'{RAW}/{src}.json'))
    U = np.fromfile(f'{RAW}/{src}.uv.f32', dtype=np.float32); I = np.fromfile(f'{RAW}/{src}.idx.u32', dtype=np.uint32)
    tex = glob.glob(f'{DL}/Assets/Avatars/*/{src}/Textures')[0]
    out = {}
    for kind, pat in [('body', '*_body_color.tga'), ('head', '*_head_color.tga')]:
        im = np.array(Image.open(find(tex, pat)).convert('RGB'))
        mk = uvmask(meta, U, I, kind, im.shape[0])
        out[kind] = Image.fromarray(bleed(im, mk))
        npath = find(tex, pat.replace('color', 'normal'))
        if npath:
            nm = np.array(Image.open(npath).convert('RGB')); out[kind + 'N'] = Image.fromarray(bleed(nm, mk))
    hp = find(tex, '*_opacity_color.tga')
    if hp and any(g['mat'] == 'hair' for g in meta['groups']):
        im = np.array(Image.open(hp).convert('RGBA')); a = im[:, :, 3]
        rgb = bleed(im[:, :, :3], a >= 128)
        out['hair'] = Image.fromarray(np.dstack([rgb, a]))
    else:
        out['hair'] = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    i = A['id']
    if i in backs.BACKS:
        P = np.fromfile(f'{RAW}/{src}.pos.f32', dtype=np.float32).reshape(-1, 3); N = np.fromfile(f'{RAW}/{src}.nrm.f32', dtype=np.float32).reshape(-1, 3)
        g = next(g for g in meta['groups'] if g['mat'] == 'body')
        out['body'] = backs.clean(out['body'], P, N, U.reshape(-1, 2), I[g['start']:g['start'] + g['count']], backs.BACKS[i])
    if i in jersey.EDITS:
        if not os.environ.get('JERSEY_FONT'): raise SystemExit(f'{i}: set JERSEY_FONT to BebasNeue-Regular.ttf (README)')
        from PIL import ImageFont
        b = np.array(out['body'].resize((1024, 1024), Image.LANCZOS))
        out['body'] = Image.fromarray(jersey.edit(b, jersey.EDITS[i], ImageFont.truetype(os.environ['JERSEY_FONT'], 400))[0])
    out['body'].resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/{i}_b.webp', quality=82, method=6)
    out['head'].resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/{i}_h.webp', quality=84, method=6)
    out['hair'].resize((768, 768), Image.LANCZOS).save(f'{OUT}/{i}_r.webp', quality=80, method=6)
    if 'bodyN' in out: out['bodyN'].resize((512, 512), Image.LANCZOS).save(f'{OUT}/{i}_bn.webp', quality=90, method=6)
    if 'headN' in out: out['headN'].resize((512, 512), Image.LANCZOS).save(f'{OUT}/{i}_hn.webp', quality=90, method=6)
    for tag, W in (('c', 512), ('s', 256)):
        at = Image.new('RGBA', (W + W // 2, W), (0, 0, 0, 255))
        at.paste(out['body'].resize((W, W), Image.LANCZOS).convert('RGBA'), (0, 0))
        at.paste(out['head'].resize((W // 2, W // 2), Image.LANCZOS).convert('RGBA'), (W, 0))
        at.paste(out['hair'].resize((W // 2, W // 2), Image.LANCZOS), (W, W // 2))
        at.save(f'{OUT}/{i}_{tag}.webp', quality=86, method=6)
    return i, sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/{i}_*.webp'))

if __name__ == '__main__':
    only = sys.argv[5].split(',') if len(sys.argv) > 5 else None
    av = [A for A in spec['avatars'] if not only or A['id'] in only]
    with Pool(8) as p:
        for i, sz in p.imap_unordered(job, av): print(i, round(sz / 1024), 'KB', flush=True)
