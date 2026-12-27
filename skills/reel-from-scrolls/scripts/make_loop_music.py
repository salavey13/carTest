#!/usr/bin/env python3
"""Loop-seam audio for looping reels (boss fix №9, «perfecter» round).

Boss: «mux music fading from the end to the beginnig somehow so video
kinda starts with music from the end fading out over music start, so
when loop happens seem will not be noticable».

Builds DST from the SRC track:
  layer A = track[0..total], intro ducked 0.50 -> 1.00 over X seconds;
  layer B = the track's own TAIL (last X seconds) fading out over X;
  out     = A + B (peak-sum max ~0.87, no limiter needed) * gain.

When the player loops the mp4 the ear hears: outro -> outro fading away
over the intro -> intro. The seam reads as a DJ blend, not a cut.

Usage:
  python3 make_loop_music.py SRC_WAV DST_WAV VIDEO_TOTAL_S [GAIN] [XFADE]

Defaults: GAIN=0.62 (matches approved v9 loudness: max -3.9 dB on a
0 dBFS master), XFADE=2.9s (~8 beats at 161.5 BPM).
"""
import subprocess, sys


def probe_dur(p):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(out.stdout.strip())


def main():
    src, dst, total = sys.argv[1], sys.argv[2], float(sys.argv[3])
    gain = float(sys.argv[4]) if len(sys.argv) > 4 else 0.62
    x = float(sys.argv[5]) if len(sys.argv) > 5 else 2.9
    src_dur = probe_dur(src)
    assert src_dur >= total + 0.2, f"track {src_dur}s < video {total}s"
    tail_start = round(src_dur - x, 3)
    fc = (
        f"[0:a]asplit=2[main][tail];"
        # хвост трека (то, что игрок «услышал бы после конца видео»),
        # фейдится в тишину за X секунд поверх старта
        f"[tail]atrim={tail_start}:{src_dur:.3f},asetpts=PTS-STARTPTS,"
        f"afade=t=out:st=0:d={x:.3f},volume=0.9[tf];"
        # старт приглушается и плавно возвращается к полной громкости
        f"[main]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,"
        f"volume='if(lt(t,{x:.3f}),0.50+0.50*t/{x:.3f},1)':eval=frame[mf];"
        f"[mf][tf]amix=inputs=2:duration=first:normalize=0,volume={gain}[out]"
    )
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src,
                    "-filter_complex", fc, "-map", "[out]",
                    "-ar", "44100", dst], check=True)
    print(f"loop-music ok: {dst} {total:.2f}s "
          f"(tail {x:.1f}s fades over intro, gain {gain})")


if __name__ == "__main__":
    main()
