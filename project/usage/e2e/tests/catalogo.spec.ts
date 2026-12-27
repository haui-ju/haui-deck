import { expect, test } from "@playwright/test";

const API = "http://localhost:5197";

test("el spec de NestJS es OpenAPI 3 y Scalar responde", async ({ request }) => {
  const spec = await (await request.get(`${API}/openapi.json`)).json();
  expect(spec.openapi).toMatch(/^3\./);
  expect(Object.keys(spec.paths)).toContain("/v1/products/{id}");
  expect((await request.get(`${API}/docs`)).status()).toBe(200);
});

test("el core generado lista los productos de NestJS", async ({ page }) => {
  await page.goto("/");
  const catalog = page.getByRole("region", { name: "catalogo" });
  await expect(catalog.getByText("Teclado mecánico", { exact: true })).toBeVisible();
  await expect(catalog.getByText("ACTIVE", { exact: true })).toHaveCount(0);
  await expect(catalog.getByText("active", { exact: true }).first()).toBeVisible();
});

test("crear y eliminar: el core invalida la lista y recarga", async ({ page, request }) => {
  const { items } = await (await request.get(`${API}/v1/products?pageSize=100`)).json();
  for (const item of items.filter((p: { name: string }) => p.name === "Producto nuevo")) await request.delete(`${API}/v1/products/${item.id}`);
  await page.goto("/");
  const catalog = page.getByRole("region", { name: "catalogo" });
  await expect(catalog.getByText("Producto nuevo", { exact: true })).toHaveCount(0);
  await catalog.getByRole("button", { name: "Crear producto" }).click();
  await expect(catalog.getByText("Producto nuevo", { exact: true })).toBeVisible();
  await catalog.getByRole("button", { name: "Eliminar Producto nuevo" }).click();
  await expect(catalog.getByText("Producto nuevo", { exact: true })).toHaveCount(0);
});

test("404 del detalle: NestJS responde con el mensaje del backend", async ({ request }) => {
  const response = await request.get(`${API}/v1/products/no-existe`);
  expect(response.status()).toBe(404);
  expect((await response.json()).message).toBe("Producto no encontrado");
});
