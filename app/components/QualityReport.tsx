"use client";
import {useCallback,useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Report={level:string;reasons:string[];review:string;ai_generated?:boolean;review_history?:{previous_review?:string}[]};
export default function QualityReport({foodId,canAnalyze=false,canCorrect=false,canRefreshAI=false,onInspectionComplete,inline=false,refreshKey=0,onScreened}:{foodId:string;canAnalyze?:boolean;canCorrect?:boolean;canRefreshAI?:boolean;onInspectionComplete?:()=>void;inline?:boolean;refreshKey?:number;onScreened?:(level:string)=>void}){
 const [report,setReport]=useState<Report|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const view=useCallback(async (analyze:boolean)=>{
  setBusy(true);setError("");
  try{const db=createClient();
   const {data,error:readError}=await db.from("food_quality_reports").select("level,reasons,review,ai_generated,review_history").eq("food_id",foodId).maybeSingle();
   if(readError)throw readError;
   if(data){setReport(data);if(analyze)onScreened?.(data.level);return}
   if(!analyze){setReport(null);setError("No shared screening report available yet.");return}
   const {data:{session}}=await db.auth.getSession();
   if(!session)throw new Error("Login required.");
   const res=await fetch("/api/quality-check",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({foodId})});
   const result=await res.json();if(!res.ok)throw new Error(result.error);setReport(result);onScreened?.(result.level);
  }catch(e){setError(typeof e==="object"&&e!==null&&"message" in e?String(e.message):"Cannot open report.")}finally{setBusy(false)}
 },[foodId,onScreened]);
 useEffect(()=>{if(inline)void view(false)},[inline,view,refreshKey]);
 async function refreshGemini(){
  setBusy(true);setError("");
  try{const db=createClient();const {data:{session}}=await db.auth.getSession();if(!session)throw new Error("Login required.");
   const res=await fetch("/api/quality-check",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({foodId,refreshReport:true})});
   const data=await res.json();if(!res.ok)throw new Error(data.error);setReport(data);
  }catch(e){setError(e instanceof Error?e.message:"Could not generate Gemini report.")}finally{setBusy(false)}
 }
 const isAllergen=(v:string)=>/allerg|recipe or package label/i.test(v);
 const visibleReasons=report?.reasons.filter(r=>!isAllergen(r))||[];
 const prior=report?.review_history?.find(h=>h.previous_review)?.previous_review;
 const sections=report?.review.split("\n\n").filter(Boolean)||[];
 return <div className="my-4 border rounded-xl p-4 bg-white">
 {inline?<h4 className="font-bold text-slate-800">Food quality screening</h4>:<button type="button" disabled={busy} onClick={()=>view(false)} className="rounded-lg border px-4 py-2 font-semibold">{busy?"Loading…":"View Quality Report"}</button>}
 {inline&&busy&&!report&&<p className="mt-3 text-sm text-slate-500" role="status">Loading screening report…</p>}
 {canAnalyze&&<button type="button" disabled={busy} onClick={()=>view(true)} className="ml-2 rounded-lg bg-slate-800 text-white px-4 py-2">Run screening</button>}
 {error&&<p role="status" className="mt-2 text-sm text-amber-900">{error}</p>}
 {report&&<div className="mt-4">
 <div className="grid grid-cols-3 gap-1">{["green","yellow","red"].map(level=><div key={level} className="rounded-full h-2" style={{background:level===report.level?({green:"#26945c",yellow:"#e2a521",red:"#cf4545"}[level]||"#aaa"):"#dce3e9"}}/>)}</div>
 <p className="mt-3 font-bold">{report.level==="green"?"Green · eligible for demo pickup review":report.level==="yellow"?"Yellow · partner inspection required":"Red · suspended"}</p>
 <div className="mt-3 rounded-xl bg-slate-50 p-4 border border-slate-200"><h4 className="font-bold text-slate-800">{report.ai_generated?"Gemini-assisted food quality report":"Food quality report · recorded screening / inspection"}</h4>
 {visibleReasons.length>0&&<ul className="list-disc pl-5 my-2 text-sm">{visibleReasons.map(r=><li key={r}>{r}</li>)}</ul>}
 <div className="space-y-3 mt-4">{sections.map((section,i)=>{const lines=section.split("\n").filter(line=>!isAllergen(line));if(!lines.length)return null;const heading=lines[0].length<60&&lines[0]===lines[0].toUpperCase();return <section key={i} className="border-t border-slate-200 pt-3">{heading&&<h5 className="text-xs font-bold tracking-wide text-slate-600 mb-2">{lines[0]}</h5>}<p className="text-sm whitespace-pre-wrap leading-relaxed">{lines.slice(heading?1:0).join("\n")}</p></section>})}</div>
 <p className="mt-3 text-xs text-slate-500">Preliminary prototype screening, not a food safety certificate. Gemini does not determine claim eligibility.</p></div>
 {prior&&<details className="mt-3 rounded-lg border p-3"><summary className="cursor-pointer font-semibold">Original screening report</summary><p className="mt-2 text-sm whitespace-pre-wrap">{prior.split("\n").filter(line=>!isAllergen(line)).join("\n")}</p></details>}
 {canRefreshAI&&!prior&&<button type="button" disabled={busy} onClick={refreshGemini} className="mt-3 rounded-lg border px-4 py-2 font-semibold text-sm">{busy?"Generating…":"Generate detailed Gemini report"}</button>}
 </div>}
 {inline&&<button type="button" disabled={busy} onClick={()=>view(false)} className="mt-3 text-sm font-semibold text-slate-600 underline underline-offset-4">Refresh report</button>}
 </div>
}
