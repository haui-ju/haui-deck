import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLocale } from '@hooks/useLocale';
import NextI18nProvider from '../index';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/es/about',
}));

const Probe = () => {
  const { locale } = useLocale();
  return <span>{locale}</span>;
};

describe('NextI18nProvider en el servidor', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prerenderiza sin llamar a crypto.randomUUID (Next lo rechaza con cacheComponents)', () => {
    const uuid = vi.spyOn(globalThis.crypto, 'randomUUID');
    const html = renderToString(
      <NextI18nProvider
        locale="es"
        locales={['es', 'en']}
        defaultLocale="es"
        dictionary={{ title: 'Productos' }}
        cookie={{ name: 'locale', maxAge: 60_000, sameSite: 'lax' }}
      >
        <Probe />
      </NextI18nProvider>
    );
    expect(html).toContain('es');
    expect(uuid).not.toHaveBeenCalled();
  });
});
