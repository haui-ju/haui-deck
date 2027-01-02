import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeAll } from '@lib/channelPool';
import { FakeBroadcastChannel, installFakeChannel } from '@test/fakeBroadcastChannel';
import { createSharedState } from '../index';

let restore: () => void;

beforeEach(() => {
  restore = installFakeChannel();
});

afterEach(() => {
  closeAll();
  restore();
});

describe('createSharedState', () => {
  it('las funciones del estado funcionan sueltas (como las recibe useSyncExternalStore)', () => {
    const { state } = createSharedState('shop:cart:state', { items: 0 });
    const { get, set, subscribe } = state;
    const listener = vi.fn();
    subscribe(listener);
    set({ items: 1 });
    expect(get()).toEqual({ items: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('resetLocal vuelve al inicial y avisa sin enviar nada', () => {
    const post = vi.spyOn(FakeBroadcastChannel.prototype, 'postMessage');
    const handle = createSharedState('shop:cart:state', 0);
    handle.state.set(5);
    post.mockClear();
    const listener = vi.fn();
    handle.state.subscribe(listener);
    handle.resetLocal();
    expect(handle.state.get()).toBe(0);
    expect(listener).toHaveBeenCalledWith(0);
    expect(post).not.toHaveBeenCalled();
    post.mockRestore();
  });

  it('dispose quita los listeners de pageshow y resume', async () => {
    const handle = createSharedState('shop:cart:state', 0);
    const remove = vi.spyOn(window, 'removeEventListener');
    handle.dispose();
    expect(remove).toHaveBeenCalledWith('pageshow', expect.any(Function));
    remove.mockRestore();
  });
});
