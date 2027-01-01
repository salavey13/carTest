# QA — CHISTO v5 family broadcast (final build 2027-01-01)

Master: `chisto-family-broadcast-v5.mp4` — all gates PASS.

```json
{
 "video": {
  "codec_name": "h264",
  "profile": "High",
  "width": 1080,
  "height": 1920,
  "r_frame_rate": "30/1",
  "nb_frames": "1800",
  "pix_fmt": "yuv420p"
 },
 "audio": {
  "codec_name": "aac",
  "sample_rate": "48000",
  "channels": 2
 },
 "duration": 60.0,
 "faststart": true,
 "decode_xerror": true,
 "lufs": -14.0,
 "peak_dbfs": -2.7,
 "atlas_ok": true,
 "qr": {
  "opencv_pass": true,
  "pyzbar_pass": true
 },
 "sub_diff_px": 13877,
 "sub_present": "True",
 "pre_reveal_acid_ratios": {
  "30": 0.0147,
  "70": 0.0144,
  "110": 0.0137,
  "130": 0.0136,
  "190": 0.0195
 }
}
```

- QR: exact `https://t.me/oneBikePlsBot/desinfection` decoded by OpenCV AND pyzbar on 3/3 CTA frames.
- Loudness: -14.0 LUFS integrated, peak -2.7 dBFS (2-pass loudnorm, AAC overshoot accounted).
- Decode: `-xerror` full pass; 1800 frames CFR 30.
- Subs: centered (Alignment 5) over genuine UI scenes only; no overlaps; render diff 13,877 px on the catalog probe frame.
- Worker-free opening: acid-ratio probe on 0.5-6.3s frames ~0.014 (vector reticle/eye accents only).
- Capture policy: no real lead, booking, payment or Telegram notification (payload test request aborted after body capture).
