#!/bin/sh
# The Illini Suit's two bodies, data/people/suit_m.bin and suit_f.bin (read by src/gadgets/suitbody.js), out of the people
# in data/people: one smooth skin on the same bones, so it moves as they do. Five minutes; needs numpy, scipy,
# scikit-image, numba, Pillow and an empty work folder outside the repo:   sh tools/people/suit/make.sh /path/to/work
set -e
T=$(cd "$(dirname "$0")" && pwd); O=$T/../../../data/people; mkdir -p "$1"; cd "$1"
node "$T/dump.mjs"; python3 "$T/vox.py"
for s in m:5600 f:5400; do python3 "$T/body.py" ${s%:*}; node "$T/simp.mjs" ${s%:*} ${s#*:}; python3 "$T/skin.py" ${s%:*} "$O/suit_${s%:*}.bin"; done
