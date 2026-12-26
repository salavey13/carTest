#!/usr/bin/env python3
"""github-boom-radar: score GitHub repos for reuse-before-build decisions.

Searches the GitHub REST API (no deps, urllib), scores each hit:
    log10(stars+1) * freshness * license_bonus * query_match
Verdict: REUSE / STUDY / SKIP. See SKILL.md for the policy.

Usage:
  python3 -I boom_radar.py --query "reels automation vertical video" --top 8
  python3 -I boom_radar.py --topic telegram-mini-app --min-stars 100 --pushed-within 90
"""
import argparse, json, math, os, sys, time
import urllib.parse
import urllib.request

LICENSE_BONUS = {"mit": 1.15, "apache-2.0": 1.15, "bsd-3-clause": 1.1,
                 "bsd-2-clause": 1.1, "isc": 1.05, "unlicense": 1.0}
FRESH_DAYS = {"reuse": 180, "study": 365, "skip": 730}


def api(url: str) -> dict:
    req = urllib.request.Request(url, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "boom-radar",
        **({"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}"}
           if os.environ.get("GITHUB_TOKEN") else {}),
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except Exception as e:  # rate limit / transient
            if attempt == 2:
                sys.exit(f"FAIL: github api: {e}")
            time.sleep(2 * (attempt + 1))


def days_since(iso: str) -> int:
    return max(0, int((time.time() - time.mktime(
        time.strptime(iso[:10], "%Y-%m-%d"))) / 86400))


def freshness(days: int) -> float:
    return max(0.0, 1.0 - days / 900)


def verdict(days: int, license_key: str, match: float) -> str:
    if license_key not in LICENSE_BONUS or days > FRESH_DAYS["skip"]:
        return "SKIP"
    if days <= FRESH_DAYS["reuse"] and match >= 0.8:
        return "REUSE"
    return "STUDY"


def query_match(repo: dict, terms: list) -> float:
    hay = " ".join([repo.get("name", ""), repo.get("description") or "",
                    " ".join(repo.get("topics") or [])]).lower()
    hits = sum(1 for t in terms if t in hay)
    return hits / max(1, len(terms))


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--query", help="free-form search terms")
    g.add_argument("--topic", help="github topic:, e.g. telegram-mini-app")
    ap.add_argument("--min-stars", type=int, default=100)
    ap.add_argument("--pushed-within", type=int, default=540,
                    help="days; default 540")
    ap.add_argument("--top", type=int, default=8)
    ap.add_argument("--lang", default=None)
    a = ap.parse_args()

    q = f"topic:{a.topic}" if a.topic else a.query
    q += (f" stars:>={a.min_stars}"
          f" pushed:>{time.strftime('%Y-%m-%d', time.gmtime(time.time() - a.pushed_within * 86400))}")
    if a.lang:
        q += f" language:{a.lang}"
    url = ("https://api.github.com/search/repositories?q=" +
           urllib.parse.quote(q) + "&sort=stars&order=desc&per_page=30")
    data = api(url)
    items = data.get("items", [])
    if not items:
        sys.exit("ничего не найдено — ослабь фильтры")

    terms = [t.lower() for t in (a.query or a.topic or "").replace("-", " ").split()]
    rows = []
    for r in items[:40]:
        d = days_since(r["pushed_at"])
        lic = ((r.get("license") or {}).get("spdx_id") or "none").lower()
        m = query_match(r, terms)
        score = (math.log10(r["stargazers_count"] + 1) * freshness(d)
                 * LICENSE_BONUS.get(lic, 0.85 if lic != "none" else 0.6)
                 * (0.6 + 0.4 * m))
        rows.append((score, r, d, lic, m))

    rows.sort(key=lambda x: -x[0])
    print(f"{'score':>5}  {'stars':>6}  {'pushed':>7}  {'license':<12}  verdict  repo")
    for score, r, d, lic, m in rows[: a.top]:
        v = verdict(d, lic, m)
        print(f"{score:5.2f}  {r['stargazers_count']:>6}  {d:>5}d  {lic:<12}  {v:<7}  {r['full_name']}")
        if r.get("description"):
            print(f"      {r['description'][:100]}")
    print("\npolicy: REUSE = берём (MIT/Apache/BSD, живой, совпадение ≥80%); "
          "STUDY = читаем идеи; SKIP = мимо. Подробности — skills/github-boom-radar/SKILL.md")


if __name__ == "__main__":
    main()
