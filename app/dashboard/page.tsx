
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  verified: boolean;
};

type Donation = {
  id: string;
  food_name: string;
  food_category: string;
  quantity_total: number;
  quantity_remaining: number;
  status: string;
  quality_status: string;
  expires_at: string;
};

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [page, setPage] = useState("overview");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, verified")
        .eq("id", user.id)
        .single();

      if (error) {
        setError(error.message);
        return;
      }
      if (data.role === "admin") {
        window.location.href = "/admin";
        return;
      }
      if (data.role === "ngo") {
         window.location.href = "/ngo";
         return;
        }
        setProfile(data);

      if (data.role === "donor") {
        const { data: food, error: foodError } = await supabase
          .from("food_listings")
          .select(
            "id, food_name, food_category, quantity_total, quantity_remaining, status, quality_status, expires_at"
          )
          .eq("donor_id", user.id)
          .order("created_at", { ascending: false });

        if (foodError) {
          setMessage(foodError.message);
        } else {
          setDonations(food || []);
        }
      }
    }

    loadDashboard();
  }, []);

  async function createDonation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!profile || profile.role !== "donor") return;

    const form = e.currentTarget;
    const values = new FormData(form);

    setSaving(true);
    setMessage("");

    try {
      const quantity = Number(values.get("quantity"));
      const preparedAt = new Date(String(values.get("prepared_at")));
      const expiresAt = new Date(String(values.get("expires_at")));

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Enter a valid quantity.");
      }

      if (
        !Number.isFinite(preparedAt.getTime()) ||
        !Number.isFinite(expiresAt.getTime())
      ) {
        throw new Error("Enter valid dates and times.");
      }

      if (preparedAt.getTime() > Date.now()) {
        throw new Error("Preparation time cannot be in the future.");
      }

      if (
        expiresAt.getTime() <= Date.now() ||
        expiresAt <= preparedAt
      ) {
        throw new Error("Enter a valid future pickup deadline.");
      }

      const supabase = createClient();

      const { data, error } = await supabase
        .from("food_listings")
        .insert({
          donor_id: profile.id,
          food_name: String(values.get("food_name")).trim(),
          description: String(values.get("description")).trim(),
          food_category: values.get("food_category"),
          quantity_total: quantity,
          quantity_remaining: quantity,
          quantity_unit: "meals",
          prepared_at: preparedAt.toISOString(),
          expires_at: expiresAt.toISOString(),
          pickup_address: String(values.get("pickup_address")).trim(),
          ingredients: String(values.get("ingredients")).trim(),
          allergens: String(values.get("allergens")).trim(),
          storage_condition: values.get("storage_condition"),
          packaging_required: values.has("packaging_required"),
          pickup_required: values.has("pickup_required"),
        })
        .select(
          "id, food_name, food_category, quantity_total, quantity_remaining, status, quality_status, expires_at"
        )
        .single();

      if (error) throw error;

      setDonations((old) => [data, ...old]);

      form.reset();
      setMessage(
        "Donation saved successfully! Food quality screening is pending."
      );
      setPage("history");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save donation."
      );
    } finally {
      setSaving(false);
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

  if (error) {
    return <p className="p-10 text-red-600">{error}</p>;
  }

  if (!profile) {
    return <p className="p-10">Loading your dashboard...</p>;
  }

  const inputStyle =
    "w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100";

  const menu = [
    { id: "overview", name: "Overview", icon: "📊" },
    { id: "donate", name: "Donate Food", icon: "🍲" },
    { id: "history", name: "My Donations", icon: "📋" },
    { id: "profile", name: "My Profile", icon: "👤" },
  ];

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

        <p className="mb-4 capitalize font-semibold">
          {profile.role} Dashboard
        </p>

        <nav className="space-y-2">
          {menu
            .filter(
              (item) =>
                profile.role === "donor" ||
                ["overview", "profile"].includes(item.id)
            )
            .map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setPage(item.id);
                  setMessage("");
                }}
                className={`w-full rounded-xl p-3 text-left transition ${
                  page === item.id
                    ? "bg-white text-[#174B35] font-semibold"
                    : "hover:bg-white/10"
                }`}
              >
                {item.icon} {item.name}
              </button>
            ))}
        </nav>

        <button
          onClick={logout}
          className="mt-10 w-full rounded-xl border border-white/30 p-3 hover:bg-white/10"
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
              Welcome, {profile.full_name}!
            </h1>

            <p className="mt-2 text-gray-600">
              Every meal makes a difference.
            </p>
          </div>

          <span className="rounded-full bg-orange-100 px-4 py-2 text-sm text-orange-700">
            {profile.verified
              ? "Verified account"
              : "Verification pending"}
          </span>
        </header>

        {message && (
          <div role="status" className="mb-6 rounded-xl border border-green-200 bg-white p-4">
            {message}
          </div>
        )}

        {page === "overview" && (
          <>
            {profile.role === "donor" ? (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      title: "Total Donations",
                      value: donations.length,
                      icon: "🍲",
                    },
                    {
                      title: "Meals Listed",
                      value: donations.reduce(
                        (sum, d) => sum + d.quantity_total,
                        0
                      ),
                      icon: "🍽️",
                    },
                    {
                      title: "Pending Screening",
                      value: donations.filter(
                        (d) => d.quality_status === "pending"
                      ).length,
                      icon: "🛡️",
                    },
                    {
                      title: "Completed Donations",
                      value: donations.filter(
                        (d) => d.status === "collected"
                      ).length,
                      icon: "✅",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm"
                    >
                      <span className="text-3xl">
                        {item.icon}
                      </span>

                      <p className="mt-4 text-sm text-gray-600">
                        {item.title}
                      </p>

                      <h2 className="mt-2 text-3xl font-bold text-[#174B35]">
                        {item.value}
                      </h2>
                    </div>
                  ))}
                </div>

                <div className="mt-8 grid overflow-hidden rounded-3xl bg-[#174B35] text-white lg:grid-cols-2">
                  <div className="p-8">
                    <h2 className="text-3xl font-bold">
                      Give your surplus food a purpose.
                    </h2>

                    <p className="my-5 text-green-100">
                      Create a donation and help connect available food
                      with communities in need.
                    </p>

                    <button
                      onClick={() => setPage("donate")}
                      className="rounded-xl bg-[#F5A340] px-6 py-3 font-bold text-[#192820]"
                    >
                      + Donate Food
                    </button>
                  </div>

                  <img
                    src="/annsankalp/image_1.png"
                    alt="Food rescue"
                    className="h-64 w-full object-cover"
                  />
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-white p-8">
                <h2 className="text-2xl font-bold capitalize">
                  {profile.role} Workspace
                </h2>
                <p className="mt-2">
                  Your account is active. The role-specific workspace
                  will be connected in the next development stage.
                </p>
              </div>
            )}
          </>
        )}

        {page === "donate" && profile.role === "donor" && (
          <section className="max-w-4xl rounded-3xl bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-2xl font-bold text-[#174B35]">
              Create Food Donation
            </h2>

            <p className="mt-2 text-gray-500">
              Enter accurate details about your unserved surplus food.
            </p>

            <form onSubmit={createDonation} className="mt-8 space-y-6">
              <div>
                <label className="mb-2 block font-medium">
                  Food Name
                </label>
                <input
                  name="food_name"
                  className={inputStyle}
                  placeholder="Vegetable Pulao and Dal"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Description
                </label>
                <textarea
                  name="description"
                  className={inputStyle}
                  rows={3}
                  placeholder="Describe available food"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">
                    Food Category
                  </label>
                  <select name="food_category" className={inputStyle}>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="non-vegetarian">Non-Vegetarian</option>
                    <option value="packaged">Packaged Food</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Estimated Number of Meals
                  </label>
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    step="1"
                    className={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Prepared / Packed At
                  </label>
                  <input
                    name="prepared_at"
                    type="datetime-local"
                    className={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Pickup Deadline
                  </label>
                  <input
                    name="expires_at"
                    type="datetime-local"
                    className={inputStyle}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Ingredients
                </label>
                <textarea
                  name="ingredients"
                  className={inputStyle}
                  rows={2}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Known Allergens
                </label>
                <input
                  name="allergens"
                  className={inputStyle}
                  placeholder="Milk, wheat, nuts, unknown, etc."
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Storage Method
                </label>
                <select name="storage_condition" className={inputStyle}>
                  <option value="hot_holding">Hot Holding</option>
                  <option value="refrigerated">Refrigerated</option>
                  <option value="room_temperature">Room Temperature</option>
                  <option value="sealed_packaged">Sealed Packaged</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Pickup Address
                </label>
                <textarea
                  name="pickup_address"
                  className={inputStyle}
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-4 rounded-xl bg-green-50 p-5">
                <h3 className="font-bold text-[#174B35]">
                  Assistance Required
                </h3>

                <label className="flex items-center gap-3">
                  <input type="checkbox" name="packaging_required" />
                  I need packaging assistance
                </label>

                <label className="flex items-center gap-3">
                  <input type="checkbox" name="pickup_required" />
                  I need transportation assistance
                </label>
              </div>

              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" required className="mt-1" />
                I confirm that these details are accurate and that the
                food is submitted for further screening.
              </label>

              <p className="rounded-lg bg-orange-50 p-4 text-sm text-orange-800">
                Saving a donation does not certify its safety.
                Screening and handling checks are required before
                redistribution.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#174B35] p-4 font-bold text-white disabled:opacity-50"
              >
                {saving ? "Saving Donation..." : "Submit for Screening"}
              </button>
            </form>
          </section>
        )}

        {page === "history" && profile.role === "donor" && (
          <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-[#174B35]">
                My Donations
              </h2>

              <button
                onClick={() => setPage("donate")}
                className="rounded-xl bg-[#174B35] px-5 py-3 text-white"
              >
                + New Donation
              </button>
            </div>

            {donations.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center">
                <h3 className="text-xl font-bold">
                  No donations yet
                </h3>
                <p className="mt-2 text-gray-500">
                  Create your first food donation to get started.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {donations.map((food) => (
                  <div
                    key={food.id}
                    className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <h3 className="text-xl font-bold text-[#174B35]">
                        {food.food_name}
                      </h3>

                      <span className="rounded-full bg-green-50 px-3 py-1 text-sm capitalize">
                        {food.food_category}
                      </span>
                    </div>

                    <p className="mt-4">
                      Total quantity: {food.quantity_total} meals
                    </p>

                    <p>Remaining: {food.quantity_remaining} meals</p>

                    <p className="mt-2 text-sm text-gray-500">
                      Pickup deadline:{" "}
                      {new Date(food.expires_at).toLocaleString()}
                    </p>

                    <div className="mt-4 border-t pt-4">
                      <p className="font-medium capitalize">
                        Quality screening: {food.quality_status}
                      </p>

                      <p className="mt-2 text-orange-600">
                        {food.quality_status === "pending"
                          ? "Awaiting screening"
                          : food.quality_status === "rejected" ||
                              food.quality_status === "flagged"
                            ? "Unavailable for claiming"
                            : new Date(food.expires_at).getTime() <= Date.now()
                              ? "Pickup window expired"
                              : food.status.replaceAll("_", " ")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {page === "profile" && (
          <section className="max-w-xl rounded-2xl bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-2xl font-bold text-[#174B35]">
              My Profile
            </h2>

            <div className="space-y-4">
              <p>Name: {profile.full_name}</p>
              <p>Email: {profile.email}</p>
              <p className="capitalize">Role: {profile.role}</p>
              <p>
                Verification:{" "}
                {profile.verified ? "Verified" : "Pending"}
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
