import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeNetwork } from '../../../../../__test__/fakeBroadcast';
import { createPersist } from '@lib/createPersist';
import { NextSync } from '../index';

const LOCALES = ['es', 'en', 'fr'];

const cookie = () => createPersist({ type: 'cookie', sameSite: 'lax' }).read();

const comeBack = async () => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
};

const setup = (locale = 'es') => {
  const adopt = vi.fn();
  const sync = new NextSync({
    persistence: createPersist({ type: 'cookie', sameSite: 'lax' }),
    locales: LOCALES,
  });
  const resolve = vi.fn(async () => 'en');
  const snapshot = { locale, locales: LOCALES, resolve, instance: { adopt } };
  sync.update(snapshot as never);
  return { sync, adopt, resolve, snapshot };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  document.cookie = 'locale=; max-age=0; path=/';
  document.cookie = 'locale-pending=; max-age=0; path=/';
});

afterEach(() => {
  Reflect.deleteProperty(document, 'visibilityState');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('NextSync: wanted caduca si el refresco se pierde', () => {
  it('una respuesta de resolve con el idioma elegido se aplica tras la caducidad', async () => {
    const { sync, adopt, resolve } = setup('es');
    const stop = sync.start({
      cookieName: 'locale',
      resolves: true,
      origin: 'backend',
      interval: 1000,
    });
    sync.choose('en');
    await vi.advanceTimersByTimeAsync(11_000);
    await comeBack();
    expect(resolve).toHaveBeenCalled();
    expect(adopt).toHaveBeenCalledWith('en');
    stop();
  });

  it('antes de caducar sigue ignorando lo que ya va hacia el idioma elegido', async () => {
    const { sync, adopt, resolve } = setup('es');
    const stop = sync.start({
      cookieName: 'locale',
      resolves: true,
      origin: 'backend',
      interval: 1000,
    });
    sync.choose('en');
    await vi.advanceTimersByTimeAsync(5_000);
    await comeBack();
    expect(resolve).toHaveBeenCalled();
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('un mensaje de otra pestaña con el idioma elegido se aplica tras la caducidad', async () => {
    const { sync, adopt } = setup('es');
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    sync.choose('en');
    await vi.advanceTimersByTimeAsync(11_000);
    net.tab().post('en');
    expect(adopt).toHaveBeenCalledWith('en');
    stop();
  });

  it('reconcile con el backend vuelve a corregir la cookie tras la caducidad', async () => {
    const { sync } = setup('es');
    document.cookie = 'locale=en; path=/';
    sync.choose('en');
    sync.reconcile('backend', false);
    expect(cookie()).toBe('en');
    await vi.advanceTimersByTimeAsync(11_000);
    sync.reconcile('backend', false);
    expect(cookie()).toBe('es');
  });

  it('elegir otro idioma reinicia la caducidad y detener el sync la cancela', async () => {
    const { sync, adopt } = setup('es');
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    sync.choose('en');
    await vi.advanceTimersByTimeAsync(8_000);
    sync.choose('en');
    await vi.advanceTimersByTimeAsync(8_000);
    net.tab().post('en');
    expect(adopt).not.toHaveBeenCalled();
    stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('NextSync: mensajes de idioma versionados', () => {
  const started = (locale = 'es') => {
    const made = setup(locale);
    const net = new FakeNetwork();
    const mine = net.tab();
    const stop = made.sync.start({ cookieName: 'locale', broadcast: mine });
    const other = net.tab();
    other.record();
    return { ...made, net, other, stop };
  };

  it('publica { locale, version } con una versión que sube con cada elección', () => {
    const { sync, net, stop } = started();
    sync.choose('en');
    sync.broadcast('en');
    sync.choose('fr');
    sync.broadcast('fr');
    const [first, second] = net.sent.map(item => item.data as { locale: string; version: never });
    expect(first?.locale).toBe('en');
    expect(first?.version).toEqual({
      wall: expect.any(Number),
      counter: expect.any(Number),
      tab: expect.any(String),
    });
    expect(second?.version).not.toEqual(first?.version);
    stop();
  });

  it('un mensaje más viejo que mi elección se ignora y uno más nuevo gana', () => {
    const { sync, adopt, other, stop } = started();
    sync.choose('en');
    const older = {
      wall: Math.floor(performance.timeOrigin + performance.now()) - 5,
      counter: 0,
      tab: 'otra',
    };
    other.postRaw({ locale: 'fr', version: older });
    expect(adopt).not.toHaveBeenCalled();
    other.post('fr');
    expect(adopt).toHaveBeenCalledWith('fr');
    stop();
  });

  it('dos pestañas que eligen a la vez acaban con la elección de mayor versión', () => {
    const { sync, adopt, other, stop } = started();
    sync.choose('en');
    const mine = (
      sync as never as { clock: { version: () => { wall: number; counter: number; tab: string } } }
    ).clock.version();
    const winner = { ...mine, counter: mine.counter + 1, tab: 'zzz' };
    other.postRaw({ locale: 'fr', version: winner });
    expect(adopt).toHaveBeenCalledWith('fr');
    stop();
  });

  it.each([
    ['sin versión', undefined],
    ['con wall decimal', { wall: 1.5, counter: 0, tab: 'x' }],
    ['con wall negativo', { wall: -1, counter: 0, tab: 'x' }],
    ['con wall muy en el futuro', { wall: Date.now() + 10 * 60_000, counter: 0, tab: 'x' }],
    ['con wall infinito', { wall: Infinity, counter: 0, tab: 'x' }],
    ['con counter negativo', { wall: 1, counter: -1, tab: 'x' }],
    ['con counter decimal', { wall: 1, counter: 0.5, tab: 'x' }],
    ['sin tab', { wall: 1, counter: 0 }],
    ['con tab vacío', { wall: 1, counter: 0, tab: '' }],
    ['con tab larguísimo', { wall: 1, counter: 0, tab: 'x'.repeat(500) }],
    ['que es un texto', 'hola'],
  ])('rechaza un mensaje %s', (_name, version) => {
    const { adopt, other, stop } = started();
    other.postRaw({ locale: 'en', version });
    other.postRaw('en');
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('una versión rechazada no adelanta el reloj: el siguiente mensaje válido aún se acepta', () => {
    const { adopt, other, stop } = started();
    other.postRaw({
      locale: 'fr',
      version: { wall: Date.now() + 10 * 60_000, counter: 0, tab: 'x' },
    });
    other.post('en');
    expect(adopt).toHaveBeenCalledWith('en');
    stop();
  });

  it('una respuesta de ask sin versión o vieja no se aplica y una nueva sí', async () => {
    const made = setup('es');
    const net = new FakeNetwork();
    net.tab().answeringRaw(() => ({ locale: 'en' }));
    const stop = made.sync.start({ cookieName: 'locale', origin: 'local', broadcast: net.tab() });
    await vi.advanceTimersByTimeAsync(10);
    expect(made.adopt).not.toHaveBeenCalled();
    stop();
    const second = setup('es');
    const other = new FakeNetwork();
    other.tab().answering(() => 'en');
    const stopSecond = second.sync.start({
      cookieName: 'locale',
      origin: 'local',
      broadcast: other.tab(),
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(second.adopt).toHaveBeenCalledWith('en');
    stopSecond();
  });

  it('responde a ask con el idioma y la versión de la elección vigente', async () => {
    const { sync, net, stop } = started();
    sync.choose('en');
    sync.update({ locale: 'en', locales: LOCALES, instance: { adopt: vi.fn() } } as never);
    const answer = (await net.tab().askRaw()) as { locale: string; version: unknown };
    expect(answer.locale).toBe('en');
    expect(answer.version).toEqual({
      wall: expect.any(Number),
      counter: expect.any(Number),
      tab: expect.any(String),
    });
    stop();
  });

  it('un repintado viejo que llega tras el mensaje ganador se corrige hacia el idioma de la última elección', () => {
    const { sync, adopt, snapshot, other, stop } = started('es');
    sync.choose('en');
    sync.update({ ...snapshot, locale: 'en' } as never);
    other.post('fr');
    expect(adopt).toHaveBeenCalledWith('fr');
    adopt.mockClear();
    sync.update({ ...snapshot, locale: 'fr' } as never);
    sync.update({ ...snapshot, locale: 'en' } as never);
    sync.reconcile('local', false);
    expect(adopt).toHaveBeenCalledWith('fr');
    stop();
  });
});
