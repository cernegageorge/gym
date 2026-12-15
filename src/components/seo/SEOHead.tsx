import React from "react";

import type { Metadata } from "next";

import { generateStructuredData, StructuredDataScript } from "@/shared/lib/structured-data";
import { getServerUrl } from "@/shared/lib/server-url";
import { SiteConfig } from "@/shared/config/site-config";
import { ogLocaleOf } from "@/shared/config/localized-metadata";


interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string[];
  locale?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: "website" | "article";
  noIndex?: boolean;
  structuredData?: {
    type: "Article" | "SoftwareApplication" | "Calculator";
    author?: string;
    datePublished?: string;
    dateModified?: string;
    calculatorData?: {
      calculatorType: "calorie" | "macro" | "bmi" | "heart-rate" | "heart-rate-zones" | "one-rep-max" | "rest-timer";
      inputFields: string[];
      outputFields: string[];
      formula?: string;
      accuracy?: string;
      targetAudience?: string[];
      relatedCalculators?: string[];
    };
  };
}

export function generateSEOMetadata({
  title,
  description,
  keywords = [],
  locale = "ro",
  canonical,
  ogImage,
  ogType = "website",
  noIndex = false,
}: SEOHeadProps): Metadata {
  const baseUrl = getServerUrl();
  const fullTitle = title ? `${title}` : SiteConfig.title;
  const finalDescription = description || SiteConfig.description;
  const finalCanonical = canonical || baseUrl;
  const finalOgImage = ogImage || `${baseUrl}/images/default-og-image_${locale === "zh-CN" ? "zh" : locale}.jpg`;
  const allKeywords = [...SiteConfig.keywords, ...keywords];

  return {
    title: fullTitle,
    description: finalDescription,
    keywords: allKeywords,
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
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
    alternates: {
      canonical: finalCanonical,
      languages: {
        "ro-RO": `${baseUrl}/ro`,
        "x-default": `${baseUrl}/ro`,
      },
    },
    openGraph: {
      title: fullTitle,
      description: finalDescription,
      url: finalCanonical,
      siteName: SiteConfig.title,
      locale: ogLocaleOf(locale),
      images: [
        {
          url: finalOgImage,
          width: SiteConfig.seo.ogImage.width,
          height: SiteConfig.seo.ogImage.height,
          alt: title || SiteConfig.title,
        },
      ],
      type: ogType,
    },
    twitter: {
      card: "summary_large_image",
      site: SiteConfig.seo.twitterHandle,
      creator: SiteConfig.seo.twitterHandle,
      title: fullTitle,
      description: finalDescription,
      images: [
        {
          url: finalOgImage,
          width: SiteConfig.seo.ogImage.width,
          height: SiteConfig.seo.ogImage.height,
          alt: title || SiteConfig.title,
        },
      ],
    },
  };
}

interface SEOScriptsProps extends SEOHeadProps {
  children?: React.ReactNode;
  // Add hreflang support
  hreflangPath?: string; // e.g., "/tools/heart-rate-zones"
}

export function SEOScripts({
  title,
  description,
  locale = "ro",
  canonical,
  ogImage,
  structuredData,
  hreflangPath,
  children,
}: SEOScriptsProps) {
  const baseUrl = getServerUrl();
  const finalCanonical = canonical || baseUrl;
  const finalOgImage = ogImage || `${baseUrl}/images/default-og-image_${locale === "zh-CN" ? "zh" : locale}.jpg`;

  let structuredDataObj;
  if (structuredData) {
    structuredDataObj = generateStructuredData({
      type: structuredData.type,
      locale,
      title,
      description,
      url: finalCanonical,
      image: finalOgImage,
      author: structuredData.author,
      datePublished: structuredData.datePublished,
      dateModified: structuredData.dateModified,
      calculatorData: structuredData.calculatorData,
    });
  }

  // Generate hreflang tags if path is provided
  const hreflangTags = hreflangPath ? (
    <>
      <link href={`${baseUrl}/ro${hreflangPath}`} hrefLang="ro-RO" rel="alternate" />
      <link href={`${baseUrl}/ro${hreflangPath}`} hrefLang="x-default" rel="alternate" />
    </>
  ) : null;

  return (
    <>
      {structuredDataObj && <StructuredDataScript data={structuredDataObj} />}
      {hreflangTags}
      {children}
    </>
  );
}
