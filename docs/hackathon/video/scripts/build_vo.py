"""Voice-over with OpenMontage tools: Piper (en_US-ryan-high) per line, faster-whisper word timings (small model),
then caption cues (<= 11 words, two lines, split at punctuation) mapped onto the display text. Writes vo/<id>.wav and vo/cues.json."""
import difflib, json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, "/Users/eugenius/Tools/OpenMontage")
from tools.audio.piper_tts import PiperTTS
import wave, numpy as np
from faster_whisper import WhisperModel
_wm = WhisperModel("small", device="cpu", compute_type="int8")

def words_of(path):
    # Decode the wav ourselves: OpenMontage's transcriber goes through PyAV, whose installed version breaks faster-whisper's decoder.
    w = wave.open(str(path)); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if sr != 16000: a = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = _wm.transcribe(a, language="en", word_timestamps=True)
    return [{"word": x.word, "start": x.start, "end": x.end} for s in segs for x in s.words]

VO = Path(__file__).resolve().parent.parent / "vo"
MODEL = "/Users/eugenius/Tools/OpenMontage/en_US-ryan-high.onnx"
lines = json.load(open(VO / "lines.json"))
args = sys.argv[1:]
cues_only = "--cues-only" in args  # re-cut captions from the existing wavs without re-synthesising
only = set(a for a in args if not a.startswith("--"))

def chunks(text):
    """Sentences as cues; a sentence over 14 words splits at the comma nearest its middle (else the middle word)."""
    out = []
    for sent in re.findall(r"[^.!?|]+(?:[.!?]|\|)", text + "|"):  # "|" in the text forces a break
        sent = sent.rstrip("|")
        if not sent.strip():
            continue
        w = sent.split()
        while len(w) > 14:
            commas = [i + 1 for i, x in enumerate(w[:-2]) if x.endswith(",") and i >= 2]
            cut = min(commas, key=lambda i: abs(i - len(w) / 2)) if commas else len(w) // 2
            out.append(w[:cut]); w = w[cut:]
        out.append(w)
    return out

result = json.load(open(VO / "cues.json")) if (VO / "cues.json").exists() else {}
for l in lines:
    if only and l["id"] not in only: continue
    wav = VO / f"{l['id']}.wav"
    if not cues_only:
        r = PiperTTS().execute({"text": l["say"], "model": MODEL, "length_scale": l.get("length_scale", 1.0), "sentence_silence": 0.22, "output_path": str(wav)})
        assert r.success, r.error
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)], capture_output=True, text=True).stdout)
    ww = words_of(wav)
    shown = chunks(l["show"])
    # Align the display words to the heard words (difflib), interpolating where they differ (USDC, ClearMyBill...).
    norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
    disp = [norm(x) for c in shown for x in c]
    heard = [norm(x["word"]) for x in ww]
    at = [None] * len(disp)
    for blk in difflib.SequenceMatcher(None, disp, heard, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            at[blk.a + k] = blk.b + k
    known = [i for i, x in enumerate(at) if x is not None]
    for i in range(len(at)):
        if at[i] is None:
            lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
            at[i] = at[lo] if hi is None else at[hi] if lo is None else round(at[lo] + (at[hi] - at[lo]) * (i - lo) / (hi - lo))
    cues, i = [], 0
    for c in shown:
        a_, b_ = ww[at[i]], ww[at[i + len(c) - 1]]
        cues.append({"text": " ".join(c), "start": round(a_["start"], 3), "end": round(b_["end"], 3)})
        i += len(c)
    for k in range(len(cues) - 1):  # no gaps or overlaps between cues of one line
        cues[k]["end"] = cues[k + 1]["start"]
    result[l["id"]] = {"duration": round(dur, 3), "cues": cues, "heard": " ".join(w["word"].strip() for w in ww)}
    print(l["id"], round(dur, 2), "|", result[l["id"]]["heard"])
json.dump(result, open(VO / "cues.json", "w"), indent=1)
