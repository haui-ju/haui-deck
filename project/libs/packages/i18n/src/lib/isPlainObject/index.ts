/**
 * Dice si un valor es un objeto plano (literal, `Object.create(null)` o módulo): no `null`, no lista, no instancia de una clase.
 *
 * @param value - `unknown`. Lo que se comprueba.
 */
export const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};
