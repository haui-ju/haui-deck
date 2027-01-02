import type { ComponentProps } from 'react';
import { Broadcast } from '@haui-ju/web/broadcast-channel';
import { createI18n } from '../../src';
import type { I18nProvider } from '../../src/next/client';

declare module '@haui-ju/web/broadcast-channel' {
  interface Channels {
    session: { type: 'login'; redirectUrl: string } | { type: 'logout'; redirect: boolean };
  }
  interface Namespaces {
    shop: { cart: { items: number } };
    chat: { typing: boolean; room: { id: string } };
  }
}

const loaders = { es: { '': { title: 'Productos' } }, en: { '': { title: 'Products' } } };

export const i18n = createI18n({
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  broadcast: Broadcast,
});

export const nextBroadcast: ComponentProps<typeof I18nProvider>['broadcast'] = Broadcast;
