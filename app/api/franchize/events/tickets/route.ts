import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
export const runtime="nodejs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function secret(){const s=process.env.FRANCHIZE_TICKET_SECRET;if(!s||s.length<32)throw Error("Ticket signing not configured");return s;}
function sign(payload:string){return createHmac("sha256",secret()).update(payload).digest("base64url");}
async function staff(crew:string,user:string){
 const [c,m]=await Promise.all([supabaseAdmin.from("crews").select("owner_id").eq("id",crew).maybeSingle(),supabaseAdmin.from("crew_members").select("role,membership_status").eq("crew_id",crew).eq("user_id",user).maybeSingle()]);
 return c.data?.owner_id===user||(m.data?.membership_status==="active"&&["owner","member","admin"].includes(m.data.role));
}
export async function POST(req:NextRequest){
 try{
 const b=await req.json(); const raw=typeof b.initData==="string"?b.initData:"";const token=process.env.TELEGRAM_BOT_TOKEN;
 if(!raw||!token)return NextResponse.json({error:"Откройте через Telegram"}, {status:401});
 const auth=await computeTelegramWebAppHash(raw,token);if(!auth.isValid||!isTelegramInitDataFresh(raw))return NextResponse.json({error:"Сессия устарела"},{status:401});
 const user=String(JSON.parse(new URLSearchParams(raw).get("user")||"{}").id||"");if(!/^\d{4,20}$/.test(user))return NextResponse.json({error:"Нет пользователя"},{status:401});
 if(b.action==="register"){
 if(!uuid.test(b.occurrenceId)|| (b.tableId&&!uuid.test(b.tableId)))return NextResponse.json({error:"Неверные данные"},{status:400});
 const hash=createHash("sha256").update(randomBytes(32)).digest("hex");
 const {data,error}=await supabaseAdmin.rpc("franchize_event_register",{p_occurrence:b.occurrenceId,p_user:user,p_table:b.tableId||null,p_hash:hash});
 if(error)return NextResponse.json({error:"Регистрация недоступна или место занято"},{status:409});
 const payload=Buffer.from(JSON.stringify({id:data.id,v:data.issued_at})).toString("base64url");
 return NextResponse.json({ticket:{...data,qr:data.status==="ok"?"franchize_event_"+payload+"."+sign(payload):null}});
 }
 if(b.action==="scan"){
 const rawCode=String(b.code||"");if(!rawCode.startsWith("franchize_event_"))return NextResponse.json({error:"Неизвестный QR"},{status:400});
 const [payload,sig]=rawCode.slice(16).split(".");if(!payload||!sig)return NextResponse.json({error:"Неверный QR"},{status:400});
 const expected=sign(payload);const a=Buffer.from(sig),c=Buffer.from(expected);if(a.length!==c.length||!timingSafeEqual(a,c))return NextResponse.json({error:"Неверная подпись"},{status:403});
 const decoded=JSON.parse(Buffer.from(payload,"base64url").toString());if(!uuid.test(decoded.id)||typeof decoded.v!=="string")return NextResponse.json({error:"Неверный QR"},{status:400});
 const {data,error}=await supabaseAdmin.rpc("franchize_event_checkin",{p_ticket:decoded.id,p_version:decoded.v,p_actor:user});
 if(error)return NextResponse.json({error:"Не удалось проверить билет"},{status:403});return NextResponse.json({result:data});
 }
 if(b.action==="mine"){
 const {data,error}=await supabaseAdmin.from("franchize_event_tickets").select("id,status,created_at,table_id,occurrence_id").eq("user_id",user).order("created_at",{ascending:false});
 if(error)throw error;
 return NextResponse.json({tickets:(data||[]).map(t=>{const payload=Buffer.from(JSON.stringify({id:t.id,v:t.created_at})).toString("base64url");return {...t,qr:t.status==="ok"?"franchize_event_"+payload+"."+sign(payload):null};})});
 }
 return NextResponse.json({error:"Неизвестное действие"},{status:400});
 }catch{return NextResponse.json({error:"Ошибка сервера"},{status:500});}
}