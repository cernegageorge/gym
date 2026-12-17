import { headers } from "next/headers";

import type { Metadata } from "next";

import { getServerUrl } from "@/shared/lib/server-url";
import { toPublicUrl } from "@/shared/lib/public-routes";
import { SiteConfig } from "@/shared/config/site-config";
import { getLatestWeight } from "@/server/body-measurements/body-measurement.service";
import { WorkoutStepper } from "@/features/workout-builder";
import { TodayDashboard } from "@/features/today/ui/today-dashboard";
import { auth } from "@/features/auth/lib/better-auth";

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

type HomeSearchParams = Promise<Record<string, string | string[] | undefined>>;

// Signed-in users land on "Azi" (today: continue, repeat, streak, progress). The builder, which also shows the workout
// in progress, opens with ?antrenament=1 (paths.workoutBuilder) or ?fromSession=1 (repeat a past session).
// Visitors always get the builder: it is what people searching for a workout generator come for.
export default async function HomePage({ searchParams }: { searchParams: HomeSearchParams }) {
  const params = await searchParams;
  const wantsBuilder = params.antrenament !== undefined || params.fromSession !== undefined;
  const session = wantsBuilder ? null : await auth.api.getSession({ headers: await headers() });

  if (session?.user) {
    return (
      <TodayDashboard firstName={session.user.name?.trim().split(/\s+/)[0] || null} latestWeight={await getLatestWeight(session.user.id)} />
    );
  }

  return (
    <div className="bg-background text-foreground relative flex flex-1 flex-col">
      <WorkoutStepper />
    </div>
  );
}
