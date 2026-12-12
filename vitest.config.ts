import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { defineVitestProject } from "@nuxt/test-utils/config";

const root = fileURLToPath(new URL("./", import.meta.url));
const alias = { "~~": root, "~": `${root}app` };

// Test database (docker-compose.test.yml). Can be overridden with TEST_DATABASE_URL.
// Saved back to process.env so the global setup file can read it too.
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://workly:workly@localhost:5433/workly_test";

process.env.TEST_DATABASE_URL = TEST_DATABASE_URL;

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
          coverage: {
            include: ["server/**/*.ts"],
            exclude: ["server/db/migrations/**"],
          },
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
            coverage: {
              include: ["server/**/*.ts"],
              exclude: ["server/db/migrations/**"],
            },
          globalSetup: ["tests/integration/global-setup.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          // All files share one database, so they must run one after another
          fileParallelism: false,
          testTimeout: 15_000,
          env: {
            DATABASE_URL: TEST_DATABASE_URL,
            JWT_SECRET: "integration-test-secret-with-32-chars!",
            // Fake values: server/utils/supabase.ts refuses to load without them
            SUPABASE_URL: "http://localhost:54321",
            SUPABASE_SECRET_KEY: "test-key",
          },
        },
      },
      await defineVitestProject({
        test: {
          name: "nuxt",
          environment: "nuxt",
          include: ["tests/nuxt/**/*.test.ts"],
        },
      }),
    ],
  },
});
