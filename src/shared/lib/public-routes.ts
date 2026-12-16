import { locales } from "locales/types";

// The site serves Romanian at Romanian addresses without a language prefix ("/calculatoare/imc"), while the
// route folders in app/[locale] keep their English names ("/ro/tools/bmi-calculator"). This table is the one
// place that maps between the two: proxy.ts rewrites public addresses to routes and sends old addresses to the
// new ones with a 301; links, the sitemap and canonical URLs use toPublicPath.
// Each pair matches by segment prefix (":name" is any one segment), so "/programs/x" becomes "/programe/x".
// Never reuse an internal first segment as a public one: toPublicPath must leave a public path unchanged.
const ROUTES: ReadonlyArray<readonly [internal: string, publicPath: string]> = [
  ["/tools/calorie-calculator/calorie-calculator-comparison", "/calculatoare/calorii/comparatie"],
  ["/tools/calorie-calculator/mifflin-st-jeor-calculator", "/calculatoare/calorii/mifflin-st-jeor"],
  ["/tools/calorie-calculator/harris-benedict-calculator", "/calculatoare/calorii/harris-benedict"],
  ["/tools/calorie-calculator/katch-mcardle-calculator", "/calculatoare/calorii/katch-mcardle"],
  ["/tools/calorie-calculator/cunningham-calculator", "/calculatoare/calorii/cunningham"],
  ["/tools/calorie-calculator/oxford-calculator", "/calculatoare/calorii/oxford"],
  ["/tools/calorie-calculator", "/calculatoare/calorii"],
  ["/tools/food-calculator", "/calculatoare/alimente"],
  ["/tools/bmi-calculator", "/calculatoare/imc"],
  ["/tools/heart-rate-zones", "/calculatoare/zone-puls"],
  ["/tools", "/calculatoare"],
  ["/programs/:slug/session/:session", "/programe/:slug/antrenament/:session"],
  ["/programs", "/programe"],
  ["/statistics", "/statistici"],
  ["/leaderboard", "/clasament"],
  ["/profile/progress", "/profil/evolutie"],
  ["/profile", "/profil"],
  ["/about", "/despre"],
  ["/legal/privacy", "/confidentialitate"],
  ["/legal/terms", "/termeni-si-conditii"],
  // The sales terms page was removed: the site sells nothing.
  ["/legal/sales-terms", "/termeni-si-conditii"],
  ["/auth/signin", "/cont/autentificare"],
  ["/auth/signup", "/cont/inregistrare"],
  ["/auth/forgot-password", "/cont/parola-uitata"],
  ["/auth/reset-password", "/cont/resetare-parola"],
  ["/auth/verify-email", "/cont/verificare-email"],
  ["/auth/verify-request", "/cont/verificare-cerere"],
  ["/auth/signout", "/cont/deconectare"],
  ["/auth/error", "/cont/eroare"],
];

// Public addresses that lead back to a route. Old-only entries (sales terms) are left out, so
// "/termeni-si-conditii" resolves to the terms page.
const REVERSE_ROUTES = ROUTES.filter(([internal]) => internal !== "/legal/sales-terms");

const LOCALE_PREFIXES = new Set(locales.map((locale) => locale.toLowerCase()));

function splitPath(path: string): { pathname: string; suffix: string } {
  const index = path.search(/[?#]/);

  return index === -1 ? { pathname: path, suffix: "" } : { pathname: path.slice(0, index), suffix: path.slice(index) };
}

function segmentsOf(pathname: string): string[] {
  return pathname.split("/").filter((segment) => segment.length > 0);
}

/** Maps `segments` through the first pattern pair whose `from` side is a prefix of them; null when none is. */
function mapSegments(segments: string[], pairs: ReadonlyArray<readonly [string, string]>, direction: "toPublic" | "toInternal") {
  for (const pair of pairs) {
    const from = segmentsOf(direction === "toPublic" ? pair[0] : pair[1]);
    const to = segmentsOf(direction === "toPublic" ? pair[1] : pair[0]);

    if (from.length > segments.length) continue;

    const params = new Map<string, string>();
    const matches = from.every((part, index) => {
      if (part.startsWith(":")) {
        params.set(part, segments[index]);

        return true;
      }

      return part === segments[index];
    });

    if (!matches) continue;

    const mapped = to.map((part) => (part.startsWith(":") ? (params.get(part) ?? part) : part));

    return [...mapped, ...segments.slice(from.length)];
  }

  return null;
}

/** Removes a leading language segment ("/ro/tools" → "/tools"); `hadLocale` says whether there was one. */
export function stripLocalePrefix(pathname: string): { pathname: string; hadLocale: boolean } {
  const segments = segmentsOf(pathname);

  if (segments.length > 0 && LOCALE_PREFIXES.has(segments[0].toLowerCase())) {
    return { pathname: `/${segments.slice(1).join("/")}`, hadLocale: true };
  }

  return { pathname, hadLocale: false };
}

/**
 * The address to show and link to for a route: "/ro/tools/bmi-calculator?x=1" → "/calculatoare/imc?x=1".
 * Accepts paths with or without a language prefix or a leading slash ("auth/signin"); a path that already
 * is public, or has no Romanian name (/api, /admin), comes back unchanged apart from the language prefix.
 */
export function toPublicPath(path: string): string {
  const { pathname, suffix } = splitPath(path);
  const absolute = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const stripped = stripLocalePrefix(absolute).pathname;
  const segments = segmentsOf(stripped);
  const mapped = mapSegments(segments, ROUTES, "toPublic") ?? segments;
  const trailingSlash = stripped.length > 1 && stripped.endsWith("/") ? "/" : "";

  return `/${mapped.join("/")}${mapped.length > 0 ? trailingSlash : ""}${suffix}`;
}

/** The route folder path for a public address: "/calculatoare/imc" → "/tools/bmi-calculator"; null if not Romanian. */
export function toInternalPath(pathname: string): string | null {
  const mapped = mapSegments(segmentsOf(pathname), REVERSE_ROUTES, "toInternal");

  return mapped ? `/${mapped.join("/")}` : null;
}

/** Absolute public URL for a route, for canonical links, the sitemap and structured data. */
export function toPublicUrl(baseUrl: string, path: string): string {
  const publicPath = toPublicPath(path);

  return publicPath === "/" ? baseUrl : `${baseUrl.replace(/\/$/, "")}${publicPath}`;
}

export type RequestRouting = { redirect: string } | { rewrite: string };

/**
 * What the proxy does with a request path: send it with a 301 to its public address (language prefixes,
 * English route names), or serve it from the route it names.
 */
export function routeRequest(pathname: string): RequestRouting {
  const { hadLocale } = stripLocalePrefix(pathname);
  const publicPath = toPublicPath(pathname);

  if (hadLocale || publicPath !== pathname) {
    return { redirect: publicPath };
  }

  return { rewrite: toInternalPath(pathname) ?? pathname };
}
