#!/usr/bin/env bash
# Bakes the voice data, mixes the sound, draws the frames in four parts and joins everything into out/devprep-launch.mp4
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
V="${VOICE_DIR:-voice}"; LIB="${PYLIB:-.}"
python3 env.py "$V"; python3 mix.py "$V" "$LIB" & SOUND=$!
N=2766; J=4; S=$(( (N + J - 1) / J )); P=()
for k in $(seq 0 $((J - 1))); do a=$((k * S)); z=$(( (k + 1) * S < N ? (k + 1) * S : N )); node render.js "$a" "$z" "out/part$k.mkv" & P+=($!); done
wait "$SOUND"; for p in "${P[@]}"; do wait "$p"; done
rm -f out/fix_*.mkv; ./join.sh
