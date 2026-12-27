#!/usr/bin/env python3
"""Loop-seam audio for looping reels — v2 «fade THROUGH» (boss round 2).

v1 lesson (boss: «it fades at the end and then reappears fading at
beginnig - seam is noticable»): tail-over-intro at the START + full-energy
outro at the END + mux fade-to-black = the loop reads as «video ended and
restarted». Reworked so the crossfade lives at the END and hands over to
the exact material the file starts with:

  base     = track[0..total] at full level;
  incoming = track[0..X] fading IN 0 -> 1 during the last X seconds
             (linear complementary crossfade with the outgoing outro,
             sum stays ~constant — no dip, no swell);
  file end = pure INTRO at full level == what plays at t=0.

Loop: outro dissolves into the intro phrase over the endcard, the file
restarts on the same phrase — seam reads as a musical restart, not a cut.
X defaults to 2.972s = 8 beats at 161.5 BPM (rhythmically aligned).

Usage:
  python3 make_loop_music.py SRC_WAV DST_WAV VIDEO_TOTAL_S [GAIN] [XFADE]

GAIN=0.50 (AAC overshoot headroom on the clipped 0 dBFS master; decoded
peaks ~-1.1 dB, mean ~-13.9 dB ≈ approved v9 loudness).
"""
import subprocess, sys


def probe_dur(p):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(out.stdout.strip())


def main():
    src, dst, total = sys.argv[1], sys.argv[2], float(sys.argv[3])
    gain = float(sys.argv[4]) if len(sys.argv) > 4 else 0.50
    x = float(sys.argv[5]) if len(sys.argv) > 5 else 2.972
    src_dur = probe_dur(src)
    assert src_dur >= total + 0.2, f"track {src_dur}s < video {total}s"
    xf_start = round(total - x, 3)
    fc = (
        f"[0:a]asplit=2[out_][in_];"
        # уходящий аутро: линейный спад 1 -> 0 на последнем X
        f"[out_]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,"
        f"volume='if(lt(t,{xf_start:.3f}),1,1-(t-{xf_start:.3f})/{x:.3f})'"
        f":eval=frame[of];"
        # входящее интро трека: линейный подъём 0 -> 1, в конце файла = 1
        f"[in_]atrim=0:{x:.3f},asetpts=PTS-STARTPTS,"
        f"adelay={int(xf_start * 1000)}|{int(xf_start * 1000)},"
        f"apad=whole_dur={total:.3f},"
        f"volume='if(lt(t,{xf_start:.3f}),0,if(gte(t,{total:.3f}),1,"
        f"(t-{xf_start:.3f})/{x:.3f}))':eval=frame[inf];"
        f"[of][inf]amix=inputs=2:duration=first:normalize=0,"
        f"volume={gain}[out]"
    )
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", src,
                    "-filter_complex", fc, "-map", "[out]",
                    "-ar", "44100", dst], check=True)
    print(f"loop-music ok: {dst} {total:.2f}s "
          f"(end crossfade {x:.3f}s outro->intro, file ends ON intro, "
          f"gain {gain})")


if __name__ == "__main__":
    main()
