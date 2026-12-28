#!/usr/bin/env python3
"""Render deterministic transparent typography PNGs. Requires playwright + Chromium."""
import argparse, hashlib, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

HERE=Path(__file__).resolve().parent
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--out",type=Path,default=HERE/"build"/"cards")
 p.add_argument("--samples",action="store_true",help="also render entrance frames 0,4,8")
 p.add_argument("--executable",default=None,help="optional Chromium executable path")
 a=p.parse_args(); a.out.mkdir(parents=True,exist_ok=True)
 s=json.loads((HERE/"scenario.json").read_text()); assert s["durationFrames"]==780
 assert s["shots"][0]["start"]==0 and s["shots"][-1]["end"]==780
 assert all(x["end"]==y["start"] for x,y in zip(s["shots"],s["shots"][1:]))
 records=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.executable) if a.executable else pw.chromium.launch()
  try:
   page=browser.new_page(viewport={"width":1080,"height":1920},device_scale_factor=1)
   page.set_content((HERE/"cards.html").read_text())
   page.evaluate("document.fonts.ready")
   for shot in s["shots"]:
    frames=[0,4,8,30] if a.samples else [30]
    for f in frames:
     page.evaluate("([id,f])=>window.renderCard(id,f)",[shot["card"],f])
     name=shot["id"]+(f"-f{f:03d}" if a.samples else "")+".png"
     path=a.out/name; page.screenshot(path=str(path),omit_background=True)
     im=Image.open(path).convert("RGBA"); assert im.size==(1080,1920)
     if f==30:
      boxes=page.evaluate("""()=>[...document.querySelectorAll('#headline .line,#kicker,#foot')].filter(e=>e.textContent).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,x:r.x,y:r.y,right:r.right,bottom:r.bottom}})""")
      assert all(b['x']>=96 and b['right']<=984 and b['y']>=120 and b['bottom']<=1650 for b in boxes),(name,boxes)
      assert page.locator('#headline').evaluate('(e)=>e.scrollWidth<=e.clientWidth'),name+' horizontal overflow'
     alpha=im.getchannel("A")
     if f==0: assert alpha.getextrema()==(0,0),name
     else: assert alpha.getbbox() is not None,name
     if f==30:
      again=a.out/(name+".tmp.png")
      page.screenshot(path=str(again),omit_background=True)
      assert ImageChops.difference(im,Image.open(again).convert("RGBA")).getbbox() is None,name+" nondeterministic"
      again.unlink()
     records.append({"shot":shot["id"],"local_frame":f,"path":name,"sha256":sha(path),"alpha_bbox":alpha.getbbox()})
  finally: browser.close()
 (a.out/"render-manifest.json").write_text(json.dumps(records,indent=2))
 print(f"PASS: {len(records)} PNGs, {len(s['shots'])} cards; pixel determinism verified on settled frames")
if __name__=="__main__": main()
