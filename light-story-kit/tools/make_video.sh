#!/bin/bash
# Full pipeline: build → render all frames → encode with the final audio mix → Light_FINAL.mp4
set -e
cd "$(dirname "$0")/.."
node tools/build.mjs
node tools/render.mjs 0 65.4 30
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i frames/f_%05d.jpg -i audio/Light_FINAL_mix.wav \
  -t 65.4 -vf "fade=t=out:st=65.0:d=0.4" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p \
  -c:a aac -b:a 256k -ar 48000 -map 0:v -map 1:a -movflags +faststart output/Light_FINAL.mp4
echo "→ output/Light_FINAL.mp4"
