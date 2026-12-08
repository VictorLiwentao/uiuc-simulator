# python3 -I tools/people/faces.py <portraitDir> data/people/people.json data/people/faces.webp
# python3 -I tools/people/faces.py <outfitDir> data/people/people.json data/people/outfits.webp outfits
# The picker's sheets, in people.json order (hud.js finds each tile by its index): the portraits (portraits.mjs: everyone
# but the merch people, whose faces are others'), 9 across, 128 x 150 each; or the outfits (outfits.mjs: everyone whose
# clothes are their own), 8 across, 100 x 176 each.
import sys, os, json
from PIL import Image
pdir, index, out = sys.argv[1:4]
outfits = sys.argv[4:5] == ['outfits']
order = [a['id'] for a in json.load(open(index))['avatars'] if not a.get('outfit' if outfits else 'face')]
W, H, cols = (100, 176, 8) if outfits else (128, 150, 9)
sheet = Image.new('RGB', (cols * W, ((len(order) + cols - 1) // cols) * H))
for i, id in enumerate(order): sheet.paste(Image.open(os.path.join(pdir, id + '.png')).convert('RGB').resize((W, H), Image.LANCZOS), ((i % cols) * W, (i // cols) * H))
sheet.save(out, quality=82, method=6); print(sheet.size, os.path.getsize(out))
