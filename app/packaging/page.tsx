"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

type Transaction = {
  id: string;
  transaction_type: string;
  units: number;
  status: string;
  food_id: string | null;
  created_at: string;
};

type Food = {
  id: string;
  food_name: string;
  status: string;
  expires_at: string;
  description?:string;
};

export default function PackagingPage() {

  const [supabase] = useState(() => createClient());

  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [stock, setStock] = useState(0);
  const [units, setUnits] = useState(10);
  const [foodId, setFoodId] = useState("");

  const [foods, setFoods] = useState<Food[]>([]);

  const [transactions, setTransactions] =
    useState<Transaction[]>([]);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {

    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

    if (profileError || !profile) {
      setMessage("Unable to load profile.");
      setLoading(false);
      return;
    }

    setRole(profile.role);
    setName(profile.full_name || "User");

    const { data: inventory, error: stockError } =
      await supabase
        .from("packaging_bank")
        .select("available_units")
        .eq("id", 1)
        .single();

    if (stockError) {
      setMessage(stockError.message);
    } else {
      setStock(inventory?.available_units || 0);
    }

    const { data: records, error: transactionError } =
      await supabase
        .from("packaging_transactions")
        .select("*")
        .order("created_at", { ascending: false });

    if (transactionError) {
      setMessage(transactionError.message);
    } else {
      setTransactions(records || []);
    }

    if (profile.role === "donor") {

      const { data: listings, error: foodError } =
        await supabase
          .from("food_listings")
          .select(`
            id,
            food_name,
            status,
            expires_at, description
          `)
          .eq("donor_id", user.id)
          .gt(
            "expires_at",
            new Date().toISOString()
          )
          .in("status", [
            "available",
            "partially_claimed",
            "claimed",
          ])
          .order("created_at", { ascending: false });

      if (foodError) {
        setMessage(foodError.message);
        setFoods([]);
      } else {
        setFoods((listings || []).filter(f=>f.description?.trim().toLowerCase().startsWith("demo")));
      }

    }

    setLoading(false);

  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function submitRequest() {

    if (
      !Number.isInteger(units) ||
      units < 1 ||
      units > 10000
    ) {
      setMessage("Enter a valid container quantity.");
      return;
    }

    if (role === "donor" && !foodId) {
      setMessage("Please select a food donation.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {

      const { error } = await supabase.rpc(
        "create_packaging_transaction",
        {
          p_type:
            role === "donor" ? "request" : "pledge",

          p_units: units,

          p_food_id:
            role === "donor" ? foodId : null,
        }
      );

      if (error) {
        setMessage(error.message);
      } else {

        setMessage(
          role === "donor"
            ? "Packaging request submitted successfully!"
            : "Sponsorship pledge submitted successfully!"
        );

        await loadData();

      }

    } catch {
      setMessage("Unable to submit request.");
    } finally {
      setBusy(false);
    }

  }

  async function manageTransaction(
    id: string,
    action: string
  ) {

    if (action === "return") {

      const confirmed = window.confirm(
        "Confirm simulated return, cleaning and inspection?"
      );

      if (!confirmed) return;

    }

    setBusy(true);
    setMessage("");

    try {

      const { error } = await supabase.rpc(
        "manage_packaging_transaction",
        {
          p_transaction_id: id,
          p_action: action,
        }
      );

      if (error) {
        setMessage(error.message);
      } else {
        setMessage("Inventory updated successfully.");
        await loadData();
      }

    } catch {
      setMessage("Unable to update transaction.");
    } finally {
      setBusy(false);
    }

  }

  const pending = transactions.filter(
    (t) => t.status === "pending"
  );

  const allocated = transactions
    .filter((t) => t.status === "allocated")
    .reduce((sum, t) => sum + t.units, 0);

  const returned = transactions
    .filter((t) => t.status === "returned")
    .reduce((sum, t) => sum + t.units, 0);

  const dashboard =
    role === "admin"
      ? "/admin"
      : role === "ngo"
      ? "/ngo"
      : role === "rescue"
      ? "/rescue"
      : role==="sponsor"?"/sponsor":"/dashboard";

  if (loading) {

    return (
      <div className="p-10 text-center">
        Loading Packaging Bank...
      </div>
    );

  }

  return (

    <div className="portal-v2 portal-packaging min-h-screen
      bg-[#faf7ed] text-gray-800">

      <header className="flex flex-wrap
        items-center justify-between gap-3
        bg-[#184d36] p-6 text-white">

        <div>

          <h1 className="text-2xl font-bold">
            AnnSankalp
          </h1>

          <p className="text-green-100">
            Reusable Packaging Bank
          </p>

        </div>

        <a
          href={dashboard}
          className="rounded-xl bg-white
          px-5 py-3 text-green-900"
        >
          ← Dashboard
        </a>

      </header>

      <main className="mx-auto max-w-6xl p-6">

        <h2 className="text-3xl font-bold
          text-green-900">
          Welcome, {name}!
        </h2>

        <p className="mb-5 mt-2 text-gray-600">
          Share containers. Reduce packaging waste.
          Support food redistribution.
        </p>

        <div className="mb-6 rounded-xl
          bg-amber-100 p-4 text-sm
          text-amber-900">

          Prototype inventory and sponsorship system.
          Requests and allocations do not represent
          actual physical container fulfillment.

        </div>

        <div className="mb-8 grid grid-cols-2
          gap-4 lg:grid-cols-4">

          {[
            ["Available Containers", stock],
            ["Pending Requests / Pledges", pending.length],
            ["Allocated Containers", allocated],
            ["Returned Containers", returned],
          ].map(([label, value]) => (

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
                {value}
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

        {["donor", "sponsor"].includes(role) && (

          <div className="mb-8 rounded-2xl
            border bg-white p-6 shadow-sm">

            <h3 className="mb-5
              text-xl font-bold">

              {role === "donor"
                ? "Request Reusable Containers"
                : "Sponsor Reusable Containers"}

            </h3>

            {role === "donor" && (

              <div className="mb-4">

                <label className="mb-2 block font-medium">
                  Select Food Donation
                </label>

                {foods.length === 0 ? (

                  <div className="rounded-xl
                    bg-orange-50 p-4">

                    <p className="text-orange-800">
                      No active donations found.
                    </p>

                    <a
                      href="/dashboard"
                      className="mt-3 inline-block
                      rounded-xl bg-green-900
                      px-4 py-2 text-white"
                    >
                      Create Food Donation
                    </a>

                  </div>

                ) : (

                  <select
                    value={foodId}
                    onChange={(e) =>
                      setFoodId(e.target.value)
                    }
                    className="w-full rounded-xl
                    border p-3"
                  >

                    <option value="">
                      Choose an active donation
                    </option>

                    {foods.map((food) => (

                      <option
                        key={food.id}
                        value={food.id}
                      >

                        {food.food_name}

                      </option>

                    ))}

                  </select>

                )}

              </div>

            )}

            <label className="mb-2 block font-medium">
              Number of Containers
            </label>

            <input
              type="number"
              min="1"
              max="10000"
              value={units}
              onChange={(e) =>
                setUnits(Number(e.target.value))
              }
              className="w-full rounded-xl border p-3"
            />

            <button
              onClick={submitRequest}
              disabled={
                busy ||
                (role === "donor" && !foodId)
              }
              className="mt-5 rounded-xl
              bg-green-900 px-6 py-3 text-white
              disabled:opacity-50"
            >

              {busy
                ? "Processing..."
                : role === "donor"
                ? "📦 Request Containers"
                : "🤝 Pledge Containers"}

            </button>

          </div>

        )}

        <div className="mb-5 flex flex-wrap
          items-center justify-between gap-3">

          <h3 className="text-xl font-bold">
            Packaging Transactions
          </h3>

          <button
            onClick={loadData}
            disabled={busy}
            className="rounded-xl border
            bg-white px-4 py-2"
          >
            Refresh
          </button>

        </div>

        {transactions.length === 0 ? (

          <div className="rounded-2xl
            border bg-white p-10 text-center">

            <p className="mb-3 text-5xl">📦</p>

            No packaging transactions yet.

          </div>

        ) : (

          <div className="space-y-4">

            {transactions.map((transaction) => (

              <div
                key={transaction.id}
                className="rounded-2xl border
                bg-white p-5 shadow-sm"
              >

                <div className="flex flex-wrap
                  items-center justify-between gap-3">

                  <h4 className="text-lg font-bold
                    text-green-900">

                    {transaction.transaction_type === "request"
                      ? "Container Request"
                      : "Sponsorship Pledge"}

                  </h4>

                  <span className="rounded-full
                    bg-green-100 px-4 py-1
                    text-sm capitalize text-green-900">

                    {transaction.status}

                  </span>

                </div>

                <p className="mt-3">
                  <b>Containers:</b> {transaction.units}
                </p>

                <p className="mt-2 text-sm text-gray-500">

                  {new Date(
                    transaction.created_at
                  ).toLocaleString()}

                </p>

                {role === "admin" &&
                  transaction.status === "pending" && (

                  <button
                    disabled={busy}
                    onClick={() =>
                      manageTransaction(
                        transaction.id,
                        "approve"
                      )
                    }
                    className="mt-4 rounded-xl
                    bg-green-900 px-5 py-3
                    text-white disabled:opacity-50"
                  >

                    {transaction.transaction_type === "request"
                      ? "Allocate Containers"
                      : "Confirm Containers Received"}

                  </button>

                )}

                {role === "admin" &&
                  transaction.status === "allocated" && (

                  <button
                    disabled={busy}
                    onClick={() =>
                      manageTransaction(
                        transaction.id,
                        "return"
                      )
                    }
                    className="mt-4 rounded-xl
                    bg-green-900 px-5 py-3
                    text-white disabled:opacity-50"
                  >

                    Confirm Demo Return & Cleaning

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