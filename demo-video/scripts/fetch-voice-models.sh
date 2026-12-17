#!/usr/bin/env bash
set -euo pipefail
base='https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB'
out="${1:-src/audio/voices}"
mkdir -p "$out"
for path in \
  alan/medium/en_GB-alan-medium \
  jenny_dioco/medium/en_GB-jenny_dioco-medium \
  northern_english_male/medium/en_GB-northern_english_male-medium \
  semaine/medium/en_GB-semaine-medium; do
  name="$(basename "$path")"
  curl -fL "$base/$path.onnx" -o "$out/$name.onnx"
  curl -fL "$base/$path.onnx.json" -o "$out/$name.onnx.json"
done
