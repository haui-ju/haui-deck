import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBroadcastChannel, flush, installFakeChannel } from '@test/fakeBroadcastChannel';
import { configure, resetConfig } from '@lib/config';
import { createEnvelope } from '@lib/envelope';
import { createTab } from '@test/tabs';
import { acquire, closeAll, isOpen, post } from '../index';

let restore: () => void;

beforeEach(() => {
  restore = installFakeChannel();
});

afterEach(() => {
  closeAll();
  resetConfig();
  restore();
});

describe('channelPool', () => {
  it('varios que escuchan un nombre comparten un solo BroadcastChannel', () => {
    const one = acquire('root:a', () => undefined);
    const two = acquire('root:a', () => undefined);
    expect(FakeBroadcastChannel.instances).toHaveLength(1);
    one();
    two();
  });

  it('se cierra solo cuando ya nadie escucha', async () => {
    const one = acquire('root:a', () => undefined);
    const two = acquire('root:a', () => undefined);
    one();
    await flush();
    expect(isOpen('root:a')).toBe(true);
    two();
    await flush();
    expect(isOpen('root:a')).toBe(false);
    expect(FakeBroadcastChannel.instances[0]?.closed).toBe(true);
  });

  it('abrir, cerrar y volver a abrir en el mismo tick (modo estricto) no cierra el canal', async () => {
    const first = acquire('root:a', () => undefined);
    first();
    const second = acquire('root:a', () => undefined);
    await flush();
    expect(FakeBroadcastChannel.instances).toHaveLength(1);
    expect(isOpen('root:a')).toBe(true);
    second();
  });

  it('la función que devuelve se puede llamar varias veces', async () => {
    const one = acquire('root:a', () => undefined);
    const two = acquire('root:a', () => undefined);
    one();
    one();
    await flush();
    expect(isOpen('root:a')).toBe(true);
    two();
  });

  it('un send sin escuchas abre el canal, envía y lo cierra', async () => {
    const other = await createTab();
    const received = vi.fn();
    other.pool.acquire('root:a', received);
    post('root:a', createEnvelope('message', 1));
    await flush();
    expect(received).toHaveBeenCalledTimes(1);
    expect(isOpen('root:a')).toBe(false);
    other.pool.closeAll();
  });

  it('un mensaje de otra pestaña llega a todos los que escuchan', async () => {
    const other = await createTab();
    const one = vi.fn();
    const two = vi.fn();
    acquire('root:a', one);
    acquire('root:a', two);
    other.pool.post('root:a', other.envelope.createEnvelope('message', { n: 1 }));
    await flush();
    expect(one).toHaveBeenCalledTimes(1);
    expect(two).toHaveBeenCalledTimes(1);
    other.pool.closeAll();
  });

  it('un mensaje sin sobre se descarta y se avisa a onSubscribeError', async () => {
    const onError = vi.fn();
    configure({ onSubscribeError: onError });
    const handler = vi.fn();
    acquire('root:a', handler);
    const foreign = new FakeBroadcastChannel('root:a');
    foreign.postMessage({ items: 3 });
    await flush();
    expect(handler).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[1]).toBe('root:a');
  });

  it('messageerror se avisa a onSubscribeError', () => {
    const onError = vi.fn();
    configure({ onSubscribeError: onError });
    acquire('root:a', () => undefined);
    FakeBroadcastChannel.instances[0]?.onmessageerror?.();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('un handler que lanza no detiene a los demás', async () => {
    const onError = vi.fn();
    configure({ onSubscribeError: onError });
    const other = await createTab();
    const good = vi.fn();
    acquire('root:a', () => {
      throw new Error('boom');
    });
    acquire('root:a', good);
    other.pool.post('root:a', other.envelope.createEnvelope('message', 1));
    await flush();
    expect(good).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    other.pool.closeAll();
  });

  it('ignora lo que envió esta misma pestaña', async () => {
    const handler = vi.fn();
    acquire('root:a', handler);
    const mine = createEnvelope('message', 1);
    new FakeBroadcastChannel('root:a').postMessage(mine);
    await flush();
    expect(handler).not.toHaveBeenCalled();
  });

  it('responde a un count solo si tiene escuchas', async () => {
    const other = await createTab();
    const counted = vi.fn();
    other.pool.acquire('root:a', counted);
    acquire('root:a', () => undefined);
    other.pool.post('root:a', other.envelope.createEnvelope('count', undefined, 'x'));
    await flush();
    expect(counted).toHaveBeenCalledTimes(1);
    expect(counted.mock.calls[0]?.[0]).toMatchObject({ kind: 'counted', id: 'x' });
    other.pool.closeAll();
  });

  it('post con datos no clonables lanza un error que nombra el canal', () => {
    expect(() =>
      post(
        'shop:cart',
        createEnvelope('message', () => 1)
      )
    ).toThrow(/shop:cart/);
  });

  it('closeAll cierra todo y olvida a los que escuchaban', async () => {
    const handler = vi.fn();
    acquire('root:a', handler);
    acquire('root:b', handler);
    closeAll();
    expect(isOpen('root:a')).toBe(false);
    expect(FakeBroadcastChannel.instances.every(item => item.closed)).toBe(true);
  });
});
