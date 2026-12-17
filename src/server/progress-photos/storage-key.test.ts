import { describe, expect, it } from "vitest";

import { ownsKey, userFolder } from "./storage-key";

describe("userFolder", () => {
  it("uses the account name without diacritics, then the id", () => {
    expect(userFolder("abc123", "George Cernega")).toBe("george-cernega-abc123");
    expect(userFolder("abc123", "Ștefan Ionuț-Mărginean")).toBe("stefan-ionut-marginean-abc123");
  });

  it("falls back to the id when the name has no letters", () => {
    expect(userFolder("abc123", "  ✨ ")).toBe("abc123");
  });

  it("stays within the 64 characters media.php accepts", () => {
    const id = "x".repeat(32);
    expect(userFolder(id, "a".repeat(100)).length).toBeLessThanOrEqual(64);
  });
});

describe("ownsKey", () => {
  it("accepts the user's own folders only", () => {
    expect(ownsKey("abc123", "george-abc123/0f8e-11.jpg")).toBe(true);
    expect(ownsKey("abc123", "abc123/0f8e-11.jpg")).toBe(true);
    expect(ownsKey("abc123", "george-xabc123/0f8e-11.jpg")).toBe(false);
    expect(ownsKey("abc123", "other-zzz/0f8e-11.jpg")).toBe(false);
    expect(ownsKey("abc123", "../abc123/0f8e-11.jpg")).toBe(false);
  });
});
