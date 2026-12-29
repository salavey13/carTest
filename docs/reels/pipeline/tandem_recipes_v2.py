#!/usr/bin/env python3
"""TANDEM v2 — render new clips + build recipes v18 (irbis) / v12 (electro) + mux."""
import json, subprocess, sys
from pathlib import Path

B = Path("/home/z/my-project/build-tandem")
W, H, FPS = 1080, 1920, 30

def seq_video(frames_dir, n, out):
    p = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "image2", "-framerate", str(FPS),
         "-start_number", "0", "-i", str(frames_dir / "%04d.png"),
         "-c:v", "libx264", "-preset", "fast", "-crf", "12",
         "-pix_fmt", "yuv420p", "-profile:v", "high",
         # PNG sequences tag full-range (yuvj420p) — force tv/bt709 delivery contract
         "-color_range", "tv", "-colorspace", "bt709",
         "-color_primaries", "bt709", "-color_trc", "bt709", str(out)],
        stdin=subprocess.PIPE)
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError(f"encode failed {out}")

CLIPS = []
for tag, cdir, cats in [("irbis", B / "cards_irbis", [("sf300", 110), ("sk500", 99), ("atv250", 99), ("ktr250", 99)]),
                        ("electro", B / "cards_electro", [("zero", 110), ("yvolt", 99), ("falgt", 99), ("falpro", 99)])]:
    outdir = Path(f"/home/z/my-project/download/winter-{tag}-reel")
    for key, nf in cats:
        out = outdir / f"cat2_{key}.mp4"
        seq_video(cdir / key, nf, out)
        CLIPS.append(str(out))
        print(f"  clip cat2_{key} ({tag}): {nf}f")
    for qi in range(1, 6):
        out = outdir / f"quick_v2_q{qi}.mp4"
        seq_video(B / f"quick_{tag}" / f"q{qi}", 33, out)
        CLIPS.append(str(out))
        print(f"  clip quick_v2_q{qi} ({tag}): 33f")

# ---------- recipes ----------
QUICK_DUR = round(2 * 0.3893, 4)  # 0.7786 s = 2 beats @ measured 154.1 BPM grid
PAIR = [
    ("vipbike-winter-irbis-v15", "vipbike-winter-irbis-v18", "winter-irbis-reel",
     "vipbike-winter-irbis-v18",
     [("cat_sf300", "cat2_sf300.mp4"), ("cat_sk500", "cat2_sk500.mp4"),
      ("cat_atv", "cat2_atv250.mp4"), ("cat_ktr", "cat2_ktr250.mp4")]),
    ("vipbike-winter-electro-v9", "vipbike-winter-electro-v12", "winter-electro-reel",
     "vipbike-winter-electro-v12",
     [("cat_zero", "cat2_zero.mp4"), ("cat_yvolt", "cat2_yvolt.mp4"),
      ("cat_falcongt", "cat2_falgt.mp4"), ("cat_falconpro", "cat2_falpro.mp4")]),
]
for src_dir, dst_dir, reel_outdir, slug, cat_map in PAIR:
    r = json.load(open(f"/home/z/my-project/cartest/docs/reels/{src_dir}/recipe.json"))
    r["slug"] = slug
    r["outdir"] = f"/home/z/my-project/download/{reel_outdir}"
    # swap cat scene files
    for s in r["scenes"]:
        if s["id"] in [c[0] for c in cat_map]:
            s["file"] = dict(cat_map)[s["id"]]
    # insert 5 quick scenes after the 4th cat scene
    ids = [s["id"] for s in r["scenes"]]
    last_cat = ids[[s["id"] for s in r["scenes"]].index([c[0] for c in cat_map][3])]
    idx = ids.index(last_cat) + 1
    quick_scenes = [{"id": f"quick{qi}", "file": f"quick_v2_q{qi}.mp4",
                     "offset": 0.0, "duration": QUICK_DUR} for qi in range(1, 6)]
    r["scenes"] = r["scenes"][:idx] + quick_scenes + r["scenes"][idx:]
    # transitions: 14 -> 19; keep xfade (was index 12) between LAST quick and endcard
    tr = r.get("transitions", [])
    xfade = None
    for t in tr:
        if t.get("type") == "xfade":
            xfade = t
    while len(tr) < len(r["scenes"]) - 1:
        tr.insert(12, {"type": "cut"}) if len(tr) >= 12 else tr.append({"type": "cut"})
    # reposition: ensure xfade sits between the last quick and endcard (index 17)
    tr = [t for t in tr if t.get("type") == "cut"]
    tr = tr[:17] + [xfade or {"type": "xfade", "effect": "fade", "dur": 0.24}] + tr[17:]
    r["transitions"] = tr
    # audio -> extended continuous master
    if "audio_pro" in r:
        r["audio_pro"]["file"] = "music_v2.wav"
    if "audio" in r and isinstance(r["audio"], dict) and "file" in r["audio"]:
        r["audio"]["file"] = "music_v2.wav"
    dstd = f"/home/z/my-project/cartest/docs/reels/{dst_dir}"
    Path(dstd).mkdir(exist_ok=True, parents=True)
    json.dump(r, open(f"{dstd}/recipe.json", "w"), ensure_ascii=False, indent=2)
    n_sc = len(r["scenes"])
    total = sum(float(s.get("duration", 5)) for s in r["scenes"]) - \
        sum(float(t.get("dur", 0)) for t in r["transitions"] if t.get("type") == "xfade")
    print(f"recipe {slug}: {n_sc} scenes, planned total {total:.3f}s, transitions {len(tr)}")
    run = subprocess.run(["python3", "/home/z/my-project/cartest/docs/reels/pipeline/mux_pro.py",
                          f"{dstd}/recipe.json"], capture_output=True, text=True)
    tail = run.stdout.strip().splitlines()[-4:]
    print("mux:", " | ".join(x.strip() for x in tail))
    if run.returncode != 0:
        print(run.stderr[-800:])
        raise SystemExit(1)
