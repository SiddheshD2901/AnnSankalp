"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

type Delivery = {
  claim_id: string;
  delivery_id: string | null;
  food_name: string;
  quantity: number;
  claim_status: string;
  delivery_status: string | null;
  expires_at: string;
};

const labels: Record<string, string> = {
  available: "Waiting for Rescue Partner",
  assigned: "Rescue Partner Assigned",
  picked_up: "Food Picked Up",
  in_transit: "Delivery In Transit",
  awaiting_confirmation: "Awaiting Your Confirmation",
  delivered: "Successfully Delivered",
  cancelled: "Cancelled",
};

export default function NGODeliveries() {
  const [supabase] = useState(() => createClient());

  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [addresses, setAddresses] = useState<
    Record<string, string>
  >({});

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data, error } = await supabase.rpc(
      "get_ngo_rescue_deliveries"
    );

    if (error) {
      setMessage(error.message);
      setDeliveries([]);
    } else {
      setDeliveries(data || []);
    }

    setLoading(false);

  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function requestPickup(claimId: string) {
    const address = addresses[claimId]?.trim();

    if (!address || address.length < 5) {
      setMessage("Please enter the delivery destination.");
      return;
    }

    setBusy(claimId);
    setMessage("");

    const { error } = await supabase.rpc(
      "request_rescue_delivery",
      {
        p_claim_id: claimId,
        p_dropoff_address: address,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Rescue pickup requested successfully!");
    }

    await loadData();
    setBusy("");
  }

  async function confirmDelivery(deliveryId: string) {
    const confirmed = window.confirm(
      "Confirm receipt of this demonstration delivery?"
    );

    if (!confirmed) return;

    setBusy(deliveryId);
    setMessage("");

    const { error } = await supabase.rpc(
      "confirm_rescue_delivery",
      {
        p_delivery_id: deliveryId,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Delivery confirmed successfully!");
    }

    await loadData();
    setBusy("");
  }

  const completed = deliveries.filter(
    (d) => d.delivery_status === "delivered"
  );

  const active = deliveries.filter(
    (d) =>
      d.delivery_status !== null &&
      d.delivery_status !== "delivered" &&
      d.delivery_status !== "cancelled"
  );

  const pending = deliveries.filter(
    (d) =>
      !d.delivery_id &&
      d.claim_status === "claimed" &&
      new Date(d.expires_at).getTime() > Date.now()
  );

  return (
    <div className="portal-v2 portal-ngo min-h-screen bg-[#faf7ed] text-gray-800">

      <header className="flex flex-wrap items-center
        justify-between gap-3 bg-[#184d36]
        px-6 py-5 text-white">

        <div>
          <h1 className="text-2xl font-bold">
            AnnSankalp
          </h1>

          <p className="text-sm text-green-100">
            NGO Delivery Management
          </p>
        </div>

        <a
          href="/ngo"
          className="rounded-xl bg-white
          px-5 py-3 text-green-900"
        >
          ← NGO Dashboard
        </a>

      </header>

      <main className="mx-auto max-w-6xl p-6">

        <h2 className="text-3xl font-bold text-green-900">
          Rescue & Delivery Management
        </h2>

        <p className="mb-6 mt-2 text-gray-600">
          Request food transportation and track deliveries.
        </p>

        <div className="mb-6 rounded-xl bg-amber-100
          p-4 text-sm text-amber-900">
          Demonstration mode. Use fictional pickup and
          destination details only.
        </div>

        <div className="mb-8 grid grid-cols-1
          gap-4 sm:grid-cols-3">

          {[
            ["Pending Pickup Request", pending.length],
            ["Active Deliveries", active.length],
            ["Completed Deliveries", completed.length],
          ].map(([label, count]) => (

            <div
              key={label}
              className="rounded-2xl border
              bg-white p-5 shadow-sm"
            >

              <p className="text-sm text-gray-500">
                {label}
              </p>

              <p className="mt-2 text-3xl
                font-bold text-green-900">
                {count}
              </p>

            </div>

          ))}

        </div>

        {message && (
          <div
            role="status"
            className="mb-5 rounded-xl
            bg-yellow-100 p-4"
          >
            {message}
          </div>
        )}

        <div className="mb-5 flex items-center justify-between">

          <h3 className="text-xl font-bold">
            My Food Deliveries
          </h3>

          <button
            onClick={loadData}
            className="rounded-xl border bg-white px-4 py-2"
          >
            Refresh
          </button>

        </div>

        {loading ? (
          <p>Loading delivery information...</p>

        ) : deliveries.length === 0 ? (

          <div className="rounded-2xl border
            bg-white p-10 text-center">

            <p className="mb-3 text-5xl">📦</p>

            <h3 className="text-xl font-bold">
              No food claims found
            </h3>

            <p className="mt-2 text-gray-500">
              Claim an eligible demo donation first.
            </p>

            <a
              href="/ngo"
              className="mt-5 inline-block rounded-xl
              bg-green-900 px-5 py-3 text-white"
            >
              Browse Available Food
            </a>

          </div>

        ) : (

          <div className="space-y-5">

            {deliveries.map((delivery) => (

              <div
                key={delivery.claim_id}
                className="rounded-2xl border
                bg-white p-6 shadow-sm"
              >

                <div className="flex flex-wrap
                  items-center justify-between gap-3">

                  <h3 className="text-xl
                    font-bold text-green-900">
                    {delivery.food_name}
                  </h3>

                  <span className="rounded-full
                    bg-green-100 px-3 py-1
                    text-sm text-green-800">

                    {labels[delivery.delivery_status || ""] ||
                      delivery.claim_status}

                  </span>

                </div>

                <p className="mt-3">
                  <b>Claimed quantity:</b> {delivery.quantity}
                </p>

                <p className="mt-2 text-sm text-gray-600">
                  Reported deadline:{" "}
                  {new Date(
                    delivery.expires_at
                  ).toLocaleString()}
                </p>

                {!delivery.delivery_id &&
                  delivery.claim_status === "claimed" &&
                  new Date(delivery.expires_at).getTime() >
                    Date.now() && (

                  <div className="mt-5 rounded-xl
                    bg-gray-50 p-4">

                    <label className="mb-2 block
                      font-semibold">
                      NGO Destination Address
                    </label>

                    <textarea
                      value={
                        addresses[delivery.claim_id] || ""
                      }
                      onChange={(e) =>
                        setAddresses((previous) => ({
                          ...previous,
                          [delivery.claim_id]: e.target.value,
                        }))
                      }
                      placeholder="Enter fictional demo destination"
                      className="w-full rounded-xl
                      border bg-white p-3"
                      rows={3}
                    />

                    <button
                      onClick={() =>
                        requestPickup(delivery.claim_id)
                      }
                      disabled={busy === delivery.claim_id}
                      className="mt-3 rounded-xl
                      bg-green-900 px-5 py-3
                      text-white disabled:opacity-50"
                    >
                      🚚 Request Rescue Partner
                    </button>

                  </div>
                )}

                {delivery.delivery_status && (

                  <div className="mt-5 rounded-xl
                    bg-green-50 p-4">

                    <h4 className="mb-3 font-bold">
                      Delivery Tracking
                    </h4>

                    {[
                      ["available", "Pickup Requested"],
                      ["assigned", "Partner Assigned"],
                      ["picked_up", "Food Picked Up"],
                      ["in_transit", "In Transit"],
                      [
                        "awaiting_confirmation",
                        "Arrived at NGO",
                      ],
                      ["delivered", "Delivery Confirmed"],
                    ].map(([key, label], index, steps) => {

                      const currentIndex = steps.findIndex(
                        ([status]) =>
                          status === delivery.delivery_status
                      );

                      return (
                        <div
                          key={key}
                          className={`mb-2 flex items-center
                          gap-3 ${
                            index <= currentIndex
                              ? "text-green-800"
                              : "text-gray-400"
                          }`}
                        >

                          <span>
                            {index <= currentIndex ? "✓" : "○"}
                          </span>

                          {label}

                        </div>
                      );
                    })}

                  </div>
                )}

                {delivery.delivery_status ===
                  "awaiting_confirmation" &&
                  delivery.delivery_id && (

                  <button
                    disabled={busy === delivery.delivery_id}
                    onClick={() =>
                      confirmDelivery(delivery.delivery_id!)
                    }
                    className="mt-5 rounded-xl
                    bg-green-900 px-6 py-3
                    text-white disabled:opacity-50"
                  >
                    ✓ Confirm Demo Delivery
                  </button>
                )}

              </div>

            ))}

          </div>

        )}

      </main>

    </div>
  );
}