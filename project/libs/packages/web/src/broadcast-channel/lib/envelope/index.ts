export type EnvelopeKind = 'message' | 'ask' | 'answer' | 'count' | 'counted' | 'control';

/**
 * Sobre interno de todo lo que viaja por un canal: distingue los mensajes de la librería de los ajenos.
 */
export interface Envelope {
  kind: EnvelopeKind;
  id: string;
  from: string;
  data: unknown;
}

const kinds: readonly string[] = ['message', 'ask', 'answer', 'count', 'counted', 'control'];

let counter = 0;

/**
 * Crea un identificador corto, único en la pestaña y casi seguro único entre pestañas.
 *
 * @returns `string`. Identificador nuevo.
 *
 * @example
 * const id = createId();
 */
export const createId = (): string => {
  counter += 1;
  return `${Math.random().toString(36).slice(2, 10)}${counter.toString(36)}`;
};

let tabId: string | undefined;

/**
 * Identificador de esta pestaña (uno por carga de la librería); sirve para ignorar lo que uno mismo envió. Se crea perezosamente en el primer uso real: nunca al evaluar el módulo ni al renderizar en el servidor (un valor aleatorio ahí rompe el prerender de Next con `cacheComponents`).
 *
 * @returns `string`. Identificador de la pestaña.
 *
 * @example
 * const from = getTabId();
 */
export const getTabId = (): string => {
  tabId ??= createId();
  return tabId;
};

/**
 * Arma un sobre con el identificador de esta pestaña.
 *
 * @param kind - `EnvelopeKind`. Qué clase de mensaje es.
 * @param data - `unknown`. Contenido; debe poder clonarse.
 * @param id - `string`. Identificador de correlación; si falta se crea uno.
 * @returns `Envelope`. Sobre listo para `postMessage`.
 *
 * @example
 * const envelope = createEnvelope('message', { items: 3 });
 */
export const createEnvelope = (
  kind: EnvelopeKind,
  data: unknown,
  id: string = createId()
): Envelope => ({
  kind,
  id,
  from: getTabId(),
  data,
});

/**
 * Dice si un valor recibido es un sobre de la librería.
 *
 * @param value - `unknown`. Lo que llegó por el canal.
 * @returns `boolean`. `true` si trae `kind`, `id`, `from` y `data` válidos.
 *
 * @example
 * if (!isEnvelope(event.data)) return;
 */
export const isEnvelope = (value: unknown): value is Envelope => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.kind === 'string' &&
    kinds.includes(candidate.kind) &&
    typeof candidate.id === 'string' &&
    typeof candidate.from === 'string' &&
    'data' in candidate
  );
};
