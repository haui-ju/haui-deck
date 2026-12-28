import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Config } from '@lib/i18n';
import type { NextConfig } from '../next.type';
import { getT } from '../getT';
import { loadI18n } from '../loadI18n';

const jar = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  language: null as string | null,
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (jar.cookie && name === 'locale') return { value: jar.cookie };
      return undefined;
    },
  }),
  headers: async () => ({ get: () => jar.language }),
}));

const es = { products: { title: 'Productos' } };
const en = { 'products.title': 'Products' };

const make = (extra: Partial<Config> = {}) =>
  ({
    locales: ['es', 'en'],
    defaultLocale: 'es',
    loaders: { es, en: async () => en } as Config['loaders'],
    persist: { storage: 'cookie', save: async () => undefined },
    ...extra,
  }) as NextConfig;

describe('loadI18n', () => {
  beforeEach(() => {
    jar.cookie = undefined;
    jar.language = null;
    vi.restoreAllMocks();
  });

  it('el backend manda aunque la cookie diga otro idioma', async () => {
    jar.cookie = 'es';
    const result = await loadI18n(make({ resolve: async () => 'en' }));
    expect(result.locale).toBe('en');
    expect(result.dictionary).toEqual({ 'products.title': 'Products' });
  });

  it('sin sesión (undefined) usa la cookie', async () => {
    jar.cookie = 'en';
    expect((await loadI18n(make({ resolve: async () => undefined }))).locale).toBe('en');
  });

  it('sin resolve ni cookie usa Accept-Language por peso', async () => {
    jar.language = 'fr-FR, en-US;q=0.9, es;q=0.5';
    expect((await loadI18n(make())).locale).toBe('en');
  });

  it('con detect en false ignora Accept-Language', async () => {
    jar.language = 'en-US';
    expect((await loadI18n(make({ detect: false }))).locale).toBe('es');
  });

  it('una cookie con un idioma que no existe se ignora', async () => {
    jar.cookie = 'xx';
    expect((await loadI18n(make())).locale).toBe('es');
  });

  it('un idioma inexistente del backend da defaultLocale sin mirar la cookie', async () => {
    jar.cookie = 'en';
    expect((await loadI18n(make({ resolve: async () => 'xx' }))).locale).toBe('es');
  });

  it('un error del backend da defaultLocale, se registra y llama a onError', async () => {
    jar.cookie = 'en';
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onError = vi.fn();
    const result = await loadI18n(
      make({
        onError,
        resolve: async () => {
          throw new Error('boom');
        },
      })
    );
    expect(result.locale).toBe('es');
    expect(spy).toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });

  it('relanza las señales internas de Next (ruta dinámica) en vez de tratarlas como un fallo del backend', async () => {
    const signal = Object.assign(new Error('Dynamic server usage'), {
      digest: 'DYNAMIC_SERVER_USAGE',
    });
    const resolve = async () => {
      throw signal;
    };
    await expect(loadI18n(make({ resolve }))).rejects.toBe(signal);
  });

  it('un backend lento da defaultLocale sin mirar la cookie', async () => {
    jar.cookie = 'en';
    const slow = () => new Promise<string>(resolve => setTimeout(() => resolve('en'), 200));
    expect((await loadI18n(make({ resolve: slow, resolveTimeout: 10 }))).locale).toBe('es');
  });

  it('devuelve los datos para el provider: cookie y save', async () => {
    const save = async () => undefined;
    const result = await loadI18n(
      make({ persist: { storage: { type: 'cookie', name: 'locale', maxAge: 60 }, save } })
    );
    expect(result.cookie).toEqual({ name: 'locale', maxAge: 60 });
    expect(result.save).toBe(save);
    expect(result.locales).toEqual(['es', 'en']);
    expect(result.defaultLocale).toBe('es');
  });

  it('exige una cookie como storage', async () => {
    await expect(loadI18n(make({ persist: 'localStorage' }))).rejects.toThrow(
      /debe ser una cookie/
    );
    await expect(loadI18n(make({ persist: null }))).rejects.toThrow(/debe ser una cookie/);
  });

  it('valida defaultLocale', async () => {
    await expect(loadI18n(make({ defaultLocale: 'fr' }))).rejects.toThrow(/defaultLocale/);
  });
});

describe('getT', () => {
  it('traduce en el idioma de la petición, con t.rich', async () => {
    jar.cookie = 'en';
    const t = await getT(make());
    expect((t as unknown as (key: string) => string)('products.title')).toBe('Products');
    expect(typeof t.rich).toBe('function');
  });
});

describe('getT con ámbito', () => {
  it('resuelve la clave relativa al ámbito y sin ámbito la completa', async () => {
    jar.cookie = undefined;
    jar.language = null;
    const config = make({ detect: false });
    const scoped = (await getT(config, 'products')) as unknown as (key: string) => string;
    const full = (await getT(config)) as unknown as (key: string) => string;
    expect(scoped('title')).toBe(full('products.title'));
  });
});
