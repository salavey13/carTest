#!/usr/bin/env python3
"""bikecity_facts.py — single source of truth for mission 20261229-bike-city-new-year.

Contract: docs/reels/missions/20261229-bike-city-new-year/EXECUTION-CONTRACT.json (aa1abe6)
Story: BIKE CITY — NEW YEAR ROCK NIGHT teaser, four acts
(intrigue -> partial explanation -> explanation -> satisfactory reveal).
Event facts snapshotted from Supabase `cars` (fresh 2026-12-30, server key read
at build time, never stored here):
  id=bike-city-new-year-rock  type=event  event_status=published
  title=НОВОГОДНИЙ РОК · BIKE CITY  location=Большая Покровская, 20, Нижний Новгород
  ticket_price_rub=0 (free entry)  booking_enabled=true  occurrences: NONE
=> date/time/programme UNVERIFIED -> omitted from the reel (contract omitUnverified).
"""
import hashlib, json, os, subprocess

REPO = "/home/z/my-project/cartest"
MISSION = f"{REPO}/docs/reels/missions/20261229-bike-city-new-year"
EXEC = f"{MISSION}/execution-bikecity-ny"
OUT = "/home/z/my-project/work/bikecity-ny"
PRECOOK = "/home/z/my-project/work/precook"
FRESH = "/home/z/my-project/work/bikecity-fresh"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
SRC_PHOTO = "/home/z/my-project/upload/17985866435874951594485302170514.png"
CARPIX = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city"
SITE = "https://v0-car-test.vercel.app"

# ── measured audio anchors — reused from mission 20261231-winter-irbis-reel-b ──
# (audio sha256 identical -> analysis cache valid per HANDOFF "Cache audio
#  analysis by hash/window"; boundaries re-snapped to THIS story below)
S = 24.5            # window start (video t=0)
KICK = 26.831       # first strong low-band hit (video 2.331)
VOCAL = 26.796      # vocal onset 0.035s BEFORE kick
B = 0.6618          # measured beat, 90.7 BPM (trap; hats 1/8 = 0.3309)
EIGHTH = round(B / 2, 4)
FPS = 30
EC_HOLD = 4.020     # >= 120 frames QR hold
TOTAL = 22.553      # inside contract durationTarget [22, 25]

# ── verified destinations (probed live 200 on 2026-12-30) ──
# v2 (boss review 2026-12-30): QR must point to the WEB APP deep link,
# not the site — probed HTTP 200.
QR_URL = "https://t.me/oneBikePlsBot/bikecity"
FALLBACK_URL = f"{SITE}/bike-city"
TG_CONTACT = "https://t.me/oneBikePlsBot/bikecity"   # from BikeCityLanding.tsx source
QR_CAPTION = "T.ME/ONEBIKEPLSBOT/BIKECITY"

# ── official event poster (carpix bike-city/image_13.jpg) ──
# Shows «НОВЫЙ ГОД РОК-НОЧЬ» + date 01.01.2027 — official business asset;
# the ONLY source of the date (Supabase snapshot still has no occurrences —
# master must sync; provenance documented in source-compliance.md).
POSTER_URL = f"{CARPIX}/image_13.jpg"
POSTER = f"{FRESH}/poster.webp"
POSTER_1080 = f"{FRESH}/poster-1080.png"      # 1080x1917 LANCZOS+unsharp
POSTER_DATE = "01.01.2027"                    # as printed on the official poster

# ── event snapshot (fresh, 2026-12-30) ──
EVENT = dict(
    id="bike-city-new-year-rock", type="event", event_status="published",
    title="НОВОГОДНИЙ РОК · BIKE CITY",
    location="Большая Покровская, 20, Нижний Новгород",
    ticket_price_rub=0, booking_enabled=True,
    occurrences=None,                      # none in specs -> date/time omitted
    omit_unverified=["date", "time", "programme"],
    verified_claims=["ВХОД СВОБОДНЫЙ", "БРОНЬ СТОЛОВ ОТКРЫТА", "БОЛЬШАЯ ПОКРОВСКАЯ, 20"],
)

# ── plates ──
INTRO_BG = f"{PRECOOK}/intro-stage.webp"          # sha b51d08a0… == precook manifest ✓
MID_BG = f"{OUT}/mid-stage-v2.webp"               # built from boss-attached photo
HERO = f"{FRESH}/hero.webp"
STAGE = f"{FRESH}/stage.webp"
BAR = f"{FRESH}/bar.webp"
CROWD = f"{FRESH}/crowd.webp"
LOGO = f"{FRESH}/bike-city-logo.png"

# ── cut map: eighth-grid T(k) = r30(KICK - S + k*EIGHTH), snapped to flux ──
def r30(t):
    return round(t * FPS) / FPS

GRID = {name: k for name, k in [
    ("kick", 0), ("intro_exit", 2), ("b1_exit", 8), ("c1_exit", 14),
    ("c2_exit", 20), ("mid_entry", 27), ("mid_exit", 30),
    ("e1_exit", 36), ("e2_exit", 42), ("ec_entry", 49)]}

# sanctioned copy (HANDOFF timeline only — no invented lines)
COPY = dict(
    intro_l1="ЭТО БУДЕТ", intro_l2="ГРОМКО.", intro_kicker="BIKE CITY / NEW YEAR",
    b="НЕ ПРОСТО НОЧЬ.", c1="НОВЫЙ ГОД", c2="В |BIKE CITY|",
    mid_l1="РОК.", mid_l2="НОВЫЙ ГОД.", mid_kicker="BIKE CITY",
    e1="НОВОГОДНЯЯ", e2="РОК-НОЧЬ.",
    ec_kicker="НОВОГОДНИЙ РОК · BIKE CITY",
    ec_cta="УЗНАТЬ ПОДРОБНОСТИ",
    ec_fact1="ВХОД СВОБОДНЫЙ · БРОНЬ СТОЛОВ ОТКРЫТА",
    ec_fact2="БОЛЬШАЯ ПОКРОВСКАЯ, 20 · НИЖНИЙ НОВГОРОД",
    ec_tg="СВЯЗЬ · T.ME/ONEBIKEPLSBOT/BIKECITY",
)

ACCENT_HEX = "#F04438"          # contract accent
ACCENT_BGR = "3844F0"           # ASS BGR for the same red

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

def git_revision():
    head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=REPO,
                          capture_output=True, text=True).stdout.strip()
    files = ["docs/reels/missions/20261229-bike-city-new-year/EXECUTION-CONTRACT.json",
             "docs/reels/missions/20261229-bike-city-new-year/HANDOFF.md",
             "app/bike-city/page.tsx",
             "app/franchize/[slug]/landing/BikeCityLanding.tsx"]
    out = {"commit": head}
    for f in files:
        out[f] = sha256(os.path.join(REPO, f))[:16]
    return out

def input_hashes():
    h = dict(audio=sha256(SRC_MP3), boss_stage_photo=sha256(SRC_PHOTO),
             intro_stage_webp=sha256(INTRO_BG),
             poster_1080=sha256(POSTER_1080) if os.path.exists(POSTER_1080) else None)
    for name, p in [("hero", HERO), ("stage", STAGE), ("bar", BAR),
                    ("crowd", CROWD), ("logo", LOGO), ("poster", POSTER)]:
        h[f"carpix_{name}"] = sha256(p)
    h["mid_stage_v2_built"] = sha256(MID_BG) if os.path.exists(MID_BG) else None
    return h

def write_gate_a_jsons(cut_map=None):
    os.makedirs(MISSION, exist_ok=True)
    rev, ih = git_revision(), input_hashes()

    scenario = {
        "mission": "20261229-bike-city-new-year",
        "title": "BIKE CITY — NEW YEAR ROCK NIGHT (teaser, four acts)",
        "format": "1080x1920@30 H264 High yuv420p tv/bt709 faststart, AAC",
        "duration_target_s": [22, 25], "planned_total_s": TOTAL,
        "story_acts": [
            dict(act="INTRIGUE", window_s=[0.0, "intro_exit@~3.0"],
                 copy="ЭТО БУДЕТ / ГРОМКО. (+kicker BIKE CITY / NEW YEAR)",
                 visual="precook intro-stage.webp (sha verified vs manifest), lower-42% scrim",
                 motion="drift zoom 0.045; 0.18s light-reveal + 0.30s rise/wipe title entrance"),
            dict(act="PARTIAL EXPLANATION", window_s=["~3.0", "~7.0"],
                 copy="НЕ ПРОСТО НОЧЬ.",
                 visual="stage.webp light-sweep pan -> crowd.webp push",
                 motion="L->R sweep pan; stack-right break lands ON beat intro_exit"),
            dict(act="PARTIAL->EXPLANATION", window_s=["~7.0", "mid_entry@~11.27"],
                 copy="НОВЫЙ ГОД / В BIKE CITY (accent red)",
                 visual="bar.webp -> hero.webp crop pan",
                 motion="stack-left on beat; pan on eighth-grid cuts"),
            dict(act="MID THUMBNAIL (narrative hinge)", window_s=["~11.27", "~12.27"],
                 copy="РОК. / НОВЫЙ ГОД. (+kicker BIKE CITY)",
                 visual="mid-stage-v2.webp — built from boss-attached authentic stage photo, red-black lower field",
                 motion="single punch-in on measured accent, hard-cut entry (no white flash), hold 1.0s"),
            dict(act="EXPLANATION", window_s=["~12.27", "~18.53"],
                 copy="НОВОГОДНЯЯ / РОК-НОЧЬ.",
                 visual="stage.webp alt crop -> bar.webp alt crop -> crowd.webp reprise",
                 motion="hard cuts on eighth grid; alternate pan directions"),
            dict(act="SATISFACTORY REVEAL", window_s=["~18.53", "22.553"],
                 copy="УЗНАТЬ ПОДРОБНОСТИ + verified deep-link QR",
                 visual="hero.webp endcard (strongest shot), xfade 0.24 breath entry",
                 motion="QR hold 4.02s (>=120 frames), facts from fresh snapshot only"),
        ],
        "event_facts_shown": EVENT,
        "excluded": {
            "date/time/programme": "no occurrences in fresh snapshot -> omitUnverified per contract",
            "tickets/registration CTA": "brief: do not promise tickets or registration",
            "generated poster with invented date/time": "rejected by master — never reused",
            "venue logo": "omitted to avoid implying confirmed venue endorsement in private review",
        },
        "source_revision": rev,
    }

    assets = {
        "inventory": ih,
        "policy": ("intro-stage.webp = precook plate, sha matches precook manifest "
                   "(b51d08a0…) -> durable, committed; mid-stage-v2.webp = deterministic "
                   "1080x1920 plate built from boss-attached stage photo "
                   "(941x1672, sha cb49e1b2…), committed with built-sha recorded; "
                   "contract placeholder sha 7e1f56fa… refers to master's unreleased v2 — "
                   "byte-exact match impossible, deviation documented in EXECUTION-REPORT.md; "
                   "carpix media re-fetched fresh (requireFreshSnapshot)"),
        "carpix_source": CARPIX,
    }

    audio = {
        "file": os.path.basename(SRC_MP3),
        "sha256": ih["audio"],
        "duration_s": 201.22,
        "source_window": [S, round(S + TOTAL, 3)],
        "anchors": dict(window_start=S, kick=KICK, vocal=VOCAL,
                        vocal_minus_kick=round(VOCAL - KICK, 3),
                        beat_s=B, bpm=round(60 / B, 1), hats_eighth=EIGHTH),
        "selection": ("hash matches reel-b analysis cache -> grid reused, boundaries "
                      "re-snapped to THIS four-act story on the eighth grid; "
                      "0-2.33s restrained intro tail under intro card, kick+vocal at "
                      "first cut, sustained verse through acts, endcard on held phrase"),
        "rights": ("commercial track (Hanumankind ft. Kalmi — Big Dawgs); rights not "
                   "verified for public distribution => PRIVATE REVIEW ONLY "
                   "(contract audio.publicRightsVerified=false)"),
        "master_rules": ("ONE continuous window, trimmed once, 3ms head ramp, no restarts, "
                         "no splices, loudnorm -14 LUFS linear two-pass, 0.9s tail fade"),
    }

    focus = {
        "motion_rules": ("motivated motion only: drift zoom on cards, pan sweeps on "
                         "venue shots, punch-in on measured mid accent, hard cuts on "
                         "eighth grid, xfade breath into QR; zero static scenes"),
        "scenes": [
            dict(scene="intro", motion="drift zoom 0.045 + title rise/wipe + kicker fade"),
            dict(scene="stageB", motion="L->R sweep pan 0.10 width"),
            dict(scene="crowdB", motion="push-in 0.07"),
            dict(scene="barC", motion="R->L pan 0.08 + stack-left entry"),
            dict(scene="heroC", motion="crop pan up 0.06"),
            dict(scene="mid", motion="punch-in 0.05 in 0.20s then drift 0.02; hard cut in/out"),
            dict(scene="stageE", motion="L->R pan 0.08 (alt crop)"),
            dict(scene="barE", motion="zoom-out 0.06"),
            dict(scene="crowdE", motion="push 0.07 reprise"),
            dict(scene="endcard", motion="xfade 0.24 in; QR hold >= 120 frames"),
        ],
        "bookend": ("act-1 «ЭТО БУДЕТ ГРОМКО.» answered by reveal «УЗНАТЬ ПОДРОБНОСТИ» "
                    "on the loudest recurring shot (hero)"),
    }

    if cut_map:
        json.dump(cut_map, open(f"{OUT}/beat-map-bikecity.json", "w"),
                  ensure_ascii=False, indent=1)

    for name, obj in [("scenario.json", scenario), ("assets.json", assets),
                      ("audio.json", audio), ("focus-plans.json", focus)]:
        with open(os.path.join(MISSION, name), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)
        print("wrote", name)

if __name__ == "__main__":
    write_gate_a_jsons()
