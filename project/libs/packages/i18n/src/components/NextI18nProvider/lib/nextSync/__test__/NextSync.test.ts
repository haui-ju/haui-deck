import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeNetwork } from '../../../../../__test__/fakeBroadcast';
import { createPersist } from '@lib/createPersist';
import { NextSync } from '../index';

const setVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
};

const comeBack = async () => {
  setVisibility('visible');
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
};

const setup = (locale = 'es') => {
  const adopt = vi.fn();
  const onError = vi.fn();
  const save = vi.fn<(locale: string) => Promise<void>>().mockResolvedValue(undefined);
  const sync = new NextSync({
    persistence: createPersist({ type: 'cookie', sameSite: 'lax' }),
    locales: ['es', 'en'],
  });
  const instance = { adopt } as never;
  const snapshot = { locale, locales: ['es', 'en'], save, onError, instance };
  sync.update(snapshot);
  return { sync, adopt, onError, save, snapshot };
};

describe('NextSync', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    document.cookie = 'locale-pending=; max-age=0; path=/';
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'visibilityState');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('el guardado pendiente usa el save del último snapshot y avisa a onError del navegador', async () => {
    const { sync, save, onError } = setup();
    save.mockRejectedValueOnce(new Error('caído'));
    sync.pending.mark('en');
    expect(await sync.pending.retry()).toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(await sync.pending.retry()).toBe(true);
    expect(save).toHaveBeenLastCalledWith('en');
  });

  it('un save que nunca responde vence a los 10 000 ms', async () => {
    const { sync, save } = setup();
    save.mockImplementation(() => new Promise<void>(() => undefined));
    sync.pending.mark('en');
    const retrying = sync.pending.retry();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await retrying).toBe(false);
  });

  it('un mensaje de otra pestaña adopta el idioma y cuenta como elección', async () => {
    const { sync, adopt } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    net.tab().post('en');
    expect(adopt).toHaveBeenCalledWith('en');
    stop();
  });

  it('ignora mensajes con un idioma que no existe o el actual, y broadcast llega a las demás', () => {
    const { sync, adopt } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    const other = net.tab();
    other.record();
    other.post('xx');
    other.post('es');
    sync.broadcast('en');
    expect(adopt).not.toHaveBeenCalled();
    expect(other.received).toEqual(['en']);
    stop();
  });

  it('con el idioma en la URL no abre el canal ni consulta resolve', async () => {
    const { sync, adopt, snapshot } = setup();
    const resolve = vi.fn(async () => 'en');
    sync.update({ ...snapshot, resolve });
    const net = new FakeNetwork();
    const tab = net.tab();
    const stop = sync.start({
      cookieName: 'locale',
      resolves: true,
      origin: 'fallback',
      routing: true,
      broadcast: tab,
    });
    expect(tab.namespaces).toEqual([]);
    expect(net.asked).toEqual([]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(resolve).not.toHaveBeenCalled();
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('al volver la red aplica el idioma de la cookie si la página sigue en otro', () => {
    const { sync, adopt } = setup();
    const stop = sync.start({ cookieName: 'locale' });
    window.dispatchEvent(new Event('online'));
    expect(adopt).not.toHaveBeenCalled();
    document.cookie = 'locale=en; path=/';
    window.dispatchEvent(new Event('online'));
    expect(adopt).toHaveBeenCalledWith('en');
    document.cookie = 'locale=; max-age=0; path=/';
    stop();
  });

  it('con el idioma en la URL también aplica al volver la red y deja de escuchar al parar', () => {
    const { sync, adopt } = setup();
    const stop = sync.start({ cookieName: 'locale', routing: true });
    document.cookie = 'locale=en; path=/';
    window.dispatchEvent(new Event('online'));
    expect(adopt).toHaveBeenCalledTimes(1);
    stop();
    window.dispatchEvent(new Event('online'));
    expect(adopt).toHaveBeenCalledTimes(1);
    document.cookie = 'locale=; max-age=0; path=/';
  });

  it('la respuesta del reintento no se aplica si el usuario eligió otro idioma', async () => {
    const { sync, adopt, snapshot } = setup();
    const resolve = vi.fn(async () => 'en');
    sync.update({ ...snapshot, resolve });
    const stop = sync.start({ cookieName: 'locale', resolves: true, origin: 'fallback' });
    sync.choose();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(resolve).not.toHaveBeenCalled();
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('una respuesta que llega después de una elección no se aplica', async () => {
    const { sync, adopt, snapshot } = setup();
    let release: (value: string) => void = () => undefined;
    const resolve = vi.fn(
      () =>
        new Promise<string>(done => {
          release = done;
        })
    );
    sync.update({ ...snapshot, resolve });
    const stop = sync.start({ cookieName: 'locale', resolves: true, interval: 1_000 });
    await vi.advanceTimersByTimeAsync(1_000);
    await comeBack();
    sync.choose();
    release('en');
    await vi.advanceTimersByTimeAsync(0);
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('al parar deja de reintentar, de revalidar y de escuchar', async () => {
    const { sync, adopt, snapshot } = setup();
    const resolve = vi.fn(async () => 'en');
    sync.update({ ...snapshot, resolve });
    const net = new FakeNetwork();
    const stop = sync.start({
      cookieName: 'locale',
      resolves: true,
      origin: 'fallback',
      interval: 1_000,
      broadcast: net.tab(),
    });
    stop();
    await vi.advanceTimersByTimeAsync(10_000);
    await comeBack();
    net.tab().post('en');
    expect(resolve).not.toHaveBeenCalled();
    expect(adopt).not.toHaveBeenCalled();
  });

  it('un error de resolve al volver a la pestaña se avisa a onError', async () => {
    const { sync, onError, snapshot } = setup();
    const resolve = vi.fn(async () => {
      throw new Error('caído');
    });
    sync.update({ ...snapshot, resolve });
    const stop = sync.start({ cookieName: 'locale', resolves: true, interval: 1_000 });
    await vi.advanceTimersByTimeAsync(1_000);
    await comeBack();
    expect(onError).toHaveBeenCalledTimes(1);
    stop();
  });

  it('mientras un guardado de la elección sigue en curso, una respuesta de resolve con el idioma viejo no se adopta', async () => {
    const { sync, adopt, snapshot } = setup();
    const resolve = vi.fn(async () => 'es');
    sync.update({ ...snapshot, resolve } as never);
    const stop = sync.start({
      cookieName: 'locale',
      resolves: true,
      origin: 'backend',
      interval: 1000,
    });
    sync.choose('en');
    const mark = sync.latest();
    const saving = sync.queue.run(
      'en',
      () => new Promise<void>(done => setTimeout(done, 15_000)),
      () => mark !== sync.latest()
    );
    await vi.advanceTimersByTimeAsync(5_000);
    await comeBack();
    expect(resolve).toHaveBeenCalled();
    expect(adopt).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10_000);
    await saving;
    stop();
  });

  it('el TTL de wanted no vence con un guardado en curso y corre completo al terminar', async () => {
    const { sync, snapshot } = setup();
    sync.update({ ...snapshot, locale: 'es' } as never);
    const stop = sync.start({ cookieName: 'locale', resolves: false, origin: 'backend' });
    sync.choose('en');
    const mark = sync.latest();
    const saving = sync.queue.run(
      'en',
      () => new Promise<void>(done => setTimeout(done, 15_000)),
      () => mark !== sync.latest()
    );
    const wanted = () => (sync as unknown as { wanted?: string }).wanted;
    await vi.advanceTimersByTimeAsync(11_000);
    expect(wanted()).toBe('en');
    await vi.advanceTimersByTimeAsync(4_100);
    await saving;
    expect(wanted()).toBe('en');
    await vi.advanceTimersByTimeAsync(10_100);
    expect(wanted()).toBeUndefined();
    stop();
  });
});

describe('NextSync: hidratación y reinicios', () => {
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

  it('reconcile aplica la cookie si cambió después de que el servidor decidió', () => {
    const { sync, adopt } = setup();
    document.cookie = 'locale=en; path=/';
    sync.reconcile('local', false);
    expect(adopt).toHaveBeenCalledWith('en');
  });

  it('reconcile corrige la cookie cuando manda el backend o el idioma va en la URL', () => {
    const { sync, adopt } = setup();
    document.cookie = 'locale=en; path=/';
    sync.reconcile('backend', false);
    expect(adopt).not.toHaveBeenCalled();
    expect(document.cookie).toContain('locale=es');
    document.cookie = 'locale=en; path=/';
    sync.reconcile('local', true);
    expect(adopt).not.toHaveBeenCalled();
    expect(document.cookie).toContain('locale=es');
  });

  it('reiniciar start no repite el reintento del guardado pendiente', async () => {
    const { sync, save } = setup();
    sync.pending.mark('en');
    save.mockRejectedValue(new Error('caído'));
    const first = sync.start({ cookieName: 'locale' });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(1);
    first();
    for (let index = 0; index < 5; index += 1) {
      const stop = sync.start({ cookieName: 'locale' });
      stop();
    }
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('un mensaje repetido del mismo idioma no vuelve a adoptarlo', () => {
    const { sync, adopt } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    const other = net.tab();
    other.post('en');
    other.post('en');
    expect(adopt).toHaveBeenCalledTimes(1);
    stop();
  });

  it('una ráfaga alternada de otra pestaña termina en el último idioma aunque la página repinte a mitad', () => {
    const { sync, adopt, snapshot } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    const other = net.tab();
    other.post('en');
    sync.update({ ...snapshot, locale: 'en' });
    other.post('es');
    other.post('en');
    expect(adopt.mock.calls.map(call => call[0])).toEqual(['en', 'es', 'en']);
    stop();
  });

  it('el idioma elegido por el usuario cuenta como destino para los mensajes que llegan antes de repintar', () => {
    const { sync, adopt } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    sync.choose('en');
    net.tab().post('en');
    expect(adopt).not.toHaveBeenCalled();
    net.tab().post('es');
    expect(adopt).toHaveBeenCalledWith('es');
    stop();
  });

  it('reconcile no sigue a la cookie ni la pisa mientras la página va a un idioma elegido que aún no pinta', () => {
    const { sync, adopt } = setup('es');
    document.cookie = 'locale=en; path=/';
    sync.choose('en');
    const mark = sync.latest();
    sync.reconcile('local', false);
    expect(adopt).not.toHaveBeenCalled();
    expect(sync.latest()).toBe(mark);
    document.cookie = 'locale=; max-age=0; path=/';
  });

  it('reconcile vuelve a seguir a la cookie cuando la página ya pinta el idioma elegido', () => {
    const { sync, adopt, snapshot } = setup('es');
    sync.choose('en');
    sync.update({ ...snapshot, locale: 'en' });
    document.cookie = 'locale=es; path=/';
    sync.reconcile('local', false);
    expect(adopt).toHaveBeenCalledWith('es');
    document.cookie = 'locale=; max-age=0; path=/';
  });

  it('cuando el reintento guarda, avisa por el canal', async () => {
    const { sync } = setup();
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    const other = net.tab();
    other.record();
    sync.pending.mark('en');
    await sync.pending.retry();
    expect(other.received).toEqual(['en']);
    stop();
  });
});

const later = () => new Promise(resolve => setTimeout(resolve, 5));

describe('NextSync: pregunta el idioma a las otras pestañas', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    document.cookie = 'locale-pending=; max-age=0; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const answered = (locale: unknown) => {
    const net = new FakeNetwork();
    net.tab().answering(() => locale);
    return net;
  };

  it('aplica el idioma que responde otra pestaña', async () => {
    const { sync, adopt } = setup();
    const net = answered('en');
    const stop = sync.start({ cookieName: 'locale', origin: 'local', broadcast: net.tab() });
    await later();
    expect(adopt).toHaveBeenCalledWith('en');
    expect(net.asked).toEqual(['i18n:locale-locale']);
    stop();
  });

  it('responde a las demás pestañas con el idioma de la página', async () => {
    const { sync } = setup('en');
    const net = new FakeNetwork();
    const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
    expect(await net.tab().ask()).toBe('en');
    stop();
    expect(await net.tab().ask()).toBeUndefined();
  });

  it('si el servidor tomó el idioma del backend no pregunta', async () => {
    const { sync, adopt } = setup();
    const net = answered('en');
    const stop = sync.start({ cookieName: 'locale', origin: 'backend', broadcast: net.tab() });
    await later();
    expect(net.asked).toEqual([]);
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('ignora una respuesta que no es un idioma válido o es el actual', async () => {
    for (const answer of ['xx', 'es', 7, undefined]) {
      const { sync, adopt } = setup();
      const net = answered(answer);
      const stop = sync.start({ cookieName: 'locale', broadcast: net.tab() });
      await later();
      await later();
      expect(adopt).not.toHaveBeenCalled();
      stop();
    }
  });

  it('no pisa un guardado pendiente ni una elección hecha mientras espera', async () => {
    const pending = setup();
    pending.sync.pending.mark('es');
    const net = answered('en');
    const stopPending = pending.sync.start({ cookieName: 'locale', broadcast: net.tab() });
    await later();
    expect(pending.adopt).not.toHaveBeenCalled();
    stopPending();
    document.cookie = 'locale-pending=; max-age=0; path=/';

    const chosen = setup();
    const slow = new FakeNetwork();
    slow.tab().answering(() => new Promise<string>(resolve => setTimeout(() => resolve('en'), 50)));
    const stop = chosen.sync.start({ cookieName: 'locale', broadcast: slow.tab() });
    chosen.sync.choose();
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(chosen.adopt).not.toHaveBeenCalled();
    stop();
  });

  it('con el idioma en la URL no pregunta ni responde', async () => {
    const { sync, adopt } = setup();
    const net = answered('en');
    const tab = net.tab();
    const stop = sync.start({ cookieName: 'locale', routing: true, broadcast: tab });
    await later();
    expect(net.asked).toEqual([]);
    expect(tab.open()).toBe(0);
    expect(adopt).not.toHaveBeenCalled();
    stop();
  });

  it('al parar cierra las suscripciones y cancela la pregunta', async () => {
    const { sync, adopt } = setup();
    const net = new FakeNetwork();
    net.tab().answering(() => new Promise<string>(resolve => setTimeout(() => resolve('en'), 50)));
    const tab = net.tab();
    const stop = sync.start({ cookieName: 'locale', broadcast: tab });
    expect(tab.open()).toBe(2);
    stop();
    expect(tab.open()).toBe(0);
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(adopt).not.toHaveBeenCalled();
  });
});
