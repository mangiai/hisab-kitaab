/**
 * Supabase connection config — modern keys first, legacy JWT keys as fallback.
 *
 * @see https://supabase.com/docs/guides/getting-started/api-keys
 * - Publishable (`sb_publishable_...`) → browser + SSR with user session (RLS applies)
 * - Secret (`sb_secret_...`) → server-only admin jobs (bypasses RLS)
 *
 * Data API: supabase-js talks to PostgREST at `{url}/rest/v1/` using the publishable key.
 */

export function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  }
  return url;
}

/** Client-safe key (publishable preferred, legacy anon supported). */
export function getSupabasePublishableKey(): string {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!key) {
    throw new Error(
      "Missing Supabase client key. Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (recommended) or NEXT_PUBLIC_SUPABASE_ANON_KEY (legacy).",
    );
  }
  return key;
}

/** Server-only elevated key (secret preferred, legacy service_role supported). */
export function getSupabaseSecretKey(): string | undefined {
  return process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
}

export function hasSupabaseSecretKey(): boolean {
  return Boolean(getSupabaseSecretKey());
}

export function getDataApiBaseUrl(): string {
  return `${getSupabaseUrl().replace(/\/$/, "")}/rest/v1`;
}
