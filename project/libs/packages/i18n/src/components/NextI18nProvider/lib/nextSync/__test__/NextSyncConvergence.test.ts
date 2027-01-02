import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seeded, SimNetwork } from '../../../../../__test__/simNetwork';
import { createNextInstance } from '../../createNextInstance';
import { createPersist } from '@lib/createPersist';
import { NextSync } from '../index';

const LOCALES = ['es', 'en', 'fr'];

const cookie = () => createPersist({ type: 'cookie', sameSite: 'lax' }).read();

const clearCookies = () => {
  document.cookie = 'locale=; max-age=0; path=/';
  document.cookie = 'locale-pending=; max-age=0; path=/';
};

/**
 * Una pestaña de Next de mentira: pinta `locale`, y `router.refresh()` lee la cookie en ese momento y la pinta más tarde (la entrega de los repintados la decide la prueba).
 */
class SimTab {
  locale = 'es';

  readonly sync: NextSync;

  readonly paints: (() => void)[] = [];

  constructor(network: SimNetwork) {
    this.sync = new NextSync({
      persistence: createPersist({ type: 'cookie', sameSite: 'lax' }),
      locales: LOCALES,
    });
    this.render();
    this.sync.start({ cookieName: 'locale', broadcast: network.peer() });
    this.sync.reconcile(undefined, false);
  }

  render() {
    const instance = createNextInstance({
      locale: this.locale,
      locales: LOCALES,
      defaultLocale: 'es',
      dictionary: {},
      cookie: { name: 'locale', maxAge: 1000, sameSite: 'lax' },
      pending: this.sync.pending,
      refresh: () => this.refresh(),
      broadcast: this.sync.broadcast,
      queue: this.sync.queue,
      onChoose: this.sync.choose,
      current: this.sync.latest,
    } as never);
    this.sync.update({ locale: this.locale, locales: LOCALES, instance } as never);
    return instance;
  }

  refresh() {
    const sent = cookie();
    this.paints.push(() => this.paint(sent));
  }

  paint(value: string | undefined) {
    const previous = this.locale;
    if (value && LOCALES.includes(value)) this.locale = value;
    this.render();
    if (this.locale !== previous) this.sync.reconcile(undefined, false);
  }

  click(locale: string) {
    void this.render().setLocale(locale);
  }
}

describe('Next: pestañas que eligen a la vez convergen a la última elección', () => {
  beforeEach(() => {
    clearCookies();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearCookies();
  });

  const modes = [
    { name: 'repintados en orden, mensajes inmediatos', ordered: true, immediate: true },
    { name: 'repintados desordenados, mensajes inmediatos', ordered: false, immediate: true },
    { name: 'repintados en orden, mensajes con latencia', ordered: true, immediate: false },
    { name: 'repintados desordenados, mensajes con latencia', ordered: false, immediate: false },
  ];

  for (const { name, ordered, immediate } of modes) {
    it(`300 semillas, 2 a 4 pestañas (${name})`, async () => {
      const failures: string[] = [];
      for (let seed = 1; seed <= 300; seed += 1) {
        clearCookies();
        const random = seeded(seed);
        const network = new SimNetwork();
        const tabs: SimTab[] = [];
        const count = 2 + Math.floor(random() * 3);
        for (let index = 0; index < count; index += 1) tabs.push(new SimTab(network));
        let clicks = 6 + Math.floor(random() * 10);
        for (let guard = 0; guard < 5_000; guard += 1) {
          const painting = tabs.flatMap(tab => tab.paints.map((_, index) => ({ tab, index })));
          const total = network.queue.length + painting.length + Math.min(clicks, 1);
          if (total === 0) break;
          let pick = Math.floor(random() * total);
          if (pick < network.queue.length) {
            network.deliverOne(random);
          } else if ((pick -= network.queue.length) < painting.length) {
            const item = painting[pick] as (typeof painting)[number];
            let { index } = item;
            if (ordered) index = 0;
            item.tab.paints.splice(index, 1)[0]?.();
          } else {
            clicks -= 1;
            const tab = tabs[Math.floor(random() * tabs.length)] as SimTab;
            tab.click(LOCALES[Math.floor(random() * LOCALES.length)] as string);
          }
          if (immediate) while (network.deliverOne(random));
          await Promise.resolve();
        }
        await new Promise(resolve => setTimeout(resolve, 0));
        const seen = tabs.map(tab => tab.locale);
        const expected = network.winner();
        if (seen.some(locale => locale !== expected) || cookie() !== expected) {
          failures.push(`seed ${seed}: pestañas=${seen} cookie=${cookie()} esperado=${expected}`);
        }
        for (const tab of tabs) tab.sync.pending.dispose();
      }
      expect(failures).toEqual([]);
    });
  }
});
