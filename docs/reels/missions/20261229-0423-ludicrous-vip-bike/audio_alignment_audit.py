#!/usr/bin/env python3
"""Compare source soundtrack to decoded final audio. Usage:
python audio_alignment_audit.py source.wav final.mp4 --out audit.json
Requires numpy, scipy, ffmpeg. Offset positive = final is delayed.
"""
import argparse,json,subprocess
from pathlib import Path
import numpy as np
from scipy import signal
SR=48000

def decode(path):
    p=subprocess.run(["ffmpeg","-v","error","-i",str(path),"-vn","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True)
    return np.frombuffer(p.stdout,np.float32).astype(np.float64)

def estimate(x,y,maxlag=0.25):
    n=min(len(x),len(y)); x=x[:n];y=y[:n]
    if n<SR//2 or np.std(x)<1e-7 or np.std(y)<1e-7:
        return {"offset_ms":None,"correlation":None,"status":"insufficient_signal"}
    x=(x-x.mean())/(np.std(x)+1e-12);y=(y-y.mean())/(np.std(y)+1e-12)
    c=signal.correlate(y,x,mode="full",method="fft")
    l=signal.correlation_lags(len(y),len(x),mode="full")
    keep=np.abs(l)<=int(maxlag*SR)
    i=np.argmax(c[keep]);lag=int(l[keep][i])
    # overlap-normalized approximate coefficient; avoid interpreting as proof of musical quality
    if lag>=0: a=x[:n-lag];b=y[lag:n]
    else: a=x[-lag:n];b=y[:n+lag]
    corr=float(np.corrcoef(a,b)[0,1])
    return {"offset_ms":round(lag*1000/SR,3),"correlation":round(corr,4),"status":"ok"}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("source");p.add_argument("final");p.add_argument("--out",default="audio-audit.json")
    p.add_argument("--cuts",default="3,7,11,16,18,20,22")
    p.add_argument("--tolerance-ms",type=float,default=33.4)
    a=p.parse_args();x=decode(a.source);y=decode(a.final)
    n=min(len(x),len(y));cuts=[float(t) for t in a.cuts.split(",") if t]
    report={"sample_rate":SR,"source_samples":len(x),"final_samples":len(y),"duration_delta_ms":round((len(y)-len(x))*1000/SR,3),"global":estimate(x,y),"windows":[]}
    for t in cuts:
        lo=max(0,int((t-1)*SR));hi=min(n,int((t+1)*SR))
        r=estimate(x[lo:hi],y[lo:hi]);r["cut_s"]=t
        r["rms_source"]=round(float(np.sqrt(np.mean(x[lo:hi]**2))),6) if hi>lo else None
        r["rms_final"]=round(float(np.sqrt(np.mean(y[lo:hi]**2))),6) if hi>lo else None
        report["windows"].append(r)
    valid=[w for w in report["windows"] if w["status"]=="ok" and w["correlation"]>=0.5]
    report["timing_pass"]=bool(report["global"]["offset_ms"] is not None and abs(report["global"]["offset_ms"])<=a.tolerance_ms and valid and all(abs(w["offset_ms"])<=a.tolerance_ms for w in valid))
    report["limitations"]="Correlation checks source-to-final continuity, not musicality or beat impact. Low-correlation windows require inspection. Decode video separately for actual cut timing."
    Path(a.out).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
