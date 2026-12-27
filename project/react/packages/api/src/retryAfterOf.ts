/**
 * Convierte la cabecera `Retry-After` (segundos o fecha HTTP) en milisegundos de espera.
 *
 * @param header - `unknown`. El valor de la cabecera, tal como llegó.
 *
 * @returns `number | null`. Los milisegundos a esperar, o `null` si no hay cabecera o no se entiende.
 *
 * @example
 * retryAfterOf('3'); // 3000
 */
const retryAfterOf = (header: unknown): number | null => {
  if (typeof header !== 'string' && typeof header !== 'number') return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(String(header));
  if (Number.isNaN(date)) return null;
  return Math.max(0, date - Date.now());
};

export default retryAfterOf;
