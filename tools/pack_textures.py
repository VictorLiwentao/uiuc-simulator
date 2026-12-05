"""Pack ambientCG CC0 material sets (1K-JPG zips, extracted one folder per asset) into the game's texture layers.

    python3 -I tools/pack_textures.py <extracted-dir> [size] [interior]

With "interior" it packs INTERIOR into data/itex instead (floors, ceilings and furniture for src/interiors, loaded the
first time the player goes indoors).

For each layer in LAYERS writes data/tex/<key>_c.jpg (colour, sRGB, with a little of the ambient occlusion baked in)
and data/tex/<key>_n.jpg (R, G = OpenGL normal x, y; B = roughness), all square at `size` (default 512). Sets that
are 2:1 are stacked to a square first so the pattern keeps its proportions. Also writes data/tex/manifest.json
(layer order, metres per tile, mean colour) that src/textures.js reads.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

# key, ambientCG asset, metres covered by one tile (horizontal), AO strength baked into colour
LAYERS = [
    ('brick',     'Bricks059',        1.05, 0.55),   # red-brown campus brick, light mortar
    ('brick2',    'Bricks085',        1.6,  0.5),    # darker, rougher red brick
    ('ashlar',    'Bricks066',        3.6,  0.45),   # dressed stone blocks (limestone, tinted)
    ('tanbrick',  'Bricks103',        1.05, 0.5),    # tan / buff brick
    ('concrete',  'Concrete034',      2.5,  0.3),    # smooth cast concrete / render
    ('asphalt',   'Asphalt031',       3.0,  0.4),    # road asphalt
    ('grass',     'Grass004',         1.6,  0.5),    # mown lawn seen from above
    ('ground',    'Ground037',        2.5,  0.4),    # patchy grass and soil
    ('bark',      'Bark014',          0.9,  0.6),    # tree bark
    ('slate',     'RoofingTiles013A', 2.0,  0.5),    # slate roof
]

# indoors: floors, ceilings, walls and upholstery (key, asset, metres per tile, AO strength)
INTERIOR = [
    ('woodfloor', 'WoodFloor051',      1.6,  0.5),    # oak strip flooring
    ('carpet',    'Carpet016',         1.2,  0.3),    # office loop carpet (tinted by the material colour)
    ('terrazzo',  'Terrazzo005',       1.5,  0.3),    # fine grey institutional terrazzo
    ('terrazzo2', 'Terrazzo013',       1.2,  0.3),    # big-chip cafe terrazzo
    ('checker',   'Tiles074',          1.2,  0.4),    # black and tan checkerboard
    ('tile',      'Tiles107',          1.2,  0.4),    # white square tiles, grey grout
    ('marble',    'Marble012',         2.0,  0.2),    # grey veined marble
    ('ceiling',   'OfficeCeiling001',  2.4,  0.5),    # acoustic ceiling tiles in a grid
    ('plaster',   'PaintedPlaster017', 2.5,  0.2),    # painted plaster wall
    ('fabric',    'Fabric030',         0.6,  0.3),    # upholstery
    ('wood',      'Wood049',           1.0,  0.3),    # furniture wood
    ('leather',   'Leather026',        0.5,  0.3),    # leather
]


def find(d, suffix):
    for f in os.listdir(d):
        if f.endswith(suffix):
            return os.path.join(d, f)
    return None


def square(im):
    w, h = im.size
    if w == h:
        return im
    if w == 2 * h:
        out = Image.new(im.mode, (w, w))
        out.paste(im, (0, 0)); out.paste(im, (0, h))
        return out
    return im.resize((max(w, h), max(w, h)), Image.LANCZOS)


def main():
    src = sys.argv[1]
    size = int(sys.argv[2]) if len(sys.argv) > 2 else 512
    indoor = len(sys.argv) > 3 and sys.argv[3] == 'interior'
    layers = INTERIOR if indoor else LAYERS
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, 'data', 'itex' if indoor else 'tex')
    os.makedirs(out, exist_ok=True)
    man = {'size': size, 'layers': []}
    for key, asset, metres, ao_k in layers:
        d = os.path.join(src, asset)
        col = square(Image.open(find(d, '_Color.jpg')).convert('RGB'))
        aop = find(d, '_AmbientOcclusion.jpg')
        if aop:   # darken cavities a little (mortar joints, cracks): flat game lighting has no occlusion of its own
            ao = np.asarray(square(Image.open(aop).convert('L')).resize(col.size), 'float32') / 255.0
            ao = 1.0 - (1.0 - ao) * ao_k
            col = Image.fromarray(np.uint8(np.clip(np.asarray(col, 'float32') * ao[..., None], 0, 255)))
        col = col.resize((size, size), Image.LANCZOS)
        nrm = square(Image.open(find(d, '_NormalGL.jpg')).convert('RGB')).resize((size, size), Image.LANCZOS)
        rough = square(Image.open(find(d, '_Roughness.jpg')).convert('L')).resize((size, size), Image.LANCZOS)
        nr, ng, _ = nrm.split()
        packed = Image.merge('RGB', (nr, ng, rough))
        col.save(os.path.join(out, f'{key}_c.jpg'), quality=86, optimize=True, progressive=True)
        packed.save(os.path.join(out, f'{key}_n.jpg'), quality=90, optimize=True)
        mean = col.resize((1, 1), Image.BOX).getpixel((0, 0))
        man['layers'].append({'key': key, 'asset': asset, 'metres': metres, 'mean': list(mean)})
        print(key, asset, mean)
    with open(os.path.join(out, 'manifest.json'), 'w') as f:
        json.dump(man, f, indent=1)
    with open(os.path.join(out, 'CREDITS.txt'), 'w') as f:
        f.write('Material textures from ambientCG.com, licensed under the Creative Commons CC0 1.0 Universal License.\n')
        f.write('Assets: ' + ', '.join(a for _, a, _, _ in layers) + '\n')


if __name__ == '__main__':
    main()
