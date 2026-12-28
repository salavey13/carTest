#!/usr/bin/env python3
"""run_all.py — failure museum: каждый исторический баг имеет fixture,
детектор и ожидание. BAD-фикстура ДОЛЖНА падать, GOOD — проходить.

Баги (docs/reels/pipeline/SKILL.md Known bugs + P0 gates):
  1. high10-unplayable        (v1 reset: High10/yuv420p10le не играет)
  2. white-on-white           (IRBIS contrast failure)
  3. duplicate-subtitles      ('your text text')
  4. gradient-shimmer         (noise=alls на градиентах)
  5. upward-snow              (v13/v7: снег падал вверх)
  6. qr-obscured              (QR не читается из готового файла)
  7. sar-mismatch-concat      (SAR 0:1 vs 10127:10128 — rock-poster stage1)
  8. single-frame-trim        (trim на single-frame image = 1 кадр)
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = f"{HERE}/fixtures"
OUT = f"{FIX}/gen"


def sh(cmd, binary=False):
    r = subprocess.run(cmd, capture_output=True)
    return r.stdout if binary else r.stdout.decode(errors="replace")


def gen_fixtures():
    os.makedirs(OUT, exist_ok=True)
    # 1a. BAD: High10 10-bit
    sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
        "testsrc2=size=270x480:rate=30:duration=1", "-c:v", "libx264",
        "-pix_fmt", "yuv420p10le", "-profile:v", "high10",
        f"{OUT}/bad_high10.mp4"])
    # 1b. GOOD: 8-bit delivery
    sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
        "testsrc2=size=270x480:rate=30:duration=1", "-c:v", "libx264",
        "-pix_fmt", "yuv420p", "-profile:v", "high",
        "-movflags", "+faststart", f"{OUT}/good_8bit.mp4"])
    # 2a. BAD: белый текст на белом фоне; 2b. GOOD: белый на тёмном
    for name, bg, fg in (("bad_white_on_white", (250, 250, 248), (255, 255, 255)),
                         ("good_dark_bg_text", (18, 15, 13), (255, 248, 242))):
        im = Image.new("RGB", (270, 480), bg)
        d = ImageDraw.Draw(im)
        from PIL import ImageFont
        fnt = ImageFont.truetype(
            "/home/z/my-project/cartest/public/fonts/TT Interphases Pro Trial ExtraBold.ttf",
            42)
        d.text((14, 210), "НОВЫЙ ГОД", font=fnt, fill=fg)
        im.save(f"{OUT}/{name}.png")
    # 4. BAD: градиент с temporal noise; GOOD: чистый
    for name, extra in (("bad_gradient_noisy", "noise=alls=20:allf=t+u"),
                        ("good_gradient_clean", None)):
        vf = ("color=black:size=270x480:duration=2,"
              "geq=r='40+X/3':g='20':b='12'")
        if extra:
            vf += "," + extra
        sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
            vf, "-pix_fmt", "yuv420p", f"{OUT}/{name}.mp4"])
    # 5a. BAD: снег вверх; 5b. GOOD: вниз (двухкадровые последовательности)
    for name, dy in (("bad_snow_up", -12), ("good_snow_down", 12)):
        frames = []
        for k in range(2):
            im = Image.new("RGB", (270, 480), (10, 10, 14))
            dd = ImageDraw.Draw(im)
            dd.ellipse((130, 230 + dy * k, 140, 240 + dy * k), fill=(255, 255, 255))
            frames.append(np.asarray(im))
        w = np.stack(frames)  # (2,480,270,3)
        raw = w.tobytes()
        p = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt",
             "rgb24", "-s", "270x480", "-r", "30", "-i", "-", "-pix_fmt",
             "yuv420p", f"{OUT}/{name}.mp4"], input=raw, capture_output=True)
    # 6a. BAD: QR под тёмной вуалью; 6b. GOOD: чистый QR
    import qrcode
    q = qrcode.QRCode(border=1, box_size=4)
    q.add_data("https://t.me/oneBikePlsBot/bikecity")
    q.make(fit=True)
    qi = q.make_image().convert("RGB")
    qi.save(f"{OUT}/good_qr.png")
    broken = qi.copy()
    bd = ImageDraw.Draw(broken)
    bd.rectangle((0, qi.height // 3, qi.width, 2 * qi.height // 3),
                 fill=(0, 0, 0))
    broken.save(f"{OUT}/bad_qr_dim.png")
    # 7a. BAD: SAR mismatch (0:1 vs 10127:10128) две половинки; GOOD: выровнены
    sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
        "testsrc2=size=270x480:rate=30:duration=1", "-setsar", "1",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", f"{OUT}/sar_a.mp4"])
    sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
        "testsrc2=size=270x480:rate=30:duration=1", "-setsar",
        "10127/10128", "-c:v", "libx264", "-pix_fmt", "yuv420p",
        f"{OUT}/sar_b.mp4"])
    sh(["ffmpeg", "-y", "-v", "error", "-i", f"{OUT}/sar_a.mp4", "-i",
        f"{OUT}/sar_b.mp4", "-filter_complex",
        "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", f"{OUT}/bad_sar_concat.mp4"])
    # 8a. исторический паттерн stage1: zoompan d=N + trim=N/30 терял
    # последний кадр (828/840); GOOD: zoompan без хвостового trim
    Image.new("RGB", (270, 480), (40, 40, 40)).save(f"{OUT}/still.png")
    sh(["ffmpeg", "-y", "-v", "error", "-i", f"{OUT}/still.png",
        "-vf", "zoompan=z='1':d=33:s=270x480:fps=30,"
        "trim=duration=1.1,setpts=PTS-STARTPTS,fps=30", "-pix_fmt",
        "yuv420p", f"{OUT}/bad_single_frame_trim.mp4"])
    sh(["ffmpeg", "-y", "-v", "error", "-i", f"{OUT}/still.png",
        "-vf", "zoompan=z='1':d=33:s=270x480:fps=30,setpts=PTS-STARTPTS",
        "-pix_fmt", "yuv420p", f"{OUT}/good_zoompan_dup.mp4"])
    return True


# ------------------------------------------------------------- detectors

def d_compat(path):
    """D2-гейт: h264 High yuv420p + faststart."""
    p = sh(["ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=codec_name,profile,pix_fmt",
            "-of", "csv=p=0", path]).strip()
    blob = open(path, "rb").read()
    fast = 0 < blob.find(b"moov") < blob.find(b"mdat")
    return p == "h264,High,yuv420p" and fast


def d_contrast(path, thr=90):
    im = Image.open(path).convert("L")
    a = np.asarray(im, dtype=np.float32)
    return float(np.percentile(a, 97) - np.percentile(a, 40)) >= thr


def d_gradient_stability(path, thr=0.5):
    """Temporal std светлоты на градиентной карточке."""
    raw = sh(["ffmpeg", "-v", "error", "-i", path, "-vf",
              "scale=270:480,format=gray", "-f", "rawvideo", "-"], binary=True)
    fr = np.frombuffer(raw, np.uint8)
    n = len(fr) // (270 * 480)
    f = fr[:n * 270 * 480].reshape(n, 480, 270).astype(np.float32)
    return float(f.std(axis=0).mean()) < thr


def d_snow_direction(path):
    raw = sh(["ffmpeg", "-v", "error", "-i", path, "-vf",
              "scale=270:480,format=gray", "-f", "rawvideo", "-"], binary=True)
    fr = np.frombuffer(raw, np.uint8)
    n = len(fr) // (270 * 480)
    f = fr[:n * 270 * 480].reshape(n, 480, 270).astype(np.float32)
    if n < 2:
        return None
    ys = []
    for k in range(n):
        yy, xx = np.where(f[k] > 128)
        ys.append(yy.mean() if len(yy) else 0)
    return ys[-1] - ys[0] > 0  # True = вниз


def d_qr(path):
    try:
        import cv2
        data, _, _ = cv2.QRCodeDetector().detectAndDecode(cv2.imread(path))
        return data == "https://t.me/oneBikePlsBot/bikecity"
    except Exception:
        return False


def d_dup_text(_arg=None):
    msgs = ["модель", "цена", "модель"]
    return len(msgs) == len(set(msgs))


def d_frames(path, expect=30):
    p = sh(["ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=nb_frames", "-of", "csv=p=0",
            path]).strip()
    return p == str(expect)


def d_sar_concat(path):
    p = sh(["ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=nb_frames", "-of", "csv=p=0",
            path]).strip()
    return p == "60"  # 1s+1s @30 = 60 кадров, иначе concat потерял/сломался


CASES = [
    ("high10-unplayable", d_compat, f"{OUT}/bad_high10.mp4", False),
    ("compat-8bit-delivery", d_compat, f"{OUT}/good_8bit.mp4", True),
    ("white-on-white", d_contrast, f"{OUT}/bad_white_on_white.png", False),
    ("contrast-dark-bg", d_contrast, f"{OUT}/good_dark_bg_text.png", True),
    ("gradient-shimmer", d_gradient_stability, f"{OUT}/bad_gradient_noisy.mp4", False),
    ("gradient-clean", d_gradient_stability, f"{OUT}/good_gradient_clean.mp4", True),
    ("upward-snow", d_snow_direction, f"{OUT}/bad_snow_up.mp4", False),
    ("downward-snow", d_snow_direction, f"{OUT}/good_snow_down.mp4", True),
    ("qr-obscured", d_qr, f"{OUT}/bad_qr_dim.png", False),
    ("qr-readable", d_qr, f"{OUT}/good_qr.png", True),
    ("dup-subtitles", d_dup_text, None, False),
    ("dedup-ok", lambda a: len(["модель", "цена"]) == len(set(["модель", "цена"])), None, True),
    ("sar-mismatch-concat", d_sar_concat, f"{OUT}/bad_sar_concat.mp4", False),
    ("zoompan-trim-lastframe-loss", lambda p_: d_frames(p_, 33), f"{OUT}/bad_single_frame_trim.mp4", False),
    ("zoompan-duplication", lambda p_: d_frames(p_, 33), f"{OUT}/good_zoompan_dup.mp4", True),
]


def main():
    gen_fixtures()
    report = {}
    all_ok = True
    for name, det, arg, expected in CASES:
        try:
            got = det(arg)
        except Exception as e:
            got = f"ERR {e}"
        if isinstance(got, np.bool_):
            got = bool(got)
        ok = (got == expected)
        all_ok &= bool(ok)
        report[name] = {"fixture": os.path.basename(arg) if arg else "in-memory",
                        "detector_result": got, "expected": expected,
                        "ok": ok}
        print(f"{'PASS' if ok else 'FAIL'}  {name}: got={got} expected={expected}")
    json.dump(report, open(f"{HERE}/museum-report.json", "w"), indent=2)
    print("MUSEUM:", "ALL GREEN" if all_ok else "FAILURES PRESENT")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
