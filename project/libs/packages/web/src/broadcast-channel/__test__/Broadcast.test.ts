import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBroadcastChannel, flush, installFakeChannel } from '@test/fakeBroadcastChannel';
import { createTab, uniqueNamespace, type Tab } from '@test/tabs';

let restore: () => void;
let tabs: Tab[] = [];

const newTab = async (): Promise<Tab> => {
  const tab = await createTab();
  tabs.push(tab);
  return tab;
};

beforeEach(() => {
  restore = installFakeChannel();
  tabs = [];
});

afterEach(() => {
  for (const tab of tabs) tab.Broadcast.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
  restore();
});

describe('subscribe y send', () => {
  it('lo enviado llega a las demás pestañas y no a la que envía', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onA = vi.fn();
    const onB = vi.fn();
    a.Broadcast.subscribe('session', onA);
    b.Broadcast.subscribe('session', onB);
    a.Broadcast.send('session', { type: 'logout' });
    await flush();
    expect(onB).toHaveBeenCalledWith({ type: 'logout' });
    expect(onA).not.toHaveBeenCalled();
  });

  it('includeSelf también llega a los subscribe de esta pestaña', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onA = vi.fn();
    const onB = vi.fn();
    a.Broadcast.subscribe('session', onA);
    b.Broadcast.subscribe('session', onB);
    a.Broadcast.send('session', 1, { includeSelf: true });
    expect(onA).toHaveBeenCalledWith(1);
    await flush();
    expect(onB).toHaveBeenCalledWith(1);
  });

  it('includeSelf sin suscriptores no falla', async () => {
    const a = await newTab();
    expect(() => a.Broadcast.send('session', 1, { includeSelf: true })).not.toThrow();
  });

  it('un objeto con una función por type recibe cada mensaje y ignora los tipos sin función', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const login = vi.fn();
    const logout = vi.fn();
    b.Broadcast.subscribe('session', { login, logout });
    a.Broadcast.send('session', { type: 'login', redirectUrl: '/x' });
    a.Broadcast.send('session', { type: 'logout', redirect: true });
    a.Broadcast.send('session', { type: 'otro' });
    a.Broadcast.send('session', 'sin type');
    a.Broadcast.send('session', null);
    a.Broadcast.send('session', { type: 'toString' });
    await flush();
    expect(login).toHaveBeenCalledWith({ type: 'login', redirectUrl: '/x' });
    expect(logout).toHaveBeenCalledWith({ type: 'logout', redirect: true });
    expect(login).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('includeSelf con objeto por type', async () => {
    const a = await newTab();
    const logout = vi.fn();
    a.Broadcast.subscribe('session', { logout });
    a.Broadcast.send('session', { type: 'logout' }, { includeSelf: true });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('unsubscribe deja de escuchar y se puede llamar dos veces', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onB = vi.fn();
    const unsubscribe = b.Broadcast.subscribe('session', onB);
    unsubscribe();
    unsubscribe();
    a.Broadcast.send('session', 1);
    await flush();
    expect(onB).not.toHaveBeenCalled();
  });

  it('un subscribe que lanza no detiene a los demás y va a onSubscribeError', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onError = vi.fn();
    b.Broadcast.config({ onSubscribeError: onError });
    const good = vi.fn();
    b.Broadcast.subscribe('session', () => {
      throw new Error('boom');
    });
    b.Broadcast.subscribe('session', good);
    a.Broadcast.send('session', 1);
    await flush();
    expect(good).toHaveBeenCalledWith(1);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[1]).toBe('root:session');
  });

  it('un mensaje ajeno sin sobre se ignora y se avisa a onSubscribeError', async () => {
    const b = await newTab();
    const onError = vi.fn();
    b.Broadcast.config({ onSubscribeError: onError });
    const listener = vi.fn();
    b.Broadcast.subscribe('cart', listener);
    new FakeBroadcastChannel('root:cart').postMessage({ items: 99 });
    await flush();
    expect(listener).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('datos no clonables: send lanza un error que nombra el canal', async () => {
    const a = await newTab();
    const ns = uniqueNamespace();
    expect(() => a.Broadcast.in(ns).send('cart', () => 1)).toThrow(new RegExp(`${ns}:cart`));
    expect(() => a.Broadcast.send('cart', Symbol('x'))).toThrow(/root:cart/);
  });

  it('usa los nombres root:<canal> y <namespace>:<canal>', async () => {
    const a = await newTab();
    a.Broadcast.subscribe('session', () => undefined);
    a.Broadcast.in('shop').subscribe('cart', () => undefined);
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(1);
    expect(FakeBroadcastChannel.open('shop:cart')).toHaveLength(1);
  });

  it('el mismo canal en otro namespace no se mezcla', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onShop = vi.fn();
    const onRoot = vi.fn();
    b.Broadcast.in('shop').subscribe('cart', onShop);
    b.Broadcast.subscribe('cart', onRoot);
    a.Broadcast.in('shop').send('cart', 1);
    await flush();
    expect(onShop).toHaveBeenCalledTimes(1);
    expect(onRoot).not.toHaveBeenCalled();
  });

  it('todos los subscribe de un canal comparten un BroadcastChannel que se cierra cuando nadie escucha', async () => {
    const a = await newTab();
    const one = a.Broadcast.subscribe('session', () => undefined);
    const two = a.Broadcast.subscribe('session', () => undefined);
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(1);
    one();
    await flush();
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(1);
    two();
    await flush();
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(0);
    expect(FakeBroadcastChannel.open('root::control')).toHaveLength(0);
  });

  it('modo estricto de React: suscribir, quitar y volver a suscribir no pierde mensajes ni reabre el canal', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onB = vi.fn();
    b.Broadcast.subscribe('session', onB)();
    b.Broadcast.subscribe('session', onB);
    await flush();
    expect(
      FakeBroadcastChannel.instances.filter(item => item.name === 'root:session')
    ).toHaveLength(1);
    a.Broadcast.send('session', 1);
    await flush();
    expect(onB).toHaveBeenCalledTimes(1);
  });

  it('un ":" en el namespace o en el canal lanza', async () => {
    const a = await newTab();
    expect(() => a.Broadcast.in('a:b')).toThrow(/':'/);
    expect(() => a.Broadcast.send('a:b', 1)).toThrow(/':'/);
    expect(() => a.Broadcast.subscribe('a:b', () => undefined)).toThrow(/':'/);
    expect(() => a.Broadcast.in('shop').sharedState('a:b', 1)).toThrow(/':'/);
  });
});

describe('ask y answer', () => {
  it('ask devuelve la primera respuesta de otra pestaña', async () => {
    const [a, b] = [await newTab(), await newTab()];
    b.Broadcast.in('shop').answer('cart', () => ({ items: 3 }));
    await expect(a.Broadcast.in('shop').ask('cart')).resolves.toEqual({ items: 3 });
  });

  it('answer puede ser async', async () => {
    const [a, b] = [await newTab(), await newTab()];
    b.Broadcast.answer('cart', async () => 'tarde');
    await expect(a.Broadcast.ask('cart')).resolves.toBe('tarde');
  });

  it('sin otras pestañas ask devuelve undefined al vencer el timeout por defecto (300 ms)', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    let result: unknown = 'pendiente';
    void a.Broadcast.ask('cart').then(value => {
      result = value;
    });
    await vi.advanceTimersByTimeAsync(299);
    expect(result).toBe('pendiente');
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toBeUndefined();
  });

  it('prioridad del timeout: la llamada, luego config', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    a.Broadcast.config({ timeouts: { ask: 1000 } });
    let fromConfig: unknown = 'pendiente';
    let fromCall: unknown = 'pendiente';
    void a.Broadcast.ask('cart').then(value => {
      fromConfig = value;
    });
    void a.Broadcast.ask('cart', { timeout: 50 }).then(value => {
      fromCall = value;
    });
    await vi.advanceTimersByTimeAsync(50);
    expect(fromCall).toBeUndefined();
    expect(fromConfig).toBe('pendiente');
    await vi.advanceTimersByTimeAsync(950);
    expect(fromConfig).toBeUndefined();
  });

  it('signal cancela la pregunta; una señal ya cancelada responde al instante', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    const controller = new AbortController();
    const pending = a.Broadcast.ask('cart', { signal: controller.signal, timeout: 10_000 });
    controller.abort();
    await expect(pending).resolves.toBeUndefined();
    await expect(a.Broadcast.ask('cart', { signal: controller.signal })).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('la última answer reemplaza a la anterior (recarga en caliente) y no lanza', async () => {
    const [a, b] = [await newTab(), await newTab()];
    b.Broadcast.answer('cart', () => 1);
    b.Broadcast.answer('cart', () => 2);
    await expect(a.Broadcast.ask('cart')).resolves.toBe(2);
  });

  it('quitar una answer vieja no quita la nueva', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const removeOld = b.Broadcast.answer('cart', () => 1);
    b.Broadcast.answer('cart', () => 2);
    removeOld();
    await expect(a.Broadcast.ask('cart')).resolves.toBe(2);
  });

  it('al quitar la answer ya nadie responde', async () => {
    vi.useFakeTimers();
    const [a, b] = [await newTab(), await newTab()];
    b.Broadcast.answer('cart', () => 1)();
    const pending = a.Broadcast.ask('cart');
    await vi.advanceTimersByTimeAsync(300);
    await expect(pending).resolves.toBeUndefined();
  });

  it('una answer que lanza va a onSubscribeError y no responde', async () => {
    vi.useFakeTimers();
    const [a, b] = [await newTab(), await newTab()];
    const onError = vi.fn();
    b.Broadcast.config({ onSubscribeError: onError });
    b.Broadcast.answer('cart', () => {
      throw new Error('boom');
    });
    const pending = a.Broadcast.ask('cart');
    await vi.advanceTimersByTimeAsync(300);
    await expect(pending).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('con varias pestañas que responden, gana la primera', async () => {
    const [a, b, c] = [await newTab(), await newTab(), await newTab()];
    b.Broadcast.answer('cart', () => 'b');
    c.Broadcast.answer('cart', () => 'c');
    const value = await a.Broadcast.ask('cart');
    expect(['b', 'c']).toContain(value);
  });

  it('ask no molesta a los subscribe del canal', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const listener = vi.fn();
    b.Broadcast.subscribe('cart', listener);
    b.Broadcast.answer('cart', () => 1);
    await a.Broadcast.ask('cart');
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('waitFor', () => {
  const isLogin = (data: unknown): boolean => (data as { type?: string }).type === 'login';

  it('devuelve el primer mensaje que cumple la condición y deja de escuchar', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const pending = b.Broadcast.waitFor('session', isLogin);
    a.Broadcast.send('session', { type: 'logout' });
    a.Broadcast.send('session', { type: 'login', redirectUrl: '/x' });
    await expect(pending).resolves.toEqual({ type: 'login', redirectUrl: '/x' });
    await flush();
    expect(
      FakeBroadcastChannel.open('root:session').filter(item => item !== undefined)
    ).toHaveLength(0);
  });

  it('al vencer el timeout por defecto (30 000 ms) devuelve undefined y deja de escuchar', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    const pending = a.Broadcast.waitFor('session', isLogin);
    await vi.advanceTimersByTimeAsync(29_999);
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toBeUndefined();
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('el timeout de la llamada tiene prioridad sobre config', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    a.Broadcast.config({ timeouts: { waitFor: 5000 } });
    const pending = a.Broadcast.waitFor('session', isLogin, { timeout: 20 });
    await vi.advanceTimersByTimeAsync(20);
    await expect(pending).resolves.toBeUndefined();
  });

  it('signal cancela la espera y deja de escuchar', async () => {
    const a = await newTab();
    const controller = new AbortController();
    const pending = a.Broadcast.waitFor('session', isLogin, { signal: controller.signal });
    controller.abort();
    await expect(pending).resolves.toBeUndefined();
    await flush();
    expect(FakeBroadcastChannel.open('root:session')).toHaveLength(0);
  });

  it('con una señal ya cancelada devuelve undefined sin escuchar', async () => {
    const a = await newTab();
    const controller = new AbortController();
    controller.abort();
    await expect(
      a.Broadcast.waitFor('session', isLogin, { signal: controller.signal })
    ).resolves.toBeUndefined();
    expect(FakeBroadcastChannel.instances).toHaveLength(0);
  });

  it('una condición que lanza va a onSubscribeError y la espera sigue', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onError = vi.fn();
    b.Broadcast.config({ onSubscribeError: onError });
    const pending = b.Broadcast.waitFor('session', data => {
      if (data === 'malo') throw new Error('boom');
      return data === 'bueno';
    });
    a.Broadcast.send('session', 'malo');
    a.Broadcast.send('session', 'bueno');
    await expect(pending).resolves.toBe('bueno');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('lo que llega después no lo recibe: una segunda espera necesita otra llamada', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const predicate = vi.fn(() => true);
    const pending = b.Broadcast.waitFor('session', predicate);
    a.Broadcast.send('session', 1);
    a.Broadcast.send('session', 2);
    await expect(pending).resolves.toBe(1);
    await flush();
    expect(predicate).toHaveBeenCalledTimes(1);
  });

  it('con includeSelf también espera lo que envía esta pestaña', async () => {
    const a = await newTab();
    const pending = a.Broadcast.waitFor('session', isLogin);
    a.Broadcast.send('session', { type: 'login' }, { includeSelf: true });
    await expect(pending).resolves.toEqual({ type: 'login' });
  });

  it('unsubscribeAll no cancela un waitFor pendiente', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const pending = b.Broadcast.waitFor('session', isLogin);
    b.Broadcast.unsubscribeAll('session');
    a.Broadcast.send('session', { type: 'login' });
    await expect(pending).resolves.toEqual({ type: 'login' });
  });
});

describe('countTabs', () => {
  it('cuenta la actual más las pestañas con el canal abierto (100 ms por defecto)', async () => {
    vi.useFakeTimers();
    const [a, b, c, d] = [await newTab(), await newTab(), await newTab(), await newTab()];
    b.Broadcast.in('shop').subscribe('cart', () => undefined);
    c.Broadcast.in('shop').answer('cart', () => 1);
    d.Broadcast.in('shop').subscribe('stock', () => undefined);
    let count = -1;
    void a.Broadcast.in('shop')
      .countTabs('cart')
      .then(value => {
        count = value;
      });
    await vi.advanceTimersByTimeAsync(99);
    expect(count).toBe(-1);
    await vi.advanceTimersByTimeAsync(1);
    expect(count).toBe(3);
  });

  it('sola cuenta 1', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    const pending = a.Broadcast.countTabs('session');
    await vi.advanceTimersByTimeAsync(100);
    await expect(pending).resolves.toBe(1);
  });

  it('el timeout de la llamada tiene prioridad sobre config', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    a.Broadcast.config({ timeouts: { countTabs: 5000 } });
    const pending = a.Broadcast.countTabs('session', { timeout: 10 });
    await vi.advanceTimersByTimeAsync(10);
    await expect(pending).resolves.toBe(1);
  });
});

describe('sharedState', () => {
  it('get, set con valor, set con función y subscribe en esta pestaña', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const listener = vi.fn();
    const unsubscribe = cart.subscribe(listener);
    expect(cart.get()).toEqual({ items: 0 });
    cart.set({ items: 3 });
    cart.set((previous: unknown) => ({ items: (previous as { items: number }).items + 1 }));
    expect(cart.get()).toEqual({ items: 4 });
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    cart.set({ items: 9 });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(cart.initial).toEqual({ items: 0 });
  });

  it('uno por canal: devuelve el mismo y se ignora el segundo valor inicial', async () => {
    const a = await newTab();
    const first = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const second = a.Broadcast.in('shop').sharedState('cart', { items: 99 });
    expect(second).toBe(first);
    expect(second.initial).toEqual({ items: 0 });
  });

  it('un set llega a las demás pestañas y a sus subscribe', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const listener = vi.fn();
    cartB.subscribe(listener);
    cartA.set({ items: 5 });
    await flush();
    expect(cartB.get()).toEqual({ items: 5 });
    expect(listener).toHaveBeenCalledWith({ items: 5 });
    expect(cartA.get()).toEqual({ items: 5 });
  });

  it('una pestaña nueva pregunta al crearse y toma el valor de la primera respuesta', async () => {
    const [a, b] = [await newTab(), await newTab()];
    a.Broadcast.in('shop').sharedState('cart', { items: 0 }).set({ items: 2 });
    await flush();
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    expect(cartB.get()).toEqual({ items: 0 });
    await flush();
    expect(cartB.get()).toEqual({ items: 2 });
  });

  it('una pestaña cuyo valor sigue siendo el inicial no responde a las nuevas', async () => {
    const [a, b] = [await newTab(), await newTab()];
    a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    await flush();
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    await flush();
    expect(cartB.get()).toEqual({ items: 0 });
  });

  it('la respuesta tardía no pisa un set local hecho antes de que llegue', async () => {
    const [a, b] = [await newTab(), await newTab()];
    a.Broadcast.in('shop').sharedState('cart', { items: 0 }).set({ items: 2 });
    await flush();
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const now = performance.now();
    vi.spyOn(performance, 'now').mockReturnValue(now + 5);
    cartB.set({ items: 7 });
    await flush();
    expect(cartB.get()).toEqual({ items: 7 });
  });

  it('viaja por su propio canal <namespace>:<canal>:state y no se mezcla con subscribe del canal', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const plain = vi.fn();
    b.Broadcast.in('shop').subscribe('cart', plain);
    a.Broadcast.in('shop').sharedState('cart', { items: 0 }).set({ items: 1 });
    await flush();
    expect(plain).not.toHaveBeenCalled();
    expect(FakeBroadcastChannel.open('shop:cart:state').length).toBeGreaterThan(0);
    a.Broadcast.in('shop').send('cart', { items: 50 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    await flush();
    expect(plain).toHaveBeenCalledTimes(1);
    expect(cartB.get()).toEqual({ items: 1 });
  });

  it('el global usa root:<canal>:state', async () => {
    const a = await newTab();
    a.Broadcast.sharedState('player', { muted: false });
    expect(FakeBroadcastChannel.open('root:player:state')).toHaveLength(1);
  });

  it('reset del estado lo vuelve al inicial en todas las pestañas', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    cartA.set({ items: 4 });
    await flush();
    cartB.reset();
    await flush();
    expect(cartA.get()).toEqual({ items: 0 });
    expect(cartB.get()).toEqual({ items: 0 });
  });

  it('set con datos no clonables lanza nombrando el canal y no cambia el valor', async () => {
    const a = await newTab();
    const bad = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    expect(() => bad.set({ items: (() => 1) as unknown as number })).toThrow(/shop:cart:state/);
    expect(bad.get()).toEqual({ items: 0 });
  });

  it('un subscribe del estado que lanza va a onSubscribeError y los demás siguen', async () => {
    const a = await newTab();
    const onError = vi.fn();
    a.Broadcast.config({ onSubscribeError: onError });
    const state = a.Broadcast.in('shop').sharedState('cart', 0);
    const good = vi.fn();
    state.subscribe(() => {
      throw new Error('boom');
    });
    state.subscribe(good);
    state.set(1);
    expect(good).toHaveBeenCalledWith(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('pageshow persisted vuelve a preguntar y recupera lo que se perdió; uno normal no', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    cartA.set({ items: 1 });
    await flush();
    const open = FakeBroadcastChannel.open('shop:cart:state');
    const handlers = open.map(item => item.onmessage);
    open.forEach(item => {
      item.onmessage = null;
    });
    cartA.set({ items: 5 });
    await flush();
    open.forEach((item, index) => {
      item.onmessage = handlers[index] ?? null;
    });
    expect(cartB.get()).toEqual({ items: 1 });
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    await flush();
    expect(cartB.get()).toEqual({ items: 1 });
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    await flush();
    expect(cartB.get()).toEqual({ items: 5 });
  });

  it('resume (pestaña descongelada) vuelve a preguntar', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    cartA.set({ items: 1 });
    await flush();
    expect(cartB.get()).toEqual({ items: 1 });
    cartA.set({ items: 6 });
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect(cartA.get()).toEqual({ items: 6 });
    expect(cartB.get()).toEqual({ items: 6 });
  });
});

describe('reset', () => {
  it('reset de un namespace reinicia sus estados en todas las pestañas, también los que solo existen en otra', async () => {
    const [a, b, c] = [await newTab(), await newTab(), await newTab()];
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const stockC = c.Broadcast.in('shop').sharedState('stock', { left: 10 });
    const other = b.Broadcast.in('docs').sharedState('reader', { size: 16 });
    cartB.set({ items: 3 });
    stockC.set({ left: 1 });
    other.set({ size: 20 });
    await flush();
    a.Broadcast.in('shop').reset();
    await flush();
    expect(cartB.get()).toEqual({ items: 0 });
    expect(stockC.get()).toEqual({ left: 10 });
    expect(other.get()).toEqual({ size: 20 });
  });

  it('Broadcast.reset reinicia todos los estados, globales y de todos los namespaces', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cart = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const player = b.Broadcast.sharedState('player', { muted: false });
    cart.set({ items: 3 });
    player.set({ muted: true });
    await flush();
    a.Broadcast.reset();
    await flush();
    expect(cart.get()).toEqual({ items: 0 });
    expect(player.get()).toEqual({ muted: false });
  });

  it('reset reinicia también los de esta pestaña y avisa a los subscribe del estado', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    cart.set({ items: 3 });
    const listener = vi.fn();
    cart.subscribe(listener);
    a.Broadcast.in('shop').reset();
    expect(cart.get()).toEqual({ items: 0 });
    expect(listener).toHaveBeenCalledWith({ items: 0 });
  });

  it('reset no toca los subscribe de mensajes ni envía mensajes a los canales de usuario', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const listener = vi.fn();
    b.Broadcast.in('shop').subscribe('cart', listener);
    a.Broadcast.in('shop').reset();
    a.Broadcast.reset();
    await flush();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('unsubscribeAll y unsubscribeAllTabs', () => {
  it('unsubscribeAll quita todas las suscripciones de usuario del canal en esta pestaña', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const one = vi.fn();
    const two = vi.fn();
    const other = vi.fn();
    b.Broadcast.subscribe('session', one);
    b.Broadcast.subscribe('session', two);
    b.Broadcast.subscribe('other', other);
    b.Broadcast.unsubscribeAll('session');
    a.Broadcast.send('session', 1);
    a.Broadcast.send('other', 1);
    await flush();
    expect(one).not.toHaveBeenCalled();
    expect(two).not.toHaveBeenCalled();
    expect(other).toHaveBeenCalledTimes(1);
  });

  it('actúa en ese momento: quien se suscribe después escucha con normalidad', async () => {
    const [a, b] = [await newTab(), await newTab()];
    b.Broadcast.unsubscribeAll('session');
    const later = vi.fn();
    b.Broadcast.subscribe('session', later);
    a.Broadcast.send('session', 1);
    await flush();
    expect(later).toHaveBeenCalledTimes(1);
  });

  it('nunca quita la sincronía de un sharedState', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    b.Broadcast.in('shop').unsubscribeAll('cart');
    b.Broadcast.in('shop').unsubscribeAllTabs('cart');
    a.Broadcast.in('shop').unsubscribeAllTabs('cart');
    await flush();
    cartA.set({ items: 2 });
    await flush();
    expect(cartB.get()).toEqual({ items: 2 });
  });

  it('unsubscribeAllTabs quita las suscripciones en todas las pestañas, también en la actual', async () => {
    const [a, b, c] = [await newTab(), await newTab(), await newTab()];
    const onA = vi.fn();
    const onB = vi.fn();
    const onC = vi.fn();
    a.Broadcast.in('shop').subscribe('cart', onA);
    b.Broadcast.in('shop').subscribe('cart', onB);
    c.Broadcast.in('shop').subscribe('cart', onC);
    a.Broadcast.in('shop').unsubscribeAllTabs('cart');
    await flush();
    c.Broadcast.in('shop').send('cart', 1);
    b.Broadcast.in('shop').send('cart', 1);
    await flush();
    expect(onA).not.toHaveBeenCalled();
    expect(onB).not.toHaveBeenCalled();
    expect(onC).not.toHaveBeenCalled();
  });

  it('unsubscribeAllTabs solo afecta al namespace y canal indicados', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const sameChannelRoot = vi.fn();
    const otherChannel = vi.fn();
    b.Broadcast.subscribe('cart', sameChannelRoot);
    b.Broadcast.in('shop').subscribe('stock', otherChannel);
    a.Broadcast.in('shop').unsubscribeAllTabs('cart');
    await flush();
    a.Broadcast.send('cart', 1);
    a.Broadcast.in('shop').send('stock', 1);
    await flush();
    expect(sameChannelRoot).toHaveBeenCalledTimes(1);
    expect(otherChannel).toHaveBeenCalledTimes(1);
  });
});

describe('dispose', () => {
  it('cierra los canales, quita las suscripciones y olvida los estados, sin avisar a nadie', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const onA = vi.fn();
    const onB = vi.fn();
    a.Broadcast.subscribe('session', onA);
    b.Broadcast.subscribe('session', onB);
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    a.Broadcast.answer('cart', () => 1);
    a.Broadcast.dispose();
    expect(
      FakeBroadcastChannel.instances
        .filter(item => !item.closed)
        .every(
          item =>
            item.name.includes('root:session') ||
            item.name.includes('shop:cart:state') ||
            item.name.includes('::control')
        )
    ).toBe(true);
    b.Broadcast.send('session', 1);
    cartB.set({ items: 3 });
    await flush();
    expect(onA).not.toHaveBeenCalled();
    expect(cartA.get()).toEqual({ items: 0 });
    expect(onB).not.toHaveBeenCalled();
    expect(cartB.get()).toEqual({ items: 3 });
    const fresh = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    expect(fresh).not.toBe(cartA);
  });

  it('no avisa a las demás pestañas (no envía nada)', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    cartB.set({ items: 3 });
    a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    await flush();
    a.Broadcast.dispose();
    await flush();
    expect(cartB.get()).toEqual({ items: 3 });
  });

  it('después de dispose la librería se puede volver a usar', async () => {
    const [a, b] = [await newTab(), await newTab()];
    a.Broadcast.subscribe('session', () => undefined);
    a.Broadcast.dispose();
    const again = vi.fn();
    a.Broadcast.subscribe('session', again);
    b.Broadcast.send('session', 1);
    await flush();
    expect(again).toHaveBeenCalledTimes(1);
  });

  it('un estado desechado sigue funcionando solo en local', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 });
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 });
    a.Broadcast.dispose();
    cartA.set({ items: 9 });
    await flush();
    expect(cartA.get()).toEqual({ items: 9 });
    expect(cartB.get()).toEqual({ items: 0 });
  });
});

describe('config', () => {
  it('config sin argumentos útiles no rompe y se suma a lo anterior', async () => {
    vi.useFakeTimers();
    const a = await newTab();
    a.Broadcast.config({ timeouts: { ask: 40 } });
    a.Broadcast.config({ onSubscribeError: () => undefined });
    const pending = a.Broadcast.ask('x');
    await vi.advanceTimersByTimeAsync(40);
    await expect(pending).resolves.toBeUndefined();
  });
});
