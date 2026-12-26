import { describe, expect, it } from 'vitest';
import { loadScopes } from '@lib/loadScopes';

describe('loadScopes', () => {
  it('prefija las claves con su ámbito y deja sin prefijo el ámbito vacío', async () => {
    const result = await loadScopes({
      '': async () => ({ default: { 'nav.logout': 'Salir' } }),
      products: async () => ({ default: { 'header.title': 'Productos' } }),
      'billing.invoices': async () => ({ default: { 'header.title': 'Facturas' } }),
    });
    expect(result).toEqual({
      'nav.logout': 'Salir',
      'products.header.title': 'Productos',
      'billing.invoices.header.title': 'Facturas',
    });
  });

  it('junta diccionarios ya importados', async () => {
    const result = await loadScopes({ products: { title: 'Productos' } });
    expect(result).toEqual({ 'products.title': 'Productos' });
  });

  it('ejecuta cada cargador una sola vez por llamada', async () => {
    let calls = 0;
    await loadScopes({
      products: async () => {
        calls += 1;
        return { default: { title: 'Productos' } };
      },
    });
    expect(calls).toBe(1);
  });
});
