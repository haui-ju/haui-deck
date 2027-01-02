import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeNetwork, localeChannel } from '../../../__test__/fakeBroadcast';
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

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  clear('locale');
  clear('locale-pending');
});

afterEach(() => {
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

describe('broadcast entre pestañas', () => {
  let net: FakeNetwork;

  beforeEach(() => {
    net = new FakeNetwork();
  });

  const tabbed = (extra: Partial<Config> = {}) => make({ broadcast: net.tab(), ...extra });

  it('setLocale avisa a las demás pestañas y applyLocale no', async () => {
    const i18n = tabbed();
    await settle(i18n);
    const other = net.tab();
    other.record();
    await i18n.setLocale('en');
    await i18n.applyLocale('it');
    expect(other.received).toEqual(['en']);
  });

  it('aplica el idioma que elige otra pestaña sin llamar a save ni avisar de vuelta', async () => {
    const save = vi.fn(async () => undefined);
    const i18n = tabbed({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    const other = net.tab();
    other.record();
    other.post('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
    expect(save).not.toHaveBeenCalled();
    expect(other.received).toEqual([]);
  });

  it('ignora idiomas que no existen, el que ya tiene y mensajes que no son texto', async () => {
    const i18n = tabbed();
    await settle(i18n);
    const other = net.tab();
    other.post('xx');
    other.post('es');
    other.post({ locale: 'en' });
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('es');
  });

  it('lo que elige otra pestaña cuenta como elección: una respuesta tardía no lo pisa', async () => {
    const i18n = tabbed({
      resolve: () => new Promise<string>(resolve => setTimeout(() => resolve('it'), 5_000)),
    });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(600);
    net.tab().post('en');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(i18n.getLocale()).toBe('en');
  });

  it('usa el namespace i18n y un canal por nombre de cookie, sin ":"', async () => {
    const mine = net.tab();
    const i18n = make({
      persist: { storage: { type: 'cookie', name: 'app:idioma' } },
      broadcast: mine,
    });
    await settle(i18n);
    const other = net.tab();
    other.record('app:idioma');
    await i18n.setLocale('en');
    expect(mine.namespaces).toEqual(['i18n']);
    expect(net.sent).toEqual([
      { channel: localeChannel('app:idioma'), data: { locale: 'en', version: expect.any(Object) } },
    ]);
    expect(other.received).toEqual(['en']);
    expect(net.sent[0].channel.split(':')).toHaveLength(2);
  });

  it('dos cookies distintas no mezclan sus pestañas', async () => {
    const first = make({
      persist: { storage: { type: 'cookie', name: 'uno' } },
      broadcast: net.tab(),
    });
    const second = make({
      persist: { storage: { type: 'cookie', name: 'dos' } },
      broadcast: net.tab(),
    });
    await settle(first);
    await settle(second);
    await first.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(second.getLocale()).toBe('es');
    clear('uno');
    clear('dos');
  });

  it('dos instancias con broadcast se sincronizan en las dos direcciones', async () => {
    const first = tabbed();
    const second = tabbed();
    await settle(first);
    await settle(second);
    await first.setLocale('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(second.getLocale()).toBe('en');
    await second.setLocale('it');
    await vi.advanceTimersByTimeAsync(0);
    expect(first.getLocale()).toBe('it');
  });

  it('cuando un reintento guarda el pendiente avisa a las otras pestañas', async () => {
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValue(undefined);
    const i18n = tabbed({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    const other = net.tab();
    await i18n.setLocale('en');
    other.record();
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.isPending()).toBe(true);
    other.received.length = 0;
    expect(await i18n.retrySave()).toBe(true);
    expect(other.received).toEqual(['en']);
  });

  it('sin broadcast cada pestaña va por su cuenta y no abre nada', async () => {
    const mine = net.tab();
    const i18n = make();
    await settle(i18n);
    await i18n.setLocale('en');
    net.tab().post('it');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
    expect(net.sent).toEqual([
      { channel: localeChannel(), data: { locale: 'it', version: expect.any(Object) } },
    ]);
    expect(mine.open()).toBe(0);
  });

  it('un broadcast que lanza no rompe el cambio de idioma', async () => {
    const broken = {
      in: () => {
        throw new Error('sin canal');
      },
    };
    const i18n = make({ broadcast: broken });
    await settle(i18n);
    expect(await i18n.setLocale('en')).toBe(true);
  });

  it('dispose deja de escuchar y de responder', async () => {
    const mine = net.tab();
    const i18n = make({ broadcast: mine });
    await settle(i18n);
    expect(mine.open()).toBe(2);
    i18n.dispose();
    expect(mine.open()).toBe(0);
  });
});

describe('una pestaña nueva pregunta el idioma a las otras', () => {
  let net: FakeNetwork;

  beforeEach(() => {
    net = new FakeNetwork();
  });

  const opened = (extra: Partial<Config> = {}) => make({ broadcast: net.tab(), ...extra });

  it('aplica el idioma que responde otra pestaña', async () => {
    const other = net.tab();
    other.answering(() => 'en');
    const i18n = opened();
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(0);
    expect(net.asked).toEqual([localeChannel()]);
    expect(i18n.getLocale()).toBe('en');
    expect(jar()).toContain('locale=en');
  });

  it('responde a las preguntas de otras pestañas con su idioma actual', async () => {
    const i18n = opened();
    await settle(i18n);
    await i18n.setLocale('it');
    expect(await net.tab().ask()).toBe('it');
  });

  it('dos pestañas nuevas se ponen de acuerdo con la que ya estaba abierta', async () => {
    const first = opened();
    await settle(first);
    await first.setLocale('en');
    const second = opened();
    await settle(second);
    await vi.advanceTimersByTimeAsync(0);
    expect(second.getLocale()).toBe('en');
  });

  it('una respuesta que no es un idioma válido se ignora', async () => {
    const other = net.tab();
    other.answering(() => 'xx');
    const i18n = opened();
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('es');
    other.answering(() => 42);
    const again = opened();
    await settle(again);
    await vi.advanceTimersByTimeAsync(0);
    expect(again.getLocale()).toBe('es');
  });

  it('sin otras pestañas o sin respuesta no cambia nada', async () => {
    const i18n = opened();
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(i18n.getLocale()).toBe('es');
  });

  it('si el backend respondió, el idioma de otra pestaña no lo pisa y no se pregunta', async () => {
    const other = net.tab();
    other.answering(() => 'en');
    const i18n = opened({ resolve: async () => 'it' });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
    expect(net.asked).toEqual([]);
  });

  it('si resolve no devolvió nada (sin sesión) sí se pregunta', async () => {
    const other = net.tab();
    other.answering(() => 'en');
    const i18n = opened({ resolve: async () => null });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
  });

  it('un guardado pendiente no se pisa con la respuesta', async () => {
    document.cookie = 'locale-pending=it; path=/';
    const save = vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));
    const other = net.tab();
    other.answering(() => 'en');
    const i18n = opened({ persist: { storage: 'cookie', save } });
    await settle(i18n);
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
  });

  it('la elección del usuario mientras espera la respuesta no se pisa', async () => {
    const other = net.tab();
    other.answering(() => new Promise<string>(resolve => setTimeout(() => resolve('en'), 200)));
    const i18n = opened();
    await settle(i18n);
    await i18n.setLocale('it');
    await vi.advanceTimersByTimeAsync(500);
    expect(i18n.getLocale()).toBe('it');
  });

  it('una respuesta que llega después de dispose no hace nada', async () => {
    const other = net.tab();
    other.answering(() => new Promise<string>(resolve => setTimeout(() => resolve('en'), 2_000)));
    const i18n = opened();
    await settle(i18n);
    i18n.dispose();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(i18n.getLocale()).toBe('es');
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
