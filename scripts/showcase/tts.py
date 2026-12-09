"""Narrate a showcase script beat by beat with edge-tts and record exact word timings.

usage: python scripts/showcase/tts.py <script.json> <out_dir> <timing.json>
Writes <out_dir>/voice.mp3 (all beats joined with short gaps) and a timing file:
  { "duration": s, "beats": [{id, start, end}], "words": [{text, start, end, beat}] }
"""
import asyncio
import json
import os
import subprocess
import sys

import edge_tts

FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")
FFPROBE = os.environ.get("FFPROBE_PATH", FFMPEG.replace("ffmpeg", "ffprobe"))


async def speak(text, voice, rate, out):
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(out, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                words.append({"text": chunk["text"], "start": s, "end": s + chunk["duration"] / 1e7})
    return words


def duration(path):
    out = subprocess.check_output([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path])
    return float(out.strip())


async def main():
    script_path, out_dir, timing_path = sys.argv[1:4]
    cfg = json.load(open(script_path, encoding="utf-8"))
    os.makedirs(out_dir, exist_ok=True)
    gap = cfg.get("gap", 0.2)
    t = 0.15  # tiny lead-in so the first frame isn't mid-word
    beats, words, parts = [], [], []
    for i, b in enumerate(cfg["beats"]):
        mp3 = os.path.join(out_dir, f"beat{i:02d}.mp3")
        for attempt in range(4):
            try:
                ws = await speak(b["text"], cfg["voice"], cfg.get("rate", "+0%"), mp3)
                break
            except Exception as e:  # the free endpoint occasionally drops a request
                if attempt == 3:
                    raise
                print("retry", b["id"], e)
                await asyncio.sleep(3 * (attempt + 1))
        # decode to wav so the joined track has sample-exact timing
        wav = mp3[:-4] + ".wav"
        subprocess.check_call([FFMPEG, "-v", "error", "-y", "-i", mp3, "-ar", "48000", "-ac", "1", wav])
        d = duration(wav)
        beats.append({"id": b["id"], "start": round(t, 3), "end": round(t + d, 3)})
        for w in ws:
            words.append({"text": w["text"], "start": round(t + w["start"], 3), "end": round(t + w["end"], 3), "beat": b["id"]})
        parts.append((wav, t))
        t += d + gap
        print(f"{b['id']:>8}: {d:5.2f}s  {len(ws)} words")
    total = t + 0.3
    # place every beat at its start time on one track
    args = [FFMPEG, "-v", "error", "-y"]
    for wav, _ in parts:
        args += ["-i", wav]
    chains = [f"[{i}:a]adelay={int(s * 1000)}:all=1[a{i}]" for i, (_, s) in enumerate(parts)]
    mix = "".join(f"[a{i}]" for i in range(len(parts)))
    flt = ";".join(chains) + f";{mix}amix=inputs={len(parts)}:normalize=0,apad=whole_dur={total:.3f},"
    # light broadcast polish: de-mud, presence, gentle compression, loudness
    flt += "highpass=f=70,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=2.5,acompressor=threshold=0.12:ratio=3:attack=5:release=120,loudnorm=I=-15:TP=-1.5:LRA=7"
    args += ["-filter_complex", flt, "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k", os.path.join(out_dir, "voice.mp3")]
    subprocess.check_call(args)
    json.dump({"duration": round(total, 3), "beats": beats, "words": words}, open(timing_path, "w", encoding="utf-8"), indent=1)
    print("total", round(total, 2), "s")


asyncio.run(main())
