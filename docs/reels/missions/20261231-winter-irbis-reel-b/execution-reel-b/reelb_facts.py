#!/usr/bin/env python3
"""reelb_facts.py — single source of truth for mission 20261231-winter-irbis-reel-b.
Facts snapshotted from main-root vip-bike landing (app/page.tsx):
  section #winter-sale  -> components/landing/vip-bike/WinterSale.tsx (WINTER_STOCK, 5 items)
  section #irbis        -> components/landing/vip-bike/IrbisDrop.tsx   (IRBIS_STOCK_LIST, 14 items)
Excluded per master brief: BikeShowcase (rental), rental pricing, irbis-sf300-pro-2026 (SOLD OUT).
"""
import hashlib, json, os, subprocess

REPO = "/home/z/my-project/cartest"
MISSION = f"{REPO}/docs/reels/missions/20261231-winter-irbis-reel-b"
ASSETS = f"{MISSION}/assets"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
CARPIX_URL = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix"

# ── measured audio anchors (scripts/reelb_window_scan.py + reelb_deep_dive.py) ──
S = 24.5            # window start (video t=0) — restrained atmospheric tail of intro
KICK = 26.831       # first strong low-band hit (video 2.331) — act 1 -> act 2 break
VOCAL = 26.796      # vocal onset 0.034s BEFORE kick (verse line lands with the drop)
B = 0.6618          # measured beat 90.7 BPM (trap; hats 1/8 = 0.1655)
TARGET_TOTAL = 24.0
EC_HOLD = 4.0

# ── locked hero order: 2 Winter Sale + 2 IRBIS (brief: balanced four-hero sequence) ──
HEROES = [
    dict(id="h1", item="sequence-zero", name="SEQUENCE |ZERO",
         price="800 000 ₽", accent=(240, 68, 68), hex="#F04444",
         chips=["В НАЛИЧИИ · 2 ШТ", "ЭЛЕКТРО СПОРТ"],
         img=f"{ASSETS}/winter/sequence-zero.jpg", studio=False,
         src=f"{CARPIX_URL}/sequence-zero/image_1.jpg"),
    dict(id="h2", item="irbis-sk500-efi", name="IRBIS |SK500 EFI",
         price="528 565 ₽", accent=(34, 211, 238), hex="#22D3EE",
         chips=["В НАЛИЧИИ", "460 см³", "21 л.с.", "до 45 км/ч"],
         img=f"{ASSETS}/irbis/irbis-sk500-efi.jpg", studio=False,
         src=f"{CARPIX_URL}/irbis-sk500-efi/image_916.jpg"),
    dict(id="h3", item="y-volt-surge-v", name="Y-VOLT |SURGE V",
         price="495 000 ₽", accent=(34, 211, 238), hex="#22D3EE",
         chips=["В НАЛИЧИИ · 1 ШТ", "ЭЛЕКТРО ЭНДУРО", "БЕЛЫЙ"],
         img=f"{ASSETS}/winter/y-volt-surge-v.jpg", studio=False,
         src=f"{CARPIX_URL}/y-volt-surge-v/image_1.jpg"),
    dict(id="h4", item="irbis-sk600-pro", name="IRBIS |SK600 PRO",
         price="558 900 ₽", accent=(34, 211, 238), hex="#22D3EE",
         chips=["В НАЛИЧИИ", "622 см³", "22 л.с.", "до 60 км/ч"],
         img=f"{ASSETS}/irbis/irbis-sk600-pro.jpg", studio=False,
         src=f"{CARPIX_URL}/irbis-sk600-pro/image_916.jpg"),
]

# act 4 payoff — flagship returns (the act-1 silhouette answers itself)
REVEAL = dict(id="reveal", item="irbis-sk700-pro", name="IRBIS |SK700 PRO",
              price="583 900 ₽", accent=(34, 211, 238), hex="#22D3EE",
              chips=["ФЛАГМАН PRO", "683 см³", "30 л.с.", "до 60 км/ч"],
              img=f"{ASSETS}/irbis/irbis-sk700-pro.jpg", studio=False,
              src=f"{CARPIX_URL}/irbis-sk700-pro/image_916.jpg",
              line="ЗИМА. НЕ ПАУЗА.")

# breadth tiles — 2 pair scenes × 2 tiles, covers winter/snow + cross/quad classes
PAIRS = [
    (("FALCON GT", f"{ASSETS}/winter/falcon-gt-2026.jpg"),
     ("SF300 PRO ’27", f"{ASSETS}/irbis/irbis-sf300-pro-2027.jpg")),
    (("KTR250", f"{ASSETS}/irbis/irbis-ktr250.jpg"),
     ("ATV 250", f"{ASSETS}/irbis/irbis-atv-250.jpg")),
]
BADGE = "19 МОДЕЛЕЙ В ПРОДАЖЕ"   # landing truth: 5 winter + 14 irbis

QR_URL = "https://t.me/oneBikePlsBot/app"

# ── catalogue breadth actually shown (for compliance report) ──
SHOWN_IDS = ["irbis-sk700-pro", "sequence-zero", "irbis-sk500-efi", "y-volt-surge-v",
             "irbis-sk600-pro", "falcon-gt-2026", "irbis-sf300-pro-2027",
             "irbis-ktr250", "irbis-atv-250"]
EXCLUDED = {
    "irbis-sf300-pro-2026": "SOLD OUT on landing (Распродан) — availability not claimable",
    "BikeShowcase section": "rental assortment — excluded per master brief",
    "rental prices / counts / CTA": "excluded per master brief",
    "old Big Dawgs edit (previous reel source)": "superseded by boss-attached full master",
}

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

def git_revision():
    head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=REPO,
                          capture_output=True, text=True).stdout.strip()
    files = ["app/page.tsx", "components/landing/vip-bike/WinterSale.tsx",
             "components/landing/vip-bike/IrbisDrop.tsx"]
    out = {"commit": head}
    for f in files:
        out[f] = sha256(os.path.join(REPO, f))[:16]
    return out

def image_inventory():
    from PIL import Image
    inv = {}
    for sub in ("winter", "irbis"):
        d = os.path.join(ASSETS, sub)
        for f in sorted(os.listdir(d)):
            p = os.path.join(d, f)
            w, h = Image.open(p).size
            slug = f[:-4]
            inv[f"{sub}/{f}"] = dict(sha256=sha256(p), width=w, height=h,
                                     src_url=f"{CARPIX_URL}/{slug}/" + ("image_1.jpg" if sub == "winter" else "image_916.jpg"))
    c = f"{ASSETS}/winter-campaign.webp"
    w, h = Image.open(c).size
    inv["winter-campaign.webp"] = dict(sha256=sha256(c), width=w, height=h,
                                       src_url=f"{CARPIX_URL}/campaigns/vip-bike-winter-garage-sale.webp")
    return inv

def write_gate_a_jsons():
    os.makedirs(MISSION, exist_ok=True)
    rev = git_revision()
    inv = image_inventory()

    scenario = {
        "mission": "20261231-winter-irbis-reel-b",
        "title": "REEL B — WINTER SALE × IRBIS CATALOGUE DROP",
        "format": "1080x1920@30 H264 High yuv420p tv/bt709 faststart, AAC",
        "target_total_s": TARGET_TOTAL,
        "four_acts": [
            dict(act="INTRIGUE", plan_s=[0.0, "kick@2.331"], copy="КОЕ-ЧТО ЗАЕХАЛО.",
                 visual="dark SK700 PRO silhouette plate + rim light, drift zoom",
                 motion="slow push-in 0.04, text fade-in"),
            dict(act="PARTIAL EXPLANATION", plan_s=["kick@2.331", 7.0],
                 copy="И ЭТО ТОЛЬКО НАЧАЛО. / IRBIS · СНЕГОХОД",
                 visual="SK700 PRO full-bleed 9:16, class teaser only — no price, no model name yet",
                 motion="push-in 0.05; stack-right card break ON the kick; vocal enters during slide"),
            dict(act="EXPLANATION", plan_s=[7.0, "reveal@~17.6"],
                 copy="WINTER GARAGE SALE / IRBIS DROP identity -> 4 hero lower-3rds -> badge",
                 visual="campaign identity plate + 4 heroes (2 winter + 2 irbis, prices+chips) + 2 breadth pairs",
                 motion="alternating stack slides on beat grid 0.6618s; pairs hard-cut on beat"),
            dict(act="SATISFACTORY REVEAL", plan_s=["~17.6", "end"],
                 copy="ЗИМА. НЕ ПАУЗА. -> endcard ВЫБРАТЬ БАЙК + QR",
                 visual="SK700 PRO returns fully identified (act-1 answer), endcard QR 4s hold",
                 motion="xfade fade 0.30 breath into reveal; xfade 0.24 into endcard; snow fades before QR"),
        ],
        "excluded": EXCLUDED,
        "source_revision": rev,
        "sections": {
            "winter-sale": dict(file="components/landing/vip-bike/WinterSale.tsx",
                                heading="Забери свой байк зимой. К весне уже будешь готов.",
                                count="5 мотоциклов"),
            "irbis": dict(file="components/landing/vip-bike/IrbisDrop.tsx",
                          heading="Зимняя техника IRBIS. Снегоходы, квадро, кросс.",
                          count="14 моделей"),
        },
    }

    items = {
        "heroes": [{k: v for k, v in h.items()} for h in HEROES],
        "reveal": REVEAL,
        "pairs": [[dict(name=l[0], img=l[1]), dict(name=r[0], img=r[1])] for l, r in PAIRS],
        "badge": BADGE,
        "facts_source": "main-root landing sale sections (retail showcase, not rental)",
        "availability_claims": "verbatim from landing: В наличии / Под предзаказ / quantity lines",
        "shown_ids": SHOWN_IDS, "excluded": EXCLUDED,
    }

    assets = {"inventory": inv,
              "policy": "product pixels authentic from crew Supabase carpix bucket; plates generated text-free; archive committed in-repo for durability",
              "source_revision": rev}

    audio = {
        "file": os.path.basename(SRC_MP3),
        "sha256": sha256(SRC_MP3),
        "duration_s": 201.18,
        "source_window": [S, round(S + 24.0, 2)],
        "anchors": dict(window_start=S, kick=KICK, vocal=VOCAL,
                        vocal_minus_kick=round(VOCAL - KICK, 3),
                        beat_s=B, bpm=round(60 / B, 1),
                        hats_eighth=round(B / 2, 4)),
        "selection": "boss-supplied attachment supersedes brief audition gate (documented override); "
                     "window chosen by onset-flux scan (scripts/reelb_window_scan.py, reelb_deep_dive.py): "
                     "restrained RMS 0.22 opening -> vocal+kick simultaneous first cut -> sustained verse -> "
                     "natural lift at +17s for act 4",
        "rights": "commercial track (Hanumankind ft. Kalmi — Big Dawgs); rights not verified for public "
                  "distribution => PRIVATE REVIEW ONLY per brief fallback",
        "master_rules": "ONE continuous window, trimmed once, 3ms head ramp, no restarts, no splices, "
                        "loudnorm -14 LUFS, 0.9s tail fade",
    }

    focus = {
        "motion_rules": "motivated motion only: rim light on silhouette, card-break on kick, alternating "
                        "stack slides on beat, hard cuts in breadth, gentle xfades into payoff; no random zoom",
        "scenes": [
            dict(scene="intro", motion="drift zoom 0.04 + rim glow + ASS fade"),
            dict(scene="s2", motion="push 0.05 full-bleed; slide lands on kick, vocal inside slide"),
            dict(scene="s3", motion="campaign plate, static frame + text beats"),
            *[dict(scene=h["id"], motion="stack slide alternate, name partial clip-reveal 330ms, push 0.06")
              for h in HEROES],
            dict(scene="pair1", motion="hard cut on beat, 2 beats hold"),
            dict(scene="pair2", motion="hard cut on beat, 2 beats hold + badge pop"),
            dict(scene="reveal", motion="xfade 0.30 in; name+price+line reveal; push 0.05"),
            dict(scene="endcard", motion="xfade 0.24 in; QR hold >= 120 frames"),
        ],
        "bookend": "act1 silhouette (SK700 PRO) fully answered by act4 reveal",
    }

    for name, obj in [("scenario.json", scenario), ("items.json", items),
                      ("assets.json", assets), ("audio.json", audio),
                      ("focus-plans.json", focus)]:
        with open(os.path.join(MISSION, name), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)
        print("wrote", name)

if __name__ == "__main__":
    write_gate_a_jsons()
