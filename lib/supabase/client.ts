import { createClient as createSupabaseClient } from "@supabase/supabase-js";

let browserClient:
  | ReturnType<typeof createSupabaseClient>
  | undefined;

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  if (typeof window === "undefined") {
    return createSupabaseClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  if (browserClient) {
    return browserClient;
  }

  let tabId = window.sessionStorage.getItem(
    "annsankalp-tab-id"
  );

  if (!tabId) {
    tabId = crypto.randomUUID();

    window.sessionStorage.setItem(
      "annsankalp-tab-id",
      tabId
    );
  }

  browserClient = createSupabaseClient(url, key, {
    auth: {
      storage: window.sessionStorage,

      storageKey: `annsankalp-auth-${tabId}`,

      persistSession: true,

      autoRefreshToken: true,

      detectSessionInUrl: true,
    },
  });

  return browserClient;
}