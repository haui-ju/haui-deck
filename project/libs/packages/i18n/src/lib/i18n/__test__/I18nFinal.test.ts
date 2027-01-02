import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBroadcastChannel, installFakeChannel } from '../../../__test__/fakeBroadcastChannel';
import { createI18n } from '../createI18n';
import type { Config, Dictionary } from '@typings/i18n.type';

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const never = () => new Promise<Dictionary>(() => undefined);

const after = (ms: number, dictionary: Dictionary) => () => sleep(ms).then(() => dictionary);

const loaders = {
  es: async () => ({ title: 'Productos' }),
  en: async () => ({ title: 'Products' }),
  it: async () => ({ title: 'Prodotti' }),
};

const make = (extra: Partial<Config> = {}) =>
  createI18n({
    locales: ['es', 'en', 'it'],
    defaultLocale: 'es',
    loaders,
    detect: false,
    persist: 'cookie',
    ...extra,
  });

const clear = (name: string) => {
  document.cookie = `${name}=; path=/; max-age=0`;
};

const settle = async (i18n: ReturnType<typeof make>) => {
  const starting = i18n.ready();
  await vi.advanceTimersByTimeAsync(500);
  await starting;
};

const comeBack = async () => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
};

let restore: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  clear('locale');
  clear('locale-pending');
  restore = installFakeChannel();
});

afterEach(() => {
  restore();
  Reflect.deleteProperty(document, 'visibilityState');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('cambio optimista', () => {
  it('un save que nunca resuelve no retrasa el cambio: la UI cambia al cargar el diccionario', async () => {
    const i18n = make({
      persist: { storage: 'cookie', save: () => new Promise<void>(() => undefined) },
    });
    await settle(i18n);
    const change = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(await change).toBe(true);
    expect(i18n.getLocale()).toBe('en');
    expect(document.cookie).toContain('locale=en');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(i18n.isPending()).toBe(true);
  });
});

describe('carga tardía', () => {
  it('un bundle que llega después de loadTimeout se aplica si el usuario no eligió otro', async () => {
    const i18n = make({ loaders: { ...loaders, en: after(30_000, { title: 'Products' }) } });
    await settle(i18n);
    const change = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await change).toBe(false);
    expect(i18n.getLocale()).toBe('es');
    await vi.advanceTimersByTimeAsync(25_000);
    expect(i18n.getLocale()).toBe('en');
    expect(i18n.getDictionary()).toEqual({ title: 'Products' });
  });

  it('si el usuario eligió otro idioma mientras tanto, la carga tardía no lo pisa', async () => {
    const i18n = make({ loaders: { ...loaders, en: after(30_000, { title: 'Products' }) } });
    await settle(i18n);
    const slow = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(5_000);
    await slow;
    await i18n.setLocale('it');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(i18n.getLocale()).toBe('it');
  });

  it('una carga vencida no se reutiliza colgada: el siguiente intento vuelve a pedirla', async () => {
    const enLoader = vi
      .fn<() => Promise<Dictionary>>()
      .mockImplementationOnce(never)
      .mockResolvedValue({ title: 'Products' });
    const i18n = make({ loaders: { ...loaders, en: enLoader } });
    await settle(i18n);
    const first = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await first).toBe(false);
    expect(await i18n.setLocale('en')).toBe(true);
    expect(enLoader).toHaveBeenCalledTimes(2);
    expect(i18n.getLocale()).toBe('en');
  });
});

describe('guardado pendiente y cola', () => {
  it('un reintento lento no pisa una elección posterior: el backend queda con la última', async () => {
    const calls: string[] = [];
    let backend = '';
    const save = async (locale: string) => {
      calls.push(locale);
      if (calls.length === 1) throw new Error('caído');
      if (calls.length === 2) await sleep(5_000);
      else await sleep(10);
      backend = locale;
    };
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(calls).toEqual(['en', 'en']);
    await i18n.setLocale('it');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(backend).toBe('it');
    expect(i18n.getLocale()).toBe('it');
    expect(i18n.isPending()).toBe(false);
  });

  it('cuando un reintento guarda, avisa por el canal y las otras pestañas dejan de estar pendientes', async () => {
    let fail = true;
    const save = async () => {
      if (fail) throw new Error('caído');
    };
    const persist = { storage: 'cookie', save } as const;
    const tabA = make({ persist });
    const tabB = make({ persist, resolve: async () => 'en' });
    await settle(tabA);
    await settle(tabB);
    await tabA.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(tabB.isPending()).toBe(true);
    fail = false;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(tabA.isPending()).toBe(false);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(tabB.isPending()).toBe(false);
    await comeBack();
    expect(tabB.getLocale()).toBe('en');
  });

  it('clearPending borra el pendiente y detiene los reintentos', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.isPending()).toBe(true);
    i18n.clearPending();
    expect(i18n.isPending()).toBe(false);
    expect(document.cookie).not.toContain('locale-pending');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('elegir el idioma que ya se está reintentando no repite el guardado en curso', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>();
    save.mockRejectedValueOnce(new Error('caído')).mockImplementation(() => sleep(3_000));
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(save).toHaveBeenCalledTimes(2);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(save).toHaveBeenCalledTimes(2);
    expect(i18n.isPending()).toBe(false);
  });
});

describe('ready', () => {
  it('con el idioma decidido y los dos cargadores colgados espera loadTimeout, no el doble', async () => {
    const i18n = make({
      resolve: async () => 'en',
      loaders: { ...loaders, en: never, es: never },
    });
    const starting = i18n.ready();
    let done = false;
    void starting.then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(5_100);
    expect(done).toBe(true);
    expect(i18n.getLocale()).toBe('es');
  });
});

describe('dispose', () => {
  it('cierra el canal y quita los listeners de visibilitychange de cada instancia', async () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const instances = Array.from({ length: 50 }, () => make({ resolve: async () => 'es' }));
    for (const instance of instances) await settle(instance);
    const visibility = (spy: typeof added) =>
      spy.mock.calls.filter(([type]) => type === 'visibilitychange').length;
    expect(visibility(added)).toBe(50);
    expect(FakeBroadcastChannel.instances.filter(channel => !channel.closed)).toHaveLength(50);
    for (const instance of instances) instance.dispose();
    expect(visibility(removed)).toBe(50);
    expect(FakeBroadcastChannel.instances.filter(channel => !channel.closed)).toHaveLength(0);
  });

  it('detiene los reintentos del guardado pendiente', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    i18n.dispose();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe('consola con red lenta', () => {
  const slow = () => new Promise<string>(() => undefined);

  it('el vencimiento de resolveTimeout va a onError pero no a console.error sin dev', async () => {
    const onError = vi.fn();
    const i18n = make({ resolve: slow, onError });
    await settle(i18n);
    expect(onError).toHaveBeenCalledTimes(1);
    expect((onError.mock.calls[0][0] as Error).message).toContain('resolveTimeout');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('con dev true también va a console.error', async () => {
    const i18n = make({ resolve: slow, dev: true });
    await settle(i18n);
    expect(console.error).toHaveBeenCalledTimes(1);
  });
});
