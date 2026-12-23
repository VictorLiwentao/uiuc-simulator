"""Pack the rich street's surfaces and shop interiors (src/block-tex.js) into data/block.

    python3 -I tools/pack_block.py <extracted-dir>

<extracted-dir> holds ambientCG 1K-JPG sets (one folder per asset), Poly Haven brick_wall_001/{diff,nor_gl,rough}.jpg and
Poly Haven interiors as h_<name>.jpg (the tone-mapped 2:1 panoramas). Everything is CC0. For each surface: <key>_c.jpg
(colour with a little ambient occlusion) and <key>_n.jpg (R, G = OpenGL normal; B = roughness), 1024 square; for each
room r_<name>.jpg, 2048 x 1024. manifest.json has the order, metres per tile and mean colours.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
SURF = [('brickred', 'Bricks101', 1.22, .6), ('brickold', 'brick_wall_001', 1.9, 0), ('asphalt', 'Asphalt015', 1.6, 0),
        ('cracks', 'Asphalt027C', 4.2, .5), ('concrete', 'Concrete016', 2.6, 0), ('pavers', 'PavingStones129', 1.25, .6)]
# order matters: src/block-rooms.js ROOMS
ROOMS = ['comfy_cafe', 'billiard_hall', 'wooden_lounge', 'warm_bar', 'decor_shop', 'warm_restaurant', 'warm_reception_dinner', 'provence_studio', 'small_workshop', 'entrance_hall', 'lythwood_lounge', 'hotel_room', 'small_empty_house']
# names, logos, slogans and cartoon characters in those photographs, smudged past reading (x0, y0, x1, y1 at 2048 x 1024).
# Look at every new room at full size before adding it: no brands in the game.
SMUDGE = {
    'warm_bar': [(1222, 576, 1384, 612), (1620, 560, 1738, 598), (1496, 468, 1540, 512)],
    'decor_shop': [(872, 520, 964, 578), (1128, 648, 1174, 702)],
    'wooden_lounge': [(1396, 422, 1462, 452), (1768, 560, 1826, 616)],
}
WB = {'lythwood_lounge': .5, 'small_empty_house': .5, 'entrance_hall': .5, 'warm_bar': .3, 'warm_restaurant': .3, 'warm_reception_dinner': .3}; SAT = {'warm_bar': .55, 'warm_reception_dinner': .7, 'lythwood_lounge': .75}
src, out = sys.argv[1], 'data/block'; os.makedirs(out, exist_ok=True)
def load(a, suf, alt):
    for f in (f'{src}/{a}/{a}_1K-JPG_{suf}.jpg', f'{src}/{a}/{alt}.jpg'):
        if os.path.exists(f): return Image.open(f)
    return None
man = {'size': 1024, 'layers': [], 'rooms': []}
for key, a, m, k in SURF:
    c = np.asarray(load(a, 'Color', 'diff').convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
    ao = load(a, 'AmbientOcclusion', 'ao')
    if ao and k: c *= (1 - k + k * np.asarray(ao.convert('L').resize((1024, 1024))).astype(float) / 255)[..., None]
    lin = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
    Image.fromarray((c * 255).clip(0, 255).astype('uint8')).save(f'{out}/{key}_c.jpg', quality=84)
    n = np.asarray(load(a, 'NormalGL', 'nor_gl').convert('RGB').resize((1024, 1024), Image.LANCZOS)).copy()
    n[..., 2] = np.asarray(load(a, 'Roughness', 'rough').convert('L').resize((1024, 1024)))
    Image.fromarray(n).save(f'{out}/{key}_n.jpg', quality=84)
    man['layers'].append({'key': key, 'asset': a, 'metres': m, 'mean': [round(float(v), 4) for v in lin]})
for r in ROOMS:
    im = Image.open(f'{src}/h_{r}.jpg').convert('RGB').resize((2048, 1024), Image.LANCZOS)
    for x0, y0, x1, y1 in SMUDGE.get(r, []):
        P = 24; big = im.crop((x0 - P, y0 - P, x1 + P, y1 + P)); q = big.filter(ImageFilter.GaussianBlur(13)); w = Image.new('L', big.size, 0); w.paste(255, (P // 2, P // 2, big.width - P // 2, big.height - P // 2)); big.paste(q, (0, 0), w.filter(ImageFilter.GaussianBlur(5))); im.paste(big, (x0 - P, y0 - P))
    # every room at one exposure: lamplight's yellow taken back a little, the same mean brightness, white-hot spots rolled off
    a = np.asarray(im).astype(float) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); m = np.minimum(a, .5).reshape(-1, 3).mean(0)
    l = a @ [.2126, .7152, .0722]; k = SAT.get(r, .9); a = a * k + l[..., None] * (1 - k); m = np.minimum(a, .5).reshape(-1, 3).mean(0)
    a *= (m.mean() / m) ** WB.get(r, .15); a *= min(1.35, .15 / np.minimum(a, .5).mean()); y = a.max(-1, keepdims=True)
    a *= np.where(y > .45, .45 + .35 * (1 - np.exp(-(y - .45) / .35)), y) / np.maximum(y, 1e-6); im = Image.fromarray((np.where(a <= .0031308, a * 12.92, 1.055 * a.clip(1e-6) ** (1 / 2.4) - .055) * 255).clip(0, 255).astype('uint8'))
    im.save(f'{out}/r_{r}.jpg', quality=78); man['rooms'].append(r)
json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)
open(f'{out}/CREDITS.txt', 'w').write('Surfaces: ambientCG.com (' + ', '.join(a for _, a, _, _ in SURF if a != 'brick_wall_001') + ') and Poly Haven (brick_wall_001).\nShop interiors: Poly Haven (' + ', '.join(ROOMS) + ').\nAll Creative Commons CC0 1.0 Universal.\n')
