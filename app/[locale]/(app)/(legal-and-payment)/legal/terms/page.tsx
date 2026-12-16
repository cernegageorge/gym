import type { Metadata } from "next";

import { toPublicUrl } from "@/shared/lib/public-routes";
import { getLocalizedMdx } from "@/shared/lib/mdx/load-mdx";
import { SiteConfig } from "@/shared/config/site-config";
import { Layout, LayoutContent } from "@/features/page/layout";
import { Typography } from "@/components/ui/typography";

export const metadata: Metadata = {
  title: "Termeni și condiții",
  description: `Termenii și condițiile de utilizare a ${SiteConfig.title}.`,
  alternates: { canonical: toPublicUrl(SiteConfig.prodUrl, "/legal/terms") },
};

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function TermsPage({ params }: PageProps) {
  const { locale } = await params;
  const content = await getLocalizedMdx("terms", locale);

  return (
    <div className="bg-muted/50 flex-1 py-8 sm:py-12">
      <div className="container mx-auto max-w-4xl px-4">
        <header className="mb-10 text-center">
          <Typography className="mb-2 text-3xl md:text-4xl" variant="h1">
            Termeni și condiții de utilizare
          </Typography>
          <p className="text-muted-foreground text-base md:text-lg">
            Te rugăm să citești cu atenție acești termeni înainte să folosești serviciile noastre.
          </p>
        </header>

        <Layout>
          <LayoutContent className="prose prose-neutral max-w-none dark:prose-invert">{content}</LayoutContent>
        </Layout>
      </div>
    </div>
  );
}
