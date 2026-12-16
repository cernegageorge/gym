// middleware.ts
import { createI18nMiddleware } from "next-international/middleware";
import { NextRequest, NextResponse } from "next/server";
import { defaultLocale } from "locales/types";
import { getSessionCookie } from "better-auth/cookies";

import { routeRequest } from "@/shared/lib/public-routes";
import { trackFromProxy } from "@/shared/lib/analytics/proxy";
import { resolveDownloadRedirect } from "@/modules/mobile-app/lib/download-redirect";

const SERVED_LOCALE = defaultLocale;

const I18nMiddleware = createI18nMiddleware({
  locales: [SERVED_LOCALE],
  defaultLocale: SERVED_LOCALE,
  urlMappingStrategy: "rewrite",
});

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // /download is the one link in every bio: phones go straight to their store, before anything is rendered.
  const storeRedirect = resolveDownloadRedirect({
    pathname,
    searchParams: request.nextUrl.searchParams,
    userAgent: request.headers.get("user-agent"),
    appStoreProviderToken: process.env.APP_STORE_PROVIDER_TOKEN,
  });

  if (storeRedirect) {
    trackFromProxy({ event: "download_redirect", store: storeRedirect.platform, source: storeRedirect.source, forced: storeRedirect.forced });

    return NextResponse.redirect(storeRedirect.url, 307);
  }
  // Public addresses are Romanian and have no language prefix: old ones (/ro/..., /en/..., /tools/...)
  // move permanently, public ones are served from their route folder (see public-routes.ts).
  const routing = routeRequest(pathname);

  if ("redirect" in routing) {
    const url = request.nextUrl.clone();
    url.pathname = routing.redirect;

    return NextResponse.redirect(url, 301);
  }

  const routedUrl = request.nextUrl.clone();
  routedUrl.pathname = routing.rewrite;

  // Normal i18n middleware processing: it adds the language to the route path without changing the address
  const response = I18nMiddleware(routing.rewrite === pathname ? request : new NextRequest(routedUrl, request));

  // Set Content-Language header for SEO
  response.headers.set("Content-Language", SERVED_LOCALE);

  const searchParams = request.nextUrl.searchParams.toString();
  response.headers.set("searchParams", searchParams);

  if (request.nextUrl.pathname.includes("/dashboard")) {
    const session = getSessionCookie(request);

    if (!session) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|static|_next|favicon.ico|robots.txt|sw.js|apple-touch-icon.png|android-chrome-.*\\.png|images|logo|icons|sitemap.xml|ads.txt).*)",
  ],
};
