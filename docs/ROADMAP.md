# Roadmap — Hisab Kitaab

Track progress by checking items off. See [PLAN.md](./PLAN.md) for full context.

## Milestone 0 — Foundation

- [x] Product plan document
- [x] Architecture document
- [x] README + CONTRIBUTING + LICENSE
- [x] Supabase initial migration
- [x] Next.js app scaffold
- [x] Meezan CSV parser
- [x] Faysal XLS parser
- [x] Upload + parse API + dashboard preview UI
- [ ] GitHub Actions (lint, typecheck)
- [ ] Issue / PR templates

## Milestone 1 — Auth & shell (Block 8.1–8.2)

- [x] Supabase local config
- [ ] Link Supabase Cloud project (`supabase link`)
- [ ] Auth UI (login, signup, callback)
- [ ] Protected `/dashboard` route
- [ ] Profile row on signup (trigger)
- [ ] Landing page with PKR branding
- [ ] Dark / light theme toggle

## Milestone 2 — CSV import (Block 8.3–8.5)

- [ ] Storage bucket + policies
- [ ] Upload UI + bank picker
- [ ] Generic CSV parser (column mapping fallback)
- [ ] First bank adapter (HBL or Meezan — TBD)
- [ ] `imports` status + error handling
- [ ] Transaction list page
- [ ] Manual category edit
- [ ] Rule-based categorization (`src/lib/csv/rules.ts`)

## Milestone 3 — Dashboard & investment (Block 8.6–8.7)

- [ ] Monthly income vs expense chart
- [ ] Category pie chart
- [ ] Savings rate %
- [ ] `monthly_snapshots` recompute job
- [ ] Investment capacity card (Rs. X – Y)
- [ ] Settings: fixed costs + emergency buffer

## Milestone 4 — Planner (Block 8.8)

- [ ] Budget CRUD per category / month
- [ ] Progress bars vs actual spend
- [ ] Goals CRUD + progress

## Milestone 5 — AI & reports (Block 8.9–8.10)

- [ ] OpenRouter categorize API
- [ ] Monthly insights (optional)
- [ ] Reports page
- [ ] PDF export (v1.1)

## Milestone 6 — Launch (Block 8.11–8.12)

- [ ] Performance pass (slow networks)
- [ ] Security review (RLS, storage)
- [ ] Urdu i18n (Phase 1.5)
- [ ] v0.1.0 GitHub release
- [ ] Demo / docs site section

## Phase 2 — Investing (future)

- [ ] PSX holdings (manual + CSV)
- [ ] Mutual fund tracker
- [ ] Watchlist + alerts
- [ ] Household sharing

## Milestone 7 — Pakistan tax return assistant (Phase 2.5)

Prerequisite: Milestones 2–3 stable (categorized transactions + monthly snapshots).

- [ ] `docs/TAX_PK_ASSISTANT.md` (disclaimers, scope, tax year calendar)
- [ ] `src/lib/tax/pk/{tax_year}/` rule pack (slabs, exemptions)
- [ ] Transaction → tax line mapping (salary, WHT, remittance, profit on debt, …)
- [ ] `tax_workbooks` migration + RLS
- [ ] User tax profile (NTN, filer status, tax year)
- [ ] `/dashboard/tax` wizard + section confirm UI
- [ ] Rules engine: net tax estimate from confirmed workbook
- [ ] `POST /api/ai/tax-assistant` (mapping suggestions + gap questions only)
- [ ] Export PDF/CSV for CA review (no IRIS auto-file)

## Contributing focus areas

| Label | Good for |
|-------|----------|
| `bank-csv` | New bank parser |
| `good-first-issue` | Docs, small UI |
| `category-rules` | Keyword categorization |
| `tax-pk` | Rule packs, mapping, tax workbook UI |
