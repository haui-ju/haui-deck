import type { Locale } from '../i18n/i18n.type';

const isDevelopment = (): boolean => {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
};

/**
 * Aviso de claves que faltan en un diccionario: una vez por clave e idioma.
 *
 * En desarrollo (`NODE_ENV` distinto de `production`) avisa con `console.warn`; sin `process` se asume producción y no avisa por consola. Si hay `onMissingKey` se llama siempre, también en producción. El aviso nunca lanza ni cambia la traducción, que sigue devolviendo la clave.
 *
 * @example
 * const missing = new MissingKey(onMissingKey);
 * missing.report('products.title', 'es');
 */
export class MissingKey {
  private readonly seen = new Set<string>();

  private readonly callback?: (key: string, locale: Locale) => void;

  constructor(callback?: (key: string, locale: Locale) => void) {
    this.callback = callback;
  }

  report = (key: string, locale: Locale): void => {
    const id = `${locale}:${key}`;
    if (this.seen.has(id)) return;
    this.seen.add(id);
    if (isDevelopment()) console.warn(`[i18n] Falta la clave "${key}" en "${locale}"`);
    try {
      this.callback?.(key, locale);
    } catch (error) {
      console.error(error);
    }
  };
}
