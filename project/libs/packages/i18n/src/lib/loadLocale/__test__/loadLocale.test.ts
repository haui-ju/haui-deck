import { describe, expect, it } from 'vitest';
import { loadLocale } from '../index';

describe('loadLocale', () => {
  it('carga con una función o con diccionarios por ámbito', async () => {
    const loaders = { es: async () => ({ a: 'A' }), en: { x: { b: 'B' } } };
    expect(await loadLocale(loaders, 'es')).toEqual({ a: 'A' });
    expect(await loadLocale(loaders, 'en')).toEqual({ 'x.b': 'B' });
  });

  it.each([null, 42, ['a'], 'texto'])('rechaza un cargador que devuelve %j', async value => {
    await expect(loadLocale({ es: async () => value as never }, 'es')).rejects.toThrow('"es"');
  });

  it('rechaza un ámbito que no es un objeto', async () => {
    await expect(loadLocale({ es: { x: null as never } }, 'es')).rejects.toThrow('ámbito');
  });

  it('sin cargador para el idioma lanza', async () => {
    await expect(loadLocale({}, 'es')).rejects.toThrow('No hay cargador');
  });
});
