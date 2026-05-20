import { createClient } from "@supabase/supabase-js";
import { getSupabaseSecretKey, getSupabaseUrl } from "@/lib/supabase/env";

/**
 * Server-only admin client — bypasses RLS. Never import in client components.
 * Use for cron jobs, webhooks, or trusted server actions only.
 */
export function createAdminClient() {
  const secretKey = getSupabaseSecretKey();
  if (!secretKey) {
    throw new Error(
      "Missing SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) for admin client.",
    );
  }

  return createClient(getSupabaseUrl(), secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
