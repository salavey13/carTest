"use client";
import {useEffect,useState} from "react";
import {getTelegramInitData} from "@/lib/telegram-webapp-init-data";
type Ticket={id:string;status:string;qr:string|null;table_id:string|null};
export function FranchizeEventTicketsPanel({slug}:{slug:string}){
 const [tickets,setTickets]=useState<Ticket[]>([]);const [error,setError]=useState("");
 useEffect(()=>{let active=true;const initData=getTelegramInitData();if(!initData)return;fetch("/api/franchize/events/tickets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"mine",initData})}).then(r=>r.json()).then(d=>{if(active&&d.tickets)setTickets(d.tickets);}).catch(()=>{if(active)setError("Не удалось загрузить билеты");});return()=>{active=false;};},[slug]);
 if(!tickets.length&&!error)return null;
 return <section className="space-y-3 rounded-2xl border p-4"><h2 className="text-xl font-bold">Мои билеты</h2>{error&&<p role="alert">{error}</p>}{tickets.map(t=><article key={t.id} className="space-y-2 rounded-xl border p-3"><p>{t.status==="ok"?"Билет активен":t.status==="checked_in"?"Вход подтверждён":"Билет отменён"}</p>{t.qr&&<><code className="block break-all text-xs">{t.qr}</code><button type="button" onClick={()=>navigator.clipboard.writeText(t.qr!)} className="rounded border px-3 py-2">Скопировать код</button></>}</article>)}</section>;
}