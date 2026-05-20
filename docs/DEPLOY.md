# Deploy Hisab Kitaab

## 1. Supabase Cloud

1. Create project at [supabase.com/dashboard](https://supabase.com/dashboard)
2. Push migrations:

```bash
supabase login
supabase link --project-ref YOUR_REF
supabase db push
```

3. **Auth → URL Configuration** add:
   - Site URL: `https://your-app.vercel.app`
   - Redirect: `https://your-app.vercel.app/auth/callback`
   - Local: `http://localhost:3000/auth/callback`

4. Copy **Project URL** and **publishable key** from Settings → API Keys (or legacy anon)

## 2. OpenRouter

1. Get API key from [openrouter.ai](https://openrouter.ai)
2. Model default: `openrouter/auto` (or set `OPENROUTER_MODEL`)

## 3. Vercel

```bash
npm i -g vercel
vercel
```

Environment variables:

| Variable | Required |
|----------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `SUPABASE_SECRET_KEY` | Optional (server admin; or legacy `SUPABASE_SERVICE_ROLE_KEY`) |
| `NEXT_PUBLIC_APP_URL` | Yes (production URL) |
| `OPENROUTER_API_KEY` | Yes for AI categorize |

## 4. Git push

```bash
git add .
git status   # no ignore/statements/
git commit -m "Ship auth, AI categorization, import periods, and Supabase persistence"
git push origin main
```

Connect repo in Vercel for auto-deploy.

## 5. Smoke test

1. Sign up via magic link
2. Complete onboarding (default account)
3. Upload Meezan CSV with **Last 6 months**
4. Dashboard shows charts + AI goals
5. Transactions filter by **Fund Transfer** / **POS**
