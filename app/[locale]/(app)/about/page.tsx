import type { Metadata } from "next";

import { toPublicUrl } from "@/shared/lib/public-routes";
import { getLocalizedMdx } from "@/shared/lib/mdx/load-mdx";
import { SiteConfig } from "@/shared/config/site-config";

export const metadata: Metadata = {
  title: `Despre ${SiteConfig.title}`,
  description: `Ce este ${SiteConfig.title}, cine îl face și de unde vin datele folosite.`,
  alternates: { canonical: toPublicUrl(SiteConfig.prodUrl, "/about") },
};

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;
  const content = await getLocalizedMdx("about", locale);

  return (
    <div className="bg-muted/50 py-12 flex-1">
      <div className="container mx-auto max-w-3xl px-4">
        <div className="prose prose-neutral max-w-none dark:prose-invert">{content}</div>
      </div>
    </div>
  );
}
