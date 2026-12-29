#!/bin/sh
# full render in the foreground: ./render.sh [workers]   (run it again after a crash: finished frames are kept)
# after changing the scene, clear the old frames first: find frames -name 'frame-*.jpg' -delete
set -e
N=${1:-3}; S=$(node -e 'global.window={};require("./timeline.js");console.log(window.TL.total)')
pids=""; w=0; while [ $w -lt $N ]; do node grab.mjs index.html 1080 1920 30 "$S" frames $w $N & pids="$pids $!"; w=$((w + 1)); done
for p in $pids; do wait $p; done
want=$(node -p "Math.round(30*$S)"); have=$(ls frames | grep -c '^frame-[0-9]*\.jpg$')
[ "$want" = "$have" ] || { echo "only $have of $want frames, run me again"; exit 1; }
ffmpeg -v error -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.new.mp4
mv short.new.mp4 short.mp4; echo "short.mp4 ready: $have frames"
