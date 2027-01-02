import { chromium, expect, test } from "@playwright/test";
import type { Browser, CDPSession, Page } from "@playwright/test";
import { blockBackend, controlOf, newSid, saveLocaleInBackend, setScenario, useSid } from "./backend";

/**
 * i18n con red lenta (CDP Network.emulateNetworkConditions): mide que la librería nunca bloquee el pintado.
 * Requiere: react en build servido en 5291 (`vite preview`), nextjs-url 5196, turbo web 5194 y docs 5193 (builds).
 * Imprime líneas `SLOW {...}` con las métricas.
 */

interface Profile {
  name: string;
  latency: number;
  down: number; // bytes/s
  up: number;
}
const PROFILES: Profile[] = [
  { name: "fast3g", latency: 560, down: 200_000, up: 93_750 },
  { name: "slow3g", latency: 2_000, down: 50_000, up: 50_000 },
  { name: "extreme", latency: 5_000, down: 50_000, up: 50_000 },
];

interface App {
  name: string;
  kind: "cookie" | "url";
  direct: boolean;
  origin: string;
  start: string;
  selector: string;
  es: string;
  en: string;
}
const APPS: App[] = [
  { name: "react(build)", kind: "cookie", direct: true, origin: "http://localhost:5291", start: "/", selector: 'nav button:not([data-testid="pending"])', es: "Cerrar sesión", en: "Log out" },
  { name: "nextjs-url", kind: "url", direct: false, origin: "http://localhost:5196", start: "/es", selector: '[data-testid="server-text"]', es: "Idioma", en: "Language" },
  { name: "turbo-web", kind: "cookie", direct: false, origin: "http://localhost:5194", start: "/", selector: '[data-testid="server-text"]', es: "Idioma", en: "Language" },
  { name: "turbo-docs", kind: "url", direct: false, origin: "http://localhost:5193", start: "/es", selector: '[data-testid="server-text"]', es: "Idioma", en: "Language" },
];

const INIT = (selector: string) => `
(() => {
  window.__tl = [];
  const sel = ${JSON.stringify(selector)};
  const raw = /\\b(?:nav|header|list|about|home|title|description)\\.[a-zA-Z]+(?:\\.[a-zA-Z]+)?\\b/;
  const snap = () => {
    const el = document.querySelector(sel);
    const txt = el ? el.textContent : null;
    const lang = document.documentElement.getAttribute('lang');
    const body = document.body ? document.body.innerText : '';
    const rawKey = (body.match(raw) || [null])[0];
    const last = window.__tl[window.__tl.length - 1];
    if (!last || last.txt !== txt || last.lang !== lang || last.rawKey !== rawKey) window.__tl.push({ t: Math.round(performance.now()), txt, lang, rawKey });
  };
  new MutationObserver(snap).observe(document, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('DOMContentLoaded', snap);
  window.addEventListener('load', snap);
})();`;

interface Tl {
  t: number;
  txt: string | null;
  lang: string | null;
  rawKey: string | null;
}

const launch = (app: App): Promise<Browser> =>
  chromium.launch({ headless: true, args: app.direct ? ["--disable-web-security"] : [] });

const throttle = async (page: Page, profile: Profile): Promise<CDPSession> => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: profile.latency,
    downloadThroughput: profile.down,
    uploadThroughput: profile.up,
  });
  return cdp;
};

const timeline = (page: Page): Promise<Tl[]> => page.evaluate(() => (window as unknown as { __tl: Tl[] }).__tl);

const loadMetrics = (page: Page) =>
  page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
    const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const scripts = res.filter((r) => r.initiatorType === "script" || r.name.endsWith(".js") || r.name.includes("/_next/static/chunks/"));
    const me = res.find((r) => r.name.includes("/v1/me") && !r.name.includes("locale"));
    return {
      ttfb: nav ? Math.round(nav.responseStart) : null,
      htmlEnd: nav ? Math.round(nav.responseEnd) : null,
      htmlBytes: nav ? nav.encodedBodySize : null,
      fcp: fcp ? Math.round(fcp) : null,
      scriptsEnd: scripts.length ? Math.round(Math.max(...scripts.map((s) => s.responseEnd))) : null,
      jsBytes: scripts.reduce((n, s) => n + s.encodedBodySize, 0),
      bundles: scripts.filter((s) => /bundle/.test(s.name)).map((s) => `${s.name.split("/").pop()}:${s.encodedBodySize}`),
      me: me ? { start: Math.round(me.startTime), end: Math.round(me.responseEnd) } : null,
    };
  });

const firstWith = (tl: Tl[], text: string): number | null => tl.find((e) => e.txt === text)?.t ?? null;
const emit = (data: Record<string, unknown>) => console.log(`SLOW ${JSON.stringify(data)}`);

for (const app of APPS) {
  for (const profile of PROFILES) {
    const tag = `${app.name} @ ${profile.name}`;

    test(`${tag}: carga en frío, cambio de idioma y guardado`, async () => {
      test.setTimeout(profile.name === "extreme" ? 400_000 : 200_000);
      const browser = await launch(app);
      const context = await browser.newContext({ locale: "es-ES" });
      const sid = newSid();
      await useSid(context, app.origin, sid);
      const page = await context.newPage();
      await page.addInitScript(INIT(app.selector));
      await throttle(page, profile);
      const reqs: { t: number; url: string; method: string }[] = [];
      let t0 = Date.now();
      page.on("request", (r) => reqs.push({ t: Date.now() - t0, url: r.url(), method: r.method() }));
      const consoleBad: string[] = [];
      page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && consoleBad.push(m.text().slice(0, 160)));

      // --- carga en frío (sin idioma guardado)
      t0 = Date.now();
      await page.goto(app.origin + app.start, { waitUntil: "commit", timeout: 120_000 });
      await expect(page.locator(app.selector)).toHaveText(app.es, { timeout: 150_000 });
      const wall = Date.now() - t0;
      await page.waitForLoadState("load", { timeout: 150_000 }).catch(() => undefined);
      await page.waitForTimeout(profile.latency * 2 + 1_500);
      const tl = await timeline(page);
      const m = await loadMetrics(page);
      const firstText = firstWith(tl, app.es);
      const rawSeen = tl.filter((e) => e.rawKey).map((e) => e.rawKey);
      const emptyFirst = tl.filter((e) => e.txt === "" || e.txt === null).length;
      emit({
        app: app.name, profile: profile.name, case: "cold", firstTextMs: firstText, wallMs: wall, ...m,
        i18nWaitAfterScripts: m.scriptsEnd != null && firstText != null ? firstText - m.scriptsEnd : null,
        states: tl.map((e) => `${e.t}:${e.lang ?? "-"}:${e.txt ?? "∅"}${e.rawKey ? "!" + e.rawKey : ""}`).slice(0, 12),
        rawKeys: rawSeen, console: consoleBad.slice(0, 4),
      });

      // --- cambio de idioma
      const before = reqs.length;
      const clickAt = Date.now();
      await page.locator("nav select").selectOption("en");
      const tlBefore = (await timeline(page)).length;
      if (app.kind === "url") await expect(page).toHaveURL(new RegExp(`/en`), { timeout: 150_000 });
      await expect(page.locator(app.selector)).toHaveText(app.en, { timeout: 150_000 });
      const uiMs = Date.now() - clickAt;
      let saveMs: number | null = null;
      while (Date.now() - clickAt < 150_000) {
        if ((await controlOf(context.request, sid)).locale === "en") {
          saveMs = Date.now() - clickAt;
          break;
        }
        await page.waitForTimeout(200);
      }
      await page.waitForTimeout(profile.latency * 2 + 1_000);
      const after = reqs.slice(before);
      const tlAfter = (await timeline(page)).slice(tlBefore);
      const control = await controlOf(context.request, sid);
      emit({
        app: app.name, profile: profile.name, case: "change", uiMs, saveMs, patchCalls: control.calls.locale,
        requests: after.length,
        bundleRequests: after.filter((r) => /bundle/.test(r.url)).length,
        rsc: after.filter((r) => /_rsc|next-action/.test(r.url) || r.method === "POST").length,
        list: after.map((r) => `${r.method} ${r.url.replace(app.origin, "").slice(0, 70)}`).slice(0, 10),
        states: tlAfter.map((e) => `${e.t}:${e.lang ?? "-"}:${e.txt ?? "∅"}${e.rawKey ? "!" + e.rawKey : ""}`).slice(0, 10),
      });

      // --- estado final sano
      const bodyText = await page.locator("body").innerText();
      const spinner = await page.locator('[role="progressbar"], [aria-busy="true"]').count();
      expect(bodyText.length).toBeGreaterThan(0);
      emit({ app: app.name, profile: profile.name, case: "final", spinner, htmlLang: await page.locator("html").getAttribute("lang") });
      await browser.close();
    });

    if (app.kind === "cookie") {
      test(`${tag}: backend guardado (en) con backend lento 4 s`, async () => {
        test.setTimeout(profile.name === "extreme" ? 400_000 : 200_000);
        const browser = await launch(app);
        const context = await browser.newContext({ locale: "es-ES" });
        const sid = newSid();
        await useSid(context, app.origin, sid);
        await saveLocaleInBackend(context.request, sid, "en");
        await setScenario(context.request, sid, "slow", 4_000);
        const page = await context.newPage();
        await page.addInitScript(INIT(app.selector));
        await throttle(page, profile);
        const t0 = Date.now();
        await page.goto(app.origin + app.start, { waitUntil: "commit", timeout: 120_000 });
        await expect(page.locator(app.selector)).toHaveText(app.es, { timeout: 150_000 });
        const wallEs = Date.now() - t0;
        await expect(page.locator(app.selector)).toHaveText(app.en, { timeout: 200_000 });
        const wallEn = Date.now() - t0;
        const tl = await timeline(page);
        const m = await loadMetrics(page);
        emit({
          app: app.name, profile: profile.name, case: "backend-applied(slow 4s)", wallEsMs: wallEs, wallEnMs: wallEn,
          firstEs: firstWith(tl, app.es), firstEn: firstWith(tl, app.en), ttfb: m.ttfb, scriptsEnd: m.scriptsEnd, me: m.me,
          states: tl.map((e) => `${e.t}:${e.lang ?? "-"}:${e.txt ?? "∅"}${e.rawKey ? "!" + e.rawKey : ""}`).slice(0, 12),
        });
        await browser.close();
      });

      test(`${tag}: guardado pendiente con el backend caído`, async () => {
        test.setTimeout(profile.name === "extreme" ? 400_000 : 200_000);
        const browser = await launch(app);
        const context = await browser.newContext({ locale: "es-ES" });
        const sid = newSid();
        await useSid(context, app.origin, sid);
        const page = await context.newPage();
        await page.addInitScript(INIT(app.selector));
        await throttle(page, profile);
        await page.goto(app.origin + app.start, { waitUntil: "commit", timeout: 120_000 });
        await expect(page.locator(app.selector)).toHaveText(app.es, { timeout: 150_000 });
        await page.waitForLoadState("load", { timeout: 150_000 }).catch(() => undefined);
        await page.waitForTimeout(profile.latency * 2 + 1_500);
        const unblock = await blockBackend(page, app.direct);
        const clickAt = Date.now();
        await page.locator("nav select").selectOption("en");
        await expect(page.locator(app.selector)).toHaveText(app.en, { timeout: 150_000 });
        const uiMs = Date.now() - clickAt;
        await expect(page.getByTestId("pending")).toBeVisible({ timeout: 150_000 });
        const pendingMs = Date.now() - clickAt;
        await unblock();
        await page.getByTestId("pending").click();
        await expect.poll(async () => (await controlOf(context.request, sid)).locale, { timeout: 150_000 }).toBe("en");
        emit({ app: app.name, profile: profile.name, case: "pending", uiMs, pendingVisibleMs: pendingMs, savedAfterRetryMs: Date.now() - clickAt });
        await browser.close();
      });
    }
  }
}

test.afterAll(() => undefined);
void newSid;
