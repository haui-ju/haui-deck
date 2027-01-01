import { I18n } from './index';
import type { Config } from './i18n.type';

/**
 * Crea la instancia de i18n de una aplicación (en Next, una por petición); valida la config y lanza un `Error` que nombra la opción y el valor recibido. El idioma inicial sale de `resolve()` (tu backend), luego del storage de `persist`, del idioma del navegador (`detect`) y por último de `defaultLocale`.
 *
 * @param locales - `readonly Locale[]`. Idiomas disponibles, como literales (`['es', 'en'] as const`); de aquí sale el tipo `Locale`. Obligatorio; no vacío y sin repetidos (se guarda una copia congelada).
 * @param defaultLocale - `Locale`. Uno de `locales`: idioma de los tipos de las claves y último recurso; si no está en `locales` lanza un error. Obligatorio.
 * @param loaders - `Loaders`. Cargadores de los diccionarios que genera `/deck-front-i18n` en `src/i18n/generated.ts`: el idioma por defecto viaja con el código y los demás se cargan al elegirlos. Obligatorio; debe tener un cargador por cada idioma de `locales` (el tipo lo exige). Un cargador que no devuelve un objeto de traducciones se reporta a `onError`.
 * @param resolve - `() => Promise<Locale | null | undefined>`. Lee el idioma del usuario en tu backend (la fuente de verdad); `undefined` o `null` si no hay sesión. Si devuelve un idioma que no está en `locales` se usa `defaultLocale`; si falla o tarda más de `resolveTimeout` (se avisa a `onError`) se sigue el orden de cuando no devuelve nada (storage de `persist`, navegador, `defaultLocale`) y, si responde tarde, su idioma se aplica después.
 * @param resolveTimeout - `number`. Milisegundos máximos que se espera a `resolve` antes de pintar (retrasa el primer pintado); entero entre 1 y 2_147_483_647; por defecto 1_500.
 * @param loadTimeout - `number`. Milisegundos máximos que se espera la carga del diccionario del idioma inicial antes de pintar; al vencer se pinta `defaultLocale`, se avisa a `onError` y, al terminar la carga, se aplica ese idioma salvo que el usuario ya haya elegido otro; también limita la carga de `setLocale` (al vencer devuelve `false`). Entero entre 1 y 2_147_483_647; por defecto 5_000. Solo React: en Next el diccionario se carga en el servidor.
 * @param saveTimeout - `number`. Milisegundos máximos que se espera a `persist.save`; al vencer `setLocale` devuelve `false` y un `save` colgado no bloquea los siguientes; por defecto 10_000. Solo React.
 * @param persist - `Persist`. Cómo se guarda el idioma al cambiarlo: `'cookie'`, `'localStorage'` o `'sessionStorage'`; `{ type, name?, maxAge? }` (`name` es el nombre con el que se guarda, por defecto `locale`; `maxAge` solo con `cookie`, en milisegundos, número finito mayor que 0, por defecto un año: 31_536_000_000); una función `save` que llama a tu backend; o `{ storage?, save? }`, donde `storage` es cualquiera de las formas anteriores y `maxAge` va dentro de él. No se pueden mezclar: `{ storage: 'cookie', maxAge: 60 }` no compila. Sin valor o `null` no guarda nada; en Next `storage` debe ser una cookie.
 * @param detect - `boolean`. Con `true` (o sin valor), si `resolve` no devuelve nada y no hay idioma guardado se usa el del navegador cuando está en `locales` (`pt-BR` exacto o solo `pt`; en Next, `Accept-Language`); con `false` se usa `defaultLocale`.
 * @param htmlLang - `boolean`. Con `true` (o sin valor), `<html lang>` y `<html dir>` siguen al idioma activo (WCAG 3.1.1); con `false` no se tocan.
 * @param onError - `(error: unknown, locale: Locale) => void`. Se llama cuando falla `save`, `resolve` o la carga de un diccionario, además de `console.error`; si lanza, el error se ignora (se muestra con `console.error`).
 * @param onMissingKey - `(key: string, locale: Locale) => void`. Se llama una vez por clave e idioma cuando `t('clave')` no la encuentra (la traducción sigue devolviendo la clave); en desarrollo, además, se avisa con `console.warn`.
 * @returns `I18n`. La instancia: `await i18n.ready()` antes del primer render.
 *
 * @example
 * export const i18n = createI18n({
 *   locales: ['es', 'en'] as const,
 *   defaultLocale: 'es',
 *   loaders,
 *   resolve: async () => (await getUser())?.locale,
 *   persist: { storage: { type: 'cookie', name: 'app-lang' } },
 * });
 */
export const createI18n = ({
  locales,
  defaultLocale,
  loaders,
  resolve,
  resolveTimeout,
  loadTimeout,
  saveTimeout,
  persist,
  detect,
  htmlLang,
  onError,
  onMissingKey,
}: Config) =>
  new I18n({
    locales,
    defaultLocale,
    loaders,
    resolve,
    resolveTimeout,
    loadTimeout,
    saveTimeout,
    persist,
    detect,
    htmlLang,
    onError,
    onMissingKey,
  });
