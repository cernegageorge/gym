# CLAUDE.md

## Project Overview

Cernega (`gym.cernega.ro`) is a gym tracker forked from the open-source workout.cool project. This repository is the Next.js
web app only (App Router, Server Actions, REST/JSON API). There is no Cernega mobile app yet.

Code style, import order and naming rules are in `AGENTS.md`.

## Where things are

- `brand/` — everything brand-specific: `brand.config.ts` (name, domain, emails, store links, feature switches),
  `assets/public/` (logo, favicons, OG images, copied to `public/` by `pnpm brand:sync` before dev/build),
  `content/` (about, terms, privacy MDX), `data/exercises.csv`. Never hardcode the brand name, domain or email in code:
  use `SiteConfig` from `@/shared/config/site-config` (a re-export of `@brand/brand.config`).
- `app/` — routes and API handlers only (`app/api/**`). Put page logic and components in `src/`, not next to `page.tsx`.
- `src/` — Feature-Sliced Design: `shared/`, `entities/`, `features/`, `widgets/`, plus `components/ui/`
  - `src/features/tools/<tool>/` — calculators (BMI, calories, heart-rate zones)
  - `src/modules/` — optional code behind a feature switch: `ads/`, `premium/`, `sponsor/`, `mobile-app/` (see its README)
  - `src/server/<domain>/` — business logic and the only Prisma access (`*.repository.ts`), shared by server actions
    and `app/api/**`. Services take the user id from the caller and throw `ServerError`; see `src/server/README.md`.
    ESLint rejects `@/server/db` outside `src/server` (except the auth adapter and the premium module)
- `prisma/schema.prisma` — database schema (PostgreSQL via Prisma). `prisma/migrations_backup/` is history, not applied.
- `locales/` — UI text per language; the site serves Romanian (`ro`) only
- Public addresses are Romanian and have no language prefix (`/calculatoare/imc`), while route folders keep English
  names (`app/[locale]/(app)/tools/bmi-calculator`). `src/shared/lib/public-routes.ts` maps between them: `proxy.ts`
  rewrites public addresses and sends old ones (`/ro/...`, `/tools/...`) with a 301. Link to public addresses
  (`paths`, `toPublicPath`, `toPublicUrl` for canonical and sitemap URLs); a new page needs a row in that table

## Feature switches

`SiteConfig.features` in `brand/brand.config.ts` decides what the build ships:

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
- Programs, statistics, leaderboard, fitness calculators (`src/features/tools/`)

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
