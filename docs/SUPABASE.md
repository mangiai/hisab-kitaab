# Supabase — modern keys & Data API

Hisab Kitaab uses Supabase for **Auth**, **Postgres (Data API)**, and **Storage**. Connection is via `@supabase/ssr` + `@supabase/supabase-js` — not raw SQL from the browser.

## Which keys to use

| Key | Env variable | Where | Purpose |
|-----|----------------|-------|---------|
| **Publishable** | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser, Server Components, Route Handlers (with user cookies) | Identifies your app; **RLS applies** when user is logged in |
| **Secret** | `SUPABASE_SECRET_KEY` | Server only (API routes, cron, admin tools) | Elevated access; **bypasses RLS** — never expose |
| Legacy anon | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same as publishable | Fallback until you migrate |
| Legacy service_role | `SUPABASE_SERVICE_ROLE_KEY` | Same as secret | Fallback |

Get keys from [Dashboard → Connect](https://supabase.com/dashboard/project/_/settings/api-keys) or **Settings → API Keys** (create publishable/secret if missing).

Local dev (`supabase start`) may still print **anon** / **service_role** — put those in the legacy env vars; the app accepts both.

## `.env.local` example (cloud)

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## How the app connects

```
Browser / Server (user session)
  → createClient() in src/lib/supabase/client.ts | server.ts
  → publishable key + cookies
  → Data API: GET/POST https://<project>.supabase.co/rest/v1/<table>
  → Postgres RLS (auth.uid())

Trusted server job (no user)
  → createAdminClient() in src/lib/supabase/admin.ts
  → secret key only on server
  → bypasses RLS — use sparingly
```

Code resolves keys in `src/lib/supabase/env.ts`.

## Data API vs supabase-js

They are the same backend:

- **Data API** = auto-generated REST (PostgREST) over your tables.
- **supabase-js** = official client: `.from('transactions').select()` → calls `/rest/v1/transactions`.

You do **not** need a separate “Data API SDK”. Optional raw REST:

```bash
curl "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=*" \
  -H "apikey: ${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}" \
  -H "Authorization: Bearer <user-access-token>"
```

Expose tables under **Integrations → Data API** in the dashboard (default: `public` schema with RLS).

## Security rules for this repo

1. Only **publishable** (or legacy anon) in `NEXT_PUBLIC_*` vars.
2. **Secret** / service_role only in server env (Vercel encrypted, never in git).
3. All user tables have RLS; app uses the user-scoped client for accounts, imports, transactions.
4. Use `createAdminClient()` only for future admin/cron paths (reset account, batch jobs).

## Apply schema

```bash
supabase start          # local
supabase db reset       # migrations + category seed
# or
supabase link --project-ref YOUR_REF
supabase db push        # cloud
```

## Regenerate TypeScript types (optional)

```bash
supabase gen types typescript --local > src/types/database.ts
```

## Related

- [SETUP.md](./SETUP.md) — install & run
- [ARCHITECTURE.md](./ARCHITECTURE.md) — auth + CSV flows
- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
