import { expect, test } from "@playwright/test";

const ORIGIN = "http://localhost:5196";

test.describe("i18n con el idioma en la URL (Next)", () => {
  test.describe("navegador en inglés", () => {
    test.use({ locale: "en-US" });

    test("[url] / redirige por Accept-Language y conserva la query", async ({ page }) => {
      await page.goto("/?ref=1");
      await expect(page).toHaveURL(`${ORIGIN}/en?ref=1`);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome");
    });

    test("[url] /en/about tiene lang, dir y los hreflang de cada idioma", async ({ page }) => {
      await page.goto("/en/about");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/en/about`);
      await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/es/about`
      );
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/en/about`
      );
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/es/about`
      );
    });

    test("[url] el Link de la librería conserva el idioma", async ({ page }) => {
      await page.goto("/en");
      await page.getByRole("link", { name: "About" }).click();
      await expect(page).toHaveURL(`${ORIGIN}/en/about`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("About");
    });
  });

  test.describe("navegador en español", () => {
    test.use({ locale: "es-ES" });

    test("[url] la cookie recuerda el último idioma visitado", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(`${ORIGIN}/es`);
      await page.goto("/en/about");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === "locale")?.value).toBe("en");
      await page.goto("/about");
      await expect(page).toHaveURL(`${ORIGIN}/en/about`);
    });

    test("[url] cambiar de idioma cambia la URL y conserva ruta, query y hash", async ({ page }) => {
      await page.goto("/es/about?tab=1#top");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Acerca de");
      await page.getByLabel("language").selectOption("en");
      await expect(page).toHaveURL(`${ORIGIN}/en/about?tab=1#top`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("About");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByTestId("server-text")).toHaveText("Language");
    });

    test("[url] las páginas de cada idioma se sirven estáticas", async ({ request }) => {
      for (const path of ["/es", "/en", "/es/about", "/en/about"]) {
        const response = await request.get(`${ORIGIN}${path}`);
        expect(response.status()).toBe(200);
        expect(response.headers()["cache-control"]).toContain("s-maxage=31536000");
      }
    });

    test("[url] un idioma inválido es 404", async ({ page }) => {
      const response = await page.goto("/xx");
      expect(response?.status()).toBe(404);
      expect(page.url().startsWith(ORIGIN)).toBe(true);
    });

    test("[url] //host no redirige fuera del sitio", async ({ page }) => {
      await page.goto("/es//evil.com");
      expect(new URL(page.url()).origin).toBe(ORIGIN);
      await page.goto(`${ORIGIN}//evil.com`);
      expect(new URL(page.url()).origin).toBe(ORIGIN);
    });
  });
});
