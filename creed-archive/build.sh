#!/bin/sh
# One command: timeline → events → video (1080×1920) → mix → master → subtitles → checks → poster.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
NAME=creed-est-1760
SIZE=1080x1920
"$LIB/.venv/bin/python" "$LIB/core/audio/sampler.py" --need "$HERE/mix.py"
node "$HERE/tools/export.mjs"
cd "$LIB"
node core/render/events.mjs "$HERE" --size $SIZE
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size $SIZE --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
node core/render/readcheck.mjs "$HERE" --size $SIZE || echo "readcheck: see above"
node core/render/still.mjs "$HERE" 20.6 --size $SIZE --out "$HERE/out/poster"
cp "$HERE/out/poster/t_20.6.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
