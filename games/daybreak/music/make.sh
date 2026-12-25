#!/bin/sh
# Synthesise the five pieces and encode them for the web
set -e
cd "$(dirname "$0")"
t=$(mktemp -d)
g++ -O3 -march=native -ffast-math daybreak.cpp -o "$t/daybreak"
for k in night storm clock aurora dawn; do
  "$t/daybreak" $k "$t/$k.wav"
  ffmpeg -v error -y -i "$t/$k.wav" -c:a aac -b:a 112k -movflags +faststart ../../../public/daybreak/assets/$k.m4a
done
rm -r "$t"
