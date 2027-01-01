import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocale } from '@hooks/useLocale';
import { createI18n } from '@lib/i18n/createI18n';
import I18nProvider from '@components/I18nProvider';

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

const Probe = () => {
  const { locale, pending, setLocale, retrySave } = useLocale();
  return (
    <div>
      <span data-testid="state">{`${locale}:${String(pending)}`}</span>
      <button type="button" id="set" onClick={() => void setLocale('en')} />
      <button type="button" id="retry" onClick={() => void retrySave()} />
    </div>
  );
};

let host: HTMLElement;
let root: Root;

const state = () => host.querySelector('[data-testid=state]')?.textContent;
const press = async (id: string) => {
  await act(async () => {
    (host.querySelector(`#${id}`) as HTMLButtonElement).click();
  });
};

describe('useLocale: pending y retrySave', () => {
  beforeEach(() => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    document.cookie = 'locale=; max-age=0; path=/';
    document.cookie = 'locale-pending=; max-age=0; path=/';
    host = document.createElement('div');
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.restoreAllMocks();
  });

  it('pending pasa a true cuando save falla y a false cuando retrySave lo guarda', async () => {
    let fail = true;
    const i18n = createI18n({
      locales: ['es', 'en'],
      defaultLocale: 'es',
      loaders: { es: { '': { a: 'a' } }, en: { '': { a: 'b' } } },
      detect: false,
      persist: {
        storage: 'cookie',
        save: async () => {
          if (fail) throw new Error('caído');
        },
      },
    });
    await i18n.ready();
    act(() =>
      root.render(
        <I18nProvider i18n={i18n}>
          <Probe />
        </I18nProvider>
      )
    );
    expect(state()).toBe('es:false');
    await press('set');
    expect(state()).toBe('en:true');
    fail = false;
    await press('retry');
    expect(state()).toBe('en:false');
  });
});
