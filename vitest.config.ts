import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    // tests/int needs Postgres: `npm run test:int` (vitest.int.config.ts).
    exclude: ["node_modules/**", ".next/**", "out/**", "e2e/**", "tests/int/**", "wordpress-migration/**"],
    coverage: {
      provider: "v8",
      include: ["lib/**"],
      exclude: ["lib/**/*.test.{ts,tsx}"],
      reporter: ["text", "html"],
    },
  },
});
