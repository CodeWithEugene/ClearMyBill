"""Cuts the raw recordings into one clip per shot, lays out the film's timeline, mixes the voice-over
(OpenMontage audio_enhance for the final loudness pass) and writes composition/edit.js for the HyperFrames page.

Raw recordings live in $SCRATCH/rec/<name>/ (numbered JPEGs + index.json with timestamps), made by family.mjs
and give-release.mjs. Segments are [source start, source end, speed]; speed > 1 only trims waits (AI read,
devnet confirmations), never changes what happened.
Run: SCRATCH=... python3 scripts/build_edit.py
"""
import json, os, subprocess, sys
from pathlib import Path

sys.path.insert(0, "/Users/eugenius/Tools/OpenMontage")

ROOT = Path(__file__).resolve().parent.parent
COMP = ROOT / "composition"
SCRATCH = Path(os.environ["SCRATCH"])
REC, WORK = SCRATCH / "rec", SCRATCH / "work"
WORK.mkdir(exist_ok=True)
(COMP / "assets" / "clips").mkdir(parents=True, exist_ok=True)
FPS = 30

def run(*a):
    subprocess.run([str(x) for x in a], check=True, capture_output=True)

def cfr(name, size):
    """Variable-rate screenshots -> constant 30 fps H.264, holding each frame until the next one."""
    out = WORK / f"{name}.mp4"
    if out.exists():
        return out
    idx = json.load(open(REC / name / "index.json"))
    fr, end = idx["frames"], idx["marks"][-1]["t"]
    lst = WORK / f"{name}.txt"
    with open(lst, "w") as f:
        for i, x in enumerate(fr):
            nxt = fr[i + 1]["t"] if i + 1 < len(fr) else max(end, x["t"] + 0.1)
            f.write(f"file '{REC / name / x['file']}'\nduration {nxt - x['t']:.4f}\n")
        f.write(f"file '{REC / name / fr[-1]['file']}'\n")
    run("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-vf", f"scale={size}:flags=lanczos,fps={FPS},format=yuv420p",
        "-c:v", "libx264", "-crf", "14", "-preset", "fast", out)
    return out

def clip(shot, parts, size):
    """parts: [(recording, start, end, speed)] -> composition/assets/clips/<shot>.mp4; returns its duration."""
    segs = []
    for i, (name, a, b, sp) in enumerate(parts):
        src, seg = cfr(name, size), WORK / f"{shot}-{i}.mp4"
        run("ffmpeg", "-y", "-ss", f"{a}", "-to", f"{b}", "-i", src, "-vf", f"setpts=(PTS-STARTPTS)/{sp},fps={FPS}",
            "-an", "-c:v", "libx264", "-crf", "14", "-preset", "fast", seg)
        segs.append(seg)
    lst = WORK / f"{shot}.txt"
    lst.write_text("".join(f"file '{s}'\n" for s in segs))
    out = COMP / "assets" / "clips" / f"{shot}.mp4"
    run("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c:v", "libx264", "-crf", "20", "-preset", "slow",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", out)
    return round(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
                                      capture_output=True, text=True).stdout), 3)

PHONE, DESK = "786:1704", "1440:900"
# kind: phone | desk | card | logo. vo: voice line and its offset into the shot.
SHOTS = [
    dict(id="intro", kind="logo", ground="indigo", dur=2.4),
    dict(id="p1", kind="phone", ground="lime", still=6.2, parts=[("home", 0.4, 3.2, 1)], vo=("s1", 0.35)),
    dict(id="p2", kind="phone", ground="indigo", vo=("s2", 0.55), parts=[
        ("family", 9.5, 12.9, 1), ("family", 12.9, 17.15, 2.5), ("family", 17.15, 22.0, 1.6), ("family", 22.0, 27.4, 1)]),
    dict(id="p3", kind="phone", ground="lime", vo=("s3", 0.3), parts=[("family", 27.4, 31.7, 1), ("family", 31.7, 35.9, 1)]),
    dict(id="p4", kind="phone", ground="indigo", vo=("s4", 3.0), parts=[
        ("family", 43.0, 47.5, 3), ("family", 51.9, 53.6, 1), ("family", 53.6, 58.2, 4), ("family", 58.2, 60.7, 1),
        ("family", 60.7, 63.0, 3), ("family", 65.3, 66.6, 1), ("family", 66.6, 69.7, 4), ("family", 69.7, 72.0, 1)]),
    dict(id="p5", kind="phone", ground="lime", vo=("s5", 0.6), parts=[
        ("donor", 2.0, 7.0, 2), ("donor", 7.0, 13.07, 2), ("donor", 13.07, 16.9, 1), ("donor", 16.9, 19.5, 1),
        ("donor", 19.5, 24.5, 1.1)]),
    dict(id="p6", kind="phone", ground="indigo", vo=("s6", 1.0), parts=[
        ("hospital", 4.4, 8.4, 2), ("hospital", 8.4, 13.7, 2), ("hospital", 13.7, 16.0, 1), ("hospital", 16.0, 21.05, 2),
        ("hospital", 21.05, 28.9, 3), ("hospital", 28.9, 31.1, 1), ("hospital", 31.1, 33.0, 1.5), ("hospital", 37.1, 39.9, 1)]),
    dict(id="card7", kind="card", ground="lime", dur=1.7),
    dict(id="p7", kind="desk", ground="indigo", vo=("s7", 0.1), url="explorer.solana.com/tx/2sHfq4…LinX?cluster=devnet",
         parts=[("explorer", 1.0, 3.6, 1), ("explorer", 3.6, 9.2, 1.25), ("explorer", 9.2, 14.0, 1.2)]),
    dict(id="p8", kind="desk", ground="lime", vo=("s8", 0.3), url="clearmybill.codewitheugene.top/transparency",
         parts=[("transparency", 0.6, 4.8, 1.2), ("transparency", 4.8, 8.6, 1.3)]),
    dict(id="founder", kind="card", ground="indigo", dur=6.0, vo=("s9", 0.1)),
    dict(id="p10", kind="phone", ground="lime", vo=("s10", 0.3), parts=[("home", 3.6, 8.6, 1.2)]),
    dict(id="outro", kind="logo", ground="indigo", dur=4.2),
]

cues = json.load(open(ROOT / "vo" / "cues.json"))
t, timeline, captions, vo_parts = 0.0, [], [], []
for s in SHOTS:
    if "parts" in s:
        s["clip"] = clip(s["id"], s["parts"], PHONE if s["kind"] == "phone" else DESK)
        s["dur"] = round(s.get("still", 0) + s["clip"], 3)
    s["start"] = round(t, 3)
    if "vo" in s:
        line, off = s["vo"]
        at = s["start"] + off
        vo_parts.append((line, at))
        for k, c in enumerate(cues[line]["cues"]):
            hold = 0.7 if k == len(cues[line]["cues"]) - 1 else 0  # let the last cue of a line linger a beat
            captions.append({"text": c["text"], "start": round(at + c["start"], 3), "end": round(at + c["end"] + hold, 3)})
        over = at + cues[line]["duration"] - (s["start"] + s["dur"])
        print(f"{s['id']:8} {s['start']:7.2f} +{s['dur']:5.2f}  vo {line} {at:6.2f}–{at + cues[line]['duration']:6.2f}" + (f"  (runs {over:.2f}s into next shot)" if over > 0 else ""))
    else:
        print(f"{s['id']:8} {s['start']:7.2f} +{s['dur']:5.2f}")
    timeline.append({k: s[k] for k in ("id", "kind", "ground", "start", "dur", "clip", "still", "url") if k in s})
    t += s["dur"]
total = round(t, 3)
for a, b in zip(captions, captions[1:]):
    a["end"] = min(a["end"], b["start"])
print("TOTAL", total)
assert total < 118, "over budget"

# Voice-over: each line placed at its time, with a smooth chain made for a clean TTS voice:
# high-quality resampling, 15 ms fades at each line's edges (no clicks), gentle EQ that trims
# rumble and the codec's high-frequency fizz, a light de-esser and soft compression, then one
# linear two-pass loudness normalisation (no pumping) and a single AAC encode.
raw = WORK / "vo-raw.wav"
inputs, filt = [], []
for i, (line, at) in enumerate(vo_parts):
    f = ROOT / "vo" / f"{line}.wav"
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout)
    inputs += ["-i", f]
    filt.append(f"[{i}]aresample=48000:filter_size=64:phase_shift=10:cutoff=0.97,afade=t=in:d=0.015,afade=t=out:st={max(d - 0.03, 0):.3f}:d=0.03,"
                f"adelay={int(at * 1000)}|{int(at * 1000)}[a{i}]")
filt.append("".join(f"[a{i}]" for i in range(len(vo_parts))) + f"amix=inputs={len(vo_parts)}:normalize=0,apad=whole_dur={total}[out]")
run("ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ac", "1", "-t", total, "-c:a", "pcm_s24le", raw)
smooth = "highpass=f=75,lowpass=f=10500,deesser=i=0.35,acompressor=threshold=-20dB:ratio=2:attack=15:release=180:makeup=1"
probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", smooth + ",loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
m = json.loads(probe[probe.rindex("{"):probe.rindex("}") + 1])
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
mix = COMP / "assets" / "vo-mix.m4a"
run("ffmpeg", "-y", "-i", raw, "-af", f"{smooth},{ln},aresample=48000:filter_size=64:phase_shift=10:cutoff=0.97", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "256k", mix)

(COMP / "edit.js").write_text("// Generated by scripts/build_edit.py. Do not edit by hand.\nwindow.EDIT = " +
                              json.dumps({"total": total, "shots": timeline, "captions": captions}, indent=1) + ";\n")
print("wrote", COMP / "edit.js")
