"use client";
import RescueInspections from "@/app/components/RescueInspections";
import DashboardBenefits from "@/app/components/DashboardBenefits";

import { useEffect, useState, useCallback } from "react";
import QualityReport from "@/app/components/QualityReport";
import ServiceReport from "@/app/components/ServiceReport";
import { createClient } from "@/lib/supabase/client";

type Delivery = {
  id: string;
  food_name: string;
  quantity: number;
  pickup_address: string;
  dropoff_address: string;
  packaging_required: boolean;
  delivery_status: string;
  expires_at: string;
};

const statusLabels: Record<string, string> = {
  available: "Available",
  assigned: "Assigned",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  awaiting_confirmation: "Awaiting NGO Confirmation",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function RescueDashboard() {
  const [supabase] = useState(() => createClient());
  const [reportFood,setReportFood]=useState<Record<string,string>>({});
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [category,setCategory]=useState("Independent volunteer");
  const [name, setName] = useState("Rescue Partner");
  const [tab, setTab] = useState("inspections");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, role, verified")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "rescue") {
      window.location.href = "/dashboard";
      return;
    }

    setCategory(String(user.user_metadata?.partner_category || "Independent volunteer"));
    setName(profile.full_name || "Rescue Partner");

    if (!profile.verified) {
      setMessage("This demo rescue account is not yet enabled for pickup or inspections.");
      setDeliveries([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc(
      "get_rescue_jobs"
    );

    if (error) {
      setMessage(error.message);
    } else {
      setDeliveries(data || []);
      const {data:reportRows}=await supabase.rpc("v2_rescue_report_foods");
      setReportFood(Object.fromEntries((reportRows||[]).map((r:{delivery_id:string;food_id:string})=>[r.delivery_id,r.food_id])));
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function acceptDelivery(id: string) {
    setBusy(id);
    setMessage("");

    const { error } = await supabase.rpc(
      "accept_rescue_job",
      { p_delivery_id: id }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Delivery accepted successfully!");
      setTab("active");
    }

    await loadData();
    setBusy("");
  }

  async function updateStatus(id: string, status: string) {
    setBusy(id);
    setMessage("");

    const { error } = await supabase.rpc(
      "update_rescue_status",
      {
        p_delivery_id: id,
        p_status: status,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Delivery status updated.");
    }

    await loadData();
    setBusy("");
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const available = deliveries.filter(
    (d) => d.delivery_status === "available"
  );

  const active = deliveries.filter((d) =>
    [
      "assigned",
      "picked_up",
      "in_transit",
      "awaiting_confirmation",
    ].includes(d.delivery_status)
  );

  const completed = deliveries.filter(
    (d) => d.delivery_status === "delivered"
  );

  const mealsDelivered = completed.reduce(
    (sum, d) => sum + d.quantity,
    0
  );

  const visibleDeliveries =
    tab === "available"
      ? available
      : tab === "active"
      ? active
      : tab === "history"
      ? completed
      : active;

  return (
    <div className="portal-v2 portal-rescue portal-with-benefits min-h-screen bg-[#faf7ed] text-gray-800">

      <header className="flex items-center justify-between
      bg-[#184d36] px-6 py-5 text-white">

        <div>
          <h1 className="text-2xl font-bold">AnnSankalp</h1>
          <p className="text-sm text-green-100">
            Rescue Partner Network
          </p>
        </div>

        <button
          onClick={logout}
          className="rounded-xl bg-white px-5 py-2 text-green-900"
        >
          Logout
        </button>

      </header>

      <div className="mx-auto flex max-w-7xl flex-col
      gap-6 p-5 md:flex-row">

        <aside className="w-full rounded-2xl bg-[#184d36]
        p-5 text-white md:w-64">

          <h2 className="mb-6 text-xl font-bold">
            Rescue Dashboard
          </h2>

          {[
            ["overview", "🏠 Service Report"],
            
            ["inspections", "🚚 Rescue Jobs"],
            
            ["history", "📋 Delivery History"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`mb-2 block w-full rounded-xl
              px-4 py-3 text-left ${
                tab === value
                  ? "bg-white text-green-900"
                  : "hover:bg-green-800"
              }`}
            >
              {label}
            </button>
          ))}

        </aside>

        <DashboardBenefits role="rescue"/>
      <main className="min-w-0 flex-1">

          <h2 className="text-3xl font-bold text-green-900">
            Welcome, {name}!
          </h2>

          <p className="mb-6 mt-2 text-gray-600">
            Connect surplus food with communities in need.
          </p>

          <div className="mb-5 rounded-xl bg-amber-100
          p-3 text-sm text-amber-900">
            Demonstration deliveries only. Physical food
            verification is required before real transportation.
          </div>

          {tab!=="inspections"&&<div className="mb-6 grid grid-cols-2 gap-4
          lg:grid-cols-4">

            {[
              ["Available Pickups", available.length],
              ["Active Deliveries", active.length],
              ["Completed", completed.length],
              ["Food Units Delivered", mealsDelivered],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <p className="text-sm text-gray-500">{label}</p>

                <p className="mt-2 text-3xl font-bold text-green-900">
                  {value}
                </p>
              </div>
            ))}

          </div>}

          {tab==="inspections"&&<RescueInspections onChange={()=>void loadData()}/>}
          {tab!=="inspections"&&<ServiceReport jobs={deliveries} name={name} category={category}/>}
          {message && (
            <div role="status"
              className="mb-5 rounded-xl bg-yellow-100 p-4">
              {message}
            </div>
          )}

          {tab!=="inspections"&&<>
          <div className="mb-4 flex items-center justify-between">

            <h3 className="text-xl font-bold">
              {tab === "available"
                ? "Available Pickup Requests"
                : tab === "history"
                ? "Delivery History"
                : "Active Deliveries"}
            </h3>

            <button
              onClick={loadData}
              className="rounded-lg border bg-white px-4 py-2"
            >
              Refresh
            </button>

          </div>

          {loading ? (
            <p>Loading deliveries...</p>
          ) : visibleDeliveries.length === 0 ? (
            <div className="rounded-2xl border bg-white p-10
            text-center text-gray-500">
              <p className="mb-3 text-4xl">📦</p>
              No deliveries available in this section.
            </div>
          ) : (
            <div className="space-y-4">

              {visibleDeliveries.map((delivery) => (

                <div
                  key={delivery.id}
                  className="rounded-2xl border bg-white p-6 shadow-sm"
                >

                  <div className="mb-4 flex flex-wrap
                  items-center justify-between gap-2">

                    <h3 className="text-xl font-bold text-green-900">
                      {delivery.food_name}
                    </h3>

                    <span className="rounded-full bg-green-100
                    px-3 py-1 text-sm text-green-800">
                      {statusLabels[delivery.delivery_status]}
                    </span>

                  </div>

                  <p className="mb-3">
                    <b>Quantity:</b> {delivery.quantity}
                  </p>

                  <div className="space-y-3 rounded-xl bg-gray-50 p-4">

                    <p>📍 <b>Pickup:</b> {delivery.pickup_address}</p>

                    <p>🏢 <b>Destination:</b> {delivery.dropoff_address}</p>

                    <p>
                      📦 <b>Packaging:</b>{" "}
                      {delivery.packaging_required
                        ? "Reusable packaging required"
                        : "Not requested"}
                    </p>

                    <p>
                      ⏰ <b>Reported deadline:</b>{" "}
                      {new Date(delivery.expires_at).toLocaleString()}
                    </p>

                  </div>

                  {reportFood[delivery.id]&&<QualityReport foodId={reportFood[delivery.id]}/>}
                  <div className="mt-5">

                    {delivery.delivery_status === "available" && (
                      <button
                        disabled={busy === delivery.id}
                        onClick={() => acceptDelivery(delivery.id)}
                        className="rounded-xl bg-green-900
                        px-5 py-3 text-white disabled:opacity-50"
                      >
                        Accept Pickup
                      </button>
                    )}

                    {delivery.delivery_status === "assigned" && (
                      <button
                        disabled={busy === delivery.id}
                        onClick={() =>
                          updateStatus(delivery.id, "picked_up")
                        }
                        className="rounded-xl bg-green-900
                        px-5 py-3 text-white disabled:opacity-50"
                      >
                        Mark Demo Pickup Complete
                      </button>
                    )}

                    {delivery.delivery_status === "picked_up" && (
                      <button
                        disabled={busy === delivery.id}
                        onClick={() =>
                          updateStatus(delivery.id, "in_transit")
                        }
                        className="rounded-xl bg-green-900
                        px-5 py-3 text-white disabled:opacity-50"
                      >
                        Start Delivery
                      </button>
                    )}

                    {delivery.delivery_status === "in_transit" && (
                      <button
                        disabled={busy === delivery.id}
                        onClick={() =>
                          updateStatus(
                            delivery.id,
                            "awaiting_confirmation"
                          )
                        }
                        className="rounded-xl bg-green-900
                        px-5 py-3 text-white disabled:opacity-50"
                      >
                        Arrived at NGO
                      </button>
                    )}

                    {delivery.delivery_status ===
                      "awaiting_confirmation" && (
                      <p className="font-medium text-orange-600">
                        Waiting for NGO to confirm receipt.
                      </p>
                    )}

                  </div>

                </div>
              ))}

            </div>
          )}
          </>}

        </main>

      </div>

    </div>
  );
}