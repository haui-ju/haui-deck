import type { Browser } from "@playwright/test";
import { newSid, setScenario, useSid } from "./backend";
import { expect, test } from "./session";

const NEXT = "http://localhost:5198";
const NEXT_BACKEND = "http://localhost:5194";

/** Crea un contexto de Next con backend (turbo web) con una sesión propia cuyo backend tarda 10 s (escenario `slow`). */
const slowSession = async (browser: Browser, locale: string) => {
  const context = await browser.newContext({ locale, baseURL: NEXT_BACKEND });
  const sid = newSid();
  await useSid(context, NEXT_BACKEND, sid);
  await setScenario(context.request, sid, "slow", 10_000);
  return { context, sid };
};

const BUNDLES = /\/i18n\/bundles\/(en|it|ja)\.bundle/;

test.describe("i18n en React", () => {
  test("[react] pinta en el idioma por defecto y cambia a inglés con un solo bundle", async ({ page }) => {
    const bundles: string[] = [];
    page.on("request", (request) => {
      if (BUNDLES.test(request.url())) bundles.push(request.url());
    });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(bundles.filter((url) => url.includes("/en.bundle"))).toHaveLength(1);
  });

  test("[react] el idioma elegido sobrevive a un reload", async ({ page, context }) => {
    await page.goto("/");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    const cookie = (await context.cookies()).find((item) => item.name === "locale");
    expect(cookie?.value).toBe("en");
  });

  test("[react] con el bundle lento pinta el idioma por defecto sin esperar y aplica el guardado después", async ({
    page,
    context,
  }) => {
    await context.addCookies([{ name: "locale", value: "ja", url: "http://localhost:5199" }]);
    await page.route(/\/i18n\/bundles\/ja\.bundle/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 8_000));
      await route.continue();
    });
    const started = Date.now();
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible({ timeout: 15_000 });
    expect(Date.now() - started).toBeLessThan(9_000);
    await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });

  test("[react] una carga lenta no pisa el idioma que el usuario elige mientras espera", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await page.route(/\/i18n\/bundles\/ja\.bundle/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      await route.continue();
    });
    await page.locator("nav select").selectOption("ja");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await page.waitForTimeout(7_000);
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("i18n en Next con backend (turbo web) que tarda 10 s (escenario slow)", () => {
  test("[next] vence el timeout y usa Accept-Language sin esperar al backend", async ({ browser }) => {
    const { context } = await slowSession(browser, "es-ES");
    const page = await context.newPage();
    const started = Date.now();
    await page.goto("/");
    expect(Date.now() - started).toBeLessThan(8_000);
    await expect(page.getByTestId("server-text")).toHaveText("Idioma");
    await context.close();
  });

  test("[next] Accept-Language en inglés sin cookie", async ({ browser }) => {
    const { context } = await slowSession(browser, "en-US");
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("server-text")).toHaveText("Language");
    await context.close();
  });

  test("[next] cambiar a inglés se queda en inglés tras el refresh aunque el backend venza", async ({ browser }) => {
    const { context } = await slowSession(browser, "es-ES");
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("server-text")).toHaveText("Idioma");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByTestId("server-text")).toHaveText("Language", { timeout: 15_000 });
    await page.reload();
    await expect(page.getByTestId("server-text")).toHaveText("Language");
    await context.close();
  });

  test("[next] la cookie del idioma dura 7 días por defecto (604_800_000 ms)", async ({ browser }) => {
    const context = await browser.newContext({ locale: "es-ES", baseURL: NEXT });
    const page = await context.newPage();
    await page.goto("/");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByTestId("server-text")).toHaveText("Language", { timeout: 15_000 });
    const cookie = (await context.cookies()).find((item) => item.name === "locale");
    const remaining = (cookie?.expires ?? 0) - Date.now() / 1000;
    expect(remaining).toBeGreaterThan(604_800 - 60);
    expect(remaining).toBeLessThanOrEqual(604_801);
    await context.close();
  });

  test("[next] una cookie con un idioma que no existe se ignora", async ({ browser }) => {
    const context = await browser.newContext({ locale: "es-ES", baseURL: "http://localhost:5198" });
    await context.addCookies([{ name: "locale", value: "xx", url: "http://localhost:5198" }]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("server-text")).toHaveText("Idioma");
    await context.close();
  });
});
