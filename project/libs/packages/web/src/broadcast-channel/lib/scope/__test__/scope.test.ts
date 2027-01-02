import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeAll, isOpen } from '@lib/channelPool';
import { flush, installFakeChannel } from '@test/fakeBroadcastChannel';
import { createScope, disposeAllScopes, resetAllScopes } from '../index';

let restore: () => void;

beforeEach(() => {
  restore = installFakeChannel();
});

afterEach(() => {
  disposeAllScopes();
  closeAll();
  restore();
});

describe('createScope', () => {
  it('devuelve el mismo ámbito para el mismo namespace', () => {
    expect(createScope('shop')).toBe(createScope('shop'));
    expect(createScope('shop')).not.toBe(createScope('docs'));
  });

  it('valida el namespace', () => {
    expect(() => createScope('a:b')).toThrow(/':'/);
    expect(() => createScope('')).toThrow();
  });

  it('el canal de control solo está abierto mientras hay algo que controlar', async () => {
    const scope = createScope('shop');
    expect(isOpen('::control')).toBe(false);
    const unsubscribe = scope.subscribe('cart', () => undefined);
    expect(isOpen('::control')).toBe(true);
    unsubscribe();
    await flush();
    expect(isOpen('::control')).toBe(false);
    scope.sharedState('cart', 0);
    expect(isOpen('::control')).toBe(true);
  });

  it('resetAllScopes reinicia los estados de todos los ámbitos de esta pestaña', () => {
    const cart = createScope('shop').sharedState('cart', 0);
    const player = createScope('root').sharedState('player', 0);
    cart.set(3);
    player.set(4);
    resetAllScopes();
    expect(cart.get()).toBe(0);
    expect(player.get()).toBe(0);
  });
});
