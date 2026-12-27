import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { assessFood } from "@/lib/screening";
import {buildGeminiReport} from "@/lib/gemini-report";
const json=(data:object,status=200)=>NextResponse.json(data,{status});
export async function POST(req:Request){
 try{
  const token=req.headers.get("Authorization")?.replace(/^Bearer\s+/i,"");
  if(!token)return json({error:"Please sign in."},401);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!service)return json({error:"Screening setup incomplete: add the server-only SUPABASE_SERVICE_ROLE_KEY and run the migration."},503);
  const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`}}});
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user)return json({error:"Invalid session."},401);
  const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();
  if(!p)return json({error:"Not authorized."},403);
  const {foodId,correction,refreshReport}=await req.json();
  if(typeof foodId!=="string"||!/^[0-9a-f-]{36}$/i.test(foodId))return json({error:"Invalid donation ID."},400);
  const privileged=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  if(correction)return json({error:"Use the unified Rescue Jobs workflow."},409);
  if(!["donor","admin"].includes(p.role))return json({error:"Not authorized."},403);
  const {data:food,error}=await db.from("food_listings").select("id,donor_id,food_name,description,food_category,ingredients,storage_condition,prepared_at,expires_at,screening_context,status,quality_status").eq("id",foodId).single();
  if(error||!food)return json({error:"Donation not found or migration missing."},404);
  if(p.role==="donor"&&food.donor_id!==user.id)return json({error:"Not your donation."},403);
  if(!food.description?.toLowerCase().trim().startsWith("demo"))return json({error:"Only fictional demo donations may be screened in this prototype."},400);
  if(!refreshReport&&(!["available"].includes(food.status)||!["pending","flagged"].includes(food.quality_status)))return json({error:"Only unclaimed donations awaiting screening may be reviewed."},409);
  const {data:existing}=await privileged.from("food_quality_reports").select("level,review,reasons,ai_generated,review_history").eq("food_id",foodId).maybeSingle();
  if(refreshReport===true){
   if(existing?.review_history?.some((h:{previous_review?:string})=>h.previous_review))return json({error:"Inspection completed. Original report is preserved."},409);
   if(!existing||!["green","yellow","red"].includes(existing.level))return json({error:"Screen this donation first."},409);
   const next=await buildGeminiReport(food,{level:existing.level,reasons:existing.reasons});
   if(!next.ai_generated)return json({error:next.diagnostic||"Gemini explanation unavailable."},503);
   // Only presentation fields change; report level, evidence and claims remain intact.
   const {error}=await privileged.from("food_quality_reports").update({review:next.review,ai_generated:true}).eq("food_id",foodId).eq("level",existing.level);
   if(error)return json({error:"Could not update Gemini explanation."},500);
   return json({...existing,review:next.review,ai_generated:true});
  }
  if(existing)return json(existing);
  const result=assessFood(food);
  const {review,ai_generated}=await buildGeminiReport(food,result);
  // Rule outcome is authoritative; AI text never controls whether a claim is possible.
  const level=result.level;
  const {error:saveError}=await privileged.rpc("v2_store_report",{p_food_id:foodId,p_donor_id:food.donor_id,p_level:level,p_reasons:result.reasons,p_review:review,p_ai:ai_generated,p_evidence:null,p_context:food.screening_context,p_storage:food.storage_condition,p_allergens:null,p_reviewer:user.id});
  if(saveError)return json({error:"Report could not be saved. Check migration or refresh the existing report."},500);
  return json({level,review,reasons:result.reasons,ai_generated});
 }catch{return json({error:"Screening failed. Donation remains unavailable until reviewed."},500)}
}
