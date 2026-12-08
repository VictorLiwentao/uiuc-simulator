# People: Microsoft Rocketbox → data/people

Everyone in the game (you, the walkers and cyclists, quest characters, other players) is one of the 45 people in
`data/people/`, made from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars and
motion capture (MIT licence, `data/people/LICENSE.txt`). These scripts rebuild that folder from the original files.

Most people are one Rocketbox avatar as it is. A few are mixed by `mix.py` (the fifth item of their line in `spec.py`):
a Rocketbox head on another Rocketbox body (same-sex avatars share one bind pose, so the head sits where the body's
own did, with the body's skin matched to the new face), or one avatar with a new skin colour, darker hair and brown
eyes. The donor head needs a top that covers the neck where its mesh ends (Business_Male_02's head goes with collared
shirts). In `people.json` a mixed person's entry names whose clothes it wears (`outfit`) and whose head (`head`).

The game also puts any face on any outfit of the same sex as it runs (`src/avatars.js`, "a face on other clothes"), for
the Face and Clothes pages of the person picker: the face's head and hair on the outfit's body, joined at a cut round the
middle of the neck, below which the outfit keeps its own neck and chest skin, moved to the face's colour and shaped into
the face's neck where the two cross-fade. A look saves this as `ot` (whose clothes) beside `av` (whose face); a face and
outfit that are already baked together here show as that person.

What ends up in `data/people/`:

- `<id>.bin`: bones, and three levels of detail of the mesh (full; about a quarter of the triangles; about a tenth,
  body and head simplified together), quantised and meshopt-compressed.
- `anims.bin`: every clip (core-bone rotations, root path, speed, stride); `people.json`: the index.
- `<id>_c.webp` (crowd atlas 768×512) and `<id>_s.webp` (384×256, Low quality); `<id>_b/_h/_r.webp` body, head and hair
  at full size and `<id>_bn/_hn.webp` normal maps, for you and the people near you.
- `faces.webp`: the portraits in the person picker, and `outfits.webp`: the outfits on its Clothes page (everyone whose
  clothes are their own, shoulders to shoes), both rendered by the game.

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
python3 -I tools/people/mix.py tools/people/spec.json $W/raw $W/rb      # the mixed people: raw + Textures under rb/Assets/Avatars/Mixed
python3 -I tools/people/textures.py tools/people/spec.json $W/raw $W/rb $W/out
npm i --no-save meshoptimizer@0.22
node tools/people/pack.mjs $W/raw $W/out tools/people/spec.json
cp $W/out/*.bin $W/out/*.webp $W/out/people.json data/people/
```

After adding or removing a person, render the picker's portraits and outfits again with the game running
(`node tools/serve.mjs 8127 .`):

```bash
node tools/people/portraits.mjs 8127 $W/portraits
python3 -I tools/people/faces.py $W/portraits data/people/people.json data/people/faces.webp
node tools/people/outfits.mjs 8127 $W/outfits
python3 -I tools/people/faces.py $W/outfits data/people/people.json data/people/outfits.webp outfits
```

The steps are deterministic: run on the same downloads, they give the files in `data/people/` byte for byte.
