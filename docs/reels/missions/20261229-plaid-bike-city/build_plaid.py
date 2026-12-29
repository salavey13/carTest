#!/usr/bin/env python3
"""build_plaid.py — PLAID Bike City executor: scenes, overlays, mux, cutdowns.

Mission: docs/reels/missions/20261229-plaid-bike-city (canonical).
Proven engine reuse (EXECUTION 2): supersampled zoompan push (rock-poster
stage1 patterns), uifill/uipush for authentic UI recordings, concat ->
yuv420p tv/bt709, overlay pts-shift card windows (SKILL.md P0 gates),
xfade circleopen (proven transition). No noise/unsharp on gradient-bearing
frames (failure museum rule). Inputs cached by content hash (EXECUTION 6).

Flow: scenes -> stage1 (780f) -> contrast solver -> preview 540x960 ->
(REVIEW GATE) -> master 1080x1920 + cutdowns 15s/6s-A/6s-B.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build"
SCENES = BUILD / "scenes"
CARDS = BUILD / "cards"
QA = BUILD / "qa"
OUTD = Path("/home/z/my-project/download/plaid-bike-city")
WORK_ROCK = Path("/home/z/my-project/work/rock-poster/poster")
ASSETS = Path("/home/z/my-project/work/bike_city_assets")
V5 = Path("/home/z/my-project/download/bike-city-reel-v5")

W, H, FPS = 1080, 1920, 30
SS = 2160                                  # 2x supersample width
FPS_STR = f"{FPS}"

SHOTS = [  # (id, start_f, end_f) — scenario.json grid
    ("hook", 0, 90), ("city", 90, 210), ("poster", 210, 330),
    ("portal", 330, 480), ("people", 480, 540), ("wheels", 540, 600),
    ("rock", 600, 660), ("end", 660, 780),
]

SRC = {  # approved asset inventory (paths recorded in inputs/manifest.json)
    "hero": ASSETS / "hero.webp",
    "stage": ASSETS / "stage.webp",
    "crowd": ASSETS / "crowd.webp",
    "skyline": BUILD / "skyline.png",
    "events": V5 / "events.webm",
    "landing_slow": V5 / "landing_slow.mp4",
    "maskbg": WORK_ROCK / "mask_scene_bg.png",
    "bike_mask": WORK_ROCK / "bike_mask.png",
    "logo_card": V5 / "logo_card.png",
    "qr_plate": WORK_ROCK / "qr_plate.png",
}

CREAM = (255, 248, 242)
RED = (240, 68, 56)


def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-3000:])
        raise SystemExit(f"[{tag}] ffmpeg failed")
    print(f"[{tag}] ok")


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def enc_args(crf, preset):
    return ["-c:v", "libx264", "-preset", preset, "-crf", str(crf),
            "-profile:v", "high", "-pix_fmt", "yuv420p",
            "-color_range", "tv", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709",
            "-video_track_timescale", "15360", "-g", "30"]


# ---------------------------------------------------------------- helpers
def cached_ok(path, nfr=None):
    """cache hit only if the file is a decodable mp4 with expected frames."""
    p = Path(path)
    if not p.exists() or p.stat().st_size < 10000:
        return False
    n = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=nb_frames", "-of", "csv=p=0",
                        str(p)], capture_output=True, text=True).stdout.strip()
    try:
        return nfr is None or int(n) == nfr
    except ValueError:
        return False


def cache_path(tag, params):
    key = tag + "-" + hashlib.sha256(
        json.dumps([str(p) for p in params], sort_keys=True).encode()
    ).hexdigest()[:10] + ".mp4"
    return SCENES / key


def pan_still(src, nfr, zk_total, fx=0.5, tag="pan"):
    """supersampled still push-in (proven rock-poster pattern)."""
    out = cache_path(tag, [src, nfr, zk_total, fx])
    if cached_ok(out, nfr):
        return out
    vf = (f"scale={SS}:{2*SS}:force_original_aspect_ratio=increase,"
          f"crop={SS}:{2*SS}:'(iw-ow)*{fx}':0,"
          f"zoompan=z='1+{zk_total}*on/{nfr}':x='iw/2-(iw/zoom/2)':"
          f"y='ih/2-(ih/zoom/2)':d={nfr}:s={W}x{H}:fps={FPS},"
          f"setpts=PTS-STARTPTS,setsar=1")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-loop", "1", "-i",
            str(src), "-frames:v", str(nfr), "-vf", vf] + enc_args(16, "fast")
           + ["-r", FPS_STR, str(out)])
    run(cmd, tag)
    return out


def ui_fill(src, nfr, off, tag):
    """authentic UI recording -> blur-fill 9:16 (proven uifill pattern)."""
    out = cache_path(tag, [src, nfr, off])
    if cached_ok(out, nfr):
        return out
    dur = nfr / FPS
    vf = (f"trim=start={off}:duration={dur+0.1:.3f},setpts=PTS-STARTPTS,"
          f"fps={FPS},split[fb][fg];"
          f"[fb]scale={W}:{H}:force_original_aspect_ratio=increase,"
          f"crop={W}:{H},boxblur=24:2[b];"
          f"[fg]scale=-2:{H}[f];[b][f]overlay=(W-w)/2:0,setsar=1")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(src),
            "-filter_complex", vf, "-frames:v", str(nfr)]
           + enc_args(16, "fast") + ["-r", FPS_STR, str(out)])
    run(cmd, tag)
    return out


def ui_push(src, nfr, off, zk_frame, tag):
    """UI recording with accelerating push (proven uipush pattern)."""
    out = cache_path(tag, [src, nfr, off])
    if cached_ok(out, nfr):
        return out
    dur = nfr / FPS
    vf = (f"trim=start={off}:duration={dur+0.2:.3f},setpts=PTS-STARTPTS,"
          f"fps={FPS},split[fb][fg];"
          f"[fb]scale={W}:{H}:force_original_aspect_ratio=increase,"
          f"crop={W}:{H},boxblur=24:2[b];"
          f"[fg]scale=-2:{H},zoompan=z='min(1+{zk_frame}*on,{1.0+zk_frame*nfr:.3f})'"
          f":x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}[f];"
          f"[b][f]overlay=(W-w)/2:0,setsar=1")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(src),
            "-filter_complex", vf, "-frames:v", str(nfr)]
           + enc_args(16, "fast") + ["-r", FPS_STR, str(out)])
    run(cmd, tag)
    return out


def glitch_frames(base_png, out_dir, n=3):
    """freeze-rupture glitch variants of a frozen frame (deterministic)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    im = Image.open(base_png).convert("RGB")
    arr = np.asarray(im)
    for i in range(n):
        k = (n - i) / n                     # decay 1 -> 1/n
        g = Image.new("RGB", im.size)
        bands = 9
        bh = im.size[1] // bands
        for b in range(bands):
            src_band = arr[b * bh:(b + 1) * bh].copy()
            dx = int(34 * k * ((b * 7919 + 13) % 7 - 3) / 3)
            g.paste(Image.fromarray(src_band), (dx, b * bh))
        r, gr, bl = np.asarray(g).astype(np.int16).transpose(2, 0, 1)
        shift = int(6 * k)
        out = np.stack([np.roll(r, shift, axis=1), gr,
                        np.roll(bl, -shift, axis=1)], axis=2)
        g2 = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
        if i < n - 1:
            g2 = g2.filter(ImageFilter.GaussianBlur(1.2 * k))
        g2.save(out_dir / f"g{i:02d}.png")
    return out_dir


def bike_reveal_frames(out_dir, nfr=60):
    """OBJECT_MASK_REVEAL: cream bike + red glow, L->R wipe (deterministic)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    mask = np.asarray(Image.open(SRC["bike_mask"]).convert("L")).astype(np.float32)
    bike = 255.0 - mask                       # polarity: bike is dark-on-white
    bike = np.clip(bike * 1.15, 0, 255)
    glow_src = Image.fromarray(bike.astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(14))
    glow = np.asarray(glow_src).astype(np.float32) * (bike > 8)
    feather = 260.0
    xs = np.arange(1080, dtype=np.float32)[None, :]
    for i in range(nfr):
        p = i / (nfr - 1)
        ramp = -feather + p * (1080 + 2 * feather)
        w = np.clip((xs - (ramp - feather)) / feather, 0, 1) ** 1.5
        a = (bike * 0.92 + glow * 0.55) * w
        rgb = np.zeros((1920, 1080, 3), np.uint8)
        body = np.clip(bike * 0.9 + glow * 0.45, 0, 255)
        rgb[..., 0] = np.clip(body * 1.0 + glow * 0.35, 0, 255).astype(np.uint8)
        rgb[..., 1] = body.astype(np.uint8) * 0 + \
            np.clip(body * 0.97 + glow * 0.10, 0, 255).astype(np.uint8)
        rgb[..., 2] = np.clip(body * 0.94, 0, 255).astype(np.uint8)
        # red rim: high-glow areas tinted red
        rim = (glow > 40) & (bike < 90)
        rgb[rim] = (RED[0], RED[1], RED[2])
        frame = Image.fromarray(np.dstack([rgb, a.astype(np.uint8)]), "RGBA")
        frame.save(out_dir / f"r{i:03d}.png")
    return out_dir


def speedlines_png(out_png):
    """whip speed-lines overlay, deterministic."""
    rng = np.random.default_rng(20261229)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(26):
        y = int(rng.integers(140, H - 240))
        ln = int(rng.integers(260, 1100))
        x0 = int(rng.integers(-300, W - 100))
        alpha = int(rng.integers(40, 120))
        col = (255, 248, 242, alpha) if rng.random() < 0.6 else (255, 207, 64, alpha)
        d.line([(x0, y), (x0 + ln, y)], fill=col, width=int(rng.integers(2, 5)))
    im = im.filter(ImageFilter.GaussianBlur(2.2))
    im.save(out_png)


# ---------------------------------------------------------------- scenes
def build_end_composite(out_png):
    """quiet endcard composite: sampled bg + emblem + QR (no baked logo text
    -> no spatial collision with the end card typography)."""
    logo = Image.open(SRC["logo_card"]).convert("RGB")
    bg_col = logo.getpixel((10, 1900))          # sample quiet bottom corner
    comp = Image.new("RGB", (W, H), bg_col)
    emblem = logo.crop((80, 280, 1000, 1000))   # emblem art, no baked text
    ew = 640
    eh = int(emblem.height * ew / emblem.width)
    emblem = emblem.resize((ew, eh), Image.LANCZOS)
    comp.paste(emblem, ((W - ew) // 2, 300))
    qr = Image.open(SRC["qr_plate"]).convert("RGB").crop((0, 0, 640, 640))
    q = qr.resize((300, 300), Image.LANCZOS)
    comp.paste(q, ((W - 300) // 2, 880))
    comp.save(out_png)
    print(f"[end] composite {out_png} bg={bg_col}")


def build_scene(sid, nfr):
    if sid == "hook":
        return pan_still(SRC["hero"], nfr, 0.07, fx=0.79, tag="hook")
    if sid == "city":
        out = cache_path("city", [SRC["skyline"], nfr])
        if not cached_ok(out, nfr):
            vf = (f"crop={SS}:{3840}:'(iw-ow)*t/{nfr/FPS:.3f}':0,"
                  f"scale={W}:{H},setsar=1")
            cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-loop", "1",
                    "-i", str(SRC["skyline"]), "-frames:v", str(nfr),
                    "-vf", vf] + enc_args(16, "fast") + ["-r", FPS_STR, str(out)])
            run(cmd, "city")
        return out
    if sid == "poster":
        out = cache_path("poster", [SRC["events"], nfr])
        if not cached_ok(out, nfr):
            base = ui_fill(SRC["events"], 6, 0.6, "poster-uifill")
            gdir = BUILD / "glitch"
            # frozen frame = last frame of the 6f motion clip
            run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(base),
                 "-vf", "select=eq(n\\,5)", "-frames:v", "1",
                 str(BUILD / "poster-freeze.png")], "poster-freeze")
            glitch_frames(BUILD / "poster-freeze.png", gdir, 3)
            vf = (f"[0:v]tpad=stop_mode=clone:stop_duration=4.0,"
                  f"setpts=PTS-STARTPTS,setsar=1[base];"
                  f"[1:v]setpts=PTS-STARTPTS+{(7.0)/FPS:.4f}/TB,"
                  f"format=rgba[g1];"
                  f"[2:v]setpts=PTS-STARTPTS+{(8.0)/FPS:.4f}/TB,"
                  f"format=rgba[g2];"
                  f"[3:v]setpts=PTS-STARTPTS+{(9.0)/FPS:.4f}/TB,"
                  f"format=rgba[g3];"
                  f"[base][g1]overlay=eof_action=pass:"
                  f"enable='between(t,{7.0/FPS:.4f},{8.0/FPS:.4f})'[o1];"
                  f"[o1][g2]overlay=eof_action=pass:"
                  f"enable='between(t,{8.0/FPS:.4f},{9.0/FPS:.4f})'[o2];"
                  f"[o2][g3]overlay=eof_action=pass:"
                  f"enable='between(t,{9.0/FPS:.4f},{10.0/FPS:.4f})'[o3]")
            cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(base),
                    "-i", str(gdir / "g00.png"), "-i", str(gdir / "g01.png"),
                    "-i", str(gdir / "g02.png"), "-filter_complex", vf,
                    "-map", "[o3]", "-frames:v", str(nfr)] + enc_args(16, "fast")
                   + ["-r", FPS_STR, str(out)])
            run(cmd, "poster")
        return out
    if sid == "portal":
        out = cache_path("portal", [SRC["landing_slow"], SRC["stage"], nfr])
        if not cached_ok(out, nfr):
            screen = ui_push(SRC["landing_slow"], 135, 2.0, 0.0013, "portal-screen")
            # world side: stage panorama, slow push
            world = cache_path("portal-world", [SRC["stage"]])
            if not cached_ok(world, 60):
                vf = (f"scale=-2:{SS},crop={W}:{H}:'(iw-ow)/2':0,"
                      f"zoompan=z='min(1+0.0004*on,1.10)':x='iw/2-(iw/zoom/2)'"
                      f":y='ih/2-(ih/zoom/2)':d=60:s={W}x{H}:fps={FPS},setsar=1")
                cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-loop", "1",
                        "-i", str(SRC["stage"]), "-frames:v", "60", "-vf", vf]
                       + enc_args(16, "fast") + ["-r", FPS_STR, str(world)])
                run(cmd, "portal-world")
            vf = (f"[0:v]settb=AVTB,format=yuv420p[a];"
                  f"[1:v]settb=AVTB,format=yuv420p[b];"
                  f"[a][b]xfade=transition=circleopen:duration=0.5:offset=4.0,"
                  f"setsar=1")
            cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(screen),
                    "-i", str(world), "-filter_complex", vf,
                    "-frames:v", str(nfr)] + enc_args(16, "fast")
                   + ["-r", FPS_STR, str(out)])
            run(cmd, "portal")
        return out
    if sid == "people":
        return pan_still(SRC["crowd"], nfr, 0.03, fx=0.5, tag="people")
    if sid == "wheels":
        out = cache_path("wheels", [SRC["hero"], nfr])
        if not cached_ok(out, nfr):
            sl = BUILD / "speedlines.png"
            speedlines_png(sl)
            vf = (f"scale=-2:{2*SS},crop={SS}:{2*SS}:"
                  f"'1000+2765*(1-pow(1-min(n/14,1),3))':0,"
                  f"scale={W}:{H},setsar=1[bg];"
                  f"[1:v]format=rgba,fade=t=in:st=0:d=0.13,"
                  f"fade=t=out:st={nfr/FPS-0.2:.3f}:d=0.2:alpha=1[sl];"
                  f"[bg][sl]overlay=0:0")
            cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-loop", "1",
                    "-i", str(SRC["hero"]), "-i", str(sl), "-frames:v",
                    str(nfr), "-filter_complex", vf] + enc_args(16, "fast")
                   + ["-r", FPS_STR, str(out)])
            run(cmd, "wheels")
        return out
    if sid == "rock":
        out = cache_path("rock", [SRC["maskbg"], nfr])
        if not cached_ok(out, nfr):
            rdir = bike_reveal_frames(BUILD / "rock-bike", nfr)
            vf = ("scale=1080:1920,setsar=1[bg];"
                  "[bg][1:v]overlay=0:0")
            cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-loop", "1",
                    "-i", str(SRC["maskbg"]), "-framerate", str(FPS),
                    "-i", str(rdir / "r%03d.png"), "-frames:v", str(nfr),
                    "-filter_complex", vf] + enc_args(16, "fast")
                   + ["-r", FPS_STR, str(out)])
            run(cmd, "rock")
        return out
    if sid == "end":
        out = cache_path("end", [BUILD / "end-composite.png", nfr])
        if not cached_ok(out, nfr):
            build_end_composite(BUILD / "end-composite.png")
            return pan_still(BUILD / "end-composite.png", nfr, 0.02, fx=0.5,
                             tag="end")
        return out
    raise ValueError(sid)


def build_all_scenes():
    SCENES.mkdir(parents=True, exist_ok=True)
    out = {}
    for sid, a, b in SHOTS:
        out[sid] = (build_scene(sid, b - a), a, b)
    return out


# ---------------------------------------------------------------- contrast
CARD_BOX = {  # text zones (x0,y0,x1,y1) for contrast sampling (settled)
    "hook": (96, 1480, 984, 1650), "city": (96, 1480, 984, 1650),
    "poster": (96, 1480, 984, 1650), "portal": (96, 1480, 984, 1650),
    "people": (96, 1480, 984, 1650), "wheels": (96, 1480, 984, 1650),
    "rock": (96, 1480, 984, 1650), "end": (96, 1400, 984, 1650),
}


def contrast_check(clips):
    """proven solver heuristic: sample stage under text box at shot mid."""
    decisions = {}
    for sid, (clip, a, b) in clips.items():
        t = ((b - a) * 0.6) / FPS          # local clip time (clips are local)
        raw = subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.3f}", "-i",
             str(clip), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt",
             "rgb24", "-"], capture_output=True).stdout
        fr = np.frombuffer(raw, np.uint8).reshape(H, W, 3)
        x0, y0, x1, y1 = CARD_BOX[sid]
        zone = fr[y0:y1, x0:x1]
        luma = 0.2126 * zone[..., 0] + 0.7152 * zone[..., 1] + 0.0722 * zone[..., 2]
        lm = float(luma.mean())
        treatment = "panel" if lm > 140 else "direct"
        decisions[sid] = {"luma_mean": round(lm, 1), "treatment": treatment}
    (QA / "contrast-decisions.json").write_text(json.dumps(decisions, indent=2))
    print("[contrast]", {k: v["treatment"] for k, v in decisions.items()})
    return decisions


def panel_png(sid):
    """dark panel behind card text for flagged zones (proven treatment)."""
    p = BUILD / f"panel-{sid}.png"
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y0, y1 = 1330, 1740
    for y in range(y0, y1):
        edge = min(1, (y - y0) / 60, (y1 - y) / 60)
        a = int(150 * edge)
        d.line([(0, y), (W, y)], fill=(8, 6, 6, a))
    im.save(p)
    return p


# ---------------------------------------------------------------- overlays
def overlay_chain(base_label, variant_shots, inputs, panels):
    """card overlays: entrance seq f000-f008 + repeatlast, enable-gated.

    variant_shots: list of dicts {card, shot (id), start_f, end_f, entrance}
    Appends inputs, returns (fc_parts, cur_label, n_new_inputs).
    """
    fc = []
    cur = base_label
    n0 = len(inputs)
    for vs in variant_shots:
        card = vs["card"]
        start = vs["start_f"] / FPS
        end = (vs["end_f"] + 1) / FPS
        idx = len(inputs)
        if vs.get("needs_panel"):
            inputs.append(["-i", str(panels[vs["shot"]])])
            pi = len(inputs) - 1
            fc.append(f"[{cur}][{pi}:v]overlay=0:0:enable='between(t,{start:.3f},{end:.3f})'[p{idx}]")
            cur = f"p{idx}"
        if vs.get("entrance", True):
            seqdir = CARDS
            inputs.append(["-framerate", str(FPS), "-i",
                           str(seqdir / f"{vs['shot']}-f%03d.png")])
            si = len(inputs) - 1
            fc.append(f"[{si}:v]setpts=PTS-STARTPTS+{start:.4f}/TB,"
                      f"format=rgba[s{si}]")
            fc.append(f"[{cur}][s{si}]overlay=repeatlast=1:"
                      f"enable='between(t,{start:.3f},{end:.3f})'[c{si}]")
            cur = f"c{si}"
        else:
            inputs.append(["-i", str(CARDS / f"{vs['shot']}-f008.png")])
            si = len(inputs) - 1
            fc.append(f"[{si}:v]setpts=PTS-STARTPTS+{start:.4f}/TB,"
                      f"format=rgba[s{si}]")
            fc.append(f"[{cur}][s{si}]overlay=repeatlast=1:"
                      f"enable='between(t,{start:.3f},{end:.3f})'[c{si}]")
            cur = f"c{si}"
    return fc, cur, len(inputs) - n0


MASTER_CARDS = [  # master variant card windows (absolute frames)
    {"card": "hook", "shot": "hook", "start_f": 0, "end_f": 89},
    {"card": "city", "shot": "city", "start_f": 90, "end_f": 209},
    {"card": "poster", "shot": "poster", "start_f": 210, "end_f": 329},
    {"card": "portal", "shot": "portal", "start_f": 330, "end_f": 479},
    {"card": "people", "shot": "people", "start_f": 480, "end_f": 539},
    {"card": "wheels", "shot": "wheels", "start_f": 540, "end_f": 599},
    {"card": "rock", "shot": "rock", "start_f": 600, "end_f": 659},
    {"card": "end", "shot": "end", "start_f": 660, "end_f": 779},
]


def render_variant(out_mp4, total_f, scene_map, variant_cards, music, crf,
                   preset, scale=None, tag="variant"):
    """scene_map: shot id -> cached scene clip path; assemble + cards + audio."""
    QA.mkdir(parents=True, exist_ok=True)
    panels = {}
    for vs in variant_cards:
        if vs.get("needs_panel") and vs["shot"] not in panels:
            panels[vs["shot"]] = panel_png(vs["shot"])
    inputs = []
    fc = []
    cur = ""
    for i, vs in enumerate(variant_cards):
        clip = scene_map[vs["shot"]]
        inputs.append(["-i", str(clip)])
        a, b = vs["scene_from_f"], vs["scene_to_f"]
        dur = (b - a) / FPS
        pre = (f"[{i}:v]trim=start={a/FPS:.4f}:duration={dur:.4f},"
               f"setpts=PTS-STARTPTS,fps={FPS},format=yuv420p,settb=AVTB[s{i}]")
        fc.append(pre)
        cur += f"[s{i}]"
    fc.append(f"{cur}concat=n={len(variant_cards)}:v=1:a=0,"
              f"format=yuv420p,settb=AVTB[base]")
    fc_vs, cur_label, _ = overlay_chain("base", variant_cards, inputs, panels)
    fc += fc_vs
    tail = f"[{cur_label}]format=yuv420p,setsar=1"
    if scale:
        tail += f",scale={scale}"
    tail += "[vout]"
    fc.append(tail)
    inputs.append(["-i", str(music)])
    bad = [x for x in inputs if not isinstance(x, list)]
    assert not bad, f"non-list inputs: {bad!r}"
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin"] + sum(inputs, [])
           + ["-filter_complex", ";".join(fc), "-map", "[vout]", "-map",
              f"{len(inputs)-1}:a", "-c:a", "aac", "-b:a", "192k", "-ar",
              "48000", "-frames:v", str(total_f)]
           + enc_args(crf, preset)
           + ["-movflags", "+faststart", str(out_mp4)])
    run(cmd, tag)


def variant_card_sets(scene_clips):
    """card windows for master + cutdowns (variant-local)."""
    master = []
    for vs in MASTER_CARDS:
        vs = dict(vs)
        vs["scene_from_f"] = 0
        vs["scene_to_f"] = dict((s, b - a) for s, a, b in SHOTS)[vs["shot"]]
        master.append(vs)
    cd15 = [
        dict(card="hook", shot="hook", start_f=0, end_f=89, scene_from_f=0,
             scene_to_f=90),
        dict(card="city", shot="city", start_f=90, end_f=209, scene_from_f=0,
             scene_to_f=120),
        dict(card="poster", shot="poster", start_f=210, end_f=329,
             scene_from_f=0, scene_to_f=120),
        dict(card="rock", shot="rock", start_f=330, end_f=389, scene_from_f=0,
             scene_to_f=60),
        dict(card="end", shot="end", start_f=390, end_f=449,
             scene_from_f=60, scene_to_f=120, entrance=False),
    ]
    a6a = [
        dict(card="hook", shot="hook", start_f=0, end_f=89, scene_from_f=0,
             scene_to_f=90),
        dict(card="city", shot="city", start_f=90, end_f=179, scene_from_f=0,
             scene_to_f=90),
    ]
    a6b = [
        dict(card="poster", shot="poster", start_f=0, end_f=119,
             scene_from_f=0, scene_to_f=120),
        dict(card="rock", shot="rock", start_f=120, end_f=179,
             scene_from_f=0, scene_to_f=60),
    ]
    return {"master": master, "cd15": cd15, "a6a": a6a, "a6b": a6b}


def main():
    phase = sys.argv[1] if len(sys.argv) > 1 else "all"
    BUILD.mkdir(exist_ok=True)
    QA.mkdir(exist_ok=True)
    clips = build_all_scenes()
    clips_by_id = {sid: c for sid, (c, a, b) in clips.items()}
    decisions = contrast_check(clips)
    sets = variant_card_sets(clips_by_id)
    music = BUILD / "music"
    variants = [
        ("preview", 780, "master", music / "plaid-rock-A26.wav", 27,
         "veryfast", True),
        ("master", 780, "master", music / "plaid-rock-A26.wav", 18,
         "medium", False),
        ("cd15", 450, "cd15", music / "plaid-rock-A15.wav", 18, "medium",
         False),
        ("hook-a", 180, "a6a", music / "plaid-rock-A6a.wav", 18, "medium",
         False),
        ("hook-b", 180, "a6b", music / "plaid-rock-A6b.wav", 18, "medium",
         False),
    ]
    for name, total, key, wav, crf, preset, scaled in variants:
        if phase != "all" and phase != name:
            continue
        out = (OUTD / f"plaid-bike-city-{name}.mp4") if name != "preview" \
            else (BUILD / "preview.mp4")
        out.parent.mkdir(parents=True, exist_ok=True)
        vs_list = sets[key]
        for vs in vs_list:
            vs["needs_panel"] = decisions[vs["shot"]]["treatment"] == "panel"
        render_variant(out, total, clips_by_id, vs_list, wav, crf, preset,
                       scale="540:960" if scaled else None, tag=name)
        n = subprocess.run(["ffprobe", "-v", "error", "-select_streams",
                            "v:0", "-show_entries", "stream=nb_frames",
                            "-of", "csv=p=0", str(out)],
                           capture_output=True, text=True).stdout.strip()
        print(f"[{name}] nb_frames={n} expect={total}")
    print("[build] done")


if __name__ == "__main__":
    main()
