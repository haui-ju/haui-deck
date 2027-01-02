import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Config } from '@typings/i18n.type';
import { alternates } from '../alternates';
import { getT } from '../getT';
import { loadI18n } from '../loadI18n';
import { localeParams } from '../localeParams';
import { localePath } from '../index';
import type { NextConfig } from '@typings/next.type';

const state = vi.hoisted(() => ({ segment: 'es' as string | undefined, cookieReads: 0 }));

vi.mock('next/headers', () => ({
  cookies: async () => {
    state.cookieReads += 1;
    return { get: () => undefined };
  },
  headers: async () => {
    state.cookieReads += 1;
    return { get: () => null };
  },
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  unstable_rethrow: () => undefined,
}));

const es = { products: { title: 'Productos' } };
const en = { 'products.title': 'Products' };

const make = (extra: Partial<NextConfig> = {}): NextConfig => ({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  loaders: { es, en: async () => en } as Config['loaders'],
  persist: { storage: 'cookie', save: async () => undefined },
  routing: { url: async () => state.segment },
  ...extra,
});

describe('idioma en la URL', () => {
  beforeEach(() => {
    state.segment = 'es';
    state.cookieReads = 0;
  });

  it('loadI18n toma el idioma de routing.url y no lee cookies ni cabeceras', async () => {
    state.segment = 'en';
    const result = await loadI18n(make());
    expect(result.locale).toBe('en');
    expect(result.routing).toBe(true);
    expect(result.dictionary).toEqual(en);
    expect(state.cookieReads).toBe(0);
  });

  it('no llama a resolve', async () => {
    const resolve = vi.fn(async () => 'en');
    const result = await loadI18n(make({ resolve }));
    expect(result.locale).toBe('es');
    expect(resolve).not.toHaveBeenCalled();
  });

  it('un idioma que no existe responde 404', async () => {
    state.segment = 'xx';
    await expect(loadI18n(make())).rejects.toThrow('NEXT_NOT_FOUND');
    state.segment = undefined;
    await expect(loadI18n(make())).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('no normaliza: EN o en-US no son idiomas de la URL', async () => {
    state.segment = 'EN';
    await expect(loadI18n(make())).rejects.toThrow('NEXT_NOT_FOUND');
    state.segment = 'en-US';
    await expect(loadI18n(make())).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('getT traduce con el idioma de la URL', async () => {
    state.segment = 'en';
    const t = await getT(make(), 'products');
    expect(t('title' as never)).toBe('Products');
  });

  it('sin routing sigue en modo cookie', async () => {
    const result = await loadI18n(make({ routing: undefined }));
    expect(result.routing).toBe(false);
    expect(state.cookieReads).toBeGreaterThan(0);
  });

  it('localeParams usa routing.param o lang', () => {
    expect(localeParams(make())).toEqual([{ lang: 'es' }, { lang: 'en' }]);
    const custom = make({ routing: { url: async () => 'es', param: 'locale' } });
    expect(localeParams(custom)).toEqual([{ locale: 'es' }, { locale: 'en' }]);
  });

  it('alternates da canonical y languages con x-default', async () => {
    state.segment = 'en';
    expect(await alternates(make(), '/about')).toEqual({
      canonical: '/en/about',
      languages: { es: '/es/about', en: '/en/about', 'x-default': '/es/about' },
    });
  });

  it('alternates de la raíz y con un idioma ya puesto en la ruta', async () => {
    const result = await alternates(make(), '/en');
    expect(result.canonical).toBe('/es');
    expect(result.languages).toEqual({ es: '/es', en: '/en', 'x-default': '/es' });
  });

  it('alternates con un idioma inválido responde 404', async () => {
    state.segment = 'xx';
    await expect(alternates(make(), '/')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('localePath desde @haui-ju/i18n/next', () => {
  it('antepone el idioma a una ruta interna', () => {
    expect(localePath('en', '/about?tab=1')).toBe('/en/about?tab=1');
  });
});
