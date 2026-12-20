
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Food = {
  id: string;
  food_name: string;
  food_category: string;
  quantity_remaining: number;
  pickup_address: string;
  expires_at: string;
  ingredients: string;
  allergens: string;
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

type Demand = {
  id: string;
  food_type: string;
  required_quantity: number;
  urgency: string;
  required_date: string;
  status: string;
};

export default function NGOPage() {
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [verified, setVerified] = useState(false);
  const [foods, setFoods] = useState<Food[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [demands, setDemands] = useState<Demand[]>([]);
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

    const [foodResult, claimResult, demandResult] = await Promise.all([
      supabase
        .from("food_listings")
        .select(
          "id, food_name, food_category, quantity_remaining, pickup_address, expires_at, ingredients, allergens, packaging_required, pickup_required"
        )
        .in("status", ["available", "partially_claimed"])
        .eq("quality_status", "screened")
        .gt("quantity_remaining", 0)
        .gt("expires_at", new Date().toISOString())
        .order("expires_at"),

      supabase.rpc("get_my_ngo_claims"),

      supabase
        .from("ngo_demands")
        .select(
          "id, food_type, required_quantity, urgency, required_date, status"
        )
        .eq("ngo_id", id)
        .order("required_date", { ascending: false }),
    ]);

    setFoods(foodResult.data || []);
    setClaims(claimResult.data || []);
    setDemands(demandResult.data || []);

    const error =
      foodResult.error ||
      claimResult.error ||
      demandResult.error;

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
      quantity > selected.quantity_remaining
    ) {
      setMessage("Enter a valid claim quantity.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.rpc("claim_food", {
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

  async function createDemand(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const values = new FormData(form);
    const quantity = Number(values.get("quantity"));

    if (!userId || !Number.isInteger(quantity) || quantity < 1) {
      setMessage("Enter a valid required quantity.");
      return;
    }

    setBusy(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("ngo_demands")
      .insert({
        ngo_id: userId,
        food_type: values.get("food_type"),
        required_quantity: quantity,
        urgency: values.get("urgency"),
        required_date: values.get("required_date"),
        notes: values.get("notes"),
      });

    if (error) {
      setMessage(error.message);
    } else {
      form.reset();
      setMessage("Food requirement saved successfully!");
      await loadData(userId);
    }

    setBusy(false);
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
    { id: "demand", label: "Demand Board", icon: "📝" },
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
    <div className="min-h-screen bg-[#FFF8EC] md:flex">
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

          <span className="rounded-full bg-orange-100 px-4 py-2 text-sm text-orange-700">
            {verified ? "Verified NGO" : "Verification pending"}
          </span>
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
                  label: "Open Requirements",
                  value: demands.filter(
                    (d) => d.status === "open"
                  ).length,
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

            <div className="mt-8 rounded-3xl bg-[#174B35] p-8 text-white">
              <h2 className="text-3xl font-bold">
                Find the food your community needs.
              </h2>

              <p className="my-5 text-green-100">
                Discover available food donations and claim the quantity
                your organization requires.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setPage("food")}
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

            {filteredFoods.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center">
                No eligible food donations available right now.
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
                    <p>Available: {food.quantity_remaining} meals</p>
                    <p>Pickup: {food.pickup_address}</p>
                    <p>Ingredients: {food.ingredients || "Not specified"}</p>
                    <p>Allergens: {food.allergens || "Unknown"}</p>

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

                    <button
                      className={buttonStyle}
                      onClick={() => {
                        setSelected(food);
                        setQuantity(1);
                        setMessage("");
                      }}
                    >
                      Claim Food
                    </button>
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
                    {selected.quantity_remaining} meals available
                  </p>

                  <label htmlFor="claim-quantity" className="block">
                    Enter required quantity
                  </label>

                  <input
                    id="claim-quantity"
                    className={inputStyle}
                    type="number"
                    min="1"
                    max={selected.quantity_remaining}
                    step="1"
                    value={quantity}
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

        {page === "demand" && (
          <section>
            <form
              onSubmit={createDemand}
              className="max-w-3xl space-y-5 rounded-2xl bg-white p-8"
            >
              <h2 className="text-2xl font-bold text-[#174B35]">
                NGO Demand Board
              </h2>

              <label className="block">Required Food Category</label>
              <select name="food_type" className={inputStyle}>
                <option value="vegetarian">Vegetarian</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="packaged">Packaged Food</option>
              </select>

              <label className="block">Required Meals</label>
              <input
                name="quantity"
                type="number"
                min="1"
                required
                className={inputStyle}
              />

              <label className="block">Required Date</label>
              <input
                name="required_date"
                type="date"
                required
                className={inputStyle}
              />

              <label className="block">Urgency</label>
              <select
                name="urgency"
                defaultValue="medium"
                className={inputStyle}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <label className="block">Additional Requirements</label>
              <textarea
                name="notes"
                placeholder="Dietary restrictions, delivery preferences..."
                className={inputStyle}
              />

              <button disabled={busy} className={buttonStyle}>
                {busy ? "Saving..." : "Save Requirement"}
              </button>
            </form>

            <h3 className="my-6 text-xl font-bold text-[#174B35]">
              Previous Requirements
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              {demands.map((demand) => (
                <div
                  key={demand.id}
                  className="space-y-2 rounded-2xl bg-white p-5"
                >
                  <h3 className="font-bold capitalize">
                    {demand.food_type}
                  </h3>
                  <p>{demand.required_quantity} meals</p>
                  <p>Date: {demand.required_date}</p>
                  <p className="capitalize">
                    Urgency: {demand.urgency}
                  </p>
                  <p className="capitalize">
                    Status: {demand.status}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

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
                    Claimed quantity: {claim.quantity_claimed} meals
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
