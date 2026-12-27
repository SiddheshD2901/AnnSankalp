"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

type Food = {
  id: string;
  food_name: string;
  quantity_total: number;
  quantity_remaining: number;
  quantity_unit: string;
  status: string;
  quality_status: string;
  expires_at: string;
  created_at: string;
  latitude: number | null;
  longitude: number | null;
  is_demo: boolean;
};

type Claim = {
  id: string;
  food_name: string;
  quantity_claimed: number;
  quantity_unit: string;
  status: string;
  claimed_at: string;
  is_demo: boolean;
  rescue_assigned: boolean;
};

const locations = [
  { name: "Nerul", lat: 19.033, lng: 73.018 },
  { name: "Vashi", lat: 19.077, lng: 73.000 },
  { name: "Panvel", lat: 18.989, lng: 73.117 },
  { name: "Kharghar", lat: 19.047, lng: 73.070 },
  { name: "Belapur", lat: 19.022, lng: 73.039 },
  { name: "Pen", lat: 18.737, lng: 73.096 },
];

export default function OperationsPage() {

  const [supabase] = useState(() => createClient());
  const [role, setRole] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [tab, setTab] = useState("overview");
  const [message, setMessage] = useState("");
  const [foodId, setFoodId] = useState("");
  const [location, setLocation] = useState("Nerul");
  const [busy, setBusy] = useState(false);

  const mapContainer = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data, error } = await supabase.rpc(
      "get_operations_data"
    );

    if (error) {
      setMessage(error.message);
    } else {
      setRole(data.role);
      setFoods(data.foods || []);
      setClaims(data.claims || []);
    }

  }, [supabase]);

  useEffect(() => {
    if(new URLSearchParams(window.location.search).get("tab")==="map") setTab("map");
    loadData();
  }, [loadData]);

  useEffect(() => {

    if (tab !== "map") return;

    let map: LeafletMap | null = null;
    let cancelled = false;

    async function initializeMap() {

      const L = await import("leaflet");

      if (cancelled || !mapContainer.current) return;

      map = L.map(mapContainer.current).setView(
        [19.033, 73.018],
        11
      );

      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
          maxZoom: 19,
        }
      ).addTo(map);

      const points: [number, number][] = [];

      foods.forEach((food) => {

        if (
          !food.is_demo ||
          food.quality_status!=="screened" ||
          food.latitude === null ||
          food.longitude === null ||
          new Date(food.expires_at).getTime() <= Date.now() ||
          !(role==="rescue"?["available","partially_claimed","claimed"]:["available","partially_claimed"]).includes(food.status) ||
          (role!=="rescue"&&food.quantity_remaining <= 0)
        ) return;

        const position: [number, number] = [
          food.latitude,
          food.longitude,
        ];

        points.push(position);

        const popup = document.createElement("div");

        popup.textContent =
          `${food.food_name} | ` +
          (role==="rescue"?"Assigned demo pickup | ":`${food.quantity_remaining} ${food.quantity_unit} | `) +
          `Status: ${food.quality_status} | Demo area`;

        L.circleMarker(position, {
          radius: 12,
          color: "#184d36",
          fillColor: "#35a56a",
          fillOpacity: 0.9,
        })
          .addTo(map!)
          .bindPopup(popup);

      });

      if (points.length > 0) {

        map.fitBounds(L.latLngBounds(points), {
          padding: [40, 40],
          maxZoom: 14,
        });

      }

    }

    initializeMap().catch(() => {
      if (!cancelled) {
        setMessage("Unable to load map.");
      }
    });

    return () => {
      cancelled = true;
      map?.remove();
    };

  }, [tab, foods, role]);

  async function saveLocation() {

    const place = locations.find(
      (item) => item.name === location
    );

    if (!place || !foodId) {
      setMessage("Select donation and location first.");
      return;
    }

    setBusy(true);

    const { error } = await supabase.rpc(
      "set_demo_food_location",
      {
        p_food_id: foodId,
        p_lat: place.lat,
        p_lng: place.lng,
      }
    );

    setMessage(
      error
        ? error.message
        : "Approximate demo location added to map!"
    );

    await loadData();
    setBusy(false);

  }

  async function markCollected(id: string) {

    if (!window.confirm(
      "Confirm collection of this fictional demo donation?"
    )) return;

    setBusy(true);

    const { error } = await supabase.rpc(
      "mark_demo_claim_collected",
      {
        p_claim_id: id,
      }
    );

    setMessage(
      error
        ? error.message
        : "Collection status updated successfully!"
    );

    await loadData();
    setBusy(false);

  }

  function downloadReport() {

    const escapeCSV = (value: unknown) => {

      let text = String(value ?? "");

      if (/^\s*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    };

    const rows = [
      ["Food", "Quantity", "Unit", "Status", "Claimed At"],
      ...claims.map((claim) => [
        claim.food_name,
        claim.quantity_claimed,
        claim.quantity_unit,
        claim.status,
        claim.claimed_at,
      ]),
    ];

    const csv = rows
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "AnnSankalp_Collection_Report.csv";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

  }

  const collected = claims.filter(
    (claim) => claim.status === "collected"
  );

  const active = foods.filter(
    (food) =>
      ["available", "partially_claimed"].includes(food.status) &&
      food.expires_at &&
      new Date(food.expires_at).getTime() > Date.now() &&
      food.quantity_remaining > 0
  );

  const activity = [
    ...foods.map((food) => ({
      id: `food-${food.id}`,
      text: `Food listing: ${food.food_name}`,
      date: food.created_at,
    })),
    ...claims.map((claim) => ({
      id: `claim-${claim.id}`,
      text: `${claim.food_name} — claim status: ${claim.status}`,
      date: claim.claimed_at,
    })),
  ].sort(
    (a, b) =>
      new Date(b.date).getTime() -
      new Date(a.date).getTime()
  );

  const dashboard =
    role === "ngo" ? "/ngo" :
    role === "admin" ? "/admin" : role==="rescue"?"/rescue":
    "/dashboard";

  return (

    <div className="portal-v2 portal-operations min-h-screen bg-[#faf7ed]
      text-gray-800">

      <header className="bg-[#184d36] p-6 text-white">

        <div className="flex flex-wrap items-center
          justify-between gap-3">

          <div>
            <h1 className="text-2xl font-bold">
              AnnSankalp
            </h1>
            <p>Operations Centre</p>
          </div>

          <a href={dashboard}
            className="rounded-xl bg-white
            px-5 py-3 text-green-900">
            ← Dashboard
          </a>

        </div>

      </header>

      <main className="mx-auto max-w-6xl p-6">

        <nav className="mb-6 flex flex-wrap gap-3">

          {[
            ["overview", "Overview"],
            ["status", "Collection Status"],
            ["map", "Food Map"],
            ["notifications", "Activity Feed"],
            ["reports", "Reports"],
          ].map(([key, title]) => (

            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl px-5 py-3 ${
                tab === key
                  ? "bg-green-900 text-white"
                  : "border bg-white"
              }`}
            >

              {title}

            </button>

          ))}

          <button
            onClick={loadData}
            className="rounded-xl border bg-white px-4 py-3"
          >
            Refresh
          </button>

        </nav>

        {message && (
          <div role="status"
            className="mb-5 rounded-xl bg-yellow-100 p-4">
            {message}
          </div>
        )}

        {tab === "overview" && (

          <>

            <h2 className="mb-5 text-3xl
              font-bold text-green-900">
              Impact Overview
            </h2>

            <div className="grid grid-cols-2
              gap-4 lg:grid-cols-4">

              {[
                ["Visible Food Listings", foods.length],
                ["Active Listings", active.length],
                ["Food Claims", claims.length],
                ["Completed Collections", collected.length],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="rounded-2xl
                    border bg-white p-6"
                >

                  <p className="text-sm text-gray-500">
                    {label}
                  </p>

                  <p className="mt-3 text-3xl
                    font-bold text-green-900">
                    {value}
                  </p>

                </div>

              ))}

            </div>

          </>

        )}

        {tab === "status" && (

          <>

            <h2 className="mb-5 text-2xl font-bold">
              Food Collection Status
            </h2>

            {claims.length === 0 && (
              <p>No food claims found.</p>
            )}

            {claims.map((claim) => (

              <div key={claim.id}
                className="mb-4 rounded-2xl
                border bg-white p-6">

                <h3 className="text-lg font-bold">
                  {claim.food_name}
                </h3>

                <p className="mt-2">
                  Quantity: {claim.quantity_claimed}{" "}
                  {claim.quantity_unit}
                </p>

                <p className="mt-2 font-semibold
                  capitalize text-green-900">
                  Status: {claim.status}
                </p>

                {["admin", "donor"].includes(role) &&
                  claim.is_demo &&
                  !claim.rescue_assigned &&
                  claim.status === "claimed" && (

                  <button
                    disabled={busy}
                    onClick={() =>
                      markCollected(claim.id)
                    }
                    className="mt-4 rounded-xl
                    bg-green-900 px-5 py-3 text-white"
                  >
                    Confirm Demo Collection
                  </button>

                )}

                {claim.rescue_assigned &&
                  claim.status === "claimed" && (

                  <p className="mt-3 text-sm
                    text-orange-700">
                    Collection managed through rescue delivery.
                  </p>

                )}

              </div>

            ))}

          </>

        )}

        {tab === "map" && (

          <>

            <h2 className="mb-5 text-2xl font-bold">
              Interactive Food Rescue Map
            </h2>

            {["donor", "admin"].includes(role) && (

              <div className="mb-5 space-y-3
                rounded-2xl border bg-white p-5">

                <p className="font-semibold">
                  Set Approximate Demo Pickup Location
                </p>

                <select
                  value={foodId}
                  onChange={(e) => setFoodId(e.target.value)}
                  className="w-full rounded-xl border p-3"
                >

                  <option value="">Select demo donation</option>

                  {foods
                    .filter((food) => food.is_demo && new Date(food.expires_at).getTime()>Date.now() && food.quantity_remaining>0)
                    .map((food) => (

                      <option key={food.id} value={food.id}>
                        {food.food_name}
                      </option>

                    ))}

                </select>

                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border p-3"
                >

                  {locations.map((place) => (

                    <option key={place.name}>
                      {place.name}
                    </option>

                  ))}

                </select>

                <button
                  disabled={busy}
                  onClick={saveLocation}
                  className="rounded-xl bg-green-900
                    px-5 py-3 text-white"
                >

                  Add Location to Map

                </button>

              </div>

            )}

            <div
              ref={mapContainer}
              className="relative z-0 h-[450px]
                overflow-hidden rounded-2xl border"
            />

            <p className="mt-4 text-sm text-gray-600">
              Markers represent approximate demo areas,
              not live GPS or exact pickup locations.
            </p>

          </>

        )}

        {tab === "notifications" && (

          <>

            <h2 className="mb-5 text-2xl font-bold">
              Activity Feed
            </h2>

            {activity.length === 0 && (
              <p>No activity yet.</p>
            )}

            {activity.map((item) => (

              <div key={item.id}
                className="mb-3 rounded-xl
                  border bg-white p-5">

                <p className="font-semibold">
                  🔔 {item.text}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  {new Date(item.date).toLocaleString()}
                </p>

              </div>

            ))}

          </>

        )}

        {tab === "reports" && (

          <div className="rounded-2xl
            border bg-white p-6">

            <h2 className="text-2xl font-bold">
              Donation & Collection Reports
            </h2>

            <p className="mt-3">
              Total visible claims: {claims.length}
            </p>

            <p className="mt-2">
              Completed collections: {collected.length}
            </p>

            <button
              onClick={downloadReport}
              className="mt-5 rounded-xl
              bg-green-900 px-6 py-3 text-white"
            >

              Download CSV Report

            </button>

          </div>

        )}

      </main>

    </div>

  );

}