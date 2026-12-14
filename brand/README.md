# Brand (Cernega)

Tot ce face ca aplicația să fie „Cernega” stă aici. Codul nu scrie nicăieri numele, domeniul sau emailul direct:
le citește din `brand.config.ts` (prin `src/shared/config/site-config.ts`).

| Ce                         | Unde                     |
| -------------------------- | ------------------------ |
| Nume, domeniu, email, linkuri de store, comutatoare (premium, reclame, aplicație mobilă) | `brand.config.ts` |
| Logo, favicon, imagini de partajare | `assets/public/` — copiate în `public/` la `pnpm dev` / `pnpm build` (`pnpm brand:sync`) |
| Fișierele sursă ale logo-ului | `assets/source/` |
| Pagini de text: despre, termeni, confidențialitate | `content/<pagină>/<limbă>.mdx` |
| Lista completă de exerciții | `data/exercises.csv` (`pnpm import:exercises-full brand/data/exercises.csv`) |

Textele interfeței sunt în `locales/`.
