# Optional modules

Code here is only active when its switch in `brand/brand.config.ts` (`SiteConfig.features`) is on.
The core app (workouts, exercises, programs, statistics, tools) must keep working when every module is off.

| Module        | Switch                | What it holds                                                    |
| ------------- | --------------------- | ---------------------------------------------------------------- |
| `ads/`        | `features.ads`        | AdSense / Ezoic scripts, banners, sponsor ads, rewarded ad gate  |
| `premium/`    | `features.premium`    | Paid plans: Stripe, RevenueCat, premium status, upgrade screens  |
| `sponsor/`    | `features.ads`        | Sponsor onboarding form                                          |
| `mobile-app/` | `features.mobileApp`  | `/download` page copy and UI, App Store / Google Play link logic |

Core code may import a module's public pieces (for example `PremiumGate`), but a module must never be
required for the core to build: read keys and secrets lazily, on first use.
