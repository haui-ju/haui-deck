import { MAX_TIMEOUT } from '@lib/defaults';
import type { Persist } from '@typings/i18n.type';
import { isPlainObject } from '@lib/isPlainObject';
import { validateBase } from '@lib/validation/validateBase';

interface Checked {
  locales: readonly string[];
  defaultLocale: string;
  loaders: unknown;
  persist?: Persist;
  resolveTimeout?: number;
  loadTimeout?: number;
  saveTimeout?: number;
  revalidate?: false | { minInterval?: number };
  broadcast?: unknown;
}

const TIMEOUTS = ['resolveTimeout', 'loadTimeout', 'saveTimeout'] as const;

const checkTimeout = (name: string, value: unknown) => {
  if (value === undefined) return;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_TIMEOUT) {
    throw new Error(
      `${name} debe ser un entero de milisegundos entre 1 y ${MAX_TIMEOUT} (recibido: ${String(value)})`
    );
  }
};

const checkRevalidate = (revalidate: Checked['revalidate']) => {
  if (revalidate === undefined || revalidate === false) return;
  if (typeof revalidate !== 'object' || revalidate === null) {
    throw new Error(
      `revalidate debe ser false o { minInterval } (recibido: ${String(revalidate)})`
    );
  }
  checkTimeout('revalidate.minInterval', revalidate.minInterval);
};

const checkBroadcast = (broadcast: unknown) => {
  if (broadcast === undefined) return;
  const usable = typeof broadcast === 'object' || typeof broadcast === 'function';
  if (!usable || broadcast === null || typeof (broadcast as { in?: unknown }).in !== 'function') {
    throw new Error(
      `broadcast debe ser la clase Broadcast de @haui-ju/web/broadcast-channel (recibido: ${String(broadcast)})`
    );
  }
};

const checkLoaders = (locales: readonly string[], loaders: unknown) => {
  if (typeof loaders !== 'object' || loaders === null) {
    throw new Error(
      `loaders debe ser un objeto con un cargador por idioma (recibido: ${String(loaders)})`
    );
  }
  for (const locale of locales) {
    const loader = (loaders as Record<string, unknown>)[locale];
    if (typeof loader !== 'function' && !isPlainObject(loader)) {
      throw new Error(`loaders no tiene cargador para el idioma "${locale}"`);
    }
  }
};

/**
 * Valida la config de `createI18n` y `loadI18n` al crearla: lo de `validateBase`, un cargador (función o diccionarios por ámbito) por cada idioma de `locales` los tiempos `resolveTimeout`, `loadTimeout` y `saveTimeout` y `revalidate.minInterval` (enteros de milisegundos entre 1 y 2 147 483 647) y que `broadcast`, si se pasa, tenga un método `in`. Lanza un `Error` que nombra la opción y el valor recibido.
 *
 * @param config - `Checked`. La config tal como la recibió el usuario.
 */
export const validateConfig = (config: Checked): void => {
  validateBase(config);
  checkLoaders(config.locales, config.loaders);
  for (const name of TIMEOUTS) checkTimeout(name, config[name]);
  checkRevalidate(config.revalidate);
  checkBroadcast(config.broadcast);
};
