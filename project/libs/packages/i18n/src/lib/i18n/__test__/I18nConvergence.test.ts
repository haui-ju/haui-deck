import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seeded, SimNetwork } from '../../../__test__/simNetwork';
import { createI18n } from '../createI18n';
import type { I18n } from '../index';
import { loadScopes } from '@lib/loadScopes';

const LOCALES = ['es', 'en', 'it'] as const;

const loaders = {
  es: { '': { title: 'Productos' } },
  en: () => loadScopes({ '': async () => ({ default: { title: 'Products' } }) }),
  it: () => loadScopes({ '': async () => ({ default: { title: 'Prodotti' } }) }),
};

const clearCookie = () => {
  document.cookie = 'locale=; path=/; max-age=0';
  document.cookie = 'locale-pending=; path=/; max-age=0';
};

const flush = async () => {
  for (let index = 0; index < 20; index += 1) await Promise.resolve();
};

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

const tabs = async (net: SimNetwork, count: number): Promise<I18n[]> => {
  const list: I18n[] = [];
  for (let index = 0; index < count; index += 1) {
    list.push(
      createI18n({
        locales: LOCALES,
        defaultLocale: 'es',
        loaders,
        detect: false,
        persist: 'cookie',
        broadcast: net.peer(),
      })
    );
  }
  await Promise.all(list.map(tab => tab.ready()));
  return list;
};

describe('React: pestañas que eligen a la vez convergen a la última elección', () => {
  beforeEach(() => {
    clearCookie();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearCookie();
  });

  const modes = [
    { name: 'inmediata', immediate: true },
    { name: 'con latencia', immediate: false },
  ];

  for (const { name, immediate } of modes) {
    it(`300 semillas, 2 a 4 pestañas, clics alternados (entrega ${name})`, async () => {
      const failures: string[] = [];
      for (let seed = 1; seed <= 300; seed += 1) {
        clearCookie();
        const random = seeded(seed);
        const net = new SimNetwork();
        const list = await tabs(net, 2 + Math.floor(random() * 3));
        let clicks = 6 + Math.floor(random() * 14);
        while (clicks > 0 || net.queue.length > 0) {
          const click = clicks > 0 && (random() < 0.5 || net.queue.length === 0);
          if (click) {
            clicks -= 1;
            const tab = list[Math.floor(random() * list.length)] as I18n;
            void tab.setLocale(LOCALES[Math.floor(random() * LOCALES.length)] as string);
          } else {
            net.deliverOne(random);
          }
          if (immediate) while (net.deliverOne(random)) await flush();
          await flush();
        }
        await settle();
        const seen = list.map(tab => tab.getLocale());
        const expected = net.winner();
        if (!seen.every(locale => locale === expected)) {
          failures.push(`seed ${seed}: pestañas=${seen} esperado=${expected}`);
        }
        for (const tab of list) tab.dispose();
      }
      expect(failures).toEqual([]);
    });
  }
});
