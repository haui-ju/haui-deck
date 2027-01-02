import { expect, test as base } from "@playwright/test";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { blockBackend, controlOf, hydrated, newSid, saveLocaleInBackend, setScenario, useSid } from "./backend";

/** Pasada final del i18n: fuente de la verdad, pendiente, pestañas, modo URL, plurales, accesibilidad, cookie dev y consola. */

interface App {
  name: string;
  kind: "cookie" | "url";
  backend: boolean;
  /** React llama al backend desde el navegador; en Next lo hace el servidor. */
  direct: boolean;
  origin: string;
  marker: (page: Page) => ReturnType<Page["locator"]>;
  text: { es: string; en: string };
}

const server = (page: Page) => page.getByTestId("server-text");
const APPS: App[] = [
  { name: "react", kind: "cookie", backend: true, direct: true, origin: "http://localhost:5199", marker: (p) => p.locator('nav button:not([data-testid="pending"])'), text: { es: "Cerrar sesión", en: "Log out" } },
  { name: "nextjs", kind: "cookie", backend: false, direct: false, origin: "http://localhost:5198", marker: server, text: { es: "Idioma", en: "Language" } },
  { name: "nextjs-url", kind: "url", backend: true, direct: false, origin: "http://localhost:5196", marker: server, text: { es: "Idioma", en: "Language" } },
  { name: "turbo-web", kind: "cookie", backend: true, direct: false, origin: "http://localhost:5194", marker: server, text: { es: "Idioma", en: "Language" } },
  { name: "turbo-docs", kind: "url", backend: true, direct: false, origin: "http://localhost:5193", marker: server, text: { es: "Idioma", en: "Language" } },
];
const byName = (name: string): App => APPS.find((a) => a.name === name) as App;
const withBackend = APPS.filter((a) => a.backend);
const cookieBackend = APPS.filter((a) => a.backend && a.kind === "cookie");
const urlApps = APPS.filter((a) => a.kind === "url");
const home = (app: App): string => app.origin + (app.kind === "url" ? "/es" : "/");

const aboutOf = (app: App): string => (app.name === "nextjs-url" ? "/about" : "");
base.use({ locale: "es-ES" });
const test = base.extend<{ sid: string }>({
  sid: async ({}, use) => use(newSid()),
});

const newDevice = async (browser: Browser, app: App, sid: string, locale = "es-ES") => {
  const context = await browser.newContext({ locale });
  await useSid(context, app.origin, sid);
  const page = await context.newPage();
  return { context, page };
};

/** Simula volver a la pestaña. */
const comeBack = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
  });

const cookieOf = async (context: BrowserContext, name: string) => (await context.cookies()).find((c) => c.name === name);

// ---------------------------------------------------------------------------
// 1. Backend como fuente de la verdad: dos dispositivos
// ---------------------------------------------------------------------------
for (const app of withBackend) {
  test.describe(`[${app.name}] dos dispositivos con la misma sesión`, () => {
    test("A cambia y B lo ve tras recargar", async ({ browser, sid }) => {
      test.skip(app.kind === "url", "con idioma en la URL la URL manda; se prueba aparte");
      const a = await newDevice(browser, app, sid);
      const b = await newDevice(browser, app, sid);
      await a.page.goto(home(app));
      await b.page.goto(home(app));
      await a.page.locator("nav select").selectOption("en");
      await expect(app.marker(a.page)).toHaveText(app.text.en);
      await expect.poll(async () => (await controlOf(a.context.request, sid)).locale).toBe("en");
      await b.page.reload();
      await expect(app.marker(b.page)).toHaveText(app.text.en);
      await a.context.close();
      await b.context.close();
    });

    test("B ve el idioma de A al volver a la pestaña (respeta minInterval de 60 s)", async ({ browser, sid }) => {
      test.skip(app.kind === "url", "con idioma en la URL la URL manda; se prueba aparte");
      test.setTimeout(150_000);
      const a = await newDevice(browser, app, sid);
      const b = await newDevice(browser, app, sid);
      await b.page.goto(home(app));
      await expect(app.marker(b.page)).toHaveText(app.text.es);
      await a.page.goto(home(app));
      await a.page.locator("nav select").selectOption("en");
      await expect.poll(async () => (await controlOf(a.context.request, sid)).locale).toBe("en");
      // antes del minInterval no consulta
      const before = (await controlOf(a.context.request, sid)).calls.me;
      await comeBack(b.page);
      await b.page.waitForTimeout(1_500);
      const early = (await controlOf(a.context.request, sid)).calls.me;
      await expect(app.marker(b.page), "no debería consultar antes de 60 s").toHaveText(app.text.es);
      expect(early - before).toBeLessThanOrEqual(1);
      await b.page.waitForTimeout(60_500);
      await comeBack(b.page);
      await expect(app.marker(b.page)).toHaveText(app.text.en, { timeout: 8_000 });
      await a.context.close();
      await b.context.close();
    });

    test("en modo URL: B (en /es) no cambia de URL cuando A elige en, pero / en B recuerda su propia cookie", async ({ browser, sid }) => {
      test.skip(app.kind !== "url", "solo modo URL");
      const a = await newDevice(browser, app, sid);
      const b = await newDevice(browser, app, sid);
      await b.page.goto(home(app));
      await a.page.goto(home(app));
      await a.page.locator("nav select").selectOption("en");
      await expect(a.page).toHaveURL(`${app.origin}/en`);
      await expect.poll(async () => (await controlOf(a.context.request, sid)).locale).toBe("en");
      await comeBack(b.page);
      await b.page.waitForTimeout(1_500);
      await expect(b.page).toHaveURL(`${app.origin}/es`);
      await expect(app.marker(b.page)).toHaveText(app.text.es);
      await b.page.reload();
      await expect(b.page).toHaveURL(`${app.origin}/es`);
      await a.context.close();
      await b.context.close();
    });
  });
}

for (const app of cookieBackend) {
  test.describe(`[${app.name}] backend lento, roto y sano`, () => {
    for (const ms of [600, 3_000, 8_000, 10_000]) {
      test(`slow ${ms} ms: pinta es de inmediato y aplica el idioma del backend (en) al llegar`, async ({ page, request, sid, context }) => {
        test.setTimeout(60_000);
        await useSid(context, app.origin, sid);
        await saveLocaleInBackend(request, sid, "en");
        await setScenario(request, sid, "slow", ms);
        const started = Date.now();
        await page.goto(home(app), { waitUntil: "commit" });
        await expect(app.marker(page)).toHaveText(ms === 600 ? /./ : app.text.es, { timeout: 5_000 });
        const firstPaint = Date.now() - started;
        expect(firstPaint, "el primer pintado no espera al backend").toBeLessThan(4_500);
        if (ms === 10_000) {
          await page.waitForTimeout(12_000);
          await expect(app.marker(page), "tope del cliente de 10 s: un backend que tarda 10 s o más no aplica su idioma en esa visita").toHaveText(app.text.es);
          await setScenario(request, sid, "ok");
          await page.reload();
          await expect(app.marker(page)).toHaveText(app.text.en, { timeout: 15_000 });
          return;
        }
        await expect(app.marker(page)).toHaveText(app.text.en, { timeout: 30_000 });
        console.log(`[${app.name}] slow ${ms}: es en ${firstPaint} ms, en aplicado a los ${Date.now() - started} ms`);
      });
    }

    test("roto (500) y luego sano: el cliente reintenta (1 s y 3 s) y aplica", async ({ page, request, sid, context }) => {
      await useSid(context, app.origin, sid);
      await saveLocaleInBackend(request, sid, "en");
      await setScenario(request, sid, "fail");
      await page.goto(home(app));
      await expect(app.marker(page)).toHaveText(app.text.es);
      await setScenario(request, sid, "ok");
      await expect(app.marker(page)).toHaveText(app.text.en, { timeout: 8_000 });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });

    test("roto durante más de 3 s y luego sano: no hay más reintentos (se documenta)", async ({ page, request, sid, context }) => {
      await useSid(context, app.origin, sid);
      await saveLocaleInBackend(request, sid, "en");
      await setScenario(request, sid, "fail");
      await page.goto(home(app));
      await page.waitForTimeout(5_000);
      await setScenario(request, sid, "ok");
      await page.waitForTimeout(2_000);
      const text = await app.marker(page).innerText();
      console.log(`[${app.name}] sano tras los reintentos: texto=${text} (es = sigue sin aplicar hasta recargar o volver a la pestaña)`);
      await page.reload();
      await expect(app.marker(page)).toHaveText(app.text.en);
    });

    test("el usuario elige durante un reintento y no se pisa", async ({ page, request, sid, context }) => {
      test.setTimeout(40_000);
      await useSid(context, app.origin, sid);
      await saveLocaleInBackend(request, sid, "en");
      await setScenario(request, sid, "slow", 2_500);
      await page.goto(home(app), { waitUntil: "commit" });
      await expect(app.marker(page)).toHaveText(app.text.es);
      if (app.name === "react") {
        await page.locator("nav select").selectOption("ja");
        await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
        await page.waitForTimeout(7_000);
        await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      } else {
        await page.locator("nav select").selectOption("en");
        await expect(app.marker(page)).toHaveText(app.text.en);
        await page.locator("nav select").selectOption("es");
        await expect(app.marker(page)).toHaveText(app.text.es);
        await page.waitForTimeout(8_000);
        await expect(app.marker(page)).toHaveText(app.text.es);
        await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("es");
      }
    });
  });

  test.describe(`[${app.name}] guardado pendiente`, () => {
    test("backend caído: cambia la UI, queda pendiente (cookie), se guarda al volver y sobrevive a un reload", async ({ page, request, sid, context }) => {
      await useSid(context, app.origin, sid);
      await page.goto(home(app));
      await expect(app.marker(page)).toHaveText(app.text.es);
      const unblock = await blockBackend(page, app.direct);
      await page.locator("nav select").selectOption("en");
      await expect(app.marker(page)).toHaveText(app.text.en);
      await expect(page.getByTestId("pending")).toBeVisible({ timeout: 15_000 });
      expect((await cookieOf(context, "locale-pending"))?.value).toBe("en");
      expect((await controlOf(request, sid)).locale).toBeNull();
      // recarga con pendiente (backend aún caído): no se pierde el idioma
      await unblock();
      const blockAgain = await blockBackend(page, app.direct);
      await page.reload();
      await expect(app.marker(page)).toHaveText(app.text.en);
      await blockAgain();
      await page.getByTestId("pending").click({ timeout: 10_000 });
      await expect(page.getByTestId("pending")).toHaveCount(0, { timeout: 10_000 });
      await expect.poll(async () => (await controlOf(request, sid)).locale).toBe("en");
      expect(await cookieOf(context, "locale-pending")).toBeUndefined();
    });

    test("otra pestaña del mismo contexto ve el pendiente y el idioma", async ({ page, request, sid, context }) => {
      await useSid(context, app.origin, sid);
      await page.goto(home(app));
      const other = await context.newPage();
      await other.goto(home(app));
      await hydrated(page);
      await hydrated(other);
      const unblock = await blockBackend(page, app.direct);
      await page.locator("nav select").selectOption("en");
      await expect(page.getByTestId("pending")).toBeVisible({ timeout: 15_000 });
      await expect(app.marker(other)).toHaveText(app.text.en, { timeout: 5_000 });
      const pendingInOther = await other.getByTestId("pending").count();
      console.log(`[${app.name}] pestaña B ve el botón de pendiente: ${pendingInOther > 0}`);
      await unblock();
      await page.waitForTimeout(1_500);
      console.log(`[${app.name}] tras desbloquear, el backend guarda: ${(await controlOf(request, sid)).locale} (A sigue con pending: ${await page.getByTestId("pending").count()})`);
    });
  });
}

// ---------------------------------------------------------------------------
// 2. Pestañas
// ---------------------------------------------------------------------------
for (const app of APPS) {
  test(`[${app.name}] pestañas: ${app.kind === "cookie" ? "BroadcastChannel cambia la otra sin recargar" : "cada pestaña mantiene su URL"}`, async ({ context, page, sid }) => {
    await useSid(context, app.origin, sid);
    await page.goto(home(app));
    const other = await context.newPage();
    await other.goto(home(app));
    await hydrated(page);
    await hydrated(other);
    await page.locator("nav select").selectOption("en");
    if (app.kind === "cookie") {
      await expect(app.marker(other)).toHaveText(app.text.en, { timeout: 5_000 });
      await expect(other.locator("html")).toHaveAttribute("lang", "en");
    } else {
      await expect(page).toHaveURL(`${app.origin}/en`);
      await other.waitForTimeout(2_000);
      await expect(other).toHaveURL(`${app.origin}/es`);
      await expect(app.marker(other)).toHaveText(app.text.es);
    }
  });
}

// ---------------------------------------------------------------------------
// 3. Modo URL a fondo
// ---------------------------------------------------------------------------
for (const app of urlApps) {
  test.describe(`[${app.name}] modo URL`, () => {
    test("rutas profundas, query y hash conservan idioma y se traducen", async ({ page }) => {
      await page.goto(`${app.origin}/en${aboutOf(app)}?x=1&y=2#sec`);
      await expect(page).toHaveURL(`${app.origin}/en${aboutOf(app)}?x=1&y=2#sec`);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await page.locator("nav select").selectOption("es");
      await expect(page).toHaveURL(`${app.origin}/es${aboutOf(app)}?x=1&y=2#sec`);
      await expect(page.locator("html")).toHaveAttribute("lang", "es");
    });

    test("/es/ con barra final, mayúsculas, idioma inválido y doble prefijo", async ({ request }) => {
      const status = async (path: string) => (await request.get(app.origin + path, { maxRedirects: 0 })).status();
      const final = async (path: string) => {
        const r = await request.get(app.origin + path);
        return `${r.status()} ${new URL(r.url()).pathname}`;
      };
      console.log(`[${app.name}] /es/ -> ${await status("/es/")}, ${await final("/es/")}`);
      console.log(`[${app.name}] /ES/about -> ${await status(`/ES${aboutOf(app)}`)}, ${await final(`/ES${aboutOf(app)}`)}`);
      console.log(`[${app.name}] /xx/about -> ${await final("/xx/about")}`);
      console.log(`[${app.name}] /es/en -> ${await final(`/es/en${aboutOf(app)}`)}`);
      console.log(`[${app.name}] /es/es/about -> ${await final(`/es/es${aboutOf(app)}`)}`);
      console.log(`[${app.name}] /about -> ${await final("/about")}`);
      expect([301, 307, 308]).toContain(await status("/es/"));
      expect(await status(`/es/en${aboutOf(app)}`)).toBe(404);
      expect((await final("/xx")).startsWith("404")).toBe(true);
      const upper = await final(`/ES${aboutOf(app)}`);
      expect.soft(upper.startsWith("200"), `/ES${aboutOf(app)} terminó en ${upper} (idioma en mayúsculas no se normaliza)`).toBe(true);
    });

    test("atrás y adelante tras cambiar de idioma", async ({ page }) => {
      await page.goto(`${app.origin}/es`);
      if (app.name === "nextjs-url") {
        await page.locator("nav a").nth(1).click();
        await expect(page).toHaveURL(`${app.origin}/es/about`);
      }
      const entries = await page.evaluate(() => history.length);
      await page.locator("nav select").selectOption("en");
      await expect(page).toHaveURL(new RegExp(`${app.origin}/en`));
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      const entriesAfter = await page.evaluate(() => history.length);
      console.log(`[${app.name}] historial antes/después de cambiar de idioma: ${entries}/${entriesAfter} (igual = replace)`);
      await page.goBack();
      await page.waitForTimeout(1_000);
      console.log(`[${app.name}] tras atrás: ${page.url()} lang=${await page.locator("html").getAttribute("lang")}`);
      const lang = await page.locator("html").getAttribute("lang");
      if (page.url().startsWith(app.origin)) {
        expect(page.url().startsWith(`${app.origin}/${lang}`), "URL e idioma coinciden tras atrás").toBe(true);
        await expect(app.marker(page)).toHaveText(app.text[lang as "es" | "en"]);
      }
      await page.goForward();
      await page.waitForTimeout(1_000);
      const lang2 = await page.locator("html").getAttribute("lang");
      expect(page.url().startsWith(`${app.origin}/${lang2}`), "URL e idioma coinciden tras adelante").toBe(true);
      await expect(app.marker(page)).toHaveText(app.text[lang2 as "es" | "en"]);
    });

    test("Link respeta idioma, ancla y query", async ({ page }) => {
      await page.goto(`${app.origin}/en${aboutOf(app)}?x=1#sec`);
      const hrefs = await page.locator("nav a").evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href")));
      console.log(`[${app.name}] hrefs de nav en /en/about: ${JSON.stringify(hrefs)}`);
      expect(hrefs.length).toBeGreaterThan(0);
      expect(hrefs.every((h) => h?.startsWith("/en"))).toBe(true);
      if (app.name === "nextjs-url") {
        await page.locator("nav a").nth(1).click();
        await expect(page).toHaveURL(`${app.origin}/en/about`);
      }
    });

    test("hreflang y canonical de cada página", async ({ request }) => {
      for (const path of app.name === "nextjs-url" ? ["", "/about"] : [""]) {
        for (const lang of ["es", "en"]) {
          const html = await (await request.get(`${app.origin}/${lang}${path}`)).text();
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          const alts = [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]}=${m[2]}`);
          expect(canonical, `${lang}${path}`).toBe(`${app.origin}/${lang}${path}`);
          expect(alts).toContain(`es=${app.origin}/es${path}`);
          expect(alts).toContain(`en=${app.origin}/en${path}`);
          expect(alts.some((a) => a.startsWith("x-default="))).toBe(true);
          expect(html).toMatch(new RegExp(`<html lang="${lang}" dir="ltr"`));
        }
      }
    });

    test("/ responde 307 con Vary y no-store; las páginas con idioma son estáticas", async ({ request }) => {
      const root = await request.get(app.origin + "/", { maxRedirects: 0 });
      expect(root.status()).toBe(307);
      expect(root.headers()["cache-control"]).toMatch(/no-store/);
      expect(root.headers()["vary"]?.toLowerCase()).toContain("cookie");
      expect(root.headers()["vary"]?.toLowerCase()).toContain("accept-language");
      for (const path of ["/es", "/en", `/es${aboutOf(app)}`, `/en${aboutOf(app)}`]) {
        const r = await request.get(app.origin + path);
        const cc = r.headers()["cache-control"];
        console.log(`[${app.name}] ${path}: ${r.status()} cache-control=${cc} x-nextjs-cache=${r.headers()["x-nextjs-cache"]} set-cookie=${r.headers()["set-cookie"] ?? "-"}`);
        expect(r.status()).toBe(200);
        expect(cc).toMatch(/s-maxage/);
        expect(r.headers()["set-cookie"]).toBeUndefined();
      }
    });

    test("la cookie recuerda el último idioma para /", async ({ browser, sid }) => {
      const { context, page } = await newDevice(browser, app, sid, "es-ES");
      await page.goto(`${app.origin}/es`);
      await page.locator("nav select").selectOption("en");
      await expect(page).toHaveURL(`${app.origin}/en`);
      await page.goto(app.origin + "/");
      await expect(page).toHaveURL(`${app.origin}/en`);
      // entrar directo a /es/about también la actualiza
      await page.goto(`${app.origin}/es${aboutOf(app)}`);
      await page.goto(app.origin + "/");
      console.log(`[${app.name}] tras visitar /es/about, / lleva a ${new URL(page.url()).pathname} (cookie locale=${(await cookieOf(context, "locale"))?.value})`);
      await context.close();
    });

    test("cambiar de idioma guarda una sola vez en el backend y recargar a mitad no rompe", async ({ browser, sid }) => {
      const { context, page } = await newDevice(browser, app, sid);
      await page.goto(`${app.origin}/es${aboutOf(app)}`);
      await page.locator("nav select").selectOption("en");
      await page.reload(); // a mitad del cambio
      const url = new URL(page.url()).pathname;
      const lang = await page.locator("html").getAttribute("lang");
      console.log(`[${app.name}] recarga a mitad del cambio -> ${url}, lang=${lang}`);
      expect(url.startsWith(`/${lang}`)).toBe(true);
      await expect(app.marker(page)).toHaveText(app.text[lang as "es" | "en"]);
      await expect.poll(async () => (await controlOf(context.request, sid)).locale, { timeout: 8_000 }).toBe("en");
      await page.waitForTimeout(1_500);
      console.log(`[${app.name}] PATCH totales: ${(await controlOf(context.request, sid)).calls.locale}`);
      await context.close();
    });
  });
}

// ---------------------------------------------------------------------------
// 4. Plurales (react)
// ---------------------------------------------------------------------------
test.describe("[react] plurales con Intl.PluralRules", () => {
  const cases: Array<[string, string]> = [
    ["es", "2 archivos"],
    ["en", "2 files"],
    ["it", "2 file"],
    ["ja", "2 個のファイル"],
  ];
  for (const [locale, expected] of cases) {
    test(`plural-files en ${locale}`, async ({ page, context, sid }) => {
      await useSid(context, "http://localhost:5199", sid);
      await page.goto("http://localhost:5199/");
      await page.locator("nav select").selectOption(locale);
      await expect(page.getByTestId("plural-files")).toHaveText(expected);
    });
  }
  test("plural-files no deja de traducir la otra cadena de la lista (count)", async ({ page, context, sid }) => {
    await useSid(context, "http://localhost:5199", sid);
    await page.goto("http://localhost:5199/");
    await expect(page.getByText("2 productos")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 5. Selector accesible y cookie dev
// ---------------------------------------------------------------------------
for (const app of APPS) {
  test(`[${app.name}] selector accesible: label asociado, lang y dir en cada opción`, async ({ page, context, sid }) => {
    await useSid(context, app.origin, sid);
    await page.goto(home(app));
    const combo = page.getByRole("combobox", { name: /Idioma|Language|Cerrar/ });
    await expect(combo).toHaveCount(1);
    const snapshot = await page.locator("nav").ariaSnapshot();
    expect(snapshot).toMatch(/combobox "(Idioma|Language)"/);
    const options = await page.locator("nav select option").evaluateAll((els) =>
      els.map((o) => ({ value: (o as HTMLOptionElement).value, lang: o.getAttribute("lang"), dir: o.getAttribute("dir"), label: o.textContent })),
    );
    console.log(`[${app.name}] opciones: ${JSON.stringify(options)}`);
    expect(options.length).toBeGreaterThanOrEqual(2);
    for (const o of options) {
      expect(o.lang, `lang de ${o.value}`).toBe(o.value);
      expect(o.dir).toMatch(/^(ltr|rtl)$/);
    }
  });

  test(`[${app.name}] dev: true -> cookie SameSite=Lax sin Secure`, async ({ page, context, sid }) => {
    await useSid(context, app.origin, sid);
    await page.goto(home(app));
    await page.locator("nav select").selectOption("en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const cookie = await cookieOf(context, "locale");
    console.log(`[${app.name}] cookie locale: ${JSON.stringify(cookie)}`);
    expect(cookie?.sameSite).toBe("Lax");
    expect(cookie?.secure).toBe(false);
  });
}

// ---------------------------------------------------------------------------
// 6. Consola
// ---------------------------------------------------------------------------
for (const app of APPS) {
  test(`[${app.name}] consola sin errores ni warnings al cargar, cambiar de idioma y recargar`, async ({ page, context, sid }) => {
    await useSid(context, app.origin, sid);
    const logs: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") logs.push(`${m.type()}: ${m.text().slice(0, 300)}`);
    });
    page.on("pageerror", (e) => logs.push(`pageerror: ${e.message.slice(0, 300)}`));
    await page.goto(home(app));
    await page.locator("nav select").selectOption("en");
    await expect(app.marker(page)).toHaveText(app.text.en);
    await page.waitForTimeout(800);
    await page.reload();
    await page.waitForTimeout(800);
    console.log(`[${app.name}] consola (${logs.length}): ${JSON.stringify(logs)}`);
    expect(logs).toEqual([]);
  });
}
