import { act } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocale } from '@hooks/useLocale';
import { useT } from '@hooks/useT';
import { blockCookies } from '../../../__test__/blockCookies';
import { FakeNetwork } from '../../../__test__/fakeBroadcast';
import NextI18nProvider from '../index';

const refresh = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => '/es/about',
}));

const Probe = () => {
  const t = useT();
  const { locale, setLocale, pending } = useLocale();
  return (
    <button type="button" onClick={() => void setLocale('en')}>
      {locale}:{(t as unknown as (key: string) => string)('title')}
      {pending && ':pending'}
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

const show = (element: ReactElement) => {
  act(() => root.render(element));
};

const navigated = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 200));
  });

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

  it('al montar corrige la cookie si difiere del idioma que decidió el backend', () => {
    document.cookie = 'locale=es; path=/';
    show(
      <NextI18nProvider {...props} locale="en" origin="backend" dictionary={{ title: 'Products' }}>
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
    await navigated();
    expect(save).toHaveBeenCalledWith('en');
    expect(replace).toHaveBeenCalledWith('/en/about?tab=1#top');
    expect(refresh).not.toHaveBeenCalled();
    expect(document.cookie).toContain('locale=en');
    window.history.pushState({}, '', '/');
  });

  it('con routing, si save falla navega igual y deja el idioma pendiente', async () => {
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
    await navigated();
    expect(replace).toHaveBeenCalledWith('/en/about');
    expect(document.cookie).toContain('locale-pending=en');
    expect(button().textContent).toContain(':pending');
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

  describe('sincronía', () => {
    const later = (value: string | undefined) => vi.fn(async () => value);

    const down = async () => {
      throw new Error('caído');
    };

    const setVisibility = (state: 'visible' | 'hidden') => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    };

    const comeBack = async () => {
      setVisibility('visible');
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
    };

    beforeEach(() => {
      vi.useFakeTimers();
      document.cookie = 'locale-pending=; max-age=0; path=/';
    });

    afterEach(() => {
      Reflect.deleteProperty(document, 'visibilityState');
      vi.useRealTimers();
    });

    it('si el servidor no obtuvo respuesta reintenta resolve a 1 s y aplica su idioma', async () => {
      const resolve = later('en');
      show(
        <NextI18nProvider {...props} origin="fallback" resolve={resolve} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(999));
      expect(resolve).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(resolve).toHaveBeenCalledWith();
      expect(document.cookie).toContain('locale=en');
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('reintenta a los 3 s más si el primer reintento falla', async () => {
      const resolve = vi
        .fn<() => Promise<string>>()
        .mockRejectedValueOnce(new Error('caído'))
        .mockResolvedValue('en');
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      show(
        <NextI18nProvider {...props} origin="fallback" resolve={resolve} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(resolve).toHaveBeenCalledTimes(1);
      expect(refresh).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(3_000));
      expect(resolve).toHaveBeenCalledTimes(2);
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('no reintenta si el servidor sí obtuvo respuesta del backend', async () => {
      const resolve = later('en');
      show(
        <NextI18nProvider {...props} origin="backend" resolve={resolve} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(resolve).not.toHaveBeenCalled();
    });

    it('si el usuario elige otro idioma el reintento no lo pisa', async () => {
      const resolve = later('es');
      show(
        <NextI18nProvider {...props} origin="fallback" resolve={resolve} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(async () => {
        button().click();
      });
      show(
        <NextI18nProvider
          {...props}
          locale="en"
          origin="fallback"
          resolve={resolve}
          revalidate={false}
        >
          <Probe />
        </NextI18nProvider>
      );
      refresh.mockClear();
      await act(() => vi.advanceTimersByTimeAsync(5_000));
      expect(resolve).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
    });

    it('con un guardado pendiente no reintenta resolve', async () => {
      document.cookie = 'locale-pending=en; path=/';
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const resolve = later('es');
      show(
        <NextI18nProvider
          {...props}
          origin="fallback"
          resolve={resolve}
          save={down}
          revalidate={false}
        >
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(5_000));
      expect(resolve).not.toHaveBeenCalled();
    });

    it('al volver a la pestaña consulta resolve como mucho una vez por minInterval', async () => {
      const resolve = later('en');
      show(
        <NextI18nProvider
          {...props}
          origin="backend"
          resolve={resolve}
          revalidate={{ minInterval: 60_000 }}
        >
          <Probe />
        </NextI18nProvider>
      );
      await comeBack();
      expect(resolve).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      await comeBack();
      expect(resolve).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(document.cookie).toContain('locale=en');
      await comeBack();
      expect(resolve).toHaveBeenCalledTimes(1);
    });

    it('con revalidate en false no consulta al volver a la pestaña', async () => {
      const resolve = later('en');
      show(
        <NextI18nProvider {...props} origin="backend" resolve={resolve} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(120_000));
      await comeBack();
      expect(resolve).not.toHaveBeenCalled();
    });

    it('al volver a la pestaña no consulta si hay un guardado pendiente', async () => {
      document.cookie = 'locale-pending=es; path=/';
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const resolve = later('en');
      show(
        <NextI18nProvider
          {...props}
          origin="backend"
          resolve={resolve}
          save={down}
          revalidate={{ minInterval: 1_000 }}
        >
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(2_000));
      await comeBack();
      expect(resolve).not.toHaveBeenCalled();
    });

    it('con el idioma en la URL no consulta resolve', async () => {
      const resolve = later('en');
      show(
        <NextI18nProvider
          {...props}
          routing
          origin="local"
          resolve={resolve}
          revalidate={{ minInterval: 1_000 }}
        >
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(2_000));
      await comeBack();
      expect(resolve).not.toHaveBeenCalled();
    });

    let net: FakeNetwork;

    beforeEach(() => {
      net = new FakeNetwork();
    });

    it('avisa a las demás pestañas al elegir un idioma', async () => {
      show(
        <NextI18nProvider {...props} broadcast={net.tab()} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      const other = net.tab();
      other.record();
      await act(async () => {
        button().click();
      });
      expect(other.received).toEqual(['en']);
    });

    it('aplica el idioma que elige otra pestaña (cookie y refresh) sin avisar de vuelta', async () => {
      show(
        <NextI18nProvider {...props} broadcast={net.tab()} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      const other = net.tab();
      other.record();
      act(() => other.post('en'));
      expect(document.cookie).toContain('locale=en');
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(other.received).toEqual([]);
    });

    it('ignora un mensaje con un idioma que no existe o el que ya tiene', () => {
      show(
        <NextI18nProvider {...props} broadcast={net.tab()} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      const other = net.tab();
      act(() => other.post('xx'));
      act(() => other.post('es'));
      expect(refresh).not.toHaveBeenCalled();
    });

    it('al cargar con un guardado pendiente lo reintenta y lo borra', async () => {
      document.cookie = 'locale-pending=es; path=/';
      const save = vi.fn(async () => undefined);
      show(
        <NextI18nProvider {...props} save={save} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(save).toHaveBeenCalledWith('es');
      expect(document.cookie).not.toContain('locale-pending=es');
    });

    it('un guardado pendiente se reintenta al volver la red', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const save = vi
        .fn<(locale: string) => Promise<void>>()
        .mockRejectedValueOnce(new Error('caído'))
        .mockResolvedValue(undefined);
      show(
        <NextI18nProvider {...props} save={save} revalidate={false}>
          <Probe />
        </NextI18nProvider>
      );
      await act(async () => {
        button().click();
      });
      expect(button().textContent).toContain(':pending');
      await act(async () => {
        window.dispatchEvent(new Event('online'));
      });
      expect(save).toHaveBeenCalledTimes(2);
      expect(button().textContent).not.toContain(':pending');
    });
  });
});

describe('NextI18nProvider: broadcast', () => {
  beforeEach(() => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    refresh.mockClear();
    replace.mockClear();
    document.cookie = 'locale=; max-age=0; path=/';
    document.cookie = 'locale-pending=; max-age=0; path=/';
    host = document.createElement('div');
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    document.cookie = 'locale=; max-age=0; path=/';
  });

  it('una pestaña nueva aplica el idioma que responde otra (cookie y refresh)', async () => {
    const net = new FakeNetwork();
    net.tab().answering(() => 'en');
    show(
      <NextI18nProvider {...props} origin="local" broadcast={net.tab()} revalidate={false}>
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => undefined);
    expect(net.asked).toEqual(['i18n:locale-locale']);
    expect(document.cookie).toContain('locale=en');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('con el idioma en la URL no hay sincronía aunque se pase broadcast', async () => {
    const net = new FakeNetwork();
    net.tab().answering(() => 'en');
    const tab = net.tab();
    show(
      <NextI18nProvider {...props} routing broadcast={tab} revalidate={false}>
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => undefined);
    expect(net.asked).toEqual([]);
    expect(tab.open()).toBe(0);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('sin broadcast cada pestaña va por su cuenta', async () => {
    const net = new FakeNetwork();
    const other = net.tab();
    show(
      <NextI18nProvider {...props} revalidate={false}>
        <Probe />
      </NextI18nProvider>
    );
    await act(async () => {
      button().click();
    });
    other.post('en');
    expect(net.sent).toEqual([
      { channel: 'i18n:locale-locale', data: { locale: 'en', version: expect.any(Object) } },
    ]);
    expect(other.open()).toBe(0);
  });
});
