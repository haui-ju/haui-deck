import type { Locale } from '@typings/i18n.type';

/**
 * Aviso de claves que faltan en un diccionario: una vez por clave e idioma.
 *
 * Recuerda como mucho las últimas 1000 claves (una clave antigua puede avisar otra vez) para no crecer sin límite en un servidor. Con `dev` en `true` avisa con `console.warn`; con `false` (por defecto) no avisa por consola. Si hay `onMissingKey` se llama siempre. El aviso nunca lanza ni cambia la traducción, que sigue devolviendo la clave.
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

  private readonly limit = 1000;

  private readonly callback?: (key: string, locale: Locale) => void;

  private readonly dev: boolean;

  constructor(callback?: (key: string, locale: Locale) => void, dev = false) {
    this.callback = callback;
    this.dev = dev;
  }

  invalid = (key: string, caseKey: string): void => {
    if (!this.dev) return;
    console.warn(`[i18n] La clave "${caseKey}" de "${key}" parece una regla pero no se reconoce`);
  };

  report = (key: string, locale: Locale): void => {
    const id = `${locale}:${key}`;
    if (this.seen.has(id)) return;
    this.remember(id);
    if (this.dev) console.warn(`[i18n] Falta la clave "${key}" en "${locale}"`);
    try {
      this.callback?.(key, locale);
    } catch (error) {
      console.error(error);
    }
  };

  private remember(id: string): void {
    this.seen.add(id);
    if (this.seen.size <= this.limit) return;
    const [oldest] = this.seen;
    this.seen.delete(oldest);
  }
}
