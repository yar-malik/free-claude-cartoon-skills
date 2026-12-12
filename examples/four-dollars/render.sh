#!/bin/zsh
set -e
cd "$(dirname "$0")"
S=$(node -e "import('./timeline.js').then(m=>console.log(m.default.total))")
rm -rf frames; node grab.mjs index.html 1080 1920 30 $S frames
ffmpeg -y -v error -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -preset slow -crf 20 -maxrate 18M -bufsize 36M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest short.mp4 < /dev/null
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 short.mp4
rm -rf check; mkdir check; ffmpeg -v error -i short.mp4 -vf "select='not(mod(n,30))'" -fps_mode vfr check/%02d.png < /dev/null; ls check | wc -l
