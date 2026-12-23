#!/bin/sh
# start, middle and end of every shot, 3 browsers at once: ./sheet.sh <dir> [k ...]
o=$1; shift; [ $# -eq 0 ] && set -- .08 .5 .93
T=$(node -e 'global.window={};require("./timeline.js");const k=process.argv.slice(1).map(Number);console.log(window.TL.shots.flatMap(s=>k.map(q=>(s.start+(s.end-s.start)*q).toFixed(2))).join(" "))' "$@")
./snaps.sh "$o" $T
