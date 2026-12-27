#!/bin/bash
# reel-from-scrolls: запись сцен по recipe.json (viewport 390×844 с ассертом).
# Зависимости: agent-browser, python3 (для чтения recipe.json), ffprobe.
# Использование: bash record.sh /abs/path/recipe.json
set -u
RECIPE="${1:?usage: record.sh recipe.json}"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT=$(python3 -c "import json,sys;print(json.load(open('$RECIPE'))['outdir'])")
BASE=$(python3 -c "import json,sys;print(json.load(open('$RECIPE')).get('base_url',''))")
mkdir -p "$OUT"

# сцены: id|url|file|steps|click|script
SCENES=$(python3 - "$RECIPE" << 'PYEOF'
import json, sys
r = json.load(open(sys.argv[1]))
for s in r["scenes"]:
    url = s["url"] if s["url"].startswith("http") else ""
    print("|".join([
        s["id"], url, s.get("file", s["id"] + ".webm"),
        str(s.get("scroll_steps", 22)), s.get("click_text", ""), s.get("script", "")
    ]))
PYEOF
)

assert_viewport() {
  local vp
  vp=$(agent-browser eval "innerWidth+'x'+innerHeight" 2>/dev/null | tr -d '"' | tail -1)
  if [ "$vp" != "390x844" ]; then
    echo "FATAL: viewport=$vp, ожидалось 390x844 — перезапусти запись" >&2
    exit 1
  fi
}

slow_scroll() { # $1 = шагов
  for i in $(seq 6 "$1"); do
    agent-browser eval "window.scrollTo({top: document.body.scrollHeight * $i / $1, behavior: 'smooth'}); 1" >/dev/null 2>&1
    sleep 0.7
  done
}

while IFS='|' read -r id url file steps click script; do
  [ -z "$id" ] && continue
  F="$OUT/$file"
  agent-browser close >/dev/null 2>&1; sleep 0.5
  agent-browser set viewport 390 844 >/dev/null 2>&1
  agent-browser open "$url" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep 3.5
  assert_viewport
  if [ -n "$click" ]; then
    agent-browser eval "const g=[...document.querySelectorAll('main a, main [role=button], main button')].filter(x=>x.textContent.includes('$click')); if(g[0]){g[0].click();'clicked'}" >/dev/null 2>&1
    sleep 2.5
  fi
  if [ -n "$script" ]; then
    agent-browser eval "$script" >/dev/null 2>&1
    sleep 1.5
  fi
  agent-browser record start "$F" >/dev/null 2>&1
  sleep 1.2
  slow_scroll "$steps"
  sleep 1.2
  agent-browser record stop >/dev/null 2>&1
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F" 2>/dev/null)
  SZ=$(stat -c%s "$F" 2>/dev/null)
  echo "$id: ${D:-FAIL}s ${SZ:-0}B"
done <<< "$SCENES"

agent-browser close >/dev/null 2>&1
echo "RECORD DONE"
