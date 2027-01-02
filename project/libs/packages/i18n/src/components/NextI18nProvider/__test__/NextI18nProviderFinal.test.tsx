import { act } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocale } from '@hooks/useLocale';
import { installFakeChannel } from '../../../__test__/fakeBroadcastChannel';
import NextI18nProvider from '../index';

const refresh = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => '/es/about',
}));

const Clear = () => {
  const { clearPending, pending } = useLocale();
  return (
    <button type="button" onClick={clearPending}>
      {String(pending)}
    </button>
  );
};

const Burst = ({ choices = ['en', 'es', 'en', 'es', 'en'] }: { choices?: string[] }) => {
  const { setLocale } = useLocale();
  return (
    <button
      type="button"
      onClick={() => {
        for (const next of choices) void setLocale(next);
      }}
    >
      burst
    </button>
  );
};

const props = {
  locale: 'es',
  locales: ['es', 'en'],
  defaultLocale: 'es',
  dictionary: { title: 'Productos' },
  cookie: { name: 'locale', maxAge: 60_000, sameSite: 'lax' as const },
};

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

let host: HTMLElement;
let root: Root;
let restore: () => void;

const show = (element: ReactElement) => {
  act(() => root.render(element));
};

const navigated = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 200));
  });

const reset = () => {
  document.cookie = 'locale=; max-age=0; path=/';
  document.cookie = 'locale-pending=; max-age=0; path=/';
  for (const meta of document.head.querySelectorAll('meta[name="robots"]')) meta.remove();
};

describe('NextI18nProvider: pasada final', () => {
  beforeEach(() => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    refresh.mockClear();
    replace.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    reset();
    restore = installFakeChannel();
    host = document.createElement('div');
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    restore();
    reset();
    vi.restoreAllMocks();
  });

  it('cambiar la identidad de resolve no reinicia los reintentos ni repite el guardado', async () => {
    document.cookie = 'locale-pending=en; path=/';
    const save = vi.fn(async () => {
      throw new Error('caído');
    });
    const view = (resolve: () => Promise<string>) => (
      <NextI18nProvider {...props} locale="en" origin="local" save={save} resolve={resolve}>
        <Clear />
      </NextI18nProvider>
    );
    show(view(async () => 'en'));
    await act(async () => undefined);
    for (let index = 0; index < 5; index += 1) {
      show(view(async () => 'en'));
      await act(async () => undefined);
    }
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('una pestaña que no estaba escuchando el canal aplica la cookie más nueva al hidratar', () => {
    document.cookie = 'locale=en; path=/';
    show(
      <NextI18nProvider {...props} origin="local">
        <Clear />
      </NextI18nProvider>
    );
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(document.cookie).toContain('locale=en');
  });

  it('con el idioma en la URL la cookie no se actualiza en una página 404', () => {
    document.cookie = 'locale=en; path=/';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.append(meta);
    show(
      <NextI18nProvider {...props} origin="local" routing>
        <Clear />
      </NextI18nProvider>
    );
    expect(document.cookie).toContain('locale=en');
  });

  it('con el idioma en la URL la cookie sigue al idioma de una página que existe', () => {
    document.cookie = 'locale=en; path=/';
    show(
      <NextI18nProvider {...props} origin="local" routing>
        <Clear />
      </NextI18nProvider>
    );
    expect(document.cookie).toContain('locale=es');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('con el idioma en la URL una ráfaga de cambios navega una sola vez y la última gana', async () => {
    show(
      <NextI18nProvider {...props} origin="local" routing>
        <Burst />
      </NextI18nProvider>
    );
    const button = host.querySelector('button') as HTMLButtonElement;
    act(() => button.click());
    await navigated();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenLastCalledWith('/en/about');
    show(
      <NextI18nProvider {...props} locale="en" origin="local" routing>
        <Burst />
      </NextI18nProvider>
    );
    await navigated();
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('con el idioma en la URL, si la navegación en vuelo confirma otro idioma navega al último pedido', async () => {
    show(
      <NextI18nProvider {...props} origin="local" routing>
        <Burst choices={['en']} />
      </NextI18nProvider>
    );
    const button = host.querySelector('button') as HTMLButtonElement;
    act(() => button.click());
    await navigated();
    expect(replace).toHaveBeenCalledTimes(1);
    show(
      <NextI18nProvider {...props} origin="local" routing>
        <Burst choices={['es']} />
      </NextI18nProvider>
    );
    act(() => button.click());
    await navigated();
    expect(replace).toHaveBeenCalledTimes(1);
    show(
      <NextI18nProvider {...props} locale="en" origin="local" routing>
        <Burst choices={['es']} />
      </NextI18nProvider>
    );
    expect(replace).toHaveBeenCalledTimes(2);
    expect(replace).toHaveBeenLastCalledWith('/es/about');
  });

  it('en modo cookie una ráfaga refresca una sola vez y no vuelve a hacerlo al confirmarse el último idioma', async () => {
    show(
      <NextI18nProvider {...props} origin="local">
        <Burst />
      </NextI18nProvider>
    );
    const button = host.querySelector('button') as HTMLButtonElement;
    act(() => button.click());
    await navigated();
    expect(refresh).toHaveBeenCalledTimes(1);
    show(
      <NextI18nProvider {...props} locale="en" origin="local">
        <Burst />
      </NextI18nProvider>
    );
    await navigated();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('en modo cookie, si el refresco en vuelo confirma otro idioma refresca otra vez por el último pedido', async () => {
    show(
      <NextI18nProvider {...props} origin="local">
        <Burst choices={['en', 'es', 'en', 'es']} />
      </NextI18nProvider>
    );
    const button = host.querySelector('button') as HTMLButtonElement;
    act(() => button.click());
    await navigated();
    expect(refresh).toHaveBeenCalledTimes(1);
    show(
      <NextI18nProvider {...props} locale="en" origin="local">
        <Burst choices={['en', 'es', 'en', 'es']} />
      </NextI18nProvider>
    );
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('clearPending del useLocale borra el pendiente', () => {
    document.cookie = 'locale-pending=en; path=/';
    show(
      <NextI18nProvider {...props} locale="en" origin="local">
        <Clear />
      </NextI18nProvider>
    );
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toBe('true');
    act(() => button.click());
    expect(button.textContent).toBe('false');
    expect(document.cookie).not.toContain('locale-pending');
  });
});
