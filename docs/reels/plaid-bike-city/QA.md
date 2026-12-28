# Risk-based QA
P0 every delivery: ffprobe JSON; H.264 High 8-bit yuv420p, tv/bt709 where appropriate, faststart; 1080x1920/30fps; expected frames; full decode; no clipping; phone-size review; QR decode if present; SHA256.
P1 if typography/card code changed: deterministic identical frame render, glyphs Cyrillic + ₽ if needed, alpha bounds, no duplicate message, safe zone (bottom 250px default, adapt to platform), contrast on actual background.
P2 if motion changed: gradient temporal variance, no flicker, no accidental repetition, scene motion variety. Existing failure museum is canonical; do not replace thresholds without baseline evidence.
Efficiency: preflight cards only; preview 540x960; final once; cutdowns from cached source clips; one contact sheet; one timing plot. Log skipped tests and why. Never claim pass without command/output.
