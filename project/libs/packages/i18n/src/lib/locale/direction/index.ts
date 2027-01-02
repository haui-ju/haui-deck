export type Direction = 'rtl' | 'ltr';

const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);
const RTL_SCRIPTS = new Set(['arab', 'hebr', 'thaa', 'syrc', 'nkoo']);
const SCRIPT_TAG = /^[a-z]{4}$/i;

const rtl = (is: boolean): Direction => {
  if (is) return 'rtl';
  return 'ltr';
};

/**
 * Dirección de escritura de un idioma: `'rtl'` (de derecha a izquierda) o `'ltr'`.
 *
 * Se decide por el idioma base (`ar`, `he`, `fa`, `ur`, `ps`, `sd`, `ug`, `yi`, `dv`, `ckb`) sin usar `Intl`. Si la etiqueta trae una subetiqueta de escritura (`ku-Arab`, `ar-Latn`) manda la escritura: `Arab`, `Hebr`, `Thaa`, `Syrc` y `Nkoo` son `'rtl'`.
 *
 * @param locale - `string`. Etiqueta del idioma (`es`, `ar`, `pt-BR`, `ku-Arab`).
 * @returns `Direction`. `'rtl'` o `'ltr'`.
 *
 * @example
 * <html lang={locale} dir={directionOf(locale)}>
 */
export const directionOf = (locale: string): Direction => {
  const [base, ...rest] = locale.toLowerCase().split(/[-_]/);
  const script = rest.find(tag => SCRIPT_TAG.test(tag));
  if (script !== undefined) return rtl(RTL_SCRIPTS.has(script));
  return rtl(RTL_LANGUAGES.has(base));
};
