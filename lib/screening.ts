export type ScreeningInput = {food_category:string; prepared_at:string; expires_at:string; storage_condition:string; ingredients?:string; allergens?:string; screening_context?:{temperature?:number|null; continuous?:boolean; sealed?:boolean; label_expiry?:string; unserved?:boolean}};
export type ScreeningResult = {level:"green"|"yellow"|"red"; reasons:string[]};
const HOUR=3600000;
// Conservative hackathon-only triage. A green report is not a food safety certificate.
export function assessFood(food:ScreeningInput,now=Date.now(),reviewedColdChain=false):ScreeningResult{
 const from=Date.parse(food.prepared_at),until=Date.parse(food.expires_at),c=food.screening_context||{};
 const red:string[]=[],yellow:string[]=[];
 if(!Number.isFinite(from)||!Number.isFinite(until)||from>now||until<=now||until<=from) red.push("Invalid preparation time or expired pickup deadline.");
 if(c.unserved!==true) yellow.push("Confirm the food is unserved and protected.");
 if(food.food_category==="packaged"){
  if(c.sealed!==true) yellow.push("Confirm the original package is unopened, intact and stored as directed on the label.");
  const expiry=Date.parse(c.label_expiry||"");
  if(!Number.isFinite(expiry)) yellow.push("Confirm the original package expiry date.");
  else if(expiry<=now||until>expiry) red.push("Package expiry has passed or pickup exceeds the expiry.");
  if(food.storage_condition!=="sealed_packaged") yellow.push("Confirm packaging and label storage instructions.");
 }else{
  const storage=food.storage_condition;
  const age=now-from, planned=until-from;
  if(!["room_temperature","refrigerated","outside"].includes(storage)) yellow.push("Select where the food has been kept since preparation: room, refrigerator or outside.");
  else {
   if(c.continuous!==true) yellow.push("Confirm where the food has been kept since preparation; storage was not confirmed in this saved donation.");
   if(storage==="room_temperature"||storage==="outside"){
    // Outdoor/hot-room conditions are uncertain; use the shorter conservative cap.
    const limit=storage==="outside"?HOUR:2*HOUR;
    const label=storage==="outside"?"outside or in a hot room":"at normal indoor room temperature";
    if(age>=limit) red.push("The reported cooked food has already exceeded the prototype holding limit "+label+".");
    else if(planned>=limit) yellow.push("The planned pickup is too late for this storage choice. Arrange an earlier pickup and have the storage history reviewed.");
   } else if(storage==="refrigerated"&&planned>=2*HOUR&&!reviewedColdChain) yellow.push("Longer refrigerated holding requires a qualified review of cooling and cold storage records.");
  }
 }
 if(red.length)return {level:"red",reasons:[...red,...yellow]};
 if(yellow.length)return {level:"yellow",reasons:yellow};
 return {level:"green",reasons:["Reported preparation time, pickup deadline, storage and handling pass the preliminary demo checks. Final inspection and authorized acceptance are still required."]};
}
