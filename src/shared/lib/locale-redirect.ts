import { defaultLocale, locales } from "locales/types";

// The site serves Romanian only. Addresses of the languages it used to serve (indexed by search engines,
// shared in links) move permanently to the same page in Romanian.
const RETIRED_LOCALES = locales.filter((locale) => locale !== defaultLocale);

/** "/en/programs" → "/ro/programs"; null when the path does not start with a retired locale. */
export function retiredLocaleRedirectPath(pathname: string): string | null {
  const [, firstSegment, ...rest] = pathname.split("/");
  const isRetired = RETIRED_LOCALES.some((locale) => locale.toLowerCase() === firstSegment?.toLowerCase());

  if (!isRetired) return null;

  return `/${defaultLocale}${rest.length > 0 ? `/${rest.join("/")}` : ""}`;
}
