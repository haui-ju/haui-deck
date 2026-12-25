import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const API = 'http://localhost:8199';

const uniqueName = () => `PW-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const trackIssues = (page: Page) => {
  const issues: string[] = [];
  page.on('pageerror', error => issues.push(`pageerror: ${error.message}`));
  page.on(
    'console',
    message => message.type() === 'error' && issues.push(`console: ${message.text()}`)
  );
  return issues;
};

const listAll = async (page: Page) => {
  const response = await page.request.get(`${API}/v2/users/list?pnum=1&size=100`);
  return (await response.json()) as {
    data: Array<{ usuarioId: number; nombre: string }>;
    totalCount: number;
  };
};

const TEST_NAMES = /^(PW-|<img)/;

test.afterEach(async ({ request }) => {
  const response = await request.get(`${API}/v2/users/list?pnum=1&size=100`);
  const { data } = (await response.json()) as {
    data: Array<{ usuarioId: number; nombre: string }>;
  };
  await Promise.all(
    data
      .filter(user => TEST_NAMES.test(user.nombre))
      .map(user => request.delete(`${API}/v2/users/${user.usuarioId}`))
  );
});

test.describe('vista de usuarios', () => {
  test('F-01 carga la primera página con 2 filas y paginación', async ({ page }) => {
    const issues = trackIssues(page);
    await page.goto('/');
    await expect(page.getByTestId('user-row')).toHaveCount(2);
    await expect(page.getByTestId('page')).toContainText('Página 1 de');
    await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(issues).toEqual([]);
  });

  test('F-02 pasa a la página siguiente y vuelve', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByTestId('page')).toContainText('Página 2');
    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page.getByTestId('page')).toContainText('Página 1');
  });

  test('F-03 crear usuario: botón deshabilitado vacío, crea y aparece en el backend', async ({
    page,
  }) => {
    const issues = trackIssues(page);
    await page.goto('/');
    const create = page.getByRole('button', { name: 'Crear usuario' });
    await expect(create).toBeDisabled();
    const name = uniqueName();
    await page.getByLabel('Nombre').fill(name);
    await create.click();
    await expect(page.getByLabel('Nombre')).toHaveValue('');
    const all = await listAll(page);
    expect(all.data.filter(user => user.nombre === name)).toHaveLength(1);
    expect(issues).toEqual([]);
  });

  test('F-04 eliminar un usuario desde la lista', async ({ page }) => {
    const name = uniqueName();
    await page.request.post(`${API}/v2/users`, { data: { nombre: name } });
    await page.goto('/');
    const row = page.getByTestId('user-row').filter({ hasText: name });
    while (!(await row.count())) {
      const next = page.getByRole('button', { name: 'Siguiente' });
      await expect(next).toBeEnabled();
      await next.click();
      await page.waitForResponse(response => response.url().includes('/v2/users/list'));
    }
    await page.getByRole('button', { name: `Eliminar ${name}` }).click();
    await expect(row).toHaveCount(0);
    const all = await listAll(page);
    expect(all.data.some(user => user.nombre === name)).toBe(false);
  });

  test('R-01 doble clic rápido en Crear no duplica el usuario', async ({ page }) => {
    await page.goto('/');
    const name = uniqueName();
    await page.getByLabel('Nombre').fill(name);
    await page.getByRole('button', { name: 'Crear usuario' }).dblclick();
    await expect(page.getByLabel('Nombre')).toHaveValue('');
    const all = await listAll(page);
    const created = all.data.filter(user => user.nombre === name);
    expect(created).toHaveLength(1);
  });

  test('R-02 texto hostil se muestra como texto y no rompe la vista', async ({ page }) => {
    const issues = trackIssues(page);
    const hostile = `<img src=x onerror=alert(1)>${'ñ'.repeat(300)}`;
    await page.request.post(`${API}/v2/users`, { data: { nombre: hostile } });
    await page.goto('/');
    while (!(await page.getByText(hostile.slice(0, 20)).count())) {
      const next = page.getByRole('button', { name: 'Siguiente' });
      if (await next.isDisabled()) break;
      await next.click();
      await page.waitForResponse(response => response.url().includes('/v2/users/list'));
    }
    await expect(page.locator('li span', { hasText: hostile.slice(0, 20) })).toBeVisible();
    expect(await page.locator('img[src="x"]').count()).toBe(0);
    expect(issues).toEqual([]);
  });

  test('R-03 si la lista falla muestra el aviso y no una pantalla en blanco', async ({ page }) => {
    await page.route('**/v2/users/list*', route => route.fulfill({ status: 500, body: '{}' }));
    await page.goto('/');
    await expect(page.getByRole('alert')).toHaveText('No se pudo cargar la lista');
  });

  test('R-04 si crear falla conserva el texto y avisa', async ({ page }) => {
    await page.route('**/v2/users', route =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 500, body: '{}' })
        : route.continue()
    );
    await page.goto('/');
    const name = uniqueName();
    await page.getByLabel('Nombre').fill(name);
    await page.getByRole('button', { name: 'Crear usuario' }).click();
    await expect(page.getByRole('alert')).toHaveText('No se pudo crear el usuario');
    await expect(page.getByLabel('Nombre')).toHaveValue(name);
  });

  test('R-05 la página vuelve a 1 al salir y volver a entrar a la vista (reset al desmontar)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByTestId('page')).toContainText('Página 2');
    await page.getByRole('button', { name: 'Alternar vista' }).click();
    await expect(page.getByTestId('page')).toHaveCount(0);
    await page.getByRole('button', { name: 'Alternar vista' }).click();
    await expect(page.getByTestId('page')).toContainText('Página 1');
  });

  test('F-05 cambiar a inglés repinta la vista, se recuerda al recargar y vuelve a español', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    await expect(page.getByTestId('page')).toContainText('Page 1 of');
    await expect(page.getByRole('button', { name: 'Toggle view' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    await page.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
  });

  test('F-06 el total elige el texto por regla numérica sin condicionales en el render', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByTestId('total')).toHaveText('3 usuarios');
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByTestId('total')).toHaveText('3 users');
  });

  test('F-07 al cambiar de idioma nunca se ve el idioma anterior (sin parpadeo)', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
    const seen = await page.evaluate(
      () =>
        new Promise<string[]>(resolve => {
          const titles: string[] = [];
          const read = () => titles.push(document.querySelector('h1')?.textContent ?? '');
          const observer = new MutationObserver(read);
          observer.observe(document.body, { childList: true, subtree: true, characterData: true });
          const button = [...document.querySelectorAll('button')].find(b => b.textContent === 'EN');
          button?.click();
          setTimeout(() => {
            observer.disconnect();
            resolve(titles);
          }, 600);
        })
    );
    expect(seen.filter(title => title === 'Usuarios').length).toBe(0);
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  });

  test('F-08 al recargar con inglés guardado arranca ya en inglés', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('locale', JSON.stringify({ state: { locale: 'en' }, version: 0 }))
    );
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    const spanish = await page.getByRole('heading', { name: 'Usuarios' }).count();
    expect(spanish).toBe(0);
  });

  test('F-09 t.rich muestra cada variable con su renderer y sigue el idioma', async ({ page }) => {
    await page.goto('/');
    const shown = page.getByTestId('shown');
    await expect(shown).toContainText('Mostrando 2 de');
    await expect(shown.locator('strong')).toHaveCount(2);
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(shown).toContainText('Showing 2 of');
    await expect(shown.locator('strong')).toHaveCount(2);
  });

  test('F-10 <html lang> sigue al idioma activo', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('primera visita (detect)', () => {
  test.use({ locale: 'en-US' });

  test('F-11 sin idioma guardado arranca en el idioma del navegador', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('F-12 el idioma elegido por el usuario manda sobre el del navegador', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
  });
});

test.describe('idioma del navegador sin traducción', () => {
  test.use({ locale: 'fr-FR' });

  test('F-13 usa el idioma principal', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
  });
});
