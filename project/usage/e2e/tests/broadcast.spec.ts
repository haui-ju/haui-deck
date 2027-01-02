import { expect, test as base } from "@playwright/test";
import type { BrowserContext, Locator, Page } from "@playwright/test";
import { hydrated, newSid, setScenario, useSid } from "./backend";

type Kind = "cookie" | "url";

interface App {
  name: string;
  kind: Kind;
  /** La app lee y guarda el idioma en el backend (nextjs funciona solo con la cookie). */
  backend: boolean;
  /** La app pinta el HTML en el servidor (Next): ahí hay hidratación. */
  next: boolean;
  /** La app tiene el carrito de la tienda (turbo docs solo prueba que el idioma sigue independiente). */
  cart: boolean;
  origin: string;
  /** Ruta de la página con el carrito y el selector de idioma. */
  home: string;
  marker: (page: Page) => Locator;
  text: { es: string; en: string };
}

const SERVER_TEXT = { es: "Idioma", en: "Language" };

const APPS: Record<string, App> = {
  react: {
    name: "react",
    kind: "cookie",
    backend: true,
    next: false,
    cart: true,
    origin: "http://localhost:5199",
    home: "/",
    marker: (page) => page.locator('nav button:not([data-testid="pending"])'),
    text: { es: "Cerrar sesión", en: "Log out" },
  },
  nextjs: {
    name: "nextjs",
    kind: "cookie",
    backend: false,
    next: true,
    cart: true,
    origin: "http://localhost:5198",
    home: "/",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "nextjs-url": {
    name: "nextjs-url",
    kind: "url",
    backend: true,
    next: true,
    cart: true,
    origin: "http://localhost:5196",
    home: "/es",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-web": {
    name: "turbo-web",
    kind: "cookie",
    backend: true,
    next: true,
    cart: true,
    origin: "http://localhost:5194",
    home: "/",
    marker: (page) => page.getByTestId("server-text"),
    text: SERVER_TEXT,
  },
  "turbo-docs": {
    name: "turbo-docs",
    kind: "url",
    backend: true,
    next: true,
    cart: false,
    origin: "http://localhost:5193",
    home: "/es",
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

/** Abre la página del carrito en una pestaña nueva del contexto y espera a que hidrate. */
const open = async (context: BrowserContext, app: App): Promise<Page> => {
  const page = await context.newPage();
  await page.goto(`${app.origin}${app.home}`);
  await hydrated(page);
  return page;
};

const count = (page: Page) => page.getByTestId("cart-count");

/** Errores de consola y de página de una pestaña. */
const watch = (page: Page): (() => string[]) => {
  const seen: string[] = [];
  page.on("pageerror", (error) => seen.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") seen.push(`console: ${message.text()}`);
  });
  return () => seen;
};

/** Las pestañas siguen usables después de recargar: agregar en una llega a las otras. */
const page2 = async (pages: Page[]): Promise<void> => {
  const [first, ...rest] = pages;
  await first.getByTestId("cart-add").click();
  for (const page of rest) await expect(count(page)).toHaveText("1");
  await first.getByTestId("cart-empty").click();
};

test.describe("carrito compartido entre pestañas", () => {
  test.beforeEach(({ app }) => test.skip(!app.cart, "esta app no tiene carrito"));

  test("agregar en A actualiza B; una pestaña nueva C pregunta el valor actual", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await expect(count(a)).toHaveText("0");
    await a.getByTestId("cart-add").click();
    await a.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText("2");
    await expect(count(b)).toHaveText("2");
    await b.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText("3");
    const c = await open(context, app);
    await expect(count(c)).toHaveText("3", { timeout: 5_000 });
  });

  test("vaciar en B reinicia todas las pestañas; al salir y volver todas vuelven a 0", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    const c = await open(context, app);
    await a.getByTestId("cart-add").click();
    await expect(count(c)).toHaveText("1");
    await b.getByTestId("cart-empty").click();
    for (const page of [a, b, c]) await expect(count(page)).toHaveText("0");
    await a.getByTestId("cart-add").click();
    await a.getByTestId("cart-add").click();
    await expect(count(b)).toHaveText("2");
    const pages = [a, b, c];
    // El valor no se guarda: al salir todas las pestañas a la vez y volver a abrirlas, todas empiezan en 0.
    // (Recargarlas a la vez es una carrera: una que aún no se cerró puede contestar a la que ya cargó.)
    await Promise.all(pages.map((page) => page.goto("about:blank")));
    for (const page of pages) {
      await page.goto(`${app.origin}${app.home}`);
      await hydrated(page);
      await expect(count(page)).toHaveText("0", { timeout: 5_000 });
    }
    await page2(pages);
  });

  test("una pestaña cerrada no cuenta y el resto sigue sincronizado", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await b.close();
    await a.getByTestId("cart-add").click();
    const c = await open(context, app);
    await expect(count(c)).toHaveText("1", { timeout: 5_000 });
    await c.getByTestId("cart-empty").click();
    await expect(count(a)).toHaveText("0");
  });

  test("ráfaga de clics en A: B acaba con el total exacto", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    for (let i = 0; i < 25; i += 1) await a.getByTestId("cart-add").click({ noWaitAfter: true });
    await expect(count(a)).toHaveText("25");
    await expect(count(b)).toHaveText("25");
  });

  test("clics cruzados en A y B: ambas acaban con el mismo valor", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    for (let i = 0; i < 5; i += 1) {
      await a.getByTestId("cart-add").click();
      await b.getByTestId("cart-add").click();
    }
    await expect(count(a)).toHaveText(await count(b).innerText());
    await expect.poll(async () => Number(await count(a).innerText())).toBeGreaterThanOrEqual(5);
  });

  test("bfcache: al volver atrás, el carrito muestra el valor actual aunque otra pestaña lo cambió mientras tanto", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await a.evaluate(() => {
      (window as unknown as { __marca: string }).__marca = "viva";
    });
    await a.goto("about:blank");
    await b.getByTestId("cart-add").click();
    await b.getByTestId("cart-add").click();
    await b.getByTestId("cart-add").click();
    await expect(count(b)).toHaveText("3");
    await a.goBack();
    await expect(count(a)).toHaveText("3", { timeout: 5_000 });
    const restored = await a.evaluate(() => (window as unknown as { __marca?: string }).__marca === "viva");
    console.log(`[${app.name}] bfcache: la página ${restored ? "se restauró de la caché" : "se cargó de nuevo"}`);
    await b.getByTestId("cart-empty").click();
    await expect(count(a)).toHaveText("0");
  });

  test("pageshow con persisted (volver de la caché) vuelve a preguntar y deja el valor actual", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await b.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText("1");
    await a.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await a.waitForTimeout(600);
    await expect(count(a)).toHaveText("1");
    await b.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText("2");
  });
});

test.describe("carrito: convergencia y mensajes hostiles", () => {
  test.beforeEach(({ app }) => test.skip(!app.cart, "esta app no tiene carrito"));

  test("8 pestañas con vaciar y agregar simultáneos (3 ráfagas): todas acaban con el mismo valor", async ({ context, app }) => {
    const pages: Page[] = [];
    for (let i = 0; i < 8; i += 1) pages.push(await open(context, app));
    await pages[0].getByTestId("cart-add").click();
    for (const page of pages) await expect(count(page)).toHaveText("1");
    for (let round = 0; round < 3; round += 1) {
      await Promise.all([
        pages[0].getByTestId("cart-empty").click(),
        pages[1].getByTestId("cart-add").click(),
        pages[5].getByTestId("cart-add").click(),
      ]);
      await pages[0].waitForTimeout(1_500);
      await expect
        .poll(async () => new Set(await Promise.all(pages.map((page) => count(page).innerText()))).size, { timeout: 8_000 })
        .toBe(1);
      const values = await Promise.all(pages.map((page) => count(page).innerText()));
      expect(new Set(values).size, `valores tras la ráfaga ${round + 1}: ${values.join(",")}`).toBe(1);
    }
  });

  test("mensajes hostiles en el canal de estado: A sigue funcionando y sincronizando", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    const errors = watch(a);
    const pageErrors = () => errors().filter((item) => item.startsWith("pageerror"));
    await expect(count(a)).toHaveText("0");
    await b.evaluate(() => {
      const channel = new BroadcastChannel("shop:cart:state");
      const messages: unknown[] = [
        { kind: "message", id: "x", from: "e", data: null },
        { kind: "message", id: "x", from: "e", data: "texto" },
        { kind: "message", id: "x", from: "e", data: [1] },
        { kind: "message", id: "x", from: "e", data: { value: "no-numero", clock: 9e15, tab: "zz" } },
        { kind: "message", id: "x", from: "e", data: { value: 5, clock: "1", tab: "zz" } },
        { kind: "message", id: "x", from: "e", data: { value: 5, clock: -1, tab: "zz" } },
        { kind: "answer", id: "x", from: "e", data: { value: "no-numero", clock: 9e15, tab: "zz" } },
        "texto suelto",
        42,
        null,
        [1, 2],
        { cualquier: "cosa" },
      ];
      for (const message of messages) channel.postMessage(message);
      channel.close();
    });
    await a.waitForTimeout(1_000);
    expect(pageErrors()).toEqual([]);
    await expect(count(a)).toHaveText(/^\d+$/);
    const before = Number(await count(a).innerText());
    await a.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText(String(before + 1));
    await expect(count(b)).toHaveText(String(before + 1));
    expect(pageErrors()).toEqual([]);
    await a.getByTestId("cart-empty").click();
    await expect(count(b)).toHaveText("0");
  });
});

test.describe("Next: hidratación con el carrito ya cambiado en otra pestaña", () => {
  test.beforeEach(({ app }) => test.skip(!app.cart || !app.next, "solo Next con carrito"));

  test("una pestaña B abierta con el carrito en 3: sin error de hidratación, el HTML del servidor trae 0 y luego el valor real", async ({ context, app }) => {
    const a = await open(context, app);
    for (let i = 0; i < 3; i += 1) await a.getByTestId("cart-add").click();
    await expect(count(a)).toHaveText("3");

    const html = await (await context.request.get(`${app.origin}${app.home}`)).text();
    expect(html).toMatch(/data-testid="cart-count"[^>]*>0</);

    const b = await context.newPage();
    const errors = watch(b);
    await b.goto(`${app.origin}${app.home}`);
    await hydrated(b);
    await expect(count(b)).toHaveText("3", { timeout: 5_000 });
    expect(errors().filter((item) => /hydrat|did not match|pageerror/i.test(item))).toEqual([]);
    await a.getByTestId("cart-empty").click();
    await expect(count(b)).toHaveText("0");
  });

  test("varias pestañas nuevas seguidas con el carrito lleno: ninguna da error de consola", async ({ context, app }) => {
    const a = await open(context, app);
    await a.getByTestId("cart-add").click();
    const all: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const page = await context.newPage();
      const errors = watch(page);
      await page.goto(`${app.origin}${app.home}`);
      await hydrated(page);
      await expect(count(page)).toHaveText("1", { timeout: 5_000 });
      all.push(...errors());
    }
    expect(all.filter((item) => /hydrat|did not match|pageerror/i.test(item))).toEqual([]);
    await a.getByTestId("cart-empty").click();
  });
});

test.describe("idioma entre pestañas por @haui-ju/web (cookie)", () => {
  test.beforeEach(({ app }) => test.skip(app.kind !== "cookie", "con el idioma en la URL cada pestaña va por su cuenta"));

  test("cambiar en A cambia B; una pestaña nueva C abre ya en el idioma actual", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await a.locator("nav select").selectOption("en");
    await expect(app.marker(a)).toHaveText(app.text.en);
    await expect(app.marker(b)).toHaveText(app.text.en, { timeout: 5_000 });
    await expect(b.locator("html")).toHaveAttribute("lang", "en");
    const c = await open(context, app);
    await expect(app.marker(c)).toHaveText(app.text.en, { timeout: 5_000 });
    await c.locator("nav select").selectOption("es");
    await expect(app.marker(a)).toHaveText(app.text.es, { timeout: 5_000 });
    await expect(app.marker(b)).toHaveText(app.text.es, { timeout: 5_000 });
  });

  test("ráfaga alternada en A (en, es, en, es, en): todas las pestañas acaban en el último, con el selector y la cookie", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    for (const locale of ["en", "es", "en", "es", "en"]) await a.locator("nav select").selectOption(locale);
    for (const page of [a, b]) {
      await expect(app.marker(page)).toHaveText(app.text.en, { timeout: 8_000 });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator("nav select")).toHaveValue("en");
    }
    await a.waitForTimeout(3_000);
    for (const page of [a, b]) await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect((await context.cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("en");
  });

  test("con el backend lento, una pestaña nueva abre en el idioma actual sin esperarlo", async ({ context, request, sid, app }) => {
    test.skip(!app.backend, "sin backend no hay escenario lento");
    const a = await open(context, app);
    await a.locator("nav select").selectOption("en");
    await expect(app.marker(a)).toHaveText(app.text.en);
    await setScenario(request, sid, "slow", 6_000);
    const c = await context.newPage();
    const started = Date.now();
    await c.goto(`${app.origin}${app.home}`, { waitUntil: "commit" });
    await expect(app.marker(c)).toHaveText(app.text.en, { timeout: 5_000 });
    expect(Date.now() - started).toBeLessThan(5_500);
  });

  test("el idioma y el carrito viajan por canales distintos: cambiar uno no toca el otro", async ({ context, app }) => {
    test.skip(!app.cart, "esta app no tiene carrito");
    const a = await open(context, app);
    const b = await open(context, app);
    await a.getByTestId("cart-add").click();
    await a.locator("nav select").selectOption("en");
    await expect(app.marker(b)).toHaveText(app.text.en, { timeout: 5_000 });
    await expect(count(b)).toHaveText("1");
    await b.getByTestId("cart-empty").click();
    await expect(count(a)).toHaveText("0");
    await expect(app.marker(a)).toHaveText(app.text.en);
  });
});

test.describe("idioma en la URL: cada pestaña va por su cuenta", () => {
  test.beforeEach(({ app }) => test.skip(app.kind !== "url", "solo con el idioma en la URL"));

  test("cambiar el idioma en A no cambia la URL ni el texto de B (aunque el carrito sí se comparta)", async ({ context, app }) => {
    const a = await open(context, app);
    const b = await open(context, app);
    await a.locator("nav select").selectOption("en");
    await expect(a).toHaveURL(`${app.origin}/en`);
    await b.waitForTimeout(1_500);
    await expect(b).toHaveURL(`${app.origin}/es`);
    await expect(app.marker(b)).toHaveText(app.text.es);
    if (app.cart) {
      await a.getByTestId("cart-add").click();
      await expect(count(b)).toHaveText("1");
      await b.getByTestId("cart-empty").click();
      await expect(count(a)).toHaveText("0");
    }
  });
});
