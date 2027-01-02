import { createServer } from "node:http";
import type { Server } from "node:http";
import { expect, test } from "@playwright/test";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { blockBackend, controlOf, newSid, saveLocaleInBackend, setScenario, useSid } from "./backend";

interface App {
  name: string;
  origin: string;
  kind: "cookie" | "url";
  /** La app lee y guarda el idioma en el backend (nextjs funciona solo con la cookie). */
  backend: boolean;
  marker: (page: Page) => ReturnType<Page["locator"]>;
  es: string;
  en: string;
}
const SRV = { es: "Idioma", en: "Language" };
const APPS: App[] = [
  { name: "react", origin: "http://localhost:5199", kind: "cookie", backend: true, marker: (p) => p.locator('nav button:not([data-testid="pending"])'), es: "Cerrar sesión", en: "Log out" },
  { name: "nextjs", origin: "http://localhost:5198", kind: "cookie", backend: false, marker: (p) => p.getByTestId("server-text"), ...SRV },
  { name: "turbo-web", origin: "http://localhost:5194", kind: "cookie", backend: true, marker: (p) => p.getByTestId("server-text"), ...SRV },
  { name: "nextjs-url", origin: "http://localhost:5196", kind: "url", backend: true, marker: (p) => p.getByTestId("server-text"), ...SRV },
  { name: "turbo-docs", origin: "http://localhost:5193", kind: "url", backend: true, marker: (p) => p.getByTestId("server-text"), ...SRV },
];
const COOKIE = APPS.filter((a) => a.kind === "cookie");
const URLS = APPS.filter((a) => a.kind === "url");

/** Errores y warnings de consola + excepciones de la página (se ignora ruido de red esperado). */
const watch = (page: Page, ignore: RegExp[] = []) => {
  const logs: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
  return () => logs.filter((l) => !ignore.some((r) => r.test(l)));
};
const NETWORK_NOISE = [/Failed to load resource/i, /net::ERR/i, /Failed to fetch/i];

const fresh = async (browser: Browser, app: App, opts: { locale?: string; sid?: string } = {}) => {
  const context = await browser.newContext({ locale: opts.locale ?? "es-ES", baseURL: app.origin });
  const sid = opts.sid ?? newSid();
  await useSid(context, app.origin, sid);
  const page = await context.newPage();
  return { context, page, sid };
};
const lang = (page: Page) => page.evaluate(() => document.documentElement.lang);
const dir = (page: Page) => page.evaluate(() => document.documentElement.dir);
const goTo = (app: App) => (app.kind === "url" ? "/es" : "/");
const select = (page: Page) => page.locator("nav select");

for (const app of APPS) {
  test.describe(`[${app.name}] red`, () => {
    test("slow 3G: la página acaba pintando un idioma válido y lang coincide", async ({ browser }) => {
      // Vite dev sirve cientos de módulos sueltos: con 2 s de latencia no termina de cargar en 80 s; repetir contra el build de react.
      test.fixme(app.name === "react", "react corre con Vite dev (módulos sin empaquetar): no carga con latencia de 2 s");
      const { context, page, sid } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false, latency: 2000, downloadThroughput: (50 * 1024) / 8, uploadThroughput: (50 * 1024) / 8,
      });
      await saveLocaleInBackend(context.request, sid, "en");
      await page.goto(goTo(app), { timeout: 80_000, waitUntil: "domcontentloaded" });
      await expect(select(page)).toBeVisible({ timeout: 60_000 });
      const txt = (await app.marker(page).textContent()) ?? "";
      expect([app.es, app.en]).toContain(txt.trim());
      const l = await lang(page);
      expect(l).toBe(txt.trim() === app.en ? "en" : "es");
      expect(errs()).toEqual([]);
      await context.close();
    });

    test("offline a mitad de carga: no queda pantalla rota y al volver online se recupera", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto(goTo(app));
      await expect(select(page)).toBeVisible();
      await context.setOffline(true);
      await select(page).selectOption("en").catch(() => undefined);
      await page.waitForTimeout(1500);
      // la UI debe seguir viva y con lang coherente con el texto
      const txt = ((await app.marker(page).textContent()) ?? "").trim();
      expect(await lang(page)).toBe(txt === app.en ? "en" : "es");
      await context.setOffline(false);
      await select(page).selectOption("es").catch(() => undefined);
      await select(page).selectOption("en");
      await expect(app.marker(page)).toHaveText(app.en, { timeout: 10_000 });
      expect(errs().filter((e) => /pageerror|hydrat/i.test(e))).toEqual([]);
      await context.close();
    });

    test("el bundle de idioma en falla (abort): el cambio no deja la app en blanco ni lang incoherente", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto(goTo(app));
      await expect(select(page)).toBeVisible();
      // aborta cualquier JS/JSON nuevo (chunks lazy) y peticiones RSC
      await page.route(/(\.js|_rsc=|bundle)/i, (r) => r.abort());
      await select(page).selectOption("en");
      await page.waitForTimeout(3000);
      await expect(select(page)).toBeVisible();
      const txt = ((await app.marker(page).textContent()) ?? "").trim();
      expect([app.es, app.en]).toContain(txt);
      expect(await lang(page)).toBe(txt === app.en ? "en" : "es");
      expect(errs().filter((e) => /pageerror|Unhandled/i.test(e)), "errores no capturados").toEqual([]);
      await context.close();
    });

    test("el bundle de idioma tarda 20 s: la UI no se congela y hay una sola aplicación final", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      await page.goto(goTo(app));
      await expect(select(page)).toBeVisible();
      await page.route(/(\.js|_rsc=)/i, async (r) => {
        await new Promise((res) => setTimeout(res, 20_000));
        await r.continue().catch(() => undefined);
      });
      await select(page).selectOption("en");
      // durante la espera la interfaz sigue respondiendo
      await expect(select(page)).toBeEnabled();
      await expect(app.marker(page)).toHaveText(app.en, { timeout: 60_000 });
      expect(await lang(page)).toBe("en");
      await context.close();
    });

    test("backend caído: la app carga, el idioma cambia igual y queda pendiente de guardar", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await blockBackend(page, app.name === "react");
      const res = await page.goto(goTo(app));
      expect(res?.status()).toBe(200);
      await expect(app.marker(page)).toHaveText(app.es);
      await select(page).selectOption("en");
      await expect(app.marker(page)).toHaveText(app.en);
      expect(await lang(page)).toBe("en");
      if (app.backend) await expect(page.getByTestId("pending")).toBeVisible();
      await page.waitForTimeout(1000);
      expect(errs().filter((e) => /pageerror|Unhandled/i.test(e))).toEqual([]);
      await context.close();
    });
  });

  test.describe(`[${app.name}] usuario`, () => {
    test("5 cambios en ráfaga: gana el último, texto/lang/backend coinciden y tras recargar persiste", async ({ browser }) => {
      const { context, page, sid } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto(goTo(app));
      await expect(select(page)).toBeVisible();
      for (const l of ["en", "es", "en", "es", "en"]) await select(page).selectOption(l);
      await expect(app.marker(page)).toHaveText(app.en);
      expect(await lang(page)).toBe("en");
      await page.waitForLoadState("networkidle");
      if (app.backend) await expect.poll(async () => (await controlOf(context.request, sid)).locale).toBe("en");
      await page.reload();
      await expect(app.marker(page)).toHaveText(app.en);
      expect(await lang(page)).toBe("en");
      expect(errs()).toEqual([]);
      await context.close();
    });

    test("recargar a mitad de un cambio: el estado final es coherente (cookie/URL/backend/texto)", async ({ browser }) => {
      const { context, page, sid } = await fresh(browser, app);
      await page.goto(goTo(app));
      await expect(select(page)).toBeVisible();
      await select(page).selectOption("en");
      await page.reload(); // sin esperar
      await page.waitForLoadState("networkidle");
      const txt = ((await app.marker(page).textContent()) ?? "").trim();
      expect(await lang(page)).toBe(txt === app.en ? "en" : "es");
      const saved = (await controlOf(context.request, sid)).locale;
      const cookie = (await context.cookies()).find((c) => c.name === "locale")?.value;
      // lo que se ve debe ser lo que hay guardado (si algo se guardó)
      const seen = txt === app.en ? "en" : "es";
      if (app.kind === "cookie" && cookie) expect(cookie, "cookie vs texto").toBe(seen);
      if (saved && app.kind === "cookie") expect(saved, "backend vs texto").toBe(seen);
      await context.close();
    });

    test("atrás/adelante (bfcache) conserva idioma y lang coherentes", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto(goTo(app));
      await select(page).selectOption("en");
      await expect(app.marker(page)).toHaveText(app.en);
      await page.goto("about:blank");
      await page.goBack();
      await expect(select(page)).toBeVisible();
      const txt = ((await app.marker(page).textContent()) ?? "").trim();
      expect(await lang(page)).toBe(txt === app.en ? "en" : "es");
      expect(txt, "tras volver debe verse el idioma elegido").toBe(app.en);
      await page.goForward();
      await page.goBack();
      expect(((await app.marker(page).textContent()) ?? "").trim()).toBe(app.en);
      expect(errs()).toEqual([]);
      await context.close();
    });

    test("dos pestañas: cambio en A, B recargada lo ve; cambios cruzados acaban coherentes", async ({ browser }) => {
      const { context, page, sid } = await fresh(browser, app);
      await page.goto(goTo(app));
      const b = await context.newPage();
      await b.goto(goTo(app));
      await Promise.all([select(page).selectOption("en"), select(b).selectOption("en")]);
      await page.waitForLoadState("networkidle");
      await b.waitForLoadState("networkidle");
      await page.reload();
      await b.reload();
      for (const p of [page, b]) {
        await expect(app.marker(p)).toHaveText(app.en);
        expect(await lang(p)).toBe("en");
      }
      await select(page).selectOption("es");
      await page.waitForLoadState("networkidle");
      await b.reload();
      if (app.kind === "cookie") await expect(app.marker(b)).toHaveText(app.es);
      if (app.backend) expect((await controlOf(context.request, sid)).locale).toBe("es");
      await context.close();
    });

    test("hydration: sin warnings de consola al cargar con cookie en en y al cambiar", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      await context.addCookies([{ name: "locale", value: "en", url: app.origin }]);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto(app.kind === "url" ? "/en" : "/");
      await expect(select(page)).toBeVisible();
      await select(page).selectOption("es");
      await expect(app.marker(page)).toHaveText(app.es);
      expect(errs()).toEqual([]);
      await context.close();
    });
  });
}

for (const app of COOKIE) {
  test.describe(`[${app.name}] backend y cookie`, () => {
    for (const [sc, saved] of [["bad-locale", null], ["region", null], ["fail", "en"]] as const) {
      test(`escenario ${sc}: cae al idioma por defecto sin errores no capturados`, async ({ browser }) => {
        test.skip(!app.backend, "la app no tiene backend");
        const { context, page, sid } = await fresh(browser, app);
        const errs = watch(page, NETWORK_NOISE);
        if (saved) await saveLocaleInBackend(context.request, sid, saved);
        await setScenario(context.request, sid, sc);
        await page.goto("/");
        await expect(app.marker(page)).toHaveText(app.es);
        expect(await lang(page)).toBe("es");
        expect(errs().filter((e) => /pageerror|hydrat/i.test(e))).toEqual([]);
        await context.close();
      });
    }

    test("idioma cambiado en otro contexto (misma sesión) y recarga: manda el backend y no se mezcla", async ({ browser }) => {
      const a = await fresh(browser, app);
      await a.page.goto("/");
      const b = await fresh(browser, app, { sid: a.sid });
      await b.page.goto("/");
      await select(b.page).selectOption("en");
      await b.page.waitForLoadState("networkidle");
      await a.page.reload();
      const txt = ((await app.marker(a.page).textContent()) ?? "").trim();
      expect(await lang(a.page)).toBe(txt === app.en ? "en" : "es");
      if (app.backend) expect(txt, "el backend (otro dispositivo) manda sobre la cookie de A").toBe(app.en);
      else expect(txt, "sin backend cada navegador tiene su cookie").toBe(app.es);
      await a.context.close();
      await b.context.close();
    });

    test("cookie locale=xx / vacía / gigante / con región: se ignora y lang es válido", async ({ browser }) => {
      for (const value of ["xx", "", "A".repeat(3000), "en-US", "EN", "%00", "es;en", "<script>alert(1)</script>"]) {
        const { context, page } = await fresh(browser, app);
        const errs = watch(page, NETWORK_NOISE);
        await context.addCookies([{ name: "locale", value, url: app.origin }]).catch(() => undefined);
        const res = await page.goto("/");
        expect(res?.status(), `cookie=${value.slice(0, 20)}`).toBe(200);
        await expect(select(page)).toBeVisible();
        expect(["es", "en"], `lang con cookie=${value.slice(0, 20)}`).toContain(await lang(page));
        expect(errs().filter((e) => /pageerror|hydrat/i.test(e)), `cookie=${value.slice(0, 20)}`).toEqual([]);
        await context.close();
      }
    });

    test("Accept-Language raro / vacío / enorme no rompe la carga ni el lang", async ({ browser }) => {
      const values = ["", "*", "xx", "en;q=abc", "en-US,en;q=0.9,".repeat(200), "ja-JP", "EN", "\u00e9", "es;q=0, en;q=0", "en;q=1.5"];
      for (const v of values) {
        const context = await browser.newContext({ baseURL: app.origin, extraHTTPHeaders: { "accept-language": v } });
        await useSid(context, app.origin, newSid());
        const page = await context.newPage();
        const res = await page.goto("/");
        expect(res?.status(), `AL=${v.slice(0, 20)}`).toBe(200);
        expect(["es", "en", "it", "ja"], `AL=${v.slice(0, 20)}`).toContain(await lang(page));
        await context.close();
      }
    });

    test("sin cookies ni Accept-Language (crawler): idioma por defecto, html lang y SEO", async ({ request }) => {
      const res = await request.get(app.origin + "/", { headers: { "accept-language": "", cookie: `sid=${newSid()}` } });
      expect(res.status()).toBe(200);
      const html = await res.text();
      expect(html).toMatch(/<html[^>]*lang="es"/);
      const hreflangs = [...html.matchAll(/hreflang="([^"]+)"[^>]*href="([^"]+)"/gi)];
      for (const [, , href] of hreflangs) expect(href, "hreflang absoluto").toMatch(/^https?:\/\//);
      test.info().annotations.push({ type: "seo", description: `hreflang en ${app.name}: ${hreflangs.length}` });
    });

    test("dir y lang correctos en ida y vuelta", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      await page.goto("/");
      for (const l of ["en", "es", "en"]) {
        await select(page).selectOption(l);
        await expect(app.marker(page)).toHaveText(l === "en" ? app.en : app.es);
        expect(await lang(page)).toBe(l);
        expect(await dir(page)).toBe("ltr");
      }
      await context.close();
    });
  });
}

test.describe("[react] idiomas extra y RTL/CJK", () => {
  const app = APPS[0];
  test("it y ja: lang correcto, una ráfaga es->ja->it->en->ja deja ja", async ({ browser }) => {
    const { context, page, sid } = await fresh(browser, app);
    const errs = watch(page, NETWORK_NOISE);
    await page.goto("/");
    for (const l of ["ja", "it", "en", "ja"]) await select(page).selectOption(l);
    await expect(app.marker(page)).toHaveText("ログアウト");
    expect(await lang(page)).toBe("ja");
    await page.waitForLoadState("networkidle");
    await expect.poll(async () => (await controlOf(context.request, sid)).locale).toBe("ja");
    await page.reload();
    await expect(app.marker(page)).toHaveText("ログアウト");
    expect(errs()).toEqual([]);
    await context.close();
  });
  test("bundle ja tarda y el usuario cambia a en antes: no se pisa con ja tardío", async ({ browser }) => {
    const { context, page } = await fresh(browser, app);
    await page.goto("/");
    await page.route(/ja\.bundle/, async (r) => {
      await new Promise((res) => setTimeout(res, 4000));
      await r.continue().catch(() => undefined);
    });
    await select(page).selectOption("ja");
    await select(page).selectOption("en");
    await expect(app.marker(page)).toHaveText("Log out");
    await page.waitForTimeout(6000);
    await expect(app.marker(page), "ja tardío pisó a en").toHaveText("Log out");
    expect(await lang(page)).toBe("en");
    await context.close();
  });
  test("bundle ja falla (abort): el select vuelve o queda coherente con el texto", async ({ browser }) => {
    const { context, page } = await fresh(browser, app);
    await page.goto("/");
    await page.route(/ja\.bundle/, (r) => r.abort());
    await select(page).selectOption("ja");
    await page.waitForTimeout(2500);
    const txt = ((await app.marker(page).textContent()) ?? "").trim();
    const sel = await select(page).inputValue();
    expect(await lang(page), "lang vs texto").toBe(txt === "ログアウト" ? "ja" : "es");
    expect(sel, "select vs texto").toBe(txt === "ログアウト" ? "ja" : "es");
    await context.close();
  });
});

for (const app of URLS) {
  test.describe(`[${app.name}] URL`, () => {
    const paths: [string, (s: number) => boolean][] = [
      ["/EN", (s) => s < 500],
      ["/es/", (s) => s < 500],
      ["/es//x", (s) => s < 500],
      ["/es?x=<script>alert(1)</script>", (s) => s < 500],
      ["/%2e%2e/", (s) => s < 500],
      ["/es/%2e%2e/en", (s) => s < 500],
      ["/xx", (s) => s === 307 || s === 404],
      ["/es/about/../../en", (s) => s < 500],
      ["/%E0%A4%A", (s) => s < 500],
      ["/es%2Fabout", (s) => s < 500],
      ["//evil.com", (s) => s < 500],
      ["/\\evil.com", (s) => s < 500],
      ["/en-US", (s) => s < 500],
      ["/es%00", (s) => s < 500],
      ["/" + "a".repeat(5000), (s) => s < 500],
    ];
    for (const [p, ok] of paths) {
      test(`ruta ${p.slice(0, 40)} no da 5xx ni open-redirect`, async ({ request }) => {
        const res = await request.get(app.origin + p, { maxRedirects: 0, failOnStatusCode: false });
        expect(ok(res.status()), `status ${res.status()}`).toBe(true);
        const loc = res.headers()["location"];
        if (loc) {
          const u = new URL(loc, app.origin);
          expect(u.origin, `redirige a otro origen: ${loc}`).toBe(app.origin);
        }
        const body = await res.text();
        expect(body, "reflejo sin escapar").not.toContain("<script>alert(1)</script>");
      });
    }

    test("cookie locale=xx / Accept-Language raro en /: redirige a un idioma válido", async ({ browser }) => {
      for (const [cookie, al] of [["xx", "en"], ["", ""], ["en-US", "xx"], ["EN", "*"], ["A".repeat(3000), "en;q=abc"], ["es", "en-US,en;q=0.9,".repeat(300)]]) {
        const context = await browser.newContext({ baseURL: app.origin, extraHTTPHeaders: { "accept-language": al } });
        await context.addCookies([{ name: "locale", value: cookie, url: app.origin }]).catch(() => undefined);
        const page = await context.newPage();
        const res = await page.goto("/");
        expect(res?.status(), `cookie=${cookie.slice(0, 10)} al=${al.slice(0, 10)}`).toBeLessThan(400);
        expect(page.url()).toMatch(/\/(es|en)(\?|$)/);
        expect(["es", "en"]).toContain(await lang(page));
        await context.close();
      }
    });

    test("crawler sin cookies ni Accept-Language: redirige al idioma por defecto y hay hreflang absolutos", async ({ request }) => {
      const r = await request.get(app.origin + "/", { maxRedirects: 0, headers: { "accept-language": "" } });
      expect([307, 308, 302, 301]).toContain(r.status());
      expect(r.headers()["location"]).toMatch(/\/es\/?$/);
      const res = await request.get(app.origin + "/es", { headers: { "accept-language": "" } });
      const html = await res.text();
      expect(html).toMatch(/<html[^>]*lang="es"/);
      const links = [...html.matchAll(/<link[^>]*rel="alternate"[^>]*>/gi)].map((m) => m[0]);
      const codes = links.map((l) => /hreflang="([^"]+)"/i.exec(l)?.[1]);
      expect(codes).toEqual(expect.arrayContaining(["es", "en", "x-default"]));
      for (const l of links) expect(/href="([^"]+)"/.exec(l)?.[1]).toMatch(/^https?:\/\//);
      expect(html).toMatch(/rel="canonical"[^>]*href="https?:\/\//);
    });

    test("Vary/cache: / redirect depende de cookie y Accept-Language (no cacheable compartido sin Vary)", async ({ request }) => {
      const r = await request.get(app.origin + "/", { maxRedirects: 0, headers: { "accept-language": "en" } });
      const cc = r.headers()["cache-control"] ?? "";
      const vary = r.headers()["vary"] ?? "";
      const cacheable = /s-maxage|public|max-age=[1-9]/.test(cc);
      if (cacheable) expect(vary.toLowerCase(), `cache-control=${cc}`).toMatch(/accept-language|cookie/);
    });

    test("ráfaga de cambios de idioma en la URL: la última gana y la URL/ lang/ texto coinciden", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto("/es?tab=1#top");
      for (const l of ["en", "es", "en", "es", "en"]) await select(page).selectOption(l);
      await expect(page).toHaveURL(`${app.origin}/en?tab=1#top`);
      await expect(app.marker(page)).toHaveText(app.en);
      expect(await lang(page)).toBe("en");
      await page.goBack().catch(() => undefined);
      await page.waitForTimeout(1000);
      if (page.url().startsWith(app.origin)) {
        const u = new URL(page.url()).pathname.split("/")[1];
        expect(await lang(page), "lang tras atrás debe coincidir con la URL").toBe(u);
      }
      expect(errs()).toEqual([]);
      await context.close();
    });

    test("recargar en /en con cookie=es: manda la URL", async ({ browser }) => {
      const { context, page } = await fresh(browser, app);
      await context.addCookies([{ name: "locale", value: "es", url: app.origin }]);
      await page.goto("/en");
      await expect(app.marker(page)).toHaveText(app.en);
      await page.reload();
      await expect(app.marker(page)).toHaveText(app.en);
      await context.close();
    });
  });
}

/* ---------------- sincronía, pendiente y canal entre pestañas ---------------- */
for (const app of APPS) {
  test.describe(`[${app.name}] sincronía hostil`, () => {
    test("cookie locale-pending xx / vacía / gigante / con código: se ignora y no rompe la carga", async ({ browser }) => {
      for (const value of ["xx", "", "A".repeat(3000), "%00", "<script>alert(1)</script>", "EN", "en-US"]) {
        const { context, page } = await fresh(browser, app);
        const errs = watch(page, NETWORK_NOISE);
        await context.addCookies([{ name: "locale-pending", value, url: app.origin }]).catch(() => undefined);
        const res = await page.goto(goTo(app));
        expect(res?.status(), `pending=${value.slice(0, 20)}`).toBe(200);
        await expect(select(page)).toBeVisible();
        expect(["es", "en"], `lang con pending=${value.slice(0, 20)}`).toContain(await lang(page));
        expect(errs().filter((e) => /pageerror|hydrat/i.test(e)), `pending=${value.slice(0, 20)}`).toEqual([]);
        await context.close();
      }
    });

    test("mensajes hostiles por el BroadcastChannel no rompen ni cambian el idioma", async ({ browser }) => {
      test.skip(app.kind !== "cookie", "con el idioma en la URL no hay canal entre pestañas");
      const { context, page } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto("/");
      await expect(select(page)).toBeVisible();
      await page.evaluate(() => {
        const channel = new BroadcastChannel("i18n:locale-locale");
        const datas = ["xx", "", "<script>alert(1)</script>", 42, null, { locale: "en" }, ["en"], "A".repeat(10_000), "__proto__"];
        for (const data of datas) channel.postMessage(data);
        for (const data of datas) channel.postMessage({ kind: "message", id: "hostil", from: "otra", data });
        channel.close();
      });
      await page.waitForTimeout(1_500);
      await expect(app.marker(page)).toHaveText(app.es);
      expect(await lang(page)).toBe("es");
      expect(errs().filter((e) => /pageerror|Unhandled/i.test(e))).toEqual([]);
      await context.close();
    });

    test("una ráfaga de visibilitychange y online no dispara ráfagas de peticiones ni errores", async ({ browser }) => {
      test.skip(!app.backend || app.kind !== "cookie", "solo cookie con backend");
      const { context, page, sid } = await fresh(browser, app);
      const errs = watch(page, NETWORK_NOISE);
      await page.goto("/");
      await expect(select(page)).toBeVisible();
      const before = (await controlOf(context.request, sid)).calls.me;
      await page.evaluate(() => {
        for (let i = 0; i < 100; i += 1) {
          document.dispatchEvent(new Event("visibilitychange"));
          window.dispatchEvent(new Event("online"));
        }
      });
      await page.waitForTimeout(1_500);
      const after = (await controlOf(context.request, sid)).calls.me;
      expect(after - before, "consultas al backend por la ráfaga").toBe(0);
      expect(errs().filter((e) => /pageerror|Unhandled/i.test(e))).toEqual([]);
      await context.close();
    });

    test("backend con respuestas de idioma raras (xx, pt-BR) y luego sano: no hay ráfaga de reintentos", async ({ browser }) => {
      test.skip(!app.backend || app.kind !== "cookie", "solo cookie con backend");
      const { context, page, sid } = await fresh(browser, app);
      await setScenario(context.request, sid, "fail");
      await page.goto("/");
      await page.waitForTimeout(6_000);
      const calls = (await controlOf(context.request, sid)).calls.me;
      expect(calls, "1 carga + 2 reintentos de cliente (+1 del servidor en Next)").toBeLessThanOrEqual(4);
      await context.close();
    });
  });
}

/* ---------------- iframe desde otro origen ---------------- */
const CROSS_SITE_LAX = ["nextjs", "nextjs-url", "turbo-docs"];
test.describe("iframe cross-origin", () => {
  let server: Server;
  const PORT = 5290;
  test.beforeAll(async () => {
    server = createServer((req, res) => {
      const u = new URL(req.url ?? "/", "http://x");
      const src = u.searchParams.get("src") ?? "";
      res.setHeader("content-type", "text/html");
      res.end(`<!doctype html><html lang="fr"><body><iframe id="f" src="${src}" style="width:900px;height:600px"></iframe></body></html>`);
    });
    await new Promise<void>((r) => server.listen(PORT, "127.0.0.1", r));
  });
  test.afterAll(async () => {
    await new Promise<void>((r) => server.close(() => r()));
  });

  for (const host of ["127.0.0.1", "localhost"]) {
    for (const app of APPS) {
      test(`[${app.name}] embebida desde ${host}:${PORT} (${host === "localhost" ? "same-site" : "cross-site"})`, async ({ browser }) => {
        const context: BrowserContext = await browser.newContext({ locale: "es-ES" });
        const page = await context.newPage();
        const errs = watch(page, NETWORK_NOISE);
        const frameErrs: string[] = [];
        page.on("console", (m) => frameErrs.push(`${m.type()}: ${m.text()}`));
        const lax = host === "127.0.0.1" && CROSS_SITE_LAX.includes(app.name);
        const sidBefore = newSid();
        await context.addCookies([{ name: "sid", value: sidBefore, url: app.origin, sameSite: "None", secure: true }]);
        const start = app.kind === "url" ? app.origin + "/es" : app.origin + "/";
        await page.goto(`http://${host}:${PORT}/?src=${encodeURIComponent(start)}`);
        const fl = page.frameLocator("#f");
        const sel = fl.locator("nav select");
        await expect(sel).toBeVisible({ timeout: 15_000 });
        await sel.selectOption("en");
        const marker = app.marker(page).constructor === Object ? null : null;
        void marker;
        const inner = page.frames().find((f) => f.url().startsWith(app.origin))!;
        await expect.poll(async () => inner.evaluate(() => document.documentElement.lang), { timeout: 10_000 }).toBe(app.backend === false && lax ? "es" : "en");
        await inner.waitForLoadState("networkidle");
        await page.waitForTimeout(500);
        const outerLang = await page.evaluate(() => document.documentElement.lang);
        expect(outerLang, "html lang del host no debe cambiar").toBe("fr");
        // apps con URL: recargar el host reinicia el src; se navega el iframe a "/" para comprobar el recuerdo (cookie locale)
        if (app.kind === "url") await inner.goto(app.origin + "/");
        else await page.reload();
        const inner2 = page.frames().find((f) => f.url().startsWith(app.origin))!;
        await expect(fl.locator("nav select")).toBeVisible({ timeout: 15_000 });
        const persisted = await inner2.evaluate(() => document.documentElement.lang);
        const cookies = await context.cookies(app.origin);
        test.info().annotations.push({
          type: "iframe",
          description: `persistido=${persisted} cookies=${cookies.map((c) => `${c.name}=${c.value}/${c.sameSite}`).join(",")} consola=${frameErrs.filter((l) => /cookie|samesite|partition/i.test(l)).join("|")}`,
        });
        const expected = lax ? "es" : "en";
        expect(persisted, `tras recargar dentro del iframe desde ${host}`).toBe(expected);
        expect(errs().filter((e) => /pageerror|hydrat/i.test(e))).toEqual([]);
        await context.close();
      });
    }
  }
});
