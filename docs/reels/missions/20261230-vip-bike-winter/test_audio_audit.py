"""Smoke-test audio audit with a deterministic 2-second PCM fixture.
Run: python test_audio_audit.py
"""
import subprocess, tempfile
from pathlib import Path
from audio_audit import audit

with tempfile.TemporaryDirectory() as d:
    p=Path(d)/'tone.wav'
    subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=2','-ac','2','-c:a','pcm_s16le',str(p)],check=True)
    result=audit(p,[15,30,45],30)
    assert abs(result['duration_s']-2)<.001
    assert len(result['cuts'])==3
    assert all(abs(c['rms_delta_db'])<1 for c in result['cuts'])
    assert all(c['sample_jump']<.1 for c in result['cuts'])
    assert result['spectral_flux']
    print('PASS: whole-stream audit smoke test')
