#!/usr/bin/env bash
# Final audio mux for reels: video stream copied untouched, loop-seam wav
# -> aac. mux.py is video-only by design (see SKILL.md «Silence is fine»),
# so this is the last step before delivery.
# Usage: audio_mux.sh <video.mp4> <music_loop.wav>
set -euo pipefail
v="$1"; a="$2"
tmp="${v%.mp4}.audio-tmp.mp4"
ffmpeg -y -v error -nostdin -i "$v" -i "$a" -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$tmp"
mv "$tmp" "$v"
echo "audio muxed into: $v"
ffprobe -v error -show_entries stream=codec_type,codec_name,duration \
  -of csv=p=0 "$v"
