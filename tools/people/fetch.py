# python3 -I tools/people/fetch.py <dlDir> [--tree tree.json] [--list-only]
# The Microsoft Rocketbox files the game uses (MIT licence; about 2.4 GB): every avatar in spec.py (meshes, colour and
# normal textures) and the motion-capture clips below. Writes <dlDir>/list.txt and downloads what is missing.
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
REPO = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'
argv = sys.argv[1:]
tree_file = argv[argv.index('--tree') + 1] if '--tree' in argv else None
DL = [a for i, a in enumerate(argv) if not a.startswith('--') and not (i and argv[i - 1] == '--tree')][0]
os.makedirs(DL, exist_ok=True)
if tree_file: tree = json.load(open(tree_file))
else:
    with urllib.request.urlopen('https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1') as r: tree = json.load(r)

av = ['Adults/Female_Adult_%02d' % i for i in [1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 14, 15, 17]] + ['Professions/Business_Female_01', 'Professions/Sports_Female_02', 'Professions/Medical_Female_01']
av += ['Adults/Male_Adult_%02d' % i for i in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 20]] + ['Professions/Business_Male_01', 'Professions/Sports_Male_03', 'Professions/Business_Male_02', 'Professions/Wood_Male_01', 'Adults/Male_Adult_15']
clips = []
for s in 'fm':
    clips += [s + c for c in ['_walk_neutral', '_walk_neutral_01', '_walk_neutral_02', '_walk_neutral_03', '_walk_fast_01', '_walk_fast_02', '_walk_stroll_01', '_walk_cool_01',
              '_walk_slow_01', '_run_slow_01', '_run_slow_02', '_run_neutral', '_run_neutral_01', '_run_fast_01', '_idle_neutral_01', '_idle_neutral_02', '_idle_breathe_01',
              '_idle_look_around_01', '_wave_01', '_wave_02', '_cell_phone_textmessage', '_headphones_idle', '_gestic_talk_neutral_01', '_gestic_talk_neutral_02',
              '_gestic_listen_neutral_01', '_cheer_01', '_umbrella_idle_01', '_sit_chair_idle_neutral_01', '_hold_bag_idle_01', '_hold_bag_idle', '_idle_waiting_01',
              '_walk_self-assured', '_dancing_cool', '_claphands_01']]
out = []
for t in tree['tree']:
    p = t['path']
    if t['type'] != 'blob': continue
    if p.startswith('Assets/Avatars/') and any(p.startswith('Assets/Avatars/' + a + '/') for a in av):
        if ('/Export/' in p and not p.endswith('_facial.fbx')) or ('/Textures/' in p and p.endswith('.tga') and ('_color' in p or ('_normal' in p and 'wrinkle' not in p))) or p.endswith('.png'): out.append(p)
    if p.startswith('Assets/Animations/') and any(p.endswith('/' + c + '.max.fbx') for c in clips): out.append(p)
    if p in ('LICENSE.md', 'README.md'): out.append(p)
open(os.path.join(DL, 'list.txt'), 'w').write('\n'.join(out))
print(len(out), 'files,', sum(1 for p in out if 'Animations' in p), 'clips')
if '--list-only' in sys.argv: sys.exit(0)

def get(p):
    f = os.path.join(DL, p)
    if os.path.exists(f) and os.path.getsize(f) > 0: return 0
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    with urllib.request.urlopen(REPO + urllib.request.quote(p)) as r, open(f + '.part', 'wb') as o: o.write(r.read())
    os.replace(f + '.part', f); return 1
with ThreadPoolExecutor(8) as ex: n = sum(ex.map(get, out))
print('downloaded', n)
