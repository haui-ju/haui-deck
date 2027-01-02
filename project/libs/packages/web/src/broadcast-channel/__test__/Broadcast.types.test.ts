import { describe, expect, expectTypeOf, it } from 'vitest';
import type { Scope, SharedState } from '../broadcast-channel.type';
import { Broadcast } from '../index';
import type { ChannelMap, NamespaceChannels, NamespaceName, Namespaces } from '../index';

interface Session {
  session: { type: 'login'; redirectUrl: string } | { type: 'logout'; redirect: boolean };
  ping: { at: number };
}

interface Shop {
  cart: { items: number };
  stock: { sku: string; left: number };
}

declare const root: Scope<Session>;
declare const shop: Scope<Shop>;

const typeChecks = async (): Promise<void> => {
  shop.send('cart', { items: 3 });
  shop.send('cart', { items: 3 }, { includeSelf: true });
  // @ts-expect-error
  shop.send('cart', { items: 'tres' });
  // @ts-expect-error
  shop.send('carrito', { items: 3 });
  // @ts-expect-error
  shop.subscribe('session', () => undefined);
  // @ts-expect-error
  shop.ask('carrito');
  // @ts-expect-error
  shop.sharedState('carrito', { items: 0 });
  // @ts-expect-error
  shop.sharedState('cart', { items: 'cero' });
  // @ts-expect-error
  shop.answer('cart', () => ({ items: 'x' }));

  shop.subscribe('cart', data => {
    expectTypeOf(data).toEqualTypeOf<{ items: number }>();
  });

  root.subscribe('session', {
    login: data => {
      expectTypeOf(data).toEqualTypeOf<{ type: 'login'; redirectUrl: string }>();
    },
    logout: data => {
      expectTypeOf(data).toEqualTypeOf<{ type: 'logout'; redirect: boolean }>();
    },
  });
  root.subscribe('session', { login: () => undefined });
  // @ts-expect-error
  root.subscribe('session', { otro: () => undefined });
  // @ts-expect-error
  root.subscribe('ping', { login: () => undefined });
  root.subscribe('ping', data => {
    expectTypeOf(data).toEqualTypeOf<{ at: number }>();
  });

  const login = await root.waitFor('session', data => data.type === 'login');
  expectTypeOf(login).toEqualTypeOf<{ type: 'login'; redirectUrl: string } | undefined>();

  const explicit = await root.waitFor(
    'session',
    (data): data is { type: 'logout'; redirect: boolean } => data.type === 'logout'
  );
  expectTypeOf(explicit).toEqualTypeOf<{ type: 'logout'; redirect: boolean } | undefined>();

  const anyMessage = await root.waitFor('session', () => Math.random() > 0.5);
  expectTypeOf(anyMessage).toEqualTypeOf<Session['session'] | undefined>();

  const asked = await shop.ask('cart');
  expectTypeOf(asked).toEqualTypeOf<{ items: number } | undefined>();
  expectTypeOf(await shop.countTabs('cart')).toEqualTypeOf<number>();

  const cart = shop.sharedState('cart', { items: 0 });
  expectTypeOf(cart).toEqualTypeOf<SharedState<{ items: number }>>();
  cart.set({ items: 1 });
  cart.set(previous => ({ items: previous.items + 1 }));
  // @ts-expect-error
  cart.set({ items: 'x' });
  expectTypeOf(cart.get()).toEqualTypeOf<{ items: number }>();
  expectTypeOf(cart.initial).toEqualTypeOf<{ items: number }>();
};

describe('tipos', () => {
  it('sin declarar nada, los canales aceptan cualquier nombre y cualquier dato', () => {
    expectTypeOf<ChannelMap>().toEqualTypeOf<Record<string, unknown>>();
    expectTypeOf<NamespaceName>().toEqualTypeOf<string>();
    expectTypeOf<NamespaceChannels<'shop'>>().toEqualTypeOf<Record<string, unknown>>();
    Broadcast.send('lo-que-sea', { cualquier: 'dato' });
    Broadcast.in('cualquiera').send('otro', 1);
    expect(typeof typeChecks).toBe('function');
  });

  it('root está reservado: Namespaces.root solo admite undefined', () => {
    expectTypeOf<Namespaces['root']>().toEqualTypeOf<undefined>();
  });

  it('Broadcast expone los métodos del ámbito y los propios', () => {
    expectTypeOf(Broadcast.subscribe).toBeFunction();
    expectTypeOf(Broadcast.in).toBeFunction();
    expectTypeOf(Broadcast.reset).toEqualTypeOf<() => void>();
    expectTypeOf(Broadcast.dispose).toEqualTypeOf<() => void>();
    expectTypeOf(Broadcast.config).toBeFunction();
  });
});
