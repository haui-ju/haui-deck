import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBroadcastChannel, installFakeChannel } from '../../../__test__/fakeBroadcastChannel';
import { createI18n } from '../createI18n';
import type { Config } from '@typings/i18n.type';
import { loadScopes } from '@lib/loadScopes';

const es = { title: 'Productos' } as const;
const en = { title: 'Products' } as const;
const it_ = { title: 'Prodotti' } as const;

const loaders = {
  es: { '': es },
  en: () => loadScopes({ '': async () => ({ default: en }) }),
  it: () => loadScopes({ '': async () => ({ default: it_ }) }),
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

const jar = () => document.cookie;

const setVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
};

const comeBack = async () => {
  setVisibility('visible');
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
};

const settle = async (i18n: ReturnType<typeof make>) => {
  const starting = i18n.ready();
  await vi.advanceTimersByTimeAsync(500);
  await starting;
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
  vi.unstubAllGlobals();
});

describe('idioma inicial con resolve', () => {
  it('la respuesta del backend manda sobre la cookie y se escribe en ella', async () => {
    document.cookie = 'locale=es; path=/';
    const i18n = make({ resolve: async () => 'en' });
    await settle(i18n);
    expect(i18n.getLocale()).toBe('en');
    expect(jar()).toContain('locale=en');
  });

  it('resolveTimeout vale 500 ms por defecto: vence y pinta con la cookie', async () => {
    document.cookie = 'locale=en; path=/';
    const i18n = make({
      resolve: () => new Promise<string>(resolve => setTimeout(() => resolve('it'), 2_000)),
    });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(499);
    let done = false;
    void starting.then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await starting;
    expect(i18n.getLocale()).toBe('en');
  });

  it('la respuesta tardía se aplica y escribe la cookie', async () => {
    document.cookie = 'locale=en; path=/';
    const i18n = make({
      resolve: () => new Promise<string>(resolve => setTimeout(() => resolve('it'), 2_000)),
    });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(1_600);
    expect(i18n.getLocale()).toBe('it');
    expect(jar()).toContain('locale=it');
  });

  it('un backend que falla: cookie primero y reintenta a 1 s aplicando su respuesta', async () => {
    document.cookie = 'locale=en; path=/';
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValue('it');
    const onError = vi.fn();
    const i18n = make({ resolve, onError });
    await settle(i18n);
    expect(i18n.getLocale()).toBe('en');
    expect(resolve).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(499);
    expect(resolve).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(i18n.getLocale()).toBe('it');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('reintenta a 1 s y a 3 s más y se rinde: queda con la cookie', async () => {
    document.cookie = 'locale=en; path=/';
    const resolve = vi.fn<() => Promise<string>>().mockRejectedValue(new Error('caído'));
    const onError = vi.fn();
    const i18n = make({ resolve, onError });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(1_000);
    await vi.advanceTimersByTimeAsync(3_000);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(resolve).toHaveBeenCalledTimes(3);
    expect(onError).toHaveBeenCalledTimes(3);
    expect(i18n.getLocale()).toBe('en');
  });

  it('si el usuario elige otro idioma el reintento no lo pisa', async () => {
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValue('it');
    const i18n = make({ resolve });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(i18n.getLocale()).toBe('en');
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('un backend sin sesión (undefined) no se reintenta', async () => {
    const resolve = vi.fn(async () => undefined);
    const i18n = make({ resolve });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(resolve).toHaveBeenCalledTimes(1);
  });
});

describe('guardado pendiente', () => {
  const down = () => vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));

  it('si save falla aplica el idioma, escribe la cookie de pendiente y expone pending', async () => {
    const save = down();
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    const listener = vi.fn();
    i18n.subscribe(listener);
    expect(i18n.isPending()).toBe(false);
    expect(await i18n.setLocale('en')).toBe(true);
    expect(i18n.getLocale()).toBe('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.isPending()).toBe(true);
    expect(jar()).toContain('locale-pending=en');
    expect(jar()).toContain('locale=en');
    expect(listener).toHaveBeenCalled();
  });

  it('reintenta a 2 s, 10 s y 30 s y al guardar borra el pendiente', async () => {
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('x'))
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(save).toHaveBeenCalledTimes(2);
    expect(i18n.isPending()).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(save).toHaveBeenCalledTimes(3);
    expect(i18n.isPending()).toBe(false);
    expect(jar()).not.toContain('locale-pending=en');
  });

  it('retrySave fuerza el reintento y dice si quedó guardado', async () => {
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('x'))
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(await i18n.retrySave()).toBe(false);
    expect(await i18n.retrySave()).toBe(true);
    expect(i18n.isPending()).toBe(false);
  });

  it('al volver la red (online) reintenta', async () => {
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    expect(i18n.isPending()).toBe(false);
  });

  it('un save que vence saveTimeout también queda pendiente y el idioma se aplica', async () => {
    const i18n = make({
      saveTimeout: 100,
      persist: { storage: 'cookie', save: () => new Promise<void>(() => undefined) },
    });
    await settle(i18n);
    const change = i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(100);
    expect(await change).toBe(true);
    expect(i18n.getLocale()).toBe('en');
    expect(i18n.isPending()).toBe(true);
  });

  it('en la próxima carga manda el pendiente, no consulta al backend y reintenta guardar', async () => {
    document.cookie = 'locale=en; path=/';
    document.cookie = 'locale-pending=en; path=/';
    const resolve = vi.fn(async () => 'es');
    const save = vi.fn(async () => undefined);
    const i18n = make({ resolve, persist: { storage: 'cookie', save } });
    await settle(i18n);
    expect(i18n.getLocale()).toBe('en');
    expect(resolve).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith('en');
    expect(i18n.isPending()).toBe(false);
  });

  it('mientras haya pendiente resolve no lo pisa (ni la respuesta tardía)', async () => {
    document.cookie = 'locale-pending=en; path=/';
    const save = down();
    const resolve = vi.fn(async () => 'es');
    const i18n = make({ resolve, persist: { storage: 'cookie', save } });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(resolve).not.toHaveBeenCalled();
    expect(i18n.getLocale()).toBe('en');
  });

  it('un pendiente con un idioma que no existe se ignora', async () => {
    document.cookie = 'locale-pending=xx; path=/';
    const i18n = make({ resolve: async () => 'it' });
    await settle(i18n);
    expect(i18n.getLocale()).toBe('it');
  });

  it('elegir otro idioma cancela los reintentos del anterior y guarda el nuevo', async () => {
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await i18n.setLocale('it');
    expect(i18n.isPending()).toBe(false);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith('it');
  });

  it('applyLocale borra el pendiente porque manda el backend', async () => {
    const i18n = make({ persist: { storage: 'cookie', save: down() } });
    await settle(i18n);
    await i18n.setLocale('en');
    await i18n.applyLocale('it');
    expect(i18n.isPending()).toBe(false);
    expect(jar()).not.toContain('locale-pending=en');
  });

  it('el pendiente usa el mismo almacenamiento que el idioma', async () => {
    localStorage.clear();
    const i18n = make({ persist: { storage: 'localStorage', save: down() } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(localStorage.getItem('locale-pending')).toBe('en');
    localStorage.clear();
  });
});

describe('revalidación al volver a la pestaña', () => {
  it('vuelve a consultar resolve como mucho una vez por minuto y aplica el idioma nuevo', async () => {
    let answer = 'es';
    const resolve = vi.fn(async () => answer);
    const i18n = make({ resolve });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(30_000);
    answer = 'en';
    await comeBack();
    expect(resolve).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_000);
    await comeBack();
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(i18n.getLocale()).toBe('en');
    expect(jar()).toContain('locale=en');
    await comeBack();
    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it('minInterval se puede cambiar y false lo desactiva', async () => {
    const resolve = vi.fn(async () => 'es');
    const watched = make({ resolve, revalidate: { minInterval: 5_000 } });
    await settle(watched);
    await vi.advanceTimersByTimeAsync(5_000);
    await comeBack();
    expect(resolve).toHaveBeenCalledTimes(2);
    const off = vi.fn(async () => 'es');
    await settle(make({ resolve: off, revalidate: false }));
    await vi.advanceTimersByTimeAsync(600_000);
    await comeBack();
    expect(off).toHaveBeenCalledTimes(1);
  });

  it('no consulta con un guardado pendiente', async () => {
    const resolve = vi.fn(async () => 'it');
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const i18n = make({ resolve, persist: { storage: 'cookie', save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(60_000);
    resolve.mockClear();
    await comeBack();
    expect(resolve).not.toHaveBeenCalled();
    expect(i18n.getLocale()).toBe('en');
  });

  it('si el usuario elige otro idioma mientras consulta, no se pisa', async () => {
    let release: (value: string) => void = () => undefined;
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('es')
      .mockImplementation(
        () =>
          new Promise<string>(done => {
            release = done;
          })
      );
    const i18n = make({ resolve });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(60_000);
    await comeBack();
    await i18n.setLocale('en');
    release('it');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
  });

  it('un fallo de resolve al volver se avisa a onError sin cambiar el idioma', async () => {
    const onError = vi.fn();
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('en')
      .mockRejectedValue(new Error('caído'));
    const i18n = make({ resolve, onError });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(60_000);
    await comeBack();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(i18n.getLocale()).toBe('en');
  });

  it('un resolve sin sesión al volver no cambia nada', async () => {
    const resolve = vi.fn<() => Promise<string | undefined>>().mockResolvedValueOnce('en');
    resolve.mockResolvedValue(undefined);
    const i18n = make({ resolve });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(60_000);
    await comeBack();
    expect(i18n.getLocale()).toBe('en');
  });

  it('sin resolve no escucha la pestaña', async () => {
    const add = vi.spyOn(document, 'addEventListener');
    await settle(make());
    expect(add).not.toHaveBeenCalledWith('visibilitychange', expect.anything());
  });
});

describe('BroadcastChannel entre pestañas', () => {
  const peer = () => new FakeBroadcastChannel('haui-i18n:locale');

  it('setLocale avisa a las demás pestañas y applyLocale no', async () => {
    const i18n = make();
    await settle(i18n);
    const other = peer();
    const received = vi.fn();
    other.onmessage = event => received(event.data);
    await i18n.setLocale('en');
    await i18n.applyLocale('it');
    expect(received).toHaveBeenCalledTimes(1);
    expect(received).toHaveBeenCalledWith('en');
  });

  it('aplica el idioma que elige otra pestaña sin llamar a save ni avisar de vuelta', async () => {
    const save = vi.fn(async () => undefined);
    const i18n = make({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    const other = peer();
    const echoed = vi.fn();
    other.onmessage = event => echoed(event.data);
    other.postMessage('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
    expect(save).not.toHaveBeenCalled();
    expect(echoed).not.toHaveBeenCalled();
  });

  it('ignora idiomas que no existen y el que ya tiene', async () => {
    const i18n = make();
    await settle(i18n);
    const other = peer();
    other.postMessage('xx');
    other.postMessage('es');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('es');
  });

  it('lo que elige otra pestaña cuenta como elección: una respuesta tardía no lo pisa', async () => {
    const i18n = make({
      resolve: () => new Promise<string>(resolve => setTimeout(() => resolve('it'), 5_000)),
    });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(600);
    peer().postMessage('en');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(i18n.getLocale()).toBe('en');
  });

  it('usa el nombre de la cookie en el canal', async () => {
    const i18n = make({ persist: { storage: { type: 'cookie', name: 'idioma' } } });
    await settle(i18n);
    const names = FakeBroadcastChannel.instances.map(channel => channel.name);
    expect(names).toContain('haui-i18n:idioma');
  });

  it('sin BroadcastChannel todo sigue funcionando', async () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const i18n = make();
    await settle(i18n);
    expect(await i18n.setLocale('en')).toBe(true);
  });
});

describe('cookie sameSite', () => {
  it('escribe SameSite=None; Secure y lo usa también en el pendiente', async () => {
    const writes: string[] = [];
    vi.spyOn(document, 'cookie', 'set').mockImplementation(value => {
      writes.push(value);
    });
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const i18n = make({ persist: { storage: { type: 'cookie', sameSite: 'none' }, save } });
    await settle(i18n);
    await i18n.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(writes.filter(write => write.includes('SameSite=None; Secure'))).toHaveLength(2);
    expect(writes.some(write => write.startsWith('locale-pending=en;'))).toBe(true);
  });

  it('con dev true escribe SameSite=Lax sin Secure', async () => {
    const writes: string[] = [];
    vi.spyOn(document, 'cookie', 'set').mockImplementation(value => {
      writes.push(value);
    });
    const i18n = make({ persist: { storage: { type: 'cookie', sameSite: 'none' } }, dev: true });
    await settle(i18n);
    await i18n.setLocale('en');
    expect(writes.some(write => write.includes('SameSite=Lax'))).toBe(true);
    expect(writes.some(write => write.includes('Secure'))).toBe(false);
  });
});
