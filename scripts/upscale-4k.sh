#!/usr/bin/env bash
# Upscales the Avior opening film to 4K (3840x2160) on your Mac with Real-ESRGAN x2.
#   bash scripts/upscale-4k.sh
# Needs: python3 and ffmpeg (brew install ffmpeg). First run sets up tools/venv (~1 GB).
# Resumable: stop with Ctrl+C and run again — finished frames are kept in tools/frames-4k.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v ffmpeg >/dev/null || { echo "Install ffmpeg first:  brew install ffmpeg"; exit 1; }
mkdir -p tools
if [ ! -x tools/venv/bin/python ]; then
  python3 -m venv tools/venv
  tools/venv/bin/pip install -q --upgrade pip
  tools/venv/bin/pip install -q torch spandrel pillow numpy packaging
fi
[ -f tools/RealESRGAN_x2plus.pth ] || curl -L -o tools/RealESRGAN_x2plus.pth \
  https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth

SRC=public/film/film-1080.mp4
mkdir -p tools/frames-1080 tools/frames-4k
[ -f tools/frames-1080/0001.png ] || ffmpeg -v error -i "$SRC" -fps_mode passthrough tools/frames-1080/%04d.png
echo "Frames: $(ls tools/frames-1080 | wc -l | tr -d ' ')"
tools/venv/bin/python scripts/upscale_frames.py tools/frames-1080 tools/frames-4k tools/RealESRGAN_x2plus.pth

echo "Encoding film-2160.mp4 ..."
ffmpeg -v error -y -framerate 18 -i tools/frames-4k/%04d.jpg -c:v libx264 -preset slow -crf 26 -maxrate 18M -bufsize 36M -tune film \
  -pix_fmt yuv420p -g 18 -keyint_min 18 -sc_threshold 0 -movflags +faststart -an public/film/film-2160.mp4
tools/venv/bin/python - <<'PY'
import json; p="public/film/manifest.json"; m=json.load(open(p)); m["video"]["2160"]="film-2160.mp4"
open(p,"w").write(json.dumps(m)); print("manifest updated:", m["video"])
PY
ls -lh public/film/film-2160.mp4
echo "Done. 4K screens on fast connections now get the 4K film. Commit and push."
