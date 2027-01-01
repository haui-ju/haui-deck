import { act } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocale } from '@hooks/useLocale';
import { useT } from '@hooks/useT';
import { blockCookies } from '@lib/i18n/__test__/blockCookies';
import NextI18nProvider from '../index';

const refresh = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => '/es/about',
}));

const Probe = () => {
  const t = useT();
  const { locale, setLocale } = useLocale();
  return (
    <button type="button" onClick={() => void setLocale('en')}>
      {locale}:{(t as unknown as (key: string) => string)('title')}
    </button>
  );
};

const props = {
  locale: 'es',
  locales: ['es', 'en'],
  defaultLocale: 'es',
  dictionary: { title: 'Productos' },
  cookie: { name: 'locale', maxAge: 60_000 },
};

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

let host: HTMLElement;
let root: Root;

const show = (element: ReactElement) => {
  act(() => root.render(element));
};

const button = () => host.querySelector('button') as HTMLButtonElement;

describe('NextI18nProvider', () => {
  beforeEach(() => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    refresh.mockClear();
    replace.mockClear();
    document.cookie = 'locale=; max-age=0; path=/';
    host = document.createElement('div');
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('reparte el idioma y el diccionario a useT y useLocale', () => {
    show(
      <NextI18nProvider {...props}>
        <Probe />
      </NextI18nProvider>
    );
    expect(button().textContent).toBe('es:Productos');
  });

  it('al montar corrige la cookie si difiere del idioma recibido', () => {
    document.cookie = 'locale=es; path=/';
    show(
      <NextI18nProvider {...props} locale="en" dictionary={{ title: 'Products' }}>
        <Probe />
      </NextI18nProvider>
    );
    expect(document.cookie).toContain('locale=en');
  });

  it('setLocale llama a save, escribe la cookie y refresca', async () => {
    const save = vi.fn(async () => undefined);
    show(
      <NextI18nProvider {...props} save={save}>
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => {
      button().click();
    });
    expect(save).toHaveBeenCalledWith('en');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('repinta cuando el servidor manda otro idioma por las props', () => {
    show(
      <NextI18nProvider {...props}>
        <Probe />
      </NextI18nProvider>
    );
    show(
      <NextI18nProvider {...props} locale="en" dictionary={{ title: 'Products' }}>
        <Probe />
      </NextI18nProvider>
    );
    expect(button().textContent).toBe('en:Products');
  });

  it('con routing navega a la misma ruta con el idioma nuevo, sin refrescar', async () => {
    window.history.pushState({}, '', '/es/about?tab=1#top');
    const save = vi.fn(async () => undefined);
    show(
      <NextI18nProvider {...props} routing save={save}>
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => {
      button().click();
    });
    expect(save).toHaveBeenCalledWith('en');
    expect(replace).toHaveBeenCalledWith('/en/about?tab=1#top');
    expect(refresh).not.toHaveBeenCalled();
    expect(document.cookie).toContain('locale=en');
    window.history.pushState({}, '', '/');
  });

  it('con routing, si save falla no navega', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    show(
      <NextI18nProvider
        {...props}
        routing
        save={async () => {
          throw new Error('boom');
        }}
      >
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => {
      button().click();
    });
    expect(replace).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('con las cookies bloqueadas monta sin lanzar', () => {
    const restore = blockCookies();
    expect(() =>
      show(
        <NextI18nProvider {...props} locale="en" dictionary={{ title: 'Products' }}>
          <Probe />
        </NextI18nProvider>
      )
    ).not.toThrow();
    expect(button().textContent).toBe('en:Products');
    restore();
  });
});
