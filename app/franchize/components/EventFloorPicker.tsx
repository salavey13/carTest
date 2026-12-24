"use client";
import { useState } from "react";
export type EventTable={id:string;label:string;x:number;y:number;seats:number;remaining:number};
export function EventFloorPicker({tables,value,onChange}:{tables:EventTable[];value:string|null;onChange:(id:string|null)=>void}){
 const [focus,setFocus]=useState<string|null>(null);
 return <section aria-label="Выбор столика" className="space-y-3">
 <h3 className="text-lg font-semibold">Выберите столик</h3>
 <p className="text-sm opacity-70">Схема зала · выберите свободное место или регистрацию без столика.</p>
 <div className="relative aspect-[4/3] rounded-2xl border border-orange-500/30 bg-zinc-950 text-white overflow-hidden">
 <div className="absolute left-[25%] top-3 w-1/2 rounded bg-orange-900/60 text-center text-xs py-2">СЦЕНА</div>
 {tables.map(t=><button key={t.id} type="button" disabled={t.remaining<=0} aria-pressed={value===t.id} aria-label={t.label+", свободно "+t.remaining} onFocus={()=>setFocus(t.id)} onClick={()=>onChange(value===t.id?null:t.id)} style={{left:t.x+"%",top:t.y+"%"}} className={"absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-3 py-2 text-xs font-bold "+(value===t.id?"bg-orange-500 text-black border-orange-300":t.remaining>0?"bg-zinc-800 border-zinc-500":"bg-zinc-900 text-zinc-500 opacity-50")}>{t.label}<span className="block">{t.remaining}/{t.seats}</span></button>)}
 </div><p className="text-xs opacity-70">{tables.find(t=>t.id===(value||focus))?.label||"Без столика"}</p>
 <button type="button" aria-pressed={value===null} onClick={()=>onChange(null)} className="rounded border px-4 py-2 text-sm">Без столика</button>
 </section>;
}