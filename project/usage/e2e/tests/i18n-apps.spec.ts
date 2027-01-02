import { expect, test as base } from "@playwright/test";
import type { Browser, Locator, Page } from "@playwright/test";
import {
  blockBackend,
  controlOf,
  hydrated,
  newSid,
  saveLocaleInBackend,
  setScenario,
  useSid,
} from "./backend";

type Kind = "cookie" | "url";

interface App {
  name: string;
  kind: Kind;
  /** La app lee y guarda el idioma en el backend (nextjs funciona solo con la cookie). */
  backend: boolean;
  origin: string;
  /** Idioma que el usuario puede elegir además de es y en (solo React). */
  extra?: { locale: string; text: string };
  marker: (page: Page) => Locator;
  text: { es: string; en: string };
}

const SERVER_TEXT = { es: "Idioma", en: "Language" };

const APPS: Record<string, App> = {
  react: {
    name: "react",
    kind: "cookie",
    backend: true,
    origin: "http://localhost:5199",
    extra: { locale: "ja", text: "ログアウト" },
    marker: (page) => page.locator('nav button:not([data-testid="pending"])'),
    text: { es: "Cerrar sesión", en: "Log out" },
  },
  nextjs: {
    name: "nextjs",
    kind: "cookie",
    backend: false,
    origin: "http://localhost:5198",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "nextjs-url": {
    name: "nextjs-url",
    kind: "url",
    backend: true,
    origin: "http://localhost:5196",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-web": {
    name: "turbo-web",
    kind: "cookie",
    backend: true,
    origin: "http://localhost:5194",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-docs": {
    name: "turbo-docs",
    kind: "url",
    backend: true,
    origin: "http://localhost:5193",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
};

const test = base.extend<{ app: App; sid: string }>({
  app: async ({}, use, testInfo) => {
    await use(APPS[testInfo.project.name]);
  },
  sid: [
    async ({ context, app }, use) => {
      const sid = newSid();
      await useSid(context, app.origin, sid);
      await use(sid);
    },
    { auto: true },
  ],
});

test.describe("i18n con el idioma en cookie y el backend", () => {
  test.beforeEach(({ app }) => test.skip(app.kind !== "cookie" || !app.backend, "solo apps con cookie y backend"));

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
    await expect.poll(async () => (await controlOf(request, sid)).calls.me).toBeGreaterThanOrEqual(1);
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

  test("sin cookie sid la app es el usuario simulado usr_1: lee y guarda en su sesión", async ({ context, page, request, app }) => {
    await context.clearCookies({ name: "sid" });
    await saveLocaleInBackend(request, "usr_1", "en");
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await page.locator("nav select").selectOption("es");
    await expect.poll(async () => (await controlOf(request, "usr_1")).locale).toBe("es");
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

const startOf = (app: App): string => (app.kind === "url" ? "/es" : "/");

const device = async (browser: Browser, app: App, sid: string) => {
  const context = await browser.newContext({ locale: "es-ES", baseURL: app.origin });
  await useSid(context, app.origin, sid);
  const page = await context.newPage();
  return { context, page };
};

test.describe("i18n con el idioma en cookie y sin backend (solo cookie)", () => {
  test.beforeEach(({ app }) => test.skip(app.backend || app.kind !== "cookie", "solo la app sin backend"));

  test("elegir un idioma lo guarda en la cookie, sobrevive al reload y no llama al backend", async ({ page, request, sid, app, context }) => {
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await page.reload();
    await expect(app.marker(page)).toHaveText(app.text.en);
    expect((await context.cookies()).find((item) => item.name === "locale")?.value).toBe("en");
    const control = await controlOf(request, sid);
    expect(control.calls.me).toBe(0);
    expect(control.calls.locale).toBe(0);
    expect(control.locale).toBeNull();
  });

  test("lo que diga el backend no importa: no hay backend", async ({ page, request, sid, app }) => {
    await saveLocaleInBackend(request, sid, "en");
    await page.goto("/");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await page.waitForTimeout(1_500);
    await expect(app.marker(page)).toHaveText(app.text.es);
  });

  test("dos dispositivos (mismo sid) no se sincronizan: cada navegador tiene su cookie", async ({ browser, sid, app }) => {
    const a = await device(browser, app, sid);
    const b = await device(browser, app, sid);
    await a.page.goto("/");
    await b.page.goto("/");
    await b.page.locator("nav select").selectOption("en");
    await expect(app.marker(b.page)).toHaveText(app.text.en);
    await a.page.reload();
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await a.context.close();
    await b.context.close();
  });
});

test.describe("sincronía del idioma entre dispositivos y pestañas", () => {
  test("dos pestañas del mismo navegador: elegir en una cambia la otra sin recargar y sin guardar dos veces", async ({ context, page, request, sid, app }) => {
    test.skip(app.kind !== "cookie", "con el idioma en la URL cada pestaña sigue su URL");
    await page.goto("/");
    const other = await context.newPage();
    await other.goto("/");
    await expect(app.marker(other)).toHaveText(app.text.es);
    await hydrated(page);
    await hydrated(other);
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(app.marker(other)).toHaveText(app.text.en, { timeout: 15_000 });
    await expect(other.locator("html")).toHaveAttribute("lang", "en");
    if (app.backend) {
      await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
      expect((await controlOf(request, sid)).calls.locale).toBe(1);
    }
  });

  test("con el idioma en la URL la otra pestaña no cambia de URL", async ({ context, page, app }) => {
    test.skip(app.kind !== "url", "solo con el idioma en la URL");
    await page.goto("/es");
    const other = await context.newPage();
    await other.goto("/es");
    await page.locator("nav select").selectOption("en");
    await expect(page).toHaveURL(`${app.origin}/en`);
    await other.waitForTimeout(1_500);
    await expect(other).toHaveURL(`${app.origin}/es`);
  });

  test("multi-dispositivo: lo elegido en otro dispositivo (mismo usuario) manda sobre la cookie al recargar", async ({ browser, request, sid, app }) => {
    test.skip(app.kind !== "cookie" || !app.backend, "solo cookie con backend");
    const a = await device(browser, app, sid);
    const b = await device(browser, app, sid);
    await a.page.goto("/");
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await b.page.goto("/");
    await b.page.locator("nav select").selectOption("en");
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
    await a.page.reload();
    await expect(app.marker(a.page)).toHaveText(app.text.en);
    expect((await a.context.cookies()).find((item) => item.name === "locale")?.value).toBe("en");
    await a.context.close();
    await b.context.close();
  });

  test("al volver a la pestaña (pasado un minuto) se sincroniza con el backend sin recargar", async ({ browser, request, sid, app }) => {
    test.skip(app.kind !== "cookie" || !app.backend, "solo cookie con backend");
    const a = await device(browser, app, sid);
    await a.page.clock.install();
    await a.page.goto("/");
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await saveLocaleInBackend(request, sid, "en");
    await a.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await a.page.waitForTimeout(1_000);
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await a.page.clock.fastForward(61_000);
    await a.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(app.marker(a.page)).toHaveText(app.text.en, { timeout: 15_000 });
    await a.context.close();
  });

  test("backend lento (2 s): pinta el idioma por defecto a los 500 ms y aplica el del backend al responder", async ({ browser, request, sid, app }) => {
    test.skip(app.kind !== "cookie" || !app.backend, "solo cookie con backend");
    await saveLocaleInBackend(request, sid, "en");
    await setScenario(request, sid, "slow", 2_000);
    const a = await device(browser, app, sid);
    await a.page.goto("/", { waitUntil: "commit" });
    await expect(app.marker(a.page)).toHaveText(app.text.es, { timeout: 5_000 });
    await expect(app.marker(a.page)).toHaveText(app.text.en, { timeout: 15_000 });
    await a.context.close();
  });

  test("backend caído al cargar y que vuelve: el cliente reintenta y aplica su idioma", async ({ browser, request, sid, app }) => {
    test.skip(app.kind !== "cookie" || !app.backend, "solo cookie con backend");
    await saveLocaleInBackend(request, sid, "en");
    await setScenario(request, sid, "fail");
    const a = await device(browser, app, sid);
    await a.page.goto("/");
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await setScenario(request, sid, "ok");
    await expect(app.marker(a.page)).toHaveText(app.text.en, { timeout: 15_000 });
    await expect(a.page.locator("html")).toHaveAttribute("lang", "en");
    await a.context.close();
  });

  test("el idioma que el usuario elige mientras el backend estaba lento no lo pisa la respuesta tardía", async ({ browser, request, sid, app }) => {
    test.skip(app.kind !== "cookie" || !app.backend, "solo cookie con backend");
    await saveLocaleInBackend(request, sid, "en");
    await setScenario(request, sid, "slow", 4_000);
    const a = await device(browser, app, sid);
    await a.page.goto("/", { waitUntil: "commit" });
    await expect(app.marker(a.page)).toHaveText(app.text.es, { timeout: 5_000 });
    await a.page.locator("nav select").selectOption("es");
    await a.page.waitForTimeout(7_000);
    await expect(app.marker(a.page)).toHaveText(app.text.es);
    await a.context.close();
  });
});

test.describe("guardado pendiente con el backend caído", () => {
  test.beforeEach(({ app }) => test.skip(!app.backend, "la app no tiene backend"));

  test("el idioma se aplica, queda pendiente y retrySave lo guarda al volver el backend", async ({ page, request, sid, app, context }) => {
    await page.goto(startOf(app));
    await expect(app.marker(page)).toHaveText(app.text.es);
    const unblock = await blockBackend(page, app.name === "react");
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(page.getByTestId("pending")).toBeVisible();
    expect((await context.cookies()).find((item) => item.name === "locale-pending")?.value).toBe("en");
    expect((await controlOf(request, sid)).locale).toBeNull();
    await unblock();
    await page.getByTestId("pending").click();
    await expect(page.getByTestId("pending")).toHaveCount(0);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
    expect((await context.cookies()).find((item) => item.name === "locale-pending")).toBeUndefined();
  });

  test("recargar con el backend caído mantiene el idioma elegido y al volver el backend se guarda solo", async ({ page, request, sid, app, context }) => {
    await page.goto(startOf(app));
    const unblock = await blockBackend(page, app.name === "react");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByTestId("pending")).toBeVisible();
    await page.goto(app.kind === "url" ? "/en" : "/");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect(page.getByTestId("pending")).toBeVisible();
    await unblock();
    await page.goto(app.kind === "url" ? "/en" : "/");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await expect.poll(async () => (await controlOf(request, sid)).locale, { timeout: 15_000 }).toBe("en");
    await expect(page.getByTestId("pending")).toHaveCount(0);
    expect((await context.cookies()).find((item) => item.name === "locale-pending")).toBeUndefined();
  });

  test("sin red el guardado queda pendiente y al volver la red (online) se reintenta solo", async ({ context, page, request, sid, app }) => {
    await page.goto(startOf(app));
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await page.locator("nav select").selectOption("es");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("es");
    await context.setOffline(true);
    await page.locator("nav select").selectOption("en");
    await expect(page.getByTestId("pending")).toBeVisible({ timeout: 15_000 });
    await context.setOffline(false);
    await expect(page.getByTestId("pending")).toHaveCount(0, { timeout: 20_000 });
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
  });

  test("elegir otro idioma con el backend caído deja pendiente solo el último", async ({ page, request, sid, app, context }) => {
    await page.goto(startOf(app));
    const unblock = await blockBackend(page, app.name === "react");
    await page.locator("nav select").selectOption("en");
    await expect(page.getByTestId("pending")).toBeVisible();
    await page.locator("nav select").selectOption("es");
    await expect(app.marker(page)).toHaveText(app.text.es);
    await expect.poll(async () => (await context.cookies()).find((item) => item.name === "locale-pending")?.value, { timeout: 15_000 }).toBe("es");
    await unblock();
    await expect(async () => {
      if ((await page.getByTestId("pending").count()) > 0) await page.getByTestId("pending").click({ timeout: 1_000 }).catch(() => undefined);
      await expect(page.getByTestId("pending")).toHaveCount(0, { timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("es");
  });
});
