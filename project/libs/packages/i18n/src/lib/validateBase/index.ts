import { DEFAULT_MAX_AGE } from '../defaults';
import { cookieOf } from '../i18n/persist/createPersist';
import type { Persist } from '../i18n/i18n.type';
import { validatePersist } from '../validatePersist';

interface Base {
  locales: unknown;
  defaultLocale: unknown;
  persist?: Persist;
  dev?: unknown;
}

const WARNED = new Set<number>();

const shown = (value: unknown): string => {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

const checkLocales = (locales: unknown) => {
  if (!Array.isArray(locales) || locales.length === 0) {
    throw new Error(
      `locales debe ser una lista con al menos un idioma (recibido: ${shown(locales)})`
    );
  }
  for (const locale of locales) {
    if (typeof locale !== 'string' || locale === '') {
      throw new Error(`locales solo admite textos no vacíos (recibido: ${shown(locale)})`);
    }
  }
  for (const locale of locales) {
    try {
      Intl.getCanonicalLocales(locale);
    } catch {
      throw new Error(
        `locales contiene una etiqueta de idioma inválida (recibido: ${shown(locale)}); usa guion, como "pt-BR"`
      );
    }
  }
  const repeated = locales.find((locale, index) => locales.indexOf(locale) !== index);
  if (repeated !== undefined) {
    throw new Error(`locales no admite idiomas repetidos (repetido: ${shown(repeated)})`);
  }
};

const checkMaxAge = (persist: Persist | undefined) => {
  const maxAge = cookieOf(persist)?.maxAge ?? DEFAULT_MAX_AGE;
  if (typeof maxAge !== 'number' || !Number.isFinite(maxAge) || maxAge <= 0) {
    throw new Error(
      `maxAge debe ser un número finito mayor que 0 en milisegundos (recibido: ${shown(maxAge)})`
    );
  }
  if (cookieOf(persist) && maxAge < 1000 && !WARNED.has(maxAge)) {
    WARNED.add(maxAge);
    console.warn(
      `[i18n] maxAge vale ${maxAge} ms (menos de 1 s): va en milisegundos, ¿quisiste decir ${maxAge * 1000}?`
    );
  }
};

const SAME_SITE_VALUES = ['lax', 'strict', 'none'];

const checkSameSite = (persist: Persist | undefined) => {
  const sameSite = cookieOf(persist)?.sameSite;
  if (sameSite === undefined || SAME_SITE_VALUES.includes(sameSite)) return;
  throw new Error(`sameSite debe ser 'lax', 'strict' o 'none' (recibido: ${shown(sameSite)})`);
};

/**
 * Valida lo que comparten `createI18n`, `loadI18n` y `createI18nProxy`: `persist` (su forma), `dev` (booleano), `locales` (lista no vacía de etiquetas de idioma válidas, con guion, sin repetidos), `defaultLocale` (uno de `locales`) el `maxAge` de la cookie (número finito mayor que 0) y su `sameSite` (`lax`, `strict` o `none`). Lanza un `Error` que nombra la opción y el valor recibido; nunca corrige en silencio. Un `maxAge` menor a 1000 ms avisa con `console.warn` (una vez por valor): casi seguro es un error de unidades.
 *
 * @param config - `Base`. `locales`, `defaultLocale` y `persist` de la config.
 */
export const validateBase = (config: Base): void => {
  validatePersist(config.persist);
  if (config.dev !== undefined && typeof config.dev !== 'boolean') {
    throw new Error(`dev debe ser un booleano (recibido: ${shown(config.dev)})`);
  }
  checkLocales(config.locales);
  if (!(config.locales as unknown[]).includes(config.defaultLocale)) {
    throw new Error(`defaultLocale "${String(config.defaultLocale)}" no está en locales`);
  }
  checkMaxAge(config.persist);
  checkSameSite(config.persist);
};
