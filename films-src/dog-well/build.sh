#!/bin/sh
# Rebuild «الراجل والكلب العطشان»: sh films/dog-well/build.sh  (from the library root; needs setup.sh deps)
set -e
cd "$(dirname "$0")/../.."
D=films/dog-well
node core/render/events.mjs $D
.venv/bin/python $D/mix.py
node core/render/video.mjs $D --fps 24 --workers 2 --out $D/out/video24.mp4
CRF=26 sh core/render/mux.sh $D/out/video24.mp4 $D/mix.wav $D/dog-well.mp4 24 0
