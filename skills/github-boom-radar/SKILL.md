---
name: github-boom-radar
description: Scan GitHub for already-booming implementations of anything we need BEFORE building it - trending repos by topic/keywords, scored for stars momentum, freshness, license and reuse-fit. Use when the boss says "exploit idea of reusing", "maybe something is already implemented and booming on github", before planning any new feature/reel/design work, or when asked to check if a wheel already exists. Trigger words: "boom radar", "что уже есть на github", "find trending repos", "reuse check", "не изобретать велосипед".
---

# GitHub Boom Radar — найти то, что уже «выстрелило», до того как строим самим

Идея простая (заказ босса): **перед любой новой работой** — дизайн-пасс,
reel-фича, cron, bot-механика — проверить, нет ли уже готового решения,
которое бумует на GitHub. Если есть — взять, адаптировать, отблагодарить
лицензией. Если нет — строить с чистой совестью.

## Когда запускать

- Перед планированием новой фичи/вертикали/дизайна (2 минуты — против дней).
- Когда босс говорит «exploit reuse» / «maybe already booming on github».
- Периодический радар (раз в 1–2 недели): 3–5 запросов по текущим темам
  (reels automation, landing humanize, supabase patterns, telegram mini apps).

## Как запускать

```bash
python3 -I skills/github-boom-radar/scripts/boom_radar.py \
  --query "reels automation vertical video" --min-stars 200 --top 8

python3 -I skills/github-boom-radar/scripts/boom_radar.py \
  --topic telegram-mini-app --pushed-within 90 --min-stars 100
```

Опционально `GITHUB_TOKEN` в env (иначе 10 запросов/мин без авторизации —
хватает, но с токеном спокойнее).

## Как читать вердикты

| вердикт | критерии | действие |
|---------|----------|----------|
| **REUSE** | активный (pushed ≤180д), лицензия MIT/Apache/BSD, задача совпадает ≥80% | взять как зависимость или форкнуть; указать авторство |
| **STUDY** | бумует (звёзды/неделю высокие), но задача совпадает частично | прочитать подход, украсть ИДЕЮ, не код |
| **SKIP** | мёртвый (pushed >2 лет), нет лицензии, звёзды накручены историей | пройти мимо |

Скоринг: `log10(stars) × свежесть × бонус лицензии × точность совпадения
запроса`. Полные веса — в скрипте, менять не советую без причины.

## Правила (не нарушать)

1. **Лицензия прежде кода**: без MIT/Apache/BSD — только STUDY (читать идеи),
   копировать код запрещено.
2. **Звёзды ≠ качество**: свежесть обязательна — репо со 10k звёзд и push
   3-летней давности — музей.
3. **Долг авторству**: REUSE → упомянуть в коммите/README («based on …»).
4. **Не тащить зависимости ради одной функции**: если из репо нужна одна
   функция ≤50 строк — STUDY и переписать своими словами.
5. **Результат — в репорт боссу**: топ-3 с ссылками и вердиктом, одним
   сообщением, без простыней.

## Связка с остальным

- Находки для дизайн-пассов: см. `.agents/skills/avoid-ai-design` (уже
  адаптирован из funboy322/avoid-ai-design — так это и работает: нашёл,
  адаптировал, указал авторство).
- Находки для reels: сначала проверить house pipeline `reel-from-scrolls`
  (уже решает 21 граблей) — чужой инструмент берём только если он делает
  то, что наша труба не умеет.
