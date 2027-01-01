import { expect, test } from "@playwright/test";

const open = (page: import("@playwright/test").Page, scenario: string) =>
  page.goto(`/?scenario=${scenario}`);

test("ok: carga la lista", async ({ page }) => {
  await open(page, "ok");
  await expect(page.getByText("Planta Norte")).toBeVisible();
});

test('empty: muestra "Sin plantas"', async ({ page }) => {
  await open(page, "empty");
  await expect(page.getByText("Sin plantas")).toBeVisible();
});

test("flaky: reintenta y termina con datos", async ({ page }) => {
  await open(page, "flaky");
  await expect(page.getByText(/Reintentando \(1 de 5\)/)).toBeVisible();
  await expect(page.getByText("Planta Norte")).toBeVisible();
});

test("503: agota los 5 reintentos y muestra el error", async ({ page }) => {
  await open(page, "503");
  await expect(page.getByText(/Reintentando \(5 de 5\)/)).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByRole("button", { name: /Reintentar(?! catálogo)/ })).toBeVisible({
    timeout: 25_000,
  });
});

for (const status of ["500", "404", "401"]) {
  test(`${status}: error al instante, sin reintentos`, async ({ page }) => {
    await open(page, status);
    await expect(page.getByRole("button", { name: /Reintentar(?! catálogo)/ })).toBeVisible({
      timeout: 3_000,
    });
    await expect(page.getByText(/Reintentando \(/)).toHaveCount(0);
  });
}

test("el botón Reintentar vuelve a pedir los datos", async ({ page }) => {
  await open(page, "500");
  await page.getByRole("button", { name: /Reintentar(?! catálogo)/ }).waitFor();
  await page.evaluate(() => history.replaceState(null, "", "/?scenario=ok"));
  await page.getByRole("button", { name: /Reintentar(?! catálogo)/ }).click();
  await expect(page.getByText("Planta Norte")).toBeVisible();
});
