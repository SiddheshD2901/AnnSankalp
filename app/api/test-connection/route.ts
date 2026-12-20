import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
      {
        headers: {
          apikey:
            process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Supabase returned HTTP ${response.status}`
      );
    }

    return NextResponse.json({
      project: "AnnSankalp",
      status: "success",
      message: "Supabase connection successful!",
      developers: ["Purva", "Siddhesh"],
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Connection failed",
      },
      { status: 500 }
    );
  }
}