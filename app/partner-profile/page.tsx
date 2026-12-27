"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PartnerProfile() {

  const [supabase] = useState(() => createClient());

  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [donorType, setDonorType] = useState("Restaurant");
  const [beneficiary, setBeneficiary] = useState("Community");
  const [vehicle, setVehicle] = useState("Two-wheeler");
  const [capacity, setCapacity] = useState(10);
  const [available, setAvailable] = useState(false);
  const [selfDelivery, setSelfDelivery] = useState(false);
  const [volunteerCategory,setVolunteerCategory]=useState("Independent volunteer");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {

    async function loadProfile() {

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      setVolunteerCategory(String(user.user_metadata?.partner_category||"Independent volunteer"));
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      setRole(profile?.role || "");
      setName(profile?.full_name || "User");

      const { data, error } = await supabase
        .from("partner_details")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
        return;
      }

      if (data) {

        setOrganization(data.organization_name || "");
        setDonorType(data.donor_type || "Restaurant");
        setBeneficiary(data.beneficiary_group || "Community");
        setVehicle(data.vehicle_type || "Two-wheeler");
        setCapacity(data.carrying_capacity_kg ?? 10);
        setAvailable(data.available_today || false);
        setSelfDelivery(data.self_delivery || false);

      }

    }

    loadProfile();

  }, [supabase]);

  async function saveProfile() {

    setBusy(true);
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Login required.");
      setBusy(false);
      return;
    }

    const { error } = await supabase
      .from("partner_details")
      .upsert({

        user_id: user.id,

        organization_name: organization,

        donor_type:
          role === "donor" ? donorType : null,

        beneficiary_group:
          role === "ngo" ? beneficiary : null,

        vehicle_type:
          role === "rescue" ? vehicle : null,

        carrying_capacity_kg:
          role === "rescue" ? capacity : null,

        available_today: available,

        self_delivery:
          role === "donor" ? selfDelivery : false,

        updated_at: new Date().toISOString(),

      });

    if(!error&&role==="rescue"){const {error:metadataError}=await supabase.auth.updateUser({data:{partner_category:volunteerCategory}});if(metadataError){setMessage(metadataError.message);setBusy(false);return;}}
    setMessage(
      error
        ? error.message
        : "Profile saved successfully!"
    );

    setBusy(false);

  }

  const fieldStyle =
    "w-full rounded-xl border bg-white p-3";

  return (

    <div className="portal-v2 portal-partner-profile min-h-screen
      bg-[#faf7ed] text-gray-800">

      <header className="bg-[#184d36]
        p-6 text-white">

        <h1 className="text-2xl font-bold">
          AnnSankalp
        </h1>

        <p>Partner Registration & Availability</p>

      </header>

      <main className="mx-auto max-w-3xl p-6">

        <h2 className="mb-6 text-3xl
          font-bold text-green-900">

          Profile: {name}

        </h2>

        <div className="space-y-4
          rounded-2xl border bg-white p-6">

          <label className="block font-semibold">
            Organization / Partner Name
          </label>

          <input
            value={organization}
            onChange={(e) =>
              setOrganization(e.target.value)
            }
            className={fieldStyle}
            placeholder="Enter organization name"
          />

          {role === "donor" && (

            <>

              <label className="block font-semibold">
                Donor Category
              </label>

              <select
                value={donorType}
                onChange={(e) =>
                  setDonorType(e.target.value)
                }
                className={fieldStyle}
              >

                {[
                  "Restaurant",
                  "Hotel",
                  "Canteen",
                  "Hostel",
                  "Wedding / Event",
                  "Catering Service",
                  "Individual",
                  "Retail Store",
                ].map((item) => (

                  <option key={item}>{item}</option>

                ))}

              </select>

              <label className="flex items-center gap-3">

                <input
                  type="checkbox"
                  checked={selfDelivery}
                  onChange={(e) =>
                    setSelfDelivery(e.target.checked)
                  }
                />

                I can arrange self-delivery

              </label>

            </>

          )}

          {role === "ngo" && (

            <>

              <label className="block font-semibold">
                Community Served
              </label>

              <select
                value={beneficiary}
                onChange={(e) =>
                  setBeneficiary(e.target.value)
                }
                className={fieldStyle}
              >

                {[
                  "Community",
                  "Children",
                  "Elderly",
                  "Homeless People",
                  "Shelter Home",
                  "Community Kitchen",
                  "Disaster Relief",
                ].map((item) => (

                  <option key={item}>{item}</option>

                ))}

              </select>

            </>

          )}

          {role==="rescue"&&<label className="block font-semibold">Volunteer category<select value={volunteerCategory} className={fieldStyle} onChange={e=>setVolunteerCategory(e.target.value)}>{["NSS student","CEP student","College volunteer","Social worker","Independent volunteer","Delivery partner","NGO volunteer"].map(x=><option key={x}>{x}</option>)}</select></label>}
          {role === "rescue" && (

            <>

              <label className="block font-semibold">
                Available Vehicle
              </label>

              <select
                value={vehicle}
                onChange={(e) =>
                  setVehicle(e.target.value)
                }
                className={fieldStyle}
              >

                {[
                  "Walking",
                  "Bicycle",
                  "Two-wheeler",
                  "Auto-rickshaw",
                  "Car",
                  "Delivery Van",
                ].map((item) => (

                  <option key={item}>{item}</option>

                ))}

              </select>

              <label className="block font-semibold">
                Carrying Capacity (kg)
              </label>

              <input
                type="number"
                min="0"
                value={capacity}
                onChange={(e) =>
                  setCapacity(Number(e.target.value))
                }
                className={fieldStyle}
              />

            </>

          )}

          <label className="flex items-center gap-3
            rounded-xl bg-green-50 p-4">

            <input
              type="checkbox"
              checked={available}
              onChange={(e) =>
                setAvailable(e.target.checked)
              }
            />

            Available Today

          </label>

          <button
            onClick={saveProfile}
            disabled={busy || !role}
            className="rounded-xl bg-green-900
              px-6 py-3 text-white disabled:opacity-50"
          >

            {busy ? "Saving..." : "Save Partner Profile"}

          </button>

          {message && (

            <p role="status"
              className="rounded-xl bg-yellow-100 p-4">

              {message}

            </p>

          )}

        </div>

      </main>

    </div>

  );

}