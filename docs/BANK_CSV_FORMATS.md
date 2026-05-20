# Bank CSV formats — Pakistan

Community-maintained reference for CSV parsers. When adding a bank, update this doc and add an adapter under `src/lib/csv/banks/`.

## Status legend

| Status | Meaning |
|--------|---------|
| 🔴 | Not started |
| 🟡 | In progress |
| 🟢 | Parser implemented |

| Bank | Code | Status | Notes |
|------|------|--------|-------|
| HBL | `hbl` | 🔴 | Export from internet banking |
| UBL | `ubl` | 🔴 | |
| Meezan | `meezan` | 🟢 | CSV — see Meezan section below |
| Allied | `allied` | 🔴 | |
| Habib Bank | `hbl-habib` | 🔴 | Distinct from HBL if needed |
| Bank Alfalah | `alfalah` | 🔴 | |
| Faysal | `faysal` | 🟢 | XLS/XLSX — see Faysal section below |
| MCB | `mcb` | 🔴 | |
| Generic | `generic` | 🟡 | User maps columns manually |

## Normalized transaction shape

All parsers must output:

```ts
type NormalizedTransaction = {
  date: string;       // ISO date YYYY-MM-DD
  description: string;
  amount: number;     // positive number
  type: 'debit' | 'credit';
  balance?: number;
  raw?: Record<string, string>;
};
```

## Generic CSV (fallback)

Expected user-mappable columns:

| Field | Example headers |
|-------|-----------------|
| Date | `Date`, `Transaction Date`, `Value Date` |
| Description | `Description`, `Particulars`, `Narration` |
| Amount | `Amount`, `Debit`, `Credit` |
| Type | Derived from separate Debit/Credit columns or sign |

## Contributing a new bank

1. Export a **sample CSV** (redact account numbers — use `XXXX`).
2. Document column headers in a PR updating this file.
3. Add `src/lib/csv/banks/{code}.ts` implementing `BankParser`.
4. Add tests with fixture CSV in `src/lib/csv/banks/__fixtures__/`.
5. Register in `src/lib/csv/banks/index.ts`.

## Meezan Bank (implemented)

**File:** `.csv` from internet banking

**Metadata rows (top of file):**

| Row | Content |
|-----|---------|
| 1 | Account number |
| 2 | `Opening Balance,PKR ...` |
| 3 | `Closing Balance,PKR ...` |
| 4 | `Currency,Pakistan Rupee(PKR)` |
| 5 | Header row |

**Transaction columns:**

| Column | Field |
|--------|-------|
| `Booking Date` | `date` (format: `01 Jan 2026`) |
| `Value Date` | `valueDate` |
| `Doc No` | `docNo` |
| `Description` | `description` |
| `Debit` | debit amount |
| `Credit` | credit amount |
| `Available Balance` | `balance` |

**Parser:** `src/lib/csv/banks/meezan.ts`

---

## Faysal Bank (implemented)

**File:** `.xls` or `.xlsx` account statement export

**Layout:** Header row ~14 with `Date`, `Transaction ID`, `Description / Reference`, `Withdrawals`, `Deposits`, `Balance`.

| Column index | Field |
|--------------|-------|
| 1 | Date (`Jan 01, 2026`) |
| 2 | Transaction ID |
| 5 | Description |
| 10 | Withdrawals (debit) |
| 11 | Deposits (credit) |
| 12 | Balance |

**Parser:** `src/lib/csv/banks/faysal.ts`

---

## Sample: documenting a bank

### HBL (template)

**Export path:** Internet Banking → Accounts → Download statement → CSV

| Column | Maps to |
|--------|---------|
| `Date` | `date` |
| `Description` | `description` |
| `Debit` | `amount` (type debit) |
| `Credit` | `amount` (type credit) |
| `Balance` | `balance` |

> Replace with real headers once verified against an actual export.

## Privacy

- Never commit real customer CSVs to the repo.
- Use anonymized fixtures only.
