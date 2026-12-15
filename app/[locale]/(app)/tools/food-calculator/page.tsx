import { Metadata } from "next";
import { getI18n } from "locales/server";

import { getServerUrl } from "@/shared/lib/server-url";
import { getReadyRecipes } from "@/server/nutrition/food-catalog";
import { FoodCalculatorClient } from "@/features/tools/food-calculator/ui/FoodCalculatorClient";
import { RelatedTools } from "@/components/tools/RelatedTools";
import { generateSEOMetadata } from "@/components/seo/SEOHead";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getI18n();

  return generateSEOMetadata({
    title: t("tools.food-calculator.meta.title"),
    description: t("tools.food-calculator.meta.description"),
    keywords: t("tools.food-calculator.meta.keywords").split(", "),
    locale,
    canonical: `${getServerUrl()}/${locale}/tools/food-calculator`,
  });
}

export default async function FoodCalculatorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getI18n();

  return (
    <div className="light:bg-white dark:bg-base-200/20">
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4 text-base-content dark:text-base-content/90">
            {t("tools.food-calculator.page_title")}
          </h1>
          <p className="text-lg text-base-content/70 dark:text-base-content/60">{t("tools.food-calculator.page_description")}</p>
        </div>

        <FoodCalculatorClient readyRecipes={getReadyRecipes()} />

        <div className="max-w-5xl mx-auto">
          <RelatedTools
            heading={t("tools.related_title")}
            tools={[
              { href: `/${locale}/tools/calorie-calculator`, label: t("tools.calorie-calculator.title") },
              { href: `/${locale}/tools/bmi-calculator`, label: t("tools.bmi-calculator.title") },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
