import type { Locale } from '../i18n/i18n.type';

/**
 * Aviso de claves que faltan en un diccionario: una vez por clave e idioma.
 *
 * Con `dev` en `true` avisa con `console.warn`; con `false` (por defecto) no avisa por consola. Si hay `onMissingKey` se llama siempre. El aviso nunca lanza ni cambia la traducción, que sigue devolviendo la clave.
 *
 * @param callback - `(key, locale) => void`. Opcional: se llama una vez por clave e idioma.
 * @param dev - `boolean`. Con `true` también avisa con `console.warn`; con `false` solo llama a `callback`.
 *
 * @example
 * const missing = new MissingKey(onMissingKey, true);
 * missing.report('products.title', 'es');
 */
export class MissingKey {
  private readonly seen = new Set<string>();

  private readonly callback?: (key: string, locale: Locale) => void;

  private readonly dev: boolean;

  constructor(callback?: (key: string, locale: Locale) => void, dev = false) {
    this.callback = callback;
    this.dev = dev;
  }

  report = (key: string, locale: Locale): void => {
    const id = `${locale}:${key}`;
    if (this.seen.has(id)) return;
    this.seen.add(id);
    if (this.dev) console.warn(`[i18n] Falta la clave "${key}" en "${locale}"`);
    try {
      this.callback?.(key, locale);
    } catch (error) {
      console.error(error);
    }
  };
}
