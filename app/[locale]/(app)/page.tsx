import type { Metadata } from "next";

import { getServerUrl } from "@/shared/lib/server-url";
import { toPublicUrl } from "@/shared/lib/public-routes";
import { SiteConfig } from "@/shared/config/site-config";
import { WorkoutStepper } from "@/features/workout-builder";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;

  // OG images use "zh" for zh-CN (the file is default-og-image_zh.jpg)
  const ogImageLocale = locale === "zh-CN" ? "zh" : locale;
  const title = "Construiește-ți antrenamentul perfect";
  const description =
    "Creează gratuit antrenamente personalizate dintr-o bază de aproape 900 de exerciții. Notează fiecare set, urmărește-ți progresul și atinge-ți obiectivele. 🏋️";

  return {
    title,
    description,
    keywords: [
      "generator de antrenamente",
      "plan de antrenament",
      "antrenament personalizat",
      "exerciții de sală",
      "jurnal de antrenament",
      "antrenament gratuit",
    ],
    alternates: { canonical: toPublicUrl(SiteConfig.prodUrl, "/") },
    openGraph: {
      title: `${title} | ${SiteConfig.title}`,
      description,
      images: [
        {
          url: `${getServerUrl()}/images/default-og-image_${ogImageLocale}.jpg`,
          width: SiteConfig.seo.ogImage.width,
          height: SiteConfig.seo.ogImage.height,
          alt: title,
        },
      ],
    },
    twitter: {
      title: `${title} | ${SiteConfig.title}`,
      description,
      images: [`${getServerUrl()}/images/default-og-image_${ogImageLocale}.jpg`],
    },
  };
}

export default async function HomePage() {
  return (
    <div className="bg-background text-foreground relative flex flex-1 flex-col">
      <WorkoutStepper />
    </div>
  );
}
