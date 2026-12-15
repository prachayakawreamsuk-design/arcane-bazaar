#!/usr/bin/env bash
# Use tests/celestial-capture.ts on both revisions with VERSION=prior and VERSION=celestial.
set -eu
cd .artifacts/combat
caption="fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:fontcolor=0xffe49a:fontsize=22:box=1:boxcolor=0x180f21@0.9:boxborderw=10:x=w-tw-32:y=36"
for scene in book storm; do
  ffmpeg -threads 2 -y -loglevel error -framerate 10 -i "prior$scene/%03d.jpg" -framerate 10 -i "celestial$scene/%03d.jpg" -filter_complex "[0:v]drawtext=$caption:text='BEFORE   /   0.5x'[b];[1:v]drawtext=$caption:text='CELESTIAL   /   0.5x'[a];[b][a]vstack=inputs=2,fps=20,format=yuv420p[out]" -map '[out]' -threads 3 -c:v libx264 -preset veryfast -crf 17 -movflags +faststart "VFX-$scene.mp4"
done
