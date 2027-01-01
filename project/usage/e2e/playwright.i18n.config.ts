import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: /i18n\.spec\.ts/,
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { headless: true },
  projects: [
    { name: "i18n-react", grep: /\[react\]/, use: { baseURL: "http://localhost:5199" } },
    { name: "i18n-nextjs", grep: /\[next\]/, use: { baseURL: "http://localhost:5198" } },
  ],
});
