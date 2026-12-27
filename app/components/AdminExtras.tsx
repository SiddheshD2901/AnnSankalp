"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Item={id:string;category?:string;units?:number;note:string;status:string;volunteer_id?:string;delivery_id?:string;minutes?:number;sponsor_id?:string};
export default function AdminExtras(){
 const [pledges,setPledges]=useState<Item[]>([]),[logs,setLogs]=useState<Item[]>([]),[msg,setMsg]=useState("");
 async function load(){const db=createClient();const [p,l]=await Promise.all([db.from("sponsor_pledges_v2").select("*"),db.from("rescue_service_logs_v2").select("*")]);setPledges(p.data||[]);setLogs(l.data||[]);if(p.error||l.error)setMsg((p.error||l.error)?.message||"")}
 useEffect(()=>{void load()},[]);
 async function update(table:string,id:string,status:string){if(table==="rescue_service_logs_v2"&&status==="approved"&&!window.confirm("Confirm you reviewed evidence for this fictional volunteer activity?"))return;const {error}=await createClient().from(table).update({status}).eq("id",id);setMsg(error?error.message:"Review saved.");if(!error)await load()}
 return <div className="space-y-5">{msg&&<p role="status">{msg}</p>}<section className="join-card"><h2 className="text-2xl font-bold mb-4">Sponsor inbox</h2>{pledges.length?pledges.map(p=><div key={p.id} className="border-b py-3"><b>{p.category}</b> · {p.units} · {p.status}<p>{p.note}</p><p className="text-xs">Sponsor reference: {p.sponsor_id}</p>{p.status==="pending"&&<button className="join-outline mt-2" onClick={()=>update("sponsor_pledges_v2",p.id,"acknowledged")}>Acknowledge pledge</button>}</div>):"No pledges yet."}</section>
 <section className="join-card"><h2 className="text-2xl font-bold mb-4">Volunteer service review</h2>{logs.length?logs.map(l=><div key={l.id} className="border-b py-3"><b>{l.minutes} minutes · {l.status}</b><p>{l.note}</p><p className="text-xs">Volunteer: {l.volunteer_id} · Delivery: {l.delivery_id}</p>{l.status==="pending"&&<div className="flex gap-2 mt-2"><button className="join-outline" onClick={()=>update("rescue_service_logs_v2",l.id,"approved")}>Approve after evidence review</button><button className="join-outline" onClick={()=>update("rescue_service_logs_v2",l.id,"rejected")}>Reject</button></div>}</div>):"No service logs yet."}</section></div>
}
