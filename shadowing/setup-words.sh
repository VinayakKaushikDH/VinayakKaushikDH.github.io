#!/bin/sh
set -eu
cd "$(dirname "$0")"
model=vosk-model-small-de-0.15
mkdir -p .cache
if [ ! -d ".cache/$model" ]; then
  curl -fsSL "https://alphacephei.com/vosk/models/$model.zip" -o ".cache/$model.zip"
  echo "b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43  .cache/$model.zip" | shasum -a 256 -c -
  unzip -oq ".cache/$model.zip" -d .cache
fi
if [ ! -d .venv ]; then uv venv --python 3.11 .venv; fi
uv pip install --python .venv/bin/python vosk==0.3.44
