import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { headless: true },
  projects: [
    {
      name: "i18n-react",
      testMatch: /i18n\.spec\.ts/,
      grep: /\[react\]/,
      use: { baseURL: "http://localhost:5199" },
    },
    {
      name: "i18n-nextjs",
      testMatch: /i18n\.spec\.ts/,
      grep: /\[next\]/,
      use: { baseURL: "http://localhost:5198" },
    },
    {
      name: "i18n-url",
      testMatch: /i18n-url\.spec\.ts/,
      use: { baseURL: "http://localhost:5196" },
    },
    { name: "react", testMatch: /i18n-apps\.spec\.ts/, use: { locale: "es-ES", baseURL: "http://localhost:5199" } },
    { name: "nextjs", testMatch: /i18n-apps\.spec\.ts/, use: { locale: "es-ES", baseURL: "http://localhost:5198" } },
    { name: "nextjs-url", testMatch: /i18n-apps\.spec\.ts/, use: { locale: "es-ES", baseURL: "http://localhost:5196" } },
    { name: "turbo-web", testMatch: /i18n-apps\.spec\.ts/, use: { locale: "es-ES", baseURL: "http://localhost:5194" } },
    { name: "turbo-docs", testMatch: /i18n-apps\.spec\.ts/, use: { locale: "es-ES", baseURL: "http://localhost:5193" } },
  ],
  webServer: [
    {
      command: "pnpm -C ../nestjs build && pnpm -C ../nestjs start",
      url: "http://localhost:5197/openapi.json",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "pnpm -C ../nextjs-url build && pnpm -C ../nextjs-url start",
      url: "http://localhost:5196/es",
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command:
        "pnpm -C ../turbo build && (pnpm -C ../turbo/apps/docs start & pnpm -C ../turbo/apps/web start; wait)",
      url: "http://localhost:5194",
      reuseExistingServer: true,
      timeout: 240_000,
    },
  ],
});
