# recipe.json — полный справочник полей

Всё, чего нет в схеме ниже, mux.py игнорирует (можно расширять под проект).

## Верхний уровень

| Поле | Тип | По умолчанию | Что делает |
|---|---|---|---|
| `slug` | str | `"reel"` | Имя финального mp4 и ass-файла |
| `outdir` | str | — (обяз.) | Абсолютный путь: клипы, ass, эндкард, финал |
| `base_url` | str | `""` | Префикс для относительных `url` сцен (если задан — склейка) |
| `width`/`height`/`fps` | int | 1080/1920/30 | Целевой формат |
| `scenes` | list | — (обяз.) | Сцены (см. ниже) |
| `transitions` | list | `[]` | Переходы `between scenes`, длина = scenes−1 (+1 перед эндкардом) |
| `subtitles` | list | `[]` | Поп-ин хайлайты `{start, end, text}` |
| `sub_style` | obj | см. ниже | Тюнинг сабов |
| `intro` | obj | `null` | Секция карточки-интро для cards.py (см. ниже) |
| `hook` | obj | `null` | Секция панч-карточки для cards.py (см. ниже) |
| `audio` | obj | `null` | `{"file": "music.wav", "gain": 1.0}` — BGM, afade-out + `-shortest` |
| `endcard` | obj | `null` | Нет эндкарда, если отсутствует |

## scenes[]

| Поле | Тип | По умолчанию | Что делает |
|---|---|---|---|
| `id` | str | — (обяз.) | Имя сцены (логи, ошибки) |
| `url` | str | — (обяз.) | Полный URL (или относительный при `base_url`) |
| `file` | str | `{id}.webm` | Имя файла клипа в outdir |
| `offset` | float | 0 | Сколько секунд клипа пропустить (оседание после загрузки) |
| `duration` | float | 5 | Сколько секунд клипа взять |
| `scroll_steps` | int | 22 | Record-time: шагов плавного скролла (шаг = высота/шагов, 0.7с) |
| `click_text` | str | — | Record-time: клик по первому элементу с этим текстом (открыть карточку/модалку) |
| `script` | str | — | Record-time: сырой JS после клика (даты, выбор гира) |
| `settle_s` | float | `3.5` | Record-time: сколько ждать после networkidle до preload-скролла |
| `fit` | str | `blur-fill` | `cover` \| `blur-fill` \| `crop9x16` — как вписать 390×844 в 1080×1920 |

**Переиспользование клипов:** сцена с пустым `url: ""` и существующим
файлом `file` НЕ перезаписывается — record.sh печатает `reuse`. Так в
ролик подмешивают моки или клипы прошлой записи.

`fit`-режимы:
- **cover** — масштаб по большей стороне + кроп (для 390×844: почти без кропа, 844/390=2.164 vs 1920/1080=1.78 → лёгкий кроп по вертикали);
- **blur-fill** — весь UI в кадре по ширине, пустоты по бокам заливаются размытой копией (default: современно, ничего не теряем);
- **crop9x16** — жёсткий центр-кроп (если исходник ландшафтный 1280×578: каталожная колонка по центру).

## transitions[]

Индекс `k`-го перехода = между сценой `k` и `k+1` (0-based); последний
переход — перед эндкардом. Поле `after_scene` опционально (int) — можно
адресовать явно, по умолчанию позиционно.

| `type` | Поля | Эффект |
|---|---|---|
| `cut` | — | Мгновенная склейка (concat). **Дефолт «4-й стены» v4+**: duration'ы сцен от `beat_snap.py`, каждая склейка — в удар бочки (xfade/stack съедают старт следующей сцены — bug #15) |
| `xfade` | `effect` (`fade`, `slideleft`, `circleopen`, `smoothleft`, `wiperight`…), `dur` (с, default 0.6) | Кроссфейд ffmpeg-xfade |
| `stack` | `from` (`bottom`/`top`/`left`/`right`), `dur` (с, default 0.7) | **Новая страница въезжает картой поверх старой; старая видна СНИЗУ** («page on top of page») |

Математика длительности: xfade/stack перекрывают сцены на `dur` →
`total = Σdurations − Σtransition_durs` (mux.py считает сам и гейтит финал).

## sub_style{}

| Поле | По умолчанию | Что делает |
|---|---|---|
| `fontsize` | 62 | Размер на PlayRes 1080×1920; внизу (alignment 2) удобнее 56 |
| `line_len` | — | Правило ширины: при 56px держи строку ≤24 знаков — шире не влезает без уродливого переноса (ревью v3 «сабы не влезают») |
| `alignment` | 8 | 8 = верх-центр (MarginV от верха); **2 = НИЗ-центр** — когда верх кадра сам информационно тяжёлый |
| `margin_v` | 320 (top) / 170 (bottom) | Отступ от края по alignment |
| `accent_bgr` | `"81B910"` | BGR-цвет акцента `|слово|` (emerald; считай из палитры экипажа: hex RGB → развернуть → BGR) |

## intro{} и hook{} (cards.py)

| Поле | Что делает |
|---|---|
| `image` | Имя PNG в outdir (по умолчанию `intro.png` / `hook.png`) |
| `avatar` | Абс. путь к квадратной картинке — режется в круг с акцентным кольцом |
| `handle` | Строка под аватаром (`@salavey13`) |
| `lines` | Белые строки био (по одной строке на вызов, ~72px) |
| `accent_line` | Оранжевая строка-твист («этот сайт собрал ИИ») |
| `hint` | Серая подпись («(листай — покажу:)») |
| hook: `big`/`big2` | Панч 128px: `big` белым, `big2` акцентом. cards.py сам ужимает шрифт до 980px (bug #18), но короткий панч бьёт сильнее |
| hook: `small` | Серая подпись со стрелкой вниз |

Цвета наследуются от `endcard.accent` / `endcard.bg`.
Полученные PNG → `zoompan_clip.py` (libx264 ultrafast!) → mp4-сцены со
статусом `url: ""`; `--dur` = duration + 0.6s запас (bug #16), режимы
`drift` / `punch_hold` / `punch_drift` (--still — blur-fill для сырых
скриншотов).

## audio{}

| Поле | По умолчанию | Что делает |
|---|---|---|
| `file` | — | wav/mp3 в outdir; реальный CC/CC-BY трек (bpm_probe → beat_snap) или epic_music.py как фолбэк |
| `gain` | `1.0` | Громкость. ГЕЙТ: volumedetect финала max ≤ -0.5dB — мастера на 0dBFS клипуют (bug #17: ставь 0.85) |

mux.py сам делает `afade out` на последние 1.2s и `-shortest`.

## endcard{}

| Поле | По умолчанию | Что делает |
|---|---|---|
| `image` | `"endcard.png"` | Имя файла в outdir (генерит endcard.py) |
| `duration` | 5.0 | Длительность в финале |
| `qr_url` | — | Куда ведёт QR |
| `title`/`title_size` | `"BRAND"`/84 | Заголовок |
| `tagline` | — | Строка под заголовком |
| `cta`/`sub_cta` | — | Призыв + подпись |
| `handle` | — | Крупная строка внизу (t.me/…) |
| `accent`, `bg` | [16,185,129], [10,13,18] | RGB-кортежи цветов |

## Пример минимального рецепта

```json
{
  "slug": "crew-promo",
  "outdir": "/home/z/my-project/download/crew-promo",
  "scenes": [
    { "id": "landing", "url": "https://site.com/crew",
      "file": "landing.webm", "offset": 2, "duration": 7, "scroll_steps": 20 },
    { "id": "catalog", "url": "https://site.com/franchize/crew",
      "file": "catalog.webm", "offset": 1.5, "duration": 9.5,
      "click_text": "", "scroll_steps": 24 }
  ],
  "transitions": [
    { "type": "stack", "from": "bottom", "dur": 0.7 },
    { "type": "xfade", "effect": "circleopen", "dur": 0.6 }
  ],
  "subtitles": [
    { "start": 0.8, "end": 3.0, "text": "Прокат в чатах?" },
    { "start": 7.4, "end": 10.2, "text": "|Каталог| вместо прайса в Word" }
  ],
  "sub_style": { "fontsize": 62, "margin_v": 320, "accent_bgr": "81B910" },
  "endcard": {
    "image": "endcard.png", "duration": 5,
    "qr_url": "https://t.me/crew",
    "title": "CREW", "tagline": "прокат · сервис · бот",
    "cta": "демо за 2 дня", "handle": "t.me/crew"
  }
}
```

## Типичный тайминг для 60с-реела

8 сцен + эндкард: hero 7с → страница-фича 8–10с ×3–4 → быстрые вставки 5–6с
×2 → финальная 6с → эндкард 5с. Сабов 15–20. Переходов: 1–2 stack на
ключевых раскрытиях (сайт → каталог → модалка), xfade на остальных, cut
в быстром хвосте.

## Поля v5 (слоу-мо, still-кадры, автообложка)

```jsonc
{
  "thumbnail_scene": "logo",
  "scenes": [
    // speed: пост-замедление (setpts*k); duration = ДЛИТЕЛЬНОСТЬ НА ЭКРАНЕ,
    // из клипа берётся duration/speed. Гейт: offset + duration/speed + 0.3 ≤ len.
    { "id": "scroll", "file": "c.webm", "offset": 1.5, "duration": 9.0, "speed": 3, "smooth": true },
    // image: still-кадр 1080×1920 из PNG (-loop 1). Гейтов длины нет.
    { "id": "logo", "image": "logo_card.png", "duration": 1.2 }
  ]
}
```

`smooth: true` включает minterpolate ПОСЛЕ setpts (bug #20). Для кусков
длиннее ~3с экранного времени не используй — пре-рендер отдельным ffmpeg
проходом (`framerate=fps=30` blend на нативном разрешении) и подключай
готовый клип: быстрее на порядки и без OOM.
