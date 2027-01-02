// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Broadcast } from '../index';

const created: string[] = [];

class SpyBroadcastChannel {
  constructor(name: string) {
    created.push(name);
  }

  postMessage(): void {
    created.push('postMessage');
  }

  close(): void {
    return undefined;
  }
}

beforeEach(() => {
  created.length = 0;
  vi.stubGlobal('BroadcastChannel', SpyBroadcastChannel);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('servidor (sin window, aunque Node tenga BroadcastChannel)', () => {
  it('no hay window', () => {
    expect(typeof window).toBe('undefined');
  });

  it('subscribe y answer no registran nada y devuelven una función que no hace nada', () => {
    const unsubscribe = Broadcast.subscribe('session', () => undefined);
    const remove = Broadcast.in('shop').answer('cart', () => 1);
    expect(typeof unsubscribe).toBe('function');
    expect(typeof remove).toBe('function');
    expect(unsubscribe()).toBeUndefined();
    expect(remove()).toBeUndefined();
  });

  it('send, unsubscribeAll, unsubscribeAllTabs, reset y dispose no hacen nada ni lanzan', () => {
    expect(() => {
      Broadcast.send('session', 1, { includeSelf: true });
      Broadcast.in('shop').send('cart', 1);
      Broadcast.unsubscribeAll('session');
      Broadcast.unsubscribeAllTabs('session');
      Broadcast.in('shop').reset();
      Broadcast.reset();
      Broadcast.dispose();
    }).not.toThrow();
  });

  it('ask y waitFor devuelven undefined al instante, sin esperar el timeout', async () => {
    vi.useFakeTimers();
    await expect(Broadcast.ask('cart')).resolves.toBeUndefined();
    await expect(Broadcast.waitFor('session', () => true)).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it('countTabs devuelve 0', async () => {
    await expect(Broadcast.countTabs('session')).resolves.toBe(0);
  });

  it('sharedState: get devuelve el inicial, set no hace nada, subscribe no avisa', () => {
    const cart = Broadcast.in('shop').sharedState('cart', { items: 0 });
    const listener = vi.fn();
    const unsubscribe = cart.subscribe(listener);
    cart.set({ items: 3 });
    cart.set((previous: unknown) => previous);
    cart.reset();
    expect(cart.get()).toEqual({ items: 0 });
    expect(listener).not.toHaveBeenCalled();
    expect(cart.initial).toEqual({ items: 0 });
    expect(() => unsubscribe()).not.toThrow();
  });

  it('nunca usa el BroadcastChannel global de Node', () => {
    Broadcast.subscribe('session', () => undefined);
    Broadcast.send('session', 1);
    Broadcast.in('shop').sharedState('cart', 0).set(1);
    expect(created).toEqual([]);
  });

  it('los nombres con ":" siguen lanzando también en el servidor', () => {
    expect(() => Broadcast.send('a:b', 1)).toThrow(/':'/);
  });

  it('un sharedState del servidor es uno por canal', () => {
    const one = Broadcast.in('shop').sharedState('cart', 1);
    expect(Broadcast.in('shop').sharedState('cart', 2)).toBe(one);
  });
});
