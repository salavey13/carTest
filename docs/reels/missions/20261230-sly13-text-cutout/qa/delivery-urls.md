# Delivery URLs — SLY13 LAB 002

Master + delivery encodes ship with the executive report via chat (chat download).
A permanent web-size backup lives in the project's own Supabase storage
(public bucket `carpix`, survives sandbox rollbacks):

```
https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/reels/sly13-lab002/sly13-text-cutout-lab002-web.mp4
```

Spec: 1080×1920@30, ~43.6MB (crf26 web encode of the crf18 master; audio copied
bit-exact from the −14 LUFS master). Uploaded 2026-12-30, key `4d2f8b04-d7e6-4242-b021-aabb4efb3b36`.

QR destination served by the same project: `https://v0-car-test.vercel.app/salavey13` (HTTP 200).

## Iteration 2 (recook, Big Dawgs) — 2026-12-30

Web encode backup (crf26, audio bit-exact from the −14.32 LUFS master):

```
https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/reels/sly13-lab002/sly13-text-cutout-lab002-v2-web.mp4
```

Upload verified HTTP 200 (HEAD). Master (crf18, 168.4MB) ships via chat only.
Audio files are NOT committed to the repo (commercial track, private test).
