import { beforeEach, describe, expect, it, vi } from 'vitest';
import { blockCookies } from '../../i18n/__test__/blockCookies';
import { createNextInstance } from '../index';

const make = (save?: (locale: string) => Promise<void>) => {
  const refresh = vi.fn();
  const onError = vi.fn();
  const instance = createNextInstance({
    locale: 'es',
    locales: ['es', 'en'],
    defaultLocale: 'es',
    dictionary: { 'products.title': 'Productos' },
    cookie: { name: 'locale', maxAge: 60_000 },
    save,
    refresh,
    onError,
  });
  return { instance, refresh, onError };
};

const cookieValue = () => document.cookie.split('; ').find(pair => pair.startsWith('locale='));

describe('createNextInstance', () => {
  beforeEach(() => {
    document.cookie = 'locale=; max-age=0; path=/';
  });

  it('expone el idioma y el diccionario recibidos', () => {
    const { instance } = make();
    expect(instance.getLocale()).toBe('es');
    expect(instance.getDictionary()).toEqual({ 'products.title': 'Productos' });
    expect(instance.locales).toEqual(['es', 'en']);
  });

  it('setLocale guarda, escribe la cookie y refresca', async () => {
    const save = vi.fn(async () => undefined);
    const { instance, refresh } = make(save);
    expect(await instance.setLocale('en')).toBe(true);
    expect(save).toHaveBeenCalledWith('en');
    expect(cookieValue()).toBe('locale=en');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('escribe la cookie con max-age en segundos a partir de milisegundos', async () => {
    const writes: string[] = [];
    vi.spyOn(document, 'cookie', 'set').mockImplementation(value => {
      writes.push(value);
    });
    await make().instance.setLocale('en');
    expect(writes[0]).toContain('max-age=60;');
    vi.restoreAllMocks();
  });

  it('si save falla devuelve false, no escribe la cookie ni refresca', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { instance, refresh, onError } = make(async () => {
      throw new Error('boom');
    });
    expect(await instance.setLocale('en')).toBe(false);
    expect(cookieValue()).toBeUndefined();
    expect(refresh).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });

  it('applyLocale no llama a save pero escribe la cookie y refresca', async () => {
    const save = vi.fn(async () => undefined);
    const { instance, refresh } = make(save);
    expect(await instance.applyLocale('en')).toBe(true);
    expect(save).not.toHaveBeenCalled();
    expect(cookieValue()).toBe('locale=en');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('un idioma inexistente se rechaza', async () => {
    const { instance, refresh } = make();
    expect(await instance.setLocale('xx')).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('reportMissing llama a onMissingKey una vez por clave con el idioma de la instancia', () => {
    const onMissingKey = vi.fn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const instance = createNextInstance({
      locale: 'es',
      locales: ['es', 'en'],
      defaultLocale: 'es',
      dictionary: {},
      cookie: { name: 'locale', maxAge: 60_000 },
      refresh: vi.fn(),
      onMissingKey,
    });
    instance.reportMissing?.('nope');
    instance.reportMissing?.('nope');
    expect(onMissingKey).toHaveBeenCalledTimes(1);
    expect(onMissingKey).toHaveBeenCalledWith('nope', 'es');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('con navigate va al idioma nuevo en vez de refrescar', async () => {
    const navigate = vi.fn();
    const refresh = vi.fn();
    const instance = createNextInstance({
      locale: 'es',
      locales: ['es', 'en'],
      defaultLocale: 'es',
      dictionary: {},
      cookie: { name: 'locale', maxAge: 60_000 },
      refresh,
      navigate,
    });
    expect(await instance.setLocale('en')).toBe(true);
    expect(navigate).toHaveBeenCalledWith('en');
    expect(refresh).not.toHaveBeenCalled();
    expect(await instance.setLocale('xx')).toBe(false);
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});

describe('createNextInstance con cookies bloqueadas', () => {
  it('setLocale llega a refresh y resuelve true', async () => {
    const restore = blockCookies();
    const { instance, refresh } = make();
    await expect(instance.setLocale('en')).resolves.toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    restore();
  });
});
