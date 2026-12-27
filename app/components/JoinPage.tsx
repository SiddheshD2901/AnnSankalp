import Link from "next/link";
import { roles, type RoleKey } from "@/lib/roles";
export default function JoinPage({role}:{role:RoleKey}){
 const r=roles[role];
 return <div className="join-experience" style={{"--role-accent":r.color} as React.CSSProperties}>
 <header className="join-nav"><Link href="/" className="font-bold text-xl">AnnSankalp <span className="text-sm font-normal">/ {r.label}</span></Link><Link href={`/login?role=${role}`} className="join-outline">Sign in</Link></header>
 <main className="mx-auto max-w-7xl px-6 py-12 md:py-20">
 <section className="join-hero"><div><p className="join-eyebrow">{r.label} network</p><h1>{r.title}</h1><p className="mt-5 text-lg text-slate-600">{r.subtitle}</p><h2 className="mt-6 text-lg font-bold">Your benefits</h2><ul className="join-benefit-list">{r.benefits.map(b=><li key={b}><span aria-hidden="true">✓</span>{b}</li>)}</ul><div className="mt-6 flex flex-wrap gap-3"><Link className="join-button" href={`/login?mode=register&role=${role}`}>Join as {r.label}</Link><Link className="join-outline" href={`/login?role=${role}`}>Already a member</Link></div></div><img src={"/annsankalp/"+r.image} alt="AnnSankalp food rescue initiative" className="join-photo"/></section>
 {r.options.length>0&&<section className="mt-14"><h2 className="text-3xl font-bold">{role==="donor"?"Choose your donation pathway":"Choose your volunteer pathway"}</h2><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{r.options.map(o=><Link key={o} className="join-card hover:border-slate-500" href={`/login?mode=register&role=${role}&category=${encodeURIComponent(o)}`}>{o} <span className="float-right">→</span></Link>)}</div></section>}
 <section className="mt-14"><h2 className="text-3xl font-bold">How it works</h2><div className="mt-5 grid gap-4 md:grid-cols-3">{r.steps.map((s,i)=><div className="join-card" key={s}><span className="join-index">{i+1}</span><p className="mt-3">{s}</p></div>)}</div></section>
 <p className="mt-8 text-sm text-slate-600">Hackathon prototype. Recognition, sponsorship and college service credits are subject to actual verification and partner approval. No real food or payments are processed.</p>
 </main></div>
}
