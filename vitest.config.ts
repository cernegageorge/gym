import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src"), "@brand": path.resolve(__dirname, "brand") },
  },
  test: {
    environment: "node",
    include: ["app/**/*.test.ts", "src/**/*.test.{ts,tsx}"],
  },
});
