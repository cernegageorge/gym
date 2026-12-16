import { Metadata } from "next";
import { Locale } from "locales/types";
import { getI18n } from "locales/server";

import { toPublicUrl } from "@/shared/lib/public-routes";
import { SiteConfig } from "@/shared/config/site-config";
import { ProgramsPage } from "@/features/programs/ui/programs-page";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";

export const metadata: Metadata = {
  title: "Programe de antrenament",
  description: `Programe de antrenament pe săptămâni, pentru toate nivelurile. Alătură-te comunității ${SiteConfig.title}!`,
  alternates: { canonical: toPublicUrl(SiteConfig.prodUrl, "/programs") },
};

export default async function ProgramsRootPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getI18n();

  const breadcrumbItems = [
    {
      label: t("breadcrumbs.home"),
      href: "/",
    },
    {
      label: t("programs.workout_programs"),
      current: true,
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbItems} />
      <ProgramsPage locale={locale} />
    </>
  );
}
