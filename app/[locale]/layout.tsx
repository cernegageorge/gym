import { Inter, Permanent_Marker } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "app/[locale]/providers";

import type { ReactNode } from "react";
import type { Metadata } from "next";

import { cn } from "@/shared/lib/utils";
import { generateStructuredData, StructuredDataScript } from "@/shared/lib/structured-data";
import { getServerUrl } from "@/shared/lib/server-url";
import { SiteConfig } from "@/shared/config/site-config";
import { getLocalizedMetadata, ogLocaleOf } from "@/shared/config/localized-metadata";
import { AdScripts } from "@/modules/ads/ui/AdScripts";
import { AdBlockerForPremium } from "@/modules/ads/ui";
import { WorkoutSessionsSynchronizer } from "@/features/workout-session/ui/workout-sessions-synchronizer";
import { FavoriteExercisesSynchronizer } from "@/features/workout-builder/model/favorite-exercises-synchronizer";
import { ThemeSynchronizer } from "@/features/theme/ui/ThemeSynchronizer";
import { env } from "@/env";
import { Version } from "@/components/version";
import { TailwindIndicator } from "@/components/utils/TailwindIndicator";
import { NextTopLoader } from "@/components/ui/next-top-loader";
import { ServiceWorkerRegistration } from "@/components/pwa/ServiceWorkerRegistration";

import "@/shared/styles/globals.css";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const localizedData = getLocalizedMetadata(locale);
  const ogImageSuffix = locale === "zh-CN" ? "zh" : locale;

  return {
    title: {
      default: localizedData.title,
      template: `%s | ${localizedData.title}`,
    },
    description: localizedData.description,
    keywords: localizedData.keywords as unknown as string[],
    applicationName: localizedData.applicationName,
    category: localizedData.category,
    classification: localizedData.classification,
    metadataBase: new URL(getServerUrl()),
    manifest: "/manifest.json",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
    },
    openGraph: {
      title: localizedData.title,
      description: localizedData.description,
      url: `${SiteConfig.prodUrl}/${locale}`,
      siteName: SiteConfig.title,
      locale: ogLocaleOf(locale),
      images: [
        {
          url: `${getServerUrl()}/images/default-og-image_${ogImageSuffix}.jpg`,
          width: SiteConfig.seo.ogImage.width,
          height: SiteConfig.seo.ogImage.height,
          alt: localizedData.ogAlt,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: SiteConfig.seo.twitterHandle,
      creator: SiteConfig.seo.twitterHandle,
      title: localizedData.title,
      description: localizedData.description,
      images: [
        {
          url: `${getServerUrl()}/images/default-og-image_${ogImageSuffix}.jpg`,
          width: SiteConfig.seo.ogImage.width,
          height: SiteConfig.seo.ogImage.height,
          alt: localizedData.ogAlt,
        },
      ],
    },
    // The site serves one language: no hreflang alternates pointing at addresses that only redirect.
    alternates: {
      canonical: `${SiteConfig.prodUrl}/${locale}`,
      languages: {
        "ro-RO": `${SiteConfig.prodUrl}/ro`,
        "x-default": `${SiteConfig.prodUrl}/ro`,
      },
    },
    authors: [{ name: SiteConfig.company.name, url: getServerUrl() }],
    creator: SiteConfig.company.name,
    publisher: SiteConfig.company.name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: SiteConfig.title,
    },
    icons: {
      icon: [
        { url: "/images/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/images/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/images/favicon.ico", type: "image/x-icon" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: "/images/favicon.ico",
    },
    other: {
      "msapplication-TileColor": "#FF5722",
      "msapplication-TileImage": "/android-chrome-192x192.png",
    },
  };
}

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const permanentMarker = Permanent_Marker({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-permanent-marker",
  display: "swap",
});

export const preferredRegion = ["fra1", "sfo1", "iad1"];

interface RootLayoutProps {
  params: Promise<{ locale: string }>;
  children: ReactNode;
}

export default async function RootLayout({ params, children }: RootLayoutProps) {
  const { locale } = await params;
  // Generate structured data
  const websiteStructuredData = generateStructuredData({
    type: "WebSite",
    locale,
  });

  const organizationStructuredData = generateStructuredData({
    type: "Organization",
    locale,
  });

  const webAppStructuredData = generateStructuredData({
    type: "WebApplication",
    locale,
  });

  return (
    <>
      <html className="h-full" dir="ltr" lang={locale} suppressHydrationWarning>
        <head>
          <meta charSet="UTF-8" />
          <meta content="width=device-width, initial-scale=1, maximum-scale=1 viewport-fit=cover" name="viewport" />
          <AdScripts />

          {/* PWA Meta Tags */}
          <meta content="yes" name="apple-mobile-web-app-capable" />
          <meta content="default" name="apple-mobile-web-app-status-bar-style" />
          <meta content={SiteConfig.title} name="apple-mobile-web-app-title" />
          <meta content="yes" name="mobile-web-app-capable" />
          <meta content="#FF5722" name="msapplication-TileColor" />
          <meta content="/android-chrome-192x192.png" name="msapplication-TileImage" />

          {/* PWA Manifest */}
          <link href={`/${locale}/manifest.json`} rel="manifest" />

          <link as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="preload" />

          {/* Alternate hreflang for i18n */}
          <link href={`${SiteConfig.prodUrl}/ro`} hrefLang="ro-RO" rel="alternate" />
          <link href={`${SiteConfig.prodUrl}/ro`} hrefLang="x-default" rel="alternate" />

          {/* Theme color for PWA */}
          <meta content="#FF5722" name="theme-color" />

          {/* Impact site verification */}
          {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
          {/* @ts-ignore */}
          <meta name="impact-site-verification" value="e6afc3fc-0dcd-4625-a8cd-282991d40164" />

          {/* Google Analytics 4 */}
          {env.NEXT_PUBLIC_GA4_MEASUREMENT_ID && (
            <>
              <script async src={`https://www.googletagmanager.com/gtag/js?id=${env.NEXT_PUBLIC_GA4_MEASUREMENT_ID}`} />
              <script
                dangerouslySetInnerHTML={{
                  __html: `
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', '${env.NEXT_PUBLIC_GA4_MEASUREMENT_ID}');
                  `,
                }}
              />
            </>
          )}

          {/* Structured Data */}
          <StructuredDataScript data={websiteStructuredData} />
          <StructuredDataScript data={organizationStructuredData} />
          <StructuredDataScript data={webAppStructuredData} />
        </head>

        <body
          className={cn(
            "min-h-dvh w-full bg-base-200 dark:bg-[#18181b] dark:text-gray-200 antialiased",
            "bg-hero-light dark:bg-hero-dark",
            GeistMono.variable,
            GeistSans.variable,
            inter.variable,
            permanentMarker.variable,
          )}
          suppressHydrationWarning
        >
          <Providers locale={locale}>
            <ServiceWorkerRegistration />
            <FavoriteExercisesSynchronizer />
            <WorkoutSessionsSynchronizer />
            <ThemeSynchronizer />
            {/* <AdSenseAutoAds /> */}
            <AdBlockerForPremium />
            <NextTopLoader color="#FF5722" delay={100} showSpinner={false} />

            {children}
            <Version />

            <TailwindIndicator />
          </Providers>
        </body>
      </html>
    </>
  );
}
