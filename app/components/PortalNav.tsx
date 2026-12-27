"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function PortalNav() {

  const pathname = usePathname();
  const [role, setRole] = useState("");

  useEffect(() => {

    let active = true;

    async function loadRole() {

      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (active) setRole("");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (active) {
        setRole(data?.role || "");
      }

    }

    loadRole();

    return () => {
      active = false;
    };

  }, [pathname]);

  if (["/","/login","/donate-food","/join-ngo","/join-rescue","/join-sponsor"].includes(pathname)) return null;
  if (!role) return null;

  const links: Record<string, [string, string][]> = {

    donor: [
      ["Dashboard", "/dashboard"],
      ["Packaging Bank", "/packaging"],
      ["Smart Matching", "/smart-matching"],
      ["Food Map", "/operations?tab=map"],
      ["Reports", "/operations"],
      ["Partner Profile", "/partner-profile"],
    ],

    ngo: [
      ["Dashboard", "/ngo"],
      ["Deliveries", "/ngo/deliveries"],
      ["Meal Requirements", "/smart-matching"],
      ["Food Map", "/operations?tab=map"],
      ["Reports", "/operations"],
      ["NGO Profile", "/partner-profile"],
    ],

    admin: [
      ["Dashboard", "/admin"],
      ["Packaging Bank", "/packaging"],
      ["Smart Matching", "/smart-matching"],
      ["Food Map", "/operations?tab=map"],
      ["Reports", "/operations"],
    ],

    rescue: [
      ["Dashboard", "/rescue"],
      ["Vehicle & Availability", "/partner-profile"],
      ["Food Map", "/operations?tab=map"],
    ],

    sponsor: [
      ["Sponsor Home", "/sponsor"],
      ["Packaging Sponsorship", "/packaging"],
      ["Sponsor Profile", "/partner-profile"],
    ],

  };

  return (

    <nav className="relative z-10 flex flex-wrap
      items-center gap-2 border-b bg-white p-3 shadow-sm">

      <a
        href="/"
        className="mr-4 font-bold text-green-900"
      >
        AnnSankalp
      </a>

      {(links[role] || []).map(([label, href]) => (

        <a
          key={href}
          href={href}
          className={`rounded-lg px-4 py-2 text-sm
            font-medium ${
              pathname === href
                ? "bg-green-900 text-white"
                : "text-green-900 hover:bg-green-50"
            }`}
        >

          {label}

        </a>

      ))}

    </nav>

  );

}