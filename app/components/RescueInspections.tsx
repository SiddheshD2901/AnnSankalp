"use client";
import {useState,useEffect,useCallback} from "react";
import {createClient} from "@/lib/supabase/client";
type Job={food_id:string;ngo_id:string;food_name:string;donor_name:string|null;ngo_name:string;pickup_address:string|null;destination:string|null;quantity:number;packaging:boolean;stage:string;delivery_id:string|null;expires_at:string};
const labels:Record<string,string>={requested:"Available job",accepted:"Accepted",containers_collected:"Containers collected",at_donor:"At donor · inspect",assigned:"Quality OK · ready for pickup",in_transit:"On the way to NGO",picked_up:"Picked up",awaiting_confirmation:"Waiting for NGO receipt",delivered:"Delivered",suspended:"Suspended"};
export default function RescueInspections({onChange}:{onChange?:()=>void}){
 const [jobs,setJobs]=useState<Job[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(""),[checked,setChecked]=useState<Record<string,boolean>>({});
 const load=useCallback(async()=>{const {data,error}=await createClient().rpc("v3_rescue_jobs");if(error)setMessage(error.message);else setJobs(data||[])},[]);
 useEffect(()=>{void load();const t=setInterval(load,5000);return()=>clearInterval(t)},[load]);
 async function step(j:Job,action:string){setBusy(j.food_id+j.ngo_id);setMessage("");try{const {error}=await createClient().rpc("v3_rescue_step",{p_food_id:j.food_id,p_ngo_id:j.ngo_id,p_action:action});if(error)throw error;await load();onChange?.();setMessage(action==="reject"?"Donation suspended.":action==="ok"?"Quality OK recorded. Your delivery is now assigned.":"Updated successfully.")}catch(e){setMessage(typeof e==="object"&&e&&"message" in e?String(e.message):"Action failed.")}finally{setBusy("")}}
 return <section className="space-y-4 mb-8"><div className="flex items-center justify-between gap-3"><h3 className="font-bold text-2xl">Rescue jobs</h3><button className="join-outline" onClick={load}>Refresh</button></div>
 <div className="grid grid-cols-3 gap-2 text-center">{[["Available",jobs.filter(j=>j.stage==="requested").length],["In progress",jobs.filter(j=>!["requested","delivered","suspended"].includes(j.stage)).length],["Delivered",jobs.filter(j=>j.stage==="delivered").length]].map(([label,value])=><div className="rounded-xl bg-white p-3 border" key={label}><p className="text-xs">{label}</p><strong className="text-xl">{value}</strong></div>)}</div>
 {message&&<p role="status" className="rounded-xl bg-white border p-3">{message}</p>}
 {!jobs.length&&<p className="rounded-xl bg-white p-5">No rescue requests yet. Ask the NGO to submit Claim & request rescue partner.</p>}
 {jobs.map(j=>{const key=j.food_id+j.ngo_id;const button=(action:string,label:string,disabled=false,red=false)=><button type="button" className={red?"rounded-xl bg-red-700 text-white px-5 py-3 font-semibold disabled:opacity-50":"join-button disabled:opacity-50"} disabled={!!busy||disabled} onClick={()=>step(j,action)}>{busy===key?"Saving…":label}</button>;return <article className="join-card space-y-4" key={key}>
 <div className="flex justify-between flex-wrap gap-2"><h4 className="font-bold text-xl">{j.food_name} · {j.quantity} units</h4><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">{labels[j.stage]||j.stage}</span></div>
 <p className="text-sm">Pickup deadline: {new Date(j.expires_at).toLocaleString()}</p>
 {j.stage==="requested"?button("accept","Accept rescue job"):<><div className="grid md:grid-cols-2 gap-3"><div className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-bold">NGO · {j.packaging?"CONTAINERS & DROP-OFF":"DROP-OFF"}</p><strong>{j.ngo_name}</strong><p>{j.destination}</p></div><div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold">DONOR · FOOD PICKUP</p><strong>{j.donor_name}</strong><p>{j.pickup_address}</p></div></div>
 <div className="grid grid-cols-4 gap-1 text-xs font-semibold">{["Containers / arrival","Quality check","Pickup","Delivery"].map((s,i)=>{const current=["accepted","containers_collected"].includes(j.stage)?0:j.stage==="at_donor"?1:j.stage==="assigned"?2:3;return <div key={s} className={"border-t-4 pt-2 "+(i<=current?"border-emerald-600":"border-slate-200")}>{s}</div>})}</div>
 {j.stage==="accepted"&&(j.packaging?button("containers","Containers collected at NGO"):button("arrive","Reached donor"))}
 {j.stage==="containers_collected"&&button("arrive","Reached donor")}
 {j.stage==="at_donor"&&<div className="rounded-xl border p-4 space-y-3"><h5 className="font-bold">Food quality check</h5><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!checked[key]} onChange={e=>setChecked(old=>({...old,[key]:e.target.checked}))}/>I checked the documented handling, storage, timing and packaging for this fictional batch; no unresolved concern.</label><div className="flex gap-3 flex-wrap">{button("ok","Quality OK",!checked[key])}{button("reject","Not OK — suspend",false,true)}</div></div>}
 {j.stage==="assigned"&&button("pickup","Food picked up")}
 {["picked_up","in_transit"].includes(j.stage)&&button("dropoff","Delivered to NGO")}
 {j.stage==="awaiting_confirmation"&&<p className="text-amber-800 font-semibold">Delivery recorded. NGO must confirm receipt.</p>}
 {j.stage==="delivered"&&<p className="text-green-800 font-bold">Delivery completed ✓</p>}
 {j.stage==="suspended"&&<p className="text-red-800 font-semibold">Do not collect this donation.</p>}</>}
 </article>})}
 <p className="text-xs text-slate-500">Fictional hackathon workflow. Real distribution requires trained quality review and verified food safety procedures.</p>
 </section>
}
