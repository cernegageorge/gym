import { describe, expect, it } from "vitest";

import { routeRequest, stripLocalePrefix, toInternalPath, toPublicPath, toPublicUrl } from "@/shared/lib/public-routes";

describe("toPublicPath", () => {
  it("gives routes their Romanian address without the language prefix", () => {
    expect(toPublicPath("/tools")).toBe("/calculatoare");
    expect(toPublicPath("/ro/tools/bmi-calculator")).toBe("/calculatoare/imc");
    expect(toPublicPath("/tools/calorie-calculator/oxford-calculator")).toBe("/calculatoare/calorii/oxford");
    expect(toPublicPath("/programs/full-body")).toBe("/programe/full-body");
    expect(toPublicPath("/programs/full-body/session/week-1")).toBe("/programe/full-body/antrenament/week-1");
    expect(toPublicPath("/legal/privacy")).toBe("/confidentialitate");
    expect(toPublicPath("/legal/sales-terms")).toBe("/termeni-si-conditii");
  });

  it("accepts relative paths and keeps the query string", () => {
    expect(toPublicPath("auth/signin")).toBe("/cont/autentificare");
    expect(toPublicPath("/auth/signin?redirect=%2Fprofile")).toBe("/cont/autentificare?redirect=%2Fprofile");
    expect(toPublicPath("/programs/x/?tab=sessions")).toBe("/programe/x/?tab=sessions");
  });

  it("leaves public and untranslated paths alone", () => {
    expect(toPublicPath("/")).toBe("/");
    expect(toPublicPath("/ro")).toBe("/");
    expect(toPublicPath("/calculatoare/imc")).toBe("/calculatoare/imc");
    expect(toPublicPath("/programe/x/antrenament/y")).toBe("/programe/x/antrenament/y");
    expect(toPublicPath("/admin/programs")).toBe("/admin/programs");
    expect(toPublicPath("/premium")).toBe("/premium");
  });

  it("does not take a word that only starts like a route for that route", () => {
    expect(toPublicPath("/toolsets")).toBe("/toolsets");
  });
});

describe("toInternalPath", () => {
  it("maps Romanian addresses back to their route", () => {
    expect(toInternalPath("/calculatoare")).toBe("/tools");
    expect(toInternalPath("/calculatoare/calorii/comparatie")).toBe("/tools/calorie-calculator/calorie-calculator-comparison");
    expect(toInternalPath("/programe/a/antrenament/b")).toBe("/programs/a/session/b");
    expect(toInternalPath("/termeni-si-conditii")).toBe("/legal/terms");
    expect(toInternalPath("/cont/resetare-parola")).toBe("/auth/reset-password");
  });

  it("returns null for addresses without a Romanian name", () => {
    expect(toInternalPath("/")).toBeNull();
    expect(toInternalPath("/premium")).toBeNull();
  });

  it("round-trips every public address", () => {
    for (const path of ["/tools/heart-rate-zones", "/programs/a/session/b", "/statistics", "/auth/verify-email", "/about"]) {
      expect(toInternalPath(toPublicPath(path))).toBe(path);
    }
  });
});

describe("routeRequest", () => {
  it("redirects language prefixes and English names to the public address", () => {
    expect(routeRequest("/ro")).toEqual({ redirect: "/" });
    expect(routeRequest("/ro/tools")).toEqual({ redirect: "/calculatoare" });
    expect(routeRequest("/en/programs/x")).toEqual({ redirect: "/programe/x" });
    expect(routeRequest("/tools/food-calculator")).toEqual({ redirect: "/calculatoare/alimente" });
    expect(routeRequest("/ro/calculatoare")).toEqual({ redirect: "/calculatoare" });
  });

  it("serves public addresses from their route", () => {
    expect(routeRequest("/")).toEqual({ rewrite: "/" });
    expect(routeRequest("/calculatoare/alimente")).toEqual({ rewrite: "/tools/food-calculator" });
    expect(routeRequest("/premium")).toEqual({ rewrite: "/premium" });
  });
});

describe("helpers", () => {
  it("strips only real language prefixes", () => {
    expect(stripLocalePrefix("/ro/x")).toEqual({ pathname: "/x", hadLocale: true });
    expect(stripLocalePrefix("/robots")).toEqual({ pathname: "/robots", hadLocale: false });
  });

  it("builds absolute public URLs", () => {
    expect(toPublicUrl("https://gym.cernega.ro", "/ro")).toBe("https://gym.cernega.ro");
    expect(toPublicUrl("https://gym.cernega.ro/", "/ro/about")).toBe("https://gym.cernega.ro/despre");
  });
});
