# Hisab Kitaab

**Hisab** (budget) · **Kitaab** (ledger) — personal finance for Pakistan.

*Track. Save. Grow.*

Turn bank CSV exports into spending insights and a clear **monthly investment capacity** in PKR — built for HBL, UBL, Meezan, and other Pakistani banks.

## Features (roadmap)

- CSV upload & auto-categorization
- Dashboard: income vs expenses, charts, savings rate
- Investment capacity calculator (Rs. X – Y / month)
- Budgets & savings goals
- Open source (MIT)

## Tech stack

- [Next.js](https://nextjs.org) (App Router)
- [Supabase](https://supabase.com) (Postgres, Auth, Storage)
- [OpenRouter](https://openrouter.ai) (optional AI categorization)

## Quick start

```bash
pnpm install
cp .env.example .env.local
supabase start
supabase db reset
pnpm dev
```

Full guide: [docs/SETUP.md](./docs/SETUP.md)

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/PLAN.md](./docs/PLAN.md) | Product & build plan |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System design |
| [docs/ROADMAP.md](./docs/ROADMAP.md) | Milestones & checklist |
| [docs/SETUP.md](./docs/SETUP.md) | Local & production setup |
| [docs/BANK_CSV_FORMATS.md](./docs/BANK_CSV_FORMATS.md) | Bank CSV specs |

## Environment variables

See [.env.example](./.env.example).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). We especially welcome **bank CSV parsers** for Pakistani banks.

## License

[MIT](./LICENSE)
