#!/usr/bin/env bash
# boss-commands/good-morning-repo.sh
#
# Boss command: good-morning-repo
# The motivational replacement for the rentals-CSV cron sync (boss asked to
# stop the CSV job and get a good-morning digest instead). Sends:
#   - yesterday's commits in salavey13/carTest (titles + count),
#   - tail of the watchdog alert journal (what the bots caught overnight),
#   - a rotating motivational quote.
#
# Cron: 17 6 * * * UTC = 09:17 MSK daily (right after morning-standup 09:07).
#
# Usage:
#   ./good-morning-repo.sh            # sends Telegram notification
#   ./good-morning-repo.sh --dry-run  # prints to stdout instead

set -euo pipefail
source "$(dirname "$0")/_lib.sh"

DRY_RUN="${1:-}"
TODAY=$(moscow_today)
NOW_DISPLAY=$(TZ=Europe/Moscow date +"%H:%M")

log "Running good-morning-repo for $TODAY"

# ─── 1. Yesterday's commits (MSK day boundaries; checkout is shallow) ───────
YDAY=$(TZ=Europe/Moscow date -d 'yesterday' +%Y-%m-%d)
git fetch --deepen=450 origin main >/dev/null 2>&1 || true

COMMITS=$(git log origin/main --no-merges \
  --since="${YDAY}T00:00:00+03:00" --until="${TODAY}T00:00:00+03:00" \
  --format='%h %s' 2>/dev/null | head -15)
COMMIT_COUNT=$(git log origin/main --no-merges --oneline \
  --since="${YDAY}T00:00:00+03:00" --until="${TODAY}T00:00:00+03:00" \
  2>/dev/null | wc -l | tr -d ' ')

if [[ -n "$COMMITS" ]]; then
  REPO_BLOCK=""
  while IFS= read -r line; do
    [[ -z "$line" ]] && continue
    REPO_BLOCK="${REPO_BLOCK}• <code>${line:0:80}</code>
"
  done <<< "$COMMITS"
  STATS_LINE="всего коммитов: ${COMMIT_COUNT}"
else
  REPO_BLOCK="тихо — ни одного коммита. Иногда и коду нужен выходной 🛋"
  STATS_LINE=""
fi

# ─── 2. Watchdog journal tail (anti-spam state cache from previous runs) ───
ALERT_TAIL="журнал пустой — всю ночь было спокойно ✓"
if [[ -f /tmp/boss-alerts-state.json ]]; then
  ALERT_LINES=$(jq -r 'to_entries
    | sort_by(.value.last // .value.at // "")
    | reverse[:5][]
    | "\(.key[0:40]) — \(.value.count // 1) раз"' \
    /tmp/boss-alerts-state.json 2>/dev/null | head -5)
  if [[ -n "$ALERT_LINES" ]]; then
    ALERT_TAIL=""
    while IFS= read -r line; do
      ALERT_TAIL="${ALERT_TAIL}• ${line}
"
    done <<< "$ALERT_LINES"
  fi
fi

# ─── 3. Motivation of the day (rotates by day of year) ─────────────────────
DOY=$(TZ=Europe/Moscow date +%j)
QUOTES=(
  "Сделал сегодня — значит, завтра уже можно хвастаться."
  "Мелкими коммитами и горы сдвигаются."
  "Код, который ты не написал сегодня, завтра напишет конкурент."
  "Хороший продукт продаёт себя. Отличный — уже продаёт следующий."
  "Дисциплина — это выбирать, что тебе по-настоящему важно."
  "Рефакторишь сейчас — не рефакторишь в отпуске."
  "Лучший дедлайн — тот, который встретили с готовым релизом."
  "Один тест сегодня спасает одну ночь в месяц."
)
QUOTE="${QUOTES[$((DOY % ${#QUOTES[@]}))]}"

# ─── Compose + send ─────────────────────────────────────────────────────────
MESSAGE="☀️ <b>Доброе утро!</b> — ${TODAY}, ${NOW_DISPLAY} МСК

🔨 <b>Вчера в репо</b> (${STATS_LINE}):
${REPO_BLOCK}

📜 <b>Хвост журнала бдительных ботов:</b>
${ALERT_TAIL}

💪 <i>${QUOTE}</i>"

if [[ "$DRY_RUN" == "--dry-run" ]]; then
  echo "$MESSAGE" | sed 's/<[^>]*>//g'
else
  send_telegram "$MESSAGE" "HTML"
  log "Sent good-morning-repo digest to chat $ADMIN_CHAT_ID"
fi
