# CLAUDE.md

## Project Overview

Cernega (`gym.cernega.ro`) is a gym tracker forked from the open-source workout.cool project. This repository is the Next.js
web app only (App Router, Server Actions, REST/JSON API). There is no Cernega mobile app yet.

Code style, import order and naming rules are in `AGENTS.md`.

## Where things are

- `app/` — routes and API handlers (`app/api/**`)
- `src/` — Feature-Sliced Design: `shared/`, `entities/`, `features/`, `widgets/`, plus `components/ui/`
- `prisma/schema.prisma` — database schema (PostgreSQL via Prisma). `prisma/migrations_backup/` is history, not applied.
- `locales/` — UI text per language (`en`, `es`, `fr`, `pt`, `ru`, `zh-CN`); the i18n middleware in `proxy.ts` currently serves `en` only
- `src/shared/config/site-config.ts` — brand name, domain, emails, store links and feature switches
- `cernega-brand/` — brand assets, `about.mdx`, the full exercise CSV and the old `rebrand.mjs` text-replacement script

## Feature switches

`SiteConfig.features` in `src/shared/config/site-config.ts` decides what the build ships:

- `premium: false` — no paid plans: every signed-in user is treated as premium (session in `better-auth.ts`,
  `PremiumService.checkUserPremiumStatus`, `/api/premium/status`), the premium tab, menu item and `/premium` page are hidden
- `ads: false` — forces `NEXT_PUBLIC_SHOW_ADS` to false in `src/env.ts`, so no ad script or banner renders
- `mobileApp: false` — `/download` returns 404 and `proxy.ts` never redirects phones to a store; `stores` is empty until
  the Cernega app is published

Check these switches before touching premium, ads or download code.

## Key Features

- 3-step session builder: equipment → target muscles → generated exercises
- Embedded exercise videos (YouTube)
- In-session tracking: sets with reps, weight, time or bodyweight
- Session history on the profile, repeat and share past sessions
- Programs, statistics, leaderboard, fitness calculators (`app/[locale]/(app)/tools/`)

## Integrations

- Database: PostgreSQL with Prisma
- Authentication: BetterAuth (email/password, Google OAuth)
- Billing (off by default): Stripe and RevenueCat

## Commands

- `pnpm dev`, `pnpm build`, `pnpm lint`
- `pnpm test` — Vitest (`app/**/*.test.ts`, `src/**/*.test.{ts,tsx}`)
- `pnpm db:seed` — import sample exercises; `pnpm import:exercises-full <csv>` for a full CSV

## Deployment

- Hosting: Vercel. The build runs `vercel-build` = `next build`; `postinstall` runs `prisma generate`.
- Database: Neon (serverless PostgreSQL), reached through `DATABASE_URL` set in the Vercel project settings.
- Migrations are **not** applied on deploy. Apply them to Neon by hand before deploying code that needs them:
  `pnpm migrate:prod` (reads `.env.production`). Try schema changes on a Neon branch first.
- Production env on Vercel needs at least `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`,
  `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL` (both URLs = `https://gym.cernega.ro`). Stripe and RevenueCat keys are only
  needed if `SiteConfig.features.premium` is turned on: their clients read the keys on first use, not at build time.
