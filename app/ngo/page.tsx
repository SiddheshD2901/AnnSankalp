
"use client";
import DashboardBenefits from "@/app/components/DashboardBenefits";

import { useEffect, useState, type FormEvent } from "react";
import InspectionRequest from "@/app/components/InspectionRequest";
import NGORescueJobs from "@/app/components/NGORescueJobs";
import QualityReport from "@/app/components/QualityReport";
import { createClient } from "@/lib/supabase/client";

type Food = {
  id: string;
  donation_mode?:string;
  food_name: string;
  food_category: string;
  quantity_remaining: number;
  pickup_address: string;
  expires_at: string;
  ingredients: string;
  packaging_required: boolean;
  pickup_required: boolean;
};

type Claim = {
  claim_id: string;
  food_name: string;
  quantity_claimed: number;
  claim_status: string;
  claimed_at: string;
};

export default function NGOPage() {
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [verified, setVerified] = useState(false);
  const [reportRefresh,setReportRefresh]=useState(0);
  const [foods, setFoods] = useState<Food[]>([]);
  const [holds,setHolds]=useState<{id:string;food_name:string;quality_level:string; quantity_remaining:number;food_category:string;donation_mode:string}[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [need,setNeed]=useState<number|null>(null);
  const [page, setPage] = useState("overview");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function loadData(id: string) {
    const supabase = createClient();

    const [foodResult, claimResult, preferenceResult] = await Promise.all([
      supabase
        .from("food_listings")
        .select(
          "id, donation_mode, food_name, food_category, quantity_remaining, pickup_address, expires_at, ingredients, packaging_required, pickup_required"
        )
        .in("status", ["available", "partially_claimed"])
        .eq("quality_status", "screened")
        .gt("quantity_remaining", 0)
        .gt("expires_at", new Date().toISOString())
        .order("expires_at"),

      supabase.rpc("get_my_ngo_claims"),

      supabase.from("ngo_match_preferences").select("quantity_needed,remaining_needed,needed_by").eq("ngo_id",id).maybeSingle(),
    ]);

    const {data:held,error:holdError}=await supabase.rpc("v3_quality_holds");
    setHolds(held||[]);
    setReportRefresh(n=>n+1);
    setFoods(foodResult.data || []);
    setClaims(claimResult.data || []);
    const pref=preferenceResult.data;
    setNeed(pref&&Date.parse(pref.needed_by)>Date.now()?pref.remaining_needed??pref.quantity_needed:null);
    const error=foodResult.error||claimResult.error||preferenceResult.error||holdError;
    if (error) setMessage(error.message);
  }

  useEffect(() => {
    async function initialize() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, role, verified")
        .eq("id", user.id)
        .single();

      if (error || !data) {
        setMessage(error?.message || "Profile not found.");
        setLoading(false);
        return;
      }

      if (data.role !== "ngo") {
        window.location.href = "/dashboard";
        return;
      }

      setName(data.full_name);
      setUserId(user.id);
      setVerified(data.verified);

      await loadData(user.id);
      setLoading(false);
    }

    initialize();
  }, []);

  async function claimFood(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selected || !userId) return;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > selected.quantity_remaining || (need !== null && selected.food_category !== "packaged" && quantity>need)
    ) {
      setMessage("Enter a valid claim quantity.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.rpc("v2_claim_with_capacity", {
        p_food_id: selected.id,
        p_quantity: quantity,
      });

      if (error) throw error;
      setSelected(null);
      setMessage("Food claimed successfully!");
      setPage("claims");

      await loadData(userId);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : typeof error === "object" && error !== null && "message" in error
          ? String(error.message)
          : "Could not claim food."
      );

      await loadData(userId);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    window.location.href = "/login";
  }

  const menu = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "food", label: "Find Food", icon: "🍲" },
    { id: "demand", label: "Meal Requirements", icon: "📝" },
    { id: "claims", label: "My Claims", icon: "📋" },
  ];

  const inputStyle =
    "w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-green-700";

  const buttonStyle =
    "rounded-xl bg-[#174B35] px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50";

  const filteredFoods = foods.filter(
    (food) =>
      new Date(food.expires_at).getTime() > Date.now() &&
      (filter === "all" || food.food_category === filter) &&
      food.food_name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <p className="p-10">Loading NGO dashboard...</p>;
  }

  if (!userId) {
    return <p className="p-10 text-red-600">{message}</p>;
  }

  return (
    <div className="portal-v2 portal-ngo portal-with-benefits min-h-screen bg-[#FFF8EC] ">
      <aside className="bg-[#174B35] p-6 text-white md:sticky md:top-0 md:h-screen md:w-64">
        <a href="/" className="text-2xl font-bold">
          AnnSankalp
        </a>

        <p className="mt-1 text-xs text-green-200">
          A commitment against hunger.
        </p>

        <div className="my-8 border-t border-white/20" />

        <p className="mb-4 font-semibold">NGO Workspace</p>

        <nav className="space-y-2">
          {menu.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPage(item.id);
                if(item.id==="food"&&userId)void loadData(userId);
                setSelected(null);
                setMessage("");
              }}
              className={`w-full rounded-xl p-3 text-left ${
                page === item.id
                  ? "bg-white font-semibold text-[#174B35]"
                  : "hover:bg-white/10"
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </nav>

        <button
          onClick={logout}
          className="mt-10 w-full rounded-xl border border-white/30 p-3"
        >
          Logout
        </button>

        <p className="mt-8 text-xs text-green-200">
          Developed by Purva & Siddhesh
        </p>
      </aside>

      <DashboardBenefits role="ngo"/>
      <main className="min-w-0 flex-1 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#174B35]">
              Welcome, {name}!
            </h1>

            <p className="mt-2 text-gray-600">
              Find food. Fulfill needs. Nourish communities.
            </p>
          </div>


        </header>

        {message && (
          <div role="status" className="mb-6 rounded-xl border bg-white p-4">
            {message}
          </div>
        )}

        {page === "overview" && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Available Donations",
                  value: foods.length,
                  icon: "🍲",
                },
                {
                  label: "Total Claimed Meals",
                  value: claims
                    .filter((c) => c.claim_status !== "cancelled")
                    .reduce((sum, c) => sum + c.quantity_claimed, 0),
                  icon: "🍽️",
                },
                {
                  label: "Active Claims",
                  value: claims.filter(
                    (c) => c.claim_status === "claimed"
                  ).length,
                  icon: "📋",
                },
                {
                  label: "Remaining Meal Need",
                  value: need??0,
                  icon: "📝",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm"
                >
                  <span className="text-3xl">{item.icon}</span>
                  <p className="mt-4 text-gray-600">{item.label}</p>
                  <h2 className="mt-2 text-3xl font-bold text-[#174B35]">
                    {item.value}
                  </h2>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-3xl bg-[#174B35] p-8 text-white ngo-hero-photo">
              <h2 className="text-3xl font-bold">
                Find the food your community needs.
              </h2>

              <p className="my-5 text-green-100">
                Discover available food donations and claim the quantity
                your organization requires.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {setPage("food");void loadData(userId)}}
                  className="rounded-xl bg-[#F5A340] px-5 py-3 font-bold text-black"
                >
                  Find Food
                </button>

                <button
                  onClick={() => setPage("demand")}
                  className="rounded-xl border border-white px-5 py-3"
                >
                  Update Requirement
                </button>
              </div>
            </div>
          </>
        )}

        {page === "food" && (
          <section>
            <div className="join-card mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-slate-500">Current meal requirement</p><p className="text-2xl font-bold">{need===null?"Not set":need+" meals"}</p><p className="text-xs text-slate-500">Update your capacity as you receive donations.</p></div><a href="/smart-matching" className="join-outline">Update requirement</a></div>
            <h2 className="mb-5 text-2xl font-bold text-[#174B35]">
              Available Food Donations
            </h2>

            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              <input
                className={inputStyle}
                placeholder="Search food..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                className={inputStyle}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="packaged">Packaged Food</option>
              </select>
            </div>

            <button
              onClick={() => loadData(userId)}
              className="mb-5 text-[#174B35] font-medium"
            >
              Refresh Available Food
            </button>

            <NGORescueJobs refreshKey={reportRefresh} onChange={()=>void loadData(userId)}/>
            {holds.length>0&&<section className="mb-6 grid gap-3"><h3 className="font-bold">Other screened donations</h3>{holds.map(h=><div key={h.id} className="rounded-xl border bg-white p-4"><strong>{h.food_name}</strong> · {h.quality_level==="red"?"Suspended":"Inspection required"}{h.quality_level==="yellow"?<InspectionRequest foodId={h.id} maximum={h.food_category==="packaged"||need===null?h.quantity_remaining:Math.min(need,h.quantity_remaining)} single={h.donation_mode==="single"} refreshKey={reportRefresh} onComplete={()=>void loadData(userId)}/>:<QualityReport foodId={h.id} inline refreshKey={reportRefresh}/>}</div>)}</section>}
            {filteredFoods.length === 0 && holds.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center">
                {verified?"No eligible food donations available right now. Donations appear here after green or yellow screening and before their pickup deadline.":"This demo account is not yet enabled to receive donations."}
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {filteredFoods.map((food) => (
                <article
                  key={food.id}
                  className="overflow-hidden rounded-2xl border bg-white shadow-sm"
                >
                  <div className="bg-green-50 p-6 text-center text-5xl">
                    🍲
                  </div>

                  <div className="space-y-3 p-6">
                    <h3 className="text-xl font-bold text-[#174B35]">
                      {food.food_name}
                    </h3>

                    <p className="capitalize">
                      Category: {food.food_category}
                    </p>
                    <p>Available: {food.quantity_remaining} {food.food_category==="packaged"?"packets":"meals"}</p>
                    <p>Pickup: {food.pickup_address}</p>
                    <p>Ingredients: {food.ingredients || "Not specified"}</p>

                    <p className="text-orange-700 text-sm">
                      Pickup deadline:{" "}
                      {new Date(food.expires_at).toLocaleString()}
                    </p>

                    <p className="text-sm">
                      Packaging assistance:{" "}
                      {food.packaging_required ? "Required" : "Not requested"}
                    </p>

                    <p className="text-sm">
                      Transportation assistance:{" "}
                      {food.pickup_required ? "Required" : "Not requested"}
                    </p>

                    <p className="text-sm text-green-700">
                      Screening record completed; final inspection required.
                    </p>

                    <QualityReport foodId={food.id} inline refreshKey={reportRefresh}/>
                    {verified&&<InspectionRequest foodId={food.id} showReport={false} maximum={food.food_category==="packaged"||need===null?food.quantity_remaining:Math.min(need,food.quantity_remaining)} single={food.donation_mode==="single"} refreshKey={reportRefresh} onComplete={()=>void loadData(userId)}/>}
                  </div>
                </article>
              ))}
            </div>

            {selected && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5">
                <form
                  onSubmit={claimFood}
                  className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8"
                >
                  <h2 className="text-2xl font-bold text-[#174B35]">
                    Claim {selected.food_name}
                  </h2>

                  <p>
                    {selected.quantity_remaining} {selected.food_category==="packaged"?"packets":"meals"} available
                  </p>

                  <label htmlFor="claim-quantity" className="block">
                    Enter required quantity
                  </label>

                  <input
                    id="claim-quantity"
                    className={inputStyle}
                    type="number"
                    min="1"
                    max={selected.food_category==="packaged"||need===null?selected.quantity_remaining:Math.min(need,selected.quantity_remaining)}
                    step="1"
                    value={quantity}
                    readOnly={selected.donation_mode==="single"}
                    onChange={(e) =>
                      setQuantity(Number(e.target.value))
                    }
                    required
                  />

                  <p className="text-sm text-gray-500">
                    You should claim only the quantity your NGO can
                    responsibly collect and distribute.
                  </p>

                  {message && <p role="status">{message}</p>}

                  <div className="flex gap-3">
                    <button
                      disabled={busy}
                      type="submit"
                      className={buttonStyle}
                    >
                      {busy ? "Claiming..." : "Confirm Claim"}
                    </button>

                    <button
                      disabled={busy}
                      type="button"
                      onClick={() => setSelected(null)}
                      className="rounded-xl border px-5 py-3"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        )}

        {page === "demand" && <section className="join-card"><h2 className="text-2xl font-bold">Current meal requirement</h2><p className="mt-3 text-slate-600">Update the number of meals your organization can accept. This is a matching preference, not a public food request.</p><a href="/smart-matching" className="join-button mt-5">Update meal requirement →</a></section>}
        {page === "claims" && (
          <section>
            <h2 className="mb-6 text-2xl font-bold text-[#174B35]">
              My Food Claims
            </h2>

            {claims.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center">
                You have not claimed any food yet.
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {claims.map((claim) => (
                <div
                  key={claim.claim_id}
                  className="rounded-2xl border border-green-100 bg-white p-6"
                >
                  <h3 className="text-xl font-bold text-[#174B35]">
                    {claim.food_name}
                  </h3>

                  <p className="mt-4">
                    Claimed quantity: {claim.quantity_claimed} units
                  </p>

                  <p className="mt-2 text-sm text-gray-600">
                    Claimed at:{" "}
                    {new Date(claim.claimed_at).toLocaleString()}
                  </p>

                  <span className="mt-4 inline-block rounded-full bg-green-100 px-4 py-2 text-sm capitalize text-green-800">
                    {claim.claim_status.replaceAll("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
