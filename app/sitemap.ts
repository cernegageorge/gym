import { MetadataRoute } from "next/types";
import { defaultLocale } from "locales/types";

import { toPublicUrl } from "@/shared/lib/public-routes";
import { getSlugForLocale } from "@/shared/lib/locale-slug";
import { SiteConfig } from "@/shared/config/site-config";
import { getSitemapData } from "@/server/programs/program-catalog.service";

type ChangeFrequency = MetadataRoute.Sitemap[number]["changeFrequency"];

// Only public (Romanian) addresses: the old ones (/ro/..., /tools/...) redirect to these (see proxy.ts).
// Sign-in pages and the profile are left out: robots.txt keeps them out of search results.
const STATIC_ROUTES: ReadonlyArray<{ route: string; changeFrequency: ChangeFrequency; priority: number }> = [
  { route: "/", changeFrequency: "daily", priority: 1.0 },
  { route: "/programs", changeFrequency: "weekly", priority: 0.8 },
  { route: "/tools", changeFrequency: "weekly", priority: 0.8 },
  { route: "/tools/calorie-calculator", changeFrequency: "weekly", priority: 0.9 },
  { route: "/tools/calorie-calculator/mifflin-st-jeor-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/calorie-calculator/harris-benedict-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/calorie-calculator/katch-mcardle-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/calorie-calculator/cunningham-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/calorie-calculator/oxford-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/calorie-calculator/calorie-calculator-comparison", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/heart-rate-zones", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/bmi-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/tools/food-calculator", changeFrequency: "monthly", priority: 0.85 },
  { route: "/leaderboard", changeFrequency: "daily", priority: 0.5 },
  { route: "/about", changeFrequency: "monthly", priority: 0.7 },
  { route: "/legal/privacy", changeFrequency: "yearly", priority: 0.2 },
  { route: "/legal/terms", changeFrequency: "yearly", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SiteConfig.prodUrl;
  const currentDate = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = STATIC_ROUTES.map(({ route, changeFrequency, priority }) => ({
    url: toPublicUrl(baseUrl, route),
    lastModified: currentDate,
    changeFrequency,
    priority,
  }));

  // Download page (smart link to the stores); only listed once the Cernega app exists
  if (SiteConfig.features.mobileApp) {
    staticRoutes.push({ url: `${baseUrl}/download`, lastModified: currentDate, changeFrequency: "monthly", priority: 0.8 });
  }

  const programsData = await getSitemapData();
  const programRoutes: MetadataRoute.Sitemap = [];

  programsData.forEach((program) => {
    const slug = getSlugForLocale(program, defaultLocale);
    if (!slug) return;

    programRoutes.push({
      url: toPublicUrl(baseUrl, `/programs/${slug}`),
      lastModified: program.updatedAt.toISOString(),
      changeFrequency: "weekly",
      priority: 0.9,
    });

    program.weeks.forEach((week) => {
      week.sessions.forEach((session) => {
        const sessionSlug = getSlugForLocale(session, defaultLocale);
        if (!sessionSlug) return;

        programRoutes.push({
          url: toPublicUrl(baseUrl, `/programs/${slug}/session/${sessionSlug}`),
          lastModified: currentDate,
          changeFrequency: "monthly",
          priority: 0.7,
        });
      });
    });
  });

  return [...staticRoutes, ...programRoutes];
}
