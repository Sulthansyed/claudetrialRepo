"""Pronunciation check for draft voice-over lines: synthesise each line, transcribe it back with Whisper
(language Malay), and compare with the script. Words are normalised (lower case, no punctuation); the spelled
letters of "O C L C" are compared as a group. Prints the transcript, the word-level differences and the duration.

  SSL_CERT_FILE=... .venv/bin/python tools/vo_check.py episodes/ep2/lines.json
Needs network the first time (edge-tts, and the Whisper model download). It cannot judge accent or intonation:
a native speaker must still listen.
"""
import asyncio, difflib, json, os, pathlib, re, ssl, subprocess, sys
import numpy as np, soundfile as sf
import edge_tts, edge_tts.communicate as comm
from faster_whisper import WhisperModel

src = pathlib.Path(sys.argv[1]).resolve()
spec = json.loads(src.read_text(encoding="utf-8"))
out = src.parent / "scratch"; out.mkdir(exist_ok=True)
ca = os.environ.get("SSL_CERT_FILE")
if ca and os.path.exists(ca): comm._SSL_CTX = ssl.create_default_context(cafile=ca)
model = WhisperModel(os.environ.get("WHISPER_MODEL", "medium"), device="cpu", compute_type="int8")   # "small" mis-hears Malay (modul, murid, bapa); "medium" does not
NUM = {"0": "kosong", "1": "satu", "2": "dua", "3": "tiga", "4": "empat", "5": "lima", "6": "enam", "7": "tujuh", "8": "lapan", "9": "sembilan", "10": "sepuluh", "12": "dua belas"}
def norm(s):
    s = re.sub(r"[^\w\s]", " ", s.lower()).replace("o c l c", "oclc").replace("u p k k", "upkk")
    s = re.sub(r"\bdoclc\b", "di oclc", s)                      # Whisper often glues "Di OCLC" together
    return [NUM.get(w, w) for w in s.split()]
bad = 0
for ln in spec["lines"]:
    mp3, wav = out / f"{ln['id']}.mp3", out / f"{ln['id']}.wav"
    asyncio.run(edge_tts.Communicate(ln["tts"], spec["voice"]).save(str(mp3)))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-af",
        "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
        "-ar", "48000", "-ac", "1", str(wav)], check=True)
    mp3.unlink()
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]))
    # decode ourselves (faster-whisper's own decoder breaks with the newest PyAV): 16 kHz mono float32
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    segs, _ = model.transcribe(np.frombuffer(raw, np.float32), language="ms", beam_size=5)
    heard = " ".join(s.text.strip() for s in segs)
    a, b = norm(ln["tts"]), norm(heard)
    sm = difflib.SequenceMatcher(a=a, b=b)
    diffs = [(" ".join(a[i1:i2]), " ".join(b[j1:j2])) for t, i1, i2, j1, j2 in sm.get_opcodes() if t != "equal"]
    ok = not diffs; bad += not ok
    print(f"{ln['id']!s:<2} {dur:5.2f}s  {'OK  ' if ok else 'DIFF'} said: {ln['tts']}\n              heard: {heard}")
    for x, y in diffs: print(f"              script '{x}'  ->  heard '{y}'")
print(f"{len(spec['lines']) - bad}/{len(spec['lines'])} lines transcribe back exactly; total {sum(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out / f'{l["id"]}.wav')])) for l in spec['lines']):.2f}s of speech")
