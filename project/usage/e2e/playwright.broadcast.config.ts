import { defineConfig } from "@playwright/test";

/**
 * Sincronía entre pestañas por `@haui-ju/web` (`tests/broadcast.spec.ts`): carrito compartido, hidratación en Next, idioma por broadcast y modo URL. Sin webServer: las apps ya deben estar levantadas (backend 5197, react 5199, nextjs 5198, nextjs-url 5196, turbo 5194 y 5193).
 */
export default defineConfig({
  testDir: "./tests",
  testMatch: /broadcast\.spec\.ts/,
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { headless: true, locale: "es-ES" },
  projects: [
    { name: "react", use: { baseURL: "http://localhost:5199" } },
    { name: "nextjs", use: { baseURL: "http://localhost:5198" } },
    { name: "nextjs-url", use: { baseURL: "http://localhost:5196" } },
    { name: "turbo-web", use: { baseURL: "http://localhost:5194" } },
    { name: "turbo-docs", use: { baseURL: "http://localhost:5193" } },
  ],
});
