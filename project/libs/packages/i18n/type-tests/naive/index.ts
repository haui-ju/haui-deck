import { Broadcast } from '@haui-ju/web/broadcast-channel';

declare module '@haui-ju/web/broadcast-channel' {
  interface Namespaces {
    shop: { cart: { items: number } };
  }
}

interface NaiveScope {
  ask: (channel: string) => Promise<unknown>;
}

interface Naive {
  in: (namespace: string) => NaiveScope;
}

export const naive: Naive = Broadcast;
