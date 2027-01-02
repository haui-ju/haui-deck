/**
 * Versión lógica de un valor: reloj híbrido (hora en milisegundos enteros, contador y pestaña que lo escribió). Gana la mayor; ver `isNewer`.
 */
export interface Version {
  wall: number;
  counter: number;
  tab: string;
}

/**
 * Lo que un mensaje trae de reloj: `Version` sin la pestaña (en los mensajes de control la pestaña es quien envió el sobre).
 */
export interface Stamp {
  wall: number;
  counter: number;
}

/**
 * Cuánto puede adelantarse, como máximo, la hora de un mensaje recibido respecto a la de esta pestaña (milisegundos). Acota lo que un mensaje forjado puede adelantar el reloj.
 */
export const MAX_AHEAD_MS = 60_000;

/**
 * Versión de un valor que nunca se escribió: menor que cualquier escritura.
 */
export const INITIAL_VERSION: Version = { wall: 0, counter: 0, tab: '' };

/**
 * Hora física de esta pestaña en milisegundos enteros.
 *
 * @returns `number`. Milisegundos desde 1970, sin fracción.
 *
 * @example
 * physicalNow(); // 1767312000000
 */
export const physicalNow = (): number => Math.floor(performance.timeOrigin + performance.now());

/**
 * Dice si una versión es de un reinicio de namespace o global: su pestaña lleva el prefijo `~`.
 *
 * @param version - `Version`. Versión a revisar.
 * @returns `boolean`. `true` si la versión es de un reinicio.
 *
 * @example
 * isReset({ wall: 1, counter: 0, tab: '~a' }); // true
 */
export const isReset = (version: Version): boolean => version.tab.startsWith('~');

/**
 * Dice si la versión `a` le gana a la `b`. Se compara por hora, luego un reinicio gana a una escritura con la misma hora (un reinicio pedido por una pestaña que no tiene el estado no sabe el contador de las escrituras de ese milisegundo), luego por contador y por último por pestaña.
 *
 * @param a - `Version`. Candidata.
 * @param b - `Version`. Actual.
 * @returns `boolean`. `true` si `a` es estrictamente mayor.
 *
 * @example
 * isNewer({ wall: 2, counter: 0, tab: 'a' }, { wall: 1, counter: 9, tab: 'z' }); // true
 */
export const isNewer = (a: Version, b: Version): boolean => {
  if (a.wall !== b.wall) return a.wall > b.wall;
  const resetA = isReset(a);
  if (resetA !== isReset(b)) return resetA;
  if (a.counter !== b.counter) return a.counter > b.counter;
  return a.tab > b.tab;
};

/**
 * Revisa que un reloj recibido sea creíble: hora entera entre 0 y la de esta pestaña más `MAX_AHEAD_MS`, y contador entero seguro no negativo.
 *
 * @param wall - `unknown`. Hora recibida.
 * @param counter - `unknown`. Contador recibido.
 * @returns `string | undefined`. Por qué se rechaza, o `undefined` si es válido.
 *
 * @example
 * describeStampProblem(Date.now(), 0); // undefined
 */
export const describeStampProblem = (wall: unknown, counter: unknown): string | undefined => {
  if (typeof wall !== 'number' || !Number.isInteger(wall) || wall < 0) {
    return 'la hora debe ser un entero no negativo';
  }
  if (wall > physicalNow() + MAX_AHEAD_MS) {
    return `la hora está más de ${MAX_AHEAD_MS / 1000} s en el futuro`;
  }
  if (typeof counter !== 'number' || !Number.isSafeInteger(counter) || counter < 0) {
    return 'el contador debe ser un entero seguro no negativo';
  }
  return undefined;
};

/**
 * Mayor de dos versiones.
 *
 * @param a - `Version`. Una versión.
 * @param b - `Version`. Otra versión.
 * @returns `Version`. La que le gana a la otra (`a` si son iguales).
 *
 * @example
 * maxVersion(INITIAL_VERSION, { wall: 5, counter: 0, tab: 'a' }); // { wall: 5, ... }
 */
export const maxVersion = (a: Version, b: Version): Version => {
  if (isNewer(b, a)) return b;
  return a;
};

/**
 * Versión de una escritura local o de un reinicio: la hora es la mayor entre la vista y la física, así una ráfaga en el mismo milisegundo no adelanta la hora; solo sube el contador. Una escritura que sigue a un reinicio con la misma hora sube un milisegundo (el reinicio le ganaría si no). Un reinicio lleva el prefijo `~` en la pestaña.
 *
 * @param seen - `Version`. Mayor versión que conoce la pestaña.
 * @param tab - `string`. Pestaña que escribe.
 * @param reset - `boolean`. `true` para la versión de un reinicio.
 * @returns `Version`. Mayor que `seen`.
 *
 * @example
 * nextVersion(INITIAL_VERSION, 'tab1', false); // { wall: <ahora>, counter: 0, tab: 'tab1' }
 */
export const nextVersion = (seen: Version, tab: string, reset: boolean): Version => {
  let owner = tab;
  if (reset) owner = `~${tab}`;
  const now = physicalNow();
  if (now > seen.wall) return { wall: now, counter: 0, tab: owner };
  if (!reset && isReset(seen)) return { wall: seen.wall + 1, counter: 0, tab: owner };
  if (!Number.isSafeInteger(seen.counter + 1)) {
    return { wall: seen.wall + 1, counter: 0, tab: owner };
  }
  return { wall: seen.wall, counter: seen.counter + 1, tab: owner };
};
