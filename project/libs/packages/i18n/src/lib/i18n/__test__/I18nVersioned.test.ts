import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeNetwork } from '../../../__test__/fakeBroadcast';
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

const settle = async (i18n: ReturnType<typeof make>) => {
  const starting = i18n.ready();
  await vi.advanceTimersByTimeAsync(500);
  await starting;
};

const older = () => ({
  wall: Math.floor(performance.timeOrigin + performance.now()) - 5,
  counter: 0,
  tab: 'otra',
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  clear('locale');
  clear('locale-pending');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('React: mensajes de idioma versionados', () => {
  it('publica { locale, version } y la versión sube con cada elección', async () => {
    const net = new FakeNetwork();
    const i18n = make({ broadcast: net.tab() });
    await settle(i18n);
    await i18n.setLocale('en');
    await i18n.setLocale('it');
    const [first, second] = net.sent.map(item => item.data as { locale: string; version: never });
    expect(first?.locale).toBe('en');
    expect(second?.locale).toBe('it');
    expect(first?.version).toEqual({
      wall: expect.any(Number),
      counter: expect.any(Number),
      tab: expect.any(String),
    });
    expect(second?.version).not.toEqual(first?.version);
  });

  it('un mensaje con una versión más vieja que mi elección se ignora', async () => {
    const net = new FakeNetwork();
    const i18n = make({ broadcast: net.tab() });
    await settle(i18n);
    await i18n.setLocale('en');
    net.tab().postRaw({ locale: 'it', version: older() });
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
  });

  it('un mensaje con una versión mayor se aplica aunque el idioma sea el que ya tengo', async () => {
    const net = new FakeNetwork();
    const i18n = make({ broadcast: net.tab() });
    await settle(i18n);
    await i18n.setLocale('en');
    const other = net.tab();
    other.post('en');
    other.post('it');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
    net.tab().postRaw({ locale: 'en', version: older() });
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
  });

  it('dos pestañas que eligen a la vez con mensajes cruzados acaban en el mismo idioma', async () => {
    const net = new FakeNetwork();
    const queue: (() => void)[] = [];
    const delayed = (tab: ReturnType<FakeNetwork['tab']>) => {
      const scope = tab.in('i18n');
      return {
        in: () => ({
          ...scope,
          send: (channel: string, data: unknown) => {
            for (const peer of net.tabs) {
              if (peer === tab) continue;
              for (const listener of peer.listeners.get(`i18n:${channel}`) ?? []) {
                queue.push(() => listener(structuredClone(data)));
              }
            }
          },
        }),
      };
    };
    const a = make({ broadcast: delayed(net.tab()) });
    const b = make({ broadcast: delayed(net.tab()) });
    await settle(a);
    await settle(b);
    await Promise.all([a.setLocale('en'), b.setLocale('it')]);
    for (const deliver of queue.splice(0).reverse()) deliver();
    await vi.advanceTimersByTimeAsync(0);
    expect(a.getLocale()).toBe(b.getLocale());
  });

  it.each([
    ['sin versión', undefined],
    ['con wall decimal', { wall: 1.5, counter: 0, tab: 'x' }],
    ['con wall negativo', { wall: -1, counter: 0, tab: 'x' }],
    ['con wall 10 minutos en el futuro', { wall: Date.now() + 10 * 60_000, counter: 0, tab: 'x' }],
    ['con counter negativo', { wall: 1, counter: -3, tab: 'x' }],
    ['sin tab', { wall: 1, counter: 0 }],
    ['que es un número', 7],
  ])('rechaza un mensaje %s', async (_name, version) => {
    const net = new FakeNetwork();
    const i18n = make({ broadcast: net.tab() });
    await settle(i18n);
    net.tab().postRaw({ locale: 'en', version });
    net.tab().postRaw('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('es');
  });

  it('un mensaje rechazado no adelanta el reloj: el siguiente válido se aplica', async () => {
    const net = new FakeNetwork();
    const i18n = make({ broadcast: net.tab() });
    await settle(i18n);
    const other = net.tab();
    other.postRaw({
      locale: 'it',
      version: { wall: Date.now() + 10 * 60_000, counter: 0, tab: 'x' },
    });
    other.post('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
  });

  it('responde a ask con { locale, version } y la pestaña nueva solo aplica respuestas con versión', async () => {
    const net = new FakeNetwork();
    const first = make({ broadcast: net.tab() });
    await settle(first);
    await first.setLocale('en');
    const answer = (await net.tab().askRaw()) as { locale: string; version: unknown };
    expect(answer.locale).toBe('en');
    expect(answer.version).toEqual({
      wall: expect.any(Number),
      counter: expect.any(Number),
      tab: expect.any(String),
    });
    const second = make({ broadcast: net.tab() });
    await settle(second);
    expect(second.getLocale()).toBe('en');

    clear('locale');
    const hostile = new FakeNetwork();
    hostile.tab().answeringRaw(() => ({ locale: 'it' }));
    const third = make({ broadcast: hostile.tab() });
    await settle(third);
    expect(third.getLocale()).toBe('es');
  });

  it('la respuesta tardía del backend no pisa una elección más nueva', async () => {
    let answer: (locale: string) => void = () => undefined;
    const resolve = () => new Promise<string>(done => (answer = done));
    const i18n = make({ resolve, resolveTimeout: 100 });
    const starting = i18n.ready();
    await vi.advanceTimersByTimeAsync(150);
    await starting;
    await i18n.setLocale('it');
    answer('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
  });
});

describe('React: cambiar de idioma sin red queda pendiente', () => {
  const offline = (value: boolean) =>
    vi.stubGlobal('navigator', { ...globalThis.navigator, onLine: value, languages: [] });

  const flaky = () => {
    let failing = true;
    const load = vi.fn(async () => {
      if (failing) throw new TypeError('Failed to fetch dynamically imported module');
      return { default: en };
    });
    return {
      load,
      recover: () => {
        failing = false;
      },
      loaders: { ...loaders, en: () => loadScopes({ '': load }) },
    };
  };

  it('reintenta al volver la red y aplica el idioma elegido', async () => {
    const net = new FakeNetwork();
    const other = net.tab();
    other.record();
    const save = vi.fn(async () => undefined);
    const bundle = flaky();
    const i18n = make({
      loaders: bundle.loaders,
      persist: { storage: 'cookie', save },
      broadcast: net.tab(),
    });
    await settle(i18n);
    offline(false);
    expect(await i18n.setLocale('en')).toBe(false);
    expect(i18n.getLocale()).toBe('es');
    bundle.recover();
    offline(true);
    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
    expect(save).toHaveBeenCalledWith('en');
    expect(other.received).toEqual(['en']);
  });

  it('reintenta también por un fallo de red con el navegador en línea', async () => {
    const bundle = flaky();
    const i18n = make({ loaders: bundle.loaders });
    await settle(i18n);
    expect(await i18n.setLocale('en')).toBe(false);
    bundle.recover();
    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('en');
  });

  it('si el usuario elige otro idioma mientras tanto, no se aplica el viejo', async () => {
    const bundle = flaky();
    const i18n = make({ loaders: bundle.loaders });
    await settle(i18n);
    expect(await i18n.setLocale('en')).toBe(false);
    expect(await i18n.setLocale('it')).toBe(true);
    bundle.recover();
    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('it');
  });

  it('un error que no es de red no se reintenta y dispose cancela la espera', async () => {
    const broken = vi.fn(async () => {
      throw new Error('diccionario roto');
    });
    const failing = make({ loaders: { ...loaders, en: () => loadScopes({ '': broken }) } });
    await settle(failing);
    expect(await failing.setLocale('en')).toBe(false);
    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(broken).toHaveBeenCalledTimes(1);

    const bundle = flaky();
    const i18n = make({ loaders: bundle.loaders });
    await settle(i18n);
    expect(await i18n.setLocale('en')).toBe(false);
    i18n.dispose();
    bundle.recover();
    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.getLocale()).toBe('es');
  });
});
