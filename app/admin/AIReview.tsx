"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AIReview({
  foodId,
}: {
  foodId: string;
}) {
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState("");
  const [error, setError] = useState("");

  async function analyzeFood() {
    setLoading(true);
    setError("");
    setReview("");

    try {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError("Please login first.");
        return;
      }

      const response = await fetch("/api/quality-check", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${session.access_token}`,
        },

        body: JSON.stringify({
          foodId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Analysis failed.");
      } else {
        setReview(data.review);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="my-5 rounded-2xl border
      border-green-200 bg-green-50 p-5">

      <div className="flex items-center gap-3">

        <div className="rounded-xl bg-green-900
          p-3 text-2xl text-white">
          ✨
        </div>

        <div>
          <h3 className="text-xl font-bold text-green-900">
            AI Food Quality Assistant
          </h3>

          <p className="text-sm text-gray-600">
            Powered by Gemini AI
          </p>
        </div>

      </div>

      <p className="mt-4 text-sm text-gray-600">
        Identify missing food information and potential
        concerns before human verification.
      </p>

      <button
        type="button"
        onClick={analyzeFood}
        disabled={loading}
        className="mt-4 rounded-xl bg-green-900
          px-5 py-3 font-semibold text-white
          hover:bg-green-800 disabled:opacity-50"
      >
        {loading ? "Analyzing food..." : "✨ Analyze with AI"}
      </button>

      {loading && (
        <div className="mt-4 rounded-xl border
          bg-white p-4 text-green-900">

          <div className="flex items-center gap-3">

            <div className="h-5 w-5 animate-spin
              rounded-full border-2 border-green-700
              border-t-transparent"
            />

            Preparing your AI review report...

          </div>

        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border
            border-red-200 bg-red-50 p-4
            text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {review && (
        <div className="mt-5 rounded-xl
          border bg-white p-4">

          <h4 className="mb-3 text-lg
            font-bold text-green-900">
            AI Review Report
          </h4>

          <div className="whitespace-pre-wrap
            text-sm leading-7 text-gray-800">
            {review}
          </div>

        </div>
      )}

      <div className="mt-4 rounded-xl bg-amber-100
        p-3 text-sm text-amber-900">

        <strong>Important:</strong> AI-generated guidance
        is for demonstration only. This is not a food
        safety certificate. Physical inspection and
        human verification are required.

      </div>

    </div>
  );
}