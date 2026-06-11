# Deployment (Vercel)

Folioreport is a Next.js 16 app deployed on Vercel. This document lists every
environment variable the app reads and the platform settings needed to ship.

## Required environment variables

Set these in **Vercel → Project → Settings → Environment Variables** for the
Production (and Preview) environments. Local development uses `.env.local` (see
`.env.local.example`).

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (browser + server clients). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key for RLS-scoped client/server access. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Service-role key. Required to render the public `/report/[slug]` page for anonymous visitors without weakening RLS. **Never expose to the browser.** |
| `GOOGLE_CLIENT_ID` | Server-only | Google OAuth client ID for the Google Analytics connection. |
| `GOOGLE_CLIENT_SECRET` | Server-only | Google OAuth client secret. |
| `GOOGLE_REDIRECT_URI` | Server-only | OAuth callback URL. Must match the deployed domain, e.g. `https://<your-domain>/api/google/callback`. |
| `PAGESPEED_API_KEY` | Server-only | Google PageSpeed Insights API key. |
| `RESEND_API_KEY` | Server-only | Resend API key for report email delivery. |
| `CRON_SECRET` | Server-only | Guards the monthly auto-send cron. Vercel Cron sends it as `Authorization: Bearer <CRON_SECRET>`. Use a long random string, e.g. `openssl rand -hex 32`. |
| `NEXT_PUBLIC_SITE_URL` | Public | Absolute base URL (no trailing slash) used to build report links in emails, e.g. `https://<your-domain>`. |

> **Heads-up — `NEXT_PUBLIC_APP_URL` vs `NEXT_PUBLIC_SITE_URL`:** the deployment
> checklist referenced `NEXT_PUBLIC_APP_URL`, but the codebase actually reads
> **`NEXT_PUBLIC_SITE_URL`** (`src/lib/email.ts`). Set `NEXT_PUBLIC_SITE_URL`.
> If it is missing, email report links fall back to `http://localhost:3000`.

### Variable reference (where each is read)

- `NEXT_PUBLIC_SUPABASE_URL` — `src/lib/supabase/{client,server,middleware,admin}.ts`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `src/lib/supabase/{client,server,middleware}.ts`
- `SUPABASE_SERVICE_ROLE_KEY` — `src/lib/supabase/admin.ts`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` — `src/lib/analytics.ts`, `src/app/api/google/{auth,callback}/route.ts`
- `PAGESPEED_API_KEY` — `src/lib/pagespeed.ts`
- `RESEND_API_KEY` — `src/lib/email.ts`
- `CRON_SECRET` — `src/app/api/cron/send-reports/route.ts`
- `NEXT_PUBLIC_SITE_URL` — `src/lib/email.ts`

## Scheduled jobs (Vercel Cron)

`vercel.json` defines the monthly auto-send cron:

```json
{
  "crons": [
    { "path": "/api/cron/send-reports", "schedule": "0 9 1 * *" }
  ]
}
```

Runs at 09:00 UTC on the 1st of each month. The route authenticates the request
against `CRON_SECRET`, so that variable must be set in Production.

## Image optimization

Client logos are stored in the Supabase Storage `client-logos` public bucket.
`next.config.ts` whitelists `*.supabase.co/storage/v1/object/public/**` under
`images.remotePatterns`. Logos currently render with plain `<img>`, so this is a
forward-looking allowance for any future move to `next/image`.

## Pre-deploy checklist

1. All variables above set in Vercel for Production.
2. `GOOGLE_REDIRECT_URI` and `NEXT_PUBLIC_SITE_URL` point at the deployed domain
   (not localhost), and the redirect URI is registered in the Google Cloud
   OAuth client's authorized redirect URIs.
3. Resend sending domain verified (the app currently sends from
   `onboarding@resend.dev`, which only delivers to the API key owner — verify a
   domain to email real clients; see `src/lib/email.ts`).
4. `npm run build` passes locally.
