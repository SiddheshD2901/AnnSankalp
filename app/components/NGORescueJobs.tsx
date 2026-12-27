"use client";
import {useState,useEffect,useCallback} from "react";
import {createClient} from "@/lib/supabase/client";
type Job={food_id:string;food_name:string;quantity:number;stage:string;delivery_id:string|null;rescuer:string|null};
export default function NGORescueJobs({refreshKey=0,onChange}:{refreshKey?:number;onChange?:()=>void}){
 const [rows,setRows]=useState<Job[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{const {data,error}=await createClient().rpc("v3_ngo_rescue_jobs");if(error)setMessage(error.message);else setRows(data||[])},[]);
 useEffect(()=>{void load();const t=setInterval(load,5000);return()=>clearInterval(t)},[load,refreshKey]);
 async function confirm(id:string){setBusy(true);const {error}=await createClient().rpc("confirm_rescue_delivery",{p_delivery_id:id});setMessage(error?error.message:"Receipt confirmed. Delivery completed.");await load();onChange?.();setBusy(false)}
 return <section className="rounded-2xl bg-white border p-5 mb-6 space-y-3"><div className="flex justify-between"><h3 className="font-bold text-xl">My rescue requests</h3><button onClick={load} className="text-sm underline">Refresh</button></div>
 {!rows.length&&<p className="text-sm text-slate-500">No requests yet.</p>}{rows.map(r=><div key={r.food_id} className="rounded-xl bg-slate-50 p-3 flex flex-wrap items-center gap-3"><div className="flex-1"><strong>{r.food_name} · {r.quantity} units</strong><p className="text-sm capitalize">{r.stage.replaceAll("_"," ")} · {r.rescuer||"Waiting for partner"}</p></div>{r.stage==="awaiting_confirmation"&&r.delivery_id&&<button className="join-button" disabled={busy} onClick={()=>confirm(r.delivery_id!)}>Confirm received</button>}</div>)}{message&&<p role="status">{message}</p>}</section>
}
