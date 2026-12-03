import { defineConfig } from "vitest/config";
import path from "node:path";

// Default environment is node (database/RLS and pure-logic tests). Component tests opt in to jsdom with a
// `// @vitest-environment jsdom` docblock at the top of the file.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["tests/**/*.test.{ts,tsx}"], testTimeout: 30000 },
});
