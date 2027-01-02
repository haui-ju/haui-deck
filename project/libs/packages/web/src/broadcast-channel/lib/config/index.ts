import type { BroadcastConfig, Timeouts } from '@broadcast/broadcast-channel.type';

const defaults: Timeouts = { ask: 300, countTabs: 100, waitFor: 30_000 };

let timeouts: Timeouts = { ...defaults };
const MAX_TIMEOUT = 2_147_483_647;

let onSubscribeError: BroadcastConfig['onSubscribeError'];

const describe = (value: unknown): string => {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'un arreglo';
  return typeof value;
};

const assertTimeout = (option: string, value: unknown): void => {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_TIMEOUT) {
    return;
  }
  throw new Error(
    `La opción '${option}' debe ser un número de milisegundos entre 0 y ${MAX_TIMEOUT}, recibió ${String(value)}`
  );
};

/**
 * Guarda las opciones globales; cada llamada se suma a lo configurado antes. Una opción ausente se conserva y una opción con `undefined` vuelve a su valor por defecto. Valida todo antes de guardar: si algo es inválido no cambia nada.
 *
 * @param config - `BroadcastConfig`. `timeouts` (ms) y `onSubscribeError`.
 * @throws `Error`. Si `config` o `timeouts` no son objetos, si un tiempo no es un número entre 0 y 2 147 483 647, o si `onSubscribeError` no es una función; el mensaje nombra la opción.
 *
 * @example
 * configure({ timeouts: { ask: 500 } });
 */
export const configure = (config: BroadcastConfig): void => {
  if (typeof config !== 'object' || config === null || Array.isArray(config)) {
    throw new Error(
      `La configuración de Broadcast.config debe ser un objeto, recibió ${describe(config)}`
    );
  }
  const next: Timeouts = { ...timeouts };
  let given: Partial<Record<keyof Timeouts, number | undefined>> = {};
  if (config.timeouts !== undefined) {
    const candidate: unknown = config.timeouts;
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      throw new Error(`La opción 'timeouts' debe ser un objeto, recibió ${describe(candidate)}`);
    }
    given = candidate;
  }
  for (const name of Object.keys(defaults) as (keyof Timeouts)[]) {
    if (!Object.hasOwn(given, name)) continue;
    const value = given[name];
    if (value === undefined) {
      next[name] = defaults[name];
      continue;
    }
    assertTimeout(`timeouts.${name}`, value);
    next[name] = value;
  }
  const hasHandler = Object.hasOwn(config, 'onSubscribeError');
  const handler = config.onSubscribeError;
  if (hasHandler && handler !== undefined && typeof handler !== 'function') {
    throw new Error("La opción 'onSubscribeError' debe ser una función");
  }
  timeouts = next;
  if (hasHandler) onSubscribeError = handler;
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
 * @param callTimeout - `number`. Tiempo pasado en la llamada; `0` espera lo mínimo.
 * @returns `number`. Milisegundos a esperar.
 * @throws `Error`. Si el tiempo de la llamada no es un número entre 0 y 2 147 483 647; el mensaje nombra la opción.
 *
 * @example
 * resolveTimeout('ask', undefined); // 300
 */
export const resolveTimeout = (name: keyof Timeouts, callTimeout?: number): number => {
  if (callTimeout === undefined) return timeouts[name];
  assertTimeout(`${name}.timeout`, callTimeout);
  return callTimeout;
};

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  (typeof value === 'object' || typeof value === 'function') &&
  value !== null &&
  typeof (value as { then?: unknown }).then === 'function';

/**
 * Avisa de un error al escuchar: a `onSubscribeError` si existe, si no a `console.error`. Nunca lanza; si `onSubscribeError` lanza o devuelve una promesa que rechaza, eso va a `console.error`.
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
    const result: unknown = onSubscribeError(error, channel);
    if (isThenable(result)) {
      result.then(undefined, (failure: unknown) => console.error(failure, channel));
    }
  } catch (failure) {
    console.error(failure, channel);
  }
};

/**
 * Si lo que devolvió un listener es una promesa, avisa de su rechazo con `reportError`; así un listener `async` que falla no termina en `unhandledRejection`. Nunca lanza, ni con un `then` que lanza.
 *
 * @param result - `unknown`. Lo que devolvió el listener.
 * @param channel - `string`. Nombre real del canal.
 *
 * @example
 * watchRejection(listener(data), 'root:session');
 */
export const watchRejection = (result: unknown, channel: string): void => {
  try {
    if (!isThenable(result)) return;
    result.then(undefined, (error: unknown) => reportError(error, channel));
  } catch (error) {
    reportError(error, channel);
  }
};
