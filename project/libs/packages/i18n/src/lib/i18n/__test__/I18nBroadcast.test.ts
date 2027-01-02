import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from '../createI18n';

class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];

  onmessage: ((event: { data: unknown }) => void) | null = null;

  onmessageerror: (() => void) | null = null;

  closed = false;

  constructor(readonly name: string) {
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(data: unknown): void {
    const copy = structuredClone(data);
    for (const other of FakeBroadcastChannel.instances) {
      if (other === this || other.name !== this.name || other.closed) continue;
      queueMicrotask(() => {
        if (!other.closed) other.onmessage?.({ data: copy });
      });
    }
  }

  close(): void {
    this.closed = true;
  }
}

const loaders = { es: { '': { title: 'Productos' } }, en: { '': { title: 'Products' } } };

const tab = async () => {
  vi.resetModules();
  const { Broadcast } = await import('@haui-ju/web/broadcast-channel');
  const i18n = createI18n({
    locales: ['es', 'en'] as const,
    defaultLocale: 'es',
    loaders,
    detect: false,
    persist: 'cookie',
    broadcast: Broadcast,
  });
  await i18n.ready();
  return { i18n, Broadcast };
};

beforeEach(() => {
  FakeBroadcastChannel.instances = [];
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  document.cookie = 'locale=; max-age=0; path=/';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('i18n con la clase Broadcast real de @haui-ju/web', () => {
  it('una pestaña avisa a otra y una pestaña nueva pregunta el idioma', async () => {
    const first = await tab();
    const second = await tab();
    await first.i18n.setLocale('en');
    await vi.waitFor(() => expect(second.i18n.getLocale()).toBe('en'));
    document.cookie = 'locale=; max-age=0; path=/';
    const third = await tab();
    await vi.waitFor(() => expect(third.i18n.getLocale()).toBe('en'));
    for (const item of [first, second, third]) {
      item.i18n.dispose();
      item.Broadcast.dispose();
    }
  });
});
