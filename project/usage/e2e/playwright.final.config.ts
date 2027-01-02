import { defineConfig } from "@playwright/test";

/** Pasada final del i18n (final.spec.ts) y pruebas con red lenta (slow.spec.ts). Sin webServer: las apps ya deben estar levantadas (y react en build en 5291 para slow). */
export default defineConfig({
  testDir: "./tests",
  testMatch: /(final|slow)\.spec\.ts/,
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { headless: true },
});
