import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from '../createI18n';
import type { Config } from '@typings/i18n.type';
import { blockCookies } from '../../../__test__/blockCookies';

const es = { title: 'Productos' };
const en = { title: 'Products' };
const fr = { title: 'Produits' };

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const never = () => new Promise<never>(() => undefined);

const make = (extra: Partial<Config> = {}) =>
  createI18n({
    locales: ['es', 'en', 'fr'],
    defaultLocale: 'es',
    loaders: { es: async () => es, en: async () => en, fr: async () => fr },
    detect: false,
    ...extra,
  });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  localStorage.clear();
  document.cookie = 'locale=; path=/; max-age=0';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('A1: cookies bloqueadas', () => {
  it('setLocale resuelve y aplica el idioma en memoria aunque la cookie lance', async () => {
    const restore = blockCookies();
    const i18n = make({ persist: 'cookie' });
    await expect(i18n.setLocale('en')).resolves.toBe(true);
    expect(i18n.getLocale()).toBe('en');
    restore();
  });

  it('ready no rechaza con las cookies bloqueadas', async () => {
    const restore = blockCookies();
    const i18n = make({ persist: 'cookie', resolve: async () => 'en' });
    await expect(i18n.ready()).resolves.toBeUndefined();
    restore();
  });
});

describe('A2: carga del idioma por defecto lenta o colgada', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('llama al cargador una vez y ready termina al vencer loadTimeout', async () => {
    const loader = vi.fn(async () => {
      await sleep(300);
      return es;
    });
    const onError = vi.fn();
    const i18n = make({
      loaders: { es: loader, en: async () => en, fr: async () => fr },
      loadTimeout: 50,
      onError,
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(50);
    await starting;
    expect(loader).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(i18n.getDictionary()).toEqual({});
    await vi.advanceTimersByTimeAsync(300);
    expect(i18n.getDictionary()).toEqual(es);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('avisa a los suscriptores cuando llega el diccionario tardío', async () => {
    const i18n = make({
      loaders: {
        es: async () => {
          await sleep(300);
          return es;
        },
        en: async () => en,
        fr: async () => fr,
      },
      loadTimeout: 50,
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(50);
    await starting;
    const listener = vi.fn();
    i18n.subscribe(listener);
    await vi.advanceTimersByTimeAsync(300);
    expect(listener).toHaveBeenCalled();
  });

  it('un cargador que nunca resuelve no cuelga ready', async () => {
    const i18n = make({ loaders: { es: never, en: async () => en, fr: async () => fr } });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(starting).resolves.toBeUndefined();
    expect(i18n.getLocale()).toBe('es');
  });
});

describe('A3: idioma inicial cuyo cargador falla', () => {
  it('cae a defaultLocale con su diccionario y avisa', async () => {
    const onError = vi.fn();
    const i18n = make({
      resolve: async () => 'en',
      loaders: {
        es: async () => es,
        en: async () => {
          throw new Error('boom');
        },
        fr: async () => fr,
      },
      onError,
    });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
    expect(i18n.getDictionary()).toEqual(es);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('getDictionary devuelve siempre la misma constante congelada sin diccionario', () => {
    const i18n = make();
    expect(i18n.getDictionary()).toBe(i18n.getDictionary());
    expect(Object.isFrozen(i18n.getDictionary())).toBe(true);
  });
});

describe('A4: la elección del usuario gana a la respuesta tardía', () => {
  it('applyLate no pisa un setLocale posterior a ready', async () => {
    vi.useFakeTimers();
    const i18n = make({
      resolveTimeout: 20,
      resolve: async () => {
        await sleep(80);
        return 'en';
      },
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(20);
    await starting;
    await i18n.setLocale('fr');
    await vi.advanceTimersByTimeAsync(100);
    expect(i18n.getLocale()).toBe('fr');
  });
});

describe('A5: setLocale antes de ready', () => {
  it('ready no vuelve a poner el idioma inicial', async () => {
    const i18n = make();
    const starting = i18n.ready();
    await i18n.setLocale('en');
    await starting;
    expect(i18n.getLocale()).toBe('en');
  });
});

describe('M1: tiempos inválidos', () => {
  const names = ['resolveTimeout', 'loadTimeout', 'saveTimeout'] as const;
  const values = [0, -5, Number.NaN, Number.POSITIVE_INFINITY, 1e12, 1.5];

  it.each(names.flatMap(name => values.map(value => [name, value] as const)))(
    '%s = %s lanza un error que nombra la opción',
    (name, value) => {
      expect(() => make({ [name]: value })).toThrow(name);
    }
  );

  it('acepta un entero dentro del rango', () => {
    expect(() =>
      make({ resolveTimeout: 1, loadTimeout: 2_147_483_647, saveTimeout: 100 })
    ).not.toThrow();
  });
});

describe('M2, M3, M4: cargas, guardados y onError que fallan', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('un save colgado vence saveTimeout y no bloquea el siguiente setLocale', async () => {
    const save = vi.fn().mockImplementationOnce(never).mockResolvedValue(undefined);
    const onError = vi.fn();
    const i18n = make({ persist: save, saveTimeout: 50, onError });
    const first = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(50);
    await expect(first).resolves.toBe(true);
    expect(i18n.getLocale()).toBe('en');
    expect(i18n.isPending()).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);
    const second = i18n.setLocale('fr');
    await vi.advanceTimersByTimeAsync(0);
    await expect(second).resolves.toBe(true);
    expect(i18n.getLocale()).toBe('fr');
    expect(i18n.isPending()).toBe(false);
  });

  it('setLocale con un cargador colgado devuelve false al vencer loadTimeout', async () => {
    const onError = vi.fn();
    const i18n = make({
      loaders: { es: async () => es, en: never, fr: async () => fr },
      loadTimeout: 50,
      onError,
    });
    const change = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(50);
    await expect(change).resolves.toBe(false);
    expect(i18n.getLocale()).toBe('es');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('un onError que lanza no hace rechazar setLocale', async () => {
    const i18n = make({
      persist: () => {
        throw new Error('save');
      },
      onError: () => {
        throw new Error('onError');
      },
    });
    await expect(i18n.setLocale('en')).resolves.toBe(true);
  });
});

describe('M5, M6: cargadores que devuelven algo que no es un objeto', () => {
  it.each([null, 42, ['a'], 'texto'])('%j se reporta y no cambia el idioma', async value => {
    const onError = vi.fn();
    const i18n = make({
      loaders: { es: async () => es, en: async () => value as never, fr: async () => fr },
      onError,
    });
    await expect(i18n.setLocale('en')).resolves.toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(i18n.getLocale()).toBe('es');
  });

  it('un idioma inicial con un cargador inválido cae a defaultLocale', async () => {
    const i18n = make({
      resolve: async () => 'en',
      loaders: { es: async () => es, en: async () => null as never, fr: async () => fr },
    });
    await i18n.ready();
    expect(i18n.getLocale()).toBe('es');
    expect(i18n.getDictionary()).toEqual(es);
  });
});

describe('M7: validación al crear', () => {
  it('sin locales o con una lista vacía el mensaje nombra locales', () => {
    expect(() => make({ locales: undefined as never })).toThrow('locales');
    expect(() => make({ locales: [] })).toThrow('locales debe ser una lista');
  });

  it('un idioma repetido o que no es texto lanza', () => {
    expect(() => make({ locales: ['es', 'es'] })).toThrow('repetidos');
    expect(() => make({ locales: ['es', 3 as never] })).toThrow('locales');
  });

  it('falta el cargador de un idioma', () => {
    expect(() => make({ loaders: { es: async () => es } as never })).toThrow('loaders');
    expect(() => make({ loaders: undefined as never })).toThrow('loaders');
  });

  it('guarda una copia congelada de locales', () => {
    const locales = ['es', 'en', 'fr'];
    const i18n = make({ locales });
    locales.push('de');
    expect(i18n.locales).toEqual(['es', 'en', 'fr']);
    expect(Object.isFrozen(i18n.locales)).toBe(true);
  });
});

describe('M8: normalización de idiomas', () => {
  it.each(['EN', 'en-US', 'en_US'])('setLocale(%s) da en', async value => {
    const i18n = make();
    await expect(i18n.setLocale(value)).resolves.toBe(true);
    expect(i18n.getLocale()).toBe('en');
  });

  it('un idioma sin coincidencia sigue dando false', async () => {
    await expect(make().setLocale('de')).resolves.toBe(false);
  });

  it('un elemento de navigator.languages que no es texto no rompe ready', async () => {
    vi.stubGlobal('navigator', { languages: [42, null, 'en'] });
    const i18n = make({ detect: true });
    await expect(i18n.ready()).resolves.toBeUndefined();
    expect(i18n.getLocale()).toBe('en');
  });
});

describe('M11: maxAge', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('maxAge %s lanza', value => {
    expect(() => make({ persist: { type: 'cookie', maxAge: value } })).toThrow('maxAge');
    expect(() => make({ persist: { storage: { type: 'cookie', maxAge: value } } })).toThrow(
      'maxAge'
    );
  });

  it('un maxAge válido escribe max-age en segundos', async () => {
    const writes: string[] = [];
    vi.spyOn(document, 'cookie', 'set').mockImplementation(value => {
      writes.push(value);
    });
    const i18n = make({ persist: { type: 'cookie', maxAge: 20_000 } });
    await i18n.setLocale('en');
    expect(writes[0]).toContain('max-age=20');
  });
});

describe('B2: __proto__ en un diccionario', () => {
  it('no altera el resultado de t', async () => {
    const polluted = JSON.parse('{"__proto__":{"polluted":"YES"}}');
    const i18n = make({
      loaders: { es: { '': polluted }, en: async () => en, fr: async () => fr },
    });
    await i18n.ready();
    const t = i18n.translator() as unknown as (key: string) => string;
    expect(t('polluted')).toBe('polluted');
  });
});
