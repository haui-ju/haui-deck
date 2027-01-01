import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 40_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    headless: !process.env.HEADED,
    launchOptions: { slowMo: process.env.HEADED ? 400 : 0 },
  },
  projects: [
    {
      name: "react",
      testMatch: /(react|catalogo)\.spec\.ts/,
      use: { baseURL: "http://localhost:5199" },
    },
    {
      name: "nextjs",
      testMatch: /nextjs\.spec\.ts/,
      use: { baseURL: "http://localhost:5198", locale: "es-ES" },
    },
  ],
  webServer: [
    {
      command: "pnpm -C ../nestjs build && pnpm -C ../nestjs start",
      url: "http://localhost:5197/openapi.json",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "pnpm -C ../react dev",
      url: "http://localhost:5199",
      reuseExistingServer: true,
    },
    {
      command: "pnpm -C ../nextjs build && pnpm -C ../nextjs start",
      url: "http://localhost:5198",
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
});
