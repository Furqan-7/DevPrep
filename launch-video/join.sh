#!/usr/bin/env bash
# Joins the drawn parts with the sound into out/devprep-launch.mp4
set -euo pipefail
cd "$(dirname "$0")"; python3 splice.py
IN=(); while read -r f; do IN+=(-i "$f"); done < out/inputs.txt
ffmpeg -v error -y "${IN[@]}" -i out/mix.wav -filter_complex_script out/graph.txt -map '[v]' -map "$(wc -l < out/inputs.txt | tr -d ' '):a" -r 30 \
  -c:v libx264 -preset fast -crf 17 -aq-mode 3 -profile:v high -level 4.1 -maxrate 18M -bufsize 30M -g 60 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -metadata title="DevPrep" out/devprep-launch.mp4
