import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const scenario=JSON.parse(await readFile(new URL('./scenario.json',import.meta.url)));
const html=await readFile(new URL('./cards.html',import.meta.url),'utf8');
const out=resolve(process.argv[2]||'build/cards'); await mkdir(out,{recursive:true});
const browser=await chromium.launch();
try {const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
for(const shot of scenario.shots){await page.setContent(html);await page.evaluate(([id,frame])=>window.renderCard(id,frame),[shot.card,30]);await page.locator('#card').screenshot({path:resolve(out,shot.id+'.png'),omitBackground:true});}
}finally{await browser.close();}
console.log('Rendered '+scenario.shots.length+' cards to '+out);
