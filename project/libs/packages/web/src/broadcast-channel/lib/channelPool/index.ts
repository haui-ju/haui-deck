import { reportError } from '@lib/config';
import { createEnvelope, isEnvelope, getTabId, type Envelope } from '@lib/envelope';
import { isBrowser } from '@lib/isBrowser';

export type EnvelopeHandler = (envelope: Envelope) => void;

interface Entry {
  channel: BroadcastChannel;
  handlers: Set<EnvelopeHandler>;
}

const entries = new Map<string, Entry>();

const closeWhenIdle = (name: string, entry: Entry): void => {
  queueMicrotask(() => {
    if (entry.handlers.size > 0 || entries.get(name) !== entry) return;
    entries.delete(name);
    entry.channel.close();
  });
};

const receive = (name: string, entry: Entry, raw: unknown): void => {
  if (!isEnvelope(raw)) {
    reportError(new Error(`Mensaje sin sobre de la librería en el canal '${name}'`), name);
    return;
  }
  if (raw.from === getTabId()) return;
  if (raw.kind === 'count') {
    if (entry.handlers.size > 0)
      entry.channel.postMessage(createEnvelope('counted', undefined, raw.id));
    return;
  }
  for (const handler of [...entry.handlers]) {
    try {
      handler(raw);
    } catch (error) {
      reportError(error, name);
    }
  }
};

const open = (name: string): Entry => {
  const channel = new BroadcastChannel(name);
  const entry: Entry = { channel, handlers: new Set() };
  channel.onmessage = event => receive(name, entry, event.data);
  channel.onmessageerror = () =>
    reportError(new Error(`El navegador no pudo leer un mensaje del canal '${name}'`), name);
  entries.set(name, entry);
  return entry;
};

/**
 * Escucha un canal real. Todos los que escuchan el mismo nombre comparten un solo `BroadcastChannel`, que se abre con el primero y se cierra (en el siguiente microtask, para aguantar el modo estricto de React) cuando ya nadie escucha. Sin navegador no registra nada. Un mensaje sin sobre se descarta y se avisa a `onSubscribeError`; lo que envió esta misma pestaña se ignora.
 *
 * @param name - `string`. Nombre real del canal (`shop:cart`).
 * @param handler - `EnvelopeHandler`. Recibe cada sobre de otra pestaña; si lanza, se avisa y los demás siguen.
 * @returns `() => void`. Deja de escuchar; es seguro llamarla varias veces.
 *
 * @example
 * const release = acquire('root:session', envelope => console.log(envelope.data));
 * release();
 */
export const acquire = (name: string, handler: EnvelopeHandler): (() => void) => {
  if (!isBrowser()) return () => undefined;
  const entry = entries.get(name) ?? open(name);
  entry.handlers.add(handler);
  return () => {
    if (!entry.handlers.delete(handler)) return;
    closeWhenIdle(name, entry);
  };
};

/**
 * Envía un sobre a las demás pestañas por un canal real; si nadie lo escucha en esta pestaña, abre el canal, envía y lo cierra. Sin navegador no hace nada.
 *
 * @param name - `string`. Nombre real del canal.
 * @param envelope - `Envelope`. Lo que se envía.
 * @throws `Error`. Si los datos no se pueden clonar; el mensaje nombra el canal.
 *
 * @example
 * post('root:session', createEnvelope('message', { type: 'logout', redirect: true }));
 */
export const post = (name: string, envelope: Envelope): void => {
  if (!isBrowser()) return;
  const entry = entries.get(name) ?? open(name);
  try {
    entry.channel.postMessage(envelope);
  } catch (error) {
    closeWhenIdle(name, entry);
    throw new Error(`No se pudo enviar al canal '${name}': los datos no se pueden clonar`, {
      cause: error,
    });
  }
  closeWhenIdle(name, entry);
};

/**
 * Dice si un canal real está abierto en esta pestaña (pruebas).
 *
 * @param name - `string`. Nombre real del canal.
 * @returns `boolean`. `true` si hay un `BroadcastChannel` abierto con ese nombre.
 *
 * @example
 * isOpen('root:session');
 */
export const isOpen = (name: string): boolean => entries.has(name);

/**
 * Cierra todos los canales y olvida a todos los que escuchaban, solo en esta pestaña.
 *
 * @example
 * closeAll();
 */
export const closeAll = (): void => {
  for (const entry of entries.values()) entry.channel.close();
  entries.clear();
};
