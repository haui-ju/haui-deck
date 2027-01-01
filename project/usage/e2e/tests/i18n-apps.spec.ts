import { expect, test as base } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import {
  controlOf,
  newSid,
  saveLocaleInBackend,
  setScenario,
  useSid,
} from "./backend";

type Kind = "cookie" | "url";

interface App {
  kind: Kind;
  origin: string;
  /** Idioma que el usuario puede elegir además de es y en (solo React). */
  extra?: { locale: string; text: string };
  marker: (page: Page) => Locator;
  text: { es: string; en: string };
}

const SERVER_TEXT = { es: "Idioma", en: "Language" };

const APPS: Record<string, App> = {
  react: {
    kind: "cookie",
    origin: "http://localhost:5199",
    extra: { locale: "ja", text: "ログアウト" },
    marker: (page) => page.locator("nav button"),
    text: { es: "Cerrar sesión", en: "Log out" },
  },
  nextjs: {
    kind: "cookie",
    origin: "http://localhost:5198",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "nextjs-url": {
    kind: "url",
    origin: "http://localhost:5196",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-web": {
    kind: "cookie",
    origin: "http://localhost:5194",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-docs": {
    kind: "url",
    origin: "http://localhost:5193",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
};

const test = base.extend<{ app: App; sid: string }>({
  app: async ({}, use, testInfo) => {
    await use(APPS[testInfo.project.name]);
  },
  sid: async ({ context, app }, use) => {
    const sid = newSid();
    await useSid(context, app.origin, sid);
    await use(sid);
  },
});

test.describe("i18n con el idioma en cookie y el backend", () => {
  test.beforeEach(({ app }) => test.skip(app.kind !== "cookie", "solo apps con cookie"));

  test("el idioma guardado en el backend manda sobre Accept-Language", async ({ page, request, sid, app }) => {
    await saveLocaleInBackend(request, sid, "en");
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect((await controlOf(request, sid)).calls.me).toBeGreaterThanOrEqual(1);
  });

  test("una sesión sin idioma guardado pinta el idioma por defecto", async ({ page, request, sid, app }) => {
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    expect((await controlOf(request, sid)).locale).toBeNull();
  });

  test("con el backend lento pinta el idioma por defecto sin esperarlo", async ({ page, request, sid, app }) => {
    await saveLocaleInBackend(request, sid, "en");
    await setScenario(request, sid, "slow", 6_000);
    const started = Date.now();
    await page.goto("/", { waitUntil: "commit" });
    await expect(app.marker(page)).toHaveText(app.text.es, { timeout: 5_000 });
    expect(Date.now() - started).toBeLessThan(5_000);
    await expect.poll(async () => (await controlOf(request, sid)).calls.me).toBe(1);
  });

  test("con el backend roto (500) la app pinta el idioma por defecto", async ({ page, request, sid, app }) => {
    await saveLocaleInBackend(request, sid, "en");
    await setScenario(request, sid, "fail");
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(app.marker(page)).toHaveText(app.text.es);
    expect((await controlOf(request, sid)).calls.me).toBeGreaterThanOrEqual(1);
  });

  test("un idioma que no existe (xx) se ignora", async ({ page, request, sid, app }) => {
    await setScenario(request, sid, "bad-locale");
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("un idioma con región (pt-BR) que la app no tiene se ignora", async ({ page, request, sid, app }) => {
    await setScenario(request, sid, "region");
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("elegir un idioma lo guarda con un solo PATCH y sobrevive al reload", async ({
    page,
    request,
    sid,
    app,
  }) => {
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
    expect((await controlOf(request, sid)).calls.locale).toBe(1);
    await page.reload();
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("el idioma elegido en una sesión no aparece en otra", async ({ browser, page, request, sid, app }) => {
    await page.goto("/");
    await page.locator("nav select").selectOption("en");
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
    const other = await browser.newContext();
    await useSid(other, app.origin, newSid());
    const otherPage = await other.newPage();
    await otherPage.goto(`${app.origin}/`);
    await expect(app.marker(otherPage)).toHaveText(app.text.es);
    await other.close();
  });

  test("dos cambios seguidos dejan guardado el último", async ({ page, request, sid, app }) => {
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.locator("nav select").selectOption("en");
    await page.locator("nav select").selectOption("es");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("es");
    await page.waitForLoadState("networkidle");
    const control = await controlOf(request, sid);
    expect(control.locale).toBe("es");
    expect(control.calls.locale).toBeLessThanOrEqual(2);
    await page.reload();
    await expect(app.marker(page)).toHaveText(app.text.es);
  });

  test("una cookie de idioma corrupta se ignora", async ({ context, page, app }) => {
    await context.addCookies([{ name: "locale", value: "%E0%A4%A", url: app.origin }]);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(app.marker(page)).toHaveText(app.text.es);
  });

  test("un sid con caracteres fuera de Latin-1 no rompe la app", async ({ context, page, app }) => {
    await context.addCookies([{ name: "sid", value: `日本-${newSid()}`, url: app.origin }]);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.locator("nav select").selectOption("en");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("nav select")).toBeVisible();
    await expect(app.marker(page)).toHaveText(new RegExp(`${app.text.es}|${app.text.en}`));
  });

  test("sin cookie sid la app crea una y el idioma se guarda en esa sesión", async ({ context, page, request, app }) => {
    await context.clearCookies({ name: "sid" });
    await page.goto("/");
    await expect.poll(async () => (await context.cookies()).find((item) => item.name === "sid")?.value).toBeTruthy();
    const sid = (await context.cookies()).find((item) => item.name === "sid")?.value ?? "";
    await page.locator("nav select").selectOption("en");
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
  });

  test("un idioma adicional de la app llega al backend", async ({ page, request, sid, app }) => {
    test.skip(!app.extra, "la app solo tiene es y en");
    const extra = app.extra as NonNullable<App["extra"]>;
    await page.goto("/");
    await page.locator("nav select").selectOption(extra.locale);
    await expect(app.marker(page)).toHaveText(extra.text);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe(extra.locale);
  });
});

test.describe("i18n con el idioma en la URL y el backend", () => {
  test.beforeEach(({ app }) => test.skip(app.kind !== "url", "solo apps con idioma en la URL"));

  test("/ redirige por Accept-Language sin llamar al backend", async ({ browser, app }) => {
    const context = await browser.newContext({ locale: "en-US", baseURL: app.origin });
    const sid = newSid();
    await useSid(context, app.origin, sid);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(`${app.origin}/en`);
    await expect(app.marker(page)).toHaveText(app.text.en);
    const control = await context.request.get("http://localhost:5197/v1/control", { headers: { "x-session": sid } });
    expect(((await control.json()) as { calls: { me: number } }).calls.me).toBe(0);
    await context.close();
  });

  test("la cookie del último idioma manda sobre Accept-Language", async ({ browser, app }) => {
    const context = await browser.newContext({ locale: "en-US", baseURL: app.origin });
    await context.addCookies([{ name: "locale", value: "es", url: app.origin }]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(`${app.origin}/es`);
    await context.close();
  });

  test("cambiar de idioma cambia la URL y guarda con un solo PATCH", async ({ page, request, sid, app }) => {
    await page.goto("/es");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.locator("nav select").selectOption("en");
    await expect(page).toHaveURL(`${app.origin}/en`);
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
    expect((await controlOf(request, sid)).calls.locale).toBe(1);
    expect((await controlOf(request, sid)).calls.me).toBe(0);
  });

  test("entrar directo a una URL con idioma no guarda nada", async ({ page, request, sid, app }) => {
    await page.goto("/en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const control = await controlOf(request, sid);
    expect(control.calls.locale).toBe(0);
    expect(control.calls.me).toBe(0);
  });

  test("un idioma que no existe en la URL es 404", async ({ page }) => {
    const response = await page.goto("/xx");
    expect(response?.status()).toBe(404);
  });

  test("un sid con caracteres fuera de Latin-1 no impide cambiar de idioma", async ({ context, page, app }) => {
    await context.addCookies([{ name: "sid", value: `日本-${newSid()}`, url: app.origin }]);
    await page.goto("/es");
    await page.locator("nav select").selectOption("en");
    await expect(page).toHaveURL(`${app.origin}/en`);
    await expect(app.marker(page)).toHaveText(app.text.en);
  });
});
