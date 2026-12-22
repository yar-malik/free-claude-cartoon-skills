#!/bin/sh
# finds broken frames: how much of each frame is pure black (a NaN pixel smeared by the glow makes a black box)
# prints frames whose black share jumps by more than 4% against the frame before
ffmpeg -hide_banner -i "${1:-short.mp4}" -vf "scale=270:-1:flags=neighbor,blackframe=amount=0:threshold=3" -f null - 2>&1 | grep -o 'frame:[0-9]* pblack:[0-9]*' | sed 's/frame://;s/pblack://' |
awk 'NR>1 && ($2-p>4 || p-$2>4) { printf "frame %d (%.2f s): %d%% -> %d%% black\n", $1+1, $1/30, p, $2 } { p=$2 }'
