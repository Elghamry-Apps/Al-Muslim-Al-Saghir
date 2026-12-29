#!/bin/sh
# Rebuild «الراجل وغصن الشوك»: sh films/thorn/build.sh  (from the library root; needs setup.sh deps)
set -e
cd "$(dirname "$0")/../.."
D=films/thorn
node core/render/events.mjs $D
.venv/bin/python $D/mix.py
node core/render/video.mjs $D --fps 24 --workers 2 --out $D/out/video24.mp4
CRF=26 sh core/render/mux.sh $D/out/video24.mp4 $D/mix.wav $D/thorn.mp4 24 0
