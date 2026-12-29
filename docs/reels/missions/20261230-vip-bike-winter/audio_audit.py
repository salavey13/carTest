#!/usr/bin/env python3
"""Audit one continuous decoded audio stream around declared video cut frames.
Requires ffmpeg, ffprobe and numpy. No audio is written or modified.
Usage: python audio_audit.py master.mp4 --cuts 60 120 210 300 390 510 600 --fps 30 --out audio-audit.json
"""
import argparse, hashlib, json, subprocess
from pathlib import Path
import numpy as np

def decode(path, rate):
    cmd=['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-ac','1','-ar',str(rate),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd,check=True,capture_output=True).stdout,dtype='<f4').copy()

def rms(x):
    return float(np.sqrt(np.mean(np.square(x,dtype=np.float64)))) if len(x) else 0.0

def db(x):
    return 20*np.log10(max(x,1e-12))

def audit(path,cuts,fps,rate=48000,window=.25):
    x=decode(path,rate)
    n=int(rate*window)
    if len(x)<2*n: raise ValueError('Audio too short')
    if not np.isfinite(x).all(): raise ValueError('Non-finite samples')
    rows=[]
    for frame in cuts:
        t=frame/fps; i=round(t*rate)
        if i-n<0 or i+n>len(x): raise ValueError(f'Cut outside audio: {frame}')
        left,right=x[i-n:i],x[i:i+n]
        l,r=rms(left),rms(right)
        jump=abs(float(x[i])-float(x[i-1]))
        rows.append({'frame':frame,'seconds':t,'pre_rms_db':round(db(l),2),'post_rms_db':round(db(r),2),'rms_delta_db':round(db(r)-db(l),2),'sample_jump':round(jump,6)})
    # Whole-track onset proxy: positive spectral flux, not a beat detector.
    hop=480; win=1920
    prev=None; flux=[]
    for i in range(0,len(x)-win+1,hop):
        spec=np.abs(np.fft.rfft(x[i:i+win]*np.hanning(win)))
        flux.append(0.0 if prev is None else float(np.maximum(spec-prev,0).sum()))
        prev=spec
    return {'file':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sample_rate':rate,'duration_s':len(x)/rate,'peak_dbfs':round(db(float(np.max(np.abs(x)))),2),'cuts':rows,'spectral_flux_hop_s':hop/rate,'spectral_flux':flux,'notes':'Metrics are review cues, not automatic proof of a glitch. Audition each cut ±1s; compare against original master and mux timeline. Loudness changes may be intentional.'}

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file',type=Path);p.add_argument('--cuts',type=int,nargs='+',required=True)
    p.add_argument('--fps',type=float,default=30);p.add_argument('--rate',type=int,default=48000)
    p.add_argument('--out',type=Path,default=Path('audio-audit.json'))
    a=p.parse_args()
    a.out.write_text(json.dumps(audit(a.file,a.cuts,a.fps,a.rate),indent=2),encoding='utf-8')
    print(a.out)
