
"use client";
import AdminExtras from "@/app/components/AdminExtras";
import InspectionRequest from "@/app/components/InspectionRequest";
import QualityReport from "@/app/components/QualityReport";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type UserProfile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  verified: boolean;
};

type Food = {
  id: string;
  food_name: string;
  description: string;
  food_category: string;
  quantity_total: number;
  quantity_remaining: number;
  prepared_at: string;
  expires_at: string;
  storage_condition: string;
  ingredients: string;
  allergens: string;
  quality_status: string;
  status: string;
};

type Claim = {
  id: string;
  food_id: string;
  quantity_claimed: number;
  status: string;
};

export default function AdminPage() {
  const [name, setName] = useState("");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [page, setPage] = useState("overview");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  async function loadData() {
    const supabase = createClient();

    const [userResult, foodResult, claimResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, role, verified")
          .order("created_at", { ascending: false }),

        supabase
          .from("food_listings")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("food_claims")
          .select("id, food_id, quantity_claimed, status"),
      ]);

    setUsers(userResult.data || []);
    setFoods(foodResult.data || []);
    setClaims(claimResult.data || []);

    const error =
      userResult.error ||
      foodResult.error ||
      claimResult.error;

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
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (error || !data) {
        setMessage(error?.message || "Profile not found.");
        setLoading(false);
        return;
      }

      if (data.role !== "admin") {
        window.location.href = "/dashboard";
        return;
      }

      setAuthorized(true);
      setName(data.full_name);

      await loadData();
      setLoading(false);
    }

    initialize();
  }, []);

  async function verifyDemoPartner(id:string,verified:boolean){
    if(!window.confirm(verified?"Mark this account as a verified partner for the fictional demo only?":"Remove demo verification?"))return;
    const {error}=await createClient().rpc("v2_set_demo_partner_verification",{p_user_id:id,p_verified:verified});
    setMessage(error?error.message:"Demo partner verification updated.");
    if(!error)await loadData();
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
    { id: "users", label: "User Management", icon: "👥" },
    { id: "food", label: "Food Donations", icon: "🍲" },
    { id: "quality", label: "Quality Monitor", icon: "🛡️" },
    { id: "claims", label: "Food Claims", icon: "📋" },
    { id: "partners", label:"Sponsors & Volunteers", icon:"🤝" },
  ];

  if (loading) {
    return <p className="p-10">Loading admin dashboard...</p>;
  }

  if (!authorized) {
    return <p className="p-10 text-red-600">{message}</p>;
  }

  return (
    <div className="portal-v2 portal-admin min-h-screen bg-[#FFF8EC] ">
      <aside className="bg-[#174B35] p-6 text-white md:sticky md:top-0 md:h-screen md:w-64">
        <a href="/" className="text-2xl font-bold">
          AnnSankalp
        </a>

        <p className="mt-1 text-sm text-green-200">
          Administration Console
        </p>

        <div className="my-8 border-t border-white/20" />

        <nav className="space-y-2">
          {menu.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPage(item.id);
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
          className="mt-10 w-full rounded-xl border p-3"
        >
          Logout
        </button>

        <p className="mt-8 text-xs text-green-200">
          Developed by Purva & Siddhesh
        </p>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-[#174B35]">
            Welcome, {name}!
          </h1>

          <p className="mt-2 text-gray-600">
            AnnSankalp Central Control System
          </p>
        </header>

        <div className="mb-6 rounded-xl bg-orange-50 p-4 text-sm text-orange-800">
          Hackathon demonstration environment.
          Demo screening is not a food safety certification.
        </div>

        {message && (
          <div role="status" className="mb-6 rounded-xl border bg-white p-4">
            {message}
          </div>
        )}

        {page === "overview" && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                label: "Registered Donors",
                value: users.filter((u) => u.role === "donor").length,
              },
              {
                label: "Registered NGOs",
                value: users.filter((u) => u.role === "ngo").length,
              },
              {
                label: "Rescue Partners",
                value: users.filter((u) => u.role === "rescue").length,
              },
              {
                label: "Food Donations",
                value: foods.length,
              },
              {
                label: "Meals Listed",
                value: foods.reduce(
                  (sum, f) => sum + f.quantity_total,
                  0
                ),
              },
              {
                label: "Pending Reviews",
                value: foods.filter(
                  (f) => f.quality_status === "pending"
                ).length,
              },
              {
                label: "Food Claims",
                value: claims.length,
              },
              {
                label: "Meals Claimed",
                value: claims
                  .filter((c) => c.status !== "cancelled")
                  .reduce((sum, c) => sum + c.quantity_claimed, 0),
              },
              {
                label: "Unverified Accounts",
                value: users.filter(
                  (u) => !u.verified && u.role !== "admin"
                ).length,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm"
              >
                <p className="text-gray-500">{item.label}</p>

                <h2 className="mt-3 text-3xl font-bold text-[#174B35]">
                  {item.value}
                </h2>
              </div>
            ))}
          </div>
        )}

        {page === "partners" && <AdminExtras/>}
        {page === "users" && (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-[#174B35]">
              Registered Users
            </h2>

            <input
              className="mb-5 w-full rounded-xl border bg-white p-3"
              placeholder="Search name, email or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="overflow-x-auto rounded-2xl bg-white">
              <table className="w-full text-left">
                <thead className="bg-green-50">
                  <tr>
                    {["Name", "Email", "Role", "Verification"].map(
                      (heading) => (
                        <th key={heading} className="p-4">
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody>
                  {users
                    .filter((u) =>
                      `${u.full_name} ${u.email} ${u.role}`
                        .toLowerCase()
                        .includes(search.toLowerCase())
                    )
                    .map((user) => (
                      <tr key={user.id} className="border-t">
                        <td className="p-4">{user.full_name}</td>
                        <td className="p-4">{user.email}</td>
                        <td className="p-4 capitalize">{user.role}</td>
                        <td className="p-4">
                          {user.verified ? "Verified" : "Pending"}
                          {["ngo","rescue"].includes(user.role)&&<button type="button" className="block mt-2 rounded-lg border px-3 py-1 text-xs" onClick={()=>verifyDemoPartner(user.id,!user.verified)}>{user.verified?"Remove demo approval":"Verify demo partner"}</button>}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Demo partner approval only. Production organization verification requires a separate evidence-based process.
            </p>
          </section>
        )}

        {page === "food" && (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-[#174B35]">
              All Food Donations
            </h2>

            <div className="grid gap-5 lg:grid-cols-2">
              {foods.map((food) => (
                <div
                  key={food.id}
                  className="space-y-3 rounded-2xl bg-white p-6 shadow-sm"
                >
                  <h3 className="text-xl font-bold text-[#174B35]">
                    {food.food_name}
                  </h3>

                  <p>Total: {food.quantity_total} meals</p>
                  <p>Available: {food.quantity_remaining} meals</p>
                  <p className="capitalize">
                    Quality: {food.quality_status}
                  </p>
                  <QualityReport foodId={food.id} inline/>
                  <InspectionRequest foodId={food.id} admin/>
                  <p className="capitalize">
                    Status: {food.status.replaceAll("_", " ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {page === "quality" && (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-[#174B35]">
              Food Screening Monitor
            </h2>

            {!foods.some((f) =>
              ["pending", "flagged"].includes(f.quality_status)
            ) && (
              <div className="rounded-2xl bg-white p-8">
                No donations awaiting screening or partner inspection.
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {foods
                .filter((f) =>
                  ["pending", "flagged"].includes(f.quality_status)
                )
                .map((food) => (
                  <div
                    key={food.id}
                    className="space-y-3 rounded-2xl bg-white p-6 shadow-sm"
                  >
                    <h3 className="text-xl font-bold text-[#174B35]">
                      {food.food_name}
                    </h3>

                    <p>Description: {food.description}</p>
                    <p>Quantity: {food.quantity_total} meals</p>
                    <p>Storage: {food.storage_condition}</p>
                    <p>Ingredients: {food.ingredients}</p>

                    <p>
                      Prepared:{" "}
                      {new Date(food.prepared_at).toLocaleString()}
                    </p>

                    <p>
                      Pickup deadline:{" "}
                      {new Date(food.expires_at).toLocaleString()}
                    </p>

                    <QualityReport foodId={food.id} inline/>
                    <InspectionRequest foodId={food.id} admin/>

                  </div>
                ))}
            </div>


          </section>
        )}

        {page === "claims" && (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-[#174B35]">
              Food Claim Records
            </h2>

            <div className="grid gap-5 lg:grid-cols-2">
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  className="space-y-3 rounded-2xl bg-white p-6 shadow-sm"
                >
                  <h3 className="text-xl font-bold text-[#174B35]">
                    {foods.find((f) => f.id === claim.food_id)
                      ?.food_name || "Donation"}
                  </h3>

                  <p>Claimed: {claim.quantity_claimed} meals</p>
                  <p className="capitalize">Status: {claim.status}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <button
          onClick={loadData}
          className="mt-8 rounded-xl border border-[#174B35] px-5 py-3 text-[#174B35]"
        >
          Refresh Dashboard
        </button>
      </main>
    </div>
  );
}
