import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Tests werken op aparte test-databases en zonder wachttijd in de mail-service.
    env: {
      DB_NAME: "test.db",
      MAIL_DELAY_MS: "0",
      JWT_SECRET: "test-geheim",
      MAIL_SERVICE_API_KEY: "test-admin-key",
    },
    globalSetup: "./vitest.global-setup.ts",
    include: ["**/tests/**/*.test.ts"],
  },
});
