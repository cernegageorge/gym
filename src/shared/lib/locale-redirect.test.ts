import { describe, expect, it } from "vitest";

import { retiredLocaleRedirectPath } from "./locale-redirect";

describe("retiredLocaleRedirectPath", () => {
  it("moves a page of a retired language to the same page in Romanian", () => {
    expect(retiredLocaleRedirectPath("/en/programs/full-body")).toBe("/ro/programs/full-body");
    expect(retiredLocaleRedirectPath("/fr/tools/bmi-calculator")).toBe("/ro/tools/bmi-calculator");
    expect(retiredLocaleRedirectPath("/zh-CN/about")).toBe("/ro/about");
    expect(retiredLocaleRedirectPath("/zh-cn")).toBe("/ro");
  });

  it("moves the home page of a retired language to /ro", () => {
    expect(retiredLocaleRedirectPath("/en")).toBe("/ro");
    expect(retiredLocaleRedirectPath("/en/")).toBe("/ro/");
  });

  it("leaves Romanian pages and pages without a language prefix alone", () => {
    expect(retiredLocaleRedirectPath("/ro/programs")).toBeNull();
    expect(retiredLocaleRedirectPath("/")).toBeNull();
    expect(retiredLocaleRedirectPath("/about")).toBeNull();
    expect(retiredLocaleRedirectPath("/english-page")).toBeNull();
  });
});
