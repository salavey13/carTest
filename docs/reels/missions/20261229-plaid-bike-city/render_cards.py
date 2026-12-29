#!/usr/bin/env python3
"""render_cards.py — PLAID card renderer (executor adaptation of mission render.py).

Contract (EXECUTION.md 3/4): reuse the tested portable card renderer, adapt
only if needed. Adaptation here: inject the pinned brand font
(TT Interphases Pro Trial ExtraBold — the proven rock-poster brand face,
public/fonts/) via runtime @font-face so typography parity is achieved
instead of the DejaVu fallback. All canonical contract assertions kept:
frame 0 fully transparent, 96px horizontal margins, bottom <= 1650,
no horizontal overflow, settled-frame pixel determinism, sha256 manifest.

Outputs mission-local build/cards/<shot>-f###.png (entrance 0-8 + settled 30).
"""
import argparse
import base64
import hashlib
import json
import platform
from pathlib import Path

from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent
BRAND_TTF = Path("/home/z/my-project/cartest/public/fonts/"
                 "TT Interphases Pro Trial ExtraBold.ttf")


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def brand_style():
    b64 = base64.b64encode(BRAND_TTF.read_bytes()).decode()
    return f"""
@font-face {{
  font-family: 'BrandXB';
  src: url(data:font/ttf;base64,{b64}) format('truetype');
  font-weight: 400; font-style: normal;
}}
body, #kicker, #headline, #foot, .line {{ font-family: 'BrandXB', 'DejaVu Sans', sans-serif; }}
#headline, #foot {{ font-weight: 400; }}
#kicker {{ font-weight: 400; }}
"""


def detect_chromium():
    import glob
    for pat in ("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome",):
        hits = sorted(glob.glob(str(Path(pat).expanduser())))
        if hits:
            return hits[-1]
    return None


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", type=Path, default=HERE / "build" / "cards")
    p.add_argument("--samples", action="store_true",
                   help="also render entrance frames 0,4,8")
    p.add_argument("--executable", default=None)
    a = p.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    exe = a.executable or detect_chromium()
    s = json.loads((HERE / "scenario.json").read_text())
    assert s["durationFrames"] == 780
    assert s["shots"][0]["start"] == 0 and s["shots"][-1]["end"] == 780
    assert all(x["end"] == y["start"]
               for x, y in zip(s["shots"], s["shots"][1:]))
    records = []
    with sync_playwright() as pw:
        browser = (pw.chromium.launch(executable_path=exe) if exe
                   else pw.chromium.launch())
        try:
            page = browser.new_page(viewport={"width": 1080, "height": 1920},
                                    device_scale_factor=1)
            page.set_content((HERE / "cards.html").read_text())
            page.add_style_tag(content=brand_style())
            page.evaluate("document.fonts.ready")
            loaded = page.evaluate(
                "document.fonts.check('40px BrandXB')")
            assert loaded, "brand font failed to load in Chromium"
            for shot in s["shots"]:
                frames = list(range(0, 9)) + [30] if a.samples else [30]
                for f in frames:
                    page.evaluate("([id,f])=>window.renderCard(id,f)",
                                  [shot["card"], f])
                    name = shot["id"] + (f"-f{f:03d}" if a.samples else "") + ".png"
                    path = a.out / name
                    page.screenshot(path=str(path), omit_background=True)
                    im = Image.open(path).convert("RGBA")
                    assert im.size == (1080, 1920)
                    if f == 30:
                        boxes = page.evaluate("""()=>[...document.querySelectorAll('#headline .line,#kicker,#foot')].filter(e=>e.textContent).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,x:r.x,y:r.y,right:r.right,bottom:r.bottom}})""")
                        assert all(b['x'] >= 96 and b['right'] <= 984
                                   and b['y'] >= 120 and b['bottom'] <= 1650
                                   for b in boxes), (name, boxes)
                        assert page.locator('#headline').evaluate(
                            '(e)=>e.scrollWidth<=e.clientWidth'), \
                            name + ' horizontal overflow'
                    alpha = im.getchannel("A")
                    if f == 0:
                        assert alpha.getextrema() == (0, 0), name
                    else:
                        assert alpha.getbbox() is not None, name
                    if f == 30:
                        again = a.out / (name + ".tmp.png")
                        page.screenshot(path=str(again), omit_background=True)
                        assert ImageChops.difference(
                            im, Image.open(again).convert("RGBA")
                        ).getbbox() is None, name + " nondeterministic"
                        again.unlink()
                    records.append({"shot": shot["id"], "local_frame": f,
                                    "path": name, "sha256": sha(path),
                                    "alpha_bbox": alpha.getbbox()})
        finally:
            browser.close()
    manifest = {
        "renderer": "render_cards.py (mission render.py adaptation)",
        "font": {
            "family": "BrandXB = TT Interphases Pro Trial ExtraBold",
            "source": "cartest/public/fonts/TT Interphases Pro Trial ExtraBold.ttf",
            "sha256": sha(BRAND_TTF),
            "fallback": "DejaVu Sans (system)",
            "note": ("brand-font parity achieved per EXECUTION 4; face is the "
                     "pinned brand face of the proven rock-poster engine"),
        },
        "environment": {
            "browser": "Chromium via Playwright (mission pins Playwright 1.57)",
            "platform": platform.platform(),
            "python": platform.python_version(),
            "no_cross_machine_pixel_determinism_claim": True,
        },
        "cards": records,
    }
    (a.out / "render-manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"PASS: {len(records)} PNGs, {len(s['shots'])} cards; "
          f"brand font loaded; pixel determinism verified on settled frames")


if __name__ == "__main__":
    main()
