# Contributing to Hisab Kitaab

Thank you for helping build open-source personal finance tools for Pakistan.

## Getting started

1. Fork the repo and clone locally.
2. Follow [docs/SETUP.md](./docs/SETUP.md).
3. Pick an item from [docs/ROADMAP.md](./docs/ROADMAP.md) or open an issue first for larger work.

## Development workflow

```bash
pnpm install
supabase start
supabase db reset
pnpm dev
```

Before opening a PR:

```bash
pnpm lint
pnpm typecheck
```

## What we need most

- **Bank CSV parsers** — see [docs/BANK_CSV_FORMATS.md](./docs/BANK_CSV_FORMATS.md)
- **Category rules** — keywords for Pakistani merchants (fuel, JazzCash, etc.)
- **UI/UX** — accessible, mobile-first, PKR-focused
- **Docs** — setup fixes, bank export walkthroughs

## Pull request guidelines

- One logical change per PR when possible.
- Include a short description and screenshots for UI changes.
- Never commit real bank statements or API keys.
- Add/update tests for parsers and finance logic when applicable.
- Update `docs/BANK_CSV_FORMATS.md` when adding a bank.

## Code style

- TypeScript strict mode
- Match existing patterns in `src/`
- Server-only secrets (OpenRouter, service role) — never `NEXT_PUBLIC_`

## Security

Report vulnerabilities privately (open a GitHub Security Advisory or email maintainers). Do not file public issues for undisclosed security bugs.

## License

By contributing, you agree your contributions are licensed under the [MIT License](./LICENSE).
