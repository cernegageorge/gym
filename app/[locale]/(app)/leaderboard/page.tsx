import { Metadata } from "next";
import { getI18n } from "locales/server";

import { toPublicUrl } from "@/shared/lib/public-routes";
import { SiteConfig } from "@/shared/config/site-config";
import LeaderboardPage from "@/features/leaderboard/ui/leaderboard-page";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";

export const metadata: Metadata = {
  title: "Clasament",
  description: "Vezi cine are cele mai lungi serii de antrenamente. Intră în clasament și urmărește-ți progresul.",
  alternates: { canonical: toPublicUrl(SiteConfig.prodUrl, "/leaderboard") },
};

export default async function LeaderboardRootPage() {
  const t = await getI18n();

  const breadcrumbItems = [
    {
      label: t("breadcrumbs.home"),
      href: "/",
    },
    {
      label: t("bottom_navigation.leaderboard"),
      current: true,
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbItems} />
      <LeaderboardPage />
    </>
  );
}
