#!/bin/sh
# Synthesise the four pieces and encode them for the web
set -e
cd "$(dirname "$0")"
t=$(mktemp -d)
g++ -O3 -march=native -ffast-math lighthouse.cpp -o "$t/lighthouse"
for k in day dusk night win; do
  "$t/lighthouse" $k "$t/$k.wav"
  ffmpeg -v error -y -i "$t/$k.wav" -c:a aac -b:a 104k -movflags +faststart ../../../public/lighthouse/assets/$k.m4a
done
rm -r "$t"
