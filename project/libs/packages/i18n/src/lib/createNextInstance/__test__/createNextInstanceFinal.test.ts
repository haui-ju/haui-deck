import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPersist } from '../../i18n/persist/createPersist';
import { NextSync } from '../../nextSync';
import { createNextInstance } from '../index';

const COOKIE = { name: 'locale', maxAge: 60_000, sameSite: 'lax' as const };
const LOCALES = ['es', 'en', 'fr'];

const DELAYS: Record<string, number> = { en: 3_000, fr: 10, es: 0 };

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const cookieValue = () => document.cookie.split('; ').find(pair => pair.startsWith('locale='));

const make = (save: (locale: string) => Promise<void>) => {
  const sync = new NextSync({
    persistence: createPersist({ ...COOKIE, type: 'cookie' }),
    locales: LOCALES,
  });
  const refresh = vi.fn();
  const broadcast = vi.fn();
  const instance = createNextInstance({
    locale: 'es',
    locales: LOCALES,
    defaultLocale: 'es',
    dictionary: {},
    cookie: COOKIE,
    save,
    pending: sync.pending,
    queue: sync.queue,
    onChoose: sync.choose,
    current: sync.latest,
    refresh,
    broadcast,
  });
  sync.update({ locale: 'es', locales: LOCALES, save, instance });
  return { instance, sync, refresh, broadcast };
};

describe('createNextInstance: elecciones seguidas', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    document.cookie = 'locale=; max-age=0; path=/';
    document.cookie = 'locale-pending=; max-age=0; path=/';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('gana el último clic: cookie final, refresh por elección y backend en orden', async () => {
    let backend = '';
    const save = async (locale: string) => {
      await sleep(DELAYS[locale]);
      backend = locale;
    };
    const { instance, refresh } = make(save);
    await instance.setLocale('en');
    await instance.setLocale('fr');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(cookieValue()).toBe('locale=fr');
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(backend).toBe('fr');
    expect(instance.isPending()).toBe(false);
  });

  it('aplica enseguida, sin esperar a un save lento', async () => {
    const { instance, refresh } = make(() => sleep(60_000));
    expect(await instance.setLocale('en')).toBe(true);
    expect(cookieValue()).toBe('locale=en');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('normaliza el idioma como matchLocale', async () => {
    const { instance } = make(async () => undefined);
    expect(await instance.setLocale('EN')).toBe(true);
    expect(cookieValue()).toBe('locale=en');
    expect(await instance.applyLocale('FR')).toBe(true);
    expect(cookieValue()).toBe('locale=fr');
    expect(await instance.setLocale('xx')).toBe(false);
  });

  it('el reintento del pendiente no repite el guardado de la elección en curso', async () => {
    const save = vi.fn((locale: string) => sleep(DELAYS[locale]));
    const { instance, sync } = make(save);
    await instance.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    sync.pending.mark('en');
    const retry = instance.retrySave();
    await vi.advanceTimersByTimeAsync(3_000);
    await retry;
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('un fallo avisa por el canal una segunda vez para que las otras pestañas se enteren del pendiente', async () => {
    const { instance, broadcast } = make(async () => {
      throw new Error('caído');
    });
    await instance.setLocale('en');
    expect(broadcast).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(instance.isPending()).toBe(true);
    expect(broadcast).toHaveBeenCalledTimes(2);
  });

  it('clearPending borra el pendiente, detiene los reintentos y descarta el guardado en curso', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const { instance } = make(save);
    await instance.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(instance.isPending()).toBe(true);
    instance.clearPending();
    expect(instance.isPending()).toBe(false);
    expect(document.cookie).not.toContain('locale-pending');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
