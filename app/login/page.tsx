
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("donor");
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

  const inputStyle =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100";

  return (
    <main className="min-h-screen bg-[#FFF8EC] grid lg:grid-cols-2">
      <div
        className="hidden lg:flex flex-col justify-between p-12 bg-cover bg-center text-white"
        style={{
          backgroundImage:
            "linear-gradient(#174B3599,#174B35ee),url('/annsankalp/image_1.png')",
        }}
      >
        <div>
          <h1 className="text-4xl font-bold">AnnSankalp</h1>
          <p>A commitment against hunger.</p>
        </div>

        <div>
          <h2 className="text-5xl font-bold leading-tight">
            Together, we can make every meal count.
          </h2>
          <p className="mt-6 text-lg">
            Rescue food. Reduce waste. Nourish communities.
          </p>
        </div>

        <p>Developed by Purva & Siddhesh</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <a href="/" className="text-[#174B35]">
            ← Back to homepage
          </a>

          <h2 className="mt-8 text-3xl font-bold text-[#174B35]">
            {register ? "Create your account" : "Welcome back"}
          </h2>

          <p className="mt-2 text-gray-600">
            {register
              ? "Join the AnnSankalp food rescue community."
              : "Sign in to your AnnSankalp account."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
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
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="donor">Food Donor</option>
                    <option value="ngo">NGO / Receiver</option>
                    <option value="rescue">Rescue Partner</option>
                    <option value="sponsor">Sponsor</option>
                  </select>
                </div>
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
              className="w-full rounded-xl bg-[#174B35] py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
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
