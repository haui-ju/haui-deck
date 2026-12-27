/**
 * Genera un identificador único. Usa `crypto.randomUUID()` y, donde no existe (páginas `http` fuera de localhost), arma uno con `Math.random`.
 *
 * @returns `string`. Un UUID v4.
 *
 * @example
 * generateId(); // '3b241101-e2bb-4255-8caf-4136c566a962'
 */
const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const random = Math.floor(Math.random() * 16);
    if (char === 'x') return random.toString(16);
    return ((random & 0x3) | 0x8).toString(16);
  });
};

export default generateId;
