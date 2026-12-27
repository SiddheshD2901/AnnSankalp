import {roles,type RoleKey} from "@/lib/roles";
export default function DashboardBenefits({role}:{role:RoleKey}){
 const r=roles[role];
 return <section className="dashboard-benefits-panel" aria-label={r.label+" benefits"}>
 <div className="dashboard-benefits-sticky">
  <img src={"/annsankalp/"+r.image} alt={"AnnSankalp "+r.label+" initiative"} className="dashboard-benefits-photo"/>
  <h2>Your {r.label.toLowerCase()} benefits</h2>
  <ul>{r.benefits.map(b=><li key={b}><span aria-hidden="true">✓</span><span>{b}</span></li>)}</ul>
  <p>Recognition and college credits are subject to partner approval.</p>
 </div></section>
}
