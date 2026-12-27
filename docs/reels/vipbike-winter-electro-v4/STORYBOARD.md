# STORYBOARD v4 FINAL — электро-вариант зимнего сейла, v10-гейты (2026-12-27)

v3 → v4. Зеркало правок irbis v10 (босс: «make sure all fixes are
applied to both vids»):

1. **Бренд-лайн ниже** на карточках (был оверлап с note-строкой,
   y=1668 → y=1736 + ассерты зазоров; электро-карточки не переносят
   чипы — все rows=1).
2. **Climax на бит раньше**: hero-reveal 3.368 → 2.997, импакт 3.74
   на два бита внутри героя (та же сетка, что у irbis v10 — tandem
   ритм сохранён).
3. **Луп-шов музыки**: music_loop.wav (хвост трека фейдом поверх
   старта, X=2.9s, gain 0.50) + audio_mux.sh. Пики −1.1 dB, шов
   ~0.4 dB.
4. **Карточки full-bleed 9:16**: фото Sequence Zero / Y-VOLT Surge V /
   Falcon GT / Falcon Pro заливает весь кадр (мудрые тёмные фото с
   неон-вывеской VIP BIKE ELECTRO читаются идеально), текст на
   скрим-градиенте. Источник фото — cartest/public/supabase-mirror/
   carpix/<id>/image_1.jpg (не /tmp — тот умирает с песочницей).

Гейты v4: verify_subs PASS (BOTTOM✓ CENTER✓), card-гейты ✓,
кат 3.0 ✓, луп-аудио ✓, peaks −1.1 dB ✓.
