import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Config } from '@typings/i18n.type';
import type { NextConfig } from '@typings/next.type';
import { getT } from '../getT';
import { loadI18n } from '../loadI18n';

const jar = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  pending: undefined as string | undefined,
  language: null as string | null,
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (jar.cookie && name === 'locale') return { value: jar.cookie };
      if (jar.pending && name === 'locale-pending') return { value: jar.pending };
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
    jar.pending = undefined;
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

  it('normaliza el idioma de resolve y de la cookie', async () => {
    jar.cookie = 'EN';
    expect((await loadI18n(make())).locale).toBe('en');
    jar.cookie = undefined;
    expect((await loadI18n(make({ resolve: async () => 'en-US' }))).locale).toBe('en');
  });

  it('Accept-Language ignora q=0 y valores no numéricos', async () => {
    jar.language = 'en;q=0, es;q=0.8';
    expect((await loadI18n(make({ defaultLocale: 'en' }))).locale).toBe('es');
    jar.language = 'en;q=abc, es;q=0.1';
    expect((await loadI18n(make({ defaultLocale: 'en' }))).locale).toBe('es');
  });

  it('Accept-Language tolera espacios alrededor de q', async () => {
    jar.language = 'es; q=0.5, en; q=0.9';
    expect((await loadI18n(make())).locale).toBe('en');
  });

  it('un idioma inexistente del backend da defaultLocale sin mirar la cookie', async () => {
    jar.cookie = 'en';
    expect((await loadI18n(make({ resolve: async () => 'xx' }))).locale).toBe('es');
  });

  it('un error del backend usa la cookie, se registra y llama a onError', async () => {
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
    expect(result.locale).toBe('en');
    expect(spy).toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }), 'en');
  });

  it('un error del backend sin cookie usa Accept-Language y con detect en false defaultLocale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    jar.language = 'en-US';
    const resolve = async () => {
      throw new Error('boom');
    };
    expect((await loadI18n(make({ resolve }))).locale).toBe('en');
    expect((await loadI18n(make({ resolve, detect: false }))).locale).toBe('es');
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

  describe('backend lento', () => {
    const slow = () => new Promise<string>(resolve => setTimeout(() => resolve('es'), 200));

    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('usa el idioma de la cookie', async () => {
      jar.cookie = 'en';
      expect((await loadI18n(make({ resolve: slow, resolveTimeout: 10 }))).locale).toBe('en');
    });

    it('sin cookie usa Accept-Language', async () => {
      jar.language = 'en-US,en;q=0.9';
      expect((await loadI18n(make({ resolve: slow, resolveTimeout: 10 }))).locale).toBe('en');
    });

    it('con detect en false usa defaultLocale', async () => {
      jar.language = 'en-US';
      const config = make({ resolve: slow, resolveTimeout: 10, detect: false });
      expect((await loadI18n(config)).locale).toBe('es');
    });

    it('aborta el signal de resolve al vencer y el aborto no llega a onError', async () => {
      jar.cookie = 'en';
      const onError = vi.fn();
      let received: AbortSignal | undefined;
      const resolve = ({ signal }: { signal: AbortSignal }) => {
        received = signal;
        return new Promise<string>((_, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')));
        });
      };
      await loadI18n(make({ resolve, resolveTimeout: 10, onError }));
      await new Promise(done => setTimeout(done, 20));
      expect(received?.aborted).toBe(true);
      expect(onError).toHaveBeenCalledTimes(1);
      expect((onError.mock.calls[0][0] as Error).message).toBe(
        'resolve superó resolveTimeout (10 ms)'
      );
    });

    it('un resolve sin parámetros sigue funcionando', async () => {
      expect((await loadI18n(make({ resolve: async () => 'en' }))).locale).toBe('en');
    });

    it('el vencimiento de resolveTimeout no va a console.error sin dev, pero sí con dev', async () => {
      jar.cookie = 'en';
      await loadI18n(make({ resolve: slow, resolveTimeout: 10 }));
      expect(console.error).not.toHaveBeenCalled();
      await loadI18n(make({ resolve: slow, resolveTimeout: 10, dev: true }));
      expect(console.error).toHaveBeenCalledTimes(1);
    });

    it('avisa a onError con el timeout', async () => {
      jar.cookie = 'en';
      const onError = vi.fn();
      await loadI18n(make({ resolve: slow, resolveTimeout: 10, onError }));
      expect(onError).toHaveBeenCalledTimes(1);
      const [error, locale] = onError.mock.calls[0];
      expect((error as Error).message).toBe('resolve superó resolveTimeout (10 ms)');
      expect(locale).toBe('en');
    });
  });

  it('devuelve los datos para el provider: cookie y save', async () => {
    const save = async () => undefined;
    const result = await loadI18n(
      make({ persist: { storage: { type: 'cookie', name: 'locale', maxAge: 60_000 }, save } })
    );
    expect(result.cookie).toEqual({ name: 'locale', maxAge: 60_000, sameSite: 'lax' });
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

describe('dir en loadI18n', () => {
  it('devuelve ltr para es y rtl para un idioma de derecha a izquierda', async () => {
    jar.cookie = 'es';
    expect((await loadI18n(make())).dir).toBe('ltr');
    jar.cookie = 'ar';
    const config = make({
      locales: ['es', 'ar'],
      loaders: { es, ar: async () => ({}) } as Config['loaders'],
    });
    expect((await loadI18n(config)).dir).toBe('rtl');
  });
});

describe('getT con claves faltantes', () => {
  it('avisa una vez por clave e idioma y llama a onMissingKey con (key, locale)', async () => {
    jar.cookie = 'en';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onMissingKey = vi.fn();
    const config = make({ onMissingKey, dev: true });
    const t = (await getT(config)) as unknown as (key: string) => string;
    for (let i = 0; i < 5; i += 1) expect(t('nope')).toBe('nope');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(onMissingKey).toHaveBeenCalledTimes(1);
    expect(onMissingKey).toHaveBeenCalledWith('nope', 'en');
    ((await getT(config)) as unknown as (key: string) => string)('products.title');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('con dev false solo llama a onMissingKey', async () => {
    jar.cookie = 'es';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onMissingKey = vi.fn();
    const t = (await getT(make({ onMissingKey, dev: false }))) as unknown as (
      key: string
    ) => string;
    t('nope');
    expect(warn).not.toHaveBeenCalled();
    expect(onMissingKey).toHaveBeenCalledWith('nope', 'es');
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

describe('loadI18n valida la config', () => {
  it.each([
    ['locales vacío', { locales: [] }, 'locales'],
    ['locales repetidos', { locales: ['es', 'es'] }, 'repetidos'],
    ['defaultLocale fuera', { defaultLocale: 'fr' }, 'defaultLocale'],
    ['falta un cargador', { loaders: { es } as Config['loaders'] }, 'loaders'],
    ['resolveTimeout 0', { resolveTimeout: 0 }, 'resolveTimeout'],
    ['resolveTimeout enorme', { resolveTimeout: 1e12 }, 'resolveTimeout'],
    ['maxAge 0', { persist: { type: 'cookie', maxAge: 0 } as never }, 'maxAge'],
  ])('%s lanza un error claro', async (_name, extra, message) => {
    await expect(loadI18n(make(extra as Partial<Config>))).rejects.toThrow(message);
  });

  it('un cargador que no devuelve un objeto lanza', async () => {
    jar.cookie = 'en';
    const loaders = { es, en: async () => null } as unknown as Config['loaders'];
    await expect(loadI18n(make({ loaders }))).rejects.toThrow('"en"');
  });

  it('locales queda congelado', async () => {
    const config = make({ detect: false });
    expect(Object.isFrozen((await loadI18n(config)).locales)).toBe(true);
  });
});

describe('loadI18n: origen, pendiente y server action', () => {
  beforeEach(() => {
    jar.cookie = undefined;
    jar.pending = undefined;
    jar.language = null;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const action = <T extends (...args: never[]) => unknown>(fn: T): T =>
    Object.assign(fn, { $$typeof: Symbol.for('react.server.reference') });

  it('el origen es backend cuando resolve responde, también sin sesión', async () => {
    expect((await loadI18n(make({ resolve: async () => 'en' }))).origin).toBe('backend');
    expect((await loadI18n(make({ resolve: async () => undefined }))).origin).toBe('backend');
  });

  it('el origen es fallback cuando resolve falla o vence, y local sin resolve', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const failing = make({
      resolve: async () => {
        throw new Error('boom');
      },
    });
    expect((await loadI18n(failing)).origin).toBe('fallback');
    expect((await loadI18n(make())).origin).toBe('local');
  });

  it('resolveTimeout vale 500 ms por defecto y la llamada se aborta al vencer', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let received: AbortSignal | undefined;
    const loading = loadI18n(
      make({
        resolve: ({ signal }) => {
          received = signal;
          return new Promise<string>(() => undefined);
        },
      })
    );
    await vi.advanceTimersByTimeAsync(499);
    expect(received?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const result = await loading;
    expect(received?.aborted).toBe(true);
    expect(result.origin).toBe('fallback');
    expect(result.locale).toBe('es');
  });

  it('un guardado pendiente manda sin consultar al backend', async () => {
    jar.cookie = 'es';
    jar.pending = 'en';
    const resolve = vi.fn(async () => 'es');
    const result = await loadI18n(make({ resolve }));
    expect(result.locale).toBe('en');
    expect(result.origin).toBe('local');
    expect(resolve).not.toHaveBeenCalled();
  });

  it('un pendiente con un idioma que no existe se ignora', async () => {
    jar.pending = 'xx';
    const resolve = vi.fn(async () => 'en');
    expect((await loadI18n(make({ resolve }))).locale).toBe('en');
    expect(resolve).toHaveBeenCalled();
  });

  it('solo pasa resolve al cliente si es una server action', async () => {
    const plain = async () => 'en';
    expect((await loadI18n(make({ resolve: plain }))).resolve).toBeUndefined();
    const server = action(async () => 'en');
    expect((await loadI18n(make({ resolve: server }))).resolve).toBe(server);
  });

  it('revalidate por defecto es 60 000 ms y se puede desactivar o cambiar', async () => {
    expect((await loadI18n(make())).revalidate).toEqual({ minInterval: 60_000 });
    expect((await loadI18n(make({ revalidate: false }))).revalidate).toBe(false);
    expect((await loadI18n(make({ revalidate: { minInterval: 5_000 } }))).revalidate).toEqual({
      minInterval: 5_000,
    });
  });

  it('devuelve el sameSite de la cookie', async () => {
    const result = await loadI18n(
      make({ persist: { storage: { type: 'cookie', sameSite: 'none' } } as never })
    );
    expect(result.cookie.sameSite).toBe('none');
  });

  it('devuelve dev para el cliente, false por defecto', async () => {
    expect((await loadI18n(make())).dev).toBe(false);
    expect((await loadI18n(make({ dev: true }))).dev).toBe(true);
  });
});
