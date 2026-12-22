#!/bin/sh
# test frames in 3 parallel browsers: ./snaps.sh <outDir> [t ...]   (no times = the middle of every shot) + a contact sheet
out=$1; shift
[ $# -eq 0 ] && set -- 1.4 4.33 7.4 9.63 11.4 13.29 15.36 16.99 19.0 22.01 25.13 27.27 29.09
mkdir -p "$out"; rm -f "$out"/t*.jpg "$out"/sheet.jpg
a=""; b=""; c=""; i=0
for t in "$@"; do case $((i % 3)) in 0) a="$a $t";; 1) b="$b $t";; 2) c="$c $t";; esac; i=$((i + 1)); done
pids=""; for l in "$a" "$b" "$c"; do [ -n "$l" ] && { node snap.mjs "$out" $l & pids="$pids $!"; }; done
rc=0; for p in $pids; do wait $p || rc=1; done
[ $rc -eq 0 ] && ffmpeg -v error -y -pattern_type glob -i "$out/t*.jpg" -vf "scale=400:-1,tile=5x$(( (i + 4) / 5 )):padding=4" -frames:v 1 "$out/sheet.jpg"
exit $rc
