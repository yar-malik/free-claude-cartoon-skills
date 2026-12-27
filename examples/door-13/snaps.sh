#!/bin/sh
# test frames in 3 parallel browsers: ./snaps.sh <outDir> [t ...]   (no times = the middle of every shot, one browser) + a contact sheet
out=$1; shift
[ $# -eq 0 ] && set -- shots
mkdir -p "$out"; rm -f "$out"/t*.jpg "$out"/sheet.jpg
a=""; b=""; c=""; i=0
for t in "$@"; do case $((i % 3)) in 0) a="$a $t";; 1) b="$b $t";; 2) c="$c $t";; esac; i=$((i + 1)); done
pids=""; for l in "$a" "$b" "$c"; do [ -n "$l" ] && { node snap.mjs "$out" $l & pids="$pids $!"; }; done
rc=0; for p in $pids; do wait $p || rc=1; done
[ $rc -eq 0 ] && ffmpeg -v error -y -pattern_type glob -i "$out/t*.jpg" -vf "scale=400:-1,tile=5x$(( ($(ls "$out"/t*.jpg | wc -l) + 4) / 5 )):padding=4" -frames:v 1 "$out/sheet.jpg"
exit $rc
