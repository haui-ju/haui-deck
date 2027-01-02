import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from '@lib/i18n/createI18n';
import type { Config } from '@lib/i18n/i18n.type';
import { loadScopes } from '@lib/loadScopes';

const es = { title: 'Productos' } as const;
const en = { title: 'Products' } as const;

const loaders = {
  es: { '': es },
  en: () => loadScopes({ '': async () => ({ default: en }) }),
};

const make = (extra: Partial<Config> = {}) =>
  createI18n({ locales: ['es', 'en'], defaultLocale: 'es', loaders, detect: false, ...extra });

const clearCookie = (name: string) => {
  document.cookie = `${name}=; path=/; max-age=0`;
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  localStorage.clear();
  clearCookie('locale');
  clearCookie('idioma');
  document.documentElement.lang = '';
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('configuración', () => {
  it('lanza un error si defaultLocale no está en locales', () => {
    expect(() => make({ defaultLocale: 'fr' })).toThrow('defaultLocale');
  });

  it('sin persist no escribe en ningún lado', async () => {
    const i18n = make();
    await i18n.ready();
    await i18n.setLocale('en');
    expect(document.cookie).toBe('');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});

describe('idioma inicial', () => {
  it('el backend manda sobre la cookie', async () => {
    document.cookie = 'locale=es; path=/';
    const i18n = make({ persist: 'cookie', resolve: async () => 'en' });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('en');
    expect(i18n.getDictionary().title).toBe('Products');
  });

  it('sin sesión (resolve no devuelve nada) usa la caché local', async () => {
    localStorage.setItem('locale', 'en');
    const i18n = make({ persist: 'localStorage', resolve: async () => undefined });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('en');
  });

  it('un idioma inexistente del backend usa el por defecto sin mirar la caché', async () => {
    document.cookie = 'locale=en; path=/';
    const i18n = make({ persist: 'cookie', resolve: async () => 'fr' });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
  });

  it('un backend con error usa el idioma guardado, avisa y ready no lanza', async () => {
    localStorage.setItem('locale', 'en');
    const onError = vi.fn();
    const i18n = make({
      persist: 'localStorage',
      onError,
      resolve: async () => {
        throw new Error('caído');
      },
    });
    await expect(i18n.ready()).resolves.toBeUndefined();
    expect(i18n.getLocale()).toBe('en');
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'caído' }), 'en');
  });

  it('un backend con error sin nada guardado usa el por defecto', async () => {
    const i18n = make({
      resolve: async () => {
        throw new Error('caído');
      },
    });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
  });

  it('un backend lento no bloquea: usa el por defecto y aplica la respuesta tardía sin guardar', async () => {
    const save = vi.fn();
    const i18n = make({
      resolveTimeout: 10,
      persist: { storage: 'localStorage', save },
      resolve: async () => {
        await wait(60);
        return 'en';
      },
    });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
    await wait(120);
    expect(i18n.getLocale()).toBe('en');
    expect(save).not.toHaveBeenCalled();
    expect(localStorage.getItem('locale')).toBe('en');
  });

  it('sin resolve usa la caché, luego el navegador y luego el por defecto', async () => {
    vi.stubGlobal('navigator', { languages: ['en-US', 'es'] });
    expect(await ready(make({ detect: true }))).toBe('en');
    localStorage.setItem('locale', 'es');
    expect(await ready(make({ detect: true, persist: 'localStorage' }))).toBe('es');
  });

  it('con detect en false ignora el navegador', async () => {
    vi.stubGlobal('navigator', { languages: ['en'] });
    expect(await ready(make({ detect: false }))).toBe('es');
  });

  it('ignora los idiomas del navegador que no están en locales', async () => {
    vi.stubGlobal('navigator', { languages: ['xx-YY'] });
    expect(await ready(make({ detect: true }))).toBe('es');
  });
});

describe('robustez', () => {
  it('una cookie malformada no rompe ready y pinta el idioma por defecto', async () => {
    document.cookie = 'locale=%E0%A4%A; path=/';
    const i18n = make({ persist: 'cookie' });
    await expect(i18n.ready()).resolves.toBeUndefined();
    expect(i18n.getLocale()).toBe('es');
  });

  it('normaliza el idioma de resolve: pt-BR con es y pt da pt', async () => {
    const pt = { title: 'Produtos' } as const;
    const i18n = createI18n({
      locales: ['es', 'pt'],
      defaultLocale: 'es',
      loaders: { es: { '': es }, pt: () => loadScopes({ '': async () => ({ default: pt }) }) },
      detect: false,
      resolve: async () => 'pt-BR',
    });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('pt');
  });

  it('normaliza mayúsculas de la caché: EN da en', async () => {
    document.cookie = 'locale=EN; path=/';
    const i18n = make({ persist: 'cookie' });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('en');
  });

  it('un resolve con algo que no es texto da el idioma por defecto', async () => {
    const i18n = make({ resolve: async () => 42 as never });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
  });
});

describe('tiempos de espera', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const later = (ms: number, value: string) =>
    new Promise<string>(resolve => setTimeout(() => resolve(value), ms));

  it('un resolve que vence usa el idioma guardado, avisa a onError y aplica la respuesta tardía', async () => {
    localStorage.setItem('locale', 'en');
    const onError = vi.fn();
    const save = vi.fn();
    const i18n = make({
      resolveTimeout: 100,
      persist: { storage: 'localStorage', save },
      onError,
      resolve: () => later(300, 'es'),
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(100);
    await starting;
    expect(i18n.getLocale()).toBe('en');
    const [error] = onError.mock.calls[0];
    expect((error as Error).message).toBe('resolve superó resolveTimeout (100 ms)');
    await vi.advanceTimersByTimeAsync(300);
    expect(i18n.getLocale()).toBe('es');
    expect(save).not.toHaveBeenCalled();
  });

  it('en el navegador vencer resolveTimeout no aborta el signal: la respuesta tardía se aplica', async () => {
    const onError = vi.fn();
    let received: AbortSignal | undefined;
    const i18n = make({
      resolveTimeout: 100,
      onError,
      resolve: ({ signal }) => {
        received = signal;
        return later(300, 'en');
      },
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(100);
    await starting;
    expect(received?.aborted).toBe(false);
    expect(i18n.getLocale()).toBe('es');
    await vi.advanceTimersByTimeAsync(200);
    expect(i18n.getLocale()).toBe('en');
    expect(onError).toHaveBeenCalledTimes(1);
    expect((onError.mock.calls[0][0] as Error).message).toBe(
      'resolve superó resolveTimeout (100 ms)'
    );
  });

  it('un resolve que nunca responde se aborta a los 10 000 ms', async () => {
    let received: AbortSignal | undefined;
    const i18n = make({
      resolveTimeout: 100,
      resolve: ({ signal }) => {
        received = signal;
        return new Promise<string>((_, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')));
        });
      },
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(100);
    await starting;
    await vi.advanceTimersByTimeAsync(9_899);
    expect(received?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(received?.aborted).toBe(true);
  });

  it('un resolve sin parámetros sigue funcionando', async () => {
    const i18n = make({ resolve: async () => 'en' });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(0);
    await starting;
    expect(i18n.getLocale()).toBe('en');
  });

  it('una carga lenta pinta el por defecto al vencer loadTimeout y luego aplica el idioma', async () => {
    localStorage.setItem('locale', 'en');
    const onError = vi.fn();
    const slowLoaders = {
      es: { '': es },
      en: () =>
        loadScopes({
          '': () => new Promise(resolve => setTimeout(() => resolve({ default: en }), 500)),
        }),
    };
    const i18n = make({
      loaders: slowLoaders,
      loadTimeout: 100,
      persist: 'localStorage',
      onError,
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(100);
    await starting;
    expect(i18n.getLocale()).toBe('es');
    expect(i18n.getDictionary().title).toBe('Productos');
    const [error] = onError.mock.calls[0];
    expect((error as Error).message).toBe('La carga de "en" superó loadTimeout (100 ms)');
    await vi.advanceTimersByTimeAsync(500);
    expect(i18n.getLocale()).toBe('en');
    expect(i18n.getDictionary().title).toBe('Products');
  });

  it('un setLocale del usuario durante la espera no se pisa', async () => {
    localStorage.setItem('locale', 'en');
    const slowLoaders = {
      es: { '': es },
      en: () =>
        loadScopes({
          '': () => new Promise(resolve => setTimeout(() => resolve({ default: en }), 500)),
        }),
    };
    const i18n = make({ loaders: slowLoaders, loadTimeout: 100, persist: 'localStorage' });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(100);
    await starting;
    const choice = i18n.setLocale('es');
    await vi.advanceTimersByTimeAsync(600);
    await choice;
    expect(i18n.getLocale()).toBe('es');
  });

  it('un idioma inicial que es el por defecto no espera ni avisa', async () => {
    const onError = vi.fn();
    const i18n = make({ onError });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
    expect(onError).not.toHaveBeenCalled();
  });
});

const ready = async (i18n: ReturnType<typeof make>) => {
  await i18n.ready();
  return i18n.getLocale();
};

describe('guardado', () => {
  it('la cookie usa el nombre indicado', async () => {
    const i18n = make({ persist: { storage: { type: 'cookie', name: 'idioma' } } });
    await i18n.ready();
    await i18n.setLocale('en');
    expect(document.cookie).toContain('idioma=en');
  });

  it('una función sola se llama con el idioma y no escribe en ningún storage', async () => {
    const save = vi.fn();
    const i18n = make({ persist: save });
    await i18n.ready();
    expect(await i18n.setLocale('en')).toBe(true);
    expect(save).toHaveBeenCalledWith('en');
    expect(document.cookie).toBe('');
    expect(localStorage.length).toBe(0);
  });

  it('aplica el idioma y escribe el storage sin esperar a save, que corre por detrás', async () => {
    const order: string[] = [];
    const i18n = make({
      persist: {
        storage: 'localStorage',
        save: async () => {
          order.push(`save:${i18n.getLocale()}:${localStorage.getItem('locale')}`);
        },
      },
    });
    await i18n.ready();
    await i18n.setLocale('en');
    expect(localStorage.getItem('locale')).toBe('en');
    await wait(5);
    expect(order).toEqual(['save:en:en']);
  });

  it('si save falla aplica el idioma igual, lo deja pendiente, devuelve true y avisa', async () => {
    const onError = vi.fn();
    const error = new Error('servidor caído');
    const i18n = make({
      onError,
      persist: {
        storage: 'localStorage',
        save: async () => {
          throw error;
        },
      },
    });
    await i18n.ready();
    expect(await i18n.setLocale('en')).toBe(true);
    expect(i18n.getLocale()).toBe('en');
    expect(localStorage.getItem('locale')).toBe('en');
    await wait(5);
    expect(localStorage.getItem('locale-pending')).toBe('en');
    expect(i18n.isPending()).toBe(true);
    expect(onError).toHaveBeenCalledWith(error, 'en');
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('si se pide otro idioma antes de terminar, gana el último', async () => {
    const i18n = make();
    await i18n.ready();
    const first = i18n.setLocale('en');
    const second = i18n.setLocale('es');
    expect(await Promise.all([first, second])).toEqual([false, true]);
    expect(i18n.getLocale()).toBe('es');
  });

  const DELAYS: Record<string, number> = { en: 40, es: 1 };

  it('los save se encadenan: el siguiente empieza cuando terminó el anterior y gana el último', async () => {
    const events: string[] = [];
    const save = async (locale: string) => {
      events.push(`inicio ${locale}`);
      await wait(DELAYS[locale]);
      events.push(`fin ${locale}`);
    };
    const i18n = make({ persist: { storage: 'localStorage', save } });
    await i18n.ready();
    await i18n.setLocale('en');
    await i18n.setLocale('es');
    await wait(80);
    events.length = 0;
    const first = i18n.setLocale('en');
    await wait(5);
    const second = i18n.setLocale('es');
    expect(await Promise.all([first, second])).toEqual([true, true]);
    await wait(80);
    expect(events).toEqual(['inicio en', 'fin en', 'inicio es', 'fin es']);
    expect(i18n.getLocale()).toBe('es');
    expect(localStorage.getItem('locale')).toBe('es');
  });

  it('un save que falla no impide el siguiente', async () => {
    let calls = 0;
    const save = async () => {
      calls += 1;
      if (calls === 1) throw new Error('boom');
    };
    const i18n = make({ persist: { save } });
    await i18n.ready();
    expect(await i18n.setLocale('en')).toBe(true);
    await wait(5);
    expect(i18n.isPending()).toBe(true);
    expect(await i18n.setLocale('en')).toBe(true);
    await wait(5);
    expect(i18n.isPending()).toBe(false);
  });

  it('un idioma que no existe no cambia nada', async () => {
    const i18n = make();
    await i18n.ready();
    expect(await i18n.setLocale('fr')).toBe(false);
    expect(i18n.getLocale()).toBe('es');
  });

  it('applyLocale cambia el idioma, actualiza el storage y no llama a save', async () => {
    const save = vi.fn();
    const i18n = make({ persist: { storage: 'cookie', save } });
    await i18n.ready();
    expect(await i18n.applyLocale('en')).toBe(true);
    expect(i18n.getLocale()).toBe('en');
    expect(save).not.toHaveBeenCalled();
    expect(document.cookie).toContain('locale=en');
  });
});

describe('cambio de idioma', () => {
  it('avisa a los suscriptores una vez y carga el diccionario antes de cambiar', async () => {
    const i18n = make();
    await i18n.ready();
    const listener = vi.fn(() => {
      expect(i18n.getDictionary().title).toBe('Products');
    });
    const unsubscribe = i18n.subscribe(listener);
    await i18n.setLocale('en');
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('carga un idioma bajo demanda una sola vez', async () => {
    let loads = 0;
    const i18n = make({
      loaders: {
        es: { '': es },
        en: async () => {
          loads += 1;
          return { title: 'Products' };
        },
      },
    });
    await i18n.ready();
    await i18n.setLocale('en');
    await i18n.setLocale('es');
    await i18n.setLocale('en');
    expect(loads).toBe(1);
  });

  it('<html lang> sigue al idioma activo con htmlLang y no se toca con false', async () => {
    const on = make();
    await on.ready();
    await on.setLocale('en');
    expect(document.documentElement.lang).toBe('en');
    document.documentElement.lang = '';
    const off = make({ htmlLang: false });
    await off.ready();
    await off.setLocale('en');
    expect(document.documentElement.lang).toBe('');
  });

  it('<html dir> sigue al idioma activo y no se toca con htmlLang false', async () => {
    document.documentElement.dir = '';
    const rtl = createI18n({
      locales: ['es', 'ar'],
      defaultLocale: 'es',
      loaders: { es: { '': es }, ar: { '': { title: 'منتجات' } } },
      detect: false,
    });
    await rtl.ready();
    expect(document.documentElement.dir).toBe('ltr');
    await rtl.setLocale('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    document.documentElement.dir = '';
    const off = make({ htmlLang: false });
    await off.ready();
    await off.setLocale('en');
    expect(document.documentElement.dir).toBe('');
  });

  it('translator y parts usan el diccionario del idioma activo', async () => {
    const i18n = make();
    await i18n.ready();
    await i18n.setLocale('en');
    expect(i18n.translator<typeof en>()('title')).toBe('Products');
    expect(i18n.parts('title')).toEqual(['Products']);
  });
});

describe('claves faltantes', () => {
  it('translator avisa una vez aunque se llame cinco veces, devuelve la clave y otro idioma vuelve a avisar', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const i18n = make({ dev: true });
    await i18n.ready();
    const t = i18n.translator() as unknown as (key: string) => string;
    for (let i = 0; i < 5; i += 1) expect(t('nope')).toBe('nope');
    expect(warn).toHaveBeenCalledTimes(1);
    await i18n.setLocale('en');
    (i18n.translator() as unknown as (key: string) => string)('nope');
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('una clave existente no avisa', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const i18n = make({ dev: true });
    await i18n.ready();
    (i18n.translator() as unknown as (key: string) => string)('title');
    i18n.parts('title');
    expect(warn).not.toHaveBeenCalled();
  });

  it('parts también avisa', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const i18n = make({ dev: true });
    await i18n.ready();
    expect(i18n.parts('nope')).toEqual(['nope']);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('onMissingKey recibe (key, locale) con dev false, sin console.warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onMissingKey = vi.fn();
    const i18n = make({ onMissingKey, dev: false });
    await i18n.ready();
    await i18n.setLocale('en');
    const t = i18n.translator() as unknown as (key: string) => string;
    t('nope');
    t('nope');
    expect(onMissingKey).toHaveBeenCalledTimes(1);
    expect(onMissingKey).toHaveBeenCalledWith('nope', 'en');
    expect(warn).not.toHaveBeenCalled();
  });
});
