# Architecture — Hisab Kitaab

## System overview

```mermaid
flowchart TB
  subgraph browser [Browser]
    Pages[Next.js App Router]
  end
  subgraph next [Next.js Server]
    SA[Server Actions]
    API[API Routes]
    MW[Middleware - Auth refresh]
  end
  subgraph supa [Supabase]
    Auth[Auth]
    PG[(PostgreSQL + RLS)]
    ST[Storage - statements]
  end
  subgraph external [External]
    OR[OpenRouter API]
  end
  Pages --> SA
  Pages --> API
  MW --> Auth
  SA --> PG
  SA --> ST
  API --> OR
  API --> PG
```

## Repository layout

```
hisab-kitaab/
├── docs/                    # Plans & specs
├── src/
│   ├── app/                 # Routes (App Router)
│   ├── components/          # UI components
│   ├── lib/
│   │   ├── supabase/        # Browser + server clients
│   │   ├── csv/             # Parsers & categorization
│   │   └── finance/         # Investment capacity, aggregates
│   └── types/               # DB types (generated)
├── supabase/
│   ├── config.toml
│   └── migrations/
├── public/
└── package.json
```

## Authentication flow

1. User signs in via Supabase Auth (email magic link or OAuth).
2. `@supabase/ssr` stores session in cookies.
3. Middleware refreshes session on each request.
4. Server Components / Server Actions use `createServerClient` with user context.
5. Postgres RLS enforces `auth.uid() = user_id` on all user tables.

**Never** expose `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to the browser. Use `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy anon) in clients. See [SUPABASE.md](./SUPABASE.md).

## CSV import flow

1. User selects bank + uploads CSV.
2. File stored in Storage: `statements/{user_id}/{import_id}.csv`.
3. `imports` row created with status `pending`.
4. Server parses CSV via bank adapter → normalized rows.
5. Dedupe by hash `(account_id, date, amount, description)`.
6. Categorize: rules → optional OpenRouter batch → save `transactions`.
7. Recompute `monthly_snapshots` for affected months.
8. Update `imports.status` → `completed` or `failed`.

## Investment capacity

Computed server-side from `monthly_snapshots` + `profiles` settings:

- `fixed_costs_monthly`
- `emergency_buffer_min`
- Conservative band: 70%–90% of safe disposable after buffer

Displayed on dashboard; formula documented in [PLAN.md](./PLAN.md#block-5--investment-capacity-formula).

## Tax return assistant (Phase 2.5)

```mermaid
flowchart LR
  TX[transactions + categories]
  MAP[tax mapping rules]
  ENG[pk rules engine per tax_year]
  AG[tax-assistant AI - suggestions only]
  UI[section review UI]
  EXP[PDF/CSV export]
  TX --> MAP --> ENG
  AG -.-> MAP
  ENG --> UI --> EXP
```

- **Rules engine** owns all numeric tax outcomes; AI never emits final tax liability without engine validation.
- Bank CSV covers only **cash-visible** flows; wizard collects salary certificates, other income, and deductions.
- See [PLAN.md](./PLAN.md#phase-25--tax-return-assistant-pakistan-) for scope, disclaimers, and implementation blocks 9.1–9.5.

## AI integration

| Endpoint | Purpose |
|----------|---------|
| `POST /api/ai/categorize` | Batch categorize uncategorized transactions |
| `POST /api/ai/insights` | Optional monthly narrative (Phase 8.9+) |
| `POST /api/ai/tax-assistant` | Tax mapping suggestions + gap questions (Phase 9.x; engine computes figures) |

Constraints:

- API key only in server env
- Structured JSON output with Zod validation
- Rate limit per user (implement in API route)
- User manual edits override AI permanently

## Security checklist

- [x] RLS on all `public` tables
- [x] Storage policies scoped to `auth.uid()`
- [ ] Views use `security_invoker` if added
- [ ] No secrets in `NEXT_PUBLIC_*` except Supabase publishable (or legacy anon) key
- [ ] OpenRouter key server-only

## Deployment

| Service | Role |
|---------|------|
| Vercel | Next.js hosting |
| Supabase Cloud | Production DB, Auth, Storage |

Environment variables: see `.env.example`.
