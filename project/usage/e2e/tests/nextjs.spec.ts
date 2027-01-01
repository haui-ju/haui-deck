import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

interface State {
  scenario: string;
  hits: { GET: number; POST: number };
  aborted: number;
  last: { authorization: string | null; requestId: string | null };
}

const setBackend = async (
  request: APIRequestContext,
  scenario: string,
  extra = "",
) => {
  const res = await request.get(`/api/control?scenario=${scenario}${extra}`);
  expect(res.ok()).toBe(true);
};

const stateOf = async (request: APIRequestContext): Promise<State> =>
  (await request.get("/api/control")).json();

const retryButton = (page: Page) =>
  page.getByRole("button", { name: /Reintentar/ });

test.describe("el backend de pruebas (API de Next)", () => {
  test("ok: dos plantas y POST 201", async ({ request }) => {
    await setBackend(request, "ok");
    const list = await request.get("/api/config/v2/company/1/plants");
    expect(list.status()).toBe(200);
    expect((await list.json()).data).toHaveLength(2);
    const created = await request.post(
      "/api/config/v2/company/1/plants/metricts",
      { data: { nombre: "x" } },
    );
    expect(created.status()).toBe(201);
  });

  test("empty: arreglo vacío", async ({ request }) => {
    await setBackend(request, "empty");
    expect(
      (await (await request.get("/api/config/v2/company/1/plants")).json())
        .data,
    ).toEqual([]);
  });

  for (const status of [400, 403, 404, 409, 422, 500, 502, 503, 504]) {
    test(`${status}: devuelve ese estado con cuerpo de error`, async ({
      request,
    }) => {
      await setBackend(request, String(status));
      const res = await request.get("/api/config/v2/company/1/plants");
      expect(res.status()).toBe(status);
      expect((await res.json()).code).toBe(`E${status}`);
    });
  }

  test("429 manda Retry-After; 429-long manda 60", async ({ request }) => {
    await setBackend(request, "429", "&retryAfter=2");
    expect(
      (await request.get("/api/config/v2/company/1/plants")).headers()[
        "retry-after"
      ],
    ).toBe("2");
    await setBackend(request, "429-long");
    expect(
      (await request.get("/api/config/v2/company/1/plants")).headers()[
        "retry-after"
      ],
    ).toBe("60");
  });

  test("slow tarda más de 1.4 s", async ({ request }) => {
    await setBackend(request, "slow");
    const t0 = Date.now();
    await request.get("/api/config/v2/company/1/plants");
    expect(Date.now() - t0).toBeGreaterThan(1_400);
  });

  test("badjson responde HTML", async ({ request }) => {
    await setBackend(request, "badjson");
    expect(
      (await request.get("/api/config/v2/company/1/plants")).headers()[
        "content-type"
      ],
    ).toContain("text/html");
  });
});

test.describe("servidor: precarga y fallos", () => {
  test("ok: el HTML trae las plantas y el cliente no vuelve a pedirlas", async ({
    page,
    request,
  }) => {
    await setBackend(request, "ok");
    const res = await page.goto("/plants");
    expect(await res!.text()).toContain("Planta Norte");
    await expect(page.getByText("Planta Norte")).toBeVisible();
    await page.waitForTimeout(1_500);
    expect((await stateOf(request)).hits.GET).toBe(1);
  });

  test("ok: la petición lleva Bearer y x-request-id", async ({
    page,
    request,
  }) => {
    await setBackend(request, "ok");
    await page.goto("/plants");
    const { last } = await stateOf(request);
    expect(last.authorization).toBe("Bearer demo-token");
    expect(last.requestId).toBeTruthy();
  });

  test('empty: el HTML trae "Sin plantas"', async ({ request }) => {
    await setBackend(request, "empty");
    expect(await (await request.get("/plants")).text()).toContain(
      "Sin plantas",
    );
  });

  test("slow: el servidor espera al backend y entrega los datos", async ({
    request,
  }) => {
    await setBackend(request, "slow");
    const t0 = Date.now();
    const html = await (await request.get("/plants")).text();
    expect(Date.now() - t0).toBeGreaterThan(1_400);
    expect(html).toContain("Planta Norte");
  });

  for (const scenario of [
    "500",
    "503",
    "502",
    "504",
    "429",
    "expired",
  ]) {
    test(`${scenario}: el servidor no reintenta (1 sola petición) y responde con "Cargando…"`, async ({
      request,
    }) => {
      await setBackend(request, scenario);
      const t0 = Date.now();
      const res = await request.get("/plants");
      expect(res.status()).toBe(200);
      expect(Date.now() - t0).toBeLessThan(5_000);
      expect(await res.text()).toContain("Cargando");
      expect((await stateOf(request)).hits.GET).toBe(1);
    });
  }

  test('hang: el servidor corta a los 3 s (timeout) y responde con "Cargando…"', async ({
    request,
  }) => {
    await setBackend(request, "hang");
    const t0 = Date.now();
    const res = await request.get("/plants");
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeGreaterThan(2_800);
    expect(elapsed).toBeLessThan(6_000);
    expect(await res.text()).toContain("Cargando");
  });
});

test.describe("cliente: errores sin reintento", () => {
  for (const status of ["400", "403", "404", "409", "422", "500", "badjson"]) {
    test(`${status}: botón de reintento y solo 2 peticiones (servidor + cliente)`, async ({
      page,
      request,
    }) => {
      await setBackend(request, status);
      await page.goto("/plants");
      await expect(retryButton(page)).toBeVisible();
      await expect(page.getByText(/Reintentando/)).toHaveCount(0);
      expect((await stateOf(request)).hits.GET).toBe(2);
    });
  }

  test("429-long (Retry-After 60 s): no se reintenta", async ({
    page,
    request,
  }) => {
    await setBackend(request, "429-long");
    await page.goto("/plants");
    await expect(retryButton(page)).toBeVisible({ timeout: 5_000 });
    expect((await stateOf(request)).hits.GET).toBe(2);
  });

  test('"Reintentar" vuelve a pedir y se recupera cuando el backend vuelve', async ({
    page,
    request,
  }) => {
    await setBackend(request, "500");
    await page.goto("/plants");
    await expect(retryButton(page)).toBeVisible();
    // servidor + cliente ya pidieron: esperar a que el conteo se estabilice antes de cambiar el escenario
    await expect
      .poll(async () => {
        const a = (await stateOf(request)).hits.GET;
        await page.waitForTimeout(400);
        return a === (await stateOf(request)).hits.GET;
      })
      .toBe(true);
    const before = (await stateOf(request)).hits.GET;
    await retryButton(page).click();
    await expect.poll(async () => (await stateOf(request)).hits.GET).toBeGreaterThan(before);
    await expect(retryButton(page)).toBeVisible();
    await setBackend(request, "ok");
    await retryButton(page).click();
    await expect(page.getByText("Planta Norte")).toBeVisible();
  });
});

test.describe("cliente: reintentos", () => {
  test.setTimeout(100_000);

  for (const status of ["503", "502", "504"]) {
    test(`${status}: 1 intento + 5 reintentos y luego error (7 peticiones con la del servidor)`, async ({
      page,
      request,
    }) => {
      await setBackend(request, status);
      await page.goto("/plants");
      await expect(page.getByText(/Reintentando \(5 de 5\)/)).toBeVisible({
        timeout: 30_000,
      });
      await expect(retryButton(page)).toBeVisible({ timeout: 30_000 });
      expect((await stateOf(request)).hits.GET).toBe(7);
    });
  }

  test("429 con Retry-After: 1 espera lo que pide el backend (≈5 s en 5 reintentos)", async ({
    page,
    request,
  }) => {
    await setBackend(request, "429", "&retryAfter=1");
    const t0 = Date.now();
    await page.goto("/plants");
    await expect(retryButton(page)).toBeVisible({ timeout: 30_000 });
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeGreaterThan(5_000);
    expect(elapsed).toBeLessThan(9_000);
    expect((await stateOf(request)).hits.GET).toBe(7);
  });

  test('flaky: muestra "Reintentando" y termina con datos', async ({
    page,
    request,
  }) => {
    await setBackend(request, "flaky");
    await page.goto("/plants");
    await expect(page.getByText(/Reintentando \(1 de 5\)/)).toBeVisible();
    await expect(page.getByText("Planta Norte")).toBeVisible();
  });

  test("hang: el cliente corta cada intento a los 3 s, reintenta y termina en error", async ({
    page,
    request,
  }) => {
    test.setTimeout(150_000);
    await setBackend(request, "hang");
    await page.goto("/plants");
    await expect(page.getByText(/Reintentando/).first()).toBeVisible({
      timeout: 30_000,
    });
    await expect(retryButton(page)).toBeVisible({ timeout: 90_000 });
    expect((await stateOf(request)).hits.GET).toBe(7);
  });

  test("error de red en el navegador: 6 intentos abortados y luego error", async ({
    page,
    request,
  }) => {
    await setBackend(request, "500");
    let aborted = 0;
    await page.route("**/api/config/**", (route) => {
      aborted += 1;
      return route.abort();
    });
    await page.goto("/plants");
    await expect(retryButton(page)).toBeVisible({ timeout: 40_000 });
    expect(aborted).toBe(6);
  });

  test("salir de la página cancela la petición en curso", async ({
    page,
    request,
  }) => {
    await setBackend(request, "hang");
    await page.goto("/plants");
    // servidor (precarga, se corta a 1 s) + cliente: esperar ambas peticiones antes de salir
    await expect
      .poll(async () => {
        const s = await stateOf(request);
        return s.hits.GET >= 2 && s.aborted >= 1;
      })
      .toBe(true);
    const before = (await stateOf(request)).aborted;
    await page.goto("/");
    await expect
      .poll(async () => (await stateOf(request)).aborted, { timeout: 8_000 })
      .toBeGreaterThan(before);
  });
});

test.describe("sesión", () => {
  test.setTimeout(60_000);

  test("401: renueva el token y repite la petición con el nuevo", async ({
    page,
    request,
  }) => {
    await setBackend(request, "auth");
    await page.goto("/plants");
    await expect(page.getByText("Planta Norte")).toBeVisible({
      timeout: 15_000,
    });
    expect((await stateOf(request)).last.authorization).toBe("Bearer renewed");
    expect(
      await page.evaluate(
        () => (globalThis as { sessionLost?: boolean }).sessionLost,
      ),
    ).toBeUndefined();
  });

  test("401 siempre: pierde la sesión, no reintenta y muestra el error", async ({
    page,
    request,
  }) => {
    await setBackend(request, "expired");
    await page.goto("/plants");
    await expect(retryButton(page)).toBeVisible({ timeout: 10_000 });
    expect(
      await page.evaluate(
        () => (globalThis as { sessionLost?: boolean }).sessionLost,
      ),
    ).toBe(true);
    expect((await stateOf(request)).hits.GET).toBe(3);
  });
});

test.describe("mutación", () => {
  const create = (page: Page) =>
    page.getByRole("button", { name: "Crear métrica" });

  test("un doble clic envía una sola petición, invalida y recarga la lista", async ({
    page,
    request,
  }) => {
    await setBackend(request, "ok");
    await page.goto("/plants");
    await expect(create(page)).toBeVisible();
    await setBackend(request, "ok", "&delay=600");
    await create(page).dblclick();
    await expect(page.getByText("Hecho")).toBeVisible();
    await expect.poll(async () => (await stateOf(request)).hits.GET).toBe(1);
    const { hits } = await stateOf(request);
    expect(hits.POST).toBe(1);
  });

  for (const status of ["500", "503", "422"]) {
    test(`${status}: muestra el error y no reintenta (1 POST)`, async ({
      page,
      request,
    }) => {
      await setBackend(request, "ok");
      await page.goto("/plants");
      await expect(create(page)).toBeVisible();
      await setBackend(request, status);
      await create(page).click();
      await expect(page.getByText(new RegExp(`Falló \\(código ${status}\\)`))).toBeVisible();
      await page.waitForTimeout(1_500);
      expect((await stateOf(request)).hits.POST).toBe(1);
    });
  }
});
