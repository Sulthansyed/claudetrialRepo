#!/bin/sh
# One command for a whole episode:  npm run render            (episode 1, config/upkk-2027.json)
#                                   OCLC_CFG=config/ep2.json npm run render
# Voice: assets/vo/NN.wav (cfg vo.final_dir) when all exist (the recorded voice), otherwise the scratch TTS.
# Stops with a message, before rendering anything, if the voice-over does not fit 30 s.
set -e
cd "$(dirname "$0")/.."
PY=.venv/bin/python
CFG=${OCLC_CFG:-config/upkk-2027.json}; export OCLC_CFG=$CFG
OUT=$($PY -c "import sys; sys.path.insert(0,'tools'); from ctx import OUT, ROOT; print(OUT.relative_to(ROOT))")
NAME=$($PY -c "import sys; sys.path.insert(0,'tools'); from ctx import NAME; print(NAME)")
THUMB=$($PY -c "import sys; sys.path.insert(0,'tools'); from ctx import cfg; print(1 if cfg.get('thumbnail', True) else 0)")
mkdir -p "$OUT"
echo "== episode $CFG -> $OUT"
echo "== voice-over";      $PY tools/vo_scratch.py
echo "== timing";          $PY tools/timing.py | tee "$OUT/timing-table.txt"
echo "== word timings";    $PY tools/words.py
echo "== music";           if [ -f assets/music/bed.wav ]; then echo "using assets/music/bed.wav"; else $PY tools/music.py; fi
echo "== frames";          node tools/render_film.mjs 3
echo "== mix";             $PY tools/mix_film.py
echo "== encode";          $PY tools/encode.py "$OUT/_work/film" "$OUT/_work/mix.wav" "$OUT/$NAME.mp4" 30 --mastered | grep -v "@("
echo "== key frames";      node tools/frames.mjs keyframes | tail -1
if [ "$THUMB" = 1 ]; then echo "== thumbnail"; node tools/thumbnail.mjs | tail -1; fi
echo "== contact sheet";   $PY tools/contact_sheet.py
echo "== text QC";         node tools/qc_text.mjs | tail -1
echo "== QC report";       $PY tools/qc_report.py | tail -1
echo "done: $OUT/$NAME.mp4, $OUT/$NAME.srt, $OUT/vo-full.wav, $OUT/qc/"
