import { act } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NextI18nProvider from '@components/NextI18nProvider';
import Link from '../index';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/en/about',
}));

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

const props = {
  locale: 'en',
  locales: ['es', 'en'],
  defaultLocale: 'es',
  dictionary: {},
  cookie: { name: 'locale', maxAge: 60_000, sameSite: 'lax' as const },
  routing: true,
};

let host: HTMLElement;
let root: Root;

const hrefOf = (element: ReactElement): string | null => {
  act(() => root.render(<NextI18nProvider {...props}>{element}</NextI18nProvider>));
  return host.querySelector('a')?.getAttribute('href') ?? null;
};

describe('Link', () => {
  beforeEach(() => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('antepone el idioma activo', () => {
    expect(hrefOf(<Link href="/products?x=1">a</Link>)).toBe('/en/products?x=1');
  });

  it('locale enlaza a otro idioma; uno inexistente usa el activo', () => {
    expect(
      hrefOf(
        <Link href="/products" locale="es">
          a
        </Link>
      )
    ).toBe('/es/products');
    expect(
      hrefOf(
        <Link href="/products" locale="xx">
          a
        </Link>
      )
    ).toBe('/en/products');
  });

  it('una dirección con esquema no se toca', () => {
    expect(hrefOf(<Link href="https://example.com/a">a</Link>)).toBe('https://example.com/a');
    expect(hrefOf(<Link href="mailto:a@b.c">a</Link>)).toBe('mailto:a@b.c');
  });

  it('un href vacío o relativo a la página actual no se toca', () => {
    expect(hrefOf(<Link href="">a</Link>)).toBe('');
    expect(hrefOf(<Link href=".">a</Link>)).toBe('.');
    expect(hrefOf(<Link href="../x">a</Link>)).toBe('../x');
  });

  it('//host se trata como ruta interna, no como otro sitio', () => {
    expect(hrefOf(<Link href="//evil.com">a</Link>)).toBe('/en/evil.com');
  });

  it('un href que empieza con # o ? no se toca', () => {
    expect(hrefOf(<Link href="#faq">a</Link>)).toBe('#faq');
    expect(hrefOf(<Link href="?tab=1">a</Link>)).toBe('?tab=1');
  });
});
