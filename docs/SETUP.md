# Setup — Hisab Kitaab

Easiest path: **Supabase local** for development, **Supabase Cloud** for production.

## Prerequisites

- Node.js 20+
- pnpm (or npm)
- [Supabase CLI](https://supabase.com/docs/guides/cli) (`brew install supabase/tap/supabase`)
- Docker Desktop (for local Supabase)

## 1. Clone & install

```bash
git clone https://github.com/YOUR_ORG/hisab-kitaab.git
cd hisab-kitaab
pnpm install
```

## 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in values after steps 3–4.

## Fix: "Could not find table public.profiles"

Your Supabase project needs the database schema once:

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project → **SQL Editor**
2. Open `supabase/APPLY_IN_DASHBOARD.sql` from this repo, copy all, paste, **Run**
3. Refresh the app and complete onboarding again

Or via CLI:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

## 3. Local Supabase (recommended for dev)

```bash
# Start local Postgres, Auth, Storage, Studio
supabase start
```

After `supabase start`, copy the printed keys into `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
# Modern (if CLI prints sb_publishable_...):
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
# Or legacy local anon JWT:
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from CLI output>
```

See [SUPABASE.md](./SUPABASE.md) for publishable vs secret keys and the Data API.

Apply migrations:

```bash
supabase db reset
```

Open Studio: http://127.0.0.1:54323

## 4. Production Supabase (when ready)

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Link CLI:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

3. Push migrations:

```bash
supabase db push
```

4. Set Vercel env vars from **Project Settings → API Keys** (Connect dialog):

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (recommended)
   - `SUPABASE_SECRET_KEY` (server-only; optional until admin jobs)
   - Legacy fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY` if publishable not shown yet

5. Add redirect URLs in **Auth → URL Configuration**:

   - `http://localhost:3000/**`
   - `https://your-domain.com/**`

## 5. OpenRouter (optional for AI features)

1. Get an API key from [openrouter.ai](https://openrouter.ai).
2. Add to `.env.local`:

```env
OPENROUTER_API_KEY=sk-or-...
```

## 6. Run the app

```bash
pnpm dev
```

Open http://localhost:3000

## Common commands

| Command | Purpose |
|---------|---------|
| `supabase start` | Start local stack |
| `supabase stop` | Stop local stack |
| `supabase db reset` | Reapply all migrations + seed |
| `supabase migration new name` | New migration file |
| `supabase gen types typescript --local > src/types/database.ts` | Regenerate types |

## Auth testing (local)

- Inbucket (email catcher): http://127.0.0.1:54324
- Magic link emails appear in Inbucket, not your real inbox.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `supabase start` fails | Ensure Docker is running |
| Auth redirect error | Add exact callback URL in Supabase Auth settings |
| RLS blocks inserts | Confirm user is logged in; check policies match `auth.uid()` |
| Empty dashboard | Import CSV or seed dev data |

## Next steps

Follow [ROADMAP.md](./ROADMAP.md) starting at **Milestone 1**.
