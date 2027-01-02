import type { BroadcastConfig, Timeouts } from '@broadcast/broadcast-channel.type';

const defaults: Timeouts = { ask: 300, countTabs: 100, waitFor: 30_000 };

let timeouts: Timeouts = { ...defaults };
let onSubscribeError: BroadcastConfig['onSubscribeError'];

/**
 * Guarda las opciones globales; cada llamada se suma a lo configurado antes.
 *
 * @param config - `BroadcastConfig`. `timeouts` (ms) y `onSubscribeError`.
 *
 * @example
 * configure({ timeouts: { ask: 500 } });
 */
export const configure = (config: BroadcastConfig): void => {
  timeouts = { ...timeouts, ...config.timeouts };
  if (config.onSubscribeError) onSubscribeError = config.onSubscribeError;
};

/**
 * Vuelve las opciones globales a los valores por defecto (pruebas).
 *
 * @example
 * resetConfig();
 */
export const resetConfig = (): void => {
  timeouts = { ...defaults };
  onSubscribeError = undefined;
};

/**
 * Resuelve un tiempo de espera en milisegundos: el de la llamada, si no el de `config`, si no el de la librería.
 *
 * @param name - `keyof Timeouts`. `ask`, `countTabs` o `waitFor`.
 * @param callTimeout - `number`. Tiempo pasado en la llamada.
 * @returns `number`. Milisegundos a esperar.
 *
 * @example
 * resolveTimeout('ask', undefined); // 300
 */
export const resolveTimeout = (name: keyof Timeouts, callTimeout?: number): number =>
  callTimeout ?? timeouts[name];

/**
 * Avisa de un error al escuchar: a `onSubscribeError` si existe, si no a `console.error`. Nunca lanza.
 *
 * @param error - `unknown`. Lo que falló.
 * @param channel - `string`. Nombre real del canal (`shop:cart`).
 *
 * @example
 * reportError(new Error('boom'), 'root:session');
 */
export const reportError = (error: unknown, channel: string): void => {
  if (!onSubscribeError) {
    console.error(error, channel);
    return;
  }
  try {
    onSubscribeError(error, channel);
  } catch (failure) {
    console.error(failure, channel);
  }
};
