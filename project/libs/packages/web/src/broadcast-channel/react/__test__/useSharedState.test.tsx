import { StrictMode, type FC } from 'react';
import { act } from 'react';
import { hydrateRoot, createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, installFakeChannel } from '@test/fakeBroadcastChannel';
import { createTab, type Tab } from '@test/tabs';
import type { SharedState } from '@broadcast/broadcast-channel.type';
import { useSharedState } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

interface Cart {
  items: number;
}

let restore: () => void;
let tabs: Tab[] = [];
let container: HTMLDivElement;
let root: Root | undefined;

const newTab = async (): Promise<Tab> => {
  const tab = await createTab();
  tabs.push(tab);
  return tab;
};

beforeEach(() => {
  restore = installFakeChannel();
  tabs = [];
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  for (const tab of tabs) tab.Broadcast.dispose();
  vi.restoreAllMocks();
  restore();
});

const makeBadge = (state: SharedState<Cart>, renders: { count: number }): FC => {
  const Badge: FC = () => {
    const cart = useSharedState(state);
    renders.count += 1;
    return <button>{cart.items}</button>;
  };
  return Badge;
};

describe('useSharedState', () => {
  it('pinta el valor actual y vuelve a pintar cuando otra pestaña lo cambia', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const Badge = makeBadge(cartB, { count: 0 });
    root = createRoot(container);
    act(() => root?.render(<Badge />));
    expect(container.textContent).toBe('0');
    cartA.set({ items: 4 });
    await act(flush);
    expect(container.textContent).toBe('4');
  });

  it('solo lee: set fuera de React actualiza el componente', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const Badge = makeBadge(cart, { count: 0 });
    root = createRoot(container);
    act(() => root?.render(<Badge />));
    act(() => cart.set(previous => ({ items: previous.items + 1 })));
    expect(container.textContent).toBe('1');
  });

  it('varios componentes con el mismo estado coinciden', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const One = makeBadge(cart, { count: 0 });
    const Two = makeBadge(cart, { count: 0 });
    root = createRoot(container);
    act(() =>
      root?.render(
        <>
          <One />
          <Two />
        </>
      )
    );
    act(() => cart.set({ items: 2 }));
    expect(container.textContent).toBe('22');
  });

  it('al desmontar deja de suscribirse', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const renders = { count: 0 };
    const Badge = makeBadge(cart, renders);
    root = createRoot(container);
    act(() => root?.render(<Badge />));
    act(() => root?.unmount());
    root = undefined;
    const before = renders.count;
    cart.set({ items: 1 });
    expect(renders.count).toBe(before);
  });

  it('modo estricto: se suscribe dos veces sin efectos raros y sigue sincronizado', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const Badge = makeBadge(cartB, { count: 0 });
    root = createRoot(container);
    act(() =>
      root?.render(
        <StrictMode>
          <Badge />
        </StrictMode>
      )
    );
    cartA.set({ items: 3 });
    await act(flush);
    expect(container.textContent).toBe('3');
  });

  it('hidratación: usa initial aunque el valor real ya sea otro, sin error de hidratación, y después pinta el real', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    cartA.set({ items: 3 });
    await flush();
    expect(cartB.get()).toEqual({ items: 3 });
    const Badge = makeBadge(cartB, { count: 0 });
    container.innerHTML = renderToString(<Badge />);
    expect(container.textContent).toBe('0');
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => {
      root = hydrateRoot(container, <Badge />, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(container.textContent).toBe('3');
  });

  it('el servidor pinta el valor inicial aunque la pestaña ya tenga otro', async () => {
    const a = await newTab();
    const cart = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    cart.set({ items: 8 });
    const Badge = makeBadge(cart, { count: 0 });
    expect(renderToString(<Badge />)).toContain('>0<');
  });

  it('varios cambios seguidos de otra pestaña: pinta el último', async () => {
    const [a, b] = [await newTab(), await newTab()];
    const cartA = a.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    const cartB = b.Broadcast.in('shop').sharedState('cart', { items: 0 }) as SharedState<Cart>;
    cartA.set({ items: 1 });
    await flush();
    const Badge = makeBadge(cartB, { count: 0 });
    root = createRoot(container);
    act(() => root?.render(<Badge />));
    expect(container.textContent).toBe('1');
    cartA.set({ items: 2 });
    await act(flush);
    expect(container.textContent).toBe('2');
  });
});
