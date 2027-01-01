import { defineConfig } from "@playwright/test";

/** Pruebas adversariales del i18n. Sin webServer: las apps ya deben estar levantadas. */
export default defineConfig({
  testDir: "./tests",
  testMatch: /adversarial\.spec\.ts/,
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { headless: true },
});
