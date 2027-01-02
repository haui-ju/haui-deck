import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  drainShuffled,
  FakeBroadcastChannel,
  flush,
  installFakeChannel,
  seededRandom,
} from '@test/fakeBroadcastChannel';
import { createTab, uniqueNamespace, type Tab } from '@test/tabs';

let restore: () => void;
let tabs: Tab[] = [];

const newTab = async (): Promise<Tab> => {
  const tab = await createTab();
  tabs.push(tab);
  return tab;
};

const newTabs = async (count: number): Promise<Tab[]> => {
  const created: Tab[] = [];
  for (let index = 0; index < count; index += 1) created.push(await newTab());
  return created;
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

const injectState = (name: string, data: unknown, kind = 'message', id = 'foreign'): void => {
  const foreign = new FakeBroadcastChannel(name);
  foreign.postMessage({ kind, id, from: 'foreign-tab', data });
  foreign.close();
};

describe('sharedState converge con escrituras simultáneas', () => {
  const states = (list: Tab[], ns: string) =>
    list.map(tab => tab.Broadcast.in(ns as never).sharedState('cart' as never, 0 as never));

  it('reset en una pestaña y set(+1) en otras dos terminan con el mismo valor en las 8', async () => {
    const list = await newTabs(8);
    const ns = uniqueNamespace();
    const cart = states(list, ns);
    await flush();
    cart[0]?.set(10 as never);
    await flush();
    cart[0]?.reset();
    cart[1]?.set(((previous: number) => previous + 1) as never);
    cart[5]?.set(((previous: number) => previous + 1) as never);
    await flush();
    const values = cart.map(item => item.get());
    expect(new Set(values).size).toBe(1);
  });

  it('converge con cualquier orden de entrega (entregas mezcladas)', async () => {
    const list = await newTabs(8);
    for (let seed = 1; seed <= 25; seed += 1) {
      const ns = uniqueNamespace();
      const cart = states(list, ns);
      await flush();
      FakeBroadcastChannel.random = seededRandom(seed);
      cart[0]?.set(10 as never);
      await drainShuffled();
      cart[0]?.reset();
      cart[1]?.set(((previous: number) => previous + 1) as never);
      cart[5]?.set(((previous: number) => previous + 1) as never);
      cart[3]?.set(((previous: number) => previous + 100) as never);
      await drainShuffled();
      FakeBroadcastChannel.random = undefined;
      const values = cart.map(item => item.get());
      expect(new Set(values).size, `semilla ${seed}: ${values.join(',')}`).toBe(1);
    }
  });

  it('el reset de namespace simultáneo con sets también converge', async () => {
    const list = await newTabs(8);
    for (let seed = 1; seed <= 15; seed += 1) {
      const ns = uniqueNamespace();
      const cart = states(list, ns);
      await flush();
      FakeBroadcastChannel.random = seededRandom(seed * 7);
      cart[2]?.set(5 as never);
      await drainShuffled();
      list[0]?.Broadcast.in(ns as never).reset();
      cart[1]?.set(((previous: number) => previous + 1) as never);
      cart[6]?.set(((previous: number) => previous + 1) as never);
      await drainShuffled();
      FakeBroadcastChannel.random = undefined;
      const values = cart.map(item => item.get());
      expect(new Set(values).size, `semilla ${seed}: ${values.join(',')}`).toBe(1);
    }
  });

  it('el reset global simultáneo con sets también converge', async () => {
    const list = await newTabs(6);
    for (let seed = 1; seed <= 15; seed += 1) {
      const ns = uniqueNamespace();
      const cart = states(list, ns);
      await flush();
      FakeBroadcastChannel.random = seededRandom(seed * 13);
      cart[4]?.set(9 as never);
      await drainShuffled();
      list[0]?.Broadcast.reset();
      cart[1]?.set(((previous: number) => previous + 1) as never);
      cart[3]?.set(((previous: number) => previous + 1) as never);
      await drainShuffled();
      FakeBroadcastChannel.random = undefined;
      const values = cart.map(item => item.get());
      expect(new Set(values).size, `semilla ${seed}: ${values.join(',')}`).toBe(1);
    }
  });

  it('un set posterior a un reset gana; un reset posterior a un set gana', async () => {
    const [a, b] = await newTabs(2);
    const ns = uniqueNamespace();
    const [cartA, cartB] = states([a as Tab, b as Tab], ns);
    await flush();
    cartA?.set(3 as never);
    await flush();
    cartB?.reset();
    await flush();
    expect(cartA?.get()).toBe(0);
    cartA?.set(4 as never);
    await flush();
    expect(cartB?.get()).toBe(4);
    a?.Broadcast.in(ns as never).reset();
    await flush();
    expect(cartB?.get()).toBe(0);
  });

  it('get sigue siendo la misma referencia mientras no cambia el valor', async () => {
    const [a, b] = await newTabs(2);
    const ns = uniqueNamespace();
    const cartA = a?.Broadcast.in(ns as never).sharedState('cart' as never, { n: 0 } as never);
    const cartB = b?.Broadcast.in(ns as never).sharedState('cart' as never, { n: 0 } as never);
    cartA?.set({ n: 1 } as never);
    await flush();
    const first = cartB?.get();
    await flush();
    expect(cartB?.get()).toBe(first);
    expect(cartA?.get()).toBe(cartA?.get());
  });
});

describe('sharedState descarta valores de otra forma', () => {
  const setup = async () => {
    const tab = await newTab();
    const onError = vi.fn();
    tab.Broadcast.config({ onSubscribeError: onError });
    const cart = tab.Broadcast.in('shop').sharedState('cart', { items: [] as number[] });
    await flush();
    return { tab, onError, cart };
  };

  it('un sobre válido con data null se ignora y se avisa', async () => {
    const { onError, cart } = await setup();
    injectState('shop:cart:state', null);
    await flush();
    expect(cart.get()).toEqual({ items: [] });
    expect(onError).toHaveBeenCalled();
  });

  it.each([
    ['null', null],
    ['string', 'hola'],
    ['array', [1, 2]],
    ['número', 5],
  ])('un valor versionado %s donde se espera un objeto se ignora y se avisa', async (_, value) => {
    const { onError, cart } = await setup();
    injectState('shop:cart:state', { value, wall: Date.now(), counter: 99, tab: 'zzz' });
    await flush();
    expect(cart.get()).toEqual({ items: [] });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('un valor de la misma forma sí se aplica', async () => {
    const { onError, cart } = await setup();
    injectState('shop:cart:state', {
      value: { items: [1] },
      wall: Date.now(),
      counter: 99,
      tab: 'zzz',
    });
    await flush();
    expect(cart.get()).toEqual({ items: [1] });
    expect(onError).not.toHaveBeenCalled();
  });

  it('con validate se aplica a cada mensaje recibido', async () => {
    const tab = await newTab();
    const onError = vi.fn();
    tab.Broadcast.config({ onSubscribeError: onError });
    const cart = tab.Broadcast.in('shop').sharedState(
      'cart',
      { items: [] as number[] },
      {
        validate: (value): value is { items: number[] } =>
          Array.isArray((value as never as { items: unknown }).items),
      }
    );
    await flush();
    injectState('shop:cart:state', {
      value: { items: 'x' },
      wall: Date.now(),
      counter: 5,
      tab: 'zzz',
    });
    await flush();
    expect(cart.get()).toEqual({ items: [] });
    expect(onError).toHaveBeenCalledTimes(1);
    injectState('shop:cart:state', {
      value: { items: [2] },
      wall: Date.now(),
      counter: 6,
      tab: 'zzz',
    });
    await flush();
    expect(cart.get()).toEqual({ items: [2] });
  });

  it('con validate, una respuesta de ask inválida se ignora y se avisa', async () => {
    const tab = await newTab();
    const onError = vi.fn();
    tab.Broadcast.config({ onSubscribeError: onError });
    const foreign = new FakeBroadcastChannel('shop:cart:state');
    foreign.onmessage = event => {
      const envelope = event.data as { kind: string; id: string };
      if (envelope.kind !== 'ask') return;
      foreign.postMessage({
        kind: 'answer',
        id: envelope.id,
        from: 'foreign-tab',
        data: { value: { items: 'mal' }, wall: Date.now(), counter: 7, tab: 'zzz' },
      });
    };
    const cart = tab.Broadcast.in('shop').sharedState(
      'cart',
      { items: [] as number[] },
      {
        validate: (value): value is { items: number[] } =>
          Array.isArray((value as never as { items: unknown }).items),
      }
    );
    await flush();
    expect(cart.get()).toEqual({ items: [] });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('una respuesta de ask de otra forma se ignora por defecto', async () => {
    const tab = await newTab();
    const onError = vi.fn();
    tab.Broadcast.config({ onSubscribeError: onError });
    const foreign = new FakeBroadcastChannel('shop:cart:state');
    foreign.onmessage = event => {
      const envelope = event.data as { kind: string; id: string };
      if (envelope.kind !== 'ask') return;
      foreign.postMessage({
        kind: 'answer',
        id: envelope.id,
        from: 'foreign-tab',
        data: { value: null, wall: Date.now(), counter: 7, tab: 'zzz' },
      });
    };
    const cart = tab.Broadcast.in('shop').sharedState('cart', { items: [] as number[] });
    await flush();
    expect(cart.get()).toEqual({ items: [] });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('con valor inicial null no se exige ninguna forma', async () => {
    const tab = await newTab();
    const user = tab.Broadcast.in('shop').sharedState('user', null as { id: number } | null);
    await flush();
    injectState('shop:user:state', { value: { id: 1 }, wall: Date.now(), counter: 3, tab: 'zzz' });
    await flush();
    expect(user.get()).toEqual({ id: 1 });
  });
});

describe('tiempos inválidos', () => {
  it.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['negativo', -1],
    ['mayor que el máximo', 2_147_483_648],
  ])('un timeout %s en la llamada rechaza la promesa nombrando la opción', async (_, value) => {
    const tab = await newTab();
    await expect(tab.Broadcast.ask('a', { timeout: value })).rejects.toThrow(/ask/);
    await expect(tab.Broadcast.countTabs('a', { timeout: value })).rejects.toThrow(/countTabs/);
    await expect(tab.Broadcast.waitFor('a', () => true, { timeout: value })).rejects.toThrow(
      /waitFor/
    );
  });

  it('timeout 0 y el máximo se aceptan', async () => {
    const tab = await newTab();
    await expect(tab.Broadcast.ask('a', { timeout: 0 })).resolves.toBeUndefined();
    const pending = tab.Broadcast.ask('a', { timeout: 2_147_483_647, signal: AbortSignal.abort() });
    await expect(pending).resolves.toBeUndefined();
  });

  it('config con un valor inválido lanza nombrando la opción y no cambia nada', async () => {
    const tab = await newTab();
    expect(() => tab.Broadcast.config({ timeouts: { ask: 50, countTabs: Number.NaN } })).toThrow(
      /timeouts\.countTabs/
    );
    expect(tab.config.resolveTimeout('ask')).toBe(300);
    expect(() => tab.Broadcast.config({ timeouts: { waitFor: -5 } })).toThrow(/timeouts\.waitFor/);
    expect(() => tab.Broadcast.config({ timeouts: { ask: 'x' as never } })).toThrow(
      /timeouts\.ask/
    );
  });

  it('undefined en config restaura el valor por defecto y ausente lo conserva', async () => {
    const tab = await newTab();
    tab.Broadcast.config({ timeouts: { ask: 50, countTabs: 20 } });
    tab.Broadcast.config({ timeouts: { ask: undefined } });
    expect(tab.config.resolveTimeout('ask')).toBe(300);
    expect(tab.config.resolveTimeout('countTabs')).toBe(20);
    tab.Broadcast.config({});
    tab.Broadcast.config({ timeouts: undefined });
    expect(tab.config.resolveTimeout('countTabs')).toBe(20);
  });

  it('un timeout undefined en la llamada usa el de config', async () => {
    const tab = await newTab();
    tab.Broadcast.config({ timeouts: { ask: 0 } });
    await expect(tab.Broadcast.ask('a', { timeout: undefined })).resolves.toBeUndefined();
  });
});

describe('errores asíncronos', () => {
  it('un subscribe async que rechaza va a onSubscribeError', async () => {
    const [a, b] = await newTabs(2);
    const onError = vi.fn();
    b?.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    b?.Broadcast.subscribe('ch', async () => {
      throw boom;
    });
    a?.Broadcast.send('ch', 1);
    await flush();
    expect(onError).toHaveBeenCalledWith(boom, 'root:ch');
  });

  it('un handler por type async que rechaza va a onSubscribeError', async () => {
    const [a, b] = await newTabs(2);
    const onError = vi.fn();
    b?.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    b?.Broadcast.subscribe('ch', {
      hi: async () => {
        throw boom;
      },
    });
    a?.Broadcast.send('ch', { type: 'hi' });
    await flush();
    expect(onError).toHaveBeenCalledWith(boom, 'root:ch');
  });

  it('con includeSelf un subscribe async que rechaza también se avisa', async () => {
    const a = await newTab();
    const onError = vi.fn();
    a.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    a.Broadcast.subscribe('ch', async () => {
      throw boom;
    });
    a.Broadcast.send('ch', 1, { includeSelf: true });
    await flush();
    expect(onError).toHaveBeenCalledWith(boom, 'root:ch');
  });

  it('un subscribe async del sharedState que rechaza va a onSubscribeError', async () => {
    const a = await newTab();
    const onError = vi.fn();
    a.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    const state = a.Broadcast.in('shop').sharedState('cart', 0);
    state.subscribe(async () => {
      throw boom;
    });
    state.set(1);
    await flush();
    expect(onError).toHaveBeenCalledWith(boom, 'shop:cart:state');
  });

  it('un answer async que rechaza va a onSubscribeError', async () => {
    const [a, b] = await newTabs(2);
    const onError = vi.fn();
    b?.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    b?.Broadcast.answer('q', async () => {
      throw boom;
    });
    await expect(a?.Broadcast.ask('q', { timeout: 20 })).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledWith(boom, 'root:q');
  });

  it('un predicate async de waitFor se espera y su rechazo va a onSubscribeError', async () => {
    const [a, b] = await newTabs(2);
    const onError = vi.fn();
    b?.Broadcast.config({ onSubscribeError: onError });
    const boom = new Error('boom');
    const waiting = b?.Broadcast.waitFor('w', async data => {
      if (data === 'malo') throw boom;
      return data === 'bueno';
    });
    a?.Broadcast.send('w', 'malo');
    a?.Broadcast.send('w', 'no');
    await flush();
    expect(onError).toHaveBeenCalledWith(boom, 'root:w');
    a?.Broadcast.send('w', 'bueno');
    await flush();
    await expect(waiting).resolves.toBe('bueno');
  });
});

describe('answer por registro', () => {
  it('quitar un registro reemplazado con la misma función no borra el nuevo', async () => {
    const [a, b] = await newTabs(2);
    const responder = (): number => 7;
    const first = b?.Broadcast.answer('q', responder);
    const second = b?.Broadcast.answer('q', responder);
    first?.();
    await expect(a?.Broadcast.ask('q', { timeout: 50 })).resolves.toBe(7);
    second?.();
    await expect(a?.Broadcast.ask('q', { timeout: 20 })).resolves.toBeUndefined();
  });
});

describe('nombres que no son string', () => {
  it.each([123, undefined, null, {}, ['a'], Symbol('s')])(
    'un canal %s lanza el error de nombre y no un TypeError crudo',
    async value => {
      const tab = await newTab();
      const bad = value as unknown as string;
      const calls = [
        () => tab.Broadcast.subscribe(bad, () => undefined),
        () => tab.Broadcast.send(bad, 1),
        () => tab.Broadcast.ask(bad),
        () => tab.Broadcast.answer(bad, () => 1),
        () => tab.Broadcast.waitFor(bad, () => true),
        () => tab.Broadcast.countTabs(bad),
        () => tab.Broadcast.sharedState(bad, 1),
        () => tab.Broadcast.unsubscribeAll(bad),
        () => tab.Broadcast.unsubscribeAllTabs(bad),
      ];
      for (const call of calls) {
        expect(call).toThrow(/debe ser un string/);
      }
    }
  );

  it.each([123, undefined, null, {}])('un namespace %s lanza el error de nombre', async value => {
    const tab = await newTab();
    expect(() => tab.Broadcast.in(value as unknown as string)).toThrow(/debe ser un string/);
  });
});

describe('includeSelf', () => {
  it('entrega una copia y no el mismo objeto', async () => {
    const a = await newTab();
    const received: unknown[] = [];
    a.Broadcast.subscribe('ch', data => received.push(data));
    const data = { nested: { n: 1 } };
    a.Broadcast.send('ch', data, { includeSelf: true });
    expect(received[0]).toEqual(data);
    expect(received[0]).not.toBe(data);
    data.nested.n = 2;
    expect(received[0]).toEqual({ nested: { n: 1 } });
  });
});

describe('subscribe con un listener inválido', () => {
  it.each([undefined, null, 5, 'x', ['a']])(
    'subscribe(canal, %s) lanza al suscribir',
    async value => {
      const tab = await newTab();
      expect(() => tab.Broadcast.subscribe('ch', value as never)).toThrow(/listener/);
    }
  );

  it('una función y un objeto de handlers se aceptan', async () => {
    const tab = await newTab();
    expect(() => tab.Broadcast.subscribe('ch', () => undefined)).not.toThrow();
    expect(() => tab.Broadcast.subscribe('ch', {})).not.toThrow();
  });
});

describe('onSubscribeError', () => {
  it('config({ onSubscribeError: undefined }) restaura console.error', async () => {
    const tab = await newTab();
    const custom = vi.fn();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    tab.Broadcast.config({ onSubscribeError: custom });
    tab.Broadcast.config({ onSubscribeError: undefined });
    const boom = new Error('boom');
    tab.Broadcast.subscribe('ch', () => {
      throw boom;
    });
    tab.Broadcast.send('ch', 1, { includeSelf: true });
    expect(custom).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(boom, 'root:ch');
  });

  it('un onSubscribeError que no es función lanza', async () => {
    const tab = await newTab();
    expect(() => tab.Broadcast.config({ onSubscribeError: 5 as never })).toThrow(
      /onSubscribeError/
    );
  });
});
