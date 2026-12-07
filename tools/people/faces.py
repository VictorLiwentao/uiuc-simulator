# python3 -I tools/people/faces.py <portraitDir> data/people/people.json data/people/faces.webp
# The picker's portrait sheet: 9 across, 128 x 150 each, in people.json order (hud.js finds each face by its index).
import sys, os, json
from PIL import Image
pdir, index, out = sys.argv[1:4]
order = [a['id'] for a in json.load(open(index))['avatars']]
W, H, cols = 128, 150, 9
sheet = Image.new('RGB', (cols * W, ((len(order) + cols - 1) // cols) * H))
for i, id in enumerate(order): sheet.paste(Image.open(os.path.join(pdir, id + '.png')).convert('RGB').resize((W, H), Image.LANCZOS), ((i % cols) * W, (i // cols) * H))
sheet.save(out, quality=82, method=6); print(sheet.size, os.path.getsize(out))
