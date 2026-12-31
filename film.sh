#!/bin/bash
set -eo pipefail
mkdir -p dist/intros
if [ "$1" = prepare ]; then
 for s in 0 1; do
  tint='rs=0.10:bs=-0.02'
  if [ $s = 1 ]; then tint='rs=-0.015:bs=0.10'; fi
  ffmpeg -loglevel error -y -i assets/ring.png -vf "scale=1430:-2,crop=1248:702,gblur=sigma=4,eq=brightness=-0.055:saturation=0.87,colorbalance=$tint,vignette=PI/4,format=rgba" -frames:v 1 -threads 1 /tmp/bg$s.png
 done
 exit
fi
id=$(($1/2))
side=$(($1%2))
node portraits.mjs "$id" "$side" | ffmpeg -loglevel error -y -threads 1 -f rawvideo -video_size 1248x702 -pix_fmt rgba -framerate 30 -i pipe:0 -vf "scale=960:540:flags=lanczos,format=yuv420p" -an -threads 2 -filter_threads 1 -c:v libx264 -preset veryfast -crf 18 -movflags +faststart "dist/intros/$id-$side.mp4"
echo "$id-$side done"
