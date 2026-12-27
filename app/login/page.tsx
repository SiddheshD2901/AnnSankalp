
"use client";

import { useEffect, useState } from "react";
import { roles, type RoleKey } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("donor");
  const [category,setCategory] = useState("");
  const [permanent,setPermanent] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    setRegister(params.get("mode") === "register");

    const selectedRole = params.get("role");

    if (
      selectedRole &&
      ["donor", "ngo", "rescue", "sponsor"].includes(selectedRole)
    ) {
      setRole(selectedRole);
      setCategory(params.get("category") || "");
    }
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();

      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              role: role,
              partner_category: category,
              permanent_partner: role==="donor" && permanent,
            },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

        if (error) throw error;

        if (data.session) {
          window.location.href = "/dashboard";
        } else {
          setMessage(
            "Registration submitted! Check your email to verify your account before login."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        window.location.href = "/dashboard";
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const info=roles[role as RoleKey] || roles.donor;
  const inputStyle =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100";

  return (
    <main className="auth-layout" style={{"--role-accent":info.color} as React.CSSProperties}>
      <aside className="auth-benefits">
        <a className="auth-brand" href="/">AnnSankalp <span>A commitment against hunger.</span></a>
        <div className="auth-benefit-content">
          <span className="auth-role">{info.label} network</span>
          <h1>{info.title}</h1>
          <p className="auth-subtitle">{info.subtitle}</p>
          <h2 className="auth-benefit-heading">Your benefits</h2>
          <ul>{info.benefits.map(b=><li key={b}><span aria-hidden="true">✓</span><p>{b}</p></li>)}</ul>
          <img className="auth-role-image" src={"/annsankalp/"+info.image} alt={"AnnSankalp "+info.label+" initiative"}/>
          <p className="auth-credit">Developed by Purva &amp; Siddhesh</p>
        </div>
      </aside>

      <div className="auth-form-panel">
        <div className="auth-form-card">
          <a href="/" className="text-[#174B35]">
            ← Back to homepage
          </a>

          <h2 className="mt-5 text-3xl font-bold" style={{color:info.color}}>
            {register ? "Join as "+info.label : info.label+" sign in"}
          </h2>

          <p className="mt-2 text-gray-600">
            {register
              ? "Join the AnnSankalp food rescue community."
              : "Sign in to your AnnSankalp account."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {!register && <label className="block font-medium">Portal preview<select className={inputStyle+" mt-2"} value={role} onChange={e=>setRole(e.target.value)}><option value="donor">Food donor</option><option value="ngo">NGO</option><option value="rescue">Rescue partner</option><option value="sponsor">Sponsor</option></select></label>}
            {register && (
              <>
                <div>
                  <label htmlFor="name" className="block mb-2 font-medium">
                    Full Name
                  </label>
                  <input
                    id="name"
                    className={inputStyle}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="role" className="block mb-2 font-medium">
                    Register As
                  </label>

                  <select
                    id="role"
                    className={inputStyle}
                    value={role}
                    onChange={(e) => {setRole(e.target.value);setCategory("");setPermanent(false);}}
                  >
                    <option value="donor">Food Donor</option>
                    <option value="ngo">NGO / Receiver</option>
                    <option value="rescue">Rescue Partner</option>
                    <option value="sponsor">Sponsor</option>
                  </select>
                </div>
                {info.options.length>0 && <div><label className="block mb-2 font-medium">Your category</label><select className={inputStyle} value={category} onChange={e=>setCategory(e.target.value)} required><option value="">Choose category</option>{info.options.map(o=><option key={o}>{o}</option>)}</select></div>}
                {role==="donor" && ["Restaurant / Hotel","Hostel / Canteen"].includes(category) && <label className="flex gap-3 items-center"><input type="checkbox" checked={permanent} onChange={e=>setPermanent(e.target.checked)}/> Become a permanent partner (recurring donations)</label>}
              </>
            )}

            <div>
              <label htmlFor="email" className="block mb-2 font-medium">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className={inputStyle}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block mb-2 font-medium">
                Password
              </label>
              <input
                id="password"
                type="password"
                className={inputStyle}
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 font-semibold text-white hover:brightness-95 disabled:opacity-50" style={{background:info.color}}
            >
              {loading
                ? "Please wait..."
                : register
                ? "Create Account"
                : "Login"}
            </button>
          </form>

          {message && (
            <div role="status" className="mt-5 rounded-xl border bg-white p-4 text-sm">
              {message}
            </div>
          )}

          <p className="mt-6 text-center text-gray-600">
            {register ? "Already have an account?" : "New to AnnSankalp?"}

            <button
              onClick={() => {
                setRegister(!register);
                setMessage("");
              }}
              className="ml-2 font-semibold text-[#174B35]"
            >
              {register ? "Login" : "Register"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
