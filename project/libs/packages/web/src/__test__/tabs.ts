import { vi } from 'vitest';

import type { Broadcast } from '@broadcast/index';
import type * as PoolModule from '@lib/channelPool';
import type * as ConfigModule from '@lib/config';
import type * as EnvelopeModule from '@lib/envelope';

/**
 * Una "pestaña" de prueba: su propia copia de la librería (con su propio id, canales y estado) conectada a la misma red de `FakeBroadcastChannel`.
 */
export interface Tab {
  Broadcast: typeof Broadcast;
  pool: typeof PoolModule;
  config: typeof ConfigModule;
  envelope: typeof EnvelopeModule;
}

/**
 * Crea una pestaña nueva: reinicia los módulos y los importa de nuevo.
 */
export const createTab = async (): Promise<Tab> => {
  vi.resetModules();
  const { Broadcast } = await import('@broadcast/index');
  const pool = await import('@lib/channelPool');
  const config = await import('@lib/config');
  const envelope = await import('@lib/envelope');
  return { Broadcast, pool, config, envelope };
};

let counter = 0;

/**
 * Namespace único por caso de prueba, para aislar los casos entre sí.
 */
export const uniqueNamespace = (): string => {
  counter += 1;
  return `ns${counter}`;
};
