#!/usr/bin/env bash
# The 30 second cut: bakes the voice data, mixes the sound, draws the frames in four parts -> out/devprep-launch-30s.mp4
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
V="${VOICE_DIR:-voice}"; LIB="${PYLIB:-.}"; N=888; J=4; S=$((N / J)); P=()
python3 ../env.py "$V"; python3 mix.py "$V" "$LIB" & SOUND=$!
for k in 0 1 2 3; do FILM=short node ../render.js $((k * S)) $(((k + 1) * S)) "out/part$k.mkv" & P+=($!); done
wait "$SOUND"; for p in "${P[@]}"; do wait "$p"; done
ffmpeg -v error -y -i out/part0.mkv -i out/part1.mkv -i out/part2.mkv -i out/part3.mkv -i out/mix.wav -filter_complex '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0,setpts=N/30/TB,format=yuv420p[v]' -map '[v]' -map 4:a -r 30 \
  -c:v libx264 -preset slow -crf 16 -aq-mode 3 -profile:v high -level 4.1 -maxrate 20M -bufsize 30M -g 60 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -metadata title="DevPrep" out/devprep-launch-30s.mp4
