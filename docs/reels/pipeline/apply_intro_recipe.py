#!/usr/bin/env python3
"""Insert the 1.4s «VIP BIKE ПРЕДСТАВЛЯЕТ» intro card into a winter reel.

- prepends exactly INTRO_DUR of true silence to the loop wav
  -> music_intro.wav (music still enters exactly at content start, so every
  beat-synced cut stays where it was approved; the v2 fade-through loop
  recipe is untouched);
- rewrites recipe.json: slug bump, intro scene first, subtitles shifted,
  audio.file -> music_intro.wav, explicit cut after the card.
Old recipe is kept next to the new one as recipe_<oldslug>.json.

Usage: python3 apply_intro_recipe.py <reeldir> <new-slug>
"""
import json, os, shutil, subprocess, sys

INTRO_DUR = 1.4


def probe_dur(p):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(out.stdout.strip())


def main():
    d, new_slug = sys.argv[1], sys.argv[2]
    rp = os.path.join(d, "recipe.json")
    r = json.load(open(rp))
    old_slug = r["slug"]
    shutil.copy2(rp, os.path.join(d, f"recipe_{old_slug}.json"))

    # 1) music: silence head -> music enters at content start (t=INTRO_DUR)
    src = os.path.join(d, r.get("audio", {}).get("file", "music_loop.wav"))
    old_total = probe_dur(os.path.join(d, old_slug + ".mp4"))
    new_total = old_total + INTRO_DUR
    dst = os.path.join(d, "music_intro.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-f", "lavfi", "-t", f"{INTRO_DUR:.3f}",
                    "-i", "anullsrc=r=44100:cl=stereo",
                    "-i", src,
                    "-filter_complex",
                    f"[1:a]apad=whole_dur={new_total + 0.1:.3f}[a];"
                    f"[0:a][a]concat=n=2:v=0:a=1[out]",
                    "-map", "[out]", "-ar", "44100", dst], check=True)
    print(f"music ok: {dst} {probe_dur(dst):.2f}s "
          f"(silence {INTRO_DUR}s + loop wav)")

    # 2) recipe: intro scene first, subs shifted, slug bump
    r["scenes"].insert(0, {"id": "intro", "file": "intro_card.mp4",
                           "offset": 0.0, "duration": INTRO_DUR,
                           "fit": "cover"})
    r["transitions"].insert(0, {"type": "cut"})
    for s in r.get("subtitles", []):
        s["start"] = round(s["start"] + INTRO_DUR, 2)
        s["end"] = round(s["end"] + INTRO_DUR, 2)
    r["audio"]["file"] = "music_intro.wav"
    r["slug"] = new_slug
    json.dump(r, open(rp, "w"), ensure_ascii=False, indent=2)
    n_sc = len(r["scenes"])
    print(f"recipe ok: {rp} -> {new_slug} ({n_sc} scenes, "
          f"subs shifted +{INTRO_DUR}s)")


if __name__ == "__main__":
    main()
