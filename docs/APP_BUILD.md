# App build — what ships in this slice

## App-level features (working now)

| Route | What it does |
|-------|----------------|
| `/` | Gen Z landing — dark mesh UI |
| `/accounts` | Profile name + add Meezan/Faysal/other accounts (local save) |
| `/upload` | Upload → parse → save to account → redirect dashboard |
| `/dashboard` | Stats, spend ranks, savings tips, 6-month forecast |
| `/transactions` | Search & filter all saved transactions |
| `POST /api/parse-statement` | Parse + categorize + insights JSON |

## Parser pipeline

```
Upload file → detect bank → Meezan CSV | Faysal XLS
         → normalize transactions → rule categories
         → monthly aggregates → investment capacity range
```

## Verified on your samples

| Bank | File | Transactions |
|------|------|----------------|
| Meezan | `Meezan Templete 1-Jan to 20 May.csv` | 277 |
| Faysal | `Faysal Template 1-Jan to 20 May.xls` | 167 |

Run locally:

```bash
npm run test:parse
```

## Persistence (current)

- **Browser localStorage** — accounts, imports, transactions (per device)
- Schema + Supabase client ready for cloud sync next

## Next slice

1. **Supabase auth** — login, sync accounts across devices
2. **Manual category edit** — override rules per transaction
3. **OpenRouter** — AI for uncategorized rows

## Run the app

```bash
cp .env.example .env.local
# optional: supabase start && supabase db reset
npm run dev
```

Open http://localhost:3000/upload and upload your statement.

## Push checklist

```bash
git status
git add .
git commit -m "Add statement parsers and upload dashboard for Meezan and Faysal"
git push origin main
```

Do **not** commit files under `ignore/statements/` (gitignored).
