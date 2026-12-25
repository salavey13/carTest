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

# сцены: id|url|file|steps|click|script|settle
SCENES=$(python3 - "$RECIPE" << 'PYEOF'
import json, sys
r = json.load(open(sys.argv[1]))
for s in r["scenes"]:
    url = s["url"] if s["url"].startswith("http") else ""
    print("|".join([
        s["id"], url, s.get("file", s["id"] + ".webm"),
        str(s.get("scroll_steps", 22)), s.get("click_text", ""), s.get("script", ""),
        str(s.get("settle_s", 3.5))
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

# Сколько картинок ещё НЕ загрузилось (complete && naturalWidth>0).
# Ленивые <img> считаются только после того, как попадут во вьюпорт —
# поэтому вызывать после preload-скролла (known bug #12).
imgs_left() {
  agent-browser eval "[...document.images].filter(i=>!i.complete||i.naturalWidth===0).length" 2>/dev/null | tr -d '"' | tail -1
}

# Полная прокрутка страницы вниз-вверх: триггерим ВСЕ ленивые загрузки,
# ждём нулевое число неготовых img (макс ~20с). Убивает «svg-заглушки
# вместо картинок» на записи (жалоба ревью v1).
preload_page() {
  agent-browser eval "window.scrollTo({top: document.body.scrollHeight, behavior: 'smooth'}); 1" >/dev/null 2>&1
  local step=0
  while [ "$step" -lt 24 ]; do
    sleep 0.7
    step=$((step+1))
    left=$(imgs_left)
    [ "$left" = "0" ] && break
    agent-browser eval "window.scrollBy({top: document.body.scrollHeight/8, behavior: 'instant'}); 1" >/dev/null 2>&1
  done
  sleep 1.0
  agent-browser eval "window.scrollTo({top: 0, behavior: 'instant'}); 1" >/dev/null 2>&1
  sleep 1.2
  left=$(imgs_left)
  [ "$left" != "0" ] && echo "WARN: $left img не догрузились — клип может содержать заглушки" >&2
  return 0
}

slow_scroll() { # $1 = шагов
  for i in $(seq 6 "$1"); do
    agent-browser eval "window.scrollTo({top: document.body.scrollHeight * $i / $1, behavior: 'smooth'}); 1" >/dev/null 2>&1
    sleep 0.7
  done
}

while IFS='|' read -r id url file steps click script settle; do
  [ -z "$id" ] && continue
  F="$OUT/$file"
  # url пустой + клип уже лежит → сцена переиспользуется (мок/прошлая запись)
  if [ -z "$url" ]; then
    if [ -s "$F" ]; then echo "$id: reuse $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F" 2>/dev/null)s"; continue
    else echo "FATAL: $id — нет url и нет клипа $F" >&2; exit 1
    fi
  fi
  agent-browser close >/dev/null 2>&1; sleep 0.5
  agent-browser set viewport 390 844 >/dev/null 2>&1
  agent-browser open "$url" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep "${settle:-3.5}"
  assert_viewport
  preload_page
  if [ -n "$click" ]; then
    agent-browser eval "const g=[...document.querySelectorAll('main a, main [role=button], main button')].filter(x=>x.textContent.includes('$click')); if(g[0]){g[0].click();'clicked'}" >/dev/null 2>&1
    sleep 2.5
    preload_page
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
