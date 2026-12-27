"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

type Match = {
  ngo_name: string;
  area: string;
  quantity_needed: number;
  suggested_quantity: number;
  quantity_unit: string;
  distance_km: number | null;
  needed_by: string;
  match_score: number;
};

type Food = {
  id: string;
  food_name: string;
  quantity_remaining: number;
  quantity_unit: string;
  description: string;
};

export default function SmartMatching() {

  const [supabase] = useState(() => createClient());

  const [role, setRole] = useState("");
  const [area, setArea] = useState("");
  const [quantity, setQuantity] = useState(50);
  const [unit, setUnit] = useState("meals");
  const [deadline, setDeadline] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [foodId, setFoodId] = useState("");

  const [foods, setFoods] = useState<Food[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  const loadData = useCallback(async () => {

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (error || !profile) {
      setMessage("Unable to load profile.");
      return;
    }

    setRole(profile.role);

    if (profile.role === "ngo") {

      const { data: preferences } = await supabase
        .from("ngo_match_preferences")
        .select("*")
        .eq("ngo_id", user.id)
        .maybeSingle();

      if (preferences) {
        setArea(preferences.area);
        setQuantity(preferences.remaining_needed ?? preferences.quantity_needed);
        setUnit(preferences.quantity_unit);

        setLatitude(
          String(preferences.latitude ?? "")
        );

        setLongitude(
          String(preferences.longitude ?? "")
        );

        const date = new Date(preferences.needed_by);

        date.setMinutes(
          date.getMinutes() - date.getTimezoneOffset()
        );

        setDeadline(date.toISOString().slice(0, 16));
      }
    }

    if (["donor", "admin"].includes(profile.role)) {

      let query = supabase
        .from("food_listings")
        .select(`
          id,
          food_name,
          quantity_remaining,
          quantity_unit,
          description
        `)
        .eq("quality_status", "screened")
        .neq("food_category","packaged")
        .in("status", ["available", "partially_claimed"])
        .gt("expires_at", new Date().toISOString())
        .gt("quantity_remaining", 0);

      if (profile.role === "donor") {
        query = query.eq("donor_id", user.id);
      }

      const { data, error: foodError } = await query;

      if (foodError) {
        setMessage(foodError.message);
      } else {
        setFoods(
          (data || []).filter((food) =>
            food.description
              ?.trim()
              .toLowerCase()
              .startsWith("demo")
          )
        );
      }
    }

  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveDemand() {

    if (
      !area.trim() ||
      !unit.trim() ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !deadline ||
      new Date(deadline).getTime() <= Date.now()
    ) {
      setMessage("Enter valid demand details and a future deadline.");
      return;
    }

    if (Boolean(latitude.trim()) !== Boolean(longitude.trim())) {
      setMessage("Enter both coordinates or leave both blank.");
      return;
    }

    const lat = latitude.trim() ? Number(latitude) : null;
    const lon = longitude.trim() ? Number(longitude) : null;

    if (
      (lat !== null &&
        (!Number.isFinite(lat) || Math.abs(lat) > 90)) ||
      (lon !== null &&
        (!Number.isFinite(lon) || Math.abs(lon) > 180))
    ) {
      setMessage("Invalid location coordinates.");
      return;
    }

    setBusy(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Login required.");
      setBusy(false);
      return;
    }

    const { error } = await supabase
      .from("ngo_match_preferences")
      .upsert({
        ngo_id: user.id,
        area: area.trim(),
        quantity_needed: quantity,
        remaining_needed: quantity,
        quantity_unit: unit.trim(),
        latitude: lat,
        longitude: lon,
        needed_by: new Date(deadline).toISOString(),
        updated_at: new Date().toISOString(),
      });

    setMessage(
      error ? error.message : "Meal requirement saved successfully!"
    );

    setBusy(false);
  }

  async function findMatches() {

    if (!foodId) {
      setMessage("Please select a food donation.");
      return;
    }

    setBusy(true);
    setMatches([]);
    setMessage("");
    setSearched(false);

    const { data, error } = await supabase.rpc(
      "v2_find_matching_ngos",
      {
        p_food_id: foodId,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMatches(data || []);
      setSearched(true);
    }

    setBusy(false);
  }

  const dashboard =
    role === "admin"
      ? "/admin"
      : role === "ngo"
      ? "/ngo"
      : "/dashboard";

  return (

    <div className="portal-v2 portal-smart-matching min-h-screen bg-[#faf7ed]
      text-gray-800">

      <header className="flex flex-wrap items-center
        justify-between gap-3 bg-[#184d36]
        p-6 text-white">

        <div>
          <h1 className="text-2xl font-bold">
            AnnSankalp
          </h1>

          <p>Smart Food Distribution</p>
        </div>

        <a
          href={dashboard}
          className="rounded-xl bg-white
          px-5 py-3 text-green-900"
        >
          ← Dashboard
        </a>

      </header>

      <main className="mx-auto max-w-5xl p-6">

        <h2 className="text-3xl font-bold text-green-900">
          Smart NGO Matching
        </h2>

        <p className="mb-6 mt-2 text-gray-600">
          Area and remaining-meal capacity recommendations.
        </p>

        <div className="mb-6 rounded-xl
          bg-amber-100 p-4 text-sm">
          Demonstration recommendations only.
          Use fictional NGO meal requirements.
          Matching does not automatically assign food
          or verify its safety.
        </div>

        {message && (
          <div role="status"
            className="mb-5 rounded-xl
            bg-yellow-100 p-4">
            {message}
          </div>
        )}

        {role === "ngo" && (

          <div className="space-y-4 rounded-2xl
            border bg-white p-6">

            <h3 className="text-xl font-bold">
              Update Current Meal Requirement
            </h3>

            <label className="block">Area</label>

            <input
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Nerul"
              className="w-full rounded-xl border p-3"
            />

            <label className="block">Required Quantity</label>

            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) =>
                setQuantity(Number(e.target.value))
              }
              className="w-full rounded-xl border p-3"
            />

            <label className="block">
              Quantity Unit
            </label>

            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Same unit as food donation"
              className="w-full rounded-xl border p-3"
            />

            <label className="block">Required By</label>

            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-xl border p-3"
            />

            <div className="grid grid-cols-2 gap-3">

              <input
                type="number"
                step="any"
                placeholder="Latitude (optional)"
                value={latitude}
                onChange={(e) =>
                  setLatitude(e.target.value)
                }
                className="min-w-0 rounded-xl border p-3"
              />

              <input
                type="number"
                step="any"
                placeholder="Longitude (optional)"
                value={longitude}
                onChange={(e) =>
                  setLongitude(e.target.value)
                }
                className="min-w-0 rounded-xl border p-3"
              />

            </div>

            <button
              onClick={saveDemand}
              disabled={busy}
              className="rounded-xl bg-green-900
                px-6 py-3 text-white disabled:opacity-50"
            >
              Save Meal Requirement
            </button>

          </div>
        )}

        {["donor", "admin"].includes(role) && (

          <div className="mb-6 rounded-2xl
            border bg-white p-6">

            <h3 className="mb-4 text-xl font-bold">
              Find Suitable NGOs
            </h3>

            <select
              value={foodId}
              onChange={(e) => {
                setFoodId(e.target.value);
                setMatches([]);
                setSearched(false);
              }}
              className="w-full rounded-xl border p-3"
            >

              <option value="">Select donation</option>

              {foods.map((food) => (

                <option value={food.id} key={food.id}>

                  {food.food_name} —{" "}
                  {food.quantity_remaining} {food.quantity_unit}

                </option>

              ))}

            </select>

            <button
              onClick={findMatches}
              disabled={busy}
              className="mt-5 rounded-xl bg-green-900
              px-6 py-3 text-white disabled:opacity-50"
            >

              {busy
                ? "Finding Matches..."
                : "Find Best NGO Matches"}

            </button>

          </div>

        )}

        {searched && matches.length === 0 && (
          <div className="rounded-xl border bg-white p-6">
            No matching NGO demand found.
            Check demand deadline, verification and quantity unit.
          </div>
        )}

        <div className="space-y-4">

          {matches.map((match, index) => (

            <div
              key={index}
              className="rounded-2xl border
                bg-white p-6 shadow-sm"
            >

              <div className="flex flex-wrap
                items-center justify-between gap-3">

                <h3 className="text-xl
                  font-bold text-green-900">

                  #{index + 1} {match.ngo_name}

                </h3>

                <span className="rounded-full bg-green-100
                  px-4 py-2 font-bold text-green-800">

                  Score: {match.match_score}/100

                </span>

              </div>

              <div className="my-4 h-3 overflow-hidden
                rounded-full bg-gray-200">

                <div
                  className="h-full rounded-full bg-green-700"
                  style={{
                    width: `${match.match_score}%`,
                  }}
                />

              </div>

              <div className="space-y-2">

                <p>📍 Area: {match.area}</p>

                <p>
                  Required: {match.quantity_needed}{" "}
                  {match.quantity_unit}
                </p>

                <p>
                  Suggested Allocation: {match.suggested_quantity}{" "}
                  {match.quantity_unit}
                </p>

                <p>
                  Distance:{" "}
                  {match.distance_km === null
                    ? "Location data unavailable"
                    : `${match.distance_km} km straight-line`}
                </p>

                <p>
                  Required by:{" "}
                  {new Date(match.needed_by).toLocaleString()}
                </p>

              </div>

            </div>

          ))}

        </div>

      </main>

    </div>
  );
}