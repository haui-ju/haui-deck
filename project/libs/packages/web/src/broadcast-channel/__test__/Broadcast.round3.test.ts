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
let offset = 0;
const base = Date.now();
const errors: unknown[] = [];

/** Reloj del sistema simulado: `offset` lo mueve (un salto hacia atrás es un offset negativo). */
const systemNow = (): number => base + offset;

beforeEach(() => {
  restore = installFakeChannel();
  tabs = [];
  offset = 0;
  errors.length = 0;
  vi.spyOn(Date, 'now').mockImplementation(systemNow);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  for (const tab of tabs) tab.Broadcast.dispose();
  vi.restoreAllMocks();
  restore();
});

const newTab = async (): Promise<Tab> => {
  const tab = await createTab();
  tab.Broadcast.config({ onSubscribeError: error => errors.push(error) });
  tabs.push(tab);
  return tab;
};

const cartOf = (tab: Tab, ns: string, initial: unknown = 0, options?: unknown): Cart =>
  tab.Broadcast.in(ns as never).sharedState(
    'cart' as never,
    initial as never,
    options as never
  ) as unknown as Cart;

const inject = (name: string, data: unknown, kind = 'message', from = 'evil'): void => {
  const foreign = new FakeBroadcastChannel(name);
  foreign.postMessage({ kind, id: 'foreign', from, data });
  foreign.close();
};

describe('ronda 3: reloj del sistema', () => {
  it('un salto del reloj del sistema 10 min hacia atrás: las pestañas siguen aceptándose', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    A.set(1);
    await flush();
    expect(B.get()).toBe(1);
    offset = -600_000;
    A.set(2);
    await flush();
    expect([A.get(), B.get()]).toEqual([2, 2]);
    B.set(3);
    await flush();
    expect([A.get(), B.get()]).toEqual([3, 3]);
    expect(errors.length).toBe(0);
  });

  it('una pestaña con la hora del sistema adelantada 1 h ya no diverge: comparte Date.now con las demás', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    offset = 3_600_000;
    A.set(1);
    await flush();
    B.set(2);
    await flush();
    expect([A.get(), B.get()]).toEqual([2, 2]);
  });

  it('forjado en el límite exacto con contador máximo: las escrituras siguientes convergen', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const [A, B] = [cartOf(a, ns), cartOf(b, ns)];
    await flush();
    inject(`${ns}:cart:state`, {
      value: 9,
      wall: systemNow() + 60_000,
      counter: Number.MAX_SAFE_INTEGER,
      tab: 'x',
    });
    await flush();
    offset += 1;
    A.set(5);
    await flush();
    offset += 1;
    B.set(6);
    await flush();
    expect([A.get(), B.get()]).toEqual([6, 6]);
  });

  it('un forjado a 60 s por delante solo adelanta la cota 60 s por mensaje aceptado', async () => {
    const [a] = [await newTab()];
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    inject(`${ns}:cart:state`, { value: 1, wall: systemNow() + 60_000, counter: 0, tab: 'x' });
    inject(`${ns}:cart:state`, { value: 2, wall: systemNow() + 120_001, counter: 0, tab: 'y' });
    await flush();
    expect(A.get()).toBe(1);
    expect(errors.length).toBe(1);
  });
});

describe('ronda 3: reinicio con el valor inicial propio', () => {
  it('state.reset() con un validate que rechaza el inicial converge en los pares', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const options = { validate: (value: unknown) => typeof value === 'number' && value > 0 };
    const [A, B] = [cartOf(a, ns, 0, options), cartOf(b, ns, 0, options)];
    await flush();
    A.set(5);
    await flush();
    expect(B.get()).toBe(5);
    A.reset();
    await flush();
    expect(A.get()).toBe(0);
    expect(B.get()).toBe(0);
    expect(errors.length).toBe(0);
  });

  it('un reinicio de namespace con un validate que rechaza el inicial converge', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const options = { validate: (value: unknown) => typeof value === 'number' && value > 0 };
    const [A, B] = [cartOf(a, ns, 0, options), cartOf(b, ns, 0, options)];
    await flush();
    A.set(5);
    await flush();
    a.Broadcast.in(ns as never).reset();
    await flush();
    expect([A.get(), B.get()]).toEqual([0, 0]);
    expect(errors.length).toBe(0);
  });

  it('el reinicio recibido usa el inicial de cada pestaña, no el valor enviado', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const ns = uniqueNamespace();
    const A = cartOf(a, ns, 0);
    const B = cartOf(b, ns, 100);
    await flush();
    A.set(5);
    await flush();
    expect(B.get()).toBe(5);
    A.reset();
    await flush();
    expect(A.get()).toBe(0);
    expect(B.get()).toBe(100);
  });

  it('una pestaña nueva que pregunta tras un reinicio con validate restrictivo converge', async () => {
    const [a] = [await newTab()];
    const ns = uniqueNamespace();
    const options = { validate: (value: unknown) => typeof value === 'number' && value > 0 };
    const A = cartOf(a, ns, 0, options);
    await flush();
    A.set(5);
    A.reset();
    await flush();
    const b = await newTab();
    const B = cartOf(b, ns, 0, options);
    await flush();
    B.set(3);
    await flush();
    expect([A.get(), B.get()]).toEqual([3, 3]);
  });
});

describe('ronda 3: tope de la pestaña', () => {
  it('una pestaña de 2 MB se rechaza con un error y no se acepta', async () => {
    const [a] = [await newTab()];
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    inject(`${ns}:cart:state`, {
      value: 7,
      wall: systemNow() + 1_000,
      counter: 0,
      tab: 'z'.repeat(2_000_000),
    });
    await flush();
    expect(A.get()).toBe(0);
    expect(errors.length).toBe(1);
  });

  it('una pestaña de 64 caracteres se acepta y de 65 no', async () => {
    const [a] = [await newTab()];
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    inject(`${ns}:cart:state`, {
      value: 1,
      wall: systemNow() + 1,
      counter: 0,
      tab: 'a'.repeat(65),
    });
    await flush();
    expect(A.get()).toBe(0);
    inject(`${ns}:cart:state`, {
      value: 2,
      wall: systemNow() + 1,
      counter: 0,
      tab: 'a'.repeat(64),
    });
    await flush();
    expect(A.get()).toBe(2);
  });

  it('un reinicio de control enviado desde un id de más de 64 caracteres se rechaza', async () => {
    const [a] = [await newTab()];
    const ns = uniqueNamespace();
    const A = cartOf(a, ns);
    await flush();
    A.set(4);
    inject(
      '::control',
      { op: 'reset', target: ns, wall: systemNow() + 1_000, counter: 0 },
      'control',
      'e'.repeat(65)
    );
    await flush();
    expect(A.get()).toBe(4);
    expect(errors.length).toBe(1);
  });
});

describe('ronda 3: id de pestaña perezoso', () => {
  it('importar la librería no genera el id; se crea en el primer uso', async () => {
    vi.resetModules();
    const random = vi.spyOn(Math, 'random');
    const envelope = await import('@lib/envelope');
    await import('@broadcast/index');
    expect(random).not.toHaveBeenCalled();
    const first = envelope.getTabId();
    expect(random).toHaveBeenCalled();
    expect(envelope.getTabId()).toBe(first);
  });
});
