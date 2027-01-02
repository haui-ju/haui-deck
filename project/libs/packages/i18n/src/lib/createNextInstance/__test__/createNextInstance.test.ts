import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blockCookies } from '../../i18n/__test__/blockCookies';
import { createPersist } from '../../i18n/persist/createPersist';
import { PendingSave } from '../../pendingSave';
import { createNextInstance } from '../index';

const COOKIE = { name: 'locale', maxAge: 60_000, sameSite: 'lax' as const };

const makePending = () =>
  new PendingSave({
    persistence: createPersist({ ...COOKIE, type: 'cookie' }),
    locales: ['es', 'en'],
    onError: () => undefined,
  });

const make = (save?: (locale: string) => Promise<void>) => {
  const refresh = vi.fn();
  const onError = vi.fn();
  const instance = createNextInstance({
    locale: 'es',
    locales: ['es', 'en'],
    defaultLocale: 'es',
    dictionary: { 'products.title': 'Productos' },
    cookie: COOKIE,
    save,
    pending: makePending(),
    refresh,
    onError,
  });
  return { instance, refresh, onError };
};

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const cookieValue = () => document.cookie.split('; ').find(pair => pair.startsWith('locale='));

describe('createNextInstance', () => {
  beforeEach(() => {
    document.cookie = 'locale=; max-age=0; path=/';
    document.cookie = 'locale-pending=; max-age=0; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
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
    await flush();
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

  it('si save falla aplica el idioma igual, lo deja pendiente y avisa', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { instance, refresh, onError } = make(async () => {
      throw new Error('boom');
    });
    expect(await instance.setLocale('en')).toBe(true);
    await flush();
    expect(cookieValue()).toBe('locale=en');
    expect(document.cookie).toContain('locale-pending=en');
    expect(instance.isPending()).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalled();
  });

  it('un save que nunca responde vence a los 10 000 ms y queda pendiente', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { instance, onError } = make(() => new Promise<void>(() => undefined));
    const change = instance.setLocale('en');
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(change).resolves.toBe(true);
    expect(instance.isPending()).toBe(true);
    expect((onError.mock.calls[0][0] as Error).message).toContain('10000');
    vi.useRealTimers();
  });

  it('un guardado que sale bien borra el pendiente', async () => {
    document.cookie = 'locale-pending=en; path=/';
    const { instance } = make(async () => undefined);
    await instance.setLocale('en');
    await flush();
    expect(document.cookie).not.toContain('locale-pending=en');
    expect(instance.isPending()).toBe(false);
  });

  it('retrySave guarda el pendiente y lo borra', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let fail = true;
    const save = async () => {
      if (fail) throw new Error('boom');
    };
    const instance = createNextInstance({
      locale: 'es',
      locales: ['es', 'en'],
      defaultLocale: 'es',
      dictionary: {},
      cookie: COOKIE,
      save,
      pending: new PendingSave({
        persistence: createPersist({ ...COOKIE, type: 'cookie' }),
        locales: ['es', 'en'],
        save,
        onError: () => undefined,
      }),
      refresh: vi.fn(),
    });
    await instance.setLocale('en');
    await flush();
    expect(instance.isPending()).toBe(true);
    expect(await instance.retrySave()).toBe(false);
    fail = false;
    expect(await instance.retrySave()).toBe(true);
    expect(instance.isPending()).toBe(false);
    expect(document.cookie).not.toContain('locale-pending');
  });

  it('sin red escribe la cookie y deja el pendiente pero no refresca ni navega', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const navigate = vi.fn();
    const { instance, refresh } = make(async () => {
      throw new Error('sin red');
    });
    expect(await instance.setLocale('en')).toBe(true);
    await flush();
    expect(cookieValue()).toBe('locale=en');
    expect(instance.isPending()).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('avisa a las demás pestañas de la elección con broadcast, no de applyLocale', async () => {
    const broadcast = vi.fn();
    const instance = createNextInstance({
      locale: 'es',
      locales: ['es', 'en'],
      defaultLocale: 'es',
      dictionary: {},
      cookie: COOKIE,
      pending: makePending(),
      refresh: vi.fn(),
      broadcast,
    });
    await instance.setLocale('en');
    await instance.applyLocale('es');
    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast).toHaveBeenCalledWith('en');
  });

  it('onChoose se llama en cada elección del usuario y adopt no borra el pendiente', async () => {
    const onChoose = vi.fn();
    const pending = makePending();
    pending.mark('en');
    const refresh = vi.fn();
    const instance = createNextInstance({
      locale: 'es',
      locales: ['es', 'en'],
      defaultLocale: 'es',
      dictionary: {},
      cookie: COOKIE,
      pending,
      refresh,
      onChoose,
    });
    instance.adopt('en');
    expect(onChoose).not.toHaveBeenCalled();
    expect(instance.isPending()).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    await instance.setLocale('en');
    expect(onChoose).toHaveBeenCalledTimes(1);
    await instance.applyLocale('es');
    expect(instance.isPending()).toBe(false);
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
      cookie: COOKIE,
      dev: true,
      pending: makePending(),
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
      cookie: COOKIE,
      pending: makePending(),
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
