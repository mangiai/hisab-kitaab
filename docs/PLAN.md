# Hisab Kitaab — Product & Build Plan

**Hisab** = budget / accounts · **Kitaab** = ledger / book

**Tagline:** *Track. Save. Grow.* — Your personal finance companion for Pakistan.

**Currency:** Always **PKR** or **Rs.** (never ₹)

---

## Vision

| Horizon | Goal |
|---------|------|
| **MVP** | Best spend tracker + **monthly investment capacity** calculator for Pakistanis |
| **Long-term** | Full personal finance: budgeting, PSX, mutual funds, family sharing, **Pakistan tax prep from statements** |

**Core promise:** Turn messy bank CSVs into clear money insights and smart investment decisions in minutes.

---

## Target audience

- Salaried professionals and freelancers (25–40) in Karachi, Lahore, Islamabad, and other cities
- Users who export CSVs from HBL, UBL, Meezan, Allied, Habib Bank, Bank Alfalah, etc.
- Beginners who want to invest but need budgeting clarity first

---

## MVP features (Phase 1)

| # | Feature | Description |
|---|---------|-------------|
| 1 | **CSV upload & analysis** | Pakistani bank formats; auto + manual categories |
| 2 | **Smart dashboard** | Income vs expenses, pie chart, trends, savings % |
| 3 | **Investment capacity** ⭐ | “You can safely invest Rs. X – Y / month” |
| 4 | **Budget planner** | Monthly limits per category + progress bars |
| 5 | **Reports** | Monthly summary (PDF export in v1.1) |
| 6 | **Goals** | Bike, phone, wedding, emergency fund (PKR) |

### Phase 2 (later)

- PSX portfolio tracker
- Mutual fund tracker
- Watchlist + price alerts
- Household / family sharing

### Phase 2.5 — Tax return assistant (Pakistan) 🇵🇰

**Verdict:** Strong fit after CSV + categorization are solid. Bank statements alone cannot produce a filed return, but they are an excellent **evidence base** for income, withholding, and many expense lines when combined with user inputs (NTN, tax year, filer status, other income).

| Capability | Description |
|------------|-------------|
| **Statement → tax workbook** | Map categorized credits/debits to FBR-oriented buckets (salary, business, remittance, dividend, bank profit, WHT credits, advance tax, etc.) |
| **Pakistan rules engine** | Versioned config per **tax year** (July 1 – June 30): slabs, exemptions, standard deductions, surcharge thresholds — sourced from published FBR schedules, not model memory |
| **Return draft (assistive)** | Pre-fill worksheets aligned with individual return sections; highlight gaps (missing Form 181, other accounts, property rent not in CSV) |
| **Tax return agent** | Server-side AI that explains line items, asks clarifying questions, and proposes figures **only** through the rules engine + user-confirmed facts |
| **Export** | PDF/CSV workbook for user or chartered accountant; optional structured export for manual entry on IRIS (no automated filing in v1) |

**Strict compliance posture (non-negotiable):**

- Product is **tax prep assistance**, not legal advice; prominent disclaimer + “review with a tax professional before filing.”
- No number reaches the UI without passing the **rules engine** (AI suggests mappings; engine computes tax).
- **Human-in-the-loop:** user confirms each section; agent cannot auto-submit to FBR.
- **Audit trail:** which transactions rolled into which line; user overrides logged.
- **Annual rule packs:** `src/lib/tax/pk/{tax_year}/` updated when FBR notifies changes; outdated years read-only.

**Inputs beyond CSV (required for a useful draft):**

- NTN, CNIC, residential status, filer / non-filer status
- Tax year selection
- Salary certificate / Form 181 (WHT) where salary is not fully visible in bank CSV
- Other income not in statements (rent, foreign, capital gains)
- Declared deductions (donations, medical, etc.) with evidence flags

**Out of scope for first tax release:**

- Automated IRIS login or e-filing
- Corporate / partnership returns
- Sales tax / GST returns
- Definitive legal opinions on remittance or crypto treatment (surface as “needs professional review”)

---

## Build blocks (execute in order)

### Block 0 — Decisions ✅

- Product name: **Hisab Kitaab**
- Stack: **Next.js** + **Supabase** + **OpenRouter** (server-side AI)
- Language: **English-first**; Urdu via `next-intl` in Phase 1.5
- License: **MIT**
- Hosting: Vercel (app) + Supabase Cloud (DB/auth/storage)

### Block 1 — Open source foundation

- [x] Planning docs (`docs/`)
- [x] README, CONTRIBUTING, LICENSE
- [ ] CI: lint + typecheck on PR
- [ ] Issue templates

### Block 2 — Design & UX

Screens to design/build (Kepto-style shell, Gen Z brand):

1. Landing
2. Auth (magic link / OAuth)
3. Onboarding (PKR, default bank account)
4. **Overview** (was Dashboard)
5. **Uploads** — CSV + XLSX, 4-step stepper
6. Transactions (+ period pills, export soon)
7. Accounts
8. Categories (system + custom)
9. Insights
10. Settings
11. Investment capacity card (on Overview)
12. Budgets / Goals / Reports / Tax (later)

**Brand:** Primary green `#006633`, accent teal `#00BFA5`, gold `#EAB308`, light + dark mode.

### Block 3 — Supabase backend

- Postgres schema + RLS
- Auth (email + Google optional)
- Storage bucket `statements` (private per user)
- See `supabase/migrations/` and [SETUP.md](./SETUP.md)

### Block 4 — CSV engine

Pipeline: detect bank → parse → dedupe → categorize (rules → AI) → aggregate → investment formula.

Bank adapters live in `src/lib/csv/banks/` (document formats in [BANK_CSV_FORMATS.md](./BANK_CSV_FORMATS.md)).

### Block 5 — Investment capacity formula

```
monthly_income     = sum(credits: Salary, Remittance, …)
monthly_expenses   = sum(debits, excluding internal transfers)
fixed_costs        = user-defined or detected recurring
emergency_buffer   = max(user_min, 10% of 3× monthly expenses)
disposable         = income - expenses - fixed_costs
safe_to_invest     = max(0, disposable - emergency_buffer)
display_range      = 70% – 90% of safe_to_invest (conservative band)
```

### Block 6 — AI (OpenRouter)

- Server-only `OPENROUTER_API_KEY`
- Uses: uncategorized transactions, optional monthly insight text
- Model: `openrouter/auto` or pinned cheap model
- Manual category edit always wins

### Block 6b — Pakistan tax return assistant (Phase 2.5)

Pipeline (after stable categorization + snapshots):

```
transactions + categories + user tax profile
  → tax mapping rules (salary credit, WHT debit, …)
  → rules engine (slabs, credits, net tax) per tax_year pack
  → optional agent (explain gaps, suggest mappings — JSON only)
  → user review UI (section-by-section confirm)
  → export workbook (PDF/CSV)
```

Deliverables:

1. `src/lib/tax/pk/` — versioned rule packs + mapping from transaction categories
2. `tax_workbooks` table — draft state per user per tax year
3. `/dashboard/tax` — wizard: profile → import review → draft → export
4. `POST /api/ai/tax-assistant` — constrained agent; must output schema validated against engine outputs
5. Docs: `docs/TAX_PK_ASSISTANT.md` — disclaimers, supported return types, data requirements

### Block 7 — Implementation phases

| Phase | Deliverable |
|-------|-------------|
| 8.1 | Next.js + Supabase local + env template |
| 8.2 | Auth + profile + dashboard shell |
| 8.3 | CSV upload + first bank parser |
| 8.4 | Transactions + manual categories |
| 8.5 | Rule-based categorization |
| 8.6 | Dashboard charts |
| 8.7 | Investment capacity UI |
| 8.8 | Budgets + goals |
| 8.9 | OpenRouter categorization |
| 8.10 | Reports (+ PDF later) |
| 8.11 | Polish, dark mode, performance |
| 8.12 | Public OSS release |
| 9.1 | Pakistan tax mapping rules + `tax_year` config pack |
| 9.2 | Tax workbook UI + user profile (NTN, filer status) |
| 9.3 | Rules engine (slabs, WHT credit, net tax estimate) |
| 9.4 | Tax return agent API + section review flow |
| 9.5 | Export + disclaimers; accountant-friendly report |

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js 15+ App Router, TypeScript, Tailwind, shadcn/ui |
| Charts | Recharts |
| CSV | PapaParse + per-bank adapters |
| Backend | Supabase (Postgres, Auth, Storage) |
| AI | OpenRouter via API routes |
| i18n (later) | next-intl (en + ur) |

---

## Data model (summary)

- `profiles` — user settings, PKR, investment buffer overrides
- `bank_accounts` — label, bank code
- `imports` — CSV job metadata + storage path
- `transactions` — normalized rows + category
- `categories` — system + user
- `budgets` — monthly per category
- `goals` — PKR targets
- `monthly_snapshots` — cached aggregates for dashboard
- `tax_workbooks` (Phase 2.5) — per user per tax year: profile snapshot, line items, status, overrides

Full SQL: `supabase/migrations/001_initial_schema.sql`

---

## Open questions (resolved for MVP)

| Question | Decision |
|----------|----------|
| Product name | **Hisab Kitaab** |
| Urdu at launch? | English-first; i18n structure early |
| Extra MVP feature | Bank picker on upload + privacy note on CSV |

---

## Related docs

- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design
- [ROADMAP.md](./ROADMAP.md) — milestones & checklist (incl. Milestone 7 — tax assistant)
- [SETUP.md](./SETUP.md) — local dev + Supabase
- [SUPABASE.md](./SUPABASE.md) — publishable/secret keys & Data API
- [BANK_CSV_FORMATS.md](./BANK_CSV_FORMATS.md) — bank CSV specs
