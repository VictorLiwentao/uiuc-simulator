# People: Microsoft Rocketbox → data/people

Everyone in the game (you, the walkers and cyclists, quest characters, other players) is one of the 51 people in
`data/people/`, made from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars and
motion capture (MIT licence, `data/people/LICENSE.txt`). These scripts rebuild that folder from the original files.

Most people are one Rocketbox avatar as it is. A few are mixed by `mix.py` (the fifth item of their line in `spec.py`):
a Rocketbox head on another Rocketbox body (same-sex avatars share one bind pose, so the head sits where the body's
own did, with the body's skin matched to the new face), or one avatar with a new skin colour, darker hair and brown
eyes. The donor head needs a top that covers the neck where its mesh ends (Business_Male_02's head goes with collared
shirts). In `people.json` a mixed person's entry names whose clothes it wears (`outfit`) and whose head (`head`).

Six are school merch, made by `merch.py` right after `mix.py` (a `merch` item in the fifth one): a Rocketbox person in
clothes any face goes on (no hood up, no back cut away under long hair: the picker and the crowd put other faces on
merch, and `misfit` in `src/avatars.js` turns those down) whose top is dyed Illini Orange (#FF5F05), Illini Blue
(#13294B) or heather grey, keeping the cloth's own folds as a ratio of its brightness, with an old print taken out and a
new one put on: a block I drawn as polygons (the shape of the game's own icon) or ILLINOIS set in
[Graduate](https://github.com/google/fonts/tree/main/ofl/graduate), a varsity face under the SIL Open Font License (not in the repo: fetched below). Every texel of the body texture gets its place on the bind-pose
body from the mesh's triangles drawn in uv space, so a print is projected flat from the front (or back), whole across uv
seams, and the top is told from skin, trousers and a watch by place as well as colour (a uv island that mostly moves
with the legs is never the top). A hoodie's drawstrings and trim hang over the print. Head, hair and normal maps stay
that person's. In `people.json` such a person has no `outfit` (its clothes are new ones, on the Clothes page) but a
`face`: the person whose face it is. The Face page leaves it out, and a look with that face in those clothes is it.
Only its `_b`, `_c` and `_s` textures are new: its `.bin` (but for the id in it) and `_bn`, `_h`, `_hn` and `_r` are
copies of its face's (as f26's and f27's mesh and normal maps are f05's and f08's): about 2.3 of the 3.2 MB the six add.

Three tops had the shade of their owner's long hair painted into their backs (f03's skin between the straps, f15's
blouse round the collar, f22's tank top under the ponytail), which showed as a dark smudge on anyone else wearing them.
`backs.py` takes it out of the body texture (`textures.py` calls it for the people in its `BACKS`): each texel gets its
place on the bind-pose body, the back and the tops of the shoulders are seen from behind and above as a grid of 3 mm
cells, and in a box round where the hair lay each colour channel of skin and of cloth is brought up to what the clean
skin or cloth round it has (a membrane fill), the cloth's own folds, darts and stitching kept. Run on the textures as
they are (without the Rocketbox downloads), with the meshes from the game's own files:

```bash
node tools/people/unpack.mjs $W/mesh f03,f15,f22                        # bind-pose meshes from data/people/<id>.bin
python3 -I tools/people/backs.py $W/mesh data/people $W/backs           # <id>_b, _c and _s.webp with the backs cleaned
```

m22's soccer kit came with the avatar maker's name on it (on the back over the 10, on the chest, a shorts leg and a
side) and a sponsor's logo and a club crest on its front. `jersey.py` (also called by `textures.py`, for the people in
its `EDITS`) carries the kit's stripes and plain cloth on through those, from the same columns further along, and sets
ILLINI where the name was on the back, as tall as it was, on its curve and in its ink, in
[Bebas Neue](https://github.com/google/fonts/tree/main/ofl/bebasneue) (SIL Open Font License, not in the repo):

```bash
curl -sL -o $W/BebasNeue-Regular.ttf https://github.com/google/fonts/raw/main/ofl/bebasneue/BebasNeue-Regular.ttf
echo "08e4623805102d819f58601e46e345648846075e363b2ceb23313c2d1c83ec73  $W/BebasNeue-Regular.ttf" | shasum -a 256 -c
python3 -I tools/people/jersey.py data/people $W/jersey $W/BebasNeue-Regular.ttf m22   # m22_b, _c and _s.webp
```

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
- `faces.webp`: the portraits in the person picker (everyone but the merch people), and `outfits.webp`: the outfits on
  its Clothes page (everyone whose clothes are their own, merch included, shoulders to shoes), both rendered by the game.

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
curl -sL -o $W/Graduate-Regular.ttf https://github.com/google/fonts/raw/main/ofl/graduate/Graduate-Regular.ttf
echo "971222b309851d86f2513f89b510dc52d52ef7798b5f43af2c6f58d43df568e5  $W/Graduate-Regular.ttf" | shasum -a 256 -c   # the one used
python3 -I tools/people/merch.py tools/people/spec.json $W/raw $W/rb $W/Graduate-Regular.ttf   # the merch people's tops
curl -sL -o $W/BebasNeue-Regular.ttf https://github.com/google/fonts/raw/main/ofl/bebasneue/BebasNeue-Regular.ttf
JERSEY_FONT=$W/BebasNeue-Regular.ttf python3 -I tools/people/textures.py tools/people/spec.json $W/raw $W/rb $W/out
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

The Illini Suit's two bodies (`data/people/suit_*.bin`) are shaped out of four of these people. After changing m22, m29,
f17 or f22, or the bones, make them again: `sh tools/people/suit/make.sh $W/suit`, then `npm run suit`.

The steps are deterministic: run on the same downloads, they give the files in `data/people/` byte for byte.
