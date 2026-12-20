import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Integration tests (plan §5): Payload's Local API against a real Postgres database
 * (`pregmat_int`, created by the global setup). Run `npm run db:up` first. Files run one after
 * another because they share the database.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@payload-config": fileURLToPath(new URL("./payload.config.ts", import.meta.url)),
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/int/**/*.int.test.ts"],
    globalSetup: ["tests/int/globalSetup.ts"],
    setupFiles: ["tests/int/setup.ts"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
});
