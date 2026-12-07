# People: Microsoft Rocketbox → data/people

Everyone in the game (you, the walkers and cyclists, quest characters, other players) is one of the 35 people in
`data/people/`, made from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars and
motion capture (MIT licence, `data/people/LICENSE.txt`). These scripts rebuild that folder from the original files.

What ends up in `data/people/`:

- `<id>.bin`: bones, and three levels of detail of the mesh (full; about a quarter of the triangles; about a tenth,
  body and head simplified together), quantised and meshopt-compressed.
- `anims.bin`: every clip (core-bone rotations, root path, speed, stride); `people.json`: the index.
- `<id>_c.webp` (crowd atlas 768×512) and `<id>_s.webp` (384×256, Low quality); `<id>_b/_h/_r.webp` body, head and hair
  at full size and `<id>_bn/_hn.webp` normal maps, for you and the people near you.
- `faces.webp`: the portraits in the person picker, rendered by the game.

## Rebuild

Needs Chrome, Python 3 with Pillow, NumPy and SciPy, and about 3 GB of space outside the repo (`$W` below).

```bash
W=/path/to/work                                   # outside the repo
python3 -I tools/people/spec.py tools/people/spec.json   # who is in the game and which clips (edit spec.py to change)
python3 -I tools/people/fetch.py $W/rb            # the Rocketbox files, about 2.4 GB (writes $W/rb/list.txt)
mkdir -p $W/raw $W/out && ln -s "$PWD/node_modules" $W/node_modules && ln -s "$PWD/tools/people" $W/rbtool
node tools/serve.mjs 8130 $W &                    # convert.html loads the FBX files and three.js from here
AV=$(grep "/Export/.*\.fbx$" $W/rb/list.txt | sed 's#^#/rb/#' | paste -sd, -)
CL=$(grep "Animations/.*\.fbx$" $W/rb/list.txt | sed 's#^#/rb/#' | paste -sd, -)
node tools/people/run.mjs "http://localhost:8130/rbtool/convert.html?av=$AV&clips=$CL&out=$W/raw" $W/raw/all.json 900
python3 -I tools/people/textures.py tools/people/spec.json $W/raw $W/rb $W/out
npm i --no-save meshoptimizer@0.22
node tools/people/pack.mjs $W/raw $W/out tools/people/spec.json
cp $W/out/*.bin $W/out/*.webp $W/out/people.json data/people/
```

After adding or removing a person, render the picker portraits again with the game running
(`node tools/serve.mjs 8127 .`):

```bash
node tools/people/portraits.mjs 8127 $W/portraits
python3 -I tools/people/faces.py $W/portraits data/people/people.json data/people/faces.webp
```

The steps are deterministic: run on the same downloads, they give the files in `data/people/` byte for byte.
