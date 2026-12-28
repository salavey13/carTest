# Creative Reset «ЗИМА РЕШАЕТ» — сборка флагмана (28.12.2026)

Порядок: make_reset_assets.py (плашки/слои/фото) → make_reset_overlays.py
(типографика) → beat_plan_reset.py (onsets музыки) → make_reset_scenes.py
(клипы 10-bit) → make_reset_recipe.py (климакс-лаб A/B/C, двухстапенчатый
рендер) → build_reset_final.py (вариант B + правки) → qa_reset.py (гейты).

Ключевое: двухстапенчатый рендер (OOM в одном графе), tenbit-конвейер,
индекс входа = inputs.count("-i"), рендерер чистит выходную папку,
дизер — пер-пиксельный. Пути в скриптах — sandbox-абсолютные (как в
examples/winter_cards). Рецепт финала: docs/reels/vipbike-winter-reset-v1/recipe.json.
