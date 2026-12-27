"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import QualityReport from "./QualityReport";
type RequestRow={ngo_id:string;inspection_by:string;created_at:string;assigned_rescue_id:string|null;decision:string;requested_quantity:number|null;journey_stage:string};
type Props={foodId:string;admin?:boolean;onComplete?:()=>void;refreshKey?:number;maximum?:number;single?:boolean;showReport?:boolean};
export default function InspectionRequest({foodId,admin=false,onComplete,refreshKey=0,maximum,single=false,showReport=true}:Props){
 const [rows,setRows]=useState<RequestRow[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[quantity,setQuantity]=useState(single?maximum||1:1),[address,setAddress]=useState("");
 async function load(){const {data,error}=await createClient().from("food_inspection_requests").select("ngo_id,inspection_by,created_at,assigned_rescue_id,decision,requested_quantity,journey_stage").eq("food_id",foodId);if(error){setMessage(error.message);return}setRows(data||[])}
 useEffect(()=>{void load()},[foodId,admin,refreshKey]);
 async function request(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");try{const {error}=await createClient().rpc("v3_request_rescue",{p_food_id:foodId,p_quantity:quantity,p_destination:address});if(error)throw error;await load();setMessage("Rescue request sent! The same partner will inspect and deliver.");onComplete?.()}catch(e){setMessage(typeof e==="object"&&e&&"message" in e?String(e.message):"Request failed")}finally{setBusy(false)}}
 const state=(r:RequestRow)=>r.decision==="suspended"?"Suspended":r.decision==="cleared"?"Inspection OK · delivery assigned":r.assigned_rescue_id?"Rescue partner assigned":"Waiting for rescue partner";
 if(admin)return <div className="rounded-xl bg-slate-50 p-3 text-sm"><h4 className="font-bold">Rescue requests</h4>{rows.length?rows.map(r=><p key={r.ngo_id}>{state(r)}</p>):<p>No requests yet.</p>}</div>;
 const current=rows[0];
 return <div>{showReport&&<QualityReport foodId={foodId} inline refreshKey={refreshKey}/>}
 {current?.requested_quantity!=null?<p className="rounded-xl bg-emerald-50 p-3 font-semibold">{state(current)} · {current.requested_quantity} units</p>:
 <form onSubmit={request} className="mt-3 rounded-xl bg-slate-50 p-4 space-y-3"><h4 className="font-bold">Request inspection & delivery</h4>
 <label className="block">Quantity to claim<input type="number" min="1" max={maximum} readOnly={single} required className="w-full p-2 border rounded-lg bg-white" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label>
 <label className="block">NGO address (container pickup & drop-off)<input required minLength={5} maxLength={500} value={address} onChange={e=>setAddress(e.target.value)} className="w-full p-2 border rounded-lg bg-white" placeholder="Enter NGO demo address"/></label>
 <button className="join-button" disabled={busy||maximum===0}>{busy?"Sending…":"Claim & request rescue partner"}</button></form>}
 {message&&<p role="status" className="mt-2 text-sm">{message}</p>}</div>
}
