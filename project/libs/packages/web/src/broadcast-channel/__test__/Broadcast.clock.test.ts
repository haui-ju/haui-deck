import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBroadcastChannel, flush, installFakeChannel } from '@test/fakeBroadcastChannel';
import { createTab, uniqueNamespace, type Tab } from '@test/tabs';

interface Cart {
  get: () => unknown;
  set: (value: unknown) => void;
  reset: () => void;
}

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
  vi.restoreAllMocks();
  restore();
});

const inject = (name: string, data: unknown, kind = 'message'): void => {
  const foreign = new FakeBroadcastChannel(name);
  foreign.postMessage({ kind, id: 'foreign', from: 'evil-tab', data });
  foreign.close();
};

/** Un valor con versión forjada; lleva también `clock` para que las pruebas fallen por lo que importa contra el código anterior. */
const forged = (value: unknown, big: number, tab = 'zzz', counter = 0) => ({
  value,
  clock: big,
  wall: big,
  counter,
  tab,
});

const cartOf = (tab: Tab, ns: string, initial: unknown = 0, options?: unknown): Cart =>
  tab.Broadcast.in(ns as never).sharedState(
    'cart' as never,
    initial as never,
    options as never
  ) as unknown as Cart;

const silence = (): void => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
};

describe('relojes forjados (hallazgos 1 y 2)', () => {
  for (const big of [1e308, Number.MAX_SAFE_INTEGER, 2 ** 53, 1e20]) {
    it(`un estado con reloj ${big} se rechaza y no congela ni divide el estado`, async () => {
      silence();
      const errors: unknown[] = [];
      const [a, b] = [await newTab(), await newTab()];
      a.Broadcast.config({ onSubscribeError: error => errors.push(error) });
      const ns = uniqueNamespace();
      const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
      await flush();
      inject(`${ns}:cart:state`, forged(1, big));
      await flush();
      expect(A.get()).toBe(0);
      expect(errors.length).toBeGreaterThan(0);
      A.set(7);
      await flush();
      expect(B.get()).toBe(7);
      B.set(8);
      await flush();
      expect(A.get()).toBe(8);
      A.set(9);
      await flush();
      expect(B.get()).toBe(9);
    });
  }

  it('un mensaje rechazado por forma no sube el reloj: los pares convergen', async () => {
    silence();
    let bad = 0;
    for (let index = 0; index < 10; index += 1) {
      const [a, b] = [await newTab(), await newTab()];
      const ns = uniqueNamespace();
      const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
      await flush();
      inject(`${ns}:cart:state`, forged('hostil', 1e15));
      await flush();
      A.set(1);
      await flush();
      B.set(2);
      await flush();
      A.set(3);
      await flush();
      B.set(4);
      await flush();
      if (A.get() !== 4 || B.get() !== 4) bad += 1;
    }
    expect(bad).toBe(0);
  });

  it('un mensaje rechazado por validate no sube el reloj', async () => {
    silence();
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const options = { validate: (value: unknown) => typeof value === 'number' };
    const [A, B] = [cartOf(a, ns, 0, options), cartOf(b, ns, 0, options)];
    await flush();
    const soon = Date.now() + 30_000;
    inject(`${ns}:cart:state`, forged('texto', soon));
    await flush();
    A.set(1);
    await flush();
    B.set(2);
    await flush();
    expect(A.get()).toBe(2);
  });

  it('un reloj más allá de 60 s en el futuro, entero o no, se rechaza', async () => {
    silence();
    const a = await newTab();
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    const far = Date.now() + 120_000;
    inject(`${ns}:cart:state`, { value: 1, wall: far, counter: 0, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 2, wall: Date.now() + 0.5, counter: 0, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 3, wall: -1, counter: 0, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 4, wall: Date.now(), counter: -1, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 5, wall: Date.now(), counter: 1.5, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 6, wall: Date.now(), counter: 2 ** 53, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 7, wall: Date.now(), tab: 'x' });
    await flush();
    expect(A.get()).toBe(0);
  });

  it('un reloj dentro de la tolerancia se acepta', async () => {
    const a = await newTab();
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    inject(`${ns}:cart:state`, { value: 1, wall: Date.now() + 30_000, counter: 3, tab: 'x' });
    await flush();
    expect(A.get()).toBe(1);
  });

  for (const target of ['ns', '*']) {
    it(`un reinicio de control forjado con reloj enorme (target ${target}) se ignora`, async () => {
      silence();
      const errors: unknown[] = [];
      const [a, b] = [await newTab(), await newTab()];
      a.Broadcast.config({ onSubscribeError: error => errors.push(error) });
      const ns = uniqueNamespace();
      const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
      await flush();
      A.set(3);
      await flush();
      let controlTarget = '*';
      if (target === 'ns') controlTarget = ns;
      inject(
        '::control',
        { op: 'reset', target: controlTarget, clock: 1e308, wall: 1e308, counter: 0 },
        'control'
      );
      await flush();
      expect(A.get()).toBe(3);
      expect(errors.length).toBeGreaterThan(0);
      A.set(5);
      await flush();
      expect(B.get()).toBe(5);
    });
  }

  it('un reinicio de control con reloj válido sí se aplica', async () => {
    const a = await newTab();
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    A.set(3);
    inject(
      '::control',
      { op: 'reset', target: ns, wall: Date.now() + 5_000, counter: 0 },
      'control'
    );
    await flush();
    expect(A.get()).toBe(0);
  });
});

describe('reloj híbrido (hallazgo 3)', () => {
  it('una ráfaga de 50 escrituras en el mismo milisegundo no adelanta la hora', async () => {
    const a = await newTab();
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    const walls: number[] = [];
    const spy = new FakeBroadcastChannel(`${ns}:cart:state`);
    spy.onmessage = event => {
      const data = (event.data as { data: { wall?: number } }).data;
      if (typeof data.wall === 'number') walls.push(data.wall);
    };
    for (let index = 1; index <= 50; index += 1) A.set(index);
    await flush();
    expect(walls.length).toBe(50);
    expect(new Set(walls).size).toBe(1);
  });

  it('un reinicio de namespace desde una pestaña sin el estado gana a una ráfaga del mismo milisegundo', async () => {
    const [a, b, c] = [await newTab(), await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    for (let index = 1; index <= 50; index += 1) A.set(index);
    await flush();
    expect(B.get()).toBe(50);
    c.Broadcast.in(ns as never).reset();
    await flush();
    expect(A.get()).toBe(0);
    expect(B.get()).toBe(0);
  });

  it('set y reset de la misma pestaña en el mismo milisegundo: gana el reset', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    A.set(9);
    a.Broadcast.in(ns as never).reset();
    await flush();
    expect(A.get()).toBe(0);
    expect(B.get()).toBe(0);
  });

  it('una escritura posterior a un reinicio que la pestaña ya vio le gana, aun en el mismo milisegundo', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    a.Broadcast.in(ns as never).reset();
    await flush();
    B.set(4);
    await flush();
    expect(A.get()).toBe(4);
    expect(B.get()).toBe(4);
  });

  it('una pestaña atrasada que ya vio el valor adelantado escribe por encima', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    const base = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(base + 30_000);
    A.set(5);
    await flush();
    vi.spyOn(Date, 'now').mockReturnValue(base);
    B.set(6);
    await flush();
    expect(A.get()).toBe(6);
    expect(B.get()).toBe(6);
  });

  it('ask entrega la versión: una pestaña nueva no pisa lo que ya sabe', async () => {
    const a = await newTab();
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    A.set(5);
    const b = await newTab();
    const B = cartOf(b, ns);
    await flush();
    expect(B.get()).toBe(5);
    B.set(6);
    await flush();
    expect(A.get()).toBe(6);
  });

  it('una respuesta de ask con reloj forjado se rechaza', async () => {
    silence();
    const a = await newTab();
    const ns = uniqueNamespace();
    const responder = new FakeBroadcastChannel(`${ns}:cart:state`);
    responder.onmessage = event => {
      const envelope = event.data as { kind: string; id: string };
      if (envelope.kind !== 'ask') return;
      responder.postMessage({
        kind: 'answer',
        id: envelope.id,
        from: 'evil',
        data: forged(9, 1e308),
      });
    };
    const A = cartOf(a, ns);
    await flush();
    expect(A.get()).toBe(0);
  });
});

describe('validate estricto y set local validado (hallazgo 4)', () => {
  const received = async (initial: unknown, value: unknown, options?: unknown) => {
    silence();
    const errors: unknown[] = [];
    const a = await newTab();
    a.Broadcast.config({ onSubscribeError: error => errors.push(error) });
    const ns = uniqueNamespace();
    const A = cartOf(a, ns, initial, options);
    await flush();
    inject(`${ns}:cart:state`, { value, wall: Date.now(), counter: 0, tab: 'x' });
    await flush();
    return { value: A.get(), errors };
  };

  it('validate async (promesa) rechaza y avisa', async () => {
    const result = await received(0, 'malo', { validate: async () => true });
    expect(result.value).toBe(0);
    expect(result.errors.length).toBe(1);
  });

  it('validate que devuelve un valor truthy que no es true rechaza y avisa', async () => {
    const result = await received(0, 'malo', { validate: () => 'no' });
    expect(result.value).toBe(0);
    expect(result.errors.length).toBe(1);
  });

  it('validate que devuelve exactamente true acepta', async () => {
    const result = await received(0, 5, { validate: () => true });
    expect(result.value).toBe(5);
  });

  it('un set local que validate rechaza lanza, no cambia y no envía', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const options = { validate: (value: unknown) => typeof value === 'number' };
    const [A, B] = [cartOf(a, ns, 0, options), cartOf(b, ns, 0, options)];
    await flush();
    const listener = vi.fn();
    (A as unknown as { subscribe: (fn: () => void) => void }).subscribe(listener);
    expect(() => A.set('texto')).toThrow(/cart/);
    await flush();
    expect(A.get()).toBe(0);
    expect(B.get()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it('un set local de otra forma (revisión por defecto) lanza', async () => {
    const a = await newTab();
    const A = cartOf(a, uniqueNamespace(), { items: 0 });
    expect(() => A.set('x')).toThrow();
    expect(() => A.set(null)).toThrow();
    expect(A.get()).toEqual({ items: 0 });
  });

  it('set con función valida el resultado', async () => {
    const a = await newTab();
    const A = cartOf(a, uniqueNamespace(), 0);
    expect(() => A.set((() => 'x') as never)).toThrow();
    A.set(((previous: number) => previous + 1) as never);
    expect(A.get()).toBe(1);
  });

  it('reset no pasa por validate aunque el inicial no lo cumpla', async () => {
    const a = await newTab();
    const A = cartOf(a, uniqueNamespace(), 0, { validate: (value: unknown) => value === 5 });
    expect(() => A.reset()).not.toThrow();
  });
});

describe('answer quitado no responde (hallazgo 5)', () => {
  it('un responder async en vuelo que se quita no publica su respuesta', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    let release: (value: number) => void = () => undefined;
    const off = a.Broadcast.in(ns as never).answer(
      'q' as never,
      (() =>
        new Promise<number>(resolve => {
          release = resolve;
        })) as never
    );
    const pending = b.Broadcast.in(ns as never).ask('q' as never, { timeout: 100 });
    await flush();
    off();
    release(42);
    expect(await pending).toBeUndefined();
  });
});

describe('includeSelf con una copia por suscriptor (hallazgo 6)', () => {
  it('un suscriptor que muta su copia no afecta al siguiente', async () => {
    const a = await newTab();
    const scope = a.Broadcast.in(uniqueNamespace() as never);
    let second: unknown;
    scope.subscribe(
      'c' as never,
      ((data: { n: number }) => {
        data.n = 99;
      }) as never
    );
    scope.subscribe(
      'c' as never,
      ((data: unknown) => {
        second = data;
      }) as never
    );
    scope.send('c' as never, { n: 1 } as never, { includeSelf: true });
    expect(second).toEqual({ n: 1 });
  });
});

describe('subscribe y config con errores claros (hallazgos 7 y 8)', () => {
  it('un objeto de handlers con valores que no son función lanza al suscribir', async () => {
    const a = await newTab();
    expect(() => a.Broadcast.subscribe('c' as never, { login: 5 } as never)).toThrow(/login/);
    expect(() => a.Broadcast.subscribe('c' as never, { login: () => 1 } as never)).not.toThrow();
    expect(() => a.Broadcast.subscribe('c' as never, { login: undefined } as never)).not.toThrow();
  });

  it('config con algo que no es un objeto lanza un error claro', async () => {
    const a = await newTab();
    for (const bad of [null, undefined, 5, 'x', []]) {
      expect(() => a.Broadcast.config(bad as never)).toThrow(/config/);
      expect(() => a.Broadcast.config(bad as never)).not.toThrow(TypeError);
    }
  });

  it('timeouts que no es un objeto lanza nombrando la opción y no cambia nada', async () => {
    const a = await newTab();
    for (const bad of ['x', null, 5, []]) {
      expect(() => a.Broadcast.config({ timeouts: bad as never })).toThrow(/timeouts/);
    }
  });
});

describe('timeouts inválidos rechazan la promesa (hallazgo 9)', () => {
  it('ask, waitFor y countTabs devuelven una promesa rechazada, no lanzan', async () => {
    const a = await newTab();
    let asked: unknown;
    let waited: unknown;
    let counted: unknown;
    expect(() => {
      asked = a.Broadcast.ask('x' as never, { timeout: Number.NaN });
      waited = a.Broadcast.waitFor('x' as never, (() => true) as never, { timeout: -1 });
      counted = a.Broadcast.countTabs('x' as never, { timeout: Infinity });
    }).not.toThrow();
    await expect(asked).rejects.toThrow(/ask\.timeout/);
    await expect(waited).rejects.toThrow(/waitFor\.timeout/);
    await expect(counted).rejects.toThrow(/countTabs\.timeout/);
  });
});

describe('onSubscribeError que falla y thenables hostiles (hallazgo 10)', () => {
  it('un onSubscribeError async que rechaza va a console.error y no a unhandledRejection', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const seen: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      seen.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    a.Broadcast.config({
      onSubscribeError: (async () => {
        throw new Error('async-handler');
      }) as never,
    });
    a.Broadcast.in(ns as never).subscribe(
      'c' as never,
      (() => {
        throw new Error('listener');
      }) as never
    );
    await flush();
    b.Broadcast.in(ns as never).send('c' as never, 1 as never);
    await flush();
    await new Promise(resolve => setTimeout(resolve, 20));
    process.off('unhandledRejection', onUnhandled);
    expect(seen).toEqual([]);
    expect(consoleError).toHaveBeenCalled();
  });

  it('un thenable cuyo then lanza se avisa y no rompe al resto', async () => {
    const errors: unknown[] = [];
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    a.Broadcast.config({ onSubscribeError: error => errors.push(error) });
    const later = vi.fn();
    a.Broadcast.in(ns as never).subscribe(
      'c' as never,
      (() => ({
        then() {
          throw new Error('boom-then');
        },
      })) as never
    );
    a.Broadcast.in(ns as never).subscribe('c' as never, later as never);
    await flush();
    b.Broadcast.in(ns as never).send('c' as never, 1 as never);
    await flush();
    expect(errors.length).toBe(1);
    expect(later).toHaveBeenCalledTimes(1);
  });

  it('watchRejection nunca lanza aunque then sea un getter que lanza', async () => {
    const a = await newTab();
    const hostile = {
      get then(): never {
        throw new Error('getter');
      },
    };
    a.config.configure({ onSubscribeError: () => undefined });
    expect(() => a.config.watchRejection(hostile, 'root:x')).not.toThrow();
  });
});
